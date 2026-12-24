// Card payments for the client portal, through Stripe Checkout.
//   { pack, price }  a signed-in client starts a checkout and gets back the Stripe page to open
//   { confirm }      the client came back from Stripe: if that checkout is paid, add the lessons
// The price always comes from the database. The lessons are added by card_checkout_paid, which
// only ever counts a checkout once, so this and the card-webhook function can both report it.

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const SITE = "https://simmonsperformancecoaching.com";
/** Where Stripe sends the client back: the live site, or a Netlify preview of it when testing. */
function siteFor(req: Request): string {
  const origin = req.headers.get("origin") ?? "";
  return /^https:\/\/([a-z0-9-]+--)?simmonsperformancecoaching\.netlify\.app$/.test(origin) ? origin : SITE;
}

const env = (name: string) => Deno.env.get(name) ?? "";

async function rpc(fn: string, args: Record<string, unknown>) {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  const r = await fetch(`${env("SUPABASE_URL")}/rest/v1/rpc/${fn}`, {
    method: "POST",
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify(args),
  });
  const data = await r.json().catch(() => null);
  return r.ok ? { data, error: null } : { data: null, error: (data ?? {}) as { code?: string; message?: string } };
}

async function stripe(method: "GET" | "POST", path: string, form?: Record<string, string>, idempotencyKey?: string) {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env("STRIPE_SECRET_KEY")}`,
      ...(form ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: form ? new URLSearchParams(form).toString() : undefined,
  });
  const data = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, data };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return reply(405, { error: "Try again." });
  if (!env("STRIPE_SECRET_KEY")) return reply(503, { error: "Card payments are not set up yet. Pay with Zelle or Cash App." });

  // Who is asking: the portal sends the client's own login token.
  const token = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const who = token
    ? await fetch(`${env("SUPABASE_URL")}/auth/v1/user`, { headers: { apikey: env("SUPABASE_SERVICE_ROLE_KEY"), Authorization: `Bearer ${token}` } })
    : null;
  const user = who && who.ok ? await who.json().catch(() => null) : null;
  if (!user?.id) return reply(401, { error: "Log in again." });

  const body = await req.json().catch(() => null);

  // Back from Stripe.
  if (body?.confirm !== undefined) {
    const id = String(body.confirm);
    if (!/^cs_(test|live)_[A-Za-z0-9]{10,200}$/.test(id)) return reply(400, { error: "Try again." });
    const s = await stripe("GET", `checkout/sessions/${id}`);
    if (!s.ok) { console.error("session", s.status, s.data?.error?.message); return reply(502, { error: "Could not check that payment. Reload in a minute." }); }
    if (s.data.payment_status !== "paid") return reply(200, { result: "unpaid" });
    const paid = await rpc("card_checkout_paid", { p_session: id, p_amount_cents: s.data.amount_total });
    if (paid.error) { console.error("paid", id, paid.error.message); return reply(500, { error: "Your payment went through but the lessons were not added. Text Connor." }); }
    return reply(200, paid.data);
  }

  // Start a checkout.
  const pack = String(body?.pack ?? "").slice(0, 40);
  const price = Number(body?.price);
  if (!pack || !Number.isInteger(price) || price < 1) return reply(400, { error: "Try again." });

  const start = await rpc("card_checkout_start", { p_user: user.id, p_pack: pack, p_price: price });
  if (start.error) {
    if (start.error.code === "P0001") return reply(409, { error: start.error.message });
    if (start.error.code === "42501") return reply(403, { error: "Not allowed" });
    console.error("start", start.error.message);
    return reply(500, { error: "That did not go through. Try again." });
  }
  const p = start.data as { id: number; name: string; lessons: number; price: number };
  const site = siteFor(req);
  const s = await stripe("POST", "checkout/sessions", {
    mode: "payment",
    "payment_method_types[0]": "card",
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "usd",
    "line_items[0][price_data][unit_amount]": String(p.price * 100),
    "line_items[0][price_data][product_data][name]": p.name,
    "line_items[0][price_data][product_data][description]":
      p.lessons === 1 ? "One 60-minute private lesson with Connor Simmons." : `${p.lessons} private 60-minute lessons with Connor Simmons.`,
    client_reference_id: String(p.id),
    "metadata[portal_payment]": String(p.id),
    "payment_intent_data[metadata][portal_payment]": String(p.id),
    "payment_intent_data[description]": `Client portal: ${p.name}`,
    expires_at: String(Math.floor(Date.now() / 1000) + 3600),
    success_url: `${site}/portal/?card={CHECKOUT_SESSION_ID}#packs`,
    cancel_url: `${site}/portal/#packs`,
  }, `portal-payment-${p.id}`);
  if (!s.ok || !s.data?.url) {
    console.error("create", s.status, s.data?.error?.message);
    return reply(502, { error: "The card page did not open. Try again, or pay with Zelle or Cash App." });
  }
  const linked = await rpc("card_checkout_attach", { p_payment: p.id, p_session: s.data.id });
  if (linked.error || linked.data !== true) {
    console.error("attach", p.id, linked.error?.message);
    return reply(500, { error: "That did not go through. Try again." });
  }
  return reply(200, { url: s.data.url });
});

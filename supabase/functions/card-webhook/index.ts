// Stripe tells the portal when a card checkout is paid, so the lessons are added even if the
// client closes the page before coming back. Stripe signs each message; anything unsigned is refused.
// Add this function's address in Stripe (Developers → Webhooks) with the events
// checkout.session.completed and checkout.session.expired, and save the signing secret as STRIPE_WEBHOOK_SECRET.

const env = (name: string) => Deno.env.get(name) ?? "";
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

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

/** Stripe's signature: HMAC-SHA256 of "<time>.<body>" with the signing secret, no older than five minutes. */
async function signed(raw: string, header: string, secret: string): Promise<boolean> {
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find((p) => p[0] === "t")?.[1] ?? "";
  const given = parts.filter((p) => p[0] === "v1").map((p) => p[1] ?? "");
  if (!/^\d+$/.test(t) || !given.length || Math.abs(Date.now() / 1000 - Number(t)) > 300) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${t}.${raw}`)));
  const want = Array.from(mac, (b) => b.toString(16).padStart(2, "0")).join("");
  return given.some((g) => {
    if (g.length !== want.length) return false;
    let diff = 0;
    for (let i = 0; i < want.length; i++) diff |= g.charCodeAt(i) ^ want.charCodeAt(i);
    return diff === 0;
  });
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return reply(405, { error: "method" });
  const secret = env("STRIPE_WEBHOOK_SECRET");
  if (!secret) return reply(503, { error: "STRIPE_WEBHOOK_SECRET is not set" });
  const raw = await req.text();
  if (!(await signed(raw, req.headers.get("stripe-signature") ?? "", secret))) return reply(400, { error: "signature" });

  let event: { type?: string; data?: { object?: Record<string, unknown> } };
  try { event = JSON.parse(raw); } catch { return reply(400, { error: "body" }); }
  const s = event.data?.object ?? {};
  // Checkouts from the main site share this Stripe account; only the portal's carry this mark.
  if (!(s.metadata as Record<string, string> | undefined)?.portal_payment || typeof s.id !== "string") return reply(200, { ignored: true });

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    if (s.payment_status !== "paid") return reply(200, { waiting: true });
    const paid = await rpc("card_checkout_paid", { p_session: s.id, p_amount_cents: s.amount_total });
    // A failure here makes Stripe send the message again later.
    if (paid.error) { console.error("paid", s.id, paid.error.message); return reply(500, { error: "not recorded" }); }
    return reply(200, paid.data);
  }
  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    const gone = await rpc("card_checkout_void", { p_session: s.id });
    if (gone.error) { console.error("void", s.id, gone.error.message); return reply(500, { error: "not recorded" }); }
    return reply(200, { removed: gone.data === true });
  }
  return reply(200, { ignored: true });
});

// Coach platform API: one function, routed by path.
//   /api/c/:slug/...      public coach page + client accounts (buy, book, reschedule, cancel)
//   /api/coach/...        coach dashboard
//   /api/stripe/webhook   Stripe events
import { purgeCache, type Config } from "@netlify/functions";
import { q, tx, type Q } from "../../src/db.ts";
import {
  createSession, endSession, hashPassword, normEmail, sessionUser, validEmail, verifyLogin,
} from "../../src/auth.ts";
import {
  RELEASES, UserError, confirmPurchase, openCredits, recordForfeit, recordLessonRelease, sendPendingReleases,
} from "../../src/money.ts";
import { payments, paymentsConfigured } from "../../src/payments.ts";
import { localDate, openSlots, validTimeZone, type Busy } from "../../src/time.ts";
import { randomBytes } from "node:crypto";
import { FIRST_COACH_SETUP, STARTER_PACKAGES } from "../../src/defaults.ts";

// ---------- helpers ----------

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "cache-control": "no-store" } });
const fail = (status: number, message: string) => json({ error: message }, status);

// Public page data (coach + packages) is the same for every visitor, so Netlify's CDN keeps it at the
// edge: pages load without waiting on the database. Coach edits purge it right away; otherwise a
// stale copy is served while a fresh one is fetched in the background.
const PUBLIC_TAG = "coach-public";
const cachedJson = (data: unknown) => {
  const res = json(data);
  res.headers.set("cache-control", "public, max-age=0, must-revalidate");
  res.headers.set("netlify-cdn-cache-control", "public, durable, s-maxage=300, stale-while-revalidate=604800");
  res.headers.set("netlify-cache-tag", PUBLIC_TAG);
  return res;
};
async function purgePublic() {
  if (!process.env.NETLIFY_PURGE_API_TOKEN) return; // only on Netlify
  try { await purgeCache({ tags: [PUBLIC_TAG] }); } catch (e) { console.error("cache purge failed", e); }
}

async function body(req: Request): Promise<Record<string, any>> {
  try { const b = await req.json(); return b && typeof b === "object" ? b : {}; } catch { return {}; }
}
/** A US phone number: 10 digits, optionally with a leading 1. */
const validPhone = (v: unknown) => /^1?\d{10}$/.test(String(v ?? "").replace(/\D/g, ""));
const PHONE_MSG = "Add a phone number we can reach you at.";
const str = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);
const int = (v: unknown) => (Number.isInteger(Number(v)) ? Number(v) : NaN);
/** The caller's IP as Netlify reports it (used only for rate limits). */
const clientIp = (req: Request) =>
  str(req.headers.get("x-nf-client-connection-ip") || (req.headers.get("x-forwarded-for") || "").split(",")[0], 64);
const origin = (req: Request) => process.env.URL && !process.env.NETLIFY_DEV ? process.env.URL : new URL(req.url).origin;

const RESERVED = new Set(["api", "admin", "coach", "login", "signup", "assets", "static", "app", "www", "help", "about", "privacy", "terms"]);
const validSlug = (s: string) => /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/.test(s) && !RESERVED.has(s);

const COACH_PUBLIC = `id, slug, name, headline, bio, location, timezone, lesson_minutes, cancel_window_hours,
  min_notice_hours, max_days_ahead`;

function publicCoach(c: any) {
  return {
    slug: c.slug, name: c.name, headline: c.headline, bio: c.bio, location: c.location, timezone: c.timezone,
    lessonMinutes: c.lesson_minutes, cancelWindowHours: c.cancel_window_hours,
    minNoticeHours: c.min_notice_hours, maxDaysAhead: c.max_days_ahead,
    payment: { zelle: c.zelle_handle || "", cashapp: c.cashapp_tag || "", venmo: c.venmo_handle || "", note: c.payment_note || "", card: cardCheckoutOn() },
    contactEmail: c.contact_email || "", contactPhone: c.contact_phone || "", credentials: c.credentials || "", venues: c.venues || "", personName: c.person_name || "",
  };
}
function pkgOut(p: any, forCoach = false) {
  return {
    id: p.id, name: p.name, description: p.description, lessonCount: p.lesson_count, priceCents: p.price_cents,
    expiresDays: p.expires_days, active: p.active, sortOrder: p.sort_order,
    kind: p.kind, minPeople: p.min_people, maxPeople: p.max_people, isOffer: Boolean(p.offer_token),
    firstTimeOnly: Boolean(p.first_time_only),
    ...(forCoach ? { offerToken: p.offer_token, offerFor: p.offer_for } : {}),
  };
}

/** What a client pays for a package: group prices are per person. */
function packageTotal(pkg: any, people: number) {
  return pkg.kind === "group" ? pkg.price_cents * people : pkg.price_cents;
}
function partySize(pkg: any, requested: unknown): number {
  if (pkg.kind !== "group") return 1;
  const n = int(requested);
  if (!(n >= pkg.min_people && n <= pkg.max_people)) {
    throw new UserError(`Group lessons are for ${pkg.min_people} to ${pkg.max_people} people.`);
  }
  return n;
}
function lessonOut(l: any) {
  return {
    id: l.id, startsAt: l.starts_at, endsAt: l.ends_at, status: l.status, note: l.client_note,
    purchaseId: l.purchase_id, clientId: l.client_id, clientName: l.client_name,
    releaseStatus: l.release_status ?? null, location: l.location ?? "",
    kind: l.package_kind ?? "private", partySize: l.party_size ?? 1,
  };
}
const LESSON_COLS = `l.*, p.package_kind, p.party_size`;
function purchaseOut(p: any) {
  return {
    id: p.id, clientId: p.client_id, clientName: p.client_name, packageName: p.package_name,
    lessonsTotal: p.lessons_total, lessonsUsed: p.lessons_used ?? null, amountCents: p.amount_cents,
    method: p.method, status: p.status, releasedCents: p.released_cents, refundedCents: p.refunded_cents,
    kind: p.package_kind, partySize: p.party_size,
    heldCents: p.method === "card" && p.status === "paid" ? p.amount_cents - p.released_cents - p.refunded_cents : 0,
    paidAt: p.paid_at, expiresAt: p.expires_at, createdAt: p.created_at,
    submittedAt: p.submitted_at ?? null, reviewNote: p.review_note ?? "",
  };
}

/** Card checkout is off: clients pay by Zelle or Cash App and upload a screenshot. Setting CARD_CHECKOUT=on (with a Stripe key) brings it back.
 *  Card payments made before the switch still finish, show in the dashboard and can be refunded. */
const cardCheckoutOn = () => process.env.CARD_CHECKOUT === "on" && paymentsConfigured();
const METHOD_LABEL: Record<string, string> = { zelle: "Zelle", cashapp: "Cash App", venmo: "Venmo", offline: "in person", card: "card", stripe: "card (Stripe)" };

/** Decodes a screenshot sent as a data: URL. Throws a UserError if it isn't a reasonable image. */
function decodeProof(v: unknown): { mime: string; data: Buffer } {
  const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(v ?? ""));
  if (!m) throw new UserError("Attach a screenshot of your payment.");
  const data = Buffer.from(m[2], "base64");
  if (data.length < 500) throw new UserError("That screenshot looks empty. Try another one.");
  if (data.length > 2 * 1024 * 1024) throw new UserError("That screenshot is too large. Try a smaller one.");
  return { mime: m[1], data };
}

async function coachBySlug(slug: string) {
  const [c] = await q(`SELECT * FROM coaches WHERE slug = $1`, [slug]);
  return c ?? null;
}

/** Busy time for a coach between two instants: booked lessons (padded by buffer) and time off. */
async function busyFor(t: Q, coach: any, from: number, to: number, excludeLessonId = 0): Promise<Busy[]> {
  const pad = coach.buffer_minutes * 60_000;
  const lessons = await t(
    `SELECT starts_at, ends_at FROM lessons WHERE coach_id = $1 AND status = 'booked' AND id <> $4
       AND ends_at > $2 AND starts_at < $3`,
    [coach.id, new Date(from - 86_400_000), new Date(to + 86_400_000), excludeLessonId]);
  const off = await t(
    `SELECT starts_at, ends_at FROM time_off WHERE coach_id = $1 AND ends_at > $2 AND starts_at < $3`,
    [coach.id, new Date(from - 86_400_000), new Date(to + 86_400_000)]);
  return [
    ...lessons.map((l) => ({ start: +new Date(l.starts_at) - pad, end: +new Date(l.ends_at) + pad })),
    ...off.map((o) => ({ start: +new Date(o.starts_at), end: +new Date(o.ends_at) })),
  ];
}

async function slotsFor(t: Q, coach: any, fromDate: string, days: number, excludeLessonId = 0) {
  const windows = await t(`SELECT weekday, start_min, end_min FROM availability WHERE coach_id = $1`, [coach.id]);
  const from = Date.parse(fromDate + "T00:00:00Z") - 86_400_000;
  const busy = await busyFor(t, coach, from, from + (days + 2) * 86_400_000, excludeLessonId);
  return openSlots(coach, windows, busy, fromDate, days);
}

/** Checks a requested start time against the coach's rules; throws if it isn't bookable. */
async function assertBookable(t: Q, coach: any, start: number, excludeLessonId: number, asCoach: boolean) {
  if (!Number.isFinite(start)) throw new UserError("Pick a time.");
  if (asCoach) {
    const end = start + coach.lesson_minutes * 60_000;
    const busy = await busyFor(t, coach, start, end, excludeLessonId);
    if (busy.some((b) => start < b.end && end > b.start)) throw new UserError("That time overlaps another lesson or time off.");
    return;
  }
  const open = await slotsFor(t, coach, localDate(start, coach.timezone), 1, excludeLessonId);
  if (!open.includes(start)) throw new UserError("That time was just taken or isn't available. Pick another.", 409);
}

/** Where a lesson happens: one of the coach's venues, optionally followed by details (an address for in-home). */
function lessonLocation(coach: any, raw: unknown, required: boolean): string {
  const loc = str(raw, 200);
  const venues = String(coach.venues || "").split(/\s*·\s*|\n/).map((v) => v.trim()).filter(Boolean);
  if (!loc) {
    if (required && venues.length) throw new UserError("Pick where you'd like to train.");
    return "";
  }
  if (venues.length && !venues.some((v) => loc.toLowerCase() === v.toLowerCase() || loc.toLowerCase().startsWith(v.toLowerCase() + ":"))) {
    throw new UserError("Pick one of the training locations.");
  }
  // Clients can't book in-home online; it's arranged by message. The coach can still book it.
  if (/home/i.test(loc) && required) throw new UserError("In-home training is arranged directly. Send a message to set it up.");
  return loc;
}

async function bookLesson(coach: any, clientId: number, start: number, note: string, asCoach: boolean, purchaseId = 0, location = "") {
  return tx(async (t) => {
    await t(`SELECT pg_advisory_xact_lock($1)`, [coach.id]);        // one booking at a time per coach
    await assertBookable(t, coach, start, 0, asCoach);
    const credits = (await openCredits(t, clientId)).filter((c) => !purchaseId || c.id === purchaseId);
    const credit = credits.find((c) => !c.expires_at || +new Date(c.expires_at) > start);
    if (!credit) {
      throw new UserError(credits.length
        ? "Your remaining lessons expire before that date. Pick an earlier time."
        : "No lessons left. Buy a package to book.", 402);
    }
    const [l] = await t(
      `INSERT INTO lessons (coach_id, client_id, purchase_id, starts_at, ends_at, client_note, location)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [coach.id, clientId, credit.id, new Date(start), new Date(start + coach.lesson_minutes * 60_000), note, location]);
    return { ...l, package_kind: credit.package_kind, party_size: credit.party_size };
  });
}

/** Confirms a Stripe purchase; the first time it turns paid, emails the coach through the payment-submitted form. */
async function confirmAndNotify(purchaseId: number): Promise<boolean> {
  const [before] = await q(`SELECT status FROM purchases WHERE id = $1`, [purchaseId]);
  const paid = await confirmPurchase(purchaseId);
  if (paid && before?.status === "pending") {
    const [p] = await q(
      `SELECT p.*, c.name, c.email, c.phone FROM purchases p JOIN clients c ON c.id = p.client_id WHERE p.id = $1`, [purchaseId]);
    const site = process.env.URL;
    if (p && site) {
      const fields = {
        "form-name": "payment-submitted", name: p.name, email: p.email, phone: p.phone || "",
        package: p.package_name + (p.package_kind === "group" ? ` (group of ${p.party_size})` : ""),
        amount: `$${(p.amount_cents / 100).toFixed(2)}`, method: "Card (Stripe), already paid. Nothing to approve.",
        review: `${site}/admin?tab=money`,
      };
      await fetch(`${site}/`, {
        method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(fields).toString(),
      }).catch(() => {});
    }
  }
  return paid;
}

const hoursUntil = (d: any) => (+new Date(d) - Date.now()) / 3_600_000;

// ---------- public + client routes ----------

async function clientRoutes(req: Request, slug: string, parts: string[]): Promise<Response> {
  const coach = await coachBySlug(slug);
  if (!coach) return fail(404, "Coach not found.");
  const [a, b, c] = parts;
  const m = req.method;

  if (m === "GET" && !a) {
    const pkgs = await q(
      `SELECT * FROM packages WHERE coach_id = $1 AND active AND offer_token IS NULL ORDER BY sort_order, price_cents`, [coach.id]);
    const token = new URL(req.url).searchParams.get("offer");
    const [offer] = token
      ? await q(`SELECT * FROM packages WHERE coach_id = $1 AND active AND offer_token = $2`, [coach.id, token.slice(0, 100)])
      : [];
    const data = {
      coach: publicCoach(coach), packages: pkgs.map((p) => pkgOut(p)),
      offer: offer ? pkgOut(offer) : null, paymentsReady: paymentsConfigured(),
    };
    return token ? json(data) : cachedJson(data);
  }

  if (m === "POST" && (a === "manual-purchase" || a === "card-purchase")) {
    // No account needed: name + email (+ a screenshot for Zelle / Cash App). The account is created from the email if it's new.
    const d = await body(req);
    const card = a === "card-purchase";
    const method = card ? "stripe" : d.method === "cashapp" ? "cashapp" : d.method === "venmo" ? "venmo" : d.method === "zelle" ? "zelle" : "";
    if (!method) return fail(400, "Pick Zelle, Cash App or Venmo.");
    if (card && !cardCheckoutOn()) return fail(503, "Card payments aren't available. Pay with Zelle, Cash App or Venmo.");
    if (method === "zelle" && !coach.zelle_handle) return fail(400, "Zelle isn't set up yet. Pick another way to pay.");
    if (method === "cashapp" && !coach.cashapp_tag) return fail(400, "Cash App isn't set up yet. Pick another way to pay.");
    if (method === "venmo" && !coach.venmo_handle) return fail(400, "Venmo isn't set up yet. Pick another way to pay.");
    const [pkg] = await q(
      `SELECT * FROM packages WHERE id = $1 AND coach_id = $2 AND active AND (offer_token IS NULL OR offer_token = $3)`,
      [int(d.packageId), coach.id, str(d.offer, 100)]);
    if (!pkg) return fail(404, "That package isn't available.");
    if (str(d.website)) return fail(400, "Something went wrong. Try again.");      // honeypot: only bots fill it
    const people = partySize(pkg, d.people);
    const proof = card ? null : decodeProof(d.proof);
    // Rate limits: a handful per sender per day, and a cap on how much can wait for review at once.
    const ip = clientIp(req);
    if (ip) {
      const [{ n: fromIp }] = await q(
        `SELECT COUNT(*)::int AS n FROM purchases WHERE coach_id = $1 AND submit_ip = $2 AND submitted_at > NOW() - INTERVAL '1 day'`,
        [coach.id, ip]);
      if (fromIp >= (card ? 10 : 5)) return fail(429, "Too many payments from this device today. Contact your coach directly.");
    }
    if (!card) {
      const [{ n: waitingNow }] = await q(
        `SELECT COUNT(*)::int AS n FROM purchases WHERE coach_id = $1 AND status = 'pending' AND method IN ('zelle', 'cashapp', 'venmo')`, [coach.id]);
      if (waitingNow >= 60) return fail(429, "Payments are backed up right now. Contact your coach directly.");
    }

    // Signed-in clients buy on their own account; everyone else is matched or created by email.
    const sessionClientId = await sessionUser(req, "client");
    const [signedIn] = sessionClientId ? await q(`SELECT * FROM clients WHERE id = $1 AND coach_id = $2`, [sessionClientId, coach.id]) : [];
    let client = signedIn, created = false;
    const phone = str(d.phone, 30);
    if (!(client && validPhone(client.phone)) && !validPhone(phone)) return fail(400, PHONE_MSG);
    if (!client) {
      const email = normEmail(d.email), name = str(d.name, 80);
      if (!name) return fail(400, "Add your name.");
      if (!validEmail(email)) return fail(400, "Enter a valid email address.");
      [client] = await q(`SELECT * FROM clients WHERE coach_id = $1 AND email = $2`, [coach.id, email]);
      if (!client) {
        [client] = await q(
          `INSERT INTO clients (coach_id, email, password_hash, name, phone) VALUES ($1, $2, NULL, $3, $4) RETURNING *`,
          [coach.id, email, name, phone]);
        created = true;
      }
    }
    if (!validPhone(client.phone) && validPhone(phone)) await q(`UPDATE clients SET phone = $2 WHERE id = $1`, [client.id, phone]);
    if (pkg.first_time_only) {
      const [{ n: before }] = await q(
        `SELECT COUNT(*)::int AS n FROM purchases WHERE client_id = $1 AND (status IN ('paid', 'refunded')
           OR (status = 'pending' AND package_id = $2 AND method IN ('zelle', 'cashapp', 'venmo')))`, [client.id, pkg.id]);
      if (before) return fail(400, `The ${pkg.name} is for new clients only. Pick another package.`);
    }
    const [{ n }] = await q(
      `SELECT COUNT(*)::int AS n FROM purchases WHERE client_id = $1 AND status = 'pending' AND submitted_at > NOW() - INTERVAL '1 day'`,
      [client.id]);
    if (n >= (card ? 10 : 5)) return fail(429, "You have several payments waiting already. Contact your coach directly.");

    const total = packageTotal(pkg, people);
    const purchase = await tx(async (t) => {
      const [p] = await t(
        `INSERT INTO purchases (coach_id, client_id, package_id, package_name, lessons_total, amount_cents, method, status,
           package_kind, party_size, submitted_at, submit_ip)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending', $8, $9, NOW(), $10) RETURNING *`,
        [coach.id, client.id, pkg.id, pkg.name, pkg.lesson_count, total, method, pkg.kind, people, ip || ""]);
      if (proof) await t(`INSERT INTO payment_proofs (purchase_id, mime, data) VALUES ($1, $2, $3)`, [p.id, proof.mime, proof.data]);
      return p;
    });

    if (card) {
      // Straight to Stripe Checkout. The price is charged as listed: no sales tax is added.
      const base = `${origin(req)}/${coach.slug}`;
      try {
        const s = await payments().createCheckout({
          purchaseId: purchase.id, coachId: coach.id, amountCents: total,
          name: `${pkg.name} with ${coach.name}`,
          description: `${pkg.lesson_count} lesson${pkg.lesson_count > 1 ? "s" : ""}`
            + (pkg.kind === "group" ? ` · group of ${people} at $${(pkg.price_cents / 100).toFixed(2)} per person` : ""),
          email: client.email,
          successUrl: `${base}?paid={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${base}?canceled=1`,
        });
        await q(`UPDATE purchases SET stripe_session_id = $2 WHERE id = $1`, [purchase.id, s.id]);
        return json({ url: s.url, purchaseId: purchase.id }, 201);
      } catch (e: any) {
        await q(`UPDATE purchases SET status = 'canceled' WHERE id = $1`, [purchase.id]);
        console.error("checkout failed", e);
        // Stripe's own message (never contains the key) helps the coach fix setup problems like missing key permissions.
        const why = String(e?.raw?.message || e?.message || "").replace(/\b[rs]k_(live|test)_\w+/g, "[key]").slice(0, 300);
        return fail(502, `Couldn't start card checkout. Try again in a minute, or pay with Zelle or Cash App.${why ? ` (Stripe: ${why})` : ""}`);
      }
    }

    // A brand-new account is signed in on this device right away. Existing accounts sign in as usual.
    const token = created || signedIn ? (signedIn ? null : await createSession("client", client.id)) : null;
    return json({
      purchaseId: purchase.id, amountCents: purchase.amount_cents, email: client.email,
      accountCreated: created, token, needsPassword: !client.password_hash,
    }, 201);
  }

  if (m === "POST" && a === "card-return") {
    // Back from Stripe Checkout. The Checkout Session id in the return URL is only known to the buyer.
    const d = await body(req);
    const sid = str(d.session, 255);
    const [p] = sid ? await q(
      `SELECT p.*, c.email, c.password_hash FROM purchases p JOIN clients c ON c.id = p.client_id
       WHERE p.stripe_session_id = $1 AND p.coach_id = $2`, [sid, coach.id]) : [];
    if (!p) return fail(404, "We couldn't find that payment.");
    const paid = await confirmAndNotify(p.id);
    // Accounts without a password yet are signed in on this device, same as a Zelle / Cash App purchase.
    const signedInAs = await sessionUser(req, "client");
    const token = paid && !p.password_hash && signedInAs !== p.client_id ? await createSession("client", p.client_id) : null;
    return json({ paid, amountCents: p.amount_cents, email: p.email, packageName: p.package_name,
      accountCreated: !p.password_hash, token, needsPassword: !p.password_hash });
  }

  if (m === "POST" && a === "inquiries") {
    const d = await body(req);
    if (str(d.website)) return json({ ok: true });            // honeypot: bots fill every field
    const name = str(d.name, 80), email = normEmail(d.email);
    if (!name) return fail(400, "Add your name.");
    if (!validEmail(email)) return fail(400, "Enter a valid email address.");
    if (!validPhone(d.phone)) return fail(400, PHONE_MSG);
    const [{ n }] = await q(
      `SELECT COUNT(*)::int AS n FROM inquiries WHERE coach_id = $1 AND email = $2 AND created_at > NOW() - INTERVAL '1 day'`,
      [coach.id, email]);
    if (n >= 3) return fail(429, "We already have your request. We'll be in touch soon.");
    await q(
      `INSERT INTO inquiries (coach_id, kind, name, email, phone, company, group_size, message)
       VALUES ($1, 'corporate', $2, $3, $4, $5, $6, $7)`,
      [coach.id, name, email, str(d.phone, 30), str(d.company, 120), str(d.groupSize, 60), str(d.message, 3000)]);
    return json({ ok: true }, 201);
  }

  if (m === "GET" && a === "slots") {
    const url = new URL(req.url);
    const from = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("from") ?? "") ? url.searchParams.get("from")! : localDate(Date.now(), coach.timezone);
    const days = Math.min(14, Math.max(1, int(url.searchParams.get("days")) || 7));
    const exclude = int(url.searchParams.get("exclude")) || 0;
    const slots = await slotsFor(q, coach, from, days, exclude);
    return json({ timezone: coach.timezone, slots: slots.map((s) => new Date(s).toISOString()) });
  }

  if (m === "POST" && a === "signup") {
    const d = await body(req);
    const email = normEmail(d.email), name = str(d.name, 80), phone = str(d.phone, 30), pw = String(d.password ?? "");
    if (!name) return fail(400, "Add your name.");
    if (!validEmail(email)) return fail(400, "Enter a valid email address.");
    if (!validPhone(phone)) return fail(400, PHONE_MSG);
    if (pw.length < 8) return fail(400, "Use at least 8 characters for your password.");
    const [exists] = await q(`SELECT id FROM clients WHERE coach_id = $1 AND email = $2`, [coach.id, email]);
    if (exists) return fail(409, "You already have an account. Sign in instead.");
    const [row] = await q(
      `INSERT INTO clients (coach_id, email, password_hash, name, phone) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [coach.id, email, await hashPassword(pw), name, phone]);
    return json({ token: await createSession("client", row.id) }, 201);
  }

  if (m === "POST" && a === "login") {
    const d = await body(req);
    const [row] = await q(`SELECT * FROM clients WHERE coach_id = $1 AND email = $2`, [coach.id, normEmail(d.email)]);
    const err = await verifyLogin("clients", row, String(d.password ?? ""));
    if (err) return fail(401, err);
    return json({ token: await createSession("client", row.id) });
  }

  // Everything below needs a signed-in client of this coach.
  const clientId = await sessionUser(req, "client");
  const [client] = clientId ? await q(`SELECT * FROM clients WHERE id = $1 AND coach_id = $2`, [clientId, coach.id]) : [];
  if (!client) return fail(401, "Sign in to continue.");

  if (m === "POST" && a === "logout") { await endSession(req); return json({ ok: true }); }

  if (m === "POST" && a === "password") {
    const d = await body(req);
    const pw = String(d.password ?? "");
    if (pw.length < 8) return fail(400, "Use at least 8 characters for your password.");
    await q(`UPDATE clients SET password_hash = $2 WHERE id = $1`, [client.id, await hashPassword(pw)]);
    return json({ ok: true });
  }

  if (m === "GET" && a === "me") {
    const credits = await openCredits(q, client.id);
    const lessons = await q(
      `SELECT ${LESSON_COLS} FROM lessons l JOIN purchases p ON p.id = l.purchase_id
       WHERE l.client_id = $1 AND (l.status = 'booked' OR l.starts_at > NOW() - INTERVAL '120 days')
       ORDER BY l.starts_at DESC LIMIT 100`, [client.id]);
    const purchases = await q(
      `SELECT p.*, (SELECT COUNT(*)::int FROM lessons l WHERE l.purchase_id = p.id AND l.status <> 'canceled') AS lessons_used
       FROM purchases p WHERE client_id = $1
         AND (status IN ('paid', 'refunded') OR (method IN ('zelle', 'cashapp', 'venmo') AND status IN ('pending', 'rejected')))
       ORDER BY created_at DESC`, [client.id]);
    return json({
      client: { name: client.name, email: client.email, phone: client.phone, hasPassword: Boolean(client.password_hash) },
      creditsRemaining: credits.reduce((s, c) => s + c.remaining, 0),
      credits: credits.map((c) => ({
        purchaseId: c.id, packageName: c.package_name, remaining: c.remaining, expiresAt: c.expires_at,
        kind: c.package_kind, partySize: c.party_size,
      })),
      lessons: lessons.map(lessonOut),
      purchases: purchases.map((p) => ({ ...purchaseOut(p), heldCents: undefined, releasedCents: undefined })),
    });
  }

  if (m === "POST" && a === "checkout") {
    const d = await body(req);
    const [pkg] = await q(
      `SELECT * FROM packages WHERE id = $1 AND coach_id = $2 AND active AND (offer_token IS NULL OR offer_token = $3)`,
      [int(d.packageId), coach.id, str(d.offer, 100)]);
    if (!pkg) return fail(404, "That package isn't available.");
    if (!cardCheckoutOn()) return fail(503, "Card payments aren't available. Pay with Zelle, Cash App or Venmo.");
    const people = partySize(pkg, d.people);
    const total = packageTotal(pkg, people);
    const [p] = await q(
      `INSERT INTO purchases (coach_id, client_id, package_id, package_name, lessons_total, amount_cents, method, package_kind, party_size)
       VALUES ($1, $2, $3, $4, $5, $6, 'card', $7, $8) RETURNING id`,
      [coach.id, client.id, pkg.id, pkg.name, pkg.lesson_count, total, pkg.kind, people]);
    const base = `${origin(req)}/${coach.slug}`;
    try {
      const s = await payments().createCheckout({
        purchaseId: p.id, coachId: coach.id, amountCents: total,
        name: `${pkg.name} with ${coach.name}`,
        description: `${pkg.lesson_count} lesson${pkg.lesson_count > 1 ? "s" : ""}`
          + (pkg.kind === "group" ? ` · group of ${people} at $${(pkg.price_cents / 100).toFixed(2)} per person` : "")
          + (pkg.expires_days > 0 ? ` · use within ${pkg.expires_days} days` : ""),
        email: client.email,
        successUrl: `${base}?paid=${p.id}`,
        cancelUrl: `${base}?canceled=${p.id}`,
      });
      await q(`UPDATE purchases SET stripe_session_id = $2 WHERE id = $1`, [p.id, s.id]);
      return json({ url: s.url, purchaseId: p.id });
    } catch (e: any) {
      await q(`UPDATE purchases SET status = 'canceled' WHERE id = $1`, [p.id]);
      console.error("checkout failed", e);
      return fail(502, "Couldn't start checkout. Try again in a minute.");
    }
  }

  if (m === "POST" && a === "purchases" && c === "confirm") {
    const [p] = await q(`SELECT id FROM purchases WHERE id = $1 AND client_id = $2`, [int(b), client.id]);
    if (!p) return fail(404, "Purchase not found.");
    return json({ paid: await confirmAndNotify(p.id) });
  }

  if (m === "POST" && a === "lessons" && !b) {
    const d = await body(req);
    const l = await bookLesson(coach, client.id, Date.parse(String(d.startsAt)), str(d.note, 500), false, int(d.purchaseId) || 0, lessonLocation(coach, d.location, true));
    return json({ lesson: lessonOut(l) }, 201);
  }

  if (m === "POST" && a === "lessons" && (c === "reschedule" || c === "cancel")) {
    const d = await body(req);
    const lessonId = int(b);
    const result = await tx(async (t) => {
      await t(`SELECT pg_advisory_xact_lock($1)`, [coach.id]);
      const [l] = await t(`SELECT * FROM lessons WHERE id = $1 AND client_id = $2 FOR UPDATE`, [lessonId, client.id]);
      if (!l || l.status !== "booked") throw new UserError("That lesson can't be changed.", 404);
      if (hoursUntil(l.starts_at) < coach.cancel_window_hours) {
        throw new UserError(`Lessons can only be changed online up to ${coach.cancel_window_hours} hours ahead. Contact ${coach.name} directly.`, 403);
      }
      if (c === "cancel") {
        const [u] = await t(`UPDATE lessons SET status = 'canceled', closed_at = NOW() WHERE id = $1 RETURNING *`, [l.id]);
        return u;
      }
      const start = Date.parse(String(d.startsAt));
      await assertBookable(t, coach, start, l.id, false);
      const [p] = await t(`SELECT expires_at FROM purchases WHERE id = $1`, [l.purchase_id]);
      if (p.expires_at && +new Date(p.expires_at) <= start) throw new UserError("This lesson's package expires before that date.");
      const [u] = await t(`UPDATE lessons SET starts_at = $2, ends_at = $3 WHERE id = $1 RETURNING *`,
        [l.id, new Date(start), new Date(start + coach.lesson_minutes * 60_000)]);
      return u;
    });
    return json({ lesson: lessonOut(result) });
  }

  return fail(404, "Not found.");
}

// ---------- coach routes ----------

async function coachDashboard(coach: any) {
  const id = coach.id;
  const [money] = await q(
    `SELECT
       COALESCE((SELECT SUM(amount_cents - released_cents - refunded_cents) FROM purchases
                 WHERE coach_id = $1 AND method = 'card' AND status = 'paid'), 0)::int AS held,
       COALESCE((SELECT SUM(amount_cents - fee_cents) FROM releases WHERE coach_id = $1 AND status IN ('pending', 'failed')), 0)::int AS releasing,
       COALESCE((SELECT SUM(amount_cents - fee_cents) FROM releases WHERE coach_id = $1 AND status = 'sent'
                 AND sent_at >= date_trunc('month', NOW() AT TIME ZONE $2) AT TIME ZONE $2), 0)::int AS sent_month,
       COALESCE((SELECT SUM(amount_cents - fee_cents) FROM releases WHERE coach_id = $1 AND status = 'sent'), 0)::int AS sent_total,
       COALESCE((SELECT SUM(amount_cents) FROM releases WHERE coach_id = $1 AND status = 'not_held'
                 AND created_at >= date_trunc('month', NOW() AT TIME ZONE $2) AT TIME ZONE $2), 0)::int AS offline_month`,
    [id, coach.timezone]);
  const lessons = await q(
    `SELECT ${LESSON_COLS}, c.name AS client_name, r.status AS release_status FROM lessons l
     JOIN clients c ON c.id = l.client_id JOIN purchases p ON p.id = l.purchase_id
     LEFT JOIN releases r ON r.lesson_id = l.id
     WHERE l.coach_id = $1 AND (l.status = 'booked' OR l.starts_at > NOW() - INTERVAL '30 days')
     ORDER BY l.starts_at`, [id]);
  const clients = await q(
    `SELECT c.id, c.name, c.email, c.phone, c.notes, c.created_at,
       COALESCE((SELECT SUM(p.lessons_total - (SELECT COUNT(*) FROM lessons l WHERE l.purchase_id = p.id
                   AND l.status IN ('booked', 'completed', 'no_show', 'late_cancel')))
                 FROM purchases p WHERE p.client_id = c.id AND p.status = 'paid'
                   AND (p.expires_at IS NULL OR p.expires_at > NOW())), 0)::int AS credits,
       (SELECT MIN(starts_at) FROM lessons l WHERE l.client_id = c.id AND l.status = 'booked' AND l.starts_at > NOW()) AS next_lesson
     FROM clients c WHERE c.coach_id = $1 ORDER BY c.name`, [id]);
  const purchases = await q(
    `SELECT p.*, c.name AS client_name,
       (SELECT COUNT(*)::int FROM lessons l WHERE l.purchase_id = p.id
          AND l.status IN ('booked', 'completed', 'no_show', 'late_cancel')) AS lessons_used
     FROM purchases p JOIN clients c ON c.id = p.client_id
     WHERE p.coach_id = $1 AND p.status IN ('paid', 'refunded') ORDER BY p.created_at DESC LIMIT 200`, [id]);
  const releases = await q(
    `SELECT r.*, c.name AS client_name, p.package_name, l.starts_at AS lesson_at FROM releases r
     JOIN purchases p ON p.id = r.purchase_id JOIN clients c ON c.id = p.client_id
     LEFT JOIN lessons l ON l.id = r.lesson_id
     WHERE r.coach_id = $1 ORDER BY r.created_at DESC LIMIT 100`, [id]);
  const packages = await q(`SELECT * FROM packages WHERE coach_id = $1 ORDER BY active DESC, sort_order, price_cents`, [id]);
  const availability = await q(`SELECT weekday, start_min, end_min FROM availability WHERE coach_id = $1 ORDER BY weekday, start_min`, [id]);
  const timeOff = await q(`SELECT * FROM time_off WHERE coach_id = $1 AND ends_at > NOW() ORDER BY starts_at`, [id]);
  const reviews = await q(
    `SELECT p.*, c.name AS client_name, c.email AS client_email, c.phone AS client_phone FROM purchases p
     JOIN clients c ON c.id = p.client_id
     WHERE p.coach_id = $1 AND p.method IN ('zelle', 'cashapp', 'venmo') AND p.status = 'pending'
     ORDER BY p.submitted_at`, [id]);
  const inquiries = await q(
    `SELECT * FROM inquiries WHERE coach_id = $1 AND (status <> 'closed' OR created_at > NOW() - INTERVAL '90 days')
     ORDER BY (status = 'new') DESC, created_at DESC LIMIT 100`, [id]);

  return {
    coach: {
      ...publicCoach(coach), email: coach.email, slotStepMinutes: coach.slot_step_minutes, bufferMinutes: coach.buffer_minutes,
      stripeConnected: Boolean(coach.stripe_account_id), payoutsReady: coach.stripe_payouts_ready,
      zelleHandle: coach.zelle_handle, cashappTag: coach.cashapp_tag, venmoHandle: coach.venmo_handle, paymentNote: coach.payment_note,
    },
    reviews: reviews.map((p) => ({ ...purchaseOut(p), clientEmail: p.client_email, clientPhone: p.client_phone, methodLabel: METHOD_LABEL[p.method] })),
    paymentsReady: paymentsConfigured(),
    paymentsFake: process.env.PAYMENTS_MODE === "fake",
    money: {
      heldCents: money.held, releasingCents: money.releasing, sentMonthCents: money.sent_month,
      sentTotalCents: money.sent_total, offlineMonthCents: money.offline_month,
    },
    lessons: lessons.map(lessonOut),
    clients: clients.map((c) => ({ id: c.id, name: c.name, email: c.email, phone: c.phone, notes: c.notes, credits: c.credits, nextLesson: c.next_lesson, createdAt: c.created_at })),
    purchases: purchases.map(purchaseOut),
    releases: releases.map((r) => ({
      id: r.id, kind: r.kind, clientName: r.client_name, packageName: r.package_name, lessonAt: r.lesson_at,
      amountCents: r.amount_cents, feeCents: r.fee_cents, status: r.status, error: r.error, createdAt: r.created_at, sentAt: r.sent_at,
    })),
    packages: packages.map((p) => pkgOut(p, true)),
    inquiries: inquiries.map((i) => ({
      id: i.id, name: i.name, email: i.email, phone: i.phone, company: i.company, groupSize: i.group_size,
      message: i.message, status: i.status, createdAt: i.created_at,
    })),
    availability: availability.map((w) => ({ weekday: w.weekday, startMin: w.start_min, endMin: w.end_min })),
    timeOff: timeOff.map((o) => ({ id: o.id, startsAt: o.starts_at, endsAt: o.ends_at, note: o.note })),
  };
}

/** Fills the owner's account with the site's setup (src/defaults.ts): profile, payment details, hours, packages. */
async function applyFirstCoachSetup(coachId: number) {
  const s = FIRST_COACH_SETUP;
  await tx(async (t) => {
    await t(
      `UPDATE coaches SET person_name = $2, headline = $3, bio = $4, location = $5, venues = $6, credentials = $7,
         contact_email = $8, contact_phone = $9, zelle_handle = $10, cashapp_tag = $11, timezone = $12,
         cancel_window_hours = $13, min_notice_hours = $14, venmo_handle = $15 WHERE id = $1`,
      [coachId, s.person_name, s.headline, s.bio, s.location, s.venues, s.credentials, s.contact_email, s.contact_phone,
       s.zelle_handle, s.cashapp_tag, s.timezone, s.cancel_window_hours, s.min_notice_hours, s.venmo_handle]);
    for (const w of s.availability) {
      await t(`INSERT INTO availability (coach_id, weekday, start_min, end_min) VALUES ($1, $2, $3, $4)`, [coachId, w.weekday, w.start, w.end]);
    }
    await insertStarterPackages(t, coachId);
  });
}

async function insertStarterPackages(t: Q, coachId: number) {
  for (const [name, desc, count, price, kind, minP, maxP, sort, firstTime] of STARTER_PACKAGES) {
    await t(
      `INSERT INTO packages (coach_id, name, description, lesson_count, price_cents, expires_days, sort_order, kind, min_people, max_people, first_time_only)
       VALUES ($1, $2, $3, $4, $5, 0, $6, $7, $8, $9, $10)`,
      [coachId, name, desc, count, price, sort, kind, minP, maxP, Boolean(firstTime)]);
  }
}

async function coachRoutes(req: Request, parts: string[]): Promise<Response> {
  const [a, b, c] = parts;
  const m = req.method;

  if (m === "POST" && a === "signup") {
    const d = await body(req);
    const [{ n }] = await q(`SELECT COUNT(*)::int AS n FROM coaches`);
    const code = process.env.COACH_SIGNUP_CODE;
    // The very first coach (the owner) can always sign up. After that, a signup code is required.
    if (n > 0 && (!code || String(d.code ?? "") !== code)) return fail(403, "Coach sign-up needs an invite code.");
    const email = normEmail(d.email), name = str(d.name, 80), slug = str(d.slug, 40).toLowerCase(), pw = String(d.password ?? "");
    const tz = validTimeZone(str(d.timezone, 60)) ? str(d.timezone, 60) : "America/Chicago";
    if (!name) return fail(400, "Add your name.");
    if (!validEmail(email)) return fail(400, "Enter a valid email address.");
    if (!validSlug(slug)) return fail(400, "Your page address can use 3–40 lowercase letters, numbers and dashes.");
    if (pw.length < 10) return fail(400, "Use at least 10 characters for your password.");
    const taken = await q(`SELECT 1 FROM coaches WHERE email = $1 OR slug = $2`, [email, slug]);
    if (taken.length) return fail(409, "That email or page address is already in use.");
    const [row] = await q(
      `INSERT INTO coaches (slug, email, password_hash, name, timezone) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [slug, email, await hashPassword(pw), name, tz]);
    if (n === 0) await applyFirstCoachSetup(row.id);
    return json({ token: await createSession("coach", row.id) }, 201);
  }

  if (m === "POST" && a === "login") {
    const d = await body(req);
    const [row] = await q(`SELECT * FROM coaches WHERE email = $1`, [normEmail(d.email)]);
    const err = await verifyLogin("coaches", row, String(d.password ?? ""));
    if (err) return fail(401, err);
    return json({ token: await createSession("coach", row.id) });
  }

  const coachId = await sessionUser(req, "coach");
  const [coach] = coachId ? await q(`SELECT * FROM coaches WHERE id = $1`, [coachId]) : [];
  if (!coach) return fail(401, "Sign in to continue.");

  if (m === "POST" && a === "logout") { await endSession(req); return json({ ok: true }); }
  if (m === "GET" && a === "dashboard") return json(await coachDashboard(coach));

  if (m === "PUT" && a === "profile") {
    const d = await body(req);
    const slug = d.slug === undefined ? coach.slug : str(d.slug, 40).toLowerCase();
    if (!validSlug(slug)) return fail(400, "Your page address can use 3–40 lowercase letters, numbers and dashes.");
    if (slug !== coach.slug && (await q(`SELECT 1 FROM coaches WHERE slug = $1`, [slug])).length) return fail(409, "That page address is taken.");
    const tz = d.timezone === undefined ? coach.timezone : str(d.timezone, 60);
    if (!validTimeZone(tz)) return fail(400, "Unknown time zone.");
    const n = (v: unknown, cur: number, lo: number, hi: number) => {
      if (v === undefined) return cur;
      const x = int(v);
      if (!(x >= lo && x <= hi)) throw new UserError(`Pick a number from ${lo} to ${hi}.`);
      return x;
    };
    await q(
      `UPDATE coaches SET slug = $2, name = $3, headline = $4, bio = $5, location = $6, timezone = $7,
         lesson_minutes = $8, slot_step_minutes = $9, buffer_minutes = $10, min_notice_hours = $11,
         max_days_ahead = $12, cancel_window_hours = $13 WHERE id = $1`,
      [coach.id, slug,
       d.name === undefined ? coach.name : str(d.name, 80) || coach.name,
       d.headline === undefined ? coach.headline : str(d.headline, 140),
       d.bio === undefined ? coach.bio : str(d.bio, 4000),
       d.location === undefined ? coach.location : str(d.location, 140),
       tz,
       n(d.lessonMinutes, coach.lesson_minutes, 15, 240),
       n(d.slotStepMinutes, coach.slot_step_minutes, 5, 240),
       n(d.bufferMinutes, coach.buffer_minutes, 0, 120),
       n(d.minNoticeHours, coach.min_notice_hours, 0, 168),
       n(d.maxDaysAhead, coach.max_days_ahead, 1, 365),
       n(d.cancelWindowHours, coach.cancel_window_hours, 0, 168)]);
    if (d.venues !== undefined) await q(`UPDATE coaches SET venues = $2 WHERE id = $1`, [coach.id, str(d.venues, 300)]);
    if (d.personName !== undefined) await q(`UPDATE coaches SET person_name = $2 WHERE id = $1`, [coach.id, str(d.personName, 80)]);
    if (d.contactEmail !== undefined || d.contactPhone !== undefined || d.credentials !== undefined) {
      const ce = d.contactEmail === undefined ? coach.contact_email : str(d.contactEmail, 254);   // keep the capitalization as typed
      if (ce && !validEmail(normEmail(ce))) return fail(400, "Enter a valid contact email, or leave it blank.");
      await q(`UPDATE coaches SET contact_email = $2, contact_phone = $3, credentials = $4 WHERE id = $1`,
        [coach.id, ce, d.contactPhone === undefined ? coach.contact_phone : str(d.contactPhone, 40),
         d.credentials === undefined ? coach.credentials : str(d.credentials, 300)]);
    }
    if (d.zelleHandle !== undefined || d.cashappTag !== undefined || d.venmoHandle !== undefined || d.paymentNote !== undefined) {
      let tag = d.cashappTag === undefined ? coach.cashapp_tag : str(d.cashappTag, 40).replace(/\s+/g, "");
      if (tag && !tag.startsWith("$")) tag = "$" + tag;
      if (tag && !/^\$[A-Za-z][A-Za-z0-9_]{0,19}$/.test(tag)) return fail(400, "A Cash App $cashtag is a $ followed by up to 20 letters or numbers.");
      const venmo = d.venmoHandle === undefined ? coach.venmo_handle : str(d.venmoHandle, 40).replace(/\s+/g, "").replace(/^@/, "");
      if (venmo && !/^[A-Za-z0-9_-]{5,30}$/.test(venmo)) return fail(400, "A Venmo username is 5 to 30 letters, numbers, dashes or underscores.");
      await q(`UPDATE coaches SET zelle_handle = $2, cashapp_tag = $3, payment_note = $4, venmo_handle = $5 WHERE id = $1`,
        [coach.id, d.zelleHandle === undefined ? coach.zelle_handle : str(d.zelleHandle, 120),
         tag, d.paymentNote === undefined ? coach.payment_note : str(d.paymentNote, 400), venmo]);
    }
    return json({ ok: true });
  }

  if (m === "PUT" && a === "availability") {
    const d = await body(req);
    const windows = Array.isArray(d.windows) ? d.windows.slice(0, 100) : [];
    for (const w of windows) {
      if (!(int(w.weekday) >= 0 && int(w.weekday) <= 6 && int(w.startMin) >= 0 && int(w.endMin) <= 1440 && int(w.endMin) > int(w.startMin))) {
        return fail(400, "Each time window needs a day and an end after its start.");
      }
    }
    await tx(async (t) => {
      await t(`DELETE FROM availability WHERE coach_id = $1`, [coach.id]);
      for (const w of windows) {
        await t(`INSERT INTO availability (coach_id, weekday, start_min, end_min) VALUES ($1, $2, $3, $4)`,
          [coach.id, int(w.weekday), int(w.startMin), int(w.endMin)]);
      }
    });
    return json({ ok: true });
  }

  if (m === "POST" && a === "time-off") {
    const d = await body(req);
    const s = Date.parse(String(d.startsAt)), e = Date.parse(String(d.endsAt));
    if (!(s < e)) return fail(400, "The end has to be after the start.");
    await q(`INSERT INTO time_off (coach_id, starts_at, ends_at, note) VALUES ($1, $2, $3, $4)`,
      [coach.id, new Date(s), new Date(e), str(d.note, 140)]);
    return json({ ok: true }, 201);
  }
  if (m === "DELETE" && a === "time-off") {
    await q(`DELETE FROM time_off WHERE id = $1 AND coach_id = $2`, [int(b), coach.id]);
    return json({ ok: true });
  }

  if ((m === "POST" || m === "PUT") && a === "packages") {
    const d = await body(req);
    const name = str(d.name, 80), lessons = int(d.lessonCount), price = int(d.priceCents), days = int(d.expiresDays ?? 0);
    const kind = d.kind === "group" ? "group" : "private";
    const minP = kind === "group" ? int(d.minPeople) : 1, maxP = kind === "group" ? int(d.maxPeople) : 1;
    if (kind === "group" && !(minP >= 2 && maxP >= minP && maxP <= 100)) return fail(400, "Set a group size, like 3 to 6 people.");
    const offerFor = str(d.offerFor, 120);
    if (!name) return fail(400, "Name the package.");
    if (!(lessons >= 1 && lessons <= 100)) return fail(400, "Lessons must be 1 to 100.");
    if (!(price >= 100)) return fail(400, "Price must be at least $1.");
    if (!(days >= 0 && days <= 365)) return fail(400, "Use-by must be 0 (never expires) to 365 days.");
    if (m === "POST") {
      const token = d.offer ? randomBytes(9).toString("base64url") : null;
      const [p] = await q(
        `INSERT INTO packages (coach_id, name, description, lesson_count, price_cents, expires_days, sort_order,
           kind, min_people, max_people, offer_token, offer_for, first_time_only)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13) RETURNING *`,
        [coach.id, name, str(d.description, 1000), lessons, price, days, int(d.sortOrder) || 0, kind, minP, maxP, token, offerFor, d.firstTimeOnly === true]);
      return json({ package: pkgOut(p, true) }, 201);
    }
    // Editing changes the package for future buyers only; past purchases keep their own copy of the terms.
    const [p] = await q(
      `UPDATE packages SET name = $3, description = $4, lesson_count = $5, price_cents = $6, expires_days = $7,
         active = $8, sort_order = $9, kind = $10, min_people = $11, max_people = $12, offer_for = $13, first_time_only = $14
       WHERE id = $1 AND coach_id = $2 RETURNING *`,
      [int(b), coach.id, name, str(d.description, 1000), lessons, price, days, d.active !== false, int(d.sortOrder) || 0,
       kind, minP, maxP, offerFor, d.firstTimeOnly === true]);
    if (!p) return fail(404, "Package not found.");
    return json({ package: pkgOut(p, true) });
  }

  if (m === "POST" && a === "starter-packages") {
    // One-tap starting lineup: $125 single, 8-pack at $110, 12-pack at $100, plus $50/person small groups.
    const [{ n }] = await q(`SELECT COUNT(*)::int AS n FROM packages WHERE coach_id = $1`, [coach.id]);
    if (n > 0) return fail(409, "You already have packages.");
    await insertStarterPackages(q, coach.id);
    return json({ ok: true }, 201);
  }

  if (m === "PUT" && a === "inquiries") {
    const d = await body(req);
    const status = ["new", "replied", "closed"].includes(d.status) ? d.status : "replied";
    await q(`UPDATE inquiries SET status = $3 WHERE id = $1 AND coach_id = $2`, [int(b), coach.id, status]);
    return json({ ok: true });
  }

  if (m === "PUT" && a === "clients") {
    const d = await body(req);
    const [cl] = await q(`SELECT * FROM clients WHERE id = $1 AND coach_id = $2`, [int(b), coach.id]);
    if (!cl) return fail(404, "Client not found.");
    if (d.notes !== undefined) await q(`UPDATE clients SET notes = $2 WHERE id = $1`, [cl.id, str(d.notes, 4000)]);
    if (d.phone !== undefined) await q(`UPDATE clients SET phone = $2 WHERE id = $1`, [cl.id, str(d.phone, 30)]);
    if (d.tempPassword !== undefined) {
      const pw = String(d.tempPassword);
      if (pw.length < 8) return fail(400, "Temporary password needs at least 8 characters.");
      await q(`UPDATE clients SET password_hash = $2, failed_logins = 0, locked_until = NULL WHERE id = $1`, [cl.id, await hashPassword(pw)]);
      await q(`DELETE FROM sessions WHERE role = 'client' AND user_id = $1`, [cl.id]);
    }
    return json({ ok: true });
  }

  if (m === "POST" && a === "clients" && !b) {
    // Coach adds a client by hand (e.g. someone who pays in person). They can sign in later with this password.
    const d = await body(req);
    const email = normEmail(d.email), name = str(d.name, 80), pw = String(d.tempPassword ?? "");
    if (!name) return fail(400, "Add the client's name.");
    if (!validEmail(email)) return fail(400, "Enter a valid email address.");
    if (pw.length < 8) return fail(400, "Temporary password needs at least 8 characters.");
    if ((await q(`SELECT 1 FROM clients WHERE coach_id = $1 AND email = $2`, [coach.id, email])).length) return fail(409, "That client already exists.");
    const [row] = await q(
      `INSERT INTO clients (coach_id, email, password_hash, name, phone) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [coach.id, email, await hashPassword(pw), name, str(d.phone, 30)]);
    return json({ id: row.id }, 201);
  }

  if (m === "POST" && a === "purchases" && b === "offline") {
    // Package paid outside the site (cash, Zelle, Venmo). Gives credits; nothing is held.
    const d = await body(req);
    const [cl] = await q(`SELECT id FROM clients WHERE id = $1 AND coach_id = $2`, [int(d.clientId), coach.id]);
    const [pkg] = await q(`SELECT * FROM packages WHERE id = $1 AND coach_id = $2`, [int(d.packageId), coach.id]);
    if (!cl || !pkg) return fail(404, "Pick a client and a package.");
    const people = partySize(pkg, d.people ?? pkg.min_people);
    const amount = d.amountCents === undefined ? packageTotal(pkg, people) : int(d.amountCents);
    if (!(amount >= 0)) return fail(400, "Enter the amount paid.");
    await q(
      `INSERT INTO purchases (coach_id, client_id, package_id, package_name, lessons_total, amount_cents, method, status, paid_at, expires_at,
         package_kind, party_size)
       VALUES ($1, $2, $3, $4, $5, $6, 'offline', 'paid', NOW(), CASE WHEN $7::int > 0 THEN NOW() + make_interval(days => $7::int) END, $8, $9)`,
      [coach.id, cl.id, pkg.id, pkg.name, pkg.lesson_count, amount, pkg.expires_days, pkg.kind, people]);
    return json({ ok: true }, 201);
  }

  if (m === "POST" && a === "purchases" && c === "refund") {
    // Refund what's still held: cancels the purchase's upcoming lessons and returns the unreleased balance.
    const purchaseId = int(b);
    const r = await tx(async (t) => {
      const [p] = await t(`SELECT * FROM purchases WHERE id = $1 AND coach_id = $2 FOR UPDATE`, [purchaseId, coach.id]);
      if (!p || p.status !== "paid") throw new UserError("Only paid packages can be refunded.", 404);
      await t(`UPDATE lessons SET status = 'canceled', closed_at = NOW() WHERE purchase_id = $1 AND status = 'booked'`, [p.id]);
      const amount = p.amount_cents - p.released_cents - p.refunded_cents;
      await t(`UPDATE purchases SET status = 'refunded', refunded_cents = refunded_cents + $2 WHERE id = $1`, [p.id, Math.max(0, amount)]);
      return { p, amount };
    });
    if ((r.p.method === "card" || r.p.method === "stripe") && r.amount > 0) {
      try {
        await payments().refund({ paymentIntent: r.p.stripe_payment_intent, amountCents: r.amount, key: `refund-${r.p.id}` });
      } catch (e: any) {
        // Put the purchase back so nothing is lost; the coach can try again.
        await q(`UPDATE purchases SET status = 'paid', refunded_cents = refunded_cents - $2 WHERE id = $1`, [r.p.id, r.amount]);
        return fail(502, `Stripe refused the refund: ${e?.message ?? e}`);
      }
    }
    return json({ refundedCents: r.p.method === "card" || r.p.method === "stripe" ? r.amount : 0 });
  }

  if (m === "POST" && a === "purchases" && c === "keep-balance") {
    const purchaseId = int(b);
    const kept = await tx(async (t) => {
      const [p] = await t(`SELECT * FROM purchases WHERE id = $1 AND coach_id = $2`, [purchaseId, coach.id]);
      if (!p || p.status !== "paid") throw new UserError("Package not found.", 404);
      if (p.expires_at && +new Date(p.expires_at) > Date.now()) throw new UserError("You can keep the unused balance once the package expires.");
      return recordForfeit(t, p.id);
    });
    const sent = await sendPendingReleases(coach.id).catch(() => null);
    return json({ keptCents: kept, sent });
  }

  if (m === "POST" && a === "lessons" && !b) {
    const d = await body(req);
    const [cl] = await q(`SELECT id FROM clients WHERE id = $1 AND coach_id = $2`, [int(d.clientId), coach.id]);
    if (!cl) return fail(404, "Pick a client.");
    const l = await bookLesson(coach, cl.id, Date.parse(String(d.startsAt)), str(d.note, 500), true, int(d.purchaseId) || 0, lessonLocation(coach, d.location, false));
    return json({ lesson: lessonOut(l) }, 201);
  }

  if (m === "POST" && a === "lessons" && c === "reschedule") {
    const d = await body(req);
    const start = Date.parse(String(d.startsAt));
    const l = await tx(async (t) => {
      await t(`SELECT pg_advisory_xact_lock($1)`, [coach.id]);
      const [l] = await t(`SELECT * FROM lessons WHERE id = $1 AND coach_id = $2 FOR UPDATE`, [int(b), coach.id]);
      if (!l || l.status !== "booked") throw new UserError("Only upcoming lessons can be moved.", 404);
      await assertBookable(t, coach, start, l.id, true);
      const [u] = await t(`UPDATE lessons SET starts_at = $2, ends_at = $3 WHERE id = $1 RETURNING *`,
        [l.id, new Date(start), new Date(start + coach.lesson_minutes * 60_000)]);
      return u;
    });
    return json({ lesson: lessonOut(l) });
  }

  if (m === "POST" && a === "lessons" && c === "status") {
    const d = await body(req);
    const status = String(d.status);
    if (![...RELEASES, "canceled"].includes(status)) return fail(400, "Unknown status.");
    const l = await tx(async (t) => {
      const [l] = await t(`SELECT * FROM lessons WHERE id = $1 AND coach_id = $2 FOR UPDATE`, [int(b), coach.id]);
      if (!l) throw new UserError("Lesson not found.", 404);
      if (l.status !== "booked") throw new UserError("This lesson is already closed out.", 409);
      if (RELEASES.includes(status) && +new Date(l.starts_at) > Date.now() && status !== "late_cancel") {
        throw new UserError("You can mark a lesson done once it has started.");
      }
      const [u] = await t(`UPDATE lessons SET status = $2, closed_at = NOW() WHERE id = $1 RETURNING *`, [l.id, status]);
      if (RELEASES.includes(status)) await recordLessonRelease(t, l.id);
      return u;
    });
    const sent = RELEASES.includes(status) ? await sendPendingReleases(coach.id).catch(() => null) : null;
    return json({ lesson: lessonOut(l), sent });
  }

  if (a === "purchases" && (c === "proof" || c === "approve" || c === "reject")) {
    const [p] = await q(`SELECT * FROM purchases WHERE id = $1 AND coach_id = $2`, [int(b), coach.id]);
    if (!p) return fail(404, "Payment not found.");
    if (m === "GET" && c === "proof") {
      const [img] = await q(`SELECT mime, data FROM payment_proofs WHERE purchase_id = $1`, [p.id]);
      if (!img) return fail(404, "No screenshot on this payment.");
      return json({ dataUrl: `data:${img.mime};base64,${Buffer.from(img.data).toString("base64")}` });
    }
    if (m === "POST" && p.status !== "pending") return fail(409, "This payment was already reviewed.");
    if (m === "POST" && c === "approve") {
      const [pkg] = p.package_id ? await q(`SELECT expires_days FROM packages WHERE id = $1`, [p.package_id]) : [];
      await q(
        `UPDATE purchases SET status = 'paid', paid_at = NOW(), reviewed_at = NOW(), expires_at = CASE WHEN $2::int > 0 THEN NOW() + make_interval(days => $2::int) END
         WHERE id = $1 AND status = 'pending'`, [p.id, pkg?.expires_days ?? 0]);
      return json({ ok: true });
    }
    if (m === "POST" && c === "reject") {
      const d = await body(req);
      await q(`UPDATE purchases SET status = 'rejected', reviewed_at = NOW(), review_note = $2 WHERE id = $1 AND status = 'pending'`,
        [p.id, str(d.note, 300)]);
      return json({ ok: true });
    }
  }

  if (m === "POST" && a === "releases" && b === "send") {
    return json(await sendPendingReleases(coach.id));
  }

  if (m === "POST" && a === "stripe" && b === "connect") {
    if (!paymentsConfigured()) return fail(503, "Add STRIPE_SECRET_KEY to the site's environment variables first.");
    let accountId = coach.stripe_account_id;
    if (!accountId) {
      accountId = await payments().createConnectAccount(coach.email, coach.id);
      await q(`UPDATE coaches SET stripe_account_id = $2 WHERE id = $1`, [coach.id, accountId]);
    }
    const back = `${origin(req)}/admin?tab=money&stripe=return`;
    return json({ url: await payments().onboardingLink(accountId, `${origin(req)}/admin?tab=money&stripe=refresh`, back) });
  }

  if (m === "POST" && a === "stripe" && b === "refresh") {
    if (!coach.stripe_account_id) return json({ payoutsReady: false });
    const ready = await payments().accountReady(coach.stripe_account_id);
    await q(`UPDATE coaches SET stripe_payouts_ready = $2 WHERE id = $1`, [coach.id, ready]);
    const sent = ready ? await sendPendingReleases(coach.id).catch(() => null) : null;
    return json({ payoutsReady: ready, sent });
  }

  if (m === "GET" && a === "stripe" && b === "dashboard") {
    if (!coach.stripe_account_id) return fail(400, "Connect payouts first.");
    return json({ url: await payments().dashboardLink(coach.stripe_account_id) });
  }

  return fail(404, "Not found.");
}

// ---------- Stripe webhook ----------

async function stripeWebhook(req: Request): Promise<Response> {
  const raw = await req.text();
  let event;
  try {
    event = await payments().parseWebhook(raw, req.headers.get("stripe-signature") ?? "");
  } catch (e: any) {
    return fail(400, `Webhook signature check failed: ${e?.message ?? e}`);
  }
  const obj = event.data.object;
  switch (event.type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded": {
      const id = int(obj.metadata?.purchase_id);
      if (id) await confirmAndNotify(id);
      break;
    }
    case "checkout.session.expired":
    case "checkout.session.async_payment_failed": {
      const id = int(obj.metadata?.purchase_id);
      if (id) await q(`UPDATE purchases SET status = 'canceled' WHERE id = $1 AND status = 'pending'`, [id]);
      break;
    }
    case "account.updated": {
      const ready = Boolean(obj.payouts_enabled) && obj.capabilities?.transfers === "active";
      const rows = await q(`UPDATE coaches SET stripe_payouts_ready = $2 WHERE stripe_account_id = $1 RETURNING id`, [obj.id, ready]);
      if (ready && rows[0]) await sendPendingReleases(rows[0].id).catch(() => {});
      break;
    }
  }
  return json({ received: true });
}

// ---------- entry ----------

export default async (req: Request) => {
  const path = new URL(req.url).pathname.replace(/\/+$/, "");
  const parts = path.split("/").slice(2).map(decodeURIComponent);   // drop "", "api"
  try {
    if (parts[0] === "stripe" && parts[1] === "webhook" && req.method === "POST") return await stripeWebhook(req);
    if (parts[0] === "coach") {
      const res = await coachRoutes(req, parts.slice(1));
      if (req.method !== "GET" && res.ok) await purgePublic();
      return res;
    }
    if (parts[0] === "c" && parts[1]) return await clientRoutes(req, parts[1].toLowerCase(), parts.slice(2));
    if (parts[0] === "directory" && req.method === "GET") {
      const rows = await q(`SELECT ${COACH_PUBLIC} FROM coaches ORDER BY created_at LIMIT 200`);
      return cachedJson({ coaches: rows.map(publicCoach) });
    }
    return fail(404, "Not found.");
  } catch (e: any) {
    if (e instanceof UserError) return fail(e.status, e.message);
    console.error(e);
    return fail(500, "Something went wrong. Try again.");
  }
};

export const config: Config = { path: "/api/*" };

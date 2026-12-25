// Runs as the Netlify build command: turns public/ into the finished site in dist/.
//   1. Pre-renders the home page: runs the page's own script here with the saved public data
//      (scripts/site-data.mjs), so the HTML already holds the headline, services, prices and FAQ.
//   2. Writes the search info (JSON-LD) from the same content, so the FAQ markup always matches the page.
//   3. Builds the four local landing pages, /llms.txt, /sitemap.xml and /site.css.
//   4. Fills in the site address and checks the result (missing copy or a banned word fails the build).
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import vm from "node:vm";
import { BUSINESS, HOME_SNAPSHOT, LANDING_PAGES, SERVICES, TRACKS } from "./site-data.mjs";

const SITE = (process.env.URL || "https://simmonsperformancecoaching.com").replace(/\/+$/, "");
const GA_ID = String(process.env.GA_MEASUREMENT_ID || process.env.VITE_GA_MEASUREMENT_ID || "").trim();
const gaSnippet = `<!-- ga:start (optional GA4; measurement ID is filled at deploy from GA_MEASUREMENT_ID) -->
<script>
window.dataLayer = window.dataLayer || [];
window.GA_MEASUREMENT_ID = ${JSON.stringify(GA_ID)};
(function () {
  var id = String(window.GA_MEASUREMENT_ID || "").trim();
  if (!/^G-[A-Z0-9]+$/i.test(id)) return;
  function gtag(){ window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", id);
  var s = document.createElement("script");
  s.async = true;
  s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
  document.head.appendChild(s);
})();
function trackEvent(name, params) {
  params = params || {};
  if (typeof window.gtag === "function") { window.gtag("event", name, params); return; }
  window.dataLayer.push({ event: name, ...params });
}
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest('a[href^="tel:"]');
  if (a) trackEvent("click_call", { link_url: a.getAttribute("href") || "" });
});
</script>
<!-- ga:end -->`;
const root = new URL("../", import.meta.url);
const pub = new URL("public/", root), dist = new URL("dist/", root);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const usd = (n) => "$" + n.toLocaleString("en-US");
const priceLine = (s) => s.price == null ? s.quote : `${Array.isArray(s.price) ? `${usd(s.price[0])}–${usd(s.price[1])}` : usd(s.price)}${s.unit ? ` / ${s.unit}` : ""}`;
const jsonLd = (data) => `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replaceAll("</", "<\\/")}\n</script>`;

await rm(dist, { recursive: true, force: true });
await cp(pub, dist, { recursive: true });
const source = await readFile(new URL("index.html", pub), "utf8");

// ---------------------------------------------------------------- 1. pre-render the home page
const appScript = source.slice(source.lastIndexOf("<script>") + 8, source.lastIndexOf("</script>"));
const css = source.slice(source.indexOf("<style>") + 7, source.indexOf("</style>"));

/** Runs the page script against a stand-in browser and returns the drawn home page plus its content settings. */
async function prerenderHome() {
  const appEl = { innerHTML: "", dataset: {}, onclick: null };
  const noop = () => {};
  const sandbox = {
    document: {
      title: "", body: { classList: { add: noop, remove: noop, toggle: noop }, appendChild: noop },
      querySelector: (s) => (s === "#app" ? appEl : null), querySelectorAll: () => [], getElementById: () => null,
      createElement: () => ({ innerHTML: "", dataset: {}, classList: { add: noop } }), addEventListener: noop,
    },
    window: { addEventListener: noop },
    location: { pathname: "/", search: "", hash: "", origin: SITE },
    history: { replaceState: noop },
    fetch: async (url) => {
      if (url !== `/api/c/${HOME_SNAPSHOT.coach.slug}`) throw new Error(`Pre-render asked for ${url}, which the build has no data for.`);
      return { ok: true, status: 200, json: async () => structuredClone(HOME_SNAPSHOT) };
    },
    URLSearchParams, Intl, Date, setTimeout, clearTimeout, console,
  };
  sandbox.globalThis = sandbox;
  vm.runInNewContext(appScript + "\n;globalThis.__content = SITE_CONTENT[HOME_SLUG];", sandbox, { filename: "public/index.html (page script)" });
  for (let i = 0; i < 200 && !appEl.innerHTML.includes("</footer>"); i++) await new Promise((r) => setTimeout(r, 5));
  if (!appEl.innerHTML.includes("</footer>")) throw new Error("Pre-render failed: the home page never finished drawing.");
  return { html: appEl.innerHTML.trim(), content: sandbox.__content };
}
const { html: homeHtml, content: S } = await prerenderHome();

// ---------------------------------------------------------------- 2. search info (JSON-LD)
const ID = { business: `${SITE}/#business`, coach: `${SITE}/#connor-simmons` };
const address = { "@type": "PostalAddress", streetAddress: BUSINESS.street, addressLocality: BUSINESS.city, addressRegion: BUSINESS.region, addressCountry: "US" };
const areaServed = (names) => names.map((name) => ({ "@type": "Place", name }));
function offer(s) {
  const o = { "@type": "Offer", name: s.name, itemOffered: { "@type": "Service", name: s.name, description: s.text, provider: { "@id": ID.business }, areaServed: areaServed(BUSINESS.areas) } };
  if (s.price == null) return { ...o, description: s.quote === "Custom quote" ? "Custom quote for every event." : "Contact Connor for details." }; // never a price
  if (Array.isArray(s.price)) return { ...o, priceSpecification: { "@type": "PriceSpecification", minPrice: s.price[0], maxPrice: s.price[1], priceCurrency: "USD" }, description: `${priceLine(s)}. ${s.text}` };
  return { ...o, price: String(s.price), priceCurrency: "USD", ...(s.unit ? { description: `${usd(s.price)} per ${s.unit}.` } : {}) };
}
const faqPage = (pairs, id) => ({ "@type": "FAQPage", "@id": id, mainEntity: pairs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
const description = source.match(/<meta name="description" content="([^"]*)"/)[1];
const business = {
  "@type": ["SportsActivityLocation", "LocalBusiness"], "@id": ID.business,
  name: BUSINESS.name, url: `${SITE}/`, image: `${SITE}/og.jpg`, logo: `${SITE}/apple-touch-icon.png`, description,
  email: BUSINESS.email, telephone: "+1-469-307-6899", priceRange: "$50-$125",
  address, location: { "@type": "Place", name: BUSINESS.gym, address },
  areaServed: areaServed(BUSINESS.areas),
  openingHoursSpecification: [{ "@type": "OpeningHoursSpecification", dayOfWeek: BUSINESS.hours.days, opens: BUSINESS.hours.opens, closes: BUSINESS.hours.closes }],
  founder: { "@id": ID.coach }, employee: { "@id": ID.coach },
  paymentAccepted: "Zelle, Cash App",
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Private coaching, group training and on-site training", itemListElement: SERVICES.map(offer) },
};
const person = {
  "@type": "Person", "@id": ID.coach, name: BUSINESS.coach, jobTitle: "MMA, striking, and grappling coach",
  description: BUSINESS.bio, worksFor: { "@id": ID.business }, knowsAbout: BUSINESS.disciplines.concat(["Brazilian Jiu-Jitsu", "Wrestling", "Kickboxing"]),
  email: BUSINESS.email, telephone: "+1-469-307-6899", image: `${SITE}/coach-mitts.jpg`,
};
const homeLd = jsonLd({ "@context": "https://schema.org", "@graph": [business, person, faqPage(S.faq, `${SITE}/#faq`)] });

const marker = source.match(/<!-- jsonld:home[^>]*-->/);
if (!marker || !source.includes('<div id="app"></div>')) throw new Error("public/index.html is missing the jsonld:home marker or the empty #app element.");
const homePage = source.replace(marker[0], homeLd).replace('<div id="app"></div>', `<div id="app" data-prerendered="${HOME_SNAPSHOT.coach.slug}">${homeHtml}</div>`);

// ---------------------------------------------------------------- 3. landing pages, llms.txt, sitemap
const homeFaq = (starts) => starts.map((start) => {
  const hit = S.faq.find(([q]) => q.startsWith(start));
  if (!hit) throw new Error(`Landing page FAQ "${start}…" isn't in the home page FAQ.`);
  return hit;
});
const logo = `<span class="logo-mark" aria-hidden="true" style="--logo-mask:url('/logo-mask.webp')"><img src="/logo.webp" alt=""></span>`;
const footLinks = `<nav class="foot-links" aria-label="Training locations and programs"><a href="/">Home</a>${LANDING_PAGES.map((p) => `<a href="/${p.slug}/">${esc(p.navLabel)}</a>`).join("")}<a href="${BUSINESS.googleReviews}" target="_blank" rel="noopener">Google Reviews</a></nav>`;

function landingPage(p) {
  const url = `${SITE}/${p.slug}/`, faq = homeFaq(p.faq);
  const services = p.services.map((name) => SERVICES.find((s) => s.name === name) ?? (() => { throw new Error(`Unknown service "${name}" on /${p.slug}/`); })());
  const ld = jsonLd({ "@context": "https://schema.org", "@graph": [
    { "@type": "Service", "@id": `${url}#service`, name: p.h1.join(" "), serviceType: p.serviceType, description: p.description, url,
      provider: { "@type": ["SportsActivityLocation", "LocalBusiness"], "@id": ID.business, name: BUSINESS.name, url: `${SITE}/`, telephone: "+1-469-307-6899", email: BUSINESS.email, address },
      areaServed: areaServed(p.area),
      hasOfferCatalog: { "@type": "OfferCatalog", name: p.serviceType, itemListElement: services.map(offer) } },
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: BUSINESS.name, item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: p.navLabel, item: url }] },
    faqPage(faq, `${url}#faq`),
  ] });
  const img = ([src, alt, pos]) => `<div class="ph has-img"><img src="${src}" alt="${esc(alt)}" loading="lazy" style="object-position:${pos}"></div>`;
  const section = (s, i) => `
    <section class="block-sec${i % 2 ? " stone" : ""}"><div class="wrap lp-sec">
      <h2>${esc(s.h2)}</h2>
      ${(s.p || []).map((t) => `<p>${t}</p>`).join("\n      ")}
      ${s.list ? `<ul class="lp-list">${s.list.map(([t, d]) => `<li><b>${esc(t)}</b><span>${esc(d)}</span></li>`).join("")}</ul>` : ""}
    </div></section>`;
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${esc(BUSINESS.name)}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:image" content="${SITE}/og.jpg">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
${ld}
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${gaSnippet}
<meta name="theme-color" content="#F8F7F4">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@800;900&family=Manrope:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/site.css">
<style>
.lp-sec { max-width: 860px; }
.lp-sec p { font-size: 17px; color: var(--text-2); }
.lp-list { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 10px; }
.lp-list li { padding: 16px 18px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); display: grid; gap: 2px; }
.lp-list span { color: var(--text-2); }
.lp-gallery { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding-block: 0 clamp(40px, 6vw, 72px); }
.lp-gallery .ph { aspect-ratio: 4 / 3; min-height: 0; }
.lp-coach { display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); gap: clamp(20px, 4vw, 44px); align-items: center; max-width: 980px; }
.lp-coach .ph { aspect-ratio: 4 / 5; min-height: 0; }
@media (max-width: 640px) {
  .lp-gallery { grid-template-columns: 1fr 1fr; gap: 8px; }
  .lp-gallery .ph:first-child { grid-column: 1 / -1; aspect-ratio: 16 / 9; }
  .lp-coach { grid-template-columns: 1fr; }
  .lp-coach .ph { aspect-ratio: 4 / 3; }
  .lp-cta .btn { width: 100%; }
}
.lp-prices { width: 100%; }
.lp-prices td:last-child { text-align: right; font-weight: 800; white-space: nowrap; }
.lp-prices td span { display: block; font-size: 14px; color: var(--text-2); }
.lp-cta { background: var(--ink); color: #fff; text-align: center; }
.lp-cta h2 { color: #fff; }
.lp-cta p { color: #CFCAC0; max-width: 52ch; margin: 0 auto 22px; }
.lp-cta .btn.outline { border-color: rgba(255,255,255,.4); color: #fff; }
.lp-cta .row { justify-content: center; }
</style>
</head>
<body class="has-bar">
<header class="top"><div class="wrap">
  <div class="head-left"><a class="brand" href="/">${logo}<span class="brand-name">${esc(BUSINESS.name)}</span></a></div>
  <div class="row" style="flex-wrap:nowrap;gap:8px">
    <a class="btn sm outline call-btn hide-sm" href="sms:${BUSINESS.phoneE164}">Text</a>
    <a class="btn sm primary call-btn head-cta" href="/#book">Book $50 intro</a>
  </div>
</div></header>
<main>
  <section class="hero"><div class="wrap">
    <div class="hero-grid">
      <div>
        <div class="eyebrow">${esc(p.eyebrow)}</div>
        <h1 class="display">${esc(p.h1[0])} <span class="gold">${esc(p.h1[1])}</span></h1>
        <p class="lede">${esc(p.lede)}</p>
        <div class="hero-cta">
          <a class="btn primary lg" href="/#book">Book My $50 Intro</a>
          <a class="btn outline lg" href="tel:${BUSINESS.phoneE164}">${esc(BUSINESS.phone)}</a>
        </div>
      </div>
      <div class="hero-photo-wrap"><div class="hero-accent" aria-hidden="true"></div>
        <div class="hero-photo"><img src="${p.photo[0]}" alt="${esc(p.photo[1])}" fetchpriority="high" style="object-position:${p.photo[2]}"></div>
      </div>
    </div>
  </div></section>
${section(p.sections[0], 0)}
  <div class="wrap lp-gallery">${p.gallery.map(img).join("")}</div>
${p.sections.slice(1).map((x, i) => section(x, i + 1)).join("\n")}
  <section class="block-sec${p.sections.length % 2 ? " stone" : ""}"><div class="wrap lp-sec">
    <h2>Pricing</h2>
    <div class="table-wrap"><table class="lp-prices"><tbody>
      ${services.map((s) => `<tr><td>${esc(s.name)}<span>${esc(s.text)}</span></td><td>${esc(priceLine(s))}</td></tr>`).join("\n      ")}
    </tbody></table></div>
    <p class="small muted" style="margin-top:12px">${esc(BUSINESS.cancelWindow[0].toUpperCase() + BUSINESS.cancelWindow.slice(1))}. Hours: ${esc(BUSINESS.hours.text)}.</p>
  </div></section>
  <section class="block-sec${p.sections.length % 2 ? "" : " stone"}"><div class="wrap lp-coach">
    ${img(["/coach.jpg", "Coach Connor Simmons", "80% 30%"])}
    <div class="lp-sec"><h2>About your coach</h2>
    <p>${esc(BUSINESS.bio)}</p></div>
  </div></section>
  <section class="block-sec${p.sections.length % 2 ? " stone" : ""}" id="faq"><div class="wrap">
    <div class="sec-head"><div class="eyebrow">FAQ</div><h2>Quick answers</h2></div>
    <div class="faq">${faq.map(([q, a], i) => `<details${i ? "" : " open"}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
  </div></section>
  <section class="block-sec lp-cta"><div class="wrap">
    <h2>Start with a $50, 30-minute intro</h2>
    <p>Pick what you want to train and leave your name and number. Connor texts or calls you back personally to set your time.</p>
    <div class="row"><a class="btn gold lg" href="/#book">Book My $50 Intro</a><a class="btn outline lg" href="sms:${BUSINESS.phoneE164}">Text ${esc(BUSINESS.phone)}</a></div>
  </div></section>
</main>
<footer><div class="wrap">
  ${footLinks}
  <div class="row spread">
    <a class="brand" href="/" style="font-size:16px">${logo}<span class="brand-name">${esc(BUSINESS.name)}</span></a>
    <span class="foot-contact"><a href="mailto:${BUSINESS.email}">${BUSINESS.email}</a><span>Call or text <a href="tel:${BUSINESS.phoneE164}">${esc(BUSINESS.phone)}</a></span><span>© ${new Date().getFullYear()} · <a href="/connor-simmons/privacy">Privacy</a> · <a href="/connor-simmons/terms">Terms</a> · <a href="/portal/">Client login</a></span></span>
  </div>
</div></footer>
<div class="mobile-bar"><a class="btn primary" href="/#book">$50 Intro · 30 min</a><a class="btn gold" href="sms:${BUSINESS.phoneE164}">Text Connor</a></div>
</body>
</html>
`;
}

const llms = `# ${BUSINESS.name}

> Private 1-on-1 strength and conditioning, striking, grappling, and MMA coaching with Coach ${BUSINESS.coach} in Downtown Dallas and Richardson, Texas. Clients do not have to do full MMA or fight: each track stands on its own. Beginners welcome. New clients start with a $50, 30-minute intro lesson.

## What you can train
${TRACKS.map(([t, d]) => `- ${t}: ${d}`).join("\n")}

## Coach
${BUSINESS.bio}

## Locations
- Downtown Dallas: ${BUSINESS.gym}, ${BUSINESS.street}, ${BUSINESS.city}, ${BUSINESS.region}
- Richardson, ${BUSINESS.region}: private sessions by appointment
- In-office and in-home: on-site training at offices and homes in Downtown Dallas and Richardson

## Services and pricing
${SERVICES.map((s) => `- ${s.name}: ${s.price == null ? `no listed price (${s.quote.toLowerCase()})` : `${priceLine(s)}${s.note ? ` (${s.note})` : ""}`}. ${s.text}`).join("\n")}

## Policies
- Hours: ${BUSINESS.hours.text}
- The intro lesson is 30 minutes; regular private lessons are 60 minutes
- Cancellation: ${BUSINESS.cancelWindow}. Reschedule or cancel at least 12 hours before a session.
- Gloves and hand wraps are provided. Bring athletic clothes and water.

## Contact and booking
- Book a $50, 30-minute intro lesson: ${SITE}/#book
- Email: ${BUSINESS.email}
- Phone or text: ${BUSINESS.phone}
- Google reviews: ${BUSINESS.googleReviews}

## Pages
- [Home: pricing, FAQ and booking](${SITE}/)
${LANDING_PAGES.map((p) => `- [${p.h1.join(" ")}](${SITE}/${p.slug}/): ${p.description}`).join("\n")}

## Frequently asked questions
${S.faq.map(([q, a]) => `### ${q}\n${a}`).join("\n\n")}
`;

const today = new Date().toISOString().slice(0, 10);
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...LANDING_PAGES.map((p) => p.slug + "/")].map((path) => `  <url><loc>${SITE}/${path}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`;

// ---------------------------------------------------------------- 4. write, stamp, check
const stamp = (text) => text.replaceAll("__SITE_URL__", SITE).replaceAll("__GA_MEASUREMENT_ID__", GA_ID);
await writeFile(new URL("index.html", dist), stamp(homePage));
await writeFile(new URL("site.css", dist), css.trim() + "\n");
await writeFile(new URL("llms.txt", dist), llms);
await writeFile(new URL("sitemap.xml", dist), sitemap);
await writeFile(new URL("robots.txt", dist), stamp(await readFile(new URL("robots.txt", pub), "utf8")));
for (const p of LANDING_PAGES) {
  await mkdir(new URL(`${p.slug}/`, dist), { recursive: true });
  await writeFile(new URL(`${p.slug}/index.html`, dist), landingPage(p));
}

const problems = [];
const need = (file, text, ...parts) => { for (const part of parts) if (!text.includes(part)) problems.push(`${file}: missing "${part}"`); };
const built = {};
for (const f of (await readdir(dist, { recursive: true })).filter((f) => /\.(html|txt|xml|css)$/.test(f) && !f.replaceAll("\\", "/").startsWith("portal/"))) built[f.replaceAll("\\", "/")] = await readFile(new URL(f, dist), "utf8");
const home = built["index.html"];
need("index.html", home, "<h1", esc(S.where), 'id="book"', 'id="contact-form"', "application/ld+json", '"FAQPage"', '"Person"', BUSINESS.googleReviews, "30-Minute Intro Lesson", "$125", "$100–$115", "cred-strip", "mobile-bar", "Diarra Bryant-Harden", 'name="tracks"', 'type="tel"', 'name="google-site-verification"', ...TRACKS.map(([t]) => esc(t)));
need("google2dc6f1fb4a4322b3.html", built["google2dc6f1fb4a4322b3.html"] || "", "google-site-verification: google2dc6f1fb4a4322b3.html");
for (const [q, a] of S.faq) need("index.html (FAQ)", home, esc(q), esc(a), JSON.stringify(q).slice(1, -1));
for (const p of LANDING_PAGES) need(`${p.slug}/index.html`, built[`${p.slug}/index.html`], "<h1", esc(p.h1[1]), '"FAQPage"', 'href="/#book"', BUSINESS.phone);
for (const p of LANDING_PAGES) need("sitemap.xml", built["sitemap.xml"], `${SITE}/${p.slug}/`);
need("llms.txt", built["llms.txt"], BUSINESS.email, BUSINESS.phone, BUSINESS.hours.text);
// Brand rules: the old address, the word "practice" for the business, any certification claim, a leftover placeholder.
for (const [file, text] of Object.entries(built)) {
  for (const [label, re] of [["old SimmonsMMA name/address", /simmonsmma/i], ['the word "practice"', /\bpractice\b/i], ["a certification claim", /\bcertifi/i], ["an unfilled __SITE_URL__", /__SITE_URL__/], ["an unfilled __GA_MEASUREMENT_ID__", /__GA_MEASUREMENT_ID__/]]) {
    if (re.test(text)) problems.push(`${file}: contains ${label}`);
  }
}
// Things that must be gone: sign-in links, old prices, a 60-minute intro, any price beside corporate wellness.
for (const [file, text] of Object.entries(built).filter(([f]) => f.endsWith("index.html"))) {
  const page = file === "index.html" ? text.slice(0, text.indexOf("<script>\n\"use strict\"")) : text; // rendered HTML, not the app's script
  for (const [label, re] of [["a sign-in link", />\s*(Coach sign in|Sign in)\s*</], ["an old price", /\$(880|1,200|150)\b/], ["a 60-minute intro", /60-minute (intro|private lesson with Connor for new)/i]]) {
    if (re.test(page)) problems.push(`${file}: still shows ${label}`);
  }
  // Every local link and image must exist in dist/ (or be a page the app serves).
  for (const [, url] of page.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    const path = url.slice(1), appRoute = /^(admin|connor-simmons\/(privacy|terms))?$/.test(path);
    if (!appRoute && !existsSync(new URL(path.endsWith("/") ? path + "index.html" : path, dist))) problems.push(`${file}: broken link ${url}`);
  }
  for (const [, id] of page.matchAll(/href="\/?#([\w-]+)"/g)) if (!home.includes(`id="${id}"`)) problems.push(`${file}: jump link #${id} has no target on the home page`);
}
if (problems.length) { console.error("Build check failed:\n  " + problems.join("\n  ")); process.exit(1); }
console.log(`Built dist/ for ${SITE}: home page pre-rendered (${Math.round(homeHtml.length / 1024)} KB of content), ${LANDING_PAGES.length} landing pages, llms.txt, sitemap.xml.`);

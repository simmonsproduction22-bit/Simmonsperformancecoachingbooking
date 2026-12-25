// Runs as the Netlify build command: turns public/ into the finished site in dist/.
//   1. Pre-renders the home page: runs the page's own script here with the saved public data
//      (scripts/site-data.mjs), so the HTML already holds the headline, services, prices and FAQ.
//   2. Writes the search info (JSON-LD) from the same content, so the FAQ markup always matches the page.
//   3. Builds the search pages (locations, disciplines, nearby areas, beginner guides), /llms.txt and /sitemap.xml.
//   4. Makes it fast: the stylesheet is minified and placed inside each page, the app script is minified into its
//      own cached file, and the top photo of every page is preloaded in AVIF.
//   5. Fills in the site address and checks the result (missing copy or a banned word fails the build).
import { cp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import vm from "node:vm";
import { createHash } from "node:crypto";
import { BUSINESS, HOME_SNAPSHOT, LANDING_PAGES, SERVICES, TRACKS, PHOTO } from "./site-data.mjs";
import { DISCIPLINE_PAGES } from "./pages/disciplines.mjs";
import { AREA_PAGES } from "./pages/areas.mjs";
import { GUIDES } from "./pages/guides.mjs";
import { OFFER_PAGES, WEIGHT_OFFER } from "./pages/offers.mjs";

const IMAGES = JSON.parse(await readFile(new URL("./images.json", import.meta.url), "utf8"));
// Every page besides the home page, in the groups the footer shows them in.
const GROUPS = [
  ["Locations", [...LANDING_PAGES.filter((p) => /downtown|richardson|in-office/.test(p.slug)), ...AREA_PAGES]],
  ["Training", [...DISCIPLINE_PAGES, ...LANDING_PAGES.filter((p) => /beginner/.test(p.slug)), ...OFFER_PAGES]],
  ["Guides", GUIDES],
];
const PAGES = GROUPS.flatMap(([group, pages]) => pages.map((p) => ({ ...p, group })));
const PUBLISHED = "2026-12-26"; // first published date shown to search engines for the guides

// The minifier is a dev dependency. Without it the build still works; the files are just a little bigger.
const esbuild = await import("esbuild").catch(() => null);
const minify = async (code, loader) => esbuild ? (await esbuild.transform(code, { loader, minify: true, target: loader === "css" ? ["chrome90", "safari14", "firefox90"] : "es2020", legalComments: "none" })).code.trim() : code.trim();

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
const priceLine = (s) => s.price == null ? s.quote : `${Array.isArray(s.price) ? `${usd(s.price[0])} to ${usd(s.price[1])}` : usd(s.price)}${s.unit ? ` / ${s.unit}` : ""}`;
const jsonLd = (data) => `<script type="application/ld+json">\n${JSON.stringify(data, null, 2).replaceAll("</", "<\\/")}\n</script>`;

/** Same as pic() in public/index.html: AVIF or WebP at the width the screen needs, with the photo's real size. */
function pic(src, alt, pos, sizes, eager) {
  const m = IMAGES[src];
  const attrs = `alt="${esc(alt)}"${m ? ` width="${m.w}" height="${m.h}"` : ""} ${eager ? 'fetchpriority="high" decoding="sync"' : 'loading="lazy" decoding="async"'}${pos ? ` style="object-position:${esc(pos)}"` : ""}`;
  if (!m || !m.widths.length) return `<img src="${esc(src)}" ${attrs}>`;
  const set = (ext) => m.widths.map((w) => `/img/${m.name}-${w}.${m.hash}.${ext} ${w}w`).join(", ");
  const sz = sizes || "(max-width: 640px) 92vw, (max-width: 1100px) 50vw, 560px";
  return `<picture>${m.formats.includes("avif") ? `<source type="image/avif" srcset="${set("avif")}" sizes="${sz}">` : ""}<source type="image/webp" srcset="${set("webp")}" sizes="${sz}"><img src="${esc(src)}" ${attrs}></picture>`;
}
/** A small square photo for a link card. */
const thumb = ([src, alt, pos]) => `<span class="ph has-img thumb">${pic(src, "", pos, "72px")}</span>`;
const HERO_SIZES = "(max-width: 880px) 92vw, 420px";
/** Tells the browser to start loading a page's top photo before it has read the page. */
function preloadHero(src) {
  const m = IMAGES[src];
  if (!m || !m.widths.length) return `<link rel="preload" as="image" href="${src}" fetchpriority="high">`;
  const ext = m.formats.includes("avif") ? "avif" : "webp";
  return `<link rel="preload" as="image" type="image/${ext}" imagesrcset="${m.widths.map((w) => `/img/${m.name}-${w}.${m.hash}.${ext} ${w}w`).join(", ")}" imagesizes="${HERO_SIZES}" fetchpriority="high">`;
}
const small = (src, max) => { const m = IMAGES[src], w = m.widths.filter((x) => x <= max).pop(); return `/img/${m.name}-${w}.${m.hash}.webp`; };
// Lets the browser fetch the next page as soon as a link is touched, so moving between pages feels instant.
const SPECULATION = `<script type="speculationrules">{"prefetch":[{"where":{"and":[{"href_matches":"/*"},{"not":{"href_matches":"/admin*"}},{"not":{"href_matches":"/portal/*"}},{"not":{"href_matches":"/api/*"}}]},"eagerness":"moderate"}]}</script>`;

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
  openingHoursSpecification: BUSINESS.hours.spec.map((h) => ({ "@type": "OpeningHoursSpecification", dayOfWeek: h.days, opens: h.opens, closes: h.closes })),
  founder: { "@id": ID.coach }, employee: { "@id": ID.coach },
  paymentAccepted: "Zelle, Cash App",
  hasOfferCatalog: { "@type": "OfferCatalog", name: "Private coaching, group training and on-site training", itemListElement: SERVICES.map(offer) },
};
const person = {
  "@type": "Person", "@id": ID.coach, name: BUSINESS.coach, jobTitle: "MMA, striking, and grappling coach",
  description: BUSINESS.bio, worksFor: { "@id": ID.business }, knowsAbout: BUSINESS.disciplines.concat(["Brazilian Jiu-Jitsu", "Wrestling", "Kickboxing"]),
  email: BUSINESS.email, telephone: "+1-469-307-6899", image: `${SITE}/coach-mitts.jpg`,
};
const website = { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: BUSINESS.name, publisher: { "@id": ID.business }, inLanguage: "en-US" };
const homeLd = jsonLd({ "@context": "https://schema.org", "@graph": [website, business, person,
  { "@type": "WebPage", "@id": `${SITE}/#webpage`, url: `${SITE}/`, name: source.match(/<title>([^<]*)<\/title>/)[1].replaceAll("&amp;", "&"), description, isPartOf: { "@id": `${SITE}/#website` }, about: { "@id": ID.business }, primaryImageOfPage: `${SITE}/coach-mitts.jpg`, inLanguage: "en-US" },
  faqPage(S.faq, `${SITE}/#faq`)] });

const marker = source.match(/<!-- jsonld:home[^>]*-->/), heroMarker = source.match(/<!-- preload:hero[^>]*-->/);
if (!marker || !heroMarker || !source.includes('<div id="app"></div>')) throw new Error("public/index.html is missing the jsonld:home marker, the preload:hero marker or the empty #app element.");

/**
 * Keeps only the CSS rules a page can use, so each page carries a small stylesheet instead of the whole site's.
 * A rule stays when every class, id and tag name in its selector appears somewhere in the page's HTML.
 * It errs on the side of keeping: :is(), :where() and :has() selectors, @font-face, @keyframes and the like always stay.
 */
function purgeCss(cssText, html) {
  const classes = new Set(), ids = new Set(), tags = new Set(["html", "body"]);
  for (const [, v] of html.matchAll(/\bclass="([^"]*)"/g)) for (const c of v.split(/\s+/)) if (c) classes.add(c);
  for (const [, v] of html.matchAll(/\bid="([^"]*)"/g)) ids.add(v);
  for (const [, v] of html.matchAll(/<([a-zA-Z][a-zA-Z0-9]*)/g)) tags.add(v.toLowerCase());
  const usable = (selector) => {
    if (/:(is|where|has)\(/.test(selector)) return true;
    let sel = selector.replace(/\[[^\]]*\]/g, ""), before;
    do { before = sel; sel = sel.replace(/:not\([^()]*\)/g, ""); } while (sel !== before);
    sel = sel.replace(/::?[a-zA-Z-]+(\([^()]*\))?/g, "");
    for (const [, c] of sel.matchAll(/\.(-?[_a-zA-Z][\w-]*)/g)) if (!classes.has(c)) return false;
    for (const [, i] of sel.matchAll(/#(-?[_a-zA-Z][\w-]*)/g)) if (!ids.has(i)) return false;
    for (const [, t] of sel.replace(/[.#][\w-]+/g, "").matchAll(/(?:^|[\s>+~,(])([a-zA-Z][a-zA-Z0-9]*)/g)) if (!tags.has(t.toLowerCase())) return false;
    return true;
  };
  const splitTop = (text) => { const out = []; let depth = 0, start = 0; for (let i = 0; i < text.length; i++) { const ch = text[i]; if (ch === "(") depth++; else if (ch === ")") depth--; else if (ch === "," && !depth) { out.push(text.slice(start, i)); start = i + 1; } } out.push(text.slice(start)); return out; };
  const walk = (text) => {
    let out = "", i = 0;
    while (i < text.length) {
      const open = text.indexOf("{", i);
      if (open < 0) { out += text.slice(i); break; }
      let depth = 1, j = open + 1;
      for (; j < text.length && depth; j++) { if (text[j] === "{") depth++; else if (text[j] === "}") depth--; }
      const prelude = text.slice(i, open).trim(), body = text.slice(open + 1, j - 1);
      if (/^@(media|supports|layer|container)\b/.test(prelude)) { const inner = walk(body); if (inner) out += `${prelude}{${inner}}`; }
      else if (prelude.startsWith("@")) out += `${prelude}{${body}}`;
      else { const keep = splitTop(prelude).filter(usable); if (keep.length) out += `${keep.join(",")}{${body}}`; }
      i = j;
    }
    return out;
  };
  return walk(cssText);
}
/** Swaps a finished page's stylesheet for the trimmed one. */
const slim = (page) => {
  const a = page.indexOf("<style>") + 7, b = page.indexOf("</style>");
  return page.slice(0, a) + purgeCss(page.slice(a, b), page.slice(0, a) + page.slice(b)) + page.slice(b);
};

// Styles sit inside each page (nothing to wait for). Search pages carry only the rules they use. The home page is
// also the app (booking sheets, dashboard), so it keeps the complete stylesheet: a second file for the rest measured slower.
// The app script moves to its own minified, cached file.
const cssMin = await minify(css, "css");
const appJs = await minify(appScript, "js");
const appFile = `assets/app.${createHash("sha1").update(appJs).digest("hex").slice(0, 10)}.js`;
const homePage = (source.slice(0, source.indexOf("<style>") + 7) + cssMin + source.slice(source.indexOf("</style>"), source.lastIndexOf("<script>"))
  + `<script src="/${appFile}" defer></script>\n${SPECULATION}` + source.slice(source.lastIndexOf("</script>") + 9))
  .replace(marker[0], homeLd).replace(heroMarker[0], preloadHero(S.photos.hero))
  .replace('<div id="app"></div>', `<div id="app" data-prerendered="${HOME_SNAPSHOT.coach.slug}">${homeHtml}</div>`);

// ---------------------------------------------------------------- 3. search pages, llms.txt, sitemap
const homeFaq = (starts) => starts.map((start) => {
  const hit = S.faq.filter(([q]) => q.startsWith(start));
  if (hit.length !== 1) throw new Error(`Page FAQ "${start}…" must match exactly one home page question (found ${hit.length}).`);
  return hit[0];
});
const rich = (t) => /<a href="\//.test(t) ? t : esc(t); // list text may carry a link to another page
const logo = `<span class="logo-mark" aria-hidden="true" style="--logo-mask:url('${small("/logo-mask.webp", 96)}')"><img src="${small("/logo.webp", 96)}" srcset="${small("/logo.webp", 64)} 1x, ${small("/logo.webp", 96)} 2x, ${small("/logo.webp", 144)} 3x" width="96" height="96" alt=""></span>`;
const FOOT = ["private-boxing-lessons-dallas", "private-muay-thai-kickboxing-dallas", "private-jiu-jitsu-lessons-dallas", "strength-conditioning-coach-dallas"];
const FOOT_LABEL = { "private-boxing-lessons-dallas": "Boxing", "private-muay-thai-kickboxing-dallas": "Muay Thai", "private-jiu-jitsu-lessons-dallas": "Jiu-Jitsu", "strength-conditioning-coach-dallas": "Strength & Conditioning" };
const footLinks = `<nav class="foot-links" aria-label="More pages"><a href="/">Home</a>${FOOT.map((slug) => `<a href="/${slug}/">${esc(FOOT_LABEL[slug])}</a>`).join("")}<a href="/${OFFER_PAGES[0].slug}/">8-Week Challenge</a><a href="/guides/">Guides</a><a href="${BUSINESS.googleReviews}" target="_blank" rel="noopener">Google Reviews</a></nav>`;

const PAGE_CSS = await minify(`
.lp-sec { max-width: 860px; }
.lp-sec p { font-size: 17px; color: var(--text-2); }
.lp-sec p a, .lp-list a { color: var(--accent-text); font-weight: 700; text-underline-offset: 3px; }
.lp-list { list-style: none; margin: 18px 0 0; padding: 0; display: grid; gap: 10px; }
.lp-list li { padding: 16px 18px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); display: grid; gap: 2px; }
.lp-list span { color: var(--text-2); }
.lp-more a.has-thumb { flex-direction: row; align-items: center; justify-content: flex-start; gap: 14px; padding: 10px 14px 10px 10px; }
.lp-more a.has-thumb > span:last-child { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.lp-more .thumb { flex: 0 0 72px; width: 72px; height: 72px; border-radius: 10px; overflow: hidden; min-height: 0; }
.lp-gallery { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; padding-block: 0 clamp(40px, 6vw, 72px); }
.lp-gallery .ph { aspect-ratio: 4 / 3; min-height: 0; }
.lp-coach { display: grid; grid-template-columns: minmax(0, 340px) minmax(0, 1fr); gap: clamp(20px, 4vw, 44px); align-items: center; }
main .faq, main .sec-head { margin-inline: 0; }
.lp-coach .ph { aspect-ratio: 4 / 5; min-height: 0; }
.crumbs { font-size: 13px; font-weight: 700; color: var(--text-2); margin: 0 0 14px; display: flex; flex-wrap: wrap; gap: 4px 8px; align-items: center; }
.crumbs a { color: var(--text-2); text-decoration: none; display: inline-flex; align-items: center; min-height: 44px; }
.crumbs a:hover { text-decoration: underline; }
.crumbs span[aria-hidden] { color: var(--faint); }
.lp-more { display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 12px; margin-top: 18px; }
.lp-more a { display: flex; flex-direction: column; justify-content: center; gap: 2px; min-height: 76px; padding: 14px 18px; border: 1px solid var(--border); border-radius: 14px; background: var(--surface); color: var(--text); text-decoration: none; font-weight: 800; transition: border-color .15s, transform .15s; }
.lp-more a small { font-weight: 600; color: var(--text-2); font-size: 13px; }
.lp-more a:hover { border-color: var(--accent); transform: translateY(-1px); }
.wl { display: grid; grid-template-columns: minmax(0, .8fr) minmax(0, 1.2fr); gap: clamp(20px, 4vw, 48px); align-items: center; }
.wl-head p { color: var(--text-2); font-size: 17px; margin: 10px 0 0; }
.wl-card { background: var(--ink); color: #fff; border-radius: 24px; padding: clamp(22px, 4vw, 40px); box-shadow: 0 30px 60px -30px rgba(17,17,17,.6); }
.wl-label { display: block; font-size: 12px; font-weight: 800; letter-spacing: .14em; text-transform: uppercase; color: var(--accent-2); }
.wl-big { display: block; font: 900 clamp(56px, 9vw, 88px)/1 var(--display); margin: 6px 0 14px; font-variant-numeric: tabular-nums; }
#wl-range { -webkit-appearance: none; appearance: none; width: 100%; height: 44px; padding: 0; border: 0; background: transparent; cursor: pointer; }
#wl-range::-webkit-slider-runnable-track { height: 10px; border-radius: 99px; background: linear-gradient(to right, var(--accent-2) var(--fill, 35%), #3a3a3a var(--fill, 35%)); }
#wl-range::-moz-range-track { height: 10px; border-radius: 99px; background: #3a3a3a; }
#wl-range::-moz-range-progress { height: 10px; border-radius: 99px; background: var(--accent-2); }
#wl-range::-webkit-slider-thumb { -webkit-appearance: none; appearance: none; width: 34px; height: 34px; margin-top: -12px; border-radius: 50%; background: #fff; border: 4px solid var(--accent-2); box-shadow: 0 4px 14px rgba(0,0,0,.45); }
#wl-range::-moz-range-thumb { width: 26px; height: 26px; border-radius: 50%; background: #fff; border: 4px solid var(--accent-2); box-shadow: 0 4px 14px rgba(0,0,0,.45); }
#wl-range:focus-visible { outline: 2px solid var(--accent-2); outline-offset: 4px; border-radius: 99px; }
.wl-ends { display: flex; justify-content: space-between; font-size: 13px; color: #CFCAC0; font-weight: 700; }
.wl-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin: 22px 0 0; }
.wl-stats div { background: #1F1F1F; border: 1px solid #2E2E2E; border-radius: 14px; padding: 14px; }
.wl-stats dt { font-size: 12px; font-weight: 700; color: #CFCAC0; }
.wl-stats dd { margin: 6px 0 0; font: 900 clamp(26px, 3.4vw, 36px)/1 var(--display); font-variant-numeric: tabular-nums; }
.wl-stats .wl-goal { background: var(--accent-2); border-color: var(--accent-2); color: var(--ink); }
.wl-stats .wl-goal dt { color: var(--ink); }
.wl-reward { margin: 18px 0 0; color: #CFCAC0; font-size: 15px; }
.wl-reward b { color: #fff; }
@media (max-width: 880px) { .wl { grid-template-columns: 1fr; } }
@media (max-width: 480px) { .wl-stats { grid-template-columns: 1fr 1fr; } .wl-stats .wl-goal { grid-column: 1 / -1; } }
.lp-byline { font-size: 14px; color: var(--text-2); margin: 14px 0 0; }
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
`, "css");

/** The parts every search page shares: <head>, top bar, footer and the phone bottom bar. */
function shell({ url, title, description, ld = "", heroSrc, type = "website", robots = "index, follow, max-image-preview:large, max-snippet:-1", body }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="${robots}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(BUSINESS.name)}">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${SITE}${shareCard(url)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}${shareCard(url)}">
${ld}
<link rel="icon" type="image/png" href="/favicon.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
${gaSnippet}
<meta name="theme-color" content="#FFFFFF">
${heroSrc ? preloadHero(heroSrc) + "\n" : ""}<link rel="preload" as="font" type="font/woff2" href="/fonts/big-shoulders-900.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="/fonts/manrope.woff2" crossorigin>
<style>${cssMin}${PAGE_CSS}</style>
</head>
<body class="has-bar">
<a class="skip" href="#main">Skip to content</a>
${url.includes(OFFER_PAGES[0].slug) ? "" : `<a class="offer-strip" href="/${OFFER_PAGES[0].slug}/"><b>New Year 8-Week Challenge</b><span class="long">Hit your goal, get ${usd(WEIGHT_OFFER.cashBack)} back.</span><span class="go">${WEIGHT_OFFER.spotsLeft} spots remaining<span aria-hidden="true">&nbsp;→</span></span></a>`}
<header class="top"><div class="wrap">
  <div class="head-left"><a class="brand" href="/">${logo}<span class="brand-name">${esc(BUSINESS.name)}</span></a></div>
  <div class="row" style="flex-wrap:nowrap;gap:8px">
    <a class="btn sm outline call-btn hide-sm" href="sms:${BUSINESS.phoneE164}">Text</a>
    <a class="btn sm primary call-btn head-cta" href="/#book">Book $50 intro</a>
  </div>
</div></header>
<main id="main">
${body}
</main>
<footer><div class="wrap">
  ${footLinks}
  <div class="row spread">
    <a class="brand" href="/" style="font-size:16px">${logo}<span class="brand-name">${esc(BUSINESS.name)}</span></a>
    <span class="foot-contact"><span class="foot-hours">${esc(BUSINESS.hours.short)}</span><a href="mailto:${BUSINESS.email}">${BUSINESS.email}</a><span>Call or text <a href="tel:${BUSINESS.phoneE164}">${esc(BUSINESS.phone)}</a></span><span>© ${new Date().getFullYear()} · <a href="/connor-simmons/privacy">Privacy</a> · <a href="/connor-simmons/terms">Terms</a> · <a href="/portal/">Client login</a></span></span>
  </div>
</div></footer>
<div class="mobile-bar"><a class="btn primary" href="/#book">$50 Intro · 30 min</a><a class="btn gold" href="sms:${BUSINESS.phoneE164}">Text Connor</a></div>
${SPECULATION}
</body>
</html>
`;
}
const provider = { "@type": ["SportsActivityLocation", "LocalBusiness"], "@id": ID.business, name: BUSINESS.name, url: `${SITE}/`, telephone: "+1-469-307-6899", email: BUSINESS.email, address };
const crumbsLd = (trail) => ({ "@type": "BreadcrumbList", itemListElement: trail.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) });
const crumbsHtml = (trail) => `<nav class="crumbs" aria-label="Breadcrumb">${trail.map(([name, item], i) => i === trail.length - 1 ? `<span aria-current="page">${esc(name)}</span>` : `<a href="${item.replace(SITE, "") || "/"}">${esc(name)}</a><span aria-hidden="true">/</span>`).join("")}</nav>`;
const ctaBand = `<section class="block-sec lp-cta"><div class="wrap">
    <h2>Start with a $50, 30-minute intro</h2>
    <p>Pick what you want to train and leave your name and number. Connor texts or calls you back personally to set your time.</p>
    <div class="row"><a class="btn gold lg" href="/#book">Book My $50 Intro</a><a class="btn outline lg" href="sms:${BUSINESS.phoneE164}">Text ${esc(BUSINESS.phone)}</a></div>
  </div></section>`;
const hero = (p, trail) => `<section class="hero"><div class="wrap">
    ${crumbsHtml(trail)}
    <div class="hero-grid">
      <div class="hero-first">
        <div class="hero-photo-wrap"><div class="hero-accent" aria-hidden="true"></div>
          <div class="hero-photo">${pic(p.photo[0], p.photo[1], p.photo[2], HERO_SIZES, true)}</div>
        </div>
        <div class="hero-top">
          <div class="eyebrow">${esc(p.eyebrow)}</div>
          <h1 class="display">${esc(p.h1[0])} <span class="gold">${esc(p.h1[1])}</span></h1>
        </div>
      </div>
      <div class="hero-rest">
        <p class="lede">${esc(p.lede)}</p>
        ${p.kind === "guide" ? `<p class="lp-byline">By ${esc(BUSINESS.coach)}, ${esc(BUSINESS.name)}</p>` : ""}
        <div class="hero-cta">
          <a class="btn primary lg" href="${p.cta ? esc(p.cta.href) : "/#book"}"${p.cta?.ask ? ` data-ask="${esc(p.cta.ask)}"` : ""}>${p.cta ? esc(p.cta.label) : "Book My $50 Intro"}</a>
          <a class="btn outline lg" href="tel:${BUSINESS.phoneE164}">${esc(BUSINESS.phone)}</a>
        </div>
      </div>
    </div>
  </div></section>`;

/** The link-preview picture for a page: its own card from scripts/make-share-cards.mjs when there is one, else the home page's. */
function shareCard(url) {
  const slug = url.replace(SITE, "").replace(/^\/|\/$/g, "").replaceAll("/", "-");
  return slug && existsSync(new URL(`share/${slug}.jpg`, pub)) ? `/share/${slug}.jpg` : "/og.jpg";
}

/** The Starting Weight slider on the weight loss offer. The numbers are filled in for the default weight, so the page reads right even before its script runs. */
function weightWidget() {
  const o = WEIGHT_OFFER, s = o.slider, pct = o.percentPerWeek / 100;
  const f = (n) => n.toFixed(1);
  return `<section class="block-sec stone" id="calculator"><div class="wrap">
    <div class="wl">
      <div class="wl-head"><div class="eyebrow">Your target</div><h2>Slide to your starting weight</h2>
        <p>The goal is ${o.percentPerWeek}% of your starting body weight per week, for ${o.weeks} weeks.</p></div>
      <div class="wl-card">
        <label class="wl-label" for="wl-range">Starting weight</label>
        <output class="wl-big" id="wl-start" for="wl-range">${s.start} lb</output>
        <input type="range" id="wl-range" min="${s.min}" max="${s.max}" step="1" value="${s.start}" aria-describedby="wl-ends" style="--fill:${((s.start - s.min) / (s.max - s.min) * 100).toFixed(1)}%">
        <div class="wl-ends" id="wl-ends"><span>${s.min} lb</span><span>${s.max} lb</span></div>
        <dl class="wl-stats" aria-live="polite">
          <div><dt>Each week (${o.percentPerWeek}%)</dt><dd id="wl-week">${f(s.start * pct)} lb</dd></div>
          <div><dt>Over ${o.weeks} weeks (${o.percentPerWeek * o.weeks}%)</dt><dd id="wl-total">${f(s.start * pct * o.weeks)} lb</dd></div>
          <div class="wl-goal"><dt>Goal weight</dt><dd id="wl-goal">${f(s.start * (1 - pct * o.weeks))} lb</dd></div>
        </dl>
        <p class="wl-reward">Hit it within the fair-play terms and get <b>${usd(o.cashBack)} cash back</b>, or a ${usd(o.credit)} credit toward a ${o.creditToward}.</p>
      </div>
    </div>
  </div></section>
  <script>(function () {
    var r = document.getElementById("wl-range"); if (!r) return;
    var per = ${pct}, weeks = ${o.weeks}, id = function (x) { return document.getElementById(x); };
    function show() {
      var w = Number(r.value), min = Number(r.min), max = Number(r.max);
      id("wl-start").textContent = w + " lb";
      id("wl-week").textContent = (w * per).toFixed(1) + " lb";
      id("wl-total").textContent = (w * per * weeks).toFixed(1) + " lb";
      id("wl-goal").textContent = (w * (1 - per * weeks)).toFixed(1) + " lb";
      r.style.setProperty("--fill", ((w - min) / (max - min) * 100) + "%");
      r.setAttribute("aria-valuetext", w + " pounds");
    }
    r.addEventListener("input", show); show();
  })();</script>`;
}

/** Three or four other pages worth reading next: the rest of this page's group first, then one from each other group. */
function related(p) {
  const same = PAGES.filter((x) => x.group === p.group && x.slug !== p.slug);
  const at = PAGES.filter((x) => x.group === p.group).findIndex((x) => x.slug === p.slug);
  const pickSame = [same[at % same.length], same[(at + 1) % same.length]];
  const others = GROUPS.filter(([g]) => g !== p.group).map(([g]) => PAGES.filter((x) => x.group === g)).map((pages) => pages[at % pages.length]);
  return [...new Map([...pickSame, ...others].map((x) => [x.slug, x])).values()].slice(0, 4);
}

function landingPage(p) {
  const url = `${SITE}/${p.slug}/`, guide = p.kind === "guide";
  const faq = [...homeFaq(p.faq), ...(p.extraFaq || [])];
  const services = (p.services || []).map((name) => SERVICES.find((s) => s.name === name) ?? (() => { throw new Error(`Unknown service "${name}" on /${p.slug}/`); })());
  const trail = [["Home", `${SITE}/`], ...(guide ? [["Guides", `${SITE}/guides/`]] : []), [p.navLabel, url]];
  const main = guide
    ? { "@type": "Article", "@id": `${url}#article`, headline: p.h1.join(" "), description: p.description, url, mainEntityOfPage: url, image: `${SITE}${p.photo[0]}`,
        datePublished: PUBLISHED, dateModified: today, inLanguage: "en-US", author: { "@id": ID.coach, "@type": "Person", name: BUSINESS.coach, url: `${SITE}/#about` }, publisher: { "@id": ID.business, "@type": "Organization", name: BUSINESS.name, logo: { "@type": "ImageObject", url: `${SITE}/apple-touch-icon.png` } } }
    : { "@type": "Service", "@id": `${url}#service`, name: p.h1.join(" "), serviceType: p.serviceType, description: p.description, url, image: `${SITE}${p.photo[0]}`,
        provider, areaServed: areaServed(p.area),
        ...(p.prices ? { offers: { "@type": "Offer", name: p.prices[0][0], description: p.prices[0][1], price: p.prices[0][2].replace(/[$,]/g, ""), priceCurrency: "USD", url } }
          : { hasOfferCatalog: { "@type": "OfferCatalog", name: p.serviceType, itemListElement: services.map(offer) } }) };
  const ld = jsonLd({ "@context": "https://schema.org", "@graph": [main, crumbsLd(trail), faqPage(faq, `${url}#faq`)] });
  const img = ([src, alt, pos], sizes) => `<div class="ph has-img">${pic(src, alt, pos, sizes)}</div>`;
  const section = (s, i) => `
    <section class="block-sec${i % 2 ? " stone" : ""}"><div class="wrap"><div class="lp-sec">
      <h2>${esc(s.h2)}</h2>
      ${(s.p || []).map((t) => `<p>${t}</p>`).join("\n      ")}
      ${s.list ? `<ul class="lp-list">${s.list.map(([t, d]) => `<li><b>${esc(t)}</b><span>${rich(d)}</span></li>`).join("")}</ul>` : ""}
    </div></div></section>`;
  // Guides get three photos too: the ones their own top photo is not, in a steady order.
  const spare = Object.values(PHOTO).filter((x) => x[0] !== p.photo[0]);
  const gallery = p.gallery || (guide ? [0, 1, 2].map((k) => spare[(Math.max(0, GUIDES.findIndex((g) => g.slug === p.slug)) * 2 + k) % spare.length]) : null);
  let n = p.sections.length; // keeps the light/stone bands alternating whatever a page includes
  const band = () => (n++ % 2 ? " stone" : "");
  const body = `  ${hero(p, trail)}
${section(p.sections[0], 0)}
  ${p.widget === "weight" ? weightWidget() : ""}
  ${gallery ? `<div class="wrap lp-gallery">${gallery.map((g, i) => img(g, i ? "(max-width: 640px) 46vw, 380px" : "(max-width: 640px) 92vw, 380px")).join("")}</div>` : ""}
${p.sections.slice(1).map((x, i) => section(x, i + 1)).join("\n")}
  ${guide ? "" : `<section class="block-sec${band()}"><div class="wrap"><div class="lp-sec">
    <h2>Pricing</h2>
    <div class="table-wrap"><table class="lp-prices"><tbody>
      ${(p.prices || services.map((s) => [s.name, s.text, priceLine(s)])).map(([name, text, price]) => `<tr><td>${esc(name)}<span>${esc(text)}</span></td><td>${esc(price)}</td></tr>`).join("\n      ")}
    </tbody></table></div>
    <p class="small muted" style="margin-top:12px">${esc(BUSINESS.cancelWindow[0].toUpperCase() + BUSINESS.cancelWindow.slice(1))}. Hours: ${esc(BUSINESS.hours.text)}.</p>
    ${p.note ? `<p class="small muted">${esc(p.note)}</p>` : ""}
  </div></div></section>`}
  <section class="block-sec${band()}"><div class="wrap lp-coach">
    ${img(["/coach.jpg", "Coach Connor Simmons", "80% 30%"], "(max-width: 640px) 92vw, 400px")}
    <div class="lp-sec"><h2>About your coach</h2>
    <p>${esc(BUSINESS.bio)}</p></div>
  </div></section>
  <section class="block-sec${band()}" id="faq"><div class="wrap">
    <div class="sec-head"><div class="eyebrow">FAQ</div><h2>Quick answers</h2></div>
    <div class="faq">${faq.map(([q, a], i) => `<details${i ? "" : " open"}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("")}</div>
  </div></section>
  <section class="block-sec${band()}"><div class="wrap">
    <h2>${guide ? "Keep reading" : "More ways to train"}</h2>
    <div class="lp-more">${related(p).map((x) => `<a class="has-thumb" href="/${x.slug}/">${thumb(x.photo)}<span>${esc(x.navLabel)}<small>${esc(x.group === "Guides" ? "Guide" : x.group === "Locations" ? "Location" : "Training")}</small></span></a>`).join("")}</div>
  </div></section>
  ${p.cta ? ctaBand.replace("Start with a $50, 30-minute intro", "Ready to start your 8 weeks?").replace("Pick what you want to train and leave your name and number. Connor texts or calls you back personally to set your time.", "Leave your name and number and Connor texts or calls you back. He confirms your starting weight and target with you before you begin.").replace('href="/#book">Book My $50 Intro', `href="${esc(p.cta.href)}" data-ask="${esc(p.cta.ask || "")}">${esc(p.cta.label)}`) : ctaBand}
  ${p.cta?.ask ? `<script>document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-ask]"); if (a) { try { sessionStorage.setItem("spc-ask", a.getAttribute("data-ask")); } catch (x) {} } });</script>` : ""}`;
  return shell({ url, title: p.title, description: p.description, ld, heroSrc: p.photo[0], type: guide ? "article" : "website", body });
}

/** /guides/: one simple page that lists every guide. */
function guidesIndex() {
  const url = `${SITE}/guides/`, title = `Beginner Guides to Boxing, Muay Thai & MMA | ${BUSINESS.name}`;
  const description = "Short, plain guides for beginners from Connor Simmons: your first private lesson, boxing vs Muay Thai, sparring, private lessons vs classes, and how often to train.";
  const trail = [["Home", `${SITE}/`], ["Guides", url]];
  const ld = jsonLd({ "@context": "https://schema.org", "@graph": [
    { "@type": "CollectionPage", "@id": `${url}#page`, url, name: "Beginner guides", description, isPartOf: { "@id": `${SITE}/#website` },
      mainEntity: { "@type": "ItemList", itemListElement: GUIDES.map((g, i) => ({ "@type": "ListItem", position: i + 1, url: `${SITE}/${g.slug}/`, name: g.h1.join(" ") })) } },
    crumbsLd(trail)] });
  const body = `  <section class="hero"><div class="wrap">
    ${crumbsHtml(trail)}
    <div class="eyebrow">Beginner guides</div>
    <h1 class="display">Straight answers for <span class="gold">your first lesson</span></h1>
    <p class="lede">Short guides from ${esc(BUSINESS.coach)} for people who are new to boxing, Muay Thai, grappling, or MMA.</p>
  </div></section>
  <section class="block-sec stone"><div class="wrap">
    <h2>All guides</h2>
    <div class="lp-more">${GUIDES.map((g) => `<a class="has-thumb" href="/${g.slug}/">${thumb(g.photo)}<span>${esc(g.h1.join(" "))}<small>${esc(g.lede)}</small></span></a>`).join("")}</div>
  </div></section>
  ${ctaBand}`;
  return shell({ url, title, description, ld, body });
}

const today = new Date().toISOString().slice(0, 10);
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

## Current offer
- ${WEIGHT_OFFER.name}: ${usd(WEIGHT_OFFER.price)} paid upfront for ${WEIGHT_OFFER.sessions} private sessions over ${WEIGHT_OFFER.weeks} weeks, a roadmap, and weekly verified weigh-ins. The goal is ${WEIGHT_OFFER.percentPerWeek}% of starting body weight per week (${WEIGHT_OFFER.percentPerWeek * WEIGHT_OFFER.weeks}% in total). Clients who hit the goal get ${usd(WEIGHT_OFFER.cashBack)} cash back within ${WEIGHT_OFFER.cashBackDays} business days or a ${usd(WEIGHT_OFFER.credit)} credit toward a ${WEIGHT_OFFER.creditToward}. Fair-play terms: at least ${WEIGHT_OFFER.minSessions} of ${WEIGHT_OFFER.sessions} sessions attended, ${WEIGHT_OFFER.noticeHours} hours of notice to move a session, ${WEIGHT_OFFER.habitLogging}% habit logging, all ${WEIGHT_OFFER.checkIns} weekly check-ins, weigh-ins on the same scale in the same ${WEIGHT_OFFER.weighWindowHours}-hour morning window, the ${WEIGHT_OFFER.trendLimit}% rolling trend rule, and a goal weight at or above a BMI of ${WEIGHT_OFFER.bmiFloor}. This is coaching, not medical advice. Details: ${SITE}/${OFFER_PAGES[0].slug}/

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
${GROUPS.map(([group, pages]) => `\n### ${group}\n${pages.map((p) => `- [${p.h1.join(" ")}](${SITE}/${p.slug}/): ${p.description}`).join("\n")}`).join("\n")}

## Frequently asked questions
${S.faq.map(([q, a]) => `### ${q}\n${a}`).join("\n\n")}
`;

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${["", ...PAGES.map((p) => p.slug + "/"), "guides/"].map((path) => `  <url><loc>${SITE}/${path}</loc><lastmod>${today}</lastmod></url>`).join("\n")}
</urlset>
`;

// ---------------------------------------------------------------- 4. write, stamp, check
const stamp = (text) => text.replaceAll("__SITE_URL__", SITE).replaceAll("__GA_MEASUREMENT_ID__", GA_ID);
await mkdir(new URL("assets/", dist), { recursive: true });
await writeFile(new URL(appFile, dist), appJs);
await writeFile(new URL("index.html", dist), stamp(homePage));
await writeFile(new URL("llms.txt", dist), llms);
await writeFile(new URL("sitemap.xml", dist), sitemap);
await writeFile(new URL("robots.txt", dist), stamp(await readFile(new URL("robots.txt", pub), "utf8")));
for (const p of PAGES) {
  await mkdir(new URL(`${p.slug}/`, dist), { recursive: true });
  await writeFile(new URL(`${p.slug}/index.html`, dist), slim(landingPage(p)));
}
await writeFile(new URL("guides/index.html", dist), slim(guidesIndex()));
// A real "not found" page (and a real 404 answer) for any address that is not a page.
await writeFile(new URL("404.html", dist), slim(shell({ url: `${SITE}/404`, title: `Page not found | ${BUSINESS.name}`, description: "This page does not exist.", robots: "noindex", body: `  <section class="hero"><div class="wrap" style="min-height:46vh">
    <div class="eyebrow">404</div>
    <h1 class="display">Page <span class="gold">not found</span></h1>
    <p class="lede">There is nothing at this address. Head back to the home page, or book your $50, 30-minute intro lesson.</p>
    <div class="hero-cta"><a class="btn primary lg" href="/">Go to the home page</a><a class="btn outline lg" href="/#book">Book My $50 Intro</a></div>
  </div></section>
  <section class="block-sec stone"><div class="wrap"><h2>Popular pages</h2>
    <div class="lp-more">${PAGES.slice(0, 3).concat(DISCIPLINE_PAGES.slice(0, 2), GUIDES.slice(0, 1)).map((x) => `<a href="/${x.slug}/">${esc(x.navLabel)}</a>`).join("")}</div></div></section>` }).replace(`<link rel="canonical" href="${SITE}/404">\n`, "")));
// Netlify serves each page folder directly; these lines make sure the single-page-app rule never answers for one.
// The app's own addresses (the dashboard and the coach page) load index.html. Anything else that is not a file gets the
// 404 page (the last rule in netlify.toml), so search engines never see the home page at a made-up address.
const appSlug = HOME_SNAPSHOT.coach.slug;
await writeFile(new URL("_redirects", dist), [
  ...[...PAGES.map((p) => p.slug), "guides"].map((slug) => `/${slug}/*  /${slug}/index.html  200`),
  ...["/admin", "/admin/*", `/${appSlug}`, `/${appSlug}/*`].map((from) => `${from}  /index.html  200`),
].join("\n") + "\n");

const problems = [];
const need = (file, text, ...parts) => { for (const part of parts) if (!text.includes(part)) problems.push(`${file}: missing "${part}"`); };
const built = {};
for (const f of (await readdir(dist, { recursive: true })).filter((f) => /\.(html|txt|xml)$/.test(f) && !f.replaceAll("\\", "/").startsWith("portal/"))) built[f.replaceAll("\\", "/")] = await readFile(new URL(f, dist), "utf8");
const home = built["index.html"];
need("index.html", home, "<h1", esc(S.where), 'id="book"', 'id="contact-form"', "application/ld+json", '"FAQPage"', '"Person"', BUSINESS.googleReviews, "30-Minute Intro Lesson", "$125", "$100 to $115", "$460", "$880", "$1,200", "cred-strip", "mobile-bar", "Diarra Bryant-Harden", 'name="tracks"', 'type="tel"', `src="/${appFile}"`, 'rel="preload" as="image"', 'name="google-site-verification"', ...TRACKS.map(([t]) => esc(t)));
need("google2dc6f1fb4a4322b3.html", built["google2dc6f1fb4a4322b3.html"] || "", "google-site-verification: google2dc6f1fb4a4322b3.html");
for (const [q, a] of S.faq) need("index.html (FAQ)", home, esc(q), esc(a), JSON.stringify(q).slice(1, -1));
for (const p of PAGES) {
  const file = `${p.slug}/index.html`, text = built[file];
  need(file, text, "<h1", esc(p.h1[1]), '"FAQPage"', p.cta ? `data-ask="${esc(p.cta.ask)}"` : 'href="/#book"', BUSINESS.phone, '"BreadcrumbList"');
  need("sitemap.xml", built["sitemap.xml"], `${SITE}/${p.slug}/`);
  // The footer only lists a few pages, so make sure each page is still linked from at least two other pages.
  const from = Object.entries(built).filter(([f, t]) => f.endsWith("index.html") && f !== `${p.slug}/index.html` && t.includes(`href="/${p.slug}/"`)).length;
  if (from < 2) problems.push(`${p.slug}: only ${from} other page(s) link to it. Add it to a "More ways to train" card or a section link.`);
  need("llms.txt", built["llms.txt"], `${SITE}/${p.slug}/`);
  if (p.navLabel.length > 34) problems.push(`${file}: link label is longer than 34 characters`);
  if (p.description.length < 110 || p.description.length > 165) problems.push(`${file}: description is ${p.description.length} characters (aim for 140 to 160)`);
}
for (const [what, list] of [["title", PAGES.map((p) => p.title)], ["description", PAGES.map((p) => p.description)], ["address", PAGES.map((p) => p.slug)]]) {
  if (new Set(list).size !== list.length) problems.push(`Two pages share the same ${what}.`);
}
if (/[—–]| -- /.test(built["llms.txt"])) problems.push("llms.txt: has an em or en dash.");
need("llms.txt", built["llms.txt"], BUSINESS.email, BUSINESS.phone, BUSINESS.hours.text);
need("index.html (hours)", home, esc(S.hours), esc(S.hoursShort), '"opens": "05:00"');
if (S.hours !== BUSINESS.hours.text || S.hoursShort !== BUSINESS.hours.short) problems.push("Hours in public/index.html and scripts/site-data.mjs do not match.");
// Every small photo copy the pages can ask for must exist.
for (const [src, m] of Object.entries(IMAGES)) for (const w of m.widths) for (const ext of m.formats) {
  if (!existsSync(new URL(`img/${m.name}-${w}.${m.hash}.${ext}`, dist))) problems.push(`public/img is missing a copy of ${src} (run python3 scripts/make-images.py)`);
}
// Brand rules: the old address, the word "practice" for the business, any certification claim, a leftover placeholder.
for (const [file, text] of Object.entries(built)) {
  for (const [label, re] of [["old SimmonsMMA name/address", /simmonsmma/i], ['the word "practice"', /\bpractic/i], ["a certification claim", /\bcertifi/i], ["an unfilled __SITE_URL__", /__SITE_URL__/], ["an unfilled __GA_MEASUREMENT_ID__", /__GA_MEASUREMENT_ID__/], ["a link to Google Fonts", /fonts\.googleapis/]]) {
    if (re.test(text)) problems.push(`${file}: contains ${label}`);
  }
}
// Things that must be gone: sign-in links, old prices, a 60-minute intro, any price beside corporate wellness.
for (const [file, page] of Object.entries(built).filter(([f]) => f.endsWith("index.html"))) {
  for (const [label, re] of [["a sign-in link", />\s*(Coach sign in|Sign in)\s*</], ["an old price", /\$(900|150)\b/], ["the old package range", /\$119\b/], ["a 60-minute intro", /60-minute (intro|private lesson with Connor for new)/i], ["the old hours", /Monday (to|through) Saturday,? (between )?6(:00)? AM|6:00 AM to 8:00 PM, Monday/i], ["a price next to corporate wellness", /Corporate Wellness[^<]{0,80}\$\d/i], ["a free offer", /\bfree (intro|lesson|trial|session|class)/i]]) {
    if (re.test(page)) problems.push(`${file}: still shows ${label}`);
  }
  // No em or en dashes and no spaced hyphens in anything a visitor or a search engine reads.
  const words = page.replace(/<script(?! type="application\/ld\+json")[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, (tag) => (tag.match(/ (?:content|alt|aria-label|title)="[^"]*"/g) || []).join(" ") + " ");
  const dash = words.match(/.{0,30}(?:[—–]| - | -- ).{0,30}/);
  if (dash) problems.push(`${file}: has a dash in the text ("${dash[0].trim()}"). Write "to", a comma or a period instead.`);
  const lead = (page.match(/<title>([^<]*)<\/title>/)?.[1] || "").replace(/&amp;/g, "&").split(" | ")[0];
  if (lead.length > 52) problems.push(`${file}: the title before " | " is ${lead.length} characters (keep it to 52 so search results show it whole)`);
  if ((page.match(/<h1[\s>]/g) || []).length !== 1) problems.push(`${file}: needs exactly one <h1>`);
  const card = page.match(/property="og:image" content="([^"]+)"/)?.[1];
  if (card && !existsSync(new URL(card.replace(SITE, "").slice(1), dist))) problems.push(`${file}: link-preview picture ${card} is missing`);
  // Every local link and image must exist in dist/ (or be a page the app serves).
  for (const [, attr] of page.matchAll(/(?:href|src|srcset|imagesrcset)="([^"]*)"/g)) for (const url of attr.split(",").map((u) => u.trim().split(/\s+/)[0]).filter((u) => u.startsWith("/") && !u.startsWith("//"))) {
    const path = url.slice(1).split(/[#?]/)[0], appRoute = /^(admin|connor-simmons\/(privacy|terms))?$/.test(path);
    if (!appRoute && !existsSync(new URL(path.endsWith("/") ? path + "index.html" : path, dist))) problems.push(`${file}: broken link ${url}`);
  }
  for (const [, id] of page.matchAll(/href="\/?#([\w-]+)"/g)) if (!home.includes(`id="${id}"`) && !page.includes(`id="${id}"`)) problems.push(`${file}: jump link #${id} has no target`);
}
if (problems.length) { console.error("Build check failed:\n  " + [...new Set(problems)].join("\n  ")); process.exit(1); }
const kb = async (f) => Math.round((await readFile(new URL(f, dist))).length / 1024);
console.log(`Built dist/ for ${SITE}: home page pre-rendered (${await kb("index.html")} KB page + ${await kb(appFile)} KB script), ${PAGES.length} search pages + /guides/, llms.txt, sitemap.xml${esbuild ? "" : " (not minified: esbuild is not installed)"}.`);

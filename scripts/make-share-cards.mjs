#!/usr/bin/env node
// Makes the link-preview pictures (the card shown when a page is texted or posted): public/og.jpg for the home page
// and public/share/<page>.jpg for every search page. 1200 x 630, with the page's headline, photo and the logo.
//
// Run it after changing a page's headline or photo, or adding a page:   node scripts/make-share-cards.mjs
// Needs Playwright with Chromium (npm i -D playwright, or a global install). The site build does not need it:
// the pictures are committed, and the build falls back to og.jpg for a page that has none.
import { mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { LANDING_PAGES, PHOTO } from "./site-data.mjs";
import { DISCIPLINE_PAGES } from "./pages/disciplines.mjs";
import { AREA_PAGES } from "./pages/areas.mjs";
import { GUIDES } from "./pages/guides.mjs";
import { OFFER_PAGES } from "./pages/offers.mjs";

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); } catch { console.error("Playwright is not installed. See the note at the top of this file."); process.exit(1); }

const pub = new URL("../public/", import.meta.url);
const dataUrl = async (file, type) => `data:${type};base64,${(await readFile(new URL(file, pub))).toString("base64")}`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

const cards = [
  { out: "og.jpg", eyebrow: "Private coaching · Downtown Dallas", lines: ["Best hour of", "your day."], photo: PHOTO.mitts },
  { out: "share/guides.jpg", eyebrow: "Guides", lines: ["Beginner", "guides"], photo: PHOTO.drill },
  ...[...LANDING_PAGES, ...DISCIPLINE_PAGES, ...AREA_PAGES, ...GUIDES, ...OFFER_PAGES].map((p) => ({
    out: `share/${p.slug.replaceAll("/", "-")}.jpg`, eyebrow: p.eyebrow, lines: p.h1, photo: p.photo,
  })),
];

const fonts = { display: await dataUrl("fonts/big-shoulders-900.woff2", "font/woff2"), body: await dataUrl("fonts/manrope.woff2", "font/woff2") };
const logo = await dataUrl("logo.webp", "image/webp");
await mkdir(new URL("share/", pub), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
for (const c of cards) {
  const [src, , pos] = c.photo;
  const photo = await dataUrl(src.slice(1), src.endsWith(".webp") ? "image/webp" : "image/jpeg");
  const length = c.lines.join(" ").length;
  const size = length > 44 ? 68 : length > 34 ? 80 : length > 24 ? 94 : 112;
  await page.setContent(`<!doctype html><style>
    @font-face { font-family: D; src: url(${fonts.display}); font-weight: 900; }
    @font-face { font-family: B; src: url(${fonts.body}); font-weight: 200 800; }
    * { box-sizing: border-box; margin: 0; }
    body { width: 1200px; height: 630px; background: #0C0C0C; color: #F6F3EC; display: flex; font-family: B; overflow: hidden; }
    .text { width: 690px; padding: 56px 20px 52px 64px; display: flex; flex-direction: column; justify-content: space-between; }
    .eyebrow { font-weight: 800; font-size: 22px; letter-spacing: .18em; text-transform: uppercase; color: #C99A4E; display: flex; gap: 16px; align-items: center; }
    .eyebrow::before { content: ""; width: 44px; height: 3px; background: #C99A4E; flex: none; }
    h1 { font: 900 ${size}px/.9 D; text-transform: uppercase; letter-spacing: -.005em; }
    h1 span { display: block; } h1 span:last-child { color: #C99A4E; }
    .brand { display: flex; align-items: center; gap: 16px; font: 900 30px/1 D; text-transform: uppercase; letter-spacing: .02em; }
    .brand img { width: 64px; height: 64px; border-radius: 50%; }
    .brand small { display: block; font: 600 19px/1.2 B; text-transform: none; letter-spacing: 0; color: #CFCAC0; margin-top: 6px; }
    .photo { flex: 1; position: relative; }
    .photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: ${pos || "50% 30%"}; }
    .photo::before { content: ""; position: absolute; inset: 0 auto 0 0; width: 8px; background: #C99A4E; z-index: 1; }
  </style>
  <div class="text">
    <div class="eyebrow">${esc(c.eyebrow)}</div>
    <h1>${c.lines.map((l) => `<span>${esc(l)}</span>`).join("")}</h1>
    <div class="brand"><img src="${logo}" alt=""><div>Simmons Performance Coaching<small>Private 1-on-1 coaching with Connor Simmons</small></div></div>
  </div>
  <div class="photo"><img src="${photo}" alt=""></div>`);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: new URL(c.out, pub).pathname, type: "jpeg", quality: 84 });
}
await browser.close();
console.log(`${cards.length} link-preview pictures written to public/ (og.jpg and share/).`);

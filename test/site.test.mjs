// Static site checks that do not need Postgres: Search Console files, SPA fallback, optional GA4.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";

const root = new URL("..", import.meta.url);

test("Search Console verification file has the exact token content", async () => {
  const text = await readFile(new URL("public/google2dc6f1fb4a4322b3.html", root), "utf8");
  assert.equal(text.replace(/\n$/, ""), "google-site-verification: google2dc6f1fb4a4322b3.html");
});

test("homepage head includes the Search Console meta tag", async () => {
  const html = await readFile(new URL("public/index.html", root), "utf8");
  const head = html.slice(0, html.indexOf("</head>"));
  assert.match(head, /<meta name="google-site-verification" content="kTlDIEV2IMtwjzFmeH0_u-afFmji01lDF45SUJVXhYs" \/>/);
});

test("Netlify serves the verification file before the SPA fallback", async () => {
  const toml = await readFile(new URL("netlify.toml", root), "utf8");
  const verifyAt = toml.indexOf('from = "/google2dc6f1fb4a4322b3.html"');
  const spaAt = toml.indexOf('from = "/*"');
  assert.ok(verifyAt >= 0, "verification redirect is missing");
  assert.ok(spaAt >= 0, "SPA fallback is missing");
  assert.ok(verifyAt < spaAt, "verification rule must come before the SPA fallback");
  assert.match(toml, /from = "\/google2dc6f1fb4a4322b3\.html"[\s\S]*?force = true/);
  assert.match(toml, /publish = "dist"/);
});

test("optional GA4 conversion hooks are present and no-op without a measurement ID", async () => {
  const html = await readFile(new URL("public/index.html", root), "utf8");
  assert.match(html, /window\.GA_MEASUREMENT_ID = "__GA_MEASUREMENT_ID__"/);
  assert.match(html, /if \(!\/\^G-\[A-Z0-9\]\+\$\/i\.test\(id\)\) return;/);
  assert.match(html, /trackEvent\("generate_lead"/);
  assert.match(html, /trackEvent\("click_call"/);
  assert.match(html, /a\[href\^="tel:"\]/);
});

test("build writes the verification file into dist and stamps GA4 only when set", async () => {
  const blank = spawnSync(process.execPath, ["scripts/build.mjs"], {
    cwd: new URL(".", root), env: { ...process.env, URL: "https://simmonsperformancecoaching.com", GA_MEASUREMENT_ID: "" }, encoding: "utf8",
  });
  assert.equal(blank.status, 0, blank.stderr || blank.stdout);
  const verify = await readFile(new URL("dist/google2dc6f1fb4a4322b3.html", root), "utf8");
  assert.equal(verify.replace(/\n$/, ""), "google-site-verification: google2dc6f1fb4a4322b3.html");
  let html = await readFile(new URL("dist/index.html", root), "utf8");
  assert.match(html, /window\.GA_MEASUREMENT_ID = ""/);
  assert.doesNotMatch(html, /__GA_MEASUREMENT_ID__/);
  assert.match(html, /name="google-site-verification"/);

  const filled = spawnSync(process.execPath, ["scripts/build.mjs"], {
    cwd: new URL(".", root), env: { ...process.env, URL: "https://simmonsperformancecoaching.com", GA_MEASUREMENT_ID: "G-TEST1234" }, encoding: "utf8",
  });
  assert.equal(filled.status, 0, filled.stderr || filled.stdout);
  html = await readFile(new URL("dist/index.html", root), "utf8");
  assert.match(html, /window\.GA_MEASUREMENT_ID = "G-TEST1234"/);
  const landing = await readFile(new URL("dist/downtown-dallas-mma-boxing/index.html", root), "utf8");
  assert.match(landing, /window\.GA_MEASUREMENT_ID = "G-TEST1234"/);
  assert.match(landing, /click_call/);
});

test("build publishes the hours, the weight loss offer and every page in the sitemap", async () => {
  const run = spawnSync(process.execPath, ["scripts/build.mjs"], {
    cwd: new URL(".", root), env: { ...process.env, URL: "https://simmonsperformancecoaching.com", GA_MEASUREMENT_ID: "" }, encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const home = await readFile(new URL("dist/index.html", root), "utf8");
  assert.match(home, /Monday to Friday, 5:00 AM to 8:00 PM\. Saturday, 6:00 AM to 8:00 PM\. Closed Sunday/);
  assert.match(home, /"opens": "05:00"/);
  assert.doesNotMatch(home, /Monday (to|through) Saturday, 6:00 AM/);
  assert.match(home, /href="\/8-week-weight-loss-transformation\/"/);
  assert.match(home, /Custom quote/);

  const offer = await readFile(new URL("dist/8-week-weight-loss-transformation/index.html", root), "utf8");
  assert.match(offer, /<input type="range" id="wl-range" min="140" max="400" step="1" value="210"/);
  for (const part of ["2.1 lb", "16.8 lb", "193.2 lb", "$3,000", "$1,000", "another 10 private lessons", "24 private sessions", "Terms and conditions apply", "not medical advice"]) {
    assert.ok(offer.includes(part), `offer page is missing: ${part}`);
  }

  const sitemap = await readFile(new URL("dist/sitemap.xml", root), "utf8");
  const { readdir } = await import("node:fs/promises");
  const pages = (await readdir(new URL("dist/", root), { recursive: true }))
    .map((f) => f.replaceAll("\\", "/"))
    .filter((f) => f.endsWith("/index.html") && !f.startsWith("portal/"));
  assert.ok(pages.length >= 20, `expected 20 or more pages, found ${pages.length}`);
  for (const f of pages) assert.ok(sitemap.includes(`https://simmonsperformancecoaching.com/${f.replace("index.html", "")}</loc>`), `sitemap.xml is missing ${f}`);
});

test("build: local search info, forms on every page, full footer, real privacy and terms pages", async () => {
  const run = spawnSync(process.execPath, ["scripts/build.mjs"], {
    cwd: new URL(".", root), env: { ...process.env, URL: "https://simmonsperformancecoaching.com", GA_MEASUREMENT_ID: "" }, encoding: "utf8",
  });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const read = (f) => readFile(new URL(`dist/${f}`, root), "utf8");
  const home = await read("index.html");
  assert.match(home, /<h1[^>]*>Private MMA, Boxing &amp; Strength Coaching in <span class="gold">Downtown Dallas<\/span><\/h1>/);
  assert.match(home, /<div class="eyebrow">Best hour of your day\.<\/div>/);

  const sitemap = await read("sitemap.xml");
  const paths = [...sitemap.matchAll(/<loc>https:\/\/simmonsperformancecoaching\.com(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.ok(paths.length >= 21);
  for (const path of paths) {
    const page = await read(`${path.slice(1)}index.html`);
    assert.ok(page.includes(`<link rel="canonical" href="https://simmonsperformancecoaching.com${path}">`), `${path}: wrong canonical`);
    assert.match(page, /"GeoCoordinates"/, `${path}: no map pin in the search info`);
    assert.match(page, /"sameAs"/, `${path}: no sameAs`);
    assert.ok(page.includes("Fortis MMA, 301 Texas St, Dallas, TX"), `${path}: no footer address`);
    for (const other of paths.filter((x) => x !== "/")) assert.ok(page.includes(`href="${other}"`), `${path} does not link to ${other}`);
    if (path !== "/" && path !== "/guides/") {
      assert.match(page, /<form id="contact-form" name="contact" method="POST"[^>]*data-netlify="true"/, `${path}: no inquiry form`);
      assert.doesNotMatch(page, /href="\/#book"/, `${path}: still sends people to the home page form`);
    }
  }
  assert.match(await read("private-boxing-lessons-dallas/index.html"), /name="tracks" value="Striking" checked/);
  assert.match(await read("private-wrestling-lessons-dallas/index.html"), /name="tracks" value="Grappling" checked/);
  const richardson = await read("richardson-private-mma-training/index.html");
  assert.match(richardson, /<h1[^>]*>Private MMA &amp; Boxing Lessons in <span class="gold">Richardson, TX<\/span><\/h1>/);
  for (const place of ["CityLine", "Canyon Creek", "UT Dallas", "Telecom Corridor"]) assert.ok(richardson.includes(place), `Richardson page is missing ${place}`);

  for (const kind of ["privacy", "terms"]) {
    const page = await read(`connor-simmons/${kind}.html`);
    assert.ok(page.includes(`<link rel="canonical" href="https://simmonsperformancecoaching.com/connor-simmons/${kind}">`));
    assert.doesNotMatch(page, /id="book"/);
  }
  const redirects = await read("_redirects");
  assert.ok(redirects.indexOf("/connor-simmons/terms  /connor-simmons/terms.html  200") < redirects.indexOf("/connor-simmons/*"), "terms rule must come before the app rule");
  const offer = await read("8-week-weight-loss-transformation/index.html");
  assert.match(offer, /<a class="tc" href="\/connor-simmons\/terms">Terms and conditions<\/a> apply\./);
});

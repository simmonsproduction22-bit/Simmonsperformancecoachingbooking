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
  assert.match(offer, /<input type="range" id="wl-range" min="140" max="340" step="1" value="210"/);
  for (const part of ["2.1 lb", "16.8 lb", "193.2 lb", "$3,000", "$1,000", "$1,200", "24 private sessions", "22 of the 24 sessions", "12 hours of notice", "80% of your habit logging", "all 8 weekly check-ins", "same scale", "2-hour morning window", "2.5% rolling trend rule", "BMI of 18.5", "within 5 business days", "credit toward a 12-pack", "not medical advice"]) {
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

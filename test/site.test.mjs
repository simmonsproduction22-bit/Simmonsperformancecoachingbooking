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

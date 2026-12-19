// Static site checks that do not need Postgres: Search Console files, SPA fallback, optional GA4.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, mkdir, cp } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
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
});

test("optional GA4 conversion hooks are present and no-op without a measurement ID", async () => {
  const html = await readFile(new URL("public/index.html", root), "utf8");
  assert.match(html, /window\.GA_MEASUREMENT_ID = "__GA_MEASUREMENT_ID__"/);
  assert.match(html, /if \(!\/\^G-\[A-Z0-9\]\+\$\/i\.test\(id\)\) return;/);
  assert.match(html, /trackEvent\("generate_lead"/);
  assert.match(html, /trackEvent\("click_call"/);
  assert.match(html, /a\[href\^="tel:"\]/);
});

test("build stamp writes the GA ID when set and leaves it blank otherwise", async () => {
  const dir = await mkdtemp(join(tmpdir(), "spc-stamp-"));
  await mkdir(join(dir, "public"));
  await mkdir(join(dir, "scripts"));
  await cp(new URL("public/index.html", root), join(dir, "public/index.html"));
  await cp(new URL("public/robots.txt", root), join(dir, "public/robots.txt"));
  await cp(new URL("public/sitemap.xml", root), join(dir, "public/sitemap.xml"));
  await cp(new URL("scripts/stamp-site-url.mjs", root), join(dir, "scripts/stamp-site-url.mjs"));

  const blank = spawnSync(process.execPath, ["scripts/stamp-site-url.mjs"], {
    cwd: dir, env: { ...process.env, URL: "https://simmonsperformancecoaching.com", GA_MEASUREMENT_ID: "" }, encoding: "utf8",
  });
  assert.equal(blank.status, 0, blank.stderr);
  let html = await readFile(join(dir, "public/index.html"), "utf8");
  assert.match(html, /window\.GA_MEASUREMENT_ID = ""/);
  assert.doesNotMatch(html, /__GA_MEASUREMENT_ID__/);
  assert.match(html, /https:\/\/simmonsperformancecoaching\.com\//);

  await cp(new URL("public/index.html", root), join(dir, "public/index.html"));
  const filled = spawnSync(process.execPath, ["scripts/stamp-site-url.mjs"], {
    cwd: dir, env: { ...process.env, URL: "https://simmonsperformancecoaching.com", GA_MEASUREMENT_ID: "G-TEST1234" }, encoding: "utf8",
  });
  assert.equal(filled.status, 0, filled.stderr);
  html = await readFile(join(dir, "public/index.html"), "utf8");
  assert.match(html, /window\.GA_MEASUREMENT_ID = "G-TEST1234"/);
});

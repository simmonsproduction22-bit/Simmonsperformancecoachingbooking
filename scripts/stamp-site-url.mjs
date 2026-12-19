// Runs as the Netlify build command. Fills __SITE_URL__ (link previews, search info, sitemap) with the
// site's main address, which Netlify provides as URL (your custom domain once it's connected).
// Also fills __GA_MEASUREMENT_ID__ from GA_MEASUREMENT_ID (or VITE_GA_MEASUREMENT_ID). Empty = GA4 stays off.
import { readFile, writeFile } from "node:fs/promises";
const url = (process.env.URL || "").replace(/\/+$/, "");
const gaId = String(process.env.GA_MEASUREMENT_ID || process.env.VITE_GA_MEASUREMENT_ID || "").trim();
for (const f of ["public/index.html", "public/robots.txt", "public/sitemap.xml"]) {
  const text = await readFile(f, "utf8");
  await writeFile(f, text.replaceAll("__SITE_URL__", url).replaceAll("__GA_MEASUREMENT_ID__", gaId));
}
console.log(`Site address stamped: ${url || "(none set, links left relative)"}`);
console.log(`GA4 measurement ID: ${gaId || "(none set, analytics left off)"}`);

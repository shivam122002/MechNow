import assert from "node:assert/strict";
import { chromium } from "@playwright/test";
import { JSDOM } from "jsdom";

const base = process.env.SEO_TEST_ORIGIN || "http://localhost:3000";
const read = async path => {
  const response = await fetch(new URL(path, base), { headers: { "User-Agent": "Googlebot" }, redirect: "manual" });
  return { status: response.status, text: await response.text(), headers: response.headers };
};
const robots = await read("/robots.txt");
assert.equal(robots.status, 200);
assert.match(robots.text, /Allow: \/\s/);
const xml = await read("/sitemap.xml");
assert.equal(xml.status, 200);
const locs = [...new JSDOM(xml.text, { contentType: "text/xml" }).window.document.querySelectorAll("loc")].map(n => new URL(n.textContent));
assert(locs.length >= 2);
const origin = locs[0].origin;
assert(robots.text.includes(origin + "/sitemap.xml"));
const titles = new Set(), descriptions = new Set(), links = new Set();
for (const url of locs) {
  assert.equal(url.origin, origin);
  assert.match(url.pathname, /^\/(find-mechanic|(?:services|locations)\/[a-z-]+)?$/);
  assert(!url.search && !url.hash);
  const res = await read(url.pathname);
  assert.equal(res.status, 200, url.pathname);
  const doc = new JSDOM(res.text, { url: url.href }).window.document;
  assert.equal(doc.querySelectorAll("h1").length, 1, url.pathname);
  assert.equal(doc.querySelector('link[rel=canonical]')?.href, url.href);
  assert.equal(new URL(doc.querySelector('meta[property="og:url"]')?.content).href, url.href);
  assert(doc.querySelector('meta[name="twitter:card"]'));
  assert(!doc.querySelector('meta[name=robots]')?.content.includes("noindex"));
  const desc = doc.querySelector('meta[name=description]')?.content;
  assert(doc.title && desc && !titles.has(doc.title) && !descriptions.has(desc));
  titles.add(doc.title);
  descriptions.add(desc);
  const schema = [...doc.querySelectorAll('script[type="application/ld+json"]')].flatMap(n => JSON.parse(n.textContent)["@graph"]);
  assert(schema.some(n => n.url === url.href || n.itemListElement?.at(-1).item === url.href));
  if (url.pathname.startsWith("/services/")) assert(schema.some(n => n["@type"] === "Service"));
  for (const a of doc.links) if (a.origin === origin) links.add(a.pathname + a.search);
}
console.log("Validated public pages", titles.size);
const pending = [...links];
while (pending.length) await Promise.all(pending.splice(0, 4).map(async path => {
  const { status } = await read(path);
  assert(status >= 200 && status < 400, "Broken internal link " + path.split("?")[0]);
}));
console.log("Internal links", links.size);
for (const path of ["/login","/register","/mechanic/register","/customer/dashboard","/mechanic/dashboard","/admin/dashboard","/api/customer"]) {
  const res = await read(path);
  assert.match(res.headers.get("x-robots-tag") || "", /noindex/, path);
  if (path.endsWith("/dashboard")) {
    assert(res.headers.get("location")?.includes("/login") || res.text.includes("/login"), path);
  }
  console.log(path, res.status);
}
assert.match((await read("/find-mechanic?type=Car")).text, /name="robots" content="noindex/);
for (const path of ["/missing-seo-page","/services/no-service","/locations/no-city","/mechanics/unknown"]) {
  const {status} = await fetch(base + path);
  console.log(path,status);
  if(status !== 404) process.exitCode = 1;
}
const browser = await chromium.launch({ channel: process.env.SEO_BROWSER || undefined });
try {
  for (const width of [375,768,1440]) {
    const page = await browser.newPage({ viewport: { width, height: 840 } });
    await page.addInitScript(() => {
      window.metrics = { cls: 0 };
      new PerformanceObserver(list => { for (const e of list.getEntries()) window.metrics.lcp = e.startTime; }).observe({type:"largest-contentful-paint",buffered:true});
      new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) window.metrics.cls += e.value; }).observe({type:"layout-shift",buffered:true});
    });
    for (const url of locs) {
      await page.goto(base + url.pathname);
      await page.waitForSelector("h1");
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), url.pathname + " at " + width);
      if (url.pathname === "/" || url.pathname === "/find-mechanic") {
        await page.waitForTimeout(1600);
        console.log(width, url.pathname, await page.evaluate(() => ({
          ...window.metrics, ttfb: performance.getEntriesByType("navigation")[0].responseStart,
          jsBytes: performance.getEntriesByType("resource").filter(r => r.name.includes(".js")).reduce((n,r) => n+r.transferSize,0)
        })));
      }
    }
    await page.close();
  }
} finally { await browser.close(); }

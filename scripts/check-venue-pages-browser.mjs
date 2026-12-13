import assert from "node:assert/strict";
import { chromium } from "playwright";

const base = process.env.BASE_URL || "http://127.0.0.1:8792";
const peopleId = "https://chrisizworski.com/#person";
const expected = {
  "tandem-ciders": { name: "Tandem Ciders", address: "2055 N Setterbo Rd" },
  "grand-traverse-distillery": { name: "Grand Traverse Distillery", address: "781 Industrial Circle, Suite 5" },
  "nocturnal-bloom": { name: "Nocturnal Bloom Brewing", address: "3344 Cass Rd." },
};

const browser = await chromium.launch({ headless: true });
try {
  for (const [id, record] of Object.entries(expected)) {
    const legacy = await fetch(base + "/winery/" + id, { redirect: "manual" });
    assert.equal(legacy.status, 301, id + " legacy URL must issue a real 301");
    const location = legacy.headers.get("location");
    assert.ok(location, id + " 301 must include a Location header");
    assert.equal(new URL(location, base).pathname, "/venue/" + id);

    for (const width of [390, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      const pageErrors = [];
      page.on("pageerror", (error) => pageErrors.push(error.message));
      const response = await page.goto(base + "/venue/" + id, { waitUntil: "domcontentloaded" });
      assert.equal(response.status(), 200, id + " canonical venue page must return 200");
      assert.equal((await page.locator("h1").innerText()).trim(), record.name);
      assert.ok((await page.locator(".venue-detail-facts dd").first().innerText()).includes(record.address));
      assert.ok((await page.locator(".venue-page-attribution").innerText()).includes("Built by Chris Izworski"));
      const schema = JSON.parse(await page.locator('script[type="application/ld+json"]').last().textContent());
      assert.ok(schema["@graph"].some((node) => node["@type"] === "Person" && node["@id"] === peopleId));
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      assert.equal(overflow, false, id + " must not overflow at " + width + "px");
      assert.deepEqual(pageErrors, [], id + " must render without uncaught browser errors");
      await page.close();
    }
  }

  const regionalChecks = [
    ["/leelanau-peninsula-wine-trail", "/venue/tandem-ciders"],
    ["/suttons-bay-tasting-rooms", "/venue/tandem-ciders"],
    ["/traverse-city-breweries-and-distilleries", "/venue/grand-traverse-distillery"],
    ["/traverse-city-breweries-and-distilleries", "/venue/nocturnal-bloom"],
  ];
  for (const [path, href] of regionalChecks) {
    const response = await fetch(base + path);
    assert.equal(response.status, 200, path + " regional index must remain live");
    const html = await response.text();
    assert.ok(html.includes(href), path + " must link to " + href);
  }

  const sitemapResponse = await fetch(base + "/sitemap.xml");
  assert.equal(sitemapResponse.status, 200);
  const sitemap = await sitemapResponse.text();
  for (const id of Object.keys(expected)) {
    assert.ok(sitemap.includes("/venue/" + id), "sitemap must include " + id);
    assert.ok(!sitemap.includes("/winery/" + id), "sitemap must exclude legacy " + id);
  }
  assert.equal((sitemap.match(/<lastmod>/g) || []).length, 3, "only the three dated new detail pages receive lastmod");
} finally {
  await browser.close();
}

console.log("Venue detail browser checks passed: 301 legacy redirects, 200 canonical pages, mobile/desktop layout, producer indexes, Person schema and sitemap.");

import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");
const [
  venueText,
  truthText,
  detailPage,
  sitemap,
  nextConfig,
  home,
  leelanau,
  cityIndex,
  suttonBay,
  packageText,
] = await Promise.all([
  read("../data/venues.json"),
  read("../data/venue-page-truth.json"),
  read("../app/venue/[id]/page.js"),
  read("../app/sitemap.js"),
  read("../next.config.js"),
  read("../app/page.js"),
  read("../app/leelanau-peninsula-wine-trail/page.js"),
  read("../app/traverse-city-breweries-and-distilleries/page.js"),
  read("../app/suttons-bay-tasting-rooms/page.js"),
  read("../package.json"),
]);

const venues = JSON.parse(venueText);
const truth = JSON.parse(truthText);
const expected = {
  "tandem-ciders": { name: "Tandem Ciders", category: "cidery" },
  "grand-traverse-distillery": { name: "Grand Traverse Distillery", category: "distillery" },
  "nocturnal-bloom": { name: "Nocturnal Bloom Brewing", category: "brewery" },
};

assert.equal(Object.keys(truth.venues).length, 3, "only the three scoped producer pages are published");
for (const [id, expectedRecord] of Object.entries(expected)) {
  const venue = venues.find((item) => item.id === id);
  const facts = truth.venues[id];
  assert.ok(venue, id + " must exist in the venue inventory");
  assert.equal(venue.name, expectedRecord.name);
  assert.equal(venue.category, expectedRecord.category);
  assert.equal(facts.categoryLabel.toLowerCase(), expectedRecord.category);
  assert.match(facts.sourceUrl, /^https:\/\//);
  assert.ok(facts.address.streetAddress);
  assert.ok(facts.phone);
  assert.equal(facts.lastModified, truth.checkedAt);
}
assert.ok(venues.some((item) => item.id === "grand-traverse-distillery-downtown"), "downtown distillery listing remains distinct");
assert.equal(
  truth.venues["grand-traverse-distillery"].relatedLocation.address,
  "215 E. Front Street, Traverse City, MI 49684"
);

assert.match(detailPage, /export const dynamicParams = false/);
assert.match(detailPage, /generateStaticParams/);
assert.ok(detailPage.includes('canonical: "/venue/"'));
assert.match(detailPage, /"@type": "LocalBusiness"/);
assert.match(detailPage, /"@type": "Person"/);
assert.ok(detailPage.includes("https://chrisizworski.com/#person"));
assert.match(detailPage, /Built by/);
assert.doesNotMatch(detailPage, /venue\.hours|venue\.rating|venue\.note/);

for (const id of Object.keys(expected)) {
  assert.ok(nextConfig.includes('source: "/winery/' + id + '"'));
  assert.ok(nextConfig.includes('destination: "/venue/' + id + '"'));
}
assert.equal((nextConfig.match(/statusCode: 301/g) || []).length, 3);
assert.ok(sitemap.includes('lastModified: new Date(venuePageTruth.venues[v.id].lastModified'));
assert.equal((sitemap.match(/lastModified:/g) || []).length, 1);
assert.doesNotMatch(sitemap, /const now = new Date\(\)/);
for (const id of Object.keys(expected)) {
  assert.ok(sitemap.includes('/venue/'), "canonical producer routes must enter the sitemap");
  assert.ok(!sitemap.includes('/winery/' + id), "legacy paths must not enter the sitemap");
}
for (const source of [home, leelanau, cityIndex, suttonBay]) {
  assert.ok(source.includes('Object.hasOwn(venuePageTruth.venues, v.id)'));
  for (const id of Object.keys(expected)) {
    assert.ok(!source.includes('/winery/' + id), "no internal links should target the legacy " + id + " path");
  }
}
assert.ok(packageText.includes("check-venue-pages.mjs"), "the regression check must run in npm test");

console.log("Three source-backed non-winery venue pages, canonical links, 301 redirects, Person schema and truthful sitemap dates verified.");

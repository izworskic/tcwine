import assert from "node:assert/strict";
import { guidePairs, matchesGuide, hasVisitorView } from "../lib/wine-guide-answers.mjs";
import { readFile } from "node:fs/promises";

const read = (path) => readFile(new URL(path, import.meta.url), "utf8");

const [
  home,
  layout,
  dataDesk,
  planner,
  oldMission,
  leelanau,
  food,
  views,
  compare,
  fall,
  sitemap,
  photo,
  venues,
  image,
  analytics,
  analyticsComponent,
  styles,
] = await Promise.all([
  read("../app/page.js"),
  read("../app/layout.js"),
  read("../app/wine-country-data/page.js"),
  read("../components/Planner.js"),
  read("../app/old-mission-peninsula-wineries/page.js"),
  read("../app/leelanau-peninsula-wine-trail/page.js"),
  read("../app/traverse-city-wineries-with-food/page.js"),
  read("../app/best-traverse-city-wineries-with-views/page.js"),
  read("../app/old-mission-vs-leelanau-wineries/page.js"),
  read("../app/fall-color-wine-tour/page.js"),
  read("../app/sitemap.js"),
  // Photo credits now live in lib/regional-photos.js (shared by RegionalPhoto and the planner hero).
  read("../lib/regional-photos.js"),
  read("../app/venues/page.js"),
  read("../app/opengraph-image.js"),
  read("../lib/wine-analytics.js"),
  read("../components/WineAnalytics.js"),
  read("../app/globals.css"),
]);

assert.match(home, /Traverse City Winery Map: \{W\} Wineries/);
assert.match(home, /title: `Traverse City Winery Map & Wine Tour Planner \| \$\{W\} Wineries \| Chris Izworski`/);
assert.match(home, /export const metadata = \{\n(?:\s*\/\/[^\n]*\n)*\s*title: `Traverse City Winery Map & Wine Tour Planner \| \$\{W\} Wineries \| Chris Izworski`,/, "the home page document title names its maker");
assert.equal((home.match(/title: `Traverse City Winery Map & Wine Tour Planner \| \$\{W\} Wineries \| Chris Izworski`/g) || []).length, 3, "the document and both preview titles credit the maker");
assert.match(home, /"https:\/\/chrisizworski\.com\/#person"/);
assert.match(home, /url: "https:\/\/chrisizworski\.com\/"/);
assert.match(home, /Planning a separate wine day farther north/);
assert.match(home, /href="https:\/\/chrisizworski\.com\/petoskey-wine\/"/);
assert.match(dataDesk, /url: "https:\/\/chrisizworski\.com\/"/);
assert.match(home, /applicationCategory: "TravelApplication"/);
assert.match(home, /featureList:/);
assert.match(home, /card: "summary_large_image"/);

assert.match(layout, /Traverse City Winery Map & Wine Tour Planner/);
assert.match(layout, /max-image-preview/);
assert.match(layout, /authors: \[\{ name: "Chris Izworski"/);
assert.match(layout, /rel="author" href="https:\/\/chrisizworski\.com\/chris-izworski\/"/);
assert.match(layout, /\/_vercel\/insights\/script\.js/);
assert.match(layout, /window\.va=window\.va\|\|function/);

assert.match(planner, /new Set\(Array\.isArray\(preset\.beverages\) \? preset\.beverages : \["wine"\]\)/);
assert.match(planner, /state\.area === "old-mission"/);
assert.match(planner, /state\.area === "leelanau"/);
assert.match(planner, /trackWineEvent\("wine_map_loaded"/);
assert.match(planner, /trackWineEvent\("wine_route_built"/);
assert.match(planner, /trackWineEvent\("wine_stop_toggled"/);
assert.doesNotMatch(planner, /trackWineEvent\([^\n]+name:/);

assert.match(oldMission, /category === "winery"/);
assert.match(oldMission, /Old Mission Peninsula Winery Map/);
assert.match(oldMission, /preset=\{\{ area: "old-mission", beverages: \["wine"\]/);

assert.match(leelanau, /category === "winery"/);
assert.match(leelanau, /Leelanau Peninsula Winery Map/);
assert.match(leelanau, /preset=\{\{ area: "leelanau", beverages: \["wine"\]/);

assert.match(food, /alternates: \{ canonical: "\/traverse-city-wineries-with-food" \}/);
assert.match(food, /category === "winery" && v\.food/);
assert.match(views, /alternates: \{ canonical: "\/best-traverse-city-wineries-with-views" \}/);
assert.match(views, /filter\(hasVisitorView\)/);
const inventory = JSON.parse(await read("../data/venues.json"));
const byId = new Map(inventory.map(v => [v.id, v]));
for (const id of ["blustone", "chateau-fontaine", "brys-estate", "chateau-chantal"]) {
  assert.ok(hasVisitorView(byId.get(id)), id + " documented view");
  assert.ok(views.includes('/winery/' + id), id + " guide linked");
}
assert.equal(hasVisitorView({category:"winery", note:"On the Grand Traverse Bay loop"}), false);
assert.equal(hasVisitorView({category:"winery", note:"Bay-view room"}), true);
assert.equal(hasVisitorView({category:"brewery", note:"Sunset views"}), false);
for (const [intent, ids] of Object.entries(guidePairs)) {
  const pair = ids.map(id => byId.get(id));
  assert.equal(ids.length, 2);
  assert.equal(new Set(ids).size, 2);
  assert.equal(pair[0].area, pair[1].area, intent + " pair on one peninsula");
  assert.ok(pair.every(v => v.category === "winery" && matchesGuide(v, intent)), intent + " pair matches guide");
  assert.equal(matchesGuide({tags:[],varietals:[]}, intent), false);
}
assert.equal(matchesGuide({tags:["riesling"]}, "riesling"), false);
assert.equal(matchesGuide({tags:["sparkling"]}, "sparkling"), true);
assert.equal(matchesGuide({}, "first-trip"), true);
assert.match(food, /wine pairing dinner near Traverse City/);
assert.match(food, /pepenerotc\.com\/events/);
assert.match(food, /chateauchantal\.com\/visit-us/);
assert.match(compare, /alternates: \{ canonical: "\/old-mission-vs-leelanau-wineries" \}/);
assert.match(compare, /Do not try to cover both peninsulas/);
assert.match(fall, /Traverse City Fall Color Winery Map/);
assert.match(fall, /poiKinds: \["scenic"\]/);

for (const route of [
  "old-mission-peninsula-wineries",
  "leelanau-peninsula-wine-trail",
  "old-mission-vs-leelanau-wineries",
  "traverse-city-wineries-with-food",
  "best-traverse-city-wineries-with-views",
  "fall-color-wine-tour",
]) {
  assert.ok(sitemap.includes(route), `sitemap missing ${route}`);
}

assert.match(photo, /Old Mission Peninsula vineyard and Grand Traverse Bay/);
assert.match(photo, /CC BY-SA 2\.5/);
assert.match(photo, /Public domain/);
assert.match(photo, /Attribution license/);

assert.match(analytics, /WINE_LANDING_KEYS/);
assert.match(analyticsComponent, /wine_landing_viewed/);
assert.doesNotMatch(analytics, /latitude|longitude|selectedVenue|freeText/i);
assert.match(analyticsComponent, /usePathname/);
assert.match(analyticsComponent, /WINE_LANDING_KEYS\[pathname\]/);
assert.match(styles, /orientation: landscape/);
assert.match(styles, /min-width: 861px/);
assert.match(styles, /max-width: 1366px/);
assert.match(styles, /height:112vh/);
assert.match(styles, /planner-shell:not\(\.planner-shell-embedded\)/);

assert.match(venues, /alternates: \{ canonical: "\/venues" \}/);
assert.match(venues, /url: `\$\{BASE\}\/venues`/);
assert.match(venues, /openGraph:/);
assert.match(venues, /twitter:/);
assert.match(venues, /card: "summary_large_image"/);
assert.match(venues, /images: \[\{ url: SOCIAL_IMAGE, width: 1200, height: 630/);
assert.match(venues, /twitter:\s*\{[^}]*images: \[\{ url: SOCIAL_IMAGE, width: 1200, height: 630, alt: "[^"]*Chris Izworski\." \}\]/);
assert.match(image, /built by Chris Izworski/);
assert.match(layout, /twitter:[\s\S]*?\/opengraph-image"[^}]*Chris Izworski/);
for (const [source, key, photographer] of [[leelanau,'leelanau','Iulus Ascanius'],[oldMission,'chantal','Chateau Chantal']]) {
  const card = source.slice(source.indexOf('twitter:'), source.indexOf('alternates:'));
  assert.ok(card.includes('/images/' + key + '-chris-izworski.jpg'));
  assert.ok(card.includes('Photo by ' + photographer + '. Guide by Chris Izworski.'));
  const bytes = await readFile(new URL('../public/images/' + key + '-chris-izworski.jpg',import.meta.url));
  assert.equal(bytes.readUInt16BE(0), 0xffd8);
  assert.ok(bytes.length < 5000000);
}
assert.match(home, /twitter:[\s\S]*?Photo by stanthejeep, CC BY-SA 2\.5\. Planner by Chris Izworski\./);
assert.match(image, /width: 1200/);
assert.match(image, /height: 630/);
assert.match(image, /ImageResponse/);

const titles = [
  "Old Mission Peninsula Winery Map: 11 Wineries & Route Planner",
  "Leelanau Peninsula Winery Map: 27 Wineries by Town",
  "Traverse City Wineries With Food: Map, Meals & Tasting Stops",
];
for (const title of titles) {
  assert.ok(title.length <= 65, `Title is too long: ${title.length} ${title}`);
}

console.log("TC Wine map-first SEO checks passed.");

const wineryLanding=await read("../app/winery/[id]/page.js");
const oneDay=await read("../app/one-day-itineraries/page.js");
assert.match(home,/Looking for a specific Traverse City winery route/);
assert.match(oldMission,/How do you tour Old Mission Peninsula wineries/);
assert.match(leelanau,/Where should you start the Leelanau Peninsula wine trail/);
assert.match(food,/Can you eat lunch at a Traverse City winery/);
assert.match(views,/Which wineries have vineyard views near Traverse City/);
assert.match(wineryLanding,/wine-winery-find-nearby/);
assert.match(oneDay,/Traverse City Wine Tour Itineraries/);
for(const page of [oldMission,leelanau,food,views])assert.match(page,/wine-search-actions/);
console.log("Regional search questions, clear intent pages and wine cross-links checked.");


// Food page map should never be squeezed/covered by the preselected five-stops panel.
const foodLayoutStyles=await read("../app/wine-v5.css");
assert.match(food,/tc-page wine-food-page/);
assert.match(food,/FoodDayDecision/);
assert.match(food,/What the actual menus support/);
assert.match(food,/not verified full-lunch recommendations/);
assert.match(foodLayoutStyles,/\.wine-food-page \.planner-shell-embedded #main\s*\{\s*flex:none;\s*display:flex;\s*flex-direction:column;/);
assert.match(foodLayoutStyles,/\.wine-food-page \.planner-shell-embedded #map\s*\{[\s\S]*?width:100%;[\s\S]*?height:clamp\(/);
assert.match(foodLayoutStyles,/\.wine-food-page \.planner-shell-embedded #plan\s*\{[\s\S]*?width:100%;\s*max-width:none;[\s\S]*?border-top:1px solid var\(--line\)/);
console.log("Food page full-width map above selections responsive layout checks passed.");

const foodDecisions=await read("../components/FoodDayDecision.js");
assert.match(food,/Can you actually eat lunch at a Traverse City winery/);
assert.match(food,/Does Bonobo Winery serve a full lunch/);
assert.match(foodDecisions,/Check seating on operator booking page/);
for (const src of [home, oldMission]) {
  assert.match(src, /href="\/traverse-city-wineries-with-food#food-v7-title">plan lunch on Old Mission<\/Link>/i);
  assert.match(src, /kitchen.{0,60}hours/i);
}
assert.match(leelanau,/Old Mission only/);
assert.doesNotMatch(home,/28 wineries with on-site food/);
console.log("V8 cross-page meal-journey and query-first entry tests passed.");


assert.ok(leelanau.indexOf("<PlannerMount") < leelanau.indexOf("wine-search-arrival"), "Leelanau map must precede editorial advice");
assert.ok(leelanau.indexOf("<PlannerMount") < leelanau.indexOf("wine-trip-guide-ref"), "Leelanau map must precede the firsthand story");
assert.match(leelanau, /OFFICIAL_WINERIES\}<\/strong> official trail wineries/);
assert.match(leelanau, /N - OFFICIAL_WINERIES\}<\/strong> other mapped wineries/);
assert.doesNotMatch(leelanau, /\{OFFICIAL\}/);
assert.match(styles, /\.leelanau-page \.planner-shell-embedded #controls\.hide-adv \.grp:has\(> #bevChips\)\{display:flex\}/);
assert.match(leelanau, /alternates: \{ canonical: "\/leelanau-peninsula-wine-trail" \}/);
console.log("Leelanau map-first, category discovery, inventory semantics and canonical source checks passed.");

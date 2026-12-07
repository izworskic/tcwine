# Leelanau experience refactor
Source review: 2026-12-07. Candidate only; no creative acceptance or production release claimed.

## Decision and evidence
Visitor: choose a geographically coherent tasting day, with wine, cider, beer, food and scenery according to group interests.
Primary surface: existing regional canonical map, with four regional one-click intents and existing manual controls. No new canonical, backend or dependency.

Source observations (operator pages):
- https://hoplotbrewing.com/visit/ — beer, cider and wine; no pets; Wednesday closed; published Sunday 12–20, Mon/Tue/Thu 12–20:30, Fri/Sat 12–21; last call 20 minutes before close. Kitchen separate (Sunday until 19:30; other operating days until 20). Recurring posted hours are not holiday or future-season guarantees.
- https://hoplotbrewing.com/menu/ — actual meal menu.
- https://www.farmclubtc.com/restaurant-2 — restaurant/brewery Tue–Sun noon–20, market/bakery opens earlier, no pets, first come first served. https://leelanauchamber.com/directory-listings/farm-club identifies it as a Leelanau County business. Existing coordinate and venue ID retained; geographic area corrected from traverse-city to leelanau, so Traverse City-only filtering no longer includes this gateway venue; all-area discovery remains.
- https://gilchristfarmwinery.com/visit and https://gilchristfarmwinery.com/menu — restaurant and tasting service described; https://www.suttonsbaychamber.com/gilchrist-farm-winery reports temporary kitchen pause. Treat as source conflict and meal lead only; not verified for a specific date.
- https://heartwoodciders.com/visit/ — independent tasting room, 13775 S Lautner Rd, winter Thu 15–20/Fri–Sat 12–20/Sun 12–18, snacks and nonalcoholic options, no pets. Not added as routable pending exact customer-entry coordinate verification and seasonal source treatment.
- https://lpwines.com/wineries/ — official trail membership reference, distinguish membership from physical tasting locations and beverage types.

## Adversarial review (same-agent diagnostic, not independent)
White: avoid claiming every venue with food has a kitchen. Correct pet policy, hours and region; no claims of live seating. Verify winery membership and venue closure/seasonality on remaining records.
Red: compare first-screen comprehension, sense of place, photo relevance, mobile map size and restraint. Actual candidate screenshots required.
Black: stress closed Wednesday, late starts, no beverage match, multiple beverages at one venue, geographically far stops, unknown hours, saved plans, rapid intent A-B-A, failed route provider and stale response. New picker favors unrepresented beverage/producer types, respects estimated return deadline for regional recommendations, and final plan discloses missing requested beverage types. Final routing and inserted meal/sight time may differ; actual schedule remains authoritative and must be checked for overflow. Source tests include 288 date/origin/start scenarios plus synthetic diversity and policy checks; execution not yet verified.
Yellow: existing search owner and intent funnel; measure private query performance and route engagement; no assumed uplift.
Green: integrate verified meal windows, local scenery and meaningful geographic alternatives; avoid a separate competing page.
Blue: preserve canonical, creator identity, no new infrastructure, existing ad behavior and independently reviewed release gates.

## Release hold
Need full exact-head npm checks, preview, actual phone/tablet/desktop renders at 360/390/768/1280/1440, tile and route failure, accessibility and independent creative EVS >=90 (each dimension >=85), independent engineering review, explicit owner approval, and production verification. No self-issued creative score. Private commercial baseline not measured. No full Leelanau meal feasibility engine yet.

## Geographic, visual and commercial increment
December 7, 2026. Five overlapping editorial planning catchments connect the village selector to candidate venues, sights and recommendation scope. They are not official trail boundaries or validated drive-time isochrones. Existing stops remain selected when changing area; applying a suggested day replaces the selection. The village browse scope is intentionally temporary; saved/shared exact plans retain their origin, date, choices and stops, not a browse filter. Counts are computed from the regional registry, not current opening status. Travel start remains independently adjustable.

Lake Leelanau origin corrected from 45.0181,-85.7281 to 44.98083,-85.71509 (populated place, not the lake or township): https://mapcarta.com/22342812 and https://tigerweb.geo.census.gov/tigerwebmain/Files/acs26/tigerweb_acs26_cdp_mi.html. Origin is a village reference, not a parking entrance. Full routing and baseline replay remain required. Added 180 cluster/date/intent/start scenarios to the existing intent checks.

Visual candidate: compact real vineyard photograph (https://commons.wikimedia.org/wiki/File:Leelanau_vineyard.jpg, Iulus Ascanius, public domain), editorial green/wine palette, large map workspace, clear village rail, text tradeoff, town labels and native stop list. The photo credit remains visible; map retains OSM attribution. Actual image delivery, cropping, map tiles and visual acceptance not yet observed. No new services, packages, functions or canonical URLs.

Search reconnaissance (2026-12-07): https://lpwines.com/wine-trail-map/ and https://lpwines.com/explore-wine-trails/ provide authoritative member discovery and route content. https://guidedwino.com/interactive-wine-trail-maps/leelanau-peninsula-winery-map already owns interactive map intent. https://traversecitywine.tours/guides/wine-country-map/ already organizes by cluster, so clusters alone are not differentiation. The opportunity is connected village selection + mixed-beverage scope + dated itinerary fit + saved plans, with real meal and scenery information. Target intent hypotheses: Leelanau winery map, wine trail itinerary, wine/cider/beer routes, Suttons Bay versus Lake Leelanau, and winter tasting days. Keep one canonical owner and validate actual demand before expanding pages.

Private baseline inspected in session; exact metrics deliberately excluded from public repo. Recent 28-day page/query/session/event data NOT MEASURED: connector reads paused by account limit, no growth token in current runtime. No account changes or paid services authorized. GA4 now has a regional-only event allowlist for existing landing/map/route/save/share/resume events and bounded cluster/intent choices. No free text, trip dates, locations, names or exact plans transmitted by this increment. Define map_loaded as planner initialization, not verified tile delivery; itinerary conversion should use distinct sessions with a successful route (stop_count >=2) divided by eligible landing sessions, not raw event counts. Measure routing fallback, conflicts, saves and shares separately. Actual event receipt and conversion not yet verified. Compare matched 28-day pre/post periods and seasonality; retain existing title and canonical for this treatment.

Red-hat acceptance: first-screen map discoverability and legibility, real-image crop, distinct wine-country atmosphere; white-hat: source-correct origin, counts and overlapping areas; black-hat: selected-stop preservation, A-B-A scope, slow/no tiles, no matches, stale route responses, exact saved plan restoration, accessibility and narrow viewports. Independent review required, no score issued.

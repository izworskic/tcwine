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

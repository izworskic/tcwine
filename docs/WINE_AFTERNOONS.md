# A tasting afternoon in northern Michigan

## The visitor decision

Someone has a starting town, an afternoon and a time to get back. Offer two rooms that belong on the same drive, explain the reason, show the hours and make it possible to change the plan. Keep the regional map, single-stop pages, shared itineraries and custom day planner on their existing URLs. Preserve the creator and original reporting.

A map alone assumes familiarity with individual producers. A narrative weekend gives the reader a reason to visit but needs a way to adapt to the day at hand. The two-stop option combines those jobs. The region menu compares every pair, including the reason a route misses the deadline. The map stays available without choosing an itinerary.

## Updating the guide

- Choose a real local connection in `lib/afternoons.mjs`. Check venue IDs, geography, reservation implications and each stop's notes. Never turn an anecdote into a promise of a tasting, kitchen or view.
- Use `data/seasonal-hours.json` for dated schedules, linking to the operator. Review before each expiry. Keep uncertain hours tentative. An explicit closure excludes the room. Never invent an open interval to fill a gap.
- `lib/field-time.mjs` compares both orders in Michigan time. Favor fewer unconfirmed rooms, then the shortest estimated drive. Allow for visits, parking, a 15-minute closing margin and a 45-minute break when leaving the first stop at or after 12:30. Include the return trip. A route check can change the result. Any removal discards the old polyline and rechecks the remaining schedule as estimated.
- Run `npm test` and `npm run build`. On a phone and desktop, change towns and time, try a closed date, choose another pair, start from a venue, build with and without roads, and check that directions get back to the same town. Inspect the map with road tiles blocked. Do not click ads or send analytics from test sessions.
- Compare like-for-like landing page impressions, clicks and click-through rate for the first complete 28 days after release and the following 28 days. Look at position, season, device and query mix. Use existing route completion and save signals as a separate measure of usefulness. Missing measurements stay unknown.

## Map and photography

The road layer uses OpenStreetMap. The simplified backup is clipped from [Natural Earth 1:10m lakes](https://www.naturalearthdata.com/downloads/10m-physical-vectors/10m-lakes/) and the North America supplement. It is for orientation only. Town labels use the planner's origins.

The covers are [Old Mission Peninsula](https://commons.wikimedia.org/wiki/File:Old_Mission_Peninsula.jpg) by stanthejeep, [CC BY-SA 2.5](https://creativecommons.org/licenses/by-sa/2.5/), [Chateau Chantal](https://commons.wikimedia.org/wiki/File:ChateauChantal.JPG) under its attribution license and [Leelanau vineyard](https://commons.wikimedia.org/wiki/File:Leelanau_vineyard.jpg) by Iulus Ascanius, public domain. The layout crops the thumbnails to fit the screen. The October references come from the existing first-person weekend report.

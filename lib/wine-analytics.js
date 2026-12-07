export function trackWineEvent(name, data = {}) {
  if (typeof window === "undefined") return;
  try {
    if (typeof window.va === "function") {
      window.va("event", { name, data });
    }
  } catch {
    // Analytics must never interfere with trip planning.
  }
  // Regional planner funnel. Only bounded enums and counts, never exact itinerary details.
  try {
    if (typeof window.gtag === "function" && (data?.context === "leelanau_map" || (name === "wine_landing_viewed" && data?.landing === "leelanau_map"))) {
      const events = ["wine_landing_viewed","wine_map_loaded","wine_cluster_selected","wine_intent_chosen","wine_route_built","wine_itinerary_built","wine_plan_saved","wine_plan_shared","wine_plan_resumed"];
      const clusters = ["all","suttons-bay","lake-leelanau","leland","northport","glen-arbor"];
      const intents = ["lee-wine","lee-mixed","lee-cider-beer","lee-scenic"];
      if (events.includes(name)) {
        const safe = {context:"leelanau_map"};
        if (clusters.includes(data.cluster)) safe.cluster = data.cluster;
        if (intents.includes(data.intent)) safe.intent = data.intent;
        if (["routed","estimated"].includes(data.routeMode)) safe.route_mode = data.routeMode;
        if (Number.isInteger(data.stopCount) && data.stopCount >= 0 && data.stopCount <= 50) safe.stop_count = data.stopCount;
        if (Number.isInteger(data.conflictCount) && data.conflictCount >= 0 && data.conflictCount <= 50) safe.conflict_count = data.conflictCount;
        if (!["wine_route_built","wine_itinerary_built"].includes(name) || Number.isInteger(safe.stop_count)) window.gtag("event",name,safe);
      }
    }
  } catch {}
  // The site already loads GA4. Send only aggregate food-funnel facts to GA4;
  // never copy plan text, dates, addresses, coordinates or unreviewed payloads.
  try {
    if (typeof window.gtag === "function" && typeof name === "string" &&
        /^wine_food_[a-z_]+$/.test(name)) {
      const allowed = ["context","verdict","meal","region","duration","partyBucket","result"];
      const safe = {};
      for (const key of allowed) {
        const value = data?.[key];
        if (typeof value === "string" && value.length <= 60 && /^[a-zA-Z0-9_ -]+$/.test(value)) {
          safe[key === "partyBucket" ? "party_bucket" : key] = value;
        } else if (key === "duration" && Number.isInteger(value) && value >= 0 && value <= 480) {
          safe[key] = value;
        }
      }
      window.gtag("event", name, safe);
    }
  } catch {
    // GA4 is optional and may be blocked by privacy settings.
  }
}

export const WINE_LANDING_KEYS = {
  "/": "winery_map_home",
  "/old-mission-peninsula-wineries": "old_mission_map",
  "/leelanau-peninsula-wine-trail": "leelanau_map",
  "/old-mission-vs-leelanau-wineries": "peninsula_compare",
  "/traverse-city-wineries-with-food": "wineries_food",
  "/best-traverse-city-wineries-with-views": "wineries_views",
  "/fall-color-wine-tour": "fall_color_map",
  "/one-day-itineraries": "one_day_itineraries",
  "/group-wine-tour-planning": "group_planning",
  "/suttons-bay-tasting-rooms": "suttons_bay",
  "/venues": "venue_hours",
  "/traverse-city-breweries-and-distilleries": "mixed_tasting",
  "/wine/riesling": "wine_riesling",
  "/wine/sparkling": "wine_sparkling",
  "/wine/reds": "wine_reds",
  "/wine/whites": "wine_whites",
  "/wine/serious-wine": "wine_serious",
  "/wine/first-trip": "wine_first_trip",
  "/wine/cabernet-franc": "wine_cabernet_franc",
  "/wine/pinot-noir": "wine_pinot_noir",
  "/wine/chardonnay": "wine_chardonnay",
  "/wine/sauvignon-blanc": "wine_sauvignon_blanc",
  "/wine/gewurztraminer": "wine_gewurztraminer",
  "/wine/merlot": "wine_merlot",
  "/wine/pinot-gris": "wine_pinot_gris",
  "/compare-wineries": "wine_compare",
  "/wine-country-now": "wine_country_now",
  "/wine-country-data": "wine_country_data",
  "/my-wine-journal": "wine_journal",
};


export const WINE_EVENT_NAMES = [
  "wine_landing_viewed",
  "wine_map_loaded",
  "wine_cluster_selected",
  "wine_intent_chosen",
  "wine_filter_changed",
  "wine_stop_toggled",
  "wine_starter_loaded",
  "wine_route_built",
  "wine_itinerary_built",
  "wine_plan_saved",
  "wine_plan_removed",
  "wine_plan_resumed",
  "wine_plan_shared",
  "wine_summary_copied",
  "wine_embed_loaded",
  "wine_embed_planner_opened",
  "wine_publisher_embed_copied",
  "wine_publisher_data_opened",
  "wine_world_filter_changed",
  "wine_world_pair_opened",
  "wine_world_outdoors_handoff",
  "wine_truth_filter_changed",
  "wine_truth_winery_opened",
  "wine_truth_day_copied",
  "wine_compare_changed",
  "wine_compare_intent_changed",
  "wine_now_opened",
  "wine_event_source_opened",
  "wine_data_filter_changed",
  "wine_data_download_opened",
  "wine_data_citation_copied",
  "wine_journal_saved",
  "wine_journal_removed",
  "wine_journal_quick_added",
  "wine_journal_summary_copied",
  "wine_food_verdict_returned",
  "wine_food_route_checked",
  "wine_food_menu_opened",
  "wine_food_operator_opened",
  "wine_food_directions_opened",
  "wine_food_winery_handoff",
  "wine_food_plan_copied",
];

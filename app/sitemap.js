import wineEventData from "@/data/wine-events.json";
import venues from "@/data/venues.json";
import venuePageTruth from "@/data/venue-page-truth.json";

const BASE = "https://tcwine.chrisizworski.com";
const ROUTES = [
  "",
  "old-mission-peninsula-wineries",
  "leelanau-peninsula-wine-trail",
  "old-mission-vs-leelanau-wineries",
  "traverse-city-wineries-with-food",
  "best-traverse-city-wineries-with-views",
  "traverse-city-breweries-and-distilleries",
  "one-day-itineraries",
  "leelanau-wine-weekend",
  "group-wine-tour-planning",
  "fall-color-wine-tour",
  "suttons-bay-tasting-rooms",
  "venues",
  "wineries-open-today",
  "compare-wineries",
  "wine-country-now",
  "wine-country-data",
  "my-wine-journal",
  "wine/riesling",
  "wine/sparkling",
  "wine/reds",
  "wine/whites",
  "wine/serious-wine",
  "wine/first-trip",
  "wine/cabernet-franc",
  "wine/pinot-noir",
  "wine/chardonnay",
  "wine/sauvignon-blanc",
  "wine/gewurztraminer",
  "wine/merlot",
  "wine/pinot-gris",
];

const DETAIL_IDS = new Set(Object.keys(venuePageTruth.venues));

export default function sitemap() {
  const staticRoutes = ROUTES.map((p) => ({
    url: p ? BASE + "/" + p : BASE + "/",
    changeFrequency: "weekly",
    priority: p ? 0.82 : 1,
  }));
  const wineryRoutes = venues
    .filter((v) => v.category === "winery")
    .map((v) => ({
      url: BASE + "/winery/" + v.id,
      changeFrequency: "weekly",
      priority: 0.78,
    }));
  const venueRoutes = venues
    .filter((v) => DETAIL_IDS.has(v.id))
    .map((v) => ({
      url: BASE + "/venue/" + v.id,
      lastModified: new Date(venuePageTruth.venues[v.id].lastModified + "T00:00:00.000Z"),
      changeFrequency: "weekly",
      priority: 0.78,
    }));
  const eventRoutes = wineEventData.events.map((event) => ({
    url: BASE + "/events/" + event.id,
    changeFrequency: "weekly",
    priority: 0.8,
  }));
  return [...staticRoutes, ...wineryRoutes, ...venueRoutes, ...eventRoutes];
}

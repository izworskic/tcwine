import Link from "next/link";
import venues from "@/data/venues.json";
import VenueHours from "@/components/VenueHours";
import PlannerMount from "@/components/PlannerMount";
import RegionalPhoto from "@/components/RegionalPhoto";
import AuthorNote from "@/components/AuthorNote";

const LEE_SPAN = "Leelanau Peninsula is the larger region to the northwest, the little finger of the mitten, bounded by Lake Michigan on one side and the bay on the other. It was recognized as Michigan's second wine appellation in 1982 and its rooms are spread out among villages like Suttons Bay, Lake Leelanau, Leland, Omena, and Northport.";
const allStops = venues.filter((v) => v.area === "leelanau");
const list = allStops.filter((v) => v.category === "winery");
const extras = allStops.filter((v) => v.category !== "winery");
const N = list.length;
const OFFICIAL = allStops.filter((v) => v.officialTrail?.name === "Leelanau Peninsula Wine Trail").length;
const OFFICIAL_WINERIES = list.filter((v) => v.officialTrail?.name === "Leelanau Peninsula Wine Trail").length;
const TOWN_ORDER = ["Suttons Bay", "Lake Leelanau", "Leland", "Omena", "Northport", "Cedar", "Glen Arbor", "Empire", "Maple City"];
const rank = (t) => { const i = TOWN_ORDER.indexOf(t); return i < 0 ? 99 : i; };
const towns = Array.from(new Set(list.map((v) => v.town))).sort((a, b) => rank(a) - rank(b));
const sparkling = list.filter((v) => (v.specialties || []).join(" ").toLowerCase().includes("sparkling"));

export const metadata = {
  title: "Leelanau Peninsula Wineries: Map, Wine Trail & Hours",
  description:
    "Interactive Leelanau Peninsula winery map with " + N + " wineries grouped by town, real-road route planning, tasting-room hours, and sparkling-wine picks.",
  alternates: { canonical: "/leelanau-peninsula-wine-trail" },
};

const CRUMBS = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://tcwine.chrisizworski.com" },
    { "@type": "ListItem", position: 2, name: "Leelanau Peninsula wine trail", item: "https://tcwine.chrisizworski.com/leelanau-peninsula-wine-trail" },
  ],
};

export default function Page() {
  return (
    <main className="tc-page">
      <h1>Leelanau Peninsula Winery Map: {N} Wineries</h1>
      <section className="wine-trip-guide-ref">
        <h2>A weekend lived, not just mapped</h2>
        <p>For one October weekend my wife and I used Lake Leelanau as our base, protected a Good Harbor sunset and chose MAWBY, Laurentide and Amoritas for very different reasons. <Link href="/leelanau-wine-weekend">Read the firsthand trip and the decisions that made it work →</Link></p>
      </section>
      <p className="search-lede">
        Map {N} Leelanau Peninsula wineries by town, including {OFFICIAL_WINERIES} wineries that are current official Leelanau Peninsula Wine Trail members, then build a route that fits the wine day instead of treating the peninsula as one long list.
      </p>
      <p>Visiting between November and April? Many Leelanau tasting rooms close two or three days a week in winter. <a href="/wineries-open-today">See which wineries are open today and this weekend</a>, from hours checked on each winery&apos;s own site.</p>
      <section className="wine-search-arrival" aria-label="Leelanau winery map quick answers">
        <h2>Where should you start the Leelanau Peninsula wine trail?</h2>
        <p><strong>Start in Suttons Bay</strong> for a compact wine day and sparkling wine at <Link href="/winery/mawby">MAWBY</Link>. <strong>Start around Lake Leelanau</strong> if you are staying near the village or want to visit a nearby cluster of tasting rooms. We chose it as our base for a recent two-night October trip.</p>
        <p>Northport, Glen Arbor, and the Suttons Bay–Lake Leelanau villages are different day trips. Choose one cluster, not the entire peninsula. Confirm current hours, driving and reservations before committing to a route.</p>
        <p><strong>Need a real lunch?</strong> The food tags below are historic directory notes, not independently verified kitchen windows. Our <Link href="/traverse-city-wineries-with-food">food-and-wine service audit</Link> currently supports an interactive lunch planner for <strong>Old Mission only</strong>; we do not pretend that it verifies Leelanau meals yet.</p>
        <nav className="wine-search-actions" aria-label="Leelanau wine planning paths">
          <Link href="/suttons-bay-tasting-rooms">Suttons Bay tasting rooms</Link>
          <Link href="/wine/sparkling">Leelanau sparkling-wine wineries</Link>
          <Link href="/wine/riesling">Riesling wineries</Link>
          <Link href="/leelanau-wine-weekend">Our actual Lake Leelanau weekend</Link>
        </nav>
      </section>
      <PlannerMount
        embedded
        preset={{ area: "leelanau", beverages: ["wine"], origin: "Suttons Bay", analyticsContext: "leelanau_map" }}
        title="Leelanau Peninsula winery map"
        description={"Showing " + N + " wineries first across Suttons Bay, Lake Leelanau, Leland, Omena, Northport, and the western peninsula."}
      />
      <div className="quick-answer" aria-label="Leelanau winery inventory">
        <div><strong>{N} mapped wineries</strong><span>Full wine-first planning inventory</span></div>
        <div><strong>{OFFICIAL} official members</strong><span>Current Leelanau Peninsula Wine Trail membership</span></div>
        <div><strong>{N - OFFICIAL_WINERIES} additional wineries</strong><span>Active wineries outside the current official member list</span></div>
      </div>
      <RegionalPhoto kind="leelanau" />
      <p>{LEE_SPAN}</p>
      {towns.map((t) => {
        const tl = list.filter((v) => v.town === t);
        return (
          <section key={t}>
            <h2>{t + " (" + tl.length + ")"}</h2>
            <ul>
              {tl.map((v) => (
                <li key={v.id}>
                  <strong><Link href={`/winery/${v.id}`}>{v.name}</Link></strong>
                  {v.officialTrail ? <span className="inline-trail-badge">Official trail member</span> : null}
                  {v.note ? ": " + v.note : ""}
                  {v.food ? " Directory food note (confirm service): " + v.food + "." : ""}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      {sparkling.length ? <p>{"For sparkling wine, start with " + sparkling.map((v) => v.name).join(", ") + "."}</p> : null}
      {extras.length ? (
        <>
          <h2>Other tasting stops on Leelanau</h2>
          <p>
            Cider, beer, and spirits remain available as optional planner layers: {extras.map((v) => v.name + " (" + v.category + ")").join(", ")}.
          </p>
        </>
      ) : null}
      <p>
        {"Staying near the village? The "}
        <Link href="/suttons-bay-tasting-rooms">Suttons Bay tasting rooms</Link>
        {" guide covers real distances and the walkable rooms. You can also "}
        <Link href="/compare-wineries">compare wineries side by side</Link>
        {" or use the "}<Link href="/fall-color-wine-tour">fall color wine tour</Link>
        {" covers the M-22 shore drive at peak."}
      </p>
      <VenueHours title="Leelanau Peninsula winery hours" areas={["leelanau"]} categories={["winery"]} />
      <AuthorNote context="Leelanau Peninsula wine country" />
      <nav className="morelinks">{"More guides: "}<Link href="/">Planner home</Link>{" \u00b7 "}<Link href="/venues">All tasting room hours</Link>{" \u00b7 "}<Link href="/suttons-bay-tasting-rooms">Suttons Bay rooms</Link>{" \u00b7 "}<Link href="/old-mission-peninsula-wineries">Old Mission wineries</Link>{" \u00b7 "}<Link href="/one-day-itineraries">One-day itineraries</Link></nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(CRUMBS) }} />
    </main>
  );
}

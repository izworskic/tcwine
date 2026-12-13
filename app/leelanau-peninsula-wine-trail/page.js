import Link from "next/link";
import venues from "@/data/venues.json";
import venuePageTruth from "@/data/venue-page-truth.json";
import VenueHours from "@/components/VenueHours";
import PlannerMount from "@/components/PlannerMount";
import AuthorNote from "@/components/AuthorNote";
import { CLUSTERS, clusterInventory } from "@/lib/leelanau-clusters.mjs";
import { PHOTOS, photoThumb } from "@/lib/regional-photos";

const LEE_SPAN = "Leelanau Peninsula is the larger region to the northwest, the little finger of the mitten, bounded by Lake Michigan on one side and the bay on the other. It was recognized as Michigan's second wine appellation in 1982 and its rooms are spread out among villages like Suttons Bay, Lake Leelanau, Leland, Omena, and Northport.";
const allStops = venues.filter((v) => v.area === "leelanau");
const list = allStops.filter((v) => v.category === "winery");
const extras = allStops.filter((v) => v.category !== "winery");
const N = list.length;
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
    <main className="tc-page leelanau-page">
      <header className="lee-masthead">
        <div className="lee-masthead-copy">
          <p className="lee-eyebrow">Northern Michigan · Wine country</p>
          <h1>Leelanau Peninsula Winery Map: {N} Wineries</h1>
          <p className="leelanau-intro">Vineyard hills, orchard cider, harbor towns and the Lake Michigan shore. Choose a part of the peninsula, then build a day that fits.</p>
          <p className="leelanau-map-guide"><strong>{allStops.length} tasting locations</strong> · Five village areas · Road routes and posted hours</p>
        </div>
        <figure className="lee-masthead-photo">
          <img src={photoThumb(PHOTOS.leelanau,640)} alt={PHOTOS.leelanau.alt} width="640" height="300" decoding="async" />
          <figcaption><a href={PHOTOS.leelanau.source}>Photo: {PHOTOS.leelanau.credit}</a> · <a href={PHOTOS.leelanau.licenseUrl}>{PHOTOS.leelanau.license}</a></figcaption>
        </figure>
      </header>
      <PlannerMount
        embedded
        preset={{ area: "leelanau", beverages: ["wine"], origin: "Suttons Bay", analyticsContext: "leelanau_map" }}
        title="Build your Leelanau day"
        description="Start with wine, or add cider, beer and spirits using the tasting filters. Select stops and build a route around posted hours."
      />
      <div className="leelanau-editorial">
        <div className="leelanau-inventory" aria-label="Leelanau winery inventory">
          <span><strong>{N}</strong> mapped wineries</span>
          <span><strong>{OFFICIAL_WINERIES}</strong> official trail wineries</span>
          <span><strong>{N - OFFICIAL_WINERIES}</strong> other mapped wineries</span>
          <span><strong>{extras.length}</strong> additional tasting locations</span>
        </div>
        <p>Visiting between November and April? <a href="/wineries-open-today">See which wineries are open today and this weekend</a>. Confirm seasonal changes with the tasting room.</p>
      <section className="wine-search-arrival" aria-label="Leelanau winery map quick answers">
        <h2>Where should you start the Leelanau Peninsula wine trail?</h2>
        <p><strong>Start in Suttons Bay</strong> for a compact wine day and sparkling wine at <Link href="/winery/mawby">MAWBY</Link>. <strong>Start around Lake Leelanau</strong> if you are staying near the village or want to visit a nearby cluster of tasting rooms. We chose it as our base for a recent two-night October trip.</p>
        <p>Northport, Glen Arbor, and the Suttons Bay–Lake Leelanau villages are different day trips. Choose one cluster, not the entire peninsula. Confirm current hours, driving and reservations before committing to a route.</p>
        <p><strong>Need a real lunch?</strong> The food tags below are historic directory notes, not independently verified kitchen windows. Our <Link href="/traverse-city-wineries-with-food">food-and-wine service audit</Link> currently supports an interactive lunch planner for <strong>Old Mission only</strong>; we do not pretend that it verifies Leelanau meals yet.</p>
        <div className="leelanau-meals">
          <h3>Plan a real meal along the way</h3>
          <p><strong>Suttons Bay:</strong> <a href="https://hoplotbrewing.com/menu/">Hop Lot's food menu</a> and <a href="https://hoplotbrewing.com/visit/">kitchen and taproom hours</a>. The operator lists a Wednesday closure.</p>
          <p><strong>Southern Leelanau:</strong> <a href="https://www.farmclubtc.com/restaurant-2">Farm Club's restaurant</a> publishes separate restaurant and market hours; table seating is first come, first served.</p>
          <p><strong>Downtown Suttons Bay:</strong> <a href="https://gilchristfarmwinery.com/menu">Gilchrist Farm's seasonal menu</a>. Confirm kitchen service directly before building a day around lunch.</p>
          <p className="leelanau-meal-note">Operator pages checked December 7, 2026. These are meal leads, not scheduled kitchen availability or confirmed seating.</p>
        </div>
        <nav className="wine-search-actions" aria-label="Leelanau wine planning paths">
          <Link href="/suttons-bay-tasting-rooms">Suttons Bay tasting rooms</Link>
          <Link href="/wine/sparkling">Leelanau sparkling-wine wineries</Link>
          <Link href="/wine/riesling">Riesling wineries</Link>
          <Link href="/leelanau-wine-weekend">Our actual Lake Leelanau weekend</Link>
        </nav>
      </section>
      <section className="wine-trip-guide-ref">
        <h2>A weekend lived, not just mapped</h2>
        <p>For one October weekend my wife and I used Lake Leelanau as our base, protected a Good Harbor sunset and chose MAWBY, Laurentide and Amoritas for very different reasons. <Link href="/leelanau-wine-weekend">Read the firsthand trip and the decisions that made it work →</Link></p>
      </section>
      <section className="lee-area-guide" aria-labelledby="lee-areas-title">
        <p className="lee-eyebrow">Know the peninsula</p>
        <h2 id="lee-areas-title">Five places to build your day around</h2>
        <p>These are overlapping planning areas, not official wine-trail loops. Counts include mapped tasting locations, not a promise that they are open on your date.</p>
        {CLUSTERS.map(c=>{const count=clusterInventory(venues,c.id);return <article key={c.id} className="lee-area-row">
          <div><h3>{c.name}</h3><p>{c.theme}</p></div>
          <div><p>{c.tradeoff}</p><small>{count.total} mapped tasting locations · {count.wine} wine · {count.cider} cider · {count.beer} beer</small></div>
        </article>;})}
        <p><a href="#leeClusters">Explore these areas on the map</a></p>
      </section>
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
                  {v.officialTrail?.name === "Leelanau Peninsula Wine Trail" ? <span className="inline-trail-badge">Official trail member</span> : null}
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
            Add cider, beer or spirits using the tasting filters above. Some wineries also pour cider or spirits, so the beverage layers overlap.
          </p>
          <ul>{extras.map((v) => <li key={v.id}><strong>{Object.hasOwn(venuePageTruth.venues, v.id) ? <Link href={`/venue/${v.id}`}>{v.name}</Link> : v.name}</strong> · {v.town} · {v.beverages.join(", ")}</li>)}</ul>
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
      <VenueHours title="Leelanau Peninsula tasting-room hours" areas={["leelanau"]} categories={["winery","brewery","cidery","distillery"]} />
      <AuthorNote context="Leelanau Peninsula wine country" />
      <nav className="morelinks">{"More guides: "}<Link href="/">Planner home</Link>{" \u00b7 "}<Link href="/venues">All tasting room hours</Link>{" \u00b7 "}<Link href="/suttons-bay-tasting-rooms">Suttons Bay rooms</Link>{" \u00b7 "}<Link href="/old-mission-peninsula-wineries">Old Mission wineries</Link>{" \u00b7 "}<Link href="/one-day-itineraries">One-day itineraries</Link></nav>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(CRUMBS) }} />
    </main>
  );
}

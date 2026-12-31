import { pageCredit } from "@/lib/page-credit.mjs";
import Link from "next/link";
import venues from "@/data/venues.json";
import PlannerMount from "@/components/PlannerMount";
import RegionalPhoto from "@/components/RegionalPhoto";
import AuthorNote from "@/components/AuthorNote";
import { hasVisitorView, viewpointNotes } from "@/lib/wine-guide-answers.mjs";

const wineries = venues
  .filter(hasVisitorView)
  .sort((a, b) => (b.rating || 0) - (a.rating || 0) || a.name.localeCompare(b.name));

const selected = ["brys-estate", "chateau-chantal"];
const BASE = "https://tcwine.chrisizworski.com";

export const metadata = pageCredit({
  title: "Traverse City Wineries With Views: Bay & Vineyard Map",
  description:
    "See vineyards from indoors at Blustone on Leelanau, or look across the vines to Grand Traverse Bay at Brys Estate and Chateau Chantal. Map a two-stop trip.",
  alternates: { canonical: "/best-traverse-city-wineries-with-views" },
});

const GRAPH = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Traverse City wineries with notable views",
  numberOfItems: wineries.length,
  itemListElement: wineries.map((v, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: v.name,
    url: BASE + "/winery/" + v.id,
  })),
};

export default function Page() {
  return (
    <main className="tc-page">
      <h1>Best Traverse City Wineries With Views</h1>
      <p className="search-lede">
        For vineyard views from indoors, head to <Link href="/winery/blustone">Blustone Vineyards</Link> on Leelanau. Nearby <Link href="/winery/chateau-fontaine">Chateau Fontaine</Link> overlooks its original vineyard. For vines with Grand Traverse Bay beyond them, pair <Link href="/winery/brys-estate">Brys Estate</Link> and <Link href="/winery/chateau-chantal">Chateau Chantal</Link> on Old Mission.
      </p>
      <section className="wine-search-arrival" aria-label="Wine view quick answer">
        <h2>Which wineries have vineyard views near Traverse City?</h2>
        <p><strong>On a rainy day</strong>, choose <a href="https://www.blustonevineyards.com/visit-us/">Blustone</a> for its floor-to-ceiling windows. For a second stop, <a href="https://www.chateaufontaine.com/visit-us">Chateau Fontaine</a> has wine by the glass and charcuterie. <a href="/leelanau-peninsula-wine-trail#stop=blustone">Plan a Leelanau day around Blustone</a>.</p>
        <p><strong>On a clear day</strong>, check whether <a href="https://brysestate.com/upperdeck/">Brys Estate’s upper deck</a> is open. It’s seasonal and weather dependent. At <a href="https://www.chateauchantal.com/visit-us/">Chateau Chantal</a>, ask for the East Terrace. Confirm seating before making the drive for a particular view.</p>
        <nav className="wine-search-actions" aria-label="Scenic winery companion guides">
          <Link href="/traverse-city-wineries-with-food">Wine and a real meal</Link>
          <Link href="/leelanau-wine-weekend">Our real October beach-and-wine weekend</Link>
          <Link href="/one-day-itineraries">See manageable winery loops</Link>
        </nav>
      </section>
      <PlannerMount
        embedded
        preset={{ beverages: ["wine"], selected, origin: "Traverse City", analyticsContext: "wineries_views" }}
        title="Map two vineyard and bay views on Old Mission"
        description="Brys Estate and Chateau Chantal are selected. Choose a date to check the drive and posted hours. Outdoor seating depends on the winery."
      />
      <RegionalPhoto kind="oldMission" compact />
      <h2>{wineries.length} wineries with vineyard, bay or sunset views</h2>
      <ol>
        {wineries.map((v) => (
          <li key={v.id}>
            <strong><Link href={"/winery/"+v.id}>{v.name}</Link></strong> ({v.town}). {viewpointNotes[v.id] || v.note}
          </li>
        ))}
      </ol>
      <p>
        Looking for more stops? Compare the <Link href="/old-mission-peninsula-wineries">Old Mission winery map</Link> and the <Link href="/leelanau-peninsula-wine-trail">Leelanau winery map</Link>. On Leelanau, <Link href="/winery/rove-estate">Rove Estate</Link> and <Link href="/winery/brengman-family-wines">Brengman Family Wines</Link> are on the Grand Traverse Bay loop. Check with each tasting room about the view from your table.
      </p>
      <AuthorNote context="Traverse City winery-view planning" />
      <nav className="morelinks">
        More guides: <Link href="/">Winery map</Link>{" · "}
        <Link href="/traverse-city-wineries-with-food">Wineries with food</Link>{" · "}
        <Link href="/fall-color-wine-tour">Fall color wine tour</Link>
      </nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(GRAPH) }} />
    </main>
  );
}

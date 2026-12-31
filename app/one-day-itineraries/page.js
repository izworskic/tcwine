import { pageCredit } from "@/lib/page-credit.mjs";
import Link from "next/link";
import venues from "@/data/venues.json";

const usable = venues.filter((v) => !v.needsHours);
const byRating = (a, b) => (b.rating || 0) - (a.rating || 0);

const ompLoop = usable.filter((v) => v.area === "old-mission" && v.category === "winery").sort(byRating).slice(0, 3).sort((a, b) => a.lat - b.lat);
const harborLoop = [];
for (const t of ["Suttons Bay", "Lake Leelanau"]) {
  const picks = usable.filter((v) => v.area === "leelanau" && v.town === t).sort(byRating);
  harborLoop.push(...picks.slice(0, t === "Suttons Bay" ? 2 : 1));
}
const cityLoop = usable.filter((v) => v.area === "traverse-city" && ["brewery", "distillery"].includes(v.category)).sort(byRating).slice(0, 4);
const viewLoop = usable.filter((v) => /bay|view|overlook/i.test(v.note || "")).sort(byRating).slice(0, 3);

const LOOPS = [
  { name: "Old Mission classic", intro: "Three wineries in tasting order up Center Road, south to north, ending near Mission Point Lighthouse.", stops: ompLoop },
  { name: "Suttons Bay and Lake Leelanau", intro: "A tighter Leelanau day: two wine stops around Suttons Bay and one near Lake Leelanau, without racing north to Northport.", stops: harborLoop },
  { name: "Traverse City on foot", intro: "The in-town day: breweries and distilleries close enough that the car can stay parked.", stops: cityLoop },
  { name: "Bay views", intro: "Rooms whose own notes earn the view: bay water or an overlook from the tasting room.", stops: viewLoop },
];

export const metadata = pageCredit({
  title: "Traverse City Wine Tour Itinerary: 4 One-Day Routes",
  description:
    "Four ready-made tasting loops with real venues and honest pacing: Old Mission in order, Leelanau by harbor town, the in-town day, and the bay-view rooms.",
  alternates: { canonical: "/one-day-itineraries" },
});

const CRUMBS = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: "https://tcwine.chrisizworski.com" },
    { "@type": "ListItem", position: 2, name: "One-day itineraries", item: "https://tcwine.chrisizworski.com/one-day-itineraries" },
  ],
};

export default function Page() {
  return (
    <main className="tc-page">
      <h1>Traverse City Wine Tour Itineraries: Four One-Day Routes</h1>
      <section className="wine-trip-guide-ref">
        <h2>A real weekend beats an overfilled checklist</h2>
        <p>Want to see what the pacing looks like when two people actually go? Our <Link href="/leelanau-wine-weekend">early-October Leelanau weekend</Link> made room for a Good Harbor sunset, local food, MAWBY, an old favorite at Laurentide and a first visit to Amoritas. It was a two-night trip, not a promise to squeeze those places into a single day.</p>
      </section>
      <p>{"Four ready-made loops built from the same verified data the planner uses. Each stop lists its suggested tasting time; drives add to that, and the planner times the full day against each room\u2019s real hours when you load your own picks."}</p>
      <section className="wine-v5" aria-label="Wine tour pacing advice">
        <p className="wine-v5-kicker">Why these days are paced this way</p>
        <h2>Three worthwhile wineries beat a five-stop sprint.</h2>
        <p>We visit Northern Michigan wine country because we enjoy the wine and the place. We would rather leave time for a real lunch, a longer conversation at one winery, and a bay view than pretend five tastings and several drives make a relaxing afternoon.</p>
        <p>These are <strong>illustrative starting orders, not booked schedules</strong>. Confirm operating hours and reservations for your actual date, use a designated driver or tour transport, and open the live planner to check whether each route still fits.</p>
      </section>
      {LOOPS.map((L) => {
        const mins = L.stops.reduce((s, v) => s + (v.dwellMinutes || 60), 0);
        const hrs = Math.round(mins / 6) / 10;
        return (
          <section key={L.name}>
            <h2>{L.name}</h2>
            <p>{L.intro}</p>
            <ol>
              {L.stops.map((v) => (
                <li key={v.id}>
                  <strong><Link href={"/winery/"+v.id}>{v.name}</Link></strong>
                  {" (" + v.town + "): about " + (v.dwellMinutes || 60) + " minutes."}
                  {v.note ? " " + v.note.split(". ")[0] + "." : ""}
                </li>
              ))}
            </ol>
            <p>{"About " + hrs + " hours of tasting time before drives."}</p>
          </section>
        );
      })}
      <p>
        {"Chasing peak leaves? The "}
        <Link href="/fall-color-wine-tour">fall color wine tour</Link>
        {" pairs these loops with the three drives at their best."}
      </p>
      <nav className="morelinks">{"More guides: "}<Link href="/">Planner home</Link>{" \u00b7 "}<Link href="/venues">All tasting room hours</Link>{" \u00b7 "}<Link href="/old-mission-peninsula-wineries">Old Mission wineries</Link>{" \u00b7 "}<Link href="/leelanau-peninsula-wine-trail">Leelanau wine trail</Link>{" \u00b7 "}<Link href="/fall-color-wine-tour">Fall color tour</Link></nav>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(CRUMBS) }} />
    </main>
  );
}

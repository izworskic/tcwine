import { pageCredit } from "@/lib/page-credit.mjs";
import Link from "next/link";
import WineCountryNow from "@/components/WineCountryNow";
import RegionalPhoto from "@/components/RegionalPhoto";
import AuthorNote from "@/components/AuthorNote";
import { formatEventDate, wineEvents, WINE_EVENTS_UPDATED } from "@/lib/wine-events";

const BASE="https://tcwine.chrisizworski.com";

export const metadata=pageCredit({
  title:"Traverse City Wine Events 2026: Leelanau & Old Mission Wine Country Now",
  description:"Check the Traverse City wine calendar, look up past Leelanau and Old Mission event dates and find the organizer before planning a tasting trip.",
  alternates:{canonical:"/wine-country-now"},
  openGraph:{
    title:"Traverse City Wine Country Now",
    description:"Verified current and upcoming wine events plus wine-first route planning for Leelanau and Old Mission.",
    url:BASE+"/wine-country-now",
    type:"website"
  }
});

export default function Page(){
  const graph={
    "@context":"https://schema.org",
    "@type":"ItemList",
    name:"Traverse City wine-country events",
    numberOfItems:wineEvents.length,
    itemListElement:wineEvents.map((e,index)=>({
      "@type":"ListItem",
      position:index+1,
      name:e.title,
      url:BASE+"/events/"+e.id
    }))
  };

  return (
    <main className="tc-page">
      <h1>Traverse City Wine Country Now: 2026 Events & What to Plan Around</h1>
      <p className="search-lede">
        A current wine-scene board for Leelanau, Old Mission, and Traverse City. Events are included only when a named trail,
        winery, or destination calendar has published dates. Source check: {WINE_EVENTS_UPDATED}.
      </p>
      <RegionalPhoto kind="leelanau" compact />
      <WineCountryNow />

      <section aria-labelledby="event-directory">
        <h2 id="event-directory">Published dates and past events</h2>
        <p>Looking for a tasting you went to last fall? Each entry leads to the original dates and the organizer’s website. Check the latest calendar before planning a return trip.</p>
        <ul>
          {wineEvents.map(event=>(
            <li key={event.id} style={{marginBottom:"0.9rem"}}>
              <Link href={"/events/"+event.id}>{event.title}</Link>
              <br />
              <span>{formatEventDate(event)}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="intent-pills">
        <Link href="/wine/reds">Plan around red wine</Link>
        <Link href="/wine/serious-wine">Wine-first producers</Link>
        <Link href="/my-wine-journal">My Wine Journal</Link>
        <Link href="/">Full planner</Link>
      </div>
      <AuthorNote context="Traverse City wine events and current wine-country planning" />
      <script type="application/ld+json" dangerouslySetInnerHTML={{__html:JSON.stringify(graph)}} />
    </main>
  );
}

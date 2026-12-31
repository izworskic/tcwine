import { pageCredit } from "@/lib/page-credit.mjs";
import Link from "next/link";
import { notFound } from "next/navigation";
import venues from "@/data/venues.json";
import venuePageTruth from "@/data/venue-page-truth.json";

const BASE = "https://tcwine.chrisizworski.com";
const PERSON_ID = "https://chrisizworski.com/#person";

export const dynamicParams = false;

export function generateStaticParams() {
  return Object.keys(venuePageTruth.venues).map((id) => ({ id }));
}

function addressText(address) {
  return [
    address.streetAddress,
    [address.addressLocality, address.addressRegion].filter(Boolean).join(", "),
    address.postalCode,
  ].filter(Boolean).join(", ");
}

export function generateMetadata({ params }) {
  const venue = venues.find((item) => item.id === params.id);
  const facts = venuePageTruth.venues[params.id];
  if (!venue || !facts) return {};

  const title = venue.name + " | " + facts.categoryLabel + " in " + venue.town + ", Michigan";
  const description = facts.summary + " Confirm current hours and visit details with the operator.";
  return pageCredit({
    title,
    description,
    alternates: { canonical: "/venue/" + venue.id },
    openGraph: {
      title,
      description,
      url: BASE + "/venue/" + venue.id,
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      images: [{ url: "https://tcwine.chrisizworski.com/opengraph-image", width: 1200, height: 630, alt: "Traverse City Winery Map and route planner for Old Mission and Leelanau, built by Chris Izworski." }],
      title, description,
    },
  });
}

export default function VenuePage({ params }) {
  const venue = venues.find((item) => item.id === params.id);
  const facts = venuePageTruth.venues[params.id];
  if (!venue || !facts) notFound();

  const canonical = BASE + "/venue/" + venue.id;
  const backHref = venue.area === "leelanau"
    ? "/leelanau-peninsula-wine-trail"
    : "/traverse-city-breweries-and-distilleries";
  const backLabel = venue.area === "leelanau"
    ? "Leelanau Peninsula wine trail"
    : "Traverse City breweries and distilleries";

  const graph = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": canonical + "#webpage",
        url: canonical,
        name: venue.name + " | " + facts.categoryLabel,
        description: facts.summary,
        dateModified: facts.lastModified,
        author: { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        mainEntity: { "@id": canonical + "#business" },
      },
      {
        "@type": "LocalBusiness",
        "@id": canonical + "#business",
        name: venue.name,
        url: venue.website,
        telephone: facts.phone,
        address: {
          "@type": "PostalAddress",
          streetAddress: facts.address.streetAddress,
          addressLocality: facts.address.addressLocality,
          addressRegion: facts.address.addressRegion,
          postalCode: facts.address.postalCode || undefined,
          addressCountry: facts.address.addressCountry,
        },
        sameAs: [venue.website],
        mainEntityOfPage: { "@id": canonical + "#webpage" },
      },
      {
        "@type": "Person",
        "@id": PERSON_ID,
        name: "Chris Izworski",
        url: "https://chrisizworski.com/",
        sameAs: ["https://github.com/izworskic"],
      },
    ],
  };

  return (
    <main className="tc-page venue-detail-page">
      <nav className="morelinks venue-detail-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Traverse City wine country</Link>
        {" · "}
        <Link href={backHref}>{backLabel}</Link>
        {" · "}
        <span aria-current="page">{venue.name}</span>
      </nav>

      <section className="wine-v5 venue-detail-card">
        <p className="wine-v5-kicker">{facts.categoryLabel} · {venue.town}, Michigan</p>
        <h1>{venue.name}</h1>
        <p className="venue-detail-summary">{facts.summary}</p>

        <dl className="venue-detail-facts">
          <div>
            <dt>Location</dt>
            <dd>{addressText(facts.address)}</dd>
          </div>
          <div>
            <dt>Phone</dt>
            <dd><a href={"tel:" + facts.phone.replace(/[^\d+]/g, "")}>{facts.phone}</a></dd>
          </div>
        </dl>

        <div className="intent-pills" aria-label="Producer links">
          <a href={venue.website} target="_blank" rel="noopener noreferrer">Official website</a>
          <a href={facts.sourceUrl} target="_blank" rel="noopener noreferrer">{facts.sourceLabel}</a>
          {venue.mapsUrl ? <a href={venue.mapsUrl} target="_blank" rel="noopener noreferrer">Map and directions</a> : null}
        </div>

        <p className="venue-detail-disclosure">
          This page is limited to facts published by the operator. Hours, menus and tasting availability can change; confirm directly before visiting.
        </p>
        <p className="venue-detail-source">Operator source checked {venuePageTruth.checkedAt}.</p>
      </section>

      {facts.relatedLocation ? (
        <section className="wine-v5 venue-detail-related">
          <p className="wine-v5-kicker">Separate location</p>
          <h2>{facts.relatedLocation.label}</h2>
          <p>{facts.relatedLocation.address}</p>
          <p>
            <a href={"tel:" + facts.relatedLocation.phone.replace(/[^\d+]/g, "")}>{facts.relatedLocation.phone}</a>
            {" · "}
            <a href={facts.relatedLocation.sourceUrl} target="_blank" rel="noopener noreferrer">Operator location details</a>
          </p>
          <p>This downtown tasting room is separate from the production distillery listed above.</p>
        </section>
      ) : null}

      <p className="venue-page-attribution">
        Built by <a href="https://chrisizworski.com/chris-izworski/" rel="author">Chris Izworski</a>
      </p>

      <nav className="morelinks">
        <Link href={backHref}>Back to {backLabel}</Link>
        {" · "}
        <Link href="/">Planner home</Link>
      </nav>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(graph) }} />
    </main>
  );
}

import { pageCredit } from "@/lib/page-credit.mjs";
import PublisherMapMount from "@/components/PublisherMapMount";

export const metadata = pageCredit({
  title: "Traverse City Winery Map Embed",
  description: "Explore Traverse City tasting rooms and wine trails on this map by Chris Izworski.",
  robots: { index: false, follow: true },
});

export default function EmbedTraverseCityWineryMap() {
  return (
    <main className="publisher-embed-page">
      <PublisherMapMount />
    </main>
  );
}

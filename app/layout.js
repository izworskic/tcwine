import venues from "@/data/venues.json";
import Script from "next/script";
import "./globals.css";
import "./wine-v5.css";
import "./wine-network-footer.css";
import "./atlas.css";
import WineNetworkFooter from "@/components/WineNetworkFooter";
import WineAnalytics from "@/components/WineAnalytics";

const GA_MEASUREMENT_ID = "G-Y5D2V2W7HN";
const ADSENSE_PUBLISHER_ID = "ca-pub-8222782620788075";
const WINERY_COUNT = venues.filter((venue) => venue.category === "winery").length;

export const metadata = {
  metadataBase: new URL("https://tcwine.chrisizworski.com"),
  title: `Traverse City Winery Map & Wine Tour Planner | ${WINERY_COUNT} Wineries`,
  description:
    `Interactive Traverse City winery map with ${WINERY_COUNT} wineries across Old Mission, Leelanau, and Traverse City. Pick stops, route real roads, and check the day against tasting-room hours.`,
  twitter: {
    card: "summary_large_image",
    images: [{ url: "https://tcwine.chrisizworski.com/opengraph-image", width: 1200, height: 630, alt: "Traverse City Winery Map and route planner for Old Mission and Leelanau, built by Chris Izworski." }],
  },
  authors: [{ name: "Chris Izworski", url: "https://chrisizworski.com/chris-izworski/" }],
  creator: "Chris Izworski",
  publisher: "Chris Izworski",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="google-adsense-account" content={ADSENSE_PUBLISHER_ID} />
        <link rel="preconnect" href="https://upload.wikimedia.org" />
        <link rel="author" href="https://chrisizworski.com/chris-izworski/" />
      </head>
      <body>
        <Script
          src={`https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`}
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="beforeInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
            window.gtag('js', new Date());
            window.gtag('config', '${GA_MEASUREMENT_ID}');
          `}
        </Script>
        <Script id="wine-analytics-queue" strategy="beforeInteractive">
          {`window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};`}
        </Script>
        <Script src="/_vercel/insights/script.js" strategy="afterInteractive" />
        <WineAnalytics />
        {children}
        <WineNetworkFooter />
      <script defer src="https://chrisizworski.com/assets/network-ads-v1.js"></script>
      </body>
    </html>
  );
}

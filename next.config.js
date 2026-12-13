/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    return [
      {
        source: "/winery/tandem-ciders",
        destination: "/venue/tandem-ciders",
        statusCode: 301,
      },
      {
        source: "/winery/grand-traverse-distillery",
        destination: "/venue/grand-traverse-distillery",
        statusCode: 301,
      },
      {
        source: "/winery/nocturnal-bloom",
        destination: "/venue/nocturnal-bloom",
        statusCode: 301,
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/embed/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors *" },
          { key: "X-Robots-Tag", value: "noindex, follow" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/for-publishers",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, follow" },
        ],
      },
    ];
  },
};
module.exports = nextConfig;

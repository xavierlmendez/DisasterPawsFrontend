import type { NextConfig } from "next";

/**
 * The two return-link pages. Their address holds the key to a report, so browsers are asked not
 * to pass it on in the Referer header, search engines are asked not to index the pages, and the
 * dev server does not write the address to its log.
 */
const returnLinkPages = ["/report/lost/:token", "/report/found/:token"];
const returnLinkPath = /^\/report\/(lost|found)\/[^/?#]+/;

const nextConfig: NextConfig = {
  output: "standalone",
  async headers() {
    return returnLinkPages.map((source) => ({
      source,
      headers: [
        { key: "Referrer-Policy", value: "no-referrer" },
        { key: "X-Robots-Tag", value: "noindex, nofollow" },
      ],
    }));
  },
  logging: {
    incomingRequests: { ignore: [returnLinkPath] },
  },
};

export default nextConfig;

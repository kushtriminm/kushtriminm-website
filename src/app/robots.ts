import type { MetadataRoute } from "next";

// The agent panel is not listed here on purpose (a robots.txt is public, so it would show the address).
// The panel and the member card are kept out of search engines by a noindex header (next.config.ts).
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/klubi/card"],
    },
    sitemap: "https://kushtriminm.com/sitemap.xml",
  };
}

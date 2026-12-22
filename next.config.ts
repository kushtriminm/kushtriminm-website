import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

// What the pages are allowed to load. Everything else is blocked by the browser.
// Allowed on purpose: Meta Pixel (facebook), Google Maps embed (Location section),
// Supabase (database + uploaded photos), the Unsplash photos used on a few pages and the hotel photos of ETC Travel (Egypt page) and the GetYourGuide widget (Activities page).
// If something stops working after a change, look for its address here.
const csp = [
  "default-src 'self'",
  // Next.js and the Meta Pixel start with small inline scripts.
  `script-src 'self' 'unsafe-inline' https://connect.facebook.net https://widget.getyourguide.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://*.supabase.co https://images.unsplash.com https://etc.mk https://www.facebook.com https://*.getyourguide.com",
  "font-src 'self' data:",
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://www.facebook.com https://connect.facebook.net https://*.getyourguide.com${isDev ? " ws://localhost:* http://localhost:*" : ""}`,
  // Google Maps may send the visitor through other Google addresses (for example the cookie consent page).
  "frame-src https:",
  "media-src 'self' https://*.supabase.co",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "on" },
];

const nextConfig: NextConfig = {
  // Do not tell the world which framework runs the site.
  poweredByHeader: false,
  // No source maps in the browser (they would show the original code).
  productionBrowserSourceMaps: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        // Photos uploaded in the agent panel (Supabase storage).
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      {
        // The agent panel, the API and the member card must never be saved by search engines or caches.
        source: "/agent-ctp0mmf8c0ho/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/klubi/card",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" },
        ],
      },
    ];
  },
};

export default nextConfig;

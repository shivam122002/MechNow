import type { NextConfig } from "next";

const nextConfig: NextConfig = { poweredByHeader: false,
  async redirects() {
    // Only consolidate public pages. Preserve auth callbacks, APIs and portal sessions.
    return ["/", "/faq", "/find-mechanic", "/services/:path*", "/locations/:path*",
      "/robots.txt", "/sitemap.xml"].map(source => ({
      source,
      has: [{ type: "host" as const, value: "mehcnow\\.online" }],
      destination: "https://www.mehcnow.online" + source,
      permanent: true,
    }));
  },
  async headers() {
    return [{ source: "/:section(return-home|callback|profile-pending|api|customer|admin|mechanic|mechanics|portal|dashboard|login|register|forgot-password|reset-password|maintenance|access-denied)/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  }, experimental: { authInterrupts: true } };

export default nextConfig;

import type { NextConfig } from "next";

const nextConfig: NextConfig = { poweredByHeader: false,
  async headers() {
    return [{ source: "/:section(return-home|callback|profile-pending|api|customer|admin|mechanic|mechanics|portal|dashboard|login|register|forgot-password|reset-password|maintenance|access-denied)/:path*",
      headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  }, experimental: { authInterrupts: true } };

export default nextConfig;

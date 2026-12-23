import type { MetadataRoute } from "next";
import { absolute, publish } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/", "/customer/", "/mechanic/bookings/", "/portal/", "/dashboard", "/return-home"] },
    ...(publish() && { sitemap: absolute("/sitemap.xml") }),
  };
}

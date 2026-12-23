import type { MetadataRoute } from "next";
import { absolute, publish } from "@/lib/seo";
import { activeGuides, localPages } from "@/server/seo";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!publish()) return [];
  const [services, cities] = await Promise.all([activeGuides(), localPages()]);
  return ["/", "/find-mechanic", "/faq", "/services", ...(cities.length ? ["/locations"] : []), ...services.map(g => "/services/" + g.slug),
    ...cities.map(c => "/locations/" + c.slug)].map(path => ({ url: absolute(path) }));
}

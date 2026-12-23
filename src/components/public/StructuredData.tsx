import { absolute } from "@/lib/seo";

export function parentHub(path: string) {
  if (path.startsWith("/services/")) return { path: "/services", name: "Services" };
  if (path.startsWith("/locations/")) return { path: "/locations", name: "Locations" };
}

export function StructuredData({ path = "/", label, service, city }: {
  path?: string; label?: string; service?: string; city?: string
}) {
  const url = absolute(path);
  const india = { "@type": "Country", name: "India" };
  const organization = {
    "@type": "Organization", "@id": absolute("/#organization"), name: "MechNow",
    url: absolute("/"), logo: absolute("/apple-icon.png"), areaServed: india
  };
  const graph: object[] = [];
  if (!label) {
    graph.push(organization, { "@type": "WebSite", name: "MechNow", url, publisher: { "@id": organization["@id"] } });
  } else {
    const parent = parentHub(path);
    const crumbs = [{ path: "/", name: "Home" }, ...(parent ? [parent] : []), { path, name: label }];
    graph.push({
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((crumb, i) => ({
        "@type": "ListItem", position: i + 1, name: crumb.name, item: absolute(crumb.path)
      }))
    });
    const collection = ["/services", "/locations", "/find-mechanic"].includes(path);
    graph.push({ "@type": collection ? "CollectionPage" : "WebPage", name: label, url });
    if (service || city) graph.push({
      "@type": "Service", name: label, serviceType: service || "Mechanic discovery",
      url, broker: organization, areaServed: city ? { "@type": "City", name: city } : india
    });
  }
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")
  }} />;
}

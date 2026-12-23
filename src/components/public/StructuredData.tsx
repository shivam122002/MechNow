import { absolute } from "@/lib/seo";

export function StructuredData({ path = "/", label, service }: {
  path?: string; label?: string; service?: string
}) {
  const url = absolute(path);
  const organization = { "@type": "Organization", "@id": absolute("/#organization"), name: "MechNow", url: absolute("/"), logo: absolute("/apple-icon.png") };
  const graph: object[] = label ? [{
    "@type": "BreadcrumbList",
    itemListElement: ["Home", label].map((name, i) => ({
      "@type": "ListItem", position: i + 1, name, item: i ? url : absolute("/")
    }))
  }] : [organization, { "@type": "WebSite", name: "MechNow", url, publisher: { "@id": organization["@id"] } }];
  if (service) graph.push({ "@type": "Service", name: label, serviceType: service, url, broker: organization });
  return <script type="application/ld+json" dangerouslySetInnerHTML={{
    __html: JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replace(/</g, "\\u003c")
  }} />;
}

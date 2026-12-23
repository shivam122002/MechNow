import { notFound } from "next/navigation";
import Link from "next/link";
import { GuidePage } from "@/components/public/GuidePage";
import { pageMeta } from "@/lib/seo";
import { activeGuides, localPages } from "@/server/seo";

type Props = { params: Promise<{ slug: string }> };
async function locationPage({ params }: Props) {
  const { slug } = await params;
  const entry = (await localPages()).find(c => c.slug === slug) ?? notFound();
  return { ...entry, label: "Mechanics in " + entry.city,
    summary: "Explore vehicle repair in " + entry.city + ". Check services, compare mechanics and share a meeting point for your locality." };
}
export async function generateMetadata(props: Props) {
  const c = await locationPage(props);
  return pageMeta("/locations/" + c.slug, c.label + " | MechNow", c.summary);
}
export default async function Location(props: Props) {
  const c = await locationPage(props);
  const guides = await activeGuides();
  return <GuidePage city={c.city} path={"/locations/" + c.slug} label={c.label} summary={c.summary}
    href={"/find-mechanic?" + new URLSearchParams({ location: c.city })}>
    <h2>Meeting your mechanic in {c.city}</h2><p>{c.details}</p>
    <h2>Services listed in {c.city}</h2>
    <ul>{c.services.map(service => <li key={service}><Link className="inline-block py-2 text-brand-700 underline"
      href={"/find-mechanic?" + new URLSearchParams({ location: c.city, service })}>{service}</Link>
      {guides.filter(g => g.category === service).map(g => <Link key={g.slug} className="inline-block px-3 py-2 text-sm underline" href={"/services/" + g.slug}>{g.label} guide</Link>)}
    </li>)}</ul>
  </GuidePage>;
}

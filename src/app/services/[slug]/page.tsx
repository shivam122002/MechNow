import { notFound } from "next/navigation";
import Link from "next/link";
import { GuidePage } from "@/components/public/GuidePage";
import { pageMeta } from "@/lib/seo";
import { activeGuides, localPages } from "@/server/seo";

type Props = { params: Promise<{ slug: string }> };
async function guide({ params }: Props) {
  const { slug } = await params;
  return (await activeGuides()).find(g => g.slug === slug) ?? notFound();
}
export async function generateMetadata(props: Props) {
  const g = await guide(props);
  return pageMeta("/services/" + g.slug, g.label + " near you | MechNow", g.summary);
}
export default async function Service(props: Props) {
  const g = await guide(props);
  const [guides, cities] = await Promise.all([activeGuides(), localPages()]);
  const related = guides.filter(item => item.slug !== g.slug &&
    (item.category === g.category || (item.vehicle && g.vehicle) || (!item.vehicle && !g.vehicle)));
  const query = new URLSearchParams({ service: g.category });
  if (g.vehicle) query.set("type", g.vehicle);
  return <GuidePage path={"/services/" + g.slug} label={g.label} service={g.category}
    summary={g.summary} href={"/find-mechanic?" + query}>
    <h2>What to tell the mechanic</h2><p>{g.details}</p>
    <h2>Before you approve the estimate</h2><p>{g.estimate}</p>
    {!!related.length && <><h2>Related service guides</h2>
      <ul>{related.slice(0, 4).map(item => <li key={item.slug}><Link className="inline-block py-2 text-brand-700 underline" href={"/services/" + item.slug}>{item.label}</Link></li>)}</ul></>}
    {!!cities.length && <><h2>Explore local services</h2>
      {cities.map(c => <Link key={c.slug} className="inline-block py-2 pr-4 text-brand-700 underline" href={"/locations/" + c.slug}>{c.city}</Link>)}</>}
    <Link href="/services" className="inline-block text-brand-700 underline">Explore other services</Link>
  </GuidePage>;
}

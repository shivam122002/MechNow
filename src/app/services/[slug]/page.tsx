import { notFound } from "next/navigation";
import Link from "next/link";
import { GuidePage } from "@/components/public/GuidePage";
import { pageMeta } from "@/lib/seo";
import { activeGuides } from "@/server/seo";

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
  const query = new URLSearchParams({ service: g.category });
  if (g.vehicle) query.set("type", g.vehicle);
  return <GuidePage path={"/services/" + g.slug} label={g.label} service={g.category}
    summary={g.summary} href={"/find-mechanic?" + query}>
    <h2>What to tell the mechanic</h2><p>{g.details}</p>
    <h2>Before you approve the estimate</h2><p>{g.estimate}</p>
    <Link href="/#svc" className="inline-block text-brand-700 underline">Explore other services</Link>
  </GuidePage>;
}

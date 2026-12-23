import Link from "next/link";
import { notFound } from "next/navigation";
import { GuidePage } from "@/components/public/GuidePage";
import { pageMeta } from "@/lib/seo";
import { localPages } from "@/server/seo";

const label = "Service locations";
const summary = "Explore cities with available mechanics, check local services and get tips for choosing a meeting point.";
export async function generateMetadata() {
  if (!(await localPages()).length) notFound();
  return pageMeta("/locations", "Find mechanics by city in India | MechNow", summary);
}
export default async function Locations() {
  const cities = await localPages();
  if (!cities.length) notFound();
  return <GuidePage path="/locations" label={label} summary={summary} href="/find-mechanic">
    <ul className="divide-y divide-line">
      {cities.map(c => <li key={c.slug} className="py-4">
        <Link href={"/locations/" + c.slug} className="text-xl font-semibold text-brand-700 underline">{c.city}</Link>
        <p className="mt-2 text-sm">{c.services.join(", ")}</p>
      </li>)}
    </ul>
  </GuidePage>;
}

import Link from "next/link";
import { GuidePage } from "@/components/public/GuidePage";
import { pageMeta } from "@/lib/seo";
import { activeGuides, localPages } from "@/server/seo";

const label = "Vehicle repair and roadside services";
const summary = "Browse service guides for common vehicle problems. Learn what to tell your mechanic and which costs to confirm before booking.";
export function generateMetadata() {
  return pageMeta("/services", "Vehicle repair and roadside service guides | MechNow", summary);
}
export default async function Services() {
  const [guides, cities] = await Promise.all([activeGuides(), localPages()]);
  return <GuidePage path="/services" label={label} summary={summary} href="/find-mechanic">
    <ul className="grid gap-4 sm:grid-cols-2">
      {guides.map(g => <li key={g.slug}>
        <Link href={"/services/" + g.slug} className="block h-full rounded-xl border border-line p-4 hover:bg-brand-50">
          <h2 className="text-brand-700">{g.label}</h2>
          <p className="mt-2 text-sm text-slate-600">{g.summary}</p>
        </Link>
      </li>)}
    </ul>
    {!guides.length && <p>No service guides are currently available.</p>}
    {cities.length > 0 && <Link href="/locations" className="inline-block text-brand-700 underline">Browse service locations</Link>}
  </GuidePage>;
}

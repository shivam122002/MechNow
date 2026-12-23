import { cache } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { current } from "@/server/profile";
import { ArrowLeft, BadgeCheck, MapPin, Star, Wrench } from "lucide-react";
import { SiteHeader, SiteFooter } from "@/components/layout/SiteHeader";
import { Card } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { publicMechanics, bookingPath } from "@/server/public-mechanics";
import { dashboard } from "@/server/access";

const profile = cache(async (id: string) => (await publicMechanics({id}))[0]);
export async function generateMetadata({params}:{params:Promise<{id:string}>}) {
  const m = await profile((await params).id);
  return { title: m ? m.name + " | MechNow" : "Mechanic unavailable | MechNow",
    description: m ? "Vehicle services offered by " + m.name + ": " + m.offers.map(o => o.name).join(", ") : undefined };
}

export default async function Profile({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  const [m, viewer] = await Promise.all([profile(id), current()]);
  if (!m) notFound();
  return <>
    <SiteHeader signedIn={!!viewer} homeHref={viewer ? dashboard(viewer.role) : "/"} />
    <main className="mx-auto max-w-4xl space-y-5 px-4 py-8">
      <Link href="/find-mechanic" className="inline-flex items-center gap-2 py-2 font-semibold text-brand-700">
        <ArrowLeft size={18} /> Find a mechanic
      </Link>
      <Card className="flex flex-wrap items-start gap-4 p-5 sm:p-7">
        <span className="grid size-16 place-items-center rounded-2xl bg-brand-50 text-brand-700"><Wrench size={30} /></span>
        <div className="min-w-0 flex-1 space-y-2">
          <h1 className="break-words text-2xl font-bold text-ink">{m.name}</h1>
          <div className="flex flex-wrap items-center gap-3 text-sm font-semibold">
            <span className="inline-flex items-center gap-1 text-brand-700"><BadgeCheck size={18} /> Verified</span>
            {m.online ? "Online" : "Offline"}
          </div>
          <div className="flex flex-wrap gap-3 text-sm text-muted">
            {m.radius && <span className="inline-flex items-center gap-1"><MapPin size={16}/>{m.radius} km coverage</span>}
            {m.average ? <span className="inline-flex items-center gap-1"><Star size={16}/>{m.average.toFixed(1)} / 5 · {m.reviewCount} {m.reviewCount === 1 ? "review" : "reviews"}</span> : "No ratings yet"}
          </div>
        </div>
        <div className="w-full space-y-2 sm:w-auto">
          {m.startingPrice && <p className="text-center font-semibold">From ₹{m.startingPrice}</p>}
          {m.online ? <LinkButton className="w-full" href={bookingPath(id)}>Book Now</LinkButton> :
            <p className="text-sm text-muted">Bookings resume when this mechanic is online.</p>}
        </div>
      </Card>
      <Card className="p-5 sm:p-7">
        <h2 className="mb-3 text-lg font-bold">Services &amp; supported vehicles</h2>
        <ul className="divide-y divide-line">
          {m.offers.map(o=><li key={o.name} className="flex flex-wrap justify-between gap-2 py-4">
            <div className="min-w-0 break-words"><h3 className="font-semibold">{o.name}</h3>
              <p className="mt-1 text-sm text-muted">{o.types.join(" · ")}</p></div>
            {o.price && <span className="font-semibold text-brand-700">From ₹{o.price}</span>}
          </li>)}
        </ul>
      </Card>
    </main>
    <SiteFooter />
  </>;
}

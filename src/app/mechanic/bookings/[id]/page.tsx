import { ServiceTimeline } from "@/components/ServiceTimeline";
import { Jobs } from "@/components/mechanic/Jobs";
import { point } from "@/lib/distance";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePage } from "@/server/access";
import { mechanicBooking } from "@/server/work";
import { Shell } from "@/components/customer/Shell";
import { Card } from "@/components/ui/card";
import { LiveTracking } from "@/components/LiveTracking";
export default async function MechanicBooking({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{saved?:string}>}) {
  const {id}=await params; const query=await searchParams; const actor=await requirePage(`/mechanic/bookings/${id}`,{},"MECHANIC"); const item=await mechanicBooking(id,actor.id); if(!item) notFound(); const {job,online}=item;
  const recorded=new Map(item.events.map(e=>[e.action,e.at]));
  recorded.set("REQUESTED",job.created);
  if(job.completed) recorded.set("COMPLETED",job.completed);
  const active=["ACCEPTED","ON_THE_WAY","ARRIVED","ESTIMATE_PENDING","ESTIMATE_APPROVED","SERVICE_IN_PROGRESS"].includes(job.status);
  const section=job.status==="REQUESTED"?"requests":active?"active":"completed";
  const pin=active && point(job.servicePoint || "");
  return <Shell section={section} mechanic={{count:0,revisions:0}} name={actor.name} area="Mechanic workspace" homeHref="/mechanic/dashboard">
    {query.saved==="cash"&&<p role="status" className="rounded-xl bg-brand-50 p-3 text-brand-700">Cash payment confirmation saved.</p>}
    <Link href={"/mechanic/"+section} className="font-semibold text-brand-700">← Back to jobs</Link>
    <h1 className="text-2xl font-bold">Booking details</h1>
    <div className="grid gap-5 lg:grid-cols-3">
      <div className="min-w-0 space-y-4 lg:col-span-2">
        <Jobs rows={[item]} online={online} detail/>
        {pin && <a className="font-bold text-brand-700" target="_blank" rel="noreferrer" href={"https://www.openstreetmap.org/?mlat="+pin.lat+"&mlon="+pin.lng}>Open in Maps ↗</a>}
        {active && <Card className="p-5"><LiveTracking bookingId={id}/></Card>}
      <Card className="self-start p-5"><h2 className="font-bold">Estimate and payment</h2>
        <p>{job.estimate ? "₹"+job.estimate : "No estimate yet"}</p>
        <p>{job.scope}</p><p>{job.status==="PAYMENT_COMPLETED"?"Paid":job.completed?"Awaiting payment":"No payment due"}</p>
      </Card>
      </div>
      <ServiceTimeline recorded={recorded} status={job.status}/>
    </div>
  </Shell>;
}

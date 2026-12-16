import Link from "next/link";
import { serviceTime } from "@/lib/booking-location";
import { BookingChat } from "@/components/BookingChat";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Check, Circle, MapPin, Wrench } from "lucide-react";
import { Shell } from "@/components/customer/Shell";
import { BookingActions, ReviewAction } from "@/components/customer/BookingActions";
import { Card } from "@/components/ui/card";
import { bookingLabel } from "@/lib/booking-label";
import { requirePage } from "@/server/access";
import { bookingDetail, customer } from "@/server/customer";
import { validEstimate } from "@/server/booking";
import { LiveTracking } from "@/components/LiveTracking";

const stages = [
  ["REQUESTED", "Requested"], ["ACCEPTED", "Accepted"],
  ["ON_THE_WAY", "On the Way"], ["ARRIVED", "Arrived"],
  ["ESTIMATE_PENDING", "Estimate Pending"], ["ESTIMATE_APPROVED", "Estimate Approved"],
  ["SERVICE_IN_PROGRESS", "Service in Progress"], ["COMPLETED", "Completed"],
] as const;

function Timestamp({at}: {at: Date}) {
  return <time className="block text-xs text-muted" dateTime={at.toISOString()}>
    {at.toLocaleString("en-IN", {timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})} IST
  </time>;
}

export default async function BookingPage({params}:{params:Promise<{id:string}>}) {
  const {id} = await params;
  const destination = "bookings/" + id;
  const actor = await requirePage("/customer/" + destination, {}, "CUSTOMER");
  const me = await customer(actor);
  if (!me) redirect("/portal/customer");
  const item = await bookingDetail(actor.id,id);
  if (!item) notFound();
  const {job,events,review,notes} = item;
  const recorded = new Map(events.map(e=>[e.action,e.at]));
  recorded.set("REQUESTED",job.created);
  if (job.completed) recorded.set("COMPLETED",job.completed);
  const status = job.status;
  const closed = ["CANCELLED","EXPIRED","REJECTED"].includes(status);
  const finished = ["COMPLETED","PAYMENT_PENDING","PAYMENT_COMPLETED"].includes(status);
  const paid = status === "PAYMENT_COMPLETED";
  const revision = status === "ARRIVED" && notes.round > 0;
  const currentTime = recorded.get(status);
  const rejectedAt = recorded.get("ESTIMATE_REJECTED");

  return <Shell section="bookings" name={actor.name} area={me.profile.data.location} photo={me.profile.files.photo}>
    <Link href="/customer/bookings" className="inline-flex items-center gap-2 font-semibold text-brand-700">
      <ArrowLeft size={17}/> My bookings
    </Link>
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0">
        <h1 className="break-words text-2xl font-bold text-ink">{job.service}</h1>
        <p className="mt-1 break-all text-sm text-muted">Reference {job.id}</p>
      </div>
      <div className="space-y-2">
        <p className={"inline-flex rounded-full px-3 py-1 text-sm font-bold " + (closed ? "bg-red-50 text-red-800" : "bg-brand-50 text-brand-700")}>
          {status.replaceAll("_"," ")}
        </p>
        {currentTime && <Timestamp at={currentTime}/>}
      </div>
    </header>
    <div className="grid items-start gap-5 break-words lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="min-w-0 space-y-5">
        <Card className="space-y-4 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Wrench size={19}/> Service details</h2>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div><dt className="text-sm text-muted">Mechanic</dt><dd className="font-semibold">{job.business || "Business name unavailable"}</dd></div>
            <div><dt className="text-sm text-muted">Vehicle</dt><dd className="font-semibold">{bookingLabel(job.vehicleLabel,job.registration) || "Vehicle details unavailable"}</dd></div>
            <div className="sm:col-span-2"><dt className="text-sm text-muted">Reported problem</dt><dd>{job.problem}</dd></div>
            <div className="sm:col-span-2"><dt className="flex items-center gap-1 text-sm text-muted"><MapPin size={15}/> {closed ? "Original request location" : "Service address"}</dt><dd>{job.address || "Not recorded"}</dd></div>
            <div><dt className="text-sm text-muted">Service time</dt><dd>{serviceTime(job.scheduledAt)}</dd></div>
            {job.servicePoint && <div><dt className="text-sm text-muted">Location pin</dt><dd>Saved for map and distance calculations</dd></div>}
          </dl>
        </Card>
        <Card className="space-y-3 p-5">
          <h2 className="text-lg font-bold">Estimate</h2>
          {!validEstimate(job) && <p>{closed || finished ? "No estimate recorded." : "No complete estimate available yet."}</p>}
          {revision && rejectedAt && <Timestamp at={rejectedAt}/>}
          <BookingActions job={job} notes={notes} to={destination}/>
        </Card>
        <Card className="space-y-2 p-5">
          <h2 className="text-lg font-bold">Communication</h2>
          <BookingChat key={job.id} id={job.id}/>
          <Link className="inline-block py-2 font-semibold text-brand-700" href="/customer/help">Help &amp; support</Link>
        </Card>
        { ["ACCEPTED","ON_THE_WAY","ARRIVED","ESTIMATE_PENDING","ESTIMATE_APPROVED","SERVICE_IN_PROGRESS"].includes(status) && <Card className="p-5"><LiveTracking bookingId={job.id}/></Card> }
        <Card className="space-y-3 p-5">
          <h2 className="text-lg font-bold">Payment</h2>
          {paid ? <p>Payment completed</p> : status === "COMPLETED" && validEstimate(job) ? <>
            <p className="text-2xl font-bold">₹{job.estimate}</p>
            <p className="text-sm text-muted">Amount from the approved server-side estimate. Development payments use the configured mock provider.</p>
            <form action="/api/payment" method="post"><input type="hidden" name="id" value={job.id}/><input type="hidden" name="action" value="pay"/><button className="button" type="submit">Pay securely</button></form>
          </> : <p>{status === "PAYMENT_PENDING" ? "Payment pending" : finished || closed ? "No payment requested here." : "Payment becomes available after service completion."}</p>}
          <h2 className="border-t border-line pt-4 text-lg font-bold">Your review</h2>
          {review ? <div><p>{review.rating}/5 · {review.comment}</p>{review.submitted && <Timestamp at={review.submitted}/>}</div> :
            paid ? <ReviewAction job={job} review={review} to={destination}/> :
            <p>{closed ? "Reviews are unavailable for this booking." : "Reviews open after payment is completed."}</p>}
        </Card>
      </div>
      <Card className="min-w-0 p-5">
        <h2 className="text-lg font-bold">Service timeline</h2>
        <ol className="mt-4 space-y-4">
          {stages.map(([key,label])=>{
            const at = recorded.get(key);
            const current = key === status;
            return <li key={key} aria-current={current ? "step" : undefined}
              className={"flex items-start gap-3 " + (current ? "font-bold text-brand-700" : at ? "text-ink" : "text-muted")}>
              {at ? <Check className="text-brand-700" size={18}/> : <Circle size={16}/>}
              <div>{label}{current && <span className="ml-2 text-xs">Current</span>}
                {at && <Timestamp at={at}/>}</div>
            </li>;
          })}
        </ol>
        <p className="mt-4 text-xs text-muted">Times are shown only for recorded events. Repeated stages show the latest event.</p>
      </Card>
    </div>
  </Shell>;
}

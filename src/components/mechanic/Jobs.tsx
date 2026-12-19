import { enabled } from "@/server/translation-provider";
import { TranslatedText } from "@/components/TranslatedText";
import { CashConfirmation } from "./CashConfirmation";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { serviceTime } from "@/lib/booking-location";
import { JobChat } from "@/components/BookingChat";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Action } from "@/components/customer/Action";
import { steps, type workload } from "@/server/work";
import { ClipboardList } from "lucide-react";
const date = (v: Date) =>
  v.toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
import { bookingLabel } from "@/lib/booking-label";
export function Jobs({
  rows,
  online, empty="No new requests right now.", detail=false,
}: {
  rows: Awaited<ReturnType<typeof workload>>["active"];
  online: boolean; empty?:string; detail?:boolean;
}) {
  if (!rows.length)
    return (
      <div className="grid justify-items-center gap-2 py-8 text-sm text-muted">
        <ClipboardList className="text-brand-600" />
        {empty}
      </div>
    );
  return (
    <div className="grid gap-4">
      {rows.map(({ job: j, name, notes }) => {
        const revise = j.status === "ARRIVED" && notes.round > 0;
        const next = steps[j.status],
          request = j.status === "REQUESTED";
        const stages = [
          "Request",
          "Accepted",
          "On the way",
          "Arrived",
          "Estimate",
          "Approved",
          "In service",
          "Completed",
        ];
        const stage = [
          "REQUESTED",
          "ACCEPTED",
          "ON_THE_WAY",
          "ARRIVED",
          "ESTIMATE_PENDING",
          "ESTIMATE_APPROVED",
          "SERVICE_IN_PROGRESS",
          "COMPLETED",
        ].indexOf(j.status);
        const status = <>
          <input type="hidden" name="status" value={j.status} />
          <input type="hidden" name="round" value={notes.round} />
        </>;
        return (
          <Card key={j.id} className={detail?"min-w-0 break-words p-0 text-sm":"overflow-hidden p-0 text-sm"}>
            <div className="flex flex-wrap items-start justify-between gap-3 p-5">
              <div>
                <h3 className="text-lg font-bold">{detail?j.service:<Link className="hover:underline" href={"/mechanic/bookings/"+j.id}>{j.service}</Link>}</h3>
                <p className="mt-1 text-muted">{bookingLabel(name) || "Customer name unavailable"}</p>
              </div>
              <StatusBadge status={j.status} />
            </div>
            {!detail && stage >= 0 && (
              <div className="grid grid-cols-4 gap-2 border-y border-line bg-canvas p-4 sm:grid-cols-8">
                {stages.map((label, index) => (
                  <div
                    className="text-center text-[10px] font-semibold text-muted"
                    key={label}
                  >
                    <span
                      className={
                        "mx-auto mb-1 grid size-6 place-items-center rounded-full text-xs " +
                        (index <= stage
                          ? "bg-brand-600 text-white"
                          : "bg-white text-muted")
                      }
                    >
                      {index + 1}
                    </span>
                    {label}
                  </div>
                ))}
              </div>
            )}
            <div className="space-y-3 p-5">
              <p>
                <span className="font-semibold">Vehicle</span> ·{" "}
                {bookingLabel(j.vehicleLabel, j.registration) ||
                  "Vehicle details unavailable"}
              </p>
              <p className="font-semibold">Service time · {serviceTime(j.scheduledAt)}</p>
              {j.address && <p>{bookingLabel("Location", j.address)}</p>}
              {j.servicePoint && <p className="text-muted">Map location saved for service navigation</p>}
              {request && <p className="text-muted">The service address is shared after acceptance.</p>}
              <p>
                <span className="font-semibold">Problem</span> · {enabled()?<TranslatedText booking={j.id} text={j.problem}/>:j.problem}
              </p>
              <p className="text-muted">
                Requested {date(j.created)} IST · Reference {j.id}
              </p>
              {j.completed && <p>Completed {date(j.completed)} IST</p>}
              {j.status === "COMPLETED" && j.estimate && <CashConfirmation id={j.id} name={name} amount={j.estimate}/>}
              {revise && <p className="rounded-xl bg-amber-50 p-3">Revision requested · {notes.latest}</p>}
              {j.estimate && (
                <p className="rounded-xl bg-brand-50 p-3 text-brand-700">
                  {revise ? "Rejected estimate" : j.status === "ESTIMATE_PENDING"
                    ? "Awaiting customer approval"
                    : "Approved amount"}{" "}
                  · ₹{j.estimate}
                </p>
              )}
              <details>
                <summary className="py-2 font-semibold text-brand-700">
                  View details
                </summary>
                <p>
                  {bookingLabel(j.business, j.service, j.registration) ||
                    "No additional details"}
                </p>
                <p>{j.scope || "No inspection notes yet."}</p>
              </details>
              {["COMPLETED", "PAYMENT_COMPLETED", "PAYMENT_PENDING"].includes(
                j.status,
              ) && (
                <p>
                  Payment ·{" "}
                  {j.status === "PAYMENT_COMPLETED"
                    ? "Paid"
                    : j.status === "PAYMENT_PENDING"
                      ? "Pending"
                      : "Unconfirmed"}
                </p>
              )}
              {!request && <JobChat id={j.id} translate={enabled()}/>}
              {next && (
                <div className={(detail && j.status!=="ARRIVED" ? "sticky bottom-20 z-10 rounded-xl bg-white p-2 md:static " : "")+(request?"grid gap-3 sm:grid-cols-2":"")}>
                  <Action
                    mechanic
                    action="advance"
                    id={j.id}
                    disabled={request && !online}
                    to={next[0] === "COMPLETED" ? "completed" : "active"}
                    label={revise ? "Submit revised estimate" : next[1]}
                  >
                    {status}
                    {j.status === "ARRIVED" && (
                      <>
                        <label>
                          Inspection findings and proposed work
                          <textarea
                            required
                            name="scope"
                            minLength={3}
                            maxLength={500}
                            className="field"
                          />
                        </label>
                        <label>
                          Estimate (₹)
                          <input
                            required
                            type="number"
                            min="1"
                            max="9999999"
                            name="estimate"
                            className="field"
                          />
                        </label>
                      </>
                    )}
                  </Action>
                  {request && (
                    <Action
                      mechanic
                      action="reject"
                      disabled={!online}
                      id={j.id}
                      to="requests"
                      label="Reject request"
                    >
                      {status}
                    </Action>
                  )}
                </div>
              )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

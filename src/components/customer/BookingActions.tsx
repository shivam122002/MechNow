import { cancellable, validEstimate } from "@/server/booking";
import type { overview } from "@/server/customer";
import { Action } from "./Action";

type Item = Awaited<ReturnType<typeof overview>>["jobs"][number];

export function BookingActions({job, notes, to="bookings"}: Pick<Item,"job"|"notes"> & {to?:string}) {
  return <>
    {validEstimate(job) && (
      <p>
        {job.status === "ARRIVED" && notes.round > 0 && "Rejected estimate · "}
        {job.scope} · ₹{job.estimate}
      </p>
    )}
    {job.status === "ARRIVED" && notes.round > 0 && (
      <p className="rounded-xl bg-brand-50 p-3">Awaiting revision · {notes.latest}</p>
    )}
    {job.status === "ESTIMATE_PENDING" && validEstimate(job) && (
      <>
        <Action action="approve" label="Approve estimate" id={job.id} to={to}>
          <input type="hidden" name="status" value={job.status} />
          <input type="hidden" name="round" value={notes.round} />
        </Action>
        <details>
          <summary className="cursor-pointer py-2 font-semibold">Reject estimate</summary>
          <Action action="rejectEstimate" label="Request revision" id={job.id} to={to}>
            <input type="hidden" name="status" value={job.status} />
            <input type="hidden" name="round" value={notes.round} />
            <label>Reason for rejection<textarea className="field" name="reason" maxLength={500} required /></label>
          </Action>
        </details>
      </>
    )}
    {cancellable.includes(job.status) && (
      <details>
        <summary className="cursor-pointer py-2 font-semibold text-red-700">Cancel booking</summary>
        <Action action="cancel" id={job.id} label="Cancel request" to={to}>
          <input type="hidden" name="status" value={job.status} />
          <input type="hidden" name="round" value={notes.round} />
          <label>Cancellation reason<textarea className="field" name="reason" maxLength={500} required /></label>
        </Action>
      </details>
    )}
  </>;
}

export function ReviewAction({job,review,to="reviews"}: Pick<Item,"job"|"review"> & {to?:string}) {
  return <>
    {job.status === "PAYMENT_COMPLETED" && !review && (
      <Action
        action="review"
        label="Post review"
        id={job.id}
        to={to}
      >
        <label>
          Rating
          <input
            className="field"
            name="rating"
            type="number"
            min={1}
            max={5}
            required
          />
        </label>
        <label>
          Comment
          <input
            name="comment"
            className="field"
            maxLength={100}
            required
          />
        </label>
      </Action>
    )}
  </>;
}

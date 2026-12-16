import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { getDatabase } from "@/db";
import { audit, bookings } from "@/db/schema";
import { createNotification } from "@/server/notifications";

type Status = typeof bookings.$inferSelect.status;
export function validEstimate(job: Pick<typeof bookings.$inferSelect,"estimate"|"scope">) {
  return !!job.estimate && job.estimate >= 1 && job.estimate <= 9999999 && !!job.scope?.trim();
}
export const steps: Partial<Record<Status, [Status, string]>> = {
  REQUESTED: ["ACCEPTED", "Accept request"],
  ACCEPTED: ["ON_THE_WAY", "Start journey"],
  ON_THE_WAY: ["ARRIVED", "Confirm arrival"],
  ARRIVED: ["ESTIMATE_PENDING", "Submit estimate"],
  ESTIMATE_APPROVED: ["SERVICE_IN_PROGRESS", "Start service"],
  SERVICE_IN_PROGRESS: ["COMPLETED", "Complete service"],
};

type Tx = Parameters<Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]>[0];
type Fields = Record<string, FormDataEntryValue>;
type Actor = { id: string; role: "CUSTOMER" } | { id: string; role: "MECHANIC"; online: boolean };
export const cancellable: Status[] = [
  "REQUESTED", "ACCEPTED", "ON_THE_WAY", "ARRIVED", "ESTIMATE_PENDING", "ESTIMATE_APPROVED",
];

// A rejection opens a new round even if the next quote has the same price.
export const rejectionNotes = sql<{round:number; latest:string|null}>`coalesce((
  select jsonb_build_object('round', count(*) over (), 'latest', note)
  from admin_audit where entity='bookings' and target=bookings.id::text
  and action='ESTIMATE_REJECTED' order by created desc, id desc limit 1
), '{"round":0,"latest":null}'::jsonb)`;

const quote = z.object({
  estimate: z.string().regex(/^[1-9]\d{0,6}$/).transform(Number),
  scope: z.string().trim().min(3).max(500),
});
const reason = z.string().trim().min(1).max(500);
const fail = (error: string, status = 409) => Response.json({ error }, { status });

type Decision = { status: Status; reason?: string; estimate?: number; scope?: string };
export function transition(status: Status, round: number, actor: Actor, fields: Fields): Decision | Response {
  const { action } = fields;
  if (fields.status !== status || (fields.round ?? "0") !== String(round))
    return fail("Booking changed. Refresh before continuing.");
  if (actor.role === "CUSTOMER") {
    if (status === "ESTIMATE_PENDING" && action === "approve")
      return { status: "ESTIMATE_APPROVED" as const };
    if ((action === "cancel" && cancellable.includes(status)) ||
        (action === "rejectEstimate" && status === "ESTIMATE_PENDING")) {
      const parsed = reason.safeParse(fields.reason);
      if (!parsed.success) return fail("Enter a reason of up to 500 characters.", 400);
      return { status: action === "cancel" ? "CANCELLED" as const : "ARRIVED" as const, reason: parsed.data };
    }
    return fail("This decision is no longer available.");
  }

  if (status === "REQUESTED" && !actor.online) return fail("Go online to manage requests.", 403);
  if (status === "REQUESTED" && action === "reject") return { status: "REJECTED" as const };
  const next = steps[status];
  if (action !== "advance" || !next) return fail("This job cannot advance yet.");
  if (status === "ARRIVED") {
    const parsed = quote.safeParse(fields);
    if (!parsed.success) return fail("Enter an amount and inspection findings.", 400);
    return { status: next[0], ...parsed.data };
  }
  if (fields.estimate !== undefined || fields.scope !== undefined)
    return fail("Estimates can only be submitted after arrival or rejection.");
  return { status: next[0] };
}

export async function changeBooking(tx: Tx, actor: Actor, fields: Fields) {
  const id = z.uuid().safeParse(fields.id);
  if (!id.success) return fail("Invalid reference", 400);
  const owner = actor.role === "CUSTOMER" ? bookings.owner : bookings.mechanic;
  const assigned = and(eq(owner, actor.id), eq(bookings.id, id.data));
  const [job] = await tx.select().from(bookings).where(assigned).for("update");
  if (!job) return fail("Booking unavailable", 404);
  // Read the round after acquiring the lock so concurrent decisions are visible.
  const [snapshot] = await tx.select({ notes: rejectionNotes }).from(bookings).where(assigned);
  const decision = transition(job.status, snapshot.notes.round, actor, fields);
  if (decision instanceof Response) return decision;
  const { status } = decision;
  const rejected = fields.action === "rejectEstimate";
  // Older pending estimates predate the audit trail. Keep their original
  // amount and scope when the first revision replaces them.
  if (status === "ESTIMATE_PENDING" && job.estimate && snapshot.notes.round === 1) {
    const [previous] = await tx.select({ id: audit.id }).from(audit).where(and(
      eq(audit.entity, "bookings"), eq(audit.target, job.id), eq(audit.action, "ESTIMATE_PENDING"),
    )).limit(1);
    if (!previous) await tx.insert(audit).values({
      actor: actor.id, entity: "bookings", target: job.id, action: "PREVIOUS_ESTIMATE",
      note: "₹" + job.estimate + " · " + job.scope,
    });
  }
  if (["ESTIMATE_APPROVED", "SERVICE_IN_PROGRESS", "COMPLETED"].includes(status) &&
      !validEstimate(job))
    return fail("No complete estimate available.");
  const estimate = decision.estimate ?? job.estimate;
  const scope = decision.scope ?? job.scope;
  const [changed] = await tx.update(bookings).set({
    status, estimate, scope,
    ...(status === "COMPLETED" ? { completed: new Date() } : {}),
  }).where(and(assigned, eq(bookings.status, job.status))).returning({id:bookings.id});
  if (!changed) return fail("Booking changed. Refresh before continuing.");
  await tx.insert(audit).values({
    actor: actor.id, entity: "bookings", target: job.id,
    action: rejected ? "ESTIMATE_REJECTED" : status,
    created: sql`clock_timestamp()`,
    note: decision.reason ?? (estimate ? "₹" + estimate + " · " + scope : job.status + " → " + status),
  });
  const recipient = actor.role === "CUSTOMER" ? job.mechanic : job.owner;
  const event = rejected ? "ESTIMATE_REJECTED" : status;
  const titles: Record<string,string> = {
    ACCEPTED:"Booking accepted", REJECTED:"Booking declined", ESTIMATE_PENDING:"Estimate received",
    ESTIMATE_APPROVED:"Estimate approved", ON_THE_WAY:"Mechanic is on the way", ARRIVED:"Mechanic arrived",
    SERVICE_IN_PROGRESS:"Service started", COMPLETED:"Service completed", CANCELLED:"Booking cancelled",
    ESTIMATE_REJECTED:"Estimate rejected",
  };
  await createNotification(tx, {
    userId:recipient, type:event, relatedBookingId:job.id,
    title:titles[event] ?? "Booking updated", message:`Booking ${job.id.slice(0,8)} was updated.`, data:{bookingId:job.id,status},
  });
  return Response.json({ saved: true });
}

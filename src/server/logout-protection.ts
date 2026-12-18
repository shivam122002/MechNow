import { and, eq, inArray } from "drizzle-orm";
import { bookings } from "@/db/schema";
import { getDatabase } from "@/db";

const blocking = ["ACCEPTED", "ON_THE_WAY", "ARRIVED", "ESTIMATE_PENDING", "ESTIMATE_APPROVED", "SERVICE_IN_PROGRESS"] as const;
const pending = ["REQUESTED", "SEARCHING_MECHANIC", "MECHANIC_ASSIGNED"] as const;
export async function logoutState(actor: { id: string; role: string }) {
  const column = actor.role === "MECHANIC" ? bookings.mechanic : bookings.owner;
  const rows = await getDatabase().select({ id: bookings.id, status: bookings.status }).from(bookings)
    .where(and(eq(column, actor.id), inArray(bookings.status, [...blocking, ...pending])));
  const blocked = rows.filter(row => (blocking as readonly string[]).includes(row.status));
  const pendingRequests = actor.role === "CUSTOMER" ? rows.filter(row => (pending as readonly string[]).includes(row.status)) : [];
  return { blocked, pending: pendingRequests };
}

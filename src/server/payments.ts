import { and, eq, desc } from "drizzle-orm";
import { getDatabase } from "@/db";
import { bookings, earnings, payments } from "@/db/schema";

type Tx = Parameters<Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]>[0];
export const PLATFORM_FEE_PERCENT = 10;
export function calculateEarnings(gross:number) {
  const platformFee = Math.floor(gross * PLATFORM_FEE_PERCENT / 100);
  return {gross, platformFee, net:gross-platformFee};
}
export async function ensurePayment(tx:Tx, bookingId:string, actor:string) {
  const [job] = await tx.select().from(bookings).where(eq(bookings.id,bookingId)).for("update");
  if (!job || !job.estimate || job.estimate < 1) return null;
  const [existing] = await tx.select().from(payments).where(eq(payments.booking,bookingId));
  if (existing) return {job,payment:existing};
  const [payment] = await tx.insert(payments).values({booking:bookingId,amount:job.estimate,actor,idempotencyKey:`booking:${bookingId}`}).returning();
  return {job,payment};
}
export async function completePayment(tx:Tx, bookingId:string, actor:string, status:"SUCCEEDED"|"CASH_CONFIRMED") {
  const found = await ensurePayment(tx,bookingId,actor);
  if (!found) return {error:"Payment is unavailable."};
  if (["SUCCEEDED","CASH_CONFIRMED"].includes(found.payment.status)) return {payment:found.payment,duplicate:true};
  const [payment] = await tx.update(payments).set({status,actor,paidAt:new Date()}).where(and(eq(payments.id,found.payment.id),eq(payments.status,"PENDING"))).returning();
  if (!payment) return {error:"Payment changed. Refresh and try again."};
  const figures=calculateEarnings(payment.amount);
  await tx.insert(earnings).values({booking:bookingId,mechanic:found.job.mechanic,...figures}).onConflictDoNothing();
  await tx.update(bookings).set({status:"PAYMENT_COMPLETED"}).where(and(eq(bookings.id,bookingId),eq(bookings.status,"COMPLETED")));
  return {payment};
}
export async function mechanicFinancials(mechanic:string) {
  const db=getDatabase();
  const rows=await db.select({earning:earnings,service:bookings.service,business:bookings.business})
    .from(earnings).innerJoin(bookings,eq(bookings.id,earnings.booking))
    .where(eq(earnings.mechanic,mechanic)).orderBy(desc(earnings.created)).limit(100);
  const totals=rows.reduce((a,{earning})=>({gross:a.gross+earning.gross,fee:a.fee+earning.platformFee,net:a.net+earning.net}),{gross:0,fee:0,net:0});
  return {rows,totals};
}

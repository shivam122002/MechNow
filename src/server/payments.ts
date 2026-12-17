import { and, eq, desc, sql } from "drizzle-orm";
import { getDatabase } from "@/db";
import { bookings, earnings, payments, user } from "@/db/schema";

type Tx = Parameters<Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]>[0];
export const PLATFORM_FEE_PERCENT = 10;
export function calculateEarnings(gross:number) {
  const platformFee = Math.floor(gross * PLATFORM_FEE_PERCENT / 100);
  return {gross, platformFee, net:gross-platformFee};
}
async function ensurePayment(tx:Tx, bookingId:string, actor:string, cash:boolean) {
  const [job] = await tx.select().from(bookings).where(eq(bookings.id,bookingId)).for("update");
  if (!job || job.status!=="COMPLETED" || actor!==(cash?job.mechanic:job.owner) || !job.estimate || job.estimate < 1) return null;
  const [existing] = await tx.select().from(payments).where(eq(payments.booking,bookingId));
  if (existing && (existing.amount!==job.estimate || existing.status!=="PENDING")) return null;
  if (existing) return {job,payment:existing};
  const [payment] = await tx.insert(payments).values({booking:bookingId,amount:job.estimate,actor,idempotencyKey:`booking:${bookingId}`}).returning();
  return {job,payment};
}
export async function requestCashPayment(tx:Tx, bookingId:string, actor:string) {
  const [job] = await tx.select().from(bookings).where(eq(bookings.id, bookingId)).for("update");
  if (!job || job.status !== "COMPLETED" || job.owner !== actor || !job.estimate || job.estimate < 1) return {error:"Cash payment is unavailable."};
  const [existing] = await tx.select().from(payments).where(eq(payments.booking, bookingId));
  if (existing) return existing.status === "PENDING" ? {payment: existing} : {error:"Payment has already been settled."};
  const [payment] = await tx.insert(payments).values({booking:bookingId, amount:job.estimate, provider:"cash", actor, idempotencyKey:`booking:${bookingId}`}).returning();
  return {payment};
}
export async function completePayment(tx:Tx, bookingId:string, actor:string, status:"SUCCEEDED"|"CASH_CONFIRMED") {
  const found = await ensurePayment(tx,bookingId,actor,status==="CASH_CONFIRMED");
  if (!found) return {error:"Payment is unavailable."};
  const [payment] = await tx.update(payments).set({status,actor,paidAt:new Date(),invoiceNumber:`MN-${new Date().toISOString().slice(0,10).replaceAll("-","")}-${bookingId.slice(0,8).toUpperCase()}`}).where(and(eq(payments.id,found.payment.id),eq(payments.status,"PENDING"))).returning();
  if (!payment) return {error:"Payment changed. Refresh and try again."};
  const figures=calculateEarnings(payment.amount);
  await tx.insert(earnings).values({booking:bookingId,mechanic:found.job.mechanic,...figures});
  const [changed]=await tx.update(bookings).set({status:"PAYMENT_COMPLETED"}).where(and(eq(bookings.id,bookingId),eq(bookings.status,"COMPLETED"))).returning({id:bookings.id});
  if(!changed)throw new Error("Settlement lost booking lock");
  return {payment};
}
export async function mechanicFinancials(mechanic:string) {
  const db=getDatabase();
  const rows=await db.select({earning:earnings,service:bookings.service,business:bookings.business,customer:user.name,
    total:sql<number>`count(*) over ()`.mapWith(Number),
    gross:sql<number>`sum(${earnings.gross}) over ()`.mapWith(Number),
    fee:sql<number>`sum(${earnings.platformFee}) over ()`.mapWith(Number),
    net:sql<number>`sum(${earnings.net}) over ()`.mapWith(Number)})
    .from(earnings).innerJoin(bookings,eq(bookings.id,earnings.booking))
    .innerJoin(user,eq(user.id,bookings.owner))
    .where(and(eq(earnings.mechanic,mechanic),eq(bookings.mechanic,mechanic))).orderBy(desc(earnings.created)).limit(100);
  const {total=0,gross=0,fee=0,net=0}=rows[0]??{};
  return {rows,totals:{total,gross,fee,net}};
}

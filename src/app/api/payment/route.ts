import {verifyCapture} from "@/server/verify-capture";
import { api } from "@/server/errors";
import { readForm } from "@/server/operation";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { bookings, payments } from "@/db/schema";
import { current } from "@/server/profile";
import { completePayment, requestCashPayment } from "@/server/payments";
import { serverEnv } from "@/lib/env";
import { createHmac, timingSafeEqual } from "node:crypto";

const fail=(error:string,status=400)=>Response.json({error},{status});
async function handlePOST(request:Request) {
  return submit(request);
}
async function submit(request:Request){
  const actor=await current();
  if (!actor) return fail("Sign in required",401);
  const form=await readForm(request);
  if(!form)return fail("Invalid payment request");
  const data=z.object({id:z.uuid(),action:z.enum(["pay","cash","cash-request"])}).safeParse(Object.fromEntries(form));
  if (!data.success) return fail("Invalid payment request");
  const db=getDatabase();
  return db.transaction(async tx=>{
    const [job]=await tx.select().from(bookings).where(eq(bookings.id,data.data.id)).for("update");
    if (!job) return fail("Booking unavailable",404);
    if (data.data.action==="pay" && (actor.role!=="CUSTOMER" || job.owner!==actor.id)) return fail("Payment unavailable",403);
    if (data.data.action==="cash" && (actor.role!=="MECHANIC" || job.mechanic!==actor.id)) return fail("Cash confirmation unavailable",403);
    if (data.data.action==="cash-request" && (actor.role!=="CUSTOMER" || job.owner!==actor.id)) return fail("Cash payment request unavailable",403);
    if (job.status!=="COMPLETED") return fail("Payment is available after service completion.",409);
    if (data.data.action === "cash-request") {
      const result = await requestCashPayment(tx, job.id, actor.id);
      if (result.error) return fail(result.error,409);
      return Response.json({saved:true,pending:true});
    }
    if (data.data.action === "pay" && serverEnv.PAYMENT_PROVIDER === "razorpay") {
      if (!serverEnv.RAZORPAY_KEY_ID || !serverEnv.RAZORPAY_KEY_SECRET) return fail("Razorpay is not configured.",503);
      if (!job.estimate || job.estimate * 100 < 100) return fail("Payment amount must be at least ₹1.",400);
      const response = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST", signal: AbortSignal.timeout(10000), redirect: "error",
        headers: { Authorization: `Basic ${Buffer.from(`${serverEnv.RAZORPAY_KEY_ID}:${serverEnv.RAZORPAY_KEY_SECRET}`).toString("base64")}`, "content-type": "application/json" },
        body: JSON.stringify({ amount: job.estimate! * 100, currency: "INR", receipt: `mn_${job.id}`, notes: { bookingId: job.id } }),
      });
      if (!response.ok) return fail("Razorpay could not create the payment order.",502);
      const order = await response.json() as {id?:string;amount?:number;currency?:string};
      if (!order.id || order.amount!==job.estimate*100 || order.currency!=="INR") return fail("Invalid Razorpay order response.",502);
      return Response.json({provider:"razorpay",keyId:serverEnv.RAZORPAY_KEY_ID,orderId:order.id,amount:order.amount,currency:order.currency});
    }
    const result=await completePayment(tx,job.id,actor.id,data.data.action==="cash"?"CASH_CONFIRMED":"SUCCEEDED");
    if (result.error) return fail(result.error,409);
    return Response.json({saved:true,duplicate:false});
  });
}

async function handlePUT(request:Request) {
  if (serverEnv.PAYMENT_PROVIDER !== "razorpay") return fail("Payment provider is not configured for this environment.",503);
  const actor=await current(); if (!actor || actor.role !== "CUSTOMER") return fail("Payment verification unavailable",403);
  const form=await readForm(request); if (!form) return fail("Invalid payment verification");
  const data=z.object({id:z.uuid(),orderId:z.string().min(1),paymentId:z.string().min(1),signature:z.string().regex(/^[a-f0-9]{64}$/i)}).safeParse(Object.fromEntries(form));
  if (!data.success || !serverEnv.RAZORPAY_KEY_SECRET) return fail("Invalid payment verification");
  const expected=createHmac("sha256",serverEnv.RAZORPAY_KEY_SECRET).update(`${data.data.orderId}|${data.data.paymentId}`).digest();
  const supplied=Buffer.from(data.data.signature,"hex");
  if (supplied.length!==expected.length || !timingSafeEqual(supplied,expected)) return fail("Payment signature verification failed",400);
  const db=getDatabase();
  return db.transaction(async tx=>{
    const [job]=await tx.select().from(bookings).where(eq(bookings.id,data.data.id)).for("update");
    if (!job || job.owner!==actor.id) return fail("Payment unavailable",403);
    const [existing] = await tx.select().from(payments).where(eq(payments.booking, job.id));
    if(existing || job.status!=="COMPLETED" || !job.estimate) return fail("Check the latest payment status.",409);
    if(!serverEnv.RAZORPAY_KEY_ID || !serverEnv.RAZORPAY_KEY_SECRET ||
      !await verifyCapture(serverEnv.RAZORPAY_KEY_ID,serverEnv.RAZORPAY_KEY_SECRET,data.data.orderId,data.data.paymentId,job.id,job.estimate*100))
      return fail("Payment capture is unconfirmed. Check your booking before paying again.",409);
    await tx.insert(payments).values({booking:job.id,amount:job.estimate!,provider:"razorpay",providerOrderId:data.data.orderId,providerPaymentId:data.data.paymentId,providerSignature:data.data.signature,actor:actor.id,idempotencyKey:`booking:${job.id}`});
    const result=await completePayment(tx,job.id,actor.id,"SUCCEEDED");
    if(result.error)return fail(result.error,409);
    return Response.json({saved:true,provider:"razorpay"});
  });
}

export const POST = api("payment","POST",handlePOST);
export const PUT = api("payment","PUT",handlePUT);

import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { bookings } from "@/db/schema";
import { current } from "@/server/profile";
import { completePayment } from "@/server/payments";

const fail=(error:string,status=400)=>Response.json({error},{status});
export async function POST(request:Request) {
  const actor=await current();
  if (!actor) return fail("Sign in required",401);
  const data=z.object({id:z.uuid(),action:z.enum(["pay","cash"])}).safeParse(Object.fromEntries(await request.formData()));
  if (!data.success) return fail("Invalid payment request");
  const db=getDatabase();
  return db.transaction(async tx=>{
    const [job]=await tx.select().from(bookings).where(eq(bookings.id,data.data.id)).for("update");
    if (!job) return fail("Booking unavailable",404);
    if (job.status!=="COMPLETED") return fail("Payment is available after service completion.",409);
    if (data.data.action==="pay" && (actor.role!=="CUSTOMER" || job.owner!==actor.id)) return fail("Payment unavailable",403);
    if (data.data.action==="cash" && (actor.role!=="MECHANIC" || job.mechanic!==actor.id)) return fail("Cash confirmation unavailable",403);
    const result=await completePayment(tx,job.id,actor.id,data.data.action==="cash"?"CASH_CONFIRMED":"SUCCEEDED");
    if (result.error) return fail(result.error,409);
    return Response.json({saved:true,duplicate:result.duplicate??false});
  });
}

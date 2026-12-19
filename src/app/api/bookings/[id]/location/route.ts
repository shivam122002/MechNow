import { api } from "@/server/errors";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { bookingLocations, bookings } from "@/db/schema";
import { user } from "@/db/auth";
import { current } from "@/server/profile";
import { trackingPoint, trackingStatuses } from "@/lib/tracking";

const idSchema=z.uuid();
async function participant(id:string) {
  const actor=await current(); if(!actor) return {actor:null,job:null};
  const [job]=await getDatabase().select().from(bookings).where(and(eq(bookings.id,id),actor.role==="CUSTOMER" ? eq(bookings.owner,actor.id) : eq(bookings.mechanic,actor.id)));
  return {actor,job};
}
async function handleGET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  const id=(await params).id; if(!idSchema.safeParse(id).success) return Response.json({error:"Invalid booking"},{status:400});
  const {actor,job}=await participant(id); if(!actor) return Response.json({error:"Login required"},{status:401}); if(!job) return Response.json({error:"Booking unavailable"},{status:404});
  if(!trackingStatuses.includes(job.status as typeof trackingStatuses[number])) return Response.json({enabled:false,locations:[]});
  const locations=await getDatabase().select({
    id:bookingLocations.id, booking:bookingLocations.booking, userId:bookingLocations.userId,
    role:user.role, latitude:bookingLocations.latitude, longitude:bookingLocations.longitude,
    accuracy:bookingLocations.accuracy, heading:bookingLocations.heading, speed:bookingLocations.speed,
    recordedAt:bookingLocations.recordedAt,
  }).from(bookingLocations).innerJoin(user,eq(user.id,bookingLocations.userId)).where(eq(bookingLocations.booking,id));
  return Response.json({enabled:true,locations});
}
async function handlePOST(request:Request,{params}:{params:Promise<{id:string}>}) {
  const id=(await params).id; if(!idSchema.safeParse(id).success) return Response.json({error:"Invalid booking"},{status:400});
  const {actor,job}=await participant(id); if(!actor) return Response.json({error:"Login required"},{status:401}); if(!job) return Response.json({error:"Booking unavailable"},{status:404});
  if(!trackingStatuses.includes(job.status as typeof trackingStatuses[number])) return Response.json({error:"Location sharing is unavailable for this booking stage."},{status:409});
  const parsed=trackingPoint.safeParse(await request.json().catch(()=>({}))); if(!parsed.success) return Response.json({error:"Invalid location"},{status:400});
  const p=parsed.data; const [saved]=await getDatabase().insert(bookingLocations).values({booking:id,userId:actor.id,latitude:String(p.latitude),longitude:String(p.longitude),accuracy:p.accuracy==null?null:String(p.accuracy),heading:p.heading==null?null:String(p.heading),speed:p.speed==null?null:String(p.speed),recordedAt:new Date()}).onConflictDoUpdate({target:[bookingLocations.booking,bookingLocations.userId],set:{latitude:String(p.latitude),longitude:String(p.longitude),accuracy:p.accuracy==null?null:String(p.accuracy),heading:p.heading==null?null:String(p.heading),speed:p.speed==null?null:String(p.speed),recordedAt:new Date()}}).returning();
  return Response.json({saved:{...saved,latitude:Number(saved.latitude),longitude:Number(saved.longitude)}});
}

export const GET = api("bookings/location","GET",handleGET);
export const POST = api("bookings/location","POST",handlePOST);

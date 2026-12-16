import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDatabase } from "@/db";
import { notifications } from "@/db/schema";
import { current } from "@/server/profile";
import { listNotifications } from "@/server/notifications";

export async function GET(request:Request) {
  const actor=await current();
  if (!actor) return Response.json({error:"Sign in required"},{status:401});
  const cursor=new URL(request.url).searchParams.get("cursor") ?? undefined;
  return Response.json(await listNotifications(actor.id,cursor));
}
export async function PATCH(request:Request) {
  const actor=await current();
  if (!actor) return Response.json({error:"Sign in required"},{status:401});
  const data=z.object({id:z.uuid().optional(),all:z.boolean().optional()}).safeParse(await request.json().catch(()=>({})));
  if (!data.success || (!data.data.id && !data.data.all)) return Response.json({error:"Invalid notification request"},{status:400});
  const db=getDatabase();
  await db.update(notifications).set({isRead:true,readAt:new Date()}).where(and(eq(notifications.userId,actor.id),data.data.all ? undefined : eq(notifications.id,data.data.id!)));
  return Response.json({saved:true});
}

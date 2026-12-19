import {AppError,report} from "./errors";
import { and, desc, eq, sql } from "drizzle-orm";
import { getDatabase } from "@/db";
import { notifications } from "@/db/schema";

type Tx = Parameters<Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]>[0];
export type NotificationInput = {
  userId:string; type:string; title:string; message:string;
  relatedBookingId?:string; data?:Record<string,string>;
};
export async function createNotification(tx:Tx, input:NotificationInput) {
  try {
    return await tx.transaction(async savepoint=>{
      const [row] = await savepoint.insert(notifications).values({
        userId:input.userId,type:input.type,title:input.title,message:input.message,
        relatedBookingId:input.relatedBookingId,data:input.data ?? {},
      }).onConflictDoNothing().returning();
      return row ?? null;
    });
  } catch(error) {
    report(new AppError("EXTERNAL_SERVICE_ERROR",503,"NOTIFICATION_WRITE_FAILED",undefined,error));
    return null;
  }
}
export async function listNotifications(userId:string, cursor?:string) {
  const db=getDatabase();
  const rows=await db.select().from(notifications).where(and(eq(notifications.userId,userId),cursor ? sql`${notifications.created} < ${new Date(cursor)}` : undefined)).orderBy(desc(notifications.created)).limit(30);
  const [{count}]=await db.select({count:sql<number>`count(*)`}).from(notifications).where(and(eq(notifications.userId,userId),eq(notifications.isRead,false)));
  return {rows,unread:Number(count)};
}

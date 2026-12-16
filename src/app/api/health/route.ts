import { getDatabase } from "@/db";
import { serviceCategories } from "@/db/schema";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await getDatabase().select({ id: serviceCategories.id }).from(serviceCategories).limit(1);
    return Response.json({ status: "ready" });
  } catch {
    console.error(JSON.stringify({ event: "database_readiness_failed" }));
    return Response.json({ status: "unavailable" }, { status: 503 });
  }
}

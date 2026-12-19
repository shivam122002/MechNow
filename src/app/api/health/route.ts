import { api } from "@/server/errors";
import { getDatabase } from "@/db";
import { serviceCategories } from "@/db/schema";

export const dynamic = "force-dynamic";

async function handleGET() {

    await getDatabase().select({ id: serviceCategories.id }).from(serviceCategories).limit(1);
    return Response.json({ status: "ready" });
}

export const GET = api("health","GET",handleGET);

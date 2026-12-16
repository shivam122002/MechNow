import { current, canAccept } from "@/server/profile";
export async function POST() {
  const actor = await current();
  if (!actor || actor.role !== "MECHANIC" || !(await canAccept(actor.id)))
    return Response.json({ error: "Approval required" }, { status: 403 });
  return Response.json(
    { error: "Booking dispatch is not available yet." },
    { status: 503 },
  );
}

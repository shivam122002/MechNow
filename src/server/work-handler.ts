import { current } from "@/server/profile";
import { updateWork } from "@/server/work";
export async function handle(request: Request, accept = false) {
  const actor = await current();
  if (
    actor?.role !== "MECHANIC" ||
    request.headers.get("origin") !== new URL(request.url).origin
  )
    return Response.json({ error: "Access denied" }, { status: 403 });
  const form = await request.formData().catch(() => null);
  if (!form) return Response.json({ error: "Invalid form" }, { status: 400 });
  if (accept) {
    form.set("action", "advance");
    form.set("status", "REQUESTED");
  }
  return updateWork(actor.id, form);
}

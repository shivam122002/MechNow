import { current } from "@/server/profile";
import { readForm, runOperation } from "@/server/operation";
import { updateWork } from "@/server/work";
export function handle(request: Request, accept = false) {
  return runOperation(() => submit(request, accept));
}
async function submit(request: Request, accept: boolean) {
  const actor = await current();
  if (!actor) return Response.json({ error: "Login required" }, { status: 401 });
  if (
    actor?.role !== "MECHANIC" ||
    request.headers.get("origin") !== new URL(request.url).origin
  )
    return Response.json({ error: "Access denied" }, { status: 403 });
  if(Number(request.headers.get("content-length"))>1100000)
    return Response.json({error:"Use an image up to 1 MB."},{status:413});
  const form = await readForm(request, ["types"],accept?[]:["photo"]);
  if (!form) return Response.json({ error: "Invalid form" }, { status: 400 });
  if (accept) {
    form.set("action", "advance");
    form.set("status", "REQUESTED");
  }
  return updateWork(actor.id, form);
}

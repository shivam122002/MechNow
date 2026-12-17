import { redirect } from "next/navigation";
import { current } from "./profile";

type Actor = NonNullable<Awaited<ReturnType<typeof current>>>;
export function dashboard(role: Actor["role"]) {
  return "/" + role.toLowerCase() + "/dashboard";
}

export function safeNext(value: unknown) {
  if (typeof value === "string" && /^\/(?:customer|mechanic)\/bookings\/[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value)) return value;
  return typeof value === "string" && value.length <= 2048 &&
    /^\/(?:dashboard|portal\/(?:customer|mechanic|admin)|(?:customer|mechanic|admin)\/[a-z-]+)(?:\?[^#\\\s]*)?$/.test(value)
    ? value : "/dashboard";
}

export async function requirePage(path: string, query: Record<string,string> = {}, role?: Actor["role"]) {
  const actor = await current();
  if (!actor) {
    const params = new URLSearchParams();
    for (const [key,value] of Object.entries(query)) {
      if (typeof value === "string" && !/token|password|secret|code/i.test(key)) params.set(key,value);
    }
    const next = safeNext(path + (params.size ? "?" + params : ""));
    redirect("/login?next=" + encodeURIComponent(next));
  }
  if (role && actor.role !== role) redirect(dashboard(actor.role));
  return actor;
}

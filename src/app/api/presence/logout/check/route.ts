import { NextResponse } from "next/server";
import { current } from "@/server/profile";
import { logoutState } from "@/server/logout-protection";
export async function GET() {
  const actor = await current();
  if (!actor) return NextResponse.json({ allowed: true, state: "NONE" });
  const state = await logoutState(actor);
  const blocked = state.blocked[0];
  return NextResponse.json({ allowed: !blocked, role: actor.role, state: blocked ? "BLOCKED" : state.pending.length ? "PENDING" : "NONE", count: state.pending.length, bookingId: blocked?.id ?? null });
}

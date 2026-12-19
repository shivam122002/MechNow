import { api } from "@/server/errors";
import { NextResponse } from "next/server";
import { and, eq, gt, sql } from "drizzle-orm";
import { getDatabase } from "@/db";
import { profiles } from "@/db/schema";
import { session } from "@/db/auth";
import { current } from "@/server/profile";
import { logoutState } from "@/server/logout-protection";

/** Marks a mechanic unavailable before Better Auth revokes the browser session. */
async function handlePOST() {
  const actor = await current();
  if (!actor) return NextResponse.json({ ok: true, offline: false });
  const state = await logoutState(actor);
  if (state.blocked.length) return NextResponse.json({ ok: false, error: "Logout is unavailable while an accepted service is active.", bookingId: state.blocked[0].id }, { status: 409 });
  if (actor.role !== "MECHANIC") return NextResponse.json({ ok: true, offline: false });
  const db = getDatabase();
  const active = await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(session)
    .where(and(eq(session.userId, actor.id), gt(session.expiresAt, new Date())));
  // The current session is included. Keep availability when another device is active.
  const activeSessions = active[0]?.count ?? 0;
  if (activeSessions <= 1) {
    await db.update(profiles).set({ online: false }).where(eq(profiles.id, actor.id));
  }
  return NextResponse.json({ ok: true, offline: activeSessions <= 1, activeSessions }, { headers: { "cache-control": "no-store" } });
}

export const POST = api("presence/logout","POST",handlePOST);

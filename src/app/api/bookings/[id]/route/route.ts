import { api } from "@/server/errors";
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { bookingLocations, bookings } from "@/db/schema";
import { getDatabase } from "@/db";
import { current } from "@/server/profile";
import { serverEnv } from "@/lib/env";

const ACTIVE = new Set(["ACCEPTED", "ON_THE_WAY", "ARRIVED", "ESTIMATE_PENDING", "ESTIMATE_APPROVED", "SERVICE_IN_PROGRESS"]);
const number = (value: string) => Number.isFinite(Number(value)) && Math.abs(Number(value)) <= 180;

async function handleGET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const actor = await current();
  if (!actor) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await params;
  const db = getDatabase();
  const [booking] = await db.select({ id: bookings.id, owner: bookings.owner, mechanic: bookings.mechanic, status: bookings.status }).from(bookings).where(eq(bookings.id, id));
  if (!booking) return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  if (booking.owner !== actor.id && booking.mechanic !== actor.id) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (!ACTIVE.has(booking.status)) return NextResponse.json({ available: false, reason: "Tracking is not active" });
  const points = await db.select({ userId: bookingLocations.userId, latitude: bookingLocations.latitude, longitude: bookingLocations.longitude, recordedAt: bookingLocations.recordedAt }).from(bookingLocations).where(eq(bookingLocations.booking, id));
  const customer = points.find(point => point.userId === booking.owner);
  const mechanic = points.find(point => point.userId === booking.mechanic);
  if (!customer || !mechanic || !number(customer.latitude) || !number(customer.longitude) || !number(mechanic.latitude) || !number(mechanic.longitude)) return NextResponse.json({ available: false, reason: "Both participant locations are required" });
  const base = serverEnv.OSRM_URL?.replace(/\/$/, "");
  if (!base) return NextResponse.json({ available: false, reason: "Routing provider is not configured" });
  const url = `${base}/route/v1/driving/${encodeURIComponent(customer.longitude)},${encodeURIComponent(customer.latitude)};${encodeURIComponent(mechanic.longitude)},${encodeURIComponent(mechanic.latitude)}?overview=full&geometries=geojson&steps=false`;
  try {
    const response = await fetch(url, { headers: { accept: "application/json" }, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!response.ok) return NextResponse.json({ available: false, reason: "Routing provider unavailable" });
    const data = await response.json() as { code?: string; routes?: Array<{ geometry?: { type: "LineString"; coordinates: [number, number][] }; distance?: number; duration?: number }> };
    const route = data.routes?.[0];
    if (data.code !== "Ok" || !route?.geometry?.coordinates?.length) return NextResponse.json({ available: false, reason: "No road route found" });
    return NextResponse.json({ available: true, geometry: route.geometry, distanceMeters: route.distance ?? null, durationSeconds: route.duration ?? null });
  } catch {
    return NextResponse.json({ available: false, reason: "Routing provider unavailable" });
  }
}

export const GET = api("bookings/route","GET",handleGET);

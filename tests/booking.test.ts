// @vitest-environment node
import { expect, it } from "vitest";
import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@/db/schema";
import { transition, changeBooking, cancellable } from "@/server/booking";

const customer = { role: "CUSTOMER", id: "owner" } as const;
const mechanic = { role: "MECHANIC", id: "assigned", online: true } as const;
const quote = { estimate: "700", scope: "Replace belt" };
const pending = "ESTIMATE_PENDING";

it.each(cancellable)("requires a reason to cancel %s", status => {
  const fields = { status, action: "cancel" };
  expect(transition(status, 0, customer, {...fields, reason:"  "}).status).toBe(400);
  expect(transition(status, 0, customer, {...fields, reason:"Plans changed"}).status).toBe("CANCELLED");
});

it.each(["SERVICE_IN_PROGRESS","COMPLETED","CANCELLED"] as const)("blocks cancellation at %s", status => {
  expect(transition(status,0,customer,{status,action:"cancel",reason:"Changed"}).status).toBe(409);
});

it("rejects skipped stages, invalid quotes and unauthorized approval", () => {
  expect(transition("ACCEPTED",0,mechanic,{action:"advance",status:"ARRIVED",...quote}).status).toBe(409);
  expect(transition("ARRIVED",0,mechanic,{action:"advance",status:"ARRIVED",...quote,estimate:"-1"}).status).toBe(400);
  expect(transition(pending,0,mechanic,{action:"approve",status:pending}).status).toBe(409);
  expect(transition("ESTIMATE_APPROVED",0,mechanic,{action:"advance",status:"ESTIMATE_APPROVED",...quote}).status).toBe(409);
});

it("rejects stale decisions even when the revised price matches", () => {
  const fields = {status:pending,action:"rejectEstimate"};
  expect(transition(pending,0,customer,fields).status).toBe(400);
  expect(transition(pending,0,customer,{...fields,reason:"Wrong part"}).status).toBe("ARRIVED");
  expect(transition("ARRIVED",1,mechanic,{status:"ARRIVED",action:"advance",...quote,round:"1"}).status).toBe(pending);
  expect(transition(pending,1,customer,{status:pending,action:"approve",round:"0"}).status).toBe(409);
});

it.runIf(process.env.MECHNOW_BOOKING_TEST === "1")("persists decisions on isolated PostgreSQL tables",async () => {
  const client = new Client({connectionString: process.env.DATABASE_URL,connectionTimeoutMillis:3000});
  await client.connect();
  try {
    await client.query("create temp table bookings (like public.bookings including defaults)");
    await client.query("create temp table notifications (like public.notifications including defaults including indexes)");
    await client.query("create temp table admin_audit (like public.admin_audit including defaults)");
    await client.query("set search_path to pg_temp");
    const db = drizzle(client,{schema});
    const [row] = await db.insert(schema.bookings).values({
      owner:customer.id,mechanic:mechanic.id,registration:"TEST",business:"Test",
      service:"Repair",address:"Test",problem:"Test",
    }).returning();
    const act = (actor: Parameters<typeof changeBooking>[1],status:string,action:string,extra={}) =>
      db.transaction(tx=>changeBooking(tx,actor,{id:row.id,status,action,...extra})).then(r=>r.status);
    expect(await act({...mechanic,id:"other"},"REQUESTED","advance")).toBe(404);
    for(const status of ["REQUESTED","ACCEPTED","ON_THE_WAY"])
      expect(await act(mechanic,status,"advance")).toBe(200);
    expect(await act(mechanic,"ARRIVED","advance",quote)).toBe(200);
    expect(await act(customer,pending,"rejectEstimate",{reason:"Wrong part"})).toBe(200);
    expect(await act(mechanic,"ARRIVED","advance",{...quote,scope:"Replace filter",round:"1"})).toBe(200);
    expect(await act(customer,pending,"approve")).toBe(409);
    expect(await act(customer,pending,"approve",{round:"1",amount:"1"})).toBe(200);
    expect(await act(customer,pending,"approve",{round:"1"})).toBe(409);
    for(const status of ["ESTIMATE_APPROVED","SERVICE_IN_PROGRESS"])
      expect(await act(mechanic,status,"advance",{round:"1"})).toBe(200);
    expect(await db.select().from(schema.bookings)).toMatchObject([{status:"COMPLETED",estimate:700}]);
    const history = await db.select().from(schema.audit).orderBy(schema.audit.created);
    expect(history).toHaveLength(9);
    expect(history[3].note).toContain("Replace belt");
    expect(history[4]).toMatchObject({actor:"owner",action:"ESTIMATE_REJECTED",note:"Wrong part"});
    expect(history[5].note).toContain("Replace filter");
    const [second] = await db.insert(schema.bookings).values({
      owner:customer.id,mechanic:mechanic.id,registration:"TEST",business:"Test",
      service:"Repair",address:"Test",problem:"Test",
    }).returning();
    const cancel = {id:second.id, reason:"No longer needed"};
    expect(await act(customer,"REQUESTED","cancel",cancel)).toBe(200);
    expect(await act(mechanic,"REQUESTED","advance",{id:second.id})).toBe(409);
    const events = await db.select().from(schema.audit);
    expect(events.find(event=>event.target===second.id)).toMatchObject({
      actor:customer.id, action:"CANCELLED", note:cancel.reason, created:expect.any(Date),
    });
  } finally {
    await client.end();
  }
});

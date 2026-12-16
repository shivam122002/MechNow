// @vitest-environment node
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@/db/schema";
import { POST as admin } from "@/app/api/admin/route";
import { POST as profile } from "@/app/api/profile/route";
import { record, related } from "@/server/admin";

const { current, database } = vi.hoisted(() => ({ current: vi.fn(), database: vi.fn() }));
vi.mock("@/server/profile", () => ({current}));
vi.mock("@/db", () => ({getDatabase: database}));

const origin = "http://localhost";
const reason = "Verified workshop registration against submitted documents";
function post(fields: Record<string,string>, route = admin, source = origin) {
  return route(new Request(origin + (route === admin ? "/api/admin" : "/api/profile"), {
    method:"POST", headers:{origin:source}, body:new URLSearchParams(fields),
  }));
}
const decide = (id:string, decision:string, note = reason, expectedState?:string) =>
  post({id,decision,note,...(expectedState ? {expectedState} : {})},profile);
const suspend = {entity:"customers",action:"SUSPEND",id:"driver",note:"Investigating reported account misuse"};

beforeEach(() => current.mockResolvedValue({id:"operator",role:"ADMIN"}));
it.each(["CUSTOMER","MECHANIC",null])("denies privileged writes from %s",async role => {
  current.mockResolvedValue(role ? {role,id:"driver"} : null);
  expect((await post(suspend)).status).toBe(role ? 403 : 401);
  expect((await decide("garage","APPROVED")).status).toBe(role ? 403 : 401);
});
it("rejects cross-origin administration",async () => {
  expect((await post(suspend,admin,"https://example.invalid")).status).toBe(403);
});

describe.runIf(process.env.MECHNOW_ADMIN_TEST === "1")("temporary PostgreSQL admin workflows",()=>{
  const client = new Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:3000});
  const db = drizzle(client,{schema});
  let booking: string;
  beforeAll(async ()=>{
    if (!process.env.DATABASE_URL || !["localhost","127.0.0.1"].includes(new URL(process.env.DATABASE_URL).hostname))
      throw new Error("Use a local test database");
    await client.connect();
    await client.query("set search_path to pg_temp");
    for (const table of ["auth_user","auth_session","profiles","verification_decisions","restrictions",
      "admin_audit","bookings","complaints","service_categories","reviews","vehicles"]) {
      await client.query(`create temp table ${table} (like public.${table} including defaults including indexes)`);
    }
    database.mockReturnValue(db);
    await db.insert(schema.user).values(["operator","driver","garage","mobile","solo"].map(id=>({
      id,name: id === "driver" ? "Test Driver" : "Test " + id,email:id+"@example.invalid",
      emailVerified:true,role:id==="operator"?"ADMIN" as const:id==="driver"?"CUSTOMER" as const:"MECHANIC" as const,
    })));
    for(const id of ["garage","mobile","solo"]) await db.insert(schema.profiles).values({
      id,state:"PENDING_VERIFICATION",step:8,submitted:new Date(),
      data:{business:"Test "+id,location:"Pune",services:"Oil Change",vehicles:"Car",years:"6"},
    });
    const [job] = await db.insert(schema.bookings).values({
      owner:"driver",mechanic:"garage",registration:"TEST001",business:"Test garage",service:"Oil Change",
      address:"Test lane, Pune",problem:"Oil warning light",status:"COMPLETED",completed:new Date(),
    }).returning();
    booking = job.id;
  });
  afterAll(async ()=>{await client.end()});

  it("reviews, approves, suspends and reactivates offline, rejecting stale decisions",async ()=>{
    expect((await decide("garage","SUSPENDED")).status).toBe(409);
    expect((await decide("driver","APPROVED")).status).toBe(403);
    expect((await decide("garage","UNDER_REVIEW")).status).toBe(200);
    expect((await decide("garage","APPROVED")).status).toBe(200);
    expect((await decide("garage","SUSPENDED"," ")).status).toBe(400);
    await client.query("update profiles set online=true where id='garage'");
    expect((await decide("garage","SUSPENDED","Insurance expired")).status).toBe(200);
    expect((await decide("garage","APPROVED",reason,"UNDER_REVIEW")).status).toBe(409);
    expect((await decide("garage","APPROVED","Replacement insurance verified","SUSPENDED")).status).toBe(200);
    expect(await record("mechanics","garage")).toMatchObject({availability:"Offline",status:"APPROVED"});
    const {history} = await related("mechanics","garage");
    expect(history.map(h=>h.action)).toEqual(["REACTIVATED","SUSPENDED","APPROVED","UNDER_REVIEW"]);
    expect(history.every(h=>h.actor==="Test operator" && h.created && h.note)).toBe(true);
    expect((await db.select().from(schema.decisions)).filter(d=>d.applicant==="garage")).toHaveLength(4);
  });
  it("returns applications for information or rejects with a reason",async ()=>{
    expect((await decide("mobile","DRAFT","Upload a legible certificate")).status).toBe(200);
    expect((await related("applications","mobile")).history[0].action).toBe("INFORMATION_REQUESTED");
    expect((await decide("solo","REJECTED"," ")).status).toBe(400);
    expect((await decide("solo","REJECTED","Registration mismatch")).status).toBe(200);
    expect(await record("applications","solo")).toMatchObject({status:"REJECTED",note:"Registration mismatch"});
  });
  it("revokes customer sessions and prevents duplicate suspension",async ()=>{
    await db.insert(schema.session).values({id:"s",userId:"driver",token:"fixture",expiresAt:new Date(Date.now()+60000)});
    expect((await post({...suspend,note:""})).status).toBe(400);
    expect((await post(suspend)).status).toBe(200);
    expect(await db.select().from(schema.session)).toHaveLength(0);
    expect((await post(suspend)).status).toBe(400);
    expect((await post({...suspend,action:"REACTIVATE",note:"Investigation closed"})).status).toBe(200);
    expect((await related("customers","driver")).history).toHaveLength(2);
  });
  it("opens a complaint from a booking and preserves the resolution through closure",async ()=>{
    const entity = "complaints";
    const note = "Oil leak reported after repair";
    const opened = await post({id:booking,entity,action:"OPEN",note});
    expect(opened.status).toBe(200);
    const {target:id} = await opened.json();
    expect(await record(entity,id)).toMatchObject({booking,description:note,status:"OPEN"});
    const change = (action:string,note:string)=>post({entity,id,action,note});
    expect((await change("RESOLVED","Skipping review")).status).toBe(409);
    expect((await change("UNDER_REVIEW","Contacted workshop")).status).toBe(200);
    expect((await change("RESOLVED","Workshop replaced seal")).status).toBe(200);
    expect((await change("CLOSED","Driver confirmed repair")).status).toBe(200);
    expect((await change("UNDER_REVIEW","Reopen case")).status).toBe(409);
    expect(await record(entity,id)).toMatchObject({status:"CLOSED",resolution:"Workshop replaced seal"});
    expect((await related(entity,id)).history).toHaveLength(4);
  });
  it("creates and edits categories without duplicate names or invalid references",async ()=>{
    const category = {entity:"services",action:"SAVE",types:"Car",name:"Brake inspection",active:"yes",note:"Add safety check"};
    const result = await post(category);
    expect(result.status).toBe(200);
    const {target:id} = await result.json();
    expect((await post({...category,name:" BRAKE   inspection "})).status).toBe(409);
    expect((await post({...category,types:"Train"})).status).toBe(400);
    expect((await post({...category,id:"bad"})).status).toBe(400);
    expect((await post({...category,id,description:"Inspect pads and discs"})).status).toBe(200);
    expect((await post({...category,name:"Wheel alignment"})).status).toBe(200);
    expect((await post({...category,id,name:"wheel alignment"})).status).toBe(409);
    expect(await record("services",id)).toMatchObject({description:"Inspect pads and discs"});
    expect((await related("services",id)).history).toHaveLength(2);
  });
});

// @vitest-environment node
import { expect, it, vi } from "vitest";
import { Client } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import * as schema from "@/db/schema";
import { updateWork } from "@/server/work";
import { POST } from "@/app/api/profile/route";
import { baseAddress, coverage, parseArea } from "@/lib/service-area";
import { bookingLabel } from "@/lib/booking-label";

const getDatabase = vi.hoisted(() => vi.fn());
vi.mock("@/db", () => ({getDatabase}));
vi.mock("@/server/profile", () => ({current: async () => ({id:"new", role:"MECHANIC"})}));

const area = {address:"7 Test Road",location:"Pune",radius:"10",doorstep:"No"};
function form(values: Record<string,string | undefined>) {
  const body = new FormData();
  for (const [key,value] of Object.entries(values)) if (value !== undefined) body.set(key,value);
  return body;
}

it("distinguishes a legacy base from a vehicle and from city-only records", () => {
  expect(baseAddress({...area,detail:"Old",type:"Workshop / Garage"})).toBe(area.address);
  expect(baseAddress({address:null,type:"Individual Mechanic",detail:" Base "})).toBe("Base");
  expect(baseAddress({type:"Mobile Mechanic",detail:"Van",location:"Pune"})).toBe("");
  expect(baseAddress({location:"Pune",detail:"Unknown"})).toBe("");
  expect(coverage({location:null,radius:null})).toBe("Service area not set");
  expect(coverage({location:"Pune",radius:null})).toBe("Pune");
  expect(bookingLabel(null," · Car · · ","  ","null","MH01")).toBe("Car · MH01");
  expect(bookingLabel(undefined,null)).toBe("");
});

it.each([{address:" "},{location:", "},{radius:"201"},{radius:"1.5"},{point:"91,0"}])("rejects invalid fields %j", invalid => {
  expect(parseArea({},form({...area,...invalid})).error).toBeTruthy();
});

it("requires confirmation before changing a GPS-backed location", () => {
  const saved = {...area,point:"18,73"};
  expect(parseArea(saved,form({...area,location:"New city"})).error).toContain("confirm");
  expect(parseArea(saved,form({...area,point:"19,74"})).error).toContain("confirm");
  expect(parseArea(saved,form({...area,radius:"20"})).values?.point).toBe(saved.point);
});

it.runIf(process.env.MECHNOW_BOOKING_TEST === "1")("round trips new and legacy profiles through the PostgreSQL write paths",async () => {
  const client = new Client({connectionString:process.env.DATABASE_URL,connectionTimeoutMillis:3000});
  await client.connect();
  try {
    await client.query("create temp table profiles (like public.profiles including defaults including indexes)");
    await client.query("set search_path to pg_temp");
    const db = drizzle(client,{schema});
    getDatabase.mockReturnValue(db);
    const legacy = {type:"Workshop / Garage",detail:area.address,address:null,location:"Pune",radius:"10",point:"18,73"};
    await client.query("insert into profiles(id,state,step,data) values ('new','DRAFT',5,'{}'), ('old','APPROVED',8,$1)",[legacy]);
    const load = async (id:string) => (await client.query("select data from profiles where id=$1",[id])).rows[0].data;
    const origin = "http://localhost";
    const submit = (address:string) => POST(new Request(origin+"/api/profile",{
      method:"POST",headers:{origin},body:form({...area,address,step:"5",point:"18,73"}),
    }));
    expect((await submit(" ")).status).toBe(400);
    expect((await submit(area.address)).status).toBe(200);
    expect(await load("new")).toMatchObject({address:area.address,point:"18,73",location:"Pune",radius:"10"});
    expect(baseAddress(await load("old"))).toBe(area.address);
    const save = (changes:Record<string,string>) => updateWork("old",form({...area,action:"area",revision:"0",point:"",...changes}));
    expect((await save({address:" "})).status).toBe(400);
    expect(await load("old")).toEqual(legacy);
    expect((await save({radius:"25"})).status).toBe(200);
    expect(await load("old")).toEqual({...legacy,...area,radius:"25"});
    expect((await save({radius:"30"})).status).toBe(409);
  } finally {
    await client.end();
  }
});

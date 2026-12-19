// @vitest-environment node
import { randomUUID } from "node:crypto";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { POST as settle } from "@/app/api/payment/route";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { expect, it, vi } from "vitest";
import { POST as accept } from "@/app/api/bookings/accept/route";
import { POST as customer } from "@/app/api/customer/route";
import { updateWork, workload } from "@/server/work";
import { discover } from "@/server/customer";
import { pageNumber, searchFilters, batches, batchSize } from "@/server/queries";
import { readForm } from "@/server/operation";
import * as schema from "@/db/schema";

const { database, actor } = vi.hoisted(()=>({database:vi.fn(),actor:vi.fn()}));
vi.mock("@/db",()=>({getDatabase:database}));
vi.mock("@/server/profile",async importOriginal=>({
  ...await importOriginal<typeof import("@/server/profile")>(),current:actor,
}));

const origin = "http://localhost";
function request(values:Record<string,string>) {
  return new Request(origin,{method:"POST",headers:{origin},body:new URLSearchParams(values)});
}

it("validates pagination, duplicate fields and discovery filters",async ()=>{
  expect(pageNumber("23")).toBe(23);
  for(const n of ["2x","-2","1e6",["3"],"999999999"]) expect(pageNumber(n)).toBe(1);
  for(const q of [{range:"Infinity"},{rating:"bad"},{type:"Jet"},{location:["A","B"]}])
    expect(searchFilters.safeParse(q).success).toBe(false);
  const duplicate = request({id:"a"});
  expect(await readForm(new Request(origin,{method:"POST",body:new URLSearchParams("id=a&id=b")}))).toBeNull();
  expect((await readForm(duplicate))?.get("id")).toBe("a");
  expect(await readForm(new Request(origin,{method:"POST",body:"bad"}))).toBeNull();
  const first = Array.from({length:batchSize},(_,i)=>String(i));
  expect(await batches(async after=>after ? ["last"] : first,x=>x)).toEqual([...first,"last"]);
});

it.runIf(process.env.MECHNOW_RACE_TEST==="1")("serializes duplicate requests and rolls back incomplete changes",async ()=>{
  const connectionString = process.env.DATABASE_URL;
  if(!connectionString || !["localhost","127.0.0.1"].includes(new URL(connectionString).hostname))
    throw new Error("Use a local PostgreSQL database");
  const name = "mechnow_test_"+randomUUID().replaceAll("-","");
  const pool = new Pool({connectionString,max:5,options:"-c search_path="+name,connectionTimeoutMillis:3000});
  let created = false;
  try {
    await pool.query("create schema "+name);
    created = true;
    expect((await pool.query("select current_schema() as active")).rows[0].active).toBe(name);
    const migrations=readMigrationFiles({migrationsFolder:"drizzle/migrations"});
    for(const migration of migrations){
      for(const statement of migration.sql){
        await pool.query(statement.replaceAll('"public".',name+"."));
      }
    }
    expect(migrations.length).toBeGreaterThanOrEqual(12);
    const db = drizzle(pool,{schema});
    database.mockReturnValue(db);
    for(const id of ["owner","other","assigned","rival"]) {
      const mechanic = ["assigned","rival"].includes(id);
      await db.insert(schema.user).values({id,name:id,email:id+"@example.invalid",role:mechanic?"MECHANIC":"CUSTOMER",emailVerified:true});
      await db.insert(schema.profiles).values({id,state:mechanic?"APPROVED":"COMPLETE",online:mechanic,
        data:{business:id,services:"Oil Change",vehicles:"Car",location:"Pune",point:"18,73",radius:"10"}});
    }
    await expect(pool.query("insert into vehicles(owner,registration,model) values ('missing','BAD1','test')")).rejects.toMatchObject({code:"23503"});
    const [car] = await db.insert(schema.vehicles).values({owner:"owner",registration:"TEST123",model:"Model",type:"Car"}).returning();
    const book = (servicePoint="18,73")=>customer(request({action:"book",id:car.id,mechanic:"assigned",service:"Oil Change",address:"Test Road",servicePoint,confirmPin:"yes",
      problem:"Oil warning",owner:"other",role:"ADMIN",status:"PAYMENT_COMPLETED",estimate:"1"}));
    actor.mockResolvedValue({id:"other",role:"CUSTOMER"});
    expect((await book()).status).toBe(404);
    actor.mockResolvedValue({id:"owner",role:"CUSTOMER"});
    expect((await customer(request({action:"add",type:"Car",model:"Test",make:"Test",registration:"----"}))).status).toBe(400);
    expect((await book("19,75")).status).toBe(400);
    await pool.query("alter table notifications add constraint simulate_notification_failure check(false)");
    expect((await Promise.all([book(),book()])).map(r=>r.status).sort()).toEqual([200,409]);
    expect(await db.select().from(schema.notifications)).toHaveLength(0);
    await pool.query("alter table notifications drop constraint simulate_notification_failure");
    expect((await workload("assigned")).requests[0].job).toMatchObject({address:null,servicePoint:null});
    const jobs = await db.select().from(schema.bookings);
    expect(jobs).toMatchObject([{owner:"owner",mechanic:"assigned",status:"REQUESTED",estimate:null}]);
    const id = jobs[0].id;
    await expect(pool.query("update bookings set mechanic='missing'")).rejects.toMatchObject({code:"23503"});
    await expect(pool.query("update bookings set owner='missing'")).rejects.toMatchObject({code:"23503"});
    await expect(pool.query("update bookings set vehicle=gen_random_uuid()")).rejects.toMatchObject({code:"23503"});
    actor.mockResolvedValue({id:"assigned",role:"MECHANIC"});
    const rival = new FormData();
    for(const [key,value] of Object.entries({id,action:"advance",status:"REQUESTED"})) rival.set(key,value);
    const take = ()=>accept(request({id,mechanic:"rival",status:"COMPLETED"}));
    const results = await Promise.all([take(),take(),updateWork("rival",rival)]);
    expect(results.map(r=>r.status).sort()).toEqual([200,404,409]);
    expect(pool.totalCount).toBeGreaterThan(1);
    expect((await workload("assigned")).active[0].job).toMatchObject({address:"Test Road",servicePoint:"18,73"});
    expect(await db.select().from(schema.bookings)).toMatchObject([{status:"ACCEPTED",mechanic:"assigned"}]);
    expect((await db.select().from(schema.audit)).filter(row=>row.action==="ACCEPTED")).toHaveLength(1);
    await pool.query("alter table admin_audit add constraint simulate_failure check(action <> 'ON_THE_WAY')");
    rival.set("status","ACCEPTED");
    await expect(updateWork("assigned",rival)).rejects.toMatchObject({cause:{code:"23514"}});
    expect(await db.select().from(schema.bookings)).toMatchObject([{status:"ACCEPTED"}]);
    rival.set("status","PAYMENT_COMPLETED");
    expect((await updateWork("assigned",rival)).status).toBe(409);
    const pay=()=>settle(request({id,action:"pay",amount:"1"}));
    await pool.query("update bookings set status='COMPLETED',estimate=500,completed=now()");
    actor.mockResolvedValue({id:"other",role:"CUSTOMER"});
    expect((await pay()).status).toBe(403);
    actor.mockResolvedValue({id:"owner",role:"CUSTOMER"});
    await pool.query("insert into mechanic_earnings(booking,mechanic,gross,platform_fee,net) values ($1,'assigned',1,0,1)",[id]);
    expect((await pay()).status).toBe(409);
    expect(await db.select().from(schema.payments)).toHaveLength(0);
    expect(await db.select().from(schema.bookings)).toMatchObject([{status:"COMPLETED"}]);
    await pool.query("delete from mechanic_earnings where booking=$1",[id]);
    await pool.query("insert into payments(booking,amount,idempotency_key) values ($1,1,'fixture')",[id]);
    expect((await pay()).status).toBe(409);
    expect(await db.select().from(schema.earnings)).toHaveLength(0);
    await pool.query("update payments set amount=500 where booking=$1",[id]);
    expect((await Promise.all([pay(),pay()])).map(r=>r.status).sort()).toEqual([200,409]);
    expect(await db.select().from(schema.payments)).toMatchObject([{amount:500,status:"SUCCEEDED",actor:"owner"}]);
    expect(await db.select().from(schema.earnings)).toMatchObject([{gross:500,platformFee:50,net:450,mechanic:"assigned"}]);
    expect(await db.select().from(schema.bookings)).toMatchObject([{status:"PAYMENT_COMPLETED"}]);
    await db.insert(schema.reviews).values({booking:id,rating:4,comment:"Clear explanation"});
    expect((await workload("assigned")).completed[0].job).toMatchObject({address:null,servicePoint:null});
    const resultsPage = await discover({location:"Pune"});
    expect(resultsPage).toHaveLength(2);
    expect(resultsPage.find(row=>row.id==="assigned")).toMatchObject({
      reviewCount:1,average:4,ratings:[{rating:4,comment:"Clear explanation"}],
    });
  } finally {
    try {
      if (created && /^mechnow_test_[a-f0-9]{32}$/.test(name)) await pool.query("drop schema "+name+" cascade");
    } finally { await pool.end(); }
  }
},20000);

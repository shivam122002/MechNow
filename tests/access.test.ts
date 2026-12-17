// @vitest-environment node
import { expect, it, vi } from "vitest";
import { PgDialect } from "drizzle-orm/pg-core";
import { requirePage, safeNext } from "@/server/access";
import { GET, POST } from "@/app/api/admin/route";
import { POST as customer } from "@/app/api/customer/route";
import { handle } from "@/server/work-handler";

const { session, db } = vi.hoisted(() => ({ session: vi.fn(), db: vi.fn() }));
vi.mock("@/server/profile", () => ({ current: session, eligible: undefined }));
vi.mock("@/db", () => ({ getDatabase: db }));
vi.mock("next/navigation", () => ({ redirect: (url: string) => { throw new Error(url); } }));

const origin = "http://localhost";
const request = () => new Request(origin + "/api/admin?key=identity&id=test", {headers:{origin}});
it("preserves a protected destination without forwarding secrets", async () => {
  session.mockResolvedValue(null);
  await expect(requirePage("/customer/find",{service:"Oil",token:"secret"})).rejects.toThrow(/^\/login\?next=%2Fcustomer%2Ffind%3Fservice%3DOil$/);
  for (const route of [GET,POST,customer,handle]) expect((await route(request())).status).toBe(401);
});
it.each(["//example.org","/\\example.org","/login","/customer/../api","javascript:alert(1)",["/dashboard"]])("rejects unsafe next %j", value => {
  expect(safeNext(value)).toBe("/dashboard");
});
it.each(["CUSTOMER","MECHANIC","ADMIN"] as const)("allows %s and redirects cross-role requests",async role => {
  const actor = {role,id:"self"};
  session.mockResolvedValue(actor);
  const home = "/" + role.toLowerCase() + "/dashboard";
  expect(await requirePage(home,{},role)).toEqual(actor);
  const other = role === "CUSTOMER" ? "MECHANIC" : "CUSTOMER";
  await expect(requirePage("/"+other.toLowerCase()+"/dashboard",{},other)).rejects.toThrow(home);
  if(role !== "ADMIN"){
    expect((await GET(request())).status).toBe(403);
    expect((await POST(request())).status).toBe(403);
  }
  if(role !== "MECHANIC") expect((await handle(request())).status).toBe(403);
  if(role !== "CUSTOMER") expect((await customer(request())).status).toBe(403);
});
it.each(["cancel","approve","review"])("conceals another customer's booking on %s", async action => {
  session.mockResolvedValue({id:"self",role:"CUSTOMER"});
  const id = "aa51a091-f82d-4286-a45e-9df752789c71";
  const where = vi.fn().mockResolvedValueOnce([{}]).mockReturnValueOnce(action === "review" ? [] : {for: async () => []});
  const tx = {select:()=>({from:()=>({where})}),update:vi.fn(),insert:vi.fn()};
  db.mockReturnValue({...tx,transaction:(fn: (t:typeof tx)=>unknown)=>fn(tx)});
  const response = await customer(new Request(origin+"/api/customer",{
    method:"POST",headers:{origin},body:new URLSearchParams({id,action,owner:"someone-else"})
  }));
  expect(response.status).toBe(404);
  const query = new PgDialect().sqlToQuery(where.mock.calls[1][0]);
  expect(query.params).toEqual(["self",id]);
  expect(query.sql).toContain(" and ");
  expect(tx.update).not.toHaveBeenCalled();
  expect(tx.insert).not.toHaveBeenCalled();
});
it("retains an assigned mechanic job destination for the server guard",()=>{
  const target="/mechanic/bookings/11111111-2222-4333-8444-555555555555";
  expect(safeNext(target)).toBe(target);
});

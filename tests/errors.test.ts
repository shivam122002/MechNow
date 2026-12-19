// @vitest-environment node
import {afterEach,expect,it,vi} from "vitest";
import {api,classify} from "@/server/errors";
import {verifyCapture} from "@/server/verify-capture";
import {createNotification} from "@/server/notifications";
import {z} from "zod";

afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();});

it.each([400,401,403,404,409,413,429,503])("normalizes HTTP %i",async status=>{
  const response=await api("customer","GET",async()=>Response.json({error:"Check your details"},{status}))();
  const data=await response.json();
  expect(response.status).toBe(status);
  expect(data.success).toBe(false);
  expect(data.correlationId).toEqual(response.headers.get("X-Request-ID"));
  expect(data.category).toBeTruthy();
});
it.each([["23505",409],["23503",409],["40001",409],["40P01",409],["42P01",500],["ECONNREFUSED",503]])("maps nested %s", (code,status)=>{
  expect(classify(new Error("query",{cause:{code}})).status).toBe(status);
});
it("omits technical details from the response and logs",async()=>{
  const log=vi.spyOn(console,"error").mockImplementation(()=>{});
  const res=await api("customer","POST",async()=>{throw new Error("private details");})();
  expect(res.status).toBe(500);
  expect(await res.text()+JSON.stringify(log.mock.calls)).not.toContain("private details");
});
it("keeps field names without invalid input",()=>{
  const result=z.object({name:z.string()}).safeParse({name:1});
  expect(classify(result.error).fields).toEqual({name:["Check this value."]});
});
it("contains a notification savepoint failure",async()=>{
  const transaction=vi.fn().mockRejectedValue(new Error("failed"));
  expect(await createNotification({transaction} as never,{userId:"1",title:"test",message:"test",type:"test"})).toBeNull();
  expect(transaction).toHaveBeenCalledOnce();
});
it("rejects wrong bookings and uncaptured payments",async()=>{
  const payment={id:"pay_a",order_id:"order_b",amount:500,currency:"INR",captured:true,status:"captured",amount_refunded:0};
  vi.stubGlobal("fetch",async(url:string)=>Response.json(url.includes("/orders/")?
    {id:"order_b",notes:{bookingId:"job"},amount:500,currency:"INR"}:payment));
  const check=(job:string)=>verifyCapture("id","secret","order_b","pay_a",job,500);
  expect(await check("other")).toBe(false);
  expect(await check("job")).toBe(true);
  payment.captured=false;
  expect(await check("job")).toBe(false);
});

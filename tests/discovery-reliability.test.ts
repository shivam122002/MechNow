// @vitest-environment node
import {afterEach,beforeEach,expect,it,vi} from "vitest";
import {Overpass,overpass,settings} from "@/server/overpass";
import {GET,POST} from "@/app/api/external-mechanics/route";

const {google,registered}=vi.hoisted(()=>({google:vi.fn(),registered:vi.fn()}));
vi.mock("@/server/customer",()=>({discover:registered}));
vi.mock("@/server/google-places",()=>({googleNearby:google}));
const center={lat:18.52,lng:73.85};
const config={...settings(),url:"https://first.example/api",fallback:"https://second.example/api",timeout:500};
const url="http://localhost/api/external-mechanics?location=18.52,73.85";
const post=()=>POST(new Request(url,{method:"POST",headers:{"x-mechnow-search":"places"}}));
beforeEach(()=>{
  vi.stubEnv("EXTERNAL_MECHANIC_DISCOVERY_ENABLED","true");
  vi.spyOn(console,"warn").mockImplementation(()=>{});
  registered.mockResolvedValue([{name:"Garage",id:"member",km:1.25,options:[],coords:{lat:18.52456,lng:73.85456},private:"hidden"}]);
  google.mockResolvedValue({status:"unavailable",googlePlaces:[]});
});
afterEach(()=>{vi.restoreAllMocks();vi.unstubAllGlobals();vi.unstubAllEnvs();vi.useRealTimers();vi.clearAllMocks()});

it("504 and retry exhaustion open both circuits and recover after cooldown",async()=>{
  vi.useFakeTimers();
  const f=vi.fn(async()=>new Response(null,{status:504}));
  vi.stubGlobal("fetch",f);
  const provider=new Overpass();
  const run=()=>provider.search(center,10,config);
  const check=expect(run()).rejects.toMatchObject({status:504});
  await vi.advanceTimersByTimeAsync(600);await check;
  expect(f).toHaveBeenCalledTimes(2);
  expect(console.warn).toHaveBeenCalledWith("discovery",expect.objectContaining({httpStatus:504,retryCount:1,timeoutMs:500}));
  await expect(run()).rejects.toMatchObject({category:"circuit_open"});
  expect(f).toHaveBeenCalledTimes(2);
  vi.advanceTimersByTime(61000);
  f.mockResolvedValueOnce(Response.json({elements:[]}));
  await expect(run()).resolves.toEqual([]);
});
it("aborts the timed out endpoint and uses the healthy one for the next area",async()=>{
  vi.useFakeTimers();
  const f=vi.fn().mockImplementationOnce((_:string,{signal}:{signal:AbortSignal})=>new Promise((_,reject)=>
    signal.addEventListener("abort",()=>reject(signal.reason)))).mockImplementation(()=>Response.json({elements:[]}));
  vi.stubGlobal("fetch",f);
  const provider=new Overpass();
  const task=provider.search(center,10,config);
  await vi.advanceTimersByTimeAsync(1100);
  await expect(task).resolves.toEqual([]);
  await provider.search(center,20,config);
  expect(f.mock.calls.map(c=>c[0])).toEqual([config.url,config.fallback,config.fallback]);
});
it("keeps public registered results when both external sources fail",async()=>{
  vi.spyOn(overpass,"search").mockRejectedValue(new Error("secret"));
  const r=await post();const data=await r.json();
  expect(r.status).toBe(200);
  expect(data.partial).toBe(true);
  expect(data.failures).toHaveLength(2);
  expect(data.registeredMechanics[0]).toMatchObject({id:"member",coords:center});
  expect(JSON.stringify(data)).not.toMatch(/secret|hidden/);
  expect(data.correlationId).toBe(r.headers.get("x-correlation-id"));
});
it("GET preserves a successful empty database result on provider timeout without calling Google",async()=>{
  registered.mockResolvedValueOnce([]);
  vi.spyOn(overpass,"search").mockRejectedValue(new Error());
  const response=await GET(new Request(url));
  expect(response.status).toBe(200);
  expect(google).not.toHaveBeenCalled();
  expect(await response.json()).toMatchObject({partial:true,registeredMechanics:[],externalMechanics:[]});
});
it("falls back to OSM when Google rejects the request",async()=>{
  google.mockRejectedValueOnce(new Error());
  vi.spyOn(overpass,"search").mockResolvedValue([{id:"osm-node-1",name:"",kind:"car",coords:center,phones:[],address:"",puncture:false,website:undefined,hours:""}]);
  expect(await (await post()).json()).toMatchObject({partial:true,providers:{osm:"ok"},externalMechanics:[{id:"osm-node-1"}]});
});
it("skips OSM after Google succeeds even if the member query fails",async()=>{
  registered.mockRejectedValueOnce(new Error());
  google.mockResolvedValueOnce({status:"ok",googlePlaces:[{id:"google-example"}]});
  const spy=vi.spyOn(overpass,"search");
  const r=await post();
  expect(r.status).toBe(200);
  expect(await r.json()).toMatchObject({partial:true,googlePlaces:[{id:"google-example"}]});
  expect(spy).not.toHaveBeenCalled();
});

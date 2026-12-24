// @vitest-environment node
import { afterEach,expect,it,vi } from "vitest";
import { matchesBusiness,normalizeOSM,nearby } from "@/server/osm-listings";
import { Overpass,settings } from "@/server/overpass";
import { GET } from "@/app/api/external-mechanics/route";
import { searchFilters } from "@/server/queries";
import { isExternalId } from "@/lib/external-listing";

vi.mock("@/server/customer",()=>({discover:vi.fn(async()=>[])}));
const origin={lat:18.52,lng:73.85};
const node={id:1,type:"node",lat:18.521,lon:73.85,tags:{name:"Test Motors",shop:"car_repair",phone:"+91 (000) 000-0000",website:"javascript:alert(1)"}};
const data={elements:[node]};
const ok=()=>Response.json(data);
const config={...settings(),ttl:60,url:"https://example.org/interpreter",fallback:"https://example.net/interpreter"};
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();vi.useRealTimers();});

it("normalizes public fields, drops unrelated shops, bad locations and unsafe links",()=>{
  const rows=normalizeOSM({elements:[node,{...node,id:2,lat:95},{...node,id:3,tags:{shop:"car"}},
    {...node,id:4,tags:{shop:"motorcycle"}},{...node,id:5,tags:{amenity:"car_rental"}},
    {id:6,type:"way",center:{lat:18.53,lon:73.85},tags:{shop:"tyres"}}]});
  const results=nearby(rows,origin,5);
  expect(results).toHaveLength(2);
  expect(results[0]).toMatchObject({source:"OPENSTREETMAP",id:"osm-node-1",phones:["+910000000000"],canBook:false,website:undefined});
  expect(results[1]).toMatchObject({phones:[],id:"osm-way-6"});
  expect(results[0]).not.toHaveProperty("online");
  expect(results[0]).not.toHaveProperty("rating");
  expect(nearby(rows,origin,5,"General Repair","Car")).toHaveLength(1);
  expect(nearby(rows,origin,5,"","Bike")).toHaveLength(0);
  expect(nearby(rows,origin,5,"Tyre Puncture")).toHaveLength(0);
  expect(nearby(rows,origin,0.05)).toHaveLength(0);
  expect(()=>normalizeOSM({remark:"timeout",elements:[]})).toThrow();
});

it("uses proximity and normalized names without merging distant branches",()=>{
  const rows=normalizeOSM({elements:[node,node,{...node,id:2,lat:18.54}]});
  expect(nearby(rows,origin,5)).toHaveLength(2);
  expect(matchesBusiness(rows[0],{name:"Test-Motors",coords:rows[0].coords})).toBe(true);
  expect(matchesBusiness(rows[0],rows[2])).toBe(false);
  expect(matchesBusiness(rows[0],{...rows[0],name:"Different"})).toBe(false);
  expect(isExternalId("osm-node-1")).toBe(true);
  expect(searchFilters.safeParse({mechanic:"osm-way-2"}).success).toBe(false);
});

it("shares simultaneous requests and expires or separates geographic cache entries",async()=>{
  vi.useFakeTimers();
  const fetcher=vi.fn((_url:string,options:RequestInit)=>{
    expect(typeof options.body).toBe("string");
    expect(new Headers(options.headers).get("Content-Type")).toBe("application/x-www-form-urlencoded");
    expect(new URLSearchParams(String(options.body)).get("data")).toContain("out body center 300");
    return ok();
  });
  vi.stubGlobal("fetch",fetcher);
  const provider=new Overpass();
  const run=()=>provider.search(origin,5,config);
  await Promise.all([run(),run()]);await run();
  expect(fetcher).toHaveBeenCalledTimes(1);
  await provider.search({...origin,lat:19},5,config);
  await provider.search(origin,10,config);
  vi.advanceTimersByTime(61000);await run();
  expect(fetcher).toHaveBeenCalledTimes(4);
});

it("retries a timeout only once using the configured fallback",async()=>{
  const f=vi.fn().mockRejectedValueOnce(new DOMException("late","TimeoutError")).mockImplementation(ok);
  vi.stubGlobal("fetch",f);
  await expect(new Overpass().search(origin,5,config)).resolves.toHaveLength(1);
  expect(f.mock.calls.map(c=>c[0])).toEqual([config.url,config.fallback]);
});

it("backs off on upstream rate limits",async()=>{
  const f=vi.fn(async()=>new Response(null,{status:429}));
  vi.stubGlobal("fetch",f);
  const provider=new Overpass();
  for(let i=0;i<2;i++) await expect(provider.search(origin,5,config)).rejects.toThrow();
  expect(f).toHaveBeenCalledTimes(1);
});

it("rejects arbitrary queries, provider URLs, malformed points and excessive radius",async()=>{
  const f=vi.fn();vi.stubGlobal("fetch",f);
  const get=(query:string)=>GET(new Request("http://localhost/api/external-mechanics?"+query));
  for(const q of ["location=91,1","location=1,2&range=500","location=1,2&url=https://example.org","location=1,2&query=anything","location=1,2&location=3,4","location=1,2&rating=4"])
    expect((await get(q)).status).toBe(400);
  for(let i=0;i<114;i++) await get("location=1,2&type=Truck");
  expect((await get("location=1,2")).status).toBe(429);
  expect(f).not.toHaveBeenCalled();
});

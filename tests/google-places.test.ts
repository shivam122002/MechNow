// @vitest-environment node
import {beforeEach,afterEach,vi,it,expect} from "vitest";
import {isExternalId} from "@/lib/external-listing";
const query=vi.hoisted(()=>vi.fn());
vi.mock("@/db",()=>({getDatabase:()=>({$client:{query}})}));
const origin={lat:24,lng:75};
const record={id:"example",displayName:{text:"Test garage"},nationalPhoneNumber:"123 456 789",
  googleMapsUri:"https://maps.google.com/?cid=1",rating:5,location:origin};
const send=vi.fn();
beforeEach(()=>{
  vi.resetModules();
  vi.stubEnv("GOOGLE_PLACES_ENABLED","true");vi.stubEnv("GOOGLE_PLACES_MODE","demo");
  vi.stubEnv("GOOGLE_PLACES_UNBILLED_CONFIRMED","true");vi.stubEnv("GOOGLE_PLACES_API_KEY","test-only");
  vi.stubEnv("GOOGLE_PLACES_DAILY_REQUEST_LIMIT","80");
  vi.stubEnv("EXTERNAL_MECHANIC_DISCOVERY_ENABLED","true");
  vi.stubGlobal("fetch",send);
  query.mockReset().mockResolvedValue({rows:[{day:"2026-12-24"}]});
  send.mockReset().mockImplementation(async()=>Response.json({places:[record,record]}));
});
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs()});
it.each([["GOOGLE_PLACES_API_KEY",""],["GOOGLE_PLACES_MODE","paid"],["NODE_ENV","production"],
  ["GOOGLE_PLACES_DAILY_REQUEST_LIMIT","81"],["GOOGLE_PLACES_UNBILLED_CONFIRMED","false"]])("fails closed for %s",async(k,v)=>{
  vi.stubEnv(k,v);
  const {googleNearby}=await import("@/server/google-places");
  expect((await googleNearby(origin,5)).status).toBe("disabled");
  expect(send).not.toHaveBeenCalled();expect(query).not.toHaveBeenCalled();
});
it("reserves once for concurrent searches, strips fields, never persists content or replays results",async()=>{
  const {googleNearby}=await import("@/server/google-places");
  const [r]=await Promise.all([googleNearby(origin,5),googleNearby(origin,5)]);
  expect(send).toHaveBeenCalledTimes(1);
  expect(query.mock.calls[0][1]).toEqual([80]);
  expect(query.mock.calls[0][0]).toContain("ON CONFLICT");
  expect(r.googlePlaces).toHaveLength(1);
  expect(r.googlePlaces[0]).toMatchObject({canBook:false,phone:"123456789"});
  expect(isExternalId(r.googlePlaces[0].id)).toBe(true);
  expect(JSON.stringify(r)).not.toMatch(/rating|location|test-only/);
  expect(send.mock.calls[0][1].headers["X-Goog-FieldMask"]).not.toMatch(/rating|location|photos|reviews/);
  send.mockResolvedValueOnce(Response.json({}));
  expect((await googleNearby(origin,5)).googlePlaces).toEqual([]);
  expect(send).toHaveBeenCalledTimes(2);expect(query).toHaveBeenCalledTimes(2);
});
it("blocks invalid searches, exhausted budgets and database outages",async()=>{
  const {googleNearby}=await import("@/server/google-places");
  await googleNearby({...origin,lat:91},5);await googleNearby(origin,51);
  expect(query).not.toHaveBeenCalled();
  query.mockResolvedValueOnce({rows:[]}).mockRejectedValueOnce(new Error());
  expect((await googleNearby(origin,5)).status).toBe("limit");
  expect((await googleNearby(origin,5)).status).toBe("unavailable");
  expect(send).not.toHaveBeenCalled();
});
it("blocks the day on quota exhaustion without retry",async()=>{
  const {googleNearby}=await import("@/server/google-places");
  send.mockResolvedValueOnce(new Response(null,{status:429}));
  expect((await googleNearby(origin,5)).status).toBe("limit");
  await googleNearby(origin,5);
  expect(query.mock.calls[1][0]).toContain("blocked=true");
  expect(send).toHaveBeenCalledTimes(1);
});
it("counts timeouts once",async()=>{
  const {googleNearby}=await import("@/server/google-places");
  send.mockRejectedValueOnce(new DOMException("timeout","TimeoutError"));
  expect((await googleNearby(origin,5)).status).toBe("unavailable");
  expect(query).toHaveBeenCalledTimes(1);expect(send).toHaveBeenCalledTimes(1);
});

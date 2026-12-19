// @vitest-environment node
import {afterEach,expect,it,vi} from "vitest";
import {readWithRetry} from "@/lib/read-retry";
import {GET as geocode} from "@/app/api/geocoding/route";
import {POST as upload} from "@/app/api/profile/route";
import {provider} from "@/server/translation-provider";

vi.mock("@/server/profile",()=>({current:async()=>({role:"CUSTOMER",id:"test"})}));
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});
it("does not echo a map outage",async()=>{
  vi.stubGlobal("fetch",vi.fn().mockRejectedValue(new Error("private provider text")));
  const response=await geocode(new Request("http://localhost/api/geocoding?mode=search&q=Test"));
  expect(response.status).toBe(502);
  expect(await response.text()).not.toContain("private provider text");
});
it("rejects an oversized upload before parsing",async()=>{
  const response=await upload(new Request("http://localhost/api/profile",{method:"POST",
    headers:{origin:"http://localhost","content-length":"2300000"}}));
  expect(response.status).toBe(413);
  expect((await response.json()).category).toBe("UPLOAD_ERROR");
});
it("caps transient reads and honors cancellation",async()=>{
  const request=vi.fn().mockImplementation(async()=>new Response(null,{status:503}));
  vi.stubGlobal("fetch",request);
  await readWithRetry("/api/notifications",new AbortController().signal);
  expect(request).toHaveBeenCalledTimes(2);
  const signal=AbortSignal.abort();
  await expect(readWithRetry("/api/notifications",signal)).rejects.toBeTruthy();
  expect(request).toHaveBeenCalledTimes(3);
});
it("rejects inference timeouts without manufacturing a translation",async()=>{
  vi.stubEnv("TRANSLATION_SERVICE_URL","http://127.0.0.1:8000");
  vi.stubEnv("TRANSLATION_SERVICE_API_KEY","fixture");
  vi.stubGlobal("fetch",vi.fn().mockRejectedValue(new DOMException("timeout","TimeoutError")));
  await expect(provider.translate("Help","eng_Latn","hin_Deva")).rejects.toMatchObject({name:"TimeoutError"});
});

// @vitest-environment node
import {afterEach,expect,it,vi} from "vitest";
import {betterAuth} from "better-auth";
import {memoryAdapter} from "better-auth/adapters/memory";
import {authProtection} from "@/server/auth-protection";
import {mobileCheck,otpEnabled} from "@/server/otp";

const origin="https://market.example.test";
afterEach(()=>{vi.unstubAllEnvs();vi.unstubAllGlobals()});

function fixture(protect:boolean){
  vi.stubEnv("NEXT_PUBLIC_CAPTCHA_REQUIRED",String(protect));
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY",protect?"fixture":"");
  vi.stubEnv("TURNSTILE_SECRET_KEY",protect?"fixture":"");
  const auth=betterAuth({
    ...authProtection(origin),
    database:memoryAdapter({user:[],session:[],account:[],verification:[]}),
    baseURL:origin, secret:crypto.randomUUID()+crypto.randomUUID(),
    emailAndPassword:{enabled:true},logger:{disabled:true},
  });
  return (path:string,token="")=>auth.handler(new Request(origin+"/api/auth/"+path,{
    method:"POST",body:"{}",headers:{origin,"content-type":"application/json","x-forwarded-for":protect?"192.0.2.40":"192.0.2.41","x-captcha-response":token},
  }));
}

it("rejects partial captcha configuration",()=>{
  vi.stubEnv("NEXT_PUBLIC_CAPTCHA_REQUIRED","true");
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY","");
  vi.stubEnv("TURNSTILE_SECRET_KEY","fixture");
  expect(()=>authProtection(origin)).toThrow("both Turnstile keys");
});
it("requires a valid bot check on every protected endpoint and verifies hostname",async()=>{
  const post=fixture(true);
  const verify=vi.fn();
  vi.stubGlobal("fetch",verify);
  for(const path of ["sign-in/email","sign-up/email","request-password-reset","reset-password","send-verification-email"]){
    const res=await post(path);
    expect(res.status).toBe(400);
    expect((await res.json()).code).toBe("MISSING_RESPONSE");
  }
  expect(verify).not.toHaveBeenCalled();
  verify.mockResolvedValueOnce(Response.json({success:false}));
  expect((await post("sign-up/email","invalid")).status).toBe(403);
  verify.mockResolvedValueOnce(Response.json({success:true,hostname:"different.test"}));
  expect((await post("sign-in/email","wrong-site")).status).toBe(403);
  verify.mockResolvedValueOnce(Response.json({success:true,hostname:new URL(origin).hostname}));
  const result=await post("sign-in/email","verified");
  expect(result.status).toBe(400);
  expect(verify).toHaveBeenCalledTimes(3);
  expect((await result.json()).code).not.toBe("MISSING_RESPONSE");
});
it("limits repeated password reset submissions",async()=>{
  const post=fixture(false);
  for(let i=0;i<5;i++)expect((await post("reset-password")).status).toBe(400);
  expect((await post("reset-password")).status).toBe(429);
});
it("requires HTTPS and explicit provider acceptance for OTP",async()=>{
  vi.stubEnv("OTP_REQUIRED","true");
  vi.stubEnv("OTP_PROVIDER_URL","http://example.test");
  vi.stubEnv("OTP_PROVIDER_TOKEN","fixture");
  const fetchMock=vi.fn();
  vi.stubGlobal("fetch",fetchMock);
  expect(otpEnabled()).toBe(true);
  await expect(mobileCheck("0000000000")).rejects.toThrow("HTTPS");
  expect(fetchMock).not.toHaveBeenCalled();
  vi.stubEnv("OTP_PROVIDER_URL","https://example.test");
  fetchMock.mockResolvedValueOnce(Response.json({sent:true}))
    .mockResolvedValueOnce(Response.json({verified:false}))
    .mockResolvedValueOnce(Response.json({verified:true}))
    .mockResolvedValueOnce(new Response(null,{status:503}));
  expect(await mobileCheck("0000000000")).toBe(true);
  expect(await mobileCheck("0000000000","123456")).toBe(false);
  expect(await mobileCheck("0000000000","654321")).toBe(true);
  await expect(mobileCheck("0000000000")).rejects.toThrow("unavailable");
});
it("ignores credentials while verification flags are off",async()=>{
  vi.stubEnv("NEXT_PUBLIC_CAPTCHA_REQUIRED","false");
  vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY","configured");
  vi.stubEnv("TURNSTILE_SECRET_KEY","configured");
  vi.stubEnv("OTP_REQUIRED","false");
  vi.stubEnv("OTP_PROVIDER_URL","https://example.test");
  vi.stubEnv("OTP_PROVIDER_TOKEN","configured");
  const send=vi.fn();
  vi.stubGlobal("fetch",send);
  expect(authProtection(origin).plugins).toHaveLength(0);
  expect(otpEnabled()).toBe(false);
  expect(await mobileCheck("0000000000")).toBe(false);
  expect(send).not.toHaveBeenCalled();
});

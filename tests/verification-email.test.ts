// @vitest-environment node
import {afterEach, expect, it, vi} from "vitest";
import {verificationEmail} from "@/server/verification-email";
import {auth} from "@/server/auth";

const configure=vi.hoisted(()=>vi.fn());
vi.mock("better-auth",()=>({betterAuth:configure}));
vi.mock("better-auth/adapters/drizzle",()=>({drizzleAdapter:()=>({})}));
vi.mock("@/db",()=>({getDatabase:()=>({})}));
vi.mock("@/server/auth-protection",()=>({authProtection:()=>({})}));
vi.mock("@/lib/env",()=>({serverEnv:{BETTER_AUTH_SECRET:"fixture",RESEND_API_KEY:"fixture",RESEND_API_URL:"https://example.test/mail"}}));
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();});

const url="https://example.test/verify?token=example&callbackURL=%2Fdashboard";
it("escapes markup and preserves the callback URL in both parts",()=>{
  const {html,text}=verificationEmail(url,"<img> Test");
  expect(html).not.toContain("<img>");
  expect(html).toContain("&lt;img&gt;");
  expect(html.split('href="'+url.replace("&","&amp;")+'"')).toHaveLength(3);
  expect(text).toContain(url);
  expect(verificationEmail(url).html).toContain("Hello,");
  expect(()=>verificationEmail("javascript:alert(1)")).toThrow();
});
it("sends the same verification content through the Resend callback",async()=>{
  vi.stubEnv("MECHNOW_EMAIL_PROVIDER","resend");
  const send=vi.fn().mockResolvedValue(new Response(null,{status:200}));
  vi.stubGlobal("fetch",send);
  auth();
  const user={email:"user@example.test",name:"Alex Jones"};
  await configure.mock.calls[0][0].emailVerification.sendVerificationEmail({user,url});
  expect(JSON.parse(send.mock.calls[0][1].body)).toMatchObject({to:user.email,...verificationEmail(url,user.name)});
});

// @vitest-environment node
import {afterEach,expect,it,vi} from "vitest";
import {sendAccountMail} from "@/server/smtp";
import {verificationEmail} from "@/server/verification-email";

const mock=vi.hoisted(()=>({send:vi.fn(),create:vi.fn()}));
vi.mock("nodemailer",()=>({default:{createTransport:mock.create}}));
afterEach(()=>{vi.unstubAllEnvs();vi.resetAllMocks()});

it.each([465,587])("protects SMTP mail on port %i and includes the account link",async port=>{
  vi.stubEnv("SMTP_HOST","smtp.example.test");
  vi.stubEnv("SMTP_PORT",String(port));
  vi.stubEnv("SMTP_USER","sender@example.test");
  vi.stubEnv("SMTP_PASS","fixture");
  vi.stubEnv("SMTP_FROM","");
  mock.create.mockReturnValue({sendMail:mock.send});
  mock.send.mockResolvedValueOnce({accepted:["customer@example.test"]});
  const link="https://example.test/verify";
  await sendAccountMail("customer@example.test",verificationEmail(link,"Alex"));
  expect(mock.create).toHaveBeenCalledWith(expect.objectContaining({secure:port===465,requireTLS:true}));
  expect(mock.send).toHaveBeenCalledWith(expect.objectContaining({to:"customer@example.test",text:expect.stringContaining(link),html:expect.stringContaining("Hi Alex,")}));
  mock.send.mockRejectedValueOnce(new Error("private provider details"));
  await expect(sendAccountMail("customer@example.test",{subject:"Reset password",text:link})).rejects.toThrow(/^SMTP account email delivery failed$/);
});

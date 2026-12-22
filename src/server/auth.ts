import { sendAccountMail } from "./smtp";
import { verificationEmail } from "./verification-email";
import { authProtection } from "./auth-protection";
import { restrictions } from "@/db/schema";
import { eq } from "drizzle-orm";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { getDatabase } from "@/db";
import * as schema from "@/db/auth";
import { serverEnv } from "@/lib/env";

async function deliver(email: string, mail: {subject:string; text:string; html?:string}) {
  if(process.env.MECHNOW_EMAIL_PROVIDER==="smtp") return sendAccountMail(email,mail);
  if (
    !serverEnv.RESEND_API_KEY ||
    (process.env.NODE_ENV === "development" &&
      process.env.MECHNOW_EMAIL_PROVIDER !== "resend")
  ) {
    if (process.env.NODE_ENV === "development") {
      console.info("Development mail skipped. Configure a mail provider to receive links.");
      return;
    }
    throw new Error("Email delivery is not configured");
  }
  const result = await fetch(serverEnv.RESEND_API_URL, {
    method: "POST",
    signal: AbortSignal.timeout(10000),
    redirect: "error",
    headers: {
      Authorization: "Bearer " + serverEnv.RESEND_API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM,
      to: email,
      ...mail,
    }),
  });
  if (!result.ok) throw new Error("Email delivery failed");
}
function configure() {
  if (!serverEnv.BETTER_AUTH_SECRET)
    throw new Error("Authentication secret required");
  return betterAuth({
    ...authProtection(serverEnv.BETTER_AUTH_URL),
    secret: serverEnv.BETTER_AUTH_SECRET,
    baseURL: serverEnv.BETTER_AUTH_URL,
    database: drizzleAdapter(getDatabase(), { provider: "pg", schema }),
    user: {
      additionalFields: {
        mobile: { type: "string", required: false, input: false },
        role: {
          type: ["CUSTOMER", "MECHANIC", "ADMIN"],
          input: false,
          defaultValue: "CUSTOMER",
        },
      },
    },
    databaseHooks: {
      session: {
        create: {
          before: async (session) => {
            const [restriction] = await getDatabase()
              .select()
              .from(restrictions)
              .where(eq(restrictions.id, session.userId));
            if (restriction?.suspended) return false;
            return { data: session };
          },
        },
      },
      user: {
        create: {
          before: async (user, ctx) => {
            const phone = ctx?.body?.phone;
            if (
              typeof phone !== "string" ||
              !/^\+?\d{10,15}$/.test(phone) ||
              !user.name.trim()
            )
              return false;
            return {
              data: {
                ...user,
                mobile: /^\+?\d{10,15}$/.test(ctx?.body?.phone ?? "")
                  ? ctx?.body?.phone
                  : null,
                role:
                  ctx?.body?.accountType === "mechanic"
                    ? "MECHANIC"
                    : "CUSTOMER",
              },
            };
          },
        },
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) =>
        deliver(user.email, {
          subject:"Reset your MECHNOW password",
          text:"Reset your MECHNOW password\n\n"+url+"\n\nIf you did not request this, ignore this email.",
        }),
    },
    emailVerification: {
      autoSignInAfterVerification: true,
      sendOnSignUp: true,
      sendOnSignIn: true,
      sendVerificationEmail: async ({ user, url }) =>
        deliver(user.email, verificationEmail(url, user.name)),
    },
  });
}
let instance: ReturnType<typeof configure> | undefined;
export function auth() {
  return (instance ??= configure());
}

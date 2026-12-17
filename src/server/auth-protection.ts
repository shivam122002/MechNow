import { captcha } from "better-auth/plugins/captcha";

export function authProtection(baseURL:string){
  const required=process.env.NEXT_PUBLIC_CAPTCHA_REQUIRED==="true";
  const site=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
  const secret=process.env.TURNSTILE_SECRET_KEY?.trim();
  if(required&&(!site||!secret)) throw new Error("Configure both Turnstile keys when CAPTCHA is required.");
  return {
    // Preserve Better Auth's stricter built-in sign-in, signup and recovery rules.
    rateLimit:{enabled:true,customRules:{"/reset-password":{window:60,max:5}}},
    plugins:required&&secret?[captcha({
      provider:"cloudflare-turnstile",
      secretKey:secret,
      allowedHostnames:[new URL(baseURL).hostname],
      endpoints:["/sign-in/email","/sign-up/email","/request-password-reset","/reset-password","/send-verification-email"],
    })]:[],
  };
}

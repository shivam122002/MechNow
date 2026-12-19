"use client";
import { ButtonLoader } from "@/components/ui/Loader";
import { useState, type FormEvent } from "react";
import { BotCheck, botCheckEnabled } from "./BotCheck";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, Wrench } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { createAuthClient } from "better-auth/react";
const client = createAuthClient();
function PasswordField({confirm=false,login=false,invalid=false}:{confirm?:boolean;login?:boolean;invalid?:boolean}){
  const [visible,setVisible]=useState(false);
  const name=confirm?"confirm":"password";
  const label=confirm?"Confirm password":"Password";
  const Icon=visible?EyeOff:Eye;
  return <div className="grid gap-1.5">
    <label htmlFor={name}>{label}</label>
    <div className="relative">
      <input id={name} name={name} className="field !pr-12" required
        type={visible?"text":"password"} minLength={confirm?undefined:login?1:10}
        autoComplete={login?"current-password":"new-password"}
        aria-invalid={invalid||undefined} aria-describedby={invalid?"auth-feedback":undefined}/>
      <button type="button" aria-controls={name} aria-label={(visible?"Hide ":"Show ")+label.toLowerCase()}
        className="absolute inset-y-0 right-0 grid min-h-11 w-11 place-items-center rounded-xl text-muted hover:text-ink"
        onClick={()=>setVisible(value=>!value)}>
        <Icon aria-hidden size={19}/>
      </button>
    </div>
  </div>;
}

export function AuthForm({
  mode,
  token,
  mechanic = false,
  destination = "/dashboard",
}: {
  mechanic?: boolean;
  destination?: string;
  mode: "login" | "register" | "forgot-password" | "reset-password";
  token?: string;
}) {
  const router = useRouter();
  const [challenge,setChallenge]=useState("");
  const [attempt,setAttempt]=useState(0);
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [success,setSuccess]=useState(false);
  const [redirecting,setRedirecting]=useState(false);
  const [mismatch,setMismatch]=useState(false);
  const [busy, setBusy] = useState(false);
  const title = {
    login: "Log in",
    register: "Create an account",
    "forgot-password": "Request password reset",
    "reset-password": "Set new password",
  }[mode];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if(busy||redirecting)return;
    setSuccess(false);
    setMismatch(false);
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? ""),
      password = String(data.get("password") ?? "");
    try {
      if (mode === "register" && password !== data.get("confirm")) {
        setMismatch(true);
        event.currentTarget.querySelector<HTMLInputElement>("#confirm")?.focus();
        setMessage("Passwords must match.");
        return;
      }
      if(botCheckEnabled&&!challenge){
        setMessage("Complete the security check before continuing.");
        return;
      }
      const headers:Record<string,string>=challenge?{"x-captcha-response":challenge}:{};
      const result =
        mode === "login"
          ? await client.signIn.email({ email, password, fetchOptions:{headers} })
          : mode === "register"
            ? await client.signUp.email({
                email,
                password,
                name: String(data.get("name")),
                callbackURL: "/dashboard",
                fetchOptions: {
                  headers,
                  body: {
                    phone: data.get("phone"),
                    accountType: mechanic ? "mechanic" : "customer",
                  },
                },
              })
            : mode === "forgot-password"
              ? await client.requestPasswordReset({
                  email,
                  redirectTo: "/reset-password",
                  fetchOptions:{headers},
                })
              : await client.resetPassword({
                  newPassword: password,
                  fetchOptions:{headers},
                  token: token ?? "",
                });
      if (result.error) {
        setMessage(result.error.status>=500 ? "Account services are temporarily unavailable. Try again later." : result.error.message ?? "Please try again.");
        return;
      }
      if (mode === "login") {
        setRedirecting(true);
        router.replace(destination);
        return;
      }
      setSuccess(true);
      if (mode === "register") setSent(true);
      setMessage(
        mode === "reset-password"
          ? "Password updated. You can log in."
          : "Check your email for the next step.",
      );
    } catch {
      setRedirecting(false);
      setMessage("Unable to reach the account service. Please try again.");
    } finally {
      if(challenge){setChallenge("");setAttempt(n=>n+1)}
      setBusy(false);
    }
  }
  if (sent)
    return (
      <main className="panel space-y-4">
        <h1>
          {mechanic
            ? "Verify your mechanic account"
            : "Step 2 of 3 · Verify your email"}
        </h1>
        <p>Open the verification link to continue your setup.</p>
        <Link href="/login">Log in</Link>
      </main>
    );
  return (
    <main className="grid min-h-screen place-items-center px-4 py-10">
      <div className="w-full min-w-0 max-w-md">
        <Link
          href="/"
          className="mb-6 flex items-center justify-center gap-2 text-xl font-extrabold"
        >
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-white">
            <Wrench size={20} />
          </span>
          MechNow
        </Link>
        <Card>
          <CardBody className="space-y-4">
            <div>
              <h1 className="text-xl font-bold">
                {mode === "login"
                  ? "Welcome back"
                  : mode === "register"
                    ? mechanic
                      ? "Mechanic account · 1 of 7"
                      : "Customer account · 1 of 3"
                    : title}
              </h1>
              {mode === "login" && (
                <p className="text-sm text-muted">
                  Log in to manage your bookings.
                </p>
              )}
            </div>
            <form onSubmit={submit} aria-busy={busy||redirecting} onInput={()=>{if(mismatch){setMismatch(false);setMessage("")}}} className="grid gap-4">
              {mode === "register" && (
                <label>
                  Full name
                  <input
                    className="field"
                    name="name"
                    autoComplete="name"
                    required
                  />
                </label>
              )}
              {mode !== "reset-password" && (
                <label>
                  Email
                  <input
                    className="field"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </label>
              )}
              {mode === "register" && (
                <label>Mobile number
                  <input className="field" required name="phone" type="tel" pattern="[+]?[0-9]{10,15}" autoComplete="tel"/>
                </label>
              )}
              {mode !== "forgot-password" && <PasswordField login={mode==="login"}/>}
              {mode === "register" && <PasswordField confirm invalid={mismatch}/>}
              {botCheckEnabled && !redirecting && <BotCheck key={attempt} onToken={setChallenge}/>}
              <button
                disabled={busy||redirecting} aria-busy={busy||redirecting}
                className="flex items-center justify-center gap-2 rounded-xl bg-brand-600 p-3 text-white"
              >
                {(busy||redirecting)&&<ButtonLoader/>}{redirecting?"Opening your dashboard…":busy?"Please wait…":title}
              </button>
            </form>
            {message && <p id="auth-feedback" role={success?"status":"alert"} className="my-3">{message}</p>}
            <nav className="flex flex-wrap justify-between gap-3 text-sm font-medium text-brand-700">
              {mode !== "login" && <Link href="/login">Back to Log in</Link>}
              <Link href={mechanic ? "/register" : "/mechanic/register"}>
                {mechanic ? "Customer registration" : "Become a mechanic"}
              </Link>
              {mode === "login" && <Link href="/register">Create account</Link>}
              {mode==="login" && <Link href="/forgot-password">Forgot password?</Link>}
            </nav>
          </CardBody>
        </Card>
      </div>
    </main>
  );
}

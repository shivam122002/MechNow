"use client";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Wrench } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import { createAuthClient } from "better-auth/react";
const client = createAuthClient();
export function AuthForm({
  mode,
  token,
  mechanic = false,
}: {
  mechanic?: boolean;
  mode: "login" | "register" | "forgot-password" | "reset-password";
  token?: string;
}) {
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const title = {
    login: "Log in",
    register: "Create an account",
    "forgot-password": "Request password reset",
    "reset-password": "Set new password",
  }[mode];
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? ""),
      password = String(data.get("password") ?? "");
    try {
      if (mode === "register" && password !== data.get("confirm")) {
        setMessage("Passwords must match.");
        return;
      }
      const result =
        mode === "login"
          ? await client.signIn.email({ email, password })
          : mode === "register"
            ? await client.signUp.email({
                email,
                password,
                name: String(data.get("name")),
                callbackURL: "/dashboard",
                fetchOptions: {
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
                })
              : await client.resetPassword({
                  newPassword: password,
                  token: token ?? "",
                });
      if (result.error) {
        setMessage(result.error.message ?? "Please try again.");
        return;
      }
      if (mode === "login") {
        router.replace("/dashboard");
        return;
      }
      if (mode === "register") setSent(true);
      setMessage(
        mode === "reset-password"
          ? "Password updated. You can log in."
          : "Check your email for the next step.",
      );
    } catch {
      setMessage("Unable to reach the account service. Please try again.");
    } finally {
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
            <form onSubmit={submit} className="grid gap-4">
              {mode === "register" && (
                <label>
                  Full name
                  <input
                    className="mt-1 block h-11 w-full rounded-xl border border-line px-3.5"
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
                    className="mt-1 block h-11 w-full rounded-xl border border-line px-3.5"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                  />
                </label>
              )}
              {mode !== "forgot-password" && (
                <label>
                  Password
                  <input
                    className="mt-1 block h-11 w-full rounded-xl border border-line px-3.5"
                    name="password"
                    type="password"
                    minLength={mode === "login" ? 1 : 10}
                    autoComplete={
                      mode === "login" ? "current-password" : "new-password"
                    }
                    required
                  />
                </label>
              )}
              {mode === "register" && (
                <>
                  <label>
                    Mobile number
                    <input
                      className="field"
                      required
                      name="phone"
                      type="tel"
                      pattern="[+]?[0-9]{10,15}"
                      autoComplete="tel"
                    />
                  </label>
                  <label>
                    Confirm password
                    <input
                      className="field"
                      required
                      name="confirm"
                      type="password"
                      autoComplete="new-password"
                    />
                  </label>
                </>
              )}
              <button
                disabled={busy}
                className="rounded-xl bg-brand-600 p-3 text-white"
              >
                {title}
              </button>
            </form>
            <p role="status" className="my-3">
              {message}
            </p>
            <nav className="flex flex-wrap justify-between gap-3 text-sm font-medium text-brand-700">
              {mode !== "login" && <Link href="/login">Log in</Link>}
              <Link href={mechanic ? "/register" : "/mechanic/register"}>
                {mechanic ? "Customer registration" : "Become a mechanic"}
              </Link>
              {mode === "login" && <Link href="/register">Create account</Link>}
              <Link href="/forgot-password">Forgot password?</Link>
            </nav>
          </CardBody>
        </Card>
      </div>
    </main>
  );
}

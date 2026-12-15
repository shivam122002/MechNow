"use client";
import {useState, type FormEvent} from "react";
import Link from "next/link";
import { Wrench } from "lucide-react";
import { Card, CardBody } from "@/components/ui/card";
import {createAuthClient} from "better-auth/react";
const client=createAuthClient();
export function AuthForm({mode,token}:{mode:"login"|"register"|"forgot-password"|"reset-password";token?:string}){
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 const title={login:"Log in",register:"Create an account","forgot-password":"Request password reset","reset-password":"Set new password"}[mode];
 async function submit(event:FormEvent<HTMLFormElement>){
 event.preventDefault();setBusy(true);setMessage("");
 const data=new FormData(event.currentTarget);
 const email=String(data.get("email")??""),password=String(data.get("password")??"");
 try {
 const result=mode==="login"?await client.signIn.email({email,password}):mode==="register"?await client.signUp.email({email,password,name:String(data.get("name")),callbackURL:"/login",fetchOptions:{body:{accountType:data.get("accountType")}}}):mode==="forgot-password"?await client.requestPasswordReset({email,redirectTo:"/reset-password"}):await client.resetPassword({newPassword:password,token:token??""});
 if(result.error){setMessage(result.error.message??"Please try again.");return;}
 if(mode==="login"){window.location.assign("/dashboard");return;}
 setMessage(mode==="reset-password"?"Password updated. You can log in.":"Check your email for the next step.");
 } catch {setMessage("Unable to reach the account service. Please try again.");} finally{setBusy(false);}
 }
 return <main className="grid min-h-screen place-items-center px-4 py-10"><div className="w-full min-w-0 max-w-md"><Link href="/" className="mb-6 flex items-center justify-center gap-2 text-xl font-extrabold"><span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-white"><Wrench size={20}/></span>MechNow</Link><Card><CardBody className="space-y-4"><div><h1 className="text-xl font-bold">{mode==="login"?"Welcome back":title}</h1>{mode==="login"&&<p className="text-sm text-muted">Log in to manage your bookings.</p>}</div><form onSubmit={submit} className="grid gap-4">
 {mode==="register"&&<label>Account type<select name="accountType" className="mt-1 block h-11 w-full rounded-xl border border-line px-3.5"><option value="customer">Customer</option><option value="mechanic">Mechanic</option></select></label>}
 {mode==="register"&&<label>Name<input className="mt-1 block h-11 w-full rounded-xl border border-line px-3.5" name="name" autoComplete="name" required/></label>}
 {mode!=="reset-password"&&<label>Email<input className="mt-1 block h-11 w-full rounded-xl border border-line px-3.5" name="email" type="email" autoComplete="email" required/></label>}
 {mode!=="forgot-password"&&<label>Password<input className="mt-1 block h-11 w-full rounded-xl border border-line px-3.5" name="password" type="password" minLength={mode==="login"?1:10} autoComplete={mode==="login"?"current-password":"new-password"} required/></label>}
 <button disabled={busy} className="rounded-xl bg-brand-600 p-3 text-white">{title}</button></form><p role="status" className="my-3">{message}</p><nav className="flex flex-wrap justify-between gap-3 text-sm font-medium text-brand-700">{mode!=="login"&&<Link href="/login">Log in</Link>}<Link href="/register">Register</Link><Link href="/forgot-password">Forgot password?</Link></nav></CardBody></Card></div></main>;
}



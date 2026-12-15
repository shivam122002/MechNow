"use client";
import {useState, type FormEvent} from "react";
import Link from "next/link";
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
 const result=mode==="login"?await client.signIn.email({email,password}):mode==="register"?await client.signUp.email({email,password,name:String(data.get("name")),callbackURL:"/login"}):mode==="forgot-password"?await client.requestPasswordReset({email,redirectTo:"/reset-password"}):await client.resetPassword({newPassword:password,token:token??""});
 if(result.error){setMessage(result.error.message??"Please try again.");return;}
 if(mode==="login"){window.location.assign("/dashboard");return;}
 setMessage(mode==="reset-password"?"Password updated. You can log in.":"Check your email for the next step.");
 } catch {setMessage("Unable to reach the account service. Please try again.");} finally{setBusy(false);}
 }
 return <main className="mx-auto my-16 max-w-md rounded-2xl border border-line bg-white p-8"><Link href="/">MECHNOW</Link><h1 className="my-5 text-2xl font-bold">{title}</h1><form onSubmit={submit} className="grid gap-4">
 {mode==="register"&&<label>Name<input className="block w-full rounded border p-2" name="name" autoComplete="name" required/></label>}
 {mode!=="reset-password"&&<label>Email<input className="block w-full rounded border p-2" name="email" type="email" autoComplete="email" required/></label>}
 {mode!=="forgot-password"&&<label>Password<input className="block w-full rounded border p-2" name="password" type="password" minLength={mode==="login"?1:10} autoComplete={mode==="login"?"current-password":"new-password"} required/></label>}
 <button disabled={busy} className="rounded-xl bg-brand-600 p-3 text-white">{title}</button></form><p role="status" className="my-3">{message}</p><nav className="flex flex-wrap gap-4 text-sm underline"><Link href="/login">Log in</Link><Link href="/register">Register</Link><Link href="/forgot-password">Forgot password?</Link></nav></main>;
}

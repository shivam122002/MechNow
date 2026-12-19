"use client";
import Link from "next/link";
import {Component, useEffect, useState, useRef, type ReactNode} from "react";
import {ArrowLeft, LockKeyhole, MapPinOff, RefreshCw, TriangleAlert, WifiOff, Wrench, Settings2} from "lucide-react";

const scenes = {
  missing: ["404 · Page not found","Looks like a wrong turn","Check the address or go back to the last page.",MapPinOff],
  denied: ["403 · Access restricted","This area is restricted","Your account doesn’t have permission to open this page.",LockKeyhole],
  server: ["500 · Service error","Our engine needs a quick check","We couldn’t load this page. Try again or return to MechNow.",Settings2],
  offline: ["Connection lost","Let’s get you reconnected","Check your internet connection, then try again.",WifiOff],
  maintenance: ["Maintenance","We’re in the workshop","MechNow is temporarily unavailable while we work on the service. Check back shortly.",Wrench],
  unexpected: ["Unexpected error","Something went wrong","Try loading this page again. Check your latest activity before repeating an action.",TriangleAlert],
} as const;

export function Recovery({kind,retry,reference}:{kind:keyof typeof scenes;retry?:()=>void;reference?:string}){
  const [label,title,description,Icon]=scenes[kind];
  const home=useRef<HTMLAnchorElement>(null);
  const back=kind==="missing"||kind==="denied";
  return <main className="grid min-h-[75svh] place-items-center px-4 py-6 text-ink">
    <section className="w-full max-w-xl rounded-3xl border border-line bg-white px-5 py-7 text-center sm:p-10" aria-labelledby="recovery-title">
      <div className="inline-flex items-center gap-2 text-lg font-extrabold"><span className="grid h-8 w-8 place-items-center rounded-lg bg-brand-600 text-white"><Wrench className="h-4 w-4"/></span>MechNow</div>
      <div aria-hidden="true" className="relative mx-auto my-4 w-48 sm:w-60">
        <svg viewBox="0 0 240 126" fill="none" stroke="#12304A" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round">
          <path fill="#eaf6f2" stroke="none" d="M23 106a92 92 0 0 1 184 0Z"/>
          <path d="M9 107h220M193 106V48M21 94h9M8 81h17"/>
          <path fill="#00B894" d="M34 92V70q0-8 12-9l17-2 16-22q3-4 10-4h35q7 0 12 7l14 19 21 5q9 2 9 14v14Z"/>
          <path fill="white" d="m75 58 13-17h35q5 0 8 5l9 12Z"/>
          <path d="M108 41v17m8 10h8m-88 4h9m120 2h13"/>
          {[66,147].map(x=><g key={x}><circle cx={x} cy="92" r="15" fill="#12304A"/><circle cx={x} cy="92" r="8" fill="white"/></g>)}
        </svg>
        <span className="absolute top-[6%] left-[71%] grid aspect-square w-[19%] place-items-center rounded-xl border-2 border-ink bg-white"><Icon className="w-3/5"/></span>
      </div>
      <p className="text-sm font-bold text-brand-700">{label}</p>
      <h1 id="recovery-title" className="mt-2 text-2xl font-bold sm:text-3xl">{title}</h1>
      <p role="alert" className="mx-auto mt-3 max-w-sm text-slate-600">{description}</p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <a ref={home} href="/return-home" className="rounded-xl bg-brand-700 px-5 py-3 font-semibold text-white">Return to MechNow</a>
        <button className="inline-flex items-center justify-center gap-2 rounded-xl border border-line px-5 py-3 font-semibold"
          onClick={()=>back ? (history.length>1?history.back():home.current?.click()) : retry?retry():location.reload()}>
          {back?<ArrowLeft size={18}/>:<RefreshCw size={18}/>}{back?"Go back":"Try again"}
        </button>
      </div>
      {!back && <Link prefetch={false} className="mt-5 inline-block text-sm font-semibold text-brand-700 underline" href="/#faq">Help and support</Link>}
      {reference && /^\d{1,20}$/.test(reference) && <p className="mt-4 text-sm">Support reference {reference}</p>}
    </section>
  </main>;
}

export type FailureProps={error:Error & {digest?:string};retry?:()=>void;reset?:()=>void};
export function RouteFailure({error,retry,reset}:FailureProps){
  const [offline,setOffline]=useState(false);
  useEffect(()=>{
    const update=()=>setOffline(!navigator.onLine);
    update();
    window.addEventListener("offline",update);
    window.addEventListener("online",update);
    return ()=>{window.removeEventListener("offline",update);window.removeEventListener("online",update);};
  },[]);
  return <Recovery kind={offline?"offline":error.digest?"server":"unexpected"} retry={retry??reset} reference={error.digest}/>;
}

export class WidgetBoundary extends Component<{children:ReactNode;label:string}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    if(!this.state.failed)return this.props.children;
    return <div role="alert" className="rounded-xl border border-line bg-white p-4 text-ink">
      {this.props.label} couldn’t load. <button type="button" className="font-bold underline" onClick={()=>this.setState({failed:false})}>Try again</button>
    </div>;
  }
}

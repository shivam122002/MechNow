"use client";
import {useEffect,useRef,useState} from "react";

const site=process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim();
export const botCheckEnabled=process.env.NEXT_PUBLIC_CAPTCHA_REQUIRED==="true";
type Widget={render:(node:HTMLElement,options:Record<string,unknown>)=>string;remove:(id:string)=>void};

export function BotCheck({onToken}:{onToken:(token:string)=>void}){
  const host=useRef<HTMLDivElement>(null);
  const [failed,setFailed]=useState(false);
  const [retry,setRetry]=useState(0);
  useEffect(()=>{
    const target=host.current;
    if(!site||!target)return;
    const browser=window as Window & {turnstile?:Widget};
    let id:string|undefined;
    let active=true;
    const script=document.createElement("script");
    const fail=()=>{if(active){onToken("");setFailed(true)}};
    const render=()=>{
      if(!active)return;
      if(!browser.turnstile)return fail();
      try{
        id=browser.turnstile.render(target,{
          sitekey:site,size:"compact",
          callback:(value:string)=>{if(active){setFailed(false);onToken(value)}},
          "expired-callback":fail,"error-callback":fail,"timeout-callback":fail,
        });
      }catch{fail()}
    };
    if(browser.turnstile)render();
    else{
      script.src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async=true;
      script.onload=render;
      script.onerror=fail;
      document.head.append(script);
    }
    return ()=>{active=false;if(id!==undefined)browser.turnstile?.remove(id);script.remove()};
  },[onToken,retry]);
  return <div>
    <div ref={host}/>
    {failed&&<p role="alert">Security check unavailable or expired. <button type="button" className="underline" onClick={()=>{setFailed(false);setRetry(n=>n+1)}}>Retry</button></p>}
  </div>;
}

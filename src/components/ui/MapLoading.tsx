"use client";
import { useCallback, useEffect, useState } from "react";
import type { Map } from "maplibre-gl";
import { SectionLoader } from "./Loader";

export function useMapLoading(){
  const [state,setState]=useState<"loading"|"slow"|"failed"|"done">("loading");
  useEffect(()=>{
    const timer=window.setTimeout(()=>setState(old=>old==="loading"?"slow":old),12000);
    return ()=>window.clearTimeout(timer);
  },[]);
  const observe=useCallback((map:Map)=>{
    const done=()=>setState("done");
    map.once("load",done);
    map.once("error",()=>setState(previous=>previous==="done"?previous:"failed"));
  },[]);
  const indicator=state==="done"?null:<div className="pointer-events-none absolute inset-0 z-10 grid place-items-center">
    <div className="rounded-xl bg-white px-3 shadow-card">
      {state==="failed"?<p className="p-2 text-sm" role="status">Map data unavailable. Check your connection or use the address details.</p>:state==="slow"?<p className="p-2 text-sm" role="status">Map is taking longer than expected.</p>:<SectionLoader label="Loading map…"/>}
    </div>
  </div>;
  return {observe,indicator};
}

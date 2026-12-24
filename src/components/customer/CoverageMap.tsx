"use client";
import { useMapLoading } from "@/components/ui/MapLoading";
import {useEffect,useRef,useState} from "react";
import {Map as MapLibre,Marker,LngLatBounds,NavigationControl,setWorkerUrl} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import type {ExternalListing} from "@/lib/external-listing";
import type {Shop} from "./Directory";

export default function CoverageMap({list,selected,choose,visible,customer,manual}:{
  manual?:boolean;list:(Shop|ExternalListing)[];selected:string;choose:(id:string)=>void;visible:boolean;customer?:{lat:number;lng:number}|null
}){
  const {observe,indicator}=useMapLoading();
  const root=useRef<HTMLDivElement>(null);
  const map=useRef<MapLibre|null>(null);
  const markers=useRef(new Map<string,Marker>());
  const click=useRef(choose);
  const [error,fail]=useState(false);
  useEffect(()=>{click.current=choose},[choose]);
  useEffect(()=>{
    const container=root.current!;

    let instance:MapLibre;
    try {
      setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs",import.meta.url).href);
      instance=new MapLibre({container,center:[78.96,20.59],zoom:4,style:{
        version:8,sources:{osm:{type:"raster",tileSize:256,maxzoom:19,
          tiles:[process.env.NEXT_PUBLIC_OSM_TILE_URL??"https://tile.openstreetmap.org/{z}/{x}/{y}.png"],
          attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}},
        layers:[{id:"osm",type:"raster",source:"osm"}]
      }});
    } catch {queueMicrotask(()=>fail(true));return}
    map.current=instance;
    observe(instance);
    instance.addControl(new NavigationControl({showCompass:false}));
    instance.on("error",()=>fail(true));
    return ()=>{instance.remove();map.current=null};
  },[observe]);
  useEffect(()=>{
    const instance=map.current;
    const container=root.current;
    if (!instance || !container) return;
    const pins=markers.current;
    const bounds=new LngLatBounds();
    let origin: Marker | undefined;
    for(const shop of list){
      if(!shop.coords) continue;
      const el=document.createElement("button");
      el.type="button";
      const external=shop.source==="OPENSTREETMAP";
      el.title=(external?"External: ":"MechNow: ")+(shop.name || (external?shop.category:""));
      el.setAttribute("aria-label","Show "+el.title);
      el.className="grid size-10 place-items-center rounded-full border-2 border-white bg-brand-700 font-bold text-white shadow-md aria-pressed:z-10 aria-pressed:bg-slate-900 aria-pressed:ring-4 aria-pressed:ring-brand-600";
      if(external) el.className=el.className.replace("bg-brand-700","bg-amber-700").replace("rounded-full","rounded-lg");
      el.textContent=external?"OSM":shop.name.slice(0,2).toUpperCase();
      el.onclick=()=>click.current(shop.id);
      pins.set(shop.id,new Marker({element:el}).setLngLat(shop.coords).addTo(instance));
      bounds.extend(shop.coords);
    }
    if (customer && Number.isFinite(customer.lat) && Number.isFinite(customer.lng)) {
      const el=document.createElement("div");
      el.className="grid size-11 place-items-center rounded-full border-4 border-white bg-[#12304A] text-xs font-bold text-white shadow-lg";
      el.textContent=manual?"Pin":"You"; el.title=manual?"Search location":"You are here"; el.setAttribute("aria-label",el.title);
      origin=new Marker({element:el}).setLngLat([customer.lng,customer.lat]).addTo(instance);
      bounds.extend([customer.lng,customer.lat]);
    }
    const fit=()=>{
      if(container.clientWidth && !bounds.isEmpty()){
        instance.resize();
        instance.fitBounds(bounds,{padding:60,maxZoom:12,duration:0});
      }
    };
    // Keep the real LngLat anchors. Separate overlapping screen symbols after each move.
    const spread=()=>{
      const occupied:{x:number;y:number}[]=customer?[instance.project(customer)]:[];
      for (const marker of pins.values()) {
        const p=instance.project(marker.getLngLat());
        let dx=0,dy=0;
        for(let i=1;i<=36 && occupied.some(q=>Math.hypot(q.x-p.x-dx,q.y-p.y-dy)<41);i++){
          const angle=i*Math.PI/3, radius=45*Math.ceil(i/6);
          dx=radius*Math.cos(angle);dy=radius*Math.sin(angle);
        }
        marker.setOffset([dx,dy]);
        occupied.push({x:p.x+dx,y:p.y+dy});
      }
    };
    instance.on("moveend",spread);
    const resize=new ResizeObserver(fit);
    resize.observe(container);
    fit();spread();
    return ()=>{instance.off("moveend",spread);resize.disconnect();origin?.remove();pins.forEach(pin=>pin.remove());pins.clear()};
  },[list,customer,manual]);
  useEffect(()=>{
    markers.current.forEach((marker,id)=>marker.getElement().setAttribute("aria-pressed",String(id===selected)));
    const pin=markers.current.get(selected);
    if(pin) map.current?.jumpTo({center:pin.getLngLat()});
  },[selected,visible,list]);
  return <>
    {!error&&indicator}<div ref={root} className="h-full w-full"/>
    <p role="status" className="absolute top-3 left-3 max-w-[70%] rounded-lg bg-white px-3 py-2 text-xs shadow">
      {error?"Map unavailable. Use the list to book.":!customer?"Your location is unavailable; showing mechanic locations.":!list.some(m=>m.coords)?"No mapped service areas":list.some(m=>m.id===selected&&!m.coords)?"Service area unavailable":manual?"Search location and approximate service areas":"You are here · Approximate service areas"}
      {list.some(m=>m.source==="OPENSTREETMAP") && <span className="block">Green circle: MechNow &middot; Amber OSM square: external</span>}
    </p>
  </>;
}

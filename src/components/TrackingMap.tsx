"use client";
import { useMapLoading } from "@/components/ui/MapLoading";
import { useEffect, useRef, useState } from "react";
import { Map as MapLibre, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

export type TrackingLocation={userId:string;role?:string;latitude:string|number;longitude:string|number;recordedAt:string;accuracy?:string|null};
type Props={locations:TrackingLocation[]; route?: {type:"LineString";coordinates:[number,number][]}|null};

const colors:Record<string,string>={CUSTOMER:"#12304A",MECHANIC:"#00B894"};
function label(location:TrackingLocation) {
  return location.role==="MECHANIC" ? "Mechanic location" : location.role==="CUSTOMER" ? "Customer location" : "Participant location";
}
function markerElement(location:TrackingLocation) {
  const el=document.createElement("div");
  el.className="mechnow-tracking-marker";
  Object.assign(el.style,{width:"32px",height:"32px",display:"grid",placeItems:"center",borderRadius:"9999px",border:"3px solid #ffffff",fontSize:"13px",fontWeight:"700",fontFamily:"Arial,sans-serif",color:"#ffffff",boxShadow:"0 2px 8px rgba(0,0,0,.45)",cursor:"pointer",lineHeight:"1",zIndex:"10"});
  el.style.backgroundColor=colors[location.role??""]??"#64748B";
  el.textContent=location.role==="MECHANIC"?"M":location.role==="CUSTOMER"?"C":"•";
  el.title=label(location); el.setAttribute("aria-label",label(location));
  return el;
}
export function TrackingMap({locations,route}:Props) {
  const {observe,indicator}=useMapLoading();
  const element=useRef<HTMLDivElement>(null), overlay=useRef<HTMLDivElement>(null), map=useRef<MapLibre|null>(null), markers=useRef<Record<string,Marker>>({});
  const [ready,setReady]=useState(false);
  useEffect(()=>{ if(!element.current) return; setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs",import.meta.url).href);
    const configured=process.env.NEXT_PUBLIC_OSM_TILE_URL?.trim()||"https://tile.openstreetmap.org/{z}/{x}/{y}.png";
    const tiles=configured.includes("tile.openstreetmap.org")?[configured,"https://a.tile.openstreetmap.org/{z}/{x}/{y}.png","https://b.tile.openstreetmap.org/{z}/{x}/{y}.png","https://c.tile.openstreetmap.org/{z}/{x}/{y}.png"]:[configured];
    const m=new MapLibre({container:element.current,center:[78.96,20.59],zoom:4,style:{version:8,sources:{osm:{type:"raster",tiles,tileSize:256}},layers:[{id:"osm",type:"raster",source:"osm"}]}});
    observe(m);
    m.addControl(new NavigationControl({showCompass:false}));
    const addRoute=()=>{if(m.getSource("participant-route"))return;m.addSource("participant-route",{type:"geojson",data:{type:"FeatureCollection",features:[]}});m.addLayer({id:"participant-route-line",type:"line",source:"participant-route",paint:{"line-color":"#64748B","line-width":3,"line-dasharray":[2,2]}});};
    const markReady=()=>{m.resize();addRoute();setReady(true);};
    m.on("load",markReady); map.current=m; const currentMarkers=markers.current;
    if(m.loaded()) markReady();
    return()=>{Object.values(currentMarkers).forEach(x=>x.remove());m.remove();};
  },[observe]);
  useEffect(()=>{const m=map.current;if(!m||!locations.length)return; const valid=locations.filter(x=>Number.isFinite(Number(x.latitude))&&Number.isFinite(Number(x.longitude)));
    const bounds=valid.map(x=>[Number(x.longitude),Number(x.latitude)] as [number,number]);
    const seen=new Map<string,number>();
    valid.forEach(x=>{const pos:[number,number]=[Number(x.longitude),Number(x.latitude)];const key=pos.join(",");const index=seen.get(key)??0;seen.set(key,index+1);let marker=markers.current[x.userId];if(!marker){marker=new Marker({element:markerElement(x),anchor:"bottom",offset:index?[(index%2?1:-1)*18,index>1?18:0]:[0,0]}).setLngLat(pos).addTo(m);markers.current[x.userId]=marker;}else {marker.setLngLat(pos);marker.setOffset(index?[(index%2?1:-1)*18,index>1?18:0]:[0,0]);}const element=marker.getElement();element.title=label(x);element.setAttribute("aria-label",label(x));});
    const active=new Set(valid.map(x=>x.userId));
    Object.keys(markers.current).forEach(id=>{if(!active.has(id)){markers.current[id].remove();delete markers.current[id];}});
    const source=m.getSource("participant-route") as {setData:(data:GeoJSON.GeoJSON)=>void}|undefined;
    if(source && bounds.length>=2)source.setData({type:"Feature",geometry:route??{type:"LineString",coordinates:bounds},properties:{}});
    if(bounds.length>1)m.fitBounds([bounds[0],bounds[1]],{padding:50,maxZoom:15});else if(bounds.length===1)m.jumpTo({center:bounds[0],zoom:14});
    const drawOverlay=()=>{if(!overlay.current)return;overlay.current.replaceChildren();valid.forEach(x=>{const projected=m.project([Number(x.longitude),Number(x.latitude)]);const duplicate=valid.filter(y=>y.latitude===x.latitude&&y.longitude===x.longitude).length>1;const el=document.createElement("div");Object.assign(el.style,{position:"absolute",left:`${projected.x+(duplicate&&x.role==="MECHANIC"?18:0)}px`,top:`${projected.y+(duplicate&&x.role==="CUSTOMER"?-18:0)}px`,transform:"translate(-50%,-100%)",width:"38px",height:"38px",display:"grid",placeItems:"center",borderRadius:"50%",border:"3px solid white",background:colors[x.role??""]??"#64748B",color:"white",font:"700 15px Arial",boxShadow:"0 2px 8px rgba(0,0,0,.5)",zIndex:"100",pointerEvents:"auto"});el.textContent=x.role==="MECHANIC"?"M":x.role==="CUSTOMER"?"C":"•";el.title=label(x);el.setAttribute("aria-label",label(x));overlay.current?.appendChild(el);});};
    drawOverlay();m.once("idle",drawOverlay);m.on("move",drawOverlay);return()=>{m.off("move",drawOverlay);};
  },[locations,ready,route]);
  return <div className="space-y-2"><div className="flex flex-wrap gap-3 text-xs text-muted" aria-label="Map legend"><span><i className="mr-1 inline-block size-2 rounded-full bg-[#12304A]"/>Customer</span><span><i className="mr-1 inline-block size-2 rounded-full bg-[#00B894]"/>Mechanic</span><span className="text-muted">{route?"Road route from OSRM.":"Dashed line is a direct connection; road routing is unavailable."}</span></div><div className="relative">{!ready&&indicator}<div ref={element} className="mechnow-map-container relative h-72 w-full overflow-hidden rounded-xl border border-line"><div className="pointer-events-none absolute inset-0 z-10" ref={overlay}/></div></div></div>;
}

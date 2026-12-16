"use client";
import { useEffect, useRef } from "react";
import { Map as MapLibre, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
type Location={userId:string;latitude:string|number;longitude:string|number;recordedAt:string;accuracy?:string|null};
export function TrackingMap({locations}:{locations:Location[]}) {
  const element=useRef<HTMLDivElement>(null), map=useRef<MapLibre|null>(null), markers=useRef<Record<string,Marker>>({});
  useEffect(()=>{ if(!element.current) return; setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs",import.meta.url).href); const m=new MapLibre({container:element.current,center:[78.96,20.59],zoom:4,style:{version:8,sources:{osm:{type:"raster",tiles:[process.env.NEXT_PUBLIC_OSM_TILE_URL ?? "https://tile.openstreetmap.org/{z}/{x}/{y}.png"],tileSize:256}},layers:[{id:"osm",type:"raster",source:"osm"}]}}); m.addControl(new NavigationControl({showCompass:false})); map.current=m; const currentMarkers=markers.current; return()=>{Object.values(currentMarkers).forEach(x=>x.remove());m.remove();}; },[]);
  useEffect(()=>{ const m=map.current;if(!m||!locations.length)return; const bounds=locations.map(x=>[Number(x.longitude),Number(x.latitude)] as [number,number]); locations.forEach((x,i)=>{const pos:[number,number]=[Number(x.longitude),Number(x.latitude)];let marker=markers.current[x.userId];if(!marker){marker=new Marker({color:i===0?"#12304A":"#00B894"}).setLngLat(pos).addTo(m);markers.current[x.userId]=marker;}else marker.setLngLat(pos);}); if(bounds.length>1)m.fitBounds([bounds[0],bounds[1]],{padding:50,maxZoom:15});else m.jumpTo({center:bounds[0],zoom:14}); },[locations]);
  return <div className="h-72 w-full overflow-hidden rounded-xl border border-line" ref={element}/>;
}

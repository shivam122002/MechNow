"use client";
import { useMapLoading } from "@/components/ui/MapLoading";
import { useEffect, useRef, useState } from "react";
import { Map, Marker, NavigationControl, setWorkerUrl } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

const OSM_TILE_URL = process.env.NEXT_PUBLIC_OSM_TILE_URL ?? "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

type Pin = {lat:number;lng:number};
export default function ServiceMap({center,pin,select}:{
  center:Pin|null;pin:Pin|null;select:(pin:Pin)=>void;
}) {
  const {observe,indicator}=useMapLoading();
  const element=useRef<HTMLDivElement>(null);
  const instance = useRef<Map|null>(null);
  const initial = useRef(pin ?? center);
  const pick = useRef(select);
  const [error,setError] = useState(false);
  useEffect(()=>{pick.current=select;},[select]);

  useEffect(()=>{
    const start = initial.current;
    let map:Map;
    try {
      // Resolve Next's hashed asset instead of guessing a sibling of the bundled chunk.
      setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
      map = new Map({
        container:element.current!,
        center:start ?? [78.96,20.59],zoom:start ? 13 : 4,
        style:{version:8,sources:{osm:{
          type:"raster",tiles:[OSM_TILE_URL],
          tileSize:256,maxzoom:19,
          attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        }},layers:[{id:"osm",type:"raster",source:"osm"}]},
      });
    } catch {
      queueMicrotask(()=>setError(true));
      return;
    }
    instance.current = map;
    observe(map);
    map.addControl(new NavigationControl({showCompass:false}));
    map.on("click",event=>pick.current(event.lngLat.wrap()));
    map.on("error",()=>setError(true));
    map.on("idle",()=>{if(map.areTilesLoaded()) setError(false);});
    return ()=>{instance.current=null;map.remove();};
  },[observe]);

  useEffect(()=>{
    const map = instance.current;
    if (!map || !pin) return;
    const marker = new Marker({color:"#00866A"}).setLngLat(pin).addTo(map);
    map.jumpTo({center:pin,zoom:Math.max(map.getZoom(),15)});
    return ()=>{marker.remove();};
  },[pin]);

  return <div className="space-y-2">
    <p className="text-sm">Tap the map to place a pin, or pan and select the map centre.</p>
    <div className="relative"><div ref={element} className="h-60 w-full overflow-hidden rounded-xl border border-line"/>{!error&&indicator}</div>
    {error && <p role="status">Map unavailable. You can still use GPS or enter an address.</p>}
    <button type="button" className="py-2 font-semibold text-brand-700" onClick={()=>{
      const center = instance.current?.getCenter();
      if (center) select(center.wrap());
    }}>Set Pin Here</button>
  </div>;
}

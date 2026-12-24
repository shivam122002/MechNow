import {render,screen,renderHook,waitFor} from "@testing-library/react";
import {useExternal} from "@/components/customer/ExternalResults";
import {it,expect,vi} from "vitest";
import {GoogleCard} from "@/components/customer/GoogleResults";
it("attributes external listings without platform actions or map markers",()=>{
  render(<GoogleCard shop={{id:"google-abc",source:"GOOGLE_PLACES",canBook:false,
    name:"Test",url:"https://maps.google.com/",credits:[]}}/>);
  expect(screen.getByRole("article").textContent).toContain("Google Maps Listing");
  expect(screen.getByText("Get Directions").getAttribute("href")).toContain("destination_place_id=abc");
  expect(screen.queryByText(/Book Now|Call Now|Verified|View on Map/)).toBeNull();
});

it.each(["limit","disabled","unavailable","ok","success","both down"])("handles %s after one submission",async status=>{
  const searchId=crypto.randomUUID();
  sessionStorage.setItem("mechnow:discovery",searchId);
  const fetcher=vi.fn(async(_url:string,options:RequestInit)=>{
    if(options.method==="POST") return Response.json(status==="success" ?
      {status:"ok",googlePlaces:[{id:"google-abc"}]} : {status,googlePlaces:[]});
    return status==="both down" ? new Response(null,{status:503}) :
      Response.json({enabled:true,externalMechanics:[{id:"osm-node-1"}]});
  });
  vi.stubGlobal("fetch",fetcher);
  try{
    const useSearch=()=>useExternal({location:"24,75",searchId},true,true);
    const view=renderHook(useSearch);
    await waitFor(()=>expect(view.result.current.pending).toBe(false));
    expect(view.result.current.places.length).toBe(status==="success"?1:0);
    expect(view.result.current.rows.length).toBe(["success","both down"].includes(status)?0:1);
    expect(view.result.current.failed).toBe(status==="both down");
    expect(fetcher).toHaveBeenCalledTimes(status==="success"?1:2);
    view.unmount();
    const reload=renderHook(useSearch);
    await waitFor(()=>expect(reload.result.current.pending).toBe(false));
    expect(fetcher.mock.calls.filter(([,options])=>options.method==="POST")).toHaveLength(1);
    reload.unmount();
  }finally{vi.unstubAllGlobals()}
});

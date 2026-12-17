import { Check, Circle } from "lucide-react";
import { Card } from "@/components/ui/card";

const stages = [
  ["REQUESTED", "Requested"], ["ACCEPTED", "Accepted"],
  ["ON_THE_WAY", "On the Way"], ["ARRIVED", "Arrived"],
  ["ESTIMATE_PENDING", "Estimate Pending"], ["ESTIMATE_APPROVED", "Estimate Approved"],
  ["SERVICE_IN_PROGRESS", "Service in Progress"], ["COMPLETED", "Completed"],
] as const;

export function Timestamp({at}: {at: Date}) {
  return <time className="block text-xs text-muted" dateTime={at.toISOString()}>
    {at.toLocaleString("en-IN", {timeZone:"Asia/Kolkata",dateStyle:"medium",timeStyle:"short"})} IST
  </time>;
}

export function ServiceTimeline({recorded,status}:{recorded:Map<string,Date>;status:string}){
  return <Card className="min-w-0 p-5">
        <h2 className="text-lg font-bold">Service timeline</h2>
        <ol className="mt-4 space-y-4">
          {stages.map(([key,label])=>{
            const at = recorded.get(key);
            const current = key === status;
            return <li key={key} aria-current={current ? "step" : undefined}
              className={"flex items-start gap-3 " + (current ? "font-bold text-brand-700" : at ? "text-ink" : "text-muted")}>
              {at ? <Check className="text-brand-700" size={18}/> : <Circle size={16}/>}
              <div>{label}{current && <span className="ml-2 text-xs">Current</span>}
                {at && <Timestamp at={at}/>}</div>
            </li>;
          })}
          {status==="CANCELLED" && <li aria-current="step" className="flex gap-3 font-bold text-red-800">
            <Circle size={16}/><div>Cancelled{recorded.has(status) && <Timestamp at={recorded.get(status)!}/>}</div>
          </li>}
        </ol>
        <p className="mt-4 text-xs text-muted">Times are shown only for recorded events. Repeated stages show the latest event.</p>
      </Card>;
}

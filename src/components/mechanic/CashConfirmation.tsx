"use client";
import {Button} from "@/components/ui/button";

export function CashConfirmation({id,amount,name}:{id:string;amount:number;name:string}){
  const value="₹"+amount.toLocaleString("en-IN");
  return <form action="/api/payment" method="post" className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4"
    onSubmit={event=>{if(!confirm("Confirm "+value+" cash received from "+(name||"the customer")+"?"))event.preventDefault()}}>
    <input type="hidden" name="id" value={id}/><input type="hidden" name="action" value="cash"/>
    <p>Only confirm after collecting {value} in cash.</p>
    <Button type="submit">Confirm cash payment · {value}</Button>
  </form>;
}

"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, handler: (response: {error?: {description?: string}}) => void) => void }; } }

export function PaymentAction({id,action,amount,name,redirectTo}:{id:string;action:"pay"|"cash"|"cash-request";amount?:number;name?:string;redirectTo?:string}) {
  const router=useRouter();
  const [busy,setBusy]=useState(false),[error,setError]=useState(""),[confirmOpen,setConfirmOpen]=useState(false);
  const cash=action==="cash", cashRequest=action==="cash-request";
  const value=amount ? "₹"+amount.toLocaleString("en-IN") : "payment";
  async function submit(){
    if(busy)return;
    if(cash || cashRequest){setConfirmOpen(true);return;}
    await processPayment();
  }
  async function processPayment(){
    if(busy)return;
    setBusy(true);setError("");
    try {
      const response=await fetch("/api/payment",{method:"POST",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({id,action})});
      const data=await response.json().catch(()=>({}));
      if(!response.ok){setError(data.error||"Payment could not be completed.");return;}
      if (data.pending) { router.replace(`${redirectTo??`/customer/bookings/${encodeURIComponent(id)}`}?saved=cash-request`); router.refresh(); return; }
      if (data.provider === "razorpay") {
        const loaded = await new Promise<boolean>(resolve => { const existing=document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]'); if(existing)return resolve(true); const script=document.createElement("script"); script.src="https://checkout.razorpay.com/v1/checkout.js"; script.onload=()=>resolve(true); script.onerror=()=>resolve(false); document.body.appendChild(script); });
        if (!loaded || !window.Razorpay) { setError("Razorpay checkout could not be loaded."); return; }
        await new Promise<void>(resolve => { const Razorpay=window.Razorpay; if(!Razorpay)return resolve(); const checkout=new Razorpay({key:data.keyId,amount:data.amount,currency:data.currency,name:"MECHNOW",description:"Roadside assistance service",order_id:data.orderId,handler:async (result:{razorpay_payment_id:string;razorpay_order_id:string;razorpay_signature:string})=>{ const verified=await fetch("/api/payment",{method:"PUT",headers:{"content-type":"application/x-www-form-urlencoded"},body:new URLSearchParams({id,orderId:result.razorpay_order_id,paymentId:result.razorpay_payment_id,signature:result.razorpay_signature})}); if(!verified.ok){const body=await verified.json().catch(()=>({}));setError(body.error||"Payment verification failed.");}else{router.replace(`${redirectTo??`/customer/bookings/${encodeURIComponent(id)}`}?saved=payment`);router.refresh();} resolve(); },modal:{ondismiss:()=>{setError("Payment was cancelled.");resolve();}}}); checkout.on("payment.failed", failure => { setError(failure.error?.description || "Razorpay payment failed."); resolve(); }); checkout.open(); });
        return;
      }
      router.replace(`${redirectTo??`/customer/bookings/${encodeURIComponent(id)}`}?saved=${cash?"cash":"payment"}`);
      router.refresh();
    } catch { setError("Payment service is temporarily unavailable. Try again."); }
    finally {setBusy(false);}
  }
  return <div className="space-y-2">
    <Button type="button" loading={busy} onClick={()=>void submit()}>{cash?`Confirm cash payment · ${value}`:"Pay securely"}</Button>
    {error&&<p role="alert" className="text-sm text-red-700">{error}</p>}
    <ConfirmDialog open={confirmOpen} title={cashRequest?"Request cash payment":"Confirm cash payment"} description={cashRequest?`Choose cash payment for ${value}. Your mechanic will confirm after receiving the cash.`:`Confirm ${value} cash received from ${name||"the customer"}? This records the payment and cannot be undone.`} confirmLabel={cashRequest?"Request cash payment":"Confirm payment"} danger={!cashRequest} onCancel={()=>setConfirmOpen(false)} onConfirm={()=>{setConfirmOpen(false);void processPayment()}}/>
  </div>;
}

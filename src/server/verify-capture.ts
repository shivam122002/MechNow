import {AppError} from "./errors";

export async function verifyCapture(key:string,secret:string,orderId:string,paymentId:string,booking:string,amount:number){
  if(!/^order_[a-zA-Z0-9]+$/.test(orderId)||!/^pay_[a-zA-Z0-9]+$/.test(paymentId))return false;
  const headers={Authorization:"Basic "+Buffer.from(key+":"+secret).toString("base64")};
  async function lookup(path:string){
    const response=await fetch("https://api.razorpay.com/v1/"+path,{
      headers,redirect:"error",cache:"no-store",signal:AbortSignal.timeout(7000)
    });
    if(!response.ok)throw new AppError("PAYMENT_ERROR",502,"CAPTURE_UNAVAILABLE");
    return response.json();
  }
  const [order,payment]=await Promise.all([lookup("orders/"+orderId),lookup("payments/"+paymentId)]);
  return order?.id===orderId && order.notes?.bookingId===booking && order.amount===amount &&
    order.currency==="INR" && payment?.id===paymentId && payment.order_id===orderId &&
    payment.currency==="INR" && payment.amount===amount && payment.status==="captured" &&
    payment.captured===true && payment.amount_refunded===0;
}

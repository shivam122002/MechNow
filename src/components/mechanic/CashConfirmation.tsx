import { PaymentAction } from "@/components/PaymentAction";

export function CashConfirmation({id,amount,name}:{id:string;amount:number;name:string}){
  const value="₹"+amount.toLocaleString("en-IN");
  return <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
    <p>Only confirm after collecting {value} in cash.</p>
    <PaymentAction id={id} action="cash" amount={amount} name={name} redirectTo={`/mechanic/bookings/${id}`}/>
  </div>;
}

const positive=new Set(["COMPLETED","PAYMENT_COMPLETED","PAID","APPROVED","ONLINE","ACTIVE","VISIBLE","RESOLVED","CASH_CONFIRMED","SUCCEEDED"]);
const warning=new Set(["PENDING","PENDING_VERIFICATION","UNDER_REVIEW","ACCEPTED","ON_THE_WAY","IN_PROGRESS","UNCONFIRMED","REPORTED","ESTIMATE_PENDING","ESTIMATE_APPROVED"]);
const danger=new Set(["CANCELLED","REJECTED","SUSPENDED","DISPUTED","OPEN","HIDDEN","FAILED"]);
export function StatusBadge({status}:{status:string}) {
  const value=status.replaceAll(" ","_").toUpperCase();
  const tone=positive.has(value)?"bg-brand-50 text-brand-700 border-brand-200":warning.has(value)?"bg-amber-50 text-amber-700 border-amber-200":"";
  const classes=danger.has(value)?"bg-red-50 text-red-800 border-red-200":tone||"bg-slate-100 text-muted border-slate-200";
  return <span className={`inline-flex items-center gap-1.5 max-w-full whitespace-normal [overflow-wrap:normal] sm:whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-bold ${classes}`}>{status.replaceAll("_"," ")}</span>;
}

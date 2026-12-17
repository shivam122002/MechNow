"use client";
import { useRouter } from "next/navigation";
import { useRef, useState, type ReactNode } from "react";
import { useReady } from "../useReady";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
export function Action({
  action,
  vehicle,
  mechanic = false,
  disabled = false,
  label,
  id,
  children,
  to,
}: {
  action: string;
  vehicle?:string;
  mechanic?: boolean;
  disabled?: boolean;
  label: string;
  id?: string;
  children?: ReactNode;
  to: string;
}) {
  const formRef=useRef<HTMLFormElement>(null);
  const ready = useReady();
  const router = useRouter();
  const [busy, setBusy] = useState(false), [error, setError] = useState(""), [confirmOpen,setConfirmOpen]=useState(false), [confirmed,setConfirmed]=useState(false);
  return (
    <form ref={formRef}
      method="post"
      className="grid gap-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (["cancel","remove","reject","delete"].includes(action) && !confirmed) { setConfirmOpen(true); return; }
        if(confirmed)setConfirmed(false);
        const body = new FormData(e.currentTarget);
        body.set("action", action);
        if (id) body.set("id", id);
        setError("");
        setBusy(true);
        try {
          const res = await fetch(
            mechanic ? "/api/mechanic" : "/api/customer",
            { method: "POST", body },
          );
          if (res.ok) {
            router.replace(
              (mechanic ? "/mechanic/" : "/customer/") +
                to +
                "?saved=" +
                action,
            );
            router.refresh();
            setBusy(false);
            return;
          }
          setError((await res.json()).error);
          if (res.status === 409) router.refresh();
        } catch {
          setError("Could not save. Please try again.");
        }
        setBusy(false);
      }}
    >
      {children}
      <ConfirmDialog open={confirmOpen} title={action==="cancel"?"Cancel service request":action==="remove"?"Remove vehicle":action==="reject"?"Reject request":"Delete record"} description={action==="remove"?`Remove ${vehicle||"this vehicle"} from your garage? This cannot be undone.`:`${action==="cancel"?"Cancel this service request?":"Confirm this action?"} This decision will be recorded.`} danger onCancel={()=>setConfirmOpen(false)} onConfirm={()=>{setConfirmed(true);setConfirmOpen(false);requestAnimationFrame(()=>formRef.current?.requestSubmit())}}/>
      {error && <p role="alert" aria-live="assertive">{error}</p>}
      <Button
        type="submit"
        disabled={disabled || !ready}
        variant={
          ["reject", "delete", "remove"].includes(action) ? "danger" : "primary"
        }
        loading={busy}
      >
        {label}
      </Button>
    </form>
  );
}

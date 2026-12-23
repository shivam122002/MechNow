import { hidden } from "@/lib/seo";
import { forbidden } from "next/navigation";

export const metadata = { title: "Access denied | MechNow", robots: hidden };

export default function AccessDenied(){
  forbidden();
}

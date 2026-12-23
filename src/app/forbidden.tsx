import { hidden } from "@/lib/seo";
import { Recovery } from "@/components/errors/Recovery";
export const metadata = { title: "Access denied | MechNow", robots: hidden };
export default function Page(){return <Recovery kind="denied"/>;}

import { hidden } from "@/lib/seo";
import { Recovery } from "@/components/errors/Recovery";
export const metadata = { title: "Maintenance | MechNow", robots: hidden };

export default function Maintenance(){return <Recovery kind="maintenance"/>;}

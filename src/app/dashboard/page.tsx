import { dashboard, requirePage } from "@/server/access";
import { redirect } from "next/navigation";

export default async function Dashboard() {
  redirect(dashboard((await requirePage("/dashboard")).role));
}

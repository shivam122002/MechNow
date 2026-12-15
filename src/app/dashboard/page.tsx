import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/server/auth";

export default async function Dashboard() {
  const session = await auth().api.getSession({headers: await headers()});
  redirect(session ? "/portal/" + session.user.role.toLowerCase() : "/login");
}

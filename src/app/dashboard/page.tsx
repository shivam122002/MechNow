import {auth} from "@/server/auth";
import {headers} from "next/headers";
import {redirect} from "next/navigation";
import {Logout} from "@/components/Logout";
export default async function Dashboard(){const session=await auth().api.getSession({headers:await headers()});if(!session)redirect("/login");return <main className="mx-auto my-16 max-w-xl rounded-xl bg-white p-8"><h1 className="text-2xl">Welcome, {session.user.name}</h1><p className="my-4">{session.user.email} · {session.user.role}</p><Logout/></main>}

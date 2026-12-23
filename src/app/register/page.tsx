import { hidden } from "@/lib/seo";
import {AuthForm} from "@/components/AuthForm";
export const metadata = { title: "Create a customer account | MechNow", robots: hidden };

export default async function Page({searchParams}:{searchParams:Promise<{token?:string}>}){return <AuthForm mode="register" token={(await searchParams).token}/>}

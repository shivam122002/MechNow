import { hidden } from "@/lib/seo";
import {AuthForm} from "@/components/AuthForm";
export const metadata = { title: "Forgot password | MechNow", robots: hidden };

export default async function Page({searchParams}:{searchParams:Promise<{token?:string}>}){return <AuthForm mode="forgot-password" token={(await searchParams).token}/>}

import { hidden } from "@/lib/seo";
import {AuthForm} from "@/components/AuthForm";
import { safeNext } from "@/server/access";
export const metadata = { title: "Log in | MechNow", robots: hidden };

export default async function Page({searchParams}:{searchParams:Promise<{next?:string}>}) {
  return <AuthForm mode="login" destination={safeNext((await searchParams).next)} />
}

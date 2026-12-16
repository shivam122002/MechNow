import {AuthForm} from "@/components/AuthForm";
import { safeNext } from "@/server/access";
export default async function Page({searchParams}:{searchParams:Promise<{next?:string}>}) {
  return <AuthForm mode="login" destination={safeNext((await searchParams).next)} />
}

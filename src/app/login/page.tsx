import {AuthForm} from "@/components/AuthForm";
export default async function Page({searchParams}:{searchParams:Promise<{token?:string}>}){return <AuthForm mode="login" token={(await searchParams).token}/>}

import { hidden } from "@/lib/seo";
import {AuthForm} from "@/components/AuthForm";
export const metadata = { title: "Apply as a mechanic | MechNow", robots: hidden };

export default function Page(){return <AuthForm mode="register" mechanic/>}

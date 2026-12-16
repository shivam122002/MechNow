"use client";
import {useRouter} from "next/navigation";
import { createAuthClient } from "better-auth/react";
export function Logout(){const router=useRouter();return <button onClick={async()=>{const result=await createAuthClient().signOut();if(!result.error)router.replace("/login");}}>Log out</button>}

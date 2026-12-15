"use client";
import { createAuthClient } from "better-auth/react";
export function Logout(){return <button onClick={async()=>{const result=await createAuthClient().signOut();if(!result.error)window.location.assign("/login");}}>Log out</button>}

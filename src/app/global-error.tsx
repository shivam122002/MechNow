"use client";
import "./globals.css";
import {RouteFailure,type FailureProps} from "@/components/errors/Recovery";
export default function GlobalError(props:FailureProps){
  return <html lang="en-IN"><body><RouteFailure {...props}/></body></html>;
}

import { z } from "zod";
import { current } from "@/server/profile";
import { runOperation } from "@/server/operation";
import { resolveTranslation } from "@/server/translations";

const input=z.strictObject({message:z.number().int().positive().max(2147483647).optional(),retry:z.boolean().optional()});

export async function POST(request:Request,{params}:{params:Promise<{id:string}>}){
  return runOperation(async()=>{
    const actor=await current();
    if(!actor) return new Response(null,{status:401});
    if(request.headers.get("origin")!==new URL(request.url).origin ||
      !["CUSTOMER","MECHANIC"].includes(actor.role)) return new Response(null,{status:403});
    const {id}=await params;
    if(!z.uuid().safeParse(id).success || Number(request.headers.get("content-length"))>512)
      return new Response(null,{status:400});
    const body=input.safeParse(await request.json().catch(()=>null));
    if(!body.success) return new Response(null,{status:400});
    const data=await resolveTranslation({booking:id,message:body.data.message},actor,body.data.retry?"retry":"read");
    return data ? Response.json(data,{headers:{"Cache-Control":"private, no-store"}})
      : new Response(null,{status:404});
  });
}

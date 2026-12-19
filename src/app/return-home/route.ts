import {current} from "@/server/profile";
import {dashboard} from "@/server/access";
import {classify,report} from "@/server/errors";

export async function GET(){
  let destination="/";
  try {
    const actor=await current();
    if(actor) destination=dashboard(actor.role);
  } catch(error) {
    report(classify(error));
  }
  return new Response(null,{status:303,headers:{Location:destination,"Cache-Control":"private, no-store"}});
}

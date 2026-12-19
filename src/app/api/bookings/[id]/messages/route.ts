import { api } from "@/server/errors";
import { conversation } from "@/server/messages";

async function handle(request: Request, {params}: {params: Promise<{id:string}>}) {
  return conversation(request,(await params).id);
}

const handleGET = handle;
const handlePOST = handle;

export const GET = api("bookings/messages","GET",handleGET);
export const POST = api("bookings/messages","POST",handlePOST);

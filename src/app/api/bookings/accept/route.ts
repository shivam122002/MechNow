import { api } from "@/server/errors";
import { handle } from "@/server/work-handler";
function handlePOST(request: Request) {
  return handle(request, true);
}

export const POST = api("bookings/accept","POST",handlePOST);

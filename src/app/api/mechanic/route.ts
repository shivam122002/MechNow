import { api } from "@/server/errors";
import { handle } from "@/server/work-handler";
function handlePOST(request: Request) {
  return handle(request);
}

export const POST = api("mechanic","POST",handlePOST);

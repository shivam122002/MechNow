import { handle } from "@/server/work-handler";
export function POST(request: Request) {
  return handle(request, true);
}

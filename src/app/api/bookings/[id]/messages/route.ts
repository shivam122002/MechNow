import { conversation } from "@/server/messages";

async function handle(request: Request, {params}: {params: Promise<{id:string}>}) {
  return conversation(request,(await params).id);
}

export { handle as GET, handle as POST };

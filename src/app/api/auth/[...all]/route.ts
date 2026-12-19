import { api } from "@/server/errors";
import { auth } from "@/server/auth";
const handleGET = (request:Request) => auth().handler(request);
const handlePOST = handleGET;

export const GET = api("auth","GET",handleGET);
export const POST = api("auth","POST",handlePOST);

import { AsyncLocalStorage } from "node:async_hooks";
import { ZodError } from "zod";

const context = new AsyncLocalStorage<{id:string; module:string; operation:string}>();
export const requestId = () => context.getStore()?.id ?? crypto.randomUUID();

const messages = {
  VALIDATION_ERROR: "Check the highlighted details and try again.",
  AUTHENTICATION_ERROR: "Check your sign-in details or sign in again.",
  AUTHORIZATION_ERROR: "You do not have access to this action.",
  NOT_FOUND: "We couldn't find that record.",
  CONFLICT: "This record changed or already exists. Refresh before trying again.",
  RATE_LIMIT: "Too many attempts. Wait a moment and try again.",
  DATABASE_ERROR: "Data is temporarily unavailable. Check the latest status before retrying.",
  NETWORK_ERROR: "Connection interrupted. Check your connection and refresh.",
  EXTERNAL_SERVICE_ERROR: "The service is temporarily unavailable.",
  PAYMENT_ERROR: "Payment could not be confirmed. Check your booking before paying again.",
  UPLOAD_ERROR: "Check the file type and size before uploading again.",
  REALTIME_ERROR: "Live updates are unavailable. Refresh for the latest status.",
  TRANSLATION_ERROR: "Translation unavailable. Showing the original.",
  INTERNAL_SERVER_ERROR: "Something went wrong. Refresh to check your latest changes.",
};
type Category = keyof typeof messages;
type Fields = Record<string,string[]>;
export class AppError extends Error {
  constructor(readonly category:Category, readonly status:number,
    readonly code:string=category, readonly fields?:Fields, cause?:unknown) {
    super(messages[category],{cause});
  }
}

export function classify(error:unknown):AppError {
  if(error instanceof AppError) return error;
  if(error instanceof ZodError) return new AppError("VALIDATION_ERROR",400,"INVALID_FIELDS",
    Object.fromEntries(error.issues.map(i=>[String(i.path[0]??"form"),["Check this value."]])));
  let current=error;
  for(let i=0;i<5 && current && typeof current==="object";i++){
    const {code,cause,name,message}=current as Error & {code?:string};
    if(code==="23505" || code==="23503" || code==="40001" || code==="40P01")
      return new AppError("CONFLICT",409,"RECORD_CONFLICT",undefined,error);
    if(code==="23514" || code==="23502" || code==="22P02") return new AppError("VALIDATION_ERROR",422);
    if(code==="42P01" || code==="42703") return new AppError("DATABASE_ERROR",500,"SCHEMA_UNAVAILABLE");
    if(/^(08...|53...|57P0[123]|57014|ECONNREFUSED|ECONNRESET|ETIMEDOUT)$/.test(code??"") ||
      /timeout exceeded when trying to connect|connection terminated|failed query:/i.test(message??"") && !cause)
      return new AppError("DATABASE_ERROR",503);
    if(name==="TimeoutError" || name==="AbortError") return new AppError("NETWORK_ERROR",504);
    if(message==="fetch failed") return new AppError("NETWORK_ERROR",502);
    current=cause;
  }
  return new AppError("INTERNAL_SERVER_ERROR",500,"UNEXPECTED_FAILURE",undefined,error);
}

export function report(error:AppError,id=requestId()){
  const scope=context.getStore();
  const severity=error.status>=500?"ERROR":"WARN";
  const record={timestamp:new Date().toISOString(),severity,environment:process.env.NODE_ENV,
    module:scope?.module??"server",operation:scope?.operation??"background",correlationId:id,
    requestId:id,code:error.code,category:error.category,status:error.status};
  console[severity==="ERROR"?"error":"warn"](JSON.stringify(record));
}

const statuses:Record<number,Category>={400:"VALIDATION_ERROR",401:"AUTHENTICATION_ERROR",
  403:"AUTHORIZATION_ERROR",404:"NOT_FOUND",405:"VALIDATION_ERROR",409:"CONFLICT",413:"UPLOAD_ERROR",
  422:"VALIDATION_ERROR",429:"RATE_LIMIT",502:"EXTERNAL_SERVICE_ERROR",503:"EXTERNAL_SERVICE_ERROR",504:"NETWORK_ERROR"};

function failure(error:AppError, original?:Response, body?:Record<string,unknown>){
  const id=requestId();
  const {module,operation}=context.getStore()!;
  const auth=module==="auth";
  const message=!auth && error.status<500 && typeof body?.error==="string" ? body.error : error.message;
  const code=error.code;
  const retryable=operation==="GET" && [429,502,503,504].includes(error.status);
  const headers=new Headers(original?.headers);
  for(const key of ["content-length","content-encoding","content-type","etag"]) headers.delete(key);
  headers.set("Cache-Control","no-store");
  headers.set("X-Request-ID",id);
  report(error,id);
  return Response.json({success:false,error:message,message,code,category:error.category,
    retryable,fields:error.fields,correlationId:id,...(module==="health"?{status:"unavailable"}:{})},
    {status:error.status,headers});
}

export function api<A extends unknown[]>(module:string,operation:string,handler:(...args:A)=>Promise<Response>){
  return (...args:A)=>context.run({id:crypto.randomUUID(),module,operation},async()=>{
    try {
      const response=await handler(...args);
      if(response.status<400) return response;
      const status=response.status;
      const category=module==="payment" && status>=500?"PAYMENT_ERROR":statuses[status]??(status>=500?"INTERNAL_SERVER_ERROR":"VALIDATION_ERROR");
      const body=response.headers.get("content-type")?.includes("application/json")?await response.json():undefined;
      return failure(new AppError(category,status),response,body);
    } catch(error) {
      const mapped=classify(error);
      return failure(module==="payment" && mapped.category==="NETWORK_ERROR" ? new AppError("PAYMENT_ERROR",mapped.status) : mapped);
    }
  });
}

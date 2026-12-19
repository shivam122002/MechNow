import type { Instrumentation } from "next";

export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  const id=crypto.randomUUID();
  const digest=typeof error==="object" && error && "digest" in error ? String(error.digest) : "";
  console.error(JSON.stringify({
    timestamp:new Date().toISOString(),environment:process.env.NODE_ENV,
    severity:"ERROR",module:context.routeType,operation:request.method,
    code:"RENDER_OR_REQUEST_FAILED",requestId:id,correlationId:id,
    reference:/^\d{1,20}$/.test(digest)?digest:undefined
  }));
};

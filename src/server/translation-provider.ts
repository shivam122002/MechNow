import type { Language } from "@/lib/languages";

export class TranslationError extends Error {}
export interface TranslationService {
  version:string;
  translate(text:string, source:Language, target:Language, requestId?:string):Promise<string>;
}
export const enabled = () => process.env.TRANSLATION_ENABLED === "true";

export const provider:TranslationService = {
  version:process.env.TRANSLATION_MODEL_VERSION || "it2-200m-v1",
  async translate(text,source,target,requestId=crypto.randomUUID()) {
    const url = process.env.TRANSLATION_SERVICE_URL;
    const key = process.env.TRANSLATION_SERVICE_API_KEY;
    if (!url || !key) throw new TranslationError("configuration");
    const endpoint = new URL("/translate",url);
    if (endpoint.protocol !== "https:" && !["localhost","127.0.0.1"].includes(endpoint.hostname))
      throw new TranslationError("unsafe_endpoint");
    const response = await fetch(endpoint,{
      method:"POST",cache:"no-store",redirect:"error",signal:AbortSignal.timeout(15000),
      headers:{"Content-Type":"application/json","X-API-Key":key,"X-Request-ID":requestId},
      body:JSON.stringify({text,source_language:source,target_language:target}),
    });
    if(!response.ok) throw new TranslationError("http_"+response.status);
    const data = await response.json();
    if(data?.status!=="success" || data.model!==this.version || data.original_text!==text ||
       data.source_language!==source || data.target_language!==target ||
       typeof data.translated_text!=="string" || !data.translated_text.trim() || data.translated_text.length>6000)
      throw new TranslationError("invalid_response");
    return data.translated_text;
  },
};

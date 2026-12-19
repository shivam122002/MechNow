import labels from "../../translation-service/languages.json";
export const languages = labels;
export type Language = keyof typeof labels;
export const isLanguage = (code:unknown):code is Language =>
  typeof code === "string" && Object.hasOwn(labels,code);

// Script distinguishes the supported scripts. Devanagari needs a speaker hint.
export function sourceLanguage(text:string, hint?:string|null):Language {
  const clean = text.replace(/https?:\/\/\S+|\S+@\S+|[\w-]*\d[\w-]*/gi,"");
  if (/\p{Script=Kannada}/u.test(clean)) return "kan_Knda";
  if (/\p{Script=Tamil}/u.test(clean)) return "tam_Taml";
  if (/\p{Script=Devanagari}/u.test(clean)) {
    const words=clean.normalize("NFC").split(/[^\p{L}\p{M}]+/u);
    const marathi=words.some(word=>["आहे","आहेत","आहोत","वाटेत","लवकर","माझी","माझ्या"].includes(word));
    const hindi=words.some(word=>["मैं","हूँ","हूं","रहा","रही","हैं","मेरी","जल्दी"].includes(word));
    if(hindi!==marathi) return marathi?"mar_Deva":"hin_Deva";
    return hint === "mar_Deva" ? hint : "hin_Deva";
  }
  // Require a Hindi construction, not just Latin script or the profile setting.
  if (/\b(?:(?:aa|a|pahunch|pahuch)\s+(?:rha|raha|rhi|rahi|gaya|gya)\s+(?:hu|hun|hoon)|ra?aste\s+(?:me|mein|par)\s+(?:hi\s+)?(?:hu|hun|hoon)|jaldi\s+aao)\b/i.test(clean))
    return "hin_Deva";
  return "eng_Latn";
}

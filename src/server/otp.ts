export function otpEnabled() {
  return process.env.OTP_REQUIRED==="true";
}
export async function mobileCheck(phone: string, code?: string) {
  if(!otpEnabled())return false;
  if(!process.env.OTP_PROVIDER_URL || !process.env.OTP_PROVIDER_TOKEN) throw new Error("Incomplete OTP configuration");
  const endpoint = new URL(process.env.OTP_PROVIDER_URL);
  if (endpoint.protocol !== "https:") throw new Error("OTP requires HTTPS");
  const result = await fetch(endpoint, {
    method: "POST",
    redirect: "error",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.OTP_PROVIDER_TOKEN,
    },
    body: JSON.stringify({ action: code ? "verify" : "send", phone, code }),
  });
  if (!result.ok) throw new Error("OTP provider unavailable");
  const body = await result.json();
  return code ? body.verified === true : body.sent === true;
}

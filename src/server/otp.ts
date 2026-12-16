export function otpEnabled() {
  return Boolean(
    process.env.OTP_PROVIDER_URL && process.env.OTP_PROVIDER_TOKEN,
  );
}
export async function mobileCheck(phone: string, code?: string) {
  const endpoint = new URL(process.env.OTP_PROVIDER_URL!);
  if (endpoint.protocol !== "https:") return false;
  const result = await fetch(endpoint, {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + process.env.OTP_PROVIDER_TOKEN,
    },
    body: JSON.stringify({ action: code ? "verify" : "send", phone, code }),
  });
  if (!result.ok) return false;
  const body = await result.json();
  return code ? body.verified === true : body.sent === true;
}

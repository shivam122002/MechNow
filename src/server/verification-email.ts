function escapeHtml(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll("'", "&#39;");
}

export function verificationEmail(url: string, name?: string) {
  if (!["https:", "http:"].includes(new URL(url).protocol)) {
    throw new Error("Invalid verification link");
  }
  const link = escapeHtml(url);
  const first = name?.trim().split(/\s+/)[0];
  const greeting = first && first.length <= 40 ? `Hi ${first},` : "Hello,";
  const subject = "Verify your email for MechNow";
  const instruction = "Confirm your email address to continue setting up your MechNow account.";
  const safety = "Keep this link private. If you didn’t request this email, you can safely ignore it.";
  const text = [greeting, instruction, "Verify my email", url, safety, "The MechNow team"].join("\n\n");

  // Inline styles and presentation tables keep the message usable without external assets.
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${subject}</title></head>
<body style="margin:0;background:#F5F7FA;font-family:Arial,Helvetica,sans-serif;color:#12304A">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all">Confirm your email address to finish setting up your account.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F7FA">
<tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;table-layout:fixed;background:#FFFFFF;border:1px solid #E2E8F0;border-top:5px solid #00B894;border-radius:14px">
<tr><td style="padding:24px 6%;border-bottom:1px solid #E2E8F0;font-size:24px;font-weight:800;letter-spacing:-1px;color:#12304A">Mech<span style="color:#00775F">Now</span></td></tr>
<tr><td style="padding:30px 6%;font-size:16px;line-height:25px;color:#263746">
<h1 style="font-size:26px;line-height:33px;letter-spacing:-0.6px;color:#12304A;margin:0 0 20px">Verify your email address</h1>
<p style="margin:0 0 8px;overflow-wrap:anywhere;word-break:break-word">${escapeHtml(greeting)}</p>
<p style="margin:0 0 22px">${instruction}</p>
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td bgcolor="#00775F" style="border-radius:9px;mso-padding-alt:14px 24px">
<a href="${link}" style="display:inline-block;padding:14px 24px;color:#FFFFFF;font-size:16px;line-height:22px;font-weight:bold;text-decoration:none">Verify my email</a>
</td></tr></table>
<p style="margin:26px 0 6px;font-size:14px;line-height:21px;color:#536477">If the button doesn’t work, copy and paste this link into your browser.</p>
<a href="${link}" style="color:#006F58;font-size:13px;line-height:20px;word-break:break-all;overflow-wrap:anywhere">${link}</a>
<p style="margin:24px 0 0;font-size:15px;font-weight:bold;color:#12304A">The MechNow team</p>
</td></tr>
<tr><td style="padding:18px 6%;background:#EAF6F2;border-radius:0 0 14px 14px;font-size:13px;line-height:20px;color:#334E53">${safety}</td></tr>
</table></td></tr></table></body></html>`;
  return {subject, text, html};
}

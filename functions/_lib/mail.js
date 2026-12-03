/* One outbound mail helper, gated by RESEND_API_KEY.
 *
 * No secret is committed: set RESEND_API_KEY (and optionally RESEND_FROM, a
 * sender verified in Resend) in the Cloudflare Pages dashboard. With no key
 * the caller gets { configured: false } and can tell the member honestly
 * instead of claiming a mail was sent. */
const ENDPOINT = "https://api.resend.com/emails";

export function mailConfigured(env) {
  return !!(env && env.RESEND_API_KEY);
}

export async function sendPasswordReset(env, to, link, code) {
  if (!mailConfigured(env)) return { ok: false, configured: false };
  const from = env.RESEND_FROM || "TheHighWRLD Dashboard <onboarding@resend.dev>";
  const text =
    "Reset your TheHighWRLD Dashboard password.\n\n" +
    "Your 6-digit code is " + code + "\n" +
    "Open this link within 30 minutes: " + link + "\n\n" +
    "The code works once. If you did not ask for it, you can ignore this email.";
  const html =
    '<div style="font-family:system-ui,sans-serif;background:#0a0614;color:#f2edff;padding:28px;border-radius:16px">' +
    '<h1 style="font-size:20px;margin:0 0 12px">Reset your password</h1>' +
    '<p style="font-size:14px;line-height:1.6;color:#c9bde8">Your 6-digit code is <b style="font-size:22px;letter-spacing:.18em;color:#fcd34d">' + code + '</b></p>' +
    '<p style="font-size:14px;line-height:1.6;color:#c9bde8">The code works once and expires in 30 minutes.</p>' +
    '<p><a href="' + link + '" style="display:inline-block;background:#a855f7;color:#0a0614;font-weight:800;padding:12px 18px;border-radius:10px;text-decoration:none">Reset password</a></p>' +
    '<p style="font-size:12px;color:#9d92bd;word-break:break-all">' + link + "</p>" +
    '<p style="font-size:12px;color:#9d92bd">If you did not ask for this, ignore this email.</p>' +
    "</div>";
  try {
    const resp = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: from,
        to: [to],
        subject: "Reset your TheHighWRLD password",
        text: text,
        html: html,
      }),
    });
    if (!resp.ok) {
      const detail = await resp.text().catch(() => "");
      console.warn("Resend rejected password reset mail:", resp.status, detail.slice(0, 300));
      return { ok: false, configured: true, status: resp.status, detail: detail.slice(0, 300) };
    }
    return { ok: true, configured: true };
  } catch (e) {
    console.warn("Resend password reset mail failed:", String(e));
    return { ok: false, configured: true };
  }
}

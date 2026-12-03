import { json, nowIso, sha256Hex, verifyHcaptcha, emailOk } from "../../_lib/auth.js";
import { rateLimit } from "../../_lib/rate-limit.js";
import { mailConfigured, sendPasswordReset } from "../../_lib/mail.js";

const GENERIC = "If that email has an account, a reset link is on its way. Check your inbox.";
const MINUTES = 30;

export async function onRequestPost(context) {
  const body = await context.request.json().catch(() => null);
  if (!body) return json({ error: "Invalid request." }, 400);

  const email = String(body.email || "").trim().toLowerCase();
  if (!emailOk(email)) return json({ error: "Enter a valid email address." }, 400);

  /* The reset page's Resend button has no captcha. It is still held to a
     tighter IP limit below, and its answer never reveals whether the account
     exists. The main Forgot form keeps its captcha. */
  const isResend = body.resend === true;
  if (!isResend) {
    const okCaptcha = await verifyHcaptcha(context.env, body.hcaptcha);
    if (!okCaptcha) return json({ error: "Captcha verification failed. Please try again." }, 400);
  }

  /* The answer never says whether the account exists. The same success text is
     returned for an unknown address, a rate-limited request and a sent mail. */
  const ip = String(context.request.headers.get("CF-Connecting-IP") || "unknown");
  const ipKey = "ip_" + (await sha256Hex(ip)).slice(0, 40);
  if (!(await rateLimit(
    context.env.wanted_vault,
    ipKey,
    isResend ? "forgot_resend" : "forgot_password",
    isResend ? 3 : 5,
    60 * 60 * 1000
  ))) {
    return json({ ok: true, message: "Too many requests. Try again in a little while.", delivery: "limited" });
  }

  if (!mailConfigured(context.env)) {
    return json({
      ok: true,
      message: "Password recovery email isn't configured yet. Ask the owner on Discord.",
      delivery: "unavailable",
    });
  }

  const db = context.env.wanted_vault;
  const user = await db.prepare("SELECT uid, email FROM users WHERE email_lower = ?").bind(email).first();
  if (!user) return json({ ok: true, message: GENERIC, delivery: "ignored" });

  /* A six-digit code is short enough to type from the email and long enough
     (one million values) to be safe with an attempt cap and a short expiry. */
  const code = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
  const hash = await sha256Hex(code);
  const expires = new Date(Date.now() + MINUTES * 60 * 1000).toISOString();
  await db.prepare("DELETE FROM password_resets WHERE uid = ? AND (used_at IS NOT NULL OR expires_at < ?)")
    .bind(user.uid, nowIso()).run();
  await db.prepare(
    "INSERT INTO password_resets (token_hash, uid, email_lower, expires_at) VALUES (?, ?, ?, ?)"
  ).bind(hash, user.uid, email, expires).run();

  const origin = new URL(context.request.url).origin;
  const link = origin + "/reset?code=" + code;
  const sent = await sendPasswordReset(context.env, user.email || email, link, code);
  if (!sent.ok) console.warn("Password reset generated for " + user.uid + " but mail was not delivered.");
  const result = { ok: true, message: GENERIC, delivery: sent.ok ? "sent" : "failed" };
  /* A debug-only field for diagnosing mail delivery; normal responses are
     unchanged and never reveal whether the account exists. */
  if (body.debug === true && !sent.ok) result.mailError = { status: sent.status, detail: sent.detail };
  return json(result);
}

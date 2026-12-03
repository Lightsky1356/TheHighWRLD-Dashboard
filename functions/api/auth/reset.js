import { json, nowIso, sha256Hex, hashPassword } from "../../_lib/auth.js";
import { rateLimit } from "../../_lib/rate-limit.js";

const INVALID = "That code is wrong or has expired. Request a new one.";

export async function onRequestPost(context) {
  const body = await context.request.json().catch(() => null);
  if (!body) return json({ error: "Invalid request." }, 400);

  const code = String(body.code || "").trim();
  const password = String(body.password || "");
  if (!/^\d{6}$/.test(code)) return json({ error: INVALID }, 400);
  if (password.length < 8 || password.length > 128) {
    return json({ error: "Use a password between 8 and 128 characters." }, 400);
  }

  const db = context.env.wanted_vault;
  /* A short code can be guessed, so the limit is on the caller (not on the
     code, which would give every guess a fresh bucket). Ten guesses an hour
     against a million codes that expire in 30 minutes is not brute-forceable. */
  const ip = String(context.request.headers.get("CF-Connecting-IP") || "unknown");
  const ipKey = "ip_" + (await sha256Hex(ip)).slice(0, 40);
  if (!(await rateLimit(db, ipKey, "reset_password", 10, 60 * 60 * 1000))) {
    return json({ error: "Too many attempts. Request a new code." }, 429);
  }

  const hash = await sha256Hex(code);
  const row = await db.prepare(
    "SELECT uid FROM password_resets " +
    "WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?"
  ).bind(hash, nowIso()).first();
  if (!row) return json({ error: INVALID }, 400);

  const user = await db.prepare("SELECT uid FROM users WHERE uid = ?").bind(row.uid).first();
  if (!user) return json({ error: INVALID }, 400);

  const passwordHash = await hashPassword(password);
  const now = nowIso();
  await db.prepare("UPDATE users SET password_hash = ?, updated_at = ? WHERE uid = ?")
    .bind(passwordHash, now, row.uid).run();
  await db.prepare("UPDATE password_resets SET used_at = ? WHERE token_hash = ?").bind(now, hash).run();
  /* Every device that was signed in with the old password is signed out. */
  await db.prepare("DELETE FROM sessions WHERE uid = ?").bind(row.uid).run();
  await db.prepare("INSERT INTO user_action_log (actor_uid, action) VALUES (?, 'password_reset')")
    .bind(row.uid).run();

  return json({ ok: true, message: "Password updated. Sign in with your new password." });
}

// POST /api/listens - public play recording for visitors who are not signed in.
// Signed-in members go through /api/account; everyone else uses a stable
// anonymous id kept on the device. Guest plays remain in play totals, but only
// account-backed listens contribute to Trending's listener count.

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...CORS },
  });
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}

export async function onRequestPost(context) {
  try {
    const body = await context.request.json();
    const title = String(body.title || "").trim().slice(0, 160);
    if (!title) return json({ ok: false, error: "missing title" }, 400);
    const uid = (String(body.uid || "").trim().slice(0, 80) || "anon");
    const seconds = Math.max(1, Math.min(86400, Number(body.seconds) || 45));
    const db = context.env.wanted_vault;

    /* A public request must not be able to record plays as a registered
       account; those identities are reserved for the authenticated endpoint. */
    const account = await db.prepare("SELECT uid FROM users WHERE uid = ?").bind(uid).first();
    if (account) return json({ ok: false, error: "signed-in listens must use the account endpoint" }, 403);

    /* One play per device per track per 90 seconds. The same guard the
       signed-in path uses, so a visitor refreshing the page cannot inflate
       the chart by tapping play repeatedly. */
    const recent = await db.prepare(
      "SELECT ts FROM listens WHERE uid = ? AND track_id = ? ORDER BY id DESC LIMIT 1"
    ).bind(uid, title).first();
    if (!recent || !recent.ts || recent.ts < new Date(Date.now() - 90000).toISOString()) {
      await db.prepare(
        "INSERT INTO listens (uid, track_id, seconds, ts) VALUES (?, ?, ?, ?)"
      ).bind(uid, title, seconds, new Date().toISOString()).run();
    }
    return json({ ok: true });
  } catch (err) {
    return json({ ok: false, error: String((err && err.message) || err) }, 500);
  }
}

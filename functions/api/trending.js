// GET /api/trending?days=7&limit=10
// Top played tracks aggregated from the listens table (track_id holds the title).
// Public, read-only. Cached client-side; cheap GROUP BY scan.

import { totalPlays } from "../_lib/listens-stats.js";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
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

export async function onRequestGet(context) {
  try {
    const url = new URL(context.request.url);
    const days = Math.max(0, Math.min(90, Number(url.searchParams.get("days")) || 7));
    const limit = Math.max(1, Math.min(30, Number(url.searchParams.get("limit")) || 10));
    const db = context.env.wanted_vault;

    const where = days > 0 ? "WHERE l.ts >= datetime('now', '-' || ? || ' days')" : "";
    const bindArgs = days > 0 ? [days, limit] : [limit];
    /* The index is named outright, because the planner would not choose
       it on its own - it prefers the index on the track, because that is
       the order it has to group by, and then reads every play ever
       recorded to find the last seven days' worth. On the production
       database that is 2,921 rows read instead of 545. */
    /* Plays include guests; listeners are distinct authenticated account UIDs. */
    const rows = await db.prepare(
      "SELECT l.track_id AS title, COUNT(*) AS plays, " +
      "COUNT(DISTINCT u.uid) AS listeners, MAX(l.ts) AS last_play " +
      "FROM listens AS l INDEXED BY idx_listens_ts_track LEFT JOIN users AS u ON u.uid = l.uid " +
      where + " GROUP BY l.track_id ORDER BY plays DESC LIMIT ?"
    ).bind(...bindArgs).all();

    /* The number of plays, counted day by day. Asking the history meant
       counting every row of it, for one line of text. */
    const allTime = { total: await totalPlays(db) };

    return json({
      ok: true,
      days,
      trending: (rows.results || []).map((r, i) => ({
        rank: i + 1,
        title: r.title || "",
        plays: r.plays || 0,
        listeners: r.listeners || 0,
        last_play: r.last_play || "",
      })),
      total_listens: allTime ? allTime.total : 0,
    });
  } catch (err) {
    return json({ ok: false, error: String((err && err.message) || err) }, 500);
  }
}

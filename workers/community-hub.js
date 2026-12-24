/**
 * TheHighWRLD Community Hub — standalone Worker hosting the realtime Durable Object.
 *
 * Responsibilities (all ephemeral except D1 writes):
 *  - Accept public WebSocket connections on /api/realtime (Pages proxy forwards the
 *    upgrade here).
 *  - Fan out reply/reaction/notification events to connected clients instantly.
 *  - Track in-memory typing state (NEVER written to D1) with an expiry alarm so a
 *    stuck "…is typing" can never persist.
 *  - Heartbeat + automatic close cleanup.
 *
 * Persistent data (posts, replies, reactions, notifications) is always read/written
 * through D1 by the Pages Functions (`functions/api/community/*`) — this Worker only
 * moves live events.
 */

import { DurableObject } from "cloudflare:workers";

const TYPING_TTL_MS = 3000;
const TYPING_ALARM_MS = 2000;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function safeSend(ws, payload) {
  try {
    if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === 1)) {
      ws.send(typeof payload === "string" ? payload : JSON.stringify(payload));
    }
  } catch (err) {
    console.log(JSON.stringify({ level: "warn", msg: "ws send failed", error: String(err) }));
  }
}

function parseJson(raw) {
  try {
    return JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw));
  } catch {
    return null;
  }
}

/* How long somebody counts as still here without a heartbeat.
   *
   * It has to be comfortably longer than the heartbeat the clients send,
   * which is every sixty seconds - a window shorter than the heartbeat
   * marks people offline and then online again, over and over, for as long
   * as they stay. The clients heartbeat every sixty seconds and the window
   * is ninety, which is also the window the counts are read over. */
const PRESENCE_TTL_MS = 90000;
const PRESENCE_ALARM_MS = 20000;    // how often we sweep for stale presence

function sessionToken(request) {
  const cookies = String(request.headers.get("Cookie") || "").split(";");
  for (const item of cookies) {
    const [name, ...value] = item.trim().split("=");
    if (name !== "thw_session") continue;
    try {
      return decodeURIComponent(value.join("="));
    } catch {
      return "";
    }
  }
  return "";
}

async function sessionUidForRequest(request, env) {
  const token = sessionToken(request);
  if (!token || !env.wanted_vault) return "";
  const row = await env.wanted_vault.prepare(
    "SELECT s.uid FROM sessions s JOIN users u ON u.uid = s.uid " +
    "WHERE s.token = ? AND s.expires_at > strftime('%Y-%m-%dT%H:%M:%fZ','now')"
  ).bind(token).first();
  return row && row.uid ? String(row.uid).slice(0, 64) : "";
}

export class CommunityHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.typing = new Map(); // uid -> { name, conversationId, until }
    this.presence = new Map(); // presenceKey -> { type:'auth'|'anon', name, lastSeen, sockets:Set }
    try {
      this.ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    } catch (err) {
      console.log(JSON.stringify({ level: "warn", msg: "autoResponse unavailable", error: String(err) }));
    }
  }

  // Called by the Pages Functions REST layer to push a live event to all sockets.
  async broadcast(event) {
    this.fanout(event);
    return { ok: true };
  }

  async fetch(request) {
    const url = new URL(request.url);

    if (request.headers.get("Upgrade") === "websocket") {
      return this.acceptClient(request);
    }

    const path = url.pathname.replace(/\/+$/, "");
    if (request.method === "POST" && (path === "/broadcast" || path.endsWith("/broadcast"))) {
      const event = await request.json().catch(() => null);
      if (!event || typeof event !== "object") return json({ error: "invalid event" }, 400);
      this.fanout(event);
      return json({ ok: true });
    }
    if (request.method === "GET" && (path === "/health" || path.endsWith("/health"))) {
      return json({ ok: true, sockets: this.ctx.getWebSockets().length, typing: this.typing.size });
    }
    if (request.method === "GET" && (path === "/presence" || path.endsWith("/presence"))) {
      const requested = String(url.searchParams.get("users") || "")
        .split(",")
        .filter((uid) => /^[A-Za-z0-9_-]{4,64}$/.test(uid))
        .slice(0, 100);
      if (requested.length) {
        return this.presenceForRequest(request, requested);
      }
      const checkUid = String(url.searchParams.get("user") || "").slice(0, 64);
      if (checkUid) {
        return this.presenceForRequest(request, [checkUid]);
      }
      return json({ ok: true, online: this.presenceOnlineCount(), counts: this.presenceCounts() });
    }
    if (request.method === "POST" && (path === "/presence" || path.endsWith("/presence"))) {
      // Internal: invoked on auth presence transitions to persist durable state.
      const body = await request.json().catch(() => null);
      if (!body || typeof body !== "object") return json({ error: "invalid body" }, 400);
      await this.persistTransition(body.uid, body.status).catch(() => {});
      return json({ ok: true });
    }
    return json({ error: "not found" }, 404);
  }

  async acceptClient(request) {
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    const url = new URL(request.url);
    let sessionUid = "";
    try {
      sessionUid = await sessionUidForRequest(request, this.env);
    } catch (err) {
      console.log(JSON.stringify({ level: "warn", msg: "websocket session lookup failed", error: String(err) }));
    }
    const uid = sessionUid;
    const auth = !!sessionUid;
    const pkey = String(url.searchParams.get("pkey") || "").slice(0, 96);
    const conversationId = String(url.searchParams.get("conversationId") || "community").slice(0, 200);
    this.ctx.acceptWebSocket(server, [uid || "anon"]);
    server.serializeAttachment({
      uid: uid || "",
      sessionUid,
      auth: auth ? 1 : 0,
      pkey: pkey || "",
      name: "",
      conversationId,
      connectedAt: Date.now(),
    });
    // A fresh connection is itself an active presence signal.
    if (this.registerPresence({ uid, auth, pkey }, server)) this.syncDurablePresence(this.presenceKeyFor(uid, auth, pkey));
    safeSend(server, {
      type: "connected",
      ts: Date.now(),
      typing: this.typingSnapshot(conversationId),
      presence: { online: this.presenceOnlineCount(), counts: this.presenceCounts() },
    });
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, message) {
    if (message === "ping") {
      safeSend(ws, "pong");
      return;
    }
    const msg = parseJson(message);
    if (!msg || typeof msg.type !== "string") return;

    const att = ws.deserializeAttachment() || {};
    const conversationId = String(msg.conversationId || att.conversationId || "community").slice(0, 200);

    if (msg.type === "hello") {
      const uid = att.sessionUid || "";
      const auth = !!uid;
      const pkey = String(att.pkey || "").slice(0, 96) || uid;
      let name = "";
      if (uid && this.env.wanted_vault && auth) {
        try {
          const link = await this.env.wanted_vault
            .prepare("SELECT COALESCE(NULLIF(p.name,''), NULLIF(d.display_name,''), u.name, '') AS display_name " +
              "FROM users u LEFT JOIN user_profiles p ON p.site_uid = u.uid " +
              "LEFT JOIN discord_links d ON d.site_uid = u.uid WHERE u.uid = ?")
            .bind(uid)
            .first();
          name = (link && link.display_name) || "";
        } catch (err) {
          console.log(JSON.stringify({ level: "warn", msg: "hello lookup failed", error: String(err) }));
        }
      }
      ws.serializeAttachment({ uid, sessionUid: uid, auth: auth ? 1 : 0, pkey, name, conversationId, connectedAt: att.connectedAt || Date.now() });
      safeSend(ws, { type: "hello:ok", uid, name, typing: this.typingSnapshot(conversationId) });
      if (this.registerPresence({ uid, auth, pkey, name }, ws)) this.syncDurablePresence(this.presenceKeyFor(uid, auth, pkey));
      return;
    }

    if (msg.type === "heartbeat" || msg.type === "presence:heartbeat") {
      // Refresh ephemeral liveness (NEVER writes to D1 here).
      this.touchPresence(att);
      safeSend(ws, { type: "heartbeat:ok", ts: Date.now() });
      return;
    }

    if (msg.type === "presence:leave") {
      this.unregisterPresence(att, ws);
      return;
    }

    if (msg.type === "typing:start" || msg.type === "typing_start") {
      const uid = att.uid || "";
      const name = att.name || "";
      if (!uid || !name) return;
      this.typing.set(uid, { name, conversationId, until: Date.now() + TYPING_TTL_MS });
      await this.ensureTypingAlarm();
      this.fanout(
        { type: "typing:start", conversationId, userId: uid, userName: name, typing: this.typingSnapshot(conversationId) },
        uid
      );
      return;
    }

    if (msg.type === "typing:stop" || msg.type === "typing_stop") {
      const uid = att.uid || "";
      const prev = this.typing.get(uid);
      this.typing.delete(uid);
      const cid = msg.conversationId || (prev && prev.conversationId) || att.conversationId || "community";
      this.fanout(
        { type: "typing:stop", conversationId: cid, userId: uid, userName: att.name || (prev && prev.name) || "", typing: this.typingSnapshot(cid) },
        uid
      );
      return;
    }
  }

  async webSocketClose(ws, code, reason) {
    const att = ws.deserializeAttachment() || {};
    if (att.uid && this.typing.has(att.uid)) {
      const prev = this.typing.get(att.uid);
      this.typing.delete(att.uid);
      const cid = (prev && prev.conversationId) || att.conversationId || "community";
      this.fanout({
        type: "typing:stop",
        conversationId: cid,
        userId: att.uid,
        userName: att.name || (prev && prev.name) || "",
        typing: this.typingSnapshot(cid),
      });
    }
    this.unregisterPresence(att, ws);
    try {
      ws.close(code, reason);
    } catch (_) {}
  }

  async webSocketError(ws) {
    const att = ws.deserializeAttachment() || {};
    this.unregisterPresence(att, ws);
    try {
      ws.close(1011, "WebSocket error");
    } catch (_) {}
  }

  async alarm() {
    const now = Date.now();
    const expiredTyping = [];
    for (const [uid, info] of this.typing) {
      if (info.until <= now) expiredTyping.push([uid, info]);
    }
    for (const [uid, info] of expiredTyping) {
      this.typing.delete(uid);
      this.fanout({
        type: "typing:stop",
        conversationId: info.conversationId,
        userId: uid,
        userName: info.name,
        typing: this.typingSnapshot(info.conversationId),
      });
    }
    const stalePresence = [];
    for (const [key, info] of this.presence) {
      if (now - info.lastSeen > PRESENCE_TTL_MS) stalePresence.push(key);
    }
    for (const key of stalePresence) {
      this.presence.delete(key);
      this.onPresenceChanged();
    }
    /* Wake for whichever thing is due to expire next - and not at all when
       there is nothing to expire.
       *
       * It used to wake every two seconds for as long as anybody was
       * connected, because it was re-armed at the typing interval whenever
       * there was any presence at all. A typing indicator expires after three
       * seconds and a presence after ninety, so the two clocks are nothing
       * like each other, and the presence sweep did not need waking for
       * every two seconds at all.
       *
       * An alarm is a request every time it fires, and it also keeps the
       * object awake, which is billed by the second. Two seconds, for as
       * long as the site has somebody on it, is forty-three thousand of the
       * hundred thousand requests the day allows - spent on waking up to
       * find that nothing had expired.
       *
       * So the wake is set for the moment the next thing actually expires:
       * when a typing indicator stops, and when somebody stops being here.
       * With people heartbeating every sixty seconds and a presence lasting
       * ninety, that is about one wake a minute and a half, rather than
       * thirty a minute. */
    const nextWake = this.nextWakeDelay(now);
    if (nextWake !== null) {
      await this.ctx.storage.setAlarm(now + nextWake + 50);
    }
  }

  async ensureTypingAlarm() {
    try {
      const existing = await this.ctx.storage.getAlarm();
      if (existing == null) await this.ctx.storage.setAlarm(Date.now() + TYPING_ALARM_MS);
    } catch (_) {}
  }

  typingSnapshot(conversationId) {
    const now = Date.now();
    const out = [];
    for (const [uid, info] of this.typing) {
      if (info.until <= now) continue;
      if (conversationId && info.conversationId !== conversationId) continue;
      out.push({ userId: uid, userName: info.name, conversationId: info.conversationId });
    }
    return out;
  }

  // ------------------------------------------------------------------
  // Online presence (ephemeral, in-memory; never a per-heartbeat D1 write)
  // ------------------------------------------------------------------

  presenceKeyFor(uid, auth, pkey) {
    if (auth && uid) return "u:" + uid;
    return "g:" + (pkey || uid || "anon");
  }

  /** Register a presence entry (idempotent per socket). Returns true if newly online. */
  registerPresence({ uid, auth, pkey, name }, ws) {
    const key = this.presenceKeyFor(uid, auth, pkey);
    let entry = this.presence.get(key);
    const wasOnline = !!entry;
    const now = Date.now();
    if (!entry) {
      entry = { type: auth ? "auth" : "anon", name: name || "", lastSeen: now, sockets: new Set() };
      this.presence.set(key, entry);
    }
    entry.lastSeen = Math.max(entry.lastSeen || 0, now);
    if (name && name !== entry.name) {
      entry.name = name;
      this.onPresenceChanged(); // name became known → republish snapshot
    }
    if (ws) entry.sockets.add(ws);
    if (!wasOnline) this.onPresenceChanged();
    return !wasOnline;
  }

  touchPresence(att) {
    const key = this.presenceKeyFor(att.uid, att.auth === 1, att.pkey);
    const entry = this.presence.get(key);
    if (entry) {
      entry.lastSeen = Date.now();
      return;
    }
    // A heartbeat for a key we don't have yet (e.g. hello was skipped) — register anonymously.
    this.registerPresence({ uid: att.uid, auth: att.auth === 1, pkey: att.pkey, name: att.name || "" }, null);
  }

  unregisterPresence(att, ws) {
    if (!att) return;
    const key = this.presenceKeyFor(att.uid, att.auth === 1, att.pkey);
    const entry = this.presence.get(key);
    if (!entry) return;
    if (ws && entry.sockets) entry.sockets.delete(ws);
    if (!entry.sockets || entry.sockets.size === 0) {
      this.presence.delete(key);
      this.onPresenceChanged();
    }
  }

  presenceOnlineCount() {
    return this.presence.size;
  }

  // Split presence into signed-in (auth) vs signed-out (anon) visitors.
  // Fresh (non-stale) entries only, so counters match what clients display.
  presenceCounts() {
    const now = Date.now();
    let authed = 0, total = 0;
    for (const info of this.presence.values()) {
      if (now - info.lastSeen > PRESENCE_TTL_MS) continue;
      total++;
      if (info.type === "auth") authed++;
    }
    return { online: authed, guests: Math.max(0, total - authed) };
  }

  presenceSnapshot() {
    const now = Date.now();
    const out = [];
    for (const [key, info] of this.presence) {
      if (now - info.lastSeen > PRESENCE_TTL_MS) continue;
      out.push({ id: key, type: info.type, name: info.name || "", lastSeen: info.lastSeen });
    }
    return out;
  }

  async socialPresence(viewerUid, targetUids) {
    const viewer = String(viewerUid || "").slice(0, 64);
    const targets = Array.from(new Set((Array.isArray(targetUids) ? targetUids : [])
      .map((uid) => String(uid || ""))
      .filter((uid) => /^[A-Za-z0-9_-]{4,64}$/.test(uid))))
      .slice(0, 100);
    if (!viewer || !targets.length || !this.env.wanted_vault) return { online: [] };
    const placeholders = targets.map(() => "?").join(",");
    const rows = await this.env.wanted_vault.prepare(
      "SELECT u.uid, COALESCE(s.online_status, 'friends') AS visibility, " +
      "EXISTS(SELECT 1 FROM social_friends f WHERE " +
      "(f.uid_a = ? AND f.uid_b = u.uid) OR (f.uid_a = u.uid AND f.uid_b = ?)) AS is_friend, " +
      "EXISTS(SELECT 1 FROM user_blocks b WHERE " +
      "(b.blocker_user_id = ? AND b.blocked_user_id = u.uid) OR " +
      "(b.blocker_user_id = u.uid AND b.blocked_user_id = ?)) AS is_blocked " +
      "FROM users u LEFT JOIN user_social_settings s ON s.uid = u.uid " +
      "WHERE u.uid IN (" + placeholders + ")"
    ).bind(viewer, viewer, viewer, viewer, ...targets).all();
    const visible = new Set((rows.results || []).filter((row) =>
      row.uid === viewer ||
      (row.visibility === "everyone" && !row.is_blocked) ||
      (row.visibility === "friends" && row.is_friend && !row.is_blocked)
    ).map((row) => row.uid));
    return { online: targets.filter((uid) => visible.has(uid) && this.presence.has("u:" + uid)) };
  }

  async presenceForRequest(request, targetUids) {
    let viewerUid = "";
    try {
      viewerUid = await sessionUidForRequest(request, this.env);
    } catch (err) {
      console.log(JSON.stringify({ level: "warn", msg: "presence session lookup failed", error: String(err) }));
      return json({ error: "presence_unavailable" }, 503);
    }
    if (!viewerUid) return json({ error: "sign_in_required" }, 401);
    try {
      const result = await this.socialPresence(viewerUid, targetUids);
      return json({ ok: true, online: result.online });
    } catch (err) {
      console.log(JSON.stringify({ level: "warn", msg: "presence privacy lookup failed", error: String(err) }));
      return json({ error: "presence_unavailable" }, 503);
    }
  }

  async onPresenceChanged() {
    this.fanout({ type: "presence:update", presence: { online: this.presenceOnlineCount(), counts: this.presenceCounts() } });
    /* Publish the roster itself on every change. The D1 /api/online/members
       answer is a snapshot of a heartbeat that may be a minute old, so a
       popover driven by it shows somebody who left fifteen seconds ago still
       sitting in the list. This is the hub's own truth, sent the moment
       anybody comes or goes - the popover renders from it and nobody waits. */
    try {
      this.fanout({ type: "presence:members", members: await this.membersSnapshot(), total: this.presenceOnlineCount() });
    } catch (err) {
      console.log(JSON.stringify({ level: "warn", msg: "presence members snapshot failed", error: String(err && err.message || err) }));
    }
    this.ensureAlarm();
  }

  /* Everyone the hub currently holds, with just enough to draw the row -
     name, avatar, level, xp, listening. Built from its in-memory map and one
     narrow D1 read per signed-in member. Anonymous visitors stay a count.
     A signed-in member is never skipped just because no display name was
     stored yet - fall back to the uid or "Member". */
  async membersSnapshot() {
    const LEVEL_BASE = 50;
    const levelFor = (xp) => Math.max(1, Math.floor(Math.sqrt(Math.max(0, Number(xp) || 0) / LEVEL_BASE)) + 1);
    const out = [];
    for (const [key, info] of this.presence) {
      if (info.type !== "auth") continue;
      const uid = key.slice(2);
      let name = info.name || "";
      let avatar = "", xp = 0, level = 1, username = "";
      if (this.env.wanted_vault) {
        try {
          const u = await this.env.wanted_vault.prepare("SELECT name, avatar FROM users WHERE uid = ?").bind(uid).first();
          if (u) { name = name || u.name || ""; avatar = u.avatar || ""; }
        } catch (_) {}
        try {
          const p = await this.env.wanted_vault.prepare("SELECT name, avatar FROM user_profiles WHERE site_uid = ?").bind(uid).first();
          if (p) { name = p.name || name; avatar = p.avatar || avatar; }
        } catch (_) {}
        try {
          const d = await this.env.wanted_vault.prepare("SELECT display_name, username, avatar FROM discord_links WHERE site_uid = ?").bind(uid).first();
          if (d) {
            if (d.display_name) name = d.display_name || name;
            if (d.username) username = d.username;
            avatar = d.avatar || avatar;
          }
        } catch (_) {}
        try {
          const x = await this.env.wanted_vault.prepare("SELECT xp, level FROM xp WHERE user_id = ?").bind(uid).first();
          if (x) { xp = x.xp || 0; level = x.level || levelFor(xp); }
        } catch (_) {}
      }
      // Never skip an authed presence entry; fall back to the uid / "Member"
      // so the roster still lists the person who is actually here.
      if (!name) name = username || uid || "Member";
      // Listening: latest unexpired listening row, same as the HTTP members list.
      let listening = null;
      if (this.env.wanted_vault) {
        try {
          const a = await this.env.wanted_vault.prepare(
            "SELECT title, artist FROM friend_activity " +
            "WHERE uid = ? AND type = 'listening' AND (expires_at IS NULL OR expires_at > strftime('%Y-%m-%dT%H:%M:%fZ','now')) " +
            "ORDER BY created_at DESC LIMIT 1"
          ).bind(uid).first();
          if (a && a.title) listening = { title: String(a.title).slice(0, 120), artist: String(a.artist || "").slice(0, 120) };
        } catch (_) {}
      }
      out.push({ uid, name: String(name).slice(0, 64), handle: String(username || name).slice(0, 64), avatar: String(avatar || "").slice(0, 512), level, xp, listening });
    }
    out.sort((a, b) => (Number(b.level || 1) - Number(a.level || 1)) || (Number(b.xp || 0) - Number(a.xp || 0)));
    return out;
  }

  /** Durable "last seen" only on auth transitions — never per heartbeat.
   *
   *  Only the member whose presence changed is written. It used to write a row
   *  for every member who was online, every time anybody came or went - so
   *  ten people online meant ten writes each time somebody arrived, to record
   *  something that had not changed for the other nine.
   *
   *  A write is a write whether it changed anything or not, and the free tier
   *  allows a hundred thousand rows written a day. */
  async syncDurablePresence(onlyKey) {
    if (!this.env.wanted_vault) return;
    try {
      const keys = onlyKey ? [onlyKey] : [...this.presence.keys()];
      for (const key of keys) {
        if (!key.startsWith("u:")) continue;
        const info = this.presence.get(key);
        if (!info) continue;
        await this.env.wanted_vault
          .prepare("INSERT INTO presence_state (uid, status, last_seen, updated_at) VALUES (?, 'online', ?, ?) ON CONFLICT(uid) DO UPDATE SET status='online', last_seen=excluded.last_seen, updated_at=excluded.updated_at")
          .bind(key.slice(2), new Date(info.lastSeen).toISOString(), new Date().toISOString()).run();
      }
    } catch (err) {
      // presence_state may not exist yet on old DBs — ignore, presence is still live.
      console.log(JSON.stringify({ level: "warn", msg: "presence persist failed", error: String(err && err.message || err) }));
    }
  }

  async persistTransition(uid, status) {
    if (!uid || !this.env.wanted_vault) return;
    try {
      await this.env.wanted_vault
        .prepare("INSERT INTO presence_state (uid, status, last_seen, updated_at) VALUES (?, ?, ?, ?) ON CONFLICT(uid) DO UPDATE SET status=excluded.status, last_seen=excluded.last_seen, updated_at=excluded.updated_at")
        .bind(String(uid).slice(0, 64), status === "online" ? "online" : "offline", new Date().toISOString(), new Date().toISOString()).run();
    } catch (err) {
      console.log(JSON.stringify({ level: "warn", msg: "presence transition failed", error: String(err && err.message || err) }));
    }
  }

  /* When the next thing expires - the same answer the alarm gives itself
     when it fires, so the first wake after a change is not wasted either. */
  nextWakeDelay(now) {
    let soonest = null;
    for (const [, info] of this.typing) {
      const due = info.until - now;
      if (due < 0) continue;
      if (soonest === null || due < soonest) soonest = due;
    }
    for (const [, info] of this.presence) {
      const due = info.lastSeen + PRESENCE_TTL_MS - now;
      if (due < 0) continue;
      if (soonest === null || due < soonest) soonest = due;
    }
    return soonest;
  }

  async ensureAlarm() {
    try {
      const existing = await this.ctx.storage.getAlarm();
      if (existing == null) {
        const soonest = this.nextWakeDelay(Date.now());
        await this.ctx.storage.setAlarm(Date.now() + (soonest === null ? PRESENCE_ALARM_MS : soonest + 50));
      }
    } catch (_) {}
  }

  fanout(event, exceptUid) {
    const payload = JSON.stringify(event);
    const sockets = this.ctx.getWebSockets();
    for (const ws of sockets) {
      const att = ws.deserializeAttachment() || {};
      // Never echo a user's own typing back to them.
      if (exceptUid && att.uid === exceptUid && String(event.type || "").startsWith("typing:")) continue;
      if (event.private === true) {
        // A one-to-one names one recipient; a group names the rest of the
        // conversation. Either way a socket only answers if it is named.
        const named = Array.isArray(event.recipientUids) && event.recipientUids.length
          ? event.recipientUids
          : (event.recipientUid ? [event.recipientUid] : null);
        if (!named || !named.includes(att.sessionUid)) continue;
      }
      // Notifications are recipient-scoped.
      if (event.private !== true && event.type === "notification:created" && event.recipientUid && att.sessionUid !== event.recipientUid) continue;
      safeSend(ws, payload);
    }
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const stub = getHub(env);

    if (url.pathname === "/api/realtime" || url.pathname === "/websocket") {
      return stub.fetch(request);
    }
    if (url.pathname === "/broadcast" && request.method === "POST") {
      return stub.fetch(request);
    }
    if (url.pathname === "/presence") {
      return stub.fetch(request);
    }
    if (url.pathname === "/health") {
      return json({ ok: true, service: "thehighwrld-community-hub" });
    }
    return json({ error: "not found" }, 404);
  },
};

function getHub(env) {
  const ns = env.COMMUNITY_HUB;
  if (!ns) return null;
  try {
    return typeof ns.getByName === "function" ? ns.getByName("community") : ns.get(ns.idFromName("community"));
  } catch {
    return ns.get(ns.idFromName("community"));
  }
}

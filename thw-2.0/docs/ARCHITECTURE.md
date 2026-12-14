# TheHighWRLD 2.0 — Architecture & Compatibility Contract

## Existing system (read-only reference)

### Desktop shell (`electron-app/`)
- Electron 26 loads only `https://thehighwrlddashboard.pages.dev` (`main.js:25,528`).
- Native features to port: frameless window + injected title bar, tray + close-to-tray, one-time tray notification, Discord Rich Presence over IPC socket, global media keys, single-instance lock, offline fallback page, external-link policy, reduced-motion emulation, `exe-hidden`/`exe-shown` events.
- `preload.js` exposes 17 IPC channels and `window.highwrld.*`: `getStatus`, `setEnabled`, `setActivity`, `clearActivity`, `onStatus`, `onDrpEvent`, `getKeyboardShortcutsEnabled`, `setKeyboardShortcutsEnabled`, `onPlaybackShortcut`, and `win.minimize/maximize/close/back/forward/reload`.
- Tauri equivalents: `invoke` commands + events, `data-tauri-drag-region`, `tauri-plugin-global-shortcut`, `tauri-plugin-notification`, `tauri-plugin-single-instance`, `tauri-plugin-shell`, Rust tray builder, Rust DRP crate.

### Web frontend (existing site)
- SPA router `window.switchAppPage` in `script.js`; ~85 deferred modules.
- Local catalogue `tracks.js`, GitHub-hosted MP3s, Cache API blob prefetch (`thw-audio-v1`), virtualised playlist, WRLD Deck, full-screen player sheets, synced LRC lyrics, themes, account/profile, social, suggestions, Wanted, notifications, WRLD Log.
- Preferences live in `localStorage` (`wrldPlayerSettings`, `wantedTheme`, `wantedMode`, `wantedLang`, etc.).
- LRC assets: `lyrics-manifest.json` + `WRLD Lyrics/*.lrc` (static, no API).

### Backend (must be preserved, not duplicated)
- Cloudflare Pages Functions under `functions/api/*`; D1 binding `wanted_vault` (database `wanted-vault`, id `e9e51af3-b1e7-472e-8b98-4b4649df7179`).
- External Durable Object `COMMUNITY_HUB` (class `CommunityHub`) for realtime/presence; `ASSETS` for media; `AI` for automod.
- Session cookie `thw_session`, 30-day sliding, PBKDF2 `pbkdf2$100000$<salt>$<hash>`, 8 sessions per uid, session-first identity.
- `/api/bootstrap` is the aggregate boot endpoint; many routes are one path with a strict `{action}` dispatcher. Response shapes and action names are load-bearing.
- "Linked Discord" is a separate requirement for content creation; owner check uses `OWNER_DISCORD_ID`; `OWNER_PASSCODE` gates operational endpoints.
- Secrets: OAuth client ids/secrets, hCaptcha, VAPID, owner ids/passcodes, reports webhook, sync token, Tenor key. Never expose in the client.
- D1 compatibility traps: partial unique indexes for empty provider ids; `playlist_favorites` has no `id` column (PK uid+playlist); `idx_listens_ts_track` named index is required by `INDEXED BY`; `site_mode` fallback to `glass`; `suggestions.created_at` uses `datetime('now')` while most tables use ISO `T` strings; runtime-created tables (`dm_attachments`, `friend_activity`, listen rollups, `xp`) must not break if migrations lag; soft-delete tombstones; XP backfill ledger `xp_play_backfill` prevents double awards.
- Media: `/media/<file>` serves audio with Range; static LRC files; OAuth redirects hardcoded to `thehighwrlddashboard.pages.dev` (desktop must use a small window and return through existing callbacks).

## Runtime decision (owner requirement)
The 2.0 app window loads **`https://thehighwrlddashboard.pages.dev`** directly at startup, so the visible product is the exact same site as the web version. Native Windows controls are used; closing hides to the tray. The React/TypeScript/Tailwind build remains in the project as the offline fallback and as the base for future native-only surfaces, but it does not replace the live site.

## New app layout (`thw-2.0/`)
- `src/` React + TypeScript + Tailwind frontend, one folder per feature domain, `lib/api` client, `lib/types` shared types, `lib/config`, `lib/logging`.
- `src-tauri/src/` Rust backend, one module per subsystem: `audio`, `filesystem`, `notifications`, `settings`, `rpc`, `commands`, `events`, `logging`.
- `src-tauri/capabilities/default.json` grants only what each window needs.
- Installer: NSIS, product name `TheHighWRLD 2.0`, version `2.0.0`, id `com.thehighwrld.dashboard.v2`.

## Non-negotiables
1. Electron project untouched; production site/Workers/D1 untouched.
2. No duplicate database; no invented stats, versions, lyrics, or features.
3. No secrets in frontend or repo.
4. Every phase verified before the next one starts.

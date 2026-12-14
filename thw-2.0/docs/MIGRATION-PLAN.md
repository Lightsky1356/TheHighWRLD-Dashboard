# TheHighWRLD 2.0 — Migration Plan

## Ground rules
- The existing Electron app under `electron-app/` is **untouched**.
- The existing Cloudflare Pages site, Workers, D1 database, accounts, and data are **preserved and reused**, not duplicated.
- No fake or placeholder features. Every phase ends with a real build/check.
- `TheHighWRLD 2.0` is a new sibling project at `thw-2.0/`.

## Architecture summary (from inspection)
- **Current desktop shell:** Electron 26 loads `https://thehighwrlddashboard.pages.dev` remotely. Native features: frameless window + injected title bar, tray + close-to-tray, desktop notification, Discord Rich Presence, global media keys, single-instance lock, offline fallback, external-link policy, reduced-motion emulation, and a 17-channel `window.highwrld` IPC bridge.
- **Current frontend:** ~85 deferred JS modules around a hand-rolled SPA router in `script.js`. Local catalogue (`tracks.js`) + GitHub-hosted MP3s, Cache API blob prefetch, virtualised playlist, WRLD Deck, full-screen player sheets, synced LRC lyrics, themes, account/profile, social, suggestions, Wanted, notifications, WRLD Log content.
- **Backend:** Cloudflare Pages Functions under `functions/api/*`, D1 `wanted-vault`, session cookie auth, `/api/bootstrap` aggregate, and many feature endpoints. All must remain compatible.

## Owner clarification
The app must show the exact live site (`thehighwrlddashboard.pages.dev`), not a redesigned React interface. The Rust shell navigates the WebView to the live site at startup; the React build remains as offline fallback and for native-only surfaces.

## Phase gate
A phase is complete only when its build/typecheck/tests pass on Windows 11 and its behaviour is recorded here.

## Phase 1 — Rust/Tauri foundation and project architecture
Deliverables:
- `src-tauri/` Cargo project with modular Rust backend: `audio`, `filesystem`, `notifications`, `settings`, `rpc`, `commands`, `events`, `logging`.
- Minimal secure Tauri capabilities; no broad filesystem or shell permissions.
- React + TypeScript + Vite + Tailwind frontend shell with feature module folders.
- Shared types, API client, configuration, logging.
- Window config, icon, NSIS installer target, app id `com.thehighwrld.dashboard.2`, version `2.0.0`.
- Settings persistence in app data dir (JSON), not a duplicate database.
- Phase 1 verification: `npm run typecheck`, `npm run build`, `npm run verify:phase1` (17/17 passed), `cargo check` (running with portable MinGW toolchain; MSVC linker unavailable without admin), `npm run tauri build` (after the Rust check passes).

### Phase 1 status — COMPLETE (verified 2026-12-13)
- Frontend build: PASS (`tsc --noEmit` + Vite production build).
- Structural verification: PASS (17/17).
- Rust check: PASS (`stable-x86_64-pc-windows-gnu` + portable WinLibs MinGW; no admin required).
- Tauri installer: PASS — `D:\thw2-target\release\bundle\nsis\TheHighWRLD 2.0_2.0.0_x64-setup.exe` (5.03 MiB), plus `thehighwrld-2.exe`.
- Build warning: GNU linker reports multiple non-default manifests; non-fatal, to clean up in Phase 9.

## Phase 2 — UI/UX and design system
Dark charcoal surfaces, purple/pink gradients, glass, typography, spacing, transitions, responsive desktop navigation. Build reusable components; no generic admin look. Verify with component-level screenshots and typecheck.

## Phase 3 — Authentication and Cloudflare integration
Reuse existing session cookie endpoints, `/api/auth/*`, `/api/bootstrap`, `/api/account`, profile and privacy APIs. No secrets in the client; no new database. Verify signed-in and signed-out flows against production APIs.

## Phase 4 — WRLD Player
Rust audio subsystem for local MP3 indexing/playback, queue, playlists, metadata, artwork, synced lyrics, Windows media session/global keys, background playback. Port player settings. Verify playback, seek, queue, lyrics, shortcuts.

## Phase 5 — Vault and music library
Biography, discography, archives, sessions/leaks, search/filter, era pages, tracker. Reuse `tracks.js`-equivalent real catalogue and existing APIs.

## Phase 6 — Account Dashboard and Community Hub
Profiles, settings, customization, activity, friend activity, posts, discussions, announcements, members, interactions.

## Phase 7 — Suggestions and notifications
Suggestions CRUD/voting/replies, Wanted voting history, Windows native notifications and in-app history from existing endpoints.

## Phase 8 — Customization and WRLD Log
Themes, accent colors, backgrounds, navigation customization, persistent preferences; WRLD Log with real version history and book-icon entry.

## Phase 9 — Testing, optimization, installer and release
Full test suite, performance pass, NSIS installer and executable, release notes, verify on Windows 11 device.

## Open prerequisites
- Rust toolchain (rustup install in progress).
- MSVC build tools with Desktop development with C++ (not currently installed; needed for Tauri linker/bundling).
- WebView2 runtime (normally present on Windows 11).

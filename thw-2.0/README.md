# TheHighWRLD 2.0

Rust/Tauri desktop application for the existing THW Cloudflare ecosystem. The original Electron app in `../electron-app/` is untouched.

## Phase 1 verification
From this directory:

```powershell
npm install
npm run build
$env:PATH="$env:USERPROFILE\.cargo\bin;$env:PATH"
cargo check --manifest-path src-tauri/Cargo.toml
npm run tauri:build    # requires Visual Studio Build Tools (C++)
```

## Layout
- `src/` — React + TypeScript + Tailwind frontend, one folder per feature domain.
- `src-tauri/src/` — Rust backend modules: audio, filesystem, notifications, settings, rpc, commands, events, logging.
- `src-tauri/capabilities/` — minimum required Tauri permissions.
- `docs/ARCHITECTURE.md` — what must be preserved from the existing app/backend.
- `docs/MIGRATION-PLAN.md` — phase order and verification gates.

No secrets are stored in this project. All user data and APIs remain on Cloudflare.

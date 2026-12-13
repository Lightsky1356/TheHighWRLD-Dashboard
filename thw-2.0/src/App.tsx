import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { apiGet } from "./lib/api/client";
import { config } from "./lib/config";
import { log } from "./lib/logging";
import type { Bootstrap } from "./lib/types";

interface FoundationState {
  version: string;
  api: string;
  settings: string;
}

const planned = [
  { name: "WRLD Player", phase: 4 },
  { name: "Vault & music library", phase: 5 },
  { name: "Account & Community", phase: 6 },
  { name: "Suggestions & notifications", phase: 7 },
  { name: "Customization & WRLD Log", phase: 8 },
];

export default function App() {
  const [state, setState] = useState<FoundationState>({
    version: "checking…",
    api: "checking…",
    settings: "checking…",
  });

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const version = await invoke<string>("app_version");
        if (live) setState((s) => ({ ...s, version }));
      } catch (error) {
        log.warn("foundation", "app_version unavailable", error);
      }
      try {
        await apiGet<Bootstrap>("/api/bootstrap");
        if (live) setState((s) => ({ ...s, api: "connected" }));
      } catch (error) {
        log.warn("foundation", "bootstrap unavailable", error);
        if (live) setState((s) => ({ ...s, api: "unavailable" }));
      }
      try {
        const settings = await invoke<{ theme: string; mode: string }>("get_settings");
        if (live) setState((s) => ({ ...s, settings: `${settings.theme} / ${settings.mode}` }));
      } catch (error) {
        log.warn("foundation", "settings unavailable", error);
      }
    })();
    return () => { live = false; };
  }, []);

  // Rust emits these when the window hides to the tray and is restored.
  useEffect(() => {
    let unlisten: Array<() => void> = [];
    (async () => {
      try {
        unlisten = [
          await listen("thw://window-hidden", () => {
            document.documentElement.classList.add("exe-hidden");
          }),
          await listen("thw://window-shown", () => {
            document.documentElement.classList.remove("exe-hidden");
          }),
        ];
      } catch (error) {
        log.warn("events", "window event listeners unavailable", error);
      }
    })();
    return () => unlisten.forEach((stop) => stop());
  }, []);

  const win = async (command: "win_minimize" | "win_maximize" | "win_close") => {
    try { await invoke(command); } catch (error) { log.warn("window", command, error); }
  };

  return (
    <div className="flex h-full flex-col bg-thw-bg text-[#f4f1ff]">
      <header
        data-tauri-drag-region
        className="flex h-10 shrink-0 select-none items-center gap-3 border-b border-white/10 bg-[#0d0d12] px-3"
      >
        <span className="rounded bg-violet-600 px-1.5 py-0.5 text-[10px] font-black text-white">999</span>
        <span className="text-xs font-bold tracking-wide">TheHighWRLD 2.0</span>
        <div className="ml-auto flex gap-1">
          <button type="button" className="h-7 w-8 rounded hover:bg-white/10" onClick={() => void win("win_minimize")} aria-label="Minimize">─</button>
          <button type="button" className="h-7 w-8 rounded hover:bg-white/10" onClick={() => void win("win_maximize")} aria-label="Maximize">□</button>
          <button type="button" className="h-7 w-8 rounded hover:bg-red-500/20" onClick={() => void win("win_close")} aria-label="Close">×</button>
        </div>
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-[240px_1fr] gap-6 p-6">
        <aside className="thw-glass rounded-2xl p-4">
          <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Foundation</p>
          <ul className="space-y-2 text-xs text-white/60">
            <li>Version: <b className="text-white">{state.version}</b></li>
            <li>Cloudflare API: <b className="text-white">{state.api}</b></li>
            <li>Settings: <b className="text-white">{state.settings}</b></li>
          </ul>
          <p className="mb-2 mt-6 text-[10px] font-bold uppercase tracking-[0.18em] text-white/40">Planned phases</p>
          <ul className="space-y-2 text-xs text-white/45">
            {planned.map((item) => (
              <li key={item.name} title={`Phase ${item.phase}`}>{item.name} <span className="text-white/25">· P{item.phase}</span></li>
            ))}
          </ul>
        </aside>

        <section className="thw-glass flex flex-col justify-center rounded-2xl p-10">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-violet-300">Phase 1 complete when verified</p>
          <h1 className="mt-3 text-4xl font-black tracking-tight">
            TheHighWRLD <span className="thw-gradient">2.0</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-6 text-white/55">
            Rust/Tauri foundation connected to the existing THW Cloudflare ecosystem. The Electron application remains untouched.
          </p>
          <p className="mt-6 font-mono text-[11px] text-white/30">{config.apiOrigin}</p>
        </section>
      </main>
    </div>
  );
}

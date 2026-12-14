import { invoke } from "@tauri-apps/api/core";
import { log } from "../lib/logging";

type Command = "win_minimize" | "win_maximize" | "win_close";

export function TitleBar() {
  const run = async (command: Command) => {
    try {
      await invoke(command);
    } catch (error) {
      log.warn("titlebar", command, error);
    }
  };

  return (
    <header
      data-tauri-drag-region
      className="flex h-10 shrink-0 select-none items-center gap-3 border-b border-white/10 bg-[#0d0d12] px-3"
    >
      <span className="rounded bg-violet-600 px-1.5 py-0.5 text-[10px] font-black text-white">999</span>
      <span className="text-xs font-bold tracking-wide">TheHighWRLD 2.0</span>
      <nav className="ml-6 flex items-center gap-1" aria-label="Window">
        <button type="button" className="h-7 w-8 rounded hover:bg-white/10" onClick={() => void run("win_minimize")} aria-label="Minimize">─</button>
        <button type="button" className="h-7 w-8 rounded hover:bg-white/10" onClick={() => void run("win_maximize")} aria-label="Maximize">□</button>
      </nav>
      <button
        type="button"
        className="ml-auto h-7 w-8 rounded hover:bg-red-500/20"
        onClick={() => void run("win_close")}
        aria-label="Close to tray"
      >
        ×
      </button>
    </header>
  );
}

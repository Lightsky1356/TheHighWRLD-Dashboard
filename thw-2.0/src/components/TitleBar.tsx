import { invoke } from "@tauri-apps/api/core";
import { log } from "../lib/logging";

type Command =
  | "win-back"
  | "win-forward"
  | "win-reload"
  | "win-minimize"
  | "win-maximize"
  | "win-close";

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);

export function TitleBar() {
  const run = async (command: Command) => {
    try {
      await invoke(command);
    } catch (error) {
      log.warn("titlebar", command, error);
    }
  };

  const button = (command: Command, label: string, path: string) => (
    <button
      type="button"
      onClick={() => void run(command)}
      aria-label={label}
      title={label}
      className="grid h-7 w-8 place-items-center rounded text-[#b8b8bd] hover:bg-white/10 hover:text-white"
    >
      <Icon path={path} />
    </button>
  );

  return (
    <header
      data-tauri-drag-region="deep"
      className="flex h-[39px] shrink-0 select-none items-center justify-between bg-[#050505] px-2"
    >
      <nav className="flex items-center gap-0.5" aria-label="Navigation">
        {button("win-back", "Back", "M15 18l-6-6 6-6")}
        {button("win-forward", "Forward", "M9 18l6-6-6-6")}
        {button("win-reload", "Reload", "M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7")}
      </nav>
      <nav className="flex items-center gap-0.5" aria-label="Window">
        {button("win-minimize", "Minimize", "M5 12h14")}
        {button("win-maximize", "Maximize", "M6 6h12v12H6z")}
        {button("win-close", "Close to tray", "M6 6l12 12M18 6L6 18")}
      </nav>
    </header>
  );
}

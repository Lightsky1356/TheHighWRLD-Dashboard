import { useCallback, useEffect, useRef, useState } from "react";
import { invoke, isTauri } from "@tauri-apps/api/core";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { log } from "../lib/logging";

type Command =
  | "win-back"
  | "win-forward"
  | "win-reload"
  | "win-minimize"
  | "win-maximize"
  | "win-close";

const Icon = ({ path, className }: { path: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className ?? "h-4 w-4"} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);

/* The updater's visible states. "idle" renders nothing at all - the pill only
   appears once there is something to say, which is the whole point of it. */
type UpdateStatus = "idle" | "checking" | "available" | "downloading" | "installing" | "error";

const ARROW = "M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-4m-4-5l-4 4m0 0l-4-4m4 4V4";
const SPINNER = "M12 3a9 9 0 109 9";
const RETRY = "M4 4v5h5M20 20v-5h-5M5.5 9a7.5 7.5 0 0113-2.5M18.5 15a7.5 7.5 0 01-13 2.5";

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

  const [status, setStatus] = useState<UpdateStatus>("idle");
  const [percent, setPercent] = useState<number | null>(null);
  const [target, setTarget] = useState("");
  const pendingRef = useRef<Update | null>(null);

  /* check() hands back a live Rust resource. If the component goes away
     without installing, release it rather than leak the handle. */
  useEffect(
    () => () => {
      const held = pendingRef.current;
      pendingRef.current = null;
      if (held) void held.close().catch(() => undefined);
    },
    [],
  );

  const runCheck = useCallback(async (silent: boolean) => {
    if (!isTauri()) return;
    /* Only show the pill while checking when the user explicitly retries. */
    if (!silent) setStatus("checking");
    try {
      const found = await check();
      if (found) {
        pendingRef.current = found;
        setTarget(found.version);
        setPercent(null);
        setStatus("available");
        return;
      }
      const stale = pendingRef.current;
      pendingRef.current = null;
      if (stale) void stale.close().catch(() => undefined);
      if (!silent) setStatus("idle");
    } catch (error) {
      log.warn("updater", "check failed", error);
      setStatus("error");
    }
  }, []);

  /* The launch-time check: silent, so the pill only ever appears when there
     is genuinely an update waiting. */
  useEffect(() => {
    void runCheck(true);
  }, [runCheck]);

  const install = useCallback(async () => {
    const held = pendingRef.current;
    if (!held) return;
    setStatus("downloading");
    setPercent(null);
    try {
      let loaded = 0;
      let total: number | undefined;
      await held.downloadAndInstall((event) => {
        if (event.event === "Started") {
          total = event.data.contentLength;
        } else if (event.event === "Progress") {
          loaded += event.data.chunkLength;
          if (total && total > 0) {
            setPercent(Math.min(100, Math.round((loaded / total) * 100)));
          }
        } else if (event.event === "Finished") {
          setStatus("installing");
        }
      });
      setStatus("installing");
      pendingRef.current = null;
      await relaunch();
    } catch (error) {
      log.warn("updater", "install failed", error);
      setStatus("error");
    }
  }, []);

  const updateButton = () => {
    if (status === "idle") return null;

    const busy = status === "checking" || status === "downloading" || status === "installing";

    const label =
      status === "checking"
        ? "Checking…"
        : status === "available"
          ? "Update"
          : status === "downloading"
            ? percent !== null
              ? `${percent}%`
              : "Downloading…"
            : status === "installing"
              ? "Installing…"
              : "Retry";

    const title =
      status === "available"
        ? `Version ${target} is ready to install`
        : status === "error"
          ? "Update check failed — click to try again"
          : status === "installing"
            ? "Installing — the app will restart"
            : "Downloading the update";

    const icon =
      status === "checking" || status === "installing"
        ? SPINNER
        : status === "error"
          ? RETRY
          : ARROW;

    const onClick = () => {
      if (status === "available") void install();
      else if (status === "error") void runCheck(false);
    };

    return (
      <button
        type="button"
        onClick={onClick}
        disabled={busy}
        aria-label={title}
        title={title}
        className={`flex h-7 items-center gap-1.5 rounded px-2.5 text-xs font-semibold text-white transition-colors ${
          status === "error"
            ? "bg-red-600/80 hover:bg-red-500"
            : "bg-purple-600 hover:bg-purple-500"
        } ${busy ? "cursor-default opacity-80" : "cursor-pointer"} ${status === "checking" || status === "installing" ? "animate-spin" : ""}`}
      >
        <Icon path={icon} className="h-3.5 w-3.5" />
        <span>{label}</span>
      </button>
    );
  };

  return (
    <header
      data-tauri-drag-region="deep"
      className="flex h-[39px] shrink-0 select-none items-center justify-between bg-[#050505] px-2"
    >
      <nav className="flex items-center gap-0.5" aria-label="Navigation">
        {button("win-back", "Back", "M15 18l-6-6 6-6")}
        {button("win-forward", "Forward", "M9 18l6-6-6-6")}
        {button("win-reload", "Reload", "M20 11a8 8 0 100-2.3 5.7M20 4v7h-7")}
      </nav>
      <nav className="flex items-center gap-1" aria-label="Window">
        {updateButton()}
        {button("win-minimize", "Minimize", "M5 12h14")}
        {button("win-maximize", "Maximize", "M6 6h12v12H6z")}
        {button("win-close", "Close to tray", "M6 6l12 12M18 6L6 18")}
      </nav>
    </header>
  );
}

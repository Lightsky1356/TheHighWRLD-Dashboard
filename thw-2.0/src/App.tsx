import { useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { apiGet } from "./lib/api/client";
import { config } from "./lib/config";
import { log } from "./lib/logging";
import type { Bootstrap } from "./lib/types";
import { TitleBar } from "./components/TitleBar";
import { Sidebar, type NavItem } from "./components/Sidebar";
import { Panel } from "./components/ui/Panel";
import { StatCard } from "./components/ui/StatCard";
import { Badge } from "./components/ui/Badge";
import { Tabs } from "./components/ui/Tabs";
import { Toggle } from "./components/ui/Toggle";
import { EmptyState } from "./components/ui/EmptyState";
import { PlayerBar } from "./components/PlayerBar";
import { ToastStack, type ToastMessage } from "./components/ui/Toast";
import { useTheme } from "./theme/ThemeProvider";

const navGroups: { title: string; items: NavItem[] }[] = [
  {
    title: "Foundation",
    items: [
      { id: "foundation", label: "Foundation", icon: "fa-cube" },
      { id: "appearance", label: "Appearance", icon: "fa-palette", phase: 8 },
    ],
  },
  {
    title: "Listen",
    items: [
      { id: "player", label: "WRLD Player", icon: "fa-headphones", phase: 4 },
      { id: "vault", label: "Vault", icon: "fa-compact-disc", phase: 5 },
    ],
  },
  {
    title: "Community",
    items: [
      { id: "account", label: "Account", icon: "fa-user", phase: 6 },
      { id: "community", label: "Community", icon: "fa-users", phase: 6 },
      { id: "suggestions", label: "Suggestions", icon: "fa-lightbulb", phase: 7 },
    ],
  },
  {
    title: "The Project",
    items: [{ id: "wrldlog", label: "WRLD Log", icon: "fa-book", phase: 8 }],
  },
];

const foundationTabs = [
  { id: "status" as const, label: "Status" },
  { id: "settings" as const, label: "Settings" },
];

export default function App() {
  const theme = useTheme();
  const [version, setVersion] = useState("checking…");
  const [api, setApi] = useState("checking…");
  const [tab, setTab] = useState<"status" | "settings">("status");
  const [messages, setMessages] = useState<ToastMessage[]>([]);

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const v = await invoke<string>("app_version");
        if (live) setVersion(v);
      } catch (error) { log.warn("foundation", "version unavailable", error); }
      try {
        await apiGet<Bootstrap>("/api/bootstrap");
        if (live) setApi("connected");
      } catch (error) {
        log.warn("foundation", "bootstrap unavailable", error);
        if (live) setApi("unavailable");
      }
    })();
    return () => { live = false; };
  }, []);

  useEffect(() => {
    let unlisten: Array<() => void> = [];
    (async () => {
      try {
        unlisten = [
          await listen("thw://window-hidden", () => document.documentElement.classList.add("exe-hidden")),
          await listen("thw://window-shown", () => document.documentElement.classList.remove("exe-hidden")),
          await listen<{ title: string; body: string }>("thw://notification", (event) => {
            setMessages((old) => [...old, { id: Date.now(), text: event.payload.title, tone: "info" }]);
          }),
        ];
      } catch (error) { log.warn("events", "listeners unavailable", error); }
    })();
    return () => unlisten.forEach((stop) => stop());
  }, []);

  useEffect(() => {
    if (!messages.length) return;
    const id = window.setTimeout(() => setMessages((old) => old.slice(1)), 4000);
    return () => window.clearTimeout(id);
  }, [messages]);

  const setMotion = async (checked: boolean) => {
    try { await invoke("set_setting", { key: "movingColors", value: checked }); }
    catch (error) { log.warn("settings", "movingColors", error); }
  };

  return (
    <div className="flex h-full flex-col bg-thw-bg text-[#f4f1ff]">
      <TitleBar />
      <main className="grid min-h-0 flex-1 grid-cols-[236px_1fr] gap-6 p-6">
        <Sidebar
          groups={navGroups}
          active="foundation"
          onNavigate={() => undefined}
          footer={
            <div className="px-2 text-[10px] text-white/30">
              <p className="font-bold text-white/50">TheHighWRLD 2.0</p>
              <p className="mt-1">{config.apiOrigin.replace("https://", "")}</p>
            </div>
          }
        />

        <div className="flex min-h-0 flex-col gap-6">
          <header className="flex items-end justify-between">
            <div>
              <p className="thw-eyebrow">Phase 1 verified</p>
              <h1 className="mt-1 text-3xl font-black tracking-tight">
                TheHighWRLD <span className="thw-gradient">2.0</span>
              </h1>
            </div>
            <Badge tone="purple">Tauri + Rust</Badge>
          </header>

          <Tabs items={foundationTabs} active={tab} onChange={setTab} />

          {tab === "status" ? (
            <div className="grid min-h-0 flex-1 grid-cols-3 gap-4">
              <StatCard label="App version" value={version} hint="from Rust Cargo.toml" />
              <StatCard label="Cloudflare API" value={api} hint="/api/bootstrap" />
              <StatCard label="Theme / mode" value={`${theme.theme} / ${theme.mode}`} hint="persisted by Rust" />
              <Panel title="Architecture" eyebrow="Foundation" className="col-span-2">
                <p className="text-sm leading-6 text-white/50">
                  The original Electron app remains untouched. This shell runs on Tauri 2 with a modular Rust backend and talks to the existing Cloudflare Workers and D1 database.
                </p>
                <div className="mt-4 flex gap-2">
                  <Badge tone="gold">No duplicate database</Badge>
                  <Badge tone="cyan">Existing accounts</Badge>
                </div>
              </Panel>
              <Panel title="Next" eyebrow="Phase 2">
                <EmptyState
                  title="Design system ready"
                  body="Components are in place for the upcoming player, vault, account and community screens."
                />
              </Panel>
            </div>
          ) : (
            <Panel title="Appearance" eyebrow="Settings" className="flex-1">
              <Toggle
                label="Moving colours"
                hint="Animate the ambient background"
                checked={theme.movingColors}
                onChange={(value) => void setMotion(value)}
              />
              <Toggle
                label="Background blobs"
                hint="Decorative drifting shapes"
                checked={theme.blobsEnabled}
                onChange={(value) => void invoke("set_setting", { key: "blobsEnabled", value }).catch((e) => log.warn("settings", "blobsEnabled", e))}
              />
            </Panel>
          )}
        </div>
      </main>

      <PlayerBar playing={false} progress={0} onPlayPause={() => undefined} onNext={() => undefined} onPrev={() => undefined} />
      <ToastStack messages={messages} />
    </div>
  );
}

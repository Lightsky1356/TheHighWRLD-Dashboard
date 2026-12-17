import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const checks = [];
const ok = (name, condition) => checks.push({ name, condition: Boolean(condition) });

const conf = JSON.parse(read("src-tauri/tauri.conf.json"));
ok("product name is TheHighWRLD.Dashboard", conf.productName === "TheHighWRLD.Dashboard");
ok("window title is TheHighWRLD Dashboard", conf.app.windows.every((w) => w.title === "TheHighWRLD Dashboard"));
ok("EXE bundle uses TheHighWRLD.Dashboard", read("src-tauri/Cargo.toml").includes('name = "thehighwrld_dashboard"'));
ok("version is 2.0.0", conf.version === "2.0.0");
ok("identifier is unique", conf.identifier === "com.thehighwrld.dashboard.v2");
ok("NSIS bundle target", conf.bundle.targets.includes("nsis"));
ok("main window configured", conf.app.windows.some((w) => w.label === "main"));
ok("frameless window for custom title bar", conf.app.windows.every((w) => w.decorations === false));

const rustLib = read("src-tauri/src/lib.rs");
ok("custom title bar with real history", rustLib.includes("titlebar::script()") && fs.existsSync(path.join(root, "src-tauri/src/titlebar.rs")) && rustLib.includes("commands::win_back") && rustLib.includes("commands::win_reload"));
ok("opens the exact live site", rustLib.includes('const APP_URL: &str = "https://thehighwrlddashboard.pages.dev/"') && rustLib.includes("window.navigate(url)"));
ok("close hides to tray", rustLib.includes("WindowEvent::CloseRequested") && rustLib.includes("api.prevent_close()"));
ok("Rust audio cache proxy", rustLib.includes("start_audio_proxy") && rustLib.includes("audio_patch_script"));
ok("tray has Open and Quit", rustLib.includes('"open" => open_window(app)') && rustLib.includes('"quit" => app.exit(0)'));
ok("minimise shows a native notice", rustLib.includes("is_minimized()") && rustLib.includes("show_tray_notice"));
ok("native notification bridge", rustLib.includes("native_bridge_script()") && read("src-tauri/src/notifications.rs").includes("window.thwNotifyNative"));
ok("desktop deep links registered", rustLib.includes("deeplink::register") && fs.existsSync(path.join(root, "src-tauri/src/deeplink.rs")));

const caps = JSON.parse(read("src-tauri/capabilities/default.json"));
ok("capabilities limited to main window", caps.windows.length === 1 && caps.windows[0] === "main");
ok("no wildcard permissions", !caps.permissions.some((p) => p.endsWith(":*")));

const lib = read("src-tauri/src/lib.rs");
for (const module of ["audio", "commands", "events", "filesystem", "logging", "notifications", "rpc", "settings"]) {
  ok(`Rust module ${module}`, lib.includes(`pub mod ${module};`) && fs.existsSync(path.join(root, "src-tauri/src", `${module}.rs`)));
}

const frontend = fs.existsSync(path.join(root, "dist/index.html"));
ok("frontend production build exists", frontend);

const sources = ["src/App.tsx", "src/lib/api/client.ts", "src/lib/config/index.ts"];
const all = sources.map(read).join("\n");
ok("no API secrets in frontend", !/api[_-]?key|secret|passcode/i.test(all));

let failed = 0;
for (const check of checks) {
  console.log(`${check.condition ? "PASS" : "FAIL"}  ${check.name}`);
  if (!check.condition) failed++;
}
console.log(`\nPhase 1: ${checks.length - failed}/${checks.length} checks passed`);
process.exit(failed ? 1 : 0);

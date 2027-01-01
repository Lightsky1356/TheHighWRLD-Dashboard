import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const read = (file) => readFileSync(join(ROOT, file), "utf8");
const layout = read("nav-layout.js");
const css = read("nav-layout.css");
const perf = read("perf-lite.css");
const html = read("index.html");
const sw = read("sw.js");
const titlebar = read("thw-2.0/src-tauri/src/titlebar.rs");
const routeGroupsStart = layout.indexOf("var GROUPS = [");
const routeGroups = layout.slice(routeGroupsStart, layout.indexOf("\n  ];", routeGroupsStart));
const out = [];
const check = (name, pass) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}`);

check("layout preference is controlled in Settings and persists", /id="thw-layout-setting"/.test(html) && /thwNavigationLayout/.test(layout) && /localStorage\.setItem\(STORAGE_KEY/.test(layout) && !/makeButton\("thw-layout-switch"/.test(layout));
check("rail routes resolve to existing app pages", [...routeGroups.matchAll(/^\s*\["([a-z-]+)",/gm)].every(([, route]) => html.includes(`id="page-section-${route}"`)));
check("sidebar collapse and navigation groups preserve their state", /thwSidebarCollapsed/.test(layout) && /thwNavigationGroups/.test(layout) && /thw-rail-group-toggle/.test(layout) && /thw-rail-collapsed/.test(css));
check("right rail opens the existing queue and lyrics panel", /id = "thw-layout-right-rail"/.test(layout) && /thwOpenSideTab\(entry\[0\]\)/.test(layout) && /\["queue", "Queue"/.test(layout) && /\["lyrics", "Lyrics"/.test(layout));
check("top bar preserves the existing Messages shortcut", /#page-nav-messages/.test(css) && /aria-label="Messages"/.test(html));
check("mobile rail has an accessible slide-out and safe-area spacing", /thw-mobile-rail-open/.test(layout) && /aria-controls/.test(layout) && /safe-area-inset-bottom/.test(css) && /thw-mobile-rail-scrim/.test(css) && /^#thw-layout-rail\{display:none\}/m.test(css));
check("nav and rail remain frosted in performance mode", /:not\(#nav-pill\):not\(#thw-layout-rail\):not\(nav\.nav-home\):not\(footer\.foot\.foot-glass\)/.test(perf) && /html\.is-scrolling #nav-pill/.test(css) && /perf-lite\.thw-layout-rail body>nav/.test(css) && /perf-lite\.thw-layout-rail #thw-layout-rail/.test(css));
check("rail footer stays aligned to the content and keeps its glass", /main\.w-full>footer\.foot\{[\s\S]*?width:100%[\s\S]*?margin-left:0/.test(css) && /html\.perf-lite footer\.foot\.foot-glass/.test(read("design-system.css")) && /footer\.foot\.foot-glass/.test(perf));
check("persistent player follows the rail's content column", /html\.thw-layout-rail #deck-player\{[\s\S]*?left:var\(--thw-rail-width\)[\s\S]*?margin-left:0!important/.test(css));
check("layout assets are linked and precached at matching versions", /nav-layout\.css\?v=thw-v7/.test(html) && /nav-layout\.js\?v=thw-v4/.test(html) && /'\.\/nav-layout\.css\?v=thw-v7'/.test(sw) && /'\.\/nav-layout\.js\?v=thw-v4'/.test(sw));
check("performance stylesheet version is linked and precached", /perf-lite\.css\?v=thw-v9/.test(html) && /'\.\/perf-lite\.css\?v=thw-v9'/.test(sw) && /const VERSION = 'thw-v885'/.test(sw));
check("restored EXE nav sits above its expanded position", /html\.is-desktop:not\(\.thw-window-expanded\):not\(\.thw-layout-rail\) body>nav>#nav-pill\{top:58px/.test(titlebar) && /html\.is-desktop\.thw-window-expanded:not\(\.thw-layout-rail\) body>nav>#nav-pill\{top:70px/.test(titlebar));

console.log(out.join("\n"));
if (out.some((line) => line.startsWith("FAIL"))) process.exit(1);

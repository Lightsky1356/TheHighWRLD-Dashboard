/* Site-wide mobile layout guards. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const html = read("index.html");
const css = read("mobile.css");
const account = read("account.css");
const sw = read("sw.js");
const uiOverhaul = read("ui-overhaul.css");
const out = [];
const check = (name, pass) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}`);

check("mobile polish sheet is loaded last and precached", /mobile\.css\?v=thw-v2/.test(html) && /'\.\/mobile\.css\?v=thw-v2'/.test(sw));
check("zoom is no longer disabled", /name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"/.test(html) && !/user-scalable=no/.test(html));
check("critical animations are valid CSS", !/@@keyframes/.test(html));
check("account responsive tier is valid CSS", !/#account-page @media/.test(account) && /@media \(max-width:1024px\)/.test(account) && /#account-page \.stats-grid\{grid-template-columns:repeat\(3,1fr\)\}/.test(account));
check("one mobile breakpoint drives the layout", /@media \(max-width:767px\)/.test(css));
check("bottom nav keeps its original styling", !/mobile-bottom-nav|mbn-item|scrollTopBtn|mobile-popup/.test(css));
const mobileNav = html.match(/<div id="mobile-bottom-nav"[\s\S]*?<\/div>/)?.[0] || "";
check("mobile nav exposes the requested labels and button titles", ["Lobby", "Player", "Vault", "Messages", "Profile"].every((label) => mobileNav.includes(`title="${label}"`) && mobileNav.includes(`<span>${label}</span>`)));
const playerCss = read("player-settings.css");
check("mobile bottom nav keeps its text labels visible", !/#mobile-bottom-nav\s+\.mbn-item\s*>\s*span:not\(\.mbn-avatar\)\s*\{\s*display:none/.test(playerCss));
check("nav and sheet items have hover states", /\.mbn-item:not\(\.active\):hover/.test(playerCss) && /\.thw-sheet-item:hover/.test(playerCss));
check("grids and selects collapse on phones", /\.thw-select\{min-width:0;width:100%\}/.test(css) && /grid-template-columns:minmax\(0,1fr\) !important/.test(css));
check("mobile footer reserves space only for a visible deck", /@media \(max-width:767px\)[\s\S]*body:not\(\.deck-no-track\):has\(#deck-player:not\(\.hidden\):not\(\.deck-away\)\) footer\.foot\{padding-bottom:clamp/.test(uiOverhaul) && !/@media \(max-width:767px\)\{footer\.foot\{padding-bottom:clamp/.test(uiOverhaul));
check("mobile suggestion banner is hidden and controls clear the nav/deck", /#thwSuggestCard\{display:none!important\}/.test(uiOverhaul) && /body\.deck-hidden:has\(#deck-player\) #scrollTopBtn\{bottom:calc\(var\(--mbn-h,54px\) \+ 4px\)/.test(uiOverhaul) && /#nightLightToggle\{bottom:calc\(var\(--mbn-h,54px\) \+ 142px\)/.test(uiOverhaul));
const lyrics = read("lyrics.css");
const syncedLyrics = read("synced-lyrics.js");
const mobilePlayer = read("mobile-player.js");
check("synced lyrics highlight a whole line and scroll smoothly", /-webkit-text-fill-color:var\(--lyric-active,#ffb347\)/.test(lyrics) && /behavior: reducedMotion \? "auto" : "smooth"/.test(syncedLyrics) && !/--lyric-pos/.test(syncedLyrics + lyrics + mobilePlayer));

console.log(out.join("\n"));
if (out.some((l) => l.startsWith("FAIL"))) process.exit(1);

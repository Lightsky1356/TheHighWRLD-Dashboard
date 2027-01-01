/* Cover-tinted transport icons and a real catalogue search in the queue. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const css = read("design-system.css");
const cover = read("cover-pref.js");
const queue = read("queue-side.js");
const deck = read("deck.js");
const playerSettings = read("player-settings.css");
const perfLite = read("perf-lite.css");
const script = read("script.js");
const desktopPlayer = read("desktop-player.js");
const style = read("style.css");
const playlist = read("player-performance.js");
const polish = read("desktop-polish.css");
const out = [];
const check = (name, pass) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}`);

check("transport icons are white with a cover-coloured glow", /--thw-cover-c1/.test(cover) && /#deck-shuffle-btn i,#deck-repeat-btn i,#deck-play i/.test(css) && /-webkit-text-fill-color:#fff/.test(css) && !/brightness\(\.62\)/.test(css));
check("icon gradient follows track changes", /paintControlIcons\(\)/.test(cover) && /thw:trackplaying/.test(cover));
check("queue has a search field", /qs-add-search/.test(queue) && /Add a song to the queue/.test(queue));
check("queue search uses real catalogue and appends", /trackList/.test(queue) && /window\.addToQueue/.test(queue) && /qs-add-row/.test(queue));
check("volume slider exposes its live percent on hover and focus", /data-volume/.test(deck) && /aria-valuetext/.test(deck) && /deck-volume:hover/.test(playerSettings) && /deck-volume-slider:focus-visible::after/.test(playerSettings));
check("deck restores active playback and syncs the play button", /thw-deck-playback/.test(deck) && /restorePlaybackState\(\)/.test(deck) && /syncDeckPlayButton\(\)/.test(deck));
check("search panel keeps its glass blur in lightweight mode", /:not\(\.gs-panel\)/.test(perfLite));
check("all three volume controls expose live percentage tooltips", /data-volume/.test(deck) && /volume-container:hover::after/.test(playerSettings) && /deck-volume:hover/.test(playerSettings) && /dpl-volume:hover/.test(desktopPlayer) && /querySelectorAll\("\.dpl-vol"\)/.test(deck));
check("keyboard shortcuts stay enabled on desktop web and in the EXE", /wrap\.classList\.toggle\(\"is-disabled\",isMobile\)/.test(script) && /input\.disabled=isMobile/.test(script));
check("player settings and deck retain frosted glass in lightweight mode", /not\(\.player-settings-panel\):not\(\.deck-player\)/.test(perfLite) && /backdrop-filter:blur\(18px\)/.test(style) && /backdrop-filter:blur\(18px\)/.test(playerSettings));
check("playlist favorites animate after a toggle", /class="fav-btn' \+ \(favorite \? ' on' : ''\)/.test(playlist) && /\.playlist-item \.fav-btn\.on i\{animation:fav-heart-pop/.test(read("ui-overhaul.css")));
check("desktop nav pill stays frosted in performance mode", /html\.perf-lite #nav-pill/.test(polish) && /backdrop-filter:blur\(20px\) saturate\(1\.35\)!important/.test(polish));

console.log(out.join("\n"));
if (out.some((l) => l.startsWith("FAIL"))) process.exit(1);

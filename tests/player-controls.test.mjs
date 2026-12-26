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
const out = [];
const check = (name, pass) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}`);

check("transport icons are white with a cover-coloured glow", /--thw-cover-c1/.test(cover) && /#deck-shuffle-btn i,#deck-repeat-btn i,#deck-play i/.test(css) && /-webkit-text-fill-color:#fff/.test(css) && !/brightness\(\.62\)/.test(css));
check("icon gradient follows track changes", /paintControlIcons\(\)/.test(cover) && /thw:trackplaying/.test(cover));
check("queue has a search field", /qs-add-search/.test(queue) && /Add a song to the queue/.test(queue));
check("queue search uses real catalogue and appends", /trackList/.test(queue) && /window\.addToQueue/.test(queue) && /qs-add-row/.test(queue));
check("volume slider exposes its live percent on hover and focus", /data-volume/.test(deck) && /aria-valuetext/.test(deck) && /deck-volume-slider:hover::after/.test(playerSettings));
check("deck restores active playback and syncs the play button", /thw-deck-playback/.test(deck) && /restorePlaybackState\(\)/.test(deck) && /syncDeckPlayButton\(\)/.test(deck));
check("search panel keeps its glass blur in lightweight mode", /:not\(\.gs-panel\)/.test(perfLite));

console.log(out.join("\n"));
if (out.some((l) => l.startsWith("FAIL"))) process.exit(1);

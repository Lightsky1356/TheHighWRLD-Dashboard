/* Keyboard shortcuts, repeat modes and desktop notification delivery. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const script = read("script.js");
const notes = read("desktop-mobile-notifications.js");
const out = [];
const check = (name, pass) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}`);

check("V opens keyboard shortcuts", script.includes('"KeyV"===e.code)toggleShortcutsView()'));
const viewStart = script.indexOf("function toggleShortcutsView()");
const viewFn = script.slice(viewStart, viewStart + 280);
check("V falls back to the full overlay", viewFn.includes("deck-player") && viewFn.includes("toggleShortcuts()"));
check("Repeat One replays the same track", script.includes("2===repeatMode?(audio.currentTime=0,playAudio()):nextTrack()"));
check("Repeat One has no one-shot guard", !script.includes("_hasRepeated"));
check("desktop test notification uses native bridge", notes.includes("function nativeNotice") && notes.includes("window.thwNotifyNative"));
const mediaStart = script.indexOf("function setupMediaSession");
const mediaBlock = script.slice(mediaStart, script.indexOf("function updateMediaSession"));
check("lock screen uses track skip, not 10s seek", mediaBlock.includes('"previoustrack"') && mediaBlock.includes('"nexttrack"') && !mediaBlock.includes('"seekbackward"') && !mediaBlock.includes('"seekforward"'));
const lyrics = read("synced-lyrics.js");
const lyricCss = read("lyrics.css");
check("lyric lines seek to their timestamp", lyrics.includes("audio.currentTime = Math.min(line.t") && lyricCss.includes("cursor:pointer"));
check("lyrics slide in on desktop and clear mobile nav", lyricCss.includes("transform:translateX(100%)") && lyricCss.includes("var(--mbn-h,54px)"));
check("queue and lyrics share a tabbed side panel", read("queue-side.js").includes('data-tab="lyrics"') && lyrics.includes("thwOpenSideTab"));
check("deck song-page button is excluded from the full-player click", script.includes('closest("#deck-songpage-btn")'));
check("song page has no BACK control", !read("song-page.js").includes('song-back'));
check("song page clears the fixed nav", /\.song-page\{[^}]*padding:calc\(var\(--nav-offset/.test(read("player-settings.css")));
check("messages page clears the fixed nav", /#messages-stage\{padding:calc\(var\(--nav-offset/.test(read("social.css")));
check("comments joined the side panel", read("queue-side.js").includes('data-tab="comments"') && read("song-comments.js").includes("thwOpenSideTab"));
check("full player has a Lyrics tab", read("desktop-player.js").includes('data-dpl="tab-lyrics"') && read("desktop-player.js").includes('data-dpl="pane-lyrics"'));
check("comments panel has no Up next tab or standalone overlay", !read("song-comments.js").includes('data-tab="upnext"') && !read("song-comments.js").includes("song-comments-overlay"));
check("WRLD Deck has a song-page button by Expand", read("index.html").includes('id="deck-songpage-btn"') && read("index.html").includes('id="deck-expand-btn"'));
check("offline audio cache roadmap item is complete", /offline-audio-cache[\s\S]{0,320}status: "completed"/.test(read("roadmap-data.js")));

console.log(out.join("\n"));
if (out.some((l) => l.startsWith("FAIL"))) process.exit(1);

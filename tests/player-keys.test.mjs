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
const dpl = read("desktop-player.js");
check("full player Lyrics tab is clickable and active", dpl.includes('class="dpl-tab is-active" data-dpl="tab-lyrics"') && dpl.includes('a === "tab-lyrics"'));
check("old comments pane removed from full player", !dpl.includes('data-dpl="pane-comments"') && !dpl.includes('data-dpl="tab-comments"'));
check("full player has no add-to-queue button", !dpl.includes('data-dpl="addqueue"'));
check("song-page and lyrics buttons have tooltips", dpl.includes('aria-label="Open the song page" title="Open the song page"') && dpl.includes('aria-label="Synced lyrics" title="Synced lyrics"'));
check("deck comments button opens the combined panel", read("song-comments.js").includes("window.SongComments.open()"));
check("full player lyrics action opens Lyrics tab", dpl.includes('if (a === "lyrics") { switchTab(ov, "lyrics"); return; }'));
check("full player has an Info tab", dpl.includes('data-dpl="tab-info"') && dpl.includes('a === "tab-info"') && dpl.includes('data-dpl="pane-info"'));
check("full player has no album line and a gray meta tag", !dpl.includes('data-dpl="albumline"') && dpl.includes('.dpl-meta-tag{display:inline-flex') && dpl.includes('color:rgba(255,255,255,.5)'));
check("Info tab shows Era and Alt names", dpl.includes('row("Era"') && dpl.includes('row("Alt names"'));
check("Info Era value links to its era", dpl.includes('window.openEraPage(eraCode)') && dpl.includes('row("Era", era ? era[1] : "N/A", era ? era[1] : "")'));
check("comments panel has no Up next tab or standalone overlay", !read("song-comments.js").includes('data-tab="upnext"') && !read("song-comments.js").includes("song-comments-overlay"));
check("WRLD Deck has a song-page button by Expand", read("index.html").includes('id="deck-songpage-btn"') && read("index.html").includes('id="deck-expand-btn"'));
check("offline audio cache roadmap item is complete", /offline-audio-cache[\s\S]{0,320}status: "completed"/.test(read("roadmap-data.js")));

console.log(out.join("\n"));
if (out.some((l) => l.startsWith("FAIL"))) process.exit(1);

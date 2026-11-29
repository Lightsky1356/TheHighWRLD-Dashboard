/* Online panel shows real members with level and current song; Player is Tracker. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const html = read("index.html");
const presence = read("presence.js");
const api = read("functions/api/online/members.js");
const script = read("script.js");
const tracker = read("tracker.js");
const out = [];
const check = (name, pass) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}`);

check("Leaderboard tab is gone from Online panel", !presence.includes(">Leaderboard<") && !presence.includes("data-tab=\"board\""));
check("Online rows show level and song", /online-now-level">Level /.test(presence) && /online-now-song/.test(presence) && /m\.listening/.test(presence));
check("Online API supplies real listening rows", /friend_activity/.test(api) && /type = 'listening'/.test(api) && /listening = \{/.test(api) && /listening \}/.test(api));
check("song label is styled", /\.online-now-song\{/.test(read("design-system.css")));
check("Player entry opens the Tracker page", /id="page-nav-player"[^>]*switchAppPage\(&#39;tracker&#39;\)/.test(html) || /onclick="switchAppPage\(&#39;tracker&#39;\)" id="page-nav-player"/.test(html));
check("mobile nav opens the Tracker", /data-page="tracker"/.test(html) && /onclick="switchAppPage\(&#39;tracker&#39;\)" class="mbn-item" data-page="tracker"/.test(html));
check("Tracker still reads its own section", /page-section-tracker/.test(tracker));
check("labels stay honest", /player:"WRLD Player"/.test(script) && /tracker:"The Tracker"/.test(script));

console.log(out.join("\n"));
if (out.some((l) => l.startsWith("FAIL"))) process.exit(1);

// Single entry point for the dashboard's test suite.
//
// These exist because today several genuinely serious bugs were only caught by
// tests that ran the REAL code paths:
//   - a bare EC private key that Web Crypto cannot import at all
//   - an HKDF extract with its key and data reversed, producing well-formed but
//     undecryptable push payloads
//   - serviceWorker.ready never settling, leaving a UI permanently blank
//   - INSERT OR IGNORE on follows, duplicating notifications on every re-follow
// None of those throw visibly in a browser. A suite is what makes them cheap.
//
// Run:  npm test
//
// Groups:
//   offline  - parse-gate, crypto, listens-rollup, friend-activity, asset-tokens,
//              social-modal. No server, no network.
//   browser  - scripts/browser-check.cjs. Needs a dev server AND a local Edge;
//              run manually, see the comment at the top of that file.
//   server   - push-api, notifications, gallery-publish. Need a dev server on :8788.
//
// WHY THIS STARTS ITS OWN SERVER
// The runner used to skip any group it could not reach and still exit 0, reporting
// "2 passed, 0 failed, 2 skipped". The two skipped groups are the only ones that
// exercise real HTTP handlers, so a green run said nothing about the code most
// likely to break - and a genuinely failing notifications suite went unread for
// most of a session for exactly this reason.
//
// Now the runner applies migrations, seeds the test accounts, starts the server,
// runs everything, and tears the server down. A suite it cannot run is reported
// as a failure, because a test that did not run is not a passing test.

import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { runWrangler, wranglerEntry } from "./_wrangler.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, "..");
const PORT = 8788;
const BASE = `http://127.0.0.1:${PORT}`;

const GROUPS = [
  { name: "parse-gate", file: "./parse-gate.test.mjs", needsServer: false },
  { name: "crypto", file: "./crypto-selftest.mjs", needsServer: false },
  { name: "listens-rollup", file: "./listens-rollup.test.mjs", needsServer: false },
  { name: "friend-activity", file: "./friend-activity.test.mjs", needsServer: false },
  { name: "asset-tokens", file: "./asset-tokens.test.mjs", needsServer: false },
  { name: "search-trends", file: "./search-trends.test.mjs", needsServer: false },
  { name: "cover-thumbs", file: "./cover-thumbs.test.mjs", needsServer: false },
  { name: "era-palettes", file: "./era-palettes.test.mjs", needsServer: false },
  { name: "settings-route", file: "./settings-route.test.mjs", needsServer: false },
  { name: "cover-colors", file: "./cover-colors.test.mjs", needsServer: false },
  { name: "era-covers", file: "./era-covers.test.mjs", needsServer: false },
  { name: "desktop-shell", file: "./desktop-shell.test.mjs", needsServer: false },
  { name: "navigation-layout", file: "./navigation-layout.test.mjs", needsServer: false },
  { name: "footer-lang", file: "./footer-lang.test.mjs", needsServer: false },
  { name: "download-link", file: "./download-link.test.mjs", needsServer: false },
  { name: "cover-gradient-sheets", file: "./cover-gradient-sheets.test.mjs", needsServer: false },
  { name: "drops-removed", file: "./drops-removed.test.mjs", needsServer: false },
  { name: "era-art-colors", file: "./era-art-colors.test.mjs", needsServer: false },
  { name: "palette-speeds", file: "./palette-speeds.test.mjs", needsServer: false },
  { name: "site-modes", file: "./site-modes.test.mjs", needsServer: false },
  { name: "desktop-mobile-notifications", file: "./desktop-mobile-notifications.test.mjs", needsServer: false },
  { name: "player-keys", file: "./player-keys.test.mjs", needsServer: false },
  { name: "online-tracker", file: "./online-tracker.test.mjs", needsServer: false },
  { name: "social-modal", file: "./social-modal.test.mjs", needsServer: false },
  { name: "signin-window", file: "./signin-window.test.mjs", needsServer: false },
  { name: "profile-routing", file: "./profile-routing.test.mjs", needsServer: false },
  { name: "push-api", file: "./push-api.test.mjs", needsServer: true },
  { name: "notifications", file: "./notifications-optout.test.mjs", needsServer: true },
  { name: "notification-prefs", file: "./notification-prefs.test.mjs", needsServer: true },
  { name: "push-delivery", file: "./push-delivery.test.mjs", needsServer: true },
  { name: "signed-in-paths", file: "./signed-in-paths.test.mjs", needsServer: true },
  { name: "profile-stats", file: "./profile-stats.test.mjs", needsServer: true },
  { name: "owner-stats", file: "./owner-stats.test.mjs", needsServer: true },
  { name: "community-list", file: "./community-list.test.mjs", needsServer: true },
  { name: "wanted-vault", file: "./wanted-vault.test.mjs", needsServer: true },
  { name: "playlists", file: "./playlists.test.mjs", needsServer: true },
  { name: "gallery-publish", file: "./gallery-publish.test.mjs", needsServer: true },
  { name: "autosync", file: "./autosync.test.mjs", needsServer: true },
  { name: "social-attachments", file: "./social-attachments.test.mjs", needsServer: true },
  { name: "song-comments", file: "./song-comments.test.mjs", needsServer: true },
];

const SERVER_BOOT_TIMEOUT_MS = 120_000;

function run(file) {
  return new Promise((resolve) => {
    const p = spawn(process.execPath, [join(HERE, file)], { stdio: "inherit" });
    p.on("close", (code) => resolve(code === 0));
    p.on("error", () => resolve(false));
  });
}

async function serverUp() {
  try {
    const res = await fetch(BASE + "/", { signal: AbortSignal.timeout(4000) });
    return res.ok;
  } catch (_) {
    return false;
  }
}

function startServer() {
  const entry = wranglerEntry();
  if (!entry) return null;
  // stdio is ignored: wrangler writes a banner and progress lines that would
  // interleave with the suite output, and nothing it prints is actionable here.
  /* The address is named outright: without it wrangler listens on
     "localhost", which can resolve to the IPv6 address, and the suite -
     which asks for 127.0.0.1 - cannot reach a server that is up. */
  /* The owner's two secrets, for the local test server only. The switch
     and the run reports cannot be reached without them, so the suite could
     not check them. These are not the real ones - those live in the Pages
     project's settings and in GitHub's secrets. */
  const env = { ...process.env, OWNER_PASSCODE: "test-owner-passcode", SYNC_REPORT_TOKEN: "test-sync-token" };
return spawn(process.execPath, [entry, "pages", "dev", ".", "--port", String(PORT), "--ip", "127.0.0.1",
    "--binding", "OWNER_PASSCODE=test-owner-passcode",
    "--binding", "SYNC_REPORT_TOKEN=test-sync-token"], {
    cwd: ROOT,
    stdio: "ignore",
    windowsHide: true,
    env,
  });
}

/* wrangler spawns node as its own child, so killing the wrapper leaves a server
   holding :8788. On Windows that needs killing the whole tree. */
function killServerTree(child) {
  if (!child || child.killed) return;
  if (process.platform === "win32") {
    spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
      stdio: "ignore",
      windowsHide: true,
    });
  }
  try { child.kill(); } catch (_) {}
}

async function bootServer() {
  const deadline = Date.now() + SERVER_BOOT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (await serverUp()) return true;
    await new Promise((r) => setTimeout(r, 1500));
  }
  return false;
}

/* Retry once. The first attempt loses a race against a previous wrangler that is
   still releasing :8788 - taskkill returns before the socket is actually free -
   and wrangler then fails to bind and exits. A transient port collision is not a
   test failure, and reporting it as one sends people looking for a bug that is
   not in the code. */
async function bootServerWithRetry() {
  for (let attempt = 1; attempt <= 2; attempt++) {
    const child = startServer();
    if (!child) return false;
    if (await bootServer()) return child;
    killServerTree(child);
    if (attempt === 1) {
      console.log("  dev server did not come up; retrying once (port may still be releasing)");
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
  return false;
}

function seed() {
  const r = spawnSync(process.execPath, [join(HERE, "seed.mjs")], {
    stdio: "inherit",
    cwd: ROOT,
  });
  return r.status === 0;
}

console.log("TheHighWRLD Dashboard - test suite\n" + "=".repeat(46) + "\n");

/* Offline groups first: if sw.js will not parse there is no point booting a
   server to test the endpoints that serve it. */
const results = [];
let server = null;

async function runGroup(g) {
  const path = join(HERE, g.file.replace("./", ""));
  if (!existsSync(path)) {
    console.log(`FAIL  ${g.name}  (${g.file} does not exist - the suite names a test that is not there)`);
    results.push({ name: g.name, ok: false, skipped: false });
    return;
  }
  console.log(`\n${"-".repeat(46)}\n${g.name}\n${"-".repeat(46)}`);
  const ok = await run(g.file);
  results.push({ name: g.name, ok, skipped: false });
}

for (const g of GROUPS.filter((x) => !x.needsServer)) {
  await runGroup(g);
}

if (GROUPS.some((g) => g.needsServer)) {
  console.log(`\n${"-".repeat(46)}\npreparing the local database\n${"-".repeat(46)}`);
  if (seed()) {
    if (await serverUp()) {
      console.log("using the dev server already running on :" + PORT);
    } else {
      console.log(`starting the dev server on :${PORT}…`);
      server = await bootServerWithRetry();
    }
    console.log(server || (await serverUp()) ? "dev server is up" : "dev server did not start");
  } else {
    console.log("seeding failed - server groups cannot run");
  }
}

const up = await serverUp();
for (const g of GROUPS.filter((x) => x.needsServer)) {
  if (!up) {
    console.log(`FAIL  ${g.name}  (no dev server on :${PORT} - this suite could not run)`);
    results.push({ name: g.name, ok: false, skipped: false });
    continue;
  }
  await runGroup(g);
}

if (server) {
  killServerTree(server);
  console.log("\nstopped the dev server");
}

console.log("\n" + "=".repeat(46));
console.log("summary");
console.log("=".repeat(46));
for (const r of results) {
  console.log(`  ${r.skipped ? "SKIP" : r.ok ? "PASS" : "FAIL"}  ${r.name}`);
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length} passed, ${failed.length} failed`);
if (failed.length) {
  console.log("\nfailed: " + failed.map((f) => f.name).join(", "));
}
process.exitCode = failed.length ? 1 : 0;
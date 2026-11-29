/* Desktop & mobile notifications panel in Settings. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const read = (f) => readFileSync(join(ROOT, f), "utf8");
const html = read("index.html");
const js = read("desktop-mobile-notifications.js");
const css = read("design-system.css");
const out = [];
const check = (name, pass) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}`);

check("panel is loaded in Settings", html.includes("desktop-mobile-notifications.js") && html.includes('id="notifAppBlock"'));
check("real notification categories are offered", ["show", "messages", "announcements", "wantedReplies", "suggestions", "commentReplies", "mentions", "upvotes", "friendRequests", "songComments"].every((k) => html.includes(`id="notifApp-${k}"`)) && !html.includes("notifApp-leaks") && !html.includes("notifApp-groupBuys") && !html.includes("notifApp-snippets"));
check("test notification button exists", html.includes('id="notifAppTest"') && html.includes("Send a test notification"));
check("preferences are saved locally", /wrldPlayerSettings\.set\(NS/.test(js) && /DEFAULTS/.test(js));
check("delivers feedback on any device", /showToast\(msg/.test(js) && /api\/push-test/.test(js));
check("panel is styled for mobile and desktop", /\.app-notif-body/.test(css) && /\.app-notif-test/.test(css));
check("master switch hides the category rows", html.includes('class="toggle-row notif-app-category"') && /\[data-off="true"\] \.notif-app-category\{display:none!important/.test(css));
check("blocked warning is above Show notifications and conditional", html.indexOf('id="notifAppBlocked"') < html.indexOf('id="notifApp-show"') && /warn\.hidden = !blocked\(\)/.test(js));
check("old push block is gone", !html.includes('id="thw-push-section"'));
check("test button sends a real push for anyone", /fetch\("\/api\/push-test"/.test(js) && /d\.guest/.test(js) && /showLocal/.test(js) && /sign_in_required/.test(readFileSync(join(ROOT, "functions/api/push-test.js"), "utf8")) === false);
check("toggles filter real in-site notifications", /window\.thwNotifAppAllows/.test(js) && /CATEGORY_MAP/.test(js) && /wanted_reply/.test(js) && /comment_reply/.test(js));
check("account-only categories are grayed out when signed out", /ACCOUNT_ONLY/.test(js) && /el\.disabled = guest/.test(js) && /is-disabled/.test(css) && /notifAppGuestNote/.test(html) && /notif-app-guest-note/.test(css));
check("replies and mentions always show a preview", /thwNotifAppPreview/.test(js) && /comment_reply|wanted_reply|mention/.test(js) && /item\.message/.test(js));
check("account-only guest note is gone", !html.includes('id="notifGuestBlock"'));
check("live banner shows replies mentions and song comments", /notification-banner\.js/.test(html) && /thw:notification/.test(readFileSync(join(ROOT, "notification-banner.js"), "utf8")) && /song_comment/.test(readFileSync(join(ROOT, "notification-banner.js"), "utf8")));
check("song comment notifications are real", /song_comment/.test(readFileSync(join(ROOT, "functions/_lib/notifications.js"), "utf8")) && /song_comments/.test(readFileSync(join(ROOT, "functions/api/notification-settings.js"), "utf8")));

console.log(out.join("\n"));
if (out.some((l) => l.startsWith("FAIL"))) process.exit(1);

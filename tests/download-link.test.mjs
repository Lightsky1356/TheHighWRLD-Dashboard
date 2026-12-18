/* The Desktop App page offers one download: the Windows-only 2.0 installer,
   published in its own repository. No macOS, Linux or old release links. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const html = readFileSync(join(ROOT, "index.html"), "utf8");
const out = [];
const check = (name, pass) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}`);

const release = "https://github.com/Lightsky1356/TheHighWRLD-2.0/releases/download/v2.0.0/TheHighWRLD.Dashboard-Setup.exe";
const checksum = "A801D30A2F44FAC6C3965DAE84092BC47304C023E4E62ACD8C3C371F84DAF3B9";

check("Windows download uses the 2.0 release", html.split(release).length - 1 === 2);
check("no stale platform or release links remain", !/v1\.[01]\.\d|arm64\.dmg|\.deb|AppImage|See all releases/.test(html));
check("checksum matches the new installer", html.includes(checksum));
check("download page shows the new version", /Version 2\.0\.0/.test(html));
check("navigation calls it Desktop App", html.includes("<span>Desktop App</span>") && html.includes('<span class="nmi-t">Desktop App</span>'));
check("source links to the new repository", (html.match(/github\.com\/Lightsky1356\/TheHighWRLD-2\.0"/g) || []).length >= 1);

console.log(out.join("\n"));
if (out.some((l) => l.startsWith("FAIL"))) process.exit(1);

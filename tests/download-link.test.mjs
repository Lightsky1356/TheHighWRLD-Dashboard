/* The site's Windows download points at the published 1.0.6 installer. */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const html = readFileSync(join(ROOT, "index.html"), "utf8");
const out = [];
const check = (name, pass) => out.push(`${pass ? "PASS" : "FAIL"}  ${name}`);

check("Windows download uses v1.1.0", (html.match(/releases\/download\/v1\.1\.0\/TheHighWRLD\.Dashboard-Setup\.exe/g) || []).length === 2);
check("no stale Windows links remain", !html.includes("Setup.1.1.0.exe") && !html.includes("Setup.1.0.9.exe") && !html.includes("Setup.1.0.8.exe"));
check("checksum matches the new installer", /TheHighWRLD\.Dashboard-Setup\.exe\s+75A077F93753E383B1E2317CE3E70269F939C14A8A5156A79F46E7F2752E41E5/.test(html));
check("download page shows the new version", /Version <span class="text-white\/80">v1\.1\.0<\/span>/.test(html));

console.log(out.join("\n"));
if (out.some((l) => l.startsWith("FAIL"))) process.exit(1);

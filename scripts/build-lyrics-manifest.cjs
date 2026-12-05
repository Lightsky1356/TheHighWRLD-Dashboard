/* Scan the real LRC files in "WRLD Lyrics" and publish a small manifest so the
   site can offer downloads. No lyrics are invented here: every entry comes
   from a file in that folder, plus the file's own [ti]/[ar]/[al] tags when
   present (the file name is the fallback title). */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "WRLD Lyrics");
const OUT = path.join(ROOT, "lyrics-manifest.json");

function tag(text, key) {
  const m = new RegExp("^\\[" + key + ":(.*)\\]$", "im").exec(text);
  return m ? m[1].trim() : "";
}

const files = [];
if (fs.existsSync(DIR)) {
  for (const name of fs.readdirSync(DIR)) {
    if (!/\.lrc$/i.test(name)) continue;
    const text = fs.readFileSync(path.join(DIR, name), "utf8");
    const base = name.replace(/\.lrc$/i, "");
    files.push({
      title: tag(text, "ti") || base,
      artist: tag(text, "ar") || "Juice WRLD",
      album: tag(text, "al") || "",
      file: name,
      url: "/WRLD%20Lyrics/" + encodeURIComponent(name),
    });
  }
}
files.sort((a, b) => a.title.localeCompare(b.title));
fs.writeFileSync(OUT, JSON.stringify({ count: files.length, files }, null, 2) + "\n");
console.log("lyrics manifest:", files.length, "file(s)");

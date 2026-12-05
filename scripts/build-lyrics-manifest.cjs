/* Scan the real LRC files in "WRLD Lyrics" and publish a small manifest so the
   site can offer downloads. No lyrics are invented here: every entry comes
   from a file in that folder, plus the file's own [ti]/[ar]/[al] tags when
   present (the file name is the fallback title). */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const DIR = path.join(ROOT, "WRLD Lyrics");
const OUT = path.join(ROOT, "lyrics-manifest.json");
const DATA_OUT = path.join(ROOT, "lyrics-data.json");

function tag(text, key) {
  const m = new RegExp("^\\[" + key + ":(.*)\\]$", "im").exec(text);
  return m ? m[1].trim() : "";
}

/* Turn real LRC timestamps into seconds; no timings are invented. */
function lines(text) {
  const out = [];
  text.split(/\r?\n/).forEach((row) => {
    const m = /^\[(\d{1,3}):(\d{2})(?:\.(\d{1,3}))?\](.*)$/.exec(row.trim());
    if (!m) return;
    const frac = m[3] ? Number("0." + m[3]) : 0;
    const t = Number(m[1]) * 60 + Number(m[2]) + frac;
    const words = m[4].trim();
    if (words) out.push({ t: Math.round(t * 100) / 100, text: words });
  });
  return out.sort((a, b) => a.t - b.t);
}
function key(name, title) {
  return String(title || name).replace(/\.lrc$/i, "").toLowerCase()
    .replace(/\s*\(.*$/, "").replace(/[^a-z0-9]+/g, "");
}

const files = [];
const data = {};
if (fs.existsSync(DIR)) {
  for (const name of fs.readdirSync(DIR)) {
    if (!/\.lrc$/i.test(name)) continue;
    const text = fs.readFileSync(path.join(DIR, name), "utf8");
    const base = name.replace(/\.lrc$/i, "");
    const title = tag(text, "ti") || base;
    const parsed = lines(text);
    files.push({
      title: title,
      artist: tag(text, "ar") || "Juice WRLD",
      album: tag(text, "al") || "",
      file: name,
      url: "/WRLD%20Lyrics/" + encodeURIComponent(name),
    });
    data[key(name, title)] = { title: title, file: name, lines: parsed };
  }
}
files.sort((a, b) => a.title.localeCompare(b.title));
fs.writeFileSync(OUT, JSON.stringify({ count: files.length, files }, null, 2) + "\n");
fs.writeFileSync(DATA_OUT, JSON.stringify(data));
console.log("lyrics manifest:", files.length, "file(s),", Object.keys(data).length, "timed track(s)");

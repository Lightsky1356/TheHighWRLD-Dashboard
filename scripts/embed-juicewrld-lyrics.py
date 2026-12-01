#!/usr/bin/env python3
"""Embed juicewrld.io's published synced lyrics into the site's MP3 files.

No Whisper, no transcription, no .lrc files: juicewrld.io already serves LRC
with timings at /api/lyrics/<song-id>. We turn those lines into ID3 SYLT
(millisecond sync) + USLT (fallback) and write the tags into the audio itself.
The dashboard reads those frames directly, so no separate lyric file is used.

Usage:
  python scripts/embed-juicewrld-lyrics.py --limit 5 --start 0
  python scripts/embed-juicewrld-lyrics.py "Play Fair"
"""
import argparse
import base64
import difflib
import json
import os
import re
import subprocess
import sys
import tempfile
import urllib.parse
import urllib.request

from mutagen.id3 import ID3, SYLT, USLT

REPO = "Lightsky1356/TheHighWRLD"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = {"User-Agent": "TheHighWRLD lyrics sync/1.0", "Accept": "application/json"}


def get_json(url):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=180) as r:
        return json.load(r)


def norm(s):
    return re.sub(r"[^a-z0-9]", "", str(s or "").lower())


def lrc_rows(text):
    rows = []
    for line in str(text or "").splitlines():
        m = re.match(r"\[(\d{1,3}):(\d{2})[.:](\d{1,3})\](.*)", line.strip())
        if not m:
            continue
        mins, sec, frac, words = int(m[1]), int(m[2]), m[3], m[4].strip()
        # juicewrld.io uses 2 decimal places; accept 3 as milliseconds too.
        hundredths = int(frac[:2].ljust(2, "0")) if len(frac) <= 2 else int(frac[:2])
        ms = mins * 60000 + sec * 1000 + hundredths * 10
        if words:
            rows.append((words, ms))
    rows.sort(key=lambda r: r[1])
    return rows


def lrc_text(rows):
    return "\n".join(
        "[%02d:%02d.%02d]%s" % (t // 60000, (t // 1000) % 60, (t % 1000) // 10, text)
        for text, t in rows
    )


def tracks():
    src = open(os.path.join(ROOT, "tracks.js"), encoding="utf-8").read()
    out = []
    for m in re.finditer(r'\{\s*title:\s*"([^"]+)"[\s\S]{0,900}?url:\s*"([^"]+)"', src):
        out.append((m.group(1), m.group(2)))
    return out


def github_api(url, method="GET", data=None, token=None):
    body = json.dumps(data).encode() if data is not None else None
    headers = dict(UA)
    if token:
        headers["Authorization"] = "Bearer " + token
    req = urllib.request.Request(url, data=body, method=method, headers=headers)
    with urllib.request.urlopen(req, timeout=240) as r:
        return json.load(r)


def base_title(title):
    # "All On My Own (Sessions)" -> "All On My Own"; the vault adds grouping
    # words that juicewrld.io does not put in the song title.
    return re.sub(r"\((?:sessions|leaks|session|unreleased|version|remix|feat\.?[^)]*)\)", "", title, flags=re.I).strip()


def find_song(title, index):
    keys = {norm(title): 1.0, norm(base_title(title)): 0.99}
    best, score = None, 0
    for s in index["songs"]:
        if not s.get("ly"):
            continue
        for candidate in (s.get("t"), s.get("alt")):
            k = norm(candidate)
            if not k:
                continue
            for want, weight in keys.items():
                if not want:
                    continue
                if k == want:
                    return s
                ratio = difflib.SequenceMatcher(None, want, k).ratio() * weight
                if ratio > score:
                    best, score = s, ratio
    return best if score >= 0.86 else None


def process(title, url, index, token, tmpdir):
    song = find_song(title, index)
    if not song:
        return "no juicewrld.io song"
    data = get_json("https://juicewrld.io/api/lyrics/" + song["id"])
    rows = lrc_rows(data.get("synced"))
    if len(rows) < 2:
        return "no synced lines"

    name = urllib.parse.unquote(os.path.basename(urllib.parse.urlparse(url).path))
    local = os.path.join(tmpdir, name)
    if not os.path.exists(local):
        req = urllib.request.Request(url, headers={"User-Agent": "TheHighWRLD lyrics sync/1.0"})
        with urllib.request.urlopen(req, timeout=240) as r, open(local, "wb") as f:
            f.write(r.read())

    tags = ID3(local)
    tags.delall("SYLT")
    tags.delall("USLT")
    # ID3 timestamp format 1 means milliseconds (2 means seconds).
    tags.add(SYLT(encoding=3, lang="eng", format=1, type=0, desc="", text=rows))
    tags.add(USLT(encoding=3, lang="eng", desc="", text=lrc_text(rows)))
    tags.save(local)

    path = "Audio/" + name
    enc = urllib.parse.quote(path)
    try:
        info = github_api(
            f"https://api.github.com/repos/{REPO}/contents/{enc}?ref=main", token=token
        )
        sha = info.get("sha")
    except Exception:
        sha = None
    payload = {
        "message": "Embed synced lyrics from juicewrld.io: " + title,
        "content": base64.b64encode(open(local, "rb").read()).decode(),
        "branch": "main",
    }
    if sha:
        payload["sha"] = sha
    github_api(f"https://api.github.com/repos/{REPO}/contents/{enc}", "PUT", payload, token)
    return f"embedded {len(rows)} lines from {song['id']}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("title", nargs="?", help="single track title (exact-ish)")
    ap.add_argument("--limit", type=int, default=0, help="number of tracks to process")
    ap.add_argument("--start", type=int, default=0, help="start at this track index")
    a = ap.parse_args()

    index = get_json("https://juicewrld.io/api/index")
    all_tracks = tracks()
    if a.title:
        chosen = [(t, u) for t, u in all_tracks if norm(a.title) in norm(t)][:1]
    else:
        chosen = all_tracks[a.start : a.start + a.limit] if a.limit else []
    if not chosen:
        sys.exit("no tracks selected")

    token = subprocess.check_output(["gh", "auth", "token"], text=True).strip()
    tmpdir = tempfile.mkdtemp(prefix="thw-lyrics-")
    ok = 0
    for title, url in chosen:
        try:
            result = process(title, url, index, token, tmpdir)
        except Exception as e:
            result = "error: " + str(e)[:120]
        print(f"{title}: {result}", flush=True)
        if result.startswith("embedded"):
            ok += 1
    print(f"done: {ok}/{len(chosen)} tracks updated")


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Generate time-synced lyrics for a song and embed them in the audio file.

Uses stable-ts / Whisper (the same alignment engine as Krueppchen/lrc-generator).
Two modes:

  * With a reference lyrics text file: forced alignment. Accurate timing for
    singing and rap, because the words are already known.
  * Without one: Whisper transcription. Works with no other file, but singing
    is recognised less reliably than speech.

The result is written as a .lrc file and inside the MP3 as ID3 SYLT
(millisecond sync) + USLT (plain LRC fallback). No separate .lrc is needed by
the site: the dashboard reads those ID3 frames straight from the audio.

Usage:
  python scripts/embed-synced-lyrics.py "song.mp3"
  python scripts/embed-synced-lyrics.py "song.mp3" --lyrics-file "song.txt"
  python scripts/embed-synced-lyrics.py "https://.../song.mp3" --model small
"""
import argparse
import os
import shutil
import sys
import tempfile

from mutagen.id3 import ID3, SYLT, USLT


def stamp(ms):
    ms = max(0, int(ms))
    mins, sec = divmod(ms // 1000, 60)
    hundredths = (ms % 1000) // 10
    return f"[{mins:02d}:{sec:02d}.{hundredths:02d}]"


def make_lrc(rows):
    return "\n".join(f"{stamp(t)}{text}" for t, text in rows if text.strip())


def load_model(name):
    import stable_whisper
    print(f"Loading Whisper model '{name}' (first run downloads it)…", flush=True)
    return stable_whisper.load_model(name)


def transcribe(model, audio, language):
    result = model.transcribe(audio, language=language, verbose=False)
    return [(int(s.start * 1000), s.text.strip()) for s in result.segments if s.text.strip()]


def align(model, audio, lyrics, language):
    result = model.align(audio, lyrics, language=language, verbose=False)
    rows = []
    for seg in result.segments:
        text = seg.text.strip()
        if not text:
            continue
        words = getattr(seg, "words", None)
        if words:
            for w in words:
                if w.word.strip():
                    rows.append((int(w.start * 1000), w.word.strip()))
        else:
            rows.append((int(seg.start * 1000), text))
    return rows


def embed(audio, rows, lrc):
    tags = ID3(audio)
    tags.delall("SYLT")
    tags.delall("USLT")
    tags.add(SYLT(encoding=3, lang="eng", format=2, type=0, desc="",
                  text=[(text, t) for t, text in rows]))
    tags.add(USLT(encoding=3, lang="eng", desc="", text=lrc))
    tags.save(audio)
    print(f"Embedded {len(rows)} timed lines into {audio}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("audio", help="local audio file or http(s) URL")
    ap.add_argument("--lyrics-file", help="reference lyrics text for forced alignment")
    ap.add_argument("--model", default="medium", help="Whisper model (tiny/base/small/medium/large)")
    ap.add_argument("--language", default="en")
    ap.add_argument("--out-dir", default="Lyrics")
    ap.add_argument("--dry-run", action="store_true", help="print the LRC without changing files")
    a = ap.parse_args()

    source = a.audio
    tmpdir = None
    if source.startswith("http://") or source.startswith("https://"):
        import urllib.request
        tmpdir = tempfile.mkdtemp()
        name = os.path.basename(source.split("?")[0]) or "audio.mp3"
        dest = os.path.join(tmpdir, name)
        print(f"Downloading {source} …", flush=True)
        urllib.request.urlretrieve(source, dest)
        source = dest

    if not os.path.isfile(source):
        sys.exit(f"Audio file not found: {source}")

    model = load_model(a.model)
    reference = ""
    if a.lyrics_file:
        with open(a.lyrics_file, "r", encoding="utf-8", errors="replace") as f:
            reference = f.read()
        print("Aligning against the supplied lyrics…", flush=True)
        rows = align(model, source, reference, a.language)
    else:
        print("Transcribing audio (no reference lyrics supplied)…", flush=True)
        rows = transcribe(model, source, a.language)

    if not rows:
        sys.exit("No lyrics were recognised - nothing was written.")

    lrc = make_lrc(rows)
    print("\n--- generated LRC ---\n" + lrc + "\n---------------------\n")

    if a.dry_run:
        return

    if tmpdir:
        os.makedirs(a.out_dir, exist_ok=True)
        out = os.path.join(a.out_dir, os.path.basename(source))
        shutil.copy2(source, out)
        source = out

    with open(os.path.splitext(source)[0] + ".lrc", "w", encoding="utf-8") as f:
        f.write(lrc)
    embed(source, rows, lrc)


if __name__ == "__main__":
    main()

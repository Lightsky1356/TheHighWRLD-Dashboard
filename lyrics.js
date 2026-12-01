/* ============================================================================
   SYNCED LYRICS FROM THE AUDIO ITSELF

   The audio files this site plays can carry time-synced lyrics written into
   the file's ID3 tag (SYLT, with a USLT/LRC fallback). No separate .lrc file
   is needed: the words travel with the song. This module reads that tag, turns
   it into timed lines, and keeps them in step with the player's <audio>.

   Nothing is generated or guessed. A track without embedded lyrics says so.
   ========================================================================== */
(function () {
  "use strict";
  if (window.__thwLyrics) return;
  window.__thwLyrics = true;

  var cache = Object.create(null);
  var hosts = [];
  var currentKey = "";
  var lines = [];
  var status = "idle";
  var lastLine = -1;
  var ticking = false;

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function decoder(enc) {
    if (enc === 3) return new TextDecoder("utf-8");
    if (enc === 2) return new TextDecoder("utf-16be");
    if (enc === 1) return new TextDecoder("utf-16le");
    return new TextDecoder("iso-8859-1");
  }
  function termWidth(enc) { return (enc === 1 || enc === 2) ? 2 : 1; }
  function findTerm(b, from, enc) {
    var w = termWidth(enc);
    for (var i = from; i + w <= b.length; i += w) {
      var zero = true;
      for (var j = 0; j < w; j++) if (b[i + j] !== 0) { zero = false; break; }
      if (zero) return i;
    }
    return b.length;
  }
  function readText(b, from, to, enc) {
    var start = from;
    if (enc === 1 && to - from >= 2) {
      if (b[from] === 0xff && b[from + 1] === 0xfe) { start = from + 2; }
      else if (b[from] === 0xfe && b[from + 1] === 0xff) { return readBE(b, start, to); }
    }
    try { return decoder(enc).decode(b.subarray(start, to)).replace(/\u0000+$/, ""); }
    catch (e) { return ""; }
  }
  function readBE(b, from, to) {
    try { return new TextDecoder("utf-16be").decode(b.subarray(from, to)).replace(/\u0000+$/, ""); }
    catch (e) { return ""; }
  }

  function syncSafe(b, i) {
    return ((b[i] & 0x7f) << 21) | ((b[i + 1] & 0x7f) << 14) |
      ((b[i + 2] & 0x7f) << 7) | (b[i + 3] & 0x7f);
  }

  /* Pull USLT / SYLT out of an ID3v2 tag. Returns null when the tag has no
     lyrics rather than throwing - a malformed tag must not break playback. */
  function readID3(buf) {
    var b = new Uint8Array(buf);
    if (b.length < 10 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return null;
    var major = b[3];
    var size = syncSafe(b, 6);
    var pos = 10, end = Math.min(b.length, 10 + size);
    var out = null;
    try {
      while (pos + 10 <= end) {
        var id = String.fromCharCode(b[pos], b[pos + 1], b[pos + 2], b[pos + 3]);
        if (!/^[A-Z0-9]{4}$/.test(id)) break;
        var len = (major === 2 || major === 3)
          ? ((b[pos + 4] << 24) | (b[pos + 5] << 16) | (b[pos + 6] << 8) | b[pos + 7])
          : syncSafe(b, pos + 4);
        var dataStart = pos + 10;
        var dataEnd = Math.min(end, dataStart + len);
        if (len <= 0 || dataEnd <= dataStart) break;
        var frame = b.subarray(dataStart, dataEnd);
        if (id === "USLT" || id === "USL") {
          var enc = frame[0] || 0;
          var dEnd = findTerm(frame, 4, enc);
          var text = readText(frame, dEnd + termWidth(enc), frame.length, enc).trim();
          var lrc = parseLRC(text);
          if (lrc.length && (!out || out.length < lrc.length)) out = lrc;
        } else if (id === "SYLT" || id === "SLT") {
          var senc = frame[0] || 0;
          var fmt = frame[4] || 1;
          var p = findTerm(frame, 6, senc) + termWidth(senc);
          var rows = [];
          while (p + 4 <= frame.length) {
            var tEnd = findTerm(frame, p, senc);
            var words = readText(frame, p, tEnd, senc);
            p = tEnd + termWidth(senc);
            if (p + 4 > frame.length) break;
            var ts = ((frame[p] << 24) | (frame[p + 1] << 16) |
              (frame[p + 2] << 8) | frame[p + 3]) >>> 0;
            p += 4;
            if (words.trim()) rows.push({ time: fmt === 2 ? ts : ts / 1000, text: words.trim() });
          }
          if (rows.length && (!out || out.length < rows.length)) {
            rows.sort(function (a, c) { return a.time - c.time; });
            out = rows;
          }
        }
        pos = dataEnd;
      }
    } catch (e) { /* a broken frame just means no lyrics from this file */ }
    return out;
  }

  /* Plain LRC text embedded in the file without an ID3 frame. */
  function parseLRC(text) {
    var rows = [], re = /\[(\d{1,3}):(\d{2})(?:[.:](\d{1,3}))?\]/g, m, seen = [];
    while ((m = re.exec(text))) {
      var sec = Number(m[1]) * 60 + Number(m[2]) + (Number(m[3] || 0) / (String(m[3] || "").length === 3 ? 1000 : 100));
      var from = re.lastIndex;
      var next = text.indexOf("[", from);
      var words = text.slice(from, next < 0 ? text.length : next).trim();
      if (words) rows.push({ time: sec, text: words });
      seen.push(m.index);
    }
    if (!rows.length) return rows;
    rows.sort(function (a, c) { return a.time - c.time; });
    return rows;
  }

  function rawLRC(buf) {
    try {
      var text = new TextDecoder("iso-8859-1").decode(new Uint8Array(buf, 0, Math.min(buf.byteLength, 262144)));
      return parseLRC(text);
    } catch (e) { return []; }
  }

  function trackURL(idx) {
    try {
      var t = trackList[idx] || {};
      return String(t.url || t.mp3 || "");
    } catch (e) { return ""; }
  }

  function load(idx) {
    var url = trackURL(idx);
    if (!url) return Promise.resolve([]);
    if (cache[url]) return cache[url];
    cache[url] = fetch(url, {
      credentials: "omit",
      headers: /^https?:/i.test(url) ? { Range: "bytes=0-262143" } : {},
    }).then(function (r) {
      if (!r.ok && r.status !== 206) throw new Error("http_" + r.status);
      return r.arrayBuffer();
    }).then(function (buf) {
      var found = readID3(buf);
      if (found && found.length) return found;
      return rawLRC(buf);
    }).catch(function () { return []; });
    return cache[url];
  }

  function markup() {
    return '<div class="thw-lyrics-head"><span><i class="fas fa-quote-left" aria-hidden="true"></i> Synced lyrics</span>' +
      '<span class="thw-lyrics-src" data-lyr-src></span></div>' +
      '<div class="thw-lyrics-list" data-lyr-list></div>';
  }

  function mount(host) {
    if (!host || hosts.indexOf(host) !== -1) return;
    hosts.push(host);
    host.classList.add("thw-lyrics");
    host.innerHTML = markup();
    paint();
  }

  function unmount(host) {
    var i = hosts.indexOf(host);
    if (i !== -1) hosts.splice(i, 1);
  }

  function paint() {
    var line = activeLine();
    for (var i = 0; i < hosts.length; i++) {
      var host = hosts[i];
      var list = host.querySelector("[data-lyr-list]");
      var src = host.querySelector("[data-lyr-src]");
      if (!list) continue;
      var sig = host.dataset.lyrSig || "";
      var nowSig = currentKey + "|" + status + "|" + lines.length;
      if (sig !== nowSig) {
        host.dataset.lyrSig = nowSig;
        if (status === "loading") {
          list.innerHTML = '<p class="thw-lyrics-note">Reading lyrics from this audio file…</p>';
        } else if (!lines.length) {
          list.innerHTML = '<p class="thw-lyrics-note">No synced lyrics are embedded in this track.</p>';
        } else {
          list.innerHTML = lines.map(function (l, n) {
            return '<p class="thw-lyrics-line" data-line="' + n + '">' + esc(l.text) + '</p>';
          }).join("");
        }
        if (src) src.textContent = status === "ready" && lines.length ? "from this file" : "";
        host.dataset.lyrPainted = "-1";
      }
      if (host.dataset.lyrPainted === String(line)) continue;
      host.dataset.lyrPainted = String(line);
      var nodes = list.querySelectorAll(".thw-lyrics-line");
      for (var n = 0; n < nodes.length; n++) nodes[n].classList.toggle("is-current", n === line);
      if (line >= 0 && nodes[line] && list.scrollTop !== undefined && host.dataset.lyrAutoScroll !== "off") {
        try {
          var node = nodes[line];
          list.scrollTop = node.offsetTop - list.clientHeight / 2 + node.offsetHeight / 2;
        } catch (e) {}
      }
    }
  }

  function activeLine() {
    if (!lines.length) return -1;
    var t = 0;
    try { t = document.querySelector("audio") ? document.querySelector("audio").currentTime : 0; } catch (e) {}
    for (var i = lines.length - 1; i >= 0; i--) if (t >= lines[i].time - 0.15) return i;
    return -1;
  }

  function update() {
    /* Paint straight away: timeupdate fires only a few times a second, so a
       rAF hop buys nothing and stops working in background tabs. */
    var line = activeLine();
    if (line === lastLine) return;
    lastLine = line;
    paint();
  }

  function refresh() {
    var idx = -1;
    try { idx = typeof currentTrackIndex !== "undefined" ? currentTrackIndex : -1; } catch (e) {}
    var url = trackURL(idx);
    var key = url || ("idx:" + idx);
    if (key === currentKey) return;
    currentKey = key;
    lines = [];
    lastLine = -1;
    status = "loading";
    paint();
    load(idx).then(function (found) {
      if (key !== currentKey) return;
      lines = found || [];
      status = "ready";
      paint();
    });
  }

  var audio = null;
  try { audio = document.querySelector("audio"); } catch (e) {}
  if (audio) {
    ["timeupdate", "seeked", "play", "loadedmetadata"].forEach(function (ev) {
      audio.addEventListener(ev, function () { update(); }, { passive: true });
    });
  }
  setInterval(refresh, 1200);
  refresh();

  window.THWLyrics = {
    mount: mount,
    unmount: unmount,
    refresh: refresh,
    parse: readID3,
    getLines: function () { return lines.slice(); },
    debug: function () {
      var a = document.querySelector("audio");
      return { line: activeLine(), time: a ? a.currentTime : -1, lastLine: lastLine, status: status };
    },
  };

  /* The WRLD Player's own card is always in the document; the full-sheet
     players mount their own copies when their Lyrics tab is opened. */
  function autoMount() {
    var card = document.getElementById("player-lyrics-card");
    if (card) mount(card);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoMount);
  else autoMount();
})();

/* Synced lyrics from the real LRC files in WRLD Lyrics. Timestamps are read
   from those files at build time; this module only matches them to the
   playing track, highlights the current line, and can paint several views
   (the modal and the mobile full sheet) at once. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  var data = null, lines = [], activeIdx = -1, lastTitle = "";
  var boxes = [], activeLines = new WeakMap(), userScrollUntil = 0;

  function keyFor(title) {
    return String(title || "").toLowerCase().replace(/\s*\(.*$/, "").replace(/[^a-z0-9]+/g, "");
  }
  /* The active line wears a colour from the playing cover's own gradient —
     never a made-up accent. It is lightened only enough to stay readable. */
  function parseColor(v) {
    var s = String(v || "").trim();
    var hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (hex) {
      var h = hex[1];
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16);
      return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    }
    var rgb = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i.exec(s);
    if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
    var hsl = /hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/i.exec(s);
    if (hsl) {
      var hh = Number(hsl[1]) / 360, ss = Number(hsl[2]) / 100, ll = Number(hsl[3]) / 100;
      var q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
      var p = 2 * ll - q;
      function channel(t) {
        if (t < 0) t += 1; if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      }
      return [Math.round(channel(hh + 1 / 3) * 255), Math.round(channel(hh) * 255), Math.round(channel(hh - 1 / 3) * 255)];
    }
    return null;
  }
  function coverAccent() {
    var raw = "";
    try {
      var t = track();
      var cover = t && (typeof window.wrldCoverFor === "function" ? window.wrldCoverFor(t) : t.cover);
      if (cover && typeof getCoverGradientValue === "function") raw = getCoverGradientValue(cover) || "";
    } catch (e) {}
    if (!raw) {
      try { raw = getComputedStyle(document.documentElement).getPropertyValue("--thw-cover-c1") || ""; } catch (e) {}
    }
    var found = null;
    if (raw) {
      var m = String(raw).match(/#[0-9a-fA-F]{3,8}|hsl\([^)]+\)|rgba?\([^)]+\)/);
      if (m) found = parseColor(m[0]);
    }
    if (!found) found = [255, 179, 71];
    var c = found.map(function (x) { return Math.round(x + (255 - x) * 0.28); });
    return { solid: "rgb(" + c.join(",") + ")", glow: "rgba(" + c.join(",") + ",.45)" };
  }
  function paintAccent() {
    var c = coverAccent();
    boxes.forEach(function (box) {
      box.style.setProperty("--lyric-active", c.solid);
      box.style.setProperty("--lyric-active-glow", c.glow);
    });
  }
  function track() {
    try {
      if (typeof trackList !== "undefined" && trackList && typeof currentTrackIndex === "number") {
        return trackList[currentTrackIndex] || null;
      }
    } catch (e) {}
    return null;
  }
  function emptyBox(box, msg) {
    if (box) box.innerHTML = '<p class="dsk-note">' + msg + "</p>";
  }
  function empty(msg) {
    boxes.forEach(function (box) { emptyBox(box, msg); });
    lines = []; activeIdx = -1;
  }
  /* A gap between two real timestamps is an instrumental interlude. Show
     dots there instead of inventing words or timings. */
  var INTERLUDE_GAP = 6;
  function renderBox(box) {
    if (!box) return;
    box.textContent = "";
    lines.forEach(function (ln, i) {
      if (i > 0 && ln.t - lines[i - 1].t >= INTERLUDE_GAP) {
        var inter = document.createElement("div");
        inter.className = "thw-interlude";
        inter.setAttribute("data-start", String(lines[i - 1].t));
        inter.setAttribute("data-end", String(ln.t));
        inter.setAttribute("aria-hidden", "true");
        inter.innerHTML = "<span></span><span></span><span></span>";
        box.appendChild(inter);
      }
      /* Plain text rows with one delegated click handler on the panel: no
        dozens of focusable buttons, but a real line still seeks when tapped. */
      var row = document.createElement("div");
      row.className = "dsk-lyric-line";
      row.setAttribute("data-line", String(i));
      row.textContent = ln.text;
      box.appendChild(row);
    });
    activeLines.delete(box);
    if (!box._thwSeekBound) {
      box._thwSeekBound = true;
      box.addEventListener("click", function (event) {
        var row = event.target && event.target.closest ? event.target.closest(".dsk-lyric-line") : null;
        if (!row) return;
        var line = lines[Number(row.getAttribute("data-line"))];
        if (!line || typeof line.t !== "number" || !isFinite(line.t)) return;
        var audio = document.querySelector("audio");
        if (!audio || !isFinite(audio.duration)) return;
        try { audio.currentTime = Math.min(line.t, audio.duration - 0.05); } catch (e) {}
      });
    }
  }
  function render() {
    boxes.forEach(renderBox);
    activeIdx = -1;
  }
  function updateLyrics() {
    var t = track();
    if (!t || !data) return;
    var key = keyFor(t.title);
    if (lastTitle === key) return;
    lastTitle = key;
    lines = (data[key] && data[key].lines) || [];
    paintAccent();
    if (!lines.length) empty("No word-synced lyrics found.");
    else render();
  }
  function tick() {
    var a = document.querySelector("audio");
    if (!a || !lines.length) return;
    var at = a.currentTime || 0;
    /* The active line and its karaoke fill come from the small Rust/WASM
       module when it loaded; thw-wasm.js falls back to the same calculation
       in JavaScript, so lyrics work with or without WebAssembly. */
    var stamps = [];
    for (var s = 0; s < lines.length; s++) stamps.push(lines[s].t);
    var state = window.thwLyrics && typeof window.thwLyrics.compute === "function"
      ? window.thwLyrics.compute(stamps, at)
      : null;
    var idx = -1, progress = 0;
    if (state) {
      idx = state.index;
      progress = state.fill;
    } else {
      for (var i = 0; i < lines.length; i++) {
        if (lines[i].t <= at + 0.12) idx = i; else break;
      }
      var start = idx >= 0 ? lines[idx].t : 0;
      var end = idx >= 0 && lines[idx + 1] ? lines[idx + 1].t : start + 4;
      progress = idx < 0 ? 0 : Math.max(0, Math.min(1, (at - start) / Math.max(0.2, end - start)));
    }
    var changed = idx !== activeIdx;
    if (changed) activeIdx = idx;
    var pos = ((1 - progress) * 100).toFixed(1) + "%";
    boxes.forEach(function (box) {
      var dots = box.querySelectorAll(".thw-interlude");
      for (var d = 0; d < dots.length; d++) {
        var from = Number(dots[d].getAttribute("data-start"));
        var to = Number(dots[d].getAttribute("data-end"));
        dots[d].classList.toggle("is-on", at > from + 1 && at < to - 0.5);
      }
      var active = idx >= 0 ? box.querySelector('[data-line="' + idx + '"]') : null;
      if (changed) {
        var old = activeLines.get(box);
        if (old) old.classList.remove("is-active");
        if (active) {
          active.classList.add("is-active");
          /* While someone is scrolling the panel, leave it alone; fighting
             them with auto-centring is what made the list feel sticky. */
          if (active.scrollIntoView && box.offsetParent && Date.now() > userScrollUntil) {
            active.scrollIntoView({ block: box.getAttribute("data-lyrics-center") === "1" ? "center" : "nearest" });
          }
        }
        activeLines.set(box, active || null);
      }
      if (active) active.style.setProperty("--lyric-pos", pos);
    });
  }

  /* A view can register its own lyric list; it is painted from the same real
     LRC data as the modal and follows the same active line. */
  window.thwRegisterLyricsContainer = function (box, center) {
    if (!box || boxes.indexOf(box) !== -1) return;
    if (center) box.setAttribute("data-lyrics-center", "1");
    function holdScroll() { userScrollUntil = Date.now() + 4000; }
    box.addEventListener("wheel", holdScroll, { passive: true });
    box.addEventListener("touchmove", holdScroll, { passive: true });
    box.addEventListener("pointerdown", holdScroll, { passive: true });
    boxes.push(box);
    paintAccent();
    if (lines.length) renderBox(box);
    else emptyBox(box, "No timed LRC file for this track yet.");
    tick();
  };

  /* On desktop the lyrics live in the combined Queue / Lyrics side panel;
     phones keep the full-sheet modal because the side panel is desktop-only. */
  window.thwToggleLyrics = function (force) {
    if (window.innerWidth >= 768 && window.thwOpenSideTab) {
      var pane = document.getElementById("queue-side");
      if (force === false) {
        if (pane && pane.classList.contains("is-open") && typeof window.toggleQueuePanel === "function") window.toggleQueuePanel();
        return;
      }
      window.thwOpenSideTab("lyrics");
      return;
    }
    var modal = el("lyrics-modal");
    if (!modal) return;
    var open = typeof force === "boolean" ? force : !modal.classList.contains("open");
    modal.classList.toggle("open", open);
    if (open) tick();
  };
  window.addEventListener("thw:trackplaying", function () { lastTitle = ""; updateLyrics(); });
  function boot() {
    var modalBox = el("dsk-lyrics");
    if (modalBox) boxes.push(modalBox);
    fetch("/lyrics-data.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) { data = d; updateLyrics(); })
      .catch(function () { empty("Lyrics are unavailable right now."); });
    var close = el("lyrics-modal-close");
    if (close) close.addEventListener("click", function () { window.thwToggleLyrics(false); });
    var modal = el("lyrics-modal");
    if (modal) modal.addEventListener("click", function (e) {
      if (e.target === modal) window.thwToggleLyrics(false);
    });
    updateLyrics(); tick();
    setInterval(tick, 400);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

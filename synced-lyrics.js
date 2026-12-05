/* Synced lyrics from the real LRC files in WRLD Lyrics. Timestamps are read
   from those files at build time; this module only matches them to the
   playing track and highlights the line at the audio's current time. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  var data = null, lines = [], activeIdx = -1, lastTitle = "";
  var lastLit = -1, lastActiveLine = null;

  function keyFor(title) {
    return String(title || "").toLowerCase().replace(/\s*\(.*$/, "").replace(/[^a-z0-9]+/g, "");
  }
  function track() {
    try {
      if (typeof trackList !== "undefined" && trackList && typeof currentTrackIndex === "number") {
        return trackList[currentTrackIndex] || null;
      }
    } catch (e) {}
    return null;
  }
  function empty(msg) {
    var box = el("dsk-lyrics");
    if (box) box.innerHTML = '<p class="dsk-note">' + msg + "</p>";
    lines = []; activeIdx = -1; lastLit = -1; lastActiveLine = null;
  }
  function render() {
    var box = el("dsk-lyrics");
    if (!box) return;
    box.textContent = "";
    lines.forEach(function (ln, i) {
      var row = document.createElement("button");
      row.type = "button";
      row.className = "dsk-lyric-line";
      row.textContent = ln.text;
      row.addEventListener("click", function () {
        try { var a = document.querySelector("audio"); if (a) a.currentTime = ln.t; } catch (e) {}
      });
      box.appendChild(row);
    });
    activeIdx = -1; lastActiveLine = null;
  }
  function updateLyrics() {
    var t = track();
    if (!t || !data) return;
    var key = keyFor(t.title);
    if (lastTitle === key) return;
    lastTitle = key;
    lines = (data[key] && data[key].lines) || [];
    if (!lines.length) empty("No timed LRC file for this track yet.");
    else render();
  }

  /* A stable decorative waveform from the track title; progress itself is
     always the audio element's real currentTime / duration. */
  function buildWaveform() {
    var host = el("deck-waveform"), t = track();
    if (!host) return;
    var title = t ? String(t.title || "") : "idle";
    if (host.getAttribute("data-title") === title) return;
    host.setAttribute("data-title", title);
    var seed = 2166136261;
    for (var c = 0; c < title.length; c++) { seed ^= title.charCodeAt(c); seed = Math.imul(seed, 16777619); }
    var html = "";
    for (var i = 0; i < 72; i++) {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff;
      html += '<i style="--h:' + (16 + (seed % 84)) + '%"></i>';
    }
    host.innerHTML = html;
  }
  function tick() {
    var a = document.querySelector("audio");
    if (!a) return;
    var host = el("deck-waveform");
    if (host && a.duration && host.children.length) {
      var n = host.children.length;
      var lit = Math.min(n, Math.floor(Math.min(1, (a.currentTime || 0) / a.duration) * n));
      /* Only rewrite the bars when the lit count actually changes. Toggling
        72 classes on every tick forced a style recalc several times a second. */
      if (lit !== lastLit) {
        for (var j = 0; j < n; j++) host.children[j].classList.toggle("on", j < lit);
        lastLit = lit;
      }
    }
    if (!lines.length) return;
    var at = a.currentTime || 0, idx = -1;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].t <= at + 0.12) idx = i; else break;
    }
    if (idx !== activeIdx) {
      activeIdx = idx;
      var box = el("dsk-lyrics");
      if (box) {
        if (lastActiveLine) lastActiveLine.classList.remove("is-active");
        var active = box.children[idx];
        if (active) {
          active.classList.add("is-active");
          /* Auto scroll, but no smooth animation: it made every line change
             animate the whole rail and stuttered playback. */
          if (active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
        }
        lastActiveLine = active || null;
      }
    }
  }

  window.thwShowLyrics = function () {
    var tab = document.querySelector('.dsk-tab[data-tab="lyrics"]');
    if (tab) tab.click();
  };
  window.addEventListener("thw:trackplaying", function () { lastTitle = ""; updateLyrics(); buildWaveform(); });
  function boot() {
    fetch("/lyrics-data.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : {}; })
      .then(function (d) { data = d; updateLyrics(); })
      .catch(function () { empty("Lyrics are unavailable right now."); });
    updateLyrics(); buildWaveform(); tick();
    /* The LRC list is rebuilt only on a real track change (the event below),
       never on a timer. */
    setInterval(tick, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

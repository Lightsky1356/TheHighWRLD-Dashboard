/* Synced lyrics from the real LRC files in WRLD Lyrics. Timestamps are read
   from those files at build time; this module only matches them to the
   playing track and highlights the line at the audio's current time. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  var data = null, lines = [], activeIdx = -1, lastTitle = "";
  var lastActiveLine = null;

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
    lines = []; activeIdx = -1; lastActiveLine = null;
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

  function tick() {
    var a = document.querySelector("audio");
    if (!a) return;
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

  /* The deck bar opens the lyrics panel in the normal layout. */
  window.thwToggleLyrics = function (force) {
    var modal = el("lyrics-modal");
    if (!modal) return;
    var open = typeof force === "boolean" ? force : !modal.classList.contains("open");
    modal.classList.toggle("open", open);
    if (open) tick();
  };
  window.addEventListener("thw:trackplaying", function () { lastTitle = ""; updateLyrics(); });
  function boot() {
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
    /* The LRC list is rebuilt only on a real track change (the event below),
       never on a timer. */
    setInterval(tick, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

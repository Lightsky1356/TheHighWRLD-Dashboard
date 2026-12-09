/* Synced lyrics from the real LRC files in WRLD Lyrics. Timestamps are read
   from those files at build time; this module only matches them to the
   playing track, highlights the current line, and can paint several views
   (the modal and the mobile full sheet) at once. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  var data = null, lines = [], activeIdx = -1, lastTitle = "";
  var boxes = [], activeLines = new WeakMap();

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
  function emptyBox(box, msg) {
    if (box) box.innerHTML = '<p class="dsk-note">' + msg + "</p>";
  }
  function empty(msg) {
    boxes.forEach(function (box) { emptyBox(box, msg); });
    lines = []; activeIdx = -1;
  }
  function renderBox(box) {
    if (!box) return;
    box.textContent = "";
    lines.forEach(function (ln) {
      var row = document.createElement("button");
      row.type = "button";
      row.className = "dsk-lyric-line";
      row.textContent = ln.text;
      row.addEventListener("click", function () {
        try { var a = document.querySelector("audio"); if (a) a.currentTime = ln.t; } catch (e) {}
      });
      box.appendChild(row);
    });
    activeLines.delete(box);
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
    if (!lines.length) empty("No word-synced lyrics found.");
    else render();
  }
  function tick() {
    var a = document.querySelector("audio");
    if (!a || !lines.length) return;
    var at = a.currentTime || 0, idx = -1;
    for (var i = 0; i < lines.length; i++) {
      if (lines[i].t <= at + 0.12) idx = i; else break;
    }
    if (idx === activeIdx) return;
    activeIdx = idx;
    boxes.forEach(function (box) {
      var old = activeLines.get(box);
      if (old) old.classList.remove("is-active");
      var active = box.children[idx];
      if (active) {
        active.classList.add("is-active");
        /* No smooth animation: it made every line change stutter playback. */
        if (active.scrollIntoView && box.offsetParent) {
          active.scrollIntoView({ block: box.getAttribute("data-lyrics-center") === "1" ? "center" : "nearest" });
        }
      }
      activeLines.set(box, active || null);
    });
  }

  /* A view can register its own lyric list; it is painted from the same real
     LRC data as the modal and follows the same active line. */
  window.thwRegisterLyricsContainer = function (box, center) {
    if (!box || boxes.indexOf(box) !== -1) return;
    if (center) box.setAttribute("data-lyrics-center", "1");
    boxes.push(box);
    if (lines.length) renderBox(box);
    else emptyBox(box, "No timed LRC file for this track yet.");
    tick();
  };

  /* The deck bar opens the modal in the normal layout. */
  window.thwToggleLyrics = function (force) {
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
    setInterval(tick, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

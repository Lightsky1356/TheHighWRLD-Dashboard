/* Right-hand now-playing rail for the desktop shell. Every value comes from
   the player already on the page; nothing here invents a track or a stat. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  var LEFT_KEY = "thw_dsk_left_hidden", RIGHT_KEY = "thw_dsk_right_hidden";
  /* Restore before the first paint so the rails do not flash open. */
  try {
    if (localStorage.getItem(LEFT_KEY) === "1") document.documentElement.classList.add("dsk-left-hidden");
    if (localStorage.getItem(RIGHT_KEY) === "1") document.documentElement.classList.add("dsk-rail-hidden");
  } catch (e) {}
  function bindRail(buttonId, cls, key) {
    var btn = el(buttonId);
    if (!btn) return;
    btn.addEventListener("click", function () {
      var hidden = document.documentElement.classList.toggle(cls);
      try { localStorage.setItem(key, hidden ? "1" : "0"); } catch (e) {}
      setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30);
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
  function coverUrl(t) {
    try {
      var raw = (typeof window.wrldCoverFor === "function" ? window.wrldCoverFor(t) : t.cover) || "";
      return raw ? new URL(String(raw), location.href).href : "";
    } catch (e) { return ""; }
  }
  function paint() {
    var t = track(), title = el("dsk-title"), artist = el("dsk-artist"), album = el("dsk-album"), cover = el("dsk-cover");
    if (!t) {
      if (title) title.textContent = "Nothing playing";
      if (artist) artist.textContent = "Pick up where you left off, or let the radio choose.";
      if (album) album.textContent = "";
      if (cover) cover.src = "./Juice-WRLD.png";
      var st = el("dsk-side-title"), sa = el("dsk-side-artist"), sc = el("dsk-side-cover");
      if (st) st.textContent = "Nothing playing";
      if (sa) sa.textContent = "Open the player to choose a track.";
      if (sc) sc.src = "./Juice-WRLD.png";
      return;
    }
    if (title) title.textContent = t.title || "Untitled";
    if (artist) artist.textContent = t.artist || "Juice WRLD";
    if (album) {
      var tag = "";
      try { tag = typeof getTrackAlbum === "function" ? getTrackAlbum(t) : (t.album || ""); } catch (e) {}
      album.textContent = tag || "";
    }
    if (cover) {
      var u = coverUrl(t);
      if (u && cover.getAttribute("src") !== u) cover.src = u;
    }
    /* Sidebar's live card mirrors the same real track. */
    var st = el("dsk-side-title"), sa = el("dsk-side-artist"), sc = el("dsk-side-cover");
    if (st) st.textContent = t.title || "Untitled";
    if (sa) sa.textContent = t.artist || "Juice WRLD";
    if (sc && cover) sc.src = cover.src;
  }
  function paintPlay() {
    var a = document.querySelector("audio"), btn = el("dsk-play");
    if (!btn) return;
    var playing = !!(a && !a.paused);
    btn.innerHTML = '<i class="fas fa-' + (playing ? "pause" : "play") + '"></i>';
    btn.setAttribute("aria-label", playing ? "Pause" : "Play");
  }
  function boot() {
    var count = el("dsk-track-count");
    if (count) {
      try { count.textContent = (typeof trackList !== "undefined" && trackList) ? trackList.length : 0; } catch (e) {}
    }
    var tracks = el("dsk-side-tracks"), eras = el("dsk-side-eras");
    if (tracks) {
      try { tracks.textContent = (typeof trackList !== "undefined" && trackList) ? trackList.length : 0; } catch (e) {}
    }
    if (eras) {
      var found = {};
      try {
        var re = /\((999|GB&GR|WOD|DRFL|JW3|POST|OUT|AF|ND|BDM|HIH|SoundCloud)\)/i;
        (trackList || []).forEach(function (x) {
          var m = re.exec(String((x && x.tag) || ""));
          if (m) found[m[1].toUpperCase()] = 1;
        });
      } catch (e) {}
      eras.textContent = Object.keys(found).length;
    }
    paint(); paintPlay();
    var a = document.querySelector("audio");
    if (a) {
      a.addEventListener("play", paintPlay);
      a.addEventListener("pause", paintPlay);
      a.addEventListener("loadedmetadata", paint);
    }
    window.addEventListener("thw:trackplaying", paint);
    var btn = el("dsk-play");
    if (btn) btn.addEventListener("click", function () {
      var audio = document.querySelector("audio");
      try {
        if (audio && !audio.paused && typeof shadowPause === "function") shadowPause();
        else if (typeof playAudio === "function") playAudio();
        else if (audio) audio.play().catch(function () {});
      } catch (e) {}
      paintPlay();
    });
    bindRail("dsk-rail-collapse", "dsk-rail-hidden", RIGHT_KEY);
    bindRail("dsk-right-open", "dsk-rail-hidden", RIGHT_KEY);
    bindRail("dsk-left-collapse", "dsk-left-hidden", LEFT_KEY);
    bindRail("dsk-left-open", "dsk-left-hidden", LEFT_KEY);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

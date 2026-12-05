/* Right-hand now-playing rail for the desktop shell. Every value comes from
   the player already on the page; nothing here invents a track or a stat. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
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
    var hide = el("dsk-rail-collapse");
    if (hide) hide.addEventListener("click", function () {
      document.documentElement.classList.toggle("dsk-rail-hidden");
      setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 30);
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

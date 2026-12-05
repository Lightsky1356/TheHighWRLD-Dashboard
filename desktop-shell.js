/* Right-hand now-playing rail for the desktop shell. Every value comes from
   the player already on the page; nothing here invents a track or a stat. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  var LEFT_KEY = "thw_dsk_left_hidden", RIGHT_KEY = "thw_dsk_right_hidden";
  var queueSig = "\0", infoSig = "\0";
  /* Restore before the first paint so the rails do not flash open. */
  try {
    if (localStorage.getItem(LEFT_KEY) === "1") document.documentElement.classList.add("dsk-left-hidden");
    if (localStorage.getItem(RIGHT_KEY) === "1") document.documentElement.classList.add("dsk-rail-hidden");
  } catch (e) {}
  /* Profile belongs to a signed-in member; guests only see the public links. */
  function syncAuth() {
    var signed = false;
    try { signed = !!(localStorage.getItem("wantedAuthUser") || window.__thwAuthSignedIn === true); } catch (e) {}
    document.documentElement.classList.toggle("dsk-signed-in", signed);
  }
  syncAuth();
  function activeTab() {
    var on = document.querySelector(".dsk-tab.is-active");
    return on ? on.getAttribute("data-tab") : "now";
  }
  function renderQueue() {
    var box = el("dsk-queue");
    if (!box) return;
    var q = [];
    try { q = (typeof trackQueue !== "undefined" && trackQueue) || []; } catch (e) {}
    var sig = q.join(",") + "|" + (typeof currentTrackIndex === "number" ? currentTrackIndex : -1);
    if (sig === queueSig) return;
    queueSig = sig;
    box.textContent = "";
    if (!q.length) {
      box.innerHTML = '<p class="dsk-note">Nothing queued yet. Add tracks from the player.</p>';
      return;
    }
    q.forEach(function (idx, n) {
      var t = null;
      try { t = (typeof trackList !== "undefined" && trackList[idx]) || null; } catch (e) {}
      if (!t) return;
      var row = document.createElement("button");
      row.type = "button"; row.className = "dsk-q-row";
      var img = document.createElement("img"); img.src = coverUrl(t); img.alt = "";
      var span = document.createElement("span"); span.textContent = (n + 1) + ". " + t.title;
      row.appendChild(img); row.appendChild(span);
      row.addEventListener("click", function () { try { selectTrackFromList(idx, true); } catch (e) {} });
      box.appendChild(row);
    });
  }
  function renderInfo() {
    var box = el("dsk-info"), t = track();
    if (!box) return;
    box.textContent = "";
    if (!t) { box.innerHTML = '<p class="dsk-note">Pick a track to see its real credits.</p>'; return; }
    var rows = [["Track", t.title], ["Artist", t.artist || "Juice WRLD"]];
    var tag = "";
    try { tag = typeof getTrackAlbum === "function" ? getTrackAlbum(t) : (t.album || ""); } catch (e) {}
    if (tag) rows.push(["Album / tag", tag]);
    if (t.recorded) rows.push(["Recorded", t.recorded]);
    if (t.producer) rows.push(["Producer", t.producer]);
    if (t.category) rows.push(["Category", t.category]);
    var sig = JSON.stringify(rows);
    if (sig === infoSig) return;
    infoSig = sig;
    rows.forEach(function (r) {
      var row = document.createElement("div"); row.className = "dsk-info-row";
      var a = document.createElement("span"), b = document.createElement("span");
      a.textContent = r[0]; b.textContent = r[1];
      row.appendChild(a); row.appendChild(b); box.appendChild(row);
    });
  }
  function renderTab(name) {
    if (name === "queue") renderQueue();
    else if (name === "info") renderInfo();
  }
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
      renderTab(activeTab());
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
    renderTab(activeTab());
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
    syncAuth();
    document.querySelectorAll(".dsk-tab").forEach(function (tab) {
      tab.addEventListener("click", function () {
        var name = tab.getAttribute("data-tab");
        document.querySelectorAll(".dsk-tab").forEach(function (b) {
          var on = b === tab;
          b.classList.toggle("is-active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        document.querySelectorAll(".dsk-tab-panel").forEach(function (p) {
          p.classList.toggle("is-active", p.getAttribute("data-panel") === name);
        });
        renderTab(name);
      });
    });
    renderTab(activeTab());
    /* Auth and the queue can change without a page switch; a cheap class/list
       refresh keeps the shell honest. */
    setInterval(function () { syncAuth(); renderTab(activeTab()); }, 3000);
    window.addEventListener("storage", syncAuth);
    window.addEventListener("thw:pagechange", syncAuth);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

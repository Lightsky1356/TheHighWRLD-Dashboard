/* Playback extras: waveform seek bar, comment pins and pop-ups on the seek bar,
   and a real crossfade between tracks. Everything uses real audio or real
   comments from the existing /api/song-comments endpoint - no fake data. */
(function () {
  "use strict";
  var S = function () { try { return window.wrldPlayerSettings || { get: function () {}, set: function () {} }; } catch (e) { return { get: function () {}, set: function () {} }; } };
  var get = function (k, d) { var v = S().get(k); return v === undefined ? d : v; };
  var set = function (k, v) { try { S().set(k, v); } catch (e) {} };
  var opts = {
    waveform: get("waveformSeek", false) !== false,
    pins: !!get("commentsOnSeek", false),
    popups: !!get("commentPopups", false),
    crossfade: Number(get("crossfade", 0)) || 0
  };

  var STYLE_ID = "thw-playback-extras-style";
  function css() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement("style");
    st.id = STYLE_ID;
    st.textContent =
      ".pb-extra-row{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-top:1px solid rgba(255,255,255,.06)}" +
      ".pb-extra-row:first-child{border-top:none}" +
      ".pb-extra-title{font-size:12.5px;font-weight:800;color:#fff}" +
      ".pb-extra-sub{font-size:10.5px;color:rgba(255,255,255,.45);margin-top:2px}" +
      ".pb-xf-head{display:flex;align-items:center;justify-content:space-between;font-size:12px;font-weight:800;color:#fff;margin-bottom:8px}" +
      ".pb-xf-val{font-size:11px;color:#fbbf24;font-variant-numeric:tabular-nums}" +
      ".pb-xf-range{width:100%;accent-color:#fbbf24}" +
      "#thw-waveform-canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0;border-radius:999px}" +
      "#thw-seek-pins{position:absolute;inset:-4px 0;pointer-events:none;z-index:3}" +
      "#thw-seek-pins button{position:absolute;top:50%;transform:translate(-50%,-50%);width:16px;height:16px;padding:0;border-radius:50%;border:1.5px solid rgba(255,255,255,.85);background:#e879f9;box-shadow:0 2px 8px rgba(0,0,0,.5);pointer-events:auto;cursor:pointer;overflow:hidden}" +
      "#thw-seek-pins img{width:100%;height:100%;object-fit:cover;display:block}" +
      "#thw-comment-popup{position:fixed;left:50%;bottom:150px;transform:translateX(-50%);z-index:12000;max-width:360px;width:calc(100vw - 32px);padding:12px 14px;border-radius:14px;background:linear-gradient(150deg,rgba(38,26,58,.97),rgba(12,10,24,.97));border:1px solid rgba(232,121,249,.4);box-shadow:0 18px 50px rgba(0,0,0,.6);color:#fff;font-family:inherit;display:none}" +
      "#thw-comment-popup .cp-head{display:flex;align-items:center;gap:8px;font-size:11px;font-weight:800;color:#f5d0fe;margin-bottom:5px}" +
      "#thw-comment-popup .cp-body{font-size:12px;line-height:1.5;color:rgba(255,255,255,.85)}" +
      "#thw-comment-popup .cp-at{font-size:10px;color:rgba(255,255,255,.45);margin-top:6px}";
    (document.head || document.documentElement).appendChild(st);
  }

  function injectSettings() {
    var card = document.querySelector("#playback .set-card");
    if (!card || document.getElementById("thw-playback-extras")) return;
    css();
    var box = document.createElement("div");
    box.id = "thw-playback-extras";
    box.innerHTML =
      '<div class="pb-extra-row"><span style="min-width:0"><span class="pb-extra-title">Waveform seek bar</span><span class="pb-extra-sub">The song\'s waveform to seek on. Off: a plain line.</span></span>' +
        '<span class="switch"><input type="checkbox" id="pbWaveformToggle"><span class="slider"></span></span></div>' +
      '<div class="pb-extra-row"><span style="min-width:0"><span class="pb-extra-title">Comments on the seek bar</span><span class="pb-extra-sub">Commenters\' pictures at the moments they commented on.</span></span>' +
        '<span class="switch"><input type="checkbox" id="pbSeekPinsToggle"><span class="slider"></span></span></div>' +
      '<div class="pb-extra-row"><span style="min-width:0"><span class="pb-extra-title">Comment pop-ups</span><span class="pb-extra-sub">A comment pops up as the song plays past its moment.</span></span>' +
        '<span class="switch"><input type="checkbox" id="pbCommentPopupsToggle"><span class="slider"></span></span></div>' +
      '<div class="pb-extra-row" style="display:block"><div class="pb-xf-head"><span>Crossfade</span><span class="pb-xf-val" id="pbXfVal">Off</span></div>' +
        '<input type="range" class="pb-xf-range" id="pbCrossfadeRange" min="0" max="12" step="1" value="0">' +
        '<div class="pb-extra-sub">Blends each song into the next.</div></div>';
    card.appendChild(box);

    function bindToggle(id, key, fn) {
      var el = document.getElementById(id);
      if (!el) return;
      el.checked = !!opts[key];
      el.addEventListener("change", function () {
        opts[key] = this.checked;
        set(key, this.checked);
        fn(this.checked);
      });
    }
    bindToggle("pbWaveformToggle", "waveform", function (on) { on ? drawWaveform() : clearWaveform(); });
    bindToggle("pbSeekPinsToggle", "pins", function (on) { on ? loadPins() : clearPins(); });
    bindToggle("pbCommentPopupsToggle", "popups", function (on) { if (!on) hidePopup(); else resetPopups(); });
    var range = document.getElementById("pbCrossfadeRange");
    var label = document.getElementById("pbXfVal");
    if (range) {
      range.value = String(opts.crossfade);
      label.textContent = opts.crossfade ? opts.crossfade + "s" : "Off";
      range.addEventListener("input", function () {
        opts.crossfade = Number(this.value) || 0;
        set("crossfade", opts.crossfade);
        label.textContent = opts.crossfade ? opts.crossfade + "s" : "Off";
      });
    }
  }

  /* ---------- waveform ---------- */
  var audioCtx = null, waveCache = {}, waveToken = 0;
  function clearWaveform() {
    var c = document.getElementById("thw-waveform-canvas");
    if (c) c.remove();
  }
  function canvas() {
    var holder = document.getElementById("progress-container");
    if (!holder) return null;
    var c = document.getElementById("thw-waveform-canvas");
    if (!c) {
      c = document.createElement("canvas");
      c.id = "thw-waveform-canvas";
      holder.insertBefore(c, holder.firstChild);
    }
    return c;
  }
  function paintPeaks(peaks) {
    var c = canvas();
    if (!c) return;
    var w = c.parentElement.clientWidth || 600, h = c.parentElement.clientHeight || 8;
    c.width = Math.max(1, Math.floor(w * (window.devicePixelRatio || 1)));
    c.height = Math.max(1, Math.floor(h * (window.devicePixelRatio || 1)));
    var g = c.getContext("2d");
    if (!g) return;
    g.clearRect(0, 0, c.width, c.height);
    g.fillStyle = "rgba(255,255,255,.28)";
    var n = peaks.length, barW = c.width / n;
    for (var i = 0; i < n; i++) {
      var bh = Math.max(1, peaks[i] * c.height);
      g.fillRect(i * barW, (c.height - bh) / 2, Math.max(1, barW * 0.65), bh);
    }
  }
  function currentUrl() {
    var idx = -1;
    try { idx = typeof currentTrackIndex === "number" ? currentTrackIndex : -1; } catch (e) {}
    var tl = [];
    try { tl = (typeof trackList !== "undefined" && trackList) ? trackList : []; } catch (e) {}
    var t = tl[idx] || {};
    var raw = t.url || t.mp3 || "";
    if (raw && !/^https?:/i.test(raw)) {
      try { raw = new URL(raw, location.href).href; } catch (e) { raw = ""; }
    }
    return raw;
  }
  function drawWaveform() {
    if (!opts.waveform) { clearWaveform(); return; }
    var url = currentUrl();
    if (!url) { clearWaveform(); return; }
    if (waveCache[url]) { paintPeaks(waveCache[url]); return; }
    var token = ++waveToken;
    fetch(url).then(function (r) { return r.ok ? r.arrayBuffer() : null; }).then(function (buf) {
      if (!buf || token !== waveToken || !opts.waveform) return;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      audioCtx = audioCtx || new AC();
      return audioCtx.decodeAudioData(buf.slice(0)).then(function (ab) {
        if (token !== waveToken) return;
        var ch = ab.getChannelData(0), count = 160, step = Math.max(1, Math.floor(ch.length / count));
        var peaks = [];
        for (var i = 0; i < count; i++) {
          var max = 0, end = Math.min(ch.length, (i + 1) * step);
          for (var j = i * step; j < end; j += 8) {
            var v = Math.abs(ch[j]); if (v > max) max = v;
          }
          peaks.push(max);
        }
        var hi = Math.max.apply(null, peaks) || 1;
        peaks = peaks.map(function (v) { return Math.min(1, v / hi); });
        waveCache[url] = peaks;
        paintPeaks(peaks);
      });
    }).catch(function () { clearWaveform(); });
  }

  /* ---------- real comment pins & pop-ups ---------- */
  var comments = [], shownPopups = {}, lastTime = 0, popupTimer = null;
  function clearPins() {
    var p = document.getElementById("thw-seek-pins");
    if (p) p.remove();
  }
  function currentTitle() {
    var idx = -1;
    try { idx = typeof currentTrackIndex === "number" ? currentTrackIndex : -1; } catch (e) {}
    var tl = [];
    try { tl = (typeof trackList !== "undefined" && trackList) ? trackList : []; } catch (e) {}
    return ((tl[idx] || {}).title) || "";
  }
  function drawPins() {
    clearPins();
    if (!opts.pins || !comments.length) return;
    var holder = document.getElementById("progress-container");
    var au = document.querySelector("audio");
    if (!holder || !au || !isFinite(au.duration) || au.duration <= 0) return;
    var layer = document.createElement("div");
    layer.id = "thw-seek-pins";
    comments.forEach(function (c) {
      var sec = Number(c.atSeconds) || 0;
      if (sec <= 0 || sec > au.duration) return;
      var b = document.createElement("button");
      b.type = "button";
      b.style.left = (sec / au.duration * 100) + "%";
      b.title = (c.authorName || "Member") + " at " + Math.floor(sec / 60) + ":" + String(Math.floor(sec % 60)).padStart(2, "0") + " — " + (c.body || "");
      if (c.authorAvatar) {
        var im = document.createElement("img");
        im.src = c.authorAvatar; im.alt = ""; im.loading = "lazy";
        b.appendChild(im);
      } else {
        b.innerHTML = '<i class="fas fa-user" style="font-size:8px"></i>';
      }
      b.addEventListener("click", function (ev) {
        ev.stopPropagation();
        try { au.currentTime = sec; } catch (e) {}
      });
      layer.appendChild(b);
    });
    holder.appendChild(layer);
  }
  function loadPins() {
    if (!opts.pins && !opts.popups) return;
    var title = currentTitle();
    if (!title) return;
    fetch("/api/song-comments?track=" + encodeURIComponent(title), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        comments = (d && Array.isArray(d.comments)) ? d.comments : [];
        shownPopups = {};
        drawPins();
      }).catch(function () { comments = []; drawPins(); });
  }
  function hidePopup() {
    var p = document.getElementById("thw-comment-popup");
    if (p) p.style.display = "none";
  }
  function resetPopups() { shownPopups = {}; lastTime = 0; }
  function showPopup(c) {
    var p = document.getElementById("thw-comment-popup");
    if (!p) {
      p = document.createElement("div");
      p.id = "thw-comment-popup";
      p.setAttribute("role", "status");
      document.body.appendChild(p);
    }
    p.innerHTML = '<div class="cp-head"><i class="fas fa-comment-dots"></i><span>' + esc(c.authorName || "Member") + "</span></div>" +
      '<div class="cp-body">' + esc(c.body || "") + "</div>" +
      '<div class="cp-at">' + Math.floor((Number(c.atSeconds) || 0) / 60) + ":" + String(Math.floor((Number(c.atSeconds) || 0) % 60)).padStart(2, "0") + " in the song</div>";
    p.style.display = "block";
    if (popupTimer) clearTimeout(popupTimer);
    popupTimer = setTimeout(hidePopup, 5500);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function onTime() {
    var au = document.querySelector("audio");
    if (!au) return;
    var t = au.currentTime || 0;
    if (opts.popups && t > lastTime + 0.5) {
      comments.forEach(function (c, i) {
        var sec = Number(c.atSeconds) || 0;
        if (sec > lastTime && sec <= t && !shownPopups[i]) {
          shownPopups[i] = true;
          showPopup(c);
        }
      });
    }
    lastTime = t;
  }

  /* ---------- crossfade (fade out into the next track, fade back in) ---------- */
  var fading = false, restoreVol = 1;
  function onCrossfadeTick() {
    if (opts.crossfade <= 0) {
      if (fading) { fading = false; restoreVolume(); }
      return;
    }
    var au = document.querySelector("audio");
    if (!au || !isFinite(au.duration) || au.duration <= 0 || au.paused) return;
    if (!fading && (au.duration - au.currentTime) <= opts.crossfade + 0.15) {
      fading = true;
      restoreVol = au.volume;
    }
    if (fading) {
      var remain = Math.max(0, au.duration - au.currentTime);
      au.volume = Math.max(0, Math.min(restoreVol, restoreVol * (remain / opts.crossfade)));
    }
  }
  function restoreVolume() {
    var au = document.querySelector("audio");
    if (au) {
      var target = restoreVol || 1;
      au.volume = Math.max(0, Math.min(1, target));
      var step = 0.08;
      var ramp = setInterval(function () {
        if (!au || au.paused || au.volume >= target) { clearInterval(ramp); if (au) au.volume = target; return; }
        au.volume = Math.min(target, au.volume + step);
      }, 60);
    }
  }

  function init() {
    injectSettings();
    var au = document.querySelector("audio");
    if (au) {
      au.addEventListener("loadedmetadata", function () {
        lastTime = 0; fading = false;
        if (opts.waveform) drawWaveform();
        if (opts.pins || opts.popups) loadPins();
      });
      au.addEventListener("timeupdate", function () {
        onTime();
        onCrossfadeTick();
      });
      au.addEventListener("play", function () {
        if (opts.waveform && !document.getElementById("thw-waveform-canvas")) drawWaveform();
      });
      au.addEventListener("ended", function () {
        if (fading) { fading = false; restoreVolume(); }
      });
    }
    window.addEventListener("resize", function () {
      if (opts.waveform) {
        var c = document.getElementById("thw-waveform-canvas");
        if (c && c.parentElement) paintPeaks(waveCache[currentUrl()] || []);
      }
    });
    if (opts.waveform) drawWaveform();
    if (opts.pins || opts.popups) loadPins();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();

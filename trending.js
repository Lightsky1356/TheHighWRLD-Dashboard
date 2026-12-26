/* Batch 27 - this square is drawn at 152 pixels, so it takes the 320px thumbnail instead of the full-size cover. */
function _smallCoverTrending(src) {
  var t = (typeof window !== "undefined" && window._coverThumb) ? window._coverThumb(src, "320") : null;
  return t || src;
}
/* Trending in the WRLD + Surprise shuffle.
 * Fetches /api/trending (D1 listens aggregate) and docks a cover-art strip
 * under the WRLD Player playlist (#playlist-panel). Clicking a card plays
 * that vault track; the dice button calls the global spinTrack(). */
(function () {
  "use strict";
  if (window.__trendingMounted) return;
  window.__trendingMounted = true;

  var LIMIT = 12;
  var FALLBACK_COVER = "Juice-WRLD.png";

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  /* tracks.js declares `const trackList` (lexical global, NOT window.trackList),
     so resolve it without the window. prefix. */
  function getTL() {
    try { if (typeof trackList !== "undefined" && trackList && trackList.length) return trackList; } catch (e) {}
    try { if (window.trackList && window.trackList.length) return window.trackList; } catch (e2) {}
    return [];
  }

  function findTrack(title) {
    var tl = getTL();
    var low = String(title || "").trim().toLowerCase();
    if (!tl.length || !low) return { idx: -1, cover: "" };
    var i, t;
    for (i = 0; i < tl.length; i++) {
      t = tl[i] || {};
      if (String(t.title || "").trim().toLowerCase() === low) return { idx: i, cover: t.cover || "" };
    }
    for (i = 0; i < tl.length; i++) {
      t = tl[i] || {};
      var tag = String(t.tag || "").toLowerCase();
      if (tag && (tag.indexOf(low) >= 0 || low.indexOf(String(t.title || "").trim().toLowerCase()) >= 0)) {
        return { idx: i, cover: t.cover || "" };
      }
    }
    return { idx: -1, cover: "" };
  }

  function playTitle(title) {
    var hit = findTrack(title);
    if (hit.idx < 0) return false;
    try {
      if (window.selectTrackFromList) window.selectTrackFromList(hit.idx);
      if (window.switchAppPage) window.switchAppPage("player");
      return true;
    } catch (e) { return false; }
  }

  function injectCSS() {
    if (document.getElementById("trending-style")) return;
    var st = document.createElement("style");
    st.id = "trending-style";
    st.textContent =
      ".trending-sec{max-width:76rem;margin:16px auto 6px;width:100%;padding:0 1rem}" +
      ".trending-shell{position:relative;overflow:hidden;border-radius:24px;padding:22px;background:linear-gradient(155deg,rgba(30,21,46,.86),rgba(9,8,18,.94));border:1px solid rgba(255,255,255,.09);box-shadow:0 24px 70px rgba(0,0,0,.5),inset 0 1px 0 rgba(255,255,255,.07);backdrop-filter:blur(18px) saturate(1.2);-webkit-backdrop-filter:blur(18px) saturate(1.2)}" +
      ".trending-shell::before{content:'';position:absolute;inset:0;pointer-events:none;background:radial-gradient(560px 320px at 6% -22%,rgba(251,191,36,.13),transparent 70%),radial-gradient(460px 280px at 96% -8%,rgba(168,85,247,.12),transparent 70%)}" +
      ".trending-shell>*{position:relative;z-index:1}" +
      ".trending-head{display:flex;align-items:flex-start;gap:18px;flex-wrap:wrap;margin-bottom:16px}" +
      ".trending-hero-txt{flex:1 1 280px;min-width:0}" +
      ".trending-kicker{display:inline-flex;align-items:center;gap:6px;font-size:9.5px;font-weight:800;letter-spacing:.18em;text-transform:uppercase;color:#fbbf24;background:rgba(251,191,36,.1);border:1px solid rgba(251,191,36,.25);border-radius:9999px;padding:4px 10px}" +
      ".trending-title{display:block;font-size:23px;font-weight:900;letter-spacing:-.025em;color:#fff;margin:11px 0 5px;background:linear-gradient(90deg,#fff 10%,#fcd34d 55%,#fb923c 95%);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}" +
      ".trending-title i{font-size:16px;margin-right:6px;-webkit-text-fill-color:#fbbf24;color:#fbbf24}" +
      ".trending-sub{font-size:11.5px;color:rgba(255,255,255,.5);line-height:1.6;max-width:430px}" +
      ".trending-tools{display:flex;flex-direction:column;align-items:flex-end;gap:9px;flex-wrap:wrap}" +
      ".trending-ranges{display:inline-flex;gap:3px;padding:3px;border-radius:9999px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.09)}" +
      ".trending-range-btn{border:none;background:transparent;color:rgba(255,255,255,.5);border-radius:9999px;padding:5px 11px;font-size:10.5px;font-weight:700;cursor:pointer;font-family:inherit;transition:color .15s,background .15s}" +
      ".trending-range-btn:hover{color:#fff}" +
      ".trending-range-btn.on{background:linear-gradient(135deg,rgba(251,191,36,.28),rgba(245,158,11,.1));color:#fcd34d;box-shadow:inset 0 1px 0 rgba(255,255,255,.12)}" +
      ".trending-actions{display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end}" +
      ".trending-bulk,.trending-shuffle{display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:rgba(255,255,255,.75);border-radius:9999px;padding:7px 13px;font-size:10.5px;font-weight:700;cursor:pointer;font-family:inherit;transition:background .15s,color .15s,border-color .15s}" +
      ".trending-bulk:hover{border-color:rgba(251,191,36,.45);color:#fff;background:rgba(251,191,36,.12)}" +
      ".trending-shuffle{border-color:rgba(251,191,36,.35);background:rgba(251,191,36,.1);color:#fbbf24}" +
      ".trending-shuffle:hover{background:rgba(251,191,36,.22);color:#fff}" +
      ".trending-stats{display:flex;gap:18px;flex-wrap:wrap;margin-bottom:14px;padding:10px 14px;border-radius:14px;background:rgba(255,255,255,.035);border:1px solid rgba(255,255,255,.06)}" +
      ".trending-stat{display:flex;flex-direction:column;gap:2px}" +
      ".trending-stat b{font-size:15px;font-weight:900;color:#fff;font-variant-numeric:tabular-nums}" +
      ".trending-stat span{font-size:9px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:rgba(255,255,255,.4)}" +
      ".trending-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(158px,1fr));gap:13px}" +
      ".trending-card{position:relative;min-width:0;text-align:left;border:1px solid rgba(255,255,255,.08);background:linear-gradient(180deg,rgba(255,255,255,.07),rgba(255,255,255,.02));border-radius:16px;padding:0;cursor:pointer;color:#fff;overflow:hidden;transition:transform .18s ease,border-color .18s ease,box-shadow .18s ease}" +
      ".trending-card:hover{transform:translateY(-4px);border-color:rgba(251,191,36,.5);box-shadow:0 14px 34px rgba(0,0,0,.5),0 0 0 1px rgba(251,191,36,.12) inset}" +
      ".trending-cover{position:relative;display:block;width:100%;aspect-ratio:1/1;background:#1c1530;overflow:hidden}" +
      ".trending-cover img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .35s ease}" +
      ".trending-card:hover .trending-cover img{transform:scale(1.06)}" +
      ".trending-play-ov{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,rgba(0,0,0,.05),rgba(0,0,0,.55));opacity:0;transition:opacity .18s ease}" +
      ".trending-card:hover .trending-play-ov,.trending-card:focus-within .trending-play-ov{opacity:1}" +
      ".trending-play-ov span{width:46px;height:46px;border-radius:50%;background:rgba(251,191,36,.95);color:#1a1005;display:flex;align-items:center;justify-content:center;font-size:16px;box-shadow:0 8px 24px rgba(0,0,0,.45)}" +
      ".trending-rank{position:absolute;top:9px;left:9px;min-width:26px;height:26px;padding:0 6px;border-radius:9px;background:rgba(0,0,0,.7);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);color:#fcd34d;font-size:11px;font-weight:900;display:flex;align-items:center;justify-content:center;font-family:monospace;border:1px solid rgba(251,191,36,.25)}" +
      ".trending-rank.r1{background:linear-gradient(135deg,#fcd34d,#b45309);color:#1a1005;border-color:rgba(255,255,255,.3)}" +
      ".trending-meta{display:block;padding:10px 11px 12px}" +
      ".trending-name{display:block;font-size:12.5px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#fff}" +
      ".trending-plays{display:flex;align-items:center;gap:5px;font-size:10px;color:rgba(255,255,255,.55);font-family:monospace;margin-top:5px}" +
      ".trending-plays i{color:#fbbf24}" +
      ".trending-acts{display:flex;gap:5px;margin-top:9px;opacity:0;transition:opacity .18s ease}" +
      ".trending-card:hover .trending-acts,.trending-card:focus-within .trending-acts{opacity:1}" +
      ".trending-act{width:25px;height:25px;display:inline-flex;align-items:center;justify-content:center;border-radius:8px;border:1px solid rgba(255,255,255,.1);background:rgba(255,255,255,.06);color:rgba(255,255,255,.65);font-size:11px;cursor:pointer}" +
      ".trending-act:hover{background:rgba(251,191,36,.18);border-color:rgba(251,191,36,.4);color:#fcd34d}" +
      ".trending-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.07)}" +
      ".trending-range{font-size:10.5px;color:rgba(255,255,255,.45);font-family:monospace}" +
      ".trending-more{border:1px solid rgba(251,191,36,.3);background:rgba(251,191,36,.08);color:#fbbf24;border-radius:9999px;padding:6px 14px;font-size:10.5px;font-weight:800;cursor:pointer;font-family:inherit}" +
      ".trending-more:hover{background:rgba(251,191,36,.18);color:#fff}" +
      ".trending-nav{position:absolute;top:50%;transform:translateY(-50%);z-index:5;width:36px;height:36px;border-radius:50%;border:1px solid rgba(255,255,255,.15);background:rgba(0,0,0,.6);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);color:rgba(255,255,255,.8);cursor:pointer;display:none;align-items:center;justify-content:center;font-size:14px;transition:background .15s,color .15s,opacity .15s;opacity:0}" +
      ".trending-shell:hover .trending-nav{opacity:1}" +
      ".trending-nav:hover{background:rgba(251,191,36,.25);color:#fff;border-color:rgba(251,191,36,.5)}" +
      ".trending-nav-prev{left:8px}" +
      ".trending-nav-next{right:8px}" +
      ".trending-sec.is-compact .trending-nav{display:flex}" +
      "@media(max-width:767px){.trending-nav{display:none!important;opacity:0!important}}" +
      ".trending-empty{grid-column:1/-1;font-size:12px;color:rgba(255,255,255,.5);padding:26px 4px;text-align:center}" +
      ".trending-skel{border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,.06);background:rgba(255,255,255,.02)}" +
      ".trending-skel-cover{width:100%;aspect-ratio:1/1;background:linear-gradient(100deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.1) 50%,rgba(255,255,255,.04) 70%);background-size:200% 100%;animation:trending-shimmer 1.2s infinite}" +
      ".trending-skel-line{height:10px;margin:10px 11px 0;border-radius:5px;background:linear-gradient(100deg,rgba(255,255,255,.04) 30%,rgba(255,255,255,.1) 50%,rgba(255,255,255,.04) 70%);background-size:200% 100%;animation:trending-shimmer 1.2s infinite}" +
      ".trending-skel-line.short{margin:7px 11px 12px;width:55%}" +
      "@media(max-width:640px){.trending-shell{padding:16px;border-radius:18px}.trending-title{font-size:19px}.trending-tools{align-items:flex-start}.trending-actions{justify-content:flex-start}.trending-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}}" +
      ".trending-sec.is-compact .trending-shell{padding:14px 16px}" +
      ".trending-sec.is-compact .trending-head{margin-bottom:10px;gap:10px}" +
      ".trending-sec.is-compact .trending-title{font-size:17px!important;margin:6px 0 0}" +
      ".trending-sec.is-compact .trending-sub,.trending-sec.is-compact .trending-stats{display:none}" +
      ".trending-sec.is-compact .trending-grid{display:flex;overflow-x:auto;gap:10px;padding:2px 2px 8px;scroll-snap-type:x mandatory;scrollbar-width:thin}" +
      ".trending-sec.is-compact .trending-card{flex:0 0 132px;width:132px;scroll-snap-align:start}" +
      ".trending-sec.is-compact .trending-meta{padding:8px 9px 9px}" +
      ".trending-sec.is-compact .trending-name{font-size:11.5px}" +
      ".trending-sec.is-compact .trending-plays{font-size:9px}" +
      ".trending-sec.is-compact .trending-acts{display:none}" +
      ".trending-sec.is-compact .trending-foot{margin-top:8px;padding-top:8px}" +
      "@media(max-width:767px){#trending-compact{display:none!important}.trending-sec .trending-shell{padding:14px 16px;border-radius:18px}.trending-sec .trending-title{font-size:17px!important;margin:6px 0 0}.trending-sec .trending-sub,.trending-sec .trending-stats{display:none}.trending-sec .trending-grid{display:flex;overflow-x:auto;gap:10px;padding:2px 2px 8px;scroll-snap-type:x mandatory;scrollbar-width:thin}.trending-sec .trending-card{flex:0 0 132px;width:132px;scroll-snap-align:start}.trending-sec .trending-meta{padding:8px 9px 9px}.trending-sec .trending-name{font-size:11.5px}.trending-sec .trending-plays{font-size:9px}.trending-sec .trending-acts{display:none}.trending-sec .trending-foot{margin-top:8px;padding-top:8px}}" +
      "@keyframes trending-shimmer{to{background-position:-200% 0}}";
    (document.head || document.documentElement).appendChild(st);
  }

  var currentDays = 7;
  var currentItems = [];
  var expanded = false;
  var compact = true;
  try { var saved = localStorage.getItem("thw-trending-compact"); compact = saved !== "0"; } catch (e) {}
  function statsHTML(items, days, total) {
    var listeners = {};
    (items || []).forEach(function (t) { listeners[t.title] = t.listeners || 0; });
    var peak = (items || []).reduce(function (a, t) { return Math.max(a, t.plays || 0); }, 0);
    return '<div class="trending-stats">' +
      '<span class="trending-stat"><b>' + Number(total || 0).toLocaleString() + '</b><span>Total plays</span></span>' +
      '<span class="trending-stat"><b>' + (items ? items.length : 0) + '</b><span>Tracks ranked</span></span>' +
      '<span class="trending-stat"><b>' + Number(peak).toLocaleString() + '</b><span>Top track plays</span></span>' +
      '</div>';
  }
  function panelHTML(days, total, body, items) {
    var range = [
      [1, "24h"], [7, "7d"], [30, "30d"], [0, "All"]
    ].map(function (r) {
      return '<button type="button" class="trending-range-btn' + (days === r[0] ? " on" : "") + '" data-trending-days="' + r[0] + '">' + r[1] + '</button>';
    }).join("");
    var label = days === 0 ? "all time" : "last " + days + "d";
    return '<div class="trending-shell">' +
      '<div class="trending-head"><div class="trending-hero-txt">' +
        '<span class="trending-kicker"><i class="fas fa-fire"></i> Live from the vault</span>' +
        '<h2 class="trending-title"><i class="fas fa-fire"></i>Trending in the WRLD</h2>' +
        '<p class="trending-sub">The tracks the WRLD is playing most. Every number here comes from real listens &mdash; nothing invented.</p>' +
      '</div><div class="trending-tools">' +
        '<span class="trending-ranges">' + range + '</span>' +
        '<span class="trending-actions">' +
          '<button type="button" class="trending-bulk" id="trending-playall"><i class="fas fa-play"></i> Play all</button>' +
          '<button type="button" class="trending-bulk" id="trending-queueall"><i class="fas fa-list"></i> Queue all</button>' +
          '<button type="button" class="trending-shuffle" id="trending-shuffle"><i class="fas fa-shuffle"></i> Surprise me</button>' +
          '<button type="button" class="trending-bulk" id="trending-shuffle100"><i class="fas fa-dice"></i> Shuffle 100</button>' +
          '<button type="button" class="trending-bulk" id="trending-compact"><i class="fas ' + (compact ? 'fa-expand' : 'fa-compress') + '"></i> ' + (compact ? 'Expand' : 'Compact') + '</button>' +
        '</span>' +
      '</div></div>' +
      statsHTML(items, days, total) +
      body +
      '<div class="trending-foot"><span class="trending-range">' + label + ' &middot; ' + Number(total || 0).toLocaleString() + ' plays</span>' +
        '<button type="button" class="trending-more" id="trending-more">' + (expanded ? "Show top 12" : "Show top 30") + '</button></div>' +
      '<button type="button" class="trending-nav trending-nav-prev" id="trending-nav-prev" aria-label="Scroll trending left"><i class="fas fa-chevron-left"></i></button>' +
      '<button type="button" class="trending-nav trending-nav-next" id="trending-nav-next" aria-label="Scroll trending right"><i class="fas fa-chevron-right"></i></button>' +
      '</div>';
  }

  function skelHTML() {
    var h = '<div class="trending-grid" id="trending-row">';
    for (var i = 0; i < LIMIT; i++) {
      h += '<div class="trending-skel"><div class="trending-skel-cover"></div><div class="trending-skel-line"></div><div class="trending-skel-line short"></div></div>';
    }
    return h + '</div>';
  }

  function cardHTML(t) {
    var hit = findTrack(t.title);
    var cover = hit.cover || FALLBACK_COVER;
    var rk = t.rank === 1 ? "trending-rank r1" : "trending-rank";
    return '<div class="trending-card" data-trending-title="' + esc(t.title) + '" role="button" tabindex="0">' +
      '<span class="trending-cover"><img decoding="async" src="' + esc(_smallCoverTrending(cover)) + '" alt="" loading="lazy" onerror="this.onerror=function(){this.onerror=null;this.src=\'' + FALLBACK_COVER + '\'};this.src=\'' + esc(cover).replace(/'/g, "&#39;") + '\'">' +
      '<span class="trending-play-ov"><span><i class="fas fa-play"></i></span></span>' +
      '<span class="' + rk + '">#' + t.rank + '</span></span>' +
      '<span class="trending-meta"><span class="trending-name">' + esc(t.title) + '</span>' +
      '<span class="trending-plays"><i class="fas fa-headphones"></i> ' + Number(t.plays || 0).toLocaleString() + ' plays &middot; ' + Number(t.listeners || 0).toLocaleString() + ' listeners</span>' +
      '<span class="trending-acts">' +
        '<button type="button" class="trending-act" data-trending-act="songpage" title="Open song page" aria-label="Open song page"><i class="fas fa-arrow-up-right-from-square"></i></button>' +
        '<button type="button" class="trending-act" data-trending-act="fav" title="Favorite" aria-label="Favorite"><i class="fas fa-heart"></i></button>' +
        '<button type="button" class="trending-act" data-trending-act="queue" title="Add to queue" aria-label="Add to queue"><i class="fas fa-plus"></i></button>' +
      '</span></span></div>';
  }

  /* The nav's Trending button: the list is drawn under the WRLD Player's
   * playlist, or in the Lobby when the player is not there, so the button
   * goes to whichever page it is on and brings it into view. */
  window.showTrending = function () {
    try {
      var sec = document.getElementById("trending-sec");
      if (sec) {
        var page = sec.closest ? sec.closest(".app-page") : null;
        if (page && !page.classList.contains("active") && window.switchAppPage) {
          window.switchAppPage(String(page.id || "").replace("page-section-", ""));
        }
        setTimeout(function () { try { sec.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (e) {} }, 140);
        return;
      }
    } catch (e) {}
    if (window.switchAppPage) window.switchAppPage("player");
  };
  function shell() {
    var sec = document.getElementById("trending-sec");
    if (sec) return sec;
    injectCSS();
    sec = document.createElement("section");
    sec.id = "trending-sec";
    sec.className = "trending-sec" + (compact ? " is-compact" : "");
    sec.innerHTML = panelHTML(7, 0, skelHTML(), []);
    /* Docked under the WRLD Player playlist. */
    var plist = document.getElementById("playlist-panel");
    if (plist && plist.parentNode) plist.parentNode.insertBefore(sec, plist.nextSibling);
    else {
      var home = document.getElementById("page-section-home");
      if (home) home.appendChild(sec);
      else document.body.appendChild(sec);
    }
    sec.addEventListener("keydown", function (e) {
      if ((e.key === "Enter" || e.key === " ") && e.target && e.target.classList && e.target.classList.contains("trending-card")) {
        e.preventDefault();
        playTitle(e.target.getAttribute("data-trending-title"));
      }
    });
    sec.addEventListener("click", function (e) {
      var range = e.target.closest ? e.target.closest("[data-trending-days]") : null;
      if (range) { loadRange(Number(range.getAttribute("data-trending-days"))); return; }
      if (e.target.closest && e.target.closest("#trending-playall")) {
        currentItems.forEach(function (t, i) {
          var hit = findTrack(t.title);
          if (hit.idx < 0) return;
          if (i === 0) { if (window.selectTrackFromList) window.selectTrackFromList(hit.idx); }
          else if (window.addToQueue) window.addToQueue(hit.idx);
        });
        try { window.playAudio(); } catch (err) {}
        return;
      }
      if (e.target.closest && e.target.closest("#trending-queueall")) {
        var added = 0;
        currentItems.forEach(function (t) {
          var hit = findTrack(t.title);
          if (hit.idx >= 0 && window.addToQueue) { window.addToQueue(hit.idx); added++; }
        });
        try { window.showToast("Queued " + added + " trending tracks", "success", 2000); } catch (err) {}
        return;
      }
      var act = e.target.closest ? e.target.closest("[data-trending-act]") : null;
      if (act) {
        var host = act.closest("[data-trending-title]");
        var title = host ? host.getAttribute("data-trending-title") : "";
        var hit = findTrack(title), kind = act.getAttribute("data-trending-act");
        if (kind === "songpage" && window.openSongPage) window.openSongPage(title);
        else if (kind === "fav" && hit.idx >= 0 && window.toggleFavorite) window.toggleFavorite(hit.idx);
        else if (kind === "queue" && hit.idx >= 0 && window.addToQueue) window.addToQueue(hit.idx);
        return;
      }
      if (e.target.closest && e.target.closest("#trending-shuffle100")) {
        /* Borrowed from juicewrld.io: a hundred random songs from the archive,
           drawn from the same real catalogue the player uses. */
        var tl = [];
        try { tl = (typeof trackList !== "undefined" && trackList) ? trackList : []; } catch (err) {}
        var idxs = [];
        for (var n = 0; n < tl.length; n++) idxs.push(n);
        for (var s = idxs.length - 1; s > 0; s--) {
          var r = Math.floor(Math.random() * (s + 1));
          var tmp = idxs[s]; idxs[s] = idxs[r]; idxs[r] = tmp;
        }
        var picks = idxs.slice(0, Math.min(100, idxs.length));
        picks.forEach(function (idx, pos) {
          if (pos === 0) { if (window.selectTrackFromList) window.selectTrackFromList(idx); }
          else if (window.addToQueue) window.addToQueue(idx);
        });
        try { window.playAudio(); } catch (err) {}
        try { window.showToast("Shuffled " + picks.length + " tracks from the archive", "success", 2200); } catch (err) {}
        return;
      }
      var compactBtn = e.target.closest ? e.target.closest("#trending-compact") : null;
      if (compactBtn) {
        compact = !compact;
        try { localStorage.setItem("thw-trending-compact", compact ? "1" : "0"); } catch (err) {}
        sec.classList.toggle("is-compact", compact);
        compactBtn.innerHTML = '<i class="fas ' + (compact ? 'fa-expand' : 'fa-compress') + '"></i> ' + (compact ? 'Expand' : 'Compact');
        return;
      }
      var navPrev = e.target.closest ? e.target.closest("#trending-nav-prev") : null;
      if (navPrev) {
        var gridP = sec.querySelector("#trending-row");
        if (gridP) gridP.scrollBy({ left: -280, behavior: "smooth" });
        return;
      }
      var navNext = e.target.closest ? e.target.closest("#trending-nav-next") : null;
      if (navNext) {
        var gridN = sec.querySelector("#trending-row");
        if (gridN) gridN.scrollBy({ left: 280, behavior: "smooth" });
        return;
      }
      var more = e.target.closest ? e.target.closest("#trending-more") : null;
      if (more) { expanded = !expanded; loadRange(currentDays); return; }
      var sh = e.target.closest("#trending-shuffle");
      if (sh) {
        try { if (window.spinTrack) window.spinTrack(); } catch (err) {}
        return;
      }
      var card = e.target.closest("[data-trending-title]");
      if (card) playTitle(card.getAttribute("data-trending-title"));
    });
    return sec;
  }

  function fill(items, days, total) {
    currentItems = items || [];
    currentDays = days || 7;
    var sec = shell();
    var grid = '<div class="trending-grid" id="trending-row">' +
      (currentItems.length ? currentItems.map(cardHTML).join("") : '<p class="trending-empty">No plays logged yet — be the first.</p>') +
      '</div>';
    sec.innerHTML = panelHTML(currentDays, total, grid, currentItems);
  }

  var fetching = false;
  function loadRange(days, silent) {
    if (fetching) return;
    fetching = true;
    var sec = document.getElementById("trending-sec");
    if (!sec) { fetching = false; return; }
    var row = sec.querySelector("#trending-row");
    if (row && !silent) row.innerHTML = '<p class="trending-empty">Loading&hellip;</p>';
    fetch("/api/trending?days=" + days + "&limit=" + (expanded ? 30 : LIMIT), { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var payload = Array.isArray(d) ? { ok: true, trending: d, days: days, total_listens: 0 } : d;
        if (!payload || payload.ok === false) { fill(currentItems, currentDays, 0); return; }
        fill(payload.trending || [], days, payload.total_listens || 0);
      })
      .catch(function () { fill(currentItems, currentDays, 0); })
      .then(function () { fetching = false; });
  }
  /* Keep the chart live: everyone's plays land in D1, and this quietly pulls
     the real counts again so other listeners show up without a refresh. */
  function liveRefresh() {
    var sec = document.getElementById("trending-sec");
    if (!sec || !sec.isConnected || document.visibilityState !== "visible") return;
    loadRange(currentDays, true);
  }
  setInterval(liveRefresh, 15000);
  window.addEventListener("thw:trackplaying", function () { setTimeout(liveRefresh, 1500); });

  function boot() {
    shell();
    /* The trending tracks come with the bootstrap, when it has been
       * fetched - one request carrying several answers rather than one
       * request each. */
    /* The trending tracks come with the bootstrap - one request carrying
       several answers rather than one request each. */
    var take = window.THWBootstrap && window.THWBootstrap.take;
    var ask = function () {
      return fetch("/api/trending?days=7&limit=" + LIMIT, { cache: "no-store" })
        .then(function (r) { return r.json(); })
        .then(function (d) { return d && d.ok ? d : null; });
    };
    (take ? take("trending", ask) : ask()).then(function (d) {
      /* The answer is read the same way whichever it came from.
       *
       * It used to insist on an "ok" and throw the whole section away
       * without it - so a shape that was one field different took the
       * trending strip off the page with nothing to show for it. A bare
       * list is understood, and only an outright failure removes the
       * section. */
      var payload = Array.isArray(d) ? { ok: true, trending: d, days: 7, total_listens: 0 } : d;
      if (!payload || payload.ok === false) {
        var sec = document.getElementById("trending-sec");
        if (sec) sec.remove();
        return;
      }
      fill(payload.trending || [], payload.days || 7, payload.total_listens || 0);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();

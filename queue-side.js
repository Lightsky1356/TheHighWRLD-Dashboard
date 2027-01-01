/* Queue — the desktop side panel
 *
 * The WRLD Deck and the WRLD Player's queue buttons open this: a drawer
 * pinned to the right of the screen, the way juicewrld.io's queue sits
 * against the edge of the page.
 *
 *   Now playing   the track, the era and type line, the bars, the heart
 *   Up next       the count, a Clear button, and the list — grips to drag
 *                 the order around, a cover, the duration, an x to bin it
 *   The footer    how many songs are left, and how long they take
 *
 * The phone keeps its own full-screen queue page; this file does not lay
 * anything out for it. On a phone the buttons fall through to whatever the
 * dropdown used to do.
 *
 * Everything here drives the same globals the rest of the site drives —
 * trackQueue, addToQueue/removeFromQueue/clearQueue, selectTrackFromList,
 * isFavorite/toggleFavorite — so the side panel and the player's own
 * machinery agree on one queue.
 */
(function () {
  "use strict";
  if (window.__queueSideMounted) return;
  window.__queueSideMounted = true;

  var OUTSIDE = "qs-open";
  var el = null;
  var syncIv = null;
  var dragQi = -1;
  var lastDropRow = null;
  /* Multi-select keeps real track indexes, so reordering the queue does not
     change what is selected. */
  var selected = new Set();
  var selectMode = false;
  var signedIn = function () {
    try { return !!localStorage.getItem("wantedAuthUser"); } catch (e) { return false; }
  };

  function notify(text) {
    try { if (typeof showToastSimple === "function") { showToastSimple(text, { type: "info" }); return; } } catch (e) {}
    try { if (typeof toast === "function") toast(text, "info", 2200); } catch (e) {}
  }

  function isDesktop() {
    try { return window.matchMedia("(min-width:768px)").matches; } catch (e) { return true; }
  }
  function qa(root, sel) { return Array.prototype.slice.call(root.querySelectorAll(sel)); }
  function q(root, sel) { return root.querySelector(sel); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function fmt(sec) {
    sec = Math.max(0, Math.round(Number(sec) || 0));
    var h = Math.floor(sec / 3600);
    var m = Math.floor((sec % 3600) / 60);
    var s = sec % 60;
    if (h) return h + ":" + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
    return m + ":" + String(s).padStart(2, "0");
  }
  function audioEl() { try { return document.querySelector("audio"); } catch (e) { return null; } }
  function currentIndex() { try { if (typeof currentTrackIndex === "number") return currentTrackIndex; } catch (e) {} return -1; }
  function currentTrack() {
    var i = currentIndex();
    try { if (i >= 0 && typeof trackList !== "undefined" && trackList[i]) return trackList[i]; } catch (e) {}
    return null;
  }
  function trackAt(qi) { try { return (typeof trackList !== "undefined") ? trackList[qi] || null : null; } catch (e) { return null; } }
  /* The rows carry queue positions, not track indices — resolve a position
     through trackQueue first, or the toast names whatever happens to sit at
     the same index of the flat track list. */
  function queuedTrackAt(pos) {
    try {
      if (typeof trackQueue === "undefined" || !trackQueue) return null;
      if (pos < 0 || pos >= trackQueue.length) return null;
      var idx = trackQueue[pos];
      if (idx == null || idx < 0) return null;
      return trackAt(idx);
    } catch (e) { return null; }
  }
  function queueSlice() { try { if (typeof trackQueue !== "undefined" && trackQueue) return trackQueue.slice(); } catch (e) {} return []; }

  var ERA_RE = /\((GB&GR|WOD|DRFL|JW3|POST|OUT|AF|ND|BDM|SOUNDCLOUD)\)/i;
  var ERA_NAME = {
    "GB&GR": "Goodbye & Good Riddance", "WOD": "WRLD ON DRUGS", "DRFL": "Death Race For Love",
    "JW3": "Legends Never Die", "POST": "Posthumous", "OUT": "Outsiders", "AF": "Afflictions",
    "ND": "Nothing's Different", "BDM": "BINGEDRINKINGMUSIC", "SOUNDCLOUD": "SoundCloud",
  };
  function eraCodeOf(t) {
    try { var m = String((t || {}).tag || "").match(ERA_RE); if (m) return m[1].toUpperCase(); } catch (e) {}
    return (t && t.category === "halloween") ? "POST" : "Other";
  }
  function catLabel(t) {
    var c = String((t || {}).category || "");
    return c === "leaks" ? "Leaked" : c === "sessions" ? "Sessions" : c === "halloween" ? "Halloween" : "";
  }
  function eraLine(t) {
    var bits = [];
    var cat = catLabel(t);
    if (cat) bits.push(cat);
    bits.push(ERA_NAME[eraCodeOf(t)] || "Other");
    return bits.join(" · ");
  }
  function coverThumb(src, tier) {
    try { if (window._coverThumb) { var t = window._coverThumb(src || "Juice-WRLD.png", tier || "64"); if (t) return t; } } catch (e) {}
    return src || "Juice-WRLD.png";
  }
  function coverOf(t) { return t && t.cover ? String(t.cover) : "Juice-WRLD.png"; }

  /* ---- the stylesheet ---- */
  function css() {
    if (document.getElementById("queue-side-style")) return;
    var st = document.createElement("style");
    st.id = "queue-side-style";
    st.textContent =
      "#queue-side{position:fixed;top:0;right:0;bottom:0;z-index:10400;width:min(380px,94vw);display:flex;flex-direction:column;background-image:linear-gradient(157deg, rgba(31,27,49,.97) 0%, rgba(16,14,30,.98) 42%, rgba(24,20,39,.97) 100%);background-color:#151225;border-left:1px solid rgba(255,255,255,.17);box-shadow:-24px 0 70px rgba(0,0,0,.6), inset 0 1px 0 rgba(255,255,255,.13), inset 0 0 60px rgba(120,110,255,.05);color:#fff;font-family:inherit;transform:translateX(103%);opacity:0;transition:transform .3s cubic-bezier(.25,.8,.3,1),opacity .2s ease,width .24s ease}" +
      "#queue-side.is-open{transform:translateX(0);opacity:1}" +

      /* the header */
      ".qs-top{display:flex;align-items:center;justify-content:space-between;padding:18px 18px 14px;border-bottom:1px solid rgba(255,255,255,.07);flex-shrink:0}" +
      ".qs-title{margin:0;font-size:19px;font-weight:800;letter-spacing:-.01em;color:#fff}" +
      ".qs-top-icons{display:flex;align-items:center;gap:4px}" +
      ".qs-icon{background:none;border:none;color:rgba(255,255,255,.55);width:38px;height:38px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:14px;cursor:pointer;transition:color .15s ease,background .15s ease}" +
      ".qs-icon:hover{color:#fff;background:rgba(255,255,255,.07)}" +
      ".qs-icon.on{color:#e879f9}" +
      ".qs-close{background:none;border:1px solid rgba(255,255,255,.13);color:rgba(255,255,255,.8);width:40px;height:40px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:15px;cursor:pointer;margin-left:4px;transition:color .15s ease,background .15s ease}" +
      ".qs-close:hover{color:#fff;background:rgba(255,255,255,.09)}" +

      /* now playing */
      ".qs-np{display:flex;align-items:center;gap:13px;padding:15px 16px;border-bottom:1px solid rgba(255,255,255,.07);flex-shrink:0}" +
      ".qs-np-cover{width:56px;height:56px;border-radius:11px;object-fit:cover;background:#1c1530;flex-shrink:0}" +
      ".qs-np-meta{flex:1;min-width:0}" +
      ".qs-np-title{margin:0;font-size:14.5px;font-weight:800;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".qs-np-sub{margin:3px 0 0;font-size:10.5px;color:rgba(255,255,255,.42);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".qs-np-right{display:flex;align-items:center;gap:10px;flex-shrink:0}" +
      ".qs-eq{display:flex;align-items:flex-end;gap:2.5px;height:18px}" +
      ".qs-eq span{width:3.5px;border-radius:2px;background:#c084fc;height:30%;transform-origin:bottom}" +
      ".qs-eq.on span{animation:qseq 0.9s ease-in-out infinite}" +
      ".qs-eq span:nth-child(2){animation-delay:.18s}" +
      ".qs-eq span:nth-child(3){animation-delay:.38s}" +
      ".qs-eq span:nth-child(4){animation-delay:.29s}" +
      "@keyframes qseq{0%,100%{height:22%}50%{height:100%}}" +
      ".qs-np-dur{font-size:11.5px;color:rgba(255,255,255,.5);font-variant-numeric:tabular-nums}" +
      ".qs-np-fav{background:none;border:none;color:rgba(255,255,255,.6);width:36px;height:44px;min-width:36px;display:flex;align-items:center;justify-content:center;font-size:15px;cursor:pointer}" +
      ".qs-np-fav.on{color:#fb7185}" +
      ".qs-np-fav:hover{color:#fff}" +

      /* up next header */
      ".qs-upnext{display:flex;align-items:center;justify-content:space-between;padding:13px 18px 9px;border-bottom:1px solid rgba(255,255,255,.05);flex-shrink:0}" +
      ".qs-upnext-title{margin:0;font-size:13px;font-weight:800;letter-spacing:.04em;color:rgba(255,255,255,.72);text-transform:uppercase}" +
      ".qs-upnext-count{color:#e879f9;font-variant-numeric:tabular-nums;margin-left:7px}" +
      ".qs-upnext-tools{display:flex;align-items:center;gap:5px}" +
      ".qs-tool{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;border-radius:9px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:rgba(255,255,255,.6);font-size:10px;cursor:pointer;transition:background .15s,color .15s,border-color .15s}" +
      ".qs-tool:hover{background:rgba(232,121,249,.16);color:#f5d0fe;border-color:rgba(232,121,249,.4)}" +
      ".qs-clear{background:none;border:none;color:rgba(255,255,255,.8);font-size:12px;font-weight:700;cursor:pointer;padding:6px 10px;border-radius:8px;transition:color .15s ease}" +
      ".qs-clear:hover{color:#fff}" +
      ".qs-clear:disabled{color:rgba(255,255,255,.25);cursor:default}" +

      /* the list */
      ".qs-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:6px 8px}" +
      ".qs-row{display:flex;align-items:center;gap:8px;padding:7px 6px;border-radius:13px;border:1px solid transparent;cursor:pointer;position:relative;content-visibility:auto;contain-intrinsic-size:auto 60px}" +
      ".qs-row:hover{background:rgba(255,255,255,.05)}" +
      ".qs-row.is-selected{background:linear-gradient(100deg,rgba(232,121,249,.18),rgba(255,255,255,.03));border-color:rgba(232,121,249,.45)}" +
      "#queue-side:not(.is-selecting) .qs-check{display:none}" +
      ".qs-check{width:22px;height:22px;min-width:22px;display:inline-flex;align-items:center;justify-content:center;border-radius:7px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.04);color:transparent;font-size:10px;cursor:pointer;flex-shrink:0;transition:background .15s,border-color .15s,color .15s}" +
      ".qs-select-toggle.on{background:rgba(232,121,249,.2)!important;border-color:rgba(232,121,249,.5)!important;color:#f5d0fe!important}" +
      ".qs-check.is-on{background:#e879f9;border-color:#e879f9;color:#1a0d1f}" +
      ".qs-bulk-trash{color:#fb7185!important;border-color:rgba(251,113,133,.3)!important}" +
      ".qs-bulk-trash:hover{background:rgba(251,113,133,.18)!important;color:#fff!important;border-color:rgba(251,113,133,.55)!important}" +
      ".qs-row.is-dragging{opacity:.35}" +
      ".qs-row.drop-above{border-top-color:#e879f9}" +
      ".qs-row.drop-below{border-bottom-color:#e879f9}" +
      ".qs-grip{background:none;border:none;color:rgba(255,255,255,.3);width:24px;min-width:24px;height:44px;display:flex;align-items:center;justify-content:center;font-size:13px;cursor:grab;border-radius:8px}" +
      ".qs-grip:hover{color:#fff}" +
      ".qs-grip:active{cursor:grabbing}" +
      ".qs-row-cover{width:46px;height:46px;border-radius:9px;object-fit:cover;background:#1c1530;flex-shrink:0}" +
      ".qs-row-meta{flex:1;min-width:0}" +
      ".qs-row-title{margin:0;font-size:13px;font-weight:700;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".qs-row-sub{margin:3px 0 0;font-size:10px;color:rgba(255,255,255,.4);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
      ".qs-row-dur{font-size:11px;color:rgba(255,255,255,.45);font-variant-numeric:tabular-nums;flex-shrink:0;min-width:34px;text-align:right}" +
      ".qs-row-x{background:none;border:none;color:rgba(255,255,255,.32);width:32px;height:44px;min-width:32px;display:flex;align-items:center;justify-content:center;font-size:13px;cursor:pointer;border-radius:8px}" +
      ".qs-row-x:hover{color:#fff;background:rgba(255,255,255,.06)}" +

      /* the footer */
      ".qs-foot{padding:12px 18px max(14px,env(safe-area-inset-bottom));border-top:1px solid rgba(255,255,255,.07);flex-shrink:0;text-align:center}" +
      ".qs-foot-line{font-size:11px;color:rgba(255,255,255,.38);font-variant-numeric:tabular-nums}" +

      /* empty state */
      ".qs-empty{text-align:center;color:rgba(255,255,255,.4);font-size:13px;line-height:1.75;padding:44px 26px}" +
      ".qs-empty i{display:block;font-size:26px;margin-bottom:12px;color:rgba(255,255,255,.22)}" +
      ".qs-empty b{color:#fff}" +

      /* short windows lose the footer */
      "@media (max-height:640px){.qs-foot{display:none}.qs-np-cover{width:48px;height:48px}}" +

      /* icon tabs and track details */
      "#queue-side nav.qs-tabs{display:flex;align-items:center;gap:4px;min-width:0;height:34px;padding:0!important}" +
      ".qs-tab{position:relative;display:grid;place-items:center;flex:none;width:34px;height:34px;padding:0;border:1px solid transparent;border-radius:10px;background:transparent;color:rgba(255,255,255,.54);font:700 12px/1 \"Sora\",system-ui,sans-serif;cursor:pointer;transition:background .15s ease,border-color .15s ease,color .15s ease}" +
      ".qs-tab>i{font-size:13px}" +
      ".qs-tab:hover{background:rgba(255,255,255,.07);color:#fff}" +
      ".qs-tab.is-active{border-color:rgba(196,181,253,.16);background:rgba(167,139,250,.16);color:#e9ddff}" +
      ".qs-tab:focus-visible{outline:2px solid rgba(125,211,252,.8);outline-offset:2px}" +
      ".qs-tab-count{position:absolute;top:-3px;right:-4px;display:grid;place-items:center;min-width:15px;height:15px;padding:0 3px;border:1px solid #191426;border-radius:99px;background:#e879f9;color:#1a1021;font:800 8px/1 \"Sora\",system-ui,sans-serif}" +
      ".qs-tab-count[hidden]{display:none!important}" +
      ".qs-queue-view,.qs-lyrics-view,.qs-now-playing-view{display:flex;flex-direction:column;flex:1;min-height:0}" +
      ".qs-queue-view[hidden],.qs-lyrics-view[hidden],.qs-now-playing-view[hidden]{display:none!important}" +
      ".qs-now-playing-view{gap:15px;overflow-y:auto;overscroll-behavior:contain;padding:14px 20px 20px}" +
      ".qs-detail-cover{display:block;width:min(100%,320px);aspect-ratio:1/1;margin:0 auto 2px;overflow:hidden;border:1px solid rgba(255,255,255,.09);border-radius:14px;background:#1c1530;box-shadow:0 16px 38px rgba(0,0,0,.28)}" +
      ".qs-detail-cover img{display:block;width:100%;height:100%;object-fit:cover}" +
      ".qs-detail-heading{display:flex;align-items:center;gap:10px;min-width:0}" +
      ".qs-detail-copy{flex:1;min-width:0}" +
      ".qs-detail-title{margin:0;overflow:hidden;color:#fff;font-size:19px;font-weight:850;letter-spacing:-.03em;text-overflow:ellipsis;white-space:nowrap}" +
      ".qs-detail-artist{margin:5px 0 0;overflow:hidden;color:rgba(255,255,255,.54);font-size:12px;text-overflow:ellipsis;white-space:nowrap}" +
      ".qs-detail-fav{display:grid;place-items:center;flex:none;width:38px;height:38px;border:1px solid rgba(255,255,255,.12);border-radius:50%;background:rgba(255,255,255,.04);color:rgba(255,255,255,.62);cursor:pointer}" +
      ".qs-detail-fav.on{color:#fb7185}" +
      ".qs-detail-tags{display:flex;flex-wrap:wrap;gap:7px}" +
      ".qs-detail-tags span{padding:5px 9px;border:1px solid rgba(255,255,255,.08);border-radius:99px;background:rgba(255,255,255,.035);color:rgba(255,255,255,.55);font-size:9px;font-weight:700}" +
      ".qs-detail-info{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}" +
      ".qs-detail-info div{min-width:0;padding:10px 11px;border:1px solid rgba(255,255,255,.07);border-radius:11px;background:rgba(255,255,255,.025)}" +
      ".qs-detail-info dt{margin-bottom:5px;color:rgba(255,255,255,.4);font-size:9px;font-weight:700;text-transform:uppercase;letter-spacing:.08em}" +
      ".qs-detail-info dd{margin:0;overflow:hidden;color:rgba(255,255,255,.84);font-size:11px;font-weight:700;text-overflow:ellipsis;white-space:nowrap}" +
      ".qs-detail-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:auto}" +
      ".qs-detail-actions button{min-height:38px;padding:0 10px;border:1px solid rgba(255,255,255,.1);border-radius:10px;background:rgba(255,255,255,.045);color:rgba(255,255,255,.78);font:700 10px/1.2 \"Sora\",system-ui,sans-serif;cursor:pointer}" +
      ".qs-detail-actions button:hover:not(:disabled){border-color:rgba(167,139,250,.32);background:rgba(167,139,250,.1);color:#fff}" +
      ".qs-detail-actions button:disabled{opacity:.42;cursor:default}" +
      ".qs-lyrics-list{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;overflow-anchor:none;padding:10px 12px}" +
      ".qs-comments-view{display:flex;flex-direction:column;flex:1;min-height:0}" +
      ".qs-comments-view[hidden]{display:none!important}" +
      ".qs-comments-view #song-comments-panel{position:static;width:100%;height:100%;border:none;box-shadow:none;animation:none;background:transparent;-webkit-backdrop-filter:none;backdrop-filter:none}" +

      /* phones: this panel is desktop-only */
      "@media (max-width:767px){#queue-side{display:none!important}}";
    (document.head || document.documentElement).appendChild(st);
  }

  /* ---- the panel ---- */
  function build() {
    css();
    var pane = document.getElementById("queue-side");
    if (pane) { el = pane; return pane; }
    pane = document.createElement("aside");
    pane.id = "queue-side";
    pane.setAttribute("role", "dialog");
    pane.setAttribute("aria-modal", "false");
    pane.setAttribute("aria-label", "Music side panel");
    pane.innerHTML =
      '<header class="qs-top">' +
        '<nav class="qs-tabs" role="tablist" aria-label="Side panel">' +
        '<button type="button" class="qs-tab" data-tab="now-playing" role="tab" aria-label="Now playing" title="Now playing" aria-selected="false"><i class="fas fa-compact-disc" aria-hidden="true"></i></button>' +
        '<button type="button" class="qs-tab" data-tab="lyrics" role="tab" aria-label="Lyrics" title="Lyrics" aria-selected="false"><i class="fas fa-microphone-lines" aria-hidden="true"></i></button>' +
        '<button type="button" class="qs-tab is-active" data-tab="queue" role="tab" aria-label="Queue" title="Queue" aria-selected="true"><i class="fas fa-list-ul" aria-hidden="true"></i></button>' +
        '<button type="button" class="qs-tab" data-tab="comments" role="tab" aria-label="Comments" title="Comments" aria-selected="false"><i class="fas fa-comment-dots" aria-hidden="true"></i><span class="qs-tab-count" data-qs="comments-count" hidden></span></button>' +
        '</nav>' +
        '<div class="qs-top-icons">' +
          '<button type="button" class="qs-icon" data-qs="shuffle" title="Shuffle" aria-label="Shuffle" aria-pressed="false"><i class="fas fa-shuffle" aria-hidden="true"></i></button>' +
          '<button type="button" class="qs-icon" data-qs="repeat" title="Repeat" aria-label="Repeat" aria-pressed="false"><i class="fas fa-repeat" aria-hidden="true"></i></button>' +
          '<button type="button" class="qs-close" data-qs="close" aria-label="Close the queue"><i class="fas fa-xmark" aria-hidden="true"></i></button>' +
        '</div>' +
      '</header>' +
      '<div class="qs-queue-view">' +
      '<div class="qs-np">' +
        '<img decoding="async" class="qs-np-cover" data-qs="np-cover" src="Juice-WRLD.png" alt="" onerror="this.onerror=null;this.src=\'Juice-WRLD.png\'">' +
        '<div class="qs-np-meta">' +
          '<p class="qs-np-title" data-qs="np-title">Nothing playing</p>' +
          '<p class="qs-np-sub" data-qs="np-sub"></p>' +
        '</div>' +
        '<div class="qs-np-right">' +
          '<span class="qs-eq" data-qs="np-eq" aria-hidden="true"><span></span><span></span><span></span><span></span></span>' +
          '<span class="qs-np-dur" data-qs="np-duration"></span>' +
          '<button type="button" class="qs-np-fav" data-qs="np-fav" aria-label="Favourite" aria-pressed="false"><i class="far fa-heart" aria-hidden="true"></i></button>' +
        '</div>' +
      '</div>' +
      '<div class="qs-add">' +
        '<i class="fas fa-magnifying-glass" aria-hidden="true"></i>' +
        '<label class="sr-only" for="qs-add-search">Find a song to add to the queue</label>' +
        '<input id="qs-add-search" type="search" autocomplete="off" placeholder="Add a song to the queue">' +
        '<div class="qs-add-results" id="qs-add-results" hidden></div>' +
      '</div>' +
      '<div class="qs-upnext">' +
        '<h3 class="qs-upnext-title">Up next<span class="qs-upnext-count" data-qs="count"></span></h3>' +
        '<span class="qs-upnext-tools">' +
          '<button type="button" class="qs-tool' + (selectMode ? " on" : "") + '" data-qs="qs-select-mode" title="Toggle selection mode" aria-label="Toggle selection mode" aria-pressed="' + (selectMode ? "true" : "false") + '"><i class="fas fa-square-check"></i></button>' +
          '<button type="button" class="qs-tool qs-bulk-playlist" data-qs="qs-add-playlist" title="Add selected tracks to a playlist" aria-label="Add selected tracks to a playlist" hidden><i class="fas fa-list-check"></i></button>' +
          '<button type="button" class="qs-tool qs-bulk-trash" data-qs="qs-bin-selected" title="Remove selected tracks from the queue" aria-label="Remove selected tracks from the queue" hidden><i class="fas fa-trash"></i></button>' +
          '<button type="button" class="qs-tool" data-qs="qs-shuffle-order" title="Shuffle the queue" aria-label="Shuffle the queue"><i class="fas fa-shuffle"></i></button>' +
          '<button type="button" class="qs-clear" data-qs="clear">Clear</button>' +
        '</span>' +
      '</div>' +
      '<div class="qs-list" data-qs="list" role="list"></div>' +
      '<footer class="qs-foot"><p class="qs-foot-line" data-qs="foot"></p></footer>' +
      '</div>' +
      '<section class="qs-now-playing-view" role="tabpanel" aria-label="Now playing" hidden>' +
        '<div class="qs-detail-cover"><img decoding="async" data-qs="detail-cover" src="Juice-WRLD.png" alt="" onerror="this.onerror=null;this.src=\'Juice-WRLD.png\'"></div>' +
        '<div class="qs-detail-heading"><div class="qs-detail-copy"><h2 class="qs-detail-title" data-qs="detail-title">Nothing playing</h2><p class="qs-detail-artist" data-qs="detail-artist">Juice WRLD</p></div>' +
          '<button type="button" class="qs-detail-fav" data-qs="detail-fav" aria-label="Favourite current track" aria-pressed="false" disabled><i class="far fa-heart" aria-hidden="true"></i></button></div>' +
        '<div class="qs-detail-tags"><span data-qs="detail-era">Ready when you are</span><span data-qs="detail-album" hidden></span></div>' +
        '<dl class="qs-detail-info"><div><dt>Duration</dt><dd data-qs="detail-duration">-</dd></div><div><dt>Producer</dt><dd data-qs="detail-producer">-</dd></div></dl>' +
        '<div class="qs-detail-actions"><button type="button" data-qs="detail-info" disabled>Track details</button><button type="button" data-qs="detail-player" disabled>Open player</button></div>' +
      '</section>' +
      '<div class="qs-lyrics-view" hidden><div id="qs-lyrics-list" class="qs-lyrics-list"></div></div>' +
      '<div class="qs-comments-view" hidden></div>';

    (document.body || document.documentElement).appendChild(pane);
    el = pane;
    pane.classList.toggle("is-selecting", selectMode);
    bind(pane);
    bindTabs(pane);
    updateSelectedTools();
    return pane;
  }

  /* ---- rendering ---- */
  var lastSignature = "";
  function signature() {
    var qList = queueSlice();
    var t = currentTrack();
    var dur = "";
    try { var au = audioEl(); dur = au && isFinite(au.duration) ? String(Math.round(au.duration)) : ""; } catch (e) {}
    return currentIndex() + "|" + qList.join(",") + "|" + (t && t.title ? t.title : "") + "|" + dur;
  }

  function render() {
    if (!el) return;
    if (selected.size) {
      var present = new Set(queueSlice());
      Array.from(selected).forEach(function (idx) { if (!present.has(idx)) selected.delete(idx); });
      updateSelectedTools();
    }
    var commentSource = document.getElementById("song-comments-tab-count") ||
      document.getElementById("song-comments-count");
    var commentBadge = q(el, "[data-qs='comments-count']");
    if (commentBadge) {
      var parsedCommentCount = commentSource
        ? parseInt(commentSource.textContent.replace(/[^\d]/g, ""), 10)
        : 0;
      var commentCount = Number.isFinite(parsedCommentCount) ? parsedCommentCount : 0;
      commentBadge.textContent = commentCount > 99 ? "99+" : String(commentCount);
      commentBadge.hidden = commentCount < 1;
    }
    var sig = signature();
    if (sig === lastSignature) return;
    lastSignature = sig;

    var t = currentTrack();
    var cover = coverOf(t);

    /* now playing */
    var npCover = q(el, "[data-qs='np-cover']");
    if (npCover) {
      if (npCover.getAttribute("src") !== cover) npCover.src = cover;
    }
    var npTitle = q(el, "[data-qs='np-title']");
    if (npTitle) npTitle.textContent = t && t.title ? String(t.title) : "Nothing playing";
    var npSub = q(el, "[data-qs='np-sub']");
    var albumTag = "";
    if (npSub) {
      try { if (t && typeof getTrackAlbum === "function") albumTag = String(getTrackAlbum(t) || ""); } catch (e) {}
      npSub.textContent = albumTag || (t ? eraLine(t) : "");
    }
    var detailCover = q(el, "[data-qs='detail-cover']");
    if (detailCover && detailCover.getAttribute("src") !== cover) detailCover.src = cover;
    var detailTitle = q(el, "[data-qs='detail-title']");
    if (detailTitle) detailTitle.textContent = t && t.title ? String(t.title) : "Nothing playing";
    var deckArtist = document.getElementById("deck-artist");
    var detailArtist = q(el, "[data-qs='detail-artist']");
    if (detailArtist) detailArtist.textContent = t && t.artist
      ? String(t.artist)
      : (deckArtist && deckArtist.textContent.trim()) || "Juice WRLD";
    var detailEra = q(el, "[data-qs='detail-era']");
    if (detailEra) detailEra.textContent = t ? eraLine(t) : "Ready when you are";
    var detailAlbum = q(el, "[data-qs='detail-album']");
    if (detailAlbum) {
      detailAlbum.textContent = albumTag;
      detailAlbum.hidden = !albumTag;
    }
    var producerValue = t && (t.producer || t.producers);
    if (Array.isArray(producerValue)) producerValue = producerValue.join(", ");
    var detailProducer = q(el, "[data-qs='detail-producer']");
    if (detailProducer) detailProducer.textContent = String(producerValue || "-");
    var npDur = q(el, "[data-qs='np-duration']");
    var au = audioEl();
    var durationValue = (au && isFinite(au.duration)) ? au.duration : (t && Number(t.duration)) || 0;
    if (npDur) {
      npDur.textContent = durationValue > 0 ? fmt(durationValue) : "";
    }
    var detailDuration = q(el, "[data-qs='detail-duration']");
    if (detailDuration) detailDuration.textContent = durationValue > 0 ? fmt(durationValue) : "-";
    var hasCurrentTrack = currentIndex() >= 0 && !!t;
    qa(el, "[data-qs='np-fav'],[data-qs='detail-fav']").forEach(function (favoriteButton) {
      var isFavoriteTrack = false;
      try { if (hasCurrentTrack && typeof isFavorite === "function") isFavoriteTrack = !!isFavorite(currentIndex()); } catch (e) {}
      favoriteButton.classList.toggle("on", isFavoriteTrack);
      favoriteButton.setAttribute("aria-pressed", isFavoriteTrack ? "true" : "false");
      favoriteButton.innerHTML = '<i class="' + (isFavoriteTrack ? "fas" : "far") + ' fa-heart" aria-hidden="true"></i>';
    });
    var detailFav = q(el, "[data-qs='detail-fav']");
    var detailInfo = q(el, "[data-qs='detail-info']");
    var detailPlayer = q(el, "[data-qs='detail-player']");
    if (detailFav) detailFav.disabled = !hasCurrentTrack;
    if (detailInfo) detailInfo.disabled = !hasCurrentTrack;
    if (detailPlayer) detailPlayer.disabled = !hasCurrentTrack;
    var eq = q(el, "[data-qs='np-eq']");
    if (eq) {
      var playing = false;
      try { if (typeof isPlaying !== "undefined") playing = !!isPlaying; } catch (e) {}
      if (!playing && au) playing = !au.paused;
      eq.classList.toggle("on", playing);
    }

    /* shuffle/repeat icons */
    qa(el, "[data-qs='shuffle']").forEach(function (b) {
      var on2 = false; try { on2 = typeof shuffleMode !== "undefined" && shuffleMode === 1; } catch (e) {}
      b.classList.toggle("on", on2);
      b.setAttribute("aria-pressed", on2 ? "true" : "false");
    });
    qa(el, "[data-qs='repeat']").forEach(function (b) {
      var on3 = false; try { on3 = typeof repeatMode !== "undefined" && repeatMode !== 0; } catch (e) {}
      b.classList.toggle("on", on3);
      b.setAttribute("aria-pressed", on3 ? "true" : "false");
    });

    /* up next */
    var qList = queueSlice();
    var count = q(el, "[data-qs='count']");
    if (count) count.textContent = qList.length ? String(qList.length) : "";
    var clear = q(el, "[data-qs='clear']");
    if (clear) clear.disabled = !qList.length;

    var listEl = q(el, "[data-qs='list']");
    var foot = q(el, "[data-qs='foot']");
    var total = 0;
    if (listEl) {
      var savedScroll = listEl.scrollTop;
      listEl.textContent = "";
      if (!qList.length) {
        listEl.innerHTML = '<div class="qs-empty"><i class="fas fa-compact-disc"></i><b>Nothing up next</b><br>Add songs from the vault, any song page, or the drawer —<br>they line up here.</div>';
      } else {
        for (var i = 0; i < qList.length; i++) {
          (function (qi, trackIdx) {
            var t2 = trackAt(trackIdx);
            var row = document.createElement("div");
            row.className = "qs-row" + (selected.has(trackIdx) ? " is-selected" : "");
            row.draggable = true;
            row.setAttribute("data-qi", String(qi));
            row.setAttribute("role", "listitem");
            row.setAttribute("aria-label", "Play " + ((t2 && t2.title) || "track " + (trackIdx + 1)));
            row.innerHTML =
              '<button type="button" class="qs-check' + (selected.has(trackIdx) ? " is-on" : "") + '" data-qs-check="' + trackIdx + '" aria-label="Select track" aria-pressed="' + (selected.has(trackIdx) ? "true" : "false") + '"><i class="fas fa-check" aria-hidden="true"></i></button>' +
              '<button type="button" class="qs-grip" tabindex="-1" aria-label="Drag to reorder"><i class="fas fa-grip-vertical" aria-hidden="true"></i></button>' +
              '<img decoding="async" class="qs-row-cover" loading="lazy" src="' + esc(coverThumb(coverOf(t2), "64")) + '" alt="" onerror="this.onerror=null;this.src=\'Juice-WRLD.png\'">' +
              '<div class="qs-row-meta">' +
                '<p class="qs-row-title">' + esc((t2 && t2.title) || "Track " + (trackIdx + 1)) + '</p>' +
                '<p class="qs-row-sub">' + esc(t2 ? eraLine(t2) : "") + '</p>' +
              '</div>' +
              '<span class="qs-row-dur">' + esc(fmt((t2 && Number(t2.duration)) || 0)) + '</span>' +
              '<button type="button" class="qs-row-x" data-remove="' + qi + '" aria-label="Remove from the queue"><i class="fas fa-xmark" aria-hidden="true"></i></button>';
            total += (t2 && Number(t2.duration)) || 0;
            listEl.appendChild(row);
          })(i, qList[i]);
        }
      }
      listEl.scrollTop = savedScroll;
    }
    if (foot) {
      if (qList.length) {
        foot.textContent = qList.length + (qList.length === 1 ? " song" : " songs") + " · " + fmt(total) + " left";
      } else {
        foot.textContent = "Nothing queued";
      }
    }
    try { if (typeof updateQueueBadge === "function") updateQueueBadge(); } catch (e) {}
  }

  /* ---- the interactions ---- */
  /* ---- add-a-song search: real catalogue titles, appended to the queue ---- */
  function renderAddResults(query, results) {
    if (!results) return;
    var q = String(query || "").trim().toLowerCase();
    if (!q) { results.innerHTML = ""; results.hidden = true; return; }
    var list = (typeof trackList !== "undefined" && trackList) ? trackList : [];
    var hits = [];
    for (var i = 0; i < list.length && hits.length < 8; i++) {
      var t = list[i];
      var hay = String((t && t.title) || "") + " " + String((t && t.tag) || "");
      if (hay.toLowerCase().indexOf(q) !== -1) hits.push({ idx: i, track: t });
    }
    if (!hits.length) {
      results.innerHTML = '<p class="qs-add-empty">No songs found.</p>';
      results.hidden = false;
      return;
    }
    results.innerHTML = hits.map(function (h) {
      var cover = (h.track && h.track.cover) || "Juice-WRLD.png";
      return '<button type="button" class="qs-add-row" data-idx="' + h.idx + '">' +
        '<img src="' + cover + '" alt="" loading="lazy" decoding="async">' +
        '<span><b>' + String((h.track && h.track.title) || "Track").replace(/</g, "&lt;") + '</b>' +
        '<small>' + String((h.track && h.track.artist) || "Juice WRLD").replace(/</g, "&lt;") + '</small></span>' +
        '<i class="fas fa-plus" aria-hidden="true"></i></button>';
    }).join("");
    results.hidden = false;
  }

  function updateSelectedTools() {
    if (!el) return;
    var n = selected.size;
    var pl = el.querySelector('[data-qs="qs-add-playlist"]');
    var bin = el.querySelector('[data-qs="qs-bin-selected"]');
    var sel = el.querySelector('[data-qs="qs-select-mode"]');
    if (sel) {
      sel.classList.toggle("on", selectMode);
      sel.setAttribute("aria-pressed", selectMode ? "true" : "false");
    }
    if (pl) pl.hidden = !(selectMode && n > 0 && signedIn());
    if (bin) bin.hidden = !(selectMode && n > 0);
  }

  /* One picker for the whole selection: real playlists from the vault, no
     invented destinations. */
  function openBulkPlaylistPicker(idxs) {
    var list = [];
    try { list = (typeof customPlaylists !== "undefined" && customPlaylists) ? customPlaylists : []; } catch (e) {}
    var overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;z-index:20600;background:rgba(0,0,0,.66);display:flex;align-items:center;justify-content:center";
    var box = document.createElement("div");
    box.style.cssText = "width:min(380px,92vw);border-radius:18px;padding:18px;background:linear-gradient(160deg,rgba(38,26,58,.96),rgba(10,9,22,.97));border:1px solid rgba(255,255,255,.15);color:#fff;font-family:inherit;box-shadow:0 30px 90px rgba(0,0,0,.6)";
    box.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px"><strong style="font-size:14px">Add ' + idxs.length + ' tracks to a playlist</strong><button type="button" data-close style="background:transparent;border:0;color:#fff;font-size:18px;cursor:pointer">&times;</button></div><div data-list></div>';
    var listBox = box.querySelector("[data-list]");
    listBox.innerHTML = list.map(function (p, pos) {
      return '<button type="button" data-pl="' + pos + '" style="display:flex;align-items:center;justify-content:space-between;width:100%;padding:10px 12px;margin-bottom:6px;border-radius:12px;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.05);color:#fff;cursor:pointer;text-align:left"><span>' + esc(p.name) + '</span><small style="color:rgba(255,255,255,.5)">' + ((p.tracks || []).length) + " tracks</small></button>";
    }).join("") || '<p style="font-size:12px;color:rgba(255,255,255,.5)">No playlists yet — create one from the Vault.</p>';
    listBox.onclick = function (e) {
      var b = e.target.closest ? e.target.closest("[data-pl]") : null;
      if (!b) return;
      var pos = Number(b.getAttribute("data-pl"));
      idxs.forEach(function (idx) { try { if (typeof addTrackToPlaylist === "function") addTrackToPlaylist(idx, pos); } catch (err) {} });
      overlay.remove();
      try { if (typeof showToast === "function") showToast("Added " + idxs.length + " tracks", "success", 2000); } catch (err) {}
    };
    box.querySelector("[data-close]").onclick = function () { overlay.remove(); };
    overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
    overlay.appendChild(box);
    document.body.appendChild(overlay);
  }

  function bind(pane) {
    var addSearch = pane.querySelector("#qs-add-search");
    var addResults = pane.querySelector("#qs-add-results");
    if (addSearch && addResults) {
      addSearch.addEventListener("input", function () { renderAddResults(addSearch.value, addResults); });
      addSearch.addEventListener("focus", function () { if (addSearch.value.trim()) renderAddResults(addSearch.value, addResults); });
    }
    pane.addEventListener("click", function (e) {
      var addRow = e.target.closest ? e.target.closest(".qs-add-row") : null;
      if (addRow) {
        var addIdx = Number(addRow.getAttribute("data-idx"));
        try { if (typeof window.addToQueue === "function") window.addToQueue(addIdx); } catch (err) {}
        if (addSearch) addSearch.value = "";
        if (addResults) { addResults.innerHTML = ""; addResults.hidden = true; }
        render();
        return;
      }
      var chk = e.target.closest ? e.target.closest("[data-qs-check]") : null;
      if (chk) {
        e.stopPropagation();
        var ti = Number(chk.getAttribute("data-qs-check"));
        if (selected.has(ti)) selected.delete(ti); else selected.add(ti);
        var on = selected.has(ti);
        chk.classList.toggle("is-on", on);
        chk.setAttribute("aria-pressed", on ? "true" : "false");
        var owner = chk.closest(".qs-row");
        if (owner) owner.classList.toggle("is-selected", on);
        updateSelectedTools();
        return;
      }
      var grip = e.target.closest ? e.target.closest(".qs-grip") : null;
      var rm = e.target.closest ? e.target.closest("[data-remove]") : null;
      var row = e.target.closest ? e.target.closest(".qs-row") : null;
      var actEl = e.target.closest ? e.target.closest("[data-qs]") : null;

      if (rm) {
        e.stopPropagation();
        var qi = Number(rm.getAttribute("data-remove"));
        try { if (typeof removeFromQueue === "function") removeFromQueue(qi); } catch (err) {}
        render();
        return;
      }
      if (grip) return; /* the grip drags, it does not play */
      if (row) {
        var trackIdx = Number(row.getAttribute("data-qi"));
        var qList = queueSlice();
        var target = qList[trackIdx];
        try { if (typeof removeFromQueue === "function") removeFromQueue(trackIdx); } catch (err) {}
        try { if (typeof selectTrackFromList === "function") selectTrackFromList(target); } catch (err) {}
        render();
        return;
      }
      if (!actEl) return;
      var a = actEl.getAttribute("data-qs");
      if (a === "close") { closePanel(); return; }
      if (a === "clear") {
        /* Empty the queue outright: no per-item removal, no animation backlog. */
        try { if (typeof clearQueue === "function") clearQueue(); } catch (err) {}
        try {
          if (typeof trackQueue !== "undefined" && trackQueue && trackQueue.splice) trackQueue.splice(0, trackQueue.length);
        } catch (err) {}
        selected.clear();
        updateSelectedTools();
        try { if (typeof updateQueueBadge === "function") updateQueueBadge(); } catch (err) {}
        lastSignature = "";
        render();
        return;
      }
      if (a === "qs-select-mode") {
        selectMode = !selectMode;
        if (!selectMode) selected.clear();
        if (el) el.classList.toggle("is-selecting", selectMode);
        updateSelectedTools();
        return;
      }
      if (a === "qs-add-playlist") {
        if (!selected.size || !signedIn()) return;
        openBulkPlaylistPicker(Array.from(selected));
        return;
      }
      if (a === "qs-bin-selected") {
        if (!selected.size) return;
        try {
          if (typeof trackQueue !== "undefined" && trackQueue && trackQueue.length) {
            for (var s = trackQueue.length - 1; s >= 0; s--) {
              if (selected.has(trackQueue[s])) trackQueue.splice(s, 1);
            }
          }
        } catch (err) {}
        var removed = selected.size;
        selected.clear();
        try { if (typeof updateQueueBadge === "function") updateQueueBadge(); } catch (err) {}
        updateSelectedTools();
        lastSignature = "";
        render();
        notify("Removed " + removed + " tracks from the queue");
        return;
      }
      if (a === "qs-shuffle-order") {
        /* Fisher-Yates in place: one array pass and one render, so a long queue
           never re-renders once per track and never stutters. */
        try {
          if (typeof trackQueue !== "undefined" && trackQueue && trackQueue.length > 1) {
            var arr = trackQueue;
            for (var i = arr.length - 1; i > 0; i--) {
              var j = Math.floor(Math.random() * (i + 1));
              var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
            }
          }
        } catch (err) {}
        lastSignature = "";
        render();
        try { if (typeof showToast === "function") showToast("Queue shuffled", "success", 1800); } catch (err) {}
        return;
      }
      if (a === "np-fav" || a === "detail-fav") {
        try { if (typeof toggleFavorite === "function" && currentIndex() >= 0) toggleFavorite(currentIndex()); } catch (err) {}
        if (typeof updateFavBtn === "function") { try { updateFavBtn(); } catch (err) {} }
        lastSignature = "";
        render();
        return;
      }
      if (a === "detail-info") {
        closePanel();
        if (typeof window.showTrackInfo === "function") window.showTrackInfo(currentIndex());
        else if (typeof window.showInfoPanel === "function") window.showInfoPanel();
        else console.error("The track details panel is unavailable.");
        return;
      }
      if (a === "detail-player") {
        closePanel();
        if (typeof window.switchAppPage === "function") window.switchAppPage("player");
        else console.error("The WRLD Player page is unavailable.");
        return;
      }
      if (a === "shuffle") {
        try { if (typeof setShuffle === "function") setShuffle((typeof shuffleMode !== "undefined" && shuffleMode) ? 0 : 1); } catch (err) {}
        lastSignature = "";
        render();
        return;
      }
      if (a === "repeat") {
        try { if (typeof setRepeat === "function") { var m = (typeof repeatMode !== "undefined" ? repeatMode : 0); setRepeat(m + 1); } } catch (err) {}
        lastSignature = "";
        render();
        return;
      }
    });

    /* drag to reorder — from the grip only */
    pane.addEventListener("dragstart", function (e) {
      var row = e.target.closest ? e.target.closest(".qs-row") : null;
      if (!row) { e.preventDefault(); return; }
      dragQi = Number(row.getAttribute("data-qi"));
      lastDropRow = null;
      row.classList.add("is-dragging");
      try {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(dragQi));
        e.dataTransfer.setDragImage(row, 60, 24);
      } catch (err) {}
    });
    pane.addEventListener("dragover", function (e) {
      var row = e.target.closest ? e.target.closest(".qs-row") : null;
      if (dragQi < 0 || !row) return;
      e.preventDefault();
      try { e.dataTransfer.dropEffect = "move"; } catch (err) {}
      /* Only restyle when the target row or its above/below half changed —
         touching all 285 rows on every mousemove is what makes dragging stutter. */
      var rect = row.getBoundingClientRect();
      var below = (e.clientY - rect.top) > rect.height / 2;
      var cls = below ? "drop-below" : "drop-above";
      if (lastDropRow === row && row.classList.contains(cls)) return;
      if (lastDropRow && lastDropRow !== row) lastDropRow.classList.remove("drop-above", "drop-below");
      row.classList.remove("drop-above", "drop-below");
      row.classList.add(cls);
      lastDropRow = row;
    });
    pane.addEventListener("drop", function (e) {
      var row = e.target.closest ? e.target.closest(".qs-row") : null;
      if (dragQi < 0 || !row) return;
      e.preventDefault();
      var from = dragQi;
      var targetQi = Number(row.getAttribute("data-qi"));
      if (from === targetQi) { dragQi = -1; return; }
      var rect = row.getBoundingClientRect();
      var below = (e.clientY - rect.top) > rect.height / 2;
      var moved = queuedTrackAt(from);
      var movedTitle = (moved && moved.title) ? moved.title : "track";
      var neighbour = queuedTrackAt(targetQi);
      var neighbourTitle = (neighbour && neighbour.title) ? neighbour.title : "track";
      /* Compute the absolute insert position. If we are dragging an
         earlier row to before a later row, subtract one after removing
         the original - one splice total, one commit, no rebuilds. */
      var insertAt = below ? targetQi + 1 : targetQi;
      if (targetQi > from) insertAt -= 1;
      try { if (window.moveQueueItemTo) window.moveQueueItemTo(from, insertAt); } catch (err) {}
      lastSignature = "";
      render();
      notify("Moved " + movedTitle + " " + (below ? "below" : "above") + " " + neighbourTitle);
    });
    pane.addEventListener("dragend", function () {
      dragQi = -1;
      lastDropRow = null;
      qa(pane, ".qs-row").forEach(function (r) { r.classList.remove("is-dragging", "drop-above", "drop-below"); });
    });
  }

  /* ---- side panel tabs ---- */
  function setTab(name) {
    var pane = el;
    if (!pane) return;
    var queueView = pane.querySelector(".qs-queue-view");
    var nowPlayingView = pane.querySelector(".qs-now-playing-view");
    var lyricsView = pane.querySelector(".qs-lyrics-view");
    var commentsView = pane.querySelector(".qs-comments-view");
    if (queueView) queueView.hidden = name !== "queue";
    if (nowPlayingView) nowPlayingView.hidden = name !== "now-playing";
    if (lyricsView) lyricsView.hidden = name !== "lyrics";
    if (commentsView) commentsView.hidden = name !== "comments";
    pane.querySelectorAll(".qs-tab").forEach(function (button) {
      var on = button.getAttribute("data-tab") === name;
      button.classList.toggle("is-active", on);
      button.setAttribute("aria-selected", on ? "true" : "false");
    });
    if (name === "lyrics") {
      var list = document.getElementById("qs-lyrics-list");
      if (list && !list._thwRegistered && window.thwRegisterLyricsContainer) {
        window.thwRegisterLyricsContainer(list, true);
        list._thwRegistered = true;
      }
    }
    var comments = document.getElementById("song-comments-panel");
    if (name === "comments" && comments && commentsView) {
      if (comments.parentNode !== commentsView) commentsView.appendChild(comments);
      window.__thwSideEmbedded = true;
      if (window.SongComments) {
        var title = window.__thwSideCommentsTitle || (trackList[currentTrackIndex] && trackList[currentTrackIndex].title);
        window.SongComments.open(title);
      }
    } else if (comments) {
      comments.hidden = true;
      window.__thwSideEmbedded = false;
    }
  }
  function bindTabs(pane) {
    pane.querySelectorAll(".qs-tab").forEach(function (button) {
      button.addEventListener("click", function () { setTab(button.getAttribute("data-tab")); });
    });
  }
  window.thwOpenSideTab = function (tab) {
    var pane = build();
    if (!pane.classList.contains("is-open")) openPanel();
    setTab(tab || "queue");
  };

  /* ---- open / close ---- */
  function openPanel() {
    if (!isDesktop()) {
      var orig = window.__toggleQueuePanelOriginal;
      if (orig) orig();
      return;
    }
    var pane = build();
    var opened = !pane.classList.contains("is-open");
    var dd = document.getElementById("queue-dropdown");
    if (dd) dd.classList.add("hidden");
    if (opened) pane.getBoundingClientRect();
    pane.classList.toggle("is-open", opened);
    if (opened) {
      lastSignature = "";
      render();
      stopSync();
      syncIv = setInterval(render, 1000);
    } else {
      stopSync();
    }
  }
  function closePanel() {
    if (!el) return;
    el.classList.remove("is-open");
    stopSync();
    var comments = document.getElementById("song-comments-panel");
    if (comments) {
      comments.hidden = true;
      window.__thwSideEmbedded = false;
    }
  }
  function stopSync() { if (syncIv) { clearInterval(syncIv); syncIv = null; } }

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var pane = document.getElementById("queue-side");
    if (pane && pane.classList.contains("is-open")) { e.preventDefault(); closePanel(); }
  });

  /* take over the queue button on desktop, keep the old dropdown on phones */
  var original = window.toggleQueuePanel;
  window.__toggleQueuePanelOriginal = original;
  window.toggleQueuePanel = openPanel;
})();

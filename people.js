/**
 * TheHighWRLD — People / Producer pages
 * Lists every producer credited in the vault catalogue and gives each one a
 * profile page with their tracks. Markup uses .people-* classes styled by
 * people.css (never the compiled Tailwind subset, which lacks most of the
 * utilities the first draft relied on and clipped the cards).
 */
(function () {
  "use strict";

  var PEOPLE_PAGE_ID = "page-section-people";
  var PEOPLE_PATH_RE = /^\/people\/([^\/]+)\/?$/i;

  // Build a map: producer name -> array of tracks
  function buildProducerMap() {
    var map = new Map();
    var tracks = typeof trackList !== "undefined" && Array.isArray(trackList) ? trackList : [];
    tracks.forEach(function (t) {
      if (!t || !t.producer) return;
      String(t.producer).split(/[,&]/).forEach(function (raw) {
        var name = raw.replace(/\s*\([^)]*\)\s*/g, " ").trim();
        if (!name) return;
        if (!map.has(name)) map.set(name, []);
        var list = map.get(name);
        if (list.indexOf(t) === -1) list.push(t);
      });
    });
    return map;
  }

  function slugify(name) {
    return String(name).toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "") || "producer";
  }

  // Slugs are the URL key. Two different names can slugify identically
  // ("D.Y." and "DY"), so collisions get a numeric suffix instead of silently
  // overriding each other.
  function buildIndex() {
    var map = buildProducerMap();
    var producers = [...map.keys()].sort(function (a, b) {
      return map.get(b).length - map.get(a).length || a.localeCompare(b);
    });
    var bySlug = new Map();
    var slugFor = new Map();
    producers.forEach(function (name) {
      var base = slugify(name);
      var slug = base;
      var n = 2;
      while (bySlug.has(slug)) slug = base + "-" + n++;
      bySlug.set(slug, name);
      slugFor.set(name, slug);
    });
    return { map: map, producers: producers, bySlug: bySlug, slugFor: slugFor };
  }

  function formatDuration(seconds) {
    if (!seconds && seconds !== 0) return "–";
    var m = Math.floor(seconds / 60);
    var s = seconds % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function escapeHtml(str) {
    if (!str && str !== 0) return "";
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function mount() {
    var section = document.getElementById(PEOPLE_PAGE_ID);
    if (!section) return null;
    return section.querySelector(".people-mount") || section;
  }

  function yearRangeOf(tracks) {
    var earliest = null, latest = null;
    tracks.forEach(function (t) {
      var y = Number(t && t.year);
      if (!y) return;
      if (!earliest || y < earliest) earliest = y;
      if (!latest || y > latest) latest = y;
    });
    return earliest && latest ? earliest + (latest !== earliest ? "–" + latest : "") : "";
  }

  function renderEmpty(root, name) {
    root.innerHTML =
      '<div class="people-empty">' +
        '<span class="people-eyebrow">THEHIGHWRLD</span>' +
        '<h2 class="people-empty-title">Producer not found</h2>' +
        '<p class="people-empty-text">No tracks in the vault are credited to "' + escapeHtml(name || "that producer") + '".</p>' +
        '<button type="button" class="people-back" data-people-back>← Back to People</button>' +
      '</div>';
  }

  // Render the main people index page
  function renderPeopleIndex() {
    var root = mount();
    if (!root) return;
    var index = buildIndex();
    var map = index.map;
    var producers = index.producers;

    var html = [];
    html.push('<section class="people-page">');
    html.push('  <header class="people-head">');
    html.push('    <span class="people-eyebrow">TheHighWRLD</span>');
    html.push('    <h1 class="people-title vault-text">People &amp; Producers</h1>');
    html.push('    <p class="people-sub">The voices behind the vault. Browse every producer with tracks in the catalogue.</p>');
    html.push('  </header>');

    if (!producers.length) {
      html.push('  <p class="people-foot">No credited producers in the catalogue yet.</p>');
    } else {
      html.push('  <div class="people-grid">');
      producers.forEach(function (name) {
        var tracks = map.get(name);
        var slug = index.slugFor.get(name);
        var trackCount = tracks.length;
        var yearRange = yearRangeOf(tracks);
        var sample = tracks.slice(0, 3).map(function (t) { return escapeHtml(t.title); });

        html.push('    <a class="people-card" href="/people/' + encodeURIComponent(slug) + '" data-producer-slug="' + escapeHtml(slug) + '" aria-label="' + escapeHtml(name) + ' - ' + trackCount + ' track' + (trackCount === 1 ? "" : "s") + '">');
        html.push('      <div class="people-card-head">');
        html.push('        <span class="people-name">' + escapeHtml(name) + '</span>');
        html.push('        <span class="people-count" title="' + trackCount + ' track' + (trackCount === 1 ? "" : "s") + '">' + trackCount + '</span>');
        html.push('      </div>');
        html.push('      <p class="people-years">' + (yearRange || "Year unknown") + '</p>');
        html.push('      <p class="people-tracks">' + sample.join('<span class="people-track-sep">·</span>') + (trackCount > 3 ? '<span class="people-track-sep">·</span>+' + (trackCount - 3) : "") + '</p>');
        html.push('    </a>');
      });
      html.push('  </div>');
      html.push('  <p class="people-foot">' + producers.length + ' producers · ' + (typeof trackList !== "undefined" && Array.isArray(trackList) ? trackList.length : 0) + ' tracks in catalogue</p>');
    }
    html.push('</section>');

    root.innerHTML = html.join("");
  }

  // Render an individual producer profile into the same people section
  function renderProducerProfile(slug) {
    var root = mount();
    if (!root) return;
    var index = buildIndex();
    var name = index.bySlug.get(String(slug || "").toLowerCase());
    if (!name) {
      renderEmpty(root, slug ? slug.replace(/-/g, " ") : "");
      return;
    }

    var tracks = index.map.get(name).slice().sort(function (a, b) {
      var ya = Number(a.year || 0), yb = Number(b.year || 0);
      if (yb !== ya) return yb - ya;
      return String(a.title || "").localeCompare(String(b.title || ""));
    });
    var yearRange = yearRangeOf(tracks);

    var html = [];
    html.push('<section class="people-profile">');
    html.push('  <div class="people-profile-head">');
    html.push('    <div>');
    html.push('      <span class="people-eyebrow">Producer</span>');
    html.push('      <h1 class="people-title people-profile-title vault-text">' + escapeHtml(name) + '</h1>');
    html.push('      <p class="people-profile-meta">' + tracks.length + ' track' + (tracks.length !== 1 ? "s" : "") + ' in the vault' + (yearRange ? ' · ' + yearRange : "") + '</p>');
    html.push('    </div>');
    html.push('    <button type="button" class="people-back" data-people-back>← Back to People</button>');
    html.push('  </div>');
    html.push('  <div class="people-profile-tracks">');

    tracks.forEach(function (t) {
      var meta = [];
      if (t.year) meta.push(t.year);
      if (t.category) meta.push(t.category);
      if (t.duration) meta.push(formatDuration(t.duration));
      var songPath = typeof window.songPagePath === "function" ? window.songPagePath(t.title) : "#";
      html.push('    <a class="people-track" href="' + escapeHtml(songPath) + '" data-song-title="' + escapeHtml(t.title) + '">');
      html.push('      <span class="people-track-main">');
      html.push('        <span class="people-track-title">' + escapeHtml(t.title) + '</span>');
      if (meta.length) html.push('        <span class="people-track-meta">' + escapeHtml(meta.join(" · ")) + '</span>');
      html.push('      </span>');
      html.push('      <i class="fas fa-arrow-right" aria-hidden="true"></i>');
      html.push('    </a>');
    });

    html.push('  </div>');
    html.push('</section>');

    root.innerHTML = html.join("");
  }

  /* ------------------------------------------------------------- navigation */
  function pathSlug() {
    var m = (window.location.pathname || "").match(PEOPLE_PATH_RE);
    if (!m) return "";
    try { return decodeURIComponent(m[1]).toLowerCase(); } catch (e) { return m[1].toLowerCase(); }
  }

  function goIndex() {
    try { history.pushState({ page: "people" }, "", "/people"); } catch (e) {}
    if (typeof window.switchAppPage === "function") window.switchAppPage("people");
    else renderPeopleIndex();
  }

  function openProducer(slug, fromHistory) {
    var clean = String(slug || "").toLowerCase();
    if (!fromHistory) {
      try { history.pushState({ page: "people", slug: clean }, "", "/people/" + encodeURIComponent(clean)); } catch (e) {}
    }
    /* Tell the URL router this switch is already on its final URL, so it does
       not rewrite /people/<slug> back to /people. */
    window.__thwPeopleProfilePath = true;
    try {
      if (typeof window.switchAppPage === "function") window.switchAppPage("people");
      else renderProducerProfile(clean);
    } finally {
      window.__thwPeopleProfilePath = false;
    }
  }

  function bindClicks() {
    var section = document.getElementById(PEOPLE_PAGE_ID);
    if (!section || section.__peopleClicksBound) return;
    section.__peopleClicksBound = true;
    section.addEventListener("click", function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var target = e.target && e.target.closest ? e.target : null;
      if (!target) return;

      var back = target.closest("[data-people-back]");
      if (back && section.contains(back)) {
        e.preventDefault();
        goIndex();
        return;
      }

      var card = target.closest(".people-card[data-producer-slug]");
      if (card && section.contains(card)) {
        e.preventDefault();
        openProducer(card.getAttribute("data-producer-slug"), false);
        return;
      }

      var track = target.closest(".people-track[data-song-title]");
      if (track && section.contains(track)) {
        if (typeof window.openSongPage === "function") {
          e.preventDefault();
          window.openSongPage(track.getAttribute("data-song-title"));
        }
      }
    });
  }

  function init() {
    bindClicks();
    /* Wrap the shared router: every switch to "people" renders the view that
       matches the current URL (index on /people, profile on /people/<slug>). */
    if (window.__thwPeopleRouteWrapped) return;
    var base = window.switchAppPage;
    if (typeof base !== "function") return;
    var wrapped = function (page) {
      var result = base.apply(window, arguments);
      if (page === "people") {
        var slug = pathSlug();
        if (window.__thwPeopleProfilePath && slug) renderProducerProfile(slug);
        else renderPeopleIndex();
      }
      return result;
    };
    wrapped.__thwPeopleRoute = true;
    window.switchAppPage = wrapped;
    window.__thwPeopleRouteWrapped = true;
  }

  if (document.readyState === "loading") {
    init();
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  /* Expose for the router (account.js deep links / popstate) and for tests. */
  window.thwPeopleRoute = function (page) {
    if (page === "people") { renderPeopleIndex(); return true; }
    if (typeof page === "string" && page.indexOf("people/") === 0) {
      openProducer(page.slice(7), false);
      return true;
    }
    return false;
  };
  window.thwOpenProducer = openProducer;
  window.thwBuildProducerMap = buildProducerMap;
  window.thwBuildPeopleIndex = buildIndex;
})();

/* Birthday edition — a tribute page built only from the vault's real data.
   Every number comes from trackList and every cover is the site's own era art.
   Nothing here invents a statistic, a release or a date. */
(function () {
  "use strict";
  if (window.__thwBirthday) return;
  window.__thwBirthday = true;

  var ERAS = [
    { code: "SOUNDCLOUD", name: "SoundCloud era", art: "assets/settings-era/JUTE.webp", skin: "era-jute" },
    { code: "AF", name: "affliction", art: "assets/settings-era/AFF.webp", skin: "era-aff" },
    { code: "BDM", name: "BINGEDRINKINGMUSIC", art: "assets/settings-era/BDM.webp", skin: "era-bdm" },
    { code: "ND", name: "NOTHING'S DIFFERENT", art: "assets/settings-era/ND.webp", skin: "era-nd" },
    { code: "GB&GR", name: "Goodbye & Good Riddance", art: "Covers/GB%26GR.png", skin: "era-gbgr" },
    { code: "WOD", name: "WRLD ON DRUGS", art: "Covers/WOD.png", skin: "era-wod" },
    { code: "DRFL", name: "Death Race for Love", art: "Covers/DRFL.png", skin: "era-drfl" },
    { code: "JW3", name: "Legends Never Die", art: "assets/settings-era/JW999.webp", skin: "era-jw999" },
    { code: "OUT", name: "Outsiders", art: "assets/settings-era/OUT.webp", skin: "era-out" },
    { code: "POST", name: "Posthumous", art: "assets/settings-era/POST.webp", skin: "era-post" },
  ];

  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function tracks() {
    try { return (typeof trackList !== "undefined" && trackList) ? trackList : []; }
    catch (e) { return []; }
  }
  function eraOf(t) {
    var tag = String((t || {}).tag || "");
    for (var i = 0; i < ERAS.length; i++) {
      if (new RegExp("\\(" + ERAS[i].code.replace(/[&]/g, "\\&") + "\\)", "i").test(tag)) return ERAS[i].code;
    }
    return "";
  }
  function years(list) {
    var nums = list.map(function (t) { return parseInt(t && t.year, 10); })
      .filter(function (n) { return !isNaN(n) && n > 1900; });
    if (!nums.length) return "";
    var lo = Math.min.apply(null, nums), hi = Math.max.apply(null, nums);
    return lo === hi ? String(lo) : lo + "–" + hi;
  }

  function render() {
    var page = document.getElementById("page-section-birthday");
    if (!page || page.dataset.bdBuilt) return;
    page.dataset.bdBuilt = "1";
    var list = tracks();
    var stats = [
      { n: list.length, label: "tracks in the vault" },
      { n: years(list) || "—", label: "years on record" },
      { n: ERAS.length, label: "eras with pages" },
    ];
    var cards = ERAS.map(function (era) {
      var hits = list.filter(function (t) { return eraOf(t) === era.code; });
      if (!hits.length) return "";
      var sample = hits.slice().sort(function (a, b) {
        return String(a.title).localeCompare(String(b.title));
      }).slice(0, 2).map(function (t) { return t.title; }).join(" · ");
      return '<div class="bd-era-wrap">' +
        '<button type="button" class="bd-era" data-era="' + esc(era.code) + '">' +
          '<img src="' + esc(era.art) + '" alt="" loading="lazy" decoding="async" onerror="this.style.display=\'none\'">' +
          '<b>' + esc(era.name) + '</b><small>' + hits.length + ' track' + (hits.length === 1 ? "" : "s") + '</small>' +
          '<em>' + esc(sample) + '</em></button>' +
        '<button type="button" class="bd-skin" data-skin="' + esc(era.skin) + '">Use this era&rsquo;s colours</button>' +
        '</div>';
    }).join("");

    page.innerHTML = '<div class="bd-wrap">' +
      '<header class="bd-hero"><span class="bd-eyebrow">TheHighWRLD · Birthday edition</span>' +
        '<h1>Celebrating Juice WRLD</h1>' +
        '<p class="bd-lede">A tribute to the music and the eras that built this vault. Every count below comes from the catalogue you can play here.</p>' +
      '</header>' +
      '<div class="bd-stats">' + stats.map(function (s) {
        return '<div class="bd-stat"><b>' + esc(s.n) + '</b><span>' + esc(s.label) + '</span></div>';
      }).join("") + '</div>' +
      '<h2 class="bd-head">The eras</h2><div class="bd-eras">' + cards + '</div></div>';

    page.addEventListener("click", function (e) {
      var skin = e.target.closest ? e.target.closest("[data-skin]") : null;
      if (skin) {
        if (typeof window.thwApplyTheme === "function") window.thwApplyTheme(skin.getAttribute("data-skin"));
        return;
      }
      var b = e.target.closest ? e.target.closest("[data-era]") : null;
      if (b && typeof window.openEraPage === "function") window.openEraPage(b.getAttribute("data-era"));
    });
  }

  /* The birthday look unlocks on December 2 and stays for the rest of the
     month. `?birthday=1` is a preview for the days before it. */
  function birthdayUnlocked() {
    try {
      if (/[?&]birthday=1(?:&|$)/.test(location.search)) return true;
      var now = new Date();
      return now.getMonth() === 11 && now.getDate() >= 2;
    } catch (e) { return false; }
  }
  function syncBirthdayMode() {
    try { document.documentElement.classList.toggle("birthday-mode", birthdayUnlocked()); }
    catch (e) {}
  }
  syncBirthdayMode();
  setInterval(syncBirthdayMode, 60000);

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render);
  else render();
  window.addEventListener("thw:page-changed", render);
  /* The switch does not emit an event; watch the section's active class. */
  var page = document.getElementById("page-section-birthday");
  if (page && window.MutationObserver) {
    new MutationObserver(render).observe(page, { attributes: true, attributeFilter: ["class"] });
  }
})();

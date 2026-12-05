/* LRC downloads. The list comes from lyrics-manifest.json, which is built
   from the files actually sitting in "WRLD Lyrics" at deploy time. */
(function () {
  "use strict";
  function el(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  var loaded = false;
  function render(data) {
    var list = el("lyricsList"), summary = el("lyricsSummary");
    if (!list) return;
    var files = (data && data.files) || [];
    list.textContent = "";
    if (summary) {
      summary.textContent = files.length
        ? files.length + " real time-synced LRC file" + (files.length === 1 ? "" : "s") + " from the vault. Download any file to use in your own player."
        : "No LRC files in the vault yet.";
    }
    files.forEach(function (f) {
      var row = document.createElement("div");
      row.className = "lyrics-row";
      row.innerHTML =
        '<div class="lyrics-meta"><b>' + esc(f.title) + "</b><span>" + esc(f.artist) +
        (f.album ? " · " + esc(f.album) : "") + "</span></div>";
      var link = document.createElement("a");
      link.className = "lyrics-download";
      link.href = f.url;
      link.download = f.file;
      link.setAttribute("aria-label", "Download " + f.title + " LRC");
      link.innerHTML = '<i class="fas fa-download" aria-hidden="true"></i> LRC';
      row.appendChild(link);
      list.appendChild(row);
    });
  }
  function load() {
    if (loaded) return;
    loaded = true;
    fetch("/lyrics-manifest.json", { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : { files: [] }; })
      .then(render)
      .catch(function () { render({ files: [] }); });
  }
  function maybeLoad() {
    var page = el("page-section-lyrics");
    if (page && page.classList.contains("active")) load();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", maybeLoad);
  else maybeLoad();
  window.addEventListener("thw:pagechange", maybeLoad);
})();

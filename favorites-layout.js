/* Grid/Compact switch for the Favorites panel on your own and other profiles.
   The choice is saved locally and reapplied every time a profile renders. */
(function () {
  "use strict";

  var KEY = "favLayout";
  var seen = new WeakSet();
  var mode = "compact";
  try { mode = (window.wrldPlayerSettings && window.wrldPlayerSettings.get(KEY)) || "compact"; } catch (e) {}

  function grids() {
    var out = [];
    ["pvFavGrid", "favGrid", "pv2Fav"].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) out.push(el);
    });
    Array.prototype.forEach.call(document.querySelectorAll(".cmp-fav-grid"), function (el) {
      if (out.indexOf(el) === -1) out.push(el);
    });
    return out;
  }

  function apply() {
    grids().forEach(function (g) {
      g.classList.toggle("fav-compact", mode === "compact");
      var card = g.closest(".cmp-sec-card") || g.parentElement;
      var btn = card && card.querySelector(".fav-layout-btn");
      if (btn) {
        var label = mode === "compact" ? "Grid" : "Compact";
        var pressed = mode === "compact" ? "true" : "false";
        if (btn.textContent !== label) btn.textContent = label;
        if (btn.getAttribute("aria-pressed") !== pressed) btn.setAttribute("aria-pressed", pressed);
      }
    });
  }

  function mount() {
    var panels = Array.prototype.slice.call(document.querySelectorAll('.cmp-sec-card[data-pnl="favorites"]'));
    Array.prototype.forEach.call(document.querySelectorAll(".cmp-sec-title, .pv2-card-h"), function (title) {
      var text = title.textContent || "";
      if (text.indexOf("favorites") < 0 && text.indexOf("Favorites") < 0 &&
          text.indexOf("favourites") < 0 && text.indexOf("Favourites") < 0) return;
      var card = title.closest(".cmp-sec-card, .pv2-card");
      if (!card || seen.has(title) || card.querySelector(".fav-layout-btn")) return;
      seen.add(title);
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "fav-layout-btn";
      btn.setAttribute("aria-pressed", "false");
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        mode = mode === "compact" ? "grid" : "compact";
        try { window.wrldPlayerSettings.set(KEY, mode); } catch (err) {}
        apply();
      });
      title.appendChild(btn);
      panels.push(card);
    });
    apply();
  }

  if (document.readyState !== "loading") mount();
  else document.addEventListener("DOMContentLoaded", mount);
  /* The old observer called mount() - two whole-document querySelectorAll
     scans - on EVERY inserted node, including the virtual playlist rows added
     on each scroll frame. Only react to nodes that could contain a Favorites
     panel, and coalesce a burst into one frame. */
  if (typeof MutationObserver === "function") {
    var FAV_SEL = '.cmp-sec-card[data-pnl="favorites"], .cmp-sec-title, .pv2-card-h';
    function favRelevant(node) {
      if (!node || node.nodeType !== 1) return false;
      if (node.id === "profilePageBody") return true;
      if (node.matches && node.matches(FAV_SEL)) return true;
      /* The virtualised playlist inserts rows on every scroll frame. They can
         never contain a Favorites panel, so skip the selector scan entirely. */
      var cls = node.className;
      if (typeof cls === "string" &&
          /(?:playlist-item|queue-item|bm-el|th-blob|vault-release-card)/.test(cls)) return false;
      return !!(node.querySelector && node.querySelector(FAV_SEL));
    }
    var mountQueued = false;
    new MutationObserver(function (records) {
      if (mountQueued || document.hidden) return;
      for (var i = 0; i < records.length; i++) {
        var added = records[i].addedNodes;
        for (var j = 0; j < added.length; j++) {
          if (favRelevant(added[j])) {
            mountQueued = true;
            requestAnimationFrame(function () { mountQueued = false; mount(); });
            return;
          }
        }
      }
    }).observe(document.body, { childList: true, subtree: true });
  }
})();

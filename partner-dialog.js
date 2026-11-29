/* Partnership dialog.
 *
 * Asking somebody to work with you should not send them to a page about a
 * company they will never meet. The footer and the More menu used to open the
 * G.O.A.T Studios partner page; now they open this short invitation to get in
 * touch with the maker directly. The partner page still exists for deep links,
 * it just is not where those two controls lead.
 */
(function () {
  "use strict";

  var overlay = document.getElementById("partner-dialog");
  if (!overlay || window.__thwPartnerDialog) return;
  window.__thwPartnerDialog = true;

  var closeBtn = document.getElementById("partner-dialog-close");
  var locked = false;

  function open() {
    if (overlay.classList.contains("open")) return;
    overlay.classList.add("open");
    overlay.style.display = "";
    try { if (typeof window._lockScroll === "function") { window._lockScroll(); locked = true; } } catch (e) {}
    if (closeBtn) { try { closeBtn.focus(); } catch (e) {} }
  }

  function close() {
    if (!overlay.classList.contains("open")) return;
    overlay.classList.remove("open");
    overlay.style.display = "none";
    if (locked) {
      try { if (typeof window._unlockScroll === "function") window._unlockScroll(); } catch (e) {}
      locked = false;
    }
  }

  window.openPartnerDialog = open;
  window.closePartnerDialog = close;

  if (closeBtn) closeBtn.addEventListener("click", close);
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) close();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && overlay.classList.contains("open")) {
      e.preventDefault();
      close();
    }
  });

  function closeMoreMenuSafely() {
    try { if (typeof window.closeMoreMenu === "function") window.closeMoreMenu(); } catch (e) {}
  }

  /* The footer link is a real link, and account.js routes every footer link
     through the SPA. Catch this one in the capture phase so the partner page
     never opens underneath the dialog. */
  document.addEventListener("click", function (e) {
    var link = e.target && e.target.closest ? e.target.closest("[data-partner-dialog]") : null;
    if (!link) return;
    e.preventDefault();
    e.stopPropagation();
    closeMoreMenuSafely();
    open();
  }, true);
})();

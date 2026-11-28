/* Discord-style live banner for people who are signed in on this tab.
   The realtime socket already emits thw:notification when a notification is
   created for this uid. This turns the relevant ones into a corner banner with
   the sender's actual words - nothing generated. */
(function () {
  "use strict";

  var ICONS = {
    reply: "fa-comment", comment_reply: "fa-comment", wanted_reply: "fa-fire",
    mention: "fa-at", dm_mention: "fa-at", dm_message: "fa-comment-dots",
    song_comment: "fa-music",
  };
  var TITLES = {
    reply: "New reply", comment_reply: "Comment reply", wanted_reply: "Wanted Vault reply",
    mention: "Mention", dm_mention: "Mention", dm_message: "New message",
    song_comment: "Song comment",
  };
  var queue = [], showing = false;

  function allowed(detail) {
    if (!detail || !detail.notification) return false;
    var n = detail.notification;
    var type = String(n.type || "");
    if (!/reply|mention|dm_message|song_comment/.test(type)) return false;
    if (window.thwNotifAppAllows && !window.thwNotifAppAllows(n)) return false;
    return true;
  }

  function show(detail) {
    var n = detail.notification || {};
    var type = String(n.type || "");
    var text = window.thwNotifAppPreview
      ? window.thwNotifAppPreview(n, n.message || "")
      : String(n.message || "");
    var host = document.getElementById("thwLiveBanner");
    if (!host) {
      host = document.createElement("div");
      host.id = "thwLiveBanner";
      host.className = "thw-live-banner";
      document.body.appendChild(host);
    }
    host.innerHTML =
      '<span class="thw-lb-ico"><i class="fas ' + (ICONS[type] || "fa-bell") + '"></i></span>' +
      '<span class="thw-lb-text"><b>' + (TITLES[type] || "Notification") + '</b>' +
      '<span>' + (n.actor ? escapeHtml(n.actor) + " — " : "") + escapeHtml(text) + '</span></span>' +
      '<button type="button" class="thw-lb-x" aria-label="Dismiss"><i class="fas fa-xmark"></i></button>';
    host.classList.add("show");
    host.querySelector(".thw-lb-x").onclick = hide;
    if (showing) clearTimeout(showing);
    showing = setTimeout(hide, 6500);
  }
  function hide() {
    var host = document.getElementById("thwLiveBanner");
    if (host) host.classList.remove("show");
    showing = null;
    if (queue.length) show(queue.shift());
  }
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  window.addEventListener("thw:notification", function (e) {
    if (!allowed(e.detail)) return;
    if (!document.getElementById("thwLiveBanner") || !showing) show(e.detail);
    else queue.push(e.detail);
  });
})();

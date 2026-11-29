/* Discord-style live banner for people who are signed in on this tab.
   The realtime socket already emits thw:notification when a notification is
   created for this uid. This turns the relevant ones into a corner popup that
   shows who sent it, when it arrived, what they said and where it came from -
   all real data, nothing invented. */
(function () {
  "use strict";

  var TYPES = {
    reply: { title: "New reply", cat: "Community", ico: "fa-comment" },
    mention: { title: "Mention", cat: "Community", ico: "fa-at" },
    comment_reply: { title: "Comment reply", cat: "Song Comments", ico: "fa-comment" },
    song_comment: { title: "Song comment", cat: "Song Comments", ico: "fa-music" },
    wanted: { title: "Wanted Vault", cat: "Wanted Vault", ico: "fa-fire" },
    wanted_reply: { title: "Wanted Vault reply", cat: "Wanted Vault", ico: "fa-fire" },
    suggestion: { title: "Suggestion", cat: "Suggestions", ico: "fa-lightbulb" },
    dm_message: { title: "New message", cat: "Direct Message", ico: "fa-comment-dots" },
    dm_mention: { title: "Mention", cat: "Direct Message", ico: "fa-at" },
  };

  var queue = [], showing = false;
  var avatars = Object.create(null);

  function allowed(detail) {
    if (!detail || !detail.notification) return false;
    var n = detail.notification;
    if (!TYPES[String(n.type || "")]) return false;
    if (window.thwNotifAppAllows && !window.thwNotifAppAllows(n)) return false;
    return true;
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function clock() {
    try { return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
    catch (e) { return ""; }
  }

  /* The notification itself carries the actor's name and uid but not a picture.
     Fetch the real profile avatar once per uid, then reuse it. Until it arrives
     the shell shows the person's initial, which is honest and never a guess at
     an image. */
  function paintAvatar(host, uid, name) {
    var box = host.querySelector(".thw-lb-pfp");
    if (!box) return;
    var initial = escapeHtml(String(name || "Member").trim().charAt(0) || "?").toUpperCase();
    function apply(url) {
      if (!box.isConnected) return;
      box.innerHTML = url
        ? '<img src="' + escapeHtml(url) + '" alt="" decoding="async">'
        : '<span>' + initial + '</span>';
    }
    if (!uid) { apply(""); return; }
    if (Object.prototype.hasOwnProperty.call(avatars, uid)) { apply(avatars[uid]); return; }
    apply("");
    fetch("/api/profile?user=" + encodeURIComponent(uid) + "&head=1", { credentials: "same-origin" })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var url = (d && d.avatar) || "";
        avatars[uid] = url;
        apply(url);
        var nameEl = host.querySelector(".thw-lb-user");
        if (nameEl && d && d.name) nameEl.textContent = String(d.name);
      })
      .catch(function () { avatars[uid] = ""; });
  }

  function show(detail) {
    var n = detail.notification || {};
    var meta = TYPES[String(n.type || "")] || { title: "Notification", cat: "", ico: "fa-bell" };
    var text = window.thwNotifAppPreview
      ? window.thwNotifAppPreview(n, n.message || "")
      : String(n.message || "");
    var rawActor = String(n.actor || "Member");
    var actor = escapeHtml(rawActor);
    var host = document.getElementById("thwLiveBanner");
    if (!host) {
      host = document.createElement("div");
      host.id = "thwLiveBanner";
      host.className = "thw-live-banner";
      document.body.appendChild(host);
    }
    host.innerHTML =
      '<span class="thw-lb-pfp"><span>' + escapeHtml(rawActor.charAt(0) || "?") + '</span></span>' +
      '<span class="thw-lb-text">' +
        '<span class="thw-lb-meta"><b class="thw-lb-user">' + actor + '</b>' +
        '<span class="thw-lb-cat"><i class="fas ' + meta.ico + '" aria-hidden="true"></i> ' + escapeHtml(meta.cat) + '</span>' +
        '<time class="thw-lb-time">' + escapeHtml(clock()) + '</time></span>' +
        '<span class="thw-lb-title">' + escapeHtml(meta.title) + '</span>' +
        '<span class="thw-lb-msg">' + escapeHtml(text) + '</span>' +
      '</span>' +
      '<button type="button" class="thw-lb-x" aria-label="Dismiss"><i class="fas fa-xmark" aria-hidden="true"></i></button>';
    host.classList.add("show");
    paintAvatar(host, n.actor_uid || "", n.actor);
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

  window.addEventListener("thw:notification", function (e) {
    if (!allowed(e.detail)) return;
    if (!document.getElementById("thwLiveBanner") || !showing) show(e.detail);
    else queue.push(e.detail);
  });
})();

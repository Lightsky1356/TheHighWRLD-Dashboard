/* Desktop & mobile notification panel in Settings.
   Every switch is read by the in-site notification list, so it changes what
   actually appears in the bell. The test button sends a real push through the
   same /api/push-test endpoint the push panel uses. */
(function () {
  "use strict";

  var NS = "notifApp";
  var DEFAULTS = {
    show: true,
    messages: false,
    announcements: true,
    wantedReplies: true,
    suggestions: true,
    commentReplies: true,
    mentions: true,
    upvotes: true,
    friendRequests: true,
    songComments: true,
    suggestionCards: true,
  };
  var KEYS = ["show", "messages", "announcements", "wantedReplies", "suggestions", "commentReplies", "mentions", "upvotes", "friendRequests", "songComments"];
  /* Every per-category preference lives on the account. A guest cannot reply,
     message, comment or vote, so none of these switches can do anything until
     they sign in - they are shown disabled rather than pretending to work. */
  var ACCOUNT_ONLY = ["messages", "announcements", "wantedReplies", "suggestions", "commentReplies", "mentions", "upvotes", "friendRequests", "songComments"];
  var CATEGORY_MAP = {
    messages: ["message", "reply", "dm", "chat", "direct_message"],
    announcements: ["announcement", "news"],
    wantedReplies: ["wanted_reply", "wanted"],
    suggestions: ["suggestion"],
    commentReplies: ["comment_reply", "comment"],
    mentions: ["mention"],
    upvotes: ["upvote", "vote"],
    friendRequests: ["friend_request", "friend_accepted", "follow"],
    songComments: ["song_comment"],
  };

  function get(k) {
    try {
      var s = window.wrldPlayerSettings && window.wrldPlayerSettings.get(NS);
      if (s && typeof s === "object" && s[k] !== undefined) return s[k] !== false;
    } catch (e) {}
    return DEFAULTS[k];
  }
  function set(k, v) {
    try {
      var s = window.wrldPlayerSettings && window.wrldPlayerSettings.get(NS);
      s = s && typeof s === "object" ? s : {};
      s[k] = !!v;
      window.wrldPlayerSettings.set(NS, s);
    } catch (e) {}
    try { window.dispatchEvent(new CustomEvent("thw:notif-app-changed")); } catch (e) {}
  }

  /* Message replies and mentions always show the sender's own words when their
     preview setting is on. The bell uses this; it never manufactures text. */
  window.thwNotifAppPreview = function (item, text) {
    if (!item) return String(text || "");
    var type = String(item.type || "").toLowerCase();
    var isChat = /^(reply|comment_reply|wanted_reply|mention|dm_mention|dm_message)$/.test(type);
    if (!isChat) return String(text || "");
    var previews = true;
    try {
      var s = window.wrldPlayerSettings && window.wrldPlayerSettings.get(NS);
      if (s && s.messagePreviews === false) previews = false;
    } catch (e) {}
    return previews ? String(text || item.message || "") : String(item.message || text || "");
  };

  /* The bell panel uses this to decide whether an item reaches the user. */
  window.thwNotifAppAllows = function (item) {
    if (!get("show")) return false;
    var type = String((item && (item.type || item.category || item.kind)) || "").toLowerCase();
    if (!type) return true;
    for (var key in CATEGORY_MAP) {
      if (!Object.prototype.hasOwnProperty.call(CATEGORY_MAP, key)) continue;
      var names = CATEGORY_MAP[key];
      for (var i = 0; i < names.length; i++) {
        if (type === names[i] || type.indexOf(names[i]) === 0) return get(key);
      }
    }
    return true;
  };

  function blocked() {
    try { return typeof Notification === "function" && Notification.permission === "denied"; } catch (e) { return false; }
  }

  function signedIn() {
    try { return !!localStorage.getItem("wantedAuthUser"); } catch (e) { return false; }
  }

  function paint() {
    KEYS.forEach(function (k) {
      var el = document.getElementById("notifApp-" + k);
      if (el) {
        var on = get(k);
        el.checked = on;
        if (el.closest(".toggle-row")) el.closest(".toggle-row").classList.toggle("is-off", !on);
      }
    });
    var body = document.querySelector(".app-notif-body");
    if (body) body.dataset.off = get("show") ? "false" : "true";
    var pill = document.getElementById("notifAppPill");
    if (pill) {
      var on = get("show");
      pill.textContent = on ? "Notifications On" : "Notifications Disabled";
      pill.className = "thw-push-pill " + (on ? "" : "thw-push-pill--off");
    }
    var warn = document.getElementById("notifAppBlocked");
    if (warn) warn.hidden = !blocked();
    var test = document.getElementById("notifAppTest");
    if (test) test.disabled = !get("show");
    var guest = !signedIn();
    ACCOUNT_ONLY.forEach(function (k) {
      var el = document.getElementById("notifApp-" + k);
      if (el) {
        el.disabled = guest;
        if (el.closest(".toggle-row")) el.closest(".toggle-row").classList.toggle("is-disabled", guest);
      }
    });
    var note = document.getElementById("notifAppGuestNote");
    if (note) note.hidden = !guest;
  }

  /* In the desktop shell Rust injects thwNotifyNative, which raises a real
     Windows toast. On the web it is absent and the paths below are used. */
  function nativeNotice(payload) {
    try {
      if (typeof window.thwNotifyNative === "function") {
        window.thwNotifyNative(
          payload.title || "TheHighWRLD Dashboard",
          payload.body || "Test notification. If you can read this, notifications are working."
        );
        return true;
      }
    } catch (e) {}
    return false;
  }

  /* Guest delivery: the page itself shows the notification, so anyone can
     press the button without an account or a push subscription. */
  function showLocal(payload) {
    if (nativeNotice(payload)) return;
    try {
      if (navigator.serviceWorker) {
        navigator.serviceWorker.ready.then(function (reg) {
          if (reg.showNotification) reg.showNotification(payload.title, { body: payload.body, tag: "thw-test" });
          else fallback(payload);
        }).catch(function () { fallback(payload); });
        return;
      }
    } catch (e) {}
    fallback(payload);
  }
  function fallback(payload) {
    try { if (typeof Notification === "function" && Notification.permission === "granted") {
      new Notification(payload.title, { body: payload.body });
      return;
    } } catch (e) {}
    if (window.showToast) window.showToast(payload.title + " — " + payload.body, "info", 3600);
  }

  /* A real push, sent to this account's subscribed devices. */
  function sendTest(btn) {
    if (!btn || btn.disabled) return;
    var old = btn.textContent;
    btn.disabled = true;
    btn.textContent = "Sending…";
    fetch("/api/push-test", {
      method: "POST",
      cache: "no-store",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    })
      .then(function (r) { return r.json().catch(function () { return { ok: false, error: "http_" + r.status }; }); })
      .then(function (d) {
        if (d && d.skipped) return "Just tested — give it a moment.";
        if (d && d.ok && d.sent) {
          nativeNotice({ title: "TheHighWRLD Dashboard", body: "Test notification. If you can read this, push is working." });
          return "Test push sent to this device.";
        }
        /* Signed in with no subscription, or signed out: the page shows exactly
           one local notification so the button always does something visible. */
        if (d && d.ok) {
          showLocal(d);
          return d.guest
            ? "Test notification sent to this browser — no sign-in needed."
            : "Test notification sent to this browser.";
        }
        return "Test push could not be sent" + (d && d.error ? ": " + d.error : "") + ".";
      })
      .catch(function (e) { return "Test push failed: " + (e && e.message ? e.message : "network error"); })
      .then(function (msg) {
        btn.disabled = false;
        btn.textContent = old;
        if (window.showToast) window.showToast(msg, "info", 3600);
        var note = document.getElementById("notifAppTestNote");
        if (note) note.textContent = msg;
      });
  }

  function bind() {
    KEYS.forEach(function (k) {
      var el = document.getElementById("notifApp-" + k);
      if (!el || el.dataset.bound) return;
      el.dataset.bound = "1";
      el.addEventListener("change", function () {
        set(k, this.checked);
        paint();
      });
    });
    var test = document.getElementById("notifAppTest");
    if (test && !test.dataset.bound) {
      test.dataset.bound = "1";
      test.addEventListener("click", function () { sendTest(test); });
    }
  }

  function mount() {
    var host = document.getElementById("notifAppBlock");
    if (!host || host.dataset.bound) return;
    host.dataset.bound = "1";
    bind();
    paint();
  }

  if (document.readyState !== "loading") mount();
  else document.addEventListener("DOMContentLoaded", mount);
  /* Once the notification block is bound there is nothing left to watch, so
     stop observing instead of waking on every playlist row insertion. */
  if (typeof MutationObserver === "function") {
    var notifObserver = new MutationObserver(function () {
      mount();
      var host = document.getElementById("notifAppBlock");
      if (host && host.dataset.bound && notifObserver) {
        notifObserver.disconnect();
        notifObserver = null;
      }
    });
    notifObserver.observe(document.body, { childList: true, subtree: true });
  }
  window.addEventListener("thw:notif-app-changed", paint);
})();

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
    suggestionCards: true,
  };
  var KEYS = ["show", "messages"];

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

  /* The bell panel uses this to decide whether an item reaches the user. */
  window.thwNotifAppAllows = function (item) {
    if (!get("show")) return false;
    var type = String((item && (item.type || item.category || item.kind)) || "").toLowerCase();
    if (!type) return true;
    if (/message|reply|dm|chat/.test(type)) return get("messages");
    return true;
  };

  function blocked() {
    try { return typeof Notification === "function" && Notification.permission === "denied"; } catch (e) { return false; }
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
  }

  /* Guest delivery: the page itself shows the notification, so anyone can
     press the button without an account or a push subscription. */
  function showLocal(payload) {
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
        if (d && d.ok && d.sent) return "Test push sent to this device.";
        if (d && d.ok && d.guest) {
          showLocal(d);
          return "Test notification sent to this browser — no sign-in needed.";
        }
        if (d && d.skipped) return "Just tested — give it a moment.";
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
  if (typeof MutationObserver === "function") {
    new MutationObserver(mount).observe(document.body, { childList: true, subtree: true });
  }
  window.addEventListener("thw:notif-app-changed", paint);
})();

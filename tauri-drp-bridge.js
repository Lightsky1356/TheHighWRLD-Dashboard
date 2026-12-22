/* The Rust/Tauri EXE cannot invoke app-defined IPC commands from the remote
   dashboard origin (the ACL blocks them). Tauri's event plugin is allowed, so
   this bridge speaks "drp-command" / "drp-event" over that channel and exposes
   the same API the player settings already understands. */
(function () {
  "use strict";
  if (window.highwrld) return;
  var internals = window.__TAURI_INTERNALS__;
  if (!internals || typeof internals.invoke !== "function" || typeof internals.transformCallback !== "function") return;

  var callbacks = [];
  var pending = {};
  var seq = 1;
  var lastStatus = "";

  function push(payload) {
    callbacks.forEach(function (cb) { try { cb(payload); } catch (e) {} });
  }

  function request(action, args) {
    return new Promise(function (resolve, reject) {
      var id = seq++;
      pending[id] = { resolve: resolve, reject: reject };
      internals.invoke("plugin:event|emit", {
        event: "drp-command",
        payload: { id: id, action: action, args: args || {} }
      }).catch(function (e) {
        delete pending[id];
        push({ type: "error", message: String((e && e.message) || e) });
        reject(e);
      });
    });
  }

  try {
    internals.invoke("plugin:event|listen", {
      event: "drp-event",
      target: { kind: "Any" },
      handler: internals.transformCallback(function (event) {
        var p = event && event.payload;
        if (typeof p === "string") {
          try { p = JSON.parse(p); } catch (e) { return; }
        }
        if (!p) return;
        if (p.id && pending[p.id]) {
          var q = pending[p.id];
          delete pending[p.id];
          if (p.ok) q.resolve(p.result);
          else q.reject(new Error(String(p.error || "Discord Rich Presence failed")));
          return;
        }
        push(p);
      })
    }).catch(function () {});
  } catch (e) {}

  try {
    window.highwrld = {
      getStatus: function () { return request("status"); },
      setEnabled: function (v) { return request("setEnabled", { enabled: !!v }); },
      setActivity: function (a) { return request("setActivity", { activity: a || {} }); },
      clearActivity: function () { return request("clear"); },
      /* The desktop build also mirrors these two settings. Without them the
         settings panel throws before it ever starts presence reporting. */
      getKeyboardShortcutsEnabled: function () {
        var s = {};
        try { s = JSON.parse(localStorage.getItem("wrldPlayerSettings") || "{}"); } catch (e) {}
        return Promise.resolve({ enabled: s.keyboardShortcuts !== false });
      },
      setKeyboardShortcutsEnabled: function (v) {
        var s = {};
        try { s = JSON.parse(localStorage.getItem("wrldPlayerSettings") || "{}"); } catch (e) {}
        s.keyboardShortcuts = !!v;
        try { localStorage.setItem("wrldPlayerSettings", JSON.stringify(s)); } catch (e) {}
        return Promise.resolve({ enabled: !!v });
      },
      onStatus: function (cb) { if (typeof cb === "function") callbacks.push(cb); },
      onDrpEvent: function (cb) { if (typeof cb === "function") callbacks.push(cb); }
    };
    document.documentElement.classList.add("is-desktop-app");

    /* Push status changes into the same event shape the Electron build used. */
    setInterval(function () {
      if (!callbacks.length || document.hidden) return;
      request("status").then(function (status) {
        var sig = JSON.stringify(status || {});
        if (sig === lastStatus) return;
        lastStatus = sig;
        push({ type: "status", status: status || {} });
      }).catch(function () {});
    }, 2000);
  } catch (e) {}
})();

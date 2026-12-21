/* The Rust/Tauri EXE exposes Tauri IPC, not Electron's window.highwrld object.
   This adapter gives the player settings the same API it already understands,
   so Discord Rich Presence can be turned on from the real desktop app. */
(function () {
  "use strict";
  if (window.highwrld) return;
  var internals = window.__TAURI_INTERNALS__;
  if (!internals || typeof internals.invoke !== "function") return;
  var invoke = internals.invoke.bind(internals);
  var callbacks = [];
  var last = "";
  function call(cmd, args) {
    return invoke(cmd, args).catch(function (e) {
      var msg = (e && e.message) ? String(e.message) : String(e);
      callbacks.forEach(function (cb) { try { cb({ type: "error", message: msg }); } catch (_) {} });
      return Promise.reject(e);
    });
  }
  try {
    window.highwrld = {
      getStatus: function () { return call("drp_status"); },
      setEnabled: function (v) { return call("drp_set_enabled", { enabled: !!v }); },
      setActivity: function (a) { return call("drp_set_activity", { activity: a || {} }); },
      clearActivity: function () { return call("drp_clear"); },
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
      onStatus: function (cb) {
        if (typeof cb !== "function") return;
        callbacks.push(cb);
      },
      onDrpEvent: function (cb) {
        if (typeof cb !== "function") return;
        callbacks.push(cb);
      }
    };
    document.documentElement.classList.add("is-desktop-app");
    /* The Rust side owns the connection. Push status changes into the same
       event shape the Electron build reports, without hammering IPC. */
    setInterval(function () {
      if (!callbacks.length || document.hidden) return;
      invoke("drp_status").then(function (status) {
        var sig = JSON.stringify(status || {});
        if (sig === last) return;
        last = sig;
        callbacks.forEach(function (cb) {
          try { cb({ type: "status", status: status || {} }); } catch (e) {}
        });
      }).catch(function () {});
    }, 2000);
  } catch (e) {}
})();

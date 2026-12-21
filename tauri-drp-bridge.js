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
  try {
    window.highwrld = {
      getStatus: function () { return invoke("drp_status"); },
      setEnabled: function (v) { return invoke("drp_set_enabled", { enabled: !!v }); },
      setActivity: function (a) { return invoke("drp_set_activity", { activity: a || {} }); },
      clearActivity: function () { return invoke("drp_clear"); },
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

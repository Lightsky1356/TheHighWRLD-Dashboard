/* Optional Rust/WebAssembly accelerator for synced lyrics.
 *
 * The Rust module only computes which real LRC timestamp is active and how far
 * through that line the audio is. It receives no lyric text and invents no
 * timings. Every caller falls back to the identical JavaScript calculation
 * when WebAssembly is unavailable or the fetch fails, so the site keeps working
 * exactly as before.
 */
(function () {
  "use strict";
  var instance = null, times = null, capacity = 0, failed = false;

  function jsState(stamps, current) {
    var idx = -1;
    for (var i = 0; i < stamps.length; i++) {
      if (stamps[i] <= current + 0.12) idx = i; else break;
    }
    var start = idx >= 0 ? stamps[idx] : 0;
    var end = idx >= 0 && idx + 1 < stamps.length ? stamps[idx + 1] : start + 4;
    var fill = idx < 0 ? 0 : Math.max(0, Math.min(1, (current - start) / Math.max(0.2, end - start)));
    return { index: idx, fill: fill, rust: false };
  }

  function load() {
    if (failed || instance) return Promise.resolve(!!instance);
    if (typeof fetch !== "function" || typeof WebAssembly === "undefined") {
      failed = true;
      return Promise.resolve(false);
    }
    return fetch("./thw-lyrics.wasm?v=thw-v1", { cache: "force-cache" })
      .then(function (response) {
        if (!response.ok) throw new Error("wasm status " + response.status);
        return response.arrayBuffer();
      })
      .then(function (bytes) { return WebAssembly.instantiate(bytes, {}); })
      .then(function (result) {
        instance = result.instance;
        capacity = instance.exports.thw_capacity() | 0;
        var ptr = instance.exports.thw_times_ptr() | 0;
        times = new Float64Array(instance.exports.memory.buffer, ptr, capacity);
        return true;
      })
      .catch(function () { failed = true; return false; });
  }

  function compute(stamps, current) {
    if (!instance || !times || !stamps || !stamps.length || stamps.length > capacity) {
      return jsState(stamps || [], current);
    }
    try {
      for (var i = 0; i < stamps.length; i++) times[i] = stamps[i];
      var idx = instance.exports.thw_active_line(stamps.length, current) | 0;
      var fill = instance.exports.thw_line_fill(stamps.length, current);
      if (!isFinite(fill)) return jsState(stamps, current);
      return { index: idx, fill: fill, rust: true };
    } catch (e) {
      return jsState(stamps, current);
    }
  }

  window.thwLyrics = {
    load: load,
    compute: compute,
    usingRust: function () { return !!instance; }
  };

  load();
})();

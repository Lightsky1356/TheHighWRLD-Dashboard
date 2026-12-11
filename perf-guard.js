/* Keeps the site smooth on weak devices without stripping the look from
   fast ones. A short frame sample after load (plus low-core/low-memory and
   reduced-motion hints) switches on perf-lite.css. The choice sticks for the
   session so a member never sees the visual mode flip back and forth. */
(function () {
  "use strict";
  var KEY = "thw_perf_lite";
  function enable() {
    document.documentElement.classList.add("perf-lite");
    try { localStorage.setItem(KEY, "1"); } catch (e) {}
  }
  /* No-lag rendering is the default. Set thw_perf_lite to "0" to opt back
     into full glass and ambient effects on a powerful machine. */
  try {
    if (localStorage.getItem(KEY) !== "0") {
      document.documentElement.classList.add("perf-lite");
      localStorage.setItem(KEY, "1");
      return;
    }
  } catch (e) {
    document.documentElement.classList.add("perf-lite");
    return;
  }
  try {
    var weak = (navigator.hardwareConcurrency || 8) <= 4 ||
      (navigator.deviceMemory || 8) <= 4 ||
      (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    if (weak) { enable(); return; }
  } catch (e) {}

  function sample() {
    var start = performance.now(), last = 0, frames = 0, slow = 0;
    function tick(now) {
      if (last && now - last > 24) slow++;
      last = now; frames++;
      if (now - start < 2200 && frames < 120) { requestAnimationFrame(tick); return; }
      /* A busy machine or a heavy page shows up here even when the hardware
         looks strong. Drop the expensive glass/blur before it feels laggy. */
      if (frames > 25 && slow / frames > 0.12) enable();
    }
    requestAnimationFrame(tick);
  }
  /* The load sample can miss a busy spell later (a long decode, a big modal,
     a slow tab). Watch continuously and engage lightweight rendering as soon
     as frames stay slow, without waiting for the next reload. */
  function watchdog() {
    var last = 0, slow = 0;
    function tick(now) {
      if (document.hidden) { last = 0; slow = 0; requestAnimationFrame(tick); return; }
      if (last) {
        slow = (now - last > 40) ? slow + 1 : 0;
        if (slow >= 3) { enable(); return; }
      }
      last = now;
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  if (document.readyState === "complete") setTimeout(sample, 300);
  else window.addEventListener("load", function () { setTimeout(sample, 300); }, { once: true });
  watchdog();
})();

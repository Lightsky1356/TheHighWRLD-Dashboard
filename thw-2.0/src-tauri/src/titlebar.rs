//! A compact browser-like title bar injected into the live dashboard.
//!
//! The window itself is frameless so there is only one title bar. The bar is
//! drawn on top of the site; the site's own fixed header is moved down by the
//! same 39px, leaving the player and every other feature untouched.

/// Idempotent script: safe to run again after a reload or a re-navigation.
pub fn script() -> &'static str {
    r#"(function(){
  function install() {
  if (document.getElementById('thw-exe-bar')) return true;
  if (!document.head || !document.body) return false;
  var bar = document.createElement('div');
  bar.id = 'thw-exe-bar';
  bar.innerHTML =
    '<div class="thw-tb-left">' +
      '<button data-a="win_back" aria-label="Back" title="Back"><svg viewBox="0 0 24 24"><path d="M15 18l-6-6 6-6"/></svg></button>' +
      '<button data-a="win_forward" aria-label="Forward" title="Forward"><svg viewBox="0 0 24 24"><path d="M9 18l6-6-6-6"/></svg></button>' +
      '<button data-a="win_reload" aria-label="Reload" title="Reload"><svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg></button>' +
      '<img id="thw-tb-cover" class="thw-tb-cover" alt="" src="./Juice-WRLD.png">' +
      '<span id="thw-tb-track" class="thw-tb-track"></span>' +
    '</div>' +
    '<div class="thw-tb-drag" data-tauri-drag-region="deep"></div>' +
    '<div class="thw-tb-right">' +
      '<button data-a="win-minimize" aria-label="Minimize" title="Minimize"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>' +
      '<button data-a="win-maximize" aria-label="Maximize" title="Maximize"><svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1"/></svg></button>' +
      '<button data-a="win-close" aria-label="Close to tray" title="Close to tray"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
    '</div>';

  var st = document.createElement('style');
  st.id = 'thw-exe-style';
  st.textContent =
    ':root{--thw-titlebar:39px;--nav-offset:calc(72px + 39px)}' +
    '@media(max-width:767px){:root{--nav-offset:calc(128px + 39px)}}' +
    'body{padding-top:39px!important}' +
    'html.is-desktop nav{top:39px!important}' +
    '#app-breadcrumb{top:84px!important}' +
    '.online-now{top:79px!important}' +
    '.thw-live-banner{top:95px!important}' +
    '#thw-exe-bar{position:fixed;top:0;left:0;right:0;height:39px;z-index:2147483647;display:flex;align-items:center;gap:8px;padding:0 8px;background:#050505;user-select:none;box-sizing:border-box}' +
    /* Overlays must sit under the bar; their top controls move below it. */
    'html.is-desktop .dpl-top{padding-top:53px!important}' +
    'html.is-desktop .dpl-more{top:49px!important}' +
    'html.is-desktop .dpl-reveal,html.is-desktop .dpl-more-collapsed{top:53px!important}' +
    'html.is-desktop #lyrics-modal .lyrics-modal-card{padding-top:55px!important;height:calc(100dvh - 39px)!important}' +
    'html.is-desktop #queue-side{top:39px!important}' +
    'html.is-desktop #song-comments-panel{top:39px!important}' +
    'html.is-desktop #song-comments-panel{top:39px!important}' +
    '.thw-tb-left,.thw-tb-right{display:flex;align-items:center;gap:2px}' +
    '.thw-tb-drag{flex:1;height:100%;min-width:12px}' +
    '#thw-exe-bar button{width:32px;height:27px;display:grid;place-items:center;box-sizing:border-box;border:0;border-radius:5px;background:transparent;color:#b8b8bd;cursor:pointer;padding:0}' +
    '#thw-exe-bar button:hover{background:rgba(255,255,255,.10);color:#fff}' +
    '#thw-exe-bar svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}' +
    '.thw-tb-cover{width:20px;height:20px;margin-left:8px;border-radius:4px;object-fit:cover;flex-shrink:0;background:#1a1a1f}' +
    '.thw-tb-track{margin-left:8px;max-width:420px;overflow:hidden;white-space:nowrap;color:#8f8f96;font:11px system-ui}';

  document.head.appendChild(st);
  document.documentElement.classList.add('is-desktop');
  /* The site already hides its bookmark hint for Electron-style shells. */
  document.documentElement.classList.add('is-electron');
  (document.body || document.documentElement).appendChild(bar);

  /* Now-playing label beside the reload button, from the site's own player. */
  function paintTrack(title, artist, cover) {
    var label = document.getElementById('thw-tb-track');
    var art = document.getElementById('thw-tb-cover');
    if (label) label.textContent = title ? (title + '  •  ' + (artist || 'Juice WRLD')) : '';
    if (art && cover) art.src = cover;
  }
  function syncTrack() {
    var a = document.getElementById('track-title');
    var b = document.getElementById('track-artist');
    var c = document.getElementById('player-cover');
    if (a && a.textContent) paintTrack(a.textContent, b && b.textContent, c && c.src);
  }
  syncTrack();
  setInterval(syncTrack, 500);
  window.addEventListener('thw:trackplaying', function (e) {
    if (e && e.detail) paintTrack(e.detail.title, e.detail.artist, e.detail.cover);
  });

  Array.prototype.forEach.call(bar.querySelectorAll('button[data-a]'), function (button) {
    button.addEventListener('click', function () {
      var action = button.getAttribute('data-a');
      /* History and reload need no IPC: run them in the page itself. */
      if (action === 'win_back') { history.back(); return; }
      if (action === 'win_forward') { history.forward(); return; }
      if (action === 'win_reload') { location.reload(); return; }
      /* Core window plugin commands are grantable on a remote origin; app
         commands are not, so the bar never invokes app-defined commands. */
      if (action === 'win-maximize') {
        bar._fullscreen = !bar._fullscreen;
        try { window.__TAURI_INTERNALS__.invoke('plugin:window|set_fullscreen', { value: bar._fullscreen }); } catch (e) {}
        return;
      }
      var core = action === 'win-minimize' ? 'plugin:window|minimize'
        : action === 'win-close' ? 'plugin:window|hide' : null;
      if (!core) return;
      try { window.__TAURI_INTERNALS__.invoke(core); } catch (e) {}
    });
  });
  return true;
  }
  if (!install()) {
    var retry = setInterval(function () {
      if (install()) clearInterval(retry);
    }, 200);
    setTimeout(function () { clearInterval(retry); }, 60000);
  }
  /* If the site rebuilds part of the DOM, put the bar back. */
  try {
    var observer = new MutationObserver(function () {
      if (!document.getElementById('thw-exe-bar')) install();
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) {}
})();"#
}

//! A compact browser-like title bar injected into the live dashboard.
//!
//! The window itself is frameless so there is only one title bar. The bar is
//! drawn on top of the site; the site's own fixed header is moved down by the
//! same 39px, leaving the player and every other feature untouched.

/// Idempotent script: safe to run again after a reload or a re-navigation.
pub fn script() -> &'static str {
    r#"(function(){
  (function installDiscordPopupBridge() {
    var api = window.__TAURI__;
    var WebviewWindow = api && api.webviewWindow && api.webviewWindow.WebviewWindow;
    if (!WebviewWindow || window.__thwDiscordPopupBridge) return;
    window.__thwDiscordPopupBridge = true;

    var originalOpen = window.open;
    var popup = null;
    var popupReady = false;
    var popupPoll = null;
    var resultNotified = false;
    function report(error) {
      console.error('Could not open Discord sign-in window:', error);
      if (typeof window.toast === 'function') {
        var detail = error && error.payload !== undefined
          ? error.payload
          : (error && error.message ? error.message : error);
        var message = detail && detail.message ? detail.message : String(detail || 'Unknown Tauri error');
        window.toast('Could not open the Discord sign-in window: ' + message, 'error');
      }
    }
    function stopSessionPoll() {
      if (popupPoll) {
        clearInterval(popupPoll);
        popupPoll = null;
      }
    }
    function notifySignedIn(provider) {
      if (resultNotified) return;
      resultNotified = true;
      stopSessionPoll();
      window.postMessage({ type: 'thw:signed-in', provider: provider || 'discord' }, location.origin);
    }
    window.__thwDiscordSignInComplete = notifySignedIn;
    function focus(win) {
      win.setFocus().catch(report);
    }
    function popupHandle(win) {
      return { focus: function () { if (popupReady) focus(win); } };
    }
    function watchForSignIn(win) {
      stopSessionPoll();
      var startedAt = Date.now();
      var closedAt = 0;
      var checking = false;
      var reportedError = false;
      function checkSession() {
        if (resultNotified) {
          stopSessionPoll();
          return;
        }
        if (popup !== win && (!closedAt || Date.now() - closedAt > 30000)) {
          stopSessionPoll();
          return;
        }
        if (Date.now() - startedAt > 600000) {
          stopSessionPoll();
          return;
        }
        if (checking) return;
        checking = true;
        fetch('/api/auth/session', { credentials: 'same-origin', cache: 'no-store' })
          .then(function (response) {
            if (!response.ok) throw new Error('Session check returned HTTP ' + response.status);
            return response.json();
          })
          .then(function (data) {
            var user = data && (data.user || (data.uid ? data : null));
            if (user && user.uid) notifySignedIn('discord');
          })
          .catch(function (error) {
            if (!reportedError) {
              console.error('Could not check Discord sign-in status:', error);
              reportedError = true;
            }
          })
          .then(function () { checking = false; });
      }
      popupPoll = setInterval(checkSession, 1500);
      checkSession();
      return function () { closedAt = Date.now(); };
    }
    window.open = function (url) {
      var target;
      try {
        target = new URL(String(url), location.href);
      } catch (error) {
        return originalOpen.apply(this, arguments);
      }
      if (target.origin !== location.origin ||
          target.pathname !== '/api/discord/login' ||
          target.searchParams.get('mode') !== 'login' ||
          target.searchParams.get('popup') !== '1') {
        return originalOpen.apply(this, arguments);
      }
      if (popup) {
        if (popupReady) focus(popup);
        return popupHandle(popup);
      }

      try {
        popup = new WebviewWindow('discord-auth', {
          url: target.href,
          title: 'Sign in with Discord',
          width: 420,
          height: 600,
          center: true,
          resizable: false
        });
        var created = popup;
        popupReady = false;
        resultNotified = false;
        var markClosed = watchForSignIn(created);
        created.once('tauri://created', function () {
          popupReady = true;
          focus(created);
        }).catch(report);
        created.once('tauri://destroyed', function () {
          markClosed();
          if (popup === created) {
            popup = null;
            popupReady = false;
          }
        }).catch(report);
        created.once('tauri://error', function (event) {
          stopSessionPoll();
          if (popup === created) {
            popup = null;
            popupReady = false;
          }
          report(event);
        }).catch(report);
        return popupHandle(created);
      } catch (error) {
        popup = null;
        popupReady = false;
        report(error);
        return null;
      }
    };
  })();

  (function bridgeDiscordPopupResult() {
    var api = window.__TAURI__;
    if (!api || !api.event || typeof api.event.listen !== 'function' ||
        typeof window.__thwDiscordSignInComplete !== 'function' ||
        window.__thwDiscordPopupResultListener) return;
    window.__thwDiscordPopupResultListener = true;
    api.event.listen('thw:signed-in', function (event) {
      var payload = event && event.payload;
      if (payload && payload.type === 'thw:signed-in') {
        window.__thwDiscordSignInComplete(payload.provider);
      }
    }).catch(function (error) {
      window.__thwDiscordPopupResultListener = false;
      console.error('Could not listen for Discord sign-in completion:', error);
    });
  })();

  function installUpdater() {
    var button = document.getElementById('thw-tb-update');
    var api = window.__TAURI__;
    var internals = window.__TAURI_INTERNALS__;
    if (!button || !internals || typeof internals.invoke !== 'function') return;

    var state = window.__thwUpdaterState;
    if (!state) {
      state = {
        status: 'idle',
        update: null,
        version: '',
        percent: null,
        errorAction: 'check',
        started: false
      };
      window.__thwUpdaterState = state;
    }

    function render() {
      var current = document.getElementById('thw-tb-update');
      if (!current) return;
      var busy = state.status === 'checking' ||
        state.status === 'downloading' ||
        state.status === 'installing';
      var label = state.status === 'checking'
        ? 'Checking...'
        : state.status === 'available'
          ? 'Update'
          : state.status === 'downloading'
            ? state.percent === null ? 'Downloading...' : state.percent + '%'
            : state.status === 'installing'
              ? 'Installing...'
              : 'Retry';
      var title = state.status === 'available'
        ? 'Version ' + state.version + ' is ready to install'
        : state.status === 'error'
          ? (state.errorAction === 'install'
            ? 'Update installation failed - click to retry'
            : 'Update check failed - click to retry')
          : state.status === 'installing'
            ? 'Installing - the app will restart'
            : 'Downloading the update';
      var path = state.status === 'checking' || state.status === 'installing'
        ? 'M12 3a9 9 0 109 9'
        : state.status === 'error'
          ? 'M4 4v5h5M20 20v-5h-5M5.5 9a7.5 7.5 0 0113-2.5M18.5 15a7.5 7.5 0 01-13 2.5'
          : 'M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-4m-4-5l-4 4m0 0l-4-4m4 4V4';

      current.hidden = state.status === 'idle';
      current.disabled = busy;
      current.title = title;
      current.setAttribute('aria-label', title);
      current.className = 'thw-tb-update' +
        (state.status === 'error' ? ' thw-tb-update-error' : '');
      var text = current.querySelector('span');
      var icon = current.querySelector('svg');
      var iconPath = icon && icon.querySelector('path');
      if (text) text.textContent = label;
      if (iconPath) iconPath.setAttribute('d', path);
      if (icon) icon.classList.toggle('thw-tb-spin',
        state.status === 'checking' || state.status === 'installing');
    }

    function check(silent) {
      if (state.checkPromise) return state.checkPromise;
      if (!silent) {
        state.status = 'checking';
        render();
      }
      state.checkPromise = Promise.resolve()
        .then(function () {
          return internals.invoke('plugin:updater|check', {});
        })
        .then(function (update) {
          state.update = update || null;
          state.version = update ? update.version : '';
          state.status = update ? 'available' : 'idle';
          state.errorAction = 'check';
          state.percent = null;
          render();
        })
        .catch(function (error) {
          console.error('Could not check for updates:', error);
          state.status = 'error';
          state.errorAction = 'check';
          render();
        })
        .then(function () {
          state.checkPromise = null;
        });
      return state.checkPromise;
    }

    function install() {
      if (!state.update ||
          (state.status !== 'available' &&
            !(state.status === 'error' && state.errorAction === 'install'))) return;
      var Channel = api && api.core && api.core.Channel;
      if (typeof Channel !== 'function') {
        console.error('Could not start the update: Tauri Channel API is unavailable.');
        state.status = 'error';
        state.errorAction = 'install';
        render();
        return;
      }

      var channel = new Channel();
      var total = 0;
      var loaded = 0;
      channel.onmessage = function (event) {
        if (!event) return;
        if (event.event === 'Started') {
          total = event.data.contentLength || 0;
        } else if (event.event === 'Progress') {
          loaded += event.data.chunkLength;
          if (total > 0) {
            state.percent = Math.min(100, Math.round(loaded / total * 100));
          }
        } else if (event.event === 'Finished') {
          state.status = 'installing';
        }
        render();
      };

      state.status = 'downloading';
      state.percent = null;
      state.errorAction = 'install';
      render();
      internals.invoke('plugin:updater|download_and_install', {
        rid: state.update.rid,
        onEvent: channel,
        restartAfterInstall: true
      }).then(function () {
        state.status = 'installing';
        state.update = null;
        render();
      }).catch(function (error) {
        console.error('Could not install the update:', error);
        state.status = 'error';
        render();
      });
    }

    if (!button.__thwUpdaterBound) {
      button.__thwUpdaterBound = true;
      button.addEventListener('click', function () {
        if (state.status === 'available') {
          install();
        } else if (state.status === 'error') {
          if (state.errorAction === 'install') install();
          else check(false);
        }
      });
    }

    render();
    if (!state.started) {
      state.started = true;
      check(true);
    }
  }

  function install() {
  if (document.getElementById('thw-exe-bar')) {
    installUpdater();
    return true;
  }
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
      '<button id="thw-tb-update" class="thw-tb-update" type="button" hidden aria-label="Update" title="Update"><svg viewBox="0 0 24 24"><path d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-4m-4-5l-4 4m0 0l-4-4m4 4V4"/></svg><span>Update</span></button>' +
      '<button data-a="win-minimize" aria-label="Minimize" title="Minimize"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>' +
      '<button data-a="win-maximize" aria-label="Maximize" title="Maximize"><svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="1"/></svg></button>' +
      '<button data-a="win-close" aria-label="Close to tray" title="Close to tray"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
    '</div>';

  var st = document.createElement('style');
  st.id = 'thw-exe-style';
  st.textContent =
    ':root{--thw-titlebar:39px;--nav-offset:calc(72px + 39px)}' +
    '@media(max-width:767px){:root{--nav-offset:calc(128px + 39px)}}' +
    'html.is-desktop{height:100%;overflow:hidden!important}' +
    'html.is-desktop body{height:calc(100dvh - var(--thw-titlebar));min-height:0;margin:var(--thw-titlebar) 0 0!important;padding-top:0!important;overflow-x:hidden!important;overflow-y:auto!important;overscroll-behavior-y:contain}' +
    'html.is-desktop nav{top:39px!important}' +
    'html.is-desktop:not(.thw-layout-rail) body>nav>#nav-pill{position:fixed!important;left:50vw!important;top:66px!important;margin:0!important;transform:translate(-50%,-50%)!important;width:max-content!important;max-width:calc(100vw - 80px)!important;flex-wrap:nowrap!important;white-space:nowrap!important;overflow:visible!important}' +
    'html.is-desktop body>nav>#nav-pill>button,html.is-desktop body>nav>#nav-pill>a{flex-shrink:0!important;white-space:nowrap!important;padding-left:12px!important;padding-right:12px!important}' +
    'html.is-desktop body>nav>#nav-pill>.nav-comm-wrap,html.is-desktop body>nav>#nav-pill>.nav-more-wrap,html.is-desktop body>nav>#nav-pill>#nav-auth-control-slot,html.is-desktop body>nav>#nav-pill>#site-online-badge{flex-shrink:0!important}' +
    'html.is-desktop.thw-window-expanded:not(.thw-layout-rail) body>nav>#nav-pill{top:78px!important}' +
    '@media(min-width:768px) and (max-width:1220px){html.is-desktop:not(.thw-window-expanded):not(.thw-layout-rail) body>nav>#nav-pill{top:58px!important;transform:translate(-50%,-50%) scale(.80)!important}html.is-desktop.thw-window-expanded:not(.thw-layout-rail) body>nav>#nav-pill{top:70px!important;transform:translate(-50%,-50%) scale(.80)!important}html.is-desktop #ps-nav-drp{max-width:36px!important;padding-left:6px!important;padding-right:6px!important}html.is-desktop #ps-nav-drp .drp-txt{display:none!important}}' +
    'html.is-desktop body>nav>div:first-child{position:relative!important}' +
    'html.is-desktop #ps-nav-drp{display:inline-flex!important;position:absolute!important;left:calc(100% + 12px)!important;top:50%!important;max-width:180px!important;overflow:hidden!important;text-overflow:ellipsis!important;transform:translateY(-50%)!important}' +
    'html.is-desktop #ps-nav-drp .drp-txt{flex:1 1 auto!important;min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}' +
    '@media(min-width:1221px) and (max-width:1500px){html.is-desktop #ps-nav-drp{max-width:max(30px,calc(50vw - 521px))!important}}' +
    '#app-breadcrumb{top:84px!important}' +
    '.online-now{top:79px!important}' +
    '.thw-live-banner{top:95px!important}' +
    '#thw-exe-bar{position:fixed;top:0;left:0;right:0;height:39px;z-index:2147483647;display:flex;align-items:center;gap:8px;padding:0 8px;background:#050505;user-select:none;box-sizing:border-box}' +
    '#thw-exe-bar button[hidden]{display:none!important}' +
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
    '#thw-exe-bar button.thw-tb-update{display:flex;width:auto;min-width:68px;height:25px;align-items:center;justify-content:center;gap:6px;padding:0 9px;border-radius:999px;background:#7c3aed;color:#fff;font:600 11px system-ui}' +
    '#thw-exe-bar button.thw-tb-update:hover{background:#8b5cf6;color:#fff}' +
    '#thw-exe-bar button.thw-tb-update:disabled{cursor:default;opacity:.8}' +
    '#thw-exe-bar button.thw-tb-update.thw-tb-update-error{background:#dc2626}' +
    '#thw-exe-bar button.thw-tb-update svg{width:13px;height:13px}' +
    '#thw-exe-bar .thw-tb-spin{animation:thw-updater-spin .9s linear infinite}' +
    '@keyframes thw-updater-spin{to{transform:rotate(360deg)}}' +
    '.thw-tb-cover{width:20px;height:20px;margin-left:8px;border-radius:4px;object-fit:cover;flex-shrink:0;background:#1a1a1f}' +
    '.thw-tb-track{margin-left:8px;max-width:420px;overflow:hidden;white-space:nowrap;color:#8f8f96;font:11px system-ui}';

  document.head.appendChild(st);
  document.documentElement.classList.add('is-desktop');
  document.documentElement.classList.remove('thw-window-expanded');
  /* The site already hides its bookmark hint for Electron-style shells. */
  document.documentElement.classList.add('is-electron');
  (document.body || document.documentElement).appendChild(bar);
  installUpdater();

  document.addEventListener('click', function (event) {
    var target = event.target;
    var link = target && target.closest ? target.closest('.foot-brand-socials a') : null;
    if (!link || event.button !== 0) return;

    var url;
    try {
      url = new URL(link.href, location.href);
    } catch (error) {
      console.error('Could not parse social link URL:', error);
      return;
    }
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return;

    var internals = window.__TAURI_INTERNALS__;
    if (!internals || typeof internals.invoke !== 'function') return;
    event.preventDefault();
    event.stopPropagation();
    Promise.resolve()
      .then(function () {
        return internals.invoke('plugin:opener|open_url', { url: url.href });
      })
      .catch(function (error) {
        console.error('Could not open social link in the default browser:', error);
        if (typeof window.toast === 'function') {
          window.toast('Could not open the link in your default browser.', 'error');
        }
      });
  }, true);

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
        document.documentElement.classList.toggle('thw-window-expanded', bar._fullscreen);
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

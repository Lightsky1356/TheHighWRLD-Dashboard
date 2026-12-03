(function () {
  "use strict";

  var cfg = { google: false, discord: false, hcaptchaSiteKey: "", hcaptchaConfigured: false };
  var user = null;
  var captchaWidgets = {};
  var captchaLoaded = false;
  var booted = false;

  function $(id) { return document.getElementById(id); }

  /* Delegates to the shared toast in toast.js.

     This was the one remaining implementation with no `if (window.toast)` guard
     ahead of it - it reached straight for #toasts. That container is being
     removed, because its CSS is scoped `#account-page #toasts` while the element
     is a direct child of <main>, so the rule never applied and these toasts were
     rendering as unstyled bare divs. Without this change they would simply have
     stopped appearing; with it they render properly.

     Also drops the innerHTML interpolation of msg, which parsed any markup in a
     server-supplied string as HTML. The 3200 is this function's original
     lifetime, passed explicitly so it does not drift. */
  function toast(msg, type) {
    if (window.toast) window.toast(msg, type, 3200);
  }

  function setErr(el, msg) {
    if (!el) return;
    if (msg) { el.textContent = msg; el.style.display = "block"; } else { el.style.display = "none"; }
  }

  function fetchJson(url, opts) {
    return fetch(url, opts).then(function (r) {
      return r.json().catch(function () { return {}; });
    });
  }

  /* ---------- hCaptcha ---------- */
  /* Loaded on demand only. It used to be bundled as an eager <script> on every
     page, which installed a scroll listener + navigator fingerprinting that ran
     on every scroll event on every tab (the source of the scroll lag). The
     hcaptcha.com CDN stays as a fallback if the vendored copy fails. */
  /* ---------- Deferred hCaptcha iframes ----------
     The four vendored widget snapshots in index.html carry data-src instead of
     src. With src hardcoded, 2,656 KB - 48% of a cold guest page load - was
     fetched on every page view for widgets that sit inside display:none sections
     until a sign-in, sign-up or profile form is opened. loading="lazy" was tried
     and measured: an iframe in a display:none subtree has no scroll position to
     defer from, so all four still loaded.

     Armed here rather than from a hook on showAuthPage() because the forms are
     reachable by the nav buttons, the mobile menu, account-gate, deep links and
     the mobile profile popup; a hook on the wrong route would leave the weight
     loading for some visitors while looking fixed. "Has a layout box" is the one
     condition every route passes through. */
  /* Can this element be seen? display:none, visibility:hidden and opacity:0
     all count as hidden. The walk matters: visibility is inherited, and opacity
     is not, so the iframe's own computed opacity reads 1 even when the
     container that holds it is at 0. */
  function reallyVisible(el) {
    try {
      if (typeof el.checkVisibility === "function") {
        var seen = el.checkVisibility({
          opacityProperty: true,
          visibilityProperty: true,
          checkOpacity: true,
          checkVisibilityCSS: true
        });
        if (!seen) return false;
      }
    } catch (e) {}
    var node = el;
    while (node && node.nodeType === 1) {
      var st = window.getComputedStyle(node);
      if (!st) break;
      if (st.display === "none") return false;
      if (st.visibility === "hidden" || st.visibility === "collapse") return false;
      if (st.opacity === "0") return false;
      node = node.parentElement;
    }
    return true;
  }

  (function armCaptchaFrames() {
    var pending = [];
    var queued = false;

    function scan() {
      for (var i = 0; i < pending.length; i++) {
        var el = pending[i];
        if (el.getAttribute("src")) continue;
        /* Can this widget actually be seen? The old test - offsetParent null
           AND no client rects - was passed by the widget containers, because
           they are position:absolute with opacity:0 and visibility:hidden. They
           have a layout box and an offsetParent, so the test said "visible" and
           the browser fetched 1.4 MB of captcha HTML for widgets nobody could
           see. Now nothing hidden counts as visible.
           checkVisibility() answers it where it exists; the walk covers the
           rest, and it has to walk, because visibility and opacity are
           inherited - the iframe's own computed opacity is 1 even when its
           container is at 0. */
        if (!reallyVisible(el)) continue;
        var src = el.getAttribute("data-src");
        if (src) el.setAttribute("src", src);
      }
    }

    /* PERFORMANCE: the scan runs four times a second, not sixty.
     *
     * Asking whether a widget can be seen is a style recalculation, and
     * the watcher that asks sits on the whole document - so every change
     * of a class or a style anywhere set it going. While a track is
     * playing the progress bar's style changes four times a second, and
     * the answering took a fifth of the main thread.
     *
     * Four times a second is far quicker than a person can open a panel. */
    var lastScan = 0;
    var SCAN_EVERY = 250;
    function schedule() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(function () {
        queued = false;
        var now = Date.now();
        if (now - lastScan < SCAN_EVERY) {
          setTimeout(schedule, SCAN_EVERY - (now - lastScan));
          return;
        }
        lastScan = now;
        scan();
      });
    }

    function collect() {
      var found = document.querySelectorAll("iframe[data-src]");
      for (var i = 0; i < found.length; i++) pending.push(found[i]);
      schedule();
    }

    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", collect);
    else collect();

    /* PERFORMANCE: the watcher watches the captcha, and nothing else.
     *
     * The widgets are in five known places, and a reveal happens by a
     * style, a class or a hidden attribute changing on an ancestor of one
     * of them. So the ancestors are watched - and only the ancestors. The
     * watcher used to sit on the whole document with `subtree: true`, so
     * every change of a class or a style anywhere in the site set it
     * going, and each question it then asked was a style recalculation.
     * While a track was playing the progress bar's style changed four
     * times a second, and the answering took a fifth of the main thread.
     *
     * The progress bar is not an ancestor of a captcha, so the progress
     * bar can change as often as it likes. */
    try {
      var watched = {};
      for (var w = 0; w < pending.length; w++) {
        var node = pending[w] && pending[w].parentElement;
        while (node) {
          if (!watched[node]) {
            watched[node] = true;
            new MutationObserver(schedule).observe(node, {
              attributes: true, attributeFilter: ["style", "class", "hidden"]
            });
          }
          node = node.parentElement;
        }
      }
    } catch (e) {}

    window.addEventListener("resize", schedule, { passive: true });
  })();

  function loadCaptchaScript() {
    if (captchaLoaded || window.hcaptcha || !cfg.hcaptchaSiteKey) return;
    captchaLoaded = true;
    var s = document.createElement("script");
    s.src = "./api.js";
    s.async = true;
    s.defer = true;
    s.onload = function () { try { if (window.__onHcaptchaReady) window.__onHcaptchaReady(); } catch (e) {} };
    s.onerror = function () {
      var f = document.createElement("script");
      f.src = "https://hcaptcha.com/1/api.js?render=explicit&onload=__onHcaptchaReady";
      f.async = true;
      f.defer = true;
      document.head.appendChild(f);
    };
    document.head.appendChild(s);
  }

  function renderCaptcha(containerId) {
    var el = $(containerId);
    if (!el) return;
    if (!cfg.hcaptchaConfigured || !window.hcaptcha) {
      el.style.display = "none";
      return;
    }
    el.style.display = "";
    try {
      captchaWidgets[containerId] = window.hcaptcha.render(el, { sitekey: cfg.hcaptchaSiteKey, theme: "dark", size: "normal" });
    } catch (e) {}
  }

  function captchaToken(containerId) {
    if (!cfg.hcaptchaConfigured) return "";
    try {
      if (window.hcaptcha && captchaWidgets[containerId] != null) {
        return window.hcaptcha.getResponse(captchaWidgets[containerId]);
      }
    } catch (e) {}
    return "";
  }

  /* ---------- State UI ---------- */
  function applyLoggedIn(u) {
    user = u;
    /* The real session has answered - stop relying on the cached paint. */
    try { document.documentElement.classList.remove("thw-auth-cached"); } catch (e) {}
    try {
      localStorage.setItem("wantedUserId", u.uid);
      localStorage.setItem("wantedAuthUser", JSON.stringify(u));
    } catch (e) {}
    /* Re-assert the mature-cover rule: signed in, the blur toggle becomes
       available again. */
    if (typeof window.THWMatureAuthSync === "function") window.THWMatureAuthSync();
    if (window._wantedUserId !== undefined) window._wantedUserId = u.uid;
    if (typeof window.__setAccountUid === "function") window.__setAccountUid(u.uid);
    var signedInGroup = $("navAccountSignedIn"), sUp = $("authNavSettings"), sIn = $("authNavSignin"), sOut = $("authNavSignout");
    var mUp = $("authMNavSignup"), mIn = $("authMNavSignin"), mOut = $("authMNavSignout");
    var wrap = $("nav-account-wrap"), navBtn = $("navPillAuthBtn"), menu = $("nav-account-menu");
    if (wrap) wrap.style.display = "flex";
    if (navBtn) navBtn.style.display = "none";
    if (menu) menu.style.display = "block";
    if (signedInGroup) signedInGroup.style.display = "block";
    var sheetHead = document.querySelector("#mobile-profile-popup .thw-sheet-head");
    if (sheetHead) sheetHead.style.display = "";
    if (sUp) sUp.style.display = "none";
    if (sIn) sIn.style.display = "none";
    if (sOut) sOut.style.display = "flex";
    if (mUp) mUp.style.display = "none";
    if (mIn) mIn.style.display = "none";
    if (mOut) mOut.style.display = "";
    var ppUp = $("ppSettingsBtn"), ppIn = $("ppSigninBtn"), ppPr = $("ppProfileBtn"), ppAc = $("ppAccountBtn"), ppSe = $("ppSep"), ppOut = $("ppSignoutBtn");
    if (ppUp) ppUp.style.display = "none";
    if (ppIn) ppIn.style.display = "none";
    if (ppPr) ppPr.style.display = "";
    if (ppAc) ppAc.style.display = "";
    if (ppSe) ppSe.style.display = "";
    if (ppOut) ppOut.style.display = "";
    var av = $("navAvatarInner");
    if (av) {
      var name = u.name || u.email || "9";
      av.textContent = name.trim().charAt(0).toUpperCase();var mbni = $("mbnAvatarInner"); if (mbni) mbni.innerHTML = '<i class="fas fa-user" aria-hidden="true"></i>';
      var ami = $("acctAvatarInnerMenu"); if (ami) ami.textContent = name.trim().charAt(0).toUpperCase();
      var asi = $("thwSheetAvatarInner"); if (asi) asi.textContent = name.trim().charAt(0).toUpperCase();
    }
    if (typeof window.setNotifBell === "function") window.setNotifBell(true);
  }

  function applyLoggedOut() {
    user = null;
    try { document.documentElement.classList.remove("thw-auth-cached"); } catch (e) {}
    try { localStorage.removeItem("wantedAuthUser"); } catch (e) {}
    /* Signed out: flagged covers must blur again and the toggle must go away.
       Without this the page would keep the signed-in view of the setting. */
    if (typeof window.THWMatureAuthSync === "function") window.THWMatureAuthSync();
    var signedInGroup = $("navAccountSignedIn"), sUp = $("authNavSettings"), sIn = $("authNavSignin"), sOut = $("authNavSignout");
    var mUp = $("authMNavSignup"), mIn = $("authMNavSignin"), mOut = $("authMNavSignout");
    var wrap = $("nav-account-wrap"), navBtn = $("navPillAuthBtn"), menu = $("nav-account-menu");
    if (wrap) wrap.style.display = "none";
    if (navBtn) navBtn.style.display = "flex";
    if (menu) menu.style.display = "none";
    if (signedInGroup) signedInGroup.style.display = "none";
    var sheetHead = document.querySelector("#mobile-profile-popup .thw-sheet-head");
    if (sheetHead) sheetHead.style.display = "none";
    if (sUp) sUp.style.display = "flex";
    if (sIn) sIn.style.display = "flex";
    if (sOut) sOut.style.display = "none";
    if (mUp) mUp.style.display = "";
    if (mIn) mIn.style.display = "";
    if (mOut) mOut.style.display = "none";
    var ppUp2 = $("ppSettingsBtn"), ppIn2 = $("ppSigninBtn"), ppPr2 = $("ppProfileBtn"), ppAc2 = $("ppAccountBtn"), ppSe2 = $("ppSep"), ppOut2 = $("ppSignoutBtn");
    if (ppUp2) ppUp2.style.display = "";
    if (ppIn2) ppIn2.style.display = "";
    if (ppPr2) ppPr2.style.display = "none";
    if (ppAc2) ppAc2.style.display = "none";
    if (ppSe2) ppSe2.style.display = "none";
    if (ppOut2) ppOut2.style.display = "none";
    var av = $("navAvatarInner");
    if (av) av.textContent = "9";var mbo = $("mbnAvatarInner"); if (mbo) mbo.innerHTML = '<i class="fas fa-user"></i>';
    var ami2 = $("acctAvatarInnerMenu"); if (ami2) ami2.innerHTML = '<i class="fas fa-user"></i>';
    var asi2 = $("thwSheetAvatarInner"); if (asi2) asi2.innerHTML = '<i class="fas fa-user"></i>';
    // Owner entry points are only ever for a signed-in owner session. Hide them
    // on sign-out so a stale owner flag left on the device cannot expose the
    // dashboard to a signed-out visitor.
    var owG = $("navOwnerGroup"), owC = $("owner-crown-btn-m"), owP = $("mobile-profile-owner");
    if (owG) owG.style.display = "none";
    if (owC) owC.style.display = "none";
    if (owP) owP.style.display = "none";
    /* The bell stays visible when signed out. Announcements are site-wide and
     public, and they live in the bell now - hiding it here would hide them from
     everyone not signed in, which is the opposite of what a notice is for.
     A guest's bell carries announcements only; their own notifications need a
     session and are simply absent rather than empty. */
  if (typeof window.setNotifBell === "function") window.setNotifBell(true);
  }

  function newAnonUid() {
    return "u" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  }

  /* ---------- OAuth ---------- */
  function oauthTo(url, label) {
    if (!cfg[label]) {
      toast(label === "google" ? "Google login isn't configured yet." : "Discord login isn't configured yet.", "error");
      return;
    }

    /* The sign-in opens in a small window, so the page is not thrown
       away and whatever was playing keeps playing.
       A browser that blocks the small window gets the old way - the
       sign-in goes to the provider in this window - because a sign-in
       that cannot happen is worse than one that interrupts the music. */
    var target = url + (url.indexOf("?") >= 0 ? "&" : "?") + "popup=1";
    var popup = null;
    try {
      /* A compact window keeps the login from taking over the screen while
         music keeps playing underneath. The provider page scrolls inside it
         if it needs more room. */
      var w = 420, h = 600;
      var left = Math.max(0, Math.round((window.screen.width - w) / 2));
      var top = Math.max(0, Math.round((window.screen.height - h) / 2));
      popup = window.open(target, "thw-oauth", "popup=yes,width=" + w + ",height=" + h + ",left=" + left + ",top=" + top);
    } catch (e) {
      popup = null;
    }
    if (!popup) {
      window.location.href = url + (url.indexOf("?") >= 0 ? "&" : "?") + "popup=0";
      return;
    }
    try { popup.focus(); } catch (e) {}
  }

  /* The small window says it is done, and the page reads the session
     again - without being fetched again, so nothing that was happening
     stops. */
  window.addEventListener("message", function (ev) {
    if (!ev.data || ev.data.type !== "thw:signed-in") return;
    if (ev.origin !== location.origin) return;
    refreshSession();
  });

  /* Reads the session and redraws the part that says who is signed in. */
  function refreshSession() {
    return fetchJson("/api/auth/session").then(function (d) {
      if (!d || !d.uid) return;
      applyLoggedIn({ uid: d.uid, email: d.email, name: d.name });
      toast("Signed in as " + (d.name || "999") + "!", "success");
    }).catch(function () {});
  }

  /* ---------- Forms ---------- */
  function bindForm(formId, errId, action, onOk) {
    var form = $(formId);
    if (!form) return;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var errEl = $(errId);
      var inputs = form.querySelectorAll("input");
      var payload = { hcaptcha: captchaToken(formId === "registerForm" ? "hcaptcha-register" : "hcaptcha-login") };
      for (var i = 0; i < inputs.length; i++) {
        if (inputs[i].name) payload[inputs[i].name] = inputs[i].value;
      }
      if (cfg.hcaptchaConfigured && !payload.hcaptcha) {
        setErr(errEl, "Please complete the captcha to continue.");
        return;
      }
      var btn = form.querySelector("button[type=submit]");
      if (btn) { btn.disabled = true; btn.style.opacity = ".6"; }
      fetchJson("/api/auth/" + action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).then(function (d) {
        if (btn) { btn.disabled = false; btn.style.opacity = ""; }
        if (d && d.ok && d.uid) {
          onOk(d);
        } else {
          setErr(errEl, (d && d.error) || "Something went wrong. Please try again.");
        }
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.style.opacity = ""; }
        setErr(errEl, "Network error. Please try again.");
      });
    });
  }

  /* ---------- Password recovery ---------- */
  function ensureCaptcha(containerId) {
    if (!cfg.hcaptchaConfigured) return;
    loadCaptchaScript();
    renderCaptcha(containerId);
  }
  function ensureForgotCaptcha() { ensureCaptcha("hcaptcha-forgot"); }
  function bindForgot() {
    var forgot = $("loginForgotBtn");
    if (forgot) forgot.addEventListener("click", ensureForgotCaptcha);
    var form = $("loginForgotPanel");
    if (!form) return;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var status = $("forgotStatus"), email = $("forgotEmail");
      if (!email || !email.value.trim()) { setErr(status, "Enter your email address."); return; }
      if (cfg.hcaptchaConfigured && !captchaToken("hcaptcha-forgot")) {
        setErr(status, "Please complete the captcha to continue.");
        return;
      }
      var btn = form.querySelector("button[type=submit]");
      if (btn) { btn.disabled = true; btn.style.opacity = ".6"; }
      setErr(status, "");
      fetchJson("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.value.trim(), hcaptcha: captchaToken("hcaptcha-forgot") }),
      }).then(function (d) {
        if (btn) { btn.disabled = false; btn.style.opacity = ""; }
        setErr(status, (d && d.message) || (d && d.error) || "Something went wrong. Please try again.");
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.style.opacity = ""; }
        setErr(status, "Network error. Please try again.");
      });
    });
  }
  function bindReset() {
    var form = $("resetForm");
    if (!form) return;
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var err = $("resetError"), code = $("resetCode"), pw = $("resetPassword"), confirm = $("resetConfirm");
      if (!code || !/^\d{6}$/.test(code.value.trim())) {
        setErr(err, "Enter the 6-digit code from your reset email.");
        return;
      }
      if (!pw || pw.value.length < 8) { setErr(err, "Use a password of at least 8 characters."); return; }
      if (!confirm || confirm.value !== pw.value) { setErr(err, "The passwords don't match."); return; }
      var btn = form.querySelector("button[type=submit]");
      if (btn) { btn.disabled = true; btn.style.opacity = ".6"; }
      setErr(err, "");
      fetchJson("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: code.value.trim(), password: pw.value }),
      }).then(function (d) {
        if (btn) { btn.disabled = false; btn.style.opacity = ""; }
        if (d && d.ok) {
          setErr(err, d.message);
          try { form.reset(); } catch (_) {}
          setTimeout(function () { if (typeof window.authRoute === "function") window.authRoute("login"); }, 1200);
        } else {
          setErr(err, (d && d.error) || "Couldn't reset the password. Please try again.");
        }
      }).catch(function () {
        if (btn) { btn.disabled = false; btn.style.opacity = ""; }
        setErr(err, "Network error. Please try again.");
      });
    });
  }

  function bindResend() {
    var btn = $("resendCodeBtn");
    if (!btn) return;
    btn.addEventListener("click", function () {
      ensureCaptcha("hcaptcha-resend");
      var status = $("resendStatus"), email = $("resendEmail");
      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) {
        setErr(status, "Enter the email on your account.");
        return;
      }
      if (cfg.hcaptchaConfigured && !captchaToken("hcaptcha-resend")) {
        setErr(status, "Please complete the captcha to continue.");
        return;
      }
      btn.disabled = true; btn.style.opacity = ".6";
      setErr(status, "");
      fetchJson("/api/auth/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.value.trim(), hcaptcha: captchaToken("hcaptcha-resend") }),
      }).then(function (d) {
        btn.disabled = false; btn.style.opacity = "";
        setErr(status, (d && d.message) || (d && d.error) || "Couldn't resend the code. Please try again.");
      }).catch(function () {
        btn.disabled = false; btn.style.opacity = "";
        setErr(status, "Network error. Please try again.");
      });
    });
  }

  /* ---------- Entry ---------- */
  window.showAuthPage = function (view) {
    if (view === "register") {
      if (typeof window.switchAppPage === "function") window.switchAppPage("login");
      setErr($("authError"), "");
      setErr($("authErrorReg"), "");
      loadCaptchaScript();   /* start the lazy captcha load as soon as the form opens */
      renderCaptcha("hcaptcha-login");
      renderCaptcha("hcaptcha-register");
      if (typeof window.__showLoginTab === "function") window.__showLoginTab("register");
      return;
    }
    view = "login";
    if (typeof window.switchAppPage === "function") window.switchAppPage(view);
    setErr($("authError"), "");
    setErr($("authErrorReg"), "");
    loadCaptchaScript();   /* start the lazy captcha load as soon as the form opens */
    renderCaptcha("hcaptcha-login");
    renderCaptcha("hcaptcha-register");
  };

  window.authGateSignIn = function () { window.showAuthPage("login"); };
  window.authGateRegister = function () { window.showAuthPage("register"); };

  window.authRoute = function (kind) {
    var signedIn = !!user;
    if (kind === "profile") {
      if (signedIn && typeof window.acctJump === "function") window.acctJump("profile");
      else if (typeof window.switchAppPage === "function") window.switchAppPage("profile");
    } else if (kind === "settings") {
      if (signedIn && typeof window.acctJump === "function") window.acctJump("settings");
      else if (typeof window.switchAppPage === "function") window.switchAppPage("settings");
    } else if (kind === "account") {
      if (signedIn) { if (typeof window.switchAppPage === "function") window.switchAppPage("account"); }
      else if (typeof window.switchAppPage === "function") window.switchAppPage("account-gate");
    } else if (kind === "login") {
      window.showAuthPage("login");
    } else if (kind === "register") {
      window.showAuthPage("register");
    } else if (kind === "reset") {
      if (typeof window.switchAppPage === "function") window.switchAppPage("reset");
    }
  };

  function signOut() {
    fetch("/api/auth/logout", { method: "POST" }).catch(function () {}).then(function () {
      var anon = newAnonUid();
      try { localStorage.setItem("wantedUserId", anon); } catch (e) {}
      if (window._wantedUserId !== undefined) window._wantedUserId = anon;
      if (typeof window.__setAccountUid === "function") window.__setAccountUid(anon);
      applyLoggedOut();
      /* the account's theme is gone with the session - drop the stale
         account payload and put the device theme back, so the guest view is
         not left wearing it */
      if (typeof window.resetAccountAfterSignOut === "function") { try { window.resetAccountAfterSignOut(); } catch (e) {} }
      else if (typeof window.applyDeviceTheme === "function") { try { window.applyDeviceTheme(); } catch (e) {} }
      toast("Signed out. 999 forever.", "success");
      if (typeof window.authRoute === "function") window.authRoute("account");
      else if (typeof window.switchAppPage === "function") window.switchAppPage("account-gate");
    });
  }
  window.authSignOut = signOut;

  function bindStatic() {
    var b = $("btnGoogleLogin"); if (b) b.addEventListener("click", function () { oauthTo("/api/auth/google/start", "google"); });
    var br = $("btnGoogleRegister"); if (br) br.addEventListener("click", function () { oauthTo("/api/auth/google/start", "google"); });
    var d = $("btnDiscordLogin"); if (d) d.addEventListener("click", function () { oauthTo("/api/discord/login?mode=login", "discord"); });
    var dr = $("btnDiscordRegister"); if (dr) dr.addEventListener("click", function () { oauthTo("/api/discord/login?mode=login", "discord"); });
    var sUp = $("authNavSettings"); if (sUp) sUp.addEventListener("click", function () { window.switchAppPage("account"); });
    var navBtn = $("navPillAuthBtn"); if (navBtn) navBtn.addEventListener("click", function () { window.showAuthPage("login"); });
    var sIn = $("authNavSignin"); if (sIn) sIn.addEventListener("click", function () { window.showAuthPage("login"); });
    var sOut = $("authNavSignout"); if (sOut) sOut.addEventListener("click", signOut);
    var ppSignout = $("ppSignoutBtn"); if (ppSignout) ppSignout.addEventListener("click", signOut);
  }

  function boot() {
    if (booted) return;
    booted = true;
    bindStatic();
    bindForm("loginForm", "authError", "login", function (d) {
      applyLoggedIn({ uid: d.uid, email: d.email, name: d.name });
      toast("Welcome back, " + (d.name || "999") + "!", "success");
      if (typeof window.switchAppPage === "function") window.switchAppPage("account");
    });
    bindForm("registerForm", "authErrorReg", "register", function (d) {
      applyLoggedIn({ uid: d.uid, email: d.email, name: d.name });
      toast("Account created. Welcome to the WRLD, " + (d.name || "999") + "!", "success");
      if (typeof window.switchAppPage === "function") window.switchAppPage("account");
    });
    bindForgot();
    bindReset();
    bindResend();

    /* The sign-in configuration comes with the bootstrap. It is asked for
       on every page load, and it is the same answer for everybody. */
    var bootTake = window.THWBootstrap && window.THWBootstrap.take;
    var askConfig = function () { return fetchJson("/api/auth/config"); };
    (bootTake ? bootTake("auth", askConfig) : askConfig()).then(function (d) {
      if (!d || typeof d !== "object") return;
      cfg.google = !!d.google;
      cfg.discord = !!d.discord;
      cfg.hcaptchaSiteKey = d.hcaptchaSiteKey || "";
      cfg.hcaptchaConfigured = !!d.hcaptchaConfigured;
      if (cfg.hcaptchaConfigured) {
        window.__onHcaptchaReady = function () {
          renderCaptcha("hcaptcha-login"); renderCaptcha("hcaptcha-register");
          renderCaptcha("hcaptcha-forgot"); renderCaptcha("hcaptcha-resend");
        };
        /* no eager load here: the captcha script (with its scroll listener) is
           fetched by showAuthPage() when someone actually opens a sign-in form */
      } else {
        renderCaptcha("hcaptcha-login");
        renderCaptcha("hcaptcha-register");
        renderCaptcha("hcaptcha-forgot");
        renderCaptcha("hcaptcha-resend");
      }
    });

    /* The session comes with the bootstrap too. It is the user itself,
       where the session endpoint answers with { user } - so both are
       turned into the same thing here. */
    var askSession = function () {
      return fetchJson("/api/auth/session").then(function (d) {
        return d && d.user ? d.user : null;
      });
    };
    (bootTake ? bootTake("user", askSession) : askSession()).then(function (u) {
      if (u && u.uid) {
        applyLoggedIn(u);
      } else {
        applyLoggedOut();
      }
      if (pendingPage) window.authRoute(pendingPage);
    });

    var qs = new URLSearchParams(window.location.search);
    /* A reset email links straight here. Fill the one-time code so the
       member never has to copy it out of the message. */
    var resetCode = qs.get("code");
    if (resetCode && /^\d{6}$/.test(resetCode)) {
      var codeInput = $("resetCode");
      if (codeInput) codeInput.value = resetCode;
      if ((location.pathname || "").replace(/\/+$/, "") === "/reset" && typeof window.switchAppPage === "function") {
        window.switchAppPage("reset");
      }
    }
    if (qs.get("auth") === "ok") {
      try { history.replaceState(null, "", window.location.pathname); } catch (e) {}
      setTimeout(function () { toast("You're signed in!", "success"); }, 800);
    }
    if (qs.get("page")) pendingPage = qs.get("page");
  }

  var pendingPage = null;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();

/* External links open in the system default browser (Tauri EXE).
   On the web this is a no-op - target="_blank" already handles it.
   The EXE runs this site in a webview with the shell plugin registered.
   The global Tauri bundle has no `.shell` helper, so call the plugin
   command itself through the IPC bridge (permitted by capabilities/remote.json). */
(function(){
  if(!window.__TAURI__&&!window.__TAURI_INTERNALS__)return;
  function openInBrowser(url){
    try{
      var internals=window.__TAURI_INTERNALS__;
      if(internals&&typeof internals.invoke==="function"){
        return internals.invoke("plugin:shell|open",{path:url}).catch(function(){});
      }
      if(window.__TAURI__&&window.__TAURI__.core&&typeof window.__TAURI__.core.invoke==="function"){
        return window.__TAURI__.core.invoke("plugin:shell|open",{path:url}).catch(function(){});
      }
    }catch(e){}
  }
  document.addEventListener("click",function(e){
    var a=e.target.closest?e.target.closest("a"):null;
    if(!a)return;
    if(a.hasAttribute&&a.hasAttribute("download"))return;
    var href=a.getAttribute("href");
    if(!href)return;
    if(href.indexOf("http://")!==0&&href.indexOf("https://")!==0)return;
    /* Links to the dashboard itself stay in the app window. */
    try{if(new URL(href,location.href).origin===location.origin)return;}catch(err){}
    e.preventDefault();
    openInBrowser(href);
  },true);
})();
/* Keyboard shortcuts are available on desktop web and in the desktop app;
   keep the setting disabled only on phone-sized layouts. */
(function(){
  function applyKbdToggleState(){
    var row=document.querySelector(".psp-row:has(#ps-keyboard-toggle)");
    if(!row)return;
    var wrap=row.querySelector(".psp-toggle");
    if(!wrap)return;
    var isMobile=window.innerWidth<768;
    wrap.classList.toggle("is-disabled",isMobile);
    var input=wrap.querySelector("input");
    if(input)input.disabled=isMobile;
  }
  if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",applyKbdToggleState);
  else applyKbdToggleState();
  window.addEventListener("thw:authchanged",applyKbdToggleState);
  window.addEventListener("resize",applyKbdToggleState);
  setTimeout(applyKbdToggleState,1500);
  setTimeout(applyKbdToggleState,4000);
})();
"scrollRestoration"in history&&(history.scrollRestoration="manual"),window.scrollTo(0,0);var _scrollLockCount=0;function _lockScroll(){++_scrollLockCount>1||document.documentElement.classList.add("scroll-locked")}function _unlockScroll(){--_scrollLockCount>0||(_scrollLockCount<0&&(_scrollLockCount=0),document.documentElement.classList.remove("scroll-locked"))}setTimeout(function(){var _p=(location.pathname||"/").replace(/\/+$/,"");if(_p!=="/"&&_p!=="")return;try{window.switchAppPage("home")}catch(e){}try{var _showLog=function(){try{showWrldLog()}catch(e){}};if(typeof requestIdleCallback==="function")requestIdleCallback(_showLog,{timeout:1500});else setTimeout(_showLog,300)}catch(e){}},0);var _savedPlaylistScroll=0;window.switchAppPage=function(e){trackVisit(e),window.scrollTo(0,0),document.getElementById("page-section-player").classList.contains("active")&&(_savedPlaylistScroll=playlistContainer?playlistContainer.scrollTop:0),hideInfoPanel(),hideCoverArt(),_artistPanelOpen&&toggleArtistPanel(_artistPanelOpen),"function"==typeof hideMobileMenu&&hideMobileMenu(),document.querySelectorAll(".page-tab-btn").forEach(e=>{e.classList.remove("active")});const t=document.getElementById(`page-nav-${"suggestions"===e?"wanted":e}`);t&&t.classList.add("active"),document.querySelectorAll(".app-page").forEach(e=>{e.classList.remove("active")});const a=document.getElementById(`page-section-${e}`);a&&a.classList.add("active"),"account"===e&&"function"==typeof window.accountSectionShown&&window.accountSectionShown(),"profile"===e&&"function"==typeof window.profileSectionShown&&window.profileSectionShown();var n=document.querySelector("nav");n.className=n.className.replace(/nav-\w+/g,"").trim(),n.classList.add("nav-"+e);var o;"player"===e?(renderPlaylistUI(),requestAnimationFrame(function(){playlistContainer&&(playlistContainer.scrollTop=_savedPlaylistScroll)}),showShortcutsToast(),hideDeckPlayer(),"function"==typeof requestIdleCallback?requestIdleCallback(_initBgMotion,{timeout:800}):setTimeout(_initBgMotion,200)):((o=document.getElementById("shortcuts-toast"))&&(o.remove(),_shortcutsToast=null)),"hub"===e&&renderCommunityTab(),"wanted"===e&&(renderWantedVault(),initWanted()),"suggestions"===e&&window.renderSuggestions&&window.renderSuggestions(),"owner"===e&&(ownerAutoUnlock()),"community"===e&&"function"==typeof window.initCommunityRealtime&&window.initCommunityRealtime();try{window.dispatchEvent(new Event("thw:pagechange"))}catch(_){}}/* Escape cancels an open Wanted Vault reply. This used to live inside the dead mobile-menu branch, where the if (menuToggle && mobileMenu) guard meant it never ran - so Escape did nothing. Registered for real now that the branch is gone. */
document.addEventListener("keydown",function(e){"Escape"===e.key&&_wantedReplyTo&&cancelReplyWanted()});
/* Shared swipe-down-to-dismiss for the bottom sheets. One implementation so
   the sheets cannot drift apart: each caller supplies the panel to slide, the
   dim to fade and its own close callback. */
window.thwSwipeDismiss = function (o) {
  if (!o || !o.root || !o.panel || o.root._thwSwipeWired) return;
  o.root._thwSwipeWired = true;
  var panel = o.panel, backdrop = o.backdrop || null, close = o.onClose;
  var grab = o.grab || [panel], THRESH = 72;
  var startY = null, startScroll = 0, engaged = false, mouse = false;
  var baseY = 0, baseOpacity = 1, baseBackdrop = 1;

  /* Use the element the finger actually touched as the scroller, not always
     the panel: the profile list and the online roster scroll inside it. */
  function scroller(node) {
    var el = node && node.nodeType === 1 ? node : panel;
    while (el && el !== panel.parentNode) {
      var st = getComputedStyle(el);
      if (/(auto|scroll)/.test(st.overflowY) && el.scrollHeight > el.clientHeight + 1) return el;
      el = el.parentElement;
    }
    return panel;
  }
  function reset() {
    startY = null; engaged = false; mouse = false;
    panel.style.transform = "";
    panel.style.opacity = "";
    if (backdrop) backdrop.style.opacity = "";
  }
  /* Inline overrides are only for the lifetime of the gesture. Clearing them
     lets each sheet's own open animation play again the next time it opens. */
  function settle() {
    panel.style.transition = "";
    panel.style.animation = "";
    panel.style.willChange = "";
    if (backdrop) {
      backdrop.style.transition = "";
      backdrop.style.animation = "";
    }
  }
  function onStart(y, node) {
    startY = y; engaged = false;
    var s = scroller(node);
    startScroll = s ? s.scrollTop || 0 : 0;
  }
  function onMove(y, e) {
    if (startY === null) return;
    var dy = y - startY;
    /* Downward only, and only from the top of the sheet's own scroll area. */
    if (dy < -8 || (startScroll > 0 && dy < 24)) { reset(); settle(); return; }
    if (dy <= 0) return;
    if (!engaged) {
      engaged = true;
      /* Read the in-flight opening animation before cancelling it, so the
         sheet carries on from where it actually is instead of jumping. */
      try {
        var cs = getComputedStyle(panel);
        var mt = new DOMMatrixReadOnly(cs.transform === "none" ? "" : cs.transform);
        baseY = mt.m42 || 0;
        baseOpacity = parseFloat(cs.opacity) || 1;
        if (backdrop) baseBackdrop = parseFloat(getComputedStyle(backdrop).opacity) || 1;
      } catch (_) { baseY = 0; baseOpacity = 1; baseBackdrop = 1; }
      /* Opening animations outrank inline styles in the cascade. Cancel both
         the panel's and the dim's, otherwise the sheet slides while the dim
         stays put - the two look detached from each other. */
      panel.style.animation = "none";
      panel.style.willChange = "transform, opacity";
      if (backdrop) backdrop.style.animation = "none";
    }
    if (e && e.cancelable) e.preventDefault();
    var eased = dy > 120 ? 120 + (dy - 120) * 0.6 : dy;
    panel.style.transition = "none";
    panel.style.transform = "translateY(" + (baseY + eased) + "px)";
    panel.style.opacity = String(Math.max(0.35, baseOpacity - eased / 480));
    if (backdrop) {
      /* No CSS transition while dragging: the dim must track the finger with
         the panel, not lag half a second behind it. */
      backdrop.style.transition = "none";
      backdrop.style.opacity = String(Math.max(0, baseBackdrop - eased / 240));
    }
  }
  function onEnd(e) {
    if (startY === null) return;
    var m = /translateY\((-?\d+(?:\.\d+)?)px\)/.exec(panel.style.transform || "");
    var dy = m ? parseFloat(m[1]) : 0;
    var wasMouse = mouse;
    startY = null; engaged = false; mouse = false;
    panel.style.transition = "transform .22s cubic-bezier(.2,.8,.2,1), opacity .22s ease";
    if (backdrop) backdrop.style.transition = "opacity .22s ease";
    if (dy >= THRESH) {
      panel.style.transform = "translateY(110%)";
      panel.style.opacity = "0";
      if (backdrop) backdrop.style.opacity = "0";
      setTimeout(function () {
        try { close(); } catch (e) {}
        reset();
        settle();
      }, 230);
    } else {
      reset();
      setTimeout(settle, 230);
    }
    if (wasMouse && e && e.pointerId !== undefined) {
      try { panel.releasePointerCapture(e.pointerId); } catch (_) {}
    }
  }
  grab.forEach(function (t) {
    if (!t) return;
    t.addEventListener("touchstart", function (e) {
      var p = e.touches && e.touches[0];
      if (p) onStart(p.clientY, e.target);
    }, { passive: true });
    /* touchmove must stay non-passive so an engaged drag can preventDefault
       and keep the sheet glued to the finger. */
    t.addEventListener("touchmove", function (e) {
      var p = e.touches && e.touches[0];
      if (p) onMove(p.clientY, e);
    }, { passive: false });
    t.addEventListener("touchend", onEnd, { passive: true });
    t.addEventListener("touchcancel", onEnd, { passive: true });
    /* Mouse drag covers desktop browsers and trackpad users; touch pointer
       events are ignored so a real finger is handled exactly once. */
    t.addEventListener("pointerdown", function (e) {
      if (e.pointerType !== "mouse" || e.button !== 0) return;
      mouse = true;
      onStart(e.clientY, e.target);
      try { t.setPointerCapture(e.pointerId); } catch (_) {}
    });
    t.addEventListener("pointermove", function (e) {
      if (mouse) onMove(e.clientY, e);
    });
    t.addEventListener("pointerup", onEnd);
    t.addEventListener("pointercancel", onEnd);
  });
};
function _thwAttachSheetDismiss(sheet) {
  if (!sheet || sheet._thwDismissWired) return;
  sheet._thwDismissWired = true;
  window.thwSwipeDismiss({
    root: sheet,
    panel: sheet.querySelector(".thw-sheet-panel"),
    backdrop: sheet.querySelector(".thw-sheet-backdrop"),
    grab: [sheet.querySelector(".thw-sheet-panel"), sheet.querySelector(".thw-sheet-handle")],
    onClose: function () { closeMobileProfileMenu(); }
  });
}
var _mbnProfOpen=false;function thwNavOpenMessages(){try{var signedIn=false;try{signedIn=!!localStorage.getItem('wantedAuthUser')}catch(e){}if(signedIn&&window.THWSocial&&typeof window.THWSocial.open==='function'){try{closeMobileProfileMenu()}catch(e){}_mbnProfOpen=false;window.THWSocial.open()}else if(window.switchAppPage){try{window.switchAppPage('login')}catch(e){}if(window.showToast)window.showToast('Sign in to see your messages','info',1800)}}catch(e){}}function thwSetDeckAwayForSheet(away){try{if(typeof window.THWDeckOverlayHide==='function')window.THWDeckOverlayHide(away)}catch(e){}}function toggleMobileProfileMenu(){var p=document.getElementById("mobile-profile-popup");if(p){var wasOpen=!p.classList.contains("hidden");p.classList.toggle("hidden");var nowOpen=!p.classList.contains("hidden");thwSetDeckAwayForSheet(nowOpen);if(nowOpen&&!wasOpen){try{_lockScroll()}catch(e){}}else if(!nowOpen&&wasOpen){try{_unlockScroll()}catch(e){}}_mbnProfOpen=nowOpen;if(nowOpen){_thwAttachSheetDismiss(p);}else{var panel=p.querySelector(".thw-sheet-panel");if(panel){panel.style.transform="";panel.style.opacity="";}}}}function closeMobileProfileMenu(){var p=document.getElementById("mobile-profile-popup");if(p){var wasOpen=!p.classList.contains("hidden");p.classList.add("hidden");if(wasOpen){try{_unlockScroll()}catch(e){}thwSetDeckAwayForSheet(false)}}_mbnProfOpen=false}function _updateMBN(page){document.querySelectorAll(".mbn-item").forEach(function(b){b.classList.toggle("active",b.getAttribute("data-page")===page)})}var _thwPageLabels={home:"Lobby",player:"WRLD Player",hub:"The Vault",era:"Era Pages",tracker:"The Tracker",leaderboard:"Leaderboard",stats:"Stats",updates:"Updates",song:"Track",wanted:"Wanted Vault",suggestions:"Suggestions",submitted:"Submissions","community-themes":"Community Themes",credits:"Credits",gallery:"Gallery",people:"People &amp; Producers",roadmap:"Roadmap",about:"About the project",partner:"Partnership",desktop:"Desktop App",profile:"Profile",account:"Account Settings",failed:"Failed Projects"};window.__thwPlayContext="Lobby";var _origSwitch=window.switchAppPage;window.switchAppPage=function(page){_origSwitch.call(window,page);try{window.__thwPlayContext=_thwPageLabels[page]||(page?String(page).charAt(0).toUpperCase()+String(page).slice(1):"Lobby")}catch(e){}_updateMBN(page);closeMobileProfileMenu()};const scrollTopBtn=document.getElementById("scrollTopBtn");var navEl=document.querySelector("nav"),_scrollRaf=null,_lastSt=-1;window.addEventListener("scroll",function(){_scrollRaf||(_scrollRaf=requestAnimationFrame(function(){_scrollRaf=null;var e=document.body.scrollTop||document.documentElement.scrollTop;e!==_lastSt&&(_lastSt=e,scrollTopBtn.style.display=e>400?"flex":"none",navEl.classList.toggle("scrolled",e>30))}))},{passive:!0});let members=54,vcUsers=2;const memberEl=document.getElementById("live-member-count"),vcEl=document.getElementById("live-vc-count");function switchLobbyTab(e){document.querySelectorAll('[id^="lobby-tab-"]').forEach(t=>t.classList.remove("active"));const b=document.getElementById("lobby-tab-"+e);b&&b.classList.add("active");document.querySelectorAll(".lobby-panel").forEach(p=>{const on=p.id==="lobby-panel-"+e;p.classList.toggle("hidden",!on)})}function filterComps(e){document.querySelectorAll('[id^="comp-btn-"]').forEach(e=>e.classList.remove("active"));const t=document.getElementById(`comp-btn-${e}`);t&&t.classList.add("active"),document.querySelectorAll("#comps-list li").forEach(t=>{"all"===e||t.classList.contains(`comp-item-${e}`)?t.style.display="block":t.style.display="none"})}let currentTrackIndex=-1,isPlaying=!1,playerCurrentCategoryFilter="all",trackQueue=[],repeatMode=0,shuffleMode=0,trackHistory=[],gridView=!1;const audio=new Audio;audio.preload="auto",audio.style.display="none",document.body.appendChild(audio);const trackBlobUrls=[],_prefetchingIndexes=new Set;let blobPrefetchController=null,favorites=JSON.parse(localStorage.getItem("jw_favorites")||"{}");function _acSync(body){var u="";try{u=localStorage.getItem("wantedUserId")||""}catch(e){}if(!u)return;try{if(!localStorage.getItem("wantedAuthUser"))return;}catch(e){return;}try{body.user=u;fetch("/api/account",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}).catch(function(){})}catch(e){}}var _wantedFetched=!1,_favGateApplied=!1;function isSignedInNow(){try{if(typeof window.__thwAuthSignedIn==="boolean")return window.__thwAuthSignedIn}catch(e){}try{if(localStorage.getItem("wantedAuthUser"))return!0}catch(e){}try{var w=document.getElementById("nav-account-wrap");if(w&&w.style.display!=="none")return!0}catch(e){}return!1}function _syncFavGate(){var e=!1;try{e=isSignedInNow()}catch(t){e=!1}if(e===_favGateApplied)return;_favGateApplied=e;try{renderPlaylistUI()}catch(t){}try{updatePlaylistCounter()}catch(t){}try{"function"==typeof updateFavBtn&&updateFavBtn()}catch(t){}}function toggleFavorite(e){if(!isSignedInNow()){showToast("Sign in to favorite tracks","info",2500);return}if(typeof e==="number"){if(!(trackList[e]&&trackList[e].title))return;e=trackList[e].title;}var t=String(e),__wasFav=!!favorites[t];favorites[t]?delete favorites[t]:favorites[t]=!0;var __label=trackList[e]&&trackList[e].title?trackList[e].title:t;localStorage.setItem("jw_favorites",JSON.stringify(favorites)),renderPlaylistUI();/* Confirmed the change - the heart filling is the only feedback otherwise, which is easy to miss when tapping through the player. Keyed off the state AFTER the toggle so the wording cannot disagree with what happened. */try{showToast(__wasFav?"Removed from favorites":"Added to favorites","success",1800);}catch(__e){}_acSync({action:"toggleFavorite",title:__label})};window.loadServerFavorites=function(titles){titles=titles||[];var low=[];for(var i=0;i<titles.length;i++)low.push(String(titles[i]).trim().toLowerCase());var map={};for(var j=0;j<trackList.length;j++){var t=trackList[j]&&trackList[j].title?String(trackList[j].title).trim().toLowerCase():"";if(t&&low.indexOf(t)>=0)map[String(j)]=!0}favorites=map;try{localStorage.setItem("jw_favorites",JSON.stringify(favorites))}catch(e){}renderPlaylistUI()};let customPlaylists=JSON.parse(localStorage.getItem("jw_custom_playlists")||"[]"),_currentPlaylistDetailId=null;function saveCustomPlaylists(){localStorage.setItem("jw_custom_playlists",JSON.stringify(customPlaylists)),renderCustomPlaylistsUI()}function renderCustomPlaylistsUI(){renderHubPlaylists(),renderSidebarPlaylists()}function renderHubPlaylists(){var e=document.getElementById("custom-playlists-container");if(e)if(customPlaylists.length){for(var t="",a=0;a<customPlaylists.length;a++){var n=customPlaylists[a];t+='<div class="playlist-card" onclick="openPlaylistDetail('+a+')"><div><div class="playlist-card-name">'+n.name.replace(/</g,"&lt;")+'</div><div class="playlist-card-count">'+(n.tracks?n.tracks.length:0)+' tracks</div></div><div class="playlist-card-actions"><button onclick="event.stopPropagation();deletePlaylist('+a+')" title="Delete Playlist"><i class="fas fa-trash-alt"></i></button></div></div>'}e.innerHTML=t}else e.innerHTML='<div class="text-gray-500 text-[11px] italic">No custom playlists yet. Click "+ New" to create one.</div>'}function renderSidebarPlaylists(){var e=document.getElementById("sidebar-playlists-container");if(e)if(customPlaylists.length){for(var t="",a=0;a<customPlaylists.length;a++){var n=customPlaylists[a];t+='<div class="playlist-card" onclick="openPlaylistDetail('+a+')"><div><div class="playlist-card-name">'+n.name.replace(/</g,"&lt;")+'</div><div class="playlist-card-count">'+(n.tracks?n.tracks.length:0)+' tracks</div></div><div class="playlist-card-actions"><button onclick="event.stopPropagation();deletePlaylist('+a+')" title="Delete"><i class="fas fa-trash-alt"></i></button></div></div>'}e.innerHTML=t}else e.innerHTML=customPlaylists.length?'<div class="text-gray-500 text-[10px] italic">No playlists yet. Click + New to create one.</div>':'<div class="text-gray-500 text-[10px] italic">No playlists yet. Sign in to create playlists.</div>'}function togglePlayerSidebar(){var e=document.getElementById("player-sidebar");if(e)if(e.classList.contains("hidden")){e.classList.remove("hidden","closing");var t=document.fullscreenElement||document.webkitFullscreenElement||document.mozFullScreenElement||document.msFullscreenElement?0:document.querySelector("nav")?.offsetHeight||0;e.style.top=t+"px",e.style.maxHeight=window.innerHeight-t+"px",e.style.height=window.innerHeight-t+"px",renderSidebarPlaylists()}else e.classList.add("closing"),setTimeout(function(){e.classList.add("hidden"),e.classList.remove("closing")},250)}function showCreatePlaylistSidebar(){showCreatePlaylistModal()}function togglePW(e,t){var a=document.getElementById(e);if(a){var n="password"===a.type;a.type=n?"text":"password",t.innerHTML=n?'<i class="fas fa-eye-slash"></i>':'<i class="fas fa-eye"></i>'}}function showCreatePlaylistModal(){var e=document.getElementById("create-playlist-modal");if(e){e.classList.remove("hidden");var t=document.getElementById("new-playlist-name");t&&(t.value="",setTimeout(function(){t.focus()},100))}}function hideCreatePlaylistModal(){document.getElementById("create-playlist-modal")?.classList.add("hidden")}function confirmCreatePlaylist(){var e=document.getElementById("new-playlist-name");if(e){var t=e.value.trim();t?(customPlaylists.push({name:t,tracks:[]}),saveCustomPlaylists(),hideCreatePlaylistModal(),showToast('Playlist "'+t+'" created')):showToast("Please enter a playlist name")}}function deletePlaylist(e){customPlaylists[e]&&confirm('Delete "'+customPlaylists[e].name+'"?')&&(customPlaylists.splice(e,1),saveCustomPlaylists())}function openPlaylistDetail(e){var t=customPlaylists[e];if(t){_currentPlaylistDetailId=e;var a=document.getElementById("playlist-detail-title");a&&(a.textContent=t.name),renderPlaylistDetailTracks(e),document.getElementById("playlist-detail-modal")?.classList.remove("hidden")}}function hidePlaylistDetail(){document.getElementById("playlist-detail-modal")?.classList.add("hidden"),_currentPlaylistDetailId=null}function deleteCurrentPlaylist(){null!==_currentPlaylistDetailId&&(deletePlaylist(_currentPlaylistDetailId),hidePlaylistDetail())}function renderPlaylistDetailTracks(e){var t=customPlaylists[e];if(t){var a=document.getElementById("playlist-detail-tracks");if(a)if(t.tracks&&t.tracks.length){for(var n="",o=0;o<t.tracks.length;o++){var r=t.tracks[o],s=trackList[r];s&&(n+='<div class="playlist-track-item" data-pl-track="'+o+'" draggable="true"><span class="drag-handle"><i class="fas fa-grip-lines"></i></span><span class="text-gray-500 font-mono text-[10px] w-4">'+(o+1)+'</span><span class="truncate">'+s.title.replace(/</g,"&lt;")+'</span><button class="remove-from-playlist" onclick="removeFromPlaylist('+e+","+o+')" title="Remove"><i class="fas fa-times"></i></button></div>')}a.innerHTML=n,a.querySelectorAll(".playlist-track-item[draggable]").forEach(function(t){t.addEventListener("dragstart",function(e){t.classList.add("dragging"),e.dataTransfer.setData("text/plain",t.getAttribute("data-pl-track"))}),t.addEventListener("dragend",function(){t.classList.remove("dragging")}),t.addEventListener("dragover",function(e){e.preventDefault()}),t.addEventListener("drop",function(a){a.preventDefault();var n=parseInt(a.dataTransfer.getData("text/plain")),o=parseInt(t.getAttribute("data-pl-track"));if(!isNaN(n)&&!isNaN(o)&&n!==o){var r=customPlaylists[e].tracks,s=r.splice(n,1)[0];r.splice(o,0,s),saveCustomPlaylists(),renderPlaylistDetailTracks(e)}})})}else a.innerHTML='<div class="text-gray-500 text-[10px] italic py-4 text-center">No tracks in this playlist yet. Click <i class="fas fa-plus text-cyan-400"></i> on any track to add it.</div>'}}function addTrackToPlaylist(e,t){var a=customPlaylists[t];a&&(a.tracks||(a.tracks=[]),-1===a.tracks.indexOf(e)?(a.tracks.push(e),saveCustomPlaylists(),showToast('Added to "'+a.name+'"')):showToast("Already in playlist"))}function removeFromPlaylist(e,t){var a=customPlaylists[e];a&&a.tracks&&(a.tracks.splice(t,1),saveCustomPlaylists(),renderPlaylistDetailTracks(e))}function isFavorite(e){return isSignedInNow()&&!!favorites[String(e)]}function matchesFilter(e,t){return!t||"all"===t||("favorites"===t?isFavorite(e):trackList[e]&&trackList[e].category===t.toLowerCase())}function addToQueue(e){e<0||e>=trackList.length||(trackQueue.push(e),renderQueueUI(),renderQueueDropdown(),updateQueueBadge())}window.queueTracks=function(titles){if(!titles||!titles.length)return;var idxs=[];for(var i=0;i<titles.length;i++){for(var j=0;j<trackList.length;j++){if(String(trackList[j].title)===String(titles[i])){idxs.push(j);break}}}if(!idxs.length)return;trackQueue.length=0;for(var k=0;k<idxs.length;k++)trackQueue.push(idxs[k]);if(typeof selectTrackFromList==="function")selectTrackFromList(idxs[0],true);renderQueueUI();renderQueueDropdown&&renderQueueDropdown();updateQueueBadge&&updateQueueBadge()};function removeFromQueue(e){var t=document.querySelector('#queue-container .queue-item[data-qi="'+e+'"]'),a=document.querySelector('#queue-dropdown-container .queue-item[data-qi="'+e+'"]');t&&t.classList.add("removing"),a&&a.classList.add("removing"),setTimeout(function(){trackQueue.splice(e,1),renderQueueUI(),renderQueueDropdown(),updateQueueBadge()},280)}function clearQueue(){document.querySelectorAll("#queue-container .queue-item, #queue-dropdown-container .queue-item").forEach(function(e){e.classList.add("removing")}),setTimeout(function(){trackQueue=[],renderQueueUI(),renderQueueDropdown(),updateQueueBadge()},280)}function playNextFromQueue(){if(0===trackQueue.length)return!1;const e=trackQueue.shift();return currentTrackIndex=e,loadTrack(currentTrackIndex),playAudio(),renderQueueUI(),renderQueueDropdown(),updateQueueBadge(),renderPlaylistUI(),!0}function nextTrack(){if(trackQueue.length>0)return playNextFromQueue();var __as=(window.wrldPlayerSettings&&window.wrldPlayerSettings.get&&window.wrldPlayerSettings.get("autoplaySimilar"))||false;if(__as&&shuffleMode===0){var ERA_RE=/\((999|GB&GR|WOD|DRFL|JW3|POST|OUT|AF|ND|BDM|HIH|SoundCloud)\)/i,cur=trackList[currentTrackIndex],curTag=String((cur||{}).tag||"").replace(/\[?\d+m/g,""),m=curTag.match(ERA_RE);if(m){var era=m[1].toUpperCase(),cand=[];for(var t=0;t<trackList.length;t++)if(t!==currentTrackIndex&&matchesFilter(t,playerCurrentCategoryFilter)){var tTag=String((trackList[t]||{}).tag||"").replace(/\[?\d+m/g,""),tM=tTag.match(ERA_RE);if(tM&&tM[1].toUpperCase()===era)cand.push(t)}if(cand.length>0)return trackHistory.push(currentTrackIndex),currentTrackIndex=cand[Math.floor(Math.random()*cand.length)],loadTrack(currentTrackIndex),isPlaying&&playAudio(),renderPlaylistUI(),!0}}if(shuffleMode>0){for(var e=[],t=0;t<trackList.length;t++)t!==currentTrackIndex&&matchesFilter(t,playerCurrentCategoryFilter)&&e.push(t);if(e.length>0)return trackHistory.push(currentTrackIndex),currentTrackIndex=e[Math.floor(Math.random()*e.length)],loadTrack(currentTrackIndex),isPlaying&&playAudio(),renderPlaylistUI(),!0}let a=currentTrackIndex,n=0;do{a=(a+1)%trackList.length,n++}while(!matchesFilter(a,playerCurrentCategoryFilter)&&n<trackList.length);return currentTrackIndex=a,loadTrack(currentTrackIndex),isPlaying&&playAudio(),renderPlaylistUI(),!0}document.addEventListener("click",function(e){var t=e.target.closest(".add-to-playlist-btn");if(t){e.preventDefault();var a=parseInt(t.getAttribute("data-playlist-idx"));if(!isNaN(a))playerAddToPlaylist(a)}}),trackList.sort((e,t)=>e.title.localeCompare(t.title));const playBtn=document.getElementById("play-btn"),playIcon=document.getElementById("play-icon"),prevBtn=document.getElementById("prev-btn"),nextBtn=document.getElementById("next-btn"),progressBar=document.getElementById("progress-bar"),progressContainer=document.getElementById("progress-container"),trackTitle=document.getElementById("track-title"),trackTag=document.getElementById("track-tag"),trackArtist=document.getElementById("track-artist");var _coverFallback="data:image/svg+xml,"+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#1a1a2e"/><circle cx="100" cy="100" r="60" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2"/><circle cx="100" cy="100" r="22" fill="none" stroke="rgba(255,255,255,0.1)" stroke-width="2"/><line x1="40" y1="40" x2="160" y2="160" stroke="rgba(255,255,255,0.05)" stroke-width="1"/><line x1="160" y1="40" x2="40" y2="160" stroke="rgba(255,255,255,0.05)" stroke-width="1"/><text x="100" y="185" text-anchor="middle" fill="rgba(255,255,255,0.2)" font-size="8" font-family="monospace">NO COVER</text></svg>');const playerCover=document.getElementById("player-cover");playerCover&&playerCover.addEventListener("error",function(){-1===this.src.indexOf("Juice-WRLD.png")?this.src="Juice-WRLD.png":this.src!==_coverFallback&&(this.src=_coverFallback)});const currentTimeText=document.getElementById("current-time"),durationTimeText=document.getElementById("duration-time"),vinylPlayer=document.getElementById("vinyl-player"),vinylWrapper=document.getElementById("vinyl-wrapper"),playlistContainer=document.getElementById("scrollable-playlist");function getCategoryEmoji(e){return"sessions"===e?"🎧":"leaks"===e?"💎":"halloween"===e?"🎃":"🎵"}function getTrackAlbum(e){return e?"string"==typeof e.album&&e.album.trim()?e.album.trim():"string"==typeof e.tag&&e.tag.trim()?e.tag.trim():"":""}var _playlistBuilt=!1;function updatePlaylistCounter(){var e=document.getElementById("playlist-track-counter");if(e){var t=trackList.length;if("all"!==playerCurrentCategoryFilter)if("favorites"!==playerCurrentCategoryFilter){for(a=0,n=0;n<t;n++)trackList[n].category===playerCurrentCategoryFilter.toLowerCase()&&a++;e.textContent=a+" of "+t+" Track"+(1!==a?"s":"")}else{for(var a=0,n=0;n<t;n++)isFavorite(n)&&a++;e.textContent=a+" Favorited Track"+(1!==a?"s":"")}else e.textContent="All "+t+" Tracks"}}function staggerQueueItems(e){requestAnimationFrame(function(){for(var t=e.querySelectorAll(".queue-item"),a=0;a<t.length;a++)t[a].style.transitionDelay=30*a+"ms",t[a].classList.add("visible")})}function renderQueueUI(){var e=document.getElementById("queue-container");if(e)if(0!==trackQueue.length){for(var t="",a=0;a<trackQueue.length;a++){var n=trackQueue[a],o=trackList[n];if(o){var r=o.cover||"Juice-WRLD.png",s=getCoverGradientStyle(r);t+='<div class="queue-item" data-qi="'+a+'" data-idx="'+n+'">',t+='<div class="queue-item-cover"><img src="'+r+'" decoding="async" onerror="this.src=\'Juice-WRLD.png\'"></div>',t+='<div class="queue-item-info"><p class="queue-item-title" data-gradient="'+r.replace(/['"]/g,"")+'" style="'+s+'">'+o.title+'</p><p class="queue-item-tag" data-gradient="'+r.replace(/['"]/g,"")+'" style="'+s+'">'+getTrackAlbum(o)+"</p></div>",t+='<button class="queue-remove-btn" title="Remove"><i class="fas fa-times"></i></button>',t+="</div>"}}e.innerHTML=t,e.querySelectorAll(".queue-item").forEach(function(e){e.addEventListener("click",function(t){if(!t.target.closest(".queue-remove-btn")){var a=parseInt(e.getAttribute("data-qi")),n=parseInt(e.getAttribute("data-idx"));trackQueue.splice(a,1),currentTrackIndex=n,loadTrack(currentTrackIndex),playAudio(),renderQueueUI(),renderQueueDropdown(),updateQueueBadge(),renderPlaylistUI()}})}),e.querySelectorAll(".queue-remove-btn").forEach(function(e){e.addEventListener("click",function(t){t.stopPropagation();var a=e.closest(".queue-item");removeFromQueue(parseInt(a.getAttribute("data-qi")))})}),staggerQueueItems(e)}else e.innerHTML='<p class="text-[10px] text-gray-500 text-center py-4">Queue is empty &#x2728; add tracks from the playlist</p>'}function updateQueueBadge(){var e=document.getElementById("queue-badge");e&&(trackQueue.length>0?(e.textContent=trackQueue.length,e.style.display="flex",e.classList.remove("pop"),e.offsetWidth,e.classList.add("pop")):e.style.display="none",updateDeckQueueBadge())}function toggleQueuePanel(){var e=document.getElementById("queue-dropdown");if(e){e.classList.toggle("hidden");var t=document.getElementById("shortcuts-dropdown");t&&t.classList.add("hidden"),e.classList.contains("hidden")||renderQueueDropdown()}}function toggleShortcuts(){if(!(window.innerWidth<768)){var e=document.getElementById("shortcuts-overlay");if(e){e.classList.contains("hidden")&&hideInfoPanel(),e.classList.toggle("hidden");var t=!e.classList.contains("hidden");document.body.style.overflow=t?"hidden":"",document.documentElement.style.overflow=t?"hidden":"";var a=document.getElementById("queue-dropdown");a&&a.classList.add("hidden")}}}function closeShortcutsOverlay(e){if(!e||e.target===e.currentTarget){var t=document.getElementById("shortcuts-overlay");if(t&&!t.classList.contains("hidden")){var a=t.querySelector(".shortcuts-modal");a&&a.classList.add("closing"),t.classList.add("closing"),setTimeout(function(){t.classList.remove("closing"),t.classList.add("hidden"),a&&a.classList.remove("closing"),document.body.style.overflow="",document.documentElement.style.overflow=""},250)}}}function closeWrldLog(e){var t=document.getElementById("wrldlog-overlay");if(t){t.style.display="none";document.documentElement.classList.remove("wrldlog-scrolllock")}return false}function showWrldLog(){var t=document.getElementById("wrldlog-overlay");if(t){t.style.display="flex";document.documentElement.classList.add("wrldlog-scrolllock")}}function renderQueueDropdown(){var e=document.getElementById("queue-dropdown-container");if(e)if(0!==trackQueue.length){for(var t="",a=0;a<trackQueue.length;a++){var n=trackQueue[a],o=trackList[n];if(o){var r=o.cover||"Juice-WRLD.png",s=getCoverGradientStyle(r);t+='<div class="queue-item" data-qi="'+a+'" data-idx="'+n+'">',t+='<div class="queue-item-cover"><img src="'+r+'" decoding="async" onerror="this.src=\'Juice-WRLD.png\'"></div>',t+='<div class="queue-item-info"><p class="queue-item-title" data-gradient="'+r.replace(/['"]/g,"")+'" style="'+s+'">'+o.title+'</p><p class="queue-item-tag" data-gradient="'+r.replace(/['"]/g,"")+'" style="'+s+'">'+getTrackAlbum(o)+"</p></div>",t+='<button class="queue-remove-btn" title="Remove"><i class="fas fa-times"></i></button>',t+="</div>"}}e.innerHTML=t,e.querySelectorAll(".queue-item").forEach(function(e){e.addEventListener("click",function(t){if(!t.target.closest(".queue-remove-btn")){var a=parseInt(e.getAttribute("data-qi")),n=parseInt(e.getAttribute("data-idx"));trackQueue.splice(a,1),currentTrackIndex=n,loadTrack(currentTrackIndex),playAudio(),renderQueueDropdown(),renderQueueUI(),updateQueueBadge(),renderPlaylistUI()}})}),e.querySelectorAll(".queue-remove-btn").forEach(function(e){e.addEventListener("click",function(t){t.stopPropagation();var a=e.closest(".queue-item");removeFromQueue(parseInt(a.getAttribute("data-qi")))})}),staggerQueueItems(e)}else e.innerHTML='<div class="queue-empty">Queue is empty</div>'}window.selectTrackFromList=function(e,t){try{var __rq=window.wrldPlayerSettings&&window.wrldPlayerSettings.get&&window.wrldPlayerSettings.get("replaceQueue");if(__rq===true&&trackQueue.length){trackQueue.length=0;if(typeof renderQueueUI==="function")renderQueueUI();if(typeof renderQueueDropdown==="function")renderQueueDropdown();if(typeof updateQueueBadge==="function")updateQueueBadge();}}catch(_){}currentTrackIndex=e,(s=document.getElementById("player-panel"))&&s.classList.remove("player-blank");var a=document.getElementById("controls-container");a&&(a.style.display="");var n=document.getElementById("progress-container");n&&(n.style.display="");var o=document.getElementById("current-time");o&&(o.style.display="");var r=document.getElementById("duration-time");r&&(r.style.display="");var s,i=document.getElementById("vinyl-wrapper");i&&(i.style.display=""),infoBtn&&infoBtn.classList.remove("hidden"),playerCover.style.objectFit="contain",trackTitle.style.fontSize="",trackTitle.style.textAlign="",trackTitle.style.padding="",trackTitle.style.display="",trackTitle.style.position="",trackTitle.style.top="",trackTitle.style.left="",trackTitle.style.transform="",trackTitle.style.width="",trackTitle.style.maxWidth="",trackTitle.style.margin="",(s=document.getElementById("player-panel"))&&(s.style.padding="",s.style.position=""),loadTrack(currentTrackIndex),playAudio(),renderPlaylistUI(),searchInput&&""!==searchInput.value&&applySearchFilter(),refreshInfoPanel();var l=trackList[e];if(l&&/Xmas|xmas|Christmas/i.test(l.title)){var d=document.querySelector('[data-idx="'+e+'"] .playlist-title');d&&(d.style.backgroundImage="linear-gradient(135deg,#ff0000,#00ff00)",d.style.webkitBackgroundClip="text",d.style.backgroundClip="text",d.style.webkitTextFillColor="transparent",d.style.color="transparent")}t||(updateDeckPlayer(),showShortcutsToast());var c=document.getElementById("info-btn");c&&c.classList.remove("hidden")};let _initialLoad=!0;function loadTrack(e,t){if(e<0||e>=trackList.length)return;updateFavBtn&&updateFavBtn();const a=trackList[e];pendingScrub=null;const n=[trackTitle,trackTag,trackArtist,vinylWrapper];var o,r="prev"===t?"slide-out-right":"slide-out",s="prev"===t?"slide-in-left":"slide-in";trackBlobUrls[e]?audio.src=trackBlobUrls[e]:(audio.preload="auto",audio.src=a.url||a.mp3),updateMediaSession(),window.dispatchEvent(new CustomEvent("thw:trackchange",{detail:{track:a,index:e,playing:isPlaying}})),_initialLoad?(_initialLoad=!1,trackTitle.textContent=a.title,trackTag.textContent=getTrackAlbum(a),trackArtist.textContent=a.artist||"Juice WRLD",playIcon.className="fas fa-play text-sm",playBtn.classList.remove("playing"),setCoverSrc(playerCover,a.cover||"Juice-WRLD.png","320"),progressContainer.style.setProperty("--progress","0"),currentTimeText.textContent="0:00",durationTimeText.textContent="0:00",document.title="TheHighWRLD Dashboard",applyMainGradient(a.cover||"Juice-WRLD.png"),window.thwPaintAmbient&&window.thwPaintAmbient((window.wrldCoverFor?window.wrldCoverFor(a):a.cover)||"Juice-WRLD.png"),updateDeckPlayer(),prefetchAdjacentTracks(),deckProgress&&(o=deckProgress.querySelector(".deck-progress-bar")||deckProgress.firstElementChild)&&(o.style.transform="scaleX(0)")):(progressContainer.style.setProperty("--progress","0"),currentTimeText.textContent="0:00",durationTimeText.textContent="0:00",deckProgress&&(o=deckProgress.querySelector(".deck-progress-bar")||deckProgress.firstElementChild)&&(o.style.transform="scaleX(0)"),n.forEach(e=>{e.classList.remove("slide-in","slide-in-left"),e.classList.add(r)}),setTimeout(()=>{trackTitle.textContent=a.title,trackTag.textContent=getTrackAlbum(a),trackArtist.textContent=a.artist||"Juice WRLD";var e=(window.wrldCoverFor?window.wrldCoverFor(a):a.cover)||"Juice-WRLD.png";playerCover.src!==e&&(playerCover.src=e),document.title="TheHighWRLD Dashboard",updateMediaSession(),applyMainGradient(e),window.thwPaintAmbient&&window.thwPaintAmbient(e),n.forEach(e=>{e.classList.remove(r),e.classList.add(s)})},320),setTimeout(()=>{n.forEach(e=>e.classList.remove("slide-in")),renderPlaylistUI(),updateDeckPlayer()},750),updateQueueBadge(),prefetchAdjacentTracks(),cleanupBlobUrls(),refreshInfoPanel())}/* Cover art ships as WebP under Covers/webp/ - the PNG originals total ~98 MB,
   the WebP set ~11 MB, and that difference is most of why the artwork felt slow
   to arrive. Only Covers/*.png is rewritten; every other image (player artwork
   such as Juice-WRLD.png, avatars) passes through untouched.

   WebP is attempted first with the PNG as a per-image fallback, because Covers/
   is gitignored and deployed out of band - if the WebP folder has not been
   uploaded alongside the originals, a bare swap would 404 every cover. The
   handler clears itself before retrying so a broken WebP cannot loop. */
function _coverWebp(p){
  var s=String(p||"");
  if(!/\.png$/i.test(s))return null;
  /* Match the LAST "Covers/" path segment and keep everything before it.
     tracks.js now points at raw.githubusercontent.com, whose URL is
     owner/repo/branch/Covers/x.png - one segment deeper than the old CDN form
     this matcher was written for. Matching on the segment itself (greedy, so
     the final one wins) accepts every shape instead of quietly returning null
     and leaving every cover on the full-size PNG. */
  var m=s.match(/^(.*\/)?Covers\//i);
  if(!m)return null;
  return m[0]+"webp/"+s.slice(m[0].length).replace(/\.png$/i,".webp");
}
function setCoverSrc(img,cover,tier){
  if(!img)return;
  var png=String(cover||"")||"Juice-WRLD.png",webp=_coverWebp(png);
  var thumb=tier?_coverThumb(png,tier):null;
  /* The address of the original is kept, so the places that show a cover
     LARGE can ask for a bigger picture than the one that was drawn here. */
  try{img.setAttribute("data-thw-cover",png);}catch(_){}
  img.onerror=null;
  if(!thumb&&!webp){img.src=png;return}
  /* Probe the WebP on a detached Image and assign only a URL already known to
     load, instead of assigning the WebP and retrying from onerror. #player-cover
     also has a global error listener that fires on the same error and overwrites
     whatever this function set, so a cover with no WebP sibling landed on
     Juice-WRLD.png rather than its own art. Assigning only verified URLs leaves
     that listener as the single fallback owner, and the probe warms the cache so
     the real assignment fetches nothing extra. The token guard drops a probe
     whose track has already been superseded. */
  var token=(img._coverToken=(img._coverToken||0)+1);
  var probe=new Image();
  probe.onload=function(){if(img._coverToken===token)img.src=thumb||webp};
  probe.onerror=function(){
    if(img._coverToken!==token)return;
    /* The thumbnail is not deployed. Try the WebP derivative, and let that
       fall back to the original if it is not there either. */
    if(thumb&&webp){
      var p2=new Image();
      p2.onload=function(){if(img._coverToken===token)img.src=webp};
      p2.onerror=function(){if(img._coverToken===token)img.src=png};
      p2.src=webp;
    } else if(webp){ img.src=webp; } else { img.src=png; }
  };
  probe.src=thumb||webp;
}
window.setCoverSrc=setCoverSrc;
/* Exported so player-performance.js reuses this matcher instead of keeping its
   own copy. Two copies is how the last one quietly went stale: the row copy
   still used the old two-segment pattern and served full-size PNGs. */
window._coverWebp=_coverWebp;
/* Batch 27 - the thumbnail tiers.
 *
 * The covers are 400-1024px PNGs, up to 11 MB each. The track list draws them
 * at 24 pixels, the credits wall at 150. Fetching the original to paint a 24
 * pixel square was the single largest thing this site did on a cold visit:
 * 122 MB for one pass through the player list, and another 11 MB for the
 * credits wall.
 *
 * Three tiers of small WebP, each 2x the size it is drawn at:
 *   64   the list rows, the Deck's cover, the queue
 *   128  the stat art, trending, recent, the mobile player
 *   320  the credits wall, the info panel cover
 *
 * The whole set is 4.7 MB for all three tiers, against 138 MB of PNG.
 *
 * The thumbnail is served from this site rather than from
 * raw.githubusercontent.com, so it comes off the same CDN edge as the rest of
 * the page and never waits on a second origin. */
var _THUMB_TIERS = { "64": 1, "128": 1, "320": 1, "640": 1 };
function _coverThumb(p, tier) {
  var src = String(p || "");
  if (!src) return null;
  var box = String(tier || "64");
  if (!_THUMB_TIERS[box]) return null;
  /* Anchor on the LAST "Covers/" segment, for the same reason _coverWebp
     does: the cover paths come in several shapes - "Covers/x.png",
     "./Covers/x.png", and owner/repo/branch/Covers/x.png - and the old
     two-segment matcher silently missed the deepest one. */
  var m = src.match(/^(.*\/)?Covers\//i);
  if (!m) return null;
  var name = src.slice(m[0].length);
  try { name = decodeURIComponent(name); } catch (e) {}
  name = name.split("/").pop();
  if (!name) return null;
  /* The extension stays in the name. Covers/Floating.jpg and
     Covers/Floating.png are two different pictures with the same name, and
     a thumbnail named after the file without its extension let one of them
     write over the other - the wall showed the wrong art. */
  if (!/\.(png|jpe?g|webp)$/i.test(name)) return null;
  return "Covers/thumbs/" + box + "/" + encodeURIComponent(name) + ".webp";
}
window._coverThumb = _coverThumb;
async function prefetchBlob(e,t){if(!_prefetchAllowed())return;const a=trackList[e];if(!a)return;const key=a.url||a.mp3;if(!key)return;var cache=null,n=null,cached=false;try{if(typeof caches!=="undefined"){cache=await caches.open("thw-audio-v1");n=await cache.match(key);cached=!!n}}catch(_){}try{if(!n)n=await fetch(key,{signal:t,cache:"force-cache"});if(_prefetchingIndexes.delete(e),!n.ok)throw new Error("HTTP "+n.status);var declared=Number(n.headers.get("content-length"));if(declared>12582912){trackBlobUrls[e]=!1;return}var copy=null;try{copy=n.clone()}catch(_){}var o=await n.blob();if(o.size>12582912){trackBlobUrls[e]=!1;return}if(!cached&&copy&&cache)try{cache.put(key,copy).catch(function(){})}catch(_){}trackBlobUrls[e]=URL.createObjectURL(o);if(pendingScrub&&e===currentTrackIndex){const{targetTime:t,wasPlaying:a}=pendingScrub;pendingScrub=null;scrubTrackIndex=currentTrackIndex;audio.src=trackBlobUrls[e];const n=()=>{scrubTrackIndex===currentTrackIndex&&(audio.currentTime=Math.min(t,audio.duration||t),a&&audio.play().catch(function(e){"AbortError"!==e.name&&console.warn("seek auto-play failed:",e.name,e.message)}))};audio.addEventListener("loadedmetadata",n,{once:!0})}else if(e===currentTrackIndex&&audio.src){var at=audio.currentTime,wasPlaying=!audio.paused;var swap=function(){if(currentTrackIndex!==e)return;var target=at;try{if(isFinite(audio.duration)&&audio.duration>0&&target>audio.duration)target=Math.max(0,audio.duration-.25)}catch(_){}try{audio.currentTime=target}catch(_){};if(wasPlaying)audio.play().catch(function(){})};audio.addEventListener("loadedmetadata",swap,{once:!0});audio.src=trackBlobUrls[e]}}catch(t){"AbortError"!==t.name&&(console.warn("Blob prefetch failed:",t),trackBlobUrls[e]=!1),_prefetchingIndexes.delete(e)}}
function cleanupBlobUrls(){for(var e=0;e<trackBlobUrls.length;e++)if(trackBlobUrls[e]&&"string"==typeof trackBlobUrls[e]){var t=Math.abs(e-currentTrackIndex);(e>currentTrackIndex&&t>3||e<=currentTrackIndex&&t>1)&&(URL.revokeObjectURL(trackBlobUrls[e]),trackBlobUrls[e]=null)}}function _prefetchAllowed(){try{if("undefined"!=typeof document&&document.hidden)return!1;var e=navigator.connection||navigator.mozConnection||navigator.webkitConnection;if(e){if(e.saveData)return!1;var t=e.effectiveType;if("slow-2g"===t||"2g"===t)return!1}if(navigator.deviceMemory&&navigator.deviceMemory<=2)return!1}catch(t){}return!0}function prefetchAdjacentTracks(){if("file:"===location.protocol||!_prefetchAllowed())return;if(!blobPrefetchController||blobPrefetchController.signal.aborted)blobPrefetchController=new AbortController;var sig=blobPrefetchController.signal;for(var t=0;t<=2;t++){var a=currentTrackIndex+t;if(a<trackList.length&&!trackBlobUrls[a]&&!1!==trackBlobUrls[a]&&!_prefetchingIndexes.has(a)){_prefetchingIndexes.add(a);prefetchBlob(a,sig).catch(function(){})}}}
function _msAction(n,f,o){try{navigator.mediaSession.setActionHandler(n,f,o)}catch(_){}}function _msSeekBy(d){try{var e=audio.duration;if(!isFinite(e)||e<=0)return;audio.currentTime=Math.min(Math.max(0,audio.currentTime+d),e)}catch(_){}}function syncPositionState(){try{var e=navigator.mediaSession;if(!e||!e.setPositionState)return;var t=audio.duration;if(!isFinite(t)||t<=0)return;e.setPositionState({duration:t,position:Math.min(audio.currentTime||0,t),playbackRate:audio.playbackRate||1})}catch(_){}}function setupMediaSession(){navigator.mediaSession&&(_msAction("play",function(){playAudio()}),_msAction("pause",function(){shadowPause()}),_msAction("stop",function(){shadowPause()}),_msAction("previoustrack",function(){if(typeof handlePrevTrack==="function")handlePrevTrack()}),_msAction("nexttrack",function(){nextTrack()}),_msAction("seekto",function(e){null!=e.seekTime&&_msSeekBy(e.seekTime-audio.currentTime)}),audio.addEventListener("loadedmetadata",syncPositionState),audio.addEventListener("durationchange",syncPositionState),audio.addEventListener("seeked",syncPositionState),audio.addEventListener("play",syncPositionState),audio.addEventListener("pause",syncPositionState));var _msT=0;audio.addEventListener("timeupdate",function(){_msT||(_msT=setTimeout(function(){_msT=0;syncPositionState()},1000))})}function updateMediaSession(){if(navigator.mediaSession){var e=trackList[currentTrackIndex];if(!e)return;var t=e.cover&&/^https?:\/\//i.test(e.cover)?[96,128,192,256,512].map(function(n){return{src:e.cover,sizes:n+"x"+n,type:"image/png"}}):[];navigator.mediaSession.metadata=new MediaMetadata({title:e.title,artist:e.artist||"Juice WRLD",album:getTrackAlbum(e)||"TheHighWRLD",artwork:t}),syncPositionState()}}
/* Mobile browsers (especially iOS) only expose lock-screen controls when the
   session is claimed during a real user gesture, and keep its state in sync
   with the audio element rather than only with our own buttons. */
audio.addEventListener("play",function(){try{updateMediaSession();navigator.mediaSession.playbackState="playing"}catch(_){}});
audio.addEventListener("pause",function(){try{navigator.mediaSession.playbackState="paused"}catch(_){}});function playAudio(){isPlaying=!0,playIcon.className="fas fa-pause text-sm",playBtn.classList.add("playing"),audio.play().then(()=>{vinylPlayer&&vinylPlayer.classList.add("playing"),updateDeckPlayer(),renderPlaylistUI(),navigator.mediaSession&&(updateMediaSession(),navigator.mediaSession.playbackState="playing");var e=trackList[currentTrackIndex];e&&(document.title="TheHighWRLD Dashboard"),recordPlay(currentTrackIndex)}).catch(e=>{isPlaying=!1,playIcon.className="fas fa-play text-sm",playBtn.classList.remove("playing"),vinylPlayer&&vinylPlayer.classList.remove("playing"),updateDeckPlayer(),renderPlaylistUI(),"AbortError"!==e.name&&console.warn("playAudio failed:",e.name,e.message)})}function shadowPause(){audio.pause(),isPlaying=!1,playIcon.className="fas fa-play text-sm",playBtn.classList.remove("playing"),vinylPlayer&&vinylPlayer.classList.remove("playing"),updateDeckPlayer(),renderPlaylistUI(),navigator.mediaSession&&(navigator.mediaSession.playbackState="paused"),document.title="TheHighWRLD Dashboard"}function _prefetchCacheV5(){if("file:"===location.protocol||!("caches"in self)||!_prefetchAllowed())return;var u=[];try{u=trackList.map(function(e){return e.url||e.mp3}).filter(function(t){try{return new URL(t,location.href).origin===location.origin}catch(e){return!1}}).slice(0,6)}catch(t){}if(!u.length)return;var e=function(){caches.open("highwrld-dashboard-cache-v5").then(function(e){u.forEach(function(t){fetch(t,{mode:"same-origin",cache:"force-cache"}).then(function(a){a.ok&&e.put(t,a)}).catch(function(){})})}).catch(function(){})};"function"==typeof requestIdleCallback?requestIdleCallback(e,{timeout:8000}):setTimeout(e,1500)}audio.addEventListener("play",function(){_prefetchCacheV5()},{once:!0}),playBtn.addEventListener("click",()=>{isPlaying?shadowPause():currentTrackIndex<0?selectTrackFromList(0):(audio.src||loadTrack(currentTrackIndex),playAudio())});var _btnCooldown=!1;function _debounceBtn(e){_btnCooldown||(_btnCooldown=!0,e(),setTimeout(function(){_btnCooldown=!1},300))}nextBtn.addEventListener("click",()=>{_debounceBtn(nextTrack)});var shuffleBtn=document.getElementById("shuffle-btn"),deckShuffleBtn=document.getElementById("deck-shuffle-btn"),deckShuffleIcon=document.getElementById("deck-shuffle-icon");function setShuffle(e){shuffleMode=e?1:0,shuffleBtn&&(shuffleBtn.classList.toggle("shuffle-active",shuffleMode>0),shuffleBtn.setAttribute("data-shuffle",shuffleMode)),deckShuffleIcon&&(shuffleMode>0?(deckShuffleIcon.classList.add("text-cyan-400"),deckShuffleIcon.classList.remove("text-white/40")):(deckShuffleIcon.classList.remove("text-cyan-400"),deckShuffleIcon.classList.add("text-white/40")))}shuffleBtn&&shuffleBtn.addEventListener("click",function(){setShuffle(!shuffleMode)}),deckShuffleBtn&&deckShuffleBtn.addEventListener("click",function(){setShuffle(!shuffleMode)}),setShuffle(shuffleMode);var repeatBtn=document.getElementById("repeat-btn"),deckRepeatBtn=document.getElementById("deck-repeat-btn"),deckRepeatIcon=document.getElementById("deck-repeat-icon");function setRepeat(e){repeatMode=e%3,repeatBtn&&(0===repeatMode?(repeatBtn.classList.remove("repeat-active"),repeatBtn.innerHTML='<i class="fas fa-repeat ctrl-icon"></i>'):1===repeatMode?(repeatBtn.classList.add("repeat-active"),repeatBtn.innerHTML='<i class="fas fa-repeat ctrl-icon"></i><span class="repeat-badge">All</span>'):(repeatBtn.classList.add("repeat-active"),repeatBtn.innerHTML='<i class="fas fa-repeat ctrl-icon"></i><span class="repeat-badge">1</span>')),deckRepeatIcon&&(0===repeatMode?(deckRepeatIcon.classList.add("text-white/40"),deckRepeatIcon.classList.remove("text-cyan-400")):(deckRepeatIcon.classList.remove("text-white/40"),deckRepeatIcon.classList.add("text-cyan-400")))}repeatBtn&&repeatBtn.addEventListener("click",function(){setRepeat(repeatMode+1)}),deckRepeatBtn&&deckRepeatBtn.addEventListener("click",function(){setRepeat(repeatMode+1)}),setRepeat(repeatMode);function updateFavBtn(){var b=document.getElementById("fav-btn");if(!b)return;if(currentTrackIndex<0){b.style.display="none",b.classList.remove("fav-active");return}b.style.display="inline-flex";if(isFavorite(currentTrackIndex)){b.classList.add("fav-active")}else{b.classList.remove("fav-active")}}var favBtn=document.getElementById("fav-btn");if(favBtn){favBtn.addEventListener("click",function(){if(currentTrackIndex>=0){toggleFavorite(currentTrackIndex);updateFavBtn()}})}var deckPlayer=document.getElementById("deck-player"),deckCover=document.getElementById("deck-cover"),deckTitle=document.getElementById("deck-title"),deckArtist=document.getElementById("deck-artist"),deckPlay=document.getElementById("deck-play"),deckProgress=document.getElementById("deck-progress"),deckProgressBar=deckProgress?deckProgress.querySelector(".deck-progress-bar"):null,deckQueueBadge=document.getElementById("deck-queue-badge"),_lastDeckCover="";function updateDeckPlayer(){if(!(currentTrackIndex<0)&&deckPlayer){var e=trackList[currentTrackIndex];e&&(deckCover&&e.cover!==_lastDeckCover?(_lastDeckCover=e.cover,deckCover.classList.add("fade-out"),clearTimeout(deckCover._xfade),deckCover._xfade=setTimeout(function(){deckCover&&(setCoverSrc(deckCover,e.cover,"64"),deckCover.classList.remove("fade-out"),deckCover.classList.toggle("playing",isPlaying),deckCover.classList.toggle("paused",!isPlaying))},300)):deckCover&&(deckCover.classList.toggle("playing",isPlaying),deckCover.classList.toggle("paused",!isPlaying)),deckTitle.textContent=e.title,deckArtist&&(deckArtist.textContent=e.artist||""),deckPlay.innerHTML='<i class="fas fa-'+(isPlaying?"pause":"play")+'"></i>',deckGlow(),updateDeckQueueBadge())}}function updateDeckProgress(){if(deckProgress&&audio.duration){var e=Math.round(Math.min(1,audio.currentTime/audio.duration)*1000)/10;if(e===updateDeckProgress.last)return;updateDeckProgress.last=e;deckProgressBar&&(deckProgressBar.style.transform="scaleX("+(e/100)+")")}}function scrubDeckProgress(e){if(audio.duration&&!(currentTrackIndex<0)&&deckProgress){var t=deckProgress.getBoundingClientRect(),a=Math.max(0,Math.min(1,(e.clientX-t.left)/t.width));audio.currentTime=a*audio.duration}}function deckGlow(){deckPlayer&&(deckPlayer.classList.remove("glow"),requestAnimationFrame(function(){deckPlayer.classList.add("glow")}),clearTimeout(deckPlayer._glowTimer),deckPlayer._glowTimer=setTimeout(function(){deckPlayer&&deckPlayer.classList.remove("glow")},700))}function updateDeckQueueBadge(){if(deckQueueBadge){var e=trackQueue.length;e>0?(deckQueueBadge.textContent=e,deckQueueBadge.classList.remove("hidden","pop"),requestAnimationFrame(function(){deckQueueBadge.classList.add("pop")})):deckQueueBadge.classList.add("hidden")}}deckProgress&&deckProgress.addEventListener("click",function(e){e.stopPropagation(),scrubDeckProgress(e)}),deckPlay&&deckPlay.addEventListener("click",function(e){e.stopPropagation(),isPlaying?shadowPause():playAudio()});var deckPrev=document.getElementById("deck-prev");deckPrev&&deckPrev.addEventListener("click",function(e){e.stopPropagation(),prevBtn&&prevBtn.click()});var deckNext=document.getElementById("deck-next");function showDeckPlayer(){deckPlayer&&(updateDeckPlayer(),deckPlayer.classList.remove("hidden"),window.innerWidth>480&&!deckPlayer.style.left&&(deckPlayer.style.left="",deckPlayer.style.right="52px",deckPlayer.style.top="6px",deckPlayer.style.bottom="auto"))}function hideDeckPlayer(){if(deckPlayer){deckPlayer.classList.add("hidden");var e=document.getElementById("deck-shortcuts");e&&e.classList.add("hidden")}}function toggleGridView(){gridView=!gridView;var e=document.getElementById("scrollable-playlist");if(e){gridView?e.classList.add("playlist-grid-view"):e.classList.remove("playlist-grid-view");var t=document.getElementById("view-toggle-btn");t&&(t.classList.toggle("active",gridView),t.innerHTML=gridView?'<i class="fas fa-list"></i>':'<i class="fas fa-th"></i>',t.title=gridView?"Switch to List View":"Switch to Grid View")}}deckNext&&deckNext.addEventListener("click",function(e){e.stopPropagation(),nextTrack()}),function(){if(deckPlayer){var e=0,t=0,a=null;deckPlayer.addEventListener("touchstart",function(n){if(!n.target.closest(".deck-controls")&&!n.target.closest("#deck-progress")&&!n.target.closest(".deck-actions")&&!n.target.closest(".deck-fav-btn")&&!n.target.closest("#deck-songpage-btn")){var o=n.touches[0];e=o.clientX,t=o.clientY,a=Date.now()}},{passive:!0}),deckPlayer.addEventListener("touchend",function(n){if(a)if(Date.now()-a>400)a=null;else{var o=n.changedTouches[0].clientX-e,r=n.changedTouches[0].clientY-t;if(Math.abs(o)<30||Math.abs(r)>1.5*Math.abs(o))return n.target.closest(".deck-controls")||n.target.closest("#deck-progress")||(window.innerWidth<=767&&"function"==typeof window.openMobilePlayer?window.openMobilePlayer():(window.openDesktopPlayer?window.openDesktopPlayer():switchAppPage("player"))),void(a=null);o>0&&deckPrev?deckPrev.click():o<0&&deckNext&&deckNext.click(),a=null}},{passive:!0})}}(),deckPlayer&&deckPlayer.addEventListener("click",function(e){e.target.closest(".deck-controls")||e.target.closest("#deck-progress")||e.target.closest(".deck-actions")||e.target.closest(".deck-fav-btn")||e.target.closest("#deck-songpage-btn")||(window.innerWidth<=767&&"function"==typeof window.openMobilePlayer?window.openMobilePlayer():(window.openDesktopPlayer?window.openDesktopPlayer():switchAppPage("player")))});var _coverElements=null,_currentPanel=null;function _getCovers(){return _coverElements||(_coverElements=Array.from(document.querySelectorAll("#artist-panel .artist-cover"))),_coverElements||[]}var _currentCoverIdx=-1;function showCoverArt(e){_currentPanel="artist",_coverElements=null;var t=_getCovers();_currentCoverIdx=t.indexOf(e);/* The lightbox has two entry points. Clicking a cover in the artist panel lands on an item of _getCovers(), so there is a list to walk and the arrows belong. "View cover" in the info panel shows the one track currently playing, which is usually not in that list at all - indexOf returns -1, the arrows would step into an unrelated artist's covers, and there is nothing to step between. So they are shown per-open rather than left permanently in the markup. */var _nb=document.getElementById("cover-lightbox"),_navOk=t.length>1&&_currentCoverIdx>-1;if(_nb)Array.prototype.forEach.call(_nb.querySelectorAll(".lb-nav"),function(b){b.style.display=_navOk?"":"none"});var a=e.tagName==="IMG"?e:e.querySelector("img");if(a){var n=document.getElementById("cover-lightbox"),o=document.getElementById("cover-lightbox-img"),r=document.getElementById("cover-lightbox-label");if(n&&o){var _big=a.getAttribute&&a.getAttribute("data-thw-cover")?_coverThumb(a.getAttribute("data-thw-cover"),"640"):null;o.src=_big||a.src,o.alt=a.alt||e.getAttribute("title")||"",r&&(r.textContent=e.getAttribute("title")||"");var s="flex"===n.style.display;n.style.display="flex",s||_lockScroll(),document.body.classList.add("blur-active")}}}/* indexOf is -1 when the lightbox was opened on a cover outside the artist
   panel's list, so (-1 + 1) % n is 0 and the first arrow press used to jump to an
   unrelated artist's artwork. Refuse to navigate at all in that case - which is
   also why the arrows are hidden there. */
function _navigateCover(e){var t=_getCovers();t.length&&_currentCoverIdx>-1&&showCoverArt(t[_currentCoverIdx=(_currentCoverIdx+e+t.length)%t.length])}function prevCover(){_navigateCover(-1)}function nextCover(){_navigateCover(1)}function hideCoverArt(){var e=document.getElementById("cover-lightbox");e&&"flex"===e.style.display&&(e.style.display="none",_unlockScroll(),_artistPanelOpen||document.body.classList.remove("blur-active"))}document.addEventListener("keydown",function(e){var t=document.getElementById("cover-lightbox");t&&"flex"===t.style.display&&("ArrowLeft"===e.key?(e.preventDefault(),prevCover()):"ArrowRight"===e.key?(e.preventDefault(),nextCover()):"Escape"===e.key&&hideCoverArt())});var queueBtn=document.getElementById("queue-btn");queueBtn&&queueBtn.addEventListener("click",function(){toggleQueuePanel()});var _eraDescriptions={JTK:"JuiceTheKidd",999:"999","GB&GR":"Goodbye & Good Riddance",WOD:"WRLD on Drugs",DRFL:"Death Race for Love",AF:"Afflictions",JW3:"Juice WRLD 3",POST:"Posthumous",OUT:"Outsiders",ND:"Nothing's Different",BDM:"BINGEDRINKINGMUSIC",SoundCloud:"SoundCloud releases grouping"},_eraCodes={"GB&GR":"GBGR",WOD:"WOD",DRFL:"DRFL",AF:"AF",ND:"ND",JW3:"JW3",POST:"POST",JTK:"JTK",999:"999",OUT:"OUT",BDM:"BDM",SoundCloud:"SoundCloud"},_eraLabels={JTK:"JTK",ND:"ND",999:"999",GBGR:"GB&GR",WOD:"WOD",DRFL:"DRFL",AF:"AF",OUT:"OUT",JW3:"JW3",POST:"POST",BDM:"BDM",SoundCloud:"SoundCloud"},infoBtn=document.getElementById("info-btn"),infoPanel=document.getElementById("info-panel"),infoOverlay=document.getElementById("info-overlay"),infoPanelClose=document.getElementById("info-panel-close");function refreshInfoPanel(idx){if(infoPanel&&!infoPanel.classList.contains("hidden")){var e=(typeof idx==="number"&&idx>=0&&trackList[idx])?trackList[idx]:trackList[currentTrackIndex];if(e){var t=document.getElementById("info-title");if(t&&(t.textContent=e.title),(t=document.getElementById("info-artist"))&&(t.textContent=e.artist||"Juice WRLD"),t=document.getElementById("info-altnames")){var a=getTrackAlbum(e)?getTrackAlbum(e).match(/\(([^)]+)\)/g):null,n=[],o={},r=/^(Sessions|GB&GR|WOD|DRFL|AF|ND|JW3|POST|OUT|BDM|SoundCloud|Post|v\d+|V\d+)$/i;if(a)for(var s=0;s<a.length;s++){var i=a[s].slice(1,-1);r.test(i)||o[i]||(o[i]=!0,n.push(i))}if(e.altnames)for(var l=0;l<e.altnames.length;l++){var d=e.altnames[l];o[d]||(o[d]=!0,n.push(d))}t.textContent=n.length?n.join(", "):"N/A"}if(t=document.getElementById("info-album")){var c=(getTrackAlbum(e)||"").replace(/\s*\((?:GB&GR|WOD|DRFL|AF|ND|JW3|POST|OUT|BDM|SoundCloud)\)/gi,"").trim()||"N/A";t.textContent=c}if(t=document.getElementById("info-era")){var h=getTrackAlbum(e)&&getTrackAlbum(e).match(/\((GB&GR|WOD|DRFL|ND|JW3|POST|OUT|BDM|SoundCloud)\)/),u=h?_eraCodes[h[1]]:"";u||"halloween"!==e.category||(u="POST");var g=u?_eraLabels[u]||u:"N/A";t.textContent=g;var m=document.getElementById("info-era-desc");m&&(m.textContent=_eraDescriptions[g]||"",m.classList.remove("show"),"N/A"!==g&&(t.classList.add("info-era-clickable"),t.onclick=function(e){e.stopPropagation(),m.classList.toggle("show")}))}if((t=document.getElementById("info-recorded"))&&(t.textContent=e.year||e.recorded||"N/A"),(t=document.getElementById("info-producers"))&&(t.textContent=e.producer||"N/A"),t=document.getElementById("info-version")){var y=getTrackAlbum(e)&&getTrackAlbum(e).match(/\([vV](\d+)\)/);t.textContent=y?"v"+y[1]:"N/A"}/* Provenance: only fields that exist in the catalogue. No guessed sources. */
if(t=document.getElementById("info-category"))t.textContent=e.category||"N/A";
if(t=document.getElementById("info-source-tag"))t.textContent=e.tag||"N/A";
if(t=document.getElementById("info-source-link")){if(e.url){t.href=e.url;t.textContent="Open the original file";t.removeAttribute("aria-disabled")}else{t.href="#";t.textContent="N/A";t.setAttribute("aria-disabled","true")}}
if(t=document.getElementById("info-cover-credit")){var p=e.cover?e.cover.replace("https://raw.githubusercontent.com/Lightsky1356/TheHighWRLD/main/","").replace(/^Covers\//,""):null,f="N/A";if(p){try{p=decodeURIComponent(p)}catch(_){}for(var v=0;v<artistData.length;v++)for(var b=0;b<artistData[v].tracks.length;b++)if(artistData[v].tracks[b][1]===p){f=artistData[v].name,v=artistData.length;break}}t.textContent="Cover made by "+f;/* The credit is a way through to the Covers page, filtered to the artist who made this picture. */t.disabled=!("N/A"!==f);t.classList.toggle("is-link","N/A"!==f);t.onclick=function(){if("N/A"===f)return;window.__cwArtistWanted=f;try{sessionStorage.setItem("thwCreditsArtist",f)}catch(_){}if(typeof window.switchAppPage==="function")window.switchAppPage("credits")}}(t=document.getElementById("info-panel-img"))&&setCoverSrc(t,e.cover||"Juice-WRLD.png","320");if(infoPanel){var _gc=getGradientAccentColor(e.cover||"Juice-WRLD.png"),_gc2=_thwPanelTint(_gc);infoPanel.style.background="linear-gradient(145deg,"+_gc2+",rgba(18,14,28,.62) 62%,"+_gc2+")"}for(var w=document.querySelectorAll(".info-panel-tracknum"),k=0;k<w.length;k++)w[k].textContent=currentTrackIndex+1;var I=document.querySelector(".info-panel-total");I&&(I.textContent=trackList.length)}}}/* The tags a downloaded track carries.
 *
 * A file that opens in a music player showing nothing but a filename is a
 * poor thing to hand someone, so every frame the writer understands is
 * filled: the title, who made it, which album it belongs to, who
 * produced it, when it was recorded, how long it is, the copyright, the
 * credit for the cover art, and the picture itself.
 *
 * The writer sizes each frame by hand and gets it wrong when the text
 * in it is long - the frame then ends short of where it really ends and
 * every frame after it becomes unreadable. So each frame is set on its
 * own, a failure there cannot abandon the download, and the frames that
 * take a note are kept short. */
function _safeFrame(w, frame, value) {
  try { w.setFrame(frame, value); } catch (e) { /* one frame, not the file */ }
}

/* Who made the cover for a track, from the same credit table the Info
   panel reads. */
function _coverArtistFor(e) {
  try {
    if (!e || !e.cover || typeof artistData === "undefined") return "";
    var file = e.cover.replace("https://raw.githubusercontent.com/Lightsky1356/TheHighWRLD/main/", "").replace(/^Covers\//, "");
    try { file = decodeURIComponent(file); } catch (_) {}
    for (var i = 0; i < artistData.length; i++) {
      var list = artistData[i].tracks || [];
      for (var j = 0; j < list.length; j++) if (list[j][1] === file) return artistData[i].name;
    }
  } catch (_) {}
  return "";
}

function _tagTrack(w, e) {
  var album = "";
  try { if (typeof getTrackAlbum === "function") album = getTrackAlbum(e) || ""; } catch (_) {}
  var year = e.year || e.recorded || "";
  var producer = e.producer || "";
  var credit = _coverArtistFor(e);

  _safeFrame(w, "TIT2", e.title || "");
  _safeFrame(w, "TPE1", [e.artist || "Juice WRLD"]);
  _safeFrame(w, "TPE2", [e.artist || "Juice WRLD"]);
  _safeFrame(w, "TALB", album || e.tag || "TheHighWRLD Vault");
  _safeFrame(w, "TCON", ["Hip Hop"]);
  _safeFrame(w, "TRCK", String(currentTrackIndex + 1));
  _safeFrame(w, "TPOS", String(currentTrackIndex + 1));
  _safeFrame(w, "TMED", "Digital Media");
  _safeFrame(w, "TCOP", "TheHighWRLD");
  _safeFrame(w, "TPUB", "TheHighWRLD");
  if (producer) _safeFrame(w, "TCOM", [producer]);
  if (year && !isNaN(parseInt(year, 10))) _safeFrame(w, "TYER", parseInt(year, 10));
  if (e.duration && !isNaN(e.duration)) _safeFrame(w, "TLEN", Math.round(e.duration * 1000));

  /* Where the file came from. Short, because a long note would break the
     frames that follow it. */
  _safeFrame(w, "COMM", { language: "eng", description: "", text: "TheHighWRLD" });

  /* Who made the cover, in a frame of its own. */
  if (credit) _safeFrame(w, "TXXX", { description: "CREDIT", value: credit });

  /* Which era it is filed under. */
  if (e.tag) _safeFrame(w, "TXXX", { description: "ERA", value: e.tag });

  return w;
}
function downloadCurrentTrack(){var e=trackList[currentTrackIndex];if(e){_acSync({action:"addDownload",title:e.title||"track",size:"3.4 MB"});var t=e.url||e.mp3;if(t&&"#"!==t){var a=(e.title||"track").replace(/[\\/:*?"<>|]+/g,"-")+".mp3";if("undefined"==typeof ID3Writer)return fallbackDownload(t,a);fetch(t).then(function(e){if(!e.ok)throw new Error("fetch failed");return e.arrayBuffer()}).then(function(t){var n=new ID3Writer(t);_tagTrack(n,e);e.cover?fetch(e.cover).then(function(e){return e.arrayBuffer()}).then(function(b){try{n.setFrame("APIC",{type:3,data:new Uint8Array(b),mimeType:"image/png",description:"Cover"})}catch(err){}}).catch(function(){}).then(function(){finishDownload(n,a)}):finishDownload(n,a)}).catch(function(){fallbackDownload(t,a)})}}}function finishDownload(e,t){try{e.addTag(),e.getBlob().then(function(e){saveBlob(e,t)}).catch(function(){var e=trackList[currentTrackIndex];fallbackDownload(e?e.url||e.mp3:null,t)})}catch(e){var a=trackList[currentTrackIndex];fallbackDownload(a?a.url||a.mp3:null,t)}}function saveBlob(e,t){var a=URL.createObjectURL(e),n=document.createElement("a");n.href=a,n.download=t,n.style.display="none",document.body.appendChild(n),n.click(),setTimeout(function(){document.body.removeChild(n),URL.revokeObjectURL(a)},1e3)}function fallbackDownload(e,t){if(e&&"#"!==e){var a=document.createElement("a");a.href=e,a.download=t,a.style.display="none",document.body.appendChild(a),a.click(),setTimeout(function(){document.body.removeChild(a)},1e3)}}/* Explicit offline saving: the listener chooses which tracks to keep. The
   service worker only serves these from cache; everything else stays online. */
window.thwSaveOffline=function(){var t=trackList[currentTrackIndex];if(!t||!t.url)return Promise.resolve(false);return caches.open("thw-offline-audio").then(function(c){return c.match(t.url).then(function(hit){if(hit)return true;return fetch(t.url,{mode:"cors"}).then(function(r){if(!r.ok)throw new Error("http_"+r.status);return c.put(t.url,r.clone())}).then(function(){return true})})})};var _offBtn=document.getElementById("info-offline-btn");_offBtn&&_offBtn.addEventListener("click",function(){window.thwSaveOffline().then(function(done){if(window.showToast)window.showToast(done?"Saved for offline":"Could not save for offline",done?"success":"error",2400)}).catch(function(){if(window.showToast)window.showToast("Could not save for offline","error",2400)})});var _dlBtn=document.getElementById("info-download");function showInfoPanel(){if(infoPanel){var e=document.getElementById("shortcuts-overlay"),_wasOpen=!infoPanel.classList.contains("hidden");e&&!e.classList.contains("hidden")&&toggleShortcuts(),infoPanel.classList.remove("hidden"),infoOverlay&&infoOverlay.classList.remove("hidden"),_wasOpen||_lockScroll(),refreshInfoPanel();var t=document.getElementById("shortcuts-toast");t&&(t.style.transition="filter 0.3s, opacity 0.3s",t.style.filter="blur(6px)",t.style.opacity="0.5")}}function hideInfoPanel(){if(infoPanel&&!infoPanel.classList.contains("hidden")){infoPanel.classList.add("hidden"),infoOverlay&&infoOverlay.classList.add("hidden"),_unlockScroll();var e=document.getElementById("shortcuts-toast");e&&(e.style.filter="",e.style.opacity="")}}_dlBtn&&_dlBtn.addEventListener("click",function(e){e.preventDefault(),downloadCurrentTrack()}),infoBtn&&infoBtn.addEventListener("click",showInfoPanel),infoPanelClose&&infoPanelClose.addEventListener("click",hideInfoPanel),playerCover&&playerCover.addEventListener("dblclick",function(){showCoverArt(playerCover)}),initSwipeCover();var controlsContainer=document.getElementById("controls-container"),_orbC1=null,searchInput=document.getElementById("playlist-search"),searchClear=document.getElementById("playlist-search-clear");searchInput&&searchClear&&(searchInput.addEventListener("input",function(){searchClear.classList.toggle("hidden",""===this.value)}),searchClear.addEventListener("click",function(){searchInput.value="",searchClear.classList.add("hidden"),_searchTimer&&clearTimeout(_searchTimer),applySearchFilter(),searchInput.focus()}));var _searchTimer=null;function applySearchFilter(){if(searchInput&&playlistContainer){for(var e=searchInput.value.toLowerCase().trim(),t=0,a=playlistContainer.children.length,n=playlistContainer.className.match(/filter-(\w+)/),o=n&&"all"!==n[1]?n[1].toLowerCase():null,r="favorites"===o,s=0;s<a;s++){var i=playlistContainer.children[s];if(i.dataset&&void 0!==i.dataset.idx){var l=parseInt(i.dataset.idx),d=trackList[l];if(d){var c=!o||(r?isFavorite(l):i.dataset.category===o);if(""===e)i.style.display=c?"":"none",c&&t++;else{var h=-1!==(d.title+" "+(d.artist||"")+" "+getTrackAlbum(d)+" "+(d.producer||"")+" "+(d.recorded||"")+" "+(d.category||"")).toLowerCase().indexOf(e);i.style.display=h&&c?"":"none",h&&c&&t++}}}}var u=document.getElementById("search-empty-state");u&&(""!==e&&0===t?(u.classList.add("visible"),u.innerHTML='<i class="fas fa-search text-2xl mb-2 opacity-30"></i><p>No tracks match "<strong>'+searchInput.value.trim()+'</strong>"</p><p class="text-[9px] mt-1 opacity-40">Try searching by title, alt name, era, producer, or year</p>'):u.classList.remove("visible"));var g=document.getElementById("playlist-track-counter");g&&(g.textContent=""===e?r?t+" Favorited Track"+(1!==t?"s":""):"All "+a+" Tracks":t+" of "+a+" Track"+(1!==t?"s":""))}}searchInput&&searchInput.addEventListener("input",function(){_searchTimer&&clearTimeout(_searchTimer),_searchTimer=setTimeout(applySearchFilter,100)}),searchInput&&(searchInput.addEventListener("keydown",function(e){var t=playlistContainer.querySelectorAll(".playlist-item[style*='display:']:not([style*='display: none']), .playlist-item:not([style*='display'])");if(0!==t.length)if("ArrowDown"===e.key){e.preventDefault();for(var a=0,n=0;n<t.length;n++)if(t[n].classList.contains("keyboard-focus")){t[n].classList.remove("keyboard-focus"),a=(n+1)%t.length;break}t[a].classList.add("keyboard-focus"),t[a].scrollIntoView({block:"nearest"})}else if("ArrowUp"===e.key){e.preventDefault();var o=t.length-1;for(n=0;n<t.length;n++)if(t[n].classList.contains("keyboard-focus")){t[n].classList.remove("keyboard-focus"),o=(n-1+t.length)%t.length;break}t[o].classList.add("keyboard-focus"),t[o].scrollIntoView({block:"nearest"})}else if("Enter"===e.key){var r=playlistContainer.querySelector(".keyboard-focus");if(r){var s=parseInt(r.dataset.idx);isNaN(s)||selectTrackFromList(s)}}}),searchInput.addEventListener("blur",function(){var e=playlistContainer.querySelector(".keyboard-focus");e&&e.classList.remove("keyboard-focus")}));let prevClickTimer=null;function renderFavoritesFilter(){if(playlistContainer)for(var t=playlistContainer.querySelectorAll(".playlist-item"),e=0;e<t.length;e++){var a=parseInt(t[e].dataset.idx);t[e].style.display=isFavorite(a)?"":"none"}}function formatTime(e){if(isNaN(e))return"0:00";const t=Math.floor(e/60),a=Math.floor(e%60);return`${t}:${a<10?"0":""}${a}`}function showToast(e,t,a){
/* Every toast goes through the newer simple-toast, which is styled consistently
   with the rest of the site's notifications and carries the colour-coded left
   line (red error, green success, blue info, slate neutral).

   Delegated here rather than at each of the call sites so a new toast picks
   the style up automatically instead of quietly reverting to the old pill.

   Timings are preserved exactly: a typed toast keeps the caller's duration
   (defaulting to the old 4s), and an untyped one keeps the old deck-toast's
   fixed 2.5s. The legacy markup below stays as a fallback for the unlikely
   case of simple-toast.js not being there at all. */
if("function"==typeof window.showToastSimple){
  var _k="error"===t||"success"===t||"info"===t?t:void 0;
  return void window.showToastSimple(e,{type:_k,duration:t?("number"==typeof a?a:4e3):2500});
}
a=a||4e3;
var n=document.createElement("div");t?(n.className="player-toast"+("error"===t?" toast-error":" toast-default"),n.textContent=e,document.body.appendChild(n),requestAnimationFrame(function(){n.style.opacity="1"}),setTimeout(function(){n.style.opacity="0",setTimeout(function(){n.remove()},400)},a)):(n.className="deck-toast",n.textContent=e,document.body.appendChild(n),setTimeout(function(){n.remove()},2500))}function handlePrevTrack(){if(trackHistory.length>0)return currentTrackIndex=trackHistory.pop(),loadTrack(currentTrackIndex),playAudio(),void renderPlaylistUI();if(prevClickTimer)return clearTimeout(prevClickTimer),prevClickTimer=null,currentTrackIndex>0?currentTrackIndex--:currentTrackIndex=trackList.length-1,loadTrack(currentTrackIndex),playAudio(),void renderPlaylistUI();audio.currentTime=0,isPlaying||playAudio(),prevClickTimer=setTimeout(()=>{prevClickTimer=null},500)}prevBtn.addEventListener("click",handlePrevTrack),window.filterPlayerPlaylist=function(e){playerCurrentCategoryFilter=e;for(var t=e.toLowerCase(),a=document.querySelectorAll(".player-tab"),n=0;n<a.length;n++)a[n].classList.remove("active");var o=document.getElementById("player-tab-"+e);o&&o.classList.add("active");var r=document.getElementById("player-filter-select");r&&(r.value=e);var favMode="favorites"===t;function _applyFilterNow(){if(!playlistContainer)return;var items=playlistContainer.querySelectorAll(".playlist-item");for(var i=0;i<items.length;i++){var el=items[i],cat=el.dataset.category,idx=parseInt(el.dataset.idx);var show=favMode?isFavorite(idx):(!e||e==="all"||cat===t);el.style.display=show?"":"none"}if(!favMode&&e&&e!=="all"&&playlistContainer.scrollHeight<280){playlistContainer.style.maxHeight=playlistContainer.scrollHeight+"px"}else if(e==="all"){playlistContainer.style.maxHeight=""}updatePlaylistCounter()}playlistContainer.classList.remove("filter-anim"),playlistContainer.classList.add("filtering"),_applyFilterNow(),setTimeout(function(){playlistContainer.classList.remove("filter-all","filter-sessions","filter-leaks","filter-halloween","filter-favorites","filtering"),favMode?(playlistContainer.classList.add("filter-favorites"),renderFavoritesFilter()):playlistContainer.classList.add("filter-"+t),playlistContainer.classList.add("filter-anim"),_applyFilterNow(),"function"==typeof renderPlaylistUI&&renderPlaylistUI(),setTimeout(function(){playlistContainer.classList.remove("filter-anim")},350)},130)},audio.addEventListener("waiting",()=>{playBtn.classList.add("is-loading")}),audio.addEventListener("canplay",()=>{playBtn.classList.remove("is-loading")}),audio.addEventListener("playing",()=>{playBtn.classList.remove("is-loading")}),audio.addEventListener("error",()=>{playBtn.classList.remove("is-loading"),showToast('Could not load "'+(trackList[currentTrackIndex]?trackList[currentTrackIndex].title:"Unknown")+'" — skipping to next track',"error",4e3),setTimeout(function(){nextTrack()},800)});var _timeRAF=!1,_timeRAFActive=!1,_timeRAFLast=0;function _updateTimeDisplay(){if(audio.duration){var e=Math.round(Math.min(1,audio.currentTime/audio.duration)*1000)/1000,s=formatTime(audio.currentTime);if(e!==_updateTimeDisplay.last){_updateTimeDisplay.last=e;progressContainer.style.setProperty("--progress",String(e))}if(currentTimeText.textContent!==s)currentTimeText.textContent=s;updateDeckProgress()}}function _startTimeRAF(){_timeRAFActive||(_timeRAFActive=!0,requestAnimationFrame(function e(t){if(!_timeRAFActive)return;if(document.hidden){_timeRAFActive=!1;return}if(t-_timeRAFLast<250){requestAnimationFrame(e);return}_timeRAFLast=t;_updateTimeDisplay(),requestAnimationFrame(e)}))}function _stopTimeRAF(){_timeRAFActive=!1}document.addEventListener("visibilitychange",function(){if(!document.hidden&&audio&&!audio.paused)_startTimeRAF()});audio.addEventListener("timeupdate",function(){audio.duration&&!_timeRAF&&(_timeRAF=!0,requestAnimationFrame(function(){_timeRAF=!1,_updateTimeDisplay()}))}),audio.addEventListener("play",_startTimeRAF),audio.addEventListener("pause",_stopTimeRAF),audio.addEventListener("ended",_stopTimeRAF),audio.addEventListener("loadedmetadata",()=>{durationTimeText.textContent=formatTime(audio.duration)}),audio.addEventListener("ended",()=>{progressContainer.style.setProperty("--progress","1"),currentTimeText.textContent=formatTime(audio.duration),updateDeckProgress(),2===repeatMode?(audio.currentTime=0,playAudio()):nextTrack()});let isScrubbing=!1,scrubTrackIndex=-1,pendingScrub=null;const scrubTo=e=>{if(!audio.duration)return;const t=progressContainer.getBoundingClientRect(),a=Math.max(0,Math.min(1,(e-t.left)/t.width)),n=a*audio.duration;if(progressContainer.style.setProperty("--progress",String(a)),currentTimeText.textContent=formatTime(n),audio.src)return audio.currentTime=n,!0;const o=trackBlobUrls[currentTrackIndex];if(o){const e=!audio.paused;scrubTrackIndex=currentTrackIndex,audio.src=o;const t=()=>{scrubTrackIndex===currentTrackIndex&&(audio.currentTime=Math.min(n,audio.duration||n),e&&audio.play().catch(function(e){console.warn("scrub auto-play failed:",e.name,e.message)}))};return audio.addEventListener("loadedmetadata",t,{once:!0}),!0}return!1===trackBlobUrls[currentTrackIndex]?(audio.currentTime=n,!0):(pendingScrub={targetTime:n,wasPlaying:!audio.paused},!1)},scrubVisual=e=>{if(!audio.duration)return;const t=progressContainer.getBoundingClientRect(),a=Math.max(0,Math.min(1,(e-t.left)/t.width));progressContainer.style.setProperty("--progress",String(a)),currentTimeText.textContent=formatTime(a*audio.duration)},onScrubMove=e=>{if(!isScrubbing)return;const t=e.touches?e.touches[0].clientX:e.clientX;scrubVisual(t)},onScrubEnd=e=>{if(!isScrubbing)return;isScrubbing=!1,progressContainer.classList.remove("scrubbing");const t=e.changedTouches?e.changedTouches[0].clientX:e.clientX;if(!scrubTo(t)&&audio.duration){const e=audio.currentTime/audio.duration;progressContainer.style.setProperty("--progress",String(e)),currentTimeText.textContent=formatTime(audio.currentTime)}document.removeEventListener("mousemove",onScrubMove),document.removeEventListener("mouseup",onScrubEnd),document.removeEventListener("touchmove",onScrubMove),document.removeEventListener("touchend",onScrubEnd)};progressContainer.addEventListener("mousedown",e=>{isScrubbing=!0,progressContainer.classList.add("scrubbing"),scrubTo(e.clientX),document.addEventListener("mousemove",onScrubMove),document.addEventListener("mouseup",onScrubEnd)}),progressContainer.addEventListener("touchstart",e=>{isScrubbing=!0,progressContainer.classList.add("scrubbing"),scrubTo(e.touches[0].clientX),document.addEventListener("touchmove",onScrubMove,{passive:!0}),document.addEventListener("touchend",onScrubEnd,{passive:!0})});var _progressRaf=null,_progressCx=0,progressTooltip=document.getElementById("progress-tooltip");progressContainer&&progressTooltip&&(progressContainer.addEventListener("mousemove",function(e){_progressCx=e.clientX,_progressRaf||(_progressRaf=requestAnimationFrame(function(){if(_progressRaf=null,audio.duration){var e=progressContainer.getBoundingClientRect(),t=_progressCx-e.left;e.width-t<10&&(t=e.width);var a=Math.max(0,Math.min(1,t/e.width));progressTooltip.textContent=formatTime(a*audio.duration),progressTooltip.style.left=t+"px",progressTooltip.classList.add("visible")}}))}),progressContainer.addEventListener("mouseleave",function(){progressTooltip.classList.remove("visible")}));var deckTooltip=document.getElementById("deck-progress-tooltip");deckProgress&&deckTooltip&&(deckProgress.addEventListener("mousemove",function(e){if(audio.duration&&!(currentTrackIndex<0)){var t=deckProgress.getBoundingClientRect(),a=Math.max(0,Math.min(1,(e.clientX-t.left)/t.width));deckTooltip.textContent=formatTime(a*audio.duration)+" / "+formatTime(audio.duration);var n=deckPlayer.getBoundingClientRect();deckTooltip.style.left=Math.max(0,Math.min(n.width,e.clientX-n.left))+"px",deckTooltip.classList.add("visible")}}),deckProgress.addEventListener("mouseleave",function(){deckTooltip.classList.remove("visible")})),function(){var e=document.getElementById("nav-pill"),t=document.getElementById("nav-bubble");if(e&&t){for(var a=e.querySelectorAll(".page-tab-btn"),n=e.querySelector(".page-tab-btn.active"),o=0;o<a.length;o++)(function(e){e.addEventListener("mouseenter",function(){r(e)}),e.addEventListener("mouseleave",function(){n?r(n):t.classList.remove("visible")}),e.addEventListener("click",function(){n=e,r(e)})})(a[o]);n&&setTimeout(function(){r(n)},100)}function r(a){if(a){var n=e.getBoundingClientRect(),o=a.getBoundingClientRect();t.style.left=o.left-n.left+"px",t.style.width=o.width+"px",t.classList.add("visible")}else t.classList.remove("visible")}}(),function(){var e=document.getElementById("queue-dropdown-clear");e&&e.addEventListener("click",function(e){e.stopPropagation(),clearQueue()})}(),function(){var e=document.getElementById("volume-slider"),t=document.getElementById("volume-slider-fill"),a=document.getElementById("volume-slider-thumb"),n=document.getElementById("volume-btn"),o=document.getElementById("volume-icon");if(e&&audio){var r=!1,s=.75,i=!1,l=localStorage.getItem("juice-volume"),d=null!==l?parseFloat(l):.75;audio.volume=d,s=d,g(d),m(d);var c=!1;e.addEventListener("mousedown",function(e){c||(p(e),document.addEventListener("mousemove",b),document.addEventListener("mouseup",w))}),e.addEventListener("touchstart",function(e){c=!0,p(e),document.addEventListener("touchmove",k,{passive:!1}),document.addEventListener("touchend",I)},{passive:!1}),n&&n.addEventListener("click",function(){r?(h(s),r=!1):(s=audio.volume,h(0),r=!0),m(audio.volume)}),window.__setVolume=h,window.__updateIcon=m}function h(e){e=Math.max(0,Math.min(1,parseFloat(e)||0)),audio.volume=e,e>0&&(r=!1),localStorage.setItem("juice-volume",e),g(e),m(e)}function u(){return e.offsetWidth>e.offsetHeight}function g(e){if(t&&a){var n=100*e+"%",o=100*(1-e)+"%";u()?(t.style.width=n,t.style.height="",a.style.left=n,a.style.top=""):(t.style.height=n,t.style.width="",a.style.top=o,a.style.left="")}}function m(e){if(o){var t="fas fa-volume-up";0===e||r?t="fas fa-volume-mute":e<.5&&(t="fas fa-volume-down"),o.className=t+" text-[9px]"}}function y(t){var a=e.getBoundingClientRect(),n=t.touches?t.touches[0]:t.changedTouches?t.changedTouches[0]:t,o=n.clientX-a.left,r=n.clientY-a.top;return u()?Math.max(0,Math.min(1,o/a.width)):Math.max(0,Math.min(1,1-r/a.height))}function p(e){e.preventDefault(),i=!0,h(y(e))}function f(e){i&&(e.preventDefault(),h(y(e)))}function v(e){i=!1}function b(e){c||f(e)}function w(e){c||(v(),document.removeEventListener("mousemove",b),document.removeEventListener("mouseup",w))}function k(e){c&&f(e)}function I(e){c=!1,v(),document.removeEventListener("touchmove",k),document.removeEventListener("touchend",I)}}(),setupMediaSession();(function(){var a=document.getElementById("ios-safari-link");if(a&&navigator.standalone===true&&/iPhone|iPad|iPod/i.test(navigator.userAgent))a.hidden=false})();var gradientCache={};function buildFallbackGradient(e){for(var t=e||"Juice-WRLD.png",a=0,n=0;n<t.length;n++)a=(a<<5)-a+t.charCodeAt(n);var o=(Math.abs(a)%60+220)%360;return"linear-gradient(135deg, hsl("+o+",70%,50%), hsl("+(o+40)%360+",60%,35%))"}/* Whether the cover gradients are on.
 *
 * The WRLD Player has a "Cover Gradients" setting, and it is a setting of
 * the player rather than of the site - so it lives in the player own
 * settings, and it is a desktop control because the player settings panel
 * is a desktop panel.
 *
 * When it is off, every cover is drawn in one flat colour taken from the
 * cover itself - so the covers keep their colour, they just stop being
 * gradients. The text is drawn in that colour rather than clipped to a
 * gradient, because clipped text with a flat colour behind it is
 * invisible. */
function coverGradientsOn(){try{return !(window.wrldPlayerSettings&&window.wrldPlayerSettings.get&&window.wrldPlayerSettings.get("coverGradients")===false)}catch(_){return true}}
/* The blank state gradient.
 *
 * The one a cover with no artwork of its own gets - the default cover's
 * own gradient. It is what the site has always shown for a cover it has
 * nothing for, so with the gradients turned off every cover looks like the
 * blank state rather than like a cover that was measured and found to be
 * that colour.
 *
 * It is read at the moment it is needed, because the table of gradients is
 * written further down this file than this function is. */
function coverGradientBlank(){try{return coverGradientMap["Covers/Juice-WRLD.png"]||"linear-gradient(135deg,hsl(280,60%,55%),hsl(320,70%,40%))"}catch(_){return "linear-gradient(135deg,hsl(280,60%,55%),hsl(320,70%,40%))"}}
/* The white gradient, for the title, the album and the controls.
 *
 * They are text, and they are drawn with the gradient clipped to them - so
 * when the gradients are off they are given a white one to be clipped to,
 * rather than the colour of whatever cover is playing. */
function coverGradientWhite(){return "linear-gradient(135deg,#ffffff,#ffffff)"}
/* The gradient itself, whatever the setting says. */
function coverGradientRaw(e){var t=(e||"Juice-WRLD.png").replace("https://raw.githubusercontent.com/Lightsky1356/TheHighWRLD/main/","");try{t=decodeURIComponent(t)}catch(_){}return gradientCache[t]?gradientCache[t]:coverGradientMap[t]?(gradientCache[t]=coverGradientMap[t],gradientCache[t]):coverGradientMap["Covers/"+t]?(gradientCache[t]=coverGradientMap["Covers/"+t],gradientCache[t]):(gradientCache[t]=buildFallbackGradient(t),gradientCache[t])}
function getCoverGradientValue(e){if(!coverGradientsOn())return coverGradientBlank();return coverGradientRaw(e)}/* The text helper. Every caller of this - the playlist rows, the queue rows -
   clips the value to type, so with the setting off they go white: the same rule
   the title, the album and the controls already follow. The blank state's purple
   belongs on a cover, and clipping it to type lights the whole playlist up
   purple instead of going quiet. getCoverGradientValue() still answers with the
   blank state, which is what the covers themselves ask for. */
function getCoverGradientStyle(e){var g=coverGradientsOn()?getCoverGradientValue(e):coverGradientWhite();
return"background-image:"+g+";-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;"
}/* ---------- cover accent colour (hsl / rgb / hex aware) ----------
   Cover gradients come in three flavours: hsl(...), rgb(...) and #hex. Only hsl
   was parsed, so every hex-gradient cover fell through to the "white" fallback,
   which the Track Info panel then used as a background -> white panel.
   Always returns a usable hsl(...) now. */
function _thwRgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2, s = 0, h = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (mx === r) h = (g - b) / d % 6;
    else if (mx === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = Math.round(60 * (h + (h < 0 ? 6 : 0)));
  }
  var sp = Math.max(0.28, Math.min(0.88, s)) * 100;
  var lp = Math.max(0.24, Math.min(0.62, l)) * 100;
  return "hsl(" + h + "," + Math.round(sp) + "%," + Math.round(lp) + "%)";
}
function _thwHexToHsl(hex) {
  var t = String(hex || "").trim().replace(/^#/, "");
  if (t.length === 3) t = t[0] + t[0] + t[1] + t[1] + t[2] + t[2];
  if (!/^[0-9a-fA-F]{6}$/.test(t)) return "";
  return _thwRgbToHsl(parseInt(t.slice(0, 2), 16), parseInt(t.slice(2, 4), 16), parseInt(t.slice(4, 6), 16));
}
function _thwNameAccent(name) {
  var t = String(name || ""), h = 0;
  for (var i = 0; i < t.length; i++) h = (h << 5) - h + t.charCodeAt(i);
  return "hsl(" + (220 + Math.abs(h) % 60) + ",45%,34%)";
}
function getGradientAccentColor(e) {
  try {
    var t = String(coverGradientRaw(e) || "");
    var m = t.match(/hsla?\(([^)]+)\)/);
    if (m) {
      var p = m[1].split(","), h = parseFloat(p[0]), sa = parseFloat(p[1]), l = parseFloat(p[2]);
      return "hsl(" + (isFinite(h) ? h : 260) + "," + Math.round(isFinite(sa) ? Math.max(28, Math.min(88, sa)) : 45) + "%," + Math.round(isFinite(l) ? Math.max(24, Math.min(62, l)) : 34) + "%)";
    }
    var r = t.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
    if (r) return _thwRgbToHsl(+r[1], +r[2], +r[3]);
    var x = t.match(/#[0-9a-fA-F]{3,8}/);
    if (x) { var hl = _thwHexToHsl(x[0]); if (hl) return hl; }
  } catch (err) {}
  return _thwNameAccent(e);
}
/* Panel tint: the accent is only a whisper of colour over the dark panel base, so
   it is forced into a dark band - that keeps the white panel text readable no
   matter how bright the cover art is. */
function _thwPanelTint(accent) {
  var h = 260, sa = 45, l = 30, m = String(accent || "").match(/hsla?\(([^)]+)\)/);
  if (m) {
    var p = m[1].split(",");
    if (isFinite(parseFloat(p[0]))) h = parseFloat(p[0]);
    if (isFinite(parseFloat(p[1]))) sa = parseFloat(p[1]);
    if (isFinite(parseFloat(p[2]))) l = parseFloat(p[2]);
  }
  return "hsla(" + h + "," + Math.round(Math.max(30, Math.min(72, sa))) + "%," + Math.round(Math.max(14, Math.min(34, l))) + "%,0.07)";
}
/* ============================================================================
   AUTO AMBIENT - "What is playing colours the page"
   ---------------------------------------------------------------------------
   When the appearance theme is Auto (data-theme="default"), the playing
   track's cover gradient re-tints the page: the drifting blobs' two accent
   hues, and the body background's ::before layer. Any other pick keeps its
   own colours; the inline vars are simply removed then.
   ========================================================================== */
function _thwNormColor(c) {
  c = String(c || "").trim();
  var m = c.match(/hsla?\(\s*(\d+)[,\s]+(\d+)%\s*,\s*(\d+)%\s*\)/);
  if (m) return "hsl(" + (+m[1]) + "," + (+m[2]) + "%," + (+m[3]) + "%)";
  var r = c.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/);
  if (r) return _thwRgbToHsl(+r[1], +r[2], +r[3]);
  if (c.charAt(0) === "#") return _thwHexToHsl(c) || "hsl(265,45%,36%)";
  return "hsl(265,45%,36%)";
}
/* Every colour stop in the cover gradient, not just the two ends. A cover
   with three or more hues contributes all of them to the page theme. */
function _thwDarken(c) {
  var m = String(c).match(/hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/);
  if (m) return "hsl(" + m[1] + "," + m[2] + "%," + Math.max(8, (+m[3] - 18)) + "%)";
  return "hsl(265,45%,24%)";
}
function _thwGradientColors(url) {
  var t = String(coverGradientRaw(url) || "");
  var cols = t.match(/hsla?\([^)]+\)|rgba?\([^)]+\)|#[0-9a-fA-F]{3,8}/g) || [];
  var out = [];
  for (var i = 0; i < cols.length; i++) {
    var c = _thwNormColor(cols[i]);
    if (out.indexOf(c) === -1) out.push(c);
  }
  if (!out.length) out = ["hsl(280,55%,46%)", "hsl(320,50%,36%)"];
  /* Every cover contributes at least two colours - a one-stop gradient gets
     a darker shade of its own hue, never an invented colour. */
  if (out.length === 1) out.push(_thwDarken(out[0]));
  /* No palette ever exceeds four colours. */
  if (out.length > 4) out = out.slice(0, 4);
  /* Auto only: how many of the cover's colours the listener wants to wear. */
  var want = 0;
  try {
    var v = window.wrldPlayerSettings && window.wrldPlayerSettings.get("coverColorCount");
    want = Math.max(0, Math.min(4, Number(v) || 0));
  } catch (e) {}
  if (want >= 2 && out.length > want) out = out.slice(0, want);
  return out;
}
function _thwGradientPair(url) {
  var c = _thwGradientColors(url);
  return [c[0], c[c.length - 1]];
}
/* SVG patterns are built from the cover's own colours, never stock colours. */
function _thwMix(a, b, t) {
  var pa = (_thwHslRgba(a, 1).match(/\d+/g) || []).slice(0, 3);
  var pb = (_thwHslRgba(b, 1).match(/\d+/g) || []).slice(0, 3);
  if (pa.length < 3 || pb.length < 3) return a;
  return "rgb(" + pa.map(function (v, i) { return Math.round(+v + (+pb[i] - +v) * t); }).join(",") + ")";
}
function _thwFlag(k, d) {
  try {
    var v = window.wrldPlayerSettings && window.wrldPlayerSettings.get(k);
    return v === undefined ? d : v !== false && v !== 0;
  } catch (e) { return d; }
}
function _thwHslRgba(hsl, alpha) {
  var raw = String(hsl || "");
  /* The Birthday palette is hex; accept it (and rgb) as well as the hsl stops
     the cover gradients use, so every palette can paint the same colours. */
  var hex = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i);
  if (hex) {
    var hx = hex[1];
    if (hx.length === 3) hx = hx[0] + hx[0] + hx[1] + hx[1] + hx[2] + hx[2];
    var num = parseInt(hx.slice(0, 6), 16);
    return "rgba(" + ((num >> 16) & 255) + "," + ((num >> 8) & 255) + "," + (num & 255) + "," + alpha + ")";
  }
  var rgbm = raw.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbm) return "rgba(" + rgbm[1] + "," + rgbm[2] + "," + rgbm[3] + "," + alpha + ")";
  var m = raw.match(/hsl\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*\)/);
  if (!m) return "rgba(128,96,200," + alpha + ")";
  var h = +m[1], s = +m[2] / 100, l = +m[3] / 100;
  var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), mm = l - c / 2, r, g, b;
  if (h < 60) { r = c; g = x; b = 0; } else if (h < 120) { r = x; g = c; b = 0; }
  else if (h < 180) { r = 0; g = c; b = x; } else if (h < 240) { r = 0; g = x; b = c; }
  else if (h < 300) { r = x; g = 0; b = c; } else { r = c; g = 0; b = x; }
  return "rgba(" + Math.round((r + mm) * 255) + "," + Math.round((g + mm) * 255) + "," + Math.round((b + mm) * 255) + "," + alpha + ")";
}
function _thwClearAmbient() {
  try {
    var H = document.documentElement;
    var props = ["--th-accent", "--th-accent2", "--th-bg", "--th-bg-size", "--th-glow", "--th-glow2",
      "--ac-purple", "--ac-pink", "--ac-cyan", "--ac-grad-brand", "--ac-grad-purple",
      "--ac-grad-pink", "--ds-accent", "--ds-accent-2", "--ds-line-strong"];
    for (var i = 0; i < props.length; i++) H.style.removeProperty(props[i]);
    H.style.removeProperty("--thw-drift-speed");
    H.style.removeProperty("--thw-palette-speed");
    ["--thw-rx1", "--thw-ry1", "--thw-rx2", "--thw-ry2", "--thw-rs1", "--thw-rs2", "--thw-rh"].forEach(function (k) { H.style.removeProperty(k); });
    H.removeAttribute("data-cover-palette");
    H.removeAttribute("data-cover-drift");
    H.removeAttribute("data-cover-palette-speed");
  } catch (e) {}
}
window.thwClearAmbient = _thwClearAmbient;
/* Auto: every colour in the playing cover becomes the theme. The palette
   choice decides how those colours are shown. Birthday runs through the same
   engine with its own purple/black/royal-blue stops, so switching palettes
   visibly changes the Birthday theme instead of being discarded. */
var BIRTHDAY_PALETTE = ["#a855f7", "#000000", "#4169e1", "#a855f7"];
window.thwPaintAmbient = function (url) {
  var theme = "default";
  try { theme = document.documentElement.getAttribute("data-theme") || "default"; } catch (e) {}
  if (theme !== "default" && theme !== "auto" && theme !== "birthday") { _thwClearAmbient(); return; }
  try {
    var birthday = theme === "birthday";
    var cols = birthday ? BIRTHDAY_PALETTE.slice() : _thwGradientColors(url);
    var n = cols.length;
    var palette = "default";
    try { palette = (window.wrldPlayerSettings && window.wrldPlayerSettings.get("coverPalette")) || "default"; } catch (e) {}
    /* Every palette uses the same colour stops - the cover's in Auto, the
       Birthday trio in Birthday. Only their arrangement and motion differ. */
    var themeCols = cols;
    var first = themeCols[0], last = themeCols[themeCols.length - 1];
    var H = document.documentElement;
    H.setAttribute("data-cover-palette", palette);
    var drift = "normal";
    try { drift = (window.wrldPlayerSettings && window.wrldPlayerSettings.get("coverDrift")) || "normal"; } catch (e) {}
    var speed = drift === "off" ? "0s" : drift === "slow" ? "20s" : drift === "fast" ? "1s" : "5s";
    H.setAttribute("data-cover-drift", drift);
    H.style.setProperty("--thw-drift-speed", speed);
    var pspeed = "normal";
    try { pspeed = (window.wrldPlayerSettings && window.wrldPlayerSettings.get("coverPaletteSpeed")) || "normal"; } catch (e) {}
    var pspeedValue = pspeed === "off" ? "0s" : pspeed === "slow" ? "16s" : pspeed === "fast" ? "1s" : "4s";
    H.setAttribute("data-cover-palette-speed", pspeed);
    H.style.setProperty("--thw-palette-speed", pspeedValue);
    /* Random drift endpoints each repaint, the way the blobs pick a heading. */
    var rnd = function (a, b) { return Math.round(a + Math.random() * (b - a)); };
    H.style.setProperty("--thw-rx1", rnd(-13, -8) + "%");
    H.style.setProperty("--thw-ry1", rnd(4, 10) + "%");
    H.style.setProperty("--thw-rx2", rnd(8, 13) + "%");
    H.style.setProperty("--thw-ry2", rnd(-10, -4) + "%");
    H.style.setProperty("--thw-rs1", (1.4 + Math.random() * .08).toFixed(2));
    H.style.setProperty("--thw-rs2", (1.45 + Math.random() * .2).toFixed(2));
    H.style.setProperty("--thw-rh", Math.round(18 + Math.random() * 44) + "deg");
    H.style.setProperty("--th-accent", first);
    H.style.setProperty("--th-accent2", last);
    H.style.setProperty("--th-glow", _thwHslRgba(first, .22));
    H.style.setProperty("--th-glow2", _thwHslRgba(last, .16));
    H.style.setProperty("--ac-purple", first);
    H.style.setProperty("--ac-pink", last);
    H.style.setProperty("--ac-cyan", last);
    H.style.setProperty("--ac-grad-brand", "linear-gradient(120deg," + themeCols.join(",") + "," + first + ")");
    H.style.setProperty("--ac-grad-purple", "linear-gradient(135deg," + themeCols.join(",") + ")");
    H.style.setProperty("--ac-grad-pink", "linear-gradient(135deg," + themeCols.slice().reverse().join(",") + ")");
    H.style.setProperty("--ds-accent", first);
    H.style.setProperty("--ds-accent-2", last);
    H.style.setProperty("--ds-line-strong", _thwHslRgba(first, .36));
    var layers = [], sizes = [];
    if (palette !== "blobs" && palette !== "wash") {
      for (var g = 0; g < n; g++) {
        var x = n === 1 ? 50 : Math.round(8 + (g * 84) / (n - 1));
        /* Wave flows high, low, high, low across the page. Liquid pools sit
           closer together and wider, so neighbouring shades melt together. */
        var y = palette === "wave" ? (g % 2 ? 78 : -18) : (g % 2 ? 70 : -20);
        var rx = palette === "liquid" ? 1800 : 1500, ry = palette === "liquid" ? 1200 : 1000;
        layers.push("radial-gradient(" + rx + "px " + ry + "px at " + x + "% " + y + "%," + _thwHslRgba(themeCols[g], .42) + ",transparent 62%)");
        sizes.push("auto");
      }
    }
    if (palette !== "blobs" && palette !== "glow") {
      var stops = [];
      for (var w = 0; w < n; w++) stops.push(_thwHslRgba(themeCols[w], .24));
      if (palette === "wave") stops.push(_thwHslRgba(themeCols[0], .24));
      if (palette === "sunrise") {
        stops.length = 0;
        var rev = themeCols.slice().reverse();
        for (var s = 0; s < rev.length; s++) stops.push(_thwHslRgba(rev[s], .28));
        layers.push("linear-gradient(0deg," + stops.join(",") + ")");
      } else {
        layers.push("linear-gradient(135deg," + stops.join(",") + ")");
      }
      sizes.push("auto");
    }
    if (palette === "ripple") {
      for (var r = 0; r < n; r++) {
        var sz = 380 + r * 260;
        layers.push("radial-gradient(circle at 50% 45%," + _thwHslRgba(themeCols[r], .26) + " 0 " + sz + "px,transparent " + (sz + 180) + "px)");
        sizes.push("auto");
      }
    }
    if (palette === "prism") {
      for (var p = 0; p < n; p++) {
        var pos = Math.round((p * 100) / n);
        layers.push("linear-gradient(" + (110 + p * 18) + "deg,transparent " + pos + "%," + _thwHslRgba(themeCols[p], .20) + " " + (pos + 18) + "%,transparent " + (pos + 36) + "%)");
        sizes.push("auto");
      }
    }
    layers.push(birthday ? "linear-gradient(180deg,#050308 0%,#000000 100%)"
      : "linear-gradient(180deg,#07080f 0%,#0a0b13 100%)");
    sizes.push("auto");
    H.style.setProperty("--th-bg", layers.join(","));
    H.style.setProperty("--th-bg-size", sizes.join(","));
  } catch (e) {}
};
window.thwPaintAmbientSync = function (v) {
  try {
    /* Birthday has its own palette source, but it still wants a palette
       painted even with nothing playing - otherwise picking one does nothing. */
    if (v === "birthday") { window.thwPaintAmbient(); return; }
    var pick = v === "auto" ? "default" : v;
    if (pick === "default") {
      /* Only a playing track supplies a cover palette. With nothing playing,
         Default means the site's own theme, so clear every inline override. */
      var list = (typeof trackList !== "undefined" && trackList) ? trackList : window.trackList;
      var cur = (typeof currentTrackIndex === "number" && currentTrackIndex >= 0 &&
        list && list[currentTrackIndex]) ? list[currentTrackIndex] : null;
      if (cur && cur.cover) { window.thwPaintAmbient((window.wrldCoverFor ? window.wrldCoverFor(cur) : cur.cover)); }
      else { _thwClearAmbient(); }
    } else {
      _thwClearAmbient();
    }
  } catch (e) {}
};
/* account.js boots before this file; the theme reflect needs our helpers,
   so run it once more now they exist - no-op if the theme is not Auto. */
try { if (window.thwAppearanceThemeApplied) window.thwAppearanceThemeApplied(document.documentElement.getAttribute("data-theme") || "default"); } catch (e) {}/* ============================================================================
   COVER GRADIENTS
   One background gradient per cover, keyed by filename. Every entry is
   registered under both the bare name and the Covers/ path, because
   getCoverGradientValue() tries the bare key first and the prefixed one second.

   WHY THESE WERE DERIVED RATHER THAN CHOSEN
   getCoverGradientValue() falls back to a HASH OF THE FILENAME when it finds no
   entry, so a missing gradient is not blank - it is confidently wrong.
   "Smile (Sessions)" came out pink because S is early in the alphabet.

   Each cover was decoded, drawn to a canvas and sampled. Hues are bucketed into
   10-degree bins weighted by saturation, so a vivid subject beats a large grey
   background, and near-grey pixels are ignored because they carry no hue signal.
   The second stop is the next heaviest bin at least 25 degrees away.

   THESE DOUBLY AS TEXT. applyMainGradient() paints #track-title and #track-tag
   with the gradient as a text fill, so a stop that reads as a fine dark
   background leaves the title unreadable on a near-black panel. Smith & Wesson is
   the one entry that does not use the mean lightness of its bins: it takes the
   75th percentile instead, which is the lit highlight rather than the average
   tone, lifting the first stop from 30% to 35% against a map median of 36%. Same
   two hues, still 30 degrees apart, still read off the artwork.

   This table used to be three of them: this literal, an Object.assign block at the
   bottom of this file, and cover-gradients.js. Precedence was load order, so 13
   keys took their value from whichever file happened to load last rather than
   from intent. They are one table now. gradientCache is still cleared at the
   bottom of this file, because a lookup that had already missed would otherwise
   keep serving the cached filename hash and never read these values at all.
   ========================================================================== */
var coverGradientMap={"assets/settings-era/JUTE.webp":"linear-gradient(135deg,#f0eef1,#b2b4b6,#93908f,#514f52)","assets/settings-era/AFF.webp":"linear-gradient(135deg,#020202,#2b2b2b,#909090,#64190a)","assets/settings-era/HIH.webp":"linear-gradient(135deg,#040303,#2f2f2f,#6f252f,#cf4d58)","assets/settings-era/JW999.webp":"linear-gradient(135deg,#050303,#ef6654,#8a2d3b,#532529)","AlbumArt/999.jpg":"linear-gradient(135deg,#040102,#d34a46,#8b2e3a,#362829)","assets/settings-era/BDM.webp":"linear-gradient(135deg,#131313,#b1b1b1,#909090,#505050)","assets/settings-era/ND.webp":"linear-gradient(135deg,#4f2d2f,#8c544c,#1a1a1a,#ca968d)","assets/settings-era/GBGR.webp":"linear-gradient(135deg,#f3f2f1,#515055,#afaeb2,#f6e16e)","AlbumArt/goodbye.jpg":"linear-gradient(135deg,#f3f3f2,#515056,#8f8b91,#f1db6b)","assets/settings-era/WOD.webp":"linear-gradient(135deg,#faf4f2,#d5cecd,#af918f,#726d74)","assets/settings-era/DRFL.webp":"linear-gradient(135deg,#120c0a,#534c4b,#4e2b17,#946d53)","AlbumArt/death.jpg":"linear-gradient(135deg,#110c0a,#534c4b,#4f2a19,#8b4e33)","assets/settings-era/OUT.webp":"linear-gradient(135deg,#4b4748,#736e6b,#92908e,#ced2cc)","assets/settings-era/POST.webp":"linear-gradient(135deg,#c5cbce,#0f1925,#6a788a,#8d9aa7)","AlbumArt/party.jpg":"linear-gradient(135deg,#b1ab95,#322f2c,#8c5533,#564f4d)","AlbumArt/legends.jpg":"linear-gradient(135deg,#8e4f72,#4b2a32,#ef5b76,#f98ea7)","AlbumArt/demons.jpg":"linear-gradient(135deg,#080d10,#eff0ed,#b0b0ae,#283135)","assets/settings-era/JUTE.webp":"linear-gradient(135deg,#f0eef1,#b2b4b6,#93908f,#514f52)","assets/settings-era/AFF.webp":"linear-gradient(135deg,#020202,#2b2b2b,#909090,#64190a)","assets/settings-era/HIH.webp":"linear-gradient(135deg,#040303,#2f2f2f,#6f252f,#cf4d58)","assets/settings-era/JW999.webp":"linear-gradient(135deg,#050303,#ef6654,#8a2d3b,#532529)","AlbumArt/999.jpg":"linear-gradient(135deg,#040102,#d34a46,#8b2e3a,#362829)","assets/settings-era/BDM.webp":"linear-gradient(135deg,#131313,#b1b1b1,#909090,#505050)","assets/settings-era/ND.webp":"linear-gradient(135deg,#4f2d2f,#8c544c,#1a1a1a,#ca968d)","assets/settings-era/GBGR.webp":"linear-gradient(135deg,#f3f2f1,#515055,#afaeb2,#f6e16e)","AlbumArt/goodbye.jpg":"linear-gradient(135deg,#f3f3f2,#515056,#8f8b91,#f1db6b)","assets/settings-era/WOD.webp":"linear-gradient(135deg,#faf4f2,#d5cecd,#af918f,#726d74)","assets/settings-era/DRFL.webp":"linear-gradient(135deg,#120c0a,#534c4b,#4e2b17,#946d53)","AlbumArt/death.jpg":"linear-gradient(135deg,#110c0a,#534c4b,#4f2a19,#8b4e33)","assets/settings-era/OUT.webp":"linear-gradient(135deg,#4b4748,#736e6b,#92908e,#ced2cc)","assets/settings-era/POST.webp":"linear-gradient(135deg,#c5cbce,#0f1925,#6a788a,#8d9aa7)","AlbumArt/party.jpg":"linear-gradient(135deg,#b1ab95,#322f2c,#8c5533,#564f4d)","AlbumArt/legends.jpg":"linear-gradient(135deg,#8e4f72,#4b2a32,#ef5b76,#f98ea7)","AlbumArt/demons.jpg":"linear-gradient(135deg,#080d10,#eff0ed,#b0b0ae,#283135)","Covers/Cheat Code.png":"linear-gradient(135deg,hsl(352,83%,59%),rgb(213,53,75),rgb(189,43,63),hsl(352,67%,39%))","Covers/Play Fair.png":"linear-gradient(135deg,hsl(1,48%,70%),rgb(197,160,169),rgb(179,177,195),hsl(207,47%,75%))","Covers/Percs.png":"linear-gradient(135deg,hsl(250,77%,25%),rgb(57,33,87),rgb(81,51,62),hsl(27,48%,28%))","Covers/Benjamin.png":"linear-gradient(135deg,hsl(218,66%,61%),rgb(126,133,174),rgb(161,128,129),hsl(21,49%,55%))","Covers/Beretta.png":"linear-gradient(135deg,hsl(278,74%,67%),rgb(171,89,219),rgb(155,69,205),hsl(278,59%,47%))","Covers/Don't Care.png":"linear-gradient(135deg,hsl(22,38%,51%),rgb(153,102,73),rgb(128,88,64),hsl(22,31%,31%))","Covers/Right, Left.png":"linear-gradient(135deg,hsl(22,38%,55%),rgb(161,113,85),rgb(139,98,74),hsl(22,31%,35%))","Covers/A-Ok.png":"linear-gradient(135deg,hsl(195,74%,58%),rgb(59,167,202),rgb(50,146,178),hsl(195,59%,38%))","Covers/Alkaline.png":"linear-gradient(135deg,hsl(0,21%,45%),rgb(118,77,77),rgb(97,64,64),hsl(0,21%,25%))","Covers/All In.png":"linear-gradient(135deg,hsl(24,77%,61%),rgb(211,124,66),rgb(190,108,53),hsl(24,62%,41%))","Covers/alkaline.png":"linear-gradient(135deg,hsl(15,40%,45%),rgb(155,107,66),rgb(149,121,64),hsl(55,40%,40%))","Covers/All On My Own.png":"linear-gradient(135deg,hsl(355,46%,25%),rgb(82,58,42),rgb(71,82,45),hsl(108,37%,30%))","Covers/All Talk.png":"linear-gradient(135deg,hsl(5,47%,60%),rgb(181,98,91),rgb(161,84,77),hsl(5,38%,40%))","Covers/All The Same.png":"linear-gradient(135deg,hsl(320,72%,75%),rgb(237,150,173),rgb(236,155,139),hsl(25,77%,67%))","Covers/Amazing.png":"linear-gradient(135deg,hsl(192,58%,51%),rgb(53,149,173),rgb(48,125,144),hsl(192,46%,31%))","Covers/Animal.png":"linear-gradient(135deg,hsl(6,49%,47%),rgb(160,105,114),rgb(142,137,166),hsl(212,56%,67%))","Covers/Another Way.png":"linear-gradient(135deg,hsl(213,55%,67%),rgb(105,149,202),rgb(86,132,188),hsl(213,44%,47%))","Covers/Any Other Way.png":"linear-gradient(135deg,hsl(12,43%,44%),rgb(135,72,57),rgb(110,62,49),hsl(12,34%,25%))","Covers/Astray.png":"linear-gradient(135deg,hsl(16,56%,49%),rgb(165,80,50),rgb(136,69,46),hsl(16,45%,29%))","Covers/Back In Chicago.png":"linear-gradient(135deg,hsl(216,47%,71%),rgb(171,181,198),rgb(196,189,180),hsl(35,45%,75%))","Covers/Back On It.png":"linear-gradient(135deg,hsl(12,53%,49%),rgb(180,132,104),rgb(170,178,147),hsl(149,51%,75%))","Covers/Be Here.png":"linear-gradient(135deg,hsl(69,60%,75%),rgb(222,224,152),rgb(227,217,152),hsl(45,63%,75%))","Covers/Better Off Alone.png":"linear-gradient(135deg,hsl(29,46%,41%),rgb(131,89,51),rgb(109,76,45),hsl(29,37%,25%))","Covers/Big Swag.png":"linear-gradient(135deg,hsl(11,42%,35%),rgb(104,74,82),rgb(81,82,112),hsl(217,42%,39%))","Covers/Bigger.png":"linear-gradient(135deg,hsl(210,53%,75%),rgb(135,174,212),rgb(113,157,200),hsl(210,42%,55%))","Covers/Billy Idol.png":"linear-gradient(135deg,hsl(344,60%,53%),rgb(179,57,89),rgb(152,50,77),hsl(344,48%,33%))","Covers/Blind Fold.png":"linear-gradient(135deg,hsl(20,73%,66%),rgb(216,129,86),rgb(201,112,67),hsl(20,58%,46%))","Covers/Blood. Sweat, Tears.png":"linear-gradient(135deg,hsl(5,61%,39%),rgb(138,45,37),rgb(116,42,35),hsl(5,49%,25%))","Covers/Bloody Blade.png":"linear-gradient(135deg,hsl(5,73%,37%),rgb(142,36,26),rgb(121,34,26),hsl(5,58%,25%))","Covers/Blow Ya' Brains.png":"linear-gradient(135deg,hsl(342,78%,53%),rgb(198,38,86),rgb(167,35,75),hsl(342,63%,33%))","Covers/Body Bag.png":"linear-gradient(135deg,hsl(13,72%,56%),rgb(184,116,115),rgb(146,135,167),hsl(215,61%,64%))","Covers/Boondocks.png":"linear-gradient(135deg,hsl(240,83%,56%),rgb(44,44,207),rgb(37,37,180),hsl(240,66%,36%))","Covers/Bottle.png":"linear-gradient(135deg,hsl(350,55%,42%),rgb(119,51,85),rgb(74,54,102),hsl(221,61%,29%))","Covers/Break.png":"linear-gradient(135deg,hsl(19,73%,44%),rgb(175,120,103),rgb(156,158,173),hsl(208,83%,75%))","Covers/Bullet For My Valentine.png":"linear-gradient(135deg,hsl(286,82%,65%),rgb(188,75,222),rgb(172,57,206),hsl(286,66%,45%))","Covers/Busch.png":"linear-gradient(135deg,hsl(27,40%,38%),rgb(118,82,53),rgb(101,72,48),hsl(27,32%,25%))","Covers/Cake.png":"linear-gradient(135deg,hsl(206,67%,68%),rgb(151,176,193),rgb(182,172,158),hsl(29,51%,66%))","Covers/Chimp.png":"linear-gradient(135deg,hsl(359,63%,35%),rgb(128,33,34),rgb(112,32,34),hsl(359,50%,25%))","Covers/Choppa.png":"linear-gradient(135deg,hsl(8,51%,42%),rgb(138,60,47),rgb(114,52,43),hsl(8,41%,25%))","Covers/Christian.png":"linear-gradient(135deg,hsl(16,58%,50%),rgb(171,82,50),rgb(141,71,45),hsl(16,46%,30%))","Covers/Chrome.png":"linear-gradient(135deg,hsl(20,44%,41%),rgb(129,78,53),rgb(107,67,47),hsl(20,35%,25%))","Covers/Codeine Cowboys.png":"linear-gradient(135deg,hsl(28,40%,48%),rgb(145,102,65),rgb(119,86,57),hsl(28,32%,28%))","Covers/Cold Summer.png":"linear-gradient(135deg,hsl(31,52%,44%),rgb(143,97,49),rgb(117,81,43),hsl(31,41%,25%))","Covers/Cookie Crisp.png":"linear-gradient(135deg,hsl(256,61%,47%),rgb(137,57,176),rgb(187,66,159),hsl(335,81%,61%))","Covers/Coraline.png":"linear-gradient(135deg,hsl(0,16%,70%),rgb(172,143,143),rgb(154,121,121),hsl(0,16%,46%))","Covers/Cosby.png":"linear-gradient(135deg,hsl(45,69%,68%),rgb(216,186,96),rgb(203,171,75),hsl(45,55%,48%))","Covers/Cursed.png":"linear-gradient(135deg,hsl(20,52%,44%),rgb(144,80,48),rgb(117,68,43),hsl(20,42%,25%))","Covers/Dark Place.png":"linear-gradient(135deg,hsl(12,43%,30%),rgb(101,55,43),rgb(93,53,43),hsl(12,34%,25%))","Covers/DarkSide.png":"linear-gradient(135deg,hsl(6,79%,75%),rgb(233,130,119),rgb(225,109,97),hsl(6,64%,57%))","Covers/Demk Wreck.png":"linear-gradient(135deg,hsl(212,73%,75%),rgb(141,152,177),rgb(138,117,119),hsl(18,38%,38%))","Covers/Deprived.png":"linear-gradient(135deg,hsl(17,39%,33%),rgb(90,67,65),rgb(63,64,78),hsl(213,42%,25%))","Covers/Diors.png":"linear-gradient(135deg,hsl(18,52%,36%),rgb(123,66,42),rgb(107,60,40),hsl(18,41%,25%))","Covers/Do The Most.png":"linear-gradient(135deg,hsl(345,65%,50%),rgb(178,42,76),rgb(147,40,67),hsl(345,52%,30%))","Covers/DoIce.png":"linear-gradient(135deg,hsl(319,86%,73%),rgb(236,102,193),rgb(227,77,179),hsl(319,69%,53%))","Covers/Don't Play.png":"linear-gradient(135deg,hsl(11,50%,56%),rgb(175,94,76),rgb(152,82,66),hsl(11,40%,36%))","Covers/Dover.png":"linear-gradient(135deg,hsl(12,51%,54%),rgb(172,89,69),rgb(147,77,60),hsl(12,41%,34%))","Covers/Dream.png":"linear-gradient(135deg,hsl(26,45%,33%),rgb(122,116,60),rgb(123,152,73),hsl(99,43%,54%))","Covers/Drown.png":"linear-gradient(135deg,hsl(197,46%,25%),rgb(36,75,91),rgb(38,75,89),hsl(197,37%,25%))","Covers/Dukes.png":"linear-gradient(135deg,hsl(215,65%,43%),rgb(36,84,152),rgb(33,71,125),hsl(215,52%,25%))","Covers/Extra.png":"linear-gradient(135deg,hsl(26,63%,61%),rgb(221,132,112),rgb(225,118,131),hsl(338,70%,65%))","Covers/Eyes Closed.png":"linear-gradient(135deg,hsl(207,58%,37%),rgb(38,89,130),rgb(36,78,111),hsl(207,46%,25%))","Covers/Feel Like A God.png":"linear-gradient(135deg,hsl(27,47%,32%),rgb(116,67,42),rgb(111,56,42),hsl(4,45%,29%))","Covers/Fenty.png":"linear-gradient(135deg,hsl(5,56%,43%),rgb(144,52,44),rgb(118,46,39),hsl(5,45%,25%))","Covers/Finessin'.png":"linear-gradient(135deg,hsl(0,15%,43%),rgb(108,80,80),rgb(90,67,67),hsl(0,15%,25%))","Covers/Flavor.png":"linear-gradient(135deg,hsl(0,10%,30%),rgb(79,65,65),rgb(75,61,61),hsl(0,10%,25%))","Covers/For A Tee.png":"linear-gradient(135deg,hsl(28,82%,41%),rgb(161,86,20),rgb(134,74,21),hsl(28,66%,25%))","Covers/Four Words.png":"linear-gradient(135deg,hsl(192,35%,75%),rgb(137,197,182),rgb(106,188,152),hsl(146,41%,50%))","Covers/Friends Die.png":"linear-gradient(135deg,hsl(279,36%,56%),rgb(136,90,161),rgb(118,78,139),hsl(279,28%,36%))","Covers/Game.png":"linear-gradient(135deg,hsl(355,66%,44%),rgb(156,35,45),rgb(127,33,41),hsl(355,53%,25%))","Covers/Get Over It.png":"linear-gradient(135deg,hsl(212,39%,41%),rgb(87,90,110),rgb(109,78,76),hsl(16,51%,34%))","Covers/Go Pro.png":"linear-gradient(135deg,hsl(0,13%,38%),rgb(96,74,74),rgb(84,65,65),hsl(0,13%,25%))","Covers/Go.png":"linear-gradient(135deg,hsl(199,71%,41%),rgb(84,129,149),rgb(137,127,120),hsl(20,43%,55%))","Covers/Golden X Get Away.png":"linear-gradient(135deg,hsl(29,62%,66%),rgb(206,149,96),rgb(191,132,78),hsl(29,49%,46%))","Covers/Hairline Trigger.png":"linear-gradient(135deg,hsl(343,65%,52%),rgb(182,48,86),rgb(153,44,75),hsl(343,52%,32%))","Covers/Golden.png":"linear-gradient(135deg,hsl(29,75%,35%),rgb(110,118,59),rgb(66,147,94),hsl(162,78%,39%))","Covers/Gucci Purse.png":"linear-gradient(135deg,hsl(48,75%,51%),rgb(191,159,35),rgb(158,134,33),hsl(48,60%,31%))","Covers/Haze.png":"linear-gradient(135deg,hsl(0,11%,37%),rgb(93,75,75),rgb(82,66,66),hsl(0,11%,25%))","Covers/Hate Me Later.png":"linear-gradient(135deg,hsl(358,44%,45%),rgb(139,88,110),rgb(114,112,151),hsl(213,45%,55%))","Covers/Heavy.png":"linear-gradient(135deg,hsl(349,76%,26%),rgb(97,57,87),rgb(78,98,139),hsl(204,53%,49%))","Covers/Here I Go Again.png":"linear-gradient(135deg,hsl(211,80%,59%),rgb(56,131,210),rgb(46,114,186),hsl(211,64%,39%))","Covers/His To Keep.png":"linear-gradient(135deg,hsl(5,64%,45%),rgb(204,90,41),rgb(219,125,42),hsl(37,82%,54%))","Covers/Hold My Hand.png":"linear-gradient(135deg,hsl(24,61%,52%),rgb(178,103,53),rgb(150,89,47),hsl(24,49%,32%))","Covers/Honest.png":"linear-gradient(135deg,hsl(4,85%,46%),rgb(181,30,19),rgb(146,28,20),hsl(4,68%,26%))","Covers/Hook.png":"linear-gradient(135deg,hsl(356,66%,53%),rgb(185,51,60),rgb(157,45,52),hsl(356,53%,33%))","Covers/Hope U Understand.png":"linear-gradient(135deg,hsl(27,60%,63%),rgb(169,164,108),rgb(122,172,111),hsl(143,41%,50%))","Covers/Hourglass.png":"linear-gradient(135deg,hsl(353,41%,29%),rgb(98,44,50),rgb(91,43,49),hsl(353,33%,25%))","Covers/I Hater Her Friends.png":"linear-gradient(135deg,hsl(218,77%,70%),rgb(96,144,227),rgb(72,125,217),hsl(218,62%,50%))","Covers/I See Everything.png":"linear-gradient(135deg,hsl(16,44%,37%),rgb(105,73,98),rgb(75,70,141),hsl(230,61%,45%))","Covers/I Wanna.png":"linear-gradient(135deg,hsl(343,75%,75%),rgb(229,119,150),rgb(219,95,130),hsl(343,60%,55%))","Covers/I Wonder What's Wrong.png":"linear-gradient(135deg,hsl(195,90%,55%),rgb(33,168,213),rgb(29,144,184),hsl(195,72%,35%))","Covers/In A Mix.png":"linear-gradient(135deg,hsl(344,69%,57%),rgb(196,60,96),rgb(171,51,83),hsl(344,55%,37%))","Covers/In My Bag.png":"linear-gradient(135deg,hsl(245,90%,67%),rgb(88,74,233),rgb(68,54,220),hsl(245,72%,47%))","Covers/In This Bitch.png":"linear-gradient(135deg,hsl(6,57%,44%),rgb(148,54,43),rgb(120,47,39),hsl(6,46%,25%))","Covers/Insanity.png":"linear-gradient(135deg,hsl(0,6%,31%),rgb(79,69,69),rgb(73,65,65),hsl(0,6%,25%))","Covers/Juck.png":"linear-gradient(135deg,hsl(22,83%,55%),rgb(205,101,40),rgb(177,88,35),hsl(22,66%,35%))","Covers/Juicy.png":"linear-gradient(135deg,hsl(2,73%,30%),rgb(121,26,23),rgb(111,27,24),hsl(2,59%,25%))","Covers/Karma.png":"linear-gradient(135deg,hsl(9,54%,43%),rgb(142,60,45),rgb(117,53,41),hsl(9,43%,25%))","Covers/Keep Your Eyes Up.png":"linear-gradient(135deg,hsl(19,32%,26%),rgb(85,59,46),rgb(83,58,46),hsl(19,26%,25%))","Covers/Kicks.png":"linear-gradient(135deg,hsl(200,69%,73%),rgb(115,187,223),rgb(92,172,212),hsl(200,55%,53%))","Covers/Larry Bird.png":"linear-gradient(135deg,hsl(1,86%,44%),rgb(175,20,17),rgb(141,20,19),hsl(1,69%,25%))","Covers/Late Night Thoughts.png":"linear-gradient(135deg,hsl(0,49%,25%),rgb(84,46,75),rgb(74,58,116),hsl(235,43%,43%))","Covers/Late Night.png":"linear-gradient(135deg,hsl(41,74%,75%),rgb(181,168,163),rgb(125,128,182),hsl(232,54%,53%))","Covers/Lead.png":"linear-gradient(135deg,hsl(210,59%,59%),rgb(77,133,190),rgb(65,116,168),hsl(210,47%,39%))","Covers/Let Her Leave.png":"linear-gradient(135deg,hsl(247,65%,43%),rgb(49,36,152),rgb(44,33,125),hsl(247,52%,25%))","Covers/Let It Buss.png":"linear-gradient(135deg,hsl(0,15%,36%),rgb(95,70,70),rgb(84,62,62),hsl(0,15%,25%))","Covers/Lifes A Book.png":"linear-gradient(135deg,hsl(0,8%,30%),rgb(78,66,66),rgb(74,63,63),hsl(0,8%,25%))","Covers/Like A Riff.png":"linear-gradient(135deg,hsl(13,45%,53%),rgb(188,143,94),rgb(187,181,106),hsl(79,57%,66%))","Covers/Lit.png":"linear-gradient(135deg,hsl(218,46%,26%),rgb(37,58,94),rgb(39,57,90),hsl(218,37%,25%))","Covers/Live Or Die.png":"linear-gradient(135deg,hsl(206,79%,42%),rgb(58,106,137),rgb(93,95,83),hsl(33,62%,31%))","Covers/Lock Box.png":"linear-gradient(135deg,hsl(17,46%,32%),rgb(108,61,43),rgb(98,58,41),hsl(17,37%,25%))","Covers/Lodon Tipton.png":"linear-gradient(135deg,hsl(49,62%,47%),rgb(163,141,42),rgb(133,116,38),hsl(49,50%,27%))","Covers/Lonely Road.png":"linear-gradient(135deg,hsl(74,44%,58%),rgb(153,173,88),rgb(134,152,76),hsl(74,35%,38%))","Covers/Lose A Dream.png":"linear-gradient(135deg,hsl(12,50%,35%),rgb(119,57,43),rgb(104,53,40),hsl(12,40%,25%))","Covers/Lost In My Head.png":"linear-gradient(135deg,hsl(1,56%,26%),rgb(99,32,31),rgb(96,34,33),hsl(1,45%,25%))","Covers/Love Ain't Meant For Demons.png":"linear-gradient(135deg,hsl(14,70%,25%),rgb(105,42,22),rgb(102,43,25),hsl(14,56%,25%))","Covers/Love Over There.png":"linear-gradient(135deg,hsl(0,10%,39%),rgb(96,79,79),rgb(83,68,68),hsl(0,10%,25%))","Covers/Made It Work.png":"linear-gradient(135deg,hsl(29,63%,60%),rgb(206,144,142),rgb(196,138,194),hsl(268,87%,74%))","Covers/Make It Sell.png":"linear-gradient(135deg,hsl(14,60%,43%),rgb(147,65,40),rgb(121,56,37),hsl(14,48%,25%))","Covers/McLaren Drive.png":"linear-gradient(135deg,hsl(28,38%,54%),rgb(159,118,82),rgb(136,102,72),hsl(28,30%,34%))","Covers/Me.png":"linear-gradient(135deg,hsl(0,9%,30%),rgb(78,66,66),rgb(74,62,62),hsl(0,9%,25%))","Covers/Migraine.png":"linear-gradient(135deg,hsl(220,70%,29%),rgb(91,56,95),rgb(157,56,66),hsl(6,75%,51%))","Covers/Misery Avenue.png":"linear-gradient(135deg,hsl(16,40%,36%),rgb(114,68,51),rgb(99,61,47),hsl(16,32%,25%))","Covers/Moncler Year.png":"linear-gradient(135deg,hsl(41,50%,41%),rgb(155,113,57),rgb(153,103,63),hsl(18,38%,43%))","Covers/Money Hunt.png":"linear-gradient(135deg,hsl(62,69%,45%),rgb(157,162,34),rgb(127,130,31),hsl(62,55%,25%))","Covers/Monster.png":"linear-gradient(135deg,hsl(5,61%,41%),rgb(143,47,38),rgb(119,42,36),hsl(5,49%,25%))","Covers/Murda Gang.png":"linear-gradient(135deg,hsl(0,13%,30%),rgb(81,63,63),rgb(77,59,59),hsl(0,13%,25%))","Covers/My Bad.png":"linear-gradient(135deg,hsl(211,88%,44%),rgb(15,93,176),rgb(17,78,142),hsl(211,70%,25%))","Covers/My Phone.png":"linear-gradient(135deg,hsl(332,59%,47%),rgb(147,83,155),rgb(105,115,195),hsl(210,80%,58%))","Covers/New Girl.png":"linear-gradient(135deg,hsl(24,42%,36%),rgb(136,107,44),rgb(142,130,36),hsl(62,70%,35%))","Covers/New Man.png":"linear-gradient(135deg,hsl(181,53%,47%),rgb(112,175,162),rgb(167,168,141),hsl(25,60%,67%))","Covers/Nightmare.png":"linear-gradient(135deg,hsl(0,25%,39%),rgb(109,66,66),rgb(95,57,57),hsl(0,25%,25%))","Covers/Nintendo.png":"linear-gradient(135deg,hsl(17,85%,43%),rgb(162,90,91),rgb(121,111,163),hsl(220,80%,62%))","Covers/No Love, No Trust.png":"linear-gradient(135deg,hsl(9,67%,45%),rgb(160,82,38),rgb(128,103,39),hsl(79,52%,32%))","Covers/No Smoke.png":"linear-gradient(135deg,hsl(0,9%,36%),rgb(89,75,75),rgb(79,67,67),hsl(0,9%,25%))","Covers/No Time.png":"linear-gradient(135deg,hsl(23,62%,59%),rgb(192,119,74),rgb(170,104,63),hsl(23,49%,39%))","Covers/No Trespassing.png":"linear-gradient(135deg,hsl(1,69%,62%),rgb(204,120,135),rgb(183,147,177),hsl(229,45%,75%))","Covers/Not An Option.png":"linear-gradient(135deg,hsl(260,61%,30%),rgb(58,31,113),rgb(56,32,104),hsl(260,49%,25%))","Covers/Never Switch.png":"linear-gradient(135deg,hsl(196,72%,65%),rgb(83,179,213),rgb(66,162,197),hsl(196,57%,45%))","Covers/Numb The Pain.png":"linear-gradient(135deg,hsl(38,59%,43%),rgb(147,155,105),rgb(122,181,162),hsl(186,64%,62%))","Covers/Obsessed.png":"linear-gradient(135deg,hsl(8,57%,61%),rgb(192,99,84),rgb(172,84,70),hsl(8,46%,41%))","Covers/Pause.png":"linear-gradient(135deg,hsl(208,78%,33%),rgb(21,81,134),rgb(22,74,119),hsl(208,62%,25%))","Covers/On My Ex Dont Know How To Act.png":"linear-gradient(135deg,hsl(5,47%,38%),rgb(124,54,47),rgb(106,49,44),hsl(5,38%,25%))","Covers/On On.png":"linear-gradient(135deg,hsl(27,57%,43%),rgb(145,89,43),rgb(118,75,39),hsl(27,45%,25%))","Covers/On Tour.png":"linear-gradient(135deg,hsl(328,62%,70%),rgb(206,131,199),rgb(186,131,215),hsl(261,68%,71%))","Covers/Got Nothing On Me.png":"linear-gradient(135deg,hsl(217,42%,64%),rgb(137,104,138),rgb(148,56,75),hsl(358,90%,33%))","Covers/On Your Mind.png":"linear-gradient(135deg,hsl(36,46%,59%),rgb(178,142,89),rgb(157,124,76),hsl(36,37%,39%))","Covers/Open Up.png":"linear-gradient(135deg,hsl(250,51%,25%),rgb(43,33,94),rgb(45,36,92),hsl(250,41%,25%))","Covers/Out My Face.png":"linear-gradient(135deg,hsl(248,51%,25%),rgb(41,68,120),rgb(42,104,143),hsl(193,59%,41%))","Covers/Outta Pocket.png":"linear-gradient(135deg,hsl(355,68%,64%),rgb(208,84,94),rgb(190,68,78),hsl(355,54%,44%))","Covers/Overdose.png":"linear-gradient(135deg,hsl(14,67%,44%),rgb(157,63,35),rgb(127,55,32),hsl(14,53%,25%))","Covers/Oxy In The Dark.png":"linear-gradient(135deg,hsl(265,61%,32%),rgb(68,32,119),rgb(64,33,107),hsl(265,49%,25%))","Covers/Percaholic.png":"linear-gradient(135deg,hsl(257,44%,25%),rgb(105,52,103),rgb(156,68,114),hsl(340,56%,57%))","Covers/Porridge.png":"linear-gradient(135deg,hsl(0,62%,25%),rgb(93,58,31),rgb(84,91,38),hsl(98,47%,33%))","Covers/Piguet Drip.png":"linear-gradient(135deg,hsl(10,65%,39%),rgb(141,51,34),rgb(119,47,32),hsl(10,52%,25%))","Covers/Plight.png":"linear-gradient(135deg,hsl(0,7%,36%),rgb(88,76,76),rgb(78,68,68),hsl(0,7%,25%))","Covers/Plug.png":"linear-gradient(135deg,hsl(271,61%,54%),rgb(122,59,182),rgb(105,51,155),hsl(271,49%,34%))","Covers/Possessed.png":"linear-gradient(135deg,hsl(15,45%,28%),rgb(98,54,40),rgb(93,53,40),hsl(15,36%,25%))","Covers/Pour Up A 6.png":"linear-gradient(135deg,hsl(307,78%,46%),rgb(174,26,157),rgb(141,25,127),hsl(307,62%,26%))","Covers/Prada.png":"linear-gradient(135deg,hsl(8,54%,44%),rgb(145,60,47),rgb(118,52,41),hsl(8,43%,25%))","Covers/Problem.png":"linear-gradient(135deg,hsl(9,38%,42%),rgb(118,64,75),rgb(89,50,83),hsl(266,44%,25%))","Covers/Purple Devil.png":"linear-gradient(135deg,hsl(284,86%,31%),rgb(102,14,134),rgb(93,17,121),hsl(284,69%,25%))","Covers/Purple Moncler.png":"linear-gradient(135deg,hsl(264,55%,47%),rgb(144,105,161),rgb(180,155,136),hsl(54,57%,64%))","Covers/Python.png":"linear-gradient(135deg,hsl(24,38%,35%),rgb(137,76,94),rgb(150,69,133),hsl(296,46%,46%))","Covers/Race Beginning.png":"linear-gradient(135deg,hsl(17,59%,50%),rgb(172,83,48),rgb(143,72,44),hsl(17,48%,30%))","Covers/Racks In.png":"linear-gradient(135deg,hsl(10,63%,56%),rgb(188,84,63),rgb(163,73,55),hsl(10,50%,36%))","Covers/Racks Out.png":"linear-gradient(135deg,hsl(18,39%,40%),rgb(110,88,53),rgb(80,90,44),hsl(105,45%,25%))","Covers/Ratio.png":"linear-gradient(135deg,hsl(282,35%,34%),rgb(89,53,105),rgb(80,49,94),hsl(282,28%,25%))","Covers/Reach.png":"linear-gradient(135deg,hsl(31,89%,36%),rgb(152,85,13),rgb(130,75,15),hsl(31,71%,25%))","Covers/Red Dead Redemption.png":"linear-gradient(135deg,hsl(30,55%,51%),rgb(170,113,55),rgb(142,96,50),hsl(30,44%,31%))","Covers/All Burnt Up.png":"linear-gradient(135deg,hsl(20,90%,45%),rgb(181,69,13),rgb(146,59,15),hsl(20,73%,25%))","Covers/Okay.png":"linear-gradient(135deg,hsl(194,38%,40%),rgb(114,149,144),rgb(164,174,146),hsl(47,43%,71%))","Covers/Pursuit.png":"linear-gradient(135deg,hsl(270,78%,70%),rgb(175,100,182),rgb(171,81,128),hsl(353,46%,45%))","Covers/Red Bull.png":"linear-gradient(135deg,hsl(3,82%,50%),rgb(196,32,24),rgb(162,32,25),hsl(3,66%,30%))","Covers/Tsunami Soul 2.png":"linear-gradient(135deg,hsl(24,49%,41%),rgb(133,82,48),rgb(111,71,44),hsl(24,39%,25%))","Covers/X-Mas List.png":"linear-gradient(135deg,hsl(6,70%,53%),rgb(149,125,43),rgb(80,181,35),hsl(124,90%,49%))","Covers/Road Runner.png":"linear-gradient(135deg,hsl(25,44%,29%),rgb(113,103,51),rgb(121,136,61),hsl(85,41%,47%))","Covers/Rob A Bank.png":"linear-gradient(135deg,hsl(201,79%,71%),rgb(99,184,229),rgb(75,169,219),hsl(201,63%,51%))","Covers/Rockets.png":"linear-gradient(135deg,hsl(356,69%,67%),rgb(214,93,101),rgb(200,73,82),hsl(356,55%,47%))","Covers/Rockstar Status.png":"linear-gradient(135deg,hsl(19,50%,40%),rgb(131,73,47),rgb(110,64,42),hsl(19,40%,25%))","Covers/Rose Petals.png":"linear-gradient(135deg,hsl(351,76%,36%),rgb(118,40,73),rgb(75,58,102),hsl(214,61%,32%))","Covers/Rotate.png":"linear-gradient(135deg,hsl(26,53%,54%),rgb(174,113,67),rgb(148,98,59),hsl(26,42%,34%))","Rotate.png":"linear-gradient(135deg,hsl(26,53%,54%),rgb(174,113,67),rgb(148,98,59),hsl(26,42%,34%))","Covers/See The Difference.png":"linear-gradient(135deg,hsl(357,68%,32%),rgb(124,27,32),rgb(112,28,32),hsl(357,55%,25%))","Covers/Sidekick.png":"linear-gradient(135deg,hsl(21,57%,54%),rgb(178,103,63),rgb(153,89,55),hsl(21,46%,34%))","Covers/Semi Addict.png":"linear-gradient(135deg,hsl(50,60%,63%),rgb(181,159,143),rgb(147,120,180),hsl(253,65%,59%))","Covers/Set Me Free.png":"linear-gradient(135deg,hsl(263,78%,75%),rgb(168,123,180),rgb(157,104,122),hsl(17,40%,41%))","Covers/Shoot For Love.png":"linear-gradient(135deg,hsl(20,60%,38%),rgb(134,70,37),rgb(114,62,35),hsl(20,48%,25%))","Covers/Shot Em Down.png":"linear-gradient(135deg,hsl(203,84%,25%),rgb(14,75,113),rgb(17,75,110),hsl(203,67%,25%))","Covers/Slasher.png":"linear-gradient(135deg,hsl(8,59%,46%),rgb(156,59,44),rgb(127,51,39),hsl(8,47%,26%))","Covers/Sleep Paralysis.png":"linear-gradient(135deg,hsl(6,70%,61%),rgb(204,86,72),rgb(183,72,59),hsl(6,56%,41%))","Covers/Slenderman.png":"linear-gradient(135deg,hsl(0,27%,30%),rgb(92,53,53),rgb(86,50,50),hsl(0,27%,25%))","Covers/Smoke.png":"linear-gradient(135deg,hsl(21,68%,38%),rgb(141,69,30),rgb(119,61,30),hsl(21,54%,25%))","Covers/Soda Pop.png":"linear-gradient(135deg,hsl(355,62%,38%),rgb(130,57,112),rgb(105,76,175),hsl(234,82%,62%))","Covers/Some More.png":"linear-gradient(135deg,hsl(356,62%,39%),rgb(139,36,43),rgb(117,34,39),hsl(356,50%,25%))","Covers/Spanglish.png":"linear-gradient(135deg,hsl(12,49%,31%),rgb(92,62,56),rgb(66,67,71),hsl(197,35%,25%))","Covers/Starstruck.png":"linear-gradient(135deg,hsl(215,76%,25%),rgb(18,56,109),rgb(22,57,106),hsl(215,61%,25%))","Covers/Start It Up.png":"linear-gradient(135deg,hsl(0,9%,41%),rgb(99,82,82),rgb(84,70,70),hsl(0,9%,25%))","Covers/Stick Talk.png":"linear-gradient(135deg,hsl(16,83%,57%),rgb(209,90,46),rgb(184,78,39),hsl(16,67%,37%))","Covers/Swerve.png":"linear-gradient(135deg,hsl(54,72%,39%),rgb(147,135,28),rgb(124,114,27),hsl(54,58%,25%))","Covers/Take No Chance.png":"linear-gradient(135deg,hsl(207,65%,49%),rgb(41,114,174),rgb(38,96,143),hsl(207,52%,29%))","Covers/Talking To Voices.png":"linear-gradient(135deg,hsl(25,32%,40%),rgb(116,85,62),rgb(98,73,55),hsl(25,25%,25%))","Covers/Task Force.png":"linear-gradient(135deg,hsl(176,60%,75%),rgb(181,210,188),rgb(208,190,152),hsl(27,75%,69%))","Covers/Tempted.png":"linear-gradient(135deg,hsl(346,64%,34%),rgb(127,31,53),rgb(112,31,50),hsl(346,52%,25%))","Covers/That Sad Shit.png":"linear-gradient(135deg,hsl(354,68%,48%),rgb(173,37,51),rgb(142,35,46),hsl(354,54%,28%))","Covers/The Race.png":"linear-gradient(135deg,hsl(7,83%,47%),rgb(183,41,21),rgb(149,37,22),hsl(7,66%,27%))","Covers/Tick Tock.png":"linear-gradient(135deg,hsl(208,67%,75%),rgb(131,180,224),rgb(113,167,215),hsl(208,53%,59%))","Covers/Time.png":"linear-gradient(135deg,hsl(24,51%,49%),rgb(160,97,55),rgb(132,83,50),hsl(24,40%,29%))","Covers/To The Grave.png":"linear-gradient(135deg,hsl(275,67%,34%),rgb(87,29,129),rgb(78,29,114),hsl(275,54%,25%))","Covers/To The Face.png":"linear-gradient(135deg,hsl(8,62%,46%),rgb(159,57,41),rgb(129,49,38),hsl(8,49%,26%))","Covers/Tonight.png":"linear-gradient(135deg,hsl(194,83%,61%),rgb(60,180,216),rgb(48,160,195),hsl(194,66%,41%))","Covers/Toxic Humans.png":"linear-gradient(135deg,hsl(297,59%,42%),rgb(139,41,144),rgb(115,37,119),hsl(297,47%,25%))","Covers/Track Race.png":"linear-gradient(135deg,hsl(0,11%,46%),rgb(110,88,88),rgb(90,73,73),hsl(0,11%,25%))","Covers/Traveling The World.png":"linear-gradient(135deg,hsl(199,59%,52%),rgb(108,185,168),rgb(155,209,133),hsl(74,77%,65%))","Covers/Trick Or Treat.png":"linear-gradient(135deg,hsl(13,66%,30%),rgb(117,47,27),rgb(108,46,29),hsl(13,53%,25%))","Covers/Tsunami_Soul 2.png":"linear-gradient(135deg,hsl(195,60%,50%),rgb(49,135,180),rgb(47,104,157),hsl(220,50%,35%))","Covers/Twins.png":"linear-gradient(135deg,hsl(26,52%,63%),rgb(189,178,110),rgb(168,202,107),hsl(99,68%,65%))","Covers/Under Her Skin.png":"linear-gradient(135deg,hsl(19,46%,37%),rgb(121,70,48),rgb(104,63,44),hsl(19,36%,25%))","Covers/Underwrld.png":"linear-gradient(135deg,hsl(3,72%,35%),rgb(136,31,26),rgb(118,30,26),hsl(3,58%,25%))","Covers/Unload.png":"linear-gradient(135deg,hsl(203,58%,65%),rgb(96,161,201),rgb(78,144,185),hsl(203,47%,45%))","Covers/Ur Not The Boss.png":"linear-gradient(135deg,hsl(287,48%,37%),rgb(149,85,128),rgb(178,119,117),hsl(29,51%,61%))","Covers/Wait 4 Me.png":"linear-gradient(135deg,hsl(7,43%,44%),rgb(135,65,56),rgb(110,56,49),hsl(7,35%,25%))","Covers/Wake Up.png":"linear-gradient(135deg,hsl(182,81%,39%),rgb(85,164,156),rgb(148,154,133),hsl(20,54%,63%))","Covers/Way Too Many.png":"linear-gradient(135deg,hsl(197,44%,71%),rgb(128,179,200),rgb(107,164,187),hsl(197,35%,51%))","Covers/What Else.png":"linear-gradient(135deg,hsl(218,64%,31%),rgb(92,97,129),rgb(153,127,127),hsl(21,53%,67%))","Covers/Whip.png":"linear-gradient(135deg,hsl(266,83%,68%),rgb(146,84,228),rgb(128,62,216),hsl(266,67%,48%))","Covers/Wrong Lyrics, Right Songs.png":"linear-gradient(135deg,hsl(201,50%,75%),rgb(139,187,211),rgb(120,173,200),hsl(201,40%,57%))","Covers/Wrong Side Of The Bed.png":"linear-gradient(135deg,hsl(222,71%,56%),rgb(55,97,195),rgb(47,84,170),hsl(222,57%,36%))","Covers/X-mas List.png":"linear-gradient(135deg,#16803C,rgb(87,98,53),rgb(151,69,47),#D62828)","Covers/You Ain't Safe.png":"linear-gradient(135deg,hsl(356,66%,39%),rgb(142,33,40),rgb(120,31,37),hsl(356,53%,25%))","Covers/Young Nigga Rich.png":"linear-gradient(135deg,hsl(20,39%,36%),rgb(113,72,52),rgb(99,65,48),hsl(20,31%,25%))","Covers/Your Loss.png":"linear-gradient(135deg,hsl(204,79%,41%),rgb(62,86,139),rgb(101,52,93),hsl(346,77%,31%))","Covers/Z Nation.png":"linear-gradient(135deg,hsl(17,46%,45%),rgb(140,79,55),rgb(114,67,47),hsl(17,37%,25%))","Covers/Zaxbys.png":"linear-gradient(135deg,hsl(199,81%,57%),rgb(120,181,199),rgb(182,183,164),hsl(30,82%,73%))","Covers/Zombie.png":"linear-gradient(135deg,hsl(11,63%,36%),rgb(122,87,73),rgb(96,117,112),hsl(182,37%,43%))","Covers/Devil Horns.png":"linear-gradient(135deg,hsl(4,58%,31%),rgb(114,39,33),rgb(104,38,34),hsl(4,46%,25%))","Covers/Emotional Overdose.png":"linear-gradient(135deg,hsl(21,35%,35%),rgb(107,73,54),rgb(95,65,50),hsl(21,28%,25%))","Juice-WRLD.png":"linear-gradient(135deg,hsl(280,60%,55%),rgb(166,57,181),rgb(170,44,153),hsl(320,70%,40%))","Reach.png":"linear-gradient(135deg,hsl(31,89%,36%),rgb(152,85,13),rgb(130,75,15),hsl(31,71%,25%))","Covers/Don't Go.png":"linear-gradient(135deg,hsl(35,81%,75%),rgb(234,185,116),rgb(225,170,93),hsl(35,65%,56%))","Covers/Don't Know What I'm On.png":"linear-gradient(135deg,hsl(18,34%,43%),rgb(125,82,64),rgb(103,70,55),hsl(18,27%,25%))","Covers/Lost Myself.png":"linear-gradient(135deg,hsl(246,72%,42%),rgb(45,62,191),rgb(45,94,198),hsl(210,64%,49%))","Covers/Mr Heartbreak.png":"linear-gradient(135deg,hsl(3,67%,39%),rgb(143,37,32),rgb(120,35,31),hsl(3,53%,25%))","Covers/Rush.png":"linear-gradient(135deg,hsl(212,89%,52%),rgb(82,122,235),rgb(139,118,228),hsl(285,61%,66%))","Covers/Wavy.png":"linear-gradient(135deg,hsl(26,52%,41%),rgb(136,84,46),rgb(113,72,41),hsl(26,42%,25%))","Covers/Will.png":"linear-gradient(135deg,hsl(37,55%,50%),rgb(168,124,52),rgb(139,104,48),hsl(37,44%,30%))","Covers/Codeine Casket.png":"linear-gradient(135deg,hsl(322,67%,42%),rgb(151,33,108),rgb(125,31,90),hsl(322,54%,25%))","Covers/Codeine Cobain.png":"linear-gradient(135deg,hsl(0,19%,30%),rgb(86,59,59),rgb(81,55,55),hsl(0,19%,25%))","Covers/Codeine Guzzler.png":"linear-gradient(135deg,hsl(290,66%,40%),rgb(126,33,145),rgb(106,32,121),hsl(290,53%,25%))","Covers/Codeine Music.png":"linear-gradient(135deg,hsl(223,69%,75%),rgb(173,137,167),rgb(199,102,102),hsl(10,75%,51%))","Covers/AP TikTok.png":"linear-gradient(135deg,hsl(30,59%,73%),rgb(215,169,123),rgb(203,152,101),hsl(30,47%,53%))","Covers/Carry It.png":"linear-gradient(135deg,hsl(215,66%,71%),rgb(109,155,218),rgb(86,137,207),hsl(215,53%,51%))","Covers/K Like A Russian.png":"linear-gradient(135deg,hsl(9,63%,46%),rgb(160,58,40),rgb(129,51,36),hsl(9,50%,26%))","Covers/Remind Me Of Summer.png":"linear-gradient(135deg,hsl(89,56%,48%),rgb(128,186,110),rgb(130,181,165),hsl(210,54%,69%))","Covers/Tales Of The Toxic.png":"linear-gradient(135deg,hsl(210,45%,25%),rgb(37,64,90),rgb(39,64,89),hsl(210,36%,25%))","Covers/Talk Too Much.png":"linear-gradient(135deg,hsl(51,53%,62%),rgb(190,175,92),rgb(171,157,77),hsl(51,42%,42%))","Covers/Rental.png":"linear-gradient(135deg,hsl(36,62%,61%),rgb(206,154,145),rgb(196,141,195),hsl(270,84%,73%))","Covers/Autograph.png":"linear-gradient(135deg,hsl(0,14%,30%),rgb(82,62,62),rgb(78,59,59),hsl(0,14%,25%))","Covers/Minus.png":"linear-gradient(135deg,hsl(268,42%,40%),rgb(109,67,113),rgb(118,75,83),hsl(25,42%,35%))","Covers/Sexual Healing.png":"linear-gradient(135deg,hsl(218,52%,31%),rgb(99,89,104),rgb(158,110,89),hsl(24,65%,57%))","Covers/Analog.png":"linear-gradient(135deg,hsl(214,50%,28%),rgb(76,54,87),rgb(114,42,68),hsl(351,67%,36%))","Covers/Already Dead.png":"linear-gradient(135deg,hsl(349,89%,40%),rgb(164,13,42),rgb(137,16,38),hsl(349,71%,25%))","Covers/By Myself.png":"linear-gradient(135deg,hsl(18,55%,44%),rgb(146,76,45),rgb(119,65,41),hsl(18,44%,25%))","Covers/Circles.png":"linear-gradient(135deg,hsl(356,90%,25%),rgb(117,10,17),rgb(114,14,21),hsl(356,72%,25%))","Covers/Dark Queen.png":"linear-gradient(135deg,hsl(354,60%,55%),rgb(183,63,75),rgb(157,54,65),hsl(354,48%,35%))","Covers/Dummy.png":"linear-gradient(135deg,hsl(255,73%,61%),rgb(104,70,207),rgb(89,57,186),hsl(255,58%,41%))","Covers/Flintstones.png":"linear-gradient(135deg,hsl(21,81%,62%),rgb(217,118,65),rgb(197,102,51),hsl(21,65%,42%))","Covers/Flaws & Sins.png":"linear-gradient(135deg,hsl(20,55%,56%),rgb(180,107,71),rgb(156,93,61),hsl(20,44%,36%))","Covers/Flaws And Sins.png":"linear-gradient(135deg,hsl(350,55%,35%),rgb(158,51,54),rgb(177,62,52),hsl(10,60%,48%))","Covers/In Zone.png":"linear-gradient(135deg,hsl(16,42%,35%),rgb(113,66,49),rgb(99,60,45),hsl(16,34%,25%))","Covers/Submission.png":"linear-gradient(135deg,hsl(232,45%,34%),rgb(46,54,113),rgb(43,51,100),hsl(232,36%,25%))","Covers/FlintStones.png":"linear-gradient(135deg,#C79549,rgb(151,116,67),rgb(105,83,61),#3A3337)","Covers/Wishing Well.png":"linear-gradient(135deg,hsl(337,74%,66%),rgb(217,85,135),rgb(202,66,118),hsl(337,59%,46%))","Covers/Smile.png":"linear-gradient(135deg,#F4C95D,rgb(181,161,98),rgb(119,122,102),#3A536B)","Covers/Jeffrey.png":"linear-gradient(135deg,#15202B,rgb(77,88,100),rgb(131,143,156),#B9C6D3)","Covers/Cigarettes.png":"linear-gradient(135deg,hsl(0,8%,51%),rgb(118,101,101),rgb(96,82,82),hsl(0,8%,27%))","Covers/734.png":"linear-gradient(135deg,hsl(220,64%,37%),rgb(88,92,181),rgb(140,109,206),hsl(278,68%,70%))","Covers/Won't Let Go.png":"linear-gradient(135deg,#6B2737,rgb(149,88,92),rgb(190,135,128),#E7B7A4)","Covers/Hear Me Calling.png":"linear-gradient(135deg,#5C1B2A,rgb(139,75,58),rgb(184,122,74),#E5A95A)","Covers/Feeling.png":"linear-gradient(135deg,hsl(16,61%,40%),rgb(141,65,38),rgb(118,57,35),hsl(16,49%,25%))","Covers/Empty.png":"linear-gradient(135deg,#D7DCE2,rgb(171,179,188),rgb(129,138,152),#566273)","Covers/Legends.png":"linear-gradient(135deg,hsl(0,20%,58%),rgb(147,107,107),rgb(125,88,88),hsl(0,20%,34%))","Covers/Sometimes.png":"linear-gradient(135deg,hsl(222,66%,25%),rgb(25,48,103),rgb(27,49,101),hsl(222,53%,25%))","Covers/Rockstar In His Prime.png":"linear-gradient(135deg,#B52B36,rgb(127,38,50),rgb(75,32,46),#171B2A)","Covers/My Life In A Nutshell.png":"linear-gradient(135deg,hsl(0,15%,34%),rgb(91,67,67),rgb(82,61,61),hsl(0,15%,25%))","Covers/Maze.png":"linear-gradient(135deg,#1C3557,rgb(76,103,136),rgb(122,151,184),#A8C8E8)","Covers/Candles.png":"linear-gradient(135deg,hsl(304,61%,68%),rgb(197,151,220),rgb(171,178,224),hsl(197,59%,73%))","Covers/DRFL.png":"linear-gradient(135deg,hsl(15,54%,34%),rgb(120,59,39),rgb(106,54,37),hsl(15,44%,25%))","Covers/GB&GR.png":"linear-gradient(135deg,hsl(0,15%,72%),rgb(184,160,160),rgb(175,148,148),hsl(0,15%,59%))","Covers/WOD.png":"linear-gradient(135deg,hsl(356,71%,73%),rgb(232,153,130),rgb(230,168,117),hsl(39,69%,65%))","Covers/Xmas.png":"linear-gradient(135deg,#16803C,rgb(87,98,53),rgb(151,69,47),#D62828)","734.png":"linear-gradient(135deg,hsl(220,64%,37%),rgb(88,92,181),rgb(140,109,206),hsl(278,68%,70%))","Heart Racing.jpg":"linear-gradient(135deg,hsl(36,82%,75%),rgb(235,187,115),rgb(226,173,92),hsl(36,66%,56%))","Covers/Heart Racing.jpg":"linear-gradient(135deg,hsl(36,82%,75%),rgb(235,187,115),rgb(226,173,92),hsl(36,66%,56%))","Hop Out.png":"linear-gradient(135deg,hsl(32,48%,57%),rgb(175,131,81),rgb(153,114,70),hsl(32,39%,37%))","Covers/Hop Out.png":"linear-gradient(135deg,hsl(32,48%,57%),rgb(175,131,81),rgb(153,114,70),hsl(32,39%,37%))","Floating.jpg":"linear-gradient(135deg,hsl(43,63%,55%),rgb(186,151,60),rgb(160,130,53),hsl(43,50%,35%))","Covers/Floating.jpg":"linear-gradient(135deg,hsl(43,63%,55%),rgb(186,151,60),rgb(160,130,53),hsl(43,50%,35%))","Candles.png":"linear-gradient(135deg,hsl(304,61%,68%),rgb(197,151,220),rgb(171,178,224),hsl(197,59%,73%))","Cigarettes.png":"linear-gradient(135deg,hsl(0,8%,51%),rgb(118,101,101),rgb(96,82,82),hsl(0,8%,27%))","DRFL.png":"linear-gradient(135deg,hsl(15,54%,34%),rgb(120,59,39),rgb(106,54,37),hsl(15,44%,25%))","Feeling.png":"linear-gradient(135deg,hsl(16,61%,40%),rgb(141,65,38),rgb(118,57,35),hsl(16,49%,25%))","Flintstones.png":"linear-gradient(135deg,hsl(21,81%,62%),rgb(217,118,65),rgb(197,102,51),hsl(21,65%,42%))","Flaws & Sins.png":"linear-gradient(135deg,hsl(20,55%,56%),rgb(180,107,71),rgb(156,93,61),hsl(20,44%,36%))","WOD.png":"linear-gradient(135deg,hsl(356,71%,73%),rgb(232,153,130),rgb(230,168,117),hsl(39,69%,65%))","GB&GR.png":"linear-gradient(135deg,hsl(0,15%,72%),rgb(184,160,160),rgb(175,148,148),hsl(0,15%,59%))","Legends.png":"linear-gradient(135deg,hsl(0,20%,58%),rgb(147,107,107),rgb(125,88,88),hsl(0,20%,34%))","Move The Bale.png":"linear-gradient(135deg,hsl(328,79%,70%),rgb(203,163,196),rgb(169,206,209),hsl(166,90%,75%))","Covers/Move The Bale.png":"linear-gradient(135deg,hsl(328,79%,70%),rgb(203,163,196),rgb(169,206,209),hsl(166,90%,75%))","Nightmare.png":"linear-gradient(135deg,hsl(0,25%,39%),rgb(109,66,66),rgb(95,57,57),hsl(0,25%,25%))","Okay.png":"linear-gradient(135deg,hsl(194,38%,40%),rgb(114,149,144),rgb(164,174,146),hsl(47,43%,71%))","Percs.png":"linear-gradient(135deg,hsl(250,77%,25%),rgb(57,33,87),rgb(81,51,62),hsl(27,48%,28%))","Quitter.png":"linear-gradient(135deg,hsl(217,54%,68%),rgb(143,112,219),rgb(156,62,221),hsl(285,90%,46%))","Covers/Quitter.png":"linear-gradient(135deg,hsl(217,54%,68%),rgb(143,112,219),rgb(156,62,221),hsl(285,90%,46%))","Take No Chance.png":"linear-gradient(135deg,hsl(207,65%,49%),rgb(41,114,174),rgb(38,96,143),hsl(207,52%,29%))","Wishing Well.png":"linear-gradient(135deg,hsl(337,74%,66%),rgb(217,85,135),rgb(202,66,118),hsl(337,59%,46%))","Sometimes.png":"linear-gradient(135deg,hsl(222,66%,25%),rgb(25,48,103),rgb(27,49,101),hsl(222,53%,25%))","My Life In A Nutshell.png":"linear-gradient(135deg,hsl(0,15%,34%),rgb(91,67,67),rgb(82,61,61),hsl(0,15%,25%))","Codeine Cobain.png":"linear-gradient(135deg,hsl(0,19%,30%),rgb(86,59,59),rgb(81,55,55),hsl(0,19%,25%))","The Party Never Ends.png":"linear-gradient(135deg,hsl(29,57%,54%),rgb(174,147,125),rgb(143,159,177),hsl(210,69%,67%))","Covers/The Party Never Ends.png":"linear-gradient(135deg,hsl(29,57%,54%),rgb(174,147,125),rgb(143,159,177),hsl(210,69%,67%))","Smith & Wesson.png":"linear-gradient(135deg,hsl(19,30%,32%),rgb(97,68,54),rgb(88,63,51),hsl(19,24%,25%))","Covers/Smith & Wesson.png":"linear-gradient(135deg,hsl(19,30%,32%),rgb(97,68,54),rgb(88,63,51),hsl(19,24%,25%))","Covers/Calm Down.png":"linear-gradient(135deg,hsl(32,46%,35%),rgb(160,123,57),rgb(188,153,65),hsl(46,65%,57%))","Covers/Militia.png":"linear-gradient(135deg,hsl(227,27%,23%),rgb(45,45,68),rgb(48,40,62),hsl(282,23%,18%))","Covers/Eye Contact.png":"linear-gradient(135deg,hsl(0,18%,38%),rgb(100,59,59),rgb(87,39,40),hsl(358,59%,18%))","Covers/Choppa_2.png":"linear-gradient(135deg,hsl(19,22%,31%),rgb(120,89,53),rgb(144,104,45),hsl(38,65%,40%))","Covers/Fucked Up.png":"linear-gradient(135deg,hsl(2,30%,42%),rgb(149,84,71),rgb(158,90,66),hsl(20,46%,45%))","Covers/Star Of The Show.png":"linear-gradient(135deg,hsl(225,17%,34%),rgb(114,103,106),rgb(155,127,110),hsl(27,41%,61%))","Covers/Burn.png":"linear-gradient(135deg,hsl(0,56%,54%),hsl(18,72%,39%))","Covers/Orange.png":"linear-gradient(135deg,hsl(310,38%,45%),hsl(85,21%,49%))","Covers/Together.png":"linear-gradient(135deg,hsl(27,22%,18%),hsl(20,22%,18%))","Covers/Western.png":"linear-gradient(135deg,hsl(203,61%,39%),hsl(26,87%,67%))","Covers/Run That Shit.png":"linear-gradient(135deg,hsl(289,13%,45%),hsl(359,36%,38%))","Covers/Murder Scene.png":"linear-gradient(135deg,hsl(31,23%,18%),hsl(60,28%,39%))","Covers/Murder Rate.png":"linear-gradient(135deg,hsl(0,35%,28%),hsl(19,12%,44%))"};function applyGradientToEl(e,t){var a=getCoverGradientValue(t||"Juice-WRLD.png");a?(e.style.backgroundImage=a,e.style.webkitBackgroundClip="text",e.style.webkitTextFillColor="transparent",e.style.backgroundClip="text"):e.style.color="white"}function applyMainGradient(e){var t=e||"Juice-WRLD.png",a=document.getElementById("track-title"),n=document.getElementById("track-tag");if(a){var on=coverGradientsOn(),o=on?getCoverGradientValue(t):coverGradientWhite();if(o){if(on)gradientCache[e]=o;var r=o;a.style.backgroundImage=r,a.style.webkitBackgroundClip="text",a.style.webkitTextFillColor="transparent",a.style.backgroundClip="text",n&&(n.style.backgroundImage=r,n.style.webkitBackgroundClip="text",n.style.webkitTextFillColor="transparent",n.style.backgroundClip="text")}else a.style.color="white",n&&(n.style.color="white"),getCoverGradient(e);applyBackgroundGradient(e),applyControlsGradient(e)}}function applyBackgroundGradient(e){var t=getCoverGradientValue(e||"Juice-WRLD.png");if(t){var a=t.match(/(hsl\([^)]+\)|rgb\([^)]+\))/g);if(a&&!(a.length<2)){var n=a[0],o=a[1],r=document.getElementById("page-section-player");r&&(r.style.setProperty("--bg-accent-1",s(n,"0.08")),r.style.setProperty("--bg-accent-2",s(o,"0.04")))}}function s(e,t){return 0===e.indexOf("hsl(")?"hsla"+e.slice(3,-1)+","+t+")":0===e.indexOf("rgb(")?"rgba"+e.slice(3,-1)+","+t+")":e}}function applyControlsGradient(e){var t=e||"Juice-WRLD.png",a=document.getElementById("player-panel"),n=getCoverGradientValue(t);if(n){var o=n.match(/(hsl\([^)]+\)|rgb\([^)]+\)|#[0-9a-fA-F]{3,8})/g);if(o&&!(o.length<2)){var r=o[0],s=o[1];_orbC1=r;/* The controls are white when the gradients are off, and the light the panels are washed in goes black with them. With the setting off the cover's colour - which is then the blank state's purple - must not reach the player panel, the playlist, the sun or the little player, so they take a black accent of their own instead. */var on=coverGradientsOn(),cr=on?r:"#ffffff",cs=on?s:"#ffffff",pr=on?r:"#000000",ps=on?s:"#000000";var i=document.getElementById("progress-bar");if(i&&(i.style.background="linear-gradient(to right,"+cr+","+cs+")",i.style.boxShadow="none"),a){a.style.background="radial-gradient(ellipse at 20% 50%,"+y(pr,"0.5")+" 0%,"+y(ps,"0.15")+" 50%,transparent 70%),radial-gradient(ellipse at 80% 20%,"+y(ps,"0.25")+" 0%,transparent 50%),linear-gradient(to bottom left,"+y(pr,"0.75")+" 0%,"+y(ps,"0.35")+" 100%)",a.style.border="1px solid rgba(255,255,255,0.06)",a.style.boxShadow="0 0 0 0.5px rgba(255,255,255,0.06) inset,0 0 80px "+y(pr,"0.15")+",0 0 150px "+y(ps,"0.08");var l=document.getElementById("player-sun");l&&(l.style.background="radial-gradient(circle at 30% 30%,"+y(pr,"0.5")+" 0%,"+y(ps,"0.2")+" 50%,transparent 80%)",l.style.opacity="0.8")}var d=document.querySelector(".deck-player");d&&(d.style.background="linear-gradient(to bottom left,"+y(pr,"0.75")+" 0%,"+y(ps,"0.5")+" 100%)"),document.getElementById("progress-container");var c=document.getElementById("current-time"),h=document.getElementById("duration-time");c&&(c.style.color=y(cr,"0.8")),h&&(h.style.color=y(cr,"0.8"));var u=document.getElementById("controls-container");u&&(u.style.setProperty("--controls-c1",cr),u.style.setProperty("--controls-c2",cs),u.style.setProperty("--controls-c1-alpha",y(cr,"0.5")));var g=document.getElementById("page-section-player");g&&(g.style.background=""),document.querySelectorAll(".panel-thin").forEach(function(e){"playlist-panel"!==e.id&&(e.style.background="rgba(0,0,0,0.65)")});var m=document.getElementById("playlist-panel");m&&(m.style.background="linear-gradient(to bottom left,"+y(pr,"0.75")+" 0%,"+y(ps,"0.5")+" 100%)")}}function y(e,t){return 0===e.indexOf("hsl(")?"hsla"+e.slice(3,-1)+","+t+")":0===e.indexOf("rgb(")?"rgba"+e.slice(3,-1)+","+t+")":0===e.indexOf("#")?"rgba("+parseInt(e.slice(1,3),16)+","+parseInt(e.slice(3,5),16)+","+parseInt(e.slice(5,7),16)+","+t+")":e}}function getCoverGradient(e){var t=e||"Juice-WRLD.png";if(gradientCache[t])return gradientCache[t];var a=getCoverGradientValue(t);if(coverGradientMap[t]){a.match(/hsl\([^)]+\)/);var n=a;document.querySelectorAll('[data-gradient="'+t.replace(/['"]/g,"")+'"]').forEach(function(e){e.style.backgroundImage=n,e.style.webkitBackgroundClip="text",e.style.webkitTextFillColor="transparent",e.style.backgroundClip="text"});var o=trackList[currentTrackIndex];return o&&(o.cover||"Juice-WRLD.png")===t&&applyMainGradient(t),a}var r=new Image;return r.crossOrigin="anonymous",r.src=t,r.onload=function(){try{var e=document.createElement("canvas");e.width=50,e.height=50;var a=e.getContext("2d");a.drawImage(r,0,0,50,50);for(var n=a.getImageData(0,0,50,50).data,o=[],s=0;s<n.length;s+=16)o.push({r:n[s],g:n[s+1],b:n[s+2]});var i=[{r:0,g:0,b:0,count:0},{r:0,g:0,b:0,count:0},{r:0,g:0,b:0,count:0}];o.forEach(function(e){for(var t=0,a=1/0,n=0;n<i.length;n++){var o=i[n];if(0===o.count){t=n;break}var r=Math.sqrt(Math.pow(e.r-o.r/o.count,2)+Math.pow(e.g-o.g/o.count,2)+Math.pow(e.b-o.b/o.count,2));r<a&&(a=r,t=n)}i[t].r+=e.r,i[t].g+=e.g,i[t].b+=e.b,i[t].count++});var l=i.filter(function(e){return e.count>0}).map(function(e){return"rgb("+Math.round(e.r/e.count)+","+Math.round(e.g/e.count)+","+Math.round(e.b/e.count)+")"});l.length<2&&(l=["#a855f7","#3b82f6"]),gradientCache[t]="linear-gradient(135deg, "+l[0]+", "+l[l.length-1]+")"}catch(e){for(var d=0,c=0;c<t.length;c++)d=(d<<5)-d+t.charCodeAt(c);var h=(Math.abs(d)%60+220)%360;gradientCache[t]="linear-gradient(135deg, hsl("+h+",70%,50%), hsl("+(h+40)%360+",60%,35%))"}var u=gradientCache[t].match(/hsl\([^)]+\)/);u||(u=gradientCache[t].match(/rgb[^)]+\)/));var g=gradientCache[t];document.querySelectorAll('[data-gradient="'+t.replace(/['"]/g,"")+'"]').forEach(function(e){e.style.backgroundImage=g,e.style.webkitBackgroundClip="text",e.style.webkitTextFillColor="transparent",e.style.backgroundClip="text"});var m=trackList[currentTrackIndex];m&&(m.cover||"Juice-WRLD.png")===t&&applyMainGradient(t),showShortcutsToast()},null}function recordPlay(e){var t=trackList[e];if(t){var a=JSON.parse(localStorage.getItem("jw_play_history")||"[]");a.unshift({idx:e,title:t.title,tag:getTrackAlbum(t),cover:t.cover,category:t.category,time:Date.now()}),a.length>50&&(a.length=50),localStorage.setItem("jw_play_history",JSON.stringify(a));var n=JSON.parse(localStorage.getItem("jw_play_counts")||"{}");n[e]=(n[e]||0)+1,localStorage.setItem("jw_play_counts",JSON.stringify(n));try{window.dispatchEvent(new CustomEvent("thw:trackplaying",{detail:{trackId:String(t.artist||"")+" - "+String(t.title||""),title:String(t.title||""),artist:String(t.artist||""),cover:String(t.cover||"")}}))}catch(_){}}}function clearHistory(){confirm("Clear your listening history?")&&(localStorage.removeItem("jw_play_history"),localStorage.removeItem("jw_play_counts"),renderCommunityTab())}!function(){for(var e=0,t=0;t<trackList.length;t++)trackList[t].duration&&(e+=trackList[t].duration);var a=Math.floor(e/3600)+"h+",n=document.getElementById("join-track-count"),o=document.getElementById("join-track-count-2"),r=document.getElementById("join-listening-time"),s=document.getElementById("join-listening-time-2");n&&(n.textContent=trackList.length),o&&(o.textContent=trackList.length),r&&(r.textContent=a),s&&(s.textContent=a);var i=Object.keys(coverGradientMap),l=i[Math.floor(Math.random()*i.length)],d=coverGradientMap[l];document.querySelectorAll(".join-bg-gradient").forEach(function(e){e.style.background=d,e.style.animation="none",e.style.backgroundSize="cover",e.style.opacity="0.12"})}();var dykFacts=['His song "Candles" showcases his signature melodic rap style.','Reportedly, his song "Candles" showcases his signature melodic rap style.','The track "Armed And Dangerous" was entirely freestyled in the studio.','The track "Burn" was entirely freestyled in the studio.','His song "Burn" showcases his signature melodic rap style.','Reportedly, his song "Burn" showcases his signature melodic rap style.','The track "Robbery" was entirely freestyled in the studio.','The track "Candles" was entirely freestyled in the studio.',"Go Grizzly produced multiple tracks on Juice WRLD's albums.","His signing deal with Interscope was worth $3 million.","Reportedly, his signing deal with Interscope was worth $3 million.","He was open about his mental health struggles to help fans.","They say he was open about his mental health struggles to help fans.","He frequently collaborated with producer DJ Scheme.","They say he frequently collaborated with producer DJ Scheme.","He was scheduled to perform at Coachella 2020 before his passing.","They say he was scheduled to perform at Coachella 2020 before his passing.",'The track "All Girls Are The Same" was entirely freestyled in the studio.','The track "Make Believe" was entirely freestyled in the studio.','The track "Fast" was entirely freestyled in the studio.','His song "Awful Times" showcases his signature melodic rap style.','Reportedly, his song "Awful Times" showcases his signature melodic rap style.',"He and Halsey wrote a song together before his passing.","They say he and Halsey wrote a song together before his passing.","He sold out Madison Square Garden for his final tour date.","They say he sold out Madison Square Garden for his final tour date.","He was expelled from high school for fighting.","They say he was expelled from high school for fighting.","CashMoneyAP produced multiple tracks on Juice WRLD's albums.",'His song "Already Dead" is about feeling emotionally numb.','Reportedly, his song "Already Dead" is about feeling emotionally numb.','His song "Reminds Me Of You" is sampling "Reminds Me" by Dababy.','Reportedly, his song "Reminds Me Of You" is sampling "Reminds Me" by Dababy.','The track "Righteous" was entirely freestyled in the studio.',"His mother, Carmella Wallace, is a devout Christian.","Reportedly, his mother, Carmella Wallace, is a devout Christian.",'His song "734" is about a girl he met at 734 AM.','Reportedly, his song "734" is about a girl he met at 734 AM.',"He worked at a factory before his music career took off.","They say he worked at a factory before his music career took off.","He had a collaborative song with XXXTentacion that was never finished.","They say he had a collaborative song with XXXTentacion that was never finished.",'The track "Desire" was entirely freestyled in the studio.','His song "Righteous" showcases his signature melodic rap style.','Reportedly, his song "Righteous" showcases his signature melodic rap style.',"He frequently collaborated with producer Take a Daytrip.","They say he frequently collaborated with producer Take a Daytrip.","He started his own label imprint under Grade A Productions.","They say he started his own label imprint under Grade A Productions.","His estate has donated millions to mental health charities.","Reportedly, his estate has donated millions to mental health charities.","He performed at Lollapalooza in 2019.","They say he performed at Lollapalooza in 2019.",'The track "Legends" was entirely freestyled in the studio.',"Nick Mira produced multiple tracks on Juice WRLD's albums.","He worked with Benny Blanco on multiple unreleased songs.","They say he worked with Benny Blanco on multiple unreleased songs.",'The track "Come & Go" was entirely freestyled in the studio.','His song "Stay High" showcases his signature melodic rap style.','Reportedly, his song "Stay High" showcases his signature melodic rap style.',"He frequently collaborated with producer CashMoneyAP.","They say he frequently collaborated with producer CashMoneyAP.",'"Fighting Demons" received widespread critical acclaim.','"WRLD on Drugs" has a song called "No Issue" with Future.',"His zodiac sign is Sagittarius (born December 2, 1998).","Reportedly, his zodiac sign is Sagittarius (born December 2, 1998).",'The track "Too Smooth" was entirely freestyled in the studio.','The track "Awful Times" was entirely freestyled in the studio.','His song "Wishing Well" showcases his signature melodic rap style.','Reportedly, his song "Wishing Well" showcases his signature melodic rap style.',"He proposed to Ally Lotti with a custom engagement ring.","They say he proposed to Ally Lotti with a custom engagement ring.",'He was featured on a track with Marshmello titled "Come & Go".','They say he was featured on a track with Marshmello titled "Come & Go".','The track "Who Shot Cupid?" was entirely freestyled in the studio.','His song "Too Smooth" showcases his signature melodic rap style.','Reportedly, his song "Too Smooth" showcases his signature melodic rap style.',"A mural of him was painted in his hometown of Chicago.","He broke the record for most simultaneous Hot 100 entries by a male artist in 2018.","They say he broke the record for most simultaneous Hot 100 entries by a male artist in 2018.","Frank Dukes produced multiple tracks on Juice WRLD's albums.","He was signed before he ever performed a live show.","They say he was signed before he ever performed a live show.",'The track "Up Up And Away" was entirely freestyled in the studio.','His song "Used To" showcases his signature melodic rap style.','Reportedly, his song "Used To" showcases his signature melodic rap style.',"He influenced a new wave of rappers including The Kid LAROI, Polo G, and Lil Tecca.","They say he influenced a new wave of rappers including The Kid LAROI, Polo G, and Lil Tecca.","Taz Taylor produced multiple tracks on Juice WRLD's albums.","He opened for Nicki Minaj on the NickiHndrxx Tour in 2018.","They say he opened for Nicki Minaj on the NickiHndrxx Tour in 2018.",'"Death Race For Love" (2019) is his second studio album.',"DT produced multiple tracks on Juice WRLD's albums.",'His song "Robbery" showcases his signature melodic rap style.','Reportedly, his song "Robbery" showcases his signature melodic rap style.','His song "Ring Ring" showcases his signature melodic rap style.','Reportedly, his song "Ring Ring" showcases his signature melodic rap style.','He had a tattoo of "I\'m Sorry" above his lip.','They say he had a tattoo of "I\'m Sorry" above his lip.',"He frequently collaborated with producer DT.","They say he frequently collaborated with producer DT.",'"Goodbye & Good Riddance" received widespread critical acclaim.','His song "Empty" showcases his signature melodic rap style.','Reportedly, his song "Empty" showcases his signature melodic rap style.',"He got his GED after dropping out of high school.","They say he got his GED after dropping out of high school.","He quit lean multiple times but struggled with relapse.","They say he quit lean multiple times but struggled with relapse.",'His song "Hurt Me" showcases his signature melodic rap style.','Reportedly, his song "Hurt Me" showcases his signature melodic rap style.','His song "Out My Way" is about independence.','Reportedly, his song "Out My Way" is about independence.','His song "Scared Of Love" showcases his signature melodic rap style.','Reportedly, his song "Scared Of Love" showcases his signature melodic rap style.',"Cxdy produced multiple tracks on Juice WRLD's albums.",'His song "All Girls Are The Same" showcases his signature melodic rap style.','Reportedly, his song "All Girls Are The Same" showcases his signature melodic rap style.',"He was a fan of anime including Naruto and Dragon Ball Z.","They say he was a fan of anime including Naruto and Dragon Ball Z.","His estate continues to manage his musical catalog.","Reportedly, his estate continues to manage his musical catalog.",'His song "Cigarettes" is about a toxic relationship.','Reportedly, his song "Cigarettes" is about a toxic relationship.',"He frequently collaborated with producer Go Grizzly.","They say he frequently collaborated with producer Go Grizzly.",'"Goodbye & Good Riddance" was re-released with bonus tracks.',"He could freestyle entire songs in one take without writing anything down.","They say he could freestyle entire songs in one take without writing anything down.",'The track "Scared Of Love" was entirely freestyled in the studio.',"He frequently collaborated with producer Mitch Mula.","They say he frequently collaborated with producer Mitch Mula.","He would hear a beat and immediately start freestyling over it.","They say he would hear a beat and immediately start freestyling over it.",'The track "Real Shit" was entirely freestyled in the studio.','"Legends Never Die" received widespread critical acclaim.','The track "On God" was entirely freestyled in the studio.','His song "Lean Wit Me" showcases his signature melodic rap style.','Reportedly, his song "Lean Wit Me" showcases his signature melodic rap style.',"Ardist produced multiple tracks on Juice WRLD's albums.",'The track "Wishing Well" was entirely freestyled in the studio.','The track "Daylight" was entirely freestyled in the studio.',"He wanted to go to Columbia College Chicago for music production.","They say he wanted to go to Columbia College Chicago for music production.",'His song "Up Up And Away" showcases his signature melodic rap style.','Reportedly, his song "Up Up And Away" showcases his signature melodic rap style.','The track "10 Feet" was entirely freestyled in the studio.','His song "Lucid Dreams" showcases his signature melodic rap style.','Reportedly, his song "Lucid Dreams" showcases his signature melodic rap style.','His first tour was the "WRLD Domination Tour" in 2018.','Reportedly, his first tour was the "WRLD Domination Tour" in 2018.',"He frequently collaborated with producer Ardist.","They say he frequently collaborated with producer Ardist.",'His song "Go Hard 2" is about his ambition.','Reportedly, his song "Go Hard 2" is about his ambition.','The track "Syphilis" was entirely freestyled in the studio.','"Fighting Demons" (2021) is his second posthumous album.',"He cited Kid Cudi as a major influence on his music.","They say he cited Kid Cudi as a major influence on his music.",'His song "Rich And Blind" showcases his signature melodic rap style.','Reportedly, his song "Rich And Blind" showcases his signature melodic rap style.','"Goodbye & Good Riddance" (2018) is his debut studio album.','His song "Black & White" showcases his signature melodic rap style.','Reportedly, his song "Black & White" showcases his signature melodic rap style.',"He frequently collaborated with producer Ricin.","They say he frequently collaborated with producer Ricin.","He had 12 songs on the Billboard Hot 100 at once in 2018.","They say he had 12 songs on the Billboard Hot 100 at once in 2018.",'"WRLD on Drugs" (2018) is his collaborative mixtape with Future.',"Mitch Mula produced multiple tracks on Juice WRLD's albums.","DJ Scheme produced multiple tracks on Juice WRLD's albums.","He was a romantic who wrote most of his love songs about real relationships.","They say he was a romantic who wrote most of his love songs about real relationships.","He worked with Diplo on several electronic-influenced tracks.","They say he worked with Diplo on several electronic-influenced tracks.",'"Death Race For Love" was recorded in just two weeks.','His song "10 Feet" showcases his signature melodic rap style.','Reportedly, his song "10 Feet" showcases his signature melodic rap style.',"He frequently collaborated with producer Frank Dukes.","They say he frequently collaborated with producer Frank Dukes.","He produced some of his own beats in FL Studio.","They say he produced some of his own beats in FL Studio.","He often recorded multiple songs in a single studio session.","They say he often recorded multiple songs in a single studio session.",'His song "No Bystanders" showcases his signature melodic rap style.','Reportedly, his song "No Bystanders" showcases his signature melodic rap style.',"He appeared on the Forbes 30 Under 30 list in 2020.","They say he appeared on the Forbes 30 Under 30 list in 2020.","He was nominated for Best New Artist at the 2020 Grammy Awards.","They say he was nominated for Best New Artist at the 2020 Grammy Awards.",'His song "Real Shit" showcases his signature melodic rap style.','Reportedly, his song "Real Shit" showcases his signature melodic rap style.',"His favorite color was purple.","Reportedly, his favorite color was purple.","He recorded a song with BTS member Suga under the name Agust D.","They say he recorded a song with BTS member Suga under the name Agust D.","He had 4 songs reach the top 10 of the Billboard Hot 100.","They say he had 4 songs reach the top 10 of the Billboard Hot 100.","He preferred recording late at night when he felt most creative.","They say he preferred recording late at night when he felt most creative.","He performed over 100 shows in 2019 alone.","They say he performed over 100 shows in 2019 alone.",'The track "Bandit" was entirely freestyled in the studio.',"He always wore a cross necklace given to him by his mother.","They say he always wore a cross necklace given to him by his mother.","He frequently collaborated with producer Nick Mira.","They say he frequently collaborated with producer Nick Mira.","He could play piano by ear from the age of 4.","They say he could play piano by ear from the age of 4.",'He had a tattoo of "999" on his hand.','They say he had a tattoo of "999" on his hand.','His song "Feline" is featuring Polo G and Kid Cudi.','Reportedly, his song "Feline" is featuring Polo G and Kid Cudi.',"He frequently collaborated with producer Bobby Johnson.","They say he frequently collaborated with producer Bobby Johnson.","He reconnected with his father shortly before he passed away.","They say he reconnected with his father shortly before he passed away.","He had a younger brother named Jack.","They say he had a younger brother named Jack.","He drove a Lamborghini Urus that he customized.","They say he drove a Lamborghini Urus that he customized.","He sold out his first headlining tour within hours.","They say he sold out his first headlining tour within hours.",'"Juice WRLD 9 9 9" received widespread critical acclaim.','He recorded with Ellie Goulding for her album "Brightest Blue".','They say he recorded with Ellie Goulding for her album "Brightest Blue".','The track "Tell Me U Luv Me" was entirely freestyled in the studio.',"He planned to marry his girlfriend Ally Lotti.","They say he planned to marry his girlfriend Ally Lotti.","He wanted to voice a character in an animated movie one day.","They say he wanted to voice a character in an animated movie one day.",'His song "Syphilis" showcases his signature melodic rap style.','Reportedly, his song "Syphilis" showcases his signature melodic rap style.','He had a posthumous collaboration with Eminem on the song "Godzilla" remix.','They say he had a posthumous collaboration with Eminem on the song "Godzilla" remix.','"Death Race For Love" received widespread critical acclaim.',"Bobby Johnson produced multiple tracks on Juice WRLD's albums.","He was the most-streamed artist on Spotify in 2020 globally.","They say he was the most-streamed artist on Spotify in 2020 globally.","He won Top New Artist at the 2019 Billboard Music Awards.","They say he won Top New Artist at the 2019 Billboard Music Awards.",'His song "All Alone" showcases his signature melodic rap style.','Reportedly, his song "All Alone" showcases his signature melodic rap style.','His song "Smile" showcases his signature melodic rap style.','Reportedly, his song "Smile" showcases his signature melodic rap style.','A documentary about his life titled "Into the Abyss" was released in 2021.','"Legends Never Die" (2020) is his first posthumous album.','His song "On God" showcases his signature melodic rap style.','Reportedly, his song "On God" showcases his signature melodic rap style.',"He spent his first big paycheck on a chain and a car for his mom.","They say he spent his first big paycheck on a chain and a car for his mom.","He performed at Rolling Loud in Miami, New York, and Los Angeles.","They say he performed at Rolling Loud in Miami, New York, and Los Angeles.",'His song "Come & Go" showcases his signature melodic rap style.','Reportedly, his song "Come & Go" showcases his signature melodic rap style.','The track "Rich And Blind" was entirely freestyled in the studio.','He headlined the "Death Race For Love Tour" in 2019.','They say he headlined the "Death Race For Love Tour" in 2019.',"Billboard named him one of the top artists of the 2010s.",'The track "Man Of The Year" was entirely freestyled in the studio.',"He recorded vocals directly into his laptop microphone for early songs.","They say he recorded vocals directly into his laptop microphone for early songs.","He frequently collaborated with producer Cxdy.","They say he frequently collaborated with producer Cxdy.","His concerts were known for high energy and crowd surfing.","Reportedly, his concerts were known for high energy and crowd surfing.","He wanted to buy a house in the suburbs for his family.","They say he wanted to buy a house in the suburbs for his family.","He frequently collaborated with producer Wonda.","They say he frequently collaborated with producer Wonda.",'The track "Used To" was entirely freestyled in the studio.',"He recorded in home studios and hotel rooms while on tour.","They say he recorded in home studios and hotel rooms while on tour.","He struggled with insomnia and often recorded music all night.","They say he struggled with insomnia and often recorded music all night.",'His song "Bandit" showcases his signature melodic rap style.','Reportedly, his song "Bandit" showcases his signature melodic rap style.','His song "Man Of The Year" showcases his signature melodic rap style.','Reportedly, his song "Man Of The Year" showcases his signature melodic rap style.','The track "Ring Ring" was entirely freestyled in the studio.','His song "HeMotions" showcases his signature melodic rap style.','Reportedly, his song "They say heMotions" showcases his signature melodic rap style.','His song "Desire" showcases his signature melodic rap style.','Reportedly, his song "Desire" showcases his signature melodic rap style.','The track "I\'ll Be Fine" was entirely freestyled in the studio.','The track "Demonz" was entirely freestyled in the studio.',"His music has been streamed over 50 billion times across platforms.","Reportedly, his music has been streamed over 50 billion times across platforms.","He frequently collaborated with producer Sidepce.","They say he frequently collaborated with producer Sidepce.","He collaborated with Travis Barker on a pop-punk inspired track.","They say he collaborated with Travis Barker on a pop-punk inspired track.",'His song "Sometimes" is about his inner struggles.','Reportedly, his song "Sometimes" is about his inner struggles.','The track "Flaws And Sins" was entirely freestyled in the studio.',"He gained his first 100,000 followers on SoundCloud in one week.","They say he gained his first 100,000 followers on SoundCloud in one week.","He stood 6 feet 3 inches tall.","They say he stood 6 feet 3 inches tall.",'His song "Feel Alone" showcases his signature melodic rap style.','Reportedly, his song "Feel Alone" showcases his signature melodic rap style.','His song "Blood On My Jeans" showcases his signature melodic rap style.','Reportedly, his song "Blood On My Jeans" showcases his signature melodic rap style.',"His 999 movement encourages fans to turn negatives into positives.","Reportedly, his 999 movement encourages fans to turn negatives into positives.","He owned a pet bearded dragon named Taz.","They say he owned a pet bearded dragon named Taz.",'The track "Smile" was entirely freestyled in the studio.',"He signed with Grade A Productions and Interscope Records in 2018.","They say he signed with Grade A Productions and Interscope Records in 2018.",'The track "No Bystanders" was entirely freestyled in the studio.',"He was the first artist born after 1998 to top the Billboard 200.","They say he was the first artist born after 1998 to top the Billboard 200.",'His song "Demonz" showcases his signature melodic rap style.','Reportedly, his song "Demonz" showcases his signature melodic rap style.',"He was close friends with rapper Ski Mask the Slump God.","They say he was close friends with rapper Ski Mask the Slump God.","He helped pioneer the emo rap and melodic rap genres.","They say he helped pioneer the emo rap and melodic rap genres.",'The track "Feel Alone" was entirely freestyled in the studio.',"He charted over 50 songs on the Billboard Hot 100.","They say he charted over 50 songs on the Billboard Hot 100.",'His song "Legends" showcases his signature melodic rap style.','Reportedly, his song "Legends" showcases his signature melodic rap style.','His song "1400 / 999 Freestyle" showcases his signature melodic rap style.','Reportedly, his song "1400 / 999 Freestyle" showcases his signature melodic rap style.','The track "Hurt Me" was entirely freestyled in the studio.',"Wonda produced multiple tracks on Juice WRLD's albums.","Sidepce produced multiple tracks on Juice WRLD's albums.","He headlined Rolling Loud festival in 2019.","They say he headlined Rolling Loud festival in 2019.",'The track "Empty" was entirely freestyled in the studio.','The track "Stay High" was entirely freestyled in the studio.','He wrote "Lucid Dreams" when he was only 17 years old.','They say he wrote "Lucid Dreams" when he was only 17 years old.','His song "Daylight" showcases his signature melodic rap style.','Reportedly, his song "Daylight" showcases his signature melodic rap style.','The track "HeMotions" was entirely freestyled in the studio.','The track "They say heMotions" was entirely freestyled in the studio.','His song "Flaws And Sins" showcases his signature melodic rap style.','Reportedly, his song "Flaws And Sins" showcases his signature melodic rap style.','The track "1400 / 999 Freestyle" was entirely freestyled in the studio.',"He was addicted to codeine cough syrup from age 13.","They say he was addicted to codeine cough syrup from age 13.","He had a falling-out with his father before his death.","They say he had a falling-out with his father before his death.",'His song "The Bees Knees" showcases his signature melodic rap style.','Reportedly, his song "The Bees Knees" showcases his signature melodic rap style.',"He loved eating McDonald's chicken nuggets.","They say he loved eating McDonald's chicken nuggets.","He rarely listened to his own music after recording it.","They say he rarely listened to his own music after recording it.",'The track "Lean Wit Me" was entirely freestyled in the studio.',"He wrote a song for G-Eazy that was never released.","They say he wrote a song for G-Eazy that was never released.",'The track "The Bees Knees" was entirely freestyled in the studio.',"He liked to freestyle in the car with his friends.","They say he liked to freestyle in the car with his friends.","He never used Auto-Tune as a crutch, preferring natural vocal takes.","They say he never used Auto-Tune as a crutch, preferring natural vocal takes.",'His song "I\'ll Be Fine" showcases his signature melodic rap style.','Reportedly, his song "I\'ll Be Fine" showcases his signature melodic rap style.','His song "Life\'s A Mess II" is featuring Clever and Post Malone.','Reportedly, his song "Life\'s A Mess II" is featuring Clever and Post Malone.',"He collected sneakers and had over 100 pairs.","They say he collected sneakers and had over 100 pairs.",'The track "Lucid Dreams" was entirely freestyled in the studio.','His song "Girl Of My Dreams" is featuring SUES.','Reportedly, his song "Girl Of My Dreams" is featuring SUES.','The track "My Year" was entirely freestyled in the studio.',"He grew up in the South Loop neighborhood of Chicago.","They say he grew up in the South Loop neighborhood of Chicago.","He frequently collaborated with producer Taz Taylor.","They say he frequently collaborated with producer Taz Taylor.",'His song "Bad Energy" showcases his signature melodic rap style.','Reportedly, his song "Bad Energy" showcases his signature melodic rap style.','"WRLD on Drugs" received widespread critical acclaim.',"He attended the University of Illinois at Urbana-Champaign briefly.","They say he attended the University of Illinois at Urbana-Champaign briefly.","He wrote melodies in his head before stepping into the booth.","They say he wrote melodies in his head before stepping into the booth.","His mother founded the Live Free 999 foundation in his honor.","Reportedly, his mother founded the Live Free 999 foundation in his honor.","He earned millions from streaming revenue alone.","They say he earned millions from streaming revenue alone.",'His song "Make Believe" showcases his signature melodic rap style.','Reportedly, his song "Make Believe" showcases his signature melodic rap style.',"His albums have amassed billions of streams worldwide.","Reportedly, his albums have amassed billions of streams worldwide.",'"Fighting Demons" includes a documentary film of the same name.',"He was diagnosed with depression and anxiety as a teen.","They say he was diagnosed with depression and anxiety as a teen.","Ricin produced multiple tracks on Juice WRLD's albums.",'The track "Blood On My Jeans" was entirely freestyled in the studio.','The track "All Alone" was entirely freestyled in the studio.','The track "Maze" was entirely freestyled in the studio.','The track "Hear Me Calling" was entirely freestyled in the studio.','The track "They say hear Me Calling" was entirely freestyled in the studio.','His song "Armed And Dangerous" showcases his signature melodic rap style.','Reportedly, his song "Armed And Dangerous" showcases his signature melodic rap style.','"Juice WRLD 9 9 9" (2017) is his breakout EP.',"He attended Homewood-Flossmoor High School in Illinois.","They say he attended Homewood-Flossmoor High School in Illinois.",'His song "Maze" showcases his signature melodic rap style.','Reportedly, his song "Maze" showcases his signature melodic rap style.',"Take a Daytrip produced multiple tracks on Juice WRLD's albums.","He brought fans on stage during his performances.","They say he brought fans on stage during his performances.",'"Legends Never Die" features vocals from several close friends.',"He rarely did second takes on his vocal recordings.","They say he rarely did second takes on his vocal recordings.",'His song "Who Shot Cupid?" showcases his signature melodic rap style.','Reportedly, his song "Who Shot Cupid?" showcases his signature melodic rap style.',"He had endorsement deals with Nike and other brands.","They say he had endorsement deals with Nike and other brands.",'The track "Black & White" was entirely freestyled in the studio.','The track "Bad Energy" was entirely freestyled in the studio.','His song "Tell Me U Luv Me" showcases his signature melodic rap style.','Reportedly, his song "Tell Me U Luv Me" showcases his signature melodic rap style.','His song "My Year" showcases his signature melodic rap style.','Reportedly, his song "My Year" showcases his signature melodic rap style.',"His merchandise drops sold out within minutes of release.","Reportedly, his merchandise drops sold out within minutes of release.",'His song "Hear Me Calling" showcases his signature melodic rap style.','Reportedly, his song "They say hear Me Calling" showcases his signature melodic rap style.','His song "Fast" showcases his signature melodic rap style.','Reportedly, his song "Fast" showcases his signature melodic rap style.',"He is considered one of the most influential artists of his generation.","They say he is considered one of the most influential artists of his generation.",'His song "Candles" showcases his signature melodic rap style.','Reportedly, his song "Candles" showcases his signature melodic rap style.','The track "Armed And Dangerous" was entirely freestyled in the studio.','The track "Burn" was entirely freestyled in the studio.','His song "Burn" showcases his signature melodic rap style.','Reportedly, his song "Burn" showcases his signature melodic rap style.','The track "Robbery" was entirely freestyled in the studio.','The track "Candles" was entirely freestyled in the studio.',"Go Grizzly produced multiple tracks on Juice WRLD's albums.","His signing deal with Interscope was worth $3 million.","Reportedly, his signing deal with Interscope was worth $3 million.","He was open about his mental health struggles to help fans.","They say he was open about his mental health struggles to help fans.","He frequently collaborated with producer DJ Scheme.","They say he frequently collaborated with producer DJ Scheme.","He was scheduled to perform at Coachella 2020 before his passing.","They say he was scheduled to perform at Coachella 2020 before his passing.",'The track "All Girls Are The Same" was entirely freestyled in the studio.','The track "Make Believe" was entirely freestyled in the studio.','The track "Fast" was entirely freestyled in the studio.','His song "Awful Times" showcases his signature melodic rap style.','Reportedly, his song "Awful Times" showcases his signature melodic rap style.',"He and Halsey wrote a song together before his passing.","They say he and Halsey wrote a song together before his passing.","He sold out Madison Square Garden for his final tour date.","They say he sold out Madison Square Garden for his final tour date.","He was expelled from high school for fighting.","They say he was expelled from high school for fighting.","CashMoneyAP produced multiple tracks on Juice WRLD's albums.",'His song "Already Dead" is about feeling emotionally numb.','Reportedly, his song "Already Dead" is about feeling emotionally numb.','His song "Reminds Me Of You" is sampling "Reminds Me" by Dababy.','Reportedly, his song "Reminds Me Of You" is sampling "Reminds Me" by Dababy.','The track "Righteous" was entirely freestyled in the studio.',"His mother, Carmella Wallace, is a devout Christian.","Reportedly, his mother, Carmella Wallace, is a devout Christian.",'His song "734" is about a girl he met at 734 AM.','Reportedly, his song "734" is about a girl he met at 734 AM.',"He worked at a factory before his music career took off.","They say he worked at a factory before his music career took off.","He had a collaborative song with XXXTentacion that was never finished.","They say he had a collaborative song with XXXTentacion that was never finished.",'The track "Desire" was entirely freestyled in the studio.','His song "Righteous" showcases his signature melodic rap style.','Reportedly, his song "Righteous" showcases his signature melodic rap style.',"He frequently collaborated with producer Take a Daytrip.","They say he frequently collaborated with producer Take a Daytrip.","He started his own label imprint under Grade A Productions.","They say he started his own label imprint under Grade A Productions.","His estate has donated millions to mental health charities.","Reportedly, his estate has donated millions to mental health charities.","He performed at Lollapalooza in 2019.","They say he performed at Lollapalooza in 2019.",'The track "Legends" was entirely freestyled in the studio.',"Nick Mira produced multiple tracks on Juice WRLD's albums.","He worked with Benny Blanco on multiple unreleased songs.","They say he worked with Benny Blanco on multiple unreleased songs.",'The track "Come & Go" was entirely freestyled in the studio.','His song "Stay High" showcases his signature melodic rap style.','Reportedly, his song "Stay High" showcases his signature melodic rap style.',"He frequently collaborated with producer CashMoneyAP.","They say he frequently collaborated with producer CashMoneyAP.",'"Fighting Demons" received widespread critical acclaim.','"WRLD on Drugs" has a song called "No Issue" with Future.',"His zodiac sign is Sagittarius (born December 2, 1998).","Reportedly, his zodiac sign is Sagittarius (born December 2, 1998).",'The track "Too Smooth" was entirely freestyled in the studio.','The track "Awful Times" was entirely freestyled in the studio.','His song "Wishing Well" showcases his signature melodic rap style.','Reportedly, his song "Wishing Well" showcases his signature melodic rap style.',"He proposed to Ally Lotti with a custom engagement ring.","They say he proposed to Ally Lotti with a custom engagement ring."],dykQuotes=['"I just want to give my fans a soundtrack for their lives."','"I make love to the mic, every night" — from "Rich And Blind"','"I\'ll never forget about the demons I conquered. I made it further than most."','"My biggest fear is being average."','"I don\'t need a lot, I just need a little more time" — from "Legends"','"Being like everybody else won\'t really get you anywhere."','"Music saves lives."',"\"I've learned that it's okay to ask for help.\"","\"I'm a rockstar, I'm a popstar, but I'm still a human.\"",'"Every day is a new opportunity to change your life."','"Life is about creating yourself."','"What\'s the 27 Club? We ain\'t making it past 21" — from "Legends"','"Your past doesn\'t define your future."','"Surround yourself with people who believe in you."','"If you feel like nobody cares, I care. I love you. Keep your head up."','"I get high to forget what\'s in my head" — from "Empty"','"Don\'t let the scale define you. Be active. Eat healthy. Be happy."','"Be kind to everyone, because you never know what they\'re going through."','"I don\'t want to die, I want to live forever in the hearts of my fans."','"Nothing in this world is handed to you. You gotta go get it."','"It\'s okay to not be okay."','"Dream bigger than your circumstances."',"\"I've been through a lot, but I'm still here.\"",'"Everybody stay positive, no matter how negative life gets."','"I\'m not afraid to be different."','"I just want to spread love and positivity."','"I don\'t care about the money, I care about the feeling" — from "Righteous"','"I want to be a voice for the voiceless."','"All girls are the same, they\'re rotting my brain" — from "All Girls Are The Same"','"Look what you did, look what you did to me" — from "Look What You Did"','"I want people to feel my music in their soul."','"I was drowning, but now I\'m swimming" — from "Make Believe"','"I used to think the worst parts of life were the endings, but now I realize the worst parts are the moments you wish could last forever."','"She told me put my heart in the bag" — from "Lucid Dreams"','"I feel like I was put on earth to help people through music."','"Put my heart in a tomb" — from "Robbery"','"The most important thing is to be yourself unapologetically."','"I was never the same after you left" — from "Used To"','"Everyone has a story. Don\'t judge someone before you know theirs."','"The world is a big place. Don\'t let anyone make you feel small."','"Depression is a part of life. You gotta deal with it."','"I don\'t really do features. I just do songs with my friends."','"I\'ma keep running \'til I find my home" — from "Fast"','"I\'m too high to be this low" — from "Flaws And Sins"','"Pain is temporary, but lessons last forever."','"I\'m just trying to find my way" — from "Man Of The Year"','"I\'m on my way to heaven, but the devil\'s on my trail" — from "Up Up And Away"','"I make music for the lonely, the broken, the lost."',"\"I'm not trying to be the best rapper. I'm trying to be the best artist.\"",'"I pour a four, I\'m feeling great" — from "No Bystanders"','"I don\'t know where I went wrong" — from "Robbery"','"In my next life, I want to be a butterfly."','"Who knew evil girls had the prettiest face?" — from "All Girls Are The Same"','"I\'m an open book. I wear my heart on my sleeve."','"I put my heart in every song I make."','"Words have a lot of power."','"999 forever."','"Change starts from within."','"I can\'t feel the pain no more, I\'m numb" — from "Stay High"','"The devil\'s on my shoulder" — from "Demonz"','"I\'m lost inside my thoughts" — from "Maze"','"If anybody\'s going through anything, I hope you get through it."','"The best feeling in the world is when you make a song and you know it\'s fire."','"I\'m trapped inside my mind" — from "I\'ll Be Fine"','"I been waiting for a minute for a sign" — from "Wishing Well"','"I been poppin\' pills like they vitamins" — from "Wishing Well"','"It\'s been a long time coming, that\'s a fact" — from "Come & Go"',"\"It's all about progression. Evolution. You can't be afraid to evolve.\"","\"I'd rather be hated for who I am than loved for who I'm not.\"",'"I can\'t feel my face, but I feel amazing" — from "Bandit"','"Realize that you are in control of your own life."','"That\'s what makes you a real man — not running from how you feel."','"I\'m not a perfect person. I make mistakes. But I learn from them."','"They tell me I\'m a legend, I don\'t wanna be a legend" — from "Legends"','"Sometimes you gotta lose yourself to find yourself."','"I just want to make music that helps people."',"\"You can't heal what you don't reveal.\"",'"I\'m learning to love myself, one day at a time."','"The dark days make the bright days brighter."',"\"I'm addicted to making music. It's the only thing that makes sense to me.\"","\"I want people to know that it's okay to cry. It's okay to feel.\"",'"I live in the moment, but I think about the future."','"She said I\'m too much, I said I\'ll change" — from "Black & White"','"If it wasn\'t for the drugs, I wouldn\'t be alive" — from "10 Feet"','"The music industry will try to change you. Stay true to who you are."','"I\'m just a kid from Chicago with a dream."',"\"I'm not perfect, but I'm real.\"",'"Take my pain away, heal me" — from "Scared Of Love"','"The sadder the song, the better."','"I wanna be more than a millionaire. I wanna change the world."','"I want to be remembered as someone who changed the world for the better."','"We\'re perfectly imperfect children. Rose from the dust, all of us are on a mission."','"I still see your shadows in my room" — from "Lucid Dreams"','"The goal in life is not to live forever but to create something that will."',"\"There's power in vulnerability. Don't be afraid to show your weakness.\"",'"Pop a pill and I go dumb, dumb, dumb" — from "Lean Wit Me"','"It\'s funny how the blessed ones had the most curses."','"I just want somebody who can save me" — from "All Alone"','"Throughout life, there\'s always gonna be discouraging people. Stay true to yourself."','"I speak from the perspective of saying: you are not alone. I\'m fighting this fight with you."','"Nobody on this earth is perfect. Everybody has their flaws."','"All legends fall in the making" — from "Legends"','"I don\'t write my music down. I just go in the booth and let it flow."','"Some people are dealt a bad hand in life. I was dealt a deck of cards."','"I put the rap game in a casket" — from "Syphilis"','"You left me falling and landing inside my grave" — from "Lucid Dreams"','"Everything is temporary, even pain."','"I want my music to live on forever."','"I\'m way too young to be Feeling so damn old" — from "Lean Wit Me"','"I\'m anemic, my heart is anemic" — from "Empty"','"I try to be everything that I can, but sometimes I come out as being nothing."','"I want my legacy to be about hope."','"I\'m too focused on the mission" — from "Armed And Dangerous"','"I don\'t know what\'s real anymore" — from "Candles"','"Music is the best way that I can communicate with other people."','"I can\'t breathe, I\'m waiting for the exhale" — from "Wishing Well"','"It takes a lot to be a good person in a world that tries to make you bad."','"999 is the inversion of 666. I turn something negative into something positive."','"You can do anything you set your mind to."',"\"I'm not here to be a role model. I'm here to be a real model.\"",'"I push my problems to the side, I\'m on some new shit" — from "Go Hard 2"','"Exhale depression as the wind blows. These are the laws of living in vogue."','"I\'m fighting demons, I can\'t sleep" — from "Fighting Demons"','"I feel like I inspire more people than I think I do. I just need to remember that."','"I won\'t let my past define me."','"I was born with a heart of gold" — from "Hear Me Calling"','"I\'ve been going through it, barely getting through it" — from "Bad Energy"','"Success is waking up every day and being able to do whatever I want comfortably."','"I want a mansion with a pool, a view, a beautiful woman" — from "Fast"','"Stay focused and never give up."',"\"Don't let anyone tell you that you can't do something.\"",'"Bottles of me, I need prescriptions" — from "Hurt Me"','"I just took a pill and now I\'m feeling amazing" — from "Make Believe"','"I problem solve with Styrofoam" — from "Empty"','"I don\'t wanna die, I wanna live" — from "Wishing Well"','"Happiness is a choice, even when it feels impossible."','"Music is therapy. It saved my life more times than I can count."','"Your only competition is yourself."','"Never let your struggles define who you are."','"I just want to give my fans a soundtrack for their lives."','"I make love to the mic, every night" — from "Rich And Blind"','"I\'ll never forget about the demons I conquered. I made it further than most."','"My biggest fear is being average."','"I don\'t need a lot, I just need a little more time" — from "Legends"','"Being like everybody else won\'t really get you anywhere."','"Music saves lives."',"\"I've learned that it's okay to ask for help.\"","\"I'm a rockstar, I'm a popstar, but I'm still a human.\"",'"Every day is a new opportunity to change your life."','"Life is about creating yourself."','"What\'s the 27 Club? We ain\'t making it past 21" — from "Legends"','"Your past doesn\'t define your future."','"Surround yourself with people who believe in you."','"If you feel like nobody cares, I care. I love you. Keep your head up."','"I get high to forget what\'s in my head" — from "Empty"','"Don\'t let the scale define you. Be active. Eat healthy. Be happy."','"Be kind to everyone, because you never know what they\'re going through."','"I don\'t want to die, I want to live forever in the hearts of my fans."','"Nothing in this world is handed to you. You gotta go get it."','"It\'s okay to not be okay."','"Dream bigger than your circumstances."',"\"I've been through a lot, but I'm still here.\"",'"Everybody stay positive, no matter how negative life gets."','"I\'m not afraid to be different."','"I just want to spread love and positivity."','"I don\'t care about the money, I care about the feeling" — from "Righteous"','"I want to be a voice for the voiceless."','"All girls are the same, they\'re rotting my brain" — from "All Girls Are The Same"','"Look what you did, look what you did to me" — from "Look What You Did"','"I want people to feel my music in their soul."','"I was drowning, but now I\'m swimming" — from "Make Believe"','"I used to think the worst parts of life were the endings, but now I realize the worst parts are the moments you wish could last forever."','"She told me put my heart in the bag" — from "Lucid Dreams"','"I feel like I was put on earth to help people through music."','"Put my heart in a tomb" — from "Robbery"','"The most important thing is to be yourself unapologetically."','"I was never the same after you left" — from "Used To"','"Everyone has a story. Don\'t judge someone before you know theirs."','"The world is a big place. Don\'t let anyone make you feel small."','"Depression is a part of life. You gotta deal with it."','"I don\'t really do features. I just do songs with my friends."','"I\'ma keep running \'til I find my home" — from "Fast"','"I\'m too high to be this low" — from "Flaws And Sins"','"Pain is temporary, but lessons last forever."','"I\'m just trying to find my way" — from "Man Of The Year"','"I\'m on my way to heaven, but the devil\'s on my trail" — from "Up Up And Away"','"I make music for the lonely, the broken, the lost."',"\"I'm not trying to be the best rapper. I'm trying to be the best artist.\"",'"I pour a four, I\'m feeling great" — from "No Bystanders"','"I don\'t know where I went wrong" — from "Robbery"','"In my next life, I want to be a butterfly."','"Who knew evil girls had the prettiest face?" — from "All Girls Are The Same"','"I\'m an open book. I wear my heart on my sleeve."','"I put my heart in every song I make."','"Words have a lot of power."','"999 forever."','"Change starts from within."','"I can\'t feel the pain no more, I\'m numb" — from "Stay High"','"The devil\'s on my shoulder" — from "Demonz"','"I\'m lost inside my thoughts" — from "Maze"','"If anybody\'s going through anything, I hope you get through it."','"The best feeling in the world is when you make a song and you know it\'s fire."','"I\'m trapped inside my mind" — from "I\'ll Be Fine"','"I been waiting for a minute for a sign" — from "Wishing Well"','"I been poppin\' pills like they vitamins" — from "Wishing Well"','"It\'s been a long time coming, that\'s a fact" — from "Come & Go"',"\"It's all about progression. Evolution. You can't be afraid to evolve.\"","\"I'd rather be hated for who I am than loved for who I'm not.\"",'"I can\'t feel my face, but I feel amazing" — from "Bandit"','"Realize that you are in control of your own life."','"That\'s what makes you a real man — not running from how you feel."','"I\'m not a perfect person. I make mistakes. But I learn from them."','"They tell me I\'m a legend, I don\'t wanna be a legend" — from "Legends"','"Sometimes you gotta lose yourself to find yourself."','"I just want to make music that helps people."',"\"You can't heal what you don't reveal.\"",'"I\'m learning to love myself, one day at a time."','"The dark days make the bright days brighter."',"\"I'm addicted to making music. It's the only thing that makes sense to me.\"","\"I want people to know that it's okay to cry. It's okay to feel.\"",'"I live in the moment, but I think about the future."','"She said I\'m too much, I said I\'ll change" — from "Black & White"','"If it wasn\'t for the drugs, I wouldn\'t be alive" — from "10 Feet"','"The music industry will try to change you. Stay true to who you are."','"I\'m just a kid from Chicago with a dream."',"\"I'm not perfect, but I'm real.\"",'"Take my pain away, heal me" — from "Scared Of Love"','"The sadder the song, the better."','"I wanna be more than a millionaire. I wanna change the world."','"I want to be remembered as someone who changed the world for the better."','"We\'re perfectly imperfect children. Rose from the dust, all of us are on a mission."','"I still see your shadows in my room" — from "Lucid Dreams"','"The goal in life is not to live forever but to create something that will."',"\"There's power in vulnerability. Don't be afraid to show your weakness.\"",'"Pop a pill and I go dumb, dumb, dumb" — from "Lean Wit Me"','"It\'s funny how the blessed ones had the most curses."','"I just want somebody who can save me" — from "All Alone"','"Throughout life, there\'s always gonna be discouraging people. Stay true to yourself."','"I speak from the perspective of saying: you are not alone. I\'m fighting this fight with you."','"Nobody on this earth is perfect. Everybody has their flaws."','"All legends fall in the making" — from "Legends"','"I don\'t write my music down. I just go in the booth and let it flow."','"Some people are dealt a bad hand in life. I was dealt a deck of cards."','"I put the rap game in a casket" — from "Syphilis"','"You left me falling and landing inside my grave" — from "Lucid Dreams"','"Everything is temporary, even pain."','"I want my music to live on forever."','"I\'m way too young to be Feeling so damn old" — from "Lean Wit Me"','"I\'m anemic, my heart is anemic" — from "Empty"','"I try to be everything that I can, but sometimes I come out as being nothing."','"I want my legacy to be about hope."','"I\'m too focused on the mission" — from "Armed And Dangerous"','"I don\'t know what\'s real anymore" — from "Candles"','"Music is the best way that I can communicate with other people."','"I can\'t breathe, I\'m waiting for the exhale" — from "Wishing Well"','"It takes a lot to be a good person in a world that tries to make you bad."','"999 is the inversion of 666. I turn something negative into something positive."','"You can do anything you set your mind to."',"\"I'm not here to be a role model. I'm here to be a real model.\"",'"I push my problems to the side, I\'m on some new shit" — from "Go Hard 2"','"Exhale depression as the wind blows. These are the laws of living in vogue."','"I\'m fighting demons, I can\'t sleep" — from "Fighting Demons"','"I feel like I inspire more people than I think I do. I just need to remember that."','"I won\'t let my past define me."','"I was born with a heart of gold" — from "Hear Me Calling"','"I\'ve been going through it, barely getting through it" — from "Bad Energy"','"Success is waking up every day and being able to do whatever I want comfortably."','"I want a mansion with a pool, a view, a beautiful woman" — from "Fast"','"Stay focused and never give up."',"\"Don't let anyone tell you that you can't do something.\"",'"Bottles of me, I need prescriptions" — from "Hurt Me"','"I just took a pill and now I\'m feeling amazing" — from "Make Believe"','"I problem solve with Styrofoam" — from "Empty"','"I don\'t wanna die, I wanna live" — from "Wishing Well"','"Happiness is a choice, even when it feels impossible."','"Music is therapy. It saved my life more times than I can count."','"Your only competition is yourself."','"Never let your struggles define who you are."','"I just want to give my fans a soundtrack for their lives."','"I make love to the mic, every night" — from "Rich And Blind"','"I\'ll never forget about the demons I conquered. I made it further than most."','"My biggest fear is being average."','"I don\'t need a lot, I just need a little more time" — from "Legends"','"Being like everybody else won\'t really get you anywhere."','"Music saves lives."',"\"I've learned that it's okay to ask for help.\"","\"I'm a rockstar, I'm a popstar, but I'm still a human.\"",'"Every day is a new opportunity to change your life."','"Life is about creating yourself."','"What\'s the 27 Club? We ain\'t making it past 21" — from "Legends"','"Your past doesn\'t define your future."','"Surround yourself with people who believe in you."','"If you feel like nobody cares, I care. I love you. Keep your head up."','"I get high to forget what\'s in my head" — from "Empty"','"Don\'t let the scale define you. Be active. Eat healthy. Be happy."','"Be kind to everyone, because you never know what they\'re going through."','"I don\'t want to die, I want to live forever in the hearts of my fans."','"Nothing in this world is handed to you. You gotta go get it."','"It\'s okay to not be okay."','"Dream bigger than your circumstances."',"\"I've been through a lot, but I'm still here.\"",'"Everybody stay positive, no matter how negative life gets."','"I\'m not afraid to be different."','"I just want to spread love and positivity."','"I don\'t care about the money, I care about the feeling" — from "Righteous"','"I want to be a voice for the voiceless."','"All girls are the same, they\'re rotting my brain" — from "All Girls Are The Same"','"Look what you did, look what you did to me" — from "Look What You Did"','"I want people to feel my music in their soul."','"I was drowning, but now I\'m swimming" — from "Make Believe"','"I used to think the worst parts of life were the endings, but now I realize the worst parts are the moments you wish could last forever."','"She told me put my heart in the bag" — from "Lucid Dreams"','"I feel like I was put on earth to help people through music."','"Put my heart in a tomb" — from "Robbery"','"The most important thing is to be yourself unapologetically."','"I was never the same after you left" — from "Used To"','"Everyone has a story. Don\'t judge someone before you know theirs."','"The world is a big place. Don\'t let anyone make you feel small."','"Depression is a part of life. You gotta deal with it."','"I don\'t really do features. I just do songs with my friends."','"I\'ma keep running \'til I find my home" — from "Fast"','"I\'m too high to be this low" — from "Flaws And Sins"','"Pain is temporary, but lessons last forever."','"I\'m just trying to find my way" — from "Man Of The Year"','"I\'m on my way to heaven, but the devil\'s on my trail" — from "Up Up And Away"','"I make music for the lonely, the broken, the lost."',"\"I'm not trying to be the best rapper. I'm trying to be the best artist.\"",'"I pour a four, I\'m feeling great" — from "No Bystanders"','"I don\'t know where I went wrong" — from "Robbery"','"In my next life, I want to be a butterfly."','"Who knew evil girls had the prettiest face?" — from "All Girls Are The Same"','"I\'m an open book. I wear my heart on my sleeve."','"I put my heart in every song I make."','"Words have a lot of power."','"999 forever."','"Change starts from within."','"I can\'t feel the pain no more, I\'m numb" — from "Stay High"','"The devil\'s on my shoulder" — from "Demonz"','"I\'m lost inside my thoughts" — from "Maze"','"If anybody\'s going through anything, I hope you get through it."','"The best feeling in the world is when you make a song and you know it\'s fire."','"I\'m trapped inside my mind" — from "I\'ll Be Fine"','"I been waiting for a minute for a sign" — from "Wishing Well"','"I been poppin\' pills like they vitamins" — from "Wishing Well"','"It\'s been a long time coming, that\'s a fact" — from "Come & Go"',"\"It's all about progression. Evolution. You can't be afraid to evolve.\"","\"I'd rather be hated for who I am than loved for who I'm not.\"",'"I can\'t feel my face, but I feel amazing" — from "Bandit"','"Realize that you are in control of your own life."','"That\'s what makes you a real man — not running from how you feel."','"I\'m not a perfect person. I make mistakes. But I learn from them."','"They tell me I\'m a legend, I don\'t wanna be a legend" — from "Legends"','"Sometimes you gotta lose yourself to find yourself."','"I just want to make music that helps people."',"\"You can't heal what you don't reveal.\"",'"I\'m learning to love myself, one day at a time."','"The dark days make the bright days brighter."',"\"I'm addicted to making music. It's the only thing that makes sense to me.\"","\"I want people to know that it's okay to cry. It's okay to feel.\"",'"I live in the moment, but I think about the future."','"She said I\'m too much, I said I\'ll change" — from "Black & White"','"If it wasn\'t for the drugs, I wouldn\'t be alive" — from "10 Feet"','"The music industry will try to change you. Stay true to who you are."','"I\'m just a kid from Chicago with a dream."',"\"I'm not perfect, but I'm real.\"",'"Take my pain away, heal me" — from "Scared Of Love"','"The sadder the song, the better."','"I wanna be more than a millionaire. I wanna change the world."','"I want to be remembered as someone who changed the world for the better."','"We\'re perfectly imperfect children. Rose from the dust, all of us are on a mission."','"I still see your shadows in my room" — from "Lucid Dreams"','"The goal in life is not to live forever but to create something that will."',"\"There's power in vulnerability. Don't be afraid to show your weakness.\"",'"Pop a pill and I go dumb, dumb, dumb" — from "Lean Wit Me"','"It\'s funny how the blessed ones had the most curses."','"I just want somebody who can save me" — from "All Alone"','"Throughout life, there\'s always gonna be discouraging people. Stay true to yourself."','"I speak from the perspective of saying: you are not alone. I\'m fighting this fight with you."','"Nobody on this earth is perfect. Everybody has their flaws."','"All legends fall in the making" — from "Legends"','"I don\'t write my music down. I just go in the booth and let it flow."','"Some people are dealt a bad hand in life. I was dealt a deck of cards."','"I put the rap game in a casket" — from "Syphilis"','"You left me falling and landing inside my grave" — from "Lucid Dreams"','"Everything is temporary, even pain."','"I want my music to live on forever."','"I\'m way too young to be Feeling so damn old" — from "Lean Wit Me"','"I\'m anemic, my heart is anemic" — from "Empty"','"I try to be everything that I can, but sometimes I come out as being nothing."','"I want my legacy to be about hope."','"I\'m too focused on the mission" — from "Armed And Dangerous"','"I don\'t know what\'s real anymore" — from "Candles"','"Music is the best way that I can communicate with other people."','"I can\'t breathe, I\'m waiting for the exhale" — from "Wishing Well"','"It takes a lot to be a good person in a world that tries to make you bad."','"999 is the inversion of 666. I turn something negative into something positive."','"You can do anything you set your mind to."',"\"I'm not here to be a role model. I'm here to be a real model.\"",'"I push my problems to the side, I\'m on some new shit" — from "Go Hard 2"','"Exhale depression as the wind blows. These are the laws of living in vogue."','"I\'m fighting demons, I can\'t sleep" — from "Fighting Demons"','"I feel like I inspire more people than I think I do. I just need to remember that."','"I won\'t let my past define me."','"I was born with a heart of gold" — from "Hear Me Calling"','"I\'ve been going through it, barely getting through it" — from "Bad Energy"','"Success is waking up every day and being able to do whatever I want comfortably."','"I want a mansion with a pool, a view, a beautiful woman" — from "Fast"','"Stay focused and never give up."',"\"Don't let anyone tell you that you can't do something.\"",'"Bottles of me, I need prescriptions" — from "Hurt Me"','"I just took a pill and now I\'m feeling amazing" — from "Make Believe"','"I problem solve with Styrofoam" — from "Empty"','"I don\'t wanna die, I wanna live" — from "Wishing Well"','"Happiness is a choice, even when it feels impossible."','"Music is therapy. It saved my life more times than I can count."','"Your only competition is yourself."','"Never let your struggles define who you are."','"I just want to give my fans a soundtrack for their lives."','"I make love to the mic, every night" — from "Rich And Blind"','"I\'ll never forget about the demons I conquered. I made it further than most."','"My biggest fear is being average."','"I don\'t need a lot, I just need a little more time" — from "Legends"','"Being like everybody else won\'t really get you anywhere."','"Music saves lives."',"\"I've learned that it's okay to ask for help.\"","\"I'm a rockstar, I'm a popstar, but I'm still a human.\"",'"Every day is a new opportunity to change your life."','"Life is about creating yourself."','"What\'s the 27 Club? We ain\'t making it past 21" — from "Legends"','"Your past doesn\'t define your future."','"Surround yourself with people who believe in you."','"If you feel like nobody cares, I care. I love you. Keep your head up."','"I get high to forget what\'s in my head" — from "Empty"','"Don\'t let the scale define you. Be active. Eat healthy. Be happy."','"Be kind to everyone, because you never know what they\'re going through."','"I don\'t want to die, I want to live forever in the hearts of my fans."','"Nothing in this world is handed to you. You gotta go get it."','"It\'s okay to not be okay."','"Dream bigger than your circumstances."',"\"I've been through a lot, but I'm still here.\"",'"Everybody stay positive, no matter how negative life gets."','"I\'m not afraid to be different."','"I just want to spread love and positivity."','"I don\'t care about the money, I care about the feeling" — from "Righteous"','"I want to be a voice for the voiceless."','"All girls are the same, they\'re rotting my brain" — from "All Girls Are The Same"','"Look what you did, look what you did to me" — from "Look What You Did"','"I want people to feel my music in their soul."','"I was drowning, but now I\'m swimming" — from "Make Believe"','"I used to think the worst parts of life were the endings, but now I realize the worst parts are the moments you wish could last forever."','"She told me put my heart in the bag" — from "Lucid Dreams"','"I feel like I was put on earth to help people through music."','"Put my heart in a tomb" — from "Robbery"','"The most important thing is to be yourself unapologetically."','"I was never the same after you left" — from "Used To"','"Everyone has a story. Don\'t judge someone before you know theirs."','"The world is a big place. Don\'t let anyone make you feel small."','"Depression is a part of life. You gotta deal with it."','"I don\'t really do features. I just do songs with my friends."','"I\'ma keep running \'til I find my home" — from "Fast"','"I\'m too high to be this low" — from "Flaws And Sins"','"Pain is temporary, but lessons last forever."','"I\'m just trying to find my way" — from "Man Of The Year"','"I\'m on my way to heaven, but the devil\'s on my trail" — from "Up Up And Away"','"I make music for the lonely, the broken, the lost."',"\"I'm not trying to be the best rapper. I'm trying to be the best artist.\"",'"I pour a four, I\'m feeling great" — from "No Bystanders"','"I don\'t know where I went wrong" — from "Robbery"','"In my next life, I want to be a butterfly."','"Who knew evil girls had the prettiest face?" — from "All Girls Are The Same"','"I\'m an open book. I wear my heart on my sleeve."','"I put my heart in every song I make."','"Words have a lot of power."','"999 forever."','"Change starts from within."','"I can\'t feel the pain no more, I\'m numb" — from "Stay High"','"The devil\'s on my shoulder" — from "Demonz"','"I\'m lost inside my thoughts" — from "Maze"','"If anybody\'s going through anything, I hope you get through it."','"The best feeling in the world is when you make a song and you know it\'s fire."','"I\'m trapped inside my mind" — from "I\'ll Be Fine"','"I been waiting for a minute for a sign" — from "Wishing Well"','"I been poppin\' pills like they vitamins" — from "Wishing Well"','"It\'s been a long time coming, that\'s a fact" — from "Come & Go"',"\"It's all about progression. Evolution. You can't be afraid to evolve.\"","\"I'd rather be hated for who I am than loved for who I'm not.\"",'"I can\'t feel my face, but I feel amazing" — from "Bandit"','"Realize that you are in control of your own life."','"That\'s what makes you a real man — not running from how you feel."','"I\'m not a perfect person. I make mistakes. But I learn from them."','"They tell me I\'m a legend, I don\'t wanna be a legend" — from "Legends"','"Sometimes you gotta lose yourself to find yourself."','"I just want to make music that helps people."',"\"You can't heal what you don't reveal.\"",'"I\'m learning to love myself, one day at a time."','"The dark days make the bright days brighter."',"\"I'm addicted to making music. It's the only thing that makes sense to me.\"","\"I want people to know that it's okay to cry. It's okay to feel.\"",'"I live in the moment, but I think about the future."','"She said I\'m too much, I said I\'ll change" — from "Black & White"'];function newDYK(){var e=dykFacts[Math.floor(Math.random()*dykFacts.length)],t=document.getElementById("dyk-fact");t&&(t.textContent=e)}function newQuote(){var e=dykQuotes[Math.floor(Math.random()*dykQuotes.length)],t=document.getElementById("dyk-quote");t&&(t.textContent=e)}function playDailyTrack(){var e=document.getElementById("daily-track");e&&void 0!==e._idx&&(selectTrackFromList(e._idx,!0),showDeckPlayer())}function spinTrack(){var e=Math.floor(Math.random()*trackList.length);selectTrackFromList(e),switchAppPage("player")}function filterCategory(e){if(window.filterPlayerPlaylist)window.filterPlayerPlaylist(e);switchAppPage("player")}function renderCommunityTab(){var e=new Date,t=trackList.length,a=(1e3*e.getFullYear()+50*e.getMonth()+e.getDate())%t,n=trackList[a],o=document.getElementById("daily-track");if(o&&n){o._idx=a;var r=document.getElementById("daily-cover");r&&setCoverSrc(r,n.cover||"Juice-WRLD.png","128");var s=document.getElementById("daily-title");s&&(s.textContent=n.title);var i=document.getElementById("daily-tag");i&&(i.textContent=getTrackAlbum(n));var l=document.getElementById("daily-date");l&&(l.textContent=e.toLocaleDateString(void 0,{weekday:"long",month:"short",day:"numeric"}))}for(var d=0,c=0,h=0,u=0;u<trackList.length;u++){var g=trackList[u].category;"sessions"===g?d++:"leaks"===g?c++:"halloween"===g&&h++}var m=document.getElementById("cat-all");m&&(m.textContent=t),(m=document.getElementById("cat-sessions"))&&(m.textContent=d);var y=document.getElementById("cat-leaks");y&&(y.textContent=c);var p=document.getElementById("cat-halloween");p&&(p.textContent=h);var f=document.getElementById("cat-bar-sessions");f&&(f.style.width=d/t*100+"%");var v=document.getElementById("cat-bar-leaks");v&&(v.style.width=c/t*100+"%");var b=document.getElementById("cat-bar-halloween");b&&(b.style.width=h/t*100+"%");for(var w={under60:0,"60_120":0,"120_180":0,"180_240":0,"240_300":0,over300:0},k=0,I=[],T=1/0,C=0,L="",B="",x=0;x<trackList.length;x++){var S=trackList[x].duration||0;k+=S,I.push(S),S<T&&(T=S,L=trackList[x].title),S>C&&(C=S,B=trackList[x].title),S<60?w.under60++:S<120?w["60_120"]++:S<180?w["120_180"]++:S<240?w["180_240"]++:S<300?w["240_300"]++:w.over300++}I.sort(function(e,t){return e-t});for(var E=I.length%2==1?I[Math.floor(I.length/2)]:Math.round((I[I.length/2-1]+I[I.length/2])/2),M=Math.max(w.under60,w["60_120"],w["120_180"],w["180_240"],w["240_300"],w.over300,1),A=trackList.length,P=[{key:"under60",label:"under60"},{key:"60_120",label:"60_120"},{key:"120_180",label:"120_180"},{key:"180_240",label:"180_240"},{key:"240_300",label:"240_300"},{key:"over300",label:"over300"}],D=0;D<P.length;D++){var R=P[D].key,_=w[R],H=document.getElementById("dur-"+R);H&&(H.textContent=_);var F=document.getElementById("dur-pct-"+R);F&&(F.textContent="("+Math.round(_/A*100)+"%)");var W=document.getElementById("dur-bar-"+R);W&&(W.style.width=_/M*100+"%")}function O(e){var t=e%60;return Math.floor(e/60)+":"+(t<10?"0":"")+t}var N=Math.round(k/A),G=document.getElementById("dur-avg");G&&(G.textContent=O(N));var U=document.getElementById("dur-median");U&&(U.textContent=O(E));var q=document.getElementById("dur-shortest");q&&(q.textContent=O(T)+" ("+L+")");var j=document.getElementById("dur-longest");j&&(j.textContent=O(C)+" ("+B+")");var J=document.getElementById("dur-total-time");if(J){var Q=Math.floor(k/3600),z=Math.floor(k%3600/60),K=k%60;J.textContent=Q+":"+(z<10?"0":"")+z+":"+(K<10?"0":"")+K}var Y=JSON.parse(localStorage.getItem("jw_play_counts")||"{}"),V=0;for(var X in Y)V++;var Z=document.getElementById("stat-unique");Z&&(Z.textContent=V);var $=document.getElementById("vault-bar");$&&($.style.width=Math.min(100,V/t*100)+"%");var ee=document.getElementById("vault-total");ee&&(ee.textContent=t);var te=document.getElementById("changelog-total");te&&(te.textContent=t);var ae=document.getElementById("changelog-sessions");ae&&(ae.textContent=d);var ne=document.getElementById("changelog-leaks");ne&&(ne.textContent=c);var oe=document.getElementById("changelog-halloween");oe&&(oe.textContent=h),newDYK(),newQuote();for(var re={},se=0;se<trackList.length;se++){var ie=trackList[se].producer;if(ie)for(var le=ie.split(/[,/&]+/).map(function(e){return e.trim()}),de=0;de<le.length;de++)le[de]&&(re[le[de]]=(re[le[de]]||0)+1)}var ce=Object.keys(re).sort(function(e,t){return re[t]-re[e]}),he=document.getElementById("producer-list");if(he){for(var ue="",ge=re[ce[0]]||1,me=Math.min(15,ce.length),ye=0;ye<me;ye++){var pe=ce[ye];ue+='<div class="flex items-center gap-2 mb-1.5"><span class="text-gray-400 w-24 truncate flex-shrink-0">'+pe+'</span><div class="flex-grow h-1.5 bg-white/5 rounded-full overflow-hidden"><div class="h-full rounded-full bg-amber-400/70 transition-all" style="width:'+re[pe]/ge*100+'%"></div></div><span class="text-amber-300/80 font-mono flex-shrink-0 w-6 text-right">'+re[pe]+"</span></div>"}he.innerHTML=ue}for(var fe={"GB&GR":0,WOD:0,DRFL:0,JW3:0,POST:0,OUT:0,AF:0,ND:0,BDM:0,SOUNDCLOUD:0,Other:0},ve={gbgr:"GB&GR",wod:"WOD",drfl:"DRFL",jw3:"JW3",post:"POST",out:"OUT",af:"AF",nd:"ND",bdm:"BDM",sc:"SOUNDCLOUD"},be=0;be<trackList.length;be++){var we=(trackList[be].tag||"").match(/\((GB&GR|WOD|DRFL|JW3|POST|OUT|AF|ND|BDM|SOUNDCLOUD)\)/i);if(we){var ke=we[1].toUpperCase();fe[ke]=(fe[ke]||0)+1}else"halloween"===trackList[be].category?fe.POST++:fe.Other++}var Ie=1;for(var Te in fe)fe[Te]>Ie&&(Ie=fe[Te]);for(var Ce in ve){var Le=document.getElementById("era-"+Ce);Le&&(Le.textContent=fe[ve[Ce]]);var Be=document.getElementById("era-bar-"+Ce);Be&&(Be.style.width=fe[ve[Ce]]/Ie*100+"%")}var xe=document.getElementById("era-other");xe&&(xe.textContent=fe.Other);var Se=document.getElementById("era-bar-other");Se&&(Se.style.width=fe.Other/Ie*100+"%")}var _shortcutsToast=null;function initSwipeCover(){var e=document.getElementById("vinyl-wrapper")||document.getElementById("player-cover");if(e&&!e._swipeInit){e._swipeInit=!0;var t=0;e.addEventListener("touchstart",function(e){t=e.touches[0].clientX},{passive:!0}),e.addEventListener("touchend",function(e){var a=e.changedTouches[0].clientX-t;Math.abs(a)>60&&(a<0?nextTrack():prevBtn&&prevBtn.click())},{passive:!0})}}function showShortcutsToast(){if(!(window.innerWidth<768)){var e=document.getElementById("player-panel");if(!(e&&e.classList.contains("player-blank")||(_shortcutsToast&&!document.body.contains(_shortcutsToast)&&(_shortcutsToast=null),_shortcutsToast))){(_shortcutsToast=document.createElement("div")).id="shortcuts-toast";var t=document.createElement("button");t.innerHTML="&times;",t.style.cssText="background:none;border:none;color:rgba(255,255,255,0.4);cursor:pointer;font-size:12px;padding:0;line-height:1;flex-shrink:0;margin-left:10px",t.setAttribute("aria-label","Close"),t.onclick=function(){_shortcutsToast.remove(),_shortcutsToast=null},_shortcutsToast.innerHTML='<span>Press <kbd style="padding:1px 5px;background:rgba(255,255,255,0.1);border-radius:4px;border:1px solid rgba(255,255,255,0.2);font-family:monospace;font-size:10px;color:#fcd34d">V</kbd> to open Keyboard Shortcuts</span>',_shortcutsToast.appendChild(t),_shortcutsToast.style.cssText="position:fixed;bottom:140px;right:30px;background:rgba(0,0,0,0.85);backdrop-filter:blur(12px);color:#ccc;padding:8px 16px;border-radius:10px;font-size:11px;font-family:sans-serif;z-index:298;border:1px solid rgba(255,255,255,0.1);box-shadow:0 4px 20px rgba(0,0,0,0.5);opacity:1;display:flex;align-items:center",document.body.appendChild(_shortcutsToast)}}}document.addEventListener("keydown",function(e){if("INPUT"!==e.target.tagName&&"TEXTAREA"!==e.target.tagName){if(window.wrldPlayerSettings&&!window.wrldPlayerSettings.get("keyboardShortcuts")&&["Space","ArrowLeft","ArrowRight","KeyS","KeyR","ArrowUp","ArrowDown","KeyM"].indexOf(e.code)>=0){window.thwShortcutsOffToast&&window.thwShortcutsOffToast();return;}var t=document.getElementById("artist-panel")&&!document.getElementById("artist-panel").classList.contains("hidden"),a=document.getElementById("cover-lightbox")&&"flex"===document.getElementById("cover-lightbox").style.display;if(t)if(e.preventDefault(),"Escape"===e.key){if(a)return void hideCoverArt();toggleArtistPanel(_artistPanelOpen)}else a||"ArrowLeft"!==e.key?a||"ArrowRight"!==e.key||nextArtist():prevArtist();else if("Escape"===e.key){hideInfoPanel();var o=document.getElementById("shortcuts-overlay");o&&!o.classList.contains("hidden")&&(o.classList.add("hidden"),document.body.style.overflow="",document.documentElement.style.overflow="");var r=document.getElementById("player-sidebar");r&&!r.classList.contains("hidden")&&(r.classList.add("closing"),setTimeout(function(){r.classList.add("hidden"),r.classList.remove("closing")},250));var s=document.getElementById("create-playlist-modal");s&&!s.classList.contains("hidden")&&s.classList.add("hidden");var i=document.getElementById("playlist-detail-modal");i&&!i.classList.contains("hidden")&&i.classList.add("hidden");var _wrldLogEl=document.getElementById("wrldlog-overlay");_wrldLogEl&&"none"!==getComputedStyle(_wrldLogEl).display&&closeWrldLog();}else if("KeyT"===e.code)showTOS();else if("KeyP"===e.code)showPP();else if("KeyL"===e.code)openLegalInfoPanel();else if("KeyV"===e.code)toggleShortcutsView();else if("KeyU"===e.code)showWrldLog();else if("KeyG"===e.code)toggleGridView();else if(!(currentTrackIndex<0))switch(e.code){case"Space":e.preventDefault(),currentTrackIndex>=0&&(isPlaying?shadowPause():playAudio());break;case"ArrowLeft":e.preventDefault(),handlePrevTrack();break;case"ArrowRight":e.preventDefault(),nextTrack();break;case"KeyS":e.preventDefault(),shuffleBtn&&shuffleBtn.click();break;case"KeyR":repeatBtn&&repeatBtn.click();break;case"KeyQ":toggleQueuePanel();break;case"ArrowUp":e.preventDefault(),window.__setVolume&&__setVolume(Math.min(1,audio.volume+.1));break;case"ArrowDown":e.preventDefault(),window.__setVolume&&__setVolume(Math.max(0,audio.volume-.1));break;case"KeyM":var n=document.getElementById("volume-btn");n&&n.click();break;case"KeyI":if(!document.getElementById("page-section-player")?.classList.contains("active"))break;infoPanel&&!infoPanel.classList.contains("hidden")?hideInfoPanel():showInfoPanel();break;case"KeyB":if(!document.getElementById("page-section-player")?.classList.contains("active"))break;togglePlayerSidebar();break;case"KeyF":if(!document.getElementById("page-section-player")?.classList.contains("active")){e.preventDefault();try{document.getElementById("dplayer-ov")?window.closeDesktopPlayer&&window.closeDesktopPlayer():window.openDesktopPlayer&&window.openDesktopPlayer()}catch(err){}break}e.preventDefault();var l=document.getElementById("playlist-search");l&&(l.focus(),l.select());break;case"KeyZ":e.preventDefault(),document.fullscreenElement||document.webkitFullscreenElement?document.exitFullscreen?document.exitFullscreen():document.webkitExitFullscreen&&document.webkitExitFullscreen():document.documentElement.requestFullscreen?document.documentElement.requestFullscreen():document.documentElement.webkitRequestFullscreen&&document.documentElement.webkitRequestFullscreen()}}});/* The embedded delete-request page asks the host to switch pages instead of
/* The embedded delete-request page asks the host to switch pages instead of
   reloading, so playback of the current track is never interrupted. */
window.addEventListener("message", function (event) {
  if (event.origin !== location.origin) return;
  var data = event.data;
  if (!data) return;
  /* The embedded page reports its height so the iframe grows to fit and the
     dashboard keeps a single scrollbar instead of one inside the frame. */
  if (data.type === "thw-delete-height") {
    var frame = document.getElementById("delete-request-frame");
    if (frame && typeof data.height === "number") frame.style.height = Math.min(20000, Math.max(200, data.height)) + "px";
    return;
  }
  if (data.type !== "thw-delete-nav") return;
  var target = data.page === "home" ? "home" : data.page;
  if (typeof window.switchAppPage === "function") window.switchAppPage(target);
});
/* The footer's "Updated" stamp follows the deploy day, never a stale date. */
(function () {
  var stamp = document.getElementById("foot-updated");
  if (stamp) stamp.textContent = new Date().toISOString().slice(0, 10);
})();
/* Spinning ring on the deck and full-player play buttons while audio loads. */
(function () {
  var a = document.querySelector("audio");
  if (!a) return;
  var paintCoverGradient = function () {
    var cover = "Juice-WRLD.png";
    if (typeof trackList !== "undefined" && typeof currentTrackIndex === "number" &&
        currentTrackIndex >= 0 && trackList && trackList[currentTrackIndex]) {
      var track = trackList[currentTrackIndex];
      cover = (typeof window.wrldCoverFor === "function" ? window.wrldCoverFor(track) : track.cover) || cover;
    }
    var gradient = typeof coverGradientRaw === "function"
      ? coverGradientRaw(cover)
      : (typeof getCoverGradientValue === "function" ? getCoverGradientValue(cover) : "");
    if (gradient) document.documentElement.style.setProperty("--thw-play-gradient", String(gradient));
    else document.documentElement.style.removeProperty("--thw-play-gradient");
  };
  var set = function (on) {
    if (on) paintCoverGradient();
    var buttons = [
      document.getElementById("deck-play"),
      document.getElementById("play-btn"),
      document.querySelector(".dpl-play")
    ];
    buttons.forEach(function (b) { if (b) b.classList.toggle("is-loading", !!on); });
  };
  a.addEventListener("loadstart", function () { set(true); });
  a.addEventListener("waiting", function () { set(true); });
  a.addEventListener("playing", function () { set(false); });
  a.addEventListener("canplay", function () { set(false); });
  a.addEventListener("error", function () { set(false); });
})();
/* Ask the frame to re-measure whenever the delete-request page is revealed. */
(function () {
  var originalSwitch = window.switchAppPage;
  window.switchAppPage = function () {
    originalSwitch.apply(window, arguments);
    if (arguments[0] !== "delete-request") return;
    var frame = document.getElementById("delete-request-frame");
    if (!frame || !frame.contentWindow) return;
    try { frame.contentWindow.postMessage({ type: "thw-delete-measure" }, location.origin); } catch (e) {}
  };
})();
// Cache bust: 2025-01-15
var wantedSeed=[{t:"Deja Vu",n:"Juice WRLD",v:0,c:"leak",id:""},{t:"Your Mom (v2)",n:"Juice WRLD",v:0,c:"leak",id:""},{t:"Juice WRLD Did (Sessions)",n:"Juice WRLD",v:0,c:"leak",id:""},{t:"Your Mom (Sessions)",n:"Juice WRLD",v:0,c:"leak",id:""},{t:"The Light",n:"Juice WRLD",v:0,c:"leak",id:""},{t:"Monsters And Demons",n:"Juice WRLD",v:0,c:"leak",id:""},{t:"Monsters And Demons",n:"feat. Lil Uzi Vert (2019)",v:0,c:"leak",id:""},{t:"Deja Vu",n:"2017 SoundCloud era",v:0,c:"leak",id:""},{t:"The Light",n:"2018 leak",v:0,c:"leak",id:""},{t:"Trip",n:"feat. Young Thug (2018)",v:0,c:"leak",id:""},{t:"Mansion",n:"feat. Wiz Khalifa (2019)",v:0,c:"leak",id:"8301fbe4-9be5-4b4a-b5ef-a3a2855db338"},{t:"Time Zone",n:"2019 leak",v:0,c:"leak",id:""},{t:"Sticks And Stones",n:"2019 leak",v:0,c:"leak",id:""},{t:"Sixteen",n:"2018 leak",v:0,c:"leak",id:""},{t:"Percs",n:"2018 leak",v:0,c:"leak",id:"a9fbc26a-8d61-4e68-b767-665d8ec7175c"},{t:"Run That Shit",n:"2018 leak",v:0,c:"leak",id:"219b4916-86bb-47bb-99cb-7ceaf5132df4"},{t:"Old Me",n:"2018 leak",v:0,c:"leak",id:"cca53e1f-a238-4df4-9c75-5b8ecd333fb3"},{t:"Moncler Year (v3)",n:"2018 leak",v:0,c:"leak",id:"1ea2247f-8ea9-49b9-ad4d-cd8c7c346817"},{t:"KKK",n:"2019 leak",v:0,c:"leak",id:"ff441229-d8fe-4ebf-b1a9-f7f0632b69bd"},{t:"Your Mom (v2)",n:"2018 leak",v:0,c:"leak",id:"059356ed-1f5e-4e3c-82d0-35ba278f86a1"},{t:"Talk Too Much",n:"2019 leak",v:0,c:"leak",id:"401db44b-c0b7-4988-899b-94ec33b5f24e"},{t:"TURKEY BURGERS",n:"2018 leak",v:0,c:"leak",id:"fd99abfc-8ee3-4ddc-9ea6-48342aa8de81"},{t:"Tick-Tock (v3)",n:"2019 leak",v:0,c:"leak",id:"884d3afc-4063-460b-bcd4-f0c3485c0ec3"},{t:"Lovely (Remix) [feat. Billie Eilish & Khalid]",n:"2019 remix",v:0,c:"leak",id:"0b8a73f0-46a0-493d-a316-619468a5de2d"},{t:"Starstruck (v4) [feat. Mark Hoppus]",n:"2019 leak",v:0,c:"leak",id:"302b7a31-a552-4902-bfc4-79e6f38243af"},{t:"Burner (v3)",n:"2019 leak",v:0,c:"leak",id:"ae1024a2-de9d-4105-8e41-c48af0221d84"},{t:"Party In My Mind (v2)",n:"2019 leak",v:0,c:"leak",id:"79bc9f7f-be5e-4af6-8d49-e76b48133916"},{t:"Blade (v3)",n:"2019 leak",v:0,c:"leak",id:"4d1bb1c9-0299-41d7-a886-f88e54b46f50"},{t:"Sleep Paralysis (v1)",n:"2018 leak",v:0,c:"leak",id:"da5cf989-f9f0-4c9f-9e0d-3575afd43d91"},{t:"999",n:"2018 leak",v:0,c:"leak",id:"afa71b3e-3f7e-4122-8689-4af1a05ec9c0"},{t:"On Time (v4)",n:"2018 leak",v:0,c:"leak",id:"94114154-0d91-4469-b8d6-697ffe476945"},{t:"1772 Moon (Friends)",n:"2018 leak",v:0,c:"leak",id:"1acdb618-1a74-409b-b53b-a7588bf0b04e"},{t:"Hourglass",n:"2018 leak",v:0,c:"leak",id:"a4d08073-4d47-4890-8e20-4d05481bf38e"},{t:"Stick Talk (v2)",n:"2019 leak",v:0,c:"leak",id:"7e56cebe-e1ec-48c0-87e3-f497a9b38cdc"},{t:"Macaroni Sound (v1)",n:"2018 leak",v:0,c:"leak",id:"7a7f852d-461e-4030-b372-790a965185ca"},{t:"24 Hours (v6)",n:"2018 leak",v:0,c:"leak",id:"93d93ae4-6ba3-4c2b-980a-11d12fc47808"},{t:"Underworld",n:"2018 leak",v:0,c:"leak",id:"39602ef5-a778-43bd-883b-8b5d2d5da408"},{t:"1748 Moon (v2)",n:"976 plays on JuiceVault",v:0,c:"leak",id:"e83e5e2d-558b-40e1-ba98-bb611a202209"},{t:"Lesson",n:"899 plays on JuiceVault",v:0,c:"leak",id:"84fc3f99-ea6d-4aab-bf27-a9fd42a9995b"},{t:"Fresh Air",n:"864 plays on JuiceVault",v:0,c:"leak",id:"284d1f42-0210-48ab-87ff-f035d89daeb4"},{t:"170 LRA2",n:"851 plays on JuiceVault",v:0,c:"leak",id:"f0dd8a5d-5443-415a-8306-31b83b5e3acf"},{t:"Confide (v3)",n:"837 plays on JuiceVault",v:0,c:"leak",id:"69f7114a-50b0-44b6-9f90-db42f9cec70e"},{t:"No Laces",n:"835 plays on JuiceVault",v:0,c:"leak",id:"fcb434f4-fdb9-490f-b289-dcbdc7d17921"},{t:"Too Smooth",n:"822 plays on JuiceVault",v:0,c:"leak",id:"beba6739-8753-4d16-8efb-5528699fd785"},{t:"Too Many (v1)",n:"790 plays on JuiceVault",v:0,c:"leak",id:"f0494801-746b-4d8b-959e-54b83472d1d0"},{t:"Lobster Pizza",n:"769 plays on JuiceVault",v:0,c:"leak",id:"1a64db8d-8a8f-4d5f-9991-df8712d63df4"},{t:"1754 Moon",n:"768 plays on JuiceVault",v:0,c:"leak",id:"9629c75a-1f3d-4c47-bc9b-39961629f08a"},{t:"4L (v4)",n:"757 plays on JuiceVault",v:0,c:"leak",id:"56dd9e73-8353-41ed-80ef-3538cfb5f56c"},{t:"Charcoal (v2)",n:"746 plays on JuiceVault",v:0,c:"leak",id:"ac43cd45-f982-4180-a377-2d2fc8d3e750"},{t:"Choice",n:"735 plays on JuiceVault",v:0,c:"leak",id:"b4a6ae09-bdc7-4e3c-9085-2636b8ac0ec8"},{t:"All Out (v5)",n:"724 plays on JuiceVault",v:0,c:"leak",id:"4f792a4f-af07-41fb-81a4-add001adec55"},{t:"500 Carats",n:"719 plays on JuiceVault",v:0,c:"leak",id:"861202ab-1a90-4b0e-b801-0d8b81eb523f"},{t:"Another Place (v3)",n:"700 plays on JuiceVault",v:0,c:"leak",id:"3ff48301-93e8-4cb5-8270-672faa9468d1"},{t:"Challenger (v2)",n:"679 plays on JuiceVault",v:0,c:"leak",id:"7af464ca-fe08-46a2-a5a8-ba54e8f6fbdc"},{t:"Autograph (On My Line)",n:"677 plays on JuiceVault",v:0,c:"leak",id:"62cc72d1-578a-4c47-ab27-a499e88d6e4c"},{t:"100 Band Jugg (v3) [feat. ILOVEMAKONNEN]",n:"662 plays on JuiceVault",v:0,c:"leak",id:"55d57a5d-67f9-42b7-90f8-660803c3c930"},{t:"Switch",n:"642 plays on JuiceVault",v:0,c:"leak",id:"164175a9-7064-4c52-98e4-f907eeb2d2f6"},{t:"Stick",n:"627 plays on JuiceVault",v:0,c:"leak",id:"8fcc3079-fb19-4c2e-9624-48e90f72adb8"},{t:"Relapse (v4)",n:"621 plays on JuiceVault",v:0,c:"leak",id:"a28fa2fd-690e-4cc2-a4ad-2dfb223b423a"},{t:"Ignorant (v1)",n:"613 plays on JuiceVault",v:0,c:"leak",id:"d0be71e6-bfa6-4da0-9115-c368f1784124"},{t:"Curse From An Angel",n:"597 plays on JuiceVault",v:0,c:"leak",id:"3ca36911-41f3-4365-944a-bff7e925f9fb"},{t:"Rob And Scam",n:"597 plays on JuiceVault",v:0,c:"leak",id:"6aa33b4f-7f91-4645-b4e8-30dab1a31a44"},{t:"Chase The Dragon (v2)",n:"584 plays on JuiceVault",v:0,c:"leak",id:"a8bd86fc-845c-4619-bf04-145c97a1380a"},{t:"Pieces (v3)",n:"571 plays on JuiceVault",v:0,c:"leak",id:"52e145bc-8486-4213-ab2d-1f44f728687a"},{t:"Fadeaway",n:"564 plays on JuiceVault",v:0,c:"leak",id:"f3e5b96d-52c7-4116-b916-3a99e20597f5"},{t:"Hypnotic",n:"560 plays on JuiceVault",v:0,c:"leak",id:"14cbdf83-9134-4483-a4e5-2e3a173c362c"},{t:"Where To Go",n:"554 plays on JuiceVault",v:0,c:"leak",id:"99eccc9c-0b7e-499c-8488-71f99d0ef2a5"},{t:"Barry Bonds (v4)",n:"544 plays on JuiceVault",v:0,c:"leak",id:"5eff7c5f-17ff-46ac-ba73-d3c8ef2c2bb4"},{t:"Alright",n:"529 plays on JuiceVault",v:0,c:"leak",id:"e35b1e6e-de9a-43de-8292-8dec4ece5c6b"},{t:"Whatever",n:"520 plays on JuiceVault",v:0,c:"leak",id:"251f1f11-1d2a-448f-a250-fe0d618bd615"},{t:"Lean With It",n:"514 plays on JuiceVault",v:0,c:"leak",id:"af7332a4-46f3-4759-bb97-80c2c3707480"},{t:"All Girls Are The Same 2 (Insecure) [v1]",n:"512 plays on JuiceVault",v:0,c:"leak",id:"6df88753-e0b0-4a72-a2a5-4e15f1043e30"},{t:"Cadaver",n:"504 plays on JuiceVault",v:0,c:"leak",id:"8a36fe4b-744a-43f1-99dc-e836f80ad72c"},{t:"Rockets",n:"502 plays on JuiceVault",v:0,c:"leak",id:"f640b0e3-f1d7-4999-ad1d-1a88caf48973"},{t:"Make Myself Clear",n:"480 plays on JuiceVault",v:0,c:"leak",id:"3c2d18db-adcd-4cd8-bf33-790401b4d931"},{t:"Both Sides (feat. Trippie Redd)",n:"473 plays on JuiceVault",v:0,c:"leak",id:"6641f798-75a1-4c9a-8e28-7ff8ff0992c1"},{t:"Double R",n:"472 plays on JuiceVault",v:0,c:"leak",id:"add49db5-4441-47db-8719-3b359d3412de"},{t:"Anxiety (v2)",n:"471 plays on JuiceVault",v:0,c:"leak",id:"56dcd6e5-f0ab-448e-a797-64070264579b"},{t:"Adore You (v2)",n:"469 plays on JuiceVault",v:0,c:"leak",id:"74bbe420-f697-47cd-94f7-a0063b12f4cb"},{t:"NLMB Oh Dear",n:"466 plays on JuiceVault",v:0,c:"leak",id:"a981e413-a206-48bd-9fb5-a13f5ee97d47"},{t:"High Tide (v2)",n:"463 plays on JuiceVault",v:0,c:"leak",id:"16ddfbec-e6b7-452d-a66e-3e09eb420918"},{t:"B861",n:"461 plays on JuiceVault",v:0,c:"leak",id:"c01bbfd8-8111-4106-990c-d7cd3e28df6a"},{t:"Anything But Normal (v4)",n:"459 plays on JuiceVault",v:0,c:"leak",id:"92de5470-0524-44ca-837c-541e63a748a5"},{t:"Goyard (v1)",n:"459 plays on JuiceVault",v:0,c:"leak",id:"f3e9330d-4f41-4125-aafe-45ea874f4332"},{t:"Priceless",n:"454 plays on JuiceVault",v:0,c:"leak",id:"d8be280c-f5e0-4aa1-b75a-9074d5b1fe50"},{t:"Bad Romance",n:"453 plays on JuiceVault",v:0,c:"leak",id:"91f58132-f2f3-4f29-ae3c-0d68c0381eb2"},{t:"Common Sense",n:"453 plays on JuiceVault",v:0,c:"leak",id:"0bd64dbf-4f70-4fcc-ba46-826d65938df3"},{t:"Soda Pop (v4)",n:"453 plays on JuiceVault",v:0,c:"leak",id:"f24dfc5b-598c-4d8a-8e59-aa6e96c12924"},{t:"Bury Me Alive",n:"451 plays on JuiceVault",v:0,c:"leak",id:"82618d2c-219f-474b-ac8b-59f48db52fc8"},{t:"Cali Girl",n:"451 plays on JuiceVault",v:0,c:"leak",id:"c50515c9-3133-46ad-9dce-30424547a528"},{t:"911",n:"448 plays on JuiceVault",v:0,c:"leak",id:"6f464937-7cee-43ff-a37d-8fd3a7c7725d"},{t:"Darkside (v2)",n:"443 plays on JuiceVault",v:0,c:"leak",id:"8373cbad-788d-4b61-8e29-d1b3470dbb8e"},{t:"Give Me My Fix (v2)",n:"440 plays on JuiceVault",v:0,c:"leak",id:"978966b9-3262-4ce9-bc28-be1491f40434"},{t:"27 Club (v2)",n:"434 plays on JuiceVault",v:0,c:"leak",id:"1c36d9fe-9ff2-4707-899d-4efcfa9eb5c8"},{t:"Dumb Slut",n:"426 plays on JuiceVault",v:0,c:"leak",id:"272c1949-ea49-49ce-a1e9-8231f892ffc0"},{t:"Check",n:"424 plays on JuiceVault",v:0,c:"leak",id:"2fdb4654-dfa7-4691-ad4c-9dcc7ce17077"},{t:"Can't Be Saved (v2)",n:"422 plays on JuiceVault",v:0,c:"leak",id:"4a02d1d4-45fb-4da2-92cf-ad3b8e88bf32"},{t:"GTA (v5)",n:"419 plays on JuiceVault",v:0,c:"leak",id:"b38f1161-6ee4-47e9-b2cc-1dc3366ad68f"},{t:"Dime Piece",n:"417 plays on JuiceVault",v:0,c:"leak",id:"c5753f10-f047-4786-b33e-6d27c281edbc"},{t:"6 Kiss (v3) [feat. Trippie Redd & YNW Melly]",n:"410 plays on JuiceVault",v:0,c:"leak",id:"c18fb1d8-5f66-45b3-9cf0-f07027a63de7"},{t:"Speed Demon",n:"409 plays on JuiceVault",v:0,c:"leak",id:"34c41b3e-6d40-4886-96d2-a4d1c4c27d85"},{t:"False Truth (v2)",n:"405 plays on JuiceVault",v:0,c:"leak",id:"6010b8bb-7254-4871-8db6-d191b7000b05"},{t:"Broke Boys",n:"395 plays on JuiceVault",v:0,c:"leak",id:"34135a76-9ca3-44a3-9189-a282cf90a745"},{t:"Cuffed (v3)",n:"391 plays on JuiceVault",v:0,c:"leak",id:"5db557b9-41f6-482c-90ef-9c0144829a00"},{t:"Watch Your Step",n:"391 plays on JuiceVault",v:0,c:"leak",id:"24c15ccc-1efb-48f1-88e0-382d85470bbb"},{t:"Christian Mingle (v4) [feat. G Herbo]",n:"390 plays on JuiceVault",v:0,c:"leak",id:"bc89b9b2-9298-4c2a-9c2f-6b90448c1483"},{t:"Coffins",n:"390 plays on JuiceVault",v:0,c:"leak",id:"83cfd6a9-27b9-4f4f-924a-4c72035959b6"},{t:"Off The Rip (v2)",n:"390 plays on JuiceVault",v:0,c:"leak",id:"c1ae1208-5715-4fac-8475-d733f983c907"},{t:"Keep It (v8)",n:"387 plays on JuiceVault",v:0,c:"leak",id:"d5a80815-f23f-4efc-863a-935e21583ddb"},{t:"Air Guitar",n:"386 plays on JuiceVault",v:0,c:"leak",id:"c7849bdf-2e41-4834-9cb5-faa13556aa2b"},{t:"We Don't Get Along (v1)",n:"385 plays on JuiceVault",v:0,c:"leak",id:"3a8ae05e-69eb-4f0c-8d34-b0c033a22a08"},{t:"Moonlight",n:"382 plays on JuiceVault",v:0,c:"leak",id:"10e8bd30-47ef-4b8a-b93e-65d23a1d8e7b"},{t:"Yo-Yo",n:"382 plays on JuiceVault",v:0,c:"leak",id:"adb12509-e13d-4a0e-be5d-6899bd59d653"},{t:"Legends (Sessions)",n:"299 plays on JuiceVault",v:0,c:"sess",id:"0f8c53cb-8322-4a3c-9f73-16d85e535842"},{t:"Listen To This If You're Lost (Sessions)",n:"229 plays on JuiceVault",v:0,c:"sess",id:"95cc23aa-9ba0-4fba-a6d5-655c12df29b9"},{t:"Man Of The Year (Sessions)",n:"228 plays on JuiceVault",v:0,c:"sess",id:"abbae238-17ab-4f67-adc9-9f15f8b38d4f"},{t:"In My Head (Sessions)",n:"199 plays on JuiceVault",v:0,c:"sess",id:"89cc7ca1-0257-4421-81b3-c6162d2162e0"},{t:"10 Feet (Sessions)",n:"198 plays on JuiceVault",v:0,c:"sess",id:"7f32cc12-a785-4e8c-9d5f-3803bdb54d7a"},{t:"Already Dead (Sessions)",n:"177 plays on JuiceVault",v:0,c:"sess",id:"9a417c27-e2f2-4ece-8bfb-8c262ea834a0"},{t:"Not Supposed To Be Here (Sessions)",n:"167 plays on JuiceVault",v:0,c:"sess",id:"f0f6c0a5-5c46-49b1-a740-28907b1bf01e"},{t:"Arctic Tundra (Sessions)",n:"159 plays on JuiceVault",v:0,c:"sess",id:"8d6f8e2c-e772-4cca-a291-109e579a4940"},{t:"Good Days (Sessions)",n:"150 plays on JuiceVault",v:0,c:"sess",id:"d641ea1c-5de2-434c-ac3a-f1703eea3e86"},{t:"734 (Sessions)",n:"149 plays on JuiceVault",v:0,c:"sess",id:"c04e2cc2-4eed-40bb-b335-77ecd9aefce1"},{t:"911 (Sessions)",n:"143 plays on JuiceVault",v:0,c:"sess",id:"9dfbd2dc-0ab5-456f-99da-f578b0c1db63"},{t:"Sometimes (Sessions)",n:"143 plays on JuiceVault",v:0,c:"sess",id:"b82d09d5-4f10-4578-8c4f-5066b2a5abdf"},{t:"Love You Always (Sessions)",n:"141 plays on JuiceVault",v:0,c:"sess",id:"6e2412dc-a2f1-47fe-bf80-4e65b47b6017"},{t:"By Myself (Sessions)",n:"129 plays on JuiceVault",v:0,c:"sess",id:"e0534335-80d6-4705-b2c7-3f81217f4de5"},{t:"Rockstar In His Prime (Sessions)",n:"123 plays on JuiceVault",v:0,c:"sess",id:"7e774303-2259-4847-b6b0-34c66962f205"},{t:"500 Carats (Sessions)",n:"121 plays on JuiceVault",v:0,c:"sess",id:"282c783e-ab38-494e-a05e-d7337774695f"},{t:"First Time (Sessions)",n:"119 plays on JuiceVault",v:0,c:"sess",id:"4bf54e24-bfe2-4d4f-8b8e-4d61ec051ede"},{t:"Hate Me (Sessions)",n:"118 plays on JuiceVault",v:0,c:"sess",id:"d35d3922-051e-4453-a616-69e84eff7124"},{t:"Robbery (Sessions)",n:"118 plays on JuiceVault",v:0,c:"sess",id:"faab16ab-d2d5-4f95-9153-7a2f1ba0224d"},{t:"6 Kiss (Sessions)",n:"115 plays on JuiceVault",v:0,c:"sess",id:"00807d3f-dc0e-4c2f-9e88-35345163a637"},{t:"Come & Go (Sessions)",n:"114 plays on JuiceVault",v:0,c:"sess",id:"c53dc0e9-4859-4b73-9470-e7514ba07bb2"},{t:"Invasion (Sessions)",n:"113 plays on JuiceVault",v:0,c:"sess",id:"691b57e7-bea0-4f94-a5c4-b03c4c7e70df"},{t:"Jeffrey (Sessions)",n:"112 plays on JuiceVault",v:0,c:"sess",id:"39dbaac7-e453-4c1d-a7bd-6a123832475a"},{t:"IDGAF (Feat. Lil Peep) (Sessions)",n:"111 plays on JuiceVault",v:0,c:"sess",id:"da79ab28-53d0-4b3b-aa4c-cb071f865942"},{t:"Not Enough (Sessions)",n:"110 plays on JuiceVault",v:0,c:"sess",id:"8603e14b-e1bd-4657-afda-310f54aefe7b"},{t:"Cigarettes (Sessions)",n:"105 plays on JuiceVault",v:0,c:"sess",id:"fd3fea28-b70a-47e1-856c-07afbbcb28b4"},{t:"Minus (Sessions)",n:"104 plays on JuiceVault",v:0,c:"sess",id:"9c3e348d-c758-48db-97c3-1399a36c4328"},{t:"Underworld (Sessions)",n:"104 plays on JuiceVault",v:0,c:"sess",id:"5ea6135b-2cfa-4b2f-baef-ec5c1d2af97d"},{t:"All Girls Are The Same 2 (Insecure) [Sessions]",n:"103 plays on JuiceVault",v:0,c:"sess",id:"490d233b-f86f-4734-ae2b-6fc003cb622a"},{t:"Wasted (Sessions)",n:"99 plays on JuiceVault",v:0,c:"sess",id:"49c9f31b-942c-4d3a-9b9d-8bf8c02fe753"},{t:"I Want It (Sessions)",n:"98 plays on JuiceVault",v:0,c:"sess",id:"459e5e73-78f6-4fd1-ac53-81ba0a024683"},{t:"Shoot For You (Sessions)",n:"96 plays on JuiceVault",v:0,c:"sess",id:"116a43d3-5905-467b-8d1b-1f8d38bdd7c8"},{t:"999 (Sessions)",n:"95 plays on JuiceVault",v:0,c:"sess",id:"91bbcb72-2347-460d-9b6e-bf86e10f7602"},{t:"CB XIV (Sessions)",n:"93 plays on JuiceVault",v:0,c:"sess",id:"22b7de21-e323-4edf-84ba-94036c232f67"},{t:"Already (Sessions)",n:"91 plays on JuiceVault",v:0,c:"sess",id:"d20f6cb0-5da0-4bac-800f-13280ae26ae6"},{t:"Your Mom (Sessions)",n:"91 plays on JuiceVault",v:0,c:"sess",id:"bc46b889-daa2-4c30-8f15-8fe72d98e09b"},{t:"The Bees Knees (Sessions)",n:"90 plays on JuiceVault",v:0,c:"sess",id:"adf9b020-74d9-4df8-bbdd-e37b4c4c022c"},{t:"Zombie Shit (Sessions)",n:"90 plays on JuiceVault",v:0,c:"sess",id:"88f8c050-56e3-4f53-8b22-75676f35948d"},{t:"All Burnt Up (Sessions)",n:"88 plays on JuiceVault",v:0,c:"sess",id:"16477033-f947-4e6e-b734-c886acc82241"},{t:"Smile (Sessions)",n:"88 plays on JuiceVault",v:0,c:"sess",id:"f5aa5d7a-fa55-440a-a30c-26b5c905373a"},{t:"Juice WRLD Did (Sessions)",n:"87 plays on JuiceVault",v:0,c:"sess",id:"2b638e46-8501-4280-94d6-3ab003326d29"},{t:"Are You Happy? (Sessions)",n:"86 plays on JuiceVault",v:0,c:"sess",id:"250a41e2-8d2e-4087-bf83-4bb65e5fd349"},{t:"FUCK! (Sessions)",n:"86 plays on JuiceVault",v:0,c:"sess",id:"f5365923-9724-48ae-9330-b3f8c7c7c6d6"},{t:"Blue Day (Sessions)",n:"85 plays on JuiceVault",v:0,c:"sess",id:"aa853874-f55a-423a-859d-ed7dcc0f2c51"},{t:"Feeling (Sessions)",n:"85 plays on JuiceVault",v:0,c:"sess",id:"fb64a4d1-0c4c-4e23-b1bd-560842c9d53d"},{t:"Hate The Other Side (feat. Polo G) [Sessions]",n:"84 plays on JuiceVault",v:0,c:"sess",id:"4a172179-df88-4bca-8e3c-2c9117b8bed5"},{t:"High Again (Sessions)",n:"84 plays on JuiceVault",v:0,c:"sess",id:"0743ce50-c093-4c6d-ac61-607059b613f0"},{t:"Girl Of My Dreams (Sessions)",n:"83 plays on JuiceVault",v:0,c:"sess",id:"a044f98d-0481-4cf4-b2c8-e93204c4cc9e"},{t:"Until The Plug Comes Back Around (Sessions)",n:"83 plays on JuiceVault",v:0,c:"sess",id:"2165b5fc-f8fc-4163-9009-fff19df38ea9"},{t:"On And On (Sessions)",n:"82 plays on JuiceVault",v:0,c:"sess",id:"7d1bb043-8002-44f9-a605-ed8eb68cdbab"},{t:"Syphilis (Sessions)",n:"82 plays on JuiceVault",v:0,c:"sess",id:"b9cebbb6-fafd-4763-b55d-5a6b5d985290"},{t:"Off The Rip (Sessions)",n:"81 plays on JuiceVault",v:0,c:"sess",id:"5fcd619f-acb6-427f-9a92-6498ff57eabb"},{t:"Hide (Sessions)",n:"80 plays on JuiceVault",v:0,c:"sess",id:"bb5ee938-cbf4-4a3c-a2a9-0bf70be1575b"},{t:"My Life In A Nutshell (Sessions)",n:"80 plays on JuiceVault",v:0,c:"sess",id:"7b544fb7-a14b-4f11-8183-65ae191fa4fb"},{t:"Who Shot Cupid (Sessions)",n:"80 plays on JuiceVault",v:0,c:"sess",id:"bfc2cee1-8e54-4615-a04f-2c4666b113a8"},{t:"Flaws & Sins (Sessions)",n:"79 plays on JuiceVault",v:0,c:"sess",id:"7d17ca6f-c79b-4878-ac77-5d855d773326"},{t:"Rockets (Sessions)",n:"79 plays on JuiceVault",v:0,c:"sess",id:"4f48954b-4bfd-403e-91b9-13f808b9dec0"},{t:"In The Mix (Sessions)",n:"78 plays on JuiceVault",v:0,c:"sess",id:"b801e2b6-1ad4-4e89-89f9-1607fc122bc1"},{t:"No Coaster (feat. Polo G) (Sessions)",n:"76 plays on JuiceVault",v:0,c:"sess",id:"b8f1f6ae-9778-4842-b363-a5392cf34959"},{t:"Condone It (Sessions)",n:"74 plays on JuiceVault",v:0,c:"sess",id:"e2dfe40f-2d11-41ad-885e-0ec916ca9b05"},{t:"Miracle (Sessions)",n:"74 plays on JuiceVault",v:0,c:"sess",id:"4ee4c11a-6be6-4286-a2d5-6e051421509f"},{t:"Airport Security (Sessions)",n:"71 plays on JuiceVault",v:0,c:"sess",id:"7d9cb197-ef9b-45a4-96e4-8c22fc01f456"},{t:"Gave Her All Of Me (Sessions)",n:"71 plays on JuiceVault",v:0,c:"sess",id:"0481d357-30b0-452f-935e-a660fbcf9890"},{t:"Hypnotic (Sessions)",n:"71 plays on JuiceVault",v:0,c:"sess",id:"0f103f64-7488-4dd1-ab59-17921f1749d6"},{t:"Reach Freestyle (Sessions)",n:"71 plays on JuiceVault",v:0,c:"sess",id:"8f05db35-98d0-4e17-9efa-97768655db59"},{t:"Benji (Friends With Benefits) [Sessions]",n:"69 plays on JuiceVault",v:0,c:"sess",id:"c65b3107-1a3f-4f10-94f4-910c14e487b0"},{t:"Desire (Sessions)",n:"69 plays on JuiceVault",v:0,c:"sess",id:"53d81dad-eb03-41f2-a77d-be585024282e"},{t:"Empty (Sessions)",n:"69 plays on JuiceVault",v:0,c:"sess",id:"6e11633c-fd76-4ce6-a021-3d6cef9d2f27"},{t:"Ha-Ha (Sessions)",n:"69 plays on JuiceVault",v:0,c:"sess",id:"79030fc4-74df-45b2-9317-a18c9087b2e0"}],_wantedSorted=[],_wantedEditing=null,_wantedOpen={},_wantedCollapsed={},_wantedReplyTo=null,_wantedFilter="all",_wantedSearch="",_wantedServer={tracks:[],votes:{},replies:{},myVotes:{}},_wantedUserId=localStorage.getItem("wantedUserId")||(function(){var u="u"+Date.now().toString(36)+Math.random().toString(36).slice(2,10);localStorage.setItem("wantedUserId",u);return u})();function _wantedGet(){fetch("/api/wanted?user="+encodeURIComponent(_wantedUserId),{cache:"no-store"}).then(function(r){return r.json()}).then(function(d){if(!d.error){_wantedServer=d;_wantedFetched=!0;renderWantedVault();_syncFavGate()}}).catch(function(){})}function _wantedPost(action,payload){payload=payload||{};payload.action=action;payload.user=payload.user||_wantedUserId;fetch("/api/wanted",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)}).then(function(r){return r.json()}).then(function(d){if(d.error)showToast(d.error,"error",2500);else{_wantedServer=d;_wantedFetched=!0;renderWantedVault();_syncFavGate()}}).catch(function(){showToast("Can't reach the server","error",2500);_wantedGet()})}function initWanted(){_wantedGet()}function ownerAutoUnlock(){var c=localStorage.getItem("ownerCode");if(c){var inp=document.getElementById("owner-code-input");if(inp)inp.value=c;ownerUnlock()}}function ownerUnlockByUser(uid){if(!uid)return;if(localStorage.getItem("ownerByUser")==="1"){ownerAutoUnlock();return}var btn=document.getElementById("owner-unlock-btn");if(btn)btn.disabled=true;fetch("/api/stats?user="+encodeURIComponent(uid),{cache:"no-store"}).then(function(r){return r.text().then(function(txt){var d=null;try{d=JSON.parse(txt)}catch(e){}return d})}).then(function(d){if(d.error||!d.totals){if(btn)btn.disabled=false;return}renderOwnerStats(d);var box=document.getElementById("owner-login-box");if(box)box.style.display="none";var p=document.getElementById("owner-stats");if(p)p.style.display="";localStorage.setItem("ownerByUser","1");window.__ownerStatsURL="/api/stats?user="+encodeURIComponent(uid)}).catch(function(){if(btn)btn.disabled=false})}function trackVisit(page){try{page=page||"home";var now=Date.now(),lk="ac_lv_"+page;try{var lp=parseInt(sessionStorage.getItem(lk)||"0",10);if(now-lp<30000)return;sessionStorage.setItem(lk,String(now))}catch(e){}try{if(!localStorage.getItem("wantedAuthUser"))return;}catch(e){}fetch("/api/visit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({uid:_wantedUserId,page:page,ua:typeof navigator!=="undefined"&&navigator.userAgent?String(navigator.userAgent).slice(0,300):""})}).catch(function(){})}catch(e){}}function linkDiscord(){var w=window.open("/api/discord/login?uid="+encodeURIComponent(_wantedUserId)+"&mode=popup","discordAuth","width=520,height=680");if(!w)window.location.href="/api/discord/login?uid="+encodeURIComponent(_wantedUserId)}window.addEventListener("message",function(ev){if(ev.data&&ev.data.type==="discord-linked"){if(ev.origin!==window.location.origin)return;showToast("Discord linked","success",2000);_wantedGet()}});function refreshDiscordBtn(){var b=document.getElementById("wanted-discord-btn");if(!b)return;var dis=document.getElementById("wanted-disconnect-btn"),n=_wantedServer.me&&_wantedServer.me.discord?String(_wantedServer.me.discord):"";if(n){b.innerHTML='<i class="fab fa-discord mr-1"></i>'+escWanted(n);if(b.classList)b.classList.add("linked");if(dis)dis.style.display="inline-flex"}else{b.innerHTML='<i class="fab fa-discord mr-1"></i>Link Discord';if(b.classList)b.classList.remove("linked");if(dis)dis.style.display="none"}}function disconnectDiscord(){_wantedPost("disconnect",{})}function ownerUnlock(){var c=document.getElementById("owner-code-input");if(!c||!c.value.trim())return;var btn=document.getElementById("owner-unlock-btn");if(btn)btn.disabled=true;fetch("/api/stats?code="+encodeURIComponent(c.value.trim()),{cache:"no-store"}).then(function(r){return r.text().then(function(txt){var d=null;try{d=JSON.parse(txt)}catch(e){}return {status:r.status,data:d,text:txt}})}).then(function(res){var d=res.data;if(!d){var limited=/Error 1046|rate limited/i.test(res.text||"");showToast(limited?"The site is rate limited - the passcode is not the problem. Try again shortly.":"The server sent something unexpected","error",3500);if(btn)btn.disabled=false;return}if(d.error){showToast(d.error==="forbidden"?"Wrong passcode":("Stats error: "+String(d.error)),"error",2500);if(btn)btn.disabled=false;return}try{renderOwnerStats(d)}catch(err){showToast("The statistics could not be drawn: "+String((err&&err.message)||err),"error",3500);if(btn)btn.disabled=false;return}var box=document.getElementById("owner-login-box");if(box)box.style.display="none";var p=document.getElementById("owner-stats");if(p)p.style.display="";localStorage.setItem("ownerCode",c.value.trim());window.__ownerStatsURL="/api/stats?code="+encodeURIComponent(c.value.trim())}).catch(function(){showToast("Can't reach the server","error",2500);if(btn)btn.disabled=false})}function escNum(n){return Number(n||0).toLocaleString()}function ownerRow(k,v){return'<div class="owner-row"><span class="owner-row-k">'+escWanted(k)+'</span><span class="owner-row-v">'+escWanted(v)+'</span></div>'}function ownerBlock(title,rows){return'<div class="owner-block"><p class="owner-block-title">'+escWanted(title)+'</p><div class="owner-rows">'+(rows&&rows.length?rows.join(""):'<p class="owner-empty">No data</p>')+'</div></div>'}function renderOwnerStats(d){var e=document.getElementById("owner-stats");if(!e)return;var __keep=[];try{var __k=document.querySelector("#owner-search-sec");if(__k)__keep.push(__k);}catch(__e){}var __restore=__keep;var t=d.totals||{},w=d.wanted||{},h='<div class="owner-grid">';h+='<div class="owner-stat"><span class="owner-stat-num">'+escNum(t.visits)+'</span><span class="owner-stat-label">Total visits</span></div>';h+='<div class="owner-stat"><span class="owner-stat-num">'+escNum(w.votes)+'</span><span class="owner-stat-label">Votes</span></div>';h+='<div class="owner-stat"><span class="owner-stat-num">'+escNum(w.replies)+'</span><span class="owner-stat-label">Replies</span></div>';h+='<div class="owner-stat"><span class="owner-stat-num">'+escNum(t.uniques)+'</span><span class="owner-stat-label">Unique visitors</span></div>';h+='</div>';var maxDay=1;(d.perDay||[]).forEach(function(y){if(y.day!=="*older"&&(y.visits||0)>maxDay)maxDay=y.visits;});var days=[];(d.perDay||[]).forEach(function(x){days.push('<div class="owner-day'+(x.day==="*older"?" owner-day-older":"")+'"><span class="owner-day-date">'+escWanted(x.day==="*older"?"earlier":x.day)+'</span><span class="owner-day-bar"><span class="owner-day-fill" style="width:'+Math.min(100,Math.round(100*(x.visits||0)/maxDay))+'%"></span></span><span class="owner-day-num">'+escNum(x.visits)+'</span></div>')});h+=ownerBlock("Visits per day (last 2 weeks + older)",days);var pages=[];(d.perPage||[]).forEach(function(x){pages.push(ownerRow(x.page||"home",escNum(x.visits)))});h+=ownerBlock("By page",pages);var countries=[];(d.perCountry||[]).forEach(function(x){countries.push(ownerRow(x.country||"unknown",escNum(x.visits)))});h+=ownerBlock("By country",countries);var tops=[];(d.topTracks||[]).forEach(function(x){tops.push(ownerRow(x.track_id,escNum(x.n)))});h+=ownerBlock("Top voted tracks",tops);var recs=[];(d.recentReplies||[]).forEach(function(x){recs.push(ownerRow((x.user_name||"?")+" on "+x.track_id,String(x.body||"").slice(0,30)))});h+=ownerBlock("Recent replies",recs);var links=[];(d.discordLinks||[]).forEach(function(x){links.push(ownerRow(x.display_name,x.linked_at))});h+=ownerBlock("Linked Discord accounts",links);e.innerHTML=h;__restore.forEach(function(__k){try{e.appendChild(__k);}catch(__e2){}});;var pan=document.getElementById("owner-panel");if(pan)pan.classList.add("owner-active");var bak=document.getElementById("owner-backdrop");if(bak)bak.classList.add("show");var cb=document.getElementById("ownerCloseBtn");function closeOwnerPanel(){if(pan)pan.classList.remove("owner-active");if(bak)bak.classList.remove("show");if(cb)cb.style.display="none"}if(cb)cb.onclick=closeOwnerPanel;if(bak)bak.onclick=closeOwnerPanel}function addWantedTrack(){var e=document.getElementById("wanted-add-input");if(e&&e.value.trim()){var t=e.value.trim(),note="Juice WRLD";_wantedPost("nominate",{track:t,note:note});e.value=""}}function setWantedFilter(f){_wantedFilter=f;var b=document.querySelectorAll(".wanted-filter-btn");for(var i=0;i<b.length;i++)b[i].className=b[i].className.replace(/ active/g,"");var el=document.querySelector('.wanted-filter-btn[data-f="'+f+'"]');if(el)el.className+=" active";renderWantedVault()}function wantedSearch(v){_wantedSearch=(v||"").toLowerCase().trim();renderWantedVault()}function voteWantedIdx(e){var t=_wantedSorted[e];if(!t)return;if(!_wantedServer.me||!_wantedServer.me.discord){showToast("Link Discord to vote","error",2500);return}_wantedPost("vote",{track:t.t})}function replyWantedIdx(f){var u=_wantedSorted[f];if(!u)return;var me=_wantedServer.me||{},nm=me.discord?String(me.discord):"",mi=document.getElementById("wanted-reply-input-"+f),tx=mi?mi.value.trim():"";if(!tx||!nm)return;var rt=_wantedReplyTo&&_wantedReplyTo.f===f?_wantedReplyTo:null;var rl=_wantedServer.replies[u.t]||[];rl.push({id:"tmp"+Date.now(),u:nm,a:me.avatar||"",r:tx,t:new Date().toISOString(),e:null,at:rt?String(rt.name):""});_wantedServer.replies[u.t]=rl;_wantedOpen[f]=true;if(mi){mi.value="";mi.placeholder="Reply to this track..."}_wantedReplyTo=null;renderWantedVault();_wantedPost("reply",{track:u.t,text:tx,parent:rt?rt.id:null})}function replyToWanted(f,rid,name){_wantedReplyTo={f:f,id:rid,name:String(name).slice(0,24)};_wantedOpen[f]=true;renderWantedVault();var inp=document.getElementById("wanted-reply-input-"+f);if(inp){inp.placeholder="Reply to @"+String(name).slice(0,24)+"...";inp.focus()}}function toggleWantedThread(f){_wantedOpen[f]=!_wantedOpen[f];renderWantedVault()}function deleteWantedReply(f,rid){_wantedPost("deleteReply",{id:rid})}function editWantedReply(f,rid){_wantedEditing={f:f,id:rid};_wantedOpen[f]=true;renderWantedVault()}function cancelWantedEdit(){_wantedEditing=null;renderWantedVault()}function saveWantedReply(f,rid){var mi=document.getElementById("wanted-edit-input-"+f+"-"+rid),tx=mi?mi.value.trim():"";if(!tx)return;_wantedPost("editReply",{id:rid,text:tx});_wantedEditing=null}function _findWantedReply(rp,pid,uname){if(!rp)return null;for(var i=0;i<rp.length;i++){if((!pid||rp[i].p===pid)&&String(rp[i].u)===String(uname))return rp[i];if(rp[i].p===pid){var deep=_findWantedReply(rp,rp[i].id,uname);if(deep)return deep}}return null}
function scrollToWantedReply(replyId){if(!replyId)return;var el=document.querySelector('[data-reply-id="'+replyId+'"]');if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('highlight');setTimeout(function(){el.classList.remove('highlight')},1500)}}
function cancelReplyWanted(){$wantedReplyTo=null;renderWantedVault()}
function escWanted(e){return String(e||"").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;")}function relWanted(t){var d=Date.now()-Date.parse(t);if(isNaN(d))return"";var s=Math.floor(d/1e3);if(s<60)return"just now";if(s<3600)return Math.floor(s/60)+"m ago";if(s<86400)return Math.floor(s/3600)+"h ago";return Math.floor(s/86400)+"d ago"}function wantedAvatarHtml(q){var u=String((q&&q.u)||"?"),s=String(u).replace(/^\s+/,""),ch=s?String(s).charAt(0).toUpperCase():"?";if(!/[A-Z0-9]/.test(ch))ch="?";var h=0;for(var k=0;k<u.length;k++)h=(h*31+u.charCodeAt(k))%360;return '<span class="wanted-reply-avatar-wrap" style="background:hsl('+h+',55%,32%)"><span class="wanted-reply-avatar-initial">'+escWanted(ch)+'</span>'+(q&&q.a?'<img decoding="async" class="wanted-reply-avatar-img" src="'+escWanted(q.a)+'" alt="" onerror="this.style.display=\'none\'">':'')+'</span>'}function wantedThreadChildren(rp,pid){var c=[],k=0;for(;k<rp.length;k++){if(pid?rp[k].p===pid:!rp[k].p)c.push(rp[k])}return c}function wantedCollapsedCount(rp,pid){var c=wantedThreadChildren(rp,pid),n=0,k=0;for(;k<c.length;k++){n+=1;n+=wantedCollapsedCount(rp,c[k].id)}return n}function wantedVoteBox(i2,q){var me=_wantedServer.me||{},my=_wantedServer.myReplyVotes?_wantedServer.myReplyVotes[q.id]||0:0,has=!!me.discord,sc=q.v||0,up,dn;up=has?'<button class="wanted-vote-arrow'+(my===1?' on':'')+'" onclick="event.stopPropagation();voteReplyWanted('+i2+','+q.id+',1)" title="Upvote"><i class="fas fa-chevron-up"></i></button>':'<span class="wanted-vote-arrow'+(my===1?' on':'')+'"><i class="fas fa-chevron-up"></i></span>';dn=has?'<button class="wanted-vote-arrow down'+(my===-1?' on':'')+'" onclick="event.stopPropagation();voteReplyWanted('+i2+','+q.id+',-1)" title="Downvote"><i class="fas fa-chevron-down"></i></button>':'<span class="wanted-vote-arrow down'+(my===-1?' on':'')+'"><i class="fas fa-chevron-down"></i></span>';return '<div class="wanted-vote-box">'+up+'<span class="wanted-vote-score'+(my?' voted':'')+'">'+(sc>0?'+'+sc:''+sc)+'</span>'+dn+'</div>'}function wantedUserHtml(q){var body='<span class="wanted-reply-user">'+wantedAvatarHtml(q)+escWanted(q.u)+(q.e?'<span class="wanted-edited-badge">edited</span>':'')+'</span>';return q.d?'<button type="button" class="wanted-reply-user-btn" title="View profile" onclick="event.stopPropagation();openWantedProfile(\''+q.d+'\')">'+body+'</button>':body}function openWantedProfile(did){if(window.openProfile){window.openProfile(did,true)}}function closeWantedProfile(){var m=document.getElementById("profileViewModal");if(m)m.classList.remove("open")}function pvStat(ico,val,lbl){return '<div class="pv-stat"><i class="fas '+ico+'"></i><b>'+val+'</b><span>'+lbl+'</span></div>'}function renderWantedProfile(wrap,d){var pr=d.profile||{},st=d.stats||{},name=pr.name||"999",handle=d.handle||"9",banner=pr.banner?'<div class="pv-banner"><img decoding="async" src="'+escWanted(pr.banner)+'" alt="" onerror="this.style.display=\'none\'"></div>':'<div class="pv-banner pv-banner-default"></div>',avatar=pr.avatar?'<img decoding="async" src="'+escWanted(pr.avatar)+'" alt="" onerror="this.style.display=\'none\'">':'<span>'+handle+'</span>',status=pr.status||"Online",links=(d.links||[]).map(function(l){return l&&l.url?'<a class="pv-link" href="'+escWanted(l.url)+'" target="_blank" rel="noopener"><i class="fas fa-link"></i>'+escWanted(l.label||l.url)+'</a>':''}).join("")||'<p class="pv-none">No links shared</p>',plays=d.topPlays&&d.topPlays.length?d.topPlays.slice(0,5).map(function(t){return '<div class="pv-top"><span class="pv-top-num">'+escWanted(t.track_id)+'</span><span class="pv-top-cnt">'+t.n+' plays</span></div>'}).join(""):'<p class="pv-none">No plays recorded yet</p>',pls=d.playlists&&d.playlists.length?d.playlists.slice(0,6).map(function(p){return '<div class="pv-pl" style="'+(p.color?escWanted(p.color):'')+'"><div class="pv-pl-info"><b>'+escWanted(p.name)+'</b><span>'+p.count+' tracks</span></div></div>'}).join(""):'<p class="pv-none">No playlists</p>';wrap.innerHTML='<div class="pv-banner-wrap">'+banner+'</div><div class="pv-body"><div class="pv-top-row"><div class="pv-avatar">'+avatar+'</div><div class="pv-id"><h3>'+escWanted(name)+'</h3><p>'+handle+'</p><span class="pv-status" style="color:'+(status==="Online"?"#22c55e":status==="Idle"?"#f59e0b":"#94a3b8")+'"><i class="fas fa-circle" style="font-size:6px"></i> '+escWanted(status)+'</span></div></div>'+(pr.joined?'<p class="pv-joined"><i class="fas fa-calendar"></i> Joined '+escWanted(String(pr.joined).slice(0,10))+'</p>':'')+(pr.bio?'<p class="pv-bio">'+escWanted(pr.bio)+'</p>':'')+'<div class="pv-stats">'+pvStat("fa-headphones",st.plays||0,"plays")+pvStat("fa-clock",st.hours||0,"hours")+pvStat("fa-heart",st.favorites||0,"favs")+pvStat("fa-vote-yea",st.votes||0,"votes")+pvStat("fa-comment",st.replies||0,"replies")+'</div><div class="pv-block"><div class="pv-block-title">Links</div><div class="pv-links">'+links+'</div></div><div class="pv-block"><div class="pv-block-title">Top plays</div><div class="pv-tops">'+plays+'</div></div><div class="pv-block"><div class="pv-block-title">Playlists</div><div class="pv-pls">'+pls+'</div></div></div>'}function wantedReplyHtml(rp,i2,q){if(_wantedEditing&&_wantedEditing.f===i2&&_wantedEditing.id===q.id)return '<div class="wanted-reply wanted-reply-edit"><div class="wanted-vote-box"></div><div class="wanted-reply-main"><div class="wanted-reply-head"><span class="wanted-reply-user">'+wantedAvatarHtml(q)+escWanted(q.u)+'</span><span class="wanted-reply-time">editing</span></div><textarea id="wanted-edit-input-'+i2+'-'+q.id+'" maxlength="500" class="wanted-edit-input" rows="2">'+escWanted(q.r)+'</textarea><div class="wanted-reply-actions"><button onclick="saveWantedReply('+i2+','+q.id+')" class="wanted-edit-save">Save</button><button onclick="cancelWantedEdit()" class="wanted-edit-cancel">Cancel</button></div></div></div>';var me=_wantedServer.me||{},replyRef='';if(q.at){var refMsg=_findWantedReply(rp,q.p||null,q.at);var refPreview=refMsg?escWanted(String(refMsg.r||'').slice(0,60)):'...';replyRef='<div class="wanted-reply-ref" onclick="event.stopPropagation();scrollToWantedReply(\''+escWanted(q.p||'')+'\')" title="Click to see original message"><i class="fas fa-reply wanted-reply-ref-icon"></i><span class="wanted-reply-ref-user">@'+escWanted(q.at)+'</span><span class="wanted-reply-ref-text">'+refPreview+'</span></div>'}var inner='<div class="wanted-reply-head">'+wantedUserHtml(q)+'<span class="wanted-reply-time">'+relWanted(q.t)+'</span></div>'+replyRef+'<p class="wanted-reply-text">'+escWanted(q.r)+'</p><div class="wanted-reply-actions">'+(me.discord?'<button onclick="replyToWanted('+i2+','+q.id+','+JSON.stringify(escWanted(q.u))+')" class="wanted-reply-action" title="Reply"><i class="fas fa-reply"></i></button>':'')+(me.id&&me.id===q.d?'<button onclick="editWantedReply('+i2+','+q.id+')" class="wanted-reply-action" title="Edit"><i class="fas fa-pen"></i></button><button onclick="deleteWantedReply('+i2+','+q.id+')" class="wanted-reply-action wanted-reply-action-del" title="Delete"><i class="fas fa-trash"></i></button>':'')+'</div></div>';return '<div class="wanted-reply" data-reply-id="'+q.id+'">'+wantedVoteBox(i2,q)+'<div class="wanted-reply-main">'+inner+'</div><div class="wanted-reply-children">'+wantedThreadHtml(rp,i2,q.id)+'</div></div>'}function wantedThreadHtml(rp,i2,pid){var kids=wantedThreadChildren(rp,pid),out=[],k=0;for(;k<kids.length;k++){out.push(wantedReplyHtml(rp,i2,kids[k]))}return out.join("")}function voteReplyWanted(i2,id,v){if(!_wantedServer.me||!_wantedServer.me.discord){showToast("Link Discord to vote","error",2000);return}fetch('/api/wanted',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'voteReply',id:id,value:v,user:_wantedUserId})}).then(function(r){return r.json()}).then(function(d){if(d&&d.error){showToast(d.error,"error",2000);return}_wantedGet()}).catch(function(){showToast("Vote failed","error",2000)})}function toggleCollapseWanted(i2,pid){_wantedCollapsed[pid]=!_wantedCollapsed[pid];renderWantedVault()}function renderWantedVault(){var e=document.getElementById("wanted-list");if(!e)return;var _ws=document.getElementById("page-section-wanted");if(_ws&&!_ws.classList.contains("active"))return;var sv=_wantedServer,s=[],i=0;for(var t=0;t<wantedSeed.length;t++){var o=wantedSeed[t];s.push({t:o.t,n:o.n,v:(sv.votes[o.t]||0),id:o.id||"",c:o.c||"leak"})}for(var c=0;c<sv.tracks.length;c++){var g=sv.tracks[c];s.push({t:g.t,n:g.n,v:(sv.votes[g.t]||0),id:"",c:"nom"})}var f=_wantedFilter,q=_wantedSearch;if(f!=="all")s=s.filter(function(x){return x.c===f});if(q){s=s.filter(function(x){return x.t.toLowerCase().indexOf(q)>=0||x.n.toLowerCase().indexOf(q)>=0})}s.sort(function(b,d){return d.v-b.v}),_wantedSorted=s;var h="";for(var i2=0;i2<s.length;i2++){var u=s[i2],m=!!sv.myVotes[u.t],rp=sv.replies[u.t]||[],lnk=u.id?'<a href="https://juicevault.xyz/archive/'+u.id+'" target="_blank" rel="noopener" class="wanted-listen"><i class="fas fa-music mr-1 text-[9px]"></i>Listen on JuiceVault</a>':'',open=_wantedOpen[i2]===true||(_wantedOpen[i2]!==false&&rp.length>0),badge=u.c==="sess"?'<span class="wanted-badge sess">Sessions</span>':u.c==="nom"?'<span class="wanted-badge nom">Nom</span>':'<span class="wanted-badge leak">Leak</span>';h+='<div class="wanted-item hub-panel"><div class="wanted-item-top"><div class="flex-1 min-w-0"><div class="wanted-title-row"><p class="text-sm font-bold text-white/90">'+escWanted(u.t)+'</p>'+badge+'</div><p class="text-[10px] text-gray-500 mt-0.5">'+escWanted(u.n)+'</p></div><div class="text-right flex-shrink-0 flex flex-col items-end gap-1.5"><div class="text-[11px] font-mono font-bold text-amber-300/90">'+u.v+' <span class="text-gray-600 font-normal">votes</span></div><button onclick="'+(sv.me&&sv.me.discord?'voteWantedIdx('+i2+')':'linkDiscord()')+'" class="wanted-vote-btn'+(m?" voted":"")+(sv.me&&sv.me.discord?"":" wanted-vote-link")+'">'+(m?"&#10003; Voted":(sv.me&&sv.me.discord?"&#9650; Vote":'<i class="fab fa-discord mr-1"></i>Link to vote'))+'</button></div></div><div class="wanted-item-bar">'+lnk+'<button id="wanted-reply-toggle-'+i2+'" onclick="toggleWantedThread('+i2+')" class="wanted-reply-toggle'+(open?" open":"")+'"><i class="fas fa-comment-dots mr-1 text-[9px]"></i>'+rp.length+' '+(rp.length===1?"reply":"replies")+'</button></div><div class="wanted-replies" id="wanted-replies-'+i2+'" style="display:'+(open?"block":"none")+'"><div class="wanted-reply-list">'+(rp.length?wantedThreadHtml(rp,i2,0):'<p class="text-gray-600 text-[10px] py-2 italic">No replies yet &mdash; start the thread.</p>')+'</div><div class="wanted-reply-form">'+(sv.me&&sv.me.discord?'<span class="wanted-disc-name" title="Verified via Discord">'+(sv.me.avatar?'<img decoding="async" class="wanted-disc-avatar" src="'+escWanted(sv.me.avatar)+'" alt="" onerror="this.style.display=\'none\'">':'<i class="fab fa-discord mr-1"></i>')+escWanted(sv.me.discord)+'</span><input id="wanted-reply-input-'+i2+'" placeholder="Reply to this track..." maxlength="200" class="wanted-reply-input"><button onclick="replyWantedIdx('+i2+')" class="wanted-reply-send"><i class="fas fa-paper-plane"></i></button><div class="wanted-typing-indicator" style="display:none"></div>':'<button class="wanted-link-prompt" onclick="linkDiscord()"><i class="fab fa-discord mr-1"></i>Link Discord to reply</button>')+'</div></div></div>'}e.innerHTML=h||'<p class="wanted-empty">No tracks match this filter.</p>';var sv2=document.getElementById("wanted-stats-votes");if(sv2){var tv=0;for(var q2=0;q2<s.length;q2++)tv+=s[q2].v;sv2.textContent=tv}var cl=document.getElementById("wanted-countline");if(cl){cl.textContent=s.length+" "+(s.length===1?"track":"tracks")+(q?" matching search":"")}var fc=document.querySelectorAll(".wanted-filter-btn");for(var fi=0;fi<fc.length;fi++){var df=fc[fi].getAttribute("data-f"),cnt=df==="all"?wantedSeed.length+sv.tracks.length:wantedSeed.filter(function(x){return (x.c||"leak")===df}).length+sv.tracks.filter(function(x){return df==="nom"}).length;var span=fc[fi].querySelector(".wanted-fcount");if(span)span.textContent=cnt}refreshDiscordBtn()}var artistData=[{name:"AGreatIstone",pfp:null,color:"hsl(160,60%,45%)",tracks:[["Astray","Astray.png"],["Back In Chicago","Back In Chicago.png"],["Be Here","Be Here.png"],["Blindfold","Blind Fold.png"],["Blood, Sweat, Tears","Blood. Sweat, Tears.png"],["Codeine Cowboys","Codeine Cowboys.png"],["Kicks","Kicks.png"],["Migraine","Migraine.png"],["No Time","No Time.png"],["Out My Face","Out My Face.png"],["Percaholic","Percaholic.png"],["Plight","Plight.png"],["Python","Python.png"],["Race Beginning","Race Beginning.png"],["Racks In","Racks In.png"],["Set Me Free","Set Me Free.png"],["Sleep Paralysis","Sleep Paralysis.png"],["Don't Go","Don't Go.png"]]},{name:"Alebvf",pfp:"Alebvf.png",color:"hsl(200,60%,50%)",links:[{icon:"instagram",url:"https://www.instagram.com/alebvf_07/",text:"IG"},{icon:"paintbrush",url:"https://alebvf.lovable.app/",text:"Comms Open"},{icon:"images",url:"https://ko-fi.com/alebvf",text:"Gallery"}],tracks:[["Late Night","Late Night.png"],["Pour Up A 6","Pour Up A 6.png"]]},{name:"Az",pfp:null,color:"hsl(180,60%,50%)",tracks:[["Boondocks","Boondocks.png"],["Dukes","Dukes.png"],["Haze","Haze.png"],["Honest","Honest.png"],["Hook","Hook.png"],["Track Race","Track Race.png"],["Codeine Guzzler","Codeine Guzzler.png"]]},{name:"BaileysArtWrld",pfp:null,color:"hsl(30,50%,55%)",tracks:[["Soda Pop","Soda Pop.png"]]},{name:"Bradley",pfp:"Bradley.png",color:"hsl(0,60%,50%)",tracks:[["Amazing","Amazing.png"],["Lost Myself","Lost Myself.png"]]},{name:"Brook",pfp:"Brook.png",color:"hsl(190,100%,60%)",bio:"she/her · loveisntfree",links:[{icon:"star",url:"https://weloveyoubrook.straw.page",text:"Strawpage"}],tracks:[["Alkaline","Alkaline.png"],["Billy Idol","Billy Idol.png"],["Blow Ya Brains","Blow Ya' Brains.png"],["Body Bag","Body Bag.png"],["Break","Break.png"],["Game","Game.png"],["Golden","Golden.png"],["Hate Me Later","Hate Me Later.png"],["In My Bag","In My Bag.png"],["Lead","Lead.png"],["Made It Work","Made It Work.png"],["Monster","Monster.png"],["On My Ex","On My Ex Dont Know How To Act.png"],["Outta Pocket","Outta Pocket.png"],["Plug","Plug.png"],["Got Nothing On Me","Got Nothing On Me.png"],["Purple Moncler","Purple Moncler.png"],["Rockets","Rockets.png"],["Slasher","Slasher.png"],["Stick Talk","Stick Talk.png"],["Take No Chance","Take No Chance.png"],["The Race","The Race.png"],["Unload","Unload.png"],["Ur Not The Boss","Ur Not The Boss.png"],["Wavy","Wavy.png"],["Codeine Casket","Codeine Casket.png"],["Whip","Whip.png"],["Z Nation","Z Nation.png"]]},{name:"Carson",pfp:"Carson.png",color:"hsl(40,80%,50%)",tracks:[["Dark Place","Dark Place.png"],["Fenty","Fenty.png"],["I Wonder What's Wrong","I Wonder What's Wrong.png"],["Lost In My Head","Lost In My Head.png"],["My Phone","My Phone.png"],["Pause","Pause.png"],["Road Runner","Road Runner.png"],["Shot 'Em Down","Shot Em Down.png"],["Tempted","Tempted.png"],["Tick Tock","Tick Tock.png"],["To The Grave","To The Grave.png"],["Underwrld","Underwrld.png"],["You Ain't Safe","You Ain't Safe.png"],["Zombie","Zombie.png"]]},{name:"Davi",pfp:"Davi.png",color:"hsl(340,70%,50%)",tracks:[["Life's A Book","Lifes A Book.png"]]},{name:"Deej",pfp:null,color:"hsl(270,60%,55%)",tracks:[["Lit","Lit.png"]]},{name:"Isa",pfp:"Isa.png",color:"hsl(300,60%,50%)",tracks:[["Drown","Drown.png"],["Rush","Rush.png"]]},{name:"Jxsha",pfp:null,color:"hsl(240,50%,55%)",tracks:[["Wrong Side Of The Bed","Wrong Side Of The Bed.png"]]},{name:"Lila",pfp:"Lila.png",color:"hsl(330,70%,55%)",tracks:[["Another Way","Another Way.png"],["Big Swag","Big Swag.png"],["Bottle","Bottle.png"],["Cosby","Cosby.png"],["Piguet Drip","Piguet Drip.png"],["Slenderman","Slenderman.png"],["What Else","What Else.png"]]},{name:"MrTee",pfp:null,color:"hsl(50,60%,45%)",tracks:[["Keep Your Eyes Up","Keep Your Eyes Up.png"],["Late Night Thoughts","Late Night Thoughts.png"],["Open Up","Open Up.png"],["Ratio","Ratio.png"]]},{name:"Mxchael",pfp:"Mxchael.png",color:"hsl(30,60%,50%)",links:[{icon:"twitter",url:"https://www.twitter.com/mxchaelart",text:"X/Twitter"},{icon:"instagram",url:"https://www.instagram.com/mxchaelart",text:"Instagram"}],tracks:[["See The Difference","See The Difference.png"]]},{name:"Racks",pfp:null,color:"hsl(140,50%,45%)",tracks:[["Cold Summer","Cold Summer.png"],["Murda Gang","Murda Gang.png"]]},{name:"Raiden",pfp:"Raiden.png",color:"hsl(270,100%,70%)",links:[{icon:"link",url:"https://solo.to/deathatheart",text:"solo.to"},{icon:"crosshairs",url:"https://guns.lol/deathatheart",text:"guns.lol"},{icon:"star",url:"https://raidenxdd.carrd.co/",text:"Carrd"}],tracks:[["All In","All In.png"],["All On My Own","All On My Own.png"],["Racks Out","Racks Out.png"],["Better Off Alone","Better Off Alone.png"],["Bigger","Bigger.png"],["Bullet For My Valentine","Bullet For My Valentine.png"],["Busch","Busch.png"],["Chimp","Chimp.png"],["Christian","Christian.png"],["Chrome","Chrome.png"],["Cookie Crisp","Cookie Crisp.png"],["Coraline","Coraline.png"],["Cursed","Cursed.png"],["DarkSide","DarkSide.png"],["Demo Wreck","Demk Wreck.png"],["Deprived","Deprived.png"],["Diors","Diors.png"],["Do The Most","Do The Most.png"],["Don't Play","Don't Play.png"],["Emotional Overdose","Emotional Overdose.png"],["Extra","Extra.png"],["Eye's Closed","Eye's Closed.png"],["Feel Like A God","Feel Like A God.png"],["Finessin'","Finessin'.png"],["Flavor","Flavor.png"],["Four Words","Four Words.png"],["Friends Die","Friends Die.png"],["Get Over It","Get Over It.png"],["Go","Go.png"],["Golden X Get Away","Golden X Get Away.png"],["Gucci Purse","Gucci Purse.png"],["Heavy","Heavy.png"],["Here I Go Again","Here I Go Again.png"],["Hold My Hand","Hold My Hand.png"],["Hope U Understand","Hope U Understand.png"],["Hourglass","Hourglass.png"],["I See Everything","I See Everything.png"],["I Wanna","I Wanna.png"],["In A Mix","In A Mix.png"],["In This Bitch","In This Bitch.png"],["Insanity","Insanity.png"],["Juck","Juck.png"],["Juicy","Juicy.png"],["Karma","Karma.png"],["Like A Riff","Like A Riff.png"],["Lock Box","Lock Box.png"],["London Tipton","Lodon Tipton.png"],["Lonely Road","Lonely Road.png"],["Love Ain't Meant For Demons","Love Ain't Meant For Demons.png"],["Love Over There","Love Over There.png"],["Make It Sell","Make It Sell.png"],["McLaren Drive","McLaren Drive.png"],["Misery Avenue","Misery Avenue.png"],["Moncler Year","Moncler Year.png"],["Money Hunt","Money Hunt.png"],["My Bad","My Bad.png"],["Never Switch","Never Switch.png"],["New Girl","New Girl.png"],["New Man","New Man.png"],["No Love, No Trust","No Love, No Trust.png"],["No Smoke","No Smoke.png"],["No Trespassing","No Trespassing.png"],["Not An Option","Not An Option.png"],["Numb The Pain","Numb The Pain.png"],["Obsessed","Obsessed.png"],["On & On","On On.png"],["On Tour","On Tour.png"],["Overdose","Overdose.png"],["Oxy In The Dark","Oxy In The Dark.png"],["Porridge","Porridge.png"],["Possessed","Possessed.png"],["Purple Devil","Purple Devil.png"],["Pursuit","Pursuit.png"],["Rob A Bank","Rob A Bank.png"],["Reach","Reach.png"],["Rockstar Status","Rockstar Status.png"],["Rose Petals","Rose Petals.png"],["Rotate","Rotate.png"],["Shoot For Love","Shoot For Love.png"],["Sidekick","Sidekick.png"],["Smoke","Smoke.png"],["Some More","Some More.png"],["Spanglish","Spanglish.png"],["Starstruck","Starstruck.png"],["To The Face","To The Face.png"],["Toxic Humans","Toxic Humans.png"],["Traveling The World","Traveling The World.png"],["Trick Or Treat","Trick Or Treat.png"],["Twins","Twins.png"],["Under Her Skin","Under Her Skin.png"],["Way Too Many","Way Too Many.png"],["Wrong Lyrics, Right Songs","Wrong Lyrics, Right Songs.png"],["Young Nigga Rich","Young Nigga Rich.png"],["Zaxbys","Zaxbys.png"],["Will","Will.png"],["Codeine Music","Codeine Music.png"],["Mr. Heartbreak","Mr Heartbreak.png"]]},{name:"Rashy",pfp:"Rashy.png",color:"hsl(25,80%,50%)",tracks:[["A-Ok","A-Ok.png"],["All The Same","All The Same.png"],["Back On It","Back On It.png"],["Bloody Blade","Bloody Blade.png"],["Dolce","DoIce.png"],["Dover","Dover.png"],["Dream","Dream.png"],["Hairline Trigger","Hairline Trigger.png"],["Larry Bird","Larry Bird.png"],["Let It Buss","Let It Buss.png"],["Me","Me.png"],["Nightmare","Nightmare.png"],["On Your Mind","On Your Mind.png"],["Prada","Prada.png"],["Problem","Problem.png"],["Start It Up","Start It Up.png"],["Task Force","Task Force.png"],["That Sad Shit","That Sad Shit.png"],["Tonight","Tonight.png"],["Tsunami Soul 2","Tsunami_Soul 2.png"],["Wait 4 Me","Wait 4 Me.png"],["Codeine Cobain","Codeine Cobain.png"]]},{name:"Rider",pfp:null,color:"hsl(220,60%,55%)",tracks:[["Wake Up","Wake Up.png"]]},{name:"Skyler",pfp:null,color:"hsl(200,70%,50%)",tracks:[["Animal","Animal.png"],["Any Other Way","Any Other Way.png"],["Cake","Cake.png"],["Devil Horns","Devil_Horns.png"],["Go Pro","Go Pro.png"],["Live Or Die","Live Or Die.png"],["Red Dead Redemption","Red Dead Redemption.png"],["X-mas List","X-mas List.png"]]},{name:"TheMemeWizard",pfp:"TheMemeWizard.png",color:"hsl(80,60%,45%)",tracks:[["All Talk","All Talk.png"],["For A Tee","For A Tee.png"],["Swerve","Swerve.png"]]},{name:"VXD",pfp:null,color:"hsl(280,60%,55%)",tracks:[["Nintendo","Nintendo.png"],["Talking To Voices","Talking To Voices.png"]]},{name:"Welish",pfp:"Welish.png",color:"hsl(160,50%,50%)",bio:"NFT artist, Digital artist, Open for commission",links:[{icon:"link",url:"https://opensea.io/0x8C7C7799c640DF893c81da52DA5ef0F17362cC70",text:"OpenSea"}],tracks:[["His To Keep","His To Keep.png"]]}],_artistPanelOpen=null;function toggleArtistPanel(e){for(var t=null,a=0;a<artistData.length;a++)if(artistData[a].name===e){t=artistData[a];break}if(t)if(_artistPanelOpen!==e){var n=document.getElementById("artist-panel");if(n){var o=t.color;n.querySelector("#ap-close").onclick=function(){toggleArtistPanel(e)};var r=n.querySelector("#ap-avatar");t.pfp?r.innerHTML='<img decoding="async" src="Credits/'+t.pfp+'" alt="'+t.name+"\" style=\"width:100%;height:100%;object-fit:cover;\" onerror=\"this.style.display='none';this.parentNode.innerHTML='<i class=\\'fas fa-user\\' style=\\'font-size:28px;color:"+o.replace("hsl","hsla").replace(")",",0.6)")+";\\'></i>'\">":r.innerHTML='<i class="fas fa-user" style="font-size:28px;color:'+o.replace("hsl","hsla").replace(")",",0.5)")+';"></i>',r.style.borderColor=o.replace("hsl","hsla").replace(")",",0.3)"),n.querySelector("#ap-name").textContent=t.name,n.querySelector("#ap-title").style.color=o.replace("hsl","hsla").replace(")",",0.6)");var s=n.querySelector("#ap-bio");s&&(s.textContent=t.bio||"",s.style.display=t.bio?"":"none");var i=n.querySelector("#ap-links");i&&(i.innerHTML="",i.style.display=t.links&&t.links.length?"flex":"none",t.links&&t.links.forEach(function(e){var t=document.createElement("a");t.href=e.url,t.target="_blank",t.rel="noopener",t.style.cssText="display:inline-flex;align-items:center;gap:4px;padding:4px 10px;border-radius:6px;background:"+o.replace("hsl","hsla").replace(")",",0.08)")+";border:1px solid "+o.replace("hsl","hsla").replace(")",",0.12)")+";color:"+o.replace("hsl","hsla").replace(")",",0.7)")+";text-decoration:none;font-size:10px;",t.innerHTML='<i class="fas fa-'+e.icon+'"></i> '+(e.text||e.url),i.appendChild(t)}));var _u=n.querySelector("#ap-cta");if(_u){var _h="#";if(t.links&&t.links.length){var _cm=null;for(var _v=0;_v<t.links.length;_v++){var _lk=t.links[_v];if(_lk.icon==="paintbrush"||/comms?|commission|open/i.test(_lk.text||"")){_cm=_lk.url;break}}_h=_cm||t.links[0].url}_u.href=_h||"https://discord.gg/eBSTvCUgBp",_u.classList.remove("hidden")}var l=n.querySelector("#ap-covers");l.innerHTML="",t.tracks.forEach(function(e){if(e[1]){var t=document.createElement("div");t.style.cssText="width:64px;height:64px;border-radius:8px;overflow:hidden;border:1px solid "+o.replace("hsl","hsla").replace(")",",0.15)")+";flex-shrink:0;cursor:pointer;",t.setAttribute("title",e[0]),t.className="artist-cover";var a=document.createElement("img");a.style.cssText="width:100%;height:100%;object-fit:cover;",a.loading="lazy",a.decoding="async",r=e[0],a.onerror=function(){this.style.display="none";var e=this.parentNode;e.style.background=o.replace("hsl","hsla").replace(")",",0.08)"),e.innerHTML="<span style=font-size:7px;color:"+o.replace("hsl","hsla").replace(")",",0.5)")+";display:flex;align-items:center;justify-content:center;height:100%;padding:2px;text-align:center;line-height:1.2>"+r+"</span>"},setCoverSrc(a,"https://raw.githubusercontent.com/Lightsky1356/TheHighWRLD/main/Covers/"+e[1],"64"),t.appendChild(a),l.appendChild(t)}else{var n=document.createElement("span");n.style.cssText="font-size:8px;padding:3px 8px;border-radius:6px;background:"+o.replace("hsl","hsla").replace(")",",0.08)")+";border:1px solid "+o.replace("hsl","hsla").replace(")",",0.12)")+";color:"+o.replace("hsl","hsla").replace(")",",0.5)")+";",n.textContent=e[0],l.appendChild(n)}var r}),l._listener||(l.addEventListener("click",function(e){var t=e.target.closest(".artist-cover");t&&showCoverArt(t)}),l._listener=!0),n.style.borderColor=o.replace("hsl","hsla").replace(")",",0.2)");var d=n.classList.contains("hidden");n.classList.remove("hidden"),n.style.display="flex",_currentPanel="artist",_artistPanelOpen=e,_coverElements=null,d&&(_lockScroll(),document.body.classList.add("blur-active"))}}else{var c=document.getElementById("artist-panel");c&&(c.classList.add("hidden"),c.style.display="none"),_artistPanelOpen=null,_unlockScroll();var h=document.getElementById("cover-lightbox");h&&"flex"===h.style.display||document.body.classList.remove("blur-active")}}function _navigateArtist(e){if(_artistPanelOpen){for(var t=0;t<artistData.length;t++)if(artistData[t].name===_artistPanelOpen){var a=(t+e+artistData.length)%artistData.length;return void toggleArtistPanel(artistData[a].name)}}else toggleArtistPanel(artistData[0].name)}function prevArtist(){_navigateArtist(-1)}function nextArtist(){_navigateArtist(1)}/* The light stops when the tab is not being looked at - a background tab
 * is where a phone spends its battery, and nobody is there to see it. */
function _bgMotionVisibility() {
  var on = document.getElementById("bg-motion");
  if (!on) return;
  if (document.hidden) { on.style.animationPlayState = "paused"; on.classList.add("bm-paused"); }
  else { on.style.animationPlayState = ""; on.classList.remove("bm-paused"); }
  document.documentElement.classList.toggle("tab-hidden", document.hidden);
}
function _initBgMotion(){var e=document.getElementById("bg-motion");if(typeof document.addEventListener==="function"){document.addEventListener("visibilitychange",_bgMotionVisibility);_bgMotionVisibility();}if(e&&!(e.children.length>0)){var t,a,n=window.innerWidth<768,o=function(e){return e.toFixed(1)},r=function(e){return Math.random()*e},s=["rgba(147,51,234,0.55)","rgba(34,211,238,0.45)","rgba(219,39,119,0.4)","rgba(212,165,116,0.3)"],i=n?4:10;for(t=0;t<i;t++){(a=document.createElement("div")).className="bm-el";var l=1.5+r(3);a.style.cssText="position:absolute;border-radius:50%;width:"+o(l)+"px;height:"+o(l)+"px;background:"+s[t%4]+";box-shadow:0 0 "+o(3*l)+"px "+s[t%4]+";left:"+o(r(100))+"%;bottom:-5px;animation:bmFloat "+o(5+r(9))+"s ease-out infinite;animation-delay:"+o(r(16))+"s",e.appendChild(a)}var d=["rgba(147,51,234,0.07)","rgba(34,211,238,0.06)","rgba(219,39,119,0.05)","rgba(212,165,116,0.04)"],c=n?2:6;for(t=0;t<c;t++)(a=document.createElement("div")).className="bm-el",a.textContent="999",a.style.cssText="position:absolute;font-family:monospace;font-weight:900;font-size:"+o(6+r(10))+"px;color:"+d[t%4]+";left:"+o(r(100))+"%;top:-20px;animation:bmDrift "+o(12+r(16))+"s ease-in-out infinite;animation-delay:"+o(r(20))+"s",e.appendChild(a);if(!n){var h=['<i class="fas fa-heart"></i>','<i class="fas fa-heart-broken"></i>'],u=["rgba(219,39,119,0.05)","rgba(34,211,238,0.04)","rgba(219,39,119,0.06)","rgba(212,165,116,0.03)"];for(t=0;t<4;t++)(a=document.createElement("div")).className="bm-el",a.innerHTML=h[t%2],a.style.cssText="position:absolute;font-size:"+o(7+r(6))+"px;color:"+u[t%4]+";left:"+o(r(100))+"%;top:-15px;animation:bmFloat "+o(14+r(12))+"s ease-in-out infinite;animation-delay:"+o(r(22))+"s",e.appendChild(a)}if(!n){var g=["⚡"];for(t=0;t<3;t++)(a=document.createElement("div")).className="bm-el",a.textContent=g[0],a.style.cssText="position:absolute;font-size:"+o(10+r(8))+"px;color:rgba(34,211,238,0.06);left:"+o(r(100))+"%;top:"+o(10+r(80))+"%;animation:bmLightning "+o(3+r(4))+"s ease-in-out infinite;animation-delay:"+o(r(25))+"s",e.appendChild(a)}if(!n){var p=document.createElement("div");p.className="bm-el",p.textContent="Juice WRLD",p.style.cssText="position:fixed;font-family:monospace;font-weight:900;font-size:clamp(14px,3vw,24px);color:rgba(147,51,234,0.025);text-transform:uppercase;letter-spacing:6px;left:50%;top:50%;transform:translate(-50%,-50%);pointer-events:none;user-select:none;animation:jwPulse 8s ease-in-out infinite alternate",e.appendChild(p)}}}function showTOS(){window.switchAppPage?window.switchAppPage("tos"):0}function showPP(){window.switchAppPage?window.switchAppPage("pp"):0}function showDMCA(){window.switchAppPage?window.switchAppPage("dmca"):0}function toggleShortcutsView(){if(window.innerWidth<768)return;var d=document.getElementById("deck-shortcuts"),deck=document.getElementById("deck-player");if(d&&deck&&!deck.classList.contains("hidden")){d.hidden=!d.hidden;return}toggleShortcuts()}function openLegalInfoPanel(){try{var o=document.getElementById("legal-info-overlay");if(o&&o.classList.contains("open")){typeof window.closeLegalInfo==="function"?window.closeLegalInfo():o.classList.remove("open");return}if(typeof window.openLegalInfo==="function"){window.openLegalInfo();return}var b=document.querySelector("[data-legal-info]");b&&b.click()}catch(_){}}function hideLegal(){}initWanted();
if (window.applySiteI18n) { try { window.applySiteI18n(); } catch (e) {} }
/* ==== Mature cover blur: flag covers by filename, blur + click-to-reveal, Settings toggle ==== */
window.MATURE_COVERS = [
  /* Add cover filenames here to blur them site-wide (player, playlists, queue, vault, wanted, desktop).
     One entry per line, e.g.:
     "Covers/Alkaline.png",
     "Covers/Cake.png",
     "Juice-WRLD.png" */
  "Covers/Right, Left.png",
  "Covers/Stick Talk.png",
  "Covers/Don't Care.png",
  "Covers/Golden X Get Away.png",
  "Covers/I Wanna.png",
  "Covers/Twins.png",
  "Covers/Benjamin.png"
];
(function () {
  var KEY = "matureBlur";
  var REVEALED_KEY = "matureRevealed";
  /* A guest's reveals are remembered separately from a member's: clicking a
     flagged cover to see it is allowed for everyone now, but bringing your
     account's reveal list into a signed-out session (or the other way round)
     would silently change what a visitor sees on a shared device. */
  function revealKey() {
    try { return isGuest() ? REVEALED_KEY + "_guest" : REVEALED_KEY; }
    catch (e) { return REVEALED_KEY + "_guest"; }
  }
  function isGuest() {
    /* Same signal as account.js isSignedInNow(), read directly because that
       function is not exported and script.js must not depend on load order. */
    try { return !localStorage.getItem("wantedAuthUser"); } catch (e) { return true; }
  }
  function blurEnabled() {
    /* A signed-out visitor cannot turn the blur off, whatever is stored. */
    if (isGuest()) return true;
    try { return localStorage.getItem(KEY) !== "0"; } catch (e) { return true; }
  }
  /* Percent-decoding matters here. showCoverArt() assigns o.src = a.src, and .src is
     always the resolved absolute URL, so the lightbox ends up holding
     ".../Covers/Right,%20Left.png" while the player holds the literal
     "Covers/Right, Left.png". Compared raw, the encoded form does not contain
     the list entry's literal space, so a listed cover opened in the lightbox
     rendered completely unblurred - the one place the filter most needs to hold.
     Decoding first makes the two forms compare equal. */
  function norm(s) {
    var t = String(s || "").trim().toLowerCase();
    try { t = decodeURIComponent(t); } catch (e) { /* malformed escape: compare as-is */ }
    return t;
  }
  /* Covers are referenced inconsistently - "Covers/X.png", "./Covers/X.png" and
     a cache-busted "X.png?v=3" are all the same picture - so the reveal set is
     keyed on the bare filename rather than the whole src, otherwise the same
     cover would read as revealed in one part of the UI and blurred in another. */
  /* The stem of a cover filename with every image extension stripped - the
     shared rule for "is this the same picture", used by both the flag list and
     the reveal set, so a reveal made on the full-size art also unblurs its
     thumbnail and back. */
  function stemOf(url) {
    var k = coverKey(url);
    while (/\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(k)) k = k.replace(/\.(png|jpe?g|webp|gif|bmp|avif)$/i, "");
    return k;
  }
  function coverKey(src) {
    var s = String(src || "").split("?")[0].split("#")[0];
    var cut = s.lastIndexOf("/");
    if (cut !== -1) s = s.slice(cut + 1);
    return norm(s);
  }
  var _revealed = null;
  function revealedSet() {
    if (_revealed) return _revealed;
    _revealed = {};
    try {
      var raw = localStorage.getItem(revealKey());
      if (raw) {
        var list = JSON.parse(raw);
        if (Object.prototype.toString.call(list) === "[object Array]") {
          for (var i = 0; i < list.length; i++) { var k = stemOf(list[i]); if (k) _revealed[k] = true; }
        }
      }
    } catch (e) { /* private mode or corrupt value: start from everything blurred */ }
    return _revealed;
  }
  function isRevealed(src) {
    return !!revealedSet()[stemOf(src)];
  }
  function setRevealed(src, on) {
    var k = stemOf(src);
    if (!k) return false;
    if (on) revealedSet()[k] = true; else delete revealedSet()[k];
    try { localStorage.setItem(revealKey(), JSON.stringify(Object.keys(revealedSet()))); } catch (e) {}
    return !!on;
  }
  function isFlaggedUrl(url) {
    var list = window.MATURE_COVERS || [];
    if (!url || !list.length) return false;
    /* stemOf strips every trailing image extension, not just one: the
       thumbnails are named "Covers/thumbs/64/Fenty.png.webp", and a
       single-extension strip left "fenty.png", which never matched the list
       entry "fenty" - so the 64px thumbnails slipped past the blur while the
       full-size art did not. */
    var key = stemOf(url);
    if (!key) return false;
    for (var i = 0; i < list.length; i++) {
      if (!list[i]) continue;
      if (stemOf(list[i]) === key) return true;
    }
    return false;
  }
  
  /* Split out from isFlagged() so the <img decoding="async"> path and the background-image
     path below run one matching rule. Duplicating the substring test is how
     these two would drift apart. */
  function isFlagged(img) {
    return isFlaggedUrl(img.getAttribute("src"));
  }
  /* The marker scales with the artwork it sits on rather than snapping between a
     few hardcoded sizes. The cover's width is published as --cov-w on the badge
     and the CSS derives icon/label/gap from it with clamp(), so every size in
     between is proportional - 24px queue thumbnails, 36px WRLD Deck, 32px
     list rows, 180px player cover, and the lightbox all land correctly with no
     thresholds to keep re-tuning.

     is-tiny stays a separate, discrete decision: below ~44px there is no room
     for the word at any legible size, so the icon carries the meaning alone. A
     clipped "NSF" is worse than no label.

     The cover's shape is mirrored onto the badge. The WRLD Deck draws its
     cover as a circle inside a square, unclipped wrapper, so a square badge sat
     over it with its corners sticking out past the artwork. */
  /* Measuring a badge used to read two rects, write four styles, then read
     again on the next image. With hundreds of covers that forced a full layout
     per image and made tab switching stutter. Batch every measurement into one
     frame: all reads first, then all writes. */
  var badgeQueue = [], badgeRaf = 0;
  function sizeBadge(img, badge) {
    if (!badge || !img) return;
    badgeQueue.push([img, badge]);
    if (badgeRaf) return;
    badgeRaf = requestAnimationFrame(function () {
      badgeRaf = 0;
      var batch = badgeQueue;
      badgeQueue = [];
      var measured = [];
      for (var i = 0; i < batch.length; i++) {
        var im = batch[i][0], bd = batch[i][1], par = bd.parentElement;
        if (!par) continue;
        measured.push({
          img: im, badge: bd, parent: par,
          box: im.getBoundingClientRect(),
          parBox: par.getBoundingClientRect(),
          radius: getComputedStyle(im).borderRadius
        });
      }
      for (var j = 0; j < measured.length; j++) {
        var m = measured[j];
        var box = m.box, parBox = m.parBox, w = box.width || parBox.width;
        if (w > 0) m.badge.style.setProperty("--cov-w", w + "px");
        if (box.width > 0) {
          m.badge.style.left = (box.left - parBox.left) + "px";
          m.badge.style.top = (box.top - parBox.top) + "px";
          m.badge.style.width = box.width + "px";
          m.badge.style.height = box.height + "px";
          m.badge.style.right = "auto";
          m.badge.style.bottom = "auto";
        }
        m.badge.classList.toggle("is-tiny", w > 0 && w < 44);
        m.badge.classList.toggle("has-hint", w >= 118);
        if (m.radius) m.badge.style.borderRadius = m.radius;
      }
    });
  }
  /* Covers are frequently hidden at the moment they are first scanned - the
     WRLD Deck, the lightbox, anything inside a collapsed section - and a
     hidden element measures 0. That silently left --cov-w unset, so the badge
     fell back to the 120px default and drew oversized on a 36px cover. A
     ResizeObserver keeps the measurement honest whenever the cover appears,
     resizes or is re-laid out. */
  function watchSize(img) {
    if (img.__nsfwWatched || !window.ResizeObserver) return;
    var parent = img.parentElement;
    if (!parent) return;
    img.__nsfwWatched = true;
    try {
      var ro = new ResizeObserver(function () {
        var badge = img.__nsfwBadge;
        if (badge && badge.classList.contains("on")) sizeBadge(img, badge);
      });
      ro.observe(parent);
      /* The artwork too. The parent is the right thing to watch when it is the
         cover box, but where the artwork sits straight inside a row the row's
         size says nothing about the artwork's, and the badge would keep the
         size it was first given. */
      ro.observe(img);
    } catch (e) { /* observer unavailable: the initial measurement still stands */ }
  }
  /* The badge is a real element rather than a ::after on the <img decoding="async">: an <img decoding="async"> is
     a replaced element and renders no pseudo-elements at all, so the icon and
     label have to live outside it. It sits immediately after the image and is
     positioned against the image's parent, which is made a positioning context
     if it was not one already (setting position:relative on an unpositioned
     element does not move anything, it only anchors absolutely-placed
     descendants - which is exactly what is needed here).

     Absolutely positioned, so it contributes no height and cannot disturb the
     virtualised playlist's row measurement. */
  function syncBadge(img, show) {
    var parent = img.parentElement;
    if (!parent) return;
    var badge = img.__nsfwBadge;
    if (show) {
      if (!badge || badge.parentNode !== parent) {
        if (!badge) {
          badge = document.createElement("span");
          badge.className = "cov-nsfw";
          badge.setAttribute("aria-hidden", "true"); /* decorative: the blur itself is the real signal */
          badge.innerHTML = '<i class="fas fa-eye-slash"></i><span class="cov-nsfw-label">NSFW</span><span class="cov-nsfw-hint">Click to reveal</span>';
        }
        parent.insertBefore(badge, img.nextSibling);
        img.__nsfwBadge = badge;
      }
      /* Setting this on an already-positioned parent is a no-op; reading
         computed style here would be another forced layout on every cover. */
      parent.style.position = "relative";
      sizeBadge(img, badge);
      watchSize(img);
      badge.classList.add("on");
    } else if (badge) {
      badge.classList.remove("on");
    }
  }
  /* Keyed on the element's current src rather than on the element itself. The
     element alone is not enough: the big player cover and the lightbox image
     keep the same <img decoding="async"> and have their src swapped when a track is selected, so
     an element-level "already handled" mark meant the one cover people look at
     most was checked once with its placeholder src and never again - a listed
     cover loaded into it played completely unblurred. */
  function apply(img, force) {
    if (!img || img.nodeType !== 1) return;
    var src = img.getAttribute("src") || "";
    if (!force && img.__matureSrc === src) return;
    img.__matureSrc = src;
    img.__matureFlagged = src;
    if (!isFlagged(img) || !blurEnabled()) {
      img.classList.remove("cov-mature");
      img.classList.remove("revealed");
      syncBadge(img, false);
      return;
    }
    img.classList.add("cov-mature");
    /* Always re-derived from the stored set rather than left as the node found
       it, so a recycled node cannot inherit the previous cover's state and a
       reload restores exactly what the visitor had revealed. */
    if (isRevealed(src)) img.classList.add("revealed");
    else img.classList.remove("revealed");
    syncBadge(img, !img.classList.contains("revealed"));
  }
  /* Covers painted as a CSS background-image rather than an <img decoding="async">. Opt in by
     putting the cover URL in data-cover-url; scan()/scanNode() pick it up from
     there, so a surface cannot reintroduce the unblurred-cover bug by using a
     background instead of an <img decoding="async">. Keyed on data-cover-url for the same reason
     apply() is keyed on src: the same element can be reused for a different
     cover, and an element-level flag would leave the previous cover's state. */
  function applyBg(el, force) {
    if (!el || el.nodeType !== 1) return;
    var url = el.getAttribute("data-cover-url") || "";
    if (!force && el.__matureBgUrl === url) return;
    el.__matureBgUrl = url;
    if (!isFlaggedUrl(url) || !blurEnabled()) {
      el.classList.remove("cov-mature");
      return;
    }
    el.classList.add("cov-mature");
  }
  function scan(root, force) {
    root = root || document;
    if (!root.querySelectorAll) return;
    var imgs = root.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) apply(imgs[i], force);
    var bgs = root.querySelectorAll("[data-cover-url]");
    for (var j = 0; j < bgs.length; j++) applyBg(bgs[j], force);
  }
  function scanNode(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === "IMG") { apply(node); return; }
    if (node.hasAttribute && node.hasAttribute("data-cover-url")) { applyBg(node); return; }
    if (!node.querySelectorAll) return;
    /* Virtual playlist rows are inserted on every scroll frame and carry only
       their own cover image, which already has the right source. */
    var cls = node.className;
    if (typeof cls === "string" && /(?:playlist-item|queue-item|bm-el|th-blob|era-row)/.test(cls)) return;
    var imgs = node.querySelectorAll("img");
    for (var i = 0; i < imgs.length; i++) apply(imgs[i]);
    var bgs = node.querySelectorAll("[data-cover-url]");
    for (var j = 0; j < bgs.length; j++) applyBg(bgs[j]);
  }
  var timer = null, _pending = [];
  function schedule(nodes) {
    if (nodes) for (var i = 0; i < nodes.length; i++) _pending.push(nodes[i]);
    if (timer) return;
    timer = setTimeout(function () {
      timer = null;
      var batch = _pending;
      _pending = [];
      if (typeof document.hidden !== "undefined" && document.hidden) return;
      for (var i = 0; i < batch.length; i++) scanNode(batch[i]);
    }, 120);
  }
  var mo = window.MutationObserver ? new MutationObserver(function (muts) {
    var added = null;
    for (var i = 0; i < muts.length; i++) {
      var m = muts[i];
      /* A src swap is applied immediately rather than batched. Batching waits on
         a 120ms timer, which is long enough for a listed cover to be painted
         unblurred first - the exact thing this is meant to prevent. */
      if (m.type === "attributes") { apply(m.target); continue; }
      if (m.type !== "childList") continue;
      var nodes = m.addedNodes || [];
      for (var j = 0; j < nodes.length; j++) {
        if (nodes[j] && nodes[j].nodeType === 1) {
          if (!added) added = [];
          added.push(nodes[j]);
        }
      }
    }
    if (added) schedule(added);
  }) : null;
  if (mo) mo.observe(document.body || document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
  document.addEventListener("load", function (e) { if (e.target && e.target.tagName === "IMG") apply(e.target); }, true);
  document.addEventListener("click", function (e) {
    var el = e.target;
    while (el && el !== document) {
      if (el.classList && el.classList.contains("cov-mature")) {
        /* The cover is a toggle, always - reveal, blur again, reveal again. The
           event is stopped every time so cycling the blur never starts the
           track that sits behind it; the row stays clickable everywhere outside
           the artwork. Captured so this runs before the playlist's own row
           handler rather than after it. */
        e.preventDefault();
        e.stopPropagation();
        /* The cover is a toggle for everyone, signed in or not - reveal, blur
           again, reveal again. The event is stopped every time so cycling the
           blur never starts the track that sits behind it. */
        var on = !el.classList.contains("revealed");
        setRevealed(el.getAttribute("src"), on);
        el.classList.toggle("revealed", on);
        /* The badge belongs to the blurred state only - once revealed there is
           nothing left to warn about, so it goes with the blur. */
        syncBadge(el, !on);
        /* The same cover can be on screen more than once - the player cover and
           the lightbox both show it - and revealing one while the other stays
           blurred reads as the setting not having taken. Match them up by
           filename. Cheap: only on an explicit click, and only listed covers. */
        var key = stemOf(el.getAttribute("src"));
        if (key) {
          var shown = document.querySelectorAll("img.cov-mature");
          for (var m = 0; m < shown.length; m++) {
            if (shown[m] === el) continue;
            if (stemOf(shown[m].getAttribute("src")) !== key) continue;
            shown[m].classList.toggle("revealed", on);
            syncBadge(shown[m], !on);
          }
        }
        return;
      }
      el = el.parentNode;
    }
  }, true);
  function syncToggle() {
    var el = document.getElementById("matureBlurToggle");
    if (el) {
      el.checked = blurEnabled();
      el.disabled = isGuest();
    }
    var row = document.getElementById("matureBlurRow");
    if (row) row.hidden = isGuest();
    var note = document.getElementById("matureBlurGuestNote");
    if (note) note.hidden = !isGuest();
  }
  /* Sign-in and sign-out happen in place: neither auth.js nor account.js
     reloads or dispatches an event, so boot() does not re-run on a session
     change. auth.js calls this from the two places that write wantedAuthUser. */
  window.THWMatureAuthSync = function () { syncToggle(); scan(null, true); };
  document.addEventListener("change", function (e) {
    if (e.target && e.target.id === "matureBlurToggle") {
      try { localStorage.setItem(KEY, e.target.checked ? "1" : "0"); } catch (err) {}
      scan(null, true);
    }
  });
  window.setMatureBlur = function (on) {
    /* Refused while signed out, and the stored value is re-asserted as on so a
       guest's blur cannot be turned off from the console either. */
    if (isGuest()) { syncToggle(); scan(null, true); return; }
    try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (err) {}
    scan(null, true);
    syncToggle();
  };
  function boot() { syncToggle(); scan(null, true); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
(function () {
  var wrap = document.querySelector(".ac-sidebar-wrap");
  var tg = document.getElementById("acSidebarToggle");
  if (!wrap || !tg) return;
  tg.addEventListener("click", function (e) {
    e.preventDefault();
    e.stopPropagation();
    var open = wrap.classList.toggle("open");
    tg.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("click", function (e) {
    if (wrap.classList.contains("open") && !wrap.contains(e.target)) {
      wrap.classList.remove("open");
      tg.setAttribute("aria-expanded", "false");
    }
  });
})();
(function () {
  var btn = document.querySelector(".pw-eye");
  document.addEventListener("click", function (e) {
    var t = e.target;
    var eye = t.closest ? t.closest(".pw-eye") : null;
    if (!eye) return;
    var input = document.getElementById(eye.getAttribute("data-pw"));
    if (!input) return;
    var show = input.type === "password";
    input.type = show ? "text" : "password";
    var ic = eye.querySelector("i");
    if (ic) ic.className = show ? "fas fa-eye-slash" : "fas fa-eye";
    eye.setAttribute("aria-label", show ? "Hide password" : "Show password");
    if (show) setTimeout(function () { input.focus(); }, 0);
  });
})();
;document.addEventListener("contextmenu",function(e){e.preventDefault();});

function toggleMoreMenu(){var w=document.getElementById("nav-more-wrap");if(!w)return;var open=w.classList.toggle("open");document.body.classList.toggle("more-open",open);var b=document.getElementById("page-nav-more");if(b)b.setAttribute("aria-expanded",open?"true":"false");}
function closeMoreMenu(){var w=document.getElementById("nav-more-wrap");if(w)w.classList.remove("open");document.body.classList.remove("more-open");var b=document.getElementById("page-nav-more");if(b)b.setAttribute("aria-expanded","false");}
/* A clicked More item keeps the menu open and stays highlighted, so the
   reader can see which page they chose and jump to another one. */
function selectMoreItem(node){
  var items=document.querySelectorAll("#nav-more-wrap .nav-more-item");
  Array.prototype.forEach.call(items,function(x){x.classList.remove("active");x.removeAttribute("aria-current");});
  if(node){node.classList.add("active");node.setAttribute("aria-current","page");}
}
function syncMoreMenuActive(){
  var page=(document.querySelector(".app-page.active")||{}).id||"";
  page=page.replace("page-section-","");
  Array.prototype.forEach.call(document.querySelectorAll("#nav-more-wrap .nav-more-item"),function(b){
    var m=/switchAppPage\(['"]([^'"]+)['"]\)/.exec(b.getAttribute("onclick")||"");
    var on=!!(m&&m[1]===page);
    b.classList.toggle("active",on);
    if(on)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");
  });
}
document.addEventListener("DOMContentLoaded",syncMoreMenuActive);
document.addEventListener("click",function(e){var t=e.target&&e.target.closest?e.target.closest(".app-page,.page-tab-btn,.mbn-item"):null;if(t)setTimeout(syncMoreMenuActive,0);});
document.addEventListener("click",function(e){var wrap=document.getElementById("nav-more-wrap");if(!wrap||!wrap.classList.contains("open"))return;if(wrap.contains(e.target))return;closeMoreMenu();});
document.addEventListener("keydown",function(e){if(e.key!=="Escape")return;var w=document.getElementById("nav-more-wrap");if(!w||!w.classList.contains("open"))return;e.preventDefault();closeMoreMenu();});
;(function(){if(window.__ownerStatsLive)return;window.__ownerStatsLive=true;setInterval(function(){try{var bak=document.getElementById("owner-backdrop");if(!bak||!bak.classList.contains("show"))return;var u=window.__ownerStatsURL;if(!u)return;fetch(u,{cache:"no-store"}).then(function(r){return r.json()}).then(function(d){if(!d||d.error||!d.totals)return;var e=document.getElementById("owner-stats");if(!e)return;var st=e.scrollTop;renderOwnerStats(d);try{e.scrollTop=st;}catch(_){}}).catch(function(){});}catch(_){}},10000);})();
window.showTrackInfo=function(idx){idx=parseInt(idx,10);if(isNaN(idx)||idx<0)return;try{showInfoPanel();refreshInfoPanel(idx);}catch(e){}};
/* ============ Favorites fix + server playlists (account-linked) ============ */
;(function () {
  var _lastFetch = 0;
  var _fetching = false;
  var _waitQ = [];
  window.__plServer = [];
  window.__plLinked = false;
  window.__plLoaded = false;
  window.__plDiscord = { name: "", avatar: "" };
  try {
    ["jw_lastfm_user", "jw_lastfm_pass", "jw_lastfm_session", "jw_lastfm_avatar", "jw_lastfm_apikey", "jw_lastfm_secret"].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) {} });
  } catch (e) {}

  function _plUid() {
    try { return localStorage.getItem("wantedUserId") || ""; } catch (e) { return ""; }
  }
  function _plEsc(s) {
    s = String(s == null ? "" : s);
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function _plDrain(d) {
    var q = _waitQ; _waitQ = [];
    for (var i = 0; i < q.length; i++) { try { q[i] && q[i](d); } catch (e) {} }
  }
  function _plPost(body, cb) {
    var u = _plUid();
    if (!u) { _plGate(); cb && cb({ error: "missing user" }); return; }
    body.user = u;
    fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return null; }); })
      .then(function (d) {
        if (d && d.error === "sign in required") _plGate();
        _plFetchAccount();
        try { if (window._plRefreshAccount) window._plRefreshAccount(); } catch (e) {}
        cb && cb(d);
      })
      .catch(function () { cb && cb({ error: "network" }); });
  }
  function _plFetchAccount(cb) {
    var u = _plUid();
    if (!u) {
      window.__plLinked = false; window.__plLoaded = false;
      cb && cb(null); _plDrain(null); return;
    }
    if (_fetching) {
      if (cb) _waitQ.push(cb);
      return;
    }
    _fetching = true;
    fetch("/api/account?user=" + encodeURIComponent(u), { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        _lastFetch = Date.now();
        _fetching = false;
        if (!d || d.error) { cb && cb(null); _plDrain(null); return; }
        window.__plLinked = !!(d.discord && d.discord.linked);
        try { _syncFavGate(); } catch (e) {}
        window.__plServer = Array.isArray(d.playlists) ? d.playlists : [];
        window.__plLoaded = true;
        window.__plDiscord = { name: (d.discord && d.discord.name) || "", avatar: (d.discord && d.discord.avatar) || "" };
        if (Array.isArray(d.favorites)) {
          var titles = [];
          for (var i = 0; i < d.favorites.length; i++) { if (d.favorites[i] && d.favorites[i].title) titles.push(d.favorites[i].title); }
          try { window.loadServerFavorites(titles); } catch (e) {}
        }
        try { renderCustomPlaylistsUI(); } catch (e) {}
        try { _plRenderChip(); } catch (e) {}
        cb && cb(d); _plDrain(d);
      })
      .catch(function () { _fetching = false; cb && cb(null); _plDrain(null); });
  }
  function _plHydrate(force) {
    var u = _plUid();
    if (!u) { window.__plLinked = false; window.__plLoaded = false; return; }
    var now = Date.now();
    if (!force && window.__plLoaded && now - _lastFetch < 15000) return;
    _plFetchAccount();
  }
  function _plGate() {
    var uid = _plUid();
    var url = uid ? "/api/discord/login?uid=" + encodeURIComponent(uid) + "&mode=popup" : "/api/discord/login?mode=login";
    var ov = document.createElement("div");
    ov.id = "thw-pl-gate";
    ov.style.cssText = "position:fixed;inset:0;z-index:21000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;";
    var box = document.createElement("div");
    box.style.cssText = "max-width:340px;width:92%;background:#141021;border:1px solid rgba(88,101,242,.4);border-radius:14px;padding:20px;text-align:center;color:#e5e7eb;font-family:inherit;";
    box.innerHTML =
      '<div style="font-size:15px;font-weight:700;margin-bottom:8px">' + (uid ? "Connect Discord" : "Sign Into TheHighWRLD") + "</div>" +
      '<div style="font-size:12px;color:#9ca3af;line-height:1.5;margin-bottom:14px">Link your Discord account to create public playlists on your profile and add songs from the WRLD player to them.</div>' +
      '<a href="' + _plEsc(url) + '" target="_blank" rel="noopener" style="display:inline-block;background:#5865F2;color:#fff;padding:9px 16px;border-radius:8px;font-size:12px;font-weight:600;text-decoration:none">' + (uid ? "Connect Discord" : "Sign In With Discord") + "</a>" +
      '<button id="thw-pl-gate-close" style="display:block;margin:12px auto 0;background:transparent;border:none;color:#9ca3af;font-size:12px;cursor:pointer">Close</button>';
    ov.appendChild(box);
    document.body.appendChild(ov);
    var close = function () { try { document.body.removeChild(ov); } catch (e) {} };
    var btn = box.querySelector("#thw-pl-gate-close");
    if (btn) btn.onclick = close;
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
  }

  /* ---------- player "+" picker ---------- */
  var _picker = null;
  function _plClosePicker() {
    if (_picker) { try { document.body.removeChild(_picker); } catch (e) {} _picker = null; }
    document.removeEventListener("keydown", _plKeyClose);
  }
  function _plKeyClose(e) { if (e && e.key === "Escape") _plClosePicker(); }
  function _plOpenPicker(idx) {
    _plClosePicker();
    var tr = trackList[idx];
    var ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:20500;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;";
    _picker = ov;
    var box = document.createElement("div");
    box.style.cssText = "max-width:380px;width:92%;background:#141021;border:1px solid rgba(124,58,237,.35);border-radius:14px;padding:16px;color:#e5e7eb;font-family:inherit;";
    box.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">' +
      '<div style="font-size:14px;font-weight:700">Add to Playlist</div>' +
      '<button id="thw-pl-pk-close" style="background:transparent;border:none;color:#9ca3af;font-size:15px;cursor:pointer;line-height:1">&times;</button></div>' +
      '<div style="font-size:11px;color:#9ca3af;margin-bottom:10px">' + _plEsc(tr ? tr.title : "") + '</div>';
    var list = document.createElement("div");
    list.style.cssText = "max-height:260px;overflow-y:auto;margin-bottom:10px;";
    box.appendChild(list);
    var render = function () {
      list.innerHTML = "";
      var pls = window.__plServer || [];
      if (!pls.length) {
        list.innerHTML = '<div style="font-size:12px;color:#9ca3af;text-align:center;padding:16px 0">No playlists yet. Create one below.</div>';
      }
      pls.forEach(function (p) {
        var cnt = p.count || (p.tracks ? p.tracks.length : 0);
        var row = document.createElement("button");
        row.style.cssText = "display:flex;align-items:center;gap:8px;width:100%;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.04);margin-bottom:8px;cursor:pointer;text-align:left;";
        row.innerHTML = '<span style="flex:1;font-size:12px;font-weight:600">' + _plEsc(p.name) + '</span><span style="color:#9ca3af;font-size:11px">' + cnt + ' tracks</span><i style="color:#22d3ee;font-size:11px" class="fas fa-plus"></i>';
        row.onclick = function () { _plAddServerTrack(p.id, p.name, idx); };
        list.appendChild(row);
      });
    };
    render();
    box.innerHTML +=
      '<div style="display:flex;gap:8px;margin-bottom:6px">' +
      '<input id="thw-pl-new-name" maxlength="60" placeholder="New playlist name..." style="flex:1;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:8px 10px;color:#e5e7eb;font-size:12px;outline:none">' +
      '<button id="thw-pl-new-btn" style="background:#7c3aed;color:#fff;border:none;border-radius:8px;padding:0 12px;font-size:12px;font-weight:600;cursor:pointer">Create</button></div>' +
      '<div style="font-size:10px;color:#6b7280">Playlists are public and shown on your profile.</div>';
    ov.appendChild(box);
    document.body.appendChild(ov);
    var closeBtn = box.querySelector("#thw-pl-pk-close");
    if (closeBtn) closeBtn.onclick = function () { _plClosePicker(); };
    ov.addEventListener("click", function (e) { if (e.target === ov) _plClosePicker(); });
    document.addEventListener("keydown", _plKeyClose);
    var createBtn = box.querySelector("#thw-pl-new-btn");
    var nameInput = box.querySelector("#thw-pl-new-name");
    var doCreate = function () {
      var name = (nameInput && String(nameInput.value || "").trim()) || "";
      if (!name) { try { window.showToast("Please enter a playlist name"); } catch (e) {} return; }
      _plCreate(name, function (d) {
        if (d && d.error) return;
        _plFetchAccount(function () {
          if (window.__plServer && window.__plServer.length) {
            var last = window.__plServer[0];
            _plAddServerTrack(last.id, last.name, idx);
          } else { _plClosePicker(); }
        });
      });
    };
    if (createBtn) createBtn.onclick = doCreate;
    if (nameInput) nameInput.onkeydown = function (e) { if (e.key === "Enter") doCreate(); };
    setTimeout(function () { if (nameInput) nameInput.focus(); }, 50);
  }
  function _plAddServerTrack(plid, name, idx) {
    var tr = trackList[idx];
    if (!tr) { _plClosePicker(); return; }
    _plPost({ action: "addPlaylistTrack", playlist_id: plid, title: tr.title }, function (d) {
      _plClosePicker();
      if (d && d.error) {
        try { window.showToast(String(d.error)); } catch (e) {}
        return;
      }
      try { window.showToast("Added " + tr.title + " to " + name); } catch (e) {}
    });
  }
  function _plCreate(name, cb) {
    _plPost({ action: "createPlaylist", name: name, desc: "", color: "#7c3aed" }, function (d) {
      if (d && d.error) { try { window.showToast(String(d.error)); } catch (e) {} cb && cb(d); return; }
      try { window.showToast("Playlist " + name + " created"); } catch (e) {}
      cb && cb(d);
    });
  }
  function _plDelete(plid, name) {
    if (!window.confirm("Delete \"" + name + "\"?")) return;
    _plPost({ action: "deletePlaylist", id: plid }, function () {
      try { window.showToast("Deleted " + name); } catch (e) {}
    });
  }
  function _plOpenDetail(id) {
    var pl = null;
    for (var i = 0; i < (window.__plServer || []).length; i++) {
      if (window.__plServer[i].id === id) { pl = window.__plServer[i]; break; }
    }
    if (!pl) return;
    var ov = document.createElement("div");
    ov.style.cssText = "position:fixed;inset:0;z-index:20700;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;";
    var box = document.createElement("div");
    box.style.cssText = "max-width:420px;width:92%;background:#141021;border:1px solid rgba(124,58,237,.35);border-radius:14px;padding:16px;color:#e5e7eb;font-family:inherit;";
    var titles = (pl.tracks || []).map(function (t) { return _plEsc(t.title); });
    box.innerHTML =
      '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">' +
      '<div style="font-size:14px;font-weight:700">' + _plEsc(pl.name) + " <span style=\"color:#9ca3af;font-weight:400;font-size:11px\">" + titles.length + ' tracks</span></div>' +
      '<button id="thw-pl-d-close" style="background:transparent;border:none;color:#9ca3af;font-size:15px;cursor:pointer">&times;</button></div>' +
      '<div style="max-height:300px;overflow-y:auto">' +
      (titles.length ? titles.map(function (t, i) { return '<div style="padding:7px 10px;border-radius:8px;border:1px solid rgba(255,255,255,.06);background:rgba(255,255,255,.03);margin-bottom:6px;font-size:12px"><span style="color:#6b7280;margin-right:8px">' + (i + 1) + "</span>" + t + "</div>"; }).join("") : '<div style="font-size:12px;color:#9ca3af;text-align:center;padding:16px 0">No tracks yet</div>') +
      "</div>" +
      '<button id="thw-pl-d-play" style="width:100%;margin-top:10px;background:#22d3ee;color:#0f172a;border:none;border-radius:8px;padding:9px;font-size:12px;font-weight:700;cursor:pointer">Play Playlist</button>';
    ov.appendChild(box);
    document.body.appendChild(ov);
    var close = function () { try { document.body.removeChild(ov); } catch (e) {} };
    var cb = box.querySelector("#thw-pl-d-close");
    if (cb) cb.onclick = close;
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    var pb = box.querySelector("#thw-pl-d-play");
    if (pb) pb.onclick = function () { close(); window.queueTracks((pl.tracks || []).map(function (t) { return t.title; })); };
  }

  function playerAddToPlaylist(idx) {
    var tr = trackList[idx];
    if (!tr) return;
    var u = _plUid();
    if (!u) {
      _plOpenLocalPicker(idx);
      return;
    }
    _plFetchAccount(function () {
      if (window.__plLinked) _plOpenPicker(idx);
      else _plOpenLocalPicker(idx);
    });
  }

  function _plOpenLocalPicker(idx) {
    var track = trackList[idx];
    var choices = (window.customPlaylists || []).map(function (playlist, position) {
      return '<button type="button" data-local-playlist="' + position + '" style="display:flex;align-items:center;gap:8px;width:100%;padding:10px 12px;border-radius:8px;border:1px solid rgba(255,255,255,.08);background:rgba(255,255,255,.04);margin-bottom:7px;color:#e5e7eb;cursor:pointer;text-align:left"><span style="flex:1;font-size:12px;font-weight:600">' + _plEsc(playlist.name) + '</span><span style="color:#9ca3af;font-size:10px">' + ((playlist.tracks || []).length) + ' tracks</span><i style="color:#22d3ee" class="fas fa-plus"></i></button>';
    }).join("");
    var overlay = document.createElement("div");
    overlay.style.cssText = "position:fixed;inset:0;z-index:20500;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center";
    var box = document.createElement("div");
    box.style.cssText = "max-width:380px;width:92%;background:#141021;border:1px solid rgba(124,58,237,.35);border-radius:14px;padding:16px;color:#e5e7eb;font-family:inherit";
    box.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px"><strong style="font-size:14px">Add to Playlist</strong><button type="button" data-local-close style="background:transparent;border:0;color:#9ca3af;font-size:18px;cursor:pointer">&times;</button></div><div style="font-size:11px;color:#9ca3af;margin-bottom:10px">' + _plEsc(track.title) + '</div><div data-local-list>' + (choices || '<div style="font-size:12px;color:#9ca3af;text-align:center;padding:10px 0">No playlists yet.</div>') + '</div><div style="display:flex;gap:8px;margin-top:10px"><input data-local-name maxlength="60" placeholder="New playlist name..." style="flex:1;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:8px;padding:8px 10px;color:#e5e7eb;font-size:12px;outline:none"><button type="button" data-local-create style="background:#22d3ee;color:#07131a;border:0;border-radius:8px;padding:0 12px;font-size:11px;font-weight:700;cursor:pointer">Create</button></div>';
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    function close() { overlay.remove(); }
    box.querySelector("[data-local-close]").onclick = close;
    overlay.addEventListener("click", function (event) { if (event.target === overlay) close(); });
    box.querySelectorAll("[data-local-playlist]").forEach(function (button) {
      button.onclick = function () { addTrackToPlaylist(idx, parseInt(button.getAttribute("data-local-playlist"), 10)); close(); };
    });
    var name = box.querySelector("[data-local-name]");
    box.querySelector("[data-local-create]").onclick = function () {
      var value = String(name.value || "").trim();
      if (!value) { showToast("Enter a playlist name", "error"); return; }
      customPlaylists.push({ name: value, tracks: [] });
      addTrackToPlaylist(idx, customPlaylists.length - 1);
      saveCustomPlaylists();
      close();
    };
    name.focus();
  }

  /* ---------- favorites fix (title-keyed) ---------- */
  function isFavorite(e) {
    if (!isSignedInNow()) return false;
    if (typeof e === "number") e = (trackList[e] && trackList[e].title) || e;
    return !!favorites[String(e)];
  }
  window.loadServerFavorites = function (titles) {
    titles = titles || [];
    favorites = {};
    var low = [];
    for (var i = 0; i < titles.length; i++) low.push(String(titles[i]).trim().toLowerCase());
    for (var j = 0; j < trackList.length; j++) {
      var t = trackList[j] && trackList[j].title ? String(trackList[j].title).trim().toLowerCase() : "";
      if (t && low.indexOf(t) >= 0) favorites[String(trackList[j].title)] = true;
    }
    try { localStorage.setItem("jw_favorites", JSON.stringify(favorites)); } catch (e) {}
    renderPlaylistUI();
  };

  /* ---------- server playlists in sidebar + hub (linked users) ---------- */
  function _plCta() {
    var u = _plUid();
    return '<div class="sidebar-pl-cta"><div><i class="fas fa-users mr-1" style="color:#818cf8"></i>' + (u ? "Connect your Discord account to create public playlists and add songs from the player to them." : "Sign in with Discord to create public playlists and add songs from the player to them.") + '</div><button onclick="window._plGate()">' + (u ? "Connect Discord" : "Sign In With Discord") + "</button></div>";
  }
  function _plRenderChip() {
    var e = document.getElementById("sidebar-account-chip");
    if (!e) return;
    if (!window.__plLinked) { e.classList.add("hidden"); return; }
    var d = window.__plDiscord || {};
    e.innerHTML = (d.avatar ? '<img decoding="async" src="' + _plEsc(d.avatar) + '" alt="">' : '<div class="sab-ico"><i class="fas fa-music"></i></div>') + '<div class="sab-txt"><div class="sab-name">' + _plEsc(d.name || _plUid().slice(-8)) + '</div><div class="sab-sub">Public playlists · Discord</div></div>';
    e.classList.remove("hidden");
  }
  function _plServerCards() {
    var h = "";
    for (var i = 0; i < (window.__plServer || []).length; i++) {
      var p = window.__plServer[i];
      var cnt = p.count || (p.tracks ? p.tracks.length : 0);
      h += '<div class="playlist-card" data-plid="' + Number(p.id) + '" data-plname="' + _plEsc(p.name) + '" onclick="if(!(event.target.closest&&event.target.closest(\'.pl-srv-del\')))window.__plOpenServer(this)"><div><div class="playlist-card-name">' + _plEsc(p.name) + '</div><div class="playlist-card-count">' + cnt + ' tracks</div></div><div class="playlist-card-actions"><button class="pl-srv-del" title="Delete Playlist"><i class="fas fa-trash-alt"></i></button></div></div>';
    }
    return h;
  }
  function _plLocalCards() {
    var h = "";
    for (var a = 0; a < customPlaylists.length; a++) {
      var n = customPlaylists[a];
      h += '<div class="playlist-card" onclick="openPlaylistDetail(' + a + ')"><div><div class="playlist-card-name">' + String(n.name || "").replace(/</g, "&lt;") + '</div><div class="playlist-card-count">' + (n.tracks ? n.tracks.length : 0) + ' tracks</div></div><div class="playlist-card-actions"><button onclick="event.stopPropagation();deletePlaylist(' + a + ')" title="Delete Playlist"><i class="fas fa-trash-alt"></i></button></div></div>';
    }
    return h;
  }
  function renderSidebarPlaylists() {
    var e = document.getElementById("sidebar-playlists-container");
    if (!e) return;
    if (window.__plLinked && window.__plServer && window.__plServer.length) {
      e.innerHTML = _plServerCards();
    } else if (customPlaylists.length) {
      e.innerHTML = _plLocalCards();
      if (!window.__plLinked) e.innerHTML += _plCta();
    } else if (window.__plLinked) {
      e.innerHTML = '<div class="text-gray-500 text-[10px] italic">No playlists yet. Click + New to create one.</div>';
    } else {
      e.innerHTML = _plCta();
    }
  }
  function renderHubPlaylists() {
    var e = document.getElementById("custom-playlists-container");
    if (!e) return;
    if (window.__plLinked && window.__plServer && window.__plServer.length) {
      e.innerHTML = _plServerCards();
    } else if (customPlaylists.length) {
      e.innerHTML = _plLocalCards();
      if (!window.__plLinked) e.innerHTML += _plCta();
    } else if (window.__plLinked) {
      e.innerHTML = '<div class="text-gray-500 text-[11px] italic">No custom playlists yet. Click "+ New" to create one.</div>';
    } else {
      e.innerHTML = _plCta();
    }
  }
  window.__plOpenServer = function (card) {
    if (!card) return;
    var id = Number(card.getAttribute("data-plid"));
    if (isNaN(id) || !id) return;
    _plOpenDetail(id);
  };

  /* ---------- confirmCreatePlaylist: server-first for linked users ---------- */
  function confirmCreatePlaylist() {
    var e = document.getElementById("new-playlist-name");
    if (!e) return;
    var t = String(e.value || "").trim();
    if (!t) { try { window.showToast("Please enter a playlist name"); } catch (x) {} return; }
    if (window.__plLinked) {
      _plCreate(t, function () { _plClosePicker(); });
    } else if (_plUid()) {
      _plGate();
    } else {
      customPlaylists.push({ name: t, tracks: [] });
      saveCustomPlaylists();
      hideCreatePlaylistModal();
      try { window.showToast('Playlist "' + t + '" created'); } catch (x) {}
    }
  }

  /* ---------- delegated server card clicks ---------- */
  document.addEventListener("click", function (e) {
    var del = (e.target && e.target.closest) ? e.target.closest(".pl-srv-del") : null;
    if (del) {
      e.preventDefault();
      e.stopPropagation();
      var card = del.closest(".playlist-card");
      if (card) _plDelete(Number(card.getAttribute("data-plid")) || 0, card.getAttribute("data-plname") || "");
      return;
    }
    var pl = (e.target && e.target.closest) ? e.target.closest("[data-plid]") : null;
    if (pl) {
      e.preventDefault();
      e.stopPropagation();
      window.__plOpenServer(pl);
    }
  });

  /* ---------- desktop-only sidebar collapse ---------- */
  window._plGate = _plGate;
  window.toggleSidebarCollapse = function () {
    if (window.matchMedia && window.matchMedia("(max-width:1023px)").matches) return;
    var e = document.getElementById("player-sidebar");
    if (!e) return;
    e.classList.toggle("collapsed");
    var on = e.classList.contains("collapsed");
    try { localStorage.setItem("thw_sidebar_collapsed", on ? "1" : "0"); } catch (x) {}
    var btn = document.getElementById("sidebar-collapse-btn");
    if (btn) btn.innerHTML = on ? '<i class="fas fa-chevron-right"></i>' : '<i class="fas fa-chevron-left"></i>';
  };
  function _plApplyCollapsed() {
    try {
      if (localStorage.getItem("thw_sidebar_collapsed") !== "1") return;
      if (window.matchMedia && window.matchMedia("(max-width:1023px)").matches) return;
      var e = document.getElementById("player-sidebar");
      if (!e) { setTimeout(_plApplyCollapsed, 250); return; }
      e.classList.add("collapsed");
      var btn = document.getElementById("sidebar-collapse-btn");
      if (btn) btn.innerHTML = '<i class="fas fa-chevron-right"></i>';
    } catch (x) {}
  }

  /* ---------- init ---------- */
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { _plHydrate(); _plApplyCollapsed(); });
  } else {
    _plHydrate();
    _plApplyCollapsed();
  }
  window.addEventListener("focus", function () { _plHydrate(); });
  window.addEventListener("visibilitychange", function () { if (!document.hidden) _plHydrate(); });
  window.playerAddToPlaylist = playerAddToPlaylist;
  window._plHydrate = _plHydrate;
  window.isFavorite = isFavorite;
  window.renderSidebarPlaylists = renderSidebarPlaylists;
  window.renderHubPlaylists = renderHubPlaylists;
  window.confirmCreatePlaylist = confirmCreatePlaylist;
})();

Object.keys(coverGradientMap).forEach(function (cover) { if (typeof gradientCache !== "undefined") delete gradientCache[cover]; });
window.__thwCoverGradients = coverGradientMap;

/* ===== Theme switching =====
   Changing the theme used to snap: the accent colours changed in one
   frame and the aura behind the page changed colour with them. The class
   below is added while the change is happening so the fade in style.css
   and themes.css can run - it animates opacity only, so it stays on the
   compositor and costs nothing on a weak phone.

   A MutationObserver is used rather than a hook in account.js because the
   theme can be changed from several places (the settings picker, the
   seasonal row, the community themes gallery, a restored session) and
   watching the attribute catches all of them. */
(function () {
  if (window.__thwThemeWatch) return;
  window.__thwThemeWatch = true;
  var root = document.documentElement;
  var timer = null;
  var last = root.getAttribute("data-theme") || "";
  var start = Date.now();

  function flash() {
    root.classList.add("theme-switching");
    document.body.classList.add("theme-switching");
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () {
      root.classList.remove("theme-switching");
      document.body.classList.remove("theme-switching");
    }, 450);
  }

  new MutationObserver(function () {
    var now = root.getAttribute("data-theme") || "";
    if (now === last) return;   /* the same value written again */
    last = now;
    /* The restore that happens as the account loads is not a change. */
    if (Date.now() - start < 2000) return;
    flash();
  }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
})();
/* The heavy half of booting ends here - the track list, gradients and player
   are built. Release the boot screen (index.html's controller also holds a
   failsafe and a load-event trigger, in case execution never reaches this). */
if (window.__thwBootReady) window.__thwBootReady();
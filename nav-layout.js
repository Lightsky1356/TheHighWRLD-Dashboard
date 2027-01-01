(function () {
  "use strict";

  var STORAGE_KEY = "thwNavigationLayout";
  var HIDDEN_KEY = "thwSidebarCollapsed";
  var GROUPS_KEY = "thwNavigationGroups";
  var GROUPS = [
    { title: "Listen", icon: "fa-headphones", links: [
      ["home", "Lobby", "fa-house"],
      ["player", "WRLD Player", "fa-compact-disc"],
      ["hub", "The Vault", "fa-server"]
    ] },
    { title: "Explore", icon: "fa-compass", links: [
      ["discography", "Discography", "fa-record-vinyl"],
      ["era", "Era Pages", "fa-record-vinyl"],
      ["tracker", "The Tracker", "fa-list-check"],
      ["leaderboard", "Leaderboard", "fa-trophy"],
      ["stats", "Stats", "fa-chart-pie"],
      ["failed", "Failed Projects", "fa-box-archive"]
    ] },
    { title: "Community", icon: "fa-users", links: [
      ["community-themes", "Community Hub", "fa-palette"],
      ["suggestions", "Suggestions", "fa-lightbulb"],
      ["messages", "Messages", "fa-comment-dots"],
      ["wanted", "Wanted Vault", "fa-fire"],
      ["gallery", "Gallery", "fa-images"],
      ["people", "People & Producers", "fa-users"]
    ] },
    { title: "Account", icon: "fa-user", links: [
      ["profile", "Account Dashboard", "fa-user"],
      ["account", "Settings", "fa-gear"]
    ] },
    { title: "Updates", icon: "fa-bell", links: [
      ["updates", "Updates", "fa-bell"],
      ["roadmap", "Roadmap", "fa-map"],
      ["desktop", "Desktop App", "fa-windows"],
      ["about", "About", "fa-circle-info"],
      ["developers", "Public API", "fa-code"],
      ["credits", "Covers", "fa-id-badge"],
      ["action:wrld-log", "WRLD Log", "fa-book-open"]
    ] }
  ];

  function makeButton(className, label, icon) {
    var button = document.createElement("button");
    button.type = "button";
    button.className = className;
    button.setAttribute("aria-label", label);
    button.title = label;
    var glyph = document.createElement("i");
    glyph.className = "fas " + icon;
    glyph.setAttribute("aria-hidden", "true");
    button.appendChild(glyph);
    var text = document.createElement("span");
    text.textContent = label;
    button.appendChild(text);
    return button;
  }

  function storedLayout() {
    try {
      var value = window.localStorage.getItem(STORAGE_KEY);
      return value === "rail" ? "rail" : "classic";
    } catch (error) {
      console.warn("Could not read the saved navigation layout.", error);
      return "classic";
    }
  }

  function storedHidden() {
    try {
      return window.localStorage.getItem(HIDDEN_KEY) === "true";
    } catch (error) {
      console.warn("Could not read the saved sidebar state.", error);
      return false;
    }
  }

  function storedGroups() {
    try {
      var value = window.localStorage.getItem(GROUPS_KEY);
      var parsed = value ? JSON.parse(value) : {};
      return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
    } catch (error) {
      console.warn("Could not read saved navigation groups.", error);
      return {};
    }
  }

  function mountHomeDashboard(main) {
    var home = main.querySelector("#page-section-home");
    var hero = home && home.querySelector(":scope > .hero-bg");
    if (!home || !hero || document.getElementById("thw-home-dashboard")) return;

    var dashboard = document.createElement("section");
    dashboard.id = "thw-home-dashboard";
    dashboard.className = "thw-home-dashboard";
    dashboard.setAttribute("aria-label", "Dashboard overview");
    dashboard.innerHTML =
      '<header class="thw-home-dashboard-head">' +
        '<div><span class="thw-home-eyebrow">YOUR WRLD, AT A GLANCE</span><h2>The vault, in motion.</h2><p>Pick up a track, explore the archive, or catch up with the community.</p></div>' +
        '<button type="button" class="thw-home-shuffle"><i class="fas fa-shuffle" aria-hidden="true"></i><span>Shuffle 100</span></button>' +
      '</header>' +
      '<div class="thw-home-metrics" aria-label="Catalogue overview">' +
        '<div class="thw-home-metric"><span class="thw-home-metric-icon"><i class="fas fa-music" aria-hidden="true"></i></span><span class="thw-home-metric-copy"><strong id="thw-home-track-count">—</strong><span>tracks in the vault</span></span></div>' +
        '<div class="thw-home-metric"><span class="thw-home-metric-icon"><i class="fas fa-microphone-lines" aria-hidden="true"></i></span><span class="thw-home-metric-copy"><strong id="thw-home-producer-count">—</strong><span>producer credits</span></span></div>' +
        '<div class="thw-home-metric"><span class="thw-home-metric-icon"><i class="fas fa-clock" aria-hidden="true"></i></span><span class="thw-home-metric-copy"><strong id="thw-home-runtime">—</strong><span>hours of music</span></span></div>' +
        '<button type="button" class="thw-home-metric thw-home-online" id="thw-home-online" aria-label="Open the members online list"><span class="thw-home-metric-icon is-live"><i class="fas fa-signal" aria-hidden="true"></i></span><span class="thw-home-metric-copy"><strong id="thw-home-online-count">0</strong><span>members online</span></span><i class="fas fa-arrow-up-right-from-square thw-home-metric-go" aria-hidden="true"></i></button>' +
      '</div>' +
      '<div class="thw-home-feature-row">' +
        '<article class="thw-home-feature thw-home-now-playing"><div class="thw-home-feature-head"><span class="thw-home-feature-kicker"><i class="fas fa-compact-disc" aria-hidden="true"></i> ON THE WRLD DECK</span><span class="thw-home-player-state" id="thw-home-player-state">READY</span></div>' +
          '<div class="thw-home-track"><img id="thw-home-track-cover" src="./Juice-WRLD.png" alt="" loading="lazy"><div class="thw-home-track-copy"><strong id="thw-home-track-title">Choose your next track</strong><span id="thw-home-track-artist">The WRLD Deck is ready when you are.</span></div></div>' +
          '<button type="button" class="thw-home-action" data-home-route="player"><i class="fas fa-play" aria-hidden="true"></i> Open WRLD Player</button></article>' +
        '<article class="thw-home-feature thw-home-community"><div class="thw-home-feature-head"><span class="thw-home-feature-kicker"><i class="fas fa-users" aria-hidden="true"></i> COMMUNITY PULSE</span><span class="thw-home-live-dot" aria-hidden="true"></span></div>' +
          '<h3>Find your people.</h3><p>See who is around, then jump into the conversations and ideas shaping the WRLD.</p>' +
          '<div class="thw-home-community-actions"><button type="button" class="thw-home-action" id="thw-home-members">View members online</button><button type="button" class="thw-home-text-action" data-home-route="community">Open community <i class="fas fa-arrow-right" aria-hidden="true"></i></button></div></article>' +
      '</div>' +
      '<nav class="thw-home-shortcuts" aria-label="Explore TheHighWRLD">' +
        '<button type="button" data-home-route="tracker"><i class="fas fa-list-check" aria-hidden="true"></i><span><strong>Browse the vault</strong><small>Search every track</small></span><i class="fas fa-arrow-right" aria-hidden="true"></i></button>' +
        '<button type="button" data-home-route="discography"><i class="fas fa-record-vinyl" aria-hidden="true"></i><span><strong>Explore discography</strong><small>Albums, eras and releases</small></span><i class="fas fa-arrow-right" aria-hidden="true"></i></button>' +
        '<button type="button" data-home-route="wanted"><i class="fas fa-fire" aria-hidden="true"></i><span><strong>Wanted Vault</strong><small>Vote on what comes next</small></span><i class="fas fa-arrow-right" aria-hidden="true"></i></button>' +
        '<button type="button" data-home-route="suggestions"><i class="fas fa-lightbulb" aria-hidden="true"></i><span><strong>Share an idea</strong><small>Help shape the dashboard</small></span><i class="fas fa-arrow-right" aria-hidden="true"></i></button>' +
      '</nav>';

    var lobbyStrip = home.querySelector("#lobby-strip");
    home.insertBefore(dashboard, lobbyStrip || hero.nextSibling);

    dashboard.querySelectorAll("[data-home-route]").forEach(function (button) {
      button.addEventListener("click", function () {
        var route = button.getAttribute("data-home-route");
        if (typeof window.switchAppPage === "function") window.switchAppPage(route);
        else console.error("The dashboard route is unavailable:", route);
      });
    });

    dashboard.querySelector(".thw-home-shuffle").addEventListener("click", function () {
      if (typeof window.vaultShuffle100 === "function") window.vaultShuffle100();
      else console.error("The vault shuffle control is unavailable.");
    });

    function openOnlineList() {
      var online = document.getElementById("site-online-badge");
      if (online) online.click();
      else console.error("The members-online list is unavailable.");
    }
    dashboard.querySelector("#thw-home-online").addEventListener("click", openOnlineList);
    dashboard.querySelector("#thw-home-members").addEventListener("click", openOnlineList);

    var tracks = typeof trackList !== "undefined" && Array.isArray(trackList) ? trackList : null;
    if (!tracks) {
      console.error("The dashboard catalogue summary could not read trackList.");
    } else {
      var producerCredits = new Set();
      var totalSeconds = 0;
      tracks.forEach(function (track) {
        if (track.producer) producerCredits.add(track.producer.trim());
        totalSeconds += Number(track.duration) || 0;
      });
      dashboard.querySelector("#thw-home-track-count").textContent = tracks.length.toLocaleString();
      dashboard.querySelector("#thw-home-producer-count").textContent = producerCredits.size.toLocaleString();
      dashboard.querySelector("#thw-home-runtime").textContent = Math.floor(totalSeconds / 3600).toLocaleString();
    }

    function syncOnlineCount() {
      var count = document.getElementById("presence-count");
      dashboard.querySelector("#thw-home-online-count").textContent = count ? count.textContent.trim() : "0";
    }
    syncOnlineCount();
    var onlineCount = document.getElementById("presence-count");
    if (onlineCount) new MutationObserver(syncOnlineCount).observe(onlineCount, { childList: true, characterData: true, subtree: true });

    function syncDeck() {
      var title = document.getElementById("deck-title");
      var artist = document.getElementById("deck-artist");
      var cover = document.getElementById("deck-cover");
      var audio = document.querySelector("audio");
      var isPlaying = !!(audio && !audio.paused && !audio.ended);
      dashboard.querySelector("#thw-home-track-title").textContent = title && title.textContent.trim() ? title.textContent.trim() : "Choose your next track";
      dashboard.querySelector("#thw-home-track-artist").textContent = artist && artist.textContent.trim() ? artist.textContent.trim() : "The WRLD Deck is ready when you are.";
      if (cover && cover.getAttribute("src")) dashboard.querySelector("#thw-home-track-cover").src = cover.getAttribute("src");
      dashboard.querySelector("#thw-home-player-state").textContent = isPlaying ? "NOW PLAYING" : "DECK READY";
      dashboard.querySelector(".thw-home-now-playing").classList.toggle("is-playing", isPlaying);
    }
    syncDeck();
    var deckTitle = document.getElementById("deck-title");
    var deckCover = document.getElementById("deck-cover");
    if (deckTitle || deckCover) {
      var deckObserver = new MutationObserver(syncDeck);
      if (deckTitle) deckObserver.observe(deckTitle, { childList: true, characterData: true, subtree: true });
      if (deckCover) deckObserver.observe(deckCover, { attributes: true, attributeFilter: ["src"] });
    }
    document.addEventListener("thw:trackplaying", syncDeck);
    document.addEventListener("thw:trackpaused", syncDeck);
    document.addEventListener("thw:trackresumed", syncDeck);
  }

  function boot() {
    var nav = document.querySelector("body > nav");
    var brand = nav && nav.firstElementChild;
    var main = document.querySelector("body > main.w-full");
    if (!nav || !brand || !main) {
      console.error("Navigation layout switcher could not find the app shell.");
      return;
    }

    mountHomeDashboard(main);

    var rail = document.createElement("aside");
    rail.id = "thw-layout-rail";
    rail.setAttribute("aria-label", "Main navigation");
    var brandMark = document.createElement("div");
    brandMark.className = "thw-rail-brand";
    brandMark.title = "TheHighWRLD Dashboard";
    var railBrandText = document.createElement("span");
    railBrandText.className = "thw-rail-brand-text";
    railBrandText.textContent = "TheHighWRLD";
    brandMark.appendChild(railBrandText);
    var railToggleButton = document.createElement("button");
    railToggleButton.type = "button";
    railToggleButton.id = "thw-rail-brand-toggle";
    railToggleButton.className = "thw-rail-brand-toggle";
    railToggleButton.setAttribute("aria-controls", rail.id);
    railToggleButton.innerHTML = '<i class="fas fa-chevron-left" aria-hidden="true"></i>';
    brandMark.appendChild(railToggleButton);
    rail.appendChild(brandMark);
    var railScroll = document.createElement("div");
    railScroll.className = "thw-rail-scroll";
    rail.appendChild(railScroll);
    var collapsedGroups = storedGroups();
    var profileLink = null;

    GROUPS.forEach(function (group) {
      var section = document.createElement("section");
      section.className = "thw-rail-group";
      var groupKey = group.title.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      var heading = document.createElement("button");
      heading.type = "button";
      heading.className = "thw-rail-group-toggle";
      heading.title = group.title;
      heading.setAttribute("aria-label", group.title + " navigation group");
      var groupIcon = document.createElement("i");
      groupIcon.className = "fas " + group.icon;
      groupIcon.setAttribute("aria-hidden", "true");
      heading.appendChild(groupIcon);
      var headingText = document.createElement("span");
      headingText.textContent = group.title;
      heading.appendChild(headingText);
      var chevron = document.createElement("i");
      chevron.className = "fas fa-chevron-down thw-rail-chevron";
      chevron.setAttribute("aria-hidden", "true");
      heading.appendChild(chevron);
      section.appendChild(heading);
      function setGroupCollapsed(collapsed, persist) {
        section.classList.toggle("is-collapsed", collapsed);
        heading.setAttribute("aria-expanded", String(!collapsed));
        if (!persist) return;
        collapsedGroups[groupKey] = collapsed;
        try {
          window.localStorage.setItem(GROUPS_KEY, JSON.stringify(collapsedGroups));
        } catch (error) {
          console.warn("Could not save the navigation group state.", error);
        }
      }
      heading.addEventListener("click", function () {
        setGroupCollapsed(!section.classList.contains("is-collapsed"), true);
      });
      setGroupCollapsed(collapsedGroups[groupKey] === true, false);
      group.links.forEach(function (entry) {
        var link = makeButton("thw-rail-link", entry[1], entry[2]);
        if (entry[0].indexOf("action:") === 0) {
          link.setAttribute("data-action", entry[0].slice(7));
          link.addEventListener("click", function () {
            if (typeof window.showWrldLog === "function") window.showWrldLog();
            else console.warn("The WRLD Log is not available on this page.");
            closeMobileRail();
          });
        } else {
          link.setAttribute("data-route", entry[0]);
          if (entry[0] === "profile") {
            profileLink = link;
            link.classList.add("thw-rail-profile-route");
          }
          link.addEventListener("click", function () {
            if (typeof window.switchAppPage !== "function") {
              console.error("The app page router is unavailable.");
              return;
            }
            window.switchAppPage(entry[0]);
            closeMobileRail();
          });
        }
        section.appendChild(link);
      });
      railScroll.appendChild(section);
    });

    var profileCard = document.createElement("button");
    profileCard.type = "button";
    profileCard.id = "thw-rail-profile";
    profileCard.className = "thw-rail-profile is-auth-hidden";
    profileCard.setAttribute("aria-label", "Open your profile");
    profileCard.innerHTML =
      '<span class="thw-rail-profile-avatar" id="thw-rail-profile-avatar" aria-hidden="true"><i class="fas fa-user"></i></span>' +
      '<span class="thw-rail-profile-copy"><strong id="thw-rail-profile-name">Your profile</strong><small id="thw-rail-profile-level">Member</small></span>' +
      '<i class="fas fa-arrow-up-right-from-square thw-rail-profile-open" aria-hidden="true"></i>';
    profileCard.addEventListener("click", function () {
      if (typeof window.switchAppPage === "function") {
        window.switchAppPage("profile");
        closeMobileRail();
      } else {
        console.error("The profile page router is unavailable.");
      }
    });
    rail.appendChild(profileCard);

    var signInCard = document.createElement("button");
    signInCard.type = "button";
    signInCard.id = "thw-rail-signin";
    signInCard.className = "thw-rail-profile thw-rail-signin is-auth-hidden";
    signInCard.setAttribute("aria-label", "Sign in");
    signInCard.innerHTML =
      '<span class="thw-rail-profile-avatar" aria-hidden="true"><i class="fas fa-right-to-bracket"></i></span>' +
      '<span class="thw-rail-profile-copy"><strong>Sign in</strong><small>Sync your library, earn XP.</small></span>' +
      '<i class="fas fa-arrow-right thw-rail-profile-open" aria-hidden="true"></i>';
    signInCard.addEventListener("click", function () {
      var signInButton = document.getElementById("navPillAuthBtn");
      if (signInButton) signInButton.click();
      else console.error("The sign-in control is unavailable.");
    });
    rail.appendChild(signInCard);

    var drp = brand.querySelector("#ps-nav-drp");
    var brandText = brand.querySelector(".brand-text");
    var mobileToggleButton = document.createElement("button");
    mobileToggleButton.type = "button";
    mobileToggleButton.id = "thw-mobile-rail-toggle";
    mobileToggleButton.className = "thw-mobile-rail-toggle";
    mobileToggleButton.setAttribute("aria-controls", rail.id);
    mobileToggleButton.innerHTML = '<i class="fas fa-bars-staggered" aria-hidden="true"></i>';
    brand.insertBefore(mobileToggleButton, brandText || brand.firstChild);

    var searchButton = document.createElement("button");
    searchButton.type = "button";
    searchButton.id = "thw-shell-search";
    searchButton.className = "thw-shell-search";
    searchButton.setAttribute("aria-label", "Search tracks and people");
    searchButton.innerHTML = '<i class="fas fa-magnifying-glass" aria-hidden="true"></i><span>Search tracks, people and pages</span><kbd>Ctrl K</kbd>';
    searchButton.addEventListener("click", function (event) {
      event.stopPropagation();
      var search = document.querySelector("#globalSearchWrap .gs-toggle");
      if (search) search.click();
      else console.error("The global search control is unavailable.");
    });
    if (brandText) brand.insertBefore(searchButton, drp || null);

    nav.insertAdjacentElement("afterend", rail);

    var mobileScrim = document.createElement("button");
    mobileScrim.type = "button";
    mobileScrim.id = "thw-mobile-rail-scrim";
    mobileScrim.setAttribute("aria-label", "Close navigation menu");
    mobileScrim.hidden = true;
    document.body.appendChild(mobileScrim);

    var rightRail = document.createElement("aside");
    rightRail.id = "thw-layout-right-rail";
    rightRail.setAttribute("aria-label", "Open the right panel");
    var rightButton = makeButton("thw-right-rail-button", "Open right panel", "fa-chevron-left");
    rightButton.setAttribute("aria-expanded", "false");
    rightButton.addEventListener("click", function () {
      if (typeof window.thwOpenSideTab === "function") window.thwOpenSideTab("queue");
      else console.error("The desktop queue, lyrics, and comments panel is unavailable.");
    });
    rightRail.appendChild(rightButton);
    document.body.appendChild(rightRail);

    var settingButton = document.getElementById("thw-layout-setting");
    if (!settingButton) {
      console.error("Navigation layout setting is missing from the Settings page.");
    }

    function syncSidebarToggles() {
      var isMobile = window.matchMedia("(max-width: 767px)").matches;
      var hidden = document.documentElement.classList.contains("thw-rail-hidden");
      var expanded = isMobile ? document.documentElement.classList.contains("thw-mobile-rail-open") : !hidden;
      var label = isMobile ? (expanded ? "Close navigation menu" : "Open navigation menu") :
        (hidden ? "Show sidebar" : "Hide sidebar");
      railToggleButton.setAttribute("aria-expanded", String(expanded));
      railToggleButton.setAttribute("aria-label", label);
      railToggleButton.title = label;
      railToggleButton.querySelector("i").className = "fas " + (hidden ? "fa-chevron-right" : "fa-chevron-left");
      mobileToggleButton.setAttribute("aria-expanded", String(expanded));
      mobileToggleButton.setAttribute("aria-label", label);
      mobileToggleButton.title = label;
      mobileToggleButton.querySelector("i").className = "fas " + (expanded ? "fa-xmark" : "fa-bars-staggered");
    }

    function setSidebarHidden(hidden, persist) {
      document.documentElement.classList.toggle("thw-rail-hidden", hidden);
      syncSidebarToggles();
      if (persist) {
        try {
          window.localStorage.setItem(HIDDEN_KEY, String(hidden));
        } catch (error) {
          console.warn("Could not save the sidebar state.", error);
        }
      }
    }

    function closeMobileRail() {
      document.documentElement.classList.remove("thw-mobile-rail-open");
      mobileScrim.hidden = true;
      syncSidebarToggles();
    }

    function toggleSidebar() {
      if (window.matchMedia("(max-width: 767px)").matches) {
        var open = !document.documentElement.classList.contains("thw-mobile-rail-open");
        document.documentElement.classList.toggle("thw-mobile-rail-open", open);
        mobileScrim.hidden = !open;
        syncSidebarToggles();
        return;
      }
      setSidebarHidden(!document.documentElement.classList.contains("thw-rail-hidden"), true);
    }
    railToggleButton.addEventListener("click", toggleSidebar);
    mobileToggleButton.addEventListener("click", toggleSidebar);
    mobileScrim.addEventListener("click", closeMobileRail);

    function syncRightRail() {
      var panel = document.getElementById("queue-side");
      var isOpen = !!(panel && panel.classList.contains("is-open"));
      rightButton.setAttribute("aria-expanded", String(isOpen));
      rightButton.setAttribute("aria-label", isOpen ? "Close right panel" : "Open right panel");
      rightButton.title = isOpen ? "Close right panel" : "Open right panel";
    }

    function savedAuthUser() {
      try {
        var stored = window.localStorage.getItem("wantedAuthUser");
        var user = stored ? JSON.parse(stored) : null;
        return user && typeof user === "object" && !Array.isArray(user) ? user : null;
      } catch (error) {
        console.warn("Could not read the saved profile for the navigation rail.", error);
        return null;
      }
    }

    function syncRailProfile() {
      var authWrap = document.getElementById("nav-account-wrap");
      var signInButton = document.getElementById("navPillAuthBtn");
      var savedUser = savedAuthUser();
      var signedIn = authWrap
        ? window.getComputedStyle(authWrap).display !== "none" &&
          (!signInButton || signInButton.style.display === "none" || !!savedUser)
        : !!savedUser;
      profileCard.classList.toggle("is-auth-hidden", !signedIn);
      signInCard.classList.toggle("is-auth-hidden", signedIn);
      if (profileLink) profileLink.classList.toggle("is-auth-hidden", !signedIn);
      if (!signedIn) return;

      var user = savedUser;
      var menuName = document.querySelector("#navAccountSignedIn .acct-name");
      var name = user && (user.name || user.username || user.email);
      if (!name && menuName) name = menuName.textContent.trim();
      name = String(name || "Your profile");
      var rank = document.getElementById("acctRankTitle");
      var level = document.getElementById("acctLevel");
      var rankText = rank && rank.textContent.trim();
      var levelText = level && level.textContent.trim();
      document.getElementById("thw-rail-profile-name").textContent = name;
      document.getElementById("thw-rail-profile-level").textContent =
        rankText ? rankText + (levelText ? " | Level " + levelText : "") : "Member";
      profileCard.setAttribute("aria-label", "Open " + name + "'s profile");

      var avatar = document.getElementById("navAvatarInner");
      var avatarBox = document.getElementById("thw-rail-profile-avatar");
      avatarBox.replaceChildren();
      var image = avatar && avatar.querySelector("img");
      var icon = avatar && avatar.querySelector("i");
      if (image) {
        avatarBox.appendChild(image.cloneNode(false));
      } else if (icon) {
        avatarBox.appendChild(icon.cloneNode(true));
      } else {
        avatarBox.textContent = (avatar && avatar.textContent.trim()) || name.charAt(0).toUpperCase();
      }
    }

    var panelObserver = new MutationObserver(syncRightRail);
    var observedPanel = null;
    var bodyObserver = new MutationObserver(function () {
      var panel = document.getElementById("queue-side");
      if (panel && panel !== observedPanel) {
        observedPanel = panel;
        panelObserver.observe(panel, { attributes: true, childList: true, subtree: true, attributeFilter: ["class", "hidden"] });
      }
      syncRightRail();
    });
    bodyObserver.observe(document.body, { childList: true });

    var authSlot = document.getElementById("nav-auth-control-slot");
    if (authSlot) {
      var authObserver = new MutationObserver(syncRailProfile);
      authObserver.observe(authSlot, {
        attributes: true,
        attributeFilter: ["src", "style"],
        childList: true,
        characterData: true,
        subtree: true
      });
    }
    syncRailProfile();

    if (settingButton) {
      settingButton.addEventListener("click", function () {
        setLayout(document.documentElement.classList.contains("thw-layout-rail") ? "classic" : "rail", true);
      });
    }

    function syncActiveRoute() {
      var activePage = document.querySelector("main.w-full .app-page.active");
      var activeRoute = activePage ? activePage.id.replace(/^page-section-/, "") : "";
      rail.querySelectorAll(".thw-rail-link[data-route]").forEach(function (link) {
        var active = link.getAttribute("data-route") === activeRoute;
        link.classList.toggle("active", active);
        if (active) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
    }

    function setLayout(layout, persist) {
      var useRail = layout === "rail" ? "rail" : "classic";
      document.documentElement.classList.toggle("thw-layout-rail", useRail === "rail");
      if (settingButton) {
        settingButton.setAttribute("aria-pressed", String(useRail === "rail"));
        settingButton.setAttribute("aria-label", useRail === "rail" ? "Switch to classic layout" : "Switch to the new layout");
        settingButton.title = useRail === "rail" ? "Switch to classic layout" : "Switch to the new layout";
        var settingLabel = settingButton.querySelector("[data-layout-label]");
        if (settingLabel) settingLabel.textContent = useRail === "rail" ? "Use classic layout" : "Use new layout";
        var settingIcon = settingButton.querySelector("i");
        if (settingIcon) settingIcon.className = "fas " + (useRail === "rail" ? "fa-table-columns" : "fa-bars-staggered");
      }
      if (useRail === "classic") closeMobileRail();
      setSidebarHidden(storedHidden(), false);
      if (persist) {
        try {
          window.localStorage.setItem(STORAGE_KEY, useRail);
        } catch (error) {
          console.warn("Could not save the navigation layout preference.", error);
        }
      }
      syncActiveRoute();
      syncRightRail();
      document.dispatchEvent(new CustomEvent("thw:layoutchange", { detail: { layout: useRail } }));
    }

    window.thwSetNavigationLayout = function (layout) {
      setLayout(layout, true);
    };
    window.addEventListener("resize", function () {
      if (window.matchMedia("(max-width: 767px)").matches) syncSidebarToggles();
      else closeMobileRail();
    }, { passive: true });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMobileRail();
    });

    var routeObserver = new MutationObserver(syncActiveRoute);
    main.querySelectorAll(".app-page").forEach(function (page) {
      routeObserver.observe(page, { attributes: true, attributeFilter: ["class"] });
    });
    setSidebarHidden(storedHidden(), false);
    setLayout(storedLayout(), false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();

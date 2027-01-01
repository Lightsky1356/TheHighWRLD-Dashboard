(function () {
  "use strict";

  var STORAGE_KEY = "thwNavigationLayout";
  var COLLAPSED_KEY = "thwSidebarCollapsed";
  var GROUPS_KEY = "thwNavigationGroups";
  var GROUPS = [
    { title: "Listen", icon: "fa-headphones", links: [
      ["home", "Dashboard", "fa-house"],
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
      ["gallery", "Gallery", "fa-images"]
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

  function storedCollapsed() {
    try {
      return window.localStorage.getItem(COLLAPSED_KEY) === "true";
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

  function boot() {
    var nav = document.querySelector("body > nav");
    var brand = nav && nav.firstElementChild;
    var main = document.querySelector("body > main.w-full");
    if (!nav || !brand || !main) {
      console.error("Navigation layout switcher could not find the app shell.");
      return;
    }

    var rail = document.createElement("aside");
    rail.id = "thw-layout-rail";
    rail.setAttribute("aria-label", "Main navigation");
    var brandMark = document.createElement("div");
    brandMark.className = "thw-rail-brand";
    brandMark.textContent = "TheHighWRLD";
    brandMark.title = "TheHighWRLD Dashboard";
    rail.appendChild(brandMark);
    var collapsedGroups = storedGroups();
    var pageTitles = {};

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
          pageTitles[entry[0]] = entry[1];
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
      rail.appendChild(section);
    });

    var drp = brand.querySelector("#ps-nav-drp");
    var brandText = brand.querySelector(".brand-text");
    var sidebarButton = document.createElement("button");
    sidebarButton.type = "button";
    sidebarButton.id = "thw-shell-sidebar-toggle";
    sidebarButton.className = "thw-shell-sidebar-toggle";
    sidebarButton.setAttribute("aria-controls", rail.id);
    var sidebarIcon = document.createElement("i");
    sidebarIcon.className = "fas fa-bars-staggered";
    sidebarIcon.setAttribute("aria-hidden", "true");
    sidebarButton.appendChild(sidebarIcon);
    brand.insertBefore(sidebarButton, brandText || brand.firstChild);

    var pageTitle = document.createElement("span");
    pageTitle.id = "thw-shell-page-title";
    pageTitle.setAttribute("aria-live", "polite");
    pageTitle.textContent = "Dashboard";
    if (brandText) brand.insertBefore(pageTitle, drp || null);

    nav.insertAdjacentElement("afterend", rail);

    var mobileScrim = document.createElement("button");
    mobileScrim.type = "button";
    mobileScrim.id = "thw-mobile-rail-scrim";
    mobileScrim.setAttribute("aria-label", "Close navigation menu");
    mobileScrim.hidden = true;
    document.body.appendChild(mobileScrim);

    var rightRail = document.createElement("aside");
    rightRail.id = "thw-layout-right-rail";
    rightRail.setAttribute("aria-label", "Quick access");
    var rightButtons = [];
    [
      ["queue", "Queue", "fa-list"],
      ["lyrics", "Lyrics", "fa-align-left"],
      ["player", "Now Playing", "fa-compact-disc"]
    ].forEach(function (entry) {
      var button = makeButton("thw-right-rail-button", entry[1], entry[2]);
      if (entry[0] === "player") {
        button.addEventListener("click", function () {
          if (typeof window.switchAppPage === "function") window.switchAppPage("player");
          else console.error("The app page router is unavailable.");
        });
      } else {
        button.setAttribute("data-panel-tab", entry[0]);
        button.setAttribute("aria-pressed", "false");
        button.addEventListener("click", function () {
          var panel = document.getElementById("queue-side");
          var isOpen = panel && panel.classList.contains("is-open");
          var activeTab = panel && panel.querySelector(".qs-tab.is-active");
          if (isOpen && activeTab && activeTab.getAttribute("data-tab") === entry[0] &&
              typeof window.toggleQueuePanel === "function") {
            window.toggleQueuePanel();
          } else if (typeof window.thwOpenSideTab === "function") {
            window.thwOpenSideTab(entry[0]);
          } else {
            console.error("The desktop queue and lyrics panel is unavailable.");
          }
          syncRightRail();
        });
        rightButtons.push(button);
      }
      rightRail.appendChild(button);
    });
    document.body.appendChild(rightRail);

    var settingButton = document.getElementById("thw-layout-setting");
    if (!settingButton) {
      console.error("Navigation layout setting is missing from the Settings page.");
    }

    function setSidebarCollapsed(collapsed, persist) {
      document.documentElement.classList.toggle("thw-rail-collapsed", collapsed);
      var isMobile = window.matchMedia("(max-width: 767px)").matches;
      var expanded = isMobile ? document.documentElement.classList.contains("thw-mobile-rail-open") : !collapsed;
      var label = isMobile ? (expanded ? "Close navigation menu" : "Open navigation menu") :
        (collapsed ? "Expand sidebar" : "Collapse sidebar");
      sidebarButton.setAttribute("aria-expanded", String(expanded));
      sidebarButton.setAttribute("aria-label", label);
      sidebarButton.title = label;
      sidebarIcon.className = "fas " + (collapsed ? "fa-bars" : "fa-bars-staggered");
      if (persist) {
        try {
          window.localStorage.setItem(COLLAPSED_KEY, String(collapsed));
        } catch (error) {
          console.warn("Could not save the sidebar state.", error);
        }
      }
    }

    function closeMobileRail() {
      document.documentElement.classList.remove("thw-mobile-rail-open");
      mobileScrim.hidden = true;
      if (window.matchMedia("(max-width: 767px)").matches) {
        sidebarButton.setAttribute("aria-expanded", "false");
        sidebarButton.setAttribute("aria-label", "Open navigation menu");
        sidebarButton.title = "Open navigation menu";
      } else {
        var collapsed = document.documentElement.classList.contains("thw-rail-collapsed");
        sidebarButton.setAttribute("aria-expanded", String(!collapsed));
        sidebarButton.setAttribute("aria-label", collapsed ? "Expand sidebar" : "Collapse sidebar");
        sidebarButton.title = collapsed ? "Expand sidebar" : "Collapse sidebar";
      }
    }

    function toggleSidebar() {
      if (window.matchMedia("(max-width: 767px)").matches) {
        var open = !document.documentElement.classList.contains("thw-mobile-rail-open");
        document.documentElement.classList.toggle("thw-mobile-rail-open", open);
        mobileScrim.hidden = !open;
        sidebarButton.setAttribute("aria-expanded", String(open));
        sidebarButton.setAttribute("aria-label", open ? "Close navigation menu" : "Open navigation menu");
        sidebarButton.title = open ? "Close navigation menu" : "Open navigation menu";
        return;
      }
      setSidebarCollapsed(!document.documentElement.classList.contains("thw-rail-collapsed"), true);
    }
    sidebarButton.addEventListener("click", toggleSidebar);
    mobileScrim.addEventListener("click", closeMobileRail);

    function syncRightRail() {
      var panel = document.getElementById("queue-side");
      var isOpen = !!(panel && panel.classList.contains("is-open"));
      var activeTab = panel && panel.querySelector(".qs-tab.is-active");
      rightButtons.forEach(function (button) {
        button.setAttribute("aria-pressed", String(isOpen && activeTab &&
          activeTab.getAttribute("data-tab") === button.getAttribute("data-panel-tab")));
      });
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

    if (settingButton) {
      settingButton.addEventListener("click", function () {
        setLayout(document.documentElement.classList.contains("thw-layout-rail") ? "classic" : "rail", true);
      });
    }

    function syncActiveRoute() {
      var activePage = document.querySelector("main.w-full .app-page.active");
      var activeRoute = activePage ? activePage.id.replace(/^page-section-/, "") : "";
      pageTitle.textContent = pageTitles[activeRoute] || "TheHighWRLD";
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
      sidebarButton.hidden = useRail !== "rail";
      if (useRail === "classic") closeMobileRail();
      setSidebarCollapsed(storedCollapsed(), false);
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
      if (!window.matchMedia("(max-width: 767px)").matches) closeMobileRail();
    }, { passive: true });
    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") closeMobileRail();
    });

    var routeObserver = new MutationObserver(syncActiveRoute);
    main.querySelectorAll(".app-page").forEach(function (page) {
      routeObserver.observe(page, { attributes: true, attributeFilter: ["class"] });
    });
    setSidebarCollapsed(storedCollapsed(), false);
    setLayout(storedLayout(), false);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();

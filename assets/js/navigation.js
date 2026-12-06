/**
 * PYNEK Pro — Header navigation
 * Accessible mobile menu with focus management and Escape-to-close.
 */
(function () {
  "use strict";

  var header = document.querySelector(".site-header");
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("primary-nav");
  if (!header || !toggle || !nav) return;

  var mq = window.matchMedia("(max-width: 1180px)");
  var lastFocus = null;

  function focusables() {
    return Array.prototype.slice.call(nav.querySelectorAll("a[href], button:not([disabled])")).filter(function (n) { return n.offsetParent !== null; });
  }

  function setInert(isMobileClosed) {
    // When the mobile menu is closed, keep its links out of the tab order.
    if (isMobileClosed) nav.setAttribute("inert", "");
    else nav.removeAttribute("inert");
  }

  function open() {
    lastFocus = document.activeElement;
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close menu");
    nav.classList.add("is-open");
    document.body.classList.add("nav-open");
    setInert(false);
    var items = focusables();
    if (items.length) items[0].focus();
  }

  function close(returnFocus) {
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    nav.classList.remove("is-open");
    document.body.classList.remove("nav-open");
    setInert(mq.matches);
    if (returnFocus && lastFocus) toggle.focus();
    if (typeof closeMenus === "function") closeMenus();
  }

  toggle.addEventListener("click", function () {
    if (toggle.getAttribute("aria-expanded") === "true") close(true);
    else open();
  });

  document.addEventListener("keydown", function (e) {
    if (!nav.classList.contains("is-open")) return;
    if (e.key === "Escape") {
      close(true);
      return;
    }
    if (e.key === "Tab") {
      // Trap focus between the toggle and the menu while open.
      var items = [toggle].concat(focusables());
      var first = items[0];
      var last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  });

  nav.addEventListener("click", function (e) {
    if (e.target.closest("a") && nav.classList.contains("is-open")) close(false);
  });

  function onBreakpoint() {
    if (!mq.matches) {
      nav.classList.remove("is-open");
      document.body.classList.remove("nav-open");
      toggle.setAttribute("aria-expanded", "false");
    }
    setInert(mq.matches && !nav.classList.contains("is-open"));
  }
  if (mq.addEventListener) mq.addEventListener("change", onBreakpoint);
  else if (mq.addListener) mq.addListener(onBreakpoint);
  onBreakpoint();

  // ---- Dropdown menus (Products, Hardware) ----
  var menuToggles = Array.prototype.slice.call(nav.querySelectorAll("[data-menu-toggle]"));
  function closeMenus(except) {
    menuToggles.forEach(function (btn) {
      if (btn === except) return;
      btn.setAttribute("aria-expanded", "false");
      var m = document.getElementById(btn.getAttribute("aria-controls"));
      if (m) m.hidden = true;
    });
  }
  menuToggles.forEach(function (btn) {
    var menu = document.getElementById(btn.getAttribute("aria-controls"));
    if (!menu) return;
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      var open = btn.getAttribute("aria-expanded") === "true";
      closeMenus(btn);
      btn.setAttribute("aria-expanded", String(!open));
      menu.hidden = open;
    });
    menu.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !mq.matches) {
        e.stopPropagation();
        closeMenus();
        btn.focus();
      }
    });
  });
  document.addEventListener("click", function (e) {
    if (!mq.matches && !e.target.closest(".nav-item")) closeMenus();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && !mq.matches && menuToggles.some(function (b) { return b.getAttribute("aria-expanded") === "true"; })) {
      var openBtn = menuToggles.filter(function (b) { return b.getAttribute("aria-expanded") === "true"; })[0];
      closeMenus();
      if (openBtn) openBtn.focus();
    }
  });
  // Close a desktop dropdown when focus leaves it.
  nav.addEventListener("focusout", function (e) {
    if (mq.matches) return;
    var item = e.target.closest(".nav-item");
    if (item && (!e.relatedTarget || !item.contains(e.relatedTarget))) {
      var btn = item.querySelector("[data-menu-toggle]");
      if (btn && btn.getAttribute("aria-expanded") === "true") closeMenus();
    }
  });

  // Header shadow once the page scrolls.
  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
})();

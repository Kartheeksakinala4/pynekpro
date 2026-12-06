/**
 * PYNEK Pro — Progressive UI interactions
 *  - Scroll reveal animations (respects reduced motion)
 *  - FAQ accordions
 *  - Smooth in-page anchor scrolling with focus management
 *  - Knowledge Hub search + category filtering
 */
(function () {
  "use strict";

  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- Scroll reveal ---------------- */
  (function initReveal() {
    var items = document.querySelectorAll("[data-reveal]");
    if (!items.length || reduced || !("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });

    var vh = window.innerHeight || document.documentElement.clientHeight;
    Array.prototype.forEach.call(items, function (item) {
      // Only hide elements that are currently below the fold to avoid flashes.
      if (item.getBoundingClientRect().top > vh * 0.92) {
        var delay = item.getAttribute("data-reveal-delay");
        if (delay) item.style.setProperty("--reveal-delay", parseInt(delay, 10) + "ms");
        item.classList.add("is-pending");
        observer.observe(item);
      }
    });
  })();

  /* ---------------- Accordion ---------------- */
  (function initAccordions() {
    var triggers = document.querySelectorAll(".accordion__trigger");
    Array.prototype.forEach.call(triggers, function (trigger) {
      var panel = document.getElementById(trigger.getAttribute("aria-controls"));
      if (!panel) return;
      // Panels are visible by default in the HTML (no-JS friendly); collapse them now.
      if (trigger.getAttribute("aria-expanded") !== "true") panel.hidden = true;
      trigger.addEventListener("click", function () {
        var expanded = trigger.getAttribute("aria-expanded") === "true";
        trigger.setAttribute("aria-expanded", String(!expanded));
        panel.hidden = expanded;
      });
    });
  })();

  /* ---------------- Smooth anchor scrolling ---------------- */
  document.addEventListener("click", function (e) {
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute("href").slice(1);
    if (!id) return;
    var target = document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (!target.hasAttribute("tabindex") && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) {
      target.setAttribute("tabindex", "-1");
    }
    target.focus({ preventScroll: true });
    if (history.replaceState) history.replaceState(null, "", "#" + id);
  });

  /* ---------------- Knowledge Hub: search + filter ---------------- */
  (function initArticleFilter() {
    var root = document.querySelector("[data-article-filter]");
    if (!root) return;

    var search = root.querySelector("[data-article-search]");
    var chips = root.querySelectorAll("[data-filter-category]");
    var cards = document.querySelectorAll("[data-article]");
    var status = document.querySelector("[data-article-status]");
    var empty = document.querySelector("[data-article-empty]");
    var resetBtn = document.querySelector("[data-article-reset]");
    var activeCategory = "all";

    function normalise(text) {
      return (text || "").toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "");
    }

    function apply() {
      var terms = normalise(search ? search.value : "").split(/\s+/).filter(Boolean);
      var shown = 0;
      Array.prototype.forEach.call(cards, function (card) {
        var haystack = normalise(card.getAttribute("data-search"));
        var categoryOk = activeCategory === "all" || card.getAttribute("data-category") === activeCategory;
        var termsOk = terms.every(function (t) { return haystack.indexOf(t) !== -1; });
        var visible = categoryOk && termsOk;
        card.hidden = !visible;
        if (visible) shown++;
      });
      if (empty) empty.hidden = shown !== 0;
      if (status) {
        status.textContent = shown === 1 ? "Showing 1 article" : "Showing " + shown + " articles";
      }
      // Keep the URL shareable without reloading.
      if (history.replaceState) {
        var params = new URLSearchParams();
        if (activeCategory !== "all") params.set("category", activeCategory);
        if (search && search.value.trim()) params.set("q", search.value.trim());
        var qs = params.toString();
        history.replaceState(null, "", window.location.pathname + (qs ? "?" + qs : ""));
      }
    }

    function setCategory(category) {
      activeCategory = category;
      Array.prototype.forEach.call(chips, function (chip) {
        chip.setAttribute("aria-pressed", String(chip.getAttribute("data-filter-category") === category));
      });
      apply();
    }

    Array.prototype.forEach.call(chips, function (chip) {
      chip.addEventListener("click", function () { setCategory(chip.getAttribute("data-filter-category")); });
    });

    if (search) {
      var debounce;
      search.addEventListener("input", function () {
        clearTimeout(debounce);
        debounce = setTimeout(apply, 120);
      });
      var form = search.closest("form");
      if (form) form.addEventListener("submit", function (e) { e.preventDefault(); apply(); });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        if (search) search.value = "";
        setCategory("all");
        if (search) search.focus();
      });
    }

    // Restore state from the URL (?category=…&q=…)
    var params = new URLSearchParams(window.location.search);
    var initialCategory = params.get("category");
    var validCategory = Array.prototype.some.call(chips, function (c) {
      return c.getAttribute("data-filter-category") === initialCategory;
    });
    if (search && params.get("q")) search.value = params.get("q").slice(0, 100);
    setCategory(validCategory ? initialCategory : "all");
  })();
})();

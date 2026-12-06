/**
 * PYNEK Pro — Shared site behaviour
 * Small utilities used across pages plus the back-to-top control.
 * Exposes a tiny, dependency-free helper namespace: window.PYNEK.
 */
(function () {
  "use strict";

  document.documentElement.classList.add("js");

  /**
   * Build a DOM element safely. Text is always assigned via textContent so
   * untrusted strings can never be interpreted as HTML.
   *   el("p", { className: "x", text: "Hello" }, [childNode, "text"])
   */
  function el(tag, props, children) {
    var node = document.createElement(tag);
    if (props) {
      Object.keys(props).forEach(function (key) {
        var value = props[key];
        if (value === undefined || value === null || value === false) return;
        if (key === "text") node.textContent = value;
        else if (key === "className") node.className = value;
        else if (key === "dataset") Object.keys(value).forEach(function (d) { node.dataset[d] = value[d]; });
        else if (key.indexOf("on") === 0 && typeof value === "function") node.addEventListener(key.slice(2), value);
        else node.setAttribute(key, value === true ? "" : String(value));
      });
    }
    (children || []).forEach(function (child) {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
    });
    return node;
  }

  /** Clone an inline SVG icon from the page's <template id="icon-NAME">. */
  function icon(name, className) {
    var tpl = document.getElementById("icon-" + name);
    var svg;
    if (tpl && tpl.content && tpl.content.firstElementChild) {
      svg = tpl.content.firstElementChild.cloneNode(true);
    } else {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("viewBox", "0 0 24 24");
    }
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("focusable", "false");
    if (className) svg.setAttribute("class", className);
    return svg;
  }

  function clear(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function formatBytes(bytes) {
    if (!isFinite(bytes) || bytes < 0) return "—";
    if (bytes < 1024) return bytes + " B";
    var units = ["KB", "MB", "GB"];
    var value = bytes / 1024;
    var i = 0;
    while (value >= 1024 && i < units.length - 1) { value /= 1024; i++; }
    return value.toFixed(value >= 10 ? 0 : 1) + " " + units[i];
  }

  function prefersReducedMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  /** fetch() with a timeout. Resolves/rejects like fetch. */
  function fetchWithTimeout(url, options, timeoutMs) {
    var controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs || 12000) : null;
    var opts = Object.assign({}, options || {}, controller ? { signal: controller.signal } : {});
    return fetch(url, opts).finally(function () { if (timer) clearTimeout(timer); });
  }

  function config() {
    return window.PYNEK_CONFIG || {};
  }

  window.PYNEK = {
    el: el,
    icon: icon,
    clear: clear,
    formatBytes: formatBytes,
    prefersReducedMotion: prefersReducedMotion,
    fetchWithTimeout: fetchWithTimeout,
    config: config
  };

  // ---- Back to top ----
  var backToTop = document.querySelector(".back-to-top");
  if (backToTop) {
    var visible = false;
    var onScroll = function () {
      var shouldShow = window.scrollY > 600;
      if (shouldShow !== visible) {
        visible = shouldShow;
        backToTop.classList.toggle("is-visible", visible);
        backToTop.tabIndex = visible ? 0 : -1;
      }
    };
    backToTop.tabIndex = -1;
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    backToTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      var target = document.getElementById("main") || document.body;
      target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
  }

  // ---- Current year in footer ----
  var year = document.querySelector("[data-current-year]");
  if (year) year.textContent = String(new Date().getFullYear());
})();

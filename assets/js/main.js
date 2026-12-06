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

  /** POST JSON. Resolves { ok, status, data } — never throws for HTTP errors. */
  function postJSON(endpoint, payload) {
    return fetchWithTimeout(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin"
    }, config().requestTimeoutMs).then(function (res) {
      return res.text().then(function (text) {
        var data = {};
        try { data = text ? JSON.parse(text) : {}; } catch (e) { data = {}; }
        return { ok: res.ok, status: res.status, data: data && typeof data === "object" ? data : {} };
      });
    });
  }

  /** Render an accessible status callout into a container. kind: ok | error | warn | info */
  function showStatus(container, kind, title, text, extra, focus) {
    if (!container) return null;
    clear(container);
    if (!kind) return null;
    var cls = { ok: "callout--ok", error: "callout--risk", warn: "callout--warn", info: "callout--neutral" }[kind];
    var ic = { ok: "check-circle", error: "alert-triangle", warn: "alert-circle", info: "info" }[kind];
    var body = [el("p", null, [title ? el("strong", { text: title + " " }) : null, text || ""])];
    if (extra) body.push(extra);
    var box = el("div", { className: "callout " + cls, tabindex: "-1" }, [icon(ic), el("div", null, body)]);
    container.appendChild(box);
    if (focus !== false) box.focus();
    return box;
  }

  function mailtoParagraph(prefix, address) {
    if (!address) return null;
    return el("p", null, [prefix + " ", el("a", { href: "mailto:" + address, text: address }), "."]);
  }

  /** Persist small, non-sensitive UI state in localStorage (fails silently). */
  var store = {
    get: function (key, fallback) {
      try { var v = window.localStorage.getItem("pynek:" + key); return v === null ? fallback : JSON.parse(v); } catch (e) { return fallback; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem("pynek:" + key, JSON.stringify(value)); return true; } catch (e) { return false; }
    },
    remove: function (key) {
      try { window.localStorage.removeItem("pynek:" + key); } catch (e) { /* ignore */ }
    }
  };

  /** Trigger a download of a text file generated on the device. */
  function downloadText(filename, text) {
    var blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = el("a", { href: url, download: filename });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  window.PYNEK = {
    el: el,
    icon: icon,
    clear: clear,
    formatBytes: formatBytes,
    prefersReducedMotion: prefersReducedMotion,
    fetchWithTimeout: fetchWithTimeout,
    postJSON: postJSON,
    showStatus: showStatus,
    mailtoParagraph: mailtoParagraph,
    store: store,
    downloadText: downloadText,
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

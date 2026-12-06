/**
 * PYNEK Pro — Catalogue
 * ---------------------------------------------------------------------------
 * Reads product configuration from window.PYNEK_PRODUCTS (assets/js/products.js)
 * and:
 *  1. Hydrates status badges and prices anywhere on the site:
 *       <span data-product-status="linksafe"></span>
 *       <span data-product-price="linksafe"></span>
 *     so editing products.js updates every page at once.
 *  2. Powers the catalogue page ([data-catalogue]): search, filters,
 *     comparison (up to 3) and a wishlist saved on this device only.
 *  3. Exposes PYNEK.commerce — an integration point that stays DISABLED until
 *     PYNEK_CONFIG.commerce.enabled is true AND a product is purchasable.
 */
(function () {
  "use strict";

  var DATA = window.PYNEK_PRODUCTS;
  if (!DATA || !window.PYNEK) return;
  var P = window.PYNEK;
  var el = P.el;
  var icon = P.icon;
  var byId = {};
  DATA.products.forEach(function (p) { byId[p.id] = p; });

  /* ---------------- Formatting ---------------- */
  function statusLabel(status) {
    return (DATA.statuses[status] && DATA.statuses[status].label) || status;
  }

  function priceText(p) {
    var price = p.price || {};
    if (price.model === "free") return "Free";
    if (typeof price.amount === "number" && price.amount >= 0) {
      var formatted;
      try {
        formatted = new Intl.NumberFormat("en-IN", { style: "currency", currency: price.currency || "INR", maximumFractionDigits: 2 }).format(price.amount);
      } catch (e) { formatted = price.amount + " " + (price.currency || ""); }
      return formatted + (price.period ? " / " + price.period : "");
    }
    if (p.status === "in-development" || p.status === "coming-soon") return "Not yet available";
    return "Pricing to be announced";
  }

  function statusBadge(status) {
    return el("span", { className: "status status--" + status, text: statusLabel(status) });
  }

  /* ---------------- Commerce integration point ---------------- */
  var commerceCfg = P.config().commerce || {};
  P.commerce = {
    enabled: !!(commerceCfg.enabled && commerceCfg.cartEndpoint),
    canPurchase: function (p) {
      return this.enabled && !!p && p.purchasable === true && p.status === "available" && typeof (p.price || {}).amount === "number";
    },
    /** Adds a product to the server-side cart. Only callable when commerce is live. */
    addToCart: function (productId, quantity) {
      var p = byId[productId];
      if (!this.canPurchase(p)) return Promise.reject(new Error("Purchasing is not available for this product."));
      return P.postJSON(commerceCfg.cartEndpoint, { productId: productId, sku: p.sku || null, quantity: Math.max(1, quantity || 1) });
    }
  };

  /* ---------------- Wishlist (local only) ---------------- */
  var wishlist = P.store.get("wishlist", []);
  if (!Array.isArray(wishlist)) wishlist = [];
  wishlist = wishlist.filter(function (id) { return byId[id]; });
  function isSaved(id) { return wishlist.indexOf(id) !== -1; }
  function toggleSaved(id) {
    if (isSaved(id)) wishlist = wishlist.filter(function (x) { return x !== id; });
    else wishlist.push(id);
    if (wishlist.length) P.store.set("wishlist", wishlist);
    else P.store.remove("wishlist");
    updateWishlistCount();
  }
  function updateWishlistCount() {
    Array.prototype.forEach.call(document.querySelectorAll("[data-wishlist-count]"), function (n) { n.textContent = String(wishlist.length); });
  }

  /* ---------------- 1. Hydration ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-product-status]"), function (node) {
    var p = byId[node.getAttribute("data-product-status")];
    if (!p) return;
    node.className = "status status--" + p.status;
    node.textContent = statusLabel(p.status);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-product-price]"), function (node) {
    var p = byId[node.getAttribute("data-product-price")];
    if (p) node.textContent = priceText(p);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-product-buy]"), function (node) {
    var p = byId[node.getAttribute("data-product-buy")];
    if (!p || !P.commerce.canPurchase(p)) return; // stays as the static "request information" action
    var status = el("div", { className: "mt-6", "aria-live": "polite" });
    var btn = el("button", { type: "button", className: "btn btn--primary" }, [icon("cart"), "Add to cart"]);
    btn.addEventListener("click", function () {
      btn.disabled = true;
      P.commerce.addToCart(p.id, 1).then(function (r) {
        if (r.ok) P.showStatus(status, "ok", "Added to your cart.", "", commerceCfg.checkoutUrl ? el("p", null, [el("a", { href: commerceCfg.checkoutUrl, text: "Go to checkout" })]) : null);
        else P.showStatus(status, "error", "Couldn't add to cart.", "Please try again.");
      }).catch(function () { P.showStatus(status, "error", "Couldn't add to cart.", "Please try again."); })
        .finally(function () { btn.disabled = false; });
    });
    node.appendChild(btn);
    node.appendChild(status);
  });
  Array.prototype.forEach.call(document.querySelectorAll("[data-wishlist-toggle]"), function (btn) {
    var id = btn.getAttribute("data-wishlist-toggle");
    if (!byId[id]) return;
    btn.hidden = false;
    btn.setAttribute("aria-pressed", String(isSaved(id)));
    btn.addEventListener("click", function () {
      toggleSaved(id);
      btn.setAttribute("aria-pressed", String(isSaved(id)));
    });
  });
  updateWishlistCount();

  /* ---------------- 2. Catalogue page ---------------- */
  var root = document.querySelector("[data-catalogue]");
  if (!root) return;

  var base = root.getAttribute("data-base") || "";
  var grid = root.querySelector("[data-catalogue-grid]");
  var search = root.querySelector("[data-catalogue-search]");
  var filtersBox = root.querySelector("[data-catalogue-filters]");
  var countBox = root.querySelector("[data-catalogue-count]");
  var emptyBox = root.querySelector("[data-catalogue-empty]");
  var savedToggle = root.querySelector("[data-catalogue-saved]");
  var compareSection = document.querySelector("[data-compare-results]");
  var toggleFilters = root.querySelector("[data-toggle-filters]");
  var params = new URLSearchParams(window.location.search);

  var state = { q: (params.get("q") || "").slice(0, 100), division: [], category: [], status: [], savedOnly: false, compare: [] };
  ["division", "category", "status"].forEach(function (k) {
    var v = params.get(k);
    if (v) state[k] = v.split(",").filter(Boolean);
  });

  var FACETS = [
    { key: "division", label: "Division", options: DATA.divisions },
    { key: "category", label: "Category", options: DATA.categories },
    { key: "status", label: "Availability", options: Object.keys(DATA.statuses).filter(function (s) { return DATA.products.some(function (p) { return p.status === s; }); }).map(function (s) { return { id: s, label: DATA.statuses[s].label }; }) }
  ];

  function buildFilters() {
    P.clear(filtersBox);
    FACETS.forEach(function (facet) {
      var fs = el("fieldset", { className: "filter-group" }, [el("legend", { text: facet.label })]);
      facet.options.forEach(function (opt) {
        var count = DATA.products.filter(function (p) { return p[facet.key] === opt.id; }).length;
        if (!count) return;
        var id = "f-" + facet.key + "-" + opt.id;
        var input = el("input", { type: "checkbox", id: id, value: opt.id });
        input.checked = state[facet.key].indexOf(opt.id) !== -1;
        input.addEventListener("change", function () {
          if (input.checked) state[facet.key].push(opt.id);
          else state[facet.key] = state[facet.key].filter(function (x) { return x !== opt.id; });
          render();
        });
        fs.appendChild(el("label", { className: "filter-option", for: id }, [input, el("span", { text: opt.label }), el("span", { className: "count", text: String(count) })]));
      });
      filtersBox.appendChild(fs);
    });
    var reset = el("button", { type: "button", className: "btn btn--secondary btn--sm" }, ["Clear filters"]);
    reset.addEventListener("click", function () {
      state.division = []; state.category = []; state.status = []; state.q = ""; state.savedOnly = false;
      if (search) search.value = "";
      if (savedToggle) savedToggle.setAttribute("aria-pressed", "false");
      buildFilters();
      render();
    });
    filtersBox.appendChild(reset);
  }

  function matches(p) {
    var hay = [p.name, p.tagline, p.summary, p.categoryLabel, p.divisionLabel].concat(p.features || []).concat(p.tags || []).join(" ").toLowerCase();
    var terms = state.q.toLowerCase().split(/\s+/).filter(Boolean);
    return terms.every(function (t) { return hay.indexOf(t) !== -1; }) &&
      (!state.division.length || state.division.indexOf(p.division) !== -1) &&
      (!state.category.length || state.category.indexOf(p.category) !== -1) &&
      (!state.status.length || state.status.indexOf(p.status) !== -1) &&
      (!state.savedOnly || isSaved(p.id));
  }

  function card(p) {
    var heart = el("button", { type: "button", className: "icon-btn", "aria-pressed": String(isSaved(p.id)), "aria-label": "Save " + p.name + " to your wishlist on this device" }, [icon("heart")]);
    heart.addEventListener("click", function () {
      toggleSaved(p.id);
      heart.setAttribute("aria-pressed", String(isSaved(p.id)));
      if (state.savedOnly) render();
    });
    var cmpId = "cmp-" + p.id;
    var cmp = el("input", { type: "checkbox", id: cmpId });
    cmp.checked = state.compare.indexOf(p.id) !== -1;
    cmp.addEventListener("change", function () {
      if (cmp.checked) {
        if (state.compare.length >= 3) { cmp.checked = false; announce("You can compare up to 3 products."); return; }
        state.compare.push(p.id);
      } else {
        state.compare = state.compare.filter(function (x) { return x !== p.id; });
      }
      renderCompareBar();
    });
    var actions = [el("a", { className: "btn btn--primary btn--sm", href: base + p.url }, ["Explore", el("span", { className: "visually-hidden", text: " " + p.name })])];
    return el("article", { className: "card card--hover pcard" }, [
      el("div", { className: "pcard__media" }, [
        el("img", { src: base + p.image, alt: "", width: "480", height: "270", loading: "lazy", decoding: "async" }),
        el("span", { className: "pcard__status" }, [statusBadge(p.status)]),
        el("div", { className: "pcard__tools" }, [heart])
      ]),
      el("div", { className: "pcard__body" }, [
        el("span", { className: "pcard__category", text: p.categoryLabel }),
        el("h3", null, [el("a", { href: base + p.url, text: p.name })]),
        el("p", { text: p.tagline }),
        el("p", { className: "pcard__price", text: priceText(p) }),
        el("div", { className: "pcard__actions" }, actions.concat([
          el("label", { className: "compare-toggle", for: cmpId }, [cmp, "Compare"])
        ]))
      ])
    ]);
  }

  var live = el("p", { className: "visually-hidden", "aria-live": "polite" });
  root.appendChild(live);
  function announce(t) { live.textContent = ""; setTimeout(function () { live.textContent = t; }, 50); }

  function syncUrl() {
    if (!history.replaceState) return;
    var q = new URLSearchParams();
    if (state.q) q.set("q", state.q);
    ["division", "category", "status"].forEach(function (k) { if (state[k].length) q.set(k, state[k].join(",")); });
    var s = q.toString();
    history.replaceState(null, "", window.location.pathname + (s ? "?" + s : ""));
  }

  function render() {
    P.clear(grid);
    var list = DATA.products.filter(matches);
    list.forEach(function (p) { grid.appendChild(card(p)); });
    var text = list.length === 1 ? "1 product" : list.length + " products";
    countBox.textContent = "Showing " + text;
    emptyBox.hidden = list.length !== 0;
    syncUrl();
  }

  /* ---- Compare ---- */
  var bar = el("div", { className: "compare-bar", hidden: true, role: "region", "aria-label": "Product comparison" });
  document.body.appendChild(bar);

  function renderCompareBar() {
    P.clear(bar);
    if (!state.compare.length) { bar.hidden = true; return; }
    bar.hidden = false;
    var go = el("button", { type: "button", className: "btn btn--primary btn--sm" }, ["Compare (" + state.compare.length + ")"]);
    go.disabled = state.compare.length < 2;
    go.addEventListener("click", renderCompare);
    var clearBtn = el("button", { type: "button", className: "btn btn--text btn--sm" }, ["Clear"]);
    clearBtn.addEventListener("click", function () {
      state.compare = [];
      renderCompareBar();
      render();
      if (compareSection) { P.clear(compareSection); compareSection.hidden = true; }
    });
    bar.appendChild(el("span", { text: state.compare.length < 2 ? "Select at least 2 products to compare" : state.compare.map(function (id) { return byId[id].name; }).join(" · ") }));
    bar.appendChild(go);
    bar.appendChild(clearBtn);
  }

  function renderCompare() {
    if (!compareSection) return;
    var items = state.compare.map(function (id) { return byId[id]; });
    P.clear(compareSection);
    compareSection.hidden = false;
    var rows = [
      ["Category", function (p) { return p.categoryLabel; }],
      ["Division", function (p) { return p.divisionLabel; }],
      ["Availability", function (p) { return statusLabel(p.status); }],
      ["Pricing", priceText],
      ["Works on", function (p) { return (p.platforms || []).join(", ") || "To be confirmed"; }],
      ["Where data is processed", function (p) { return p.processing || "To be confirmed"; }],
      ["Key capabilities", function (p) { return (p.features || []).slice(0, 4).join(" · "); }]
    ];
    var thead = el("thead", null, [el("tr", null, [el("th", { scope: "col", text: "" })].concat(items.map(function (p) { return el("th", { scope: "col" }, [el("a", { href: base + p.url, text: p.name })]); })))]);
    var tbody = el("tbody");
    rows.forEach(function (r) {
      tbody.appendChild(el("tr", null, [el("th", { scope: "row", text: r[0] })].concat(items.map(function (p) { return el("td", { text: r[1](p) }); }))));
    });
    var heading = el("h2", { tabindex: "-1", text: "Comparing " + items.length + " products" });
    compareSection.appendChild(el("div", { className: "container" }, [
      heading,
      el("p", { className: "hint", text: "Based on current product information. Details for products in development may change." }),
      el("div", { className: "table-wrap mt-6" }, [el("table", { className: "data-table compare-table" }, [thead, tbody])])
    ]));
    heading.focus();
    compareSection.scrollIntoView({ behavior: P.prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }

  if (search) {
    search.value = state.q;
    var t;
    search.addEventListener("input", function () { clearTimeout(t); t = setTimeout(function () { state.q = search.value.trim().slice(0, 100); render(); }, 120); });
    var f = search.closest("form");
    if (f) f.addEventListener("submit", function (e) { e.preventDefault(); state.q = search.value.trim(); render(); });
  }
  if (savedToggle) {
    savedToggle.addEventListener("click", function () {
      state.savedOnly = !state.savedOnly;
      savedToggle.setAttribute("aria-pressed", String(state.savedOnly));
      render();
    });
  }
  if (toggleFilters) {
    toggleFilters.addEventListener("click", function () {
      var open = filtersBox.classList.toggle("is-open");
      toggleFilters.setAttribute("aria-expanded", String(open));
    });
  }

  buildFilters();
  render();
})();

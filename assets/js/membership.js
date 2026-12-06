/**
 * PYNEK Pro — Membership configuration
 * ---------------------------------------------------------------------------
 * EDIT THIS to set membership pricing and status. Prices are intentionally
 * null: nothing is priced until PYNEK decides it. The membership page reads
 * these values at runtime, so no HTML changes are needed.
 *
 * status: "available" | "early-access" | "coming-soon" | "in-development" | "proposed"
 * price:  { amount: number|null, currency: "INR", period: "month"|"year"|null }
 */
(function () {
  "use strict";

  window.PYNEK_MEMBERSHIP = {
    plans: {
      free: { name: "Free", status: "available", price: { amount: 0, currency: "INR", period: null }, signupOpen: false },
      plus: { name: "PYNEK Pro Plus", status: "proposed", price: { amount: null, currency: "INR", period: null }, signupOpen: false },
      family: { name: "PYNEK Pro Family", status: "proposed", price: { amount: null, currency: "INR", period: null }, signupOpen: false, maxMembers: null }
    }
  };

  var STATUS_LABEL = { available: "Available now", "early-access": "Early Access", "coming-soon": "Coming Soon", "in-development": "In Development", proposed: "Proposed" };
  var STATUS_CLASS = { available: "available", "early-access": "early-access", "coming-soon": "coming-soon", "in-development": "in-development", proposed: "concept" };

  function formatPrice(price) {
    if (!price || price.amount === null || price.amount === undefined) return null;
    if (price.amount === 0) return "Free";
    try {
      return new Intl.NumberFormat("en-IN", { style: "currency", currency: price.currency || "INR", maximumFractionDigits: 2 }).format(price.amount) + (price.period ? " / " + price.period : "");
    } catch (e) {
      return price.amount + " " + (price.currency || "");
    }
  }

  var plans = window.PYNEK_MEMBERSHIP.plans;
  Array.prototype.forEach.call(document.querySelectorAll("[data-plan]"), function (node) {
    var plan = plans[node.getAttribute("data-plan")];
    if (!plan) return;
    var priceEl = node.querySelector("[data-plan-price]");
    var noteEl = node.querySelector("[data-plan-price-note]");
    var statusEl = node.querySelector("[data-plan-status]");
    var formatted = formatPrice(plan.price);
    if (priceEl) priceEl.textContent = formatted || "Pricing to be announced";
    if (noteEl) noteEl.textContent = formatted ? (plan.price.amount === 0 ? "No payment needed" : "Inclusive pricing details shown at sign-up") : "We'll publish pricing before sign-up opens";
    if (statusEl) {
      statusEl.className = "status status--" + (STATUS_CLASS[plan.status] || "concept");
      statusEl.textContent = STATUS_LABEL[plan.status] || plan.status;
    }
  });
})();

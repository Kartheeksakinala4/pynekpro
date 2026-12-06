/**
 * PYNEK Pro — PYNEK Digital Safety Brief (newsletter)
 * ---------------------------------------------------------------------------
 * Handles every newsletter form on the site plus the confirm / unsubscribe /
 * preferences flows on newsletter.html. All network calls go to endpoints in
 * PYNEK_CONFIG.newsletter. Nothing is ever reported as "subscribed" unless the
 * backend says so.
 *
 * Double opt-in flow (implemented by your backend):
 *   1. subscribeEndpoint stores a PENDING subscriber + consent record and
 *      emails a link: newsletter.html?action=confirm&token=…
 *   2. This page posts the token to confirmEndpoint, which activates it.
 *   3. Every email carries: newsletter.html?action=unsubscribe&token=…
 */
(function () {
  "use strict";

  /** Published issues. Add entries as issues go out (newest first):
   *  { title: "…", date: "2027-01-15", summary: "…", url: "newsletter/issue-001.html", premium: false } */
  var ARCHIVE = [];

  if (!window.PYNEK) return;
  var P = window.PYNEK;
  var el = P.el;
  var cfg = P.config().newsletter || {};
  var EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

  function setError(input, msg) {
    var err = document.getElementById(input.id + "-error");
    if (err) err.textContent = msg;
    if (msg) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  function validEmail(v) { return v.length <= 254 && EMAIL_RE.test(v); }

  function busy(btn, on, label) {
    if (!btn) return;
    btn.disabled = on;
    P.clear(btn);
    if (on) {
      btn.appendChild(el("span", { className: "spinner", "aria-hidden": "true" }));
      btn.appendChild(document.createTextNode(" Please wait…"));
    } else {
      btn.appendChild(document.createTextNode(label));
    }
  }

  function networkError(box, err) {
    var timedOut = err && err.name === "AbortError";
    P.showStatus(box, "error", "Something went wrong.", timedOut ? "The request took too long. Please try again." : "We couldn't reach our server. Please check your connection and try again.");
  }

  /* ---------------- Subscribe forms ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-newsletter-form]"), function (form) {
    var email = form.querySelector('input[type="email"]');
    var consent = form.querySelector('input[name="consent"]');
    var box = form.querySelector("[data-form-status]");
    var btn = form.querySelector('[type="submit"]');
    var label = btn ? btn.textContent.trim() : "Subscribe";
    var premium = form.querySelector('[name="tier"][value="premium"]');
    if (premium && !cfg.premiumEnabled) {
      premium.disabled = true;
      var wrap = premium.closest(".filter-option");
      if (wrap) wrap.setAttribute("title", "Premium newsletter isn't available yet");
    }

    email.addEventListener("input", function () { if (email.getAttribute("aria-invalid")) setError(email, ""); });
    if (consent) consent.addEventListener("change", function () { if (consent.checked) setError(consent, ""); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      P.showStatus(box, null);
      var value = email.value.trim();
      var ok = true;
      if (!value) { setError(email, "Please enter your email address."); ok = false; }
      else if (!validEmail(value)) { setError(email, "Please enter a valid email address, for example name@example.com."); ok = false; }
      else setError(email, "");
      if (consent && !consent.checked) { setError(consent, "Please confirm you'd like to receive the newsletter."); ok = false; }
      if (!ok) { (email.getAttribute("aria-invalid") ? email : consent).focus(); return; }

      if (form.elements.website && form.elements.website.value) return;

      var endpoint = (cfg.subscribeEndpoint || "").trim();
      if (!endpoint) {
        P.showStatus(box, "warn", "Subscriptions aren't open yet.", "Our newsletter system isn't connected, so you have not been subscribed and your email address wasn't sent anywhere. Please check back soon.");
        return;
      }

      var categories = Array.prototype.filter.call(form.querySelectorAll('input[name="categories"]'), function (c) { return c.checked; }).map(function (c) { return c.value; });
      var tierInput = form.querySelector('[name="tier"]:checked');
      var consentText = form.querySelector("[data-consent-text]");
      var payload = {
        email: value,
        categories: categories,
        tier: tierInput && !tierInput.disabled ? tierInput.value : "free",
        source: form.getAttribute("data-source") || window.location.pathname,
        consent: {
          given: true,
          text: consentText ? consentText.textContent.replace(/\s+/g, " ").trim() : "",
          version: cfg.consentVersion || "",
          page: window.location.pathname,
          timestamp: new Date().toISOString()
        }
      };

      busy(btn, true, label);
      P.postJSON(endpoint, payload).then(function (r) {
        if (!r.ok) {
          var msg = r.status === 429 ? "Too many attempts. Please wait a few minutes and try again." : (typeof r.data.error === "string" ? r.data.error.slice(0, 200) : "We couldn't process your request. Please try again.");
          P.showStatus(box, "error", "Not subscribed.", msg);
          return;
        }
        var status = r.data.status;
        if (status === "subscribed") {
          P.showStatus(box, "ok", "You're subscribed.", "Welcome to the PYNEK Digital Safety Brief. Every email includes a link to unsubscribe.");
        } else if (status === "already_subscribed") {
          P.showStatus(box, "ok", "You're already on the list.", "This address is already subscribed. No changes were made.");
        } else {
          // pending_confirmation, or any other 2xx: the backend has received it but the subscription is not active yet.
          P.showStatus(box, "ok", "Please check your inbox.", "We've sent a confirmation email to " + value + ". Your subscription starts only after you click the link in that email.");
        }
        form.reset();
      }).catch(function (err) { networkError(box, err); }).finally(function () { busy(btn, false, label); });
    });
  });

  /* ---------------- Manage: unsubscribe / preferences by email ---------------- */
  Array.prototype.forEach.call(document.querySelectorAll("[data-newsletter-manage]"), function (form) {
    var email = form.querySelector('input[type="email"]');
    var box = form.querySelector("[data-form-status]");
    var btn = form.querySelector('[type="submit"]');
    var label = btn ? btn.textContent.trim() : "Continue";
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      P.showStatus(box, null);
      var value = email.value.trim();
      if (!validEmail(value)) { setError(email, "Please enter the email address you subscribed with."); email.focus(); return; }
      setError(email, "");
      var action = (form.querySelector('[name="action"]:checked') || {}).value || "unsubscribe";
      var endpoint = ((action === "preferences" ? cfg.preferencesEndpoint : cfg.unsubscribeEndpoint) || "").trim();
      if (!endpoint) {
        P.showStatus(box, "warn", "This isn't connected yet.", "Our newsletter system isn't connected, so no request was sent. If you received an email from us, use the unsubscribe link inside it, or contact us.",
          P.mailtoParagraph("Email", P.config().privacyEmail));
        return;
      }
      busy(btn, true, label);
      P.postJSON(endpoint, { email: value, action: action, requestedAt: new Date().toISOString() }).then(function (r) {
        if (r.ok) {
          // Deliberately identical whether or not the address exists, to avoid revealing who is subscribed.
          P.showStatus(box, "ok", "Request received.", action === "preferences"
            ? "If this address is subscribed, we'll email it a secure link to update your preferences."
            : "If this address is subscribed, it will be removed. We may email a confirmation of the change.");
          form.reset();
        } else {
          P.showStatus(box, "error", "We couldn't process that.", "Please try again later, or use the link in any newsletter email.");
        }
      }).catch(function (err) { networkError(box, err); }).finally(function () { busy(btn, false, label); });
    });
  });

  /* ---------------- Token actions from email links ---------------- */
  var actionBox = document.querySelector("[data-newsletter-action]");
  if (actionBox) {
    var params = new URLSearchParams(window.location.search);
    var action = params.get("action");
    var token = (params.get("token") || "").trim();
    if (action === "confirm" || action === "unsubscribe") {
      actionBox.hidden = false;
      var endpoint = ((action === "confirm" ? cfg.confirmEndpoint : cfg.unsubscribeEndpoint) || "").trim();
      if (!token || !/^[A-Za-z0-9._~-]{8,512}$/.test(token)) {
        P.showStatus(actionBox, "error", "This link isn't valid.", "It may be incomplete. Please copy the full link from the email, or contact us.");
      } else if (!endpoint) {
        P.showStatus(actionBox, "warn", "Not connected.", "Our newsletter system isn't connected, so this link can't be processed right now.");
      } else if (action === "confirm") {
        P.showStatus(actionBox, "info", "Confirming your subscription…", "");
        P.postJSON(endpoint, { token: token }).then(function (r) {
          if (r.ok) P.showStatus(actionBox, "ok", "Subscription confirmed.", "Thank you — you'll now receive the PYNEK Digital Safety Brief. You can unsubscribe at any time from any email.");
          else P.showStatus(actionBox, "error", "We couldn't confirm this subscription.", r.status === 410 ? "This confirmation link has expired. Please subscribe again to receive a new one." : "The link may have expired or already been used.");
        }).catch(function (err) { networkError(actionBox, err); });
      } else {
        // Unsubscribe requires a click, so link scanners in email clients can't unsubscribe people by accident.
        P.clear(actionBox);
        var b = el("button", { type: "button", className: "btn btn--primary" }, ["Confirm unsubscribe"]);
        var out = el("div", { className: "mt-6" });
        actionBox.appendChild(el("div", { className: "callout callout--neutral" }, [P.icon("info"), el("div", null, [
          el("p", null, [el("strong", { text: "Unsubscribe from the PYNEK Digital Safety Brief? " }), "You'll stop receiving newsletter emails."]),
          el("div", { className: "btn-row mt-6" }, [b]), out
        ])]));
        b.addEventListener("click", function () {
          busy(b, true, "Confirm unsubscribe");
          P.postJSON(endpoint, { token: token }).then(function (r) {
            if (r.ok) { b.hidden = true; P.showStatus(out, "ok", "You've been unsubscribed.", "You won't receive further newsletter emails. You can subscribe again at any time."); }
            else P.showStatus(out, "error", "We couldn't unsubscribe you with this link.", "Please use the form below or contact us.");
          }).catch(function (err) { networkError(out, err); }).finally(function () { if (!b.hidden) busy(b, false, "Confirm unsubscribe"); });
        });
      }
    }
  }

  /* ---------------- Archive ---------------- */
  var archive = document.querySelector("[data-newsletter-archive]");
  if (archive && ARCHIVE.length) {
    P.clear(archive);
    var list = el("ul", { className: "finding-list" });
    ARCHIVE.forEach(function (issue) {
      list.appendChild(el("li", null, [el("div", { className: "finding" }, [P.icon("mail", "finding__icon"), el("div", null, [
        el("p", { className: "finding__title" }, [el("a", { href: issue.url, text: issue.title }), issue.premium ? el("span", { className: "badge badge--navy", text: "Premium" }) : null]),
        el("p", { className: "finding__text", text: (issue.date ? new Date(issue.date).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }) + " · " : "") + (issue.summary || "") })
      ])])]));
    });
    archive.appendChild(list);
  }
})();

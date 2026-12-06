/**
 * PYNEK Pro — Generic forms (contact, support, product interest, membership interest)
 * ---------------------------------------------------------------------------
 * Usage: <form data-pynek-form data-endpoint-key="contactEndpoint" data-form-name="contact">
 * Validation is driven by native attributes (required, minlength, maxlength,
 * type="email") plus data-label for readable messages. On submit the form's
 * fields are sent as JSON to PYNEK_CONFIG[endpointKey].
 *
 * Success is shown ONLY when the server responds with 2xx. If the endpoint is
 * not configured, visitors are told plainly that nothing was sent.
 */
(function () {
  "use strict";

  var forms = document.querySelectorAll("[data-pynek-form]");
  if (!forms.length || !window.PYNEK) return;

  var P = window.PYNEK;
  var EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

  // Pre-select options from the URL, e.g. support.html?product=linksafe
  var params = new URLSearchParams(window.location.search);

  Array.prototype.forEach.call(forms, function (form) {
    var endpointKey = form.getAttribute("data-endpoint-key");
    var formName = form.getAttribute("data-form-name") || "form";
    var statusBox = form.querySelector("[data-form-status]");
    var submitBtn = form.querySelector('[type="submit"]');
    var submitLabel = submitBtn ? submitBtn.textContent.trim() : "Send";
    var successTitle = form.getAttribute("data-success-title") || "Thank you — we've received your message.";
    var successText = form.getAttribute("data-success-text") || "We'll reply as soon as we can.";
    var fallbackEmail = P.config()[form.getAttribute("data-fallback-email") || "contactEmail"];

    var fields = Array.prototype.filter.call(form.elements, function (f) {
      return f.name && f.name !== "website" && f.type !== "submit" && f.type !== "button";
    });

    fields.forEach(function (field) {
      var preset = params.get(field.name);
      if (preset && field.tagName === "SELECT") {
        var exists = Array.prototype.some.call(field.options, function (o) { return o.value === preset; });
        if (exists) field.value = preset;
      }
    });

    function labelFor(field) {
      return field.getAttribute("data-label") || (field.labels && field.labels[0] ? field.labels[0].textContent.trim() : "This field");
    }

    function validateField(field) {
      var v = field.type === "checkbox" ? field.checked : String(field.value || "").trim();
      var label = labelFor(field);
      var msg = "";
      if (field.type === "checkbox") {
        if (field.required && !v) msg = field.getAttribute("data-message") || "Please tick this box to continue.";
      } else if (field.required && !v) {
        msg = field.tagName === "SELECT" ? "Please choose " + label.toLowerCase() + "." : "Please enter " + label.toLowerCase() + ".";
      } else if (v) {
        var min = parseInt(field.getAttribute("minlength") || "0", 10);
        var max = parseInt(field.getAttribute("maxlength") || "0", 10);
        if (field.type === "email" && (v.length > 254 || !EMAIL_RE.test(v))) msg = "Please enter a valid email address, for example name@example.com.";
        else if (min && v.length < min) msg = label + " should be at least " + min + " characters.";
        else if (max && v.length > max) msg = label + " should be under " + max + " characters.";
        else if (field.hasAttribute("data-no-markup") && /[<>{}]/.test(v)) msg = "Please remove special characters such as < > { }.";
      }
      var error = document.getElementById(field.id + "-error");
      if (error) error.textContent = msg;
      if (msg) field.setAttribute("aria-invalid", "true");
      else field.removeAttribute("aria-invalid");
      return msg;
    }

    fields.forEach(function (field) {
      field.addEventListener("blur", function () {
        if (field.type !== "checkbox" && !String(field.value).trim() && !field.hasAttribute("aria-invalid")) return;
        validateField(field);
      });
      field.addEventListener(field.type === "checkbox" || field.tagName === "SELECT" ? "change" : "input", function () {
        if (field.getAttribute("aria-invalid") === "true") validateField(field);
      });
    });

    var counter = form.querySelector("[data-char-count]");
    var counted = counter ? form.elements[counter.getAttribute("data-char-count")] : null;
    function updateCount() { if (counter && counted) counter.textContent = counted.value.length + " / " + (counted.getAttribute("maxlength") || "∞"); }
    if (counted) { counted.addEventListener("input", updateCount); updateCount(); }

    function setBusy(busy) {
      if (!submitBtn) return;
      submitBtn.disabled = busy;
      P.clear(submitBtn);
      if (busy) {
        submitBtn.appendChild(P.el("span", { className: "spinner", "aria-hidden": "true" }));
        submitBtn.appendChild(document.createTextNode(" Sending…"));
      } else {
        submitBtn.appendChild(document.createTextNode(submitLabel));
      }
    }

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      P.showStatus(statusBox, null);

      var errors = fields.map(validateField).filter(Boolean);
      if (errors.length) {
        var first = fields.filter(function (f) { return f.getAttribute("aria-invalid") === "true"; })[0];
        P.showStatus(statusBox, "error", "Please check the form.", errors.length === 1 ? "One field needs your attention." : errors.length + " fields need your attention.", null, false);
        if (first) first.focus();
        return;
      }

      var honeypot = form.elements.website;
      if (honeypot && honeypot.value) {
        P.showStatus(statusBox, "error", "We couldn't send this.", "Please try again later.");
        return;
      }

      var endpoint = (P.config()[endpointKey] || "").trim();
      if (!endpoint) {
        P.showStatus(statusBox, "warn", "This form isn't connected yet.", "Nothing was sent, and what you typed hasn't left this page.",
          P.mailtoParagraph("You can email us directly at", fallbackEmail));
        return;
      }

      var payload = { form: formName, page: window.location.pathname, submittedAt: new Date().toISOString() };
      fields.forEach(function (f) {
        payload[f.name] = f.type === "checkbox" ? f.checked : String(f.value || "").trim();
      });
      var consentText = form.querySelector("[data-consent-text]");
      if (consentText) payload.consentText = consentText.textContent.replace(/\s+/g, " ").trim();

      setBusy(true);
      P.postJSON(endpoint, payload).then(function (r) {
        if (r.ok) {
          form.reset();
          updateCount();
          P.showStatus(statusBox, "ok", successTitle, successText);
          return;
        }
        var serverMsg = typeof r.data.error === "string" ? r.data.error.slice(0, 200) : "";
        var text = r.status === 429 ? "You've sent several requests in a short time. Please wait a few minutes and try again." : serverMsg || "Something went wrong on our side. Please try again in a moment.";
        P.showStatus(statusBox, "error", "Not sent.", text, P.mailtoParagraph("You can also email us at", fallbackEmail));
      }).catch(function (err) {
        var timedOut = err && err.name === "AbortError";
        P.showStatus(statusBox, "error", "Not sent.", timedOut ? "The request took too long. Please check your connection and try again." : "We couldn't reach our server. Please check your connection and try again.",
          P.mailtoParagraph("You can also email us at", fallbackEmail));
      }).finally(function () { setBusy(false); });
    });
  });
})();

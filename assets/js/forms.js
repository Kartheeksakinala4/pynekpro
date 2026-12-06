/**
 * PYNEK Pro — Contact form
 * Client-side validation with accessible inline errors. Submits JSON to
 * PYNEK_CONFIG.contactEndpoint. Success is shown ONLY when the server
 * confirms it; when no endpoint is configured the visitor is told plainly
 * and offered an email alternative. No submission is ever simulated.
 */
(function () {
  "use strict";

  var form = document.querySelector("[data-contact-form]");
  if (!form || !window.PYNEK) return;

  var P = window.PYNEK;
  var el = P.el;
  var icon = P.icon;
  var statusBox = document.getElementById("contact-status");
  var submitBtn = form.querySelector('[type="submit"]');
  var submitLabel = submitBtn ? submitBtn.textContent.trim() : "Send message";

  var EMAIL_RE = /^[^\s@<>()[\]\\,;:"]+@[^\s@<>()[\]\\,;:"]+\.[a-z]{2,}$/i;

  var RULES = {
    name: function (v) {
      if (!v) return "Please enter your full name.";
      if (v.length < 2) return "Your name should be at least 2 characters.";
      if (v.length > 100) return "Please keep your name under 100 characters.";
      if (/[<>{}]/.test(v)) return "Please remove special characters such as < > { } from your name.";
      return "";
    },
    email: function (v) {
      if (!v) return "Please enter your email address so we can reply.";
      if (v.length > 254 || !EMAIL_RE.test(v)) return "Please enter a valid email address, for example name@example.com.";
      return "";
    },
    subject: function (v) {
      if (!v) return "Please add a subject.";
      if (v.length < 3) return "Your subject should be at least 3 characters.";
      if (v.length > 150) return "Please keep the subject under 150 characters.";
      return "";
    },
    message: function (v) {
      if (!v) return "Please write a message.";
      if (v.length < 20) return "Please give us a little more detail (at least 20 characters).";
      if (v.length > 5000) return "Please keep your message under 5,000 characters.";
      return "";
    },
    consent: function (v, field) {
      return field.checked ? "" : "Please confirm you've read how we'll use your information.";
    }
  };

  function fieldValue(name) {
    var field = form.elements[name];
    if (!field) return "";
    return field.type === "checkbox" ? field.checked : String(field.value || "").trim();
  }

  function setError(name, message) {
    var field = form.elements[name];
    var error = document.getElementById(name + "-error");
    if (!field || !error) return;
    error.textContent = message;
    if (message) field.setAttribute("aria-invalid", "true");
    else field.removeAttribute("aria-invalid");
  }

  function validateField(name) {
    var field = form.elements[name];
    var message = RULES[name](fieldValue(name), field);
    setError(name, message);
    return message;
  }

  function validateAll() {
    var errors = [];
    Object.keys(RULES).forEach(function (name) {
      var message = validateField(name);
      if (message) errors.push({ name: name, message: message });
    });
    return errors;
  }

  function showStatus(kind, title, text, extra) {
    P.clear(statusBox);
    if (!kind) return;
    var cls = { ok: "callout--ok", error: "callout--risk", warn: "callout--warn" }[kind];
    var ic = { ok: "check-circle", error: "alert-triangle", warn: "alert-circle" }[kind];
    var body = [el("p", null, [el("strong", { text: title + " " }), text])];
    if (extra) body.push(extra);
    var box = el("div", { className: "callout " + cls, tabindex: "-1" }, [icon(ic), el("div", null, body)]);
    statusBox.appendChild(box);
    box.focus();
  }

  function emailLink() {
    var addr = P.config().contactEmail;
    if (!addr) return null;
    return el("p", null, ["You can email us directly at ", el("a", { href: "mailto:" + addr, text: addr }), "."]);
  }

  // Live validation once a field has been touched.
  Object.keys(RULES).forEach(function (name) {
    var field = form.elements[name];
    if (!field) return;
    field.addEventListener("blur", function () {
      if (field.type !== "checkbox" && !String(field.value).trim() && !field.hasAttribute("aria-invalid")) return;
      validateField(name);
    });
    field.addEventListener(field.type === "checkbox" ? "change" : "input", function () {
      if (field.getAttribute("aria-invalid") === "true") validateField(name);
    });
  });

  // Character counter for the message
  var counter = document.getElementById("message-count");
  if (counter && form.elements.message) {
    var update = function () { counter.textContent = form.elements.message.value.length + " / 5000"; };
    form.elements.message.addEventListener("input", update);
    update();
  }

  function setBusy(busy) {
    if (!submitBtn) return;
    submitBtn.disabled = busy;
    P.clear(submitBtn);
    if (busy) {
      submitBtn.appendChild(el("span", { className: "spinner", "aria-hidden": "true" }));
      submitBtn.appendChild(document.createTextNode(" Sending…"));
    } else {
      submitBtn.appendChild(document.createTextNode(submitLabel));
    }
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    showStatus(null);

    var errors = validateAll();
    if (errors.length) {
      var first = form.elements[errors[0].name];
      showStatus("error", "Please check the form.", errors.length === 1 ? "One field needs your attention." : errors.length + " fields need your attention.");
      if (first) first.focus();
      return;
    }

    // Honeypot: real visitors never fill this hidden field.
    if (form.elements.website && form.elements.website.value) {
      showStatus("error", "We couldn't send your message.", "Please try again or email us instead.", emailLink());
      return;
    }

    var endpoint = (P.config().contactEndpoint || "").trim();
    if (!endpoint) {
      showStatus("warn", "Our contact form isn't connected yet.", "Your message has not been sent, and nothing you typed has left this page.", emailLink());
      return;
    }

    var payload = {
      name: fieldValue("name"),
      email: fieldValue("email"),
      subject: fieldValue("subject"),
      message: fieldValue("message"),
      consent: true,
      source: "website"
    };

    setBusy(true);
    P.fetchWithTimeout(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload),
      credentials: "same-origin"
    }, P.config().requestTimeoutMs).then(function (res) {
      if (res.ok) {
        form.reset();
        if (counter) counter.textContent = "0 / 5000";
        showStatus("ok", "Thank you — your message has been sent.", "We'll reply to " + payload.email + " as soon as we can.");
        return;
      }
      return res.json().catch(function () { return {}; }).then(function (data) {
        var serverMsg = data && typeof data.error === "string" ? data.error.slice(0, 200) : "";
        var text = res.status === 429
          ? "You've sent several messages in a short time. Please wait a few minutes and try again."
          : serverMsg || "Something went wrong on our side. Please try again in a moment.";
        showStatus("error", "Your message wasn't sent.", text, emailLink());
      });
    }).catch(function (err) {
      var timedOut = err && err.name === "AbortError";
      showStatus("error", "Your message wasn't sent.", timedOut
        ? "The request took too long. Please check your connection and try again."
        : "We couldn't reach our server. Please check your connection and try again.", emailLink());
    }).finally(function () {
      setBusy(false);
    });
  });
})();

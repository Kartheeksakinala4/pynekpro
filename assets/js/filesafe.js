/**
 * PYNEK Pro — FileSafe preview: File Integrity Checker
 * ---------------------------------------------------------------------------
 * Calculates a SHA-256 fingerprint of a file using the browser's built-in
 * Web Crypto API, and optionally compares it with an expected value (for
 * example a checksum published alongside a download).
 *
 * The file is read on this device only. Nothing is uploaded or stored.
 * This preview does NOT encrypt files — FileSafe encryption is in development.
 */
(function () {
  "use strict";
  var root = document.querySelector("[data-filesafe]");
  if (!root || !window.PYNEK) return;
  var P = window.PYNEK;
  var el = P.el;
  var MAX = 1024 * 1024 * 1024; // 1 GB — larger files may exhaust browser memory

  var fileInput = document.getElementById("fs-file");
  var chooseBtn = document.getElementById("fs-choose");
  var expected = document.getElementById("fs-expected");
  var expectedErr = document.getElementById("fs-expected-error");
  var out = document.getElementById("fs-result");
  var status = document.getElementById("fs-status");
  var current = null;

  function hex(buffer) {
    return Array.prototype.map.call(new Uint8Array(buffer), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
  }

  function normaliseExpected() {
    var v = expected.value.trim().toLowerCase().replace(/^sha-?256[:=\s]*/, "").replace(/\s+/g, "");
    if (!v) { expectedErr.textContent = ""; expected.removeAttribute("aria-invalid"); return ""; }
    if (!/^[0-9a-f]{64}$/.test(v)) {
      expectedErr.textContent = "A SHA-256 value is 64 characters using 0–9 and a–f.";
      expected.setAttribute("aria-invalid", "true");
      return null;
    }
    expectedErr.textContent = "";
    expected.removeAttribute("aria-invalid");
    return v;
  }

  function renderResult() {
    P.clear(out);
    if (!current) return;
    var exp = normaliseExpected();
    var rows = el("dl", { className: "kv-list" }, [
      el("dt", { text: "File" }), el("dd", { className: "plain", text: current.name }),
      el("dt", { text: "Size" }), el("dd", { className: "plain", text: P.formatBytes(current.size) }),
      el("dt", { text: "SHA-256" }), el("dd", null, [el("span", { className: "hash-output", text: current.hash })])
    ]);
    out.appendChild(el("div", { className: "panel panel--muted" }, [rows]));
    var copy = el("button", { type: "button", className: "btn btn--secondary btn--sm mt-6" }, ["Copy fingerprint"]);
    copy.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(current.hash).then(function () { copy.textContent = "Copied"; setTimeout(function () { copy.textContent = "Copy fingerprint"; }, 1500); });
      }
    });
    out.appendChild(copy);
    var cmp = el("div", { className: "mt-6", "aria-live": "polite" });
    out.appendChild(cmp);
    if (exp) {
      if (exp === current.hash) P.showStatus(cmp, "ok", "Match.", "The file's SHA-256 fingerprint matches the value you entered, so the file is identical to the one that value was published for.", null, false);
      else P.showStatus(cmp, "error", "No match.", "The fingerprints are different. The file may be corrupted, modified or a different version. Don't open or install it until you've checked with the official source.", null, false);
    }
  }

  function handle(file) {
    if (!file) return;
    if (!(window.crypto && window.crypto.subtle)) {
      P.showStatus(status, "error", "Not supported here.", "Your browser only allows this check on secure (https) pages, or doesn't support it.");
      return;
    }
    if (file.size > MAX) {
      P.showStatus(status, "error", "File too large.", "This preview supports files up to 1 GB.");
      return;
    }
    current = null;
    P.clear(out);
    P.showStatus(status, "info", "Calculating fingerprint on this device…", "", null, false);
    file.arrayBuffer().then(function (buf) {
      return window.crypto.subtle.digest("SHA-256", buf);
    }).then(function (digest) {
      current = { name: file.name, size: file.size, hash: hex(digest) };
      P.showStatus(status, "ok", "Done.", "Fingerprint calculated locally. Your file was not uploaded.", null, false);
      renderResult();
    }).catch(function () {
      P.showStatus(status, "error", "Couldn't read this file.", "It may be too large for your device's memory, or unavailable.");
    });
  }

  chooseBtn.addEventListener("click", function () { fileInput.click(); });
  fileInput.addEventListener("change", function () { handle(fileInput.files && fileInput.files[0]); fileInput.value = ""; });
  expected.addEventListener("input", function () { if (current) renderResult(); else normaliseExpected(); });
  var zone = document.getElementById("fs-dropzone");
  ["dragenter", "dragover"].forEach(function (t) { zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.add("is-dragover"); }); });
  ["dragleave", "drop"].forEach(function (t) { zone.addEventListener(t, function (e) { e.preventDefault(); zone.classList.remove("is-dragover"); }); });
  zone.addEventListener("drop", function (e) { var f = e.dataTransfer && e.dataTransfer.files; if (f && f.length) handle(f[0]); });
})();

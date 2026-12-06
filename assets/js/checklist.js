/**
 * PYNEK Pro — Checklist engine
 * ---------------------------------------------------------------------------
 * Powers checklist-style tools (Digital Footprint Checker, Personal Cyber
 * Health Check). The checklist itself is plain HTML generated per page:
 *
 *   <div data-checklist data-title="…" data-filename="…">
 *     <fieldset data-group="Accounts"> … <span data-group-progress></span>
 *       <div class="check-item"><input type="checkbox" data-priority="high"
 *            data-action="What to do if not done"> <label>…</label></div>
 *     </fieldset>
 *     <div data-checklist-progress> <div class="progress__bar"></div> <span data-progress-text></span>
 *     <button data-checklist-plan-btn> … <div data-checklist-plan>
 *   </div>
 *
 * Ticks are held in memory only — nothing is stored or sent.
 */
(function () {
  "use strict";
  if (!window.PYNEK) return;
  var P = window.PYNEK;
  var el = P.el;
  var icon = P.icon;
  var ORDER = { high: 0, medium: 1, low: 2 };
  var LABEL = { high: "High priority", medium: "Recommended", low: "Good to do" };
  var BADGE = { high: "badge--risk", medium: "badge--warn", low: "badge--neutral" };

  Array.prototype.forEach.call(document.querySelectorAll("[data-checklist]"), function (root) {
    var boxes = Array.prototype.slice.call(root.querySelectorAll('.check-item input[type="checkbox"]'));
    var groups = Array.prototype.slice.call(root.querySelectorAll("[data-group]"));
    var bar = root.querySelector("[data-checklist-progress] .progress__bar");
    var track = root.querySelector("[data-checklist-progress] .progress__track");
    var text = root.querySelector("[data-progress-text]");
    var planBtn = root.querySelector("[data-checklist-plan-btn]");
    var planBox = root.querySelector("[data-checklist-plan]");
    var resetBtn = root.querySelector("[data-checklist-reset]");
    var title = root.getAttribute("data-title") || "Checklist";

    function weight(b) { return b.getAttribute("data-priority") === "high" ? 3 : b.getAttribute("data-priority") === "medium" ? 2 : 1; }

    function update() {
      var total = 0, got = 0, done = 0;
      boxes.forEach(function (b) { total += weight(b); if (b.checked) { got += weight(b); done++; } });
      var pct = total ? Math.round((got / total) * 100) : 0;
      if (bar) bar.style.width = pct + "%";
      if (track) { track.setAttribute("aria-valuenow", String(pct)); track.setAttribute("aria-valuetext", pct + "% complete"); }
      if (text) text.textContent = done + " of " + boxes.length + " done · " + pct + "% (weighted by priority)";
      groups.forEach(function (g) {
        var gb = g.querySelectorAll('input[type="checkbox"]');
        var gd = Array.prototype.filter.call(gb, function (b) { return b.checked; }).length;
        var gp = g.querySelector("[data-group-progress]");
        if (gp) gp.textContent = gd + "/" + gb.length;
      });
      return pct;
    }

    function plan() {
      var pct = update();
      var todo = boxes.filter(function (b) { return !b.checked; }).sort(function (a, b) {
        return ORDER[a.getAttribute("data-priority")] - ORDER[b.getAttribute("data-priority")];
      });
      P.clear(planBox);
      var level = pct >= 80 ? "Well prepared" : pct >= 50 ? "Good progress, some gaps" : "Several important steps to take";
      var h = el("h3", { tabindex: "-1", text: "Your plan: " + level });
      planBox.appendChild(h);
      planBox.appendChild(el("p", { className: "hint", text: pct + "% complete, weighted by priority. Your answers stay on this device and are cleared when you leave the page." }));
      if (!todo.length) {
        planBox.appendChild(el("div", { className: "callout callout--ok mt-6" }, [icon("check-circle"), el("p", { text: "You've completed every item. Review this checklist again in a few months, or after getting a new device or account." })]));
      } else {
        var list = el("ol", { className: "rec-list mt-6" });
        todo.forEach(function (b) {
          var p = b.getAttribute("data-priority");
          var label = root.querySelector('label[for="' + b.id + '"]');
          var group = b.closest("[data-group]");
          list.appendChild(el("li", { className: "rec" }, [el("div", null, [
            el("span", { className: "badge " + BADGE[p], text: LABEL[p] + (group ? " · " + group.getAttribute("data-group") : "") }),
            el("h4", { text: label ? label.textContent.trim() : "" }),
            el("p", { text: b.getAttribute("data-action") || "" })
          ])]));
        });
        planBox.appendChild(list);
      }
      var dl = el("button", { type: "button", className: "btn btn--secondary mt-6" }, [icon("download"), "Save plan (.txt)"]);
      dl.addEventListener("click", function () {
        var lines = ["PYNEK Pro — " + title, "Generated on this device: " + new Date().toLocaleString(), "", "Progress: " + pct + "% — " + level, ""];
        if (todo.length) {
          lines.push("Next steps (highest priority first):");
          todo.forEach(function (b, i) {
            var label = root.querySelector('label[for="' + b.id + '"]');
            lines.push("", (i + 1) + ". " + (label ? label.textContent.trim() : "") + " [" + LABEL[b.getAttribute("data-priority")] + "]", "   " + (b.getAttribute("data-action") || ""));
          });
        } else lines.push("All items complete.");
        lines.push("", "Educational checklist — not a technical scan or audit.");
        P.downloadText((root.getAttribute("data-filename") || "pynek-plan") + ".txt", lines.join("\r\n"));
      });
      planBox.appendChild(dl);
      planBox.hidden = false;
      h.focus();
    }

    boxes.forEach(function (b) { b.addEventListener("change", update); });
    if (planBtn) planBtn.addEventListener("click", plan);
    if (resetBtn) resetBtn.addEventListener("click", function () {
      boxes.forEach(function (b) { b.checked = false; });
      update();
      if (planBox) { P.clear(planBox); planBox.hidden = true; }
      if (boxes[0]) boxes[0].focus();
    });
    update();
  });
})();

/**
 * PYNEK Pro — ScamCheck India
 * ---------------------------------------------------------------------------
 * Educational analysis of a pasted message (SMS, WhatsApp, email, call notes)
 * for common fraud indicators seen in India. Runs entirely in the browser:
 * the message is never stored or sent anywhere.
 *
 * This is pattern-based EDUCATION, not verified fraud detection. It can miss
 * scams and can flag genuine messages; results always say so.
 *
 * Links found in the message are passed to LinkSafe's local analyser when
 * linksafe.js is loaded on the page (window.LinkSafe.analyze).
 */
(function () {
  "use strict";

  // Each indicator: id, title, explanation, weight, regex list (case-insensitive).
  var INDICATORS = [
    { id: "urgency", weight: 2, title: "Creates urgency or fear",
      text: "Deadlines like \"today\", \"within 24 hours\" or threats of blocking are designed to rush you past careful thinking.",
      patterns: [/\b(urgent(ly)?|immediately|right now|asap|today itself|within \d+\s*(hours?|hrs?|minutes?|mins?)|last (chance|warning|reminder)|final notice|expire[sd]?|deadline)\b/i, /\b(will be|has been|is being|get) (blocked|suspended|deactivated|disconnected|closed|frozen|cancell?ed)\b/i, /\b(block(ed)?|suspend(ed)?|disconnect(ed)?|deactivat(e|ed))\b.*\b(tonight|today|soon)\b/i] },
    { id: "threat", weight: 3, title: "Threatens legal action or arrest",
      text: "Genuine police, courts and agencies do not threaten arrest by message or phone, and there is no such thing as a \"digital arrest\" over video call.",
      patterns: [/\b(arrest(ed)?|warrant|fir\b|police case|legal action|court notice|summons|jail|digital arrest|money laundering|narcotics|drugs? (found|parcel)|illegal (items?|parcel)|case (has been )?(registered|filed))\b/i] },
    { id: "authority", weight: 2, title: "Claims to be from an authority or well-known organisation",
      text: "Scammers often impersonate banks, telecom regulators, police, customs, courier companies or government departments to seem trustworthy.",
      patterns: [/\b(rbi|reserve bank|trai|cbi|ed\b|enforcement directorate|customs|income ?tax|it department|cyber ?(cell|crime|police)|narcotics bureau|ncb|police|uidai|aadhaar (centre|department)|electricity (board|department|office)|fedex|dhl|blue ?dart|india ?post|courier|kyc department|bank (manager|official|officer)|customer care|sbi|hdfc|icici|axis bank|paytm|phonepe|google ?pay|amazon|flipkart)\b/i] },
    { id: "sensitive", weight: 3, title: "Asks for OTP, PIN, passwords or identity details",
      text: "No genuine bank, company or official will ever ask for your OTP, UPI PIN, CVV, passwords or full card details. Sharing them gives someone control of your money or accounts.",
      patterns: [/\b(otp|one[- ]time (password|code)|upi pin|atm pin|\bpin\b|cvv|card (number|details)|net ?banking (password|id)|password|passcode|verification code|login (id|details))\b/i, /\b(share|send|tell|provide|confirm|verify|update)\b.{0,40}\b(aadhaa?r|pan( card)?|kyc|bank (account|details)|account number)\b/i] },
    { id: "payment", weight: 3, title: "Asks you to pay a fee, deposit or transfer",
      text: "Requests to pay a \"processing fee\", \"refundable deposit\", fine or verification charge — especially to receive money — are a hallmark of fraud.",
      patterns: [/\b(pay|transfer|send|deposit)\b.{0,40}(₹|rs\.?|inr|rupees?|\d{2,}\s*\/-)/i, /\b(processing|registration|verification|security|clearance|activation|release|gst|tax) (fee|charges?|amount|deposit)\b/i, /\b(refundable deposit|advance payment|small (fee|amount)|pay (now|immediately)|fine of|penalty)\b/i, /\b(gift ?cards?|crypto|usdt|bitcoin)\b/i] },
    { id: "reward", weight: 2, title: "Offers a prize, refund, cashback or easy money",
      text: "Unexpected winnings, refunds, cashback or high earnings for simple tasks are used to lower your guard. If you didn't enter, you didn't win.",
      patterns: [/\b(congratulations?|you (have )?won|winner|lottery|lucky draw|jackpot|prize|reward points?|cashback|refund (of|is) (approved|pending|initiated)|kbc|bonus|free (gift|recharge|iphone|laptop))\b/i] },
    { id: "job", weight: 3, title: "Offers part-time work, tasks or guaranteed returns",
      text: "\"Like videos\", \"rate hotels\", \"part-time job\" and \"guaranteed daily returns\" offers often start with small payouts and then demand larger deposits.",
      patterns: [/\b(part[- ]time (job|work)|work from home|earn (₹|rs\.?|inr)?\s?\d[\d,]*|daily (income|earning|profit)|per (day|task)|like (youtube )?videos|rate (hotels|products)|prepaid tasks?|telegram (group|task)|guaranteed (returns?|profit)|double your money|stock (tips|market) group|ipo allotment|trading (group|app|platform))\b/i] },
    { id: "link", weight: 2, title: "Contains a link to tap",
      text: "Links in unexpected messages can lead to fake pages that look exactly like real banks or services. Check them with LinkSafe — or better, use the official app instead.",
      patterns: [/\b(https?:\/\/|www\.)\S+/i, /\b[a-z0-9-]+\.(com|in|co\.in|net|org|xyz|top|info|online|site|link|app|ly|me|io|cc|vip|shop)\/\S*/i] },
    { id: "app", weight: 3, title: "Asks you to install an app or share your screen",
      text: "Remote-access apps (like screen-sharing tools) and app files (.apk) sent by message can let scammers see your OTPs and control your phone.",
      patterns: [/\b(anydesk|teamviewer|quick ?support|rustdesk|airdroid|screen ?shar(e|ing)|remote (access|app))\b/i, /\.apk\b/i, /\b(download|install)\b.{0,30}\b(app|application|apk|file)\b/i] },
    { id: "upi-receive", weight: 3, title: "Says you must scan, approve or enter a PIN to receive money",
      text: "In UPI apps, scanning a QR code, approving a \"collect request\" or entering your PIN always SENDS money. You never need a PIN to receive money.",
      patterns: [/\b(scan|approve|accept|enter (your )?(upi )?pin)\b.{0,50}\b(receive|get|credit(ed)?|refund)\b/i, /\b(collect request|payment request)\b/i, /\breceive\b.{0,40}\b(scan|qr|pin)\b/i] },
    { id: "secrecy", weight: 3, title: "Asks you to keep it secret or stay on the call",
      text: "Scammers isolate victims: \"don't tell anyone\", \"stay on video call\", \"don't disconnect\". Talking to someone you trust is one of the best defences.",
      patterns: [/\b(don'?t|do not) (tell|inform|share (this )?with|disconnect|cut the call|hang up)\b/i, /\b(keep (this )?(secret|confidential)|stay on (the )?(video )?call|remain on call|video call (verification|statement)|confidential (matter|investigation))\b/i] },
    { id: "contact", weight: 1, title: "Asks you to call or message a number",
      text: "Calling a number given in a suspicious message connects you to the scammer. Use the official number from the organisation's website, app or your card instead.",
      patterns: [/\b(call|contact|whatsapp|message|sms|dial)\b.{0,25}(\+?91[\s-]?)?[6-9]\d{4}[\s-]?\d{5}\b/i, /\b(call|contact) (us|our (helpline|executive|officer)) (on|at)\b/i] },
    { id: "utility", weight: 2, title: "Threatens to cut electricity, SIM or other services",
      text: "Messages threatening to disconnect electricity, SIM cards or gas tonight unless you call or pay are a common pattern.",
      patterns: [/\b(electricity|power|light) (connection|supply)?\s*(will be|to be)?\s*(cut|disconnected)\b/i, /\b(sim|mobile number|connection) (will be )?(blocked|deactivated|suspended)\b/i, /\b(bill (not|un) ?paid|previous month bill|update(d)? your bill)\b/i] }
  ];

  // Named patterns: if their required indicators appear together, name the scam type (educational).
  var PATTERNS = [
    { name: "\"Digital arrest\" / impersonation of police or agencies", needs: ["threat"], any: ["authority", "secrecy", "payment"],
      tip: "Real investigations never happen over video calls, and no agency asks you to transfer money to \"verify\" it. Hang up and call 1930." },
    { name: "KYC / account-blocking scam", needs: ["urgency"], any: ["sensitive", "link", "app"],
      tip: "Banks and telecom providers don't block accounts through messages with links. Open the official app or visit a branch." },
    { name: "Courier / parcel scam", needs: ["authority"], any: ["threat", "payment"], keywords: /\b(parcel|courier|package|shipment|consignment|delivery)\b/i,
      tip: "If you're told a parcel in your name contains illegal items, or needs a small fee, contact the courier company through its official website." },
    { name: "Task-based job or investment scam", needs: ["job"], any: ["payment", "reward", "link"],
      tip: "Real employers don't ask you to pay, and no genuine investment guarantees high daily returns." },
    { name: "Lottery / prize / refund scam", needs: ["reward"], any: ["payment", "sensitive", "link", "contact"],
      tip: "You can't win a lottery you didn't enter. Genuine refunds never require fees or your PIN." },
    { name: "UPI \"receive money\" scam", needs: ["upi-receive"], any: [],
      tip: "Entering your UPI PIN always sends money out of your account. Decline the request." },
    { name: "Utility disconnection scam", needs: ["utility"], any: ["urgency", "contact", "link", "app"],
      tip: "Check your bill through the official electricity board or telecom website or app — not the number in the message." },
    { name: "Remote-access takeover", needs: ["app"], any: ["sensitive", "authority", "payment"],
      tip: "Never install apps a caller asks for. If you already did, uninstall it, disconnect from the internet and contact your bank immediately." }
  ];

  function analyze(text) {
    var msg = String(text || "").slice(0, 5000);
    var found = [];
    INDICATORS.forEach(function (ind) {
      var snippets = [];
      ind.patterns.forEach(function (re) {
        var m = msg.match(re);
        if (m && snippets.indexOf(m[0]) === -1) snippets.push(m[0].trim().slice(0, 60));
      });
      if (snippets.length) found.push({ id: ind.id, title: ind.title, text: ind.text, weight: ind.weight, snippets: snippets.slice(0, 3) });
    });
    var ids = found.map(function (f) { return f.id; });
    var patterns = PATTERNS.filter(function (p) {
      var needOk = p.needs.every(function (n) { return ids.indexOf(n) !== -1; });
      var anyOk = !p.any.length || p.any.some(function (a) { return ids.indexOf(a) !== -1; });
      var kwOk = !p.keywords || p.keywords.test(msg);
      return needOk && anyOk && kwOk;
    });
    var score = found.reduce(function (s, f) { return s + f.weight; }, 0);
    var level = score >= 7 || patterns.length ? "high" : score >= 3 ? "medium" : "low";
    var urls = [];
    var urlRe = /\b((?:https?:\/\/|www\.)[^\s<>"']+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|in|co\.in|net|org|xyz|top|info|online|site|link|app|ly|me|io|cc|vip|shop)(?:\/[^\s<>"']*)?)/gi;
    var m;
    while ((m = urlRe.exec(msg)) && urls.length < 5) {
      var u = m[1].replace(/[).,!?]+$/, "");
      if (urls.indexOf(u) === -1) urls.push(u);
    }
    return { indicators: found, patterns: patterns, score: score, level: level, urls: urls, length: msg.length };
  }

  window.ScamCheck = { analyze: analyze };

  /* ---------------- UI ---------------- */
  var root = document.querySelector("[data-scamcheck]");
  if (!root || !window.PYNEK) return;
  var P = window.PYNEK;
  var el = P.el;
  var icon = P.icon;

  var form = document.getElementById("sc-form");
  var input = document.getElementById("sc-text");
  var err = document.getElementById("sc-text-error");
  var out = document.getElementById("sc-results");
  var counter = document.getElementById("sc-count");
  var live = document.getElementById("sc-live");

  var SUMMARY = {
    high: { cls: "high", icon: "alert-triangle", title: "Strong scam warning signs", text: "This message matches several patterns commonly used in fraud. Don't click links, call numbers, pay or share codes from it." },
    medium: { cls: "medium", icon: "alert-circle", title: "Some warning signs", text: "Parts of this message are common in scams. Verify independently through official channels before you act." },
    low: { cls: "low", icon: "info", title: "No common scam indicators found", text: "That doesn't mean the message is genuine. Scammers constantly change their wording. If something feels wrong, verify through official channels." }
  };

  function update() { counter.textContent = input.value.length + " / 5000"; }
  input.addEventListener("input", function () { update(); if (err.textContent) { err.textContent = ""; input.removeAttribute("aria-invalid"); } });
  update();

  function render(r) {
    P.clear(out);
    var s = SUMMARY[r.level];
    var wrap = el("div", { className: "result fade-in" });
    var h = el("h3", { tabindex: "-1", text: s.title });
    wrap.appendChild(el("div", { className: "result-summary result-summary--" + s.cls }, [
      el("div", { className: "result-summary__icon" }, [icon(s.icon)]),
      el("div", null, [el("span", { className: "badge badge--navy", text: "Educational analysis — not verified fraud detection" }), h, el("p", { text: s.text })])
    ]));

    if (r.patterns.length) {
      var pl = el("ul", { className: "finding-list" });
      r.patterns.forEach(function (p) {
        pl.appendChild(el("li", null, [el("div", { className: "finding finding--high" }, [icon("alert-triangle", "finding__icon"), el("div", null, [
          el("p", { className: "finding__title", text: p.name }), el("p", { className: "finding__text", text: p.tip })
        ])])]));
      });
      wrap.appendChild(el("div", { className: "result-section" }, [el("h4", null, [icon("target"), "Resembles these known scam patterns"]), pl]));
    }

    if (r.indicators.length) {
      var il = el("ul", { className: "finding-list" });
      r.indicators.forEach(function (f) {
        var chips = el("p", { className: "finding__text" }, ["Found: "].concat(f.snippets.map(function (sn) { return el("span", { className: "highlight-chip", text: sn }); })));
        il.appendChild(el("li", null, [el("div", { className: "finding finding--" + (f.weight >= 3 ? "high" : "medium") }, [icon(f.weight >= 3 ? "alert-triangle" : "alert-circle", "finding__icon"), el("div", null, [
          el("p", { className: "finding__title", text: f.title }), el("p", { className: "finding__text", text: f.text }), chips
        ])])]));
      });
      wrap.appendChild(el("div", { className: "result-section" }, [el("h4", null, [icon("search"), "Warning signs in this message (" + r.indicators.length + ")"]), il]));
    }

    if (r.urls.length) {
      var ul = el("ul", { className: "finding-list" });
      r.urls.forEach(function (u) {
        var res = window.LinkSafe ? window.LinkSafe.analyze(u) : null;
        var lvl = res && res.ok ? res.level : null;
        var label = !res ? "Check this link in LinkSafe" : !res.ok ? "Couldn't analyse this address" : lvl === "high" ? "Several link warning signs" : lvl === "medium" ? "Some link warning signs" : "No common link warning signs (not a safety guarantee)";
        ul.appendChild(el("li", null, [el("div", { className: "finding finding--" + (lvl === "high" ? "high" : lvl === "medium" ? "medium" : "info") }, [icon("link", "finding__icon"), el("div", null, [
          el("p", { className: "finding__title", text: label }),
          el("p", { className: "defanged", text: window.LinkSafe ? window.LinkSafe.defang(u) : u }),
          res && res.ok && res.findings.length ? el("p", { className: "finding__text", text: res.findings.slice(0, 3).map(function (f) { return f.title; }).join(" · ") }) : null
        ])])]));
      });
      wrap.appendChild(el("div", { className: "result-section" }, [el("h4", null, [icon("link"), "Links in this message"]), ul,
        el("p", { className: "hint mt-6" }, ["For a full breakdown, paste a link into ", el("a", { href: root.getAttribute("data-base") + "products/linksafe.html#try", text: "LinkSafe" }), ". Never open links from suspicious messages."])]));
    }

    wrap.appendChild(el("div", { className: "result-section" }, [el("h4", null, [icon("compass"), "What to do now"]), el("ul", { className: "checklist checklist--info" }, [
      li("Don't reply, click links, call numbers or install anything from this message."),
      li("Never share OTPs, UPI PINs, CVVs or passwords — with anyone."),
      li("Verify independently: use the official app, website or the number printed on your card."),
      li("If you lost money, call 1930 immediately and report at cybercrime.gov.in — speed matters."),
      li("Report suspected fraud messages and calls on the government's Sanchar Saathi portal (Chakshu).")
    ])]));
    wrap.appendChild(el("div", { className: "callout callout--neutral mt-6" }, [icon("info"), el("p", { text: "ScamCheck India looks for common wording used in scams. It can miss new tricks and can flag genuine messages. It doesn't know who sent the message and doesn't check any database. Your message was analysed on this device and was not stored or sent anywhere." })]));

    out.appendChild(wrap);
    live.textContent = "";
    setTimeout(function () { live.textContent = s.title + ". " + r.indicators.length + " warning signs found. Educational analysis."; }, 50);
    h.focus({ preventScroll: true });
    wrap.scrollIntoView({ behavior: P.prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
  }

  function li(t) { return el("li", null, [icon("check-circle"), el("span", { text: t })]); }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = input.value.trim();
    if (v.length < 15) {
      err.textContent = "Please paste the full message (at least 15 characters) so we can look for warning signs.";
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    render(analyze(v));
  });

  Array.prototype.forEach.call(root.querySelectorAll("[data-sc-example]"), function (b) {
    b.addEventListener("click", function () {
      input.value = b.getAttribute("data-sc-example");
      update();
      render(analyze(input.value));
    });
  });
  var clr = document.getElementById("sc-clear");
  if (clr) clr.addEventListener("click", function () { input.value = ""; update(); P.clear(out); input.focus(); });
})();

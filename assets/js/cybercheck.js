/**
 * PYNEK Pro — CyberCheck
 * ---------------------------------------------------------------------------
 * An educational self-assessment of everyday digital safety habits.
 * Answers stay in this page's memory only: they are not stored, not sent
 * anywhere, and disappear when the page is closed or the assessment restarts.
 * No question asks for passwords, codes or account details.
 */
(function () {
  "use strict";

  var CATEGORIES = {
    accounts: "Passwords & accounts",
    devices: "Device security",
    privacy: "Online privacy",
    phishing: "Scam & phishing awareness"
  };

  // Each option has a score from 0 (needs attention) to 3 (strong habit).
  // `rec` is shown when the chosen option scores below 3.
  var QUESTIONS = [
    {
      id: "pw-unique", category: "accounts",
      text: "How do you usually create passwords for important accounts like email and banking?",
      options: [
        { label: "I use the same or a very similar password for most accounts", score: 0 },
        { label: "I have a few passwords that I rotate between accounts", score: 1 },
        { label: "Most important accounts have their own password", score: 2 },
        { label: "Every account has its own unique password", score: 3 }
      ],
      rec: { title: "Use a unique password for each important account", text: "If one website is breached, reused passwords let criminals into your other accounts. Start with your email, banking and shopping accounts — a long passphrase of four or more random words is easy to remember and hard to guess.", link: "articles/passwords-passphrases-and-two-step-verification.html", linkText: "Read: passwords and two-step verification" }
    },
    {
      id: "2fa", category: "accounts",
      text: "Is two-step verification turned on for your main email account?",
      help: "Two-step verification (also called 2FA) asks for a second proof — such as a code or app prompt — when you sign in.",
      options: [
        { label: "Yes, using an authenticator app, passkey or security key", score: 3 },
        { label: "Yes, using SMS codes", score: 2 },
        { label: "I'm not sure", score: 0 },
        { label: "No", score: 0 }
      ],
      rec: { title: "Turn on two-step verification for your email", text: "Your email can reset almost every other account, so it deserves the strongest protection. Turn on two-step verification in your email account's security settings. An authenticator app or passkey is stronger than SMS, but SMS is much better than nothing.", link: "articles/passwords-passphrases-and-two-step-verification.html", linkText: "How two-step verification works" }
    },
    {
      id: "pw-manager", category: "accounts",
      text: "How do you keep track of your passwords?",
      options: [
        { label: "A dedicated password manager app", score: 3 },
        { label: "The password manager built into my browser or phone", score: 3 },
        { label: "Written down in a notebook kept at home", score: 1 },
        { label: "I remember them, or I keep them in notes or messages", score: 0 }
      ],
      rec: { title: "Let a password manager remember for you", text: "A password manager creates and stores strong, unique passwords so you only need to remember one. The one built into your phone or browser is a good, free starting point. If you prefer paper, keep it somewhere private and never photograph it.", link: "articles/passwords-passphrases-and-two-step-verification.html", linkText: "Learn about password managers" }
    },
    {
      id: "sessions", category: "accounts",
      text: "When did you last check which devices and apps are signed in to your main accounts?",
      options: [
        { label: "Within the last six months", score: 3 },
        { label: "Within the last year", score: 2 },
        { label: "More than a year ago", score: 1 },
        { label: "Never, or I don't know how", score: 0 }
      ],
      rec: { title: "Review signed-in devices and connected apps", text: "Most email and social accounts have a security page listing every device and app with access. Sign out of anything you don't recognise and remove apps you no longer use. It takes about five minutes per account.", link: "articles/phone-privacy-check-up.html", linkText: "Try the 20-minute privacy check-up" }
    },
    {
      id: "updates", category: "devices",
      text: "How do you handle software updates on your phone and computer?",
      options: [
        { label: "Automatic updates are turned on", score: 3 },
        { label: "I install them within a few days of being notified", score: 2 },
        { label: "I install them when I remember", score: 1 },
        { label: "I usually postpone or ignore them", score: 0 }
      ],
      rec: { title: "Turn on automatic updates", text: "Updates fix security weaknesses that criminals actively look for. Turning on automatic updates for your phone, computer, browser and apps is one of the simplest and most effective protections available.", link: "articles/everyday-online-safety-habits.html", linkText: "Read: everyday online safety habits" }
    },
    {
      id: "screen-lock", category: "devices",
      text: "How is your phone's screen lock set up?",
      options: [
        { label: "Fingerprint or face unlock, backed by a 6+ digit PIN or password", score: 3 },
        { label: "A PIN of six or more digits, or a password", score: 3 },
        { label: "A 4-digit PIN or a simple pattern", score: 1 },
        { label: "No screen lock", score: 0 }
      ],
      rec: { title: "Strengthen your phone's screen lock", text: "Your phone holds your messages, photos, banking apps and one-time codes. Use a PIN of at least six digits (or a password), and add fingerprint or face unlock for convenience.", link: "articles/phone-privacy-check-up.html", linkText: "Phone privacy check-up" }
    },
    {
      id: "app-sources", category: "devices",
      text: "Where do you install apps from?",
      options: [
        { label: "Only from the official app store for my device", score: 3 },
        { label: "Mostly official stores, occasionally from a website or link", score: 1 },
        { label: "Often from websites, links or files people send me", score: 0 }
      ],
      rec: { title: "Install apps only from official app stores", text: "Apps shared as files or links (for example .apk files sent on messaging apps) are a common way to install harmful software that can read messages and one-time codes. If a 'bank' or 'courier' asks you to install an app from a link, don't.", link: "articles/recognising-urgency-scams.html", linkText: "Recognising urgency scams" }
    },
    {
      id: "backups", category: "devices",
      text: "Do you back up your important photos and files?",
      options: [
        { label: "Yes, automatically and regularly", score: 3 },
        { label: "Yes, manually every now and then", score: 2 },
        { label: "Rarely", score: 1 },
        { label: "Never", score: 0 }
      ],
      rec: { title: "Set up automatic backups", text: "A lost, broken or locked phone shouldn't mean losing your memories. Turn on your phone's built-in backup, or regularly copy important files to an external drive kept safely at home.", link: null }
    },
    {
      id: "permissions", category: "privacy",
      text: "How do you handle app permission requests (location, contacts, camera, microphone)?",
      options: [
        { label: "I only allow what an app genuinely needs, and review permissions now and then", score: 3 },
        { label: "I sometimes think about it before allowing", score: 2 },
        { label: "I usually allow whatever is asked", score: 0 }
      ],
      rec: { title: "Review app permissions", text: "Many apps ask for more than they need. Open your phone's privacy or permissions settings and switch off location, contacts, microphone and camera access for apps that don't clearly need them. Choose 'only while using the app' for location where possible.", link: "articles/phone-privacy-check-up.html", linkText: "Step-by-step privacy check-up" }
    },
    {
      id: "photo-sharing", category: "privacy",
      text: "Before sharing photos online, do you consider what they might reveal?",
      help: "For example your location, your home, documents, tickets or screens in the background.",
      options: [
        { label: "Always", score: 3 },
        { label: "Sometimes", score: 2 },
        { label: "Rarely", score: 1 },
        { label: "Never — I hadn't thought about it", score: 0 }
      ],
      rec: { title: "Check photos before you share them", text: "Photos can contain hidden location data and visible details like addresses, ID cards or boarding passes. Take a moment to look at the background, and remove hidden metadata before sharing files directly.", link: "products/photosafe.html", linkText: "Try PhotoSafe" }
    },
    {
      id: "public-wifi", category: "privacy",
      text: "How do you use public Wi-Fi (cafés, airports, hotels)?",
      options: [
        { label: "I avoid sensitive tasks or use my mobile data instead", score: 3 },
        { label: "I use it, but only on secure (https) sites and official apps", score: 2 },
        { label: "I use it for everything, including banking", score: 0 }
      ],
      rec: { title: "Be careful with sensitive tasks on public Wi-Fi", text: "Most apps and websites now encrypt your connection, which helps a lot. Still, use mobile data for banking where you can, check the network name with staff, and avoid networks that ask you to install anything.", link: "articles/public-wifi-sensible-precautions.html", linkText: "Public Wi-Fi: sensible precautions" }
    },
    {
      id: "social", category: "privacy",
      text: "How much personal information is visible on your social media profiles?",
      options: [
        { label: "I've reviewed my privacy settings and share personal details only with people I know", score: 3 },
        { label: "Some details are public, but I'm fairly careful", score: 2 },
        { label: "My profiles are public, including details like birthday, phone number or school", score: 0 },
        { label: "I don't use social media", score: 3 }
      ],
      rec: { title: "Limit what strangers can see", text: "Birthdays, phone numbers, schools and pet names are often used to guess security answers or make scams more convincing. Review your privacy settings and limit personal details to friends.", link: "articles/phone-privacy-check-up.html", linkText: "Privacy check-up guide" }
    },
    {
      id: "kyc-sms", category: "phishing",
      text: "You get a text message saying your bank account will be blocked today unless you update your details using a link. What do you do?",
      options: [
        { label: "Ignore the link and contact my bank through its official app or phone number", score: 3 },
        { label: "Check whether the link looks genuine, then decide", score: 1 },
        { label: "Click the link to see what it says", score: 0 }
      ],
      rec: { title: "Never act on urgent messages through their links", text: "Banks don't block accounts through threatening text messages with links. Urgency is the scammer's main tool. Always contact the organisation yourself using its official app or the number on your card.", link: "articles/recognising-urgency-scams.html", linkText: "How urgency scams work" }
    },
    {
      id: "otp", category: "phishing",
      text: "A caller says they're from customer support and asks you to read out a code that was just sent to your phone. What do you do?",
      options: [
        { label: "Refuse and hang up — I never share one-time codes", score: 3 },
        { label: "Share it if they already know my name and account details", score: 0 },
        { label: "I'm not sure", score: 0 }
      ],
      rec: { title: "Never share one-time codes (OTPs) with anyone", text: "A one-time code is like a key to your account — genuine staff will never ask you for it. Scammers often already know your name or partial details to sound convincing. Hang up and call the official number yourself.", link: "articles/recognising-urgency-scams.html", linkText: "Read about common scam scripts" }
    },
    {
      id: "check-links", category: "phishing",
      text: "Before clicking a link in an email or message, do you check where it actually leads?",
      options: [
        { label: "Always", score: 3 },
        { label: "Sometimes", score: 2 },
        { label: "Rarely", score: 1 },
        { label: "Never", score: 0 }
      ],
      rec: { title: "Check links before you tap them", text: "Long-press (on a phone) or hover (on a computer) to preview a link's real destination. Look at the website name just before the .com or .in — that's who you're really visiting. When in doubt, don't click.", link: "products/linksafe.html", linkText: "Try LinkSafe" }
    },
    {
      id: "qr-pay", category: "phishing",
      text: "A QR code on a flyer, parking meter or poster asks you to scan it to pay. What do you do?",
      options: [
        { label: "Check the link it shows before opening, and pay through the official app or website if unsure", score: 3 },
        { label: "Scan it and pay if the page looks professional", score: 1 },
        { label: "Scan and pay — QR codes are generally safe", score: 0 }
      ],
      rec: { title: "Treat QR codes like links", text: "A QR code is just a link you can't read. Fake stickers placed over real codes are a known scam. Check the destination your camera shows before opening it, and pay through official apps when possible.", link: "articles/qr-code-safety-what-to-check.html", linkText: "QR code safety: what to check" }
    }
  ];

  var MAX_SCORE = 3;

  /** Pure scoring function — reusable outside the UI. */
  function score(answers) {
    var totals = {};
    Object.keys(CATEGORIES).forEach(function (c) { totals[c] = { got: 0, max: 0 }; });
    var total = 0, max = 0;
    var recs = [];
    var strengths = [];

    QUESTIONS.forEach(function (q) {
      var idx = answers[q.id];
      if (idx === undefined || idx === null) return;
      var opt = q.options[idx];
      totals[q.category].got += opt.score;
      totals[q.category].max += MAX_SCORE;
      total += opt.score;
      max += MAX_SCORE;
      if (opt.score < MAX_SCORE && q.rec) {
        recs.push({ score: opt.score, category: q.category, rec: q.rec });
      } else if (opt.score === MAX_SCORE) {
        strengths.push(q);
      }
    });

    recs.sort(function (a, b) { return a.score - b.score; });
    var percent = max ? Math.round((total / max) * 100) : 0;
    var level = percent >= 80 ? "strong" : percent >= 55 ? "good" : "attention";
    var categories = Object.keys(totals).map(function (c) {
      var t = totals[c];
      return { id: c, label: CATEGORIES[c], percent: t.max ? Math.round((t.got / t.max) * 100) : 0 };
    });
    return { percent: percent, level: level, categories: categories, recs: recs, strengths: strengths };
  }

  window.CyberCheck = { questions: QUESTIONS, categories: CATEGORIES, score: score };

  /* =======================================================================
     User interface
     ======================================================================= */

  var root = document.querySelector("[data-cybercheck]");
  if (!root || !window.PYNEK) return;

  var P = window.PYNEK;
  var el = P.el;
  var icon = P.icon;
  var base = root.getAttribute("data-base") || "";

  var intro = document.getElementById("cc-intro");
  var quiz = document.getElementById("cc-quiz");
  var results = document.getElementById("cc-results");
  var live = document.getElementById("cc-live");
  var startBtn = document.getElementById("cc-start");

  var current = 0;
  var answers = {};

  function announce(text) {
    if (!live) return;
    live.textContent = "";
    setTimeout(function () { live.textContent = text; }, 50);
  }

  function show(section) {
    [intro, quiz, results].forEach(function (s) { s.hidden = s !== section; });
  }

  function renderQuestion() {
    var q = QUESTIONS[current];
    P.clear(quiz);

    var pct = Math.round((current / QUESTIONS.length) * 100);
    var bar = el("div", { className: "progress__bar" });
    var progress = el("div", { className: "progress" }, [
      el("div", { className: "progress__meta" }, [
        el("span", { text: "Question " + (current + 1) + " of " + QUESTIONS.length }),
        el("span", { text: CATEGORIES[q.category] })
      ]),
      el("div", {
        className: "progress__track", role: "progressbar", "aria-label": "Assessment progress",
        "aria-valuemin": "0", "aria-valuemax": String(QUESTIONS.length), "aria-valuenow": String(current),
        "aria-valuetext": current + " of " + QUESTIONS.length + " questions answered"
      }, [bar])
    ]);
    quiz.appendChild(progress);
    requestAnimationFrame(function () { bar.style.width = pct + "%"; });

    var legendId = "cc-q-" + q.id;
    var fieldset = el("fieldset", { className: "question" });
    var legend = el("legend", { id: legendId, tabindex: "-1", text: q.text });
    fieldset.appendChild(legend);
    if (q.help) fieldset.appendChild(el("p", { className: "question__help", text: q.help }));
    else fieldset.appendChild(el("p", { className: "question__help", text: "Choose the answer that fits you best." }));

    var options = el("div", { className: "options" });
    q.options.forEach(function (opt, i) {
      var id = "cc-" + q.id + "-" + i;
      var radio = el("input", { type: "radio", name: "cc-" + q.id, id: id, value: String(i) });
      if (answers[q.id] === i) radio.checked = true;
      radio.addEventListener("change", function () {
        answers[q.id] = i;
        nextBtn.disabled = false;
        error.textContent = "";
      });
      options.appendChild(el("div", { className: "option" }, [radio, el("label", { for: id, text: opt.label })]));
    });
    fieldset.appendChild(options);

    var error = el("p", { className: "field-error mt-6", role: "alert" });
    fieldset.appendChild(error);
    quiz.appendChild(fieldset);

    var isLast = current === QUESTIONS.length - 1;
    var backBtn = el("button", { type: "button", className: "btn btn--secondary" }, [icon("chevron-left"), current === 0 ? "Back to start" : "Previous"]);
    var nextBtn = el("button", { type: "button", className: "btn btn--primary" }, [isLast ? "See my results" : "Next question", icon(isLast ? "check" : "chevron-right")]);
    nextBtn.disabled = answers[q.id] === undefined;

    backBtn.addEventListener("click", function () {
      if (current === 0) {
        show(intro);
        startBtn.focus();
        return;
      }
      current--;
      renderQuestion();
    });
    nextBtn.addEventListener("click", function () {
      if (answers[q.id] === undefined) {
        error.textContent = "Please choose an answer to continue.";
        return;
      }
      if (isLast) {
        renderResults();
      } else {
        current++;
        renderQuestion();
      }
    });

    quiz.appendChild(el("div", { className: "cc-nav" }, [backBtn, nextBtn]));
    legend.focus({ preventScroll: true });
    if (root.getBoundingClientRect().top < 0) root.scrollIntoView({ behavior: P.prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  }

  var LEVELS = {
    strong: { title: "Strong everyday habits", text: "You're already doing many of the things that matter most. Keep these habits up and review the suggestions below to close any remaining gaps." },
    good: { title: "A good foundation, with some gaps", text: "You have several good habits in place. A few changes below would noticeably reduce your everyday risk." },
    attention: { title: "Several areas need attention", text: "That's okay — most people start here. The suggestions below are ordered so you can begin with the changes that make the biggest difference." }
  };

  var PRIORITY = [
    { label: "High priority", cls: "badge--risk" },
    { label: "Recommended", cls: "badge--warn" },
    { label: "Good to do", cls: "badge--neutral" }
  ];

  function ring(percent) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 120 120");
    svg.setAttribute("aria-hidden", "true");
    var defs = document.createElementNS(ns, "defs");
    var grad = document.createElementNS(ns, "linearGradient");
    grad.setAttribute("id", "cc-ring-grad");
    [["0", "#2f6bff"], ["1", "#14c4e3"]].forEach(function (s) {
      var stop = document.createElementNS(ns, "stop");
      stop.setAttribute("offset", s[0]);
      stop.setAttribute("stop-color", s[1]);
      grad.appendChild(stop);
    });
    defs.appendChild(grad);
    svg.appendChild(defs);
    var r = 52, c = 2 * Math.PI * r;
    var track = document.createElementNS(ns, "circle");
    track.setAttribute("cx", "60"); track.setAttribute("cy", "60"); track.setAttribute("r", String(r));
    track.setAttribute("fill", "none"); track.setAttribute("stroke", "#eef1f6"); track.setAttribute("stroke-width", "12");
    var arc = document.createElementNS(ns, "circle");
    arc.setAttribute("cx", "60"); arc.setAttribute("cy", "60"); arc.setAttribute("r", String(r));
    arc.setAttribute("fill", "none"); arc.setAttribute("stroke", "url(#cc-ring-grad)"); arc.setAttribute("stroke-width", "12");
    arc.setAttribute("stroke-linecap", "round");
    arc.setAttribute("stroke-dasharray", String(c));
    arc.setAttribute("stroke-dashoffset", String(c * (1 - percent / 100)));
    svg.appendChild(track);
    svg.appendChild(arc);
    return el("div", { className: "score-ring" }, [svg, el("div", { className: "score-ring__value" }, [
      el("div", null, [el("strong", { text: percent + "%" }), el("span", { text: "habit score" })])
    ])]);
  }

  function renderResults() {
    var r = score(answers);
    var lvl = LEVELS[r.level];
    P.clear(results);

    var heading = el("h2", { tabindex: "-1", text: lvl.title });
    results.appendChild(el("div", { className: "progress" }, [
      el("div", { className: "progress__meta" }, [el("span", { text: "Assessment complete" }), el("span", { text: QUESTIONS.length + " of " + QUESTIONS.length })]),
      el("div", { className: "progress__track", "aria-hidden": "true" }, [el("div", { className: "progress__bar", style: null })])
    ]));
    var fullBar = results.querySelector(".progress__bar");
    fullBar.style.width = "100%";

    results.appendChild(el("div", { className: "cc-results-top mt-8", style: null }, [
      el("div", { className: "result-summary" }, [
        ring(r.percent),
        el("div", null, [
          el("span", { className: "badge badge--navy", text: "Educational self-assessment" }),
          heading,
          el("p", { text: lvl.text })
        ])
      ])
    ]));

    // Category breakdown
    var bars = el("div", { className: "cat-bars" });
    r.categories.forEach(function (c) {
      var fillCls = c.percent >= 80 ? "" : c.percent >= 55 ? " cat-bar__fill--medium" : " cat-bar__fill--low";
      var fill = el("div", { className: "cat-bar__fill" + fillCls });
      fill.style.width = Math.max(c.percent, 3) + "%";
      var word = c.percent >= 80 ? "Strong" : c.percent >= 55 ? "Fair" : "Needs attention";
      bars.appendChild(el("div", null, [
        el("div", { className: "cat-bar__head" }, [el("span", { text: c.label }), el("span", { text: word + " · " + c.percent + "%" })]),
        el("div", { className: "cat-bar__track", "aria-hidden": "true" }, [fill])
      ]));
    });
    results.appendChild(el("div", { className: "result-section" }, [el("h3", { text: "Your results by area" }), bars]));

    // Recommendations
    if (r.recs.length) {
      var list = el("ol", { className: "rec-list" });
      r.recs.forEach(function (item) {
        var pr = PRIORITY[Math.min(item.score, 2)];
        var body = [
          el("span", { className: "badge " + pr.cls, text: pr.label + " · " + CATEGORIES[item.category] }),
          el("h4", { text: item.rec.title }),
          el("p", { text: item.rec.text })
        ];
        if (item.rec.link) {
          body.push(el("p", { className: "mt-6" }, [el("a", { className: "link-arrow", href: base + item.rec.link }, [item.rec.linkText, icon("arrow-right")])]));
        }
        list.appendChild(el("li", { className: "rec" }, [el("div", null, body)]));
      });
      results.appendChild(el("div", { className: "result-section" }, [
        el("h3", { text: "Your personalised recommendations" }),
        el("p", { className: "hint", text: "Ordered by impact. You don't need to do everything at once — pick one or two to start this week." }),
        list
      ]));
    } else {
      results.appendChild(el("div", { className: "callout callout--ok mt-8" }, [icon("check-circle"), el("p", { text: "Excellent — your answers didn't reveal any gaps in the areas we cover. Keep your habits up and revisit this check in a few months." })]));
    }

    // Strengths
    if (r.strengths.length) {
      var sl = el("ul", { className: "checklist" });
      r.strengths.slice(0, 8).forEach(function (q) {
        var opt = q.options[answers[q.id]];
        sl.appendChild(el("li", null, [icon("check-circle"), el("span", { text: opt.label })]));
      });
      results.appendChild(el("div", { className: "result-section" }, [el("h3", { text: "What you're already doing well" }), sl]));
    }

    results.appendChild(el("div", { className: "callout callout--neutral mt-8" }, [icon("info"),
      el("p", { text: "CyberCheck is an educational tool based on your own answers. It isn't a technical scan or a comprehensive security audit, and it can't detect problems on your devices or accounts. Your answers were not stored or sent anywhere." })]));

    var restart = el("button", { type: "button", className: "btn btn--secondary" }, [icon("refresh"), "Restart assessment"]);
    var download = el("button", { type: "button", className: "btn btn--secondary" }, [icon("download"), "Save summary (.txt)"]);
    restart.addEventListener("click", restartAssessment);
    download.addEventListener("click", function () { downloadSummary(r); });
    results.appendChild(el("div", { className: "btn-row mt-8 no-print" }, [restart, download]));

    show(results);
    heading.focus({ preventScroll: true });
    root.scrollIntoView({ behavior: P.prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    announce("Assessment complete. Your habit score is " + r.percent + " percent. " + lvl.title + ".");
  }

  function downloadSummary(r) {
    var lines = [];
    lines.push("PYNEK Pro — CyberCheck summary");
    lines.push("Generated on this device: " + new Date().toLocaleString());
    lines.push("");
    lines.push("Overall habit score: " + r.percent + "% — " + LEVELS[r.level].title);
    lines.push("");
    lines.push("By area:");
    r.categories.forEach(function (c) { lines.push("  - " + c.label + ": " + c.percent + "%"); });
    lines.push("");
    if (r.recs.length) {
      lines.push("Recommendations (highest impact first):");
      r.recs.forEach(function (item, i) {
        lines.push("");
        lines.push((i + 1) + ". " + item.rec.title + " [" + PRIORITY[Math.min(item.score, 2)].label + "]");
        lines.push("   " + item.rec.text);
      });
    }
    lines.push("");
    lines.push("This is an educational self-assessment based on your answers, not a technical security audit.");
    var blob = new Blob([lines.join("\r\n")], { type: "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = el("a", { href: url, download: "cybercheck-summary.txt" });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function restartAssessment() {
    answers = {};
    current = 0;
    P.clear(results);
    show(quiz);
    renderQuestion();
    announce("Assessment restarted. Previous answers were cleared.");
  }

  startBtn.addEventListener("click", function () {
    current = 0;
    show(quiz);
    renderQuestion();
  });

  var countEl = document.querySelector("[data-cc-count]");
  if (countEl) countEl.textContent = String(QUESTIONS.length);
})();

/**
 * PYNEK Pro — LinkSafe
 * ---------------------------------------------------------------------------
 * 1. Local analysis: validates a URL and looks for structural warning signs.
 *    Runs entirely in the browser. It can NEVER say a link is safe — it can
 *    only report which common warning signs it did or did not find.
 * 2. External reputation (optional): only when PYNEK_CONFIG.linkReputationEndpoint
 *    is configured AND the user explicitly asks. Results are displayed exactly
 *    as returned by that service; nothing is invented when it's unavailable.
 * 3. QR: uses the browser's native BarcodeDetector where supported, with a
 *    manual entry fallback. Camera frames and QR images never leave the device.
 *
 * The analysis engine (window.LinkSafe.analyze) is UI-independent so it can be
 * reused by future clients and tested in isolation.
 */
(function () {
  "use strict";

  /* =======================================================================
     Reference data
     ======================================================================= */

  // Second-level public suffixes we recognise (approximate, not exhaustive).
  var MULTI_PART_SUFFIXES = [
    "co.uk", "org.uk", "ac.uk", "gov.uk", "me.uk", "ltd.uk", "plc.uk", "net.uk",
    "co.in", "net.in", "org.in", "gen.in", "firm.in", "ind.in", "ac.in", "edu.in", "res.in", "gov.in", "nic.in",
    "com.au", "net.au", "org.au", "edu.au", "gov.au", "co.nz", "org.nz", "govt.nz",
    "com.br", "com.cn", "com.sg", "com.my", "co.jp", "ne.jp", "or.jp", "co.za", "com.mx", "co.id",
    "com.tr", "com.ar", "com.pk", "com.bd", "com.ng", "com.ph", "com.vn", "com.hk", "com.tw", "co.kr",
    "com.sa", "com.eg", "co.ke", "com.np", "com.lk", "ae.org", "co.th", "in.th"
  ];

  // Link-shortening services hide the final destination.
  var SHORTENERS = [
    "bit.ly", "tinyurl.com", "t.co", "goo.gl", "ow.ly", "is.gd", "buff.ly", "rebrand.ly", "cutt.ly",
    "shorturl.at", "rb.gy", "t.ly", "tiny.cc", "bl.ink", "s.id", "v.gd", "shorte.st", "adf.ly",
    "lnkd.in", "trib.al", "qrco.de", "short.io", "surl.li", "u.to", "clck.ru", "bit.do"
  ];

  // Domain endings that public abuse reports frequently associate with scams.
  // This is a weak signal on its own: many legitimate sites use them too.
  var OFTEN_ABUSED_TLDS = [
    "zip", "mov", "top", "xyz", "tk", "ml", "ga", "cf", "gq", "click", "country", "kim", "work",
    "loan", "men", "date", "racing", "review", "stream", "download", "win", "bid", "trade",
    "party", "science", "cricket", "accountant", "faith", "rest", "cam", "monster", "cyou", "sbs",
    "icu", "buzz", "quest", "lol", "support", "live"
  ];

  // Well-known brands frequently imitated, with their official registrable domains.
  var BRANDS = {
    paypal: ["paypal.com", "paypal.me"],
    google: ["google.com", "google.co.in", "google.co.uk", "googleapis.com", "goo.gl"],
    gmail: ["gmail.com", "google.com"],
    apple: ["apple.com", "icloud.com"],
    icloud: ["icloud.com", "apple.com"],
    microsoft: ["microsoft.com", "live.com", "office.com", "microsoftonline.com"],
    outlook: ["outlook.com", "live.com", "microsoft.com"],
    office365: ["office.com", "microsoft.com"],
    amazon: ["amazon.com", "amazon.in", "amazon.co.uk", "amazon.de", "amazonaws.com"],
    netflix: ["netflix.com"],
    facebook: ["facebook.com", "fb.com", "meta.com"],
    instagram: ["instagram.com"],
    whatsapp: ["whatsapp.com", "whatsapp.net", "wa.me"],
    linkedin: ["linkedin.com", "lnkd.in"],
    flipkart: ["flipkart.com"],
    paytm: ["paytm.com", "paytm.in"],
    phonepe: ["phonepe.com"],
    sbi: ["sbi.co.in", "onlinesbi.sbi", "onlinesbi.com"],
    hdfc: ["hdfcbank.com", "hdfc.com"],
    hdfcbank: ["hdfcbank.com"],
    icici: ["icicibank.com"],
    icicibank: ["icicibank.com"],
    axisbank: ["axisbank.com"],
    kotak: ["kotak.com"],
    dhl: ["dhl.com"],
    fedex: ["fedex.com"],
    indiapost: ["indiapost.gov.in"],
    irctc: ["irctc.co.in"],
    steam: ["steampowered.com", "steamcommunity.com"],
    dropbox: ["dropbox.com"],
    coinbase: ["coinbase.com"],
    binance: ["binance.com"]
  };

  var SENSITIVE_WORDS = [
    "login", "log-in", "signin", "sign-in", "verify", "verification", "account", "update", "secure",
    "security", "banking", "wallet", "kyc", "otp", "password", "passcode", "unlock", "suspend",
    "suspended", "refund", "prize", "reward", "gift", "bonus", "claim", "lottery", "winner", "confirm",
    "billing", "invoice", "payment", "recover", "alert"
  ];

  var RISKY_EXTENSIONS = [
    "exe", "msi", "apk", "xapk", "scr", "bat", "cmd", "com", "vbs", "vbe", "js", "jse", "wsf", "jar",
    "ps1", "dmg", "pkg", "iso", "img", "hta", "lnk", "reg", "dll", "zip", "rar", "7z"
  ];

  var SEVERITY_WEIGHT = { high: 3, medium: 2, low: 1, info: 0 };

  /* =======================================================================
     Helpers
     ======================================================================= */

  function levenshtein(a, b) {
    if (a === b) return 0;
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    var prev = [];
    var cur = [];
    var i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i;
      for (j = 1; j <= b.length; j++) {
        var cost = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      }
      prev = cur.slice();
    }
    return prev[b.length];
  }

  // Replace characters commonly used to imitate letters.
  function unconfuse(text) {
    return text
      .replace(/0/g, "o").replace(/1/g, "l").replace(/3/g, "e").replace(/4/g, "a")
      .replace(/5/g, "s").replace(/7/g, "t").replace(/8/g, "b").replace(/\$/g, "s")
      .replace(/rn/g, "m").replace(/vv/g, "w");
  }

  // RFC 3492 punycode decoder (for showing what an "xn--" label really says).
  function punycodeDecode(input) {
    var base = 36, tMin = 1, tMax = 26, skew = 38, damp = 700, initialBias = 72, initialN = 128;
    var output = [];
    var n = initialN, bias = initialBias, i = 0;
    var basic = input.lastIndexOf("-");
    if (basic < 0) basic = 0;
    for (var j = 0; j < basic; j++) {
      if (input.charCodeAt(j) >= 0x80) throw new Error("bad input");
      output.push(input.charCodeAt(j));
    }
    function adapt(delta, numPoints, firstTime) {
      var k = 0;
      delta = firstTime ? Math.floor(delta / damp) : delta >> 1;
      delta += Math.floor(delta / numPoints);
      for (; delta > ((base - tMin) * tMax) >> 1; k += base) delta = Math.floor(delta / (base - tMin));
      return Math.floor(k + ((base - tMin + 1) * delta) / (delta + skew));
    }
    function digit(cp) {
      if (cp - 48 < 10) return cp - 22;
      if (cp - 65 < 26) return cp - 65;
      if (cp - 97 < 26) return cp - 97;
      return base;
    }
    for (var idx = basic > 0 ? basic + 1 : 0; idx < input.length;) {
      var oldi = i;
      for (var w = 1, k = base; ; k += base) {
        if (idx >= input.length) throw new Error("bad input");
        var d = digit(input.charCodeAt(idx++));
        if (d >= base) throw new Error("bad input");
        i += d * w;
        var t = k <= bias ? tMin : k >= bias + tMax ? tMax : k - bias;
        if (d < t) break;
        w *= base - t;
      }
      var out = output.length + 1;
      bias = adapt(i - oldi, out, oldi === 0);
      n += Math.floor(i / out);
      i %= out;
      output.splice(i++, 0, n);
    }
    return String.fromCodePoint.apply(null, output);
  }

  function decodeHostname(hostname) {
    return hostname.split(".").map(function (label) {
      if (label.indexOf("xn--") === 0) {
        try { return punycodeDecode(label.slice(4)); } catch (e) { return label; }
      }
      return label;
    }).join(".");
  }

  function isIPv4(host) {
    return /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(host) &&
      host.split(".").every(function (p) { return Number(p) <= 255; });
  }

  function isPrivateIPv4(host) {
    var p = host.split(".").map(Number);
    return p[0] === 10 || p[0] === 127 || (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) || (p[0] === 169 && p[1] === 254);
  }

  function splitDomain(hostname) {
    var labels = hostname.split(".");
    var lastTwo = labels.slice(-2).join(".");
    var suffixLength = MULTI_PART_SUFFIXES.indexOf(lastTwo) !== -1 ? 2 : 1;
    if (labels.length <= suffixLength) {
      return { registrable: hostname, subdomain: "", label: labels[0], tld: labels[labels.length - 1] };
    }
    var registrableLabels = labels.slice(-(suffixLength + 1));
    return {
      registrable: registrableLabels.join("."),
      subdomain: labels.slice(0, labels.length - suffixLength - 1).join("."),
      label: registrableLabels[0],
      tld: labels[labels.length - 1]
    };
  }

  function domainMatches(registrable, officialList) {
    return officialList.some(function (d) { return registrable === d; });
  }

  function defang(url) {
    return url.replace(/^http/i, "hxxp").replace(/\./g, "[.]");
  }

  /* =======================================================================
     Analysis engine
     ======================================================================= */

  /**
   * @param {string} raw - user supplied text
   * @returns {object} result
   *   { ok:false, error } for input that can't be analysed, otherwise
   *   { ok:true, kind:"web"|"non-web", url, display, parts, findings, passed, score, level }
   */
  function analyze(raw) {
    var input = String(raw || "").trim();
    if (!input) return { ok: false, error: "Please enter a web address to check." };
    if (input.length > 2048) return { ok: false, error: "That address is longer than 2,048 characters, which is beyond what LinkSafe checks. Very long links are themselves a warning sign." };
    if (/[\s\u0000-\u001f]/.test(input)) return { ok: false, error: "Web addresses can't contain spaces or line breaks. Please check what you pasted." };

    var findings = [];
    var passed = [];
    function add(severity, id, title, text) { findings.push({ severity: severity, id: id, title: title, text: text }); }
    function pass(title) { passed.push(title); }

    var schemeMatch = /^([a-z][a-z0-9+.\-]*):/i.exec(input);
    var assumedScheme = false;
    var scheme = schemeMatch ? schemeMatch[1].toLowerCase() : "";

    // Things like "example.com:8080" look like a scheme to the regex; treat as host:port.
    if (schemeMatch && !/^(https?|ftp|javascript|data|vbscript|file|mailto|tel|sms|intent|blob|about|chrome|ws|wss)$/.test(scheme) && /^[^/]+\.[^/]+:\d+/.test(input)) {
      schemeMatch = null;
      scheme = "";
    }

    if (schemeMatch && scheme !== "http" && scheme !== "https") {
      var dangerous = ["javascript", "data", "vbscript", "file", "blob", "intent"];
      if (dangerous.indexOf(scheme) !== -1) {
        add("high", "dangerous-scheme", "This is not a normal web address",
          "It starts with \"" + scheme + ":\", which can run code or open content directly on your device instead of visiting a website. Don't open it.");
      } else {
        add("info", "non-web-scheme", "This isn't a website link",
          "It starts with \"" + scheme + ":\", which opens another app (for example email, phone or messaging). Check who it will contact before you use it.");
      }
      return finalize({ ok: true, kind: "non-web", url: input, display: input, parts: { scheme: scheme + ":" }, findings: findings, passed: passed });
    }

    var candidate = input;
    if (!schemeMatch) {
      assumedScheme = true;
      candidate = "https://" + input.replace(/^\/\//, "");
    }

    var url;
    try {
      url = new URL(candidate);
    } catch (e) {
      return { ok: false, error: "This doesn't look like a valid web address. Check for typos or missing parts (for example: example.com/page)." };
    }

    var hostname = url.hostname.toLowerCase().replace(/\.$/, "");
    if (!hostname) return { ok: false, error: "This address doesn't include a website name." };

    var isIPv6 = hostname.charAt(0) === "[";
    var ipv4 = isIPv4(hostname);
    var isIP = isIPv6 || ipv4;

    if (!isIP) {
      var labelsValid = hostname.split(".").every(function (l) { return /^[a-z0-9_]([a-z0-9_-]{0,61}[a-z0-9_])?$/.test(l); });
      var tldValid = /^([a-z]{2,63}|xn--[a-z0-9-]{1,59})$/.test(hostname.split(".").pop());
      if (hostname !== "localhost" && (!labelsValid || hostname.indexOf(".") === -1 || !tldValid)) {
        return { ok: false, error: "\"" + hostname + "\" isn't a complete website name. A full address usually looks like name.com or name.co.in." };
      }
    }

    var domain = isIP ? { registrable: hostname, subdomain: "", label: hostname, tld: "" } : splitDomain(hostname);
    var decodedHost = isIP ? hostname : decodeHostname(hostname);
    var hasPunycode = !isIP && hostname.split(".").some(function (l) { return l.indexOf("xn--") === 0; });
    var fullHref = url.href;
    var path = decodeSafe(url.pathname);
    var lowerHref = fullHref.toLowerCase();

    /* ---- 1. Encryption ---- */
    if (url.protocol === "http:") {
      add("medium", "http", "Connection is not encrypted",
        "The link uses \"http\" rather than \"https\". Information you enter on an unencrypted page can be seen or changed by others on the network. Never enter passwords or payment details on such a page.");
    } else if (assumedScheme) {
      add("info", "assumed-https", "No http or https was included",
        "We checked it as an https address. The link you received may behave differently if it opens over plain http.");
    } else {
      pass("Uses an encrypted (https) connection");
    }

    /* ---- 2. Hidden credentials / @ trick ---- */
    if (url.username || url.password || /^[a-z]+:\/\/[^/?#]*@/i.test(candidate)) {
      add("high", "userinfo", "Contains an \"@\" that disguises the real website",
        "Everything before the \"@\" is ignored by your browser. The link actually opens " + decodedHost + ", even if the start of the address looks like a different site.");
    } else {
      pass("No hidden \"@\" redirection trick");
    }

    /* ---- 3. IP address host ---- */
    if (isIP) {
      if (ipv4 && isPrivateIPv4(hostname)) {
        add("medium", "private-ip", "Points to a device on a local network",
          "This address (" + hostname + ") refers to a device on a home or office network, such as a router, not a public website. Only open it if you were expecting to.");
      } else {
        add("high", "ip-host", "Uses a numeric IP address instead of a website name",
          "Legitimate services almost always use a name like example.com. Numeric addresses are often used to avoid being identified or blocked.");
      }
      var rawHost = (/^[a-z]+:\/\/(?:[^@/?#]*@)?([^/:?#]+)/i.exec(candidate) || [])[1] || "";
      if (ipv4 && rawHost && rawHost.toLowerCase() !== hostname) {
        add("high", "obfuscated-ip", "The IP address is written in a disguised form",
          "The link writes the address as \"" + rawHost + "\", which your browser converts to " + hostname + ". This disguise is rarely used for legitimate reasons.");
      }
    } else {
      pass("Uses a website name rather than a numeric IP address");
    }

    /* ---- 4. Internationalised (lookalike character) domain ---- */
    if (hasPunycode) {
      var nonLatin = /[^\u0000-ɏ]/.test(decodedHost);
      add(nonLatin ? "high" : "medium", "punycode", "Uses international characters that can imitate normal letters",
        "The website name contains special characters. It displays as \"" + decodedHost + "\" but is really \"" + hostname + "\". Scammers use letters from other alphabets that look identical to familiar ones.");
    } else if (!isIP) {
      pass("No lookalike international characters in the website name");
    }

    /* ---- 5. Brand impersonation ---- */
    if (!isIP) {
      var registrable = domain.registrable;
      var tokens = domain.label.split(/[-_]/).filter(Boolean);
      tokens.push(domain.label.replace(/[-_]/g, ""));
      var lookalikeBrand = null;
      var exactInLabel = null;

      Object.keys(BRANDS).forEach(function (brand) {
        if (lookalikeBrand || domainMatches(registrable, BRANDS[brand])) return;
        tokens.forEach(function (token) {
          if (lookalikeBrand || token.length < 3) return;
          if (token === brand) { exactInLabel = exactInLabel || brand; return; }
          var dist = levenshtein(unconfuse(token), brand);
          if (unconfuse(token) === brand || (brand.length >= 5 && dist === 1 && Math.abs(token.length - brand.length) <= 1)) {
            lookalikeBrand = brand;
          }
        });
      });

      if (lookalikeBrand) {
        add("high", "lookalike", "Looks like an imitation of a well-known name",
          "Part of the website name (\"" + domain.label + "\") closely resembles \"" + lookalikeBrand + "\" but is spelled differently. This is a common impersonation technique.");
      }

      var subdomainBrand = null;
      var subLabels = domain.subdomain ? domain.subdomain.split(/[.\-_]/) : [];
      Object.keys(BRANDS).forEach(function (brand) {
        if (subdomainBrand || domainMatches(registrable, BRANDS[brand])) return;
        if (subLabels.indexOf(brand) !== -1) subdomainBrand = brand;
      });
      if (subdomainBrand) {
        add("high", "brand-subdomain", "Mentions a well-known name, but the website belongs to someone else",
          "The address includes \"" + subdomainBrand + "\", but the actual website is " + registrable + ". The part that matters is the name just before the ending (such as .com) — everything to its left can be chosen freely by whoever owns it.");
      } else if (exactInLabel && !lookalikeBrand) {
        add("medium", "brand-in-domain", "Uses a well-known name inside a different website name",
          "The website " + registrable + " includes \"" + exactInLabel + "\" but isn't one of that company's main official addresses we know of. It could be legitimate (for example a reseller) or an imitation — verify independently.");
      }
      if (!lookalikeBrand && !subdomainBrand && !exactInLabel) {
        pass("No imitation of commonly targeted brand names detected");
      }
    }

    /* ---- 6. Link shorteners ---- */
    if (!isIP && SHORTENERS.indexOf(domain.registrable) !== -1 || SHORTENERS.indexOf(hostname) !== -1) {
      add("medium", "shortener", "Shortened link hides the final destination",
        domain.registrable + " is a link-shortening service. The real destination can't be seen from this address. Be extra careful if it came from someone you don't know.");
    }

    /* ---- 7. Domain ending ---- */
    if (!isIP && OFTEN_ABUSED_TLDS.indexOf(domain.tld) !== -1) {
      var tldText = (domain.tld === "zip" || domain.tld === "mov")
        ? "The ending \"." + domain.tld + "\" looks like a file name, which can be used to confuse people into thinking they're opening a file."
        : "Website names ending in \"." + domain.tld + "\" are often reported in scam and spam campaigns. Many legitimate sites use it too, so treat this as one clue rather than proof.";
      add("low", "tld", "Uses a domain ending often seen in abuse reports", tldText);
    }

    /* ---- 8. Structure: subdomains, length, hyphens ---- */
    if (!isIP) {
      var subCount = domain.subdomain ? domain.subdomain.split(".").length : 0;
      if (subCount >= 3) {
        add("medium", "deep-subdomains", "Has an unusually long chain of sub-names",
          "The website name has " + subCount + " extra parts before " + domain.registrable + ". Long chains are often used to push the real website name out of view on small screens.");
      }
      var hyphens = (domain.label.match(/-/g) || []).length;
      if (hyphens >= 2 && domain.label.indexOf("xn--") !== 0) {
        add("low", "hyphens", "Website name contains several hyphens",
          "Names like \"" + domain.label + "\" with several hyphens are sometimes built to look official (for example \"secure-account-update\").");
      }
      if (hostname.length > 50) {
        add("low", "long-host", "Website name is unusually long",
          "Long website names make it harder to see who really owns the site.");
      }
      if (hostname.indexOf("_") !== -1) {
        add("low", "underscore", "Website name contains an underscore",
          "Underscores are unusual in public website names.");
      }
    }
    if (fullHref.length > 200) {
      add("low", "long-url", "The full address is very long",
        "Very long links can hide important parts. Look carefully at the website name rather than the whole address.");
    }

    /* ---- 9. Port ---- */
    if (url.port) {
      add("medium", "port", "Uses an unusual connection port (" + url.port + ")",
        "Everyday websites rarely include a port number. It may be a test server, a device, or an attempt to avoid security filters.");
    } else {
      pass("Uses a standard connection port");
    }

    /* ---- 10. Sensitive wording ---- */
    var labelWords = [];
    var subWords = [];
    var pathWords = [];
    var officialDomain = !isIP && Object.keys(BRANDS).some(function (b) { return domainMatches(domain.registrable, BRANDS[b]); });
    SENSITIVE_WORDS.forEach(function (w) {
      if (!isIP && domain.label.indexOf(w) !== -1) labelWords.push(w);
      else if (!isIP && domain.subdomain.indexOf(w) !== -1) subWords.push(w);
      else if ((path + url.search).toLowerCase().indexOf(w) !== -1) pathWords.push(w);
    });
    if (labelWords.length && !officialDomain) {
      add("medium", "words-host", "Website name uses pressure or account-related words",
        "The name includes \"" + labelWords.slice(0, 3).join("\", \"") + "\". Genuine companies rarely put words like these in their main website name; scam sites often do to look official.");
    } else if (subWords.length && !officialDomain) {
      add("low", "words-sub", "Sub-name uses account-related words",
        "The address starts with \"" + subWords.slice(0, 3).join("\", \"") + "\". That's common for real sign-in pages, but only meaningful if " + domain.registrable + " is a website you trust.");
    } else if (pathWords.length >= 2 && !officialDomain) {
      add("low", "words-path", "Page address mentions accounts, payments or verification",
        "The address includes \"" + pathWords.slice(0, 3).join("\", \"") + "\". This is normal for real sign-in pages, so make sure the website name itself is one you trust before entering details.");
    }

    /* ---- 11. Direct downloads ---- */
    var lastSegment = path.split("/").pop() || "";
    var extMatch = /\.([a-z0-9]{1,5})$/i.exec(lastSegment);
    if (extMatch && RISKY_EXTENSIONS.indexOf(extMatch[1].toLowerCase()) !== -1) {
      var ext = extMatch[1].toLowerCase();
      add(ext === "apk" || ext === "exe" || ext === "msi" || ext === "scr" ? "high" : "medium", "download",
        "Downloads a file (" + lastSegment + ")",
        "This link appears to download a ." + ext + " file directly. Apps and archives from unexpected links can contain harmful software. Install apps only from official app stores.");
    }
    if (/\.(pdf|docx?|xlsx?|jpe?g|png)\.(exe|scr|apk|js|bat|cmd)$/i.test(lastSegment)) {
      add("high", "double-ext", "File name uses a disguised double extension",
        "\"" + lastSegment + "\" is made to look like a document or photo but is actually a program.");
    }

    /* ---- 12. Embedded redirects ---- */
    var embedded = false;
    url.searchParams.forEach(function (value) {
      if (/^(https?:)?\/\//i.test(value) || /^https?%3a/i.test(value)) embedded = true;
    });
    if (embedded || /https?(:|%3a)(\/|%2f){2}/i.test(url.pathname)) {
      add("medium", "redirect", "Contains another web address inside it",
        "The link carries a second address that it may forward you to. Redirects are used by many legitimate sites, but also to disguise a final destination.");
    }

    /* ---- 13. Heavy encoding ---- */
    var encodedCount = (lowerHref.match(/%[0-9a-f]{2}/g) || []).length;
    if (encodedCount > 12) {
      add("low", "encoding", "Contains a lot of encoded characters",
        "Parts of the address are written as codes (like %2F). Heavy encoding can be used to hide what a link really contains.");
    }

    var parts = {
      scheme: url.protocol.replace(":", ""),
      hostname: hostname,
      displayHost: decodedHost,
      registrable: domain.registrable,
      subdomain: domain.subdomain,
      port: url.port,
      path: url.pathname,
      queryCount: Array.from(url.searchParams.keys()).length,
      fragment: url.hash ? url.hash.slice(1) : ""
    };

    return finalize({
      ok: true,
      kind: "web",
      url: fullHref,
      display: assumedScheme ? input : fullHref,
      defanged: defang(fullHref),
      parts: parts,
      findings: findings,
      passed: passed
    });
  }

  function decodeSafe(text) {
    try { return decodeURIComponent(text); } catch (e) { return text; }
  }

  function finalize(result) {
    var score = 0;
    var hasHigh = false;
    result.findings.forEach(function (f) {
      score += SEVERITY_WEIGHT[f.severity] || 0;
      if (f.severity === "high") hasHigh = true;
    });
    var order = { high: 0, medium: 1, low: 2, info: 3 };
    result.findings.sort(function (a, b) { return order[a.severity] - order[b.severity]; });
    result.score = score;
    result.level = hasHigh || score >= 5 ? "high" : score >= 2 ? "medium" : "low";
    return result;
  }

  window.LinkSafe = { analyze: analyze, defang: defang };

  /* =======================================================================
     User interface
     ======================================================================= */

  var root = document.querySelector("[data-linksafe]");
  if (!root || !window.PYNEK) return;

  var P = window.PYNEK;
  var el = P.el;
  var icon = P.icon;

  var form = document.getElementById("ls-form");
  var input = document.getElementById("ls-url");
  var inputError = document.getElementById("ls-url-error");
  var resultsBox = document.getElementById("ls-results");
  var live = document.getElementById("ls-live");
  var lastResult = null;

  function announce(text) {
    if (!live) return;
    live.textContent = "";
    setTimeout(function () { live.textContent = text; }, 50);
  }

  var SUMMARY = {
    high: {
      title: "Several warning signs found — be very careful",
      text: "Our local checks found strong signs this link may be misleading or harmful. We recommend not opening it, especially if it asks you to log in, pay or download something.",
      icon: "alert-triangle"
    },
    medium: {
      title: "Some warning signs found",
      text: "A few characteristics of this link deserve a closer look. Read the points below and verify the sender before you open it.",
      icon: "alert-circle"
    },
    low: {
      title: "No common warning signs found in local checks",
      text: "That doesn't mean the link is safe. Local checks can't see a website's content or reputation, and dangerous sites can have perfectly normal-looking addresses. Only continue if you trust where the link came from.",
      icon: "info"
    }
  };

  var SEVERITY_LABEL = { high: "High concern", medium: "Worth checking", low: "Minor signal", info: "Note" };
  var SEVERITY_BADGE = { high: "badge--risk", medium: "badge--warn", low: "badge--neutral", info: "badge--neutral" };
  var SEVERITY_ICON = { high: "alert-triangle", medium: "alert-circle", low: "info", info: "info" };

  function render(result) {
    P.clear(resultsBox);
    lastResult = result;

    if (!result.ok) {
      setFieldError(result.error);
      announce(result.error);
      return;
    }
    setFieldError("");

    var summary = SUMMARY[result.level];
    var wrap = el("div", { className: "result fade-in" });

    wrap.appendChild(el("div", { className: "result-summary result-summary--" + result.level }, [
      el("div", { className: "result-summary__icon" }, [icon(summary.icon)]),
      el("div", null, [
        el("span", { className: "badge badge--navy", text: "Preliminary local analysis" }),
        el("h3", { text: summary.title, style: null }),
        el("p", { text: summary.text })
      ])
    ]));

    // Checked address
    var checked = el("div", { className: "result-section" }, [
      el("h4", null, [icon("link"), "Address checked"]),
      el("p", { className: "defanged", text: result.kind === "web" ? result.defanged : result.display }),
      el("p", { className: "hint", text: result.kind === "web" ? "Shown in a \"defanged\" form (hxxp and [.]) so it can't be opened by accident." : "" })
    ]);
    wrap.appendChild(checked);

    // Findings
    if (result.findings.length) {
      var list = el("ul", { className: "finding-list" });
      result.findings.forEach(function (f) {
        list.appendChild(el("li", null, [
          el("div", { className: "finding finding--" + f.severity }, [
            icon(SEVERITY_ICON[f.severity], "finding__icon"),
            el("div", null, [
              el("p", { className: "finding__title" }, [
                f.title,
                el("span", { className: "badge " + SEVERITY_BADGE[f.severity], text: SEVERITY_LABEL[f.severity] })
              ]),
              el("p", { className: "finding__text", text: f.text })
            ])
          ])
        ]));
      });
      wrap.appendChild(el("div", { className: "result-section" }, [
        el("h4", null, [icon("alert-circle"), "What we noticed (" + result.findings.length + ")"]),
        list
      ]));
    }

    // Passed
    if (result.passed.length) {
      var passList = el("ul", { className: "checklist" });
      result.passed.forEach(function (p) {
        passList.appendChild(el("li", null, [icon("check-circle"), el("span", { text: p })]));
      });
      wrap.appendChild(el("div", { className: "result-section" }, [
        el("h4", null, [icon("check"), "Checks without concerns"]),
        passList
      ]));
    }

    // Structure
    if (result.kind === "web") {
      var p = result.parts;
      var dl = el("dl", { className: "kv-list" });
      function row(label, value, plain) {
        dl.appendChild(el("dt", { text: label }));
        dl.appendChild(el("dd", { className: plain ? "plain" : null, text: value }));
      }
      row("Website that will open", p.registrable);
      if (p.displayHost !== p.hostname) row("Displays as", p.displayHost);
      row("Full website name", p.hostname);
      row("Sub-name(s)", p.subdomain || "None", !p.subdomain);
      row("Connection", p.scheme === "https" ? "https (encrypted)" : "http (not encrypted)", true);
      if (p.port) row("Port", p.port);
      row("Page path", p.path || "/");
      row("Query parameters", String(p.queryCount), true);
      if (p.fragment) row("Fragment", p.fragment);
      wrap.appendChild(el("div", { className: "result-section" }, [
        el("h4", null, [icon("layers"), "How this address is built"]),
        el("div", { className: "panel panel--muted" }, [dl]),
        el("p", { className: "hint mt-6", text: "Tip: the \"website that will open\" is what matters most. Ask yourself whether it's the organisation you expect." })
      ]));
    }

    // Reputation
    wrap.appendChild(renderReputationSection(result));

    // Next steps
    wrap.appendChild(el("div", { className: "result-section" }, [
      el("h4", null, [icon("compass"), "Sensible next steps"]),
      el("ul", { className: "checklist checklist--info" }, [
        stepItem("If a message pressures you to act quickly, pause. Urgency is a common scam tactic."),
        stepItem("Instead of clicking, open the official app or type the company's address yourself."),
        stepItem("Never enter passwords, one-time codes (OTPs) or card details after following an unexpected link."),
        stepItem("If you already entered details, change your password and contact your bank or the service directly.")
      ])
    ]));

    resultsBox.appendChild(wrap);
    announce(summary.title + ". " + result.findings.length + " points noted. This is a preliminary local analysis.");
    // Move focus to the results heading for keyboard and screen reader users.
    var heading = wrap.querySelector("h3");
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.focus({ preventScroll: true });
      wrap.scrollIntoView({ behavior: P.prefersReducedMotion() ? "auto" : "smooth", block: "nearest" });
    }
  }

  function stepItem(text) {
    return el("li", null, [icon("check-circle"), el("span", { text: text })]);
  }

  function renderReputationSection(result) {
    var endpoint = (P.config().linkReputationEndpoint || "").trim();
    var section = el("div", { className: "result-section" }, [
      el("h4", null, [icon("globe"), "External reputation check"])
    ]);

    if (result.kind !== "web") {
      section.appendChild(el("div", { className: "callout callout--neutral" }, [
        icon("info"),
        el("p", { text: "Reputation checks apply to website links only." })
      ]));
      return section;
    }

    if (!endpoint) {
      section.appendChild(el("div", { className: "callout callout--neutral" }, [
        icon("info"),
        el("div", null, [
          el("p", null, [el("strong", { text: "Not connected. " }), "LinkSafe isn't currently connected to an external reputation service, so no reputation verdict is shown."]),
          el("p", { text: "The results above come only from analysing the structure of the address on your device. They don't tell you whether this website is known to be harmful." })
        ])
      ]));
      return section;
    }

    var out = el("div", { "aria-live": "polite" });
    var btn = el("button", { type: "button", className: "btn btn--secondary btn--sm" }, [icon("globe"), "Run external reputation check"]);
    section.appendChild(el("div", { className: "panel" }, [
      el("p", { className: "hint", text: "This sends only the web address above to PYNEK Pro's server, which asks a third-party reputation service about it. Nothing else is sent. See our Privacy Policy for details." }),
      el("div", { className: "btn-row mt-6" }, [btn]),
      out
    ]));

    btn.addEventListener("click", function () { runReputation(result.url, endpoint, btn, out); });
    return section;
  }

  var VERDICTS = {
    no_known_threats: { cls: "callout--ok", icon: "check-circle", title: "No known threats reported", text: "The reputation service has no current reports about this address. New harmful sites appear daily, so continue to use judgement." },
    suspicious: { cls: "callout--warn", icon: "alert-circle", title: "Reported as suspicious", text: "The reputation service has flagged this address as suspicious. We recommend not opening it." },
    malicious: { cls: "callout--risk", icon: "alert-triangle", title: "Reported as harmful", text: "The reputation service reports this address as harmful. Do not open it." },
    unknown: { cls: "callout--neutral", icon: "info", title: "No reputation information available", text: "The service didn't have enough information about this address." }
  };

  function runReputation(url, endpoint, btn, out) {
    P.clear(out);
    btn.disabled = true;
    var spinner = el("span", { className: "spinner", "aria-hidden": "true" });
    var loading = el("p", { className: "hint mt-6" }, [spinner, " Checking with the reputation service…"]);
    out.appendChild(loading);

    P.fetchWithTimeout(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ url: url }),
      credentials: "same-origin"
    }, P.config().requestTimeoutMs).then(function (res) {
      if (!res.ok) throw new Error("status " + res.status);
      return res.json();
    }).then(function (data) {
      P.clear(out);
      var key = data && typeof data.verdict === "string" && VERDICTS.hasOwnProperty(data.verdict) ? data.verdict : null;
      if (!key) throw new Error("unexpected response");
      var v = VERDICTS[key];
      var body = [el("p", null, [el("strong", { text: v.title + ". " }), v.text])];
      var meta = [];
      if (data.provider && typeof data.provider === "string") meta.push("Source: " + data.provider.slice(0, 80));
      if (data.checkedAt && !isNaN(Date.parse(data.checkedAt))) meta.push("Checked: " + new Date(data.checkedAt).toLocaleString());
      if (meta.length) body.push(el("p", { className: "hint", text: meta.join(" · ") }));
      if (Array.isArray(data.details)) {
        var ul = el("ul");
        data.details.slice(0, 6).forEach(function (d) { if (typeof d === "string") ul.appendChild(el("li", { text: d.slice(0, 240) })); });
        if (ul.childNodes.length) body.push(ul);
      }
      out.appendChild(el("div", { className: "callout mt-6 " + v.cls }, [icon(v.icon), el("div", null, body)]));
    }).catch(function (err) {
      P.clear(out);
      var timedOut = err && err.name === "AbortError";
      out.appendChild(el("div", { className: "callout callout--warn mt-6" }, [
        icon("alert-circle"),
        el("p", { text: timedOut
          ? "The reputation service took too long to respond. No reputation result is available — please try again later."
          : "We couldn't complete the external reputation check, so no reputation result is available. The local analysis above is unaffected." })
      ]));
    }).finally(function () {
      btn.disabled = false;
    });
  }

  function setFieldError(message) {
    if (!inputError) return;
    inputError.textContent = message || "";
    if (message) input.setAttribute("aria-invalid", "true");
    else input.removeAttribute("aria-invalid");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    render(analyze(input.value));
  });

  input.addEventListener("input", function () {
    if (input.getAttribute("aria-invalid") === "true") setFieldError("");
  });

  Array.prototype.forEach.call(root.querySelectorAll("[data-example]"), function (btn) {
    btn.addEventListener("click", function () {
      input.value = btn.getAttribute("data-example");
      selectTab("ls-tab-url");
      render(analyze(input.value));
    });
  });

  var clearBtn = document.getElementById("ls-clear");
  if (clearBtn) {
    clearBtn.addEventListener("click", function () {
      input.value = "";
      setFieldError("");
      P.clear(resultsBox);
      lastResult = null;
      input.focus();
    });
  }

  /* ---------------- Tabs ---------------- */
  var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
  function selectTab(id) {
    tabs.forEach(function (tab) {
      var selected = tab.id === id;
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
      var panel = document.getElementById(tab.getAttribute("aria-controls"));
      if (panel) panel.hidden = !selected;
    });
    if (id !== "ls-tab-qr") stopCamera();
  }
  tabs.forEach(function (tab, index) {
    tab.addEventListener("click", function () { selectTab(tab.id); });
    tab.addEventListener("keydown", function (e) {
      var next = null;
      if (e.key === "ArrowRight") next = tabs[(index + 1) % tabs.length];
      else if (e.key === "ArrowLeft") next = tabs[(index - 1 + tabs.length) % tabs.length];
      else if (e.key === "Home") next = tabs[0];
      else if (e.key === "End") next = tabs[tabs.length - 1];
      if (next) {
        e.preventDefault();
        selectTab(next.id);
        next.focus();
      }
    });
  });

  /* ---------------- QR scanning ---------------- */
  var qrSupport = document.getElementById("ls-qr-support");
  var qrControls = document.getElementById("ls-qr-controls");
  var startBtn = document.getElementById("ls-camera-start");
  var stopBtn = document.getElementById("ls-camera-stop");
  var fileInput = document.getElementById("ls-qr-file");
  var viewport = document.getElementById("ls-viewport");
  var video = document.getElementById("ls-video");
  var qrStatus = document.getElementById("ls-qr-status");
  var detector = null;
  var stream = null;
  var scanTimer = null;

  function setQrStatus(kind, text) {
    if (!qrStatus) return;
    P.clear(qrStatus);
    if (!text) return;
    var map = { info: ["callout--neutral", "info"], ok: ["callout--ok", "check-circle"], warn: ["callout--warn", "alert-circle"], error: ["callout--risk", "alert-triangle"] };
    var m = map[kind] || map.info;
    qrStatus.appendChild(el("div", { className: "callout " + m[0] }, [icon(m[1]), el("p", { text: text })]));
  }

  function initQr() {
    if (!qrSupport) return Promise.resolve(false);
    if (!("BarcodeDetector" in window)) return Promise.resolve(false);
    var formatsPromise = typeof window.BarcodeDetector.getSupportedFormats === "function"
      ? window.BarcodeDetector.getSupportedFormats()
      : Promise.resolve(["qr_code"]);
    return formatsPromise.then(function (formats) {
      if (formats.indexOf("qr_code") === -1) return false;
      detector = new window.BarcodeDetector({ formats: ["qr_code"] });
      return true;
    }).catch(function () { return false; });
  }

  initQr().then(function (supported) {
    if (!qrSupport) return;
    P.clear(qrSupport);
    if (supported) {
      qrSupport.appendChild(el("div", { className: "callout callout--ok" }, [
        icon("check-circle"),
        el("p", { text: "Your browser supports built-in QR reading. Scanning happens on this device — camera images and photos are not uploaded." })
      ]));
      if (qrControls) qrControls.hidden = false;
      var cameraAvailable = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia) && window.isSecureContext;
      if (!cameraAvailable && startBtn) {
        startBtn.disabled = true;
        setQrStatus("info", "Live camera scanning needs a secure (https) connection and camera support. You can still choose a photo or screenshot of a QR code.");
      }
    } else {
      qrSupport.appendChild(el("div", { className: "callout callout--warn" }, [
        icon("alert-circle"),
        el("div", null, [
          el("p", null, [el("strong", { text: "QR reading isn't available in this browser. " }), "Some browsers (for example many desktop browsers, Firefox and Safari) don't yet include a built-in QR reader."]),
          el("p", { text: "Alternative: most phone camera apps show the link inside a QR code before opening it. Copy or type that link into the \"Check a link\" tab instead — without opening it first." })
        ])
      ]));
      if (qrControls) qrControls.hidden = true;
    }
  });

  function handleQrValue(raw) {
    var value = String(raw || "").trim();
    if (!value) {
      setQrStatus("warn", "The QR code was read, but it was empty.");
      return;
    }
    var looksLikeUrl = /^(https?:\/\/|www\.)/i.test(value) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(value);
    var otherScheme = /^[a-z][a-z0-9+.\-]*:/i.test(value) && !/^https?:/i.test(value);
    if (looksLikeUrl || otherScheme) {
      setQrStatus("ok", "QR code read. Its destination has been checked below — it has not been opened.");
      input.value = value.slice(0, 2048);
      render(analyze(value));
    } else {
      setQrStatus("info", "This QR code contains text rather than a web link: \"" + value.slice(0, 300) + (value.length > 300 ? "…" : "") + "\"");
      P.clear(resultsBox);
    }
  }

  function stopCamera() {
    if (scanTimer) { clearTimeout(scanTimer); scanTimer = null; }
    if (stream) {
      stream.getTracks().forEach(function (t) { t.stop(); });
      stream = null;
    }
    if (video) video.srcObject = null;
    if (viewport) viewport.hidden = true;
    if (startBtn) startBtn.hidden = false;
    if (stopBtn) stopBtn.hidden = true;
  }

  function scanLoop() {
    if (!stream || !detector) return;
    if (video.readyState < 2) {
      scanTimer = setTimeout(scanLoop, 200);
      return;
    }
    detector.detect(video).then(function (codes) {
      if (!stream) return;
      if (codes && codes.length) {
        var value = codes[0].rawValue;
        stopCamera();
        handleQrValue(value);
      } else {
        scanTimer = setTimeout(scanLoop, 250);
      }
    }).catch(function () {
      scanTimer = setTimeout(scanLoop, 500);
    });
  }

  if (startBtn) {
    startBtn.addEventListener("click", function () {
      if (!detector) return;
      setQrStatus("info", "Requesting camera access…");
      navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false })
        .then(function (s) {
          stream = s;
          video.srcObject = s;
          video.setAttribute("playsinline", "");
          video.muted = true;
          return video.play();
        })
        .then(function () {
          viewport.hidden = false;
          startBtn.hidden = true;
          stopBtn.hidden = false;
          stopBtn.focus();
          setQrStatus("info", "Point your camera at a QR code. We'll check its link without opening it.");
          scanLoop();
        })
        .catch(function (err) {
          stopCamera();
          var denied = err && (err.name === "NotAllowedError" || err.name === "SecurityError");
          setQrStatus("error", denied
            ? "Camera access was blocked. You can allow it in your browser settings, or choose a photo of the QR code instead."
            : "We couldn't start the camera on this device. Try choosing a photo or screenshot of the QR code instead.");
        });
    });
  }

  if (stopBtn) {
    stopBtn.addEventListener("click", function () {
      stopCamera();
      setQrStatus("info", "Camera stopped.");
      startBtn.focus();
    });
  }

  if (fileInput) {
    fileInput.addEventListener("change", function () {
      var file = fileInput.files && fileInput.files[0];
      fileInput.value = "";
      if (!file || !detector) return;
      if (!/^image\//.test(file.type)) {
        setQrStatus("error", "Please choose an image file (for example a screenshot or photo of a QR code).");
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        setQrStatus("error", "That image is larger than 20 MB. Please choose a smaller image or a screenshot.");
        return;
      }
      setQrStatus("info", "Reading QR code from your image (on this device)…");
      createImageBitmap(file).then(function (bitmap) {
        return detector.detect(bitmap).finally(function () { if (bitmap.close) bitmap.close(); });
      }).then(function (codes) {
        if (codes && codes.length) handleQrValue(codes[0].rawValue);
        else setQrStatus("warn", "We couldn't find a QR code in that image. Try a sharper, closer image where the whole code is visible.");
      }).catch(function () {
        setQrStatus("error", "We couldn't read that image. Try a different image format, such as JPEG or PNG.");
      });
    });
  }

  document.addEventListener("visibilitychange", function () {
    if (document.hidden && stream) {
      stopCamera();
      setQrStatus("info", "Camera stopped because the page was hidden.");
    }
  });
  window.addEventListener("pagehide", stopCamera);

  // Allow deep links like linksafe.html#scan to open the QR tab.
  if (window.location.hash === "#scan") selectTab("ls-tab-qr");
})();

# PYNEK Pro — Personal Digital Protection Ecosystem

**Your Digital Life. Your Data. Your Control.**

This is the consumer website and product platform of **PYNEK Pro**, the digital protection brand of PYNEK Technologies Pvt. Ltd. It covers four divisions:

- cybersecurity software
- personal data protection and encryption
- security hardware
- membership and newsletter

The site is built with plain **HTML5, CSS3 and vanilla JavaScript (ES6+)**. It needs no framework, build step or third-party requests, and runs on any static host.

> **Further documentation**
> - [`docs/BACKEND-INTEGRATION.md`](docs/BACKEND-INTEGRATION.md): API contracts for the newsletter, forms, reputation checks, commerce, accounts and licences.
> - [`docs/QA-REPORT.md`](docs/QA-REPORT.md): quality assurance results.

---

## 1. What's included

### Pages (46)

| Area | Files |
| --- | --- |
| Core | `index.html`, `products.html` (catalogue), `software.html`, `hardware.html`, `membership.html`, `newsletter.html`, `knowledge-hub.html`, `how-it-works.html`, `about.html`, `contact.html`, `support.html`, `privacy-policy.html`, `terms.html`, `404.html` |
| Software and data protection (`products/`) | `linksafe`, `photosafe`, `cybercheck`, `scamcheck`, `digital-footprint`, `cyber-health-check`, `filesafe`, `personal-file-vault`, `encryption-tools`, `secure-wallet`, `home-cloud` |
| Hardware (`hardware/`) | `security-keys`, `usb-data-blockers`, `encrypted-drives`, `privacy-accessories` |
| Knowledge Hub (`articles/`) | 16 original sample articles across 9 categories, plus `article-template.html` |

Every product page follows the same 12-part template:

1. Introduction
2. Problem
3. Solution
4. Features
5. Specifications
6. Illustrations
7. How it works
8. Compatibility
9. Pricing and availability
10. FAQs
11. Privacy and security
12. Call to action

Each page also carries a newsletter signup.

### Product status (honest by design)

| Status | Products | What works today |
| --- | --- | --- |
| **Available** | LinkSafe, PhotoSafe, CyberCheck | Fully working, free, in-browser tools |
| **Early Access** | ScamCheck India, Digital Footprint Checker, Personal Cyber Health Check | Working and free; still being refined |
| **In Development** | FileSafe, Personal File Vault, Encryption Tools, Secure Wallet, Home Cloud | Concept pages with "Get notified" forms. FileSafe includes a working **File Integrity Checker (SHA-256) preview** |
| **Coming Soon** | Security Keys, USB Data Blockers, Encrypted USB Drives, Privacy Accessories | Educational pages and setup guides. **No products, specifications, prices or stock are listed** |

QR and link scam detection is built into LinkSafe rather than duplicated as a separate product. ScamCheck India reuses the LinkSafe engine for links found inside messages.

### Working features

- **LinkSafe:** 15+ local URL checks. It reads QR codes with the browser's `BarcodeDetector` and falls back to manual entry. There is a reputation-check hook, and it never shows a fabricated verdict.
- **PhotoSafe:** inspects EXIF/GPS, XMP, IPTC and PNG/WebP metadata, removes it by re-encoding the image, verifies the output, then offers the download. Photos never leave the device.
- **CyberCheck:** a 16-question assessment that produces a score, an area breakdown and prioritised recommendations.
- **ScamCheck India:** checks a message for 13 indicator types and 8 named Indian scam patterns, then gives reporting guidance (1930, cybercrime.gov.in, Sanchar Saathi / Chakshu). It is clearly labelled as education, not verified fraud detection.
- **Digital Footprint Checker and Cyber Health Check:** prioritised checklists with weighted progress and a downloadable action plan.
- **FileSafe preview:** calculates SHA-256 via Web Crypto and compares it against a published checksum.
- **Catalogue:** search, filters by division, category and status, a comparison of up to 3 products, and a wishlist stored in the browser only. Filters are reflected in the URL so results can be shared.
- **Newsletter:**
  - subscribe forms on the homepage, Knowledge Hub, product pages, footer and the dedicated page
  - topic preferences and a free/premium edition choice (premium is disabled until enabled in config)
  - double opt-in confirmation, token-based unsubscribe and a preferences request
  - a consent record sent with every subscription, and a newsletter archive
- **Forms:** contact, support (pre-selects the product from `?product=`), product interest and membership interest. All have client-side validation, a honeypot field and honest "not connected" messages.
- **Membership:** Free, Plus and Family plans. Pricing and status come from `assets/js/membership.js`, and no prices are invented.

---

## 2. Editable configuration (no HTML changes needed)

| File | What you edit |
| --- | --- |
| `assets/js/config.js` | All backend endpoints, newsletter settings, commerce switch and contact emails. **Public values only, no secrets.** |
| `assets/js/products.js` | Product status, pricing, purchasability, SKU and inventory, hardware items, bundles. Status badges and prices update on every page at runtime. |
| `assets/js/membership.js` | Membership plan status and pricing |
| `assets/js/newsletter.js` (`ARCHIVE`) | Published newsletter issues |

Pages also contain the build-time status text as a fallback for visitors without JavaScript. When you change a status permanently, update the visible HTML text too, or regenerate it. Search for `data-product-status="<id>"`.

---

## 3. Run locally

All links are relative, so you can also open `index.html` directly. A local server is still recommended: camera access and Web Crypto need `localhost` or HTTPS.

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>.

---

## 4. Project structure

```
├── *.html                      core pages (see table above)
├── products/  hardware/  articles/
├── assets/
│   ├── css/  variables.css · style.css · components.css · products.css · responsive.css · animations.css
│   ├── js/   config.js · main.js · navigation.js · interactions.js · newsletter.js · forms.js
│   │         products.js · catalogue.js · membership.js
│   │         linksafe.js · photosafe.js · cybercheck.js · scamcheck.js · checklist.js · filesafe.js
│   ├── images/  og-image.png · products/*.svg · categories/*.svg
│   ├── icons/   favicon + app icons
│   └── fonts/   Inter, Plus Jakarta Sans (self-hosted, SIL OFL)
├── docs/       BACKEND-INTEGRATION.md · QA-REPORT.md
├── sitemap.xml · robots.txt · site.webmanifest · favicon.ico
├── _headers (Netlify/Cloudflare) · .htaccess (Apache)
└── README.md
```

These are extensions to the brief's folder structure:

- `config.js` centralises endpoints.
- The tool scripts (`scamcheck.js`, `checklist.js`, `filesafe.js` and the existing ones) keep each tool modular.
- `docs/` holds the integration and QA documents.
- `learn.html` is replaced by `knowledge-hub.html`.

Scripts load with `defer`. Each page loads the shared core plus only the tool scripts it needs.

---

## 5. Before launch checklist

1. **Domain.** Canonical URLs, Open Graph tags, the sitemap and structured data use `https://pynekpro.com`. If your domain differs, run:
   ```bash
   grep -rl "https://pynekpro.com" . --exclude-dir=.git | xargs sed -i 's#https://pynekpro.com#https://your-domain.example#g'
   ```
   **404 page base path.** `404.html` can be served at any URL depth, so it uses root-absolute links. They currently point to `/pynekpro/` for the GitHub Pages project site. When you serve the site from the root of your own domain, change them to `/`:
   ```bash
   sed -i 's#"/pynekpro/#"/#g' 404.html
   ```
2. **Mailboxes.** `hello@`, `support@` and `privacy@pynekpro.com` must exist, or be replaced in the HTML and `config.js`.
3. **Legal review.** Have qualified counsel review `privacy-policy.html` and `terms.html`.
4. **Statuses.** Confirm every product status in `products.js` reflects reality.
5. **Articles.** The 16 articles are original sample content, marked "pending editorial review". After review, remove the notice strips.
6. **Backends.** Connect the newsletter, forms and, optionally, the LinkSafe reputation check (see `docs/BACKEND-INTEGRATION.md`). Update the Privacy Policy to name any provider before enabling it.
7. **Imagery.** Product images are abstract SVG illustrations. Replace them with real product photography once physical products exist.
8. **HTTPS.** HTTPS is required for camera QR scanning and the FileSafe preview.

---

## 6. Deployment

The site is fully static: upload the repository contents, excluding `.git` and `docs/` if you prefer.

- **Netlify or Cloudflare Pages:** use the repository root as the publish directory, with no build command. `_headers` applies the security and cache headers.
- **Apache or cPanel:** `.htaccess` sets the HTTPS redirect, CSP and security headers, caching, compression and the 404 page.
- **nginx:** copy the headers from `_headers` into your `server` block and add `error_page 404 /404.html;`.
- **GitHub Pages:** works, but can't set security headers. Prefer a host that can. The project site lives at `https://<user>.github.io/pynekpro/`, and `404.html` is already configured for that subfolder. If a merge doesn't trigger a new deployment (check **Actions → pages build and deployment**), go to **Settings → Pages**, switch the branch to *None*, save, then switch back to `main` and `/ (root)` and save again.

**Content-Security-Policy.** The site uses no inline scripts and no inline style attributes, so it runs under a strict policy:

```
default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
```

If your APIs live on another origin, add that origin to `connect-src`.

**Caching.** Every CSS and JS link carries a content-hash version (for example `style.css?v=28a13a04`). When a file changes, its URL changes, so browsers never combine new HTML with old cached styles or scripts. If you edit a CSS or JS file by hand, update its `?v=` value in the HTML (any new value works).

---

## 7. Commerce and accounts: deliberately inactive

- There is **no cart, checkout, payment or account system**.
- `PYNEK.commerce` (in `catalogue.js`) is an integration point that only appears when all of these are true: `config.commerce.enabled === true`, `cartEndpoint` is set, the product's `purchasable === true`, its status is `available`, and its price has a numeric amount.
- Until then, product pages offer **"Get notified"** and **"Request information"** forms only.
- See `docs/BACKEND-INTEGRATION.md` for the inventory, shipping, payments, orders, returns, accounts, subscriptions, activation and licence integration points.

---

## 8. Adding content

**A new product.**

1. Add it to `assets/js/products.js` with its status, category and price.
2. Create its page from an existing product page.
3. Add it to the navigation menus and footer.
4. Add it to `sitemap.xml`.

The catalogue picks it up automatically.

**A hardware SKU.**

- Add it to `hardwareItems` in `products.js` with manufacturer-verified specifications only.
- Bundles stay `concept` until every item in them is in stock.

**An article.**

1. Copy `articles/article-template.html`.
2. Add a card to `knowledge-hub.html` with `data-category` set to one of the 9 category keys and `data-search` set to keywords.
3. Add the article to `sitemap.xml`.

**A newsletter issue.** Add it to `ARCHIVE` in `newsletter.js`.

---

## 9. Security and privacy summary

- No secrets in frontend code. All DOM output uses `textContent` and `createElement`; there is no `innerHTML` for untrusted data.
- Inputs are validated: URL length and characters, image type, size and pixel count, a 1 GB file limit, form field rules, and the token format for newsletter links.
- **Tools that process on the device:** PhotoSafe, CyberCheck, ScamCheck India, both checklists, the FileSafe preview, and LinkSafe's local analysis. None of them makes network requests with user content.
- **What can go to servers:** only data the user submits through forms, plus the LinkSafe reputation check when it is connected and explicitly requested.
- The wishlist is the only use of `localStorage`, and it is disclosed in the catalogue and the Privacy Policy. There are no cookies, analytics or third-party requests.

---

## 10. Browser support

The site supports current Chrome, Edge, Firefox and Safari on desktop and mobile.

- QR reading needs `BarcodeDetector` (Chromium on Android, macOS and ChromeOS). Other browsers get a clear explanation and an alternative.
- WebP output depends on whether the browser can encode it. If it can't, PhotoSafe saves PNG instead and says so.
- HEIC isn't decodable in most browsers, and PhotoSafe explains how to convert.
- `prefers-reduced-motion` is respected. Content is visible without JavaScript, and the tools show a `<noscript>` notice.

© PYNEK Technologies Pvt. Ltd.

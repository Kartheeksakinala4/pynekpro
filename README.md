# PYNEK Pro — Website

**Your Digital Life. Better Protected.**

The consumer-facing website and in-browser tools of **PYNEK Pro**, the personal digital safety platform of PYNEK Technologies Pvt. Ltd.

Built with plain **HTML5, CSS3 and vanilla JavaScript (ES6+)**. It needs no frameworks, build step, package manager or third-party requests, and runs on any static host.

---

## Contents

- [What's included](#whats-included)
- [Run locally](#run-locally)
- [Project structure](#project-structure)
- [Before launch checklist](#before-launch-checklist)
- [Deployment](#deployment)
- [Connecting backend services](#connecting-backend-services)
- [Security](#security)
- [Privacy claims and how they map to the code](#privacy-claims-and-how-they-map-to-the-code)
- [Content: adding a Knowledge Hub article](#content-adding-a-knowledge-hub-article)
- [Extending the platform](#extending-the-platform)
- [Browser support](#browser-support)
- [Testing](#testing)

---

## What's included

| Page | File |
| --- | --- |
| Home | `index.html` |
| Products | `products.html` |
| LinkSafe (working tool) | `products/linksafe.html` |
| PhotoSafe (working tool) | `products/photosafe.html` |
| CyberCheck (working tool) | `products/cybercheck.html` |
| How It Works | `how-it-works.html` |
| About PYNEK Pro | `about.html` |
| Knowledge Hub (search + category filter) | `learn.html` |
| Articles (8 sample articles + template) | `articles/*.html` |
| Contact (validated, backend-ready form) | `contact.html` |
| Privacy Policy | `privacy-policy.html` |
| Terms of Service | `terms.html` |
| Not-found page | `404.html` |

### The three tools

- **LinkSafe** (`assets/js/linksafe.js`) validates URLs and runs 15+ structural checks on your device: lookalike/brand impersonation, the `@` trick, IP hosts (including disguised forms), punycode/homographs, shorteners, risky downloads, embedded redirects, unusual ports, and more. It can read QR codes with the browser's native `BarcodeDetector` (camera or image), with a manual-entry fallback. It **never labels a link "safe"**. External reputation checks run only if an endpoint is configured, and the UI shows only what that service actually returns.
- **PhotoSafe** (`assets/js/photosafe.js`) inspects JPEG/PNG/WebP structure (EXIF incl. GPS, XMP, IPTC, text chunks, comments) and removes metadata by redrawing the image on a canvas and re-encoding it. It then **re-inspects the output** and only shows "Verified" if no checked metadata remains. Photos are never uploaded.
- **CyberCheck** (`assets/js/cybercheck.js`) is a 16-question educational assessment across 4 areas. It produces a score, an area breakdown, prioritised recommendations and an optional `.txt` summary. Answers live only in memory.

The tool engines are exposed for reuse and testing: `window.LinkSafe.analyze(url)`, `window.PhotoSafe.inspect(arrayBuffer)` and `window.CyberCheck.score(answers)`.

---

## Run locally

All internal links are relative, so you can open `index.html` directly. A local server is recommended, though: it matches production, and camera access needs `localhost` or HTTPS.

```bash
python3 -m http.server 8080
```

Then open <http://localhost:8080>. Any static server works, for example `npx serve .`.

---

## Project structure

```
pynek-pro/
├── index.html, products.html, how-it-works.html, about.html, learn.html,
│   contact.html, privacy-policy.html, terms.html, 404.html
├── products/            linksafe.html, photosafe.html, cybercheck.html
├── articles/            article-template.html + 8 sample articles
├── assets/
│   ├── css/             variables.css (design tokens), style.css (base/layout),
│   │                    components.css, responsive.css, animations.css
│   ├── js/              config.js*, main.js, navigation.js, interactions.js,
│   │                    linksafe.js, photosafe.js, cybercheck.js, forms.js
│   ├── images/          og-image.png (social sharing image)
│   ├── icons/           favicon.svg, PNG favicons/app icons
│   └── fonts/           Inter + Plus Jakarta Sans (self-hosted, SIL OFL)
├── favicon.ico, site.webmanifest, sitemap.xml, robots.txt
├── _headers             security/cache headers (Netlify, Cloudflare Pages)
├── .htaccess            security/cache headers (Apache)
└── README.md
```

\* **Changes to the requested structure:**

- `assets/js/config.js` was added so backend endpoints live in one public, secret-free file.
- `404.html`, `favicon.ico`, `site.webmanifest`, `_headers` and `.htaccess` were added for hosting.
- Product and article illustrations are inline SVG, which avoids extra requests and layout shift, so `assets/images/` only holds the social image.

Each page loads the shared scripts (`main.js`, `navigation.js`, `interactions.js`) plus only the tool script it needs. All scripts use `defer`.

---

## Before launch checklist

1. **Domain.** Pages use `https://pynekpro.com` for canonical URLs, Open Graph tags, structured data, `sitemap.xml` and `robots.txt`. If your domain is different, replace it everywhere:
   ```bash
   grep -rl "https://pynekpro.com" . | xargs sed -i 's#https://pynekpro.com#https://your-domain.example#g'
   ```
2. **Email addresses.** `hello@pynekpro.com` and `privacy@pynekpro.com` appear in `contact.html`, `privacy-policy.html`, `terms.html` and `assets/js/config.js`. Make sure these mailboxes exist, or replace them.
3. **Legal review.** Have qualified counsel review `privacy-policy.html` and `terms.html` before public launch. Update the "Last updated" date after any change.
4. **Articles.** The 8 articles are original sample content and are marked as demonstration content on the page. After editorial review, remove the notice strip from each article and from `learn.html`.
5. **Backends.** Connect the contact form, and optionally LinkSafe reputation checks (see below). If you connect a reputation provider, name it in the Privacy Policy first. The policy currently says no provider is connected.
6. **HTTPS.** Serve the site over HTTPS. Live QR camera scanning requires it.

---

## Deployment

The site is fully static. Upload the repository contents (excluding `.git`) to any static host.

- **Netlify / Cloudflare Pages.** Use the repository root as the publish directory, with no build command. `_headers` is applied automatically, and `404.html` is used for missing pages.
- **Apache / cPanel hosting.** Upload the files. `.htaccess` adds HTTPS redirects, security headers, caching, compression and the 404 page.
- **GitHub Pages.** This works, but GitHub Pages ignores `_headers` and `.htaccess`, so you can't set a CSP header there. Prefer a host that supports custom headers.
- **nginx.** Translate the headers in `_headers`:
  ```nginx
  add_header Content-Security-Policy "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests" always;
  add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
  add_header X-Content-Type-Options "nosniff" always;
  add_header X-Frame-Options "DENY" always;
  add_header Referrer-Policy "strict-origin-when-cross-origin" always;
  add_header Permissions-Policy "camera=(self), microphone=(), geolocation=(), payment=()" always;
  error_page 404 /404.html;
  location ~* \.(woff2)$ { expires 1y; add_header Cache-Control "public, immutable"; }
  location ~* \.(css|js|png|svg|ico)$ { expires 7d; }
  ```
  Enable gzip or brotli for `text/html`, `text/css`, `application/javascript` and `image/svg+xml`.

**Caching note.** CSS and JS are cached for 7 days and are not fingerprinted. When you deploy changes, either keep this lifetime or add a version query string to asset URLs, for example `style.css?v=2`.

---

## Connecting backend services

Edit **`assets/js/config.js`**. It must never contain secrets. Endpoints should point at your own server or serverless functions, which hold any API keys.

### Contact form: `contactEndpoint`

- **Request:** `POST` with JSON `{ name, email, subject, message, consent: true, source: "website" }`
- **Success:** any `2xx` response. Only then does the "message sent" confirmation appear.
- **Failure:** non-`2xx`, optionally with `{ "error": "Readable message" }`. A `429` shows a rate-limit message.
- **Server must:** validate and sanitise all fields again, rate-limit, check the `website` honeypot field (it should be empty) and email or store the message.

While the endpoint is empty, the form validates input and then tells the visitor that the form isn't connected. **It never pretends to send.**

### LinkSafe reputation: `linkReputationEndpoint`

- **Request:** `POST` with JSON `{ url }`
- **Response:** `{ "verdict": "no_known_threats" | "suspicious" | "malicious" | "unknown", "provider": "Name", "checkedAt": "ISO-8601", "details": ["optional strings"] }`
- Responses with any other `verdict` are rejected, and the UI reports that no reputation result is available.
- Your server should call a reputation provider (for example Google Safe Browsing or a similar service) with its own server-side key, rate-limit requests, and avoid logging full URLs longer than necessary.

If an endpoint lives on a different origin, add that origin to `connect-src` in the CSP (`_headers` / `.htaccess`) and enable CORS on the server.

These same JSON contracts are intended for future mobile apps, so web and mobile can share one service API.

---

## Security

- **No secrets** in frontend code. `config.js` holds public values only.
- **Strict CSP.** There is no inline JavaScript or inline `style` attribute. JSON-LD blocks are non-executable. The site was crawled under the CSP above with zero violations.
- **Safe DOM rendering.** All dynamic content is built with `createElement` and `textContent` (`PYNEK.el` in `main.js`). There is no `innerHTML` for untrusted data.
- **Input validation.** URLs are limited to 2,048 characters and control characters are rejected. Images are type-checked and limited by size and pixel count. Contact fields have length and format rules.
- **LinkSafe never opens links.** Results show a "defanged" address and are never rendered as clickable links.
- **Private images.** Image data is never transmitted. PhotoSafe makes no network requests.
- `Permissions-Policy` allows the camera on the same origin only, for QR scanning.

---

## Privacy claims and how they map to the code

| Claim on the site | Where it's implemented |
| --- | --- |
| PhotoSafe never uploads photos | `photosafe.js` uses only `File`, `Image`, `canvas`, `Blob` and object URLs. It makes no `fetch` or XHR calls. |
| "Verified" metadata removal | `renderVerification()` re-runs `inspect()` on the output blob |
| CyberCheck answers aren't stored or sent | `cybercheck.js` keeps answers in an in-memory object. It uses no storage APIs and no network calls. |
| LinkSafe local analysis is on-device | `analyze()` is pure JS. Network access happens only in `runReputation()`, after a user click and only when an endpoint is configured. |
| No cookies or third-party requests | No cookies are set, fonts are self-hosted, and there are no analytics |

If you add analytics, cookies or new services, update `privacy-policy.html` and this table.

---

## Content: adding a Knowledge Hub article

1. Copy `articles/article-template.html` to `articles/your-slug.html`, then update the `<title>`, meta description, canonical and Open Graph URLs, JSON-LD, breadcrumb, category badge, heading, body and related articles. Change `robots` to `index, follow`.
2. Add a card to `learn.html` inside the article grid. Set `data-category` to one of `online-safety`, `link-qr-safety`, `photo-privacy`, `personal-cybersecurity`, `digital-privacy` or `scam-awareness`, and set `data-search` to keywords. Search and filter work automatically.
3. Add the URL to `sitemap.xml`.

Follow the editorial checklist in the template: original content, no invented statistics or testimonials, and honest limits.

---

## Extending the platform

- **Future hardware catalogue.** Product cards use a generic `.product-card` component, and the grid is marked `data-catalogue="software"`. A future category can add a new section with `data-catalogue="hardware"` and reuse the same component. **No hardware products, inventory or checkout are included**, by design.
- **Design tokens.** All colours, type, spacing, radii and motion live in `assets/css/variables.css` for reuse in other products, such as future mobile apps.
- **Mobile apps.** The analysis engines are UI-independent and the service contracts are JSON, so mobile clients can reuse both. `site.webmanifest` provides installable web-app metadata.

---

## Browser support

The site supports current Chrome, Edge, Firefox and Safari on desktop and mobile.

- QR reading uses the `BarcodeDetector` API, which is available in Chromium on Android, ChromeOS and macOS. Other browsers get a clear message and the manual fallback.
- PhotoSafe saves WebP only where the browser can encode it. Otherwise it tells the user and saves PNG.
- HEIC/HEIF photos aren't decodable in most browsers. The tool explains how to export JPEG instead.
- Motion is disabled under `prefers-reduced-motion`. Content is visible without JavaScript, and the tools show a `<noscript>` notice.

---

## Testing

The site was checked with Playwright (Chromium) at desktop (1366×900) and mobile (390×844) sizes:

- All 21 pages load with no console errors, failed requests, broken links or broken anchors, under the production CSP.
- There is no horizontal overflow on mobile. Every page has exactly one `<h1>`, all images have alt text, and no IDs are duplicated.
- **LinkSafe:** ordinary, lookalike, `@`-trick, IP, punycode, shortener, `javascript:` and invalid inputs all produce the expected findings. Official domains such as `accounts.google.com` are not flagged. With no endpoint, the result reads "Not connected". With a mocked endpoint, a valid verdict is displayed with its source, and an invalid verdict is rejected.
- **PhotoSafe:** a JPEG with GPS EXIF (12.97°N, 77.59°E) is detected. The cleaned download contains no EXIF, which was confirmed independently with Pillow. PNG to WebP conversion also works.
- **CyberCheck:** the full 16-question run produces a score, area bars and prioritised recommendations. Restart and summary download work.
- **Contact form:** inline validation works. With no endpoint, it shows a "not connected" message. With a mocked endpoint, a server error is reported correctly, and success appears only on a `2xx` response.
- **Interactions:** the mobile menu traps focus, closes on Escape and returns focus to the toggle. The FAQ accordion, article search and filter (with shareable URL state) and back-to-top button all work.

Recommended before launch: test manually on a real iPhone (Safari) and Android phone, including camera QR scanning over HTTPS. Also run Lighthouse and an accessibility checker on the deployed URL.

---

© PYNEK Technologies Pvt. Ltd. Fonts: Inter and Plus Jakarta Sans, SIL Open Font License 1.1 (see `assets/fonts/`).

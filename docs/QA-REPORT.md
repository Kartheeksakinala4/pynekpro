# PYNEK Pro — Quality Assurance Report

**Date:** 6 December 2026
**Build:** 46 HTML pages, 15 catalogue products, 16 articles
**Method:** automated browser testing with Playwright (Chromium, headless). The site was served by a local server that applied the **production Content-Security-Policy**, so any CSP violation would surface as a console error.

## Summary

| Area | Result |
| --- | --- |
| Console errors and JS exceptions (all pages, 4 viewports) | ✅ None |
| Failed network requests or HTTP errors | ✅ None |
| Internal links (182 unique) and in-page anchors | ✅ All resolve |
| CSP compliance (no inline scripts or styles) | ✅ No violations |
| Horizontal overflow at 1366, 820, 390 and 360 px | ✅ None |
| One `<h1>` per page, no skipped heading levels | ✅ |
| Form fields labelled, buttons and links named, images have alt text | ✅ |
| Duplicate IDs | ✅ None |
| Unique `<title>` and meta description on every page | ✅ |
| JSON-LD blocks (88) parse correctly | ✅ |
| `prefers-reduced-motion` | ✅ Animations disabled; no errors |

## Lighthouse (Chromium, mobile emulation)

| Scope | Accessibility | Best Practices | SEO |
| --- | --- | --- | --- |
| All 44 indexable pages | **100** | **100** | **100** |
| `404.html`, `article-template.html` | 100 | 100 | 66 — expected, as both are intentionally `noindex` |

Performance (simulated slow 4G, mid-range mobile): **93–96**. Cumulative Layout Shift is **0** and LCP is 2.6–3.0 s. The remaining opportunity is render-blocking CSS: six modular stylesheets are kept separate by design, with no build step. Bundling them at deploy time would recover a few points.

### Issues found and fixed during this audit

- **Status badges and text links:** colour contrast below WCAG AA (as low as 3.8:1). The status colours and the text-link colour were darkened to at least 5.4:1. Electric Blue is kept for buttons and accents.
- **Dropdown chevrons:** collapsed to zero width at 1181–1300 px viewports. Fixed, and a sweep of all pages at 3 widths now finds no collapsed icons.
- **Headings:** the wide full stop in the Plus Jakarta Sans heading font was tightened in `<h1>` and `<h2>` headings.
- **Homepage membership preview:** redesigned as readable rows.

## Viewports tested

- Desktop: 1366 × 900
- Tablet: 820 × 1180
- Mobile: 390 × 844 and 360 × 740 (the 360 px run used reduced motion)

Screenshots were reviewed for the following:

- **Homepage:** hero, ecosystem, featured products, hardware, membership, newsletter and Knowledge Hub sections.
- **Catalogue:** filters, wishlist, compare bar.
- **Navigation:** the desktop Products dropdown and the mobile menu with an expanded submenu.
- **Product pages:** a concept page (Home Cloud) and the result screens of the working tools.

## Functional tests

| Feature | Test | Result |
| --- | --- | --- |
| LinkSafe | 12 inputs: ordinary, lookalike, `@`-trick, IP, punycode, shortener, `javascript:`, private IP, invalid | ✅ Expected findings. Official domains such as `accounts.google.com` are not flagged |
| LinkSafe reputation | Not configured | ✅ Shows "Not connected"; no verdict |
| LinkSafe reputation | Mocked `malicious` response | ✅ Shown with its source |
| LinkSafe reputation | Mocked invalid verdict | ✅ Rejected; no result shown |
| LinkSafe QR | Browser without `BarcodeDetector` | ✅ Clear explanation plus manual alternative |
| PhotoSafe | JPEG with GPS EXIF (12.97°N, 77.59°E) | ✅ Detected. Clean output contains no EXIF (verified independently with Pillow). Download works |
| PhotoSafe | PNG to WebP | ✅ Works |
| CyberCheck | Full 16-question run | ✅ Score, area bars, 10 recommendations |
| ScamCheck India | "Digital arrest" example | ✅ Strong warning; names the impersonation and courier patterns |
| ScamCheck India | KYC example | ✅ Strong warning; link checked by the LinkSafe engine |
| ScamCheck India | Ordinary message | ✅ "No common indicators", with the caveat shown |
| Cyber Health Check | Weighted progress and plan | ✅ Plan lists the 20 remaining items in priority order |
| FileSafe preview | SHA-256 of `"hello"` | ✅ Correct hash; matches a known value |
| Catalogue | Search ("backup" → 2), division filter (hardware → 4), compare 2 products (7 rows), wishlist | ✅ Wishlist stored only in localStorage |
| Navigation | Dropdown opens and closes with Escape; mobile menu traps focus and returns focus | ✅ |
| Newsletter | Not configured | ✅ "Subscriptions aren't open yet"; nothing sent |
| Newsletter | Mocked `pending_confirmation` | ✅ "Check your inbox". Payload includes the consent record |
| Newsletter | Premium edition while `premiumEnabled: false` | ✅ Disabled |
| Newsletter | Confirm token with `410` response | ✅ Expired-link message |
| Newsletter | Unsubscribe via token | ✅ Needs an explicit click, then confirms |
| Forms | Contact, support, product interest, membership interest, not configured | ✅ Validation errors shown; then an honest "not connected" message |
| Forms | Mocked `2xx` responses | ✅ Success message; honeypot field excluded from the payload |
| Support | `?product=` pre-selection | ✅ |
| Membership | Pricing from configuration | ✅ Plus and Family show "Pricing to be announced" |
| Accordion, article search and filter, back-to-top button | — | ✅ |

## Honesty and compliance checks

- No invented prices, specifications, inventory, certifications, reviews, testimonials or statistics.
- Every product shows its status. Concept products say "Planned" for each capability.
- There is no checkout. Cart buttons can only appear when commerce is explicitly enabled.
- Privacy Policy statements match the implementation: on-device processing, the local-only wishlist, no cookies, and form data sent only on submission.

## Not covered (recommended before launch)

1. **Real devices:** iPhone Safari and Android Chrome, including live camera QR scanning over HTTPS. Headless Chromium has no camera and no `BarcodeDetector`.
2. **Other browser engines:** Firefox and WebKit/Safari regression runs.
3. **Lighthouse on the deployed URL**, to confirm production compression and caching. The local audit above used an unoptimised development server.
4. **Screen reader** pass with NVDA or VoiceOver.
5. **Real backends:** end-to-end tests once connected (newsletter double opt-in emails, ticketing).
6. **Legal review** of the Privacy Policy and Terms.

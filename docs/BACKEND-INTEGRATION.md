# PYNEK Pro — Backend Integration Guide

The website is static. Every server-side capability connects through **`assets/js/config.js`**, which holds **public endpoint URLs only**. API keys, provider credentials and signing secrets belong on your server or serverless functions.

**Shared rules for all endpoints**

- Requests are `POST` with `Content-Type: application/json`, sent same-origin with `credentials: "same-origin"`.
- `2xx` means success. Any other status means failure, optionally with a body of `{ "error": "Readable message" }`. `429` shows a rate-limit message.
- The site **never shows success unless the endpoint returns `2xx`**. An empty endpoint shows an honest "not connected" message.
- Timeout: `requestTimeoutMs`, 12 seconds by default.
- Re-validate every field on the server. Treat all input as untrusted.
- Rate-limit by IP and email, and reject requests where the `website` honeypot field is filled (forms already strip it, so a request containing it is automated).
- Add CORS and CSP `connect-src` entries if an API runs on another origin.

---

## 1. Newsletter: PYNEK Digital Safety Brief

Configure `config.newsletter`:

| Key | Purpose |
| --- | --- |
| `subscribeEndpoint` | Create a pending subscriber and send a confirmation email |
| `confirmEndpoint` | Activate a subscription from an email token |
| `unsubscribeEndpoint` | Unsubscribe by token (email link) or by email (form) |
| `preferencesEndpoint` | Email a secure preferences link |
| `consentVersion` | Bump this whenever the consent wording changes |
| `premiumEnabled` | `false` keeps the premium edition disabled in all forms |

### `subscribeEndpoint`

Request:

```json
{
  "email": "person@example.com",
  "categories": ["alerts", "scams", "privacy", "data-protection", "tech", "products", "tips", "guides"],
  "tier": "free",
  "source": "home | footer | newsletter-page | product:linksafe | article:…",
  "consent": {
    "given": true,
    "text": "I agree to receive the PYNEK Digital Safety Brief by email. I can unsubscribe at any time. See the Privacy Policy.",
    "version": "2026-12-06",
    "page": "/newsletter.html",
    "timestamp": "2026-12-06T10:00:00.000Z"
  }
}
```

Response: `{ "status": "pending_confirmation" | "subscribed" | "already_subscribed" }`

- `pending_confirmation` (recommended): the UI says "check your inbox".
- Any other `2xx` without a recognised status is also treated as pending.

Server responsibilities:

1. Store a **consent record**: the request's consent object, plus server timestamp, IP and user agent if your legal basis allows. Keep it immutable.
2. Create the subscriber as `pending`, generate a single-use, expiring token (`[A-Za-z0-9._~-]{8,512}`), and send the confirmation email linking to `https://<domain>/newsletter.html?action=confirm&token=…`.
3. Include an unsubscribe link in every email: `https://<domain>/newsletter.html?action=unsubscribe&token=…`. Add `List-Unsubscribe` headers too.
4. Respond identically whether or not the address already exists, to avoid enumerating subscribers.
5. Sync with your email platform (Mailchimp, Brevo, SES or similar) server-side.

### `confirmEndpoint`

- Request: `{ "token": "…" }`
- Responses: `2xx` = confirmed; `410` = expired (the UI tells the user to subscribe again); others = invalid.

### `unsubscribeEndpoint`

Request is either `{ "token": "…" }` from the email link (the user must click a confirm button, so email-scanner bots can't unsubscribe people) or `{ "email": "…", "action": "unsubscribe", "requestedAt": "…" }` from the form.

- For email-based requests, send a confirmation or one-click link to that address; don't unsubscribe instantly from an unauthenticated form.
- Keep a suppression record after unsubscribe.

### `preferencesEndpoint`

- Request: `{ "email": "…", "action": "preferences", "requestedAt": "…" }`
- Email a secure, expiring link to a preferences page. Respond the same way whether or not the address is subscribed.

### Archive

Add published issues to `ARCHIVE` in `assets/js/newsletter.js`:

```js
{ title, date, summary, url, premium }
```

### Premium edition

Set `premiumEnabled: true` only once paid subscriptions exist (see section 6). The `tier` value is then submitted.

---

## 2. Forms: contact, support, product interest, membership interest

| Config key | Form | Extra fields |
| --- | --- | --- |
| `contactEndpoint` | `contact.html` | — |
| `supportEndpoint` | `support.html` | `product`, `topic` |
| `productInterestEndpoint` | Product, hardware and catalogue pages | `product` |
| `membershipInterestEndpoint` | `membership.html` | `plan` |

Common payload:

```json
{
  "form": "contact | support | product-interest | membership-interest",
  "page": "/support.html",
  "submittedAt": "ISO-8601",
  "name": "…", "email": "…", "subject": "…", "message": "…",
  "product": "linksafe", "topic": "problem", "plan": "family",
  "consent": true,
  "consentText": "I understand PYNEK Pro will use these details only to respond…"
}
```

Field rules (enforce them on the server too):

| Field | Rule |
| --- | --- |
| Name | 2–100 characters, no `<>{}` |
| Email | Valid address, at most 254 characters |
| Subject | 3–150 characters |
| Message | 20–5000 characters |

**Support ticketing.** Forward support requests to your helpdesk (for example Zendesk, Freshdesk or Zoho Desk) from the server. Return `{ "ticketId": "…" }` if you want to show a reference in a future UI version.

---

## 3. LinkSafe reputation and redirects

- `linkReputationEndpoint` (optional):
  - Request: `{ "url": "https://…" }`
  - Response: `{ "verdict": "no_known_threats" | "suspicious" | "malicious" | "unknown", "provider": "Name", "checkedAt": "ISO-8601", "details": ["…"] }`
  - Any other verdict is rejected by the UI, and no result is shown.
  - Call a reputation provider (for example Google Safe Browsing or VirusTotal) server-side with your own key. Cache results briefly and avoid logging full URLs longer than necessary.
- `redirectAnalysisEndpoint` (reserved): follow redirect chains **server-side** with strict timeouts, without executing content, and guard against SSRF (block private IP ranges). The UI marks redirect analysis as "Planned" until it is implemented.

Before enabling either, name the provider in `privacy-policy.html`.

---

## 4. Product catalogue and inventory

`assets/js/products.js` is the runtime catalogue. When stock exists, populate it from your inventory system, either at build time or through a small JSON fetch you add later:

- `sku`, `inventory` (for example `{ "inStock": true, "quantity": 42 }`), `price.amount`, `purchasable`.
- `hardwareItems` entries:
  ```js
  { id, line, name, manufacturer, model, specs: { /* manufacturer-verified only */ }, price, status, sku, inventory, image }
  ```
- `bundles` entries: `{ id, name, status, items: [skus], price, purchasable }`. Keep `status: "concept"` until every item is in stock.

---

## 5. Commerce for physical products (inactive)

`config.commerce`:

```js
{ enabled: false, cartEndpoint: "", checkoutUrl: "", accountUrl: "" }
```

A product shows **Add to cart** only when all of these are true:

- `commerce.enabled` is `true`
- `cartEndpoint` is set
- the product has `purchasable: true` and `status: "available"`
- the price has a numeric `amount`

Integration points to implement on the server:

| Capability | Suggested endpoint | Notes |
| --- | --- | --- |
| Cart | `POST cartEndpoint` with `{ productId, sku, quantity }` | Already called by `PYNEK.commerce.addToCart()`. Return `2xx` and optionally `{ cartCount }` |
| Checkout and payment | `checkoutUrl` (hosted) | Use a PCI-compliant payment gateway such as Razorpay, Stripe or PayU. **Never collect card data on this site** |
| Inventory | Server-side | Reserve stock at checkout and release it on timeout |
| Shipping | Server-side | Address validation, rates and tracking |
| Orders | `GET /api/v1/orders` (authenticated) | Order history and invoices |
| Returns and support | `supportEndpoint` with topic `returns` | Or a dedicated returns flow |

Publish purchase, delivery, returns and refund terms before enabling commerce.

---

## 6. Software accounts, subscriptions and licences (inactive)

The brief anticipates these. Suggested contracts:

| Capability | Endpoint | Notes |
| --- | --- | --- |
| Registration and sign-in | `accountUrl` (hosted auth) | Use a proven identity provider with MFA and passkey support |
| Membership subscription | `POST /api/v1/subscriptions` with `{ plan: "plus" \| "family" }` | Recurring billing via your payment provider. Read prices from `membership.js` |
| Family profiles | `/api/v1/family/members` | Invite and consent flows for each member |
| Software activation | `POST /api/v1/activations` with `{ product, deviceId }` | Return a short-lived activation token |
| Licence management | `GET /api/v1/licences` | Seats, expiry and renewal |
| Assessment history | `POST /api/v1/assessments` | **Only with explicit opt-in.** CyberCheck and Cyber Health Check results are local by default |
| Account deletion | `DELETE /api/v1/account` | Required for the user rights described in the Privacy Policy |

When these launch:

1. Update `membership.js`: set prices, set `status: "available"` and set `signupOpen: true`.
2. Update the Privacy Policy sections on accounts and subscriptions.

---

## 7. Mobile app readiness

- The analysis engines are UI-independent and exposed for reuse: `window.LinkSafe.analyze`, `window.PhotoSafe.inspect`, `window.CyberCheck.score` and `window.ScamCheck.analyze`. Their logic can be ported to, or wrapped by, mobile apps.
- Every service contract above is plain JSON over HTTPS, so web and mobile clients can share the same API.

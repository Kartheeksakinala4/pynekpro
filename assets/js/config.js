/**
 * PYNEK Pro — Runtime configuration
 * ---------------------------------------------------------------------------
 * The ONE place to connect this static website to backend services.
 * Everything here is PUBLIC. Never put API keys, tokens or passwords in this
 * file: secrets belong on your server / serverless functions, which these
 * endpoints point to. See README.md → "Backend integration" for contracts.
 *
 * Leave an endpoint as "" to keep that feature disconnected. The interface
 * then says so honestly — it never pretends a request succeeded.
 */
(function () {
  "use strict";

  window.PYNEK_CONFIG = Object.freeze({
    /* ---------------- Forms ---------------- */
    contactEndpoint: "",            // POST contact messages
    supportEndpoint: "",            // POST support tickets (helpdesk / ticketing system)
    productInterestEndpoint: "",    // POST "notify me / request information" for products
    membershipInterestEndpoint: "", // POST membership waitlist / interest

    /* ---------------- Newsletter: PYNEK Digital Safety Brief ---------------- */
    newsletter: Object.freeze({
      subscribeEndpoint: "",        // POST new subscription (backend sends confirmation email)
      confirmEndpoint: "",          // POST { token } from the confirmation email link
      unsubscribeEndpoint: "",      // POST { token } or { email }
      preferencesEndpoint: "",      // POST { email } → backend emails a secure preferences link
      consentVersion: "2026-12-06", // bump when the consent wording changes
      premiumEnabled: false         // premium newsletter is not offered until set to true
    }),

    /* ---------------- LinkSafe ---------------- */
    linkReputationEndpoint: "",     // POST { url } → reputation verdict (server-side provider)
    redirectAnalysisEndpoint: "",   // reserved: POST { url } → redirect chain (server-side)

    /* ---------------- Commerce (disabled until a real backend exists) ---------------- */
    commerce: Object.freeze({
      enabled: false,               // MUST stay false until cart, payments and orders are live
      cartEndpoint: "",             // e.g. "/api/v1/cart"
      checkoutUrl: "",              // hosted checkout / payment gateway page
      accountUrl: ""                // account registration & sign-in
    }),

    /* ---------------- General ---------------- */
    requestTimeoutMs: 12000,
    contactEmail: "hello@pynekpro.com",
    supportEmail: "support@pynekpro.com",
    privacyEmail: "privacy@pynekpro.com"
  });
})();

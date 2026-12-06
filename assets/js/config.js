/**
 * PYNEK Pro — Runtime configuration
 * ---------------------------------------------------------------------------
 * This is the ONLY file you need to edit to connect the static website to
 * backend services. It must never contain API keys or other secrets: every
 * value here is public. Secrets belong on your server / serverless function,
 * which these endpoints should point to.
 *
 * Leave an endpoint as an empty string to keep the related feature
 * disconnected. The interface then tells visitors honestly that the feature
 * is not connected, instead of pretending it worked.
 */
(function () {
  "use strict";

  window.PYNEK_CONFIG = Object.freeze({
    /**
     * Contact form endpoint. Receives a JSON POST:
     *   { name, email, subject, message, consent: true, source: "website" }
     * Expected response: HTTP 2xx on success (body optional),
     * non-2xx with optional JSON { error: "message" } on failure.
     * Example: "/api/v1/contact"
     */
    contactEndpoint: "",

    /**
     * LinkSafe external reputation endpoint (your server-side proxy to a URL
     * reputation provider). Receives a JSON POST: { url }
     * Expected JSON response:
     *   {
     *     "verdict": "no_known_threats" | "suspicious" | "malicious" | "unknown",
     *     "provider": "Name of the reputation service",
     *     "checkedAt": "ISO-8601 timestamp",
     *     "details": ["optional", "plain-language", "notes"]
     *   }
     * Example: "/api/v1/link-reputation"
     */
    linkReputationEndpoint: "",

    /** Network timeout for the endpoints above, in milliseconds. */
    requestTimeoutMs: 12000,

    /** Public contact addresses shown when a backend feature is unavailable. */
    contactEmail: "hello@pynekpro.com",
    privacyEmail: "privacy@pynekpro.com"
  });
})();

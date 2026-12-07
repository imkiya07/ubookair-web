/*
 * ubookair — configuration
 * ------------------------
 * Drop API credentials here to switch ubookair from deep-link mode
 * (compare prices on each provider's own site) to live-results mode
 * (real fares rendered on this page). Leave a value empty to keep that
 * integration off. See js/api.js for the exact integration points and
 * README.md for how to get each key.
 *
 * ⚠ SECURITY: anything typed here is visible to every visitor of the site
 * (it is a static file). For a public production site, put the real keys
 * behind a small backend proxy and point API_BASE at it instead.
 */
window.UBOOKAIR_CONFIG = {
  // Duffel (flights) — https://duffel.com → Settings → API keys.
  // Test tokens start with "duffel_test_", live ones with "duffel_live_".
  DUFFEL_TOKEN: "",

  // LiteAPI / Nuitee (hotels) — the same key used by StayBook.
  // https://www.nuitee.com → LiteAPI dashboard.
  LITEAPI_KEY: "",

  // Travelpayouts marker — https://www.travelpayouts.com
  // Used later for affiliate deep links (e.g. Aviasales via Travelpayouts).
  TRAVELPAYOUTS_MARKER: "",

  // Optional backend proxy base URL. If set, api.js calls
  // {API_BASE}/flights and {API_BASE}/hotels instead of the APIs directly.
  API_BASE: "",

  CURRENCY: "USD"
};

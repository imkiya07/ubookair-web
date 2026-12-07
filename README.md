# ubookair — Travel Metasearch Engine (MVP)

**ubookair** (ubookair.com) compares flight and hotel prices across the
sites travellers already trust — Google Flights, Skyscanner, Kayak,
Expedia, Trip.com, Booking.com, Agoda, Hotels.com — plus airline-direct
booking pages (Qatar Airways, Emirates). It is a *metasearch*: ubookair
never sells tickets and never invents a price. The traveller searches
once, compares providers side by side, and books on the provider's own
site with the search pre-filled.

Home corridor: **USA ↔ Bangladesh** (the form opens on New York JFK →
Dhaka), but the search covers 170+ airports worldwide.

## How it works today (deep-link mode)

1. The traveller fills in the flight or hotel form.
2. `js/providers.js` builds a **real search URL per provider** using that
   provider's own public URL pattern, carrying route, dates, passengers
   and cabin wherever the provider's links support it.
3. Each provider card states exactly what its link carries. Where a
   provider has **no stable pre-filled search URL** (Qatar Airways,
   Emirates, and Trip.com hotels for cities outside its verified index),
   the card links to the official booking page, shows the route, and is
   honestly badged *"Enter route on site"*.
4. Clicking "See prices" opens the provider's live results in a new tab.
   The price the traveller sees there is the real, bookable price.

No prices are displayed on ubookair itself in this mode — deliberately.
Showing a fare means standing behind it, and until a live fare feed is
connected we send people to the live price instead of an estimate.

## Going live with real prices (API mode)

Open **`js/config.js`** and fill in what you have:

| Key | What it unlocks | Where to get it |
|---|---|---|
| `DUFFEL_TOKEN` | Live flight offers rendered on this page (Duffel Offer Requests API, implemented in `js/api.js`) | duffel.com → Settings → API keys (test tokens `duffel_test_…` work) |
| `LITEAPI_KEY` | Live hotel rates via LiteAPI/Nuitee — the same feed that powers StayBook. Integration point is marked in `js/api.js` (two-step: `data/hotels` lookup → `search/hotels` rates) | nuitee.com → LiteAPI dashboard |
| `TRAVELPAYOUTS_MARKER` | Affiliate attribution for future Travelpayouts deep links (e.g. Aviasales) | travelpayouts.com |
| `API_BASE` | Optional backend proxy. **Recommended for production:** keys in a static file are visible to every visitor, so put real keys behind a small proxy and point `API_BASE` at it (`POST {API_BASE}/flights`, `POST {API_BASE}/hotels`). | your server |

With no keys set, everything gracefully stays in deep-link mode, and the
results header says so.

## Files

```
index.html          Page: hero + search, results, How it works, FAQ, footer (SEO + Open Graph + JSON-LD)
css/styles.css      Hand-rolled responsive styles, no frameworks, no external requests
js/config.js        API keys / mode switches (see above)
js/airports.js      170+ real airports (IATA, name, city, country) + ranked search
js/providers.js     Pure deep-link builders for 7 flight + 5 hotel providers
js/api.js           Live-results layer: Duffel wired; LiteAPI integration point marked
js/app.js           UI: tabs, autocomplete, validation, card rendering
tests/verify.js     Node checks + prints every generated URL for the reference trip
```

## Verify

```bash
node tests/verify.js
```

Runs the exact functions the page uses and asserts, among other things:
autocomplete "Dhaka" → DAC and "New York" → JFK; Skyscanner path
`/transport/flights/jfk/dac/270209/270409/`; Expedia legs carrying
`2/9/2027` / `4/9/2027`; Trip.com hotels using Dhaka's verified city id
`733` (taken from Trip.com's own list URL — ids are never guessed; see
`TRIP_CITY_IDS` in `js/providers.js`).

## Deploy (GitHub Pages)

Zero build step — the folder *is* the site.

1. Create a repo, e.g. **`ubookair-web`** (or `travel-meta`), and push the
   contents of this folder to `main`.
2. Repo → Settings → Pages → Deploy from branch → `main` / root.
3. Point the `ubookair.com` DNS at GitHub Pages (A records to GitHub
   Pages IPs + `www` CNAME) and set the custom domain in the same Pages
   settings; HTTPS is automatic.

Also deployable as-is to Render Static / Netlify / Cloudflare Pages.

## Extending

- **More airports:** append rows to `AIRPORTS` in `js/airports.js`
  (`[IATA, name, city, country]`). Order matters only for tie-breaking.
- **More Trip.com hotel cities:** add *verified* ids to `TRIP_CITY_IDS`
  in `js/providers.js` — read the number from the city's own
  `trip.com/hotels/<city>-hotels-list-<id>/` URL. Never guess an id.
- **More providers:** add a builder entry in `js/providers.js`; the UI
  renders whatever the builders return.

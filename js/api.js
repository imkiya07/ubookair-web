/*
 * ubookair — API layer (live results plug in here)
 * ------------------------------------------------
 * Today ubookair runs in DEEP-LINK MODE: searches render provider cards
 * whose buttons open the provider's own site with the search pre-filled
 * (see js/providers.js). No prices are shown on ubookair itself, because
 * no live fare feed is connected yet — and we never display invented ones.
 *
 * When keys are added in js/config.js this layer wakes up:
 *
 *   searchFlights(query) → Duffel Offer Requests
 *       POST https://api.duffel.com/air/offer_requests?return_offers=true
 *       Headers: Authorization: Bearer <DUFFEL_TOKEN>, Duffel-Version: v2
 *       Body: { data: { slices, passengers, cabin_class } }
 *       Returns the cheapest ~20 offers normalised to
 *       { airline, totalAmount, currency, slices, owner }.
 *
 *   searchHotels(query) → LiteAPI (Nuitee) — INTEGRATION POINT
 *       The StayBook-proven flow is:
 *         1. GET  https://api.liteapi.travel/v3.0/data/hotels
 *                 ?countryCode=<CC>&cityName=<city>     (header: X-API-Key)
 *         2. POST https://api.liteapi.travel/v3.0/search/hotels
 *                 { hotelIds, checkin, checkout, occupancies, currency }
 *       Wire those two calls where marked below and return normalised
 *       { name, totalAmount, currency, refundable } rows. Until then the
 *       function reports deep-link mode so the UI stays honest.
 *
 * Both functions ALWAYS resolve (never throw) with:
 *   { mode: "deeplink" }                     → render provider cards
 *   { mode: "live", offers|hotels: [...] }   → render live results
 *   { mode: "error", message }               → cards + an error note
 */
(function (global) {
  "use strict";

  function cfg() { return global.UBOOKAIR_CONFIG || {}; }

  function buildSlices(q) {
    var slices = [{
      origin: q.from, destination: q.to, departure_date: q.depart
    }];
    if (q.tripType === "roundtrip" && q.returnDate) {
      slices.push({
        origin: q.to, destination: q.from, departure_date: q.returnDate
      });
    }
    return slices;
  }

  function buildPassengers(q) {
    var out = [];
    for (var i = 0; i < (parseInt(q.passengers, 10) || 1); i++) {
      out.push({ type: "adult" });
    }
    return out;
  }

  function searchFlights(q) {
    var c = cfg();
    if (!c.DUFFEL_TOKEN && !c.API_BASE) {
      return Promise.resolve({
        mode: "deeplink",
        reason: "No Duffel token configured — comparing on provider sites."
      });
    }

    var url, options;
    if (c.API_BASE) {
      url = c.API_BASE.replace(/\/$/, "") + "/flights";
      options = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(q)
      };
    } else {
      url = "https://api.duffel.com/air/offer_requests?return_offers=true";
      options = {
        method: "POST",
        headers: {
          "Authorization": "Bearer " + c.DUFFEL_TOKEN,
          "Duffel-Version": "v2",
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        body: JSON.stringify({
          data: {
            slices: buildSlices(q),
            passengers: buildPassengers(q),
            cabin_class: q.cabin || "economy"
          }
        })
      };
    }

    return fetch(url, options)
      .then(function (r) {
        if (!r.ok) throw new Error("Duffel responded " + r.status);
        return r.json();
      })
      .then(function (json) {
        var offers = ((json.data && json.data.offers) || []).map(function (o) {
          return {
            airline: o.owner && o.owner.name,
            totalAmount: o.total_amount,
            currency: o.total_currency,
            slices: o.slices,
            id: o.id
          };
        });
        return { mode: "live", offers: offers };
      })
      .catch(function (err) {
        return { mode: "error", message: String(err && err.message || err) };
      });
  }

  function searchHotels(q) {
    var c = cfg();
    if (!c.LITEAPI_KEY && !c.API_BASE) {
      return Promise.resolve({
        mode: "deeplink",
        reason: "No LiteAPI key configured — comparing on provider sites."
      });
    }
    if (c.API_BASE) {
      return fetch(c.API_BASE.replace(/\/$/, "") + "/hotels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(q)
      })
        .then(function (r) {
          if (!r.ok) throw new Error("Hotel API responded " + r.status);
          return r.json();
        })
        .then(function (json) {
          return { mode: "live", hotels: json.hotels || [] };
        })
        .catch(function (err) {
          return { mode: "error", message: String(err && err.message || err) };
        });
    }
    // ── LITEAPI INTEGRATION POINT ──────────────────────────────────────
    // LITEAPI_KEY is set but the direct browser calls are not wired yet:
    // implement the two-step flow described in the header comment here
    // (data/hotels lookup, then search/hotels rates) and return
    // { mode: "live", hotels: [...] }. Until then, stay honest:
    return Promise.resolve({
      mode: "deeplink",
      reason: "LiteAPI key detected — in-page results plug in at the marked integration point in js/api.js. Comparing on provider sites for now."
    });
  }

  global.UBApi = {
    searchFlights: searchFlights,
    searchHotels: searchHotels,
    _buildSlices: buildSlices,
    _buildPassengers: buildPassengers
  };
})(window);

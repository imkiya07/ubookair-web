/*
 * ubookair — provider deep-link builders
 * --------------------------------------
 * Pure functions that turn a search into REAL, correctly-parameterised
 * search URLs on each provider's own site. ubookair never invents prices:
 * the traveller sees live prices on the provider's page after clicking.
 *
 * Each provider entry says exactly which search parameters its link carries.
 * Where a provider has no stable pre-filled search URL (Qatar Airways,
 * Emirates), the card links to the airline's official booking page and is
 * flagged `manual: true` so the UI can say so honestly.
 *
 * UMD: browser (window.UBProviders) + Node (module.exports) for testing.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  root.UBProviders = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  function enc(s) { return encodeURIComponent(String(s)); }

  /** "2027-02-09" -> "270209" (Skyscanner path format) */
  function yyMMdd(iso) {
    return iso.slice(2, 4) + iso.slice(5, 7) + iso.slice(8, 10);
  }

  /** "2027-02-09" -> "2/9/2027" (Expedia leg format, no leading zeros) */
  function mdy(iso) {
    var p = iso.split("-");
    return parseInt(p[1], 10) + "/" + parseInt(p[2], 10) + "/" + p[0];
  }

  var CABIN_LABEL = {
    economy: "Economy",
    premium_economy: "Premium Economy",
    business: "Business",
    first: "First"
  };

  /* ── Flight providers ────────────────────────────────────────────────────
   * q = { from, to, depart, returnDate, tripType: "roundtrip"|"oneway",
   *       passengers, cabin }
   */
  function flightProviders(q) {
    var from = q.from.toUpperCase(), to = q.to.toUpperCase();
    var rt = q.tripType === "roundtrip" && !!q.returnDate;
    var pax = Math.max(1, parseInt(q.passengers, 10) || 1);
    var cabin = CABIN_LABEL[q.cabin] ? q.cabin : "economy";
    var list = [];

    // Google Flights — natural-language query URL.
    var gq = (cabin === "economy" ? "Flights" : CABIN_LABEL[cabin] + " class flights") +
      " from " + from + " to " + to + " on " + q.depart +
      (rt ? " returning " + q.returnDate : "");
    list.push({
      id: "google-flights", name: "Google Flights", group: "compare",
      tagline: "Fast, clean comparison across most airlines.",
      url: "https://www.google.com/travel/flights?q=" + enc(gq) + "&hl=en&gl=US",
      carries: "Route, dates" + (cabin !== "economy" ? ", cabin" : "") +
        ". Set passengers on Google Flights.",
      manual: false
    });

    // Skyscanner — /transport/flights/<from>/<to>/<yymmdd>/<yymmdd>/
    var skyCabin = { economy: "economy", premium_economy: "premiumeconomy", business: "business", first: "first" }[cabin];
    var skyUrl = "https://www.skyscanner.com/transport/flights/" +
      from.toLowerCase() + "/" + to.toLowerCase() + "/" + yyMMdd(q.depart) + "/" +
      (rt ? yyMMdd(q.returnDate) + "/" : "") +
      "?adultsv2=" + pax + "&cabinclass=" + skyCabin + "&rtn=" + (rt ? 1 : 0) +
      "&curr=USD&locale=en-US&market=US";
    list.push({
      id: "skyscanner", name: "Skyscanner", group: "compare",
      tagline: "Huge coverage, including smaller online travel agencies.",
      url: skyUrl,
      carries: "Route, dates, passengers, cabin.",
      manual: false
    });

    // Kayak — /flights/FROM-TO/depart/return
    list.push({
      id: "kayak", name: "Kayak", group: "compare",
      tagline: "Strong filters and fare forecasts.",
      url: "https://www.kayak.com/flights/" + from + "-" + to + "/" + q.depart +
        (rt ? "/" + q.returnDate : "") + "?sort=bestflight_a",
      carries: "Route and dates. Set passengers and cabin on Kayak.",
      manual: false
    });

    // Expedia — Flights-Search with encoded leg parameters.
    var leg1 = "from:" + from + ",to:" + to + ",departure:" + mdy(q.depart) + "TANYT";
    var exp = "https://www.expedia.com/Flights-Search?flight-type=on&mode=search&trip=" +
      (rt ? "roundtrip" : "oneway") + "&leg1=" + enc(leg1);
    if (rt) {
      var leg2 = "from:" + to + ",to:" + from + ",departure:" + mdy(q.returnDate) + "TANYT";
      exp += "&leg2=" + enc(leg2);
    }
    exp += "&passengers=" + enc("children:0,adults:" + pax + ",seniors:0,infantinlap:Y") +
      "&options=" + enc("cabinclass:" + cabin);
    list.push({
      id: "expedia", name: "Expedia", group: "compare",
      tagline: "Big US travel agency; bundles with hotels.",
      url: exp,
      carries: "Route, dates, passengers, cabin.",
      manual: false
    });

    // Trip.com — showfarefirst (pattern verified against live Trip.com URLs).
    var tcClass = { economy: "y", premium_economy: "y", business: "c", first: "f" }[cabin];
    var tc = "https://www.trip.com/flights/showfarefirst?dcity=" + from.toLowerCase() +
      "&acity=" + to.toLowerCase() + "&ddate=" + q.depart +
      (rt ? "&rdate=" + q.returnDate : "") +
      "&triptype=" + (rt ? "rt" : "ow") + "&class=" + tcClass +
      "&quantity=" + pax + "&locale=en-US&curr=USD";
    list.push({
      id: "tripcom", name: "Trip.com", group: "compare",
      tagline: "Often strong on Asia routes, including to and from Dhaka.",
      url: tc,
      carries: "Route, dates, passengers, cabin" +
        (cabin === "premium_economy" ? " (premium economy not offered in Trip.com links — opens economy)" : "") + ".",
      manual: false
    });

    // Qatar Airways — no stable public pre-filled search URL exists, so the
    // card links to the official site and says the route must be entered there.
    list.push({
      id: "qatar", name: "Qatar Airways", group: "airline",
      tagline: "Book direct — usually one stop via Doha (DOH) to Dhaka.",
      url: "https://www.qatarairways.com/en-us/homepage.html",
      carries: "Qatar doesn't publish a stable pre-filled search link. Your route is shown on this card — enter it on their site.",
      manual: true
    });

    // Emirates — booking search is session-based; link to the booking hub.
    list.push({
      id: "emirates", name: "Emirates", group: "airline",
      tagline: "Book direct — usually one stop via Dubai (DXB) to Dhaka.",
      url: "https://www.emirates.com/us/english/book/",
      carries: "Emirates' search links are session-based, so this opens their booking page. Your route is shown on this card — enter it there.",
      manual: true
    });

    return list;
  }

  /* ── Hotel providers ─────────────────────────────────────────────────────
   * q = { destination, checkin, checkout, guests, rooms }
   *
   * Trip.com hotel lists are addressed by a numeric city id in the URL
   * (e.g. /hotels/list?city=733). TRIP_CITY_IDS only contains ids taken
   * from Trip.com's own published list URLs — never guessed:
   *   Dhaka 733, Paris 192, Tokyo 228, New York 633, Shanghai 2,
   *   London 338, Bali/Denpasar 723.
   * For any other destination the Trip.com card falls back to their hotel
   * home page and is flagged manual.
   */
  var TRIP_CITY_IDS = {
    "dhaka": 733,
    "paris": 192,
    "tokyo": 228,
    "new york": 633,
    "shanghai": 2,
    "london": 338,
    "bali": 723,
    "denpasar": 723,
    "denpasar (bali)": 723
  };

  function tripCityId(destination) {
    var key = String(destination || "").toLowerCase().trim();
    if (Object.prototype.hasOwnProperty.call(TRIP_CITY_IDS, key)) return TRIP_CITY_IDS[key];
    // tolerate "Dhaka, Bangladesh" style input
    var first = key.split(",")[0].trim();
    return Object.prototype.hasOwnProperty.call(TRIP_CITY_IDS, first) ? TRIP_CITY_IDS[first] : null;
  }

  function hotelProviders(q) {
    var dest = String(q.destination || "").trim();
    var guests = Math.max(1, parseInt(q.guests, 10) || 2);
    var rooms = Math.max(1, parseInt(q.rooms, 10) || 1);
    var list = [];

    list.push({
      id: "booking", name: "Booking.com", group: "hotels",
      tagline: "The widest hotel selection worldwide.",
      url: "https://www.booking.com/searchresults.html?ss=" + enc(dest) +
        "&checkin=" + q.checkin + "&checkout=" + q.checkout +
        "&group_adults=" + guests + "&no_rooms=" + rooms + "&group_children=0",
      carries: "Destination, dates, guests, rooms.",
      manual: false
    });

    list.push({
      id: "expedia-hotels", name: "Expedia", group: "hotels",
      tagline: "Bundle with flights; strong US inventory.",
      url: "https://www.expedia.com/Hotel-Search?destination=" + enc(dest) +
        "&startDate=" + q.checkin + "&endDate=" + q.checkout +
        "&rooms=" + rooms + "&adults=" + guests,
      carries: "Destination, dates, guests, rooms.",
      manual: false
    });

    list.push({
      id: "agoda", name: "Agoda", group: "hotels",
      tagline: "Especially strong across Asia, including Bangladesh.",
      url: "https://www.agoda.com/search?textToSearch=" + enc(dest) +
        "&checkIn=" + q.checkin + "&checkOut=" + q.checkout +
        "&rooms=" + rooms + "&adults=" + guests + "&children=0",
      carries: "Destination, dates, guests, rooms.",
      manual: false
    });

    list.push({
      id: "hotelscom", name: "Hotels.com", group: "hotels",
      tagline: "Expedia Group inventory with a rewards programme.",
      url: "https://www.hotels.com/Hotel-Search?destination=" + enc(dest) +
        "&startDate=" + q.checkin + "&endDate=" + q.checkout +
        "&rooms=" + rooms + "&adults=" + guests,
      carries: "Destination, dates, guests, rooms.",
      manual: false
    });

    var cityId = tripCityId(dest);
    if (cityId) {
      list.push({
        id: "tripcom-hotels", name: "Trip.com", group: "hotels",
        tagline: "Competitive across Asia-Pacific cities.",
        url: "https://www.trip.com/hotels/list?city=" + cityId +
          "&checkin=" + q.checkin + "&checkout=" + q.checkout +
          "&adult=" + guests + "&children=0&crn=" + rooms +
          "&curr=USD&locale=en-US",
        carries: "Destination, dates, guests, rooms.",
        manual: false
      });
    } else {
      list.push({
        id: "tripcom-hotels", name: "Trip.com", group: "hotels",
        tagline: "Competitive across Asia-Pacific cities.",
        url: "https://www.trip.com/hotels/",
        carries: "Trip.com addresses hotel lists by its own city index, so this opens their hotels home page — search \"" + dest + "\" there with your dates.",
        manual: true
      });
    }

    return list;
  }

  return {
    flightProviders: flightProviders,
    hotelProviders: hotelProviders,
    tripCityId: tripCityId,
    TRIP_CITY_IDS: TRIP_CITY_IDS,
    _fmt: { yyMMdd: yyMMdd, mdy: mdy }
  };
});

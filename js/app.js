/*
 * ubookair — UI logic
 * Tabs, airport autocomplete, validation, and rendering provider cards
 * from js/providers.js. If a live API feed is configured (js/config.js),
 * real offers from js/api.js render above the provider cards.
 */
(function () {
  "use strict";

  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function fmtDate(iso) {
    if (!iso) return "";
    var d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
  }

  /* ── Tabs ─────────────────────────────────────────────────────────── */
  var tabs = document.querySelectorAll(".tab");
  function activateTab(name) {
    tabs.forEach(function (t) {
      var on = t.getAttribute("data-tab") === name;
      t.classList.toggle("active", on);
      t.setAttribute("aria-selected", on ? "true" : "false");
    });
    $("flight-form").hidden = name !== "flights";
    $("hotel-form").hidden = name !== "hotels";
  }
  tabs.forEach(function (t) {
    t.addEventListener("click", function () { activateTab(t.getAttribute("data-tab")); });
  });

  /* ── Airport autocomplete ─────────────────────────────────────────── */
  function wireAirport(inputId, codeId, listId) {
    var input = $(inputId), code = $(codeId), list = $(listId);

    function close() { list.hidden = true; list.innerHTML = ""; }

    function open() {
      var hits = window.UBAirports.searchAirports(input.value, 8);
      if (!hits.length) { close(); return; }
      list.innerHTML = hits.map(function (a) {
        return '<li data-code="' + esc(a.code) + '" data-city="' + esc(a.city) + '">' +
          '<span><span class="ac-main">' + esc(a.city) + '</span>' +
          '<span class="ac-sub">' + esc(a.name) + " · " + esc(a.country) + "</span></span>" +
          '<span class="ac-code">' + esc(a.code) + "</span></li>";
      }).join("");
      list.hidden = false;
      Array.prototype.forEach.call(list.querySelectorAll("li"), function (li) {
        li.addEventListener("mousedown", function (e) {
          e.preventDefault();
          input.value = li.getAttribute("data-city") + " (" + li.getAttribute("data-code") + ")";
          code.value = li.getAttribute("data-code");
          close();
        });
      });
    }

    input.addEventListener("input", function () { code.value = ""; open(); });
    input.addEventListener("focus", function () { if (input.value) open(); });
    input.addEventListener("blur", function () { setTimeout(close, 120); });
    return {
      resolve: function () {
        if (code.value) return code.value;
        var hits = window.UBAirports.searchAirports(input.value, 1);
        if (hits.length) {
          code.value = hits[0].code;
          input.value = hits[0].city + " (" + hits[0].code + ")";
          return hits[0].code;
        }
        return "";
      }
    };
  }

  var fromField = wireAirport("from-input", "from-code", "from-list");
  var toField = wireAirport("to-input", "to-code", "to-list");

  $("swap-btn").addEventListener("click", function () {
    var fi = $("from-input"), ti = $("to-input"), fc = $("from-code"), tc = $("to-code");
    var v = fi.value, c = fc.value;
    fi.value = ti.value; fc.value = tc.value;
    ti.value = v; tc.value = c;
  });

  /* ── Trip type toggle ─────────────────────────────────────────────── */
  function tripType() {
    var el = document.querySelector('input[name="trip"]:checked');
    return el ? el.value : "roundtrip";
  }
  document.querySelectorAll('input[name="trip"]').forEach(function (r) {
    r.addEventListener("change", function () {
      var ow = tripType() === "oneway";
      $("return-date").disabled = ow;
      $("return-field").style.opacity = ow ? ".45" : "1";
    });
  });

  /* ── Popular route chips ──────────────────────────────────────────── */
  document.querySelectorAll(".chip").forEach(function (chip) {
    chip.addEventListener("click", function () {
      var f = window.UBAirports.byCode(chip.getAttribute("data-from"));
      var t = window.UBAirports.byCode(chip.getAttribute("data-to"));
      if (!f || !t) return;
      activateTab("flights");
      $("from-input").value = f.city + " (" + f.code + ")"; $("from-code").value = f.code;
      $("to-input").value = t.city + " (" + t.code + ")"; $("to-code").value = t.code;
      $("flight-form").dispatchEvent(new Event("submit", { cancelable: true }));
    });
  });

  /* ── Card rendering ───────────────────────────────────────────────── */
  function cardHTML(p, routeLine, btnLabel) {
    var badge = p.manual
      ? '<span class="badge manual">Enter route on site</span>'
      : (p.group === "airline"
          ? '<span class="badge direct">Airline direct</span>'
          : '<span class="badge">Comparison site</span>');
    return '<article class="pcard">' +
      '<div class="pcard-top"><span class="pcard-name">' + esc(p.name) + "</span>" + badge + "</div>" +
      '<p class="pcard-tag">' + esc(p.tagline) + "</p>" +
      '<p class="pcard-route">' + routeLine + "</p>" +
      '<p class="pcard-carries">' + esc(p.carries) + "</p>" +
      '<a class="btn-see" href="' + esc(p.url) + '" target="_blank" rel="noopener">' + esc(btnLabel) + "</a>" +
      "</article>";
  }

  function showResults(title) {
    $("results").hidden = false;
    $("results-title").textContent = title;
    $("results").scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ── Flights ──────────────────────────────────────────────────────── */
  $("flight-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("flight-error");
    err.hidden = true;

    var from = fromField.resolve();
    var to = toField.resolve();
    var depart = $("depart").value;
    var ret = $("return-date").value;
    var tt = tripType();
    var pax = $("pax").value;
    var cabin = $("cabin").value;

    function fail(msg) { err.textContent = msg; err.hidden = false; }
    if (!from) return fail("Please choose a departure airport from the list.");
    if (!to) return fail("Please choose a destination airport from the list.");
    if (from === to) return fail("Departure and destination can't be the same airport.");
    if (!depart) return fail("Please pick a departure date.");
    if (tt === "roundtrip") {
      if (!ret) return fail("Please pick a return date, or switch to One way.");
      if (ret < depart) return fail("The return date is before the departure date.");
    }

    var q = {
      from: from, to: to, depart: depart,
      returnDate: tt === "roundtrip" ? ret : null,
      tripType: tt, passengers: pax, cabin: cabin
    };

    var fromA = window.UBAirports.byCode(from), toA = window.UBAirports.byCode(to);
    var cabinLabel = $("cabin").selectedOptions[0].textContent;
    var title = fromA.city + " → " + toA.city + " · " + fmtDate(depart) +
      (tt === "roundtrip" ? " → " + fmtDate(ret) : " · one way") +
      " · " + pax + (pax === "1" ? " adult" : " adults") + " · " + cabinLabel;
    showResults(title);

    var routeLine =
      '<strong>' + esc(from) + '</strong><span class="arrow">→</span><strong>' + esc(to) + "</strong>" +
      " · " + esc(fmtDate(depart)) +
      (tt === "roundtrip" ? ' · back <strong>' + esc(fmtDate(ret)) + "</strong>" : " · one way") +
      " · " + esc(pax) + " adult" + (pax === "1" ? "" : "s") + " · " + esc(cabinLabel);

    var providers = window.UBProviders.flightProviders(q);
    var compare = providers.filter(function (p) { return p.group === "compare"; });
    var airlines = providers.filter(function (p) { return p.group === "airline"; });

    $("provider-groups").innerHTML =
      '<h3 class="group-title">Price comparison sites</h3>' +
      '<p class="group-sub">These search hundreds of airlines and agencies at once. Prices are live on their sites — we never guess a fare.</p>' +
      '<div class="cards">' + compare.map(function (p) { return cardHTML(p, routeLine, "See prices on " + p.name); }).join("") + "</div>" +
      '<h3 class="group-title">Airlines — book direct</h3>' +
      '<p class="group-sub">Sometimes the airline\'s own site wins: easier changes, full frequent-flyer credit, no agency fees.</p>' +
      '<div class="cards">' + airlines.map(function (p) { return cardHTML(p, routeLine, "Go to " + p.name); }).join("") + "</div>";

    // Live API layer (no-op in deep-link mode).
    $("live-results").innerHTML = "";
    var status = $("api-status");
    status.className = "results-note";
    status.textContent = "Checking live fare feed…";
    window.UBApi.searchFlights(q).then(function (res) {
      if (res.mode === "live" && res.offers && res.offers.length) {
        status.className = "results-note live-on";
        status.textContent = "Live fares from Duffel are shown first — booking still happens with the airline or agency.";
        $("live-results").innerHTML =
          '<h3 class="group-title">Live fares</h3><div class="cards">' +
          res.offers.slice(0, 9).map(function (o) {
            return '<article class="pcard live-card">' +
              '<div class="pcard-top"><span class="pcard-name">' + esc(o.airline || "Airline") + '</span><span class="badge direct">Live fare</span></div>' +
              '<p class="live-price">' + esc(o.currency) + " " + esc(o.totalAmount) + "</p>" +
              '<p class="pcard-carries">Live price returned by the Duffel fare feed for this exact search.</p>' +
              "</article>";
          }).join("") + "</div>";
      } else if (res.mode === "error") {
        status.textContent = "The live fare feed returned an error (" + res.message + "), so we're comparing on provider sites below.";
      } else {
        status.textContent = "Live fare feed isn't connected yet — comparing on provider sites below. " + (res.reason || "");
      }
    });
  });

  /* ── Hotels ───────────────────────────────────────────────────────── */
  var cityList = $("city-list");
  cityList.innerHTML = window.UBAirports.cities().map(function (c) {
    return '<option value="' + esc(c) + '">';
  }).join("");

  $("hotel-form").addEventListener("submit", function (e) {
    e.preventDefault();
    var err = $("hotel-error");
    err.hidden = true;

    var dest = $("hotel-dest").value.trim();
    var ci = $("checkin").value, co = $("checkout").value;
    var guests = $("guests").value, rooms = $("rooms").value;

    function fail(msg) { err.textContent = msg; err.hidden = false; }
    if (!dest) return fail("Please enter a destination city.");
    if (!ci || !co) return fail("Please pick check-in and check-out dates.");
    if (co <= ci) return fail("Check-out must be after check-in.");

    var nights = Math.round((new Date(co) - new Date(ci)) / 86400000);
    showResults("Hotels in " + dest + " · " + fmtDate(ci) + " → " + fmtDate(co) +
      " · " + nights + (nights === 1 ? " night" : " nights") +
      " · " + guests + " guest" + (guests === "1" ? "" : "s") + " · " + rooms + " room" + (rooms === "1" ? "" : "s"));

    var routeLine = "<strong>" + esc(dest) + "</strong> · " + esc(fmtDate(ci)) +
      ' <span class="arrow">→</span> ' + esc(fmtDate(co)) + " · " + nights + " night" + (nights === 1 ? "" : "s");

    var providers = window.UBProviders.hotelProviders({
      destination: dest, checkin: ci, checkout: co, guests: guests, rooms: rooms
    });

    $("provider-groups").innerHTML =
      '<h3 class="group-title">Hotel sites</h3>' +
      '<p class="group-sub">The same room can cost noticeably different amounts on different sites. Rates are live on each site — we never guess a price.</p>' +
      '<div class="cards">' + providers.map(function (p) { return cardHTML(p, routeLine, "See prices on " + p.name); }).join("") + "</div>" +
      '<p class="group-sub" style="margin-top:16px">Coming soon: live in-page hotel results here via LiteAPI — the same feed that powers StayBook — once its key is added in <em>js/config.js</em>.</p>';

    $("live-results").innerHTML = "";
    var status = $("api-status");
    status.className = "results-note";
    status.textContent = "Checking live hotel feed…";
    window.UBApi.searchHotels({ destination: dest, checkin: ci, checkout: co, guests: guests, rooms: rooms })
      .then(function (res) {
        if (res.mode === "live" && res.hotels && res.hotels.length) {
          status.className = "results-note live-on";
          status.textContent = "Live hotel rates from LiteAPI are shown first.";
          $("live-results").innerHTML =
            '<h3 class="group-title">Live rates</h3><div class="cards">' +
            res.hotels.slice(0, 9).map(function (h) {
              return '<article class="pcard live-card">' +
                '<div class="pcard-top"><span class="pcard-name">' + esc(h.name || "Hotel") + '</span><span class="badge direct">Live rate</span></div>' +
                '<p class="live-price">' + esc(h.currency || "") + " " + esc(h.totalAmount || "") + "</p>" +
                '<p class="pcard-carries">Live rate returned by the LiteAPI feed for these dates.</p>' +
                "</article>";
            }).join("") + "</div>";
        } else if (res.mode === "error") {
          status.textContent = "The live hotel feed returned an error (" + res.message + "), so we're comparing on provider sites below.";
        } else {
          status.textContent = "Live hotel feed isn't connected yet — comparing on provider sites below. " + (res.reason || "");
        }
      });
  });

  $("year").textContent = new Date().getFullYear();
})();

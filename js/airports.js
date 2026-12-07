/*
 * ubookair — airport dataset + search
 * Real IATA airport data (code, airport name, city, country).
 * Ordered roughly by prominence so ties in search ranking favour major hubs.
 * UMD: works in the browser (window.UBAirports) and in Node (module.exports)
 * so the exact same code can be unit-tested.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  root.UBAirports = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  // [IATA, airport name, city, country]
  var AIRPORTS = [
    // ── Bangladesh & South Asia (home corridor first) ──────────────────────
    ["DAC", "Hazrat Shahjalal International Airport", "Dhaka", "Bangladesh"],
    ["CGP", "Shah Amanat International Airport", "Chattogram", "Bangladesh"],
    ["ZYL", "Osmani International Airport", "Sylhet", "Bangladesh"],
    ["CXB", "Cox's Bazar Airport", "Cox's Bazar", "Bangladesh"],
    ["RJH", "Shah Makhdum Airport", "Rajshahi", "Bangladesh"],
    ["JSR", "Jashore Airport", "Jashore", "Bangladesh"],
    ["DEL", "Indira Gandhi International Airport", "Delhi", "India"],
    ["BOM", "Chhatrapati Shivaji Maharaj International Airport", "Mumbai", "India"],
    ["BLR", "Kempegowda International Airport", "Bengaluru", "India"],
    ["MAA", "Chennai International Airport", "Chennai", "India"],
    ["CCU", "Netaji Subhas Chandra Bose International Airport", "Kolkata", "India"],
    ["HYD", "Rajiv Gandhi International Airport", "Hyderabad", "India"],
    ["COK", "Cochin International Airport", "Kochi", "India"],
    ["AMD", "Sardar Vallabhbhai Patel International Airport", "Ahmedabad", "India"],
    ["PNQ", "Pune Airport", "Pune", "India"],
    ["KTM", "Tribhuvan International Airport", "Kathmandu", "Nepal"],
    ["MLE", "Velana International Airport", "Malé", "Maldives"],
    ["CMB", "Bandaranaike International Airport", "Colombo", "Sri Lanka"],
    ["KHI", "Jinnah International Airport", "Karachi", "Pakistan"],
    ["LHE", "Allama Iqbal International Airport", "Lahore", "Pakistan"],
    ["ISB", "Islamabad International Airport", "Islamabad", "Pakistan"],

    // ── Gulf & Middle East (main DAC connecting hubs) ──────────────────────
    ["DOH", "Hamad International Airport", "Doha", "Qatar"],
    ["DXB", "Dubai International Airport", "Dubai", "United Arab Emirates"],
    ["DWC", "Al Maktoum International Airport", "Dubai", "United Arab Emirates"],
    ["AUH", "Zayed International Airport", "Abu Dhabi", "United Arab Emirates"],
    ["SHJ", "Sharjah International Airport", "Sharjah", "United Arab Emirates"],
    ["RUH", "King Khalid International Airport", "Riyadh", "Saudi Arabia"],
    ["JED", "King Abdulaziz International Airport", "Jeddah", "Saudi Arabia"],
    ["DMM", "King Fahd International Airport", "Dammam", "Saudi Arabia"],
    ["MCT", "Muscat International Airport", "Muscat", "Oman"],
    ["KWI", "Kuwait International Airport", "Kuwait City", "Kuwait"],
    ["BAH", "Bahrain International Airport", "Manama", "Bahrain"],
    ["TLV", "Ben Gurion Airport", "Tel Aviv", "Israel"],
    ["AMM", "Queen Alia International Airport", "Amman", "Jordan"],
    ["BEY", "Beirut Rafic Hariri International Airport", "Beirut", "Lebanon"],
    ["IST", "Istanbul Airport", "Istanbul", "Türkiye"],
    ["SAW", "Sabiha Gökçen International Airport", "Istanbul", "Türkiye"],

    // ── North America ──────────────────────────────────────────────────────
    ["JFK", "John F. Kennedy International Airport", "New York", "United States"],
    ["LGA", "LaGuardia Airport", "New York", "United States"],
    ["EWR", "Newark Liberty International Airport", "Newark", "United States"],
    ["LAX", "Los Angeles International Airport", "Los Angeles", "United States"],
    ["SFO", "San Francisco International Airport", "San Francisco", "United States"],
    ["ORD", "O'Hare International Airport", "Chicago", "United States"],
    ["MDW", "Chicago Midway International Airport", "Chicago", "United States"],
    ["ATL", "Hartsfield–Jackson Atlanta International Airport", "Atlanta", "United States"],
    ["DFW", "Dallas/Fort Worth International Airport", "Dallas", "United States"],
    ["DAL", "Dallas Love Field", "Dallas", "United States"],
    ["IAH", "George Bush Intercontinental Airport", "Houston", "United States"],
    ["DEN", "Denver International Airport", "Denver", "United States"],
    ["SEA", "Seattle–Tacoma International Airport", "Seattle", "United States"],
    ["BOS", "Logan International Airport", "Boston", "United States"],
    ["MIA", "Miami International Airport", "Miami", "United States"],
    ["FLL", "Fort Lauderdale–Hollywood International Airport", "Fort Lauderdale", "United States"],
    ["MCO", "Orlando International Airport", "Orlando", "United States"],
    ["TPA", "Tampa International Airport", "Tampa", "United States"],
    ["LAS", "Harry Reid International Airport", "Las Vegas", "United States"],
    ["PHX", "Phoenix Sky Harbor International Airport", "Phoenix", "United States"],
    ["SAN", "San Diego International Airport", "San Diego", "United States"],
    ["SLC", "Salt Lake City International Airport", "Salt Lake City", "United States"],
    ["PDX", "Portland International Airport", "Portland", "United States"],
    ["AUS", "Austin–Bergstrom International Airport", "Austin", "United States"],
    ["BNA", "Nashville International Airport", "Nashville", "United States"],
    ["DTW", "Detroit Metropolitan Wayne County Airport", "Detroit", "United States"],
    ["MSP", "Minneapolis–Saint Paul International Airport", "Minneapolis", "United States"],
    ["CLT", "Charlotte Douglas International Airport", "Charlotte", "United States"],
    ["RDU", "Raleigh–Durham International Airport", "Raleigh", "United States"],
    ["IAD", "Washington Dulles International Airport", "Washington DC", "United States"],
    ["DCA", "Ronald Reagan Washington National Airport", "Washington DC", "United States"],
    ["BWI", "Baltimore/Washington International Airport", "Baltimore", "United States"],
    ["PHL", "Philadelphia International Airport", "Philadelphia", "United States"],
    ["YYZ", "Toronto Pearson International Airport", "Toronto", "Canada"],
    ["YVR", "Vancouver International Airport", "Vancouver", "Canada"],
    ["YYC", "Calgary International Airport", "Calgary", "Canada"],
    ["YUL", "Montréal–Trudeau International Airport", "Montreal", "Canada"],
    ["YOW", "Ottawa Macdonald–Cartier International Airport", "Ottawa", "Canada"],
    ["MEX", "Mexico City International Airport", "Mexico City", "Mexico"],
    ["CUN", "Cancún International Airport", "Cancún", "Mexico"],

    // ── Europe ─────────────────────────────────────────────────────────────
    ["LHR", "Heathrow Airport", "London", "United Kingdom"],
    ["LGW", "Gatwick Airport", "London", "United Kingdom"],
    ["STN", "Stansted Airport", "London", "United Kingdom"],
    ["LTN", "Luton Airport", "London", "United Kingdom"],
    ["MAN", "Manchester Airport", "Manchester", "United Kingdom"],
    ["BHX", "Birmingham Airport", "Birmingham", "United Kingdom"],
    ["EDI", "Edinburgh Airport", "Edinburgh", "United Kingdom"],
    ["DUB", "Dublin Airport", "Dublin", "Ireland"],
    ["CDG", "Paris Charles de Gaulle Airport", "Paris", "France"],
    ["ORY", "Paris Orly Airport", "Paris", "France"],
    ["FRA", "Frankfurt am Main Airport", "Frankfurt", "Germany"],
    ["MUC", "Munich Airport", "Munich", "Germany"],
    ["BER", "Berlin Brandenburg Airport", "Berlin", "Germany"],
    ["HAM", "Hamburg Airport", "Hamburg", "Germany"],
    ["DUS", "Düsseldorf Airport", "Düsseldorf", "Germany"],
    ["CGN", "Cologne Bonn Airport", "Cologne", "Germany"],
    ["STR", "Stuttgart Airport", "Stuttgart", "Germany"],
    ["AMS", "Amsterdam Airport Schiphol", "Amsterdam", "Netherlands"],
    ["BRU", "Brussels Airport", "Brussels", "Belgium"],
    ["ZRH", "Zurich Airport", "Zurich", "Switzerland"],
    ["GVA", "Geneva Airport", "Geneva", "Switzerland"],
    ["VIE", "Vienna International Airport", "Vienna", "Austria"],
    ["PRG", "Václav Havel Airport Prague", "Prague", "Czechia"],
    ["WAW", "Warsaw Chopin Airport", "Warsaw", "Poland"],
    ["MAD", "Adolfo Suárez Madrid–Barajas Airport", "Madrid", "Spain"],
    ["BCN", "Josep Tarradellas Barcelona–El Prat Airport", "Barcelona", "Spain"],
    ["LIS", "Humberto Delgado Airport", "Lisbon", "Portugal"],
    ["FCO", "Leonardo da Vinci Fiumicino Airport", "Rome", "Italy"],
    ["MXP", "Milan Malpensa Airport", "Milan", "Italy"],
    ["LIN", "Milan Linate Airport", "Milan", "Italy"],
    ["ATH", "Athens International Airport", "Athens", "Greece"],
    ["SKG", "Thessaloniki Airport", "Thessaloniki", "Greece"],
    ["CPH", "Copenhagen Airport", "Copenhagen", "Denmark"],
    ["ARN", "Stockholm Arlanda Airport", "Stockholm", "Sweden"],
    ["OSL", "Oslo Gardermoen Airport", "Oslo", "Norway"],
    ["HEL", "Helsinki-Vantaa Airport", "Helsinki", "Finland"],
    ["KEF", "Keflavík International Airport", "Reykjavík", "Iceland"],
    ["BUD", "Budapest Liszt Ferenc International Airport", "Budapest", "Hungary"],
    ["OTP", "Henri Coandă International Airport", "Bucharest", "Romania"],
    ["SOF", "Sofia Airport", "Sofia", "Bulgaria"],
    ["ZAG", "Franjo Tuđman Airport", "Zagreb", "Croatia"],
    ["BEG", "Belgrade Nikola Tesla Airport", "Belgrade", "Serbia"],

    // ── Asia-Pacific ───────────────────────────────────────────────────────
    ["SIN", "Singapore Changi Airport", "Singapore", "Singapore"],
    ["KUL", "Kuala Lumpur International Airport", "Kuala Lumpur", "Malaysia"],
    ["BKK", "Suvarnabhumi Airport", "Bangkok", "Thailand"],
    ["DMK", "Don Mueang International Airport", "Bangkok", "Thailand"],
    ["HKT", "Phuket International Airport", "Phuket", "Thailand"],
    ["CNX", "Chiang Mai International Airport", "Chiang Mai", "Thailand"],
    ["HAN", "Noi Bai International Airport", "Hanoi", "Vietnam"],
    ["SGN", "Tan Son Nhat International Airport", "Ho Chi Minh City", "Vietnam"],
    ["DAD", "Da Nang International Airport", "Da Nang", "Vietnam"],
    ["HKG", "Hong Kong International Airport", "Hong Kong", "Hong Kong"],
    ["TPE", "Taiwan Taoyuan International Airport", "Taipei", "Taiwan"],
    ["ICN", "Incheon International Airport", "Seoul", "South Korea"],
    ["GMP", "Gimpo International Airport", "Seoul", "South Korea"],
    ["NRT", "Narita International Airport", "Tokyo", "Japan"],
    ["HND", "Tokyo Haneda Airport", "Tokyo", "Japan"],
    ["KIX", "Kansai International Airport", "Osaka", "Japan"],
    ["NGO", "Chubu Centrair International Airport", "Nagoya", "Japan"],
    ["FUK", "Fukuoka Airport", "Fukuoka", "Japan"],
    ["PEK", "Beijing Capital International Airport", "Beijing", "China"],
    ["PKX", "Beijing Daxing International Airport", "Beijing", "China"],
    ["PVG", "Shanghai Pudong International Airport", "Shanghai", "China"],
    ["SHA", "Shanghai Hongqiao International Airport", "Shanghai", "China"],
    ["CAN", "Guangzhou Baiyun International Airport", "Guangzhou", "China"],
    ["SZX", "Shenzhen Bao'an International Airport", "Shenzhen", "China"],
    ["CTU", "Chengdu Tianfu International Airport", "Chengdu", "China"],
    ["MNL", "Ninoy Aquino International Airport", "Manila", "Philippines"],
    ["CEB", "Mactan–Cebu International Airport", "Cebu", "Philippines"],
    ["CGK", "Soekarno–Hatta International Airport", "Jakarta", "Indonesia"],
    ["DPS", "Ngurah Rai International Airport", "Denpasar (Bali)", "Indonesia"],
    ["RGN", "Yangon International Airport", "Yangon", "Myanmar"],

    // ── Oceania ────────────────────────────────────────────────────────────
    ["SYD", "Sydney Kingsford Smith Airport", "Sydney", "Australia"],
    ["MEL", "Melbourne Airport", "Melbourne", "Australia"],
    ["BNE", "Brisbane Airport", "Brisbane", "Australia"],
    ["PER", "Perth Airport", "Perth", "Australia"],
    ["ADL", "Adelaide Airport", "Adelaide", "Australia"],
    ["AKL", "Auckland Airport", "Auckland", "New Zealand"],
    ["WLG", "Wellington International Airport", "Wellington", "New Zealand"],

    // ── Africa ─────────────────────────────────────────────────────────────
    ["CAI", "Cairo International Airport", "Cairo", "Egypt"],
    ["ADD", "Addis Ababa Bole International Airport", "Addis Ababa", "Ethiopia"],
    ["NBO", "Jomo Kenyatta International Airport", "Nairobi", "Kenya"],
    ["JNB", "O.R. Tambo International Airport", "Johannesburg", "South Africa"],
    ["CPT", "Cape Town International Airport", "Cape Town", "South Africa"],
    ["LOS", "Murtala Muhammed International Airport", "Lagos", "Nigeria"],
    ["CMN", "Mohammed V International Airport", "Casablanca", "Morocco"],

    // ── South America ──────────────────────────────────────────────────────
    ["GRU", "São Paulo/Guarulhos International Airport", "São Paulo", "Brazil"],
    ["GIG", "Rio Galeão International Airport", "Rio de Janeiro", "Brazil"],
    ["EZE", "Ministro Pistarini International Airport", "Buenos Aires", "Argentina"],
    ["SCL", "Arturo Merino Benítez International Airport", "Santiago", "Chile"],
    ["LIM", "Jorge Chávez International Airport", "Lima", "Peru"],
    ["BOG", "El Dorado International Airport", "Bogotá", "Colombia"],
    ["PTY", "Tocumen International Airport", "Panama City", "Panama"]
  ];

  function toObj(row) {
    return { code: row[0], name: row[1], city: row[2], country: row[3] };
  }

  function norm(s) {
    return String(s || "").toLowerCase().trim();
  }

  function score(a, q) {
    var code = a.code.toLowerCase();
    var city = norm(a.city);
    var name = norm(a.name);
    var country = norm(a.country);
    if (code === q) return 100;
    if (code.indexOf(q) === 0) return 80;
    if (city.indexOf(q) === 0) return 70;
    if (name.indexOf(q) === 0) return 60;
    if (city.indexOf(q) !== -1) return 50;
    if (name.indexOf(q) !== -1) return 40;
    if (country.indexOf(q) === 0) return 30;
    if (country.indexOf(q) !== -1) return 20;
    return 0;
  }

  /** Search airports by code, city, airport name or country. Returns objects. */
  function searchAirports(query, limit) {
    var q = norm(query);
    limit = limit || 8;
    if (!q) return [];
    var hits = [];
    for (var i = 0; i < AIRPORTS.length; i++) {
      var a = toObj(AIRPORTS[i]);
      var s = score(a, q);
      if (s > 0) hits.push({ a: a, s: s, i: i });
    }
    hits.sort(function (x, y) { return (y.s - x.s) || (x.i - y.i); });
    return hits.slice(0, limit).map(function (h) { return h.a; });
  }

  function byCode(code) {
    var c = String(code || "").toUpperCase();
    for (var i = 0; i < AIRPORTS.length; i++) {
      if (AIRPORTS[i][0] === c) return toObj(AIRPORTS[i]);
    }
    return null;
  }

  /** Distinct city names (for the hotel destination suggestions). */
  function cities() {
    var seen = {}, out = [];
    AIRPORTS.forEach(function (r) {
      if (!seen[r[2]]) { seen[r[2]] = true; out.push(r[2]); }
    });
    return out;
  }

  return {
    AIRPORTS: AIRPORTS.map(toObj),
    searchAirports: searchAirports,
    byCode: byCode,
    cities: cities
  };
});

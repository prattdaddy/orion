// ORION Retro — engine/life.js: the living-world layer (package E1). @orion-tools
// Real clock, real sun and moon, real seasons and holidays at real places; the story calendar (story day N, act);
// people with hours; barks; party talk; doors that lock by the hour. SPEC-V3.md is the contract.
// Everything above the "BROWSER RUNTIME" line is pure and runs in the node tools (validate, simulate, coverage...).
(function (G) {
  "use strict";
  if (!G) return;
  // ------------------------------------------------------------------ registries (engine.js makes the same ones)
  G.hooks = G.hooks || {};
  if (!G.on) G.on = function (name, fn) { (G.hooks[name] = G.hooks[name] || []).push(fn); return fn; };
  for (const k of ["cmd", "cmdSpec", "cmdSim", "conds", "condCheck", "condNum", "condWords", "tileDrawers", "people", "barks", "talks"]) G[k] = G[k] || {};
  G.condTerms = G.condTerms || [];
  const L = (G.life = G.life || {});

  // ------------------------------------------------------------------ constants
  const SLOTS = ["early", "morning", "afternoon", "evening", "night", "late"];
  const SLOT_NAME = { early: "Early", morning: "Morning", afternoon: "Afternoon", evening: "Evening", night: "Night", late: "Late night" };
  const SLOT_WORD = { early: "early morning", morning: "morning", afternoon: "afternoon", evening: "evening", night: "night", late: "the middle of the night" };
  const WD = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
  const WDN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const SUN = ["night", "dawn", "day", "dusk"];
  const SEASONS = ["spring", "summer", "autumn", "winter"];
  const MOON = ["new", "waxing_crescent", "first_quarter", "waxing_gibbous", "full", "waning_gibbous", "last_quarter", "waning_crescent"];
  const MOON_WORD = { new: "new moon", waxing_crescent: "thin crescent moon", first_quarter: "half moon", waxing_gibbous: "nearly full moon", full: "full moon", waning_gibbous: "waning moon", last_quarter: "half moon", waning_crescent: "thin crescent moon" };
  const WEATHER = ["clear", "overcast", "rain", "storm", "fog", "frost", "snow", "wind", "heat", "whiteout"];
  const IDLES = ["wander", "pace", "loop", "look", "sit", "work", "read", "fish", "sweep", "phone", "sleep", "with"];
  Object.assign(L, { SLOTS, SLOT_NAME, SLOT_WORD, WD, WDN, MONTHS, SUN, SEASONS, MOON, WEATHER, IDLES });
  const slotOfHour = (h) => (h >= 21 || h < 1 ? "night" : h < 5 ? "late" : h < 8 ? "early" : h < 12 ? "morning" : h < 17 ? "afternoon" : "evening");
  L.slotOfHour = slotOfHour;
  const cmp = (a, op, b) => (op === ">=" ? a >= b : op === "<=" ? a <= b : op === "==" ? a === b : op === "<" ? a < b : a > b);
  L.cmp = cmp;

  // ------------------------------------------------------------------ places: real coordinates and time zones
  // Arden is the player's place if E2's consent question says so (L.setHome), else the reference point the UE5
  // version uses. tz null = the player's own system clock; "home" = whatever Arden uses.
  // A player who declines the location question keeps their own clock, so the reference longitude slides by their
  // offset from US Eastern: the sun over Arden then rises and sets in step with the player's own day.
  const HOME_REF = { lat: 38.90, lon: -82.30, tz: null };
  try {
    const now = new Date(), mine = -now.getTimezoneOffset() / 60;
    const p = new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", timeZoneName: "shortOffset" }).formatToParts(now).find((x) => x.type === "timeZoneName");
    const m = p && p.value.match(/GMT([+-]\d+)(?::(\d+))?/), east = m ? +m[1] + (m[2] ? Math.sign(+m[1]) * +m[2] / 60 : 0) : -5;
    if (mine !== east) HOME_REF.lon = Math.round((((-82.30 + (mine - east) * 15) + 540) % 360 - 180) * 100) / 100;
  } catch (e) {}
  const HOME = Object.assign({ id: "home", name: "Arden" }, HOME_REF);
  const REGIONS = {
    home: HOME,
    dc: { id: "dc", name: "Washington", lat: 38.9, lon: -77.04, tz: "home" },
    rome: { id: "rome", name: "Rome", lat: 41.9, lon: 12.5, tz: "Europe/Rome", fb: 6 },
    levant: { id: "levant", name: "Amman", lat: 31.95, lon: 35.93, tz: "Asia/Amman", fb: 7 },
    port: { id: "port", name: "the port", lat: -53.16, lon: -70.91, tz: "America/Punta_Arenas", fb: 2 },
    station: { id: "station", name: "the station", lat: -77.85, lon: 166.67, tz: "Antarctica/McMurdo", fb: 18 },
    plateau: { id: "plateau", name: "the plateau", lat: -80, lon: 165, tz: "Antarctica/McMurdo", fb: 18 },
  };
  // map id -> region: exact ids first, then prefixes. Content adds to G.calendar.mapRegions or sets map.region / map.geo.
  const MAP_REGIONS = {
    south_port: "port", ss_town: "port", ss_ship: "port", sx_postal: "port",
    south_station: "station", sx_rec_room: "station", sx_hut: "station", ss_galley: "station", ss_lab: "station",
    dc_: "dc", dw_: "dc", rome_: "rome", ow_: "rome", rv_: "rome", lev_: "levant",
    south_: "plateau", sx_: "plateau", ss_: "plateau", dp_south: "plateau",
  };
  L.HOME_REF = HOME_REF;
  L.homeLocked = false;
  L.setHome = function (lat, lon, tz, opts) {
    if (L.homeLocked && !(opts && opts.force)) return false;
    if (typeof lat === "number" && typeof lon === "number" && isFinite(lat) && isFinite(lon)) { HOME.lat = lat; HOME.lon = lon; }
    if (tz !== undefined) HOME.tz = tz || null;
    L.flush(); return true;
  };
  L.resetHome = () => { Object.assign(HOME, HOME_REF); L.flush(); };
  L.home = () => HOME;
  const regionCache = {};
  function regionTable() { const c = G.calendar || {}; return Object.assign({}, REGIONS, c.regions || {}, { home: HOME }); }
  L.regions = regionTable;
  L.regionOf = function (mapId) {
    if (!mapId) return "home";
    if (regionCache[mapId]) return regionCache[mapId];
    const m = (G.maps || {})[mapId] || {}, tbl = Object.assign({}, MAP_REGIONS, (G.calendar || {}).mapRegions || {});
    let r = m.region || null;
    if (!r && m.geo) r = "map:" + mapId;
    if (!r && tbl[mapId]) r = tbl[mapId];
    if (!r) { let best = ""; for (const k of Object.keys(tbl)) if (mapId.startsWith(k) && k.length > best.length) best = k; r = best ? tbl[best] : "home"; }
    return (regionCache[mapId] = r);
  };
  L.geo = function (mapId) {
    const r = L.regionOf(mapId);
    if (r.startsWith("map:")) { const g = G.maps[r.slice(4)].geo; return Object.assign({ id: r, tz: "home" }, g); }
    return regionTable()[r] || HOME;
  };

  // ------------------------------------------------------------------ the clock: real time (pinnable for tests)
  let PIN = null; // { ms } frozen, or { off } flowing
  L.now = () => (PIN ? (PIN.off != null ? Date.now() + PIN.off : PIN.ms) : Date.now());
  L.pinned = () => !!PIN;
  const FMT = {};
  function wallParts(ms, tz) {
    if (!tz) { const d = new Date(ms); return { y: d.getFullYear(), mo: d.getMonth(), d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), dow: d.getDay() }; }
    let f = FMT[tz];
    if (f === undefined) { try { f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", weekday: "short" }); } catch (e) { f = null; } FMT[tz] = f; }
    if (!f) return null;
    const o = {}; for (const p of f.formatToParts(new Date(ms))) o[p.type] = p.value;
    return { y: +o.year, mo: +o.month - 1, d: +o.day, h: +o.hour % 24, mi: +o.minute, dow: WD.indexOf(String(o.weekday).slice(0, 3).toLowerCase()) };
  }
  function fromWall(y, mo, d, h, mi, tz) {
    if (!tz || !wallParts(0, tz)) return new Date(y, mo, d, h, mi).getTime();
    const want = Date.UTC(y, mo, d, h, mi); let ms = want;
    for (let i = 0; i < 3; i++) { const p = wallParts(ms, tz); ms += want - Date.UTC(p.y, p.mo, p.d, p.h, p.mi); }
    return ms;
  }
  // a reference week with no holidays: Sun 8 Nov 2026 .. Sat 14 Nov 2026
  const dowIndex = (v) => (typeof v === "number" ? ((v % 7) + 7) % 7 : WD.indexOf(String(v).slice(0, 3).toLowerCase()));
  // pin({date:"2026-11-14", hour:22, minute:0, dow:"sat", tz:"America/New_York", flow:false}): Arden's wall clock
  L.pin = function (o) {
    if (!o) { PIN = null; L.flush(); return; }
    if (o.ms != null) { PIN = { ms: +o.ms }; L.flush(); return; } // an exact instant
    if (o.tz !== undefined) HOME.tz = o.tz || null;
    let y = 2026, mo = 10, d = 11; // Wed 11 Nov 2026
    if (o.date) { const m = String(o.date).match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (m) { y = +m[1]; mo = +m[2] - 1; d = +m[3]; } }
    else if (o.dow != null && dowIndex(o.dow) >= 0) { y = 2026; mo = 10; d = 8 + dowIndex(o.dow); }
    if (o.date && o.dow != null && dowIndex(o.dow) >= 0) { const cur = new Date(Date.UTC(y, mo, d)).getUTCDay(); d += (dowIndex(o.dow) - cur + 7) % 7; }
    const ms = fromWall(y, mo, d, o.hour != null ? +o.hour : 12, o.minute != null ? +o.minute : 0, HOME.tz);
    PIN = o.flow ? { off: ms - Date.now() } : { ms };
    L.flush();
  };
  L.unpin = () => { PIN = null; L.flush(); };
  L.advance = function (minutes) { if (!PIN) return; if (PIN.off != null) PIN.off += minutes * 60000; else PIN.ms += minutes * 60000; L.flush(); };
  let CK = {};
  L.flush = () => { CK = {}; for (const k in regionCache) delete regionCache[k]; };
  function wallFor(geo, ms) {
    const tz = geo.tz === "home" || geo.tz == null ? HOME.tz : geo.tz;
    if (geo.tz === "home" || geo.tz == null || geo === HOME) return wallParts(ms, HOME.tz);
    return wallParts(ms, tz) || wallParts(ms + (geo.fb || 0) * 3600000, HOME.tz);
  }
  // clock(mapId): the local wall clock where that map is
  L.clock = function (mapId) {
    const ms = L.now(), key = "c" + L.regionOf(mapId) + Math.floor(ms / 60000);
    if (CK[key]) return CK[key];
    const geo = L.geo(mapId), p = wallFor(geo, ms);
    const c = { ms, y: p.y, mo: p.mo, d: p.d, h: p.h, mi: p.mi, dow: p.dow, wd: WD[p.dow], slot: slotOfHour(p.h), region: geo.id, place: geo.name };
    return (CK[key] = c);
  };
  L.homeClock = () => L.clock(null);

  // ------------------------------------------------------------------ sun and moon (NOAA / Meeus low-precision)
  const rad = (x) => (x * Math.PI) / 180, deg = (x) => (x * 180) / Math.PI;
  L.sunAt = function (ms, lat, lon) {
    const jd = ms / 86400000 + 2440587.5, T = (jd - 2451545) / 36525;
    const L0 = (((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360) + 360) % 360;
    const M = 357.52911 + T * (35999.05029 - 0.0001537 * T), Mr = rad(M);
    const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
    const C = Math.sin(Mr) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * Mr) * (0.019993 - 0.000101 * T) + Math.sin(3 * Mr) * 0.000289;
    const om = 125.04 - 1934.136 * T, lam = L0 + C - 0.00569 - 0.00478 * Math.sin(rad(om));
    const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60, eps = eps0 + 0.00256 * Math.cos(rad(om));
    const dec = Math.asin(Math.sin(rad(eps)) * Math.sin(rad(lam)));
    const yy = Math.tan(rad(eps / 2)) ** 2, L0r = rad(L0);
    const eqt = 4 * deg(yy * Math.sin(2 * L0r) - 2 * e * Math.sin(Mr) + 4 * e * yy * Math.sin(Mr) * Math.cos(2 * L0r) - 0.5 * yy * yy * Math.sin(4 * L0r) - 1.25 * e * e * Math.sin(2 * Mr));
    const utcMin = (((ms / 60000) % 1440) + 1440) % 1440;
    const tst = (((utcMin + eqt + 4 * lon) % 1440) + 1440) % 1440, ha = tst / 4 - 180;
    const cz = Math.sin(rad(lat)) * Math.sin(dec) + Math.cos(rad(lat)) * Math.cos(dec) * Math.cos(rad(ha));
    const alt = 90 - deg(Math.acos(Math.max(-1, Math.min(1, cz))));
    const az = (deg(Math.atan2(Math.sin(rad(ha)), Math.cos(rad(ha)) * Math.sin(rad(lat)) - Math.tan(dec) * Math.cos(rad(lat)))) + 180) % 360;
    return { alt, az, dec: deg(dec), ha, rising: ha < 0 };
  };
  const phaseOf = (s) => (s.alt < -6 ? "night" : s.alt < 6 ? (s.rising ? "dawn" : "dusk") : "day");
  L.sunPhaseOf = phaseOf;
  // sun(mapId) -> { alt, az, rising, phase: night|dawn|day|dusk }
  L.sun = function (mapId) {
    const ms = L.now(), geo = L.geo(mapId), key = "s" + geo.id + geo.lat + "," + geo.lon + Math.floor(ms / 60000);
    if (CK[key]) return CK[key];
    const s = L.sunAt(ms, geo.lat, geo.lon); s.phase = phaseOf(s);
    return (CK[key] = s);
  };
  L.moonAt = function (ms, lat, lon) {
    const d = ms / 86400000 + 2440587.5 - 2451545;
    const Lm = rad(218.316 + 13.176396 * d), Mm = rad(134.963 + 13.064993 * d), F = rad(93.272 + 13.22935 * d);
    const lam = Lm + rad(6.289) * Math.sin(Mm), beta = rad(5.128) * Math.sin(F), ep = rad(23.4397);
    const ra = Math.atan2(Math.sin(lam) * Math.cos(ep) - Math.tan(beta) * Math.sin(ep), Math.cos(lam));
    const dec = Math.asin(Math.sin(beta) * Math.cos(ep) + Math.cos(beta) * Math.sin(ep) * Math.sin(lam));
    const H = rad(280.16 + 360.9856235 * d) + rad(lon) - ra;
    const alt = deg(Math.asin(Math.sin(rad(lat)) * Math.sin(dec) + Math.cos(rad(lat)) * Math.cos(dec) * Math.cos(H)));
    const age = ((((ms / 86400000 + 2440587.5 - 2451550.1) / 29.530588853) % 1) + 1) % 1;
    const illum = (1 - Math.cos(2 * Math.PI * age)) / 2;
    const name = MOON[Math.floor(age * 8 + 0.5) % 8];
    return { alt, age, phase: age, illum, name, up: alt > 0 };
  };
  // moon(mapId) -> { alt, up, phase (0 new .. 0.5 full .. 1), illum 0..1, name }
  L.moon = function (mapId) {
    const ms = L.now(), geo = L.geo(mapId), key = "m" + geo.id + geo.lat + "," + geo.lon + Math.floor(ms / 60000);
    return CK[key] || (CK[key] = L.moonAt(ms, geo.lat, geo.lon));
  };
  // season by the real local date and the hemisphere (meteorological seasons)
  L.season = function (mapId) {
    const c = L.clock(mapId), geo = L.geo(mapId);
    const n = c.mo === 11 || c.mo <= 1 ? 3 : c.mo <= 4 ? 0 : c.mo <= 7 ? 1 : 2;
    return SEASONS[geo.lat < 0 ? (n + 2) % 4 : n];
  };
  L.isNight = (X) => L.sun(X && X.MID).phase === "night";
  L.tod = (X) => L.sun(X && X.MID).phase;

  // ------------------------------------------------------------------ holidays (the real date at home)
  // a holiday is { from: "MM-DD", to: "MM-DD" } (wrapping the new year is fine) or { rule: "thanksgiving" }, or
  //   { rule: "nth", mo: 1-12, wd: 0-6 (Sun=0), n: 1-4 or -1 for the last }   one day, e.g. the 2nd Monday of October
  //   { rule: "easter", from: -3, to: -1 }   days from (Gregorian) Easter Sunday; Holy Thursday..Holy Saturday here
  //   { rule: "observed", date: "MM-DD" }    a fixed US federal date, moved to Fri/Mon when it falls on Sat/Sun
  //   { any: [spec or holiday id, ...] }     any of them
  // local: true reads the date where the map is (Rome's Christmas starts at Rome's midnight); otherwise the date at home.
  const HOLIDAYS = { halloween: { from: "10-24", to: "10-31" }, trickortreat: { from: "10-31", to: "10-31" }, thanksgiving: { rule: "thanksgiving" }, christmas: { from: "12-01", to: "12-31" }, newyear: { from: "12-31", to: "01-01" } };
  // United States federal holidays (the day itself, observed dates for the fixed ones; no inauguration day)
  Object.assign(HOLIDAYS, {
    us_newyear: { rule: "observed", date: "01-01" }, us_mlk: { rule: "nth", mo: 1, wd: 1, n: 3 }, us_presidents: { rule: "nth", mo: 2, wd: 1, n: 3 },
    us_memorial: { rule: "nth", mo: 5, wd: 1, n: -1 }, us_juneteenth: { rule: "observed", date: "06-19" }, us_july4: { rule: "observed", date: "07-04" },
    us_labor: { rule: "nth", mo: 9, wd: 1, n: 1 }, us_columbus: { rule: "nth", mo: 10, wd: 1, n: 2 }, us_veterans: { rule: "observed", date: "11-11" },
    us_thanksgiving: { rule: "nth", mo: 11, wd: 4, n: 4 }, us_christmas: { rule: "observed", date: "12-25" },
  });
  HOLIDAYS.us_federal = { any: ["us_newyear", "us_mlk", "us_presidents", "us_memorial", "us_juneteenth", "us_july4", "us_labor", "us_columbus", "us_veterans", "us_thanksgiving", "us_christmas"] };
  // Italy: the national public holidays and the Easter days, by the date in Italy
  Object.assign(HOLIDAYS, {
    it_public: { local: true, any: [{ from: "01-01" }, { from: "01-06" }, { rule: "easter", from: 0, to: 1 }, { from: "04-25" }, { from: "05-01" }, { from: "06-02" }, { from: "08-15" }, { from: "11-01" }, { from: "12-08" }, { from: "12-25", to: "12-26" }] },
    it_easter: { local: true, rule: "easter", from: 0, to: 0 }, it_pasquetta: { local: true, rule: "easter", from: 1, to: 1 },
    it_triduum: { local: true, rule: "easter", from: -3, to: -1 }, it_ferragosto: { local: true, from: "08-15" },
  });
  function easterOf(y) { // Anonymous Gregorian algorithm (Meeus/Jones/Butcher): [month 0-11, day]
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
    const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    const mo = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
    return [mo - 1, day];
  }
  L.easterOf = easterOf;
  const dayNo = (y, mo, d) => Math.round(Date.UTC(y, mo, d) / 86400000);
  L.holidays = () => Object.assign({}, HOLIDAYS, (G.calendar || {}).holidays || {});
  function inHoliday(h, c) {
    if (!h) return false;
    if (typeof h === "string") return inHoliday(L.holidays()[h], c);
    if (h.any) return h.any.some((x) => inHoliday(x, c));
    if (h.rule === "nth") {
      if (c.mo !== h.mo - 1) return false;
      const first = new Date(Date.UTC(c.y, c.mo, 1)).getUTCDay(), d1 = 1 + ((h.wd - first + 7) % 7);
      if (h.n > 0) return c.d === d1 + 7 * (h.n - 1);
      const days = new Date(Date.UTC(c.y, c.mo + 1, 0)).getUTCDate(); let last = d1; while (last + 7 <= days) last += 7;
      return c.d === last;
    }
    if (h.rule === "easter") { const [em, ed] = easterOf(c.y), off = dayNo(c.y, c.mo, c.d) - dayNo(c.y, em, ed); return off >= (h.from || 0) && off <= (h.to != null ? h.to : h.from || 0); }
    if (h.rule === "observed") {
      const [m, d] = String(h.date).split("-").map(Number);
      for (const y of [c.y - 1, c.y, c.y + 1]) { // the observed day can fall in the year before (New Year's on a Saturday)
        const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay(), shift = wd === 6 ? -1 : wd === 0 ? 1 : 0, t = new Date(Date.UTC(y, m - 1, d + shift));
        if (t.getUTCFullYear() === c.y && t.getUTCMonth() === c.mo && t.getUTCDate() === c.d) return true;
      }
      return false;
    }
    if (h.rule === "thanksgiving") { const first = new Date(Date.UTC(c.y, 10, 1)).getUTCDay(), tg = 1 + ((4 - first + 7) % 7) + 21; return c.mo === 10 && c.d >= tg - 3 && c.d <= tg + 3; }
    if (!h.from) return false;
    const md = (s) => { const [m, d] = String(s).split("-").map(Number); return (m - 1) * 100 + d; };
    const v = c.mo * 100 + c.d, a = md(h.from), b = md(h.to || h.from);
    return a <= b ? v >= a && v <= b : v >= a || v <= b;
  }
  L.holidayNow = (id, mapId) => { const h = L.holidays()[id]; return inHoliday(h, h && h.local ? L.clock(mapId) : L.homeClock()); };
  L.holidayOn = (id, c) => inHoliday(L.holidays()[id], c); // c: { y, mo (0-11), d }, any date
  L.activeHolidays = () => Object.keys(L.holidays()).filter((id) => L.holidayNow(id));

  // ------------------------------------------------------------------ the story calendar: story day N and the act
  // G.calendar.acts[n] = { min: storyDay, plus: days } ; the act starts on max(today + plus, min).
  const ACTS = { 1: { min: 1, plus: 0 }, 2: { min: 2, plus: 1 }, 3: { min: 8, plus: 1 }, 4: { min: 11, plus: 1 }, 5: { min: 15, plus: 1 }, 6: { min: 28, plus: 1 }, 7: { min: 42, plus: 1 } };
  const STORY_START = Date.UTC(2026, 9, 26); // Act I, story day 1: Monday 26 October 2026
  L.actRule = (n) => Object.assign({ min: 1, plus: 1 }, ACTS[n] || {}, ((G.calendar || {}).acts || {})[n] || {});
  L.initState = function (S, forAct) {
    if (S.day == null) S.day = 1;
    if (forAct) { const r = L.actRule(S.act || 1); S.day = Math.max(S.day, r.min); }
    if (S.actDay == null) S.actDay = S.day;
    S.beatsDone = S.beatsDone || {}; S.actTime = S.actTime || {}; S.barkSeen = S.barkSeen || {}; S.barkCD = S.barkCD || {};
    return S;
  };
  L.enterAct = function (S, n) {
    const r = L.actRule(n), before = S.day || 1;
    if (n !== 1 || before > 1) S.day = Math.max(before + (r.plus || 0), r.min || 1);
    S.actDay = S.day; return S.day !== before;
  };
  L.sleep = function (S, days) { S.day = (S.day || 1) + (days == null ? 1 : days); return true; };
  // a day spec: "+2" (days from now), 14 (at least story day 14)
  L.applyDay = function (S, spec) {
    const before = S.day || 1;
    if (typeof spec === "number") S.day = Math.max(before, spec);
    else if (/^\+\d+$/.test(String(spec))) S.day = before + +String(spec).slice(1);
    return S.day !== before;
  };
  // G.calendar.beats[scriptId] = { day: "+1", cond, repeat }: applied when that script finishes (no script is edited)
  L.afterScript = function (S, id, condFn) {
    const b = ((G.calendar || {}).beats || {})[id]; if (!b) return null;
    if (!b.repeat && (S.beatsDone || {})[id]) return null;
    const bc = b.cond || ((G.calendar || {}).beatConds || {})[id];
    if (bc && condFn && !condFn(bc)) return null;
    (S.beatsDone = S.beatsDone || {})[id] = true;
    if (b.day != null) L.applyDay(S, b.day);
    return b;
  };
  L.storyDate = (S) => { const d = new Date(STORY_START + ((S.day || 1) - 1) * 86400000); return { y: d.getUTCFullYear(), mo: d.getUTCMonth(), d: d.getUTCDate(), dow: d.getUTCDay() }; };

  // ------------------------------------------------------------------ matchers (schedules, barks, talks, doors, npc hours)
  // fields: act, when (slots), hour ("9-17,20-22"), wd, sun, season, holiday, moon, weather, cond. Lists are comma
  // separated; a leading "!" negates the whole list ("!storm,snow").
  function inList(spec, v) {
    if (spec == null || spec === "") return true;
    let s = Array.isArray(spec) ? spec.join(",") : String(spec), neg = false;
    if (s[0] === "!") { neg = true; s = s.slice(1); }
    const hit = s.split(",").map((x) => x.trim()).includes(v);
    return neg ? !hit : hit;
  }
  function inHours(spec, h) {
    let s = String(spec), neg = false; if (s[0] === "!") { neg = true; s = s.slice(1); }
    const hit = s.split(",").some((r) => { const [a, b] = r.split("-").map(Number); if (b == null || isNaN(b)) return h === a; return a <= b ? h >= a && h < b : h >= a || h < b; });
    return neg ? !hit : hit;
  }
  function actIn(spec, act) {
    if (spec == null || spec === "") return true;
    if (typeof spec === "number") return act === spec;
    return String(spec).split(",").some((p) => { const m = p.trim().match(/^(\d*)(-?)(\d*)$/); if (!m) return false; if (!m[2]) return act === +m[1]; return act >= (m[1] ? +m[1] : 1) && act <= (m[3] ? +m[3] : 99); });
  }
  Object.assign(L, { inList, inHours, actIn });
  const TIME_FIELDS = ["when", "hour", "wd", "sun", "season", "holiday", "moon"];
  L.isTimed = (e) => !!e && TIME_FIELDS.some((k) => e[k] != null);
  L.match = function (e, S, X, mapId, condFn) {
    if (!e) return false;
    if (e.act != null && !actIn(e.act, S.act)) return false;
    if (L.isTimed(e)) {
      const c = L.clock(mapId);
      if (e.when && !inList(e.when, c.slot)) return false;
      if (e.hour != null && !inHours(e.hour, c.h)) return false;
      if (e.wd && !inList(e.wd, c.wd)) return false;
      if (e.sun && !inList(e.sun, L.sun(mapId).phase)) return false;
      if (e.season && !inList(e.season, L.season(mapId))) return false;
      if (e.moon && !inList(e.moon, L.moon(mapId).name)) return false;
      if (e.holiday) { const s = String(e.holiday), neg = s[0] === "!", any = s.replace(/^!/, "").split(",").some((h) => L.holidayNow(h.trim(), mapId)); if (neg ? any : !any) return false; }
    }
    if (e.weather && !inList(e.weather, (S && S.weather) || "clear")) return false;
    if (e.cond) { const f = condFn || (X && X.condAt ? (c) => X.condAt(c, mapId) : X && X.cond); if (f && !f(e.cond)) return false; }
    return true;
  };

  // ------------------------------------------------------------------ people (schedules)
  // G.people[id] = { name, look, talk, sleepTalk, bodyOf: [npc ids], sched: [entries], critical: [ {act, until, cond} ] }
  // entry = matcher fields + { map, at: [x,y] | "marker", spot: "marker", face, pose, idle, look, talk, asleep, sleepTalk }
  L.resolve = function (p, S, X, condFn) {
    for (const e of (p && p.sched) || []) if (e && e.map && L.match(e, S, X, e.map, condFn)) return e;
    return null;
  };
  L.spotOf = function (e, m) {
    const at = e.at != null ? e.at : e.spot;
    if (Array.isArray(at)) return at;
    if (typeof at === "string" && m && m.markers && m.markers[at]) return m.markers[at];
    return m ? m.entry : [0, 0];
  };
  L.personOf = function (npcId) { if (G.people[npcId]) return npcId; for (const [pid, p] of Object.entries(G.people)) if ((p.bodyOf || []).includes(npcId)) return pid; return null; };
  L.nameOf = function (pid) { const p = G.people[pid]; if (p && p.name) return p.name; return pid ? pid.replace(/^\w/, (c) => c.toUpperCase()).replace(/_.*/, "") : "They"; };
  // static npcs keep hours too: npc.when / npc.hour / npc.wd / npc.sun (present only then), npc.asleep ("night,late" or a matcher)
  L.npcGate = function (def, S, X, mapId) {
    const timed = TIME_FIELDS.some((k) => def[k] != null);
    const present = !timed || L.match({ when: def.when, hour: def.hour, wd: def.wd, sun: def.sun, season: def.season, holiday: def.holiday, moon: def.moon }, S, X, mapId);
    let asleep = false;
    if (present && def.asleep) asleep = typeof def.asleep === "string" ? inList(def.asleep, L.clock(mapId).slot) : L.match(def.asleep, S, X, mapId);
    return { present, asleep };
  };
  // doors: warp.closed / event.closed = "night,late" (slots) or a matcher + { say, script, knock }
  // reopen(closed, S, X, mapId) -> the ms a closed door next opens (15-minute steps, up to a week ahead), or null.
  // Looks ahead by briefly freezing the clock at each step; the real clock (or a test pin) is put back after.
  L.reopen = function (c, S, X, mapId) {
    if (!L.closedNow(c, S, X, mapId)) return null;
    const keep = PIN, t0 = L.now(), step = 15 * 60000, now = L.clock(mapId); let at = null;
    try { for (let k = 1; k <= 7 * 24 * 4; k++) { PIN = { ms: Math.ceil(t0 / step) * step + k * step }; if (!L.closedNow(c, S, X, mapId)) { at = { ms: PIN.ms, clock: L.clock(mapId) }; break; } } }
    finally { PIN = keep; L.flush(); }
    if (!at) return null;
    // "at 6 AM" today or tonight, "tomorrow at 9 AM", else "Tuesday at 9 AM"
    const c2 = at.clock, h12 = ((c2.h + 11) % 12) + 1, hm = h12 + (c2.mi ? ":" + String(c2.mi).padStart(2, "0") : "") + (c2.h < 12 ? " AM" : " PM");
    const days = Math.round((Date.UTC(c2.y, c2.mo, c2.d) - Date.UTC(now.y, now.mo, now.d)) / 86400000);
    at.text = (days === 0 ? "" : days === 1 ? "tomorrow " : ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][c2.dow] + " ") + "at " + hm;
    return at;
  };
  // Settings > Hours: Relaxed. gate(fn, mapId, on): run fn (who is where, which doors are shut) with the clock at 1 PM
  // today at that map's place; everything else (sky, weather, barks, lines) keeps the real time. Nested calls are free.
  L.gate = function (fn, mapId, on) {
    if (!on) return fn();
    const keep = PIN, c = L.clock(mapId); PIN = { ms: L.now() + ((13 - c.h) * 60 - c.mi) * 60000 };
    try { return fn(); } finally { PIN = keep; }
  };
  L.closedNow = function (c, S, X, mapId) {
    if (!c) return false;
    const e = typeof c === "string" ? { when: c } : c;
    if (!L.isTimed(e) && !e.cond && !e.weather) return false;
    return L.match(e, S, X, mapId);
  };

  // ------------------------------------------------------------------ barks and talks (selection is pure)
  L.barksFor = function (pid, npcId) { const out = []; for (const [id, b] of Object.entries(G.barks)) if (b && (b.who === pid || b.who === npcId)) out.push([id, b]); return out; };
  L.barkOk = function (b, S, X, mapId) {
    if (b.map && !L.mapIs(b.map, mapId)) return false;
    return L.match(b, S, X, mapId);
  };
  L.mapIs = function (spec, id) {
    if (!spec) return true;
    return [].concat(spec).some((s) => (String(s).endsWith("*") ? String(id || "").startsWith(String(s).slice(0, -1)) : s === id));
  };
  L.talkAvailable = function (S, X, partyIds, mapId) {
    let best = null;
    for (const [id, t] of Object.entries(G.talks)) {
      if (!t || (!t.repeat && S.flags["tk_seen_" + id])) continue;
      if (!(t.who || []).every((w) => w === "orion" || partyIds.includes(w))) continue;
      if (!L.mapIs(t.map, mapId)) continue;
      if (!L.match(t, S, X, mapId)) continue;
      if (!best || (t.prio || 0) > (best[1].prio || 0)) best = [id, t];
    }
    return best;
  };
  L.talkCmds = function (id, t) {
    const out = [];
    for (const ln of t.lines || []) out.push(typeof ln === "string" ? ["say", null, ln] : ["say", ln[0], ln[1]]);
    if (t.script) out.push(["call", t.script]);
    if (!t.repeat) out.push(["set", "tk_seen_" + id]);
    return out;
  };

  // ------------------------------------------------------------------ condition terms
  const list = (arg) => String(arg).split(",").map((s) => s.trim()).filter(Boolean);
  const mapOf = (X) => (X ? X.MID : null);
  G.conds.time = (arg, S, X) => list(arg).includes(L.clock(mapOf(X)).slot);
  G.conds.slot = G.conds.time;
  G.conds.wd = (arg, S, X) => list(arg).map((s) => s.slice(0, 3).toLowerCase()).includes(L.clock(mapOf(X)).wd);
  G.conds.sun = (arg, S, X) => list(arg).includes(L.sun(mapOf(X)).phase);
  G.conds.moon = (arg, S, X) => { const m = L.moon(mapOf(X)); return list(arg).some((a) => (a === "up" ? m.up : a === "down" ? !m.up : a === m.name)); };
  G.conds.season = (arg, S, X) => list(arg).includes(L.season(mapOf(X)));
  G.conds.holiday = (arg, S, X) => list(arg).some((h) => L.holidayNow(h, mapOf(X)));
  G.conds.weather = (arg, S) => list(arg).includes((S && S.weather) || "clear");
  G.conds.region = (arg, S, X) => list(arg).includes(L.geo(mapOf(X)).id);
  G.conds.here = (arg, S, X) => list(arg).some((id) => !!(X && X.here && X.here(id)));
  G.condWords.night = (S, X) => L.isNight(X);
  G.condNum.hour = (S, X) => L.clock(mapOf(X)).h;
  G.condNum.minute = (S, X) => L.clock(mapOf(X)).h * 60 + L.clock(mapOf(X)).mi;
  G.condNum.sunalt = (S, X) => L.sun(mapOf(X)).alt;
  G.condNum.moonalt = (S, X) => L.moon(mapOf(X)).alt;
  G.condNum.moonlight = (S, X) => Math.round(L.moon(mapOf(X)).illum * 100);
  G.condNum.actday = (S) => (S.day || 1) - (S.actDay || 1) + 1;
  G.condTerms.push({ name: "slotcmp", re: /^(time|slot)(>=|<=|==|<|>)(\w+)$/, test: (m, S, X) => cmp(SLOTS.indexOf(L.clock(mapOf(X)).slot), m[2], SLOTS.indexOf(m[3])), check: (m, where, E) => { if (!SLOTS.includes(m[3])) E(`${where}: slot "${m[3]}" unknown (${SLOTS.join(", ")})`); } });
  // the shared evaluator: returns true/false for a term it knows, undefined otherwise (then it's a flag)
  L.term = function (t, S, X) {
    let m;
    if (/^\w+$/.test(t)) { const f = G.condWords[t]; return f ? !!f(S, X) : undefined; }
    if ((m = t.match(/^(\w+):(.*)$/)) && G.conds[m[1]]) return !!G.conds[m[1]](m[2], S, X);
    if ((m = t.match(/^(\w+)(>=|<=|==|<|>)(-?\d+(?:\.\d+)?)$/)) && G.condNum[m[1]]) return cmp(G.condNum[m[1]](S, X), m[2], +m[3]);
    for (const ct of G.condTerms) if ((m = t.match(ct.re))) return !!ct.test(m, S, X);
    return undefined;
  };
  // which terms read the clock/sky/weather/people (the tools pin the clock around these)
  const TIMEY = new Set(["time", "slot", "wd", "sun", "moon", "season", "holiday", "weather", "here", "region", "night", "hour", "minute", "sunalt", "moonalt", "moonlight"]);
  L.isTimeTerm = (t) => { const m = String(t).replace(/^!/, "").match(/^(\w+)/); return !!m && TIMEY.has(m[1]); };
  L.addTimeTerm = (name) => TIMEY.add(name);
  // validation of term arguments (tools/validate.js calls G.condCheck[name](arg, where, E, W, ctx))
  const known = (vals, label) => (arg, where, E) => { for (const v of list(arg)) if (!vals.includes(v)) E(`${where}: ${label} "${v}" unknown (${vals.join(", ")})`); if (!list(arg).length) E(`${where}: empty ${label} list`); };
  G.condCheck.time = known(SLOTS, "slot"); G.condCheck.slot = G.condCheck.time;
  G.condCheck.wd = known(WD, "weekday"); G.condCheck.sun = known(SUN, "sun phase"); G.condCheck.season = known(SEASONS, "season");
  G.condCheck.moon = known(MOON.concat(["up", "down"]), "moon");
  G.condCheck.holiday = (arg, where, E) => known(Object.keys(L.holidays()), "holiday")(arg, where, E);
  G.condCheck.weather = (arg, where, E, W) => { for (const v of list(arg)) if (!(G.weatherKinds || WEATHER).includes(v)) (W || E)(`${where}: weather "${v}" is not a known kind`); };
  G.condCheck.region = (arg, where, E) => known(Object.keys(regionTable()), "region")(arg, where, E);
  G.condCheck.here = (arg, where, E, W, ctx) => { for (const v of list(arg)) if (!G.people[v] && !(ctx && ctx.npcIds && ctx.npcIds.has(v))) E(`${where}: here:${v} is not a person or npc id`); };

  // ------------------------------------------------------------------ text tokens: {weekday} {time} {homeTime} ...
  const hm = (c) => `${((c.h + 11) % 12) + 1}:${String(c.mi).padStart(2, "0")} ${c.h < 12 ? "AM" : "PM"}`;
  L.tokens = function (S, X) {
    const c = L.clock(mapOf(X)), h = L.homeClock(), sd = S ? L.storyDate(S) : null, mn = L.moon(mapOf(X));
    return {
      weekday: WDN[c.dow], time: hm(c), hour: String(c.h), slot: SLOT_WORD[c.slot], date: `${MONTHS[c.mo]} ${c.d}`, year: String(c.y),
      homeWeekday: WDN[h.dow], homeTime: hm(h), homeSlot: SLOT_WORD[h.slot], homeDate: `${MONTHS[h.mo]} ${h.d}`,
      season: L.season(mapOf(X)), moon: MOON_WORD[mn.name], place: c.place,
      day: String((S && S.day) || 1), storyDate: sd ? `${MONTHS[sd.mo]} ${sd.d}` : "",
      // content-defined tokens: G.textTokens[name] = (S, X, clock) => string
      ...Object.fromEntries(Object.entries(G.textTokens || {}).map(([k, f]) => { try { return [k, String(f(S, X, c))]; } catch (e) { return [k, ""]; } })),
    };
  };
  L.monthName = (mo) => MONTHS[((mo % 12) + 12) % 12];
  L.fmt = function (str, S, X) {
    if (typeof str !== "string" || str.indexOf("{") < 0) return str;
    let T = null;
    return str.replace(/\{(\w+)\}/g, (all, k) => { T = T || L.tokens(S, X); return T[k] != null ? T[k] : all; });
  };
  L.TOKENS = ["weekday", "time", "hour", "slot", "date", "year", "homeWeekday", "homeTime", "homeSlot", "homeDate", "season", "moon", "place", "day", "storyDate"].concat(Object.keys(G.textTokens || {}));
  L.label = function (S, X) { const c = L.clock(mapOf(X)); return { wd: WDN[c.dow].slice(0, 3), weekday: WDN[c.dow], slot: SLOT_NAME[c.slot], time: hm(c), day: (S && S.day) || 1, place: c.place, region: c.region }; };

  // ------------------------------------------------------------------ commands: specs (validator) and node semantics (simulate)
  G.cmdSpec.day = (args, E) => { const a = args[0]; if (!(typeof a === "number" || /^\+\d+$/.test(String(a)))) E(`day needs "+N" or a story day number`); };
  G.cmdSim.day = (args, S) => L.applyDay(S, args[0]);
  G.cmdSpec.bubble = (args, E, ctx) => { const [who, txt] = args; if (typeof txt !== "string") E("bubble needs (who, text)"); if (ctx && ctx.actorOk && !ctx.actorOk(who)) E(`bubble target ${who} is not an npc, person, party id or "player"`); };
  G.cmdSim.bubble = () => {};

  // ================================================================== BROWSER RUNTIME
  if (typeof document === "undefined" || typeof window === "undefined" || !window.document) return;
  const qs = new URLSearchParams(location.search);
  if (qs.get("lat") && qs.get("lon")) { L.setHome(+qs.get("lat"), +qs.get("lon"), qs.has("tz") ? qs.get("tz") : undefined); L.homeLocked = true; }
  else if (qs.has("tz")) HOME.tz = qs.get("tz") || null;
  if (qs.has("hour") || qs.has("dow") || qs.has("date") || qs.has("minute")) L.pin({ hour: qs.has("hour") ? +qs.get("hour") : undefined, minute: qs.has("minute") ? +qs.get("minute") : undefined, dow: qs.get("dow"), date: qs.get("date"), flow: qs.get("flow") === "1" });

  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const bubbles = (L.bubbles = []); // { who, lines, t, max, bark } (exposed for tests)
  let barkGap = 0, scanT = 0, lastSig = null, talkCache = null, mapT = 0;

  function onScreen(X, x, y) { const sx = x * X.TS - X.cam.x, sy = y * X.TS - X.cam.y; return sx > -24 && sy > -32 && sx < X.W + 8 && sy < X.H + 8; }

  // ---- idle behaviours ("brains"). Return value ignored; they move the npc with X.tryStep.
  function brainFor(idle, n) {
    if (!idle) return null;
    const [kind, arg] = String(idle).split(":");
    const rnd = (a, b) => a + Math.random() * (b - a);
    if (kind === "wander") { const r = +arg || 2; return (n, X) => { if (--n.wt > 0) return; n.wt = rnd(80, 240); const d = Object.keys(DIRS)[Math.floor(Math.random() * 4)], [dx, dy] = DIRS[d]; n.dir = d; if (Math.abs(n.x + dx - n.hx) > r || Math.abs(n.y + dy - n.hy) > r) return; X.tryStep(n, d); }; }
    if (kind === "pace") { const r = +arg || 3; return (n, X) => { if (--n.wt > 0) return; n.wt = 18; n.pd = n.pd || "right"; if ((n.pd === "right" && n.x - n.hx >= r) || (n.pd === "left" && n.x <= n.hx)) { n.pd = n.pd === "right" ? "left" : "right"; n.wt = 70; n.dir = n.pd; return; } if (!X.tryStep(n, n.pd)) n.wt = 50; }; }
    if (kind === "loop") {
      const steps = []; for (const m of String(arg || "").matchAll(/([UDLR])(\d*)/gi)) for (let i = 0; i < (+m[2] || 1); i++) steps.push({ U: "up", D: "down", L: "left", R: "right" }[m[1].toUpperCase()]);
      return (n, X) => { if (!steps.length || --n.wt > 0) return; n.si = n.si || 0; if (X.tryStep(n, steps[n.si % steps.length])) { n.si++; n.wt = 14; } else n.wt = 40; };
    }
    if (kind === "look") { const ds = (arg || "left,right").split(",").filter((d) => DIRS[d]); return (n) => { if (--n.wt > 0) return; n.wt = rnd(90, 200); n.dir = ds[Math.floor(Math.random() * ds.length)] || n.dir; }; }
    if (kind === "sleep") return (n, X) => { if (--n.wt > 0) return; n.wt = rnd(200, 320); X.emote(n.def.id, "zzz"); };
    if (kind === "work") return (n, X) => { n.bob = (X.frame >> 4) % 2; };
    if (kind === "with") {
      const lead = arg;
      return (n, X) => {
        if (--n.wt > 0) return; n.wt = 12;
        const l = X.npcs.find((k) => k !== n && (k.def._body === lead || k.def.id === lead) && X.npcVisible(k)); if (!l) return;
        const dx = l.x - n.x, dy = l.y - n.y; if (Math.abs(dx) + Math.abs(dy) <= 1) { n.dir = dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up"; return; }
        const pref = Math.abs(dx) >= Math.abs(dy) ? [dx > 0 ? "right" : "left", dy > 0 ? "down" : "up"] : [dy > 0 ? "down" : "up", dx > 0 ? "right" : "left"];
        for (const d of pref) if ((d === "left" || d === "right" ? dx : dy) !== 0 && X.tryStep(n, d)) return;
      };
    }
    return null; // sit, read, fish, sweep, phone: a pose for the art; the body stays put
  }
  L.brainFor = brainFor;
  function equip(n, idle) { n.hx = n.x; n.hy = n.y; n.brain = brainFor(idle, n); if (idle === "sleep") n.asleep = true; }

  // ---- projection of people onto the current map, npc hours, asleep
  function bodyDef(pid, p, e, x, y) {
    return { id: pid, look: e.look || p.look || pid, talk: e.talk || p.talk, sleepTalk: e.sleepTalk || p.sleepTalk, x, y, dir: e.face || e.dir || "down", wander: false, pose: e.pose, idle: e.idle, name: p.name, _body: pid, _sched: e };
  }
  function project(X, initial) { return L.gate(() => projectNow(X, initial), X.mapId, !!(X.SET && X.SET.relaxed)); }
  function projectNow(X, initial) {
    const S = X.S, MID = X.mapId, m = X.M; if (!S || !m) return;
    for (const n of X.npcs) {
      if (n.def._body) continue;
      if (n.def.idle && n.brain === undefined) equip(n, n.def.idle);
      const g = L.npcGate(n.def, S, X, MID);
      if (initial || !onScreen(X, n.x, n.y)) n.gateOff = !g.present;
      n.asleep = g.asleep || n.def.idle === "sleep" || n.def.pose === "sleep";
    }
    for (const [pid, p] of Object.entries(G.people)) {
      if (!p || !p.sched) continue;
      const e = L.resolve(p, S, X), want = e && e.map === MID ? e : null;
      const n = X.npcs.find((k) => k.def._body === pid);
      if (n && n.def._sched === want) continue;
      if (n) { if (!initial && onScreen(X, n.x, n.y) && X.npcVisible(n)) continue; X.removeNpc(n); }
      if (!want) continue;
      const [x, y] = L.spotOf(want, m);
      if (!initial && onScreen(X, x, y)) continue; // arrive when nobody's looking
      const def = bodyDef(pid, p, want, x, y), ids = [pid].concat(p.bodyOf || []);
      def._vis = () => !ids.some((id) => S.npcOv[id] === "hide" || S.npcOv[MID + ":" + id] === "hide") && !X.npcs.some((k) => !k.def._body && ids.includes(k.def.id) && X.npcVisible(k));
      const nb = X.addNpc(def); equip(nb, want.idle); nb.asleep = !!(want.asleep || want.pose === "sleep" || want.idle === "sleep");
    }
  }
  L.project = project;
  L.here = function (id, X) {
    const p = G.people[id], ids = [id].concat((p && p.bodyOf) || []);
    return X.npcs.some((n) => (ids.includes(n.def.id) || n.def._body === id) && X.npcVisible(n));
  };

  // ---- bubbles (barks and ["bubble"])
  function addBubble(X, who, text, bark) {
    const lines = X.wrap(text, 16).flat().slice(0, 4);
    for (let i = bubbles.length - 1; i >= 0; i--) if (bubbles[i].who === who) bubbles.splice(i, 1);
    const t = 110 + String(text).length * 4, b = { who, lines, t, max: t, bark };
    bubbles.push(b); return b;
  }
  L.bubble = (who, text) => window.ORION && addBubble(window.ORION.api, who, text, false);
  function drawBubble(X, b, ox, oy) {
    const p = X.actorPos(b.who); if (!p) return;
    const g = X.g, w = Math.ceil(Math.max(...b.lines.map((l) => (X.tw ? X.tw(l) : l.length * 8)))) + 10, h = b.lines.length * 10 + 7;
    const cx = Math.round(p.px - ox) + 8, top = Math.round(p.py - oy) - 13 - h - 5;
    const x = Math.max(2, Math.min(X.W - w - 2, cx - Math.round(w / 2))), y = Math.max(2, top);
    const a = Math.min(1, b.t / 10, (b.max - b.t + 1) / 6); g.globalAlpha = a;
    if (X.modern && X.rrect) { // Modern: a rounded bubble with a soft shadow and a tail
      const fill = b.bark ? "#f4f2e8" : "#ffffff", tx = Math.max(x + 6, Math.min(x + w - 6, cx));
      g.save(); g.shadowColor = "rgba(0,0,0,0.35)"; g.shadowBlur = 4; g.shadowOffsetY = 1; X.rrect(g, x, y, w, h, 4); g.fillStyle = fill; g.fill();
      g.beginPath(); g.moveTo(tx - 3, y + h - 0.5); g.lineTo(tx + 3, y + h - 0.5); g.lineTo(tx, y + h + 3.5); g.closePath(); g.fill(); g.restore();
      b.lines.forEach((l, i) => X.text(l, x + 5, y + 4 + i * 10, "#1a1c2c", false)); g.globalAlpha = 1; return;
    }
    X.P(x + 1, y, w - 2, h, "#1a1c2c"); X.P(x, y + 1, w, h - 2, "#1a1c2c");
    X.P(x + 1, y + 1, w - 2, h - 2, b.bark ? "#f4f2e8" : "#ffffff");
    const tx = Math.max(x + 4, Math.min(x + w - 8, cx - 2));
    X.P(tx, y + h - 1, 5, 1, b.bark ? "#f4f2e8" : "#ffffff"); X.P(tx + 1, y + h, 3, 2, "#1a1c2c"); X.P(tx + 1, y + h - 1, 3, 2, b.bark ? "#f4f2e8" : "#ffffff"); X.P(tx + 2, y + h + 1, 1, 2, "#1a1c2c");
    b.lines.forEach((l, i) => X.text(l, x + 5, y + 4 + i * 10, "#1a1c2c", false));
    g.globalAlpha = 1;
  }

  // ---- barks: nearest eligible person within reach says one line; once per person per real slot; no repeats until exhausted
  function slotKey(X) { const c = L.clock(X.mapId); return `${c.y}-${c.mo}-${c.d}:${c.slot}`; }
  function barkScan(X) {
    // nobody barks while an objective banner is up: the bubble would sit under the banner or over the person it names
    const S = X.S; if (!S || X.busy || X.banner || X.layers.length !== 1 || X.AUTO || X.fadeA > 0 || mapT < 50 || barkGap > 0) return;
    if (bubbles.some((b) => b.bark)) return;
    const key = slotKey(X); let best = null;
    for (const n of X.npcs) {
      if (!X.npcVisible(n) || n.asleep) continue;
      const pid = n.def._body || L.personOf(n.def.id) || n.def.id;
      if (S.barkCD[pid] === key) continue;
      const d = Math.max(Math.abs(n.x - S.x), Math.abs(n.y - S.y));
      for (const [id, b] of L.barksFor(pid, n.def.id)) {
        if (d > (b.r || 3) || !L.barkOk(b, S, X, X.mapId)) continue;
        const seen = S.barkSeen[id] || []; if (b.once && seen.length >= (b.lines || []).length) continue;
        const score = (b.prio || 0) * 100 - d;
        if (!best || score > best.score) best = { n, pid, id, b, score };
      }
    }
    if (!best) return;
    const { n, pid, id, b } = best, lines = b.lines || []; if (!lines.length) return;
    let seen = S.barkSeen[id] || []; if (seen.length >= lines.length) seen = [];
    const open = lines.map((_, i) => i).filter((i) => !seen.includes(i));
    const i = b.seq ? open[0] : open[Math.floor(Math.random() * open.length)];
    seen.push(i); S.barkSeen[id] = seen; S.barkCD[pid] = key;
    addBubble(X, n.def.id, L.fmt(lines[i], S, X), true); barkGap = 240;
  }

  // ---- hooks
  G.on("mapLoad", (X) => { bubbles.length = 0; mapT = 0; talkCache = null; project(X, true); lastSig = sigOf(X); });
  function sigOf(X) { const c = L.clock(X.mapId); return c.h + ":" + L.sun(X.mapId).phase + ":" + c.wd; }
  G.on("tick", (X) => {
    mapT++; if (barkGap > 0) barkGap--;
    // a bark never talks over a conversation: once a script or a menu opens, the passing remark is gone
    const talking = X.busy || X.layers.length > 1;
    for (let i = bubbles.length - 1; i >= 0; i--) if (--bubbles[i].t <= 0 || (talking && bubbles[i].bark)) bubbles.splice(i, 1);
    if (!X.S || !X.M) return;
    if (++scanT % 30 === 0) {
      const s = sigOf(X); if (s !== lastSig) { const prev = lastSig; lastSig = s; X.fire("timeChange", prev, s); }
      if (!X.busy) project(X, false);
      talkCache = null;
    }
    if (scanT % 20 === 0) barkScan(X);
    if (scanT % 150 === 0 && !X.busy) for (const n of X.npcs) if (n.asleep && !n.brain && X.npcVisible(n) && onScreen(X, n.x, n.y) && Math.random() < 0.6) X.emote(n.def.id, "zzz");
  });
  G.on("draw:over", (X, ox, oy) => {
    for (const b of bubbles) drawBubble(X, b, ox, oy);
    // talk marker: "..." over the first follower (or Orion) while a party talk is waiting
    if (X.layers.length === 1 && !X.busy && Object.keys(G.talks).length && talkNow(X) && X.frame % 90 < 60 && X.GF.emote) {
      const f = X.followers[0] && X.SET.follow && !X.S.noFollow && !X.S.driving ? X.followers[0] : null;
      const px = f ? X.ip(f.opx, f.px) : X.ip(X.player.opx, X.player.px), py = f ? X.ip(f.opy, f.py) : X.ip(X.player.opy, X.player.py);
      X.g.drawImage(X.GF.emote("..."), Math.round(px - ox) + 2, Math.round(py - oy) - 24);
    }
  });
  function talkNow(X) {
    if (talkCache !== null) return talkCache;
    const S = X.S; if (!S || S.party.length < 2) return (talkCache = false);
    return (talkCache = L.talkAvailable(S, X, S.party.map((m) => m.id), X.mapId) || false);
  }
  G.on("menu", (X) => {
    if (!Object.keys(G.talks).length || !X.S || X.S.party.length < 2) return null;
    talkCache = null; const t = talkNow(X);
    return { label: "Talk", right: t ? "new" : null, disabled: !t, close: true, after: "Items", run: async () => { if (!t) return; await X.runCmds(L.talkCmds(t[0], t[1])); talkCache = null; } };
  });

  // ---- commands
  G.cmd.bubble = async (args, X) => {
    if (X.AUTO) return;
    const [who, text, o] = args, b = addBubble(X, who, L.fmt(text, X.S, X), false);
    if (o && o.wait === false) return;
    while (bubbles.includes(b)) { if (X.hit("a") || X.hit("b")) { b.t = Math.min(b.t, 8); } await X.wait(1); }
  };
  G.cmd.day = async (args, X) => { if (L.applyDay(X.S, args[0])) X.fire("dayChange", X.S.day); };
})(window.GAME);

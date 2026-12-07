// ORION Retro — engine/weather.js: real weather, sky and light on the field (package E2). @orion-tools
// Loads after engine.js, life.js and sky.js. Everything above "BROWSER RUNTIME" is pure and runs in the node tools.
//
//  Where the weather comes from, in order:
//    1. a story beat: ["weather", "whiteout"] (scope "map" by default) ........ S.wxForce, saved with the game
//    2. the place: G.places[map].force = [[cond, kind], ...] (e.g. the shelf storm after dp_f3)
//    3. an authored place: G.places[map].wx = "authored" (the wall, the white, the glass keep their old snow)
//    4. test pins: ?wx=rain&temp=-3&wind=40&cover=1&wxi=0.8
//    5. the real weather at the map's real coordinates (Open-Meteo, cached ~45 min, hourly series)
//    6. offline or blocked (the web artifact's CSP): a deterministic climatology model by date and latitude,
//       seeded per region, stable within an hour. Nothing here ever throws into the game.
//  Privacy: nothing is looked up about the player. One question, once: real weather from your town? On yes the player
//  types a town or ZIP code, picks it from a short list (Open-Meteo's geocoder sees only what was typed), and only the
//  town's name and latitude/longitude rounded to 2 decimals are kept. On no, Arden's reference point. Settings > Weather
//  changes it any time.
//  Requests carry nothing but the request itself: no cookies, no referrer.
(function (root) {
  "use strict";
  const G = root.GAME; if (!G) return;
  let SKY = root.SKY; // sky.js loads first (index.html order; the tools load @orion-tools files sorted)
  G.on && G.on("mapLoad", () => { SKY = SKY || root.SKY; });
  const WX = (root.WX = root.WX || {});
  for (const k of ["cmd", "cmdSpec", "cmdSim", "conds", "condCheck", "condNum", "condWords"]) G[k] = G[k] || {};
  G.hooks = G.hooks || {};
  if (!G.on) G.on = function (name, fn) { (G.hooks[name] = G.hooks[name] || []).push(fn); return fn; };
  const L = () => G.life || null;
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, t) => a + (b - a) * t;

  // ------------------------------------------------------------------ kinds
  const KINDS = ["clear", "cloud", "fog", "drizzle", "rain", "storm", "snow", "sleet", "blizzard", "whiteout"];
  const FLAGS = ["overcast", "wind", "frost", "heat", "hail", "mist", "wet", "cover"]; // true alongside a kind
  WX.KINDS = KINDS; WX.FLAGS = FLAGS;
  G.weatherKinds = Array.from(new Set([].concat(G.weatherKinds || [], KINDS, FLAGS, ["overcast", "heat", "wind", "frost", "whiteout"])));
  const RAINY = ["drizzle", "rain", "storm", "sleet"], SNOWY = ["snow", "blizzard", "whiteout", "sleet"];
  // presets for forced or pinned weather (intensities 0..1, wind km/h, temp °C cap)
  const PRESET = {
    clear: { cloud: 0.05 }, cloud: { cloud: 0.9 }, overcast: { cloud: 0.9 },
    fog: { fog: 0.8, cloud: 0.7, wind: 4 }, drizzle: { rain: 0.12, cloud: 1 }, rain: { rain: 0.5, cloud: 1, wind: 14 },
    storm: { rain: 0.85, cloud: 1, storm: 1, wind: 38 }, snow: { snow: 0.45, cloud: 1, wind: 10, tmax: -1 },
    sleet: { rain: 0.3, snow: 0.25, cloud: 1, wind: 16, tmax: 1, tmin: -1 }, blizzard: { snow: 1, wind: 62, fog: 0.35, cloud: 1, tmax: -6 },
    whiteout: { snow: 1, wind: 78, fog: 0.75, cloud: 1, tmax: -15 },
    // the authored South look before this package: steady light snow, no wind to speak of
    "snow-light": { kind: "snow", snow: 0.3, cloud: 0.8, wind: 6, tmax: -8 },
  };
  WX.PRESET = PRESET;

  // ------------------------------------------------------------------ small pure helpers
  function hash01(a, b) { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  WX.hash01 = hash01;
  // smooth value noise over integer knots
  function vnoise(seed, t, period) { const x = t / period, k = Math.floor(x), f = x - k, s = f * f * (3 - 2 * f); return lerp(hash01(seed, k), hash01(seed, k + 1), s); }
  function invNorm(p) { // Acklam's rational approximation, |error| < 1.2e-9
    p = clamp(p, 1e-9, 1 - 1e-9);
    const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924], b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857], c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878], d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
    if (p < 0.02425) { const q = Math.sqrt(-2 * Math.log(p)); return (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    if (p > 1 - 0.02425) { const q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    const q = p - 0.5, r = q * q; return ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  }
  const round2 = (x) => Math.round(x * 100) / 100;
  WX.round2 = round2;

  // ------------------------------------------------------------------ WMO code -> game weather (pure)
  // sample: { time, temp °C, rain mm/h, snow cm/h, code, cloud 0..1, wind km/h, dir (from, deg), vis m, depth m? }
  // Rain/snow ramps follow the UE5 presentation: more resolution at low rates, headroom for a real downpour.
  function rainAmount(rate) { const R = [0, 0.2, 1, 4, 8, 25, 50], A = [0, 0.08, 0.2, 0.4, 0.6, 0.9, 1]; for (let i = 1; i < R.length; i++) if (rate < R[i]) return lerp(A[i - 1], A[i], clamp((rate - R[i - 1]) / (R[i] - R[i - 1]), 0, 1)); return 1; }
  WX.rainAmount = rainAmount;
  const SNOW_CODES = [71, 73, 75, 77, 85, 86], FREEZING = [56, 57, 66, 67], DRIZZLE = [51, 53, 55], RAIN_CODES = [61, 63, 65, 80, 81, 82], STORM_CODES = [95, 96, 99];
  WX.VALID_CODES = [0, 1, 2, 3, 45, 48].concat(DRIZZLE, FREEZING, RAIN_CODES, SNOW_CODES, STORM_CODES);
  WX.classify = function (s) {
    const code = s.code | 0, temp = s.temp == null ? 10 : s.temp, wind = s.wind || 0, vis = s.vis == null ? 20000 : s.vis;
    let rain = rainAmount(Math.max(0, s.rain || 0)), snow = Math.sqrt(clamp((s.snow || 0) / 3, 0, 1));
    // a code with a trace (interval amounts can round to zero)
    if ([65, 67, 82].includes(code)) rain = Math.max(rain, 0.6); else if ([63, 81].includes(code)) rain = Math.max(rain, 0.35);
    else if ([61, 66, 80, 55, 57].includes(code)) rain = Math.max(rain, 0.18); else if ([51, 53, 56].includes(code)) rain = Math.max(rain, 0.08);
    if ([75, 86].includes(code)) snow = Math.max(snow, 0.75); else if (code === 73) snow = Math.max(snow, 0.45); else if ([71, 77, 85].includes(code)) snow = Math.max(snow, 0.2);
    if (SNOW_CODES.includes(code) && !(s.rain > 0.05)) rain = 0;
    const storm = STORM_CODES.includes(code) ? 1 : 0;
    let kind;
    if (storm) { kind = temp <= 0.5 ? "blizzard" : "storm"; if (kind === "storm") rain = Math.max(rain, 0.55); }
    else if (FREEZING.includes(code) || (rain > 0.02 && snow > 0.02)) kind = "sleet";
    else if (snow > 0.02 || SNOW_CODES.includes(code)) kind = "snow";
    else if (DRIZZLE.includes(code)) kind = "drizzle";
    else if (rain > 0.02 || RAIN_CODES.includes(code)) kind = rain < 0.12 ? "drizzle" : "rain";
    else if (code === 45 || code === 48 || vis < 1000) kind = "fog";
    else kind = code === 3 || (s.cloud != null && s.cloud >= 0.75) ? "cloud" : "clear";
    if ((kind === "rain" || kind === "drizzle") && temp <= -0.5) kind = "sleet"; // freezing rain reads as sleet on screen
    if ((kind === "snow" || kind === "sleet") && temp > 3.5 && snow < 0.3) { kind = rain > 0.12 ? "rain" : "drizzle"; rain = Math.max(rain, 0.1); snow = 0; }
    if (kind === "snow" && (wind >= 45 || (wind >= 32 && vis < 400))) kind = "blizzard";
    const fog = vis >= 5000 ? 0 : clamp(1 - Math.log10(Math.max(vis, 50) / 100) / Math.log10(50), 0, 1);
    const cloud = s.cloud != null ? clamp(s.cloud, 0, 1) : kind === "clear" ? 0.1 : 0.9;
    return {
      kind, rain: kind === "snow" || kind === "blizzard" ? 0 : rain, snow: kind === "rain" || kind === "drizzle" || kind === "storm" ? 0 : snow,
      fog: kind === "fog" ? Math.max(fog, 0.55) : fog * 0.7, cloud: RAINY.includes(kind) || SNOWY.includes(kind) ? Math.max(cloud, 0.85) : cloud,
      storm, hail: code === 96 || code === 99, wind, dir: s.dir || 0, temp, vis, code,
    };
  };

  // ------------------------------------------------------------------ Open-Meteo (keyless) and IP region parsing (pure)
  const OM_FIELDS = "temperature_2m,precipitation,rain,showers,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,visibility";
  WX.weatherUrl = (lat, lon) => `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(2)}&longitude=${lon.toFixed(2)}&current=${OM_FIELDS}&hourly=${OM_FIELDS},snow_depth&past_days=2&forecast_days=2&timezone=UTC&temperature_unit=celsius&wind_speed_unit=kmh&precipitation_unit=mm`;
  const UNITS = { temperature_2m: "°C", precipitation: "mm", rain: "mm", showers: "mm", snowfall: "cm", weather_code: "wmo code", cloud_cover: "%", wind_speed_10m: "km/h", wind_direction_10m: "°", visibility: "m", snow_depth: "m" };
  const fin = (v) => typeof v === "number" && isFinite(v);
  function isoUtc(t) { if (typeof t !== "string") return NaN; if (/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(t)) t += ":00Z"; else if (/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d$/.test(t)) t += "Z"; return Date.parse(t); }
  function unitsOk(u, fields) { if (!u) return false; for (const f of fields) if (u[f] != null && u[f] !== UNITS[f]) return false; return true; }
  // parseOpenMeteo(jsonOrText, nowMs) -> { current: sample|null, hourly: [sample...] } or null (never throws)
  WX.parseOpenMeteo = function (json, nowMs) {
    try {
      const j = typeof json === "string" ? JSON.parse(json) : json; if (!j || typeof j !== "object" || j.error) return null;
      const out = { current: null, hourly: [] };
      const mk = (src, i, interval) => {
        const v = (k) => (i == null ? src[k] : src[k] && src[k][i]);
        const code = v("weather_code"), temp = v("temperature_2m"), cloud = v("cloud_cover"), wind = v("wind_speed_10m"), dir = v("wind_direction_10m");
        if (!fin(code) || code !== Math.floor(code) || !WX.VALID_CODES.includes(code)) return null;
        if (!fin(temp) || temp < -95 || temp > 65 || !fin(cloud) || cloud < 0 || cloud > 100 || !fin(wind) || wind < 0 || !fin(dir) || dir < 0 || dir > 360) return null;
        const precip = v("precipitation"), rainV = v("rain"), showers = v("showers"), snowV = v("snowfall"), vis = v("visibility"), depth = v("snow_depth");
        for (const a of [precip, rainV, showers, snowV]) if (a != null && (!fin(a) || a < 0)) return null;
        let snow = fin(snowV) ? snowV : SNOW_CODES.includes(code) ? (precip || 0) * 0.7 : 0;
        let rain = fin(rainV) || fin(showers) ? (rainV || 0) + (showers || 0) : Math.max(0, (precip || 0) - snow / 0.7);
        const k = 3600 / (interval || 3600); // interval amounts -> hourly rates
        return { temp, rain: rain * k, snow: snow * k, code, cloud: cloud / 100, wind: Math.min(wind, 250), dir: dir % 360, vis: fin(vis) && vis >= 0 ? vis : code === 45 || code === 48 ? 300 : null, depth: fin(depth) && depth >= 0 ? depth : null };
      };
      if (j.current && unitsOk(j.current_units, Object.keys(UNITS)) && (!j.current_units || j.current_units.time == null || j.current_units.time === "iso8601")) {
        const t = isoUtc(j.current.time), iv = j.current.interval;
        const okIv = iv == null || (fin(iv) && iv >= 60 && iv <= 3600);
        if (okIv && isFinite(t) && (nowMs == null || (nowMs - t >= -10 * 60000 && nowMs - t <= 90 * 60000))) { const s = mk(j.current, null, iv || 900); if (s) { s.time = t; out.current = s; } }
      }
      const h = j.hourly;
      if (h && Array.isArray(h.time) && unitsOk(j.hourly_units, Object.keys(UNITS))) {
        for (let i = 0; i < h.time.length; i++) { const t = isoUtc(h.time[i]); if (!isFinite(t)) continue; const s = mk(h, i, 3600); if (s) { s.time = t; out.hourly.push(s); } }
        out.hourly.sort((a, b) => a.time - b.time);
      }
      return out.current || out.hourly.length ? out : null;
    } catch (e) { return null; }
  };
  // parseIpRegion(json) -> { lat, lon } rounded to 2 decimals, or null. Nothing else is kept.
  WX.parseIpRegion = function (json) {
    try {
      const j = typeof json === "string" ? JSON.parse(json) : json; if (!j || typeof j !== "object") return null;
      if (j.success === false || j.error === true) return null;
      const lat = j.latitude, lon = j.longitude;
      if (!fin(lat) || !fin(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180 || (lat === 0 && lon === 0)) return null;
      return { lat: round2(lat), lon: round2(lon) };
    } catch (e) { return null; }
  };
  WX.IP_PROVIDERS = []; // none: no IP lookups (kept for the tools that list providers)

  // ------------------------------------------------------------------ climatology model (offline, deterministic)
  // Monthly mean temperature (°C), diurnal range, wet-hour fraction by month, mean wind, fog chance by month, cloudiness.
  const CLIMATE = {
    home: { t: [0.6, 2.4, 7, 12.8, 17.6, 21.9, 23.8, 23.1, 19.6, 13.3, 7.6, 2.6], dr: 11, wet: [0.14, 0.13, 0.14, 0.13, 0.13, 0.12, 0.12, 0.11, 0.09, 0.09, 0.11, 0.13], wind: 10, fog: [0.05, 0.05, 0.04, 0.05, 0.07, 0.09, 0.11, 0.13, 0.15, 0.13, 0.09, 0.06], cloud: 0.55, prevail: 250 },
    dc: { t: [2, 3.6, 7.8, 13.5, 18.8, 23.9, 26.6, 25.7, 21.8, 15.3, 9.4, 4.3], dr: 9, wet: [0.11, 0.1, 0.12, 0.11, 0.12, 0.1, 0.1, 0.09, 0.08, 0.08, 0.09, 0.1], wind: 13, fog: [0.03, 0.03, 0.03, 0.03, 0.03, 0.03, 0.03, 0.04, 0.05, 0.05, 0.04, 0.03], cloud: 0.5, prevail: 270 },
    rome: { t: [7.5, 8.3, 10.8, 13.6, 17.8, 22, 24.9, 25, 21.4, 17.2, 12, 8.6], dr: 10, wet: [0.09, 0.09, 0.08, 0.08, 0.06, 0.03, 0.02, 0.03, 0.06, 0.09, 0.11, 0.1], wind: 9, fog: [0.05, 0.04, 0.03, 0.02, 0.01, 0.01, 0.01, 0.01, 0.02, 0.04, 0.05, 0.06], cloud: 0.4, prevail: 240 },
    levant: { t: [8.1, 9.3, 12.3, 16.4, 20.8, 23.9, 25.6, 25.6, 24, 20.9, 15.1, 10], dr: 12, wet: [0.07, 0.07, 0.05, 0.02, 0.005, 0, 0, 0, 0, 0.01, 0.03, 0.06], wind: 12, fog: [0.01, 0.01, 0.01, 0, 0, 0, 0, 0, 0, 0, 0.01, 0.01], cloud: 0.22, prevail: 290 },
    port: { t: [11.4, 11.1, 9.6, 6.9, 4.1, 2, 1.6, 2.6, 4.6, 6.9, 8.9, 10.4], dr: 7, wet: [0.1, 0.09, 0.11, 0.12, 0.12, 0.11, 0.11, 0.1, 0.09, 0.09, 0.09, 0.1], wind: 28, fog: [0.03, 0.03, 0.03, 0.04, 0.04, 0.04, 0.04, 0.04, 0.03, 0.03, 0.03, 0.03], cloud: 0.72, prevail: 270 },
    station: { t: [-3, -9, -18, -21, -23, -23, -26, -27, -25, -19, -10, -4], dr: 4, wet: [0.08, 0.07, 0.07, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.06, 0.07, 0.08], wind: 20, fog: [0.06, 0.06, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.05, 0.06, 0.06], cloud: 0.6, prevail: 110 },
    plateau: { t: [-8, -16, -26, -30, -32, -32, -35, -36, -34, -27, -16, -9], dr: 5, wet: [0.04, 0.04, 0.04, 0.03, 0.03, 0.03, 0.03, 0.03, 0.03, 0.03, 0.04, 0.04], wind: 18, fog: [0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04, 0.04], cloud: 0.45, prevail: 200 },
  };
  WX.CLIMATE = CLIMATE;
  const LATK = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90], MEAN = [27, 26.5, 25, 20, 13, 7, 1, -7, -18, -25], AMP = [0.5, 1.5, 4, 7, 11, 12, 14, 15, 16, 16];
  const pl = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return lerp(ys[i - 1], ys[i], (x - xs[i - 1]) / (xs[i] - xs[i - 1])); return ys[ys.length - 1]; };
  // a climate for any coordinates (the player's own town, offline): latitude bands, hemisphere-correct seasons
  WX.climateFor = function (geo) {
    const id = geo && geo.id, ref = id === "home" ? (L() && L().HOME_REF) || { lat: 38.90, lon: -82.30 } : null;
    if (id && CLIMATE[id] && (id !== "home" || (Math.abs(geo.lat - ref.lat) < 1.5 && Math.abs(geo.lon - ref.lon) < 1.5))) return CLIMATE[id];
    const lat = geo ? geo.lat : 38.90, a = Math.abs(lat), m = pl(LATK, MEAN, a), amp = pl(LATK, AMP, a);
    const t = []; for (let i = 0; i < 12; i++) t.push(m - amp * Math.cos((2 * Math.PI * (i + 0.5 - 0.6 + (lat < 0 ? 6 : 0))) / 12));
    return { t, dr: a > 60 ? 5 : 10, wet: new Array(12).fill(a < 30 && a > 15 ? 0.04 : 0.1), wind: a > 55 ? 20 : 12, fog: new Array(12).fill(0.05), cloud: 0.5, prevail: lat >= 0 ? 260 : 280 };
  };
  const monthly = (arr, doy) => { const x = (doy - 15) / 30.44, i = Math.floor(x), f = x - i; return lerp(arr[((i % 12) + 12) % 12], arr[(((i + 1) % 12) + 12) % 12], f); };
  const seedOf = (geo) => (Math.round((geo ? geo.lat : 0) * 100) * 73856093) ^ (Math.round((geo ? geo.lon : 0) * 100) * 19349663);
  const MODEL_CACHE = new Map();
  // model(geo, ms) -> an hourly sample (same shape as Open-Meteo's), stable for the whole hour
  WX.model = function (geo, ms) {
    const hr = Math.floor(ms / 3600000), seed = seedOf(geo), key = seed + ":" + hr;
    const hit = MODEL_CACHE.get(key); if (hit) return hit;
    const C = WX.climateFor(geo), lon = geo ? geo.lon : 0;
    const solarMs = hr * 3600000 + (lon / 15) * 3600000, sd = new Date(solarMs);
    const doy = (Date.UTC(sd.getUTCFullYear(), sd.getUTCMonth(), sd.getUTCDate()) - Date.UTC(sd.getUTCFullYear(), 0, 1)) / 86400000;
    const solar = sd.getUTCHours() + sd.getUTCMinutes() / 60, day = Math.floor(solarMs / 86400000);
    let temp = monthly(C.t, doy) + (C.dr / 2) * Math.cos((2 * Math.PI * (solar - 15)) / 24) + (vnoise(seed + 11, hr, 30) - 0.5) * 8 + (vnoise(seed + 12, hr, 101) - 0.5) * 4;
    const w = 0.62 * vnoise(seed + 21, hr, 7) + 0.38 * vnoise(seed + 22, hr, 29);
    const pwet = monthly(C.wet, doy), thr = pwet <= 0.0005 ? 2 : 0.5 + 0.2 * invNorm(1 - pwet);
    const i = clamp(((w - thr) / Math.max(0.05, 1 - thr)) * 2.2, 0, 1), wet = w > thr;
    const cloud = wet ? 1 : clamp(C.cloud * 0.6 + (w - (thr - 0.32)) / 0.32, 0, 1) * 0.92;
    let wind = C.wind * (0.4 + 1.2 * vnoise(seed + 31, hr, 9)) + (wet ? i * 14 : 0);
    const dir = (((C.prevail + (vnoise(seed + 32, hr, 37) - 0.5) * 220) % 360) + 360) % 360;
    if (wet) temp -= 1.5 * i;
    let code = cloud > 0.85 ? 3 : cloud > 0.45 ? 2 : cloud > 0.15 ? 1 : 0, rain = 0, snow = 0, vis = 24000;
    if (wet) {
      if (temp <= 0.5) { snow = 0.1 + 2.6 * Math.pow(i, 1.4); code = i > 0.66 ? 75 : i > 0.33 ? 73 : 71; }
      else if (temp < 2.5) { rain = 0.2 + 1.5 * i; snow = 0.1 + 0.6 * i; code = 66; }
      else if (i > 0.82 && temp > 17) { rain = 4 + 20 * i; code = 95; }
      else { rain = 0.15 + 7 * Math.pow(i, 1.6); code = i < 0.12 ? 53 : i > 0.66 ? 65 : i > 0.33 ? 63 : 61; }
      vis = 12000 - 9000 * i;
    } else if (solar > 3.5 && solar < 9.5 && wind < 13 && hash01(seed + 41, day) < monthly(C.fog, doy) * 2.2) {
      const f = hash01(seed + 42, day); code = 45; vis = 120 + 900 * f; wind *= 0.4;
    }
    const s = { time: hr * 3600000, temp: Math.round(temp * 10) / 10, rain, snow, code, cloud, wind: Math.round(wind), dir: Math.round(dir), vis, depth: null, model: true };
    if (MODEL_CACHE.size > 4000) MODEL_CACHE.clear();
    MODEL_CACHE.set(key, s); return s;
  };

  // ------------------------------------------------------------------ ground state from the last days (pure)
  // cover 0..1 (snow lying), wet 0..1 (puddles), frost 0..1. Uses Open-Meteo's snow_depth when it has one.
  WX.ground = function (series, t, geo) {
    const now = series.at(t); if (!now) return { cover: 0, wet: 0, frost: 0 };
    let depth = 0;
    if (now.depth != null) depth = now.depth * 100;
    else {
      for (let h = 96; h >= 1; h--) { const s = series.at(t - h * 3600000); if (!s) continue; depth += s.snow || 0; if (s.temp > 0) depth -= 0.12 * s.temp * (s.cloud < 0.5 ? 1.6 : 1); if (s.rain > 0 && s.temp > 1) depth -= 0.2 * s.rain; depth = Math.max(0, depth); }
      depth += now.snow || 0;
    }
    let fresh = 0; for (let h = 0; h <= 6; h++) { const s = series.at(t - h * 3600000); if (s) fresh += (s.snow || 0) * (s.temp <= 1 ? 1 : 0.3); }
    let wet = 0; for (let h = 0; h <= 10; h++) { const s = series.at(t - h * 3600000); if (!s) continue; wet += (s.rain || 0) * Math.exp(-h / (s.temp > 18 ? 2 : 4.5)); }
    const cover = depth <= 0.05 ? 0 : clamp(Math.pow(depth / 6, 0.7), 0.08, 1);
    const ld = geo ? new Date(t + (geo.lon / 15) * 3600000).getUTCHours() : 6;
    const frost = cover < 0.15 && now.temp <= 0.5 && now.cloud < 0.7 && (ld < 10 || ld >= 18) ? clamp((1 - now.temp) / 5, 0.3, 1) : 0;
    // fresh: snow in the last six hours (roads and paths still white; later they are ploughed and trodden clear)
    return { cover, wet: clamp(wet / 2.2, 0, 1), frost, fresh: cover > 0 ? clamp(fresh / 1.5, 0, 1) : 0, depthCm: Math.round(depth * 10) / 10 };
  };

  // ------------------------------------------------------------------ the weather series for a place (live cache or model)
  const LIVE = new Map(); // key "lat,lon" -> { at, hourly: [...], current }
  const keyOf = (geo) => round2(geo.lat).toFixed(2) + "," + round2(geo.lon).toFixed(2);
  WX._live = LIVE;
  function seriesFor(geo) {
    const live = LIVE.get(keyOf(geo));
    return {
      live,
      at(t) {
        if (live && live.hourly.length) {
          const h = live.hourly, i = Math.floor((t - h[0].time) / 3600000);
          if (i >= 0 && i < h.length && Math.abs(h[i].time - Math.floor(t / 3600000) * 3600000) < 1) return h[i];
        }
        return WX.model(geo, t);
      },
    };
  }
  WX.seriesFor = seriesFor;

  // ------------------------------------------------------------------ places (content/x/16_places.js)
  const OUT_RE = /grass|field|road|sidewalk|dirt|sand|snow|forest|flowers|water|ice|tree/;
  function outdoorOf(m) {
    if (!m) return false; if (m.outdoor != null) return !!m.outdoor;
    let n = 0, tot = 0; for (const row of m.tiles || []) for (const ch of row) { tot++; const t = G.tiles[ch]; if (t && OUT_RE.test(t[0])) n++; }
    return tot > 0 && n / tot > 0.3;
  }
  WX.place = function (mapId) {
    const m = (G.maps || {})[mapId], p = (G.places || {})[mapId] || {}, out = outdoorOf(m);
    return Object.assign({ out: out ? 1 : 0, wx: "real", sky: out ? "real" : "indoor", windows: false, quiet: false }, p);
  };
  function geoOf(mapId) { const l = L(); return l && l.geo ? l.geo(mapId) : { id: "home", lat: 38.90, lon: -82.30 }; }
  const nowMs = () => { const l = L(); return l && l.now ? l.now() : Date.now(); };
  WX.geo = geoOf; WX.now = nowMs;

  // a tiny flag-expression evaluator for node (the browser passes X.cond)
  function flagCond(c, S) { if (!c) return true; const any = c.includes("|"); const f = (t) => { t = t.trim(); const neg = t[0] === "!"; if (neg) t = t.slice(1); const v = !!(S && S.flags && S.flags[t]); return neg ? !v : v; }; const ts = c.split(any ? "|" : "&"); return any ? ts.some(f) : ts.every(f); }

  // ------------------------------------------------------------------ the state the game reads
  // at(mapId, S, X) -> { kind, rain, snow, fog, cloud, storm, wind, dir, temp, cover, wet, frost, hail, source, ... }
  let PINS = null; // browser: query-string pins
  const STATE_CACHE = new Map();
  function forced(S, mapId, X) {
    const f = S && S.wxForce;
    if (f && f.kind && (!f.map || f.map === mapId) && (!f.region || f.region === geoOf(mapId).id)) return { kind: f.kind, why: "script" };
    const p = WX.place(mapId);
    for (const fc of p.force || []) { const ok = X && X.condAt ? X.condAt(fc[0], mapId) : X && X.cond ? X.cond(fc[0]) : flagCond(fc[0], S); if (ok) return { kind: fc[1], why: "place" }; }
    if (p.wx === "authored") return { kind: p.authored || "snow-light", why: "authored" };
    return null;
  }
  function applyPreset(st, name) {
    const P = PRESET[name] || PRESET.clear, kind = P.kind || (name === "overcast" ? "cloud" : name);
    Object.assign(st, { kind, rain: P.rain || 0, snow: P.snow || 0, fog: P.fog || 0, cloud: P.cloud || 0, storm: P.storm || 0, hail: false });
    if (P.wind != null) st.wind = Math.max(P.wind, kind === "clear" || kind === "cloud" ? 0 : st.wind * 0.5);
    if (P.tmax != null) st.temp = Math.min(st.temp, P.tmax);
    if (P.tmin != null) st.temp = Math.max(st.temp, P.tmin);
    if (SNOWY.includes(kind) && kind !== "sleet") { st.cover = Math.max(st.cover, 0.85); st.fresh = Math.max(st.fresh || 0, 0.9); }
    if (RAINY.includes(kind)) st.wet = Math.max(st.wet, st.rain + 0.3);
    return st;
  }
  WX.at = function (mapId, S, X) {
    const t = nowMs(), f = forced(S, mapId, X), sig = (mapId || "") + "|" + Math.floor(t / 60000) + "|" + (f ? f.kind + f.why : "") + "|" + (PINS ? PINS.sig : "") + "|" + LIVE.size + "|" + liveRev;
    const hit = STATE_CACHE.get(sig); if (hit) return hit;
    const geo = geoOf(mapId), ser = seriesFor(geo), s = ser.at(t), c = WX.classify(s), gr = WX.ground(ser, t, geo);
    const st = Object.assign({ map: mapId, region: geo.id, lat: geo.lat, lon: geo.lon, at: t, source: s.model ? "model" : "live" }, c, gr);
    if (!f && PINS) {
      if (PINS.wx) applyPreset(st, PINS.wx);
      if (PINS.wxi != null) { const k = PINS.wxi; if (st.rain) st.rain = k; if (st.snow) st.snow = k; if (st.kind === "fog") st.fog = k; }
      if (PINS.temp != null) st.temp = PINS.temp;
      if (PINS.wind != null) st.wind = PINS.wind;
      if (PINS.cover != null) st.cover = PINS.cover;
      if (PINS.wet != null) st.wet = PINS.wet;
      if (PINS.cloud != null) st.cloud = clamp(PINS.cloud, 0, 1);
      st.source = "pin";
    }
    if (f) { applyPreset(st, f.kind); st.source = f.why; }
    const p = WX.place(mapId); if (p.ice) st.cover = 1;
    st.flags = flagsOf(st);
    if (STATE_CACHE.size > 64) STATE_CACHE.clear();
    STATE_CACHE.set(sig, st); return st;
  };
  let liveRev = 0;
  function flagsOf(st) {
    const f = [st.kind];
    if (RAINY.includes(st.kind)) f.push("rain"); if (SNOWY.includes(st.kind)) f.push("snow");
    if (st.kind === "whiteout") f.push("blizzard");
    if (st.cloud >= 0.7 || st.kind !== "clear") f.push("overcast", "cloud");
    if (st.wind >= 30) f.push("wind"); if (st.temp >= 32) f.push("heat"); if (st.frost > 0) f.push("frost");
    if (st.hail) f.push("hail"); if (st.fog > 0.15 && st.kind !== "fog") f.push("mist"); if (st.kind === "fog") f.push("mist");
    if (st.wet > 0.25) f.push("wet"); if (st.cover > 0.3) f.push("cover");
    return Array.from(new Set(f));
  }
  WX.is = (st, k) => st.flags.includes(k);

  // ------------------------------------------------------------------ words for text tokens
  const COMPASS = ["north", "northeast", "east", "southeast", "south", "southwest", "west", "northwest"];
  WX.words = function (st) {
    const k = st.kind, r = st.rain, s = st.snow;
    const weather = k === "clear" ? (st.cloud > 0.35 ? "partly cloudy" : "clear") : k === "cloud" ? "overcast" : k === "fog" ? (st.fog > 0.75 ? "thick fog" : "fog")
      : k === "drizzle" ? "drizzle" : k === "rain" ? (r > 0.7 ? "heavy rain" : r < 0.25 ? "light rain" : "rain") : k === "storm" ? "thunderstorms"
      : k === "snow" ? (s > 0.7 ? "heavy snow" : s < 0.25 ? "light snow" : "snow") : k === "sleet" ? "sleet" : k === "blizzard" ? "a blizzard" : "a whiteout";
    const sky = st.cloud < 0.2 ? "clear" : st.cloud < 0.7 ? "partly cloudy" : "overcast";
    const w = st.wind, wdir = COMPASS[Math.round(((st.dir || 0) % 360) / 45) % 8];
    const wind = w < 5 ? "calm" : (w < 15 ? "a light " : w < 30 ? "a steady " : w < 50 ? "a strong " : "a gale-force ") + wdir + " wind";
    return { weather, sky, wind };
  };
  const F = (c) => Math.round((c * 9) / 5 + 32);
  WX.tempText = (c, unit) => (unit === "F" ? F(c) + "°F" : Math.round(c) + "°C");

  // ------------------------------------------------------------------ conditions (E1 registries)
  const list = (arg) => String(arg).split(",").map((s) => s.trim()).filter(Boolean);
  const mapOf = (X) => (X ? X.MID || X.mapId : null);
  const here = (S, X) => WX.at(mapOf(X) || (S && S.map), S, X);
  G.conds.weather = (arg, S, X) => { const st = here(S, X); return list(arg).some((k) => st.flags.includes(k === "overcast" ? "overcast" : k)); };
  G.condCheck.weather = (arg, where, E) => { for (const v of list(arg)) if (!G.weatherKinds.includes(v)) E(`${where}: weather "${v}" unknown (${KINDS.concat(FLAGS).join(", ")})`); if (!list(arg).length) E(`${where}: empty weather list`); };
  G.condNum.temp = (S, X) => here(S, X).temp;            // "temp<0", "temp>=30" (°C)
  G.condNum.tempf = (S, X) => F(here(S, X).temp);        // "tempf<32"
  G.condNum.wind = (S, X) => here(S, X).wind;            // km/h
  G.condNum.snowcover = (S, X) => Math.round(here(S, X).cover * 100);
  G.condNum.cloud = (S, X) => Math.round(here(S, X).cloud * 100);
  G.condWords.raining = (S, X) => RAINY.includes(here(S, X).kind);
  G.condWords.snowing = (S, X) => SNOWY.includes(here(S, X).kind);
  G.condWords.freezing = (S, X) => here(S, X).temp <= 0;
  const l0 = L(); if (l0 && l0.addTimeTerm) for (const t of ["temp", "tempf", "wind", "snowcover", "cloud", "raining", "snowing", "freezing"]) l0.addTimeTerm(t);

  // ------------------------------------------------------------------ text tokens: {weather} {sky} {wind} {temp} {tempC} {tempF} {sunrise} {sunset} {moonPhase}
  WX.tokens = function (S, X) {
    const id = mapOf(X) || (S && S.map), st = WX.at(id, S, X), w = WX.words(st), us = st.region === "home" || st.region === "dc";
    const out = { weather: w.weather, sky: w.sky, wind: w.wind, temp: WX.tempText(st.temp, us ? "F" : "C"), tempC: WX.tempText(st.temp, "C"), tempF: WX.tempText(st.temp, "F") };
    if (SKY) {
      const geo = geoOf(id), t = nowMs(), fmt = (ms) => (ms == null ? "none today" : hmIn(ms, geo));
      out.sunrise = fmt(SKY.nextSunrise(geo.lat, geo.lon, t - 12 * 3600000, 24 * 3600000)); out.sunset = fmt(SKY.nextSunset(geo.lat, geo.lon, t - 12 * 3600000, 24 * 3600000));
      out.moonPhase = SKY.PHASE_WORDS[SKY.compute(geo.lat, geo.lon, t).moonName];
    }
    return out;
  };
  function hmIn(ms, geo) {
    let h, mi; const tz = geo.tz === "home" || geo.tz == null ? (L() && L().home ? L().home().tz : null) : geo.tz;
    try { const p = {}; for (const x of new Intl.DateTimeFormat("en-US", Object.assign({ hourCycle: "h23", hour: "numeric", minute: "numeric" }, tz ? { timeZone: tz } : {})).formatToParts(new Date(ms))) p[x.type] = x.value; h = +p.hour % 24; mi = +p.minute; }
    catch (e) { const d = new Date(ms); h = d.getHours(); mi = d.getMinutes(); }
    return `${((h + 11) % 12) + 1}:${String(mi).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`;
  }
  WX.TOKENS = ["weather", "sky", "wind", "temp", "tempC", "tempF", "sunrise", "sunset", "moonPhase"];
  // until E1 has a token hook, extend life.js's token table in place (pure wrapper, no file edit)
  if (l0 && l0.tokens && !l0.tokens._wx) {
    const base = l0.tokens; l0.tokens = function (S, X) { const t = base(S, X); try { Object.assign(t, WX.tokens(S, X)); } catch (e) {} return t; };
    l0.tokens._wx = true; if (l0.TOKENS) for (const k of WX.TOKENS) if (!l0.TOKENS.includes(k)) l0.TOKENS.push(k);
  }

  // ------------------------------------------------------------------ commands
  // ["weather", kind, scope?]  kind: clear|cloud|fog|drizzle|rain|storm|snow|sleet|blizzard|whiteout|auto
  //   scope "map" (default: until the player leaves this map), "region" (until they leave the region), "save" (until "auto")
  const SCOPES = ["map", "region", "save"];
  function setForce(S, args, mapId) {
    const [kind, scope] = args;
    if (!kind || kind === "auto" || kind === "real") { delete S.wxForce; return; }
    const sc = scope || "map";
    S.wxForce = { kind, map: sc === "map" ? mapId || S.map || null : null, region: sc === "region" ? geoOf(mapId || S.map).id : null };
  }
  G.cmd.weather = async (args, X) => { if (X && X.S) { setForce(X.S, args, mapOf(X)); STATE_CACHE.clear(); if (WX._refresh) WX._refresh(X, true); } };
  G.cmdSpec.weather = (args, E) => { const [k, sc] = args; if (!(k === "auto" || k === "real" || KINDS.includes(k) || k === "overcast")) E(`weather kind "${k}" unknown (${KINDS.join(", ")}, auto)`); if (sc != null && !SCOPES.includes(sc)) E(`weather scope "${sc}" unknown (${SCOPES.join(", ")})`); };
  G.cmdSim.weather = (args, S) => setForce(S, args, S.map);
  // a map change ends a "map"-scoped force; leaving the region ends a "region" one
  G.on("mapLoad", (X, id) => { const S = X && X.S, f = S && S.wxForce; if (!f) return; if ((f.map && f.map !== id) || (f.region && f.region !== geoOf(id).id)) delete S.wxForce; });

  // ================================================================== BROWSER RUNTIME
  if (typeof document === "undefined" || typeof window === "undefined" || !window.document) return;
  const qs = new URLSearchParams(location.search);
  const AUTO = qs.has("auto");
  const NONET = AUTO || qs.get("wxnet") === "0";
  const num = (k) => (qs.has(k) && qs.get(k) !== "" && isFinite(+qs.get(k)) ? +qs.get(k) : null);
  if (["wx", "temp", "wind", "cover", "wxi", "wet", "cloud"].some((k) => qs.has(k))) {
    PINS = { wx: qs.get("wx") || null, temp: num("temp"), wind: num("wind"), cover: num("cover"), wxi: num("wxi"), wet: num("wet"), cloud: num("cloud") };
    if (PINS.wx && !PRESET[PINS.wx]) PINS.wx = null;
    PINS.sig = JSON.stringify(PINS);
  }
  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} },
  };
  const SYNC_KEY = "orion_retro_sync", WX_KEY = "orion_retro_wx";
  if (qs.get("wxreset") === "1") { store.del(SYNC_KEY); store.del(WX_KEY); }

  // ---- consent (asked once, ever) and the player's region
  let SYNC = store.get(SYNC_KEY); // { v:1, decided, yes, lat, lon, at }
  const testRun = () => AUTO || qs.has("map") || qs.has("wx") || qs.has("hour") || qs.has("date") || qs.has("nosync");
  WX.consentPrompt = "Use the real weather and sky from your town? (Settings can change it.)";
  WX.consentOptions = ["No, keep Arden", "Yes, pick my town"]; // the cursor starts on No: mashing through the title never consents
  // asked again only if an old "yes" never got a place (the old IP lookup failed)
  WX.needsConsent = () => (!(SYNC && SYNC.decided) || (SYNC.yes && SYNC.lat == null)) && !testRun();
  WX.synced = () => !!(SYNC && SYNC.yes && SYNC.lat != null);
  // Engine: `if (window.WX && WX.needsConsent()) await WX.askConsent(choose);` once, on the title screen.
  WX.askConsent = async function (choose, askText) {
    if (!WX.needsConsent() || typeof choose !== "function") return;
    const i = await choose(WX.consentPrompt, WX.consentOptions);
    if (i === 1 && typeof askText === "function" && (await WX.pickTown(choose, askText))) return;
    WX.consent(false);
  };
  // consent(false): Arden's own weather. (A "yes" is only ever a town the player picked: WX.pickTown.)
  WX.consent = function (yes) {
    if (yes) return;
    SYNC = { v: 2, decided: true, yes: false, lat: null, lon: null, place: null, at: Date.now() };
    store.set(SYNC_KEY, SYNC);
    applyHome();
  };
  WX.townName = () => (SYNC && SYNC.yes && SYNC.lat != null ? SYNC.place || "your town" : null);
  // "Chillicothe, OH" / "45601" / "Rome, Italy": search the name (or postal code), rank by the part after the comma
  const STATES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", FL: "Florida", GA: "Georgia", HI: "Hawaii", ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi", MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma", OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia", WI: "Wisconsin", WY: "Wyoming", DC: "District of Columbia" };
  WX.geocode = async function (q) {
    const [name, ...more] = String(q).split(","), hint = more.join(" ").trim().toLowerCase(), full = STATES[hint.toUpperCase()] ? STATES[hint.toUpperCase()].toLowerCase() : hint;
    const j = await getJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name.trim())}&count=10&language=en&format=json`, 10000);
    const rs = ((j && j.results) || []).filter((r) => isFinite(r.latitude) && isFinite(r.longitude));
    const score = (r) => (!full ? 0 : [r.admin1, r.country, r.country_code].some((v) => v && String(v).toLowerCase().startsWith(full)) ? 2 : 0) + (r.country_code === "US" ? 0.5 : 0);
    return rs.sort((a, b) => score(b) - score(a)).slice(0, 4).map((r) => ({ label: [r.name, r.admin1, r.country_code === "US" ? null : r.country].filter(Boolean).join(", "), lat: round2(r.latitude), lon: round2(r.longitude) }));
  };
  // ask for a town, show the matches, keep the one picked; true when a town was set
  WX.pickTown = async function (choose, askText) {
    for (;;) {
      const q = await askText("Your town or ZIP code", "Chillicothe, OH  or  45601");
      if (!q || q.trim().length < 2) return false;
      let found = []; try { found = await WX.geocode(q.trim()); } catch (e) { found = null; }
      if (!found || !found.length) { const k = await choose(found ? `Couldn't find "${q.trim()}".` : "Can't reach the weather service right now.", ["Try again", "Keep Arden"]); if (k === 0) continue; return false; }
      const k = await choose("Which one?", [...found.map((f) => f.label.length > 34 ? f.label.slice(0, 33) + "." : f.label), "None of these"]);
      if (k < 0 || k >= found.length) continue;
      const f = found[k];
      SYNC = { v: 2, decided: true, yes: true, lat: f.lat, lon: f.lon, place: f.label, at: Date.now() };
      store.set(SYNC_KEY, SYNC); applyHome(); fetchFor(geoOf(null), true);
      return true;
    }
  };
  G.cmd.wx_consent = async (args, X) => { if (args[0] === "yes" && X && X.choose && X.askText && (await WX.pickTown(X.choose, X.askText))) return; WX.consent(false); };
  G.cmdSpec.wx_consent = (args, E) => { if (!["yes", "no"].includes(args[0])) E(`wx_consent needs "yes" or "no"`); };
  function applyHome() {
    const l = L(); if (!l || !l.setHome || l.homeLocked) return;
    if (WX.synced()) l.setHome(SYNC.lat, SYNC.lon, null); // the player's own clock and place
    else if (l.resetHome) l.resetHome();
    STATE_CACHE.clear();
  }
  async function getJson(url, ms) {
    if (NONET || typeof fetch !== "function") throw new Error("offline");
    const ac = typeof AbortController === "function" ? new AbortController() : null, to = setTimeout(() => ac && ac.abort(), ms || 12000);
    try { const r = await fetch(url, { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store", signal: ac ? ac.signal : undefined }); if (!r.ok) throw new Error("http " + r.status); return await r.json(); }
    finally { clearTimeout(to); }
  }
  // (the old IP-region lookup is gone: the town is always one the player typed and picked)
  WX.status = () => ({ decided: !!(SYNC && SYNC.decided), synced: WX.synced(), lat: SYNC && SYNC.lat, lon: SYNC && SYNC.lon, online: !NONET, live: Array.from(LIVE.keys()), lastError: lastErr });

  // ---- weather fetches: per real place, cached ~45 min in memory and localStorage, retried after 10 min on failure
  const REFRESH = 45 * 60000, RETRY = 10 * 60000, inflight = {}, tried = {};
  let lastErr = null;
  (function loadCache() { const c = store.get(WX_KEY); if (!c || typeof c !== "object") return; for (const [k, v] of Object.entries(c)) if (v && Array.isArray(v.hourly) && Date.now() - v.at < 48 * 3600000) LIVE.set(k, v); })();
  function saveCache() { const o = {}; for (const [k, v] of LIVE) o[k] = v; store.set(WX_KEY, o); }
  async function fetchFor(geo, force) {
    if (NONET || !geo || !isFinite(geo.lat)) return;
    const k = keyOf(geo), have = LIVE.get(k);
    if (!force && have && Date.now() - have.at < REFRESH) return;
    if (inflight[k] || (!force && tried[k] && Date.now() - tried[k] < RETRY)) return;
    inflight[k] = true; tried[k] = Date.now();
    try {
      const p = WX.parseOpenMeteo(await getJson(WX.weatherUrl(round2(geo.lat), round2(geo.lon)), 15000), Date.now());
      if (p) {
        // the current conditions replace their hour in the series (they are fresher than the hourly model run)
        if (p.current) { const h0 = Math.floor(p.current.time / 3600000) * 3600000, i = p.hourly.findIndex((s) => s.time === h0); const cur = Object.assign({}, p.current, { time: h0, depth: i >= 0 ? p.hourly[i].depth : null }); if (i >= 0) p.hourly[i] = cur; }
        LIVE.set(k, { at: Date.now(), hourly: p.hourly.map((s) => ({ time: s.time, temp: s.temp, rain: round2(s.rain), snow: round2(s.snow), code: s.code, cloud: round2(s.cloud), wind: Math.round(s.wind), dir: Math.round(s.dir), vis: s.vis, depth: s.depth })) });
        liveRev++; STATE_CACHE.clear(); saveCache(); lastErr = null;
      } else lastErr = "bad payload";
    } catch (e) { lastErr = String((e && e.message) || e); }
    finally { inflight[k] = false; }
  }
  WX.fetchFor = fetchFor;

  // ================================================================== the field: hooks and drawing
  let CUR = null, CURMAP = null, lastPoll = 0, EASE = null, seasonSig = "", holidaySig = "", soundSig = "";
  const view = (X) => {
    const M = X.M, rows = (M && M.tiles) || [];
    return { g: X.g, W: X.W || 256, H: X.H || 224, TS: X.TS || 16, MID: X.MID || X.mapId, M, frame: X.frame || 0, S: X.S,
      tileAt: X.tileAt || ((x, y) => { const r = rows[y]; return r && x >= 0 && x < r.length ? r[x] : null; }) };
  };
  const tileName = (ch) => { const t = ch != null && G.tiles[ch]; return t ? t[0] : null; };
  function refresh(X, snap) {
    const v = view(X); if (!v.MID) return;
    CUR = WX.at(v.MID, v.S, X); CURMAP = v.MID;
    if (v.S && v.S.weather !== CUR.kind) v.S.weather = CUR.kind; // life.js schedules read S.weather
    const tgt = { rain: CUR.rain, snow: CUR.snow, fog: CUR.fog, cloud: CUR.cloud, storm: CUR.storm, wind: CUR.wind };
    if (snap || !EASE) EASE = Object.assign({}, tgt); else EASE.tgt = tgt;
    EASE.tgt = tgt;
    dressing(v); sound(v);
  }
  WX._refresh = refresh;
  WX.current = () => CUR;
  function ease() { if (!EASE || !EASE.tgt) return; for (const k in EASE.tgt) EASE[k] += (EASE.tgt[k] - EASE[k]) * (k === "wind" ? 0.02 : 0.012); }

  const tileSnow = () => !!(root.GFX && root.GFX.setSnowCover);
  // season and holiday dressing for the art (X1 owns the look; we only say what the real date is)
  function dressing(v) {
    if (!SKY) return;
    const l = L(), geo = geoOf(v.MID), c = l && l.clock ? l.clock(v.MID) : null, d = c ? c : (() => { const x = new Date(nowMs()); return { y: x.getFullYear(), mo: x.getMonth(), d: x.getDate() }; })();
    // lying snow follows the real weather of the place (none on maps with no weather, like the overworld)
    const look = SKY.seasonLook(d.y, d.mo, d.d, geo.lat), cover = CUR && WX.place(v.MID).wx !== "none" ? CUR.cover : 0;
    const snowing = !!(CUR && SNOWY.includes(CUR.kind) && WX.place(v.MID).wx !== "none");
    const sSig = look.season + ":" + Math.round(look.phase * 10) + ":" + look.hemi + ":" + Math.round(cover * 8) + ":" + snowing;
    if (sSig !== seasonSig) {
      seasonSig = sSig;
      try {
        if (root.GFX && root.GFX.setSeason) root.GFX.setSeason(look.season, { phase: look.phase, hemi: look.hemi, polar: look.polar, tropical: look.tropical, snow: cover, frost: CUR ? CUR.frost : 0 });
        if (tileSnow()) root.GFX.setSnowCover(cover);
        if (root.AUDIO && root.AUDIO.setSeason) root.AUDIO.setSeason(cover > 0.3 || snowing ? "snow" : null);
      } catch (e) {}
    }
    const hc = l && l.homeClock ? l.homeClock() : d, hol = SKY.holidayLook(hc.y, hc.mo, hc.d), all = SKY.holidays(hc.y, hc.mo, hc.d);
    const hSig = String(hol) + ":" + all.join(",");
    if (hSig !== holidaySig) { holidaySig = hSig; try { if (root.GFX && root.GFX.setHoliday) root.GFX.setHoliday(hol, { all, night: all.includes("halloween_night") }); } catch (e) {} }
  }
  // weather beds through engine/amb.js. AMB.set(bed, level, fade) touches only the bed named. The plain "wind" bed
  // belongs to soundscape.js (each place's own air: the ice, the desert); weather adds rain, storm, and the strong
  // winds (gale, blizzard) on top, and only ever lowers a bed it raised itself. Indoors: muffled rain, a quieter gale.
  const WX_BEDS = ["rain", "rain_in", "storm", "gale", "blizzard"], MINE = {};
  function sound(v) {
    const A = root.AMB; if (!A || !A.set || !CUR) return;
    const p = WX.place(v.MID), inside = !p.out, mute = p.quiet || p.wx === "none";
    const want = {}; for (const b of WX_BEDS) want[b] = 0;
    if (!mute) {
      const r = clamp(CUR.rain + (CUR.kind === "sleet" ? 0.15 : 0), 0, 1);
      if (r > 0.02) want[inside ? "rain_in" : CUR.storm ? "storm" : "rain"] = Math.round(clamp(0.25 + r * 0.75, 0, 1) * 100) / 100;
      const w = CUR.wind, bl = CUR.kind === "blizzard" || CUR.kind === "whiteout";
      const wl = Math.round(clamp((w - 28) / 40, 0, 1) * (inside ? 0.4 : 1) * 100) / 100;
      if (bl && !inside) want.blizzard = Math.max(0.5, wl); else if (wl > 0.02) want.gale = wl;
    }
    const have = A.levels ? A.levels() : {};
    const todo = WX_BEDS.filter((b) => (want[b] > 0 || MINE[b]) && Math.abs((have[b] || 0) - want[b]) >= 0.03);
    const sig = JSON.stringify(want); if (sig === soundSig && !todo.length) return; soundSig = sig;
    try { for (const b of todo) { A.set(b, want[b], 3); MINE[b] = want[b] > 0; } } catch (e) {}
  }
  WX.sound = sound;

  G.on("mapLoad", (X) => { refresh(X, true); const v = view(X); fetchFor(geoOf(v.MID)); });
  G.on("timeChange", (X) => refresh(X, false));
  G.on("tick", (X) => {
    if (!X || !X.M) return;
    ease();
    if (++lastPoll % 120 === 0) { refresh(X, false); if (lastPoll % 3600 === 0) fetchFor(geoOf(view(X).MID)); }
    // consent fallback: if the title never asked (old engine wiring), ask once in the field when nothing else is happening
    if (lastPoll === 240 && WX.needsConsent() && !X.busy && X.layers && X.layers.length === 1 && X.runCmds && !X.AUTO)
      X.runCmds([["choice", WX.consentPrompt, [[WX.consentOptions[0], [["wx_consent", "no"]]], [WX.consentOptions[1], [["wx_consent", "yes"]]]]]]);
  });
  // the sky's continuous grade replaces the slot look (engine: filter("grade", null, tod, out) -> {mul, lamps, vignette, tod})
  WX.gradeFor = function (X) {
    const v = view(X); if (!v.M || !SKY) return null;
    const p = WX.place(v.MID); if (!p.out || p.sky === "fixed" || v.M.dark || (v.S && v.S.tint)) return null;
    if (!CUR || CURMAP !== v.MID) refresh(X, true);
    const geo = geoOf(v.MID), s = SKY.compute(geo.lat, geo.lon, nowMs()), e = EASE || CUR;
    const tint = REGION_TINT.find(([re]) => re.test(v.MID || ""));
    return SKY.grade(s, { cloud: e.cloud, rain: e.rain, snow: e.snow, fog: e.fog, storm: e.storm, cover: CUR.cover }, { tint: tint && v.MID !== "dp_south_shelf" ? tint[1] : null });
  };
  const REGION_TINT = [[/^(dp_)?south_/, [0xe4, 0xec, 0xfc]], [/^lev_|desert/, [0xff, 0xf0, 0xd8]], [/^rome_/, [0xff, 0xf2, 0xde]], [/^dc_/, [0xee, 0xf0, 0xf8]]];
  G.on("grade", (X) => WX.gradeFor(X) || undefined);
  // fixed-sky places (the last South maps) keep the authored daylight whatever the real sun is doing
  G.on("tod", (X, v) => { const id = X && (X.MID || X.mapId); if (id && WX.place(id).sky === "fixed") return "day"; return v; });

  // ---- cached canvases
  const CACHE = new Map();
  function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  const bay = (x, y) => { const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; return (B[(y & 3) * 4 + (x & 3)] + 0.5) / 16; };
  const SNOWY_TILE = { grass: 1, field: 1, flowers: 1, dirt: 0.95, road: 0.6, sidewalk: 0.75, roof: 1.05, forest: 0.45, tree: 0.25, fence: 0.5, sand: 0.9, bench: 0.6, car: 0.8, lamp: 0 };
  const PAVED = { road: 1, sidewalk: 1 };
  const PUDDLE_TILE = { road: 0.24, sidewalk: 0.13, dirt: 0.3, field: 0.05 };
  // the ground layer: snow lying, puddles, wet sheen, frost. One canvas per map and state bucket, built once.
  // tileSnow: X1's GFX.setSnowCover bakes lying snow into the tiles (ground, roofs, trees, fences), so this layer adds
  // only fresh snow on the paved surfaces it leaves clear (with tyre ruts). Without it, this layer draws all the snow.
  function groundLayer(v, cover, wet, frost, fresh, tileSnow) {
    const lying = cover; if (tileSnow) cover = Math.min(cover, fresh || 0);
    const cb = Math.round(cover * 8), wb = Math.round(wet * 4), fb = frost > 0 && lying < 0.15 ? 1 : 0;
    if (!cb && !wb && !fb) return null;
    const key = "ground:" + v.MID + ":" + cb + ":" + wb + ":" + fb + ":" + (tileSnow ? 1 : 0) + (lying < 0.35 ? "" : "L"); if (CACHE.has(key)) return CACHE.get(key);
    for (const k of CACHE.keys()) if (k.startsWith("ground:")) CACHE.delete(k); // one per map at a time
    const rows = v.M.tiles, mw = rows[0].length, mh = rows.length, TS = v.TS, w = mw * TS, h = mh * TS;
    const c = mk(w, h), x = c.getContext("2d"), img = x.createImageData(w, h), D = img.data;
    const cv = cb / 8, put = (px, py, r, g, b, a) => { const o = (py * w + px) * 4; D[o] = r; D[o + 1] = g; D[o + 2] = b; D[o + 3] = a; };
    const noise = (px, py) => 0.55 * vnoise(17, px + py * 0.37, 9) + 0.45 * vnoise(29, py - px * 0.23, 13);
    for (let ty = 0; ty < mh; ty++) for (let tx = 0; tx < mw; tx++) {
      const n = tileName(rows[ty][tx]); if (!n) continue;
      const k = tileSnow && !PAVED[n] ? 0 : SNOWY_TILE[n] || 0, pk = PUDDLE_TILE[n] || 0;
      const nb = (dx, dy) => tileName((rows[ty + dy] || "")[tx + dx]);
      // tyre ruts run along the road: two wheels per lane, none on crossings
      const rd = (dx, dy) => nb(dx, dy) === "road", horiz = n === "road" && rd(-1, 0) && rd(1, 0) && !(rd(0, -1) && rd(0, 1)), vert = n === "road" && rd(0, -1) && rd(0, 1) && !(rd(-1, 0) && rd(1, 0));
      const eave = n === "roof" && nb(0, 1) !== "roof"; // the roof's lower edge keeps its line
      for (let py = 0; py < TS; py++) for (let px = 0; px < TS; px++) {
        const X0 = tx * TS + px, Y0 = ty * TS + py;
        if (cb && k) {
          let th = cv * k * 1.18 - (0.42 * noise(X0, Y0) + 0.58 * bay(X0, Y0)) + 0.22;
          if (horiz || vert) { // slushy ruts that wander a pixel, not rails
            const along = horiz ? X0 : Y0, lane = (horiz ? py : px) + Math.round((vnoise(41, along, 11) - 0.5) * 2);
            if ((lane >= 3 && lane <= 5) || (lane >= 10 && lane <= 12)) th -= lane === 4 || lane === 11 ? 0.62 : 0.4;
          }
          if (n === "tree" && py > 9) th = -1; // trunks stay dark
          if (eave && py >= 12) th = py === 12 ? th - 0.35 : -1;
          if (th > 0) {
            const edge = th < 0.12, roof = n === "roof", shade = roof ? py % 4 === 3 || hash01(X0 * 7 + 1, Y0 * 13 + 3) < 0.1 : hash01(X0 * 7 + 1, Y0 * 13 + 3) < 0.18;
            const r = edge ? 206 : roof ? (shade ? 204 : 218) : shade ? 222 : 240, gg = edge ? 216 : roof ? (shade ? 212 : 226) : shade ? 230 : 244, b = edge ? 232 : roof ? (shade ? 232 : 242) : shade ? 242 : 250;
            put(X0, Y0, r, gg, b, edge ? 200 : 236); continue;
          }
        }
        if (fb && (n === "grass" || n === "field" || n === "flowers" || n === "roof")) { // hoarfrost: a faint pale rime, random glints (no grid)
          const h = hash01(X0 * 3 + 11, Y0 * 5 + 7); if (h < 0.09) put(X0, Y0, 236, 242, 252, 165); else put(X0, Y0, 214, 226, 242, h < 0.5 ? 46 : 30); continue;
        }
        if (wb && (n === "road" || n === "sidewalk")) put(X0, Y0, 16, 24, 52, 30 + wb * 6); // wet surfaces darken
      }
      // puddles: fixed spots per tile (hash), sized by how wet it is
      if (wb && pk && lying < 0.35 && hash01(tx * 31 + 7, ty * 17 + 11) < pk) {
        const cx = 3 + Math.floor(hash01(tx, ty * 3 + 1) * 9), cy = 4 + Math.floor(hash01(tx * 5, ty + 2) * 8), rw = 2 + wb, rh = 1 + (wb > 2 ? 1 : 0);
        for (let dy = -rh; dy <= rh; dy++) for (let dx = -rw; dx <= rw; dx++) {
          const q = (dx * dx) / (rw * rw + 0.5) + (dy * dy) / (rh * rh + 0.5); if (q > 1) continue;
          const px = cx + dx, py = cy + dy; if (px < 0 || py < 0 || px >= TS || py >= TS) continue;
          // a puddle: dark, glassy and a little see-through, with the sky caught as a short glint on its far edge
          const glint = dy === -rh && dx >= -1 && dx <= 1 - (rw > 3 ? 0 : 1), edge = q > 0.6;
          if (glint) put(tx * TS + px, ty * TS + py, 176, 192, 226, 220);
          else put(tx * TS + px, ty * TS + py, edge ? 58 : 66, edge ? 68 : 80, edge ? 104 : 122, edge ? 120 : 165);
        }
        (c.puddles = c.puddles || []).push([tx * TS + cx, ty * TS + cy, rw]);
      }
    }
    x.putImageData(img, 0, 0); c.puddles = c.puddles || [];
    CACHE.set(key, c); return c;
  }
  function streak(len, slant, color) {
    const key = "streak:" + len + ":" + slant + ":" + color; if (CACHE.has(key)) return CACHE.get(key);
    const w = Math.abs(slant) + 1, c = mk(w, len), x = c.getContext("2d");
    for (let i = 0; i < len; i++) { const px = slant >= 0 ? Math.round((i / Math.max(1, len - 1)) * slant) : w - 1 + Math.round((i / Math.max(1, len - 1)) * slant); x.fillStyle = i === len - 1 ? "rgba(225,235,255,0.85)" : color; x.fillRect(px, i, 1, 1); }
    CACHE.set(key, c); return c;
  }
  function fogCanvas(W, H, dens) {
    const db = Math.round(dens * 6), key = "fog:" + W + ":" + db; if (CACHE.has(key)) return CACHE.get(key);
    const w = W * 2, c = mk(w, H), x = c.getContext("2d"), img = x.createImageData(w, H), D = img.data, d = db / 6;
    // drifting banks: big soft shapes (two noise octaves across x, slow bands down the screen), posterised into sixteen
    // levels so they read as pixel art; the ordered dither only appears where one level meets the next. The width
    // is two screens wide and repeats every screen width, so it can scroll forever without a seam.
    const P = W, per = (fn, u) => fn(u) * (1 - u / P) + fn(u - P) * (u / P); // crossfade makes any noise P-periodic
    for (let y = 0; y < H; y++) for (let px = 0; px < w; px++) {
      const u = px % P;
      const bank = 0.6 * per((q) => vnoise(5, q, 72), u) + 0.4 * per((q) => vnoise(9, q * 0.6 + y * 1.4, 30), u);
      const band = 0.55 + 0.45 * Math.sin(y / 23 + 2.4 * per((q) => vnoise(3, q, 110), u));
      const v = clamp(d * (0.3 + 0.95 * bank * band), 0, 1);
      const lvl = Math.min(16, Math.floor(v * 16 + bay(px, y) * 0.999)) / 16;
      const o = (y * w + px) * 4; D[o] = 214; D[o + 1] = 220; D[o + 2] = 230; D[o + 3] = Math.round(255 * lvl * 0.78);
    }
    x.putImageData(img, 0, 0); CACHE.set(key, c); return c;
  }
  function cloudShadows() {
    const key = "clouds"; if (CACHE.has(key)) return CACHE.get(key);
    const S = 384, c = mk(S, S), x = c.getContext("2d"), img = x.createImageData(S, S), D = img.data;
    for (let y = 0; y < S; y++) for (let px = 0; px < S; px++) {
      // tileable: sample noise on a torus
      const a1 = (px / S) * Math.PI * 2, b1 = (y / S) * Math.PI * 2;
      const n = 0.5 + 0.25 * Math.sin(a1 * 2 + Math.cos(b1) * 1.7) + 0.25 * Math.sin(b1 * 3 + Math.sin(a1 * 2) * 1.3) + 0.15 * Math.sin((a1 + b1) * 5);
      const o = (y * S + px) * 4; if (n > 0.7) { D[o] = 20; D[o + 1] = 26; D[o + 2] = 54; D[o + 3] = n > 0.76 ? 46 : 24; } // a soft rim, no ordered dither
    }
    x.putImageData(img, 0, 0); CACHE.set(key, c); return c;
  }
  function pane(kind, sky, fr) {
    const key = "pane:" + kind + ":" + sky + ":" + fr; if (CACHE.has(key)) return CACHE.get(key);
    const c = mk(16, 16), x = c.getContext("2d");
    if (root.GFX && root.GFX.winFrame) root.GFX.winFrame(x, "#3a2420", sky, "#5a3a30"); else { x.fillStyle = sky; x.fillRect(4, 4, 8, 7); }
    x.fillStyle = "rgba(200,215,240,0.8)";
    if (RAINY.includes(kind)) for (let i = 0; i < 4; i++) { const px = 4 + ((i * 3 + fr * 2) % 8), py = 4 + ((i * 5 + fr * 3) % 6); x.fillRect(px, py, 1, 2); }
    else if (SNOWY.includes(kind)) { x.fillStyle = "#ffffff"; for (let i = 0; i < 4; i++) x.fillRect(4 + ((i * 3 + fr) % 8), 4 + ((i * 4 + fr * 2) % 7), 1, 1); }
    else if (kind === "fog") { x.fillStyle = "rgba(220,226,236,0.6)"; x.fillRect(4, 4, 8, 7); }
    CACHE.set(key, c); return c;
  }

  // ---- draw:ground — after the tiles, before people: snow lying, puddles and their shimmer, frost; indoor windows
  G.on("draw:ground", (X, ox, oy) => {
    const v = view(X); if (!v.M || !CUR) return;
    const p = WX.place(v.MID);
    if (!p.out) { if (p.windows) windows(v, ox, oy); return; }
    if (p.wx === "none") return;
    const gl = groundLayer(v, CUR.cover, CUR.wet, CUR.frost, CUR.fresh, tileSnow()); if (!gl) return;
    const sx = Math.max(0, ox), sy = Math.max(0, oy), w = Math.min(gl.width - sx, v.W - (sx - ox)), h = Math.min(gl.height - sy, v.H - (sy - oy));
    if (w > 0 && h > 0) v.g.drawImage(gl, sx, sy, w, h, sx - ox, sy - oy, w, h);
    // shimmer on puddles (a highlight that slides) and rings while it rains
    const raining = CUR.rain > 0.05, f = v.frame;
    for (const [px, py, rw] of gl.puddles) {
      const x = px - ox, y = py - oy; if (x < -8 || y < -8 || x > v.W + 8 || y > v.H + 8) continue;
      const ph = (f + px * 13 + py * 7) % 150, hx = Math.round(x - rw + ((ph / 150) * rw * 2));
      v.g.fillStyle = "rgba(190,210,245,0.7)"; v.g.fillRect(hx, y - 1, 2, 1);
      if (raining && (f + px * 5 + py) % 40 < 12 && hash01(px + Math.floor(f / 40), py) < CUR.rain + 0.2) { const r = ((f + px * 5 + py) % 40) < 6 ? 1 : 2; v.g.fillStyle = "rgba(200,220,255,0.55)"; v.g.fillRect(x - r, y, r * 2 + 1, 1); v.g.fillRect(x, y - 1, 1, 1); }
    }
  });
  function windows(v, ox, oy) {
    const rows = v.M.tiles, TS = v.TS, x0 = Math.floor(ox / TS), y0 = Math.floor(oy / TS);
    const gr = SKY ? SKY.grade(SKY.compute(CUR.lat, CUR.lon, nowMs()), CUR, {}) : null;
    const base = CUR.kind === "fog" ? [196, 204, 214] : CUR.cloud > 0.7 ? [150, 164, 184] : [138, 200, 240];
    const col = gr ? SKY.hex(base.map((c, i) => (c * gr.rgb[i]) / 255)) : "#8ac8f0", fr = Math.floor(v.frame / 12) % 2;
    for (let ty = y0; ty <= y0 + Math.ceil(v.H / TS); ty++) for (let tx = x0; tx <= x0 + Math.ceil(v.W / TS); tx++) {
      if ((rows[ty] || "")[tx] !== "W") continue;
      v.g.drawImage(pane(CUR.kind, col, fr), tx * TS - ox, ty * TS - oy);
      if (gr && gr.stars > 0.3 && hash01(tx, ty) < 0.7) { v.g.fillStyle = "#e8eeff"; v.g.fillRect(tx * TS - ox + 5 + ((tx * 3) % 5), ty * TS - oy + 5 + ((ty * 2) % 4), 1, 1); }
    }
  }

  // ---- draw:weather — after people, before the grade: cloud shadows, precipitation, fog, blowing leaves
  G.on("draw:weather", (X, ox, oy) => {
    const v = view(X); if (!v.M || !CUR) return;
    const p = WX.place(v.MID); if (!p.out || p.wx === "none") return;
    const e = EASE || CUR, g = v.g, f = v.frame, W = v.W, H = v.H;
    const day = SKY ? SKY.compute(CUR.lat, CUR.lon, nowMs()).sunAlt > 4 : true;
    const windX = Math.sin(((e.wind > 0 ? CUR.dir + 180 : 0) * Math.PI) / 180) * e.wind; // km/h toward +x (east)
    // cloud shadows on a partly cloudy day, drifting with the wind in world space
    if (day && e.cloud > 0.2 && e.cloud < 0.85 && e.rain < 0.05 && e.snow < 0.05 && e.fog < 0.2) {
      const cs = cloudShadows(), S = cs.width, drift = (f * (0.05 + Math.abs(windX) * 0.006)) * Math.sign(windX || 1);
      const bx = ((((-ox * 1 + drift) % S) + S) % S) - S, by = ((((-oy - f * 0.02) % S) + S) % S) - S;
      g.globalAlpha = clamp((e.cloud - 0.2) * 2.4, 0, 1) * clamp((0.85 - e.cloud) * 6, 0, 1);
      for (let yy = by; yy < H; yy += S) for (let xx = bx; xx < W; xx += S) g.drawImage(cs, Math.round(xx), Math.round(yy));
      g.globalAlpha = 1;
    }
    const inMap = (x, y) => v.tileAt(Math.floor((x + ox) / v.TS), Math.floor((y + oy) / v.TS)) != null;
    // rain: slanted streaks in two depths, splashes on the ground
    if (e.rain > 0.02) {
      const n = Math.round(30 + e.rain * 300 + e.storm * 60), slant = clamp(Math.round(windX / 12), -4, 4), Wd = W + 40, Hd = H + 40;
      for (let i = 0; i < n; i++) {
        const z = 0.6 + hash01(i, 77) * 0.8, len = Math.max(3, Math.round((3 + e.rain * 5) * z)), sp = (5 + e.rain * 3) * z;
        let x = hash01(i, 71) * Wd + f * (slant * sp / Math.max(1, len)) - ox * z, y = hash01(i, 72) * Hd + f * sp - oy * z;
        x = ((x % Wd) + Wd) % Wd - 20; y = ((y % Hd) + Hd) % Hd - 20;
        if (!inMap(x, y)) continue;
        g.drawImage(streak(len, Math.round(slant * z), z > 1.1 ? "rgba(196,212,246,0.78)" : "rgba(160,180,222,0.5)"), Math.round(x), Math.round(y));
      }
      const sn = Math.round(e.rain * 26);
      for (let i = 0; i < sn; i++) {
        const cyc = Math.floor((f + i * 7) / 9), ph = (f + i * 7) % 9, x = Math.round(hash01(i * 13 + cyc, 5) * W), y = Math.round(hash01(i * 17 + cyc, 6) * H);
        if (!inMap(x, y)) continue;
        g.fillStyle = "rgba(205,220,255,0.7)"; if (ph < 3) g.fillRect(x, y, 1, 1); else if (ph < 7) { g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x, y - 1, 1, 1); }
      }
    }
    // snow and sleet: flakes in two depths with parallax and flutter; a blizzard adds streaks and a white haze
    if (e.snow > 0.02) {
      const bl = CUR.kind === "blizzard" || CUR.kind === "whiteout", n = Math.round(40 + e.snow * 200 + (bl ? 200 : 0));
      const wind = clamp(windX / 26, -3.2, 3.2), fall = bl ? 0.8 : 0.3 + e.snow * 0.15, Wd = W + 32, Hd = H + 32;
      for (let i = 0; i < n; i++) {
        const z = 0.55 + hash01(i, 3) * 0.9, sway = Math.sin(f * 0.03 + i * 1.7) * (bl ? 2 : 4);
        let x = hash01(i, 1) * Wd + f * wind * z - ox * z + sway, y = hash01(i, 2) * Hd + f * fall * z - oy * z;
        x = ((x % Wd) + Wd) % Wd - 16; y = ((y % Hd) + Hd) % Hd - 16;
        if (!inMap(x, y)) continue;
        const big = z > 1.18; g.fillStyle = big ? "#ffffff" : "#d8e4f4"; g.fillRect(Math.round(x), Math.round(y), big ? 2 : 1, big ? 2 : 1);
        if (bl && big) { g.fillStyle = "rgba(255,255,255,0.45)"; g.fillRect(Math.round(x) - 3 * Math.sign(wind || 1), Math.round(y), 3, 1); }
      }
      if (bl) { g.fillStyle = `rgba(226,236,252,${(0.12 + (CUR.kind === "whiteout" ? 0.18 : 0.06)).toFixed(2)})`; g.fillRect(0, 0, W, H); }
    }
    // wind: leaves (autumn), grit (dry heat), or nothing; a hint that the air is moving
    if (e.wind > 22 && e.rain < 0.3 && e.snow < 0.2) {
      const look = SKY && L() && L().clock ? (() => { const c = L().clock(v.MID); return SKY.seasonLook(c.y, c.mo, c.d, CUR.lat).season; })() : "autumn";
      const cols = look === "autumn" ? ["#c86a2a", "#e0a040", "#8a4a20"] : look === "summer" && CUR.temp > 26 ? ["#d8c8a0", "#c0a878"] : look === "spring" ? ["#f0d0e0", "#e8f0c0"] : ["#c8d0dc"];
      const n = Math.round(clamp((e.wind - 20) * 0.7, 0, 36)), dir = Math.sign(windX || 1), sp = 1 + e.wind / 30, Wd = W + 40;
      for (let i = 0; i < n; i++) {
        let x = hash01(i, 91) * Wd + f * sp * dir * (0.7 + hash01(i, 92) * 0.6) - ox, y = hash01(i, 93) * H + Math.sin(f * 0.07 + i) * 6 - oy * 0.2;
        x = ((x % Wd) + Wd) % Wd - 20; y = ((y % H) + H) % H;
        if (!inMap(x, y)) continue;
        g.fillStyle = cols[i % cols.length]; g.fillRect(Math.round(x), Math.round(y), (f >> 3) % 2 ? 2 : 1, 1);
      }
    }
    // fog banks (one dithered pass that drifts with the wind)
    if (e.fog > 0.08) { const fc = fogCanvas(W, H, clamp(e.fog, 0, 1)), off = ((((-ox * 0.6 + f * (0.08 + windX * 0.01)) % W) + W) % W) - W; g.drawImage(fc, Math.round(off), 0); }
  });

  // ---- draw:light — after the grade and the lamps: stars and the moon on water, stars past the map edge, lightning
  let flashT = 0, nextFlash = 0;
  G.on("draw:light", (X, ox, oy) => {
    const v = view(X); if (!v.M || !CUR || !SKY) return;
    const p = WX.place(v.MID); if (!p.out || p.sky === "fixed" || v.M.dark || p.wx === "none") return;
    const g = v.g, f = v.frame, W = v.W, H = v.H, TS = v.TS;
    const s = SKY.compute(CUR.lat, CUR.lon, nowMs()), e = EASE || CUR;
    const gr = SKY.grade(s, { cloud: e.cloud, fog: e.fog, rain: e.rain, snow: e.snow }, {});
    const nightSky = !p.noSky; // the South's last maps opt out (bible: no new South content shows the moon or stars)
    if (nightSky && (gr.stars > 0.05 || gr.moonlight > 0.05)) {
      const x0 = Math.floor(ox / TS), y0 = Math.floor(oy / TS), sf = SKY.starField(64, 64, 0), tw = SKY.starField(64, 64, 1);
      const mx = Math.round(W / 2 + Math.sin((s.moonAz * Math.PI) / 180) * W * 0.32); // where the moon's path lies on the water
      let moonDrawn = false;
      g.globalCompositeOperation = "lighter";
      for (let ty = y0; ty <= y0 + Math.ceil(H / TS) + 1; ty++) for (let tx = x0; tx <= x0 + Math.ceil(W / TS) + 1; tx++) {
        const ch = v.tileAt(tx, ty), sx = tx * TS - ox, sy = ty * TS - oy;
        const water = ch != null && tileName(ch) === "water", voidT = ch == null;
        if (!water && !voidT) continue;
        if (gr.stars > 0.05) {
          g.globalAlpha = clamp(gr.stars * (water ? 0.5 : 1), 0, 1);
          const ux = (((tx * TS) % 64) + 64) % 64, uy = (((ty * TS + (water ? Math.round(Math.sin(f / 40 + tx) * 1) : 0)) % 64) + 64) % 64;
          g.drawImage(sf, ux, uy, Math.min(TS, 64 - ux), Math.min(TS, 64 - uy), sx, sy, Math.min(TS, 64 - ux), Math.min(TS, 64 - uy));
          if ((f >> 4) % 3 === 0) g.drawImage(tw, ux, uy, Math.min(TS, 64 - ux), Math.min(TS, 64 - uy), sx, sy, Math.min(TS, 64 - ux), Math.min(TS, 64 - uy));
        }
        // moonlight on water: the reflected disc (real phase) at the head of a glitter path
        if (water && gr.moonlight > 0.05 && s.moonAlt > 0 && sx + TS > mx - 6 && sx < mx + 6) {
          g.globalAlpha = clamp(gr.moonlight * 1.2, 0, 0.9);
          if (!moonDrawn && sy > 0) { const ms = SKY.moonSprite(4, s.moonPhase, CUR.lat < 0); g.drawImage(ms, mx - 5, sy + 2); moonDrawn = true; }
          else for (let r = 0; r < TS; r += 3) { const wv = Math.round(Math.sin(f / 18 + (sy + r) / 5) * 2), len = 2 + ((tx * 7 + r + (f >> 3)) % 4); g.fillStyle = "#e8ecff"; g.fillRect(mx - (len >> 1) + wv, sy + r, len, 1); }
        }
      }
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
    }
    // lightning: a flash every 6-16 s in a storm (and a thunder cue for Audio)
    if (CUR.storm > 0) {
      const t = f / 60;
      if (t >= nextFlash) { if (nextFlash) { flashT = 12; try { if (root.AMB && root.AMB.thunder) root.AMB.thunder(0.5 + hash01(Math.floor(t), 9) * 3); } catch (err) {} } nextFlash = t + 6 + hash01(Math.floor(t), 4) * 10; }
      if (flashT > 0) { const a = [0, 0.38, 0.1, 0, 0.3, 0.18, 0.08, 0.04, 0.02, 0, 0, 0][12 - flashT] || 0; if (a) { g.fillStyle = `rgba(235,240,255,${a})`; g.fillRect(0, 0, W, H); } flashT--; }
    } else flashT = 0;
  });

  // ---- boot: the stored answer, the home weather, and old caches
  applyHome();
  setTimeout(() => { try { fetchFor(geoOf(null)); } catch (e) {} }, 1500);
})(typeof window !== "undefined" ? window : globalThis);

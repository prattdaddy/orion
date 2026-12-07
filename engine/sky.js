// ORION Retro — engine/sky.js: the real sky (package E2). @orion-tools
// Pure astronomy (real UTC in, sun and moon out), the continuous light grade that replaces fixed time-of-day slots,
// and the cached pixel sprites the field draws for the moon and the stars. No network, no DOM work at load.
// Algorithms: Meeus, "Astronomical Algorithms" 2nd ed. (ch. 25 sun, ch. 47 moon with the main terms of tables
// 47.A/47.B, ch. 48 illuminated fraction). The design follows the UE5 version's OrionAstronomy (ideas, not code):
// truth is computed, story overrides sit on top with a reason and never mix into the computation.
// Longitude is positive east. Azimuth is a compass bearing (clockwise from north).
(function (root) {
  "use strict";
  const SKY = (root.SKY = root.SKY || {});
  const D2R = Math.PI / 180, R2D = 180 / Math.PI, SYNODIC = 29.530588853, DELTA_T = 69.2; // TT-UTC seconds, fine through the 2020s
  const sind = (x) => Math.sin(x * D2R), cosd = (x) => Math.cos(x * D2R);
  const n360 = (x) => ((x % 360) + 360) % 360;
  const wrap180 = (x) => { x = n360(x); return x > 180 ? x - 360 : x; };
  const clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
  SKY.n360 = n360; SKY.wrap180 = wrap180;

  // ------------------------------------------------------------------ time
  SKY.julianDay = (ms) => 2440587.5 + ms / 86400000;
  const centuriesTT = (ms) => (SKY.julianDay(ms) + DELTA_T / 86400 - 2451545) / 36525;

  // ------------------------------------------------------------------ sun (Meeus 25, low accuracy: ~0.01 deg)
  function sunGeo(T) {
    const L0 = n360(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    const M = n360(357.52911 + 35999.05029 * T - 0.0001537 * T * T);
    const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * sind(M) + (0.019993 - 0.000101 * T) * sind(2 * M) + 0.000289 * sind(3 * M);
    const nu = M + C, R = (1.000001018 * (1 - e * e)) / (1 + e * cosd(nu));
    const om = 125.04 - 1934.136 * T;
    const eps0 = 23 + 26 / 60 + (21.448 - 46.815 * T - 0.00059 * T * T + 0.001813 * T * T * T) / 3600;
    // nutation in longitude (main terms, degrees) for the moon and sidereal time
    const Om = n360(125.04452 - 1934.136261 * T), Ls = n360(280.4665 + 36000.7698 * T), Lm = n360(218.3165 + 481267.8813 * T);
    const dPsi = (-17.2 * sind(Om) - 1.32 * sind(2 * Ls) - 0.23 * sind(2 * Lm) + 0.21 * sind(2 * Om)) / 3600;
    const dEps = (9.2 * cosd(Om) + 0.57 * cosd(2 * Ls) + 0.1 * cosd(2 * Lm) - 0.09 * cosd(2 * Om)) / 3600;
    return { lambda: n360(L0 + C - 0.00569 - 0.00478 * sind(om)), R, eps: eps0 + dEps, dPsi };
  }
  function toEquatorial(lam, beta, eps) {
    const ra = n360(Math.atan2(sind(lam) * cosd(eps) - Math.tan(beta * D2R) * sind(eps), cosd(lam)) * R2D);
    const dec = Math.asin(clamp(sind(beta) * cosd(eps) + cosd(beta) * sind(eps) * sind(lam), -1, 1)) * R2D;
    return { ra, dec };
  }
  function gmst(jd) { const T = (jd - 2451545) / 36525; return n360(280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T - (T * T * T) / 38710000); }
  function horizontal(ra, dec, lst, lat) {
    const H = n360(lst - ra);
    const alt = Math.asin(clamp(sind(lat) * sind(dec) + cosd(lat) * cosd(dec) * cosd(H), -1, 1)) * R2D;
    const A = Math.atan2(sind(H), cosd(H) * sind(lat) - Math.tan(dec * D2R) * cosd(lat)) * R2D; // westward from south
    return { alt, az: n360(A + 180) };
  }

  // ------------------------------------------------------------------ moon (Meeus 47, main periodic terms)
  // [D, M, M', F, sigma-l (1e-6 deg), sigma-r (1e-3 km)]
  const LR = [[0,0,1,0,6288774,-20905355],[2,0,-1,0,1274027,-3699111],[2,0,0,0,658314,-2955968],[0,0,2,0,213618,-569925],
    [0,1,0,0,-185116,48888],[0,0,0,2,-114332,-3149],[2,0,-2,0,58793,246158],[2,-1,-1,0,57066,-152138],[2,0,1,0,53322,-170733],
    [2,-1,0,0,45758,-204586],[0,1,-1,0,-40923,-129620],[1,0,0,0,-34720,108743],[0,1,1,0,-30383,104755],[2,0,0,-2,15327,10321],
    [0,0,1,2,-12528,0],[0,0,1,-2,10980,79661],[4,0,-1,0,10675,-34782],[0,0,3,0,10034,-23210],[4,0,-2,0,8548,-21636],
    [2,1,-1,0,-7888,24208],[2,1,0,0,-6766,30824],[1,0,-1,0,-5163,-8379],[1,1,0,0,4987,-16675],[2,-1,1,0,4036,-12831],
    [2,0,2,0,3994,-10445],[4,0,0,0,3861,-11650],[2,0,-3,0,3665,14403],[0,1,-2,0,-2689,-7003],[2,0,-1,2,-2602,0],
    [2,-1,-2,0,2390,10056],[1,0,1,0,-2348,6322],[2,-2,0,0,2236,-9884],[0,1,2,0,-2120,5751],[0,2,0,0,-2069,0],
    [2,-2,-1,0,2048,-4950],[2,0,1,-2,-1773,4130],[2,0,0,2,-1595,0],[4,-1,-1,0,1215,-3958],[0,0,2,2,-1110,0],[3,0,-1,0,-892,3258],
    [2,1,1,0,-810,2616],[4,-1,-2,0,759,-1897],[0,2,-1,0,-713,-2117],[2,2,-1,0,-700,2354],[2,1,-2,0,691,0],[2,-1,0,-2,596,0],
    [4,0,1,0,549,-1423],[0,0,4,0,537,-1117],[4,-1,0,0,520,-1571],[1,0,-2,0,-487,-4421]];
  // [D, M, M', F, sigma-b (1e-6 deg)]
  const LB = [[0,0,0,1,5128122],[0,0,1,1,280602],[0,0,1,-1,277693],[2,0,0,-1,173237],[2,0,-1,1,55413],[2,0,-1,-1,46271],
    [2,0,0,1,32573],[0,0,2,1,17198],[2,0,1,-1,9266],[0,0,2,-1,8822],[2,-1,0,-1,8216],[2,0,-2,-1,4324],[2,0,1,1,4200],
    [2,1,0,-1,-3359],[2,-1,-1,1,2463],[2,-1,0,1,2211],[2,-1,-1,-1,2065],[0,1,-1,-1,-1870],[4,0,-1,-1,1828],[0,1,0,1,-1794],
    [0,0,0,3,-1749],[0,1,-1,1,-1565],[1,0,0,1,-1491],[0,1,1,1,-1475],[0,1,1,-1,-1410],[0,1,0,-1,-1344],[1,0,0,-1,-1335]];
  function moonGeo(T, dPsi) {
    const T2 = T * T, T3 = T2 * T, T4 = T3 * T;
    const Lp = n360(218.3164477 + 481267.88123421 * T - 0.0015786 * T2 + T3 / 538841 - T4 / 65194000);
    const D = n360(297.8501921 + 445267.1114034 * T - 0.0018819 * T2 + T3 / 545868 - T4 / 113065000);
    const M = n360(357.5291092 + 35999.0502909 * T - 0.0001536 * T2 + T3 / 24490000);
    const Mp = n360(134.9633964 + 477198.8675055 * T + 0.0087414 * T2 + T3 / 69699 - T4 / 14712000);
    const F = n360(93.272095 + 483202.0175233 * T - 0.0036539 * T2 - T3 / 3526000 + T4 / 863310000);
    const A1 = n360(119.75 + 131.849 * T), A2 = n360(53.09 + 479264.29 * T), A3 = n360(313.45 + 481266.484 * T);
    const E = 1 - 0.002516 * T - 0.0000074 * T2;
    let sl = 0, sr = 0, sb = 0;
    for (const k of LR) { const a = k[0] * D + k[1] * M + k[2] * Mp + k[3] * F, ef = k[1] === 0 ? 1 : Math.abs(k[1]) === 1 ? E : E * E; sl += k[4] * ef * sind(a); sr += k[5] * ef * cosd(a); }
    for (const k of LB) { const a = k[0] * D + k[1] * M + k[2] * Mp + k[3] * F, ef = k[1] === 0 ? 1 : Math.abs(k[1]) === 1 ? E : E * E; sb += k[4] * ef * sind(a); }
    sl += 3958 * sind(A1) + 1962 * sind(Lp - F) + 318 * sind(A2);
    sb += -2235 * sind(Lp) + 382 * sind(A3) + 175 * sind(A1 - F) + 175 * sind(A1 + F) + 127 * sind(Lp - Mp) - 115 * sind(Lp + Mp);
    return { lambda: n360(Lp + sl / 1e6 + dPsi), beta: sb / 1e6, dist: 385000.56 + sr / 1000 };
  }

  const PHASES = ["new", "waxing_crescent", "first_quarter", "waxing_gibbous", "full", "waning_gibbous", "last_quarter", "waning_crescent"];
  const PHASE_WORDS = { new: "new moon", waxing_crescent: "waxing crescent", first_quarter: "first quarter", waxing_gibbous: "waxing gibbous", full: "full moon", waning_gibbous: "waning gibbous", last_quarter: "last quarter", waning_crescent: "waning crescent" };
  SKY.PHASES = PHASES; SKY.PHASE_WORDS = PHASE_WORDS;
  SKY.phaseName = (angle) => PHASES[Math.floor((n360(angle) + 22.5) / 45) % 8];
  SKY.twilight = (alt) => (alt >= -0.8333 ? "day" : alt >= -6 ? "civil" : alt >= -12 ? "nautical" : alt >= -18 ? "astronomical" : "night");
  // astronomical season (equinox/solstice bounded) for a hemisphere
  SKY.seasonOf = (sunLambda, north) => ["spring", "summer", "autumn", "winter"][(Math.floor(n360(sunLambda) / 90) + (north ? 0 : 2)) % 4];

  // compute(lat, lonEast, ms) -> the whole sky for an observer at a real instant (ms = UTC epoch milliseconds)
  SKY.compute = function (lat, lon, ms) {
    lat = clamp(+lat || 0, -89.99, 89.99); lon = +lon || 0;
    const jd = SKY.julianDay(ms), T = centuriesTT(ms);
    const sun = sunGeo(T), sEq = toEquatorial(sun.lambda, 0, sun.eps);
    const moon = moonGeo(T, sun.dPsi), mEq = toEquatorial(moon.lambda, moon.beta, sun.eps);
    const lst = n360(gmst(jd) + sun.dPsi * cosd(sun.eps) + lon);
    const sH = horizontal(sEq.ra, sEq.dec, lst, lat);
    const mH = horizontal(mEq.ra, mEq.dec, lst, lat);
    // topocentric: parallax lowers the moon by up to ~1 degree near the horizon
    const par = Math.asin(6378.14 / moon.dist) * R2D;
    const moonAlt = mH.alt - par * cosd(mH.alt);
    // illuminated fraction from the geocentric elongation (Meeus 48.2/48.3)
    const cosPsi = clamp(cosd(moon.beta) * cosd(moon.lambda - sun.lambda), -1, 1), psi = Math.acos(cosPsi), Rkm = sun.R * 149597870.7;
    const i = Math.atan2(Rkm * Math.sin(psi), moon.dist - Rkm * Math.cos(psi));
    const phase = n360(moon.lambda - sun.lambda);
    return {
      ms, lat, lon,
      sunAlt: sH.alt, sunAz: sH.az, sunLambda: sun.lambda, sunDec: sEq.dec,
      moonAlt, moonAz: mH.az, moonDist: moon.dist, moonFrac: (1 + Math.cos(i)) / 2, moonPhase: phase,
      moonAge: (phase / 360) * SYNODIC, waxing: phase < 180, moonName: SKY.phaseName(phase),
      twilight: SKY.twilight(sH.alt), season: SKY.seasonOf(sun.lambda, lat >= 0),
      rising: sH.az < 180,
    };
  };
  SKY.sunAlt = function (lat, lon, ms) {
    const jd = SKY.julianDay(ms), T = centuriesTT(ms), sun = sunGeo(T), e = toEquatorial(sun.lambda, 0, sun.eps);
    return horizontal(e.ra, e.dec, n360(gmst(jd) + sun.dPsi * cosd(sun.eps) + lon), clamp(lat, -89.99, 89.99)).alt;
  };
  SKY.sunLambda = (ms) => sunGeo(centuriesTT(ms)).lambda;
  SKY.moonPhaseAngle = (ms) => { const T = centuriesTT(ms), s = sunGeo(T); return n360(moonGeo(T, s.dPsi).lambda - s.lambda); };

  // ---- event finders: step forward, then bisect (null when there is no crossing in the window: polar day/night)
  function crossing(f, start, windowMs, stepMs, rising) {
    let prev = start, pv = f(prev);
    for (let t = start + stepMs; t <= start + windowMs; t += stepMs) {
      const v = f(t), hit = rising ? pv <= 0 && v > 0 : pv > 0 && v <= 0;
      if (hit) { let lo = prev, hi = t; for (let k = 0; k < 30; k++) { const mid = (lo + hi) / 2, mv = f(mid); if (rising ? mv <= 0 : mv > 0) lo = mid; else hi = mid; } return hi; }
      prev = t; pv = v;
    }
    return null;
  }
  SKY.crossing = crossing;
  SKY.sunCrossing = (lat, lon, start, threshold, rising, windowMs) => crossing((t) => SKY.sunAlt(lat, lon, t) - threshold, start, windowMs || 48 * 3600000, 600000, rising);
  SKY.nextSunrise = (lat, lon, start, windowMs) => SKY.sunCrossing(lat, lon, start, -0.8333, true, windowMs);
  SKY.nextSunset = (lat, lon, start, windowMs) => SKY.sunCrossing(lat, lon, start, -0.8333, false, windowMs);
  SKY.nextMoonPhase = (start, target, windowMs) => crossing((t) => wrap180(SKY.moonPhaseAngle(t) - target), start, windowMs || 35 * 86400000, 3600000, true);

  // ---- authored departures (the UE5 rule): applied on top of the truth, always with a reason, never mixed in
  SKY.applyOverride = function (truth, o) {
    if (!o || !o.reason) return truth;
    const s = Object.assign({}, truth);
    if (o.sunAlt != null) s.sunAlt = o.sunAlt;
    if (o.moonAlt != null) s.moonAlt = o.moonAlt;
    if (o.moonPhase != null) { s.moonPhase = n360(o.moonPhase); s.moonFrac = (1 - cosd(s.moonPhase)) / 2; s.moonAge = (s.moonPhase / 360) * SYNODIC; s.waxing = s.moonPhase < 180; s.moonName = SKY.phaseName(s.moonPhase); }
    s.twilight = SKY.twilight(s.sunAlt); s.override = o.reason;
    return s;
  };

  // ------------------------------------------------------------------ the light grade
  // A continuous multiply colour from the real sun altitude (no fixed slots). It reproduces the existing looks at
  // their anchor points (dusk #f2b898 at sunset, dawn #e8d4e4 at sunrise, night #4c5690 at a half-lit moon) and
  // blends between them, then lets the moon, cloud, rain and snow cover move it. Returns everything the field needs.
  const EVE = [[12, [255, 255, 255]], [5, [255, 238, 212]], [0, [242, 184, 152]], [-3, [206, 150, 156]], [-6, [146, 120, 168]], [-9, [100, 100, 156]], [-13, [80, 88, 146]]];
  const MORN = [[12, [255, 255, 255]], [5, [255, 244, 228]], [0, [232, 212, 228]], [-3, [190, 168, 204]], [-6, [138, 124, 176]], [-9, [100, 100, 156]], [-13, [80, 88, 146]]];
  const NIGHT_DARK = [62, 70, 128], NIGHT_MOON = [96, 108, 166], NIGHT_BASE = [76, 86, 144];
  const lerp = (a, b, t) => a + (b - a) * t, lerp3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
  function ramp(keys, alt) {
    if (alt >= keys[0][0]) return keys[0][1].slice();
    for (let i = 1; i < keys.length; i++) if (alt >= keys[i][0]) { const [a0, c0] = keys[i - 1], [a1, c1] = keys[i]; return lerp3(c1, c0, (alt - a1) / (a0 - a1)); }
    return keys[keys.length - 1][1].slice();
  }
  const hex = (c) => "#" + c.map((v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("");
  SKY.hex = hex;
  // moonlight 0..1: how much the moon lights the ground (phase, height, cloud)
  SKY.moonlight = (s, cloud) => clamp(s.moonFrac, 0, 1) * clamp(s.moonAlt / 25, 0, 1) * (1 - 0.85 * clamp(cloud || 0, 0, 1));
  // grade(sky, wx, opts) -> { mul: "#rrggbb" | null, rgb, lamps 0..1, vignette 0..0.4, tod, stars 0..1, moonlight, dark 0..1 }
  //   wx: { cloud, rain, snow, fog, storm, cover } 0..1 each (all optional); opts.tint: the region's daylight tint
  SKY.grade = function (s, wx, opts) {
    wx = wx || {}; opts = opts || {};
    const alt = s.sunAlt, cloud = clamp(wx.cloud || 0, 0, 1), wet = clamp(Math.max(wx.rain || 0, wx.snow || 0), 0, 1), storm = clamp(wx.storm || 0, 0, 1);
    const ml = SKY.moonlight(s, cloud);
    let c = ramp(s.rising ? MORN : EVE, alt);
    // below civil dusk the night colour takes over, lit by the moon (half moon high = the old #4c5690)
    const nightT = clamp((-9 - alt) / 6, 0, 1);
    if (nightT > 0) { const night = ml >= 0.35 ? lerp3(NIGHT_BASE, NIGHT_MOON, (ml - 0.35) / 0.65) : lerp3(NIGHT_DARK, NIGHT_BASE, ml / 0.35); c = lerp3(c, night, nightT); }
    // daylight: the region's tint (the old per-region day looks)
    const dayT = clamp((alt - 2) / 10, 0, 1);
    if (opts.tint && dayT > 0) { const t = opts.tint; c = [c[0] * lerp(1, t[0] / 255, dayT), c[1] * lerp(1, t[1] / 255, dayT), c[2] * lerp(1, t[2] / 255, dayT)]; }
    // overcast hides the sunset colours and turns the light slate; rain and storm dim more; at night clouds kill the
    // moon (done above) and warm nothing
    const cl = Math.max(0, cloud - 0.15) / 0.85; // thin cloud does not dim the light
    const dim = clamp(cl * 0.16 + wet * 0.1 + storm * 0.14, 0, 0.4), grey = (c[0] + c[1] + c[2]) / 3, slate = [grey * 0.93, grey * 0.97, grey * 1.08];
    const flat = clamp(cl * 0.6 + storm * 0.3 + wet * 0.15, 0, 0.85) * (0.75 + 0.25 * dayT);
    c = c.map((v, k) => lerp(v, slate[k], flat) * (1 - dim * (0.5 + 0.5 * dayT)));
    if (dayT > 0 && cloud > 0.2) c[2] = Math.min(255, c[2] * (1 + 0.04 * cloud * dayT)); // overcast daylight is a touch blue
    // snow on the ground throws light back up: nights with cover read brighter
    if (wx.cover) c = c.map((v, i) => Math.min(255, v + wx.cover * (1 - dayT) * [14, 16, 20][i]));
    const lamps = clamp(Math.max((4 - alt) / 10, storm * 0.55 * dayT, (cloud > 0.85 && wet > 0.4 ? 0.3 : 0) * dayT), 0, 1);
    const vignette = clamp((-5 - alt) / 8, 0, 1) * 0.4 * (1 - 0.35 * ml);
    const tod = alt > 6 ? "day" : alt >= -6 ? (s.rising ? "dawn" : "dusk") : "night";
    const stars = clamp((-8 - alt) / 8, 0, 1) * (1 - clamp(cloud * 1.15, 0, 1)) * (1 - 0.6 * ml) * (1 - clamp((wx.fog || 0) * 1.5, 0, 1));
    const white = c[0] > 249.5 && c[1] > 249.5 && c[2] > 249.5; // within 2% of white: skip the full-screen pass
    return { mul: white ? null : hex(c), rgb: c, lamps, vignette, tod, stars, moonlight: ml * clamp((-4 - alt) / 6, 0, 1), dark: 1 - (c[0] + c[1] + c[2]) / 765 };
  };

  // ------------------------------------------------------------------ holidays and the visual season (real date)
  function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return [mo - 1, da]; }
  const thanksgiving = (y) => 1 + ((4 - new Date(Date.UTC(y, 10, 1)).getUTCDay() + 7) % 7) + 21;
  SKY.easter = easter; SKY.thanksgiving = thanksgiving;
  // holidays(y, mo0, d) -> ids active on that real date, most specific first. Dressing windows follow real life:
  // Halloween decorations go up mid-October, Christmas lights the day after Thanksgiving (to Twelfth Night).
  SKY.holidays = function (y, mo, d) {
    const out = [], tg = thanksgiving(y), [em, ed] = easter(y);
    const doy = (m, dd) => Date.UTC(y, m, dd) / 86400000, today = doy(mo, d);
    if (mo === 9 && d === 31) out.push("halloween_night");
    if (mo === 9 && d >= 15) out.push("halloween");
    if (mo === 10 && d >= tg - 3 && d <= tg + 3) out.push("thanksgiving");
    if (mo === 11 && d >= 24 && d <= 26) out.push("christmas_day");
    if ((mo === 10 && d > tg) || mo === 11 || (mo === 0 && d <= 6)) out.push("christmas");
    if ((mo === 11 && d === 31) || (mo === 0 && d === 1)) out.push("newyear");
    if (mo === 6 && d >= 3 && d <= 5) out.push("july4");
    if (mo === 1 && d === 14) out.push("valentine");
    if (mo === 2 && d === 17) out.push("stpatrick");
    if (Math.abs(today - doy(em, ed)) <= 1) out.push("easter");
    return out;
  };
  // the dressing the art should show (one id or null): the most visible decoration
  SKY.holidayLook = function (y, mo, d) {
    const h = SKY.holidays(y, mo, d);
    for (const id of ["halloween", "christmas", "thanksgiving", "july4", "easter", "stpatrick", "valentine"]) if (h.includes(id)) return id;
    return null;
  };
  // the visual season: meteorological, flipped south of the equator; phase 0..1 through it; null in the tropics' wet/dry
  SKY.seasonLook = function (y, mo, d, lat) {
    const day = (Date.UTC(y, mo, d) - Date.UTC(y, 0, 1)) / 86400000; // 0..365
    // meteorological seasons start Mar 1 / Jun 1 / Sep 1 / Dec 1 (day 59 / 151 / 243 / 334)
    let s, start, len;
    if (day >= 334) { s = 3; start = 334; len = 90; } else if (day >= 243) { s = 2; start = 243; len = 91; } else if (day >= 151) { s = 1; start = 151; len = 92; } else if (day >= 59) { s = 0; start = 59; len = 92; } else { s = 3; start = -31; len = 90; }
    if (lat < 0) s = (s + 2) % 4;
    const name = ["spring", "summer", "autumn", "winter"][s];
    return { season: name, phase: clamp((day - start) / len, 0, 1), hemi: lat < 0 ? "south" : "north", polar: Math.abs(lat) > 60, tropical: Math.abs(lat) < 23.5 };
  };

  // ------------------------------------------------------------------ sprites (browser only, cached)
  const cache = {};
  function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  // a pixel moon of radius r with the real lit shape: phase angle 0 new .. 180 full; waxing lit on the right (north)
  SKY.moonSprite = function (r, phase, south) {
    const pb = Math.round(n360(phase) / 7.5) % 48, key = "moon" + r + ":" + pb + (south ? "s" : "");
    if (cache[key]) return cache[key];
    const c = mk(r * 2 + 2, r * 2 + 2), x = c.getContext("2d"), img = x.createImageData(c.width, c.height);
    const ph = pb * 7.5, k = Math.cos(ph * D2R), waxing = ph < 180;
    for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++) {
      const dx = (px + 0.5 - (r + 1)) / r, dy = (py + 0.5 - (r + 1)) / r, rr = dx * dx + dy * dy;
      if (rr > 1) continue;
      const w = Math.sqrt(1 - dy * dy); let u = dx / (w || 1); if (south) u = -u; // terminator: x = k*w on the lit side
      const lit = waxing ? u > k : u < -k;
      // craters (maria) as fixed darker blotches, limb a shade darker
      const mare = (Math.sin(dx * 7.1 + 1.3) + Math.cos(dy * 6.3 - 0.4) + Math.sin((dx + dy) * 5.2)) > 1.4;
      const limb = rr > 0.72;
      const o = (py * c.width + px) * 4;
      if (lit) { const v = mare ? 196 : limb ? 222 : 240; img.data[o] = v; img.data[o + 1] = v - 6; img.data[o + 2] = v - 22; img.data[o + 3] = 255; }
      else { img.data[o] = 34; img.data[o + 1] = 38; img.data[o + 2] = 64; img.data[o + 3] = ph < 20 || ph > 340 ? 140 : 200; } // earthshine
    }
    x.putImageData(img, 0, 0);
    return (cache[key] = c);
  };
  // a tileable star field (game resolution); twinkle comes from drawing a second sparse layer on alternating frames
  SKY.starField = function (w, h, layer) {
    const key = "stars" + w + "x" + h + ":" + layer; if (cache[key]) return cache[key];
    const c = mk(w, h), x = c.getContext("2d"); let s = 1234567 + layer * 7919;
    const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
    const n = Math.round((w * h) / (layer ? 900 : 260));
    for (let i = 0; i < n; i++) {
      const px = Math.floor(rnd() * w), py = Math.floor(rnd() * h), b = rnd();
      x.fillStyle = b > 0.93 ? "#ffffff" : b > 0.7 ? "#dfe6ff" : b > 0.4 ? "#a8b4e0" : "#6e78a8";
      x.fillRect(px, py, 1, 1);
      if (b > 0.985 && !layer) { x.fillStyle = "rgba(220,230,255,0.45)"; x.fillRect(px - 1, py, 1, 1); x.fillRect(px + 1, py, 1, 1); x.fillRect(px, py - 1, 1, 1); x.fillRect(px, py + 1, 1, 1); }
    }
    return (cache[key] = c);
  };
})(typeof window !== "undefined" ? window : globalThis);

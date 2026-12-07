// ORION Retro, Acts III-IV growth package B: "Mean Lower Low" (content/x/79_slackwater.js). Prefix sw_ (maps, scripts,
// flags, people, barks, talks, conditions, tokens; quest qsw_slip). Design: Design/ACT34-GROWTH.md §3.0, §3.B, §3.4, §4
// and Design/audit/G34-WRITER-BRIEF.md (binding); STORY-BIBLE §1.2, §2.1, §3.3.
//
// THE IDEA. Sloane Dunmore, 29, lives aboard a 30-foot sailboat in slip B-9 of a marina on the Washington Channel, next to
// the fish market's barges. She works on tide predictions at NOAA in Silver Spring (Green Line from Waterfront, then the
// Red). Twice in the last month the boat has touched bottom in the night. The marina says the slip was dredged to eight feet at
// mean lower low water; she says it wasn't and won't take the deeper slip they offered (C-12), on principle. Orion makes
// a lead line and sounds the slip at the wall, beside her keel and at the mouth, while she reads the water level off the
// tide gauge on the same channel. The mouth is 8.0 at the datum (the marina is right) and the slip shoals to 6.5 where
// her keel sits, because she moors bow-in (she is right too). Her draft is 5.2 ft, so she touches when the water is 1.3
// ft under the datum: a spring low plus a northwest wind blowing the river out (a "blowout tide", a real term). Backed
// in, the keel sits about 7.1. She backs a sailboat in, which she hates. The transom faces the pier for the first time:
// MEAN LOWER LOW. Nobody dredged short.
//
// THE SLIP (feet below mean lower low water, MLLW): at the wall (bow, bow-in) 6.2; beside the keel bow-in 6.5; at the
// mouth 8.0. Keel bow-in about 14 ft off the wall; stern-in, rudder kept off the wall, about 22 ft off: 7.1. Draft 5.2.
// A sounding = the datum depth + the water level now, both to a tenth, so Orion's subtraction always comes out exact.
//
// THE TIDE MODEL (G.condWords/G.textTokens below; heights in feet above MLLW, the station datum)
//   Built from the engine's moon: L.moonAt (life.js) at Washington's longitude gives the moon's declination (altitude at
//   the pole), its hour angle H (altitude at the equator, sign from the minute after) and its age. The tide is
//     h = Z0 + M2(H) x spring/neap(age) + M4 overtide(H) + diurnal(H, declination) + the river's seasonal level(date)
//   i.e. a semidiurnal wave locked to the moon's upper and lower transits with a fixed lag (the high-water interval),
//   its range swelling a day or two after new and full moon, plus the overtide that makes the river fall longer than it
//   rises, the declination term that makes one low each day the lower one, and the seasonal river level.
//   FITTED once (least squares, 15 coefficients) to NOAA's hourly predictions for station 8594900 "Washington, DC" on the
//   Washington Channel at Fort McNair (38.8733 N, 77.0217 W; datums: MLLW 0, MSL 1.55, MN 2.79, GT 3.17, HWI 0.48 h
//   Greenwich), all of 2027, MLLW, GMT; checked against all of 2026 (not used in the fit).
//   RESULT (2026, held out): hourly height error rms 0.15 ft, 95% within 0.29 ft, worst 0.58 ft. Every one of the 1,410
//   NOAA highs and lows is matched: time error rms 19 min (bias 6 min early), 95% within 36 min, worst 54 min; height
//   error rms 0.12 ft (lows 0.12). In the model, high water comes on average 7.4 h after the moon crosses the meridian
//   (NOAA's Greenwich interval 0.48 h, moved to 77 W, is 7.6 h); springs peak 1.4 days after new and full moon; mean
//   range 2.6 ft (NOAA's MN 2.79), spring ranges about 3.0, neaps about 2.2. Not modelled: the moon's distance (N2,
//   perigee), which is most of what's left. Hence every on-screen time is "about" and to the quarter hour,
//   and no height is stated finer than a tenth.
//   WIND (not fitted, and said so in the text only as a direction of effect): the water now = the prediction + a setup
//   of -0.02 ft per km/h of E2's wind times cos(direction - 315), from 12 km/h up, capped at 1.2 ft. A northwest wind
//   lowers it (verified: NWS/WJLA on Potomac blowout tides); the text never claims a south wind raises it, only that a
//   wind "holds it up". Where E2 has no wind the setup is 0 and no line names a direction.
//   Tokens: {sw_tide_ft} predicted now ("1.4"), {sw_tide_w} the same in words, {sw_water_w} the water now in words,
//   {sw_stage} rising / falling / near high water / near low water, {sw_next_spring} the next spring low ("Thursday,
//   about 2:45 AM": the lowest predicted low in the next 15 days), {sw_spring_w} its height in words,
//   {sw_bow_n} {sw_keel_n} {sw_mouth_n} the three soundings now. Terms: sw_ondeck, sw_vigil, sw_touch, sw_market,
//   sw_sailing, sw_ice, sw_nw, sw_low, sw_high, sw_workday.
//
// SCHEDULES (Washington's clock = Arden's)
//   Sloane on deck (the cockpit of B-9): weekdays 06:00-07:20 and 17:30-23:00; once she's met Orion and the quest is open,
//     weekday mornings run to 09:00 (she goes in late). Weekends and US federal holidays (engine us_federal) 06:00-23:00,
//     except Saturdays 11:00-15:00, April to October, not in a storm: out sailing, the slip is empty (sw_sailing). Asleep
//     and below 23:00-06:00 (boat dark), except sw_vigil nights while the quest is unfinished: the model's low falls
//     01:00-05:00 within two days of new or full moon, and she sits up in the cockpit with the cabin light on.
//   The dockmaster: at the hut 08:00-17:00 daily; otherwise a phone number on the door (555-01xx, fictional).
//   The fish market: stalls trade by day (sw_market 08:00-19:59, the barges dressed 07:00-20:59); hours are never stated.
//   Winter: skim ice in the slips when E2 says -1 C or colder, December to February (sw_ice); de-icers keep water open
//     round the hulls.
//
// QUEST qsw_slip "Mean Lower Low" (25-30 min). Starts in Act III only (act==3 on Sloane's meet and on the note); finishable
//   in any later act that reaches Washington.
//   1 The hook: Sloane on deck (sw_meet), or the note on her dock box when she isn't (starts the quest; sw_meet follows).
//   2 Her case (in sw_meet): eight feet at MLLW, a 5'2" keel, twice in the last month on the mud, the slip fee. sw_met
//   3 The weight (the one fetch): a sinker from a market stall in market hours, a shackle from the marina's gear locker
//     (any hour), or Cal's wrench if Cal is in the party. The line (sw_mkline). sw_line
//   4 Three soundings at B-9: bow (22,6 from the wall), keel (21,8 from the finger), mouth (21,12). sw_s1 sw_s2 sw_s3
//   5 The turn (sw_turn): both right; spring low + northwest wind; the next spring low; it's which way she parks. sw_turned
//   6 Back her in (sw_back) under engine, or in a storm warp her round by hand (sw_warp). Done.
//   CODA (Act IV): dc_city step ring beside the shuttle stop 30,13: a text, the next spring low and "Planning to sleep
//   through it. —S." (sw_coda; R3 review: "Slept through." could fire within the hour of backing her in)
// 07:00 MONDAY PATH. Walk from the Mall -> Sloane on deck at 07:00 -> case -> the marina's gear locker (or Cal's wrench;
//   the stalls aren't trading yet) -> line -> three soundings -> the turn (she texts her office: in at ten) -> back in.
//   January: dark, dock lights, her headlamp, skim ice if it's cold enough. July: daylight. Columbus Day: she's home
//   anyway. Storms: warp her round.
// PEOPLE sw_sloane (Sloane Dunmore), sw_dock (the dockmaster, unnamed). Market stall voices are labels, not people.
// MAPS sw_pier (40x22: Maine Avenue, the fish market's barges, the marina, the channel), sw_boat (12x8: her cabin).
// PUSHES (add-only): dw_mall one act event on the south edge (33,23: a park sign, drawn); dc_city a step ring beside
//   30,13 for the coda. FLAGS set: sw_* only. Reads: party:*, act.
// TALKS sw_tk_boat (Cal, Elise; after she's backed in), sw_tk_name (Nadia; after). FIGHTS none.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "talks", "tileDrawers", "conds", "condWords", "condCheck", "textTokens", "hooks", "places"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers (the shared add-only set)
  // ===========================================================================
  const solid = (ch) => (G.tiles[ch] || [0, 1])[1];
  const taken = (m, x, y) => [].concat(m.npcs || [], m.events || [], m.warps || []).some((o) => o.x === x && o.y === y);
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      at(x, y) { return g[y][x]; },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (p, opts) => ["choice", p, opts];
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const take = (i) => ["take", i, 1];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const note = (t) => ["note", t];
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);
  const P = "sw_pier", B = "sw_boat";
  const Sl = (t) => say("Sloane", t);
  const Or = (t) => say("Orion", t);
  const ON = "quest:qsw_slip&!questdone:qsw_slip";

  // ===========================================================================
  // The clock, the moon, the tide (pure; node tools and browser alike)
  // ===========================================================================
  const L = () => G.life;
  const now = () => (L() && L().now ? L().now() : Date.now());
  const LON = -77.04, RAD = Math.PI / 180;
  // the moon's hour angle at Washington, from the engine's own moon (L.moonAt): declination is its altitude at the pole,
  // the hour angle comes from its altitude on the equator, and the minute after says whether it's rising (east, H < 0)
  function moonAt(ms) {
    const l = L(); if (!l || !l.moonAt) return { H: 0, dec: 0, age: 0 };
    const dec = l.moonAt(ms, 90, LON).alt * RAD, m0 = l.moonAt(ms, 0, LON), a1 = l.moonAt(ms + 60000, 0, LON).alt;
    const c = Math.max(-1, Math.min(1, Math.sin(m0.alt * RAD) / Math.cos(dec)));
    return { H: a1 > m0.alt ? -Math.acos(c) : Math.acos(c), dec, age: m0.age };
  }
  // fitted to NOAA 8594900 predictions, 2027 (see the header). Feet above MLLW.
  const K = { z0: 1.5485, m2: [-0.8748, -0.8993], sn_c: [0.0249, -0.1863], sn_s: [-0.1501, 0.0214], m4: [0.1252, 0.0179], k1: [0.1091, -0.2972], sa: [-0.3749, -0.1581], ssa: [-0.1453, -0.1229] };
  const TC = new Map();
  function tideAt(ms) {
    const key = Math.round(ms / 60000); if (TC.has(key)) return TC.get(key);
    const { H, dec, age } = moonAt(ms), c2 = Math.cos(2 * H), s2 = Math.sin(2 * H), Pn = 4 * Math.PI * age, cp = Math.cos(Pn), sp = Math.sin(Pn), kd = Math.sin(2 * dec);
    const y = new Date(ms).getUTCFullYear(), A = (2 * Math.PI * (ms - Date.UTC(y, 0, 1))) / (86400000 * 365.25);
    const h = K.z0 + K.m2[0] * c2 + K.m2[1] * s2 + (K.sn_c[0] * c2 + K.sn_c[1] * s2) * cp + (K.sn_s[0] * c2 + K.sn_s[1] * s2) * sp
      + K.m4[0] * Math.cos(4 * H) + K.m4[1] * Math.sin(4 * H) + kd * (K.k1[0] * Math.cos(H) + K.k1[1] * Math.sin(H))
      + K.sa[0] * Math.cos(A) + K.sa[1] * Math.sin(A) + K.ssa[0] * Math.cos(2 * A) + K.ssa[1] * Math.sin(2 * A);
    if (TC.size > 20000) TC.clear();
    TC.set(key, h); return h;
  }
  // the lows (and highs) between two instants: 10-minute steps, then the turning point refined to the minute
  function turns(t0, t1) {
    const out = []; const step = 600000;
    let pp = tideAt(t0 - step), p = tideAt(t0);
    for (let t = t0 + step; t <= t1 + step; t += step) {
      const v = tideAt(t);
      if ((p <= pp && p <= v) || (p >= pp && p >= v)) {
        const low = p <= pp; let best = t - step, bv = p;
        for (let u = t - 2 * step; u <= t; u += 60000) { const w = tideAt(u); if (low ? w < bv : w > bv) { bv = w; best = u; } }
        if (best >= t0 && best <= t1 && !out.some((o) => Math.abs(o.ms - best) < 3 * 3600000)) out.push({ ms: best, v: bv, low });
      }
      pp = p; p = v;
    }
    return out;
  }
  // Washington's wall clock for any instant (DC keeps Arden's zone)
  const FMT = {};
  function wall(ms) {
    const tz = (L() && L().home && L().home().tz) || null;
    if (!tz) { const d = new Date(ms); return { y: d.getFullYear(), mo: d.getMonth(), d: d.getDate(), h: d.getHours(), mi: d.getMinutes(), dow: d.getDay() }; }
    const f = FMT[tz] || (FMT[tz] = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", weekday: "short" }));
    const o = {}; for (const p of f.formatToParts(new Date(ms))) o[p.type] = p.value;
    return { y: +o.year, mo: +o.month - 1, d: +o.day, h: +o.hour % 24, mi: +o.minute, dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday) };
  }
  const clk = () => wall(now());
  const mins = () => { const c = clk(); return c.h * 60 + c.mi; };
  const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  // "about 2:45 AM", to the quarter hour
  const aboutTime = (ms) => { const q = Math.round(ms / 900000) * 900000, c = wall(q); return `about ${((c.h + 11) % 12) + 1}:${String(c.mi).padStart(2, "0")} ${c.h < 12 ? "AM" : "PM"}`; };
  const dayWord = (ms) => { const a = clk(), b = wall(Math.round(ms / 900000) * 900000), da = Date.UTC(a.y, a.mo, a.d), db = Date.UTC(b.y, b.mo, b.d), n = Math.round((db - da) / 86400000);
    const th = (d) => d + (d % 10 === 1 && d !== 11 ? "st" : d % 10 === 2 && d !== 12 ? "nd" : d % 10 === 3 && d !== 13 ? "rd" : "th");
    return n <= 0 ? "today" : n === 1 ? "tomorrow" : n < 7 ? DAYS[b.dow] : `${DAYS[b.dow]} the ${th(b.d)}`; };
  // the wind's setup on the water, from E2 (0 where E2 isn't loaded)
  function wx(X) { const W = typeof window !== "undefined" && window.WX; if (!W || !W.at) return null; try { return W.at((X && X.MID) || P, null, X); } catch (e) { return null; } }
  function setup(X) { const s = wx(X); if (!s || !(s.wind >= 12)) return 0; const v = -0.02 * s.wind * Math.cos(((s.dir || 0) - 315) * RAD); return Math.max(-1.2, Math.min(1.2, v)); }
  const r1 = (v) => Math.round(v * 10) / 10;
  const predNow = () => r1(tideAt(now()));
  const waterNow = (X) => r1(tideAt(now()) + setup(X));
  // words for a height to a tenth: "one point four", "minus point three", "seven", "zero"
  const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen"];
  const words = (v) => { v = r1(v); if (v === 0) return "zero"; const neg = v < 0, a = Math.abs(v), i = Math.floor(a + 1e-9), t = Math.round((a - i) * 10);
    const s = i === 0 ? `point ${ONES[t]}` : t === 0 ? ONES[i] : `${ONES[i]} point ${ONES[t]}`; return (neg ? "minus " : "") + s; };
  const num = (v) => r1(v).toFixed(1);
  const DATUM = { bow: 6.2, keel: 6.5, mouth: 8.0 }, DRAFT = 5.2;
  // springs: the moon's age at which the fitted range peaks (about 1.6 days after new and full); the next spring low is
  // the lowest low within a day and a half of the next such moment that hasn't passed
  const SYN = 29.530589;
  const SPRING_AGE = (() => { let best = 0, bv = -1; for (let i = 0; i < 720; i++) { const P = i * RAD / 2, a = K.m2[0] + K.sn_c[0] * Math.cos(P) + K.sn_s[0] * Math.sin(P), b = K.m2[1] + K.sn_c[1] * Math.cos(P) + K.sn_s[1] * Math.sin(P); if (a * a + b * b > bv) { bv = a * a + b * b; best = P; } } return best / (4 * Math.PI); })();
  const nextSpring = () => {
    const t = now(), key = Math.floor(t / 600000);
    if (nextSpring.k === key) return nextSpring.v;
    const age = moonAt(t).age; let dt = Infinity;
    for (const sa of [SPRING_AGE, SPRING_AGE + 0.5]) { let d = (((sa - age) % 1) + 1) % 1; if (d > 0.5) d -= 0.5; if (d * SYN * 86400000 < dt) dt = d * SYN * 86400000; }
    const prev = t + dt - (SYN / 2) * 86400000; // a spring moment just passed still has its lows ahead for a day and a half
    const mid = t < prev + 1.5 * 86400000 ? prev : t + dt, lows = turns(Math.max(t, mid - 1.5 * 86400000), mid + 1.5 * 86400000).filter((o) => o.low);
    let best = lows[0] || { ms: mid, v: tideAt(mid) }; for (const o of lows) if (o.v < best.v) best = o;
    nextSpring.k = key; nextSpring.v = best; return best;
  };

  G.calendar = G.calendar || {}; G.calendar.mapRegions = G.calendar.mapRegions || {};
  G.calendar.mapRegions.sw_ = "dc";
  // the quest's state in either save shape (the engine keeps {state}, the node tools a string)
  const qState = (S) => { const q = S && S.quests && S.quests.qsw_slip; if (!q) return "none"; return (q.state || q) === "done" ? "done" : "open"; };
  const fed = () => { const k = Math.floor(now() / 60000); if (fed.k !== k) { fed.k = k; fed.v = !!(L() && L().holidayNow && L().holidayNow("us_federal")); } return fed.v; };
  G.condWords.sw_workday = () => { const c = clk(); return c.dow >= 1 && c.dow <= 5 && !fed(); };
  G.condWords.sw_market = () => { const m = mins(); return m >= 480 && m < 1200; };
  G.condWords.sw_sailing = (S, X) => { const c = clk(), m = mins(), st = wx(X); return c.dow === 6 && c.mo >= 3 && c.mo <= 9 && m >= 660 && m < 900 && !(st && st.kind === "storm"); };
  G.condWords.sw_ice = (S, X) => { const c = clk(), st = wx(X); return (c.mo === 11 || c.mo <= 1) && !!st && st.temp <= -1; };
  G.condWords.sw_nw = (S, X) => { const s = wx(X); return !!s && s.wind >= 15 && Math.cos(((s.dir || 0) - 315) * RAD) > 0.7; };
  // the night's low: between 01:00 and 05:00, within two days of new or full moon
  G.condWords.sw_vigil = () => {
    const m = mins(); if (!(m >= 1380 || m < 360)) return false;
    const t = now(), base = t - m * 60000 + (m >= 1380 ? 86400000 : 0); // midnight that starts this night's small hours
    const key = Math.floor(base / 3600000); if (G.condWords.sw_vigil.k === key) return G.condWords.sw_vigil.v;
    const low = turns(base + 60 * 60000, base + 300 * 60000).filter((o) => o.low)[0];
    let ok = false; if (low) { const half = SYN / 2, rel = (((moonAt(low.ms).age * SYN - SPRING_AGE * SYN) % half) + half) % half, d = rel > half / 2 ? rel - half : rel; ok = d >= -1.4 && d <= 1.6; } // around the spring peak (about 1.4 days after new and full)
    G.condWords.sw_vigil.k = key; G.condWords.sw_vigil.v = ok; return ok;
  };
  // Sloane on deck. Weekday mornings run to 09:00 once she's met Orion and the quest is open.
  G.condWords.sw_ondeck = (S, X) => {
    const m = mins(), f = (S && S.flags) || {}, open = qState(S) === "open";
    if (G.condWords.sw_sailing(S, X)) return false;
    if (m >= 1380 || m < 360) return open && G.condWords.sw_vigil();
    if (!G.condWords.sw_workday()) return true;
    return m < 440 || (m < 540 && open && !!f.sw_met) || m >= 1050;
  };
  G.condWords.sw_touch = (S, X) => qState(S) !== "done" && waterNow(X) + DATUM.keel < DRAFT;
  const slope = (ms) => tideAt(ms + 1800000) - tideAt(ms - 1800000);
  const nearTurn = (low) => { const t = now(); return turns(t - 5400000, t + 5400000).some((o) => o.low === low); };
  G.condWords.sw_low = () => nearTurn(true);
  G.condWords.sw_high = () => nearTurn(false);
  const TERMS = ["sw_workday", "sw_market", "sw_sailing", "sw_ice", "sw_nw", "sw_vigil", "sw_ondeck", "sw_touch", "sw_low", "sw_high"];
  const regT = () => { if (L() && L().addTimeTerm && !regT.done) { for (const t of TERMS) L().addTimeTerm(t); regT.done = 1; } };
  regT(); on("boot", regT);
  Object.assign(G.textTokens, {
    sw_tide_ft: () => num(predNow()),
    sw_tide_w: () => words(predNow()),
    sw_water_w: (S, X) => words(waterNow(X)),
    sw_stage: () => (G.condWords.sw_high() ? "about high" : G.condWords.sw_low() ? "about low" : slope(now()) > 0 ? "rising" : "falling"),
    sw_next_spring: () => { const s = nextSpring(); return `${dayWord(s.ms)}, ${aboutTime(s.ms)}`; },
    sw_spring_w: () => words(nextSpring().v),
    sw_bow_n: (S, X) => num(DATUM.bow + waterNow(X)),
    sw_keel_n: (S, X) => num(DATUM.keel + waterNow(X)),
    sw_mouth_n: (S, X) => num(DATUM.mouth + waterNow(X)),
  });
  G.life_sw = { SPRING_AGE, tideAt, turns, moonAt, setup, nextSpring }; // for the scratch tests only

  // ===========================================================================
  // People, items, quest
  // ===========================================================================
  Object.assign(G.looks, {
    sw_sloane: { hair: "#3a2418", skin: "#e2b48e", shirt: "#c8442a", pants: "#2a3a4a", style: "bun" },
    sw_dock: { hair: "#8a8478", skin: "#c89270", shirt: "#22344a", pants: "#6a6050", style: "cap" },
  });
  if (!G.portraits.Sloane) G.portraits.Sloane = "sw_sloane";
  if (!G.portraits.Dockmaster) G.portraits.Dockmaster = "sw_dock";
  G.people.sw_sloane = { name: "Sloane", look: "sw_sloane", talk: "sw_talk", sched: [
    { act: "3-7", map: P, at: [21, 7], face: "left", cond: "sw_ondeck&sw_l_in" },   // backed in (L2: before the name is read)
    { act: "3-7", map: P, at: [21, 10], face: "left", cond: "sw_ondeck&!questdone:qsw_slip" },
    { act: "3-7", map: P, at: [21, 7], face: "left", cond: "sw_ondeck&questdone:qsw_slip" },
  ] };
  G.people.sw_dock = { name: "Dockmaster", look: "sw_dock", talk: "sw_dock", sched: [
    { act: "3-7", map: P, at: "hut", face: "down", hour: "8-17" },
  ] };
  Object.assign(G.items, {
    sw_sinker: { name: "Sinkers on a Wire", kind: "key", desc: "Eight four-ounce lead sinkers from a fish-market stall, twisted onto a wire. Two pounds, for a lead line." },
    sw_shackle: { name: "Galvanized Shackle", kind: "key", desc: "A heavy shackle from the marina's gear locker. The sign says to bring it back." },
  });
  G.quests.qsw_slip = { name: "Mean Lower Low", region: "Washington", giver: "Sloane Dunmore",
    desc: "Twice in the last month a sailboat in slip B-9 has touched bottom in the night. The marina says the slip was dredged to eight feet.", reward: "A boat turned around" };

  // ===========================================================================
  // MAP: sw_pier (40 x 22). North: Maine Avenue. The promenade along the bulkhead; west, the fish market's barges;
  // east, the marina: finger piers at x 12,16,...,36 (rows 6-12) with slips between; B-9 is x 21-23. The dockmaster's
  // hut on the promenade. South: the channel, and the park on the far bank.
  // ===========================================================================
  const FINGERS = [12, 16, 20, 24, 28, 32, 36];
  const M = Grid(40, 22, "~");
  M.rect(0, 0, 40, 1, "T");
  M.rect(0, 1, 40, 1, "=");
  M.rect(0, 2, 40, 4, '"');
  for (const x of [3, 13, 23, 30]) M.set(x, 2, "L");
  M.rect(33, 3, 4, 1, "R"); M.rect(33, 4, 4, 1, "#"); M.set(34, 4, "D"); M.set(35, 4, "W");   // the dockmaster's hut
  M.set(37, 4, ")");                                                                            // the marina's gear locker
  for (const x of [15, 19, 23, 27, 31, 35]) M.set(x, 5, ")");                                  // dock boxes
  M.rect(1, 6, 10, 1, "K"); M.rect(1, 7, 10, 2, "_");                                         // the market barges
  for (const x of FINGERS) M.rect(x, 6, 1, 7, "_");                                            // finger piers
  M.set(21, 10, "g"); M.set(21, 7, "g");                     // B-9's cockpit, bow-in and stern-in: you can step aboard
  M.rect(0, 19, 40, 3, ".");                                                                     // the far bank
  for (const x of [2, 7, 11, 16, 22, 27, 33, 38]) M.set(x, 20 + (x % 2), "T");
  G.maps[P] = {
    name: "The Washington Channel", music: "city", region: "dc", outdoor: true, tiles: M.rows(), entry: [1, 3],
    markers: { entry: [1, 3], hut: [34, 5], hatch: [20, 9], mall: [1, 3] },
    amb: { early: "sea:0.35+traffic:0.3+birds:0.3", morning: "sea:0.35+market:0.35+traffic:0.3", afternoon: "sea:0.35+market:0.35+traffic:0.3", evening: "sea:0.35+traffic:0.3", night: "sea:0.4+traffic:0.15", late: "sea:0.45" },
    npcs: [
      { id: "sw_buyer1", x: 3, y: 5, look: "woman3", dir: "up", talk: "sw_buyer", hour: "10-19", weather: "!storm,blizzard" },
      { id: "sw_buyer2", x: 8, y: 4, look: "man2", dir: "up", talk: "sw_buyer", hour: "11-18", weather: "!storm,rain,blizzard", idle: "look:up,left" },
    ],
    events: [
      { x: 0, y: 2, on: "step", script: "sw_walk_back" }, { x: 0, y: 3, on: "step", script: "sw_walk_back" }, { x: 0, y: 4, on: "step", script: "sw_walk_back" },
      { x: 2, y: 6, on: "act", script: "sw_stall" }, { x: 5, y: 6, on: "act", script: "sw_stall" }, { x: 8, y: 6, on: "act", script: "sw_stall" },
      { x: 3, y: 6, on: "act", script: "sw_stall" }, { x: 6, y: 6, on: "act", script: "sw_stall" }, { x: 9, y: 6, on: "act", script: "sw_stall" },
      { x: 23, y: 5, on: "act", script: "sw_box" },
      { x: 37, y: 4, on: "act", script: "sw_gear" },
      { x: 34, y: 4, on: "act", script: "sw_hut" }, { x: 35, y: 4, on: "act", script: "sw_hut" },
      { x: 22, y: 6, on: "act", script: "sw_e_bow" }, { x: 21, y: 6, on: "act", script: "sw_e_bow" },
      { x: 21, y: 8, on: "act", script: "sw_e8" }, { x: 21, y: 9, on: "act", script: "sw_e9" }, { x: 21, y: 11, on: "act", script: "sw_e_hull" },
      { x: 21, y: 12, on: "act", script: "sw_e_mouth" },
      { x: 21, y: 10, on: "step", script: "sw_empty", cond: "sw_sailing" }, { x: 21, y: 7, on: "step", script: "sw_empty", cond: "sw_sailing" },
      { x: 20, y: 13, on: "act", script: "sw_channel" }, { x: 28, y: 13, on: "act", script: "sw_channel" },
      { x: 14, y: 6, on: "act", script: "sw_other" }, { x: 26, y: 6, on: "act", script: "sw_other" }, { x: 30, y: 6, on: "act", script: "sw_other" },
    ],
    warps: [],
    lights: [
      { id: "sw_fl1", x: 12, y: 12, r: 26 }, { id: "sw_fl2", x: 20, y: 12, r: 26 }, { id: "sw_fl3", x: 28, y: 12, r: 26 }, { id: "sw_fl4", x: 36, y: 12, r: 26 },
      { id: "sw_hut_l", x: 34, y: 5, r: 30 },
      { id: "sw_cabin", x: 22, y: 9, r: 22, color: "#ffd890", cond: "sw_ondeck&sw_vigil" },
      { id: "sw_lamp", x: 21, y: 10, r: 16, color: "#fff4d0", cond: "here:sw_sloane&sunalt<0&!questdone:qsw_slip&!sw_l_in" },
      { id: "sw_lamp2", x: 21, y: 7, r: 16, color: "#fff4d0", cond: "here:sw_sloane&sunalt<0&questdone:qsw_slip" },
      { id: "sw_lamp3", x: 21, y: 7, r: 16, color: "#fff4d0", cond: "here:sw_sloane&sunalt<0&sw_l_in&!questdone:qsw_slip" },
    ],
  };
  G.places[P] = Object.assign({}, G.places[P] || {}, { out: 1 });

  // ===========================================================================
  // MAP: sw_boat (12 x 8). Her cabin, bow to the left: the V-berth, the saloon (settees and the table), the galley,
  // the chart table, the companionway ladder.
  // ===========================================================================
  G.maps[B] = {
    name: "B-9, Below", music: "city", region: "dc", tiles: [
      "----W-W-W---",
      "-BB_hhhh_uo-",
      "-BB_jjjj___-",
      "-BB_hhhh_E_-",
      "-__________-",
      "-k______X__-",
      "-__________-",
      "------------",
    ], entry: [8, 4],
    markers: { entry: [8, 4] },
    amb: { any: "sea:0.25+quiet:0.5" },
    npcs: [],
    events: [
      { x: 2, y: 2, on: "act", script: "sw_b_berth" }, { x: 5, y: 2, on: "act", script: "sw_b_table" },
      { x: 9, y: 3, on: "act", script: "sw_b_chart" }, { x: 10, y: 1, on: "act", script: "sw_b_galley" }, { x: 1, y: 5, on: "act", script: "sw_b_locker" },
    ],
    warps: [{ x: 8, y: 5, to: P, at: "hatch" }],
    lights: [{ id: "sw_b_lamp", x: 5, y: 2, r: 40, color: "#ffd890" }],
  };
  G.places[B] = Object.assign({}, G.places[B] || {}, { windows: true });

  // ===========================================================================
  // Pushes onto R3's maps (add-only)
  // ===========================================================================
  { const m = G.maps.dw_mall; if (m && !taken(m, 33, 23)) (m.events = m.events || []).push({ x: 33, y: 23, on: "act", script: "sw_mall_sign", cond: "act>=3" }); }
  { const m = G.maps.dc_city; if (m) for (const [x, y] of [[29, 13], [29, 12], [30, 12], [28, 13]]) {
    const ch = (m.tiles[y] || "")[x]; if (ch == null || solid(ch) || taken(m, x, y)) continue;
    (m.events = m.events || []).push({ x, y, on: "step", script: "sw_coda", cond: "act==4&questdone:qsw_slip&!sw_coda" });
  } }

  // ===========================================================================
  // Scripts
  // ===========================================================================
  const sc = (o) => Object.assign(G.scripts, o);
  sc({
    // ---------------------------------------------------------------- getting there and back
    sw_mall_sign: [
      ...N("A brown park sign at the south edge of the grass: MAINE AVE SW. THE WATERFRONT. An arrow."),
      CH(null, [["Walk down to the water", [call("sw_walk_down")]], ["Not now", []]]),
    ],
    sw_walk_down: [["card", "South past the Tidal Basin.\nTwenty minutes, and then Maine Avenue and the water."], set("sw_been"), ["warp", P, "entry"], IF("!sw_seen", [call("sw_arrive")])],
    sw_walk_back: [["card", "Back up past the Tidal Basin to the Mall."], ["warp", "dw_mall", 33, 22]],
    sw_arrive: [
      set("sw_seen"),
      IF("sw_market", [...N("Along the wall, the fish market: a row of barges tied up under striped awnings. Bushel baskets of crabs, oysters on ice, somebody arguing about the price of rockfish.")],
        [IF("hour>=6&hour<8", [...N("Along the wall, the fish market's barges. Someone is shoveling ice into a case under a striped awning. Nobody's buying yet.")],
          [...N("Along the wall, the fish market's barges, shuttered for the night. Tarps lashed down. A gull on every rail.")])]),
      ...N("Past the barges, a marina: finger piers running out into the channel, a sailboat or a cabin cruiser in most slips. Halyards tick against masts."),
      IF("sw_ice", [...N("There's skim ice in the slips, gray and thin as a plate. Around every hull it stops in a ring of open black water.")]),
      IF("night", [...N("Across the channel, the dark trees of the park. The water's {sw_stage}, slapping at the pilings.")],
        [...N("Across the channel, the trees of the park. The water's {sw_stage}; there's a band of wet green on every piling.")]),
    ],
    sw_buyer: [IF("wd:fri,sat,sun", [...N("\"A bushel? For two people? No. Half. No. A bushel.\"")], [...N("\"Is the rockfish today's? He says it's today's. It's always today's.\"")])],
    sw_channel: [IF("night", [...N("The channel, black and quick. Dock lights lie on it in long broken lines.")],
      [IF("raining|weather:snow,sleet,blizzard", [...N("The Washington Channel. On the far side, the park's seawall, nobody on it. Somewhere down past the fort it joins the river.")],
        [...N("The Washington Channel. On the far side, the park's seawall and a man fishing off it. Somewhere down past the fort it joins the river.")])])],
    sw_other: [...N("The next slips along. Most of the boats are in bow to the wall, so whatever their names are, they're on the transoms, facing the channel. One slip is empty, its lines coiled on the finger pier.")],
    sw_hut: [IF("here:sw_dock", [call("sw_dock")], [
      ...N("The dockmaster's hut. A sign in the window: DOCKMASTER 8-5. AFTER HOURS (202) 555-0147. Under that, in marker: NOT FOR NOISE COMPLAINTS."),
    ])],
    sw_gear: [
      ...N("The marina's gear locker, unlatched. Coiled dock lines, a box of fenders, a coffee can of shackles. Stenciled on the lid: BORROW IT. BRING IT BACK."),
      IF(ON + "&sw_met&!sw_line&!has:sw_shackle&!has:sw_sinker", [
        ...N("You take the biggest shackle in the can. About a pound and a half of galvanized steel."),
        give("sw_shackle"),
        note("Back to Sloane at B-9."),
      ]),
    ],
    sw_stall: [IF("sw_market", [
      IF(ON + "&sw_met&!sw_line&!has:sw_sinker&!has:sw_shackle", [
        ...N("By the register, a tub of lead sinkers for people who fish off the wall. The biggest are four ounces."),
        say("Fish stall", "Two pounds of them? For what?"),
        Or("A lead line."),
        say("Fish stall", "Huh."),
        ...N("He counts eight into your hand and twists a piece of wire through the eyes."),
        say("Fish stall", "Take it. If you catch anything, I'll buy it off you."),
        give("sw_sinker"),
        note("Back to Sloane at B-9."),
      ], [
        IF("wd:fri,sat,sun", [...N("Rockfish, croaker, a tub of live blue crabs climbing over each other. The line for the steamer is four deep.")],
          [...N("Rockfish, croaker, a tub of live blue crabs climbing over each other. A man asks for a dozen steamed with extra seasoning, and gets it.")]),
      ]),
    ], [IF("hour>=6&hour<8", [...N("A man in rubber boots is shoveling ice into a case. \"Not open,\" he says, without looking up.")],
      [...N("A roll-down shutter, padlocked. A gull standing on the scale.")])])],

    // ---------------------------------------------------------------- the dock box (the hook when she isn't on deck)
    sw_box: [IF("questdone:qsw_slip", [...N("Her dock box. The plastic sleeve on the lid has a page of tide table in it now, this month's. Nothing written on it.")], [
      IF("here:sw_sloane&act==3&!sw_met", [call("sw_meet")], [
        ...N("A white dock box at the head of slip B-9. Taped to the lid, in a plastic sleeve, a page torn out of a tide table with marker across it: MARINA. THIS SLIP IS NOT 8 FT. NOT MOVING TO C-12. B-9."),
        IF("sw_sailing", [...N("A second note, on top: SAILING. BACK BY 3.")]),
        IF("act==3&!quest:qsw_slip", [Q("qsw_slip", "start", "A note on the dock box at slip B-9, on the Washington Channel: MARINA. THIS SLIP IS NOT 8 FT. NOT MOVING TO C-12. Whoever lives aboard isn't there. Try early on a weekday morning, in the evening, or at the weekend.")]),
      ]),
    ])],

    // ---------------------------------------------------------------- Sloane: routing
    sw_talk: [IF("questdone:qsw_slip", [call("sw_after")], [
      IF("sw_s1&sw_s2&sw_s3", [call("sw_l_next")], [
        IF("sw_line", [Sl("Bow, keel, mouth. I'll read you the water.")], [
          IF("sw_met", [call("sw_weight")], [
            IF("act==3|quest:qsw_slip", [call("sw_meet")], [call("sw_stranger")]),
          ]),
        ]),
      ]),
    ])],
    sw_stranger: [IF("hour>=17", [Sl("Evening. Watch the cleat.")], [Sl("Morning. Or whatever it is. Watch the cleat.")])],

    // ---------------------------------------------------------------- 1-2. the hook and her case
    sw_meet: [
      IF("sw_vigil", [...N("The cabin light's on below. A woman is sitting up in the cockpit in a sleeping bag, at an hour when nobody sits up in a cockpit, with a thermos and a printed table on her knees.")],
        [IF("night&hour>=12", [...N("A woman in the cockpit of a thirty-foot sailboat, a headlamp pushed up on her forehead, a beer and a printed table on the seat beside her.")],
          [IF("night", [...N("A woman in the cockpit of a thirty-foot sailboat, a headlamp on over a wool hat, drinking coffee out of a thermos lid and reading a printed table by its light.")],
            [IF("raining", [...N("A woman in the cockpit of a thirty-foot sailboat, under the dodger in a red fleece and a rain shell, drinking coffee out of a thermos lid and reading a printed table.")],
              [...N("A woman in the cockpit of a thirty-foot sailboat, in a red fleece, drinking coffee out of a thermos lid and reading a printed table.")])])])]),
      Sl("Are you the marina?"),
      Or("No."),
      Sl("Oh. Good. Sorry. Hi. Sloane."),
      IF("quest:qsw_slip", [Or("I read your note."), Sl("Then you know everything. No. Sit down, I'll tell you anyway.")]),
      Sl("This slip was dredged to eight feet. That's on my slip agreement. Eight feet at mean lower low water. My keel's five foot two."),
      Sl("Twice in the last month I've woken up at three in the morning because the boat stopped moving."),
      Or("Stopped."),
      Sl("A boat in a slip moves all night. Wakes, wind, the barges knocking. You stop hearing it. Then it stops, and the mast leans a degree, and you're awake, and you're on the mud."),
      CH(null, [
        ["\"Mean lower low?\"", [call("sw_l_datum"), call("sw_l_marina")]],
        ["\"And the marina?\"", [call("sw_l_marina"), call("sw_l_datum")]],
      ]),
      Or("Has anybody measured it?"),
      Sl("The marina has a survey from a dredging company."),
      Or("I mean with a weight on a string."),
      ...N("She looks at you. Then at the water."),
      Sl("...No. That's embarrassing. I've got line. Everything else on a boat is designed not to sink. A pound or two of something."),
      IF("sw_workday&minute<540", [Sl("I'm supposed to be on the Green Line. I'll go in late. They owe me the hours.")]),
      set("sw_met"),
      IF("!quest:qsw_slip", [Q("qsw_slip", "start", "Sloane Dunmore lives aboard a sailboat in slip B-9 on the Washington Channel. Her slip agreement says eight feet at mean lower low water; her keel draws five foot two; twice in the last month she's woken up on the mud. If they dredged short, she wants the difference back.")]),
      Q("qsw_slip", "step", "Nobody has measured the slip with a weight on a string. Find a pound or two of something heavy for a lead line: the fish market sells sinkers, and the marina keeps a gear locker by the dockmaster's hut."),
      call("sw_weight"),
    ],

    // her case, in the order Orion asks (L2: a choice in sw_meet)
    sw_l_datum: [
      Sl("Mean lower low is the average of the lower of each day's two low tides, over nineteen years. It's the zero on every tide table in the country. I work on the tables. Predictions, in Silver Spring. I'm on a team. I don't do the moon personally."),
      Sl("So I know what the water's doing to the tenth. And at three in the morning, there isn't eight feet under me."),
    ],
    sw_l_marina: [
      IF("here:sw_dock", [...N("The dockmaster goes by along the promenade with a coil of hose and doesn't stop."), say("Dockmaster", "Survey says eight."), Sl("A PDF says eight.")]),
      Sl("They offered me C-12. Ten feet. I said no. If they dredged short, they owe me the difference, and they can dredge it."),
    ],

    // ---------------------------------------------------------------- 3. the weight, the line
    sw_weight: [IF("has:sw_sinker|has:sw_shackle", [call("sw_mkline")], [
      IF("party:cal", [
        say("Cal", "Hang on."),
        ...N("Cal goes through his jacket pockets. A tire gauge, a fuse, a three-quarter-inch combination wrench."),
        say("Cal", "Off my good set. I want it back."),
        Sl("You'll get it back wet."),
        say("Cal", "That's fine. It's been wet."),
        set("sw_wrench"), call("sw_mkline"),
      ], [Sl("A pound or two. The market sells sinkers to the guys who fish off the wall. Or the marina's locker by the hut. Don't tell them it's for this.")]),
    ])],
    sw_mkline: [
      IF("has:sw_sinker", [take("sw_sinker"), ...N("You hand her the sinkers.")], [IF("has:sw_shackle", [take("sw_shackle"), ...N("You hand her the shackle."), Sl("That's the marina's. Good.")])]),
      ...N("She comes up from below with a coil of braided line, a roll of electrical tape and a tape measure. You tie the weight on. Then you mark the line from the bottom of the weight up, against her tape: one wrap every foot, two at five, three at ten."),
      Sl("Read it at the water. To a tenth. Nobody's better than a tenth with a string, so don't try."),
      Sl("I'll read you the water level. The gauge is on this channel, down at the fort. It reports every six minutes."),
      set("sw_line"),
      Q("qsw_slip", "step", "A lead line, marked every foot. Sound slip B-9 in three places: at the bow by the wall, beside her keel from the finger pier, and at the mouth where the slip opens on the channel. Sloane reads the water level off the tide gauge on the channel."),
      note("Three soundings at B-9."),
    ],

    // ---------------------------------------------------------------- 4. three soundings
    sw_sound_bow: [
      ...N("You lower the lead between her bow and the wall until the line goes slack, lift it till it's just taut, and read the tape at the water. {sw_bow_n} feet."),
      Sl("Gauge says {sw_water_w}."),
      Or("Six point two at the datum, then."),
      Sl("Six point two at the wall. Nothing sits at the wall. Go on."),
      set("sw_s1"),
    ],
    sw_sound_keel: [
      Sl("Keel's under the second stanchion. There."),
      ...N("You let the lead down beside the hull, under the second stanchion. {sw_keel_n} feet."),
      IF("sw_touch", [Sl("Feel her? She's not moving. She's on it right now.")]),
      Or("Six and a half."),
      Sl("Six and a half. Not eight."),
      ...N("She looks over at the dockmaster's hut."),
      set("sw_s2"),
    ],
    sw_sound_mouth: [
      ...N("At the end of the finger pier, where the slip opens on the channel, the line runs out longer. {sw_mouth_n} feet."),
      Or("Eight."),
      Sl("...Do it again."),
      ...N("You do it again. Same mark."),
      set("sw_s3"),
    ],

    // ---------------------------------------------------------------- 5. the turn
    sw_turn: [
      Or("Eight at the mouth. The marina's right."),
      Sl("The marina is not—"),
      Or("And six and a half under your keel. You're right too. It shoals toward the wall. The mud settles where the water's slowest."),
      ...N("She does the arithmetic before you can."),
      Sl("Six and a half, less five two. One point three. I'm on the bottom when the water's a foot and three tenths under the datum."),
      Or("How low does it go?"),
      Sl("Predicted? Spring lows go a few tenths under, some months. Not a foot three."),
      Or("Predicted."),
      ...N("She opens her mouth, and shuts it."),
      Sl("The predictions are the moon and the sun. They don't have weather in them. We say so, everywhere. I've proofread it."),
      Sl("And a northwest wind blows the river out. A blowout tide. I know that. I know that."),
      Or("Both nights. What was the wind?"),
      Sl("...Northwest. Both times, right after a front. And both of them were springs."),
      IF("sw_nw", [Sl("Like right now. Wonderful.")]),
      Or("When's the next spring low?"),
      ...N("She knows. She runs a finger down the printed table anyway."),
      Sl("Next one's {sw_next_spring}. Predicted {sw_spring_w}. And if a front comes through, I'm on the mud."),
      Sl("So it's a spring low and a front. Not a dredging company."),
      set("sw_l_park"),
      note("Nobody can move the moon or a front. Look at the boat, and where her keel sits in the slip."),
    ],
    // the turn, part two (L2 split): looking along her hull from the finger pier, or back in the cockpit
    sw_l_turn2: [
      ...N("A thirty-foot sailboat, white with a blue stripe, bow to the wall. Fenders squeak against the finger pier. Her name is on the transom, and the transom faces the channel."),
      Or("It's which way you park."),
      Sl("What?"),
      Or("Your keel's forward of the middle. Bow-in, it's fourteen feet off the wall, in the shallow end. Back her in and keep the rudder off the wall, and the keel sits halfway down. Seven, about."),
      Sl("Back in."),
      Or("Back in."),
      Sl("A sailboat in reverse goes wherever it wants. It's called prop walk. It has a name because everyone hates it."),
      ...N("She looks at C-12, out past the hut, empty. Then at her own slip."),
      Sl("Fine. Now, before I think about it."),
      IF("sw_workday&minute<600", [...N("She texts somebody. IN AT 10. BOAT THING.")]),
      set("sw_turned"),
      Q("qsw_slip", "step", "Slip B-9 is eight feet at the mouth and six and a half beside her keel. She touches when the water is 1.3 feet under the datum: a spring low with a northwest wind blowing the river out. The predictions don't include weather. Nobody dredged short. Backed in, her keel would sit in about seven."),
      IF("sw_touch", [...N("She can't go anywhere yet. You wait in the cockpit while the river comes back, and she makes coffee, and at some point the boat starts to move under you again and she says, \"There.\"")]),
      IF("weather:storm,blizzard", [note("Her bow line, up by the wall. In this wind she goes round by hand.")], [note("Her bow line, up by the wall. Walk it along the finger pier while she backs out.")]),
    ],
    sw_l_backin: [IF("weather:storm,blizzard", [call("sw_warp")], [call("sw_back")])],
    // where the slip has got to, when you talk to her or touch the boat
    sw_l_next: [IF("sw_l_in", [call("sw_done")], [IF("sw_turned", [call("sw_l_backin")], [IF("sw_l_park", [call("sw_l_turn2")], [call("sw_turn")])])])],

    // ---------------------------------------------------------------- 6. back her in
    sw_back: [
      ...N("She starts the engine. It's a small diesel and it sounds like one."),
      IF("hour>=22|hour<6", [...N("At this hour it sounds like a truck. A cabin light comes on two boats down, and goes off again.")]),
      ...N("You take the bow line and walk it along the finger pier as she backs out into the fairway, swings the bow round, and lines the stern up with B-9."),
      IF("sw_ice", [...N("Outside the ring of open water the skim ice breaks up against the hull and rattles down both sides. She winces at every foot of it.")]),
      ...N("Reverse. The stern goes left."),
      Sl("Prop walk."),
      ...N("Neutral. She lets her drift, gives it one hard burst, and the stern straightens. You fend off the piling with your foot and hand her the stern line across the gap."),
      Or("Rudder off the wall."),
      Sl("I know where my rudder is."),
      set("sw_l_in"),
      note("Her transom's to the pier for the first time. Read it."),
    ],
    sw_warp: [
      ["set", "sw_warped"],
      IF("weather:storm", [Sl("Lightning. Nobody goes near a mast till it moves off."), ...N("You wait under the hut's overhang until the thunder is a long count behind the flashes, off to the east. The wind doesn't go with it.")]),
      Sl("Not under engine in this. In this wind she's a weathervane."),
      ...N("So you warp her round by hand: lines off, the stern pushed off, the bow line carried round the piling, and the whole boat hauled back in stern first, one cleat at a time."),
      IF("here:sw_dock", [...N("The dockmaster comes down from the hut in a slicker without being asked and takes the stern line.")]),
      ...N("It takes twenty minutes. Everybody is soaked."),
      set("sw_l_in"),
      note("Her transom's to the pier for the first time. Read it."),
    ],
    sw_done: [
      ...N("The transom is to the pier. Across it, in gold letters with a black shadow, the name nobody on this pier has been able to read: MEAN LOWER LOW. WASHINGTON, D.C."),
      Or("Mean Lower Low."),
      Sl("It's the datum. The man I bought her from called her something with a pun in it. You're supposed to do a ceremony when you rename a boat. I read one off my phone and poured a beer in the channel."),
      Sl("She's had her back to everybody for two years."),
      IF("sw_wrench", [say("Cal", "Wrench."), ...N("She unties it and hands it back, dripping."), Sl("Wet. Like I said.")]),
      Sl("I owe the dockmaster an apology. He's going to be unbearable about it."),
      ...N("She takes your phone, puts her number in it under SLOANE B-9, and hands it back."),
      set("sw_done"),
      Q("qsw_slip", "done", "Slip B-9 is eight feet at the mouth, as the marina said, and six and a half where Sloane's keel sat bow-in. Spring lows with a northwest wind put her on the mud. Backed in, the keel sits in about seven. Her boat is called MEAN LOWER LOW."),
    ],

    // ---------------------------------------------------------------- after
    sw_after: [IF("act==4&!sw_rome&!rome_arrived", [Or("I'm flying to Rome."), Sl("Rome barely has a tide. The Mediterranean can't be bothered. Bring me back a tide table anyway."), set("sw_rome")], [
      IF("sw_nw", [Sl("Northwest wind. Gauge says {sw_water_w}. I checked it anyway. Habit.")],
        [IF("hour>=21|hour<6", [Sl("Water's {sw_water_w}. I'm going to bed. All the way to morning, this time.")],
          [Sl("Water's {sw_water_w}. I'm getting good at backing in. I'm getting less bad.")])]),
    ])],

    // ---------------------------------------------------------------- the boat's tiles: soundings in order, otherwise the boat
    sw_e_bow: [IF(ON + "&sw_l_park&here:sw_sloane", [call("sw_l_next")], [IF(ON + "&sw_turned&here:sw_sloane", [call("sw_l_next")], [IF(ON + "&sw_line&!sw_s1", [IF("here:sw_sloane", [call("sw_sound_bow"), call("sw_maybe")], [...N("You'd want Sloane on the gauge for this.")])],
      [IF("questdone:qsw_slip|sw_l_in", [...N("Her stern, a couple of feet off the wall. The rudder clears it.")],
        [IF("sw_low", [...N("Between her bow and the wall, the bulkhead is wet and green a long way down. It smells like the bottom of a river.")],
          [...N("Her bow, a foot or two off the wall, nodding. Weed on the bulkhead below the waterline.")])])])])])],
    sw_e8: [IF(ON + "&sw_line&!sw_s2", [IF("here:sw_sloane", [call("sw_sound_keel"), call("sw_maybe")], [...N("You'd want Sloane on the gauge for this.")])],
      [IF("questdone:qsw_slip", [call("sw_hatch")], [call("sw_e_hull")])])],
    sw_e9: [IF("questdone:qsw_slip", [call("sw_e_hull")], [call("sw_hatch")])],
    sw_e_mouth: [IF(ON + "&sw_line&!sw_s3", [IF("here:sw_sloane", [call("sw_sound_mouth"), call("sw_maybe")], [...N("You'd want Sloane on the gauge for this.")])],
      [...N("The end of the finger pier. Beyond it the slip opens on the fairway, and the fairway on the channel.")])],
    sw_empty: [...N("There's no boat there. You step back onto the finger pier with one wet shoe."), ["warp", P, 20, 9]],
    sw_maybe: [IF("sw_s1&sw_s2&sw_s3", [note("Three soundings. Take them back to Sloane in the cockpit.")])],
    sw_e_hull: [IF(ON + "&sw_l_park&here:sw_sloane", [call("sw_l_next")], [IF("sw_sailing", [...N("Slip B-9 is empty. Her dock lines are coiled on the finger pier, waiting.")],
      [IF(ON + "&sw_l_in", [...N("Her stern, a couple of feet off the wall. The rudder clears it.")], [IF("questdone:qsw_slip", [...N("A white hull, a blue stripe, fenders against the finger pier. MEAN LOWER LOW, on the transom, facing you.")],
        [...N("A thirty-foot sailboat, white with a blue stripe, bow to the wall. Fenders squeak against the finger pier. Her name is on the transom, and the transom faces the channel.")])])])])],
    sw_hatch: [IF("sw_sailing", [call("sw_e_hull")], [IF("here:sw_sloane&sw_met", [
      Sl("Go below if you want. Mind your head. Everybody minds their head the second time."),
      ["warp", B, "entry"],
    ], [IF("here:sw_sloane", [Sl("That's my house. Hi.")],
      [IF("hour>=23|hour<6", [...N("The companionway's shut and the boat is dark. Whoever lives aboard is asleep.")], [...N("The companionway's shut, a padlock through the hasp.")])])])])],

    // ---------------------------------------------------------------- below
    sw_b_berth: [IF("questdone:qsw_slip", [...N("The V-berth, up in the bow: a duvet with a sleeping bag on top of it and a reading light clipped to the hull. The bow's out over the deep end now.")],
      [...N("The V-berth, up in the bow: a duvet with a sleeping bag on top of it and a reading light clipped to the hull. This is where you'd feel it stop.")])],
    sw_b_table: [...N("The folding table. A bag of clementines, a library book about skipjacks, and two days of mail held down by a winch handle.")],
    sw_b_chart: [...N("Her chart table. A printed tide table for Washington, folded open to this week, a coffee ring on one of the days. The water's {sw_stage}, according to it, and according to the hull."),
      IF("sw_ice", [...N("An orange extension cord runs from a socket here out through the companionway, to the de-icer hanging under the stern.")])],
    sw_b_galley: [IF("night", [...N("Two burners on gimbals and a kettle. A mug upside down on the drainer, and a second one, upside down, that looks like it's for guests.")],
      [...N("Two burners on gimbals, a kettle, a jar of instant coffee and a jar of real coffee. The real coffee is for weekends.")])],
    sw_b_locker: [...N("The hanging locker: foul-weather gear, a life jacket with SLOANE on it in marker, and a work lanyard with a badge photo she clearly hates.")],

    // ---------------------------------------------------------------- the dockmaster
    sw_dock: [IF("questdone:qsw_slip", [say("Dockmaster", "B-9's backed in. Two years I couldn't read that boat's name. It's a tide thing, isn't it. Of course it is.")], [
      IF("sw_s2", [say("Dockmaster", "Six and a half where her keel is. Eight at the mouth. The agreement says eight. It doesn't say where in the slip."), say("Dockmaster", "Don't tell her I said that.")],
        [IF("quest:qsw_slip", [say("Dockmaster", "Survey says eight. B-9 says otherwise. In marker, on her dock box."), say("Dockmaster", "I offered her C-12. Ten feet. She says it's the principle.")],
          [say("Dockmaster", "Slips are by the month. Liveaboards by the year, and there's a list.")])]),
    ])],

    // ---------------------------------------------------------------- the coda (Act IV, dc_city)
    sw_coda: [set("sw_coda"), ...N("Your phone buzzes. A text from SLOANE B-9: Next spring low {sw_next_spring}. Planning to sleep through it. —S.")],
  });

  // ===========================================================================
  // Barks and talks
  // ===========================================================================
  Object.assign(G.barks, {
    sw_sl_a: { who: "sw_sloane", map: P, r: 3, cond: "!quest:qsw_slip", lines: ["Five foot two. The keel. Not me.", "I'm not moving to C-12."] },
    sw_sl_b: { who: "sw_sloane", map: P, r: 3, cond: ON + "&sw_line", lines: ["To a tenth. Not better.", "Tide's {sw_stage}."] },
    sw_sl_c: { who: "sw_sloane", map: P, r: 3, cond: "questdone:qsw_slip", lines: ["Tide's {sw_stage}.", "Prop walk. Hate it."] },
    sw_sl_v: { who: "sw_sloane", map: P, r: 4, prio: 2, cond: "sw_vigil&!questdone:qsw_slip", lines: ["Spring low tonight. I'm just sitting here.", "Go to bed. Somebody should."] },
    sw_sl_ice: { who: "sw_sloane", map: P, r: 3, prio: 1, cond: "sw_ice", lines: ["De-icer's on. Hear it?"] },
    sw_dk_a: { who: "sw_dock", map: P, r: 3, lines: ["Walk, don't run. The docks are wet.", "Slips by the month."] },
    sw_dk_b: { who: "sw_dock", map: P, r: 3, cond: "questdone:qsw_slip", prio: 1, lines: ["Backed in. Huh."] },
  });
  Object.assign(G.talks, {
    sw_tk_boat: { who: ["cal", "elise"], map: [P], act: "3-4", prio: 1, cond: "questdone:qsw_slip&!sw_warped", lines: [
      ["Cal", "That was worse than backing a trailer."],
      ["Orion", "She did fine."],
      ["Cal", "She did. The boat didn't. A trailer at least goes the wrong way on purpose."],
      ["Elise", "Keel and rudder are foils. Below a certain speed through the water they do next to nothing."],
      ["Cal", "So you go faster."],
      ["Elise", "Backward. Into a slip."],
    ] },
    sw_tk_name: { who: ["nadia"], map: [P], act: "3-4", prio: 1, cond: "questdone:qsw_slip", lines: [
      ["Nadia", "She named her boat after the footnote. I'd buy her a drink for that."],
    ] },
  });

  // ===========================================================================
  // Drawing
  // ===========================================================================
  const R = (g, sx, sy) => (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(sx + x), Math.round(sy + y), w, h); };
  function chainDrawer(name, mapId, fn) {
    const prev = G.tileDrawers[name];
    G.tileDrawers[name] = (X, td) => (X && X.mapId === mapId ? fn(X, td) || (prev ? prev(X, td) : false) : prev ? prev(X, td) : false);
  }
  const barge = (x, y) => x >= 1 && x <= 10 && y >= 6 && y <= 8;
  // dock planks (fingers) and the barges' painted steel decks
  chainDrawer("wood", P, (X, td) => {
    const p = R(td.g, td.sx, td.sy);
    if (barge(td.tx, td.ty)) {
      // the stall sheds on the barges: corrugated roofs, the ridge between the two rows, the hull's rubbing strake below
      p("#a4acb0", 0, 0, 16, 16); for (let x = 0; x < 16; x += 2) p("#8a9296", x, 0, 1, 16);
      if (td.ty === 7) { p("#c4ccd0", 0, 0, 16, 1); p("rgba(0,0,0,0.18)", 0, 1, 16, 3); }
      if (td.ty === 8) { p("#6e767a", 0, 0, 16, 1); p("#7a8286", 0, 10, 16, 2); p("#2e3a36", 0, 12, 16, 4); p("#c8c8b8", 3, 13, 2, 2); p("#c8c8b8", 11, 13, 2, 2); }
      if (td.tx === 1 || td.tx === 10) p("#5a6266", td.tx === 1 ? 0 : 15, 0, 1, 16);
      if (td.tx === 5 || td.tx === 6) p("#2e3a36", td.tx === 5 ? 15 : 0, 0, 1, 16);
      return true;
    }
    p("#8a7458", 0, 0, 16, 16);
    for (let y = 0; y < 16; y += 4) { p("#6e5a42", 0, y + 3, 16, 1); p("#9a8466", 0, y, 16, 1); }
    p("#5a4834", 0, 0, 1, 16); p("#5a4834", 15, 0, 1, 16);
    for (let y = 1; y < 16; y += 4) { p("#3a3028", 3, y + 1, 1, 1); p("#3a3028", 12, y + 1, 1, 1); }
    if (td.ty === 12) { p("#4a3a2a", 1, 10, 4, 6); p("#4a3a2a", 11, 10, 4, 6); p("#6a5a44", 1, 10, 4, 1); p("#6a5a44", 11, 10, 4, 1); } // pilings at the end
    if (td.ty === 8 || td.ty === 11) { p("#c8c8c0", 12, 6, 3, 2); p("#8a8a84", 13, 5, 1, 4); } // cleats
    return true;
  });
  // the stall fronts: open (ice, fish, crabs) or shuttered
  chainDrawer("counter", P, (X, td) => {
    const p = R(td.g, td.sx, td.sy), open = X.cond && X.cond("hour>=7&hour<21");
    p("#5a6a62", 0, 0, 16, 16);
    if (open) {
      p("#e8ecec", 0, 3, 16, 9); p("#ffffff", 0, 3, 16, 1); p("#b8c4c8", 0, 11, 16, 1);
      const k = (td.tx * 7) % 3;
      if (k === 0) { for (let i = 0; i < 4; i++) { p("#8a9aa8", 1 + i * 4, 5, 3, 2); p("#c8d0d8", 1 + i * 4, 5, 1, 1); } p("#8a9aa8", 3, 8, 3, 2); p("#8a9aa8", 9, 8, 3, 2); }
      else if (k === 1) { for (let i = 0; i < 5; i++) { p("#3a5a7a", 1 + i * 3, 5 + (i % 2), 2, 2); p("#c85a3a", 2 + i * 3, 8 - (i % 2), 2, 2); } }
      else { p("#6a5a44", 2, 4, 12, 7); p("#8a7a5a", 3, 5, 10, 5); for (let i = 0; i < 4; i++) p("#d0d0c4", 4 + i * 2, 6 + (i % 2), 1, 1); }
      p("#2e3a36", 0, 12, 16, 4); p("#c8302a", 0, 12, 16, 1);
    } else {
      p("#8a9096", 0, 2, 16, 12); for (let y = 3; y < 14; y += 2) p("#6e7478", 0, y, 16, 1); p("#4a4e52", 0, 13, 16, 3); p("#3a3a3a", 7, 11, 2, 2);
    }
    return true;
  });
  // B-9's two deck tiles are water under the boat
  // the channel is river water, green-brown, not sea blue
  const murk = (td) => { const p = R(td.g, td.sx, td.sy); p("rgba(60,86,50,0.5)", 0, 0, 16, 16); if (td.ty >= 13) p("rgba(20,40,50,0.12)", 0, 0, 16, 16); };
  chainDrawer("water", P, (X, td) => { td.base(); murk(td); return true; });
  chainDrawer("hatch", P, (X, td) => { const GF = typeof window !== "undefined" && window.GFX; if (!GF || !GF.tileCanvas) return false; td.g.drawImage(GF.tileCanvas("water", td.v, td.af), td.sx, td.sy); murk(td); return true; });
  // dock boxes and the gear locker
  chainDrawer("mailbox", P, (X, td) => {
    const p = R(td.g, td.sx, td.sy);
    const GF = typeof window !== "undefined" && window.GFX; if (GF && GF.tileCanvas) td.g.drawImage(GF.tileCanvas("sidewalk", td.v, td.af), td.sx, td.sy); else p("#b8b4a8", 0, 0, 16, 16);
    const gear = td.tx === 37;
    p("rgba(0,0,0,0.25)", 1, 13, 15, 2);
    p(gear ? "#4a6a8a" : "#f0f0ea", 1, 5, 14, 9); p(gear ? "#6a8aaa" : "#ffffff", 1, 4, 14, 2); p(gear ? "#3a5a7a" : "#c8c8c0", 1, 12, 14, 2);
    p("#8a8a84", 7, 7, 2, 2);
    if (!gear && td.tx === 23 && !(X.cond && X.cond("questdone:qsw_slip"))) { p("#fffbe0", 3, 6, 5, 4); p("#7a7a7a", 4, 7, 3, 1); }
    if (gear) { p("#f0f0ea", 3, 8, 10, 2); }
    return true;
  });

  // boats, top-down. Hull length in px along y; bow up (dir -1) or bow down (dir 1)
  function hullW(f, w) { return f < 0.32 ? w * Math.sqrt(Math.max(0, f) / 0.32) : w * (1 - 0.12 * (f - 0.32) / 0.68); }
  function sailboat(g, cx, top, len, wid, bowUp, o) {
    o = o || {};
    const row = (i) => (bowUp ? i : len - 1 - i); // i: 0 at the bow
    for (let i = 0; i < len; i++) {
      const f = i / len, hw = Math.max(1, Math.round(hullW(f, wid / 2))), y = top + row(i);
      g.fillStyle = "#3a4a5a"; g.fillRect(Math.round(cx - hw - 1), y, hw * 2 + 2, 1);
      g.fillStyle = o.hull || "#f4f4f0"; g.fillRect(Math.round(cx - hw), y, hw * 2, 1);
      if (hw > 3) { g.fillStyle = o.deck || "#e4dcc8"; g.fillRect(Math.round(cx - hw + 2), y, hw * 2 - 4, 1); }
      if (o.stripe && hw > 2) { g.fillStyle = o.stripe; g.fillRect(Math.round(cx - hw), y, 1, 1); g.fillRect(Math.round(cx + hw - 1), y, 1, 1); }
    }
    const at = (f, h) => (bowUp ? top + Math.round(f * len) : top + len - Math.round(f * len) - h);
    // cabin top, then the cockpit, then the transom band
    const cw = Math.round(wid * 0.56);
    g.fillStyle = "#ffffff"; g.fillRect(Math.round(cx - cw / 2), at(0.3, Math.round(len * 0.3)), cw, Math.round(len * 0.3));
    g.fillStyle = "#c8ccd0"; g.fillRect(Math.round(cx - cw / 2), at(0.3, 1), cw, 1);
    g.fillStyle = "#2a3440"; for (const f of [0.38, 0.48]) { g.fillRect(Math.round(cx - cw / 2) + 1, at(f, 1), 2, 1); g.fillRect(Math.round(cx + cw / 2) - 3, at(f, 1), 2, 1); }
    const kw = Math.round(wid * 0.62);
    g.fillStyle = "#a07a4a"; g.fillRect(Math.round(cx - kw / 2), at(0.64, Math.round(len * 0.28)), kw, Math.round(len * 0.28));
    g.fillStyle = "#8a6a3a"; for (let k = 2; k < kw; k += 3) g.fillRect(Math.round(cx - kw / 2) + k, at(0.64, Math.round(len * 0.28)), 1, Math.round(len * 0.28));
    g.fillStyle = "#4a4a4a"; g.fillRect(Math.round(cx) - 1, at(0.7, 2), 2, 2); // the wheel/tiller post
    if (o.band) { g.fillStyle = "#1e2a3a"; g.fillRect(Math.round(cx - wid / 2 + 3), at(0.985, 2), wid - 6, 2); if (o.name) { g.fillStyle = "#e8c860"; for (let k = 5; k < wid - 6; k += 2) g.fillRect(Math.round(cx - wid / 2) + k, at(0.985, 1), 1, 1); } }
    // mast (a dot with its shadow), the boom along the centerline, the dodger
    g.fillStyle = "rgba(0,0,0,0.25)"; g.fillRect(Math.round(cx) + 2, at(0.28, 3) + 2, 3, 3);
    g.fillStyle = "#c0c4c8"; g.fillRect(Math.round(cx) - 1, at(0.28, 3), 3, 3); g.fillStyle = "#e8ecf0"; g.fillRect(Math.round(cx) - 1, at(0.28, 1), 1, 1);
    g.fillStyle = "#3a5a8a"; g.fillRect(Math.round(cx), at(0.3, Math.round(len * 0.34)), 1, Math.round(len * 0.34));
    if (o.dodger) { g.fillStyle = "#2a4a6a"; g.fillRect(Math.round(cx - kw / 2), at(0.6, 3), kw, 3); }
  }
  function powerboat(g, cx, top, len, wid, bowUp) {
    const row = (i) => (bowUp ? i : len - 1 - i);
    for (let i = 0; i < len; i++) { const f = i / len, hw = Math.max(1, Math.round(f < 0.28 ? (wid / 2) * Math.sqrt(f / 0.28) : wid / 2)), y = top + row(i);
      g.fillStyle = "#4a5056"; g.fillRect(Math.round(cx - hw - 1), y, hw * 2 + 2, 1); g.fillStyle = "#f8f8f4"; g.fillRect(Math.round(cx - hw), y, hw * 2, 1); }
    const at = (f, h) => (bowUp ? top + Math.round(f * len) : top + len - Math.round(f * len) - h);
    g.fillStyle = "#e8e8e0"; g.fillRect(Math.round(cx - wid * 0.36), at(0.3, Math.round(len * 0.42)), Math.round(wid * 0.72), Math.round(len * 0.42));
    g.fillStyle = "#1e2a36"; g.fillRect(Math.round(cx - wid * 0.36), at(0.3, 3), Math.round(wid * 0.72), 3);
    g.fillStyle = "#3a6a8a"; g.fillRect(Math.round(cx - wid * 0.2), at(0.46, 6), Math.round(wid * 0.4), 6);
    g.fillStyle = "#c8c0a8"; g.fillRect(Math.round(cx - wid * 0.38), at(0.78, Math.round(len * 0.18)), Math.round(wid * 0.76), Math.round(len * 0.18));
  }
  // the other slips: [slip centre x in tiles, kind, length in tiles, bow up?]
  const OTHERS = [[14, "sail", 5.6, true, "#2a5a3a"], [18, "power", 5, true], [26, "sail", 6.2, true, "#8a2a2a"], [30, "none"], [34, "power", 5.4, false], [37.5, "sail", 4.6, true, "#2a3a6a"]];
  on("draw:ground", (X, ox, oy) => {
    if (!X.g) return; const T = X.TS || 16, g = X.g, cnd = (c) => !!(X.cond && X.cond(c));
    if (X.mapId === "dw_mall") {
      // the park sign at the south edge (33,23)
      const p = R(g, 33 * T - ox, 23 * T - oy);
      p("#5a4a3a", 7, 6, 2, 10); p("#6a4a2a", 1, 0, 14, 8); p("#8a6a3a", 1, 0, 14, 1); for (let k = 3; k < 13; k += 2) p("#f0e8d0", k, 3, 1, 1); p("#f0e8d0", 6, 5, 4, 1); p("#f0e8d0", 7, 6, 2, 1);
      return;
    }
    if (X.mapId !== P) return;
    const water = predNow() + setup(X);
    // the bulkhead's cap along the water, and the mud at its foot on a low tide
    const mud = Math.max(0, Math.min(6, Math.round((0.9 - water) * 3)));
    for (let x = 0; x < 40; x++) {
      if ((M.at(x, 6) !== "~")) continue;
      const p = R(g, x * T - ox, 6 * T - oy);
      p("#7a7468", 0, 0, 16, 3); p("#9a9488", 0, 0, 16, 1); p("#3a4a3a", 0, 3, 16, 1);
      if (mud) { p("#3a5a3a", 0, 4, 16, mud); p("#4a6a44", 0, 4, 16, 1); } // wet weed on the bulkhead, never bare mud: the wall stands in 6 ft at MLLW
    }
    // the far bank's seawall
    for (let x = 0; x < 40; x++) { const p = R(g, x * T - ox, 19 * T - oy); p("#8a867a", 0, 0, 16, 3); p("#a8a498", 0, 0, 16, 1); }
    // skim ice in the slips, with open water round each hull (the de-icers)
    const ice = cnd("sw_ice");
    if (ice) for (let y = 6; y <= 12; y++) for (let x = 13; x <= 38; x++) {
      if (M.at(x, y) !== "~") continue; const p = R(g, x * T - ox, y * T - oy);
      p("rgba(214,228,236,0.55)", 0, 0, 16, 16); p("rgba(255,255,255,0.35)", (x * 5 + y * 3) % 12, (x * 7 + y) % 14, 4, 1); p("rgba(120,140,160,0.4)", (x * 3 + y * 11) % 14, (x + y * 5) % 15, 1, 3);
    }
    const ring = (cx, cy, rx, ry) => { if (!ice) return; g.fillStyle = "rgba(20,40,60,0.55)"; for (let k = -ry; k <= ry; k++) { const w = Math.round(rx * Math.sqrt(1 - (k * k) / (ry * ry))); g.fillRect(Math.round(cx - w), Math.round(cy + k), w * 2, 1); } };
    // the neighbours
    for (const [sx, kind, len, up, stripe] of OTHERS) {
      if (kind === "none") continue;
      const cx = sx * T + 8 - ox, top = 6 * T + 3 - oy, Lp = Math.round(len * T), Wd = kind === "sail" ? 26 : 30;
      ring(cx, top + Lp / 2, Wd / 2 + 4, Lp / 2 + 3);
      if (kind === "sail") sailboat(g, cx, top, Lp, Wd, up, { stripe, band: true }); else powerboat(g, cx, top, Lp, Wd, up);
    }
    // B-9 (unless she's out sailing): bow-in before, stern-in after
    if (!cnd("sw_sailing")) {
      const done = cnd("questdone:qsw_slip|sw_l_in"), cx = 22.1 * T - ox, top = 6 * T + 4 - oy, Lp = Math.round(6.1 * T), Wd = 28;
      ring(cx, top + Lp / 2, Wd / 2 + 4, Lp / 2 + 3);
      sailboat(g, cx, top + (done ? 4 : 0), Lp, Wd, !done, { stripe: "#2a4a8a", band: true, name: done, dodger: true });
      // fenders against the finger at x 20, and the dock lines to its cleats
      const p = R(g, 0, 0); for (const fy of [8.3, 10.2]) { p("#f0f0e8", 21 * T - ox, fy * T - oy, 3, 5); p("#c8c8c0", 21 * T - ox, fy * T + 4 - oy, 3, 1); }
      g.fillStyle = "#e8e0c8"; for (const [a, b] of [[[20.9, 8.4], [21.5, 7.4]], [[20.9, 11.4], [21.6, 11.9]]]) { const n = 8; for (let k = 0; k <= n; k++) g.fillRect(Math.round((a[0] + (b[0] - a[0]) * k / n) * T - ox), Math.round((a[1] + (b[1] - a[1]) * k / n) * T - oy), 1, 1); }
      if (cnd("sw_ondeck&sw_vigil")) { g.fillStyle = "#ffd890"; for (const f of [0.38, 0.48]) { g.fillRect(Math.round(cx - 8), Math.round(top + f * Lp), 2, 1); g.fillRect(Math.round(cx + 6), Math.round(top + f * Lp), 2, 1); } }
    } else {
      const p = R(g, 20 * T - ox, 7 * T - oy); p("#e8e0c8", 2, 2, 5, 5); p("#c8c0a8", 3, 3, 3, 3); p("#e8e0c8", 2, 4 * T + 2, 5, 5); p("#c8c0a8", 3, 4 * T + 3, 3, 3);
    }
    // the slip number on the finger pier at B-9
    { const p = R(g, 20 * T - ox, 6 * T - oy); p("#f0f0e8", 4, 3, 8, 5); p("#2a2a2a", 5, 4, 1, 3); p("#2a2a2a", 6, 4, 1, 1); p("#2a2a2a", 6, 6, 1, 1); p("#2a2a2a", 9, 4, 2, 1); p("#2a2a2a", 10, 5, 1, 1); p("#2a2a2a", 9, 6, 2, 1); }
  });
  on("draw:sprites", (X, spr, ox, oy) => {
    if (!X.g || X.mapId !== P) return; const T = X.TS || 16, g = X.g, open = !!(X.cond && X.cond("hour>=7&hour<21"));
    // the market's awnings over the stall fronts; gulls on the barge rails after hours
    spr.push({ y: 6 * T + 1, draw: () => {
      for (let x = 1; x <= 10; x++) { const p = R(g, x * T - ox, 6 * T - oy - 7);
        for (let k = 0; k < 16; k += 4) { p(((x * 4 + k) / 4) % 2 ? "#f0ece0" : "#b8342a", k, 0, 4, 6); }
        p("rgba(0,0,0,0.18)", 0, 6, 16, 2); if (x === 1 || x === 6) p("#3a3a3a", 0, 0, 1, 10); if (x === 5 || x === 10) p("#3a3a3a", 15, 0, 1, 10); }
      if (!open) for (const [gx, gy] of [[2.3, 8.7], [4.6, 8.7], [7.2, 8.7], [9.1, 8.7], [5.4, 6.1]]) { const p = R(g, gx * T - ox, gy * T - oy); p("#f4f4f0", 0, 0, 4, 2); p("#8a9096", 3, 0, 2, 1); p("#e8a020", -1, 1, 1, 1); }
    } });
  });
  // the cabin: varnished joinery, cushions, the ladder
  const teak = (td) => { const p = R(td.g, td.sx, td.sy); p("#8a5a32", 0, 0, 16, 16); for (let y = 2; y < 16; y += 4) p("#7a4e2a", 0, y, 16, 1); p("#a8743e", 0, 0, 16, 1); return p; };
  chainDrawer("iwall", B, (X, td) => { const p = R(td.g, td.sx, td.sy);
    if (td.ty === 7) { p("#5a3a1e", 0, 0, 16, 16); p("#7a5230", 0, 0, 16, 2); return true; }                 // the cabin sole's edge
    if (td.ty > 0 && (td.tx === 0 || td.tx === 11)) { p("#e8e2d0", 0, 0, 16, 16); p("#8a5a32", td.tx === 0 ? 13 : 0, 0, 3, 16); return true; } // the hull's sides
    p("#f0ece0", 0, 0, 16, 16); p("#d8d2c0", 0, 12, 16, 4); p("#8a5a32", 0, 14, 16, 2); return true; });
  chainDrawer("window", B, (X, td) => { const p = R(td.g, td.sx, td.sy), night = G.life && G.life.sun && G.life.sun(B).phase === "night";
    p("#f0ece0", 0, 0, 16, 16); p("#d8d2c0", 0, 12, 16, 4); p("#8a5a32", 0, 14, 16, 2); p("#9aa0a6", 3, 3, 10, 7); p(night ? "#1a2238" : "#a8d4f0", 4, 4, 8, 5); return true; });
  chainDrawer("wood", B, (X, td) => { const p = R(td.g, td.sx, td.sy); p("#a87a4a", 0, 0, 16, 16); for (let x = 0; x < 16; x += 4) p("#8a6038", x, 0, 1, 16); p("#e8dcc0", 7, 0, 1, 16); return true; });
  chainDrawer("bed", B, (X, td) => { teak(td); const p = R(td.g, td.sx, td.sy); p("#3a5a8a", 1, 1, 14, 14); p("#4a6a9a", 1, 1, 14, 2); if (td.ty === 1) p("#e8e0d0", 3, 3, 8, 4); return true; });
  chainDrawer("sofa", B, (X, td) => { teak(td); const p = R(td.g, td.sx, td.sy); p("#3a6a5a", 0, 2, 16, 11); p("#4a7a6a", 0, 2, 16, 2); return true; });
  chainDrawer("table", B, (X, td) => { const p = R(td.g, td.sx, td.sy); p("#a87a4a", 0, 0, 16, 16); p("#6a4022", 0, 2, 16, 12); p("#8a5a32", 0, 2, 16, 2);
    if (td.tx === 5) { p("#f0a030", 3, 6, 3, 3); p("#f0a030", 7, 7, 3, 3); } if (td.tx === 6) { p("#e8e0d0", 2, 5, 8, 6); p("#3a5a8a", 3, 6, 6, 1); } return true; });
  chainDrawer("console", B, (X, td) => { teak(td); const p = R(td.g, td.sx, td.sy); p("#f4f0e0", 2, 3, 12, 9); for (let i = 0; i < 4; i++) p("#7a7a90", 3, 5 + i * 2, 10, 1); p("#2a2a2a", 11, 0, 4, 3); p("#40d060", 12, 1, 1, 1); return true; });
  chainDrawer("sink", B, (X, td) => { teak(td); const p = R(td.g, td.sx, td.sy); p("#c8ced4", 3, 3, 10, 9); p("#8a9096", 4, 4, 8, 7); return true; });
  chainDrawer("stove", B, (X, td) => { teak(td); const p = R(td.g, td.sx, td.sy); p("#c8ced4", 2, 2, 12, 11); p("#2a2a2a", 4, 4, 4, 4); p("#2a2a2a", 9, 7, 4, 4); p("#c83a2a", 4, 9, 3, 3); return true; });
  chainDrawer("shelf", B, (X, td) => { teak(td); const p = R(td.g, td.sx, td.sy); p("#e8c020", 3, 1, 5, 13); p("#f07020", 9, 2, 4, 12); return true; });
  chainDrawer("stairs", B, (X, td) => { const p = R(td.g, td.sx, td.sy); p("#a87a4a", 0, 0, 16, 16); for (let y = 1; y < 16; y += 4) { p("#6a4022", 2, y, 12, 2); p("#c8946a", 2, y, 12, 1); } p("#5a3a1a", 1, 0, 1, 16); p("#5a3a1a", 14, 0, 1, 16); return true; });
})(window.GAME);

// ORION Retro, Act III growth package A: "Party Wall" (content/x/78_partywall.js). Prefix pw_ (maps, scripts, flags,
// people, barks, talks, conditions, tokens; quest qpw_wall). Design: Design/ACT34-GROWTH.md §3.0, §3.A, §3.4, §4 (binding),
// Design/audit/G34-WRITER-BRIEF.md; STORY-BIBLE §1.2, §2.1, §3.3.
//
// THE IDEA. A Capitol Hill block of brick rowhouses a few streets from Eastern Market (not Grace's block; Grace never
// appears). A developer's crew is popping the house next to Audrey Whitfield's up two stories. Before the work, the
// developer's engineer (J. Kaplan, P.E., a name on a label) screwed a crack monitor across the diagonal crack in her side of
// the party wall: two clear plates, a red crosshair over a millimetre grid. Audrey (52, a budget analyst at a federal
// agency she describes only by its floor) reads it every morning standing up and gets two and a half millimetres. She has
// filed with the city and is on her neighborhood commission's agenda; if the job is stopped, Rigo's crew of six is idle.
// Square-on it reads zero. The plates have a gap between them, so from standing height the cross sits on a piece of grid
// that isn't behind it (parallax; the label says READ SQUARE-ON). Two of three checks make it sure: the hammer drill shakes
// her wall and the cross doesn't move; her own paint (spring 2012, after the 2011 earthquake) runs down inside the crack;
// the same crack, the same width, runs up her stair wall on the far side, away from the job. No villain.
//
// REAL FACTS USED (checked 2026-11-23)
//   DC construction hours: Mon-Sat 7 a.m.-7 p.m. without an after-hours permit (DOB permit pages). DOB's "No
//     Construction Holidays" page: no construction on federal and District holidays (it lists DC Emancipation Day, Apr 16,
//     and Indigenous Peoples' Day, which is the federal Columbus Day). The crew is off on us_federal and pw_dcday.
//   The building department has been the Department of Buildings since 2022: on screen it is only "the city".
//   Crack monitors: crosshair plate over a grid plate; parallax between the plates is a known reading error.
//   The 23 Aug 2011 earthquake (M5.8, Mineral, Virginia) was felt across Washington and cracked the Washington Monument.
//   DPW collects residential trash once a week; cans go out the evening before. The block's day (Wednesday) is fictional.
//
// SCHEDULES (Washington's clock = Arden's zone; the maps are region "dc", so the sun is DC's)
//   Crew + Rigo (pw_work): Mon-Sat 07:00-18:59, not on us_federal or pw_dcday. Rigo at the fence 06:40-06:59 with
//     coffee (pw_early), no noise. Storms/blizzards: Rigo and the crew inside the shell (inside demolition goes on).
//     Sundays, nights and holidays the site is locked and dark.
//   Audrey (pw_awake): workdays 06:30-07:40 and 17:30-22:00; weekends and federal holidays 07:00-22:00. While the quest is
//     under way she stays home on workday mornings until 10:00 (she texts her office). At her gate (pw_gatewin): workdays
//     07:00-07:39, off days 07:00-08:59, not in storms. Otherwise, awake, she's in her front room. After 22:00 a knock is
//     a lit hall and "It's {pw_clock}. Come back at a reasonable hour."
//   The block: dog walker 06-08 and 18-21; kids weekday mornings in term (pw_term); cans out Tue 18:30-Wed 09:00 and the
//     sanitation crew in the alley Wed 06-09; porch lights by the sun; corner market 07-23; work lights on the site in
//     crew hours while dark.
//
// QUEST qpw_wall "Party Wall" (starts in Act III only; finishable in any later act that reaches Washington)
//   1 The block: Audrey and Rigo together (pw_hook2), Audrey alone (gate or knock: pw_hook_a), or Rigo alone (pw_hook_r)
//     and then the note on her door (pw_note) while she's at work.
//   2-3 The front room (pw_gauge): the label; Audrey reads two and a half; Orion kneels: zero.            pw_read
//   4 Any two of: the hammer test (crew hours), the paint in the crack (any hour), the stair-wall crack with feeler gauges
//     (Cal's; Rigo's, crew hours; or a spark-plug gapper from the corner market, the one fetch).   count:pw_checks>=2
//   5 The turn (pw_turn), straight after the second check.                                                pw_turned
//   6 The withdrawal (Audrey's talk or her desk): Rigo comes to the doormat in crew hours, otherwise a note on the fence.
//     The KNEEL tape. Done.
//   Coda: the next workday (real date or story day) 07:00-07:39, Audrey at the fence with a tray of coffee; Rigo's bark.
// 07:00 MONDAY PATH. Rigo at the fence, Audrey at her gate: pw_hook2 -> front room -> kneel -> hammer test -> paint ->
//   turn -> withdrawal -> Rigo at the doormat -> done. January: dark, porch lights, the site's work lights, the phone's
//   flashlight. Columbus Day: no crew; Audrey at her gate alone; the paint and the stair (Cal's gauges, or the market) ->
//   the fence note. Storms: Audrey inside (knock), Rigo inside the shell; the hammer test still works (inside demolition).
// PEOPLE pw_audrey (Audrey Whitfield), pw_rigo (Rigo, the foreman). Scene actors: the crew, a dog walker, kids, the
//   sanitation crew, the market clerk (voice only). Kaplan is a name on a label and a title block.
// MAPS pw_block (44x20), pw_house (16x10), pw_site (16x10). FLAGS pw_* only. Reads nothing from other packages.
// PUSHES (add-only): dc_city one act event at 30,10 (east side, the bus stop: "Capitol Hill"), drawn with a small sign.
// FIGHTS none. No encounters.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "talks", "tileDrawers", "conds", "condWords", "condCheck", "cmd", "cmdSim", "cmdSpec", "shops", "places"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers (the shared add-only set)
  // ===========================================================================
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      at(x, y) { return g[y][x]; },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const solid = (ch) => (G.tiles[ch] || [0, 1])[1];
  function addEventAt(mapId, e) {
    const m = G.maps[mapId]; if (!m) return;
    const ch = (m.tiles[e.y] || "")[e.x];
    if (ch == null || solid(ch)) throw new Error(`78_partywall: ${mapId} ${e.x},${e.y} is not floor`);
    if ([].concat(m.npcs || [], m.warps || [], m.events || []).some((o) => o.x === e.x && o.y === e.y)) throw new Error(`78_partywall: ${mapId} ${e.x},${e.y} is taken`);
    (m.events = m.events || []).push(e);
  }
  const on = (n, f) => (G.hooks = G.hooks || {}, (G.hooks[n] = G.hooks[n] || []).push(f));
  const say = (who, t) => ["say", who, t];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (p, opts) => ["choice", p, opts];
  const set = (f) => ["set", f];
  const W = (ms) => ["wait", ms || 800];
  const Q = (op, line) => ["quest", "qpw_wall", op, line];
  const call = (id) => ["call", id];
  const note = (t) => ["note", t];
  const A = (t) => say("Audrey", t), R = (t) => say("Rigo", t), O = (t) => say("Orion", t);
  const BLOCK = "pw_block", HOUSE = "pw_house", SITE = "pw_site";

  // ===========================================================================
  // Real-time terms (Washington's clock; same zone as Arden)
  // ===========================================================================
  const L = () => G.life;
  const clk = (X) => (L() && L().clock ? L().clock((X && X.MID) || BLOCK) : { y: 2026, mo: 10, d: 9, h: 7, mi: 0, dow: 1, wd: "mon" });
  const mins = (X) => { const c = clk(X); return c.h * 60 + c.mi; };
  const hol = (id, X) => !!(L() && L().holidayNow && L().holidayNow(id, (X && X.MID) || BLOCK));
  const dayNum = (X) => { const c = clk(X); return Math.floor(Date.UTC(c.y, c.mo, c.d) / 86400000); };
  const F = (S) => (S && S.flags) || {};
  G.calendar = G.calendar || {}; G.calendar.holidays = G.calendar.holidays || {};
  G.calendar.holidays.pw_summer = { from: "06-13", to: "08-31" };       // kids on the block only well inside the school year
  G.calendar.holidays.pw_winter = { from: "12-19", to: "01-04" };
  const STORM = ["storm", "blizzard", "whiteout"];
  const stormy = (S) => STORM.includes((S && S.weather) || "clear");
  // DC Emancipation Day, 16 April, a District holiday: on Saturday it's observed the Friday before, on Sunday the Monday after
  // (computed here: the validator's calendar check only takes from/to dates)
  G.condWords.pw_dcday = (S, X) => { const c = clk(X); if (c.mo !== 3) return false; const d16 = new Date(Date.UTC(c.y, 3, 16)).getUTCDay(); const obs = d16 === 6 ? 15 : d16 === 0 ? 17 : 16; return c.d === obs; };
  // the crew: Mon-Sat 7 to 7, never Sundays, federal or District holidays
  // (DOB also bars the fixed-date holidays on the day itself when it's a Saturday: July 4, 2026 is on its list)
  const FIXED_DAYS = ["0-1", "5-19", "6-4", "10-11", "11-25"];
  G.condWords.pw_crewday = (S, X) => { const c = clk(X); return c.dow >= 1 && c.dow <= 6 && !hol("us_federal", X) && !G.condWords.pw_dcday(S, X) && !FIXED_DAYS.includes(c.mo + "-" + c.d); };
  G.condWords.pw_work = (S, X) => G.condWords.pw_crewday(S, X) && mins(X) >= 420 && mins(X) < 1140;
  G.condWords.pw_early = (S, X) => G.condWords.pw_crewday(S, X) && mins(X) >= 400 && mins(X) < 420;
  // Audrey: off on weekends and federal holidays
  G.condWords.pw_off = (S, X) => { const c = clk(X); return c.dow === 0 || c.dow === 6 || hol("us_federal", X); };
  G.condWords.pw_active = (S) => !!F(S).pw_started && !F(S).pw_done;
  G.condWords.pw_awake = (S, X) => {
    const m = mins(X);
    if (G.condWords.pw_off(S, X)) return m >= 420 && m < 1320;
    return (m >= 390 && m < 460) || (m >= 1050 && m < 1320) || (G.condWords.pw_active(S) && m >= 390 && m < 600);
  };
  G.condWords.pw_atwork = (S, X) => !G.condWords.pw_off(S, X) && !G.condWords.pw_awake(S, X) && mins(X) >= 460 && mins(X) < 1050;
  G.condWords.pw_gatewin = (S, X) => { const m = mins(X); return !stormy(S) && m >= 420 && (G.condWords.pw_off(S, X) ? m < 540 : m < 460); };
  // the coda: a mark when the quest is done; the next workday morning after it
  const mark = (S) => { S.counters = S.counters || {}; S.counters.pw_day = S.day || 1; S.counters.pw_rd = dayNum(); };
  G.cmd.pw_mark = async (args, X) => mark(X.S);
  G.cmdSim.pw_mark = (args, S) => mark(S);
  G.cmdSpec.pw_mark = (args, E) => { if (args.length) E("pw_mark takes no arguments"); };
  G.condWords.pw_next = (S, X) => { const c = (S && S.counters) || {}; return !!F(S).pw_done && ((S.day || 1) > (c.pw_day || 0) || dayNum(X) > (c.pw_rd || 0)); };
  G.condWords.pw_coda = (S, X) => G.condWords.pw_next(S, X) && !G.condWords.pw_off(S, X) && G.condWords.pw_crewday(S, X) && mins(X) >= 420 && mins(X) < 460 && !stormy(S);
  // the block
  G.condWords.pw_market = (S, X) => mins(X) >= 420 && mins(X) < 1380;
  // trash day is Wednesday; a federal holiday Monday to Wednesday that week pushes it to Thursday (DPW's holiday slide)
  const pickDow = (X) => { const c = clk(X), mon = c.d - ((c.dow + 6) % 7);
    for (let k = 0; k < 3; k++) { const t = new Date(Date.UTC(c.y, c.mo, mon + k)); if (L() && L().holidayOn && L().holidayOn("us_federal", { y: t.getUTCFullYear(), mo: t.getUTCMonth(), d: t.getUTCDate() })) return 4; }
    return 3; };
  G.condWords.pw_pickday = (S, X) => clk(X).dow === pickDow(X);
  G.condWords.pw_cans = (S, X) => { const c = clk(X), m = mins(X), p = pickDow(X); return (c.dow === p - 1 && m >= 1110) || (c.dow === p && m < 540); };
  G.condWords.pw_term = (S, X) => { const c = clk(X); return c.dow >= 1 && c.dow <= 5 && !hol("us_federal", X) && !hol("pw_summer", X) && !hol("pw_winter", X) && !hol("thanksgiving", X) && !G.condWords.pw_dcday(S, X); };
  // where Audrey's body is: her house (the door opens once she has met Orion) or her gate
  const where = (pid, S, X) => { const p = G.people[pid]; return L() && L().resolve && p ? L().resolve(p, S, X) : null; };
  G.condWords.pw_in = (S, X) => { const e = where("pw_audrey", S, X); return !!e && e.map === HOUSE; };
  G.condWords.pw_open = (S, X) => G.condWords.pw_in(S, X) && !!F(S).pw_aud_met;
  const TERMS = ["pw_dcday", "pw_crewday", "pw_work", "pw_early", "pw_off", "pw_awake", "pw_atwork", "pw_gatewin", "pw_next", "pw_coda", "pw_market", "pw_cans", "pw_pickday", "pw_term", "pw_in", "pw_open"];
  const regT = () => { if (L() && L().addTimeTerm && !regT.done) { for (const t of TERMS) L().addTimeTerm(t); regT.done = 1; } };
  regT(); on("boot", regT);
  // Audrey tells people the time: "seven-oh-four", "ten-fifteen", "seven o'clock"
  const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const TENS = ["", "", "twenty", "thirty", "forty", "fifty"];
  const spoken = (X, c) => {
    c = c || clk(X); const h = ONES[c.h % 12 || 12], m = c.mi;
    if (m === 0) return h + " o'clock";
    if (m < 10) return h + "-oh-" + ONES[m];
    if (m < 20) return h + "-" + ONES[m];
    return h + "-" + TENS[Math.floor(m / 10)] + (m % 10 ? "-" + ONES[m % 10] : "");
  };
  G.textTokens = G.textTokens || {};
  G.textTokens.pw_clock = (S, X, c) => spoken(X, c);
  G.textTokens.pw_Clock = (S, X, c) => { const s = spoken(X, c); return s[0].toUpperCase() + s.slice(1); };

  // ===========================================================================
  // Looks, people, quest, shop
  // ===========================================================================
  Object.assign(G.looks, {
    pw_audrey: { hair: "#6a4a3a", skin: "#a8724e", shirt: "#4a5a7a", pants: "#2a2a34", style: "bun", acc: ["glasses"] },
    pw_rigo: { hair: "#2a1e16", skin: "#c08a62", shirt: "#e86a1a", pants: "#3a4258", style: "cap" },
    pw_crew: { hair: "#3a2a1a", skin: "#b88058", shirt: "#d8c048", pants: "#3a3e48", style: "cap" },
    pw_crew2: { hair: "#1a1410", skin: "#8a5a3e", shirt: "#e86a1a", pants: "#2a2e38", style: "cap" },
    pw_crew3: { hair: "#5a4030", skin: "#e0b08a", shirt: "#7a8a96", pants: "#3a3428", style: "cap" },
    pw_walker: { hair: "#c8c0b0", skin: "#efcfb2", shirt: "#3a6a5a", pants: "#2a2a30", style: "short" },
    pw_kid: { hair: "#1a1410", skin: "#8a5a3e", shirt: "#c84a3a", pants: "#2a3a5a", style: "short", small: true },
    pw_kid2: { hair: "#8a5a2a", skin: "#f0caa8", shirt: "#3a7ab0", pants: "#4a4a52", style: "long", small: true },
    pw_dpw: { hair: "#2a1a10", skin: "#9a6848", shirt: "#d8e040", pants: "#2a3a4a", style: "cap" },
  });
  for (const [n, l] of [["Audrey", "pw_audrey"], ["Rigo", "pw_rigo"]]) if (!G.portraits[n]) G.portraits[n] = l;
  G.quests.qpw_wall = { name: "Party Wall", region: "Washington", giver: "Audrey Whitfield",
    desc: "On Capitol Hill, the house next to Audrey Whitfield's is getting two new floors. She says the crack in the wall they share is opening.", reward: "Coffee at seven" };
  G.shops.pw_market = ["coffee", "energy_drink", "first_aid", "smelling_coffee"];

  // Audrey Whitfield, 52. Budget analyst, "fourth floor". Lives alone; has had the house since before the earthquake.
  const RAINY = "rain,drizzle,sleet,snow";
  G.people.pw_audrey = { name: "Audrey", look: "pw_audrey", talk: "pw_aud_talk", sleepTalk: null, sched: [
    { act: "3-", map: BLOCK, at: "fence", face: "right", gesture: "carry", cond: "pw_coda" },
    { act: "3-", map: HOUSE, at: "aud", face: "right", cond: "pw_active&pw_awake" },
    { act: "3-", map: BLOCK, at: "gate", face: "down", gesture: "hold:umbrella", weather: RAINY, cond: "pw_gatewin&!pw_active" },
    { act: "3-", map: BLOCK, at: "gate", face: "down", gesture: "hold:cup", cond: "pw_gatewin&!pw_active" },
    { act: "3-", map: HOUSE, at: "aud", face: "right", cond: "pw_awake" },
  ] };
  // Rigo, the crew's foreman. Six men. Can't make noise before seven, so he's early and quiet.
  G.people.pw_rigo = { name: "Rigo", look: "pw_rigo", talk: "pw_rigo_talk", sched: [
    { act: "3-", map: BLOCK, at: "rigo_early", face: "left", gesture: "hold:cup", cond: "pw_early" },
    { act: "3-", map: SITE, at: "rigo_in", face: "down", weather: "storm,blizzard,whiteout", cond: "pw_work" },
    { act: "3-", map: BLOCK, at: "rigo", face: "left", cond: "pw_work" },
  ] };

  // ===========================================================================
  // MAP: pw_block (44 x 20). The alley (rows 1-2), back fences, the north row (Audrey's, the pop-up, neighbors, the
  // corner market), the street, the south row seen roof-on with its stoops, the cross street on the east.
  // ===========================================================================
  const HOUSES = [
    { x: 2, id: "h1", door: 4 }, { x: 7, id: "h2", door: 9 }, { x: 12, id: "aud", door: 14 }, { x: 17, id: "pop", door: 19 },
    { x: 22, id: "h5", door: 24 }, { x: 27, id: "h6", door: 29 },
  ];
  const MKT = { x: 32, w: 6, door: 35 };
  const B = Grid(44, 20, '"');
  B.rect(0, 0, 44, 1, "T"); B.rect(0, 19, 44, 1, "T"); B.rect(43, 0, 1, 20, "T");
  for (let y = 0; y < 20; y++) if (y < 9 || y > 14) B.set(0, y, "T");
  B.rect(1, 1, 42, 2, "=");                                         // the alley
  B.rect(39, 1, 3, 18, "=");                                        // the cross street
  B.rect(2, 3, 36, 1, "f");                                         // back-yard fences
  for (const h of HOUSES) {
    B.rect(h.x, 4, 5, 2, "R");
    for (let i = 0; i < 5; i++) { B.set(h.x + i, 6, i === 0 || i === 4 ? "#" : "W"); B.set(h.x + i, 7, i === 0 || i === 4 ? "#" : "W"); }
    B.set(h.door, 7, "#");                                          // the door is drawn; only Audrey's is a door tile
    for (let i = 0; i < 5; i++) B.set(h.x + i, 8, "f");             // front-yard railings, a gap at the walk
    B.set(h.door, 8, '"');
  }
  for (let x = 18; x <= 20; x++) { B.set(x, 6, "#"); B.set(x, 7, "#"); }   // the pop-up's windows are boarded (no glow)
  B.set(14, 7, "D");                                                // Audrey's door
  B.set(19, 8, "D");                                                // the gate in the pop-up's construction fence
  B.rect(MKT.x, 4, MKT.w, 2, "R");
  for (let i = 0; i < MKT.w; i++) { B.set(MKT.x + i, 6, i === 0 || i === MKT.w - 1 ? "#" : "W"); B.set(MKT.x + i, 7, i === 0 || i === MKT.w - 1 ? "#" : "W"); }
  B.set(MKT.door, 7, "#");
  B.rect(0, 11, 42, 2, "=");                                        // the street
  for (const x of [3, 11, 26, 31]) B.set(x, 10, "T");
  for (const x of [7, 16, 22, 36]) B.set(x, 10, "L");
  for (const x of [5, 14, 24, 33]) B.set(x, 13, "T");
  for (const x of [9, 19, 29]) B.set(x, 13, "L");
  for (const [x, y] of [[5, 11], [6, 11], [20, 11], [21, 11], [27, 11], [28, 11], [11, 12], [12, 12], [33, 12], [34, 12]]) B.set(x, y, "C");
  B.rect(1, 15, 37, 1, "f");                                        // the south row's stoop railings
  const SOUTH = [1, 7, 13, 19, 25, 31];
  for (const x of SOUTH) B.set(x + 3, 15, '"');
  B.rect(1, 16, 37, 3, "R");                                        // the south row, roofs (its fronts face the street, under the eaves)
  B.set(18, 2, "C"); B.set(19, 2, "C");                             // the dumpster behind the pop-up
  const BW = B.rows();
  G.maps[BLOCK] = {
    name: "Capitol Hill", music: "city", tiles: BW, entry: [2, 9], region: "dc",
    markers: { entry: [2, 9], gate: [14, 8], fence: [18, 9], rigo: [20, 9], rigo_early: [21, 10], site_gate: [19, 9], aud_door: [14, 8], market: [35, 8] },
    amb: { early: "birds:0.4+traffic:0.25", morning: "birds:0.3+traffic:0.35", afternoon: "traffic:0.35", evening: "traffic:0.3", night: "traffic:0.15+crickets:0.15", late: "quiet" },
    npcs: [
      { id: "pw_crew_a", x: 17, y: 9, look: "pw_crew", dir: "up", talk: "pw_crew_talk", idle: "work", cond: "pw_work&!weather:storm,blizzard,whiteout" },
      { id: "pw_walker", x: 30, y: 9, look: "pw_walker", dir: "left", talk: "pw_walker_talk", hour: "6-8,18-21", idle: "pace:5" },
      { id: "pw_kid_a", x: 10, y: 14, look: "pw_kid", dir: "right", talk: "pw_kid_talk", hour: "7-8", cond: "pw_term&!weather:blizzard,whiteout", idle: "pace:6" },
      { id: "pw_kid_b", x: 11, y: 14, look: "pw_kid2", dir: "right", talk: "pw_kid_talk", hour: "7-8", cond: "pw_term&!weather:blizzard,whiteout", idle: "pace:6" },
      { id: "pw_dpw", x: 9, y: 1, look: "pw_dpw", dir: "right", talk: "pw_dpw_talk", hour: "6-9", cond: "pw_pickday", idle: "pace:10" },
    ],
    events: [
      // the two-hander at seven: walking up the sidewalk past the fence while both of them are out
      ...[15, 16, 17].map((x) => ({ x, y: 9, on: "step", script: "pw_ring", cond: "act==3&!pw_started&here:pw_audrey&here:pw_rigo" })),
      { x: 18, y: 8, on: "act", script: "pw_permit" }, { x: 20, y: 8, on: "act", script: "pw_permit" },
      { x: 17, y: 8, on: "act", script: "pw_fence" }, { x: 21, y: 8, on: "act", script: "pw_fence" },
      { x: MKT.door, y: 7, on: "act", script: "pw_market" },
      { x: 4, y: 7, on: "act", script: "pw_door_h1" }, { x: 9, y: 7, on: "act", script: "pw_door_h2" },
      { x: 24, y: 7, on: "act", script: "pw_door_h5" }, { x: 29, y: 7, on: "act", script: "pw_door_h6" },
      { x: 18, y: 2, on: "act", script: "pw_dumpster" }, { x: 19, y: 2, on: "act", script: "pw_dumpster" },
      { x: 20, y: 11, on: "act", script: "pw_truck" }, { x: 21, y: 11, on: "act", script: "pw_truck" },
    ],
    warps: [
      { x: 14, y: 7, to: HOUSE, at: "entry", closed: { cond: "!pw_open", knock: "pw_knock", prompt: "Audrey's door. Dark green, a brass knocker, a doorbell with tape over it." } },
      { x: 19, y: 8, to: SITE, at: "entry", closed: { cond: "!pw_work", script: "pw_site_shut" } },
      ...[9, 10, 11, 12, 13, 14].map((y) => ({ x: 0, y, to: "dc_city", x2: 30, y2: 9 })),
    ],
    props: [
      ...HOUSES.filter((h) => h.id !== "pop").map((h) => ({ x: h.door + 1, y: 7, t: "porchlight", lit: true, nudge: [-6, -4], cond: "sunalt<0" })),
      { x: 18, y: 8, t: "coffee", cond: "pw_coda", nudge: [0, -6] },
      { x: 14, y: 9, t: "newspaper", cond: "pw_off&hour<10" },
    ],
    lights: [
      { id: "pw_work_a", x: 19, y: 7, r: 60, color: "#f4f0d8", cond: "pw_work" },
      { id: "pw_work_b", x: 19, y: 3, r: 44, color: "#f4f0d8", cond: "pw_work" },
      { id: "pw_market_l", x: 35, y: 8, r: 40, color: "#e8f4ff", cond: "pw_market" },
      { id: "pw_lamp_a", x: 7, y: 10, r: 46 }, { id: "pw_lamp_b", x: 16, y: 10, r: 46 }, { id: "pw_lamp_c", x: 22, y: 10, r: 46 }, { id: "pw_lamp_d", x: 36, y: 10, r: 46 },
      { id: "pw_lamp_e", x: 9, y: 13, r: 46 }, { id: "pw_lamp_f", x: 19, y: 13, r: 46 }, { id: "pw_lamp_g", x: 29, y: 13, r: 46 },
    ],
  };

  // ===========================================================================
  // MAP: pw_house (16 x 10). The back room (kitchen), the stairs up the west party wall, the front room. The east wall is
  // the party wall with the pop-up; the gauge is low on it at 15,7, where the sofa used to stand.
  // ===========================================================================
  const H = Grid(16, 10, "-");
  H.rect(1, 1, 14, 8, "_");
  H.set(9, 1, "q"); H.set(10, 1, "u"); H.set(11, 1, "o"); H.set(12, 1, "k");
  H.rect(4, 2, 2, 1, "j");                                           // the kitchen table
  for (let x = 2; x <= 6; x++) H.set(x, 4, "-"); for (let x = 10; x <= 14; x++) H.set(x, 4, "-");
  for (let y = 3; y <= 6; y++) H.set(1, y, "X");                     // the stairs, up along the west wall
  H.set(10, 6, "h"); H.set(11, 6, "h");                              // the sofa, pulled out from the east wall
  H.rect(6, 6, 3, 2, "r");                                           // the rug
  H.set(12, 5, "k"); H.set(13, 5, "k"); H.set(14, 5, "p");           // books, a plant
  H.set(3, 8, "K"); H.set(4, 8, "K");                                // her desk under the front window
  H.set(8, 9, "D");
  G.maps[HOUSE] = {
    name: "Audrey's House", music: "home", tiles: H.rows(), entry: [8, 8], region: "dc",
    markers: { entry: [8, 8], aud: [12, 8], gauge: [14, 7], stair: [2, 5], doormat: [8, 8] },
    amb: { any: "traffic:0.12" },
    lights: [{ id: "pw_lamp_in", x: 9, y: 6, r: 50, color: "#ffc878" }],
    npcs: [],
    events: [
      { x: 8, y: 8, on: "step", script: "pw_in_first", cond: "!pw_in_seen" },
      // L2: to the front door with her after the withdrawal (Rigo at the doormat, or the note on the fence)
      { x: 7, y: 8, area: [7, 8, 9, 8], on: "step", script: "pw_l_door", cond: "pw_withdrawn&!pw_l_door&!pw_done&here:pw_audrey" },
      { x: 14, y: 7, on: "act", script: "pw_gauge" }, { x: 14, y: 8, on: "act", script: "pw_gauge" },
      ...[3, 4, 5, 6].map((y) => ({ x: 1, y, on: "act", script: "pw_stair" })),
      { x: 3, y: 8, on: "act", script: "pw_desk" }, { x: 4, y: 8, on: "act", script: "pw_desk" },
      { x: 12, y: 5, on: "act", script: "pw_books" }, { x: 13, y: 5, on: "act", script: "pw_books" },
      { x: 10, y: 6, on: "act", script: "pw_sofa" }, { x: 11, y: 6, on: "act", script: "pw_sofa" },
      { x: 10, y: 1, on: "act", script: "pw_kitchen" }, { x: 11, y: 1, on: "act", script: "pw_kitchen" },
    ],
    warps: [{ x: 8, y: 9, to: BLOCK, at: "aud_door" }],
  };

  // ===========================================================================
  // MAP: pw_site (16 x 10). The pop-up's shell: gutted to the joists, the two party walls in bare brick, steel posts,
  // a ladder to the new floors, the generator. Open in crew hours only.
  // ===========================================================================
  const P = Grid(16, 10, "-");
  P.rect(1, 1, 14, 8, "_");
  P.set(2, 1, "k"); P.set(3, 1, "k"); P.set(4, 1, "k");              // lumber
  P.set(12, 1, "X");                                                 // the ladder up
  P.set(5, 4, "a"); P.set(10, 4, "a"); P.set(5, 7, "a"); P.set(10, 7, "a");   // temporary posts
  P.set(14, 8, "E");                                                 // the generator
  P.set(8, 9, "D");
  G.maps[SITE] = {
    name: "Next Door (the Job)", music: "city", tiles: P.rows(), entry: [8, 8], region: "dc",
    markers: { entry: [8, 8], rigo_in: [7, 6], drill: [1, 4] },
    amb: { any: "hum60:0.3+wind:0.15" },
    lights: [{ id: "pw_site_l", x: 8, y: 4, r: 70, color: "#f4f0d8" }],
    npcs: [
      { id: "pw_crew_drill", x: 1, y: 4, look: "pw_crew2", dir: "left", talk: "pw_crew_talk", idle: "work", cond: "pw_work" },
      { id: "pw_crew_b", x: 8, y: 2, look: "pw_crew3", dir: "up", talk: "pw_crew_talk", idle: "work", cond: "pw_work" },
      { id: "pw_crew_c", x: 12, y: 6, look: "pw_crew", dir: "left", talk: "pw_crew_talk", idle: "sweep", cond: "pw_work" },
    ],
    events: [
      { x: 8, y: 8, on: "step", script: "pw_site_in", cond: "!pw_site_seen" },
      { x: 5, y: 4, on: "act", script: "pw_drawings" },
      { x: 12, y: 1, on: "act", script: "pw_ladder" },
      { x: 14, y: 8, on: "act", script: "pw_generator" },
      ...[2, 3, 5, 6].map((y) => ({ x: 1, y, on: "act", script: "pw_their_wall" })),
    ],
    warps: [{ x: 8, y: 9, to: BLOCK, at: "site_gate" }],
  };
  Object.assign(G.places, {
    [HOUSE]: Object.assign({}, G.places[HOUSE] || {}, { windows: true }),
    [SITE]: Object.assign({}, G.places[SITE] || {}, { windows: true }),
  });

  // dc_city: the bus stop on the east side of the square (the one push this package makes)
  addEventAt("dc_city", { x: 30, y: 10, on: "act", script: "pw_bus", cond: "act>=3" });

  // ===========================================================================
  // Getting there, the block
  // ===========================================================================
  // mid-quest on a workday she goes in at ten: if Orion is in her front room then, she says so and sees him out
  Object.assign(G.scripts, {
    pw_leaving: [
      A("It's ten. I told them ten."),
      ...N("She takes her bag off the newel post and holds the door."),
      A("I'm back at half past five. The crack will still be there. Apparently it always was."),
      ["warp", BLOCK, "aud_door"],
    ],
  });
  on("tick", (X) => {
    if (!X || X.MID !== HOUSE || X.busy || !X.S || !X.layers || X.layers.length !== 1 || X.layers[0] !== X.field) return;
    const m = mins(X); if (m < 596 || m >= 600) return;
    const S = X.S, day = dayNum(X);
    if (!G.condWords.pw_active(S) || G.condWords.pw_off(S, X) || !G.condWords.pw_in(S, X)) return;
    S.counters = S.counters || {}; if (S.counters.pw_left_day === day) return;
    S.counters.pw_left_day = day;
    X.runScriptId("pw_leaving");
  });
  const toBlock = ["warp", BLOCK, "entry"];
  Object.assign(G.scripts, {
    pw_bus: [
      ...N("A bus stop. On the pole, the routes east, past the Capitol and up the hill."),
      CH("Capitol Hill?", [
        ["Take the bus", [["card", "East past the Capitol and up the hill.\nOff at a corner market."], toBlock, call("pw_arrive")]],
        ["Walk", [["card", "East, the long way round the Capitol grounds.\nHalf an hour and change."], toBlock, call("pw_arrive")]],
        ["Not now", []],
      ]),
    ],
    pw_arrive: [
      IF("!pw_seen", [
        IF("sunalt<0", [...N("Capitol Hill, a few streets from Eastern Market. Two rows of brick rowhouses face each other across a narrow street, porch lights on, a tree in every square of dirt along the curb.")],
          [...N("Capitol Hill, a few streets from Eastern Market. Two rows of brick rowhouses face each other across a narrow street: painted doors, iron railings, a tree in every square of dirt along the curb.")]),
        ...N("Halfway down the near side, one house is a shell behind a chain-link fence, with two new stories of raw framing on top."),
        IF("pw_work", [...N("A generator runs. Inside the shell, somebody is drilling.")]),
        set("pw_seen"),
      ]),
    ],
    pw_site_shut: [
      IF("hour>=19|hour<7", [...N("The gate in the chain-link is chained and padlocked. Behind it the shell is dark. A sign zip-tied to the fence: NO TRESPASSING.")],
        [...N("The gate in the chain-link is chained and padlocked, and nobody's working.")]),
    ],
    pw_permit: [
      ...N("Zip-tied to the fence in a plastic sleeve: the building permit. ALTERATION AND ADDITION: TWO STORIES. An owner's name that is a company's name, and the work hours: MON-SAT 7:00 AM TO 7:00 PM. NO WORK ON SUNDAYS OR LEGAL HOLIDAYS."),
      IF("pw_fence_note", [...N("Taped beside it, a sheet of printer paper in capitals, signed A. WHITFIELD, NEXT DOOR.")]),
      IF("!pw_work&!pw_crewday", [IF("wd:sun", [], [...N("Today's one of them.")])]),
    ],
    pw_fence: [
      ...N("Behind the chain-link, the old front wall of a two-story rowhouse with its windows boarded, and on top of it two new stories of framing and steel."),
      IF("pw_work", [...N("Through a tear in the green mesh, a man in a hard hat carries a sheet of plywood across a floor of bare joists.")]),
      IF("party:cal&!pw_cal_pop", [say("Cal", "That's a lot of house on a little house."), set("pw_cal_pop")]),
    ],
    pw_dumpster: [...N("A roll-off dumpster in the alley, full to the top with old lath and plaster. A plywood chute comes down into it from the back of the shell.")],
    pw_truck: [
      IF("pw_work|pw_early", [...N("A white pickup with a steel toolbox across the bed. On the dash, a hard hat, a coffee cup and a stack of drawings held down with a tape measure.")],
        [...N("A parking space with a cone in it.")]),
    ],
    pw_door_h1: [...N("A yellow-painted rowhouse. A bicycle locked to the railing, and a sign in the door's glass: NO MENUS PLEASE.")],
    pw_door_h2: [
      IF("holiday:christmas", [...N("A red rowhouse with a wreath on the door.")], [...N("A red rowhouse with a boot scraper by the step, shaped like a hedgehog.")]),
    ],
    pw_door_h5: [...N("A blue-gray rowhouse. Its side of the shell next door is covered in plastic sheeting, taped at the seams.")],
    pw_door_h6: [...N("A red rowhouse with a FOR RENT sign in the upstairs window. The phone number has been crossed out and written in again, by hand.")],
    pw_market: [
      IF("pw_market", [
        IF("pw_need_tool&!pw_t_stair&!pw_gapper", [
          ...N("The corner market. Coffee, lottery, bread, a cooler of beer. By the register, a rack of car things: wiper fluid, fuses, and a spark-plug gapper on a card, the round kind with a ramp around the edge marked in thousandths."),
          O("Just this."),
          say("Clerk", "Two dollars."),
          IF("gold>=2", [["gold", -2]], [say("Clerk", "You're good. Bring it next time.")]),
          set("pw_gapper"),
          note("Back to Audrey's stair wall."),
        ], [
          ...N("The corner market. Coffee, lottery, bread, a cooler of beer, and a man behind the counter who nods without looking up."),
          ["shop", "pw_market"],
        ]),
      ], [...N("The corner market is shut, its grille down. OPEN 7 AM - 11 PM.")]),
    ],
    pw_walker_talk: [say("Dog walker", "He's not friendly. He's just loud.")],
    pw_kid_talk: [say("Kid", "We're gonna be late.")],
    pw_dpw_talk: [say("Sanitation", "Lids down, cans out by six. Nobody does either.")],
    pw_crew_talk: [
      IF("pw_done", [IF("pw_coda", [say("Crew", "She brought coffee.")], [say("Crew", "We're good. Rigo told us.")])], [
        IF("pw_started", [say("Crew", "Talk to Rigo.")], [say("Crew", "Hard hat past the fence, okay?")]),
      ]),
    ],
  });

  // ===========================================================================
  // The hook: three ways in
  // ===========================================================================
  const START_A = "Audrey Whitfield says the crack in the wall she shares with the house next door has opened two and a half millimeters since a crew started building two floors on top of it. The developer's engineer put a crack gauge across it. She has complained to the city, and if the job is stopped, the foreman's crew of six is out of work.";
  const invite = [
    A("What do you do?"),
    O("Instruments. I'm a technician."),
    A("Then come and look at it. Never mind your shoes. There's been brick dust on everything on this street since they started."),
    IF("!pw_off&hour<10", [A("I'll take the morning. I have more leave than I know what to do with.")]),
    set("pw_aud_met"),
  ];
  Object.assign(G.scripts, {
    pw_ring: [IF("here:pw_audrey&here:pw_rigo&!pw_started", [call("pw_hook2")])],
    // 1. Audrey at her gate and Rigo at the fence, in crew hours
    pw_hook2: [
      IF("sunalt<0", [...N("Under her porch light, a woman with her hair up in a bun stands at the gate of the house beside the fence, a mug in one hand. The work lights are on behind the chain-link, and at the fence gate a man in an orange vest and a hard hat is holding up both hands, palms out.")],
        [...N("At the gate of the house beside the fence, a woman with her hair up in a bun holds a mug of coffee. At the fence gate, a man in an orange vest and a hard hat is holding up both hands, palms out.")]),
      A("{pw_Clock}."),
      R("Thank you, Ms. Whitfield."),
      A("I'm only telling you what time it is."),
      R("Every morning she tells me what time it is."),
      ...N("She looks at you."),
      A("Are you the inspector?"),
      O("No."),
      A("You were looking at the wall."),
      call("pw_case"),
      R("Kaplan put that gauge up so nobody has to argue."),
      A("Then nobody has to argue."),
      R("If the city stops the job, I've got six guys home. Six."),
      A("I don't want anybody home. I want my wall."),
      O("Can I see the gauge?"),
      ...invite,
      set("pw_rigo_met"),
      ["quest", "qpw_wall", "start", START_A],
      set("pw_started"),
      IF("pw_in", [["warp", HOUSE, "entry"]], [note("Audrey's front room.")]),
    ],
    pw_case: [
      A("That house was two stories, like mine. They're putting two more on top of it, and they're drilling into the wall we share. There's a crack in it on my side, and it's opened two and a half millimeters since they started."),
      A("Their own engineer put a gauge across it. I read it every morning. I've filed with the city, and I'm on the agenda at the neighborhood commission."),
    ],
    // 2. Audrey alone: at her gate on a day off, or at her door
    pw_hook_a: [
      IF("!pw_crewday", [
        IF("wd:sun", [A("It's Sunday. Even they don't work Sundays.")], [A("It's a holiday. They're not allowed to work.")]),
      ], [IF("hour<7", [A("They're not allowed to start till seven. He's out there from twenty to, with his coffee.")], [
        IF("hour>=19", [IF("wd:sat", [A("They've gone home. Tomorrow's Sunday.")], [A("They've gone home. They'll be back at seven.")])]),
      ])]),
      A("You're not the inspector."),
      O("No. I was looking at the fence."),
      A("Everybody looks at the fence."),
      call("pw_case"),
      A("The foreman's a reasonable man. He's mentioned that his six men don't get paid if the city stops the job. More than once."),
      A("Six reasonable men can drill into my wall all day."),
      O("Can I see the gauge?"),
      ...invite,
      IF("!pw_started", [["quest", "qpw_wall", "start", START_A], set("pw_started")]),
    ],
    // 3. Rigo alone, while she's at work
    pw_hook_r: [
      IF("pw_early", [...N("A man in an orange vest stands by a white pickup with a cup of coffee, looking at the shell like he's counting something.")],
        [...N("A man in an orange vest and a hard hat at the fence gate, a clipboard under his arm.")]),
      IF("pw_early", [R("Morning. We can't start till seven. So I drink this.")], [R("Can't come past the fence without a hat.")]),
      O("What are you building?"),
      R("Two floors on a two-floor house. Steel goes on that wall, so we drill anchors."),
      R("The lady next door says we're cracking her wall. Her side. She's filed with the city."),
      R("If they stop the job, my guys don't work. Six guys."),
      IF("pw_atwork", [R("She's at work. She leaves a note on her door for the inspector.")], [R("She's home. Knock, she'll tell you.")]),
      ...N("He points at the green door beside the fence."),
      set("pw_rigo_met"),
      IF("pw_atwork", [note("The note on Audrey's door.")], [note("Audrey's door, beside the fence.")]),
    ],
    pw_note: [
      ...N("A card in the door's glass, in careful capitals: FOR THE CITY: HOME AFTER 5:30 P.M. THE CRACK IS IN THE FRONT ROOM. KNOCK, THE BELL IS OFF."),
      IF("act==3&!pw_started", [
        IF("pw_rigo_met", [["quest", "qpw_wall", "start", "Audrey Whitfield, next door to a house getting two new floors, says the crack in the wall they share is opening. Her note says she's home after half past five. The foreman next door has six men who stop working if the city stops the job."]],
          [["quest", "qpw_wall", "start", "Audrey Whitfield lives next door to a house getting two new floors. A note on her door, for the city, says there's a crack in her front room and she's home after half past five."]]),
        set("pw_started"),
        note("Audrey, after half past five."),
      ]),
    ],
    // her door: in, asleep, at work, or right there at the gate
    pw_knock: [
      IF("pw_in", [
        IF("pw_aud_met", [], [
          ...N("You knock. A chain, a lock, and a woman in reading glasses opens the door a hand's width."),
          IF("act==3|pw_started", [
            IF("pw_rigo_met", [A("Rigo sent you. He waves at people and points at my door. Are you the inspector?"), O("No."), call("pw_case")], [call("pw_hook_a")]),
            IF("!pw_aud_met", [...invite]),
            IF("!pw_started", [["quest", "qpw_wall", "start", START_A], set("pw_started")]),
            ["warp", HOUSE, "entry"],
          ], [A("Can I help you?"), O("Sorry. Wrong house."), A("It's all right. They all look the same from the street.")]),
        ]),
      ], [
        IF("pw_atwork", [call("pw_note")], [
          IF("here:pw_audrey", [IF("pw_aud_met", [...N("Nobody answers. Behind you, Audrey turns around.")], [...N("Nobody answers. Behind you, the woman at the gate turns around.")]), A("That's my door. I'm out here.")], [
            ...N("You knock. Upstairs, a light. After a while the mail slot opens, and a voice comes through at about knee height."),
            A("It's {pw_clock}. Come back at a reasonable hour."),
            ...N("The slot snaps shut."),
          ]),
        ]),
      ]),
    ],
  });

  // ===========================================================================
  // Inside: the gauge, the checks, the turn, the withdrawal
  // ===========================================================================
  const CHECK = (flag) => [set(flag), ["counter", "pw_checks", 1], IF("count:pw_checks>=2&!pw_turned", [call("pw_turn")], [IF("!pw_turned", [note("One more.")])])];
  const STEP_READ = "Square-on, the gauge reads zero: the crack hasn't moved since the engineer put it there. From standing height the gap between the plates puts the crosshair two and a half squares low. Make it sure, any two ways: the drill next door (crew hours), the paint in the crack, the far wall.";
  Object.assign(G.scripts, {
    pw_in_first: [
      set("pw_in_seen"),
      ...N("A front room in a rowhouse: a rug, a desk under the front window, books, a sofa standing out in the middle of the floor where nobody would put a sofa. Stairs run up the left-hand wall. At the back, a kitchen."),
      IF("pw_work", [...N("Through the right-hand wall, the hammer drill next door comes and goes.")]),
    ],
    pw_gauge: [
      IF("!here:pw_audrey", [call("pw_gauge_look")], [
        IF("pw_done", [call("pw_gauge_look")], [
          IF("!pw_read", [IF("pw_l_look", [call("pw_l_kneel")], [call("pw_read")])], [
            IF("!pw_turned", [
              IF("pw_work&!pw_t_hammer", [call("pw_hammer")], [
                IF("!pw_t_paint", [call("pw_paint")], [
                  ...N("The red cross, on zero."),
                  IF("!pw_t_hammer", [IF("!pw_crewday", [A("They're off today. That's the one good thing about the job: I know when it's not happening.")], [IF("hour<7", [A("The drill starts at seven. Not one minute before. I've checked.")], [A("They stop at seven. You'll have to take my word for the noise.")])])]),
                  IF("!pw_t_stair", [note("The far wall: Audrey's stairs.")]),
                ]),
              ]),
            ], [IF("pw_l_door&!pw_done", [call("pw_tape")], [call("pw_gauge_look")])]),
          ]),
        ]),
      ]),
    ],
    pw_gauge_look: [
      ...N("Low on the right-hand wall, a hand above the baseboard: a diagonal crack in the plaster, and screwed across it the crack gauge. A red crosshair over a millimeter grid. CRACK MONITOR 2. J. KAPLAN, P.E. READ SQUARE-ON."),
      IF("pw_done", [...N("On the floor under it, a strip of masking tape, and on the tape in marker: KNEEL.")]),
    ],
    pw_read: [
      ...N("Low on the right-hand wall, a hand above the baseboard, where the sofa used to stand: a crack running up the plaster on a slant, and across it the gauge. Two clear plastic plates, one over the other, each screwed to the wall on its own side of the crack. The bottom plate has a millimeter grid. The top one has a red crosshair."),
      ...N("A label: CRACK MONITOR 2. J. KAPLAN, P.E. INSTALLED 9/14. READING AT INSTALL 0.0 / 0.0. READ SQUARE-ON."),
      A("That was zero. Look at it now."),
      ...N("She stands over it with her mug and looks down."),
      A("Two and a half."),
      ...N("You stand beside her and look down. The red cross sits two and a half squares down the grid from zero."),
      set("pw_l_look"),
      note("READ SQUARE-ON, says the label."),
    ],
    // L2 split: the second look at the gauge is the kneel
    pw_l_kneel: [
      ["pose", "player", "kneel"],
      ...N("You get down on one knee, then lower, until your eye is level with the plates."),
      ...N("Square-on, the cross sits dead on zero."),
      O("Zero."),
      A("It's two and a half."),
      ["pose", "player", "stand"],
      O("From up here it's two and a half."),
      ["pose", "player", "kneel"],
      O("From down here it's zero."),
      ["pose", "player", "stand"],
      O("There's a gap between the plates. Look down at it from up there and you see the cross against a bit of grid that isn't behind it."),
      A("It says that on the label."),
      O("It does."),
      A("I thought it meant don't read it crooked."),
      O("It means kneel."),
      ...N("She hands you her mug and gets down, one knee and then the other, and looks."),
      A("Well. That's zero."),
      A("It's zero from down there. From up here it's two and a half, and I live up here."),
      O("I want to be sure before I say it's nothing. If they were opening it, it would show more than one way. Whether the drill moves it. What's inside the crack. Your other wall."),
      set("pw_read"),
      Q("step", STEP_READ),
      note("Any two: the drill, the paint, the far wall."),
    ],
    // (a) the hammer test: crew hours only
    pw_hammer: [
      ...N("Through the wall, the hammer drill starts up: a hard, fast knocking you feel in the floorboards."),
      ...N("You open the vibration app you use on pump mounts at work and hold the phone flat on the plaster, a hand above the gauge. The trace jumps on every blow."),
      ["pose", "player", "kneel"],
      ...N("You kneel to the gauge with the phone still against the wall. The red cross sits on zero and stays there."),
      ["pose", "player", "stand"],
      O("It shakes your wall. It doesn't open your crack."),
      A("It's shaking my wall."),
      O("Yes."),
      A("That's a separate complaint."),
      ...CHECK("pw_t_hammer"),
    ],
    // (b) the paint: any hour
    pw_paint: [
      ...N("You turn on the phone's flashlight and lay it flat against the wall so the light rakes along the plaster."),
      ...N("The crack's edges are rounded over with paint, the same pale blue as the room, and the paint goes down inside as far as the light reaches."),
      O("When did you paint this room?"),
      A("After the earthquake. The spring after. I had painters do the whole house. It cracked the Washington Monument, and it cracked the tile in my bathroom."),
      O("It was open when you painted. If it had opened since, there'd be a raw edge."),
      A("That was 2012."),
      O("Then the crack's older than the job next door."),
      A("The sofa's been against that wall since the painters left. Their engineer had me pull it out so he could put the gauge up. I'd never seen that crack in my life."),
      O("It was behind the sofa."),
      A("It was behind the sofa."),
      ...CHECK("pw_t_paint"),
    ],
    // (c) the stair wall: the other party wall, away from the job
    pw_stair: [
      IF("pw_t_stair|!pw_read|!here:pw_audrey|pw_done", [
        IF("pw_t_stair", [...N("The stairs. On the wall, the framed print, straight now, over a crack the same width as the one by the gauge.")],
          [...N("The stairs go up along the left-hand wall, which she shares with the neighbor on the other side. Framed prints climb with them: the Capitol in snow, a map of the city from before there was much of one.")]),
      ], [
        IF("!pw_stair_found", [
          O("That wall's shared too? With the other side?"),
          A("With a man who's lived there since before me and has never drilled a hole in anything."),
          ...N("Three steps up, a framed print hangs a little crooked. You lift it off its nail. Behind it, a crack runs up the plaster on the same slant as the one by the gauge."),
          A("I go up and down these stairs every day."),
          set("pw_stair_found"),
        ]),
        IF("party:cal", [
          say("Cal", "Hang on."),
          ...N("Cal takes a set of feeler gauges out of his jacket pocket, a fan of thin steel leaves on a pin, and thumbs out one leaf."),
          say("Cal", "I carry them. Don't ask."),
          ...N("Twenty thousandths slides into the stair crack. Twenty-five won't. He takes them down to the gauge and tries the same two: twenty goes, twenty-five won't."),
          say("Cal", "Same crack. Both sides of the house."),
          call("pw_stair_end"),
        ], [
          IF("pw_work", [
            ...N("You go out and find Rigo. He gets a set of feeler gauges from the toolbox on his truck and hands them over without asking what for."),
            ...N("Twenty thousandths slides into the stair crack. Twenty-five won't. At the gauge, the same: twenty goes, twenty-five won't."),
            call("pw_stair_end"),
          ], [
            IF("pw_gapper", [
              ...N("You run the gapper's ramped rim into the stair crack until it stops, a hair past twenty thousandths. At the gauge it stops at the same hair."),
              call("pw_stair_end"),
            ], [
              O("I need something to measure the width with."),
              A("I have a tape measure. I don't suppose that's it."),
              set("pw_need_tool"),
              note("A way to measure a crack's width. Rigo's truck in crew hours, or the corner market."),
            ]),
          ]),
        ]),
      ]),
    ],
    pw_stair_end: [
      O("Same width, same direction, on both party walls. The job's on one side of your house."),
      A("Nobody's building on that side."),
      O("No."),
      ...CHECK("pw_t_stair"),
    ],
    // 5. the turn
    pw_turn: [
      O("It reads zero, and it read zero the day they put it up. The crack's older than the job, and it hasn't moved since."),
      ...N("She looks at the gauge from where she's standing, which is still two and a half."),
      A("I wrote nine pages."),
      O("I'm sure they're good pages."),
      A("They're very good pages. There are exhibits."),
      W(900),
      A("Do you know what the worst part's going to be? He's going to be nice about it."),
      set("pw_turned"),
      Q("step", "Two checks agree: the crack is older than the job and hasn't moved. Audrey has to withdraw a complaint she wrote very well."),
      note("Audrey, at her desk."),
    ],
    // 6. the withdrawal
    pw_withdraw: [
      ...N("She sits at the desk under the front window and opens the complaint. Nine pages, exhibits A through F, and a photograph of the gauge taken from standing height.",
        "She opens a new message, types, and reads it out."),
      A("'I withdraw my complaint regarding the party wall at this address. The crack predates the work. A. Whitfield.'"),
      A("That's it?"),
      O("That's it."),
      A("It's three lines. I've written longer emails about the coffee machine."),
      IF("party:nadia", [say("Nadia", "Short ones get read.")]),
      ...N("She adds a sentence, reads it, deletes it, and sends the three lines."),
      set("pw_withdrawn"),
      IF("pw_work|pw_early", [note("She's going to the front door. Rigo's across the fence.")], [note("She's going to the front door, to put a note on the fence.")]),
    ],
    // L2 split: you go to the front door with her (pw_l_door, a step by the doormat), then back to the gauge for the tape
    pw_l_door: [
      set("pw_l_door"),
      ["move", "player", "to:9,7", { face: "down" }],
      IF("pw_work|pw_early", [call("pw_tell_rigo")], [call("pw_fence_note")]),
      note("Back to the gauge."),
    ],
    pw_l_next: [IF("!pw_l_door", [call("pw_l_door")], [call("pw_tape")])],
    pw_tell_rigo: [
      ...N("She goes to the front door, opens it, and calls across the fence."),
      A("Rigo. Have you got a minute?"),
      ["spawn", "pw_rigo_in", "pw_rigo", 8, 8, "up"],
      ...N("He comes as far as the doormat with his hard hat in his hands, looks at the gauge, and then at her."),
      IF("pw_t_paint", [A("It's zero. You have to read it on your knees. I've been reading it standing up. The crack's older than my paint. I've withdrawn the complaint.")],
        [A("It's zero. You have to read it on your knees. I've been reading it standing up. It's the same crack on my stairs, and nobody's building on that side. I've withdrawn the complaint.")]),
      W(900),
      R("Okay."),
      R("Okay. I'll tell the guys."),
      A("Tell them it's withdrawn."),
      R("Steel's next. It's loud."),
      A("What time?"),
      R("Seven."),
      A("Seven."),
      ...N("He puts his hat back on at the door, not before."),
      ["despawn", "pw_rigo_in"],
      set("pw_told"),
    ],
    pw_fence_note: [
      IF("wd:sun", [A("He's not out there. It's Sunday.")], [IF("pw_crewday", [IF("hour<7", [A("He's not here yet. They start at seven.")], [A("He's gone home. They stop at seven.")])], [A("He's not out there. It's a holiday.")])]),
      ...N("She writes on a sheet of printer paper in capitals, goes out with a roll of tape, and puts it up on the fence at his eye level, not hers. You can read it from her step: RIGO. IT'S ZERO. THE CRACK IS OLDER THAN YOUR JOB. COMPLAINT WITHDRAWN. —A. WHITFIELD, NEXT DOOR."),
      set("pw_fence_note"),
    ],
    pw_tape: [
      ...N("Back inside, she kneels, sticks a strip of masking tape on the floor under the gauge, and writes on it in marker: KNEEL."),
      IF("party:elise", [say("Elise", "Good label.")]),
      set("pw_done"), ["pw_mark"],
      Q("done", "Audrey had been reading the gauge standing up. Square-on it reads zero, and the crack is older than the job next door. She has withdrawn her complaint, and the crew keeps working. There's a strip of tape on her floor that says KNEEL."),
    ],
    // her talk: wherever she is
    pw_aud_talk: [
      IF("pw_coda", [A("{pw_Clock}. The tall ones are black. The short ones have milk. I didn't ask anybody.")], [
        IF("!pw_aud_met", [
          IF("act==3|pw_started", [IF("here:pw_rigo&!pw_started", [call("pw_hook2")], [call("pw_hook_a"), IF("pw_in", [["warp", HOUSE, "entry"]], [note("Audrey's front room.")])])],
            [A("I don't buy things on the sidewalk.")]),
        ], [
          IF("pw_done", [
            IF("pw_in", [A("From now on I read it on my knees.")], [A("It's zero. I kneel now.")]),
          ], [
            IF("!pw_in", [A("Come in. It's in the front room.")], [
              IF("pw_withdrawn", [call("pw_l_next")], [IF("pw_turned", [call("pw_withdraw")], [
                IF("!pw_read", [A("It's by the baseboard. Where the sofa was.")], [
                  IF("pw_need_tool&!pw_t_stair", [A("Rigo has a truck full of tools. And there's the market on the corner, if you're desperate.")],
                    [A("You said there was more than one way to know.")]),
                ]),
              ])]),
            ]),
          ]),
        ]),
      ]),
    ],
    pw_desk: [
      IF("pw_turned&!pw_withdrawn&here:pw_audrey", [call("pw_withdraw")], [
        IF("pw_withdrawn", [...N("Her laptop, shut. Beside it a roll of masking tape and a marker with the cap on.")],
          [...N("Her desk under the front window: a laptop, a printer, a stapler, and a mug of pens.")]),
      ]),
    ],
    pw_books: [...N("Two shelves of mysteries, a row of thick government paperbacks with a year on every spine, and a framed photograph of a much younger Audrey in a graduation gown with a lot of people who look like her.")],
    pw_sofa: [
      IF("pw_done", [...N("The sofa, still out in the middle of the room. She hasn't pushed it back. She'd have to move the tape.")],
        [...N("A sofa standing out in the middle of the floor, facing the right-hand wall, the way you'd pull up a chair to watch something.")]),
    ],
    pw_kitchen: [
      IF("pw_coda", [...N("On the counter, a sleeve of paper cups torn open, and the coffee maker's pot empty and rinsed.")],
        [...N("A narrow kitchen at the back: a kettle, a coffee maker with the pot half full, and a cookbook propped open against the backsplash, spattered.")]),
    ],
    // Rigo
    pw_rigo_talk: [
      IF("!pw_rigo_met&!pw_started", [IF("here:pw_audrey", [call("pw_hook2")], [call("pw_hook_r")])], [
        IF("pw_done", [
          IF("pw_coda", [R("Morning, Audrey."), ...N("He says it like he's been practicing it.")], [
            IF("pw_fence_note&!pw_told", [R("She left me a note on the fence. I kept it."), set("pw_told")], [R("Withdrawn. We're putting the steel in.")]),
          ]),
        ], [
          IF("pw_early", [R("Seven. Not before. I've got neighbors.")], [
            IF("pw_read&!pw_t_hammer", [R("You want the drill? It runs on and off till seven.")], [
              IF("pw_need_tool&!pw_t_stair", [R("Feelers? In the truck.")], [R("Kaplan's gauge. You read it?")]),
            ]),
          ]),
        ]),
      ]),
    ],
  });

  // ===========================================================================
  // The shell next door (crew hours)
  // ===========================================================================
  Object.assign(G.scripts, {
    pw_site_in: [
      set("pw_site_seen"),
      ...N("Inside, the house is gone. Joists, a plywood subfloor, temporary posts holding up what's left, and the two side walls in bare brick, a hundred and thirty years old, with new steel bolted to them. Somebody hands you a hard hat without a word."),
    ],
    pw_drawings: [...N("Drawings stapled to a post, curled from the damp. The title block: J. KAPLAN, P.E. STRUCTURAL. PARTY WALL MONITORING: TWO GAUGES, ADJACENT PROPERTIES, READ WEEKLY. Somebody has written next to it in pencil: (she reads it daily).")],
    pw_ladder: [...N("A ladder up through the joists to the new floors. A sign on it: HARNESS ABOVE THIS POINT. You stay below this point.")],
    pw_generator: [...N("The generator, chained to a post. A sticker on it says PROPERTY OF a rental company in Maryland.")],
    pw_their_wall: [
      IF("pw_work", [...N("The party wall from this side: old brick, soft and orange, with a row of new anchor bolts drilled in for a steel ledger. On the other side is Audrey's front room.")],
        [...N("The party wall from this side: old brick, with a row of new anchor bolts in it.")]),
    ],
  });

  // ===========================================================================
  // Barks and talks
  // ===========================================================================
  Object.assign(G.barks, {
    pw_rigo_a: { who: "pw_rigo", r: 3, lines: ["Hard hat past the fence.", "Chute's clear?"] },
    pw_rigo_b: { who: "pw_rigo", r: 3, cond: "pw_early", prio: 2, lines: ["Not till seven."] },
    pw_rigo_c: { who: "pw_rigo", r: 3, cond: "pw_coda", prio: 1, lines: ["Morning, Audrey.", "Tall ones are black."] },
    pw_aud_a: { who: "pw_audrey", r: 3, cond: "!pw_started", lines: ["Two and a half.", "That's my wall they're drilling."] },
    pw_aud_b: { who: "pw_audrey", r: 3, cond: "pw_done", lines: ["Kneel.", "Zero."] },
    pw_crew_a: { who: "pw_crew_a", r: 3, lines: ["Watch your head.", "Coming through."] },
    pw_crew_d: { who: "pw_crew_drill", r: 3, lines: ["Ear protection!", "Last one."] },
    pw_walker_a: { who: "pw_walker", r: 3, lines: ["Leave it. LEAVE it.", "Sorry. He's loud."] },
    pw_kid_a: { who: "pw_kid_a", r: 3, lines: ["We're gonna be late.", "Race you."] },
    pw_dpw_a: { who: "pw_dpw", r: 4, lines: ["Lid down!", "Recycling's blue."] },
  });
  Object.assign(G.talks, {
    pw_tk_square: { who: ["elise"], map: [HOUSE], act: "3-", prio: 1, cond: "pw_read", lines: [
      ["Elise", "Eye level with the scale, or you're reading the gap."],
      ["Elise", "I make first-years kneel at the bench for it. They think it's a punishment."],
    ] },
    pw_tk_crew: { who: ["cal", "nadia"], map: [BLOCK], act: "3-", prio: 1, cond: "pw_started", lines: [
      ["Cal", "Six guys. That's a small outfit. One stop-work order and they're doing bathrooms in Virginia till it's over."],
      ["Nadia", "She filed with the city and got herself on the commission's agenda. Two offices. Most people stop at one angry email."],
      ["Cal", "So she's good at it."],
      ["Nadia", "Very."],
      ["Cal", "That's worse."],
      ["Nadia", "That's how it's supposed to work."],
      ["Cal", "For her."],
    ] },
  });

  // ===========================================================================
  // Drawing. Presentation only: nothing here sets state.
  // ===========================================================================
  function chainDrawer(name, mapId, fn) {
    const prev = G.tileDrawers[name];
    G.tileDrawers[name] = (X, td) => (X && X.mapId === mapId ? fn(X, td) || (prev ? prev(X, td) : false) : prev ? prev(X, td) : false);
  }
  const Rc = (g, sx, sy) => (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(sx + x, sy + y, w, h); };
  // rowhouse styles: brick or painted brick, a flat tar roof with a cornice
  const roofSt = (id) => ({ id: "pw_roof_" + id, rc: "#4a4a50", rd: "#34343a", rl: "#6a6a72" });
  const ST = {
    h1: { id: "pw_h1", wall: "brick", wc: "#e8d27a", wd: "#c4ac58", trim: "#f4f0e4", glass: "#9ad0f0", door: "#2a4a7a", shutter: null },
    h2: { id: "pw_h2", wall: "brick", wc: "#a84a32", wd: "#7a3020", trim: "#f2eee4", glass: "#9ad0f0", door: "#1e1e22" },
    aud: { id: "pw_aud", wall: "brick", wc: "#9a3e2c", wd: "#6e2818", trim: "#efe8d8", glass: "#9ad0f0", door: "#1e4a32" },
    pop: { id: "pw_pop", wall: "brick", wc: "#8a5a44", wd: "#64402e", trim: "#c8b088", glass: "#c8a060", door: "#c8a060" },
    h5: { id: "pw_h5", wall: "brick", wc: "#8a9aaa", wd: "#6a7a8a", trim: "#f4f2ec", glass: "#9ad0f0", door: "#7a2a22" },
    h6: { id: "pw_h6", wall: "brick", wc: "#b0563a", wd: "#82382a", trim: "#f2eee4", glass: "#9ad0f0", door: "#3a3a40" },
    mkt: { id: "pw_mkt", wall: "brick", wc: "#e8e4d8", wd: "#c4beb0", trim: "#2a6a4a", glass: "#bfe0f4", door: "#2a6a4a" },
  };
  const houseAt = (x, y) => {
    if (y >= 4 && y <= 7) { for (const h of HOUSES) if (x >= h.x && x < h.x + 5) return h; if (x >= MKT.x && x < MKT.x + MKT.w) return { id: "mkt", door: MKT.door }; }
    return null;
  };
  const night = (X) => !!(X.cond && X.cond("sunalt<0"));
  function blockBuilding(X, td) {
    const GF = window.GFX; if (!GF || !GF.buildingTile) return false;
    const T = (x, y) => (X.M && X.M.tiles[y] ? X.M.tiles[y][x] : null), g = td.g, p = Rc(g, td.sx, td.sy);
    // the south row: flat roofs, a chimney stack on each party line
    if (td.name === "roof" && td.ty >= 16) {
      const k = Math.max(0, SOUTH.findIndex((x0, i) => td.tx >= x0 && td.tx < (SOUTH[i + 1] || 38)));
      const TONES = [["#5a5a60", "#48484e", "#6e6e76"], ["#6a5e54", "#544a42", "#7e7268"], ["#4e5458", "#3e4448", "#626a70"]][k % 3];
      g.drawImage(GF.buildingTile("roof", { id: "pw_sroof" + (k % 3), rc: TONES[0], rd: TONES[1], rl: TONES[2] }, td.v, { top: td.ty === 16, bottom: td.ty === 18, left: SOUTH.includes(td.tx), right: SOUTH.includes(td.tx + 1) || td.tx === 37 }), td.sx, td.sy);
      if (td.ty === 16) { p(["#9a4a34", "#e8e0d0", "#7a8a9a"][k % 3], 0, 0, 16, 3); p("#2a2a2a", 0, 3, 16, 1); }   // the front cornice, over the street
      if (SOUTH.includes(td.tx)) { p("#8a3a2a", 0, 0, 3, 16); p("#a84a34", 0, 0, 1, 16); }          // the party wall's parapet
      if (SOUTH.includes(td.tx) && td.ty === 17) { p("#7a3424", 2, 1, 6, 10); p("#9a4a34", 2, 1, 6, 2); p("#3a3a3a", 3, 0, 4, 2); }
      if (td.ty === 17 && td.tx === SOUTH[k] + 3 && k % 2 === 0) { p("#3a3a3a", 4, 4, 8, 7); p("#8a9aa8", 5, 5, 6, 5); }   // a roof hatch
      return true;
    }
    const h = houseAt(td.tx, td.ty); if (!h) return false;
    const st = ST[h.id];
    if (td.name === "roof") {
      g.drawImage(GF.buildingTile("roof", roofSt(h.id), td.v, { top: td.ty === 4, bottom: td.ty === 5, left: !(houseAt(td.tx - 1, td.ty)), right: !(houseAt(td.tx + 1, td.ty)) }), td.sx, td.sy);
      if (td.ty === 5) { p(st.trim, 0, 12, 16, 3); p("#1a1a20", 0, 15, 16, 1); for (let x = 1; x < 16; x += 4) p(GF.mix ? GF.mix(st.trim, "#000", 0.3) : "#888", x, 13, 1, 2); } // the cornice
      if (td.tx === h.x && td.tx > 2) { p("#8a3a2a", 0, 0, 3, 13); p("#a84a34", 0, 0, 1, 13); }      // the party wall's parapet
      if (h.id === "aud" && td.ty === 4 && td.tx === 15) { p("#7a3424", 4, 2, 6, 10); p("#3a3a3a", 5, 0, 4, 2); }
      return true;
    }
    if (h.id === "pop") {
      // the old front: brick, the windows boarded with plywood, a plywood door
      g.drawImage(GF.buildingTile("wall", st, td.v), td.sx, td.sy);
      if (td.tx >= 18 && td.tx <= 20) {
        p("#5a4030", 2, 1, 12, 14); p("#c8a46a", 3, 2, 10, 12); p("#b08c58", 3, 7, 10, 1); p("#d8b47a", 3, 2, 10, 1);
        for (const [x, y] of [[4, 3], [11, 3], [4, 12], [11, 12]]) p("#6a6a6a", x, y, 1, 1);
        if (td.tx === 19 && td.ty === 7) { p("#1a1a1a", 6, 5, 4, 1); p("#e8e8e0", 4, 8, 8, 4); p("#c83a2a", 5, 9, 6, 1); }   // a stenciled sign
      }
      return true;
    }
    if (td.tx === h.door && td.ty === 7) {
      // the door: stone steps below it, a transom above
      g.drawImage(GF.buildingTile("door", st, td.v), td.sx, td.sy);
      p(st.trim, 1, 0, 14, 2); p("#fff8c0", 3, 0, 10, 1);
      if (h.id === "mkt") { p("#2a6a4a", 2, 1, 12, 14); p("#bfe0f4", 4, 3, 8, 11); p("#e8f4ff", 5, 4, 2, 6); p("#f4f0e4", 5, 9, 6, 2); }
      return true;
    }
    if (h.id === "mkt" && td.ty === 6) {
      // the market: an awning, a sign over the door
      g.drawImage(GF.buildingTile(td.name === "window" ? "window" : "wall", st, td.v), td.sx, td.sy);
      if (td.tx === MKT.door && GF.signTile) g.drawImage(GF.signTile("cart", { id: "pw_mkt_sign", sign: "#f4f0e4", signInk: "#2a6a4a" }), td.sx, td.sy);
      p("#2a6a4a", 0, 13, 16, 3); for (let x = 0; x < 16; x += 4) p("#f4f0e4", x, 13, 2, 3);
      return true;
    }
    if (h.id === "mkt" && td.ty === 7 && td.name === "window") {
      g.drawImage(GF.buildingTile("wall", st, td.v), td.sx, td.sy);
      p("#2a6a4a", 1, 1, 14, 14); p(night(X) ? "#f4f0c8" : "#bfe0f4", 2, 2, 12, 12);
      p("#c83a2a", 3, 4, 3, 2); p("#3a7ab0", 7, 5, 3, 3); p("#e8a020", 11, 4, 2, 4); p("#3a3a3a", 2, 9, 12, 1); p("#4a8a4a", 4, 10, 2, 3); p("#e0d0a0", 9, 10, 4, 3);
      return true;
    }
    g.drawImage(GF.buildingTile(td.name === "window" ? "window" : "wall", st, td.v), td.sx, td.sy);
    if (td.name === "window" && night(X) && (h.id === "aud" ? X.cond && X.cond("pw_in") : (td.tx * 7 + td.ty) % 3 === 0)) p("rgba(255,214,140,0.55)", 4, 4, 8, 8);
    return true;
  }
  for (const n of ["wall", "window", "door", "roof"]) chainDrawer(n, BLOCK, blockBuilding);
  // fences: wooden back fences, iron railings, the construction fence and its gate
  chainDrawer("fence", BLOCK, (X, td) => {
    const GF = window.GFX, g = td.g, p = Rc(g, td.sx, td.sy), base = td.ty === 3 ? "dirt" : "sidewalk";
    if (GF && GF.tileCanvas) g.drawImage(GF.tileCanvas(td.ty === 3 ? "field" : "sidewalk", td.v, td.af), td.sx, td.sy);
    if (td.ty === 3) { p("#6a4a2e", 0, 2, 16, 12); for (let x = 0; x < 16; x += 3) { p("#8a6440", x, 2, 2, 12); p("#a07a50", x, 2, 1, 12); } p("#4a3220", 0, 13, 16, 1); return true; }
    if (td.ty === 8 && td.tx >= 17 && td.tx <= 21) {
      p("#7a8088", 0, 0, 1, 16); p("#7a8088", 15, 0, 1, 16); p("#2e5a3a", 1, 2, 14, 12);
      for (let y = 2; y < 14; y += 2) for (let x = 1 + (y % 4 ? 1 : 0); x < 15; x += 2) p("#3e6a4a", x, y, 1, 1);
      p("#9aa2aa", 0, 1, 16, 1);
      return true;
    }
    // iron railings (front yards, the south stoops)
    p("rgba(0,0,0,0.18)", 0, 13, 16, 2); p("#1e1e24", 0, 5, 16, 1); p("#1e1e24", 0, 12, 16, 1);
    for (let x = 1; x < 16; x += 3) { p("#26262c", x, 4, 1, 9); p("#3a3a44", x, 3, 1, 1); }
    if (td.ty === 15) { p("#a8a49a", 0, 0, 16, 3); p("#c8c4ba", 0, 0, 16, 1); }   // the south row's front steps run under the railings
    return true;
  });
  chainDrawer("door", BLOCK, (X, td) => {
    if (!(td.tx === 19 && td.ty === 8)) return false;
    const GF = window.GFX, g = td.g, p = Rc(g, td.sx, td.sy);
    if (GF && GF.tileCanvas) g.drawImage(GF.tileCanvas("sidewalk", td.v, td.af), td.sx, td.sy);
    const open = X.cond && X.cond("pw_work");
    p("#7a8088", 0, 0, 1, 16); p("#7a8088", 15, 0, 1, 16); p("#9aa2aa", 0, 1, 16, 1);
    if (open) { p("#2e5a3a", 13, 2, 2, 12); p("#c8a830", 4, 14, 8, 1); }
    else { for (let y = 2; y < 14; y += 2) for (let x = 1; x < 15; x += 2) p("#8a9098", x + (y % 4 ? 1 : 0), y, 1, 1); p("#c8c8c8", 6, 7, 4, 2); p("#6a6a6a", 7, 9, 2, 2); }
    return true;
  });
  // the dumpster and the pickup sit on car tiles
  chainDrawer("car", BLOCK, (X, td) => {
    const GF = window.GFX, g = td.g, p = Rc(g, td.sx, td.sy);
    if (td.ty === 2 && (td.tx === 18 || td.tx === 19)) {
      if (GF && GF.tileCanvas) g.drawImage(GF.tileCanvas("road", td.v, td.af), td.sx, td.sy);
      const l = td.tx === 18;
      p("#1e4a6a", 0, 2, 16, 13); p("#2a6a8a", 0, 2, 16, 3); p("#8a7a60", 0, 0, 16, 3); p("#c8b890", l ? 2 : 0, 0, 5, 2); p("#a89878", l ? 9 : 6, 1, 6, 1);
      p("#14324a", l ? 0 : 15, 2, 1, 13); p("rgba(0,0,0,0.3)", 0, 14, 16, 2);
      if (l) { p("#e8e8e0", 3, 7, 10, 3); p("#1e4a6a", 4, 8, 8, 1); }
      return true;
    }
    if (td.ty === 11 || td.ty === 12) if (!(td.ty === 11 && (td.tx === 20 || td.tx === 21))) {
      if (GF && GF.tileCanvas) g.drawImage(GF.tileCanvas("road", td.v, td.af), td.sx, td.sy);
      const T2 = (x, y) => (X.M && X.M.tiles[y] ? X.M.tiles[y][x] : null), l = T2(td.tx - 1, td.ty) !== "C";
      const col = { 5: "#8a2a2a", 27: "#3a5a8a", 11: "#e8e4d8", 33: "#2a2a2e" }[l ? td.tx : td.tx - 1] || "#6a7a6a";
      p("rgba(0,0,0,0.3)", l ? 2 : 0, 13, 14, 3);
      p(col, l ? 2 : 0, 6, 14, 6); p(col, l ? 6 : 0, 2, l ? 10 : 9, 5);
      p("#a8c8e0", l ? 7 : 0, 3, l ? 9 : 7, 3); p(col, l ? 11 : 3, 3, 1, 3);
      p("#1e1e22", l ? 3 : 9, 10, 4, 4); p("#6a6a6a", l ? 4 : 10, 11, 2, 2);
      p(l ? "#f0e0a0" : "#c83a2a", l ? 2 : 14, 7, 1, 2);
      return true;
    }
    if (td.ty === 11 && (td.tx === 20 || td.tx === 21)) {
      if (GF && GF.tileCanvas) g.drawImage(GF.tileCanvas("road", td.v, td.af), td.sx, td.sy);
      const l = td.tx === 20, here = X.cond && X.cond("pw_work|pw_early");
      if (!here) { if (l) { p("#e86a1a", 12, 6, 6, 8); p("#f4f0e4", 13, 9, 4, 1); } return true; }
      p("rgba(0,0,0,0.3)", 0, 13, 16, 3); p("#e8eaec", 0, 3, 16, 10); p("#c8ccd0", 0, 10, 16, 3);
      if (l) { p("#3a4a5a", 3, 4, 9, 5); p("#8ab0d0", 4, 5, 7, 3); p("#1e1e22", 2, 11, 4, 4); }
      else { p("#9aa2aa", 0, 3, 14, 4); p("#c8ccd0", 0, 3, 14, 1); p("#1e1e22", 10, 11, 4, 4); }
      return true;
    }
    return false;
  });
  // the pop-up's new stories, the scaffold, the cans, the dc_city bus-stop sign
  on("draw:sprites", (X, spr, ox, oy) => {
    if (!X.g) return; const T = X.TS || 16, g = X.g;
    if (X.mapId === "dc_city") {
      spr.push({ y: 10 * T + 15.5, draw: () => { const p = Rc(g, 30 * T - ox, 10 * T - oy); p("#3a3a3a", 13, -14, 2, 28); p("#c83a2a", 9, -18, 7, 6); p("#f4f0e4", 10, -17, 5, 1); p("#f4f0e4", 10, -15, 5, 1); } });
      return;
    }
    if (X.mapId !== BLOCK) return;
    // two new stories of framing and steel standing on the old house (rows 3-5), house wrap on the lower one; a scaffold
    // across the old front (rows 6-7). The alley behind stays in view.
    spr.push({ y: 7 * T + 15.9, draw: () => { const p = Rc(g, 17 * T - ox, 3 * T - oy);
      const w = 5 * T;
      p("#e8eef2", 0, 24, w, 24); for (let x = 0; x < w; x += 8) p("#d0d8de", x, 24, 1, 24); p("#4a7aa8", 6, 31, 30, 5); p("#f4f6f8", 9, 32, 8, 1); // house wrap with its printing
      p("#3a4048", 0, 46, w, 3);                                       // a steel beam at the old roof line
      for (let x = 0; x < w; x += 10) { p("#c8a46a", x, 0, 3, 24); p("#e0bc80", x, 0, 1, 24); }   // studs, the top floor still open
      p("#c8a46a", 0, 0, w, 3); p("#e0bc80", 0, 0, w, 1); p("#c8a46a", 0, 22, w, 2);
      p("#3a4048", 0, -2, 3, 51); p("#3a4048", w - 3, -2, 3, 51);
      // the scaffold on the old front: two lifts of planks, standards down into the yard
      for (const x of [1, w - 3]) p("#9aa2aa", x, 49, 2, 41); for (const y of [56, 72]) { p("#9aa2aa", 0, y, w, 1); p("#c8a46a", 0, y + 1, w, 2); }
      for (let i = 0; i < 6; i++) p("#7a8088", 4 + i * 13, 57 + (i % 2) * 2, 1, 15);
    } });
    // the cans in the alley, the evening before and the morning of
    if (X.cond && X.cond("pw_cans")) for (const [x, c] of [[3, "#2a4a2a"], [4, "#2a5aa0"], [8, "#2a4a2a"], [13, "#2a4a2a"], [14, "#2a5aa0"], [24, "#2a4a2a"], [28, "#2a5aa0"], [29, "#2a4a2a"]])
      spr.push({ y: 2 * T + 14, draw: () => { const p = Rc(g, x * T - ox, 2 * T - oy); p("rgba(0,0,0,0.3)", 3, 13, 10, 2); p(c, 4, 2, 8, 12); p("#1a1a1a", 3, 1, 10, 2); p("#f4f4ee", 6, 6, 4, 2); } });
  });
  // pw_house: plaster on the two party walls (the cracks, the gauge), a radiator, the KNEEL tape
  const plaster = "#c0cce0", plasterD = "#a4b0c6";   // her walls are the engine's "blue" paper for this room
  function sideWall(p, right) {
    // a party wall seen edge-on: the wall top, then a strip of its plaster face toward the room
    p("#5a5048", 0, 0, 16, 16); p("#6a6058", right ? 0 : 6, 0, 10, 16);
    p(plaster, right ? 0 : 10, 0, 6, 16); p(plasterD, right ? 5 : 10, 0, 1, 16); p("#a8a090", right ? 0 : 15, 13, 1, 3);
  }
  chainDrawer("iwall", HOUSE, (X, td) => {
    const p = Rc(td.g, td.sx, td.sy);
    if (td.ty === 0 && (td.tx === 5 || td.tx === 6) && td.base) {
      // the kitchen window over the back yard
      td.base(); const dark = X.cond && X.cond("sunalt<0");
      p("#f4f4f0", td.tx === 5 ? 3 : 0, 3, 13, 8); p(dark ? "#1a2238" : "#a8d4f0", td.tx === 5 ? 4 : 0, 4, td.tx === 5 ? 12 : 12, 6); p("#f4f4f0", td.tx === 5 ? 15 : 0, 4, 1, 6);
      if (!dark) p("#5a8a4a", td.tx === 5 ? 4 : 0, 8, 12, 2);
      return true;
    }
    if (td.tx === 15 && td.ty >= 1 && td.ty <= 8) {
      sideWall(p, true);
      if (td.ty === 6) { p("#4a4038", 2, 9, 1, 2); p("#4a4038", 3, 11, 1, 3); p("#4a4038", 4, 14, 1, 2); }
      if (td.ty === 7) {
        p("#4a4038", 4, 0, 1, 3); p("#4a4038", 3, 3, 1, 4); p("#4a4038", 2, 7, 1, 4); p("#4a4038", 1, 11, 1, 5);
        // the gauge: two plates, the bottom one white with a grid, the top one clear with a red cross
        p("#f4f4f0", 0, 4, 6, 7); for (let y = 5; y < 11; y += 2) p("#b8c0c8", 0, y, 6, 1); p("rgba(200,230,255,0.55)", 0, 3, 6, 6); p("#d83a2a", 0, 6, 5, 1); p("#d83a2a", 2, 4, 1, 5);
      }
      if (td.ty === 8) { p("#4a4038", 1, 0, 1, 3); }
      return true;
    }
    if (td.tx === 0 && td.ty >= 1 && td.ty <= 8) {
      sideWall(p, false);
      if (td.ty === 4) { p(X.cond && X.cond("pw_stair_found") ? "#4a4038" : "rgba(0,0,0,0)", 12, 4, 1, 4); p(X.cond && X.cond("pw_stair_found") ? "#4a4038" : "rgba(0,0,0,0)", 13, 8, 1, 5); }
      if (td.ty === 4) { const off = X.cond && X.cond("pw_stair_found") && !X.cond("pw_t_stair") ? 1 : 0; p("#5a3a22", 10 + off, 1 + off * 6, 6, 6); p("#9ab8d0", 11 + off, 2 + off * 6, 4, 4); }
      if (td.ty === 6) { p("#5a3a22", 10, 3, 6, 5); p("#d8c8a0", 11, 4, 4, 3); }
      return true;
    }
    return false;
  });
  on("draw:ground", (X, ox, oy) => {
    if (X.mapId !== HOUSE || !X.g) return;
    const p = Rc(X.g, 0 - ox, 0 - oy), T = 16;
    p("#8a8a8a", 9 * T + 2, 8 * T + 10, 12, 5); p("#6a6a6a", 9 * T + 2, 8 * T + 10, 12, 1);          // the radiator by the door
    if (X.cond && X.cond("pw_done")) { p("#e8dca8", 14 * T + 1, 7 * T + 10, 14, 4); p("#2a2a2a", 14 * T + 3, 7 * T + 11, 1, 2); p("#2a2a2a", 14 * T + 5, 7 * T + 11, 1, 2); p("#2a2a2a", 14 * T + 7, 7 * T + 11, 2, 2); p("#2a2a2a", 14 * T + 10, 7 * T + 11, 1, 2); p("#2a2a2a", 14 * T + 12, 7 * T + 11, 1, 2); }
  });
  // pw_site: the bare brick party walls, joists overhead, the anchors
  chainDrawer("iwall", SITE, (X, td) => {
    const p = Rc(td.g, td.sx, td.sy);
    if ((td.tx === 0 || td.tx === 15) && td.ty >= 1 && td.ty <= 8) {
      p("#5a4038", 0, 0, 16, 16);
      const r = td.tx === 15; p("#b06a44", r ? 0 : 8, 0, 8, 16);
      for (let y = 0; y < 16; y += 4) { p("#8a4a30", r ? 0 : 8, y + 3, 8, 1); p("#8a4a30", (r ? 0 : 8) + ((y / 4) % 2 ? 2 : 5), y, 1, 3); }
      if (!r && td.ty % 2 === 0) { p("#3a4048", 13, 6, 3, 3); p("#c8ccd0", 14, 7, 1, 1); }
      return true;
    }
    if (td.ty === 0) { const p2 = p; p2("#3a3028", 0, 0, 16, 16); for (let x = 0; x < 16; x += 5) p2("#c8a46a", x, 0, 3, 16); return true; }
    return false;
  });
  // lumber, steel shores, the generator, a plywood front
  chainDrawer("shelf", SITE, (X, td) => {
    const p = Rc(td.g, td.sx, td.sy); p("#c8a46a", 0, 0, 16, 16);
    p("rgba(0,0,0,0.25)", 0, 13, 16, 3); for (let y = 3; y < 13; y += 2) { p(y % 4 ? "#e0c088" : "#d0ac70", 0, y, 16, 2); p("#a8844c", 0, y + 1, 16, 1); }
    p("#f4f0e4", 5, 4, 1, 1); p("#f4f0e4", 11, 8, 1, 1); return true;
  });
  chainDrawer("column", SITE, (X, td) => {
    const p = Rc(td.g, td.sx, td.sy); p("#c8a46a", 0, 0, 16, 16); p("#b8945a", 0, 7, 16, 1);
    p("rgba(0,0,0,0.3)", 4, 13, 10, 3); p("#5a6068", 3, 12, 10, 3); p("#c83a2a", 6, 0, 4, 13); p("#e85a4a", 6, 0, 1, 13); p("#8a2a1e", 9, 0, 1, 13);
    for (let y = 2; y < 12; y += 3) p("#3a3a3a", 7, y, 2, 1); return true;
  });
  chainDrawer("console", SITE, (X, td) => {
    const p = Rc(td.g, td.sx, td.sy); p("#c8a46a", 0, 0, 16, 16);
    p("rgba(0,0,0,0.3)", 1, 13, 15, 3); p("#e8c020", 1, 4, 14, 10); p("#f8e070", 1, 4, 14, 2); p("#3a3a3a", 3, 7, 10, 5); p("#6a6a6a", 4, 8, 3, 3); p("#c83a2a", 10, 8, 2, 2); p("#2a2a2a", 2, 1, 3, 3);
    return true;
  });
  chainDrawer("iwall", SITE, (X, td) => {
    if (td.ty !== 9) return false;
    const p = Rc(td.g, td.sx, td.sy); p("#a88a5a", 0, 0, 16, 16); p("#c8a46a", 0, 0, 16, 2); p("#8a6e44", 15, 0, 1, 16); p("#6a6a6a", 2, 3, 1, 1); p("#6a6a6a", 13, 12, 1, 1);
    return true;
  });
  chainDrawer("wood", SITE, (X, td) => {
    const p = Rc(td.g, td.sx, td.sy);
    p("#c8a46a", 0, 0, 16, 16); p("#b8945a", 0, 7, 16, 1); p("#b8945a", (td.tx * 5 + td.ty * 3) % 16, 0, 1, 16);
    if ((td.tx * 3 + td.ty * 7) % 5 === 0) { p("#e8e0d0", 3, 9, 3, 2); p("#d0c8b8", 9, 3, 2, 2); }   // plaster crumbs
    return true;
  });
})(window.GAME);

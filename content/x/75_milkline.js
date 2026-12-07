// ORION Retro, Act II growth package B: "The Milk Line" (content/x/75_milkline.js). Prefix mk_ (maps, scripts, flags,
// people, barks, talks, conditions, tokens; quest qmk_level). Design: Design/ACT2-GROWTH.md §3.0 and §3.B (binding),
// STORY-BIBLE §1.2, §2.1; EXPANSION §5.
//
// THE IDEA. The Ulrichs milk about seventy cows on the Harlan road (sixty-six milking). Every other day the co-op's
// hauler, Mitch Zellner, sticks their bulk tank at half past four in the morning and writes the pounds on a ticket, and
// for months that number has come in about two hundred pounds under Hank Ulrich's parlor meters. Hank has
// decided Mitch is shorting him. His daughter Ivy, who washes the tank, says the milk sits closer to the rim at the back.
// It does: the back legs' concrete pad has sunk by the floor drain, and the measuring stick hangs at the front.
// W-V (2026-11-24): the ending now costs Hank something. Setting the meters against the tank makes every cow in his barn
// a percent and a third worse on paper, and he has sold cows off those numbers.
//
// THE ARITHMETIC (every number in the file comes from this; change one, change them all)
//   Tank: 1,500 gallons, about eleven feet long inside. Legs nine feet (108 in) apart, front to back.
//   The stick hangs from its bracket by the front lid, four feet (48 in) ahead of the middle of the tank.
//   The chart runs about 35 gallons to the inch at working depth (a sixteenth is about 2.2 gal, 19 lb). 8.6 lb a gallon.
//   The back pad is down 9/16 in over the 108 in between the legs (Hank's 4-ft level: a quarter inch in four feet).
//   At the stick: 9/16 x 48/108 = 1/4 in high, so the stick reads 1/4 in short = 8.75 gal = about 75 lb a pickup.
//   Along the walls, end to end (about 132 in inside): 9/16 x 132/108 = 11/16 in, about a finger. Ivy's tell.
//   The ticket that hooks it: STICK 29 7/16, 1,098 GAL, 9,443 LB, 37 F. Hank's meters for the same four milkings: 9,646.
//     Short 203. Read level, the stick would say 29 11/16 = 1,107 GAL = 9,520 LB. The 126 lb left (1.3 %) is the
//     meters, rated plus or minus two percent. Two percent of 9,646 is about 193.
//   After the fix and the meters set against the tank: STICK 29 3/4, 1,109 GAL, 9,537 LB; meters 9,541.
//   Herd: 72 head, 66 milking, about 72 lb a cow a day; two days and four milkings make about 9,500 lb a pickup.
//
// SCHEDULES (real clock, every day, holidays too; minute = minutes after midnight)
//   Milking 05:00-07:00 and 16:30-18:30. Saturdays the evening milking is 14:30-16:30 so the family can make St. Brigid's
//   five o'clock Mass (the bulletin: Saturday at five, Sunday at nine and eleven); they are away 16:30-18:15.
//   Hank: milk house 04:30-05:00, parlor at milking, milk house 07:00-08:00 (washing up) and 18:30-20:00, the yard
//     otherwise 08:00-20:00. Sunday 11:00-14:00 he is in the house at dinner (the knock). 20:00-21:00 the house is lit;
//     21:00-04:30 it's dark and the knock says to come at milking.
//   Ivy (15): parlor at milking. School days (mk_school: Mon-Fri, not 1 Jun-18 Aug, not 22 Dec-2 Jan, not Wed-Fri of
//     Thanksgiving week) 05:00-07:20 (bus at the lane 07:25) and 15:45-20:00; other days 05:00-20:00. Milk house
//     07:00-07:20 on school days, 07:00-08:00 otherwise; the calf hutches at other hours.
//   Mitch: pickup days (mk_pickday: the real date's day number is even) 04:30-05:00 in the milk house. The tank is empty
//     and washing 05:00-05:15 on pickup days (mk_empty), full of milk at every other hour.
//
// QUEST qmk_level "The Milk Line" (starts in Act II only; finishable through VI)
//   1 The hook (mk_hook): Hank and the ticket. Lane step on first arrival, Hank's talk, or Sunday dinner (the knock).
//   2 The tell (mk_tank): Ivy shows the milk line if she's in the milk house; otherwise Orion sees it himself (Ivy may
//     have pointed him, mk_ivy_said). Not in the half hour after a pickup.
//   3 Measure (mk_tank again): Hank's level or a clear hose, no fetch. The pad. The quarter inch, seventy-five pounds.
//   4 The turn (mk_turn, needs Hank): the meters, the note and thermos for Mitch (or Mitch in person at a pickup),
//     Ivy's line if she's there (otherwise her talk carries it later).
//   5 Shim (mk_back or mk_tank, Hank on the farm): done.
//   Coda: the next ticket matches within four pounds (mk_next), later the new chart (mk_later). Chapter 2 "Pickup"
//   (no quest, missable): Mitch at a pickup after the fix.
// 07:00 MONDAY PATH: world (38,27) -> lane step: Hank in the milk house washing up -> the tank: Ivy (school day, until
//   07:20; July, home) -> measure -> the turn (Hank is in the milk house) -> the note for Mitch -> shim -> done.
//   January: dark at 07:00, the milk house heated, the lane plowed if it snowed. Storms: everything is indoors.
// PEOPLE mk_hank (Hank Ulrich), mk_ivy (Ivy Ulrich, 15), mk_mitch (Mitch Zellner, co-op hauler). Ivy's mother is
//   mentioned, never named or drawn.
// MAPS mk_farm (36x22), mk_milkhouse (20x12: milk house and a double-eight herringbone parlor).
// FLAGS set here: mk_* only. Reads nothing from other packages.
// PUSHES (add-only): world 1 marker (mk_farm 38,27) + 1 warp; a draw hook paints the farm's icon on that tile.
// FIGHTS none. No encounters on the new maps.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "talks", "tileDrawers", "conds", "condWords", "condCheck", "cmd", "cmdSim", "cmdSpec"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers (the shared add-only set)
  // ===========================================================================
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  function addWarp(mapId, w) { const m = G.maps[mapId]; if (!m) return; (m.warps = m.warps || []).push(Object.assign({}, w)); }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (p, opts) => ["choice", p, opts];
  const set = (f) => ["set", f];
  const W = (ms) => ["wait", ms];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const note = (t) => ["note", t];
  const on = (n, f) => (G.hooks = G.hooks || {}, (G.hooks[n] = G.hooks[n] || []).push(f));
  const FARM = "mk_farm", MH = "mk_milkhouse";
  const ON = "quest:qmk_level&!questdone:qmk_level";

  // ===========================================================================
  // Real-time terms (all read the home clock)
  // ===========================================================================
  const L = () => G.life;
  const clk = () => (L() && L().clock ? L().clock(null) : { y: 2026, mo: 10, d: 9, h: 7, mi: 0, dow: 1, wd: "mon" });
  const mins = () => { const c = clk(); return c.h * 60 + c.mi; };
  const dayNum = () => { const c = clk(); return Math.floor(Date.UTC(c.y, c.mo, c.d) / 86400000); };
  G.calendar = G.calendar || {}; G.calendar.holidays = G.calendar.holidays || {};
  G.calendar.holidays.mk_summer = { from: "06-01", to: "08-18" };   // Ivy's school is out
  G.calendar.holidays.mk_break = { from: "12-22", to: "01-02" };    // winter break
  G.calendar.holidays.mk_xday = { from: "12-25", to: "12-25" };     // Christmas Day itself
  const hol = (id) => !!(L() && L().holidayNow && L().holidayNow(id));
  G.condWords.mk_pickday = () => dayNum() % 2 === 0;
  G.condWords.mk_empty = () => G.condWords.mk_pickday() && mins() >= 300 && mins() < 315;
  G.condWords.mk_school = () => {
    const c = clk(); if (c.dow === 0 || c.dow === 6) return false;
    if (hol("mk_summer") || hol("mk_break")) return false;
    if (hol("thanksgiving") && c.dow >= 3 && c.dow <= 5) return false;
    return true;
  };
  // milking: 05:00-07:00, and 16:30-18:30 (Saturdays 14:30-16:30)
  G.condWords.mk_milking = () => { const m = mins(), sat = clk().dow === 6; return (m >= 300 && m < 420) || (sat ? m >= 870 && m < 990 : m >= 990 && m < 1110); };
  // away from the farm: Sunday dinner in the house 11-14, Saturday five o'clock Mass 16:30-18:15
  G.condWords.mk_away = () => { const m = mins(), d = clk().dow; return (d === 0 && m >= 660 && m < 840) || (d === 6 && m >= 990 && m < 1095); };
  G.condWords.mk_dinner = () => clk().dow === 0 && mins() >= 660 && mins() < 840;
  G.condWords.mk_mass = () => clk().dow === 6 && mins() >= 990 && mins() < 1095;
  G.condWords.mk_lit = () => mins() >= 1200 && mins() < 1260;              // the house lit, 20-21
  G.condWords.mk_dark = () => mins() >= 1260 || mins() < 270;              // the house dark, 21-04:30
  // cows out on pasture: May to October, by day, not in a storm
  G.condWords.mk_pasture = (S) => { const c = clk(), m = mins(); return c.mo >= 4 && c.mo <= 9 && m >= 480 && m < 960 && !["storm", "blizzard", "whiteout"].includes((S && S.weather) || "clear"); };
  // mk_on:<person>  that person's schedule puts them on either farm map now; mk_at:<person>.<marker>  at that spot
  const where = (pid, S, X) => { const p = G.people[pid]; return L() && L().resolve && p ? L().resolve(p, S, X) : null; };
  G.conds.mk_on = (arg, S, X) => { const e = where(String(arg).trim(), S, X); return !!e && (e.map === FARM || e.map === MH); };
  G.conds.mk_at = (arg, S, X) => { const [pid, at] = String(arg).split("."); const e = where(pid, S, X); return !!e && e.at === at; };
  G.condCheck.mk_on = (arg, wh, E) => { if (!G.people[String(arg).trim()]) E(`${wh}: mk_on:${arg} is not a person`); };
  G.condCheck.mk_at = (arg, wh, E) => { const [pid, at] = String(arg).split("."); if (!G.people[pid]) E(`${wh}: mk_at:${pid} is not a person`); if (!at) E(`${wh}: mk_at needs <person>.<marker>`); };
  // the coda: a mark when the tank is shimmed (story day, real date, act); the next ticket after the next day, the chart later
  const cnt = (S) => (S && S.counters) || {};
  const mark = (S) => { S.counters = S.counters || {}; S.counters.mk_day = S.day || 1; S.counters.mk_rd = dayNum(); S.counters.mk_act = S.act || 2; };
  G.cmd.mk_mark = async (args, X) => mark(X.S);
  G.cmdSim.mk_mark = (args, S) => mark(S);
  G.cmdSpec.mk_mark = (args, E) => { if (args.length) E("mk_mark takes no arguments"); };
  G.condWords.mk_next = (S) => { const c = cnt(S); return !!(S && S.flags && S.flags.mk_done) && ((S.day || 1) > (c.mk_day || 0) || dayNum() > (c.mk_rd || 0)); };
  G.condWords.mk_later = (S) => { const c = cnt(S); return !!(S && S.flags && S.flags.mk_done) && ((S.day || 1) >= (c.mk_day || 0) + 3 || dayNum() >= (c.mk_rd || 0) + 7 || (S.act || 2) > (c.mk_act || 9)); };
  const TERMS = ["mk_pickday", "mk_empty", "mk_school", "mk_milking", "mk_away", "mk_dinner", "mk_mass", "mk_lit", "mk_dark", "mk_pasture", "mk_on", "mk_at", "mk_next", "mk_later"];
  const regT = () => { if (L() && L().addTimeTerm && !regT.done) { for (const t of TERMS) L().addTimeTerm(t); regT.done = 1; } };
  regT(); on("boot", regT);
  // when Mitch comes next, said at the farm after the turn
  G.textTokens = G.textTokens || {};
  G.textTokens.mk_nextpick = () => (G.condWords.mk_pickday() ? (mins() < 270 ? "this morning" : "the day after tomorrow") : "tomorrow");
  G.textTokens.mk_NextPick = () => (G.condWords.mk_pickday() ? (mins() < 270 ? "This morning" : "Day after tomorrow") : "Tomorrow");

  // ===========================================================================
  // Looks, people, barks, quest
  // ===========================================================================
  Object.assign(G.looks, {
    mk_hank: { hair: "#7a6e62", skin: "#dcae86", shirt: "#3e5470", pants: "#3a3628", style: "cap" },
    mk_ivy: { hair: "#9a6a36", skin: "#f0caa8", shirt: "#7a2a3a", pants: "#2a3a5a", style: "long" },
    mk_mitch: { hair: "#4a3a2a", skin: "#d8a888", shirt: "#2a5a8a", pants: "#2a2a3a", style: "beard" },
  });
  for (const [n, l] of [["Hank", "mk_hank"], ["Ivy", "mk_ivy"], ["Mitch", "mk_mitch"]]) if (!G.portraits[n]) G.portraits[n] = l;
  const MILK = "mk_milking", AWAY = "!mk_away&!mk_milking";
  // Hank Ulrich, about fifty. Seventy-two head, sixty-six milking. Has kept every pickup ticket on a clip by the door.
  G.people.mk_hank = { name: "Hank", look: "mk_hank", talk: "mk_hank_talk", sched: [
    { map: MH, at: "tank", face: "left", cond: "minute>=270&minute<300" },
    { map: MH, at: "pit", face: "down", idle: "work", cond: MILK },
    { map: MH, at: "tank", face: "left", cond: "minute>=420&minute<480" },
    { map: MH, at: "tank", face: "left", cond: "minute>=1095&minute<1200&" + AWAY },
    { map: FARM, at: "yard", face: "up", idle: "work", cond: "minute>=480&minute<1200&" + AWAY },
  ] };
  // Ivy Ulrich, 15. Milks with her father, washes the tank, feeds the calves. The bus is at the lane at 7:25.
  G.people.mk_ivy = { name: "Ivy", look: "mk_ivy", talk: "mk_ivy_talk", sched: [
    { map: MH, at: "pit2", face: "down", idle: "work", cond: MILK },
    { map: MH, at: "vat", face: "left", idle: "work", cond: "mk_school&minute>=420&minute<440" },
    { map: MH, at: "vat", face: "left", idle: "work", cond: "!mk_school&minute>=420&minute<480" },
    { map: FARM, at: "hutch", face: "down", idle: "work", cond: "mk_school&minute>=945&minute<1200&" + AWAY },
    { map: FARM, at: "hutch", face: "down", idle: "work", cond: "!mk_school&minute>=480&minute<1200&" + AWAY },
  ] };
  // Mitch Zellner, the co-op's hauler. Eleven years on this route. Every other day at half past four.
  G.people.mk_mitch = { name: "Mitch", look: "mk_mitch", talk: "mk_mitch_talk", sched: [
    { map: MH, at: "mitch", face: "left", cond: "mk_pickday&minute>=270&minute<300" },
  ] };
  Object.assign(G.barks, {
    mk_hank_a: { who: "mk_hank", cond: "!quest:qmk_level", r: 3, lines: ["Floor's wet.", "Stay out of the pit."] },
    mk_hank_b: { who: "mk_hank", cond: ON, r: 3, lines: ["Two hundred pounds.", "That's a cow and a half, every pickup."] },
    mk_hank_c: { who: "mk_hank", cond: "mk_next", r: 3, lines: ["Four pounds.", "Mitch stayed for coffee."] },
    mk_hank_tg: { who: "mk_hank", holiday: "thanksgiving", wd: "thu", prio: 3, r: 3, lines: ["Turkey's after milking."] },
    mk_ivy_a: { who: "mk_ivy", map: MH, r: 3, lines: ["Don't step in the drain."] },
    mk_ivy_f: { who: "mk_ivy", map: FARM, r: 3, lines: ["Shut the gate behind you."] },
    mk_ivy_bus: { who: "mk_ivy", cond: "mk_school&hour<8", prio: 2, r: 3, lines: ["Bus is at seven twenty-five."] },
    mk_ivy_xmas: { who: "mk_ivy", holiday: "mk_xday", prio: 3, r: 3, lines: ["Presents are between milkings."] },
    mk_mitch_a: { who: "mk_mitch", r: 3, lines: ["Morning.", "Christmas morning too. Half past four."] },
  });
  Object.assign(G.quests, {
    qmk_level: { name: "The Milk Line", region: "County", giver: "Hank Ulrich", desc: "Every other day the milk hauler's ticket comes in two hundred pounds under Hank Ulrich's parlor meters.", reward: "A ticket that matches" },
  });

  // ===========================================================================
  // MAP: mk_farm (36 x 22). The lane from the Harlan road, the house and porch, the barn and silos, the milk house at
  // the barn's near end, the calf hutches, the pasture.
  // ===========================================================================
  const F = Grid(36, 22, ".");
  F.rect(0, 0, 36, 1, "T"); F.rect(0, 21, 36, 1, "T"); F.rect(0, 0, 1, 22, "T"); F.rect(35, 0, 1, 22, "T");
  F.rect(1, 1, 13, 1, ",");                                         // hay ground behind the house
  F.rect(3, 2, 8, 2, "R");                                          // the house
  F.rect(3, 4, 8, 2, "#");
  for (const [x, y] of [[4, 4], [7, 4], [9, 4], [5, 5], [9, 5]]) F.set(x, y, "W");
  F.set(7, 5, "D"); F.rect(3, 6, 8, 1, "_");                         // front door, porch
  F.rect(12, 4, 3, 1, "R"); F.rect(12, 5, 3, 2, "#"); F.set(13, 5, "W"); F.set(13, 6, "D");   // the milk house
  F.rect(15, 1, 16, 4, "R"); F.rect(15, 5, 16, 2, "#");             // the barn
  for (const x of [17, 24, 29]) F.set(x, 5, "W");
  F.rect(31, 1, 2, 6, "Q"); F.rect(33, 2, 2, 5, "Q");               // two silos
  F.rect(15, 7, 20, 2, ":"); F.rect(9, 7, 6, 7, ":");               // the apron, the turnaround
  F.rect(0, 12, 12, 2, ":");                                         // the lane
  F.rect(7, 7, 1, 5, ":");                                           // the walk to the porch
  F.set(1, 11, ")");                                                 // the mailbox
  for (const x of [2, 3, 4, 5, 6, 8, 9, 10]) F.set(x, 11, "f");      // the yard fence, a gap for the walk
  for (const [x, y] of [[1, 4], [12, 2], [1, 8], [16, 10]]) F.set(x, y, "T");
  for (const x of [2, 4, 6, 8, 10]) F.set(x, 16, "Q");               // calf hutches
  F.rect(1, 18, 17, 3, ",");                                         // the hay field
  for (let x = 20; x <= 34; x++) { F.set(x, 11, "f"); F.set(x, 20, "f"); }
  for (let y = 11; y <= 20; y++) { F.set(20, y, "f"); F.set(34, y, "f"); }
  F.set(26, 11, ":");                                                // the pasture gate
  F.set(31, 16, "T");
  for (let x = 12; x <= 19; x++) F.set(x, 14, "f");
  G.maps[FARM] = {
    name: "Ulrich Farm", music: "field", tiles: F.rows(), entry: [1, 12],
    markers: { entry: [1, 12], mh_door: [13, 7], yard: [23, 9], hutch: [5, 15], porch: [7, 6] },
    npcs: [
      { id: "mk_hank_p", x: 5, y: 6, look: "mk_hank", dir: "right", pose: "sit", talk: "mk_dinner", wd: "sun", hour: "11-14", season: "summer", cond: "!weather:rain,storm,drizzle" },
      { id: "mk_ivy_p", x: 9, y: 6, look: "mk_ivy", dir: "left", pose: "sit", talk: "mk_dinner", wd: "sun", hour: "11-14", season: "summer", cond: "!weather:rain,storm,drizzle" },
    ],
    events: [
      { x: 1, y: 12, on: "step", script: "mk_lane", cond: "!mk_met" },
      { x: 1, y: 13, on: "step", script: "mk_lane", cond: "!mk_met" },
      { x: 2, y: 12, on: "step", script: "mk_lane", cond: "!mk_met" },
      { x: 2, y: 13, on: "step", script: "mk_lane", cond: "!mk_met" },
      { x: 7, y: 5, on: "act", script: "mk_knock" },
      { x: 1, y: 11, on: "act", script: "mk_mailbox" },
      { x: 6, y: 16, on: "act", script: "mk_hutch" },
      { x: 4, y: 16, on: "act", script: "mk_hutch" },
      { x: 20, y: 6, on: "act", script: "mk_barn" },
      { x: 26, y: 6, on: "act", script: "mk_barn" },
      { x: 27, y: 11, on: "act", script: "mk_pasture" },
    ],
    warps: [
      { x: 0, y: 12, to: "world", at: "mk_farm" }, { x: 0, y: 13, to: "world", at: "mk_farm" },
      { x: 13, y: 6, to: MH, at: "entry" },
    ],
    props: [{ x: 12, y: 6, t: "porchlight" }, { x: 33, y: 8, t: "hay" }, { x: 34, y: 8, t: "hay" }],
    lights: [{ id: "mk_door_light", x: 13, y: 7, r: 44 }, { id: "mk_barn_light", x: 21, y: 7, r: 36 }],
  };

  // ===========================================================================
  // MAP: mk_milkhouse (20 x 12). Left: the milk house (bulk tank, wash vat, clipboard). Right, through the gap: the
  // parlor, a double-eight herringbone, cows on the platforms either side of the pit.
  // ===========================================================================
  const M = Grid(20, 12, "_");
  M.rect(0, 0, 20, 1, "-"); M.rect(0, 11, 20, 1, "-"); M.rect(0, 0, 1, 12, "-"); M.rect(19, 0, 1, 12, "-");
  for (const x of [3, 13, 16]) M.set(x, 0, "W");
  M.rect(9, 1, 1, 10, "-"); M.set(9, 5, "_");                        // the wall to the parlor, and the way through
  M.set(1, 1, "u"); M.set(2, 1, "u"); M.set(4, 1, "k");              // wash vat, supply shelf
  M.rect(2, 3, 6, 3, "E");                                           // the bulk tank
  M.rect(10, 1, 9, 3, "f"); M.rect(10, 7, 9, 4, "f");                // the cow platforms; the pit is rows 4-6
  M.set(5, 11, "D");
  G.maps[MH] = {
    name: "Ulrich Milk House", music: "field", tiles: M.rows(), entry: [5, 10],
    markers: { entry: [5, 10], front: [8, 4], tank: [8, 5], pit: [13, 5], pit2: [16, 5], vat: [3, 1], mitch: [8, 3], back: [1, 4] },
    npcs: [],
    events: [
      { x: 5, y: 10, on: "step", script: "mk_mh_in", cond: "!mk_mh_seen" },
      { x: 7, y: 4, on: "act", script: "mk_tank" },
      { x: 7, y: 3, on: "act", script: "mk_tank" },
      { x: 4, y: 5, on: "act", script: "mk_tank" },
      { x: 2, y: 4, on: "act", script: "mk_back" },
      { x: 7, y: 0, on: "act", script: "mk_clip" },
      { x: 2, y: 1, on: "act", script: "mk_vat" },
      { x: 12, y: 3, on: "act", script: "mk_meter" },
      { x: 15, y: 3, on: "act", script: "mk_meter" },
    ],
    warps: [{ x: 5, y: 11, to: FARM, at: "mh_door" }],
  };
  G.places = G.places || {};
  G.places[MH] = Object.assign({}, G.places[MH] || {}, { windows: true });

  // the overworld: a lane off the Harlan road, between Route 9 and Harlan
  { const WM = G.maps.world; if (WM) { WM.markers = WM.markers || {}; WM.markers.mk_farm = [38, 27]; addWarp("world", { x: 38, y: 27, to: FARM, at: "entry" }); } }

  // ===========================================================================
  // Drawing
  // ===========================================================================
  function chainDrawer(name, mapId, fn) {
    const prev = G.tileDrawers[name];
    G.tileDrawers[name] = (X, td) => (X && X.mapId === mapId ? fn(X, td) || (prev ? prev(X, td) : false) : prev ? prev(X, td) : false);
  }
  const ST = {
    house: { id: "mk_house", wall: "siding", wc: "#eeeae0", wd: "#c4beb0", rc: "#3e4a3a", rd: "#2a3428", rl: "#56644e", trim: "#ffffff", glass: "#9ad0f0", door: "#6a2a22", shutter: "#2e4a2e" },
    barn: { id: "mk_barn", wall: "metal", wc: "#a8352c", wd: "#7a2018", wl: "#c85048", rc: "#9aa2aa", rd: "#6a7078", rl: "#c4ccd2", trim: "#f2eee4", glass: "#3a3a3a", door: "#f2eee4" },
    mh: { id: "mk_mh", wall: "stucco", wc: "#ecebe4", wd: "#c8c6bc", rc: "#9aa2aa", rd: "#6a7078", rl: "#c4ccd2", trim: "#5a6a7a", glass: "#9ad0f0", door: "#5a6a7a" },
  };
  const bldg = (x, y) => (x >= 3 && x <= 10 && y >= 2 && y <= 5 ? "house" : x >= 12 && x <= 14 && y >= 4 && y <= 6 ? "mh" : x >= 15 && x <= 30 && y >= 1 && y <= 6 ? "barn" : null);
  const R = (g, sx, sy) => (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(sx + x, sy + y, w, h); };
  function farmBuilding(X, td) {
    const GF = window.GFX, b = bldg(td.tx, td.ty); if (!GF || !GF.buildingTile || !b) return false;
    const st = ST[b], g = td.g, T = (x, y) => (X.M && X.M.tiles[y] ? X.M.tiles[y][x] : null), same = (x, y) => T(x, y) === "R" && bldg(x, y) === b;
    if (td.name === "roof") { g.drawImage(GF.buildingTile("roof", st, td.v, { top: !same(td.tx, td.ty - 1), bottom: !same(td.tx, td.ty + 1), left: !same(td.tx - 1, td.ty), right: !same(td.tx + 1, td.ty) }), td.sx, td.sy); return true; }
    const door = b === "barn" && td.ty >= 5 && [20, 21, 26, 27].includes(td.tx);
    if (door) {
      // the big sliding doors: white frame and an X brace on red boards
      const p = R(g, td.sx, td.sy), left = td.tx === 20 || td.tx === 26, top = td.ty === 5;
      p("#8a2a22", 0, 0, 16, 16); for (let x = 1; x < 16; x += 3) p("#a8352c", x, 0, 2, 16);
      p("#f2eee4", left ? 0 : 14, 0, 2, 16); p("#f2eee4", 0, top ? 0 : 14, 16, 2);
      for (let i = 0; i < 16; i++) p("#f2eee4", left === top ? i : 15 - i, i, 2, 1);
      if (top) p("#3a3a3a", 0, 0, 16, 1);
    } else g.drawImage(GF.buildingTile(td.name, st, td.v), td.sx, td.sy);
    if (T(td.tx, td.ty - 1) === "R" && GF.castShadow) g.drawImage(GF.castShadow(0, 3, 0), td.sx, td.sy);
    return true;
  }
  for (const n of ["wall", "window", "door", "roof"]) chainDrawer(n, FARM, farmBuilding);
  // silo and hutch tiles: ground underneath, the thing itself drawn as a sprite
  chainDrawer("whitewall", FARM, (X, td) => { const GF = window.GFX; if (!GF || !GF.tileCanvas) return false; td.g.drawImage(GF.tileCanvas(td.ty >= 15 ? "grass" : "dirt", td.v, td.af), td.sx, td.sy); return true; });
  // the milk house: painted block walls, a concrete floor, the pit, the cow platforms, the tank's footprint
  const blockWall = (X, td) => {
    const p = R(td.g, td.sx, td.sy), below = X.M && X.M.tiles[td.ty + 1] ? X.M.tiles[td.ty + 1][td.tx] : null;
    if (below == null || "-W".includes(below)) { p("#4a4e52", 0, 0, 16, 16); p("#5a5e62", 0, 0, 16, 2); return true; }
    p("#e8e8e2", 0, 0, 16, 16); for (let y = 3; y < 16; y += 4) p("#c8c8c0", 0, y, 16, 1);
    for (let y = 0; y < 16; y += 4) p("#c8c8c0", (y / 4) % 2 ? 4 : 12, y, 1, 3);
    p("#6a7a8a", 0, 12, 16, 4); p("#8a9aaa", 0, 12, 16, 1);
    if (td.name === "window") {
      const night = G.life && G.life.sun && G.life.sun(MH).phase === "night";
      p("#5a6a7a", 3, 2, 10, 8); p(night ? "#1a2238" : "#a8d4f0", 4, 3, 8, 6); p("#5a6a7a", 7, 3, 2, 6);
    }
    return true;
  };
  chainDrawer("iwall", MH, blockWall); chainDrawer("window", MH, blockWall);
  const pitAt = (x, y) => x >= 10 && x <= 18 && y >= 4 && y <= 6;
  chainDrawer("wood", MH, (X, td) => {
    const p = R(td.g, td.sx, td.sy), pit = pitAt(td.tx, td.ty), c = pit ? "#8e9092" : "#b4b6b2";
    p(c, 0, 0, 16, 16);
    for (let i = 0; i < 5; i++) { const h = (td.tx * 31 + td.ty * 17 + i * 7) % 16; p(pit ? "#828486" : "#a8aaa6", h, (h * 3 + i * 5) % 16, 2, 1); }
    if (pit && td.ty === 4) p("#6a6c6e", 0, 0, 16, 2);
    if (pit && td.ty === 6) p("#6a6c6e", 0, 14, 16, 2);
    if (pit && td.ty === 5) p("#76787a", 0, 7, 16, 1);
    if (td.tx === 9 && td.ty === 5) { p("#8e9092", 8, 0, 8, 16); p("#6a6c6e", 8, 0, 1, 16); }
    return true;
  });
  chainDrawer("fence", MH, (X, td) => {
    const p = R(td.g, td.sx, td.sy), north = td.ty < 4, edge = td.ty === 3 || td.ty === 7;
    p("#a4a6a0", 0, 0, 16, 16); p("#989a94", 0, north ? 0 : 15, 16, 1);
    // herringbone: each stall's rail runs on the slant
    for (let i = 0; i < 16; i++) p("#7a8a96", (i + (north ? 0 : 8)) % 16, i, 1, 1);
    p("#5a6a76", 0, north ? 0 : 15, 16, 1);
    if (edge) { p("#c8ccd0", 0, north ? 14 : 0, 16, 2); p("#8a9096", 0, north ? 15 : 1, 16, 1); }
    return true;
  });
  chainDrawer("console", MH, (X, td) => { const p = R(td.g, td.sx, td.sy); p("#b4b6b2", 0, 0, 16, 16); return true; });
  chainDrawer("sink", MH, (X, td) => {
    const p = R(td.g, td.sx, td.sy); p("#b4b6b2", 0, 0, 16, 16);
    p("#6a7078", 0, 3, 16, 12); p("#c8ced4", 0, 3, 16, 9); p("#e8ecf0", 0, 3, 16, 1); p("#8a9096", 2, 5, 12, 6); p("#9aa6b0", 3, 6, 10, 4);
    if (td.tx === 2) { p("#6a7078", 0, 0, 2, 5); p("#6a7078", 0, 0, 5, 2); }
    p("#7a8086", 1, 12, 2, 3); p("#7a8086", 13, 12, 2, 3); return true;
  });
  chainDrawer("shelf", MH, (X, td) => {
    const p = R(td.g, td.sx, td.sy); p("#b4b6b2", 0, 0, 16, 16);
    p("#8a9096", 1, 0, 1, 16); p("#8a9096", 14, 0, 1, 16); for (const y of [4, 9, 14]) p("#9aa2aa", 1, y, 14, 1);
    p("#f4f4ee", 3, 0, 4, 4); p("#3a6ab0", 4, 1, 2, 1); p("#f4f4ee", 8, 0, 4, 4); p("#c83a2a", 9, 1, 2, 1);
    p("#e8e0c8", 3, 6, 9, 3); p("#c8b890", 3, 8, 9, 1); p("#4a8a4a", 3, 11, 4, 3); p("#f4f4ee", 9, 11, 4, 3); return true;
  });

  // ---- sprites: cows, the tank, the meters, the silos, the hutches, the truck, the world icon
  function cow(p, x, y, face, v) {
    // a Holstein from the side, 24 x 16 (a cow is longer than a man is tall); face +1 = head to the right
    const rx = (a, w) => x + (face > 0 ? a : 24 - a - w), graze = v % 3 === 0, hy = graze ? 6 : 1;
    p("rgba(0,0,0,0.22)", x + 2, y + 14, 20, 2);
    for (const lx of [4, 7, 15, 18]) { p("#3a3a3a", rx(lx, 2), y + 10, 2, 5); p("#1e1e22", rx(lx, 2), y + 14, 2, 1); }
    p("#f4f2ec", rx(3, 16), y + 3, 16, 8); p("#ffffff", rx(4, 13), y + 3, 13, 1); p("#d8d6d0", rx(3, 16), y + 10, 16, 1);
    p("#1e1e22", rx(v % 2 ? 5 : 8, 5), y + 3, 5, 4); p("#1e1e22", rx(12, 4), y + 6, 4, 3); p("#1e1e22", rx(v % 4 ? 15 : 4, 3), y + 4, 3, 3);
    p("#e8b8b8", rx(13, 3), y + 11, 3, 2); p("#2a2a2a", rx(2, 1), y + 4, 1, 7); p("#1e1e22", rx(1, 2), y + 10, 2, 2);
    p("#f4f2ec", rx(18, 3), y + hy + 2, 3, 4); p("#1e1e22", rx(19, 5), y + hy, 5, 3); p("#f4f2ec", rx(20, 4), y + hy + 3, 4, 3);
    p("#e8a8a0", rx(22, 2), y + hy + 5, 2, 1); p("#1e1e22", rx(18, 1), y + hy, 1, 2);
  }
  function cowRear(p, x, y, v, headDown) {
    // a cow in a herringbone stall, seen from the pit: hips, tail, the backs of her legs
    p("#f4f2ec", x + 2, y + 2, 12, 11); p("#ffffff", x + 3, y + 1, 10, 1); p("#e0ded8", x + 2, y + 2, 2, 2); p("#e0ded8", x + 12, y + 2, 2, 2);
    p("#1e1e22", x + 2 + (v % 3) * 2, y + 4, 4, 4); p("#1e1e22", x + 9, y + 7 - (v % 2) * 3, 3, 3);
    p("#2a2a2a", x + 7, y + 3, 1, 9); p("#1e1e22", x + 6, y + 11, 3, 2); p("#e8b8b8", x + 5, y + 12, 6, 1);
    p("#3a3a3a", x + 3, y + 13, 2, 3); p("#3a3a3a", x + 11, y + 13, 2, 3);
    if (headDown) { p("#1e1e22", x + 6, y - 2, 4, 3); }
  }
  on("draw:ground", (X, ox, oy) => {
    if (!X.g) return; const T = X.TS || 16, g = X.g;
    if (X.mapId === "world") {
      const p = R(g, 38 * T - ox, 27 * T - oy);
      p("#7a2a22", 3, 6, 8, 7); p("#a8352c", 4, 7, 6, 6); p("#c4ccd2", 2, 4, 10, 3); p("#f2eee4", 6, 10, 2, 3);
      p("#dcdcd4", 12, 2, 3, 11); p("#f4f4ee", 12, 2, 1, 11); p("#b8b8b0", 12, 1, 3, 1); p("rgba(0,0,0,0.25)", 3, 13, 12, 1);
      return;
    }
    if (X.mapId === MH) {
      const p = R(g, 0 - ox, 0 - oy);
      // the clipboard by the door and the chart taped beside it; the floor drain behind the tank; the hose port
      p("#7a5a3a", 7 * T + 4, 6, 8, 10); p("#f4f0e0", 7 * T + 5, 8, 6, 7); p("#c8c8c8", 7 * T + 6, 5, 4, 2); p("#e8a8b8", 7 * T + 5, 8, 6, 2);
      p("#f4f0e0", 6 * T + 2, 4, 10, 11); for (let i = 0; i < 5; i++) p("#9a9a90", 6 * T + 3, 6 + i * 2, 8, 1);
      if (X.cond && X.cond("mk_later")) { p("#fbf8ec", 5 * T + 4, 3, 10, 12); for (let i = 0; i < 5; i++) p("#7a7a90", 5 * T + 5, 5 + i * 2, 8, 1); p("#c83a2a", 5 * T + 10, 12, 3, 3); }
      p("#3a3c3e", 1 * T + 5, 6 * T + 5, 6, 6); p("#5a5c5e", 1 * T + 6, 6 * T + 6, 4, 4); for (let i = 0; i < 3; i++) p("#2a2c2e", 1 * T + 6, 6 * T + 6 + i * 2, 4, 1);
      p("#5a6a7a", 1 * T + 3, 11 * T + 2, 10, 8); p("#2a2a2a", 1 * T + 5, 11 * T + 4, 6, 4);
      if (X.cond && X.cond("mk_note")) { p("#f8f4dc", 7 * T + 9, 9, 6, 6); p("#6a7a8a", 8 * T + 1, T + 1, 4, 7); p("#9aaaba", 8 * T + 1, T + 1, 1, 7); }
    }
  });
  on("draw:sprites", (X, spr, ox, oy) => {
    if (!X.g) return; const T = X.TS || 16, g = X.g, cnd = (c) => !!(X.cond && X.cond(c));
    if (X.mapId === MH) {
      // the bulk tank: stainless, two lids, the agitator motor between them, the stick bracket at the front (east) end
      spr.push({ y: 5 * T + 0.5, draw: () => { const p = R(g, 2 * T - ox, 3 * T - oy);
        p("rgba(0,0,0,0.25)", 2, 46, 94, 3);
        for (const lx of [6, 86]) { p("#7a7e84", lx, 40, 3, 7); p("#5a5e64", lx - 2, 46, 7, 2); }
        if (cnd("mk_done")) for (const lx of [4]) { p("#d8dce0", lx - 1, 47, 9, 1); p("#a8acb0", lx - 1, 48, 9, 1); }
        p("#8a9096", 1, 4, 94, 38); p("#c8ced4", 2, 4, 92, 30); p("#e8ecf0", 4, 6, 88, 6); p("#f8fafc", 8, 7, 60, 2);
        p("#a8aeb4", 2, 30, 92, 4); p("#7a8086", 2, 34, 92, 6);
        p("#b0b6bc", 14, 12, 20, 14); p("#d0d6dc", 15, 13, 18, 2); p("#b0b6bc", 62, 12, 20, 14); p("#d0d6dc", 63, 13, 18, 2);
        p("#3a4a6a", 42, 10, 12, 10); p("#5a6a8a", 43, 11, 10, 3); p("#2a2a2a", 47, 20, 2, 4);
        p("#6a6e74", 86, 10, 6, 18); p("#f0d040", 88, 12, 2, 14);
        p("#5a5e64", 0, 22, 3, 8); p("#3a3e44", -2, 24, 3, 4);
      } });
      // a meter at every stall along both curbs; cows in the stalls while they're milking
      const milking = cnd("mk_milking");
      spr.push({ y: 4 * T - 1, draw: () => { for (let i = 0; i < 8; i++) { const p = R(g, (11 + i) * T - ox, 3 * T - oy);
        if (milking) cowRear(p, 1, -12, i, true);
        p("#e8eef4", 4, 8, 6, 6); p("#9ac8f0", 5, 9, 4, 2); p("#2a2a2a", 5, 12, 4, 1); } } });
      spr.push({ y: 8 * T - 1, draw: () => { for (let i = 0; i < 8; i++) { const p = R(g, (11 + i) * T - ox, 7 * T - oy);
        p("#e8eef4", 4, 1, 6, 6); p("#9ac8f0", 5, 2, 4, 2); p("#2a2a2a", 5, 5, 4, 1);
        if (milking) cowRear(p, 1, 9, i + 3, false); } } });
    }
    if (X.mapId === FARM) {
      // two concrete stave silos with steel caps
      for (const [sx0, top, w] of [[31, 1, 2], [33, 2, 2]]) spr.push({ y: 6 * T + 15, draw: () => { const p = R(g, sx0 * T - ox, top * T - oy - 10), h = (7 - top) * T + 10;
        p("rgba(0,0,0,0.25)", 2, h - 2, w * T, 4);
        p("#c8c4b8", 1, 8, w * T - 2, h - 10); p("#e0dcd0", 3, 8, 6, h - 10); p("#a8a498", w * T - 6, 8, 4, h - 10);
        for (let y = 14; y < h - 4; y += 6) p("#b4b0a4", 1, y, w * T - 2, 1);
        p("#9aa2aa", 2, 2, w * T - 4, 7); p("#c4ccd2", 6, 0, w * T - 12, 3); p("#6a7078", 2, 8, w * T - 4, 1);
        p("#5a5e64", w * T - 8, 12, 2, h - 18);
      } });
      // calf hutches: white fiberglass, a bucket on the front, a calf in the door
      for (const hx of [2, 4, 6, 8, 10]) spr.push({ y: 16 * T + 8, draw: () => { const p = R(g, hx * T - ox, 16 * T - oy - 4);
        p("rgba(0,0,0,0.25)", 0, 17, 16, 3); p("#f0f0ea", 1, 3, 14, 15); p("#ffffff", 3, 1, 10, 3); p("#d0d0c8", 1, 15, 14, 3);
        p("#2a2a2a", 4, 9, 8, 8); p("#f4f2ec", 6, 11, 4, 4); p("#1e1e22", 6, 11, 2, 2); p("#e8a8a0", 7, 14, 2, 1);
        p("#c8c8c0", 12, 8, 3, 4); p("#3a6ab0", 12, 9, 3, 3);
      } });
      // the milk can by the mailbox
      spr.push({ y: 11 * T + 12, draw: () => { const p = R(g, 2 * T - ox, 11 * T - oy); p("rgba(0,0,0,0.25)", 3, 14, 10, 2); p("#f4f4ee", 4, 3, 8, 12); p("#d0d0c8", 10, 3, 2, 12); p("#e8e8e0", 5, 1, 6, 2); p("#c83a2a", 6, 7, 4, 4); } });
      // the skid loader, parked by the apron
      spr.push({ y: 9 * T + 14, draw: () => { const p = R(g, 28 * T - ox, 9 * T - oy - 2);
        p("rgba(0,0,0,0.25)", 0, 15, 18, 3); p("#e8a020", 2, 4, 12, 9); p("#2a2a2a", 4, 5, 7, 6); p("#6a8aa8", 5, 6, 5, 3);
        p("#1e1e22", 1, 12, 5, 5); p("#1e1e22", 10, 12, 5, 5); p("#5a5e64", 14, 8, 4, 7); p("#3a3e44", 16, 14, 4, 2);
      } });
      // the co-op's tanker, backed up to the milk house while Mitch is here
      if (cnd("mk_on:mk_mitch")) spr.push({ y: 9 * T + 15, draw: () => { const p = R(g, 8 * T - ox, 8 * T - oy);
        p("#2a2a2a", 93, -10, 2, 30); p("#2a2a2a", 93, -10, 5, 2);
        p("rgba(0,0,0,0.3)", 0, 30, 92, 3);
        p("#e8e8e4", 0, 10, 18, 18); p("#c83a2a", 0, 22, 18, 4); p("#2a3a5a", 2, 12, 10, 7); p("#5a7aa8", 3, 13, 8, 3);
        p("#a8b0b8", 20, 8, 70, 20); p("#e0e6ec", 20, 10, 70, 6); p("#f8fafc", 24, 11, 50, 2); p("#7a8288", 20, 26, 70, 2);
        for (const wx of [4, 30, 46, 74]) { p("#1e1e22", wx, 26, 9, 7); p("#6a6a6a", wx + 3, 28, 3, 3); }
        p("#3a3a3a", 88, 18, 12, 2);
      } });
      // the herd on pasture, May to October by day
      if (cnd("mk_pasture")) for (const [cx, cy, f, v] of [[22, 13, 1, 0], [25, 15, -1, 1], [28, 13, 1, 2], [23, 17, 1, 3], [29, 18, -1, 4], [32, 14, -1, 5], [27, 19, 1, 6], [33, 18, -1, 7]])
        spr.push({ y: cy * T + 14, draw: () => cow(R(g, cx * T - ox, cy * T - oy), -4, 0, f, v) });
    }
  });

  // ===========================================================================
  // The farm: the lane, the door, the yard
  // ===========================================================================
  Object.assign(G.scripts, {
    mk_lane: [
      IF("!mk_seen", [
        IF("mk_dark", [...N("A lane off the Harlan road. At the end of it the house is dark. One light burns over a door at the near end of a long red barn, and another inside the barn.")], [
          IF("mk_milking", [...N("A lane off the Harlan road: a white house, a long red barn with two silos, its near end busy. From inside, a radio, and under it the steady tick of milking machines.")],
            [...N("A lane off the Harlan road: a white house with a porch, a long red barn with two silos, a row of calf hutches, and a small white milk house at the near end of the barn.")]),
        ]),
        IF("weather:snow,sleet,blizzard", [...N("The lane's been plowed one blade wide, straight to the milk house. The milk truck has to get in.")]),
        IF("mk_pasture", [...N("Out past the barn, black-and-white cows are spread over the pasture with their heads down.")]),
        set("mk_seen"),
      ]),
      IF("act==2&mk_on:mk_hank&!mk_away", [call("mk_hook")]),
    ],
    mk_mailbox: [...N("ULRICH on the mailbox, in hand-painted letters. Beside it an old milk can, painted white, with a red U on it.")],
    mk_hutch: [
      ...N("White calf hutches in a row, a bucket clipped to the front of each and a calf in each doorway, chewing whatever's nearest."),
      IF("here:mk_ivy", [say("Ivy", "Don't let that one have your sleeve.")]),
    ],
    mk_barn: [
      IF("mk_pasture", [...N("The barn's big doors stand open for the air. Inside, rows of empty stalls with fresh sawdust, and a radio talking to nobody about corn prices.")],
        [...N("Through the gap in the big doors: the free-stall barn, seventy-some cows on sawdust beds, a feed alley down the middle, and a radio on a beam, turned low.")]),
    ],
    mk_pasture: [
      IF("mk_pasture", [...N("The pasture gate, chained. On the other side, cows grazing, and one standing in the water trough up to her knees.")],
        [...N("The pasture gate, chained. The grass beyond is empty. The herd is in the barn.")]),
    ],
    // the house door: Sunday dinner, the lit house, the dark house, Mass, or nobody (they're working)
    mk_knock: [
      IF("mk_dinner", [call("mk_dinner")], [
        IF("mk_lit", [
          ...N("You knock. Ivy opens the door in a sweatshirt, her hair still wet."),
          say("Ivy", "Dad's asleep in his chair. He's up at four-thirty. Come at milking."),
        ], [
          IF("mk_dark", [...N("The house is dark. A card in the storm door, in marker: MILKING 5 AM & 4:30 PM. SAT 2:30. KNOCK AT THE MILK HOUSE.")], [
            IF("mk_mass", [...N("Nobody's home. A card in the storm door: 5:00 MASS. BACK TO DO CHORES BY 6:15. —H.U.")],
              [...N("You knock. Nobody comes. Everybody's at the barn.")]),
          ]),
        ]),
      ]),
    ],
    // Sunday dinner (11-14): the hook if you haven't met them in Act II; otherwise once, the package's Sunday texture
    mk_dinner: [
      IF("act==2&!mk_met", [
        IF("season:summer&!weather:rain,storm,drizzle", [...N("Sunday dinner is on the porch: chicken and noodles, a pitcher of tea, and a man at the head of the table with a pink ticket next to his plate.")],
          [...N("Ivy opens the door. Behind her, a kitchen that smells of chicken and noodles, and a man at the head of the table with a pink ticket next to his plate.")]),
        ...N("His wife takes it off the table and puts it in her apron pocket. He holds out his hand until she gives it back."),
        call("mk_hook_core"),
      ], [
        IF("mk_dinner_had", [...N("You can hear forks through the door. Sunday dinner. You leave them to it.")], [
          IF("season:summer&!weather:rain,storm,drizzle", [...N("Sunday dinner, on the porch. Ivy's mother sets another plate before anyone says to.")],
            [...N("The kitchen's warm and smells of chicken and noodles. Ivy's mother sets another plate before anyone says to.")]),
          say("Hank", "We went last night, the five o'clock. Sundays we eat."),
          IF("mk_next", [say("Hank", "Ticket was four pounds off this time. Four."), ...N("His wife says, \"Not at the table,\" and he says, \"I'm saying it's good,\" and passes you the potatoes.")],
            [...N("Nobody says anything about milk for almost twenty minutes, which Ivy says afterwards is a record.")]),
          set("mk_dinner_had"),
        ]),
      ]),
    ],
  });

  // ===========================================================================
  // The hook: Hank and the ticket
  // ===========================================================================
  Object.assign(G.scripts, {
    mk_hook: [
      IF("mk_at:mk_hank.pit", [
        ...N("A man in a rubber apron comes over, drying his hands, a pink slip of paper sticking out of his shirt pocket."),
        say("Hank", "Got eight on. Make it quick."),
      ], [
        IF("mk_at:mk_hank.yard", [...N("By the barn a man climbs down off a skid loader and comes over, pulling a pink slip of paper out of his shirt pocket.")],
          [...N("The milk-house door is propped open. Inside, a man in rubber boots stands at a stainless tank reading a pink slip of paper like it might say something different this time. He sees you and comes to the door.")]),
      ]),
      call("mk_hook_core"),
    ],
    mk_hook_core: [
      say("Hank", "Help you?"),
      say("Orion", "Is that a milk ticket?"),
      ...N("He holds it out so you can read it, the way you'd show somebody a bill you can't believe.",
        "PRODUCER: ULRICH. STICK 29 7/16. GAL 1,098. LBS 9,443. TEMP 37. SAMPLE TAKEN. HAULER: M. ZELLNER. Down the side, in pencil: METERS 9,646. SHORT 203."),
      say("Hank", "Every other day the co-op's man sticks my tank and writes that. Two hundred pounds under what my parlor says went in."),
      say("Hank", "Mitch Zellner. Half past four in the morning, eleven years. I've got a clip full of these in there."),
      say("Orion", "And you think he's writing it short."),
      say("Hank", "I've stood right next to him and watched him read it. I can't tell you how he does it. But he does it."),
      IF("here:mk_ivy|mk_dinner", [
        say("Ivy", "It's the tank."),
        say("Hank", "The tank doesn't drive off with my milk."),
        say("Ivy", "The milk's higher at the back."),
        say("Hank", "Then wash it better."),
        set("mk_ivy_said"),
      ]),
      say("Hank", "I'm calling the co-op to get somebody else on this route."),
      say("Orion", "Can I look at the tank first?"),
      say("Hank", "Look at whatever you want. You won't find two hundred pounds in it."),
      set("mk_met"),
      Q("qmk_level", "start", "Hank Ulrich milks about seventy cows on the Harlan road. Every other day the co-op's hauler, Mitch Zellner, sticks the bulk tank and writes the pounds. For months it's come in about two hundred pounds under Hank's parlor meters, and Hank thinks Mitch is shorting him."),
      IF("mk_ivy_said", [Q("qmk_level", "step", "His daughter Ivy says it's the tank: the milk sits higher at the back.")]),
      note("The bulk tank, in the milk house at the near end of the barn."),
    ],
  });

  // ===========================================================================
  // The milk house: the tank, the tell, the measuring, the turn, the shims
  // ===========================================================================
  Object.assign(G.scripts, {
    mk_mh_in: [
      IF("season:winter", [...N("The milk house is warm. A heater on the wall keeps the pipes from freezing, and the concrete floor is wet from the last wash.")],
        [...N("The milk house: white block walls, a wet concrete floor, and the smell of the wash. Through the gap in the far wall, the parlor.")]),
      set("mk_mh_seen"),
    ],
    mk_tank: [
      IF("!quest:qmk_level", [...N("A stainless bulk tank, fifteen hundred gallons, about the size of a small car. A motor for the paddle on top, two lids, and a measuring stick in a bracket by the front lid. Its chart is taped to the wall by the clipboard: inches and sixteenths down one side, gallons down the other.")], [
        IF("questdone:qmk_level", [IF("mk_empty", [...N("The tank, level on its shims, empty and washing. Mitch has pumped it out.")], [...N("The tank, sitting level on its shims. You lift the front lid anyway. The milk meets the wall the same distance down at both ends.")])], [
          IF("!mk_tell", [
            IF("mk_empty", [...N("The tank's empty, and the wash cycle's running: water slapping the inside of the lid, the floor drain gurgling. Nothing to see till there's milk in it again.")], [
              IF("here:mk_ivy", [call("mk_tell_ivy")], [call("mk_tell_self")]),
            ]),
          ], [
            IF("!mk_measured", [call("mk_measure")], [
              IF("!mk_turned", [IF("here:mk_hank", [IF("mk_l_meters", [call("mk_l_turn2")], [call("mk_turn")])], [...N("You've got the numbers. Hank's the one who needs them."), note("Hank. The yard, or the parlor at milking.")])],
                [call("mk_shim")]),
            ]),
          ]),
        ]),
      ]),
    ],
    mk_tell_ivy: [
      IF("mk_at:mk_ivy.pit2", [...N("Ivy comes through from the parlor pulling off her gloves, steps up on the two-step by the tank, and lifts the front lid.")],
        [...N("Ivy puts down a long brush, steps up on the two-step by the tank, and lifts the front lid.")]),
      say("Ivy", "Look where the milk meets the wall."),
      ...N("The milk lies still and white, well down the stainless wall. You note where it meets the wall, against the edge of the lid opening."),
      say("Ivy", "Now the back."),
      ...N("She walks you to the back lid. Here the milk stands a little closer to the top of the wall."),
      say("Ivy", "When Mitch pumps it out there's a ring on the wall where the milk was. It's always higher at the back. Like a finger higher."),
      say("Orion", "Milk lies flat. It can't do anything else."),
      say("Ivy", "Yeah. So the tank's crooked. That's what I've been saying."),
      say("Ivy", "I told him the first week. He said wash it."),
      IF("mk_school&hour<8", [say("Ivy", "I've got the bus at seven twenty-five.")]),
      set("mk_tell"), set("mk_ivy_said"),
      Q("qmk_level", "step", "Ivy's tell: the milk sits closer to the rim at the back of the tank than at the front, about a finger. Milk lies flat. The tank doesn't."),
      note("Measure the tank. Hank's level hangs by the door; there's clear hose at the wash vat."),
    ],
    mk_tell_self: [
      ...N("You step up on the two-step and lift the front lid. The milk lies flat and still, well down the stainless wall. You note where it meets the wall, against the edge of the lid opening."),
      ...N("At the back lid it stands a little closer to the top. You walk back and forth twice to be sure."),
      IF("mk_ivy_said", [say("Orion", "Higher at the back. She's right.")], [say("Orion", "Higher at the back.")]),
      set("mk_tell"),
      Q("qmk_level", "step", "The milk sits closer to the rim at the back of the tank than at the front. Milk lies flat. The tank doesn't."),
      note("Measure the tank. Hank's level hangs by the door; there's clear hose at the wash vat."),
    ],
    mk_measure: [
      CH("Measure it with:", [
        ["Hank's four-foot level", [
          ...N("Hank's level, off its nail by the door. You lay it along the top rail of the tank over the front legs. The bubble runs toward the back.",
            "You lift the back end of the level until the bubble centers and measure the gap under it: a quarter inch, in four feet."),
          say("Orion", "A quarter inch in four feet. The legs are nine feet apart. Nine-sixteenths."),
        ]],
        ["Clear hose and water", [
          ...N("Twenty feet of clear hose off the wash vat, filled at the tap until there's no air left in it. You hold one end at the front legs and lay the other at the back, and wait for the water to stop moving.",
            "Water stands at the same height at both ends of a hose, whatever the hose is lying on. You mark both, then measure each mark down to the top rail."),
          say("Orion", "Nine-sixteenths lower at the back. Over nine feet."),
        ]],
      ]),
      ...N("With the flashlight, under the back of the tank. The two back legs stand on a pad of concrete poured on its own. There's a crack all the way around it, and along its front edge a dark strip of floor that used to be covered.",
        "Two feet behind it is the floor drain. Every wash for years has run past that pad on its way down."),
      say("Orion", "The back pad's gone down."),
      ...N("The stick hangs at the front, four feet ahead of the middle of the tank. Tip the tank nine-sixteenths over nine feet and that end comes up a quarter inch. The stick reads a quarter inch short.",
        "On the wall chart, at the depth Mitch reads it, an inch is about thirty-five gallons."),
      say("Orion", "A quarter inch is almost nine gallons. Seventy-five pounds, every pickup."),
      IF("party:elise", [say("Elise", "Seventy-five isn't two hundred.")]),
      set("mk_measured"),
      Q("qmk_level", "step", "The concrete pad under the tank's back legs has sunk nine-sixteenths of an inch by the floor drain. The stick hangs at the front, so it reads a quarter inch short: about seventy-five pounds a pickup. Hank is two hundred short."),
      // L1: you take the numbers to Hank yourself (mk_hank_talk runs mk_turn)
      IF("here:mk_hank", [note("You've got the numbers. Hank's the one who needs them, and he's in.")], [note("Hank. The yard, or the parlor at milking.")]),
    ],
    // the turn: Hank's version dies, the meters are part of it, and he has to tell Mitch (and Ivy)
    mk_turn: [
      say("Orion", "Hank. The pad under the back of your tank has sunk. Your stick reads a quarter inch short. Seventy-five pounds a pickup."),
      say("Hank", "I'm two hundred short."),
      say("Orion", "Your parlor meters. What are they rated to?"),
      say("Hank", "They're good meters."),
      // L1: you read the rating off a meter yourself (mk_meter, at any stall); Hank, or Ivy, says it as you do
      set("mk_l_meters"), note("The parlor meters, along the stalls past the tank."),
    ],
    mk_l_turn2: [
      IF("here:mk_ivy", [say("Ivy", "Two percent, either way. It's on the sticker.")], [W(600), say("Hank", "Two percent, either way. It's on the sticker.")]),
      say("Orion", "Read level, that ticket's 9,520. You're a hundred and twenty-six apart. That's a percent and a third, inside the sticker."),
      say("Hank", "So the meters are wrong too."),
      say("Orion", "They're close. They're built to tell you which cow gave what. Once the tank's right you set them against it. There's a correction factor in the parlor computer."),
      say("Hank", "Ivy does the computer."),
      W(600),
      say("Hank", "So every cow in that barn gives a percent and a third less than I've been telling people."),
      say("Orion", "On paper."),
      say("Hank", "Paper's what they look at when you sell one. I've sold cows off those numbers."),
      W(900),
      ...N("He takes the clip of tickets off its nail and looks at the top one for a while, and puts it back."),
      say("Hank", "I stood right there and watched him."),
      IF("here:mk_mitch", [
        ...N("Mitch is at the tank with his clipboard. Hank goes over to him."),
        say("Hank", "Mitch."),
        say("Mitch", "Hank."),
        say("Hank", "It was the tank. Back pad's sunk. Your stick was right. Every time."),
        W(900),
        say("Mitch", "Huh."),
        say("Mitch", "I'll put it on the ticket. TANK OFF LEVEL. Field man'll want to come look, and somebody's got to redo your chart."),
        set("mk_told_mitch"),
      ], [
        ...N("He tears a sheet off the pad by the phone, and writes on it against the side of the tank, in capitals, taking his time. He clips it on top of the tickets.",
          "MITCH. IT WAS THE TANK. BACK PAD SUNK. YOUR STICK WAS RIGHT. COFFEE'S FOR YOU. —HANK",
          "He goes out and comes back with a steel thermos, and stands it on the sill under the clipboard, empty. He'll fill it the morning Mitch comes, he says."),
        say("Orion", "When's he back?"),
        say("Hank", "{mk_NextPick}. Half past four."),
        set("mk_note"),
      ]),
      // L1: Hank owning up to Ivy waits until you go to her (mk_ivy_talk), or plays before the shims (mk_shim)
      IF("here:mk_ivy", [note("Ivy said it the first week.")]),
      set("mk_turned"),
      Q("qmk_level", "step", "Seventy-five pounds a pickup was the tank. The rest is Hank's parlor meters, a percent and a third high, inside their rating. Nobody was shorting anybody. Hank has owned up to Mitch, and his herd gives less on paper than he's been telling buyers."),
      note("Shim the back of the tank. Hank has a jack."),
    ],
    mk_ivy_right: [
      say("Hank", "Ivy."),
      ...N("She looks up."),
      say("Hank", "You said the back. The first week."),
      say("Ivy", "I said it a lot of weeks."),
      say("Hank", "You were right. I should have looked."),
      W(600),
      say("Ivy", "I'll fix the meters."),
      IF("mk_at:mk_ivy.vat", [...N("She goes back to the outlet valve and scrubs it a good while longer than it needs.")], [...N("She goes back down the row to the next cow.")]),
      set("mk_ivy_line"),
    ],
    mk_back: [
      IF(ON + "&mk_turned", [call("mk_shim")], [
        IF("mk_done", [IF("mk_next", [...N("Under the back legs, steel shims under both feet, and a bead of caulk around the pad where the wash water used to get in.")], [...N("Under the back legs, steel shims under both feet. The hose hangs coiled on a nail, still full of water.")])],
          [...N("The back of the tank: the outlet valve with its cap on, the two back legs, and two feet behind them the floor drain.")]),
      ]),
    ],
    mk_shim: [
      IF("!mk_on:mk_hank", [...N("Not without Hank. It's his tank, and his jack."), note("Hank, when he's back on the farm.")], [
        IF("!here:mk_hank", [...N("Hank comes in from the yard, wiping his hands.")]),
        IF("!mk_ivy_line&here:mk_ivy", [call("mk_ivy_right")]),
        ...N("Hank brings a bottle jack and a block of oak from under the wash vat and sets them under the back crossmember. You lay the clear hose along the tank, full of water, an end at each pair of legs. He pumps slowly. You watch the water."),
        IF("mk_empty", [...N("The frame ticks. Inside the empty tank the wash water runs to the other end.")], [...N("The frame ticks. The milk shivers and lies flat again.")]),
        ...N("At nine-sixteenths he holds it. From a coffee can of steel shims the installers left, you slide plates under both back feet until they sit tight.",
          "He lets it down. The water in the hose stands at the same mark at both ends."),
        say("Orion", "Level."),
        say("Hank", "So the chart's good again."),
        say("Orion", "The tank's back where it was when they made the chart. But it's been moved. The state will want to check it."),
        say("Hank", "I'll call them. And I'll caulk around that pad before it does it again."),
        set("mk_done"), ["mk_mark"],
        Q("qmk_level", "done", "The pad under the back legs had sunk nine-sixteenths, so the stick read a quarter inch short, and Hank's meters run a little high. The tank is shimmed level. Hank has owned up to Mitch, the state will come to check the chart, and every cow in the barn just got a little worse on paper."),
      ]),
    ],
    // the clipboard: the tickets, the note, the coda
    mk_clip: [
      IF("mk_later", [...N("Taped beside the clipboard, a new chart for the tank, with a new date at the top and the state's seal on it. The old one is still underneath.")]),
      IF("mk_next", [...N("On top of the clip, the latest ticket. STICK 29 3/4. GAL 1,109. LBS 9,537. In Hank's pencil beside it: METERS 9,541. Nothing circled.")], [
        IF("mk_note&!mk_done", [...N("Hank's note on top of the tickets, and the thermos on the sill under it.")], [
          IF(ON, [...N("A clip of pink tickets an inch thick. The top ones have METERS and SHORT down the side in Hank's pencil, SHORT circled. The ones underneath are clean. He didn't start writing on them right away.")],
            [...N("A clipboard on a nail: the last pickup ticket on top, and behind it the state inspector's last visit, initialed.")]),
        ]),
      ]),
    ],
    mk_vat: [...N("A double wash vat, a box of filter socks, a jug of acid rinse. A long brush on a hook, its bristles worn down on one side.")],
    mk_meter: [...N("A milk meter at the stall: a clear jar and a small screen that tells you what each cow gave, to a tenth of a pound. A sticker on the side: ACCURACY ±2%."),
      IF("mk_l_meters&!mk_turned&here:mk_hank", [call("mk_l_turn2")])],
  });

  // ===========================================================================
  // People: Hank, Ivy, Mitch (and Chapter 2, "Pickup")
  // ===========================================================================
  Object.assign(G.scripts, {
    mk_hank_talk: [
      IF("act==2&!mk_met", [call("mk_hook")], [
        IF("!quest:qmk_level", [IF("mk_milking", [say("Hank", "We're milking. Come back after.")], [say("Hank", "Ulrich. Help you?")])], [
          IF("questdone:qmk_level", [
            IF("mk_next", [say("Hank", "Four pounds off. Ivy set the meters against the tank.")], [say("Hank", "Mitch comes {mk_nextpick}. We'll see.")]),
          ], [
            IF("!mk_tell", [say("Hank", "Tank's in the milk house. Look all you want.")], [
              IF("!mk_measured", [say("Hank", "Level's on the nail by the door.")], [
                IF("!mk_turned", [IF("mk_l_meters", [call("mk_l_turn2")], [call("mk_turn")])], [say("Hank", "Jack's under the wash vat. Back of the tank.")]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
    mk_ivy_talk: [
      IF(ON + "&!mk_tell", [
        IF("mk_empty", [say("Ivy", "It's washing. Come back when there's milk in it.")], [
          IF("mk_at:mk_ivy.hutch", [
            say("Ivy", "It's the tank. Lift the lid at the front and then at the back and look where the milk is."),
            say("Ivy", "I'm not supposed to say it anymore."),
            set("mk_ivy_said"),
          ], [call("mk_tell_ivy")]),
        ]),
      ], [IF("mk_turned&!mk_ivy_line&here:mk_hank", [call("mk_ivy_right")], [
        IF("mk_turned&!mk_ivy_line&!here:mk_hank", [
          say("Ivy", "Dad told me."),
          say("Orion", "Told you what?"),
          IF("mk_note", [say("Ivy", "That I was right. He wrote it to Mitch, too. Not the me part.")], [say("Ivy", "That I was right. He told Mitch, too. Not the me part.")]),
          set("mk_ivy_line"),
        ], [
          IF("mk_school&hour<8", [say("Ivy", "Bus is at seven twenty-five. I still smell like the barn.")], [
            IF("wd:sat,sun", [say("Ivy", "Saturdays we milk at two-thirty so we make the five o'clock Mass. Dad showers in four minutes.")],
              [say("Ivy", "Don't step in the drain.")]),
          ]),
        ]),
      ])]),
    ],
    mk_mitch_talk: [
      IF("questdone:qmk_level&!mk_pickup_seen", [call("mk_pickup")], [
        IF(ON + "&!mk_turned", [
          ...N("The hauler looks up from his clipboard. Co-op jacket, a pen on a string round his neck."),
          say("Mitch", "Hank's quit saying good morning. Now I read the stick out loud, so he hears every number."),
          ...N("He goes back to his clipboard."),
        ], [say("Mitch", "Mitch Zellner, co-op. If you want Hank, he's around. He's always around.")]),
      ]),
    ],
    // Chapter 2: a pickup after the fix (missable: pickup days 04:30-05:00)
    mk_pickup: [
      ...N("The co-op's tanker is backed up to the milk house with its lights on. Mitch Zellner washes his hands at the vat before he touches anything.",
        "The temperature first: thirty-seven on the tank's own dial, thirty-seven on the probe he carries. He looks at the milk and smells it and writes both down.",
        "Then the stick, while the milk is still. He wipes it dry, drops it into its bracket, lifts it, and reads the wet line. He wipes it and does it again."),
      say("Mitch", "Twenty-nine and three-quarters. Twice."),
      ...N("He starts the paddle and lets it run the full five minutes by his own watch. Then a sterile dipper, a sample vial with the farm's number on it, and the vial into a cooler of ice on the truck step.",
        "Then the hose through the port, the pump, and the ticket, filled out on his knee."),
      IF("mk_note", [...N("He sets Hank's thermos on the sill, rinsed out.")]),
      say("Mitch", "Eleven years I've been on this route, Hank."),
      say("Hank", "I know."),
      say("Mitch", "You could've asked me."),
      say("Hank", "I stood right there every time. I didn't know what I was looking at."),
      W(900),
      say("Mitch", "Fair enough."),
      ...N("He tears off the farm's copy. Hank reads it and writes the meters beside it in pencil, and doesn't circle anything."),
      set("mk_pickup_seen"),
    ],
  });

  // ===========================================================================
  // Party talks (prio 1, on this package's maps)
  // ===========================================================================
  Object.assign(G.talks, {
    mk_tk_eye: { who: ["elise"], map: [FARM, MH], prio: 1, cond: "questdone:qmk_level", lines: [
      ["Elise", "The tank read low and the meters read high. If they'd gone opposite ways, the numbers would have matched."],
      ["Orion", "And he'd still be paid for seventy-five pounds less, every pickup."],
      ["Elise", "And he'd never have gone looking."],
    ] },
    mk_tk_truck: { who: ["cal"], map: [FARM, MH], prio: 1, cond: "questdone:qmk_level", lines: [
      ["Cal", "I did the brakes on a co-op milk truck once. The driver wouldn't let me near the tank end."],
      ["Orion", "It's sealed."],
      ["Cal", "Sealed and signed for. Every farm's vial rides in the cooler. If a load comes in bad at the plant, they test the vials till they know whose it was."],
      ["Cal", "Paper on every gallon, back to the farm. I didn't think anybody still did it that way."],
    ] },
  });
})(window.GAME);

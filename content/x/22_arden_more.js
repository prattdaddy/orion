// ORION Retro expansion, R1: Arden town (content/x/22_arden_more.js). Prefix ta_ (maps, scripts, flags, items, quests qta_).
// EXPANSION.md §3.1, §4.2 (Halloween, Arden football), §4.4 L24, §6 row R1. Real clock, real date (§8 owner decisions).
//
// MAPS (ids pinned in §3.1, plus the bar)
//   ta_maple        Maple's west end, Oak Street, Elm Lane and the Loop. From arden's Maple Street, west edge.
//   ta_hale_house   Dolores Hale's front room and Gene's study. Arden, Mrs. Hale's door, 7:00-20:00 (then D2's knock).
//   ta_mercer_yard  The Mercer back yard, back porch and garage. Arden, up the west side of the Mercer house.
//   ta_foundry      Foundry Lane's west end: duplexes, Local 112's hall, the Coles' old house, the Tap.
//   ta_bar          The Tap. Mo's bar, 4 p.m. to 2 a.m. (G.ppBar from 14_people.js brings Mo and the regulars).
//   ta_courier      The Arden Courier, upstairs at the Mart block. Ed Brandt. The morgue door (A3).
//   ta_library      Arden Public Library, 1912, on Maple. Tuesday, Thursday, Saturday. The book drop never closes.
//   ta_field        Arden High's field. Friday night lights, real Fridays in season. Saturday soccer belongs to A5.
//   ta_parish       St. Brigid's hall and rectory kitchen. From the church's side door or arden's east lawn.
//   ta_lantern_back The Lantern's kitchen. From the back lot or behind the counter.
// SCENES: Halloween on Oak (holiday:trickortreat = Oct 31, 17-21; pumpkins from the 24th, missable), Friday night lights (ta_football window, Fri 18-22,
//   missable), Tuesday trivia at the Tap (19-22), Ray's pies at the Lantern's back door (5-6). Quest: qta_overdue.
// TIME DRESSING on other files' maps: the S&L queue (weekday mornings, Friday payday), the Valley Motel lobby TV,
//   the Mart's Thursday truck. Doors with real hours use the term ta_in:<person>.<map> (open while the keeper is in).
// Pushes onto other files' data (add-only): warps/events/props on arden, mercer_house, church, lantern, arden_bank,
//   valley_motel, arden_mart; schedule entries for kaylee and albee (Halloween), hale (evenings at home, appended so
//   D2's entries still win); G.calendar.holidays.ta_football; G.ppBar.attach("ta_bar").
// Flags read from other files: tn_cloud_gray, tn_paint_bought, tn_wreath_down, questdone:qco_night_line, has:sy_barometer.
// Every flag set here is ta_*. No main-path flag, item or trigger is touched.
//
// FOR THE ARC PACKAGES (markers; push with addNpc/addEvent at these):
//   ta_maple: loop_start [38,10] (Leah's Loop, A1), loop_bench [36,13], albee_step [5,18]
//   ta_courier: morgue_door [13,1] (stand here; the door tile is [13,0]) (A3 nr_morgue)
//   ta_field: soccer [16,13], sideline [16,9], bleachers [12,4] (A5 Saturday soccer)
//   ta_parish: chairs [6,4], kitchen [17,4], basement [22,2] (stand here; the stairs are [22,1]) (A6)
//   ta_lantern_back: kitchen_phone [2,2], sarah_table [11,5], back_door [14,1] (A7, Biscuit)
//   ta_foundry: cole_house [7,16], hall_door [24,7] (A5 qar_cole_file)
//   ta_hale_house: chair [10,4], study [3,2]
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "conds", "condCheck", "hooks"]) G[k] = G[k] || {};
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);

  // ===========================================================================
  // Helpers
  // ===========================================================================
  const solid = (ch) => (G.tiles[ch] || [0, 1])[1];
  const taken = (m, x, y) => [].concat(m.npcs || [], m.events || [], m.warps || []).some((o) => o.x === x && o.y === y);
  function spot(mapId, x, y, allowSolid) {
    const m = G.maps[mapId];
    for (let r = 0; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const tx = x + dx, ty = y + dy, ch = (m.tiles[ty] || "")[tx];
      if (ch && (allowSolid || !solid(ch)) && !taken(m, tx, ty)) return [tx, ty];
    }
    throw new Error(`no free tile near ${mapId} ${x},${y}`);
  }
  function addNpc(mapId, n) { const m = G.maps[mapId]; if (!m) return; const [x, y] = spot(mapId, n.x, n.y); (m.npcs = m.npcs || []).push(Object.assign({}, n, { x, y })); }
  function addEvent(mapId, e) { const m = G.maps[mapId]; if (!m) return; const [x, y] = spot(mapId, e.x, e.y, e.on === "act"); (m.events = m.events || []).push(Object.assign({}, e, { x, y })); }
  function addWarp(mapId, w) { const m = G.maps[mapId]; if (!m) return; (m.warps = m.warps || []).push(w); }
  function addProps(mapId, list) { const m = G.maps[mapId]; if (!m) return; (m.props = m.props || []).push(...list); }
  function addLights(mapId, list) { const m = G.maps[mapId]; if (!m) return; (m.lights = m.lights || []).push(...list); }
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      hline(x0, x1, y, c) { for (let x = x0; x <= x1; x++) this.set(x, y, c); },
      vline(x, y0, y1, c) { for (let y = y0; y <= y1; y++) this.set(x, y, c); },
      row(y, x, s) { for (let i = 0; i < s.length; i++) this.set(x + i, y, s[i]); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  // a house: roof rows over a window row over a door row; returns the door
  function bldg(g, x, y, bw, bh, ddx) {
    g.rect(x, y, bw, bh - 2, "R");
    for (let i = 0; i < bw; i++) { g.set(x + i, y + bh - 2, i % 2 ? "W" : "#"); g.set(x + i, y + bh - 1, "#"); }
    g.set(x + ddx, y + bh - 1, "D");
    return [x + ddx, y + bh - 1];
  }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const take = (i, n) => ["take", i, n || 1];
  const W = (ms) => ["wait", ms];
  const Q = (id, op, line) => ["quest", id, op, line];
  const once = (flag, first, after) => IF("!" + flag, [set(flag), ...first], after || []);
  const chests = {};
  function chest(flag, text, items, gold) {
    chests[flag] = [...N(text), ...items.map(([i, n]) => give(i, n)), ...(gold ? [["gold", gold]] : []), ["sfx", "item"], set(flag)];
    return flag;
  }
  const chestEv = (x, y, flag) => ({ x, y, on: "act", script: flag, cond: "!" + flag });

  // ta_in:<person>.<map>  true while that person's schedule puts them on that map (a door that's open while the keeper is in)
  G.conds.ta_in = (arg, S, X) => {
    const [pid, mid] = String(arg).split("."), L = G.life, p = G.people[pid];
    if (L && L.addTimeTerm && !G.conds.ta_in.reg) { L.addTimeTerm("ta_in"); G.conds.ta_in.reg = 1; }
    if (!L || !L.resolve || !p) return true;
    const e = L.resolve(p, S, X);
    return !!e && e.map === mid;
  };
  G.condCheck.ta_in = (arg, where, E) => { const [pid, mid] = String(arg).split("."); if (!G.people[pid]) E(`${where}: ta_in:${pid} is not a person`); if (!mid) E(`${where}: ta_in needs <person>.<map>`); };
  on("boot", () => { if (G.life && G.life.addTimeTerm) G.life.addTimeTerm("ta_in"); });

  // Arden High football: regular season through the first playoff Friday (real date at home)
  G.calendar = G.calendar || {}; G.calendar.holidays = G.calendar.holidays || {};
  G.calendar.holidays.ta_football = { from: "08-21", to: "11-20" };
  const GAME_ON = "wd:fri&hour>=18&hour<22&holiday:ta_football";
  const HALLOWEEN = { holiday: "trickortreat", hour: "17-21" };

  // ===========================================================================
  // Looks, portraits, items, quest
  // ===========================================================================
  Object.assign(G.looks, {
    ta_ed: { hair: "#d8d4cc", skin: "#e8bf9a", shirt: "#8a7a5a", pants: "#3a3a40", style: "short", acc: ["glasses"] },
    ta_teague: { hair: "#e6e2dc", skin: "#f0cdb0", shirt: "#7a4a6a", pants: "#3a3040", style: "bun", acc: ["glasses"] },
    ta_owen: { hair: "#4a3020", skin: "#e8c09a", shirt: "#3a6ab0", pants: "#4a4a52", style: "hood", small: true },
    ta_sheet: { hair: "#5a8ae0", skin: "#6a96e6", shirt: "#5a8ae0", pants: "#5a8ae0", style: "robe", small: true },
    ta_clock: { hair: "#e0b050", skin: "#f3d2b6", shirt: "#f4f0e2", pants: "#2a2a30", style: "long", small: true },
    ta_volcano: { hair: "#e8501e", skin: "#f0c8a2", shirt: "#6a4628", pants: "#5a3a20", style: "long", small: true },
    ta_lisowski: { hair: "#5a4a40", skin: "#efcaa8", shirt: "#a85a4a", pants: "#3a3040", style: "bun" },
    ta_petrakis: { hair: "#bcbcbc", skin: "#d8a47e", shirt: "#4a5a7a", pants: "#3a3428", style: "cap" },
    ta_coach: { hair: "#3a2a1a", skin: "#d9a982", shirt: "#8a1a24", pants: "#2a2a30", style: "cap" },
    ta_home: { hair: "#8a1a24", skin: "#e0b48c", shirt: "#8a1a24", pants: "#e8e4dc", style: "cap" },
    ta_away: { hair: "#1a3a6a", skin: "#c89470", shirt: "#e8e4dc", pants: "#1a3a6a", style: "cap" },
    ta_kid2: { hair: "#1a1410", skin: "#9a6848", shirt: "#e8c030", pants: "#3a5a3a", style: "short", small: true },
    ta_fan: { hair: "#6a4a2a", skin: "#efc6a4", shirt: "#8a1a24", pants: "#2e3448", style: "coat" },
  });
  Object.assign(G.portraits, {
    Ed: "ta_ed", "Mrs. Teague": "ta_teague", Owen: "ta_owen", "Mrs. Lisowski": "ta_lisowski", "Mr. Petrakis": "ta_petrakis",
    Coach: "ta_coach", Mo: "pp_mo", Kline: "kline", Hollis: "tn_hollis",
  });
  Object.assign(G.items, {
    ta_almanac: { name: "Overdue Library Book", kind: "key", desc: "Weather for the Amateur Observer. Arden Public Library. The card says HALE, G., due back November 5, 1987." },
    ta_fun_size: { name: "Fun Size Bar", kind: "use", effect: { hp: 35 }, price: 0, desc: "From Mrs. Albee's bowl. Two bites if you're careful. Restores 35 HP." },
    ta_cocoa: { name: "Boosters Hot Chocolate", kind: "use", effect: { hp: 50 }, price: 2, desc: "Styrofoam, a dollar, made from a packet by a parent. Restores 50 HP." },
    ta_pretzel: { name: "Bar Pretzel", kind: "use", effect: { hp: 45 }, price: 3, desc: "From the jar on the Tap's counter. Restores 45 HP." },
  });
  G.quests.qta_overdue = { name: "Due Back", region: "Arden", giver: "Mrs. Hale", desc: "A library book on Gene Hale's shelf, due back in 1987.", reward: "Field Notes x2" };
  G.shops.ta_boosters = ["ta_cocoa", "coffee"];
  G.shops.ta_tap = ["ta_pretzel", "coffee", "energy_drink"];

  // ===========================================================================
  // MAP: ta_maple (48 x 24). Maple's west end, Oak Street, Elm Lane, the Loop.
  // ===========================================================================
  const M = Grid(48, 24, ".");
  M.hline(0, 47, 0, "T"); M.hline(0, 47, 23, "T"); M.vline(0, 0, 23, "T"); M.vline(47, 0, 23, "T");
  // north side of Maple: doors on y5
  const dSki = bldg(M, 2, 1, 7, 5, 3), dOwen = bldg(M, 11, 1, 7, 5, 4);
  M.rect(20, 1, 11, 3, "R"); M.row(4, 20, "#W#W#W#W#W#"); M.row(5, 20, "##a#aDa#a##");
  const dLib = [25, 5];
  const dH3 = bldg(M, 33, 1, 7, 5, 3), dH4 = bldg(M, 41, 1, 5, 5, 2);
  for (const [x, y, c] of [[9, 5, ")"], [10, 5, "L"], [18, 5, "L"], [19, 5, ")"], [31, 5, ")"], [32, 5, "L"], [40, 5, "L"], [9, 1, "T"], [19, 2, "T"], [9, 17, ")"], [17, 17, ")"], [31, 1, "T"], [46, 2, "T"], [1, 3, "T"]]) M.set(x, y, c);
  // Maple Street
  M.hline(1, 47, 6, '"'); M.hline(1, 47, 7, "="); M.hline(1, 47, 8, "="); M.hline(1, 47, 9, '"');
  for (const x of [5, 16, 34, 44]) M.set(x, 10, "L");
  // Elm Lane
  M.vline(26, 10, 17, "="); M.vline(27, 10, 17, "=");
  // Oak Street's houses, back gardens to Maple
  M.hline(1, 24, 11, "f");
  for (const [x, y, c] of [[3, 12, "w"], [4, 12, "w"], [7, 12, "T"], [12, 12, "0"], [15, 12, "w"], [20, 12, "T"], [23, 12, "w"], [9, 14, "T"], [17, 15, "T"], [1, 13, "T"], [25, 13, "T"], [28, 15, "T"]]) M.set(x, y, c);
  const dAlbee = bldg(M, 2, 13, 7, 5, 3), dH6 = bldg(M, 10, 13, 7, 5, 3), dDomb = bldg(M, 18, 13, 7, 5, 3);
  // the Loop: a gravel ring round the south lawn
  M.hline(29, 45, 11, ":"); M.hline(29, 45, 17, ":"); M.vline(29, 11, 17, ":"); M.vline(45, 11, 17, ":"); M.set(37, 10, ":");
  for (const [x, y, c] of [[32, 13, "1"], [33, 13, "1"], [36, 12, "b"], [41, 16, "b"], [43, 12, "T"], [31, 15, "T"], [35, 15, "w"], [36, 15, "w"], [31, 12, "0"], [44, 15, "0"], [38, 14, "w"], [46, 12, "T"], [46, 16, "T"]]) M.set(x, y, c);
  M.rect(39, 13, 3, 2, "~"); M.set(44, 16, "E"); M.set(1, 12, "E");
  // Oak Street; the path down to the high school
  M.hline(1, 46, 18, '"'); M.hline(1, 46, 19, "="); M.hline(1, 46, 20, "=");
  M.set(9, 20, "C"); M.set(31, 19, "C");
  M.vline(36, 21, 23, ":"); M.vline(37, 21, 23, ":"); M.set(38, 22, "E");
  for (const [x, y] of [[3, 22], [8, 21], [14, 22], [19, 21], [24, 22], [29, 21], [33, 22], [41, 21], [44, 22], [46, 21], [1, 21]]) M.set(x, y, "T");
  G.maps.ta_maple = {
    name: "Oak Street", music: "town", tiles: M.rows(), entry: [45, 7],
    markers: { entry: [45, 7], from_arden: [46, 8], from_field: [36, 21], loop_start: [38, 10], loop_bench: [36, 13], albee_step: [5, 18], lib_out: [25, 6] },
    amb: { early: "birds:0.6", morning: "birds:0.7+traffic:0.2", afternoon: "birds:0.4+traffic:0.2", evening: "crickets:0.3", night: "crickets:0.5", late: "quiet" },
    npcs: [
      { id: "ta_owen", x: 31, y: 17, look: "ta_owen", dir: "left", talk: "ta_owen_talk", pose: "kneel", hour: "15-17", cond: "!holiday:trickortreat&!weather:rain,storm,snow,sleet,drizzle" },
      // Halloween: Josie and Owen (Kaylee and Mrs. Albee are people; their entries are pushed below)
      { id: "ta_hw_josie", x: 4, y: 18, look: "ta_volcano", dir: "up", talk: "ta_hw_josie", holiday: "trickortreat", hour: "17-21", cond: "act<=6" },
      { id: "ta_hw_owen", x: 7, y: 18, look: "ta_sheet", dir: "up", talk: "ta_hw_owen", holiday: "trickortreat", hour: "17-21", cond: "act<=6" },
    ],
    events: [
      { x: dSki[0], y: dSki[1], on: "act", script: "ta_door_ski" },
      { x: dOwen[0], y: dOwen[1], on: "act", script: "ta_door_quiet" },
      { x: dAlbee[0], y: dAlbee[1], on: "act", script: "ta_door_albee" },
      { x: dDomb[0], y: dDomb[1], on: "act", script: "ta_door_quiet", cond: "!x5_met" },
      { x: dH6[0], y: dH6[1], on: "act", script: "ta_door_quiet" }, { x: dH3[0], y: dH3[1], on: "act", script: "ta_door_quiet" }, { x: dH4[0], y: dH4[1], on: "act", script: "ta_door_quiet" },
      { x: 30, y: 17, on: "act", script: "ta_chalk" }, { x: 32, y: 17, on: "act", script: "ta_chalk" },
      { x: 38, y: 22, on: "act", script: "ta_hs_sign" },
      { x: 30, y: 5, on: "act", script: "ta_lib_sign" },
      chestEv(44, 16, chest("ta_c_loop", "Under the bench, a lost mitten clipped to a lunch bag nobody came back for. Inside: two coffees in a thermos sleeve and a hand warmer.", [["coffee", 2], ["hand_warmer", 1]])),
      chestEv(1, 12, chest("ta_c_fence", "Behind the end fence, a coffee can of nails and a first aid kit somebody kept for the garden. The garden got it twice, by the dents.", [["first_aid", 1]])),
    ],
    warps: [
      ...[6, 7, 8, 9].map((y) => ({ x: 47, y, to: "arden", x2: 2, y2: y < 8 ? 33 : 34 })),
      { x: 36, y: 23, to: "ta_field", at: "entry" }, { x: 37, y: 23, to: "ta_field", at: "entry" },
      { x: dLib[0], y: dLib[1], to: "ta_library", closed: { cond: "!ta_in:ta_teague.ta_library", script: "ta_lib_closed" } },
    ],
    props: [
      { x: 3, y: 6, t: "pumpkin", cond: "holiday:halloween" }, { x: 14, y: 6, t: "pumpkin", cond: "holiday:halloween" },
      { x: 37, y: 6, t: "pumpkins", cond: "holiday:halloween" }, { x: 3, y: 18, t: "pumpkins", cond: "holiday:halloween" },
      { x: 19, y: 18, t: "hay", cond: "holiday:halloween" }, { x: 20, y: 18, t: "pumpkins", cond: "holiday:halloween" },
      { x: 23, y: 18, t: "cornstalks", cond: "holiday:halloween" }, { x: 24, y: 18, t: "pumpkin", cond: "holiday:halloween" },
      { x: 13, y: 12, t: "leafpile", cond: "season:autumn" }, { x: 40, y: 21, t: "leafpile", cond: "season:autumn" }, { x: 6, y: 10, t: "leafpile", cond: "season:autumn" },
      { x: 9, y: 4, t: "mailbox" },
      { x: 36, y: 5, t: "porchlight", light: "ta_h3" }, { x: 6, y: 17, t: "porchlight", light: "ta_albee" }, { x: 22, y: 17, t: "porchlight", light: "ta_domb" },
    ],
    lights: [{ id: "ta_h3", x: 36, y: 6, r: 34 }, { id: "ta_albee", x: 6, y: 18, r: 34 }, { id: "ta_domb", x: 22, y: 18, r: 34 }, { id: "ta_lib", x: 25, y: 6, r: 44, color: "#ffd890" }],
  };

  // ===========================================================================
  // MAP: ta_hale_house (16 x 9)
  // ===========================================================================
  G.maps.ta_hale_house = {
    name: "The Hale House", music: "home", entry: [8, 7],
    tiles: [
      "----------------",
      "-kkkE(-_quoK__p-",
      "-_____-________-",
      "-_j___-__hhh___-",
      "-_____________v-",
      "-rrr__-__rrr___-",
      "-p____-_______n-",
      "-______________-",
      "--------D-------",
    ],
    markers: { entry: [8, 7], chair: [10, 4], study: [3, 2] },
    amb: { any: "quiet" },
    npcs: [],
    events: [
      { x: 1, y: 1, on: "act", script: "ta_hale_logs" }, { x: 2, y: 1, on: "act", script: "ta_hale_logs" }, { x: 3, y: 1, on: "act", script: "ta_hale_logs" },
      { x: 4, y: 1, on: "act", script: "ta_hale_desk" }, { x: 5, y: 1, on: "act", script: "ta_hale_radio" },
      { x: 14, y: 4, on: "act", script: "ta_hale_tv" },
      { x: 8, y: 7, on: "step", script: "ta_hale_in" },
    ],
    warps: [{ x: 8, y: 8, to: "arden", x2: 15, y2: 33 }],
  };

  // ===========================================================================
  // MAP: ta_mercer_yard (22 x 12). The back of the house, the garage, Leah's beds.
  // ===========================================================================
  const Y = Grid(22, 12, ".");
  Y.hline(0, 21, 0, "T"); Y.vline(0, 0, 11, "T"); Y.vline(21, 0, 11, "T"); Y.hline(0, 21, 11, "T");
  Y.rect(2, 1, 10, 2, "R"); Y.row(3, 2, "#W#W##W#W#"); Y.row(4, 2, "####D#####");
  Y.rect(14, 1, 6, 2, "R"); Y.row(3, 14, "#WWWW#"); Y.row(4, 14, "##DD##");
  Y.hline(1, 20, 10, "f"); Y.set(2, 10, ":"); Y.set(3, 10, ":"); Y.set(1, 10, "f");
  Y.vline(13, 1, 4, "f"); Y.set(20, 2, "E");
  Y.hline(4, 8, 5, "_"); Y.set(6, 5, "_");                 // the back porch boards
  Y.hline(15, 18, 5, ":"); Y.hline(15, 18, 6, ":"); Y.hline(15, 18, 7, ":"); Y.hline(15, 18, 8, ":"); Y.hline(15, 18, 9, ":"); // the drive
  for (const [x, y, c] of [[3, 7, "j"], [4, 7, "j"], [2, 8, ","], [2, 9, ","], [3, 8, ","], [10, 8, ","], [11, 8, ","], [10, 9, ","], [11, 9, ","], [12, 8, "w"], [19, 9, "T"], [1, 5, "T"], [12, 5, "b"], [20, 6, "T"]]) Y.set(x, y, c);
  G.maps.ta_mercer_yard = {
    name: "The Back Yard", music: "home", tiles: Y.rows(), entry: [2, 9],
    markers: { entry: [2, 9], porch: [6, 5], garage: [16, 5] },
    events: [
      { x: 4, y: 5, on: "act", script: "ta_yard_cans" },
      { x: 16, y: 4, on: "act", script: "ta_yard_garage" }, { x: 17, y: 4, on: "act", script: "ta_yard_garage" },
      { x: 10, y: 8, on: "act", script: "ta_yard_beds" }, { x: 11, y: 9, on: "act", script: "ta_yard_beds" },
      chestEv(20, 2, chest("ta_c_shed", "Behind the garage, a coffee can of loose screws, a work light, and a first aid kit with Leah's label maker all over it: FOR WHEN YOU DO SOMETHING. AGAIN.", [["first_aid", 1], ["energy_drink", 1]])),
    ],
    // the back door goes in only; leaving the house is by the front, where the story keeps its Act VII door
    warps: [{ x: 2, y: 10, to: "arden", x2: 2, y2: 29 }, { x: 3, y: 10, to: "arden", x2: 2, y2: 29 }, { x: 6, y: 4, to: "mercer_house", x2: 2, y2: 8, cond: "a5_home|act<5|act>=6", locked: "ta_yard_locked" }],
    props: [
      { x: 7, y: 5, t: "porchlight", light: "ta_porch_a" }, { x: 7, y: 5, t: "porchlight", light: "ta_porch_b" },
      { x: 4, y: 5, t: "bucket" }, { x: 5, y: 5, t: "box", cond: "tn_paint_bought&!tn_cloud_gray" },
    ],
    // the porch light: on, then off in Act V, then on again (ORION's own thread; the ending card is the only place it's said)
    lights: [{ id: "ta_porch_a", x: 7, y: 5, r: 40, color: "#ffd27a", cond: "act<5" }, { id: "ta_porch_b", x: 7, y: 5, r: 40, color: "#ffd27a", cond: "act>=6" }],
  };

  // ===========================================================================
  // MAP: ta_foundry (44 x 20). Foundry Lane past the duplexes.
  // ===========================================================================
  const F = Grid(44, 20, ".");
  F.hline(0, 43, 0, "T"); F.hline(0, 43, 19, "T"); F.vline(0, 0, 19, "T"); F.vline(43, 0, 19, "T");
  F.hline(1, 42, 1, "f");                                                    // the old works fence
  for (let x = 2; x < 42; x += 3) F.set(x, 0, "T");
  const dDupA = bldg(F, 3, 2, 7, 5, 2), dDupA2 = [8, 6]; F.set(8, 6, "D");
  const dPet = bldg(F, 11, 2, 7, 5, 2), dPet2 = [16, 6]; F.set(16, 6, "D");
  F.rect(20, 1, 10, 4, "R"); F.row(5, 20, "#W#WW#WW#W"); F.row(6, 20, "####D#####"); const dHall = [24, 6];   // brick, older than the houses
  const dTap = bldg(F, 32, 2, 8, 5, 3);                                      // (35,6)
  for (const [x, y, c] of [[10, 6, "L"], [18, 6, "L"], [30, 6, ")"], [31, 6, "L"], [41, 6, "L"], [2, 5, "T"], [41, 3, "T"]]) F.set(x, y, c);
  F.hline(1, 43, 7, '"'); F.hline(1, 43, 8, "="); F.hline(1, 43, 9, "="); F.hline(1, 42, 10, '"');
  F.vline(1, 2, 10, "f"); F.set(1, 8, "f"); F.set(1, 9, "f");               // the foundry gate, chained
  // the south row faces the alley
  const dCole = bldg(F, 4, 11, 7, 5, 3), dS2 = bldg(F, 13, 11, 6, 5, 2), dS3 = bldg(F, 30, 11, 7, 5, 4);
  F.hline(21, 28, 13, "f"); F.vline(21, 13, 15, "f"); F.vline(28, 13, 15, "f"); F.set(24, 14, "E"); F.set(42, 17, "E");     // the empty lot
  F.hline(1, 42, 16, ":");
  for (const [x, y, c] of [[3, 17, "1"], [8, 17, "0"], [12, 18, "T"], [16, 17, "w"], [20, 18, "T"], [25, 17, ","], [26, 17, ","], [33, 17, "w"], [38, 18, "T"], [40, 17, "T"], [2, 18, "T"], [11, 13, "T"], [38, 12, "T"], [20, 11, "T"]]) F.set(x, y, c);
  G.maps.ta_foundry = {
    name: "Foundry Lane", music: "town", tiles: F.rows(), entry: [41, 8],
    markers: { entry: [41, 8], tap_out: [35, 7], cole_house: [7, 16], hall_door: [24, 7] },
    amb: { morning: "birds:0.4+traffic:0.2", afternoon: "traffic:0.3", evening: "traffic:0.2", night: "crickets:0.4", late: "quiet", any: "quiet" },
    npcs: [
      { id: "ta_petrakis", x: 16, y: 7, look: "ta_petrakis", dir: "down", talk: "ta_petrakis_talk", pose: "sit", hour: "7-11", cond: "!weather:rain,storm,snow,sleet" },
      { id: "ta_kid_a", x: 6, y: 17, look: "kid", dir: "right", talk: "ta_cole_kids", wander: true, hour: "15-19", cond: "!weather:rain,storm,snow,sleet,drizzle" },
      { id: "ta_kid_b", x: 9, y: 17, look: "ta_kid2", dir: "left", talk: "ta_cole_kids", hour: "15-19", cond: "!weather:rain,storm,snow,sleet,drizzle" },
    ],
    events: [
      { x: dHall[0], y: dHall[1], on: "act", script: "ta_hall" },
      { x: dCole[0], y: dCole[1], on: "act", script: "ta_cole_door" },
      { x: 1, y: 6, on: "act", script: "ta_works_gate" },
      { x: 24, y: 14, on: "act", script: "ta_lot_sign" },
      { x: dDupA[0], y: dDupA[1], on: "act", script: "ta_door_quiet" }, { x: dDupA2[0], y: dDupA2[1], on: "act", script: "ta_door_quiet" },
      { x: dPet[0], y: dPet[1], on: "act", script: "ta_door_quiet" }, { x: dPet2[0], y: dPet2[1], on: "act", script: "ta_door_quiet" },
      { x: dS2[0], y: dS2[1], on: "act", script: "ta_door_quiet" }, { x: dS3[0], y: dS3[1], on: "act", script: "ta_door_quiet" },
      chestEv(42, 17, chest("ta_c_alley", "At the end of the alley, a milk crate of returnables somebody gave up on. Under the cans: two energy drinks, sealed, and nine dollars in a sandwich bag.", [["energy_drink", 2]], 9)),
    ],
    warps: [
      { x: 43, y: 7, to: "arden", x2: 2, y2: 11 }, { x: 43, y: 8, to: "arden", x2: 2, y2: 11 }, { x: 43, y: 9, to: "arden", x2: 2, y2: 11 },
      { x: dTap[0], y: dTap[1], to: "ta_bar", closed: { cond: "!ta_in:pp_mo.ta_bar", script: "ta_tap_closed" } },
    ],
    props: [{ x: 34, y: 6, t: "porchlight", light: "ta_tap" }, { x: 23, y: 7, t: "newspaper" }],
    lights: [{ id: "ta_tap", x: 35, y: 7, r: 40, color: "#ff9a5a", cond: "ta_in:pp_mo.ta_bar" }],
  };

  // ===========================================================================
  // MAP: ta_bar (18 x 10). The Tap.
  // ===========================================================================
  G.maps.ta_bar = {
    name: "The Tap", music: "town", entry: [9, 8],
    tiles: [
      "------------------",
      "-kk____v_____kk_$-",
      "-KKKKKKKKKKKK____-",
      "-_&__&__&_&______-",
      "-________________-",
      "-%j___%j___%j___(-",
      "-________________-",
      "-_______________p-",
      "-p_______________-",
      "---------D--------",
    ],
    markers: { entry: [9, 8] },
    amb: { any: "pub:0.7+hum60:0.3", late: "pub:0.4+hum60:0.4" },
    npcs: [],
    events: [
      { x: 15, y: 0, on: "act", script: "ta_tap_photos" }, { x: 17, y: 3, on: "act", script: "ta_tap_photos" },
      { x: 0, y: 6, on: "act", script: "ta_tap_darts" },
      { x: 16, y: 1, on: "act", script: "ta_tap_juke" },
      { x: 7, y: 1, on: "act", script: "ta_tap_tv" },
      { x: 13, y: 2, on: "act", script: "ta_tap_jar" },
    ],
    warps: [{ x: 9, y: 9, to: "ta_foundry", at: "tap_out" }],
    props: [{ x: 6, y: 2, t: "cup" }, { x: 12, y: 2, t: "cup" }],
  };

  // ===========================================================================
  // MAP: ta_courier (16 x 8). Upstairs on the Mart block.
  // ===========================================================================
  G.maps.ta_courier = {
    name: "The Arden Courier", music: "town", entry: [7, 6],
    tiles: [
      "-------------D--",
      "-kk_E(___E__k__-",
      "-______________-",
      "-_jj______KKKK_-",
      "-_jj___________-",
      "-p_____z______p-",
      "-______________-",
      "-------D--------",
    ],
    markers: { entry: [7, 6], morgue_door: [13, 1], desk: [4, 2] },
    amb: { any: "hvac:0.4" },
    npcs: [],
    events: [
      { x: 13, y: 0, on: "act", script: "ta_morgue_door" },
      { x: 9, y: 1, on: "act", script: "ta_cour_desk2" },
      { x: 5, y: 1, on: "act", script: "ta_cour_scanner" },
      { x: 2, y: 3, on: "act", script: "ta_cour_layout" }, { x: 3, y: 4, on: "act", script: "ta_cour_layout" },
      { x: 7, y: 5, on: "act", script: "ta_cour_fronts" },
      { x: 11, y: 3, on: "act", script: "ta_cour_counter" },
    ],
    warps: [{ x: 7, y: 7, to: "arden", x2: 39, y2: 19 }],
  };

  // ===========================================================================
  // MAP: ta_library (18 x 9). Carnegie, 1912.
  // ===========================================================================
  G.maps.ta_library = {
    name: "Arden Public Library", music: "town", entry: [8, 7],
    tiles: [
      "------------------",
      "-kkkk_kkkk_kk_E_k-",
      "-________________-",
      "-_kk_kk__jj__z___-",
      "-________________-",
      "-_kk_kk___KKK____-",
      "-________________-",
      "-p_______________-",
      "--------D---------",
    ],
    markers: { entry: [8, 7], desk: [11, 4] },
    amb: { any: "hvac:0.3" },
    npcs: [],
    events: [
      { x: 14, y: 1, on: "act", script: "ta_microfilm" },
      { x: 1, y: 1, on: "act", script: "ta_lib_history" }, { x: 2, y: 1, on: "act", script: "ta_lib_history" },
      { x: 13, y: 3, on: "act", script: "ta_lib_board" },
      { x: 6, y: 1, on: "act", script: "ta_lib_stacks" }, { x: 7, y: 1, on: "act", script: "ta_lib_stacks" },
      { x: 10, y: 5, on: "act", script: "ta_lib_desk" }, { x: 12, y: 5, on: "act", script: "ta_lib_desk" },
    ],
    warps: [{ x: 8, y: 8, to: "ta_maple", at: "lib_out" }],
  };

  // ===========================================================================
  // MAP: ta_field (34 x 22). Arden High. HOME OF THE IRONMEN.
  // ===========================================================================
  const Fd = Grid(34, 22, ".");
  Fd.hline(0, 33, 0, "T"); Fd.hline(0, 33, 21, "T"); Fd.vline(0, 0, 21, "T"); Fd.vline(33, 0, 21, "T");
  Fd.set(16, 0, ":"); Fd.set(17, 0, ":"); Fd.vline(16, 1, 2, ":"); Fd.vline(17, 1, 2, ":");
  Fd.hline(1, 15, 2, "f"); Fd.hline(18, 32, 2, "f");
  for (const y of [3, 5]) { Fd.hline(3, 15, y, "2"); Fd.hline(18, 24, y, "2"); }
  for (const y of [4, 6, 7]) Fd.hline(3, 30, y, '"');
  Fd.row(3, 26, "RRRRR"); Fd.row(4, 26, "#___#"); Fd.row(5, 26, "KKKKK");   // the boosters' stand
  Fd.vline(16, 3, 7, '"'); Fd.vline(17, 3, 7, '"');
  Fd.hline(2, 31, 8, "f"); Fd.set(16, 8, '"'); Fd.set(17, 8, '"');
  Fd.hline(2, 31, 9, ":"); Fd.hline(2, 31, 18, ":"); Fd.vline(2, 9, 18, ":"); Fd.vline(31, 9, 18, ":");
  Fd.vline(3, 12, 15, "f"); Fd.vline(30, 12, 15, "f");                    // the goalposts, more or less
  Fd.hline(14, 19, 19, "E");                                              // the scoreboard
  for (const [x, y] of [[1, 8], [32, 8], [1, 19], [32, 19]]) Fd.set(x, y, "L");
  for (const [x, y] of [[4, 20], [9, 19], [25, 20], [29, 19], [2, 1], [1, 4], [32, 5]]) Fd.set(x, y, "T");
  const FAN = (id, x, y, look, talk, extra) => Object.assign({ id, x, y, look, dir: "down", talk, pose: "sit", nudge: [0, -5], cond: GAME_ON + "&act<=6" }, extra || {});
  G.maps.ta_field = {
    name: "Arden High Field", music: "field", tiles: Fd.rows(), entry: [16, 1],
    markers: { entry: [16, 1], soccer: [16, 13], sideline: [16, 9], bleachers: [12, 4] },
    amb: { morning: "birds:0.5", afternoon: "birds:0.3+wind:0.2", evening: "crickets:0.3", night: "crickets:0.5", any: "quiet" },
    npcs: [
      FAN("ta_gil_f", 8, 4, "man1", "ta_fnl_gil"), FAN("ta_royce_f", 9, 4, "man2", "ta_fnl_royce"),
      FAN("ta_kline_f", 22, 6, "kline", "ta_fnl_kline", { cond: GAME_ON + "&act>=2&act<=6" }),
      FAN("ta_fan1", 5, 6, "ta_fan", "ta_fnl_fan"), FAN("ta_fan2", 13, 4, "woman3", "ta_fnl_fan"), FAN("ta_fan3", 21, 6, "ta_fan", "ta_fnl_fan"),
      FAN("ta_fan4", 24, 4, "woman1", "ta_fnl_fan"), FAN("ta_fan5", 11, 6, "kid", "ta_fnl_fan"),
      FAN("ta_hollis_f", 19, 4, "tn_hollis", "ta_fnl_hollis", { pose: null, nudge: null, idle: "work" }),
      FAN("ta_tyler_f", 4, 4, "tn_tyler", "ta_fnl_tyler"),
      FAN("ta_dobbs_f", 14, 9, "tn_crossing", "ta_fnl_dobbs", { pose: null, nudge: null, idle: "pace:4", dir: "right" }),
      FAN("ta_kim_f", 28, 4, "woman2", "ta_fnl_kim", { pose: null, nudge: null, dir: "down" }),
      ...[[12, 13], [14, 12], [14, 14], [12, 15]].map(([x, y], i) => FAN("ta_p_h" + i, x, y, "ta_home", "ta_fnl_player", { pose: null, nudge: null, dir: "right" })),
      ...[[20, 12], [19, 13], [19, 14], [21, 15]].map(([x, y], i) => FAN("ta_p_a" + i, x, y, "ta_away", "ta_fnl_player", { pose: null, nudge: null, dir: "left" })),
      // weekday practice, in season
      { id: "ta_coach", x: 9, y: 10, look: "ta_coach", dir: "down", talk: "ta_coach_talk", wd: "mon,tue,wed,thu", hour: "15-18", holiday: "ta_football", idle: "pace:3" },
      ...[[12, 12], [16, 12], [20, 12]].map(([x, y], i) => ({ id: "ta_prac" + i, x, y, look: "ta_home", dir: "left", talk: "ta_fnl_player", wd: "mon,tue,wed,thu", hour: "15-18", holiday: "ta_football", idle: "pace:2" })),
      // Friday morning, Hollis lines the field
      { id: "ta_hollis_am", x: 7, y: 11, look: "tn_hollis", dir: "right", talk: "ta_hollis_lines", wd: "fri", hour: "9-12", holiday: "ta_football", idle: "pace:6" },
    ],
    events: [
      ...[[16, 3], [17, 3]].map(([x, y]) => ({ x, y, on: "step", script: "ta_fnl", cond: GAME_ON + "&act<=6&!ta_fnl_seen" })),
      ...[14, 15, 16, 17, 18, 19].map((x) => ({ x, y: 19, on: "act", script: "ta_scoreboard" })),
      { x: 27, y: 5, on: "act", script: "ta_stand" }, { x: 28, y: 5, on: "act", script: "ta_stand" }, { x: 29, y: 5, on: "act", script: "ta_stand" },
      chestEv(3, 3, chest("ta_c_bleach", "Under the end of the bleachers, where everything falls: a seat cushion, a program from 2019, and two hand warmers nobody opened.", [["hand_warmer", 2]])),
    ],
    warps: [{ x: 16, y: 0, to: "ta_maple", at: "from_field" }, { x: 17, y: 0, to: "ta_maple", at: "from_field" }],
    props: [{ x: 6, y: 11, t: "bucket", cond: "wd:fri&hour>=9&hour<12&holiday:ta_football" }], // Hollis's line paint
    // Friday: the towers, and the pools they throw on the field and the stands
    lights: [[2, 9], [31, 9], [2, 18], [31, 18], [9, 5], [24, 5], [9, 12], [16, 14], [24, 12], [9, 17], [24, 17]].map(([x, y], i) => ({ id: "ta_tower" + i, x, y, r: i < 4 ? 70 : 110, color: "#fff2c8", cond: "wd:fri&hour>=17&hour<23&holiday:ta_football" })),
  };

  // ===========================================================================
  // MAP: ta_parish (24 x 9). The hall (west) and the rectory kitchen (east).
  // ===========================================================================
  G.maps.ta_parish = {
    name: "St. Brigid's Hall", music: "church", entry: [5, 7],
    tiles: [
      "------------------------",
      "-kkk_K_Ez__k-_quoK___pX-",
      "-__________k-________-_-",
      "-__&_&_____k-__jj____-_-",
      "-___j__________jj______-",
      "-__&_&_____k-__________D",
      "-p_________k-_______n__-",
      "-__________k-__________-",
      "-----D------------------",
    ],
    markers: { entry: [5, 7], chairs: [6, 4], kitchen: [17, 4], basement: [22, 2], church_in: [22, 5] },
    amb: { any: "quiet" },
    props: [{ x: 5, y: 1, t: "coffee" }], // the urn: a counter with a steaming cup on it
    npcs: [
      { id: "ta_lisowski", x: 7, y: 2, look: "ta_lisowski", dir: "down", talk: "ta_lisowski_talk", wd: "mon,tue,wed,thu", hour: "9-13", idle: "work" },
      { id: "ta_kline_r", x: 16, y: 5, look: "kline", dir: "up", talk: "ta_kline_rectory", hour: "21-1", pose: "sit", idle: "read", cond: "act>=2" },
    ],
    events: [
      { x: 5, y: 1, on: "act", script: "ta_urn" },
      { x: 8, y: 1, on: "act", script: "ta_parish_board" }, { x: 7, y: 1, on: "act", script: "ta_parish_desk" },
      { x: 1, y: 1, on: "act", script: "ta_costumes" }, { x: 2, y: 1, on: "act", script: "ta_costumes" },
      { x: 11, y: 2, on: "act", script: "ta_chair_stack" }, { x: 11, y: 3, on: "act", script: "ta_chair_stack" },
      { x: 22, y: 1, on: "act", script: "ta_basement_door" },
      { x: 17, y: 1, on: "act", script: "ta_rectory_counter" },
      chestEv(20, 6, chest("ta_c_rectory", "The rectory dresser. Under the good tablecloth: a box of votive candles, a hand warmer, and a first aid kit with ST. BRIGID'S PICNIC on it in marker.", [["first_aid", 1], ["hand_warmer", 1]])),
    ],
    warps: [
      { x: 5, y: 8, to: "arden", x2: 27, y2: 15 },
      { x: 23, y: 5, to: "church", x2: 18, y2: 7 },
    ],
  };

  // ===========================================================================
  // MAP: ta_lantern_back (18 x 9). The Lantern's kitchen.
  // ===========================================================================
  G.maps.ta_lantern_back = {
    name: "The Lantern Kitchen", music: "town", entry: [8, 7],
    tiles: [
      "--------------D---",
      "-Ek_oo_oo_qq_____-",
      "-________________-",
      "-_KKKKK____KKKK__-",
      "-________________-",
      "-uu_______j____p_-",
      "-________________-",
      "-______________(_-",
      "--------D---------",
    ],
    markers: { entry: [8, 7], kitchen_phone: [2, 2], sarah_table: [11, 5], back_door: [14, 1] },
    amb: { any: "diner:0.4+hum60:0.5", late: "hum60:0.6" },
    npcs: [
      { id: "ta_ray_pies", x: 13, y: 1, look: "tn_ray", dir: "down", talk: "ta_ray_pies", hour: "5-6", wd: "tue,wed,thu,fri,sat,sun" },
    ],
    events: [
      { x: 1, y: 1, on: "act", script: "ta_kitchen_phone" },
      { x: 16, y: 7, on: "act", script: "ta_kitchen_radio" },
      { x: 11, y: 3, on: "act", script: "ta_pie_case" }, { x: 12, y: 3, on: "act", script: "ta_pie_case" }, { x: 13, y: 3, on: "act", script: "ta_pie_case" }, { x: 14, y: 3, on: "act", script: "ta_pie_case" },
      { x: 10, y: 5, on: "act", script: "ta_sarah_table" },
      { x: 15, y: 2, on: "act", script: "ta_biscuit_spot" },
      { x: 4, y: 1, on: "act", script: "ta_stove" }, { x: 5, y: 1, on: "act", script: "ta_stove" },
    ],
    warps: [
      { x: 14, y: 0, to: "arden", x2: 13, y2: 13 },
      { x: 8, y: 8, to: "lantern", x2: 14, y2: 1 },
    ],
    props: [{ x: 15, y: 2, t: "bucket" }, { x: 3, y: 3, t: "steam" }],
  };

  // ===========================================================================
  // Connections onto other files' maps (add-only)
  // ===========================================================================
  // arden: Maple Street west to Oak; Foundry Lane west; the Mercer side yard; the Lantern's back lot; St. Brigid's
  // east lawn; the Courier's street door on the Mart block; Mrs. Hale's door by day
  addWarp("arden", { x: 1, y: 33, to: "ta_maple", at: "entry" });
  addWarp("arden", { x: 1, y: 34, to: "ta_maple", at: "from_arden" });
  for (const y of [10, 11, 12]) addWarp("arden", { x: 1, y, to: "ta_foundry", at: "entry" });
  for (const x of [1, 2, 3]) addWarp("arden", { x, y: 28, to: "ta_mercer_yard", at: "entry" });
  addWarp("arden", { x: 13, y: 13, to: "ta_lantern_back", x2: 14, y2: 1 });
  // the ways off the west side of town show on the ground: Foundry Lane runs on off the edge, and a dirt driveway goes up
  // beside the Mercer house to the back yard (and its garage)
  { const at = (x, y, c) => { const r = G.maps.arden.tiles; r[y] = r[y].slice(0, x) + c + r[y].slice(x + 1); };
    at(0, 11, "="); at(1, 11, "=");
    for (let y = 28; y <= 32; y++) for (let x = 1; x <= 3; x++) at(x, y, ":"); }
  addWarp("arden", { x: 27, y: 14, to: "ta_parish", at: "entry", closed: { hour: "1-7", say: "The hall door's locked. The rectory kitchen is dark." } });
  addWarp("arden", { x: 15, y: 32, to: "ta_hale_house", at: "entry", closed: { hour: "20-7", knock: "pp_knock_hale", prompt: "Mrs. Hale's porch light is off." } });
  G.maps.arden.events.push({ x: 39, y: 18, on: "act", script: "ta_courier_door" });
  addProps("arden", [
    { x: 40, y: 19, t: "newspaper" }, { x: 12, y: 13, t: "bucket" }, { x: 14, y: 13, t: "postlight", light: "ta_lnback" },
    { x: 26, y: 14, t: "postlight", light: "ta_hall" }, { x: 13, y: 13, t: "arch" }, { x: 27, y: 14, t: "arch" }, { x: 2, y: 27, t: "leafpile", cond: "season:autumn" },
    { x: 15, y: 31, t: "wreath", cond: "!tn_wreath_down&!holiday:christmas" },
  ]);
  addLights("arden", [{ id: "ta_lnback", x: 14, y: 13, r: 34 }, { id: "ta_hall", x: 27, y: 14, r: 30 }]);

  // the church's side door to the hall; the Lantern's swing door to the kitchen
  addEvent("church", { x: 19, y: 7, on: "act", script: "ta_church_side" });
  addEvent("lantern", { x: 14, y: 0, on: "act", script: "ta_swing_door" });

  // ---- time dressing on the S&L, the Valley Motel and the Mart
  addNpc("arden_bank", { id: "ta_bq1", x: 5, y: 3, look: "woman3", dir: "up", talk: "ta_queue", wd: "mon,tue,wed,thu,fri", hour: "9-12" });
  addNpc("arden_bank", { id: "ta_bq2", x: 6, y: 3, look: "man3", dir: "left", talk: "ta_queue", wd: "mon,thu,fri", hour: "9-12" });
  addNpc("arden_bank", { id: "ta_bq3", x: 8, y: 3, look: "pp_dwight", dir: "left", talk: "ta_queue", wd: "fri", hour: "9-15" });
  addNpc("arden_bank", { id: "ta_bq4", x: 9, y: 3, look: "woman1", dir: "left", talk: "ta_queue", wd: "fri", hour: "11-15" });
  addEvent("valley_motel", { x: 1, y: 1, on: "act", script: "ta_motel_tv" });
  addNpc("arden_mart", { id: "ta_driver", x: 11, y: 4, look: "trucker", dir: "left", talk: "ta_truck", wd: "thu", hour: "6-10" });
  addProps("arden_mart", [{ x: 12, y: 5, t: "boxes", cond: "wd:thu&hour>=6&hour<12" }, { x: 10, y: 5, t: "box", cond: "wd:thu&hour>=6&hour<12" }]);

  // ===========================================================================
  // People: new schedules, and the add-only entries on D2's people
  // ===========================================================================
  G.people.ta_ed = { name: "Ed", look: "ta_ed", talk: "ta_ed_talk", sched: [
    { wd: "tue", hour: "19-22", map: "ta_bar", at: [13, 6], face: "up", talk: "ta_trivia" },
    { wd: "wed", hour: "8-23", map: "ta_courier", at: [4, 2], face: "up", idle: "work" },       // deadline night: the paper's out Thursday
    { wd: "mon,tue,thu,fri", hour: "8-17", map: "ta_courier", at: [4, 2], face: "up", idle: "work" },
  ] };
  G.people.ta_teague = { name: "Mrs. Teague", look: "ta_teague", talk: "ta_teague_talk", sched: [
    { wd: "tue,thu", hour: "10-18", map: "ta_library", at: [11, 4], face: "down", idle: "work" },
    { wd: "sat", hour: "10-14", map: "ta_library", at: [11, 4], face: "down", idle: "work" },
  ] };
  // Mrs. Hale's evenings at home; appended, so every entry D2 wrote still wins first
  const pushSched = (pid, e, front) => { const p = G.people[pid]; if (!p || !p.sched) return; if (front) p.sched.unshift(e); else p.sched.push(e); };
  pushSched("hale", { hour: "17-20", map: "ta_hale_house", at: [10, 4], pose: "sit", face: "down", nudge: [0, -9], talk: "ta_hale_home" });
  // Halloween on Oak: these go first, so they win for those four hours
  pushSched("kaylee", Object.assign({ act: "1-6", map: "ta_maple", at: [6, 18], face: "up", look: "ta_clock", talk: "ta_hw_kaylee" }, HALLOWEEN), true);
  pushSched("albee", Object.assign({ act: "1-6", map: "ta_maple", at: [5, 17], face: "down", talk: "ta_hw_albee" }, HALLOWEEN), true);
  if (G.ppBar && G.ppBar.attach) G.ppBar.attach("ta_bar", { bar: [5, 1], stool1: [3, 3], stool2: [6, 3], stool3: [9, 3], booth: [13, 5] });

  // ===========================================================================
  // Ground marks no tile has: Owen's chalk on the Loop, the yard lines at Arden High
  // ===========================================================================
  on("draw:ground", (X, ox, oy) => {
    const id = X.mapId, g = X.g, T = X.TS || 16; if (!g) return;
    if (id === "ta_maple") {
      const wet = X.S && /rain|storm|drizzle/.test(X.S.weather || "");
      g.fillStyle = wet ? "rgba(120,160,230,0.22)" : "rgba(80,130,230,0.62)";
      for (let x = 30; x <= 40; x++) g.fillRect(x * T - ox + 1, 17 * T - oy + 2, T - 2, T - 4);
      if (!wet) { g.fillStyle = "rgba(170,200,255,0.5)"; for (let x = 30; x <= 40; x++) g.fillRect(x * T - ox + 1, 17 * T - oy + 2, T - 2, 1); }
    } else if (id === "ta_field") {
      g.fillStyle = "rgba(240,240,232,0.55)";
      for (let i = 0; i <= 10; i++) { const px = Math.round((3 + i * 2.8) * T) - ox; g.fillRect(px - (i === 5 ? 1 : 0), 10 * T - oy, i === 5 ? 3 : 2, 8 * T); }
      g.fillStyle = "rgba(140,26,36,0.35)"; g.fillRect(3 * T - ox, 10 * T - oy, Math.round(1.4 * T), 8 * T); g.fillRect(Math.round(29.6 * T) - ox, 10 * T - oy, Math.round(1.4 * T), 8 * T);
    }
  });

  // ===========================================================================
  // Scripts
  // ===========================================================================
  const NIGHT = "hour>=22|hour<5";
  Object.assign(G.scripts, chests, {
    // ------------------------------------------------------------------ Oak Street
    ta_door_quiet: [IF(NIGHT, [...N("Dark. Somebody in there is asleep, and you don't want to be the reason they aren't.")], [...N("A front door with a mat that says WELCOME and a doorbell taped over. Nobody you know well enough to knock.")])],
    ta_door_ski: [...N("A note taped over the doorbell: NIGHT SHIFT. RING AND I ARREST YOU. —K.", "Under it, in crayon: HE WONT.")],
    ta_door_albee: [...N("Mrs. Albee's. A water bowl on the step that says BISCUIT, and a nail by the door with three spare tags on it.")],
    ta_lib_sign: [...N("ARDEN PUBLIC LIBRARY. 1912. Carved in the stone over the columns: GIVEN BY ANDREW CARNEGIE AND THE CITIZENS OF ARDEN.", "Under that, a laminated card: TUESDAY THURSDAY SATURDAY.")],
    ta_lib_closed: [
      ...N("Locked. TUESDAY THURSDAY SATURDAY. A brass slot in the door says RETURNS."),
      IF("has:ta_almanac", [["choice", null, [["Put Gene's book through the slot", [["call", "ta_overdue_drop"]]], ["Keep it for now", []]]]]),
    ],
    ta_hs_sign: [IF("holiday:ta_football", [...N("ARDEN HIGH SCHOOL. HOME OF THE IRONMEN. Slide-in letters underneath: FRI 7 PM. HOME.")], [...N("ARDEN HIGH SCHOOL. HOME OF THE IRONMEN. Slide-in letters underneath: SEE YOU IN AUGUST.")])],
    ta_chalk: [IF("weather:rain,storm,drizzle", [...N("The rain has the chalk. Pale blue running off the path into the grass.")], [...N("Blue chalk on the paved stretch by the swings, edge to edge, eleven squares long. Nothing drawn on it. Just blue.")])],
    ta_owen_talk: [
      once("ta_owen_met", [
        ...N("A boy in a hooded sweatshirt, on his knees on the path with a fat stick of blue chalk. Every square behind him is blue, corner to corner."),
        say("Orion", "What are you drawing?"),
        say("Owen", "It's not done."),
      ], [say("Owen", "You can walk on it. Everybody does.")]),
    ],

    // ------------------------------------------------------------------ Halloween on Oak (real Halloween week, 5 to 9 p.m.)
    ta_hw_scene: [
      set("ta_hw_seen"),
      ...N("Oak Street, {time}. A porch light on at every house that's handing out, and dark at the one that isn't.",
        "At Mrs. Albee's step: a volcano, a clock and a blue bedsheet with two eyeholes. Down at the corner a flashlight points at the sidewalk, held by somebody who isn't trick-or-treating."),
      say("Mrs. Albee", "Well. Let's see what we've got."),
      ...N("The volcano is a cardboard cone painted brown, with red tissue paper coming out the top. Under it is Josie Cole."),
      say("Mrs. Albee", "You were a volcano last year."),
      say("Josie", "Again."),
      ...N("The clock is a paper plate on a string, hands drawn at ten past two. Kaylee holds very still so it reads right."),
      say("Kaylee", "I'm our clock. From our room."),
      ["face", "kaylee", "right"],
      say("Kaylee", "Mr. Mercer. Don't fix me."),
      say("Mrs. Albee", "And what are you, honey?"),
      ...N("The sheet doesn't answer right away. Nothing is drawn on it. Somebody ironed it."),
      say("Owen", "The sky."),
      W(900),
      ...N("Mrs. Albee looks at him a second longer than she looked at the others. Then she puts two in his bag instead of one."),
      say("Josie", "Mr. Mercer. What are you?"),
      ["choice", null, [
        ["Off duty", [say("Josie", "That's not a costume. Dad says that.")]],
        ["An engineer", [say("Josie", "That's a job. Kaylee, he came as a job.")]],
      ]],
      say("Josie", "Okay. Next house. Single file. Owen, you're in the middle."),
      ...N("They go. The flashlight at the corner swings round to meet them."),
      say("Mrs. Albee", "Here. Take one. I bought too many. I buy too many every year."),
      give("ta_fun_size", 2),
    ],
    ta_hw_albee: [IF("!ta_hw_seen", [["call", "ta_hw_scene"]], [say("Mrs. Albee", "Biscuit's shut in the kitchen. He thinks the doorbell's about him.")])],
    ta_hw_kaylee: [IF("!ta_hw_seen", [["call", "ta_hw_scene"]], [say("Kaylee", "I can't move my arms. It changes the time.")])],
    ta_hw_josie: [IF("!ta_hw_seen", [["call", "ta_hw_scene"]], [say("Josie", "I'm in charge. Dad's the flashlight.")])],
    ta_hw_owen: [IF("!ta_hw_seen", [["call", "ta_hw_scene"]], [...N("The sheet turns to look at you through two eyeholes, then goes back to counting what's in the bag.")])],

    // ------------------------------------------------------------------ the Hale house, and Gene's book (qta_overdue)
    ta_hale_in: [
      IF("!here:hale&hour>=17", [
        ...N("The front room's dark. Wednesdays she's at St. Brigid's with her cushion. You let yourself back out."),
        ["warp", "arden", 15, 33],
      ], [IF("!here:hale&!ta_hale_in_seen", [set("ta_hale_in_seen"), ...N("From the porch, without turning round: \"Go on in, Orion. Wipe your feet. Gene's things are on the left. Look all you want.\"")])]),
    ],
    ta_hale_home: [
      once("ta_hale_home_met", [
        ...N("Mrs. Hale in her chair with a cardigan over her knees and WKRD on low. A young man is reading the evening weather like he's reading it off his hand."),
        say("Mrs. Hale", "Evening, Orion. Gene would've had something to say about that boy. Gene had something to say about everybody's weather."),
      ], [
        IF("ta_overdue_done", [say("Mrs. Hale", "The library's got his book back. I don't know what he wanted with it. He knew all that.")],
          [say("Mrs. Hale", "Sit if you're sitting. I'm not getting up. It took me twenty minutes to get down.")]),
      ]),
    ],
    ta_hale_logs: [
      ...N("Gene Hale's forecast logbooks, one a year, 1986 to 2017, green cloth spines. Every page is a day: what he called, and what came."),
      once("ta_logs_counted", [
        ["choice", null, [
          ["Count the Thursdays in one", [...N("You take down 1987. Fifty-three Thursdays. Beside every one, in the same hand: COLDER.",
            "Thirty-four of them have a pencil check mark, added later. Better than a coin.")]],
          ["Put it back", []],
        ]],
      ]),
      IF("!quest:qta_overdue", [
        ...N("Wedged at the end of 1987 is a book that isn't his. ARDEN PUBLIC LIBRARY down the spine, a pocket in the back, and the card still in it.",
          "WEATHER FOR THE AMATEUR OBSERVER. HALE, G. DUE NOV 5 1987."),
        IF("here:hale", [say("Mrs. Hale", "That's the library's. He said he'd take it back Thursday."), say("Mrs. Hale", "Go on, take it. If I put it back on the shelf it's my fine.")],
          [...N("From the porch: \"That's the library's. He said he'd take it back Thursday.\"")]),
        give("ta_almanac"),
        Q("qta_overdue", "start", "Gene Hale's library book was due back November 5, 1987. Arden Public is on Maple, west past Elm. Tuesday, Thursday, Saturday. There's a slot in the door."),
      ]),
    ],
    ta_overdue_desk: [
      ...N("Mrs. Teague opens the back cover, reads the card, and takes her glasses off to read it again."),
      say("Mrs. Teague", "Gene Hale. Thirty-nine years."),
      say("Orion", "What's the fine?"),
      say("Mrs. Teague", "We stopped charging fines in 2019. He held out long enough."),
      ...N("She stamps the card under his name and shelves the book in the gap in the weather section that's been there since 1987."),
      say("Mrs. Teague", "Tell Dolores it's where it goes."),
      take("ta_almanac"), give("field_notes", 2), set("ta_overdue_done"),
      Q("qta_overdue", "done", "Gene's book is back on the shelf at Arden Public, thirty-nine years late. No fine since 2019. Mrs. Teague stamped the card under his name."),
    ],
    ta_overdue_drop: [
      ...N("You push it through the slot. It lands on what sounds like a week of other people's books."),
      take("ta_almanac"), give("field_notes", 2), set("ta_overdue_done"), set("ta_overdue_slot"),
      Q("qta_overdue", "done", "Gene's book went through the returns slot at Arden Public, thirty-nine years late. Somebody will stamp the card."),
    ],
    ta_hale_desk: [...N("Gene's desk. A WKRD microphone on a spring arm, unplugged, the cord wound round its base.",
      "Above it, a brass hook and a clean oval on the wallpaper. Gene took the barometer down to the station in 1987, and it stayed there.")],
    ta_hale_radio: [IF("hour<12", [...N("WKRD, low. Swap Shop. A man on Elm has a canoe and wants a chainsaw, and he won't take less.")],
      [...N("WKRD, low. A carpet store in Harlan is going out of business. It has been going out of business since you were in high school.")])],
    ta_hale_tv: [...N("The TV's off. On top of it, a photo from the fair in Harlan, 1971: Gene pointing at a cloud like he's explaining it to her. She's looking at him.")],

    // ------------------------------------------------------------------ the back yard
    ta_yard_cans: [
      IF("tn_cloud_gray", [...N("The Cloud Gray can, rinsed, lid tapped shut, waiting for recycling. Recycling's Thursday.")], [
        IF("tn_paint_bought", [...N("A gallon of Cloud Gray on the back step, where you put it so you'd see it every time you came in.")],
          [...N("Three paint cans by the back step from the last time anybody painted anything, 2014. Leah's labels: KITCHEN. TRIM. NOT THIS ONE.")]),
      ]),
    ],
    ta_yard_garage: [
      IF("ta_mower_done", [...N("The mower, parked, the tarp folded on the shelf. It starts on the second pull. You've checked twice.")], [
        ...N("The garage. Under a gray tarp, the lawn mower you took apart in the spring of 2022. The parts are in a muffin tin in order, labeled in your handwriting. One label says THIS ONE LAST."),
        IF("tn_cloud_gray", [["choice", null, [
          ["Finish it", [
            ...N("It takes an hour and the whole muffin tin. THIS ONE LAST goes in last. Second pull, it catches, and the whole street hears it."),
            set("ta_mower_done"),
          ]],
          ["Not now", []],
        ]]], [...N("You lift the tarp, look at the muffin tin, and put the tarp back.")]),
      ]),
    ],
    ta_yard_locked: [...N("The back door's locked. Leah locks it when she's away. The front door's the one with a key under the mat.")],
    ta_yard_beds: [
      IF("season:summer", [...N("Leah's tomatoes, staked and tied up with strips of a T-shirt you used to like.")], [
        IF("season:autumn", [...N("Leah's tomato cages, mostly empty. Two green ones still on the vine. She's leaving them to see what happens.")], [
          IF("season:winter", [...N("The beds under straw. A plastic marker at the end of each row in Leah's capitals: NEXT YEAR.")],
            [...N("Turned dirt, and seed packets on sticks so she remembers what's where.")]),
        ]),
      ]),
    ],

    // ------------------------------------------------------------------ Foundry Lane
    ta_petrakis_talk: [
      once("ta_petrakis_met", [
        IF("rf_inside", [...N("Mr. Petrakis on his step with his mug. Now that you've been in his attic, he tells you about the hall.")],
          [...N("An old man on the step of the duplex with a mug that says LOCAL 112 TREASURER.")]),
        say("Mr. Petrakis", "Petrakis. I kept the books for the hall. Twenty-eight dollars and forty cents when they locked it in 2008. It's in a coffee can in my kitchen. Nobody's come for it."),
        say("Orion", "Who'd come for it?"),
        say("Mr. Petrakis", "That's what I keep asking the can."),
      ], [
        IF("act>=7&!ta_petrakis_can", [
          set("ta_petrakis_can"),
          say("Mr. Petrakis", "Mercer. Hold on."),
          ...N("He goes inside. He comes back with a coffee can and tips it out on the step: bills, quarters, a few dimes, and a pocket of pennies that takes a while."),
          say("Mr. Petrakis", "Twenty-eight forty. You're going a long way, I hear. Take it."),
          say("Orion", "It's the hall's."),
          say("Mr. Petrakis", "The hall's a padlock. Somebody might as well spend it going somewhere."),
          ["gold", 28],
        ], [
        IF("hour<9", [say("Mr. Petrakis", "Hall opened at six for the day shift. I still get up at five. My wife says go back to bed. And do what?")],
          [say("Mr. Petrakis", "Frank Cole had the file, back then. Twelve years of grievances in a box. He'd sit on that step on the end and read it to anybody. His boy works up on Plant Road now.")]),
        ]),
      ]),
    ],
    ta_cole_kids: [
      ...N("Two kids in the yard of the end house, digging with a serving spoon."),
      say("Kid", "We're not allowed past the fence. That's the rule. We're going under it."),
    ],
    ta_cole_door: [...N("The end house. A plastic slide in the yard, and a mailbox that says GARZA in new stick-on letters. Under them, if you know to look, the ghost of older ones: COLE.")],
    ta_hall: [
      ...N("LOCAL 112. The door's chained. Through the glass, a corkboard in the front hall, and one notice nobody took down:",
        "MEMBERSHIP MEETING. TUESDAY, 7 P.M. RE: THE LIST. BRING YOUR CARD. MARCH 1978.",
        "Under the door, eighteen years of flyers for a pizza place that closed too."),
    ],
    ta_works_gate: [...N("The old works gate. A chain, a padlock gone orange, and a sign with the company name painted over. Through the fence, weeds up to the loading dock.")],
    ta_lot_sign: [...N("FOR SALE. COMMERCIAL. CALL. The phone number's been sun-bleached down to the area code.")],
    ta_tap_closed: [IF("hour>=2&hour<4", [...N("Locked. Inside, the chairs are up and Mo is counting the drawer under one light. He holds up two fingers without looking up. Two o'clock. Closed.")],
      [...N("THE TAP. 4 P.M. TO 2 A.M. A card in the window: TUESDAY TRIVIA, 7. ASK ED.")])],

    // ------------------------------------------------------------------ the Tap
    ta_tap_photos: [...N("Photos over the back bar, curling at the corners. LOCAL 112 SOFTBALL, 1979, lined up in front of the hall.",
      "Second row, a man with his cap pushed back and a folder under his arm, even here. F. COLE, 2B.")],
    ta_tap_darts: [...N("The dartboard, with a bar towel hung over it like a cover on a birdcage.")],
    ta_tap_juke: [
      ...N("The jukebox. Forty songs, most of them sad, and B-7 played so often the button's gone shiny."),
      ["choice", null, [["Play B-7", [...N("A song about a man whose truck outlasts his marriage. Two people at the bar sing the chorus without looking up.")]], ["Leave it", []]]],
    ],
    ta_tap_tv: [IF("wd:sun&!season:autumn,winter", [...N("The Guardians, on mute. Nobody has told the TV it isn't helping.")], [IF("wd:sun", [...N("The Browns, on mute. Nobody has told the TV it isn't helping.")], [
      IF("hour>=23|hour<3", [...N("A late show, muted, the captions a sentence behind.")], [...N("The local news, muted. A weatherman points at Thursday.")]),
    ])])],
    ta_tap_jar: [...N("A pretzel jar the size of a child. A dollar a handful. Mo is the honor system."), ["shop", "ta_tap"]],
    ta_trivia: [
      IF("!ta_trivia_done", [
        set("ta_trivia_done"),
        ...N("Tuesday trivia. Ed Brandt at a two-top with a stack of index cards, a pencil behind each ear, and a bell he borrowed from the motel."),
        say("Ed", "Teams of any size. You're a team of one. Three questions, all from the Courier, all true. I'll know."),
        say("Ed", "One. Gene Hale did the weather on WKRD. How many years?"),
        ["choice", null, [["Twenty-five", []], ["Thirty-one", [["counter", "ta_triv", 1]]], ["Forty", []]]],
        say("Ed", "Two. The red at Main and Mill. How long, in seconds? Gil Navarro wrote us a letter. It ran."),
        ["choice", null, [["Sixty", []], ["Ninety-four", [["counter", "ta_triv", 1]]], ["A hundred and twenty", []]]],
        say("Ed", "Three. The Lantern's clock runs fast. By how much?"),
        ["choice", null, [["Two minutes", []], ["Four minutes", [["counter", "ta_triv", 1]]], ["Ten minutes", []]]],
        IF("count:ta_triv>=3", [say("Ed", "Three. Nobody gets three. Mo, he gets a pretzel and my respect, in that order."), give("ta_pretzel", 2)], [
          IF("count:ta_triv>=1", [say("Ed", "Respectable. That's what I'd print."), give("ta_pretzel", 1)], [say("Ed", "None. You're new, or you're tired. Go home either way.")]),
        ]),
      ], [say("Ed", "Same questions every week. I write them Monday, and Monday I'm tired.")]),
    ],

    // ------------------------------------------------------------------ the Courier
    ta_courier_door: [
      IF("ta_in:ta_ed.ta_courier", [...N("A street door beside the Mart, and a steep set of stairs. THE ARDEN COURIER, SECOND FLOOR. The light's on up there."), ["sfx", "door"], ["warp", "ta_courier", "entry"]],
        [...N("A street door beside the Mart: THE ARDEN COURIER, SECOND FLOOR. PUBLISHED THURSDAYS SINCE 1919. The window upstairs is dark.")]),
    ],
    ta_ed_talk: [
      once("ta_ed_met", [
        ...N("Two desks. A man at one, typing with two fingers faster than most people type with ten. The other has a red pen in a mug."),
        say("Ed", "Ed Brandt. I'm the Courier. All of it, since 1991."),
        say("Orion", "Who sits there?"),
        say("Ed", "Marge. Retired in 2009. She calls every March to tell me what I got wrong that year. She keeps a list."),
      ], [
        IF("wd:wed&hour>=17&!ta_proof", [["call", "ta_ed_proof"]], [
          IF("wd:wed", [say("Ed", "Wednesday. Paper closes at eleven. You can stay. Don't read over my shoulder.")],
            [say("Ed", "Arden news only. Somebody's cousin in Harlan gets married, that's Harlan's problem.")]),
        ]),
      ]),
    ],
    ta_ed_proof: [
      set("ta_proof"),
      say("Ed", "You read logs, Mercer. Read this. Page one. It closes at eleven."),
      ...N("A galley, still warm from the printer."),
      IF("ta_fnl_seen", [
        ...N("IRONMEN TOP HARLAN 17-14."),
        say("Orion", "It was fourteen to seventeen. Harlan. Off the post."),
        say("Ed", "...Coach called it in."),
        ...N("He looks at the galley for a while. Then he swaps the numbers, turns TOP into FALL TO, and under the headline writes: OFF THE POST."),
        say("Ed", "He'll call. He always calls."),
        set("ta_proof_fixed"),
      ], [
        ...N("HARVEST SUPPER AT ST. BRIGID'S SATURDAY. Except it says SUPER."),
        say("Ed", "Leave it. Somebody calls about it every year, and every year I get to say it's a super supper. It's my one joke."),
      ]),
    ],
    ta_morgue_door: [
      ...N("A door at the back in Ed's capitals: MORGUE. KEEP SHUT. HUMIDITY."),
      IF("here:ta_ed", [say("Ed", "Back issues, 1919 to last Thursday. It's a dehumidifier with a room built round it. Don't let the air in.")]),
    ],
    ta_cour_desk2: [...N("Marge's desk. A dead plant, a phone with the cord still wrapped, and a red pen in a mug that says MARGE in red pen.")],
    ta_cour_scanner: [...N("A police scanner, turned low. A deputy asks dispatch to call somebody's mother. Dispatch says she already did.")],
    ta_cour_layout: [...N("The paste-up table. Ed still lays page one out by hand before he builds it on the computer. A wax roller, and a steel ruler worn shiny along the inches.")],
    ta_cour_fronts: [...N("Front pages in frames. 1978: THE LIST. 2008: LOCAL 112 CLOSES ITS DOORS. 1991: a young Ed holding up the first issue he edited, upside down.")],
    ta_cour_counter: [...N("This week's Courier in a stack on the counter, fifty cents in a cigar box. The classifieds: a man on Elm has a canoe, wants a chainsaw, firm.")],

    // ------------------------------------------------------------------ the library
    ta_teague_talk: [
      IF("has:ta_almanac", [["call", "ta_overdue_desk"]], [
        once("ta_teague_met", [
          ...N("A woman behind the desk, reading glasses on a beaded chain, stamping due dates with a sound like a small gavel."),
          say("Mrs. Teague", "Mrs. Teague. I'm the library Tuesdays, Thursdays and Saturdays. The rest of the week it's a building."),
        ], [
          IF("ta_overdue_slot&!ta_teague_slot", [set("ta_teague_slot"), say("Mrs. Teague", "Somebody put Gene Hale's book through the slot. Thirty-nine years. I put the card back in it. Was that you?"), say("Orion", "Yes."), say("Mrs. Teague", "Good.")],
            [say("Mrs. Teague", "The microfilm reader works. You have to hit it. Not hard. Like you're getting its attention.")]),
        ]),
      ]),
    ],
    ta_lib_desk: [["call", "ta_teague_talk"]],
    ta_microfilm: [
      ...N("A microfilm reader the color of a 1974 refrigerator. Taped to the side: HIT HERE, and an arrow."),
      ["choice", null, [
        ["Hit it", [
          ["sfx", "hit"],
          IF("!ta_mf_1", [
            set("ta_mf_1"),
            ...N("It wakes up with a sound like a dryer. The reel already on it: THE ARDEN COURIER, 1978.",
              "It stops on page three. THE LIST, in alphabetical order, two columns. Between CLINE, R. and CONLEY, D.: COLE, FRANK."),
          ], [
            ...N("It whirs, skips a year, and stops on the Courier for November 1987. A box under the radio listings: WKRD'S HALE: COLD BY THURSDAY.",
              "The next week's paper, same box: THURSDAY'S HIGH, 41. HALE: TOLD YOU."),
          ]),
        ]],
        ["Leave it", []],
      ]],
    ],
    ta_lib_history: [...N("LOCAL HISTORY, two shelves. Yearbooks back to 1950 except 1968, and a binder labeled ARDEN, MISC. the size of a cinder block.")],
    ta_lib_board: [
      ...N("The bulletin board. Piano lessons. A found cat, described in more detail than most people. In Mrs. Lisowski's capitals: WEDNESDAYS, 7, ST. BRIGID'S HALL. ALL WELCOME. COFFEE."),
      IF("holiday:ta_football", [...N("A schedule for the Ironmen, home games starred. Somebody has circled Harlan in pen, hard.")]),
    ],
    ta_lib_stacks: [...N("Fiction, A to L. M to Z is upstairs, and upstairs is closed until they fix the roof. A sign says so. The sign is from 2017.")],

    // ------------------------------------------------------------------ Friday night lights (real Fridays in season, 6 to 10 p.m.)
    ta_fnl: [
      set("ta_fnl_seen"),
      ["bars", true],
      ...N("Friday. The lights are on over the field, and if you fix things you can hear them, a hum under the band. Half of Arden is sitting on aluminum."),
      IF("act==5", [...N("A few people at the end of the row look at you, then at their phones, then back at the field. Nobody moves over.")]),
      IF("act==6", [say("Gil", "Mercer. Up here. There's room if Royce breathes in.")]),
      ...N("You climb up beside Gil and Royce. Arden in maroon, Harlan in white. HOME 14, GUEST 14, fourth quarter. Hollis runs the clock from a card table at the top of the stands."),
      say("Gil", "Watch the clock. Hollis lets it run on their possessions. I've had it timed."),
      say("Royce", "You have not had it timed."),
      say("Gil", "I had it timed in my head."),
      ...N("Harlan gets the ball with a minute left and moves it down the field in short, dull pieces. Fourth down. Their kicker is a sophomore with his socks pulled up past his knees."),
      ...N("The kick goes up, wobbles, hits the left upright with a sound the whole county hears, and drops over the bar."),
      W(900),
      say("Gil", "That's not a kick. That's an accident."),
      say("Royce", "Hit the post and went in, Gil. That's three in every league there is."),
      say("Gil", "It's three. I'm saying how it feels."),
      ...N("HOME 14. GUEST 17. The band plays the fight song anyway, at the tempo of a team that lost. Arden's quarterback sits on the bench with his helmet still on, and nobody goes near him."),
      ["bars", false],
    ],
    ta_fnl_gil: [IF("ta_fnl_seen", [say("Gil", "We play Harlan again next year. I've already got a feeling about it.")], [say("Gil", "Watch the clock. Not the game. The clock.")])],
    ta_fnl_royce: [say("Royce", "Kickoff's seven. Gil gets here at six to complain about the parking. I drive him.")],
    ta_fnl_kline: [
      say("Kline", "I don't pray for the score. They're seventeen. I pray they all get up after the pile."),
      say("Kline", "And I come for the band. The tuba player keeps his phone in the bell. Have you seen it light up?"),
    ],
    ta_fnl_tyler: [say("Tyler", "Two percent. Halftime's in four minutes. I don't need it for halftime.")],
    ta_fnl_hollis: [say("Hollis", "I run the clock. I don't watch the game. You ask me the score, I'll tell you the time.")],
    ta_fnl_dobbs: [say("Mrs. Dobbs", "Chains! Coming through!"), say("Mrs. Dobbs", "Ten yards is ten yards. Nobody argues with me twice.")],
    ta_fnl_kim: [say("Kim", "Hot chocolate's a dollar. It goes to the band. The band needs it."), ["shop", "ta_boosters"]],
    ta_fnl_fan: [...N("A woman in a maroon coat with a cowbell she has been spoken to about. She rings it anyway, once, when nobody's looking.")],
    ta_fnl_player: [...N("Number 54, hands on his knees, not talking to anybody. His mother is somewhere in the stands, and he knows exactly where.")],
    ta_coach_talk: [say("Coach", "Again! ...Harlan on Friday. We lost to Harlan when I played here. Again!")],
    ta_hollis_lines: [say("Hollis", "Lines go down Friday morning so the dew's off by kickoff. Hundred yards of chalk and my knees."), say("Hollis", "Ask me how many games I've seen. None. I run the clock.")],
    ta_scoreboard: [IF("ta_fnl_seen", [...N("HOME 14. GUEST 17. Nobody turns it off between games. The switch is in a box Hollis doesn't have the key to.")],
      [...N("The scoreboard, dark. IRONMEN across the top, in bulbs that light for touchdowns. A sparrow lives in the second O.")])],
    ta_stand: [IF(GAME_ON, [["shop", "ta_boosters"]], [...N("BOOSTERS. The shutter's down. A card taped to it: FRIDAYS. HOT CHOCOLATE $1. EXACT CHANGE PLEASE, WE ARE PARENTS.")])],

    // ------------------------------------------------------------------ St. Brigid's hall and rectory
    ta_church_side: [...N("A side door, propped with a hymnal. It goes through to the hall."), ["sfx", "door"], ["warp", "ta_parish", "church_in"]],
    ta_lisowski_talk: [
      once("ta_lisowski_met", [
        ...N("The parish secretary, at a desk under a corkboard of sign-up sheets, typing the bulletin with the caps lock on, on purpose."),
        say("Mrs. Lisowski", "Lisowski. Monday to Thursday, nine to one. Father's in the church. If it's about the basement, it flooded. If it's about something else, it's probably also the basement."),
      ], [
        IF("weather:rain,storm,drizzle", [say("Mrs. Lisowski", "Raining. I put the bucket at the bottom of the stairs. Father says the sump's fine. The sump is not fine.")],
          [say("Mrs. Lisowski", "Wednesday nights he sets out the chairs himself. He won't let me help, and then he counts them twice.")]),
      ]),
    ],
    ta_kline_rectory: [
      once("ta_kline_r_met", [
        ...N("The rectory kitchen. Father Kline at the table in a cardigan, a paperback held open with the salt shaker, and a mug of tea gone cold."),
        say("Kline", "Mr. Mercer. Sit down. The kettle's still warm."),
        say("Kline", "It's a murder mystery. I read the last page first."),
        say("Orion", "Why?"),
        say("Kline", "So I know who to watch. Then I get to enjoy everybody else being wrong for two hundred pages. Is that a sin? I've never asked."),
      ], [say("Kline", "Page one-ninety. It's the vicar. I've known since Tuesday.")]),
    ],
    ta_urn: [IF("wd:wed&hour>=18&hour<21", [...N("The urn's on and ticking. The chairs are out round it.")],
      [...N("The coffee urn, unplugged, with a paper sign taped to it: WEDNESDAYS. ALL WELCOME. Somebody has added, smaller: (GIL TOO).")])],
    ta_parish_board: [...N("Sign-up sheets in Mrs. Lisowski's capitals. Under USHERS, every Sunday for a year, the same name: ROYCE W.")],
    ta_parish_desk: [...N("Mrs. Lisowski's desk. A jar of peppermints with a card: FOR CHOIR ONLY. The jar's nearly empty. The choir is four people.")],
    ta_costumes: [...N("Pageant costumes in garment bags. A donkey head with one ear sits on top, watching the room.")],
    ta_chair_stack: [...N("Folding chairs, ST. BRIGID'S stenciled on each back. The hall's good chairs went to the school in 2015.")],
    ta_basement_door: [IF("weather:rain,storm,drizzle", [...N("The basement door, stuck in its frame. Down there, water, moving. Not a lot. Enough.")],
      [...N("The basement door. A sign: CLOSED, WATER. Pencil marks up the frame with dates beside them, like a child's height. The highest one is this year.")])],
    ta_rectory_counter: [...N("A Browns schedule on the fridge with every loss circled. It's a lot of circling.")],

    // ------------------------------------------------------------------ the Lantern's kitchen
    ta_swing_door: [
      IF("hour>=20|hour<10", [...N("The swing door to the kitchen. Sarah, without turning round: \"Wash your hands if you're touching anything, hon.\"")],
        [...N("The swing door to the kitchen. Peg, from the register: \"Kitchen's not a shortcut.\" It is, though.")]),
      ["warp", "ta_lantern_back", 8, 7],
    ],
    ta_kitchen_phone: [...N("The kitchen phone, with a cord long enough to reach the walk-in. A list taped beside it in Sarah's hand: PIE (RAY). EGGS (TUES). And by itself at the bottom: SUNDAYS, LEAVE THE LINE FREE.")],
    ta_kitchen_radio: [IF("hour>=22|hour<2", [...N("Sarah's radio, Night Line, low. Nobody's called in a while, so Marty is reading next week's school lunch menu, slowly.")],
      [...N("Sarah's radio, off. Peg's rule: no radio before eight. Sarah's rule: no Peg after eight.")])],
    ta_pie_case: [...N("The pie case, from behind. No labels on this side either. On the inside of the glass, in grease pencil where only staff can see it: DON'T.")],
    ta_sarah_table: [...N("Sarah's table by the radio, for her two o'clock break. A postcard propped on the napkin holder: a gray ship on a blue sea, SAN DIEGO. On the back, in her son's capitals: SUNDAY. SAME TIME.")],
    ta_biscuit_spot: [...N("By the back door, a folded towel with a beagle-shaped dent in it, and a bowl. Somebody has written on the bowl in marker, recently: RACCOONS.")],
    ta_stove: [IF("hour>=6&hour<20", [...N("The flat-top's hot. Somebody ordered a burger for breakfast. Nobody here judges.")],
      [...N("The flat-top's off and scraped. After eight it's pie and eggs, and the eggs are a favor.")])],
    ta_ray_pies: [
      ...N("Ray at the back door, a stack of white boxes held level against his chest. Every box says PIE in the same marker."),
      say("Ray", "Four. Same as always."),
      ...N("He sets them on the steel table, squares them to the edge, and goes."),
    ],

    // ------------------------------------------------------------------ the S&L, the motel, the Mart, by the hour
    ta_queue: [IF("wd:fri", [...N("Friday. Payday. The line for the one teller goes back past the drawings, and everybody in it filled their slip out at home.")],
      [...N("The line for the one teller. A woman with a passbook she likes to see written in. A man with forty dollars in rolled quarters.")])],
    ta_motel_tv: [
      IF("hour>=1&hour<6", [...N("The lobby TV, on a shelf over the brochures: a man selling a knife that cuts through a shoe. The clerk has seen this one.")], [
        IF("hour>=6&hour<12", [...N("The lobby TV: the morning news with the sound off. A traffic camera watches an empty road for a long time.")], [
          IF("hour>=12&hour<17", [...N("The lobby TV: a game show. A woman wins a boat. She lives in Kansas.")],
            [...N("The lobby TV: a ballgame from out west, a few innings behind, the score in the corner.")]),
        ]),
      ]),
    ],
    ta_truck: [
      say("Driver", "Thursday. Like it says on the clipboard."),
      IF("!tn_paint_bought", [say("Driver", "No paint this week. Paint's a different truck. Paint's a different Thursday.")]),
    ],
  });

  // ===========================================================================
  // Barks (four lines, short; nothing the main path needs)
  // ===========================================================================
  const bark = (id, who, o, lines) => { G.barks["ta_" + id] = Object.assign({ who }, o, { lines }); };
  bark("hw_josie", "ta_hw_josie", { map: "ta_maple" }, ["Single file!", "I'm in charge."]);
  bark("hw_kaylee", "kaylee", { map: "ta_maple", holiday: "trickortreat" }, ["It's ten past two.", "Don't touch my hands."]);
  bark("hw_albee", "albee", { map: "ta_maple", holiday: "trickortreat" }, ["Two each. I'm counting.", "Biscuit, NO."]);
  bark("hale_home", "hale", { map: "ta_hale_house" }, ["Listen to this boy.", "Gene'd have said Thursday."]);
  bark("petrakis", "ta_petrakis", {}, ["Hall opened at six.", "Twenty-eight forty. In a can."]);
  bark("kids", "ta_kid_a", {}, ["Not past the fence!", "We're digging UNDER."]);
  bark("coach", "ta_coach", {}, ["Again!", "Hands! Use your hands!", "Harlan's Friday!"]);
  bark("hollis_am", "ta_hollis_am", {}, ["Dew's off by seven.", "My knees vote no."]);
  bark("gil_f", "ta_gil_f", {}, ["Watch the clock.", "That's holding. I felt it."]);
  bark("royce_f", "ta_royce_f", {}, ["It's legal, Gil.", "Sit down, Gil."]);
  bark("kline_f", "ta_kline_f", {}, ["Get up, son. Get up.", "Good. He's up."]);
  bark("tyler_f", "ta_tyler_f", {}, ["Two percent.", "One percent."]);
  bark("dobbs_f", "ta_dobbs_f", {}, ["Chains!", "Ten yards is ten yards."]);
  bark("kim_f", "ta_kim_f", {}, ["Hot chocolate! For the band!"]);
  bark("fan1", "ta_fan1", {}, ["IRONMEN!", "Hold! HOLD!"]);
  bark("fan3", "ta_fan3", {}, ["Ref, you're missing a good game!"]);
  bark("ed", "ta_ed", { map: "ta_courier" }, ["Paper closes at eleven.", "Who spells Szabo with an s-z-o?"]);
  bark("ed_tap", "ta_ed", { map: "ta_bar" }, ["Pencils down.", "I'll know."]);
  bark("teague", "ta_teague", {}, ["Shh. Nicely.", "Due the twelfth."]);
  bark("lisowski", "ta_lisowski", {}, ["It's the basement, isn't it."]);
  bark("ray_pies", "ta_ray_pies", {}, ["Four."]);
  bark("bq1", "ta_bq1", {}, ["I like it written in the book."]);
  bark("bq2", "ta_bq2", {}, ["Forty dollars. All quarters."]);
  bark("bq3", "ta_bq3", {}, ["Every other Friday. Like a clock."]);
  bark("driver", "ta_driver", {}, ["Thursday.", "Sign here. And here."]);
  G.barks.ta_tyler_f.seq = true;
})(window.GAME);

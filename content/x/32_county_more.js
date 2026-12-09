// ORION Retro expansion, R2: the county (content/x/32_county_more.js). Prefix cc_.
// Design: Design/EXPANSION.md §3.2 (maps), §4.2 (the data-center vote, the reservoir rumor), §4.3 (cc_gallery, The Gallery).
//
// MAPS   cc_harlan (the county seat, 40x26)   cc_courthouse   cc_harlan_library   cc_spoke (the bar)
//        cc_reservoir (Harlan Lake and the dam)   cc_gatehouse   cc_gallery (dungeon, 40x20)
//        cc_tanner (Tanner Creek, 34x22)   cc_tanner_stop (the truck stop)
//        cc_plant_road is not built here (not in this package's brief).
// QUESTS qcc_gallery "Eleven Feet" (Acts II-V start; Booth Four or the dam operator), qcc_issue4 "Thirty-One" (Act V).
// PUSHES onto other files' data (helpers only): world (3 icons, markers cc_harlan / cc_reservoir / cc_tanner, warps),
//        lantern (Booth Four's spare bench at 12,5 = cc_booth; overheard steps at 12-13,6 while Gil is in; one prop), G.people.royce.sched (+1: Saturday afternoons at the lake).
// FLAGS set here: cc_rumor, cc_gallery_open, cc_hot_done, cc_weir, cc_settled, cc_count_done, cc_szabo_out, cc_plat (+ chest flags).
// FLAGS read from others: questdone:qco_fence_line, quest:qco_dale, cy_neva_log, cy_martin_died (30_county);
//        quest:qar_cloud_gray, questdone:qar_cloud_gray, tn_dana_gary (20_town).
//
// SPOTS FOR ARC PACKAGES (markers; all walkable):
//   cc_tanner       lh_car (Creek Street, by the house)  lh_house (sidewalk at the old house, door 23,4)  lh_yard (side yard)
//                   lh_bridge (the Creek Street footbridge from Dana's photo)  lh_payphone (stand here, the phone is on the wall at 25,16)
//                   stop_door  entry_w  entry_e
//   cc_tanner_stop  lh_booth (sit here, the booth seat is 8,1; table 9,1)  lh_booth_b (opposite seat, 10,1)  counter  entry
//   cc_harlan_library  cr_table (beside the local-history table)  cr_boxes (floor space for 41 boxes)  ebert  history_door  entry
//   cc_courthouse   records (the recorder's shelves)  bench  count_table  entry
//   cc_harlan       court_out  lib_out  spoke_out  entry_w  entry_s
// Local-history room hours: Mon-Sat 9-18 (the library door is closed outside them). Mrs. Ebert keeps the same hours.
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "quests", "portraits"]) G[k] = G[k] || {};
  G.barks = G.barks || {}; G.talks = G.talks || {}; G.places = G.places || {};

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
  function addEvent(mapId, e) { const m = G.maps[mapId]; if (!m) return; const [x, y] = spot(mapId, e.x, e.y, e.on === "act"); (m.events = m.events || []).push(Object.assign({}, e, { x, y })); }
  // exact placement (two step events with disjoint conds share a tile; the tile is checked free of others' events first)
  function addEventAt(mapId, e) { const m = G.maps[mapId]; if (!m) return; if ((m.events || []).some((o) => o.x === e.x && o.y === e.y && !/^cc_/.test(o.script))) throw new Error(`tile taken ${mapId} ${e.x},${e.y}`); (m.events = m.events || []).push(e); }
  function addWarp(mapId, w) { const m = G.maps[mapId]; if (!m) return; (m.warps = m.warps || []).push(w); }
  // rows drawn with legend characters that also mark named spots: { ch: [tile, markerName] }
  function build(rows, legend) {
    const pts = {}, all = {};
    const tiles = rows.map((r, y) => [...r].map((c, x) => { const L = (legend || {})[c]; if (!L) return c; if (L[1]) { if (!pts[L[1]]) pts[L[1]] = [x, y]; (all[L[1]] = all[L[1]] || []).push([x, y]); } return L[0]; }).join(""));
    return { tiles, pts, all };
  }
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return { set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; }, rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); }, rows() { return g.map((r) => r.join("")); } };
  }
  const say = (who, t) => ["say", who, t];
  const N = (...lines) => lines.map((t) => ["say", null, t]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (prompt, opts) => ["choice", prompt, opts];
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const call = (s) => ["call", s];
  const Q = (id, op, log) => (log ? ["quest", id, op, log] : ["quest", id, op]);
  const W = (ms) => ["wait", ms || 900];
  const warp = (m, a) => (a != null ? ["warp", m, a] : ["warp", m]);
  function chest(flag, text, items, gold) {
    G.scripts[flag] = [...N(text), ...items.map(([i, n]) => give(i, n)), ...(gold ? [["gold", gold]] : []), ["sfx", "item"], set(flag)];
    return { on: "act", script: flag, cond: "!" + flag };
  }
  const port = (name, look) => { if (!G.portraits[name] && G.looks[look]) G.portraits[name] = look; };
  const DRY = "!rain,storm,snow,sleet,blizzard";
  const WK = "mon,tue,wed,thu,fri";
  const RAIN = "weather:rain,storm,drizzle,sleet";
  const ICE = "weather:snow,sleet,blizzard,frost";

  // ===========================================================================
  // Looks and portraits
  // ===========================================================================
  Object.assign(G.looks, {
    cc_marla: { hair: "#7a5a3a", skin: "#e2b08a", shirt: "#2a4a7a", pants: "#3a3a30", style: "cap" },
    cc_curtis: { hair: "#2a1a10", skin: "#8a5a3a", shirt: "#5a6a4a", pants: "#2a2a3a", style: "hood" },
    cc_vuk: { hair: "#c8b8a8", skin: "#f0caa8", shirt: "#7a3a5a", pants: "#3a3040", style: "bun" },
    cc_ebert: { hair: "#e0e0e0", skin: "#f2d0b4", shirt: "#4a6a5a", pants: "#3a3a3a", style: "bun" },
    cc_pike: { hair: "#a89888", skin: "#e8c0a0", shirt: "#8a6aa0", pants: "#4a4050", style: "long" },
    cc_duane: { hair: "#5a3a20", skin: "#d8a888", shirt: "#3a3a3a", pants: "#2a2a4a", style: "beard" },
    cc_abernathy: { hair: "#d8d8d8", skin: "#e8c4a4", shirt: "#4a4a6a", pants: "#2a2a30", style: "bald" },
    cc_roadcrew: { hair: "#4a3a2a", skin: "#c89068", shirt: "#e8a020", pants: "#3a3a40", style: "cap" },
    cc_dettmer: { hair: "#6a6a6a", skin: "#e8c0a0", shirt: "#e8e8e0", pants: "#2a2a3a", style: "bald" },
    cc_carla: { hair: "#a04a2a", skin: "#f0caa8", shirt: "#3a7a4a", pants: "#2a2a3a", style: "long" },
    cc_bud: { hair: "#8a8a8a", skin: "#d8a888", shirt: "#7a2a2a", pants: "#3a3a3a", style: "cap" },
    cc_deputy: { hair: "#2a2a2a", skin: "#c99572", shirt: "#8a7a5a", pants: "#4a4030", style: "uniform" },
    cc_dewey: { hair: "#3a2a1a", skin: "#e2b28a", shirt: "#c84a8a", pants: "#3a3a4a", style: "short" },
    cc_lantz: { hair: "#7a6a5a", skin: "#f0caa8", shirt: "#4a5a8a", pants: "#3a3a4a", style: "bun" },
    cc_ronnie: { hair: "#c8a050", skin: "#e8bf98", shirt: "#2a6a3a", pants: "#3a3a4a", style: "short" },
    cc_mae: { hair: "#b0b0b0", skin: "#d9a982", shirt: "#7a3030", pants: "#2a2a30", style: "long" },
    cc_teen: { hair: "#1a1a1a", skin: "#a87050", shirt: "#3a3a8a", pants: "#2a2a2a", style: "hood" },
    cc_teen2: { hair: "#c8a060", skin: "#f0caa8", shirt: "#8a2a2a", pants: "#2a2a3a", style: "long" },
    cc_kenzie: { hair: "#6a3a5a", skin: "#e8bf98", shirt: "#c8c8c8", pants: "#2a2a3a", style: "long" },
    cc_marcus: { hair: "#1a1a1a", skin: "#7a4a2e", shirt: "#c8c8c8", pants: "#2a2a3a", style: "short" },
    cc_fisher: { hair: "#6a6a5a", skin: "#d8a888", shirt: "#4a6a3a", pants: "#3a3a2a", style: "cap" },
    cc_rhonda: { hair: "#c8783a", skin: "#f0caa8", shirt: "#c84a4a", pants: "#2a2a3a", style: "bun" },
    cc_faye: { hair: "#3a2a3a", skin: "#c99572", shirt: "#4a4a8a", pants: "#2a2a30", style: "long" },
    cc_trucker2: { hair: "#5a4a3a", skin: "#e2b28a", shirt: "#3a5a8a", pants: "#3a3a4a", style: "cap" },
  });
  for (const [n, l] of [["Marla", "cc_marla"], ["Curtis", "cc_curtis"], ["Mrs. Vukovich", "cc_vuk"], ["Mrs. Ebert", "cc_ebert"], ["Mrs. Pike", "cc_pike"],
    ["Duane", "cc_duane"], ["Abernathy", "cc_abernathy"], ["Road crew", "cc_roadcrew"], ["Dettmer", "cc_dettmer"], ["Carla", "cc_carla"], ["Bud", "cc_bud"],
    ["Deputy Haskins", "cc_deputy"], ["Dewey", "cc_dewey"], ["Mrs. Lantz", "cc_lantz"], ["Ronnie", "cc_ronnie"], ["Mae", "cc_mae"], ["Fisherman", "cc_fisher"],
    ["Rhonda", "cc_rhonda"], ["Faye", "cc_faye"], ["Trucker", "cc_trucker2"], ["Kenzie", "cc_kenzie"], ["Wade", "cc_marcus"], ["Tyson", "cc_teen"], ["Ava", "cc_teen2"]]) port(n, l);

  // ===========================================================================
  // Quests and key items
  // ===========================================================================
  Object.assign(G.quests, {
    qcc_gallery: { name: "Eleven Feet", region: "County", giver: "Booth Four", desc: "Gil says Harlan Lake is down eleven feet and the data center did it. Royce says it goes down every year. Neither of them has looked.", reward: "Something in writing for Bev" },
    qcc_issue4: { name: "Thirty-One", region: "County", giver: "Booth Four", desc: "Issue 4 sells Harlan Lake water to a data center two counties over. It passed by a few dozen votes, so they're counting it again in Harlan.", reward: "Field Notes" },
  });
  Object.assign(G.items, {
    cc_drawdown_log: { name: "Drawdown Log, 1962-2026", kind: "key", desc: "Your copy of the Harlan Lake pool ledgers. Drawdown begins October 1 every year since 1962, to eleven feet below summer pool. It says nothing about the data center either way." },
  });
  G.shops.cc_fuel = ["coffee", "energy_drink", "first_aid", "sy_antacid"];
  G.shops.cc_tanner_shop = ["coffee", "sy_thermos", "energy_drink", "first_aid", "smelling_coffee"];

  // ===========================================================================
  // Enemies: The Gallery. One set for Act II (party Lv 3-8), one for Act V on (Lv 15-19). Tuned with tools/balance.js.
  // ===========================================================================
  Object.assign(G.skills, {
    cc_heard_it: { name: "Heard It Somewhere", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.0 },
    // Hot Take heats up: Doubling Down stacks (ATK x1.3 each time, up to x2.2) until something cold (composure) cools it
    cc_doubling_down: { name: "Doubling Down", mp: 0, target: "self", type: "buff", buff: { atk: 1.3 }, turns: 4, stack: true, cap: 2.2 },
    cc_boil: { name: "Boiling Point", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 1.6, status: { id: "rattled", chance: 0.35, turns: 2 } },
  });
  const foe = (name, hp, atk, def, wit, spd, colors, skills, extra) => Object.assign({ name, hp, atk, def, wit, spd, exp: Math.round(hp / 3), gold: Math.round(hp / 4), colors, size: 1, skills: skills || [] }, extra || {});
  const C = { seep: ["#6a8a9a", "#1a2a34", "#c8e0ec"], ring: ["#a08a6a", "#3a2a1a", "#e8dcc0"], cousin: ["#c87a4a", "#3a1a10", "#f0d8b0"], head: ["#5a6a7a", "#141c24", "#e0e8f0"], hot: ["#ff7a2a", "#3a0a00", "#ffe0a0"] };
  const D = {
    seep: "Water that got into the concrete in 1962 and has been leaving ever since, a drop at a time.",
    ring: "The line on the shore where the water used to be. People point at it from their cars.",
    cousin: "Works out at the dam, or knows a guy who does. Heard it from him directly, more or less.",
    head: "Thirty-one feet of water in a pipe, leaning on a gauge that has never once complained.",
    hot: "Every opinion anybody ever had at the boat ramp, served warm.",
  };
  Object.assign(G.enemies, {
    cc_seep: foe("Seep", 40, 11, 4, 10, 8, C.seep, [{ id: "hiss", chance: 0.25 }], { weak: ["logic"], desc: D.seep }),
    cc_ring: foe("Bathtub Ring", 52, 12, 5, 10, 6, C.ring, [{ id: "smear", chance: 0.25 }], { weak: ["evidence"], desc: D.ring }),
    cc_cousin: foe("Somebody's Cousin", 36, 12, 4, 12, 15, C.cousin, [{ id: "spread", chance: 0.25 }], { weak: ["fact"], desc: D.cousin, drop: { item: "coffee", chance: 0.25 } }),
    cc_head: foe("Pressure Head", 58, 13, 6, 10, 7, C.head, [{ id: "lunge", chance: 0.2 }], { weak: ["logic"], desc: D.head }),
    cc_hot_take: foe("Hot Take", 210, 13, 6, 13, 12, C.hot, [{ id: "cc_heard_it", chance: 0.25 }, { id: "cc_doubling_down", chance: 0.3 }, { id: "cc_boil", chance: 0.25 }],
      { size: 2, exp: 260, gold: 150, weak: ["cold"], resist: ["warmth"], strip: ["cold"], stripMsg: "It cools a little.", desc: D.hot, drop: { item: "field_notes", chance: 1 } }),
    cc_seep5: foe("Seep", 140, 22, 9, 22, 9, C.seep, [{ id: "hiss", chance: 0.25 }], { weak: ["logic"], desc: D.seep }),
    cc_ring5: foe("Bathtub Ring", 165, 23, 10, 22, 7, C.ring, [{ id: "smear", chance: 0.25 }], { weak: ["evidence"], desc: D.ring }),
    cc_cousin5: foe("Somebody's Cousin", 130, 24, 9, 25, 17, C.cousin, [{ id: "spread", chance: 0.25 }], { weak: ["fact"], desc: D.cousin, drop: { item: "energy_drink", chance: 0.2 } }),
    cc_head5: foe("Pressure Head", 180, 24, 10, 22, 8, C.head, [{ id: "lunge", chance: 0.2 }], { weak: ["logic"], desc: D.head }),
    cc_hot_take5: foe("Hot Take", 1000, 27, 11, 28, 13, C.hot, [{ id: "cc_heard_it", chance: 0.25 }, { id: "cc_doubling_down", chance: 0.3 }, { id: "cc_boil", chance: 0.25 }],
      { size: 2, exp: 1200, gold: 600, weak: ["cold"], resist: ["warmth"], strip: ["cold"], stripMsg: "It cools a little.", desc: D.hot, drop: { item: "trauma_kit", chance: 1 } }),
  });
  Object.assign(G.troops, {
    cc_t_1: ["cc_seep", "cc_seep"], cc_t_2: ["cc_cousin", "cc_ring"], cc_t_3: ["cc_head", "cc_seep"], cc_t_4: ["cc_ring", "cc_cousin"], cc_t_5: ["cc_head", "cc_cousin"],
    cc_t_boss: ["cc_hot_take"],
    cc_t5_1: ["cc_seep5", "cc_seep5"], cc_t5_2: ["cc_cousin5", "cc_ring5"], cc_t5_3: ["cc_head5", "cc_seep5"], cc_t5_4: ["cc_ring5", "cc_cousin5"], cc_t5_5: ["cc_head5", "cc_cousin5"],
    cc_t5_boss: ["cc_hot_take5"],
  });

  // ===========================================================================
  // MAP: cc_harlan, the county seat (40 x 26)
  // ===========================================================================
  // rows are assembled from parts so every row is exactly 40 wide; s(n) = sidewalk, r(n) = road
  const s = (n) => "\"".repeat(n), r = (n) => "=".repeat(n);
  const hr = build([
    "T".repeat(40),
    "T.RRRRRRR..RRRRRRRRRRRRRRRRRR..RRRRRRR.T",
    "T.RRRRRRR..RRRRRRRRRRRRRRRRRR..RRRRRRR.T",
    "T.RRRRRRR..RRRRRRRRRRRRRRRRRR..RRRRRRR.T",
    "T.#W#W#W#..#W#W#W#a#WW#a#W#W#..#WaWaW#.T",
    "T.###D###L.#######a#DD#a#####.L##aDa##.T",
    "T" + s(38) + "T",
    "@" + r(38) + "T",
    r(39) + "T",
    "T" + s(8) + "==" + s(18) + "==" + s(8) + "T",
    "TRRRRRRRR==" + s(1) + "ww..L.w" + s(2) + "w.L..ww" + s(1) + "==..RRRRR.T",
    "TRRRRRRRR==" + s(1) + "w.b...T" + s(2) + "T...b.w" + s(1) + "==..RRRRR.T",
    "TRRRRRRRR==" + s(8) + "aa" + s(8) + "==..#WKW#.T",
    "T#W#WW#W#==" + s(1) + "w.b...T" + s(2) + "T...b.w" + s(1) + "==" + s(7) + "CT",
    "T#WW##WW#==" + s(1) + "ww..L.w" + s(2) + "w.L..ww" + s(1) + "==" + s(1) + "E" + s(2) + "E" + s(3) + "T",
    "T..)....." + "==" + s(18) + "==........T",
    "T" + s(8) + "==" + s(18) + "==" + s(8) + "T",
    "T" + r(38) + "T",
    "T" + r(38) + "T",
    "T.RRRRR..==.RRRRR...fffffffffffff.fffffT",
    "T.RRRRR..==.RRRRR...f2222222222...RRR.fT",
    "T.#W#W#..==.#W#W#...f..........:::#W#.fT",
    "T.##D##..==.##D##...f:::::::::::::::::fT",
    "T.z.:..T.==..z:.w...f:...............:fT",
    "T" + s(8) + "==" + s(9) + "f:::::::::::::::::fT",
    "TTTTTTTTT==" + "T".repeat(29),
  ], { "@": ["=", "entry_w"] });
  G.maps.cc_harlan = {
    name: "Harlan", music: "town", tiles: hr.tiles, entry: hr.pts.entry_w,
    markers: { entry_w: [1, 7], entry_s: [9, 24], court_out: [20, 6], lib_out: [34, 6], spoke_out: [5, 6] },
    amb: { early: "birds:0.6", morning: "birds:0.5+traffic:0.5", afternoon: "traffic:0.5", evening: "traffic:0.4", night: "crickets:0.4", late: "quiet" },
    npcs: [
      { id: "cc_dewey", x: 6, y: 15, look: "cc_dewey", dir: "down", talk: "cc_dewey_talk", pose: "sit", asleep: { hour: "1-6" }, sleepTalk: "cc_dewey_zzz" },
      { id: "cc_lantz", x: 22, y: 13, look: "cc_lantz", dir: "down", talk: "cc_lantz_talk", wd: "sat", hour: "8-13", season: "autumn", weather: DRY },
      { id: "cc_ronnie", x: 17, y: 6, look: "cc_ronnie", dir: "down", talk: "cc_signs_talk", cond: "act==5&!cc_count_done", hour: "9-18", weather: DRY },
      { id: "cc_mae", x: 24, y: 6, look: "cc_mae", dir: "down", talk: "cc_signs_talk", cond: "act==5&!cc_count_done", hour: "9-18", weather: DRY },
      { id: "cc_teen", x: 32, y: 20, look: "cc_teen", dir: "left", talk: "cc_teens_talk", wd: "fri,sat", hour: "20-24", weather: DRY },
      { id: "cc_teen2", x: 33, y: 21, look: "cc_teen2", dir: "up", talk: "cc_teens_talk", wd: "fri,sat", hour: "20-24", weather: DRY },
    ],
    events: [
      { x: 20, y: 4, on: "act", script: "cc_h_clock" }, { x: 21, y: 4, on: "act", script: "cc_h_clock" },
      { x: 4, y: 13, on: "act", script: "cc_h_hardware" },
      { x: 7, y: 13, on: "act", script: "cc_h_bonds" },
      { x: 35, y: 12, on: "act", script: "cc_h_fuel" },
      { x: 11, y: 15, on: "act", script: "cc_h_phone" },
      { x: 2, y: 23, on: "act", script: "cc_h_sign_yes" }, { x: 13, y: 23, on: "act", script: "cc_h_sign_no" },
      { x: 26, y: 19, on: "act", script: "cc_h_fair" },
      { x: 25, y: 20, on: "act", script: "cc_h_stand" },
    ],
    warps: [
      { x: 0, y: 7, to: "world", at: "cc_harlan" }, { x: 0, y: 8, to: "world", at: "cc_harlan" },
      { x: 9, y: 25, to: "world", at: "cc_harlan" }, { x: 10, y: 25, to: "world", at: "cc_harlan" },
      { x: 5, y: 5, to: "cc_spoke", at: "entry", closed: { hour: "2-11", say: "THE SPOKE. OPEN 11 A.M. TO 2 A.M. A chalkboard by the door says SOUP: BEAN." } },
      { x: 20, y: 5, to: "cc_courthouse", at: "entry", closed: { cond: "wd:sat,sun|hour<8|hour>=17", knock: "cc_ch_knock", prompt: "The courthouse doors are locked." } },
      { x: 21, y: 5, to: "cc_courthouse", at: "entry", closed: { cond: "wd:sat,sun|hour<8|hour>=17", knock: "cc_ch_knock", prompt: "The courthouse doors are locked." } },
      { x: 34, y: 5, to: "cc_harlan_library", at: "entry", closed: { cond: "wd:sun|hour<9|hour>=18", say: "HARLAN PUBLIC LIBRARY. MONDAY TO SATURDAY, 9 TO 6." } },
    ],
    props: [
      { x: 19, y: 12, t: "flag" },
      { x: 20, y: 4, t: "wreath", cond: "holiday:christmas" }, { x: 21, y: 4, t: "wreath", cond: "holiday:christmas" },
      { x: 3, y: 23, t: "pumpkin", cond: "holiday:halloween" }, { x: 15, y: 23, t: "pumpkins", cond: "holiday:halloween" },
      { x: 16, y: 13, t: "snowman", cond: "weather:snow&season:winter" },
      { x: 11, y: 15, t: "phone" },
    ],
  };

  // --- cc_courthouse (25 x 13): the recorder on the left, the hearing room on the right, the lobby below ---
  const ch = build([
    "-------------------------",
    "-kk_kk_kk-jjjjjjjjjjjjjj-",
    "-________-______________-",
    "-KKKKK_KK-_&&&&&__&&&&&_-",
    "-________-______________-",
    "-________-_&&&&&__&&&&&_-",
    "-________-______________-",
    "-----_-----------D-------",
    "-ttttttttttttttttttttttt-",
    "-!ttttPPPttttttttPPPtttX-",
    "-ttttttttttttttttttttttt-",
    "-tttttttttt@ttttttttttpt-",
    "-----------D-------------",
  ], { "@": ["t", "entry"] });
  G.maps.cc_courthouse = {
    name: "Arden County Courthouse", music: "town", tiles: ch.tiles, entry: ch.pts.entry,
    markers: { entry: ch.pts.entry, records: [2, 2], bench: [7, 10], count_table: [16, 2] },
    amb: "hvac:0.5",
    npcs: [
      { id: "cc_deputy", x: 13, y: 11, look: "cc_deputy", dir: "left", talk: "cc_deputy_talk" },
      { id: "cc_vuk", x: 7, y: 2, look: "cc_vuk", dir: "down", talk: "cc_vuk_talk", wd: WK, hour: "8-17", idle: "work" },
      { id: "cc_dettmer", x: 16, y: 2, look: "cc_dettmer", dir: "down", talk: "cc_count", cond: "act==5&!cc_count_done" },
      { id: "cc_carla", x: 11, y: 2, look: "cc_carla", dir: "right", talk: "cc_observers", cond: "act==5&!cc_count_done" },
      { id: "cc_bud", x: 23, y: 2, look: "cc_bud", dir: "left", talk: "cc_observers", cond: "act==5&!cc_count_done" },
      { id: "cc_laszlo", x: 17, y: 10, look: "man3", dir: "up", talk: "cc_szabo_count", pose: "sit", nudge: [0, -6], cond: "act==5&quest:qcc_issue4&!cc_szabo_out", hour: "8-18", variant: "optional coda; the count itself keeps no hours" },
      { id: "cc_andy", x: 19, y: 10, look: "martin", dir: "up", talk: "cc_szabo_count", pose: "sit", nudge: [0, -6], cond: "act==5&quest:qcc_issue4&!cc_szabo_out", hour: "8-18", variant: "optional coda; the count itself keeps no hours" },
    ],
    events: [
      { x: 1, y: 1, on: "act", script: "cc_ch_plats" }, { x: 4, y: 1, on: "act", script: "cc_ch_plats" },
      { x: 7, y: 9, on: "act", script: "cc_ch_bench" },
      { x: 23, y: 9, on: "act", script: "cc_ch_stairs" },
      { x: 1, y: 9, on: "act", script: "cc_ch_vending" },
    ],
    warps: [{ x: 11, y: 12, to: "cc_harlan", at: "court_out" }],
  };

  // --- cc_harlan_library (22 x 12): Carnegie, 1911; the local-history room is behind the stacks ---
  const lb = build([
    "----------------------",
    "-kkkk_kkkk-kkkkkkkkkk-",
    "-_________-__________-",
    "-kk_kk_kk_-_jj____n__-",
    "-_________-_jj____n__-",
    "-_jj__jj__-_____E____-",
    "-_jj__jj__-k________k-",
    "-_________---D--------",
    "-____________________-",
    "-__KKKK_____________p-",
    "-p_________@_________-",
    "----------D-----------",
  ], { "@": ["_", "entry"] });
  G.maps.cc_harlan_library = {
    name: "Harlan Public Library", music: "town", tiles: lb.tiles, entry: [10, 10],
    markers: { entry: [10, 10], history_door: [13, 8], cr_table: [14, 4], cr_boxes: [12, 6], ebert: [15, 3] },
    amb: "hvac:0.3",
    npcs: [
      { id: "cc_ebert", x: 15, y: 3, look: "cc_ebert", dir: "down", talk: "cc_ebert_talk", wd: "mon,tue,wed,thu,fri,sat", hour: "9-18" },
      { id: "cc_pike", x: 1, y: 5, look: "cc_pike", dir: "right", talk: "cc_pike_talk", pose: "sit", wd: "tue,thu,sat", hour: "10-16" },
    ],
    events: [
      { x: 11, y: 6, on: "act", script: "cc_lib_fair" }, { x: 20, y: 6, on: "act", script: "cc_lib_fair" },
      { x: 16, y: 5, on: "act", script: "cc_lib_film" },
      { x: 4, y: 9, on: "act", script: "cc_lib_desk" },
    ],
    warps: [{ x: 10, y: 11, to: "cc_harlan", at: "lib_out" }],
  };

  // --- cc_spoke (16 x 9): the bar across from the courthouse ---
  const sp = build([
    "----------------",
    "-kkkkkkk__z__$_-",
    "-______________-",
    "-KKKKKKK_______-",
    "-&&_&&__&______-",
    "-_______%j%_%j%-",
    "-___jj_________-",
    "-p_____@_______-",
    "-------D--------",
  ], { "@": ["_", "entry"] });
  G.maps.cc_spoke = {
    name: "The Spoke", music: "night", tiles: sp.tiles, entry: sp.pts.entry, markers: { entry: sp.pts.entry },
    amb: { any: "pub:0.6+hum60:0.2", afternoon: "pub:0.3" },
    npcs: [
      { id: "cc_duane", x: 3, y: 2, look: "cc_duane", dir: "down", talk: "cc_duane_talk", hour: "11-2", idle: "work" },
      { id: "cc_abernathy", x: 6, y: 4, look: "cc_abernathy", dir: "up", talk: "cc_abernathy_talk", pose: "sit", hour: "19-1" },
      { id: "cc_roadcrew", x: 12, y: 6, look: "cc_roadcrew", dir: "up", talk: "cc_roadcrew_talk", pose: "sit", nudge: [0, -8], wd: WK, hour: "15-20" },
    ],
    events: [{ x: 10, y: 1, on: "act", script: "cc_sp_darts" }, { x: 13, y: 1, on: "act", script: "cc_sp_jukebox" }],
    warps: [{ x: 7, y: 8, to: "cc_harlan", at: "spoke_out" }],
  };

  // ===========================================================================
  // MAP: cc_reservoir, Harlan Lake and the dam (36 x 22)
  // ===========================================================================
  const rs = build([
    "TTTTTTT~~~~~~~~~~~~~~~~~~~~~~TTTTTTT",
    "TTT..ss~~~~~~~~~~~~~~~~~~~~~~ssTTTTT",
    "T....s~~~~~~~~~~~~~~~~~~~~~~~~s..TTT",
    "T.w..s~~~~~~~~~~~~~~~~~~~~~~~~s...TT",
    "T.b>.\"\"~~~~~~~~~~~~~~~~~~~~~~~ss...T",
    "T....\"\"~~~~~~~~~~~~~~~~~~~~~~~~s...T",
    "T.z..\"\"s~~~~~~~~~~~~~~~~~~~~~~sRRRRR",
    "T....\"\"sss<ssssssssssssssssssssRRRRR",
    "TCC:.." + "#".repeat(25) + "#W#W#",
    "TCC:...333L3333333L3333333L333.#WDW#",
    "@" + "=".repeat(33) + ".T",                  // the lane ends at the gatehouse door, not in a tree
    "T.....:333L3333333L3333333L333..\".TT",
    "T..T..:#######################..\".TT",
    "T.T...:#######################..\".TT",
    "T..T..:#######################..\".TT",
    "TT....:###########D###########..\"..T",
    "T....." + "\"".repeat(27) + ".TT",
    "TT..T.tttt~~~~~~~~~~~~~~~~~~~ttttT.T",
    "T...T.tt~~~~~~~~~~~~~~~~~~~~~~~tt.TT",
    "TT.TTT.~~~~~~~~~~~~~~~~~~~~~~~..TTTT",
    "TTTTTTT~~~~~~~~~~~~~~~~~~~~~~TTTTTTT",
    "TTTTTTTTTT~~~~~~TTTTTTTTTTTTTTTTTTTT",
  ], { "@": ["=", "entry"], ">": [".", "overlook"], "<": ["s", "royce"] });
  G.maps.cc_reservoir = {
    name: "Harlan Lake", music: "field", tiles: rs.tiles, entry: [1, 10],
    markers: { entry: [1, 10], gate_out: [33, 10], gallery_out: [18, 16], royce: rs.pts.royce, overlook: rs.pts.overlook },
    amb: { any: "river:0.5+wind:0.3", early: "river:0.5+birds:0.4", night: "river:0.5+crickets:0.3", late: "river:0.5" },
    npcs: [
      { id: "cc_fisher", x: 10, y: 16, look: "cc_fisher", dir: "down", talk: "cc_fisher_talk", wd: WK, hour: "5-9", weather: "!storm,blizzard", idle: "fish" },
    ],
    events: [
      { x: 2, y: 6, on: "act", script: "cc_res_sign" },
      { x: 2, y: 4, on: "act", script: "cc_res_view" },
    ],
    warps: [
      { x: 0, y: 10, to: "world", at: "cc_reservoir" },
      { x: 33, y: 9, to: "cc_gatehouse", at: "entry" },
      { x: 18, y: 15, to: "cc_gallery", at: "up_in", cond: "cc_gallery_open", locked: "cc_gallery_locked" },
    ],
    props: [{ x: 35, y: 6, t: "flag" }],
    lights: [{ id: "cc_gate", x: 33, y: 10, r: 34, color: "#ffd890" }],
  };

  // --- cc_gatehouse (12 x 7): two shifts, one coffee maker ---
  const gh = build([
    "--WW-WW-WW--",
    "-EEE__j__kk-",
    "-__________-",
    "-__________-",
    "-h_______g_-",
    "-____@_____-",
    "-----D------",
  ], { "@": ["_", "entry"] });
  G.maps.cc_gatehouse = {
    name: "Harlan Dam, Gatehouse", music: "field", tiles: gh.tiles, entry: gh.pts.entry, markers: { entry: gh.pts.entry, hatch_out: [9, 5] },
    amb: "hum60:0.3+river:0.2",
    npcs: [
      { id: "cc_marla", x: 2, y: 2, look: "cc_marla", dir: "up", talk: "cc_marla_talk", hour: "6-18", idle: "work" },
      { id: "cc_curtis", x: 6, y: 2, look: "cc_curtis", dir: "up", talk: "cc_curtis_talk", hour: "18-6", pose: "sit" },
    ],
    events: [
      { x: 1, y: 1, on: "act", script: "cc_gh_panel" }, { x: 3, y: 1, on: "act", script: "cc_gh_panel" },
      { x: 6, y: 1, on: "act", script: "cc_gh_sheet" },
      { x: 9, y: 4, on: "act", script: "cc_gh_hatch" },
    ],
    warps: [{ x: 5, y: 6, to: "cc_reservoir", at: "gate_out" }],
    props: [{ x: 6, y: 1, t: "coffee" }],
  };

  // ===========================================================================
  // MAP: cc_gallery, The Gallery (40 x 20). Six fights on the route, all scripted; no random encounters.
  // Route: stairs (2,1) -> upper gallery east -> east shaft -> middle gallery west -> west shaft -> lower gallery east -> records room.
  // ===========================================================================
  const gl = Grid(40, 20, "-");
  gl.rect(2, 2, 35, 2, "t"); gl.set(2, 1, "X");                 // upper gallery and the stairs up
  gl.rect(8, 4, 4, 3, "t");                                     // adit A: piezometers
  gl.rect(21, 4, 4, 2, "t");                                    // adit B: the crack gauge
  gl.rect(35, 4, 2, 5, "t"); gl.set(35, 6, "X"); gl.set(36, 6, "X"); // east shaft
  gl.rect(4, 9, 33, 2, "t");                                    // middle gallery
  gl.rect(13, 11, 4, 3, "t");                                   // adit C: the seepage weir
  gl.rect(28, 6, 2, 3, "t");                                    // adit D: the handprint
  gl.rect(4, 11, 2, 4, "t"); gl.set(4, 13, "X"); gl.set(5, 13, "X"); // west shaft
  gl.rect(4, 15, 27, 2, "t");                                   // lower gallery
  gl.rect(20, 12, 3, 3, "t");                                   // adit E: the sump
  gl.rect(32, 12, 7, 7, "t"); gl.set(31, 15, "t"); gl.set(31, 16, "t"); // the records room
  for (let x = 32; x <= 38; x++) gl.set(x, 12, "k");
  for (let y = 13; y <= 16; y++) gl.set(38, y, "k");
  gl.set(34, 15, "j"); gl.set(35, 15, "j"); gl.set(38, 18, "X");
  for (const [x, y] of [[6, 3], [14, 3], [19, 3], [27, 3], [33, 3], [8, 10], [18, 10], [31, 10], [9, 16], [24, 16], [13, 12], [14, 12]]) gl.set(x, y, "/");
  for (const [x, y] of [[8, 6], [11, 6], [14, 13], [16, 13], [21, 12], [20, 12], [32, 18]]) gl.set(x, y, "E");
  G.maps.cc_gallery = {
    name: "Harlan Dam, Inspection Gallery", music: "dungeon", dark: true, tiles: gl.rows(), entry: [3, 2],
    markers: { up_in: [3, 2], ladder_in: [37, 18], records: [35, 16] },
    amb: "river:0.35+hum60:0.25",
    npcs: [],
    events: [
      { x: 3, y: 2, on: "step", script: "cc_g_enter", cond: "!cc_g_entered" },
      { x: 11, y: 6, on: "act", script: "cc_g_piezo" },
      { x: 23, y: 6, on: "act", script: "cc_g_crack" },
      { x: 28, y: 5, on: "act", script: "cc_g_hand" }, { x: 29, y: 5, on: "act", script: "cc_g_hand" },
      { x: 14, y: 13, on: "act", script: "cc_g_weir" },
      { x: 21, y: 12, on: "act", script: "cc_g_sump" },
      { x: 34, y: 15, on: "act", script: "cc_g_ledger" }, { x: 35, y: 15, on: "act", script: "cc_g_ledger" },
      Object.assign({ x: 8, y: 6 }, chest("cc_c_g1", "A coffee can full of pencils, and a first-aid kit stamped CORPS OF ENGINEERS, 1988.", [["first_aid", 2]])),
      Object.assign({ x: 16, y: 13 }, chest("cc_c_g2", "A cooler marked NIGHT SHIFT. Two energy drinks, still cold, like everything else down here.", [["energy_drink", 2]])),
      Object.assign({ x: 20, y: 12 }, chest("cc_c_g3", "A toolbox with a note taped to the lid: IT'S COLD AT THE BOTTOM. TAKE THESE. -W.D.", [["hand_warmer", 1], ["coffee", 2]])),
      Object.assign({ x: 32, y: 18 }, chest("cc_c_g4", "A strongbox under the shelves, and in it a jar of change labeled COFFEE FUND, 1962-.", [["smelling_salts", 1]], 140)),
      // the route's five fights: both lanes of the gallery
      ...[[12, 1], [30, 2], [26, 3], [9, 4], [17, 5]].flatMap(([x, n]) => {
        const y0 = n <= 2 ? 2 : n <= 4 ? 9 : 15;
        return [{ x, y: y0, on: "step", script: "cc_g_f" + n, cond: "!cc_g_f" + n }, { x, y: y0 + 1, on: "step", script: "cc_g_f" + n, cond: "!cc_g_f" + n }];
      }),
    ],
    warps: [
      { x: 2, y: 1, to: "cc_reservoir", at: "gallery_out" },
      { x: 38, y: 18, to: "cc_gatehouse", at: "hatch_out", cond: "cc_hot_done", locked: "cc_g_ladder_locked" },
    ],
    props: [{ x: 3, y: 3, t: "lantern" }, { x: 36, y: 9, t: "lantern" }, { x: 5, y: 16, t: "lantern" }, { x: 33, y: 13, t: "lantern" }],
  };
  for (let n = 1; n <= 5; n++) G.scripts["cc_g_f" + n] = [IF("act>=5", [["battle", "cc_t5_" + n, { noRun: true }]], [["battle", "cc_t_" + n, { noRun: true }]]), set("cc_g_f" + n)];

  // ===========================================================================
  // MAP: cc_tanner, Tanner Creek (34 x 22) and cc_tanner_stop
  // ===========================================================================
  const tn = build([
    "TTTTTTTTTT~~TTTTTTTTTTTTTTTTTTTTTT",
    "T.RRRRR...~~..RRRRR..RRRRR..RRRRRT",
    "T.RRRRR...~~..RRRRR..RRRRR..RRRRRT",
    "T.#W#W#...~~..#W#W#..#W#W#..#W#W#T",
    "T.##D##...~~..##D##.y##D##..##D##T",
    "T.f.:.f...~~..f.:.f..f.:.f..f.:.fT",
    "T...:.....~~....:......:......:..T",
    "T\"\"\"\"\"\"\"\"\"__\"\"\"\"\"\"\"\"\"\"\"h\"\"\"\"\"\"\"\"\"T",
    "T=========b_=====================T",
    "T..T......~~.....T.....w....T..==T",
    "@" + "=".repeat(9) + "__" + "=".repeat(22),            // the highway's plank bridge over the creek, like Creek Street's
    "==========__=====================&",
    "T\"\"\"\"\"\"\"\"\"__\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"\"T",
    "T.z.......~~\"\"RRRRRRRRRRRR\"\"\"\"\"\"\"T",
    "T.........~~\"\"RRRRRRRRRRRR\"E\"\"E\"\"T",
    "T.........~~\"\"#W#W#W#W#W#W\"\"\"\"\"\"\"T",
    "T..T......~~\"\"#W#WDD#W#W##\"\"E\"\"E\"T",
    "T.........~~" + "\"".repeat(6) + "d" + "\"".repeat(14) + "T",
    "T....w....~~\"CC\"\"CC\"\"CC" + "\"".repeat(10) + "T",
    "T.........~~\"CC\"\"CC\"\"CC" + "\"".repeat(10) + "T",
    "TT..T..T..~~..T..T..T..T..T..T..TT",
    "TTTTTTTTTT~~TTTTTTTTTTTTTTTTTTTTTT",
  ], { "@": ["=", "entry_w"], "&": ["=", "entry_e"], y: [".", "lh_yard"], h: ["\"", "lh_house"], b: ["_", "lh_bridge"], d: ["\"", "stop_door"] });
  G.maps.cc_tanner = {
    name: "Tanner Creek", music: "town", tiles: tn.tiles, entry: [1, 10],
    markers: { entry_w: [1, 10], entry_e: [32, 11], lh_car: [25, 8], lh_house: tn.pts.lh_house, lh_yard: tn.pts.lh_yard, lh_bridge: [10, 8], lh_payphone: [26, 16], stop_door: [18, 17] },
    amb: { any: "traffic:0.3+river:0.3", night: "gas:0.4+crickets:0.3", late: "gas:0.4" },
    npcs: [],
    events: [
      { x: 2, y: 13, on: "act", script: "cc_t_sign" },
      { x: 10, y: 7, on: "act", script: "cc_t_bridge" }, { x: 11, y: 7, on: "act", script: "cc_t_bridge" },
      { x: 25, y: 16, on: "act", script: "cc_t_phone" },
      { x: 13, y: 18, on: "act", script: "cc_t_rig" },
    ],
    warps: [
      { x: 0, y: 10, to: "world", at: "cc_tanner" }, { x: 0, y: 11, to: "world", at: "cc_tanner" },
      { x: 33, y: 10, to: "world", at: "cc_tanner" }, { x: 33, y: 11, to: "world", at: "cc_tanner" },
      { x: 18, y: 16, to: "cc_tanner_stop", at: "entry" }, { x: 19, y: 16, to: "cc_tanner_stop", at: "entry" },
    ],
    props: [{ x: 25, y: 16, t: "phone" }, { x: 14, y: 17, t: "smoke", cond: "night" }],
  };
  const ts = build([
    "-------WWWWWWWWWWWW-",
    "-kkk_kk-%j%_%j%_%j%-",
    "-______-___________-",
    "-_kk_kk-___________-",
    "-______-_KKKKKKKK__-",
    "-_______&&&&_&&&&__-",
    "-__________________-",
    "-!_______@______p_$-",
    "---------DD---------",
  ], { "@": ["_", "entry"] });
  G.maps.cc_tanner_stop = {
    name: "Tanner Stop", music: "town", tiles: ts.tiles, entry: ts.pts.entry,
    markers: { entry: ts.pts.entry, lh_booth: [8, 2], lh_booth_b: [10, 2], counter: [12, 5] },
    amb: "diner:0.5+hum60:0.3",
    npcs: [
      { id: "cc_rhonda", x: 12, y: 3, look: "cc_rhonda", dir: "down", talk: "cc_rhonda_talk", hour: "6-18", idle: "work" },
      { id: "cc_faye", x: 12, y: 3, look: "cc_faye", dir: "down", talk: "cc_faye_talk", hour: "18-6", idle: "work" },
      { id: "cc_trucker2", x: 16, y: 2, look: "cc_trucker2", dir: "up", talk: "cc_trucker_talk", pose: "sit", nudge: [0, -8], hour: "22-5" },
    ],
    events: [
      { x: 12, y: 1, on: "act", script: "cc_ts_booth" }, { x: 13, y: 1, on: "act", script: "cc_ts_booth" },
      { x: 2, y: 1, on: "act", script: "cc_ts_shelf" },
      { x: 18, y: 7, on: "act", script: "cc_ts_jukebox" },
    ],
    warps: [{ x: 9, y: 8, to: "cc_tanner", at: "stop_door" }, { x: 10, y: 8, to: "cc_tanner", at: "stop_door" }],
    props: [{ x: 10, y: 4, t: "coffee" }],
  };

  // weather and windows (E2): the gatehouse and the truck stop have real windows; the gallery is inside a dam
  Object.assign(G.places, {
    cc_gatehouse: Object.assign({}, G.places.cc_gatehouse, { windows: true }),
    cc_tanner_stop: Object.assign({}, G.places.cc_tanner_stop, { windows: true }),
    cc_gallery: Object.assign({}, G.places.cc_gallery, { out: 0, quiet: true }),
  });

  // ===========================================================================
  // SCRIPTS
  // ===========================================================================
  Object.assign(G.scripts, {
    // --- Booth Four: the spare bench (pushed onto the Lantern at 12,5) ---
    cc_booth: [
      IF("has:cc_drawdown_log&!questdone:qcc_gallery", [call("cc_booth_log")], [
        IF("act==5&!quest:qcc_issue4", [call("cc_booth_vote")], [
          IF("act>=2&act<=5&!quest:qcc_gallery", [call("cc_booth_rumor")], [
            IF("act>=6&questdone:qcc_gallery&!cc_settled&here:gil", [call("cc_booth_settle")], [
              ...N("Booth Four's other bench. Nobody sits on this side. Bev says it's for guests."),
            ]),
          ]),
        ]),
      ]),
    ],
    cc_booth_rumor: [
      IF("here:gil|here:royce|here:bev", [
        ...N("Gil has a napkin with arithmetic on it. He holds it up like evidence."),
        IF("season:autumn,winter",
          [say("Gil", "Reservoir's down eleven feet. I measured it off the boat ramp."), say("Royce", "With what?"), say("Gil", "My feet. Eleven feet. That's the data center.")],
          [say("Gil", "Reservoir was down eleven feet all winter. Now it's back up. Who filled it?"), say("Royce", "Rain, Gil."), say("Gil", "Rain on a schedule. That's the data center.")]),
        say("Royce", "They haven't even voted on the data center."),
        say("Gil", "You don't vote on something you already started."),
        say("Royce", "I fish that lake. It does this every year."),
        say("Gil", "Every year since when?"),
        say("Royce", "...Since I started fishing it."),
        say("Gil", "So you don't know."),
        say("Bev", "Somebody go look at it."),
        ...N("Bev slides the napkin across the table to you."),
      ], [
        ...N("Booth Four is empty. On the table, a napkin with arithmetic on it in two different pens."),
        ...N("RESERVOIR, 11 FT. DATA CENTER. Under that, smaller: IT DOES THIS EVERY YEAR. -R. Under that: SINCE WHEN."),
        ...N("Somebody has drawn a box around SINCE WHEN. Bev draws her boxes square."),
      ]),
      set("cc_rumor"),
      Q("qcc_gallery", "start", "Gil says Harlan Lake is down eleven feet because of the data center. Royce says it does this every year. The lake is south-west of the airport, and the dam has an operator."),
    ],
    cc_booth_vote: [
      IF("here:gil|here:royce|here:bev", [
        say("Gil", "They're counting Issue 4 again. Over in Harlan."),
        say("Royce", "It passed. It'll pass again."),
        say("Gil", "Forty years of our water to a building two counties over, decided by a few dozen people."),
        say("Royce", "Decided by four thousand people, Gil. A few dozen is the difference."),
        say("Bev", "Somebody ought to go watch them count."),
        ...N("All three of them look at you."),
      ], [
        ...N("A napkin on Booth Four's table: RECOUNT, HARLAN. WHO'S GOING. Under it: NOT ME -G. and NOT ME -R."),
        ...N("Under that, in Bev's square capitals: SOMEBODY."),
      ]),
      Q("qcc_issue4", "start", "Issue 4, the county's deal to sell lake water to a data center two counties over, passed by a few dozen votes. The recount is at the courthouse in Harlan, east of the airport."),
    ],
    cc_booth_log: [
      IF("here:gil", [
        ...N("You put the page on the table. Bev turns it around so it faces her."),
        say("Bev", "That's writing."),
        say("Gil", "Eleven feet in 1962. There was no data center in 1962."),
        say("Royce", "No, Gil."),
        say("Gil", "So it's somebody else."),
        say("Orion", "It's the Army Corps. They let it down every October so there's room for the spring rain. It's on the sign at the ramp."),
        say("Gil", "A sign can say anything."),
        say("Orion", "There's a note in the margin from 1966. A boy about ten, on a red bicycle, from Arden. He asked if the Army was hiding something in the lake."),
        W(900),
        say("Gil", "...Schwinn."),
        say("Royce", "You had a red Schwinn."),
        say("Gil", "Everybody had a red Schwinn."),
        say("Bev", "What did they tell you?"),
        say("Gil", "No. They told me no."),
        W(700),
        say("Gil", "I still think it was a fair question."),
        ...N("Bev folds the page twice and tucks it under the sugar."),
        say("Bev", "Sarah. Pie for the engineer. Gil's paying."),
        give("ar_pie", 1),
        Q("qcc_gallery", "done", "Eleven feet, every October, since 1962. Bev filed it under the sugar."),
        IF("act>=6", [W(700), call("cc_booth_settle")]),
      ], [
        IF("here:bev", [say("Bev", "Gil's not here. He's in at seven and again after nine. Bring it then. I want to see his face.")], [
          IF("here:royce", [say("Royce", "Gil's not here. Show him, not me. I already know.")], [
            ...N("Booth Four is empty. Gil comes in at seven in the morning, and again after nine at night."),
          ]),
        ]),
      ]),
    ],
    cc_booth_settle: [
      ...N("The page from the drawdown log is out from under the sugar. Somebody has underlined OCTOBER 1 in every year."),
      IF("cy_martin_died", [
        say("Gil", "Every October. Planned."),
        say("Royce", "By the Army Corps, Gil."),
        W(800),
        say("Gil", "Martin would have liked this page."),
        say("Bev", "He'd have checked your underlining."),
      ], [
        say("Gil", "So it IS planned."),
        say("Royce", "By the Army Corps, Gil."),
        say("Gil", "I'm only saying it's planned."),
        say("Bev", "It's planned. Eat your eggs."),
      ]),
      set("cc_settled"),
    ],

    // --- the dam ---
    cc_marla_talk: [
      IF("!cc_marla_met", [say("Marla", "Marla Gant. I run the dam."), set("cc_marla_met")]),
      IF("has:cc_drawdown_log&!questdone:qcc_gallery", [
        say("Marla", "You found the ledgers."),
        say("Orion", "Eleven feet, every October, since 1962."),
        say("Marla", "Eleven point oh. Thirteen in a drought. Go show whoever sent you."),
      ], [
        IF("quest:qcc_gallery&!cc_gallery_open", [call("cc_open")], [
          IF("act>=2&act<=5&!quest:qcc_gallery", [say("Marla", "If you're here about the eleven feet, you're the fourth this week."), call("cc_open")], [call("cc_marla_idle")]),
        ]),
      ]),
    ],
    cc_open: [
      IF("!quest:qcc_gallery", [Q("qcc_gallery", "start", "Marla Gant runs Harlan Dam. People keep driving out to ask her why the lake is down. She has stopped explaining.")]),
      say("Orion", "I'd like to see the record."),
      say("Marla", "Good. I've stopped explaining it. I explained it to the Lantern, the paper, a man from the data center and my own sister."),
      say("Marla", "Every drawdown since they closed the gates in '62 is in a ledger, at the bottom of the inspection gallery."),
      say("Orion", "Inside the dam."),
      say("Marla", "The gatehouse flooded in '78. Somebody decided the driest place in the county for paper was inside the thing holding the water back. He was right."),
      say("Marla", "Door's on the downstream face, at the bottom. I've unlocked it. Pull hard, it sticks."),
      IF(RAIN, [say("Marla", "It's raining, so the seepage weir will be running high. There's a card down there. Everybody writes on it.")]),
      set("cc_gallery_open"),
      Q("qcc_gallery", "step", "The pool ledgers are at the bottom of the inspection gallery, inside Harlan Dam. The door is on the downstream face."),
    ],
    cc_marla_idle: [
      IF(RAIN, [say("Marla", "Rain on the lake is a good day. The whole valley's putting water in my account.")], [
        IF(ICE, [say("Marla", "Ice on the spillway. The spillway doesn't mind.")], [
          IF("questdone:qcc_gallery", [say("Marla", "Fifth one this week told me it was the data center. I gave him your name.")],
            [say("Marla", "I read the gauges every two hours. In between I make coffee and point people at the sign.")]),
        ]),
      ]),
    ],
    cc_curtis_talk: [
      IF("has:cc_drawdown_log&!questdone:qcc_gallery", [say("Curtis", "You came back up. Good. I logged you out.")], [
        IF("quest:qcc_gallery&!cc_gallery_open", [
          say("Curtis", "Curtis. Night operator. Marla does the talking, usually."),
          say("Orion", "I'm looking for the drawdown ledgers."),
          say("Curtis", "Bottom of the gallery. She says it's the driest place in the county."),
          say("Curtis", "I'll log you in. Make sure you come back up so I can log you out."),
          set("cc_gallery_open"),
          Q("qcc_gallery", "step", "The pool ledgers are at the bottom of the inspection gallery, inside Harlan Dam. The door is on the downstream face."),
        ], [
          IF("act>=2&act<=5&!quest:qcc_gallery", [
            say("Curtis", "Curtis. Night operator. If it's the eleven feet, the answer's in the ledgers at the bottom of the gallery."),
            Q("qcc_gallery", "start", "The night operator at Harlan Dam says the answer to the eleven feet is in the ledgers at the bottom of the inspection gallery."),
            say("Curtis", "I'll log you in. Make sure you come back up so I can log you out."),
            set("cc_gallery_open"),
          ], [say("Curtis", "Nights are quiet. The lake doesn't do anything at night it doesn't do in the day. I check anyway.")]),
        ]),
      ]),
    ],
    cc_gh_panel: [...N("The gate controls. Two big handwheels from 1962, and a computer that does what the handwheels used to. The handwheels are still greased.")],
    cc_gh_sheet: [...N("Today's sheet: pool elevation, inflow, outflow and rain, every two hours, in pencil. The last entry says {time}, give or take.")],
    cc_gh_hatch: [
      IF("cc_hot_done", [...N("The ladder goes straight down the shaft to the records room. You've seen the bottom, so now it's only a ladder."), warp("cc_gallery", "ladder_in")],
        [...N("A hatch, and a ladder shaft under it that goes down out of the light. OPERATORS ONLY. RECORDS ROOM, 141 FT.")]),
    ],
    cc_gallery_locked: [...N("A steel door in the face of the dam: U.S. ARMY CORPS OF ENGINEERS. INSPECTION GALLERY. It's locked. The gatehouse is up at the east end of the dam.")],
    cc_res_sign: [
      ...N("HARLAN LAKE. U.S. ARMY CORPS OF ENGINEERS. THE LAKE IS LOWERED EACH AUTUMN TO HOLD SPRING FLOODWATER. RAMP CLOSED AT WINTER POOL."),
      IF("season:autumn,winter", [...N("The ramp runs down past the end of the water and keeps going, into mud.")],
        [...N("The ramp goes into the water where it should. Eleven feet down the slope, the concrete is still stained from last winter.")]),
      IF(RAIN, [...N("Rain drums on the sign.")]),
    ],
    cc_res_view: [
      IF("weather:fog,mist", [...N("Fog on the lake. A jet goes over on the approach, low enough that you feel it in your chest, and you never see it.")], [
        IF("night", [...N("A jet comes up the valley with its landing lights on and crosses the dam low, gear down. For a second the lake has the lights in it.")], [
          IF(RAIN, [...N("Rain on the lake. Somewhere above the cloud a jet is lining up for the airport. You hear it go over, and then you hear the rain again.")],
            [...N("A regional jet comes up the valley on the approach, low over the water, and crosses the dam on a line you could draw with a ruler. The next one will come in on the same line, in forty minutes or so.")]),
        ]),
      ]),
      IF("quest:qco_dale", [...N("Dale calls it the grid. The airport calls it the approach.")]),
      IF("season:autumn,winter&" + ICE, [...N("Ice has made a white rim along the mud, eleven feet below where the grass stops. Inside it the water is black and still.")]),
    ],
    cc_fisher_talk: [say("Fisherman", "They open the gates a little at seven. The fish come up to see what happened.")],
    cc_royce_res: [
      IF("questdone:qcc_gallery", [say("Royce", "Every October since 1962. I told him."), say("Royce", "I didn't know about 1962. He doesn't need that part.")],
        [say("Royce", "Different water. Chester's never heard of this place, and I'd like to keep it that way.")]),
    ],

    // --- The Gallery ---
    cc_g_enter: [
      ...N("Cold concrete, and somewhere ahead, water you can't see. Stenciled on the wall at the foot of the stairs: 1962 POUR. EL. 951."),
      IF("party:cal", [say("Cal", "I've always wanted to go inside a dam. I want that on the record.")]),
      set("cc_g_entered"),
    ],
    cc_g_piezo: [...N("A board of gauges, each one a pipe down into the rock under the dam. The clipboard says P-7 has been read every week since 1971, in nine different hands. The readings agree to a tenth of a foot.")],
    cc_g_crack: [...N("A crack runs across the wall, and a brass gauge is screwed over it, dated 1979. It's been read every month since. 0.0, 0.1, 0.1, and on up to 0.4 millimeters this year. Beside every reading, in pencil: GOOD.")],
    cc_g_hand: [...N("Pressed into the concrete while it was wet: R.T. 6-11-61, and beside it a child's handprint. Somebody brought a kid to work.")],
    cc_g_weir: [
      IF(RAIN, [...N("A V-notch weir in the gutter. The notch reads 4.1 gallons a minute. The card on the wall says normal is two, and that it doubles after rain. It's raining.")], [
        IF(ICE, [...N("A V-notch weir in the gutter. 1.7 gallons a minute, a little under the card's normal. The lake is low and cold.")],
          [...N("A V-notch weir in the gutter. 2.0 gallons a minute. The card on the wall says normal is two.")]),
      ]),
      IF("!cc_weir", [...N("Under the last reading there's a pencil on a string. You write yours down, with the date."), give("field_notes", 1), set("cc_weir")]),
    ],
    cc_g_sump: [...N("The sump pump kicks on while you stand there, runs forty seconds and stops. A sign over it says IF THIS STOPS, CALL MARLA. Under it, older and painted over: IF THIS STOPS, CALL WES.")],
    cc_g_ladder_locked: [...N("A ladder straight up into the dark, toward the gatehouse. You came down here for the ledgers.")],
    cc_g_ledger: [
      IF("cc_hot_done", [...N("The ledgers are back on the shelf in order, 1962 to now.")], [
        ...N("Steel shelves of canvas-bound ledgers stamped HARLAN LAKE, POOL, in order from 1962. The newest is printouts from the computer upstairs, three-hole-punched and filed here anyway."),
        ...N("1962. October 1: BEGIN DRAWDOWN TO WINTER POOL. A column of daily elevations, falling a few inches a day. November 14: WINTER POOL, EL. 1071.0. Eleven feet down."),
        ...N("March 15: BEGIN FILL. October 1: BEGIN DRAWDOWN. You pull 1975, 1988, 2004 and 2019. The same two lines every year. 1988 was a drought and went to thirteen feet. The rest are eleven."),
        ...N("In the margins, the operators wrote down who came to ask."),
        ...N("1966, in pencil: Boy about ten, red bicycle, from Arden. Asked was the Army hiding something in the lake. Told him no. He said that's what I would say. -W.D."),
        ...N("1979: Man at the ramp says the plant is selling our water. -W.D. 1994: Two ladies from church, the new interstate. -W.D. 2011: The gas wells up the valley. Gave her the brochure. -M.G."),
        ...N("This year, in Marla's hand: Data center. Four this week."),
        IF("party:cal", [say("Cal", "I had a whole wall on the data center. Yarn."), W(600), say("Cal", "I'll take the yarn down.")], [
          IF("party:nadia", [say("Nadia", "Five operators in sixty-four years, and not one of them rounded a number to keep the peace. Copy the 1966 note exactly. Spelling too.")], [
            IF("party:elise", [say("Elise", "Sixty-five autumns. Two feet of scatter, and only in a drought. Clean data.")]),
          ]),
        ]),
        ...N("You start copying the October lines onto a page of your notebook."),
        W(600),
        ...N("The room gets warm. Every margin note at once, and every version nobody bothered to write down, pulling itself together into something that has already decided what the eleven feet means."),
        IF("act>=5", [["battle", "cc_t5_boss", { boss: true, noRun: true }]], [["battle", "cc_t_boss", { boss: true, noRun: true }]]),
        ...N("It cools, and then there's only the sump pump down the hall."),
        ...N("You finish the page. Sixty-five Octobers, one under the other."),
        give("cc_drawdown_log", 1),
        set("cc_hot_done"),
        Q("qcc_gallery", "step", "Drawdown begins October 1, every year since 1962. Eleven feet. Take it to Booth Four."),
        ...N("A ladder in the corner goes straight up to the gatehouse."),
      ]),
    ],

    // --- the courthouse and the recount ---
    cc_ch_knock: [
      IF("act==5&!questdone:qcc_issue4&hour>=7&hour<23", [
        ...N("A deputy opens the side door before you're done knocking."),
        say("Deputy Haskins", "Recount? Hearing room, on your right."),
        warp("cc_courthouse", "entry"),
      ], [...N("Nobody comes. A paper sign on the glass: OFFICES OPEN 8 TO 5, MONDAY THROUGH FRIDAY.")]),
    ],
    cc_deputy_talk: [
      IF("act==5&!cc_count_done", [say("Deputy Haskins", "Recount's in the hearing room. Observers sit. Everybody else stands at the back and doesn't help.")],
        [say("Deputy Haskins", "Recorder's on the left, hearing room's on the right. The elevator's been out since the Bicentennial.")]),
    ],
    cc_vuk_talk: [
      IF("questdone:qco_fence_line&!cc_plat", [call("cc_plat")], [
        say("Mrs. Vukovich", "Recorder's office. Deeds, plats and liens. If it's dirt, it's in here somewhere."),
      ]),
    ],
    cc_plat: [
      say("Orion", "The Szabo lots in Arden, by the green."),
      ...N("She has the book open before you finish. Lot 14, Szabo, Ferenc, 1951. One lot. In 1974 it was split into 14-A and 14-B."),
      ...N("At the bottom of the 1974 plat, in the surveyor's hand: LINE MONUMENTED AT CORNERS ONLY. FENCE TO BE SET BY OWNERS."),
      ...N("Under that, two signatures on one line. Laszlo's leans left. Andy's leans right."),
      say("Orion", "They put the fence up themselves. Together."),
      say("Mrs. Vukovich", "Most people do. Then they spend fifty years blaming the other fella."),
      set("cc_plat"),
    ],
    cc_ch_plats: [...N("Plat books from 1819 on. Every lot line in the county, drawn by somebody who walked it.")],
    cc_ch_bench: [...N("A bench outside the hearing room, worn pale. A tally is scratched into the arm, the way you'd count days. Thirty-three marks.")],
    cc_ch_stairs: [...N("The stairs go up to Courtroom A. A sign on the landing: IN SESSION. QUIET. It has said that for a long time.")],
    cc_ch_vending: [...N("A vending machine with one row of peanut-butter crackers and five rows of nothing.")],
    cc_observers: [
      say("Carla", "Forty jobs. Maybe sixty. That's money for the Tanner school."),
      say("Bud", "Forty years of our lake for forty jobs. I can do that math."),
    ],
    cc_count: [
      IF("!quest:qcc_issue4", [Q("qcc_issue4", "start", "The Issue 4 recount is going on in the courthouse hearing room in Harlan.")]),
      ...N("Two folding tables, a stack of tally tapes in rubber bands, four board members and a director who hasn't sat down since the polls closed."),
      ...N("The woman with the YES ON 4 button has objected to the man with the NO ON 4 button reading the tapes aloud. He has objected right back."),
      say("Dettmer", "You. You're not wearing a button."),
      say("Orion", "I'm from Arden."),
      say("Dettmer", "So's half this room. Can you read numbers out loud without adding anything to them?"),
      say("Orion", "That's most of my job."),
      say("Dettmer", "Precinct by precinct. YES, then NO. Slow."),
      ...N("You read. Harlan One, Harlan Two, Arden North, Arden South, Tanner Township, and on down the stack. One board member writes every number down, and another writes it down again."),
      ...N("Precinct fourteen has a coffee ring across the NO column. It's a 2 or a 7."),
      CH(null, [
        ["Read it as a 2", [...N("Both observers stand up."), say("Dettmer", "Can you read it or not?"), say("Orion", "...No.")]],
        ["Read it as a 7", [...N("Both observers stand up."), say("Dettmer", "Can you read it or not?"), say("Orion", "...No.")]],
        ["Say you can't read it", [say("Orion", "I can't read fourteen. There's coffee on it."), say("Dettmer", "Thank you.")]],
      ]),
      say("Dettmer", "Pull fourteen."),
      ...N("A clerk brings a sealed box. Two board members count the ballots by hand in piles of ten while the room watches their hands. It takes twenty minutes."),
      say("Dettmer", "Fourteen. NO, one hundred and twelve. Same as the machine."),
      ...N("Nobody is surprised. Everybody looks relieved anyway."),
      IF("party:nadia", [say("Nadia", "Coffee ring, sealed box, hand count. Twenty-two minutes. I'm writing down the twenty-two.")]),
      ...N("You read the rest. Dettmer adds them on a calculator, then again on paper."),
      say("Dettmer", "Issue 4. YES, two thousand one hundred and eighteen. NO, two thousand and eighty-seven. The result stands."),
      ...N("Thirty-one votes. Carla shakes Bud's hand like it hurts them both."),
      set("cc_count_done"),
      give("field_notes", 1),
      Q("qcc_issue4", "done", "Issue 4 passed by thirty-one votes. Precinct fourteen had a coffee ring on it, and the hand count matched the machine."),
    ],
    cc_szabo_count: [
      IF("cc_count_done", [
        say("Laszlo", "Well?"),
        say("Orion", "It passed. Thirty-one votes."),
        say("Laszlo", "I voted yes."),
        say("Andy", "I voted no."),
        say("Laszlo", "We drove over together."),
        say("Andy", "His car. I bought the gas."),
        IF("cc_plat", [say("Orion", "I saw the 1974 plat. You put that fence up together."), W(700), say("Andy", "He held the string."), say("Laszlo", "He drove the posts.")]),
        W(700),
        say("Laszlo", "We cancel out."),
        say("Andy", "Since 1974."),
        ...N("They stand up at the same time. Laszlo has the keys. Andy has the parking stub."),
        set("cc_szabo_out"),
      ], [say("Laszlo", "We're waiting on the count."), say("Andy", "He's waiting on the count. I already know how I voted.")]),
    ],

    // --- Harlan ---
    cc_h_clock: [...N("The courthouse clock says {time}. Somebody in Harlan still winds it, and they're good at it.")],
    cc_h_hardware: [
      ...N("HARLAN HARDWARE. In the window, under a fan of paint chips, a hand-lettered card: HARLAN GRAY. OUR OWN MIX."),
      IF("quest:qar_cloud_gray&!questdone:qar_cloud_gray", [...N("The Mart clerk said you don't want their gray. You hold the chip up to the light. It's a little green.")]),
    ],
    cc_h_bonds: [...N("HARLAN BAIL BONDS. 24 HOURS. The lights are on and the chair inside is empty, because Dewey is out front.")],
    cc_dewey_talk: [
      say("Dewey", "Dewey. Bail bonds, twenty-four hours. You don't need me. People who need me don't stop to chat."),
      IF("act==5", [say("Dewey", "Saw you on my phone. You still don't need me. That's a compliment.")]),
    ],
    cc_dewey_zzz: [...N("Dewey is asleep in a lawn chair under a sign that says 24 HOURS.")],
    cc_lantz_talk: [say("Mrs. Lantz", "Staymans and Romes, the last of them. Romes for baking. Staymans if you've got opinions.")],
    cc_signs_talk: [
      say("Ronnie", "Yes on 4! The water goes over the dam anyway. Might as well go somewhere."),
      say("Mae", "No on 4. Forty years is a long contract. Page nine."),
    ],
    cc_teens_talk: [say("Tyson", "We're not doing anything."), say("Ava", "We're doing less than that.")],
    cc_h_fuel: [
      IF("hour>=22|hour<6", [...N("The night window. A slot in thick glass, and a teenager behind it doing homework."), say("Kenzie", "Point at what you want. I'll find it.")],
        [...N("HARLAN FUEL. The kiosk window is open."), say("Wade", "Come to the window. The door sticks. It's been stuck since I started.")]),
      ["shop", "cc_fuel"],
    ],
    cc_h_phone: [...N("A payphone on the corner of the square. It still takes quarters."), ["save"]],
    cc_h_sign_yes: [
      IF("act<=5", [...N("A yard sign: YES ON 4. JOBS FOR ARDEN COUNTY.")], [...N("The yard sign's gone. Two little holes in the lawn where its wire legs were.")]),
    ],
    cc_h_sign_no: [
      IF("act<=5", [...N("A yard sign: NO ON 4. OUR LAKE. A smaller one stuck under it: READ PAGE 9.")], [...N("The NO ON 4 sign is still up, faded. Under it, the smaller one: READ PAGE 9.")]),
    ],
    cc_h_fair: [
      IF("season:summer", [...N("ARDEN COUNTY FAIR. FAIR WEEK, THE WEEK AFTER LABOR DAY. The gate is chained. Somebody is mowing the infield.")],
        [...N("ARDEN COUNTY FAIR. SEE YOU IN SEPTEMBER. The gate is chained. There's a gap in the fence farther along that the gate has never heard about.")]),
    ],
    cc_h_stand: [
      ...N("The grandstand faces the ridge."),
      IF("cy_neva_log", [...N("The fire tower is up there somewhere. On September 9, 1989, Neva Stroud watched fireworks over this field and wrote them down.")]),
    ],

    // --- the library ---
    cc_ebert_talk: [
      IF("!cc_ebert_met", [
        say("Mrs. Ebert", "Local history. If it happened in this county and somebody wrote it down, it's in a box in this room."),
        say("Mrs. Ebert", "If nobody wrote it down, I can't help you, and I'll be sorry about it all afternoon."),
        set("cc_ebert_met"),
      ], [
        IF("quest:qcc_gallery&!questdone:qcc_gallery", [say("Mrs. Ebert", "The dam? The Corps keeps its own books. I have the 1962 dedication program and a photograph of nine men in hats.")],
          [say("Mrs. Ebert", "Gloves for the photographs, pencil for the notes. I don't make the rules. I did make that one.")]),
      ]),
    ],
    cc_pike_talk: [say("Mrs. Pike", "I'm on my great-grandfather. He was in Harlan in 1880, and in 1890 he wasn't, and nobody wrote down why."), say("Mrs. Pike", "Twenty-six years I've been looking. I'm not in a hurry. Neither is he.")],
    cc_lib_fair: [
      ...N("A drawer labeled FAIR. In the folder for 1989, a program: SATURDAY. DEMOLITION DERBY 7 P.M. FIREWORKS 9:30, WEATHER PERMITTING."),
      ...N("Someone has written over the time in pen: RAIN DELAY. 10:15."),
      IF("cy_neva_log", [...N("Neva's log says 22:15. She had it to the minute.")]),
    ],
    cc_lib_film: [...N("A microfilm reader, and the Harlan Herald from 1951 to 2009, when it stopped. The reader works if you're patient with the crank.")],
    cc_lib_desk: [...N("The circulation desk. A sign: LOCAL HISTORY ROOM, THROUGH THE BACK. ASK MRS. EBERT. A smaller sign under it: MRS. EBERT KNOWS.")],

    // --- the Spoke ---
    cc_duane_talk: [
      IF("hour>=21|hour<2", [say("Duane", "Last call's at one-thirty. I say it at one. People in Harlan need the warning.")],
        [say("Duane", "Duane. Lunch till three, then it's a bar. The courthouse comes in at five.")]),
      IF("act==5&!cc_count_done", [say("Duane", "Recount's got both sides in here every night. They argue all evening and split the check.")]),
    ],
    cc_abernathy_talk: [
      say("Abernathy", "Forty years in that courthouse. Now I sit across the street from it and watch who goes in."),
      IF("act==5", [say("Abernathy", "They'll count it twice and get the same number twice. It's still my favorite part.")]),
    ],
    cc_roadcrew_talk: [
      IF(ICE, [say("Road crew", "Out since three. Route 9's clear. You're welcome.")],
        [say("Road crew", "County roads. There's a pothole on Route 9 by the creek that's older than me. We fill it every spring. It comes back every spring.")]),
    ],
    cc_sp_darts: [...N("A dartboard with a county commissioner's photo taped over the bullseye. It's a very old photo. Nobody remembers which commissioner.")],
    cc_sp_jukebox: [...N("The jukebox's newest record is from 1991. Duane says nobody's asked for a newer one twice.")],

    // --- Tanner Creek ---
    cc_t_sign: [...N("TANNER CREEK. UNINCORPORATED. Under it, an arrow for the truck stop: EAT. DIESEL.")],
    cc_t_bridge: [
      IF("tn_dana_gary", [...N("The little bridge on Creek Street. It's the one in the photo on Dana's dresser. Same rail, same bend in the creek. Nobody's fishing today.")],
        [...N("A little bridge over Tanner Creek. The rail has been painted so many times it's soft.")]),
    ],
    cc_t_phone: [...N("A payphone on the wall of the truck stop. You pick it up. Dial tone."), ...N("The phone company took the book away years ago and left the phone.")],
    cc_t_rig: [
      IF("night", [...N("A rig idling with its marker lights on. Somebody's asleep in the cab with the heater going.")],
        [...N("A rig parked across three spaces. The driver is inside, eating.")]),
    ],
    cc_rhonda_talk: [say("Rhonda", "Rhonda. Coffee's on. Eggs any way you like, as long as you like them scrambled."), ["shop", "cc_tanner_shop"]],
    cc_faye_talk: [say("Faye", "Faye. I do nights. It's truckers after two and deputies before."), ["shop", "cc_tanner_shop"]],
    cc_trucker_talk: [say("Trucker", "Columbus to Charlotte and back, twice a week. I stop here because nothing in it has changed since I started.")],
    cc_ts_booth: [...N("A booth by the window. The vinyl's been patched with tape the same red, which somebody went to the trouble of finding.")],
    cc_ts_shelf: [...N("Road atlases, phone chargers, beef jerky in eleven flavors and a single dusty CB radio with a price tag from another decade.")],
    cc_ts_jukebox: [...N("The jukebox takes dollar bills. A sign says it's broken. Under the sign, in another hand: KICK IT.")],
  });

  // ===========================================================================
  // Barks and talks
  // ===========================================================================
  Object.assign(G.barks, {
    cc_marla: { who: "cc_marla", map: "cc_gatehouse", lines: ["Elevation's on the hour.", "Weir's up after rain."] },
    cc_curtis: { who: "cc_curtis", map: "cc_gatehouse", lines: ["Lake's asleep. I'm not."] },
    cc_dewey: { who: "cc_dewey", map: "cc_harlan", lines: ["Twenty-four hours. Mostly.", "Courthouse lets out at five."] },
    cc_duane: { who: "cc_duane", map: "cc_spoke", lines: ["Kitchen's lunch only.", "Tab or cash?"] },
    cc_abernathy: { who: "cc_abernathy", map: "cc_spoke", lines: ["Sustained.", "Overruled. Another one."] },
    cc_rhonda: { who: "cc_rhonda", map: "cc_tanner_stop", lines: ["Coffee's fresh. Ish.", "Booth or counter, hon?"] },
    cc_faye: { who: "cc_faye", map: "cc_tanner_stop", lines: ["Two a.m.'s the busy hour."] },
    cc_ebert: { who: "cc_ebert", map: "cc_harlan_library", lines: ["Pencil only, please."] },
    cc_vuk: { who: "cc_vuk", map: "cc_courthouse", lines: ["Book and page?"] },
    cc_ronnie: { who: "cc_ronnie", map: "cc_harlan", lines: ["Yes on 4!"] },
    cc_mae: { who: "cc_mae", map: "cc_harlan", lines: ["Read page nine."] },
    cc_teen: { who: "cc_teen", map: "cc_harlan", lines: ["We're not doing anything."] },
    cc_fisher: { who: "cc_fisher", map: "cc_reservoir", lines: ["Gates open at seven."] },
    cc_royce_res: { who: "royce", map: "cc_reservoir", lines: ["Chester doesn't know this place."] },
    cc_gil_oct: { who: "gil", map: "lantern", act: "6-", cond: "cc_settled&!cy_martin_died", lines: ["October first. Every year."] },
  });
  Object.assign(G.talks, {
    cc_tk_gallery: { who: ["cal", "nadia"], map: "cc_gallery", prio: 1, lines: [["Cal", "You know what's inside a dam?"], ["Nadia", "Is this a theory?"], ["Cal", "Concrete. That's the fact. The theory's coming."]] },
    cc_tk_harlan: { who: ["nadia", "elise"], map: "cc_harlan", prio: 1, lines: [["Nadia", "The Harlan Herald folded in 2009. Now the county finds out what it did from a Facebook group."], ["Elise", "Which group?"], ["Nadia", "There are four. They disagree."]] },
  });

  // ===========================================================================
  // PUSHES ONTO EXISTING MAPS
  // ===========================================================================
  // --- the overworld: three icons, markers and warps (Harlan south-east of Arden, the lake by the airport, Tanner Creek west) ---
  const WM = G.maps.world;
  if (WM) {
    const MK = { cc_harlan: [42, 30, "O"], cc_reservoir: [26, 31, "G"], cc_tanner: [22, 21, "O"] };
    const rows = WM.tiles.map((r) => r.split(""));
    for (const [k, [x, y, ic]] of Object.entries(MK)) { rows[y][x] = ic; WM.markers[k] = [x, y]; }
    WM.tiles = rows.map((r) => r.join(""));
    addWarp("world", { x: 42, y: 30, to: "cc_harlan", at: "entry_w" });
    addWarp("world", { x: 26, y: 31, to: "cc_reservoir", at: "entry" });
    addWarp("world", { x: 22, y: 21, to: "cc_tanner", at: "entry_w" });
  }
  // --- the Lantern: Booth Four's spare bench, and the page under the sugar ---
  addEvent("lantern", { x: 12, y: 5, on: "act", script: "cc_booth" });
  // overheard: walking up to Booth Four while Gil is in, the argument starts without being asked (once per hook)
  for (const x of [12, 13]) {
    addEventAt("lantern", { x, y: 6, on: "step", script: "cc_booth_rumor", cond: "act>=2&act<=4&here:gil&!quest:qcc_gallery" });
    addEventAt("lantern", { x, y: 6, on: "step", script: "cc_booth_vote", cond: "act==5&here:gil&!quest:qcc_issue4" }); // acts never overlap, so one tile serves both
  }
  if (G.maps.lantern) (G.maps.lantern.props = G.maps.lantern.props || []).push({ x: 13, y: 5, t: "newspaper", cond: "questdone:qcc_gallery" });
  // --- Royce: Saturday afternoons at the lake (his river mornings and the Lantern stay as D2 has them) ---
  if (G.people && G.people.royce && G.people.royce.sched)
    G.people.royce.sched.push({ wd: "sat", hour: "13-17", weather: DRY, map: "cc_reservoir", at: "royce", idle: "fish", face: "up", talk: "cc_royce_res" });
})(window.GAME);

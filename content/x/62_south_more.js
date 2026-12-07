// ORION Retro expansion, R5: the South and the Crossing (content/x/62_south_more.js). Prefix ss_ (maps, scripts, flags,
// items, looks, people, barks); quests qss_. Design: Design/EXPANSION.md §3.5, §4.1 (Cal ch. 3 hooks only), §4.4 L21,
// §4.5 (the radio check watched twice pays off C11), §5, §6 row R5, §8. Real clock, real sun, real season, real weather.
//
// MAPS
//   ss_town           the port town above the quay (Punta Arenas analogue, port time and weather). From south_port's
//                     road, east end (28,6). Doors: ss_bar (17:00-03:00), ss_chapel (07:00-21:00), ss_chandler_shop
//                     (09:00-20:00).
//   ss_bar            the sailors' bar. Ximena; Barrientos and Aurelio in the evening; two of the ship's crew at night.
//   ss_chapel         the seamen's chapel. Teo and the book of ships.
//   ss_chandler_shop  Barrientos and Sons, ship chandlers (shop ss_chandler).
//   ss_ship           the ship at sea in the Drake Passage: deck, A-frame, bridge. Region ss_drake (-58.5, -64.5,
//                     America/Punta_Arenas), so the sun and weather are the Drake's own. Under cloud at night.
//   ss_ship_below     the mess and the bunks. The L21 tableau. Your bunk ends the evening and plays the canon card.
//   ss_galley         the station mess hall, real McMurdo meal hours (0530 / 1100 / 1700 / 2330). From south_station's
//                     snow gap, side door at 11,3.
//   ss_lab            the ice-core lab. From south_station's east edge (29,2).
//
// THE CROSSING (required route, no trigger or key line changed). south_halvorsen_port's "Board the ship" still runs
// ["card", <the Drake card>] then ["warp", "south_station"]. Two narrow command wrappers below (G.cmd.card, G.cmd.warp,
// installed only while south_port is loaded, and G.cmdSim.warp for the tools) hold that exact card back and send that exact warp to ss_ship the first time, on
// south_port only, before the station has been reached. Every other card and warp falls through to whatever handled it
// before this file (chained, so another package's wrapper still runs). The evening ends at your bunk, which plays the
// canon card word for word and makes the canon warp. Old saves that already reached the station skip the ship.
//
// THE STATION'S DAY. The 19:00 evening sked in Halvorsen's radio room (south_station, step tiles 3,2 4,3 5,2 5,3 at the
// station's real 19:00, once per real evening). The first two evenings play in full and count ss_rc. With ss_rc>=2,
// C11 on the traverse gets one line after it (an event put FIRST on sx_c11's own tiles that calls sx_c11 unchanged).
// Meals by the real clock in ss_galley; Femi takes Halvorsen's tray to the radio room; the crew walk to the 20:00 movie
// (people schedules put Femi in sx_rec_room 20-22). The radio log on its nail (3,1) reads the day so far.
// Everything reads right in polar night (season:winter + sun:night) and in the midnight sun (season:summer + sun:day).
//
// QUESTS  qss_reckoning "Set and Drift" (the ship's second mate), qss_cores "Section Fourteen" (Wen, the core lab).
//         (W-V, 2026-11-24: in qss_cores Orion now counts eight, the same wrong count Wen made, and she finds it with
//         the Pinatubo layer and the label. No choice at the light table any more.)
// PEOPLE  ss_ximena, ss_barrientos, ss_teo, ss_aurelio (port time); ss_femi, ss_wen (station time).
// PUSHES  south_port: warp 28,6 -> ss_town, one sign. south_station: two doors, the sked steps, the log, a meal prop.
//         south_traverse: six step events unshifted onto sx_c11's tiles (cond count:ss_rc>=2), each calling sx_c11.
// FLAGS read from others: south_met_halvorsen, south_station_arrived, sx_navigator, sx_c11, south_sats_gone (cond only).
// Every flag set here is ss_*. No gold is spent anywhere in this file (qso_postcards needs $10 at the port).
//
// FOR A4 (Cal ch. 3, "Ask Me About 1947"): markers on ss_ship
//   cal_rail [9,10]   the stern quarter rail, facing down (south). Free deck tile; nothing of mine stands there.
//   cal_view [10,10]  the tile beside it, for Orion.
//   mate_wing [25,4]  outside the bridge door side; Quiroga (npc ss_quiroga, on the bridge at 22,4) can be moved here.
//   My below-decks Cal is npc ss_sh_cal (ss_ship_below 19,3, cond party:cal). Hide him for your scene with
//   ["npc","ss_sh_cal","hide"] and ["npc","ss_sh_cal","show"] after. Your deck scene must finish before the bunk, which
//   is the only way off the ship (ss_turn_in, ss_ship_below 21,7). The bosun in ss_bar plants "fine by day three".
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "shops", "looks", "quests", "portraits", "people", "barks", "places", "cmd", "cmdSim", "cmdSpec", "condWords", "hooks"]) G[k] = G[k] || {};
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
  function addEvent(mapId, e) { const m = G.maps[mapId]; if (!m) return; const [x, y] = spot(mapId, e.x, e.y, e.on === "act"); (m.events = m.events || []).push(Object.assign({}, e, { x, y })); }
  // exact placement on a tile no other file has an event, npc or warp on
  function addEventAt(mapId, e) {
    const m = G.maps[mapId]; if (!m) return;
    if ([].concat(m.npcs || [], m.events || [], m.warps || []).some((o) => o.x === e.x && o.y === e.y && !/^ss_/.test(o.script || o.id || ""))) throw new Error(`62_south_more: tile taken ${mapId} ${e.x},${e.y}`);
    (m.events = m.events || []).push(e);
  }
  function addWarp(mapId, w) { const m = G.maps[mapId]; if (!m) return; (m.warps = m.warps || []).push(w); }
  function addProps(mapId, list) { const m = G.maps[mapId]; if (!m) return; (m.props = m.props || []).push(...list); }
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      hline(x0, x1, y, c) { for (let x = x0; x <= x1; x++) this.set(x, y, c); },
      vline(x, y0, y1, c) { for (let y = y0; y <= y1; y++) this.set(x, y, c); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  // a building: roof rows over a window row over a door row; returns the door tile
  function bldg(g, x, y, bw, bh, ddx) {
    g.rect(x, y, bw, bh - 2, "R");
    for (let i = 0; i < bw; i++) { g.set(x + i, y + bh - 2, i % 2 ? "W" : "#"); g.set(x + i, y + bh - 1, "#"); }
    g.set(x + ddx, y + bh - 1, "D");
    return [x + ddx, y + bh - 1];
  }
  const say = (who, t) => ["say", who, t];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (prompt, opts) => ["choice", prompt, opts];
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const W = (ms) => ["wait", ms || 900];
  const Q = (id, op, line) => ["quest", id, op, line];
  const obj = (t) => ["objective", t];
  const lore = (id, ...lines) => { G.scripts[id] = N(...lines); return id; };
  const port = (name, look) => { if (!G.portraits[name] && G.looks[look]) G.portraits[name] = look; };
  const DRY = "!rain,storm,drizzle,sleet,snow,blizzard";

  // ===========================================================================
  // Looks, portraits, items, shop, quests
  // ===========================================================================
  Object.assign(G.looks, {
    ss_ximena: { hair: "#3a1a10", skin: "#d0a07a", shirt: "#7a1a2a", pants: "#1a1a22", style: "long" },
    ss_barrientos: { hair: "#9a9a9a", skin: "#d8a888", shirt: "#2a4a3a", pants: "#3a3428", style: "beard" },
    ss_teo: { hair: "#d0d0d0", skin: "#c8946a", shirt: "#3a3a3a", pants: "#2a2a2a", style: "bald", acc: ["glasses"] },
    ss_aurelio: { hair: "#e8e8e8", skin: "#b8845a", shirt: "#5a3a2a", pants: "#3a3a3a", style: "cap" },
    ss_quiroga: { hair: "#2a1a1a", skin: "#c99572", shirt: "#1f3a5a", pants: "#22283a", style: "uniform" },
    ss_shipcook: { hair: "#d8d0c0", skin: "#e8bf98", shirt: "#f0f0e8", pants: "#3a3a40", style: "bald", acc: ["apron"] },
    ss_deck: { hair: "#4a3a2a", skin: "#d8a888", shirt: "#e8701a", pants: "#2a2a35", style: "parka" },
    ss_student: { hair: "#6a4a2a", skin: "#cdd6b0", shirt: "#4a6a8a", pants: "#2a2a35", style: "hood" },
    ss_wen: { hair: "#1a1a1a", skin: "#f0d0a8", shirt: "#3a8a8a", pants: "#2a2a35", style: "bun", acc: ["glasses"] },
    ss_femi: { hair: "#1a1010", skin: "#7a4a2e", shirt: "#c8502a", pants: "#2a2a35", style: "short" },
    ss_sailor: { hair: "#2a2a2a", skin: "#c8946a", shirt: "#2a3a5a", pants: "#2a2a35", style: "cap" },
  });
  // Elise in the Drake: her own look, a shade greener
  if (G.looks.elise) G.looks.ss_elise_green = Object.assign({}, G.looks.elise, { skin: "#cfdab2" });
  for (const [n, l] of [["Ximena", "ss_ximena"], ["Barrientos", "ss_barrientos"], ["Teo", "ss_teo"], ["Aurelio", "ss_aurelio"], ["Quiroga", "ss_quiroga"],
    ["Ship's cook", "ss_shipcook"], ["Deckhand", "ss_deck"], ["Student", "ss_student"], ["Wen", "ss_wen"], ["Femi", "ss_femi"], ["Bosun", "ss_sailor"], ["Oiler", "ss_sailor"],
    ["Carpenter", "man2"], ["Field assistant", "woman2"], ["Radio", "sx_tech"], ["Watchman", "man3"], ["Fisherman", "ss_aurelio"]]) port(n, l);

  Object.assign(G.items, {
    ss_ginger: { name: "Ginger Candy", kind: "use", effect: { mp: 30 }, price: 20, desc: "Barrientos sells it for the trip south. Restores 30 Focus." },
    ss_reckoning: { name: "Set and Drift", kind: "key", desc: "Four hours at eleven knots on 165: forty-four nautical miles from the last fix. The GPS put the ship three miles east of that. This proves the current. Nothing else." },
    ss_core_log: { name: "Core Section 14", kind: "key", desc: "Seven summers below the 1999-2000 band, then a sulfate layer: 1992-93. Pinatubo erupted in June 1991. This proves the count. Nothing else." },
  });
  G.shops.ss_chandler = ["ss_ginger", "hand_warmer", "south_thermos", "coffee", "trauma_kit"].filter((i) => G.items[i]);

  Object.assign(G.quests, {
    qss_reckoning: { name: "Set and Drift", region: "The South", giver: "The navigator, on the way south", desc: "Dead reckoning from the last fix, on paper, on the way south.", reward: "Field Notes" },
    qss_cores: { name: "Section Fourteen", region: "The South", giver: "Wen, the core lab", desc: "Wen has counted one metre of ice twice and got two numbers.", reward: "Hand Warmer x2" },
  });

  // ===========================================================================
  // Regions and places (real sun, time and weather for each map)
  // ===========================================================================
  G.calendar = G.calendar || {}; G.calendar.regions = G.calendar.regions || {};
  G.calendar.regions.ss_drake = { name: "the Drake Passage", lat: -58.5, lon: -64.5, tz: "America/Punta_Arenas", fb: 2 };
  const P = G.places, put = (ids, o) => { for (const id of ids.split(" ")) P[id] = Object.assign({}, P[id] || {}, o); };
  put("ss_town", { noSky: true });
  put("ss_ship", { noSky: true, out: 1, sky: "real", force: [["sun:night", "cloud"]] }); // at sea at night, only under cloud
  put("ss_ship_below ss_bar ss_chapel ss_chandler_shop ss_lab", { out: 0 });
  put("ss_galley", { out: 0, windows: true });

  // ===========================================================================
  // THE PORT TOWN (port time)
  // ===========================================================================
  const tw = Grid(40, 20, "\"");
  tw.hline(0, 39, 0, "^");
  const barDoor = bldg(tw, 1, 1, 8, 4, 4);       // 5,4
  const pharmDoor = bldg(tw, 10, 1, 5, 4, 2);    // 12,4
  const chapelDoor = bldg(tw, 16, 1, 7, 4, 3);   // 19,4
  const shopDoor = bldg(tw, 25, 1, 6, 4, 2);     // 27,4
  const blueDoor = bldg(tw, 33, 1, 6, 4, 3);     // 36,4
  for (const x of [9, 15, 24, 32]) tw.set(x, 5, "L");
  tw.rect(0, 6, 40, 2, "=");
  // the plaza: grass, a cross of paths, the statue, benches, lamps
  tw.rect(12, 9, 16, 4, ".");
  tw.hline(12, 27, 11, "\""); tw.vline(19, 9, 12, "\""); tw.vline(20, 9, 12, "\"");
  tw.set(19, 10, "a"); tw.set(20, 10, "a");
  tw.set(15, 10, "b"); tw.set(24, 10, "b");
  for (const [x, y] of [[12, 9], [27, 9], [12, 12], [27, 12]]) tw.set(x, y, "L");
  // the bus shelter and the kiosk
  tw.set(3, 9, "z"); tw.set(6, 9, "K"); tw.set(7, 9, "K");
  // the container yard
  tw.hline(29, 38, 9, "f"); tw.hline(29, 38, 12, "f"); tw.vline(38, 9, 12, "f"); tw.vline(29, 9, 12, "f");
  tw.set(29, 10, "\""); tw.set(29, 11, "\"");
  tw.rect(31, 10, 3, 1, "R"); tw.rect(31, 11, 3, 1, "#"); tw.rect(35, 10, 2, 1, "R"); tw.rect(35, 11, 2, 1, "#");
  // the seawall, the pier and the strait
  tw.hline(0, 39, 14, "3"); tw.rect(0, 15, 40, 5, "~"); tw.rect(32, 14, 2, 4, "_");
  const TOWN = tw.rows();

  G.maps.ss_town = {
    name: "The Port Town", music: "town", outdoor: true, tiles: TOWN, entry: [1, 6],
    markers: { entry_w: [1, 6], bar_out: [5, 5], chapel_out: [19, 5], shop_out: [27, 5], bar_step: [4, 5], bench: [16, 10], pier_end: [33, 17], yard: [30, 10] },
    amb: { night: "sea:0.6+wind:0.6", late: "sea:0.6+wind:0.5", any: "sea:0.5+wind:0.6+traffic:0.25" },
    npcs: [
      { id: "ss_watchman", x: 30, y: 11, look: "man3", dir: "left", talk: "ss_watchman", hour: "19-7", idle: "look:left,right" },
      { id: "ss_craneman", x: 30, y: 11, look: "crew", dir: "left", talk: "ss_craneman", hour: "7-19" },
      { id: "ss_fisher", x: 33, y: 17, look: "ss_aurelio", dir: "down", talk: "ss_fisher", hour: "6-20", weather: DRY, idle: "fish" },
    ],
    events: [
      { x: 1, y: 6, on: "step", script: "ss_town_arrive", cond: "!ss_town_seen" },
      { x: 1, y: 7, on: "step", script: "ss_town_arrive", cond: "!ss_town_seen" },
      { x: pharmDoor[0], y: pharmDoor[1], on: "act", script: "ss_pharmacy" },
      { x: blueDoor[0], y: blueDoor[1], on: "act", script: lore("ss_blue_house", "A blue house with a red tin roof. Somebody's boots are drying on the step, upside down on two sticks.") },
      { x: 19, y: 10, on: "act", script: "ss_foot" }, { x: 20, y: 10, on: "act", script: "ss_foot" },
      { x: 3, y: 9, on: "act", script: "ss_shelter" },
      { x: 6, y: 9, on: "act", script: "ss_kiosk" }, { x: 7, y: 9, on: "act", script: "ss_kiosk" },
      { x: 32, y: 17, on: "act", script: "ss_pier_end" },
    ],
    warps: [
      { x: 0, y: 6, to: "south_port", x2: 27, y2: 6 }, { x: 0, y: 7, to: "south_port", x2: 27, y2: 6 },
      { x: barDoor[0], y: barDoor[1], to: "ss_bar", closed: { hour: "3-17", say: "CERRADO. A card in the window: 17:00." } },
      { x: chapelDoor[0], y: chapelDoor[1], to: "ss_chapel", closed: { hour: "21-7", say: "The chapel door is locked. A brass plate: 07:00-21:00. RING FOR EMERGENCIES. There is no bell." } },
      { x: shopDoor[0], y: shopDoor[1], to: "ss_chandler_shop", closed: { hour: "20-9", say: "BARRIENTOS E HIJOS. CLOSED. 09:00-20:00. Rope through the letterbox on request." } },
    ],
  };

  // ---- the bar
  const bar = [
    "--------------",
    "-kkkkk_%j%_$p-",
    "-____________-",
    "-KKKKK__%j%__-",
    "-&___&_______-",
    "-_________%j%-",
    "-____________-",
    "-____________-",
    "------D-------",
  ];
  G.maps.ss_bar = {
    name: "Bar Estrecho", music: "town", region: "port", tiles: bar, entry: [6, 7],
    markers: { counter: [2, 2], stool: [3, 4], stool2: [4, 4], table: [10, 6], booth: [8, 4], crew1: [9, 4], crew2: [12, 6] },
    amb: { any: "pub:0.8" },
    npcs: [
      { id: "ss_bosun", x: 9, y: 4, look: "ss_sailor", dir: "up", talk: "ss_bosun", hour: "19-3", cond: "!wf_winter" }, // W1: the crew are on leave while she's laid up
      { id: "ss_oiler", x: 12, y: 6, look: "crew", dir: "up", talk: "ss_oiler", hour: "20-2", cond: "!wf_winter" },
    ],
    events: [
      { x: 11, y: 1, on: "act", script: lore("ss_jukebox", "A jukebox, all of it in Spanish except one sea shanty somebody's crew paid to have put in, years ago, and then everyone regretted.") },
      { x: 2, y: 1, on: "act", script: lore("ss_bar_photos", "Photographs over the bottles: ships, crews, a whale on a flensing deck from before anyone here was born, a football team. Every crew holds a sign with a year on it.") },
    ],
    warps: [{ x: 6, y: 8, to: "ss_town", x2: barDoor[0], y2: barDoor[1] + 1 }],
  };

  // ---- the seamen's chapel
  const chapel = [
    "------------",
    "-k___AA___k-",
    "-p________p-",
    "-_PPP__PPP_-",
    "-__________-",
    "-_PPP__PPP_-",
    "-__________-",
    "-_PPP__PPP_-",
    "-_____K____-",
    "-----D------",
  ];
  G.maps.ss_chapel = {
    name: "The Seamen's Chapel", music: "church", region: "port", tiles: chapel, entry: [5, 8],
    markers: { keeper: [7, 8], pew: [3, 4], altar: [5, 2] },
    amb: { any: "church:0.6+wind:0.2" },
    npcs: [],
    events: [
      { x: 6, y: 8, on: "act", script: "ss_ship_book" },
      { x: 1, y: 1, on: "act", script: lore("ss_model_a", "A ship model in a glass case, every line rigged in thread. The brass plate gives her name, the year she was built and the year she was lost, eleven years apart.") },
      { x: 10, y: 1, on: "act", script: lore("ss_model_b", "A ship model with a paper tag tied to the case: REPAIRED 1988, 1996, 2011. Somebody keeps re-rigging her.") },
    ],
    warps: [{ x: 5, y: 9, to: "ss_town", x2: chapelDoor[0], y2: chapelDoor[1] + 1 }],
  };

  // ---- the chandlery
  const shop = [
    "------------",
    "-kkkkkkkkkk-",
    "-__________-",
    "-KKKK______-",
    "-______kk__-",
    "-k_________-",
    "-__________-",
    "-----D------",
  ];
  G.maps.ss_chandler_shop = {
    name: "Barrientos e Hijos", music: "town", region: "port", tiles: shop, entry: [5, 6],
    markers: { counter: [2, 2] },
    amb: { any: "quiet+wind:0.2" },
    npcs: [],
    events: [
      { x: 7, y: 1, on: "act", script: "ss_barometer" },
      { x: 7, y: 4, on: "act", script: lore("ss_rope", "Rope on drums, sold by the metre, cut with a knife that's older than the shop. A card on the drum: ASK. DON'T CUT YOUR OWN.") },
    ],
    warps: [{ x: 5, y: 7, to: "ss_town", x2: shopDoor[0], y2: shopDoor[1] + 1 }],
  };

  // ---- people of the port (port time)
  G.people.ss_ximena = { name: "Ximena", look: "ss_ximena", talk: "ss_ximena", sched: [
    { act: 7, hour: "17-3", map: "ss_bar", at: "counter", idle: "work", face: "down" },
    { act: 7, hour: "15-17", map: "ss_town", at: "bar_step", idle: "sweep", face: "down", talk: "ss_ximena_out" },
  ] };
  G.people.ss_barrientos = { name: "Barrientos", look: "ss_barrientos", talk: "ss_barrientos", sched: [
    { act: 7, hour: "9-20", map: "ss_chandler_shop", at: "counter", idle: "work", face: "down" },
    { act: 7, hour: "20-23", map: "ss_bar", at: "stool", face: "up", talk: "ss_barrientos_bar" },
  ] };
  G.people.ss_teo = { name: "Teo", look: "ss_teo", talk: "ss_teo", sched: [
    { act: 7, hour: "7-21", map: "ss_chapel", at: "keeper", face: "up" },
  ] };
  G.people.ss_aurelio = { name: "Aurelio", look: "ss_aurelio", talk: "ss_aurelio", sched: [
    { act: 7, hour: "18-22", map: "ss_bar", at: "table", pose: "sit", face: "left", talk: "ss_aurelio_bar" },
    { act: 7, hour: "9-17", weather: DRY, map: "ss_town", at: "bench", pose: "sit", nudge: [-10, -3], face: "down" },
    { act: 7, hour: "9-17", map: "ss_chapel", at: "pew", pose: "sit", nudge: [0, -10], face: "up", talk: "ss_aurelio_rain" },
  ] };

  Object.assign(G.barks, {
    ss_b_ximena: { who: "ss_ximena", map: "ss_town", hour: "15-17", lines: ["Five o'clock.", "Not before five."] },
    ss_b_aurelio: { who: "ss_aurelio", map: "ss_town", lines: ["Touch the toe.", "Wind's west.", "Always west."], seq: true },
    ss_b_barr: { who: "ss_barrientos", map: "ss_chandler_shop", lines: ["Rope by the metre.", "Ginger by the door."] },
    ss_b_teo: { who: "ss_teo", map: "ss_chapel", lines: ["Mind the step.", "Candles are free."] },
    ss_b_bosun: { who: "ss_bosun", map: "ss_bar", lines: ["Second horn's ours.", "Mind the tide."] },
  });

  Object.assign(G.scripts, {
    ss_town_sign: [...N("A sign on a lamppost points up the road: CENTRO. Somebody has added, in marker, BAR, with an arrow.")],
    // W1 (64_winter.js): wf_winter = April to September, the ship laid up and the crossing a flight
    ss_shelter: [IF("wf_winter", [...N("A bus shelter with a timetable, and a printed notice taped over half of it: ICE SHIP IN REFIT. NEXT SAILING OCTOBER. WINTER FLIGHTS: ASK AT THE AIRFIELD.")],
      [...N("A bus shelter with a timetable, and a printed notice taped over half of it: ICE SHIP SAILS ON THE TIDE. CREW TO THE QUAY BY THE SECOND HORN.")])],
    ss_town_arrive: [
      set("ss_town_seen"),
      IF("sun:night", [...N("The town above the quay, after dark. Tin roofs under a lit pharmacy sign, and at the end of the street, cranes standing over the water.")],
        [...N("The town above the quay. Tin roofs in four colors round a plaza with a statue in it. At the end of the street, cranes stand over the water.")]),
      ...N("The wind comes up the street off the strait and doesn't stop at the corner."),
      IF("season:summer", [IF("sun:day,dusk", [IF("hour>=20", [...N("It's {time} and still light. In summer the sun goes down here after ten.")])])]),
      IF("season:winter", [IF("sun:night", [IF("hour<21", [...N("It's {time} and the streetlights have been on for hours. In winter it's dark here by half past five.")])])]),
    ],
    ss_pharmacy: [
      ...N("FARMACIA. The sign over the door takes turns: the time, then the temperature, then a green cross. {time}. {tempC}."),
      IF("hour>=9&hour<21", [...N("Inside, a woman in a white coat is selling someone seasickness pills and a great deal of advice.")],
        [...N("The shutter's down. The sign keeps going.")]),
    ],
    ss_kiosk: [
      ...N("A newspaper kiosk. The front page is the price of diesel and a football result. The back page is the tide table, and that's the page everybody folds the paper to."),
      IF("hour>=7&hour<20", [say("Kiosk", "For weather, buy a radio.")]),
    ],
    ss_foot: [
      ...N("A bronze navigator on a stone plinth, looking south down the strait. At its base sits a second bronze figure with one foot stretched out. The big toe shines gold. The rest of him is green."),
      IF("here:ss_aurelio", [
        say("Aurelio", "Touch the toe. Then you come back to the port. Everybody does it."),
        say("Orion", "Does it work?"),
        say("Aurelio", "I touched it in nineteen sixty-one. Look where I am."),
      ], [...N("A small plaque says the same thing in two languages: touch the toe and you'll come back.")]),
      CH(null, [
        ["Touch it", [...N("Cold, and smooth as a stair rail."), set("ss_toe")]],
        ["Leave it", []],
      ]),
    ],
    ss_pier_end: [
      IF("wf_winter", [...N("The end of the pier. Out past the breakwater there's only the strait. Back along the quay the ice ship sits dark in her winter berth, with one work light on.")], [IF("sun:night", [...N("The end of the pier. Out past the breakwater the ship is lit from end to end, with one stack smoking. Between here and there the water is black and moving fast.")],
        [...N("The end of the pier. Out past the breakwater the ship sits low and red, with one stack smoking. Between here and there the water is gray and moving fast.")])]),
      ...N("A gull lands on the bollard beside you, considers you, and leaves."),
    ],
    ss_watchman: [say("Watchman", "Night watch. I watch the containers. They don't do much."), IF("wf_winter", [say("Watchman", "The station's containers wait in my yard till spring. A plane can't take a container.")],
      [say("Watchman", "The ship's on the tide. If you're on it, you're not in my yard.")])],
    ss_craneman: [IF("wf_winter", [say("Crane driver", "Cranes stop over forty knots. We stopped twice this week. The ice ship's in refit. You can hear them grinding on her from here.")],
      [say("Crane driver", "Cranes stop over forty knots. We stopped twice this week. The ship doesn't stop. That's the ship's business.")])],
    ss_fisher: [say("Fisherman", "Robalo, sometimes. Today, the wind."), ...N("His line is out at an angle nobody taught him. He doesn't look at it.")],

    // ---- Ximena
    ss_ximena: [
      IF("!ss_xim1", [
        set("ss_xim1"),
        IF("wf_winter", [
          say("Ximena", "Station flight?"),
          say("Orion", "How can you tell?"),
          say("Ximena", "You keep looking at the door. Flight people look at the door. They're waiting for somebody to come in and say the weather's holding."),
        ], [
          say("Ximena", "Ice ship?"),
          say("Orion", "How can you tell?"),
          say("Ximena", "You keep looking at the door. Ice ship people look at the door. They're waiting for somebody to come in and say the tide's turned."),
        ]),
        CH("Ximena:", [
          ["Coffee", [...N("She makes it in a pot on a hot plate. It's strong enough to make you sit up straight.")]],
          ["Pisco sour", [...N("It comes with a head of egg white and a short speech about Peru, who say it's theirs. It isn't, she says. She'd know.")]],
          ["Water", [IF("wf_winter", [say("Ximena", "Smart. Nine hours in a cargo plane, and nobody's going to stop it so you can get off.")],
            [say("Ximena", "Smart. The Drake doesn't care what you drank. Your stomach does.")])]],
        ]),
        say("Ximena", "On the house. The ice ship pays my rent in March."),
      ], [say("Ximena", "Sit anywhere. Not that stool. That's Barrientos's stool.")]),
    ],
    ss_ximena_out: [say("Ximena", "We open at five. You can wait or you can come back. Most people wait.")],
    ss_bosun: [
      say("Bosun", "You're on our ship? Sail on the tide, sick by dark, fine by day three. Every trip."),
      say("Bosun", "Day three there's always an hour when it goes flat. Nobody knows why. Use it."),
    ],
    ss_oiler: [
      say("Oiler", "Halvorsen? She sends a list to the chandler and he walks it down to the gangway. Same four things at the top every trip. Coffee, onions, AA batteries, a newspaper in any language."),
      say("Oiler", "Twelve years. The onions are for the cook. Nobody's ever asked what the batteries are for."),
    ],
    // ---- Barrientos
    ss_barrientos: [
      IF("!ss_barr1", [
        set("ss_barr1"),
        say("Barrientos", "Barrientos and Sons. The sons went to Santiago. I kept the sign."),
        IF("wf_winter", [say("Barrientos", "For the flight, ginger. It won't help. Buy it anyway, so you've done something.")],
          [say("Barrientos", "For the Drake, ginger. It won't help. Buy it anyway, so you've done something.")]),
      ]),
      ["shop", "ss_chandler"],
    ],
    ss_barrientos_bar: [
      say("Barrientos", "Halvorsen's list came down this morning. Under the usual: forty metres of line, two cases of ginger, one tin of the good tea."),
      say("Orion", "The good tea?"),
      say("Barrientos", "It doesn't go to the station. It goes to customs."),
      W(700),
      IF("wf_winter", [say("Barrientos", "I don't ask. Ship or no ship, I walk it down.")], [say("Barrientos", "I don't ask. I walk it down.")]),
    ],
    ss_barometer: [
      ...N("A brass barometer on the wall by the door, the glass worn thin where people tap it on the way out."),
      IF("weather:rain,storm,drizzle,sleet,snow,blizzard", [...N("You tap it. The needle drops a hair, toward RAIN. Outside, it is.")],
        [...N("You tap it. The needle doesn't move. Barrientos doesn't look up.")]),
      IF("here:ss_barrientos", [say("Barrientos", "Everybody taps it. Nobody has ever bought it. It isn't for sale.")]),
    ],
    // ---- Teo
    ss_teo: [
      IF("!ss_teo1", [
        set("ss_teo1"),
        say("Teo", "Every ship that goes south from here, we write in the book. When it comes back, we tick it."),
        IF("wf_winter", [say("Teo", "In winter, the planes. Nobody asked us to. Yours is in. I wrote it this morning.")], [say("Teo", "Your ship's in. I wrote it this morning.")]),
      ], [say("Teo", "Sunday mass is at seven, for the crews. The crews are asleep. I say it anyway.")]),
    ],
    ss_ship_book: [
      IF("wf_winter", [...N("A ledger on a stand by the door, ruled in columns: SHIP, MASTER, SAILED, RETURNED. Your flight is the last line, in fresh ink, an aircraft number where a ship's name should be. The last column is empty.")],
        [...N("A ledger on a stand by the door, ruled in columns: SHIP, MASTER, SAILED, RETURNED. Your ship is the last line, in fresh ink. The last column is empty.")]),
      ...N("You turn back a page. Every line has a tick in the last column. You turn back further."),
      W(900),
      ...N("Two don't."),
      W(900),
      IF("here:ss_teo", [say("Teo", "We leave the line open. That's all. It isn't anything.")]),
    ],
    // ---- Aurelio
    ss_aurelio: [say("Aurelio", "Forty years a cook on the supply ships. Wind's from the west here. Always the west. You stop noticing in about forty years.")],
    ss_aurelio_rain: [say("Aurelio", "Rain. The bench is for dry days. In here they don't mind, as long as I don't snore.")],
    ss_aurelio_bar: [
      say("Aurelio", "Forty years cooking on the supply ships. Soup in the Drake, you fill the bowl to here. No higher."),
      ...N("He holds up a thumb and finger, a centimetre apart."),
    ],
  });

  // the way into town from the quay: the road's east end (abroad.js has the airport on 28,5)
  if (G.maps.south_port) {
    addWarp("south_port", { x: 28, y: 6, to: "ss_town", x2: 1, y2: 6 });
    addEvent("south_port", { x: 27, y: 4, on: "act", script: "ss_town_sign" });
  }

  // ===========================================================================
  // THE CROSSING: the boarding hold-back (see header)
  // ===========================================================================
  const DRAKE = "Ten days south and west. The first three are the Drake Passage.\nNobody talks about the Drake Passage afterwards.";
  const crossing = (S, mapId) => mapId === "south_port" && !(S.flags.ss_crossed || S.flags.south_station_arrived);
  const prevCard = G.cmd.card, prevWarp = G.cmd.warp, prevSimWarp = G.cmdSim.warp;
  const fallCard = (args, X, c) => (prevCard ? prevCard(args, X, c) : X.builtin(c));
  const fallWarp = (args, X, c) => (prevWarp ? prevWarp(args, X, c) : X.builtin(c));
  // The wrappers are installed only while south_port is the loaded map and the crossing hasn't happened, so every
  // other card and warp in the game runs the stock command untouched (the stock card looks ahead to keep the screen
  // black between consecutive cards; a pass-through can't).
  const cardWrap = async (args, X, c) => {
    if (args[0] === DRAKE && crossing(X.S, X.mapId)) { X.S.flags.ss_boarding = true; return fallCard(["The ship goes out on the tide."], X, ["card", "The ship goes out on the tide."]); }
    return fallCard(args, X, c);
  };
  const warpWrap = async (args, X, c) => {
    if (args[0] === "south_station" && X.S.flags.ss_boarding && crossing(X.S, X.mapId)) { delete X.S.flags.ss_boarding; return fallWarp(["ss_ship", "board"], X, ["warp", "ss_ship", "board"]); }
    return fallWarp(args, X, c);
  };
  const restore = (k, prev) => { if (prev) G.cmd[k] = prev; else delete G.cmd[k]; };
  on("mapLoad", (X, id) => {
    if (crossing(X.S, id)) { G.cmd.card = cardWrap; G.cmd.warp = warpWrap; }
    else { if (G.cmd.card === cardWrap) restore("card", prevCard); if (G.cmd.warp === warpWrap) restore("warp", prevWarp); }
  });
  G.cmdSim.warp = (args, S, sim) => {
    if (args[0] === "south_station" && /^south_port:/.test((sim && sim.where) || "") && !(S.flags.ss_crossed || S.flags.south_station_arrived)) { S.map = "ss_ship"; return; }
    if (prevSimWarp) return prevSimWarp(args, S, sim);
    S.map = args[0];
  };

  // ===========================================================================
  // THE SHIP: deck and bridge (region ss_drake)
  // ===========================================================================
  const sg = Grid(34, 13, "~");
  sg.hline(2, 27, 1, "3"); sg.hline(2, 27, 11, "3");
  const bow = [28, 29, 30, 31, 31, 31, 30, 29, 28]; // the east rail, rows 2-10
  bow.forEach((xr, i) => { const y = i + 2; sg.set(2, y, "3"); sg.hline(3, xr - 1, y, "_"); sg.set(xr, y, "3"); });
  // the bridge house (cutaway), door on its south side
  sg.rect(18, 2, 7, 5, "#"); sg.hline(19, 23, 2, "W"); sg.vline(24, 3, 5, "W");
  sg.rect(19, 3, 5, 3, "_"); sg.set(20, 3, "E"); sg.set(21, 3, "K"); sg.set(22, 3, "E");
  sg.set(20, 6, "D");
  // the working deck
  sg.set(4, 3, "a"); sg.set(4, 9, "a");          // the A-frame
  sg.set(3, 6, "E");                              // the speed log repeater
  sg.set(12, 6, "g");                             // the hatch below
  sg.set(15, 2, "b"); sg.set(15, 10, "b");       // lifejacket lockers
  sg.set(27, 6, "a");                             // the foremast
  const SHIP = sg.rows();
  G.maps.ss_ship = {
    name: "The Ship", music: "south", region: "ss_drake", outdoor: true, tiles: SHIP, entry: [6, 6],
    markers: { board: [6, 6], hatch_up: [13, 6], nadia: [16, 9], cal_rail: [9, 10], cal_view: [10, 10], mate: [22, 4], mate_wing: [25, 4], deckhand: [26, 8], stern: [3, 7] },
    amb: { any: "sea:0.9+engine:0.6+gale:0.5" },
    props: [{ x: 8, y: 3, t: "bucket" }, { x: 6, y: 9, t: "boxes" }, { x: 7, y: 9, t: "box" }],
    lights: [{ id: "ss_deck_a", x: 9, y: 6, r: 56, color: "#ffd8a0" }, { id: "ss_deck_b", x: 21, y: 8, r: 56, color: "#ffd8a0" }, { id: "ss_bridge", x: 21, y: 4, r: 40, color: "#a8d8ff" }],
    npcs: [
      { id: "ss_quiroga", x: 22, y: 4, look: "ss_quiroga", dir: "down", talk: "ss_quiroga" },
      { id: "ss_deckhand", x: 26, y: 8, look: "ss_deck", dir: "left", talk: "ss_deckhand", idle: "look:left,up" },
      { id: "ss_sh_nadia", x: 16, y: 10, look: "nadia", dir: "down", talk: "ss_sh_nadia", cond: "party:nadia" },
    ],
    events: [
      { x: 6, y: 6, on: "step", script: "ss_ship_intro", cond: "!ss_ship_intro" },
      { x: 3, y: 6, on: "act", script: "ss_log_repeater" },
      { x: 8, y: 3, on: "act", script: lore("ss_bucket", "A bucket on a lanyard, lashed to a ringbolt. Everything on this deck is tied to something.") },
      { x: 15, y: 2, on: "act", script: lore("ss_lockers", "LIFEJACKETS 24. Stencilled, then stencilled again a size bigger, as if the first time nobody listened.") },
    ],
    warps: [{ x: 12, y: 6, to: "ss_ship_below", x2: 1, y2: 2 }],
  };

  // ---- below: the mess and the bunks
  const bg = Grid(24, 9, "-");
  bg.rect(1, 1, 22, 7, "_");
  bg.vline(13, 1, 7, "-"); bg.set(13, 4, "_");
  bg.set(1, 1, "X");
  bg.set(7, 1, "o"); bg.set(9, 1, "u"); bg.set(10, 1, "q"); bg.set(11, 1, "k");
  bg.hline(7, 11, 2, "K");
  bg.rect(2, 4, 2, 1, "j"); bg.rect(7, 4, 2, 1, "j"); bg.rect(2, 6, 2, 1, "j"); bg.rect(7, 6, 2, 1, "j");
  for (const x of [15, 17, 19, 21]) { bg.set(x, 1, "B"); bg.set(x, 7, "B"); }
  bg.set(4, 0, "W"); bg.set(16, 0, "W"); bg.set(20, 0, "W");
  const BELOW = bg.rows();
  G.maps.ss_ship_below = {
    name: "Below Decks", music: "south", region: "ss_drake", tiles: BELOW, entry: [1, 2],
    markers: { foot: [1, 2], halvorsen: [4, 4], elise: [1, 4], cook: [8, 1], cal: [19, 3], student: [16, 5], bunk: [21, 6] },
    amb: { any: "engine:0.9+sea:0.4+hvac:0.3" },
    props: [{ x: 3, y: 4, t: "steam" }, { x: 7, y: 2, t: "steam" }],
    npcs: [
      { id: "ss_sh_halv", x: 4, y: 4, look: "south_halvorsen", dir: "left", talk: "ss_sh_halv", pose: "sit" },
      { id: "ss_sh_elise", x: 1, y: 4, look: "ss_elise_green", dir: "right", talk: "ss_sh_elise", cond: "party:elise", pose: "sit", gesture: "read" },
      { id: "ss_shipcook", x: 8, y: 1, look: "ss_shipcook", dir: "down", talk: "ss_shipcook", idle: "work" },
      { id: "ss_sh_cal", x: 19, y: 3, look: "cal", dir: "up", talk: "ss_sh_cal", cond: "party:cal" },
      { id: "ss_student", x: 16, y: 5, look: "ss_student", dir: "down", talk: "ss_student", pose: "floor" },
    ],
    events: [
      { x: 1, y: 2, on: "step", script: "ss_mess_scene", cond: "!ss_mess_seen" },
      { x: 21, y: 7, on: "act", script: "ss_turn_in" },
      { x: 4, y: 0, on: "act", script: "ss_porthole" }, { x: 16, y: 0, on: "act", script: "ss_porthole" }, { x: 20, y: 0, on: "act", script: "ss_porthole" },
      { x: 15, y: 1, on: "act", script: lore("ss_bunk_other", "Somebody's bunk, with a lee cloth laced up the side so they can't be thrown out of it. A paperback, face down, has been at page 40 since the harbour.") },
    ],
    warps: [{ x: 1, y: 1, to: "ss_ship", x2: 13, y2: 6 }],
  };

  Object.assign(G.scripts, {
    ss_ship_intro: [
      set("ss_ship_intro"), ["followers", false],
      IF("sun:night", [...N("Night, and no sky at all: cloud down to the mast, and nothing lit for a hundred miles but the deck. You hear the sea before you feel it, and then you feel it in your knees.")], [
        IF("sun:dawn,dusk", [...N("Gray light from somewhere behind the cloud. The sea is the same gray with white along the tops, and there's a great deal of it.")],
          [...N("Gray water under a gray sky, with white along the tops of the swell. No land in any direction you can face for long.")]),
      ]),
      ...N("The ship climbs a swell, hangs there, and comes down the back of it. Every handrail on board shines where people have held on."),
      obj("The Drake Passage. Find your feet. Your bunk is below, through the mess (the hatch amidships)."),
    ],
    ss_deckhand: [
      say("Deckhand", "One hand for you, one for the ship. If the bosun sees you on deck without a hand on something, you get the speech."),
      IF("sun:night", [say("Deckhand", "And stay in the lights. Out of the lights we can't see you go.")], [say("Deckhand", "Some crossings they call the Drake Lake. This one isn't.")]),
    ],
    ss_sh_nadia: [
      IF("!ss_nad1", [
        set("ss_nad1"),
        ...N("Nadia has one hand on the rail and her watch in the other."),
        say("Nadia", "Eleven seconds. Twelve. Eleven."),
        say("Orion", "The roll?"),
        say("Nadia", "Top to top. If I know when it's coming, I can stand it."),
        W(700),
        say("Nadia", "Twelve."),
      ], [IF("party:elise", [say("Nadia", "Still eleven to twelve. Elise wants the numbers. I told her she can have them when she can stand up.")],
        [say("Nadia", "Still eleven to twelve. I'm writing them down. Somebody should.")])]),
    ],
    ss_log_repeater: [
      IF("ss_dr_asked&!ss_dr_read", [
        ...N("The speed log repeater, in a salt-crusted box bolted to the rail. Eleven point one knots. Eleven point zero. Eleven point two."),
        ...N("You watch it through a dozen rolls and write down eleven."),
        set("ss_dr_read"),
        Q("qss_reckoning", "step", "Speed through the water, off the stern repeater: eleven knots, near enough."),
      ], [...N("A speed log repeater in a salt-crusted box. Eleven knots, give or take a tenth.")]),
    ],
    ss_quiroga: [
      IF("questdone:qss_reckoning", [say("Quiroga", "Set and drift's in the log, in your handwriting. Nobody will ever read it. That's normal.")], [
        IF("ss_dr_read", [["call", "ss_reckon"]], [
          IF("ss_dr_asked", [say("Quiroga", "The repeater's at the stern, by the A-frame. Read me the speed through the water. From that one, not my screen.")], [
            set("ss_dr_asked"),
            say("Quiroga", "Second mate. Quiroga. You're Halvorsen's technician."),
            say("Orion", "Mercer."),
            say("Quiroga", "She says you're going to walk in front of her vehicle with a compass. Then you can do dead reckoning."),
            say("Orion", "On paper."),
            say("Quiroga", "Paper is where it's done. Last good fix, four hours ago. Course one-six-five since. I want the speed through the water."),
            say("Quiroga", "There's a repeater at the stern. Go and read it."),
            Q("qss_reckoning", "start", "Quiroga wants dead reckoning from the last fix. First, the speed through the water, off the repeater at the stern."),
          ]),
        ]),
      ]),
    ],
    ss_reckon: [
      say("Quiroga", "Well?"),
      say("Orion", "Eleven knots."),
      say("Quiroga", "Four hours on one-six-five at eleven. Where are we?"),
      CH(null, [
        ["Forty-four miles down 165 from the fix", [say("Quiroga", "Nautical miles."), say("Orion", "Nautical miles.")]],
        ["Forty-four kilometres", [say("Quiroga", "A knot is a nautical mile an hour. Again."), say("Orion", "Forty-four nautical miles down one-six-five.")]],
        ["Wherever the GPS says", [say("Quiroga", "The GPS isn't sitting this test."), ...N("You work it on the edge of her chart. Eleven times four."), say("Orion", "Forty-four miles down one-six-five.")]],
      ]),
      say("Quiroga", "Good."),
      ...N("She walks a pair of dividers down the course line, four steps, and makes a small pencil cross. Then she turns the GPS screen to face you."),
      ...N("The GPS puts the ship three miles east of her cross."),
      say("Quiroga", "So which one's wrong?"),
      CH(null, [
        ["Neither. The water moved", []],
        ["The GPS", [say("Quiroga", "It's had a fix every second for four hours. Again.")]],
        ["Your cross", [say("Quiroga", "My cross is your arithmetic. Again.")]],
      ]),
      say("Orion", "We did forty-four miles through the water. The water went three miles east under us."),
      say("Quiroga", "The current. Down here it runs east, all the way round. It always has."),
      say("Quiroga", "Write it in the log. By hand. Set and drift, three miles east in four hours. Then the time."),
      ...N("A book with a pencil on a string. Her columns, your handwriting. {time}."),
      give("ss_reckoning"), give("field_notes"),
      Q("qss_reckoning", "done", "Forty-four miles by reckoning, three miles east by current. Both right. I wrote it down by hand."),
    ],
    ss_mess_scene: [
      set("ss_mess_seen"),
      ...N("The mess. Four tables bolted to the deck, each with a raised lip round the edge, which makes sense the first time the ship rolls."),
      ...N("Halvorsen is eating soup. Her bowl slides a hand's width to the left. Her spoon follows it without her looking. The bowl comes back, and so does the spoon."),
      IF("party:elise", [
        ...N("Across from her sits Elise, with a stapled paper and a cracker she hasn't touched. She is a color you haven't seen on her before."),
        say("Orion", "You okay?"),
        say("Elise", "I'm fine. This is data."),
        ...N("She turns a page. The paper is about wave periods. There's a graph, and she has put a dot on it in pen."),
        say("Halvorsen", "Eat the cracker."),
        say("Elise", "The cracker isn't the problem."),
        say("Halvorsen", "It never is. Eat it."),
        W(700),
        ...N("Elise eats the cracker. Halvorsen goes on with her soup as if she were at her own kitchen table, with the radio on."),
      ], [...N("She eats like she's at her own kitchen table, with the radio on.")]),
    ],
    ss_sh_halv: [
      IF("!ss_halv1", [
        set("ss_halv1"),
        say("Halvorsen", "Eat something. Then look at something that doesn't move."),
        say("Orion", "Like what?"),
        ...N("She has a spoonful of soup."),
        say("Halvorsen", "Me."),
      ], [say("Halvorsen", "Soup's better on the second day. Same soup.")]),
    ],
    ss_sh_elise: [
      IF("has:ss_ginger&!ss_ginger_given", [
        set("ss_ginger_given"), ["take", "ss_ginger", 1],
        say("Orion", "Ginger?"),
        say("Elise", "The evidence for ginger is weak."),
        ...N("She takes two."),
      ], [IF("!ss_eli1", [
        set("ss_eli1"),
        say("Elise", "Swell's coming in at eleven seconds. Wind sea on top of it, shorter. When they line up, that's a big one."),
        ...N("The ship drops. Elise shuts her eyes for exactly as long as it takes, then opens them and puts a dot on the graph."),
        say("Elise", "That was a big one."),
      ], [say("Elise", "Go away for eleven seconds at a time.")])]),
    ],
    ss_shipcook: [
      IF("time:early,morning", [say("Ship's cook", "Breakfast's soup. Lunch is soup. I'll let you guess.")], [
        IF("time:night,late", [say("Ship's cook", "Night watch eats at midnight. Soup. It's always on in the Drake.")],
          [say("Ship's cook", "Soup. It's always on in the Drake. Nobody keeps anything else down.")]),
      ]),
      CH(null, [
        ["Have a bowl", [...N("You fill it to a centimetre below the lip, no higher. It stays in the bowl. Then it stays down."), ["heal"]]],
        ["Not yet", []],
      ]),
    ],
    ss_sh_cal: [
      IF("!ss_cal1", [
        set("ss_cal1"),
        ...N("Cal is standing on a lower bunk with the reading light in pieces and a screwdriver out of his shirt pocket."),
        say("Cal", "Flickered. Spade connector on the feed, half off. Ship this size runs four-forty off the generators and steps it down for the cabins, so you get a little—"),
        ...N("He stops."),
        say("Cal", "Anyway. It doesn't flicker now."),
      ], [say("Cal", "Bunk's yours. The top one. I'm not climbing anything on this ship.")]),
    ],
    ss_student: [
      IF("!ss_stu1", [set("ss_stu1"), say("Student", "Don't say food. Don't say any word with a texture.")], [
        say("Student", "What time is it?"),
        say("Orion", "{time}."),
        say("Student", "Of which day?"),
      ]),
    ],
    ss_porthole: [
      IF("sun:night", [...N("Black glass with water sliding down it. Every so often the black goes green-white, which is a wave going over the top.")],
        [...N("Gray, then white, then gray. The porthole is under water about a third of the time.")]),
    ],
    ss_turn_in: [
      IF("quest:qss_reckoning&!questdone:qss_reckoning", [...N("Quiroga's numbers are still in your pocket. Once you lie down, you won't be up on the bridge again.")]),
      CH("Your bunk. Lie down until it's over?", [
        ["Lie down", [
          ...N("You wedge yourself into the bunk the way the deckhand showed you: lifejacket under the edge of the mattress, knees against the board."),
          IF("party:cal", [...N("Across the cabin the reading light doesn't flicker.")]),
          ...N("The ship climbs, hangs, drops. Somewhere aft a door bangs on the same beat, for hours."),
          set("ss_crossed"), ["followers", true],
          ["card", DRAKE],
          ["warp", "south_station"],
        ]],
        ["Not yet", []],
      ]),
    ],
  });

  // ===========================================================================
  // THE STATION'S DAY (McMurdo time)
  // ===========================================================================
  // the station's real date as a number; a "new evening" is a 19:00 on a date the sked hasn't been watched
  const stnDate = () => { const L = G.life; if (!L || !L.clock) return 0; const c = L.clock("south_station"); return c.y * 10000 + (c.mo + 1) * 100 + c.d; };
  G.condWords.ss_new_evening = (S) => ((S.counters || {}).ss_rc_date | 0) !== stnDate();
  G.cmd.ss_rc_mark = async (args, X) => { X.S.counters = X.S.counters || {}; X.S.counters.ss_rc_date = stnDate(); };
  G.cmdSim.ss_rc_mark = (args, S) => { S.counters = S.counters || {}; S.counters.ss_rc_date = stnDate(); };
  G.cmdSpec.ss_rc_mark = (args, E) => { if (args.length) E("ss_rc_mark takes no arguments"); };
  const timeTerm = () => { if (G.life && G.life.addTimeTerm) G.life.addTimeTerm("ss_new_evening"); };
  timeTerm(); on("boot", timeTerm);

  // ---- the galley (mess hall)
  const gg = Grid(18, 10, "-");
  gg.rect(1, 1, 16, 8, "_");
  for (const x of [3, 4, 8, 9]) gg.set(x, 0, "W");
  gg.set(13, 1, "q"); gg.set(14, 1, "o"); gg.set(15, 1, "u"); gg.set(16, 1, "k");
  gg.hline(13, 16, 3, "K");
  gg.set(1, 1, "z"); gg.set(11, 1, "e");
  for (const [x, y] of [[3, 3], [7, 3], [3, 6], [7, 6], [11, 6]]) gg.rect(x, y, 2, 1, "j");
  gg.set(8, 9, "D");
  const GALLEY = gg.rows();
  const MEALS = "5-8,11-13,17-19,23-1";
  G.maps.ss_galley = {
    name: "Station Galley", music: "south", region: "station", tiles: GALLEY, entry: [8, 8],
    markers: { line: [14, 2], wen: [13, 6], femi_table: [10, 3], window: [3, 1] },
    amb: { any: "hvac:0.6+generator:0.2" },
    npcs: [
      { id: "ss_carpenter", x: 2, y: 3, look: "man2", dir: "right", talk: "ss_carpenter", hour: MEALS, pose: "sit" },
      { id: "ss_fieldasst", x: 9, y: 3, look: "woman2", dir: "left", talk: "ss_fieldasst", hour: MEALS, pose: "sit" },
      { id: "ss_diner3", x: 2, y: 6, look: "scientist", dir: "right", talk: "ss_diner3", hour: "11-13,17-19", pose: "sit" },
      { id: "ss_diner4", x: 9, y: 6, look: "crew", dir: "left", talk: "ss_diner4", hour: "5-8,17-19", pose: "sit" },
    ],
    events: [
      { x: 1, y: 1, on: "act", script: "ss_menu" },
      { x: 11, y: 1, on: "act", script: lore("ss_urn", "The coffee urn. A sign taped to it: IF YOU KILL IT, MAKE MORE. It's half full, which is as full as anyone has ever seen it.") },
      { x: 3, y: 0, on: "act", script: "ss_gwindow" }, { x: 4, y: 0, on: "act", script: "ss_gwindow" }, { x: 8, y: 0, on: "act", script: "ss_gwindow" }, { x: 9, y: 0, on: "act", script: "ss_gwindow" },
      { x: 8, y: 8, on: "step", script: "ss_galley_now", cond: "!ss_galley_seen" },
    ],
    warps: [{ x: 8, y: 9, to: "south_station", x2: 12, y2: 3 }],
  };

  // ---- the core lab
  const lg = Grid(14, 9, "-");
  lg.rect(1, 1, 12, 7, "_");
  lg.rect(1, 1, 4, 1, "k"); lg.rect(8, 1, 3, 1, "k");
  lg.set(1, 4, "E"); lg.set(1, 5, "E");
  lg.rect(6, 4, 2, 1, "K");
  lg.set(6, 8, "D");
  const LAB = lg.rows();
  G.maps.ss_lab = {
    name: "Core Lab", music: "lab", region: "station", tiles: LAB, entry: [6, 7],
    markers: { wen: [6, 3], bench: [11, 5] },
    amb: { any: "hvac:0.8+server:0.2" },
    npcs: [],
    events: [
      { x: 7, y: 4, on: "act", script: "ss_light_table" },
      { x: 2, y: 1, on: "act", script: lore("ss_racks", "Core tubes on racks, each in a silver bag with a depth written on it in marker. The bags on the bottom row say things like 112 M and, under that, 1740s (EST.).") },
      { x: 13, y: 3, on: "act", script: lore("ss_freezer", "The freezer door: MINUS 25. Two parkas on a hook beside it for going in. A sign: IF THE ALARM GOES, IT'S THE DOOR. CLOSE THE DOOR.") },
      { x: 1, y: 4, on: "act", script: lore("ss_ecm", "A conductivity rig: two electrodes on a sled that runs down a fresh-cut face of ice. The trace on the screen is mostly flat, with a few sharp spikes, each one circled.") },
    ],
    warps: [{ x: 6, y: 8, to: "south_station", x2: 28, y2: 2 }],
  };

  // ---- people of the station (station time)
  G.people.ss_femi = { name: "Femi", look: "ss_femi", talk: "ss_femi", sched: [
    { act: 7, hour: "5-20", map: "ss_galley", at: "line", idle: "work", face: "down" },
    { act: 7, hour: "20-22", map: "sx_rec_room", at: [4, 6], face: "up", talk: "ss_femi_movie" },
  ] };
  G.people.ss_wen = { name: "Wen", look: "ss_wen", talk: "ss_wen", sched: [
    { act: 7, hour: "17-19", map: "ss_galley", at: "wen", pose: "sit", face: "left", talk: "ss_wen_meal" },
    { act: 7, hour: "23-24", map: "ss_galley", at: "wen", pose: "sit", face: "left", talk: "ss_wen_meal" },
    { act: 7, hour: "13-17", map: "ss_lab", at: "wen", idle: "work", face: "down" },
    { act: 7, hour: "19-23", map: "ss_lab", at: "wen", idle: "work", face: "down" },
    { act: 7, hour: "0-5", map: "ss_lab", at: "wen", idle: "work", face: "down" },
  ] };
  Object.assign(G.barks, {
    ss_b_femi: { who: "ss_femi", map: "ss_galley", lines: ["Trays on the rack.", "Boots, please."] },
    ss_b_femi_tray: { who: "ss_femi", map: "ss_galley", hour: "17-19", prio: 1, lines: ["Her tray's at five past."] },
    ss_b_wen: { who: "ss_wen", map: "ss_lab", lines: ["Door.", "Shut the door."] },
  });

  Object.assign(G.scripts, {
    ss_galley_door: [["sfx", "door"], ["warp", "ss_galley"]],
    ss_lab_path: [...N("A plank walkway up the slope to a small hut: CORE LAB. KEEP THE DOOR SHUT."), ["sfx", "door"], ["warp", "ss_lab"]],
    ss_galley_now: [
      set("ss_galley_seen"),
      IF("hour>=5&hour<8", [...N("The galley at breakfast. Everybody eating fast and nobody talking yet. Somebody has made the coffee too strong on purpose.")], [
        IF("hour>=11&hour<13", [...N("The galley at lunch. Gloves drying on the radiator and a queue at the soup.")], [
          IF("hour>=17&hour<19", [...N("The galley at dinner. The loudest room on the station, everybody telling everybody else about the wind.")], [
            IF("hour>=23|hour<1", [...N("The galley at midnight. Midrats: the night shift's lunch. Five people and a pan of something fried, and nobody saying much.")],
              [...N("The galley between meals. Chairs up on two of the tables, and the urn ticking to itself.")]),
          ]),
        ]),
      ]),
    ],
    ss_menu: [
      ...N("A whiteboard: BREAKFAST 0530. LUNCH 1100. DINNER 1700. MIDRATS 2330. Under that: SKED 1900 (RADIO). MOVIE 2000 (REC ROOM)."),
      IF("wd:sun", [...N("Today, in the cook's capitals: SOUP. Under it, in somebody else's: AND BREAD. IT'S SUNDAY.")], [...N("Today, in the cook's capitals: SOUP.")]),
    ],
    ss_gwindow: [
      IF("season:winter", [IF("sun:night", [
        ...N("The window is black at {time}, the way it has been since late April. It'll stay black until late August. Taped to the glass, a printout: DAYS TO SUNRISE, the number crossed out and rewritten every morning."),
      ], [...N("Out of the window, the fuel tanks and the hills across the sound, all in a low gray light.")])], [
        IF("season:summer", [IF("sun:day,dusk,dawn", [
          ...N("The sun is in the window at {time}, where it was at midnight and where it'll be at breakfast, going round. Somebody has taped foil over the bottom pane for the night shift."),
        ], [...N("Out of the window, the fuel tanks and the hills across the sound.")])], [
          IF("sun:night", [...N("Dark outside, the ordinary way. The station lights pick out the flagpole and the first of the fuel tanks.")],
            [...N("Out of the window, the hills across the sound, looking closer than they are.")]),
        ]),
      ]),
    ],
    ss_carpenter: [
      IF("hour>=5&hour<8", [IF("wf_winter", [say("Carpenter", "Freshies came in on your plane. There was an orange on my tray. I haven't eaten it. I'm looking at it.")],
        [say("Carpenter", "No freshies since the last flight. If you see a lettuce, tell someone.")])], [
        IF("hour>=23|hour<1", [say("Carpenter", "Midrats. I'm on nights this week. Ask me about the boiler. Nobody else will.")],
          [say("Carpenter", "Soup. I'm not complaining. I'm reporting.")]),
      ]),
    ],
    ss_fieldasst: [
      // W1: April to September everyone here is wintering over; the ship months run spring, summer and autumn
      IF("wf_winter", [say("Field assistant", "I came for the winter. Everybody asks about the dark. The dark's fine. It's the same faces at every meal. Then your lot got off the plane. Sorry if I stare.")], [
        IF("season:winter", [say("Field assistant", "I came for the winter. Everybody asks about the dark. The dark's fine. It's the same nine faces at every meal.")], [
          IF("season:summer", [say("Field assistant", "I sleep with a sock over my eyes. It's been daytime since October.")],
            [IF("season:spring", [say("Field assistant", "First season? From the end of October it doesn't get dark at all. Nobody sleeps right till February.")],
              [say("Field assistant", "Sun goes down, sun comes up. After summer it feels like showing off.")])]),
        ]),
      ]),
    ],
    ss_diner3: [IF("wf_winter", [say("Glaciologist", "The coast station's on the radio at seven. If they say eleven souls, we can all relax. They always say eleven.")],
      [say("Glaciologist", "Camp Two's on the radio at seven. If they say three souls, we can all relax. They always say three.")])],
    ss_diner4: [say("Mechanic's mate", "Dinner, then the movie. You don't have to go. I've never seen anybody not go.")],
    ss_femi: [
      IF("!ss_femi1", [
        set("ss_femi1"),
        say("Femi", "Femi. GA. General assistant: dishes, toilets, flags on the runway, whatever's left. Today it's dishes."),
        say("Femi", "She eats at the radio. I take her tray at five past. If I'm late, she doesn't say anything. I'm never late."),
      ], [IF("hour>=5&hour<8", [say("Femi", "Breakfast till half seven. After that it's whatever's left in the pan, and that's on you.")],
        [say("Femi", "Trays on the rack. Boots off the tables. Those are the rules. There are only two.")])]),
    ],
    ss_femi_movie: [say("Femi", "I'm here for the barn. The rest of it I could take or leave.")],
    ss_wen_meal: [IF("hour>=17&hour<19", [say("Wen", "This is my breakfast. Don't look at it.")], [say("Wen", "Midrats. Then back to the freezer.")])],
    ss_wen: [
      IF("questdone:qss_cores", [say("Wen", "Seven. It's on the bag in your handwriting. If it's wrong, it's yours.")], [
        IF("ss_core_counted", [["call", "ss_core_done"]], [
          IF("quest:qss_cores", [say("Wen", "Section fourteen, on the light table. Count the summers down to my red mark and tell me a number.")], [
            ...N("A woman in a fleece hat and fingerless gloves is bent over a light table. On it, in a plastic tray, is a stick of ice the length of her arm."),
            say("Wen", "Shut the door. Thank you. Wen."),
            say("Orion", "Mercer."),
            say("Wen", "I've counted this section twice and got two numbers. I'd like a third count from somebody who hasn't been awake eleven hours."),
            say("Orion", "Count what?"),
            say("Wen", "Summers. On the light table, summer's the darker band. The top of the section is dated from the one above it. Count down to my red mark."),
            Q("qss_cores", "start", "Wen has counted ice-core section 14 twice and got two numbers. She wants a third count, on the light table."),
          ]),
        ]),
      ]),
    ],
    ss_light_table: [
      IF("quest:qss_cores&!ss_core_counted", [
        ...N("Section fourteen. A metre of ice in a tray, lit from below. Fine bands, darker and lighter, like the edge of a closed book."),
        ...N("At the top, a label: TOP BAND 1999-2000 SUMMER, LOGGED WITH SECTION 13. Halfway down, a red grease-pencil mark."),
        ...N("You count the dark bands down to the mark. Then you count them again, from the mark up. Eight, both ways. You'd sign it."),
        set("ss_core_counted"),
        Q("qss_cores", "step", "Eight summers down to Wen's red mark, counted twice, both ways. That's one of her two numbers."),
      ], [IF("questdone:qss_cores", [...N("Section fourteen, back in its bag. SEVEN, in your handwriting, and PINATUBO in hers.")],
        [...N("A light table with a metre of ice on it in a tray. Bands in the ice, darker and lighter. A red grease-pencil mark halfway down. A note: DO NOT TOUCH. — W.")])]),
    ],
    ss_core_done: [
      say("Orion", "Eight."),
      ...N("She looks at the ceiling and counts back on her fingers."),
      say("Wen", "Eight below 1999-2000 puts the mark in the summer of ninety-one, ninety-two. That's what I got the first time."),
      say("Orion", "What's at the mark?"),
      say("Wen", "Acid. Sulfate. A volcano in the Philippines put it in the stratosphere in June ninety-one. It takes about a year to come down here as snow."),
      say("Wen", "With eight, it got here in six months. It doesn't. That's how I knew one of my counts was wrong. Now it's one of yours too."),
      ...N("She goes to the light table and puts her finger on the label at the top of the tray. TOP BAND 1999-2000 SUMMER, LOGGED WITH SECTION 13."),
      say("Wen", "You counted the top band."),
      say("Orion", "It's a dark band."),
      say("Wen", "It's thirteen's dark band. It's on thirteen's sheet. I did the same thing at hour nine."),
      W(700),
      say("Orion", "Seven."),
      say("Wen", "Seven. And the acid lands a year after the volcano. Pinatubo."),
      ...N("She writes PINATUBO on the bag. Then she holds out the marker, and you write SEVEN under it and your initials after, wrong count and all."),
      give("ss_core_log"), give("hand_warmer", 2),
      Q("qss_cores", "done", "I counted eight, twice, and would have signed for it. Wen found it with a volcano: the top band was logged with the section above. Seven summers, and the acid layer lands in 1992-93, a year after Pinatubo. It was the count that was wrong. Mine too."),
    ],

    // ---- the evening sked, 19:00 in the radio room
    ss_sked: [
      ["ss_rc_mark"], ["counter", "ss_rc", 1],
      IF("count:ss_rc==1", [
        ...N("Nineteen hundred. Halvorsen has the handset in one hand and the log on her knee before the minute turns over."),
        // W1: in winter the field camps are shut and the ship is laid up; the list is two names long
        IF("wf_winter", [
          say("Halvorsen", "Station to all stations, evening sked. Power plant."),
          ["sfx", "static"],
          say("Radio", "Power plant, five by five. Two on shift, all well."),
          say("Halvorsen", "Coast station."),
          say("Radio", "Coast, three by five. Eleven souls, all well. Calm here."),
        ], [
          say("Halvorsen", "Station to all stations, evening sked. Fuel farm."),
          ["sfx", "static"],
          say("Radio", "Fuel farm, five by five. Two souls, all well."),
          say("Halvorsen", "Camp Two."),
          say("Radio", "Camp Two, four by five. Three souls, all well. Wind's getting up."),
          say("Halvorsen", "Moraine camp."),
          say("Radio", "Moraine, three by five. Two souls. All well."),
          say("Halvorsen", "Ship."),
          say("Radio", "Ship, five by five. Fourteen knots, and the passengers have stopped eating."),
        ]),
        ...N("She writes each one down as it comes: time, station, signal, souls, initials."),
        W(900),
        IF("sx_navigator", [
          ...N("Then six. Radio check. The wait. CH 6. NO REPLY. IH."),
        ], [
          ...N("Then she turns the dial one more click, to a channel nobody answered on, and says it once more."),
          say("Halvorsen|tired", "Radio check."),
          ["sfx", "static"], W(1600),
          ...N("She waits. Then she writes a line on its own, and puts the pencil back in the clip."),
        ]),
      ], [IF("count:ss_rc==2", [
        IF("wf_winter", [...N("Nineteen hundred again. The same short list in the same order, and both answer: the power plant, the station down the coast.")],
          [...N("Nineteen hundred again. The same list in the same order, and everyone answers: the fuel farm, Camp Two, the moraine, the ship.")]),
        ...N("Then the extra channel. Radio check. The wait, exactly as long as the last time."),
        say("Halvorsen", "You were here for the last one."),
        say("Orion", "I was."),
        W(700),
        say("Halvorsen", "My hands are cold. Write it."),
        ...N("She hands you the pencil. You write the time, and then what's written on every line above it, in your own handwriting: CH 6. NO REPLY."),
        ...N("She takes the pencil back and puts IH after it."),
      ], [...N("The evening sked. Everyone answers but six. She writes it down.")])]),
    ],
    ss_radio_log: [
      ...N("The log, on its nail by the radio. One pencil line per check, IH all the way down."),
      IF("hour>=19", [...N("Tonight's nineteen hundred is there with the rest of the evening sked. Under it, on its own line, the extra channel.")], [
        IF("hour<5", [...N("Last night's nineteen hundred is the longest entry on the page. Under it, on its own line, the extra channel.")],
          [...N("Today's page is half full. In the margin, already written in for later: 1900 SKED.")]),
      ]),
      IF("count:ss_rc>=2", [...N("One line in the log is in your handwriting.")]),
    ],

    // C11, watched twice: sx_c11 plays unchanged, then this
    ss_c11_twice: [
      ["call", "sx_c11"],
      W(900),
      ...N("You take out the hand log and write it down the way she writes hers."),
      ...N("{time}. RADIO CHECK. REPLY. OM."),
    ],
  });

  if (G.maps.south_station) {
    addEventAt("south_station", { x: 11, y: 3, on: "act", script: "ss_galley_door" });
    addEventAt("south_station", { x: 29, y: 2, on: "act", script: "ss_lab_path" });
    addEventAt("south_station", { x: 3, y: 1, on: "act", script: "ss_radio_log" });
    for (const [x, y] of [[3, 2], [4, 3], [5, 2], [5, 3]]) addEventAt("south_station", { x, y, on: "step", script: "ss_sked", cond: "hour>=19&hour<20&ss_new_evening" });
    // Femi's tray on the radio bench at meal hours, five past
    addProps("south_station", [{ x: 2, y: 2, t: "steam", cond: "hour>=17&hour<19" }, { x: 2, y: 2, t: "cup", cond: "hour>=5&hour<8" },
      { x: 11, y: 2, t: "porchlight", light: "ss_galley_lamp" }, { x: 28, y: 1, t: "flag" }]);
    (G.maps.south_station.lights = G.maps.south_station.lights || []).push({ id: "ss_galley_lamp", x: 12, y: 3, r: 36, color: "#ffc070" });
  }
  if (G.maps.south_traverse) {
    const ev = (G.maps.south_traverse.events = G.maps.south_traverse.events || []);
    for (const [x, y] of [[30, 10], [30, 11], [31, 12], [32, 12], [31, 26], [32, 26]])
      ev.unshift({ x, y, on: "step", script: "ss_c11_twice", cond: "sx_navigator&!sx_c11&!south_sats_gone&count:ss_rc>=2" });
  }
})(window.GAME);

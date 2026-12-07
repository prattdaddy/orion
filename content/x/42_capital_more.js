// ORION Retro expansion, R3: Washington (content/x/42_capital_more.js). Prefix dw_.
// Design: Design/EXPANSION.md §3.3 (maps), §4.4 L22 "Stand right", §5, §6 row R3, §8 (owner decisions: the real clock,
// the real sun at DC's real coordinates, Arden's time zone; the Metro arrival interlude is approved for the required route).
//
// MAPS   dw_metro     Archives station: the mezzanine, the street escalators, the fare gates, the platform.
//        dw_mall      The National Mall: Smithsonian station, two museum doors with real hours, the Monument and its
//                     flags, the reflecting pool, the protest table, a school group, joggers at dawn and dusk.
//        dw_yard      A fictional naval museum in an old factory hall at the Navy Yard (open 10:00-17:00). The polar case,
//                     the photo wall, the time-service case, the shop counter, the bench that faces the door.
//        dw_grace     Grace Pak's rowhouse kitchen on Capitol Hill. Kicker the cat; back issues on every chair.
//        dw_ballroom  Ballroom B at the symposium hotel (from dc_hotel's lobby, east doors). Sessions 9-12 and 13-17.
// HOW YOU GET AROUND  dc_city's Metro entrance (SW corner, 3,13) -> dw_metro. The platform rides to Smithsonian (dw_mall),
//        Navy Yard (dw_yard, if the museum is open) and Eastern Market (dw_grace, once A3 sets nr_grace_invited).
//        Metrorail keeps its real hours: Mon-Thu 5:00-24:00, Fri 5:00-02:00, Sat 6:00-02:00, Sun 6:00-24:00. When it's
//        shut you can still walk between the square and the Mall, and every map's exit still gets you home.
// THE INTERLUDE (required route, Act III only, short): arriving on dc_city from the world map (the entry tile 1,6, before
//        dc_arrive) -> you park, take the garage stairwell, which only goes down, come out in the station and ride the
//        street escalator up (L22). The landing tile 3,12 on dc_city then runs abroad.js's dc_arrive unchanged. If the
//        station is shut, the interlude is two lines and dc_arrive runs where you stand. No act trigger, key line or
//        existing script is touched; the act chain is unchanged.
// QUESTS qdw_minute "A Minute Is a Minute" (Arthur's sign; the time case at the Navy Yard museum)
//        qdw_white  "They Ran Out of White" (Ruby's worksheet; the Monument's line, measured)
// PUSHES (add-only, helpers): dc_city (interlude step 1,6; landing guard 3,12; Metro entrance 3,13; Arthur and Joan at
//        lunch), dc_hotel (ballroom doors 25,8), dc_garage (the METRO stairwell 0,4). G.places entries for my maps.
// FLAGS set here: dw_* only. Reads: dc_arrived (abroad.js), questdone:qdc_two_sources (40_capital, Grace's line),
//        nr_grace_invited (A3, not landed yet: the one expected "read but never set" warning).
//
// SPOTS FOR ARC PACKAGES (markers; all walkable floor):
//   A2 Elise, dw_ballroom: el_podium [12,2] (behind the lectern at 12,3; face down)   el_mic [12,5] (the aisle mic is 11,5)
//        el_elise [13,7] (aisle seat; her chair is 14,6, sit with nudge [8,-6] or pose at it)   el_orion [12,7] (chair 11,6)
//        el_back [6,11] (standing room by the coffee)   el_door [12,12]   (sessions 9-12, 13-17 daily: dw_session people)
//   A3 Nadia, dw_grace: nr_table [7,6] (beside the table, jjj at 6-8,4-5)   nr_grace [5,5] (stool 4,5)   nr_nadia [9,5] (stool 8,5)
//        nr_orion [7,6]   nr_fax [11,3] (stand here; the fax machine is 11,2)   nr_window [9,2]   nr_door [7,9]
//        Getting in: set nr_grace_invited and the Eastern Market ride appears on the platform; or call dw_ride_grace.
//        The cat is dw_cat (asleep at night). Grace has no body here; A3 brings her as a scene npc.
//   A4 Cal, dw_yard: cr_case [4,4] (in front of the polar case, face up; parka 2-3,3, tray 5,3, cruise book 7,3)
//        cr_photos [5,2] (the photo wall is row 1, x 1-9)   cr_shop [23,11] (postcard rack 24,10; counter 19-22,10)
//        cr_bench [13,11] (the bench 12-14,10 faces the door; sit with nudge [0,-6])   cr_door [13,12]   time [13,5]
//        Museum hours 10:00-17:00 every day (the Navy Yard ride says so when it's shut). Docent: dw_docent.
//        Getting in: the Navy Yard ride on the platform, or call dw_ride_yard.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "talks", "hooks", "places"]) G[k] = G[k] || {};
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);

  // ===========================================================================
  // Helpers
  // ===========================================================================
  const solid = (ch) => (G.tiles[ch] || [0, 1])[1];
  const taken = (m, x, y) => [].concat(m.npcs || [], m.events || [], m.warps || []).some((o) => o.x === x && o.y === y);
  // exact placement on someone else's map: the tile must be free of every other package's objects
  function addEventAt(mapId, e) {
    const m = G.maps[mapId]; if (!m) return;
    const ch = (m.tiles[e.y] || "")[e.x];
    if (ch == null) throw new Error(`42_capital_more: ${mapId} ${e.x},${e.y} is off the map`);
    if (e.on === "step" && solid(ch)) throw new Error(`42_capital_more: step tile ${mapId} ${e.x},${e.y} is solid`);
    if ([].concat(m.npcs || [], m.warps || []).some((o) => o.x === e.x && o.y === e.y) || (m.events || []).some((o) => o.x === e.x && o.y === e.y && !/^dw_/.test(o.script)))
      throw new Error(`42_capital_more: ${mapId} ${e.x},${e.y} is taken`);
    (m.events = m.events || []).push(e);
  }
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      hline(x0, x1, y, c) { for (let x = x0; x <= x1; x++) this.set(x, y, c); },
      vline(x, y0, y1, c) { for (let y = y0; y <= y1; y++) this.set(x, y, c); },
      row(y, x, s) { for (let i = 0; i < s.length; i++) this.set(x + i, y, s[i]); },
      at(x, y) { return g[y][x]; },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const say = (who, t) => ["say", who, t];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (opts, prompt) => ["choice", prompt || null, opts];
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const W = (ms) => ["wait", ms || 900];
  const Q = (id, op, line) => (line ? ["quest", id, op, line] : ["quest", id, op]);
  const sc = (o) => Object.assign(G.scripts, o);
  const lore = (id, lines) => { G.scripts[id] = lines.map((l) => (typeof l === "string" ? ["say", null, l] : l)); return id; };
  const WK = "mon,tue,wed,thu,fri";
  // Metrorail's real hours. Weekdays from 5; weekends from 6; Friday and Saturday nights run to 2 a.m.
  const RAIL = (open, shut) => IF("wd:mon,tue,wed,thu,fri", [IF("hour>=5", open, shut)], [IF("hour>=6|hour<2", open, shut)]);
  const railOpen = (c) => (c.wd === "sat" || c.wd === "sun" ? c.h >= 6 || c.h < 2 : c.h >= 5);
  const MUSEUM = "minute>=600&minute<1050";   // Smithsonian: 10:00 to 5:30
  const YARD_OPEN = "hour>=10&hour<17";        // the Navy Yard museum: 10 to 5
  const BUSY = (yes, no) => IF("wd:sat,sun", [IF("hour>=10&hour<20", yes, no)], [IF("hour>=6&hour<20", yes, no)]);
  const HOME = ["warp", "dc_city", 3, 12];    // the top of the Archives escalator, on the square

  // ===========================================================================
  // Looks, portraits, items, quests
  // ===========================================================================
  Object.assign(G.looks, {
    dw_bern: { hair: "#3a2a22", skin: "#8a5a3e", shirt: "#3a3f6a", pants: "#2a2a30", style: "bun", acc: ["glasses"] },
    dw_luis: { hair: "#1a1410", skin: "#c99572", shirt: "#3a3f6a", pants: "#2a2a30", style: "short" },
    dw_sax: { hair: "#1a1a1a", skin: "#6a4430", shirt: "#7a2a3a", pants: "#2a2a34", style: "cap" },
    dw_arthur: { hair: "#d8d4cc", skin: "#efc8a8", shirt: "#4a6a8a", pants: "#5a5040", style: "bald", acc: ["glasses"] },
    dw_joan: { hair: "#9a8a7a", skin: "#e8bf98", shirt: "#3a6a3a", pants: "#3a3a4a", style: "bun" },
    dw_ranger: { hair: "#5a3a20", skin: "#d8a888", shirt: "#8a7a4a", pants: "#3a4a2a", style: "uniform" },
    dw_docent: { hair: "#c8c8c8", skin: "#7a5038", shirt: "#1e2a4a", pants: "#1e2430", style: "cap" },
    dw_suit: { hair: "#2a1a10", skin: "#c8946a", shirt: "#2a2e3a", pants: "#2a2e3a", style: "long" },
    dw_suit2: { hair: "#6a5a4a", skin: "#f0caa8", shirt: "#4a4a52", pants: "#2a2a30", style: "short" },
    dw_tourist: { hair: "#c8a060", skin: "#f3d2b6", shirt: "#e07a20", pants: "#4a5a7a", style: "cap" },
    dw_nurse: { hair: "#1a1410", skin: "#9a6848", shirt: "#5aa0a0", pants: "#5aa0a0", style: "bun" },
    dw_cleaner: { hair: "#4a4a4a", skin: "#d9a982", shirt: "#e0a020", pants: "#2a3a4a", style: "cap" },
    dw_ruby: { hair: "#1a1410", skin: "#8a5a3e", shirt: "#f0d040", pants: "#3a4a8a", style: "long", small: true },
    dw_kid: { hair: "#c8a060", skin: "#f0caa8", shirt: "#f0d040", pants: "#4a4a52", style: "short", small: true },
    dw_kid2: { hair: "#2a1a10", skin: "#c99572", shirt: "#f0d040", pants: "#2a2a30", style: "hood", small: true },
    dw_albright: { hair: "#5a4a3a", skin: "#e8bf98", shirt: "#f0d040", pants: "#3a3a40", style: "beard" },
    dw_dad: { hair: "#1a1410", skin: "#7a4a2e", shirt: "#3a6a8a", pants: "#2a2a30", style: "short" },
    dw_jogger: { hair: "#2a1a10", skin: "#c99572", shirt: "#30a070", pants: "#202020", style: "long" },
    dw_cat: { hair: "#7a7a80", skin: "#7a7a80", shirt: "#7a7a80", pants: "#7a7a80", style: "bald", small: true },
    dw_chair: { hair: "#a8a8a8", skin: "#efc8a8", shirt: "#5a3a5a", pants: "#2a2a30", style: "bun", acc: ["glasses"] },
    dw_av: { hair: "#1a1a1a", skin: "#b9805a", shirt: "#1f1f24", pants: "#1f1f24", style: "short" },
    dw_crew: { hair: "#3a2a1a", skin: "#d8a888", shirt: "#e8e8e0", pants: "#1f1f24", style: "short" },
  });
  for (const [n, l] of [["Bern", "dw_bern"], ["Luis", "dw_luis"], ["Dez", "dw_sax"], ["Arthur", "dw_arthur"], ["Joan", "dw_joan"], ["Ranger", "dw_ranger"],
    ["Dorsey", "dw_docent"], ["Commuter", "dw_suit"], ["Ruby", "dw_ruby"], ["Mr. Albright", "dw_albright"], ["Ruby's dad", "dw_dad"], ["Session chair", "dw_chair"], ["AV", "dw_av"]])
    if (!G.portraits[n]) G.portraits[n] = l;

  Object.assign(G.items, {
    dw_smartrip: { name: "SmarTrip Card", kind: "key", desc: "A Metro fare card from the machine at Archives. It proves you rode the Metro. The balance is between you and the fare gates." },
    dw_button: { name: "Noon at One Button", kind: "charm", stats: { wit: 3, spd: 2 }, price: 0, desc: "Arthur had a box made for the old sign. It was off by a long way. He gave you one after he fixed the sign." },
    dw_sticker: { name: "Junior Ranger Sticker", kind: "charm", stats: { wit: 2, def: 2 }, price: 0, desc: "Ruby had two. She said you'd earned one, give or take." },
  });
  Object.assign(G.quests, {
    qdw_minute: { name: "A Minute Is a Minute", region: "Washington", giver: "Arthur Pell",
      desc: "A retired earth-science teacher's sign says that without the leap second, noon will be at one o'clock. He doesn't know when.", reward: "Noon at One Button" },
    qdw_white: { name: "They Ran Out of White", region: "Washington", giver: "Ruby",
      desc: "A fourth-grader's worksheet: why is the Washington Monument two colors, and how high is the line?", reward: "Junior Ranger Sticker" },
  });

  // ===========================================================================
  // MAP: dw_metro, Archives station (32 x 19)
  // ===========================================================================
  const mg = Grid(32, 19, "-");
  mg.rect(1, 2, 30, 5, "t");                        // the mezzanine (outside the fare gates)
  for (let y = 1; y <= 5; y++) { mg.set(13, y, "K"); mg.set(14, y, "X"); mg.set(15, y, "X"); mg.set(16, y, "K"); mg.set(17, y, "X"); mg.set(18, y, "K"); }
  mg.set(17, 5, "K");                               // escalator 3: out of service, a barrier across the bottom (drawn below)
  mg.set(3, 1, "D");                                // the stairwell from the garage
  mg.set(6, 2, "z"); mg.set(7, 2, "z");             // the system map
  for (let x = 24; x <= 27; x++) mg.set(x, 2, "!"); // fare machines
  mg.hline(1, 30, 7, "-");                          // the fare gate line
  for (const [x, c] of [[5, "E"], [6, "E"], [7, "t"], [8, "E"], [9, "t"], [10, "E"], [11, "t"], [12, "K"], [13, "K"]]) mg.set(x, 7, c);
  mg.rect(1, 8, 30, 2, "t");                        // inside the gates
  mg.rect(6, 10, 2, 2, "X"); mg.rect(24, 10, 2, 2, "X"); // stairs down to the platform
  mg.rect(1, 12, 30, 4, "t");                       // the platform
  for (const [x, y, c] of [[9, 13, "P"], [10, 13, "P"], [20, 13, "P"], [21, 13, "P"], [15, 13, "a"], [2, 12, "p"], [29, 12, "p"]]) mg.set(x, y, c);
  mg.rect(0, 16, 32, 2, "V");                       // the trackbed, open at both ends into the tunnel
  G.maps.dw_metro = {
    name: "Archives Station", music: "dc", tiles: mg.rows(), entry: [15, 6],
    markers: { garage: [3, 2], street: [15, 6], kiosk: [12, 8], busk: [21, 4], platform: [15, 14], gates: [9, 6], pylon: [15, 14] },
    amb: { any: "hvac:0.6", early: "hvac:0.6+market:0.2", morning: "hvac:0.6+market:0.3", afternoon: "hvac:0.6+market:0.15", evening: "hvac:0.6+market:0.3", late: "hvac:0.4" },
    npcs: [
      // the morning and evening crush (weekdays)
      { id: "dw_c1", x: 19, y: 14, look: "dw_suit", dir: "down", talk: "dw_commuter", wd: WK, hour: "7-10,16-19" },
      { id: "dw_c2", x: 23, y: 14, look: "dw_suit2", dir: "down", talk: "dw_commuter", wd: WK, hour: "7-10,16-19" },
      { id: "dw_c3", x: 12, y: 14, look: "woman1", dir: "down", talk: "dw_commuter", wd: WK, hour: "7-10,16-19", idle: "phone" },
      { id: "dw_c4", x: 26, y: 14, look: "agent", dir: "down", talk: "dw_commuter", wd: WK, hour: "7-10,16-19" },
      { id: "dw_c5", x: 21, y: 9, look: "clerk", dir: "left", talk: "dw_commuter", wd: WK, hour: "7-10,16-19" },
      { id: "dw_c6", x: 4, y: 5, look: "man2", dir: "right", talk: "dw_commuter", wd: WK, hour: "7-10,16-19", idle: "pace:4" },
      { id: "dw_c7", x: 17, y: 14, look: "woman3", dir: "down", talk: "dw_commuter", wd: WK, hour: "7-9,17-18" },
      // daytime visitors
      { id: "dw_t1", x: 8, y: 14, look: "dw_tourist", dir: "right", talk: "dw_tourist_m", hour: "10-17" },
      // late
      { id: "dw_sleeper", x: 20, y: 14, look: "man1", dir: "down", talk: "dw_sleeper", sleepTalk: "dw_sleeper", hour: "21-24", asleep: { hour: "21-24" }, pose: "sleep", nudge: [8, -13] },
      { id: "dw_cleaner", x: 4, y: 14, look: "dw_cleaner", dir: "right", talk: "dw_cleaner", hour: "22-24", idle: "sweep" },
      { id: "dw_nurse", x: 27, y: 14, look: "dw_nurse", dir: "down", talk: "dw_nurse", hour: "21-24" },
    ],
    events: [
      // L22: the bottom of the street escalator, once
      { x: 14, y: 5, on: "step", script: "dw_l22", cond: "!dw_l22" },
      { x: 15, y: 5, on: "step", script: "dw_l22", cond: "!dw_l22" },
      // the fare gates: a card, once
      { x: 7, y: 7, on: "step", script: "dw_fare", cond: "!dw_card" }, { x: 9, y: 7, on: "step", script: "dw_fare", cond: "!dw_card" },
      { x: 11, y: 7, on: "step", script: "dw_fare", cond: "!dw_card" },
      { x: 17, y: 5, on: "act", script: lore("dw_m_esc3", ["Escalator 3. A yellow barrier across the bottom step and a laminated sign: OUT OF SERVICE. WE ARE IMPROVING YOUR STATION.", "The sign has been here long enough to have a coffee ring on it."]) },
      { x: 6, y: 2, on: "act", script: "dw_m_map" }, { x: 7, y: 2, on: "act", script: "dw_m_map" },
      { x: 24, y: 2, on: "act", script: "dw_m_fares" }, { x: 25, y: 2, on: "act", script: "dw_m_fares" }, { x: 26, y: 2, on: "act", script: "dw_m_fares" }, { x: 27, y: 2, on: "act", script: "dw_m_fares" },
      { x: 15, y: 13, on: "act", script: "dw_m_board" },
      ...Array.from({ length: 28 }, (_, i) => ({ x: i + 2, y: 15, on: "act", script: "dw_platform" })),
    ],
    warps: [
      { x: 14, y: 1, to: "dc_city", x2: 3, y2: 12 }, { x: 15, y: 1, to: "dc_city", x2: 3, y2: 12 },
      { x: 3, y: 1, to: "dc_garage", x2: 1, y2: 4, cond: "dc_arrived", locked: "dw_garage_back" },
    ],
  };

  // ===========================================================================
  // MAP: dw_mall, the National Mall (64 x 24)
  // ===========================================================================
  const ml = Grid(64, 24, ".");
  ml.hline(0, 63, 0, "T"); ml.hline(0, 63, 23, "T"); ml.vline(0, 0, 23, "T");
  // north: two museum fronts on Madison Drive (the roof rows, then a row of columns, then the doors)
  function front(x0, w, door) {
    ml.rect(x0, 1, w, 2, "R");
    for (let i = 0; i < w; i++) { ml.set(x0 + i, 3, i === 0 || i === w - 1 ? "#" : i % 2 ? "a" : "W"); ml.set(x0 + i, 4, "#"); }
    ml.set(x0 + door, 3, "a"); ml.set(x0 + door - 1, 3, "a"); ml.set(x0 + door + 1, 3, "a");
    ml.set(x0 + door, 4, "D");
    return [x0 + door, 4];
  }
  const dHistory = front(22, 11, 5), dNatural = front(39, 15, 7);
  ml.hline(20, 63, 5, '"'); ml.hline(20, 63, 6, "="); ml.hline(20, 63, 7, '"');
  for (const x of [21, 25, 31, 36, 41, 50, 56, 61]) ml.set(x, 5, "L");
  // the gravel walks and the elms
  ml.hline(1, 63, 8, ":"); ml.hline(1, 63, 16, ":");
  for (let x = 2; x <= 62; x += 3) { if (x < 9 || x > 18) { ml.set(x, 9, "T"); ml.set(x, 15, "T"); } }
  // south: Jefferson Drive, then the Smithsonian station on the south lawn
  ml.hline(20, 63, 17, '"'); ml.hline(20, 63, 18, "="); ml.hline(20, 63, 19, '"');
  for (const x of [23, 33, 43, 53, 60]) ml.set(x, 17, "L");
  ml.set(35, 18, "C"); ml.set(36, 18, "C");          // a food truck at the curb
  for (let x = 21; x <= 62; x += 4) if (x !== 45 && x !== 49) ml.set(x, 21, "T");
  for (const [x, y] of [[40, 20], [52, 20], [56, 22], [28, 22]]) ml.set(x, y, "b");
  // the reflecting pool, at the west end between the elms
  ml.rect(1, 11, 8, 3, "~"); ml.hline(1, 8, 10, '"'); ml.hline(1, 8, 14, '"');
  for (const [x, y] of [[2, 15], [5, 15], [8, 15], [2, 9], [5, 9], [8, 9]]) ml.set(x, y, "T");
  ml.set(4, 17, "b"); ml.set(7, 17, "b"); ml.set(3, 7, "b");
  // the Monument on its knoll: a stone plaza, the shaft (drawn tall by the hook below), the lodge to the south
  for (let y = 9; y <= 15; y++) for (let x = 10; x <= 17; x++) if (Math.hypot(x - 13.5, y - 12) <= 2.3) ml.set(x, y, "t");
  ml.set(13, 12, "a"); ml.set(14, 12, "a");
  ml.rect(16, 18, 4, 1, "R"); ml.row(19, 16, "#WW#"); ml.row(20, 16, "#D##");
  for (let y = 1; y <= 7; y++) for (let x = 1; x <= 19; x++) if ((x * 7 + y * 3) % 5 === 0 && y !== 7) ml.set(x, y, "T");
  ml.hline(1, 19, 7, ":"); ml.vline(19, 7, 8, ":");
  ml.set(63, 5, '"'); ml.set(63, 6, "="); ml.set(63, 7, '"');
  for (let y = 0; y <= 23; y++) if (y < 5 || y > 7) ml.set(63, y, "T");
  const FLAGS = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = Math.round(13.5 + Math.cos(a) * 3.6), y = Math.round(12 + Math.sin(a) * 3.1); if (ml.at(x, y) !== "a" && !FLAGS.some(([fx, fy]) => fx === x && fy === y)) FLAGS.push([x, y]); }
  G.maps.dw_mall = {
    name: "The National Mall", music: "city", tiles: ml.rows(), entry: [46, 19],
    markers: { metro: [46, 19], walk: [61, 6], table: [30, 12], table2: [31, 12], busk: [44, 19], lodge: [18, 21], monument: [13, 14], pool: [5, 14], school: [20, 12] },
    amb: { early: "birds:0.5+traffic:0.3", morning: "birds:0.4+traffic:0.4", afternoon: "traffic:0.4+market:0.2", evening: "traffic:0.35", night: "traffic:0.2+crickets:0.2", late: "quiet" },
    props: FLAGS.map(([x, y]) => ({ x, y, t: "flag" })).concat([{ x: 35, y: 17, t: "steam", cond: "hour>=10&hour<18" }]),
    lights: [{ id: "dw_shaft", x: 13, y: 12, r: 70, color: "#fff2d0" }, { id: "dw_lodge", x: 17, y: 21, r: 30 }],
    npcs: [
      // Ruby's class, weekdays (an out-of-town bus, in before seven); Ruby and her dad on Saturday mornings
      { id: "dw_ruby", x: 19, y: 12, look: "dw_ruby", dir: "left", talk: "dw_ruby", wd: WK, hour: "7-14" },
      { id: "dw_albright", x: 20, y: 11, look: "dw_albright", dir: "left", talk: "dw_albright", wd: WK, hour: "7-14" },
      { id: "dw_kid_a", x: 21, y: 13, look: "dw_kid", dir: "left", talk: "dw_kids", wd: WK, hour: "7-14", idle: "wander:1" },
      { id: "dw_kid_b", x: 19, y: 14, look: "dw_kid2", dir: "up", talk: "dw_kids", wd: WK, hour: "7-14", idle: "wander:1" },
      { id: "dw_kid_c", x: 22, y: 11, look: "dw_kid", dir: "left", talk: "dw_kids", wd: WK, hour: "7-14" },
      { id: "dw_ruby_sat", x: 19, y: 12, look: "dw_ruby", dir: "left", talk: "dw_ruby", wd: "sat", hour: "10-14" },
      { id: "dw_dad", x: 20, y: 13, look: "dw_dad", dir: "left", talk: "dw_dad", wd: "sat", hour: "10-14" },
      // the Mall's day
      { id: "dw_truck", x: 36, y: 19, look: "man2", dir: "down", talk: "dw_truck", hour: "10-18" },
      { id: "dw_pair", x: 46, y: 6, look: "dw_tourist", dir: "down", talk: "dw_pair", hour: "10-17" },
      { id: "dw_jog1", x: 24, y: 16, look: "dw_jogger", dir: "right", talk: "dw_jog", hour: "6-8,17-20", weather: "!storm,snow,sleet,blizzard", idle: "loop:R26L26" },
      { id: "dw_jog2", x: 50, y: 8, look: "pp_jogger", dir: "left", talk: "dw_jog", hour: "6-8,17-20", weather: "!storm,snow,sleet,blizzard", idle: "loop:L28R28" },
      { id: "dw_bench_pair", x: 4, y: 16, look: "woman3", dir: "up", talk: "dw_pool_pair", hour: "20-24", weather: "!rain,storm,snow,sleet,drizzle,blizzard" },
    ],
    events: [
      { x: 46, y: 20, on: "act", script: "dw_mall_metro" }, { x: 47, y: 20, on: "act", script: "dw_mall_metro" },
      { x: 63, y: 5, on: "step", script: "dw_walk_square" }, { x: 63, y: 6, on: "step", script: "dw_walk_square" }, { x: 63, y: 7, on: "step", script: "dw_walk_square" },
      { x: dNatural[0], y: dNatural[1], on: "act", script: "dw_natural" },
      { x: dHistory[0], y: dHistory[1], on: "act", script: "dw_history" },
      { x: 13, y: 12, on: "act", script: "dw_monument" }, { x: 14, y: 12, on: "act", script: "dw_monument" },
      { x: 17, y: 20, on: "act", script: "dw_m_plaque" },
      { x: 5, y: 10, on: "act", script: lore("dw_m_pool", ["The reflecting pool. The trees on both sides are upside down in it, and so is a jogger, and a man feeding ducks against the rules on a sign he's standing next to."]) },
      { x: 30, y: 11, on: "act", script: "dw_table" }, { x: 31, y: 11, on: "act", script: "dw_table" },
    ],
    warps: [
      { x: dNatural[0], y: dNatural[1], to: "dc_archive_hall", cond: "act>=99", locked: "dw_natural" },
      { x: dHistory[0], y: dHistory[1], to: "dc_archive_hall", cond: "act>=99", locked: "dw_history" },
      { x: 17, y: 20, to: "dc_archive_hall", cond: "act>=99", locked: "dw_m_plaque" },
    ],
  };

  // ===========================================================================
  // MAP: dw_yard, the naval museum at the Navy Yard (28 x 14)
  // ===========================================================================
  const yd = Grid(28, 14, "-");
  yd.rect(1, 1, 26, 12, "t");
  yd.hline(1, 9, 1, "z");                                         // the photo wall
  for (let x = 12; x <= 26; x++) yd.set(x, 1, x % 3 === 0 ? "-" : "W"); // windows on the river
  yd.hline(2, 3, 3, "K"); yd.set(5, 3, "K"); yd.set(7, 3, "K");   // the polar case: parka, tray, cruise book
  yd.vline(10, 2, 5, "-");                                        // the alcove's partition
  yd.hline(13, 14, 4, "K");                                       // the time-service case
  yd.set(18, 3, "a");                                             // a ship's bell on a post
  yd.hline(12, 15, 7, "j");                                       // the model destroyer
  yd.hline(21, 25, 4, "k"); yd.hline(21, 25, 6, "k");             // shop shelves
  yd.hline(19, 22, 10, "K"); yd.set(24, 10, "z");                 // the desk and counter; the postcard rack
  yd.hline(12, 14, 10, "P");                                      // the bench that faces the door
  yd.set(1, 12, "p"); yd.set(26, 12, "p"); yd.set(1, 7, "p");
  yd.set(13, 13, "D");
  G.maps.dw_yard = {
    name: "Navy Yard Museum", music: "old", tiles: yd.rows(), entry: [13, 12],
    markers: { door: [13, 12], desk: [20, 11], time: [13, 5], cr_case: [4, 4], cr_photos: [5, 2], cr_shop: [23, 11], cr_bench: [13, 11], cr_door: [13, 12] },
    amb: "hvac:0.4",
    npcs: [
      { id: "dw_y_vis", x: 16, y: 8, look: "woman3", dir: "up", talk: "dw_y_vis", hour: "10-17" },
    ],
    events: [
      { x: 13, y: 12, on: "step", script: "dw_yard_in", cond: "!dw_yard_seen" },
      { x: 13, y: 13, on: "step", script: "dw_yard_leave" },
      { x: 2, y: 3, on: "act", script: "dw_y_parka" }, { x: 3, y: 3, on: "act", script: "dw_y_parka" },
      { x: 5, y: 3, on: "act", script: "dw_y_tray" }, { x: 7, y: 3, on: "act", script: "dw_y_book" },
      ...Array.from({ length: 9 }, (_, i) => ({ x: i + 1, y: 1, on: "act", script: "dw_y_photos" })),
      { x: 13, y: 4, on: "act", script: "dw_y_time" }, { x: 14, y: 4, on: "act", script: "dw_y_time" },
      { x: 18, y: 3, on: "act", script: lore("dw_y_bell", ["A ship's bell on a post, polished bright at exactly the height people can reach. A card: PLEASE DO NOT RING THE BELL.", "Under the card, in pencil, very small: (we know)"]) },
      { x: 13, y: 7, on: "act", script: "dw_y_model" }, { x: 14, y: 7, on: "act", script: "dw_y_model" },
      { x: 24, y: 10, on: "act", script: lore("dw_y_cards", ["A wire rack of postcards, fifty cents each. Ships, mostly: gray ones, under way, from the air. Under the rack, a box of more postcards of the same ships."]) },
      ...[13, 16, 19, 22, 25].map((x) => ({ x, y: 1, on: "act", script: "dw_y_river" })),
    ],
    warps: [],
  };

  // ===========================================================================
  // MAP: dw_grace, Grace Pak's kitchen (16 x 11)
  // ===========================================================================
  const gk = Grid(16, 11, "-");
  gk.rect(1, 1, 14, 9, "_");
  gk.row(1, 1, "qu_oo_k_W_W_(");                    // fridge, sink, stove, shelf, windows, radio
  gk.set(11, 2, "E");                               // the fax machine on its side table
  gk.rect(6, 4, 3, 2, "j"); gk.set(4, 5, "&"); gk.set(8, 5, "&"); gk.set(5, 4, "&"); gk.set(9, 4, "&");
  gk.set(1, 7, "h"); gk.set(2, 7, "h"); gk.set(1, 8, "r"); gk.set(2, 8, "r"); gk.set(3, 8, "r");
  gk.set(13, 7, "p"); gk.set(13, 8, "v"); gk.set(14, 3, "k"); gk.set(14, 4, "k");
  gk.set(7, 10, "D");
  // the table is 6-8,4-5; the stool at 5,4 sits at its west end, so the table's west column is 6
  G.maps.dw_grace = {
    name: "Grace's Kitchen", music: "home", tiles: gk.rows(), entry: [7, 9],
    markers: { door: [7, 9], nr_table: [7, 6], nr_grace: [5, 5], nr_nadia: [9, 5], nr_orion: [7, 6], nr_fax: [11, 3], nr_window: [9, 2], nr_door: [7, 9], nr_cat: [3, 5] },
    amb: { any: "hum60:0.25" },
    props: [{ x: 4, y: 5, t: "newspaper" }, { x: 8, y: 5, t: "newspaper" }, { x: 5, y: 4, t: "newspaper" }, { x: 9, y: 4, t: "newspaper" }, { x: 7, y: 4, t: "coffee" }],
    lights: [{ id: "dw_lamp", x: 7, y: 5, r: 46, color: "#ffc070" }],
    npcs: [
      { id: "dw_cat", x: 3, y: 5, look: "dw_cat", dir: "down", talk: "dw_cat", sleepTalk: "dw_cat_zzz", asleep: { hour: "23-7" }, idle: "wander:2" },
    ],
    events: [
      { x: 7, y: 10, on: "step", script: "dw_grace_leave" },
      { x: 11, y: 2, on: "act", script: lore("dw_g_fax", ["A fax machine on its own little table, plugged in, with a dust cover over it. The paper tray is full. Somebody still expects a fax."]) },
      { x: 4, y: 5, on: "act", script: "dw_g_chairs" }, { x: 8, y: 5, on: "act", script: "dw_g_chairs" }, { x: 5, y: 4, on: "act", script: "dw_g_chairs" }, { x: 9, y: 4, on: "act", script: "dw_g_chairs" },
      { x: 14, y: 3, on: "act", script: "dw_g_cork" }, { x: 14, y: 4, on: "act", script: "dw_g_cork" },
      { x: 13, y: 1, on: "act", script: lore("dw_g_radio", ["The kitchen radio, on the news station, low. Grace leaves it on for the cat. The cat has opinions about the traffic reports."]) },
      { x: 9, y: 1, on: "act", script: "dw_g_window" }, { x: 11, y: 1, on: "act", script: "dw_g_window" },
    ],
    warps: [],
  };

  // ===========================================================================
  // MAP: dw_ballroom, Ballroom B (26 x 14)
  // ===========================================================================
  const br = Grid(26, 14, "-");
  br.rect(1, 1, 24, 12, "c");
  br.hline(8, 17, 1, "z");                          // the screen
  br.rect(6, 2, 14, 2, "_");                        // the stage
  br.set(12, 3, "K");                               // the lectern (drawn over below)
  br.set(11, 5, "E");                               // the aisle microphone
  for (const y of [6, 8, 10]) { br.hline(2, 11, y, "&"); br.hline(14, 23, y, "&"); }
  br.hline(2, 5, 12, "K"); br.hline(21, 23, 12, "E"); br.set(1, 1, "p"); br.set(24, 1, "p");
  br.set(12, 13, "D");
  G.maps.dw_ballroom = {
    name: "Ballroom B", music: "lab", tiles: br.rows(), entry: [12, 12],
    markers: { door: [12, 12], el_podium: [12, 2], el_mic: [12, 5], el_elise: [13, 7], el_orion: [12, 7], el_back: [6, 11], el_door: [12, 12] },
    amb: "hvac:0.5",
    npcs: [
      { id: "dw_chair", x: 13, y: 3, look: "dw_chair", dir: "down", talk: "dw_chair", hour: "9-12,13-17" },
      { id: "dw_aud1", x: 4, y: 7, look: "scientist", dir: "up", talk: "dw_aud", hour: "9-12,13-17", pose: "sit", nudge: [0, -6] },
      { id: "dw_aud2", x: 9, y: 7, look: "woman3", dir: "up", talk: "dw_aud_four", hour: "9-12,13-17", pose: "sit", nudge: [0, -6] },
      { id: "dw_aud3", x: 16, y: 9, look: "man3", dir: "up", talk: "dw_aud", hour: "9-12,13-17", pose: "sit", nudge: [0, -6] },
      { id: "dw_aud4", x: 20, y: 7, look: "clerk", dir: "up", talk: "dw_aud", hour: "9-12,13-17", pose: "sit", nudge: [0, -6], asleep: { hour: "13-17" } },
      { id: "dw_aud5", x: 6, y: 11, look: "woman1", dir: "up", talk: "dw_aud", hour: "13-17", pose: "sit", nudge: [0, -6] },
      { id: "dw_av", x: 22, y: 11, look: "dw_av", dir: "up", talk: "dw_av", hour: "8-18", idle: "work" },
      { id: "dw_crew", x: 16, y: 11, look: "dw_crew", dir: "left", talk: "dw_crew", hour: "17-22", idle: "pace:5" },
    ],
    events: [
      { x: 12, y: 13, on: "step", script: "dw_ball_leave" },
      ...Array.from({ length: 10 }, (_, i) => ({ x: 8 + i, y: 1, on: "act", script: "dw_b_screen" })),
      { x: 2, y: 12, on: "act", script: "dw_b_coffee" }, { x: 3, y: 12, on: "act", script: "dw_b_coffee" }, { x: 4, y: 12, on: "act", script: "dw_b_coffee" }, { x: 5, y: 12, on: "act", script: "dw_b_handout" },
      { x: 12, y: 3, on: "act", script: lore("dw_b_lectern", ["The lectern. A glass of water, a clicker and a laminated card taped to the top: TIME REMAINING, with a little light that goes yellow and then red. Everyone who has stood here has watched it go red."]) },
      { x: 11, y: 5, on: "act", script: lore("dw_b_mic", ["A microphone on a stand in the aisle, for questions. A strip of tape on the carpet in front of it: PLEASE KEEP QUESTIONS TO A QUESTION."]) },
    ],
    warps: [],
  };

  // the real sky at DC's real place; what each new room shows of it
  Object.assign(G.places, {
    dw_metro: Object.assign({}, G.places.dw_metro || {}, { wx: "none", sky: "fixed", out: 0 }),
    dw_yard: Object.assign({}, G.places.dw_yard || {}, { windows: true }),
    dw_grace: Object.assign({}, G.places.dw_grace || {}, { windows: true }),
    dw_ballroom: Object.assign({}, G.places.dw_ballroom || {}, { out: 0 }),
  });

  // ===========================================================================
  // Pushes onto dc_city, dc_hotel, dc_garage (add-only)
  // ===========================================================================
  // the interlude: the world map lands on dc_city's entry (1,6); dc_arrive's own steps are at 2,6 and 2,7
  addEventAt("dc_city", { x: 1, y: 6, on: "step", script: "dw_arrive", cond: "act==3&!dc_arrived" });
  // the top of the Archives escalator: whoever comes up here before dc_arrive has run gets it here
  addEventAt("dc_city", { x: 3, y: 12, on: "step", script: "dw_up_first", cond: "act==3&!dc_arrived" });
  addEventAt("dc_city", { x: 3, y: 13, on: "act", script: "dw_entrance" });
  addEventAt("dc_hotel", { x: 25, y: 8, on: "act", script: "dw_ballroom_door" });
  addEventAt("dc_garage", { x: 0, y: 4, on: "act", script: "dw_garage_stair" });
  if (G.maps.dc_city) (G.maps.dc_city.props = G.maps.dc_city.props || []).push({ x: 4, y: 12, t: "newspaper", cond: "wd:mon,tue,wed,thu,fri&hour>=6&hour<10" });

  // ===========================================================================
  // People: real hours, sometimes on two maps
  // ===========================================================================
  G.people.dw_bern = { name: "Bern", look: "dw_bern", talk: "dw_bern", sched: [
    { wd: WK, hour: "5-13", map: "dw_metro", at: "kiosk", face: "up", idle: "work" },
    { wd: "sat,sun", hour: "6-14", map: "dw_metro", at: "kiosk", face: "up", idle: "work" },
  ] };
  G.people.dw_luis = { name: "Luis", look: "dw_luis", talk: "dw_luis", sched: [
    { wd: WK, hour: "13-24", map: "dw_metro", at: "kiosk", face: "up", idle: "work" },
    { wd: "sat,sun", hour: "14-24", map: "dw_metro", at: "kiosk", face: "up", idle: "work" },
    { wd: "sat,sun", hour: "0-2", map: "dw_metro", at: "kiosk", face: "up", idle: "work" },
  ] };
  // Dez plays the Archives mezzanine for the evening rush, and the Mall on weekends unless it rains (then he comes back inside)
  G.people.dw_sax = { name: "Dez", look: "dw_sax", talk: "dw_sax", sched: [
    { wd: WK, hour: "16-19", map: "dw_metro", at: "busk", face: "down" },
    { wd: "sat,sun", hour: "11-16", weather: "!rain,storm,drizzle,snow,sleet,blizzard", map: "dw_mall", at: "busk", face: "down" },
    { wd: "sat,sun", hour: "11-16", map: "dw_metro", at: "busk", face: "down" },
  ] };
  // the protest table: set up on the Mall at seven to get the spot, lunch on the square outside the federal building, the afternoon back on the Mall
  G.people.dw_arthur = { name: "Arthur", look: "dw_arthur", talk: "dw_arthur", sched: [
    { wd: WK, hour: "7-11", map: "dw_mall", at: "table", face: "up" },
    { wd: WK, hour: "11-14", map: "dc_city", at: [11, 13], face: "up" },
    { wd: WK, hour: "14-18", map: "dw_mall", at: "table", face: "up" },
    { wd: "sat", hour: "8-16", map: "dw_mall", at: "table", face: "up" },
  ] };
  G.people.dw_joan = { name: "Joan", look: "dw_joan", talk: "dw_joan", sched: [
    { wd: WK, hour: "7-11", map: "dw_mall", at: "table2", face: "up" },
    { wd: WK, hour: "11-14", map: "dc_city", at: [12, 13], face: "up" },
    { wd: WK, hour: "14-18", map: "dw_mall", at: "table2", face: "up" },
    { wd: "sat", hour: "8-16", map: "dw_mall", at: "table2", face: "up" },
  ] };
  G.people.dw_ranger = { name: "Ranger", look: "dw_ranger", talk: "dw_ranger", sched: [
    { hour: "9-17", map: "dw_mall", at: "lodge", face: "up", idle: "look:left,right" },
  ] };
  G.people.dw_docent = { name: "Dorsey", look: "dw_docent", talk: "dw_docent", sched: [
    { hour: "10-17", map: "dw_yard", at: "desk", face: "up", idle: "work" },
  ] };

  // ===========================================================================
  // Scripts: the interlude and L22
  // ===========================================================================
  sc({
    dw_arrive: [RAIL([
      ...N("You leave the car on level three of the garage on the square and take the nearest stairwell. It only goes down.",
        "At the bottom, a steel door, and behind it a long brown hall with a ceiling like the inside of a waffle iron. METRO. ARCHIVES. Somebody put a door between a garage and a train station and didn't tell anyone."),
      ["objective", "Up the escalator to the square."],
      ["warp", "dw_metro", "garage"],
    ], [
      ...N("You leave the car on level three of the garage on the square and take the nearest stairwell. It only goes down, to a steel door marked METRO with a grille pulled across behind it."),
      IF("wd:sat,sun", [...N("A laminated sign: METRORAIL OPENS 6 AM. You climb back up three flights and walk out the car ramp, like a car.")],
        [...N("A laminated sign: METRORAIL OPENS 5 AM. You climb back up three flights and walk out the car ramp, like a car.")]),
      ["call", "dc_arrive"],
    ])],
    dw_up_first: [["call", "dc_arrive"]],
    dw_garage_back: [...N("The stairwell door. From this side it says NO RE-ENTRY. The garage will have to wait until you've been upstairs.")],
    // L22 "Stand right". Orion stands on the left.
    dw_l22: [
      set("dw_l22"),
      ["move", "player", "to:14,5"], ["face", "player", "up"],
      BUSY([
        ...N("You step onto the escalator and stand on the left, the way you'd stand on an escalator anywhere. It's a long escalator. You settle in."),
        ["spawn", "dw_l22_c", "dw_suit", 14, 6, "up"],
        W(700),
        ...N("Behind you, somebody sighs. There's twenty years of commuting in it, and every tourist who ever stood where you're standing."),
        say("Commuter", "Right side stands. Left side walks."),
        say("Orion", "Sorry."),
        ["move", "player", "R"],
        ["move", "dw_l22_c", "to:14,1", { speed: "run" }],
        ...N("She goes up the left two steps at a time, in running shoes, with her work shoes in her bag. Everyone behind her follows. Nobody looks at you."),
        ["despawn", "dw_l22_c"],
        IF("party:elise", [say("Elise", "Nine seconds on the left."), say("Orion", "You counted."), say("Elise", "Somebody had to.")]),
        IF("party:nadia&!party:elise", [say("Nadia", "Nine seconds. I've seen interns last four.")]),
        IF("party:cal&!party:elise&!party:nadia", [say("Cal", "Who decided that? Is that a rule? Who wrote that down?"), say("Orion", "Nobody. Everybody knows it."), say("Cal", "...That's worse.")]),
      ], [
        ...N("You step onto the escalator and stand on the left. Nobody's behind you. The escalator takes its time going up, and so do you."),
      ]),
      ...N("At the top, the square."),
      HOME,
    ],
    dw_fare: [
      set("dw_card"),
      ...N("The fare gates want a card. The machine sells you one: two dollars for the card, eight on it, and a receipt you'll find in a coat pocket in March."),
      IF("gold>=10", [["gold", -10]], [...N("You're short. The station manager buzzes the swing gate open from the kiosk without looking up, which you take as Washington being kind.")]),
      give("dw_smartrip"),
    ],
    dw_m_map: [...N("The system map: six colored lines tangled at the middle like a dropped necklace. YOU ARE HERE is Archives, on the green and the yellow. Somebody has drawn a tiny sad face next to the red line.")],
    dw_m_fares: [...N("Fare machines. One of them says OUT OF ORDER on a screen that is otherwise working fine.")],
    dw_m_board: [RAIL([IF("hour>=22|hour<2", [...N("A brown pylon: ARCHIVES. The board under it says {time}, and GRN BRANCH AVE 14 MIN. It's late. The trains know.")],
      [...N("A brown pylon: ARCHIVES. The board under it says {time}, and GRN BRANCH AVE 4 MIN, and GRN GREENBELT 7 MIN.")])],
    [...N("A brown pylon: ARCHIVES. The board under it is dark.")])],
  });

  // ===========================================================================
  // Scripts: getting around (the entrance, the rides, the walks)
  // ===========================================================================
  sc({
    dw_entrance: [RAIL([
      ...N("A brown pylon with an M on it, and an escalator going down into the ground under a glass canopy."),
      CH([["Go down to the trains", [["sfx", "door"], ["warp", "dw_metro", "street"]]], ["Walk to the Mall", [["call", "dw_walk_mall"]]], ["Not now", []]]),
    ], [
      IF("wd:sat,sun", [...N("The Metro. The escalators are stopped and a grille is pulled across the top. A sign: OPENS 6 AM.")], [...N("The Metro. The escalators are stopped and a grille is pulled across the top. A sign: OPENS 5 AM.")]),
      CH([["Walk to the Mall", [["call", "dw_walk_mall"]]], ["Not now", []]]),
    ])],
    dw_walk_mall: [["card", "Three blocks south.\nAcross Constitution Avenue, at a light that takes its time."], set("dw_been_mall"), ["warp", "dw_mall", "walk"]],
    dw_walk_square: [["card", "Three blocks north, up Seventh Street."], HOME],
    dw_platform: [RAIL([
      IF("nr_grace_invited", [CH([
        ["Smithsonian (the Mall)", [["call", "dw_ride_mall"]]], ["Navy Yard", [["call", "dw_ride_yard"]]], ["Eastern Market", [["call", "dw_ride_grace"]]], ["Not yet", []],
      ], "The doors open. Where to?")], [CH([
        ["Smithsonian (the Mall)", [["call", "dw_ride_mall"]]], ["Navy Yard", [["call", "dw_ride_yard"]]], ["Not yet", []],
      ], "The doors open. Where to?")]),
    ], [...N("The platform lights are off along the edge. The last train has gone, and the board says so, in capitals.")])],
    dw_ride_mall: [["card", "Green line, one stop to L'Enfant Plaza. Change. One stop west.\nTwo trains to go three blocks. Next time you walk."], set("dw_been_mall"), ["warp", "dw_mall", "metro"]],
    dw_ride_yard: [
      ["card", "Green line, three stops south.\nNavy Yard. Up the escalator, past the ballpark, down to the river."],
      IF(YARD_OPEN, [set("dw_been_yard"), ["warp", "dw_yard", "door"]], [
        ...N("The museum is an old brick factory hall at the bottom of the street. The door says OPEN DAILY 10 TO 5, and it's locked.",
          "You stand on the riverwalk for a while. A rowing crew goes under the bridge in a line, eight backs moving together. Then you ride back."),
        HOME,
      ]),
    ],
    dw_ride_grace: [["card", "Green line to L'Enfant Plaza. Change for the Orange line, three stops east.\nEastern Market. Brick rowhouses, and a blue door."], set("dw_been_grace"), ["warp", "dw_grace", "door"]],
    dw_mall_metro: [RAIL([
      ...N("Smithsonian station: an escalator straight down out of the grass, as if the Mall had a basement."),
      CH([["Ride back to Archives", [["card", "One stop east to L'Enfant Plaza. Change. One stop north.\nArchives."], HOME]], ["Walk back to the square", [["call", "dw_walk_square"]]], ["Not now", []]]),
    ], [
      ...N("Smithsonian station. The escalators are stopped and the grille is down."),
      CH([["Walk back to the square", [["call", "dw_walk_square"]]], ["Not now", []]]),
    ])],
    dw_yard_leave: [RAIL([["card", "Navy Yard to Archives. Three stops north."], HOME],
      [["card", "The station's shut. You walk up from the river.\nForty minutes, and the city is quiet for all of them."], HOME])],
    dw_grace_leave: [RAIL([["card", "Eastern Market to Archives.\nThree stops west, change, one stop north."], HOME],
      [["card", "The station's shut. Grace calls you a cab and stands on the step until it comes."], HOME])],
    dw_ballroom_door: [["sfx", "door"], ["warp", "dw_ballroom", "door"]],
    dw_ball_leave: [["warp", "dc_hotel", 24, 8]],
    dw_garage_stair: [RAIL([
      ...N("A stairwell door marked METRO. Past it, the stairs only go down."),
      CH([["Go down", [["sfx", "door"], ["warp", "dw_metro", "garage"]]], ["Not now", []]]),
    ], [...N("A stairwell door marked METRO. At the bottom of the stairs, a grille, pulled shut until morning.")])],
  });

  // ===========================================================================
  // Scripts: the station's people
  // ===========================================================================
  sc({
    dw_bern: [
      say("Bern", "Archives. Nineteen years in this booth. Ask me anything about this station."),
      CH([
        ["When do you close?", [say("Bern", "Midnight Sunday through Thursday. Two in the morning Friday and Saturday. We open at five on weekdays and six on weekends."), say("Bern", "The last train doesn't wait. I've watched it not wait for a congressman.")]],
        ["What happened to escalator three?", [say("Bern", "It's been out since March. There's a part coming."), say("Orion", "From where?"), say("Bern", "From wherever parts come from. Nobody's ever been.")]],
        ["Nothing", [say("Bern", "Most people ask me that.")]],
      ]),
    ],
    dw_luis: [
      say("Luis", "After ten it gets quiet enough to hear a train two stations off, in the rails, before the board knows."),
      IF("hour>=23|hour<2", [say("Luis", "Last one's coming. If you're on it, be on it.")]),
    ],
    dw_sax: [
      IF("dw_tipped", [say("Dez", "It's the same song every time. I change how sad it is.")], [
        say("Dez", "Dez. Tenor sax. I know a lot of songs, and everybody coming off that escalator wants the same one."),
        say("Orion", "Which one?"),
        say("Dez", "Whichever one gets them home faster."),
        CH([
          ["Put five dollars in the case", [IF("gold>=5", [["gold", -5], set("dw_tipped"),
            ...N("He nods without stopping and goes into the bridge of a car commercial from 1998. You'll be humming it for a week.")],
            [...N("You've got a dollar and a SmarTrip receipt. He nods anyway.")])]],
          ["Keep walking", []],
        ]),
      ]),
    ],
    dw_commuter: [IF("wd:sat,sun", [say("Commuter", "Weekend track work. I'll be forty minutes late to my mother's. She'll say I planned it.")], [
      say("Commuter", "Can't talk. Red line's down."), say("Orion", "This is the green line."), say("Commuter", "I'm aware of that. It's still down. It affects everyone."),
    ])],
    dw_tourist_m: [
      say("Tourist", "Is this the side for the Smithsonian? The sign says BRANCH AVE."),
      say("Orion", "Branch Avenue is the end of the line."),
      say("Tourist", "Is that near the Smithsonian?"),
      say("Orion", "No."),
    ],
    dw_sleeper: [...N("A man asleep on the bench with his tie in his jacket pocket. His phone is face up on his chest: {time}, ALARM: LAST TRAIN.")],
    dw_cleaner: [say("Cleaner", "Granite holds the whole day. I take it off at night. It's back by nine.")],
    dw_nurse: [say("Nurse", "Night shift at the hospital. I ride in when everybody's riding out. I always get a seat. That's the one perk.")],
  });

  // ===========================================================================
  // Scripts: the Mall
  // ===========================================================================
  sc({
    dw_natural: [IF(MUSEUM, [
      ...N("You go in as far as the rotunda. An elephant stands in the middle of it, mid-stride, where he's stood since 1959. A class of fourth-graders is drawing him from the balcony. Every drawing is too small.", "You go back out. The elephant doesn't notice."),
    ], [...N("NATURAL HISTORY. The doors are locked. A brass plate: OPEN DAILY 10:00 TO 5:30. Through the glass, the elephant in the rotunda, in the dark, with nobody drawing him.")])],
    dw_history: [IF(MUSEUM, [
      ...N("Inside, in a dark room, the flag that flew over Fort McHenry hangs behind glass under low light, so it lasts. A guard asks everyone to keep their voices down, and they do."),
    ], [...N("AMERICAN HISTORY. Closed. OPEN DAILY 10:00 TO 5:30. A paper map on the top step, folded wrong.")])],
    dw_monument: [IF("quest:qdw_white&!dw_measured", [["call", "dw_measure"]], [
      IF("night", [...N("The Washington Monument, floodlit from the ground up, white against the dark. Two red lights blink at the top for the airplanes.")],
        [...N("The Washington Monument. Five hundred and fifty-five feet of marble, and about a third of the way up, a line where the stone turns a slightly different color.")]),
      IF("questdone:qdw_white", [...N("A hundred and fifty feet, give or take five. You check it again with your eyes. It hasn't moved.")]),
    ])],
    dw_measure: [
      ...N("You pace away from the base along the path, counting. Sixty-five paces. You walk back and do it again: sixty-four. Call it fifty meters."),
      ...N("You hold your phone flat against your eye like a sextant and tilt it until its edge sits on the line where the stone changes. The level app says forty-two degrees."),
      say("Orion", "Fifty times the tangent of forty-two, plus my eyes. Forty-six meters, about. A hundred and fifty feet."),
      IF("party:elise", [say("Elise", "And a degree of error is a meter and a half at this distance. Say that part."), say("Orion", "A hundred and fifty feet, give or take five.")]),
      set("dw_measured"),
      Q("qdw_white", "step", "The line on the Monument is about a hundred and fifty feet up, give or take five. That's half of Ruby's extra credit. The worksheet also wants to know why."),
    ],
    dw_m_plaque: [
      ...N("A bronze plaque by the lodge door. Construction began in 1848. It stopped in 1854, at about a hundred and fifty feet, when the money ran out. Then came the war.",
        "Building started again in 1879, with stone from a different quarry, and the color never matched."),
      IF("quest:qdw_white&!dw_why", [set("dw_why"), Q("qdw_white", "step", "Why it's two colors: the money ran out in 1854, at about a hundred and fifty feet. They started again in 1879 with stone from another quarry.")]),
    ],
    dw_ranger: [
      say("Ranger", "Elevator to the top runs nine to five. Tickets go early. The view's mostly the rest of the Mall."),
      IF("quest:qdw_white&!dw_why", [
        say("Orion", "Why is it two colors?"),
        say("Ranger", "The money ran out in 1854. Then the Civil War. They didn't start again until 1879, and the new stone came from a different quarry. It never matched."),
        say("Ranger", "Most people ask me if it's dirt."),
        set("dw_why"),
        Q("qdw_white", "step", "Why it's two colors: the money ran out in 1854, at about a hundred and fifty feet. They started again in 1879 with stone from another quarry."),
      ]),
    ],
    dw_ruby: [IF("questdone:qdw_white", [say("Ruby", "Mr. Albright says I can't put plus-minus on my spelling test. I put it on my spelling test.")], [
      IF("dw_measured&dw_why", [["call", "dw_ruby_done"]], [IF("quest:qdw_white", [say("Ruby", "Is it measured yet? You have to measure it AND say why. It says so.")], [
        ...N("A girl in a yellow field-trip T-shirt, clipboard out, has stopped writing and is looking straight up the monument with her mouth open."),
        say("Ruby", "Why is it two colors?"),
        IF("wd:sat", [say("Ruby's dad", "That's the question you got wrong, Ruby. That's why we came back.")], [say("Mr. Albright", "That's the question on the worksheet, Ruby. You're supposed to answer it.")]),
        say("Ruby", "They ran out of white."),
        IF("wd:sat", [say("Ruby's dad", "Mm.")], [say("Mr. Albright", "That's a... hypothesis.")]),
        ...N("He looks up at the line too. He doesn't know either."),
        say("Ruby", "Extra credit is how high the line is. Do you know how high the line is?"),
        CH([
          ["\"I can find out.\"", [say("Ruby", "How?"), say("Orion", "I'll measure it."),
            Q("qdw_white", "start", "Ruby's worksheet asks why the Washington Monument is two colors, and how high the line is. Her answer so far: they ran out of white.")]],
          ["\"No idea.\"", [say("Ruby", "Nobody on this trip knows anything.")]],
        ]),
      ])]),
    ])],
    dw_ruby_done: [
      say("Orion", "A hundred and fifty feet, give or take five. And they didn't run out of white. The money ran out in 1854. They came back twenty-five years later, and the new stone didn't match."),
      say("Ruby", "So they ran out."),
      say("Orion", "Of money."),
      ...N("She writes it down slowly, pressing hard enough to dent the clipboard: THEY RAN OUT OF MONEY AND CAME BACK. 150 FT ± 5."),
      say("Ruby", "What's the plus-minus?"),
      say("Orion", "How sure I am."),
      say("Ruby", "Can I put it on everything?"),
      IF("wd:sat", [say("Ruby's dad", "Please don't.")], [say("Mr. Albright", "Please don't.")]),
      W(700),
      ...N("She puts one next to her name."),
      say("Ruby", "You can have my sticker. I got two."),
      give("dw_sticker"),
      Q("qdw_white", "done", "Ruby's worksheet: they ran out of money and came back. 150 ft ± 5. She put a plus-minus next to her name."),
    ],
    dw_albright: [IF("questdone:qdw_white", [say("Mr. Albright", "Twenty-nine worksheets say 'dirt'. One says 'plus or minus five'. I'm going to frame it.")],
      [IF("hour<9", [say("Mr. Albright", "Fourth grade, from Richmond. The bus got in at a quarter to seven and the Monument opens at nine. So: worksheets.")], [say("Mr. Albright", "Fourth grade. Thirty kids, three chaperones, one bathroom. Clipboards stay with your buddy, people.")])])],
    dw_dad: [say("Ruby's dad", "She got that question wrong on Tuesday and asked to come back on a Saturday to look at it again. I said yes before I thought about it.")],
    dw_kids: [IF("questdone:qdw_white", [say("Kid", "Ruby says you measured it with your phone. Can you measure me?")], [say("Kid", "Is that the tallest thing in the world?"), say("Orion", "It's the tallest thing on your field trip.")])],
    dw_truck: [say("Food truck", "Hot dogs, pretzels, water. Water's three dollars. The Mall is a desert with museums on it."), ["shop", "dc_food_truck"]],
    dw_pair: [say("Tourist", "We did the elephant. He wants the Hope Diamond. I want a chair.")],
    dw_jog: [...N("She runs past without breaking stride, counting something under her breath.")],
    dw_pool_pair: [...N("Two people on a bench by the pool, sharing a coat, not saying anything. It's the good kind of not saying anything. You leave them to it.")],
    dw_table: [IF("here:dw_arthur", [["call", "dw_arthur"]], [...N("Nobody at the folding table today. Just the scuff marks where it usually stands, and a zip tie on the bench that held up a sign.")])],
  });

  // ===========================================================================
  // Quest: A Minute Is a Minute (qdw_minute)
  // ===========================================================================
  sc({
    dw_arthur: [IF("questdone:qdw_minute", [say("Arthur", "Fifty-two signatures since I turned the sign over. The old side got thirty in a month."), say("Joan", "He counts them out loud.")], [
      IF("dw_counted", [["call", "dw_arthur_done"]], [IF("quest:qdw_minute", [
        say("Arthur", "Any word on eventually?"),
        say("Joan", "The Navy museum at the Navy Yard, ten to five. My grandson won't shut up about its clock case. Or the clock people at that hotel on the square."),
      ], [
        ...N("A folding table with a petition on a clipboard, and two signs taped to the front. One says SAVE THE LEAP SECOND, OR NOON WILL BE AT ONE. The other says LEAVE THE CLOCKS ALONE. They belong to two different people, standing a polite foot apart."),
        say("Arthur", "Arthur Pell. I taught earth science for thirty-four years in Dover, Delaware. Would you sign? They're getting rid of the leap second."),
        say("Joan", "Joan. I'm not with him. We split the permit."),
        say("Arthur", "No leap second, and the clocks drift away from the sun. Let them drift and noon ends up at one o'clock. It's on the sign."),
        CH([
          ["Sign it", [...N("You sign. Your handwriting is the neatest on the page, which isn't saying much."), say("Orion", "When, though?")]],
          ["\"When?\"", [say("Orion", "When does noon end up at one?")]],
        ]),
        say("Arthur", "Eventually."),
        say("Orion", "How eventually?"),
        W(800),
        say("Arthur", "It's in a pamphlet."),
        say("Joan", "He's been out here for months. He gave the pamphlet away."),
        say("Arthur", "It was a good pamphlet."),
        say("Joan", "The Navy museum down at the Navy Yard has a clock case. Ten to five. My grandson won't shut up about it. Ask the case."),
        say("Arthur", "Or the hotel on the square. There's a convention of clock people. They won't sign anything."),
        Q("qdw_minute", "start", "Arthur Pell's sign says noon will be at one o'clock without the leap second. He doesn't know when. Joan says try the Navy Yard museum's clock case, or the timing symposium at the hotel on the square."),
      ])]),
    ])],
    dw_arthur_done: [
      say("Orion", "Twenty-seven leap seconds since 1972. None since 2016. If they stop adding them, the clocks drift a minute off the sun in fifty years, maybe a hundred."),
      W(900),
      say("Arthur", "A minute."),
      say("Orion", "Noon at one is centuries further off than that."),
      say("Arthur", "How many centuries?"),
      say("Orion", "Nobody can say. It depends how fast the earth turns, and that changes. It sped up a little, lately. Nobody predicted that."),
      say("Arthur", "So the answer to 'when' is—"),
      say("Orion", "Eventually."),
      ...N("Arthur looks at his sign for a while. It's a good sign. He made it with a stencil."),
      say("Joan", "That's not a sign anymore, Arthur. That's a footnote."),
      W(700),
      ...N("He turns the board over, uncaps a marker and writes on the back, slowly, in capitals a class could read from the last row: A MINUTE IS A MINUTE."),
      say("Arthur", "It's smaller."),
      say("Joan", "You can defend it."),
      ...N("He holds it up for the next person who walks by. She reads it, nods, and keeps going. Arthur watches her the whole way to the corner."),
      say("Arthur", "I had buttons made for the old side. They're wrong now. Take one anyway."),
      give("dw_button"),
      Q("qdw_minute", "done", "When does noon get to one? Eventually. Nobody can say closer than that. Arthur's sign says A MINUTE IS A MINUTE now. It's a smaller sign. He can defend it."),
    ],
    dw_joan: [IF("questdone:qdw_minute", [say("Joan", "He bought a new marker. He's going to letter the other side properly on Sunday. I've been asked to come over and hold it flat.")],
      [say("Joan", "Dairy, Lancaster County. The cows milk at five whether the clock says five or six. I'd like the clocks to stop arguing with them.")])],
    // the time case at the Navy Yard museum
    dw_y_time: [IF("quest:qdw_minute&!dw_counted", [
      ...N("A brass box under glass, slung in gimbals so it stays level when the ship doesn't: a marine chronometer, still ticking. The card says a navigator found his longitude with it. Lose the time and you lose the ship.",
        "Under it, a framed list: LEAP SECONDS ADDED TO COORDINATED UNIVERSAL TIME. Twenty-seven lines. The first is June 30, 1972. The last is December 31, 2016."),
      say("Orion", "Twenty-seven seconds in forty-four years. Then none."),
      IF("here:dw_docent", [
        say("Dorsey", "The earth sped up a hair. Nobody's needed one since."),
        say("Dorsey", "They voted in 2022 to stop adding them by 2035. They'll let the difference run until it's a minute and decide then. Fifty years, their guess is. Maybe a hundred."),
      ], [...N("A newer card is taped under the frame: In 2022 the world's timekeepers voted to stop adding leap seconds by 2035. A minute is expected to take between fifty years and a century.")]),
      set("dw_counted"),
      Q("qdw_minute", "step", "Twenty-seven leap seconds since 1972, none since 2016. The clocks drift a minute from the sun in fifty years, maybe a hundred. Arthur should know the number on his own sign."),
    ], [...N("The chronometer, ticking under glass, and the framed list of twenty-seven leap seconds. The last one is from 2016. The Navy has kept a master clock in this city since the 1840s, the card says, and it has never once been allowed to stop.")])],
  });

  // ===========================================================================
  // Scripts: the Navy Yard museum (A4's chapter is A4's; this is the room)
  // ===========================================================================
  sc({
    dw_yard_in: [set("dw_yard_seen"), ...N("A long brick hall that used to make guns for the Navy. Now it keeps whatever the Navy couldn't bear to throw away. The docent at the desk looks up, decides you're fine, and goes back to his crossword.")],
    dw_docent: [
      say("Dorsey", "Chief Dorsey, retired. Thirty years, most of them in a galley. Ask me about anything in this hall except the tray."),
      say("Orion", "What's wrong with the tray?"),
      say("Dorsey", "Nothing. I washed about a million of them. Ask me about the bell."),
      IF("quest:qdw_minute&!dw_counted", [say("Dorsey", "Clocks? The case by the windows. The Navy kept this country's time before anybody else bothered. Go read it.")]),
      IF("hour>=16", [say("Dorsey", "We close at five. I start saying so at four-thirty.")]),
    ],
    dw_y_parka: [...N("PARKA, EXTREME COLD WEATHER, U.S. NAVY, 1960s. Worn in support of Operation Deep Freeze, the Navy's Antarctic operations, which began in 1955. Lent by a family in Norfolk, Virginia.", "The fur around the hood has gone yellow, like old piano keys.")],
    dw_y_tray: [...N("MESS TRAY, STAINLESS, SIX COMPARTMENTS. Ship unknown.", "It's the only thing in the case that everybody who walks past recognizes, and they all point at it.")],
    dw_y_book: [...N("CRUISE BOOK, 1966. A ship's yearbook: the crew by division, the ports, a page of ice. It's open to the page the family picked, a mess deck at Christmas with paper chains strung across the overhead.")],
    dw_y_photos: [...N("Snapshots from families' albums, 1955 into the seventies: young men in parkas on the ice, on deck, beside airplanes standing on skis. Names typed underneath where the families knew them. Some cards just say A FRIEND OF DAD'S.")],
    dw_y_model: [...N("A model destroyer under glass. The card says a retired machinist built it in eleven years. One of the tiny sailors on deck is waving.")],
    dw_y_river: [...N("Through the old factory windows, the river, brown and quick. A rowing crew goes by close to the wall.")],
    dw_y_vis: [...N("A woman with a guidebook stands at the model destroyer, counting something on the deck with her pen."), say("Visitor", "Thirty-six little men. I'm checking the card. The card doesn't say.")],
  });

  // ===========================================================================
  // Scripts: Grace's kitchen (the dinner is A3's; this is the room)
  // ===========================================================================
  sc({
    dw_cat: [...N("A gray cat with a white chin. The tag on the collar says KICKER.", "Kicker looks at you the way an editor looks at a lede that's two paragraphs too long.")],
    dw_cat_zzz: [...N("Kicker, asleep on last Sunday's paper with one paw over his face. He's on the sports section. He doesn't care about sports.")],
    dw_g_chairs: [...N("Every chair has a stack of newspapers on it: the city daily, two weeklies, a trade paper about concrete, and the Valley Ledger, folded to the editorial page. To sit down, you'd have to choose which news to sit on.")],
    dw_g_cork: [...N("A corkboard by the fridge, papered over and over with front pages. Each one is somebody's first byline, circled in red, with a date in Grace's hand.", "Grace's own isn't up there.")],
    dw_g_window: [IF("night", [...N("Outside, porch lights on the rowhouses across the street, and a magnolia.")],
      [...N("Outside, brick rowhouses and a magnolia. A man walks a dog that's walking him.")])],
  });

  // ===========================================================================
  // Scripts: Ballroom B
  // ===========================================================================
  sc({
    dw_b_screen: [IF("hour>=9&hour<12", [["call", "dw_b_session"]], [IF("hour>=13&hour<17", [["call", "dw_b_session"]], [
      ...N("The screen is rolled halfway down, blank. A laser pointer lies on the lectern, still on, its red dot on the ceiling."),
    ])])],
    dw_b_session: [...N("On the screen: RESIDUAL STRUCTURE IN TWO-WAY SATELLITE TIME TRANSFER. A plot that is mostly error bars. In the third row a man is asleep, and from the look of the program he's earned it.")],
    dw_b_coffee: [IF("hour>=8&hour<17", [...N("Coffee in tall silver urns, labelled REGULAR and DECAF. The decaf is full. Nobody at this conference trusts it.")],
      [...N("The urns are empty. COFFEE SERVICE 8:00 TO 5:00.")])],
    dw_b_handout: [IF("quest:qdw_minute&!dw_counted", [
      ...N("At the end of the coffee table, a stack of handouts left over from a panel: THE LEAP SECOND, 1972-2035.",
        "A table of every leap second ever added: twenty-seven of them. The first is June 30, 1972. The last is December 31, 2016. Under it, a paragraph: in 2022 the timekeepers voted to stop adding them by 2035. A minute is expected to take between fifty years and a century."),
      say("Orion", "Twenty-seven seconds in forty-four years. Then none."),
      set("dw_counted"),
      Q("qdw_minute", "step", "Twenty-seven leap seconds since 1972, none since 2016. The clocks drift a minute from the sun in fifty years, maybe a hundred. Arthur should know the number on his own sign."),
    ], [...N("Handouts from a panel on the leap second, 1972-2035. One has the crossword done on the back in pen, with the corner wrong.")])],
    dw_chair: [say("Session chair", "We're running nine minutes long. We are always running nine minutes long. Please hold questions until the questions.")],
    dw_aud: [...N("An attendee in a lanyard, typing notes with the focus of someone who will never read them again.")],
    dw_aud_four: [say("Attendee", "I'm here for the four o'clock. It's my four o'clock. I'm the four o'clock."), ...N("She has read the first slide of her talk eleven times since you sat down.")],
    dw_av: [say("AV", "Every speaker says, 'Can you hear me in the back?' I'm the back. I can always hear them.")],
    dw_crew: [say("Banquet", "Two hundred chicken, forty fish, eleven vegetarian. Somebody always changes their mind at the table.")],
  });
  // ===========================================================================
  // Party talks (never a story flag)
  // ===========================================================================
  G.talks.dw_tk_mall = { who: ["elise", "nadia"], map: "dw_mall", act: "3-7", prio: 1, lines: [
    ["Elise", "Five hundred and fifty-five feet."], ["Nadia", "You looked that up."], ["Elise", "I estimated it. Then I looked it up."],
    ["Nadia", "How close were you?"], ["Elise", "Close enough to be annoyed about the rest."],
  ] };
  G.talks.dw_tk_ceiling = { who: ["cal", "elise"], map: "dw_metro", act: "3-7", prio: 1, lines: [
    ["Cal", "You notice the ceilings down here? Concrete waffles, every station. You don't build a ceiling like that unless you're expecting—"],
    ["Elise", "Expecting what?"], [null, "Cal looks at the ceiling for a while."], ["Cal", "...People to like it. It's a nice ceiling."],
  ] };

  // ===========================================================================
  // Barks (short; nothing the main path needs)
  // ===========================================================================
  const bark = (id, who, o, lines) => { G.barks["dw_" + id] = Object.assign({ who }, o, { lines }); };
  bark("bern", "dw_bern", { map: "dw_metro" }, ["Stand clear of the doors.", "Card's in your other pocket.", "Number three's still out."]);
  bark("luis", "dw_luis", { map: "dw_metro" }, ["Hear that? Two stops out.", "Last train, folks."]);
  bark("sax", "dw_sax", {}, ["(one long, low note)", "Requests are five dollars.", "Same song. Faster."]);
  bark("arthur", "dw_arthur", { cond: "!questdone:qdw_minute" }, ["Save the leap second!", "Noon at one! Sign here!"]);
  bark("arthur2", "dw_arthur", { cond: "questdone:qdw_minute" }, ["A minute is a minute!", "Smaller sign. Sign it."]);
  bark("joan", "dw_joan", {}, ["Leave the clocks alone.", "Cows don't do daylight saving."]);
  bark("ranger", "dw_ranger", {}, ["Tickets at the lodge.", "No, it isn't dirt."]);
  bark("docent", "dw_docent", {}, ["Please don't ring the bell.", "We close at five."]);
  bark("c1", "dw_c1", {}, ["Excuse me. Sorry. Excuse me."]);
  bark("c2", "dw_c2", {}, ["Doors closing. Run."]);
  bark("c4", "dw_c4", {}, ["Four minutes. It said four."]);
  bark("t1", "dw_t1", {}, ["Which way is Branch Avenue?"]);
  bark("cleaner", "dw_cleaner", {}, ["Mind the wet granite."]);
  bark("albright", "dw_albright", {}, ["Clipboards, people.", "Stay with your buddy."]);
  bark("kid_a", "dw_kid_a", {}, ["It's SO tall.", "I lost my clipboard."]);
  bark("ruby", "dw_ruby", { cond: "!questdone:qdw_white" }, ["They ran out of white."]);
  bark("ruby2", "dw_ruby", { cond: "questdone:qdw_white" }, ["Plus or minus five!"]);
  bark("truck", "dw_truck", {}, ["Water, three dollars!", "Pretzel? Pretzel."]);
  bark("chair", "dw_chair", {}, ["Next slide, please.", "We're running long."]);
  bark("av", "dw_av", {}, ["Check. Check.", "Mic's live."]);
  bark("jog1", "dw_jog1", {}, ["On your left."]);

  // ===========================================================================
  // Art that no tile has: the Metro pylon and escalator mouths, the trackbed and the train, the platform edge lights,
  // the Monument's shaft (with its line), Arthur's sign, the cat. Presentation only; nothing here reads or sets state.
  // ===========================================================================
  const clockOf = (X) => (G.life && G.life.clock ? G.life.clock(X.mapId) : { h: 12, wd: "wed" });
  function pylon(g, x, y, lines) { // a brown Metro pylon, 4 px post, a box with an M and the lines it serves
    g.fillStyle = "#3a2618"; g.fillRect(x + 6, y - 14, 4, 28);
    g.fillStyle = "#5a3a22"; g.fillRect(x + 2, y - 30, 12, 18);
    g.fillStyle = "#7a5034"; g.fillRect(x + 2, y - 30, 12, 1);
    g.fillStyle = "#f2efe6"; g.fillRect(x + 4, y - 27, 1, 7); g.fillRect(x + 11, y - 27, 1, 7); g.fillRect(x + 5, y - 26, 1, 2); g.fillRect(x + 10, y - 26, 1, 2); g.fillRect(x + 6, y - 24, 1, 2); g.fillRect(x + 9, y - 24, 1, 2); g.fillRect(x + 7, y - 23, 2, 1);
    const L = lines || ["#2a9a4a", "#e8c020"], w = Math.floor(10 / L.length); L.forEach((c, i) => { g.fillStyle = c; g.fillRect(x + 3 + i * w, y - 17, w, 2); });
  }
  function mouth(g, x, y) { // an escalator going down into the ground under a glass canopy
    g.fillStyle = "#26282c"; g.fillRect(x + 1, y + 1, 14, 14);
    g.fillStyle = "#6a6e76"; for (let i = 0; i < 6; i++) g.fillRect(x + 3, y + 3 + i * 2, 10, 1);
    g.fillStyle = "#b8a070"; g.fillRect(x + 1, y + 1, 1, 14); g.fillRect(x + 14, y + 1, 1, 14);
    g.fillStyle = "rgba(170,200,220,0.35)"; g.fillRect(x - 1, y - 2, 18, 4);
  }
  on("draw:ground", (X, ox, oy) => {
    const g = X.g, id = X.mapId; if (!g) return;
    if (id === "dc_city") mouth(g, 3 * 16 - ox, 13 * 16 - oy);
    else if (id === "dw_mall") mouth(g, 46 * 16 - ox, 20 * 16 - oy);
    else if (id === "dw_metro") {
      const open = railOpen(clockOf(X));
      // trackbed: ballast, ties and two rails, then the third rail's cover
      g.fillStyle = "#1c1c1e"; g.fillRect(0 - ox, 16 * 16 - oy, 32 * 16, 32);
      g.fillStyle = "#2c2a28"; for (let x = 0; x < 32 * 16; x += 6) g.fillRect(x - ox, 16 * 16 + 9 - oy, 3, 16);
      g.fillStyle = "#8a8e96"; g.fillRect(0 - ox, 16 * 16 + 11 - oy, 32 * 16, 2); g.fillRect(0 - ox, 16 * 16 + 22 - oy, 32 * 16, 2);
      g.fillStyle = "#b89a50"; g.fillRect(0 - ox, 16 * 16 + 28 - oy, 32 * 16, 2);
      // the granite edge and its lights (they blink while a train comes in or goes out)
      g.fillStyle = "#b8b4aa"; g.fillRect(16 - ox, 15 * 16 + 12 - oy, 30 * 16, 4);
      const t = (Date.now() / 1000) % 40, blink = open && (t < 4 || (t > 15 && t < 19)) && Math.floor(Date.now() / 250) % 2 === 0;
      for (let x = 1; x <= 30; x++) { g.fillStyle = !open ? "#5a564e" : blink ? "#fff4c0" : "#c8b890"; g.fillRect(x * 16 + 7 - ox, 15 * 16 + 13 - oy, 3, 2); }
    }
  });
  on("draw:sprites", (X, spr, ox, oy) => {
    const g = X.g, id = X.mapId; if (!g) return;
    if (id === "dc_city") spr.push({ y: 13 * 16 + 1, draw: () => pylon(g, 4 * 16 - ox, 14 * 16 - oy - 2) });
    else if (id === "dw_mall") {
      spr.push({ y: 20 * 16 + 1, draw: () => pylon(g, 47 * 16 - ox, 21 * 16 - oy - 2, ["#2a6ac8", "#e8862a", "#a8acb0"]) });
      spr.push({ y: 12 * 16 + 8, draw: () => {
        const cx = 14 * 16 - ox, by = 13 * 16 - oy, h = 168, line = Math.round(h * 0.27);
        for (let i = 0; i < h; i++) { const w = Math.round(20 - (i / h) * 7); g.fillStyle = i < line ? "#cfc2a8" : "#eeebe4"; g.fillRect(cx - (w >> 1), by - i, w, 1); g.fillStyle = i < line ? "#b3a68c" : "#d4cfc5"; g.fillRect(cx + (w >> 1) - 3, by - i, 3, 1); }
        g.fillStyle = "#f4f2ec"; for (let j = 0; j < 9; j++) g.fillRect(cx - 6 + (j >> 1), by - h - j, 13 - j, 1);
        g.fillStyle = "#b0a898"; g.fillRect(cx - 11, by - 2, 22, 3);
      } });
    } else if (id === "dw_metro") {
      spr.push({ y: 13 * 16 + 8, draw: () => pylon(g, 15 * 16 - ox, 13 * 16 - oy) });
      const open = railOpen(clockOf(X)); if (!open) return;
      const t = (Date.now() / 1000) % 40; let off = null;
      if (t < 4) off = -(1 - t / 4) * (1 - t / 4) * 36 * 16; else if (t < 15) off = 0; else if (t < 19) off = ((t - 15) / 4) * ((t - 15) / 4) * 36 * 16;
      if (off == null) return;
      spr.push({ y: 17 * 16, draw: () => {
        const x0 = 2 * 16 + off - ox, y0 = 16 * 16 - 6 - oy;
        for (let c = 0; c < 6; c++) {
          const x = x0 + c * 75; g.fillStyle = "#c9ccd2"; g.fillRect(x, y0, 72, 30); g.fillStyle = "#e4e6ea"; g.fillRect(x, y0, 72, 7);
          g.fillStyle = "#2a3240"; g.fillRect(x + 3, y0 + 10, 66, 8); g.fillStyle = "#ffe8a8"; for (let w = 0; w < 6; w++) g.fillRect(x + 6 + w * 11, y0 + 11, 7, 5);
          g.fillStyle = "#3a5a9a"; g.fillRect(x, y0 + 22, 72, 2); g.fillStyle = "#8a8e96"; g.fillRect(x + 16, y0 + 9, 1, 19); g.fillRect(x + 55, y0 + 9, 1, 19);
        }
      } });
    }
    // Arthur's sign, wherever Arthur is standing
    const a = (X.npcs || []).find((n) => n.def && n.def.id === "dw_arthur" && X.npcVisible && X.npcVisible(n));
    if (a) {
      const done = X.S && X.S.quests && X.S.quests.qdw_minute === "done";
      spr.push({ y: a.py + 1, draw: () => {
        const x = Math.round(a.px - ox) - 11, y = Math.round(a.py - oy) - 14;
        g.fillStyle = "#6a5a40"; g.fillRect(x + 5, y + 10, 1, 14);
        g.fillStyle = "#f4f0e4"; g.fillRect(x, y, 12, 10); g.fillStyle = done ? "#2a4a9a" : "#a02a2a";
        if (done) { g.fillRect(x + 2, y + 3, 8, 1); g.fillRect(x + 2, y + 6, 8, 1); } else { g.fillRect(x + 1, y + 2, 10, 1); g.fillRect(x + 1, y + 4, 10, 1); g.fillRect(x + 1, y + 6, 7, 1); g.fillRect(x + 1, y + 8, 9, 1); }
      } });
    }
  });
  // tiles that need to read as something no tile is: drawn over the stock tile on these maps only
  const TC = (X, name) => X.GF && X.GF.tileCanvas ? X.GF.tileCanvas(name, 0, 0) : null;
  const OVER = {
    dw_metro(X, g, x, y, sx, sy, ch) {
      if (ch === "-") { // coffered concrete, the Metro's vault
        g.fillStyle = "#8f897c"; g.fillRect(sx, sy, 16, 16); g.fillStyle = "#6f6a5f"; g.fillRect(sx + 3, sy + 3, 10, 10); g.fillStyle = "#a39d90"; g.fillRect(sx + 3, sy + 3, 10, 1); g.fillRect(sx + 3, sy + 3, 1, 10);
        g.fillStyle = "#5a554c"; g.fillRect(sx, sy + 15, 16, 1); g.fillRect(sx + 15, sy, 1, 16); return;
      }
      if (ch === "K" && y <= 5 && x >= 13 && x <= 18) { // stainless balustrades between the escalators
        const t = TC(X, "tilefloor"); if (t) g.drawImage(t, sx, sy);
        g.fillStyle = "#3a3c40"; g.fillRect(sx + 4, sy, 8, 16); g.fillStyle = "#c8ccd2"; g.fillRect(sx + 5, sy, 6, 16); g.fillStyle = "#eef0f4"; g.fillRect(sx + 6, sy, 1, 16); g.fillStyle = "#1a1a1c"; g.fillRect(sx + 4, sy, 1, 16); g.fillRect(sx + 11, sy, 1, 16);
        if (y === 5) { g.fillStyle = "#c8a040"; g.fillRect(sx + 5, sy + 12, 6, 2); } return;
      }
      if (ch === "a") { const t = TC(X, "tilefloor"); if (t) g.drawImage(t, sx, sy); g.fillStyle = "rgba(140,60,40,0.22)"; g.fillRect(sx, sy, 16, 16); return; }
      if (x === 17 && y === 5) { // escalator 3, stopped, with a yellow barrier
        const t = TC(X, "stairs"); if (t) g.drawImage(t, sx, sy);
        g.fillStyle = "#e8c020"; g.fillRect(sx + 1, sy + 6, 14, 3); g.fillStyle = "#222"; for (let i = 0; i < 4; i++) g.fillRect(sx + 2 + i * 4, sy + 6, 2, 3);
        g.fillStyle = "#555"; g.fillRect(sx + 2, sy + 9, 1, 6); g.fillRect(sx + 13, sy + 9, 1, 6); return;
      }
      if (ch === "E" && y === 7) { // fare gates: a steel cabinet, a card target, a green arrow
        const t = TC(X, "tilefloor"); if (t) g.drawImage(t, sx, sy);
        g.fillStyle = "#4a4e56"; g.fillRect(sx + 4, sy + 1, 8, 14); g.fillStyle = "#8a8e96"; g.fillRect(sx + 4, sy + 1, 8, 3); g.fillStyle = "#e8b020"; g.fillRect(sx + 6, sy + 5, 4, 3);
        g.fillStyle = "#30c060"; g.fillRect(sx + 6, sy + 10, 4, 2); g.fillStyle = "#b02a2a"; g.fillRect(sx + 12, sy + 6, 4, 2); g.fillRect(sx, sy + 6, 4, 2); return;
      }
      if (ch === "t" && y >= 12 && y <= 15) { g.fillStyle = "rgba(140,60,40,0.22)"; g.fillRect(sx, sy, 16, 16); if ((x + y) % 2 === 0) { g.fillStyle = "rgba(90,30,20,0.12)"; g.fillRect(sx + 4, sy + 4, 8, 8); } }
    },
    dw_ballroom(X, g, x, y, sx, sy, ch) {
      if (ch === "&") { // banquet chairs: gilt frame, red seat
        const t = TC(X, "carpet"); if (t) g.drawImage(t, sx, sy);
        g.fillStyle = "#b8902a"; g.fillRect(sx + 3, sy + 2, 10, 2); g.fillRect(sx + 3, sy + 2, 2, 12); g.fillRect(sx + 11, sy + 2, 2, 12);
        g.fillStyle = "#8a1a24"; g.fillRect(sx + 4, sy + 4, 8, 3); g.fillRect(sx + 3, sy + 9, 10, 3); g.fillStyle = "#e0c060"; g.fillRect(sx + 3, sy + 2, 10, 1); return;
      }
      if (ch === "K" && y === 3) { // the lectern on the stage
        const t = TC(X, "wood"); if (t) g.drawImage(t, sx, sy);
        g.fillStyle = "#4a2e1a"; g.fillRect(sx + 3, sy + 2, 10, 13); g.fillStyle = "#6a4428"; g.fillRect(sx + 2, sy + 1, 12, 3); g.fillStyle = "#c8a040"; g.fillRect(sx + 6, sy + 7, 4, 3);
        g.fillStyle = "#222"; g.fillRect(sx + 7, sy - 3, 1, 4); g.fillRect(sx + 6, sy - 4, 3, 2); return;
      }
      if (ch === "z") { // one big screen, with a slide
        g.fillStyle = "#2a2a30"; g.fillRect(sx, sy, 16, 16); g.fillStyle = "#f2f2ee"; g.fillRect(sx, sy + 1, 16, 13);
        const i = x - 8; g.fillStyle = "#2a4a9a"; if (i === 1 || i === 2) g.fillRect(sx + (i === 1 ? 4 : 0), sy + 3, i === 1 ? 12 : 10, 2);
        if (i >= 3 && i <= 7) { g.fillStyle = "#555"; g.fillRect(sx, sy + 11, 16, 1); g.fillStyle = "#c83a2a"; const h = [5, 7, 4, 8, 6][i - 3]; g.fillRect(sx + 7, sy + 11 - h, 2, 2); g.fillStyle = "#888"; g.fillRect(sx + 7, sy + 11 - h - 2, 1, 6); }
        return;
      }
      if (ch === "E" && x === 11 && y === 5) { // the aisle microphone
        const t = TC(X, "carpet"); if (t) g.drawImage(t, sx, sy);
        g.fillStyle = "#222"; g.fillRect(sx + 7, sy + 1, 2, 14); g.fillRect(sx + 4, sy + 14, 8, 2); g.fillStyle = "#555"; g.fillRect(sx + 6, sy - 2, 4, 4);
      }
    },
    dw_yard(X, g, x, y, sx, sy, ch) {
      if (ch !== "K" || y > 4) return; // glass cases with what's in them
      g.fillStyle = "#3a3026"; g.fillRect(sx, sy + 9, 16, 7); g.fillStyle = "#cfe0e8"; g.fillRect(sx, sy, 16, 10); g.fillStyle = "#e8f4f8"; g.fillRect(sx + 1, sy + 1, 14, 1);
      if (y === 3 && (x === 2 || x === 3)) { g.fillStyle = "#3a5a4a"; g.fillRect(sx + (x === 2 ? 6 : 0), sy + 2, 10, 7); g.fillStyle = "#c8b890"; g.fillRect(sx + (x === 2 ? 6 : 0), sy + 2, 10, 2); }
      else if (y === 3 && x === 5) { g.fillStyle = "#b8bcc4"; g.fillRect(sx + 3, sy + 3, 10, 6); g.fillStyle = "#8a8e96"; g.fillRect(sx + 4, sy + 4, 3, 2); g.fillRect(sx + 9, sy + 4, 3, 2); g.fillRect(sx + 4, sy + 7, 8, 1); }
      else if (y === 3 && x === 7) { g.fillStyle = "#1e2a4a"; g.fillRect(sx + 3, sy + 3, 10, 6); g.fillStyle = "#f2efe6"; g.fillRect(sx + 8, sy + 3, 5, 6); g.fillStyle = "#c8a040"; g.fillRect(sx + 4, sy + 4, 3, 1); }
      else if (y === 4 && x === 14) { g.fillStyle = "#4a3a26"; g.fillRect(sx + 2, sy + 2, 12, 8); g.fillStyle = "#f2efe6"; g.fillRect(sx + 3, sy + 3, 10, 6); g.fillStyle = "#666"; for (let i = 0; i < 3; i++) g.fillRect(sx + 4, sy + 4 + i * 2, 8, 1); }
      else if (y === 4) { g.fillStyle = "#8a6a3a"; g.fillRect(sx + 4, sy + 3, 8, 6); g.fillStyle = "#f2efe6"; g.fillRect(sx + 6, sy + 4, 4, 4); g.fillStyle = "#222"; g.fillRect(sx + 8, sy + 5, 1, 2); }
    },
  };
  OVER.dw_grace = (X, g, x, y, sx, sy, ch) => {
    if (ch === "&") { g.fillStyle = "#e8e4d8"; g.fillRect(sx + 3, sy + 3, 10, 7); g.fillStyle = "#d0ccc0"; g.fillRect(sx + 4, sy + 1, 9, 3); g.fillStyle = "#777"; for (let i = 0; i < 3; i++) g.fillRect(sx + 5, sy + 5 + i * 2, 6, 1); return; }
    if (ch === "E" && x === 11 && y === 2) { // the fax machine
      const t = TC(X, "wood"); if (t) g.drawImage(t, sx, sy);
      g.fillStyle = "#5a3a22"; g.fillRect(sx + 1, sy + 9, 14, 6); g.fillStyle = "#d8d2c0"; g.fillRect(sx + 2, sy + 4, 12, 7); g.fillStyle = "#b8b2a0"; g.fillRect(sx + 2, sy + 9, 12, 2);
      g.fillStyle = "#f8f8f4"; g.fillRect(sx + 5, sy + 1, 6, 4); g.fillStyle = "#3a3a3a"; g.fillRect(sx + 9, sy + 6, 3, 1); g.fillStyle = "#30a050"; g.fillRect(sx + 4, sy + 6, 1, 1);
    }
  };
  on("draw:ground", (X, ox, oy, x0, y0, cols, rows) => {
    const fn = OVER[X.mapId], g = X.g; if (!fn || !g || !X.M) return;
    const T = X.M.tiles;
    for (let y = Math.max(0, y0); y < Math.min(T.length, y0 + rows); y++) for (let x = Math.max(0, x0); x < Math.min(T[y].length, x0 + cols); x++) fn(X, g, x, y, x * 16 - ox, y * 16 - oy, T[y][x]);
  });
  on("draw:light", (X, ox, oy, tod) => { // the Monument floodlit from the ground at night
    if (X.mapId !== "dw_mall" || !(tod === "night" || tod === "dusk")) return;
    const g = X.g, cx = 14 * 16 - ox, by = 13 * 16 - oy;
    g.globalCompositeOperation = "lighter"; g.fillStyle = tod === "night" ? "rgba(120,110,90,0.55)" : "rgba(90,80,60,0.3)";
    for (let i = 0; i < 168; i += 2) { const w = Math.round(20 - (i / 168) * 7); g.fillRect(cx - (w >> 1), by - i, w, 2); }
    g.globalCompositeOperation = "source-over";
    if (Math.floor(Date.now() / 900) % 2 === 0) { g.fillStyle = "#ff3030"; g.fillRect(cx - 4, by - 172, 2, 2); g.fillRect(cx + 2, by - 172, 2, 2); }
  });
  // Kicker the cat: a sitting cat (curled up when asleep) in place of a person sprite
  const CAT = {};
  function catCanvas(asleep) {
    const k = asleep ? "z" : "s"; if (CAT[k]) return CAT[k];
    const c = document.createElement("canvas"); c.width = 16; c.height = 16; const g = c.getContext("2d");
    const P = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    if (asleep) { P(3, 9, 10, 5, "#7a7a80"); P(4, 8, 7, 1, "#8a8a90"); P(10, 8, 4, 4, "#7a7a80"); P(11, 7, 1, 1, "#7a7a80"); P(13, 7, 1, 1, "#7a7a80"); P(3, 13, 9, 1, "#5a5a60"); P(2, 11, 2, 3, "#6a6a70"); P(11, 10, 2, 1, "#e8e8ea"); }
    else { P(5, 7, 6, 7, "#7a7a80"); P(5, 2, 6, 5, "#7a7a80"); P(5, 1, 1, 2, "#7a7a80"); P(10, 1, 1, 2, "#7a7a80"); P(6, 4, 1, 1, "#e8d040"); P(9, 4, 1, 1, "#e8d040"); P(7, 6, 2, 1, "#e8e8ea"); P(7, 8, 2, 3, "#e8e8ea"); P(11, 12, 3, 2, "#6a6a70"); P(13, 9, 1, 3, "#6a6a70"); P(5, 13, 6, 1, "#5a5a60"); }
    return (CAT[k] = c);
  }
  on("sprite", (X, o) => {
    if (o.kind !== "npc" || !o.actor || !o.actor.def || o.actor.def.id !== "dw_cat" || typeof document === "undefined") return undefined;
    return { canvas: catCanvas(o.asleep), dx: 0, dy: 11 };
  });
})(window.GAME);

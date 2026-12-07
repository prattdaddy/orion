// ORION Retro expansion, X5: "Act V, any day" (content/x/74_act5.js). Prefix x5_ (maps, scripts, flags, items,
// people, barks, talks, quests qx5_). Design: Design/audit/SPINE.md #3 (Act V has no live thread), STORY-BIBLE §1.2, §3.
//
// THE IDEA. Act V: Orion's badge no longer opens the lab (fl_badge), the video is out, Route 9 is busy with people
// driving in to look at a house on Maple Street, and Elise's fit is running. He's home on weekdays with a technician's
// hands. Three people in town have an instrument they think is wrong. Each one is right about something else.
// SHAPES (W-V, 2026-11-24): the three no longer run the same way. Lou's is the long measured one, and Tyler holds the
// answer. In Royce's, Orion bets on the radar and is wrong; Cal had the carbon. Gil's is comedy that never turns:
// Orion explains the tubes and Gil goes on not driving over them.
//
// CHAPTERS
//   1  "Seven Sharp" (quest qx5_coop), the long one, 20-30 min. Lou Novak's back yard (new map x5_yard, behind the
//      third house on the south side of ta_maple, door 21,17). Acts V-VI (starts in V only).
//      Beginning: walking past the house (ta_maple steps, row 18 x19-23 and x21 rows 19-20), 07:00-18:59, Lou calls
//        from his porch. He has read the National Weather Service cooperative station ARDEN 1 NW at seven every morning
//        since 1979. A letter: his highs have run 2.4 degrees warm since April. He fell in April; his grandson Tyler
//        reads the box now. The door is his from then on (warp, closed 19-7: "Seven in, seven out").
//      Middle (in order):
//        The box (x5_yard 8,6): instruments first. Orion needs ice.
//        Ice: the chest freezer by Arden Service's door (arden_service 1,7, drawn over the plant). Cal (party or
//          shop), Lonnie (21-7), or the honesty can.
//        The ice point (the box again): both thermometers read 32.0. The instruments are true.
//        The forms (Lou, or the porch table 3,4): from April a rounder hand, TIME OF OBSERVATION 7 AM every day, and
//          an at-observation temperature sitting on the day's high, not its low. Somebody reads it in the afternoon.
//      End: Tyler. School mornings 7-8 he's at the back door with toast (the bus is ten past); 15-18 he's at the box;
//        weekends and summer mornings Lou bangs his cane on the rail and Tyler comes down in socks. On a school day
//        8-15 Lou says come back at four. Tyler reads at four, same time every day, and wrote seven because the form
//        asked. Lou writes the remark; Tyler writes 4 PM. Quest done.
//      07:00 Monday path: ta_maple step -> Lou -> the box -> Arden Service freezer -> the box -> Lou (forms) ->
//        Tyler at the back door (school day) or called down (summer) -> done.
//   2  "On the Needle" (quest qx5_royce), 10 min. Royce Wendt's ticket: 62 in a 55 on Route 9, Deputy Kowalski, the
//      week the sheriff put a car on 9 for the sightseers. Royce found by stepping beside him: the Lantern (14,4;
//      weekdays 8-11, Sun 13-17) or the river dock (cy_river 12,4; weekdays 5-8, Tue/Thu 17-20, Fri 21-24, Sat 5-13).
//      Cal's invoice book (arden_service counter 12,5): taller tires in 2019, "TOLD HIM". Then Royce drives a measured
//      mile: 58 seconds at 55 on the needle. Optional, nights: Ski checks the radar with tuning forks (beside his
//      cruiser, arden 40,22, or his Lantern stool 3,3). 07:00 Monday: Royce at the river -> invoice -> Royce.
//   3  "Axles" (quest qx5_tubes), 7 min. Gil says the county put a camera on Main. It's a pair of road tubes and a
//      counter chained to the lamp post between Arden Service and the Lantern (arden 9,18), counting cars for a signal
//      study at Main and Mill: somebody kept calling about the light. The county answers weekdays 8-16; otherwise the
//      machine. Gil at the Lantern (12,4; 7-10, 21-24, Sun 13-17) or his afternoon bench (arden 26,22, Mon-Sat 14-16).
//      07:00 Monday: Gil -> the box (the machine) -> Gil.
//   Talks: Elise on the fit (it's running), Cal on Royce's new tires. Barks: Lou; Royce and Gil after their threads.
// FIGHTS none. No dungeon.
// QUESTS qx5_coop "Seven Sharp", qx5_royce "On the Needle", qx5_tubes "Axles". All complete at Mon 07:00 (above),
//   and at the January, April, July and October Monday pins.
// PEOPLE x5_lou (Lou Novak, x5_yard porch 7-19, Act V on). Tyler (20_town's look tn_tyler) as two static npcs on
//   x5_yard: x5_ty_am (school mornings 7-8) and x5_ty_pm (15-18; Friday football starts at 18). Nowhere else in Act V.
// FLAGS set here: x5_* only. Read: v_elise, a5_published (arden.js), questdone:qar_traffic_light (20_town),
//   here:royce, here:gil, here:pp_ski, here:pp_lonnie, here:cal.
// PUSHES (helpers only, add-only): ta_maple 7 step events + 1 warp (door 21,17); arden_service 2 act events (1,7 and
//   12,5); cy_river 3 step events; lantern 4 step events; arden 1 act event (9,18), 4 step events (Gil's bench, Ski's
//   cruiser). Drawing: chained tile drawers (console on x5_yard, plant on arden_service 1,7 only) and draw hooks for the
//   box and gauge (x5_yard) and the road tubes (arden, Acts V-VI).
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "talks", "tileDrawers"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers (the shared add-only set)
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
  function addWarp(mapId, w) { const m = G.maps[mapId]; if (!m) return; (m.warps = m.warps || []).push(Object.assign({}, w)); }
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const take = (i, n) => ["take", i, n || 1];
  const W = (ms) => ["wait", ms];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const note = (t) => ["note", t];
  const ACT = "act>=5&act<=6";
  // Lou fell six months before "now" (the real month in Arden), so "since {x5_fell}" is always half a year of readings:
  // April when Act V is played in October, November when it's played in May. (Comments above say April: that's the October case.)
  G.textTokens = G.textTokens || {};
  G.textTokens.x5_fell = (S, X, c) => (G.life && G.life.monthName ? G.life.monthName(c.mo - 6) : "April");
  // Lou's forms show the month before the fall (his 7 AM readings: at-ob near the low) and the month after (Tyler's 4 PM
  // readings: at-ob near the high). Numbers come from central Ohio monthly normals so they fit whatever months these are.
  const NORM = [[36, 21], [40, 24], [51, 32], [63, 42], [73, 52], [81, 61], [85, 65], [83, 63], [77, 56], [65, 45], [52, 35], [40, 26]];
  const fm = (c, k) => (((c.mo - 6 + k) % 12) + 12) % 12, mn = (m) => (G.life && G.life.monthName ? G.life.monthName(m) : "");
  Object.assign(G.textTokens, {
    x5_pre: (S, X, c) => mn(fm(c, -1)), x5_post: (S, X, c) => mn(fm(c, 1)),
    x5_preline: (S, X, c) => { const [h, l] = NORM[fm(c, -1)]; return `MAX ${h + 3}, MIN ${l - 1}, AT OB ${l + 1}. MAX ${h - 2}, MIN ${l - 4}, AT OB ${l - 3}.`; },
    x5_postline: (S, X, c) => { const [h, l] = NORM[fm(c, 1)]; return `MAX ${h + 1}, MIN ${l}, AT OB ${h - 2}. MAX ${h - 2}, MIN ${l + 3}, AT OB ${h - 9}.`; },
    x5_ob: (S, X, c) => String(NORM[fm(c, 1)][0] - 2),
    x5_fellU: (S, X, c) => mn(fm(c, 0)).slice(0, 3).toUpperCase() || "APR",
  });
  const SCHOOL = "wd:mon,tue,wed,thu,fri&!season:summer"; // Tyler has a bus to catch
  const COOP = "quest:qx5_coop&!questdone:qx5_coop";
  const CAL = "party:cal|here:cal";

  // ===========================================================================
  // Looks, people, items, quests
  // ===========================================================================
  Object.assign(G.looks, {
    x5_lou: { hair: "#dcdcd4", skin: "#e6bf9c", shirt: "#6a5a48", pants: "#3a3a42", style: "bald", acc: ["glasses"] },
  });
  if (!G.portraits.Lou) G.portraits.Lou = "x5_lou";
  // Lou Novak, 84. Let go at the plant in 1978; the weather service's cooperative observer for Arden since 1979.
  // He fell on his back steps in April. He keeps the porch; the steps are Linda's rule.
  G.people.x5_lou = { name: "Lou", look: "x5_lou", talk: "x5_lou_talk", sched: [
    { act: "5-", hour: "7-19", map: "x5_yard", at: [2, 4], pose: "sit", face: "right" },
  ] };
  G.barks.x5_lou = { who: "x5_lou", map: "x5_yard", r: 3, lines: ["Step over the hose.", "Seven sharp.", "Don't touch the box."] };
  G.barks.x5_royce = { who: "royce", act: "5-6", cond: "questdone:qx5_royce", r: 3, lines: ["Forty-nine.", "On the needle."] };
  G.barks.x5_gil = { who: "gil", act: "5-6", cond: "questdone:qx5_tubes&!cy_martin_died", r: 3, lines: ["Not driving over it.", "Axles. Sure."] };
  G.barks.x5_hale = { who: "hale", act: "5-6", cond: "questdone:qx5_coop", r: 3, lines: ["Lou Novak. Gene trusted that box over the airport's.", "Four o'clock now, Lou says. Gene would've had words."] };

  Object.assign(G.items, {
    x5_ice: { name: "Bag of Ice", kind: "key", desc: "Ten pounds of Arden Service ice, for an ice point. Crushed ice and water sit at 32 degrees Fahrenheit, whatever the weather is doing." },
  });
  Object.assign(G.quests, {
    qx5_coop: { name: "Seven Sharp", region: "Arden", giver: "Lou Novak", desc: "Lou Novak has read Arden's weather at seven every morning since 1979. The weather service says his highs have run warm since his fall.", reward: "A remark in the margin" },
    qx5_royce: { name: "On the Needle", region: "Arden", giver: "Royce", desc: "Royce got a ticket on Route 9. He drives the limit, on the needle, and has since 1968.", reward: "Forty-nine" },
    qx5_tubes: { name: "Axles", region: "Arden", giver: "Gil", desc: "Gil says the county put a camera on Main Street the week your face was all over the internet.", reward: "Not a camera" },
  });

  // ===========================================================================
  // MAP: x5_yard (16 x 11). Lou's back yard: the house and porch along the top, the box mid-lawn, the gauge, beds.
  // ===========================================================================
  const Y = Grid(16, 11, ".");
  Y.rect(0, 0, 16, 1, "T"); Y.rect(0, 10, 16, 1, "T"); Y.rect(0, 0, 1, 11, "T"); Y.rect(15, 0, 1, 11, "T");
  Y.rect(1, 1, 9, 2, "R");                                      // the roof
  for (let x = 1; x <= 9; x++) Y.set(x, 3, "#");
  Y.set(2, 3, "W"); Y.set(7, 3, "W"); Y.set(9, 3, "W"); Y.set(5, 3, "D");
  Y.rect(1, 4, 9, 1, "_");                                      // the porch
  Y.set(3, 4, "j");                                             // the porch table, the binder on it
  Y.set(8, 6, "E"); Y.set(11, 7, "E");                          // the box, the rain gauge (drawn below)
  for (const [x, y] of [[2, 6], [2, 7], [2, 8], [3, 6], [3, 7], [3, 8]]) Y.set(x, y, ",");   // tomato beds
  for (const [x, y] of [[12, 3], [10, 5], [4, 9], [5, 9]]) Y.set(x, y, "w");
  for (const [x, y] of [[14, 5], [14, 6], [14, 7], [12, 1], [13, 1]]) Y.set(x, y, "T");  // the hedge
  G.maps.x5_yard = {
    name: "Lou's Back Yard", music: "home", tiles: Y.rows(), entry: [5, 4],
    markers: { entry: [5, 4], box: [8, 7], porch: [2, 4] },
    npcs: [
      { id: "x5_ty_am", x: 6, y: 4, look: "tn_tyler", dir: "left", talk: "x5_ty_talk", hour: "7-8", wd: "mon,tue,wed,thu,fri", season: "!summer", cond: "act>=5" },
      { id: "x5_ty_pm", x: 8, y: 7, look: "tn_tyler", dir: "up", talk: "x5_ty_talk", hour: "15-18", cond: "act>=5" },
    ],
    events: [
      { x: 8, y: 6, on: "act", script: "x5_box" },
      { x: 3, y: 4, on: "act", script: "x5_table" },
      { x: 11, y: 7, on: "act", script: "x5_gauge" },
      { x: 8, y: 3, on: "act", script: "x5_vent" },
      { x: 14, y: 6, on: "act", script: "x5_hedge" },
      { x: 2, y: 7, on: "act", script: "x5_beds" },
    ],
    warps: [{ x: 5, y: 3, to: "ta_maple", x2: 21, y2: 18 }],
  };
  // Lou's front door, once you know him. He goes in at seven: "Seven in, seven out."
  addWarp("ta_maple", { x: 21, y: 17, to: "x5_yard", at: "entry", cond: "x5_met", closed: { hour: "19-7", script: "x5_door_shut" } });
  for (const [x, y] of [[19, 18], [20, 18], [21, 18], [22, 18], [23, 18], [21, 19], [21, 20]]) addEvent("ta_maple", { x, y, on: "step", script: "x5_hook", cond: ACT + "&!x5_met&hour>=7&hour<19" });
  addEvent("arden_service", { x: 1, y: 7, on: "act", script: "x5_freezer", cond: "act>=5" });

  // ---------------------------------------------------------------- drawing
  function chainDrawer(name, mapId, fn) {
    const prev = G.tileDrawers[name];
    G.tileDrawers[name] = (X, td) => (X && X.mapId === mapId ? fn(X, td) || (prev ? prev(X, td) : false) : prev ? prev(X, td) : false);
  }
  const on = (n, f) => (G.hooks = G.hooks || {}, (G.hooks[n] = G.hooks[n] || []).push(f));
  // Tyler runs for the bus at the end of chapter 1; he is back at the door the next time the yard loads
  on("mapLoad", (X, id) => { if (id === "x5_yard" && X && X.S && X.S.npcOv) delete X.S.npcOv.x5_ty_am; });
  // the box and the gauge stand on "E" tiles: grass underneath, the instrument drawn as a sprite
  chainDrawer("console", "x5_yard", (X, td) => { const GF = window.GFX; if (!GF || !GF.tileCanvas) return false; td.g.drawImage(GF.tileCanvas("grass", td.v, td.af), td.sx, td.sy); return true; });
  // the freezer by Arden Service's door, over the potted plant at 1,7
  chainDrawer("plant", "arden_service", (X, td) => {
    if (td.tx !== 1 || td.ty !== 7) return false;
    const GF = window.GFX, g = td.g; if (!GF || !GF.tileCanvas) return false;
    g.drawImage(GF.tileCanvas("wood", td.v, td.af), td.sx, td.sy);
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(td.sx + x, td.sy + y, w, h); };
    f("#3a3e48", 1, 3, 14, 12); f("#eef2f4", 2, 4, 12, 10); f("#ffffff", 2, 4, 12, 2); f("#c8d0d8", 2, 6, 12, 1);
    f("#2a6ab0", 3, 8, 10, 3); f("#ffffff", 4, 9, 1, 1); f("#ffffff", 6, 9, 2, 1); f("#ffffff", 9, 9, 2, 1);   // ICE
    f("#8a929a", 12, 12, 2, 2); f("#2a2a2a", 1, 14, 14, 1);
    return true;
  });
  on("draw:sprites", (X, spr, ox, oy) => {
    if (!X.g) return; const T = X.TS || 16, g = X.g;
    const f = (sx, sy) => (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(sx + x, sy + y, w, h); };
    if (X.mapId === "x5_yard") {
      // the cotton region shelter: white louvered box on four legs, door to the north (we see its back)
      spr.push({ y: 6 * T - 0.3, draw: () => { const sx = 8 * T - ox, sy = 6 * T - oy - 10, p = f(sx, sy);
        p("rgba(0,0,0,0.25)", 2, 24, 13, 2);
        for (const lx of [2, 4, 11, 13]) { p("#9aa0a4", lx, 14, 1, 11); p("#ffffff", lx, 14, 1, 1); }
        p("#5a5a5a", 1, 0, 15, 1); p("#f4f4f0", 0, 1, 16, 3); p("#d8d8d4", 0, 3, 16, 1);           // the double roof
        p("#cfd2d0", 1, 4, 14, 11); for (let y = 5; y < 14; y += 2) p("#ffffff", 2, y, 12, 1);       // louvers
        p("#9aa0a4", 1, 4, 1, 11); p("#9aa0a4", 14, 4, 1, 11); p("#9aa0a4", 1, 14, 14, 1);
      } });
      // the eight-inch rain gauge: a brass funnel on a steel can, on a short post
      spr.push({ y: 7 * T - 0.3, draw: () => { const sx = 11 * T - ox, sy = 7 * T - oy - 4, p = f(sx, sy);
        p("rgba(0,0,0,0.25)", 4, 18, 9, 2); p("#6a5030", 7, 14, 3, 5);
        p("#7a7e84", 4, 4, 9, 11); p("#c8ccd2", 5, 4, 2, 11); p("#5a5e64", 11, 4, 2, 11);
        p("#b08a3c", 3, 2, 11, 2); p("#e0c070", 4, 2, 4, 1); p("#2a2a2a", 5, 3, 7, 1);
      } });
    }
    if (X.mapId === "arden" && X.cond && X.cond(ACT)) {
      // the county's counter, chained to the lamp post at 9,18
      spr.push({ y: 18 * T + 0.5, draw: () => { const sx = 9 * T - ox, sy = 18 * T - oy, p = f(sx, sy);
        p("#2a2a2a", 3, 9, 10, 8); p("#7c848c", 4, 10, 8, 6); p("#a8b0b8", 4, 10, 8, 1); p("#f0d040", 5, 12, 3, 1); p("#c0c0c0", 9, 13, 2, 2);
      } });
    }
  });
  on("draw:ground", (X, ox, oy) => {
    if (X.mapId !== "arden" || !X.g || !(X.cond && X.cond(ACT))) return; const T = X.TS || 16, g = X.g;
    const sx = 9 * T - ox, sy = 19 * T - oy;
    for (const dx of [4, 11]) { g.fillStyle = "#141414"; g.fillRect(sx + dx, sy + 10, 2, 3 * T - 6); g.fillStyle = "#3a3a3a"; g.fillRect(sx + dx, sy + 10, 1, 3 * T - 6); }
    g.fillStyle = "#141414"; g.fillRect(sx + 3, sy + 3 * T + 3, 4, 2); g.fillRect(sx + 10, sy + 3 * T + 3, 4, 2);
  });

  // ===========================================================================
  // CHAPTER 1: Seven Sharp (Lou Novak's box)
  // ===========================================================================
  Object.assign(G.scripts, {
    x5_hook: [
      ...N("A voice from down the side of the house you're passing, loud enough to stop a dog."),
      say("Lou", "You. The instrument man."),
      ...N("An old man on a back porch is waving a letter at you."),
      say("Lou", "My grandson showed me you on his telephone. You fix instruments. Come round. Step over the hose."),
      set("x5_met"),
      ["warp", "x5_yard", "entry"],
      // L1: you come round and step over the hose yourself; x5_meet plays when you reach Lou (x5_lou_talk)
      note("Lou, on his back porch."),
    ],
    // the door after seven: Tyler's mother until ten, then nobody you'd wake
    x5_door_shut: [
      IF("hour>=19&hour<22", [
        ...N("You knock. A woman in hospital scrubs opens the door with a dish towel over her shoulder. Lou's daughter. She has his jaw."),
        IF("questdone:qx5_coop", [
          IF("x5_linda_done", [say("Linda", "He's in. Seven in, seven out. Go home, Mr. Mercer.")], [
            say("Linda", "He told me. The four o'clock."),
            say("Linda", "Since {x5_fell}. I thought Tyler was getting up early."),
            ...N("She folds the towel and puts it back over the same shoulder."),
            say("Linda", "I'm going to let them both think I knew."),
            set("x5_linda_done"),
          ]),
        ], [
          say("Linda", "He's in for the night. Seven in, seven out. Come at seven, or at four when Tyler's home."),
          say("Linda", "And if he tries to come down those steps to show you something, stop him."),
        ]),
      ], [...N("Dark inside. Seven in, seven out, Lou said.")]),
    ],

    x5_meet: [
      IF("sun:night,dawn", [...N("A narrow back yard under the porch light: tomato stakes, a coiled hose, and in the middle of the lawn on four legs, a white louvered box the size of a beehive.")],
        [...N("A narrow back yard: tomato stakes, a coiled hose, and in the middle of the lawn on four legs, a white louvered box the size of a beehive.")]),
      IF("season:autumn,winter", [...N("The old man is in a lawn chair on the porch, a blanket over his knees and a cane hooked on the rail.")],
        [...N("The old man is in a lawn chair on the porch, a mug on the rail and a cane hooked beside it.")]),
      say("Lou", "Lou Novak. Cooperative observer. Arden One Northwest, since 1979."),
      say("Lou", "They let us go at the plant in '78. The weather service wanted a man with his mornings free."),
      ...N("He hands you the letter.",
        "NATIONAL WEATHER SERVICE. COOPERATIVE OBSERVER PROGRAM. STATION ARDEN 1 NW. Since {x5_fell} your daily maximum temperatures have averaged 2.4 degrees above surrounding stations. Please check your instruments and their exposure. A program manager will visit."),
      say("Lou", "Forty-seven years. Never a letter. Gene Hale checked his forecasts against my numbers every night he was on the air."),
      say("Orion", "Did anything change in {x5_fell}?"),
      say("Lou", "I fell down those steps in {x5_fell}. Hip. My daughter says the steps are where it happens, so I get the porch and the boy gets the box."),
      say("Lou", "Tyler. Seven sharp, before the bus. Every day."),
      IF("here:x5_ty_am", [...N("A boy in a hoodie with a backpack on one shoulder lifts a hand at you from the back door, and goes back in for something he forgot.")]),
      say("Lou", "So it's the thermometers. Or it's me, and they're being polite about it."),
      IF("party:cal", [
        say("Cal", "Arden One Northwest. That's the weather box in the Courier. HIGH, LOW, PRECIP. I always figured that was the airport."),
        say("Lou", "The airport's in Harlan. That's me."),
      ]),
      say("Orion", "Let me look at the box."),
      Q("qx5_coop", "start", "Lou Novak has read Arden's weather at seven every morning since 1979. Since his fall, the weather service says, his highs run 2.4 degrees warm, and his grandson Tyler has read the box."),
      note("The box, in the middle of Lou's lawn."),
    ],

    x5_lou_talk: [
      IF("questdone:qx5_coop", [
        IF("hour<8", [say("Lou", "Seven. I come out and look at it anyway.")], [
          IF("hour>=15&hour<17", [say("Lou", "Four o'clock. Write four.")], [say("Lou", "Go on. I'm watching it.")]),
        ]),
      ], [
        IF("!quest:qx5_coop", [IF("x5_met", [call("x5_meet")], [say("Lou", "Step over the hose.")])], [
          IF("!x5_box_seen", [say("Lou", "The box. Don't let the sun in when you open it.")], [
            IF("!x5_ice_done", [IF("has:x5_ice", [say("Lou", "Bucket's by the step. Go on.")], [say("Lou", "Ice, you said. Cal sells it by the door. Linda says he overcharges. He doesn't.")])], [
              IF("!x5_forms", [call("x5_forms")], [IF("x5_l_binder&!x5_ty_done", [IF("here:x5_ty_am|here:x5_ty_pm", [call("x5_l_remarks")], [call("x5_ask_tyler")])], [call("x5_ask_tyler")])]),
            ]),
          ]),
        ]),
      ]),
    ],

    // the box
    x5_box: [
      IF("questdone:qx5_coop", [
        IF("here:x5_ty_pm", [...N("The box. Tyler has the door open on the north side and is reading the maximum with his nose an inch from the glass.")],
          [...N("The box, white on its four legs. On the porch table, this month's form says TIME OF OBSERVATION: 4 PM, in a round hand.")]),
      ], [
        IF("!quest:qx5_coop", [...N("A white louvered box on four legs, standing in the lawn like it was here before the house.")], [
          IF("!x5_box_seen", [call("x5_box_look")], [
            IF("!x5_ice_done", [IF("has:x5_ice", [call("x5_icepoint")], [...N("The box. Ice first.")])],
              [...N("The box. Both thermometers back in their clips, reading true.")]),
          ]),
        ]),
      ]),
    ],
    x5_box_look: [
      ...N("You open the door on the north side, so the sun never gets in.",
        "Inside, two thermometers on a crossbar. The MAXIMUM, mercury, with a pinch in the bore so the column stays up at the day's high until somebody spins it down. The MINIMUM, red spirit, with a little glass index that the cold drags down and leaves behind.",
        "Fresh paint. Clean louvers. Nothing nesting. Both read sensibly for {time}, which proves nothing either way."),
      say("Orion", "Instruments first. I need ice and a bucket."),
      say("Lou", "I've got a bucket. Ice, Cal sells by the door."),
      set("x5_box_seen"),
      Q("qx5_coop", "step", "Lou's box is clean and well painted. Before anything else, check the thermometers against an ice point."),
      note("Ice. The chest freezer by Arden Service's door."),
    ],
    x5_icepoint: [
      ...N("Lou's bucket, the bag broken up with the heel of your hand, and enough water from the hose to make a slush you can't see through.",
        "You lift the maximum out of its clips and stand it in the slush up to its line. Then the minimum. Then you wait, because glass takes a while to believe the water."),
      W(900),
      ...N("A spin to bring the maximum's column down, then back into the slush. Thirty-two point oh. The minimum says thirty-two, near enough that you'd doubt your own eye before you doubted it."),
      IF("party:elise", [say("Elise", "Ice point. Cheapest standard there is. Everyone has one in the freezer and nobody uses it.")]),
      say("Orion", "They read true. Both of them."),
      say("Lou", "Then it's me."),
      say("Orion", "It isn't the thermometers. I haven't checked you yet."),
      say("Lou", "Go ahead and try."),
      say("Lou", "The forms are on the porch table. Every month back to '79. Linda wanted to throw out the early ones."),
      take("x5_ice"), set("x5_ice_done"),
      Q("qx5_coop", "step", "In an ice bath both of Lou's thermometers read 32.0. The instruments are true. Lou keeps the monthly forms on the porch table."),
    ],
    x5_table: [
      IF("x5_l_binder&!x5_ty_done", [IF("here:x5_ty_am|here:x5_ty_pm", [call("x5_l_remarks")], [call("x5_ask_tyler")])], [IF("x5_ice_done&!x5_forms", [call("x5_forms")], [
        ...N("A binder on the porch table: Lou's carbons of the RECORD OF CLIMATOLOGICAL OBSERVATIONS, one month to a page, back to 1979. The summer of 1993 is wavy where it got rained on."),
      ])]),
    ],
    x5_forms: [
      ...N("The binder. RECORD OF CLIMATOLOGICAL OBSERVATIONS, a month to a page. Lou's hand from 1979 to the middle of {x5_fell}: small, upright, every seven crossed.",
        "From {x5_fell}, a rounder hand. The same columns. At the top of every page, TIME OF OBSERVATION: 7 AM."),
      IF("party:nadia", [say("Nadia", "The handwriting changes and nothing else does. That's the page I'd read twice.")]),
      ...N("MAX, MIN, and AT OB: the temperature at the moment somebody stood at the box.",
        "{x5_pre}. {x5_preline} At seven the day is about as cold as it gets, and Lou's at-ob sits on the low every time.",
        "{x5_post}. {x5_postline}"),
      say("Orion", "Lou. At seven in the morning, is it ever {x5_ob} degrees in your yard?"),
      say("Lou", "In {x5_post}? Not at seven."),
      say("Orion", "Since {x5_fell} whoever read this box read it near the warmest part of the day. That's the afternoon."),
      IF("party:elise", [say("Elise", "And if you reset the maximum on a hot afternoon, tomorrow's line starts hot. The same afternoon gets counted twice. There's your two degrees.")]),
      say("Lou", "The boy reads it at seven. Before the bus."),
      say("Orion", "When's the bus?"),
      say("Lou", "Ten to eight. At the corner."),
      ...N("He looks at the box for a while."),
      say("Lou", "Ask him. I'd rather you asked him."),
      set("x5_forms"),
      Q("qx5_coop", "step", "Lou's forms: from the month he fell, a different hand, 7 AM every day, and an at-observation temperature sitting near the day's high. Somebody has been reading the box in the afternoon. Lou wants you to ask Tyler."),
      // L1: if Tyler's in the yard, you go and ask him yourself (x5_ty_talk); otherwise Lou finds him (x5_ask_tyler)
      IF("here:x5_ty_am|here:x5_ty_pm", [note("Tyler's in the yard. What time does he read the box?")], [note("Tyler. Before the bus, or after school.")]),
    ],
    // asking for Tyler, from Lou
    x5_ask_tyler: [
      IF("here:x5_ty_am|here:x5_ty_pm", [say("Lou", "He's right there. Ask him.")], [
        IF(SCHOOL + "&hour>=8&hour<15", [say("Lou", "He's at school. The bus brings him back a little after three.")], [
          IF("hour>=18", [say("Lou", "He's at the church thing, or the game, or his telephone. Come at seven or come at four.")], [
            say("Lou", "TYLER."),
            ...N("Lou bangs his cane on the porch rail, three times, like a man who has done it before."),
            ["spawn", "x5_ty_s", "tn_tyler", 5, 4, "down"],
            ...N("A window goes up and comes down. A minute later Tyler is in the back door in socks and a hoodie, holding a phone that's mostly dead."),
            IF("x5_l_binder", [call("x5_l_remarks")], [call("x5_tyler")]),
          ]),
        ]),
      ]),
    ],
    x5_ty_talk: [
      IF("x5_forms&!x5_ty_done&!x5_l_binder", [call("x5_tyler")], [
        IF("questdone:qx5_coop", [IF("hour<9", [say("Tyler", "Bus.")], [say("Tyler", "Four o'clock. I write four now.")])],
          [IF("hour<9", [say("Tyler", "I've got a bus. Ten to eight.")], [say("Tyler", "I'm doing the box. Don't open the door on the sunny side. He'll know.")])]),
      ]),
    ],

    // the end: Tyler and Lou
    x5_tyler: [
      IF("here:x5_ty_am", [...N("Tyler, at the back door: backpack on one shoulder, toast in his mouth. It's {time}.")], [
        IF("here:x5_ty_pm", [...N("Tyler, by the box with the clipboard, chewing a pencil.")]),
      ]),
      say("Orion", "Tyler. What time do you read the box?"),
      say("Tyler", "Seven."),
      say("Orion", "The at-ob on your days is {x5_ob}."),
      say("Tyler", "...What's an at-ob?"),
      say("Orion", "What it says when you're standing there. That column."),
      say("Tyler", "I just write what it says."),
      say("Lou", "Tyler."),
      W(900),
      say("Tyler", "Four. I read it at four. When I get home."),
      say("Tyler", "The bus is ten to eight. I'm not up at seven. And you have to spin the max one down and it doesn't always go, and I missed the bus twice the first week, and Mom said if I miss it again—"),
      say("Tyler", "So four. Same time every day. You said same time every day."),
      say("Lou", "I said seven."),
      say("Tyler", "You said seven and you said same time every day. I could only do one."),
      // L1: both happen; the player picks which first (the photos' 4 PM stamps read just as well after "Whatever time it was")
      ["choice", null, [
        ["Look at his phone", [call("x5_l_photos"), call("x5_l_why")]],
        ["Ask why he wrote seven", [call("x5_l_why"), call("x5_l_photos")]],
      ]],
      W(900),
      say("Lou", "Then you write four."),
      say("Tyler", "They'll know it's been wrong since {x5_fell}."),
      say("Lou", "They know now. That's why they wrote."),
      say("Lou", "They can work with four. There's a correction for afternoon readers. Seven, when it was four, they can't do anything with."),
      // L1: the binder is on the porch table, and you fetch it (x5_table / Lou). A Tyler Lou called out of the house
      // (a scene spawn) can't wait for that, so his version runs straight on.
      IF("here:x5_ty_am|here:x5_ty_pm", [set("x5_l_binder"), note("Lou wants the binder. It's on the porch table.")], [call("x5_l_remarks")]),
    ],
    x5_l_photos: [
      ...N("He holds up his phone: a picture of the box for every day since {x5_fell}, so his grandfather could see it was done. 4:02 PM. 3:58 PM. 4:00 PM. 4:01 PM.",
        "There's a week with no pictures, where the phone died. Then they start again."),
    ],
    x5_l_why: [
      say("Orion", "Why write seven?"),
      say("Tyler", "It's at the top of the form. TIME OF OBSERVATION. Seven."),
      say("Lou", "That's where you write the time, son. Whatever time it was."),
    ],
    x5_l_remarks: [
      ...N("You hand him the binder. In the REMARKS box on this month's page, slowly, in the upright hand:",
        "OBS TIME 4 PM SINCE {x5_fellU} 17. OBSERVER INJURED. READ BY T., GRANDSON. INSTRUMENTS CHECKED AT ICE POINT, OK.",
        "Then he gives the pencil to Tyler. Tyler crosses out the 7 at the top of the page and writes 4 PM, and after one look at his grandfather goes back through the binder to {x5_fell} and puts a line through every 7."),
      say("Tyler", "...Sorry."),
      say("Lou", "You didn't miss a day."),
      say("Tyler", "I missed the bus twice."),
      say("Lou", "That's not a day."),
      IF("here:x5_ty_am", [
        ...N("Tyler looks at his dead phone, then at the corner."),
        say("Tyler", "Bus."),
        ...N("He goes back through the house at a run. The front door bangs."),
        ["npc", "x5_ty_am", "hide"],
      ], [
        ...N("Tyler carries the binder back to the porch table and sets it down like it might spill, which is the first thing you've seen him do slowly."),
      ]),
      set("x5_ty_done"),
      W(600),
      say("Lou", "Forty-seven years. Three more and they send a man with a pin."),
      say("Lou", "I'll still come out at seven. Somebody ought to look at it at seven."),
      set("x5_coop_done"),
      Q("qx5_coop", "done", "Tyler has read Lou's box at four every afternoon since Lou's fall, the same time every day, and wrote seven because the form asked. The thermometers were true. The remarks box says so now, and the time column says four."),
    ],

    // the yard
    x5_gauge: [
      ...N("The rain gauge: a brass funnel on a steel can, eight inches across, with a cedar measuring stick in a clip on the post."),
      IF("quest:qx5_coop", [say("Lou", "Rain goes on the same line. Hundredths. The boy's good at the stick.")]),
    ],
    x5_vent: [
      ...N("The dryer vent, eight feet up the back wall, pointed at the fence and not at the box. Somebody thought about it."),
      IF("quest:qx5_coop", [say("Lou", "I put it there in 1981. The man from Columbus looked at it and nodded. That was the whole inspection.")]),
    ],
    x5_hedge: [
      ...N("Through the hedge, next door's patio. You pace it off from the box: twenty-six steps. Far enough that it would matter only if everything else were right."),
      IF("quest:qx5_coop&!x5_forms", [say("Lou", "That went in two summers ago. The letter says {x5_fell}.")]),
    ],
    x5_beds: [
      IF("season:summer", [...N("Tomatoes, staked with broom handles. Tyler tied them up. You can tell Lou told him how from the porch.")], [
        IF("season:spring", [...N("The beds turned over, and string run on pegs where the rows will go.")], [...N("Tomato beds, done for the year. The stakes are still in, holding up nothing.")]),
      ]),
    ],

    // the ice, at Arden Service
    x5_freezer: [
      IF(COOP + "&x5_box_seen&!x5_ice_done&!has:x5_ice", [
        ...N("The chest freezer by the door. ICE $2.49, in Cal's capitals, and a cigar box with a slot cut in the lid."),
        IF(CAL, [say("Cal", "Take a bag. On the house. Tell me how it comes out.")], [
          IF("here:pp_lonnie", [say("Lonnie", "Two forty-nine. In the box. I watch the box.")], [...N("Nobody at the counter. Two forty-nine goes in the box.")]),
        ]),
        give("x5_ice"),
        note("Back to Lou's box with the ice."),
      ], [...N("A chest freezer by the door, humming to itself. ICE $2.49, in Cal's capitals, and a cigar box with a slot cut in the lid.")]),
    ],
  });

  // ===========================================================================
  // CHAPTER 2: On the Needle (Royce's ticket)
  // ===========================================================================
  // Royce at the Lantern (14,4) and on the river dock (12,4). Gil at the Lantern (12,4), on the bench at arden 26,22.
  for (const [x, y] of [[13, 4], [15, 4], [14, 3], [11, 5]]) addEvent("lantern", { x, y, on: "step", script: "x5_ln_step", cond: ACT });
  for (const [x, y] of [[11, 4], [12, 5], [13, 4]]) addEvent("cy_river", { x, y, on: "step", script: "x5_royce_step", cond: ACT + "&here:royce&!questdone:qx5_royce" });
  for (const [x, y] of [[25, 22], [27, 22]]) addEvent("arden", { x, y, on: "step", script: "x5_gil_step", cond: ACT + "&here:gil&!questdone:qx5_tubes" });
  for (const [x, y] of [[39, 22], [41, 22]]) addEvent("arden", { x, y, on: "step", script: "x5_forks_car", cond: "quest:qx5_royce&!questdone:qx5_royce&!x5_forks&here:pp_ski" });
  addEvent("lantern", { x: 2, y: 3, on: "step", script: "x5_forks_ln", cond: "quest:qx5_royce&!questdone:qx5_royce&!x5_forks&here:pp_ski" });
  addEvent("arden_service", { x: 12, y: 5, on: "act", script: "x5_invoice", cond: "act>=5" });

  Object.assign(G.scripts, {
    x5_ln_step: [
      IF("here:royce&!quest:qx5_royce&!cy_martin_died", [call("x5_royce_hook")], [
        IF("here:royce&x5_inv&!questdone:qx5_royce", [call("x5_mile")], [
          IF("here:gil&!quest:qx5_tubes&!cy_martin_died", [call("x5_gil_hook")], [
            IF("here:gil&x5_tubes_seen&!questdone:qx5_tubes", [call("x5_gil_end")]),
          ]),
        ]),
      ]),
    ],
    x5_royce_step: [IF("!quest:qx5_royce&!cy_martin_died", [call("x5_royce_hook")], [IF("x5_inv", [call("x5_mile")])])],
    x5_gil_step: [IF("!quest:qx5_tubes&!cy_martin_died", [call("x5_gil_hook")], [IF("x5_tubes_seen", [call("x5_gil_end")])])],

    x5_royce_hook: [
      IF("here:cy_royce", [...N("Royce, on the dock. A ticket is clipped inside the lid of his tackle box, where he can see it.")],
        [...N("Royce, at the counter. A ticket lies face up beside his cup, where anybody can read it.")]),
      say("Royce", "Mercer. You measure things."),
      ...N("COUNTY SHERIFF. ROUTE 9 AT CR 19. 12:41 AM. 62 IN A 55. DEP. P. KOWALSKI."),
      say("Royce", "I have driven since 1968. I have never had a ticket. I drive the limit. On the needle."),
      say("Royce", "Friday, coming home from the river. Pete says the sheriff wants a car on 9 nights for a while. Too many strange cars in town."),
      say("Royce", "Nothing personal."),
      say("Royce", "I'm taking it to court in Harlan. First I'd like to know who's wrong. I'd like it to be Pete."),
      IF("here:gil", [say("Gil", "It's the cameras. Four between here and the interstate."), say("Royce", "It's a ticket, Gil. Pete wrote it with a pen.")]),
      say("Orion", "It could be. A radar gun reads the strongest thing in the beam, not the nearest. A semi on the far side of you, and you get the semi."),
      say("Royce", "There's always a semi on 9."),
      say("Orion", "I'd put money on the gun. Let me rule your truck out first, so it's in writing for Harlan. Who does it?"),
      say("Royce", "Cal. For years. He'll tell you there's nothing wrong with it."),
      Q("qx5_royce", "start", "Royce got a ticket on Route 9 at 12:41 AM: 62 in a 55. He has driven the limit, on the needle, since 1968, and would like the wrong instrument to be Deputy Kowalski's. I'd bet on the gun too. Cal has done Royce's truck for years."),
      note("Rule out Royce's truck. Cal's invoice book is on the counter at Arden Service."),
    ],
    x5_invoice: [
      IF("quest:qx5_royce&!x5_inv", [
        IF(CAL, [
          say("Orion", "Royce Wendt's ticket. I think Pete's radar caught a semi. I want his truck ruled out first."),
          say("Cal", "It's the tires."),
          say("Cal", "Wendt. Ranger. I know it without looking."),
          ...N("He looks anyway, licking a thumb through the carbons."),
          say("Cal", "2019. Four thirty-one by ten-fifties. Stock was two-fifteens. Taller tire, the wheel turns fewer times a mile, and the speedometer never hears about it."),
          say("Cal", "I told him. Eleven, twelve percent low. He said, 'Then I'll drive slower.'"),
          say("Orion", "Does he?"),
          say("Cal", "He drives exactly the limit. He's proud of it."),
          W(600),
          say("Cal", "Somebody walks in here with a theory every week. Usually it's me. First time I've had the carbon."),
        ], [
          ...N("Cal's carbon invoice book, held shut with a socket. You go looking for a clean bill of health. WENDT, ROYCE. RANGER. 2019. 4 x 31X10.50R15.",
            "Under it, in capitals: TOLD HIM SPEEDO READS LOW ABOUT 12%. HE SAYS HE'LL DRIVE SLOWER."),
          say("Orion", "...It isn't the gun."),
        ]),
        say("Orion", "Fifty-five on that needle is sixty-one, sixty-two."),
        set("x5_inv"),
        Q("qx5_royce", "step", "I bet on the deputy's radar. Cal's invoice book says otherwise: in 2019 Royce put taller tires on the Ranger, and Cal told him his speedometer would read about twelve percent low. Royce said he'd drive slower."),
        note("Royce. Ask him to drive you a mile."),
      ], [...N("Cal's carbon invoice book, held shut with a socket. Thirty years of oil changes, in pressure-copy blue.")]),
    ],
    x5_mile: [
      say("Orion", "Royce. Drive me a mile."),
      IF("here:cy_royce", [say("Royce", "After this cast.")], [say("Royce", "After this cup.")]),
      ["card", "Route 9."],
      IF("night", [...N("Route 9 in the headlights, out past the feed store, where the mile posts start. Royce gets the Ranger up to fifty-five and holds it there with both hands, as if the needle might try something.")],
        [...N("Route 9, out past the feed store, where the mile posts start. Royce gets the Ranger up to fifty-five and holds it there with both hands, as if the needle might try something.")]),
      ...N("Mile post twelve goes by and you start timing. Mile post thirteen. Fifty-eight seconds."),
      say("Orion", "A mile in fifty-eight seconds is sixty-two miles an hour."),
      say("Royce", "The needle says fifty-five."),
      say("Orion", "The tires say sixty-two. Cal told you in 2019."),
      say("Orion", "I'd have put money on Pete's gun."),
      say("Royce", "So would I. That's two of us and one mechanic."),
      ...N("Royce doesn't say anything for the next mile."),
      IF("x5_forks", [say("Orion", "Pete's gun is right too. I watched him check it with the forks.")]),
      say("Royce", "Seven years."),
      say("Royce", "Seven years doing sixty-two and telling Gil not to break the law."),
      say("Royce", "Don't tell Gil."),
      ["fade"],
      say("Royce", "I'll pay it. Pete was right. He doesn't need to hear it from me."),
      say("Royce", "From now on, fifty on the needle."),
      say("Orion", "That's fifty-six."),
      W(900),
      say("Royce", "...Forty-nine."),
      set("x5_mile"),
      Q("qx5_royce", "done", "Fifty-five on Royce's needle is sixty-two on Route 9: taller tires since 2019. I bet on the deputy's gun, and Cal had it on a carbon the whole time. Royce is paying the ticket and driving forty-nine on the needle."),
    ],
    // optional, nights: the radar and the forks
    x5_forks_car: [...N("Deputy Kowalski, on his corner by the park, eating something out of foil, the radar gun under his arm."), call("x5_forks")],
    x5_forks_ln: [...N("Deputy Kowalski, on his stool, with pie. The radar gun is in a case at his feet, because he doesn't leave it in the car."), call("x5_forks")],
    x5_forks: [
      say("Orion", "Royce Wendt's ticket."),
      say("Deputy Kowalski", "Sixty-two. I followed him a mile hoping I was wrong. He's the only man in Arden who uses his turn signal in his own driveway."),
      say("Orion", "Can I watch you check the gun?"),
      ...N("He takes two tuning forks out of a felt-lined box, stamped 35 MPH and 65 MPH. He rings the first on his knee and holds it in front of the radar. The display says 35. The second says 65."),
      say("Deputy Kowalski", "Start of every shift and the end. It's in the log, if Royce wants it for Harlan."),
      say("Deputy Kowalski", "Tell Royce I'm not sorry. Tell him nicely."),
      set("x5_forks"),
      Q("qx5_royce", "step", "Deputy Kowalski checks his radar against tuning forks every shift. The gun is right."),
    ],
  });

  // ===========================================================================
  // CHAPTER 3: Axles (Gil's camera)
  // ===========================================================================
  addEvent("arden", { x: 9, y: 18, on: "act", script: "x5_tubes", cond: ACT });
  Object.assign(G.scripts, {
    x5_gil_hook: [
      say("Gil", "Mercer. They put a camera on Main."),
      say("Orion", "Where?"),
      say("Gil", "By the Lantern. Two black hoses across the road and a box chained to the light pole. This week. The week you're all over the internet. You think that's a coincidence?"),
      say("Gil", "Go look. You're the engineer. Then come back and tell me it's nothing."),
      IF("here:royce&!questdone:qx5_royce", [say("Royce", "It's hoses, Gil."), say("Gil", "That's what a camera looks like now.")]),
      Q("qx5_tubes", "start", "Gil says the county put a camera on Main Street the week Orion's face was all over the internet: two black hoses across the road and a box chained to the light pole."),
      note("Gil's camera. The light pole between Arden Service and the Lantern."),
    ],
    x5_tubes: [
      ...N("Two black rubber hoses run across both lanes of Main, nailed down at the ends. A gray steel box is chained to the light pole: COUNTY ENGINEER. TRAFFIC COUNT. DO NOT DISTURB."),
      IF("!quest:qx5_tubes|x5_tubes_seen", [...N("Every car that crosses them goes thump-thump, thump-thump.")], [
        ...N("Road tubes. A tire crosses a hose and pushes a puff of air down it, and the box counts the puff. It counts axles. It doesn't know what a face is."),
        ...N("A sticker on the lid: QUESTIONS? and a county number."),
        ["sfx", "phone"],
        IF("wd:mon,tue,wed,thu,fri&hour>=8&hour<16", [
          say("County", "Engineer's office. Traffic."),
          say("Orion", "The counters on Main Street in Arden. What are they for?"),
          say("County", "Signal study. Main and Mill. We had calls about the light."),
          say("Orion", "How many calls?"),
          say("County", "Nine. Same number every time. Very consistent man."),
          say("County", "Your counts are way up this week, by the way. Something going on up there? A festival?"),
          say("Orion", "Something."),
          set("x5_tubes_live"),
        ], [
          ...N("The machine picks up."),
          say("Voicemail", "You've reached the county engineer, traffic section. If you're calling about the counters on Main Street in Arden, they are counting cars for a signal study at Main and Mill. They are not cameras."),
          say("Voicemail", "If you're calling about the light at Main and Mill, we have your messages. All of them. Thank you."),
        ]),
        set("x5_tubes_seen"),
        Q("qx5_tubes", "step", "Gil's camera is a pair of road tubes. They count axles for the county's signal study at Main and Mill, which somebody asked for by calling about the light."),
        note("Gil, at the Lantern."),
      ]),
    ],
    x5_gil_end: [
      say("Orion", "It counts axles, Gil. The county's studying the light at Main and Mill, because somebody kept calling them about it."),
      W(600),
      say("Gil", "That's what it says on the box."),
      say("Orion", "I called them."),
      IF("x5_tubes_live", [say("Orion", "Nine calls about the light, they said. One number."), say("Gil", "Eleven. Twice they didn't pick up."), say("Gil", "So they've got my number. And the same week, there's a box outside the Lantern.")],
        [say("Orion", "They've got a message on their machine for whoever keeps calling about the light."), say("Gil", "Nine times I call. They don't call back. They put a box outside the Lantern.")]),
      say("Orion", "It can't see anything, Gil. It's a hose."),
      say("Gil", "Then why's it chained to the pole?"),
      say("Orion", "So nobody takes it."),
      say("Gil", "Who takes a hose?"),
      IF("questdone:qar_traffic_light", [say("Gil", "And they'll find ninety-four seconds. You could've told them that on a napkin.")]),
      say("Gil", "Not driving over it."),
      IF("here:royce", [say("Royce", "You walk here, Gil."), say("Gil", "Then I'm not walking over it.")]),
      set("x5_tubes_done"),
      Q("qx5_tubes", "done", "Gil's camera counts axles for a signal study at Main and Mill. Gil asked for it himself, one call at a time. He'd like to know why it's chained to the pole, and he isn't driving over it."),
    ],
  });

  // ===========================================================================
  // THREAD 4: the parcel (no quest). Act V, any hour, on the Mercer front walk (arden 6,33), once Leah has talked to you.
  // ===========================================================================
  addEvent("arden", { x: 6, y: 33, on: "act", script: "x5_parcel", cond: "act==5&v_leah&v_kline&!x5_parcel" });
  (G.maps.arden.props = G.maps.arden.props || []).push({ x: 6, y: 33, t: "box", cond: "act==5&v_leah&v_kline&!x5_parcel" });
  G.items.x5_clock = { name: "Demaree's Alarm Clock", kind: "key", desc: "A wind-up alarm clock with a chrome bell, from a man in Terre Haute you have never met. It was his father's. It loses about a minute a week, unless somebody has moved the regulator." };
  G.barks.x5_ruth = { who: "ruth", act: 5, cond: "x5_parcel", r: 3, lines: ["Did it stop?", "Was it a clock? It was a clock."] };
  Object.assign(G.scripts, {
    x5_parcel: [
      ...N("A parcel on the front walk, brown paper and a great deal of tape. Stuck to the top, a yellow slip in Ruth's hand: IT TICKS. I DON'T CARRY THINGS THAT TICK TO THE DOOR. —R."),
      ...N("The return address is a rural route outside Terre Haute, Indiana. H. DEMAREE."),
      IF("party:cal", [say("Cal", "Don't open it. I'm serious. You're on the internet now.")]),
      ...N("You put your ear to it anyway. Five ticks a second, and not quite even: tick, then a tock that comes a little late. A balance wheel and a lever, running out of beat."),
      say("Orion", "It's a wind-up alarm clock. A cheap one. Somebody should set its beat."),
      IF("party:nadia", [say("Nadia", "Somebody should photograph the label first.")]),
      ...N("Inside, wrapped in a flannel shirt, a chrome-belled alarm clock with a scratched face, and an index card in pencil.",
        "MR. MERCER. SAW YOU ON THE COMPUTER EXPLAINING YOUR CLOCK TO A LOT OF PEOPLE WHO WERE YELLING. THIS ONE WAS MY FATHER'S. IT LOSES A MINUTE A WEEK. I'M 79 AND DONE ADJUSTING IT. H. DEMAREE."),
      ["choice", null, [
        ["Move the regulator a hair toward F", [...N("You take the back off with a thumbnail and nudge the little lever toward F, about the width of a pencil line. Then you wind it, and it goes on ticking out of beat, slightly faster.")]],
        ["Leave it the way he had it", [...N("You wind it and set it on the hall table. It goes on losing its minute a week.")]],
      ]],
      give("x5_clock"), set("x5_parcel"),
    ],
  });

  // ===========================================================================
  // Party talks
  // ===========================================================================
  Object.assign(G.talks, {
    x5_tk_fit: { who: ["elise"], map: ["arden", "ta_maple", "x5_yard", "lantern"], act: 5, cond: "v_elise&!a5_published", lines: [
      [null, "Elise checks her phone, then puts it in her pocket face down."],
      ["Orion", "The fit?"],
      ["Elise", "It's running."],
      ["Orion", "What does it say?"],
      ["Elise", "That it's running."],
    ] },
    x5_tk_tyler: { who: ["nadia"], map: ["x5_yard", "ta_maple"], act: "5-6", cond: "questdone:qx5_coop", lines: [
      ["Nadia", "The kid photographed every reading."],
      ["Orion", "For his grandfather."],
      ["Nadia", "Timestamped, near enough every day since {x5_fell}. Do you know how rare that is? I'd hire him."],
    ] },
    x5_tk_four: { who: ["elise"], map: ["x5_yard", "ta_maple", "arden"], act: "5-6", cond: "questdone:qx5_coop", lines: [
      ["Elise", "Four o'clock every day since {x5_fell}."],
      ["Orion", "At the wrong time."],
      ["Elise", "At the same wrong time. That I can correct. Most of what crosses my desk changes its mind halfway through."],
    ] },
    x5_tk_royce: { who: ["cal"], map: ["arden", "arden_service", "lantern"], act: "5-6", cond: "questdone:qx5_royce", lines: [
      ["Cal", "Royce came by. Wants stock tires back on the Ranger."],
      ["Orion", "Did you still have his old ones?"],
      ["Cal", "Sold them in 2019. He's getting new ones. He wants it in writing that they're stock."],
      ["Cal", "I wrote it on the invoice. He read it twice."],
    ] },
  });
})(window.GAME);

// ORION Retro expansion, A6: Kline, "We Don't Know" (content/x/86_kline.js). Prefix kl_ (maps, scripts, flags, items,
// enemies, troops, quests qkl_). Design: Design/EXPANSION.md §4.1 (Kline), §4.3 (kl_basement, High Water), §4.4 L18.
// Wound (STORY-BIBLE §2): Columbus, 2004. A flood death, a homily that said "I don't know", complaints, Arden.
//
// CHAPTERS
//   1  High Water (Acts II-V). The dungeon kl_basement (26x18), down the stairs at ta_parish (22,1).
//      Opens (script kl_hw_start, flag kl_hw_open) from the stairs or from Kline at the top of them, 07:00-22:00, by:
//        a. REAL rain: weather:rain,wet (raining now, or the ground still wet from it: E2's puddle flag, which lasts
//           some hours after rain stops: "the morning after"). Kline waits at the top of the stairs with buckets.
//        b. a dry day with Mrs. Lisowski in (Mon-Thu 9-13, her own hours in 22_arden_more.js): she shouts for him.
//        c. a dry day from story day 4 of the act on (actday>=4): Kline comes up from the basement; the water from the
//           last rain never went out. This is the fallback that keeps it from being unavailable for a whole act, and
//           it is the 07:00 Monday path (the quest simulator reaches actday 4 of Act II at 07:00).
//      If Orion mocked Kline and never apologized, Kline says he's got it (nothing opens; apologizing reopens it).
//      Route: four scripted fights, then The Sump (demoted headline: noRun, size 2, no boss flag), then Columbus over
//      the buckets (a cry beat, after the fight, never before one), then the float switch. Three enemy tiers by act
//      (II / III-IV / V on), tuned with tools/balance.js (see BALANCE).
//   2  The letter (Act VI on, kl_hw_done). Rectory kitchen, at breakfast (6-9) any day, or in the evening (17-21) once
//      the chairs evening has happened. Quest qkl_letter starts and ends here (07:00 Monday path: breakfast).
//   3  Eleven chairs, L18 (Act VI on). The hall, evenings 17-21 (Wednesday text on a real Wednesday, a reason on
//      other nights). MISSABLE FLAVOUR, no quest: it needs an evening, and the simulator holds 07:00.
// QUESTS  qkl_water "High Water" (II-V), qkl_letter "Twenty-Two Years" (VI on).
// FLAGS set here: kl_hw_open, kl_hw_in, kl_f1..kl_f4, kl_sump_done, kl_columbus, kl_hw_done, kl_letter_done,
//   kl_chairs_done, chest flags kl_c1..kl_c4. Read from others: mocked_kline, apologized_kline (arden.js),
//   tn_wed_done (20_town.js), tn_darlene_key (20_town.js).
// FOR A7 (Town voices): the eleven chairs are Gil, Royce, Bev, Dale, Mrs. Hale, Brother Lyle, Darlene, Tyler, Kline,
//   Orion, and one left empty. Flag kl_chairs_done once it has played. Tyler's phone is at 100% from then on.
// PUSHES (helpers only): ta_parish gets the stairs warp at (22,1), three Kline NPCs (stairs top, hall, kitchen) and
//   a bark for Mrs. Lisowski; church gets one Kline bark. Nothing else on other files' maps is touched.
// BALANCE  Act II normals 34-50 HP (party Lv 5), III-IV 70-100 (Lv 10), V 140-185 (Lv 17). The Sump is demoted-style
//   like The Gloss: noRun, size 2, explicit dp. tools/balance.js places The Sump by HP (not by act), so read its
//   row by tier: kl_t2_boss = Act II, kl_t3_boss = Acts III-IV, kl_t5_boss = Act V.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "enemies", "troops", "skills", "looks", "portraits", "barks", "talks"]) G[k] = G[k] || {};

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
  function addNpc(mapId, n) { const m = G.maps[mapId]; if (!m) return; const [x, y] = spot(mapId, n.x, n.y); (m.npcs = m.npcs || []).push(Object.assign({}, n, { x, y })); }
  function addWarp(mapId, w) { const m = G.maps[mapId]; if (!m) return; (m.warps = m.warps || []).push(w); }
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      get(x, y) { return (g[y] || [])[x]; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const W = (ms) => ["wait", ms];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const CH = (prompt, opts) => ["choice", prompt, opts];
  // the right tier for the act: II, III-IV, V on
  const TIER = (post, opts) => IF("act>=5", [["battle", "kl_t5_" + post, opts]], [IF("act>=3", [["battle", "kl_t3_" + post, opts]], [["battle", "kl_t2_" + post, opts]])]);

  // the trigger terms
  const WET = "weather:rain,wet";            // raining, or the ground still wet from rain (E2)
  const OK_KLINE = "!mocked_kline|apologized_kline";

  // ===========================================================================
  // Items, quests
  // ===========================================================================
  Object.assign(G.items, {
    kl_peaches: { name: "Canned Peaches", kind: "use", effect: { hp: 80 }, price: 0, desc: "From the food pantry's box for whoever bails. In light syrup, which is a lie. Restores 80 HP." },
  });
  Object.assign(G.quests, {
    qkl_water: { name: "High Water", region: "Arden", giver: "Father Kline", desc: "St. Brigid's basement floods every hard rain, and the sump pump at the far end won't start.", reward: "A dry basement" },
    qkl_letter: { name: "Twenty-Two Years", region: "Arden", giver: "Father Kline", desc: "A letter for Father Kline from Columbus.", reward: "None" },
  });

  // ===========================================================================
  // Enemies: High Water. Noise that lives in a wet basement. Three tiers (see BALANCE in the header).
  // ===========================================================================
  Object.assign(G.skills, {
    kl_since_58: { name: "Since 1958", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.9, desc: "Every theory about this basement since it was poured." },
    kl_backflow: { name: "Backflow", mp: 0, target: "self", type: "heal", stat: "wit", power: 2.2, desc: "It all comes back in." },
    kl_rising: { name: "Rising", mp: 0, target: "self", type: "buff", buff: { atk: 1.3 }, turns: 3, desc: "An inch an hour." },
  });
  const foe = (name, hp, atk, def, wit, spd, colors, skills, extra) =>
    Object.assign({ name, hp, atk, def, wit, spd, exp: Math.round(hp / 3), gold: Math.round(hp / 4), colors, size: 1, skills: skills || [] }, extra || {});
  const C = { drip: ["#7a9aaa", "#1a2a34", "#d8eef6"], tale: ["#c8a86a", "#3a2a14", "#f4e4c0"], mold: ["#6a7a4a", "#1e2614", "#c8d8a0"], act: ["#8a8aa0", "#20202e", "#e8e8f4"], sump: ["#3a5a6a", "#0a141a", "#a8d0e0"] };
  const D = {
    drip: "One drop every four seconds, somewhere behind the wall. Somebody timed it once and wrote it on the wall.",
    tale: "Pennies in the drain. Salt on the step. A St. Joseph statue buried upside down by the gutter, which is for selling houses, but somebody tried.",
    mold: "It came with the building. It has seniority.",
    act: "What the insurance letter called it in 1996. The parish council framed the letter.",
    sump: "Every theory anybody has had about this basement since 1958, standing in eight inches of water.",
  };
  const tiers = { 2: [1, 11, 4, 10], 3: [2.05, 15.5, 6, 15], 5: [3.85, 22.5, 9, 22] };
  for (const [t, [k, atk, def, wit]] of Object.entries(tiers)) {
    const hp = (n) => Math.round(n * k);
    Object.assign(G.enemies, {
      ["kl_drip" + t]: foe("Drip", hp(36), atk, def, wit, 15, C.drip, [{ id: "hiss", chance: 0.3 }], { weak: ["logic"], desc: D.drip }),
      ["kl_tale" + t]: foe("Old Wives' Tale", hp(44), atk + 1, def, wit + 2, 11, C.tale, [{ id: "spread", chance: 0.25 }], { weak: ["fact"], desc: D.tale, drop: { item: "coffee", chance: 0.2 } }),
      ["kl_mold" + t]: foe("Mildew", hp(48), atk, def + 1, wit, 6, C.mold, [{ id: "smear", chance: 0.3 }], { weak: ["warmth"], desc: D.mold }),
      ["kl_act" + t]: foe("Act of God", hp(50), atk + 2, def + 1, wit + 1, 9, C.act, [{ id: "lunge", chance: 0.2 }], { weak: ["evidence"], desc: D.act }),
    });
    G.troops["kl_t" + t + "_1"] = ["kl_drip" + t, "kl_drip" + t];
    G.troops["kl_t" + t + "_2"] = ["kl_tale" + t, "kl_mold" + t];
    G.troops["kl_t" + t + "_3"] = ["kl_act" + t, "kl_drip" + t];
    G.troops["kl_t" + t + "_4"] = ["kl_mold" + t, "kl_tale" + t, "kl_drip" + t];
  }
  Object.assign(G.enemies, {
    kl_sump2: foe("The Sump", 150, 13, 5, 13, 10, C.sump, [{ id: "kl_since_58", chance: 0.22 }, { id: "kl_backflow", chance: 0.1 }, { id: "kl_rising", chance: 0.15 }],
      { size: 2, exp: 220, gold: 0, dp: 70, weak: ["logic"], resist: ["faith"], desc: D.sump }),
    kl_sump3: foe("The Sump", 340, 18, 8, 18, 11, C.sump, [{ id: "kl_since_58", chance: 0.22 }, { id: "kl_backflow", chance: 0.1 }, { id: "kl_rising", chance: 0.15 }],
      { size: 2, exp: 440, gold: 0, dp: 140, weak: ["logic"], resist: ["faith"], desc: D.sump }),
    kl_sump5: foe("The Sump", 500, 25, 11, 26, 12, C.sump, [{ id: "kl_since_58", chance: 0.22 }, { id: "kl_backflow", chance: 0.1 }, { id: "kl_rising", chance: 0.15 }],
      { size: 2, exp: 900, gold: 0, dp: 260, weak: ["logic"], resist: ["faith"], desc: D.sump }),
  });
  Object.assign(G.troops, {
    kl_t2_boss: { enemies: ["kl_sump2"], bg: "dungeon" }, kl_t3_boss: { enemies: ["kl_sump3"], bg: "dungeon" }, kl_t5_boss: { enemies: ["kl_sump5"], bg: "dungeon" },
  });

  // ===========================================================================
  // MAP: kl_basement (26 x 18). "High Water". Down from the hall stairs at the top right; the sump is in the far
  // corner at the top left, so the scenes there sit above the dialogue box.
  // Route: landing -> corridor south (fight 1) -> boiler room and pantry -> corridor south (fight 2) -> the low hall,
  // west (fight 3) -> up the west passage (fight 4) -> the sump room. Branches: the costume room (west of the
  // landing), the old classroom and the choir room (south of the low hall), Kline's closet (off the west passage).
  // ===========================================================================
  const b = Grid(26, 18, "-");
  b.rect(19, 1, 6, 4, "t");                    // landing
  b.rect(10, 1, 8, 4, "t");                    // costume room (branch)
  b.set(18, 2, "t"); b.set(18, 3, "t");        // landing -> costumes
  b.rect(21, 5, 2, 2, "t");                    // corridor south (fight 1)
  b.rect(13, 7, 12, 4, "t");                   // boiler room, pantry shelves at the east end
  b.rect(13, 11, 2, 1, "t");                   // corridor south (fight 2)
  b.rect(1, 12, 24, 2, "t");                   // the low hall (fight 3 at x 8)
  b.rect(4, 14, 10, 3, "t");                   // the old classroom (branch)
  b.rect(17, 14, 8, 3, "t");                   // choir room (branch)
  b.rect(1, 6, 2, 6, "t");                     // the west passage (fight 4)
  b.rect(4, 8, 6, 3, "t"); b.set(3, 10, "t");  // Kline's closet (branch)
  b.rect(1, 1, 8, 5, "t");                     // the sump room
  b.set(24, 1, "X");                           // stairs up
  // furniture
  for (const x of [10, 11, 13, 14, 16, 17]) b.set(x, 1, "k");             // costume racks
  b.set(22, 1, "z");                                                      // breaker panel
  b.set(17, 8, "q"); b.set(18, 8, "q"); b.set(17, 9, "q"); b.set(18, 9, "q"); // the boiler
  b.set(15, 9, "a");                                                      // a column with the marks
  for (let y = 7; y <= 10; y++) b.set(24, y, "k");                        // pantry shelves
  for (const [x, y] of [[6, 15], [8, 15], [10, 15], [12, 15]]) b.set(x, y, "j"); // school desks
  b.set(12, 16, "P"); b.set(13, 16, "P");                                 // stored pews
  for (const x of [18, 19, 20, 21]) b.set(x, 16, "k");                    // choir robe rack
  for (const x of [5, 6, 7]) b.set(x, 8, "k");                            // Kline's shelf (the Perugia box, the mysteries)
  // water: deeper toward the sump
  for (const [x, y] of [[16, 10], [13, 11], [12, 12], [10, 13], [8, 12], [6, 13], [5, 12], [3, 12], [2, 13], [1, 11], [2, 9], [1, 7], [2, 6],
    [1, 5], [3, 5], [4, 4], [6, 4], [2, 3], [7, 3], [5, 3], [20, 15], [22, 14], [7, 14]]) if (b.get(x, y) === "t") b.set(x, y, "/");
  b.rect(2, 1, 3, 2, "~");                                                // the pit
  b.set(7, 1, "u");                                                       // the laundry sink
  b.set(8, 1, "E");                                                       // the pump's controller
  for (const [x, y] of [[4, 16], [13, 7], [23, 10], [24, 16]]) b.set(x, y, "E"); // chests
  G.maps.kl_basement = {
    name: "St. Brigid's Basement", music: "dungeon", dark: true, tiles: b.rows(), entry: [23, 2],
    markers: { entry: [23, 2], sump: [5, 2] },
    amb: { any: "rain_in:0.35+hvac:0.25" },
    npcs: [
      { id: "kl_bkline", x: 5, y: 2, look: "kline", dir: "left", talk: "kl_sump_kline", gesture: "hold:flashlight", cond: "kl_hw_open&!kl_hw_done" },
    ],
    events: [
      { x: 23, y: 2, on: "step", script: "kl_hw_in", cond: "!kl_hw_in" },
      { x: 22, y: 1, on: "act", script: "kl_breakers" },
      { x: 11, y: 1, on: "act", script: "kl_costumes" }, { x: 16, y: 1, on: "act", script: "kl_costumes" },
      { x: 5, y: 8, on: "act", script: "kl_perugia" }, { x: 6, y: 8, on: "act", script: "kl_perugia" }, { x: 7, y: 8, on: "act", script: "kl_shelf" },
      { x: 12, y: 16, on: "act", script: "kl_pews" }, { x: 13, y: 16, on: "act", script: "kl_pews" },
      { x: 17, y: 9, on: "act", script: "kl_boiler" }, { x: 18, y: 9, on: "act", script: "kl_boiler" },
      { x: 15, y: 9, on: "act", script: "kl_marks" },
      { x: 18, y: 16, on: "act", script: "kl_robes" }, { x: 19, y: 16, on: "act", script: "kl_robes" },
      { x: 3, y: 2, on: "act", script: "kl_pump", cond: "!kl_hw_done" }, { x: 3, y: 2, on: "act", script: "kl_pump_after", cond: "kl_hw_done" },
      { x: 8, y: 1, on: "act", script: "kl_controller" },
      { x: 7, y: 1, on: "act", script: "kl_sink" },
      { x: 4, y: 16, on: "act", script: "kl_c1", cond: "!kl_c1" },
      { x: 13, y: 7, on: "act", script: "kl_c2", cond: "!kl_c2" },
      { x: 23, y: 10, on: "act", script: "kl_c3", cond: "!kl_c3" },
      { x: 24, y: 16, on: "act", script: "kl_c4", cond: "!kl_c4" },
      // the route's four fights, both lanes of each gap
      ...[[[21, 6], [22, 6], 1], [[13, 11], [14, 11], 2], [[8, 12], [8, 13], 3], [[1, 8], [2, 8], 4]].flatMap(([p, q, n]) => [p, q].map(([x, y]) => ({ x, y, on: "step", script: "kl_f" + n, cond: "kl_hw_open&!kl_f" + n }))),
    ],
    warps: [{ x: 24, y: 1, to: "ta_parish", at: "basement" }],
    props: [
      { x: 20, y: 4, t: "boxes" }, { x: 9, y: 9, t: "box" }, { x: 20, y: 2, t: "bucket" }, { x: 11, y: 12, t: "puddle" },
      { x: 6, y: 1, t: "bucket" }, { x: 4, y: 3, t: "bucket", cond: "kl_hw_open&!kl_hw_done" }, { x: 6, y: 2, t: "lantern", cond: "!kl_hw_done" },
    ],
    lights: [{ id: "kl_bulb1", x: 21, y: 2, r: 40 }, { id: "kl_bulb2", x: 16, y: 8, r: 46 }, { id: "kl_bulb3", x: 10, y: 12, r: 40 },
      { id: "kl_bulb4", x: 6, y: 2, r: 44, cond: "!kl_hw_done" }, { id: "kl_bulb5", x: 5, y: 3, r: 54, cond: "kl_hw_done" }],
  };
  for (let n = 1; n <= 4; n++) G.scripts["kl_f" + n] = [TIER(String(n), { noRun: true }), set("kl_f" + n)];

  // ===========================================================================
  // Pushes onto ta_parish (R1's hall) and the church
  // ===========================================================================
  // the stairs: open once High Water has started; until then the lock script decides
  addWarp("ta_parish", { x: 22, y: 1, to: "kl_basement", at: "entry", cond: "kl_hw_open", locked: "kl_stairs" });
  // Kline at the top of the stairs on a wet day, waders and two buckets (Acts II-V, 07:00-22:00)
  addNpc("ta_parish", { id: "kl_kline_top", x: 20, y: 4, look: "kline", dir: "right", talk: "kl_top", hour: "7-22", gesture: "carry:bucket",
    cond: "act>=2&act<6&!kl_hw_open&" + WET });
  // Act VI on: the hall in the evening (the chairs), the kitchen at breakfast and, after the chairs, in the evening
  addNpc("ta_parish", { id: "kl_kline_hall", x: 8, y: 4, look: "kline", dir: "left", talk: "kl_chairs", hour: "17-21", cond: "act>=6&!kl_chairs_done" });
  addNpc("ta_parish", { id: "kl_kline_k1", x: 17, y: 4, look: "kline", dir: "down", talk: "kl_letter", hour: "6-9", pose: "sit", idle: "read", cond: "act>=6&kl_hw_done&!kl_letter_done" });
  addNpc("ta_parish", { id: "kl_kline_k2", x: 17, y: 4, look: "kline", dir: "down", talk: "kl_letter", hour: "17-21", pose: "sit", idle: "read", cond: "act>=6&kl_hw_done&!kl_letter_done&kl_chairs_done" });
  Object.assign(G.barks, {
    kl_lis_sump: { who: "ta_lisowski", map: "ta_parish", act: "2-5", cond: "!kl_hw_open", lines: ["The sump's not fine.", "Ask him about the sump."] },
    kl_kline_pump: { who: "kline", map: "church", cond: "kl_hw_done&weather:rain", lines: ["Hear that? Pump.", "Runs on its own now."] },
  });
  Object.assign(G.talks, {
    kl_talk_basement: { who: ["cal", "nadia"], map: "kl_basement", prio: 1,
      lines: [["Cal", "Every church basement smells like this. Coffee and wet carpet."], ["Nadia", "There's no carpet."], ["Cal", "There was."]] },
  });

  // ===========================================================================
  // Scripts
  // ===========================================================================
  Object.assign(G.scripts, {
    // ---------------------------------------------------------------- the way in
    kl_stairs: [
      IF("act>=2&act<6&!kl_hw_done", [
        IF(WET, [call("kl_open_wet")], [
          IF("here:ta_lisowski", [call("kl_open_lis")], [
            IF("actday>=4", [call("kl_open_dry")], [
              ...N("The basement door won't give. A sign on it: CLOSED, WATER."),
              IF("hour>=7&hour<22", [...N("Somebody's taped a second sign under it, smaller: FATHER HAS THE KNACK.")]),
            ]),
          ]),
        ]),
      ], [...N("The basement door won't give. It sticks in the frame, the way it does.")]),
    ],
    kl_top: [call("kl_open_wet")],
    kl_open_wet: [
      IF(OK_KLINE, [
        IF("weather:rain", [
          ...N("Father Kline at the top of the basement stairs, in a Browns sweatshirt and a pair of fishing waders, with a bucket in each hand. Down below you can hear water moving."),
          say("Kline", "Mr. Mercer. You've got hands. It's coming in."),
        ], [
          ...N("Father Kline at the top of the basement stairs, in a Browns sweatshirt and a pair of fishing waders, with a bucket in each hand."),
          say("Kline", "It stopped raining hours ago. Nobody told the basement."),
        ]),
        call("kl_hw_start"),
      ], [call("kl_open_no")]),
    ],
    kl_open_lis: [
      IF(OK_KLINE, [
        say("Mrs. Lisowski", "FATHER."),
        ["spawn", "kl_s_kline", "kline", 17, 4, "right"],
        ...N("A door bangs somewhere in the rectory. Father Kline comes through the kitchen in a cardigan and fishing waders."),
        ["move", "kl_s_kline", "to:22,2", { face: "up" }],
        say("Mrs. Lisowski", "He wants the basement."),
        say("Orion", "I don't—"),
        say("Mrs. Lisowski", "He wants the basement."),
        say("Kline", "It's been standing since the last rain. The pump won't run. I've stopped going down there so it can't see me give up."),
        call("kl_hw_start"),
      ], [call("kl_open_no")]),
    ],
    kl_open_dry: [
      IF(OK_KLINE, [
        ["move", "player", "to:22,3", { face: "up" }], ["spawn", "kl_s_kline", "kline", 22, 1, "down", { gesture: "carry:bucket" }],
        ...N("Somebody's coming up the basement stairs. Father Kline, in fishing waders, holding an empty bucket."),
        say("Kline", "It's been standing since the last rain. You'd think it would leave on its own. It's had days."),
        call("kl_hw_start"),
      ], [call("kl_open_no")]),
    ],
    kl_open_no: [
      ...N("Father Kline is at the top of the basement stairs with a bucket in each hand."),
      say("Kline", "Mr. Mercer. I've got it, thank you."),
      ...N("He has not got it."),
    ],
    kl_hw_start: [
      say("Kline", "The pump's at the far end, past the boiler. It won't start, and I've run out of things to say to it."),
      say("Orion", "Did you check the—"),
      say("Kline", "I checked that it was off. Then I checked again."),
      IF("party:cal", [say("Cal", "I've got a wet-vac in the truck."), say("Kline", "Is it in the truck now?"), say("Cal", "It's in the shop."), say("Kline", "Then it's a bucket.")]),
      set("kl_hw_open"),
      Q("qkl_water", "start", "St. Brigid's basement is flooded and the sump pump at the far end won't start. Father Kline has buckets."),
      CH("Go down?", [
        ["Take a bucket", [say("Kline", "I'll go first. I know where the step is. Mostly where it is."), ["sfx", "door"], ["warp", "kl_basement", "entry"]]],
        ["Not now", [say("Kline", "It'll be there. It's very patient. Stairs whenever you like.")]],
      ]),
    ],
    kl_hw_in: [
      set("kl_hw_in"),
      ...N("Eight steps down. The ninth is under water."),
      ...N("A bare bulb on a cord and a smell of wet cardboard. Father Kline's flashlight is going away ahead of you, toward the far end."),
    ],

    // ---------------------------------------------------------------- the basement, looking
    kl_breakers: [...N("The breaker panel. Every switch is labeled in Mrs. Lisowski's capitals. One just says ?. Nobody has ever flipped it to find out.")],
    kl_costumes: [IF("kl_hw_done", [...N("Pageant costumes in garment bags, hung high. Somebody has moved the donkey head up to the top shelf.")],
      [...N("Pageant costumes in garment bags, hung high on the racks. The bottoms of the bags are wet. Two kings and a shepherd, and the third king is a cardboard crown on a hook.")])],
    kl_perugia: [...N("A box on the shelf: T. KLINE, PERUGIA '76. Italian grammar books and an exercise book in a young man's handwriting."),
      ...N("Someone has corrected every page of it in red pencil, very neatly.")],
    kl_shelf: [...N("A box of donated paperback mysteries. In every one you open, the last page is folded down.")],
    kl_pews: [...N("Two pews from the church, retired to the basement. One has a brass plate: IN MEMORY OF THE HALLORAN FAMILY. The Hallorans have moved to Florida.")],
    kl_boiler: [...N("The boiler, 1958, about the size of a car. Somebody's put a strip of masking tape on it with a name: GERALD.")],
    kl_marks: [...N("Pencil lines up the column, with years: '96, '11, '18. The newest one, this year's, is a hand higher than the rest.")],
    kl_robes: [IF("kl_hw_done", [...N("Choir robes drying on a rack. Somebody's turned the hems out.")], [...N("Choir robes on a rolling rack. The hems are dark to the knee, all of them, the same line.")])],
    kl_sink: [...N("A laundry sink. The drain gurgles when you look at it.")],
    kl_controller: [IF("kl_hw_done", [...N("The pump's controller. The light is green, which seems to be the light it's supposed to be.")],
      [...N("The pump's controller, with a light on it. The light is red. Kline has put a holy card on top of it, face up.")])],
    kl_pump_after: [...N("The sump pit. The water's down at the bottom where it belongs, and the pump hums now and then, minding it.")],
    kl_c1: [...N("The teacher's desk, from when there was a school. In the drawer: a field-trip first aid kit and a hand warmer, never used."), give("first_aid"), give("hand_warmer"), ["sfx", "item"], set("kl_c1")],
    kl_c2: [...N("The custodian's shelf: a can of oil and a thermos somebody's been meaning to come back for since the last pancake breakfast."), give("coffee", 2), give("energy_drink"), ["sfx", "item"], set("kl_c2")],
    kl_c3: [...N("A box on the pantry floor with a card in Mrs. Lisowski's capitals: FOR WHOEVER BAILS."), give("kl_peaches", 3), ["sfx", "item"], set("kl_c3")],
    kl_c4: [...N("A box of choir supplies at the end of the rack: cough drops and a pitch pipe. Also smelling salts, which a choir should not need."), give("smelling_salts"), give("field_notes"), ["sfx", "item"], set("kl_c4")],

    // ---------------------------------------------------------------- the sump: the fight, Columbus, the float
    kl_sump_kline: [
      IF("!kl_sump_done", [call("kl_sump")], [IF("!kl_columbus", [call("kl_columbus")], [say("Kline", "The float. Have a look. I'd only bless it.")])]),
    ],
    // the dungeon's headline (demoted per BATTLES.md: noRun, no boss flag, big sprite)
    kl_sump: [
      ...N("The sump pit is a hole in the floor the size of a manhole cover, full to the lip. The pump is somewhere at the bottom of it, saying nothing."),
      ...N("Kline is beside it with his flashlight, looking at it the way you look at a dog that won't come."),
      say("Kline", "I unplugged it and plugged it back in. Then I said a prayer to St. Florian, who's meant to do floods. He does fires too. He's busy."),
      W(500),
      ...N("The water in the pit moves. It isn't the way water moves."),
      say("Kline", "Did you see—"),
      TIER("boss", { noRun: true }),
      ...N("The pit is just a pit again, full to the lip."),
      set("kl_sump_done"),
      Q("qkl_water", "step", "Something came up out of the sump pit. It went back down. The water didn't."),
      ...N("Kline holds out a bucket."),
    ],
    // the cry beat (STORY-BIBLE §3): after the fight, never before one
    kl_columbus: [
      ["bars", true],
      ["gesture", "kl_bkline", "carry:bucket"], ["gesture", "player", "carry:bucket"],
      ...N("You bail. Kline bails. A bucket goes into the pit, comes up heavy, goes into the laundry sink, and the sink takes it slowly."),
      ...N("After a while you have a rhythm. Kline has a worse one, and keeps it."),
      say("Kline", "Columbus. Two thousand four. The river came up in the night. A man drove into it on a road he drove to work every day."),
      say("Kline", "Kevin. He was thirty-one. I'd done his wedding the June before."),
      ...N("He fills the bucket. He doesn't lift it."),
      W(900),
      say("Kline", "They wanted me to know why. I didn't. I said so. I'd say it again."),
      W(900),
      ...N("He lifts the bucket. Water slops over the rim onto his waders. He doesn't look down."),
      say("Orion", "What happened?"),
      say("Kline", "People wrote to the bishop. The bishop sent me here."),
      W(900),
      ...N("Two more buckets. The pit doesn't notice."),
      say("Kline", "You fix things. When something stops and nobody can tell you why, what do you do?"),
      say("Orion", "Look at the dumb parts first."),
      say("Kline", "Then go and look at the dumb parts."),
      ["bars", false],
      set("kl_columbus"),
      Q("qkl_water", "step", "Kline told you about Columbus over the buckets. Now the pump: look at the simple parts first."),
    ],
    kl_pump: [
      IF("!kl_sump_done", [...N("The sump pit, full to the lip. Kline's flashlight is pointed at it, as if that helps.")], [
        IF("!kl_columbus", [...N("The pit's still full. Kline is holding out a bucket.")], [
          ["pose", "player", "lie"],
          ...N("You lie down on the wet floor and put your arm into the pit up to the shoulder. The cold stops your breath."),
          ...N("The pump is where it should be. So is the float switch, on its cord. The cord has wrapped itself once around the discharge pipe, so the float can't rise."),
          ...N("As far as the pump knows, the pit is empty."),
          W(600),
          ...N("You unhook it. The float bobs up, and the pump coughs and starts."),
          W(900),
          ["pose", "player", "kneel"],
          ...N("The water in the pit begins, slowly, to go down."),
          say("Kline", "That's all it was?"),
          say("Orion", "That's all it was."),
          ...N("He watches the water go down for longer than it needs watching."),
          say("Kline", "Good. I like it when it's that."),
          set("kl_hw_done"),
          ["gold", 80],
          Q("qkl_water", "done", "It was the float. Its cord had caught on the pipe. Father Kline told you about Columbus, 2004, over the buckets: they wanted him to know why, and he didn't."),
        ]),
      ]),
    ],

    // ---------------------------------------------------------------- Act VI: the letter
    kl_letter: [
      Q("qkl_letter", "start", "Father Kline had a letter from Columbus."),
      IF("hour<12", [...N("The rectory kitchen. Father Kline at the table with toast he isn't eating and a letter he's read before, by the creases.")],
        [...N("The rectory kitchen. Father Kline at the table with a mug of tea and a letter he's read before, by the creases.")]),
      say("Kline", "Mr. Mercer. Have you got a minute? I've had a letter."),
      ...N("He flattens the letter with the side of his hand."),
      say("Kline", "It's from Annie. Kevin's sister. She sat on the aisle at the funeral and held her mother's coat the whole Mass."),
      say("Kline", "\"Father Kline. My son is being confirmed in the spring at St. Aloysius. He's taking Kevin for his name. He picked it himself.\""),
      say("Kline", "\"I'd like you to come, if you can, and if they let you.\""),
      W(900),
      say("Kline", "\"Everybody explained it to us. You were the only one who didn't explain it to us.\""),
      W(1200),
      IF("hour<12", [["move", "kl_kline_k1", "to:16,2", { face: "up" }]], [["move", "kl_kline_k2", "to:16,2", { face: "up" }]]),
      ...N("He folds it on the old creases. Then he gets up and fills the kettle, which was already full."),
      say("Orion", "Will you go?"),
      say("Kline", "I'll have to ask the bishop."),
      ...N("He takes a pen from the jar and writes something small at the bottom of the letter, under her name. You can't read it from here."),
      set("kl_letter_done"),
      Q("qkl_letter", "done", "A letter from Columbus, twenty-two years on. Kevin's sister wants Father Kline at her son's confirmation. He's going to ask the bishop."),
    ],

    // ---------------------------------------------------------------- Act VI: eleven chairs (L18)
    kl_chairs: [
      ["fade"],
      // staging: the circle around the hall table (stools at 3,3 5,3 3,5 5,5; the table at 4,4)
      ["spawn", "kl_s_bev", "woman2", 4, 2, "down", { pose: "sit" }], ["spawn", "kl_s_gil", "man1", 3, 3, "right", { pose: "sit" }],
      ["spawn", "kl_s_royce", "man2", 5, 3, "left", { pose: "sit" }], ["spawn", "kl_s_hale", "hale", 2, 4, "right", { pose: "sit" }],
      ["spawn", "kl_s_dale", "cy_dale", 3, 5, "right", { pose: "sit", gesture: "write" }], ["spawn", "kl_s_lyle", "preacher", 5, 5, "left", { pose: "sit" }],
      ["spawn", "kl_s_darlene", "scientist", 6, 2, "down", { pose: "sit", gesture: "hold:cup" }],
      ["pose", "kl_kline_hall", "sit", { at: [6, 4], face: "left" }], ["prop", 5, 1, "steam"],
      IF("wd:wed", [...N("Wednesday evening. The hall.")], [
        ...N("{weekday} evening. The hall."),
        say("Kline", "It was Wednesdays. Then Gil came on a Thursday by mistake, and Royce came to get him, and they both stayed. Now it's most nights."),
      ]),
      ...N("Folding chairs in a circle that's had to become an oval. Six with ST. BRIGID'S stenciled on the back, five without."),
      ...N("Gil and Royce, with Bev in the chair between them, because that's where Bev sits. Mrs. Hale and her cushion. Dale Purcell from Night Line, with a notepad. Brother Lyle, who has his own pulpit and came anyway."),
      IF("tn_darlene_key", [...N("Darlene, retired, at her first evening thing in thirty-seven years.")], [...N("Darlene from the lab, who says she's here for the coffee.")]),
      ["spawn", "kl_s_tyler", "tn_tyler", 5, 7, "up"], ["move", "kl_s_tyler", "to:4,6", { face: "up" }], ["pose", "kl_s_tyler", "sit", { face: "up" }], ["gesture", "kl_s_tyler", "hold:phone"],
      ...N("Tyler comes in last and sits down. His phone, face up on his knee, says 100%."),
      say("Tyler", "I bought a charger."),
      W(600),
      say("Kline", "I've had to buy chairs."),
      IF("tn_wed_done", [...N("Mrs. Hale laughs so hard she has to put her coffee down. Again.")], [...N("Mrs. Hale laughs so hard she has to put her coffee down.")]),
      say("Gil", "They're not even stenciled."),
      say("Royce", "They're chairs, Gil."),
      ["pose", "player", "sit", { at: [2, 6], face: "up" }],
      ...N("You sit in the tenth one. The eleventh stays empty. Kline doesn't fold it."),
      set("kl_chairs_done"),
    ],
  });
})(window.GAME);

// ORION Retro, expansion package P2: Arden Town. Prefix tn_. Quests: all qar_ (21).
// Story bible: Design/STORY-BIBLE.md §9.1 P2. Laugh beats L1 L2 L4 L5 L6 L10 L11 L12 L16; cry beats C1 C3 C7 C8 C9.
// Pushes onto: arden, mercer_house, lantern, church, field_lab, arden_bakery, arden_bank, arden_mart, valley_motel, arden_airport.
// New maps: tn_school, tn_evan_house, tn_dana_house, tn_break_room, tn_gate_hut.
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "quests", "disciplines", "portraits"]) G[k] = G[k] || {};

  // ===========================================================================
  // Placement helpers (bible §9.0 rule 5), plus exact-tile variants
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
  // a ring of step events on exact tiles (skips solid or occupied tiles instead of drifting)
  function addSteps(mapId, pts, script, cond) {
    const m = G.maps[mapId]; if (!m) return;
    for (const [x, y] of pts) { const ch = (m.tiles[y] || "")[x]; if (!ch || solid(ch) || taken(m, x, y)) continue; (m.events = m.events || []).push({ x, y, on: "step", script, cond }); }
  }
  // scripted walk-ons that share one start tile (only one is ever visible at a time)
  function addNpcExact(mapId, n) { const m = G.maps[mapId]; if (!m) return; (m.npcs = m.npcs || []).push(Object.assign({}, n)); }
  const lookOf = (mapId, id, fb) => (((G.maps[mapId] || {}).npcs || []).find((n) => n.id === id) || {}).look || fb;

  // ===========================================================================
  // Script shorthands
  // ===========================================================================
  const say = (who, t) => ["say", who, t];
  const N = (...lines) => lines.map((t) => ["say", null, t]);
  const S = (who, ...lines) => lines.map((t) => ["say", who, t]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (prompt, opts) => ["choice", prompt, opts];
  const set = (f) => ["set", f];
  const unset = (f) => ["unset", f];
  const give = (i, n) => ["give", i, n || 1];
  const take = (i, n) => ["take", i, n || 1];
  const obj = (t) => ["objective", t];
  const call = (s) => ["call", s];
  const Q = (id, op, line) => (line ? ["quest", id, op, line] : ["quest", id, op]);
  // T0, real time: "Morning, Orion." / "Afternoon, ..." / "Evening, ..." by the real hour
  const HELLO = (who, rest) => IF("hour>=5&hour<12", [say(who, "Morning, " + rest)], [IF("time:afternoon", [say(who, "Afternoon, " + rest)], [say(who, "Evening, " + rest)])]);
  const mv = (who, path) => ["move", who, path];
  const em = (who, kind) => ["emote", who, kind];
  const face = (who, d) => ["face", who, d];
  const W = (ms) => ["wait", ms];
  const note = (t) => ["note", t]; // L1: a side-scene pointer (banner only; the main objective is left alone)
  const teach = (d) => [["discipline", "orion", d], IF("party:elise", [["discipline", "elise", d]]), IF("party:nadia", [["discipline", "nadia", d]]), IF("party:cal", [["discipline", "cal", d]])];
  const chests = {};
  function chest(flag, text, items, gold) {
    chests[flag] = [...N(...[].concat(text)), ...items.map(([i, n]) => give(i, n)), ...(gold ? [["gold", gold]] : []), ["sfx", "item"], set(flag)];
    return flag;
  }
  const chestEv = (x, y, flag) => ({ x, y, on: "act", script: flag, cond: "!" + flag });

  // ===========================================================================
  // Looks and portraits
  // ===========================================================================
  Object.assign(G.looks, {
    tn_josie: { hair: "#3a2414", skin: "#f0c8a2", shirt: "#e0608a", pants: "#3a4a7a", style: "long", small: true },
    tn_kaylee: { hair: "#e0b050", skin: "#f3d2b6", shirt: "#7ac0e0", pants: "#6a3a6a", style: "long", small: true },
    tn_tyler: { hair: "#2a1a10", skin: "#d9a982", shirt: "#3c3c44", pants: "#2a3a5a", style: "hood" },
    tn_dana: { hair: "#7a4220", skin: "#f3cfae", shirt: "#2a4a6a", pants: "#2a2a35", style: "bun" },
    tn_ray: { hair: "#9a9a9a", skin: "#e6bc96", shirt: "#f2f2ee", pants: "#3a3a3a", style: "bald" },
    tn_paulsen: { hair: "#1a1a1a", skin: "#dfb48c", shirt: "#8a3a32", pants: "#2a2a30", style: "short" },
    tn_crossing: { hair: "#c8c8c8", skin: "#f0ccb0", shirt: "#e8e030", pants: "#2a3a5a", style: "cap" },
    tn_board: { hair: "#5a4a3a", skin: "#eac4a0", shirt: "#5a5a6a", pants: "#2a2a35", style: "short" },
    tn_hollis: { hair: "#8a8a8a", skin: "#a8744f", shirt: "#4a6a5a", pants: "#2a3a3a", style: "cap" },
  });
  Object.assign(G.portraits, {
    Gil: lookOf("lantern", "counter_man1", "man1"), Royce: lookOf("lantern", "counter_man2", "man2"), Bev: lookOf("lantern", "diner_regular", "woman2"),
    Darlene: lookOf("field_lab", "lab_tech", "scientist"), Ruth: lookOf("arden", "mailcarrier", "mail"), "Brother Lyle": lookOf("arden", "preacher", "preacher"),
    Kim: lookOf("arden_bakery", "bakery_clerk", "woman2"), Ray: "tn_ray", Josie: "tn_josie", Dana: "tn_dana", Tyler: "tn_tyler", Paulsen: "tn_paulsen",
    Kaylee: "tn_kaylee", "Mrs. Dobbs": "tn_crossing", "Board Chair": "tn_board", Hollis: "tn_hollis", Dennis: "man3",
  });

  // ===========================================================================
  // Items (key items are Ledger entries: each says only what is established)
  // ===========================================================================
  Object.assign(G.items, {
    tn_binder: { name: "Darlene's Binder", kind: "key", desc: "Darlene Pruitt's own log: everything she put in the company log and went home from, 1989 onward. Lent, not given." },
    tn_darlene_1994: { name: "Darlene's 1994 Line", kind: "key", desc: "Darlene's handwriting, 2 March 1994: 'GPS ref step ~5 ms, 03:17 UTC.' The tape was reused in 1995. This proves Darlene wrote it. Nothing else." },
    tn_archive_key: { name: "Main-Site Archive Key", kind: "key", desc: "A brass key with a paper tag in Darlene's hand: MAIN SITE. They changed the badges in 2011. They never changed the locks." },
    tn_normal_rock: { name: "A Normal Rock", kind: "key", desc: "From Evan's driveway on Foundry Lane. He says it's the reference. As far as anyone can establish, it is a rock." },
    tn_b4_crackers: { name: "B4 Crackers", kind: "key", desc: "Peanut butter crackers from the field lab machine. Best by 2019. They dropped on a Tuesday. Nobody touched it." },
    tn_reading_glasses: { name: "Leah's Reading Glasses", kind: "key", desc: "Drugstore readers, one arm taped. They go to Dana's house, on Walnut." },
    tn_drawings: { name: "Twelve Drawings", kind: "key", desc: "Twelve drawings by Leah's second graders, for the Savings & Loan lobby. Several are horses." },
    tn_sky_letter: { name: "Envelope: OCCUPANT, THE SKY", kind: "key", desc: "Addressed in green crayon. A dinosaur sticker where the stamp should be. Ruth is required by federal law to try." },
    tn_lyle_letter: { name: "Lyle's Letter", kind: "key", desc: "Four lines to Rachel Amos, in Brother Lyle's careful print. Sealed. Stamped. Not preached." },
    tn_paint: { name: "Cloud Gray, One Gallon", kind: "key", desc: "Eggshell, mixed at Arden Mart. The swatch on the study wall says 4/23." },
  });
  G.shops.tn_bakery_ray = ["coffee", "ar_pie", "sy_cruller"];

  // ===========================================================================
  // Enemy: the gate hut boss (Act I)
  // ===========================================================================
  Object.assign(G.skills, {
    tn_arc_flash: { name: "Arc Flash", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.5, status: { id: "static", chance: 0.3, turns: 3 } },
    tn_nuisance_trip: { name: "Nuisance Trip", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 0.8 },
  });
  G.enemies.tn_ground_fault = {
    name: "Ground Fault", hp: 90, atk: 8, def: 3, wit: 7, spd: 7, exp: 40, gold: 30, dp: 14, colors: ["#60c0ff", "#1a2a3a", "#ffe060"], size: 2,
    weak: ["logic"], skills: [{ id: "tn_arc_flash", chance: 0.25 }, { id: "tn_nuisance_trip", chance: 0.2 }, { id: "loop", chance: 0.1 }],
    drop: { item: "first_aid", chance: 1 },
    desc: "Somewhere in the housing, current is going home the wrong way. It isn't malicious. It's wet.",
  };
  G.troops.tn_t_ground_fault = { enemies: ["tn_ground_fault"], bg: "night" };

  // ===========================================================================
  // Quests (all 21 qar_)
  // ===========================================================================
  const q = (name, giver, desc, reward) => ({ name, region: "Arden", giver, desc, reward });
  Object.assign(G.quests, {
    qar_cloud_gray: q("Cloud Gray", "The swatch", "A paint swatch beside the study window: CLOUD GRAY, and Leah's handwriting, 4/23.", "Resolve: Dinner's at Seven. Paint Chip: Cloud Gray."),
    qar_art_room: q("Half the Art Room", "Leah", "The school board wants half of Leah's art room for storage.", "BRAEV (Kid's Drawing)"),
    qar_sit_still: q("Sit Still", "Leah", "Leah has three rules. One of them is about glitter.", "Discipline: Recess Duty"),
    qar_dana_says_hi: q("Dana Says Hi", "Leah", "Leah left her reading glasses at home. She's at Dana's, on Walnut.", "Care Package x2"),
    qar_gate_motor: q("Rain Isn't a Personal Insult", "Evan", "The Plant Road gate motor is dead, and it's raining.", "Discipline: Workaday. Hi-Vis Vest."),
    qar_science_fair: q("Error Bars", "Evan", "Josie Cole's volcano needs a real scientist. Evan says I'm what they've got.", "Honorable Mention Ribbon"),
    qar_cole_file: q("Frank Cole, 1978", "Evan", "Frank Cole spent twelve years on a grievance file.", "None"),
    qar_reference: q("The Reference", "Evan", "Evan said not to make it a thing.", "A Normal Rock. B4 Crackers."),
    qar_b4: q("B4", "The vending machine", "Peanut butter crackers, $1.25. They lean. They do not fall.", "Something, eventually"),
    qar_put_it_in_the_log: q("Put It in the Log", "Darlene Pruitt", "Thirty-nine years of everything Darlene put in the log and went home from.", "Discipline: Night Shift. A key."),
    qar_pie: q("What Kind of Pie", "Sarah", "Sarah won't say what kind of pie it is.", "Slice of the Unknown x3. Thermos of Lantern Coffee."),
    qar_traffic_light: q("Timed Against Us", "Gil", "Gil says the light at Main and Mill is timed against him personally.", "Stopwatch"),
    qar_booth_four: q("The Committee", "Bev", "Booth Four has had one argument a week for thirty years. Somebody has to check.", "Booth Four Membership Card"),
    qar_night_counter: q("The Night Counter", "Sarah", "Sarah's back is out. Somebody has to cover ten to two.", "Bottomless Cup"),
    qar_investigator_pie: q("Off Duty", "Investigator Paulsen", "One of the two polite men is at the Lantern counter, eating pie.", "None"),
    qar_wreath: q("Since a Christmas Nobody Remembers", "Mrs. Hale", "Mrs. Hale's wreath has been up for years. Gene put it up.", "Gene Hale's WKRD Jacket"),
    qar_wednesday: q("The Wednesday Thing", "Father Kline", "Adult formation, Wednesdays at seven. Four chairs and the coffee.", "Discipline: Pastoral"),
    qar_browns: q("Sunday Ticket", "Evan", "Browns at one. Kline's coming.", "Thermos of Lantern Coffee"),
    qar_preacher_letter: q("Four Sentences", "Brother Lyle Amos", "The park preacher has a daughter who doesn't call.", "Lyle's Pocket Testament"),
    qar_page_eleven: q("Page Eleven", "Nadia", "N.R., carved into the Lantern's back booth in 2004. A correction on page eleven in 2011.", "Resolve: Correction, Page One. 'Page Eleven' (Framed)."),
    qar_return_to_sender: q("Occupant, the Sky", "Ruth", "An envelope in green crayon, addressed to OCCUPANT, THE SKY.", "Ruth's Postal Satchel"),
  });

  // ===========================================================================
  // NEW MAP: THE GATE HUT (16 x 10, Act I mini-dungeon)
  // ===========================================================================
  G.maps.tn_gate_hut = {
    name: "Plant Road Gate Hut", music: "dungeon", dark: true,
    tiles: [
      "----------------",
      "-kEk-tEEEt-tkkE-",
      "-ttt-ttttt-tttt-",
      "-~tt-ttttt-tt~~-",
      "-~tt-tt_tt-ttt~-",
      "-ttt-ttttt-tttt-",
      "--t---ttt---t---",
      "-tttttttttttttt-",
      "-tKKttttttttttE-",
      "-------D--------",
    ],
    entry: [7, 8], markers: { entry: [7, 8] },
    npcs: [],
    events: [
      { x: 7, y: 8, on: "step", script: "tn_gh_enter", cond: "!tn_gh_seen" },
      { x: 2, y: 1, on: "act", script: "tn_gh_panel" },
      { x: 14, y: 1, on: "act", script: "tn_gh_junction" },
      { x: 7, y: 1, on: "act", script: "tn_gh_motor" },
      { x: 2, y: 8, on: "act", script: "tn_gh_bench" },
      { x: 12, y: 1, on: "act", script: "tn_gh_shelf" },
      chestEv(14, 8, chest("tn_c_gh", "A milk crate of Evan's truck stock under the bench: two coffees in a thermos bag, a first aid kit, and a roll of electrical tape he will ask for back.", [["coffee", 2], ["first_aid", 1]])),
    ],
    warps: [{ x: 7, y: 9, to: "arden", x2: 32, y2: 8, cond: "!tn_gate_in", locked: "tn_gh_locked" }],
  };

  // ===========================================================================
  // NEW MAP: THE BREAK ROOM (12 x 8). Lab door (acts I-IV) and a side door to Plant Road.
  // ===========================================================================
  G.maps.tn_break_room = {
    name: "Field Lab Break Room", music: "lab",
    tiles: [
      "------------",
      "-kq_u_K_vkn-",
      "-__________-",
      "-__jj___jj_-",
      "-__jj___jj_-",
      "-__________-",
      "-hh___p____-",
      "-----D----D-",
    ],
    entry: [5, 6], markers: { entry: [5, 6], side: [10, 6] },
    npcs: [
      { id: "tn_dennis", x: 8, y: 5, look: "man3", dir: "up", talk: "tn_dennis", cond: "act<5" },
      { id: "tn_darlene_br", x: 4, y: 2, look: "scientist", dir: "down", talk: "tn_darlene_br", cond: "act==5" },
      { id: "tn_evan_br", x: 7, y: 2, look: "evan", dir: "down", talk: "tn_evan_br", cond: "act==5" },
      { id: "tn_cw1", x: 2, y: 5, look: "woman1", dir: "right", talk: "tn_cw1", cond: "act==5" },
      { id: "tn_cw2", x: 9, y: 2, look: "man2", dir: "down", talk: "tn_cw2", cond: "act==5" },
    ],
    events: [
      { x: 10, y: 6, on: "step", script: "tn_retire", cond: "act==5&!tn_darlene_key&!tn_l_cake" },
      { x: 1, y: 1, on: "act", script: "tn_br_cork" },
      { x: 2, y: 1, on: "act", script: "tn_br_fridge" },
      { x: 6, y: 1, on: "act", script: "tn_br_coffee" },
      { x: 8, y: 1, on: "act", script: "tn_br_tv" },
      { x: 3, y: 3, on: "act", script: "tn_br_table" },
      chestEv(10, 1, chest("tn_c_br", "The cabinet under the TV. Somebody's emergency stash: energy drinks, a sleeve of crackers that aren't from B4, and a sticky note that says NOT DENNIS'S.", [["energy_drink", 2], ["coffee", 1]])),
    ],
    warps: [
      { x: 5, y: 7, to: "field_lab", x2: 5, y2: 8, cond: "act<5", locked: "tn_br_locked" },
      { x: 10, y: 7, to: "arden", x2: 29, y2: 6 },
    ],
  };

  // ===========================================================================
  // NEW MAP: EVAN'S HOUSE (14 x 10). Kitchen, Josie's room, living room.
  // ===========================================================================
  G.maps.tn_evan_house = {
    name: "Evan's House", music: "home",
    tiles: [
      "--------------",
      "-KoKuq_-kB__n-",
      "-______-_B__p-",
      "-_jj___-rr__K-",
      "-_jj___-rr___-",
      "-______---_---",
      "-hh_rrrr___kp-",
      "-___rrrr__v__-",
      "-p__________p-",
      "------D-------",
    ],
    entry: [6, 8], markers: { entry: [6, 8] },
    npcs: [
      { id: "tn_josie_in", x: 11, y: 4, look: "tn_josie", dir: "down", talk: "tn_josie_in", cond: "act>=6" },
    ],
    events: [
      { x: 6, y: 8, on: "step", script: "tn_evh_enter" },
      { x: 5, y: 1, on: "act", script: "tn_evh_fridge" },
      { x: 2, y: 3, on: "act", script: "tn_evh_table" },
      { x: 11, y: 6, on: "act", script: "tn_evh_photo" },
      { x: 12, y: 3, on: "act", script: "tn_evh_desk" },
      { x: 10, y: 7, on: "act", script: "tn_evh_tv" },
      { x: 9, y: 1, on: "act", script: "tn_evh_bed" },
      chestEv(3, 1, chest("tn_c_evh", "The snack cabinet. Two energy drinks Trish bought, which Evan has labelled EVAN'S in a different pen, and a first aid kit with a Browns sticker on it.", [["energy_drink", 2], ["first_aid", 1]])),
    ],
    warps: [{ x: 6, y: 9, to: "arden", x2: 13, y2: 11 }],
  };

  // ===========================================================================
  // NEW MAP: DANA'S HOUSE ON WALNUT (12 x 9)
  // ===========================================================================
  G.maps.tn_dana_house = {
    name: "Dana's House", music: "home",
    tiles: [
      "------------",
      "-kknv__qou_-",
      "-__________-",
      "-_hhh___jj_-",
      "-_rrr___jj_-",
      "-_rrr______-",
      "-p________p-",
      "-__________-",
      "-----D------",
    ],
    entry: [5, 7], markers: { entry: [5, 7] },
    npcs: [{ id: "tn_dana", x: 7, y: 4, look: "tn_dana", dir: "left", talk: "tn_dana_talk", cond: "act>=5" }],
    events: [
      { x: 5, y: 7, on: "step", script: "tn_dana_scene", cond: "has:tn_reading_glasses" },
      // L1: the couch (Dana: "Sit anyway"); act on it, or walk onto the rug in front of it
      ...[[2, 3], [3, 3], [4, 3]].map(([x, y]) => ({ x, y, on: "act", script: "tn_l_dana_couch", cond: "tn_l_sit&!tn_dana_done" })),
      ...[[2, 4], [3, 4], [4, 4]].map(([x, y]) => ({ x, y, on: "step", script: "tn_l_dana_couch", cond: "tn_l_sit&!tn_dana_done" })),
      { x: 9, y: 3, on: "act", script: "tn_dana_table" },
      { x: 4, y: 1, on: "act", script: "tn_dana_tv" },
      { x: 3, y: 1, on: "act", script: "tn_dana_dresser" },
      chestEv(1, 1, chest("tn_c_dana", "Dana's shelf. A principal's emergency kit in a pencil box: aspirin, two granola bars, smelling salts, and a laminated card that says NO.", [["smelling_salts", 1], ["coffee", 2]])),
    ],
    warps: [{ x: 5, y: 8, to: "arden", x2: 61, y2: 33 }],
  };

  // ===========================================================================
  // NEW MAP: ARDEN ELEMENTARY (24 x 16). Art room (west), gym (east), hallway.
  // ===========================================================================
  G.maps.tn_school = {
    name: "Arden Elementary", music: "town",
    tiles: [
      "------------------------",
      "-kkktutkk-PPPPPPPPPPPPP-",
      "-tttttttK-_____________-",
      "-tjjttjjt-_____________-",
      "-tjjttjjt-_____KKK_____-",
      "-tttttttt-_____________-",
      "-tjjttjjt-__PPPP_PPPP__-",
      "-tjjttjjt-_____________-",
      "-rrrttttt-__PPPP_PPPP__-",
      "-rrrtttpt-_____________-",
      "----t----------__-------",
      "-tttttkkkkktttttttkkkkk-",
      "-tttttttttttttttttttttt-",
      "-tttttttttttttttttttttt-",
      "-pttttttttttttttttttttp-",
      "------------D-----------",
    ],
    entry: [12, 14], markers: { entry: [12, 14], gym: [16, 7] },
    npcs: [
      { id: "tn_hollis", x: 20, y: 12, look: "tn_hollis", dir: "left", wander: true, talk: "tn_hollis" },
      // Act II budget meeting
      { id: "tn_board_m", x: 16, y: 3, look: "tn_board", dir: "down", talk: "tn_board_talk", cond: "act==2&quest:qar_art_room&!tn_art_meeting" },
      { id: "tn_dana_m", x: 14, y: 3, look: "tn_dana", dir: "down", talk: "tn_dana_school", cond: "act==2&quest:qar_art_room&!tn_art_meeting" },
      { id: "tn_member_m", x: 18, y: 3, look: "woman3", dir: "down", talk: "tn_board_talk", cond: "act==2&quest:qar_art_room&!tn_art_meeting" },
      { id: "tn_leah_m", x: 14, y: 5, look: "leah", dir: "up", talk: "tn_leah_school", cond: "act==2&quest:qar_art_room&!tn_art_meeting" },
      { id: "tn_parent_m1", x: 12, y: 7, look: "man1", dir: "up", talk: "tn_parent", cond: "act==2&quest:qar_art_room&!tn_art_meeting" },
      { id: "tn_parent_m2", x: 20, y: 7, look: "woman2", dir: "up", talk: "tn_parent", cond: "act==2&quest:qar_art_room&!tn_art_meeting" },
      // Act V science fair
      { id: "tn_josie_fair", x: 13, y: 5, look: "tn_josie", dir: "down", talk: "tn_josie_fair", cond: "act>=5&tn_volcano_done&!tn_fair_done" },
      { id: "tn_evan_fair", x: 12, y: 5, look: "evan", dir: "down", talk: "tn_evan_fair", cond: "act>=5&tn_volcano_done&!tn_fair_done" },
      { id: "tn_judge", x: 16, y: 3, look: "woman3", dir: "down", talk: "tn_judge", cond: "act>=5&tn_volcano_done&!tn_fair_done" },
      // Act VI vote
      { id: "tn_board_v", x: 16, y: 3, look: "tn_board", dir: "down", talk: "tn_board_talk", cond: "act==6&tn_art_meeting&!tn_art_vote" },
      { id: "tn_dana_v", x: 14, y: 3, look: "tn_dana", dir: "down", talk: "tn_dana_school", cond: "act==6&tn_art_meeting&!tn_art_vote" },
      { id: "tn_leah_v", x: 14, y: 5, look: "leah", dir: "up", talk: "tn_leah_school", cond: "act==6&tn_art_meeting&!tn_art_vote" },
      { id: "tn_kaylee_v", x: 13, y: 9, look: "tn_kaylee", dir: "up", talk: "tn_parent", cond: "act==6&tn_art_meeting&!tn_art_vote" },
      { id: "tn_kid_v", x: 12, y: 9, look: "kid", dir: "up", talk: "tn_parent", cond: "act==6&tn_art_meeting&!tn_art_vote" },
    ],
    events: [
      { x: 12, y: 14, on: "step", script: "tn_school_in" },
      { x: 8, y: 2, on: "act", script: "tn_art_desk" },
      { x: 1, y: 1, on: "act", script: "tn_art_shelf" },
      { x: 3, y: 1, on: "act", script: "tn_art_clock" },
      { x: 5, y: 1, on: "act", script: "tn_art_sink" },
      { x: 2, y: 3, on: "act", script: "tn_art_tables" },
      { x: 16, y: 4, on: "act", script: "tn_gym_podium" },
      { x: 11, y: 1, on: "act", script: "tn_gym_bleachers" },
      { x: 8, y: 11, on: "act", script: "tn_hall_case" },
      chestEv(7, 1, chest("tn_c_school", "The supply shelf. Behind forty pairs of safety scissors: a lost-and-found box with a thermos of coffee in it, still warm, and a first aid kit with a gold star on the lid.", [["coffee", 2], ["first_aid", 1]])),
    ],
    warps: [{ x: 12, y: 15, to: "arden", x2: 28, y2: 17 }],
  };

  // ===========================================================================
  // PUSHES ONTO EXISTING MAPS
  // ===========================================================================
  // --- Arden (town) ---
  addNpc("arden", { id: "tn_evan_gate", x: 33, y: 8, look: "evan", dir: "left", talk: "tn_evan_gate", cond: "act==1&a1_elise&!tn_gate_done" });
  addNpc("arden", { id: "tn_crossing", x: 27, y: 17, look: "tn_crossing", dir: "down", talk: "tn_crossing" });
  // summer (real date): no crossing guard, so the lane itself opens the school for the board sessions and the rec fair.
  // Weekdays 7-21: the summer board meets mornings or evenings, the rec department runs its fair through the day.
  addSteps("arden", [[26, 15], [27, 15], [28, 15], [29, 15]], "tn_summer_lane",
    "season:summer&wd:mon,tue,wed,thu,fri&hour>=7&hour<21&act>=2&act<=6&!tn_art_vote");
  addNpc("arden", { id: "tn_josie_out", x: 12, y: 12, look: "tn_josie", dir: "up", talk: "tn_josie_volcano", cond: "act>=5&quest:qar_science_fair&!tn_volcano_done" });
  addNpc("arden", { id: "tn_kaylee", x: 44, y: 26, look: "tn_kaylee", dir: "down", talk: "tn_kaylee", cond: "act>=2" });
  addSteps("arden", [[31, 7], [32, 7]], "tn_plant_road", "act==1|act==5");
  // the break room's side door at the west end of the lab (the break room's own exit lands at 29,6)
  G.maps.arden.warps.push({ x: 29, y: 5, to: "tn_break_room", x2: 10, y2: 6, cond: "act==5&tn_retire_seen&!tn_darlene_key", locked: "tn_side_door" });
  addSteps("arden", [[31, 6], [32, 6]], "tn_b4_glass", "act>=5&badge_narrowed&quest:qar_b4&!tn_b4_glass");
  addEvent("arden", { x: 13, y: 10, on: "act", script: "tn_evan_side" });
  addSteps("arden", [[14, 11], [16, 11], [14, 12], [15, 12], [16, 12]], "tn_evan_step", "act>=5&!tn_evan_wait");
  addSteps("arden", [[11, 32], [11, 33], [12, 33], [13, 33], [11, 34], [12, 34], [13, 34]], "tn_hale_walk", "act>=2");   // Mrs. Hale stands at 12,32, off the sidewalk
  // Main and Mill: the three signal poles arden.js draws (north-west 26,18; south-west 26,23 with the button; south-east 29,23)
  addEvent("arden", { x: 26, y: 18, on: "act", script: "tn_tl_a", cond: "quest:qar_traffic_light&!tn_tl_1" });
  addEvent("arden", { x: 26, y: 23, on: "act", script: "tn_tl_b", cond: "quest:qar_traffic_light&!tn_tl_2" });
  addEvent("arden", { x: 29, y: 23, on: "act", script: "tn_tl_c", cond: "quest:qar_traffic_light&!tn_tl_3" });
  { const pts = []; for (let y = 19; y <= 22; y++) for (let x = 31; x <= 35; x++) pts.push([x, y]); addSteps("arden", pts, "tn_ruth", "act>=2"); }
  addNpc("arden", { id: "tn_lyle7", x: 41, y: 27, look: lookOf("arden", "preacher", "preacher"), dir: "down", talk: "tn_lyle7", cond: "act==7&tn_lyle_reply" });
  addSteps("arden", [[40, 27], [42, 27], [41, 26], [41, 28]], "tn_lyle_ring", "act>=5&act<7");
  addSteps("arden", [[62, 33], [62, 34]], "tn_walnut", "has:tn_reading_glasses");
  addSteps("arden", [[1, 20], [1, 21], [62, 20], [62, 21], [44, 42], [45, 42]], "tn_p11_story", "act>=3&act<6&party:nadia&tn_p11_1&!tn_p11_story");
  addSteps("arden", [[44, 19]], "tn_p11_door", "act>=3&party:nadia&tn_p11_story&!tn_p11_done");

  // --- The Mercer house ---
  addSteps("mercer_house", [[11, 11]], "tn_mh_home");
  addSteps("mercer_house", [[3, 5]], "tn_tuesday", "act==2&!tn_tuesday");
  addSteps("mercer_house", [[2, 4], [3, 4], [4, 4], [5, 4]], "tn_mh_care", "tn_cloud_gray");
  addSteps("mercer_house", [[1, 3], [2, 3], [3, 3], [4, 3], [5, 3]], "tn_idk_night", "act==7&cy_answer_beaten&!tn_idk_night");
  addSteps("mercer_house", [[5, 9], [3, 9], [4, 8], [4, 10], [5, 8], [5, 10], [3, 8], [3, 10]], "tn_magnet", "has:ow_magnet&!tn_magnet_given");
  addEvent("mercer_house", { x: 23, y: 2, on: "act", script: "tn_swatch" });
  addEvent("mercer_house", { x: 17, y: 1, on: "act", script: "tn_box1", cond: "act==5&tn_paint_bought&!tn_box1" });
  addEvent("mercer_house", { x: 16, y: 3, on: "act", script: "tn_box2", cond: "act==5&tn_paint_bought&!tn_box2" });
  addEvent("mercer_house", { x: 21, y: 1, on: "act", script: "tn_box3", cond: "act==5&tn_paint_bought&!tn_box3" });
  addEvent("mercer_house", { x: 18, y: 1, on: "act", script: "tn_binder_read", cond: "has:tn_binder&!tn_c1_read" });
  addEvent("mercer_house", { x: 5, y: 7, on: "act", script: "tn_fridge" });
  addEvent("mercer_house", chestEv(3, 1, chest("tn_c_closet", "The bedroom closet. Behind Leah's winter coats, on a hanger of its own: your old work polo, the one with the Arden Field Systems logo before they changed the font.", [["sy_work_polo", 1]])));
  addEvent("mercer_house", chestEv(1, 4, chest("tn_c_nightstand", "The nightstand drawer. Every house has two junk drawers. This is the other one: a pocket screwdriver, a pen that writes better than it should, and a receipt for a lamp you returned.", [["sy_screwdriver", 1], ["sy_lucky_pen", 1]])));
  addNpc("mercer_house", { id: "tn_leah_c3", x: 18, y: 6, look: "leah", dir: "up", talk: "tn_leah_c3", cond: "tn_c3_leah&!tn_c3_over" });
  addNpcExact("mercer_house", { id: "tn_evan_ss", x: 11, y: 11, look: "evan", dir: "up", talk: "tn_evan_ss", cond: "tn_ss_evan&!tn_ss_evan_out" });

  // --- Arden Field Systems ---
  addNpc("field_lab", { id: "tn_darlene", x: 17, y: 4, look: lookOf("field_lab", "lab_tech", "scientist"), dir: "up", talk: "tn_darlene", cond: "tn_darlene_named&act<5" });
  addEvent("field_lab", { x: 16, y: 3, on: "act", script: "tn_bench05", cond: "act<5" });
  addEvent("field_lab", { x: 9, y: 6, on: "act", script: "tn_b4" });
  addSteps("field_lab", [[11, 8]], "tn_b4_first", "act==1&a1_residual&!quest:qar_b4");
  addEvent("field_lab", { x: 5, y: 9, on: "act", script: "tn_br_door" });

  // --- The Lantern ---
  addNpc("lantern", { id: "tn_darlene_l", x: 16, y: 4, look: lookOf("field_lab", "lab_tech", "scientist"), dir: "down", talk: "tn_darlene_coda", cond: "act>=6&tn_darlene_key" });
  addNpc("lantern", { id: "tn_dennis_l", x: 17, y: 4, look: "man3", dir: "down", talk: "tn_dennis_coda", cond: "act==7&cy_b6_dennis&tn_dcoda_dennis" });
  addNpc("lantern", { id: "tn_gil", x: 12, y: 4, look: lookOf("lantern", "counter_man1", "man1"), dir: "down", talk: "tn_gil", cond: "act>=5&!tn_nc_live" });
  addNpc("lantern", { id: "tn_royce", x: 14, y: 4, look: lookOf("lantern", "counter_man2", "man2"), dir: "down", talk: "tn_royce", cond: "act>=5&!tn_nc_live" });
  addNpc("lantern", { id: "tn_paulsen", x: 7, y: 3, look: "tn_paulsen", dir: "up", talk: "tn_paulsen_pie", cond: "act==6&investigators_done" });
  // the Browns replay runs noon to eleven; Kline and Evan are there for it, not at 3 a.m. (tn_darts waits for them)
  addNpc("lantern", { id: "tn_kline_b", x: 20, y: 5, look: "kline", dir: "up", talk: "tn_kline_b", cond: "tn_browns_on&!tn_browns_done", wd: "sun,mon,tue,wed,thu,fri", hour: "12-23" });
  // Saturdays he says the five o'clock Mass first
  addNpc("lantern", { id: "tn_kline_bs", x: 20, y: 5, look: "kline", dir: "up", talk: "tn_kline_b", cond: "tn_browns_on&!tn_browns_done", wd: "sat", hour: "12-16,18-23" });
  addNpc("lantern", { id: "tn_evan_b", x: 18, y: 4, look: "evan", dir: "right", talk: "tn_evan_b", cond: "tn_browns_on&!tn_browns_done", hour: "12-23" });
  // Acts II-IV: in Act I Evan's at the lab whatever the hour (T0's SHIFT), so he can't also be at the dartboard
  addNpc("lantern", { id: "tn_evan_night", x: 19, y: 5, look: "evan", dir: "right", talk: "tn_evan_night", cond: "act>=2&act<5&night" });
  addNpcExact("lantern", { id: "tn_nc_gil", x: 11, y: 7, look: lookOf("lantern", "counter_man1", "man1"), dir: "up", talk: "tn_nc_idle", cond: "tn_nc_g&!tn_nc_g_out" });
  addNpcExact("lantern", { id: "tn_nc_paulsen", x: 11, y: 7, look: "tn_paulsen", dir: "up", talk: "tn_nc_idle", cond: "tn_nc_p&!tn_nc_p_out" });
  addNpcExact("lantern", { id: "tn_nc_trucker", x: 11, y: 7, look: "trucker", dir: "up", talk: "tn_nc_idle", cond: "tn_nc_t&!tn_nc_t_out" });
  // L1: the night counter, played: the wall phone behind the counter (Dale), and Sarah's end of the room (the end of the shift)
  // (the phone hangs over 13,1, which you reach from either side of the counter even when Sarah is back at 11,1)
  addEvent("lantern", { x: 13, y: 0, on: "act", script: "tn_l_nc_phone", cond: "tn_nc_live&tn_l_nc_ring" });
  (G.maps.lantern.props = G.maps.lantern.props || []).push({ x: 13, y: 0, t: "phone", cond: "tn_nc_live&tn_l_nc_ring" });
  addSteps("lantern", [[14, 1], [15, 1], [16, 1], [16, 2]], "tn_l_nc_end", "tn_nc_live&tn_nc_t_out&!tn_l_nc_ring");
  // walking out mid-shift and back in: the room is still the night counter
  (G.hooks = G.hooks || {}, G.hooks.mapLoad = G.hooks.mapLoad || []).push((X, id) => {
    const S = X && X.S; if (id === "lantern" && S && S.flags && S.flags.tn_nc_live && X.cond && X.cond("time:evening,night,late")) S.tint = "night";
  });
  addEvent("lantern", { x: 10, y: 2, on: "act", script: "tn_pie_case" });
  addEvent("lantern", { x: 13, y: 5, on: "act", script: "tn_booth4" });
  addEvent("lantern", { x: 20, y: 1, on: "act", script: "tn_carving", cond: "act>=2" });
  addEvent("lantern", { x: 21, y: 4, on: "act", script: "tn_darts" });
  addSteps("lantern", [[11, 8]], "tn_nc_ask", "act==5&investigators_done&!quest:qar_night_counter&!tn_nc_no");

  // --- St. Brigid's ---
  addNpc("church", { id: "tn_tyler", x: 17, y: 3, look: "tn_tyler", dir: "left", talk: "tn_tyler", cond: "act==2&!tn_wed_done" });
  addNpc("church", { id: "tn_hale_wed", x: 14, y: 3, look: "hale", dir: "right", talk: "tn_wed_idle", cond: "tn_wed_on&!tn_wed_later" });
  addNpc("church", { id: "tn_gil_wed", x: 14, y: 4, look: lookOf("lantern", "counter_man1", "man1"), dir: "right", talk: "tn_wed_idle", cond: "tn_wed_on&!tn_wed_later" });
  addEvent("church", { x: 18, y: 1, on: "act", script: "tn_wed_urn" });
  // L1: the walk out after the Wednesday thing (any tile of the nave's back row; every way to the front door crosses it)
  addEvent("church", { x: 5, y: 11, area: [1, 11, 18, 11], on: "step", script: "tn_l_wed_door", cond: "tn_wed_later&!tn_wed_done" });
  addEvent("church", { x: 14, y: 1, on: "act", script: "tn_prayer_box" });
  addSteps("church", [[6, 2], [8, 2], [7, 3]], "tn_limoncello", "act>=5&has:ow_limoncello&!tn_limoncello");

  // --- Arden Bakery, Savings & Loan, Mart ---
  addNpc("arden_bakery", { id: "tn_ray", x: 8, y: 1, look: "tn_ray", dir: "down", talk: "tn_ray", cond: "act>=2" });
  addEvent("arden_bank", { x: 0, y: 3, on: "act", script: "tn_hang_l" });
  addEvent("arden_bank", { x: 13, y: 3, on: "act", script: "tn_hang_r" });
  addEvent("arden_mart", { x: 6, y: 1, on: "act", script: "tn_mart_paint" });
  // L1: the kitchen table, after Leah's three rules on the MERIDIAN night (a2_close plays when you sit down)
  for (const [x, y] of [[8, 8], [9, 8], [8, 9]]) addEvent("mercer_house", { x, y, on: "act", script: "tn_l_table", cond: "act==2&a2_meridian&tn_ss_tonight" });

  // --- Valley Motel: the ice machine gets a line per act. Added ahead of the original so it is reached
  //     first; it adds an entry and changes nothing in the original (which still plays in Act I).
  if (G.maps.valley_motel) (G.maps.valley_motel.events = G.maps.valley_motel.events || []).unshift({ x: 12, y: 1, on: "act", script: "tn_ice", cond: "act>=2" });

  // --- Arden Regional Airport ---
  addNpc("arden_airport", { id: "tn_evan_air", x: 10, y: 2, look: "evan", dir: "up", talk: "tn_evan_air", cond: "act==7&!tn_reference_done" });
  addSteps("arden_airport", [[11, 9]], "tn_reference", "act==7&!tn_reference_done");

  // ===========================================================================
  // SCRIPTS
  // ===========================================================================
  Object.assign(G.scripts, chests);

  Object.assign(G.scripts, {
    // -------------------------------------------------------------------------
    // HOME: arrival router (runs every time you walk in the front door)
    // -------------------------------------------------------------------------
    tn_mh_home: [
      unset("tn_evan_wait"), unset("tn_pie_e_wait"), unset("tn_mail_wait"),
      // Act II ends at home: MERIDIAN named at the booth, then Leah (after her three rules, if those are still owed)
      // L1: after the three rules, a2_close waits at the kitchen table (tn_l_table): she sits back down, and so do you
      IF("act==2&a2_meridian", [
        IF("has:residual_real&!tn_sit_still", [call("tn_sit_still"), set("tn_ss_tonight"), obj("Evan's gone home. Leah's back at the kitchen table.")],
          [call("a2_close")]),
      ], [
      // Round two (hours): Leah's scenes at the table wait until she's home (she teaches weekdays 8 to 4)
      IF("act==2&has:residual_real&!tn_sit_still&here:leah", [call("tn_sit_still")], [
        IF("act<4&tn_rts_kids&!tn_rts_leah&here:leah", [call("tn_rts_leah")], [
          IF("act==3&!tn_collared", [call("tn_collared")], [
            IF("act==5&v_leah&!tn_a5_card", [call("tn_a5_card")], [
              IF("act==5&tn_a5_card&!quest:qar_dana_says_hi", [call("tn_dana_call")], [
                IF("act>=6&tn_art_spoke&tn_art_vote&!tn_braev_given", [call("tn_braev_desk")]),
              ]),
            ]),
          ]),
        ]),
      ]),
      ]),
    ],

    tn_l_table: [call("a2_close")],

    // Restores the main-path objective for the current act. Side beats that set their own objective call this
    // when they finish, so the HUD never points at a stool or a footlocker after the scene is over.
    tn_main_obj: [
      IF("act==1", [
        IF("!a1_at_lab", [obj("Work: Arden Field Systems, Bench 03. Up Mill Street to Main, east to Plant Road, the first road heading north. Follow it to the end.")], [
          IF("!a1_trace_seen", [obj("Bench 03: your workstation. Back row, far left, the one with the fern. Check the timing trace.")], [
            IF("!a1_residual", [call("fl_check")], [
              IF("!read_pdf", [obj("Coffee and a terminal that isn't work's: the Lantern on Main Street (the computer in the back-left corner), or the study computer at home.")], [
                IF("!a1_compare", [obj("Back to bench 03 (Arden Field Systems). Put the Harrow Ridge appendix next to your capture.")], [
                  IF("!a1_elise", [obj("Call Elise Warren on the lab telephone (back row, right, the beige one).")], [
                    IF("!a1_leah_pm", [obj("Go home. Leah's waiting. (The Mercer house, Maple Street, south-west Arden.)")], [obj("Bed. That's the day.")]),
                  ]),
                ]),
              ]),
            ]),
          ]),
        ]),
      ]),
      IF("act==2", [call("a2_next")]),
      IF("act==3", [IF("has:meridian_dataset", [obj("Rome.")], [obj("Washington. Take the interstate east out of the county, or fly from Arden Regional Airport.")])]),
      IF("act==4", [IF("rome_arrived", [call("rome_next")], [obj("Rome. Fly from Arden Regional Airport.")])]),
      IF("act==5", [call("a5_next")]),
      IF("act==6", [
        IF("has:southern_convergence", [obj("Go home. Tell Leah before you tell anyone else.")], [
          IF("drop_done", [obj("Elise has MERIDIAN's dataset and the southern correction. The college observatory.")], [
            IF("dr_seen", [call("a6_check")], [obj("Too much is coming in. Nadia is sorting it at the Lantern's back booth.")]),
          ]),
        ]),
      ]),
      IF("act>=7", [IF("game_cleared", [obj("The game is over. Arden is still here.")], [IF("cy_answer_beaten&!tn_idk_night", [obj("Sleep. Your flight's at six.")], [obj("Arden Regional Airport, south-east of town. Fly south.")])])]),
    ],

    // Main-path interlude, Act II: the first morning of it (T0: at the real hour; matches a1_end: Leah asleep at night,
    // at school in school hours, at her sister's after school and at weekends)
    tn_tuesday: [
      set("tn_tuesday"),
      IF("time:night,late", [
        ...N("The house is quiet the way it only gets when somebody's asleep in the next room."),
        ...N("Leah's mug is in the sink. On the fridge, under the magnet from the dentist, a sticky note in her block capitals:"),
      ], [
        ...N("The house is quiet the way it only gets just after somebody has left it."),
        ...N("Leah's mug is in the sink, still warm. On the fridge, under the magnet from the dentist, a sticky note in her block capitals:"),
      ]),
      ...N("BUDGET MEETING THURS. ARDEN ELEM GYM. 6:30. YOU DON'T HAVE TO COME. (COME.)"),
      ...N("Under it, a second note, smaller. THE ART ROOM IS NOT STORAGE, crossed out. Rewritten. Crossed out again. The third try just says: IT'S A ROOM."),
      Q("qar_art_room", "start", "The school board wants half of Leah's art room for storage. The meeting is in the Arden Elementary gym. She says I don't have to come. In capitals."),
      // Arden at the real hour, in the real season (Mrs. Hale's walk starts at seven; before that Arden is still asleep)
      IF("hour>=7&hour<12", [
        IF("season:winter", [...N("Outside, Mrs. Hale is already on her walk, and somebody on Foundry Lane is losing an argument with a snow shovel. Arden in the morning, sounding like itself.")], [
          IF("season:autumn", [...N("Outside, Mrs. Hale is already on her walk, and somebody on Foundry Lane is losing an argument with a leaf blower. Arden in the morning, sounding like itself.")],
            [...N("Outside, Mrs. Hale is already on her walk, and somebody on Foundry Lane is losing an argument with a lawnmower. Arden in the morning, sounding like itself.")]),
        ]),
      ], [IF("time:afternoon", [
        ...N("Outside, a delivery van is grinding through its gears on Maple, and a dog on Foundry Lane is telling it about itself. Arden in the afternoon, sounding like itself."),
      ], [IF("time:evening", [
        ...N("Outside, somebody is calling a kid in for supper for the third time, and a dog on Foundry Lane is backing them up. Arden at suppertime, sounding like itself."),
      ], [IF("time:night", [
        ...N("Outside, a car door, a porch light going off, a dog two streets over. Arden at night, sounding like itself."),
      ], [
        ...N("Outside, nothing but the streetlight on Maple, buzzing to itself. Arden at {time}, asleep."),
      ])])])]),
    ],

    // Main-path interlude, Act V: the card on the table
    tn_a5_card: [
      set("tn_a5_card"), ["followers", false],
      ...N("The porch light is off. You have never once come home to it off."),
      IF("night", [...N("The house is dark. You find the light switch on the second try.")],
        [...N("The blinds are down, and the house is dim and too quiet. You turn the kitchen light on anyway.")]),
      ...N("On the kitchen table, squared to the edge the way Leah squares things: the business card. Same office. Same number. No name."),
      ...N("Next to it, on the back of an envelope, her handwriting: THEY CAME BACK. I DIDN'T GIVE THEM COFFEE THIS TIME."),
      W(900),
      ...N("You sit down across from the card. The refrigerator hums at sixty hertz. For a while it's the only thing in the house with anything to say."),
      ["followers", true],
    ],

    // -------------------------------------------------------------------------
    // qar_sit_still (L5): Leah's three rules
    // -------------------------------------------------------------------------
    tn_sit_still: [
      set("tn_sit_still"), ["followers", false],
      ...N("You come in the door at {time}. Harrow Ridge is still on you: gravel in one knee, a cut along the back of your hand from the door of cage four."),
      em("leah", "!"),
      face("leah", "right"),
      say("Leah", "Sit. You're bleeding on the good chair."),
      say("Orion", "I'm not on the good chair."),
      say("Leah", "You're about to be."),
      mv("player", "UUL"),
      mv("leah", "RRR"),
      ["move", "player", "to:10,8", { face: "left" }],
      ["pose", "player", "sit", { face: "left" }],
      ["move", "leah", "to:5,8", { face: "up" }],
      ["gesture", "leah", "carry:box"],
      ...N("She gets the first-aid kit down from over the fridge without looking, the way other people find a light switch."),
      ["move", "leah", "to:@player"],
      ["gesture", "leah", null],
      ["prop", 9, 8, "box"],
      ["gesture", "leah", "point", { wait: false }],
      say("Leah", "Rule one. Whatever it is, it's never as bad as the noise they're making."),
      say("Leah", "Rule two. That applies to grown men."),
      ["gesture", "leah", "hips"],
      say("Leah", "Rule three. Nobody touches the glitter."),
      say("Orion", "There's no glitter."),
      say("Leah|happy", "There's always glitter. You just haven't found it yet."),
      ...N("You find it two days later, in the cut."),
      ["sfx", "door"],
      ...N("Somebody knocks on the front door like they live here."),
      set("tn_ss_evan"),
      mv("tn_evan_ss", "U"),
      say("Evan", "Don't get up. I'm not here. I cut my thumb on a gate housing and Trish has Josie and the good bandages this week."),
      em("leah", "..."),
      ["gesture", "leah", null],
      say("Leah", "Sit. Head forward."),
      ["move", "tn_evan_ss", "to:11,8", { face: "left" }],
      ["pose", "tn_evan_ss", "floor", { face: "left" }],
      say("Evan", "It's my thumb, Leah."),
      say("Leah", "Head forward anyway."),
      ["gesture", "tn_evan_ss", "nod", { wait: false }],
      ["gesture", "player", "nod"],
      ...N("He puts his head forward. So do you, without meaning to."),
      ["gesture", "leah", "hand", { wait: false }],
      say("Leah", "Pinch. Don't look at it. Looking at it is how it wins."),
      say("Evan", "Is this how you do it with the kids?"),
      say("Leah", "The kids are better at it."),
      ...N("Ten minutes. Two men's worth of gauze. Nobody panics, and after a while nobody remembers to."),
      ...teach("recess_duty"),
      say("Leah", "Eleven years of elementary-school nosebleeds. Everybody gets a sticker. Now go lie down, both of you. Evan, your own couch."),
      ["move", "tn_evan_ss", "to:11,10"],
      mv("tn_evan_ss", "D"), set("tn_ss_evan_out"),
      ["pose", "player", "stand"],
      Q("qar_sit_still", "done", "Leah patched me up, then Evan. Three rules. The third one is about glitter."),
      ["followers", true],
    ],
    tn_evan_ss: [say("Evan", "Head forward. I know. I know.")],
    tn_leah_c3: [say("Leah", "It's a good color.")],

    // -------------------------------------------------------------------------
    // qar_return_to_sender: Occupant, the Sky
    // -------------------------------------------------------------------------
    // Round two (hours): only while Ruth is on her route (Mon-Sat, 7 to 3). Otherwise it's an empty corner of Main.
    tn_ruth: [IF("here:ruth", [
      IF("act==7&!tn_ruth7", [
        set("tn_ruth7"),
        say("Ruth", "You write from down there, I'll get it to Maple. I don't care how many boats."),
        say("Ruth", "Federal law. Also me."),
      ], [IF("act<4&!quest:qar_return_to_sender", [call("tn_rts_start")], [
        IF("tn_rts_boxed&!questdone:qar_return_to_sender", [call("tn_rts_done")], [
          IF("has:tn_lyle_letter", [call("tn_lyle_mail")]),
        ]),
      ])]),
    ])],
    tn_rts_start: [
      em("mailcarrier", "!"),
      say("Ruth", "Orion. Hang on. You're a smart guy. Smart-ish."),
      ...N("She holds up an envelope. Green crayon, all capitals: OCCUPANT, THE SKY. No return address. A dinosaur sticker where the stamp should be."),
      say("Ruth", "Somebody put it in the box on Mill Street. Federal law says I have to try."),
      say("Orion", "Try what?"),
      say("Ruth", "To deliver it. I tried the post office. My supervisor laughed till he had to sit down, and told me to try harder."),
      say("Ruth", "You take it. Ask a priest. Somebody in this town can figure out where the sky gets its mail."),
      give("tn_sky_letter"),
      Q("qar_return_to_sender", "start", "Ruth has a crayon envelope addressed to OCCUPANT, THE SKY. Federal law says she has to try. Now I have to try."),
    ],
    tn_kaylee: [
      IF("has:tn_sky_letter&!tn_rts_kids", [
        em("tn_kaylee", "!"),
        say("Kaylee", "That's Owen's. That's from our class."),
        say("Orion", "Your class?"),
        say("Kaylee", "Mrs. Mercer's. We had to write a letter to somebody we'll never meet. I wrote to a whale. Owen didn't know anybody, so he wrote to the sky."),
        say("Kaylee", "You can't open it. It's not for you."),
        set("tn_rts_kids"),
        Q("qar_return_to_sender", "step", "The envelope is from Leah's second graders: a letter to someone you'll never meet. Owen didn't know anybody, so he wrote to the sky."),
      ], [
        IF("act<5", [say("Kaylee", "I'm Kaylee. I'm in Mrs. Mercer's class. She says you fix clocks. Can you fix the one in our room? It's been ten past two since September.")], [
          IF("act==5", [say("Kaylee", "We do quiet drawing on Tuesdays now. Mrs. Mercer says it's for us. I think it's for her.")],
            [IF("act>=7", [
              IF("questdone:qar_return_to_sender", [say("Kaylee", "Owen says if you see the sky down there, tell it he's still waiting. I said it's the same sky. He said then it's easier.")],
                [say("Kaylee", "Mrs. Mercer told us where you're going. I drew it already. It's mostly white. Don't look at it yet.")]),
            ], [
              IF("tn_art_vote", [say("Kaylee", "We're keeping our room. Mrs. Mercer told us. She said it like this."), ...N("Kaylee makes a very small, very serious fist.")],
                [say("Kaylee", "Mrs. Mercer says the board is a group of grown-ups who sit at a table. I asked what they do. She said they sit at a table.")]),
              IF("questdone:qar_return_to_sender", [say("Kaylee", "Owen wants to know if anybody wrote back. I told him that's not how the sky works. He said how do you know.")]),
            ])]),
        ]),
      ]),
    ],
    tn_rts_leah: [
      set("tn_rts_leah"),
      mv("player", "UUL"),
      ...N("You put the envelope on the kitchen table. OCCUPANT, THE SKY, in green crayon, with the dinosaur."),
      em("leah", "?"),
      say("Leah", "Where did you get that?"),
      say("Orion", "Ruth. Federal law. The kids on the green say it's from your class."),
      say("Leah", "It's an exercise. Owen couldn't think of anybody, so he picked the biggest thing he could see."),
      say("Leah|happy", "Stop it. It's a good letter."),
      ...N("She's smiling. She's trying not to, which is how you know."),
      say("Orion", "So what do I do with it?"),
      say("Leah", "I don't know. Who takes mail for people nobody can reach? That's a real question. I ask it in class."),
      Q("qar_return_to_sender", "step", "Leah says it's a class exercise. Owen picked the biggest thing he could see. She was smiling. Somebody at St. Brigid's deals in mail nobody can deliver."),
    ],
    tn_prayer_box: [
      IF("has:tn_sky_letter&tn_rts_leah", [
        ...N("A wooden box on the shelf, the slot worn smooth: PRAYER INTENTIONS."),
        em("kline", "?"),
        say("Kline", "That's not a donation, I hope. We're not equipped for donations."),
        say("Orion", "It's a letter from a second grader. To the sky. The mail carrier can't deliver it."),
        ...N("Father Kline looks at the envelope for a while. He doesn't laugh."),
        say("Kline", "We have a box for those."),
        ...N("You put it through the slot. It makes the sound of one envelope landing on a great many other envelopes."),
        take("tn_sky_letter"), set("tn_rts_boxed"),
        Q("qar_return_to_sender", "step", "Kline has a box for those. The letter is in the prayer-intentions box at St. Brigid's. Ruth will want to know."),
      ], [...N("A wooden box on the shelf, the slot worn smooth: PRAYER INTENTIONS.")]),
    ],
    tn_rts_done: [
      em("mailcarrier", "?"),
      say("Ruth", "Well? Where does the sky live?"),
      say("Orion", "St. Brigid's. The prayer box by the side room."),
      ...N("Ruth considers this for about the length of a federal regulation. Then she takes out her clipboard and stamps one line: DELIVERED."),
      say("Ruth", "Close enough."),
      say("Ruth", "Here. My old satchel. They issued me a new one in 2019 and it's worse in every way. Take the good one."),
      give("sy_postal_satchel"),
      Q("qar_return_to_sender", "done", "Ruth stamped it DELIVERED. Close enough. Nobody says who reads the box."),
    ],

    // -------------------------------------------------------------------------
    // Act III: the shirt
    // -------------------------------------------------------------------------
    tn_collared: [
      set("tn_collared"),
      ...N("Over the back of a kitchen chair: a collared shirt, pressed. The creases are sharp enough to file a complaint."),
      // Round two (hours): Leah's at school in school hours; she leaves the line on the collar instead
      IF("here:leah", [
        say("Leah", "It's the blue one. The one you wore to Dana's wedding and then never again."),
        say("Orion", "It itches."),
        say("Leah", "It's Washington. Everything itches."),
      ], [
        ...N("A sticky note on the collar, in Leah's capitals: THE BLUE ONE. DANA'S WEDDING. I KNOW IT ITCHES. IT'S WASHINGTON. EVERYTHING ITCHES."),
      ]),
      give("sy_collared"),
    ],

    // -------------------------------------------------------------------------
    // qar_dana_says_hi
    // -------------------------------------------------------------------------
    tn_dana_call: [
      ["sfx", "phone"],
      ...N("The kitchen phone. You let it ring twice before you remember it might be her."),
      IF("time:late", [say("Leah", "It's me. I know what time it is. I can't sleep, so I'm grading. Don't panic. Nobody's hurt.")],
        [say("Leah", "It's me. Don't panic. Nobody's hurt.")]),
      say("Leah", "I left my reading glasses on the nightstand. The drugstore ones with the tape. I can't grade anything without them, and I have forty self-portraits."),
      say("Orion", "I'll bring them."),
      say("Leah", "Dana's. Walnut, off the east end of Maple. You remember."),
      IF("tn_art_meeting&!tn_art_hung", [say("Leah", "And if you go past the school, there's a folder on my desk for the Savings & Loan. Twelve drawings. Only if you're going past.")]),
      W(600),
      say("Leah", "...Thank you."),
      ...N("The glasses are where she said. One arm taped. They smell like her hand cream."),
      give("tn_reading_glasses"),
      Q("qar_dana_says_hi", "start", "Leah left her reading glasses at home. Dana's house is on Walnut, off the east end of Maple Street."),
    ],
    // Round two (hours): Dana's a principal and Leah teaches; on a school day they're both at school
    tn_walnut: [
      IF("wd:mon,tue,wed,thu,fri&season:autumn,winter,spring&hour>=8&hour<16", [
        ...N("Walnut runs off the end of Maple, past the last streetlight. Dana's is the third house. The drive is empty. It's a school day, and the principal and the art teacher are where you'd expect."),
      ], [
        IF("time:night,late", [...N("Walnut runs off the end of Maple, past the last streetlight. Dana's is the third house. The porch light is on, and so is the kitchen light.")],
          [...N("Walnut runs off the end of Maple, past the last streetlight. Dana's is the third house: porch light on, a school parking pass on the dash of the car in the drive.")]),
        ["warp", "tn_dana_house"],
      ]),
    ],
    tn_dana_scene: [
      em("tn_dana", "!"),
      say("Dana", "Orion. Come in. Wipe your feet, I just did the floor. I didn't just do the floor."),
      say("Orion", "Leah's glasses."),
      ...N("Dana takes them, looks at the tape on the arm, and sighs at it like a younger sister."),
      take("tn_reading_glasses"),
      say("Dana", "She's lying down. Long week. Forty self-portraits, and she writes a note on the back of every one."),
      say("Dana", "Sit. You've got the face of a man about to say he can't stay. Sit anyway."),
      set("tn_l_sit"), note("Dana's couch. Sit anyway."),
    ],
    // L1: the rest happens on the couch (act on it, or talk to Dana)
    tn_l_dana_couch: [
      ...N("You sit on the end of a couch that has been at two of your Thanksgivings."),
      say("Dana", "You know the hardest part of my job? I'm her sister AND her principal. Thanksgiving is a staff meeting."),
      say("Dana", "Last year she asked me for a supply budget over the sweet potatoes. I said put it in writing. She put it in writing on a napkin. I approved the napkin."),
      say("Orion", "I heard about the art room."),
      say("Dana", "Everybody heard about the art room. The board heard about it twice. Once from her, once from a seven-year-old with a sign."),
      W(900),
      ...N("Dana straightens a coaster that was already straight."),
      say("Dana|sad", "She's not at my house because of you."),
      W(900),
      say("Dana", "She's at my house because she doesn't want to watch."),
      W(1200),
      ...N("Neither of you says anything. Down the hall, a door that was open a crack closes the rest of the way. Gently."),
      W(900),
      say("Dana", "Here."),
      ...N("Two Care Packages from the hall closet. Taped shut. Labelled in block capitals you would know anywhere."),
      ["quiet", true], give("care_package", 2),
      say("Dana", "She packed them. She said not to say she packed them."),
      W(900), ["quiet", false],
      set("tn_dana_done"),
      Q("qar_dana_says_hi", "done", "Dana took the glasses. Leah packed two Care Packages and asked Dana not to say so. Dana said so."),
    ],
    tn_dana_talk: [
      IF("tn_l_sit&!tn_dana_done", [call("tn_l_dana_couch")], [IF("tn_dana_done", [say("Dana", "Go home, Orion. I'll tell her you came. I'll tell her you sat.")],
        [say("Dana", "Orion. If you're here for Leah, she's out. If you're here for me, I'm also out.")])]),
    ],
    tn_dana_table: [...N("Leah's school tote on a kitchen chair. Sticky notes on the outside of it, in her hand: GLUE. TISSUES. CALL MOM. CALL ORION, crossed out, then written again smaller.")],
    tn_dana_tv: [...N("A TV with the sound off. The local station is running a segment on a data-center vote two counties over. Dana watches the news the way principals watch hallways.")],
    tn_dana_dresser: [
      ...N("A dresser in the hall. On top, a photo from the Tanner Creek bridge, 2002: two girls, one of them holding a fish, the other holding the camera strap and laughing at the fish."),
      ...N("Behind it, smaller: a man in a trucker cap beside a cab-over Kenworth, a girl on each hip. Ballpoint on the white border: GARY. HOME 3 DAYS. '96."),
      IF("!tn_dana_gary", [
        set("tn_dana_gary"),
        say("Dana", "Dad. Home for Christmas twice that we counted."),
        W(700),
        say("Dana", "She counted."),
      ]),
    ],

    // -------------------------------------------------------------------------
    // qar_cloud_gray (Orion loyalty): the swatch, the Mart, the boxes, three nights, C3
    // -------------------------------------------------------------------------
    tn_swatch: [
      IF("tn_cloud_gray", [...N("Cloud Gray, all four walls. The swatch is still taped beside the window. Nobody has suggested taking it down.")], [
        IF("act<5", [
          IF("!quest:qar_cloud_gray", [
            ...N("A paint swatch beside the window: CLOUD GRAY, and in Leah's handwriting, 4/23. The tape has gone yellow."),
            ...N("Behind it, the wall is the color the last owners left. Somewhere between oatmeal and giving up."),
            Q("qar_cloud_gray", "start", "A paint swatch has been taped to the study wall since April 2023. Leah picked the color. I said I'd do it."),
          ], [...N("CLOUD GRAY. 4/23. The tape is a little yellower than the last time you checked. You check it more often than you'd paint it.")]),
        ], [
          IF("act==5", [call("tn_cg_act5")], [...N("CLOUD GRAY. 4/23. Still a good color. Still a swatch.")]),
        ]),
      ]),
    ],
    tn_cg_act5: [
      IF("!quest:qar_cloud_gray", [
        ...N("A paint swatch beside the window: CLOUD GRAY, and in Leah's handwriting, 4/23. The tape has gone yellow. So has the wall, in its way."),
        Q("qar_cloud_gray", "start", "A paint swatch has been taped to the study wall since April 2023. Leah picked the color. The house is very quiet in the evenings now."),
      ]),
      IF("!tn_paint_bought", [...N("The swatch. The Mart has been out of Cloud Gray for two years. For once, maybe the truck came.")], [
        IF("!tn_box1|!tn_box2|!tn_box3", [...N("Forty-one boxes of printouts, the ledger wall and Cal's photocopies are between you and the paint. The shelves by the door, the wall by the door, the pile by the window.")], [
          IF("count:tn_paint_nights<3", [call("tn_paint_night")], [...N("Cloud Gray. Dry now. A good color.")]),
        ]),
      ]),
    ],
    tn_box1: [
      ...N("The shelves by the door. Thirty-six boxes: MERIDIAN, 1978 TO 1991, in your handwriting on masking tape. You carry them into the hall one at a time, because Leah will ask whether you lifted with your back, and you'd like to be able to say yes."),
      set("tn_box1"), call("tn_box_check"),
    ],
    tn_box2: [
      ...N("The ledger wall. Index cards, string, pushpins, the residual printout with a coffee ring right through 03:17. You take it down in the order you put it up."),
      ...N("It takes less time than you thought."),
      set("tn_box2"), call("tn_box_check"),
    ],
    tn_box3: [
      ...N("Cal's photocopies. Two banker's boxes and a grocery bag. Every page says CAL'S, DO NOT LOSE, including the ones he gave you to keep."),
      set("tn_box3"), call("tn_box_check"),
    ],
    tn_box_check: [
      IF("tn_box1&tn_box2&tn_box3", [
        ...N("Forty-one boxes in the hall. The study is a room again: four walls, a window, and a swatch beside the window."),
        Q("qar_cloud_gray", "step", "The study is empty. Forty-one boxes in the hall. Now the paint. One wall a night."),
      ]),
    ],
    tn_paint_night: [
      // T0: one wall per sleep, at whatever hour you start it
      CH("Paint a wall?", [
        ["Paint", [
          ["followers", false],
          ["counter", "tn_paint_nights", 1],
          IF("count:tn_paint_nights==1", [
            ...N("The first wall. The window wall. Two coats. You cut in the corners with a brush the way the video said not to, slowly and badly."),
            ["sleep"],
            ...N("When you wake up the wall is a color. You stand in the doorway with your coffee and look at it longer than you look at most data."),
          ]),
          IF("count:tn_paint_nights==2", [
            ...N("The second wall. The bookcase wall. You pull the bookcase out and find a drawing behind it: pencil, 2016, you asleep at this desk with your mouth open. Leah's initials in the corner."),
            W(1200),
            ...N("You put it back."),
            ["sleep"],
          ]),
          IF("count:tn_paint_nights==3", [
            ...N("The last wall. You finish hours after you meant to and sit on the floor, because the chair is in the hall with everything else."),
            ["sleep"],
            call("tn_c3"),
          ]),
          ["followers", true],
        ]],
        ["Not now", []],
      ]),
    ],
    // C3: Cloud Gray
    tn_c3: [
      ["warp", "mercer_house", 20, 2],
      face("player", "down"),
      ...N("Later. The paint smell has settled into something you could almost live with."),
      ["sfx", "door"],
      ...N("The front door. Keys in the bowl. Her keys."),
      set("tn_c3_leah"),
      ["music", "leah"],
      mv("tn_leah_c3", "U"),
      face("tn_leah_c3", "up"),
      ...N("Leah stands in the study doorway."),
      W(900),
      say("Leah", "You painted the room."),
      say("Orion", "You picked the color in 2023."),
      W(600),
      say("Leah|sad", "I know when I picked it."),
      W(1200),
      mv("tn_leah_c3", "URR"),
      face("tn_leah_c3", "up"),
      ["move", "tn_leah_c3", "to:22,3", { speed: "slow", face: "left" }],
      ["pose", "tn_leah_c3", "floor", { face: "left" }],
      ...N("She sits down on the floor with her back against the new wall. Coat still on. Bag still on her shoulder."),
      W(1200),
      say("Leah", "It's a good color."),
      CH(null, [
        ["Sit with her", [
          ["move", "player", "to:22,2", { speed: "slow", face: "left" }],
          ["pose", "player", "floor", { face: "left" }],
          ...N("You sit. Neither of you says what the room is for."),
          W(1500),
          ...N("The paint smell stays for a week."),
        ]],
        ["Say something", [
          say("Orion", "Leah, I—"),
          say("Leah|sad", "Don't. It's nice. Don't."),
          W(1200),
          ...N("You don't."),
        ]],
      ]),
      ["fade"],
      ["pose", "player", "stand"], ["pose", "tn_leah_c3", "stand"],
      set("tn_cloud_gray"), set("tn_c3_over"),
      ["quiet", true],
      ...N("Later, on the desk, you find the swatch's twin: a paint chip, CLOUD GRAY, with 4/23 written on the back. She must have kept it in her wallet for three years. You put it in yours."),
      give("sy_paint_chip"),
      ["resolve", "orion", "sy_rs_dinner"],
      W(900),
      ["quiet", false],
      say(null, "Orion's Resolve is now Dinner's at Seven."),
      Q("qar_cloud_gray", "done", "The study is Cloud Gray. Leah sat on the floor in her work clothes and said it was a good color."),
      ["music", "home"],
    ],
    tn_mart_paint: [
      IF("tn_paint_bought", [...N("The paint aisle. Cloud Gray, a whole shelf of it. The Mart has overestimated Arden's appetite for gray.")], [
        IF("act<5", [
          IF("quest:qar_cloud_gray", [
            ...N("The paint aisle. Where Cloud Gray should be, a handwritten card: OUT. TRUCK COMES THURSDAY."),
            say("Clerk", "Truck comes Thursday."),
            IF("act<=2", [IF("wd:thu", [say("Orion", "It's Thursday."), say("Clerk", "A Thursday.")], [say("Orion", "Which Thursday?"), say("Clerk", "A Thursday.")])], [
              IF("act==3", [say("Orion", "You said that last month."), say("Clerk", "It came. It didn't have the gray. It had a lot of beige. Do you want beige?")],
                [say("Orion", "Is there gray anywhere in this county?"), say("Clerk", "The hardware store in Harlan has a gray. You don't want their gray.")]),
            ]),
          ], [...N("The paint aisle. Forty shades of beige, and a card where one gray used to be.")]),
        ], [
          IF("quest:qar_cloud_gray", [
            ...N("The paint aisle. Cloud Gray. A whole shelf of it. The card says IN STOCK, in the same handwriting that said OUT for two years."),
            say("Clerk", "Truck came Thursday."),
            CH("Cloud Gray, one gallon. $48.", [
              ["Buy it", [
                IF("gold>=48", [
                  ["gold", -48], give("tn_paint"), set("tn_paint_bought"),
                  Q("qar_cloud_gray", "step", "Cloud Gray was in stock. One gallon, $48. The boxes have to come out of the study first."),
                ], [say("Clerk", "It's forty-eight. I don't make the price. The truck makes the price.")]),
              ]],
              ["Not yet", []],
            ]),
          ], [...N("The paint aisle. A whole shelf of a gray called Cloud. Nobody in Arden has bought any.")]),
        ]),
      ]),
    ],
    tn_mh_care: [
      IF("act==5&!tn_cp5", [set("tn_cp5"), call("tn_care_give")], [
        IF("act==6&!tn_cp6", [set("tn_cp6"), call("tn_care_give")], [
          IF("act==7&!tn_cp7", [set("tn_cp7"), call("tn_care_give")]),
        ]),
      ]),
    ],
    tn_care_give: [...N("On your pillow: a Care Package, taped shut. Block capitals on the lid. SLEEP FIRST. THEN EAT. —L"), give("care_package")],

    // -------------------------------------------------------------------------
    // C9: the fridge, the bag, and "I don't know"
    // -------------------------------------------------------------------------
    tn_fridge: [
      IF("act==7", [
        ...N("The refrigerator door."),
        IF("tn_magnet_given", [
          IF("ow_magnet_pope", [...N("The Pope magnet holds up your itinerary: ARDEN REGIONAL, 06:10. Four connections. The last leg just says CARGO. The Pope looks pleased about all of it.")]),
          IF("ow_magnet_pasta", [...N("The pasta magnet holds up your itinerary: ARDEN REGIONAL, 06:10. Four connections. The last leg just says CARGO. A plate of spaghetti is holding up the whole trip.")]),
          IF("ow_magnet_colosseum", [...N("The Colosseum magnet, crooked, holds up your itinerary: ARDEN REGIONAL, 06:10. Four connections. The last leg just says CARGO.")]),
        ], [...N("Your itinerary, under the magnet from the dentist: ARDEN REGIONAL, 06:10. Four connections. The last leg just says CARGO.")]),
        IF("tn_art_room_won", [
          ...N("Next to it, a drawing from Leah's second graders. MR. MERCER GOES TO THE COLD, by Kaylee."),
          ...N("A stick man in an enormous coat. A sun wearing sunglasses. Across the bottom, in purple, the biggest word on the page: BRAEV. She's kept the spelling."),
          W(1200),
          ...N("Leah put it at eye level. Your eye level, not hers."),
        ]),
        ...N("Lower down, under a magnet from a feed store, a postcard of a riverboat: MEMPHIS. On the back, in block capitals that aren't Leah's: RAINING. —DAD."),
      ], [
        IF("tn_magnet_given", [...N("The fridge. The magnet from Rome holds up the electric bill and a permission slip Leah keeps meaning to sign.")],
          [...N("The fridge. A dentist's magnet holds up the electric bill, a takeout menu, and a photo from the lake in 2019 where everyone's eyes are closed.")]),
      ]),
    ],
    // The front door, Act VII, The Answer beaten, before the last night: Leah sends him to bed (the warp's locked script)
    tn_idk_door: [
      ["npc", "leah7", "hide"],
      // T0: the last talk before the flight happens at the real hour; only the framing changes
      IF("time:morning,afternoon", [
        ...N("Your hand is on the front door. Down the hall, the bedroom lamp is on in the middle of the day."),
        say("Leah", "(from the bedroom) Orion. Come here a minute. Your flight's at six."),
      ], [
        ...N("Your hand is on the front door. The kitchen's dark. Down the hall, the bedroom lamp is still on."),
        say("Leah", "(from the bedroom) Orion. Bed. Your flight's at six."),
      ]),
      obj("Sleep. Your flight's at six. (The bedroom, top left of the house.)"),
    ],
    tn_idk_night: [
      set("tn_idk_night"),
      ["followers", false], ["npc", "leah7", "hide"],
      ["spawn", "st_leah9", "leah", 1, 1, "down", { pose: "sit", gesture: "hold:book" }],
      ["light", "st_lamp9", "on", { at: [3, 1], r: 34 }],
      ["prop", 3, 1, "lantern", { light: "st_lamp9" }],
      IF("time:morning,afternoon", [
        ...N("The day before the flight. The bag is by the door. Leah is lying on the bed in her clothes with the lamp on, holding a book she isn't reading."),
      ], [
        ["tint", "night"],
        ...N("The night before the flight. The bag is by the door. Leah is in bed with the lamp on, holding a book she isn't reading."),
      ]),
      ["move", "player", "to:2,2", { speed: "slow" }],
      ["pose", "player", "sit", { face: "down", nudge: [0, -7] }],
      ...N("You sit on your side of the bed. It takes you a while to start."),
      say("Orion", "I don't know if I'm coming back."),
      W(900),
      say("Orion", "I don't know what's there."),
      W(900),
      say("Orion", "I don't know."),
      W(1800),
      ["gesture", "st_leah9", null],
      ["pose", "st_leah9", "sit", { face: "right" }],
      ...N("Leah puts the book down. She looks at you for a long time."),
      say("Leah|sad", "...See? You can say it."),
      W(1200),
      ["light", "st_lamp9", "off"],
      ...N("She turns the light off."),
      ["fade"],
      ["sleep"],
      ["tint", "none"],
      ["despawn", "st_leah9"], ["pose", "player", "stand"],
      ["npc", "leah7", "show"], ["followers", true], ["calm", 30],
      obj("Arden Regional Airport, south-east of town. Fly south."),
    ],
    tn_magnet: [
      IF("act==5&!v_leah", [call("tn_magnet_give")], [IF("act>=6", [call("tn_magnet_give")])]),
    ],
    tn_magnet_give: [
      set("tn_magnet_given"),
      ...N("You put the magnet on the table in front of her. It's the only thing you brought back from Rome that isn't a document."),
      IF("ow_magnet_pope", [say("Leah", "...Okay.")]),
      IF("ow_magnet_pasta", [say("Leah|happy", "Perfect.")]),
      IF("ow_magnet_colosseum", [say("Leah|happy", "It's crooked. I love it.")]),
      ...N("She gets up and puts it on the fridge, right over the dentist. It stays there."),
      take("ow_magnet"),
      ["quest", "qrm_magnet", "done", "Leah put the magnet on the fridge. It's staying."],
    ],
    tn_braev_desk: [
      set("tn_braev_given"),
      ...N("A week later. On the study desk, squared to the edge: a child's drawing. The gym. A man at a microphone, very large. In the front row, very small, a woman with a lot of brown hair."),
      ...N("Under the man, in purple: BRAEV."),
      W(900),
      ...N("No note. On the back, in Leah's handwriting, only: Kaylee, gr. 2."),
      give("sy_kid_drawing"),
      Q("qar_art_room", "done", "Leah left a drawing on the desk a week after the vote. No note."),
    ],

    // -------------------------------------------------------------------------
    // qar_put_it_in_the_log (Darlene) and the binder: L10, C1
    // -------------------------------------------------------------------------
    // Round two (hours): Darlene works nights (5 PM to 8 AM) and sleeps days. By day her bench is just a bench.
    tn_bench05: [
      IF("!tn_darlene_named&!here:darlene", [
        ...N("Bench 05. The cleanest bench in the building. A label maker. A mug that says NIGHTS, upside down on a paper towel. A three-ring binder four inches thick, with masking tape down the spine: PUT IN LOG."),
        ...N("Nobody's at it. Whoever keeps this bench keeps it at night."),
      ], [IF("!tn_darlene_named", [
        ...N("Bench 05. The cleanest bench in the building. A label maker. A mug that says NIGHTS. A three-ring binder four inches thick, with masking tape down the spine: PUT IN LOG."),
        IF("hour>=5&hour<8", [...N("Somebody here is at the end of a night shift: a jacket on the back of the chair, a thermos rinsed and upside down.")]),
        ["npc", "lab_tech", "hide"], set("tn_darlene_named"),
        em("tn_darlene", "!"),
        say("Darlene", "You came to my bench."),
        say("Orion", "I heard nobody does."),
        say("Darlene", "Nobody does. Thirty-nine years. Thirty-seven of them on nights. Darlene Pruitt. We've met four times. You call me 'hey.'"),
        say("Orion", "...Darlene."),
        say("Darlene", "That's the one."),
        ...N("She puts a hand flat on the binder, the way some people touch a dog they trust."),
        say("Darlene", "Everything I ever put in the log and went home from. The log is the company's. This is mine."),
        say("Darlene", "Len used to say I worried too much. So I write it down instead of worrying. Mostly."),
        Q("qar_put_it_in_the_log", "start", "Darlene Pruitt, bench 05. Thirty-nine years at Arden Field Systems. She keeps a binder of everything she ever put in the log and went home from."),
      ], [...N("Bench 05. It always passes. That's why nobody ever comes to it.")])]),
    ],
    tn_darlene: [
      IF("act==1", [say("Darlene", "Go home, Mercer. It'll be in the log tomorrow. That's what the log is for.")], [
        IF("!tn_binder_lent", [
          say("Darlene", "Bench 03's been in the log every night since that first day. Your name on every one."),
          say("Darlene", "Take it. Not the company's log. Mine. Read it at home, where nobody's billing you for the time."),
          ...N("She hands you the binder with both hands."),
          give("tn_binder"), set("tn_binder_lent"),
          say("Darlene", "One a night. It isn't a novel. It's thirty-seven years."),
          Q("qar_put_it_in_the_log", "step", "Darlene lent me her binder. One entry a night, she says. It's thirty-seven years."),
        ], [
          IF("tn_c1_read&!has:tn_darlene_1994", [call("tn_darlene_1994")], [
            IF("act>=3&has:tn_darlene_1994&!tn_ns_taught", [call("tn_darlene_ns")], [
              IF("has:tn_binder&!tn_c1_read", [say("Darlene", "One a night. You're not being graded.")], [
                IF("tn_ns_taught", [say("Darlene", "Write down what happened. Then it happened. Then go home. That's the whole job. It took me twenty years to believe it.")],
                  [say("Darlene", "My bench passes. That's still why nobody comes to it. Except you. Don't make it a habit.")]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
    tn_binder_read: [
      ["followers", false],
      ["counter", "tn_binder_n", 1],
      IF("time>=evening", [...N("Late. Darlene's binder, on the study shelf. You open it where the ribbon is.")],
        [...N("Darlene's binder, on the study shelf. You open it where the ribbon is.")]),
      IF("count:tn_binder_n==1", [...N("1989-11-14. Bench 03 reading high. Cause: Dennis's coffee on the reference. Put in log. Went home.")]),
      IF("count:tn_binder_n==2", [...N("1991-07-02. Raccoon in receiver hut. Raccoon fine. Hut not. Put in log. Went home.")]),
      IF("count:tn_binder_n==3", [...N("1997-04-01. Bench 03 ghost. It was Dennis. Put in log. Went home.")]),
      IF("count:tn_binder_n==4", [
        ...N("2019-06-11. B4 leaning. Reported. Went home."),
        IF("quest:qar_b4", [Q("qar_b4", "step", "Darlene's binder, 2019-06-11: 'B4 leaning. Reported. Went home.' It has always been in the log.")]),
      ]),
      IF("count:tn_binder_n>=5", [call("tn_c1")], [...N("You fall asleep in the chair with the binder open on your chest."), ["sleep"]]),
      ["followers", true],
    ],
    // C1: two entries
    tn_c1: [
      ["music", "none"],
      ["pose", "player", "floor", { face: "down" }],
      ["gesture", "player", "read"],
      ...N("This time you go back to the start of the binder and read it slower. Under the jokes there are other entries. Most of them are only numbers."),
      ...N("1994-03-02. GPS ref step ~5 ms, 03:17 UTC. Put in log. Went home."),
      W(1200),
      ...N("You read it twice."),
      W(900),
      ...N("You turn pages. Nine more years of Dennis and raccoons and nights."),
      ...N("2003-05-30. Len passed. Put in log."),
      W(1800),
      ...N("There is no 'Went home.'"),
      W(1200),
      ...N("The next entry is nine days later. 2003-06-08. Back. Put in log. Went home."),
      W(1200),
      ["gesture", "player", "hold:book"],
      ...N("You close the binder. You leave your hand on it."),
      W(1500),
      ["sleep"],
      ["gesture", "player", null], ["pose", "player", "stand"],
      ["music", "home"],
      set("tn_c1_read"),
      Q("qar_put_it_in_the_log", "step", "Darlene's binder. 2 March 1994: 'GPS ref step ~5 ms, 03:17 UTC.' And 30 May 2003: 'Len passed. Put in log.' No 'went home.'"),
    ],
    tn_darlene_1994: [
      em("tn_darlene", "..."),
      say("Darlene", "You read it."),
      say("Orion", "I read it."),
      W(900),
      say("Darlene", "Good. Somebody should."),
      W(900),
      say("Orion", "March 1994. A five-millisecond step at 03:17 UTC. Darlene—"),
      say("Darlene", "I know what time it was. I wrote it down."),
      say("Darlene", "The tapes went back in the pool in '95. Everything got reused. All I've got is my handwriting."),
      give("tn_darlene_1994"),
      IF("party:elise", [
        say("Elise", "One handwritten line from 1994 is an anecdote. There's no copy of the tape anywhere?"),
        say("Orion", "It was reused."),
        say("Elise", "Then it's an anecdote."),
        ...N("She says it gently, for her. Darlene nods as if it's the first fair thing anyone has said to her about it in thirty years."),
      ]),
      ...N("Darlene takes the binder back and sets the label maker on top of it, like a paperweight that can spell."),
      take("tn_binder"),
      Q("qar_put_it_in_the_log", "step", "Darlene's 1994 line is in the Ledger. The tape went back in the pool in 1995. It proves she wrote it. Nothing else."),
    ],
    tn_darlene_ns: [
      IF("has:sy_lanyard", [
        say("Darlene", "You went to Washington and came back with a lanyard."),
        say("Orion", "And a sandwich."),
        say("Darlene", "I went in 1988 and came back with a lanyard. They've had thirty-eight years to work on the sandwich."),
      ], [
        say("Darlene", "You went to Washington."),
        say("Orion", "I went to Washington."),
        say("Darlene", "I went in 1988. Calibration audit. I came back with a lanyard. It's still on my corkboard in the break room, which is the only place it's ever been useful."),
      ]),
      say("Darlene", "Here's what thirty-seven years of nights teaches you. Write down what happened. Then it happened. Then go home."),
      say("Darlene", "Not because it doesn't matter. Because you have to be back tomorrow, and somebody has to be."),
      ...teach("night_shift"),
      set("tn_ns_taught"),
      Q("qar_put_it_in_the_log", "step", "Darlene went to Washington in 1988 and came back with a lanyard. Night Shift: write down what happened, then it happened, then go home."),
    ],
    tn_br_door: [
      IF("act<5", [...N("A door stencilled BREAK ROOM. Somebody has added, in marker: (NOT A MEETING ROOM)."), ["warp", "tn_break_room", 5, 6]],
        [...N("The break room door. Your badge doesn't open it.")]),
    ],
    tn_br_locked: [...N("The door to the lab floor. The badge reader blinks amber at you. It isn't personal. It's HR.")],
    tn_br_cork: [
      IF("tn_darlene_named", [...N("The corkboard. A fantasy football bracket Evan is losing, a recall notice for a microwave nobody owns, and a visitor lanyard on a pushpin with a strip of tape: WASHINGTON, 1988. CAME BACK WITH A LANYARD. —D.P.")],
        [...N("The corkboard. A fantasy football bracket Evan is losing, a recall notice for a microwave nobody owns, and an old visitor lanyard nobody has claimed.")]),
    ],
    tn_br_fridge: [...N("The break room fridge. A yogurt labelled DENNIS 1997. Nobody has had the heart. Nobody has had the nerve.")],
    tn_br_coffee: [...N("The coffee maker. A sign over it in Darlene's label-maker tape: IF YOU FINISH IT, MAKE IT. Under that, in marker: THIS MEANS YOU DENNIS.")],
    tn_br_tv: [
      IF("act==5", [...N("The TV, muted, on the local station. It's showing your work badge photo again. Somebody has turned it to face the wall, which is the kindest thing anyone at Arden Field Systems has ever done for you.")],
        [IF("wd:thu", [...N("The TV. Weather, muted. A man in a good tie points at a map of Ohio and promises rain tonight.")],
          [...N("The TV. Weather, muted. A man in a good tie points at a map of Ohio and promises rain by Thursday.")])]),
    ],
    tn_br_table: [
      IF("act==5", [...N("The sheet cake. Blue gel, white frosting: HAPPY RETIREMENT DARLEEN. One E has already been eaten. Nobody will say by whom.")],
        [...N("The break room table. A crossword nobody is finishing. In the margin, three different handwritings arguing about seven across.")]),
    ],
    tn_dennis: [
      IF("act==1", [say("Dennis", "I'm Dennis. Whatever it is, it wasn't me. Unless it's bench 03. Then it was probably me.")], [
        IF("tn_c1_read", [say("Dennis", "Darlene's got a binder, you know. I'm in it a lot. I've never asked how much. A man has to keep some mystery.")],
          [say("Dennis", "That yogurt is not mine. That yogurt was mine in 1997. There's a difference.")]),
      ]),
    ],
    tn_retire_door: [
      IF("!tn_retire_seen", [
        set("tn_retire_seen"),
        ...N("At the end of the building, the side door is propped open with a fire extinguisher. Taped to it, on the back of a calibration sheet: DARLENE. BREAK ROOM. NOW. CAKE."),
      ]),
      CH("Go in the side door?", [["Go in", [["warp", "tn_break_room", 10, 6]]], ["Not now", []]]),
    ],
    tn_side_door: [
      IF("act==5&!tn_darlene_key", [call("tn_retire_door")], [...N("The side door to the break room. Locked from inside. It only ever opens outward.")]),
    ],
    tn_retire: [
      // Round two (hours): she worked nights, so a party at night is the honest one
      IF("hour>=7&hour<21", [...N("The break room. Fourteen people, which for a {weekday} at Arden Field Systems is a crowd.")],
        [...N("The break room at {time}. Fourteen people. Second shift stayed late and day shift came in early, because thirty-seven years of nights don't get a party at noon.")]),
      ...N("A sheet cake on the table. Blue gel letters: HAPPY RETIREMENT DARLEEN."),
      em("tn_evan_br", "..."),
      say("Evan", "Corporate sent an e-card. It plays a song. Nobody's opened it twice."),
      em("tn_darlene_br", "..."),
      say("Darlene", "Thirty-nine years. Two E's."),
      W(600),
      say("Darlene", "Put it in the log."),
      ...N("Somebody cuts the cake so DARLEEN is evenly distributed. You get an E."),
      say("Darlene", "Mercer. Over here. Out of the way of the cake."),
      set("tn_l_cake"), note("Darlene, over by the coffee maker."),
    ],
    // L1: the key is handed over where she asked you to come, by the coffee maker (talk to Darlene)
    tn_l_retire_key: [
      ...N("By the coffee maker, under the sign about finishing it."),
      IF("!tn_ns_taught", [
        say("Darlene", "Thirty-seven years of nights, and here's all of it: write down what happened. Then it happened. Then go home."),
        ...teach("night_shift"),
        set("tn_ns_taught"),
      ]),
      say("Darlene", "Main-site archive. Up the ridge, north of Foundry Lane. Every calibration record this plant ever kept."),
      ...N("She puts a brass key in your hand. The paper tag is in her handwriting: MAIN SITE."),
      say("Darlene", "They changed the badges in 2011. Never changed the locks."),
      W(600),
      say("Darlene", "Nobody ever asks the night shift anything."),
      give("tn_archive_key"), set("tn_darlene_key"),
      IF("tn_c1_read", [
        W(600),
        say("Darlene", "You read all of it. That's more than Len ever did, and he married me."),
        W(1200),
        ...N("She says it to the coffee maker. Then she checks the sign over it for a typo. There isn't one. She checks again."),
        W(600),
      ]),
      say("Evan", "Darlene. Cake. You have to eat your own E. That's the rule."),
      say("Darlene", "Since when?"),
      say("Evan", "Since now. I'm making it a rule."),
      Q("qar_put_it_in_the_log", "done", "Darlene retired after thirty-nine years. The cake said DARLEEN. She gave me the key to the main-site archive. They never changed the locks."),
    ],
    tn_darlene_br: [
      IF("act==5&tn_l_cake&!tn_darlene_key", [call("tn_l_retire_key")], [IF("tn_darlene_key", [say("Darlene", "Go on. Somebody has to be back tomorrow. For once it isn't me.")], [say("Darlene", "Eat your E.")])]),
    ],
    tn_evan_br: [say("Evan", "I offered to give a speech. She said if I gave a speech she'd put it in the log.")],
    tn_cw1: [say("Coworker", "Thirty-nine years. I've been here eleven and I already can't feel my feet.")],
    tn_cw2: [say("Coworker", "Who spelled it like that? Was it Dennis? It feels like Dennis.")],

    // -------------------------------------------------------------------------
    // qar_b4 (L1): the vending machine
    // -------------------------------------------------------------------------
    tn_b4_first: [
      ...N("On your way out, the vending machine by the lockers. B4: PEANUT BUTTER CRACKERS. $1.25."),
      mv("player", "ULL"), face("player", "up"),
      mv("evan", "LLL"), face("evan", "left"),
      call("tn_b4_l1"),
    ],
    tn_b4_l1: [
      ...N("You feed it a dollar and a quarter. The coil turns. The crackers lean forward, consider it, and stay."),
      ["gold", -1],
      // Round two (hours): Evan keeps day hours after Act I; when he's gone, his tape says it for him
      IF("here:evan", [
        say("Evan", "That's been leaning since 2019. We call it the Residual."),
        say("Orion", "You can't call it that."),
        say("Evan", "We called it that before you had one."),
      ], [...N("A strip of tape on the glass, in Evan's capitals: THE RESIDUAL. SINCE 2019. DO NOT SHAKE.")]),
      ["counter", "tn_b4_tries", 1],
      IF("act==1", [set("tn_b4_a1")]), IF("act==2", [set("tn_b4_a2")]), IF("act==3", [set("tn_b4_a3")]), IF("act==4", [set("tn_b4_a4")]),
      Q("qar_b4", "start", "B4, peanut butter crackers, $1.25. The coil turns. The crackers lean forward and stay. Evan calls it the Residual. He has been calling it that since 2019."),
    ],
    tn_b4: [
      IF("!quest:qar_b4", [...N("The vending machine by the lockers. B4: PEANUT BUTTER CRACKERS. $1.25."), call("tn_b4_l1")], [
        IF("party:cal&!tn_b4_cal", [call("tn_b4_cal")], [
          IF("act==1&!tn_b4_a1", [set("tn_b4_a1"), call("tn_b4_try")], [
            IF("act==2&!tn_b4_a2", [set("tn_b4_a2"), call("tn_b4_try")], [
              IF("act==3&!tn_b4_a3", [set("tn_b4_a3"), call("tn_b4_try")], [
                IF("act==4&!tn_b4_a4", [set("tn_b4_a4"), call("tn_b4_try")], [...N("B4. Still leaning. You've paid your respects for now.")]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
    tn_b4_try: [
      ["gold", -1], ["counter", "tn_b4_tries", 1],
      IF("count:tn_b4_tries==2", [...N("You put in another dollar twenty-five. The crackers lean further. You respect them for it.")], [
        IF("count:tn_b4_tries==3", [...N("You put in another dollar twenty-five. This is how they get you.")],
          [...N("A dollar twenty-five. The coil turns. The crackers lean. You know a stable system when you see one.")]),
      ]),
      IF("count:tn_b4_tries>=3&!tn_b4_three", [set("tn_b4_three"), Q("qar_b4", "step", "Three tries, three different weeks. B4 has not moved. Neither, apparently, have I.")]),
    ],
    tn_b4_cal: [
      set("tn_b4_cal"),
      ...N("Cal opens the panel, looks at the coil until the hum gets into his teeth, and closes it."),
      say("Cal", "Some things you leave alone."),
      Q("qar_b4", "step", "Cal opened the machine, looked at the coil for a long time, and closed it again. Some things you leave alone."),
    ],
    tn_b4_glass: [
      set("tn_b4_glass"),
      ...N("Your badge doesn't open this door anymore. Through the glass you can see the vending machine by the lockers."),
      W(600),
      ...N("B4 is still leaning."),
      Q("qar_b4", "step", "My badge doesn't open the lab anymore. Through the glass, B4 is still leaning."),
    ],

    // -------------------------------------------------------------------------
    // qar_gate_motor: Rain Isn't a Personal Insult (Evan joins, Act I)
    // -------------------------------------------------------------------------
    tn_plant_road: [
      IF("act==1&a1_elise&!tn_gate_asked", [call("tn_gate_intro")], [
        IF("act==5&!tn_darlene_key", [call("tn_retire_door")]),
      ]),
    ],
    tn_gate_intro: [
      set("tn_gate_asked"),
      ["pan", 33, 8],
      // T0: the real weather (the fault itself is weeks of old rain in the conduit, so it holds in any weather)
      IF("weather:rain,drizzle,storm", [...N("It's raining by the time you walk out. At the Plant Road gate, Evan is holding a flashlight in his teeth and losing an argument with a motor housing.")], [
        IF("weather:snow,sleet,blizzard", [...N("It's snowing by the time you walk out. At the Plant Road gate, Evan is holding a flashlight in his teeth and losing an argument with a motor housing.")],
          [...N("At the Plant Road gate, Evan is holding a flashlight in his teeth and losing an argument with a motor housing.")]),
      ]),
      em("tn_evan_gate", "sweat"),
      ["pan", "player"],
      call("tn_evan_gate"),
    ],
    tn_evan_gate: [
      IF("tn_gate_done", [say("Evan", "Go home.")], [
        say("Evan", "Gate motor's dead. Third time this month. If it isn't open by shift change, the next shift parks on Plant Road and the county writes me a letter."),
        IF("weather:rain,drizzle,storm,snow,sleet", [say("Evan", "I could use a second pair of hands. Or a first pair. Mine are wet.")],
          [say("Evan", "I could use a second pair of hands. Or a first pair. Mine have given up.")]),
        CH(null, [
          ["Help him", [call("tn_gate_go")]],
          ["Go home", [say("Evan", "Go. Leah's waiting. If I'm still out here in an hour, bring soup.")]],
        ]),
      ]),
    ],
    tn_gate_go: [
      say("Orion", "Where's the fault?"),
      say("Evan", "In the hut. Somewhere between the breaker panel and the motor, something's going to ground that shouldn't. Rain finds it. Rain always finds it."),
      IF("weather:rain,drizzle,storm", [
        say("Orion", "It's pouring."),
        say("Evan", "Rain isn't a personal insult. It's just rain. Come on."),
        Q("qar_gate_motor", "start", "Evan's gate motor is dead in the rain. Somewhere in the gate hut, something is going to ground that shouldn't."),
      ], [
        say("Orion", "It isn't even raining."),
        say("Evan", "It will be. Rain isn't a personal insult. It's just rain. Come on."),
        Q("qar_gate_motor", "start", "Evan's gate motor is dead. Weeks of rain got into it somewhere. Somewhere in the gate hut, something is going to ground that shouldn't."),
      ]),
      ["join", "evan"],
      set("tn_gate_in"),
      ["warp", "tn_gate_hut"],
    ],
    tn_gh_enter: [
      set("tn_gh_seen"),
      ...N("The gate hut. Eight by twelve feet of wet concrete, a breaker panel, a cable vault, and the gate operator humming the wrong note."),
      say("Evan", "Breakers first. Panel's on the left, junction box is on the right. If either one's tripping, the motor's just the one complaining about it."),
      obj("The gate hut: the breaker panel (left) and the junction box (right), then the gate motor."),
    ],
    tn_gh_locked: [IF("weather:rain,drizzle,storm", [say("Evan", "Motor first. We're not leaving a gate open in the rain. It's bad for the gate and worse for my letter.")],
      [say("Evan", "Motor first. We're not leaving the gate stuck open. It's bad for the gate and worse for my letter.")])],
    tn_gh_panel: [
      IF("tn_gh_a", [...N("The breaker panel. Breaker 7 is cool now. As it should be.")], [
        ...N("The breaker panel. Breaker 7 is warm to the touch, which breakers shouldn't be. Something in the bus bar hums back at you."),
        ["battle", "ar_t_hum", { noRun: true, lose: "continue" }],
        ...N("You kill the circuit, find a lug backed off half a turn, and torque it down. The hum drops away."),
        say("Evan", "One."),
        set("tn_gh_a"), call("tn_gh_check"),
      ]),
    ],
    tn_gh_junction: [
      IF("tn_gh_c", [...N("The junction box. Dry. New gasket, wrong size, working anyway.")], [
        ...N("The junction box under the cable vault. The gasket's split. There's a quarter inch of rainwater in the bottom, and something in it that is very pleased to see you."),
        ["battle", "ar_t_ground", { noRun: true, lose: "continue" }],
        ...N("You drain it, dry it, and fit a new gasket from Evan's truck stock. It's the wrong size. It works anyway."),
        say("Evan", "Two."),
        set("tn_gh_c"), call("tn_gh_check"),
      ]),
    ],
    tn_gh_check: [
      IF("tn_gh_a&tn_gh_c", [say("Evan", "Now the motor."), Q("qar_gate_motor", "step", "The breaker panel and the junction box are fixed. The motor is next.")]),
    ],
    tn_gh_motor: [
      IF("tn_gh_done", [...N("The gate operator. Quiet now. It hums the right note.")], [
        IF("!tn_gh_a|!tn_gh_c", [say("Evan", "Breakers first. You don't fix the thing that's complaining. You fix the thing that's making it complain.")], [
          ...N("The motor housing. You open it and the smell of hot varnish comes out to meet you."),
          ...N("The winding is fine. The housing isn't. Rain has been running down the conduit for weeks and pooling at the terminal block, and every time the gate cycles, current takes the wet way home."),
          say("Evan", "Ground fault. Told you. Rain always finds it."),
          ["battle", "tn_t_ground_fault", { noRun: true }],
          ...N("You dry the terminal block, re-terminate the leads, and seal the conduit with a tube of silicone Evan produces from a back pocket like a magician."),
          ...N("Outside, with a long electric sigh, the Plant Road gate rolls open."),
          say("Evan", "There she goes."),
          say("Orion", "How long has the conduit been leaking?"),
          say("Evan", "Since before you had a bench. I put it in the log every spring."),
          W(600),
          say("Evan", "You fix the thing in front of you. That's the whole trick. Everything else gets in line."),
          ["discipline", "orion", "workaday"],
          ...N("Evan peels off his hi-vis vest and hands it to you."),
          IF("weather:rain,drizzle,storm,snow,sleet", [say("Evan", "Keep it. Corporate buys them by the pallet. Also you're soaked and it's reflective, so Leah can find you.")],
            [say("Evan", "Keep it. Corporate buys them by the pallet. Also it's reflective, so Leah can find you.")]),
          give("sy_hivis"),
          ["leave", "evan"],
          set("tn_gh_done"), set("tn_gate_done"), unset("tn_gate_in"),
          Q("qar_gate_motor", "done", "The gate motor runs. Evan says you fix the thing in front of you, and everything else gets in line."),
          ["warp", "arden", 32, 8],
          obj("Go home. Leah's waiting. (The Mercer house, Maple Street, south-west Arden.)"),
        ]),
      ]),
    ],
    tn_gh_bench: [...N("A workbench. Evan's thermos, a coil of wire, and a crossword from 2016 with exactly one answer filled in: OHM.")],
    tn_gh_shelf: [...N("A shelf of spare parts in coffee cans. Every can is labelled, and every label is a lie. FUSES has relays in it. RELAYS has a sandwich bag of screws. SCREWS is empty, and has been since the Clinton administration.")],

    // -------------------------------------------------------------------------
    // Evan on his step (Act V+): rubidium, the Browns, the science fair, the Cole file
    // -------------------------------------------------------------------------
    // Round two (hours): only when he's on the step (14_people keeps him there in Act V until he's asked his favours)
    tn_evan_step: [IF("here:evan", [
      IF("act==5&v_evan", [
        IF("!tn_rubidium", [call("tn_rubidium")], [
          IF("!quest:qar_browns", [
            IF("mocked_kline&!apologized_kline", [IF("!tn_browns_blk", [call("tn_browns_blocked")])], [call("tn_browns_ask")]),
          ], [
            IF("!quest:qar_science_fair", [call("tn_fair_ask")], [
              IF("tn_fair_done&!questdone:qar_science_fair", [call("tn_fair_after")]),
            ]),
          ]),
        ]),
      ], [
        IF("tn_fair_done&!questdone:qar_science_fair", [call("tn_fair_after")], [IF("act>=6&has:cy_cole_file&!tn_cole_done", [call("tn_cole_file")])]),
      ]),
    ])],
    tn_rubidium: [
      set("tn_rubidium"), set("tn_evan_wait"),
      em("evan5", "!"),
      say("Evan", "Hey. Before you go. Here."),
      ...N("He hands you a rubidium frequency reference the size of a lunchbox. A strip of tape on top: DO NOT TOUCH (EVAN)."),
      say("Orion", "Evan, this is company property."),
      say("Evan", "They're auditing the cage. I'd rather it was stolen by you."),
      give("sy_rubidium"),
    ],
    tn_browns_blocked: [
      set("tn_browns_blk"), set("tn_evan_wait"),
      say("Evan", "Browns at the Lantern. I'd say come, but Kline's coming, and he says you two have a thing."),
      say("Evan", "I'm not getting in the middle of a thing. Fix your thing."),
    ],
    tn_browns_ask: [
      set("tn_evan_wait"),
      IF("!season:autumn,winter", [say("Evan", "Lantern. It's the off-season, so they're running an old Browns game on the classics channel, noon till eleven. 1986. We lose. Kline's coming.")], [IF("wd:sun&hour<13", [say("Evan", "Lantern. Browns at one. Kline's coming.")], [say("Evan", "Lantern. They're running the Browns game again, noon till eleven. Kline's coming.")])]),
      say("Evan", "It's the one place in Arden nobody's talking about you."),
      say("Orion", "Kline watches football?"),
      say("Evan", "Kline throws darts. You'll see. Bring money you don't need."),
      set("tn_browns_on"),
      Q("qar_browns", "start", "The Browns, Evan and Father Kline, at the Lantern. The one place in Arden nobody is talking about me."),
    ],
    tn_fair_ask: [
      set("tn_evan_wait"),
      say("Evan", "Hey. One more thing, and then I'll leave you alone."),
      IF("season:summer", [say("Evan", "Josie's science fair. The rec department does a summer one, in the school gym. This week. She's doing the volcano, because I did the volcano. It's a family volcano.")],
        [say("Evan", "Josie's science fair. This week. She's doing the volcano, because I did the volcano. It's a family volcano.")]),
      say("Evan", "I'm not asking for me. Josie wants a real scientist. You're what we've got."),
      CH(null, [
        ["\"I'll come by.\"", [say("Evan", "She's in the driveway. She's been in the driveway since Sunday. Bring a towel.")]],
        ["\"I fix clocks, Evan.\"", [say("Evan", "She's ten. To her that's a scientist. Don't ruin it. Driveway.")]],
      ]),
      Q("qar_science_fair", "start", "Josie Cole's science fair is this week. She wants a real scientist. Evan says I'm what they've got. She's in the driveway."),
    ],
    tn_josie_volcano: [
      IF("!tn_josie_met", [
        set("tn_josie_met"),
        say("Josie", "Are you the scientist?"),
        say("Orion", "I'm the one your dad could get."),
        say("Josie", "That's what he said. Okay. It erupts. I need it to erupt the same every time, because my teacher says it's not science if it only works once."),
      ]),
      IF("count:tn_volcano<3", [
        CH("The vinegar:", [
          ["Warm", [["counter", "tn_volcano", 1], ...N("Warm vinegar. It goes up fast and hard and gets Josie's shoes. She writes down FAST and SHOES.")]],
          ["Cold", [["counter", "tn_volcano", 1], ...N("Cold vinegar, out of the garage fridge. It hesitates, then foams over the rim like it's apologizing. Josie writes down SLOW and SORRY.")]],
          ["Room temperature", [["counter", "tn_volcano", 1], ...N("Room temperature. It erupts like the picture in the textbook. Josie looks at you as if you did it on purpose. You did it on purpose.")]],
        ]),
        IF("count:tn_volcano>=3", [call("tn_errorbars")], [say("Josie", "Again. Scientists do it again.")]),
      ], [say("Josie", "I'm writing it up. Scientists write it up.")]),
    ],
    tn_errorbars: [
      ...N("Three eruptions. Josie has measured each one with a tape measure and a great deal of seriousness. Forty-one centimeters. Thirty-eight. Forty-four."),
      say("Josie", "Mr. Mercer, what are error bars?"),
      say("Orion", "A line on each measurement that shows how far off it could be and still be honest."),
      say("Josie", "So it's how wrong you're allowed to be."),
      W(900),
      say("Orion", "...Yes."),
      ...N("She draws them on the poster in red marker, very straight, using the edge of a cereal box."),
      set("tn_volcano_done"),
      Q("qar_science_fair", "step", "Three eruptions: 41, 38 and 44 centimeters. Josie says error bars are how wrong you're allowed to be. The fair is in the Arden Elementary gym."),
    ],
    tn_fair: [
      // T0: the fair is whenever you go; it names the day only when it really is Thursday
      IF("season:summer", [...N("The rec department's summer science fair. The Arden Elementary gym smells like floor wax, sunscreen and twenty-six baking-soda volcanoes.")], [
        IF("wd:thu", [...N("Thursday. The Arden Elementary gym smells like floor wax and twenty-six baking-soda volcanoes.")],
          [...N("Fair day. The Arden Elementary gym smells like floor wax and twenty-six baking-soda volcanoes.")]),
      ]),
      ["warp", "tn_school", 14, 7],
      em("tn_evan_fair", "!"),
      say("Evan", "She's been here since they unlocked the doors. She made me hold the poster for forty minutes so it wouldn't curl."),
      ...N("The judge stops at Josie's table. Her volcano erupts exactly on schedule. She points to the error bars before anybody can ask."),
      ...N("Honorable Mention. The ribbon is the particular green that only exists in ribbons."),
      ...N("At the bottom of her poster, in careful marker: THANK YOU TO MR. MERCER WHO SAYS 'PROBABLY' A LOT."),
      say("Evan", "That's you."),
      say("Orion", "I don't say it that much."),
      say("Josie", "You said it eleven times. I counted. It's in my data."),
      ...N("They gave her two ribbons by mistake. She hands you the second one without discussion."),
      give("sy_volcano_ribbon"),
      set("tn_fair_done"),
      Q("qar_science_fair", "step", "Honorable Mention. The poster thanks Mr. Mercer, who says 'probably' a lot. She counted."),
    ],
    tn_fair_after: [
      set("tn_evan_wait"),
      say("Evan", "Volcano erupted on schedule."),
      ...N("He says it the way other people say a prayer worked."),
      Q("qar_science_fair", "done", "The volcano erupted on schedule. Evan said so twice."),
    ],
    tn_josie_fair: [say("Josie", "Don't touch the volcano. It's between eruptions.")],
    tn_evan_fair: [say("Evan", "Look at her. She's explaining error bars to a judge. I didn't know what an error bar was until Tuesday.")],
    tn_judge: [say("Judge", "Twenty-six volcanoes, three solar systems and a potato battery. Every year. I love it every year.")],
    tn_cole_file: [
      set("tn_evan_wait"),
      ...N("You hold out the file. FRANK COLE, GRIEVANCE, 1978. Twelve years of carbon copies under one rubber band."),
      em("evan5", "..."),
      ...N("Evan doesn't take it right away."),
      say("Evan", "Where'd you get that?"),
      say("Orion", "The main-site archive. Three floors down. It had his name on it."),
      W(900),
      say("Evan|sad", "He spent twelve years on this. Missed every game I ever played."),
      W(1500),
      say("Evan", "Keep it. Or burn it. I'm not giving it twelve minutes."),
      CH(null, [
        ["Keep it", [...N("You put it back under your arm. Somebody should know where it is. It doesn't have to be him.")]],
        ["Burn it in Evan's grill", [take("cy_cole_file"), ...N("Evan lifts the lid on the grill in the driveway. It takes a long time to catch. Carbon paper doesn't want to. Neither of you helps it.")]],
      ]),
      W(900),
      say("Evan", "Thanks for bringing it. I mean it."),
      W(600),
      say("Evan", "Don't bring me anything else."),
      set("tn_cole_done"),
      Q("qar_cole_file", "done", "Frank Cole's grievance file, 1978. Evan wouldn't give it twelve minutes. He said thanks, and meant it."),
    ],
    tn_evan_side: [
      IF("act>=5", [...N("Evan's side door is open. It has never once been locked; he says nobody would know what to steal."), ["warp", "tn_evan_house"]],
        [...N("Evan's side door. Nobody home. Josie's at her mom's this week, and Evan's at the lab until the lab lets him go.")]),
    ],
    tn_evh_enter: [unset("tn_evan_wait")],
    tn_evh_fridge: [...N("A calendar on the fridge: WEEK ON, WEEK OFF, alternating in two handwritings. Trish's is neater. Evan's draws a football on every Sunday.")],
    tn_evh_table: [...N("The kitchen table. A gate motor manual, a permission slip, and a bowl with one banana in it that has seen things.")],
    tn_evh_photo: [
      IF("tn_cole_done", [...N("The photo on the shelf is face up now. An older man in a plant jacket, mid-sentence, pointing at something out of frame. Evan has his chin.")],
        [...N("A shelf: Browns bobbleheads, a bowling trophy, and one photo frame lying face down. You leave it the way you found it.")]),
    ],
    tn_evh_desk: [
      IF("tn_fair_done", [...N("Josie's desk. The poster is pinned above it now, ribbon and all. THANK YOU TO MR. MERCER WHO SAYS 'PROBABLY' A LOT. She has added a footnote: (11 TIMES).")],
        [...N("Josie's desk. A poster board, half done: THE VOLCANO, AN EXPERIMENT. Hypothesis, in pencil, erased three times.")]),
    ],
    tn_evh_tv: [...N("The TV. Evan has taped a piece of paper over the corner where the score usually goes, because, he says, it only upsets him.")],
    tn_evh_bed: [...N("Josie's bed. A stuffed whale, a library book on volcanoes four weeks overdue, and a nightlight shaped like a fish she says she's too old for.")],
    tn_josie_in: [
      IF("act==6", [
        IF("tn_fair_done", [say("Josie", "We got Honorable Mention. That's the best one, because it means they noticed.")],
          [say("Josie", "The volcano's retired. I said volcanoes don't retire. Dad said this one did.")]),
      ], [
        IF("tn_reference_done", [say("Josie", "Dad came back from the airport. He said not to make it a thing. He said it four times. He's out on the driveway looking at the rocks.")],
          [say("Josie", "Dad says you're going somewhere cold. Take a hat. You lose most of your heat through your head. That's science.")]),
      ]),
    ],

    // -------------------------------------------------------------------------
    // C8: the reference (Arden Regional, Act VII)
    // -------------------------------------------------------------------------
    tn_reference: [
      ["quiet", true],
      ["pan", 10, 2],
      // T0: the airport at the real hour
      IF("hour>=4&hour<6", [...N("Arden Regional at five in the morning. One gate agent, one coffee cart, and Evan by the window in a Browns hoodie. Not dressed for a goodbye.")],
        [...N("Arden Regional. One gate agent, one coffee cart, and Evan by the window in a Browns hoodie. Not dressed for a goodbye.")]),
      em("tn_evan_air", "..."),
      ["pan", "player"],
      mv("player", "U"),
      face("tn_evan_air", "down"),
      mv("tn_evan_air", "DDDDDD"),
      face("player", "left"), face("tn_evan_air", "right"),
      ["move", "tn_evan_air", "to:10,6", { wait: false, face: "right" }],
      ["move", "player", "to:11,6", { face: "left" }],
      ["pose", "tn_evan_air", "stand", { face: "right" }],
      say("Orion", "You said you weren't coming."),
      IF("hour>=8&hour<21", [say("Evan", "I said don't make it a thing. This isn't a thing. I was in the area.")],
        [say("Evan", "I said don't make it a thing. This isn't a thing. I was up.")]),
      ["gesture", "tn_evan_air", "hand", { hold: true, wait: false }],
      ...N("He holds out his hand. In it is a rock."),
      say("Evan", "Brought you something."),
      say("Orion", "It's a rock."),
      say("Evan", "From my driveway. It's not weird. I checked."),
      ["gesture", "tn_evan_air", null],
      give("tn_normal_rock"),
      say("Evan", "You're always saying you measure stuff against a reference. So. That's the reference. That's what normal looks like. In case you forget."),
      W(1200),
      say("Evan", "Also."),
      ["gesture", "tn_evan_air", "hand", { hold: true, wait: false }],
      ...N("A packet of peanut butter crackers. B4. The plastic has gone the yellow of 2019."),
      say("Evan", "It dropped. Tuesday. Nobody touched it. Figured you'd want to know that can happen."),
      ["gesture", "tn_evan_air", null],
      give("tn_b4_crackers"),
      IF("leah_silent", [W(900), say("Evan", "I'll check on her. Not because you asked. You didn't ask.")]),
      W(900),
      say("Evan", "Don't make it a thing."),
      mv("tn_evan_air", "DR"),
      ["pose", "tn_evan_air", "stand", { face: "down" }],
      ...N("He's already walking."),
      ["gesture", "tn_evan_air", "wave", { wait: false }],
      say("Evan", "Browns by three."),
      mv("tn_evan_air", "D"),
      ["pose", "player", "stand", { face: "down" }],
      W(1500),
      ...N("You stand there with a rock in one hand and a packet of crackers in the other until the gate agent calls your row."),
      ["quiet", false],
      ["quest", "qar_b4", "done", "It dropped. Tuesday. Nobody touched it. Evan brought it to the airport."],
      set("tn_reference_done"),
      Q("qar_reference", "done", "Evan came to the airport anyway. He brought a rock from his driveway. That's the reference. That's what normal looks like."),
    ],
    tn_evan_air: [say("Evan", "Don't make it a thing.")],

    // -------------------------------------------------------------------------
    // Mrs. Hale on her walk: L2 (Acts III and VII) and qar_wreath
    // -------------------------------------------------------------------------
    // Round two (hours): only while she's out (her walk and her porch, 7 to 5). At night her house is dark; the walk can wait.
    tn_hale_walk: [IF("here:hale", [
      IF("act==2&!tn_wreath1", [call("tn_wreath_1")], [
        IF("act==3&!tn_hale3", [call("tn_hale_3")], [
          IF("act==5&tn_gene_hale&!tn_wreath_down", [call("tn_wreath_down")], [
            IF("act==4&!tn_gene_hale&!tn_hale4", [call("tn_hale_again")], [
              IF("act==5&!tn_gene_hale&!tn_hale5", [call("tn_hale_again")], [
                IF("act==7&!tn_hale7", [call("tn_hale_7")]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ])],
    tn_wreath_1: [
      set("tn_wreath1"),
      face("hale", "right"),
      ...N("Mrs. Hale has stopped on her walk to look at her own front door. The wreath on it is dry enough to hear."),
      CH(null, [
        ["Ask about the wreath", [
          say("Mrs. Hale", "That? Gene put it up."),
          ...N("She says it as if it explains everything. Then she goes on with her walk, and it turns out it does."),
          Q("qar_wreath", "start", "Mrs. Hale's wreath has been up since a Christmas nobody remembers. Gene put it up."),
        ]],
        ["Say hello", [HELLO("Mrs. Hale", "Orion. Supposed to turn cold by Thursday.")]],
      ]),
    ],
    tn_hale_3: [
      set("tn_hale3"),
      em("hale", "!"),
      HELLO("Mrs. Hale", "Orion. Leah tells me Washington. Supposed to turn cold there by Thursday. I saw it on the news."),
      say("Mrs. Hale", "Take a sweater for the bureaucrats."),
      CH(null, [
        ["Ask about the wreath", [call("tn_hale_gene")]],
        ["Promise to take a sweater", [say("Orion", "I'll take a sweater."), say("Mrs. Hale", "Take two. Bureaucrats run cold.")]],
      ]),
    ],
    // the Gene reveal, reachable on her walk from Act III through Act V until it's heard (it gates the wreath)
    tn_hale_gene: [
      IF("!quest:qar_wreath", [Q("qar_wreath", "start", "Mrs. Hale's wreath has been up since a Christmas nobody remembers.")]),
      say("Orion", "Mrs. Hale, the wreath on your door. Who was Gene?"),
      say("Mrs. Hale", "Gene Hale. WKRD, 1340 on your dial. The weather, thirty-one years. Six and eleven."),
      say("Mrs. Hale", "He signed off the same way every night. 'Supposed to turn cold by Thursday.' He said it in July. People wrote in."),
      say("Mrs. Hale|happy", "He said it was the only forecast that was always eventually right."),
      ...N("Morning, Orion. Supposed to turn cold by Thursday. You've heard her say it a hundred times. You hear it now for the first time."),
      set("tn_gene_hale"),
      Q("qar_wreath", "step", "Gene Hale did the weather on WKRD for thirty-one years. 'Supposed to turn cold by Thursday' was his sign-off. The only forecast that was always eventually right."),
    ],
    tn_hale_again: [
      IF("act==4", [set("tn_hale4")], [set("tn_hale5")]),
      HELLO("Mrs. Hale", "Orion. Supposed to turn cold by Thursday."),
      ...N("Behind her, the wreath on her door has dropped another handful of needles onto the mat."),
      CH(null, [
        ["Ask about the wreath", [
          call("tn_hale_gene"),
          IF("act==5", [
            W(900),
            ...N("She looks at the door for a while."),
            say("Mrs. Hale", "Hold on. I'm getting the ladder."),
            W(600),
            call("tn_wreath_down"),
          ]),
        ]],
        ["Say hello", [HELLO("Orion", "Mrs. Hale.")]],
      ]),
    ],
    tn_wreath_down: [
      set("tn_wreath_down"),
      ...N("Mrs. Hale is on her front step with a stepladder she has no business being on."),
      say("Mrs. Hale", "Orion. Hold this. If I fall, I was never on it."),
      face("hale", "right"),
      ...N("You hold the ladder. She takes the wreath down herself. The needles go everywhere, the way they have been wanting to for years."),
      ...N("She works the bow loose with her thumbs. Red velvet, gone pink at the folds. She keeps the bow. The rest goes in the bin by the curb."),
      W(1200),
      // T0: the real season
      IF("season:summer", [
        say("Mrs. Hale", "It's turned warm."),
        W(1200),
        say("Mrs. Hale|sad", "He'd have said cold by Thursday anyway."),
      ], [
        say("Mrs. Hale", "It's cold enough now."),
        W(1200),
        say("Mrs. Hale|sad", "He'd have said so."),
      ]),
      W(1500),
      ...N("She goes inside. When she comes back out she has a windbreaker over her arm: navy, WKRD 1340 across the back, in letters that have been through a lot of washes."),
      say("Mrs. Hale", "It's a medium. He was a large who believed."),
      give("sy_wkrd_jacket"),
      Q("qar_wreath", "done", "Mrs. Hale took the wreath down. She kept the bow, and gave me Gene's WKRD jacket."),
    ],
    tn_hale_7: [
      set("tn_hale7"),
      HELLO("Mrs. Hale", "Orion."),
      say("Orion", "Mrs. Hale, I'm going to Antarctica."),
      W(900),
      say("Mrs. Hale", "Well."),
      W(600),
      say("Mrs. Hale", "Take a jacket. Supposed to turn cold by Thursday."),
      W(1200),
      IF("tn_gene_hale", [say("Mrs. Hale|happy", "Gene would've loved that. He'd have said it on the air.")],
        [say("Mrs. Hale|happy", "My Gene did the weather on WKRD for thirty-one years. He'd have said that on the air.")]),
    ],

    // -------------------------------------------------------------------------
    // qar_preacher_letter: Four Sentences (C7)
    // -------------------------------------------------------------------------
    // Round two (hours): only when he's on his bench (14_people keeps him there while the letter is owed)
    tn_lyle_ring: [IF("here:lyle", [
      IF("act==5&v_preacher&!quest:qar_preacher_letter", [call("tn_lyle_ask")], [
        IF("act==5&quest:qar_preacher_letter&!tn_lyle_drafted", [call("tn_lyle_again")], [
          IF("act==6&tn_letter_mailed&!tn_mail_wait&!tn_lyle_reply", [call("tn_lyle_reply")]),
        ]),
      ]),
    ])],
    tn_lyle7: [
      ...N("Brother Lyle on the bench, not preaching. A legal pad on his knee with nothing on it yet."),
      say("Brother Lyle", "Rachel called. On the telephone. Eleven minutes."),
      W(700),
      say("Brother Lyle", "I timed it. I'm not proud of that."),
    ],
    tn_lyle_ask: [
      ...N("Brother Lyle has stopped preaching to eat half a sandwich. Up close and without the volume, he's a tired man in a good jacket."),
      em("preacher", "..."),
      say("Brother Lyle", "You came back. Most people walk on and keep walking."),
      say("Brother Lyle", "Rachel. My daughter. She's in Dayton. She does something with hospital billing that she has explained to me twice."),
      say("Brother Lyle", "I've written her eleven letters. Every one of them turned into a sermon about halfway down the page."),
      W(900),
      say("Brother Lyle", "You fill out forms all day at that plant, they tell me. If a man were to ask for help with a letter—"),
      ...N("He stops. He looks at the sandwich."),
      say("Brother Lyle", "Never mind. I didn't ask."),
      Q("qar_preacher_letter", "start", "Brother Lyle's daughter Rachel doesn't call. He has written her eleven letters and every one turned into a sermon. He didn't ask me to help."),
      CH(null, [
        ["\"Let's write it.\"", [call("tn_lyle_drafts")]],
        ["Let him not have asked", [say("Brother Lyle", "Good. Go on, then. I'll be here. I'm always here.")]],
      ]),
    ],
    tn_lyle_again: [
      say("Brother Lyle", "The letter. I didn't ask. But if you were going to sit down anyway."),
      CH(null, [
        ["Sit down", [call("tn_lyle_drafts")]],
        ["Not today", [say("Brother Lyle", "Not today. I say that to the legal pad every morning.")]],
      ]),
    ],
    tn_lyle_drafts: [
      set("tn_lyle_drafted"),
      ...N("He takes a legal pad out of his jacket. You sit on the bench. Three drafts, between the two of you."),
      CH("Which one does he send?", [
        ["\"The Lord sees...\"", [say("Brother Lyle", "That's a sermon. She's heard it. She heard it at her graduation, from the bleachers."), call("tn_lyle_drafts2")]],
        ["\"I'm sorry if...\"", [say("Brother Lyle", "'If.' She'll circle the 'if.' She circled things in my letters when she was nine."), call("tn_lyle_drafts3")]],
        ["\"I'm still at the park.\"", [call("tn_lyle_plain")]],
      ]),
    ],
    tn_lyle_drafts2: [
      CH("Try again:", [
        ["\"I'm sorry if...\"", [say("Brother Lyle", "'If.' She'll circle the 'if.'"), call("tn_lyle_plain")]],
        ["\"I'm still at the park.\"", [call("tn_lyle_plain")]],
      ]),
    ],
    tn_lyle_drafts3: [
      CH("Try again:", [
        ["\"The Lord sees...\"", [say("Brother Lyle", "That's a sermon. She's heard it."), call("tn_lyle_plain")]],
        ["\"I'm still at the park.\"", [call("tn_lyle_plain")]],
      ]),
    ],
    tn_lyle_plain: [
      ...N("The plainest one. You write it out for him so he can see it on its own."),
      ...N("Rachel — I'm still at the park. I'd like to hear from you. You don't have to agree with me. Dad."),
      W(1200),
      say("Brother Lyle", "That's four lines."),
      say("Orion", "It's enough."),
      say("Brother Lyle", "It doesn't mention the Lord."),
      say("Orion", "It mentions you. That's the part she doesn't have."),
      ...N("He copies it out in careful print, folds it twice, and seals the envelope before he can change his mind."),
      give("tn_lyle_letter"),
      say("Brother Lyle", "Ruth comes through on Main Street. You give it to her. If I hand it to her myself, I'll take it back."),
      ...N("He presses something into your hand: a pocket testament, the cover worn down to the cardboard."),
      say("Brother Lyle", "For your trouble. Don't read it. Or do. I'm not your father."),
      give("sy_pocket_testament"),
      Q("qar_preacher_letter", "step", "Three drafts. The plainest one: 'Rachel — I'm still at the park. I'd like to hear from you. You don't have to agree with me. Dad.' Ruth will take it."),
    ],
    tn_lyle_mail: [
      say("Ruth", "Is that for me? It's for me. It's always for me."),
      ...N("You hand her Brother Lyle's letter. She reads the address, then the name on the return, and looks across at the park bench."),
      say("Ruth", "Rachel Amos, Dayton. I'll get it there."),
      ...N("She puts it in the satchel with the bills and the catalogs, as if it's ordinary."),
      take("tn_lyle_letter"), set("tn_letter_mailed"), set("tn_mail_wait"),
      Q("qar_preacher_letter", "step", "Ruth took Lyle's letter. Rachel Amos, Dayton. She put it in with the catalogs, like it was ordinary."),
    ],
    // C7: the letter back
    tn_lyle_reply: [
      set("tn_lyle_reply"),
      // T0: Ruth delivers in working hours; otherwise the envelope came earlier and he has been sitting on it
      // (round two: "working hours" is Ruth's own schedule, and off them he has been waiting on the bench whatever the hour)
      IF("here:ruth", [
        ["move", "mailcarrier", "to:40,27", { face: "right" }],
        ["gesture", "mailcarrier", "hand"],
        ...N("Ruth crosses the green on her route and stops at the bench, which she has never done. One envelope. She hands it to Brother Lyle and keeps walking."),
        ["move", "mailcarrier", "to:48,28", { wait: false }],
        em("preacher", "!"),
      ], [
        ...N("Brother Lyle is on the bench at {time}, in his good jacket, with one envelope in both hands. Ruth brought it on her route, he says. He hasn't opened it. He's been waiting for a witness."),
        em("preacher", "!"),
      ]),
      ["gesture", "preacher", "read"],
      ...N("He reads it standing up. Then he folds it very small."),
      ["gesture", "preacher", null],
      say("Brother Lyle", "\"Dad. Got your letter. I'm okay. Don't preach at me. R.\""),
      W(1200),
      say("Brother Lyle", "That's four sentences."),
      W(1200),
      say("Brother Lyle|sad", "That's four more than last year."),
      W(1500),
      ["gesture", "preacher", "pocket"],
      ["move", "preacher", "to:40,30", { speed: "slow" }],
      ["gesture", "preacher", null],
      ["pose", "preacher", "sit", { face: "down", persist: true }],
      ...N("He puts it in his shirt pocket, behind the pen, and sits down."),
      W(1200),
      ...N("He doesn't preach for the rest of the day. The bench is just a bench."),
      W(900),
      Q("qar_preacher_letter", "done", "Rachel wrote back. Four sentences. Four more than last year."),
    ],

    // -------------------------------------------------------------------------
    // Booth Four: qar_booth_four, qar_traffic_light (L4), L12, the pie poll
    // -------------------------------------------------------------------------
    tn_booth4: [
      IF("act>=2&quest:qar_pie&!tn_pie_poll", [
        CH(null, [
          ["Hear today's argument", [call("tn_booth_arg")]],
          ["Ask about the pie", [call("tn_pie_poll")]],
        ]),
      ], [call("tn_booth_arg")]),
    ],
    tn_booth_arg: [
      IF("tn_tl_1&tn_tl_2&tn_tl_3&!questdone:qar_traffic_light", [call("tn_tl_verdict")], [
      IF("act==1", [...N("Booth Four. Bev is holding it for the Committee. The Committee is Gil and Royce, and they're at the counter, which Bev considers a betrayal.")], [
        IF("act==2", [call("tn_booth_2")], [
          IF("act==3", [call("tn_booth_3")], [
            IF("act==4", [call("tn_booth_4")], [
              IF("act==5", [call("tn_booth_5")], [
                IF("act==6", [call("tn_booth_6")], [call("tn_booth_7")]),
              ]),
            ]),
          ]),
        ]),
      ]),
      ]),
    ],
    tn_booth_2: [
      IF("!quest:qar_traffic_light", [
        IF("!quest:qar_booth_four", [Q("qar_booth_four", "start", "The Booth Four Committee: Gil, Royce and Bev. One argument a week, thirty years running. Somebody has to check.")]),
        ["pose", "counter_man1", "stand", { face: "down" }],
        ["wait", 300],
        ["pose", "counter_man2", "stand", { face: "down" }],
        ...N("Gil and Royce swivel around on their stools. Bev doesn't move. Bev never moves."),
        say("Gil", "The light at Main and Mill is timed against me personally."),
        ["gesture", "counter_man2", "shrug", { wait: false }],
        say("Royce", "It's a light, Gil."),
        say("Bev", "It does go red when he walks up. I've seen it."),
        ["gesture", "counter_man1", "point", { wait: false }],
        say("Gil", "You're an engineer. Go time it. Main and Mill, by St. Brigid's. Three poles, three corners. Do it right."),
        Q("qar_traffic_light", "start", "Gil says the light at Main and Mill is timed against him personally. Time a cycle from each signal pole: north-west by the church lot, and the two on the south corners either side of Mill Street."),
      ], [
        IF("tn_tl_1&tn_tl_2&tn_tl_3&!questdone:qar_traffic_light", [call("tn_tl_verdict")], [
          IF("questdone:qar_traffic_light", [say("Bev", "I still want it in writing. A napkin is not writing. A napkin is a napkin.")],
            [say("Gil", "Well? You time it or not? Main and Mill, the three signal poles. One cycle each. Do it right.")]),
        ]),
      ]),
    ],
    tn_tl_a: [
      ["gesture", "player", "hold:phone"],
      ...N("The signal pole on the north-west corner of Main and Mill, by the church lot. You start the stopwatch on your phone as it goes red."),
      W(900),
      ...N("Red: ninety-four seconds. Green: thirty-one. A truck idles through the whole red with its window down, playing the same song twice."),
      ["gesture", "player", null],
      set("tn_tl_1"), call("tn_tl_check"),
    ],
    tn_tl_b: [
      ["gesture", "player", "hand"],
      ["gesture", "player", "hold:phone"],
      ...N("The south-west corner, where Mill Street meets Main. The crosswalk button is bolted to the signal pole at hip height. You press it. It clicks. You time the cycle anyway."),
      W(900),
      ...N("Red: ninety-four. Green: thirty-one. The button, as far as you can tell, is connected to nothing. It's a very good click."),
      ["gesture", "player", null],
      set("tn_tl_2"), call("tn_tl_check"),
    ],
    tn_tl_c: [
      ["gesture", "player", "hold:phone"],
      ...N("The south-east corner, the pole across Mill Street. Third cycle."),
      W(900),
      ...N("Red: ninety-four. Green: thirty-one. A dog waits with you through all of it, sits when it's red, and crosses on green without being told."),
      ["gesture", "player", null],
      set("tn_tl_3"), call("tn_tl_check"),
    ],
    tn_tl_check: [
      IF("tn_tl_1&tn_tl_2&tn_tl_3", [Q("qar_traffic_light", "step", "Three cycles: ninety-four seconds red, thirty-one green, no pedestrian sensing. Booth Four needs to hear this.")]),
    ],
    tn_tl_verdict: [
      ["gesture", "player", "write"],
      ...N("You lay it out on a napkin: three cycles, all the same. The pedestrian button has a satisfying click and no other function."),
      ["gesture", "player", null],
      say("Orion", "It's timed against everyone, Gil."),
      W(600),
      IF("cy_martin_died", [
        say("Gil", "Everybody. Huh."),
        ...N("He turns his cup a quarter turn. Royce waits for the rest of it. It doesn't come."),
        say("Royce", "That's just called a traffic light, Gil."),
        say("Bev", "I want it in writing."),
        ...N("You give her the napkin. She puts it in her purse, where it will be produced as evidence for years."),
        ...N("Gil slides a stopwatch down the counter. Plastic, on a lanyard. PROPERTY OF ARDEN HIGH ATHLETICS, 1983."),
        say("Gil", "Go on. Take it."),
      ], [
        say("Gil", "So it IS personal. Against everybody."),
        say("Royce", "That's just called a traffic light."),
        say("Bev", "I want it in writing."),
        ...N("You give her the napkin. She puts it in her purse, where it will be produced as evidence for years."),
        ...N("Gil slides a stopwatch down the counter. Plastic, on a lanyard. PROPERTY OF ARDEN HIGH ATHLETICS, 1983."),
        say("Gil", "You earned it. The athletic department hasn't noticed since 1983."),
      ]),
      give("sy_stopwatch"),
      Q("qar_traffic_light", "done", "Ninety-four seconds red, thirty-one green, no pedestrian sensing. It's timed against everyone. Gil considers this a victory."),
      Q("qar_booth_four", "step", "II: the light at Main and Mill. Timed against everyone. Settled."),
    ],
    tn_booth_3: [
      IF("!tn_booth3", [
        IF("!quest:qar_booth_four", [Q("qar_booth_four", "start", "The Booth Four Committee: Gil, Royce and Bev. One argument a week, thirty years running. Somebody has to check.")]),
        say("Bev", "That clock's fast."),
        say("Royce", "It's not fast."),
        ...N("You check it against your phone. Your phone says {time}. The Lantern clock over the pie case is four minutes ahead of it."),
        say("Orion", "It's four minutes fast."),
        say("Sarah", "Since 1996. So you all leave on time."),
        say("Gil", "So it's a lie."),
        W(600),
        say("Sarah", "It's a calibration."),
        set("tn_booth3"),
        Q("qar_booth_four", "step", "III: the Lantern clock is four minutes fast. Since 1996, on purpose. Sarah calls it a calibration. She's right."),
      ], [say("Gil", "Four minutes a day for thirty years. You know how much time that is?"), say("Royce", "It's the same four minutes, Gil.")]),
    ],
    tn_booth_4: [
      IF("!tn_booth4", [
        IF("!quest:qar_booth_four", [Q("qar_booth_four", "start", "The Booth Four Committee: Gil, Royce and Bev. One argument a week, thirty years running. Somebody has to check.")]),
        say("Bev", "So. Rome. They made me a cappuccino at four in the afternoon in 1979."),
        say("Orion", "In Rome they'd tell you not to order one after eleven."),
        say("Bev", "They told me. They made it anyway. I'll never forget it."),
        say("Royce", "You were twenty-six, Bev."),
        say("Bev", "I was twenty-six and in Rome, Royce. I'd have ordered a cappuccino at midnight."),
        set("tn_booth4"),
        Q("qar_booth_four", "step", "IV: Bev had a cappuccino at four in the afternoon in Rome, in 1979. She was twenty-six. Nobody's arguing with that."),
      ], [say("Bev", "Bring me back a cappuccino. I don't care what time it is.")]),
    ],
    tn_booth_5: [
      IF("!tn_booth5", [
        IF("!quest:qar_booth_four", [Q("qar_booth_four", "start", "The Booth Four Committee: Gil, Royce and Bev. One argument a week, thirty years running. Somebody has to check.")]),
        say("Gil", "Watched it twice. Didn't understand it twice. But he didn't yell. You can trust a man that doesn't yell."),
        say("Royce", "My nephew says he's a shill."),
        say("Bev", "Your nephew sells knives on the internet."),
        ...N("Royce considers this, and lets it go."),
        set("tn_booth5"),
        Q("qar_booth_four", "step", "V: Gil watched my video twice and didn't understand it twice. I didn't yell. Booth Four has decided that counts."),
      ], [say("Bev", "Sit. Eat. Royce, move your hat.")]),
    ],
    tn_booth_7: [
      ...N("Booth Four. Bev is saving your seat. She says so twice, in case you were thinking of not coming back."),
      IF("!tn_booth7", [
        set("tn_booth7"),
        say("Gil", "Antarctica. What've they even got down there?"),
        say("Royce", "There's nothing down there, Gil."),
        say("Gil", "That's what they'd want you to think."),
        W(700),
        say("Bev", "Sit. Eat. You're coming back to that seat. I'm not breaking in a new one."),
      ]),
    ],
    tn_booth_6: [
      IF("!questdone:qar_booth_four", [
        IF("cy_martin_died", [
          ...N("Booth Four. Gil, Royce, Bev. The usual coffee, the usual sugar. Nobody has started an argument."),
          ...N("Bev brought one. You can tell; she has it ready, folded in her purse. She doesn't take it out."),
          W(1500),
          ...N("Sarah comes by twice with the pot. The second time, nobody's cup needs it."),
          W(900),
          ...N("When you get up to go, Bev puts a card on the table. Laminated, a little crooked: BOOTH FOUR. MEMBER. MERCER."),
        ], [
          say("Gil", "Question for the engineer. Is that counter level?"),
          say("Royce", "It's level."),
          ...N("Martin, from the end of the counter, without looking up:"),
          say("Martin", "Two-tenths of a degree toward the pie case. Since '96. Sarah shimmed it so the coffee doesn't walk."),
          W(600),
          say("Bev", "Settled. Give him the card."),
          say("Gil", "Give HIM the card?"),
          say("Bev", "He asked. That's the job."),
          ...N("Bev puts a card on the table. Laminated, a little crooked: BOOTH FOUR. MEMBER. MERCER."),
        ]),
        give("sy_booth_card"),
        Q("qar_booth_four", "done", "Booth Four made me a member. One argument a week. Somebody has to check."),
      ], [...N("Booth Four. Your coffee is already poured. Nobody mentions it.")]),
    ],
    tn_gil: [
      IF("act==5", [say("Gil", "They put cameras on the cameras now. I read it. Somewhere.")], [
        IF("cy_martin_died", [...N("Gil nods at you. He doesn't bring up the plate cameras. You notice.")],
          [say("Gil", "The usual. Don't ask me what it is.")]),
      ]),
    ],
    tn_royce: [
      IF("act==5", [say("Royce", "Don't break the law and you've got nothing to worry about. I said that for thirty years. I'm reviewing it.")],
        [IF("cy_martin_died", [say("Royce", "Gil's been quiet. I don't like it. I didn't think I'd say that.")],
          [say("Royce", "Gil's got a new theory. It's about the pie. I liked the cameras better.")])]),
    ],

    // -------------------------------------------------------------------------
    // qar_pie (L11): What Kind of Pie
    // -------------------------------------------------------------------------
    tn_pie_case: [
      IF("act==5&investigators_done&tn_nc_no&!quest:qar_night_counter", [call("tn_nc_ask")], [
        IF("!quest:qar_pie", [call("tn_pie_1")], [
          IF("act==7&!questdone:qar_pie", [call("tn_pie_7")], [
            IF("cp_jolene_pie&!tn_pie_jolene", [call("tn_pie_jolene")], [
              IF("act>=5&party:elise&!tn_pie_elise1", [call("tn_pie_elise1")], [
                IF("act>=5&party:elise&tn_pie_elise1&!tn_pie_e_wait&!tn_pie_elise2", [call("tn_pie_elise2")], [
                  ...N("The pie case. One pie, under glass, cut into eight. The card in front of it says PIE."),
                ]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
    tn_pie_1: [
      say("Sarah", "Pie."),
      say("Orion", "What kind?"),
      say("Sarah", "The kind we have."),
      ...N("She cuts you a slice. It's very good. You can't place it. You try for the whole slice."),
      give("ar_pie"),
      Q("qar_pie", "start", "Sarah won't say what kind of pie it is. Nobody at the counter can remember a time she did."),
    ],
    tn_pie_poll: [
      set("tn_pie_poll"),
      ...N("You put the question to the Committee."),
      say("Gil", "Rhubarb. Has been since Carter."),
      say("Royce", "Apple. With a secret."),
      say("Orion", "What's the secret?"),
      say("Royce", "If I knew, it wouldn't be a secret. It'd just be apple."),
      say("Bev", "Sweet potato. And she knows it."),
      ...N("Across the room, Sarah refills a coffee nobody asked her to refill, and does not look over."),
      Q("qar_pie", "step", "The Booth Four poll: rhubarb (Gil), apple with a secret (Royce), sweet potato (Bev). Sarah did not look over."),
    ],
    tn_pie_jolene: [
      set("tn_pie_jolene"),
      say("Orion", "I met your cousin. Out west. The Lamplighter."),
      say("Sarah", "Jolene."),
      say("Orion", "Same pie."),
      say("Sarah", "Same card. Grandma wrote one for each of us. Mine says PIE. Hers says PIE."),
      say("Orion", "So what kind—"),
      say("Sarah", "Pie, hon."),
      Q("qar_pie", "step", "Jolene at the Lamplighter has the same card. Grandma's. It says PIE."),
    ],
    tn_pie_elise1: [
      set("tn_pie_elise1"), set("tn_pie_e_wait"),
      ...N("Sarah sets a slice in front of Elise without being asked. Pie is on the house this month, for anybody who comes in with you."),
      say("Elise", "What is it?"),
      say("Sarah", "Pie."),
      ...N("Elise looks at the slice. Then at you. Then at the slice again, the way she looks at a dataset somebody else reduced."),
      say("Elise", "I'm not doing this."),
      ...N("She eats all of it."),
      Q("qar_pie", "step", "Elise said she wasn't doing this. She ate all of it."),
    ],
    tn_pie_elise2: [
      set("tn_pie_elise2"),
      ...N("Elise gets to the pie case before you do. She has a fork. She is holding it like she doesn't."),
      say("Elise", "...The density's wrong for apple."),
      say("Elise", "It has rhubarb-adjacent behavior. I'm not putting that in writing."),
      say("Sarah", "Nobody asked you to, hon."),
      Q("qar_pie", "step", "Elise: 'rhubarb-adjacent behavior.' She will not put that in writing."),
    ],
    tn_pie_7: [
      ...N("Sarah is wrapping something in wax paper before you reach the counter. A slice. Then two more. Then a thermos, filled to the top."),
      say("Sarah", "For the plane. They don't feed you anymore."),
      say("Orion", "Sarah. Before I go. What kind is it?"),
      W(1200),
      say("Sarah", "It's whatever you think it is, hon. That's the recipe."),
      ["quiet", true],
      give("sy_slice_unknown", 3), give("sy_thermos"),
      ...N("She pushes the bundle across the counter and goes to refill a coffee nobody asked her to refill."),
      ["quiet", false],
      Q("qar_pie", "done", "Unresolved. Delicious."),
    ],
    tn_ray: [
      IF("questdone:qar_page_eleven", [say("Ray", "Crullers are from this morning. They're fine."), ["shop", "tn_bakery_ray"]], [
        IF("quest:qar_pie&!tn_pie_ray", [
          ...N("A big man in a flour-white T-shirt, working dough at the back table like it owes him an apology."),
          say("Orion", "The Lantern's pie. I hear you bake it."),
          say("Ray", "It's Sarah's recipe. I just bake it."),
          say("Orion", "So what kind is it?"),
          say("Ray", "I bake it from a card that says PIE and a list of quantities with no nouns."),
          say("Ray", "Two cups. One cup. A pinch. Three. Three what, the card doesn't say. I've been making it for nine years. It comes out right every time."),
          set("tn_pie_ray"),
          Q("qar_pie", "step", "Ray bakes the Lantern's pie from a card that says PIE and a list of quantities with no nouns."),
        ], [say("Ray", "Back's for baking. Front's for Kim. You want something, ask Kim.")]),
      ]),
    ],

    // -------------------------------------------------------------------------
    // qar_page_eleven (Nadia loyalty)
    // -------------------------------------------------------------------------
    tn_carving: [
      IF("tn_p11_done&party:nadia&!tn_p11_carve2", [
        set("tn_p11_carve2"),
        ...N("Nadia runs a thumb over the N.R. in the table without looking at it."),
        say("Nadia", "Fine. I was sixteen. I had a pocketknife and a point of view."),
      ], [
        IF("party:nadia&!tn_p11_1", [call("tn_p11_booth")],
          [...N("The back booth. Somebody carved N.R. into the table in 2004. The edges have gone soft from twenty years of elbows.")]),
      ]),
    ],
    tn_p11_booth: [
      set("tn_p11_1"),
      ...N("Nadia sets her laptop down right on top of the carving. Sarah sees from across the room."),
      mv("sarah", "RRRRRR"), face("sarah", "right"),
      say("Sarah", "N.R., 2004. Some of us remember."),
      say("Nadia", "That could be anyone."),
      say("Sarah", "It could be. It's you."),
      ...N("Sarah tops up Nadia's coffee, which was already full, and goes back to the counter."),
      mv("sarah", "LLLLLL"), face("sarah", "down"),
      Q("qar_page_eleven", "start", "Somebody carved N.R. into the Lantern's back booth in 2004. Sarah remembers. Nadia says it could be anyone."),
    ],
    tn_p11_story: [
      set("tn_p11_story"),
      ...N("On the way out of town, between a complaint about the county's parking ordinance and a question about whether Leah likes teaching, Nadia tells you about 2011."),
      say("Nadia", "County commissary. I had a memo. Real letterhead, real signature, real date. It said the manager was skimming from the inmate fund."),
      say("Nadia", "It was a draft. Somebody wrote it and nobody ever acted on it. I ran it anyway."),
      say("Nadia", "His name was Ray Tolliver. He lost his job. My correction ran on page eleven. Under the obituaries."),
      W(1200),
      say("Nadia", "That's where I got it. 'A document proves what someone wrote, not that it was true.' I didn't read it somewhere. I paid for it. He paid more."),
      W(900),
      say("Nadia", "He bakes now. Arden Bakery, in the back. His daughter Kim runs the counter. Anyway. Does she like it? Leah. Teaching."),
      Q("qar_page_eleven", "step", "2011: Nadia ran a real memo that was only a draft. Ray Tolliver lost his job. The correction ran on page eleven, under the obituaries. He bakes now, at Arden Bakery."),
    ],
    tn_p11_door: [
      ...N("Nadia stops on the sidewalk outside Arden Bakery. Through the window: Kim at the register, and past her, at the back table, a big man in a flour-white T-shirt."),
      say("Nadia", "I'm going in."),
      W(900),
      say("Nadia", "You can come. You don't have to."),
      CH(null, [
        ["Go in with her", [set("tn_p11_done"), ["warp", "arden_bakery"], call("tn_p11_inside")]],
        ["Wait outside", [set("tn_p11_done"), call("tn_p11_outside")]],
      ]),
    ],
    tn_p11_inside: [
      ...N("The bell over the door. Kim looks up, sees Nadia, and looks at the back."),
      em("tn_ray", "..."),
      ...N("Ray Tolliver wipes his hands on a towel for longer than his hands need. He looks at you first."),
      say("Ray", "This your idea?"),
      say("Orion", "No."),
      say("Ray", "Good."),
      say("Nadia", "Mr. Tolliver. I'm Nadia Reyes. I wrote the commissary story in 2011."),
      say("Ray", "I know who you are."),
      W(1200),
      say("Ray", "I read the correction. Page eleven. Under the obituaries. Nobody reads page eleven."),
      say("Nadia", "I know. It was the only page they'd give me."),
      W(1200),
      say("Ray", "My mother read it. Cut it out. Put it on the fridge next to my brother's bowling thing."),
      W(1500),
      say("Ray", "You want a cruller? They're from this morning. They're fine."),
      ...N("He puts one in a wax-paper bag. Then he goes into the back and comes out with something flat, wrapped in a dish towel."),
      say("Ray", "She framed it, after. It's been in the back since she passed. I don't need it on a wall to remember it."),
      ["warp", "arden", 44, 20],
      call("tn_p11_after"),
    ],
    tn_p11_outside: [
      ...N("You stay on the sidewalk. Through the window you watch her talk. Ray doesn't move. Then he sits down across from her."),
      W(1800),
      ...N("Then he puts something in a wax-paper bag. Then he goes into the back and comes out with something flat, wrapped in a dish towel, and hands both across the counter."),
      call("tn_p11_after"),
    ],
    tn_p11_after: [
      ...N("Outside. Nadia stands on the sidewalk holding a wax-paper bag, with a picture frame under her arm."),
      say("Nadia", "He gave me a cruller."),
      say("Orion", "Is that good?"),
      say("Nadia", "I don't know yet. I'm going to eat it and find out."),
      W(900),
      ...N("The frame is a newspaper clipping, gone brown at the edges. CORRECTION. Page eleven. Somebody cut it out very carefully, a long time ago."),
      give("sy_page_eleven"),
      ["resolve", "nadia", "sy_rs_page_one"],
      say(null, "Nadia's Resolve is now Correction, Page One."),
      set("tn_nadia_loyal"),
      Q("qar_page_eleven", "done", "Nadia went to see Ray Tolliver. He read the correction. His mother cut it out and put it on the fridge. He gave her a cruller."),
    ],

    // -------------------------------------------------------------------------
    // qar_night_counter (Act V)
    // -------------------------------------------------------------------------
    // Round two (hours): Sarah has the counter 8 PM to 10 AM (Peg has days), so she asks only on her own shift
    tn_nc_ask: [IF("here:sarah", [
      ...N("Sarah is behind the counter with one hand flat on the small of her back, pouring coffee with the other like nothing's wrong."),
      em("sarah", "sweat"),
      say("Sarah", "Don't. I know how I look."),
      // T0: the shift starts at the real hour: the night counter after dark, the lunch counter by day
      IF("time:evening,night,late", [
        say("Sarah", "My back's out. I've got the counter all night, and I'm not going to make it through."),
        say("Sarah", "You take it till I can stand up. You're up anyway. Everybody in this county knows you're up anyway."),
      ], [
        say("Sarah", "My back's out. Peg's not in till ten, and I'm not going to make it."),
        say("Sarah", "You take it till I can stand up. You're here anyway. Everybody in this county knows you're here anyway."),
      ]),
      CH(null, [
        ["Cover the counter", [call("tn_nc_shift")]],
        ["\"Not now.\"", [set("tn_nc_no"), say("Sarah", "Then sit down and eat something. I'll ask again. I'm very persistent for a woman who can't bend over.")]],
      ]),
    ])],
    tn_nc_shift: [
      Q("qar_night_counter", "start", "Sarah's back is out. I'm covering the Lantern counter until she can stand up."),
      ["card", "{time}."],
      set("tn_nc_live"),
      ["warp", "lantern", 10, 1],
      IF("time:evening,night,late", [["tint", "night"], ["music", "night"]]),
      mv("sarah", "RRRRRR"), face("sarah", "down"),
      ...N("Sarah lies down across the back booth by the window with a heating pad and her eyes closed. She is not asleep. She is supervising."),
      say("Sarah", "Coffee's on the left. Decaf's on the right. Nobody gets decaf unless they ask twice."),
      set("tn_nc_g"),
      mv("tn_nc_gil", "UUUUL"),
      note("You're the counter. Gil's across it, waiting."),
    ],
    // L1: the shift is served. Each customer walks up to the counter and waits for you (tn_nc_idle routes);
    // the phone rings on the wall behind you if Dale calls; the shift ends when you go back to Sarah's booth.
    tn_nc_idle: [IF("tn_nc_g&!tn_nc_g_out", [call("tn_l_nc_gil")], [IF("tn_nc_p&!tn_nc_p_out", [call("tn_l_nc_paulsen")], [
      IF("tn_nc_t&!tn_nc_t_out", [call("tn_l_nc_trucker")], [say(null, "A customer, waiting on you. You're the counter now.")])])])],
    tn_l_nc_gil: [
      say("Gil", "The usual."),
      say("Orion", "What's the usual?"),
      say("Gil", "If you have to ask, it isn't the usual."),
      ...N("You give him coffee, black, and a slice of pie. He doesn't complain, which is how you find out it was the usual."),
      say("Gil", "What do I owe you?"),
      ...N("You have no idea. You say five dollars. He pays it without looking."),
      mv("tn_nc_gil", "RDDDD"), set("tn_nc_g_out"),
      ["card", "Later."],
      set("tn_nc_p"),
      mv("tn_nc_paulsen", "UUUUL"),
    ],
    tn_l_nc_paulsen: [
      IF("a5_inv_card", [...N("You know him by his voice before anything else: the voicemail, the card in your door. A sweater with a reindeer on it.")], [
        IF("holiday:christmas", [...N("One of the two men from your front walk. No raincoat this time. A sweater with a reindeer on it. It's the month for it, and he still looks like he lost a bet.")],
          [...N("One of the two men from your front walk. No raincoat this time. A sweater with a reindeer on it, in a month with no reindeer.")]),
      ]),
      IF("time>=evening", [say("Paulsen", "Evening. I'm off duty. I'd like a piece of pie.")], [
        IF("time:afternoon", [say("Paulsen", "Afternoon. I'm off duty. I'd like a piece of pie.")], [say("Paulsen", "Morning. I'm off duty. I'd like a piece of pie.")]),
      ]),
      IF("a5_inv_card", [
        say("Orion", "You left a card in my door."),
        say("Paulsen", "At a reasonable hour we'd have knocked. Paulsen. I'm not here. I'm eating pie."),
      ], [
        say("Orion", "We've met."),
        say("Paulsen", "We have. Paulsen. I'm not here. I'm eating pie."),
      ]),
      ...N("He eats it slowly, looking at nothing, like a man who has spent a long week asking people what he was asked to ask."),
      mv("tn_nc_paulsen", "RDDDD"), set("tn_nc_p_out"),
      ["card", "Later still."],
      set("tn_nc_t"),
      mv("tn_nc_trucker", "UUUUL"),
    ],
    tn_l_nc_trucker: [
      say("Trucker", "Coffee. Large. Put it on Cal Rourke's tab."),
      say("Orion", "He has a tab?"),
      say("Sarah", "(from the booth, eyes closed) He has a tab."),
      IF("season:autumn,winter", [
        say("Trucker", "You see the Browns Sunday?"),
        say("Orion", "Part of it."),
        say("Trucker", "That's the right amount. I've got drywall for Columbus and four hours of radio, and I'm going to spend all four of them on that third down."),
        ...N("He talks about the third down for twenty minutes. By the end you know more about the Browns' offensive line than you know about your own furnace. He tips five dollars on a two-dollar coffee."),
      ], [
        say("Trucker", "You see the Guardians last night?"),
        say("Orion", "Part of it."),
        say("Trucker", "That's the right amount. I've got drywall for Columbus and four hours of radio, and I'm going to spend all four of them on that ninth inning."),
        ...N("He talks about the ninth inning for twenty minutes. By the end you know more about the Guardians' bullpen than you know about your own furnace. He tips five dollars on a two-dollar coffee."),
      ]),
      mv("tn_nc_trucker", "RDDDD"), set("tn_nc_t_out"),
      IF("quest:qco_dale&time:evening,night,late", [["sfx", "phone"], set("tn_l_nc_ring"), note("The diner phone, on the wall at the end of the counter.")],
        [note("Quiet. Sarah's on the back booth, supervising. Go and tell her.")]),
    ],
    tn_l_nc_phone: [
      unset("tn_l_nc_ring"),
      IF("quest:qco_dale", [
        ...N("The diner phone. You pick it up."),
        say("Dale", "Is this Night Line?"),
        say("Orion", "It's the Lantern, Dale."),
        W(900),
        say("Dale", "Same thing, this time of night."),
        ...N("He stays on a while. Neither of you says much. Then he says goodnight, to you or to Marty, and hangs up."),
      ]),
      note("Quiet. Sarah's on the back booth, supervising. Go and tell her."),
    ],
    tn_l_nc_end: [
      ["card", "The end of the shift."],
      mv("sarah", "LLLLLL"), face("sarah", "down"),
      ...N("Sarah gets up off the booth like a woman twenty years younger, then holds onto the counter like one twenty years older."),
      say("Sarah", "You overcharged Gil a dollar."),
      say("Orion", "I didn't know what the usual cost."),
      say("Sarah", "Good. He's been underpaying since 1994."),
      ...N("She takes a mug off the hook behind her. White, chipped, older than the clock. It has never once been empty at the Lantern, and she doesn't intend for it to start."),
      give("sy_bottomless_cup"),
      unset("tn_nc_live"), ["warp", "lantern", 11, 6], ["tint", "none"], ["music", "town"],
      Q("qar_night_counter", "done", "I covered the Lantern counter until Sarah could stand up. I overcharged Gil a dollar. Sarah approves."),
    ],

    // -------------------------------------------------------------------------
    // qar_investigator_pie (Act VI)
    // -------------------------------------------------------------------------
    tn_darlene_coda: [
      IF("!tn_dcoda_hi", [
        set("tn_dcoda_hi"),
        ...N("Darlene Pruitt at the counter, with a crossword and a cardigan. It's the first time you've seen her sitting down."),
        say("Darlene", "Thirty-seven years of nights. Now I'm asleep by ten and awake at three. So I come here."),
      ]),
      IF("has:cy_blank_reel&!tn_dcoda_reel", [
        set("tn_dcoda_reel"),
        say("Orion", "I went down. B5. There's a reel labelled 1994."),
        say("Darlene", "Blank."),
        say("Orion", "Blank. The pool log says REUSE. Every other line has a note after it. Softball. Phil's party. That one doesn't."),
        W(900),
        say("Darlene", "Joyce noted every reel she ever wiped. Every one."),
        say("Darlene", "Doesn't prove anything. She might've had a cold that week."),
        say("Orion", "She might have."),
        say("Darlene", "Write it down anyway. Then go home."),
      ], [IF("cy_b6_dennis&!tn_dcoda_dennis", [
        set("tn_dcoda_dennis"),
        say("Orion", "Darlene. May 2003. The schedule."),
        W(700),
        say("Darlene", "I know who covered. I've always known."),
        say("Darlene", "He thinks I didn't notice. Let him."),
      ], [say("Darlene", "Seven across is GAUGE. Nobody in this diner believes me.")])]),
    ],
    tn_dennis_coda: [
      say("Dennis", "She knows, doesn't she."),
      say("Orion", "She knows."),
      W(600),
      say("Dennis", "Don't tell her I know she knows."),
    ],
    tn_paulsen_pie: [
      IF("!questdone:qar_investigator_pie", [
        IF("tn_nc_p", [...N("Paulsen, at the counter. The reindeer sweater is gone. This one has a moose. A slice of pie in front of him. He sees you and holds up a hand: not now.")],
          [IF("a5_inv_card", [...N("At the counter, in a cardigan, a man you know from a voicemail and a business card. A slice of pie in front of him. He sees you and holds up a hand: not now.")],
            [...N("At the counter, in a cardigan, one of the two polite men from your front walk. A slice of pie in front of him. He sees you and holds up a hand: not now.")])]),
        IF("!tn_nc_p", [IF("a5_inv_card", [say("Paulsen", "Paulsen. The card in your door.")], [say("Paulsen", "Paulsen. We've met.")])]),
        say("Paulsen", "I'm not here. I'm eating pie."),
        ...N("He takes a bite and considers it, professionally."),
        say("Paulsen", "What kind is this?"),
        // Round two (hours): whoever has the counter answers (Sarah nights, Peg days)
        IF("here:sarah", [say("Sarah", "Pie.")], [say("Peg", "Pie.")]),
        W(900),
        say("Paulsen", "...Fair."),
        ...N("He counts out the tip twice. Exactly twenty percent, to the cent."),
        ...N("He checks the math on a napkin, and leaves the napkin too."),
        IF("here:sarah", [Q("qar_investigator_pie", "done", "Investigator Paulsen, off duty, asked what kind of pie it was. Sarah said pie. He tipped exactly twenty percent.")],
          [Q("qar_investigator_pie", "done", "Investigator Paulsen, off duty, asked what kind of pie it was. Peg said pie. He tipped exactly twenty percent.")]),
      ], [say("Paulsen", "I'm still not here.")]),
    ],

    // -------------------------------------------------------------------------
    // Darts (the Lantern): Evan I-IV, Kline V (qar_browns, L16), Gil VI
    // (The darts score lands in S.last; no condition can read it, so the scenes are written to hold whatever you throw.)
    // -------------------------------------------------------------------------
    tn_darts: [
      // Round two (hours): the Browns scene waits for Kline and Evan (the replay runs noon to eleven)
      IF("tn_browns_on&!tn_browns_done", [IF("here:tn_kline_b|here:tn_kline_bs", [call("tn_browns")], [
        ...N("The dartboard. No Kline, no Evan, and the TV over the counter is on the weather. The Browns game runs noon to eleven."),
      ])], [
        IF("act==6", [call("tn_darts_gil")], [
          IF("act<5", [call("tn_darts_evan")], [...N("The dartboard. Three darts in the triple twenty. Kline's. Nobody pulls them out.")]),
        ]),
      ]),
    ],
    tn_darts_evan: [
      ...N("The Lantern dartboard, by the back hall. Three darts on the ledge, one with a bent flight that gets blamed for everything."),
      CH("Throw a round?", [
        ["Throw", [
          ["minigame", "darts"],
          IF("here:tn_evan_night", [
            say("Evan", "My turn."),
            ...N("Evan throws three darts. He writes a number on the napkin that is larger than the number on the board."),
            say("Orion", "That's not what you threw."),
            say("Evan", "It's what I meant to throw. Intent counts. It's a Tuesday rule."),
          ], [...N("You write your score on the napkin pinned beside the board, under thirty years of other people's. DENNIS has the high score, from 1997. Nobody believes it.")]),
        ]],
        ["Not now", []],
      ]),
    ],
    tn_evan_night: [say("Evan", "Darts. Loser buys. I'm not saying I'm going to win. I'm saying I've already written it down.")],
    tn_browns: [
      // T0: live on a real Sunday afternoon; any other time the Lantern runs a replay, which nobody minds
      IF("!season:autumn,winter", [...N("The Browns are down six on the TV over the counter: the 1986 replay, because Sarah won't watch baseball. The Lantern has the sound up anyway, for once.")], [
      IF("wd:sun&time:afternoon", [...N("Sunday. The Browns are down six on the TV over the counter, and the Lantern has the sound up for once.")],
        [...N("The Browns are down six on the TV over the counter. It's a replay. The Lantern has the sound up anyway, for once.")]),
      ]),
      say("Evan", "Father. You know Orion."),
      say("Kline", "I do. Everybody thinks they do, lately. I'd like to talk about something else for three hours."),
      say("Evan", "Darts. Loser buys coffee. He's going to win, by the way. I'm telling you now so it doesn't come as a shock."),
      ["minigame", "darts"],
      ...N("Kline steps up to the line in his collar and a Browns sweatshirt. He doesn't seem to aim. Three darts, a tight little triangle in the triple twenty."),
      ...N("Whatever you threw, he threw better. He's polite about it."),
      say("Orion", "Father, where did you learn that?"),
      say("Kline", "Seminary. There was a lot of waiting."),
      ...N("On the TV, the Browns punt on third down. Nobody at the Lantern is surprised."),
      say("Evan", "Do you pray for the Browns?"),
      say("Kline", "Every Sunday."),
      say("Evan", "Does it work?"),
      W(900),
      say("Kline", "I've made my peace with the silence."),
      W(900),
      ...N("On the TV, the field goal drifts wide left. Kline doesn't look up. Evan does, and then wishes he hadn't."),
      ...N("Kline buys the coffee anyway. Loser buys, he says, and some weeks the Browns count."),
      give("sy_thermos"),
      set("tn_browns_done"),
      Q("qar_browns", "done", "Father Kline throws darts like a man with a lot of waiting behind him. He prays for the Browns every Sunday. He has made his peace with the silence."),
    ],
    tn_kline_b: [say("Kline", "The line is the line. Toe it, don't cross it. That's darts and most of the catechism.")],
    tn_evan_b: [say("Evan", "Don't let the collar fool you. He's a shark. A shark with a pension.")],
    tn_darts_gil: [
      IF("!tn_darts_gil", [
        set("tn_darts_gil"),
        say("Gil", "You throw? I throw. Loser buys pie. Don't ask Sarah what kind."),
        ["minigame", "darts"],
        ...N("Gil steps up and throws underhand, like a man feeding ducks. Twenty. Twenty. The bull."),
        IF("cy_martin_died", [
          say("Gil", "Martin threw underhand. Said overhand was showing off."),
          say("Royce", "He beat you every time."),
          say("Gil", "He beat everybody every time. That's not a theory either."),
        ], [
          say("Gil", "Plate cameras can't track underhand. That's my theory."),
          say("Royce", "It's darts, Gil."),
        ]),
        ...N("You buy the pie. It's the kind they have."),
      ], [...N("Gil is still at the board, throwing underhand at nobody in particular. He is winning.")]),
    ],

    // -------------------------------------------------------------------------
    // qar_wednesday (L6): The Wednesday Thing
    // -------------------------------------------------------------------------
    tn_tyler: [
      IF("mocked_kline&!apologized_kline", [say("Tyler", "Father K says the Wednesday thing is on hold for some people. He said it to the coffee urn. I think he meant you.")], [
        IF("!kline_texts", [say("Tyler", "Father K's around. He likes to meet people before he makes them sit in a circle.")], [
          say("Tyler", "You here for the Wednesday thing? I'm here for confirmation hours. They count it if I sit."),
          call("tn_wed_offer"),
        ]),
      ]),
    ],
    tn_wed_urn: [
      ...N("A coffee urn and four folding chairs. A card in Father Kline's handwriting: WEDNESDAYS, 7 PM. ALL WELCOME. COFFEE."),
      IF("act==2&!tn_wed_done&kline_texts", [IF("!mocked_kline|apologized_kline", [call("tn_wed_offer")])]),
    ],
    tn_wed_offer: [
      CH("Stay for the Wednesday thing?", [
        ["Sit down", [call("tn_wednesday")]],
        ["Not now", [IF("here:tn_tyler", [say("Tyler", "Lucky.")])]],
      ]),
    ],
    // Round two (hours): the circle needs its people, and Tyler is only around after school (3 to 10 PM). Any other hour
    // it's Kline, the urn and you; the beat comes the same way, with Orion asking the question Tyler asks.
    tn_wednesday: [
      Q("qar_wednesday", "start", "Wednesday at seven, the side room at St. Brigid's. Four chairs, coffee, and Father Kline."),
      IF("!here:tn_tyler", [
        ["fade"],
        ...N("The Wednesday thing is Wednesdays at seven. It's {weekday}, {time}, and the side room has the urn, four folding chairs and nobody in them."),
        ...N("Father Kline plugs in the urn anyway."),
        say("Kline", "Four chairs is a circle. Two people is a circle with room. Sit."),
        say("Kline", "Psalm nineteen. Bear with me, it's short."),
        say("Kline", "\"The heavens declare the glory of God; and the firmament sheweth his handywork. Day unto day uttereth speech, and night unto night sheweth knowledge.\""),
        say("Kline", "\"There is no speech nor language, where their voice is not heard.\""),
        ...N("He lets it sit. The urn ticks."),
        say("Kline", "The psalmist looks up and hears the sky talking. No words, and talking anyway. That's what he wrote. Whether he was right is a different day."),
        W(900),
        say("Orion", "Do you think anybody's listening?"),
        W(1200),
        say("Kline", "I don't know. I talk anyway."),
        W(900),
        say("Kline", "So do you. To that bench of yours, every shift."),
        W(1200),
        ...N("He folds two of the chairs and leaves two up, for whoever comes on Wednesday."),
        W(900),
        say("Kline", "Most of this job is staying in the room after the question."),
        ["quiet", true],
        ...teach("pastoral"),
        W(600),
        ["quiet", false],
        set("tn_wed_done"),
        Q("qar_wednesday", "done", "Not Wednesday, not seven. Psalm nineteen, two chairs and the urn. Most of the job is staying in the room after the question."),
      ], [
      ["fade"],
      set("tn_wed_on"),
      // T0: the real Wednesday evening if it is one; otherwise Kline's standing rule
      IF("wd:wed&time:evening", [...N("Wednesday, seven o'clock. Four folding chairs around the coffee urn.")],
        [...N("The Wednesday thing, on a {weekday}. Father Kline's rule is that it's Wednesday whenever four people and the urn are in the same room.")]),
      ...N("Mrs. Hale has brought a cushion. Gil from the Lantern has brought his opinions. Tyler, fifteen, has brought a phone at two percent."),
      mv("kline", "DDDRRRRRRRR"), face("kline", "up"),
      say("Kline", "Psalm nineteen. Bear with me, it's short."),
      say("Kline", "\"The heavens declare the glory of God; and the firmament sheweth his handywork. Day unto day uttereth speech, and night unto night sheweth knowledge.\""),
      say("Kline", "\"There is no speech nor language, where their voice is not heard.\""),
      ...N("He lets it sit. The urn ticks."),
      say("Kline", "The psalmist looks up and hears the sky talking. No words, and talking anyway. That's what he wrote. Whether he was right is a different evening."),
      say("Gil", "My question is who's listening on the other end. Because the plate cameras on Route 9—"),
      say("Kline", "Next week, Gil."),
      em("tn_tyler", "?"),
      say("Tyler", "If God's real, why's my phone always at two percent?"),
      say("Kline", "That's not theology, Tyler. That's a charger."),
      ...N("Mrs. Hale laughs so hard she has to put her coffee down. Gil says it's a fair question. It isn't. Everybody agrees it isn't. It takes twenty minutes."),
      set("tn_wed_later"), note("The front door. Father Kline is seeing everybody out."),
      ]),
    ],
    // L1: the time cut is walked: the side room empties, and Tyler's question happens at the front door (row 11 of the nave)
    tn_l_wed_door: [
      ["fade"],
      ...N("The chairs are folded. Father Kline holds the door."),
      ...N("Tyler stops in it, hands in his hoodie pocket, not looking at anybody."),
      say("Tyler", "Do you think anybody's listening?"),
      W(1200),
      say("Kline", "I don't know. I talk anyway."),
      W(900),
      say("Kline", "So do you. Into that phone, all night."),
      W(1200),
      ...N("Tyler goes. Kline watches him down the steps and all the way to the corner."),
      W(1200),
      say("Kline", "Most of this job is staying in the room after the question."),
      ["quiet", true],
      ...teach("pastoral"),
      W(600),
      ["quiet", false],
      set("tn_wed_done"),
      Q("qar_wednesday", "done", "Psalm nineteen, four chairs, a phone at two percent. Most of the job is staying in the room after the question."),
    ],
    tn_wed_idle: [say(null, "Somebody in the circle is pretending not to watch the coffee urn.")],

    // -------------------------------------------------------------------------
    // qrm_limoncello hand-off (P5 defines the quest)
    // -------------------------------------------------------------------------
    tn_limoncello: [
      set("tn_limoncello"),
      ...N("You set the bottle on the altar rail. Hand-labelled, in Sister Agnese's handwriting, which is better than yours."),
      em("kline", "..."),
      say("Kline", "She knows I hate this."),
      ...N("He goes into the side room and comes back with two very small glasses. He pours two very small amounts."),
      say("Kline", "Fifty years, she's never once sent me something I like. That's how you know."),
      ...N("He drinks his and makes a face like a man taking medicine. He looks happier than you've seen him."),
      take("ow_limoncello"),
      say("Kline", "Here. For the stomach. Yours, not mine. Mine is past help."),
      give("sy_chamomile", 5),
      ["quest", "qrm_limoncello", "done", "Kline hates limoncello. Agnese knows. Fifty years, she's never sent him something he likes. That's how you know."],
    ],

    // -------------------------------------------------------------------------
    // qar_art_room: the school, the gym, the S&L lobby
    // -------------------------------------------------------------------------
    tn_crossing: [
      IF("act==1", [say("Mrs. Dobbs", "School's up the lane past the church lot. I've had this corner since 1989. Nobody's been hit. I take that personally.")], [
        IF("act<5", [say("Mrs. Dobbs", "Your wife's room is the one with the paint on the windows. You can't miss it. People try.")], [
          IF("act<7", [say("Mrs. Dobbs", "People keep asking me about you. I tell them I hold a sign. That's all I do. I hold a sign.")],
            [say("Mrs. Dobbs", "Going somewhere? Look both ways. Wherever it is.")]),
        ]),
      ]),
      CH("Walk up to Arden Elementary?", [["Go up", [["warp", "tn_school"]]], ["Not now", []]]),
    ],
    tn_summer_lane: [
      IF("act==2&quest:qar_art_room&!tn_art_meeting", [call("tn_summer_up")], [
        IF("act>=5&tn_volcano_done&!tn_fair_done", [call("tn_summer_up")], [
          IF("act==6&tn_art_meeting&!tn_art_vote", [call("tn_summer_up")]),
        ]),
      ]),
    ],
    tn_summer_up: [
      ...N("The lane up past the church lot. No crossing guard in summer. Cars in the school lot, and the gym doors propped open with a folding chair."),
      CH("Walk up to Arden Elementary?", [["Go up", [["warp", "tn_school"]]], ["Not now", []]]),
    ],
    tn_school_in: [
      unset("tn_evan_wait"),
      IF("act==2&quest:qar_art_room&!tn_art_meeting", [call("tn_art_meeting")], [
        IF("act>=5&tn_volcano_done&!tn_fair_done", [call("tn_fair")], [
          IF("act==6&tn_art_meeting&!tn_art_vote", [call("tn_art_vote")]),
        ]),
      ]),
    ],
    tn_art_meeting: [
      // T0: the board meets when you get there; the clock names Thursday only when it is
      // Round two (hours): the school is only open to you when Mrs. Dobbs is on her corner (school days, 7-9 and 2-4),
      // so the meeting Leah's note puts on Thursday at 6:30 has been moved to a special session, and the card says so
      IF("season:summer", [
        IF("hour>=5&hour<12", [...N("The board's summer work session, at eight in the morning, while the Arden Elementary gym is still cool. Forty folding chairs, eleven of them occupied, and a table up front with the board, a microphone, and a pitcher of water nobody touches.")],
          [...N("The board's summer work session, in the Arden Elementary gym, because the district office's air conditioning is out again. Forty folding chairs, eleven of them occupied, and a table up front with the board, a microphone, and a pitcher of water nobody touches.")]),
      ], [
      IF("wd:thu&time:evening", [...N("Thursday, 6:30. The Arden Elementary gym. Forty folding chairs, eleven of them occupied, and a table up front with the board, a microphone, and a pitcher of water nobody touches.")], [
        IF("hour>=5&hour<12", [...N("The budget meeting got moved to a special session before school, because the facilities office has a contractor at nine. The Arden Elementary gym. Forty folding chairs, eleven of them occupied, and a table up front with the board, a microphone, and a pitcher of water nobody touches.")], [
          IF("hour>=12&hour<18", [...N("The budget meeting got moved to a special session after the buses, because the facilities office doesn't do evenings. The Arden Elementary gym. Forty folding chairs, eleven of them occupied, and a table up front with the board, a microphone, and a pitcher of water nobody touches.")],
            [...N("The budget meeting. The Arden Elementary gym. Forty folding chairs, eleven of them occupied, and a table up front with the board, a microphone, and a pitcher of water nobody touches.")]),
        ]),
      ]),
      ]),
      ["warp", "tn_school", 16, 7],
      ["pan", 16, 4],
      say("Board Chair", "Item four. Reallocation of half the east-wing art room for district storage. We've heard from the facilities office. Public comment?"),
      ...N("Leah is in the front row with a folder on her knees. She's holding it so tightly the folder has an opinion."),
      em("tn_leah_m", "sweat"),
      say("Dana", "Mrs. Mercer has asked to speak."),
      ...N("Leah looks back at you. Then at the easels stacked by the door: a dozen of them, folded, that she meant to set up with the kids' work, and hasn't."),
      ["pan", "player"],
      CH(null, [
        ["Stand up and speak", [call("tn_art_speak")]],
        ["Carry the easels in", [call("tn_art_carry")]],
      ]),
      ["fade"],
      set("tn_art_meeting"),
      say("Board Chair", "We'll table it to the next session. Thank you, everyone. Drive safe. Supposed to turn cold."),
    ],
    tn_art_speak: [
      set("tn_art_spoke"),
      ...N("You stand up before she does."),
      say("Orion", "I'm Orion Mercer. I'm not a teacher. I fix timing equipment at Arden Field Systems."),
      say("Orion", "Storage is a problem you solve with a shed. That room is where a hundred and eighty kids learn to look at something for longer than a second. You can't get that back out of a shed."),
      ...N("It goes well. People nod. A man in the back says 'that's right' to nobody. The board writes something down."),
      ...N("Leah sits with the folder on her knees and doesn't open it."),
      Q("qar_art_room", "step", "I spoke at the budget meeting. It went well. Leah didn't open her folder. The vote is at the next session."),
    ],
    tn_art_carry: [
      set("tn_art_carried"),
      ...N("You go to the door and start carrying easels. One at a time, then two. You set them along the wall the way she showed the kids: feet out, ledge level."),
      ...N("Leah watches you do the first three. Then she gets up and helps with the drawings. Self-portraits, second grade. Every one of them has the same nose."),
      say("Leah", "Leah Mercer. Art. This is what the room is for."),
      ...N("She talks for four minutes. Her voice shakes at the start and stops shaking at about the second easel. You stand at the back and hold the door for a parent who's late."),
      Q("qar_art_room", "step", "I carried the easels in. Leah spoke. Her voice stopped shaking at about the second easel. The vote is at the next session."),
    ],
    tn_art_vote: [
      IF("season:summer", [...N("The next session. The gym again, still the one room with working air. More chairs taken this time: parents, two teachers, and a row of kids from the summer art camp who were told they could come if they sat still, and are.")], [
      IF("hour>=5&hour<12", [...N("The next session, before school again. The gym. More chairs taken this time: parents, two teachers, and a row of second graders who were told they could come if they sat still, and are.")],
        [...N("The next session. The gym again. More chairs taken this time: parents, two teachers, and a row of second graders who were told they could come if they sat still, and are.")]),
      ]),
      ["warp", "tn_school", 16, 7],
      ["pan", 16, 4],
      say("Board Chair", "Item two. The east-wing art room. After review, the board will not be reallocating the space. The room stays as it is."),
      ...N("The kids were told not to cheer, and don't, very loudly."),
      ["pan", "player"],
      IF("tn_art_spoke", [
        ...N("Leah thanks Dana. Then the kids. Then Hollis, the janitor, who moved the shelves out and back twice."),
        ["fade"],
        ...N("In the car, in the school lot, with the engine off."),
        say("Leah", "That was mine to win."),
        W(1200),
        ...N("Not angry. Just true."),
        Q("qar_art_room", "step", "They kept the art room. In the car, Leah said: 'That was mine to win.' Not angry. Just true."),
      ], [
        ...N("Leah gets up to speak anyway. Nobody asked her to; the vote is done. She wants it on the record."),
        say("Leah", "Thank you. The room is for looking. We'll keep looking."),
        ...N("Her voice doesn't shake. You hold the door."),
        set("tn_art_room_won"),
        ...N("On the way out, Kaylee from the green hands you a drawing without explanation. The art room, every kid in it, Mrs. Mercer very large at the front. In the doorway, very small, a man holding an easel over his head. Under him, in purple: BRAEV."),
        give("sy_kid_drawing"),
        Q("qar_art_room", "done", "They kept the art room. Leah spoke and her voice didn't shake. I held the door. Kaylee drew me holding an easel. BRAEV."),
      ]),
      set("tn_art_vote"),
    ],
    tn_art_desk: [
      IF("act==5&tn_art_meeting&!tn_art_hung&!has:tn_drawings", [
        ...N("Leah's desk. On the blotter, a manila folder with a sticky note: TWELVE FOR THE S&L LOBBY. THUMBTACKS IN THE DRAWER. THANK YOU. —L"),
        ...N("She left it where you'd find it."),
        give("tn_drawings"),
        Q("qar_art_room", "step", "Leah left twelve drawings for the Savings & Loan lobby. Thumbtacks in the drawer."),
      ], [
        IF("act>=5", [...N("Leah's desk. A mug of brushes. A sticky note on the monitor in her capitals: LOOK LONGER. It's for the kids. It's for whoever.")],
          [...N("Leah's desk. A mug of brushes, a grade book, and a photo of you asleep on the lake dock, taken without permission.")]),
      ]),
    ],
    tn_art_clock: [
      IF("act>=5", [...N("The classroom clock. Ten past two. A sticky note under it in Leah's capitals: LEAVE IT. RIGHT TWICE A DAY.")],
        [...N("The classroom clock. Ten past two. It has been ten past two since September. Somebody has drawn a smile on the two.")]),
    ],
    tn_art_shelf: [...N("The supply shelves. Paint, paper, forty pairs of safety scissors, and on the top shelf, out of reach, a jar labelled GLITTER (DO NOT).")],
    tn_art_sink: [...N("The art room sink. Every color there is has been washed down it at least once. It has opinions about blue.")],
    tn_art_tables: [...N("Low tables, low chairs. A self-portrait drying on each one. Every one of them has the same nose. It's Leah's nose. She draws it on the board as an example and they all copy it.")],
    tn_gym_podium: [
      IF("tn_art_vote", [...N("The board's folding table. Somebody has taped a child's drawing of a paintbrush to the front of it, and nobody on the board is going to be the one.")],
        [...N("A folding table under a banner that says ARDEN ELEMENTARY in letters that were gold once. The microphone on it squeals if you look at it.")]),
    ],
    tn_gym_bleachers: [...N("The bleachers. Somebody carved a heart and two sets of initials under the third row in 1986. The janitor has painted over it four times. It comes back.")],
    tn_hall_case: [...N("A trophy case. ARDEN ELEMENTARY SPELLING BEE, 1998, SECOND PLACE. The winning word is on a card beside it: CONSCIENTIOUS. Nobody remembers the losing word, out of kindness.")],
    tn_hollis: [
      IF("tn_art_vote", [say("Hollis", "Shelves are staying where they are. Good. My back's done voting.")],
        [say("Hollis", "Twenty-some years of floor wax. I've moved those art room shelves out and back twice. Third time I'm sending the board a bill.")]),
    ],
    tn_board_talk: [say("Board Chair", "Please hold comments until the public comment period. Thank you.")],
    tn_dana_school: [say("Dana", "I'm not her principal right now. I'm also not her sister right now. I'm furniture. Furniture doesn't take sides.")],
    tn_leah_school: [say("Leah", "Not now. I'm holding this folder. If I let go of it, I'll say something.")],
    tn_parent: [say(null, "A parent in a folding chair, holding a drawing of a horse very carefully on their knees.")],
    tn_hang_l: [
      IF("has:tn_drawings&!tn_hang_a", [
        ...N("The lobby's west wall, where a calendar from 2021 has been hanging on faith. Six drawings, thumbtacked level. A horse. A horse. A house with a horse in it. A dog that is clearly also a horse."),
        set("tn_hang_a"), call("tn_hang_check"),
      ], [IF("tn_hang_a", [...N("Six drawings on the west wall. A customer is studying the dog that is clearly a horse with real concentration.")], [...N("The lobby wall. A calendar from 2021, still on March.")])]),
    ],
    tn_hang_r: [
      IF("has:tn_drawings&!tn_hang_b", [
        ...N("The east wall, over the deposit slips. Six more. A self-portrait with the famous nose. A volcano. A tree with a face. Three horses."),
        ...N("And one sheet of blue construction paper with nothing on it, labelled in pencil: THE SKY, BY OWEN."),
        ...N("A customer asks the teller where the picture is."),
        say("Teller", "That's it. He was very firm."),
        set("tn_hang_b"), call("tn_hang_check"),
      ], [IF("tn_hang_b", [...N("Six drawings on the east wall. The volcano is getting a lot of attention.")], [...N("The lobby wall, above the deposit slips. A sign: ASK ABOUT OUR RATES. Nobody ever has.")])]),
    ],
    tn_hang_check: [
      IF("tn_hang_a&tn_hang_b", [
        take("tn_drawings"), set("tn_art_hung"),
        em("teller", "heart"),
        say("Teller", "Oh, those are wonderful. We should do this every month."),
        say("Teller", "My husband wants to refinance. I told him, I work here."),
        ...N("She's still looking at the horses when you leave."),
        Q("qar_art_room", "step", "Twelve drawings in the Savings & Loan lobby. Mostly horses. The teller wants to do it every month."),
      ]),
    ],

    // -------------------------------------------------------------------------
    // The Valley Motel ice machine (running gag, one line per act; one cube in Act VI)
    // -------------------------------------------------------------------------
    tn_ice: [
      IF("act==2", [...N("The ice machine. It makes a noise like it's thinking about it. It has been thinking about it since spring.")], [
        IF("act==3", [...N("The ice machine. The noise has grown a second part, as if it's thinking about it and has some concerns.")], [
          IF("act==4", [...N("The ice machine. Somebody has taped a sign to it in the clerk's handwriting: THINKING.")], [
            IF("act==5", [...N("The ice machine. You hear it think about it. You've started to find it restful.")], [
              IF("act==6", [
                IF("!tn_ice_cube", [
                  ...N("The ice machine thinks about it. Then, with a noise like a filing cabinet going down a flight of stairs, it produces one cube."),
                  W(900),
                  ...N("It's the most effort anything in this valley has made all year."),
                  say("Motel Clerk", "...Well. Mark the calendar."),
                  set("tn_ice_cube"),
                ], [...N("The ice machine. It's resting. It has earned it.")]),
              ], [...N("The ice machine. It makes a noise like it's thinking about it. You're going to miss it. That's a strange thing to know about an ice machine.")]),
            ]),
          ]),
        ]),
      ]),
    ],
  });
})(window.GAME);

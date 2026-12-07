// ORION Retro expansion, A3: Nadia, "The Crop" (content/x/83_nadia.js). Prefix nr_ (maps, scripts, flags, items,
// enemies, troops, quest qnr_crop). Design: Design/EXPANSION.md §4.1 (Nadia), §4.3 (nr_morgue), §4.5 (the Grace row).
//
// CHAPTERS
//   1  Grace's kitchen (dw_grace), Act III on. Grace invites them as you leave the newsroom once qdc_two_sources is done
//      (step 8,7 in dc_newsroom; sets nr_grace_invited, which opens R3's Eastern Market ride). The meal plays on your
//      first step into the kitchen at "seven": breakfast (time:early, 05-08) or dinner (time:evening, 17-21), any day.
//      Outside those hours Grace is out or asleep: her note is on the table. Grace and Nadia are scene actors.
//      Plant: the 2011 memo came in on the Ledger's fax, which Grace keeps in her kitchen. Sets nr_grace. Quest starts.
//   2  The Morgue (nr_morgue, 34x24), Act V on, after nr_grace, Nadia in the party. Walking past the Courier on Main
//      (arden 37-42,19-20) Nadia explains where the county's fax files went. If Ed Brandt is in, use his door; if not,
//      Nadia has had a morgue key since 2012 and lets you in herself (and again later from 39,19). The warp is on the
//      morgue door tile, ta_courier 13,0. Five scripted fights and the boss "Above the Fold" (on the county-room door,
//      22,3) on the route; no random encounters. The memo is in box 9 (32,3). Quest done.
//      Ray: once nr_uncropped and tn_p11_done, Nadia takes him the copy while you watch through the bakery window
//      (ring of steps around arden 44,20). If the morgue came first (nr_before_ray), it plays on the first step after
//      20_town's Ray scene, at any hour; otherwise during bakery hours (Tue-Sun 6-14). Add-only; Ray has no new lines.
//      Optional third source: the commissioners' 2011 journal at the courthouse recorder (cc_courthouse 2,1), office hours.
//   3  The napkin, Lantern back booth, Acts V-VI after a5_published, every night (time:night,late), Nadia in the party.
//      Missable flavour, no quest attached.
// THE 07:00 MONDAY PATH (QUESTS=1 simulate): the invite has no hours; 07:00 is breakfast at Grace's (Metro from 05:00
//      on weekdays); Ed isn't in at 07:00, so the opener uses Nadia's key and warps into the Courier; the morgue keeps
//      no hours. The quest ends at the box, so it never waits on the bakery (closed Mondays). Ray's beat and the napkin
//      carry no quest.
// QUESTS qnr_crop "The Crop".
// PUSHES (add-only): dc_newsroom (step 8,7), dw_grace (steps 7,8 6,9 8,9; act 7,5), arden (steps 37-42,19-20 and the
//      Ray ring 43,19 45,19 43,20 44,20 45,20 44,21), ta_courier (warp 13,0; step 13,1), lantern (steps 18,2 20,2 19,3),
//      cc_courthouse (act 2,1). G.places.nr_morgue.
// FLAGS set: nr_* only. Read from others: questdone:qdc_two_sources (40_capital), tn_p11_story, tn_p11_done (20_town),
//      a5_published (arden.js), ta_in:ta_ed.ta_courier (22_arden_more), here:ta_ed, here:cc_vuk.
// FOR OTHER PACKAGES: nr_grace (dinner done), nr_m_done (memo found; has:nr_uncropped), nr_ray_read (Ray read the
//      corner), nr_napkin (chapter 3 played). T1 may hang a Courier or Ledger item on any of them.
// KNOWN: Morgue fights draw the engine's "machine" backdrop. engine.js sceneFor() picks "archive" only by map-id regex,
//      and there is no hook; adding /morgue/ there would fix it (engine owner's call).
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "enemies", "troops", "skills", "places"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers
  // ===========================================================================
  const solid = (ch) => (G.tiles[ch] || [0, 1])[1];
  // exact placement on another file's map: the tile must be free of every other package's objects
  function addEventAt(mapId, e) {
    const m = G.maps[mapId]; if (!m) return;
    const ch = (m.tiles[e.y] || "")[e.x];
    if (ch == null) throw new Error(`83_nadia: ${mapId} ${e.x},${e.y} is off the map`);
    if (e.on === "step" && solid(ch)) throw new Error(`83_nadia: step tile ${mapId} ${e.x},${e.y} is solid`);
    if ([].concat(m.npcs || [], m.warps || []).some((o) => o.x === e.x && o.y === e.y) || (m.events || []).some((o) => o.x === e.x && o.y === e.y && !/^nr_/.test(o.script)))
      throw new Error(`83_nadia: ${mapId} ${e.x},${e.y} is taken`);
    (m.events = m.events || []).push(e);
  }
  const steps = (mapId, pts, script, cond) => pts.forEach(([x, y]) => addEventAt(mapId, { x, y, on: "step", script, cond }));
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
  const Q = (id, op, log) => ["quest", id, op, log];
  const W = (ms) => ["wait", ms || 900];
  const lore = (id, lines) => { G.scripts[id] = lines.map((l) => (typeof l === "string" ? ["say", null, l] : l)); return id; };
  function chest(flag, text, items, gold) {
    G.scripts[flag] = [...N(text), ...items.map(([i, n]) => give(i, n)), ...(gold ? [["gold", gold]] : []), ["sfx", "item"], set(flag)];
    return { on: "act", script: flag, cond: "!" + flag };
  }

  // ===========================================================================
  // Quest, items
  // ===========================================================================
  G.quests.qnr_crop = { name: "The Crop", region: "Arden", giver: "Grace Pak",
    desc: "The 2011 commissary memo came to the Ledger by fax. Grace never saw the original. Neither did Nadia.", reward: "A copy for Ray" };
  Object.assign(G.items, {
    nr_uncropped: { name: "The Memo, Uncropped", kind: "key", desc: "A copy of the 2011 commissary memo, made from the original in the commissioners' fax file. Bottom right corner: DRAFT — NOT ADOPTED. The fax Nadia ran it from ends half an inch above the stamp. It proves the stamp was on the original. It doesn't say who stamped it, or when." },
    nr_gauge: { name: "Ed's Spare Line Gauge", kind: "charm", stats: { wit: 5, def: 2 }, price: 0, desc: "Steel. Picas on one edge, inches on the other. Ed had nine." },
  });

  // ===========================================================================
  // Enemies: the Morgue (Act V on, party Lv 15-19). Tuned with tools/balance.js.
  // ===========================================================================
  Object.assign(G.skills, {
    // the headline sets a turn before it lands; a correction (evidence) stops it going to press (combat pass 11/24)
    nr_72pt: { name: "Seventy-Two Point", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 2.3, status: { id: "rattled", chance: 0.5, turns: 2 }, windup: "The headline sets itself in seventy-two point.", tell: "It goes to press next turn. Guard, or correct it." },
    nr_picked_up: { name: "Picked Up", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.0 },
    nr_jump: { name: "Continued on A6", mp: 0, target: "self", type: "heal", stat: "wit", power: 1.5 },
  });
  const foe = (name, hp, atk, def, wit, spd, colors, skills, extra) => Object.assign({ name, hp, atk, def, wit, spd, exp: Math.round(hp / 3), gold: Math.round(hp / 4), colors, size: 1, skills: skills || [] }, extra || {});
  Object.assign(G.enemies, {
    nr_source: foe("Unnamed Source", 150, 23, 9, 24, 12, ["#8a8a7a", "#22221c", "#e8e4d0"], [{ id: "spread", chance: 0.25 }],
      { weak: ["evidence"], desc: "Familiar with the matter. Not cleared to speak. Speaks anyway, at length." }),
    nr_wire: foe("Wire Copy", 165, 22, 10, 22, 8, ["#b8b4a0", "#2a2a24", "#f4f0e0"], [{ id: "smear", chance: 0.25 }],
      { weak: ["fact"], desc: "The same eleven paragraphs in forty papers. Each one is a source for the others.", drop: { item: "energy_drink", chance: 0.2 } }),
    nr_pull: foe("Pull Quote", 155, 24, 9, 23, 15, ["#c8402a", "#2a0a06", "#f8e0d0"], [{ id: "lunge", chance: 0.2 }],
      { weak: ["fact"], desc: "One sentence from the middle, in thirty-point italics. It looks great." }),
    nr_thermal: foe("Thermal Fade", 175, 23, 10, 25, 7, ["#d8d0b0", "#4a4430", "#fffbe8"], [{ id: "hiss", chance: 0.25 }, { id: "doubt", chance: 0.15 }],
      { weak: ["logic"], desc: "Fax paper, 2011. Leave it in the light and it goes back to blank, except the header." }),
    nr_fold: foe("Above the Fold", 1000, 27, 11, 28, 12, ["#1a1a1a", "#f2efe4", "#c8402a"], [{ id: "nr_72pt", chance: 0.3 }, { id: "nr_picked_up", chance: 0.2 }, { id: "nr_jump", chance: 0.1 }],
      { size: 2, exp: 1200, gold: 600, weak: ["evidence"], resist: ["cold"], stopMsg: "A correction. The headline doesn't run.", desc: "Page one, March 2011. Every word of it quoted correctly.", drop: { item: "trauma_kit", chance: 1 } }),
  });
  Object.assign(G.troops, {
    nr_t1: ["nr_source", "nr_wire"], nr_t2: ["nr_pull", "nr_pull"], nr_t3: ["nr_wire", "nr_source"],
    nr_t4: ["nr_thermal", "nr_pull"], nr_t5: ["nr_thermal", "nr_thermal"], nr_t_boss: ["nr_fold"],
  });

  // ===========================================================================
  // MAP: nr_morgue, the Courier's morgue (34 x 24). The attic over the whole Mart block.
  // Route: the landing (door 16,23) -> east gap -> 1919-1950s west -> 1960s-80s east -> 1990s-2000s west
  //        -> the 2010s hall east -> the county room (door 22,3) -> box 9 (32,3). Fights f1-f5 cross each aisle.
  // ===========================================================================
  const mg = Grid(34, 24, "-");
  mg.rect(1, 19, 32, 4, "_");                                           // the landing
  for (const y of [15, 11, 7]) mg.rect(1, y, 32, 3, "_");               // three aisles of bound volumes
  mg.rect(1, 18, 29, 1, "k"); mg.rect(4, 14, 29, 1, "k"); mg.rect(1, 10, 29, 1, "k"); mg.rect(4, 6, 18, 1, "k");
  mg.rect(30, 18, 3, 1, "_"); mg.rect(1, 14, 3, 1, "_"); mg.rect(30, 10, 3, 1, "_"); mg.rect(1, 6, 3, 1, "_");   // the turns
  mg.rect(1, 1, 21, 5, "_");                                            // the 2010s
  mg.rect(23, 1, 10, 5, "_"); mg.set(22, 3, "D");                       // the county room, through the partition
  for (const [x, y0, y1] of [[9, 15, 16], [20, 16, 17], [25, 15, 16], [8, 12, 13], [14, 11, 12], [22, 12, 13],
    [26, 7, 8], [19, 8, 9], [12, 7, 8], [6, 8, 9], [6, 1, 3], [11, 3, 5], [16, 1, 3]]) for (let y = y0; y <= y1; y++) mg.set(x, y, "k");
  for (const x of [24, 25, 27, 28, 30, 31]) for (const y of [1, 2, 4, 5]) mg.set(x, y, "k");
  mg.set(32, 3, "k");                                                   // box 9's shelf, at the end of the row
  mg.set(1, 19, "E"); mg.set(32, 19, "E"); mg.set(6, 20, "j"); mg.set(7, 20, "j"); mg.set(18, 1, "j"); mg.set(19, 1, "j");
  for (const [x, y] of [[32, 22], [1, 17], [32, 13], [1, 9], [23, 5]]) mg.set(x, y, "E");   // chests
  for (const x of [10, 11, 21, 22]) mg.set(x, 19, "n");                 // flat files for the oversize pages
  mg.set(16, 23, "D");
  const FIGHT = [[14, 15], [18, 11], [23, 7], [9, 7], [13, 1]];         // [x, top row]; the hall fight spans rows 1-5
  G.maps.nr_morgue = {
    name: "The Courier Morgue", music: "dungeon", dark: true, tiles: mg.rows(), entry: [16, 22],
    markers: { entry: [16, 22], hall: [20, 3], box9: [31, 3] },
    amb: "hum60:0.35",
    npcs: [],
    events: [
      ...[[15, 22], [17, 22], [16, 21]].map(([x, y]) => ({ x, y, on: "step", script: "nr_m_enter", cond: "!nr_m_in" })),
      { x: 1, y: 19, on: "act", script: lore("nr_l_dehum", ["A commercial dehumidifier the size of a dishwasher, with a clipboard on a string: date, humidity, initials. EB, EB, EB, every day since 1993, weekends included. Two entries say MG."]) },
      { x: 32, y: 19, on: "act", script: lore("nr_l_film", ["A microfilm reader with an index card taped over the screen: BROKEN 2003. USE THE BOOKS."]) },
      { x: 6, y: 20, on: "act", script: "nr_l_corr" }, { x: 7, y: 20, on: "act", script: "nr_l_corr" },
      { x: 28, y: 14, on: "act", script: lore("nr_l_1919", ["Volume One, 1919. The first front page says ARDEN TO HAVE A NEWSPAPER. It's the only story on it. Page two is the same feed-store ad, three times."]) },
      { x: 10, y: 10, on: "act", script: "nr_l_1963" },
      { x: 20, y: 10, on: "act", script: lore("nr_l_1974", ["1974. Every issue leads with the sewer bond. By October the headline is just SEWER."]) },
      { x: 20, y: 6, on: "act", script: lore("nr_l_2000", ["December 30, 1999: MART REGISTERS READY FOR 2000, OWNER SAYS.", "January 6, 2000, page four: REGISTERS FINE. It's the shortest story in the volume."]) },
      { x: 18, y: 1, on: "act", script: "nr_l_2011" }, { x: 19, y: 1, on: "act", script: "nr_l_2011" },
      { x: 22, y: 3, on: "step", script: "nr_m_fold", cond: "!nr_fold_done" },
      { x: 32, y: 3, on: "act", script: "nr_m_box" },
      Object.assign({ x: 32, y: 22 }, chest("nr_c1", "A cigar box marked PETTY CASH, 1991-. Mostly IOUs in Ed's handwriting, made out to Ed.", [["coffee", 2]], 120)),
      Object.assign({ x: 1, y: 17 }, chest("nr_c2", "A first-aid kit from the Arden Volunteer Fire Department, 1986. Still sealed.", [["first_aid", 2]])),
      Object.assign({ x: 32, y: 13 }, chest("nr_c3", "A drawer of line gauges, the steel rulers for laying out a page. Nine of them. Ed won't miss one.", [["nr_gauge", 1], ["field_notes", 1]])),
      Object.assign({ x: 1, y: 9 }, chest("nr_c4", "A carton of COURIER: 100 YEARS T-shirts from 2019, every one an XL. Under them, somebody's emergency drawer.", [["energy_drink", 1], ["smelling_salts", 1]])),
      Object.assign({ x: 23, y: 5 }, chest("nr_c5", "A county-issue first-aid box that came up with the files in 2016, with a box of staples.", [["trauma_kit", 1]])),
      ...FIGHT.flatMap(([x, y0], i) => (i === 4 ? [1, 2, 3, 4, 5] : [y0, y0 + 1, y0 + 2]).map((y) => ({ x, y, on: "step", script: "nr_f" + (i + 1), cond: "!nr_f" + (i + 1) }))),
    ],
    warps: [{ x: 16, y: 23, to: "ta_courier", at: "morgue_door" }],
    lights: [16, 12, 8].map((y, i) => ({ id: "nr_bulb" + i, x: 16, y, r: 44, color: "#ffd890" })).concat([{ id: "nr_bulb3", x: 16, y: 20, r: 50, color: "#ffd890" }, { id: "nr_bulb4", x: 9, y: 3, r: 44, color: "#ffd890" }, { id: "nr_bulb5", x: 27, y: 3, r: 40, color: "#ffd890" }]),
    props: [24, 25, 27, 28, 30, 31].flatMap((x) => [1, 4].map((y) => ({ x, y, t: "boxes" }))).concat([{ x: 32, y: 3, t: "box" },
      { x: 3, y: 22, t: "boxes" }, { x: 28, y: 22, t: "boxes" }, { x: 29, y: 22, t: "box" }, { x: 2, y: 5, t: "boxes" }, { x: 7, y: 20, t: "newspaper" }]),
  };
  for (let n = 1; n <= 5; n++) G.scripts["nr_f" + n] = [["battle", "nr_t" + n, { noRun: true }], set("nr_f" + n)];
  G.places.nr_morgue = Object.assign({}, G.places.nr_morgue || {}, { out: 0 });

  // ===========================================================================
  // Pushes onto other files' maps
  // ===========================================================================
  // Chapter 1: Grace's invitation, on the way out of the newsroom
  steps("dc_newsroom", [[8, 7]], "nr_invite", "questdone:qdc_two_sources&!nr_grace_invited");
  // Grace's kitchen: the meal on the first step in, at seven; her note on the table otherwise
  steps("dw_grace", [[7, 8], [6, 9], [8, 9]], "nr_dinner", "nr_grace_invited&!nr_grace&!nr_l_sit&time:early,evening");
  // L2: the dinner is played: your chair, then the clock over the stove. Grace keeps you in till it's done.
  if (G.maps.dw_grace) {
    const ev = G.maps.dw_grace.events = G.maps.dw_grace.events || [];
    ev.unshift({ x: 9, y: 4, on: "act", script: "nr_l_sat", cond: "nr_l_sit&!nr_l_clock&!nr_grace" });
    ev.push({ x: 4, y: 1, on: "act", script: "nr_l_fix", cond: "nr_l_clock&!nr_grace" }, { x: 5, y: 1, on: "act", script: "nr_l_fix", cond: "nr_l_clock&!nr_grace" });
    ev.unshift({ x: 7, y: 10, on: "step", script: "nr_l_stay", cond: "nr_l_sit&!nr_grace" });
  }
  // a dinner left half-eaten (a save loaded mid-scene) starts again from the door: the scene's actors don't keep
  G.hooks = G.hooks || {}; (G.hooks.mapLoad = G.hooks.mapLoad || []).push((X, id) => { const S = X && X.S, f = S && S.flags; if (id === "dw_grace" && f && f.nr_l_sit && !f.nr_grace) { delete f.nr_l_sit; delete f.nr_l_clock; S.noFollow = false; } });
  addEventAt("dw_grace", { x: 7, y: 5, on: "act", script: "nr_g_note", cond: "nr_grace_invited&!nr_grace&!time:early,evening" });
  // Chapter 2: the Courier on Main Street
  const MAIN = []; for (let x = 37; x <= 42; x++) MAIN.push([x, 19], [x, 20]);
  steps("arden", MAIN, "nr_m_open_go", "act>=5&party:nadia&nr_grace&!nr_m_open");
  addEventAt("arden", { x: 39, y: 19, on: "step", script: "nr_m_key", cond: "nr_m_open&!nr_m_done&party:nadia&!ta_in:ta_ed.ta_courier" });
  G.maps.ta_courier.warps.push({ x: 13, y: 0, to: "nr_morgue", at: "entry", cond: "nr_m_open&party:nadia" });
  addEventAt("ta_courier", { x: 13, y: 1, on: "step", script: "nr_m_ed", cond: "nr_m_open&here:ta_ed&!nr_m_ed" });
  // Ray reads the corner: a ring round the bakery front (20_town lands you on 44,20 after his scene)
  const RING = [[43, 19], [45, 19], [43, 20], [44, 20], [45, 20], [44, 21]];
  steps("arden", RING, "nr_ray", "has:nr_uncropped&tn_p11_done&party:nadia&!nr_ray_read&nr_before_ray");
  steps("arden", RING, "nr_ray", "has:nr_uncropped&tn_p11_done&party:nadia&!nr_ray_read&!nr_before_ray&!wd:mon&hour>=6&hour<14");
  // the optional third source: the commissioners' journals on the recorder's shelves
  addEventAt("cc_courthouse", { x: 2, y: 1, on: "act", script: "nr_minutes", cond: "has:nr_uncropped&!nr_minutes" });
  // Chapter 3: the back booth at night
  steps("lantern", [[18, 2], [20, 2], [19, 3]], "nr_napkin", "act>=5&act<7&a5_published&party:nadia&time:night,late&!nr_napkin");

  // ===========================================================================
  // Scripts
  // ===========================================================================
  Object.assign(G.scripts, {
    // ------------------------------------------------------------------ chapter 1: Grace's kitchen
    nr_invite: [
      set("nr_grace_invited"),
      ...N("Grace doesn't look up from the draft."),
      say("Grace", "Reyes. Come to dinner. Eastern Market, the blue door. Bring the engineer."),
      say("Nadia", "When?"),
      say("Grace", "Seven."),
      say("Orion", "Which seven?"),
      say("Grace", "I'm up at five and asleep by eleven. Pick one."),
      say("Grace", "If I'm not home, the key's in the milk box. Feed the cat once. He'll tell you it was never."),
      ["note", "Grace's: the Eastern Market train from Archives station. Breakfast or dinner, around seven."],
    ],
    nr_l_stay: [IF("nr_l_clock", [say("Grace", "The clock first. Then you can go.")], [say("Grace", "Sit down. It's getting cold.")]), ["move", "player", "U"]],
    nr_g_note: [...N("A note on the table, under the salt, in red pen: AT THE PAPER, OR ASLEEP. BREAKFAST 7, DINNER 7. THE CAT HAS EATEN. -G.")],
    nr_dinner: [
      ["bars", true], ["followers", false],
      // L2: the dinner is played in parts, so its staging persists until you leave the house
      ["spawn", "nr_grace_a", "cp_grace", "nr_grace", "right", { persist: true }], ["spawn", "nr_nadia_a", "nadia", "nr_nadia", "left", { persist: true }],
      ["prop", 4, 5, null, { persist: true }], ["prop", 8, 5, null, { persist: true }],
      IF("time:early", [["prop", 6, 5, "cup", { persist: true }], ["prop", 7, 5, "cup", { persist: true }]], [["prop", 6, 4, "steam", { persist: true }]]),
      ["move", "player", "to:nr_orion", { face: "up" }],
      IF("time:early", [...N("Grace's kitchen, {time}. Rice, fried eggs, and three newspapers, two of them already read.")],
        [...N("Grace's kitchen, {time}. A pot of stew, rice, and the radio on low for the cat.")]),
      IF("party:elise|party:cal", [...N("The others went back to the hotel. Grace owns four chairs, and every one of them has newspapers on it.")],
        [...N("Grace owns four chairs, and every one of them has newspapers on it.")]),
      say("Grace", "Sit anywhere that isn't news."),
      ...N("She moves the city daily off one chair for Nadia and the Ledger off her own. The last one has a trade paper about concrete."),
      ["pose", "nr_grace_a", "sit", { at: [4, 5], face: "right", persist: true }], ["pose", "nr_nadia_a", "sit", { at: [8, 5], face: "left", persist: true }],
      say("Grace", "Sit on the concrete. Nobody's reading it."),
      set("nr_l_sit"), ["bars", false],
      ["note", "The last chair, with the concrete paper on it."],
    ],
    // L2 split: you take the chair, then (later) the clock over the stove
    nr_l_sat: [
      ["bars", true],
      ["pose", "player", "sit", { at: [9, 4], face: "left" }],
      say("Orion", "Did the kid find out about Walter?"),
      say("Grace", "He called the docent four times. She's sending him a Christmas card or a lawyer. He doesn't know which. It's good for him."),
      W(700),
      ...N("On a side table by the window there's a fax machine under a dust cover, plugged in, the tray full of paper."),
      say("Orion", "You have a fax machine."),
      say("Grace", "The Ledger's. The newsroom one. They put it by the dumpster in 2014 and I brought it home on the bus."),
      say("Nadia", "On the bus."),
      say("Grace", "Forty minutes. It had its own seat."),
      say("Grace", "Everything came in on that. Dockets. Obituaries. Box scores from coaches who couldn't spell their own players."),
      say("Grace", "Your commissary memo."),
      say("Nadia", "Friday. Four fifty-two."),
      say("Grace", "From a county number. We had the fax, so we ran the fax."),
      W(700),
      say("Grace", "You never saw the original. Neither did I."),
      ...N("She says it the way she'd say the rice needs salt, and reaches for the salt."),
      W(900),
      ...N("Nadia puts her fork down. She doesn't pick it up again."),
      W(900),
      say("Grace", "Mercer. Reyes says you fix clocks."),
      say("Orion", "Timing equipment. For a contractor."),
      say("Grace", "Is that a no?"),
      say("Orion", "It's a yes with paperwork."),
      say("Grace", "The one over the stove has been slow since 2009."),
      set("nr_l_clock"),
      ["pose", "player", "stand"], ["bars", false],
      ["note", "The clock over the stove, slow since 2009."],
    ],
    nr_l_fix: [
      ["bars", true],
      ["move", "player", "to:5,2", { face: "up" }],
      ...N("It's six minutes and twenty seconds slow. You set it right with a butter knife.", "Nadia doesn't watch. She's looking at the fax machine."),
      ["move", "player", "to:nr_door", { face: "up", wait: false }],
      ["pose", "nr_grace_a", "stand"], ["pose", "nr_nadia_a", "stand"],
      ["move", "nr_nadia_a", "to:nr_fax", { face: "up" }], ["face", "nr_grace_a", "nr_nadia_a"],
      ["gesture", "nr_nadia_a", "hand", { wait: false }],
      ...N("On the way to the door Nadia stops at the fax machine. She lifts the dust cover, looks at the slot where a page comes out, and puts the cover back the way it was."),
      W(900),
      ...N("Grace watches her do it."),
      IF("time:early", [say("Grace", "I have a paper to put out. Go.")], [say("Grace", "The trains don't run all night. Go.")]),
      set("nr_grace"),
      ["bars", false], ["followers", true],
      Q("qnr_crop", "start", "Grace kept the Ledger's old newsroom fax. The 2011 commissary memo came in on it from a county number, a Friday at 4:52. \"You never saw the original. Neither did I.\" Nadia put her fork down."),
      ["call", "dw_grace_leave"],
    ],

    // ------------------------------------------------------------------ chapter 2: the Courier
    nr_m_open_go: [
      ...N("Nadia stops on the sidewalk under the Courier's window. THE ARDEN COURIER, SECOND FLOOR."),
      say("Nadia", "In 2016 the county went to scanning. The retention schedule said shred the old fax files."),
      say("Nadia", "Ed Brandt drove to Harlan in his truck and took the commissioners' outgoing faxes. Every one since 1988. Eleven boxes."),
      say("Nadia", "I wrote the brief. Ninety words. I never asked what was in the boxes."),
      IF("!tn_p11_story", [say("Nadia", "In 2011 I ran a county memo that turned out to be a draft. A man lost his job over it. One of those boxes is 2011.")]),
      say("Orion", "Outgoing. So the county kept the originals."),
      say("Nadia", "With the cover sheets stapled on. If anybody's read them since, it's Ed."),
      set("nr_m_open"),
      Q("qnr_crop", "step", "In 2016 Ed Brandt took the county commissioners' outgoing fax files for the Courier's morgue. Eleven boxes, 1988 on. One of them is 2011."),
      IF("ta_in:ta_ed.ta_courier", [
        say("Nadia", "He's in. The morgue's at the back."),
        ["note", "The Courier, upstairs on the Mart block. The morgue door is at the back of the office."],
      ], [
        say("Nadia", "He's not in."),
        ...N("She takes a ring of keys out of her bag and finds one with masking tape on it: MORGUE."),
        say("Nadia", "Ed gave me this in 2012. He said if I was going to check everything, I could check it where it's kept."),
        ["sfx", "door"], ["warp", "ta_courier", "morgue_door"],
        ...N("Up the stairs, through the empty office, past Marge's dead plant. The morgue door is at the back."),
      ]),
    ],
    nr_m_key: [
      ...N("Nadia has the MORGUE key out before you ask."),
      CH(null, [["Go up", [["sfx", "door"], ["warp", "ta_courier", "morgue_door"]]], ["Not now", []]]),
    ],
    nr_m_ed: [
      set("nr_m_ed"),
      say("Ed", "Reyes. County boxes are on the back wall, past 2010. Shut the door behind you."),
      say("Nadia", "I always shut the door."),
      say("Ed", "You did not always shut the door."),
      say("Ed", "And skip 1974. It's all the sewer bond."),
    ],
    nr_m_enter: [
      set("nr_m_in"),
      ...N("A long attic over the whole Mart block, under the roof beams. Steel shelves of bound volumes, a year to a spine. Somewhere at the far end a dehumidifier runs like it's holding the roof up.",
        "It's cold, and it smells like the inside of a library book."),
      say("Nadia", "1919 is that way. The county room is at the other end. Ninety-two years. Mind the beams."),
      IF("party:elise", [say("Elise", "Forty percent humidity. He's careful.")]),
      IF("party:cal", [say("Cal", "I asked Ed to let me up here in 2003. He said no in a way I still think about.")]),
    ],
    nr_l_corr: [
      ...N("A binder on the table: CORRECTIONS, 1991-. Every correction Ed has run, clipped and pasted in order. Most of them are names. Szabo with one z, twice."),
      IF("party:nadia&!nr_l_corr_n", [set("nr_l_corr_n"), ...N("Nadia turns a few pages and stops."), say("Nadia", "He keeps them together.")]),
    ],
    nr_l_1963: [
      ...N("1963. Page four, under the Grange news: SEAMAN W. ROURKE HOME FROM ANTARCTIC DUTY. SAYS IT WAS COLD."),
      IF("party:cal&!nr_l_cal", [
        set("nr_l_cal"),
        say("Cal", "He told the paper it was cold."),
        W(700),
        say("Cal", "He told me about the lights. He told me about them for—"),
        W(900),
        ...N("Cal puts the volume back exactly where it was, spine flush with the others."),
      ]),
    ],
    nr_l_2011: [IF("nr_fold_done", [...N("The 2011 volume, closed.")], [...N("The 2011 volume, open to the third week of March.")])],
    nr_m_fold: [
      ...N("By the door to the county room, the 2011 volume lies open on a reading table. The third week of March.",
        "Page one, above the fold: MEMO: COMMISSARY CHIEF SKIMMED INMATE FUND. By Nadia Reyes, the Valley Ledger."),
      IF("party:nadia", [say("Nadia", "Ed picked it up from us. Everybody picked it up.")]),
      ...N("The headline lifts off the page. Seventy-two point, every letter sure of itself."),
      ["battle", "nr_t_boss", { boss: true, noRun: true }],
      ...N("It settles back into the page. Below the fold there's a church supper, a box score and a lost dog."),
      IF("party:nadia", [...N("Nadia closes the volume.")]),
      set("nr_fold_done"),
    ],
    nr_m_box: [IF("nr_m_done", [...N("Box 9. The lid is on, square. 2011.")], [IF("party:nadia", [
      ["bars", true],
      ...N("Eleven cardboard boxes on steel shelves. On each one, in Ed's capitals: ARDEN CO. COMMISSIONERS. FAX OUT. And the years.",
        "Box 9 is 2009 to 2011. Nadia goes straight to March 2011.",
        "A cover sheet stapled to two pages. TO: VALLEY LEDGER NEWSROOM. PAGES: 3 INCL. COVER. FRI 4:52 PM.",
        "Under it, the memo. Real letterhead, real signature, real date. In the bottom right corner, in purple ink, half an inch from the edge, a rubber stamp:",
        "DRAFT — NOT ADOPTED."),
      W(1200),
      ["gesture", "nadia", "read"],
      ...N("Nadia takes a folded page out of the back of her notebook. Fax paper, gone the color of weak tea. The same memo. She lays it on the original, edge to edge.",
        "The fax stops half an inch above the stamp."),
      W(1500),
      say("Nadia", "I had it."),
      W(900),
      say("Nadia", "I had a crop of it."),
      W(1200),
      say("Orion", "The feeders on those machines lose the bottom of a page if it goes in crooked. Half an inch is a lot. I've seen it."),
      W(900),
      ["gesture", "nadia", null],
      ...N("Nadia doesn't answer. She lines the two pages up again, edge to edge. It comes out the same.",
        "She photographs both, with a ruler along the edge. Then she puts the original back in March, squares the folder and puts the lid on box 9.",
        "On the way out she runs two copies on the Courier's machine and leaves twenty cents on Marge's desk. One goes in her notebook. The other goes in an envelope, and on the envelope she writes TOLLIVER."),
      give("nr_uncropped"),
      set("nr_m_done"),
      IF("!tn_p11_done", [set("nr_before_ray")]),
      ["bars", false],
      Q("qnr_crop", "done", "Box 9, March 2011: the original has DRAFT — NOT ADOPTED stamped in the corner. The fax Nadia ran it from stops half an inch above it. She made a copy and wrote TOLLIVER on the envelope."),
      IF("tn_p11_done", [["note", "Nadia has an envelope for Ray Tolliver. Arden Bakery: Tuesday to Sunday, 6 to 2."]],
        [["note", "Nadia has an envelope with a name on it: TOLLIVER. She hasn't said when."]]),
      ["warp", "ta_courier", "morgue_door"],
    ], [...N("Eleven boxes from the county. Nadia knows which one. She isn't here.")])])],

    // Ray reads the corner (add-only; Ray's own scene is 20_town's)
    nr_ray: [
      set("nr_ray_read"),
      ["followers", false],
      IF("nr_before_ray", [
        ...N("Nadia stops. She takes the envelope with TOLLIVER on it out of her notebook."),
        say("Nadia", "Wait here."),
      ], [
        ...N("Nadia stops outside Arden Bakery with the envelope already in her hand."),
        say("Nadia", "This one I do by myself."),
      ]),
      ["move", "player", "to:44,20", { face: "up" }],
      ...N("You stay on the sidewalk. Through the window: Nadia at the back table. She puts the page down in front of Ray and turns it the right way round for him."),
      W(1200),
      ...N("He wipes his hands. He reads it from the top, the way you read something you already know."),
      W(900),
      ...N("Then he gets to the bottom corner."),
      W(1800),
      ...N("He reads the corner for a long time."),
      W(1500),
      ...N("He folds the page once and puts it in the front pocket of his apron, where the order pad goes. He says something. Nadia nods.",
        "She comes out without the envelope."),
      W(900),
      ...N("Halfway to the corner she stops and writes something in her notebook. You don't ask. It's probably the time."),
      ["followers", true],
    ],

    // the optional third source, at the courthouse
    nr_minutes: [
      ...N("The recorder's shelves. At the end, the commissioners' journals, one red binder a year."),
      IF("here:cc_vuk", [say("Mrs. Vukovich", "Those aren't dirt. They just had nowhere else to go.")]),
      IF("party:nadia", [
        ...N("Nadia takes down 2011 and reads every agenda from January to June, standing up."),
        say("Nadia", "No commissary item. Not on an agenda, not in old business, not in public comment."),
        say("Nadia", "That's three."),
        set("nr_minutes"),
      ], [...N("Nadia would know which one to take down.")]),
    ],

    // ------------------------------------------------------------------ chapter 3: the napkin
    nr_napkin: [
      set("nr_napkin"),
      ["bars", true], ["followers", false],
      ["spawn", "nr_nadia_b", "nadia", 20, 2, "up"], ["pose", "nr_nadia_b", "sit", { at: [20, 1], face: "left" }],
      ["pose", "player", "sit", { at: [18, 1], face: "right" }], ["prop", 19, 1, "coffee"],
      ...N("The back booth, {time}. Nadia's phone buzzes and walks itself across the table toward the creamers."),
      ["sfx", "phone"], ["gesture", "nr_nadia_b", "hold:phone"],
      say("Nadia", "Reyes."),
      W(700),
      say("Nadia", "Yes. I know him."),
      ...N("A national desk. You can tell by how long she listens before she gets a word in."),
      say("Nadia", "You can use this. 'He's a timing technician. At 03:17 one morning his equipment logged a step it shouldn't have, and he didn't stop checking it. That's what I know firsthand.'"),
      say("Nadia", "Can you read that back to me?"),
      W(1200),
      say("Nadia", "No. I understand. It's policy."),
      say("Nadia", "Thank you."),
      ["gesture", "nr_nadia_b", null],
      ...N("She puts the phone face down on the table."),
      W(1200),
      say("Nadia", "So that's what it's like."),
      say("Orion", "Will they get it right?"),
      say("Nadia", "I'll find out tomorrow. Same as everybody."),
      ["gesture", "nr_nadia_b", "write"],
      ...N("She pulls a napkin out of the dispenser, uncaps her pen and writes the quote out, word for word. At the top she writes the time: {time}."),
      IF("nr_m_done", [...N("She folds it once and puts it in the back of her notebook, behind the fax.")], [...N("She folds it once and puts it in the back of her notebook.")]),
      ["bars", false], ["followers", true],
    ],
  });
})(window.GAME);

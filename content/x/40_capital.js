// ORION Retro expansion, P4: Washington and the West. Prefix cp_. Quests: every qdc_ and qds_ (9).
// Pushes onto existing maps (dc_city, dc_hotel, dc_archive_hall, dc_stacks, dc_newsroom, dc_garage, desert_road,
// desert_motel, desert_diner, mercer_house) and adds one optional dungeon, cp_records_annex.
// Teaches: reporter (qdc_two_sources), archivist (qdc_quiet_room), need_to_know (qdc_did_anybody_read).
// Sets (pinned, STORY-BIBLE §9.2): cp_daniel_read (read by P6), cp_jolene_pie (read by P2).
// Reads: cy_car (P3, optional line at check-in), metric_fit (arden.js), meridian_dataset, dc_stack_pass, dc_escort (abroad.js).
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "quests", "disciplines", "portraits"]) G[k] = G[k] || {};

  // ---------------------------------------------------------------------------------------------------- helpers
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
  // Several of our own step events deliberately share a tile when their conds can never both hold. They must still
  // stay off every other package's objects and off solid tiles, so this checks against what was there before P4.
  const before = {};
  function snapshot(mapId) { const m = G.maps[mapId]; if (m && !before[mapId]) before[mapId] = new Set([].concat(m.npcs || [], m.events || [], m.warps || []).map((o) => o.x + "," + o.y)); }
  function stepAt(mapId, x, y, script, cond) {
    const m = G.maps[mapId]; if (!m) return; snapshot(mapId);
    const ch = (m.tiles[y] || "")[x];
    if (!ch || solid(ch) || before[mapId].has(x + "," + y)) throw new Error(`40_capital: step tile ${mapId} ${x},${y} is solid or taken`);
    (m.events = m.events || []).push({ x, y, on: "step", script, cond });
  }
  for (const id of ["dc_city", "dc_hotel", "dc_archive_hall", "dc_stacks", "dc_newsroom", "dc_garage", "desert_road", "desert_motel", "desert_diner", "mercer_house"]) snapshot(id);

  const N = (t) => ["say", null, t];
  const S = (who, t) => ["say", who, t];
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (opts) => ["choice", null, opts];
  const W = (ms) => ["wait", ms];
  const Q = (id, op, line) => ["quest", id, op, line];
  const DISC = (d) => [["discipline", "orion", d], IF("party:elise", [["discipline", "elise", d]]), IF("party:nadia", [["discipline", "nadia", d]]), IF("party:cal", [["discipline", "cal", d]])];
  const sc = (obj) => Object.assign(G.scripts, obj);

  // ---------------------------------------------------------------------------------------------------- looks, portraits
  Object.assign(G.looks, {
    cp_grace: { hair: "#2a2a2e", skin: "#e6c09c", shirt: "#8a2a3a", pants: "#2a2a30", style: "bun" },
    cp_priya: { hair: "#1a1210", skin: "#b9805a", shirt: "#5a3a8a", pants: "#2a2a3a", style: "long" },
    cp_tammy: { hair: "#c88a3a", skin: "#f0caa8", shirt: "#2a6a8a", pants: "#3a3a44", style: "long" },
    cp_marcus: { hair: "#1a1a1a", skin: "#7a5038", shirt: "#3a4a6a", pants: "#1e2430", style: "uniform" },
    cp_rosa: { hair: "#2a1a10", skin: "#c8946a", shirt: "#e8e0d0", pants: "#3a3030", style: "bun" },
    cp_ellen: { hair: "#c8c0b4", skin: "#f0d0b8", shirt: "#7a8a5a", pants: "#3a3a3a", style: "bun" },
    cp_ruiz: { hair: "#2a1a10", skin: "#c08a60", shirt: "#b8a070", pants: "#5a4a30", style: "uniform" },
    cp_jolene: { hair: "#a04a2a", skin: "#f0c8a8", shirt: "#e8e8e0", pants: "#4a3a3a", style: "bun" },
    cp_dot: { hair: "#8a8a8a", skin: "#e0a880", shirt: "#4a6a3a", pants: "#3b4a6b", style: "cap" },
  });
  Object.assign(G.portraits, {
    Doug: "dc_doug", Grace: "cp_grace", Priya: "cp_priya", Tammy: "cp_tammy", Marcus: "cp_marcus", Rosa: "cp_rosa",
    Ellen: "cp_ellen", Ruiz: "cp_ruiz", Jolene: "cp_jolene", Dot: "cp_dot", "Motel clerk": "desert_cook",
  });

  // ---------------------------------------------------------------------------------------------------- items
  Object.assign(G.items, {
    cp_sandwich: { name: "Daniel's Sandwich", kind: "use", effect: { hp: 200 }, desc: "Turkey, mustard, cut on the diagonal. It's what they give people. Restores 200 HP." },
    cp_tammy_badge: { name: "Contractor Badge", kind: "key", desc: "TAMMY O., CONTRACTOR, on a retractable reel. Proves Tammy works in that building. She says it's the only thing that does." },
    cp_ruiz_note: { name: "A Fence in the Desert", kind: "key", desc: "A guard at a fenced installation in the desert. You can't come in. You know. She tells you the weather. A guard at a fence. Nothing established." },
    cp_schedule: { name: "Retention Schedule, Item 14(b)", kind: "key", desc: "Records about records: RETAIN INDEFINITELY. The approval line has been blank since 1962. This proves nobody signed it. Nothing else." },
  });

  // ---------------------------------------------------------------------------------------------------- annex enemies (Act III band)
  Object.assign(G.skills, {
    cp_smudge: { name: "Smudge", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 0.9, status: { id: "blind", chance: 0.3, turns: 3 } },
    cp_see_attached: { name: "See Attached", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.8 },
    cp_cross_ref: { name: "Cross-Reference", mp: 0, target: "enemy", type: "debuff", buff: { spd: 0.7 }, turns: 3, status: { id: "doubt", chance: 0.25, turns: 3 } },
    cp_retain_indef: { name: "Retain Indefinitely", mp: 0, target: "self", type: "heal", stat: "wit", power: 2.4 },
    cp_superseded: { name: "Superseded", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.0 },
    cp_pending: { name: "Pending Review", mp: 0, target: "enemy", type: "debuff", buff: { atk: 0.7 }, turns: 3, status: { id: "rattled", chance: 0.35, turns: 2 } },
    cp_seventy_five: { name: "Seventy-Five Years", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 1.6 },
  });
  const foe = (name, hp, atk, def, wit, spd, colors, skills, desc, extra) =>
    Object.assign({ name, hp, atk, def, wit, spd, exp: Math.round(hp / 3), gold: Math.round(hp / 4), colors, size: 1, skills, weak: ["evidence"], desc }, extra || {});
  Object.assign(G.enemies, {
    cp_duplicate: foe("Duplicate", 72, 15, 6, 15, 14, ["#e8e0c8", "#7a7060", "#ffffff"], [{ id: "smear", chance: 0.25 }],
      "Identical to a record somewhere else in the building. Neither one knows which came first.", { drop: { item: "coffee", chance: 0.2 } }),
    cp_cover_sheet: foe("Cover Sheet", 64, 14, 7, 16, 18, ["#f2f2ea", "#3a5a9a", "#222222"], [{ id: "cp_see_attached", chance: 0.3 }],
      "A page whose only content is that there are more pages."),
    cp_carbon: foe("Onionskin", 58, 15, 5, 15, 22, ["#4a5aa8", "#1a1a3a", "#c8d0ff"], [{ id: "cp_smudge", chance: 0.3 }],
      "Faint, blue, and backwards on the reverse. It got everything the original said and none of the confidence."),
    cp_finding_aid: foe("Finding Aid", 88, 16, 7, 18, 12, ["#c9a46a", "#5a3a1a", "#fff4d0"], [{ id: "cp_cross_ref", chance: 0.3 }, { id: "loop", chance: 0.1 }],
      "An index to an index. It knows where everything is, approximately.", { drop: { item: "field_notes", chance: 0.1 } }),
    cp_retention_label: foe("Retention Label", 98, 18, 8, 17, 10, ["#c83a2a", "#f0e0c0", "#2a1a1a"], [{ id: "lunge", chance: 0.25 }, { id: "smear", chance: 0.15 }],
      "RETAIN 75 YEARS. Applied in 1958. Somebody has to do the arithmetic, and nobody wants to.", { drop: { item: "energy_drink", chance: 0.12 } }),
    cp_retention: foe("The Retention Schedule", 310, 22, 10, 24, 14, ["#2a2a2a", "#c8b070", "#c83a2a"],
      [{ id: "cp_retain_indef", chance: 0.14 }, { id: "cp_superseded", chance: 0.28 }, { id: "cp_pending", chance: 0.2 }, { id: "cp_seventy_five", chance: 0.2 }],
      "The schedule that decides how long everything is kept. It has never once decided anything may go. Item 14(b): itself.",
      { size: 2, exp: 720, gold: 480, dp: 240, drop: { item: "trauma_kit", chance: 1 } }),
  });
  Object.assign(G.troops, {
    cp_t_dupes: ["cp_duplicate", "cp_duplicate"],
    cp_t_sheets: ["cp_cover_sheet", "cp_carbon"],
    cp_t_aid: ["cp_finding_aid", "cp_carbon"],
    cp_t_label: ["cp_retention_label", "cp_cover_sheet"],
    cp_t_pile: ["cp_duplicate", "cp_carbon", "cp_cover_sheet"],
    cp_t_retention: { enemies: ["cp_retention"], bg: "dungeon" },
  });

  // ---------------------------------------------------------------------------------------------------- quests
  Object.assign(G.quests, {
    qdc_did_anybody_read: { name: "Did Anybody Read It", region: "Washington", giver: "Daniel Cho",
      desc: "Daniel Cho has handed MERIDIAN's dataset to a lot of people. He would like to know if one of them read it.", reward: "Daniel's Lanyard; the Need to Know Discipline" },
    qdc_quiet_room: { name: "The Only Quiet Room", region: "Washington", giver: "Doug",
      desc: "Doug the page eats lunch in the stacks. Twelve boxes are on the wrong rows.", reward: "The Archivist Discipline" },
    qdc_two_sources: { name: "Two Sources", region: "Washington", giver: "Grace Pak",
      desc: "Nadia's old editor wants two sources on a senator's dog. Real ones.", when: "The people on the square keep working hours, seven in the morning to seven at night.", reward: "The Reporter Discipline; Records Request (Stamped)" },
    qdc_poster: { name: "Poster Session", region: "Washington", giver: "Priya Natarajan",
      desc: "A graduate student stands by a poster nobody visits.", reward: "Physics Dept. Windbreaker" },
    qdc_badge: { name: "Without the Badge", region: "Washington", giver: "Tammy",
      desc: "A contractor lost her badge on level 3 of the garage.", when: "Tammy is by the food truck from six in the morning to eight at night.", reward: "Contractor's Badge Reel" },
    qds_fence: { name: "You Can't Come In", region: "The Desert", giver: "Officer Ruiz",
      desc: "A guard at a fence in the desert. You can't come in. You know.", reward: "Eye Drops x3" },
    qds_cousin_pie: { name: "Grandma's Card", region: "The Desert", giver: "Jolene",
      desc: "The Lamplighter's cook says Sarah at the Lantern is her cousin. Same pie.", reward: "Slice of Pie x2" },
    qds_cow: { name: "A Cow on a Roof", region: "The Desert", giver: "Dot",
      desc: "A trucker at the Lamplighter has seen everything.", reward: "Coffee x4" },
    qds_room_6: { name: "Room 6", region: "The Desert", giver: "The Sundowner guest book",
      desc: "The Sundowner's guest book goes back to 1971.", reward: "A page in the book" },
  });

  // =====================================================================================================================
  // WASHINGTON: the hotel check-in (main-path interlude, Act III)
  // =====================================================================================================================
  // The only way east along the square crosses column 8, rows 5-8 and 12.
  for (const y of [5, 6, 7, 8, 12]) stepAt("dc_city", 8, y, "cp_checkin", "dc_arrived&act==3&!cp_checked_in&!has:meridian_dataset");
  sc({
    cp_checkin: [
      ["music", "dc"],
      N("Bags first. It's the one rule of travel you've never broken. The hotel is right there on the square."),
      ["warp", "dc_hotel", 2, 10],
      ["move", "player", "U"],
      S("Front desk", "Welcome. Checking in?"),
      N("Your reservation is in the symposium block. Everybody else on the printout is a Dr."),
      IF("cy_car", [
        S("Front desk", "Will you need parking?"), S("Orion", "I drove."), S("Front desk", "From?"), S("Orion", "Arden."),
        N("She types it in slowly, the way people type the name of a foreign country."),
      ]),
      S("Front desk", "Six-fourteen. It faces the parking structure, which is quieter than it sounds. Symposium through the left doors. Bar through the right."),
      N("A key card in a paper sleeve. On the sleeve, in pen: 614, the wifi password, and good luck."),
      ["emote", "player", "?"],
      S("Front desk", "I write that on all of them. It's a conference week."),
      ["set", "cp_checked_in"],
    ],
  });

  // =====================================================================================================================
  // qdc_did_anybody_read: L13 at the hotel bar (after the handover), the Act VI call, the garage
  // =====================================================================================================================
  addNpc("dc_hotel", { id: "cp_daniel_bar", x: 15, y: 3, look: "daniel", dir: "up", wander: false, talk: "cp_l13", cond: "has:meridian_dataset&act<6&!cp_l13" });
  // A text when he steps out of whichever building the handover happened in (the federal building, the garage, the hotel).
  for (const [x, y] of [[6, 12], [8, 12], [7, 13], [24, 12], [26, 12], [6, 5], [8, 5], [7, 6]])
    stepAt("dc_city", x, y, "cp_daniel_text", "has:meridian_dataset&act<6&!cp_l13&!cp_daniel_text");
  sc({
    cp_daniel_text: [
      ["sfx", "phone"],
      N("Your phone buzzes. A number you don't have saved, which doesn't seem to matter to the number."),
      N("\"Hotel bar, if you have ten minutes before your flight. Not about work. D.C.\""),
      ["set", "cp_daniel_text"],
    ],
    cp_l13: [
      ["music", "dc"],
      IF("trusts_institutions", [
        N("Daniel Cho, one stool down from where he sat before, with a club soda he isn't drinking. He moves his coat off the next stool without looking up."),
      ], [
        N("Daniel Cho, at the end of the bar, with a club soda he isn't drinking. He moves his coat off the next stool without looking up."),
      ]),
      S("Daniel", "Sit. I owe you something."),
      W(700),
      N("He puts two things on the bar: a visitor lanyard, VISITOR in red capitals, and a sandwich in wax paper."),
      N("Then he touches his inside coat pocket, the way people check for a wallet. It isn't a wallet."),
      ["emote", "player", "?"],
      S("Daniel", "It's what we give people."),
      IF("martin_lanyard", [
        S("Orion", "A man in Arden told me you've been doing that since the eighties."),
        W(600),
        S("Daniel", "We have. It's a good sandwich. That part we got right."),
      ], [
        S("Orion", "That's it?"),
        S("Daniel", "Since the eighties. Same lanyard. Same sandwich."),
        W(600),
        S("Daniel", "It's a good sandwich. That part we got right."),
      ]),
      W(700),
      N("It is a good sandwich. Turkey, mustard, cut on the diagonal by someone who cared how it came out."),
      IF("party:nadia", [S("Nadia", "Is the sandwich on the record?"), S("Daniel", "The sandwich is declassified.")]),
      S("Daniel|tired", "You're the twelfth person I've handed that dataset to. Staffers. Contractors. A man from a think tank who asked if it came as a slide."),
      S("Orion", "Did any of them read it?"),
      S("Daniel", "One read the summary. He asked me if 'residual' was a typo."),
      W(900),
      S("Daniel", "Don't tell me if you read it. Tell me when somebody does."),
      N("He leaves money on the bar, the exact amount, and stands. He doesn't say goodbye. He seems like a man who considers goodbyes a kind of summary."),
      ["fade"],
      ["set", "cp_l13"],
      N("When you look up, the stool is empty and the club soda is still full."),
      ["give", "sy_lanyard", 1], ["give", "cp_sandwich", 1],
      Q("qdc_did_anybody_read", "start", "Daniel Cho gave me a lanyard and a sandwich. It's what they give people. He'd like to hear when somebody actually reads the dataset."),
    ],
  });

  // ---- Act VI: the study desk at home (one act event, beside the existing study PC). Also carries Priya's email.
  addEvent("mercer_house", { x: 21, y: 1, on: "act", script: "cp_mh_desk", cond: "act==6" });
  sc({
    cp_mh_desk: [
      IF("!cp_daniel_called", [call("cp_daniel_call")], [
        IF("cp_priya_asked&!cp_priya_mail", [], [N("The study phone. Leah keeps the landline because it works when the power's out. Beside it, the old laptop and a stack of mail.")]),
      ]),
      IF("cp_priya_asked&!cp_priya_mail", [W(600), call("cp_priya_mail")]),
    ],
    cp_daniel_call: [
      ["sfx", "phone"],
      N("The study phone rings. The landline. Nobody calls the landline."),
      ["face", "player", "up"],
      S("Orion", "Hello?"),
      W(900),
      N("Nothing for a second. Then a breath, and a chair creaking somewhere with fluorescent light."),
      S("Orion", "Daniel."),
      S("Daniel", "Did anybody read it?"),
      IF("has:metric_fit", [
        S("Orion", "Elise did. All of it. She fit it against everything else we have."),
        S("Daniel", "All of it. The appendix?"),
        S("Orion", "She wrote one. It's longer than the paper."),
        W(900),
        S("Daniel", "Bring it to me. Not the office. Level three of the garage on the square. I'm there most evenings. Nobody schedules a meeting there."),
      ], [
        S("Orion", "Elise is reading it now. Every page."),
        S("Daniel", "Every page."),
        W(700),
        S("Daniel", "When she's done, bring me what she makes of it. Not the office. Level three of the garage on the square. I'm there most evenings. Nobody schedules a meeting there."),
      ]),
      N("He hangs up before you can ask how he got this number. That was never going to be the interesting question."),
      ["set", "cp_daniel_called"],
      IF("!quest:qdc_did_anybody_read", [Q("qdc_did_anybody_read", "start", "Daniel Cho called the landline. He wants to know if anybody read it.")]),
      Q("qdc_did_anybody_read", "step", "Daniel wants Elise's fit. Level three of the garage on the square in Washington, any evening."),
    ],
  });
  function call(id) { return ["call", id]; }

  // ---- Act VI: the garage
  addNpc("dc_garage", { id: "cp_daniel_garage", x: 12, y: 7, look: "daniel", dir: "down", wander: false, talk: "cp_daniel_garage", cond: "cp_daniel_called&!cp_daniel_read" });
  sc({
    cp_daniel_garage: [
      IF("!has:metric_fit", [
        N("Daniel Cho, leaning on a pillar on level three with his coat on."),
        S("Daniel", "Not yet? That's all right. I've waited fourteen years. I can do a few more evenings."),
      ], [
        ["music", "night"],
        // T0: he said evenings; at any other hour he's here anyway
        IF("time:evening,night", [N("Daniel Cho, leaning on a pillar on level three with his coat on. He has the look of a man who has been here every evening since the phone call and would deny it.")],
          [N("Daniel Cho, leaning on a pillar on level three with his coat on, at an hour he said he wouldn't be. He looks like a man who has come down here every chance he got since the phone call and would deny it.")]),
        S("Daniel", "You brought it."),
        S("Orion", "Elise's fit. Everything we have, and everything it doesn't explain. That part's in the appendix."),
        N("He takes it. He doesn't sit down. He reads the first page, and then he doesn't stop."),
        W(1200),
        ["face", "cp_daniel_garage", "left"],
        N("He turns a little toward the sodium light, the way you'd turn a page toward a window. A car comes down the ramp, parks, and leaves again. He's still reading."),
        W(1400),
        ["face", "cp_daniel_garage", "down"],
        N("He reaches the appendix. He reads that too. Standing up. For a long time."),
        W(1600),
        ["emote", "cp_daniel_garage", "..."],
        S("Daniel", "Fourteen years of briefing people who read the first line."),
        W(700),
        S("Daniel", "You read the appendix."),
        IF("party:elise", [S("Elise", "I wrote it."), S("Orion", "I read it twice.")], [S("Orion", "Elise wrote it. I read it twice.")]),
        S("Daniel", "Twice."),
        W(900),
        N("He takes a Christmas card out of his inside pocket. It has been in that pocket since last year."),
        S("Daniel", "Carol Ostrander. She had my desk before me. Retired in 2012."),
        N("He opens it. Blue ink, a careful hand: Anything?"),
        S("Daniel", "Every Christmas she writes 'Anything?' Every year I write 'No.'"),
        W(1100),
        N("He writes on the back of a parking stub, against the pillar, slowly, the way people write things they want to get right."),
        S("Daniel", "Something. Not an answer. Something."),
        W(900),
        N("He reads it back to himself. He doesn't cross anything out."),
        S("Daniel", "She'll call. She'll want to know what kind of something. I'll tell her to read the appendix."),
        IF("!cp_l13", [
          N("He finds a visitor lanyard in his coat, the way other people find receipts, and hands it to you."),
          S("Daniel", "I owe you one of these. It's what we give people."),
          ["give", "sy_lanyard", 1],
        ]),
        S("Daniel", "One thing worth passing on. Make the first line carry what it can. Keep the rest where the people who'll read it can find it."),
        IF("cp_annex_seen", [
          W(700),
          S("Daniel", "Every March I go down to the annex and check that nobody's scheduled the dataset for destruction."),
          S("Daniel", "Nobody ever has. The schedule never lets anything go. It's the only reason the dataset is still there."),
          S("Daniel", "Don't tell it I said thank you."),
        ]),
        ...DISC("need_to_know"),
        S("Daniel", "Wherever this takes you, don't call me first. Call someone who can check it."),
        S("Orion", "And then?"),
        S("Daniel", "Then call me. Level three. I'll be here."),
        ["set", "cp_daniel_read"],
        Q("qdc_did_anybody_read", "done", "Daniel read the appendix, standing up. Then he wrote back to Carol: Something."),
      ]),
    ],
  });

  // =====================================================================================================================
  // qdc_poster: Priya Natarajan, by the fire door
  // =====================================================================================================================
  addNpc("dc_hotel", { id: "cp_priya", x: 1, y: 5, look: "cp_priya", dir: "right", wander: false, talk: "cp_priya", cond: "act<5&hour>=7&hour<22" });
  // The long narration after an adjective plays once; after that it varies.
  const ADJ_NOTES = ["She nods. She's been nodding since nine.", "It isn't a question. She knows it isn't a question.", "She waits, politely, for the question."];
  let adjN = 0;
  const ADJ = (line) => [S("Priya", line), IF("!cp_priya_adj", [N("She says it the way people say it when they've said it all day. You can do better than that."), ["set", "cp_priya_adj"]],
    [N(ADJ_NOTES[adjN++ % ADJ_NOTES.length])])];
  sc({
    cp_priya: [
      IF("cp_priya_asked", [
        S("Priya|happy", "I put 'asked about the error budget' in my notes. Is that weird? That's weird. I'm keeping it."),
      ], [
        IF("quest:qdc_poster", [call("cp_priya_q1")], [
          N("At the end of the row, by the fire door, a graduate student stands next to a poster. LONG-BASELINE CLOCK COMPARISONS: A NULL RESULT. She has been standing since nine. You can tell from how she's standing."),
          S("Priya", "Hi. It's, um. It's a null result. You don't have to stop."),
          CH([
            ["Read the poster", [
              N("Two clock links, forty days, a drift everyone expected and nobody found. Small type, careful plots, and a table in the corner nobody has looked at."),
              Q("qdc_poster", "start", "Priya Natarajan has been standing by her poster since nine. Nobody has asked her anything."),
              call("cp_priya_q1"),
            ]],
            ["Keep walking", [S("Priya", "That's okay. Most people do.")]],
          ]),
        ]),
      ]),
    ],
    cp_priya_q1: [
      ["choice", "Ask her something.", [
        ["\"Interesting work.\"", ADJ("Thank you.").concat([call("cp_priya_q1")])],
        ["\"What was your integration time?\"", [
          S("Priya", "Forty days. Two links, independent paths. We expected to see a drift and didn't. Which is the result."),
          call("cp_priya_q2")]],
        ["\"Great poster.\"", ADJ("Thanks. The printer did most of it.").concat([call("cp_priya_q1")])],
      ]],
    ],
    cp_priya_q2: [
      ["choice", "Ask her something else.", [
        ["\"Very thorough.\"", ADJ("Thank you. I tried to be.").concat([call("cp_priya_q2")])],
        ["\"How did you rule out the fiber?\"", [
          S("Priya", "We swapped it halfway through. Same null. I did the swap myself, at three in the morning, with a flashlight in my teeth."),
          S("Orion", "That's the right time to swap a fiber."),
          S("Priya", "That's what I said. Nobody agreed with me."),
          call("cp_priya_q3")]],
        ["\"Fascinating.\"", ADJ("It's mostly a table.").concat([call("cp_priya_q2")])],
      ]],
    ],
    cp_priya_q3: [
      ["choice", "One more.", [
        ["\"Must have been a lot of work.\"", ADJ("Forty days. Yes.").concat([call("cp_priya_q3")])],
        ["\"Cool.\"", ADJ("Yeah. It's cool.").concat([call("cp_priya_q3")])],
        ["\"What's your error budget?\"", [
          ["emote", "cp_priya", "!"],
          N("She stops. She actually stops."),
          S("Priya", "Nobody's asked me that. My advisor hasn't asked me that."),
          ["music", "wonder"],
          S("Priya", "It's a table. Can I show you the table?"),
          N("She shows you the table. It's a good table. Every line has a source, and the biggest term is one she measured instead of modeling."),
          S("Orion", "You measured the temperature coefficient."),
          S("Priya", "I measured it. For a week. In a closet."),
          IF("party:elise", [
            S("Elise", "You didn't model it. You're sure?"), S("Priya", "I measured it."), S("Elise", "Good."),
          ]),
          W(800),
          N("She looks at the floor for a second. Then at the ceiling, for longer."),
          S("Priya|sad", "Sorry. It's just. Nobody asked anything all day."),
          S("Orion", "It's a good null."),
          S("Priya|happy", "It is a good null. It's a really good null."),
          ["set", "cp_priya_asked"],
          Q("qdc_poster", "step", "I asked Priya about her error budget. She showed me the table. It's a good table."),
        ]],
      ]],
    ],
    cp_priya_mail: [
      N("The laptop on the side desk has a new email. The subject line: you asked about my error budget."),
      N("Priya Natarajan. Her thesis was accepted last week. She's attached the acknowledgments page, with one line highlighted:"),
      N("\"...and to a technician from Arden who asked about my error budget, on a day when nobody asked anything.\""),
      N("A postscript: \"I'm mailing you a department windbreaker. We had extras.\" The box is already on the desk. Leah must have signed for it."),
      W(700),
      N("Forty days, two independent links, and nothing. A careful nothing."),
      N("It's the kind of table a fit needs, measured by somebody who checked her own closet."),
      ["give", "sy_dept_windbreaker", 1],
      ["set", "cp_priya_mail"],
      Q("qdc_poster", "done", "Priya's thesis was accepted. I'm in the acknowledgments, under 'asked about my error budget'."),
    ],
  });

  // =====================================================================================================================
  // qdc_quiet_room: Doug and the twelve boxes
  // =====================================================================================================================
  // Doug's nook in the stacks can only be reached from 4,17. He catches you on the way in.
  addEvent("dc_stacks", { x: 4, y: 17, on: "step", script: "cp_doug_step", cond: "dc_escort&!questdone:qdc_quiet_room" });
  const BOXES = [
    [[36, 1], "SOYBEAN FUTURES, 1974. Filed under ASTRONOMY by someone who read 'futures' as a forecast."],
    [[15, 3], "LEAP SECOND, PUBLIC CORRESPONDENCE, 1972. Filed under COMPLAINTS. Which is fair. It goes back under TIME."],
    [[28, 3], "POTOMAC FLOOD STAGES, 1936. Filed under WEATHER, LOCAL, MOOD."],
    [[10, 5], [IF("met_martin", [
      N("FIELD BOOKS, STATE SUBMISSIONS, OHIO, 1983. Photocopies."),
      N("One loop, six benchmarks, run that June, in a hand you've seen on napkins at the Lantern counter. M. KEENE."),
      N("It's filed under CLOSED."),
      ["set", "cp_martin_box"],
    ], [N("MAPS, COASTAL, 1:20,000. Filed under MAPS, COASTAL, 1:200,000. One zero, forty years.")])]],
    [[19, 6], "VISITOR LANYARDS, RETURNED. Somebody counted them. The count is on the lid. You don't check the count."],
    [[15, 9], "CORRESPONDENCE, UNANSWERED, 1951-. The dash is doing a lot of work."],
    [[27, 13], "POSTAGE RATES, HISTORICAL. Filed under ROMANCE. You decide not to open it."],
    [[35, 14], "INDEX TO BOX 4417. Box 4417, according to its own label, is the index to this box."],
    [[9, 15], "STAFF HOLIDAY RECIPES, 1958. Filed under CLASSIFIED. The aspic should be."],
    [[23, 15], "TELEGRAMS, MISDIRECTED, 1944-1946. Filed under ARRIVED."],
    [[32, 19], "READING ROOM, LOST AND FOUND LEDGER, 1965-1979. Doug is going to want this one."],
    [[25, 20], "HOLIDAY CARDS, OFFICIAL, DRAFTS. Filed under FICTION. The label is in Doug's handwriting. He isn't sorry."],
  ];
  // The fight before boxes 3, 6, 9 and 12 gets a different line each time.
  const BOX_FIGHT = {
    3: "The box doesn't want to move. Something has been living in it since the spring review and considers it home.",
    6: "The box is heavier than paper. Something in it objects.",
    9: "The lid lifts on its own, a quarter inch, and settles.",
    12: "It's been on the floor so long the floor considers it furniture. The floor objects.",
  };
  BOXES.forEach(([[x, y], text], i) => {
    const id = "cp_box_" + (i + 1);
    G.scripts[id] = [
      IF("count:cp_boxes==0", [N("A box on the floor at the end of the row, where boxes go when the shelf they belong on is full of other wrong boxes.")],
        [N("Another one on the floor.")]),
      ...(typeof text === "string" ? [N(text)] : text),
      ["set", id], ["counter", "cp_boxes", 1],
      ...[3, 6, 9, 12].map((k) => IF("count:cp_boxes==" + k, [N(BOX_FIGHT[k]), ["battle", "dc_t_misfiles"]])),
      N("You carry it to the row on its label and slide it in. It fits."),
      ...Array.from({ length: 12 }, (_, k) => IF("count:cp_boxes==" + (k + 1), [Q("qdc_quiet_room", "step", k === 11
        ? "All twelve boxes are back where they live. Doug will want to know."
        : `Boxes back where they live: ${k + 1} of 12.`)])),
    ];
    addEvent("dc_stacks", { x, y, on: "step", script: id, cond: "quest:qdc_quiet_room&!" + id });
  });
  sc({
    cp_doug_step: [
      IF("!quest:qdc_quiet_room", [
        ["face", "dc_doug", "left"],
        ["emote", "dc_doug", "!"],
        S("Doug", "Oh, hey. Can I ask a stranger a favor? It's a small one. It's twelve small ones."),
        S("Doug", "Somebody ran the spring review with the lights off, I think. Twelve boxes ended up on the wrong rows. They're on the floor at the shelf ends now."),
        S("Doug", "If you pass one, put it back. You'll know it's wrong. It'll be on the floor."),
        S("Doug", "No pressure. They've been wrong since April. They're patient."),
        Q("qdc_quiet_room", "start", "Doug the page eats lunch in the stacks. Twelve boxes are on the wrong rows, and he'd like them back where they live."),
      ], [IF("count:cp_boxes>=12", [call("cp_doug_done")])]),
    ],
    cp_doug_done: [
      ["face", "dc_doug", "left"],
      S("Doug", "Twelve? All twelve?"),
      ["emote", "dc_doug", "heart"],
      S("Doug", "You found the ledger. I've been looking for that since 2016."),
      N("From under his folding chair he takes a three-ring binder: THE READING ROOM LOST AND FOUND, 1934 TO PRESENT. A HISTORY. Two hundred pages, typed, tabbed."),
      S("Doug", "Can I read you some? It's tabbed."),
      S("Doug", "Three umbrellas, 1971. One glove, 1983. A retainer, unclaimed, ongoing."),
      S("Orion", "Ongoing?"),
      S("Doug", "It's in a drawer upstairs. I check it every Friday. You don't leave a retainer behind. That's somebody's whole year at the orthodontist. They'll come back."),
      W(700),
      S("Doug", "It's not important. That's the point. Somebody should keep the things that aren't important. The important things have plenty of people."),
      S("Doug", "You learn to go to the back and look."),
      ...DISC("archivist"),
      S("Doug", "If you ever have an afternoon: there's an annex behind the reading room. Records about records. The retention schedule lives at the far end. It decides what we keep."),
      S("Doug", "It has never once decided to let anything go."),
      N("He hands you a pencil from behind his ear. 'For the rows. Bring it back.' You won't."),
      Q("qdc_quiet_room", "done", "Doug read me the lost and found. A retainer, unclaimed, ongoing. He checks every Friday."),
    ],
  });

  // =====================================================================================================================
  // qdc_two_sources: Grace Pak, the senator's dog
  // =====================================================================================================================
  addNpc("dc_newsroom", { id: "cp_grace", x: 15, y: 2, look: "cp_grace", dir: "down", wander: false, talk: "cp_grace" });
  addNpc("dc_city", { id: "cp_marcus", x: 24, y: 5, look: "cp_marcus", dir: "down", wander: false, talk: "cp_marcus", cond: "hour>=7&hour<19" }); // the Archives staff door: Marcus works days
  addNpc("dc_city", { id: "cp_rosa", x: 20, y: 5, look: "cp_rosa", dir: "down", wander: false, talk: "cp_rosa", cond: "hour>=7&hour<19" });
  addNpc("dc_city", { id: "cp_ellen", x: 15, y: 3, look: "cp_ellen", dir: "down", wander: false, talk: "cp_ellen", cond: "hour>=7&hour<19" });
  sc({
    // Grace edited Nadia at the Valley Ledger, including the 2011 commissary story (bible §2). Her new reporter
    // has a story with two sources; the second is the first one's cousin. The 2011 line plays once: with Rosa if
    // Nadia is in the party (cp_ts_2011), otherwise at Grace's desk at the end.
    cp_grace: [
      IF("questdone:qdc_two_sources", [
        S("Grace", "The kid rewrote it. 'Who's Walter.' Three hundred words on a docent's basset and the staff door. It runs Sunday, front of Metro."),
        S("Grace", "There's a photo. Walter's asleep in it. The kid is insufferable."),
      ], [
        IF("cp_src_docent", [call("cp_grace_done")], [
          IF("quest:qdc_two_sources", [S("Grace", "Two sources. Somebody who saw it, and somebody who didn't hear it from the first somebody.")], [
            N("A woman at the editor's desk in reading glasses, a red pen behind one ear and another in her hand. On her screen, somebody else's draft, with a lot of red in it."),
            S("Grace", "Reyes. You still carving your initials into things?"),
            IF("party:nadia", [S("Nadia", "Once. I was sixteen.")], [["face", "dc_nadia", "right"], ["emote", "dc_nadia", "..."], S("Nadia", "Once. I was sixteen.")]),
            S("Grace", "You were sixteen for a long time."),
            S("Grace", "Grace Pak. I edited her at the Valley Ledger for six years. You're the engineer. She described you accurately, which is rare for her with adjectives."),
            S("Grace", "One of my reporters has four hundred words on a senator's dog that gets in the staff door at the National Archives on Tuesdays. You can't bring a dog in. A senator's dog can."),
            S("Grace", "The rumor's been shared forty thousand times already. He has two sources and he'd like to file by five."),
            S("Nadia", "And you'd like somebody to stand where they stood."),
            S("Grace", "I'd like two sources. Somebody who saw it, and somebody who didn't hear it from the first somebody."),
            S("Grace", "He's twenty-four. He's good. I'd like him to stay good."),
            S("Nadia", "I was twenty-three."),
            W(900),
            S("Grace", "I know how old you were."),
            N("She hands you the printout. Both sources are circled in red: a guard on the archive door, and the woman at the food cart across the square."),
            Q("qdc_two_sources", "start", "Grace's reporter says a senator's dog gets in the Archives staff door on Tuesdays. He has two sources. Grace wants somebody to stand where they stood. The guard on the archive door first."),
          ]),
        ]),
      ]),
    ],
    cp_marcus: [
      IF("quest:qdc_two_sources&!cp_src_guard", [
        S("Marcus", "The dog? Yeah. Tuesdays. Comes through the staff entrance like it has a badge."),
        S("Orion", "Who lets it in?"),
        S("Marcus", "Me. It's a good dog. Was I not supposed to?"),
        S("Orion", "Whose dog is it?"),
        S("Marcus", "Everybody says the senator's. I don't know senators. I know dogs."),
        ["set", "cp_src_guard"],
        Q("qdc_two_sources", "step", "One source: Marcus, on the archive door. He saw the dog. He's the one who lets it in. He doesn't know senators."),
      ], [
        IF("questdone:qdc_two_sources", [S("Marcus", "Kid from the paper came by. Asked me about Walter. I said, good dog. He wrote it down. That's going in the paper, me saying 'good dog.'")],
          [S("Marcus", "Bags in the lockers, pencils only. I don't make the rules. I just stand next to them.")]),
      ]),
    ],
    cp_rosa: [
      IF("quest:qdc_two_sources&!cp_src_rosa", [
        IF("cp_src_guard", [
          S("Rosa", "The senator's dog? Oh, a hundred percent. Tuesdays. Right through the staff door."),
          S("Orion", "You saw it?"),
          S("Rosa", "Marcus saw it. He gets his coffee here. Coffee's free, I get the news. That's the arrangement."),
          S("Orion", "Marcus. On the door."),
          S("Rosa", "My cousin. He's very reliable. He's family."),
          ["face", "player", "right"],
          N("Across the square, Marcus is holding the archive door for a woman with a stroller. He doesn't look over. He's working."),
          W(700),
          IF("party:nadia", [
            S("Nadia", "That's the second source."),
            S("Orion", "It's the first one again. With coffee."),
            W(900),
            S("Nadia", "In 2011 I had two sources."),
            W(900),
            S("Nadia", "The second one had read the same memo."),
            W(1100),
            S("Nadia", "Come on. Somebody on this square owns that dog."),
            ["set", "cp_ts_2011"],
          ], [S("Orion", "(Two sources. One man. Plus coffee.)")]),
          ["set", "cp_src_rosa"],
          Q("qdc_two_sources", "step", "The second source is the first source's cousin. That's one source with a family. Somebody on this square owns the actual dog."),
        ], [S("Rosa", "The dog? Ask Marcus, on the door. He knows everything that comes through that door. I know everything Marcus knows. It's a system.")]),
      ], [
        IF("questdone:qdc_two_sources", [S("Rosa", "The paper says it was a different dog. Marcus says he told me that. Marcus did not tell me that.")],
          [S("Rosa", "Half-smokes are on the left, coffee's on the right. He does the money. I do the talking.")]),
      ]),
    ],
    cp_ellen: [
      IF("cp_src_rosa&!cp_src_docent", [
        N("A woman in a cardigan with an Archives staff badge sits on the bench. A basset hound lies across her feet like a sandbag."),
        S("Ellen", "Is this about the senator's dog? Oh, no. No, no. That's Walter."),
        S("Orion", "Walter?"),
        // T0: the real weekday
        IF("wd:tue", [S("Ellen", "He's mine. I'm a docent. He comes in with me on Tuesdays and sleeps under the bench in the rotunda. He's on my staff file. There's a form. It was approved in 2016, after a meeting.")],
          [S("Ellen", "He's mine. I'm a docent. He comes in with me on Tuesdays and sleeps under the bench in the rotunda. Today's an exception. There's a form for exceptions. It was approved in 2016, after a meeting.")]),
        S("Orion", "So he's not a senator's dog."),
        S("Ellen", "He's nobody's dog but mine. A senator did pet him once, in 2019. There's a picture. That's probably where it started."),
        N("She shows you on her phone. A senator in a good coat, crouched, smiling for somebody's camera. Walter, tolerating it."),
        S("Orion", "So the picture's real."),
        S("Ellen", "Oh, it's real. It's a real senator and it's a real Walter. He just isn't his."),
        IF("party:nadia", [N("Nadia looks at the picture for longer than a picture of a dog needs.")]),
        N("Walter opens one eye, establishes that you are not lunch, and closes it."),
        ["set", "cp_src_docent"],
        Q("qdc_two_sources", "step", "A third source, with the actual dog. Walter, a docent's basset, on her staff file since 2016. The picture is real. It proves a senator petted a dog once. Back to Grace."),
      ], [
        IF("cp_src_docent", [S("Ellen", "Walter says thank you for not quoting him.")],
          [N("A woman in a cardigan, on the bench, with a basset hound across her feet."), S("Ellen", "Walter's asleep. Walter's always asleep. It's his best quality.")]),
      ]),
    ],
    cp_grace_done: [
      S("Grace", "Well?"),
      S("Orion", "The guard saw a dog and let it in. The second source heard it from the guard. He's her cousin."),
      S("Grace", "And?"),
      S("Orion", "The dog's name is Walter. He's a docent's basset. A senator petted him once, in 2019. There's a picture."),
      W(700),
      S("Grace", "So it was a different dog."),
      S("Orion", "It was a different dog."),
      W(700),
      N("Grace doesn't spike the draft. She writes one line across the top in red and drops it in a wire tray marked BACK TO YOU."),
      S("Orion", "What did you write?"),
      S("Grace", "'Who's Walter?'"),
      S("Grace", "He'll go find out. He'll be furious. Then he'll be careful. That's the order it goes in."),
      W(600),
      S("Grace", "Reyes. Your engineer'll do."),
      S("Nadia", "I know. I told you."),
      S("Grace", "You told me he was 'precise to the point of rudeness.'"),
      S("Nadia", "Yes. He'll do."),
      S("Grace", "Two sources. Then a third, because the second one was the first one's cousin. That's the whole job. Everything else is typing."),
      ...DISC("reporter"),
      N("She takes a records-request form out of a drawer, already stamped RECEIVED, and slides it across the desk."),
      S("Grace", "Somebody should use these. My reporters have stopped believing in them."),
      ["give", "sy_foia", 1],
      W(900),
      IF("cp_ts_2011", [
        S("Grace", "You told him about the commissary."),
        S("Nadia", "The short version."),
      ], [
        S("Nadia", "We had two sources in 2011."),
        S("Grace", "We did."),
      ]),
      W(1100),
      S("Grace", "My name was on that one too. Under yours. Nobody remembers the editor."),
      S("Nadia", "I do."),
      W(900),
      N("Grace picks up her red pen and goes back to somebody else's draft. Nadia stays by the desk a moment longer than she needs to."),
      Q("qdc_two_sources", "done", "It was a different dog. Grace sent the draft back with one line on it: 'Who's Walter?' Two sources, then a third. Everything else is typing."),
    ],
  });

  // =====================================================================================================================
  // qdc_badge: Tammy at the food truck
  // =====================================================================================================================
  addNpc("dc_city", { id: "cp_tammy", x: 18, y: 5, look: "cp_tammy", dir: "down", wander: false, talk: "cp_tammy", cond: "hour>=6&hour<20" }); // the food truck's hours, give or take
  for (const [x, y] of [[21, 11], [23, 11], [21, 12], [22, 12], [23, 12]]) stepAt("dc_garage", x, y, "cp_badge_find", "quest:qdc_badge&!cp_badge_found");
  sc({
    cp_tammy: [
      IF("questdone:qdc_badge", [S("Tammy", "Back inside by twelve-fifteen. Badged. Gerald waved. He's never waved.")], [
        IF("has:cp_tammy_badge", [
          ["emote", "cp_tammy", "!"],
          S("Tammy", "That's me. That's my face. I hate that photo. I've never been so glad to see it."),
          ["take", "cp_tammy_badge", 1],
          S("Tammy", "I exist again. Thank you."),
          ["emote", "cp_tammy", "music"],
          S("Tammy", "Here. Take the spare reel. Contractors always carry a spare reel. It's the only thing we have two of."),
          ["give", "sy_badge_reel", 1],
          Q("qdc_badge", "done", "Tammy exists again. She gave me her spare badge reel."),
        ], [
          IF("quest:qdc_badge", [S("Tammy", "Still a woman standing in a lobby. Technically a sidewalk. Level three. By the pillar next to the ramp.")], [
            N("A woman in a contractor's polo stands by the food truck, holding a half-smoke and the expression of someone who has lost something structural."),
            S("Tammy", "Without the badge I'm a woman standing in a lobby."),
            S("Tammy", "I had it in the garage this morning. Level three. I dropped my keys by the pillar next to the ramp, and somewhere between the keys and the elevator I stopped having a badge."),
            S("Tammy", "I can't get a new one until somebody with a badge vouches for me. Everybody who could vouch for me is inside. Behind the badge reader."),
            S("Tammy", "Gerald's on the door. He's seen me every morning for nine years. He knows my kids' names."),
            S("Tammy", "He said, 'I know you, Tammy. The reader doesn't.'"),
            Q("qdc_badge", "start", "Tammy lost her contractor badge on level three of the garage, by the pillar next to the ramp. Without it she's a woman standing in a lobby."),
          ]),
        ]),
      ]),
    ],
    cp_badge_find: [
      N("Something skids under your shoe. A contractor badge on a retractable reel, face down by the pillar: TAMMY O., CONTRACTOR, and a photo she would hate."),
      ["give", "cp_tammy_badge", 1],
      ["set", "cp_badge_found"],
      Q("qdc_badge", "step", "Found Tammy's badge by the pillar next to the ramp. She's at the food truck, not existing."),
    ],
  });

  // =====================================================================================================================
  // THE RECORDS ANNEX (optional dungeon, Act III-VI): Records About Records. Boss: The Retention Schedule.
  // =====================================================================================================================
  const AW = 44, AH = 34;
  const ag = []; for (let y = 0; y < AH; y++) ag.push(Array(AW).fill("-"));
  const fill = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) ag[y][x] = c; };
  const put = (pts, c) => { for (const [x, y] of pts) ag[y][x] = c; };
  // rooms
  fill(1, 1, 9, 6, "_");     // vestibule
  fill(11, 1, 29, 6, "t");   // card catalog hall
  fill(31, 1, 42, 8, "t");   // microfiche room
  fill(1, 8, 13, 21, "t");   // west compact shelving
  fill(15, 8, 28, 21, "_");  // processing
  fill(30, 10, 42, 21, "t"); // duplicates
  fill(1, 23, 21, 32, "t");  // box storage
  fill(23, 23, 42, 32, "t"); // the retention vault
  // doorways
  put([[10, 4], [5, 7], [14, 15], [7, 22]], "t");
  put([[30, 3], [37, 9], [29, 12], [36, 22], [22, 28]], "t");
  put([[20, 7]], "_");
  // vestibule: stairs up, sign-in desk, waiting sofa, rug
  put([[1, 1]], "X");
  put([[5, 2], [6, 2], [7, 2]], "K");
  fill(3, 4, 6, 5, "r");
  put([[8, 6], [9, 6]], "h");
  put([[9, 1], [1, 6]], "p");
  // card catalog: drawer cabinets in staggered rows
  for (const x of [12, 13, 14, 15, 17, 18, 19, 20, 22, 23, 24, 25, 27, 28]) ag[2][x] = "n";
  for (const x of [13, 14, 15, 16, 18, 19, 21, 22, 23, 24, 26, 27]) ag[4][x] = "n";
  put([[11, 1], [29, 1]], "p");
  // microfiche: readers along the north wall, two reading tables
  put([[32, 1], [34, 1], [36, 1], [38, 1], [40, 1]], "E");
  fill(33, 4, 34, 5, "j"); fill(38, 4, 39, 5, "j");
  put([[42, 1], [31, 8]], "p");
  // west compact shelving: a serpentine of shelf rows
  for (const [y, x0, x1] of [[10, 1, 10], [12, 4, 13], [14, 1, 10], [16, 4, 13], [18, 1, 10], [20, 4, 13]]) fill(x0, y, x1, y, "k");
  put([[1, 8]], "p");
  // processing: work tables, sorting counter, time clock, wall phone
  fill(17, 10, 18, 11, "j"); fill(23, 10, 24, 11, "j"); fill(17, 15, 18, 16, "j"); fill(23, 15, 24, 16, "j");
  fill(19, 19, 25, 19, "K");
  put([[15, 8], [28, 8]], "E");
  put([[28, 21], [15, 12]], "p");
  // duplicates: tall shelf columns
  fill(32, 11, 32, 19, "k"); fill(34, 12, 34, 20, "k"); fill(38, 11, 38, 19, "k"); fill(40, 12, 40, 20, "k");
  put([[35, 15], [36, 15]], "K");
  put([[30, 21]], "p");
  // box storage: stacks of transfer boxes
  for (const [x0, y0, x1, y1] of [[3, 25, 5, 26], [9, 24, 12, 25], [15, 25, 18, 26], [2, 29, 3, 30], [6, 28, 9, 30], [12, 28, 14, 29], [17, 29, 19, 31], [20, 24, 21, 25]]) fill(x0, y0, x1, y1, "K");
  put([[21, 32]], "p");
  // the vault: retention shelving on three walls, a carpet runner to the lectern
  fill(23, 23, 34, 23, "k"); fill(38, 23, 42, 23, "k");
  fill(23, 24, 23, 27, "k"); fill(23, 29, 23, 32, "k");
  fill(42, 25, 42, 30, "k");
  fill(27, 26, 39, 31, "c"); fill(24, 28, 26, 28, "c"); fill(36, 24, 36, 25, "c");
  put([[33, 25]], "K");
  put([[27, 25], [39, 25]], "p");
  put([[42, 32]], "X");
  // chests (E tiles; each has an event below)
  const CHESTS = {
    c1: [29, 6], c2: [42, 8], c3: [13, 21], c4: [27, 21], c5: [42, 21], c6: [1, 32], c7: [42, 24],
  };
  for (const k in CHESTS) put([CHESTS[k]], "E");

  G.maps.cp_records_annex = {
    name: "Records About Records", music: "dungeon", tiles: ag.map((r) => r.join("")), entry: [2, 1], markers: { up: [2, 1], service: [41, 32] },
    encounters: { rate: 0.07, troops: ["cp_t_dupes", "cp_t_sheets", "cp_t_aid", "cp_t_label", "cp_t_pile"], tiles: "t_" },
    npcs: [],
    events: [],
    warps: [
      { x: 1, y: 1, to: "dc_archive_hall", x2: 20, y2: 6 },
      { x: 42, y: 32, to: "dc_archive_hall", x2: 20, y2: 6, cond: "cp_retention_beaten", locked: "cp_annex_stair_locked" },
    ],
  };
  const A = G.maps.cp_records_annex;
  function chest(id, p, text, gives) {
    G.scripts[id] = [["sfx", "item"], N(text), ...gives, ["set", id]];
    A.events.push({ x: p[0], y: p[1], on: "act", script: id, cond: "!" + id });
  }
  function lore(id, p, lines) { G.scripts[id] = lines.map((l) => (typeof l === "string" ? N(l) : l)); A.events.push({ x: p[0], y: p[1], on: "act", script: id }); }
  chest("cp_an_c1", CHESTS.c1, "A drawer marked Z-ZZ that is not index cards. Somebody's emergency stash: two energy drinks and a granola bar from another decade.", [["give", "energy_drink", 2]]);
  chest("cp_an_c2", CHESTS.c2, "A carton of film reels. Behind it, two bottles of eye drops. Of course there are eye drops. It's a microfiche room.", [["give", "sy_eye_drops", 2], ["give", "first_aid", 1]]);
  chest("cp_an_c3", CHESTS.c3, "A book truck at the end of the row, parked so long it has a shelf mark. On it, two blank field notebooks.", [["give", "field_notes", 2]]);
  chest("cp_an_c4", CHESTS.c4, "The petty cash box. $180, a packet of antacid, and an IOU from 1977 for four dollars, signed 'Ed'.", [["gold", 180], ["give", "sy_antacid", 1]]);
  chest("cp_an_c5", CHESTS.c5, "A box labelled DUPLICATES. Inside, two packets of antacid. There are, in fairness, two.", [["give", "sy_antacid", 2]]);
  chest("cp_an_c6", CHESTS.c6, "A flood kit from a drill in 1989: a trauma kit, a grounding strap, and a laminated card that says REMAIN CALM in four fonts.", [["give", "trauma_kit", 1], ["give", "sy_ground_strap", 1]]);
  chest("cp_an_c7", CHESTS.c7, "Behind the lectern, a box of conference lunches somebody ordered for a review meeting that never convened. And an envelope: REPRODUCTION FEES, UNCOLLECTED.", [["give", "dc_boxed_lunch", 3], ["gold", 300]]);
  lore("cp_an_signin", [6, 2], ["STAFF SIGN-IN. The last entry is a single initial, D., every March for nine years. Not Doug's hand; Doug's D's lean. Next to each one: 'checking on it.'"]);
  lore("cp_an_drawer", [14, 2], ["A drawer of index cards. Each card describes another drawer of index cards. On the last card, in pencil: 'see above.'"]);
  lore("cp_an_fiche", [36, 1], ["A microfiche reader, still warm. On the screen: a 1958 memo approving the purchase of this microfiche reader."]);
  lore("cp_an_clock", [15, 8], ["A punch clock and a rack of time cards for people who retired before you were born. The newest card was punched in this Monday.", "Under it, a sticky note: 'Keeps it oiled. —D.' Doug, then."]);
  lore("cp_an_dupes", [32, 15], ["A box labelled DUPLICATES. DO NOT DUPLICATE. There are two of them."]);
  lore("cp_an_destroy", [10, 25], ["A box marked TO BE DESTROYED, 1979. It has not been destroyed. The form that would let anyone destroy it has a blank where the signature goes."]);
  lore("cp_an_vault_shelf", [30, 23], ["Retention periods, typed on the shelf labels. Ten years. Twenty-five. Seventy-five. Permanent. None of them has ever reached zero."]);
  A.events.push({ x: 28, y: 8, on: "act", script: "cp_an_phone" });
  A.events.push({ x: 33, y: 25, on: "act", script: "cp_an_lectern" });
  // The engine runs step events on the tile a warp lands on, so the intro sits on the landing tile itself.
  A.events.push({ x: 2, y: 1, on: "step", script: "cp_an_intro", cond: "!cp_annex_seen" });
  A.events.push({ x: 24, y: 28, on: "step", script: "cp_an_vault_w", cond: "!cp_vault_seen" });
  A.events.push({ x: 36, y: 24, on: "step", script: "cp_an_vault_n", cond: "!cp_vault_seen" });

  sc({
    cp_annex_stair_locked: [N("A service stair up to the reading room. A chain across it and a sign: STAFF, AFTER REVIEW.")],
    cp_an_phone: [N("A wall phone, extension 114. Taped to it: IF LOST, CALL DOUG. You're not lost. You check in anyway."), ["save"]],
    cp_an_intro: [
      N("Stairs down into a long low room that smells of carbon paper and radiator. This is where records go when they're about other records: indexes, routing slips, receipts for receipts."),
      IF("questdone:qdc_quiet_room", [N("Doug said the schedule lives at the far end.")]),
      IF("party:nadia", [S("Nadia", "I've filed requests that ended up down here. I can feel them looking at me.")]),
      ["set", "cp_annex_seen"],
    ],
    cp_an_vault_w: [["move", "player", "RR"], ["face", "player", "right"], ["call", "cp_an_vault"]],
    cp_an_vault_n: [["move", "player", "D"], ["face", "player", "down"], ["call", "cp_an_vault"]],
    cp_an_vault: [
      ["pan", 33, 25],
      N("The far end. Shelving on three walls, a carpet worn to the backing in a straight line, and at the end of the line, a lectern."),
      N("On the lectern, a binder as thick as a phone book."),
      ["pan", "player"],
      ["set", "cp_vault_seen"],
    ],
    cp_an_lectern: [
      IF("cp_retention_beaten", [N("The schedule, back on the lectern, square to the edge. Item 14(b) still says RETAIN INDEFINITELY. The approval line is still blank.")], [
        N("RECORDS RETENTION SCHEDULE, GENERAL. Edition of 1962, amended 1963 through last week."),
        N("Every item says how long to keep something. While you stand there, it adds one."),
        N("Item 14(b): records about records. RETAIN INDEFINITELY."),
        IF("party:elise", [S("Elise", "It's reclassifying itself as permanent. Nobody signed off on that. It just does it.")]),
        ["battle", "cp_t_retention", { noRun: true }],
        ["set", "cp_retention_beaten"],
        W(800),
        N("The binder falls open to the last page. It's a form. It asks who approved the schedule. The signature line is blank."),
        IF("party:nadia", [S("Nadia", "Retain indefinitely. Approved by nobody. Half the agencies I've covered run on that.")]),
        S("Orion", "Somebody should sign it."),
        W(700),
        N("You don't. You put it back on the lectern, square to the edge, the way you'd want to find it."),
        ["give", "cp_schedule", 1],
        N("Behind the shelving, a chain drops off a service stair. Somebody up there heard something fall."),
      ]),
    ],
  });

  // ---- the way in: a beige door at the end of the reading room, beside the stairs to the stacks
  addEvent("dc_archive_hall", { x: 21, y: 6, on: "act", script: "cp_annex_door" });
  for (const [x, y] of [[19, 4], [20, 3], [20, 5]]) stepAt("dc_archive_hall", x, y, "cp_annex_notice", "has:dc_stack_pass&!cp_annex_noticed&act<7");
  sc({
    cp_annex_notice: [
      ["pan", 20, 6],
      N("Past the stairs to the stacks, at the very end of the room, a second door. Steel, painted the same beige as the wall so that nobody asks about it."),
      N("A plate: ANNEX. RECORDS ABOUT RECORDS. STAFF."),
      ["pan", "player"],
      ["set", "cp_annex_noticed"],
    ],
    cp_annex_door: [
      IF("act>=7", [N("The annex door. A new sign: CLOSED FOR REVIEW. It has the look of a review that will take some time.")], [
        IF("!has:dc_stack_pass", [N("A steel door painted the same beige as the wall. A plate: ANNEX. RECORDS ABOUT RECORDS. STAFF.")], [
          IF("!cp_annex_seen", [N("Your stack pass opens it. The archivist looks up, considers stopping you, and goes back to her crossword.")]),
          ["sfx", "door"], ["warp", "cp_records_annex", 2, 1],
        ]),
      ]),
    ],
  });

  // =====================================================================================================================
  // THE DESERT: Officer Ruiz at the fence (qds_fence)
  // =====================================================================================================================
  addNpc("desert_road", { id: "cp_ruiz", x: 52, y: 4, look: "cp_ruiz", dir: "down", wander: false, talk: "cp_ruiz" });
  addEvent("desert_road", { x: 53, y: 5, on: "act", script: "cp_ruiz" });
  const RUIZ_WEATHER = {
    // T0: Ruiz reads the real weather off the sky (E2's temp and weather terms)
    2: [IF("temp>=22", [S("Ruiz", "Hot today. It'll be cold tonight. It's always one or the other out here.")],
      [S("Ruiz", "Cold today. It'll be colder tonight. It's always one or the other out here.")])],
    3: [S("Ruiz", "Wind's out of the west. Dust by four. Roll your windows up before the plate reader, or it gets in the vents.")],
    4: [IF("weather:rain,drizzle,storm", [S("Ruiz", "Rain's here. Late. It's late every year. At some point late is just when it comes.")],
      [S("Ruiz", "Rain's late. It's late every year. At some point late is just when it comes.")])],
    5: [S("Ruiz", "Saw you on the TV in the guard shack."), W(900), IF("temp>=22", [S("Ruiz", "Hot today.")], [S("Ruiz", "Cold today.")])],
    6: [S("Ruiz", "Same as always. Hot, then not."), W(700), S("Ruiz", "Can I ask you something? You're the one who goes and finds out."),
      S("Ruiz", "Did you ever find out what they listen to?"), S("Orion", "No."), W(600), S("Ruiz", "Me neither. Eleven years."),
      S("Ruiz", "I'd have liked to know. I'd still have stood here.")],
    7: [IF("temp>=15", [S("Ruiz", "Warm today."), S("Orion", "I'm going somewhere cold."), S("Ruiz", "Then this is the last of it for a while. Stand in it a minute.")],
      [S("Ruiz", "Cold today."), S("Orion", "I'm going somewhere colder."), S("Ruiz", "Then this is practice. Stand in it a minute.")])],
  };
  sc({
    cp_ruiz: [
      ["move", "cp_ruiz", "R"],
      ["face", "cp_ruiz", "down"],
      IF("!quest:qds_fence", [
        N("Behind the chain-link, between two antenna cabinets, a guard in a tan uniform walks over from the only shade for a mile. Her nametape says RUIZ."),
        S("Ruiz", "You can't come in."),
        S("Orion", "I know."),
        N("She nods, like that's the right answer and most people get it wrong."),
        ["pan", 50, 2],
        N("Antennas. Cabinets with their doors shut. A camera on the gatepost. Nothing labelled."),
        ["pan", "player"],
        S("Orion", "What's in there?"),
        S("Ruiz", "Antennas."),
        S("Orion", "What do they do?"),
        S("Ruiz", "Listen, I think. Same as me."),
        Q("qds_fence", "start", "Officer Ruiz guards a fence in the desert. You can't come in. You know. She tells you the weather."),
      ], [
        S("Ruiz", "You can't come in."),
        S("Orion", "I know."),
      ]),
      ...[2, 3, 4, 5, 6, 7].map((a) => IF(`act==${a}&!cp_ruiz_a${a}`, RUIZ_WEATHER[a].concat([["set", `cp_ruiz_a${a}`]]), [IF(`act==${a}`, [S("Ruiz", "Still the same. Give it an hour.")])])),
      IF("act>=6&!questdone:qds_fence", [
        W(600),
        S("Ruiz", "Here. You squint at that camera every time. Desert does that."),
        N("She passes three bottles of eye drops through a gap in the chain-link, one at a time."),
        ["give", "sy_eye_drops", 3],
        ["give", "cp_ruiz_note", 1],
        Q("qds_fence", "done", "Officer Ruiz, the fence, the weather. Hot, then not. I never went in."),
      ]),
      ["move", "cp_ruiz", "L"],
      ["face", "cp_ruiz", "down"],
    ],
  });

  // =====================================================================================================================
  // THE LAMPLIGHTER: Jolene (qds_cousin_pie) and Dot (qds_cow)
  // =====================================================================================================================
  addNpc("desert_diner", { id: "cp_jolene", x: 7, y: 1, look: "cp_jolene", dir: "down", wander: false, talk: "cp_jolene" });
  addNpc("desert_diner", { id: "cp_dot", x: 8, y: 4, look: "cp_dot", dir: "right", wander: false, talk: "cp_dot" });
  sc({
    cp_jolene: [
      IF("cp_jolene_pie", [
        S("Jolene", "Tell Sarah her crust's too thick."),
        S("Orion", "So you've had hers."),
        S("Jolene", "Every Christmas. Same pie. Always too thick. I tell her every year. It's the nicest thing we do for each other."),
      ], [
        N("A woman in an apron comes out from behind the counter with a pie, carrying it the way only the person who made it carries a pie."),
        S("Jolene", "You're from Arden. You've got the Lantern look. Sarah's my cousin. Same pie."),
        S("Orion", "What kind?"),
        S("Jolene", "Grandma's card. Says PIE."),
        ["emote", "player", "..."],
        S("Jolene", "She wrote one for each of us girls. Same capitals. She said if you needed the name, you weren't paying attention."),
        S("Orion", "So you don't know either."),
        S("Jolene", "I know exactly. I just can't tell you."),
        ["face", "cp_jolene", "left"],
        N("She nods at the cook behind the pass."),
        S("Jolene", "And don't listen to him about the cousin thing. He tells everybody the Lantern's his cousin's place. He married in. He's been taking credit for the pie since 1989."),
        ["emote", "dd_cook", "sweat"],
        ["face", "cp_jolene", "down"],
        S("Jolene", "Here. Two slices for the road. Compare them, if you want. Everybody does. Nobody's ever won."),
        ["give", "ar_pie", 2],
        ["set", "cp_jolene_pie"],
        Q("qds_cousin_pie", "start"),
        Q("qds_cousin_pie", "done", "Jolene at the Lamplighter is Sarah's cousin. Same pie. Grandma's card says PIE."),
      ]),
    ],
    cp_dot: [
      IF("questdone:qds_cow", [
        IF("act>=5", [S("Dot", "You're the fella from the videos. Doesn't matter to me. Cow on a roof, fella on the internet. Somebody'll find the flood.")],
          [S("Dot", "Still thinking about that cow. Good cow.")]),
      ], [
        N("A trucker in a feed-store cap at the booth by the window, eating pie with the focus of someone who has eight hundred miles left today."),
        S("Dot", "Sit if you want. I've got forty minutes and nobody to tell things to."),
        CH([
          ["Sit", [
            S("Dot", "Dot. Twenty-eight years on the road. I've seen everything."),
            S("Orion", "Everything?"),
            S("Dot", "Saw a cow on a roof in Kansas once. Not a theory. Just a cow. Flood put her there. She was fine. Better than fine. She had a view."),
            W(900),
            IF("party:cal", [S("Cal", "What if the cow—"), S("Dot", "Flood."), W(500), S("Cal", "Yeah. Okay.")]),
            S("Dot", "Point is, weird things have reasons. Usually wet ones."),
            N("She pushes a sleeve of gas-station coffee packets down the counter. She buys them in bulk, she says. She has opinions about bulk."),
            ["give", "coffee", 4],
            Q("qds_cow", "start"),
            Q("qds_cow", "done", "Dot saw a cow on a roof in Kansas. A flood put her there. Weird things have reasons. Usually wet ones."),
          ]],
          ["Not now", [S("Dot", "Suit yourself. The cow'll keep.")]],
        ]),
      ]),
    ],
  });

  // =====================================================================================================================
  // THE SUNDOWNER: Room 6 (qds_room_6)
  // =====================================================================================================================
  addEvent("desert_motel", { x: 4, y: 3, on: "act", script: "cp_guestbook" });
  sc({
    cp_guestbook: [
      IF("questdone:qds_room_6", [
        N("The guest book. Your line is on the last page, under the Delgados' and a family from Tucson who drew a cactus."),
      ], [
        N("Not the register. A fat, water-swollen guest book on the end of the counter, with a pen on a bead chain."),
        N("June 1971, in blue ballpoint: 'Hector and Lupe Delgado. Room 6. Married Saturday. The ice machine makes a noise.'"),
        W(700),
        N("You turn fifty years of pages. June 2021, the same two names in shakier hands: '50 years. Same room. Same bad ice machine. H. & L. Delgado.'"),
        ["face", "dm_clerk", "down"],
        S("Motel clerk", "They're coming back for fifty-five."),
        S("Motel clerk", "I'm keeping the machine bad for them."),
        S("Orion", "Is that hard?"),
        S("Motel clerk", "Repairman's been out twice. I tell him it's fine. He doesn't understand. He's twenty-six."),
        Q("qds_room_6", "start"),
        CH([
          ["Sign the book", [N("You write your name and the date. Under COMMENTS you write: ice machine confirmed bad."), S("Motel clerk", "That'll help.")]],
          ["Leave it", [N("You close it gently. It's their book.")]],
        ]),
        Q("qds_room_6", "done", "The Delgados signed Room 6 in 1971 and again in 2021. The clerk is keeping the ice machine bad for their fifty-fifth."),
      ]),
    ],
  });
})(window.GAME);

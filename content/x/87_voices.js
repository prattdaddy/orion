// ORION Retro expansion, A7: Town voices (content/x/87_voices.js). Prefix tv_ (maps, scripts, flags, items, quest qtv_).
// Design: Design/EXPANSION.md §4.1 (Bev, "Rome, 1979"; Sarah's son), §4.2 (Thanksgiving at the Lantern), §4.4 L26, L27
// (R4 plays L27), §8 #3 (real holidays: set pieces happen regardless, holiday flavour when the real date matches).
//
// CHAPTERS
//   Bev 1 (IV)  rv_sala. After R4's photo-wall beat (rv_sala_bev at the wall tile [6,0], sets rv_bev_seen), the waiter
//               stands at the till ([8,3], npc tv_waiter, cond rv_bev_seen). He sells a reprint from the drawer
//               (tv_till). Any hour: the cafe keeps no hours. Ten if you have it; free if you don't. Starts qtv_rome.
//   Bev 2 (VII) The Lantern, the morning of the flight, before tn_booth_7 (which is called, never edited). A step event
//               on the Lantern entry (11,8), two windows that recur every day of Act VII:
//                 05-08  tv_bev7_early: Bev in Booth Four before her hour (npc tv_bev_early, [14,5], hour 5-8, act 7;
//                        D2's Bev keeps 8-15, so the two never overlap).
//                 here:bev  tv_bev7_day: her usual hours (D2: 8-15, not Sunday 9-11, when she's at St. Brigid's).
//               Needs the photo. Ends qtv_rome, then plays tn_booth_7. Gil and Royce walk in for it if they aren't
//               there (scene actors, persist until the map changes).
//   Thanksgiving / pie night (VI, flavour, NO quest). The Lantern, time:night (21:00-00:59), every night of Act VI,
//               on entering (step at 11,8). Plays on tv_lantern_table, a dressed copy of the Lantern's tiles (the id
//               contains "lantern" for the diner door style and hashes to the Lantern's interior palette; so the story NPCs
//               and D2's bodies on the real Lantern are never doubled or hidden), with a trip to the kitchen
//               (ta_lantern_back: the phone cord from kitchen_phone, Sarah at sarah_table with R1's postcard), and ends
//               outside on arden at lantern_out. A choice lets the player leave; it's offered again on the next entry.
//               Real date: holiday:thanksgiving = turkey, Peg's note, the taped parade, Paulsen's turkey sweater.
//               Sarah's son calls from the ship: Sunday = his usual call; Thanksgiving week = "on a holiday"; any
//               other night = he's lost track of the days at sea (her side only).
//               Guests: Booth Four (always), Sarah, Tyler, Darlene (if tn_darlene_named), Paulsen (investigators_done),
//               Dale (cy_dale_done), Brother Lyle (tn_lyle_reply), Martin at his stool if alive, or his coffee if
//               cy_martin_died. Gil's grace is L26.
//   Funeral spacing (bible §3.3): if cy_martin_died, pie night waits for the stool scene (cy_martin_closed) AND one
//   more quest finished after it. tv_tg_mark (silent step at the Lantern entry) records the count of finished quests
//   once the stool scene is done; the word tv_tg_ready is true when a further quest is done (or Martin didn't die).
//
// QUEST  qtv_rome "Rome, 1979" (IV -> VII). Completable on the 07:00 path: the cafe is open whenever Rome is (always),
//   and the VII scene's 05-08 window holds at 07:00 Arden. Thanksgiving and the son's call are flavour, no quest.
// REGISTERED (node-safe): command tv_mark (G.cmd / cmdSim / cmdSpec), bare word tv_tg_ready (G.condWords).
// BARKS  tv_pie_sarah, tv_pie_peg, tv_tg_peg: Act VI, while pie night is ready and not done.
// MARKERS USED  rv_sala: till, bev_photo (R4). ta_lantern_back: sarah_table (spawn), entry 8,7 (R1's swing door
//   arrival). arden: lantern_out. a7_free [4,3] is left free.
// PUSHES (add-only): npc tv_waiter on rv_sala; npc tv_bev_early and five step events at the Lantern entry tile (stacked
//   on purpose, like 30_county's; each cond is disjoint from the others' or harmless to defer); barks.
// FLAGS READ from other files: rv_bev_seen, tn_booth7, cy_martin_died, cy_martin_closed, cy_dale_done, tn_lyle_reply,
//   tn_darlene_named, investigators_done, questdone:qar_traffic_light. Every flag set here is tv_*.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "barks", "places", "cmd", "cmdSim", "cmdSpec", "condWords"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers
  // ===========================================================================
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (p, opts) => ["choice", p, opts];
  const set = (f) => ["set", f];
  const W = (ms) => ["wait", ms];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const sit = (who, x, y, face) => [["move", who, `to:${x},${y}`, { face }], ["pose", who, "sit", { face }]];
  function pushNpc(mapId, n) { const m = G.maps[mapId]; if (m) (m.npcs = m.npcs || []).push(n); }
  function pushEvent(mapId, e) { const m = G.maps[mapId]; if (m) (m.events = m.events || []).push(e); }

  // ===========================================================================
  // Funeral spacing: a mark, and the word that reads it
  // ===========================================================================
  const qdone = (S) => Object.values(S.quests || {}).filter((v) => v === "done" || (v && v.state === "done")).length;
  const mark = (S) => { S.counters = S.counters || {}; S.counters.tv_mark = qdone(S) + 1; };
  G.cmd.tv_mark = async (args, X) => mark(X.S);
  G.cmdSim.tv_mark = (args, S) => mark(S);
  G.cmdSpec.tv_mark = (args, E) => { if (args.length) E("tv_mark takes no arguments"); };
  G.condWords.tv_tg_ready = (S) => {
    const f = S.flags || {};
    if (!f.cy_martin_died) return true;
    const m = (S.counters || {}).tv_mark;
    return !!(f.cy_martin_closed && m && qdone(S) >= m);
  };

  // ===========================================================================
  // Items, quest
  // ===========================================================================
  Object.assign(G.items, {
    tv_bev_photo: { name: "Photo: B.K. — OHIO", kind: "key", desc: "A reprint from the drawer under the till at the cafe in Rome. 1979, the table by the window, a cappuccino. On the back, in the waiter's pencil: 16:00." },
  });
  G.quests.qtv_rome = { name: "Rome, 1979", region: "Rome", giver: "Waiter", desc: "Bev's photo is on the wall of a cafe in Rome. They keep the prints in a drawer.", reward: "Booth Four" };

  // ===========================================================================
  // Bev, IV: the till in the back room (rv_sala, R4)
  // ===========================================================================
  if (G.maps.rv_sala) {
    const till = (G.maps.rv_sala.markers || {}).till || [8, 3];
    pushNpc("rv_sala", { id: "tv_waiter", x: till[0], y: till[1], look: "man1", dir: "left", talk: "tv_till", cond: "rv_bev_seen" });
  }
  Object.assign(G.scripts, {
    tv_till: [
      IF("tv_copy", [say("Waiter", "Espresso is at the bar. This room is for photographs.")], [
        ...N("The waiter is at the till, the cloth still over his arm, adding up somebody's morning."),
        CH(null, [
          ["Ask about the 1979 photo", [call("tv_till_buy")]],
          ["Leave him to it", []],
        ]),
      ]),
    ],
    tv_till_buy: [
      say("Orion", "The one from 1979. B.K., Ohio. Is there a copy?"),
      say("Waiter", "There is a drawer."),
      ...N("Under the till, envelopes by year, soft at the corners. 1979 is a thin one. He finds her on the second try."),
      say("Waiter", "You know her?"),
      say("Orion", "She's sat in the same booth in Ohio for thirty years."),
      say("Waiter", "Thirty years. In one seat."),
      ...N("He thinks about this."),
      say("Waiter", "We should have kept her."),
      IF("gold>=10", [["gold", -10], ...N("Ten. He takes it without looking at it.")],
        [say("Waiter", "Keep your money. Tell her we remember the time.")]),
      ...N("He writes on the back in pencil, 16:00, and underlines it."),
      ["give", "tv_bev_photo", 1],
      set("tv_copy"),
      Q("qtv_rome", "start", "Bev's photo is on the back-room wall of a cafe in Rome: 1979, B.K. — OHIO. I bought a print from the drawer under the till. Bev is in Booth Four, at home."),
    ],
  });

  // ===========================================================================
  // Bev, VII: the morning of the flight (the Lantern, before tn_booth_7)
  // ===========================================================================
  const ln = G.maps.lantern, ent = (ln && ln.entry) || [11, 8];
  if (ln) {
    pushNpc("lantern", { id: "tv_bev_early", x: 14, y: 5, look: "woman2", dir: "left", talk: "ln_regular", pose: "sit", hour: "5-8", cond: "act==7" });
    const BEV = "act==7&has:tv_bev_photo&!tv_bev7";
    pushEvent("lantern", { x: ent[0], y: ent[1], on: "step", script: "tv_bev7_early", cond: BEV + "&hour>=5&hour<8" });
    pushEvent("lantern", { x: ent[0], y: ent[1], on: "step", script: "tv_bev7_day", cond: BEV + "&here:bev", variant: "side content; tv_bev7_early covers 05-08 every day of Act VII" });
  }
  Object.assign(G.scripts, {
    tv_bev7_early: [
      ...N("Booth Four. Bev's in it before her hour, with her coat still on."),
      call("tv_bev7"),
    ],
    tv_bev7_day: [
      ...N("Booth Four. Bev, in her seat."),
      call("tv_bev7"),
    ],
    tv_bev7: [
      ...sit("player", 13, 6, "up"),
      ...N("You put the photo on the table between the cups."),
      ["take", "tv_bev_photo", 1],
      W(900),
      ...N("She doesn't pick it up. She moves her cup so it isn't touching it."),
      say("Bev", "Where'd you get that."),
      say("Orion", "The cafe. The back room. They've got you on the wall."),
      say("Bev", "As a what."),
      say("Orion", "A warning."),
      say("Bev", "Good."),
      W(900),
      say("Bev", "The plant let a lot of us go in '78. I sat on the last check all winter, then got on a plane. I'd never been on one."),
      say("Bev", "Six weeks. I was going back. Next year, or the one after."),
      say("Bev", "Then Mother. Then the plant called me back. Then—"),
      ...N("She taps the table twice."),
      say("Bev", "I went once. Came home. Somebody keeps the booth."),
      W(900),
      IF("questdone:qar_traffic_light", [...N("She puts the photo in her purse, in with the napkin from the traffic light.")],
        [...N("She puts the photo in her purse.")]),
      set("tv_bev7"),
      Q("qtv_rome", "done", "I gave Bev the photo. She went once. Somebody keeps the booth."),
      W(900),
      IF("!tn_booth7", [
        IF("!here:gil", [["spawn", "tv_gil", "man1", ent[0], ent[1], "up", { persist: true }], ...sit("tv_gil", 12, 4, "down")]),
        IF("!here:royce", [["spawn", "tv_royce", "man2", ent[0], ent[1], "up", { persist: true }], ...sit("tv_royce", 14, 4, "down")]),
        IF("!here:gil|!here:royce", [...N("The door. Gil and Royce, together, at an hour neither of them keeps. Neither explains it.")]),
      ]),
      call("tn_booth_7"),
    ],
  });

  // ===========================================================================
  // Pie night (Act VI). tv_lantern_table: the Lantern's tiles, dressed, with the guests seated.
  // ===========================================================================
  if (ln) {
    const sitN = (id, x, y, dir, look, cond) => Object.assign({ id, x, y, look, dir, pose: "sit", talk: "tv_pie_busy" }, cond ? { cond } : {});
    G.maps.tv_lantern_table = {
      name: ln.name || "The Lantern", music: ln.music || "town", tiles: ln.tiles.slice(), entry: ent.slice(),
      markers: { entry: ent.slice(), tv_seat: [13, 6] },
      amb: { night: "diner:0.5+hum60:0.4", late: "diner:0.35+hum60:0.5", any: "diner" },
      npcs: [
        { id: "tv_p_sarah", x: 11, y: 1, look: "sarah", dir: "down", talk: "tv_pie_busy", idle: "work" },
        sitN("tv_p_bev", 14, 5, "left", "woman2"),
        sitN("tv_p_gil", 13, 4, "down", "man1"),
        sitN("tv_p_royce", 12, 4, "down", "man2"),
        sitN("tv_p_martin", 12, 3, "down", "martin", "!cy_martin_died"),
        sitN("tv_p_paulsen", 7, 3, "up", "tn_paulsen", "investigators_done"),
        sitN("tv_p_darlene", 8, 4, "down", "scientist", "tn_darlene_named"),
        sitN("tv_p_dale", 8, 6, "up", "cy_dale", "cy_dale_done"),
        sitN("tv_p_lyle", 3, 4, "down", "preacher", "tn_lyle_reply"),
        sitN("tv_p_tyler", 3, 6, "up", "tn_tyler"),
      ],
      events: [
        // L2: you walk to Booth Four, then carry the plates to the swing door
        { x: 13, y: 6, area: [12, 6, 14, 7], on: "step", script: "tv_l_sit", cond: "tv_l_in&!tv_l_plates&!tv_tg_done" },
        { x: 14, y: 1, area: [13, 1, 15, 1], on: "step", script: "tv_l_kitchen", cond: "tv_l_plates&!tv_l_sink&!tv_tg_done" },
      ],
      warps: [{ x: ent[0], y: ent[1] + 1, to: "arden", at: "lantern_out", cond: "!tv_l_in|tv_tg_done", locked: "tv_l_stay" }],
      props: [
        { x: 3, y: 5, t: "candle", lit: true }, { x: 8, y: 5, t: "candle", lit: true }, { x: 13, y: 5, t: "candle", lit: true },
        { x: 9, y: 2, t: "cake" }, { x: 10, y: 2, t: "cake" },
        { x: 12, y: 2, t: "steam", cond: "cy_martin_died" },
        { x: 19, y: 6, t: "pumpkins", cond: "holiday:thanksgiving" },
      ],
      lights: [{ id: "tv_pie_glow", x: 8, y: 5, r: 90, color: "#ffb45a" }],
    };
    G.places.tv_lantern_table = Object.assign({}, G.places.lantern || {}, { out: 0 });
    pushEvent("lantern", { x: ent[0], y: ent[1], on: "step", script: "tv_tg_mark", cond: "act==6&cy_martin_closed&!tv_tg_mark" });
    pushEvent("lantern", { x: ent[0], y: ent[1], on: "step", script: "tv_tg_start", cond: "act==6&time:night&tv_tg_ready&!tv_tg_done" });
  }

  const GUESTS = [
    IF("cy_martin_died", [...N("Martin's stool. There's a coffee in front of it, poured, still steaming. Nobody sits there.", "After a while the talk starts up again around it.")],
      [...N("Martin has turned his stool around to face the room. It took him a while.")]),
    IF("tn_darlene_named", [say("Darlene", "A night off. I'm putting that in the log.")]),
    IF("cy_dale_done", [say("Dale", "Told Marty I had plans. He called back twice to check.")]),
    IF("tn_lyle_reply", [
      ...N("Brother Lyle has both hands flat on the table, like he's holding a lid on something."),
      say("Brother Lyle", "I've been asked not to say grace."),
      say("Bev", "By me."),
    ]),
    say("Tyler", "Father K said this counts. For my hours."),
    say("Bev", "Then eat the crust."),
    IF("investigators_done", [
      IF("holiday:thanksgiving", [...N("At the counter, Investigator Paulsen, in a sweater with a turkey on it. It's the first one that's matched the month.")],
        [...N("At the counter, Investigator Paulsen, in a sweater with a moose on it.")]),
      ...N("He's brought a pie from the grocery in Harlan, still in its plastic box. Sarah takes it into the back without a word."),
      say("Paulsen", "I'm not here."),
    ]),
    IF("party:elise|party:nadia|party:cal", [...N("The others take the end of the counter. Sarah feeds them first and asks them nothing.")]),
  ];

  const GRACE = [
    IF("weather:snow", [...N("Outside, it's started to snow. Gil keeps glancing at the window, privately pleased about something.")]),
    ["pose", "tv_p_gil", "stand"],
    ...N("Gil stands up."),
    say("Gil", "I'll do it."),
    IF("holiday:thanksgiving", [say("Gil", "Lord. Thanks for the pie, and Sarah. And Peg, for the turkey, which I'm not allowed near.")],
      [say("Gil", "Lord. Thanks for the pie, and Sarah, and nobody charging for it.")]),
    say("Gil", "For Royce's knee. For the Browns, who'll get it next year."),
    say("Gil", "And for the cameras not working in the snow."),
    W(600),
    IF("cy_martin_closed", [...N("Royce puts a hand on his arm. Gently, this time.")], [...N("Royce puts a hand on his arm.")]),
    say("Gil", "...Amen."),
    IF("tn_lyle_reply", [...N("Amen, from every table. Brother Lyle's comes a second late, and it's all he says.")], [...N("Amen, from every table.")]),
    W(700),
    ...N("For a while it's forks, and the pie case humming."),
  ];

  const CALL = [
    ["sfx", "phone"],
    IF("wd:sun", [...N("In the kitchen, the phone rings. It's Sunday. Everybody in the Lantern knows what that is.")], [
      IF("holiday:thanksgiving", [...N("In the kitchen, the phone rings. Nobody calls the kitchen line on a holiday.")],
        [...N("In the kitchen, the phone rings. It's {weekday}. The kitchen line doesn't ring on a {weekday}.")]),
    ]),
    ["move", "tv_p_sarah", "to:14,1", { speed: "run" }],
    ["npc", "tv_p_sarah", "hide"],
    ...N("Sarah's through the swing door before the second ring."),
    ...N("Royce puts his fork down and lines it up with the edge of the plate."),
    W(900),
    say("Bev", "Make yourself useful. Plates."),
    ["gesture", "player", "carry"],
  ];
  // L2: the plates are carried. The scene goes on through the swing door (tv_l_kitchen).
  const KITCHEN = [
    ["warp", "ta_lantern_back", 8, 7],
    ["spawn", "tv_ksarah", "sarah", "sarah_table", "left", { pose: "sit", gesture: "phone" }],
    ...N("The phone cord runs from the wall all the way across the kitchen to Sarah's table, pulled straight. She has the postcard in her other hand. The gray ship. SAN DIEGO."),
    say("Sarah", "...No, I'm sitting down. I do sit."),
    IF("wd:sun", [say("Sarah", "You're late. You forgot the three hours again.")], [
      IF("holiday:thanksgiving", [say("Sarah", "They let you call on a holiday? ...Well, you tell them thank you. From me.")],
        [say("Sarah", "It's {weekday}, hon. ...No. No, it's all right. It all runs together out there. I know.")]),
    ]),
    say("Sarah", "Is it rough? ...You'd say so if it was rough."),
    W(900),
    say("Sarah", "Are you eating? ...Then eat it anyway."),
    ...N("She sees you in the doorway. She points at the sink without stopping, and turns her chair a little toward the wall."),
    ["gesture", "tv_ksarah", "point"],
    ["gesture", "player", null],
    ...N("You put the plates in the sink, quietly, and go back out."),
    ["warp", "tv_lantern_table", 14, 1],
    ...sit("player", 13, 6, "up"),
    W(900),
    ...N("Nobody has eaten anything since."),
    W(900),
    ["spawn", "tv_sarah2", "sarah", 14, 1, "down"],
    ["move", "tv_sarah2", "to:11,4", { face: "down" }],
    ["face", "tv_p_royce", "left"], ["face", "tv_p_gil", "left"], ["face", "tv_p_darlene", "right"], ["face", "tv_p_dale", "right"], ["face", "player", "left"],
    ...N("The swing door. Sarah, retying her apron. Every table looks at her."),
    say("Sarah", "He's fine. He's on a ship."),
    W(900),
    ["gesture", "tv_sarah2", "hold:cup"],
    ...N("She picks up the pot and starts at Gil's end."),
    W(1200),
  ];

  Object.assign(G.scripts, {
    tv_tg_mark: [["tv_mark"], set("tv_tg_mark")],
    tv_pie_busy: [...N("Not now. There's pie.")],
    tv_tg_start: [
      IF("holiday:thanksgiving", [["card", "Thanksgiving."]], [["card", "Pie night."]]),
      ["npc", "tv_p_sarah", "show"],
      ["followers", false],
      ["warp", "tv_lantern_table", ent[0], ent[1]],
      IF("holiday:thanksgiving", [
        ...N("Every booth is full. Chairs from the back are pulled up to the ends of the tables. Peg has left a turkey under foil with a note on it: DON'T LET GIL CARVE."),
        ...N("Somebody taped the parade. It's on a TV at the end of the counter with the sound off, and the balloons go by all night."),
      ], [...N("Every booth is full, which never happens at night. Chairs from the back are pulled up to the ends of the tables. There's pie on every one of them, and nothing else.")]),
      say("Sarah", "You're on the list."),
      say("Orion", "There's a list?"),
      say("Sarah", "There is now. Booth Four."),
      CH(null, [
        ["Sit down", [call("tv_tg_main")]],
        ["I can't stay", [
          say("Sarah", "Then come back. It's pie night till the pie's gone."),
          ["followers", true],
          ["warp", "arden", "lantern_out"],
        ]],
      ]),
    ],
    tv_tg_main: [
      ...GUESTS,
      set("tv_l_in"),
      ["note", "Booth Four. Bev's in it."],
    ],
    tv_l_sit: [
      ...sit("player", 13, 6, "up"),
      ...N("Bev moves her purse so you can sit. Bev has never moved her purse."),
      W(700),
      ...GRACE,
      W(900),
      ...CALL,
      set("tv_l_plates"),
      ["pose", "player", "stand"],
      ["note", "Plates, to the kitchen. The swing door behind the counter."],
    ],
    tv_l_stay: [IF("tv_l_plates", [say("Bev", "Kitchen's the other way.")], [say("Bev", "Booth Four. Sit down.")]), ["move", "player", "U"]],
    tv_l_kitchen: [
      set("tv_l_sink"),   // the way back in lands on the swing door's own tile
      ...KITCHEN,
      ...N("Later, the chairs go back where they came from. Bev takes two slices home in a napkin. Nobody asks for a check, and Sarah doesn't bring one."),
      set("tv_tg_done"),
      ["followers", true],
      ["warp", "arden", "lantern_out"],
    ],
  });

  // ===========================================================================
  // Barks (Act VI, while pie night is waiting)
  // ===========================================================================
  Object.assign(G.barks, {
    tv_pie_sarah: { who: "sarah", map: "lantern", act: 6, cond: "tv_tg_ready&!tv_tg_done", prio: 2, lines: ["Pie night. Nine.", "Nowhere to be? Nine o'clock."] },
    tv_pie_peg: { who: "pp_peg", map: "lantern", act: 6, cond: "tv_tg_ready&!tv_tg_done", prio: 2, lines: ["Pie night's nine. Sarah's idea."] },
    tv_tg_peg: { who: "pp_peg", map: "lantern", act: 6, holiday: "thanksgiving", cond: "tv_tg_ready&!tv_tg_done", prio: 4, lines: ["Turkey's mine. Pie's hers. Nine."] },
  });
})(window.GAME);

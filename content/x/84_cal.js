// ORION Retro expansion, A4: Cal, "Ask Me About 1947" (content/x/84_cal.js). Prefix cr_.
// Design: Design/EXPANSION.md §4.1 (Cal), §4.4 L28, §4.5 (the ship postcard), §5; STORY-BIBLE §1.2, §3 (C2, C10).
//
// CHAPTERS
//  1. III, dw_yard (the Navy Yard museum, open 10-17 daily). Window: act 3-6 while the footlocker is untouched
//     (!quest:qco_footlocker & !cy_cal_loyal), Cal in the party. Trigger: the first step off the door tile
//     (12,12 / 14,12 / 13,11). Cal walks to the polar case; the player follows him round four stations (case,
//     photo wall, postcard rack, the bench that faces the door), talking to him at each. Plants the footlocker
//     (sets cy_fl_seed, see FLAGS) and buys the postcard (cr_postcard). Getting there: dw_ride_yard (R3).
//  2. VI, cc_harlan_library (Mon-Sat 9-18, the door is shut otherwise). Window: act 6, or act 7 before the ship.
//     Trigger: the step through the local-history door (13,7), Cal in the party. L28, "Condition: annotated."
//     Hints in VI: 41 boxes by the wall at Arden Service (props + act event 1,5/1,6) and a Cal party talk.
//  3. VII, ss_ship. Cal in the party. The first time you use your bunk (ss_ship_below 21,7) an event of mine
//     placed FIRST on that tile lets you sleep to day three (the bosun's flat hour); Cal's bunk is empty
//     (ss_sh_cal hidden) and he's at the north rail, 9,2 (not R5's cal_rail 9,10: rows 9-12 sit under the dialogue box on
//     this 13-row map, so the scene would be invisible; 9,2 shows him against the water). Talking to him plays the scene; Quiroga comes
//     down from the bridge. Back at the bunk, R5's ss_turn_in runs unchanged and plays the canon Drake card.
//     If Cal isn't in the party, ss_turn_in runs exactly as before. C10 is not touched: no photo, no shirt
//     pocket, no "most beautiful nothing".
//  Payoff on arden: an event put FIRST on the letter board (7,18) shows the postcard taped in the glass in V-VI
//  (an empty square in VII), then calls 30_county's cy_marquee unchanged.
//
// QUESTS none. Chapters 1 and 2 keep real opening hours (the museum 10-17, the library Mon-Sat 9-18), so they can't
//  be finished in the simulator's 07:00 Monday run; they are declared time-windowed side chapters with no quest,
//  each with a window that recurs daily across one or more acts. Chapter 3 keeps no hours.
// FLAGS set here: cr_* only, plus cy_fl_seed (30_county's footlocker seed) when chapter 1 plants the footlocker,
//  so sv_cal and cy_footlocker_start ("I told you about it") don't introduce it a second time.
//  Read: party:cal, cal_dismissed, cy_fl_seed, cy_cal_loyal, quest:qco_footlocker, questdone:qss_reckoning,
//  ss_crossed, south_on_foot, here:dw_docent.
// ITEMS cr_catalog_card (key). PUSHES (helpers only): dw_yard (3 step events, 4 npcs), cc_harlan_library (step,
//  props, one act event), arden_service (props, 2 act events), arden (1 act event, front), ss_ship (1 npc),
//  ss_ship_below (2 act events, front). Hook: mapLoad keeps the party out of the caterpillar while Cal is
//  walking the museum on his own, and puts it back if you leave mid-chapter.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "talks", "hooks"]) G[k] = G[k] || {};
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);

  const say = (who, t) => ["say", who, t];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (prompt, opts) => ["choice", prompt, opts];
  const set = (f) => ["set", f];
  const W = (ms) => ["wait", ms || 900];
  const call = (s) => ["call", s];
  const sc = (o) => Object.assign(G.scripts, o);

  function addNpc(mapId, n) { const m = G.maps[mapId]; if (m) (m.npcs = m.npcs || []).push(n); }
  function addEvent(mapId, e) { const m = G.maps[mapId]; if (m) (m.events = m.events || []).push(e); }
  function frontEvent(mapId, e) { const m = G.maps[mapId]; if (m) (m.events = m.events || []).unshift(e); } // runs before the tile's own act event
  function addProp(mapId, p) { const m = G.maps[mapId]; if (m) (m.props = m.props || []).push(p); }

  G.items.cr_catalog_card = { name: "Catalog Card", kind: "key",
    desc: "A carbon from the Harlan Public Library: Rourke, C. Collection. 44 boxes. Condition: annotated. It proves the county has them." };

  // ===========================================================================
  // Chapter 1: the Navy Yard museum (Act III)
  // ===========================================================================
  const YARD = "party:cal&act>=3&act<=6&!quest:qco_footlocker&!cy_cal_loyal";
  for (const [x, y] of [[12, 12], [14, 12], [13, 11]]) addEvent("dw_yard", { x, y, on: "step", script: "cr_y_in", cond: YARD + "&!cr_y_on" });
  addNpc("dw_yard", { id: "cr_y_cal_a", x: 4, y: 4, look: "cal", dir: "up", talk: "cr_y_t1", cond: "cr_y_at&!cr_y_1&!cr_y_done" });
  addNpc("dw_yard", { id: "cr_y_cal_b", x: 5, y: 2, look: "cal", dir: "up", talk: "cr_y_t2", cond: "cr_y_1&!cr_y_2&!cr_y_done" });
  addNpc("dw_yard", { id: "cr_y_cal_c", x: 23, y: 11, look: "cal", dir: "up", talk: "cr_y_t3", cond: "cr_y_2&!cr_y_3&!cr_y_done" });
  addNpc("dw_yard", { id: "cr_y_cal_d", x: 13, y: 11, look: "cal", dir: "down", talk: "cr_y_t4", pose: "sit", nudge: [0, -6], cond: "cr_y_3&!cr_y_done" });

  // the party stays out of the caterpillar while Cal walks the hall alone; leaving mid-chapter puts it back
  on("mapLoad", (X, id) => { const f = X.S.flags || {}; if (f.cr_y_on && !f.cr_y_done) X.S.noFollow = id === "dw_yard"; });

  sc({
    cr_y_in: [
      set("cr_y_on"), ["followers", false],
      ["spawn", "cr_ywalk", "cal", 13, 12, "up"],
      ...N("Cal stops two steps inside the door. At the far end of the hall, under glass, there's a Navy parka with a fur hood, and he looks at it like somebody across a room he's not sure he knows."),
      IF("cal_dismissed", [say("Cal", "Go look at the boat or something. I'll be a while.")], [say("Cal", "Give me a minute. Maybe a couple.")]),
      ["move", "cr_ywalk", "to:cr_case", { speed: "slow", face: "up" }],
      set("cr_y_at"), ["despawn", "cr_ywalk"],
    ],
    cr_y_t1: [
      ...N("Cal is reading the card under the parka. When he gets to the end he starts it again from the top."),
      say("Cal", "Deep Freeze. That's his. Fifty-five on, every summer down there, the Navy ran it."),
      say("Cal", "Highjump was before. Forty-six, forty-seven, Byrd, four thousand men, the whole—"),
      ...N("He stops."),
      say("Cal", "That one's in the dead pile."),
      ...N("He moves down the glass to the cruise book, open at the Christmas page."),
      IF("cy_fl_seed", [
        say("Cal", "Dad's got one of these. Sixty-three. It's in the footlocker."),
        say("Orion", "The one in the unit."),
        say("Cal", "The one in the unit."),
      ], [
        set("cy_fl_seed"),
        say("Cal", "Dad had one of these. A cruise book, from his ship. Sixty-three."),
        say("Cal", "It's in his footlocker. It's been in my storage unit out on County Road 19 since the funeral."),
        say("Orion", "What else is in it?"),
        say("Cal", "Don't know. Never opened it."),
        W(700),
        say("Cal", "Lot of boxes in that unit I never opened."),
      ]),
      ["move", "cr_y_cal_a", "to:cr_photos", { face: "up" }],
      set("cr_y_1"),
    ],
    cr_y_t2: [
      ...N("The photo wall. Cal reads the typed name under every snapshot. Where a card just says A FRIEND OF DAD'S, he looks at the face a while longer."),
      ...N("Cal goes along the wall a card at a time, then back the other way, slower."),
      say("Cal", "He's not up here. I didn't think he'd be. I looked anyway."),
      say("Cal", "Not one card on this wall says anything about lights. I checked that first."),
      ...N("He reads the card in front of him."),
      say("Cal", "'Mail plane, McMurdo, 1961.' There you go. Mail."),
      ["move", "cr_y_cal_b", "to:cr_shop", { face: "up" }],
      set("cr_y_2"),
    ],
    cr_y_t3: [
      ...N("Cal is at the postcard rack, going through the gray ships one at a time, as if one of them is going to be different."),
      say("Cal", "This one."),
      IF("here:dw_docent", [
        say("Dorsey", "Fifty cents. They're all that one."),
        say("Cal", "This one, though."),
        ...N("Dorsey takes his two quarters and doesn't argue."),
      ], [...N("He leaves two quarters on the counter by the register, squared up together.")]),
      ...N("A gray ship under way, seen from the air, white water off the bow."),
      say("Cal", "Not his. Same kind. Gray, pointy end, going somewhere cold."),
      say("Cal", "Board out front could use something besides wiper blades."),
      ...N("He puts it inside his jacket, flat, the way you'd carry a ticket."),
      set("cr_postcard"),
      ["move", "cr_y_cal_c", "to:cr_bench", { face: "down" }],
      set("cr_y_3"),
    ],
    cr_y_t4: [
      ["bars", true],
      ["pose", "player", "sit", { at: [14, 11], face: "down", nudge: [0, -6] }],
      W(1400),
      ...N("Cal is on the bench that faces the door. You sit down next to him."),
      say("Cal", "He couldn't sit with his back to a door."),
      say("Cal", "Restaurants, he'd swap with Mom. Church, back pew, the end of it. Thanksgiving we ate in the kitchen because the dining room had the—"),
      ...N("He stops."),
      CH(null, [
        ["\"Why?\"", [say("Cal", "Never asked him.")]],
        ["(Say nothing)", []],
      ]),
      W(900),
      ...N("The door opens for a man pushing a stroller. Cal watches him all the way in, and all the way past."),
      say("Cal", "Good bench."),
      ["followers", true], set("cr_y_done"),
      ["bars", false],
    ],
  });

  // the postcard on the letter board (V-VI), then gone south with him (VII)
  frontEvent("arden", { x: 7, y: 18, on: "act", script: "cr_mq", cond: "cr_postcard&act>=5" });
  sc({
    cr_mq: [
      IF("act>=7", [...N("In the bottom corner of the glass there's a clean square in the grime where a postcard was.")], [
        IF("!cr_mq_card", [set("cr_mq_card"),
          ...N("Taped inside the glass of the letter board, bottom corner: a postcard of a gray ship under way, white water off the bow. Fifty cents, Navy Yard.")],
        [...N("The gray ship, still taped in the corner of the glass.")]),
      ]),
      call("cy_marquee"),
    ],
  });

  // ===========================================================================
  // Chapter 2: the Harlan County library (Act VI)
  // ===========================================================================
  const LIB = "party:cal&act>=6&!cr_lib_done&!cr_l_lid&!ss_crossed&!south_on_foot";
  addEvent("cc_harlan_library", { x: 13, y: 7, on: "step", script: "cr_lib", cond: LIB });
  addProp("cc_harlan_library", { x: 12, y: 6, t: "boxes", cond: "cr_lib_done" });
  addEvent("cc_harlan_library", { x: 12, y: 6, on: "act", script: "cr_lib_box", cond: "cr_lib_done" });
  // L2: box thirty-eight, from the stack the scene puts by the table (12,5 / 11,5 / 12,6)
  if (G.maps.cc_harlan_library) G.maps.cc_harlan_library.events.unshift(
    ...[[12, 5], [11, 5], [12, 6]].map(([x, y]) => ({ x, y, on: "act", script: "cr_l_box38", cond: "cr_l_38&!cr_lib_done" })),
    ...[[12, 5], [11, 5], [12, 6]].map(([x, y]) => ({ x, y, on: "act", script: "cr_l_read", cond: "cr_l_lid&!cr_l_38&!cr_lib_done" })));
  // leaving the building in the middle of it: the scene's Cal doesn't keep, so it starts again at the door
  on("mapLoad", (X, id) => { const S = X && X.S, f = S && S.flags; if (id === "cc_harlan_library" && f && f.cr_l_lid && !f.cr_lib_done) { delete f.cr_l_lid; delete f.cr_l_38; S.noFollow = false; } });
  // the hint at the shop
  addProp("arden_service", { x: 1, y: 5, t: "boxes", cond: "act==6&!cr_lib_done" });
  addProp("arden_service", { x: 1, y: 6, t: "boxes", cond: "act==6&!cr_lib_done" });
  for (const y of [5, 6]) addEvent("arden_service", { x: 1, y, on: "act", script: "cr_sv_boxes", cond: "act==6&!cr_lib_done" });

  sc({
    cr_sv_boxes: [
      ...N("Banker's boxes, stacked to your chest along the wall. On every lid, in Cal's capitals, PAMPHLETS and a span of years. The top one has a sticky note: HARLAN LIB. MON-SAT 9-6. ASK FOR EBERT."),
      IF("party:cal", [say("Cal", "Library in Harlan's taking them. Don't ask me why. I didn't ask her why, I was scared she'd change her mind.")]),
    ],
    cr_lib: [
      ["followers", false],
      ["card", "Forty-four banker's boxes.\nTwo trips in your back seat, and Mrs. Ebert's hand truck from the loading door."],
      // L2: played in three parts, so the staging persists until you leave the building
      ["spawn", "cr_lcal", "cal", "cr_table", "up", { persist: true }],
      ["prop", 12, 6, "boxes", { persist: true }], ["prop", 12, 5, "boxes", { persist: true }], ["prop", 11, 5, "box", { persist: true }],
      ["pose", "player", "stand", { at: [13, 5], face: "up" }],
      ["bars", true],
      say("Mrs. Ebert", "Rourke. Forty-four boxes. Tell me what I'm signing for."),
      say("Cal", "Pamphlets, mostly. Newsletters. Printouts. Some tapes. There's a guy in Wichita sent me a newsletter every month for eleven years about how the Great Lakes are actually—"),
      ...N("He stops."),
      say("Cal", "Thirty years of it. The shop ones. Unit 19 is another conversation."),
      say("Mrs. Ebert", "Is it accurate?"),
      say("Cal", "No."),
      W(700),
      say("Cal", "Hardly any of it."),
      say("Mrs. Ebert", "Then why would I keep it?"),
      ...N("Cal looks at the boxes for a while. Then he takes a marker out of his shirt pocket, pulls the cap off with his teeth, and writes on the lid of the top box."),
      ["gesture", "cr_lcal", "write", { hold: 1800 }],
      set("cr_l_lid"), ["bars", false],
      ["note", "The lid of the top box. Read what he wrote."],
    ],
    // L2 split: you read the lid yourself, then (cr_l_box38) dig out box thirty-eight
    cr_l_read: [
      ["bars", true],
      ...N("THESE ARE WRONG. KEEP THEM ANYWAY. SO PEOPLE CAN SEE HOW."),
      say("Mrs. Ebert", "That's a marker."),
      say("Cal", "...Yeah."),
      say("Mrs. Ebert", "In my room."),
      ...N("She reads the lid again, slower, with one finger under the words."),
      say("Mrs. Ebert", "That's a better finding aid than most of what comes through that door."),
      ...N("She takes a card from the drawer, rolls it into the typewriter at the end of the table, and types without looking at the keys."),
      say("Mrs. Ebert", "Rourke, C. Collection. Forty-four boxes. Condition..."),
      ...N("She looks at the lid."),
      say("Mrs. Ebert", "Annotated."),
      say("Cal", "Annotated."),
      say("Cal", "Box thirty-eight's survey memos and procurement. Put that one up front."),
      set("cr_l_38"), ["bars", false],
      ["note", "Box thirty-eight, somewhere in the stack by the table."],
    ],
    // L2 split: you dig box thirty-eight out of the stack yourself
    cr_l_box38: [
      ["bars", true],
      ...N("Box thirty-eight is third from the bottom. SURVEY MEMOS. PROCUREMENT. You work it out of the stack and set it at the front of the table."),
      say("Mrs. Ebert", "The boring ones go up front. Nobody steals them."),
      ...N("She makes a carbon of the card and holds it out. Cal looks at it and passes it straight to you."),
      say("Cal", "You keep it. I lose things."),
      ["give", "cr_catalog_card", 1], ["sfx", "item"],
      ...N("Mrs. Ebert tips the first box onto the hand truck and wheels it off into the stacks."),
      ["prop", 12, 6, null], ["gesture", "cc_ebert", "carry:box"],
      ["move", "cc_ebert", "to:19,6", { speed: "slow", face: "right" }],
      ...N("Cal watches it go round the end of the shelf. He doesn't follow it."),
      say("Cal", "Okay. Lunch."),
      set("cr_lib_done"), ["followers", true],
      ["bars", false],
    ],
    cr_lib_box: [
      ...N("Box one of the Rourke, C. Collection, out on the floor by the table where people can read the lid: THESE ARE WRONG. KEEP THEM ANYWAY. SO PEOPLE CAN SEE HOW.",
        "A card taped beside it, in pencil: BOXES 2-44 ON REQUEST. PENCIL ONLY."),
    ],
  });

  // ===========================================================================
  // Chapter 3: the Crossing (Act VII)
  // ===========================================================================
  frontEvent("ss_ship_below", { x: 21, y: 7, on: "act", script: "cr_s_bunk2", cond: "party:cal&cr_s_woke&!cr_s_done" });
  frontEvent("ss_ship_below", { x: 21, y: 7, on: "act", script: "cr_s_bunk", cond: "party:cal&!cr_s_woke&!ss_crossed" });
  addNpc("ss_ship", { id: "cr_s_cal", x: 9, y: 2, look: "cal", dir: "up", talk: "cr_s_cal", cond: "cr_s_woke&party:cal" });

  sc({
    cr_s_bunk: [
      CH("Your bunk. Lie down for a while?", [
        ["Lie down", [
          ...N("You lie down in your clothes with a lifejacket jammed under the edge of the mattress. The ship climbs, hangs, drops. You stop counting."),
          ["card", "Day three."],
          set("cr_s_woke"), ["npc", "ss_sh_cal", "hide"],
          ...N("You wake because nothing is moving. The engine is still going. The ship isn't, much."),
          ...N("Across the cabin Cal's bunk is made, tight, the reading light off. His jacket's gone from the hook."),
        ]],
        ["Not yet", []],
      ]),
    ],
    cr_s_bunk2: [
      ...N("Cal's bunk is still empty, and his jacket's still gone from the hook."),
      call("ss_turn_in"),
    ],
    cr_s_cal: [IF("cr_s_done", [say("Cal", "I'm good here a while. Bottom bunk's mine, remember.")], [call("cr_s_scene")])],
    cr_s_scene: [
      ["bars", true],
      ["move", "ss_quiroga", "to:15,3", { wait: false, face: "up" }],
      ["move", "player", "to:10,2", { face: "up" }],
      ...N("Cal has both forearms on the rail. The wind hasn't let up, but the sea has: a long low swell with no white on it, and the ship rides it like a car on a county road."),
      IF("sun:night", [...N("The deck lights reach a few yards past the rail. After that the water is only a sound.")],
        [...N("Gray water under gray cloud, all the way out.")]),
      IF("cr_postcard", [
        ...N("He has the postcard from the Navy Yard in one hand. There's still tape on the corners from the letter board."),
        say("Cal", "Took it down before we left. Board says GONE SOUTH. Doesn't need a picture."),
      ]),
      say("Cal", "Sixty-three. His ship came down the other side, out of New Zealand. Doesn't matter."),
      say("Cal", "Same water."),
      IF("questdone:qss_reckoning", [...N("The current runs east all the way round. Quiroga said so, and you wrote it in her log. You could argue the point. You don't.")]),
      IF("cy_cal_loyal", [
        ...N("He takes a letter out of the inside pocket of his jacket: pencil, folded in thirds, the folds gone soft as cloth. He reads it out loud, but not to you."),
        say("Cal", "'Ellie. Flat today. First time since Tuesday I could hold a pencil. Played hearts with the Ohio fella again. He says he doesn't cheat, he counts. Lost two dollars. Tell your brother the seal says hello.'"),
        W(900),
        ...N("He folds it back along the same thirds."),
        say("Cal", "Six bucks to the same guy. You'd think after the first four he'd—"),
        ...N("He stops."),
      ], [
        say("Cal", "Got a footlocker of his in a unit on County Road 19. Never opened it. Never asked him which way the boat went, either."),
        ...N("He rubs at a bloom of rust on the rail with his thumb."),
      ]),
      ["move", "ss_quiroga", "to:8,2", { face: "right" }],
      ...N("Quiroga, the second mate, has been out by the lockers with a mug she isn't drinking from. She comes aft and stops a few feet off."),
      say("Quiroga", "Mr. Rourke. You're all right?"),
      say("Cal", "Seasick."),
      ...N("Quiroga looks at the sea, which hasn't been this flat in three days. Then at him."),
      say("Quiroga", "There's soup in the mess. Stay where the lights are."),
      ["move", "ss_quiroga", "to:mate", { wait: false, face: "down" }],
      W(900),
      ...N("Cal stays at the rail. The ship lifts on the swell and sets down again, and his hands don't move."),
      set("cr_s_done"),
      ["bars", false],
    ],
  });

  // ===========================================================================
  // Party talks (hints only; never a story flag)
  // ===========================================================================
  G.talks.cr_tk_yard = { who: ["cal"], map: ["dc_city", "dw_metro"], act: "3-6", cond: "!cr_y_done&!cy_cal_loyal&!quest:qco_footlocker", prio: 1, lines: [
    ["Cal", "Navy Yard's three stops on the green line. There's a museum down there. Polar stuff. Deep Freeze."],
    ["Orion", "Your dad's."],
    ["Cal", "Ten to five, every day. I looked it up. Twice. Not that I'm going."],
  ] };
  G.talks.cr_tk_lib = { who: ["cal"], map: ["arden", "arden_service", "cc_harlan"], act: 6, cond: "!cr_lib_done", prio: 1, lines: [
    ["Cal", "The library in Harlan's got a local-history room. I'm giving them the pamphlets."],
    ["Orion", "All of them?"],
    ["Cal", "The shop ones. Forty-four boxes. Lady's in Monday to Saturday, nine to six. I called twice. She said once was plenty."],
  ] };
})(window.GAME);

// ORION Retro expansion, X6: "Act VI, any day" (content/x/76_act6.js). Prefix x6_ (scripts, flags, items, people,
// barks, talks, quests qx6_). Design: Design/EXPANSION.md §4.6 (Act VI plays short), §5; STORY-BIBLE §1.2, §3;
// Design/audit/SPINE.md (Act VI: "Losing the Thread").
//
// THE IDEA. Orion lives in the Lantern's back booth sorting the Drop. The house on Maple keeps going without him,
// and other people have been keeping it. Nothing here is plot: a smoke alarm, a gutter, two cans, a baby in a car seat.
// Every thread is open on any real day, with morning, evening and night people.
//
// CHAPTERS
//   1  "Thursday Out, Friday In" (quest qx6_cans), the long one, 20-30 min. Act VI start, finishable in VI-VII.
//      Beginning: the Mercer cans (arden 11,30-31 beside the house; 9,33-10,33 at the curb from Thu 04:00 to Fri 04:00,
//        drawn here). Somebody has been taking them out and in. Not Orion.
//      Middle: clues (each sets x6_c_* and adds to count:x6_clue), any order:
//        Leah: the entry steps inside the house (mercer_house 10-12,9), any hour, not after the convergence in VI.
//        Mrs. Hale: wheels at four. On Maple 7-17 (unshifted steps on her ring, arden 11-13,32-34 and 12,31, or the cans
//          themselves), or in her front room 17-20 (ta_hale_house steps round her chair).
//        Ruth: Main Street, Mon-Sat 7-15 (unshifted steps on her four sides, arden 33,21-23 / 32,22 / 34,22).
//        Lonnie (Arden Service, 21-7) names Dwight outright (x6_named).
//      The Lantern counter (steps 10,3 / 10,4 / 9,4 / 8,4), Sarah 20-10 or Peg 10-20, names Dwight once two clues are in,
//        and tells of the recycling (x6_bags). Then: pay for four Fridays of his eggs (x6_paid), or catch him.
//      Dwight in person (pp_dwight, 14_people): the pumps 3-4, Maple 4-5, the Lantern 5-7. "I don't read them. I throw them."
//      End: home. Leah picked up the recycling herself and never said. The calendar by the phone: CANS, O, then L.
//      Coda: the cans after (a rubber band on the handle on Thursdays; Dwight's note if he was paid, not met).
//      07:00 Monday path: the cans (Mrs. Hale is beside them, 7-17) -> Leah -> the Lantern (Sarah till 10) -> pay -> Leah.
//        In a storm Hale is in; Ruth (Mon-Sat 7-15) is the second clue instead.
//   2  "Low Battery" (quest qx6_chirp), 10-12 min. The house, Act VI once he has been out and come back (x6_out, a
//      silent step put first on the Mercer front step, arden 7,33), before the convergence. A chirp every forty seconds; the hall alarm is in the oven (act from 2,8, in front of the stove); the real one is
//      over the study door (step 18,4); a nine-volt on the garage shelf (ta_mercer_yard 16-17,4, unshifted); the date on
//      the back of all three. Any hour. 07:00 Monday: all of it, Leah is home all of Act VI.
//   3  Booth two, again (no quest). Danny Lusk (person x6_danny, X2's Danny) with Nell in a car seat, the Lantern 7-8
//      and 18-19 every day of Act VI. Reads x2_danny_done / x2_done when X2 is played; plays as a stranger otherwise.
//   4  The gutter (no quest). The back of the Mercer house (ta_mercer_yard 8,4), the sag 14_people's bark has been on
//      about ("Your gutters, Orion. I'm only saying."). Mrs. Hale lends the stepladder and holds it (Maple 7-17,
//      not in storms). Acts VI-VII. Missable flavour: it needs her out on Maple.
//   5  The can at the Tap (no quest). ta_bar entry, Mo's hours (16-2), Act VI before the convergence. Mo's MERCER. LEGAL.
//      coffee can from the sedan week; whoever is in that night owns up to a bit of it (Dennis Fri, Ski Sun, Lonnie
//      Mon, Ed Tue, Rita Sun). Buy a round or leave it as a fund. Missable flavour.
//   Talks: Cal and Nadia on wheels at four, Elise counting the chirp, Nadia on the man with no opinion. Barks: Danny,
//      Dwight on Maple after, Mrs. Hale after the gutter.
// FIGHTS none. No dungeon. No new maps.
// QUESTS qx6_cans, qx6_chirp. Both complete at Mon 07:00, and at the January, April, July and October Monday pins.
// FLAGS set here: x6_* only. Read: has:southern_convergence (arden.js); x2_danny_done, x2_done (72_act2);
//   tn_wreath_down (20_town); ta_mower_done (22_arden_more); here:hale, here:ruth, here:pp_lonnie, here:pp_dwight,
//   here:sarah, here:pp_peg (people from 14_people).
// PUSHES (add-only): arden 4 act events (cans), 10 step events (Maple sidewalk) via the helper; 13 step events unshifted
//   (Mrs. Hale's and Ruth's rings, the Mercer front step, narrow conds, Act VI only, so 20_town's walk-ons run as before otherwise).
//   mercer_house 8 step events, 1 act event (in front of the stove). ta_mercer_yard 1 act event, 2 unshifted on the garage
//   door. ta_hale_house 5 steps. lantern 4 steps, 1 act event. arden_service 6 steps. ta_bar 1 step. Drawing: draw:sprites hooks for
//   the cans (arden) and Nell's car seat (lantern, while Danny is in).
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "talks", "hooks"]) G[k] = G[k] || {};
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);

  // ===========================================================================
  // Helpers (the shared add-only set, plus exact placement put first on a tile that already has a walk-on)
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
  // first on its tile: wins while its (narrow) cond holds; otherwise the tile's own event runs as before
  function firstEvent(mapId, e) {
    const m = G.maps[mapId]; if (!m) return; const ch = (m.tiles[e.y] || "")[e.x];
    if (ch == null || (e.on === "step" && solid(ch))) throw new Error(`x6: bad tile ${mapId} ${e.x},${e.y}`);
    (m.events = m.events || []).unshift(Object.assign({}, e));
  }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (p, opts) => ["choice", p, opts];
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const take = (i, n) => ["take", i, n || 1];
  const W = (ms) => ["wait", ms];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const note = (t) => ["note", t];
  const CLUE = (f) => [set(f), ["counter", "x6_clue"]];
  // whoever has the Lantern counter: Sarah 20-10, Peg 10-20
  const CTR = (sarah, peg) => IF("here:sarah", sarah, peg);
  // the cans are at the curb from Thursday 04:00 (Dwight puts them out) to Friday 04:00 (he brings them in)
  const CURB = (a, b) => IF("wd:thu&hour>=4", a, [IF("wd:fri&hour<4", a, b)]);
  const CANS = "quest:qx6_cans&!questdone:qx6_cans";
  const CHIRP = "quest:qx6_chirp&!questdone:qx6_chirp";

  // ===========================================================================
  // People, items, quests
  // ===========================================================================
  if (!G.looks.x6_danny) G.looks.x6_danny = (G.looks.x2_danny) || { hair: "#6a4a2e", skin: "#eec39e", shirt: "#3d5c3a", pants: "#2e3446", style: "cap" };
  if (!G.portraits.Danny) G.portraits.Danny = "x6_danny";
  // Danny Lusk, a month on: Nell's first time out. Booth two, the hours he kept in Act II.
  G.people.x6_danny = { name: "Danny", look: "x6_danny", talk: "x6_danny_talk", sched: [
    { act: 6, hour: "7-8", map: "lantern", at: [10, 5], pose: "sit", face: "left", nudge: [-6, 0] },
    { act: 6, hour: "18-19", map: "lantern", at: [10, 5], pose: "sit", face: "left", nudge: [-6, 0] },
  ] };
  Object.assign(G.barks, {
    x6_danny: { who: "x6_danny", map: "lantern", r: 3, lines: ["Don't wake her.", "No decaf. Nobody here to check.", "She likes the fan."] },
    x6_dwight: { who: "pp_dwight", map: "arden", act: "6-", cond: "x6_dwight", prio: 1, lines: ["Thursday out.", "Friday in."] },
    x6_hale: { who: "hale", map: "arden", act: "6-", cond: "x6_gutter_done", prio: 2, lines: ["Three screws. Gene used two."] },
  });
  Object.assign(G.items, {
    x6_nine_volt: { name: "Nine-Volt Battery", kind: "key", desc: "The last one from a two-pack on the garage shelf. The box says SMOKE ALARMS. BUY MORE, in your handwriting." },
  });
  Object.assign(G.quests, {
    qx6_cans: { name: "Thursday Out, Friday In", region: "Arden", giver: "The cans", desc: "Somebody has been taking the Mercers' cans out to the curb and bringing them back in. It isn't you.", reward: "A Thursday" },
    qx6_chirp: { name: "Low Battery", region: "Arden", giver: "Leah", desc: "A smoke alarm somewhere in the house wants a battery. It isn't the one in the oven.", reward: "A date on the back" },
  });

  // ===========================================================================
  // CHAPTER 1: Thursday Out, Friday In
  // ===========================================================================
  for (const [x, y] of [[11, 30], [11, 31]]) addEvent("arden", { x, y, on: "act", script: "x6_side" });
  for (const [x, y] of [[9, 33], [10, 33]]) addEvent("arden", { x, y, on: "act", script: "x6_curb", variant: "the cans stand here Thu 04:00 to Fri 04:00; beside the house the rest of the week" });
  // Mrs. Hale's ring on Maple (20_town's tn_hale_walk tiles; it has nothing for Act VI) and the free tile behind her
  const HALE_RING = [[11, 32], [11, 33], [12, 33], [13, 33], [11, 34], [12, 34], [13, 34], [12, 31]];
  for (const [x, y] of HALE_RING) {
    firstEvent("arden", { x, y, on: "step", script: "x6_hale_m", cond: "act==6&" + CANS + "&!x6_c_hale&here:hale" });
    firstEvent("arden", { x, y, on: "step", script: "x6_ladder", cond: "act>=6&x6_gutter_seen&!x6_gutter_done&here:hale", variant: "flavour; Mrs. Hale lends the ladder while she is out on Maple (7-17)" });
  }
  // Ruth's four sides on Main (20_town's tn_ruth tiles; nothing there for Act VI unless Lyle's letter is in hand)
  for (const [x, y] of [[32, 22], [34, 22], [33, 21], [33, 23]]) firstEvent("arden", { x, y, on: "step", script: "x6_ruth", cond: "act==6&" + CANS + "&!x6_c_ruth&here:ruth" });
  // Maple at four: Dwight working the sidewalk in front of the Hale block (14_people: 4-5, pacing from 18,33)
  for (let x = 14; x <= 23; x++) addEvent("arden", { x, y: 33, on: "step", script: "x6_dw_maple", cond: "act>=6&" + CANS + "&!x6_dwight&here:pp_dwight" });
  for (const [x, y] of [[10, 9], [11, 9], [12, 9]]) addEvent("mercer_house", { x, y, on: "step", script: "x6_in", cond: CANS });
  for (const [x, y] of [[9, 5], [10, 5], [11, 5], [9, 4], [11, 4]]) addEvent("ta_hale_house", { x, y, on: "step", script: "x6_hale_h", cond: "act==6&" + CANS + "&!x6_c_hale&here:hale" });
  for (const [x, y] of [[10, 3], [10, 4], [9, 4], [8, 4]]) addEvent("lantern", { x, y, on: "step", script: "x6_lantern", cond: CANS + "&!x6_dwight" });
  addEvent("lantern", { x: 9, y: 2, on: "act", script: "x6_pay_offer", cond: CANS + "&x6_named&!x6_dwight" });
  for (const [x, y] of [[9, 6], [10, 6], [11, 6], [7, 6], [8, 5], [8, 7]]) addEvent("arden_service", { x, y, on: "step", script: "x6_service", cond: CANS + "&!x6_dwight" });

  Object.assign(G.scripts, {
    x6_side: [IF("wd:thu&hour>=4", [], [IF("wd:fri&hour<4", [], [call("x6_cans")])])],
    x6_curb: [IF("wd:thu&hour>=4", [call("x6_cans")], [IF("wd:fri&hour<4", [call("x6_cans")])])],
    x6_cans: [
      IF("x6_done", [
        CURB([...N("The cans, out at the curb a hand's width apart. Somebody has looped the rubber band off a newspaper over one handle.")], [
          IF("x6_paid&!x6_met&!x6_note", [
            ...N("Under the recycling lid, a strip torn off the edge of a newspaper. In pencil: I PAY MY OWN EGGS. —D.",
              "Under that, smaller, like he came back to it: THANKS."),
            set("x6_note"),
          ], [...N("The cans, square to the wall. Thursday's on the calendar by the phone.")]),
        ]),
      ], [
        IF("quest:qx6_cans", [
          IF("here:pp_dwight&!x6_dwight", [call("x6_dw_maple")], [
            IF("act==6&here:hale&!x6_c_hale", [call("x6_hale_m")], [...N("The cans. Somebody's been minding them.")]),
          ]),
        ], [
          IF("act==6", [call("x6_hook")], [CURB([...N("Trash and recycling, out at the curb for the truck.")], [...N("Trash and recycling, beside the house. Pickup's Thursday.")])]),
        ]),
      ]),
    ],

    // the beginning
    x6_hook: [
      CURB([...N("The cans are out at the curb for the truck: lids shut, handles toward the street, a hand's width apart.")],
        [...N("The cans, beside the house. Trash and recycling, lids shut, handles turned out, lined up square to the wall.")]),
      IF("weather:snow", [...N("In the snow on the drive, two thin wheel tracks between the wall and the curb, and one set of boot prints, bigger than yours.")]),
      ...N("You haven't put them out in weeks. You haven't brought them in, either."),
      Q("qx6_cans", "start", "Somebody has been taking our cans out on Thursdays and bringing them back in. It hasn't been me."),
      note("If it was Leah, she'd have said. Mrs. Hale watches Maple."),
      IF("here:hale", [call("x6_hale_m")]),
    ],

    // the middle: Leah
    x6_in: [
      IF("act==6&has:southern_convergence", [], [
        IF("x6_dwight", [call("x6_end")], [IF("!x6_c_leah", [call("x6_leah")])]),
      ]),
    ],
    x6_leah: [
      IF("time:late", [...N("Leah's at the kitchen counter in her robe, with a stack of drawings and her purple felt-tip. She couldn't sleep.")],
        [...N("Leah's at the kitchen counter with a stack of drawings and her purple felt-tip.")]),
      say("Orion", "Leah. Have you been doing the cans?"),
      say("Leah", "No. Have you?"),
      say("Orion", "No."),
      ...N("She puts the cap on the pen."),
      say("Leah", "I thought it was you."),
      say("Orion", "I thought it was you."),
      W(700),
      say("Leah", "They're back against the wall before I'm out the door on Fridays. I thought you were coming home in the middle of the night and doing the cans."),
      say("Leah", "I thought, well. At least he's doing the cans."),
      W(900),
      ...N("She takes the cap off again and goes back to the drawings."),
      ...CLUE("x6_c_leah"),
      Q("qx6_cans", "step", "Leah thought it was me. The cans are back against the wall before she leaves on Fridays. She thought I was coming home in the middle of the night to do them."),
    ],

    // the middle: Mrs. Hale (on Maple, or in her front room)
    x6_hale_m: [...N("Mrs. Hale, from the end of her walk, has been watching you look at your own cans."), call("x6_hale")],
    x6_hale_h: [...N("Mrs. Hale, in her chair, with WKRD on low."), call("x6_hale")],
    x6_hale: [
      say("Mrs. Hale", "It wasn't me, if that's what you're working up to. I'm eighty-one. I'd end up in the can."),
      say("Orion", "Did you see who it was?"),
      say("Mrs. Hale", "Didn't see. Heard. Four in the morning on a Thursday, wheels going down your drive. Friday, four o'clock, wheels coming back up. One can, then the other."),
      say("Mrs. Hale", "I don't sleep past four. Nobody my age does."),
      say("Mrs. Hale", "And whoever it is whistles. Not well."),
      W(500),
      say("Mrs. Hale", "That week, when the cars were coming down Maple slow to look at your house—"),
      say("Orion", "You saw that."),
      say("Mrs. Hale", "I sat on my step and waved at every one of them. They don't like being waved at. They go."),
      ...CLUE("x6_c_hale"),
      Q("qx6_cans", "step", "Mrs. Hale hears it at four in the morning: wheels down the drive on Thursdays, back up on Fridays. Whoever it is whistles, badly. The week the cars came, she waved them off Maple from her step."),
      IF("!x6_named", [note("Somebody's on Maple at four. The Lantern feeds the early people.")]),
    ],

    // the middle: Ruth
    x6_ruth: [
      ...N("Ruth, squaring a bundle of mail against her hip without looking at it."),
      say("Orion", "Ruth. Our cans. Have you seen who does them?"),
      say("Ruth", "Cans are sanitation. I'm federal."),
      say("Orion", "Seen."),
      say("Ruth", "They're in before I get to Maple. Thursdays they're out before I get to Maple. Whoever it is gets up earlier than the United States mail."),
      W(500),
      say("Ruth", "When your box was full, back then, I put the rest inside your storm door."),
      say("Orion", "Why?"),
      say("Ruth", "A box that won't shut is the first thing people slow down for."),
      say("Ruth", "It all fits in the box now."),
      ...CLUE("x6_c_ruth"),
      Q("qx6_cans", "step", "Ruth: the cans are done before she gets to Maple. When our mailbox overflowed, she put the rest inside the storm door, because people slow down for a box that won't shut."),
      IF("!x6_named", [note("Somebody's on Maple before the mail. The Lantern feeds the early people.")]),
    ],

    // the middle: Lonnie, nights
    x6_service: [IF("here:pp_dwight&x6_named", [call("x6_dw_service")], [IF("here:pp_lonnie&!x6_named", [call("x6_lonnie")])])],
    x6_lonnie: [
      ...N("Lonnie, with the crossword folded down to a quarter of a page."),
      say("Orion", "Lonnie. You're up all night. Who's out on Maple before it gets light?"),
      say("Lonnie", "Dwight. Papers. Bands them on the hood of that Ford at my pump at three, does Maple at four, eats Sarah's eggs at five."),
      say("Lonnie", "Why?"),
      say("Orion", "Somebody's been doing our cans."),
      say("Lonnie", "Sounds like him. He notices a thing, and then he's stuck with it."),
      set("x6_named"), ...CLUE("x6_c_lonnie"),
      Q("qx6_cans", "step", "Lonnie: four in the morning on Maple is Dwight, the paper man. The pumps at three, Maple at four, the Lantern at five."),
      IF("here:pp_dwight", [...N("Lonnie tips his pen at pump two, where a man is banding newspapers on the hood of a brown Ford."), call("x6_dw_core")],
        [note("Dwight: Arden Service from three, Maple at four, the Lantern for eggs from five to seven.")]),
    ],

    // the middle: the Lantern counter
    x6_lantern: [IF("here:pp_dwight&x6_named", [call("x6_dw_lantern")], [IF("!x6_named&count:x6_clue>=2", [call("x6_counter")])])],
    x6_counter: [
      IF("x6_c_hale", [say("Orion", "Who's on Maple Street at four in the morning?")], [say("Orion", "Who's on Maple Street before the mail? Thursdays and Fridays.")]),
      CTR([
        say("Sarah", "On Maple? That's the paper. Dwight."),
        say("Sarah", "He's in here at five for two eggs. Has been since before I had the counter."),
        IF("x6_c_hale", [say("Orion", "Does he whistle?"), say("Sarah", "Badly. The same four notes. I'd pay for a fifth.")]),
        say("Sarah", "Why?"),
        say("Orion", "Somebody's been doing our cans."),
        ...N("Sarah puts the pot down."),
        say("Sarah", "He came in one Friday a while back with his gloves wet and told me somebody'd been through the Mercers' recycling. Paper all down your drive."),
        say("Sarah", "Then he ate his eggs. That's the most he's said to me in a year."),
      ], [
        say("Peg", "That early I'm asleep. That's Sarah's end of the clock."),
        say("Peg", "But she's got a paper man in at five for two eggs. Dwight. He does Maple."),
        IF("x6_c_hale", [say("Orion", "Does he whistle?"), say("Peg", "Sarah says the same four notes, for twenty years.")]),
        say("Peg", "Why?"),
        say("Orion", "Somebody's been doing our cans."),
        say("Peg", "Huh. She said he told her somebody'd been through your recycling, one Friday. Paper all down your drive. She said it like it was the news."),
      ]),
      set("x6_named"), set("x6_bags"),
      Q("qx6_cans", "step", "The Lantern: four in the morning on Maple is Dwight, the paper man, in at five for two eggs. One Friday he told Sarah somebody had been through our recycling."),
      IF("here:pp_dwight", [...N("At the end of the counter, a man with newsprint on his fingers is eating two eggs and looking at nobody."), call("x6_dw_core")], [call("x6_pay_ask")]),
    ],
    x6_pay_offer: [CTR([say("Sarah", "Dwight?")], [say("Peg", "The paper man?")]), call("x6_pay_ask")],
    x6_pay_ask: [
      CH(null, [
        ["Pay for his eggs", [call("x6_pay")]],
        ["Catch him in person", [note("Dwight: Arden Service from three, Maple at four, the Lantern for eggs from five to seven.")]],
      ]),
    ],
    x6_pay: [
      say("Orion", "Put his eggs on me. The next four Fridays."),
      ...N("You put sixteen dollars on the counter."),
      CTR([
        say("Sarah", "He won't like it."),
        say("Orion", "He'll know who."),
        ...N("She writes a ticket: DWIGHT. FRI. 2 EGGS. PAID x4. Then the time, {time}, because she writes the time on everything.",
          "It goes on top of the spike, where he'll see it over his eggs."),
      ], [
        say("Peg", "Sarah'll want to write the time on that."),
        ...N("Peg writes the ticket: DWIGHT. FRI. 2 EGGS. PAID x4. She leaves a space at the top for Sarah, and spikes it."),
      ]),
      ["gold", -16],
      set("x6_paid"), set("x6_dwight"),
      Q("qx6_cans", "step", "Four Fridays of Dwight's eggs, paid at the Lantern. He'll know who."),
      note("Tell Leah."),
    ],

    // Dwight in person: the pumps 3-4, Maple 4-5, the Lantern 5-7
    x6_dw_service: [...N("Dwight, by pump two, folding papers in thirds on the hood of a brown Ford and banding them faster than you can count."), call("x6_dw_core")],
    x6_dw_lantern: [...N("Dwight, at the counter: two eggs, and newsprint on his fingers."), call("x6_dw_core")],
    x6_dw_maple: [
      IF("weather:snow", [...N("A brown Ford idling at the curb with the dome light on, and a man with a canvas bag of papers, making the only footprints on Maple.")],
        [...N("A brown Ford idling at the curb with the dome light on, and a man with a canvas bag of papers working down Maple, house by house.")]),
      ...N("He throws one at a porch without looking. It lands on the mat."),
      call("x6_dw_core"),
    ],
    x6_dw_core: [
      IF("x6_named", [say("Orion", "Dwight. The cans at the house with the porch light on. That's my house.")], [
        say("Orion", "Excuse me. The cans at the house with the porch light on. That's my house."),
        say("Dwight", "Dwight. Papers."),
      ]),
      say("Dwight", "Thursday out. Friday in."),
      ...N("He says it the way he'd say a street name."),
      say("Orion", "Since when?"),
      say("Dwight", "Since they sat at the curb a week with the lids up."),
      IF("!x6_bags", [say("Dwight", "Somebody'd been through the recycling. Paper all down your drive."), set("x6_bags")]),
      say("Dwight", "Cans out a week, at four in the morning, tell anybody driving by there's nobody home. There was a lot of driving by."),
      say("Orion", "So you read about it."),
      say("Dwight", "I don't read them. I throw them."),
      W(600),
      say("Orion", "Thank you."),
      say("Dwight", "It's on the route."),
      say("Orion", "I'll do them. Thursdays."),
      say("Dwight", "I'll see if they're out."),
      IF("x6_paid", [
        say("Dwight", "And I pay for my own eggs."),
        say("Orion", "Not for four Fridays."),
        ...N("He looks at you the way he'd look at a house number he can't read."),
        say("Dwight", "...Fine."),
      ]),
      set("x6_named"), set("x6_met"), set("x6_dwight"),
      Q("qx6_cans", "step", "Dwight has done our cans since they sat at the curb a week and somebody went through the recycling. He doesn't read the papers. He throws them. It's on the route."),
      note("Tell Leah."),
    ],

    // the end: home
    x6_end: [
      IF("act>=7", [...N("Leah's at the table. The bag is still by the door.")], [IF("time:late", [...N("Leah's at the counter in her robe, grading. She couldn't sleep either.")], [...N("Leah's at the kitchen counter with a stack of drawings.")])]),
      say("Orion", "It's Dwight."),
      say("Leah", "Who's Dwight?"),
      say("Orion", "Papers. He's on Maple at four."),
      W(500),
      say("Leah", "...He's been doing our cans."),
      say("Orion", "Since they sat out a week."),
      IF("x6_bags", [say("Orion", "Somebody went through the recycling. He said there was paper all down the drive.")],
        [say("Orion", "Somebody went through them. That's when he started.")]),
      W(900),
      say("Leah", "I know. I picked it up."),
      say("Orion", "When?"),
      say("Leah", "That Saturday. Before Dana's. It was mostly yours. Printouts."),
      ...N("She says it to the drawings."),
      W(900),
      say("Orion", "You didn't say anything."),
      say("Leah", "You'd have gone out and read them."),
      W(1200),
      ...N("She gets up and takes the calendar off its nail by the phone. She finds Thursday and writes CANS in it, and in the Thursday after that, and on down the page.",
        "Then she holds out the pen.",
        "You write an O beside the first one. She takes the pen back, writes an L beside the second, and hangs the calendar back on its nail.",
        "The Thursdays after that just say CANS."),
      set("x6_done"),
      Q("qx6_cans", "done", "Dwight has done our cans since they sat out a week and somebody went through the recycling. Leah picked that up herself and never said. Thursdays are on the calendar by the phone now: O, then L."),
    ],
  });

  // ===========================================================================
  // CHAPTER 2: Low Battery (the house)
  // ===========================================================================
  // x6_out: he has been out of the house once in Act VI (the warp out lands on the front step; silent, once)
  firstEvent("arden", { x: 7, y: 33, on: "step", script: "x6_out", cond: "act==6&!x6_out" });
  for (const [x, y] of [[9, 6], [10, 6], [11, 6], [12, 6]]) addEvent("mercer_house", { x, y, on: "step", script: "x6_chirp", cond: "act==6&x6_out&!has:southern_convergence&!quest:qx6_chirp" });
  // the oven is the stove (2,7), which 81_leah keeps for itself; an act event stands on the floor in front of it
  addEvent("mercer_house", { x: 2, y: 8, on: "act", script: "x6_oven", cond: CHIRP + "&!x6_oven" });
  addEvent("mercer_house", { x: 18, y: 4, on: "step", script: "x6_study", cond: CHIRP });
  for (const x of [16, 17]) firstEvent("ta_mercer_yard", { x, y: 4, on: "act", script: "x6_battery", cond: CHIRP + "&x6_found&!has:x6_nine_volt" });

  Object.assign(G.scripts, {
    x6_out: [set("x6_out")],
    x6_chirp: [
      ...N("From somewhere in the house: a chirp. One short, high note, and then nothing.",
        "You stand still in the hall and count. At forty, it does it again."),
      IF("time:night,late", [...N("It's worse at night. The house cools down, and the battery sags with it.")]),
      say("Leah", "Nine days."),
      say("Orion", "It's a battery."),
      say("Leah", "I know it's a battery. I took the one in the hall down."),
      say("Orion", "Where is it?"),
      say("Leah", "In the oven."),
      W(500),
      say("Orion", "The oven."),
      say("Leah", "It has a door. Don't preheat anything."),
      ...N("Forty seconds. Chirp."),
      say("Leah", "It kept going after I put it in there. I didn't want to think about what that meant."),
      say("Orion", "It means it's a different one."),
      say("Leah", "That's what I didn't want to think about."),
      Q("qx6_chirp", "start", "A smoke alarm somewhere in the house has wanted a battery for nine days. Leah took the hall one down and put it in the oven. The chirping didn't stop."),
      note("Find which one. Walk the house and listen."),
    ],
    x6_oven: [
      ...N("The oven. On the middle rack, face up, the hall smoke alarm. It's been very good in there.",
        "Forty seconds. From somewhere else in the house: chirp."),
      say("Leah", "See? Not a peep."),
      ...N("You take it out and put it on the counter, to go back up once you've found the real one."),
      set("x6_oven"),
    ],
    x6_study: [IF("!x6_found", [call("x6_found")], [IF("has:x6_nine_volt", [call("x6_install")])])],
    x6_found: [
      ...N("In the study doorway, the next chirp comes from right over your head.",
        "The smoke alarm over the study door. The plastic has yellowed, the way the light switches in this house have. On the side, in Leah's marker: 2014.",
        "It wants a nine-volt."),
      say("Orion", "Leah. Do we have nine-volts?"),
      say("Leah", "Junk drawer. They might be dead."),
      ...N("The batteries in the junk drawer have been might-be-dead since you moved in. There's a pack on the shelf in the garage."),
      set("x6_found"),
      Q("qx6_chirp", "step", "It's the one over the study door, from 2014, and it wants a nine-volt. There's a pack in the garage."),
      note("The garage shelf. Out back, round the west side of the house."),
    ],
    x6_battery: [
      IF("ta_mower_done", [...N("Inside the garage, on the shelf over the mower: a two-pack of nine-volts with one left in it.")],
        [...N("Inside the garage, on the shelf over the tarp and the muffin tin: a two-pack of nine-volts with one left in it.")]),
      ...N("On the box, in your own capitals: SMOKE ALARMS. BUY MORE.", "You didn't."),
      give("x6_nine_volt"),
      Q("qx6_chirp", "step", "One nine-volt left on the garage shelf, in a box that says BUY MORE in my handwriting."),
      note("The alarm over the study door."),
    ],
    x6_install: [
      ...N("You stand on the desk chair to reach it."),
      say("Leah", "Not the good chair."),
      say("Orion", "It's the desk chair."),
      say("Leah", "Then fine."),
      ...N("Old battery out, new one in. You hold the test button until it shrieks, and let go. Then nothing.",
        "Forty seconds. Nothing. Eighty.",
        "On the back, the maker's label: REPLACE 10 YEARS AFTER DATE OF MANUFACTURE. The date is 2014.",
        "You take the pen out of your shirt pocket and print under it, the way you'd tag a unit on the bench: BATTERY. Then today's date, {date}, {year}. Then NEXT ONE SIX MONTHS. Then, because it's true: REPLACE UNIT."),
      IF("x6_oven", [...N("Then the hall one, off the counter, tested and back up on its ceiling, and the one over the bed. Same maker, same year. On those two you write TESTED, the date, and REPLACE UNIT.")],
        [...N("Then the hall one, out of the oven, tested and back up on its ceiling, and the one over the bed. Same maker, same year. On those two you write TESTED, the date, and REPLACE UNIT.")]),
      ...N("Leah has come to the end of the hall to watch."),
      say("Leah", "You never write on them."),
      say("Orion", "So you'll know when."),
      W(900),
      say("Leah", "...Okay."),
      ...N("She goes back to the kitchen. You stand in the hall a while. The house doesn't make a sound."),
      take("x6_nine_volt"), set("x6_chirp_done"),
      Q("qx6_chirp", "done", "A new battery over the study door, and the hall one back up out of the oven. All three are from 2014, past their ten years. I wrote the date on them, and what comes next. Leah said okay."),
    ],
  });

  // ===========================================================================
  // THREAD 3: Booth two, again (Danny and Nell; the Lantern 7-8 and 18-19, Act VI)
  // ===========================================================================
  Object.assign(G.scripts, {
    x6_danny_talk: [
      IF("x6_danny_met", [
        IF("hour<12", [say("Danny", "She's asleep. Don't— yeah. Thanks.")], [say("Danny", "Ten minutes. She gave us ten minutes. Both of us.")]),
      ], [
        IF("x2_danny_done", [
          ...N("Booth two. Danny Lusk, and on the table where the second coffee used to go, a car seat with a pink blanket tucked over the handle."),
          say("Danny", "First time out. She went to sleep the minute we sat down. I think it's the fan."),
          CTR([
            ...N("Sarah comes down the counter with the pot and doesn't pour anything. She looks into the car seat for a long time."),
            say("Sarah", "That's her?"),
            say("Danny", "That's Nell."),
            IF("x2_done", [
              ...N("Sarah goes to the register and comes back with the envelope from under the drawer tray, the one that says NELL. She holds it up to the car seat."),
              say("Sarah", "That's yours. In about fifteen years."),
              say("Danny", "She's asleep."),
              say("Sarah", "She'll know."),
            ], [say("Sarah", "Well. Now I've got a name for the ticket.")]),
          ], [
            say("Peg", "Sarah's going to be sick she missed this."),
            say("Danny", "We'll come at seven."),
            say("Peg", "Come at seven."),
          ]),
          say("Danny", "My wife looked you up. After I showed her the ticket."),
          say("Orion", "Sorry."),
          say("Danny", "She said you look tired in all of them."),
          W(600),
          say("Danny", "I said that's how you looked when you gave it to me."),
        ], [
          ...N("Booth two. A young man with his cap pushed back, one coffee, and a car seat on the table with a pink blanket tucked over the handle."),
          say("Danny", "First time out. Danny. That's Nell. She's asleep."),
          say("Danny", "Five weeks. Five and a half. You count halves. Nobody tells you that."),
        ]),
        ...N("In the car seat, a small hand comes up out of the blanket and opens. Danny stops breathing until it closes again."),
        say("Danny", "Don't move. If she wakes up in here she'll want to come here every time."),
        say("Orion", "Is that bad?"),
        say("Danny", "It's two coffees."),
        CTR([...N("On the way past, Sarah writes a ticket without being asked and tucks it under the blanket strap: BOOTH 2. NELL. NOTHING. And the time, {time}.")],
          [...N("On the way past, Peg writes a ticket and tucks it under the blanket strap: BOOTH 2. NELL. NOTHING. She draws a heart on it, which Sarah wouldn't.")]),
        set("x6_danny_met"),
      ]),
    ],
  });

  // ===========================================================================
  // THREAD 4: The gutter (ta_mercer_yard; Mrs. Hale's stepladder, Maple 7-17)
  // ===========================================================================
  addEvent("ta_mercer_yard", { x: 8, y: 4, on: "act", script: "x6_gutter" });
  Object.assign(G.scripts, {
    x6_gutter: [
      IF("x6_gutter_done", [
        IF("weather:rain,drizzle,storm", [...N("The gutter over the back step, straight. The rain runs the length of it and down the spout, and Leah's mulch stays where she put it.")],
          [...N("The gutter over the back step, straight, on three screws.")]),
      ], [
        ...N("Over the back step the gutter sags in the middle, where a bracket has let go. The bracket's in the grass under it."),
        IF("weather:rain,drizzle,storm", [...N("Rain comes over the low point in a sheet and digs a trench in Leah's mulch.")], [
          IF("weather:snow", [...N("Snow has packed into the low point, heavy enough to pull it further.")],
            [...N("Down the siding under the low point there's a dark stripe, where every rain comes over.")]),
        ]),
        IF("act>=6", [
          ...N("All it needs is the bracket put back. You'd need a ladder. Yours has been at Evan's since 2021."),
          IF("tn_wreath_down", [...N("Mrs. Hale has a stepladder. You've held it for her.")], [...N("Mrs. Hale, next door, has a stepladder.")]),
          set("x6_gutter_seen"),
        ], [...N("You'll get to it.")]),
      ]),
    ],
    x6_ladder: [
      say("Orion", "Mrs. Hale. Could I borrow your stepladder?"),
      say("Mrs. Hale", "For that gutter?"),
      say("Orion", "For that gutter."),
      say("Mrs. Hale", "I've been saying."),
      say("Mrs. Hale", "It's by my back door. I'll hold it."),
      say("Orion", "You don't have to—"),
      say("Mrs. Hale", "I held it for Gene every October for forty years. I know where my feet go."),
      ["warp", "ta_mercer_yard", "porch"],
      ["spawn", "x6_hy", "hale", 8, 6, "up"],
      ["move", "player", "to:8,5", { face: "up" }],
      ...N("Mrs. Hale stands at the foot of the ladder with both hands on it, and doesn't take them off."),
      IF("tn_wreath_down", [say("Mrs. Hale", "If you fall, you were never on it."), say("Orion", "That's what you said."), say("Mrs. Hale", "It held up.")],
        [say("Mrs. Hale", "If you fall, I'm not picking you up. I'll call somebody.")]),
      ...N("The bracket goes back on the fascia with two screws, and a third, because the first two are optimistic."),
      IF("weather:rain,drizzle,storm", [...N("The water finds the downspout and goes down it like it was asked.")]),
      say("Mrs. Hale", "Gene would stand up there and give me the weather. Like I couldn't see it."),
      W(900),
      ...N("She looks up at the gutter for a while after you've come down.",
        "Then she takes the ladder home herself, one end dragging. She won't let you."),
      set("x6_gutter_done"),
    ],
  });

  // ===========================================================================
  // THREAD 5: The can at the Tap (ta_bar, Mo's hours 16-2, Act VI). Who else is in depends on the night.
  // ===========================================================================
  addEvent("ta_bar", { x: 9, y: 8, on: "step", script: "x6_fund", cond: "act==6&!x6_fund&here:pp_mo&!has:southern_convergence" });
  Object.assign(G.scripts, {
    x6_fund: [
      ...N("The Tap. Mo sees you come in, takes something down from beside the register and sets it on the bar in front of the nearest empty stool.",
        "A coffee can with masking tape round it. MERCER. LEGAL."),
      say("Mo", "That's yours."),
      say("Orion", "I don't have a lawyer."),
      say("Mo", "That's what it's for."),
      say("Mo", "The week those two fellas in the sedan were around, somebody said you'd need one. Somebody put in a quarter. Then it's a thing, and I'm the one dusting it."),
      ...N("You tip it out on the bar. Thirty-eight dollars and six cents, a button off a work shirt, and a lottery ticket scratched down to nothing."),
      IF("here:dennis", [say("Dennis", "The five's mine. If anybody asks, it wasn't.")], [
        IF("here:pp_ski", [say("Deputy Kowalski", "The dollar's mine. I was off duty. Write that down somewhere.")], [
          IF("here:pp_lonnie", [say("Lonnie", "The button's mine. I'd like the button back.")], [
            IF("here:ta_ed", [say("Ed", "The ticket was mine. It lost. I checked it twice. It seemed right for the can.")], [
              IF("here:pp_rita", [say("Rita", "Most of the quarters are night shift. We passed a cup round the nurses' station.")],
                [say("Mo", "The button's Lonnie's. He'll want it back.")]),
            ]),
          ]),
        ]),
      ]),
      say("Orion", "Nobody's charged me with anything."),
      say("Mo", "Then it's not a legal fund."),
      CH(null, [
        ["Buy the bar a round", [
          ...N("Mo pours down the bar without asking anybody what they want."),
          say("Mo", "Round's on Mercer."),
          ...N("Somebody at the back asks who Mercer is. Mo points at you with the bottle."),
          ...N("He writes SPENT on the tape and puts the empty can back by the register, where it was."),
        ]],
        ["Put it back in the can", [
          ...N("You sweep it all back in, the button last."),
          say("Mo", "Then it stays a fund. Somebody in this town'll need it."),
        ]],
      ]),
      set("x6_fund"),
    ],
  });

  // ===========================================================================
  // Party talks
  // ===========================================================================
  Object.assign(G.talks, {
    x6_tk_wheels: { who: ["cal", "nadia"], map: "arden", act: 6, cond: "quest:qx6_cans&!x6_named", lines: [
      ["Cal", "Somebody moving your stuff around in the dark. When I was a kid that was somebody stealing hubcaps."],
      ["Nadia", "Who brings the hubcaps back?"],
      ["Cal", "...Okay. Not that guy."],
    ] },
    x6_tk_forty: { who: ["elise"], map: "mercer_house", act: 6, cond: "quest:qx6_chirp&!x6_found", lines: [
      ["Elise", "Thirty-nine seconds."],
      ["Orion", "About forty."],
      ["Elise", "Thirty-nine, forty, thirty-nine. I've been counting since the door."],
      ["Elise", "And it isn't coming from the kitchen. Tell your wife."],
    ] },
    x6_tk_throws: { who: ["nadia"], map: ["arden", "lantern"], act: "6-7", cond: "x6_met", lines: [
      ["Nadia", "He throws a paper at every porch in town, and he's the one man in the county with no opinion about you."],
      ["Orion", "He doesn't read them."],
      ["Nadia", "Source?"],
      ["Orion", "Him."],
    ] },
  });

  // ===========================================================================
  // Drawing: the cans (arden, every act) and Nell's car seat (lantern, while Danny's in)
  // ===========================================================================
  function bin(g, x, y, body, dark, lid, recycle) {
    g.fillStyle = "rgba(20,16,30,0.35)"; g.fillRect(x + 3, y + 14, 11, 2);
    g.fillStyle = dark; g.fillRect(x + 3, y + 4, 10, 11);
    g.fillStyle = body; g.fillRect(x + 4, y + 5, 8, 9);
    g.fillStyle = lid; g.fillRect(x + 4, y + 5, 1, 9); g.fillRect(x + 7, y + 6, 1, 7);
    g.fillStyle = dark; g.fillRect(x + 2, y + 2, 12, 3);
    g.fillStyle = lid; g.fillRect(x + 3, y + 2, 10, 2);
    g.fillStyle = "#e8eef4"; g.fillRect(x + 3, y + 2, 10, 1);
    g.fillStyle = "#16141c"; g.fillRect(x + 4, y + 1, 8, 1); g.fillRect(x + 3, y + 13, 2, 2); g.fillRect(x + 11, y + 13, 2, 2);
    if (recycle) { g.fillStyle = "#e8eef4"; g.fillRect(x + 6, y + 8, 5, 3); g.fillStyle = "#2f62b0"; g.fillRect(x + 7, y + 9, 3, 1); } // the city sticker
  }
  const atCurb = (X) => !!(X.cond && (X.cond("wd:thu&hour>=4") || X.cond("wd:fri&hour<4")));
  on("draw:sprites", (X, spr, ox, oy) => {
    if (!X.g) return; const T = X.TS || 16, g = X.g;
    if (X.mapId === "arden") {
      const curb = atCurb(X), pts = curb ? [[9, 33, 0], [10, 33, 1]] : [[11, 30, 0], [11, 31, 1]];
      for (const [tx, ty, r] of pts) {
        const sx = tx * T - ox, sy = ty * T - oy; if (sx < -16 || sy < -16 || sx > X.W + 16 || sy > X.H + 16) continue;
        spr.push({ y: ty * T - 0.4, draw: () => (r ? bin(g, sx, sy, "#2f62b0", "#14284e", "#4a80cc", true) : bin(g, sx, sy, "#3a5a3e", "#1a2a1c", "#4e7652", false)) });
      }
    } else if (X.mapId === "lantern" && X.here && X.here("x6_danny")) {
      const sx = 8 * T - ox, sy = 5 * T - oy;
      spr.push({ y: 5 * T - 0.3, draw: () => {
        const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(sx + x, sy + y, w, h); };
        f("#2a2a32", 3, 7, 10, 6); f("#6a707c", 4, 8, 8, 4); f("#8a909c", 4, 8, 8, 1);   // the shell
        f("#2a2a32", 3, 2, 1, 6); f("#2a2a32", 12, 2, 1, 6); f("#2a2a32", 4, 1, 8, 1);  // the handle
        f("#e8a0b8", 6, 8, 6, 4); f("#f4c4d4", 6, 8, 6, 1); f("#f0caa8", 5, 8, 2, 2);   // the blanket, a face
      } });
    }
  });
})(window.GAME);

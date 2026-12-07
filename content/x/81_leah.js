// ORION Retro expansion, A1: Leah, "Five-Thirty" (content/x/81_leah.js). Prefix lh_.
// Design: Design/EXPANSION.md §4.1 (Leah), §4.4 C12 "Home three days", §4.5 (Tanner Stop's payphone). Voice:
// Design/audit/characters/Leah.txt. Canon: Leah is 34 and teaches art at Arden Elementary; Gary stays off-screen
// (owner decision §8.4): a photo (Dana's, 20_town), a booth and a payphone. Leah is never a party member. Real clock (§8).
//
// CHAPTERS
//   1  "The Loop"  Act II. Leah walks the gravel loop on ta_maple, weekdays 18:00-18:59 (not in storms or snow; an
//      umbrella in rain). Her schedule entry is spliced into G.people.leah at index 1, after D2's Act II critical
//      entry (she's home once MERIDIAN is named), so coverage's window is untouched. Talk to her: fall in beside her
//      once (lh_loop). Owen, the blue chalk, and she notices he doesn't talk about work.
//   2  "Forty-One"  Act III, dc_hotel's house phone, evening and night (17:00-00:59). An act event unshifted onto the
//      phone's own tile (24,10) so it wins while it applies; it offers the call, the save, or nothing, so the stock
//      save is never lost. Sets lh_call (and lh_carpet if he goes straight to the carpet).
//   3  "Her Own Brushes"  Act V (finishable in VI). The brushes on the kitchen counter start qlh_brushes; Leah is in the
//      art room on weekdays 7-16 (tn_school is reached through Mrs. Dobbs, school days 7-9 and 14-16). The scene plays
//      on the art-room doorway (4,10). Before-care at 7, class at 8 and 14, after-care at 15.
//      SUMMER (season:summer, real date): Dobbs is off, so while the brushes are in hand Hollis props the front doors
//      on weekdays 7-16 (step event lh_summer_lane on arden 27,16, the lane north of Dobbs's corner). Leah runs the rec
//      department's summer art camp in her own room; the same beats play (Kaylee's clock, Owen's blue page, the star).
//   4  "Home Three Days" (C12)  Act VI. After sp_memphis (mh_leah6), the first step away from her table asks
//      (lh_asked). The drive itself is any Saturday or Sunday 10:00-16:59 before the convergence, offered on the same
//      kitchen tiles; "Not today" holds until he next comes into the house. Leah rides as scene actors with
//      ["followers", false]: the house (a trampoline now), the booth at Tanner Stop, the payphone, then the car home on
//      the county map ("I married a man who comes home at five-thirty. I did that on purpose."). Sets lh_tanner.
//
// QUESTS  qlh_brushes "Her Own Brushes" (ch. 3). Completable at 07:00 Monday: Mrs. Dobbs is on her corner 7-9 and
//         Leah is in the art room from 7 (before-care). Chapters 1, 2 and 4 are missable flavour with no quest, as
//         Rule 4 of ARC-BRIEF.md allows; each recurs inside its act (weekday evenings, every evening, every weekend).
//         In a real summer the lane variant keeps it completable at 07:00 Monday too (camp drop-off from 7).
// COMMAND lh_drive true|false: draws Orion's car on the county map during the drive home (S.driving). Map changes
//         clear it anyway. Presentation only; the simulator ignores it.
// PUSHES  G.people.leah.sched (2 entries at index 1). mercer_house: 1 act event + prop (the brushes, 2,7), step events
//         on the kitchen's only way out (6,7)-(6,11). arden: 1 step event (27,16, summer only, while the quest is open). dc_hotel: 1 act event unshifted onto 24,10. tn_school: 1 npc
//         (lh_leah_art at 7,2), 1 step event (4,10). Ground art on cc_tanner (the trampoline, a bike until lh_tanner).
//         Spawned scene actors only on ta_maple, cc_tanner, cc_tanner_stop, world, ta_mercer_yard.
// FLAGS set here: lh_loop, lh_call, lh_carpet, lh_art, lh_asked, lh_nt (cleared when mercer_house loads), lh_bike, lh_tanner.
// FLAGS read: leah_out, v_leah, sp_memphis, told_leah, tn_dana_gary (others); has:southern_convergence.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "cmd", "cmdSpec", "cmdSim", "hooks"]) G[k] = G[k] || {};
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);

  // ===========================================================================
  // Helpers (the shared ones from the brief, plus exact placement that refuses a taken tile)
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
  function addEventAt(mapId, e) {
    const m = G.maps[mapId]; if (!m) return;
    if ((m.events || []).some((o) => o.x === e.x && o.y === e.y && o.on === e.on && !/^lh_/.test(o.script))) throw new Error(`tile taken ${mapId} ${e.x},${e.y}`);
    (m.events = m.events || []).push(e);
  }
  // put FIRST on a tile another file owns, so it wins while its cond holds (as 62_south_more does for sx_c11)
  function addEventFirst(mapId, e) { const m = G.maps[mapId]; if (!m) return; (m.events = m.events || []).unshift(e); }
  function addProps(mapId, list) { const m = G.maps[mapId]; if (!m) return; (m.props = m.props || []).push(...list); }
  const say = (who, t) => ["say", who, t];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (opts) => ["choice", null, opts];
  const set = (f) => ["set", f];
  const call = (s) => ["call", s];
  const W = (ms) => ["wait", ms || 900];
  const Q = (id, op, log) => ["quest", id, op, log];

  const WK = "mon,tue,wed,thu,fri";
  const DRIVE = "wd:sat,sun&hour>=10&hour<17";                       // C12's window: a weekend afternoon, while it's light
  const ALL_WET = "rain,drizzle,storm,snow,sleet,blizzard";

  // ===========================================================================
  // Items, quest
  // ===========================================================================
  Object.assign(G.items, {
    lh_brushes: { name: "Leah's Brushes", kind: "key", desc: "A coffee can of good sable brushes, washed and dried. Hers, not the school's. A sticky note on the can: SCHOOL." },
    lh_star: { name: "Gold Star", kind: "key", desc: "From the sheet on Leah's desk. She stuck it on your shirt without asking. Everybody gets one." },
  });
  G.quests.qlh_brushes = { name: "Her Own Brushes", region: "Arden", giver: "Leah", desc: "Leah's own brushes, drying on the kitchen counter. A sticky note on the can: SCHOOL.", reward: "Gold Star" };
  G.looks.lh_girl = { hair: "#6a4020", skin: "#f0c8a0", shirt: "#e070a8", pants: "#9ac0e8", style: "long", small: true }; // pajama legs under a pink coat
  Object.assign(G.portraits, { Kaylee: G.portraits.Kaylee || "tn_kaylee", Owen: G.portraits.Owen || "ta_owen" });

  // ===========================================================================
  // People: Leah on the Loop (Act II, weekday evenings), and a bark
  // ===========================================================================
  const leah = G.people.leah;
  if (leah && leah.sched) {
    const loop = { act: 2, cond: "!leah_out", wd: WK, hour: "18-19", map: "ta_maple", at: [37, 11], idle: "loop:R8D6L16U6R8", face: "right", talk: "lh_loop_talk" };
    leah.sched.splice(1, 0,
      Object.assign({}, loop, { weather: "rain,drizzle", gesture: "hold:umbrella" }),
      Object.assign({}, loop, { weather: "!" + ALL_WET }));
  }
  G.barks.lh_loop = { who: "leah", map: "ta_maple", act: 2, lines: ["Lap two.", "Don't talk. I lose count."] };

  // ===========================================================================
  // The car on the county map (chapter 4's drive home)
  // ===========================================================================
  G.cmd.lh_drive = async (args, X) => { if (X && X.S) X.S.driving = !!args[0]; };
  G.cmdSpec.lh_drive = (args, E) => { if (typeof args[0] !== "boolean") E("lh_drive takes true or false"); };
  G.cmdSim.lh_drive = () => {};

  // ===========================================================================
  // Pushes onto other files' maps
  // ===========================================================================
  // ch. 2: the hotel house phone
  addEventFirst("dc_hotel", { x: 24, y: 10, on: "act", script: "lh_phone", cond: "act==3&!lh_call&time:evening,night" });

  // ch. 3: the brushes on the counter; Leah in the art room; the doorway
  addEventAt("mercer_house", { x: 2, y: 7, on: "act", script: "lh_brushes_find", cond: "act==5&v_leah&!quest:qlh_brushes" });
  addProps("mercer_house", [{ x: 2, y: 7, t: "cup", cond: "act==5&v_leah&!quest:qlh_brushes" }]);
  addNpc("tn_school", { id: "lh_leah_art", x: 7, y: 2, look: "leah", dir: "down", talk: "lh_leah_art", idle: "work",
    wd: WK, hour: "7-16", cond: "act>=5&act<=6&quest:qlh_brushes&!here:tn_leah_v" });
  // summer: no crossing guard, so the lane is open while Hollis is in (weekdays 7-16); only while the brushes are in hand
  addEventAt("arden", { x: 27, y: 16, on: "step", script: "lh_summer_lane", cond: "act>=5&act<=6&has:lh_brushes&!lh_art&season:summer&wd:mon,tue,wed,thu,fri&hour>=7&hour<16" });
  addEventAt("tn_school", { x: 4, y: 10, on: "step", script: "lh_art", cond: "act>=5&act<=6&has:lh_brushes&!lh_art&here:lh_leah_art" });

  // ch. 4: the kitchen's way out (column 6 cuts Leah's table off from the rest of the house; 6,7 is the counter end)
  for (let y = 8; y <= 11; y++) {
    addEventAt("mercer_house", { x: 6, y, on: "step", script: "lh_ask", cond: "act==6&sp_memphis&!lh_asked&!has:southern_convergence" });
    addEventAt("mercer_house", { x: 6, y, on: "step", script: "lh_go", cond: "act==6&lh_asked&!lh_tanner&!lh_nt&!has:southern_convergence&" + DRIVE });
  }
  on("mapLoad", (X, id) => { if (id === "mercer_house" && X && X.S && X.S.flags) delete X.S.flags.lh_nt; });

  // Tanner Creek: somebody else's kids live there now
  on("draw:ground", (X, ox, oy) => {
    if (X.mapId !== "cc_tanner" || !X.g) return;
    const g = X.g, T = X.TS || 16, cx = 20 * T - ox, cy = 6 * T - oy;
    g.save();
    g.fillStyle = "#1c1c22"; g.beginPath(); g.ellipse(cx, cy, 14, 9, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#3a78d0"; g.beginPath(); g.ellipse(cx, cy, 12, 7.5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#20242e"; g.beginPath(); g.ellipse(cx, cy, 9, 5.5, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#c8ccd4"; for (const [dx, dy] of [[-12, -2], [12, -2], [-7, 5], [7, 5], [-7, -7], [7, -7]]) g.fillRect(Math.round(cx + dx), Math.round(cy + dy - 9), 1, 9);
    g.fillStyle = "rgba(220,224,232,0.35)"; g.fillRect(Math.round(cx - 12), Math.round(cy - 11), 25, 1);
    const S = X.S || {};
    if (!(S.flags && (S.flags.lh_bike || S.flags.lh_tanner))) { // the pink bike, on its side in the grass
      const bx = 22 * T - ox + 3, by = 6 * T - oy + 10;
      g.strokeStyle = "#e070a8"; g.lineWidth = 1;
      g.beginPath(); g.arc(bx, by, 3, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(bx + 9, by, 3, 0, Math.PI * 2); g.stroke();
      g.fillStyle = "#e070a8"; g.fillRect(bx, by - 3, 9, 1); g.fillRect(bx + 4, by - 3, 1, 3);
    }
    g.restore();
  });

  // ===========================================================================
  // Scripts
  // ===========================================================================
  Object.assign(G.scripts, {
    // ------------------------------------------------------------------ ch. 1: the Loop (Act II, weekdays at six)
    lh_loop_talk: [IF("lh_loop", [say("Leah", "Lap three. If you talk I lose count, and then it's lap one.")], [call("lh_loop")])],
    lh_loop: [
      ...N("Leah, in sneakers and your old college sweatshirt, walking the gravel loop at the speed of somebody who decided to."),
      ["face", "leah", "player"],
      say("Leah", "Look who found the loop."),
      say("Orion", "You walk at six."),
      say("Leah", "Every weeknight. Eight years. You've never once come."),
      CH([
        ["Fall in beside her", [
          set("lh_loop"),
          ["move", "player", "to:@leah", { speed: "walk" }],
          ...N("You fall in beside her. She doesn't slow down for you. You find out she's faster than you.",
            "Half a lap. By the swings the gravel turns to pavement, and the pavement is blue: chalk, edge to edge, eleven squares long."),
          say("Leah", "Owen."),
          say("Orion", "Who's Owen?"),
          say("Leah", "Second grade. He only draws the sky. Self-portrait, he drew the sky. 'My Family,' the sky."),
          say("Leah", "Plain blue. No sun, no birds. I gave him a yellow crayon once, for a sun. He gave it back like I'd handed him somebody else's tooth."),
          say("Orion", "What did you do?"),
          say("Leah", "Gave him more blue."),
          say("Leah", "Dana says push him. Dana's usually right. That's the trouble with Dana."),
          say("Orion", "Is he any good?"),
          say("Leah", "He's very good at blue."),
          W(700),
          ...N("Another half a lap. A dog behind a fence on Oak keeps pace with you from his side, and gives up at the corner."),
          say("Leah", "You're not talking about work."),
          say("Orion", "No."),
          say("Leah", "Huh."),
          ...N("She looks at you sideways for a few steps, like a drawing she hasn't made her mind up about. Then she looks at the path again."),
          say("Leah", "One more lap. You go start the rice."),
          say("Orion", "I don't know how much rice."),
          say("Leah", "Two cups. You've known since the wedding."),
          ...N("You go start the rice."),
        ]],
        ["Not tonight", [say("Leah", "Okay. It goes round. I'll be by again in four minutes.")]],
      ]),
    ],

    // ------------------------------------------------------------------ ch. 2: the house phone (Act III, evening and night)
    lh_phone: [
      ...N("The house phone. Dial 9 for an outside line."),
      CH([
        ["Call home", [call("lh_call")]],
        ["Save", [["save"]]],
        ["Leave it", []],
      ]),
    ],
    lh_call: [
      set("lh_call"),
      ...N("You dial 9, then the house. Four rings. You can see the kitchen phone on the wall by the fridge, and Leah getting up for it with a pen still in her hand."),
      say("Leah", "Hello?"),
      say("Orion", "It's me."),
      say("Leah", "From a hotel. On a landline. To a landline."),
      say("Orion", "You keep the landline."),
      say("Leah", "For when the power's out. Not for you."),
      ...N("She sits back down anyway. You hear the chair."),
      say("Leah", "I'm grading. Handprints. Forty-four of them, and one has six fingers and won't discuss it."),
      say("Leah", "Where are you?"),
      say("Orion", "The lobby."),
      say("Leah", "Describe it."),
      say("Orion", "It's a hotel lobby."),
      say("Leah", "Orion. Describe it."),
      ...N("You look around."),
      say("Orion", "The air handler cycles every eleven minutes. Four on, seven off. Red carpet, little gold diamonds, a repeat about every forty centimeters."),
      say("Orion", "Forty-one. I paced it."),
      W(600),
      ...N("Then she laughs. It comes down the line a little late and a little tinny. You haven't heard it since before you left."),
      say("Leah", "You paced it."),
      say("Orion", "I was on hold with the front desk."),
      say("Leah", "Okay. What else?"),
      CH([
        ["Tell her about work", [
          say("Orion", "There's an archive. They had a file on it, and then they didn't. There's an analyst who might—"),
          ...N("The pen stops."),
          say("Orion", "I don't know what it is yet."),
          IF("told_leah", [say("Leah", "That's three.")], [say("Leah", "That's two.")]),
          ...N("She lets the line be quiet for a while. It's probably costing a dollar a minute."),
          say("Leah", "Tell me about the carpet."),
          call("lh_carpet"),
        ]],
        ["Tell her about the carpet", [set("lh_carpet"), call("lh_carpet")]],
      ]),
    ],
    lh_carpet: [
      say("Orion", "By the front desk somebody laid a seam wrong. A gold diamond turns into half a gold diamond, and then gets on with it."),
      say("Leah", "Does anybody else know?"),
      IF("time:night", [say("Orion", "The night clerk. She stands on it.")], [say("Orion", "The clerk. She stands on it.")]),
      ...N("She laughs again, shorter."),
      say("Leah", "Don't tell them. I like that it's there."),
      say("Leah", "Go to bed, Orion."),
      ...N("She hangs up first. She always hangs up first. You stand there with the receiver until the air handler comes on."),
    ],

    // ------------------------------------------------------------------ ch. 3: her own brushes (Act V)
    lh_brushes_find: [
      ...N("On the counter by the stove, a coffee can of paintbrushes, washed and drying bristles-up on a folded dish towel. Her own, not the school's: the sable ones she buys with her money.",
        "A sticky note on the can, in her capitals: SCHOOL.",
        "She's been at Dana's in the evenings. The towel under them is bone dry."),
      ["give", "lh_brushes", 1], ["sfx", "item"],
      IF("season:summer", [Q("qlh_brushes", "start", "Leah's own brushes were drying on the kitchen counter, with a note: SCHOOL. She runs the summer art camp in her room. Arden Elementary is up the lane past the church, north from Mrs. Dobbs's corner; Hollis props the doors on weekdays.")],
        [Q("qlh_brushes", "start", "Leah's own brushes were drying on the kitchen counter, with a note: SCHOOL. Arden Elementary is up the lane past the church. Mrs. Dobbs walks people up on school mornings and mid-afternoons.")]),
    ],
    lh_summer_lane: [
      ...N("The lane up past the church lot. No crossing guard in summer. At the top, Arden Elementary's front doors are propped open with a mop bucket."),
      CH([["Go up with the brushes", [["warp", "tn_school"]]], ["Not now", []]]),
    ],
    lh_leah_art: [
      IF("lh_art", [say("Leah", "Badge. Dana's going to ask, and I'm going to say I've never seen you before.")], [
        IF("has:lh_brushes", [call("lh_art")], [say("Leah", "Not now. Glue's open.")]),
      ]),
    ],
    lh_art: [
      ["bars", true], ["camera", 5, 5],
      ["spawn", "lh_kaylee", "tn_kaylee", 5, 3, "left", { pose: "sit" }],
      ["spawn", "lh_ava", "kid", 4, 6, "right", { pose: "sit" }],
      ["spawn", "lh_marcus", "kid", 1, 3, "right", { pose: "sit" }],
      ["spawn", "lh_owen", "ta_owen", 8, 7, "left", { pose: "sit" }],
      IF("season:summer", [
        ...N("Summer in an empty school. The halls smell like floor wax, and somewhere a buffer is going."),
        IF("hour<8", [...N("Camp starts at eight. Six kids whose parents start at seven are already at the low tables, in smocks that used to be their parents' shirts.")],
          [...N("The art room, {time}. Summer art camp: fourteen kids from the rec department at four low tables, in smocks that used to be their parents' shirts.")]),
      ], [IF("hour<8", [...N("Before the bell. Six kids from before-care at the low tables, in smocks that used to be their parents' shirts.")], [
        IF("hour>=15", [...N("After the buses. Six kids from after-care at the low tables, in smocks that used to be their parents' shirts.")],
          [...N("The art room, {time}. Twenty second graders at four low tables, in smocks that used to be their parents' shirts.")]),
      ])]),
      ...N("Leah is at the front with a brush in each hand, explaining wet-on-wet to people who are about to do wet-on-everything."),
      ["face", "lh_leah_art", "player"],
      ...N("She sees you. She doesn't stop talking. She puts a hand out behind her, palm up, the way she does in the car for the toll money."),
      ["move", "player", "to:@lh_leah_art", { speed: "walk" }],
      ...N("You put the can in it."),
      ["take", "lh_brushes", 1],
      say("Leah", "Thank you. Water cups are not for drinking, Caleb."),
      ...N("Caleb puts his water cup down. His top lip is blue."),
      ...N("Lily, at the next table, puts her hand up. The other hand is under her nose, and there's red coming through the fingers."),
      IF("season:summer", [say("Leah", "Lily. Pinch, head forward, go find Hollis. Take a buddy.")], [say("Leah", "Lily. Pinch, head forward, Mrs. Ortiz. Take a buddy.")]),
      ["pose", "lh_ava", "stand"],
      ["move", "lh_ava", "to:4,10", { speed: "walk", wait: false }],
      ...N("Leah doesn't look up from the painting she's rescuing. Lily pinches, puts her head forward, takes a buddy and goes. The whole thing takes nine seconds. Nobody else stops painting."),
      ["despawn", "lh_ava"],
      ["pose", "lh_kaylee", "stand"],
      ["move", "lh_kaylee", "to:@player", { speed: "walk" }],
      say("Kaylee", "Mr. Mercer. That's our clock."),
      ...N("Over the shelves, the classroom clock says ten past two. Under it, in Leah's capitals: LEAVE IT. RIGHT TWICE A DAY."),
      IF("minute>=850&minute<851", [
        ...N("It's ten past two. For one minute the clock is right. Kaylee watches it be right with her whole face."),
      ], [
        say("Kaylee", "It's right twice a day. We're waiting for the next one."),
        CH([
          ["\"I could fix that.\"", [say("Kaylee", "No. There's a note.")]],
          ["\"Good clock.\"", [say("Kaylee", "We know.")]],
        ]),
      ]),
      ["move", "lh_kaylee", "to:5,3", { speed: "walk" }], ["pose", "lh_kaylee", "sit"],
      ...N("At the back table, by himself, a boy with blue up to the elbows is painting a sheet of paper blue. Edge to edge. Nothing else on it."),
      IF("lh_loop", [...N("The chalk on the loop. That's Owen.")]),
      ...N("Leah stops behind him and looks for a long time. She moves on without saying anything. Owen keeps going."),
      ["move", "player", "to:2,9", { speed: "walk" }], ["face", "player", "up"],
      ...N("You stand at the back by the rug, out of everybody's way.",
        "Leah goes table to table. She doesn't hurry. Every kid she stops at sits up a little."),
      W(900),
      IF("season:summer", [...N("Snack, in the gym. They leave the way water leaves a bucket.")], [
        IF("hour<8", [...N("The bell. The before-care kids go off to their rooms in a line that stays a line for about four feet.")],
          [...N("The bell. They leave the way water leaves a bucket.")]),
      ]),
      ["despawn", "lh_kaylee"], ["despawn", "lh_marcus"], ["despawn", "lh_owen"],
      ["move", "lh_leah_art", "to:@player", { speed: "walk" }],
      say("Leah", "You're still here."),
      say("Orion", "I'm going."),
      ["gesture", "lh_leah_art", "hand"],
      ...N("She has a sheet of gold stars from the desk. She peels one off and sticks it on your shirt without asking."),
      say("Leah", "Everybody gets one."),
      IF("season:summer", [say("Leah", "Go. Hollis has a sign-in sheet. He got it from Dana.")], [say("Leah", "Go. Dana has a sign-in sheet, and you're not on it.")]),
      ["give", "lh_star", 1],
      set("lh_art"),
      ["move", "lh_leah_art", "to:7,2", { speed: "walk", wait: false }],
      ["bars", false], ["camera", "player"],
      IF("season:summer", [...N("On the way out Hollis stops the buffer, holds out a clipboard, and taps the line for your name, twice.")],
        [...N("On the way out you pass the office window. Dana doesn't look up. She taps the sign-in sheet with her pen, twice.")]),
      Q("qlh_brushes", "done", "I took Leah her brushes. A nosebleed, handled in nine seconds. Kaylee's clock stays at ten past two. I got a gold star, same as everybody."),
    ],

    // ------------------------------------------------------------------ ch. 4: Tanner Creek, "Home three days" (C12, Act VI)
    lh_ask: [
      set("lh_asked"),
      say("Leah", "Orion."),
      ["face", "player", "leah6"],
      ...N("She's still at the table, turning her mug a quarter turn at a time, like a dial she's tuning."),
      say("Leah", "Are you working this weekend?"),
      say("Orion", "I don't think so."),
      say("Leah", "Drive me out to Tanner Creek. I want to look at the house."),
      say("Orion", "Your dad's house?"),
      say("Leah", "It's somebody's house. Saturday. Or Sunday. While it's light out."),
      say("Orion", "Okay."),
      say("Leah", "Okay."),
      IF(DRIVE, [W(700), say("Leah", "...It's {weekday}."), call("lh_go")]),
    ],
    lh_go: [
      ...N("Leah has her shoes on and your car keys in her hand. She isn't handing them over. She's holding them out."),
      say("Leah", "You drive. I want to look out the window."),
      CH([
        ["Drive her out", [call("lh_tanner")]],
        ["Not today", [set("lh_nt"), say("Leah", "Okay. Next one."), ...N("She hangs the keys back up. She leaves her shoes on a while.")]],
      ]),
    ],
    lh_tanner: [
      ["followers", false], ["quiet", true],
      ["card", "Tanner Creek."],
      ["warp", "cc_tanner", 24, 8],
      ["bars", true],
      ["spawn", "lh_car", "sedan", 26, 8, "left"],
      ["spawn", "lh_t_leah", "leah", 23, 8, "up"],
      ["face", "player", "up"],
      call("lh_t_house"), call("lh_t_stop"), call("lh_t_phone"), call("lh_t_home"),
    ],
    // the four parts of the drive, called in order (separate so each can be played on its own with ORION.run)
    lh_t_house: [
      ...N("Twenty minutes west, then four more on a road with no lines. She looked out the window the whole way. Once, at a bend, she said \"There,\" and didn't say what."),
      IF("tn_dana_gary", [...N("Creek Street. You came in over the little bridge from the photo on Dana's dresser. She didn't look at it going over. She looked at it after, in the mirror.")],
        [...N("Creek Street. A little bridge, a row of houses and a truck stop. That's Tanner Creek.")]),
      ["move", "lh_t_leah", "to:lh_house", { speed: "slow" }],
      ["move", "player", "to:24,7", { speed: "slow" }],
      ["face", "lh_t_leah", "up"], ["face", "player", "up"],
      ["camera", 21, 6],
      ...N("The third house. Somebody's painted it pink since. In the side yard there's a trampoline with a net around it, and a pink bike on its side in the grass, left the way bikes get left by people who'll be back in a minute."),
      say("Leah", "That's new."),
      say("Orion", "The trampoline?"),
      say("Leah", "All of it. We had a tire on a rope, on the maple."),
      ...N("There's no maple. There's a stump by the fence with a flowerpot on it."),
      say("Leah", "The Christmas he was home three days, he spent one of them hanging that tire. Dana and I used it till it rotted."),
      W(700),
      say("Leah", "That window was mine. The left one. You could see the bridge from it."),
      say("Leah", "I knew every truck that came through here by the noise it made on the bridge."),
      ...N("She has her hands in her pockets. She takes one out to point, and puts it back."),
      ["spawn", "lh_t_girl", "lh_girl", 23, 5, "down"],
      ...N("The front door opens. A girl of about eight comes out in rain boots and pajamas and stops when she sees two grown-ups on her sidewalk."),
      ["move", "lh_t_girl", "to:21,6", { speed: "walk" }], ["face", "lh_t_girl", "down"],
      ["gesture", "lh_t_leah", "wave"],
      ...N("Leah waves. The girl waves back with her whole arm, the way you do at eight, picks the bike up, and wheels it round the back of the house."),
      set("lh_bike"),
      ["move", "lh_t_girl", "to:19,4", { speed: "walk" }],
      ["despawn", "lh_t_girl"],
      W(900),
      say("Leah", "...Okay."),
      say("Leah", "I want a coffee. There's a truck stop. There's always a truck stop."),
      ["camera", "player"],
      ["together", ["lh_t_leah", "player"], "to:stop_door", { speed: "walk" }],
    ],
    lh_t_stop: [
      ["warp", "cc_tanner_stop", "entry"],
      ["bars", true],
      ["spawn", "lh_t_leah", "leah", 10, 7, "up"],
      ...N("Tanner Stop. Diesel and coffee. A rack of road atlases by the door that nobody has needed since phones."),
      ["together", ["lh_t_leah", "player"], "to:lh_booth", { speed: "walk" }],
      ["pose", "lh_t_leah", "sit", { at: [8, 1], face: "right" }],
      ["pose", "player", "sit", { at: [10, 1], face: "left" }],
      IF("here:cc_rhonda", [
        ["move", "cc_rhonda", "to:9,2", { speed: "walk" }],
        say("Rhonda", "Coffee, hon?"),
        ["prop", 9, 1, "coffee"],
        ["move", "cc_rhonda", "to:12,3", { speed: "walk", wait: false }],
      ], [["prop", 9, 1, "coffee"]]),
      say("Leah", "You're in his seat."),
      say("Orion", "Do you want to switch?"),
      say("Leah", "No."),
      say("Leah", "First morning he was home, he'd bring us here. Pancakes. He sat where you are so he could see the truck out the window."),
      say("Leah", "Dana got chocolate chip. I got whatever Dana got, until I was eleven. Then I got plain, to make a point."),
      say("Orion", "What point?"),
      say("Leah", "I don't remember. I was very committed to it."),
      ...N("She doesn't put sugar in her coffee, and then she does."),
      W(700),
      say("Leah", "Come look at something."),
      ["pose", "lh_t_leah", "stand"], ["pose", "player", "stand"],
    ],
    lh_t_phone: [
      ["warp", "cc_tanner", "stop_door"],
      ["bars", true],
      ["spawn", "lh_car", "sedan", 26, 8, "left"],
      ["spawn", "lh_t_leah", "leah", 19, 17, "right"],
      ["together", ["lh_t_leah", "player"], "to:lh_payphone", { speed: "walk" }],
      ["move", "player", "to:27,16", { speed: "walk" }],
      ["face", "lh_t_leah", "left"], ["face", "player", "left"],
      ...N("A payphone on the wall of the truck stop. The book's long gone. Somebody scratched a phone number into the paint, and somebody else scratched it out."),
      ["gesture", "lh_t_leah", "hold:phone"],
      ...N("Leah picks up the receiver and listens. Then she holds it out to you so you can hear it too. Dial tone."),
      say("Leah", "Still works."),
      W(700),
      say("Leah", "He called collect. Sundays. 'It's raining in Memphis. Put your mother on.'"),
      say("Leah", "Collect calls go on the bill with the town they came from. I read the phone bill. I was ten. Nobody reads the phone bill at ten."),
      say("Leah", "TANNER CREEK. Four times that year."),
      say("Orion", "That's twenty minutes from the house."),
      say("Leah", "Less, the way he drove."),
      W(900),
      ["gesture", "lh_t_leah", null],
      ...N("She hangs the receiver up. She leaves her hand on it."),
      say("Leah", "I never told Mom. I told Dana when I was twenty-six. She already knew."),
      say("Leah", "He called from Memphis this time. I looked up the weather after."),
      W(900),
      say("Leah", "It was raining in Memphis."),
      W(900),
      ...N("She takes her hand off the phone and puts it in yours."),
      say("Leah", "Take me home."),
    ],
    lh_t_home: [
      ["warp", "world", "cc_tanner"],
      ["lh_drive", true],
      ["music", "leah"],
      ...N("The road with no lines, then the road with lines. The heater ticks."),
      IF("sun:dusk,night", [...N("You put the headlights on at the county line.")], [...N("Fields on both sides, then the county line.")]),
      ["move", "player", "DDDRRRR"],
      say("Leah", "I married a man who comes home at five-thirty."),
      W(900),
      say("Leah", "I did that on purpose."),
      W(1200),
      ...N("A mile later she's asleep against the window, your sweatshirt from the back seat bunched up under her cheek. Her breath makes a small fog on the glass that comes and goes."),
      ["move", "player", "RRRRUUU"],
      ...N("At Main and Mill the light is red, with nobody coming either way. You wait it out anyway. She doesn't wake up."),
      ["lh_drive", false],
      ["warp", "ta_mercer_yard", 17, 7],
      ["spawn", "lh_car", "sedan", 16, 7, "up"],
      ["face", "player", "left"],
      ...N("In the drive you turn the engine off. You go round to her side, and you wait a while before you open the door."),
      set("lh_tanner"),
      ["quiet", false],
      ["bars", false], ["followers", true], ["calm", 30],
    ],
  });
})(window.GAME);

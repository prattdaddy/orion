// ORION Retro, weak-spots pass S: the main plot in Acts II and VI (content/x/94_spine.js). Prefix sp_.
// Brief: Design/WEAK-SPOTS.md ("S"). Report: Design/audit/W-S.md. Bible §1.2, §2, §2.1, §3.3, §9.0; TIME.md (every
// beat here plays at any hour, by script branches, never by NPC hours).
//
// Every beat is a once-only step event on a tile the required route crosses, or a call from an Act II/VI main-path
// script in arden.js. None gates progress, none fights, none is a cry beat. Act II asks out loud what moved; Act VI
// shows the thread being lost (Leah, the town, Evan) and lets the pull south arrive through Leah's own request.
//
// ACT II (Noise)
//   sp_a2_ridge  harrow_ridge, the plaza line in front of the station door (row 9), once the residual is real.
//                "Then what moved?" Elise won't say it until she can say all of it (her want). Nadia, if she's along
//                with the plate log, sends you to Cal's forty gigabytes for a routing code (sets up fg_boring).
//   sp_a2_phone  harrow_ridge, the road below the ridge (row 27): the phone finds a signal. Leah's texts and a call.
//                Her art room, Dana's square footage, the sink. "You liked your bench." Any hour (class, night, day).
//   sp_a2_draft  called from a2_turn_go (arden.js) before the table is laid out: the Ledger wants the plate story;
//                Nadia's want against the act's question. She sends NOT YET.
// ACT VI (Losing the Thread)
//   sp_a6_day    mercer_house, the study doorway (18,5), the first step out after the flood. "What day is it?"
//                Leah from the kitchen; Nadia has called the house.
//   sp_a6_counter lantern, a line across the room (x 17), before the Drop: the sign on the register. The town has
//                started closing ranks. Quiet variant while Martin's death is fresh.
//   sp_a6_evan   arden, the ring round the Lantern door and the kitchen alley door, after the Drop: Evan at the curb
//                (05:00-00:59) or his texts (01:00-04:59). The lab's form, "He tried", the gate motor.
//   sp_a6_nadia  college, the three tiles in front of the gate (row 13), after the fit: Nadia calls Leah, because
//                Leah asked her to (pays a6_leah_question's "Nadia called me. I asked her to.").
// FLAGS set here: sp_a2_ridge, sp_a2_phone, sp_a2_draft, sp_a6_day, sp_a6_counter, sp_a6_evan, sp_a6_nadia (read only
//   here). Read: has:residual_real, has:plate_record, highjump_dead, has:forty_gigs, a2_meridian (arden.js),
//   drop_done, has:southern_convergence (arden.js), cy_martin_died, cy_funeral_done (30_county.js), here:sarah,
//   here:pp_peg, here:gil (14_people.js).
(function (G) {
  for (const k of ["maps", "scripts", "items", "quests", "portraits"]) G[k] = G[k] || {};

  // Exact step tiles. Skips solid tiles and any tile that already holds an event or warp, so nothing here shares
  // a tile with another package's trigger (bible §9.0.5). Lines are chosen so that a skipped tile can't open a gap
  // the route could slip through (checked when written; see W-S.md).
  const solid = (ch) => (G.tiles[ch] || [0, 1])[1];
  const taken = (m, x, y) => [].concat(m.events || [], m.warps || []).some((o) => o.x === x && o.y === y);
  function steps(mapId, pts, script, cond) {
    const m = G.maps[mapId]; if (!m) return;
    for (const [x, y] of pts) {
      const ch = (m.tiles[y] || "")[x];
      if (!ch || solid(ch) || taken(m, x, y)) continue;
      (m.events = m.events || []).push({ x, y, on: "step", script, cond });
    }
  }
  const row = (y, x0, x1) => { const o = []; for (let x = x0; x <= x1; x++) o.push([x, y]); return o; };
  const col = (x, y0, y1) => { const o = []; for (let y = y0; y <= y1; y++) o.push([x, y]); return o; };

  const say = (who, t) => ["say", who, t];
  const N = (...lines) => lines.map((t) => ["say", null, t]);
  const S = (who, ...lines) => lines.map((t) => ["say", who, t]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (prompt, opts) => ["choice", prompt, opts];
  const set = (f) => ["set", f];
  const wait = (ms) => ["wait", ms];

  // ===========================================================================
  // Placement
  // ===========================================================================
  // Harrow Ridge: the station door lands you on 22,8; every way off the plaza crosses row 9 (x 16-29).
  steps("harrow_ridge", row(9, 16, 29), "sp_a2_ridge", "act==2&has:residual_real&!sp_a2_ridge");
  // The road down: rows 25-31 are the only way out, eight tiles wide. Row 27.
  steps("harrow_ridge", row(27, 19, 26), "sp_a2_phone", "act==2&sp_a2_ridge&!sp_a2_phone");
  // The Mercer house: the study's only door is 18,5. Act VI opens in the study (ec_boss).
  steps("mercer_house", [[18, 5]], "sp_a6_day", "act==6&!sp_a6_day&!has:southern_convergence");
  // The Lantern: the booth (19,2) is east of a full-height line at x 17 from the front door (11,9).
  steps("lantern", col(17, 1, 8), "sp_a6_counter", "act==6&!drop_done&!sp_a6_counter");
  // After the Drop (it lets you out at the booth): the front door lands on arden 13,19, the kitchen's back door on 13,13.
  steps("arden", [[12, 19], [14, 19], [13, 20]], "sp_a6_evan_main", "act==6&drop_done&!has:southern_convergence&!sp_a6_evan");
  steps("arden", [[12, 13], [14, 13], [13, 12]], "sp_a6_evan_alley", "act==6&drop_done&!has:southern_convergence&!sp_a6_evan");
  // The college: the only gate is 14-16,14; you reach it from 14-16,13.
  steps("college", row(13, 14, 16), "sp_a6_nadia", "act==6&has:southern_convergence&!sp_a6_nadia");

  Object.assign(G.scripts, {
    // =========================================================================
    // ACT II
    // =========================================================================
    sp_a2_ridge: [
      set("sp_a2_ridge"),
      ...N("While you were underground, the whole array turned a few degrees. Every dish at once."),
      say("Orion", "Then what moved?"),
      IF("party:elise", [
        say("Elise", "That one you're allowed. Go on. Out loud."),
        say("Orion", "A satellite and a maser. Two references that have never met. They both say the same second moved, by the same amount."),
        say("Elise", "So either both of them jumped at once, on two different kinds of physics—"),
        say("Orion", "Which they didn't."),
        say("Elise", "—or the thing that moved is something they both stand on."),
        CH(null, [
          ["\"The ground.\"", [say("Elise", "Or the time it's supposed to be.")]],
          ["\"The time it's supposed to be.\"", [say("Elise", "Or the ground.")]],
        ]),
        say("Elise", "The two things nobody checks."),
        say("Orion", "Because they're what you check against."),
        wait(700),
        ...S("Elise", "Write it down as a residual. It stays one until I can say the whole sentence in a room full of people who'd like me to be wrong."),
      ], [
        ...N("Two references that have never met, and both of them say the same second moved. Either both jumped at once, or the thing that moved is something they both stand on."),
      ]),
      IF("has:plate_record&!highjump_dead", [
        IF("party:nadia", [
          say("Nadia", "Meanwhile a federal account ran your plate the day it happened. I'd like those to turn out to be two different stories."),
          say("Orion", "So would I."),
          IF("party:cal", [
            say("Nadia", "Then the routing code first. Cal, your forty gigabytes."),
            say("Cal", "Now everybody wants the forty gigabytes."),
          ], [
            ...S("Nadia", "Then the routing code first. Cal Rourke at the service station has scanned half the paper this county ever threw out.",
              "Most of it's garbage. Routing codes live in garbage. Distribution lists. The pages nobody reads."),
          ]),
        ]),
      ]),
    ],
    sp_a2_phone: [
      set("sp_a2_phone"),
      ...N("Halfway down the ridge road you turn your phone back on. It finds a signal and goes off four times in a row. Leah, in capitals, the way she writes anything she means:",
        "DANA WANTS SQUARE FOOTAGE FOR THE BOARD.", "MEASURED IT MYSELF. 26 BY 22. DOES THE SINK COUNT", "ARE YOU UP A MOUNTAIN"),
      ["sfx", "phone"],
      IF("wd:mon,tue,wed,thu,fri&hour>=8&hour<16&!season:summer", [
        ...N("You call her. She picks up on the fourth ring, talking low. Behind her, twenty second graders are deciding something all at once."),
      ], [IF("time:night,late", [
        ...N("You call her. She picks up before the first ring is done. She was lying there with it."),
      ], [
        ...N("You call her. She picks up on the second ring."),
      ])]),
      say("Leah", "You were up a mountain."),
      say("Orion", "A ridge. They make you turn your phone off. The dishes can hear it."),
      say("Leah", "Does the sink count?"),
      CH(null, [
        ["\"Is it in the room?\"", [say("Leah", "It's in the room."), say("Orion", "Then it counts."), say("Leah", "That's what I told Dana.")]],
        ["\"The board won't count it.\"", [say("Leah", "Then the board can come and measure it. I told Dana it counts.")]],
      ]),
      say("Leah", "What happened up there?"),
      say("Orion", "It's real. The thing at work. Their clock saw it too, and their clock has never heard of a satellite."),
      say("Leah", "So it isn't your bench."),
      wait(900),
      say("Leah", "You liked your bench."),
      ...N("You did. You do."),
      IF("wd:mon,tue,wed,thu,fri&hour>=8&hour<16&!season:summer", [
        say("Leah", "Tell me the rest at the table. Somebody in here is crying about a crayon. Go."),
      ], [
        say("Leah", "Come home and tell me the rest at the table."),
      ]),
    ],
    // From a2_turn_go, before the table. Nadia is in the party there (ln_booth only turns with her along).
    sp_a2_draft: [
      set("sp_a2_draft"),
      ...N("Before she clears the table, Nadia's phone lights up. She reads it, turns it face down, then turns it back over and shows you.",
        "From the Ledger desk: 500 WORDS ON THE PLATE CAMERAS? FED ANGLE. WE CAN RUN IT THIS WEEK."),
      say("Nadia", "I could file that in an hour. Federal contractor account searched local man's plate. Every word true."),
      say("Orion", "So file it."),
      ...S("Nadia", "It's true and it's half. I know an account looked. I don't know who's behind it, or why.",
        "If I run the half I've got, the other half stops answering the phone."),
      say("Orion", "Has that happened to you?"),
      say("Nadia", "Once."),
      ...N("She types two words, NOT YET, and sends them before she can change her mind."),
      say("Nadia", "They hate that. Okay. Show me everything."),
    ],

    // =========================================================================
    // ACT VI
    // =========================================================================
    sp_a6_day: [
      set("sp_a6_day"),
      IF("time:night,late", [...N("Leah is still up, in her robe at the kitchen table, the lamp pulled down low.")],
        [IF("wd:mon,tue,wed,thu,fri&hour>=7&hour<16&!season:summer", [...N("Leah is at the kitchen table on a school day. She took the week. A sub has her room.")], [...N("Leah is at the kitchen table.")])]),
      say("Leah", "Orion. What day is it?"),
      IF("wd:wed", [say("Orion", "Thursday.")], [say("Orion", "Wednesday.")]),
      ...N("She waits to see if you'll fix it. You don't have anything to fix it with."),
      say("Leah", "It's {weekday}."),
      say("Leah", "That's all. I wanted to know if you knew."),
      wait(900),
      say("Leah", "Nadia called the house. She says bring your patience. She's run out."),
    ],
    sp_a6_counter: [
      set("sp_a6_counter"),
      ...N("Taped to the register, on the back of a menu, in marker: NO FILMING. EAT OR GO."),
      IF("cy_martin_died&!cy_funeral_done", [
        ...N("Nobody's eating much today."),
      ], [
        IF("here:sarah", [
          say("Sarah", "Man with Michigan plates had a camera on a stick in Booth Four. Bev asked him what he was having until he left."),
          say("Sarah", "Gil wrote the sign. He's been waiting his whole life to put up a sign about cameras."),
        ], [
          say("Peg", "Man with Michigan plates had a camera on a stick in Booth Four. Bev asked him what he was having until he left."),
          say("Peg", "Gil wrote the sign. He's been waiting his whole life to put up a sign about cameras."),
        ]),
        IF("here:gil", [...N("At the counter, Gil doesn't look up from his plate. He looks like a man whose day has gone well.")]),
      ]),
    ],
    sp_a6_evan: [
      set("sp_a6_evan"),
      IF("time:late", [
        ...N("On the sidewalk you check your phone. Two texts from Evan, from before midnight. You didn't hear them come in.",
          "CORPORATE SENT THE WHOLE LAB A FORM. \"HAVE YOU DISCUSSED BENCH DATA WITH O. MERCER OUTSIDE WORK.\" I PUT \"HE TRIED.\"",
          "GATE MOTOR'S GOING AGAIN. SOME MORNING YOU'RE UP AT SIX, COME HOLD THE LIGHT."),
        ...N("You start to write back. It's {time}. You put the phone away."),
      ], [
        ...N("A truck pulls in to the curb and stops with two wheels on it. Evan gets out and leaves the engine running."),
        say("Evan", "Leah said you'd be here. I'm not parking."),
        say("Orion", "I've got the college."),
        say("Evan", "I didn't say get in."),
        say("Evan", "Corporate sent the whole lab a form. 'Have you discussed bench data with O. Mercer outside work.'"),
        say("Orion", "What did you put?"),
        say("Evan", "I put 'He tried.'"),
        wait(700),
        say("Evan", "Somebody rang the front desk asking for 'the friend.' Dennis told them nobody here has friends."),
        say("Orion", "I'm sorry."),
        say("Evan", "Don't be sorry. Gate motor's going again. Some morning you're up at six, come hold the light."),
        CH(null, [
          ["\"Some morning.\"", [say("Evan", "Some morning. Okay.")]],
          ["\"Not now. I can't.\"", [say("Evan", "It'll still be broken. It's a gate motor.")]],
        ]),
        ["despawn", "sp_evan"],
        ...N("He gets back in, winds the window up most of the way, and pulls out."),
        ["move", "sp_evan_truck", "LLLL", { wait: false }],
      ]),
    ],
    // where the truck stops: Main Street outside the Lantern, or the road behind it for the kitchen door
    sp_a6_evan_main: [
      IF("!time:late", [["spawn", "sp_evan_truck", "car", 16, 20, "left"], ["spawn", "sp_evan", "evan", 15, 19, "left"], ["face", "player", "sp_evan"]]),
      ["call", "sp_a6_evan"],
    ],
    sp_a6_evan_alley: [
      IF("!time:late", [["spawn", "sp_evan_truck", "car", 16, 11, "left"], ["spawn", "sp_evan", "evan", 15, 12, "left"], ["face", "player", "sp_evan"]]),
      ["call", "sp_a6_evan"],
    ],
    sp_a6_nadia: [
      set("sp_a6_nadia"),
      IF("party:nadia", [
        ...N("At the gate Nadia stops and takes out her phone."),
        say("Nadia", "When I called the house, Leah asked me to call her when it said something."),
        say("Orion", "What are you going to tell her?"),
        say("Nadia", "What it said. South. Not what it means. That part's yours."),
        ...N("She walks a few steps off with the phone. It's a short call. You don't hear any of it."),
        say("Nadia", "She says come home."),
      ], [
        ...N("At the gate your phone buzzes. Nadia: CALLED LEAH. SHE ASKED ME TO, WHEN IT SAID SOMETHING. TOLD HER WHAT IT SAID. NOT WHAT IT MEANS.",
          "A second one: SHE SAYS COME HOME."),
      ]),
    ],
  });
})(window.GAME);

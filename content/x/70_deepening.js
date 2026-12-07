// ORION Retro, deepening package: main-path depth for Acts I, VI and VII. Prefix dp_. No quests.
// Story bible: Design/STORY-BIBLE.md §1.2 (knowledge), §3.3 (beat placement), §8 (length plan), §9.0 (package rules).
//
// Act I  (Ordinary Things): four short interludes on routes the player must walk, so home, Leah, Evan and the town
//         are known before the story turns. Nothing here gates progress; each plays once.
//   dp_walk   Monday morning: Leah waits at the end of the walk with your lunch; you walk her to Main Street.
//   dp_lunch  Lunch with Evan in the field lab break room (after the first real fault is fixed). The breaker trips;
//             you reset it at the panel and move the coffee maker to a circuit nobody uses. (A short required task.)
//   dp_dusk   The walk home: Main Street at the real hour and in the real weather, and a number nobody else knows.
//   dp_dishes After Leah's question at the table: the dishes, then bed.
// Act VI (Losing the Thread): the fit nearly dies. At the observatory door Elise learns the college has cut Hale Hall
//         to "reduced services"; her 61-hour run is cooking in the basement. A short dungeon, dp_machine (three real
//         faults, an echo of Act I), and a boss: An Abundance of Caution. Then the existing fit scene plays upstairs.
// Act VII (South): between the coastal station and the traverse, the ice shelf (dp_south_shelf): flag a route, a
//         storm comes down (night tint, two fights and Condition One), and a camp in the lee of a rock
//         (dp_south_camp) where the party talks. The vehicle is still with them; the farewell stays where it was.
//
// Hooks, all on existing maps by push (no existing data is rewritten):
//   mercer_house: step 3,5 (dishes; tn_tuesday shares the tile under act==2, conds are disjoint)
//   arden:        step 7,33 = mercer_out landing (walk; ar_leah_back / a5_walk share it under leah_out / act==5)
//                 step column x=29 (dusk)
//   field_lab:    step on every floor tile (lunch; tn_b4_first shares 11,8 under a1_residual, disjoint)
//   tn_break_room (P2's map): Evan at lunch, the breaker panel, a re-tint step
//   college:      step 15,6 in front of the observatory door (machine room)
//   south_traverse: step 1,2 = the traverse entry, which the station vehicle's warp lands on (the shelf)
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "quests", "disciplines", "portraits"]) G[k] = G[k] || {};

  // ===========================================================================
  // Placement helpers (bible §9.0 rule 5)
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
  // Step events on exact tiles (a landing tile or a full crossing line). Skips solid tiles. Used only where any other
  // event on the same tile runs under a cond that can't hold at the same time (listed in the header above).
  function stepsAt(mapId, pts, script, cond) {
    const m = G.maps[mapId]; if (!m) return;
    for (const [x, y] of pts) { const ch = (m.tiles[y] || "")[x]; if (!ch || solid(ch)) continue; (m.events = m.events || []).push({ x, y, on: "step", script, cond }); }
  }
  const column = (mapId, x) => { const m = G.maps[mapId]; const out = []; if (!m) return out; for (let y = 0; y < m.tiles.length; y++) out.push([x, y]); return out; };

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
  const obj = (t) => ["objective", t];
  const call = (s) => ["call", s];
  // T0, real time: Orion's shift off the real clock in Arden (same buckets as arden.js): late 01-05 can't sleep,
  // night 21-01 nights this week, weekend called in, second a weekday from 11:00, day a weekday 05-11.
  const SHIFT = (o) => IF("time:late", o.late, [IF("time:night", o.night, [IF("wd:sat,sun", o.weekend, [IF("hour>=11", o.second, o.day)])])]);
  // "Morning, Orion." / "Afternoon, ..." / "Evening, ..." by the real hour
  const WET = "weather:rain,drizzle,storm";   // the real weather on the current map (E2)
  const HELLO = (who, rest) => IF("hour>=5&hour<12", [say(who, "Morning, " + rest)], [IF("time:afternoon", [say(who, "Afternoon, " + rest)], [say(who, "Evening, " + rest)])]);
  const mv =(who, path, noWait) => (noWait ? ["move", who, path, { wait: false }] : ["move", who, path]);
  const em = (who, kind) => ["emote", who, kind];
  const face = (who, d) => ["face", who, d];
  const W = (ms) => ["wait", ms];
  const tint = (t) => ["tint", t];
  const music = (t) => ["music", t];
  const pan = (x, y) => (y == null ? ["pan", x] : ["pan", x, y]);
  const chests = {};
  function chest(flag, text, items) {
    chests[flag] = [...N(...[].concat(text)), ...items.map(([i, n]) => give(i, n)), ["sfx", "item"], set(flag)];
    return { on: "act", script: flag, cond: "!" + flag };
  }
  const at = (x, y, e) => Object.assign({ x, y }, e);
  const lore = (id, text) => { G.scripts[id] = N(...[].concat(text)); return { on: "act", script: id }; };

  Object.assign(G.portraits, { Driver: G.portraits.Driver || "south_driver" });

  // ===========================================================================
  // ACT I: ORDINARY THINGS
  // ===========================================================================
  // --- Monday morning: walk Leah to Main Street -------------------------------
  // Leah's own goodbye (a1_leah_morning) has just played; she went out the front door. The house's front-door warp
  // lands on arden 7,33, and a landing runs that tile's step event: she's waiting at the end of the walk.
  addNpc("arden", { id: "dp_leah_walk", x: 9, y: 33, look: "leah", dir: "left", talk: "dp_leah_walk_talk", cond: "dp_walk_on" });
  stepsAt("arden", [[7, 33]], "dp_walk", "act==1&a1_leah_am&!a1_at_lab&!dp_walk");
  // The walk's beats, on the route the player walks with her behind them (F, weak-spot pass). Maple Street is rows
  // 32-34; Mill Street runs north at x=27-28; every way north to Main Street crosses rows 19-22, and anyone arriving
  // from the overworld lands on Main, so dp_walk_main always ends the walk before the lab.
  // Area step events (engine: e.area = [x0, y0, x1, y1]); each anchor is a free road/grass tile inside its area, so
  // later packages' free-tile checks don't move their own events off Maple Street.
  const area = (x, y, a, script, cond) => { const m = G.maps.arden; if (m) (m.events = m.events || []).push({ x, y, on: "step", area: a, script, cond }); };
  area(10, 34, [10, 32, 11, 34], "dp_walk_hale", "act==1&dp_walk_on&!dp_wb_hale");
  area(17, 34, [17, 32, 18, 34], "dp_walk_paint", "act==1&dp_walk_on&!dp_wb_paint");
  area(25, 34, [24, 32, 25, 34], "dp_walk_mill", "act==1&dp_walk_on&!dp_wb_mill");
  area(29, 30, [26, 24, 29, 31], "dp_walk_mill", "act==1&dp_walk_on&!dp_wb_mill");
  area(1, 22, [1, 19, 62, 22], "dp_walk_main", "act==1&dp_walk_on");

  Object.assign(G.scripts, {
    dp_walk: [
      set("dp_walk"), set("dp_walk_on"),
      music("leah"),
      ...N("Leah is at the end of the walk with two paper bags. She holds one out without looking up from the receipt."),
      say("Leah", "You forgot your lunch."),
      say("Orion", "I didn't know I had a lunch."),
      // T0: the walk plays at the real hour. After dark she's walking you, not the other way round, and turns back at Main.
      IF("hour>=5&hour<11", [say("Leah", "That's how lunch works. Somebody makes it and you find out at noon.")],
        [say("Leah", "That's how lunch works. Somebody makes it and you find out at your break.")]),
      IF("kissed_leah", [
        ...N("She hooks her arm through yours like it's a decision she made a long time ago and hasn't had a reason to revisit."),
        SHIFT({
          day: [say("Leah", "Walk me to the corner. School's on your way. Sort of.")],
          second: [say("Leah", "Walk me to the corner. School's on your way. Sort of.")],
          night: [say("Leah", "I'll walk you to the corner. I want the air.")],
          late: [say("Leah", "I'll walk you to the corner. I'm up now anyway.")],
          weekend: [say("Leah", "Walk me to the corner. I'm getting a coffee on Main before Harlan.")],
        }),
      ], [
        say("Leah|sad", "You checked your phone."),
        say("Orion", "I did."),
        say("Leah", "Walk me to the corner and we'll call it even."),
      ]),
      set("dp_bag"),
      // F (weak-spot pass): the walk is yours to walk. She falls in behind you (["escort"]) and each stretch of the
      // route plays its own beat (dp_walk_hale, dp_walk_paint, dp_walk_mill); Main Street ends it (dp_walk_main).
      mv("dp_leah_walk", "L"), face("dp_leah_walk", "right"),
      ["escort", "dp_leah_walk"],
      obj("To the corner of Main and Mill, with Leah: east along Maple Street, then north up Mill Street."),
    ],
    // past Mrs. Hale's
    dp_walk_hale: [
      set("dp_wb_hale"),
      IF("time:late", [
        ...N("Mrs. Hale's house is dark. Leah waves at it anyway, out of habit."),
      ], [IF("time:night", [
        ...N("Mrs. Hale's porch light is on and the rest of the house is dark. She's in bed by nine."),
      ], [IF("here:hale", [
        face("hale", "down"),
        HELLO("Mrs. Hale", "Orion. Supposed to turn cold by Thursday."),
        HELLO("Leah", "Mrs. Hale. I'll bring your casserole dish back this week."),
        say("Mrs. Hale", "Keep it, honey. I've got eleven."),
      ], [
        ...N("Mrs. Hale's porch is empty. Leah waves at the front window anyway, out of habit."),
      ])])]),
    ],
    // halfway along Maple Street
    dp_walk_paint: [
      set("dp_wb_paint"),
      IF("wd:sat", [
        say("Leah", "It's Saturday."),
        say("Orion", "It is."),
      ], [
        say("Leah", "Saturday."),
        say("Orion", "Saturday what?"),
      ]),
      say("Leah", "You said Saturday about the study. The paint swatch has been taped to that wall long enough to fade."),
      say("Orion", "It's called Cloud Gray. It was always faded."),
      say("Leah|happy", "That's not how paint works, and you know it."),
      say("Orion", "I said a Saturday."),
      say("Leah", "You're a technician. Be specific."),
    ],
    // the corner of Maple and Mill
    dp_walk_mill: [
      set("dp_wb_mill"),
      ...N("At the corner of Mill Street she stops to let a pickup go by, though it's nowhere near."),
      call("dp_walk_memphis"),
    ],
    dp_walk_memphis: [
      set("dp_wb_mill"),
      say("Leah", "Dad called last night. He's doing the Memphis run again."),
      say("Orion", "He's sixty-eight."),
      say("Leah", "He says the road's the only place he can hear himself think. I said he could think in a chair like everybody else."),
      say("Orion", "What'd he say?"),
      say("Leah", "He said he'd call from Memphis."),
      W(700),
      say("Leah", "He won't."),
      W(500),
      // T0: her forecast follows the shift you're on
      SHIFT({
        day: [say("Leah", "You'll be home at five-thirty. You're always home at five-thirty.")],
        second: [say("Leah", "You'll be home at twelve-thirty. I'll be asleep. I'll know anyway.")],
        night: [say("Leah", "You'll be home at seven-thirty. I'll have the coffee on before I go.")],
        late: [say("Leah", "You'll be home at five-thirty. You're always home at five-thirty.")],
        weekend: [say("Leah", "You'll be home at five-thirty. Even on a {weekday}. You're always home at five-thirty.")],
      }),
      ...N("She says it like the weather."),
      SHIFT({
        day: [say("Orion", "Five-forty, some days.")],
        second: [say("Orion", "Twelve-forty, some nights.")],
        night: [say("Orion", "Seven-forty, some mornings.")],
        late: [say("Orion", "Five-forty, some days.")],
        weekend: [say("Orion", "Five-forty, some days.")],
      }),
      say("Leah|happy", "I round down."),
    ],
    // Main Street (any tile of it): the corner, and she goes on alone. A beat you walked past plays here first.
    dp_walk_main: [
      ["escort", null],
      IF("!dp_wb_mill", [call("dp_walk_memphis")]),
      face("dp_leah_walk", "up"),
      // T0: Main Street at the real hour
      IF("hour>=5&hour<12", [...N("Main Street in the morning: the bakery's door propped open, a delivery truck double-parked outside the Mart, the light at Main and Mill red for nobody in particular.")], [
        IF("time:afternoon", [...N("Main Street after lunch: the bakery down to rye, a delivery truck double-parked outside the Mart, the light at Main and Mill red for nobody in particular.")], [
          IF("time:evening", [...N("Main Street at suppertime: the bakery dark, half the Lantern's lot full, the light at Main and Mill red for nobody in particular.")], [
            IF("time:night", [...N("Main Street at night: the bakery dark, the Lantern's sign still on, the light at Main and Mill red for nobody in particular.")],
              [...N("Main Street in the middle of the night: every window dark but the Lantern's, and the light at Main and Mill blinking yellow for nobody.")]),
          ]),
        ]),
      ]),
      SHIFT({
        day: [say("Leah", "Seven. Dinner."), say("Orion", "Seven.")],
        second: [say("Leah", "Plate. Fridge."), say("Orion", "Plate. Fridge.")],
        night: [say("Leah", "Seven-thirty. Coffee."), say("Orion", "Seven-thirty.")],
        late: [say("Leah", "Seven. Dinner."), say("Orion", "Seven.")],
        weekend: [say("Leah", "Seven. Dinner."), say("Orion", "Seven.")],
      }),
      IF("kissed_leah", [em("dp_leah_walk", "heart")], [say("Leah", "And don't check your phone at the table. The table's mine.")]),
      IF("time:night,late", [...N("She turns back for home, hands in her pockets.")]),
      mv("dp_leah_walk", "LLLL"),
      unset("dp_walk_on"),
      music("town"),
      obj("Work: Arden Field Systems, Bench 03. East along Main Street to Plant Road, the next road heading north. Follow it to the end."),
    ],
    // at night she's walking you (she has nowhere to be); otherwise she's the one with a start time
    dp_leah_walk_talk: [IF("time:night,late", [say("Leah", "Keep walking. You'll be late, and Evan will make it a whole thing.")],
      [say("Leah", "Keep walking. I'm not late yet. You might be.")])],
  });

  // --- Lunch with Evan: the break room ---------------------------------------------
  // After the first real fault is fixed (any of the three), the next step anywhere in the lab is lunch.
  {
    const lab = G.maps.field_lab;
    if (lab) {
      const floor = [];
      for (let y = 0; y < lab.tiles.length; y++) for (let x = 0; x < lab.tiles[y].length; x++) {
        const ch = lab.tiles[y][x]; if (solid(ch) || ch === "D") continue; floor.push([x, y]);
      }
      for (const f of ["fix_ground", "fix_logger", "fix_antenna"]) stepsAt("field_lab", floor, "dp_lunch", `act==1&${f}&!a1_residual&!dp_lunch`);
    }
  }
  addNpc("tn_break_room", { id: "dp_evan_lunch", x: 10, y: 3, look: "evan", dir: "left", talk: "dp_evan_lunch_talk", cond: "dp_lunch&!dp_lunch_done" });
  addEvent("tn_break_room", { x: 9, y: 1, on: "act", script: "dp_panel", cond: "act==1&dp_br_dark&!dp_br_fixed" });
  stepsAt("tn_break_room", [[5, 6]], "dp_br_retint", "dp_br_dark&!dp_br_fixed");
  // after the lunch talk (dp_lunch_sit), the first step anywhere in the room: the breaker trips
  {
    const br = G.maps.tn_break_room, floor = [];
    if (br) for (let y = 0; y < br.tiles.length; y++) for (let x = 0; x < br.tiles[y].length; x++) { const ch = br.tiles[y][x]; if (!solid(ch) && ch !== "D") floor.push([x, y]); }
    stepsAt("tn_break_room", floor, "dp_lunch_dark", "act==1&dp_lunch_sat&!dp_br_dark");
  }

  Object.assign(G.scripts, {
    dp_lunch: [
      set("dp_lunch"),
      ...N("Evan appears at your elbow with a brown paper bag and his own thermos."),
      // T0: whatever the real hour, it's his lunch (nights and second shift call it lunch too); before ten it's early
      IF("hour>=5&hour<10", [
        say("Evan", "Break."),
        say("Orion", "I'm in the middle of—"),
        say("Evan", "You're in the middle of a clock. It'll still be wrong in half an hour. Come on. We'll eat our lunches at breakfast like animals."),
      ], [
        say("Evan", "Lunch."),
        say("Orion", "I'm in the middle of—"),
        say("Evan", "You're in the middle of a clock. It'll still be wrong in half an hour. Come on."),
      ]),
      ["sfx", "door"], ["warp", "tn_break_room", 5, 6],
      // Dennis keeps weekday hours (14_people.js); the soup is in the microwave either way
      IF("here:dennis", [...N("The break room: two tables, a coffee maker older than the badge readers, and Dennis, who is microwaving soup at a level of concentration usually reserved for surgery.")],
        [...N("The break room: two tables, a coffee maker older than the badge readers, and somebody's soup going round in the microwave with nobody watching it.")]),
      say("Evan", "Far table. Mine's the chair that doesn't wobble."),
      obj("Lunch: sit down with Evan at the far table."),
    ],
    // the lunch itself, when you go over to him (F: split from dp_lunch so the player walks to the table)
    dp_lunch_sit: [
      face("dp_evan_lunch", "left"),
      IF("dp_bag", [
        ...N("Leah's bag. She's drawn on it in marker, like she always does. Today it's a clock with a face, sticking its tongue out at you."),
        ...N("Inside: a turkey sandwich, an apple, and a note on an index card. YOU'LL FIX IT. EAT FIRST."),
      ], [...N("You didn't bring anything. Evan pushes half his sandwich across the table without comment.")]),
      ...N("Evan unpacks his: a sandwich with the crusts cut off, carrot sticks in a bag, and a note in purple crayon. DAD. CARROTS. I WILL KNOW."),
      say("Evan", "Josie's week. She packs it now. She checks the bag when I get home."),
      say("Orion", "So eat the carrots."),
      say("Evan|tired", "I'm going to eat the carrots. I just want it on the record that I was ambushed."),
      W(500),
      say("Evan", "So what's it doing? Your clock."),
      say("Orion", "Four-point-eight milliseconds, all three systems, at three-seventeen in the morning. Then it's gone. One fault down. Two to go."),
      say("Evan", "And when you've fixed all three it'll be gone, and you'll put it in the log, and you'll go home."),
      say("Orion", "That's the plan."),
      // T0: Evan's Tuesdays, on whatever real day this is
      IF("wd:mon", [say("Evan", "Good plan. Tomorrow's Tuesday.")], [
        IF("wd:tue", [say("Evan", "Good plan. It's Tuesday.")], [say("Evan", "Good plan. Hold out for Tuesday.")]),
      ]),
      say("Orion", "What's Tuesday got to do with it?"),
      ...S("Evan", "Best day of the week. Monday's got the whole weekend's problems. Wednesday's got meetings. Thursday's basically Friday, and Friday's Friday.",
        "Tuesday, nothing happens. Nobody's ever been fired on a Tuesday. Nobody's ever had a great idea on a Tuesday. It's beautiful."),
      say("Orion", "That's your whole philosophy."),
      say("Evan", "My dad had big theories. I've got Tuesdays. I like my odds."),
      set("dp_lunch_sat"),
      obj("Back to work when you're done. The bench is through the left-hand door."),
    ],
    // the next step after lunch: you get up, and the room's one circuit gives out
    dp_lunch_dark: [
      // the coffee maker and the microwave share a circuit, and have since before anyone in this room was hired
      IF("here:dennis", [...N("Behind you, somebody starts the coffee maker. Dennis's soup has forty seconds left.")],
        [...N("Behind you, somebody starts the coffee maker. The soup nobody's watching has forty seconds left.")]),
      ["sfx", "static"], tint("night"),
      ...N("The lights go out. The fridge stops humming. The microwave stops mid-beep, which is somehow worse."),
      em("dp_evan_lunch", "..."),
      say("Evan|tired", "Every day. Every single day."),
      IF("here:dennis", [
        em("tn_dennis", "sweat"),
        say("Dennis", "Wasn't me."),
        say("Evan", "It's always you, Dennis. It's the soup and the coffee. It's been the soup and the coffee since before I got here."),
      ], [say("Evan", "It's the soup and the coffee. Whoever's soup that is. It's been the soup and the coffee since before I got here.")]),
      set("dp_br_dark"),
      obj("The breaker panel: behind the binder shelf, top right, next to the TV."),
    ],
    dp_br_retint: [tint("night"), ...N("Still dark in here. The panel's behind the binder shelf, next to the TV.")],
    dp_panel: [
      ...N("You move an armful of binders off the shelf. Behind them: the breaker panel.",
        "Thirty circuits, labelled in four different handwritings across three decades.",
        "Circuit 9, in faded marker: BREAK RM (DON'T RUN MICRO + COFFEE). It has tripped. Of course it has."),
      ["sfx", "door"], tint("none"),
      ...N("You reset it. The fridge shudders back to life. The microwave, unbelievably, finishes its beep."),
      ...N("Then you read the rest of the panel, because you can't not.",
        "Circuit 14 is the outlet by the door. As far as you can tell it has powered nothing since the building was rewired."),
      ...N("You unplug the coffee maker, carry it six feet, and plug it in by the door. You make a new label with Evan's pen: 9 — MICRO. 14 — COFFEE. —O.M."),
      set("dp_br_fixed"),
      face("player", "left"), face("dp_evan_lunch", "left"),
      say("Evan", "Twenty-two years that's been happening."),
      say("Orion", "Nobody asked."),
      say("Evan", "Nobody asks."),
      W(500),
      say("Evan", "Okay. Back to your sad clock. It missed you."),
      mv("dp_evan_lunch", "DDD"), mv("dp_evan_lunch", "D"),
      set("dp_lunch_done"),
      ...N("You finish the apple."), ["heal"],
      call("dp_main_obj"),
    ],
    dp_evan_lunch_talk: [
      IF("!dp_lunch_sat", [call("dp_lunch_sit")], [IF("dp_br_dark&!dp_br_fixed", [say("Evan", "Panel's behind the binders. I'd do it, but I'm eating my carrots in the dark, which is a whole thing.")],
        [IF("wd:mon", [say("Evan", "Tuesday tomorrow. Hold on to that.")], [
          IF("wd:tue", [say("Evan", "It's Tuesday. Hold on to that.")], [say("Evan", "Tuesday's coming. Hold on to that.")]),
        ])])]),
    ],
    // Puts the Act I objective back after lunch (mirrors fl_check and the arden.js objective chain).
    dp_main_obj: [
      IF("!a1_residual", [call("fl_check")], [
        IF("!read_pdf", [obj("Coffee and a terminal that isn't work's: the Lantern on Main Street (the computer in the back-left corner), or the study computer at home.")], [
          IF("!a1_compare", [obj("Back to bench 03. Put the Harrow Ridge appendix next to your capture.")], [
            IF("!a1_elise", [obj("Call Elise Warren on the lab telephone (back row, right, the beige one).")],
              [obj("Go home. Leah's waiting. (The Mercer house, Maple Street, south-west Arden.)")]),
          ]),
        ]),
      ]),
    ],
  });

  // --- The walk home in the rain: Main Street ---------------------------------------
  // Every way home from the lab crosses x=29 (Plant Road and the lab sit east of it; Maple Street is west). Only the
  // Main Street half of that line (rows 0-27): crossing it down on Maple put "Main Street..." and "Down on Maple
  // Street your porch light" in the wrong place (F, weak-spot pass). A walk home through the park skips it.
  stepsAt("arden", column("arden", 29).filter(([, y]) => y >= 19 && y <= 27), "dp_dusk", "act==1&a1_elise&!a1_leah_pm&!dp_dusk");
  Object.assign(G.scripts, {
    dp_dusk: [
      set("dp_dusk"),
      // T0: the walk home plays under the real sky (no forced tint), at the real hour, in the real weather
      IF(WET, [
        IF("time:early", [...N("Main Street in the rain, before the town's properly up. The bakery's lit. The Mart isn't.")], [
          IF("time:morning", [...N("Main Street in the rain, mid-morning. The bakery has a line. The Mart's lights are on for nobody.")], [
            IF("time:afternoon", [...N("Main Street in the rain, mid-afternoon. The bakery's down to rye. The Mart's lights are on for nobody.")], [
              IF("time:evening", [...N("Main Street in the rain, suppertime. The bakery's dark. The Mart's lights are on for nobody.")], [
                IF("time:night", [...N("Main Street in the rain, late. The bakery's dark. The Mart's lights are on for nobody.")],
                  [...N("Main Street in the rain at {time}. Everything's dark but the Lantern, and the light at Main and Mill is blinking yellow.")]),
              ]),
            ]),
          ]),
        ]),
      ], [
        IF("time:early", [...N("Main Street before the town's properly up. The bakery's lit. The Mart isn't.")], [
          IF("time:morning", [...N("Main Street, mid-morning. The bakery has a line. The Mart's lights are on for nobody.")], [
            IF("time:afternoon", [...N("Main Street, mid-afternoon. The bakery's down to rye. The Mart's lights are on for nobody.")], [
              IF("time:evening", [...N("Main Street at suppertime. The bakery's dark. The Mart's lights are on for nobody.")], [
                IF("time:night", [...N("Main Street, late. The bakery's dark. The Mart's lights are on for nobody.")],
                  [...N("Main Street at {time}. Everything's dark but the Lantern, and the light at Main and Mill is blinking yellow.")]),
              ]),
            ]),
          ]),
        ]),
      ]),
      pan(13, 18),
      IF("sun:dusk", [...N("The Lantern's sign flickers on: the L first, then the rest of it, then the L again, like it's checking.")],
        [...N("The Lantern's sign buzzes in the window: the L, then the rest of it, then the L again, like it's checking.")]),
      IF("time:late", [...N("Through the front window, Sarah alone at the counter with the crossword.")], [
        IF("time:night", [...N("Through the front window, Martin at the counter, where he is every night.")],
          [...N("Through the front window, Booth Four. Three heads, the same three as always, arguing about something with their whole hands.")]),
      ]),
      pan(22, 17),
      IF("time:late", [...N("At St. Brigid's, a lamp is on in the rectory window. Father Kline keeps late hours, or early ones. You've been nodding to each other since the year you and Leah bought the house on Maple, and never said much more than that.")], [
        IF("time:early", [
          IF(WET, [...N("Father Kline is unlocking the side door of St. Brigid's for morning Mass, an umbrella wedged under one arm. He lifts a hand. You lift one back.")],
            [...N("Father Kline is unlocking the side door of St. Brigid's for morning Mass. He lifts a hand. You lift one back.")]),
        ], [
          IF(WET, [...N("Father Kline is locking the side door of St. Brigid's with an umbrella wedged under one arm. He lifts a hand. You lift one back.")],
            [...N("Father Kline is locking the side door of St. Brigid's. He lifts a hand. You lift one back.")]),
        ]),
        IF("hour>=5&hour<12", [...N("You've been nodding to each other since the year you and Leah bought the house on Maple. Neither of you has ever said more than 'morning.'")], [
          IF("time:afternoon", [...N("You've been nodding to each other since the year you and Leah bought the house on Maple. Neither of you has ever said more than 'afternoon.'")],
            [...N("You've been nodding to each other since the year you and Leah bought the house on Maple. Neither of you has ever said more than 'evening.'")]),
        ]),
      ]),
      pan("player"),
      ...N("03:17:12. You've been carrying it since you sat down at the bench, like a stone in your pocket."),
      ...N("Nobody on Main Street knows it's there. You find you like them for that."),
      pan(7, 31),
      IF("sun:day", [...N("Down on Maple Street your porch light is on in broad daylight. Leah leaves it on until you're home.")],
        [...N("Down on Maple Street your porch light is on. Leah turns it on at six whether you're late or not.")]),
      pan("player"),
    ],
  });

  // --- The dishes, then bed ---------------------------------------------------------
  // Leah's question at the kitchen table (a1_leah_night) sets a1_leah_pm. The bedroom door (3,5) is the only way to bed.
  stepsAt("mercer_house", [[3, 5]], "dp_dishes", "act==1&a1_leah_pm&!dp_dishes");
  Object.assign(G.scripts, {
    dp_dishes: [
      set("dp_dishes"),
      say("Leah", "Dishes first. Then bed. That's the rule."),
      face("player", "down"),
      mv("player", "DRRRDDLL"), face("player", "up"),
      mv("leah_pm", "ULL"), face("leah_pm", "up"),
      music("leah"),
      IF("told_leah", [
        IF("hour>=5&hour<12", [...N("You wash. Leah dries. The kitchen radio is on low: the farm report, then the weather, then the farm report again.")],
          [...N("You wash. Leah dries. The kitchen radio is on low: a ballgame from somewhere west, between two teams neither of you cares about.")]),
        say("Leah", "Four-point-eight milliseconds."),
        say("Orion", "Four-point-eight."),
        say("Leah", "Is that a lot?"),
        say("Orion", "For a clock, it's huge. You'd never notice it."),
        W(700),
        say("Leah", "Then it's a lot."),
        ...N("She hands you the last bowl, and takes it back when you've rinsed it, and dries it twice."),
      ], [
        ...N("You wash. Leah dries. Neither of you turns the radio up."),
        say("Leah", "Dana wants me to bring a tape measure to the budget meeting. Prove the room's too small to split."),
        say("Orion", "Take the twenty-five-foot one. It's in the garage, second shelf, behind the sprinkler heads."),
        say("Leah", "You know where the tape measure is."),
        say("Orion", "I know where everything is."),
        say("Leah", "Except your wallet."),
        W(700),
        ...N("It's almost a laugh. You'll take almost."),
      ]),
      W(600),
      ...N("She turns off the light over the sink."),
      say("Leah", "Bed."),
      music("home"),
    ],
  });

  // ===========================================================================
  // ACT VI: LOSING THE THREAD. The machine room under Hale Hall.
  // ===========================================================================
  Object.assign(G.skills, {
    dp_throttle: { name: "Thermal Throttle", mp: 0, target: "enemy", type: "debuff", buff: { spd: 0.7 }, turns: 3, desc: "Everything slows down to stay alive." },
    dp_retry: { name: "Retrying...", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.8, desc: "In one second. In one second. In one second." },
    dp_reply_all: { name: "Reply All", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 0.8, desc: "Everyone is copied. Everyone replies." },
    dp_beep: { name: "Beep", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.0, status: { id: "rattled", chance: 0.35, turns: 2 }, desc: "You stopped hearing it on Friday. It didn't stop." },
    dp_effective: { name: "Effective Immediately", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.05, status: { id: "rattled", chance: 0.3, turns: 2 }, desc: "Until further notice." },
    // the three shutdowns An Abundance of Caution makes as it loses ground (phases at 3/4, 1/2, 1/4): each brings a status
    dp_cut_power: { name: "Power Off", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.6, status: { id: "blind", chance: 0.6, turns: 2 } },
    dp_cut_network: { name: "Network Down", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.6, status: { id: "rattled", chance: 0.6, turns: 2 } },
    dp_cut_cooling: { name: "Cooling Suspended", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.6, status: { id: "static", chance: 0.6, turns: 3 } },
    dp_pending: { name: "Pending Review", mp: 0, target: "enemy", type: "debuff", buff: { atk: 0.7 }, turns: 3, desc: "Nobody has said no. Nobody has to." },
    dp_shelter: { name: "Shelter in Place", mp: 0, target: "self", type: "buff", buff: { def: 1.5 }, turns: 3, desc: "Nothing gets in. Nothing gets out. That's the idea." },
    dp_abundance: { name: "Out of an Abundance", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 1.8, desc: "Nobody has ever been fired for it." },
  });
  Object.assign(G.enemies, {
    dp_heat_soak: { name: "Heat Soak", hp: 175, atk: 25, def: 10, wit: 22, spd: 8, exp: 58, gold: 44, colors: ["#ff7a3a", "#5a1a0a", "#ffe0a0"], size: 1,
      skills: [{ id: "dp_throttle", chance: 0.3 }, { id: "lunge", chance: 0.2 }], weak: ["cold"], resist: ["warmth"],
      desc: "Forty-one degrees and climbing. It doesn't attack so much as wait for you to slow down." },
    dp_retry_storm: { name: "Retry Storm", hp: 150, atk: 24, def: 9, wit: 26, spd: 22, exp: 50, gold: 38, colors: ["#5af0ff", "#0a2a3a", "#ffffff"], size: 1,
      skills: [{ id: "dp_retry", chance: 0.35 }], weak: ["logic"], resist: ["faith"], drop: { item: "energy_drink", chance: 0.12 },
      desc: "It failed. It will try again in one second. It failed. It will try again in one second." },
    dp_forward: { name: "FW: FW: FW:", hp: 165, atk: 25, def: 10, wit: 24, spd: 15, exp: 55, gold: 42, colors: ["#f0f0e0", "#3a3a5a", "#d03030"], size: 1,
      skills: [{ id: "dp_reply_all", chance: 0.3 }, { id: "smear", chance: 0.2 }], weak: ["evidence"], resist: ["fact"],
      desc: "Subject: FW: FW: FW: RE: the REAL data (please read). Attachment missing. Four thousand of them, queued for Elise's inbox." },
    dp_alarm: { name: "Alarm Fatigue", hp: 140, atk: 23, def: 9, wit: 25, spd: 18, exp: 47, gold: 35, colors: ["#ffd040", "#5a3a00", "#ff3a3a"], size: 1,
      skills: [{ id: "dp_beep", chance: 0.35 }], weak: ["warmth"], resist: ["logic"], drop: { item: "first_aid", chance: 0.12 },
      desc: "It has been beeping since Thursday. Everyone stopped hearing it on Friday." },
    dp_caution: { name: "An Abundance of Caution", hp: 1200, atk: 27, def: 11, wit: 28, spd: 13, exp: 800, gold: 540, colors: ["#e8e8f0", "#2a3a5a", "#f0c020"], size: 2,
      skills: [{ id: "dp_effective", chance: 0.25 }, { id: "dp_pending", chance: 0.15 }, { id: "dp_shelter", chance: 0.12 }, { id: "dp_abundance", chance: 0.2 }],
      weak: ["warmth", "logic"], resist: ["evidence", "cold"], drop: { item: "trauma_kit", chance: 1 },
      // three faults, one at a time, each announced: the answer to the Cable Delay's three-fault chain in Act I
      phases: [{ at: 0.75, msg: "Effective immediately, power to the room is off.", cast: "dp_cut_power" },
        { at: 0.5, msg: "Effective immediately, the network is down.", cast: "dp_cut_network" },
        { at: 0.25, msg: "Effective immediately, cooling is suspended.", cast: "dp_cut_cooling" }],
      desc: "A Facilities email with a body. It cut the power, the network and the cooling, and it would like you to know it was for your safety." },
  });
  Object.assign(G.troops, {
    dp_t_m1: ["dp_heat_soak", "dp_retry_storm"],
    dp_t_m2: ["dp_forward", "dp_forward"],
    dp_t_m3: ["dp_alarm", "dp_heat_soak"],
    dp_t_m4: ["dp_retry_storm", "dp_forward", "dp_alarm"],
    dp_t_chiller: { enemies: ["dp_heat_soak", "dp_heat_soak"], bg: "dungeon", music: "battle" },
    dp_t_ups: { enemies: ["dp_alarm", "dp_retry_storm", "dp_alarm"], bg: "dungeon", music: "battle" },
    dp_t_caution: { enemies: ["dp_caution"], bg: "dungeon", music: "boss" },
  });

  // Hale Hall, basement. North: stair landing, mechanical room (the chilled-water pump), parts storage, electrical
  // room (the UPS and the feeder breaker). A corridor runs east-west; a spine runs south to the old receiving room
  // (west) and the machine room itself (east), where forty nodes are cooking.
  G.maps.dp_machine = {
    name: "Hale Hall: Machine Room", music: "dungeon",
    tiles: [
      "------------------------------------",
      "-tXttzt-tEEttEEEu-kkktkkk-nnnttEEEE-",
      "-tttttt-ttttEtttt-ttttttt-ttttttttt-",
      "-tttttt-tatttttat-kttqttk-tttKttttt-",
      "-kttttp-ttttttttt-ttttttt-ttttttttn-",
      "---D--------D--------D--------D-----",
      "-tttttttatttttttttttttttttattttttte-",
      "-tttttttttttttttttttttttttttttttttt-",
      "-----------------tt-----------------",
      "-kkttttttttttkkk-tt-ttttttttttttttE-",
      "-ttttttztttttttt-tt-ttEEEEEtEEEEEtE-",
      "-tttatttttattttt-tt-ttttttttttttttt-",
      "-tttttttttttttttttt-ttttttttttttttt-",
      "-tttttKKKtttttttttt-ttEEEEEtEEEEEtt-",
      "-ttttttttttttttt-ttDttttttttttttttt-",
      "-tttatttttattttt-tt-ttttttttttttttt-",
      "-tttttttttttgttt-tt-ttEEEEEtEEEEEtt-",
      "-qtttttttttttttn-tt-ttttttttttttttt-",
      "-tt--------------tt-ttttttttttttttt-",
      "-tttttttttttatttttt-ttEEEEEtttttttt-",
      "-tttttttutttttttttt-tttttttttttttvE-",
      "--------------------nttttttttkktttt-",
      "------------------------------------",
    ],
    entry: [3, 2], markers: { entry: [3, 2] },
    encounters: { rate: 0.07, troops: ["dp_t_m1", "dp_t_m2", "dp_t_m3", "dp_t_m4"], tiles: "t" },
    npcs: [],
    events: [
      at(12, 2, { on: "act", script: "dp_mr_pump" }),
      at(32, 1, { on: "act", script: "dp_mr_ups" }),
      at(27, 1, { on: "act", script: "dp_mr_feeder" }),
      at(34, 9, { on: "act", script: "dp_mr_core" }), at(34, 10, { on: "act", script: "dp_mr_core" }),
      at(19, 14, { on: "step", script: "dp_mr_gate", cond: "!dp_fix_cool|!dp_fix_power" }),
      at(17, 8, { on: "step", script: "dp_mr_text", cond: "dp_fix_cool&dp_fix_power&!dp_leah_txt" }),
      at(18, 8, { on: "step", script: "dp_mr_text", cond: "dp_fix_cool&dp_fix_power&!dp_leah_txt" }),
      at(5, 1, lore("dp_mr_sign", "A laminated sign: MACHINE ROOM. STAFF ONLY. Under it, in Elise's handwriting: STAFF = E.W. AND WHOEVER SHE BRINGS.")),
      at(21, 3, lore("dp_mr_freezer", "A minus-eighty freezer. SAMPLES. DO NOT OPEN. Under that, smaller: (ALSO PROF. ODOM'S ICE CREAM.)")),
      at(7, 10, lore("dp_mr_board", "A bulletin board from 1994: a lab safety poster, a lost-cat flyer, and a softball sign-up sheet nobody signed.")),
      at(12, 16, lore("dp_mr_hatch", "A floor hatch stencilled STEAM. It's bolted. Whatever's down there belongs to somebody else's week.")),
      at(8, 20, lore("dp_mr_mop", "A mop sink, and a mop that has been standing in it since before the building had email.")),
      at(33, 20, lore("dp_mr_monitor", ["A monitor on a cart: the department's job queue. One line at the top, in yellow.", "WARREN_FIT_v17   RUNNING   61:12:40   NODES 40   STATUS: STORAGE UNREACHABLE"])),
      at(20, 1, chest("dp_mr_c1", "The spare-parts shelf. Behind a box of fan bezels: a first aid kit and two energy drinks with a sticky note. FOR WHOEVER IS HERE AT 3 AM.", [["first_aid", 1], ["energy_drink", 2]])),
      at(14, 9, chest("dp_mr_c2", "A crate of surplus optics from the seventies, packed in straw. Packed in with them, for reasons nobody will ever know: a trauma kit and smelling salts.", [["trauma_kit", 1], ["smelling_salts", 1]])),
      at(29, 21, chest("dp_mr_c3", "A cable shelf: Cat 6, Cat 5, and a shoebox labelled MYSTERY. In the shoebox: three sealed coffees from the department's last open house.", [["coffee", 3], ["trauma_kit", 1]])),
    ],
    warps: [{ x: 2, y: 1, to: "college", x2: 5, y2: 6 }],
  };

  // The observatory door: the only way into the observatory, so the fit can't be reached past the dungeon.
  stepsAt("college", [[15, 6]], "dp_mr_start", "act==6&drop_done&!dp_mr_done&!has:southern_convergence");

  Object.assign(G.scripts, Object.assign({}, chests, {
    dp_mr_start: [
      IF("dp_mr_seen", [
        say("Elise", "The machine room. Now. Every minute up here is a degree down there."),
      ], [
        set("dp_mr_seen"),
        ...N("At the observatory door Elise stops so suddenly the rest of you nearly walk into her. She's looking at her phone."),
        em("player", "!"),
        say("Elise", "The cluster stopped reporting. Twenty minutes ago."),
        say("Orion", "Which cluster?"),
        say("Elise", "Forty nodes in the Hale Hall basement. My fit's been running on them for sixty-one hours."),
        IF("time>=evening", [say("Elise", "I was going to fold the memo's numbers in tonight. Now that we know they're real.")],
          [say("Elise", "I was going to fold the memo's numbers in today. Now that we know they're real.")]),
        ...N("She turns the phone around. An email from Facilities, sent half an hour ago.",
          "\"Out of an abundance of caution, Hale Hall will operate on reduced services until further notice. Network access to the building has been suspended.\""),
        IF("party:nadia", [say("Nadia", "Somebody found out where your office is. And the college found out somebody found out.")]),
        ...S("Elise", "If the nodes overheat, they shut themselves down to save the hardware. The run dies. I start over.",
          "Two more weeks. Two more weeks of everybody on the internet telling everybody what my numbers say."),
        say("Orion", "Cooling, power, network. It'll be one of the three. Or all three."),
        say("Elise", "You say that like it's comforting."),
        say("Orion", "It's a list."),
        IF("party:cal", [say("Cal", "All the basements I've been down, looking for something. Never once was it the air conditioning."), say("Elise", "You haven't seen it yet.")]),
        obj("Hale Hall basement, the department machine room: get the cooling, the power and the network back before the run dies."),
      ]),
      ["sfx", "door"], ["warp", "dp_machine", 3, 2],
      IF("!dp_fix_power", [tint("red")]),
      IF("!dp_mr_in", [
        set("dp_mr_in"),
        ...N("Hale Hall's basement on emergency lighting. Everything is the color of a darkroom.",
          "Somewhere down the corridor, forty computers are breathing hard."),
        say("Elise", "Node temperatures, from the last report before it went quiet. Forty-one degrees. They quit at forty-five."),
        say("Orion", "Then we don't let them get to forty-five."),
      ]),
    ],
    dp_mr_gate: [
      ...N("The machine room door. Heat comes out of it like an oven door opening. Forty fans at full speed, going nowhere."),
      IF("!dp_fix_cool", [say("Orion", "No point going in there before the cooling's back. The room would win.")],
        [say("Orion", "Cooling's back. Power isn't. The UPS will drop the nodes the second we touch anything in there.")]),
      IF("!dp_fix_cool", [obj("The chilled-water pump, in the mechanical room off the north corridor.")], [obj("The electrical room, north-east: the UPS and whatever Facilities did to the feeder.")]),
      mv("player", "L"),
    ],
    dp_mr_pump: [
      IF("!dp_fix_cool", [
        ...N("The chilled-water pump for the machine room. Nothing's broken. Somebody turned it off.",
          "Its control box has a laminated card zip-tied to it: REDUCED SERVICES SCHEDULE. WEEKEND MODE. And the hand-off-auto switch is turned to OFF."),
        say("Orion", "They didn't cut the cooling. They put the building on its weekend schedule. Until further notice."),
        IF("party:elise", [say("Elise", "Of course it is.")]),
        ...N("The heat that's been pooling under the ceiling pipes doesn't want the pump back on. It comes down to meet you."),
        ["battle", "dp_t_chiller", { noRun: true }],
        ...N("You turn the switch to HAND. The pump spins up with a sound like a held breath let go. Somewhere down the corridor, a fan changes pitch."),
        say("Elise", "Forty-one. Forty. Thirty-nine. It's coming down."),
        set("dp_fix_cool"), call("dp_mr_check"),
      ], [...N("The pump, running on HAND, humming like it's glad somebody asked.")]),
    ],
    dp_mr_ups: [
      IF("!dp_fix_power", [
        IF("!dp_feeder_seen", [
          ...N("The UPS: four cabinets of batteries, every one of them beeping at a slightly different pitch.",
            "ON BATTERY. 11% REMAINING. ESTIMATED RUNTIME 6 MIN."),
          say("Orion", "It's carrying the whole machine room on batteries. Something upstream cut the feed."),
          obj("The feeder breaker: the panels on the west wall of the electrical room."),
        ], [call("dp_mr_power_fight")]),
      ], [...N("The UPS. ON MAINS. CHARGING. One cabinet still beeps out of habit.")]),
    ],
    dp_mr_feeder: [
      IF("!dp_fix_power", [
        IF("!dp_feeder_seen", [
          set("dp_feeder_seen"),
          ...N("The distribution panel. The feeder for the machine room is OFF, with a red tag hanging from it on a wire.",
            "PER FACILITIES. NONESSENTIAL LOAD SHED. OUT OF AN ABUNDANCE OF CAUTION."),
          IF("party:nadia", [say("Nadia", "\"Out of an abundance of caution.\" Most dangerous sentence in English. Nobody's ever been fired for saying it.")]),
        ]),
        call("dp_mr_power_fight"),
      ], [...N("The feeder: ON. Your tag hangs where theirs was: ON. ASK ELISE WARREN. —O.M.")]),
    ],
    dp_mr_power_fight: [
      ...N("You take the red tag off and throw the feeder. The UPS takes the load back and every alarm in the room goes off at once, the way alarms do when things get better."),
      ["battle", "dp_t_ups", { noRun: true }],
      tint("none"),
      ...N("The emergency lights click off and the real ones come on, one bank at a time, all the way down the corridor."),
      ...N("You hang your own tag on the breaker: ON. ASK ELISE WARREN. —O.M."),
      say("Elise", "Power's clean. The nodes are still up. Barely."),
      set("dp_fix_power"), call("dp_mr_check"),
    ],
    dp_mr_check: [
      IF("dp_fix_cool&dp_fix_power", [
        say("Elise", "Nodes are cooling and they're on mains. The run's still alive. It just can't see its data."),
        obj("The machine room, south-east, through the spine. The core switch is at the far end."),
      ], [
        IF("!dp_fix_cool", [obj("Still to fix: the chilled-water pump, in the mechanical room off the north corridor.")],
          [obj("Still to fix: the power. The electrical room, north-east: the UPS and the feeder breaker.")]),
      ]),
    ],
    // Losing the thread: Leah, while you're underground.
    dp_mr_text: [
      set("dp_leah_txt"),
      ["sfx", "phone"],
      ...N("Your phone buzzes against your leg. Leah: Are you eating?"),
      CH(null, [
        ["\"Basement. Fixing a chiller. Will eat.\"", [...N("Three dots. Then: Romantic. Then: Eat.")]],
        ["Answer later", [set("dp_leah_later"), ...N("You put the phone back in your pocket. You'll answer at the top of the stairs.")]],
      ]),
    ],
    dp_mr_core: [
      IF("!dp_mr_done", [
        IF("dp_fix_cool&dp_fix_power", [
          ...N("The core switch. One port dark: the uplink to the storage array.",
            "The patch cable has been unplugged, coiled, zip-tied, and taped to the rack under a printed notice."),
          ...N("OUT OF AN ABUNDANCE OF CAUTION, THIS CONNECTION HAS BEEN SUSPENDED PENDING REVIEW. THANK YOU FOR YOUR PATIENCE. — FACILITIES & IT"),
          say("Elise", "Plug it in."),
          ...N("You cut the zip tie. The notice does not like that. It peels itself off the rack, and keeps peeling, and is much larger than a sheet of paper."),
          ["battle", "dp_t_caution", { boss: true, noRun: true }],
          ...N("You seat the cable. The port light goes amber. Then green."),
          ["wait", 900],
          say("Elise", "Storage is back. The nodes can see it. The job's still..."),
          ["wait", 900],
          say("Elise", "It's still there. It never died. Sixty-one hours, and it was just waiting."),
          say("Orion", "Three faults. Cooling, power, a cable."),
          say("Elise", "Real ones."),
          say("Orion", "Really fixed."),
          ["wait", 700],
          say("Elise", "Don't get sentimental in a machine room. It's bad for the equipment."),
          ...N("She folds the memo's numbers in from her laptop, standing up, and starts the last pass."),
          IF("party:cal", [say("Cal", "How long?")]),
          say("Elise", "Hours. Go upstairs. I'll bring it to the observatory when it's done."),
          set("dp_mr_done"),
          ["fade"],
          // T0: the real hour at the top of the stairs; the last pass is a skip of hours, not a clock time
          IF("dp_leah_later", [IF("time:night,late", [...N("At the top of the stairs you remember the phone. It's {time}. You don't answer. It would wake her.")],
            [...N("At the top of the stairs you remember the phone. It's {time}. You don't answer. You'll call her later. You tell yourself that.")])]),
          ["card", "Hours later, the last pass finishes."],
          ["warp", "observatory"],
          obj("Elise's desk. The run's finished."),
        ], [call("dp_mr_check")]),
      ], [...N("The core switch, every port green. The yellow notice is in the recycling, folded very small.")]),
    ],
  }));

  // ===========================================================================
  // ACT VII: SOUTH. The ice shelf, a storm, and a camp before the traverse.
  // ===========================================================================
  Object.assign(G.skills, {
    dp_flat: { name: "Flat Light", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.1, status: { id: "blind", chance: 0.4, turns: 3 }, desc: "No shadows. No depth. No ground, as far as your eyes are concerned." },
    dp_zips: { name: "Into the Zips", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.85, status: { id: "static", chance: 0.25, turns: 3 }, desc: "Snow that never lands, in every gap you have." },
    dp_accrete: { name: "Accrete", mp: 0, target: "self", type: "buff", buff: { def: 1.4 }, turns: 3, desc: "It grows on anything that holds still." },
    dp_doors: { name: "Doors Locked", mp: 0, target: "self", type: "buff", buff: { def: 1.5 }, turns: 3, desc: "All personnel remain indoors." },
    // Condition One is declared a turn before it hits; nothing stops weather, so the only answer is to brace
    dp_declared: { name: "Condition One", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 2.4, windup: "Condition One is declared.", tell: "Out here there is no inside. Brace.", brk: false },
    dp_nil: { name: "Visibility Nil", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.0, status: { id: "blind", chance: 0.35, turns: 2 }, desc: "You can't see your own hand. You check it's still there." },
  });
  Object.assign(G.enemies, {
    dp_flat_light: { name: "Flatlight", hp: 230, atk: 29, def: 11, wit: 31, spd: 17, exp: 77, gold: 58, colors: ["#f4f8fc", "#c8d4e0", "#8898a8"], size: 1,
      skills: [{ id: "dp_flat", chance: 0.35 }], weak: ["logic"], resist: ["cold"], drop: { item: "south_thermos", chance: 0.1 },
      desc: "No shadows, no horizon. The snow at your boots could be a metre away or a mile. It's a metre. It feels like a mile." },
    dp_spindrift: { name: "Spindrift", hp: 210, atk: 30, def: 11, wit: 28, spd: 26, exp: 70, gold: 52, colors: ["#e8f4ff", "#7aa0c8", "#ffffff"], size: 1,
      skills: [{ id: "dp_zips", chance: 0.3 }, { id: "lunge", chance: 0.2 }], weak: ["warmth"], resist: ["cold"],
      desc: "Snow that never lands. It gets into the zips, the cuffs, the stove, the log." },
    dp_rime: { name: "Rime", hp: 270, atk: 31, def: 14, wit: 26, spd: 9, exp: 90, gold: 68, colors: ["#d8ecf8", "#5a7a9a", "#ffffff"], size: 1,
      skills: [{ id: "dp_accrete", chance: 0.25 }, { id: "lunge", chance: 0.25 }], weak: ["warmth"], resist: ["cold", "logic"], drop: { item: "hand_warmer", chance: 0.12 },
      desc: "Ice that grows on anything that holds still. The antenna. The flags. You, if you let it." },
    dp_condition_one: { name: "Condition One", hp: 1500, atk: 34, def: 13, wit: 33, spd: 18, exp: 1000, gold: 650, colors: ["#ffffff", "#9ab0c8", "#2a3a5a"], size: 2,
      skills: [{ id: "dp_declared", chance: 0.2 }, { id: "dp_nil", chance: 0.22 }, { id: "south_gust", chance: 0.2 }, { id: "dp_doors", chance: 0.1 }, { id: "lunge", chance: 0.15 }],
      weak: ["warmth", "faith"], resist: ["cold", "fact"], drop: { item: "south_ration", chance: 1 },
      desc: "The station's worst weather category. Winds over fifty-five knots, visibility under a hundred feet. At the station, everyone stays inside. Out here there is no inside." },
  });
  Object.assign(G.troops, {
    dp_t_s1: { enemies: ["dp_flat_light", "dp_flat_light"], bg: "ice", music: "battle" },
    dp_t_s2: { enemies: ["dp_spindrift", "dp_rime", "dp_spindrift"], bg: "ice", music: "battle" },
    dp_t_s3: ["dp_spindrift", "dp_flat_light"],
    dp_t_s4: ["dp_rime", "dp_spindrift"],
    dp_t_cond1: { enemies: ["dp_condition_one"], bg: "ice", music: "boss" },
  });

  // The shelf: west to east. A crevasse field forces the route north around it, a second field forces it back south,
  // and a rock (the only thing taller than a person for fifty kilometres) stands at the east end.
  G.maps.dp_south_shelf = {
    name: "The Ice Shelf", music: "south",
    tiles: [
      "IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII",
      "I**************************IIII**************I",
      "I***********S**i**********iIIII*i****ii******I",
      "I**i*iIII*******i**i*******IIII*i***i****III*I",
      "I***********************i**IIII****IIi**i*II*I",
      "I**************i**i**ii****IIII*****I******I*I",
      "I*****i********Ii*****Ii***IIII*****i******I*I",
      "I******i*******I******I****IIII**i******i*II*I",
      "I***ii***ii****IIIIIIII********************i*I",
      "I*CC***********IIIIIIII*****************II***I",
      "I***i****i****iIIIIIIII*i************i*******I",
      "I**************IIIIIIII*****i*******i********I",
      "I******i**II***IIIIIIII********************i*I",
      "I**************IIIIIIII*****i***i************I",
      "I**************IIIIIIII*******i***I**i*******I",
      "I*i***II***i***IIIIIIII*******i***II**i***i**I",
      "I**************IIIIIIII***********iI**Si*****I",
      "I*******i******IIIIIIII**S*******************I",
      "I**i*ii********IIIIIIII***i*i***i************I",
      "IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII",
    ],
    entry: [4, 9], markers: { start: [4, 9] },
    encounters: { rate: 0.035, troops: ["south_t_white", "south_t_kata", "south_t_sast", "dp_t_s3", "dp_t_s4"], tiles: "*i" },
    npcs: [
      { id: "dp_driver", x: 4, y: 10, look: "south_driver", dir: "up", talk: "dp_south_driver" },
    ],
    events: [
      at(2, 9, { on: "act", script: "dp_south_cab" }), at(3, 9, { on: "act", script: "dp_south_cab" }),
      at(12, 2, chest("dp_s_c1", "A survey cache from some earlier season, its flag bleached white. Inside: two sledging rations, still sealed.", [["south_ration", 2]])),
      at(25, 17, chest("dp_s_c2", "A fuel drum somebody left as a marker, with a tin box wired to the lid. Hand warmers, and a thermos nobody came back for.", [["hand_warmer", 2], ["south_thermos", 1]])),
      at(38, 16, chest("dp_s_c3", "A cache in the lee of a drift: a medical box with a pencilled inventory on the lid, every line ticked twice.", [["trauma_kit", 2], ["smelling_salts", 1]])),
    ],
    warps: [],
  };
  stepsAt("dp_south_shelf", column("dp_south_shelf", 9), "dp_south_flag1", "!dp_f1");
  stepsAt("dp_south_shelf", column("dp_south_shelf", 13), "dp_south_flag2", "dp_f1&!dp_f2");
  stepsAt("dp_south_shelf", column("dp_south_shelf", 25), "dp_south_storm", "dp_f2&!dp_f3");
  stepsAt("dp_south_shelf", column("dp_south_shelf", 33), "dp_south_fight2", "dp_f3&!dp_f4");
  stepsAt("dp_south_shelf", column("dp_south_shelf", 40), "dp_south_boss", "dp_f4&!dp_cond1");

  // The camp, in the lee of the rock: the vehicle, the tent, and everyone who came.
  G.maps.dp_south_camp = {
    name: "The Lee of the Rock", music: "south",
    tiles: [
      "IIIIIIIIIIIIIIIIII",
      "IIIII***IIIIIIIIII",
      "III*******IIIIIIII",
      "I****************I",
      "I*CC*******S*****I",
      "I****************I",
      "I****i***********I",
      "I****************I",
      "I*********i******I",
      "I**i*************I",
      "I****************I",
      "IIIIIIIIIIIIIIIIII",
    ],
    entry: [11, 6], markers: { start: [11, 6] },
    npcs: [
      { id: "dp_camp_elise", x: 9, y: 6, look: "elise", dir: "right", talk: "dp_camp_elise", cond: "party:elise&!dp_camp_done" },
      { id: "dp_camp_nadia", x: 13, y: 6, look: "nadia", dir: "left", talk: "dp_camp_nadia", cond: "party:nadia&!dp_camp_done" },
      { id: "dp_camp_cal", x: 11, y: 8, look: "cal", dir: "up", talk: "dp_camp_cal", cond: "party:cal&!dp_camp_done" },
      { id: "dp_camp_driver", x: 4, y: 5, look: "south_driver", dir: "right", talk: "dp_camp_driver" },
    ],
    events: [
      at(11, 4, { on: "act", script: "dp_camp_tent" }),
      at(2, 4, { on: "act", script: "dp_camp_van" }), at(3, 4, { on: "act", script: "dp_camp_van" }),
    ],
    warps: [],
  };

  // The station vehicle's warp lands on the traverse entry (1,2); a landing runs that tile's step event.
  stepsAt("south_traverse", [[1, 2]], "dp_south_start", "!dp_shelf_done");

  Object.assign(G.scripts, Object.assign({}, chests, {
    dp_south_start: [
      ["card", "Day two.\nThe coast is a line behind you, and then it isn't."],
      ["warp", "dp_south_shelf", 4, 9],
      // T0: the shelf under the real sky. In austral winter it's polar night: the same route, by headlamp.
      IF("night", [
        ...N("The ice shelf, in the dark. Flat as a table and two hundred metres thick, the driver says, as if that should help. The headlamps make a room of it, ten metres across."),
        ...N("East, well past the reach of the lights, the GPS says there's a rock: the only thing taller than a person for fifty kilometres."),
      ], [
        ...N("The ice shelf. Flat as a table and two hundred metres thick, the driver says, as if that should help."),
        ...N("East, on the horizon, one dark thing: a rock, the only thing taller than a person for fifty kilometres."),
      ]),
      say("Driver", "From here somebody walks ahead with the probe pole and the flags, because the radar doesn't see everything. Today that's you."),
      say("Driver", "A pole every fifty metres. East, to the rock. If a pole goes in too easy, you don't stand there."),
      obj("Flag a route east across the shelf, to the rock on the horizon.   [Weather: station report · GPS good]"),
    ],
    dp_south_driver: [
      IF("dp_f3", [say("Driver", "Go. I'll follow the line. I can't see it, but it's there.")],
        [say("Driver", "East to the rock. A pole every fifty metres. I'll be behind you at walking pace.")]),
    ],
    dp_south_cab: [
      ...N("The vehicle, engine idling. The heater works if you sit very close to it."),
      CH(null, [["Twenty minutes in the cab", [...N("Twenty minutes with the heater on and your boots off. It's enough."), ["heal"]]], ["Write up the log (save)", [["save"]]], ["Keep going", []]]),
    ],
    dp_south_flag1: [
      set("dp_f1"),
      ...N("Fifty metres. The pole goes in a hand's width and stops, hard as a floor. Good ice."),
      ...N("You tie on a flag. Behind you the engine note rises, and the vehicle starts along a line of exactly one."),
    ],
    dp_south_flag2: [
      set("dp_f2"),
      ...N("The next pole goes in to the handle with no effort at all."),
      W(900),
      ...N("You take one step back, very carefully. Then another."),
      IF("party:elise", [say("Elise", "Crevasse. Bridged with snow. You'd never have seen it.")], [say("Orion", "Crevasse. Bridged with snow.")]),
      IF("party:cal", [say("Cal", "Field of them, straight ahead. Look at the surface. It sags.")]),
      ...N("You flag north, around the field. When you look back, the vehicle has made the same bend, exactly where you made it."),
      obj("Flag north around the crevasse field, then east again, to the rock.   [Weather: station report · GPS good]"),
    ],
    dp_south_storm: [
      set("dp_f3"),
      ...N("Third flag. Fourth. You stop counting and start trusting the rhythm of it."),
      W(600),
      music("tense"), tint("night"),
      IF("night", [...N("Then the wind comes. The far flags go first in the headlamp beam, one at a time, like somebody switching them off.")],
        [...N("Then the light goes flat. The horizon goes first, then the far flags, one at a time, like somebody switching them off.")]),
      IF("party:elise", [say("Elise", "Wind off the plateau. It's coming down the slope at us. Katabatic.")]),
      IF("party:nadia", [say("Nadia", "I can't see the vehicle."), say("Orion", "It can see the flags. That's what they're for.")]),
      ...N("No shadows. No depth. The snow at your boots could be a metre away or a mile."),
      IF("sx_drill_done", [...N("Eleven metres in a circle. You know you do that now. You keep a hand on the line.")]),
      ["battle", "dp_t_s1", { noRun: true }],
      obj("Get to the rock. Keep the line in your head.   [Weather: none · Visibility: none]"),
    ],
    dp_south_fight2: [
      set("dp_f4"),
      ...N("You plant the next flag by feel and count your steps out loud, because the wind takes everything else."),
      IF("party:cal", [say("Cal", "Hand on the shoulder in front. Nobody lets go.")]),
      ...N("Something at knee height is moving with the wind, and against it."),
      ["battle", "dp_t_s2", { noRun: true }],
    ],
    dp_south_boss: [
      set("dp_cond1"),
      ...N("The rock. You feel it before you see it: the wind stops hitting your left side."),
      W(700),
      ...N("Then it finds you again, from every side at once."),
      IF("party:elise", [say("Elise", "At the station this is Condition One. Everyone inside, doors locked, nobody goes out to check on anything.")],
        [say("Orion", "At the station this is Condition One. Everyone inside.")]),
      say("Orion", "We don't have an inside."),
      ["battle", "dp_t_cond1", { boss: true, noRun: true }],
      tint("none"), music("south"),
      ...N("It blows itself out in an hour, the way it came: all at once. In the lee of the rock you count heads. Everyone."),
      ...N("Then an engine, very slow, and the vehicle comes out of the white at walking pace, nose down your line of flags. Every one of them held."),
      ["fade"],
      ["followers", false],
      ["warp", "dp_south_camp", 11, 6],
      call("dp_camp_arrive"),
    ],
    dp_camp_arrive: [
      // T0: the real sky at the plateau's real latitude (no forced tint). Austral summer: the midnight sun. Austral
      // winter: polar night, headlamps and aurora. Between them: an ordinary night, or a low sun. Never the moon or stars.
      IF("night", [
        IF("season:winter", [...N("It's {time} by the clock, and dark, the way it has been for weeks. Headlamps, the stove's blue ring, and over the plateau a green curtain of aurora, moving like somebody is breathing on it.")],
          [...N("It's {time} by the clock, and dark. Headlamps and the stove's blue ring. Over the plateau, a faint green aurora, there and then not.")]),
      ], [IF("season:summer", [
        IF("hour>=21|hour<5", [...N("It's {time} by the clock. The sun is low in the south and has no intention of setting. Everything is the color of the inside of a peach.")],
          [...N("It's {time} by the clock. The sun is up, as it has been for weeks, going round the sky without ever touching it. Everything is the color of the inside of a peach.")]),
      ], [...N("It's {time} by the clock. The sun is low and in no hurry. Everything is the color of the inside of a peach.")])]),
      ...N("The driver is asleep in the cab with his boots on. The stove ticks. Nobody is in a hurry to go to bed."),
      IF("!party:elise", [IF("!party:nadia", [IF("!party:cal", [
        ...N("You sit by the stove with the driver's thermos and the hand log, and write the day down: time, heading, distance, flags."),
      ])])]),
      W(900),
      IF("night", [...N("For a while there's only the stove, and the dark, and nobody minding it.")], [
        IF("season:summer", [...N("For a while there's only the stove. The sun goes along the horizon like it's looking for somewhere to put itself down.")],
          [...N("For a while there's only the stove. The sun goes lower, taking its time about it.")]),
      ]),
      obj("Camp. Talk if you want to. Sleep in the tent when you're ready."),
    ],
    // L1: each of the party's camp lines is that person's first talk at camp (dp_l_*); the tent plays any still owed
    dp_l_camp_cal: [
      set("dp_l_cal"),
      IF("party:cal", [
        face("dp_camp_cal", "up"),
        say("Cal", "Thirty years I've been listening for something down here. Lights. A noise. A signal. Anything."),
        W(900),
        say("Cal", "All I can hear is the stove."),
        say("Orion", "Disappointed?"),
        W(700),
        say("Cal", "No. That's the strange part."),
        W(900),
      ]),
    ],
    dp_l_camp_nadia: [
      set("dp_l_nadia"),
      IF("party:nadia", [
        ...N("Nadia writes the date at the top of a fresh page, twice: once the way the station writes it, once the way you both write it at home."),
        say("Nadia", "If they ever disagree, I want to know which page it happened on."),
        IF("leah_silent", [
          say("Nadia", "What did Leah say? When you left."),
          say("Orion", "Nothing. I didn't say anything either."),
          W(900),
          say("Nadia", "Write that down too."),
        ], [IF("leah_answered", [
          say("Nadia", "What did Leah say? When you left."),
          say("Orion", "She asked if I was coming back."),
          say("Nadia", "What did you tell her?"),
          say("Orion", "The truth."),
          W(700),
          say("Nadia", "Then write that down too."),
        ])]),
        W(600),
      ]),
    ],
    dp_l_camp_elise: [
      set("dp_l_elise"),
      IF("party:elise", [
        ...N("Elise has her watch, the cab clock and the handheld GPS lined up on a ration box. She writes down all three."),
        say("Elise", "Everyone asks me what I expect to find down here. I tell them a number, with error bars. Then they stop asking."),
        say("Orion", "That's not the real answer."),
        say("Elise", "No."),
        W(900),
        say("Elise", "I want to see it go wrong in person. That isn't science. That's wanting."),
        say("Orion", "Is that allowed?"),
        say("Elise", "It's allowed if you write it down."),
      ]),
    ],
    dp_camp_elise: [
      IF("!dp_l_elise", [call("dp_l_camp_elise")], [IF("!dp_ce", [
        set("dp_ce"),
        ...S("Elise", "The further south we go, the fewer satellites are overhead at any one time. That's ordinary. That's geometry. The fix gets worse and it means nothing.",
          "I'm going to keep telling you that. Every time. Until it isn't true."),
        say("Orion", "And when it isn't?"),
        say("Elise", "Then I'll write down the time. You do the rest."),
      ], [say("Elise", "Sleep. I'll keep the clocks. They don't need me, but I'll keep them.")])]),
    ],
    dp_camp_nadia: [
      IF("!dp_l_nadia", [call("dp_l_camp_nadia")], [IF("!dp_cn", [
        set("dp_cn"),
        say("Nadia", "When this is over I'm going to write it straight. What we measured, where, with what. No adjectives."),
        say("Orion", "Will anybody read it?"),
        say("Nadia", "Some will. Some is the number we work with."),
        W(600),
        say("Nadia", "Elise's line. I'm keeping it."),
      ], [say("Nadia", "Go to sleep. Somebody has to be rested for this, and it isn't going to be me.")])]),
    ],
    dp_camp_cal: [
      IF("!dp_l_cal", [call("dp_l_camp_cal")], [IF("!dp_cc", [
        set("dp_cc"),
        ...N("Cal has the stove in pieces on a square of canvas. He's cleaning the jet with a wire from his hat."),
        say("Cal", "Old pressure stove. My dad had this exact model. You pump it twelve times, not ten. He was particular about that."),
        ...N("He puts it back together without looking, pumps it twelve times, and lights it with one match. The flame comes up blue and steady."),
        say("Cal", "There."),
      ], [say("Cal", "Twelve pumps. Remember that. Somebody should.")])]),
    ],
    dp_camp_driver: [say("Driver", "Go to sleep. I'll sit up. There's nothing out there to watch. I'll watch it anyway.")],
    dp_camp_van: [IF("night", [...N("The vehicle, ticking as it cools. Your flags run back from its front bumper into the dark, as far as the headlights reach.")],
      [...N("The vehicle, ticking as it cools. Your flags run back from its front bumper into the white, as far as you can see.")])],
    dp_camp_tent: [
      CH("Sleep?", [
        ["Sleep", [
          // L1: anyone you haven't sat with yet still gets their say before the tent
          IF("party:cal&!dp_l_cal", [call("dp_l_camp_cal")]), IF("party:nadia&!dp_l_nadia", [call("dp_l_camp_nadia")]),
          IF("party:elise&!dp_l_elise", [call("dp_l_camp_elise")]),
          call("dp_camp_sleep")]],
        ["Not yet", []],
      ]),
    ],
    dp_camp_sleep: [
      ["fade"],
      ...N("You sleep four hours in your clothes, with your boots inside the bag so they won't freeze, and wake up warm for the first time in two days."),
      ["heal"], ["save"],
      set("dp_camp_done"), set("dp_shelf_done"),
      tint("none"), ["followers", true],
      ["card", "Day three.\nThe vehicle crawls south, and you walk ahead of it."],
      obj("South, ahead of the vehicle.   [Weather: none · GPS good]"),
      ["warp", "south_traverse"],
    ],
  }));
})(window.GAME);

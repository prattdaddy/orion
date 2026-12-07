// ORION Retro expansion, package C: "Control Three" (content/x/77_bearings.js). Prefix cb_ (scripts, flags, items,
// people, barks, talks, quest qcb_course). Design: Design/ACT2-GROWTH.md §3.0 and §3.C; STORY-BIBLE §1.2, §2.1;
// EXPANSION §5.
//
// THE IDEA. Quinn Becker, 13, Troop Guide, is setting a five-control compass course on Mercer Green for the new scouts
// in her troop. Every leg misses. The kids on the Green say it's magnetic. Orion walks it with her and finds two
// ordinary errors stacked: her bearings came off a true-north town map and her compass reads magnetic (declination,
// about 8 W: about 7.5-8 W at the engine's reference point 38.90 N 82.30 W (moved into Ohio 2026-11-25), NOAA WMM-2025 for late 2026; the text only ever
// says "about eight", so it holds if Arden is read as eastern Ohio too: she adds 8), and at control three she reads the
// bearing off her phone, held beside the compass, and the case's flap closes with a magnet (about 20 degrees at a
// hand's width). She rewrites the card. The Green isn't magnetic. Saturdays, the new scouts run it.
// SHAPE (W-V, 2026-11-24): Orion gets the first error and is wrong about the second. He blames the cast-iron storm drain
// in the gutter by control three; Quinn, starting leg three away from it, sees the needle follow her phone and finds the
// magnet herself. (The storm-doorway variant, cb_mart, keeps Orion asking to see how she takes it.)
//
// THE GROUND (arden map, north up, one tile = one of Quinn's paces, a pace = two steps). True bearings from the tiles:
//   C1 31,31 -> C2 52,27   079.2, 21.4   (card: 079, 21)   magnetic 087
//   C2 52,27 -> C3 37,23   284.9, 15.5   (card: 285, 15)   magnetic 293
//   C3 37,23 -> C4 47,30   125.0, 12.2   (card: 125, 12)   magnetic 133
//   C4 47,30 -> C5 32,29   273.8, 15.0   (card: 274, 15)   magnetic 282
//   Walked on the uncorrected numbers (8 degrees left): leg 1 lands 51,24 (3 paces left of C2), leg 2 lands 37,25
//   (2 left of C3). Corrected, leg 3 with the phone (20 degrees left) runs into the pond: she stops at the bank 47,26
//   after ten paces (twelve would be at 49,26, water); C4 is four paces south. Main Street runs due east on the map:
//   the curb reads 098 on her compass.
//
// QUEST qcb_course "Control Three" (20-25 min). Starts in Act II only (the hook needs act==2); finishable through VI.
//   1 Meet Quinn: re-pacing leg one at 51,24 (talk or the step ring).          -> quest start
//   2 Legs 1-2 on her numbers: at C1, then C2. She walks, you follow; the ring at her landing tile shows the miss.
//   3 At C3 (grass edge by the Main Street sidewalk): the curb reads 98, not 90. Declination (Orion, or Elise in one line). cb_dec
//   4 Re-walk 1-2 (+8): both land on the posts. Leg 3, read off her phone: the pond.                  cb_l3
//   5 At C3, away from the drain Orion blamed: she sees the needle follow her phone. The clasp magnet. Leg 3 again: on C4. cb_turn
//   6 At C4 the new card (MAGNETIC, PHONE IN THE OTHER POCKET); leg 4. Done at C5.
//   Quinn's spot follows the most advanced flag (cb_w1 .. cb_card); every post and her talk route by the same order,
//   so whatever you press next to her does the next thing.
// GATES. Quinn on the Green: weekdays 07:00-07:39 (any date), weekdays 15:30-17:59 outside the summer window, summer
//   weekdays (cb_summer, 10 Jun - 9 Aug) 07:00-10:59, Saturdays 09:00-11:59. After the quest: Saturdays only.
//   Thunderstorm, blizzard or whiteout in those hours: she's in the Arden Mart doorway (8,5) and the whole quest can be
//   finished there on paper (cb_mart). Headlamp by the real sun (sunalt<0). Snow cover: her footprints are drawn.
//   No line says "school" or "bus"; "no school" only inside cb_summer.
// 07:00 MONDAY PATH. Quinn is out at 07:00 every weekday in every month: talk (meet) -> C1 -> ring 51,24 -> C2 ->
//   ring 37,25 -> C3 (curb) -> C1 -> C2 -> C3 (phone) -> ring 47,26 -> C3 (turn) -> C4 (card) -> C5. January: dark,
//   headlamp, reflective tape. July: inside the summer window. Storms: the Mart doorway.
// CHAPTER 2 (no quest). Saturdays 09-12 once a night has passed since the quest (cb_posts, set on dayChange; cb_sat): three younger scouts run leg one; one counts every
//   step and stops ten paces short, then finds it.
// PEOPLE cb_quinn (new). Barks keyed to pp_parkkid and pp_walker. Talks: Cal (joke, &!highjump_dead), Elise.
// FIGHTS none. No new maps.
// PUSHES (helpers only, add-only): arden: 5 act events (the controls), step rings round 51,24 / 37,25 / 47,26 and
//   Quinn's Saturday spot 31,30; draw hooks for stakes, posts, footprints, headlamp. arden_mart: Quinn's storm spot
//   (a schedule entry, no event). G.calendar.holidays.cb_summer. A dayChange hook sets cb_posts after the quest.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "talks", "tileDrawers"]) G[k] = G[k] || {};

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
  function addEvent(mapId, e) { const m = G.maps[mapId]; if (!m) return; const [x, y] = spot(mapId, e.x, e.y, e.on === "act"); (m.events = m.events || []).push(Object.assign({}, e, { x, y })); }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const W = (ms) => ["wait", ms];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const note = (t) => ["note", t];
  const Qn = (t) => say("Quinn", t);
  const walk = (to) => ["move", "cb_quinn", `to:${to[0]},${to[1]}`, { speed: "walk" }];
  const count = (t) => ["bubble", "cb_quinn", t, { wait: false }];

  // ===========================================================================
  // The ground
  // ===========================================================================
  const C = { 1: [31, 31], 2: [52, 27], 3: [37, 23], 4: [47, 30], 5: [32, 29] };            // the controls
  const SP = { c1: [31, 30], c2: [52, 26], c3: [37, 22], c4: [47, 29], c5: [32, 28],          // where Quinn waits
    l1: [51, 24], l2: [37, 25], l3: [47, 26] };                                                // where her count ran out
  const RESERVED = new Set(["52,25", "45,23", "46,23", "47,23", "49,23", "42,23", "37,28", "39,29", "44,26"]);

  // the school year, honestly: "no school" is only ever said inside this window (Ohio and West Virginia districts are
  // all out by 10 June and none starts before 10 August). Outside it nothing claims school either way.
  G.calendar = G.calendar || {}; G.calendar.holidays = G.calendar.holidays || {};
  G.calendar.holidays.cb_summer = { from: "06-10", to: "08-09" };
  G.calendar.holidays.cb_off = { from: "12-24", to: "01-01" }; // Christmas to New Year: the troop is off

  // ===========================================================================
  // Quinn
  // ===========================================================================
  G.looks.cb_quinn = { hair: "#5a3a22", skin: "#f0c8a4", shirt: "#4a6a3a", pants: "#3a4258", style: "long" };
  if (!G.portraits.Quinn) G.portraits.Quinn = "cb_quinn";
  const WK = "mon,tue,wed,thu,fri";
  const WINDOWS = [
    { wd: WK, hour: "7", cond: "minute<460&!holiday:cb_off" },                         // 07:00-07:39, any weekday of the year
    { wd: WK, holiday: "!cb_summer", hour: "15-18", cond: "minute>=930&!holiday:cb_off" }, // 15:30-17:59
    { wd: WK, holiday: "cb_summer", hour: "7-11" },                     // summer weekdays 07:00-10:59
    { wd: "sat", hour: "9-12" },                                         // Saturdays 09:00-11:59
  ];
  const SAT = [WINDOWS[3]];
  // states, most advanced first: [flag cond, spot, talk/post script, post number that runs it]
  const STATES = [
    ["cb_card", "c5", "cb_done", 5],
    ["cb_turn", "c4", "cb_card", 4],
    ["cb_l3", "c3", "cb_turn", 3],
    ["cb_w3", "l3", "cb_land3", 0],
    ["cb_r2", "c3", "cb_arr3", 3],
    ["cb_r1", "c2", "cb_arr2", 2],
    ["cb_dec", "c1", "cb_leg1b", 1],
    ["cb_l2", "c3", "cb_decl", 3],
    ["cb_w2", "l2", "cb_land2", 0],
    ["cb_l1", "c2", "cb_leg2a", 2],
    ["cb_w1", "l1", "cb_land1", 0],
    ["quest:qcb_course", "c1", "cb_leg1a", 1],
  ];
  const ACTIVE = "quest:qcb_course&!questdone:qcb_course";
  const STORMY = "storm,blizzard,whiteout";
  const sched = [];
  const both = (act, cond, wins, map, at, extra) => {
    for (const w of wins) {
      const c = [cond, w.cond].filter(Boolean).join("&");
      sched.push(Object.assign({ act, weather: STORMY, map: "arden_mart", at: [8, 5], face: "down", talk: "cb_mart" }, w, { cond: c }));
      sched.push(Object.assign({ act, weather: "!" + STORMY, map, at, face: "down" }, w, { cond: c }, extra || {}));
    }
  };
  both("2-6", "questdone:qcb_course", SAT, "arden", SP.c1);
  for (const [f, sp] of STATES) both("2-6", `${ACTIVE}&${f}`, WINDOWS, "arden", SP[sp]);
  both(2, "!quest:qcb_course", WINDOWS, "arden", SP.l1);
  // storms first, whatever the state (the loop above pushes each storm entry before its Green twin)
  sched.sort((a, b) => (b.map === "arden_mart") - (a.map === "arden_mart"));
  G.people.cb_quinn = { name: "Quinn", look: "cb_quinn", talk: "cb_talk", sched };
  // the headlamp's glow: a small map light on whichever spot she's standing at, only while the sun is down
  const lights = (G.maps.arden.lights = G.maps.arden.lights || []);
  const lamp = (id, at, c) => lights.push({ id, x: at[0], y: at[1], r: 18, color: "#fff4d0", cond: `here:cb_quinn&sunalt<0&${c}` });
  lamp("cb_lamp_pre", SP.l1, "!quest:qcb_course");
  STATES.forEach(([f, sp], i) => lamp("cb_lamp_" + i, SP[sp], [ACTIVE, f].concat(STATES.slice(0, i).map(([g]) => "!" + g)).join("&")));
  lamp("cb_lamp_done", SP.c1, "questdone:qcb_course");

  G.items.cb_oldcard = { name: "Quinn's First Card", kind: "key", desc: "An index card in pencil. 1 TO 2: 079, 21. 2 TO 3: 285, 15. 3 TO 4: 125, 12, crossed out, SEE PHONE. 4 TO 5: 274, 15. Every number on it is right for the map and wrong for her compass." };
  G.quests.qcb_course = { name: "Control Three", region: "Arden", giver: "Quinn Becker",
    desc: "Quinn Becker, thirteen, is setting a compass course on Mercer Green for the new scouts in her troop. Every leg misses.", reward: "A new card" };

  // ===========================================================================
  // Events: the five controls, the rings where her count runs out
  // ===========================================================================
  for (const n of [1, 2, 3, 4, 5]) addEvent("arden", { x: C[n][0], y: C[n][1], on: "act", script: "cb_p" + n, cond: "quest:qcb_course" });
  // L1: the Mart's aluminum door sill (the door tile itself, faced from inside): the storm version's curb
  if (G.maps.arden_mart) (G.maps.arden_mart.events = G.maps.arden_mart.events || []).push({ x: 7, y: 6, on: "act", script: "cb_l_sill", cond: "cb_l_sill&!cb_dec&here:cb_quinn" });
  const m = G.maps.arden;
  const ring = (c, script, cond) => {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const x = c[0] + dx, y = c[1] + dy; if (!dx && !dy) continue;
      if (solid((m.tiles[y] || "")[x] || "T") || taken(m, x, y) || RESERVED.has(x + "," + y)) continue;
      if (Object.values(C).some((p) => p[0] === x && p[1] === y) || Object.values(SP).some((p) => p[0] === x && p[1] === y)) continue;
      m.events.push({ x, y, on: "step", script, cond });
    }
  };
  ring(SP.l1, "cb_ring1", "act>=2&here:cb_quinn&!questdone:qcb_course");
  ring(SP.l2, "cb_ring2", "cb_w2&!cb_l2&here:cb_quinn");
  ring(SP.l3, "cb_ring3", "cb_w3&!cb_l3&here:cb_quinn");
  ring(SP.c1, "cb_sat", "questdone:qcb_course&cb_posts&wd:sat&here:cb_quinn&!cb_sat");

  // routers
  const chain = (list, last) => list.reduceRight((acc, [c, then]) => [IF(c, then, acc)], last || []);
  const byState = (pick) => chain(STATES.map(([f, , s, post]) => [f, pick(s, post)]), []);
  for (const n of [1, 2, 3, 4, 5]) {
    G.scripts["cb_p" + n] = [IF("questdone:qcb_course", [call("cb_post")], [
      IF("!here:cb_quinn", [...N("A small hole in the grass, the size of a garden stake. Quinn takes her stakes home with her.")],
        byState((s, post) => (post === n ? [call(s)] : [call("cb_stake")]))),
    ])];
  }
  G.scripts.cb_talk = [IF("questdone:qcb_course", [call("cb_after")],
    chain(STATES.map(([f, , s]) => [f, [call(s)]]), [IF("act==2", [call("cb_meet")], [Qn("Twenty-one. Sorry. I'm counting.")])]))];
  G.scripts.cb_ring1 = [IF("!quest:qcb_course", [IF("act==2", [call("cb_meet")])], [IF("cb_w1&!cb_l1", [call("cb_land1")])])];
  G.scripts.cb_ring2 = [call("cb_land2")];
  G.scripts.cb_ring3 = [call("cb_land3")];

  Object.assign(G.scripts, {
    cb_stake: [IF("sunalt<0", [...N("One of Quinn's garden stakes, an orange-and-white flag clothespinned on, reflective tape round the top.")],
      [...N("One of Quinn's garden stakes, an orange-and-white flag clothespinned on and a number in marker.")])],
    cb_post: [IF("cb_posts", [...N("A short post, orange at the top, a number stenciled on it. Her troop dug these in.")],
      [...N("A small hole in the grass, the size of a garden stake.")])],

    // ---------------------------------------------------------------- 1. the hook
    cb_meet: [
      IF("sunalt<0", [...N("A girl in a headlamp is walking a straight line across the Green, whispering numbers. She stops. Three paces to her right, reflective tape on a garden stake catches the beam.")],
        [...N("A girl with a compass on a lanyard is walking a straight line across the Green, whispering numbers. She stops. Three paces to her right, a garden stake with an orange-and-white flag clothespinned to it.")]),
      IF("raining", [...N("Her hood's up. Whatever she's reading from is in a sandwich bag.")]),
      IF("snowcover>30", [...N("Behind her the same line of footprints, three or four times over, all stopping here.")]),
      Qn("Twenty-one."),
      say("Orion", "It's over there."),
      Qn("I know it's over there. It's supposed to be here."),
      Qn("Sorry. It's a course. For the new kids in my troop. I'm Troop Guide, so it's my job."),
      Qn("Five flags. You walk the bearing, you count paces, you find the flag. Every single leg misses."),
      ...N("She hands you an index card. 1 TO 2: 079, 21. 2 TO 3: 285, 15. 3 TO 4: 125, 12, crossed out, SEE PHONE. 4 TO 5: 274, 15."),
      say("Orion", "Where are the numbers from?"),
      Qn("The county map. I printed the Green off the website and did it with a protractor. Twice. Three I did three times."),
      Qn("The kids here say the Green's magnetic. Like there's old iron under it."),
      IF("party:cal&!highjump_dead", [say("Cal", "There's a theory about that. A caller on Night Line, years back, said the old—"), say("Cal", "No. Go on.")]),
      Qn("It would be kind of cool if it was."),
      say("Orion", "Walk it with me. From the start."),
      Qn("I'm Quinn. Quinn Becker. Start's down there, by the corner."),
      Qn("If it storms I wait in the Mart."),
      Q("qcb_course", "start", "Quinn Becker, thirteen, Troop Guide, is setting a five-flag compass course on Mercer Green for the new scouts in her troop. Every leg misses. The kids on the Green think it's magnetic. She's on the Green from seven on weekday mornings, from half past three most weekday afternoons, and on Saturday mornings. If it storms, she waits in the Arden Mart."),
      note("Control one, by the corner of the Green."),
      walk(SP.c1),
    ],

    // ---------------------------------------------------------------- 2. legs one and two, her numbers
    cb_leg1a: [
      ...N("Control one. Quinn puts her heels against the stake."),
      Qn("Leg one. Seventy-nine, twenty-one paces."),
      ...N("She turns the dial to 79, holds the compass flat against her belt, and turns her whole body until the red end of the needle sits inside the outline arrow."),
      Qn("Red in the shed."),
      ...N("She walks, counting under her breath every time her left foot lands."),
      count("One. Two. Three."), walk(SP.l1), count("...twenty, twenty-one."),
      set("cb_w1"),
      Q("qcb_course", "step", "Leg one: 79 degrees on her compass, twenty-one paces. A pace is two steps. Follow Quinn and see where her count runs out."),
      note("Follow Quinn."),
    ],
    cb_land1: [
      Qn("Twenty-one."),
      ...N("Control two is three paces to her right, and a step on."),
      IF("snowcover>30", [...N("Her prints run back to control one, straight as a ruler.")]),
      Qn("Three. It's always three."),
      say("Orion", "Same place every time?"),
      Qn("Every time. Three's worse. Three goes in the pond."),
      set("cb_l1"),
      Q("qcb_course", "step", "Leg one ran out three paces left of control two. She says it does every time. Leg two starts at control two."),
      note("Control two."),
      walk(SP.c2),
    ],
    cb_leg2a: [
      Qn("Two-eighty-five. Fifteen."),
      ...N("Dial, flat, turn, red in the shed. Off she goes back across the Green."),
      count("One. Two."), walk(SP.l2), count("...fourteen, fifteen."),
      set("cb_w2"),
      note("Follow Quinn."),
    ],
    cb_land2: [
      Qn("Fifteen."),
      ...N("Control three is at the edge of the grass by the Main Street sidewalk, two paces to her right."),
      say("Orion", "Left again."),
      Qn("So?"),
      say("Orion", "Three paces in twenty-one. Two in fifteen. Same angle both times. Seven or eight degrees."),
      Qn("Because the Green's magnetic."),
      say("Orion", "Maybe. Let's check it somewhere that isn't the Green."),
      set("cb_l2"),
      Q("qcb_course", "step", "Leg two missed to the left too: two paces in fifteen. Both legs are off by the same angle, about eight degrees. Check her compass against something off the Green."),
      note("Control three, by the Main Street sidewalk."),
      walk(SP.c3),
    ],

    // ---------------------------------------------------------------- 3. the curb: declination
    cb_decl: [
      ...N("You borrow her compass and step out to the curb, away from the lamp post, and line the long edge of the baseplate up with Main Street."),
      call("cb_curb"),
      Q("qcb_course", "step", "Main Street runs due east on Quinn's map. Her compass says 98. The map is drawn to true north; the needle points about eight degrees west of it here. She's added eight to every bearing. Walk it again from control one."),
      note("Control one."),
      walk(SP.c1),
    ],
    cb_curb: [
      say("Orion", "On your map, which way does Main Street go?"),
      Qn("Straight across. East."),
      say("Orion", "Ninety, then."),
      ...N("You turn the dial until the needle sits in the outline arrow, and read it off the index line. Ninety-eight."),
      Qn("That's not even the Green."),
      IF("party:elise", [say("Elise", "Declination. About eight west, here. Add eight.")], [
        say("Orion", "Your map's drawn to true north. The top of the page. The needle points at magnetic north, and here that's about eight degrees west of it."),
        ...N("You check it on your phone, well away from her compass. The NOAA calculator agrees: about eight degrees west, for here, this year."),
      ]),
      Qn("Oh my gosh. We did that. Declination. It was on a quiz."),
      Qn("West is best, you add it. I just didn't."),
      say("Orion", "Seventy-nine is eighty-seven. Two-eighty-five's two-ninety-three."),
      ...N("She writes them over the old ones in pen, then gets her phone out and changes three. She does the adding on her fingers, and checks it."),
      Qn("So the Green's not magnetic."),
      say("Orion", "Main Street's eight off and so's the Green. Same as everywhere in town."),
      Qn("Okay. Okay. So I walk it all again."),
      set("cb_dec"),
    ],

    // ---------------------------------------------------------------- 4. again, with eight added
    cb_leg1b: [
      Qn("Eighty-seven. Twenty-one."),
      ...N("Red in the shed. Left foot, left foot."),
      count("One. Two. Three."), walk(SP.c2),
      set("cb_r1"),
      note("Control two."),
    ],
    cb_arr2: [
      ...N("Twenty-one paces put her toe against control two."),
      Qn("Okay. Okay okay okay."),
      Qn("Two-ninety-three. Fifteen."),
      count("One. Two."), walk(SP.c3),
      set("cb_r2"),
      note("Control three."),
    ],
    cb_arr3: [
      ...N("Fifteen, and she's at the edge of the grass with control three against her shin."),
      Qn("Three."),
      ...N("She takes out her phone. It's in a wallet case, and she folds the flap back and holds the phone in her left hand a few inches from the compass, reading off it while she turns the dial."),
      Qn("One-thirty-three. Twelve."),
      count("One. Two."), walk(SP.l3),
      set("cb_w3"),
      note("Follow Quinn."),
    ],
    cb_land3: [
      ...N("Ten paces and she stops at the edge of the pond. Twelve would have her in it.",
        "Control four is four paces to her right, across the path."),
      Qn("THREE."),
      say("Orion", "One and two are fixed. That's still twenty degrees off, and only on three."),
      Qn("Then it's three. Three's the magnetic one."),
      say("Orion", "Three starts a step from the curb. There's a storm drain in the gutter there. The grate's cast iron."),
      Qn("So there is iron."),
      say("Orion", "Under the street. Not under the Green. Start three a few paces up the grass, away from the grate."),
      set("cb_l3"),
      Q("qcb_course", "step", "With eight added, legs one and two land on the posts. Leg three still runs into the pond, about twenty degrees off. There's a cast-iron storm drain in the gutter a step from control three. Start leg three away from it."),
      note("Control three."),
      walk(SP.c3),
    ],

    // ---------------------------------------------------------------- 5. the turn
    cb_turn: [
      ...N("Control three. Quinn walks four paces up the grass, away from the gutter, and turns to face the pond. Phone out, flap folded back, left hand. Compass flat in her right."),
      ...N("She brings the phone up to read the number off it and starts turning the dial. Then she stops."),
      Qn("Wait."),
      ...N("She lowers the phone. The needle swings back. She brings it up again, and the needle comes with it."),
      Qn("It's not the drain."),
      call("cb_magnet"),
      ...N("She goes back to the stake, puts the phone in her back pocket and takes leg three again. The needle settles twenty degrees from where it was."),
      Qn("One-thirty-three. Twelve."),
      count("One. Two."), walk(SP.c4),
      set("cb_turn"),
      Q("qcb_course", "step", "It wasn't the drain. Quinn saw it herself: her phone case shuts with a magnet in the flap, and held beside the compass it pulled the needle about twenty degrees. Phone in her pocket, leg three lands on control four."),
      note("Control four."),
    ],
    cb_magnet: [
      ...N("She does it again, slowly, bringing the phone in from arm's length. At arm's length the needle doesn't care. At a hand's width it leans twenty degrees toward the flap. When they touch it swings round to point at the phone, and stays there.",
        "She peels back the corner of the flap. Under the plastic leather, a magnet the size of a shirt button. It's what keeps the case shut."),
      Qn("It's my case."),
      Qn("I hold it right next to the compass. Every time. So I can read the number."),
      IF("cb_l3", [say("Orion", "I was going to blame the drain."), Qn("You did blame the drain."),
        IF("!cb_l_sill", [Qn("You checked Main Street standing right next to it."), say("Orion", "I did.")])]),
      Qn("I told the new kids the Green was magnetic. I told them there was iron under it."),
      ...N("She looks at the phone for a second."),
    ],

    // ---------------------------------------------------------------- 6. the new card
    cb_card: [
      ...N("Twelve paces put her on control four. She's already crouched, writing a new card on her knee."),
      call("cb_newcard"),
      Qn("Last leg. Two-eighty-two. Fifteen."),
      count("One. Two."), walk(SP.c5),
      set("cb_card"),
      note("Control five."),
    ],
    cb_newcard: [
      ...N("QUINN'S COURSE. ALL BEARINGS MAGNETIC. 1 TO 2: 087, 21. 2 TO 3: 293, 15. 3 TO 4: 133, 12. 4 TO 5: 282, 15. ONE PACE = TWO STEPS. PHONE IN THE OTHER POCKET."),
      Qn("Is 'other pocket' clear? It's clear."),
    ],
    cb_done: [
      ...N("Fifteen. Control five is at her toe."),
      Qn("That's all five."),
      IF("wd:sat", [Qn("The new kids are doing it next Saturday.")], [Qn("The new kids are doing it Saturday.")]),
      Qn("You can have the old card. It's wrong anyway."),
      give("cb_oldcard"),
      IF("party:elise", [say("Elise", "Good card.")]),
      Q("qcb_course", "done", "Every bearing on Quinn's new card is magnetic, and it says PHONE IN THE OTHER POCKET. The Green isn't magnetic. The new scouts run it on Saturday."),
    ],

    // ---------------------------------------------------------------- storms: the Mart doorway
    cb_mart: [
      IF("questdone:qcb_course", [Qn("If it stops, they're running it. Phones, other pocket.")], [
        IF("!quest:qcb_course&act>2", [...N("A girl with a compass on a lanyard, waiting out the weather in the doorway.")], [
          IF("quest:qcb_course", [...N("Quinn's in the Mart doorway, waiting out the weather, her flag stakes in the corner by the door."),
            IF("weather:storm", [Qn("When thunder roars, go indoors. It's a rule.")], [Qn("You can't see a flag in this.")])], [
          IF("weather:storm", [...N("In the Mart doorway, a girl with a compass on a lanyard watches the rain come down sideways. A bundle of garden stakes with orange-and-white flags leans in the corner by the door."),
              Qn("When thunder roars, go indoors. It's a rule.")],
            [...N("In the Mart doorway, a girl with a compass on a lanyard and a bundle of garden stakes with orange-and-white flags."), Qn("You can't see a flag in this.")]),]),
          IF("!quest:qcb_course", [
            Qn("I'm setting a course on the Green for the new kids in my troop. Every leg misses. Three goes in the pond. Kids say the Green's magnetic."),
            ...N("She shows you her card. 1 TO 2: 079, 21. 2 TO 3: 285, 15. 3 TO 4: 125, 12, crossed out, SEE PHONE. 4 TO 5: 274, 15. The misses are in pencil on the back, all to the left."),
            Qn("I'm Quinn. Quinn Becker."),
            Q("qcb_course", "start", "Quinn Becker, thirteen, Troop Guide, is setting a five-flag compass course on Mercer Green for the new scouts in her troop. Every leg misses. The kids on the Green think it's magnetic. She's on the Green from seven on weekday mornings, from half past three most weekday afternoons, and on Saturday mornings."),
          ]),
          // L1: the storm version is played in two touches: the door sill (cb_l_sill), then Quinn again (cb_l_mart2)
          IF("!cb_dec", [
            ...N("Every miss to the left, and by about the same angle. The front of the Mart runs square along Main Street."),
            set("cb_l_sill"), note("The Mart's door sill runs square along Main Street. Borrow her compass."),
          ], [call("cb_l_mart2")]),
        ]),
      ]),
    ],
    cb_l_sill: [
      ...N("You set her compass on the aluminum door sill, away from the coolers, with the long edge of the baseplate along it."),
      call("cb_curb"),
      note("Leg three on her card says SEE PHONE."),
    ],
    cb_l_mart2: [
      IF("!cb_turn", [
            say("Orion", "Show me how you take leg three."),
            ...N("Phone out, flap folded back, held in her left hand beside the compass so she can read the number. The needle swings to meet it."),
            call("cb_magnet"),
            ...N("Phone in her back pocket, she takes three again, pointing out at the street. The needle settles twenty degrees from where it was."),
            set("cb_turn"),
          ]),
          IF("!cb_card", [...N("She writes the new card out clean, against the glass of the door."), call("cb_newcard")],
            [...N("She holds up the new card, already written.")]),
          IF("wd:sat", [Qn("The new kids are doing it next Saturday. I'll walk it first. If it stops.")], [Qn("The new kids are doing it Saturday. I'll walk it first. If it stops.")]),
          Qn("You can have the old card. It's wrong anyway."),
          give("cb_oldcard"), set("cb_card"),
          Q("qcb_course", "done", "Every bearing on Quinn's new card is magnetic, and it says PHONE IN THE OTHER POCKET. The Green isn't magnetic. The new scouts run it on Saturday."),
    ],

    // ---------------------------------------------------------------- after: Saturdays
    cb_after: [
      IF("wd:sat&cb_posts&!cb_sat", [call("cb_sat")], [
        IF("cb_sat", [Qn("They're doing it backwards now. Five to one. You add one-eighty.")], [Qn("Phone in the other pocket.")]),
      ]),
    ],
    cb_sat: [
      set("cb_posts"),
      ...N("Saturday on the Green. Three younger scouts in neckerchiefs, compasses on lanyards, and Quinn with the new card."),
      ["spawn", "cb_k1", "kid", 30, 31, "right"], ["spawn", "cb_k2", "kid", 30, 32, "right"], ["spawn", "cb_k3", "kid", 32, 32, "up"],
      Qn("Phones. Other pocket. Show me."),
      ...N("Three phones go into three back pockets."),
      Qn("Leg one. Eighty-seven. Twenty-one paces. Go."),
      ["move", "cb_k1", "to:51,27", { wait: false }], ["move", "cb_k2", "to:52,28", { wait: false }], ["move", "cb_k3", "to:41,29"],
      say("Kid", "Twenty-one!"),
      ...N("He's ten paces short, alone in the middle of the grass. The other two are standing on control two."),
      Qn("Every OTHER step."),
      ...N("He looks at his feet. Then he walks on, counting out loud, left foot only, and puts his hand on the post."),
      ["move", "cb_k3", "to:51,26"],
      Qn("He counted every step. Everybody does that once."),
      set("cb_sat"),
    ],
  });

  // the stakes go home with her; the posts go in after the next night
  G.hooks = G.hooks || {};
  (G.hooks.dayChange = G.hooks.dayChange || []).push((X) => {
    const S = X && X.S; if (S && S.quests && S.quests.qcb_course && S.quests.qcb_course.state === "done") S.flags.cb_posts = true;
  });

  // ===========================================================================
  // Barks and talks
  // ===========================================================================
  Object.assign(G.barks, {
    cb_quinn_pre: { who: "cb_quinn", map: "arden", r: 4, cond: "!quest:qcb_course", lines: ["...nineteen, twenty, twenty-one.", "Three paces. Again."] },
    cb_quinn_go: { who: "cb_quinn", map: "arden", r: 3, wd: WK, hour: "7", holiday: "!cb_summer", cond: "minute>=450&!questdone:qcb_course", prio: 1, lines: ["I have to go in a minute.", "One more leg. Then I have to go."] },
    cb_quinn_sat: { who: "cb_quinn", map: "arden", r: 4, cond: "questdone:qcb_course", lines: ["Every OTHER step.", "Red in the shed.", "Phones. Other pocket."] },
    cb_kid: { who: "pp_parkkid", map: "arden", r: 3, act: "2-6", cond: "quest:qcb_course&!cb_dec", lines: ["The Green's magnetic. Everybody knows.", "My cousin's compass went crazy here."] },
    cb_kid2: { who: "pp_parkkid", map: "arden", r: 3, act: "2-6", cond: "questdone:qcb_course", lines: ["It's not magnetic. It was her phone. And math."] },
    cb_walker: { who: "pp_walker", map: "arden", r: 3, act: "2-6", cond: "cb_posts", lines: ["New posts. The scouts put them in."] },
  });
  Object.assign(G.talks, {
    cb_tk_foundry: { who: ["cal"], map: ["arden"], act: "2-6", prio: 1, cond: "questdone:qcb_course&!highjump_dead", lines: [
      ["Cal", "I really wanted the Green to be magnetic."],
      ["Orion", "So did she."],
      ["Cal", "There was iron in this town. The foundry."],
      ["Orion", "On Foundry Lane."],
      ["Cal", "...Yeah."],
    ] },
    cb_tk_drain: { who: ["elise"], map: ["arden"], act: "2-6", prio: 1, cond: "cb_turn&cb_l3", lines: [
      ["Elise", "The storm drain."],
      ["Orion", "It's cast iron."],
      ["Elise", "She was holding a magnet."],
      ["Orion", "She found it."],
      ["Elise", "She did."],
    ] },
    cb_tk_curb: { who: ["elise"], map: ["arden"], act: "2-6", prio: 1, cond: "cb_dec", lines: [
      ["Elise", "You checked it against Main Street."],
      ["Orion", "It's the one line in town I know the direction of."],
      ["Elise", "That's what I'd have done."],
    ] },
  });

  // ===========================================================================
  // Drawing: her stakes (while she's out), the posts (after), footprints in snow, the headlamp
  // ===========================================================================
  const DIG = { 1: ["010", "110", "010", "010", "111"], 2: ["110", "001", "010", "100", "111"], 3: ["110", "001", "010", "001", "110"],
    4: ["101", "101", "111", "001", "001"], 5: ["111", "100", "110", "001", "110"] };
  // walked lines, by flag: [flag, from, to] in tiles
  const LINES = [["cb_w1", C[1], SP.l1], ["cb_w2", C[2], SP.l2], ["cb_r1", C[1], C[2]], ["cb_r2", C[2], C[3]],
    ["cb_w3", C[3], SP.l3], ["cb_turn", C[3], C[4]], ["cb_card", C[4], C[5]]];
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);
  on("draw:ground", (X, ox, oy) => {
    if (X.mapId !== "arden" || !X.g || !X.cond) return;
    if (!X.cond("snowcover>30") || !X.cond(ACTIVE) || !(X.here && X.here("cb_quinn"))) return;
    const T = X.TS || 16, g = X.g;
    // only her latest walk: older lines would just read as noise in the snow
    const last = LINES.filter(([f]) => X.cond(f)).pop();
    for (const [, a, b] of last ? [last] : []) {
      const ax = a[0] * T + 8, ay = a[1] * T + 8, bx = b[0] * T + 8, by = b[1] * T + 8, len = Math.hypot(bx - ax, by - ay), n = Math.floor(len / 6);
      const ux = (bx - ax) / len, uy = (by - ay) / len;
      for (let i = 1; i <= n; i++) { const s = i % 2 ? 2 : -2, px = ax + ux * i * 6 - uy * s - ox, py = ay + uy * i * 6 + ux * s - oy;
        g.fillStyle = "rgba(70,86,112,0.75)"; g.fillRect(Math.round(px), Math.round(py), 2, 2); }
    }
  });
  on("draw:sprites", (X, spr, ox, oy) => {
    if (X.mapId !== "arden" || !X.g || !X.cond) return;
    const T = X.TS || 16, g = X.g, f = (sx, sy) => (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(sx + x, sy + y, w, h); };
    const posts = X.cond("cb_posts"), stakes = !posts && X.cond("act>=2&!questdone:qcb_course") && X.here && X.here("cb_quinn");
    if (posts || stakes) for (const n of [1, 2, 3, 4, 5]) {
      const [tx, ty] = C[n];
      spr.push({ y: ty * T + 0.4, draw: () => { const sx = tx * T - ox, sy = ty * T - oy, p = f(sx, sy);
        p("rgba(0,0,0,0.22)", 6, 14, 5, 2);
        if (posts) {
          p("#6a5a44", 7, 3, 3, 12); p("#8a785c", 7, 3, 1, 12); p("#e8702a", 7, 1, 3, 3); p("#f4f2ea", 6, 6, 5, 7);
          DIG[n].forEach((row, yy) => [...row].forEach((b, xx) => { if (b === "1") p("#2a2a2a", 7 + xx, 7 + yy, 1, 1); }));
        } else {
          p("#9a7a50", 8, 2, 1, 13); p("#c8c8c8", 8, 2, 1, 2);                                 // stake, tape at the top
          p("#ffffff", 9, 3, 5, 5); for (let k = 0; k < 5; k++) p("#e8702a", 9 + k, 3 + k, 5 - k, 1); // the orange-and-white flag
          p("#3a3a3a", 9, 3, 1, 2);                                                            // the clothespin
        }
      } });
    }
    // her headlamp, before sunrise and after sunset
    if (X.cond("sunalt<0") && X.npcs) for (const n of X.npcs) {
      if (!(n.def && (n.def._body === "cb_quinn" || n.def.id === "cb_quinn")) || !(X.npcVisible && X.npcVisible(n))) continue;
      const px = Math.round(n.px - ox), py = Math.round(n.py - oy);
      spr.push({ y: n.py + 0.6, draw: () => {
        g.fillStyle = "#2a2a2a"; g.fillRect(px + 4, py - 8, 8, 1);   // the strap
        g.fillStyle = "#fffbe0"; g.fillRect(px + 7, py - 9, 2, 2);   // the lamp (its glow is a map light, above)
      } });
    }
  });
})(window.GAME);

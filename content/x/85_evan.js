// ORION Retro expansion, A5: Evan, "Tuesdays" (content/x/85_evan.js). Prefix ev_.
// Design: Design/EXPANSION.md §4.1 (Evan), §4.4 L17 and the quiet beat "Evan at Bench 03", §4.5 (Evan never misses a
// Saturday -> qar_cole_file -> C8). Voices: Design/audit/characters/Evan.txt, Josie.txt. Real clock, real date (§8).
//
// CHAPTERS
//   1  "Every Saturday"  ta_field, Saturday 9-12. Talk to Evan on the sideline (marker sideline).
//      Acts II-IV, and Act V once the science fair is over (tn_fair_done). Act VI is out: Josie is at home all day
//      from Act VI on (tn_josie_in, 20_town.js), and nobody should be in two places.
//      In season (ev_fall 22 Aug-21 Nov, ev_spring 7 Mar-6 Jun, real date at home) it's an under-11 game, Arden
//      Service against Harlan, and Orion is drafted as linesman (L17). Out of season it's Evan and Josie alone on the
//      empty field, and Orion goes in goal. Both end on "Every Saturday. Even the rain ones." and set ev_sat.
//      Not in a thunderstorm (Evan's schedule entry carries weather:"!storm").
//      The field is free on Saturday mornings: R1's football is Mon-Thu 15-18 practice, Fri 9-12 lining, Fri 18-22 games.
//   2  "Bench 03"  field_lab, Acts VI-VII before the airport (!tn_reference_done), every night 21:00-00:59.
//      Orion's badge stopped opening the lab in Act V, so the way in is the Plant Road approach on arden (step tiles
//      31,8 and 32,8, just south of R1/20_town's tiles): the back row is lit, Orion taps on the glass, Evan lets him in.
//      Talk to Evan at Bench 03 (he sits at 3,4). Sets ev_b3_done. Sets up C8 ("You're always saying you measure stuff
//      against a reference") without spending it.
//   Small: a Garza kid in kit on the step of the Coles' old house (ta_foundry, cole_house), Saturdays 8-9 in season,
//      Acts II-V; a sandwich board on the field fence; barks that point at both chapters.
//
// QUESTS  none. Both chapters are missable flavour by Rule 4 of ARC-BRIEF.md: the quest simulator holds 07:00 Monday,
//         and neither a Saturday morning nor a night fits it honestly. Each chapter has a window that recurs weekly
//         (1) or nightly (2) inside its acts. The arc's existing quests stay where they are: qar_gate_motor,
//         qar_science_fair, qar_cole_file, qar_reference (20_town.js). Nothing here touches them.
// PEOPLE  ev_josie (new person: Josie on the field). evan: three schedule entries spliced in at index 1, after the
//         Act V critical entry ("on the step until v_evan"), so coverage's critical window is untouched.
// PUSHES  ta_field: npcs (players, ref, Harlan's coach, two parents), one sign event.
//         ta_foundry: one npc. arden: two step events, one light. G.calendar.holidays: ev_fall, ev_spring.
// FLAGS set here: ev_sat, ev_b3_done. Read: tn_fair_done, tn_reference_done (20_town.js).
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "looks", "portraits", "people", "barks"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers (the shared ones from the brief)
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
  function addLights(mapId, list) { const m = G.maps[mapId]; if (!m) return; (m.lights = m.lights || []).push(...list); }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const set = (f) => ["set", f];
  const W = (ms) => ["wait", ms];

  // ===========================================================================
  // Calendar: the rec seasons, by the real date at home
  // ===========================================================================
  G.calendar = G.calendar || {}; G.calendar.holidays = G.calendar.holidays || {};
  G.calendar.holidays.ev_fall = { from: "08-22", to: "11-21" };
  G.calendar.holidays.ev_spring = { from: "03-07", to: "06-06" };
  const SEASON = "ev_fall,ev_spring", OFF = "!ev_fall,ev_spring";
  const SAT = { wd: "sat", hour: "9-12" };

  // ===========================================================================
  // Looks
  // ===========================================================================
  Object.assign(G.looks, {
    ev_kit: { hair: "#5a3a20", skin: "#e8c09a", shirt: "#e8c030", pants: "#2a2a30", style: "short", small: true },
    ev_kit2: { hair: "#1a1410", skin: "#9a6848", shirt: "#e8c030", pants: "#2a2a30", style: "long", small: true },
    ev_harlan: { hair: "#c89a5a", skin: "#f0cdb0", shirt: "#3a8a4a", pants: "#e8e4dc", style: "short", small: true },
    ev_harlan2: { hair: "#2a1a10", skin: "#b07a52", shirt: "#3a8a4a", pants: "#e8e4dc", style: "long", small: true },
    ev_josie_kit: { hair: "#3a2414", skin: "#f0c8a2", shirt: "#e8c030", pants: "#2a2a30", style: "long", small: true },
    ev_ref: { hair: "#3a2414", skin: "#e8bb94", shirt: "#1e1e22", pants: "#1e1e22", style: "long" },
    ev_hcoach: { hair: "#6a6a6a", skin: "#e2b48e", shirt: "#3a8a4a", pants: "#3a3a40", style: "cap" },
  });
  Object.assign(G.portraits, { Ref: "ev_ref", "Harlan coach": "ev_hcoach" });

  // ===========================================================================
  // People: Josie on the field; Evan's Saturdays and his nights at Bench 03
  // ===========================================================================
  G.people.ev_josie = { name: "Josie", look: "ev_josie_kit", talk: "ev_josie_talk", sched: [
    { act: "2-4", ...SAT, holiday: SEASON, weather: "!storm", map: "ta_field", at: [15, 14], face: "up", idle: "pace:2" },
    { act: 5, cond: "tn_fair_done", ...SAT, holiday: SEASON, weather: "!storm", map: "ta_field", at: [15, 14], face: "up", idle: "pace:2" },
    { act: "2-4", ...SAT, holiday: OFF, weather: "!storm", map: "ta_field", at: [25, 13], look: "tn_josie", face: "right" },
    { act: 5, cond: "tn_fair_done", ...SAT, holiday: OFF, weather: "!storm", map: "ta_field", at: [25, 13], look: "tn_josie", face: "right" },
  ] };
  const evan = G.people.evan;
  if (evan && evan.sched) {
    evan.sched.splice(1, 0,
      // in season on the sideline; out of season in the far goal
      { act: "2-4", ...SAT, holiday: SEASON, weather: "!storm", map: "ta_field", at: [16, 9], face: "down", talk: "ev_sat_evan" },
      { act: 5, cond: "tn_fair_done", ...SAT, holiday: SEASON, weather: "!storm", map: "ta_field", at: [16, 9], face: "down", talk: "ev_sat_evan" },
      { act: "2-4", ...SAT, holiday: OFF, weather: "!storm", map: "ta_field", at: [29, 13], face: "left", talk: "ev_sat_evan" },
      { act: 5, cond: "tn_fair_done", ...SAT, holiday: OFF, weather: "!storm", map: "ta_field", at: [29, 13], face: "left", talk: "ev_sat_evan" },
      { act: "6-", cond: "!ev_b3_done&!tn_reference_done", hour: "21-1", map: "field_lab", at: [3, 4], pose: "sit", face: "up", nudge: [0, -4], talk: "ev_b3" });
  }

  // ===========================================================================
  // ta_field: Saturday, in season
  // ===========================================================================
  const GAME = (o) => Object.assign({ ...SAT, holiday: SEASON, cond: "here:evan", dir: "left" }, o);
  addNpc("ta_field", GAME({ id: "ev_k0", x: 5, y: 13, look: "ev_kit", dir: "right", talk: "ev_kid" }));
  addNpc("ta_field", GAME({ id: "ev_k1", x: 10, y: 12, look: "ev_kit2", dir: "right", talk: "ev_kid", idle: "pace:2" }));
  addNpc("ta_field", GAME({ id: "ev_k2", x: 11, y: 15, look: "ev_kit", dir: "right", talk: "ev_kid", idle: "pace:2" }));
  addNpc("ta_field", GAME({ id: "ev_k3", x: 13, y: 11, look: "ev_kit2", dir: "right", talk: "ev_kid", idle: "pace:2" }));
  addNpc("ta_field", GAME({ id: "ev_h0", x: 18, y: 11, look: "ev_harlan", talk: "ev_hkid", idle: "pace:2" }));
  addNpc("ta_field", GAME({ id: "ev_h1", x: 22, y: 12, look: "ev_harlan2", talk: "ev_hkid", idle: "pace:2" }));
  addNpc("ta_field", GAME({ id: "ev_h2", x: 23, y: 15, look: "ev_harlan", talk: "ev_hkid", idle: "pace:2" }));
  addNpc("ta_field", GAME({ id: "ev_h3", x: 29, y: 13, look: "ev_harlan2", talk: "ev_hkid" }));
  addNpc("ta_field", GAME({ id: "ev_ref", x: 17, y: 16, look: "ev_ref", dir: "up", talk: "ev_ref_talk", idle: "pace:3" }));
  addNpc("ta_field", GAME({ id: "ev_hcoach", x: 20, y: 9, look: "ev_hcoach", dir: "down", talk: "ev_hcoach_talk" }));
  addNpc("ta_field", GAME({ id: "ev_mom", x: 6, y: 4, look: "woman1", dir: "down", talk: "ev_parent", pose: "sit", nudge: [0, -5] }));
  addNpc("ta_field", GAME({ id: "ev_dad", x: 7, y: 4, look: "man3", dir: "down", talk: "ev_parent", pose: "sit", nudge: [0, -5] }));
  addEvent("ta_field", { x: 15, y: 2, on: "act", script: "ev_sign" });
  // L2: the linesman's half of the touchline (the game plays when you get there with the flag)
  if (G.maps.ta_field) G.maps.ta_field.events.push({ x: 22, y: 9, area: [21, 9, 26, 10], on: "step", script: "ev_l_line", cond: "ev_l_flag&!ev_sat&here:evan&holiday:" + SEASON });

  // ta_foundry: the end house, the Saturday ride
  addNpc("ta_foundry", { id: "ev_garza", x: 7, y: 16, look: "ev_kit", dir: "down", talk: "ev_garza_talk", wd: "sat", hour: "8-9", holiday: SEASON, cond: "act>=2&act<=5&!weather:storm" });

  // arden: the lab at night (Bench 03 is back row, far left)
  for (const x of [31, 32]) addEvent("arden", { x, y: 8, on: "step", script: "ev_b3_door", cond: "act>=6&time:night&!ev_b3_done&!tn_reference_done" });
  addLights("arden", [{ id: "ev_b3_glow", x: 26, y: 6, r: 26, color: "#ffe8b0", cond: "act>=6&!tn_reference_done" }]);

  // ===========================================================================
  // Scripts
  // ===========================================================================
  Object.assign(G.scripts, {
    ev_sign: [IF("holiday:" + SEASON, [...N("A sandwich board zip-tied to the fence. ARDEN REC SOCCER. U-11, SATURDAYS, 9 A.M. NO DOGS ON THE FIELD. PLEASE DON'T YELL AT THE REF. SHE IS FOURTEEN.")],
      [...N("A sandwich board zip-tied to the fence. ARDEN REC SOCCER. SEASON'S OVER. SIGN-UPS AT THE LIBRARY. Someone has added, in marker: THANK YOU COACHES.")])],

    // ---------------------------------------------------------------- chapter 1
    ev_sat_evan: [IF("ev_sat", [IF("holiday:" + SEASON, [say("Evan", "Flag's in the bag if the linesman's kid still has strep.")], [say("Evan", "Same goal. Nine. Josie's been practicing.")])],
      [IF("holiday:" + SEASON, [IF("ev_l_flag", [say("Evan", "Your line's over there. Past their coach. Don't talk to him.")], [["call", "ev_sat_game"]])], [["call", "ev_sat_off"]])])],

    ev_sat_game: [
      ...N("Arden Service, in yellow, against Harlan, in green. The under-11s play sideways across the football field, between two goals on wheels."),
      IF("weather:rain,drizzle", [...N("It's raining. Nobody has mentioned it.")]),
      say("Evan", "Orion. Good. You can see a line?"),
      say("Orion", "I can see a line."),
      say("Evan", "Linesman's home with a kid with strep. Here."),
      ...N("He hands you a yellow flag on a stick that used to be a broom."),
      say("Evan", "Ball goes out, point which way. Somebody's offside, put it up."),
      say("Orion", "How do I know who's offside?"),
      say("Evan", "You'll know. Or you won't, and a dad will tell you."),
      IF("party:elise|party:nadia|party:cal", [say("Evan", "Your people can sit with the parents. Don't look at the Harlan dads.")]),
      set("ev_l_flag"),
      ["note", "The touchline, past the Harlan coach. Your flag, your half."],
    ],
    // L2 split: you walk the flag to your line, and the game plays from there
    ev_l_line: [
      ["bars", true],
      ["move", "player", "to:22,9", { face: "down" }],
      ["camera", 19, 12],
      ["move", "ev_k1", "to:16,12", { speed: "run", wait: false }], ["move", "ev_h0", "to:15,11", { speed: "run", wait: false }],
      ...N("Evan coaches the way he fixes gate motors: out loud, from the side, to whoever's closest."),
      say("Evan", "Spread out! ...Not that much. Come back some."),
      ["move", "ev_josie", "to:18,13", { speed: "run", wait: false }],
      say("Evan", "Josie! Josie. Good. Whatever that was, do that."),
      say("Josie", "Dad. Sit down."),
      ...N("He doesn't sit down."),
      W(500),
      ...N("Second half. A Harlan defender is watching a plane. Josie is standing well behind him, waiting for the ball."),
      ["move", "ev_josie", "to:21,10", { speed: "run" }],
      ["face", "ev_josie", "player"],
      say("Josie", "Mr. Mercer, is that offside?"),
      ["choice", null, [
        ["Put the flag up", [say("Orion", "...Probably.")]],
        ["Leave it down", [...N("You leave it down. From the far side, a Harlan dad: \"That's offside, linesman.\""), say("Orion", "...Probably.")]],
      ]],
      ["gesture", "player", "point:up", { hold: 1200 }],
      ...N("You put the flag up about halfway."),
      ["move", "ev_ref", "to:20,12", { speed: "run" }],
      say("Ref", "Is it up or isn't it?"),
      say("Orion", "It's up."),
      ...N("The Harlan parents clap for you. You didn't want that."),
      say("Josie", "That's one."),
      ["move", "ev_josie", "to:15,14", { speed: "run", wait: false }],
      W(600),
      ...N("Harlan wins, four to two. Arden Service gets orange slices anyway, and the keeper cries about a shoe."),
      ["camera", "player"],
      ["bars", false],
      ["move", "evan", "to:@player", { speed: "walk" }],
      ["gesture", "evan", "carry"],
      ...N("You give him back the flag. He puts it in the mesh bag with the cones."),
      say("Orion", "Same time next week?"),
      say("Evan", "Every Saturday. Even the rain ones."),
      ...N("He goes to find the last cone."),
      set("ev_sat"),
    ],

    ev_sat_off: [
      ...N("The field's empty. Season's over. Evan is in the far goal with his hands on his knees, and Josie is lining up a penalty from a cone."),
      say("Evan", "Don't say it."),
      say("Orion", "I didn't say anything."),
      say("Josie", "Mr. Mercer, you're in goal. Dad dives the way I'm going to kick it."),
      say("Evan", "I dive the way my back lets me."),
      ["move", "evan", "to:27,11", { wait: false }],
      ["move", "player", "to:29,13", { face: "left" }],
      ["choice", null, [
        ["Dive left", [...N("She puts it in the other corner. She writes something down in a notebook on the cone.")]],
        ["Dive right", [...N("She puts it in the other corner. She writes something down in a notebook on the cone.")]],
        ["Stand there", [...N("She kicks it straight at you. You stop it, mostly with your stomach."), say("Josie", "Don't move next time either.")]],
      ]],
      W(500),
      say("Orion", "Same time next week?"),
      say("Evan", "Every Saturday. Even the rain ones."),
      ...N("He goes to get the ball out of the fence."),
      set("ev_sat"),
    ],

    ev_josie_talk: [IF("holiday:" + SEASON, [IF("ev_sat", [say("Josie", "You're a good linesman. You don't yell.")], [say("Josie", "We're Arden Service. We're named after a garage.")])],
      [say("Josie", "Dad's in goal. He's not good. He knows.")])],
    ev_kid: [say("Kid", "Coach says spread out. We're spreading.")],
    ev_hkid: [say("Kid", "Our coach has a clipboard.")],
    ev_ref_talk: [say("Ref", "I get twenty dollars a game. Nobody yell at me.")],
    ev_hcoach_talk: [say("Harlan coach", "Good group he's got. Lot of... enthusiasm.")],
    ev_parent: [IF("weather:rain,drizzle", [say("Parent", "We brought umbrellas. Then we stopped holding them.")], [say("Parent", "Harlan again. There's four teams.")])],
    ev_garza_talk: [
      ...N("On the step of the end house, a kid in a yellow ARDEN SERVICE shirt, shin guards on over his socks, waiting for a ride."),
      say("Kid", "Coach Evan says quarter to nine. He's always there first. He brings the cones."),
    ],

    // ---------------------------------------------------------------- chapter 2
    ev_b3_door: [
      ...N("The lab's dark, except for the back row. Far left."),
      ["choice", null, [
        ["Tap on the glass", [
          ...N("Evan comes through the lobby in his socks and badges the door open. He holds it with his foot."),
          say("Evan", "You walk past here a lot for a guy whose badge doesn't work."),
          ["sfx", "door"],
          ["warp", "field_lab", 3, 8],
        ]],
        ["Keep walking", []],
      ]],
    ],

    ev_b3: [
      ["light", "ev_lamp", "on", { at: [3, 4], r: 44 }],
      ...N("Bench 03. Somebody has been watering the fern. It has a saucer now.",
        "The trace from that first day is still pinned to the corkboard, smiley face and all."),
      say("Evan", "Pull the other chair over. That one's mine now."),
      say("Evan", "Show me how to read it. In case it does it again on my shift."),
      say("Orion", "It probably won't."),
      say("Evan", "Then it's a short lesson."),
      ["pose", "player", "sit", { at: [4, 4], face: "up" }],
      ["gesture", "player", "point", { wait: false }],
      say("Orion", "The flat line is the reference. GPS time. Everything on here is measured against it."),
      say("Orion", "These three are our boxes. Each one keeps its own time. Most nights they sit on the line, a few nanoseconds either way."),
      say("Orion", "At 03:17:12 all three step off it together. Four-point-eight milliseconds. Then they come back."),
      say("Evan", "So they agree with each other the whole time. They just stop agreeing with the satellites."),
      say("Orion", "...Yes."),
      ...N("It took you most of a day to get to that sentence."),
      say("Evan", "I mean. You lost me at 'reference.' Go again. Slower."),
      ...N("You go through it again, slower. He nods in the right places, a little before you get to them."),
      IF("wd:tue", [say("Evan", "Good night for it, anyway. Tuesday. Nothing happens.")]),
      say("Evan", "Okay. Go home. Leah's going to think I've got you on nights."),
      say("Orion", "When do you want to go over it again?"),
      say("Evan", "Who said again."),
      W(900),
      IF("wd:tue", [say("Evan", "Next Tuesday.")], [say("Evan", "Tuesday.")]),
      set("ev_b3_done"),
      ["warp", "arden", "lab_out"],
      ...N("Halfway across the lot you look back. The back row's still lit."),
    ],
  });

  // ===========================================================================
  // Barks
  // ===========================================================================
  const bark = (id, who, o, lines) => { G.barks["ev_" + id] = Object.assign({ who }, o, { lines }); };
  bark("lab_sat", "evan", { map: "field_lab", act: "2-4", holiday: SEASON }, ["Saturday, nine, the high school. I need a linesman.", "U-11s. Josie's team. Yellow shirts."]);
  bark("lab_off", "evan", { map: "field_lab", act: "2-4", holiday: OFF }, ["Saturday I'm at the high school field. Nine.", "Josie's working on penalties."]);
  bark("field", "evan", { map: "ta_field", wd: "sat", holiday: SEASON, r: 6 }, ["Spread out!", "Less spread!", "Good! Do that again!"]);
  bark("step6", "evan", { map: "arden", act: "6-", hour: "16-21", cond: "!ev_b3_done&!tn_reference_done" }, ["If the back row's lit some night, that's me."]);
})(window.GAME);

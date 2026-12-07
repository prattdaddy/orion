// ORION Retro expansion, package A: "Carrier" (content/x/73_carrier.js). Prefix rf_ (maps, scripts, flags, items, barks,
// talks; quest qrf_carrier). Design: Design/ACT2-GROWTH.md §3.0 and §3.A (this file's spec and its ownership table);
// STORY-BIBLE §1.2 (the noise is never offered as the step's cause by the game, only by Dennis, and ruled out on screen),
// §2.1; EXPANSION §5.
//
// THE IDEA. Orion's week at work. Night shift's ticket: the lab's GPS mast loses about 3 dB of carrier-to-noise on every
// satellite at the same hours every day. Dennis would like it written up as interference and as the cause of Bench 03,
// so both tickets close. The plot says no: the sags start the evening after the step and 23:17 that night is flat. Orion
// builds a direction antenna out of Evan's tape measure, takes a bearing from the mast, walks it down Foundry Lane, and
// finds Irene Petrakis's attic TV amplifier oscillating on top of GPS L1. Unplugging it would kill her channel, so he
// fixes it properly. The plot goes flat and Dennis signs the true write-up.
//
// THE NOISE WINDOWS (the Petrakises' TV hours, every day, Arden's real clock): 05-09 (he puts it on at five for the
//   weather, she turns it off at nine), 12-13 (her program), 17-22 (evenings). The amplifier is powered up the coax from a
//   power inserter on the TV's switched strip, so TV on = amplifier on = noise. Condition word rf_noise; text token
//   {rf_next} names the next window ("noon", "five", "five in the morning"). Onset: the evening after the step, 17:00
//   (10/26, story day 1, after Orion's Act I shift; Irene bought the box in Harlan that afternoon). Act II always starts
//   later. The step night, 23:17, is flat. No weekday names for story events (the player's weekday isn't the story's).
//
// QUEST qrf_carrier "Carrier" (35-40 min). Starts in Act II only; finishable in II-IV; lapses (fails, with a log line) at
// Act V through an actChange hook, as X2 does, because the badge stops opening the lab there.
//   1 The ticket. Dennis in the break room (weekdays 7-16): a step ring round him (tn_break_room 7,5 / 9,5 / 8,6). Any
//     other hour: taped to the desk at field_lab 8,3 with his sticky note. Either way Dennis's ask comes with it.
//   2 The plot (field_lab 10,3, any hour). Rules the step out by dates and by physics. Somebody's TV hours.
//   3 The antenna. Evan's tape measure: Evan in person (weekdays 7-16, he walks over to 10,3) or his tape on his bench
//     with a note. The package's one fetch. Built "at the scope bench" (narrated; the scope bench tile isn't ours).
//   4 The bearing (antenna_yard 17,4, beside the mast), only inside a noise window; outside: "Flat. It comes back at
//     five." A calm covers the yard walk both ways (the yard's Act I encounters).
//   5 Hotter/colder on ta_foundry rows 7-9: columns 40, 30, 22 (texture), 18 and 14 (the house), only in a window.
//   6 The source. Mr. Petrakis on his step (7-11, dry): a step ring round 16,7. Otherwise the door 16,6 (put first over
//     ta_door_quiet; knock 05-22): Irene answers. Inside: new map rf_petrakis (front room and attic, 16x10). The turn: her
//     channel. Fix in the attic, any hour, any weather (Irene puts the TV on if it's off): cap the open outputs and turn
//     it down, or swap in the lab's filtered amplifier. Both keep fifty-one two.
//   (3b optional: once he's read the plot, a ring round Dennis plays Orion's no in person; Dennis holds out till the close.)
//   7 Close at the plot. Dennis signs in person (weekdays 7-16, he comes out to the desk) or it goes in his tray; the
//     tray version is signed at the ring next time he's in. The quest ends at the plot either way.
//   07:00 Monday: Dennis (7-16) -> plot (05-09 window) -> Evan (in at 7) -> yard bearing -> Foundry Lane -> Petrakis on
//     the step if dry, else the knock -> attic -> plot -> Dennis signs. January: dark at seven (flashlight/porch light
//     text), the attic is indoors. July: daylight. Storms: the knock path.
// EXTRAS: barks for Dennis, Evan (his tape), Darlene (bench 05 nights; quiet after tn_c1_read), Irene. After the quest,
//   Petrakis gets one line that knows Orion (ring, any act before VII), or Irene through the front window in TV hours.
// TALKS: Nadia on Dennis's ask (field_lab, tn_break_room), Elise on the paint stirrer (antenna_yard, ta_foundry; a joke,
//   so !highjump_dead).
// FIGHTS none. No random encounters on rf_petrakis.
// FLAGS set here: rf_* only. Read: tn_c1_read, highjump_dead.
// PUSHES (helpers only, add-only): field_lab 2 act events (8,3 / 10,3) and two chained drawers on those shelf tiles;
//   tn_break_room 9 step events (three rings round Dennis 8,5); antenna_yard 1 act event (17,4); ta_foundry 15 step events
//   (columns 40/30/22/18/14, rows 7-9), 6 step events (two rings round Petrakis 16,7), 1 act event put first on 16,6.
//   Chained tile drawers (console, column, iwall, shelf) draw only on rf_petrakis, apart from the two field_lab shelves.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "talks", "tileDrawers", "conds", "condWords", "textTokens", "hooks"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers (the shared add-only set)
  // ===========================================================================
  const solid = (ch) => (G.tiles[ch] || [0, 1])[1];
  const taken = (m, x, y) => [].concat(m.npcs || [], m.events || [], m.warps || []).some((o) => o.x === x && o.y === y && o.on !== "step");
  function spot(mapId, x, y, allowSolid) {
    const m = G.maps[mapId];
    for (let r = 0; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const tx = x + dx, ty = y + dy, ch = (m.tiles[ty] || "")[tx];
      if (ch && (allowSolid || !solid(ch)) && !taken(m, tx, ty)) return [tx, ty];
    }
    throw new Error(`no free tile near ${mapId} ${x},${y}`);
  }
  function addEvent(mapId, e) { const m = G.maps[mapId]; if (!m) return; const [x, y] = spot(mapId, e.x, e.y, e.on === "act"); (m.events = m.events || []).push(Object.assign({}, e, { x, y })); }
  // exact placement for step rings and lane columns: the tile must be walkable and free of npcs and warps
  function stepAt(mapId, x, y, script, cond) {
    const m = G.maps[mapId]; if (!m) return; const ch = (m.tiles[y] || "")[x];
    if (ch == null || solid(ch) || [].concat(m.npcs || [], m.warps || []).some((o) => o.x === x && o.y === y)) throw new Error(`rf: bad step tile ${mapId} ${x},${y}`);
    (m.events = m.events || []).push({ x, y, on: "step", script, cond });
  }
  // first on its tile: wins while its cond holds; otherwise the tile's own event runs as before
  function firstEvent(mapId, e) { const m = G.maps[mapId]; if (m) (m.events = m.events || []).unshift(Object.assign({}, e)); }
  function chainDrawer(name, mapId, fn) {
    const prev = G.tileDrawers[name];
    G.tileDrawers[name] = (X, td) => (X && X.mapId === mapId ? fn(X, td) : prev ? prev(X, td) : false);
  }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (p, opts) => ["choice", p, opts];
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const take = (i, n) => ["take", i, n || 1];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const note = (t) => ["note", t];
  const DAY = "sun:day";
  const DENNIS_IN = "wd:mon,tue,wed,thu,fri&hour>=7&hour<16"; // his break-room hours (14_people), for scenes off his map
  const KNOCK = "hour>=5&hour<22";
  const ON = "quest:qrf_carrier&!questdone:qrf_carrier&!rf_lapsed&act<5"; // the quest is running

  // ===========================================================================
  // The noise windows: a condition word and a text token (Arden's real clock)
  // ===========================================================================
  const tvOn = (h) => (h >= 5 && h < 9) || h === 12 || (h >= 17 && h < 22);
  const reg = () => { const L = G.life; if (L && L.addTimeTerm && !reg.done) { L.addTimeTerm("rf_noise"); reg.done = 1; } };
  G.condWords.rf_noise = (S, X) => { reg(); const L = G.life; return !!L && tvOn(L.clock(X ? X.MID : null).h); };
  (G.hooks.boot = G.hooks.boot || []).push(reg);
  reg();
  G.textTokens.rf_next = (S, X, c) => {
    const firstDay = S && (S.day || 1) - (S.actDay || 1) + 1 === 1; // Act II's first day: noon hasn't been seen yet
    return c.h >= 22 || c.h < 5 ? "five in the morning" : c.h < 12 && !firstDay ? "noon" : "five";
  };

  // an unfinished "Carrier" lapses when Act V starts (the badge stops opening the lab); the door says the same if touched
  const LAPSE = "I never finished chasing the noise on the mast. Somebody else has the ticket now.";
  (G.hooks.actChange = G.hooks.actChange || []).push((X, act) => {
    const S = X && X.S, q = S && S.quests && S.quests.qrf_carrier;
    if (act >= 5 && q && q.state === "active" && !S.flags.rf_lapsed) { S.flags.rf_lapsed = true; q.state = "fail"; q.log.push(LAPSE); }
  });

  // ===========================================================================
  // Looks, people, items, quest
  // ===========================================================================
  Object.assign(G.looks, {
    rf_irene: { hair: "#dcd8d2", skin: "#deae86", shirt: "#4e6a5a", pants: "#3a3440", style: "bun", acc: ["glasses"] },
  });
  if (!G.portraits.Irene) G.portraits.Irene = "rf_irene";
  if (!G.portraits.Dennis) G.portraits.Dennis = "man3";

  Object.assign(G.items, {
    rf_ticket: { name: "Ticket: GPS Mast", kind: "key", desc: "From the overnight queue, initialled D.P. Carrier-to-noise low on every satellite, about 3 dB, for hours at a time. Cause: a question mark." },
    rf_yagi: { name: "Tape-Measure Yagi", kind: "key", desc: "Four pieces of Evan's tape measure bolted across a paint stirrer, cut for 1575 megahertz. It hears one direction better than the others." },
  });
  Object.assign(G.quests, {
    qrf_carrier: { name: "Carrier", region: "Arden", giver: "Dennis", desc: "Night shift says the lab's GPS mast keeps losing signal for hours at a time. Dennis would like it to be the same thing as Bench 03.", reward: "A true write-up" },
  });

  // ===========================================================================
  // 1-3, 7: THE LAB (field_lab 8,3 and 10,3; the break room ring round Dennis)
  // ===========================================================================
  addEvent("field_lab", { x: 8, y: 3, on: "act", script: "rf_desk", cond: "act==2&!quest:qrf_carrier" });
  addEvent("field_lab", { x: 10, y: 3, on: "act", script: "rf_plot", cond: "act>=2&act<=4" });
  for (const [x, y] of [[7, 5], [9, 5], [8, 6]]) {
    stepAt("tn_break_room", x, y, "rf_dennis_ticket", "act==2&!quest:qrf_carrier&here:dennis");
    stepAt("tn_break_room", x, y, "rf_dennis_tray", "rf_tray&!rf_signed&here:dennis");
    stepAt("tn_break_room", x, y, "rf_dennis_no", "rf_plot&!rf_told&!rf_fixed&here:dennis&" + ON);
  }

  const TICKET = "GPS MAST. C/N0 LOW ON ALL SATELLITES, ABOUT 3 DB, FOR HOURS AT A TIME. CAUSE: ?";

  Object.assign(G.scripts, {
    // the desk by the logger: the ticket, taped down, when Dennis isn't in to hand it over
    rf_desk: [
      IF(DENNIS_IN, [...N("A square of masking tape on the desk by the logger, and nothing under it. A sticky note in Dennis's hand: MERCER. SEE ME. —D.")], [
        ...N("Taped to the desk by the logger, a ticket from the overnight queue.", TICKET, "Initials in the corner: D.P."),
        ...N("Stuck on top of it, a note in Dennis's hand: MERCER. SAME ANTENNA AS YOUR BENCH THING? IF IT'S ALL INTERFERENCE, WRITE BOTH UP THAT WAY AND WE CLOSE BOTH. 2 RED SQUARES ON CORPORATE'S PAGE. —D."),
        set("rf_ask_note"), call("rf_start"),
      ]),
    ],
    // in person, weekdays 7-16
    rf_dennis_ticket: [
      ...N("Dennis, at the table with a coffee, holding a printout at arm's length."),
      say("Dennis", "Mercer. Night shift left you something."),
      ...N(TICKET, "Initials in the corner: D.P."),
      say("Dennis", "When Darlene opens a ticket, it's a real ticket. That's the trouble with Darlene."),
      say("Dennis", "Your bench jumps. Now the mast's sick. Same antenna, same building, same week."),
      say("Dennis", "Corporate has a page with every open ticket on it as a little square. Open is red. I have two red squares, and I'm told red is bad."),
      say("Dennis", "So if it's all one thing, interference, you write both of them up that way and I close both."),
      say("Orion", "If it's one thing."),
      say("Dennis", "I'm saying if. I'm a big believer in if."),
      call("rf_start"),
    ],
    rf_start: [
      give("rf_ticket"),
      Q("qrf_carrier", "start", "Night shift's ticket: the lab's GPS mast keeps losing about 3 dB of signal for hours at a time. Dennis wants it written up as interference, and as the cause of the Bench 03 step, so corporate can close both."),
      note("The mast's plot is on the spare monitor, the desk on the other side of the logger."),
    ],

    // the spare monitor: a router through the whole quest
    rf_plot: [
      IF("!quest:qrf_carrier", [...N("The spare monitor, with the GPS mast's health page on it. It runs all day. Nobody looks at it.")], [
        IF("questdone:qrf_carrier", [...N("The mast's plot. Green, all the way across, and the yellow stops where you were in the Petrakises' attic.")], [
          IF("rf_lapsed", [...N("The mast's plot. Somebody else has the ticket now.")], [
            IF("!rf_plot", [call("rf_plot_read")], [
              IF("!rf_yagi", [IF("here:evan", [call("rf_tape_evan")], [call("rf_tape_note")])], [
                IF("!rf_fixed", [
                  IF("rf_bearing", [...N("The plot. Still yellow in the hours. The lane, then the house.")],
                    [...N("The antenna's built. The mast is out the back door, at the far end of the yard."), ["calm", 60]]),
                ], [call("rf_close")]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
    rf_plot_read: [
      ...N("The mast's receiver logs the carrier-to-noise of every satellite it tracks. You put everything since the step on the spare monitor as a grid: one row a day, one column an hour."),
      ...N("Most of it is the same flat green. Forty-six dB-hertz, give or take."),
      IF("actday==1&hour<13", [
        ...N("Then, from five o'clock the evening after the step, a bar of yellow to ten that night. Three dB down, and back up on the hour."),
        IF("hour>=5", [...N("And again this morning, from five.")]),
      ], [...N("Then, from five o'clock the evening after the step, bars of yellow. Five to ten at night. Five to nine in the morning. Noon to one. Three dB down, and back up on the hour.")]),
      say("Orion", "Every satellite at once."),
      ...N("A tree or a roof takes out one satellite at a time. This takes all of them together, whichever side of the sky they're on. Something is raising the floor under all of them."),
      ...N("You scroll back to the night of the step. 23:17. Flat green."),
      say("Orion", "Not the step. It started the next evening, and it's never been on at eleven at night."),
      say("Orion", "And noise doesn't do that anyway. It makes a clock a few nanoseconds fuzzier. It doesn't move three of them four-point-eight milliseconds in the same second."),
      IF("rf_ask_note", [...N("You write under Dennis's note: NO. STARTED THE NEXT EVENING. FLAT AT 23:17. —O.M.")],
        [...N("Dennis is going to keep one red square.")]),
      IF("actday==1&hour<13", [...N("Five to ten at night. Five in the morning. Those aren't the sky's hours. Those are somebody's.")],
        [...N("Five in the morning. Noon. Five to ten. Those aren't the sky's hours. Those are somebody's.")]),
      ...N("The usual suspect is a TV antenna amplifier that's gone into oscillation. They've knocked out GPS for half a mile around before now."),
      say("Orion", "The mast hears the whole sky. I need something that hears one direction."),
      set("rf_plot"),
      IF("actday==1&hour<13", [Q("qrf_carrier", "step", "The plot: 3 dB down on every satellite at once, 17-22 the evening after the step and again from 05 this morning. 23:17 on the step night is flat. It isn't the step. They look like somebody's TV hours. I need a direction antenna.")],
        [Q("qrf_carrier", "step", "The plot: 3 dB down on every satellite at once, 05-09, 12-13 and 17-22, starting at five the evening after the step. 23:17 on the step night is flat. It isn't the step. They look like somebody's TV hours. I need a direction antenna.")]),
      IF("here:evan", [note("Something to cut. Evan has a tape measure on his belt.")], [note("Something to cut. Evan leaves his tape measure on his bench.")]),
    ],

    // the antenna: Evan in person (weekdays 7-16), or his tape on his bench
    rf_tape_evan: [
      ...N("Across the room, Evan is reading a gate-motor manual with his feet on a chair."),
      say("Orion", "Evan. Your tape measure."),
      say("Evan", "What are you measuring?"),
      say("Orion", "Nothing. I'm cutting it."),
      ...N("He looks at you. Then he unclips it from his belt and brings it over."),
      ["move", "evan", "to:11,4", { speed: "walk", face: "up" }],
      say("Evan", "It comes back."),
      call("rf_build"),
      say("Evan", "That was twenty-five feet."),
      say("Orion", "It's still twenty-three feet and change."),
      ...N("He hooks the end over the edge of the desk out of habit. There's no hook. The blade starts at fourteen inches."),
      say("Evan", "Josie uses this."),
      say("Orion", "Tell her to subtract fourteen."),
      say("Evan", "She'll love that. That's the worst part."),
      call("rf_pack"),
    ],
    rf_tape_note: [
      ...N("Evan isn't in. His tape measure is on his bench by the door, with a strip of tape on the case in his capitals: EVAN'S. IT COMES BACK."),
      call("rf_build"),
      ...N("You put what's left of it back where it was, with a note: STARTS AT 14 IN. NOW. SORRY. —O."),
      call("rf_pack"),
    ],
    rf_build: [
      ...N("At the scope bench you pull out a foot and a bit and cut four pieces off the end, each a little shorter than the last. At GPS frequency, half a wave is under four inches."),
      ...N("You bolt them across a wooden paint stirrer an inch and a half apart: a reflector at the back, the driven element split in the middle for the coax, two directors in front."),
      ...N("It looks like a fishbone. On the analyzer it has a front and a back."),
      give("rf_yagi"), set("rf_yagi"),
    ],
    rf_pack: [
      ...N("Then you pack. The handheld analyzer off the scope bench. The spare inline amplifier out of the receiver cabinet, for when it's faint. The step attenuator, for when it isn't. A pocketful of 75-ohm caps from the connector drawer."),
      ...N("And, off the surplus shelf, a UHF antenna amplifier still in its box, with a filter in it that stops well short of GPS. In case."),
      Q("qrf_carrier", "step", "Built a four-element Yagi out of the end of Evan's tape measure. Take a bearing from the mast while the noise is on: 05-09, 12-13 or 17-22."),
      note("The antenna yard: out the lab's back door. The mast is at the far end."),
      ["calm", 60],
    ],

    // 7: the close, at the plot
    rf_close: [
      ...N("The plot."),
      IF("rf_noise", [...N("It's inside the hours, and the newest column is green. The yellow stops at the minute you were in the attic.")],
        [...N("The yellow stops at the minute you were in the attic. You'll look again at {rf_next} anyway.")]),
      ...N("You write it up.",
        "MAST C/N0 LOW, ALL SVS, ~3 DB, 05-09 / 12-13 / 17-22 LOCAL. ONSET 10/26 17:00. CAUSE: RESIDENTIAL TV AMPLIFIER, FOUNDRY LANE, OSCILLATING. FIXED AT SOURCE. CUSTOMER KEEPS RECEPTION. NOT RELATED TO THE 03:17:12 UTC STEP."),
      take("rf_ticket"),
      IF(DENNIS_IN, [
        ["spawn", "rf_dennis_lab", "man3", 11, 4, "left"],
        ...N("Dennis comes out of the break room with his coffee and reads it over your shoulder, all the way to the bottom."),
        call("rf_dennis_signs"),
        set("rf_done"),
        Q("qrf_carrier", "done", "A TV amplifier in an attic on Foundry Lane, feeding back on itself on top of GPS. Fixed, and Irene Petrakis keeps her channel. Not related to the step. Dennis signed it."),
      ], [
        ...N("Dennis isn't in. It goes in his tray, on top, where he can't say he didn't see it."),
        set("rf_tray"), set("rf_done"),
        Q("qrf_carrier", "done", "A TV amplifier in an attic on Foundry Lane, feeding back on itself on top of GPS. Fixed, and Irene Petrakis keeps her channel. Not related to the step. It's in Dennis's tray."),
      ]),
    ],
    // optional, mid-quest: Orion tells him no, in person
    rf_dennis_no: [
      set("rf_told"),
      IF("rf_ask_note", [say("Dennis", "You got my note.")], [say("Dennis", "Well?")]),
      say("Orion", "It isn't the bench. It started the evening after the step, and it's never been on at eleven at night."),
      say("Dennis", "Nobody at corporate is going to check what time it was on."),
      say("Orion", "I checked."),
      ...N("Dennis takes the lid off his coffee and puts it back on."),
      say("Dennis", "So I keep a red square."),
      say("Orion", "You keep one. I'm going to find the other one."),
      say("Dennis", "Find it first. Then we'll talk about what it says."),
    ],
    rf_dennis_tray: [
      ...N("Dennis has your write-up on the table, under his coffee."),
      call("rf_dennis_signs"),
    ],
    rf_dennis_signs: [
      say("Dennis", "Foundry Lane."),
      say("Orion", "An attic. Somebody's TV."),
      say("Dennis", "And the last line. You didn't have to write the last line."),
      say("Orion", "It's true."),
      say("Dennis", "I didn't say it wasn't."),
      ...N("He signs it on the line, with a pen from his pocket that says ARDEN SAVINGS & LOAN."),
      say("Dennis", "One green square. I'll go and look at it."),
      IF("rf_swap", [
        say("Dennis", "The amplifier off the surplus shelf."),
        say("Orion", "It's in her attic."),
        say("Dennis", "It was never here."),
      ]),
      set("rf_signed"),
    ],
  });

  // the plot on the monitor (field_lab 10,3) and the ticket on the desk (8,3), drawn over the shelf tiles
  chainDrawer("shelf", "field_lab", (X, td) => {
    const at = (x, y) => td.tx === x && td.ty === y;
    if (!at(10, 3) && !at(8, 3)) return td.base(), true;
    const S = X.S || {}, F = S.flags || {}, act = S.act || 1, g = td.g;
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(td.sx + x, td.sy + y, w, h); };
    td.base();
    if (at(8, 3)) { // the ticket, until it's picked up
      const Lc = G.life && G.life.clock ? G.life.clock("field_lab") : null, dIn = Lc && Lc.dow >= 1 && Lc.dow <= 5 && Lc.h >= 7 && Lc.h < 16;
      if (act === 2 && !dIn && !(S.quests || {}).qrf_carrier) { f("#f4f0e4", 4, 4, 8, 6); f("#9a968c", 5, 5, 6, 1); f("#9a968c", 5, 7, 4, 1); f("#f0d84a", 9, 3, 4, 4); }
      return true;
    }
    f("#2a2c30", 1, 1, 14, 11); f("#0e1a14", 2, 2, 12, 8); f("#4a4c52", 7, 12, 2, 2); f("#3a3c42", 5, 14, 6, 1);   // bezel, screen, stand
    const sag = act >= 2 && act <= 4 && !F.rf_fixed;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { // rows are days, columns hours; yellow in the TV hours
      const tv = c === 1 || c === 3 || c === 4, late = (r >= 2 || (r === 1 && c === 4)) && !(F.rf_fixed && r === 3);
      f(sag && tv && late ? "#e0c040" : "#3aa860", 3 + c * 2, 3 + r * 2, 1, 1);
    }
    return true;
  });

  // ===========================================================================
  // 4: THE BEARING (antenna_yard 17,4, beside the mast)
  // ===========================================================================
  addEvent("antenna_yard", { x: 17, y: 4, on: "act", script: "rf_yard", cond: "rf_yagi&!rf_bearing&" + ON });
  Object.assign(G.scripts, {
    rf_yard: [
      IF(DAY, [...N("The mast, bright against the sky. You set the analyzer up on the cabinet at its foot.")],
        [...N("The mast, its red light blinking over you. You set the analyzer up on the cabinet at its foot and hold the flashlight in your teeth.")]),
      IF("weather:rain,drizzle,storm", [...N("You keep the screen under the front of your jacket.")]),
      IF("rf_noise", [
        ...N("The inline amplifier, then the stirrer. There it is: a narrow peak sitting just off 1575.42, barely clear of the floor. The satellites themselves are down under the floor where you'll never see them. This isn't."),
        ...N("You turn slowly, the stirrer out at arm's length. The peak rises and falls. It's loudest to the west-southwest."),
        ...N("Two hundred forty-five degrees, give or take fifteen. A four-element beam isn't a rifle."),
        ...N("That way is the back fence, the trees, and past them the roofs along Foundry Lane."),
        set("rf_bearing"),
        Q("qrf_carrier", "step", "From the mast, the noise bears about 245 degrees: west-southwest, toward Foundry Lane. Walk it while it's on."),
        note("Foundry Lane: down Plant Road and west, past Evan's, to the far end."),
      ], [
        ...N("The inline amplifier, then the stirrer. Nothing over the floor anywhere you point it."),
        ...N("Flat. It comes back at {rf_next}."),
      ]),
      ["calm", 40],
    ],
  });

  // ===========================================================================
  // 5-6: FOUNDRY LANE (ta_foundry: lane columns on rows 7-9, rings round Petrakis 16,7, the door 16,6)
  // ===========================================================================
  for (const [x, z] of [[40, 1], [30, 2], [22, 3], [18, 4], [14, 4]]) for (const y of [7, 8, 9]) {
    stepAt("ta_foundry", x, y, "rf_lane" + z, "rf_bearing&!rf_house&" + (z < 4 ? "!rf_z" + z + "&" : "") + ON);
  }
  for (const [x, y] of [[15, 7], [17, 7], [16, 8]]) {
    stepAt("ta_foundry", x, y, "rf_pk_ring", "rf_bearing&!rf_inside&!rf_l_in&here:ta_petrakis&" + ON);
    stepAt("ta_foundry", x, y, "rf_after_ring", "questdone:qrf_carrier&!rf_after&act<7");
  }
  firstEvent("ta_foundry", { x: 16, y: 6, on: "act", script: "rf_door", cond: "quest:qrf_carrier&rf_bearing&!rf_lapsed" });

  const FLAT_LANE = IF("!rf_lane_flat", [set("rf_lane_flat"), ...N("Foundry Lane. You hold the stirrer up anyway. The analyzer is flat. It comes back at {rf_next}.")]);
  const LANE = (n, lines) => [IF("rf_noise", [set("rf_z" + n), ...N(...lines)], [FLAT_LANE])];
  Object.assign(G.scripts, {
    rf_lane1: LANE(1, ["Foundry Lane. The peak is taller here than it was at the yard. You take the inline amplifier out of the line. You won't need it again."]),
    rf_lane2: LANE(2, ["Ten dB of attenuation in, and it's still climbing. It peaks toward the houses on the north side of the lane, ahead of you."]),
    rf_lane3: LANE(3, ["At the end of the old hall. Twenty dB in. Swinging the stirrer, it wants the duplex ahead."]),
    rf_lane4: [IF("rf_noise", [call("rf_found")], [FLAT_LANE])],
    rf_found: [
      ...N("Thirty dB in, and the meter's still near the top. You point the stirrer at the duplex's left-hand door, then its right. The right."),
      say("Orion", "It's in there."),
      set("rf_house"),
      Q("qrf_carrier", "step", "The right-hand door of the duplex on Foundry Lane, the Petrakises'. Whatever it is, it's inside."),
    ],

    // the door, put first over ta_door_quiet
    rf_door: [
      IF("act>=5&!questdone:qrf_carrier", [set("rf_lapsed"), Q("qrf_carrier", "fail", LAPSE), call("ta_door_quiet")], [
        IF("questdone:qrf_carrier", [call("rf_door_after")], [
          IF("rf_inside|rf_l_in", [IF(KNOCK, [
            IF("here:ta_petrakis", [...N("Mr. Petrakis leans aside to let you by.")], [...N("Irene lets you back in without a word and goes back to her chair.")]),
            ["warp", "rf_petrakis", "entry"]], [...N("Dark, and the TV's off. Come back after five.")])], [
            IF("here:ta_petrakis", [call("rf_pk_ring")], [
              IF("rf_house", [IF(KNOCK, [call("rf_knock")], [...N("Dark, and the TV's off. Come back after five.")])], [
                IF("rf_noise", [call("rf_found"), call("rf_knock")],
                  [...N("A duplex door with a doorbell taped over. The analyzer's flat, and without it this door is the same as any other. It comes back at {rf_next}.")]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
    rf_knock: [
      IF("rf_noise", [...N("You knock. Inside, a TV is going, loud.")], [...N("You knock. Inside, nothing, and then slippers.")]),
      IF("hour<7", [...N("The door opens on the chain. Irene Petrakis, in a housecoat, who has been up since he got up.")],
        [IF("rf_noise", [...N("The door opens on the chain. Irene Petrakis, in a cardigan, the remote still in her hand.")],
          [...N("The door opens on the chain. Irene Petrakis, in a cardigan, her hands still wet from the sink.")])]),
      say("Irene", "We don't need any."),
      say("Orion", "Mrs. Petrakis? Orion Mercer. I'm from the lab on Plant Road. Something in your house is putting noise on our GPS antenna."),
      say("Irene", "We have a television."),
      say("Orion", "Is there an antenna in the attic? With a little box on it?"),
      say("Irene", "...Who told you about the box?"),
      ...N("You hold up the stirrer. She looks at it, and at you, and at it again. Then she takes the chain off."),
      ["warp", "rf_petrakis", "entry"],
      // L1: inside, the room is yours to cross: Irene in her chair (rf_room), then the TV (rf_l_room2)
      set("rf_l_in"), note("The front room. Irene's back in her chair, in front of the TV."),
    ],
    // Mr. Petrakis on his step, 7-11, dry
    rf_pk_ring: [
      IF("!rf_house", [IF("rf_noise", [...N("The meter climbs with every step toward the duplex. At the step it's near the top with thirty dB in."), set("rf_house"),
        Q("qrf_carrier", "step", "The right-hand door of the duplex on Foundry Lane, the Petrakises'. Whatever it is, it's inside.")],
      [IF("!rf_pk_flat", [set("rf_pk_flat"), ...N("Mr. Petrakis lifts his mug at you. The analyzer is flat. It comes back at {rf_next}.")])])]),
      IF("rf_house", [
        IF(DAY, [...N("Mr. Petrakis on his step with his LOCAL 112 TREASURER mug, and the stirrer pointed at the door behind him.")],
          [...N("Mr. Petrakis on his step under the streetlight with his mug, and the stirrer pointed at the door behind him.")]),
        say("Mr. Petrakis", "Whatever you're selling, she already bought one."),
        say("Orion", "Mercer. I'm from the lab on Plant Road. Something in your house is putting noise on our GPS antenna."),
        say("Mr. Petrakis", "Plant Road. With Cole's boy."),
        say("Orion", "With Evan."),
        say("Mr. Petrakis", "In my house."),
        say("Orion", "Is there a TV antenna in your attic? With a little box on it?"),
        ...N("He looks from the stirrer to the door behind him. Then he gets up, which takes some doing, and opens it."),
        say("Mr. Petrakis", "Irene. A man from Plant Road about your box."),
        ...N("From inside: \"He can't have it.\""),
        set("rf_pk_led"),
        ["warp", "rf_petrakis", "entry"],
        ["spawn", "rf_pk_in", "ta_petrakis", 8, 8, "up", { persist: true }],
        set("rf_l_in"), note("The front room. Irene's in her chair, in front of the TV."),
      ]),
    ],

    // inside: the turn
    rf_room: [
      IF("rf_pk_led", [["spawn", "rf_pk_in", "ta_petrakis", 8, 8, "up", { persist: true }]]),
      ...N("The front room. A sideboard of photographs, a couch with a blanket over the back, and a flat TV that's newer than everything else in the room."),
      IF("rf_noise", [...N("It's on. The picture's perfect.")], [...N("It's off. So is the power strip it's plugged into, which has its own switch.")]),
      IF("rf_pk_led", [...N("Irene Petrakis is in the chair in front of it.")]),
      say("Irene", "Fifty-one two. Fifty-one one is the news. Fifty-one two is mine. It comes from a long way off."),
      say("Irene", "It used to break up into little squares right when somebody was about to say who did it."),
      say("Orion", "When did the box go in?"),
      say("Irene", "The day it went to squares in the middle of my program. I went to Harlan after lunch, to the hardware."),
      IF("rf_pk_led", [say("Mr. Petrakis", "I had it up by five."), say("Irene", "He had it up by five.")],
        [say("Irene", "He had it up by five. He went up that ladder like he was sixty.")]),
      ...N("Five o'clock. On the plot, the yellow starts at five the evening after the step."),
      say("Orion", "When's the TV on?"),
      say("Irene", "He puts it on at five for the weather. I turn it off at nine. Noon is my program. Then five till ten."),
      set("rf_l_tv"), note("The TV. Whatever's in the attic keeps its hours."),
    ],
    // L1: the second half happens at the set (rf_tv), where the power block is
    rf_l_room2: [
      IF("rf_pk_led", [["spawn", "rf_pk_in", "ta_petrakis", 8, 8, "up", { persist: true }]]),
      ...N("Behind the set, a little power block on the antenna lead, plugged into the strip. It sends power up the coax to the box in the attic. TV on, box on."),
      say("Orion", "The box is a good idea. It's also making noise right where the satellites are, every hour this TV's on."),
      say("Irene", "So you're going to unplug it."),
      say("Orion", "Then you'd lose fifty-one two."),
      say("Irene", "Then no."),
      say("Orion", "Then no. Can I see it?"),
      IF("rf_pk_led", [say("Mr. Petrakis", "Hatch is in the corner. Pull the string. I'll be on the step."), ["despawn", "rf_pk_in"]],
        [say("Irene", "Hatch is in the corner. Pull the string. Don't fall through my ceiling.")]),
      set("rf_inside"),
      Q("qrf_carrier", "step", "Irene Petrakis's TV amplifier, in the attic, powered up the coax whenever the TV's on. She bought it for one channel, fifty-one two. Unplugging it would cost her the channel. Fix it properly."),
    ],
  });

  // ===========================================================================
  // MAP: rf_petrakis (16 x 10). Attic (rows 1-3) over the front room (rows 5-8); a pull-down ladder at x 3.
  // ===========================================================================
  G.maps.rf_petrakis = {
    name: "The Petrakis House", music: "home",
    tiles: [
      "----------------",
      "----kk_a___kE---",
      "---__________---",
      "--_X__________--",
      "---X------------",
      "-n_X__v______kp-",
      "-______________-",
      "-_hh__rrr______-",
      "-p__________j__-",
      "-------D--------",
    ],
    entry: [7, 8], markers: { entry: [7, 8], attic: [3, 3] },
    amb: { any: "quiet" },
    npcs: [
      { id: "rf_irene", x: 6, y: 7, look: "rf_irene", dir: "up", talk: "rf_irene_talk", pose: "sit", cond: "rf_house" },
    ],
    events: [
      { x: 3, y: 3, on: "step", script: "rf_attic_in", cond: "!rf_attic_seen" },
      { x: 12, y: 1, on: "act", script: "rf_amp" },
      { x: 7, y: 1, on: "act", script: "rf_antenna" },
      { x: 4, y: 1, on: "act", script: "rf_boxes" }, { x: 5, y: 1, on: "act", script: "rf_boxes" }, { x: 11, y: 1, on: "act", script: "rf_boxes" },
      { x: 6, y: 5, on: "act", script: "rf_tv" },
      { x: 1, y: 5, on: "act", script: "rf_photos" },
    ],
    warps: [{ x: 7, y: 9, to: "ta_foundry", x2: 16, y2: 8 }],
  };

  Object.assign(G.scripts, {
    rf_attic_in: [
      set("rf_attic_seen"),
      ...N("The attic. Pink insulation between the joists, a path of boards across them, boxes on the boards, and a bulb on a pull chain that lights about half of it."),
      IF(DAY, [...N("Daylight comes in around the vent at the far end.")]),
      ...N("At the far end, a gray antenna on a rafter, and a cable running from it to a little box."),
    ],
    rf_antenna: [...N("The TV antenna: a gray panel with a bow-tie of elements behind the plastic, screwed to a rafter and aimed through the wall at a station a long way off.")],
    rf_boxes: [...N("CHRISTMAS. THE GOOD DISHES. A box of paperbacks with the covers torn off, the way the drugstore used to send them back.")],
    rf_photos: [...N("Photographs on the sideboard: a wedding in black and white, two little girls on this same front step, the girls grown, and a lot of school pictures of children probably grown by now too.")],
    rf_tv: [IF("rf_l_tv&!rf_inside", [call("rf_l_room2")], [
      IF("rf_noise", [
        IF("hour<9", [...N("The TV. Fifty-one one, with the sound low: a man in front of a weather map.")], [
          IF("hour<13", [...N("The TV. Fifty-one two: two people in a hospital corridor, not saying something.")], [...N("The TV. Fifty-one two: a game show, and Irene answering before the contestants.")]),
        ]),
      ], [...N("The TV, off at the strip.")]),
      IF("rf_fixed", [IF("rf_swap", [...N("Behind it, the power block still feeds the attic. A different box up there now.")], [...N("Behind it, the power block still feeds the attic. The same box, turned down.")])]),
    ])],
    rf_irene_talk: [
      IF("rf_l_in&!rf_l_tv&!rf_inside", [call("rf_room")], [IF("rf_l_tv&!rf_inside", [say("Irene", "You keep looking at my set.")], [IF("rf_fixed", [say("Irene", "It comes in. I keep looking at it to see if it's going to stop.")],
        [say("Irene", "Do what you like up there. I keep fifty-one two.")])])]),
    ],

    // the attic box: the fix (any hour; Irene puts the TV on if it's off)
    rf_amp: [
      IF("rf_fixed", [IF("rf_swap", [...N("The lab's amplifier on the rafter: one input, one output. Her old box sits on top of CHRISTMAS.")],
        [...N("Her box, capped and turned down, the input lead run away from it along the rafter.")])], [
        IF("!rf_inside", [...N("A little box on a rafter, with cables.")], [call("rf_fix")]),
      ]),
    ],
    rf_fix: [
      IF("!rf_noise", [
        say("Orion", "Mrs. Petrakis? Can you put the TV on?"),
        ...N("From down below: \"Which channel?\""),
        say("Orion", "Yours."),
        ...N("The strip clicks, and somebody on fifty-one two starts saying something."),
      ]),
      ...N("The box: a four-way distribution amplifier the size of a paperback, warm, hung on the rafter by its own cables. One output runs down to the TV. The other three are bare connectors. The gain knob is turned as far as it goes, and the input lead is coiled right up against it."),
      ...N("You hold the stirrer a foot away. The analyzer is off the top of the screen with all forty dB of attenuation in."),
      say("Orion", "There you are."),
      ...N("It's hearing itself and oscillating, and part of that lands right on GPS."),
      ...N("From the bottom of the ladder: \"Is it broken?\""),
      say("Orion", "It's loud."),
      CH(null, [
        ["Cap the open outputs and turn it down", [
          ...N("You thread a 75-ohm cap onto each open output, run the input lead away along the rafter, and turn the gain back a third of the way. The peak drops into the floor and stays there."),
          set("rf_pad"),
        ]],
        ["Swap in the lab's amplifier", [
          ...N("You take her box down and put the lab's in its place: one input, one output, and a filter that stops well below GPS. The peak drops into the floor and stays there."),
          ...N("Her box goes on top of CHRISTMAS, in case she wants it."),
          set("rf_swap"),
        ]],
      ]),
      ...N("Downstairs, you find the TV's signal screen, which Irene has never seen and doesn't like."),
      IF("rf_swap", [...N("51-2. SIGNAL 81. LOCKED.")], [...N("51-2. SIGNAL 64. LOCKED.")]),
      say("Irene", "Is that bad?"),
      IF("rf_swap", [say("Orion", "It's better than it was.")], [say("Orion", "It's enough.")]),
      say("Irene", "So I keep fifty-one two."),
      say("Orion", "You keep it."),
      say("Irene", "And the satellites?"),
      say("Orion", "They're fine."),
      say("Irene", "I'm going to go and tell him I fixed the satellites."),
      set("rf_fixed"),
      Q("qrf_carrier", "step", "Her amplifier had three open outputs, its gain all the way up and its input coiled on its output: oscillating on top of GPS. Fixed in the attic. Fifty-one two still comes in."),
      note("Back to the plot at the lab, the spare monitor."),
    ],
  });

  // attic drawers (rf_petrakis only): the amplifier, the antenna, cardboard boxes instead of shelves
  chainDrawer("console", "rf_petrakis", (X, td) => {
    const GF = window.GFX, g = td.g; if (!GF || !GF.tileCanvas) return false;
    const F = (X.S && X.S.flags) || {}, f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(td.sx + x, td.sy + y, w, h); };
    g.drawImage(GF.tileCanvas("wood", td.v, td.af), td.sx, td.sy);
    f("#6a4a2e", 0, 0, 16, 3);                                                     // the rafter
    if (F.rf_swap) { f("#1e2024", 4, 3, 8, 7); f("#3a3c42", 4, 3, 8, 1); f("#c8a040", 5, 10, 1, 2); f("#c8a040", 10, 10, 1, 2); f("#40c060", 10, 5, 1, 1); }
    else {
      f("#8a9096", 2, 3, 12, 7); f("#b8c0c6", 2, 3, 12, 1); f("#4a4e54", 7, 5, 2, 2);  // the box and its gain knob
      for (let i = 0; i < 4; i++) f(F.rf_pad && i ? "#d8b050" : "#c0c4c8", 3 + i * 3, 10, 2, 2); // outputs (capped after the fix)
      f("#40c060", 12, 4, 1, 1);
    }
    f("#1a1a1a", 3, 12, 1, 4);                                                     // the coax down to the TV
    return true;
  });
  chainDrawer("column", "rf_petrakis", (X, td) => {
    const GF = window.GFX, g = td.g; if (!GF || !GF.tileCanvas) return false;
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(td.sx + x, td.sy + y, w, h); };
    g.drawImage(GF.tileCanvas("wood", td.v, td.af), td.sx, td.sy);
    f("#6a4a2e", 0, 0, 16, 3); f("#6a4a2e", 7, 3, 2, 13);                           // rafter and post
    f("#9aa0a6", 2, 4, 12, 8); f("#c4cacf", 2, 4, 12, 1);                           // the panel
    for (let i = 0; i < 4; i++) { f("#5a6066", 3 + i, 6 + i, 1, 1); f("#5a6066", 12 - i, 6 + i, 1, 1); } // the bow-tie
    f("#1a1a1a", 9, 12, 1, 4);
    return true;
  });
  chainDrawer("iwall", "rf_petrakis", (X, td) => { // the attic's walls are the underside of the roof: boards, rafters, insulation
    if (td.ty > 3) return td.base(), true;
    const g = td.g, f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(td.sx + x, td.sy + y, w, h); };
    f("#3e2c1e", 0, 0, 16, 16);
    for (let y = 2; y < 16; y += 5) f("#4a3626", 0, y, 16, 1);
    f("#6a4a2e", (td.tx % 2) * 8 + 2, 0, 3, 16); f("#7e5a38", (td.tx % 2) * 8 + 2, 0, 1, 16);
    const below = X.tileAt ? X.tileAt(td.tx, td.ty + 1) : null;
    if (below && below !== "-") { f("#d89aa4", 0, 10, 16, 6); f("#e8b4bc", 0, 10, 16, 1); for (let x = 1; x < 16; x += 4) f("#c48890", x, 12, 2, 3); }
    return true;
  });
  chainDrawer("shelf", "rf_petrakis", (X, td) => {
    if (td.ty > 3) return td.base(), true;
    const GF = window.GFX, g = td.g; if (!GF || !GF.tileCanvas) return false;
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(td.sx + x, td.sy + y, w, h); };
    g.drawImage(GF.tileCanvas("wood", td.v, td.af), td.sx, td.sy);
    f("#6a4a2e", 0, 0, 16, 3);
    f("#b08a58", 1, 5, 14, 10); f("#c8a26c", 1, 5, 14, 2); f("#d8c8a0", 7, 5, 2, 10); f("#8a6a40", 1, 14, 14, 1);
    if (td.tx === 4) f("#c83a30", 3, 9, 3, 2); // CHRISTMAS, in red marker
    return true;
  });

  // ===========================================================================
  // AFTER: Petrakis knows Orion; Irene at the door and through the window
  // ===========================================================================
  Object.assign(G.scripts, {
    rf_after_ring: [
      IF("here:ta_petrakis", [
        set("rf_after"),
        ...N("Mr. Petrakis lifts his mug an inch off his knee."),
        say("Mr. Petrakis", "Mercer. She has it on louder now it comes in. I'm sending you the electric."),
      ], [IF("rf_noise&!rf_win", [
        set("rf_win"),
        ...N("Through the Petrakises' front window, the TV's light, and Irene in her chair. She lifts the remote at you like a glass."),
      ])]),
    ],
    rf_door_after: [
      IF(KNOCK, [
        IF("!rf_door_seen", [
          set("rf_door_seen"),
          ...N("Irene opens the door on the chain, sees who it is, and doesn't bother with the chain."),
          IF("rf_swap", [say("Irene", "He wants to know what we owe your company for the box. I told him nobody's said anything, so we don't.")],
            [say("Irene", "He watches it now too. He won't say so.")]),
        ], [IF("rf_noise", [...N("Through the door, fifty-one two, loud.")], [...N("The Petrakises' door. The TV's off.")])]),
      ], [...N("Dark. The Petrakises are in bed.")]),
    ],
  });

  // ===========================================================================
  // Barks and talks
  // ===========================================================================
  Object.assign(G.barks, {
    rf_dennis: { who: "dennis", map: "tn_break_room", act: "2-4", cond: "quest:qrf_carrier&!rf_signed&!rf_lapsed", lines: ["Two red squares. Not looking doesn't help. I've tried.", "If it's one thing, it's one thing. I'm only saying if."] },
    rf_dennis_after: { who: "dennis", map: "tn_break_room", act: "2-4", cond: "rf_signed", lines: ["One green square. I keep going back to look at it.", "Foundry Lane. An attic. Who knew."] },
    rf_dennis_never: { who: "dennis", map: "tn_break_room", act: "2-4", cond: "rf_signed&rf_swap", prio: 1, lines: ["What surplus amplifier."] },
    rf_evan: { who: "evan", map: "field_lab", act: "2-4", cond: "rf_yagi", lines: ["Tape starts at fourteen inches now.", "Josie subtracts. She's thrilled."] },
    rf_darlene: { who: "darlene", map: "field_lab", act: "2-4", cond: "quest:qrf_carrier&!questdone:qrf_carrier&!tn_c1_read", lines: ["That mast ticket's mine. I don't open many."] },
    rf_darlene_q: { who: "darlene", map: "field_lab", act: "2-4", cond: "questdone:qrf_carrier", lines: ["Mast's flat. Logged."] },
    rf_irene: { who: "rf_irene", map: "rf_petrakis", cond: "!rf_fixed", lines: ["He leaves it on and goes out on the step.", "Fifty-one two. Don't touch the knob."] },
    rf_irene_q: { who: "rf_irene", map: "rf_petrakis", cond: "rf_fixed", lines: ["It comes in.", "Still coming in."] },
  });
  Object.assign(G.talks, {
    rf_tk_ask: { who: ["nadia"], map: ["field_lab", "tn_break_room"], act: "2-4", cond: "rf_plot&!rf_done", prio: 1, lines: [
      ["Nadia", "What did Dennis want it to say?"],
      ["Orion", "That the mast and my bench are the same fault. Then he closes both."],
      ["Nadia", "Are they?"],
      ["Orion", "The mast started the next evening."],
      ["Nadia", "Then put the date in the write-up. Not 'the next evening.' The date."],
    ] },
    rf_tk_stirrer: { who: ["elise"], map: ["antenna_yard", "ta_foundry"], act: "2-4", cond: "rf_yagi&!rf_fixed&!highjump_dead", prio: 1, lines: [
      ["Elise", "That's a paint stirrer."],
      ["Orion", "It's the boom. It's wood so it doesn't—"],
      ["Elise", "I know why it's wood. How long are the elements?"],
      ["Orion", "Three and a quarter to three and three-quarters. About half a wave."],
      ["Elise", "At fifteen seventy-five. Fine."],
      ["Elise", "It's still a paint stirrer."],
    ] },
  });
})(window.GAME);

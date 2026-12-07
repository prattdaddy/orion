// ORION Retro expansion, A2: Elise, "In Public" (content/x/82_elise.js). Prefix el_ (scripts, flags, looks, talks,
// quest qel_public). Design: Design/EXPANSION.md §4.1 (Elise), §4.4 L25, §4.5 ("Elise claps for Lindqvist" -> the margin
// correction -> C6 "Did not need me"), §5, §8. Her want: to be right in public, once, all the way. Her wound: 2009.
//
// CHAPTERS (all optional; every one needs Elise in the party)
//   1  III-IV, dw_ballroom (42_capital_more), the afternoon session 13:00-17:00 DC time, every day of the symposium.
//      Crossing row 11 of the ballroom fires el_ball_step. Outside the afternoon session it plants the program once
//      (el_program: "He got the job."). In the session it asks Sit down / Keep walking, then Lindqvist's talk; the
//      question at the microphone (el_named, "I didn't need you to.") or silence. Sets el_talk. The "Later" line is a
//      party talk, el_tk_ballroom ("Out loud. In a ballroom."), on any dc_*/dw_* map once el_talk is set.
//   2  IV-VI, rv_collegio (52_oldworld_more), the glass case [15,7]. Rome evening (17:00-20:59), custodian on duty
//      (Mon-Sat). Earlier in the day the custodian says come back after five (el_case_told). The margin correction,
//      1871, ruled through and legible; Elise photographs it for her RETRACTIONS folder and touches nothing. Sets el_case.
//   3  V, observatory (arden.js), 07:00-17:59, entering the room (step line on row 6). The outlet calls; one accurate,
//      boring sentence; the live story says she declined to comment; she laminates the sentence (L25). If Orion
//      doesn't have sy_laminated_sign yet, she also makes NO, I WILL NOT COMMENT twice, one for the door and one for
//      her bag, which is what 30_county's cy_elise_door then pays off ("I made two. I knew."). Sets el_ch3.
// QUEST  qel_public "In Public": starts at whichever chapter comes first, steps at 1 and 2, done at 3. Chapter 3 is
//      open at 07:00 on any weekday of Act V, so the quest simulator (07:00 Arden, Monday) completes it on that path.
//      Chapters 1 and 2 keep real hours and can be missed; nothing else reads their flags.
// PUSHES (add-only): step tiles on dw_ballroom row 11; the act event on rv_collegio's case [15,7]; step tiles on the
//      observatory's row 6 and the laminated sentence on its desk.
// FLAGS set here: el_* only. Reads: questdone:qco_retraction (30_county), has:sy_laminated_sign (10_systems item,
//      given by 30_county's cy_elise_door), here:rv_custodian (52_oldworld_more). Talks to npcs dw_av (42) and
//      rv_custodian (52) by id; moves the custodian and puts him back at his desk.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "talks"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers
  // ===========================================================================
  const solid = (ch) => (G.tiles[ch] || [0, 1])[1];
  const taken = (m, x, y) => [].concat(m.npcs || [], m.events || [], m.warps || []).some((o) => o.x === x && o.y === y);
  // exact placement on someone else's map; a tile that is already taken is skipped, never shared
  function addAt(mapId, e) {
    const m = G.maps[mapId]; if (!m) return false;
    const ch = (m.tiles[e.y] || "")[e.x];
    if (ch == null || taken(m, e.x, e.y) || (e.on === "step" && solid(ch))) return false;
    (m.events = m.events || []).push(e); return true;
  }
  function stepRow(mapId, y, x0, x1, script, cond, variant) { for (let x = x0; x <= x1; x++) addAt(mapId, Object.assign({ x, y, on: "step", script, cond }, variant ? { variant } : {})); }
  const say = (who, t) => ["say", who, t];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (opts, prompt) => ["choice", prompt || null, opts];
  const set = (f) => ["set", f];
  const W = (ms) => ["wait", ms || 900];
  const Q = (op, line) => ["quest", "qel_public", op, line];
  // with followers hidden for a scene, the rest of the party stands where they'd naturally be (they vanish at scene end)
  const CREW = (tag, nadia, cal) => [IF("party:nadia", [["spawn", "el_n" + tag, "nadia", nadia[0], nadia[1], nadia[2]]]),
    IF("party:cal", [["spawn", "el_c" + tag, "cal", cal[0], cal[1], cal[2]]])];
  const START = (line) => IF("!quest:qel_public", [Q("start", line)], [Q("step", line)]);

  // ===========================================================================
  // Looks, portraits, the quest
  // ===========================================================================
  G.looks.el_lindqvist = { hair: "#d8c08a", skin: "#f0caa8", shirt: "#3a5a7a", pants: "#2a2a30", style: "beard", acc: ["glasses"] };
  if (!G.portraits.Lindqvist) G.portraits.Lindqvist = "el_lindqvist";
  G.quests.qel_public = { name: "In Public", region: "Arden College", giver: "Elise Warren",
    desc: "Elise Warren retracted her own detection in 2009. It still comes up.", reward: "One sentence, laminated" };

  // ===========================================================================
  // Chapter 1: Ballroom B, the afternoon session (III-IV)
  // ===========================================================================
  stepRow("dw_ballroom", 11, 1, 24, "el_ball_step", "act>=3&act<=4&party:elise&!el_talk");
  const HE_GOT_IT = [
    say("Elise", "Paul Lindqvist."),
    say("Orion", "Friend of yours?"),
    say("Elise", "He got the job."),
    say("Orion", "Which job?"),
    say("Elise", "The job."),
  ];
  Object.assign(G.scripts, {
    el_ball_step: [IF("hour>=13&hour<17", [["call", "el_ball_door"]], [IF("!el_program", [["call", "el_program"]])])],
    el_program: [
      set("el_program"),
      ...N("A stack of programs by the coffee urns. Elise takes one without looking and turns to the afternoon.",
        "4B. TIMING IN ASTRONOMY. The third name is P. LINDQVIST."),
      ...HE_GOT_IT,
      ...N("She folds the program in four and puts it in her bag."),
      START("Paul Lindqvist got the job Elise didn't. He speaks in the symposium's afternoon session, one to five, in Ballroom B."),
    ],
    el_ball_door: [
      IF("el_program", [...N("The afternoon session. Lindqvist is next. You can tell because Elise has stopped in the doorway.")], [
        set("el_program"),
        ...N("The afternoon session. Elise stops in the doorway and reads the screen: NEXT, P. LINDQVIST."),
        ...HE_GOT_IT,
      ]),
      CH([
        ["Sit down", [["call", "el_talk"]]],
        ["Keep walking", [...N("Elise is already turned around."), ["warp", "dc_hotel", 24, 8]]],
      ]),
    ],
    el_talk: [
      ["bars", true], ["followers", false],
      ["spawn", "el_e1", "elise", "el_door", "up"],
      ...CREW("1", [10, 12, "up"], [14, 12, "up"]),
      ["camera", 12, 6],
      ["together", ["player", "el_e1"], "to:12,9"],
      ["move", "el_e1", "to:el_elise", { face: "up" }],
      ["move", "player", "to:el_orion", { face: "up" }],
      ["pose", "el_e1", "sit", { face: "up", nudge: [8, -6] }],
      ["pose", "player", "sit", { face: "up", nudge: [-8, -6] }],
      ...N("Two aisle seats, across the aisle from each other. The room is a fifth full, which after lunch counts as a crowd."),
      say("Session chair", "Paul Lindqvist, Halden Laboratory. Twenty minutes, then questions. Paul."),
      ["spawn", "el_lq", "el_lindqvist", 7, 2, "right"],
      ["move", "el_lq", "to:el_podium", { face: "down" }],
      say("Lindqvist", "Thanks. Can you hear me in the back?"),
      ["bubble", "dw_av", "Yes."],
      say("Lindqvist", "Good. So. This star has a history."),
      ...N("The screen: a light curve from 2009, with a dip in it you could cover with your thumb. Under it, in small type: WARREN 2009 (RETRACTED)."),
      ...N("Elise uncaps a pen. She doesn't write anything."),
      say("Lindqvist", "In 2009 a small group reported a four-day planet here. Eleven days later they found their own sign error, in the refraction term, low on the horizon, and they retracted."),
      say("Lindqvist", "That retraction saved us a year. All of us. Nobody went chasing it."),
      ...N("A few people laugh. It's a kind laugh."),
      say("Lindqvist", "So we went to space instead."),
      ...N("Thirty-eight transits from a satellite. An eleven-day period, a third of the depth. There was a planet. Nobody could have seen it from the ground in 2009."),
      say("Lindqvist", "So it gets a letter. Thank you."),
      ...N("Applause. Elise claps four times, evenly, and stops when the room does."),
      say("Session chair", "Questions. Please keep questions to a question."),
      CH([
        ["Go to the microphone", [["call", "el_named"]]],
        ["Stay in your seat", [["call", "el_silent"]]],
      ]),
      ["pose", "player", "stand"], ["pose", "el_e1", "stand"],
      ["together", ["player", "el_e1"], "to:el_door"],
      ...N("At the break you go out with the coffee crowd."),
      ["despawn", "el_e1"], ["followers", true], ["bars", false],
      set("el_talk"),
      START("Lindqvist thanked a 2009 retraction for saving everyone a year. Elise clapped."),
    ],
    el_named: [
      ["pose", "player", "stand"],
      ["move", "player", "to:el_mic", { face: "up" }],
      IF("questdone:qco_retraction", [
        say("Orion", "Orion Mercer, Arden Field Systems. Your refraction term at low altitude. The sign. Is that from the 2009 retraction?"),
      ], [
        say("Orion", "Orion Mercer, Arden Field Systems. The 2009 retraction you mentioned. Whose was it?"),
      ]),
      say("Lindqvist", "Oh. That's Elise Warren, Arden College. She found her own sign error and said so in print. People don't. It's in every reduction I do now."),
      ["gesture", "el_lq", "hand", { hold: 1400 }],
      ...N("He shades his eyes against the projector and looks along the rows."),
      say("Lindqvist", "Is she... Elise? Is that you? Hi."),
      ...N("Heads turn. Elise lifts one hand off her knee, about two inches, and puts it back."),
      ...N("A second round of applause, shorter. Somebody in the third row twists all the way round to see."),
      say("Session chair", "Thank you. Next speaker, please."),
      ["move", "player", "to:el_orion", { face: "up" }],
      ["pose", "player", "sit", { face: "up", nudge: [-8, -6] }],
      ["despawn", "el_lq"],
      ...N("The next speaker's laptop won't talk to the projector. At the back, the AV man starts going through a bag of adapters."),
      ["face", "el_e1", "left"],
      say("Elise", "I didn't need you to."),
      say("Orion", "I know."),
      W(700),
      say("Elise", "...It'll be the HDMI. It's always the HDMI."),
      set("el_named"),
    ],
    el_silent: [
      say("Attendee", "Stellar activity at eleven days. How sure are you it isn't spots?"),
      say("Lindqvist", "Pretty sure. Ninety-something. It's in the backup slides, if you want to stay."),
      say("Session chair", "Time for one more."),
      W(900),
      ...N("Nobody. Elise's pen is still uncapped. She caps it."),
      say("Session chair", "Thank you, Paul."),
      ["despawn", "el_lq"],
    ],
  });
  // the "Later" line, from the pause menu, anywhere in Washington
  G.talks.el_tk_ballroom = { who: ["elise"], map: ["dc_*", "dw_*"], act: "3-4", cond: "el_talk", prio: 2, lines: [
    ["Elise", "He said 'saved us a year.'"],
    ["Orion", "He meant it ni..."],
    ["Elise", "Out loud. In a ballroom."],
  ] };

  // ===========================================================================
  // Chapter 2: the Specola, the glass case (IV; open IV-VI)
  // ===========================================================================
  addAt("rv_collegio", { x: 15, y: 7, on: "act", script: "el_case" });
  Object.assign(G.scripts, {
    el_case: [
      IF("el_case", [...N("The case, with the cloth back over it. Under the cloth there's a March figure with one ruled line through it.")], [
        IF("act>=4&party:elise&here:rv_custodian", [
          IF("time:evening", [["call", "el_logbook"]], [
            ...N("A glass case on a stand, a cloth over everything in it except a corner of a page and a year: 1871."),
            IF("el_case_told", [say("Custodian", "After five. I said.")], [
              say("Custodian", "At closing, when the school groups are gone. I open it for people who don't touch."),
              say("Elise", "We don't touch."),
              say("Custodian", "Everybody says that. After five."),
              set("el_case_told"),
            ]),
          ]),
        ], [...N("A glass case on a stand, a cloth over whatever's in it. A card: REGISTRO, 1871. SU RICHIESTA. On request.")]),
      ]),
    ],
    el_logbook: [
      ["bars", true], ["followers", false],
      ["spawn", "el_e2", "elise", "elise_spot", "right"],
      ...CREW("2", [12, 8, "right"], [11, 7, "right"]),
      ["move", "player", "to:14,8", { face: "right" }],
      ["move", "el_e2", "to:logbook_case", { face: "right" }],
      IF("el_case_told", [say("Custodian", "After five. Good.")], [say("Custodian", "The case. Everyone wants the case.")]),
      ["move", "rv_custodian", "to:16,7", { face: "left" }],
      ...N("He finds the small key on the ring without looking and folds back the cloth."),
      ...N("An observing log, open at March and April 1871. Columns of times and readings in brown ink, in a careful hand."),
      ...N("In the margin of the April page, smaller, the same hand:",
        "Errore mio nella riduzione del 12 marzo. Corretto oggi, 3 aprile. G.B."),
      say("Custodian", "'My error, in the reduction of the twelfth of March. Corrected today, the third of April.' And his initials."),
      say("Elise", "What's the reason?"),
      say("Custodian", "There isn't one. A date and two letters."),
      ...N("Up the page, the March figure is still there. One line through it, ruled. You can read every digit."),
      say("Orion", "He didn't scratch it out."),
      say("Elise", "You don't. One line, so the next person can check you."),
      W(700),
      say("Elise", "Twenty-two days."),
      say("Elise", "I took eleven."),
      say("Custodian", "Eleven for what?"),
      ["gesture", "el_e2", "hold:phone", { hold: true }],
      ...N("Elise has her phone out. She opens a folder called RETRACTIONS: a few dozen photographs, errata pages mostly, and one of hers from 2009 at the top.",
        "She photographs the margin three times, at three exposures. Her hands stay off the glass."),
      ["gesture", "el_e2", null],
      say("Custodian", "You didn't touch."),
      say("Elise", "I said."),
      ...N("He lays the cloth back and locks it."),
      ["move", "rv_custodian", "to:custodian_desk", { face: "down" }],
      ["followers", true], ["bars", false],
      set("el_case"),
      START("A logbook in Rome, 1871: an error, corrected twenty-two days later, initialed, no excuse. Elise photographed it and touched nothing."),
    ],
  });

  // ===========================================================================
  // Chapter 3: the observatory office, the phone (V)
  // ===========================================================================
  stepRow("observatory", 6, 1, 16, "el_call", "act==5&party:elise&!el_ch3&hour>=7&hour<18", "side: optional arc chapter (A2), office hours");
  if (!addAt("observatory", { x: 3, y: 3, on: "act", script: "el_sentence", cond: "el_ch3" }))
    addAt("observatory", { x: 2, y: 2, on: "act", script: "el_sentence", cond: "el_ch3" });
  Object.assign(G.scripts, {
    el_call: [
      ["followers", false],
      ["spawn", "el_e3", "elise", 8, 7, "up"],
      ...CREW("3", [9, 7, "up"], [7, 7, "up"]),
      ["sfx", "phone"],
      ...N("The desk phone is ringing as you come in. Elise reads the number across the room and lets it ring twice more."),
      say("Elise", "New York."),
      ["move", "el_e3", "to:3,4", { face: "up" }],
      ["gesture", "el_e3", "hold:phone", { hold: true }],
      say("Elise", "Warren."),
      W(600),
      say("Elise", "Yes."),
      say("Elise", "I know who he is. I'm not going to talk about him."),
      say("Elise", "I'll give you one sentence. Tell me when you're writing."),
      W(700),
      say("Elise", "'I am analyzing a set of timing data, and I do not have a result.'"),
      say("Elise", "That's the sentence."),
      W(600),
      say("Elise", "No. I'm not going to say 'unprecedented'. Read it back to me."),
      ...N("She listens with her eyes shut."),
      say("Elise", "'A set of.' Not 'the'. Thank you."),
      ["gesture", "el_e3", null],
      ...N("She hangs up and opens their website. The story has been up since six. While she watches, it updates. A new line, near the bottom:",
        "Warren, a physicist at Arden College, declined to comment."),
      W(900),
      say("Elise", "I commented."),
      say("Orion", "You did."),
      IF("party:nadia", [
        say("Nadia", "Call them back. Ask for a correction."),
        say("Elise", "Saying what?"),
        W(600),
        say("Nadia", "...Yeah."),
      ]),
      ["gesture", "el_e3", "write"],
      ...N("Elise types the sentence onto a blank page in forty-point type and prints it. The laminator under the desk takes four minutes to warm up. She stands there and waits for it."),
      ["gesture", "el_e3", null],
      ...N("She tapes it above the monitor, then takes it down and tapes it again, level."),
      IF("!has:sy_laminated_sign", [
        ...N("Then she types a second line, prints it twice and feeds both through: NO, I WILL NOT COMMENT.",
          "One goes in her bag. She takes the other out to the door with the tape."),
        ["move", "el_e3", "to:8,7", { face: "down" }],
        W(900),
        ["move", "el_e3", "to:@player"],
      ], [
        ...N("She looks at the door. The other sign is already on it: NO, I WILL NOT COMMENT."),
        say("Elise", "I had a sign."),
      ]),
      ["followers", true],
      set("el_ch3"),
      IF("!quest:qel_public", [Q("start", "A national outlet called Elise for a quote.")]),
      Q("done", "One accurate, boring sentence. They printed that she declined to comment. She laminated it."),
    ],
    el_sentence: [
      ...N("Laminated, taped above the monitor, level:",
        "I AM ANALYZING A SET OF TIMING DATA, AND I DO NOT HAVE A RESULT."),
      IF("party:elise&!el_sentence_read", [set("el_sentence_read"), say("Elise", "Don't.")]),
    ],
  });
})(window.GAME);

// ORION Retro expansion, X2: "Act II, any day" (content/x/72_act2.js). Prefix x2_ (maps, scripts, flags, items,
// people, barks, talks, quests qx2_). Design: Design/EXPANSION.md §1.4, §4.6 (Act II plays short on days with no
// set piece), §5; STORY-BIBLE §1.2 (no side NPC knows MERIDIAN; most plants resolve mundanely), §3.
//
// THE IDEA. The week after the step, a timing technician looks for a common cause: anything else in Arden that
// happened, reset or logged at 03:17:12 UTC (11:17 PM local on the story's date, EDT). Nothing did. Every answer is
// a person, and every thread is open on any day of the week, with morning, evening and night variants.
//
// CHAPTERS
//   1  "Eleven-Seventeen" (quest qx2_1117), the long one, 20-30 min. The Lantern and around it, Act II (finishable
//      in II-IV so the act ending can't strand it).
//      Beginning: the register and ticket spike (lantern 2,2, act event). Whoever has the counter (Sarah 20-10, Peg
//        10-20) pulls three tickets from the night, timed in Sarah's hand, and an envelope with a twenty in it.
//      Middle (any order):
//        Martin's ticket: step beside Martin (lantern 11,3 / 13,3 / 12,4) while he's in (Act II: always, until
//          martin_memory; then 6-10 and 20-1). Off his hours, the counter person answers at the register.
//        Who is booth two: Gil (steps by his stool, here:gil: 7-10, 21-24), Bev (by Booth Four, here:bev, 8-15),
//          or Peg at the register (10-20). Sarah only knows nights and sends you to them.
//        Danny Lusk, the new father (person x2_danny): booth two, 7-8 and 18-19 every day, Acts II-IV.
//        Optional: Arden Service's pump tape (13,5): Lonnie (21-7), or Cal by day, or alone. Settles the power on
//          Main, and Maple's feeder (T0's "the power blinked" Act I morning). The Szabos on their bench (arden
//          46,23; steps around it; both present: 7-12, 14-17, dry): Andy's porch light. WKRD's program log (cy_wkrd 17,1),
//          if the Night Line quest has opened the station; Marty (20-5) hears who was listening.
//      End: back at the register (any hour). The envelope goes under the drawer tray with NELL on it.
//      07:00 Monday path: Sarah (on till ten) -> Martin (at the counter) -> Gil (in at seven) -> Danny (7-8) ->
//        Sarah. Every step there has someone in.
//   2  "Power Fail" (quest qx2_bell), 15 min. St. Brigid's tower, a new map x2_tower (14x15: ringing room, clock
//      room, bell deck, one connected stair). The door is an act event on the church's south wall (3,13); Kline
//      comes over and climbs with you (or, if mocked and not apologized, hands you the key). The 1972 bell
//      controller's POWER FAIL lamp; the mains clock that would have fallen behind if the power had gone. Ends at the reset.
//      (W-V, 2026-11-24: ends at a choice instead. The lamp latched some night since 1972 and nobody will know which.
//      Press RESET and it means something next time; leave it lit and it keeps the one it saw. Leaving it sets
//      x2_lamp and x2_lamp_lit, so everything that follows the lamp scene runs either way.)
//      The bell deck: the inscription, three views over Arden by the real sun, and the Angelus if you're up there
//      in the five minutes after noon or six. Church hours 7-22, and D2's night knock lets you in otherwise.
//   3  The S&L time lock (no quest: the lobby keeps Mon-Fri 9-17). The vault (arden_bank 1,1), the teller, three
//      movements and her Friday ledger. Touches Darlene's 1994 line if held; establishes nothing.
//   4  Cal's shoebox (no quest). Arden Service shelf (9,1), Cal there or in the party. TIME, MISSING: daylight
//      saving letters and a blank card. Two tones, before and after Highjump dies. Acts II-IV.
//   Talks: Nadia on the canvass, Elise on the nurse's watch, Cal at the church. Barks: Danny.
// FIGHTS none. No dungeon.
// QUESTS qx2_1117 "Eleven-Seventeen", qx2_bell "Power Fail". Both complete at Mon 07:00 (above).
// FLAGS set here: x2_* only. Read: martin_memory (via here:martin), highjump_dead, mocked_kline, apologized_kline,
//   quest:qco_night_line (the station's own gate), has:tn_darlene_1994, has:residual_real.
// PUSHES (helpers only, add-only): lantern 8 step events + 1 act event; arden 6 step events (the Szabos' bench);
//   arden_service 2 act events; church 1 act event; arden_bank 1 act event; cy_wkrd 1 act event. A chained tile drawer draws the bell and the louvers, on
//   x2_tower only.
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
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      rows() { return g.map((r) => r.join("")); },
    };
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
  // whoever has the Lantern counter: Sarah 20-10, Peg 10-20
  const CTR = (sarah, peg) => IF("here:sarah", sarah, peg);
  const OK_KLINE = "!mocked_kline|apologized_kline";
  const ON = "quest:qx2_1117&!questdone:qx2_1117"; // the chapter is running

  // ===========================================================================
  // Looks, people, items, quests
  // ===========================================================================
  Object.assign(G.looks, {
    x2_danny: { hair: "#6a4a2e", skin: "#eec39e", shirt: "#3d5c3a", pants: "#2e3446", style: "cap" },
  });
  if (!G.portraits.Danny) G.portraits.Danny = "x2_danny";
  // Danny Lusk: on leave, a girl born the night of the step. She sends him out for ten minutes so he stops hovering.
  G.people.x2_danny = { name: "Danny", look: "x2_danny", talk: "x2_danny_talk", sched: [
    { act: "2-4", hour: "7-8", map: "lantern", at: [10, 5], pose: "sit", face: "left", nudge: [-6, 0] },
    { act: "2-4", hour: "18-19", map: "lantern", at: [10, 5], pose: "sit", face: "left", nudge: [-6, 0] },
  ] };
  G.barks.x2_danny = { who: "x2_danny", map: "lantern", r: 3, lines: ["One's decaf.", "Ten minutes, she said.", "She can tell if it's not decaf."] };

  Object.assign(G.items, {
    x2_tickets: { name: "Sarah's Tickets", kind: "key", desc: "Order tickets from the Lantern, the night Bench 03 stepped, each timed in Sarah's hand." },
    x2_envelope: { name: "Envelope: BOOTH 2", kind: "key", desc: "Sarah's envelope with a twenty in it, from a coffee nobody drank at 11:17 PM. She doesn't take twenty for a coffee." },
  });
  Object.assign(G.quests, {
    qx2_1117: { name: "Eleven-Seventeen", region: "Arden", giver: "Sarah", desc: "03:17:12 UTC is seventeen minutes past eleven at night in Arden. If something here did it, something here noticed.", reward: "No common cause" },
    qx2_bell: { name: "Power Fail", region: "Arden", giver: "Father Kline", desc: "St. Brigid's bell has run on a timer since 1972. If the power went that night, the timer would know.", reward: "The lamp, one way or the other" },
  });

  // ===========================================================================
  // CHAPTER 1: Eleven-Seventeen (the Lantern)
  // ===========================================================================
  addEvent("lantern", { x: 2, y: 2, on: "act", script: "x2_register", cond: "act>=2" });
  // an unfinished "Eleven-Seventeen" lapses when Act V starts (nothing can finish it after that); the register says the same if touched
  G.hooks = G.hooks || {};
  (G.hooks.actChange = G.hooks.actChange || []).push((X, act) => {
    const S = X && X.S, q = S && S.quests && S.quests.qx2_1117;
    if (act >= 5 && q && q.state === "active" && !S.flags.x2_lapsed) {
      S.flags.x2_lapsed = true; q.state = "fail";
      q.log.push("You never finished asking who was awake at 11:17 that night. Too much has happened since. Now it's just a night.");
    }
  });
  for (const [x, y] of [[11, 3], [13, 3], [12, 4]]) addEvent("lantern", { x, y, on: "step", script: "x2_martin", cond: ON + "&!x2_martin&here:martin", variant: "side content; off Martin's hours the register (x2_martin_by) gives his ticket" });
  for (const [x, y] of [[4, 3], [6, 3], [5, 4]]) addEvent("lantern", { x, y, on: "step", script: "x2_gil", cond: ON + "&!x2_name&!x2_danny_done&here:gil" });
  for (const [x, y] of [[15, 5], [14, 6]]) addEvent("lantern", { x, y, on: "step", script: "x2_bev", cond: ON + "&!x2_name&!x2_danny_done&here:bev&!here:gil" });
  addEvent("arden_service", { x: 13, y: 5, on: "act", script: "x2_tape", cond: "act>=2" });
  for (const [x, y] of [[45, 23], [48, 23], [46, 24], [47, 24], [46, 22], [47, 22]]) addEvent("arden", { x, y, on: "step", script: "x2_szabo", cond: ON + "&!x2_szabo&here:laszlo&here:andy" });
  addEvent("cy_wkrd", { x: 17, y: 1, on: "act", script: "x2_plog" });

  Object.assign(G.scripts, {
    x2_register: [
      IF("x2_done", [...N("The register. Under the tray in the drawer, where the big bills go, an envelope that says NELL.")], [
        IF("act>=5", [...N("The register, and the ticket spike beside it, a week of orders deep."),
          IF("quest:qx2_1117&!questdone:qx2_1117&!x2_lapsed", [set("x2_lapsed"), Q("qx2_1117", "fail", "You never finished asking who was awake at 11:17 that night. Too much has happened since. Now it's just a night.")])], [
          IF("!quest:qx2_1117", [call("x2_hook")], [
            IF("x2_martin&x2_danny_done", [call("x2_finale")], [
              IF("!x2_martin&!here:martin", [call("x2_martin_by")], [
                IF("!x2_danny_done", [CTR([say("Sarah", "Booth two. Seven in the morning, two coffees, one of them decaf. Peg says he's in again around six.")],
                  [say("Peg", "Danny Lusk. Seven in the morning and about six. Two coffees, one decaf. He sits in two like it's still that night.")])],
                  [...N("Martin's at the counter. His ticket's still in your hand.")]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],

    // the beginning: the spike
    x2_hook: [
      ...N("The register at the end of the counter, and beside it the ticket spike, a week of orders deep."),
      CTR([
        say("Orion", "Sarah. The night my bench went wrong. About a quarter past eleven. Who was in?"),
        say("Sarah", "Hon, I don't remember nights. Nothing happens at night. That's what people come in for."),
        ...N("She lifts the spike off its base anyway and starts thumbing up through the tickets from the bottom."),
        say("Sarah", "I write the time on every one. A health inspector told me to in '99 and never came back to check."),
      ], [
        say("Peg", "Those are Sarah's. She writes the time on every ticket. Don't ask me why. She'll tell you, and it takes a while."),
        say("Orion", "The night my bench went wrong. About a quarter past eleven."),
        say("Peg", "Bottom of the spike's oldest. If she asks, I was refilling the ketchups."),
      ]),
      ...N("Three from around then, in Sarah's ballpoint capitals.",
        "10:52 PM. COUNTER. COFFEE, PIE. M.",
        "11:09 PM. TO GO. 2 COFFEE. LONNIE.",
        "11:17 PM. BOOTH 2. COFFEE, BLACK. And across the bottom, underlined twice: $20. KEEP IT."),
      say("Orion", "Eleven-seventeen."),
      CTR([
        say("Sarah", "Young fella. Never saw him before that night. He sat there looking at the cup like it might go off. Then he put down a twenty and ran."),
        IF("here:x2_danny", [
          ...N("She tips her head at booth two without looking at it. A young man in a tire-place cap, holding a coffee he isn't drinking."),
          say("Sarah", "That's him. In mornings now, seven o'clock, two coffees. I don't know his name. I write down times."),
        ], [
          say("Sarah", "He's in mornings now. Seven o'clock, two coffees, one of them decaf. I don't know his name. I write down times."),
        ]),
        say("Sarah", "I don't take twenty for a coffee nobody drank. It's in an envelope. He gets it back."),
        say("Sarah", "And the radio was on in the back. Night Line. It's on all night when I'm on."),
      ], [
        say("Peg", "That one's got an envelope stapled to it. Sarah doesn't take twenty for a coffee."),
        say("Peg", "She told me about this one. Danny Lusk, the kid in the tire-place cap. His wife was having the baby. He's in at seven and about six now. Give it back to him, or she'll make me."),
        set("x2_name"),
        say("Peg", "And she'd have had the radio on in the kitchen. Night Line, all night. She says it's company. It's Marty."),
      ]),
      ...N("03:17:12 UTC. Seventeen minutes past eleven at night, here. If something in Arden did it, something in Arden noticed."),
      give("x2_tickets"), give("x2_envelope"),
      Q("qx2_1117", "start", "Three of Sarah's tickets from about 11:17 PM the night Bench 03 stepped: Martin at the counter, two coffees to go for Lonnie, and somebody in booth two who left a twenty and ran. He comes in around seven."),
      note("Martin keeps the counter at night. Lonnie has nights at Arden Service. Booth two comes in around seven."),
    ],

    // the middle: Martin
    x2_martin: [
      ...N("Martin, on his stool. You put the 10:52 ticket on the counter by his cup."),
      say("Orion", "That night. Ten fifty-two, coffee and pie. Do you remember eleven-seventeen?"),
      say("Martin", "If Sarah wrote ten fifty-two, I ordered at ten fifty-two."),
      say("Martin", "Eleven-seventeen I'd be on my second cup. I take it about then so I don't have to ask her at midnight."),
      say("Orion", "You remember that?"),
      say("Martin", "No. I remember that I do it. Her book's better than my memory. My memory's seventy-nine."),
      ...N("He nods at the ticket the way he'd nod at a number that checked, and hands it back."),
      set("x2_martin"),
      Q("qx2_1117", "step", "Martin Keene, 11:17 PM: his second cup. He doesn't remember the night. He remembers that he always does it, and he trusts Sarah's ticket over himself."),
    ],
    x2_martin_by: [
      CTR([say("Sarah", "M is Martin. Second cup about a quarter past eleven, every night, so he doesn't have to ask me at midnight. He thinks I don't know why.")],
        [say("Peg", "M's Martin. Sarah says he has his second cup at a quarter past eleven every night so he doesn't have to ask her at midnight. She says it like it's a nice thing about him. It is.")]),
      set("x2_martin"),
      Q("qx2_1117", "step", "Martin Keene, 11:17 PM: his second cup, about then every night, so he doesn't have to ask at midnight."),
    ],

    // who is booth two (the name, from the morning regulars)
    x2_gil: [
      ...N("Gil reads the ticket in your hand upside down before you can ask him anything."),
      say("Gil", "Twenty dollars for a coffee. At eleven at night."),
      say("Gil", "If I was in, I had my back to him. That's a government man. They don't know what anything costs."),
      IF("here:bev", [say("Bev", "It's the Lusk boy, Gil. His wife had the baby.")],
        [IF("here:royce", [say("Royce", "It's a young man in a hurry, Gil."), say("Gil", "...It's the Lusk kid. His wife was having the baby. I knew that.")],
          [...N("He thinks about it with his coffee."), say("Gil", "Or it's the Lusk kid. His wife was having the baby. One or the other.")])]),
      call("x2_name_set"),
    ],
    x2_bev: [
      ...N("Bev holds out her hand for the ticket without looking up. You give it to her."),
      say("Bev", "Danny Lusk. Booth two, eleven at night, twenty dollars, no sense. His wife had a girl."),
      say("Bev", "I want it known that I knew."),
      call("x2_name_set"),
    ],
    x2_name_set: [
      IF("here:x2_danny", [...N("Every head at the counter turns to booth two. Danny Lusk looks up from his coffee like he's been caught at something.")],
        [...N("Danny Lusk takes booth two for ten minutes around seven, and again around six at night.")]),
      set("x2_name"),
      Q("qx2_1117", "step", "Booth two at 11:17 PM was Danny Lusk. His wife was having a baby. He has booth two for ten minutes around seven, and again around six."),
    ],

    // Danny
    x2_danny_talk: [
      IF("x2_danny_done", [
        IF("questdone:qx2_1117", [say("Danny", "The ticket's in her book. Under FIRST NIGHT. She made me write the time on it again, in case it fades.")],
          [IF("hour<12", [say("Danny", "Two coffees. One's decaf. She can tell.")], [say("Danny", "Ten minutes, she said. I've got four.")])]),
      ], [
        IF("quest:qx2_1117&has:x2_envelope", [call("x2_danny_scene")], [
          ...N("A young man in a tire-place cap, with two coffees in a cardboard tray. One lid has a D on it in marker."),
          say("Danny", "I'm on leave. She sends me out for ten minutes so I stop hovering. I hover here instead."),
        ]),
      ]),
    ],
    x2_danny_scene: [
      ...N("Booth two. A young man in a tire-place cap, two coffees in a cardboard tray. One lid has a D on it in marker."),
      IF("x2_name", [say("Orion", "Danny Lusk?"), say("Danny", "...Yeah?")], [say("Orion", "Booth two?"), say("Danny", "...Danny. Yeah. Is this your booth?")]),
      say("Orion", "You were in here late the other night. This booth. You left a twenty."),
      say("Danny", "Oh, no. Was that a problem? I didn't have anything smaller and I wasn't going to wait for change."),
      say("Orion", "Sarah wants you to have it back."),
      ...N("You put the envelope on the table. He doesn't pick it up."),
      say("Danny", "The nurse said go get a coffee, it'll be hours. So I sat here, and I couldn't drink it. Then I thought, what if it isn't hours."),
      say("Danny", "So I ran. It was hours."),
      // L1: both get asked; the player picks which first (the ticket block never names Nell, so either order reads)
      CH(null, [
        ["Ask when she was born", [call("x2_l_born"), call("x2_l_ticket")]],
        ["Give him the 11:17 ticket", [call("x2_l_ticket"), call("x2_l_born")]],
      ]),
      say("Danny", "She gave me ten minutes. I've got four."),
      set("x2_danny_done"),
      Q("qx2_1117", "step", "Danny Lusk was in booth two at 11:17 PM, waiting to be a father. Nell was born at 1:52 by the nurse's watch. He kept the ticket and says Sarah keeps the twenty."),
      IF("x2_martin", [note("Give Sarah back her tickets. The Lantern register.")], [note("Martin's ticket, at the counter. Then give Sarah back her tickets.")]),
    ],
    x2_l_born: [
      say("Orion", "When was she born?"),
      say("Danny", "One fifty-two, off the nurse's watch. The clock on the wall said one fifty-four, and they argued about it while I was holding her."),
      say("Orion", "Which one did they write down?"),
      say("Danny", "The watch. The wall clock's been fast since they painted."),
      say("Orion", "Good."),
      say("Danny", "Six pounds fifteen. Nell, after my grandma. I keep saying almost seven. My wife says say what it is."),
      ...N("He shows you his phone without being asked: a red, furious baby in a striped hospital hat."),
      ...N("He pushes the envelope back across the table."),
      say("Danny", "Tell Sarah to keep it. For when Nell's old enough to come in here on her own."),
    ],
    x2_l_ticket: [
      ...N("You tear the 11:17 ticket off the others and put it down in front of him. BOOTH 2. COFFEE, BLACK. $20. KEEP IT."),
      say("Danny", "That's when I was sitting here?"),
      say("Orion", "To the minute. Sarah wrote it down."),
      say("Danny", "...My wife's going to want this. There's a book. There's a page for the first night and I didn't have anything for it."),
      ...N("He slides it into his phone case, behind the phone, flat, and checks it's straight."),
    ],

    // the end
    x2_finale: [
      ...N("You put the other two tickets on the counter, and the envelope on top."),
      CTR([
        say("Sarah", "Find him?"),
        say("Orion", "Danny Lusk. His wife had a girl that night. One fifty-two in the morning, by the nurse's watch."),
        say("Orion", "He says keep it. For when she's old enough to come in on her own."),
        ...N("Sarah takes a pen out of her hair and writes on the envelope, under BOOTH 2, in the same capitals as the tickets: NELL."),
        ...N("It goes in the register drawer, under the tray where the big bills go. The drawer shuts."),
        say("Sarah", "One coffee, on the house. In about fifteen years."),
        ...N("She puts the other two tickets back on the spike, at the bottom, where they were."),
      ], [
        say("Peg", "Find him?"),
        say("Orion", "Danny Lusk. They had a girl. He says Sarah should keep it, for when she's old enough to come in on her own."),
        say("Peg", "Then that's Sarah's to do. She'll want to write on it."),
        ...N("Peg writes NELL on the envelope in pencil, small, with a question mark after it, and puts it in the register drawer under the tray."),
        say("Peg", "She'll go over it in pen and cross out the question mark. Watch."),
      ]),
      take("x2_envelope"), take("x2_tickets"),
      ...N("Later you write it up, the way you'd write up any fault that turned out to be nothing."),
      IF("x2_tape", [...N("11:17 PM LOCAL. M. KEENE, SECOND CUP. LONNIE AND CAL, THE PUMPS AND A RADIO. NO POWER FAILURE ON MAIN.")],
        [...N("11:17 PM LOCAL. M. KEENE, SECOND CUP. TWO COFFEES TO GO, ARDEN SERVICE.")]),
      IF("x2_szabo", [...N("A. SZABO'S PORCH LIGHT, OFF. TIMER SEVENTEEN MINUTES SLOW.")]),
      ...N("D. LUSK, BOOTH 2, WAITING. NIGHT LINE ON. NO COMMON CAUSE."),
      set("x2_done"),
      IF("x2_tape", [Q("qx2_1117", "done", "At 11:17 PM that night Martin was on his second cup, Lonnie and Cal had two coffees and a radio, Danny Lusk was waiting in booth two, and Night Line was on. Nothing in Arden noticed. The twenty is in the register drawer, under NELL.")],
        [Q("qx2_1117", "done", "At 11:17 PM that night Martin was on his second cup, two coffees went to Arden Service, Danny Lusk was waiting in booth two, and Night Line was on. Nothing in Arden noticed. The twenty is in the register drawer, under NELL.")]),
    ],

    // optional: the Szabos, on their bench (7-12 and 14-17, dry)
    x2_szabo: [
      ...N("The Szabos, on their bench. You hold up the ticket. Neither of them looks at it."),
      say("Orion", "The night my bench stepped. Eleven-seventeen. Was either of you up?"),
      say("Laszlo", "His porch light."),
      say("Andy", "Goes off at eleven. It's on a timer. I set it."),
      say("Laszlo", "Eleven-seventeen."),
      say("Andy", "Eleven."),
      say("Orion", "When did you set it?"),
      say("Andy", "After the last big outage."),
      say("Orion", "Does the power blink at your place?"),
      say("Andy", "When it feels like it."),
      say("Orion", "A dial timer loses a little every time it does, and it never makes it back. That light goes off at eleven-seventeen now."),
      say("Andy", "Since when?"),
      say("Laszlo", "Every night."),
      ...N("Andy looks at his brother for a while."),
      say("Andy", "You watch my light."),
      say("Laszlo", "I go to bed by it."),
      set("x2_szabo"),
      Q("qx2_1117", "step", "The Szabos: Andy's porch light goes off at 11:17 every night, on a dial timer that has lost seventeen minutes, a blink at a time, since he last set it. Laszlo goes to bed by it."),
    ],

    // optional: Arden Service's pump tape (Lonnie by night, Cal by day)
    x2_tape: [
      IF("!quest:qx2_1117|x2_tape", [
        ...N("The pump controller behind the counter, and its tape: thermal paper curling off the end into a box. Every sale since the roll went in."),
      ], [
        ...N("The pump controller behind the counter, and its tape: thermal paper curling off the end into a box. Every sale since the roll went in."),
        IF("here:pp_lonnie", [
          say("Lonnie", "That's my tape."),
          say("Orion", "The night my bench went. Eleven-oh-nine, two coffees to go from the Lantern."),
          say("Lonnie", "One mine, one Cal's. He was in the back with the radio. Germans counting."),
          say("Orion", "Did the power go? Any time that night?"),
          say("Lonnie", "Power goes, the pumps print POWER RESTORED and the time it came back. Look for yourself. Don't tear it."),
        ], [IF("party:cal|here:cal", [
          say("Cal", "Lonnie's tape. Don't tear it. He'll know. He measures the curl."),
          say("Orion", "Eleven-oh-nine that night, two coffees to go from the Lantern."),
          say("Cal", "Second one was mine. I was in the back with the shortwave. Lady in Germany reading numbers. Same as every night."),
          say("Orion", "Hear anything?"),
          say("Cal", "Numbers."),
          say("Cal", "Power goes, the pumps print POWER RESTORED. Look for it."),
        ], [
          ...N("Nobody's minding it. You look anyway, and you don't tear it."),
        ])]),
        ...N("You find the night. 11:02 PM, PUMP 1, $40.00. 11:46 PM, PUMP 3, $22.10. Nothing after that until 3:44 AM: PUMP 2, $1.00.",
          "Nowhere that whole week does the tape say POWER RESTORED."),
        IF("here:pp_lonnie", [
          say("Orion", "And Maple?"),
          say("Lonnie", "Maple's on the other feeder. Maple goes out if a squirrel looks at it."),
        ]),
        set("x2_tape"),
        Q("qx2_1117", "step", "Arden Service's pump tape: no power failure on Main that week. The two coffees at 11:09 PM were Lonnie's and Cal's, with a radio on."),
      ]),
    ],

    // optional: WKRD's program log (once the Night Line quest has opened the station)
    x2_plog: [
      IF("!quest:qx2_1117", [...N("The program log, on a clipboard by the board: every segment, every caller, every break, in Marty's capitals.")], [
        ...N("The program log, on a clipboard by the board: every segment, every caller, every break, in Marty's capitals. You turn back to the night."),
        ...N("11:00 NEWS/WX. 11:06 LINE 2, DALE (AIRPORT). 11:14 DROP. 11:15 DALE (CONT). 11:21 RECORD."),
        IF("!x2_plog", [
          say("Orion", "Eleven-fourteen. It dropped."),
          ...N("Higher up the same page: DROP at 9:52, 10:13, 10:35, 10:54. Lower down: 11:36, 11:57.",
            "Every twenty minutes, give or take. Eleven-fourteen is just where it was in the cycle."),
          IF("here:marty", [
            say("Marty", "Other months it was every hour, or not at all. Dale never noticed. He'd keep going and come back in the middle of a word."),
            say("Orion", "Who was listening, at eleven-seventeen?"),
            say("Marty", "Dale. A guy in a truck, I figure. I don't figure too hard."),
            IF("x2_tape", [say("Orion", "Sarah had it on in the Lantern kitchen. Lonnie, probably, at the pumps. Not Cal. Cal had Germany.")],
              [say("Orion", "Sarah had it on in the Lantern kitchen. Lonnie, probably, at the pumps.")]),
            ...N("Marty doesn't say anything. He looks at the board, at the button for line two."),
            say("Marty", "Don't tell me any more. I'll start talking to them."),
          ]),
          set("x2_plog"),
          Q("qx2_1117", "step", "WKRD's program log: Dale on line two at 11:17 PM. The transmitter dropped at 11:14, the way it dropped every twenty minutes that month."),
        ]),
      ]),
    ],
  });

  // ===========================================================================
  // CHAPTER 2: Power Fail (St. Brigid's tower)
  // ===========================================================================
  // x2_tower, 14 x 15. Bell deck (rows 1-4) / stairs at x 1-2 / clock room (rows 6-9) / stairs at x 10-11 /
  // ringing room (rows 11-13) / door to the church at the bottom.
  const t = Grid(14, 15, "-");
  t.rect(1, 1, 12, 4, "_");                       // the bell deck
  t.rect(1, 6, 12, 4, "_");                       // the clock room
  t.rect(1, 11, 12, 3, "_");                      // the ringing room
  t.rect(1, 5, 2, 2, "X");                        // stairs: clock room up to the deck
  t.rect(10, 10, 2, 2, "X");                      // stairs: ringing room up to the clock room
  t.rect(6, 2, 2, 2, "A");                        // the bell (drawn by the tile drawer below)
  for (const [x, y] of [[0, 2], [0, 3], [13, 2], [13, 3], [3, 0], [4, 0], [9, 0], [10, 0]]) t.set(x, y, "W"); // louvers
  t.set(9, 6, "E");                               // ANGELUS CONTROL, 1972
  t.set(12, 6, "k"); t.set(12, 7, "k");           // shelves: hymnal boxes, the man about the pigeons
  t.set(1, 8, "E");                               // a cigar box on a crate
  t.set(1, 11, "k"); t.set(2, 11, "k");           // stored chairs and the Christmas crib, in boxes
  t.set(4, 11, "a");                              // the bell rope, coming down from the clock room (drawn below)
  t.set(6, 14, "D");
  G.maps.x2_tower = {
    name: "St. Brigid's Tower", music: "church", tiles: t.rows(), entry: [6, 13],
    markers: { entry: [6, 13], deck: [2, 4] },
    npcs: [
      { id: "x2_tkline", x: 8, y: 7, look: "kline", dir: "right", talk: "x2_tkline_talk", cond: "x2_kline_up&!x2_lamp" },
    ],
    events: [
      { x: 4, y: 11, on: "act", script: "x2_rope" },
      { x: 12, y: 11, on: "act", script: "x2_boxes" }, // on the floor, under the boxes prop
      { x: 9, y: 6, on: "act", script: "x2_box" },
      { x: 12, y: 6, on: "act", script: "x2_shelf" }, { x: 12, y: 7, on: "act", script: "x2_shelf" },
      { x: 1, y: 8, on: "act", script: "x2_c_tower", cond: "!x2_c_tower" },
      { x: 1, y: 4, on: "step", script: "x2_deck_in", cond: "!x2_deck_in" }, { x: 2, y: 4, on: "step", script: "x2_deck_in", cond: "!x2_deck_in" },
      // the Angelus: noon and six, for the five minutes after
      ...[[1, 4], [2, 4]].flatMap(([x, y]) => [
        { x, y, on: "step", script: "x2_angelus", cond: "x2_deck_in&!x2_angelus_heard&minute>=720&minute<725" },
        { x, y, on: "step", script: "x2_angelus", cond: "x2_deck_in&!x2_angelus_heard&minute>=1080&minute<1085" },
      ]),
      { x: 6, y: 3, on: "act", script: "x2_bell" }, { x: 7, y: 3, on: "act", script: "x2_bell" },
      { x: 3, y: 0, on: "act", script: "x2_view_n" }, { x: 4, y: 0, on: "act", script: "x2_view_n" }, { x: 9, y: 0, on: "act", script: "x2_view_n" }, { x: 10, y: 0, on: "act", script: "x2_view_n" },
      { x: 0, y: 2, on: "act", script: "x2_view_w" }, { x: 0, y: 3, on: "act", script: "x2_view_w" },
      { x: 13, y: 2, on: "act", script: "x2_view_e" }, { x: 13, y: 3, on: "act", script: "x2_view_e" },
    ],
    warps: [{ x: 6, y: 14, to: "church", x2: 3, y2: 12 }],
    props: [{ x: 3, y: 7, t: "box" }, { x: 12, y: 11, t: "boxes" }],
  };

  // the bell (2x2 "A" tiles) and the louvers ("W"), on this map only, over the stock art
  function chainDrawer(name, mapId, fn) {
    const prev = G.tileDrawers[name];
    G.tileDrawers[name] = (X, td) => (X && X.mapId === mapId ? fn(X, td) : prev ? prev(X, td) : false);
  }
  const bellW = (r) => (r < 2 ? 0 : r < 5 ? 3 : r < 8 ? 6 : r < 22 ? 7 + Math.floor((r - 8) / 4) : r < 27 ? 11 + (r - 22) : r < 30 ? 15 : 0);
  chainDrawer("altar", "x2_tower", (X, td) => {
    const GF = window.GFX, g = td.g; if (!GF || !GF.tileCanvas) return false;
    g.drawImage(GF.tileCanvas("wood", td.v, td.af), td.sx, td.sy);
    const right = X.tileAt(td.tx - 1, td.ty) === "A", bottom = X.tileAt(td.tx, td.ty - 1) === "A";
    const ox = right ? 16 : 0, oy = bottom ? 16 : 0;
    for (let r = oy; r < oy + 16; r++) {
      if (r < 2) { const a = Math.max(ox, 4), b = Math.min(ox + 16, 28); if (b > a) { g.fillStyle = "#2a1c12"; g.fillRect(td.sx + a - ox, td.sy + r - oy, b - a, 1); } continue; } // the yoke
      const w = bellW(r); if (!w) continue;
      for (const [c, x0, x1] of [["#7a5420", 16 - w, 16 - w + 2], ["#b08a3c", 16 - w + 2, 16 + w - 3], ["#e0c070", 16 - w + 3, 16 - w + 5], ["#5a3c14", 16 + w - 3, 16 + w]]) {
        const a = Math.max(ox, x0), b = Math.min(ox + 16, x1); if (b > a) { g.fillStyle = c; g.fillRect(td.sx + a - ox, td.sy + r - oy, b - a, 1); }
      }
      if (r >= 26 && r < 30) { const a = Math.max(ox, 16 - w), b = Math.min(ox + 16, 16 + w); if (b > a) { g.fillStyle = "#6a8a6a"; g.fillRect(td.sx + a - ox, td.sy + r - oy, b - a, 1); } } // green at the lip
    }
    if (bottom) { const cx = 16 - ox; if (cx >= -2 && cx < 18) { g.fillStyle = "#2a2018"; g.fillRect(td.sx + cx - 2, td.sy + 13, 4, 3); } } // the clapper
    return true;
  });
  chainDrawer("window", "x2_tower", (X, td) => {
    const g = td.g, tod = (X.timeOfDay && X.timeOfDay()) || "day";
    const sky = tod === "night" ? "#1a2034" : tod === "dusk" ? "#d89a72" : tod === "dawn" ? "#c8b4cc" : "#a8cce8";
    g.fillStyle = "#3a2a1e"; g.fillRect(td.sx, td.sy, 16, 16);
    g.fillStyle = sky; g.fillRect(td.sx + 2, td.sy + 2, 12, 12);
    for (let y = 3; y < 14; y += 3) { g.fillStyle = "#7a5a3a"; g.fillRect(td.sx + 2, td.sy + y, 12, 2); g.fillStyle = "#9a7a52"; g.fillRect(td.sx + 2, td.sy + y, 12, 1); }
    return true;
  });

  // the controller box (9,6): gray steel, a clock face, brass pins, and the lamp, lit until x2_lamp
  chainDrawer("console", "x2_tower", (X, td) => {
    if (td.tx !== 9 || td.ty !== 6) return false;
    const GF = window.GFX, g = td.g; if (!GF || !GF.tileCanvas) return false;
    g.drawImage(GF.tileCanvas("wood", td.v, td.af), td.sx, td.sy);
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(td.sx + x, td.sy + y, w, h); };
    f("#3a3e44", 1, 0, 14, 13); f("#8a9096", 2, 0, 12, 12); f("#a8b0b6", 2, 0, 12, 1);
    f("#e8e4d8", 4, 2, 6, 6); f("#3a3a3a", 6, 3, 1, 3); f("#3a3a3a", 7, 5, 2, 1);   // the clock face and its hands
    for (let i = 0; i < 4; i++) f("#c8a040", 4 + i * 2, 9, 1, 2);                   // brass pins for the hours
    const fl = (X.S && X.S.flags) || {}, lit = !fl.x2_lamp || !!fl.x2_lamp_lit;   // x2_lamp_lit: Orion chose to leave it
    f(lit ? "#ff4030" : "#5a1c18", 11, 8, 2, 2); if (lit) f("#ffb0a0", 11, 8, 1, 1);
    return true;
  });
  // the rope (4,11): from the ceiling to a red-and-white grip and a cleat on the wall
  chainDrawer("column", "x2_tower", (X, td) => {
    const GF = window.GFX, g = td.g; if (!GF || !GF.tileCanvas) return false;
    g.drawImage(GF.tileCanvas("wood", td.v, td.af), td.sx, td.sy);
    const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(td.sx + x, td.sy + y, w, h); };
    f("#c8b088", 7, 0, 2, 9); f("#a08860", 8, 0, 1, 9);
    for (let y = 9; y < 14; y++) f(y % 2 ? "#c83a30" : "#f0e8dc", 6, y, 4, 1);
    f("#5a4028", 3, 6, 3, 2); f("#5a4028", 6, 14, 4, 1);
    return true;
  });

  // the door, on the church's south wall beside the entrance
  addEvent("church", { x: 3, y: 13, on: "act", script: "x2_tower_door" });

  Object.assign(G.scripts, {
    x2_tower_door: [
      set("x2_tdoor"), // (first command: lets the engine draw this wall tile as a door)
      IF("act<2", [...N("A narrow door beside the entrance, painted the color of the wall. TOWER. It's locked.")], [
        IF("questdone:qx2_bell", [...N("The tower door. Father Kline leaves the key in it now."), ["warp", "x2_tower", "entry"]], [
          IF("act>=5&!quest:qx2_bell", [...N("A narrow door beside the entrance, painted the color of the wall. TOWER. It's locked.")], [
            IF("quest:qx2_bell", [...N("The tower door, unlocked, the key still in it."), ["warp", "x2_tower", "entry"]], [call("x2_tower_ask")]),
          ]),
        ]),
      ]),
    ],
    x2_tower_ask: [
      ...N("A narrow door beside the entrance, painted the color of the wall so nobody notices it. TOWER."),
      ["move", "kline", "to:3,11", { speed: "walk", face: "down" }],
      say("Kline", "That goes up to the bell. I haven't been up since the man came about the pigeons."),
      say("Orion", "The bell's on a timer?"),
      say("Kline", "Since 1972. It rings the Angelus at noon and six whether anybody prays or not."),
      say("Orion", "If the power went off the night my bench stepped, the timer would know."),
      say("Kline", "Would it tell you?"),
      say("Orion", "If it's any good."),
      IF(OK_KLINE, [
        say("Kline", "Then let's go and ask it. I'll come up. I don't get many reasons to."),
        set("x2_kline_up"),
      ], [
        say("Kline", "The key's in the door. Mind the fourth stair."),
        ...N("He goes back up the aisle without waiting to see whether you do."),
      ]),
      Q("qx2_bell", "start", "St. Brigid's bell has rung on a timer since 1972. If the power went off the night Bench 03 stepped, the timer would know. The controller is up in the tower."),
      ["warp", "x2_tower", "entry"],
      call("x2_tw_in"),
    ],
    x2_tw_in: [
      set("x2_tw_in"),
      ...N("The bottom of the tower. Bare boards, a smell of pigeons and old radiator, and the stairs going up the right-hand wall."),
      IF("x2_kline_up", [...N("Father Kline goes up ahead of you with a hand on the wall, and at the top of the first flight he turns on a bulb that makes things worse.")]),
    ],
    x2_rope: [
      ...N("The bell rope comes down through a hole in the ceiling and is tied off on a cleat. A card on the cleat, in Father Kline's hand: PLEASE DON'T.",
        "Under it, in a different pen: OK. —TYLER"),
    ],
    x2_boxes: [...N("Boxes. CRIB FIGURES. CRIB FIGURES (BROKEN). FOLDING CHAIRS, DO NOT USE THE GREEN ONES.")],
    x2_shelf: [...N("Hymnal boxes from a hymnal nobody uses, and a clipboard: PIGEON CONTROL. Last visit 2019. Comment: THEY'LL BE BACK.")],
    x2_c_tower: [
      ...N("A cigar box on a crate: the installer's invoice for the bell controller, 1972, PAID IN FULL, two spare fuses, and a thermos somebody never came back for."),
      give("field_notes"), give("coffee"), set("x2_c_tower"),
    ],
    x2_tkline_talk: [say("Kline", "Go on. I like watching a thing get understood. It happens so rarely in this building.")],
    x2_box: [
      IF("x2_lamp", [IF("x2_lamp_lit", [...N("ANGELUS CONTROL, 1972. The clock behind the glass says {time}. The POWER FAIL lamp is still lit, the way it was before anybody was counting.")],
        [...N("ANGELUS CONTROL, 1972. The clock behind the glass says {time}. The POWER FAIL lamp is dark.")])], [
        ...N("A gray steel box the size of a bread box. ANGELUS CONTROL. 1972. A clock face behind scratched glass, a row of brass pins for the hours, and under them a red lamp: POWER FAIL.",
          "It's lit."),
        IF("x2_kline_up", [
          say("Orion", "It's lit."),
          say("Kline", "It's always lit."),
          say("Orion", "Since when?"),
          say("Kline", "Since before me. I took it to mean the power was on."),
          ...N("You look at him. He looks at the lamp."),
          say("Kline", "It says power."),
          say("Orion", "It says power fail."),
          say("Kline", "I read the first word."),
        ], [
          ...N("Taped under the lamp, a card in Father Kline's hand: POWER ON? —T.K."),
        ]),
        ...N("The clock behind the glass says {time}. You check it against your phone. It's within a minute."),
        IF("x2_kline_up", [
          say("Orion", "Who sets it?"),
          say("Kline", "Mrs. Lisowski. First of the month. She rings the S&L's time-and-temperature line and does it by that."),
          say("Orion", "It runs off the wall. If the power had gone off since she set it, it'd be behind by however long. It isn't. Nothing went out on this end of Main."),
          say("Orion", "The lamp only means it went off once, some time since 1972. Nobody ever pressed reset."),
          say("Kline", "Once. When?"),
          say("Orion", "No way to know. A storm in '85. A man with a ladder in '99. The lamp's the only thing that saw it, and it doesn't keep a date."),
          ...N("The button under the lamp says RESET."),
          say("Kline", "If I press that, the next time it lights it means something."),
          say("Orion", "And the one it saw is gone."),
          CH(null, [
            ["Let him press it", [
              say("Kline", "May I?"),
              ...N("He presses it the way you'd ring the bell at a house you weren't sure about. The lamp goes out."),
              W(600),
              say("Kline", "...Twenty-two years."),
              set("x2_lamp"),
              Q("qx2_bell", "done", "St. Brigid's bell controller: no power failure on Main since Mrs. Lisowski last set it. The POWER FAIL lamp had been lit since some night nobody remembers. It's out now, and the next time it lights it'll mean something."),
            ]],
            ["Leave it lit", [
              say("Orion", "Leave it."),
              say("Kline", "Twenty-two years I've read the first word."),
              say("Kline", "I'd miss it."),
              set("x2_lamp"), set("x2_lamp_lit"),
              Q("qx2_bell", "done", "St. Brigid's bell controller: no power failure on Main since Mrs. Lisowski last set it. The POWER FAIL lamp went on some night since 1972, and nobody will ever know which. We left it lit."),
            ]],
          ]),
          say("Kline", "Come and see the bell, while we're up here. I'll be a minute on the stairs."),
        ], [
          ...N("It runs off the wall. If the power had gone off since somebody last set this, the hands would have stopped, started again late, and stayed late. They haven't. Nothing went out on this end of Main.",
            "The lamp only means the power went off once, some time since anybody last pressed RESET. Which night, it doesn't say. Press it, and the next time it lights it means something. Leave it, and it goes on keeping the one it saw."),
          CH(null, [
            ["Press RESET", [
              ...N("You press RESET. It goes out, and stays out."),
              set("x2_lamp"),
              Q("qx2_bell", "done", "St. Brigid's bell controller: no power failure on Main since Mrs. Lisowski last set it. The POWER FAIL lamp had been lit since some night nobody remembers. It's out now, and the next time it lights it'll mean something."),
            ]],
            ["Leave it lit", [
              ...N("You leave it. Under the lamp, Father Kline's card goes on asking POWER ON?"),
              set("x2_lamp"), set("x2_lamp_lit"),
              Q("qx2_bell", "done", "St. Brigid's bell controller: no power failure on Main since Mrs. Lisowski last set it. The POWER FAIL lamp went on some night since 1972, and nobody will ever know which. I left it lit."),
            ]],
          ]),
        ]),
      ]),
    ],
    x2_deck_in: [
      set("x2_deck_in"),
      ...N("The bell deck. Louvers on every side, and between the slats, Arden in strips."),
      IF("minute>=720&minute<725", [call("x2_angelus")]), IF("minute>=1080&minute<1085", [call("x2_angelus")]),
    ],
    x2_angelus: [
      set("x2_angelus_heard"),
      ...N("Down in the clock room the controller clicks. Then the bell goes off two feet from your head.",
        "Three strokes. A pause. Three. A pause. Three. Then nine, and the boards under you go on humming a long time after the last one."),
      IF("x2_kline_up", [...N("From somewhere on the stairs below you, Father Kline: \"I should have said what time it was.\"")]),
    ],
    x2_bell: [
      ...N("The bell. Bronze gone green at the lip, as wide as your arms, hung from an oak yoke black with old grease.",
        "Cast into it, in letters worn soft: VIVOS VOCO. MORTUOS PLANGO. FULGURA FRANGO. 1911."),
      IF("x2_kline_up&x2_lamp&!x2_bell_k", [
        ["spawn", "x2_ks", "kline", 4, 4, "right"],
        ...N("Father Kline comes up the last stairs behind you, one hand on the wall."),
        say("Kline", "I call the living. I mourn the dead. I break the lightning."),
        say("Orion", "Does it?"),
        say("Kline", "The parish put up a lightning rod in 1923. Somebody had doubts."),
        set("x2_bell_k"),
      ], [IF("!x2_bell_k", [...N("You've got enough Latin for the living and the dead. The third one you'd have to ask about.")])]),
    ],
    x2_view_n: [
      IF("sun:night", [...N("North, over the roofs of Main: the red light on the field lab's mast, blinking, and past it nothing but dark ridge.")],
        [...N("North, over the roofs of Main: the field lab past the trees, its antenna mast, and the gate hut on Plant Road where somebody is always just leaving.")]),
    ],
    x2_view_w: [
      IF("sun:night", [...N("West, down Main: Arden Service's night window, lit, and the porch lights on Maple in a dotted line. You count along to yours.")],
        [...N("West, down Main: Cal's letter board, and past it the roofs on Maple. You count along them twice before you're sure which one is yours.")]),
    ],
    x2_view_e: [
      IF("sun:night", [...N("East: the lamp over the S&L vault, the Valley Motel's sign, and across the river one slit of light in the observatory roof.")],
        [...N("East: the S&L, the Valley Motel, and the river, with the college on the far bank and the observatory roof turned to nothing in particular.")]),
    ],
  });

  // ===========================================================================
  // THREAD 3: the S&L time lock (Mon-Fri 9-17, the lobby's own hours)
  // ===========================================================================
  addEvent("arden_bank", { x: 1, y: 1, on: "act", script: "x2_vault", cond: "act>=2" });
  // the vault door (arden_bank 1,1 is a stock shelf tile): round steel door, spoked handle, the time-lock plate
  chainDrawer("shelf", "arden_bank", (X, td) => {
    if (td.tx !== 1 || td.ty !== 1) return td.base(), true;
    const g = td.g, f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(td.sx + x, td.sy + y, w, h); };
    td.base(); f("#4a4c52", 0, 0, 16, 16);                                   // the vault's steel frame over the shelf
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d < 7.2) f(d > 6.2 ? "#2a2c30" : d > 5.2 ? "#9aa0a8" : x + y < 13 ? "#c4cad0" : "#a8aeb6", x, y, 1, 1);
    }
    f("#3a3c42", 7, 3, 2, 10); f("#3a3c42", 3, 7, 10, 2); f("#e8ecf0", 7, 3, 1, 4); f("#d0a040", 7, 7, 2, 2); // spokes, hub
    f("#d0a040", 12, 12, 3, 2);                                               // the brass time-lock plate
    return true;
  });
  Object.assign(G.scripts, {
    x2_vault: [
      IF("x2_vault_seen", [...N("The vault's time lock: Vern, Stu and Mrs. Patterson, ticking behind glass. Stu, as usual, a little behind.")], [
        ...N("The vault stands open behind the counter. The back of its door is a foot thick and mostly brass: a time lock, three clockwork movements side by side behind glass, each with a dial that counts down hours."),
        say("Teller", "Don't touch the glass. I just did the glass."),
        say("Orion", "Three movements?"),
        say("Teller", "Any one of them opens it. If all three stop, we call a man in Cincinnati and the whole town finds out what cash is."),
        say("Teller", "That's Vern. That's Stu. The middle one is Mrs. Patterson. She was my first manager."),
        say("Orion", "Do they drift?"),
        ...N("She doesn't answer. She takes a ledger from under the counter, red spine, a ribbon in it, and opens it on the glass.",
          "Every Friday, three columns in pencil, back past the page where her handwriting starts. VERN +4. STU -9. MRS. P 0. The same three numbers, give or take a second."),
        say("Teller", "Stu's been slow since I got here. Mrs. Patterson has never been off a second in her life, which is why I don't trust her."),
        IF("has:tn_darlene_1994", [
          ...N("You turn back into the other pencil, to March 1994. VERN +3. STU -8. MRS. P 0. SNOW. OPENED 10:00.",
            "It proves it snowed."),
        ]),
        say("Orion", "What would move all three at once?"),
        say("Teller", "Dropping the door. Or an earthquake. We had one in 2011, from Virginia, and Stu stopped for an hour out of respect."),
        ...N("Nothing in this ledger could see five milliseconds. Stu loses that every time a truck goes by on Main."),
        say("Teller", "Don't tell anybody about Stu. People hear 'slow' and 'vault' in one sentence and move their money to Harlan."),
        set("x2_vault_seen"),
      ]),
    ],
  });

  // ===========================================================================
  // THREAD 4: Cal's shoebox (Arden Service, Acts II-IV)
  // ===========================================================================
  addEvent("arden_service", { x: 9, y: 1, on: "act", script: "x2_cards", cond: "act>=2" });
  Object.assign(G.scripts, {
    x2_cards: [
      IF("x2_cards_done", [
        IF("x2_card_filled", [...N("Cal's shoebox. TIME, MISSING is one card thicker than it was, and the new one is at the back, behind daylight saving.")],
          [...N("Cal's shoebox. TIME, MISSING, and at the back of it, still, the blank card.")]),
      ], [
        IF("act>=5", [...N("A shoebox on the shelf, the lid held on with a rubber band. CAL — DO NOT, in a teenager's marker.")], [
          IF("party:cal|here:cal", [call("x2_cards_cal")], [...N("A shoebox on the shelf, the lid held on with a rubber band. CAL — DO NOT, in a teenager's marker. Not without Cal.")]),
        ]),
      ]),
    ],
    x2_cards_cal: [
      ...N("A shoebox on the shelf, the lid held on with a rubber band. CAL — DO NOT, in a teenager's marker."),
      say("Cal", "Before the drive, there were cards. I was fifteen. Don't read the handwriting. Read the system."),
      say("Orion", "Anything under time?"),
      say("Cal", "TIME, MISSING. Front of the box. I was very proud of that heading."),
      ...N("Thirty-nine cards. You go through them.",
        "Thirty-seven are letters to the Courier about daylight saving, most springs and most falls since 1996.",
        "One is a man in Harlan whose kitchen clock ran backward. His nephew had wired it.",
        "The last one is blank."),
      IF("!highjump_dead", [
        say("Cal", "That one's for when it happens."),
        say("Orion", "When what happens?"),
        say("Cal", "I was fifteen. I figured I'd know."),
      ], [
        say("Cal", "That one's for when it happens. I was fifteen."),
        ...N("He doesn't say anything else for a while. He's looking at the daylight saving letters. He kept every one."),
      ]),
      CH(null, [
        ["Write the step on the blank card", [
          ...N("You print it in the capitals you use for fault tickets. 03:17:12 UTC. 4.8 MS. BENCH 03, ARDEN FIELD SYSTEMS."),
          IF("has:residual_real", [...N("HARROW RIDGE, SAME SECOND, DIFFERENT EQUIPMENT. CAUSE UNKNOWN.")], [...N("CAUSE UNKNOWN.")]),
          say("Cal", "...Cause unknown."),
          say("Orion", "That's what it is."),
          ...N("He files it at the back, behind daylight saving, and puts the lid on, and the rubber band, twice around."),
          set("x2_card_filled"),
        ]],
        ["Leave it blank", [say("Cal", "Yeah. Leave it.")]],
      ]),
      set("x2_cards_done"),
    ],
  });

  // ===========================================================================
  // Party talks
  // ===========================================================================
  Object.assign(G.talks, {
    x2_tk_canvass: { who: ["nadia"], map: ["lantern", "arden", "arden_service"], act: 2, cond: "quest:qx2_1117&!questdone:qx2_1117&!highjump_dead", prio: 1, lines: [
      ["Nadia", "Who've you asked?"],
      ["Orion", "Whoever was in that night."],
      ["Nadia", "Write down when you asked them, too. Not just what they said."],
      ["Orion", "Why?"],
      ["Nadia", "In a week you'll remember it as one conversation."],
    ] },
    x2_tk_nell: { who: ["elise"], map: ["lantern", "arden"], act: "2-4", cond: "questdone:qx2_1117", lines: [
      ["Elise", "Fifty-two or fifty-four?"],
      ["Orion", "The watch. He says the wall clock's run fast since they painted."],
      ["Elise", "Then it's fifty-two."],
      ["Elise", "Good."],
    ] },
    x2_tk_bell: { who: ["cal"], map: "church", act: "2-4", cond: "questdone:qx2_bell", lines: [
      ["Cal", "Ships have bells. Dad said you could tell the watch by them anywhere on the—"],
      ["Cal", "Never mind. Good bell."],
    ] },
  });
})(window.GAME);

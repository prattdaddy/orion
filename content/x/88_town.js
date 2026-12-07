// ORION Retro expansion, T1: Town threads and media (content/x/88_town.js). Prefix nw_ (scripts, flags, barks, holidays).
// Design: Design/EXPANSION.md §4.2 (the town threads), §2.8 (the Courier, the kitchen machine, the bulletin and the park
// board), §4.4 L19 / L20. Everything keys to the player's real clock, date, season and weather (§8 #1, #3).
//
// MEDIA (read-only: nothing here gives an item or sets a flag anything else reads; every flag set is a nw_ seen-flag)
//   The Arden Courier   comes Thursdays. wd:thu from 06:00 it's on the Mercer porch (arden 8,33, a newspaper prop);
//                       every other hour of the week it's on the kitchen table (mercer_house 9,9), so a player who never
//                       plays on a Thursday still reads the latest issue. One issue per act (two in Act II: the second
//                       from actday 3 or once Friday night lights has been seen). Three items an issue: a front-page item,
//                       a sports or town item (sports by the REAL season: football in autumn, basketball in winter,
//                       Legion baseball in spring and summer) and the blotter (Biscuit, five times) or a letter.
//                       Coming home in Act V: the Act III and IV issues are under this week's if they weren't read.
//                       The porch sleeve shows the real weather (rain, snow, frost: the "first frost" cell).
//   The kitchen machine mercer_house 6,7 (prop "machine" on the counter by the fridge). 1-3 messages per act, conditions on act,
//                       flags and the real date. No timestamps, ever. Act V plays the Act III/IV ones first if unheard.
//   St. Brigid's bulletin  church 16,10: an act event put FIRST in the list, so it wins the tile; it calls the old
//                       ch_bulletin (text unchanged) and then reads this week's sheet.
//   Mercer Green board  arden 42,23: the same pattern over ar_park_board. Biscuit's flyer counts count:cy_bisc.
// THREADS (the §4.2 cells this file builds; the rest already existed, see the T1 report)
//   L19 one lawn, two signs: arden 49,23 (the Szabo line), drawn signs + act event, act 2-5 until cc_count_done.
//   The Lantern's L: neon_L prop on the Lantern front between its windows (arden 12,17), acts I-V flicker. L20: Act VI, the sign
//                       (event 12,18) lets Orion fix it (nw_L_fixed): a steady L drawn here. Act VII it checks itself
//                       again (Sarah unfixed it); Sarah's bark on the Lantern says so.
//   Plant Road trucks: Act VI, 05-08, the pipe convoy's flagman at arden 30,13 (nw_trucker).
//   Evan, Act VII: bark "It hums. Like everything."
//   Main Street lights: from the Friday of real Thanksgiving week to Jan 6 (holiday nw_lights + thanksgiving & fri-sun),
//                       bulbs on the eaves of every Main Street shopfront and the third house on Maple (GFX.eaveLights;
//                       Mrs. Hale's eave stays dark). Fri/Sat of Thanksgiving week, 9-16, a man on a ladder (nw_ladder).
// QUESTS  none. No main-path trigger, item or flag is touched; the simulator runs every event here as flavour.
// FLAGS set here: nw_c1, nw_c2a, nw_c2b, nw_c3..nw_c7 (issue read), nw_m3, nw_m4 (machine backlog heard), nw_L_fixed.
// FLAGS read from other files: ta_fnl_seen, ta_proof_fixed (22_arden_more); cc_rumor, cc_count_done, questdone:qcc_gallery
//   (32_county_more); cy_bisc_f1..f7, count:cy_bisc, cy_martin_died, cy_funeral_done, quest:qco_dale (30_county);
//   quest:qar_art_room, tn_art_meeting, tn_art_vote (20_town); kl_chairs_done (86_kline).
// PUSHES (helpers only): arden: 6 events (2 put first: the board), 2 npcs, props; mercer_house: 2 events, 2 props;
//   church: 1 event (first); barks; G.calendar.holidays.nw_lights / nw_po; draw hooks (signs, steady L, eave lights).
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "barks", "hooks"]) G[k] = G[k] || {};
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);

  // ===========================================================================
  // Helpers (spot/addNpc/addEvent as in 22_arden_more.js)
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
  function addEvent(mapId, e) { const m = G.maps[mapId]; if (!m) return null; const [x, y] = spot(mapId, e.x, e.y, e.on === "act"); const o = Object.assign({}, e, { x, y }); (m.events = m.events || []).push(o); return o; }
  // an act event that takes over a tile that already has one: it goes first, and its script calls the old one
  function addEventFirst(mapId, e) { const m = G.maps[mapId]; if (!m) return; (m.events = m.events || []).unshift(e); }
  function addProps(mapId, list) { const m = G.maps[mapId]; if (!m) return; (m.props = m.props || []).push(...list); }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b && b.length ? ["if", c, a, b] : ["if", c, a]);
  const set = (f) => ["set", f];
  const W = (ms) => ["wait", ms];
  const call = (id) => ["call", id];
  // P([cond, x], ..., [null, x]): the first pair whose cond holds; x is a line of narration or a list of commands
  const body = (x) => (typeof x === "string" ? N(x) : x);
  const P = (...pairs) => pairs.reduceRight((rest, [c, x]) => (c ? [IF(c, body(x), rest)] : body(x)), []);
  // sports by the real season at home
  const SP = (fall, winter, warm) => P(["season:autumn", fall], ["season:winter", winter], [null, warm]);
  const BEEP = N("Beep.");
  const msg = (who, text) => [...BEEP, say(who, text)];

  // real-date windows (home): the Main Street lights, and playoff time for the Act V score
  G.calendar = G.calendar || {}; G.calendar.holidays = G.calendar.holidays || {};
  G.calendar.holidays.nw_lights = { from: "12-01", to: "01-06" };
  G.calendar.holidays.nw_po = { from: "11-01", to: "12-05" };

  // ===========================================================================
  // THE ARDEN COURIER
  // ===========================================================================
  const MAST = N("THE ARDEN COURIER. Fifty cents. Three items above the fold.");
  const issue = (flag, ...slots) => [...MAST, ...[].concat(...slots), set(flag)];
  const bisc = (f, found, lost) => P([f, found], [null, lost]);
  const OBIT = "KEENE, MARTIN. Retired state geodesist, forty-one years with the survey. A regular at the Lantern counter.";

  Object.assign(G.scripts, {
    nw_porch: [
      ...P(["weather:rain,drizzle,storm,sleet", "This week's Courier, on the porch in its plastic sleeve, beaded with rain."],
        ["weather:snow,blizzard", "This week's Courier, on the porch in its plastic sleeve, with snow on it."],
        ["weather:frost", "This week's Courier, on the porch in its plastic sleeve, stiff with frost."],
        [null, "This week's Courier, on the porch in its plastic sleeve. Thursday, like always."]),
      call("nw_courier"),
    ],
    nw_table: [...N("The Courier on the kitchen table, folded back to page two."), call("nw_courier")],
    nw_courier: [
      ...P(["act==1", [call("nw_c_1")]],
        ["act==2", [IF("actday>=3|ta_fnl_seen", [call("nw_c_2b")], [call("nw_c_2a")])]],
        ["act==3", [call("nw_c_3")]],
        ["act==4", [call("nw_c_4")]],
        ["act==5", [
          // L2: the two you missed on the first look, this week's on the next
          IF("!nw_c3|!nw_c4", [...N("Under it, two older ones from while you were away, still folded."), IF("!nw_c3", [call("nw_c_3")]), IF("!nw_c4", [call("nw_c_4")]), ...N("And this week's, still in its fold on top.")],
            [call("nw_c_5")]),
        ]],
        ["act==6", [call("nw_c_6")]],
        [null, [call("nw_c_7")]]),
    ],

    // ---- Act I
    nw_c_1: issue("nw_c1",
      N("ISSUE 4 MAKES THE BALLOT. A forty-year contract to sell Harlan Lake water to a data center two counties over goes to the voters. The county has ordered extra ballots. Both sides have ordered extra signs."),
      SP("IRONMEN AT CALDER. A road game, seven o'clock. The booster bus leaves the Mart lot at five-thirty and will not wait.",
        "IRONMEN BASKETBALL 2-3. Coach says the team is learning to finish. The gym clock has been repaired. It was partly the clock.",
        "LEGION BALL. Post 112 drops two at Harlan. Home games resume when the bleachers are dry. They're being painted."),
      bisc("cy_bisc_f1", "BLOTTER. 7:52 a.m., Maple: a caller reports her beagle missing. 9:10 a.m.: beagle located under a bench on Mercer Green by a neighbor. No further action.",
        "BLOTTER. 7:52 a.m., Maple: a caller reports her beagle missing. Caller advises he likes benches. Units are aware."),
    ),

    // ---- Act II: two issues
    nw_c_2a: issue("nw_c2a",
      P(["tn_art_meeting", "BOARD TABLES ART ROOM. After an hour of public comment, the school board put off item four, half the east-wing art room for storage. \"We'll take it up next session.\""],
        [null, "SCHOOL BOARD. Item four on the agenda: \"reallocation of east-wing space.\" That's the art room. Public comment is welcome and will be limited to three minutes."]),
      SP("HARLAN COMES TO TOWN. Last home game of the regular season, seven o'clock. Hollis asks that people stop parking on the long-jump pit.",
        "SIGNS. The county clerk says there are more Issue 4 yard signs than registered voters on three streets in Arden. Maple is one of them.",
        "SIGNS. The county clerk says there are more Issue 4 yard signs than registered voters on three streets in Arden. Maple is one of them."),
      P(["holiday:halloween", "TRICK-OR-TREAT on Maple and Oak, the 31st, 5 to 9. Porch light on means yes. Mrs. Albee asks that nobody ring twice; the dog takes it personally."],
        ["cy_bisc_f2", "BLOTTER. The fire lookout on the ridge logged a beagle at the top of the tower. He walked up. Owner notified."],
        [null, "BLOTTER. A beagle is missing from Maple again. The fire lookout on the ridge reports \"a visitor.\" Owner advised."]),
    ),
    nw_c_2b: issue("nw_c2b",
      N("ISSUE 4 DEBATE AT THE LIBRARY. Ninety minutes, one microphone, no fistfights. Mrs. Teague kept time with a kitchen timer and used it twice."),
      P(["season:autumn&ta_proof_fixed", "IRONMEN FALL TO HARLAN 17-14. Off the post with a minute left. Coach: \"We'll see them next year.\""],
        ["season:autumn", "IRONMEN TOP HARLAN 17-14. A late field goal decided it. Coach: \"We'll see them next year.\""],
        ["season:winter", "IRONMEN FALL TO HARLAN 48-51. The last one hit the back of the rim and dropped."],
        [null, "LEGION BALL. Post 112 drops two to Harlan. The second ended on a fly ball off the foul pole. Fans disagree about which side of it."]),
      P(["cc_rumor&!questdone:qcc_gallery", "LETTERS. \"Harlan Lake is down eleven feet and anybody with eyes knows why.\" G. Navarro, Main St. \"It does that every year.\" R. Wendt, Main St."],
        ["cy_bisc_f2", "BLOTTER. The fire lookout on the ridge logged a beagle at the top of the tower. He walked up. Owner notified."],
        [null, "BLOTTER. A beagle is missing from Maple again. The fire lookout on the ridge reports \"a visitor.\" Owner advised."]),
    ),

    // ---- Act III (away): the hearing, a win
    nw_c_3: issue("nw_c3",
      N("HEARING ON ISSUE 4 FILLS THE COURTHOUSE. Speakers were held to three minutes. Most of them needed four. The data-center company sent a man in a vest."),
      SP("IRONMEN WIN AT CALDER 21-6. Their first road win since the scoreboard got new bulbs.",
        "IRONMEN WIN AT CALDER 60-41. Everybody played, including the sophomore who keeps score.",
        "LEGION BALL. Post 112 wins at Calder, 7-2. Everybody batted."),
      P(["season:autumn&!ta_proof_fixed", "LETTERS. \"It hit the left upright and went in. Harlan won. Check your numbers.\" G. Navarro, Main St. Editor's note: The Courier regrets the error. Coach called it in."],
        ["cy_bisc_f3", "BLOTTER. Arden Service reports a beagle asleep on a creeper under a car on the lift. The mechanic declined to lower the car until he woke."],
        [null, "BLOTTER. A beagle is missing from Maple. The owner has stopped calling the sheriff and started calling Arden Service."]),
    ),

    // ---- Act IV (away): the vote, a loss. This is the headline on the porch when he gets home.
    nw_c_4: issue("nw_c4",
      N("ISSUE 4 PASSES BY 31. Out of four thousand and some. The losing side has asked for a recount in Harlan. The winning side has asked why."),
      SP("IRONMEN FALL AT WYNN 10-27. Two turnovers and a punt nobody wants to discuss.",
        "IRONMEN FALL AT WYNN 38-55. Long bus ride home.",
        "LEGION BALL. Post 112 falls at Wynn, 2-9. Long bus ride home."),
      N("BLOTTER. A quiet week. A caller on Maple asked whether she should worry that her beagle hasn't gone anywhere. Dispatch said no."),
    ),

    // ---- Act V: the recount, the playoffs
    nw_c_5: [
      ...issue("nw_c5",
        P(["cc_count_done", "RECOUNT: STILL 31. The same margin as election night, to the vote. Both sides say they're relieved, for different reasons."],
          [null, "RECOUNT SET. Issue 4 ballots will be counted again by hand at the Harlan courthouse. Observers from both sides. Coffee from neither."]),
        P(["season:autumn&holiday:nw_po", "IRONMEN OUT IN ROUND ONE. 13-20 at Calder. The seniors stayed on the field a long time after."],
          ["season:autumn", "IRONMEN IN. A playoff spot for the first time since 2011. Hollis is repainting the fifty."],
          ["season:winter", "SECTIONALS. The Ironmen are out in round one, 44-52. The band played anyway."],
          [null, "SECTIONALS. Post 112 is out in round one. The band, which does not normally attend, attended."]),
        bisc("cy_bisc_f5", "BLOTTER. A beagle was reported on the back step of the Lantern with a paper plate. Staff deny feeding him.",
          "BLOTTER. A beagle is missing from Maple. Somebody has been feeding him out the back of a restaurant. Staff deny it."),
      ),
      ...N("Nothing about you anywhere in it. You check page two twice."),
    ],

    // ---- Act VI: the trucks, pie, the art room; Martin
    nw_c_6: issue("nw_c6",
      N("PIPE TRUCKS ON PLANT ROAD. The Harlan line contractor will run trucks through Arden between five and eight in the morning. The county says they'll be quiet."),
      P(["holiday:thanksgiving", "THE LANTERN IS OPEN THANKSGIVING. Sarah says pie at nine \"for anybody with nowhere to be, or somewhere they'd rather not.\" The kind of pie was not disclosed."],
        ["tn_art_vote", "ART ROOM STAYS. The board voted not to reallocate the east-wing art room. Item two took four minutes. A second-grader brought a sign."],
        [null, "PIE AT THE LANTERN. Sarah says the overnight counter puts out pie at nine \"for anybody with nowhere to be.\" The kind of pie was not disclosed."]),
      P(["cy_martin_died", [
        IF("cy_funeral_done", N(OBIT + " Services were held at St. Brigid's."), N(OBIT + " Services at St. Brigid's.")),
        W(900),
        ...N("You fold the paper with his name on the outside and put it down."),
      ]],
      ["cy_bisc_f6", "BLOTTER. The Valley Motel reports a beagle asleep on the bed in Room 12. The guest asked if he could stay. Owner notified."],
      [null, "BLOTTER. A beagle is missing from Maple. The Valley Motel says it does not take pets and mostly means it."]),
    ),

    // ---- Act VII: the morning of the flight
    nw_c_7: issue("nw_c7",
      N("FIRST WATER THROUGH THE HARLAN LINE. The contractor reports no surprises. A man from the county stood next to the pipe for a photograph."),
      P(["holiday:christmas", "LIGHTS ON MAIN. Up since the Friday after Thanksgiving. One bulb over the bakery is out. Volunteers are aware."],
        ["season:autumn,winter", "COAT DRIVE ends this week. St. Brigid's hall, any size, any condition, \"even Gil's.\""],
        ["season:spring", "SPRING CLEANUP. The county truck takes anything but tires, paint and the Szabo fence."],
        [null, "SUMMER READING. Mrs. Teague reports eleven children signed up, and one adult, who asked not to be named."]),
      N("BLOTTER. A caller on Walnut reports the mail carrier is early. Caller was advised this is not a crime."),
    ),
  });
  // the paper on the porch on Thursdays (on the front step, mercer_out: it shares the tile with step events only, and
  // the Act V investigators stand either side of it), and on the kitchen table the rest of the week
  if (G.maps.arden) {
    const mo = (G.maps.arden.markers || {}).mercer_out || [7, 33];
    if ((G.maps.arden.events || []).some((e) => e.on === "act" && e.x === mo[0] && e.y === mo[1])) throw new Error("88_town: the Mercer step has an act event");
    G.maps.arden.events.push({ x: mo[0], y: mo[1], on: "act", script: "nw_porch", cond: "wd:thu&hour>=6", variant: "flavour; the rest of the week the paper is on the kitchen table (nw_table)" });
    addProps("arden", [{ x: mo[0], y: mo[1], t: "newspaper", cond: "wd:thu&hour>=6" }]);
  }
  const table = addEvent("mercer_house", { x: 9, y: 9, on: "act", script: "nw_table", cond: "!wd:thu|hour<6", variant: "flavour; Thursdays from 06:00 the paper is on the porch (nw_porch)" });
  if (table) addProps("mercer_house", [{ x: table.x, y: table.y, t: "newspaper", cond: "!wd:thu|hour<6" }]);

  // ===========================================================================
  // THE KITCHEN MACHINE
  // ===========================================================================
  Object.assign(G.scripts, {
    nw_machine: [
      ...N("The answering machine on the kitchen table, where the cord from the wall phone reaches. You press PLAY."),
      ...P(["act==1", [call("nw_m_1")]], ["act==2", [call("nw_m_2")]], ["act==3", [call("nw_m_3")]], ["act==4", [call("nw_m_4")]],
        ["act==5", [
          // L2: the saved ones on the first press, the new ones on the next
          IF("!nw_m3|!nw_m4", [...N("SAVED MESSAGES. Leah has kept the ones for you."), IF("!nw_m3", [call("nw_m_3")]), IF("!nw_m4", [call("nw_m_4")]), ...N("NEW MESSAGES. The light's still blinking.")],
            [call("nw_m_5"), ...N("END OF MESSAGES.")]),
        ]],
        ["act==6", [call("nw_m_6")]], [null, [call("nw_m_7")]]),
      IF("act==5", [], [...N("END OF MESSAGES.")]),
    ],
    nw_m_1: [
      ...msg("Leah", "Hey, it's me. I'm calling the house because your cell's in the, wherever you left it. Dana's keeping me after. There's chili in the fridge. Heat it up. ...You're going to eat it cold out of the pot. Okay. Bye."),
      ...msg("Evan", "Evan. Your thermos is in the gate hut. Again. It's got a smell now. I'm not touching it. ...Okay, that's all I had."),
    ],
    nw_m_2: [
      ...msg("Recording", "Hi, neighbor! Issue 4 means four hundred construction jobs and a new tax base for Arden County. On election day, vote yes on— "),
      ...N("The machine cuts it off. It only gives anybody a minute."),
      IF("quest:qar_art_room&!tn_art_meeting", [...msg("Dana", "Lee. It's Dana. You're on the agenda, item four. Don't read the agenda, it'll only make you mad. ...You're reading it right now. Okay. Love you. Call me.")]),
      IF("holiday:trickortreat", [...msg("Mrs. Albee", "Leah, Orion, it's Mrs. Albee, I'm calling the whole street. If Biscuit turns up at your door tonight, send him home. Don't give him anything. He knows exactly what he's doing.")]),
    ],
    nw_m_3: [
      ...msg("Recording", "This is the Arden County Board of Elections. A public hearing on Issue 4 will be held at the county courthouse in Harlan. Comments are limited to three minutes per speaker. Thank you."),
      ...msg("Cal", "Orion. Cal. Is a multimeter a carry-on thing or a checked thing? ...I'm bringing it either way. Also the Navy Yard, they've got a case on the second floor, it's... I'll tell you on the plane. I'll try not to tell you on the plane."),
      set("nw_m3"),
    ],
    nw_m_4: [
      ...msg("Recording", "This is a paid message from Save Harlan Lake. Issue 4 signs away our water for forty years. Forty. Years. Vote no on— "),
      ...msg("Evan", "It's Evan. Josie wants to know if Rome has volcanoes. I said ask Orion, so it's your problem now. ...It does, right? Not in Rome. Near Rome. Okay. I'll tell her near Rome."),
      set("nw_m4"),
    ],
    nw_m_5: [
      ...msg("Man", "Yeah, hi, is this the guy? From the video? You're asking the wrong questions. I can tell you the right ones. Call me back, it's long. ...You don't have my number. Okay. I'll call back."),
      IF("!cc_count_done", [...msg("Recording", "This is Arden County Works. Issue 4 passed. Now a handful of people want to count it all over again. Tell them— ")]),
      IF("quest:qco_dale", [...msg("Dale", "Is this Night Line? ...No. That's a beep. Sorry. It's Dale. I've got you on the fridge right under Marty. Wrong line. Night.")]),
    ],
    nw_m_6: [
      ...msg("Recording", "Arden County Works thanks you for supporting Issue 4. Construction on the Harlan line has begun. For questions about truck traffic, press— "),
      ...P(["holiday:thanksgiving", msg("Dana", "Orion, it's Dana. Thursday, two o'clock. Leah's bringing the sweet potatoes, so I'm making backup sweet potatoes. Bring the folding chairs from your garage. Not the green one.")],
        [null, msg("Dana", "Orion. Dana. Dinner Sunday, two o'clock, you're coming. Leah said you might be busy. I said I'd call. I'm calling. Bring the chairs from your garage. Not the green one.")]),
      IF("holiday:thanksgiving&weather:snow,sleet,blizzard", [...msg("Mrs. Hale", "Orion, it's Dolores Hale. It's snowing. Gene would have been unbearable. ...I just wanted to tell somebody. All right. Goodbye.")]),
    ],
    nw_m_7: [
      ...msg("Recording", "This is Harlan Family Dental with a reminder for Orion Mercer. You are overdue for a cleaning. Please call to schedule."),
    ],
  });
  // on the counter end by the fridge (the table's four tiles all have events, and a free-tile search put it on the floor)
  addEventFirst("mercer_house", { x: 6, y: 7, on: "act", script: "nw_machine" });
  addProps("mercer_house", [{ x: 6, y: 7, t: "machine", nudge: [0, -5] }]);

  // ===========================================================================
  // ST. BRIGID'S BULLETIN and THE MERCER GREEN BOARD (the old text first, then this week's)
  // ===========================================================================
  Object.assign(G.scripts, {
    nw_bulletin: [
      call("ch_bulletin"),
      ...P(["act==1", "Beside it, this week's sheet. Masses Saturday at five, Sunday at nine and eleven. PRAYER LIST: Ed Brandt's knee."],
        ["act==2", "Beside it, this week's sheet. HARVEST SUPPER in the hall after the five o'clock, bring a dish. Mrs. Lisowski asks whoever borrowed the good urn to bring it back."],
        ["act==3", "Beside it, this week's sheet. PRAYER LIST: Ed Brandt's knee, and those traveling."],
        ["act==4", "Beside it, this week's sheet. BAKE SALE after both Masses, for the hall roof. The hall roof thanks you."],
        ["act==5", "Beside it, this week's sheet. ADULT FORMATION continues Wednesdays at seven. All welcome. The youth group's science fair bake sale: Tyler has the cash box. Count your change."],
        ["act==6&kl_chairs_done", "Beside it, this week's sheet. ADULT FORMATION has moved to the hall. Father Kline bought five chairs. Please don't ask him what they cost."],
        ["act==6", "Beside it, this week's sheet. ADULT FORMATION has moved to the hall, for the room."],
        ["holiday:christmas", "Beside it, this week's sheet. CHRISTMAS EVE: carols at nine-thirty, Mass at ten. The doors open at nine."],
        [null, "Beside it, this week's sheet. The hall furnace has been fixed. The hall furnace has been fixed before."]),
      IF("act==6&holiday:thanksgiving", [...N("At the bottom: THANKSGIVING MASS, 9 A.M.")]),
      IF("act>=6&cy_martin_died", [...N("And under the prayer list, typed in by itself: Martin Keene.")]),
    ],
    nw_board: [
      call("ar_park_board"),
      ...P(["count:cy_bisc>=5", "Mrs. Albee's flyer: LOST: BEAGLE. ANSWERS TO NOTHING. Under it, FOUND, five times, in five different pens."],
        ["count:cy_bisc>=4", "Mrs. Albee's flyer: LOST: BEAGLE. ANSWERS TO NOTHING. Under it, FOUND, four times, in four different pens."],
        ["count:cy_bisc>=3", "Mrs. Albee's flyer: LOST: BEAGLE. ANSWERS TO NOTHING. Under it, FOUND, three times, in three different pens."],
        ["count:cy_bisc>=2", "Mrs. Albee's flyer: LOST: BEAGLE. ANSWERS TO NOTHING. Under it, FOUND, twice, in two different pens."],
        ["count:cy_bisc>=1", "Mrs. Albee's flyer: LOST: BEAGLE. ANSWERS TO NOTHING. Under it, in somebody's pen: FOUND."],
        [null, "Mrs. Albee's flyer: LOST: BEAGLE. ANSWERS TO NOTHING. A phone number. No reward is offered."]),
      ...P(["holiday:halloween", "A flyer in orange marker: MAPLE & OAK, OCT 31, 5 TO 9. PORCH LIGHT ON MEANS YES."],
        ["holiday:thanksgiving", "MAIN STREET LIGHTS. VOLUNTEERS FRIDAY. BRING A LADDER. BRING SOMEBODY TO HOLD IT."],
        ["holiday:christmas", "TREES at the Savings & Loan lot. Cash only. Proceeds to the Boosters."],
        ["act>=2&act<=3", "ISSUE 4 DEBATE, Arden Public Library. One microphone. Bring questions, not signs."],
        ["season:winter", "SNOW SHOVEL BRIGADE. Arden High seniors will shovel any walk on Maple for five dollars, free for Mrs. Hale."],
        ["season:spring", "LITTLE LEAGUE SIGN-UPS at the Mart counter. Gloves not provided."],
        ["season:summer", "REC SOFTBALL: the Lantern against Arden Service, Thursdays at six. It's a park. Act like it."],
        [null, "LEAF PICKUP. The county truck does Maple last. It has always done Maple last."]),
    ],
  });
  addEventFirst("church", { x: 16, y: 10, on: "act", script: "nw_bulletin" });
  addEventFirst("arden", { x: 42, y: 23, on: "act", script: "nw_board" });

  // ===========================================================================
  // L19: one lawn, two signs (the Szabo line, Acts II-V, until the recount)
  // ===========================================================================
  const SIGNS = "act>=2&act<=5&!cc_count_done";
  Object.assign(G.scripts, {
    nw_signs: [
      ...N("Two yard signs on the Szabo line, nine inches apart. YES ON 4 faces Laszlo's door. NO ON 4 faces Andy's."),
      IF("here:laszlo&here:andy", [
        say("Laszlo", "Jobs."),
        say("Andy", "Water."),
        say("Laszlo", "Forty years of jobs."),
        say("Andy", "Forty years of water. It's in the contract. I read the contract."),
        say("Laszlo", "He reads contracts."),
        ...N("Both signs lean a little toward the line. Neither of them has touched the other one's."),
      ], [...N("Somebody has run a tape measure between the two stakes and left it there. Nine inches.")]),
    ],
  });
  const signEv = addEvent("arden", { x: 49, y: 23, on: "act", script: "nw_signs", cond: SIGNS });

  // ===========================================================================
  // The Lantern's L (I-V checking itself; VI, L20: fixed; VII: checking again)
  // ===========================================================================
  Object.assign(G.scripts, {
    nw_lsign: [
      ...P(["act<=5", [...N("The neon L on the Lantern's sign checks itself: on, a stutter, a dead beat, on."),
        IF("act==1", [...N("A loose ground, by the look of it. It isn't your sign.")])]],
      ["act==6&nw_L_fixed", "The L on the Lantern's sign. It just stays on now."],
      ["act==6", [call("nw_lfix")]],
      ["nw_L_fixed", "The L is checking itself again. Somebody has taken the ground wire back out from under its screw and laid it on top, carefully."],
      [null, "The neon L on the Lantern's sign checks itself: on, a stutter, a dead beat, on."]),
    ],
    nw_lfix: [
      ...N("The neon L on the Lantern's sign checks itself: on, a stutter, a dead beat, on. The transformer box is under it, held shut with a twist tie."),
      ["choice", null, [
        ["Fix it", [
          ...N("Inside, the ground wire is resting on its screw instead of under it. It's been that way long enough to leave a clean mark on the brass."),
          ...N("You back the screw out, put the wire under it and run it down tight. The L comes on and stays on."),
          IF("hour>=20|hour<10", [
            ["spawn", "nw_sarah", "sarah", 13, 19, "left", { gesture: "hold:cup" }],
            ...N("Sarah is in the doorway with the coffee pot."),
            say("Sarah", "Huh."),
            say("Orion", "Ground wire."),
            say("Sarah", "Huh."),
            ...N("She looks at it a while, then goes back in."),
          ]),
          set("nw_L_fixed"),
        ]],
        ["Leave it", []],
      ]],
    ],
  });
  addEvent("arden", { x: 12, y: 18, on: "act", script: "nw_lsign" });
  addProps("arden", [{ x: 12, y: 17, t: "neon_L", cond: "!nw_L_fixed|act>=7" }]);
  G.barks.nw_sarah_L = { who: "sarah", map: "lantern", act: 7, cond: "nw_L_fixed", seq: true, once: true, lines: ["Put the L back.", "I liked it checking."] };

  // ===========================================================================
  // The data center: pipe trucks on Plant Road (VI, early), Evan (VII)
  // ===========================================================================
  Object.assign(G.scripts, {
    nw_trucker: [
      ...N("A flagman in a hi-vis vest at the corner of Plant Road, a STOP/SLOW paddle under one arm, eating a gas-station egg sandwich with his whole attention."),
      say("Flagman", "Harlan line. Pipe trucks come through at five so they're gone before the school buses."),
      say("Flagman", "Two counties of pipe. You'd think they'd build it closer to the water."),
    ],
    nw_ladder: [
      ...N("A man on a stepladder under the bakery's eave, a coil of bulbs over one shoulder."),
      say("Man on a ladder", "Merchants' Association. That's me and the bakery."),
      say("Man on a ladder", "You don't have to hold it. You can just stand there like you're holding it. It helps with the bakery."),
    ],
  });
  addNpc("arden", { id: "nw_trucker", x: 30, y: 13, look: "trucker", dir: "down", talk: "nw_trucker", cond: "act==6", hour: "5-8" });
  addNpc("arden", { id: "nw_ladder", x: 46, y: 19, look: "man2", dir: "up", talk: "nw_ladder", holiday: "thanksgiving", wd: "fri,sat", hour: "9-16" });
  G.barks.nw_evan_hum = { who: "evan", map: "arden", act: 7, seq: true, lines: ["They turned on the Harlan line.", "It hums. Like everything."] };

  // ===========================================================================
  // Drawing (browser only): the two yard signs, the steady L, the Main Street lights
  // ===========================================================================
  const flag = (X, f) => !!(X.S && X.S.flags && X.S.flags[f]);
  const steadyL = (X) => X.S && X.S.act === 6 && flag(X, "nw_L_fixed");
  function lightsUp() {
    const L = G.life; if (!L || !L.holidayNow) return false;
    if (L.holidayNow("nw_lights")) return true;
    return L.holidayNow("thanksgiving") && [5, 6, 0].includes(L.homeClock().dow);
  }
  // eaves that carry bulbs: the bottom roof row over a wall row (Main Street's north side; the third house on Maple)
  let eaves = null;
  function eaveTiles() {
    if (eaves) return eaves; eaves = []; const m = G.maps.arden; if (!m) return eaves;
    const row = (y, x0, x1) => { for (let x = x0; x <= x1; x++) if (m.tiles[y][x] === "R" && /[#W]/.test(m.tiles[y + 1][x])) eaves.push([x, y]); };
    row(16, 2, 61); row(30, 19, 24);
    return eaves;
  }
  // a yard sign: a stake and a little board; the letters are 3x5 pixels
  const FONT = { Y: ["101", "101", "010", "010", "010"], E: ["111", "100", "110", "100", "111"], S: ["111", "100", "111", "001", "111"], N: ["101", "111", "111", "111", "101"], O: ["111", "101", "101", "101", "111"] };
  function sign(g, x, y, word, bg) {
    g.fillStyle = "#5a4028"; g.fillRect(x + 3, y + 7, 1, 6);
    g.fillStyle = "#1e1e24"; g.fillRect(x - 1, y - 1, word.length * 4 + 3, 9);
    g.fillStyle = bg; g.fillRect(x, y, word.length * 4 + 1, 7);
    g.fillStyle = "#f4f0e2";
    [...word].forEach((ch, i) => FONT[ch].forEach((r, j) => [...r].forEach((b, k) => { if (b === "1") g.fillRect(x + 1 + i * 4 + k, y + 1 + j, 1, 1); })));
  }
  on("draw:sprites", (X, spr, ox, oy) => {
    if (X.mapId !== "arden" || !X.g) return; const T = X.TS || 16, g = X.g;
    if (signEv && X.cond && X.cond(SIGNS)) spr.push({ y: signEv.y * T - 0.4, draw: () => { const sx = signEv.x * T - ox, sy = signEv.y * T - oy; sign(g, sx - 3, sy + 1, "YES", "#2a8a4a"); sign(g, sx + 11, sy + 2, "NO", "#c8701a"); /* not party colours */ } });
    const GF = window.GFX;
    if (steadyL(X) && GF && GF.propCanvas) spr.push({ y: 17 * T - 0.5, draw: () => g.drawImage(GF.propCanvas("neon_L", 0), 12 * T - ox, 17 * T - oy) });
  });
  on("draw:ground", (X, ox, oy) => {
    if (X.mapId !== "arden" || !X.g || !lightsUp()) return; const GF = window.GFX; if (!GF || !GF.eaveLights) return; const T = X.TS || 16;
    for (const [x, y] of eaveTiles()) X.g.drawImage(GF.eaveLights(0, false), x * T - ox, y * T - oy);
  });
  on("draw:light", (X, ox, oy, tod) => {
    if (X.mapId !== "arden" || !X.g) return; const GF = window.GFX; if (!GF) return;
    if (tod !== "night" && tod !== "dusk") return; const T = X.TS || 16, g = X.g, f = Math.floor((X.frame || 0) / 20);
    if (steadyL(X) && GF.propGlow) {
      const gl = GF.propGlow("neon_L", 0), lit = GF.propLit("neon_L", 0), sx = 12 * T - ox, sy = 17 * T - oy;
      if (gl) { g.globalCompositeOperation = "lighter"; g.drawImage(gl, sx + (gl.ox | 0), sy + (gl.oy | 0)); g.globalCompositeOperation = "source-over"; }
      if (lit) g.drawImage(lit, sx + (lit.ox | 0), sy + (lit.oy | 0));
    }
    if (lightsUp() && GF.eaveLights) {
      for (const [x, y] of eaveTiles()) { const sx = x * T - ox, sy = y * T - oy; if (sx < -16 || sy < -24 || sx > X.W + 16 || sy > X.H + 16) continue; g.drawImage(GF.eaveLights(f + x, true), sx, sy); }
      g.globalCompositeOperation = "lighter";
      for (const [x, y] of eaveTiles()) { const sx = x * T - ox, sy = y * T - oy; if (sx < -16 || sy < -24 || sx > X.W + 16 || sy > X.H + 16) continue; g.drawImage(GF.eaveGlow(f + x), sx, sy); }
      g.globalCompositeOperation = "source-over";
    }
  });
})(window.GAME);

// ORION Retro, weak-spot pass N: night hours and leads (content/x/92_nights.js). Prefix nt_.
// Brief: Design/WEAK-SPOTS.md "N". Report: Design/audit/W-N.md.
//
// 1. NIGHT PEOPLE in the thin hours (R3: Washington 00-05, Rome 03-07; also Amman before dawn and the ship's galley).
//    Real jobs, real hours, local time where the map is:
//      Washington  Wendell, the hotel's night auditor (dc_hotel, nights that start Sun-Thu, 23:00-07:00)
//                  Abebe, an airport cab (dc_hotel lobby 04-05, the curb on dc_city 05-07)
//                  Odell, a Metro track inspector (dc_city by the Metro pylon, only while Metrorail is shut:
//                    Mon-Fri 01-05, Sat-Sun 03-06; trains run to 02:00 on Friday and Saturday nights)
//                  Officer Haynes, US Park Police (dw_mall, 22-06)
//                  Vic, ice for the fish-market barges (sw_pier, Mon-Sat 05-08)
//      Rome        Nando, a pasticceria's back door on the Campo (rv_campo 01-06, not Monday mornings, shut 8-24 Aug)
//                  Pia, the newsstand by the fountain (rome_city, Mon-Sat 05-13, Sun 06-13)
//      Amman       Yousef, the bread window (lev_site 04-11)
//      The ship    Ines, the night cook (ss_galley, Act VII, 01-05)
//    Two small-hours threads, not quests (nothing to complete, so nothing needs a daytime variant):
//      the desk at 04:00 (Wendell asks Orion to hold it while he brings in the papers) and the cab for 412 (Wendell and
//      Abebe, 04:00, once), plus Nando's back door (a warm cornetto, once).
// 2. LEADS. G.leads[id] = { text, quest, cond }; ["lead", id] records one (agent F builds the command and the Journal page).
//    Each speaker below gets one new lead per conversation (nt_lw_<speaker>), only while the quest can start and hasn't.
//    The night people above carry the Washington, Rome, Levant and ship leads; the Arden ones are appended to the
//    14_people.js talk scripts (also N's file), before their shop if they open one.
// 3. WHEN. G.quests[id].when (key-add only) on every quest whose start or finish waits on the hour, weekday, season,
//    weather or moon. Each string was written from the quest's own conds and the schedules it reads (W-N.md lists them).
// FLAGS set here: nt_* only, read only here.
(function () {
  "use strict";
  const G = window.GAME;
  if (!G) return;
  for (const k of ["maps", "scripts", "items", "shops", "looks", "quests", "portraits", "people", "barks"]) G[k] = G[k] || {};
  G.leads = G.leads || {};
  G.calendar = G.calendar || {};
  G.calendar.holidays = G.calendar.holidays || {};
  // Nando's August: the pasticceria closes for the middle of the month, like half of Rome
  G.calendar.holidays.nt_forno_shut = { local: true, from: "08-08", to: "08-24" };

  // ---- the bible's helpers (§9.0)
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
  const at = (mapId, x, y) => (G.maps[mapId] ? spot(mapId, x, y) : [x, y]);

  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const set = (f) => ["set", f];
  const call = (id) => ["call", id];

  // ======================================================================== looks and portraits
  Object.assign(G.looks, {
    nt_wendell: { hair: "#2a2320", skin: "#7a4e34", shirt: "#e8e4da", pants: "#2a2a34", style: "short", acc: ["glasses"] },
    nt_abebe: { hair: "#1a1410", skin: "#6a4430", shirt: "#3a4a5a", pants: "#2a2a2a", style: "cap" },
    nt_odell: { hair: "#3a2a20", skin: "#8a5a3e", shirt: "#e07a20", pants: "#2a3040", style: "cap" },
    nt_haynes: { hair: "#4a3a2a", skin: "#e8bb94", shirt: "#2f3f5f", pants: "#2a3040", style: "uniform" },
    nt_vic: { hair: "#8a8a86", skin: "#d9a982", shirt: "#c8c8c0", pants: "#2a3a2a", style: "cap", acc: ["apron"] },
    nt_nando: { hair: "#e8e4dc", skin: "#d8a880", shirt: "#f0ece4", pants: "#4a4a4a", style: "short", acc: ["apron"] },
    nt_pia: { hair: "#5a3a2a", skin: "#e8c0a0", shirt: "#7a3a3a", pants: "#2a2a34", style: "bun", acc: ["glasses"] },
    nt_yousef: { hair: "#2a1a10", skin: "#b8845e", shirt: "#e6ddc8", pants: "#3a3428", style: "short", acc: ["apron"] },
    nt_ines: { hair: "#1e1410", skin: "#c99572", shirt: "#e6e2d8", pants: "#3a3040", style: "bun", acc: ["apron"] },
  });
  Object.assign(G.portraits, { Wendell: "nt_wendell", Abebe: "nt_abebe", Odell: "nt_odell", "Officer Haynes": "nt_haynes", Vic: "nt_vic", Nando: "nt_nando", Pia: "nt_pia", Yousef: "nt_yousef", "Inés": "nt_ines" });
  G.shops.nt_forno = ["rome_cornetto"];

  // ======================================================================== people
  const WK = "mon,tue,wed,thu,fri";
  G.people.nt_wendell = { name: "Wendell", look: "nt_wendell", talk: "nt_wendell_talk", sched: [
    { wd: "sun,mon,tue,wed,thu", hour: "23-24", map: "dc_hotel", at: at("dc_hotel", 3, 7), face: "down", idle: "work" },
    { wd: WK, hour: "0-7", map: "dc_hotel", at: at("dc_hotel", 3, 7), face: "down", idle: "work" }, // five nights; Friday and Saturday are the weekend auditor's
  ] };
  G.people.nt_abebe = { name: "Abebe", look: "nt_abebe", talk: "nt_abebe_talk", sched: [
    { hour: "4-5", map: "dc_hotel", at: at("dc_hotel", 11, 10), face: "down" }, // inside the lobby door: the 4:45 for National
    { hour: "5-7", map: "dc_city", at: at("dc_city", 10, 5), face: "down" }, // the curb: the airport runs till the traffic
  ] };
  // Odell is down on the track only while Metrorail is shut (42_capital_more: Mon-Thu to 24:00, Fri-Sat to 02:00, opens 5 weekdays, 6 weekends)
  G.people.nt_odell = { name: "Odell", look: "nt_odell", talk: "nt_odell_talk", sched: [
    { wd: WK, hour: "1-5", map: "dc_city", at: at("dc_city", 4, 12), face: "left", idle: "phone" },
    { wd: "sat,sun", hour: "3-6", map: "dc_city", at: at("dc_city", 4, 12), face: "left", idle: "phone" },
  ] };
  G.people.nt_haynes = { name: "Officer Haynes", look: "nt_haynes", talk: "nt_haynes_talk", sched: [
    { hour: "22-6", map: "dw_mall", at: at("dw_mall", 40, 7), face: "down", idle: "look:left,right" },
  ] };
  G.people.nt_vic = { name: "Vic", look: "nt_vic", talk: "nt_vic_talk", sched: [
    { wd: "mon,tue,wed,thu,fri,sat", hour: "5-8", map: "sw_pier", at: at("sw_pier", 6, 7), face: "up", idle: "work" },
  ] };
  G.people.nt_nando = { name: "Nando", look: "nt_nando", talk: "nt_nando_talk", sched: [
    { wd: "tue,wed,thu,fri,sat,sun", holiday: "!nt_forno_shut", hour: "1-6", map: "rv_campo", at: at("rv_campo", 1, 4), face: "down", idle: "work" },
  ] };
  G.people.nt_pia = { name: "Pia", look: "nt_pia", talk: "nt_pia_talk", sched: [
    { wd: "mon,tue,wed,thu,fri,sat", hour: "5-13", map: "rome_city", at: at("rome_city", 18, 11), face: "down", idle: "work" },
    { wd: "sun", hour: "6-13", map: "rome_city", at: at("rome_city", 18, 11), face: "down", idle: "work" },
  ] };
  G.people.nt_yousef = { name: "Yousef", look: "nt_yousef", talk: "nt_yousef_talk", sched: [
    { hour: "4-11", map: "lev_site", at: at("lev_site", 24, 8), face: "down", idle: "work" },
  ] };
  G.people.nt_ines = { name: "Inés", look: "nt_ines", talk: "nt_ines_talk", sched: [
    { act: 7, hour: "1-5", map: "ss_galley", at: at("ss_galley", 15, 2), face: "up", idle: "work" },
  ] };
  // the light from Nando's propped door, while he's there (stage.js map lights: on at night while the cond holds)
  if (G.maps.rv_campo) { const [lx, ly] = G.people.nt_nando.sched[0].at; (G.maps.rv_campo.lights = G.maps.rv_campo.lights || []).push({ id: "nt_forno", x: lx, y: ly - 1, r: 44, color: "#ffcf8a", cond: "here:nt_nando" }); }

  // ======================================================================== leads
  // [lead id, quest, act/flag cond, the lines, the Journal text]
  const LEADS = {
    // ---- Arden (heard from the 14_people regulars)
    peg: [
      ["nt_ld_martin", "qco_benchmarks", "act>=2&act<=4&!cy_martin_died", [say("Peg", "Martin? Not on my shift, mostly. Six to ten in the morning, then he's back at eight at night for Sarah's pot. Sunday afternoons he holds Royce's rod at the river.")],
        "Martin Keene sits at the Lantern counter six to ten in the morning and from eight at night."],
      ["nt_ld_counter", "qar_night_counter", "act==5&investigators_done", [say("Peg", "Sarah? Eight at night to ten in the morning, on her own. If you want to know how she is, go in at three and ask. She'll tell you about the pie instead.")],
        "Sarah works the Lantern's night counter alone, eight at night to ten in the morning."],
      ["nt_ld_gil", "qcc_gallery", "act>=2&act<=4", [say("Peg", "Gil's in seven to ten and back at nine at night. In between he goes and stands at the light on Main with his arms folded.")],
        "Gil Navarro is on his Lantern stool seven to ten in the morning and nine to midnight."],
      ["nt_ld_szabo", "qco_fence_line", "act<5", [say("Peg", "The Szabos? On the bench by their fence at seven, back after lunch, two to five. Not if it's raining. They won't argue wet.")],
        "Laszlo and Andy Szabo sit by their fence seven to noon and two to five, when it's dry. Sunday mornings they're at Mass."],
    ],
    lonnie: [
      ["nt_ld_royce", "qco_old_chester", "act<=6", [say("Lonnie", "Royce comes through for a coffee at quarter to five and he's on the river by five. Weekdays he's off it by eight. Saturdays he stays till one.")],
        "Royce Wendt fishes the river at first light: weekdays five to eight, Saturdays five to one, and dry Tuesday and Thursday evenings."],
      ["nt_ld_marty", "qco_night_line", "act>=2&act<=3", [say("Lonnie", "Marty's at the station from eight. Night Line's live nine to five. I've got him on in here all night. After five it's a tape of the night before and he's gone home.")],
        "Night Line on WKRD 1340, Marty Vance, live nine at night till five in the morning. The radio at Arden Service gets it, and so does the one at home."],
      ["nt_ld_milk", "qmk_level", "act==2", [say("Lonnie", "The milk tanker goes through at four every other morning, out to the Ulrich place on the Harlan road. Hank's milking by five.")],
        "Hank Ulrich's dairy on the Harlan road milks at five in the morning and at half past four in the afternoon, half past two on Saturdays."],
    ],
    dwight: [
      ["nt_ld_hale", "qar_wreath", "act>=2", [say("Dwight", "Mrs. Hale's kitchen light is on at four. She's out walking by seven and on Maple till five, unless it's blowing.")],
        "Mrs. Hale walks Maple from seven till about five, unless it storms."],
      ["nt_ld_ruth", "qar_return_to_sender", "act>=2&act<=3", [say("Dwight", "Ruth starts Main Street at seven. I'm done by then. We wave. Hers is a federal wave.")],
        "Ruth the mail carrier walks Main Street Monday to Saturday from seven, done by three."],
      ["nt_ld_quinn", "qcb_course", "act==2", [say("Dwight", "There's a scout kid on the Green at seven with a compass and a map, walking in straight lines. School days she's gone by twenty to eight.")],
        "Quinn Becker practises with a compass on Mercer Green: weekdays at seven, after school, and Saturday mornings nine to noon."],
    ],
    ski: [
      ["nt_ld_tubes", "qx5_tubes", "act>=5&act<=6", [say("Deputy Kowalski", "Gil's at Main and Mill two to four, Monday to Saturday, if it's dry. Watching the light. Day shift says he points at the cruiser.")],
        "Gil watches the Main and Mill light two to four, Monday to Saturday, when it's dry."],
      ["nt_ld_neva", "qco_lookout", "act>=2&act<=6", [say("Deputy Kowalski", "Neva at the fire tower radios us when she sees lights. She's up at six. After eleven she's asleep and we leave her be.")],
        "Neva Stroud keeps the county fire tower. She's up at six in the morning and asleep by eleven at night."],
    ],
    theo: [
      ["nt_ld_okafor", "qco_hale_hall", "act>=2&act<=4", [say("Theo", "Hale Hall's attic? The facilities guy, Okafor, goes up there at nine every night. Freshmen say ghost. I say overtime.")],
        "Mr. Okafor, from facilities, is in the Hale Hall attic at nine every night."],
    ],
    rita: [
      ["nt_ld_lou", "qx5_coop", "act>=5&act<=6", [say("Rita", "Linda on my floor, her dad keeps the weather box on Oak Street. Since the hip he's on the porch seven to seven. He says it's doctor's orders. It's his orders.")],
        "Lou Novak keeps the weather station on Oak Street and sits on his porch seven in the morning to seven at night."],
    ],
    albee: [
      ["nt_ld_biscuit", "qco_biscuit", "act<=6", [say("Mrs. Albee", "Eight to noon I'm out calling him. Four to eight I'm out calling him again. In between I let him think he's won.")],
        "Mrs. Albee is out calling for Biscuit eight to noon and four to eight."],
    ],
    kline: [
      ["nt_ld_wed", "qar_wednesday", "act==2&!tn_wed_done", [say("Kline", "Wednesdays at seven we put four chairs out and plug in the urn. Come. Bring a question. I'll bring the psalm.")],
        "Father Kline holds the Wednesday thing at St. Brigid's, Wednesdays at seven in the evening."],
    ],
    // ---- Washington
    wendell: [
      ["nt_ld_ballroom", "qel_public", "act>=3&act<=4&party:elise", [say("Wendell", "Ballroom B? The symposium. Nine to twelve, one to five. The banquet crew flips the chairs at four in the morning and I sign for the coffee.")],
        "The symposium in the hotel's Ballroom B runs nine to noon and one to five. The afternoon is the public session."],
    ],
    abebe: [
      ["nt_ld_pw", "qpw_wall", "act==3", [say("Abebe", "Capitol Hill this year is all pop-ups. Two more floors on top of a house from 1890. Crews start at seven, Monday to Saturday. The neighbours stand at the gate with coffee and watch it like television.")],
        "On Capitol Hill a crew is building on top of a rowhouse, Monday to Saturday from seven. The woman next door is at her gate seven to 7:40 on workdays, till nine on Saturdays."],
    ],
    haynes: [
      ["nt_ld_arthur", "qdw_minute", "act>=3", [say("Officer Haynes", "There's a man with a card table and a sign about a minute. Seven sharp, so nobody gets his spot. I've never seen anybody want his spot.")],
        "Arthur keeps a folding table on the Mall, weekdays seven to six, Saturdays eight to four."],
      ["nt_ld_ruby", "qdw_white", "act>=3", [say("Officer Haynes", "School buses at the Monument by seven, weekdays. Gone by two. Saturdays it's families, ten to two.")],
        "A school group works the Mall by the Monument weekday mornings until two, Saturdays ten to two."],
    ],
    vic: [
      ["nt_ld_sloane", "qsw_slip", "act==3", [say("Vic", "B-9? The sailboat lady. Coffee on deck at six, gone by twenty past seven on workdays, back at half past five. Weekends she doesn't leave the boat.")],
        "Sloane Dunmore lives aboard a sailboat in the Washington Channel. Workdays she's aboard until 7:20 and from 5:30; weekends, most of the day."],
    ],
    // ---- Rome, Amman, the ship
    nando: [
      ["nt_ld_organ", "qog_nave", "act==4", [say("Nando", "The church across the square? The organist. Weeknights till half past two, one soft stop. Lunchtimes too, they tell me. At lunch I'm asleep.")],
        "Ercole Bruni practises the organ in the church on the Campo weeknights from nine till half past two, and through the lunch riposo."],
      ["nt_ld_supper", "qrv_supper", "act>=4&questdone:qrm_bindery", [say("Nando", "Franca sets up on the Campo at seven, Monday to Saturday. Gone by two. Her tomatoes go to the sisters. The sisters eat at noon and at seven, and they don't wait.")],
        "Agnese's convent eats at noon and at seven. Franca's stall on the Campo is there Monday to Saturday, seven to two."],
    ],
    pia: [
      ["nt_ld_catacomb", "qrv_copyists", "act>=4", [say("Pia", "The 118 to the catacombs? Ticket here. Nine to five, and closed Wednesdays. Every Wednesday somebody goes anyway, and comes back, and tells me.")],
        "The catacomb on the Appia, out on the 118 from the river walk, is open nine to five. Closed Wednesdays. The archive's copyists work down there."],
    ],
    yousef: [
      ["nt_ld_flock", "qlv_shepherd", "act>=4", [say("Yousef", "The shepherd brings them through at first light and counts them back in when it gets dark. Morning is when he talks. Evening he's counting.")],
        "The shepherd counts his flock out in the morning and back in at dusk. He talks in daylight."],
    ],
    ines: [
      ["nt_ld_cores", "qss_cores", "act==7", [say("Inés", "Wen? The core lab. She's down there after midnight. At five she comes up for the heel of the first loaf and goes to bed.")],
        "Wen, the ice-core scientist, is in the core lab afternoons, from seven in the evening, and after midnight."],
    ],
  };
  for (const [who, list] of Object.entries(LEADS)) {
    let chain = null; // one lead per conversation: the first that's due
    for (const [id, quest, cond, lines, text] of list.slice().reverse()) {
      G.leads[id] = { text, quest, cond }; // cond = the window the lead can still be acted on; the Journal drops it after
      const c = `!${id}_heard&!quest:${quest}${cond ? "&" + cond : ""}`;
      chain = [IF(c, [...lines, ["lead", id], set(id + "_heard")], chain || undefined)];
    }
    G.scripts["nt_lw_" + who] = chain;
  }
  // the Arden speakers' talk scripts live in 14_people.js (N's file): the lead goes last, before the shop or the door
  const tail = (sid, cmd) => {
    const s = G.scripts[sid]; if (!s) return;
    let i = s.length;
    if (i && s[i - 1][0] === "shop") i--;
    const door = s.findIndex((c) => c[0] === "sfx" && c[1] === "door");
    if (door >= 0) i = door;
    s.splice(i, 0, cmd);
  };
  tail("pp_peg_talk", call("nt_lw_peg"));
  tail("pp_lonnie_talk", call("nt_lw_lonnie"));
  tail("pp_dwight_talk", call("nt_lw_dwight"));
  tail("pp_ski_talk", call("nt_lw_ski"));
  tail("pp_theo_talk", call("nt_lw_theo"));
  tail("pp_rita_talk", call("nt_lw_rita"));
  tail("pp_albee_church", call("nt_lw_albee"));
  tail("pp_knock_church", call("nt_lw_kline"));

  // ======================================================================== scripts
  Object.assign(G.scripts, {
    // ---------------------------------------------------------------- Washington: the hotel at night
    nt_wendell_talk: [
      IF("!nt_wendell_met", [
        set("nt_wendell_met"),
        say("Wendell", "Wendell. Night audit. Eleven to seven, Sunday night through Thursday."),
        say("Wendell", "At two I close out the day. The system won't let it be tomorrow until I say so. Some nights I make it wait a minute."),
      ], [
        IF("hour==4&here:nt_abebe&!nt_mc_cab", [call("nt_mc_cab")], [
          IF("hour==4&!nt_desk", [call("nt_desk")], [
            IF("hour>=1&hour<3", [say("Wendell", "Close is running. Don't lean on anything with a cord.")], [
              IF("hour>=5&hour<7", [say("Wendell", "Day desk's in at seven. I hand her the keys and the list of who complained. It's the same list. I could print it in advance.")],
                [say("Wendell", "The bar closes at one. After that the lobby belongs to me, the vacuum and whoever can't sleep. Which are you?")]),
            ]),
          ]),
        ]),
      ]),
      call("nt_lw_wendell"),
    ],
    // 04:00, the lobby: the cab for 412 (once)
    nt_mc_cab: [
      set("nt_mc_cab"),
      say("Abebe", "Four forty-five. Room 412. National."),
      say("Wendell", "He won't come down."),
      say("Abebe", "He booked it."),
      say("Wendell", "He books it every morning. Eleven mornings. He has never once come down."),
      say("Abebe", "Then why do I come?"),
      say("Wendell", "Because one morning he will, and he'll have a plane."),
      ...N("Abebe goes back to his place inside the door. At eight minutes to five he nods to Wendell and goes out to the curb to wait for nobody."),
      say("Wendell", "Twelve."),
    ],
    // 04:00-04:59: hold the desk while he brings the papers in (once)
    nt_desk: [
      say("Wendell", "The papers are on the curb. After midnight it's two behind the desk. If I go out, the clerk's back here alone, and that's a write-up. If somebody stands here too, it's two."),
      ["choice", null, [
        ["Stand behind the desk", [
          set("nt_desk"),
          ...N("He goes out through the revolving door. You stand behind the front desk of a conference hotel at {time}, in a jacket that matches nothing."),
          ...N("Line three lights up on the house phone. The night clerk is on line one with somebody who wants to know when the pool opens."),
          say("Orion", "Front desk."),
          ...N("A man's voice, very awake: \"Do you have toothbrushes?\"",
            "Second drawer: toothbrushes, razors, sewing kits, a roll of antacids, and a phone charger with a label on it that says DO NOT GIVE AWAY."),
          say("Orion", "We do."),
          ...N("\"Could somebody bring one up? Six-oh-nine.\""),
          say("Orion", "Somebody will."),
          ["wait", 600],
          ...N("Wendell comes back with a bundle of papers under each arm, damp at the corners."),
          say("Wendell", "Anything?"),
          say("Orion", "Six-oh-nine wants a toothbrush."),
          say("Wendell", "Six-oh-nine wants a toothbrush every night. He's got a toothbrush."),
          ...N("He takes one out of the drawer and puts it in his shirt pocket for later."),
          say("Wendell", "Coffee's on the house. Don't tell the house."),
          ["give", "coffee", 1],
        ]],
        ["Not now", [say("Wendell", "Then the papers get wet. They usually do.")]],
      ]],
    ],
    nt_abebe_talk: [
      IF("!nt_abebe_met", [
        set("nt_abebe_met"),
        say("Abebe", "Abebe. Airport runs, four to seven. National for the six o'clocks. Dulles if somebody's in trouble."),
        say("Abebe", "At five in the morning everybody in my back seat is already on the phone. I hear everything. I forget it by Union Station."),
      ], [
        IF("hour<5", [say("Abebe", "Room 412. Four forty-five. He won't come. I wait anyway. It's on the meter.")],
          [say("Abebe", "Last one before the traffic. After seven, Constitution Avenue is a parking lot with flags.")]),
      ]),
      call("nt_lw_abebe"),
    ],
    // ---------------------------------------------------------------- Washington: the street, the Mall, the Channel
    nt_odell_talk: [
      IF("!nt_odell_met", [
        set("nt_odell_met"),
        ...N("A man in an orange vest by the Metro pylon, a hard hat under his arm, waiting on a radio."),
        say("Odell", "Odell. Track inspection. When the last train's gone and they kill the third rail, we walk it. Archives to L'Enfant tonight."),
        say("Odell", "Four hours, a flashlight and a hammer. Some nights I find a shoe. Never the pair."),
      ], [
        IF("wd:sat,sun", [say("Odell", "Weekends the trains run till two, so we go down at three. Same walk, less night to do it in.")], [
          IF("hour>=4", [say("Odell", "Up by half past four. Five o'clock the first train comes through, and it doesn't care who's still down there.")],
            [say("Odell", "Waiting on the call that the rail's dead. You don't go down on somebody's guess.")]),
        ]),
        IF("weather:snow,sleet", [say("Odell", "Snow's nothing down there. It's the escalators up here that freeze.")]),
      ]),
    ],
    nt_haynes_talk: [
      IF("!nt_haynes_met", [
        set("nt_haynes_met"),
        say("Officer Haynes", "Park Police. Haynes. The memorials are open all night, so somebody has to be awake at them."),
        say("Officer Haynes", "Lincoln gets the people who can't sleep. Jefferson gets the couples. The Monument's locked, and every night somebody asks me why."),
      ], [
        IF("weather:rain,storm,drizzle", [say("Officer Haynes", "Rain, and it's me and the ducks on the pool. The ducks have the better coat.")], [
          IF("hour>=5&hour<7", [say("Officer Haynes", "Joggers at six. Then a school bus at seven, and the day is somebody else's.")],
            [say("Officer Haynes", "Two in the morning the Mall is the quietest place in the city. Don't tell anybody.")]),
        ]),
      ]),
      call("nt_lw_haynes"),
    ],
    nt_vic_talk: [
      IF("!nt_vic_met", [
        set("nt_vic_met"),
        say("Vic", "Vic. Ice. Forty bags a barge before the buyers come at ten. Rockfish don't wait, and the health department doesn't either."),
      ], [
        IF("season:winter", [say("Vic", "Winter, you'd think the river would do my job for me. The inspector says it doesn't.")],
          [say("Vic", "Hose, ice, fish, hose. That's the morning.")]),
      ]),
      call("nt_lw_vic"),
    ],
    // ---------------------------------------------------------------- Rome: the back door, the newsstand
    nt_nando_talk: [
      IF("!nt_nando_met", [
        set("nt_nando_met"),
        ...N("In the corner of the Campo, a door with no sign is propped open on a crate. Inside, racks of cornetti to the ceiling and a man in a white cap with flour to the elbow."),
        say("Nando", "Not open. Officially I'm not open. Officially I'm a laboratory."),
        say("Nando", "The bars buy at five. Anybody awake before five buys from this door. Taxi drivers, nurses, students who lost track of the night. Americans."),
        ...N("He puts one in a paper bag and twists the corners without asking which kind. It's hot enough to hurt through the bag."),
        ["give", "rome_cornetto", 1],
      ], [
        IF("og_erc_loft&hour<3", [
          ...N("Across the square, very quietly, an organ on one soft stop. The same few bars, then the same few bars again."),
          say("Nando", "Half past two he stops, and I light the second oven. Like a clock. We've never met."),
        ], [
          IF("hour>=5", [say("Nando", "Five. The bars send a boy with a crate. After this they're the bars' cornetti, and they charge you for the chair.")],
            [say("Nando", "Plain, cream or apricot. Don't say chocolate. I have chocolate. Just don't say it like that.")]),
        ]),
      ]),
      ["shop", "nt_forno"],
      call("nt_lw_nando"),
    ],
    nt_pia_talk: [
      IF("!nt_pia_met", [
        set("nt_pia_met"),
        ...N("The newsstand by the fountain, its shutters half up. A woman is cutting the plastic bands on bundles of papers with a door key."),
        say("Pia", "Five o'clock the van throws them at me. Six o'clock the first man asks why the paper is late. It isn't late. He's early."),
        say("Pia", "Bus tickets, postcards, phone top-ups, the Pope's calendar. Not directions. Everybody wants directions."),
      ], [
        IF("hour<6", [say("Pia", "Not yet. I'm counting. If I lose count I start again, and then you wait longer.")],
          [say("Pia", "Corriere, Repubblica, Messaggero. Or the football paper, if you'd like to be sad properly.")]),
      ]),
      call("nt_lw_pia"),
    ],
    // ---------------------------------------------------------------- Amman: the bread window
    nt_yousef_talk: [
      IF("!nt_yousef_met", [
        set("nt_yousef_met"),
        ...N("A bakery window open onto the street. Inside, a conveyor oven, and a man feeding it rounds of dough, one every two seconds."),
        say("Yousef", "Since four. By seven the whole street has eaten my bread. Ask them my name."),
      ], [
        IF("hour<6", [say("Yousef", "This early it's me, the cats and the call to prayer. The cats are the worst customers.")],
          [say("Yousef", "One for walking and one for later. People buy one. Then they come back.")]),
      ]),
      call("nt_lw_yousef"),
    ],
    // ---------------------------------------------------------------- the ship: the galley at night
    nt_ines_talk: [
      IF("!nt_ines_met", [
        set("nt_ines_met"),
        say("Inés", "Inés. Night cook. Bread at four for breakfast at five. I sleep while the ship eats."),
        say("Inés", "In the Drake I bake with one hand and hold the oven door with the other. The bread comes out leaning. Nobody complains about leaning bread."),
      ], [say("Inés", "Midrats were at midnight. That was soup. This is bread. Don't mix them up in front of the cook.")]),
      call("nt_lw_ines"),
    ],
  });

  // ======================================================================== barks (near you, not to you)
  const b = (id, who, o, lines) => { G.barks["nt_" + id] = Object.assign({ who }, o, { lines }); };
  b("wendell", "nt_wendell", { map: "dc_hotel" }, ["Close runs at two. Then it's tomorrow.", "Six-oh-nine again. Toothbrush.", "Vacuum's on at three. Sorry in advance."]);
  b("abebe", "nt_abebe", { map: "dc_hotel" }, ["Four forty-five. National.", "He books it. He never comes."]);
  b("abebe_curb", "nt_abebe", { map: "dc_city" }, ["Last run before the traffic."]);
  b("odell", "nt_odell", { map: "dc_city" }, ["Rail's not dead yet. We wait.", "Archives to L'Enfant tonight."]);
  b("haynes", "nt_haynes", { map: "dw_mall" }, ["Memorials are open. I'm open.", "Monument's locked. Yes, all night."]);
  b("vic", "nt_vic", { map: "sw_pier" }, ["Ice, coming through.", "Mind the hose. The hose doesn't mind you."]);
  b("nando", "nt_nando", { map: "rv_campo" }, ["Not open. Come in.", "Second oven at half past two."]);
  b("pia", "nt_pia", { map: "rome_city" }, ["The van's late. The van is always late.", "Tickets, yes. Directions, no."]);
  b("yousef", "nt_yousef", { map: "lev_site" }, ["Bread. Hot. Mind your fingers.", "One every two seconds since four."]);
  b("ines", "nt_ines", { map: "ss_galley" }, ["Bread at four. Don't open the door.", "Leaning bread. Still bread."]);

  // ======================================================================== when (key-add only, on quests other files define)
  const WHEN = {
    // Arden: people who keep hours
    qar_art_room: "The board meets at Arden Elementary. Mrs. Dobbs walks you up on school days, seven to nine and two to four; in summer the lane's open.",
    qar_sit_still: "When Leah's home: evenings, weekends, school holidays.",
    qar_dana_says_hi: "Dana's house on Walnut is empty on school days, eight to four.",
    qar_science_fair: "The fair is at the elementary school on school days, before the bell or after the buses.",
    qar_cole_file: "Evan's on his step weekday evenings four to nine, weekends nine to nine.",
    qar_put_it_in_the_log: "Darlene works bench 05 nights, five in the evening to eight in the morning.",
    qar_night_counter: "Sarah has the Lantern counter eight at night to ten in the morning.",
    qar_wreath: "Mrs. Hale walks Maple seven to five, unless it storms. Sunday mornings she's at church.",
    qar_wednesday: "Wednesdays at seven in the evening, St. Brigid's. Father Kline will sit with you at other hours.",
    qar_browns: "Evan and Kline are at the Lantern noon to eleven; Saturdays Kline goes to the five o'clock Mass. In football season, Sunday afternoons are live.",
    qar_preacher_letter: "Brother Lyle's bench: Monday to Saturday, ten to four, dry days. Ruth's route: Monday to Saturday from seven.",
    qar_return_to_sender: "Ruth walks Main Street Monday to Saturday, seven to three.",
    qta_overdue: "The Arden library is open Tuesdays and Thursdays ten to six, Saturdays ten to two.",
    qrf_carrier: "The break room, weekdays seven to four. Dennis keeps days.",
    qx5_coop: "Lou's on his porch seven to seven. Tyler's home before the 7:50 bus and after three.",
    qx5_royce: "Royce: the Lantern weekdays eight to eleven and Sunday afternoons; the river weekdays five to eight, Saturdays five to one.",
    qx5_tubes: "Gil: the Lantern seven to ten and nine to midnight; the Main and Mill light two to four, Monday to Saturday, dry days.",
    qx6_cans: "Dwight: Arden Service from three, Maple at four, eggs at the Lantern five to seven. Or leave word at the counter.",
    qcb_course: "Quinn's on the Green weekdays seven till 7:40 and 3:30 to six, Saturdays nine to noon; summer weekdays seven to eleven.",
    qlh_brushes: "Leah's in her art room weekdays, seven to four. Mrs. Dobbs walks you up seven to nine and two to four; in summer the doors are propped.",
    qkl_water: "Easiest when it rains. Father Kline is at the parish house seven in the morning to ten at night.",
    qkl_letter: "Father Kline is in the parish kitchen six to nine in the morning or five to nine at night.",
    qtv_rome: "Bev's in her booth eight to three, except Sunday mornings.",
    qnr_crop: "The Courier's morgue on Main Street keeps no hours. Nadia has the key, so she has to be with you.",
    // the county and the college
    qco_retraction: "The student is on the quad from seven in the morning to eleven at night.",
    qco_hale_hall: "Mr. Okafor sets the pins in the Hale Hall attic at nine at night.",
    qco_benchmarks: "Martin's at the Lantern counter six to ten in the morning and eight at night till one.",
    qco_fence_line: "The Szabos sit by the fence seven to noon and two to five, dry days. Sunday mornings they're at Mass.",
    qco_night_line: "Marty hasn't left WKRD since the transmitter started dropping out. Any hour.",
    qco_old_chester: "Royce fishes at first light: weekdays five to eight, Saturdays five to one. Dry Tuesday and Thursday evenings, Friday nights.",
    qco_biscuit: "Mrs. Albee calls for Biscuit eight to noon and four to eight.",
    qco_lookout: "Neva's awake in the tower from six in the morning; she sleeps at eleven.",
    qcc_gallery: "Gil's at the Lantern seven to ten in the morning and nine to midnight.",
    qcc_issue4: "The courthouse in Harlan is open weekdays, eight to five.",
    qmk_level: "Hank's on the farm half past four in the morning to eight at night. Saturday evenings they're at Mass. Sundays eleven to two, knock at the house.",
    qel_public: "The symposium's afternoon session, one to five, Ballroom B.",
    // Washington
    qdw_minute: "Arthur's table is on the Mall weekdays seven to six (lunch on the square), Saturdays eight to four.",
    qdw_white: "Ruby's school group is on the Mall weekdays seven to two, Saturdays ten to two.",
    qpw_wall: "Audrey's home weekday mornings till ten, evenings from 5:30, weekends all day.",
    qsw_slip: "Sloane's aboard before 7:20 and after 5:30 on workdays, most of the day otherwise. The boat touches on spring lows, a day or two after new and full moon.",
    // Rome and the Levant
    qog_nave: "Ercole practises weekdays twelve to half past three and weeknights nine to half past two, Rome time. Away 10 to 20 August.",
    qrv_supper: "The convent eats at noon and at seven, Rome time. Franca's stall is on the Campo Monday to Saturday, seven to two.",
    qrv_copyists: "The catacomb is open nine to five, Rome time. Closed Wednesdays.",
    qlv_shepherd: "In daylight. He counts the flock out in the morning and in at dusk.",
    // the South
    qss_cores: "Wen's in the core lab one to five, seven to eleven at night, and after midnight.",
  };
  for (const [id, w] of Object.entries(WHEN)) if (G.quests[id] && G.quests[id].when == null) G.quests[id].when = w;
})();

// ORION Retro expansion, D2: people and barks (content/x/14_people.js). Prefix pp_.
// The town keeps the player's real hours (SPEC-V3). This file says who is where, when; who is asleep; which doors lock;
// what people say in passing; and a few things that only happen at three in the morning.
//
// WHAT'S HERE
//   1. Looks for the new people (pp_*).
//   2. G.people: schedules. Canon townspeople keep their canon ids (martin, sarah, gil...), as in EXPANSION §2.2, so
//      other packages can write here:gil. Invented people are pp_*. Story NPCs that ARE a person are listed in bodyOf.
//   3. GATES: the one overlay this file puts on other files' NPCs. A story NPC that is a scheduled person gets "&pp:<id>"
//      appended to its cond, so it shows only while that person's schedule puts them on its map. (Otherwise Martin sits
//      at the counter at 3 p.m. and is also fishing.) A few NPCs that never go anywhere get plain hours or a sleep window.
//      Rules: never touched if the NPC already keeps hours (another package owns it); a cond with "|" is rewritten only
//      when it still equals the text recorded here. The term pp:<person> is registered below (node-safe).
//   4. DOORS: `closed` hours put on existing warps and house-door events, again only where none is set.
//   5. Scripts: knocks, sleepers, the new people's talks, and five night conversations (pp_mc_*). None sets a flag
//      that any other file reads; every flag here is pp_*.
//   6. Barks (G.barks pp_*).
//   7. G.ppBar: the regulars of a bar that doesn't exist yet. R1: G.ppBar.attach(mapId, {bar, stool1, stool2, stool3, booth}).
//
// STORY SAFETY. Critical windows (coverage.js): Martin all day in act 2 until martin_memory; Brother Lyle in the park in
// act 5 until v_preacher; Evan on his step in act 5 until v_evan. Locked doors on the main path have a knock that lets
// Orion in (St. Brigid's: Kline; Arden Service: Lonnie). The Lantern and the Valley Motel never close.
// Flags read here that other files set: martin_memory, v_preacher, v_evan, cy_martin_hosp, cy_martin_died,
// cy_martin_closed, cy_dale_done, tn_darlene_named, tn_darlene_key, tn_booth3, tn_wed_done, tn_wreath_down,
// tn_lyle_reply, tn_hale3, questdone:qar_traffic_light, questdone:qco_fence_line, quest:qco_dale, tn_nc_live.
//
// Lazy part: GATES and DOORS reach NPCs and maps defined by files that load after this one (20_town, 30_county...).
// ensure() applies them at load, at the engine's boot hook, and (for the node tools) the first time any schedule here
// is read. It is idempotent and cheap once everything is found.
(function () {
  "use strict";
  const G = window.GAME;
  if (!G) return;
  G.people = G.people || {}; G.barks = G.barks || {}; G.looks = G.looks || {}; G.scripts = G.scripts || {};
  G.conds = G.conds || {}; G.condCheck = G.condCheck || {}; G.hooks = G.hooks || {};
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);

  const WK = "mon,tue,wed,thu,fri", SCHOOL = "autumn,winter,spring";
  const DRY = "!rain,storm,snow";

  // ======================================================================== 1. looks
  Object.assign(G.looks, {
    pp_peg: { hair: "#b5522e", skin: "#efc6a4", shirt: "#e6ddc8", pants: "#3a3040", style: "bun", acc: ["apron"] },
    pp_lonnie: { hair: "#8a8a86", skin: "#e2b48e", shirt: "#2f5a8a", pants: "#2a2a2a", style: "cap", acc: ["glasses"] },
    pp_rita: { hair: "#1e1410", skin: "#8a5a3e", shirt: "#3f5f9e", pants: "#3f5f9e", style: "bun" },
    pp_dwight: { hair: "#5a4a3a", skin: "#d8a880", shirt: "#5f6a3a", pants: "#3a3428", style: "coat" },
    pp_ski: { hair: "#3a2a1a", skin: "#e8bb94", shirt: "#7a6440", pants: "#3a3020", style: "uniform" },
    pp_theo: { hair: "#2a1a10", skin: "#a8724e", shirt: "#6a3a7a", pants: "#2e3448", style: "hood" },
    pp_mo: { hair: "#c9c2b0", skin: "#f0caa8", shirt: "#1f1f24", pants: "#2a2a2a", style: "bald" },
    pp_sweeper: { hair: "#4a4a4a", skin: "#d9a982", shirt: "#e07a20", pants: "#2a3a2a", style: "cap" },
    pp_jogger: { hair: "#e0c060", skin: "#f3d2b6", shirt: "#d03a4a", pants: "#202020", style: "short" },
  });
  // portraits for the people above: a speaker named "Peg", "Lonnie", "Dwight"... uses the pp_ look of the same name
  G.portraits = G.portraits || {};
  for (const id of Object.keys(G.looks)) { const m = /^pp_([a-z]+)$/.exec(id); if (m) { const nm = m[1][0].toUpperCase() + m[1].slice(1); if (!G.portraits[nm]) G.portraits[nm] = id; } }

  // ======================================================================== 2. people
  const SCHED = {};
  // a person whose schedule, when first read by a tool or the engine, makes sure the gates and doors are in place
  function person(id, def) {
    let sched = def.sched || [];
    delete def.sched;
    Object.defineProperty(def, "sched", { enumerable: true, configurable: true, get() { ensure(); return sched; }, set(v) { sched = v; } });
    SCHED[id] = () => sched;
    G.people[id] = def;
  }
  const lantern = (x, y, o) => Object.assign({ map: "lantern", at: [x, y], pose: "sit", face: "up" }, o || {});

  // ---- the Lantern
  person("sarah", { name: "Sarah", look: "sarah", talk: "ln_sarah", bodyOf: ["sarah", "cy_f_sarah"], sched: [
    { hour: "20-10", map: "lantern", at: [11, 1], idle: "work", face: "down" }, // the overnight counter since 2003
  ] });
  person("pp_peg", { name: "Peg", look: "pp_peg", talk: "pp_peg_talk", sched: [
    { hour: "10-20", map: "lantern", at: [11, 1], idle: "work", face: "down" },
  ] });
  person("martin", { name: "Martin", look: "martin", talk: "ln_martin", bodyOf: ["martin", "cy_martin", "cy_martin6", "cy_hmartin"], sched: [
    lantern(12, 3, { act: 2, cond: "!martin_memory" }), // the story needs him; he's there
    { act: 5, cond: "cy_martin_hosp&!cy_martin_died", map: "cy_hospital", at: [3, 3] },
    { cond: "!cy_martin_died", wd: "sun", hour: "13-17", weather: DRY, map: "cy_river", at: [13, 4], idle: "fish", face: "right", talk: "pp_martin_river" },
    lantern(12, 3, { cond: "!cy_martin_died", hour: "6-10" }),
    lantern(12, 3, { cond: "!cy_martin_died", hour: "20-1" }),
  ], critical: [{ act: 2, until: "martin_memory" }] });
  person("gil", { name: "Gil", look: "man1", talk: "pp_gil_talk", bodyOf: ["counter_man1", "tn_gil", "tn_gil_wed", "tn_nc_gil", "cy_f_gil"], sched: [
    { act: "2-", wd: "wed", hour: "19-21", map: "church", at: [14, 4], talk: "pp_gil_wed" },
    lantern(5, 3, { hour: "7-10", talk: "tn_gil" }),
    lantern(5, 3, { wd: "sun", hour: "13-17", talk: "tn_gil" }), // the Browns
    { wd: "mon,tue,wed,thu,fri,sat", hour: "14-16", weather: DRY, map: "arden", at: [26, 22], idle: "look:left,right", face: "right" },
    lantern(5, 3, { hour: "21-24", talk: "tn_gil" }), // the usual, at ten
  ] });
  person("royce", { name: "Royce", look: "man2", talk: "pp_royce_talk", bodyOf: ["counter_man2", "tn_royce", "cy_royce", "cy_f_royce"], sched: [
    { wd: "sun", hour: "9-11", map: "church", at: [11, 9], pose: "sit", face: "up" },
    lantern(8, 3, { wd: "sun", hour: "13-17", talk: "tn_royce" }),
    { wd: "sat", hour: "5-13", map: "cy_river", at: [12, 4], idle: "fish" },
    { wd: WK, hour: "5-8", map: "cy_river", at: [12, 4], idle: "fish" },
    lantern(8, 3, { wd: WK, hour: "8-11", talk: "tn_royce" }),
    { wd: "tue,thu", hour: "17-20", weather: DRY, map: "cy_river", at: [12, 4], idle: "fish" },
    { wd: "fri", hour: "21-24", weather: DRY, map: "cy_river", at: [12, 4], idle: "fish" }, // catfish bite after dark
  ] });
  person("bev", { name: "Bev", look: "woman2", talk: "ln_regular", bodyOf: ["diner_regular", "cy_f_bev"], sched: [
    { wd: "sun", hour: "9-11", map: "church", at: [10, 7], pose: "sit", face: "up", talk: "pp_bev_church" },
    { hour: "8-15", map: "lantern", at: [14, 5], pose: "sit", face: "left" },
  ] });

  // ---- Leah (acts II-IV; Act I, V, VI and VII are the story's own scenes and stay as they are)
  person("leah", { name: "Leah", look: "leah", talk: "mh_leah", bodyOf: ["leah", "tn_leah_m", "tn_leah_v"], sched: [
    { act: 2, cond: "has:meridian_name&!leah_out", map: "mercer_house", at: [4, 9] }, // the act ends at her table; she's home
    { act: "2-4", wd: WK, season: SCHOOL, holiday: "!thanksgiving,mk_break", hour: "8-16", map: "tn_school", at: [7, 2], idle: "work", face: "down", talk: "pp_leah_school" },
    { act: "2-4", cond: "!leah_out", map: "mercer_house", at: [4, 9] },
  ], critical: [{ act: 2, cond: "has:meridian_name&!leah_out" }] });

  // ---- Maple, Main and the Green
  person("hale", { name: "Mrs. Hale", look: "hale", talk: "ar_hale", bodyOf: ["hale", "tn_hale_wed", "cy_f_hale"], sched: [
    { wd: "sun", hour: "9-11", map: "church", at: [2, 7], pose: "sit", face: "up", talk: "pp_hale_church" },
    { act: "2-", wd: "wed", hour: "19-21", map: "church", at: [14, 3], talk: "pp_hale_church" },
    { hour: "7-17", weather: "!storm", map: "arden", at: [12, 32] }, // the walk, then the porch
  ] });
  person("ruth", { name: "Ruth", look: "mail", talk: "ar_mail", bodyOf: ["mailcarrier"], sched: [
    { wd: "mon,tue,wed,thu,fri,sat", hour: "7-15", map: "arden", at: [33, 22] }, // Main Street first, from seven, done by three
  ] });
  person("laszlo", { name: "Laszlo", look: "man3", talk: "pp_szabo_church", bodyOf: ["retiree1", "cy_laszlo"], sched: [
    { wd: "sun", hour: "9-11", map: "church", at: [3, 9], pose: "sit", face: "up" },
    { hour: "7-12", weather: DRY, map: "arden", at: [46, 23] }, // up with the birds; the fence is in their back yards
    { hour: "14-17", weather: DRY, map: "arden", at: [46, 23] },
  ] });
  person("andy", { name: "Andy", look: "martin", talk: "pp_szabo_church", bodyOf: ["retiree2", "cy_andy"], sched: [
    { wd: "sun", hour: "9-11", map: "church", at: [4, 9], pose: "sit", face: "up" },
    { hour: "7-12", weather: DRY, map: "arden", at: [47, 23] },
    { hour: "14-17", weather: DRY, map: "arden", at: [47, 23] },
  ] });
  person("lyle", { name: "Brother Lyle", look: "preacher", talk: "ar_preacher", bodyOf: ["preacher", "tn_lyle7"], sched: [
    { act: 5, cond: "!v_preacher|!tn_lyle_drafted", map: "arden", at: [41, 27] }, // the story sends Orion to him; he's always here ("I'm always here"), through the letter
    { act: 6, cond: "tn_letter_mailed&!tn_lyle_reply", map: "arden", at: [41, 27] }, // the letter's mailed: he waits on the bench for the reply, whatever the hour
    { act: "5-6", wd: "mon,tue,wed,thu,fri,sat", hour: "10-16", weather: "!rain,storm", map: "arden", at: [41, 27] },
    { act: 7, cond: "tn_lyle_reply", wd: "mon,tue,wed,thu,fri,sat", hour: "10-16", weather: "!rain,storm", map: "arden", at: [40, 26] },
  ], critical: [{ act: 5, until: "v_preacher" }] });
  person("pp_walker", { name: "Walker", look: "woman1", talk: "ar_walker", bodyOf: ["park_walker"], sched: [
    { hour: "7-9", weather: "!storm", map: "arden", at: [52, 25] },
    { hour: "17-19", weather: "!storm", map: "arden", at: [52, 25] },
  ] });
  const KIDHOURS = (x, y, act, bus) => [
    ...(bus ? [{ act, wd: WK, season: SCHOOL, hour: "7-9", map: "arden", at: [x, y] }] : []), // waiting on the bus
    ...(bus ? [{ act, wd: WK, season: "summer", hour: "7-9", map: "arden", at: [x, y] }] : []), // summer: waiting on the rec camp van
    { act, holiday: "trickortreat", hour: "17-21", map: "arden", at: [x, y] },
    { act, season: "summer", hour: "10-20", weather: "!rain,storm", map: "arden", at: [x, y] },
    { act, wd: "sat,sun", hour: "10-19", weather: "!rain,storm", map: "arden", at: [x, y] },
    { act, wd: WK, season: SCHOOL, hour: "15-19", weather: "!rain,storm", map: "arden", at: [x, y] },
  ];
  person("pp_parkkid", { name: "Kid", look: "kid", talk: "ar_kid", bodyOf: ["park_kid"], sched: KIDHOURS(37, 28) });
  person("kaylee", { name: "Kaylee", look: "tn_kaylee", talk: "tn_kaylee", bodyOf: ["tn_kaylee", "tn_kaylee_v"], sched: KIDHOURS(44, 26, "2-", true) });
  person("pp_ceilingkid", { name: "Kid", look: "kid", talk: "ar_kid_ceiling", bodyOf: ["kid_ceiling"], sched: KIDHOURS(39, 29, 6) });
  person("dobbs", { name: "Mrs. Dobbs", look: "tn_crossing", talk: "tn_crossing", bodyOf: ["tn_crossing"], sched: [
    { wd: WK, season: SCHOOL, hour: "7-9", map: "arden", at: [27, 17] },
    { wd: WK, season: SCHOOL, hour: "14-16", map: "arden", at: [27, 17] },
    { wd: "sun", hour: "9-11", map: "church", at: [10, 11], pose: "sit", face: "up", talk: "pp_dobbs_church" },
  ] });
  person("albee", { name: "Mrs. Albee", look: "cy_albee", talk: "cy_albee_talk", bodyOf: ["cy_albee", "cy_albee7"], sched: [
    { act: "1-6", wd: "sun", hour: "9-11", map: "church", at: [3, 11], pose: "sit", face: "up", talk: "pp_albee_church" },
    { act: "1-6", hour: "8-12", map: "arden", at: [30, 30] },
    { act: "1-6", hour: "16-20", map: "arden", at: [30, 30] }, // calling him in at dusk
  ] });
  person("pp_neighbor", { name: "Neighbor", look: "man2", talk: "ar_foundry", bodyOf: ["foundry_neighbor"], sched: [
    { act: "1-6", wd: "sat", hour: "9-12", map: "arden", at: [6, 12] },
    { act: "1-6", hour: "16-20", map: "arden", at: [6, 12] },
  ] });
  person("evan", { name: "Evan", look: "evan", talk: "ar_evan5", bodyOf: ["evan5"], sched: [
    { act: 5, cond: "!v_evan|!quest:qar_science_fair", map: "arden", at: [15, 11], pose: "sit", face: "down" }, // on the step, whatever the hour, until he's asked what he came out to ask
    { act: "5-", wd: "sat,sun", hour: "9-21", map: "arden", at: [15, 11], pose: "sit", face: "down" },
    { act: "5-", wd: WK, hour: "16-21", map: "arden", at: [15, 11], pose: "sit", face: "down" },
    { act: 1, map: "field_lab", at: [13, 7] }, // Act I: whatever shift the hour makes it (T0's SHIFT), he's at the lab
    { act: "2-4", wd: WK, hour: "7-16", map: "field_lab", at: [13, 7] }, // days, like Orion; nights he's at the Lantern dartboard (tn_evan_night)
  ], critical: [{ act: 5, until: "v_evan" }] });

  // ---- the plant, the radio, the county
  person("darlene", { name: "Darlene", look: "scientist", talk: "tn_darlene", bodyOf: ["tn_darlene", "tn_darlene_l", "lab_tech"], sched: [
    { act: "1-4", hour: "17-8", map: "field_lab", at: [17, 4], idle: "work", face: "down" }, // nights, 37 years (before she has a name she's the field lab's "Tech")
    lantern(16, 4, { act: "6-", cond: "tn_darlene_key", hour: "3-7", face: "up" }), // asleep by ten, awake at three
  ] });
  person("dennis", { name: "Dennis", look: "man3", talk: "tn_dennis", bodyOf: ["tn_dennis", "tn_dennis_l"], sched: [
    { act: "1-4", wd: WK, hour: "7-16", map: "tn_break_room", at: [8, 5] },
    lantern(17, 4, { act: 7, cond: "cy_b6_dennis&tn_dcoda_dennis", hour: "17-21" }),
  ] });
  person("marty", { name: "Marty", look: "cy_marty", talk: "cy_marty_talk", bodyOf: ["cy_marty"], sched: [
    { cond: "quest:qco_night_line&!questdone:qco_night_line", map: "cy_wkrd", at: [20, 2], idle: "work", face: "down" }, // sleeping on the studio couch till it's fixed
    { hour: "20-5", map: "cy_wkrd", at: [20, 2], idle: "work", face: "down" }, // in at eight; Night Line is live 21:00-04:59
    { wd: "sat", hour: "8-11", map: "cy_wkrd", at: [20, 2], idle: "work", face: "down" }, // Swap Shop
  ] });
  person("dale", { name: "Dale", look: "cy_dale", talk: "cy_dale_after", bodyOf: ["cy_dale12", "cy_dale12b", "cy_dfence"], sched: [
    { act: "6-", cond: "cy_dale_done", wd: "fri", hour: "19-23", map: "cy_fence", at: [8, 7], pose: "sit", face: "up", talk: "pp_dale_fence" },
    { map: "cy_room12", at: [6, 3], pose: "sit" },
  ] });
  person("okafor", { name: "Mr. Okafor", look: "cy_okafor", talk: "cy_okafor_talk", bodyOf: ["cy_okafor"], sched: [
    { hour: "20-22", map: "cy_hale_attic", at: [12, 6], idle: "work" }, // nine o'clock, the pins
    { hour: "22-24", map: "college", at: [15, 12], idle: "phone", face: "down", talk: "pp_okafor_lot" }, // eleven, Night Line
  ] });

  // ---- the night (new people)
  person("pp_lonnie", { name: "Lonnie", look: "pp_lonnie", talk: "pp_lonnie_talk", sched: [
    { hour: "21-7", map: "arden_service", at: [10, 4], idle: "work", face: "down" },
  ] });
  person("pp_rita", { name: "Rita", look: "pp_rita", talk: "pp_rita_talk", sched: [
    { wd: "tue,wed,thu,fri,sat", hour: "3-4", map: "arden_service", at: [12, 6], face: "up" }, // her three o'clock break
    lantern(6, 3, { wd: "tue,wed,thu,fri,sat", hour: "7-8" }), // off at seven: eggs, then bed
  ] });
  person("pp_dwight", { name: "Dwight", look: "pp_dwight", talk: "pp_dwight_talk", sched: [
    { hour: "3-4", map: "arden_service", at: [8, 6], idle: "work", face: "left" }, // rolling papers on the hood, inside if it's cold
    { hour: "4-5", map: "arden", at: [18, 33], idle: "pace:4" }, // Maple
    lantern(9, 3, { hour: "5-7" }),
  ] });
  person("pp_ski", { name: "Deputy Kowalski", look: "pp_ski", talk: "pp_ski_talk", sched: [
    { wd: "wed,thu,fri,sat", hour: "21-23", map: "arden", at: [40, 22], idle: "look:left,right", face: "left" },
    lantern(3, 3, { wd: "wed,thu,fri,sat", hour: "23-24" }),
    { wd: "thu,fri,sat,sun", hour: "0-1", map: "arden", at: [40, 22], idle: "look:left,right", face: "left" },
    lantern(3, 3, { wd: "thu,fri,sat,sun", hour: "1-3" }),
    { wd: "thu,fri,sat,sun", hour: "3-6", map: "arden", at: [40, 22], idle: "look:left,right", face: "left" },
  ] });
  person("pp_theo", { name: "Theo", look: "pp_theo", talk: "pp_theo_talk", sched: [
    { wd: "sun,mon,tue,wed,thu", hour: "22-24", map: "lantern", at: [2, 6], pose: "sit", face: "up" },
    { wd: "mon,tue,wed,thu,fri", hour: "0-3", map: "lantern", at: [2, 6], pose: "sit", face: "up" },
    { wd: WK, hour: "13-17", map: "college", at: [24, 10], idle: "read" },
  ] });
  person("pp_trucker", { name: "Trucker", look: "trucker", talk: "pp_trucker_talk", bodyOf: ["tn_nc_trucker"], sched: [
    { wd: "tue,fri", hour: "0-1", map: "arden_service", at: [14, 6], face: "up" },
    lantern(10, 3, { wd: "tue,fri", hour: "1-2" }),
  ] });

  // ---- abroad, lightly (local time where the map is)
  person("pp_sweeper", { name: "Sweeper", look: "pp_sweeper", talk: "pp_sweeper_talk", sched: [
    { hour: "4-7", map: "rome_city", at: [16, 10], idle: "pace:5" },
  ] });
  person("pp_jogger", { name: "Jogger", look: "pp_jogger", talk: "pp_jogger_talk", sched: [
    { wd: WK, hour: "5-7", map: "dc_city", at: [12, 12], idle: "pace:8" },
  ] });

  // ======================================================================== 3. gates on story NPCs
  // [map, npc id, { person } | { person, from, cond } | { hours } | { asleep, sleepTalk }]
  const GATES = [
    ["lantern", "sarah", { person: "sarah" }], ["lantern", "martin", { person: "martin" }],
    ["lantern", "cy_martin", { person: "martin" }], ["lantern", "cy_martin6", { person: "martin" }],
    ["lantern", "counter_man1", { person: "gil" }], ["lantern", "tn_gil", { person: "gil" }],
    ["lantern", "counter_man2", { person: "royce" }], ["lantern", "tn_royce", { person: "royce" }],
    ["lantern", "diner_regular", { person: "bev" }],
    ["lantern", "tn_darlene_l", { person: "darlene" }], ["lantern", "tn_dennis_l", { person: "dennis" }],
    ["mercer_house", "leah", { person: "leah" }],
    ["arden", "hale", { person: "hale" }], ["arden", "mailcarrier", { person: "ruth" }],
    ["arden", "retiree1", { person: "laszlo" }], ["arden", "retiree2", { person: "andy" }],
    ["arden", "cy_laszlo", { person: "laszlo" }], ["arden", "cy_andy", { person: "andy" }],
    ["arden", "preacher", { person: "lyle", from: "act==5|act==6", cond: "act>=5&act<=6&pp:lyle" }], ["arden", "tn_lyle7", { person: "lyle" }],
    ["arden", "park_walker", { person: "pp_walker" }], ["arden", "park_kid", { person: "pp_parkkid" }],
    ["arden", "tn_kaylee", { person: "kaylee" }], ["arden", "kid_ceiling", { person: "pp_ceilingkid" }],
    ["arden", "tn_crossing", { person: "dobbs" }], ["arden", "cy_albee", { person: "albee" }],
    ["arden", "foundry_neighbor", { person: "pp_neighbor" }], ["arden", "evan5", { person: "evan" }],
    ["field_lab", "tn_darlene", { person: "darlene" }], ["field_lab", "lab_tech", { person: "darlene" }], // the Tech IS Darlene, before she's named: nights
    ["field_lab", "evan", { person: "evan" }], ["tn_break_room", "tn_dennis", { person: "dennis" }],
    ["cy_river", "cy_royce", { person: "royce" }], ["cy_wkrd", "cy_marty", { person: "marty" }],
    ["cy_room12", "cy_dale12b", { person: "dale", asleep: { hour: "2-7" }, sleepTalk: "pp_dale_zzz" }],
    ["cy_hale_attic", "cy_okafor", { person: "okafor" }],
    ["cy_lookout", "cy_neva", { asleep: { hour: "23-6" }, sleepTalk: "pp_neva_zzz" }],
    ["valley_motel", "motel_clerk", { asleep: { hour: "1-5" }, sleepTalk: "pp_motel_bell" }],
    ["tn_evan_house", "tn_josie_in", { asleep: { hour: "21-7" }, sleepTalk: "pp_josie_zzz" }],
    ["arden_airport", "ap_traveler", { asleep: { hour: "0-5" }, sleepTalk: "pp_traveler_zzz" }],
    ["arden_airport", "ap_vendor", { hours: { hour: "5-22" } }],
    ["church", "parishioner", { hours: { hour: "7-20" } }],
    ["college", "student1", { hours: { hour: "8-24" } }], ["college", "student2", { hours: { wd: WK, hour: "9-18" } }],
    ["college", "cy_student_ret", { hours: { hour: "7-23" } }], ["college", "cy_store_clerk", { hours: { wd: WK, hour: "9-17" } }],
    ["tn_school", "tn_hollis", { hours: { wd: WK, hour: "14-23" } }],
    ["church", "tn_tyler", { hours: { hour: "15-22" } }], ["college", "cy_student_hh", { hours: { hour: "7-24" } }],
  ];
  const TIME_KEYS = ["when", "hour", "wd", "sun", "season", "holiday", "moon"];
  function applyGate([mapId, id, g]) {
    const m = G.maps && G.maps[mapId]; if (!m) return false;
    const d = (m.npcs || []).find((n) => n.id === id); if (!d) return false;
    if (d._pp) return true;
    d._pp = 1;
    if (TIME_KEYS.some((k) => d[k] != null)) return true; // another package already keeps this NPC's hours
    if (g.person) {
      if (g.from !== undefined) { if ((d.cond || "") === g.from) d.cond = g.cond; }
      else if (!d.cond) d.cond = "pp:" + g.person;
      else if (!String(d.cond).includes("|") && !String(d.cond).includes("pp:")) d.cond += "&pp:" + g.person;
    }
    if (g.hours) for (const k of TIME_KEYS) if (g.hours[k] != null) d[k] = g.hours[k];
    if (g.asleep && d.asleep == null) { d.asleep = g.asleep; if (g.sleepTalk && !d.sleepTalk) d.sleepTalk = g.sleepTalk; }
    return true;
  }

  // ======================================================================== 4. doors
  // [map, { to } (a warp) | { script } (an "act" event), closed]
  const DOORS = [
    ["arden", { to: "church" }, { hour: "22-6", knock: "pp_knock_church", prompt: "St. Brigid's is locked for the night. There's a light on in the rectory." }],
    ["arden", { to: "arden_service" }, { hour: "0-6", knock: "pp_knock_service", prompt: "Arden Service. The door's locked; the lights are on. NIGHT WINDOW, a sign says, with an arrow at the door." }],
    ["arden", { to: "arden_mart" }, { hour: "23-6", knock: "pp_knock_mart", prompt: "Arden Mart. OPEN 6 AM TO 11 PM. Somebody's inside with a clipboard." }],
    ["arden", { to: "arden_bakery" }, { cond: "wd:mon|hour>=14|hour<6", knock: "pp_knock_bakery", prompt: "Arden Bakery. OPEN TUESDAY TO SUNDAY, 6 TO 2." }],
    ["arden", { to: "arden_bank" }, { cond: "wd:sat,sun|hour<9|hour>=17", say: "ARDEN SAVINGS & LOAN. LOBBY MONDAY TO FRIDAY, 9 TO 5. Inside, one lamp is on over the vault. It's always on." }],
    ["college", { to: "college_library" }, { cond: "hour<7|hour>=21", say: "ARDEN COLLEGE LIBRARY. OPEN 7 AM TO 9 PM. Under it, in pen: THE DINER HAS A TERMINAL. WE KNOW." }],
    ["arden", { script: "ar_door_hale" }, { hour: "20-7", knock: "pp_knock_hale", prompt: "Mrs. Hale's porch light is off." }],
    ["arden", { script: "ar_door_house3" }, { hour: "0-24", knock: "pp_knock_pruitt", prompt: "The Pruitts' place. A dog inside knows you're here." }],
  ];
  function applyDoor([mapId, sel, closed]) {
    const m = G.maps && G.maps[mapId]; if (!m) return false;
    const t = sel.to ? (m.warps || []).find((w) => w.to === sel.to) : (m.events || []).find((e) => e.script === sel.script && (e.on || "act") === "act");
    if (!t) return false;
    if (t._pp) return true;
    t._pp = 1;
    if (t.closed == null) t.closed = closed;
    return true;
  }

  // ======================================================================== the pp: term and ensure()
  // pp:<person> is true while that person's schedule puts them on the map being asked about.
  G.conds.pp = (arg, S, X) => {
    const L = G.life, p = G.people[arg];
    if (!L || !L.resolve || !p) return true;
    const e = L.resolve(p, S, X);
    return !!e && e.map === (X ? X.MID : null);
  };
  G.condCheck.pp = (arg, where, E) => { if (!G.people[arg]) E(`${where}: pp:${arg} is not a person`); };
  const TOUCHED = [...new Set(GATES.map((g) => g[0]).concat(DOORS.map((d) => d[0])))];
  let lastSig = null, termAdded = false, FINAL = false;
  function ensure() {
    if (!termAdded && G.life && G.life.addTimeTerm) { G.life.addTimeTerm("pp"); termAdded = true; }
    if (FINAL) return;
    let s = "";
    for (const id of TOUCHED) { const m = G.maps && G.maps[id]; s += m ? (m.npcs || []).length + "." + (m.warps || []).length + "." + (m.events || []).length + "," : "-,"; }
    if (s === lastSig) return;
    lastSig = s;
    let all = true;
    for (const g of GATES) if (!applyGate(g)) all = false;
    for (const d of DOORS) if (!applyDoor(d)) all = false;
    return all;
  }
  G.ppEnsure = ensure;
  ensure();
  on("boot", () => { ensure(); lastSig = null; ensure(); FINAL = true; });

  // ======================================================================== 5. scripts
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const set = (f) => ["set", f];
  Object.assign(G.scripts, {
    // ---------------------------------------------------------------- knocks (doors by the hour)
    pp_knock_church: [
      ...N("You knock. A light goes on in the rectory, then over the side door. Father Kline, in a cardigan and slippers, with a paperback held shut on one finger."),
      IF("hour>=1&hour<5", [say("Kline", "It's {time}, Mr. Mercer. Either something's wrong or nothing is and you can't sleep. Which?")],
        [say("Kline", "We lock up at ten. The raccoons got into the hymnals once. Come in, come in.")]),
      ["sfx", "door"], ["warp", "church", "entry"],
      // he let you in, so he's inside: by the altar in his cardigan (the church's own Kline keeps daytime hours)
      ["spawn", "pp_kline_n", "kline", 7, 2, "down", { talk: "pp_kline_night" }],
    ],
    pp_kline_night: [IF("act>=2", [["call", "ch_kline"]], [say("Kline", "Take as long as you like. I'll be in the back with the boiler. It knocks too, but nobody lets it in.")])],
    pp_knock_service: [
      IF("here:pp_lonnie", [
        ...N("Through the glass, Lonnie looks up from a crossword, sees who it is, and leans on the buzzer without getting up."),
      ], [
        ...N("A light's on in the back. After a while the door buzzes, and nobody comes out to say why."),
      ]),
      ["sfx", "door"], ["warp", "arden_service", "entry"],
    ],
    pp_knock_mart: [
      ...N("The clerk looks up from the cigarette shelf and taps the hours on the door from inside, one number at a time."),
      say("Clerk", "Six. I've got a count that's off by one carton and I'm not leaving till it isn't."),
    ],
    pp_knock_bakery: [
      IF("hour>=3&hour<6&!wd:mon", [
        ...N("The front's dark. Around the side, the back door's propped on a flour sack, and the whole alley smells like the inside of a loaf."),
        say("Ray", "We open at six."),
        IF("!pp_ray_cruller", [
          say("Ray", "...Here. Yesterday's. They're fine."),
          ...N("He hands you a cruller in a square of wax paper and goes back to the dough without waiting to be thanked."),
          ["give", "sy_cruller", 1], set("pp_ray_cruller"),
        ], [say("Ray", "Same answer as last time. Six.")]),
      ], [
        IF("wd:mon", [...N("Dark. A card in the door in Kim's capitals: CLOSED MONDAYS. DAD NEEDS A DAY. Under it, smaller, in his: I DON'T.")],
          [...N("Dark. The case is empty and wiped down, and the chairs are up on the tables.")]),
      ]),
    ],
    pp_knock_hale: [
      IF("hour>=20&hour<22", [
        ...N("A lamp comes on in the hall. The door opens as far as the chain."),
        say("Mrs. Hale", "Orion? Is it Leah? Is she all right?"),
        say("Orion", "She's fine. I was just walking."),
        say("Mrs. Hale", "At this hour. Go home before you catch your death, and then I'd have to make a casserole."),
        ...N("The chain stays on until you're down the step."),
      ], [
        IF("hour>=22|hour<1", [...N("The house is dark. Through the door, very low, a radio: WKRD, Night Line. A caller is explaining something about a traffic light. Nobody comes to the door.")],
          [...N("The house is dark and quiet. You don't knock twice.")]),
      ]),
    ],
    pp_knock_pruitt: [
      ...N("The dog barks twice, then once more to be sure."),
      IF("act<=4&hour>=9&hour<17", [
        IF("tn_darlene_named", [
          ...N("Footsteps. The door opens four inches. Darlene Pruitt, in a bathrobe, at an hour that is the middle of her night."),
          say("Darlene", "Mercer. I work nights. Whatever it is, it'll be in the log."),
          ...N("The door closes. The dog gives you one more, for the record."),
        ], [...N("A woman's voice, from somewhere upstairs: \"Day sleeper! Go away!\" The dog agrees.")]),
      ], [
        IF("act<=4", [...N("Nobody comes. The car's gone. Whoever lives here works nights.")],
          [IF("act>=6&hour>=3&hour<8", [...N("The car's gone from the drive. Somebody in this house gets up very early.")],
            [...N("Nobody comes. The dog settles down on the other side of the door. You can hear it decide to.")])]),
      ]),
    ],

    // ---------------------------------------------------------------- sleepers
    pp_motel_bell: [
      ...N("The clerk is asleep in his chair, chin down, a little TV going behind him with the sound off. There's a bell on the counter."),
      ["choice", null, [
        ["Ring the bell", [...N("DING."), say("Motel Clerk", "—resting my eyes. Valley Motel."), ["call", "vm_clerk"]]],
        ["Let him sleep", []],
      ]],
    ],
    pp_neva_zzz: [
      ...N("Neva Stroud is asleep on the cot in the cab with her boots on and the binoculars on her chest. The logbook is open on the desk.",
        "Last line, in pencil: 22:50. OWL, NE. LOUD. She didn't get up to look at it. You can tell from the handwriting."),
    ],
    pp_dale_zzz: [
      ...N("Dale's asleep in the chair with the TV on and the sound off. The scanner on the dresser is telling nobody about a cow loose on Route 9."),
    ],
    pp_josie_zzz: [
      ...N("Josie's asleep on the couch under a volcano poster. Somebody has put a blanket over her and a glass of water on the floor, out of kicking range."),
    ],
    pp_traveler_zzz: [
      ...N("Asleep across three chairs with a backpack for a pillow. His boarding pass is tucked into his shoe, where nobody could take it without waking him."),
    ],

    // ---------------------------------------------------------------- the Lantern, days
    pp_peg_talk: [
      IF("!pp_peg_met", [
        set("pp_peg_met"),
        say("Peg", "Peg. Days. Sarah's got nights and I've got the rest, since 2003."),
        say("Peg", "She took nights when her boy went in the Navy. Said she wasn't sleeping anyway. I said fine, I sleep great. I sleep like a dropped tray."),
      ], [
        IF("hour<11", [say("Peg", "Breakfast till eleven. It's {time}. You've got time for eggs if you don't talk.")], [
          IF("hour<14", [say("Peg", "It's the soup or the special. The special is the soup with a sandwich next to it.")], [
            IF("hour<17", [say("Peg", "Three to five's dead. I refill the ketchups. Don't watch me do it.")],
              [say("Peg", "Sarah's in at eight. Anything I didn't finish, she'll mention. Nicely. Twice.")]),
          ]),
        ]),
      ]),
      ["shop", "ar_lantern"],
    ],

    // ---------------------------------------------------------------- people away from their usual tile
    pp_leah_school: [
      ...N("The art room. Twenty-two small chairs, a kiln that ticks as it cools, and Leah at the desk with a stack of self-portraits she's grading with a purple felt-tip."),
      IF("act==2", [say("Leah", "You can't be in here without a visitor badge. Dana will see you. Dana sees everything. ...Hi.")], [
        IF("act==3", [say("Leah", "Washington, and you came to my classroom first. I'm putting that on the fridge.")],
          [say("Leah", "Rome. You smell like airplane. Go home and shower, I've got fourth grade in ten minutes and they will notice.")]),
      ]),
    ],
    pp_gil_talk: [
      IF("cy_martin_died", [say("Gil", "Afternoon."), ...N("He goes back to watching the light. He doesn't say what it's doing.")], [
        IF("questdone:qar_traffic_light", [say("Gil", "Ninety-four seconds. I check it on Tuesdays. Still ninety-four. Still everybody.")], [
          IF("quest:qar_traffic_light", [say("Gil", "You're timing it? Then time it. Don't stand there agreeing with me.")],
            [say("Gil", "Watch the light. Watch it. ...There. Red. For nobody. For me.")]),
        ]),
      ]),
    ],
    pp_gil_wed: [
      IF("tn_wed_done", [say("Gil", "Week after week he says next week. I've got a list for next week. It's a long week.")],
        [say("Gil", "Wednesday thing. Coffee's free. Kline brings a psalm and I bring a list.")]),
    ],
    pp_royce_talk: [
      IF("wd:sun&hour<12", [say("Royce", "Father keeps it under an hour. Bev keeps the watch on him. Everybody in this pew knows the number.")],
        [say("Royce", "Mercer. I'm off duty from opinions out here. Ask me at the Lantern.")]),
    ],
    pp_bev_church: [say("Bev", "I time the homily. Twelve minutes, forty seconds last week. He's getting long. Somebody has to say it, and it's going to be me, at the door.")],
    pp_hale_church: [
      IF("wd:wed", [say("Mrs. Hale", "I brought a cushion. Gil brought Gil. Sit down, there's a chair, they're folding but they mean well.")],
        [say("Mrs. Hale", "Sit on the left, Orion. The right side's for people who leave at communion. Gene sat on the right. I never let him hear the end of it.")]),
    ],
    pp_szabo_church: [
      IF("here:laszlo&here:andy", [
        say("Laszlo", "Same pew since 1974."),
        say("Andy", "His pew. Mine starts eighteen inches over."),
        say("Laszlo", "...Since when?"),
      ], [say(null, "He nods at the empty half of the pew like somebody's sitting there.")]),
    ],
    pp_dobbs_church: [say("Mrs. Dobbs", "No sign on Sundays. I keep putting my hand out at the end of the pew anyway.")],
    pp_albee_church: [say("Mrs. Albee", "I leave him home Sundays. He leaves himself out Sundays. We each have our faith.")],
    pp_martin_river: [
      say("Martin", "I'm not fishing. I'm holding a rod for a man who went to get coffee."),
      say("Martin", "He says the snag moved. Snags don't move. Somebody moves them."),
    ],
    pp_dale_fence: [
      say("Dale", "Friday. Regional out of Charlotte, eight minutes late. It's always eight minutes late on Fridays. Somebody ought to write to them."),
      say("Dale", "I won't. I like knowing."),
    ],
    pp_okafor_lot: [
      IF("hour==23&!pp_mc_dale", [["call", "pp_mc_dale"]], [
        ...N("Mr. Okafor, on the curb by the lot, a transistor radio in his shirt pocket turned up just enough for one person."),
        say("Mr. Okafor", "Pins at nine. Floors at ten. Night Line at eleven. Then home. It's {time}, so I'm in the radio part."),
      ]),
    ],

    // ---------------------------------------------------------------- the night: Arden Service
    pp_lonnie_talk: [
      IF("!pp_lonnie_met", [
        set("pp_lonnie_met"),
        say("Lonnie", "Lonnie. Nights. Cal hired me in 2011 so he could sleep."),
        IF("party:cal", [say("Lonnie", "Now he's off somewhere with you people, and I'm the only thing keeping the pumps honest.")],
          [say("Lonnie", "He doesn't sleep. So now there's two of us up. He's got the radio in the back. Don't knock, he's listening to Germans count.")]),
      ], [
        IF("here:pp_rita&!pp_mc_hook", [["call", "pp_mc_hook"]], [
          IF("hour>=1&hour<5&!pp_lonnie_dollar", [
            set("pp_lonnie_dollar"),
            say("Lonnie", "Quarter to four, every night, Dwight pulls the brown Ford up to pump two. Puts in one dollar. Then he does his papers on the hood like nothing happened."),
            say("Orion", "One dollar?"),
            say("Lonnie", "Eleven years. It's on the tape every night. I've never asked."),
          ], [
            IF("hour>=21&hour<23", [say("Lonnie", "Night Line's on. Dale calls at eleven. You could set the pumps by him, if pumps needed setting.")], [
              IF("!pp_lonnie_xword", [
                set("pp_lonnie_xword"),
                say("Lonnie", "Nine down. 'Measured again.' Seven letters."),
                say("Orion", "Resurvey."),
                say("Lonnie", "That's eight."),
                say("Orion", "...Retaken."),
                ...N("He counts the boxes with the pen. It fits, and he looks at you like you've cost him the rest of the night."),
              ], [say("Lonnie", "Coffee's two dollars. After midnight it's two dollars and you have to listen to me.")]),
            ]),
          ]),
        ]),
      ]),
      ["shop", "cy_service_shop"],
    ],
    pp_rita_talk: [
      IF("here:pp_lonnie&!pp_mc_hook", [["call", "pp_mc_hook"]], [
        IF("hour<6", [
          IF("!pp_rita_met", [
            set("pp_rita_met"),
            say("Rita", "Rita. Arden Valley, third floor, seven to seven. This is my ten-minute break. I take eleven."),
            say("Rita", "Everybody thinks full moons are busy. They aren't. Four in the morning is busy. Babies come at four. Everybody else gets worse at four."),
          ], [say("Rita", "Slim Jim and a coffee. I'm a nurse. I know exactly what this is.")]),
        ], [say("Rita", "Off at seven. Eggs, then the blackout curtains. If you see me after eight, I'm sleepwalking.")]),
      ]),
    ],
    pp_dwight_talk: [
      IF("here:pp_lonnie&pp_lonnie_dollar&!pp_mc_dollar", [["call", "pp_mc_dollar"]], [
        IF("!pp_dwight_met", [
          set("pp_dwight_met"),
          say("Dwight", "Dwight. Papers. Three hundred and twelve of them, the county edition, out of the back of a Ford."),
          say("Dwight", "You learn a town at four in the morning. Who leaves a porch light on. Whose dog's awake. The Hale place goes dark at nine on the dot, every night, like somebody's still telling her it's time."),
        ], [
          IF("hour>=5", [say("Dwight", "Route's done. Two eggs. Sarah doesn't ask anymore. I don't either.")],
            [say("Dwight", "Two dogs on this route hate me. One doesn't. I bring the one who doesn't a biscuit and the other two notice.")]),
        ]),
      ]),
    ],
    // ---------------------------------------------------------------- the night: the Lantern
    pp_ski_talk: [
      IF("here:gil&!pp_mc_complaint&!cy_martin_died", [["call", "pp_mc_complaint"]], [
        IF("here:pp_theo&!pp_mc_light&hour>=1&hour<3", [["call", "pp_mc_light"]], [
          IF("!pp_ski_met", [
            set("pp_ski_met"),
            say("Deputy Kowalski", "Pete Kowalski. County. Everybody says Ski. Wednesdays through Saturdays, nine to six, which is a shift and also a sentence."),
            say("Deputy Kowalski", "Two o'clock I clocked a buck doing thirty-four down Main. Gave him a warning. He took it better than most."),
          ], [
            IF("act==5", [say("Deputy Kowalski", "Those two in the sedan are federal. Polite. They don't eat pie. I don't know what to do with men who don't eat pie.")],
              [say("Deputy Kowalski", "Pie's for the report. Sugar keeps you awake and awake keeps you honest. That's not policy. It should be.")]),
          ]),
        ]),
      ]),
    ],
    pp_theo_talk: [
      IF("here:pp_ski&!pp_mc_light&hour>=1&hour<3", [["call", "pp_mc_light"]], [
        IF("!pp_theo_met", [
          set("pp_theo_met"),
          say("Theo", "Theo. Physics, sophomore. Dr. Warren's 9 a.m. problem set. It's {time}. I'm doing the math on whether I sleep."),
          say("Theo", "She grades in green ink. People think green is nicer than red. It's worse. Red means wrong. Green means she was interested."),
        ], [
          IF("pp_mc_light", [say("Theo", "Sarah says I'm not allowed to measure anything else in here. I'm measuring how long she means it.")],
            [say("Theo", "I want to borrow the microwave for one minute. For science. Sarah says the last science was a grape.")]),
        ]),
      ]),
    ],
    pp_trucker_talk: [
      say("Trucker", "Columbus by six. Drywall doesn't care what time it is, and neither does the scale house."),
      IF("season:autumn,winter", [IF("hour<1", [say("Trucker", "Fuel here, coffee at the Lantern, Cal's tab. Twice a week for nine years. You see the Browns?")],
        [say("Trucker", "Don't answer that. I can tell from your face. Nobody saw the Browns.")])],
        [say("Trucker", "Fuel here, coffee at the Lantern, Cal's tab. Twice a week for nine years. Guardians lost. Don't tell me, I know.")]),
    ],

    // ---------------------------------------------------------------- abroad
    pp_sweeper_talk: [say("Sweeper", "Buongiorno. Four to seven is the only time Rome is clean. Look quick.")],
    pp_jogger_talk: [say("Jogger", "Mile three. The monuments are better at this hour. Nobody's in front of them.")],

    // ---------------------------------------------------------------- five night conversations (once each, missable)
    // 3:00-4:00, Arden Service: Lonnie and Rita.
    pp_mc_hook: [
      set("pp_mc_hook"),
      say("Lonnie", "Rita. Weirdest thing tonight."),
      say("Rita", "Man came in at midnight with a fishhook through the meat of his thumb. Wanted it out. Wanted to keep the hook."),
      say("Lonnie", "Did he?"),
      say("Rita", "It's in his wallet. With the lure. He told me the fish was older than his marriage and he was going back for it at five."),
      say("Lonnie", "Royce."),
      say("Rita", "I can't say. Patient privacy."),
      say("Lonnie", "It was Royce."),
      ...N("Rita takes her coffee and doesn't deny it, which in this county counts as a statement."),
    ],
    // 3:00-4:00, Arden Service: Dwight and Lonnie, after Lonnie's told you about the dollar.
    pp_mc_dollar: [
      set("pp_mc_dollar"),
      say("Dwight", "He tell you about the dollar?"),
      say("Orion", "Pump two, quarter to four. He says he's never asked you why."),
      say("Dwight", "He hasn't."),
      ...N("Lonnie stops writing. He doesn't look up."),
      say("Dwight", "Eleven years ago I put the Ford in the ditch on Route 9 at four in the morning. Lay there till seven. Nobody knew I was out. Nobody was supposed to."),
      say("Dwight", "So now I put a dollar in at quarter to four. It's on his tape. If one night I don't, somebody's going to notice the dollar."),
      say("Lonnie", "I'd notice."),
      say("Dwight", "That's the idea."),
      ["wait", 900],
      say("Lonnie", "Eleven years. You could've just said."),
      say("Dwight", "You never asked."),
    ],
    // 23:00, the Lantern: Gil and the deputy.
    pp_mc_complaint: [
      set("pp_mc_complaint"),
      say("Gil", "Deputy. While I've got you. Route 9, by the feed store. New pole."),
      say("Deputy Kowalski", "There's no camera on it, Gil."),
      say("Gil", "Yet."),
      ...N("Deputy Kowalski takes a notebook out of his shirt pocket, writes YET in block capitals, and turns it around so Gil can see."),
      say("Gil", "Thank you."),
      say("Deputy Kowalski", "Monthly."),
    ],
    // 1:00-3:00, the Lantern: Theo, the deputy, Sarah, and the speed of light.
    pp_mc_light: [
      set("pp_mc_light"),
      say("Theo", "Sarah. One minute of the microwave. For science."),
      IF("here:sarah", [say("Sarah", "Last time was the grape.")], [say("Theo", "She said last time was the grape. She's asleep. She'll know.")]),
      say("Theo", "It's chocolate. No fire. Probably."),
      say("Deputy Kowalski", "I'll witness."),
      ...N("Theo takes the turntable out, sets a chocolate bar on a saucer, and runs it for twenty seconds. It comes out with a row of soft, shiny spots, evenly spaced, and the rest still solid."),
      say("Theo", "Standing wave. The hot spots are half a wavelength apart. Ruler."),
      ...N("You measure it for him. Six point one centimeters, spot to spot. You check it twice, because he's going to."),
      say("Orion", "Twelve point two for the wavelength. The door plate says 2,450 megahertz. Multiply."),
      say("Theo", "...Two hundred and ninety-nine million meters a second."),
      say("Orion", "Give or take."),
      say("Theo", "Give or take what?"),
      say("Orion", "Your ruler."),
      say("Deputy Kowalski", "I'm putting the speed of light in my report. Under 'other.'"),
      IF("here:sarah", [say("Sarah", "You're eating that chocolate. All of it. Then you're done measuring things in my diner.")]),
    ],
    // 23:00, the college lot: Mr. Okafor and Night Line.
    pp_mc_dale: [
      set("pp_mc_dale"),
      ...N("Mr. Okafor, on the curb by the lot, a transistor radio in his shirt pocket. He holds up one finger before you can say anything."),
      say("Mr. Okafor", "Eleven. Here he comes."),
      IF("quest:qco_dale&!cy_dale_done", [
        ...N("Marty takes a call about a lawn mower. Then a song. Then nothing."),
        say("Mr. Okafor", "...Huh. No Dale."),
        ...N("He turns the radio up a notch, as if that would help, and doesn't turn it back down."),
      ], [
        IF("cy_dale_done", [...N("\"Nothing tonight, Marty. Just calling to say hi.\" \"Hi, Dale.\"")],
          [...N("\"Marty, the planes over the reservoir—\" \"Planes land, Dale.\"")]),
        say("Mr. Okafor", "Every night. If he didn't call I'd drive over there. I don't know where he lives. I'd find out."),
      ]),
    ],
  });

  // ======================================================================== 6. barks
  // b(id, who, matcher, lines). Every line is something a person would say near you, not to you.
  const b = (id, who, o, lines) => { G.barks["pp_" + id] = Object.assign({ who }, o, { lines }); };
  const NIGHT = "night,late";

  // ---- Sarah (nights)
  b("sarah_night", "sarah", { map: "lantern", when: NIGHT }, ["Sit anywhere. Not on a stool with a cup.", "Pot's fresh. Fresh enough.", "Two a.m. crowd tips in quarters.", "You're up. Everybody's up."]);
  b("sarah_late", "sarah", { map: "lantern", hour: "2-5" }, ["Pie case hums all night. You stop hearing it.", "Four's the quiet one. Then the paper man.", "Man ordered breakfast for three. Ate it all."]);
  b("sarah_early", "sarah", { map: "lantern", hour: "5-10" }, ["First pot's mine. Second's yours.", "Peg's in at ten. Then I sleep like a stone.", "Dwight. Two eggs. I know."]);
  b("sarah_clock", "sarah", { map: "lantern", cond: "tn_booth3", prio: 1 }, ["Clock's fast. Leave it."]);
  b("sarah_sunday", "sarah", { map: "lantern", wd: "sun", hour: "20-24", prio: 2 }, ["My boy calls Sundays. San Diego's three behind.", "He forgets the three hours. Every Sunday."]);
  b("sarah_a5", "sarah", { map: "lantern", act: 5, prio: 1 }, ["People keep asking. I keep pouring."]);
  b("sarah_cup", "sarah", { map: "lantern", act: "6-", cond: "cy_martin_died", prio: 2 }, ["Leave the cup where it is, hon."]);
  b("sarah_a7", "sarah", { map: "lantern", act: 7, prio: 1 }, ["Booth Four's taking bets on when you're back."]);
  b("sarah_tg", "sarah", { map: "lantern", holiday: "thanksgiving", prio: 3 }, ["Open Thursday. Open every Thursday."]);
  b("sarah_xmas", "sarah", { map: "lantern", holiday: "christmas", prio: 3 }, ["Somebody put tinsel on the pie case. Not me."]);
  b("sarah_halloween", "sarah", { map: "lantern", holiday: "trickortreat", prio: 3 }, ["Kid came in dressed as me. Apron and all."]);
  b("sarah_newyear", "sarah", { map: "lantern", holiday: "newyear", prio: 4 }, ["Midnight's a refill like any other."]);
  b("sarah_snow", "sarah", { map: "lantern", weather: "snow", prio: 2 }, ["Snow tires. Tell Cal I said so."]);
  b("sarah_rain", "sarah", { map: "lantern", weather: "rain,storm", prio: 2 }, ["Mat's for wiping. Use the mat."]);

  // ---- Leah at school
  b("leah_school", "leah", { map: "tn_school" }, ["Smocks on. Smocks ON.", "Glue sticks are not snacks, Owen.", "Kiln's hot. Nobody touch the kiln."]);
  b("leah_home", "leah", { map: "mercer_house", hour: "16-23" }, ["Forty self-portraits. Thirty-nine noses.", "Dinner's at seven. It was at seven yesterday."]);

  // ---- Peg (days)
  b("peg", "pp_peg", { map: "lantern" }, ["Two over, wheat, hold the hash.", "Sarah's asleep. The pie isn't.", "Order up. Not yours. Sit.", "Lunch rush is nine people and an opinion."]);
  b("peg_mon", "pp_peg", { map: "lantern", wd: "mon", prio: 1 }, ["Chili Monday. Since before me."]);
  b("peg_tue", "pp_peg", { map: "lantern", wd: "tue", prio: 1 }, ["Split pea. Don't make the face."]);
  b("peg_wed", "pp_peg", { map: "lantern", wd: "wed", prio: 1 }, ["Chicken noodle. Wednesday needs noodles."]);
  b("peg_thu", "pp_peg", { map: "lantern", wd: "thu", prio: 1 }, ["Bean and ham. Thursday's bean and ham."]);
  b("peg_fri", "pp_peg", { map: "lantern", wd: "fri", prio: 1 }, ["Clam chowder. In Ohio. Don't ask me."]);
  b("peg_sat", "pp_peg", { map: "lantern", wd: "sat", prio: 1 }, ["Vegetable beef. Mostly vegetable."]);
  b("peg_sun", "pp_peg", { map: "lantern", wd: "sun", prio: 1 }, ["No soup Sunday. Pot roast Sunday."]);
  b("peg_eve", "pp_peg", { map: "lantern", hour: "17-20", prio: 2 }, ["Sarah's in at eight. Look busy."]);
  b("peg_a5", "pp_peg", { map: "lantern", act: 5, prio: 2 }, ["Columbus paper called for you. I said who?"]);
  b("peg_a6", "pp_peg", { map: "lantern", act: "6-", cond: "cy_martin_died", prio: 3 }, ["End stool's spoken for. Sit elsewhere."]);

  // ---- Martin
  b("martin_am", "martin", { map: "lantern", hour: "6-10" }, ["Paper says rain. Paper's right three in five.", "Over medium. Medium's a tolerance.", "Twelve sugars in that jar. I counted."]);
  b("martin_pm", "martin", { map: "lantern", hour: "20-1" }, ["Haven't slept before one since I retired.", "Coffee at night. The doctor has views.", "Gil's late. Gil's never late."]);
  b("martin_a3", "martin", { map: "lantern", act: 3, prio: 1 }, ["Did they feed you in Washington?"]);
  b("martin_hosp", "martin", { map: "cy_hospital", act: 5 }, ["The pudding is a constant.", "Window faces the lot. I count cars.", "Chaplain wants a rematch. He won't get one."]);
  b("martin_closed", "martin", { map: "lantern", cond: "cy_martin_closed", prio: 2 }, ["Within tolerance. I like saying it."]);
  b("martin_river", "martin", { map: "cy_river" }, ["Holding Royce's rod. Not fishing.", "River's a foot down since June."]);

  // ---- Gil
  b("gil_am", "gil", { map: "lantern", hour: "7-10", cond: "!cy_martin_died" }, ["Route 9's got a new pole. No camera. Yet.", "Eggs scrambled. Like the county budget.", "They know what you ordered. Somebody does."]);
  b("gil_pm", "gil", { map: "lantern", hour: "21-24", cond: "!cy_martin_died" }, ["The usual.", "Royce goes to bed at nine like a citizen. Except Fridays.", "Nights are when they test the cameras. Ask me how I know."]);
  b("gil_sun", "gil", { map: "lantern", wd: "sun", cond: "!cy_martin_died", prio: 1 }, ["Third and long. It's always third and long."]);
  b("gil_light", "gil", { map: "arden", cond: "!questdone:qar_traffic_light&!cy_martin_died" }, ["Red. For me. Again.", "Watch it. Watch. ...There.", "Nobody coming. Still red."]);
  b("gil_light2", "gil", { map: "arden", cond: "questdone:qar_traffic_light&!cy_martin_died", prio: 1 }, ["Ninety-four. Still ninety-four.", "Against everybody. I find that restful."]);
  b("gil_a5", "gil", { act: 5, prio: 1, cond: "!cy_martin_died" }, ["Government sedan. Washed. Who washes a sedan?", "You were on my phone. I watched twice."]);
  b("gil_quiet", "gil", { cond: "cy_martin_died", prio: 5 }, ["Mercer.", "Yeah."]);
  b("gil_wed", "gil", { map: "church", wd: "wed", cond: "tn_wed_done", prio: 1 }, ["Next week, he says. Every week."]);
  b("gil_snow", "gil", { map: "arden", weather: "snow", cond: "!cy_martin_died", prio: 2 }, ["Plows skip Mill till noon. Ask why."]);

  // ---- Royce
  b("royce_river", "royce", { map: "cy_river", hour: "5-13" }, ["Water's down two inches.", "Chester's out there. Don't look at him.", "Thermos coffee. Worst in the county."]);
  b("royce_river_pm", "royce", { map: "cy_river", hour: "17-24" }, ["Catfish bite after dark. So do bugs.", "My wife thinks I'm at the Lantern.", "Hear that? That's a big one. Or a log."]);
  b("royce_ln", "royce", { map: "lantern" }, ["Gil. Eggs.", "Read the whole paper, Gil. Not the top.", "I've never once been pulled over."]);
  b("royce_a5", "royce", { act: 5, prio: 1 }, ["I'm reviewing some things. Don't rush me."]);
  b("royce_church", "royce", { map: "church" }, ["Under an hour. Bev's timing it."]);
  b("royce_gil", "royce", { cond: "cy_martin_died", prio: 4 }, ["Gil's quiet. Let him be quiet."]);

  // ---- Bev
  b("bev", "bev", { map: "lantern" }, ["Booth's held. Held isn't taken.", "Thirty years. One booth. Two placemats.", "In or out. The door's not a booth."]);
  b("bev_a4", "bev", { map: "lantern", act: "4-", prio: 1 }, ["Cappuccino. Four p.m. 1979. Still angry."]);
  b("bev_a7", "bev", { map: "lantern", act: 7, prio: 2 }, ["Your seat's warm. I keep it warm."]);
  b("bev_church", "bev", { map: "church" }, ["Homily's running long. I've got a watch.", "Twelve minutes forty. Last week."]);

  // ---- Mrs. Hale
  b("hale", "hale", { map: "arden" }, ["Eleven casserole dishes. None are mine.", "That Pruitt dog barks at the paper.", "Your gutters, Orion. I'm only saying."]);
  b("hale_walk", "hale", { map: "arden", hour: "7-11" }, ["Fourth time round. Doctor said three.", "Morning, Mill Street. Morning, light."]);
  b("hale_cold", "hale", { map: "arden", season: "winter", prio: 1 }, ["Salt your steps. I've got a bag."]);
  b("hale_rain", "hale", { map: "arden", weather: "rain", prio: 2 }, ["Gene would've called this. Days ago."]);
  b("hale_a3", "hale", { map: "arden", act: 3, cond: "tn_hale3", prio: 2 }, ["Did you pack the sweater? Two?"]);
  b("hale_a5", "hale", { map: "arden", act: 5, prio: 2 }, ["I told them you overwater. It's true."]);
  b("hale_xmas", "hale", { map: "arden", holiday: "christmas", cond: "tn_wreath_down", prio: 3 }, ["No wreath this year. The nail can rest."]);
  b("hale_halloween", "hale", { map: "arden", holiday: "halloween", prio: 3 }, ["Full-size bars. Gene insisted. I still do."]);
  b("hale_a7", "hale", { map: "arden", act: 7, prio: 2 }, ["Postcards. I read them twice."]);
  b("hale_church", "hale", { map: "church", wd: "sun" }, ["Father's on time today. Mark it."]);

  // ---- Ruth
  b("ruth", "ruth", { map: "arden" }, ["Running late. Route says I'm early.", "Eleven catalogs. She orders none of them.", "Dog on Walnut thinks I'm a burglar. Daily."]);
  b("ruth_wet", "ruth", { map: "arden", weather: "rain,snow,storm", prio: 2 }, ["Wet socks since seven. Federal socks."]);
  b("ruth_xmas", "ruth", { map: "arden", holiday: "christmas", prio: 3 }, ["Ten cards a day for Hale. Gene's fans."]);
  b("ruth_sat", "ruth", { map: "arden", wd: "sat", prio: 1 }, ["Saturday. Half the route, all the dogs."]);
  b("ruth_a5", "ruth", { map: "arden", act: 5, prio: 2 }, ["Your box is full. Mostly opinions."]);

  // ---- Laszlo and Andy
  b("laszlo", "laszlo", { map: "arden" }, ["Eighteen inches. I paced it in my shoes.", "Look at his fence. Look at it.", "He's wrong. Politely, but wrong."]);
  b("andy", "andy", { map: "arden" }, ["The survey's a document.", "He measured with a shoe. A shoe.", "Creek floods. It's a legal term."]);
  b("laszlo_a7", "laszlo", { map: "arden", act: 7, cond: "questdone:qco_fence_line", prio: 2 }, ["Nine inches. Each. Still wrong."]);
  b("andy_a7", "andy", { map: "arden", act: 7, cond: "questdone:qco_fence_line", prio: 2 }, ["We split it. He still counts it."]);
  b("szabo_church", "laszlo", { map: "church" }, ["Same pew since 1974."]);

  // ---- Brother Lyle
  b("lyle_a5", "lyle", { map: "arden", act: 5, cond: "!v_preacher", hour: "8-20" }, ["REPENT IS A VERB! GET MOVING!", "THE SIGNS ARE ON THE NEWS! SIX AND ELEVEN!", "IT'S ALL IN THE BOOK! READ THE BOOK!"]);
  b("lyle_night", "lyle", { map: "arden", act: "5-", hour: "20-8" }, ["Wrote Rachel half a page. Tore it up.", "Bench is colder than it needs to be.", "Can't sleep. Neither can the geese."]);
  b("lyle_a5b", "lyle", { map: "arden", act: 5, cond: "v_preacher", hour: "8-20" }, ["Page fourteen. Still a sermon."]);
  b("lyle_a6", "lyle", { map: "arden", act: 6, cond: "tn_lyle_reply", prio: 2 }, ["She wrote back. I've read it nine times."]);
  b("lyle_a7", "lyle", { map: "arden", act: 7, prio: 1 }, ["She circles my ifs. I've stopped using them."]);

  // ---- the walker, the kids, the crossing, the dog lady, Foundry Lane
  b("walker", "pp_walker", { map: "arden", hour: "6-12" }, ["Third lap. My knee says second.", "Loop's point-eight miles. I drove it once.", "Mind the goose stuff by the pond."]);
  b("walker_pm", "pp_walker", { map: "arden", hour: "15-22" }, ["Evening lap. The geese are gone. Mostly.", "Lights come on at the S&L at five sharp."]);
  b("kid", "pp_parkkid", { map: "arden" }, ["I can do a cartwheel. Almost.", "Tag! You're it. You have to be.", "There's a shark in the pond. Small one."]);
  b("kid_halloween", "pp_parkkid", { map: "arden", holiday: "trickortreat", prio: 3 }, ["I'm a ghost. It's my mom's good sheet."]);
  b("kid_snow", "pp_parkkid", { map: "arden", weather: "snow", prio: 2 }, ["Snowball! Not at you. Near you."]);
  b("kid_a5", "pp_parkkid", { map: "arden", act: "5-6", prio: 1 }, ["Are you famous? You look regular."]);
  b("kaylee", "kaylee", { map: "arden" }, ["I'm speed-walking. It's allowed.", "Owen says hi. He didn't. I'm saying it."]);
  b("kaylee_halloween", "kaylee", { map: "arden", holiday: "trickortreat", prio: 3 }, ["I'm a clock. It says ten past two."]);
  b("ceilingkid", "pp_ceilingkid", { map: "arden" }, ["Under the parachute you can't see out!", "Mrs. Mercer does the parachute Fridays."]);
  b("dobbs", "dobbs", { map: "arden" }, ["Walk. Don't run. WALK.", "Slow DOWN. Yes, you, Buick.", "Thirty-seven years. Nobody hit."]);
  b("dobbs_ice", "dobbs", { map: "arden", season: "winter", prio: 1 }, ["Ice under the sign. Everybody slides by me."]);
  b("dobbs_a5", "dobbs", { map: "arden", act: 5, prio: 2 }, ["They asked about you. I pointed at the sign."]);
  b("dobbs_church", "dobbs", { map: "church" }, ["Sundays my hand still goes out."]);
  b("albee", "albee", { map: "arden" }, ["Biscuit! BISCUIT!", "He knows his name. He chooses not to.", "Beagle, about this high. Answers to nothing."]);
  b("albee_dusk", "albee", { map: "arden", hour: "16-20", prio: 1 }, ["Biiiscuit. Supper.", "He'll come when it's dark. He likes an entrance."]);
  b("albee_church", "albee", { map: "church" }, ["He gets out Sundays. Every Sunday."]);
  b("neighbor", "pp_neighbor", { map: "arden" }, ["Blower's out of mix. The yard wins.", "Plant whistle used to go at three. Like church."]);
  b("neighbor_sat", "pp_neighbor", { map: "arden", wd: "sat", prio: 1 }, ["Saturday. Me and the blower. Mostly the blower."]);
  b("neighbor_a5", "pp_neighbor", { map: "arden", act: 5, prio: 2 }, ["Sedan out front again. Different tie."]);

  // ---- Evan on his step
  b("evan_night", "evan", { map: "arden", act: "5-", hour: "21-7" }, ["Porch is as good as bed. Better view.", "Gate motor at six. I'm sitting till then."]);
  b("evan_day", "evan", { map: "arden", act: "5-", hour: "7-21" }, ["Josie's at her mom's. House is loud quiet.", "Bench 03 passed today. Almost called you."]);

  // ---- Darlene, Dennis
  b("darlene_lab", "darlene", { map: "field_lab" }, ["Put it in the log.", "Day shift left the coffee on again.", "Bench 05: pass. Logged."]);
  b("darlene_late", "darlene", { map: "field_lab", hour: "1-5", prio: 1 }, ["This time of night the building settles. Log it.", "Nobody here but me and the HVAC."]);
  b("darlene_early", "darlene", { map: "field_lab", hour: "5-8", prio: 1 }, ["Out at eight-oh-one. Not eight. Eight-oh-one."]);
  b("darlene_ln", "darlene", { map: "lantern", act: "6-" }, ["Dwight brings the paper at five. I do it in ink.", "Seven across is still GAUGE."]);
  b("dennis", "dennis", { map: "tn_break_room" }, ["Wasn't me.", "Whoever finishes it makes it. Not my rule."]);
  b("dennis_ln", "dennis", { map: "lantern" }, ["Darlene's at the end. Let her have it."]);

  // ---- WKRD, Dale, Okafor, Neva
  b("marty_night", "marty", { map: "cy_wkrd", hour: "21-5" }, ["You're on Night Line. Go ahead.", "Caller, turn your radio down. Other way.", "Coffee's gone. Show isn't. Next caller."]);
  b("marty_swap", "marty", { map: "cy_wkrd", wd: "sat", hour: "8-11", prio: 1 }, ["Swap Shop. Push mower, runs. Forty.", "Free kittens again. Same kittens?"]);
  b("marty_camp", "marty", { map: "cy_wkrd", cond: "quest:qco_night_line&!questdone:qco_night_line", hour: "3-20", prio: 2 }, ["Haven't been home since it started dropping.", "Couch in the lobby has a dent my shape now."]);
  b("marty_fixed", "marty", { map: "cy_wkrd", cond: "questdone:qco_night_line", prio: 1 }, ["Haven't dropped once. I watch the meter."]);
  b("dale_room", "dale", { map: "cy_room12" }, ["TV's on. Sound's off. Better that way.", "Scanner says a cow's loose on 9.", "Eleven. I call at eleven."]);
  b("dale_fence", "dale", { map: "cy_fence" }, ["Gear's down. Listen.", "Eight minutes late. Fridays always."]);
  b("okafor_attic", "okafor", { map: "cy_hale_attic" }, ["Pin six goes at twenty past. On time.", "Floors at ten. Radio at eleven."]);
  b("okafor_lot", "okafor", { map: "college" }, ["Marty's on. Turn it up a hair.", "Dale's due at eleven. Always due."]);
  b("neva", "cy_neva", { map: "cy_lookout", hour: "6-20" }, ["Contrail, southwest. Logged.", "Red-tail at ten. Same one, I think.", "Sign the book. Name and time."]);
  b("neva_dark", "cy_neva", { map: "cy_lookout", hour: "20-23", prio: 1 }, ["Too dark for smoke. I log lights.", "Owl, northeast. Loud one."]);
  b("neva_winter", "cy_neva", { map: "cy_lookout", season: "winter", prio: 2 }, ["County says I'm seasonal. I'm here."]);

  // ---- shops and desks
  b("motel", "motel_clerk", { map: "valley_motel" }, ["Twenty dollars. Checkout's eleven-ish.", "Room 12's TV is on. It's always on."]);
  b("motel_night", "motel_clerk", { map: "valley_motel", when: NIGHT, prio: 1 }, ["Trucker in 4. Honeymoon in 7. Quiet night."]);
  b("kim", "bakery_clerk", { map: "arden_bakery" }, ["Crullers are from this morning.", "Dad's in the back. Dad's always in back."]);
  b("ray", "tn_ray", { map: "arden_bakery" }, ["Back's for baking.", "Up since three. The dough doesn't care."]);
  b("teller", "teller", { map: "arden_bank" }, ["Drive-thru's broken. Since spring.", "Lobby closes at five. I close at 4:50."]);
  b("mart", "mart_clerk", { map: "arden_mart" }, ["Lottery's at nine million. Nobody here wins.", "Coffee's free after ten. You'll see why."]);
  b("mart5", "mart_clerk5", { map: "arden_mart" }, ["Lottery's at nine million. Nobody here wins.", "Coffee's free after ten. You'll see why."]);
  b("mart_late", "mart_clerk", { map: "arden_mart", hour: "21-23", prio: 1 }, ["Closing at eleven. Buy the milk now."]);
  b("librarian", "librarian", { map: "college_library" }, ["We close at nine. We mean nine.", "Shh. Not you. The radiator."]);
  b("librarian_late", "librarian", { map: "college_library", hour: "20-21", prio: 1 }, ["Last call for photocopies."]);
  b("student1", "student1", { map: "college" }, ["Library since nine. Nine yesterday.", "Is it {weekday}? It feels like {weekday}."]);
  b("student1_late", "student1", { map: "college", hour: "21-24", prio: 1 }, ["Observatory light's on. It's always on."]);
  b("parishioner", "parishioner", { map: "church" }, ["Quiet in here. Quiet's free."]);
  b("nurse", "cy_nurse", { map: "cy_hospital", when: NIGHT }, ["Night rounds. The machines are awake."]);
  b("nurse_day", "cy_nurse", { map: "cy_hospital", when: "!night,late" }, ["Visiting's till eight. I'm flexible."]);
  b("vendor", "ap_vendor", { map: "arden_airport" }, ["Coffee's four dollars at every hour."]);
  b("agent", "ap_agent", { map: "arden_airport", hour: "5-8" }, ["First out's 5:50. Coffee's at six."]);
  b("operator", "operator", { map: "harrow_station" }, ["Masers are steady. The coffee isn't.", "Thirty-one years of nights. I know every hum."]);

  // ---- the party members at home, while they're still home
  b("cal_day", "cal", { map: "arden_service", hour: "7-20" }, ["Thursday. I said Thursday.", "The Navy had a ship called—never mind.", "Hand me the—no. The other one. Thanks."]);
  b("cal_night", "cal", { map: "arden_service", hour: "20-7" }, ["Numbers station's up. Germans counting.", "Best reception's after midnight. Worth the wait."]);
  b("kline_day", "kline", { map: "church", hour: "7-21" }, ["I pray for the Browns. Do you think He minds?", "Sit anywhere. The pews don't mind."]);
  b("kline_night", "kline", { map: "church", hour: "21-7" }, ["Can't sleep either? What's yours?", "Up reading. A mystery. I know who did it."]);
  b("elise_night", "elise", { map: "observatory", sun: "night" }, ["Seeing's good. Don't talk.", "It's {time}. I've been up since yesterday."]);
  b("elise_day", "elise", { map: "observatory", sun: "day,dawn,dusk" }, ["Come back after dark. I'll be here.", "Reducing data. It's as fun as it sounds."]);
  b("nadia_late", "nadia", { map: "lantern", when: NIGHT }, ["{time}. Fourth coffee. That's a rate.", "Still waiting on a callback from 9:41."]);
  b("nadia_day", "nadia", { map: "lantern", when: "!night,late" }, ["Booth has an outlet. I'd sit in a closet with an outlet."]);

  // ---- the night people
  b("lonnie", "pp_lonnie", { map: "arden_service" }, ["Pump three sticks. Jiggle it.", "Twelve cars since I came on. Eleven paid.", "Crossword's in pen. Nine down's wrong."]);
  b("lonnie_dollar", "pp_lonnie", { map: "arden_service", hour: "3-4", prio: 1 }, ["Pump two, any minute. Here comes the dollar."]);
  b("lonnie_dale", "pp_lonnie", { map: "arden_service", hour: "22-23", prio: 1 }, ["Dale hasn't called yet. He will."]);
  b("lonnie_dawn", "pp_lonnie", { map: "arden_service", hour: "5-7", cond: "!party:cal", prio: 1 }, ["Cal's up. I can hear the coffee."]);
  b("rita", "pp_rita", { map: "arden_service" }, ["Ten-minute break. I'm taking eleven.", "Four a.m. is when the floor gets busy."]);
  b("rita_ln", "pp_rita", { map: "lantern" }, ["Off at seven. Eggs are bed."]);
  b("dwight_sv", "pp_dwight", { map: "arden_service" }, ["Three hundred twelve papers. Two dogs.", "Rubber bands. Lonnie, rubber bands."]);
  b("dwight_maple", "pp_dwight", { map: "arden" }, ["Paper. Paper. Not you, you cancelled.", "Porch light. Porch light. Dark."]);
  b("dwight_ln", "pp_dwight", { map: "lantern" }, ["Route's done. Two eggs.", "Papers were late off the truck. Nobody died."]);
  b("ski_main", "pp_ski", { map: "arden" }, ["Clocked a buck at thirty-four. Warning.", "Main Street, {time}. Me and the light.", "Light's red for nobody. Gil's right."]);
  b("ski_ln", "pp_ski", { map: "lantern" }, ["Pie's for the report.", "Ten minutes. Radio's on my hip."]);
  b("ski_a2", "pp_ski", { map: "lantern", act: "2-4", prio: 1 }, ["Gil files a camera complaint monthly. I file it."]);
  b("theo", "pp_theo", { map: "lantern" }, ["Problem set's due at nine. It's {time}.", "Green ink. She was interested. Ugh."]);
  b("theo_quad", "pp_theo", { map: "college" }, ["Office hours. She's in. She's always in."]);
  b("trucker", "pp_trucker", { map: "arden_service" }, ["Columbus by six.", "Cal's tab. He knows."]);
  b("trucker_ln", "pp_trucker", { map: "lantern", season: "autumn,winter" }, ["You see the Browns? Don't answer that."]);
  b("trucker_ln_s", "pp_trucker", { map: "lantern", season: "spring,summer" }, ["You see the Guardians? Don't answer that."]);

  // ---- abroad (local time where they are)
  b("rome_barista_am", "rome_barista", { map: "rome_cafe", hour: "6-11" }, ["Cappuccino before eleven. After, we pretend.", "Standing is one euro. Sitting is two."]);
  b("rome_barista_pm", "rome_barista", { map: "rome_cafe", hour: "11-24" }, ["Espresso. Not a question. A noun."]);
  b("rome_regular", "rome_regular", { map: "rome_cafe" }, ["Same cup since 1988. They wash it."]);
  b("rome_waiter_pm", "rome_waiter", { map: "rome_city", hour: "13-16" }, ["Riposo. Even the pigeons rest."]);
  b("rome_waiter_eve", "rome_waiter", { map: "rome_city", hour: "19-24" }, ["Dinner at nine. Eight is for tourists."]);
  b("rome_scooter", "rome_scooter", { map: "rome_city", hour: "21-3" }, ["After dark, every parking space is a theory."]);
  b("rome_scooter_day", "rome_scooter", { map: "rome_city", hour: "7-10" }, ["Rush hour. Rome has four."]);
  b("rome_priest_am", "rome_priest", { map: "rome_city", hour: "6-10" }, ["Seven o'clock Mass. Four people. Same four."]);
  b("rome_pens", "rome_pens_clerk", { map: "rome_pensione", when: NIGHT }, ["Bell rings, I wake. Mostly."]);
  b("sweeper", "pp_sweeper", { map: "rome_city" }, ["Permesso. Permesso.", "The fountain is cleaner than you."]);
  b("dc_vendor_am", "dc_vendor", { map: "dc_city", hour: "6-11" }, ["Half-smoke for breakfast. Live a little."]);
  b("dc_vendor_pm", "dc_vendor", { map: "dc_city", hour: "15-20" }, ["Packing up. Senate's out, so am I."]);
  b("dc_lobbyist", "dc_lobbyist", { map: "dc_city" }, ["My eleven is a twelve. My twelve is lunch."]);
  b("dc_tourist", "dc_tourist", { map: "dc_city", hour: "9-18" }, ["Three monuments by lunch. My feet did four."]);
  b("dc_bartender", "dc_bartender", { map: "dc_hotel", hour: "21-2" }, ["Last call's one. I say it at twelve-thirty."]);
  b("dc_clerk_night", "dc_clerk", { map: "dc_hotel", when: NIGHT }, ["Night desk. Checkout's eleven. Always eleven."]);
  b("jogger", "pp_jogger", { map: "dc_city" }, ["On your left.", "Mile three. Lincoln's up early too."]);
  b("lev_coffee", "lev_coffee", { map: "lev_site" }, ["Cardamom. Sit. Nobody drinks it standing."]);
  b("lev_coffee_night", "lev_coffee", { map: "lev_site", when: NIGHT, prio: 1 }, ["Market sleeps at ten. I sleep at two."]);
  b("lev_spices", "lev_spices", { map: "lev_site" }, ["Smell this. Not that one. This."]);
  b("lev_shepherd", "lev_shepherd", { map: "lev_site", hour: "4-9" }, ["Sheep at five. They don't own clocks."]);
  b("lev_keeper", "lev_keeper_inn", { map: "lev_site", when: NIGHT }, ["Door locks at midnight. Knock twice."]);
  b("port_deck", "south_deckhand", { map: "south_port", cond: "!wf_winter" }, ["We sail when the weather says.", "Coffee's in the galley. Mind the step."]); // W1: winter bark in 64_winter.js
  b("port_crane", "south_crane", { map: "south_port" }, ["Containers don't sleep. Neither do I."]);
  b("stn_cook", "south_cook", { map: "south_station", hour: "22-3" }, ["Midrats at midnight. Don't ask what's in it."]);
  b("stn_cook_day", "south_cook", { map: "south_station", hour: "3-22" }, ["Brunch is Sunday. Everything else is soup."]);
  b("stn_mech", "south_mechanic", { map: "south_station" }, ["Block heater's on. Everything's plugged in."]);
  b("stn_rec_cook", "sx_rec_cook", { map: "sx_rec_room" }, ["Movie night's at eight. It's always the same movie."]);

  // ---- weather and holidays, a few more
  b("kim_tg", "bakery_clerk", { map: "arden_bakery", holiday: "thanksgiving", prio: 3 }, ["Pie orders close Tuesday. Dad means it."]);
  b("mart_halloween", "mart_clerk", { map: "arden_mart", holiday: "halloween", prio: 3 }, ["Full-size bars, aisle two. Mrs. Hale took six boxes."]);
  b("lonnie_xmas", "pp_lonnie", { map: "arden_service", holiday: "christmas", prio: 3 }, ["Pump one's got a wreath. Diesel smells like pine."]);
  b("peg_tg", "pp_peg", { map: "lantern", holiday: "thanksgiving", prio: 3 }, ["Thursday's turkey and the soup. The soup's turkey."]);
  b("dobbs_halloween", "dobbs", { map: "arden", holiday: "trickortreat", prio: 3 }, ["Costumes cross with a grown-up. That's the rule."]);
  b("albee_halloween", "albee", { map: "arden", holiday: "halloween", prio: 3 }, ["He goes as a beagle every year. Committed."]);
  b("dwight_tg", "pp_dwight", { holiday: "thanksgiving", prio: 3 }, ["Thanksgiving paper. Ten pounds of ads."]);
  b("ski_newyear", "pp_ski", { holiday: "newyear", prio: 4 }, ["New Year's. Everybody's sober till eleven."]);
  b("theo_snow", "pp_theo", { weather: "snow", prio: 2 }, ["Dr. Warren doesn't believe in snow days."]);
  b("sarah_fog", "sarah", { map: "lantern", weather: "fog", prio: 2 }, ["Fog's in. Truckers'll be late and hungry."]);
  b("royce_rain", "royce", { map: "cy_river", weather: "rain", prio: 2 }, ["Rain's good for catfish. Bad for me."]);
  b("neighbor_winter", "pp_neighbor", { map: "arden", season: "winter", prio: 1 }, ["Blower's put away. Shovel's out. Same argument."]);
  b("martin_snow", "martin", { weather: "snow", cond: "!cy_martin_died", prio: 2 }, ["Snow shows you the low spots. Free survey."]);

  // ======================================================================== 7. the bar (R1 attaches it)
  // R1, once the bar map exists: G.ppBar.attach("<bar map id>", { bar: [x,y], stool1: [x,y], stool2: [x,y], stool3: [x,y], booth: [x,y] }).
  // That adds Mo (the bartender) and puts these regulars on their nights out. The entries go first in each schedule, so
  // they win at their hours; nothing else changes.
  G.ppBar = {
    regulars: [
      ["pp_mo", "bar", { hour: "16-2", idle: "work", face: "down" }],
      ["pp_lonnie", "stool1", { wd: "mon", hour: "20-24", pose: "sit", face: "up" }], // his night off, and he doesn't know what to do with it
      ["pp_ski", "booth", { wd: "sun", hour: "20-23", pose: "sit" }],
      ["pp_rita", "stool2", { wd: "sun", hour: "19-22", pose: "sit", face: "up" }],
      ["dennis", "stool3", { act: "1-6", wd: "fri", hour: "18-22", pose: "sit", face: "up" }],
    ],
    barks: {
      bar_mo: ["pp_mo", {}, ["Last call's two. Nobody's ever believed me.", "Tab's open. Tabs are always open.", "Darts are off. Somebody threw underhand."]],
      bar_lonnie: ["pp_lonnie", {}, ["Night off. Don't know what to do with my hands.", "Who's on the pumps? Nobody. It's fine."]],
      bar_ski: ["pp_ski", {}, ["Off duty. I'm still counting cars."]],
      bar_rita: ["pp_rita", {}, ["Sunday. No pager. One beer. Two."]],
      bar_dennis: ["dennis", {}, ["Friday. Whatever it was, it wasn't me."]],
    },
    attached: null,
    attach(mapId, spots) {
      const m = G.maps[mapId]; if (!m || this.attached) return false;
      this.attached = mapId;
      if (!G.people.pp_mo) person("pp_mo", { name: "Mo", look: "pp_mo", talk: "pp_mo_talk", sched: [] });
      for (const [pid, spot, e] of this.regulars) {
        const at = spots && spots[spot]; if (!at || !G.people[pid]) continue;
        G.people[pid].sched.unshift(Object.assign({ map: mapId, at }, e));
      }
      for (const [id, [who, o, lines]] of Object.entries(this.barks)) G.barks["pp_" + id] = Object.assign({ who, map: mapId }, o, { lines });
      if (G.ppEnsure) G.ppEnsure();
      return true;
    },
  };
  G.scripts.pp_mo_talk = [
    say("Mo", "Mo. It's my bar. What'll it be?"),
    IF("hour>=1&hour<3", [say("Mo", "Last call was a while ago. I'll say it again. You missed the first one.")],
      [say("Mo", "Draft's cold. Bottles are colder. The pickled eggs are a dare.")]),
  ];
})();

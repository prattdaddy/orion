// ORION Retro expansion, P1: Systems (content/x/10_systems.js). Prefix sy_. No maps, no quests.
// Defines: 12 Disciplines + 48 skills (bible §4.2), Resolve moves + defaults (§4.3), kinds/weak/resist patches (§4.4),
// status-cure consumables (§4.5), guest Evan (§4.6), every equipment item and charm (§5).
//
// Equipment numbers: the bible's ids, names, slots, owners and stat *shapes* are kept. Magnitudes are rescaled so each tier
// is sized against core.js growth at the level that tier is reached (T1 lv2, T2 lv4, T3 lv6, T4 lv9, T5 lv11, T6 lv14,
// T7 lv17, T8 lv21). A weapon's main stat gives about 1.4x damage against that tier's normal foes; armor cuts physical
// damage by about a third. The bible's raw table had a T8 tool at ~1.75x damage and T8 armor near damage immunity
// (party DEF ~60 vs foe ATK*2 ~60), because DEF is subtracted before the multiplier.
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "quests", "disciplines", "portraits", "party"]) G[k] = G[k] || {};

  const ALL4 = ["orion", "elise", "nadia", "cal"];
  const st = (id, chance, turns) => (turns ? { id, chance, turns } : { id, chance });
  const addKey = (o, k, v) => { if (o && o[k] === undefined) o[k] = v; };

  // =====================================================================================================
  // 1. Discipline skills (48). DP thresholds are the same for every Discipline: 0 / 40 / 120 / 250.
  // =====================================================================================================
  Object.assign(G.skills, {
    // ---- 1. Workaday (Evan Cole)
    sy_wk_1: { name: "Thing in Front of You", mp: 3, target: "enemy", type: "dmg", stat: "atk", power: 1.7, kind: "logic", desc: "One fault at a time." },
    sy_wk_2: { name: "It's Tuesday", mp: 5, target: "self", type: "buff", buff: { def: 1.5 }, turns: 3, status: st("sure", 1, 2), desc: "It's not fair. It's Tuesday." },
    sy_wk_3: { name: "Browns by Three", mp: 8, target: "enemy", type: "debuff", buff: { atk: 0.7 }, turns: 3, status: st("rattled", 0.4), desc: "He calls it every week. Enemy ATK down." },
    sy_wk_4: { name: "Tomorrow Morning", mp: 12, target: "allies", type: "buff", buff: { def: 1.3 }, turns: 3, status: st("sure", 1, 3), desc: "What do you want me to do tomorrow morning? This." },

    // ---- 2. Recess Duty (Leah Mercer)
    sy_rd_1: { name: "Ice Pack", mp: 4, target: "ally", type: "heal", stat: "wit", power: 2.6, kind: "warmth", desc: "Wrapped in a paper towel. Hold it there. Restores HP." },
    sy_rd_2: { name: "Line Up", mp: 6, target: "allies", type: "buff", buff: { spd: 1.3 }, turns: 4, desc: "Single file. Hands to yourselves." },
    sy_rd_3: { name: "Nosebleed Protocol", mp: 9, target: "ally_any", type: "revive", power: 0.4, desc: "Head forward, not back. Pinch." },
    sy_rd_4: { name: "Everybody Gets One", mp: 14, target: "allies", type: "heal", stat: "wit", power: 2.2, kind: "warmth", desc: "If one kid gets a sticker, everybody gets a sticker. Restores party HP." },

    // ---- 3. Pastoral (Father Kline)
    sy_pa_1: { name: "Stay in the Room", mp: 4, target: "ally", type: "heal", stat: "wit", power: 2.4, kind: "faith", desc: "Don't fix it. Sit down. Restores HP." },
    sy_pa_2: { name: "We Don't Know", mp: 6, target: "enemy", type: "dmg", stat: "wit", power: 1.8, kind: "faith", status: st("doubt", 0.3), desc: "It frustrates everyone equally." },
    sy_pa_3: { name: "The Wednesday Thing", mp: 10, target: "allies", type: "buff", buff: { def: 1.3 }, turns: 3, status: st("sure", 1, 2), desc: "Four chairs. Coffee. Nobody has to be right." },
    sy_pa_4: { name: "Benediction", mp: 16, target: "allies", type: "heal", stat: "wit", power: 2.6, kind: "faith", desc: "Go in peace. Drive carefully. It's icy. Restores party HP." },

    // ---- 4. Night Shift (Darlene Pruitt)
    sy_ns_1: { name: "Put It in the Log", mp: 3, target: "enemy", type: "debuff", buff: { def: 0.75 }, turns: 4, kind: "evidence", desc: "Time, reading, initials. Enemy DEF down." },
    sy_ns_2: { name: "Three A.M. Coffee", mp: 5, target: "ally", type: "buff", buff: { spd: 1.4 }, turns: 3, desc: "From the pot nobody admits to making. SPD up." },
    sy_ns_3: { name: "Nobody Comes to My Bench", mp: 8, target: "enemies", type: "dmg", stat: "wit", power: 1.3, kind: "logic", status: st("static", 0.3), desc: "My bench always passes." },
    sy_ns_4: { name: "Went Home", mp: 10, target: "enemies", type: "debuff", buff: { atk: 0.7 }, turns: 3, status: st("rattled", 0.3), desc: "Thirty-seven years of nights. She always went home." },

    // ---- 5. Mechanic (Cal Rourke)
    sy_me_1: { name: "Wrench", mp: 3, target: "enemy", type: "dmg", stat: "atk", power: 1.8, kind: "cold", desc: "Three-eighths. It's always three-eighths." },
    sy_me_2: { name: "Under the Hood", mp: 5, target: "enemy", type: "debuff", buff: { def: 0.65 }, turns: 3, kind: "fact", desc: "Pop the hood. Look before you guess. Enemy DEF down." },
    sy_me_3: { name: "Jump Start", mp: 10, target: "ally_any", type: "revive", power: 0.5, desc: "Red to red. Black to ground. Don't lick anything." },
    sy_me_4: { name: "Byrd", mp: 12, target: "enemies", type: "dmg", stat: "atk", power: 1.5, status: st("rattled", 0.4), desc: "The mouse was fine. Everything else was surprised." },

    // ---- 6. Skeptic (Elise Warren)
    sy_sk_1: { name: "Doubt It", mp: 3, target: "enemy", type: "dmg", stat: "wit", power: 1.5, kind: "logic", desc: "Starting with your own numbers." },
    sy_sk_2: { name: "Burden of Proof", mp: 6, target: "enemy", type: "debuff", buff: { atk: 0.7 }, turns: 3, status: st("doubt", 0.5), desc: "It's on you. It was always on you. Enemy ATK down." },
    sy_sk_3: { name: "Retraction", mp: 10, target: "enemy", type: "dmg", stat: "wit", power: 2.6, kind: "fact", desc: "She found it herself. She said so in print." },
    sy_sk_4: { name: "Razor", mp: 14, target: "enemies", type: "dmg", stat: "wit", power: 1.7, kind: "logic", desc: "The simplest explanation that fits all of it. Not most of it." },

    // ---- 7. Surveyor (Martin Keene)
    sy_su_1: { name: "Backsight", mp: 3, target: "enemy", type: "debuff", buff: { def: 0.75 }, turns: 4, kind: "fact", desc: "Shoot back to the last known point. Enemy DEF down." },
    sy_su_2: { name: "Close the Loop", mp: 7, target: "enemy", type: "dmg", stat: "wit", power: 2.0, kind: "fact", desc: "End where you started. Then see how far off you are." },
    sy_su_3: { name: "Arguing with a Decimal", mp: 9, target: "enemy", type: "dmg", stat: "wit", power: 1.2, kind: "cold", status: st("doubt", 0.6), desc: "Point three one feet. For forty years." },
    sy_su_4: { name: "Within Tolerance", mp: 15, target: "allies", type: "buff", buff: { atk: 1.25, wit: 1.25 }, turns: 4, desc: "Closed." },

    // ---- 8. Reporter (Nadia Reyes)
    sy_re_1: { name: "Two Sources", mp: 4, target: "enemy", type: "dmg", stat: "atk", power: 1.8, kind: "evidence", desc: "Somebody who saw it, and somebody who didn't hear it from the first somebody." },
    sy_re_2: { name: "Screenshot First", mp: 5, target: "enemy", type: "debuff", buff: { def: 0.7 }, turns: 3, status: st("blind", 0.3), desc: "Then report." },
    sy_re_3: { name: "On Background", mp: 8, target: "self", type: "buff", buff: { spd: 1.5 }, turns: 3, status: st("sure", 1, 2), desc: "Not for attribution. SPD up." },
    sy_re_4: { name: "Run the Correction", mp: 16, target: "enemy", type: "dmg", stat: "atk", power: 3.0, kind: "evidence", desc: "Page one this time." },

    // ---- 9. Archivist (Doug, the page)
    sy_ar_1: { name: "Request Slip", mp: 3, target: "enemy", type: "dmg", stat: "atk", power: 1.4, kind: "evidence", desc: "Box, folder, item. Pencil only." },
    sy_ar_2: { name: "Lunch in the Stacks", mp: 5, target: "ally", type: "heal", stat: "wit", power: 2.4, desc: "The only quiet room in the city. Restores HP." },
    sy_ar_3: { name: "Provenance", mp: 9, target: "enemies", type: "dmg", stat: "wit", power: 1.3, kind: "evidence", status: st("static", 0.3), desc: "Who held it, and when, and what they signed." },
    sy_ar_4: { name: "Drift to the Back", mp: 12, target: "enemy", type: "debuff", buff: { atk: 0.6, def: 0.6 }, turns: 4, desc: "Bottom shelf, back row, behind the box behind the box. Enemy ATK and DEF down." },

    // ---- 10. Need to Know (Daniel Cho)
    sy_nk_1: { name: "Redact", mp: 4, target: "enemy", type: "dmg", stat: "wit", power: 1.2, kind: "evidence", status: st("blind", 0.6), desc: "A black bar, ruler-straight." },
    sy_nk_2: { name: "Lanyard and a Sandwich", mp: 6, target: "ally", type: "heal", stat: "wit", power: 2.2, desc: "It's what we give people. Restores HP." },
    sy_nk_3: { name: "Reclassify", mp: 10, target: "enemies", type: "debuff", buff: { wit: 0.6 }, turns: 3, desc: "Same pages. Different stamp. Enemy WIT down." },
    sy_nk_4: { name: "You Read the Appendix", mp: 16, target: "enemy", type: "dmg", stat: "wit", power: 3.2, kind: "logic", desc: "Nobody reads the appendix. You read the appendix." },

    // ---- 11. Vigil (Sister Agnese)
    sy_vi_1: { name: "Pencil", mp: 3, target: "enemy", type: "debuff", buff: { atk: 0.75 }, turns: 3, desc: "No pens. Enemy ATK down." },
    sy_vi_2: { name: "Maintenance", mp: 6, target: "ally", type: "heal", stat: "wit", power: 2.6, kind: "faith", desc: "Descale the kettle. Sew the next signature. Restores HP." },
    sy_vi_3: { name: "Keep Coming to Work", mp: 10, target: "allies", type: "buff", buff: { def: 1.2 }, turns: 3, status: st("sure", 1, 3), desc: "The books didn't know." },
    sy_vi_4: { name: "Linen No. 18", mp: 16, target: "enemies", type: "dmg", stat: "wit", power: 1.8, kind: "faith", desc: "One signature at a time." },

    // ---- 12. Navigator (Ingrid Halvorsen)
    sy_na_1: { name: "Dead Reckoning", mp: 4, target: "enemy", type: "dmg", stat: "wit", power: 1.8, kind: "cold", desc: "Heading, speed, time. Written down by hand." },
    sy_na_2: { name: "Radio Check", mp: 6, target: "allies", type: "heal", stat: "wit", power: 1.6, kind: "warmth", desc: "Every hour. Then every two. Then when someone remembers." },
    sy_na_3: { name: "Whiteout Drill", mp: 10, target: "allies", type: "buff", buff: { def: 1.4 }, turns: 4, desc: "Hand on the line. Count out loud. Party DEF up." },
    sy_na_4: { name: "Someone Remembers", mp: 18, target: "ally_any", type: "revive", power: 1.0, desc: "Nineteen hundred. Same channel." },
  });

  // =====================================================================================================
  // 2. The twelve Disciplines
  // =====================================================================================================
  const dsk = (p) => [[0, p + "_1"], [40, p + "_2"], [120, p + "_3"], [250, p + "_4"]];
  Object.assign(G.disciplines, {
    workaday: { name: "Workaday", mentor: "Evan Cole", desc: "Fix the thing in front of you. The sky can get in line.",
      mods: { def: 1.15, hp: 1.10 }, who: ALL4.concat(["evan"]), skills: dsk("sy_wk") },
    recess_duty: { name: "Recess Duty", mentor: "Leah Mercer", desc: "Eleven years of elementary-school nosebleeds. Nobody panics.",
      mods: { wit: 1.10, def: 1.10, spd: 1.05 }, who: ALL4, skills: dsk("sy_rd") },
    pastoral: { name: "Pastoral", mentor: "Father Kline", desc: "Most of this job is staying in the room after the question.",
      mods: { wit: 1.15, def: 1.05 }, who: ALL4, skills: dsk("sy_pa") },
    night_shift: { name: "Night Shift", mentor: "Darlene Pruitt", desc: "Write down what happened. Then it happened. Then go home.",
      mods: { spd: 1.10, wit: 1.10, mp: 1.15 }, who: ALL4, skills: dsk("sy_ns") },
    mechanic: { name: "Mechanic", mentor: "Cal Rourke", desc: "Pop the hood. Look before you guess.",
      mods: { atk: 1.15, def: 1.10 }, who: ALL4, skills: dsk("sy_me") },
    skeptic: { name: "Skeptic", mentor: "Elise Warren", desc: "Find your own error first.",
      mods: { wit: 1.15, def: 1.05 }, who: ALL4, skills: dsk("sy_sk") },
    surveyor: { name: "Surveyor", mentor: "Martin Keene", desc: "You'd be amazed how much of it is arguing with a decimal.",
      mods: { wit: 1.10, atk: 1.05, spd: 1.05 }, who: ALL4, skills: dsk("sy_su") },
    reporter: { name: "Reporter", mentor: "Nadia Reyes", desc: "Two sources. Then a third, because the second one was the first one's cousin.",
      mods: { spd: 1.15, atk: 1.05 }, who: ALL4, skills: dsk("sy_re") },
    archivist: { name: "Archivist", mentor: "Doug, the page", desc: "Things nobody asks for drift to the back. Mostly not literally.",
      mods: { wit: 1.10, def: 1.10, mp: 1.10 }, who: ALL4, skills: dsk("sy_ar") },
    need_to_know: { name: "Need to Know", mentor: "Daniel Cho", desc: "Fourteen years of people who read the first line.",
      mods: { wit: 1.15, def: 1.10 }, who: ALL4, skills: dsk("sy_nk") },
    vigil: { name: "Vigil", mentor: "Sister Agnese", desc: "Most of faith is maintenance.",
      mods: { wit: 1.10, def: 1.15, hp: 1.05 }, who: ALL4, skills: dsk("sy_vi") },
    navigator: { name: "Navigator", mentor: "Ingrid Halvorsen", desc: "Trust the compass you can check. Write the time down by hand.",
      mods: { spd: 1.10, def: 1.15, hp: 1.10 }, who: ALL4, skills: dsk("sy_na") },
  });

  // =====================================================================================================
  // 3. Resolve moves (free; used when the Resolve gauge is full)
  // =====================================================================================================
  Object.assign(G.skills, {
    sy_rs_third_repair: { name: "Third Repair", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 3.0, kind: "logic", desc: "Three genuine faults. It survives. So do you." },
    sy_rs_error_budget: { name: "Error Budget", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 2.2, kind: "logic", desc: "Every number has a budget." },
    sy_rs_on_record: { name: "On the Record", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 3.2, kind: "evidence", desc: "Say that again. Slower." },
    sy_rs_whole_drive: { name: "The Whole Drive", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 2.0, kind: "fact", desc: "Forty gigabytes, all at once." },
    sy_rs_gate: { name: "Gate Motor", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 2.8, desc: "Rain isn't a personal insult." },
    // upgrades, taught by quests with ["resolve", member, skill]
    sy_rs_dinner: { name: "Dinner's at Seven", mp: 0, target: "allies", type: "heal", stat: "wit", power: 5.0, kind: "warmth", desc: "Cloud Gray, two coats. Come eat." },
    sy_rs_idk: { name: "I Don't Know", mp: 0, target: "allies", type: "buff", buff: { atk: 1.4, wit: 1.4, def: 1.3 }, turns: 4, status: st("sure", 1, 4), desc: "Just say it to her next time." },
    sy_rs_wonderful: { name: "Wonderful", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 3.0, kind: "logic", status: st("rattled", 0.5), desc: "That's an idiotic way of saying it. But yes." },
    sy_rs_page_one: { name: "Correction, Page One", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 4.5, kind: "evidence", status: st("doubt", 1), desc: "Above the fold, with his name spelled right." },
    sy_rs_beautiful: { name: "Beautiful Nothing", mp: 0, target: "allies", type: "heal", stat: "wit", power: 4.0, kind: "warmth", desc: "Nothing out here, Cally. Just the most beautiful nothing you ever saw." },
  });
  // Defaults per bible §4.3 / §9.1 (P1 sets them). Upgrades override at runtime via ["resolve", id, skill].
  for (const [id, rs] of [["orion", "sy_rs_third_repair"], ["elise", "sy_rs_error_budget"], ["nadia", "sy_rs_on_record"], ["cal", "sy_rs_whole_drive"]])
    if (G.party[id]) G.party[id].resolve = rs;

  // =====================================================================================================
  // 4. Guest party member: Evan (Act I, qar_gate_motor only). Look "evan" is defined in core.js.
  // =====================================================================================================
  if (!G.party.evan) G.party.evan = { name: "Evan", cls: "Maintenance", look: "evan",
    base: { hp: 52, mp: 8, atk: 12, def: 8, wit: 6, spd: 7 }, grow: { hp: 10, mp: 2, atk: 2.2, def: 1.5, wit: 1.0, spd: 0.9 },
    learn: [[1, "sy_wk_1"], [3, "sy_wk_2"]], resolve: "sy_rs_gate" };
  G.looks.evan = G.looks.evan || { hair: "#3a2a1a", skin: "#f0c8a2", shirt: "#c08a2a", pants: "#2e3440", style: "short" };

  // =====================================================================================================
  // 5. Kinds on existing party skills, weak/resist on existing enemies (§4.4). Adds keys only.
  // =====================================================================================================
  for (const [id, k] of Object.entries({ measure: "logic", kill_version: "fact", third_check: "logic", bare_hand: "warmth", star_fix: "logic", maser: "logic",
    new_metric: "logic", files_not_adj: "evidence", trace: "evidence", source_check: "evidence", expose: "evidence", dig: "fact", forty_gigs: "fact", debunk: "fact" }))
    addKey(G.skills[id], "kind", k);

  const fam = (ids, weak, resist) => { for (const id of ids.split(" ")) { const e = G.enemies[id]; if (!e) continue; addKey(e, "weak", weak.slice()); if (resist) addKey(e, "resist", resist.slice()); } };
  fam("ar_rumor ar_old_map ar_forum w_misquote w_legend w_relic rome_relic rome_gloss lev_rumor", ["fact"]);
  fam("ar_prophecy", ["fact"], ["faith"]);
  fam("ar_static ar_hum ar_hiccup ar_ground_loop ar_clock_skew ar_cable_delay ar_night_static ar_ghost ar_multipath ar_drift ar_blur ar_handshake ar_query ar_shimmer south_readout south_stardrift south_sundog lev_mirage", ["logic"]);
  fam("ar_forgery ar_deepfake ar_leak ar_reader w_redaction dc_misfile dc_redline dc_routing dc_clearance dc_reclass rome_marginalia rome_lacuna lev_palimpsest", ["evidence"]);
  fam("ar_hot_take ar_clip ar_shill w_callin dc_spin ar_dox", ["cold"], ["warmth"]);
  fam("ar_echo w_dead_air", ["warmth", "faith"]); // §4.1: faith beats dead air and echoes (combat pass 11/24)
  fam("ar_overload dc_tail w_tail", ["warmth"]); // south_doubt sets its own kinds (abroad.js)
  fam("w_whiteout w_sastrugi south_whiteout south_katabatic south_sastrugi south_frostbite", ["warmth"], ["cold"]);
  fam("ar_debunker", ["evidence"], ["faith"]);
  fam("rome_certainty", ["warmth"], ["fact", "logic"]);
  // bosses
  fam("ar_tidy", ["fact"], ["logic"]);
  fam("ar_version", ["fact"], ["faith"]);
  fam("ar_seven ar_confession dc_redaction rome_seven rome_shipday rome_copyerr", ["evidence"]);
  fam("ar_replies", ["cold"], ["warmth"]);
  fam("ar_final_report", ["evidence"], ["fact"]);
  fam("lev_translation", ["fact"], ["evidence"]);
  fam("south_fold", ["warmth"], ["cold"]);

  // =====================================================================================================================
  // 5b. Bestiary text for base enemies that have none (approved, round two). Add-only: never overwrites a desc.
  //     Enemies from later packages (20_+) can't be reached here at load time; their owners write their own.
  // =====================================================================================================================
  for (const [id, d] of Object.entries({
    // Arden, Act I-II: the signal
    ar_static: "Snow on the scope. It isn't saying anything. It just won't stop not saying it.",
    ar_hum: "Sixty cycles, all the way down. Every cable in the building carries a little of it home.",
    ar_rumor: "Somebody heard somebody say. It arrives already sure.",
    ar_hiccup: "Satellite hiccup. Put it in the log and go home.",
    ar_ground_loop: "Two grounds that disagree by half a volt, arguing through your shield braid.",
    ar_clock_skew: "Two clocks, both confident, a few microseconds apart. Neither will go first.",
    ar_cable_delay: "Every metre of coax is five nanoseconds. Somebody forgot to count the coil behind the rack.",
    ar_night_static: "The band opens after dark and lets in everything from three states away.",
    ar_ghost: "A signal where there shouldn't be one. Usually a reflection. Usually.",
    ar_multipath: "The same signal arriving twice, late the second time, off the side of a building.",
    ar_drift: "Off by a little more every hour, and very polite about it.",
    ar_tidy: "An explanation that fits most of it beautifully and needs you to stop asking about the rest.",
    // Cal's forty gigabytes
    ar_blur: "A light in the sky, photographed at night through a windshield. It could be anything. It would like to be something.",
    ar_old_map: "A map with a coastline nobody has found since. Copied from a map that copied it.",
    ar_handshake: "Two systems agreeing to talk and then never quite doing it. It retries forever.",
    ar_prophecy: "Each link quotes the one before it. None of them quotes anything else.",
    ar_forum: "Page forty-one of a thread. Everyone on it has read the first post. Nobody has read the source.",
    ar_version: "The story exactly as you wanted it, with every inconvenient part sanded off. It's very comfortable.",
    // the desert road
    ar_reader: "A plate camera on a pole in the middle of nowhere. It reads everything and asks nothing.",
    ar_shimmer: "Hot air over asphalt, bending the road into water. It's always just ahead.",
    ar_query: "A database lookup with somebody's login on it. It knows that, not why.",
    ar_seven: "14:02 to 14:09. Seven minutes from a camera to a desk. It proves someone looked, and how fast.",
    // Act V: the internet arrives
    ar_echo: "Your own words, repeated back to you a little louder and a little wrong.",
    ar_overload: "Four hundred notifications. Every one of them needs you right now.",
    ar_dox: "Your address, your car, your wife's school. Posted helpfully.",
    ar_hot_take: "Formed in eleven seconds. Defended for eleven days.",
    ar_shill: "One word, all capitals, and it settles every argument it's in.",
    ar_clip: "Nine seconds of a forty-minute answer. The nine seconds are real.",
    ar_replies: "Ten thousand replies, none of them to you. They're replying to each other about you.",
    ar_deepfake: "Your face, your voice, a sentence you never said. It blinks wrong.",
    ar_leak: "An anonymous source with a very specific agenda and no name.",
    ar_forgery: "A real letterhead and a fake signature. A document proves what someone wrote. This one proves someone wanted you to think so.",
    ar_debunker: "It's disproved you before you finished the sentence. It didn't read the sentence.",
    ar_confession: "A man confessing to everything, on camera, in ninety seconds. He blinks like nobody born.",
    ar_final_report: "Every question answered, in order, with an index. It has never once been wrong, because it has never once been checked.",
    // the road west
    w_redaction: "A black bar with opinions. Whatever was under it is now a rectangle.",
    w_tail: "Two car lengths back, every exit. Probably going the same way. Probably.",
    w_callin: "First-time caller, long-time listener. Has a theory and four minutes.",
    w_misquote: "Something somebody almost said, credited to somebody who never said it.",
    w_legend: "Bigger every time it's told. Never once measured.",
    w_relic: "A piece of the real thing, according to the man selling it.",
    w_whiteout: "No up, no down, no horizon. Just a very bright opinion that you're lost.",
    w_sastrugi: "Ridges the wind carved and left for you to trip over.",
    w_dead_air: "Seven seconds of nothing on a station that's supposed to be talking.",
    // Washington
    dc_misfile: "Right box. Wrong row. Wrong floor. It has been waiting since the spring review.",
    dc_redline: "Tracked changes, all of them, and nobody accepting any.",
    dc_routing: "Initial and pass. Initial and pass. Nobody keeps it.",
    dc_tail: "A man in a lanyard who keeps turning up. It's a small city if you only go to four buildings.",
    dc_spin: "Not a lie. A lie would have to commit.",
    dc_clearance: "It knows what you're allowed to know. It isn't allowed to tell you.",
    dc_reclass: "Same pages. New stamp. Another twenty-five years.",
    dc_redaction: "Every line on the page, gone black at once. What's under it is a guess, and guessing is how it wins.",
    // Rome and the Levant
    rome_marginalia: "A note in the margin from 1790 that is very sure of itself.",
    rome_lacuna: "A gap where the page used to be. Everyone who reads it fills it in differently.",
    rome_gloss: "A comment on a comment on a line nobody reads any more.",
    rome_relic: "Medieval bone, nineteenth-century certificate, gift-shop lighting.",
    rome_certainty: "It doesn't argue. It agrees with you, all the way down.",
    rome_seven: "A seven made by a man who didn't cross them, read by a man who didn't ask.",
    rome_shipday: "At sea the day began at noon. Ashore it began at midnight. This one began whenever it liked.",
    rome_copyerr: "Most corrections are this. It would like you to think all of them are.",
    lev_palimpsest: "Scraped clean and written over. The old words are still in there, sulking.",
    lev_mirage: "Water on the road ahead. Hot air, bending light. Always just over the next rise.",
    lev_rumor: "Heard at one stall, improved at the next, sold at the third.",
    lev_translation: "Every word right. The sentence wrong.",
    // the South (nothing about the sky: bible 1.2.4)
    south_whiteout: "No horizon, no shadow, no ground you can trust. The rope is the only fact.",
    south_katabatic: "Cold air falling off the plateau because it's heavier than you. It has a long way to fall.",
    south_readout: "A number on a screen, perfectly confident, two kilometres wrong.",
    south_sastrugi: "Wind-carved ridges as hard as kerb stone, all pointing one way, none of it yours.",
    south_frostbite: "First it hurts. Then it doesn't. The second part is the problem.",
    south_stardrift: "A position that wanders while you take it. Write down the time. Write down the wander.",
    south_sundog: "Two false suns either side of the real one. Ice crystals. Beautiful, and it knows it.",
    south_fold: "Where the coordinates turn back on themselves. Not a place. A disagreement.",
  })) addKey(G.enemies[id], "desc", d);

  // =====================================================================================================
  // 6. Consumables (§4.5)
  // =====================================================================================================
  Object.assign(G.items, {
    sy_antacid: { name: "Antacid", kind: "use", effect: { cure: ["doubt"] }, price: 30, desc: "Settles it. Not the question. Your stomach. Cures Doubt." },
    sy_eye_drops: { name: "Eye Drops", kind: "use", effect: { cure: ["blind"] }, price: 30, desc: "Two drops each. Blink. Cures Blind." },
    // Not the core Ground Strap (static only, $15): the braided one also steadies your hands. Same id; shops keep it.
    sy_ground_strap: { name: "Braided Ground Strap", kind: "use", effect: { cure: ["static", "rattled"], hp: 40 }, price: 35, desc: "Braided copper, a clip at each end. Clip it to something that isn't you and breathe out. Cures Static and Rattled, restores 40 HP." },
    sy_chamomile: { name: "Chamomile", kind: "use", effect: { cure: ["rattled"] }, price: 25, desc: "A tea bag in a paper cup. Cures Rattled." },
    sy_slice_unknown: { name: "Slice of the Unknown", kind: "use", effect: { hp: 500, cure: "all" }, desc: "It's whatever you think it is. Restores 500 HP and cures everything." },
    sy_espresso: { name: "Espresso, On the House", kind: "use", effect: { mp: 35 }, desc: "He didn't charge you. He'll deny it. Restores 35 Focus." },
    sy_cruller: { name: "Ray's Cruller", kind: "use", effect: { hp: 120 }, price: 12, desc: "Ray makes them at four. Kim sells them at six. Restores 120 HP." },
    sy_thermos: { name: "Thermos of Lantern Coffee", kind: "use", effect: { hpAll: 90 }, price: 60, desc: "Sarah filled it. The clock was four minutes fast. Restores 90 HP to everyone." },
  });

  // =====================================================================================================
  // 7. Equipment (§5). eq(id, name, kind, who, stats, price, desc)
  // =====================================================================================================
  const eq = (id, name, kind, who, stats, price, desc) => {
    G.items[id] = Object.assign({ name, kind, stats, desc }, who ? { who: [who] } : {}, price ? { price } : {});
  };

  // ---- Orion (Engineer): tools and jackets
  eq("sy_screwdriver", "Pocket Screwdriver", "weapon", "orion", { atk: 3 }, 40, "From the junk drawer. Flathead on one end, Phillips if you flip the bit.");
  eq("sy_multimeter", "Multimeter", "weapon", "orion", { atk: 5, wit: 3 }, 120, "Auto-ranging. The leads are older than the meter.");
  eq("sy_tone_probe", "Tone Probe Kit", "weapon", "orion", { atk: 7, wit: 4 }, 300, "Put the tone on one end. Find it at the other. Usually.");
  eq("sy_torque_wrench", "Torque Wrench", "weapon", "orion", { atk: 9, wit: 3 }, 600, "Click means stop. Cal says most people don't stop.");
  eq("sy_scope_probe", "Scope Probe, 100 MHz", "weapon", "orion", { atk: 11, wit: 7 }, 1100, "Ground clip short. Tip clean. See what's actually there.");
  eq("sy_rubidium", "Rubidium Reference (DO NOT TOUCH)", "weapon", "orion", { atk: 13, wit: 9 }, 1500, "Evan: 'They're auditing the cage. I'd rather it was stolen by you.'");
  eq("sy_survey_level", "Martin's Level", "weapon", "orion", { atk: 15, wit: 10 }, 2000, "Still in calibration. He checked it every Sunday for forty-one years.");
  eq("sy_ice_axe", "Halvorsen's Ice Axe", "weapon", "orion", { atk: 17, wit: 9 }, 3000, "Her own. 'Bring it back. I'll know if you don't.'");
  eq("sy_work_polo", "Work Polo (AFS logo)", "armor", "orion", { def: 2 }, 30, "Arden Field Systems, stitched over the pocket. Three of them, all the same.");
  eq("sy_canvas_jacket", "Duck Canvas Jacket", "armor", "orion", { def: 3 }, 90, "Stiff for a year. Then it's the only jacket.");
  eq("sy_hivis", "Hi-Vis Vest", "armor", "orion", { def: 4, spd: 2 }, 200, "Evan's spare. Says CAMPUS MAINT on the back, in marker.");
  eq("sy_esd_coat", "ESD Lab Coat", "armor", "orion", { def: 5, wit: 3 }, 380, "Static-dissipative. Not static-proof. Read the tag.");
  eq("sy_collared", "Collared Shirt, On Purpose", "armor", "orion", { def: 6, wit: 2 }, 1300, "Leah ironed it. 'On purpose. In Washington. Call me when you get there. Actually call.'");
  eq("sy_peacoat", "Wool Peacoat", "armor", "orion", { def: 7 }, 1500, "Heavier than it looks. The tailor did not ask what he does.");
  eq("sy_wkrd_jacket", "Gene Hale's WKRD Jacket", "armor", "orion", { def: 8, wit: 4 }, 2000, "WKRD 1340 on the back. Thirty-one years of weather in the lining.");
  eq("sy_red_parka", "Station-Issue Red Parka", "armor", "orion", { def: 10, hp: 40 }, 2800, "Red so they can find you. Name tape on the chest, blank.");

  // ---- Elise (Astronomer)
  eq("sy_red_flashlight", "Red Flashlight", "weapon", "elise", { wit: 4, atk: 1 }, 40, "Red so your eyes stay dark-adapted. Taped switch.");
  eq("sy_laser_pointer", "Laser Pointer (Class II)", "weapon", "elise", { wit: 7, atk: 2 }, 120, "For pointing at things. Not at aircraft. She has a speech about this.");
  eq("sy_red_pen", "Grading Pen (Red)", "weapon", "elise", { wit: 9, atk: 2 }, 320, "Written on the barrel in her hand: ADJECTIVES.");
  eq("sy_star_atlas", "Star Atlas, 1987", "weapon", "elise", { wit: 11, atk: 3 }, 700, "Spiral-bound. The epoch is out of date. She knows exactly by how much.");
  eq("sy_eyepiece", "Eyepiece, 25 mm", "weapon", "elise", { wit: 13, atk: 3 }, 1200, "Bought from a man who wanted to talk about it for an hour. She let him.");
  eq("sy_loupe", "Copyist's Loupe", "weapon", "elise", { wit: 15, atk: 4 }, 1500, "Ten times. Every letter on the page, one at a time.");
  eq("sy_harold_eyepiece", "Harold's Eyepiece", "weapon", "elise", { wit: 17, atk: 4, spd: 3 }, 2000, "Labeled in a dentist's careful hand: SATERN. GOOD NIGHTS ONLY.");
  eq("sy_maser_card", "Maser Timing Card", "weapon", "elise", { wit: 20, atk: 5 }, 3000, "A hydrogen maser's reference, on one card. It does not care what anyone wants.");
  eq("sy_cardigan", "Cardigan, Elbow Patches", "armor", "elise", { def: 2 }, 30, "The elbows went first. She had them patched, not replaced.");
  eq("sy_obs_fleece", "Observatory Fleece", "armor", "elise", { def: 3 }, 160, "WARREN OBSERVATORY over the heart. The roof gets cold by midnight.");
  eq("sy_pocket_coat", "Lab Coat, Pocket Protector", "armor", "elise", { def: 4, wit: 2 }, 340, "Four pens. One works. She knows which.");
  eq("sy_dept_windbreaker", "Physics Dept. Windbreaker", "armor", "elise", { def: 5 }, 600, "From Priya. Size L, because that's what they had extras of.");
  eq("sy_conf_blazer", "Conference Blazer", "armor", "elise", { def: 6 }, 1300, "For being taken seriously in a room with a projector.");
  eq("sy_linen_duster", "Linen Duster", "armor", "elise", { def: 7 }, 1600, "Wrinkles in five minutes. Supposed to.");
  eq("sy_thermal", "Thermal Underlayer", "armor", "elise", { def: 8, hp: 30 }, 2000, "Nobody sees it. That's the point.");
  eq("sy_borrowed_parka", "Down Parka (Halvorsen's Spare)", "armor", "elise", { def: 10, hp: 30 }, 2800, "Ugly. Works. IH inside the collar, in the same hand as the radio log.");

  // ---- Nadia (Analyst)
  eq("sy_legal_pad", "Legal Pad", "weapon", "nadia", { atk: 3, wit: 1 }, 40, "Yellow, ruled, half full of other people's exact words.");
  eq("sy_microcassette", "Microcassette Recorder", "weapon", "nadia", { atk: 5, spd: 1 }, 140, "She says when it's on. Every time.");
  eq("sy_steno", "Steno Pad, Reporter's", "weapon", "nadia", { atk: 7, spd: 2 }, 320, "Spiral on top. Fits a back pocket. Shorthand nobody else can read.");
  eq("sy_foia", "Records Request (Stamped)", "weapon", "nadia", { atk: 9, spd: 3 }, 600, "RECEIVED, with a date. Not GRANTED. Yet.");
  eq("sy_long_lens", "Long-Lens Camera", "weapon", "nadia", { atk: 10, wit: 2 }, 1200, "Three hundred millimeters. From across the street is still the record.");
  eq("sy_dictionary", "Rania's Dictionary", "weapon", "nadia", { atk: 12, wit: 4 }, 1500, "Three languages, one margin. Every word has a second meaning penciled in.");
  eq("sy_page_eleven", "\"Page Eleven\" (Framed)", "weapon", "nadia", { atk: 14, spd: 5 }, 2000, "The correction, under the obituaries. She had it framed so she'd have to look at it.");
  eq("sy_sat_phone", "Satellite Phone (No Signal)", "weapon", "nadia", { atk: 16, spd: 6 }, 3000, "Heavy. Expensive. Right now, a brick with an antenna.");
  eq("sy_thrift_blazer", "Thrift-Store Blazer", "armor", "nadia", { def: 2, spd: 1 }, 30, "Four dollars. Fits like it was forty.");
  eq("sy_rain_shell", "Rain Shell", "armor", "nadia", { def: 3 }, 110, "Packs into its own pocket. Never quite packs back.");
  eq("sy_postal_satchel", "Ruth's Postal Satchel", "armor", "nadia", { def: 4, hp: 15 }, 250, "Thirty years of Arden's mail. The strap has been re-sewn twice.");
  eq("sy_newsroom_cardigan", "Newsroom Cardigan", "armor", "nadia", { def: 5 }, 800, "The newsroom is kept at sixty-four degrees. Everyone owns one.");
  eq("sy_trench", "Trench, Dry-Clean Only", "armor", "nadia", { def: 6, spd: 2 }, 1400, "She has never dry-cleaned it.");
  eq("sy_linen_overshirt", "Linen Overshirt", "armor", "nadia", { def: 7 }, 1500, "Levant linen. The market sells them and Rania gives them away. Roll the sleeves twice.");
  eq("sy_gore_shell", "Shell Jacket", "armor", "nadia", { def: 8 }, 2100, "Bought for a flood story in 2013. The press tag is still on the zip.");
  eq("sy_press_parka", "Expedition Shell, PRESS", "armor", "nadia", { def: 10, hp: 30 }, 2800, "PRESS on the back in reflective letters. Out here it means 'also cold'.");

  // ---- Cal (Archivist)
  eq("sy_tire_iron", "Tire Iron", "weapon", "cal", { atk: 4 }, 40, "Lug wrench on one end, pry bar on the other. Mostly used as the second.");
  eq("sy_socket_set", "Socket Set, Mostly Complete", "weapon", "cal", { atk: 6 }, 140, "Missing the 10 mm. Everyone's is missing the 10 mm.");
  eq("sy_breaker_bar", "Breaker Bar", "weapon", "cal", { atk: 8 }, 360, "For the bolt that's been there since the Carter administration.");
  eq("sy_pamphlet_box", "Box of Pamphlets", "weapon", "cal", { atk: 10, wit: 2 }, 700, "Cal sells them back to himself.");
  eq("sy_jack_handle", "Floor Jack Handle", "weapon", "cal", { atk: 12 }, 1200, "Three feet of steel. It goes back in the jack, eventually.");
  eq("sy_drive_sock", "The Drive (40 GB, in a Sock)", "weapon", "cal", { atk: 14, wit: 3 }, 1500, "Forty gigabytes. One tube sock. He swung it once. It worked.");
  eq("sy_walt_wrench", "Walt's Ship's Wrench", "weapon", "cal", { atk: 16, def: 3 }, 2000, "Navy issue, 1963. W.R. scratched in the handle with a nail.");
  eq("sy_station_shovel", "Snow Shovel, Station Issue", "weapon", "cal", { atk: 19 }, 3000, "Aluminum blade, wooden handle. Somebody wrote KEEP on it in grease pencil.");
  eq("sy_coveralls", "Coveralls (\"CAL\")", "armor", "cal", { def: 3, hp: 10 }, 30, "Name patch says CAL. Just in case.");
  eq("sy_flannel", "Heavy Flannel", "armor", "cal", { def: 3 }, 100, "Red-and-black. He owns six. They're all this one.");
  eq("sy_lined_cap", "Ball Cap, Lined", "armor", "cal", { def: 4, wit: 1 }, 250, "The foil came out in 2019. The cap remembers.");
  eq("sy_chore_coat", "Canvas Chore Coat", "armor", "cal", { def: 5 }, 700, "Blanket-lined. Smells like the shop, which is fine.");
  eq("sy_surplus_peacoat", "Navy Surplus Peacoat", "armor", "cal", { def: 6 }, 1300, "Somebody's name inked in the collar, faded past reading.");
  eq("sy_deck_jacket", "Walt's Deck Jacket", "armor", "cal", { def: 8, hp: 20 }, 1600, "Too big in the shoulders. It was always going to be.");
  eq("sy_insulated_bibs", "Insulated Bibs", "armor", "cal", { def: 8 }, 2100, "Rated to twenty below. He has tested this in a parking lot.");
  eq("sy_cal_parka", "Station Parka (Too Small)", "armor", "cal", { def: 10, hp: 30 }, 2800, "The last one in the stores. The sleeves stop at his wrists. He doesn't complain.");

  // ---- Charms (anyone unless noted)
  eq("sy_lucky_pen", "Lucky Pen", "charm", "orion", { wit: 2, spd: 1 }, 20, "It wrote 03:17:12 down. It's been lucky since.");
  eq("sy_lucky_pen_checked", "Lucky Pen (Checked)", "charm", "orion", { wit: 5, spd: 2 }, 20, "Returned with a note: checked. It is still a pen. It still wrote it down.");
  eq("sy_stopwatch", "Stopwatch", "charm", null, { spd: 4 }, 150, "Three cycles at Main and Mill. Timed against everyone, it turns out. Equally.");
  eq("sy_paint_chip", "Paint Chip: Cloud Gray", "charm", null, { def: 4, hp: 30 }, 0, "Taped to the study wall since April 2023. Now it's on the wall, all of it.");
  eq("sy_booth_card", "Booth Four Membership Card", "charm", null, { def: 3, wit: 3 }, 0, "Laminated at the library. Signed by Gil, Royce and Bev. Revocable.");
  eq("sy_bottomless_cup", "Bottomless Cup", "charm", null, { mp: 15 }, 0, "Sarah's rule: the cup comes back, the coffee keeps coming.");
  eq("sy_barometer", "Gene's Barometer", "charm", null, { wit: 4, def: 2 }, 0, "Gene kept it on the desk thirty years. Right since he hung it. About Thursdays, anyway.");
  eq("sy_kid_drawing", "BRAEV (Kid's Drawing)", "charm", null, { atk: 3, def: 3 }, 0, "Crayon, from Leah's art room. Spelled the way it was spelled.");
  eq("sy_volcano_ribbon", "Honorable Mention Ribbon", "charm", null, { spd: 3, wit: 2 }, 0, "Josie's volcano. Josie's ribbon. She wanted you to hold it.");
  eq("sy_lanyard", "Daniel's Lanyard", "charm", null, { wit: 5 }, 0, "VISITOR. Escort required. It came with a sandwich.");
  eq("sy_badge_reel", "Contractor's Badge Reel", "charm", null, { def: 4 }, 0, "Tammy's spare. 'Without the badge I'm a woman standing in a lobby.'");
  eq("sy_binoculars", "June's Binoculars", "charm", null, { wit: 4, spd: 2 }, 0, "June's. Dale wanted them to be looking at something.");
  eq("sy_chester_hook", "Chester's Hook", "charm", null, { atk: 5 }, 0, "Bent nearly straight. Chester wore it for years. He has a lot of people counting on him.");
  eq("sy_pocket_testament", "Lyle's Pocket Testament", "charm", null, { def: 3, wit: 3 }, 0, "Soft cover, rubber band. Brother Lyle's address is inside the front.");
  eq("sy_wool_socks", "Wool Socks", "charm", null, { hp: 40 }, 0, "Thick, the color of the flock. Forty-two, by morning.");
  eq("sy_agnese_pencil", "Sister Agnese's Pencil", "charm", null, { wit: 6 }, 0, "HB, sharpened with a knife. No pens.");
  eq("sy_station_mug", "Station Mug", "charm", null, { mp: 20 }, 0, "Chipped. Says VERMONT. Nobody at the station has ever been.");
  eq("sy_laminated_sign", "Laminated Sign", "charm", null, { def: 5, wit: 2 }, 0, "NO, I WILL NOT COMMENT. She made two. She knew.");
  eq("sy_marquee_letter", "The Spare Apostrophe", "charm", null, { atk: 3, spd: 3 }, 0, "Cal: 'Been looking for somewhere to put it for eleven years.'");
  eq("sy_biscuit_tag", "Biscuit's Spare Tag", "charm", null, { spd: 5 }, 0, "IF FOUND, HE IS NOT LOST. HE IS VISITING.");

  // =====================================================================================================
  // 8. Shops: push only onto existing arrays (P3/P5 create cy_service_shop, cy_campus_store, ow_sartoria, ow_optics).
  // =====================================================================================================
  const stock = (shop, ids) => { const s = G.shops[shop]; if (!Array.isArray(s)) return; for (const id of ids) if (!s.includes(id)) s.push(id); };
  stock("ar_mart", ["sy_multimeter", "sy_canvas_jacket", "sy_microcassette", "sy_rain_shell", "sy_steno", "sy_flannel", "sy_chore_coat", "sy_antacid", "sy_eye_drops", "sy_chamomile"]);
  stock("ar_mart_late", ["sy_thermal", "sy_gore_shell", "sy_insulated_bibs", "sy_ground_strap", "sy_thermos"]);
  stock("dc_sundries", ["sy_scope_probe", "sy_star_atlas", "sy_conf_blazer", "sy_newsroom_cardigan", "sy_long_lens", "sy_trench"]);
  stock("south_outfitter", ["sy_sat_phone", "sy_press_parka"]);
  stock("south_stores", ["sy_red_parka", "sy_cal_parka"]);
  stock("lev_market", ["sy_linen_overshirt"]);
  stock("ar_desert_shop", ["sy_surplus_peacoat"]);
})(window.GAME);

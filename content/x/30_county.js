// ORION Retro expansion, package P3: County, College, Cal and Martin.  (content/x/30_county.js, prefix cy_)
// Quests: all 15 qco_. Owns every Night Line radio event (Mercer kitchen, Arden Service, the car).
// Gives the car (qco_oil_change). Teaches mechanic, skeptic, surveyor. Resolves: sy_rs_beautiful (Cal),
// sy_rs_wonderful (Elise), sy_rs_idk (Orion, The Answer).
// Pinned hand-offs SET here: cy_car, cy_cal_loyal, cy_walt_photo, cy_elise_loyal, cy_harold_log, cy_martin_died,
//   cy_martin_closed, cy_dale_done, cy_cole_file, cy_answer_beaten; world markers cy_river, cy_signal_hill,
//   cy_storage, cy_plant_ridge, cy_fence.
// Pinned hand-offs READ here: tn_darlene_key (archive gate), tn_archive_key (flavor), tn_gene_hale (barometer).
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "quests", "disciplines", "portraits"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers (bible §9.0 rule 5, plus local map/script shorthands)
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
  // exact placement, for arrival tiles (a warp lands on the entry tile, so a step event there must sit exactly on it)
  function addEventAt(mapId, e) { const m = G.maps[mapId]; if (!m) return; (m.events = m.events || []).push(e); }
  function addWarp(mapId, w) { const m = G.maps[mapId]; if (!m) return; (m.warps = m.warps || []).push(w); }

  function build(rows, legend) {
    const W = Math.max(...rows.map((r) => r.length));
    const pts = {}, all = {};
    const tiles = rows.map((r, y) => {
      r = r.padEnd(W, "-");
      let out = "";
      for (let x = 0; x < W; x++) {
        const L = (legend || {})[r[x]];
        if (L) { out += L[0]; if (L[1]) { if (!pts[L[1]]) pts[L[1]] = [x, y]; (all[L[1]] = all[L[1]] || []).push([x, y]); } }
        else out += r[x];
      }
      return out;
    });
    return { tiles, pts, all };
  }
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      w, h, g,
      get(x, y) { return x >= 0 && y >= 0 && x < w && y < h ? g[y][x] : null; },
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const rnd = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

  // script shorthands
  const say = (who, t) => ["say", who, t];
  const N = (...lines) => lines.map((t) => ["say", null, t]);
  const S = (who, ...lines) => lines.map((t) => ["say", who, t]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (prompt, opts) => ["choice", prompt, opts];
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const obj = (t) => ["note", t]; // side quests: banner + journal, the main objective stays put
  const call = (s) => ["call", s];
  const Q = (id, op, log) => (log ? ["quest", id, op, log] : ["quest", id, op]);
  const W = (ms) => ["wait", ms || 900];
  const MU = (m) => ["music", m];
  const EM = (who, e) => ["emote", who, e];
  const MV = (who, path, noWait) => (noWait ? ["move", who, path, { wait: false }] : ["move", who, path]);
  const FACE = (who, d) => ["face", who, d];
  const card = (t) => ["card", t];
  const warp = (m, a, b) => (b != null ? ["warp", m, a, b] : a != null ? ["warp", m, a] : ["warp", m]);
  // teach a Discipline to Orion, the mentor's party member (if any), and whoever else is in the party
  const teach = (d, mentor) => [["discipline", "orion", d], ...["elise", "nadia", "cal"].map((m) => (m === mentor ? ["discipline", m, d] : IF("party:" + m, [["discipline", m, d]])))];
  // one-time finds: the script id doubles as its flag (drawn as a chest on an E tile)
  function chest(flag, text, items, gold) {
    G.scripts[flag] = [...N(...[].concat(text)), ...items.map(([i, n]) => give(i, n)), ...(gold ? [["gold", gold]] : []), ["sfx", "item"], set(flag)];
    return flag;
  }
  const chestEv = (x, y, flag) => ({ x, y, on: "act", script: flag, cond: "!" + flag });
  const lookOf = (map, id, fb) => { const n = ((G.maps[map] || {}).npcs || []).find((o) => o.id === id); return (n && n.look) || fb; };
  const port = (name, look) => { if (!G.portraits[name] && G.looks[look]) G.portraits[name] = look; };

  // ===========================================================================
  // Looks and portraits
  // ===========================================================================
  Object.assign(G.looks, {
    cy_dale: { hair: "#b8b8b8", skin: "#e6b994", shirt: "#3a4a6a", pants: "#4a4238", style: "cap" },
    cy_marty: { hair: "#4a3a2a", skin: "#d9a982", shirt: "#7a2a2a", pants: "#2a2a30", style: "beard" },
    cy_neva: { hair: "#c8c0b0", skin: "#e8bf98", shirt: "#5a6a3a", pants: "#3a3a2a", style: "bun" },
    cy_okafor: { hair: "#2a2a2a", skin: "#7a4a2e", shirt: "#5a6a7a", pants: "#3a4250", style: "bald" },
    cy_albee: { hair: "#dedede", skin: "#f1d1b8", shirt: "#c87a3a", pants: "#4a4a5a", style: "bun" },
    cy_surveyor: { hair: "#d0d0d0", skin: "#e2b28a", shirt: "#2f3b2f", pants: "#2a2a2a", style: "bald" },
    cy_nurse: { hair: "#3a2216", skin: "#c99572", shirt: "#7ab0b8", pants: "#7ab0b8", style: "bun" },
    cy_student3: { hair: "#c8a050", skin: "#f0caa8", shirt: "#a04a8a", pants: "#2a2a3a", style: "long" },
    cy_clerk2: { hair: "#6a2a1a", skin: "#f0caa8", shirt: "#2a5a3a", pants: "#2a2a35", style: "short" },
  });
  const LOOK = {
    gil: lookOf("lantern", "counter_man1", "man1"), royce: lookOf("lantern", "counter_man2", "man2"), bev: lookOf("lantern", "diner_regular", "woman2"),
    laszlo: lookOf("arden", "retiree1", "man3"), andy: lookOf("arden", "retiree2", "martin"),
  };
  port("Dale", "cy_dale"); port("Marty", "cy_marty"); port("Neva", "cy_neva"); port("Mr. Okafor", "cy_okafor"); port("Okafor", "cy_okafor");
  port("Mrs. Albee", "cy_albee"); port("Surveyor", "cy_surveyor"); port("Nurse", "cy_nurse"); port("Clerk", "cy_clerk2");
  port("Gil", LOOK.gil); port("Royce", LOOK.royce); port("Bev", LOOK.bev); port("Laszlo", LOOK.laszlo); port("Andy", LOOK.andy);
  port("Caller", "man1");

  // ===========================================================================
  // Quests (bible §6.2)
  // ===========================================================================
  Object.assign(G.quests, {
    qco_oil_change: { name: "Thursday", region: "Arden", giver: "Cal Rourke", desc: "Cal has been saying 'your oil change is Thursday' since before any of this started. The oil light agrees with him.", reward: "The car, the Mechanic Discipline, a torque wrench" },
    qco_marquee: { name: "The Sign", region: "Arden", giver: "Cal Rourke", desc: "The letter board outside Arden Service. Cal changes it more often than anyone's oil. It has never once had an apostrophe.", reward: "The Spare Apostrophe" },
    qco_footlocker: { name: "Walt's Footlocker", region: "County", giver: "Cal Rourke", desc: "A Navy footlocker in Unit 19 on County Road 19. Cal's father brought it home in 1963. Cal has never opened it.", reward: "Cal's Resolve: Beautiful Nothing; Walt's wrench and deck jacket" },
    qco_retraction: { name: "The Retraction", region: "Arden College", giver: "Elise Warren", desc: "In 2009 Elise found an error in her own published detection and retracted the paper herself.", reward: "The Skeptic Discipline; a laminated sign" },
    qco_hale_hall: { name: "The Hale Hall Ghost", region: "Arden College", giver: "Students", desc: "Something ticks in the Hale Hall attic at night. Facilities says it's the pipes.", reward: "Laser Pointer (Class II)" },
    qco_harold: { name: "Did Not Need Me", region: "Arden College", giver: "Elise Warren", desc: "The observatory carries her father's name. Harold Warren, DDS: a dentist who loved Saturn and couldn't do long division.", reward: "Elise's Resolve: Wonderful; Harold's Eyepiece" },
    qco_benchmarks: { name: "The Last Traverse", region: "County", giver: "Martin Keene", desc: "Martin has one survey loop from 1983 that never closed. Point-three-one feet. It has been bothering him for forty years.", reward: "The Surveyor Discipline; Martin's field book" },
    qco_fence_line: { name: "Eighteen Inches", region: "Arden", giver: "Laszlo and Andy Szabo", desc: "The Szabo brothers have argued about one fence line since 1974. Somebody could just survey it.", reward: "Field Notes" },
    qco_misclosure: { name: "Within Tolerance", region: "County", giver: "Martin Keene", desc: "The bridge mark is the one that doesn't check. Martin would like to know why before he stops wondering.", reward: "Martin's Level; Within Tolerance" },
    qco_night_line: { name: "WKRD 1340", region: "County", giver: "Marty Vance", desc: "Night Line's transmitter keeps dropping out in the middle of callers. The station engineer quit in 2017.", reward: "Gene's Barometer" },
    qco_dale: { name: "Planes Land", region: "County", giver: "Marty Vance", desc: "Dale Purcell has called Night Line every night since 2014. Last night he didn't.", reward: "June's Binoculars" },
    qco_old_chester: { name: "Old Chester", region: "County", giver: "Royce Wendt", desc: "There is a catfish in the river older than Royce's marriage. They call him Chester.", reward: "Chester's Hook" },
    qco_biscuit: { name: "Biscuit, Again", region: "Arden", giver: "Mrs. Albee", desc: "Mrs. Albee's beagle, Biscuit, goes missing about once a season. He always turns up somewhere specific.", reward: "Biscuit's Spare Tag" },
    qco_lookout: { name: "The Lookout", region: "County", giver: "Neva Stroud", desc: "Neva Stroud has kept the county fire lookout since 1986 and written down everything she has seen from it.", reward: "Field Notes" },
    qco_main_archive: { name: "The Main-Site Archive", region: "County", giver: "Darlene Pruitt's key", desc: "Six floors under the plant ridge: every calibration record Arden's plant ever kept. They changed the badges in 2011. Never the locks.", reward: "Orion's Resolve: I Don't Know; The Drive (40 GB, in a Sock)" },
  });

  // ===========================================================================
  // Key items (Ledger: only what is established)
  // ===========================================================================
  Object.assign(G.items, {
    cy_cabin_filter: { name: "Cabin Air Filter", kind: "key", desc: "Bought out of a trucker's cab for eighteen dollars. The box has been opened and taped shut again. It is still a cabin air filter." },
    cy_field_book: { name: "Martin's Field Book", kind: "key", desc: "Martin Keene's 1983 field book: a six-station loop that misses closing by 0.31 ft. It proves what Martin measured in 1983. Not why it didn't close." },
    cy_road_file: { name: "County Road File, 1983", kind: "key", desc: "Arden County engineering: 'River bridge, east abutment re-poured, spring 1983. Benchmark disk reset. New elevation to follow.' Nothing followed. It proves the county moved the bridge mark before Martin's June 1983 loop. That accounts for the misclosure." },
    cy_footlocker: { name: "Walt's Footlocker", kind: "key", desc: "Navy gray. W. ROURKE stenciled on the lid. Unopened since it came home." },
    cy_walt_photo: { name: "Walt's Photo", kind: "key", desc: "A young sailor in front of white, 1963. On the back, in pencil, in a hand years older than the picture: 'Nothing out here, Cally. Just the most beautiful nothing you ever saw.' It proves what Walt wrote to his son. Cal keeps it in his shirt pocket." },
    cy_harold_log: { name: "Harold's Logbook, 1991", kind: "key", desc: "Harold Warren's observing log. Cloth cover, a dentist's careful hand, Saturn spelled wrong every time. It proves what he looked at and when." },
    cy_cole_file: { name: "Frank Cole's Grievance File", kind: "key", desc: "COLE, F. Grievance, 1978 to 1990. Twelve years of carbon copies, every one signed. It proves he kept filing. Nothing else." },
    cy_blank_reel: { name: "Reel, Labelled 1994", kind: "key", desc: "A data reel from the archive's tape pool, labelled 1994 in grease pencil. It is blank. Reused. Nothing established." },
  });

  // ===========================================================================
  // Shops
  // ===========================================================================
  Object.assign(G.shops, {
    cy_service_shop: ["coffee", "first_aid", "energy_drink", "smelling_salts", "sy_ground_strap", "sy_tone_probe", "sy_torque_wrench", "sy_socket_set", "sy_breaker_bar", "sy_lined_cap", "sy_pamphlet_box", "sy_jack_handle"].filter((i) => G.items[i]),
    cy_campus_store: ["coffee", "energy_drink", "field_notes", "sy_eye_drops", "sy_antacid", "sy_esd_coat", "sy_obs_fleece", "sy_red_pen", "sy_pocket_coat"].filter((i) => G.items[i]),
  });

  // ===========================================================================
  // Enemy skills
  // ===========================================================================
  Object.assign(G.skills, {
    cy_lights_down: { name: "Lights Down There", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.15, kind: "faith" },
    cy_he_saw: { name: "He Saw Them Himself", mp: 0, target: "enemy", type: "debuff", buff: { def: 0.7 }, turns: 3 },
    cy_long_time: { name: "Long-Time Listener, First-Time Caller", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 0.95 },
    cy_please_hold: { name: "Please Hold", mp: 0, target: "enemy", type: "debuff", buff: { spd: 0.6 }, turns: 3 },
    cy_dead_air: { name: "Dead Air", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.5, status: { id: "static", chance: 0.3, turns: 3 } },
    cy_misfiled: { name: "Misfiled", mp: 0, target: "enemy", type: "debuff", buff: { atk: 0.7 }, turns: 3 },
    cy_see_also: { name: "See Also", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.05 },
    cy_cross_ref: { name: "Cross-Reference", mp: 0, target: "self", type: "heal", stat: "wit", power: 2.5 },
    cy_banging: { name: "Bang Bang Bang", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 1.5, status: { id: "rattled", chance: 0.3, turns: 2 } },
    // the archive
    cy_give_minute: { name: "Give It a Minute", mp: 0, target: "self", type: "buff", buff: { def: 1.5 }, turns: 3 },
    cy_warm_glow: { name: "Warm Glow", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.15 },
    cy_card_jam: { name: "Card Jam", mp: 0, target: "enemy", type: "debuff", buff: { spd: 0.6 }, turns: 3 },
    cy_batch_job: { name: "Batch Job", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 0.95 },
    cy_your_name: { name: "Your Name Is on It", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 2.0, status: { id: "rattled", chance: 0.4, turns: 2 } },
    cy_effective_friday: { name: "Effective Friday", mp: 0, target: "enemies", type: "debuff", buff: { atk: 0.75 }, turns: 3 },
    cy_cc_everyone: { name: "CC: Everyone", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.1 },
    cy_last_memo: { name: "Per My Last Memo", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.8, status: { id: "doubt", chance: 0.4, turns: 3 } },
    cy_reused: { name: "Everything Got Reused", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.15, status: { id: "static", chance: 0.3, turns: 3 } },
    cy_record_over: { name: "Record Over", mp: 0, target: "self", type: "heal", stat: "wit", power: 3.0 },
    cy_eff_immediately: { name: "Effective Immediately", mp: 0, target: "enemies", type: "debuff", buff: { def: 0.7 }, turns: 3 },
    cy_acknowledge: { name: "Please Acknowledge", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 1.0, status: { id: "rattled", chance: 0.3, turns: 2 } },
    cy_reply_all_s: { name: "Reply All", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.0 },
    // The Answer (bible §7.2). Its barks offer every side and certify none. HP tuned down from the bible's 9800/6200:
    // tuned 11/17 with tools/balance.js (GEAR=high): phase one 3050 HP. Meant for a party around Lv 26-28 using Disciplines and Resolve.
    cy_everything_explained: { name: "Everything Explained", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.5, status: { id: "doubt", chance: 0.5, turns: 3 } },
    // The Answer offers closure a turn ahead; warmth, the one thing it can't explain, stops it (combat pass 11/24)
    cy_closure: { name: "Closure", mp: 0, target: "self", type: "heal", stat: "wit", power: 24, windup: "{n} begins to settle everything.", tell: "Closure, next turn. It can't explain warmth." },
    cy_settled: { name: "Settled", mp: 0, target: "enemies", type: "debuff", buff: { def: 0.6 }, turns: 3 },
    cy_version_wanted: { name: "The Version You Wanted", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 2.4, status: { id: "rattled", chance: 0.5, turns: 2 } },
    cy_bark_god: { name: "IT WAS ALWAYS GOD", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.0 },
    cy_bark_nothing: { name: "IT WAS NEVER ANYTHING", mp: 0, target: "enemy", type: "debuff", buff: { wit: 0.7 }, turns: 3 },
    cy_bark_instrument: { name: "INSTRUMENT ERROR", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.7 },
    cy_bark_they: { name: "THEY KNOW", mp: 0, target: "enemies", type: "debuff", buff: { spd: 0.7 }, turns: 3 },
    cy_bark_me: { name: "NOBODY KNOWS BUT ME", mp: 0, target: "self", type: "buff", buff: { wit: 1.3 }, turns: 3 },
  });

  // ===========================================================================
  // Enemies and troops
  // ===========================================================================
  const foe = (name, hp, atk, def, wit, spd, colors, skills, extra) => Object.assign({ name, hp, atk, def, wit, spd, exp: Math.round(hp / 3), gold: Math.round(hp / 4), colors, size: 1, skills: skills || [] }, extra || {});
  Object.assign(G.enemies, {
    // Act II: the benchmark loop
    cy_mark: foe("Misclosure", 48, 12, 5, 12, 9, ["#c8a040", "#5a4010", "#fff4c0"], [{ id: "doubt", chance: 0.25 }], { weak: ["fact"], desc: "Three tenths of a foot that won't go away. It has been arguing with the same man since 1983." }),
    // Act V: Unit 19
    cy_box_theory: foe("Box of Theories", 170, 25, 10, 22, 9, ["#b08a5a", "#4a3018", "#f0e0b0"], [{ id: "smear", chance: 0.25 }, { id: "spread", chance: 0.15 }], { weak: ["fact"], desc: "A banker's box marked in Sharpie: 1994 - DO NOT THROW OUT. Nobody ever tried.", drop: { item: "coffee", chance: 0.2 } }),
    cy_lights: foe("The Lights", 480, 27, 11, 28, 14, ["#e8f4ff", "#2a3a6a", "#ffe060"], [{ id: "cy_lights_down", chance: 0.3 }, { id: "cy_he_saw", chance: 0.2 }, { id: "lunge", chance: 0.2 }], { size: 2, exp: 620, gold: 320, dp: 208, weak: ["fact"], resist: ["faith"], desc: "Every version of the story Walt Rourke told about 1963, all at once.", drop: { item: "care_package", chance: 1 } }),
    // Act III: WKRD
    cy_feedback: foe("Feedback", 80, 17, 7, 17, 16, ["#ff8a3a", "#5a2a0a", "#ffffff"], [{ id: "hiss", chance: 0.3 }], { weak: ["logic"], desc: "A microphone too close to its own speaker, screaming about it." }),
    cy_dead_carrier: foe("Dead Carrier", 100, 18, 7, 19, 8, ["#8a9aaa", "#1a2a3a", "#e0e8f0"], [{ id: "cy_dead_air", chance: 0.3 }], { weak: ["warmth"], desc: "The station is still on the air. Nothing is on the station.", drop: { item: "energy_drink", chance: 0.15 } }),
    cy_caller_queue: foe("The Caller Queue", 380, 20, 8, 20, 12, ["#e0b020", "#3a1a0a", "#ffffff"], [{ id: "cy_long_time", chance: 0.3 }, { id: "cy_please_hold", chance: 0.2 }, { id: "spread", chance: 0.15 }], { size: 2, exp: 760, gold: 460, dp: 254, weak: ["cold"], resist: ["warmth"], desc: "Every line lit at once, every caller first-time, every one of them long-time.", drop: { item: "field_notes", chance: 1 } }),
    // Act V: the steam tunnels
    cy_steam_hiss: foe("Steam Hiss", 150, 24, 9, 24, 15, ["#e8e8e8", "#7a8088", "#ffffff"], [{ id: "hiss", chance: 0.3 }], { weak: ["logic"], desc: "A valve that has been almost shut since 1974." }),
    cy_unlabeled: foe("Box, Unlabeled", 180, 26, 11, 22, 8, ["#b8a070", "#3a2a10", "#ffffff"], [{ id: "smear", chance: 0.25 }], { weak: ["evidence"], desc: "It could be anything. That's the problem with it.", drop: { item: "first_aid", chance: 0.15 } }),
    cy_knocking_pipe: foe("Knocking Pipe", 160, 25, 10, 23, 11, ["#a06a3a", "#3a1a0a", "#e0c0a0"], [{ id: "cy_banging", chance: 0.3 }], { weak: ["logic"], desc: "Water hammer. It has been mistaken for a ghost, a prisoner and a Morse code enthusiast." }),
    cy_filing_system: foe("The Filing System", 480, 27, 11, 28, 10, ["#d8d0b8", "#3a3a4a", "#c03030"], [{ id: "cy_misfiled", chance: 0.25 }, { id: "cy_see_also", chance: 0.25 }, { id: "cy_cross_ref", chance: 0.1 }], { size: 2, exp: 900, gold: 520, dp: 300, weak: ["evidence"], desc: "Facilities, 2015: 'TEMPORARY STORAGE.' It has been temporary for a long time.", drop: { item: "trauma_kit", chance: 1 } }),
    // The Main-Site Archive: Act VII band +15%
    cy_tube_hum: foe("Tube Hum", 230, 31, 12, 30, 11, ["#ffb040", "#5a3a10", "#fff0c0"], [{ id: "hiss", chance: 0.3 }], { weak: ["logic"], desc: "Sixty cycles, amber, warm. It has been on since Eisenhower." }),
    cy_carbon_copy: foe("Carbon Copy", 250, 32, 13, 29, 9, ["#3a3a6a", "#101020", "#c0c0e0"], [{ id: "smear", chance: 0.25 }], { weak: ["evidence"], desc: "The same thing, slightly fainter, in triplicate." }),
    cy_punch_card: foe("Punch Card", 255, 33, 13, 30, 14, ["#e8dcb0", "#6a5a30", "#3a3a3a"], [{ id: "lunge", chance: 0.25 }], { weak: ["logic"], desc: "DO NOT FOLD, SPINDLE OR MUTILATE. It takes that personally." }),
    cy_slide_rule: foe("Slide Rule Error", 240, 32, 12, 34, 12, ["#f0f0e0", "#2a2a2a", "#c03030"], [{ id: "doubt", chance: 0.3 }], { weak: ["fact"], desc: "Correct to three figures. The fourth is a matter of opinion." }),
    cy_strike_notice: foe("Strike Notice", 280, 34, 14, 31, 10, ["#e03030", "#2a0a0a", "#ffffff"], [{ id: "spread", chance: 0.3 }], { weak: ["evidence"], desc: "Mimeographed, purple, smelling faintly of the machine." }),
    cy_layoff_rumor: foe("Layoff Rumor", 265, 35, 13, 33, 16, ["#9a9a9a", "#2a2a2a", "#e0e0e0"], [{ id: "doubt", chance: 0.3 }], { weak: ["fact"], desc: "Somebody's brother-in-law heard it from somebody in Columbus." }),
    cy_memo_chain: foe("Memo Chain", 290, 35, 14, 34, 12, ["#f0ecd8", "#4a4a5a", "#3a6ac8"], [{ id: "smear", chance: 0.3 }], { weak: ["evidence"], desc: "Initialed by everyone. Read by no one." }),
    cy_routing_loop: foe("Routing Loop", 300, 34, 14, 35, 15, ["#c0a0ff", "#2a1a4a", "#ffffff"], [{ id: "loop", chance: 0.2 }, { id: "hiss", chance: 0.2 }], { weak: ["logic"], desc: "Please return to sender. Sender: please forward to recipient." }),
    cy_tape_reuse: foe("Tape Reuse", 310, 36, 15, 34, 10, ["#3a2a1a", "#1a1a1a", "#d0b080"], [{ id: "smear", chance: 0.3 }], { weak: ["evidence"], desc: "Whatever was here before, there is something else here now." }),
    cy_overwrite: foe("Overwrite", 300, 37, 14, 36, 17, ["#40ffa0", "#0a2a1a", "#ffffff"], [{ id: "lunge", chance: 0.3 }], { weak: ["logic"], desc: "Y/N. It never waits for the answer." }),
    cy_badge_audit: foe("Badge Audit", 330, 38, 15, 36, 14, ["#2a5a9a", "#0a1a3a", "#e0e8ff"], [{ id: "smear", chance: 0.3 }], { weak: ["evidence"], desc: "2011. New badges for everyone. Same locks." }),
    cy_reply_all: foe("Reply-All", 320, 38, 14, 38, 20, ["#ff6040", "#3a0a0a", "#ffffff"], [{ id: "spread", chance: 0.3 }], { weak: ["cold"], resist: ["warmth"], desc: "Re: Re: Re: Workforce Alignment, 2008. Two hundred people asking to be taken off a list they were already on." }),
    cy_warm_up: foe("The Warm-Up", 1500, 38, 15, 36, 12, ["#ff9a2a", "#3a1a00", "#fff0b0"], [{ id: "cy_give_minute", chance: 0.18 }, { id: "cy_warm_glow", chance: 0.28 }, { id: "lunge", chance: 0.2 }], { size: 2, exp: 1500, gold: 800, dp: 500, weak: ["logic"], desc: "Give it a minute. It's a tube.", drop: { item: "trauma_kit", chance: 1 } }),
    cy_the_stack: foe("The Stack", 1550, 39, 16, 37, 13, ["#e8dcb0", "#3a3020", "#a03030"], [{ id: "cy_card_jam", chance: 0.22 }, { id: "cy_batch_job", chance: 0.28 }, { id: "lunge", chance: 0.15 }], { size: 2, exp: 1650, gold: 850, dp: 550, weak: ["logic"], resist: ["fact"], desc: "Two thousand cards, in order, until somebody drops them.", drop: { item: "hand_warmer", chance: 1 } }),
    cy_list_1978: foe("The 1978 List", 1600, 40, 16, 38, 14, ["#f4f0e0", "#1a1a1a", "#c02020"], [{ id: "cy_your_name", chance: 0.25 }, { id: "cy_effective_friday", chance: 0.22 }, { id: "spread", chance: 0.15 }], { size: 2, exp: 1800, gold: 900, dp: 600, weak: ["evidence"], resist: ["cold"], desc: "NAMES, EFFECTIVE FRIDAY. It was taped to a door for one afternoon and it never came down.", drop: { item: "trauma_kit", chance: 1 } }),
    cy_interoffice: foe("Interoffice", 1650, 41, 16, 40, 16, ["#c8a878", "#3a2a1a", "#f0f0f0"], [{ id: "cy_cc_everyone", chance: 0.28 }, { id: "cy_last_memo", chance: 0.25 }, { id: "smear", chance: 0.15 }], { size: 2, exp: 1950, gold: 950, dp: 650, weak: ["evidence"], desc: "A brown envelope with forty crossed-out names on it. The forty-first is yours.", drop: { item: "hand_warmer", chance: 1 } }),
    cy_the_pool: foe("The Pool", 1700, 42, 17, 41, 15, ["#2a2a3a", "#0a0a14", "#80c0ff"], [{ id: "cy_reused", chance: 0.28 }, { id: "cy_record_over", chance: 0.12 }, { id: "lunge", chance: 0.2 }], { size: 2, exp: 2100, gold: 1000, dp: 700, weak: ["logic"], resist: ["evidence"], desc: "Everything got reused. It remembers none of it and keeps all of it.", drop: { item: "trauma_kit", chance: 1 } }),
    cy_policy_update: foe("Policy Update", 1750, 43, 17, 42, 20, ["#e8eef8", "#2a3a5a", "#e03030"], [{ id: "cy_eff_immediately", chance: 0.22 }, { id: "cy_acknowledge", chance: 0.25 }, { id: "cy_reply_all_s", chance: 0.2 }], { size: 2, exp: 2300, gold: 1100, dp: 768, weak: ["cold"], resist: ["warmth"], desc: "WORKFORCE ALIGNMENT, 2008. Effective immediately. Supersedes all previous. In 1978 it was a sheet of paper on a door.", drop: { item: "hand_warmer", chance: 1 } }),
    cy_the_answer: foe("The Answer", 1700, 44, 18, 46, 26, ["#fff8e0", "#0a0a14", "#ffd040"],
      [{ id: "cy_everything_explained", chance: 0.18 }, { id: "cy_version_wanted", chance: 0.18 }, { id: "cy_settled", chance: 0.12 }, { id: "cy_bark_god", chance: 0.06 }, { id: "cy_bark_nothing", chance: 0.06 }, { id: "cy_bark_instrument", chance: 0.12 }, { id: "cy_bark_they", chance: 0.1 }, { id: "cy_closure", chance: 0.06 }],
      { size: 2, exp: 6000, gold: 0, weak: ["warmth"], resist: ["fact", "logic", "faith", "evidence", "cold"], desc: "It will tell you what all of it means. It has never once said where it heard that." }),
    cy_the_answer2: foe("The Answer, Rephrased", 1500, 46, 18, 48, 28, ["#e0f0ff", "#0a0a14", "#ff6040"],
      [{ id: "cy_version_wanted", chance: 0.2 }, { id: "cy_everything_explained", chance: 0.18 }, { id: "cy_bark_nothing", chance: 0.12 }, { id: "cy_bark_me", chance: 0.1 }, { id: "cy_settled", chance: 0.12 }, { id: "cy_bark_they", chance: 0.1 }, { id: "cy_closure", chance: 0.06 }],
      { size: 2, exp: 4000, gold: 0, weak: ["warmth"], resist: ["fact", "logic", "faith", "evidence", "cold"], desc: "It changed its mind. It's just as sure." }),
  });
  Object.assign(G.troops, {
    cy_t_mark: ["cy_mark", "ar_drift"],
    cy_t_box1: ["cy_box_theory", "cy_box_theory"], cy_t_box2: ["cy_box_theory", "ar_shill"], cy_t_box3: ["cy_box_theory", "ar_echo"],
    cy_t_lights: { enemies: ["cy_lights"], bg: "dungeon" },
    cy_t_w1: ["cy_feedback", "cy_feedback"], cy_t_w2: ["cy_dead_carrier", "w_callin"], cy_t_w3: ["cy_feedback", "cy_dead_carrier"],
    cy_t_queue: { enemies: ["cy_caller_queue"], bg: "night" },
    cy_t_s1: ["cy_steam_hiss", "cy_knocking_pipe"], cy_t_s2: ["cy_unlabeled", "cy_steam_hiss"], cy_t_s3: ["cy_knocking_pipe", "cy_knocking_pipe", "cy_unlabeled"],
    cy_t_filing: { enemies: ["cy_filing_system"], bg: "dungeon" },
    cy_t_b1a: ["cy_tube_hum", "cy_tube_hum"], cy_t_b1b: ["cy_carbon_copy", "cy_tube_hum"], cy_t_b1c: ["cy_carbon_copy", "cy_carbon_copy", "cy_tube_hum"],
    cy_t_b2a: ["cy_punch_card", "cy_punch_card"], cy_t_b2b: ["cy_slide_rule", "cy_punch_card"], cy_t_b2c: ["cy_slide_rule", "cy_slide_rule", "cy_punch_card"],
    cy_t_b3a: ["cy_strike_notice", "cy_layoff_rumor"], cy_t_b3b: ["cy_layoff_rumor", "cy_layoff_rumor"], cy_t_b3c: ["cy_strike_notice", "cy_strike_notice", "cy_layoff_rumor"],
    cy_t_b4a: ["cy_memo_chain", "cy_routing_loop"], cy_t_b4b: ["cy_routing_loop", "cy_routing_loop"], cy_t_b4c: ["cy_memo_chain", "cy_memo_chain", "cy_routing_loop"],
    cy_t_b5a: ["cy_tape_reuse", "cy_overwrite"], cy_t_b5b: ["cy_overwrite", "cy_overwrite"], cy_t_b5c: ["cy_tape_reuse", "cy_tape_reuse", "cy_overwrite"],
    cy_t_b6a: ["cy_badge_audit", "cy_reply_all"], cy_t_b6b: ["cy_reply_all", "cy_reply_all"], cy_t_b6c: ["cy_badge_audit", "cy_badge_audit", "cy_reply_all"],
    // The six floor guardians are ordinary (if heavy) fights since 11/20; The Answer is the archive's one boss.
    cy_t_boss1: { enemies: ["cy_warm_up"], bg: "dungeon" },
    cy_t_boss2: { enemies: ["cy_the_stack"], bg: "dungeon" },
    cy_t_boss3: { enemies: ["cy_list_1978"], bg: "dungeon" },
    cy_t_boss4: { enemies: ["cy_interoffice"], bg: "dungeon" },
    cy_t_boss5: { enemies: ["cy_the_pool"], bg: "dungeon" },
    cy_t_boss6: { enemies: ["cy_policy_update"], bg: "dungeon" },
    cy_t_answer: { enemies: ["cy_the_answer"], bg: "dungeon", music: "final" },
    cy_t_answer2: { enemies: ["cy_the_answer2"], bg: "white", music: "final" },
  });

  // ===========================================================================
  // NEW MAPS
  // ===========================================================================

  // --- cy_river: the fishing bank on the west side of the river (20 x 14) ---
  const rv = build([
    "TTTTTTTTTTTTT~~~~~~~",
    "TT...T.....,,,~~~~~~",
    "T..w.......,,,~~~~~~",
    "T.......,,,,b..~~~~~",
    "T.T.........a__~~~~~",
    "T......::.....~~~~~~",
    "T.....::.::...~~~~~~",
    "T..w.::...:...~~~~~~",
    "T...::..T..:..~~~~~~",
    "T..::.......:.~~~~~~",
    "T.::...w.....:~~~~~~",
    "T::.....E.T...~~~~~~",
    "::!..T.......~~~~~~~",
    "xxTTTTTTTTTTTT~~~~~~",
  ], { a: [".", "royce"], x: [":", "exit"], "!": [".", "entry"] });
  G.maps.cy_river = {
    name: "The River, West Bank", music: "field", tiles: rv.tiles, entry: rv.pts.entry, markers: { entry: rv.pts.entry },
    npcs: [{ id: "cy_royce", x: rv.pts.royce[0], y: rv.pts.royce[1], look: LOOK.royce, dir: "right", talk: "cy_royce_talk" }],
    events: [
      { x: 15, y: 4, on: "act", script: "cy_fish" },
      { x: 14, y: 9, on: "act", script: "cy_fish" },
      { x: 12, y: 3, on: "act", script: "cy_river_bench" },
      chestEv(8, 11, chest("cy_c_river", "A cooler somebody chained to a stump. The lock is open. Inside: two cold coffees and a laminated card, ROYCE'S. HELP YOURSELF. BRING BACK THE CARD.", [["coffee", 2], ["field_notes", 1]])),
    ],
    warps: [{ x: 0, y: 13, to: "world", at: "cy_river" }, { x: 1, y: 13, to: "world", at: "cy_river" }, { x: 0, y: 12, to: "world", at: "cy_river" }],
  };

  // --- cy_lookout: the fire tower cab (10 x 8) ---
  const lk = build([
    "-WWWWWWWW-",
    "W________W",
    "W_KK___E_W",
    "W___a____W",
    "W_k____B_W",
    "W____!___W",
    "-___X____-",
    "----------",
  ], { a: ["_", "neva"], "!": ["_", "entry"] });
  G.maps.cy_lookout = {
    name: "Fire Lookout", music: "field", tiles: lk.tiles, entry: lk.pts.entry, markers: { entry: lk.pts.entry },
    npcs: [{ id: "cy_neva", x: lk.pts.neva[0], y: lk.pts.neva[1], look: "cy_neva", dir: "down", talk: "cy_neva_talk" }],
    events: [
      { x: 2, y: 4, on: "act", script: "cy_lookout_log" },
      { x: 2, y: 2, on: "act", script: "cy_lookout_map" },
      { x: 7, y: 2, on: "act", script: "cy_lookout_radio" },
      { x: 7, y: 4, on: "act", script: "cy_bisc_2", cond: "act==2&!cy_bisc_f2" },
    ],
    warps: [{ x: 4, y: 6, to: "world", x2: 23, y2: 36 }],
  };

  // --- cy_room12: Valley Motel, room 12 (10 x 7) ---
  const rm = build([
    "----------",
    "-BB_vn_Eu-",
    "-BB______-",
    "-____ja__-",
    "-rr______-",
    "-rr__!___-",
    "-----D----",
  ], { a: ["_", "dale"], "!": ["_", "entry"] });
  G.maps.cy_room12 = {
    name: "Valley Motel, Room 12", music: "night", tiles: rm.tiles, entry: rm.pts.entry, markers: { entry: rm.pts.entry },
    npcs: [
      { id: "cy_dale12", x: rm.pts.dale[0], y: rm.pts.dale[1], look: "cy_dale", dir: "left", talk: "cy_dale_room", cond: "!cy_dale_done" },
      { id: "cy_dale12b", x: rm.pts.dale[0], y: rm.pts.dale[1], look: "cy_dale", dir: "down", talk: "cy_dale_after", cond: "cy_dale_done" },
    ],
    events: [
      { x: 4, y: 1, on: "act", script: "cy_room12_tv" },
      { x: 7, y: 1, on: "act", script: "cy_room12_scanner" },
      { x: 5, y: 3, on: "act", script: "cy_room12_photo" },
      { x: 2, y: 1, on: "act", script: "cy_bisc_6", cond: "act==6&!cy_bisc_f6" },
    ],
    warps: [{ x: 5, y: 6, to: "valley_motel", x2: 12, y2: 3 }],
  };

  // --- cy_fence: the airport fence overlook, end of runway two (16 x 10) ---
  const fn = build([
    "..T.......T.....",
    "L..L..L..L..L..L",
    "================",
    "================",
    "L..L..L..L..L..L",
    "ffffffffffffffff",
    "....w...........",
    ".b......a.,,..C.",
    "..,,......!.....",
    "TTTTTTTTTTxxTTTT",
  ], { a: [".", "dale"], x: [":", "exit"], "!": [":", "entry"] });
  G.maps.cy_fence = {
    name: "The Airport Fence", music: "night", tiles: fn.tiles, entry: fn.pts.entry, markers: { entry: fn.pts.entry },
    npcs: [{ id: "cy_dfence", x: fn.pts.dale[0], y: fn.pts.dale[1], look: "cy_dale", dir: "up", talk: "cy_dale_fence_talk", cond: "quest:qco_dale&!cy_dale_done" }],
    events: [
      { x: fn.pts.entry[0], y: fn.pts.entry[1], on: "step", script: "cy_c4", cond: "quest:qco_dale&!cy_dale_done" },
      { x: 14, y: 7, on: "act", script: "cy_radio_car" },
      { x: 1, y: 7, on: "act", script: "cy_fence_bench" },
      { x: 7, y: 5, on: "act", script: "cy_fence_fence" },
    ],
    warps: fn.all.exit.map(([x, y]) => ({ x, y, to: "world", at: "cy_fence" })),
  };

  // --- cy_hospital: Arden Valley Medical, second floor (18 x 12) ---
  const hp = build([
    "------------------",
    "-EBn__-EB__-v__qp-",
    "-_Ba__-_B__-hh___-",
    "-_____-____-_____-",
    "-_j___-_j__-__j__-",
    "----_----_-----_--",
    "-____k___________-",
    "-p______________p-",
    "-________________-",
    "-PP__KKKKKK___p__-",
    "-PP____@_____!X__-",
    "------------------",
  ], { a: ["_", "martin"], k: ["_", "kline"], "@": ["_", "nurse"], "!": ["_", "entry"] });
  G.maps.cy_hospital = {
    name: "Arden Valley Medical", music: "night", tiles: hp.tiles, entry: hp.pts.entry, markers: { entry: hp.pts.entry },
    npcs: [
      { id: "cy_hmartin", x: hp.pts.martin[0], y: hp.pts.martin[1], look: "martin", dir: "down", talk: "cy_c5_hospital" },
      { id: "cy_hkline", x: hp.pts.kline[0], y: hp.pts.kline[1], look: "kline", dir: "down", talk: "cy_hosp_kline", cond: "act==5" },
      { id: "cy_nurse", x: hp.pts.nurse[0], y: hp.pts.nurse[1], look: "cy_nurse", dir: "up", talk: "cy_hosp_nurse" },
    ],
    events: [
      { x: 1, y: 1, on: "act", script: "cy_hosp_monitor" },
      { x: 4, y: 5, on: "step", script: "cy_hosp_door", cond: "!cy_hosp_door" },
      { x: 8, y: 2, on: "act", script: "cy_hosp_213" },
      { x: 12, y: 1, on: "act", script: "cy_hosp_tv" },
      { x: 15, y: 1, on: "act", script: "cy_c_vend", cond: "!cy_c_vend" },
    ],
    warps: [{ x: 14, y: 10, to: "arden", at: "east_in" }],
  };
  chest("cy_c_vend", "The vending machine in the family lounge. It takes your dollar on the first try, which nobody in this building expected.", [["coffee", 2], ["energy_drink", 1]]);

  // --- cy_hale_attic: the pendulum (18 x 12) ---
  const ha = build([
    "------------------",
    "-kk__-_E__-__k_kk-",
    "-____-____-______-",
    "-__k______-__k___-",
    "-____--__---_____-",
    "-______rrr_______-",
    "-k_____rEr__o__k_-",
    "-______rrr_______-",
    "-___--_____--____-",
    "-_E____k____k__E_-",
    "-______X!________-",
    "------------------",
  ], { o: ["_", "okafor"], "!": ["_", "entry"] });
  G.maps.cy_hale_attic = {
    name: "Hale Hall, Attic", music: "tense", dark: true, tiles: ha.tiles, entry: ha.pts.entry, markers: { entry: ha.pts.entry },
    encounters: { rate: 0.08, troops: ["ar_t_hum", "ar_t_static2", "ar_t_hum"], tiles: "_" },
    npcs: [{ id: "cy_okafor", x: ha.pts.okafor[0], y: ha.pts.okafor[1], look: "cy_okafor", dir: "left", talk: "cy_okafor_talk" }],
    events: [
      { x: ha.pts.entry[0], y: ha.pts.entry[1], on: "step", script: "cy_attic_enter", cond: "!cy_attic_seen" },
      ...[[7, 5], [8, 5], [9, 5], [7, 6], [9, 6], [7, 7], [8, 7], [9, 7]].map(([x, y]) => ({ x, y, on: "step", script: "cy_pendulum", cond: "!cy_pendulum" })),
      { x: 8, y: 6, on: "act", script: "cy_pendulum_look" },
      chestEv(2, 9, chest("cy_c_attic1", "A crate stenciled PHYSICS DEPT - DEMO. Inside, packed in straw: a coil, a tuning fork, two first aid kits and a note, 'DO NOT LEND TO CHEMISTRY.'", [["first_aid", 2]])),
      chestEv(15, 9, chest("cy_c_attic2", "A steamer trunk of lecture slides from 1974. Under them, somebody's emergency drawer: instant coffee, energy drinks, eleven dollars.", [["coffee", 2], ["energy_drink", 1]], 11)),
      chestEv(7, 1, chest("cy_c_attic3", "A seismograph drum, unplugged since the eighties. The last trace is a flat line and a pencilled note: 'Quiet day.'", [["field_notes", 1]])),
    ],
    warps: [{ x: 7, y: 10, to: "college", x2: 7, y2: 6 }],
  };

  // --- cy_storage: Unit 19, County Road 19 Self Storage (30 x 20) ---
  const sg = Grid(30, 20, "-");
  sg.rect(1, 1, 6, 7, "t");      // west closet
  sg.rect(8, 1, 14, 8, "t");     // the back of the unit
  sg.rect(23, 1, 6, 7, "t");     // east closet
  sg.rect(7, 4, 1, 1, "t"); sg.rect(22, 4, 1, 1, "t");
  sg.rect(14, 9, 2, 1, "t");     // back <-> aisle
  sg.rect(1, 10, 10, 9, "t");    // front room
  sg.rect(12, 10, 6, 9, "t");    // aisle
  sg.rect(19, 10, 10, 9, "t");   // stacks
  sg.set(11, 14, "t"); sg.set(11, 15, "t"); sg.set(18, 12, "t"); sg.set(18, 16, "t");
  sg.set(14, 19, "D"); sg.set(15, 19, "D");
  // the footlocker nook and the back room
  for (const [x, y] of [[13, 1], [13, 2], [17, 1], [17, 2], [9, 1], [10, 1], [11, 1], [19, 1], [20, 1], [21, 1], [9, 6], [10, 6], [12, 6], [17, 6], [19, 6], [20, 6], [9, 3], [20, 3]]) sg.set(x, y, "k");
  sg.set(15, 1, "n");
  // west closet: a filing cabinet and boxes; east closet: Cal's first car under a tarp
  for (const [x, y] of [[1, 1], [1, 2], [1, 3], [6, 6], [6, 7], [1, 7]]) sg.set(x, y, "k");
  sg.set(5, 1, "E");
  for (const [x, y] of [[25, 2], [26, 2], [25, 3], [26, 3]]) sg.set(x, y, "C");
  sg.set(28, 7, "E"); sg.set(28, 1, "k"); sg.set(23, 7, "k");
  // front room: rows of boxes by decade
  for (let x = 2; x <= 9; x++) { if (x !== 5 && x !== 6) { sg.set(x, 12, "k"); sg.set(x, 15, "k"); } }
  sg.set(1, 18, "E");
  // stacks
  for (const x of [20, 23, 26]) for (const y of [11, 12, 13, 15, 16, 17]) sg.set(x, y, "k");
  sg.set(28, 10, "E");
  // aisle: Cal's hand truck and a card table
  sg.set(12, 11, "j"); sg.set(17, 11, "p");
  G.maps.cy_storage = {
    name: "Unit 19", music: "cal", tiles: sg.rows(), entry: [14, 18], markers: { entry: [14, 18] },
    encounters: { rate: 0.07, troops: ["cy_t_box1", "cy_t_box2", "cy_t_box3"], tiles: "t" },
    npcs: [],
    events: [
      { x: 14, y: 18, on: "step", script: "cy_storage_enter", cond: "!cy_storage_seen" },
      { x: 14, y: 3, on: "step", script: "cy_lights_go", cond: "!cy_lights_done" },
      { x: 15, y: 3, on: "step", script: "cy_lights_go", cond: "!cy_lights_done" },
      { x: 16, y: 3, on: "step", script: "cy_lights_go", cond: "!cy_lights_done" },
      { x: 15, y: 1, on: "act", script: "cy_footlocker_take" },
      { x: 25, y: 3, on: "act", script: "cy_storage_car" },
      { x: 2, y: 12, on: "act", script: "cy_storage_boxes" },
      { x: 20, y: 11, on: "act", script: "cy_storage_stacks" },
      { x: 12, y: 11, on: "act", script: "cy_storage_table" },
      chestEv(5, 1, chest("cy_c_st1", "A filing cabinet labelled WALT - MISC. Inside: tax returns, a bowling score sheet (a 211, circled) and a first-aid kit from a Navy surplus store.", [["first_aid", 2], ["smelling_salts", 1]])),
      chestEv(28, 7, chest("cy_c_st2", "A toolbox under the car tarp. CAL, AGE 16 scratched in the lid. Inside, his first socket set, short three sizes, and forty dollars in a film canister.", [["energy_drink", 2]], 40)),
      chestEv(1, 18, chest("cy_c_st3", "A box marked RECEIPTS 1999. It is receipts from 1999. And, at the bottom, a sealed Care Package.", [["care_package", 1]])),
      chestEv(28, 10, chest("cy_c_st4", "A cooler in the stacks. A note on it in Cal's hand: FOR STAKEOUTS. It contains coffee and the knowledge that Cal has never been on a stakeout.", [["coffee", 3], ["field_notes", 1]])),
    ],
    warps: [{ x: 14, y: 19, to: "world", at: "cy_storage" }, { x: 15, y: 19, to: "world", at: "cy_storage" }],
  };

  // --- cy_wkrd: WKRD 1340, studio and transmitter building, Signal Hill (40 x 28) ---
  const wk = Grid(40, 28, "-");
  wk.rect(16, 21, 8, 6, "t");     // lobby
  wk.rect(18, 11, 4, 10, "_");    // main hall
  wk.rect(15, 1, 10, 5, "c");     // studio + booth
  wk.rect(19, 6, 2, 1, "c");      // studio door (the boss stands here)
  wk.rect(15, 7, 10, 4, "t");     // phone room
  wk.rect(2, 15, 12, 10, "_");    // record library
  wk.rect(14, 17, 4, 2, "_");
  wk.rect(2, 3, 11, 9, "t");      // engineering
  wk.rect(6, 12, 2, 3, "t");
  wk.rect(13, 8, 2, 2, "t");
  wk.rect(26, 14, 12, 11, "t");   // transmitter hall
  wk.rect(22, 18, 4, 2, "_");
  wk.rect(28, 3, 10, 8, "t");     // generator room
  wk.rect(31, 11, 2, 3, "t");
  wk.set(19, 27, "D"); wk.set(20, 27, "D");
  // booth glass with a door at its east end; Marty's board
  for (let x = 15; x <= 23; x++) wk.set(x, 3, "K");
  for (const x of [16, 17, 18]) wk.set(x, 1, "E");
  wk.set(22, 1, "n");
  // phone room: two tables of phones
  for (const [x, y] of [[16, 8], [17, 8], [22, 8], [23, 8], [16, 10], [23, 10]]) wk.set(x, y, "j");
  // lobby
  for (const x of [17, 18, 19]) wk.set(x, 22, "K");
  wk.set(16, 21, "p"); wk.set(23, 21, "p"); wk.set(23, 23, "E"); wk.set(21, 25, "P"); wk.set(22, 25, "P");
  // record library: shelves in two blocks
  for (const y of [16, 19, 22]) for (const x of [3, 4, 5, 6, 9, 10, 11, 12]) wk.set(x, y, "k");
  wk.set(2, 24, "E"); wk.set(13, 15, "E");
  // engineering
  for (const x of [3, 4, 5, 6, 9, 10, 11]) wk.set(x, 4, "E");
  wk.set(7, 9, "j"); wk.set(8, 9, "j"); wk.set(12, 11, "E"); wk.set(2, 11, "n");
  // transmitter hall: cabinets in 2x2 blocks
  for (const bx of [28, 32, 35]) for (const by of [16, 21]) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) wk.set(bx + dx, by + dy, "E");
  wk.set(37, 24, "E");
  // generator
  for (const [x, y] of [[30, 5], [31, 5], [30, 6], [31, 6], [34, 5], [34, 6]]) wk.set(x, y, "E");
  wk.set(36, 4, "E"); wk.set(28, 10, "n");
  G.maps.cy_wkrd = {
    name: "WKRD 1340", music: "dungeon", tiles: wk.rows(), entry: [19, 26], markers: { entry: [19, 26] },
    encounters: { rate: 0.07, troops: ["cy_t_w1", "cy_t_w2", "cy_t_w3", "w_t_east2"], tiles: "t_" },
    npcs: [{ id: "cy_marty", x: 20, y: 2, look: "cy_marty", dir: "down", talk: "cy_marty_talk" }],
    events: [
      { x: 19, y: 26, on: "step", script: "cy_wkrd_enter", cond: "!cy_wkrd_seen" },
      { x: 19, y: 6, on: "step", script: "cy_queue_go", cond: "!cy_queue_done" },
      { x: 20, y: 6, on: "step", script: "cy_queue_go", cond: "!cy_queue_done" },
      { x: 14, y: 4, on: "act", script: "cy_gene_wall" },
      { x: 23, y: 23, on: "act", script: "cy_wkrd_phone" },
      { x: 18, y: 22, on: "act", script: "cy_wkrd_desk" },
      { x: 4, y: 4, on: "act", script: "cy_wkrd_log" },
      { x: 30, y: 5, on: "act", script: "cy_wkrd_gen" },
      chestEv(2, 24, chest("cy_c_wk1", "A record crate: polka, gospel, one copy of every Arden High marching band LP since 1971. Behind it, a first-aid box and the station's petty cash, which is nineteen dollars.", [["first_aid", 2]], 19)),
      chestEv(13, 15, chest("cy_c_wk2", "A request-line log, 1988. Every call the same man: 'Play something with a fiddle.' Taped inside the cover, an envelope of ground straps.", [["ground_strap", 2], ["energy_drink", 1]])),
      chestEv(12, 11, chest("cy_c_wk3", "The engineer's desk. The carbon of a resignation letter, dated 2017, and a drawer of supplies he clearly bought with his own money.", [["field_notes", 1], ["smelling_salts", 1]])),
      chestEv(37, 24, chest("cy_c_wk4", "A spares cabinet: two tubes, a fuse, and a thermos of coffee somebody left in 2017. You check it. It's fine. It shouldn't be.", [["coffee", 3], ["first_aid", 1]])),
      chestEv(36, 4, chest("cy_c_wk5", "The generator log. FUEL, OIL, 'RAT AGAIN.' Under the clipboard, a pair of hand warmers in the packet.", [["hand_warmer", 1]])),
    ],
    warps: [{ x: 19, y: 27, to: "world", at: "cy_signal_hill" }, { x: 20, y: 27, to: "world", at: "cy_signal_hill" }],
  };

  // --- cy_steam_tunnels: under Arden College (40 x 30) ---
  const st = Grid(40, 30, "-");
  st.rect(2, 22, 8, 6, "t");      // the ladder room
  st.rect(10, 24, 21, 2, "t");    // long tunnel east
  st.rect(31, 20, 7, 8, "t");     // pump room
  st.rect(4, 9, 2, 13, "t");      // tunnel north
  st.rect(2, 2, 10, 7, "t");      // the old coal room
  st.rect(12, 5, 6, 2, "t");      // coal room east tunnel
  st.rect(18, 5, 2, 5, "t");
  st.rect(15, 1, 8, 4, "t");      // alcove
  st.rect(18, 17, 2, 7, "t");     // tunnel to the junction
  st.rect(14, 10, 11, 7, "t");    // junction
  st.rect(25, 12, 4, 2, "t");
  st.rect(29, 11, 2, 3, "t");
  st.rect(29, 2, 10, 9, "t");     // records vault
  st.set(3, 27, "X");
  // boilers, valves, puddles, boxes
  for (const [x, y] of [[8, 22], [9, 22], [8, 23], [9, 23]]) st.set(x, y, "E");
  for (const [x, y] of [[33, 21], [34, 21], [33, 22], [34, 22], [36, 25], [36, 26]]) st.set(x, y, "E");
  for (const [x, y] of [[16, 12], [17, 12], [16, 13], [22, 14], [23, 14]]) st.set(x, y, "~");
  for (const [x, y] of [[2, 4], [3, 4], [2, 5], [10, 2], [10, 3], [8, 7], [9, 7]]) st.set(x, y, "k");
  for (const [x, y] of [[15, 1], [16, 1], [22, 4]]) st.set(x, y, "k");
  for (const x of [31, 32, 33, 34]) for (const y of [4, 7]) st.set(x, y, "n");
  for (const [x, y] of [[36, 2], [37, 2], [38, 2], [38, 3], [38, 4]]) st.set(x, y, "k");
  st.set(36, 3, "k");
  st.set(3, 3, "E"); st.set(21, 2, "E"); st.set(37, 21, "E"); st.set(24, 16, "E");
  G.maps.cy_steam_tunnels = {
    name: "The Steam Tunnels", music: "dungeon", dark: true, tiles: st.rows(), entry: [4, 26], markers: { entry: [4, 26] },
    encounters: { rate: 0.08, troops: ["cy_t_s1", "cy_t_s2", "cy_t_s3", "ar_t_r2"], tiles: "t" },
    npcs: [],
    events: [
      { x: 4, y: 26, on: "step", script: "cy_tunnels_enter", cond: "!cy_tunnels_seen" },
      { x: 29, y: 11, on: "step", script: "cy_filing_go", cond: "!cy_filing_done" },
      { x: 30, y: 11, on: "step", script: "cy_filing_go", cond: "!cy_filing_done" },
      { x: 36, y: 3, on: "act", script: "cy_harold_boxes" },
      { x: 8, y: 22, on: "act", script: "cy_tunnels_boiler" },
      { x: 31, y: 4, on: "act", script: "cy_tunnels_cabinets" },
      chestEv(3, 3, chest("cy_c_tu1", "A coal-room locker nobody has opened since the college switched to gas. Inside: a box of first-aid kits from 1962, still sealed.", [["first_aid", 2], ["smelling_salts", 1]])),
      chestEv(21, 2, chest("cy_c_tu2", "A footlocker of exam blue books, 1983. Someone wrote, inside one: 'I don't know, but here is what I'd check.' It got full marks. Under the books, coffee.", [["coffee", 3], ["field_notes", 1]])),
      chestEv(37, 21, chest("cy_c_tu3", "A pump-room cabinet. A logbook that says only OK, OK, OK, OK for nine years, and a trauma kit.", [["trauma_kit", 1]])),
      chestEv(24, 16, chest("cy_c_tu4", "A crate marked OBSERVATORY - OLD. A dew shield, a box of red bulbs, and an envelope of cash with a note: 'For the next one. -H.W.'", [["energy_drink", 2]], 60)),
    ],
    warps: [{ x: 3, y: 27, to: "college", x2: 26, y2: 6 }],
  };

  // --- The Main-Site Archive: six floors (36 x 28) and the reading room (16 x 12) ---
  const ARCH = {};
  function archFloor(n, o) {
    const g = Grid(36, 28, "-");
    for (const [x, y, w, h, c] of o.rooms) g.rect(x, y, w, h, c || o.floor);
    for (const [x, y, c] of o.deco) g.set(x, y, c);
    for (const c of o.chests) g.set(c[0], c[1], "E");
    for (const [x, y] of o.gate) g.set(x, y, o.floor);
    g.set(o.up[0], o.up[1], "X"); g.set(o.down[0], o.down[1], "X");
    if (o.save) g.set(o.save[0], o.save[1], "E");
    if (o.heal) g.set(o.heal[0], o.heal[1], "E");
    const id = "cy_arch_b" + n;
    G.maps[id] = {
      name: `Main-Site Archive, B${n}`, music: n % 2 ? "dungeon" : "tense", dark: n >= 5, tiles: g.rows(), entry: o.upIn, markers: { up_in: o.upIn, down_in: o.downIn },
      encounters: { rate: 0.06, troops: ["a", "b", "c"].map((s) => `cy_t_b${n}${s}`), tiles: o.floor + (o.floor2 || "") },
      npcs: [],
      events: [
        { x: o.upIn[0], y: o.upIn[1], on: "step", script: `cy_b${n}_enter`, cond: `!cy_b${n}_seen` },
        ...o.gate.map(([x, y]) => ({ x, y, on: "step", script: `cy_b${n}_boss`, cond: `!cy_b${n}_beaten` })),
        ...o.chests.map(([x, y, flag, text, items, gold]) => chestEv(x, y, chest(flag, text, items, gold))),
        ...(o.save ? [{ x: o.save[0], y: o.save[1], on: "act", script: "cy_arch_save" }] : []),
        ...(o.heal ? [{ x: o.heal[0], y: o.heal[1], on: "act", script: o.healScript }] : []),
        ...(o.lore || []).map(([x, y, s]) => ({ x, y, on: "act", script: s })),
      ],
      warps: [
        n === 1 ? { x: o.up[0], y: o.up[1], to: "world", at: "cy_plant_ridge" } : { x: o.up[0], y: o.up[1], to: "cy_arch_b" + (n - 1), at: "down_in" },
        n === 6 ? { x: o.down[0], y: o.down[1], to: "cy_answer", at: "entry" } : { x: o.down[0], y: o.down[1], to: "cy_arch_b" + (n + 1), at: "up_in" },
      ],
    };
    ARCH[n] = o;
  }
  // B1: the 1950s. Wood floors, tube racks, carbon copies.
  archFloor(1, {
    floor: "_",
    rooms: [[2, 2, 8, 6], [10, 4, 16, 3], [26, 2, 8, 10], [5, 8, 2, 10], [2, 18, 13, 8], [13, 10, 11, 6], [17, 7, 2, 3], [19, 16, 2, 4], [16, 20, 12, 6], [15, 23, 1, 2], [29, 20, 5, 6]],
    deco: [
      ...[3, 6, 9].flatMap((y) => [[27, y, "E"], [28, y, "E"], [30, y, "E"], [31, y, "E"]]),
      ...[3, 4, 5, 6, 7, 9, 10, 11, 12, 13].flatMap((x) => [[x, 20, "k"], [x, 23, "k"]]),
      [15, 12, "j"], [16, 12, "j"], [20, 12, "j"], [21, 12, "j"], [18, 21, "k"], [18, 24, "k"], [25, 21, "k"], [25, 24, "k"], [2, 6, "k"], [9, 6, "p"],
    ],
    gate: [[28, 22], [28, 23]],
    up: [2, 2], upIn: [3, 3], down: [32, 22], downIn: [31, 22],
    save: [9, 2],
    chests: [
      [33, 11, "cy_c_b1a", "A tube caddy, every slot labelled in a draftsman's hand. Two slots hold trauma kits instead of tubes. Someone had priorities.", [["trauma_kit", 2]]],
      [2, 25, "cy_c_b1b", "A carbon-copy book, 1957. Every page a requisition for coffee. The last one says APPROVED. Somebody has kept the shelf behind it stocked ever since.", [["coffee", 4], ["field_notes", 2]]],
      [23, 10, "cy_c_b1c", "A drafting table drawer: compasses, a slide rule, and a sealed tin of hand warmers from a civil-defense kit.", [["hand_warmer", 1], ["smelling_salts", 2]]],
    ],
    lore: [[5, 1, "cy_arch_plaque1"]],
  });
  // B2: the 1960s. Tile, the mainframe, punch-card cabinets. A loop around the machine.
  archFloor(2, {
    floor: "t",
    rooms: [[27, 1, 8, 6], [6, 3, 21, 2], [6, 5, 2, 18], [6, 21, 24, 2], [28, 7, 2, 14], [10, 7, 15, 11], [16, 5, 2, 2], [16, 18, 2, 3], [1, 8, 4, 8], [5, 11, 1, 2], [10, 24, 14, 3], [12, 23, 2, 1], [25, 24, 8, 3]],
    deco: [
      ...[9, 10, 11, 14, 15].flatMap((y) => [[12, y, "E"], [13, y, "E"], [17, y, "E"], [18, y, "E"], [21, y, "E"], [22, y, "E"]]),
      [2, 10, "n"], [3, 10, "n"], [2, 12, "n"], [3, 12, "n"], [2, 14, "n"], [3, 14, "n"],
      [30, 2, "k"], [31, 2, "k"], [11, 25, "j"], [15, 25, "j"], [19, 25, "j"],
    ],
    gate: [[24, 25]],
    up: [33, 1], upIn: [33, 2], down: [31, 25], downIn: [30, 25],
    chests: [
      [1, 8, "cy_c_b2a", "A card cabinet labelled R - DATA - DO NOT TOUCH. Inside, wrapped in a gym sock: a hard drive with CAL in marker on the label. You don't ask. You take it to him.", [["sy_drive_sock", 1]]],
      [24, 17, "cy_c_b2b", "The operator's console. A thermos, a paperback with the last chapter torn out and tucked in the front, labelled in pencil: LUNCH, FRIDAY. -M.D. And a box of trauma kits.", [["trauma_kit", 2], ["energy_drink", 2]]],
      [6, 22, "cy_c_b2c", "A mail cart left at the corner of the loop since about 1969. In the bottom tray: two care packages from the company picnic.", [["care_package", 2]]],
    ],
    lore: [[28, 0, "cy_arch_plaque2"]],
  });
  // B3: the 1970s. A union hall, a break room, a personnel office.
  archFloor(3, {
    floor: "t", floor2: "c",
    rooms: [[2, 22, 8, 5], [5, 8, 2, 14], [2, 1, 16, 7, "c"], [19, 2, 7, 5], [18, 4, 1, 2], [10, 23, 16, 2, "c"], [19, 9, 9, 10], [22, 19, 2, 4], [27, 20, 7, 6]],
    deco: [
      ...[3, 5].flatMap((y) => [4, 5, 6, 7, 11, 12, 13, 14].map((x) => [x, y, "P"])),
      [9, 1, "A"], [21, 4, "j"], [22, 4, "j"],
      ...[11, 13, 15].flatMap((y) => [20, 21, 24, 25].map((x) => [x, y, "n"])),
      [19, 17, "k"], [20, 17, "k"], [30, 21, "k"], [30, 24, "k"],
    ],
    gate: [[26, 23], [26, 24]],
    up: [3, 26], upIn: [4, 25], down: [32, 22], downIn: [31, 22],
    save: [19, 2], heal: [25, 2], healScript: "cy_arch_percolator",
    chests: [
      [17, 1, "cy_c_b3a", "The union hall's coffee urn, cold since 1978. Taped to it, an envelope: STRIKE FUND. Someone kept it honest. It still has money in it.", [["coffee", 3]], 120],
      [27, 9, "cy_c_b3b", "A personnel cabinet left unlocked. Under PROMOTIONS, nothing. Under MISC, a first-aid case and a pair of hand warmers.", [["trauma_kit", 1], ["hand_warmer", 1]]],
      [2, 22, "cy_c_b3c", "A bulletin board by the stairs: BOWLING LEAGUE, a Christmas card from 1975, and a key on a hook to a locker that holds field notes.", [["field_notes", 3]]],
    ],
    lore: [[9, 1, "cy_arch_lectern"]],
  });
  // B4: the 1980s. A routing loop around interoffice cubes.
  archFloor(4, {
    floor: "t",
    rooms: [[30, 22, 5, 5], [4, 3, 26, 2], [4, 19, 26, 2], [4, 5, 2, 14], [28, 5, 2, 14], [30, 19, 2, 3], [9, 7, 16, 10], [16, 5, 2, 2], [16, 17, 2, 2], [6, 11, 3, 2], [25, 11, 3, 2], [1, 22, 10, 5], [6, 21, 2, 1], [31, 1, 4, 5]],
    deco: [
      ...[7, 8, 9, 10, 13, 14, 15, 16].flatMap((y) => [[14, y, "-"], [19, y, "-"]]),
      [10, 8, "E"], [11, 8, "j"], [22, 8, "E"], [23, 8, "j"], [10, 15, "E"], [11, 15, "j"], [22, 15, "E"], [23, 15, "j"], [16, 9, "j"], [17, 9, "E"],
      [2, 23, "k"], [3, 23, "k"], [4, 23, "k"], [7, 25, "k"], [8, 25, "k"], [9, 25, "k"], [32, 1, "k"],
    ],
    gate: [[30, 3], [30, 4]],
    up: [34, 26], upIn: [33, 26], down: [33, 2], downIn: [33, 3],
    save: [30, 22],
    chests: [
      [1, 22, "cy_c_b4a", "The mail room. A pigeonhole for every employee from 1986. One of them is full: never collected. You don't read it. Under the sorting table, a crate of trauma kits.", [["trauma_kit", 2], ["smelling_salts", 2]]],
      [24, 16, "cy_c_b4b", "The old site office. A visitor log open to June 1983: KEENE, M., STATE GEODETIC SURVEY. Purpose of visit: 'Measuring.' Remarks, in a surveyor's print: 'Good ridge. Holds still.' In the drawer, a bottle of cold brew that has become something else.", [["smelling_coffee", 3], ["field_notes", 2]]],
      [9, 7, "cy_c_b4c", "A supply closet in the middle of the loop. A sign: TAKE ONLY WHAT YOU NEED. You need everything. You take two.", [["hand_warmer", 2]]],
    ],
    lore: [[16, 2, "cy_arch_memo"]],
  });
  // B5: the 1990s. The tape pool.
  archFloor(5, {
    floor: "t",
    rooms: [[2, 1, 7, 5], [4, 6, 2, 2], [2, 8, 24, 17], [26, 9, 3, 3], [27, 2, 7, 7], [26, 22, 1, 2], [27, 20, 7, 6]],
    deco: [
      ...[4, 7, 10, 13, 16, 19, 22].flatMap((x) => [10, 11, 12, 13, 14, 18, 19, 20, 21, 22].map((y) => [x, y, "k"])),
      [28, 3, "E"], [29, 3, "E"], [31, 3, "E"], [32, 3, "E"], [28, 6, "E"], [29, 6, "E"], [7, 1, "k"], [8, 1, "k"], [30, 22, "k"], [30, 24, "k"],
    ],
    gate: [[26, 22], [26, 23]],
    up: [2, 1], upIn: [3, 2], down: [32, 24], downIn: [31, 24],
    chests: [
      [33, 8, "cy_c_b5a", "A reel in a can, labelled 1994 in grease pencil. Your hands are not quite steady threading it. It's blank. The whole reel. You check the pool log. Its line says REUSE, and no note after.", [["cy_blank_reel", 1]]],
      [2, 24, "cy_c_b5b", "A tape cart at the end of the aisle. Six empty reels and, wedged between them, a trauma kit and two hand warmers.", [["trauma_kit", 1], ["hand_warmer", 2]]],
      [25, 8, "cy_c_b5c", "The pool clerk's desk. A cardigan on the back of the chair, a pencil sharpened down to a stub, and a drawer of second opinions.", [["second_opinion", 3], ["field_notes", 2]]],
    ],
    lore: [[29, 6, "cy_arch_reelmachine"]],
  });
  // B6: the 2000s and after. Cubicles, a server room, a conference room.
  archFloor(6, {
    floor: "t", floor2: "c",
    rooms: [[28, 22, 6, 5], [4, 12, 22, 13], [26, 22, 2, 2], [2, 2, 10, 7], [6, 9, 2, 3], [14, 2, 10, 6, "c"], [18, 8, 2, 4], [24, 4, 1, 2], [25, 2, 8, 6]],
    deco: [
      ...[15, 19].flatMap((y) => Array.from({ length: 20 }, (_, i) => i + 5).filter((x) => x % 6 !== 3).map((x) => [x, y, "-"])),
      ...[14, 18, 23].flatMap((y) => [6, 12, 18, 24].map((x) => [x, y, "E"])),
      ...[3, 5].flatMap((y) => [3, 4, 6, 7, 9, 10].map((x) => [x, y, "E"])),
      [16, 4, "j"], [17, 4, "j"], [18, 4, "j"], [19, 4, "j"], [20, 4, "j"], [21, 4, "j"], [14, 7, "p"], [23, 7, "p"],
    ],
    gate: [[24, 4], [24, 5]],
    up: [33, 26], upIn: [32, 26], down: [31, 3], downIn: [30, 3],
    save: [14, 2], heal: [32, 6], healScript: "cy_arch_fountain",
    chests: [
      [11, 8, "cy_c_b6a", "The server room's spares shelf. A label maker that never had tape in it, and every cable on the rack labelled by hand anyway, on masking tape. A box of trauma kits.", [["trauma_kit", 2], ["hand_warmer", 1]]],
      [25, 24, "cy_c_b6b", "A cubicle emptied in 2008. Everything taken but the desk plant. A sticky note on the pot: 'Tues/Fri.' The handwriting changes in 2012, and again in 2019. The plant is fine. In the drawer: a sealed care package from the 2009 holiday party.", [["care_package", 2]]],
      [4, 24, "cy_c_b6c", "The badge printer, 2011. In the reject tray, a badge with a photo of a man in mid-sneeze. The clip end is worn white. In the out tray: second opinions.", [["second_opinion", 2], ["field_notes", 2]]],
    ],
    lore: [[23, 1, "cy_arch_whiteboard"]],
  });
  // The reading room
  const ans = build([
    "----------------",
    "-kkkk_kkkk_kkkX-",
    "-______________-",
    "-k____cccc____k-",
    "-k___cccccc___k-",
    "-k___ccjjcc___k-",
    "-k___cccccc___k-",
    "-k____cccc____k-",
    "-______________-",
    "-p____________p-",
    "-E_____X!______-",
    "----------------",
  ], { "!": ["_", "entry"] });
  G.maps.cy_answer = {
    name: "The Reading Room", music: "tense", tiles: ans.tiles, entry: ans.pts.entry, markers: { entry: ans.pts.entry, top: [14, 2] },
    npcs: [],
    events: [
      ...Array.from({ length: 14 }, (_, i) => ({ x: i + 1, y: 8, on: "step", script: "cy_answer_go", cond: "!cy_answer_beaten" })),
      { x: 1, y: 10, on: "act", script: "cy_arch_save" },
      { x: 7, y: 5, on: "act", script: "cy_answer_table" },
      { x: 8, y: 5, on: "act", script: "cy_answer_table" },
    ],
    warps: [
      { x: 7, y: 10, to: "cy_arch_b6", at: "down_in" },
      { x: 14, y: 1, to: "world", at: "cy_plant_ridge", cond: "cy_answer_beaten", locked: "cy_answer_elevator" },
    ],
  };

  // ===========================================================================
  // PUSHES ONTO EXISTING MAPS
  // ===========================================================================
  // --- The overworld: markers, icons, warps, benchmark disks, the truck pull-off, the Aldrich lane ---
  const WM = G.maps.world;
  if (WM) {
    const MK = { cy_river: [33, 14, "G"], cy_signal_hill: [23, 18, "M"], cy_storage: [29, 33, "S"], cy_plant_ridge: [32, 15, "M"], cy_fence: [34, 29, "S"] };
    const rows = WM.tiles.map((r) => r.split(""));
    for (const [k, [x, y, ic]] of Object.entries(MK)) { rows[y][x] = ic; WM.markers[k] = [x, y]; }
    WM.tiles = rows.map((r) => r.join(""));
    addWarp("world", { x: 33, y: 14, to: "cy_river" });
    addWarp("world", { x: 23, y: 18, to: "cy_wkrd", cond: "quest:qco_night_line", locked: "cy_signal_locked" });
    addWarp("world", { x: 29, y: 33, to: "cy_storage", cond: "quest:qco_footlocker", locked: "cy_storage_locked" });
    addWarp("world", { x: 32, y: 15, to: "cy_arch_b1", at: "up_in", cond: "tn_darlene_key&act>=6", locked: "cy_ridge_locked" });
    addWarp("world", { x: 34, y: 29, to: "cy_fence" });
    // the fire tower: after Act I, its stairs go up to Neva's lookout (the Act I event stays as built)
    addWarp("world", { x: 22, y: 36, to: "cy_lookout", cond: "fire_tower&act>=2" });
    // Martin's six disks (one is on the college quad)
    for (const [x, y, k] of [[25, 35, "lookout"], [48, 26, "rest"], [34, 25, "bridge"], [28, 15, "ridge"], [32, 29, "fence"]])
      addEvent("world", { x, y, on: "step", script: "cy_bm_" + k, cond: "quest:qco_benchmarks&!cy_bm_" + k });
    addEvent("world", { x: 39, y: 23, on: "step", script: "cy_truck_stop", cond: "cy_oil_waiting&!has:cy_cabin_filter&!cy_car" });
    addEvent("world", { x: 23, y: 23, on: "step", script: "cy_aldrich", cond: "!cy_aldrich" });
  }

  // --- Arden (town) ---
  addEvent("arden", { x: 7, y: 18, on: "act", script: "cy_marquee" });
  addEvent("arden", { x: 3, y: 18, on: "act", script: "cy_service_bay" });
  addEvent("arden", { x: 24, y: 34, on: "act", script: "cy_mercer_car" });
  addEvent("arden", { x: 48, y: 23, on: "act", script: "cy_fence_line", cond: "act<5" });
  addNpc("arden", { id: "cy_laszlo", x: 46, y: 23, look: LOOK.laszlo, dir: "right", talk: "cy_szabo", cond: "act>=5" });
  addNpc("arden", { id: "cy_andy", x: 47, y: 23, look: LOOK.andy, dir: "left", talk: "cy_szabo", cond: "act>=5" });
  addEvent("arden", { x: 36, y: 26, on: "act", script: "cy_bisc_1", cond: "act==1&!cy_bisc_f1" });
  addEvent("arden", { x: 60, y: 23, on: "act", script: "cy_hospital_sign" });   // the lamppost on the verge below the Main Street sidewalk
  addEventAt("arden", { x: 1, y: 20, on: "step", script: "cy_martin_news", cond: "act>=6&cy_martin_visited&!cy_martin_died" });
  addNpc("arden", { id: "cy_albee", x: 30, y: 30, look: "cy_albee", dir: "down", talk: "cy_albee_talk", cond: "act<7" });

  // --- Arden Service ---
  addEvent("arden_service", { x: 11, y: 5, on: "act", script: "cy_sv_counter" });
  addEvent("arden_service", { x: 12, y: 1, on: "act", script: "cy_radio_shop" });
  addEvent("arden_service", { x: 3, y: 1, on: "act", script: "cy_byrd", cond: "cy_car" });
  addEvent("arden_service", { x: 5, y: 4, on: "act", script: "cy_bisc_3", cond: "act==3&!cy_bisc_f3" });
  addEvent("arden_service", { x: 8, y: 1, on: "act", script: "cy_footlocker_start", cond: "act>=5&act<=6&!quest:qco_footlocker" });
  for (const [x, y] of [[16, 2], [17, 2], [16, 3], [17, 3], [18, 3]]) addEventAt("arden_service", { x, y, on: "step", script: "cy_c2", cond: "has:cy_footlocker&!cy_cal_loyal" });

  // --- Mercer house: the kitchen radio ---
  addEvent("mercer_house", { x: 4, y: 7, on: "act", script: "cy_radio_home" });
  addEventAt("mercer_house", { x: 11, y: 11, on: "step", script: "cy_martin_news", cond: "act>=6&cy_martin_visited&!cy_martin_died" });

  // --- The Lantern: Martin becomes ours once he's met; his stool ---
  {
    const ln = G.maps.lantern, mo = ln && (ln.npcs || []).find((n) => n.id === "martin");
    if (ln && mo) {
      ln.npcs.push({ id: "cy_martin", x: mo.x, y: mo.y, look: "martin", dir: "up", talk: "cy_martin_talk", cond: "cy_martin_mine&!cy_martin_hosp" });
      ln.npcs.push({ id: "cy_martin6", x: mo.x, y: mo.y, look: "martin", dir: "up", talk: "cy_martin_talk", cond: "act>=6&cy_martin_hosp&!cy_martin_visited&!cy_martin_closed" });
      const ent = ln.entry;
      addEventAt("lantern", { x: ent[0], y: ent[1], on: "step", script: "cy_martin_news", cond: "act>=6&cy_martin_visited&!cy_martin_died" });
      addEventAt("lantern", { x: ent[0], y: ent[1], on: "step", script: "cy_ln_hosp", cond: "act==5&questdone:qco_benchmarks&!cy_martin_hosp" });
      addEventAt("lantern", { x: ent[0], y: ent[1], on: "step", script: "cy_ln_switch", cond: "met_martin&!cy_martin_mine" });
      addEventAt("lantern", { x: mo.x, y: mo.y, on: "act", script: "cy_c5_stool", cond: "cy_funeral_done&!cy_martin_closed" });
    }
  }
  addEvent("lantern", { x: 21, y: 3, on: "act", script: "cy_bisc_5", cond: "act==5&!cy_bisc_f5" });

  // --- St. Brigid's: the funeral ---
  {
    const cm = G.maps.church;
    if (cm) {
      addEventAt("church", { x: cm.entry[0], y: cm.entry[1], on: "step", script: "cy_martin_news", cond: "act>=6&cy_martin_visited&!cy_martin_died" });
      addEventAt("church", { x: cm.entry[0], y: cm.entry[1], on: "step", script: "cy_funeral", cond: "cy_martin_died&!cy_funeral_done" });
      const fc = "cy_martin_died&!cy_funeral_done";
      for (const [id, x, y, look, talk] of [["cy_f_sarah", 3, 7, "sarah", "cy_f_talk"], ["cy_f_gil", 4, 7, LOOK.gil, "cy_f_talk"], ["cy_f_royce", 5, 7, LOOK.royce, "cy_f_talk"],
        ["cy_f_bev", 11, 7, LOOK.bev, "cy_f_talk"], ["cy_f_hale", 12, 7, "hale", "cy_f_talk"], ["cy_f_surveyor", 13, 9, "cy_surveyor", "cy_f_talk"]])
        addNpc("church", { id, x, y, look, dir: "up", talk, cond: fc });
    }
  }

  // --- Arden College: students, the store table, side doors, the quad disk ---
  addNpc("college", { id: "cy_student_ret", x: 19, y: 9, look: "cy_student3", dir: "left", talk: "cy_student_ret" });
  addNpc("college", { id: "cy_student_hh", x: 4, y: 8, look: "student", dir: "up", talk: "cy_student_hh", cond: "act>=2&act<5" });
  addNpc("college", { id: "cy_store_clerk", x: 22, y: 12, look: "cy_clerk2", dir: "down", talk: "cy_campus_clerk" });
  addEvent("college", { x: 7, y: 5, on: "act", script: "cy_hale_door" });
  addEvent("college", { x: 26, y: 5, on: "act", script: "cy_tunnel_door" });
  addEvent("college", { x: 16, y: 5, on: "act", script: "cy_elise_door" });
  addEvent("college", { x: 15, y: 10, on: "step", script: "cy_bm_quad", cond: "quest:qco_benchmarks&!cy_bm_quad" });

  // --- Warren Observatory ---
  addEvent("observatory", { x: 2, y: 3, on: "act", script: "cy_evaluations" });
  addEvent("observatory", { x: 9, y: 1, on: "act", script: "cy_reduction" });
  addEvent("observatory", { x: 7, y: 8, on: "act", script: "cy_plaque" });
  addEvent("observatory", { x: 16, y: 1, on: "act", script: "cy_harold_shelf" });
  addEvent("observatory", { x: 7, y: 1, on: "act", script: "cy_stars" });

  // --- College library: the county road files ---
  addEvent("college_library", { x: 1, y: 3, on: "act", script: "cy_road_files" });

  // --- Valley Motel: the hall to the rooms ---
  addEvent("valley_motel", { x: 13, y: 3, on: "act", script: "cy_motel_hall" });

  // --- Arden Regional Airport: Biscuit sees people off ---
  addEvent("arden_airport", { x: 0, y: 4, on: "act", script: "cy_bisc_7", cond: "act==7&!cy_bisc_f7" });
  addNpc("arden_airport", { id: "cy_albee7", x: 2, y: 5, look: "cy_albee", dir: "left", talk: "cy_albee7_talk", cond: "act==7" });

  // ===========================================================================
  // SCRIPTS
  // ===========================================================================
  Object.assign(G.scripts, {
    // -------------------------------------------------------------------------
    // WORLD
    // -------------------------------------------------------------------------
    cy_signal_locked: [...N("Signal Hill. A radio mast with a red light on top, blinking at nobody. A cinderblock building at its foot: WKRD 1340. The gate is padlocked.", "A sign: ENGINEER ON CALL, and a phone number that someone crossed out in 2017.")],
    cy_storage_locked: [...N("COUNTY ROAD 19 SELF STORAGE. UNITS 1-40. Rows of orange roll-up doors and a dog asleep in the office window. You don't have a unit here.")],
    cy_ridge_locked: [
      ...N("A chain-link gate on the ridge north of town, and behind it a squat concrete building with no windows: ARDEN PLANT - MAIN SITE RECORDS.", "The badge reader is new. The padlock under it is not."),
      IF("act<6", [say("Orion", "Not my building. Not my badge.")], [say("Orion", "The lock's older than the badge reader. Somebody would have to have the key.")]),
    ],
    cy_aldrich: [...N("An overgrown lane. A rusted sign: ALDRICH. The gate is chained. Somebody else's story."), set("cy_aldrich")],
    cy_truck_stop: [
      ...N("A truck pull-off where the interstate leaves the county. One rig, idling, a folding chair beside it."),
      say("Trucker", "Cabin filter? For that? Yeah. I've got everything but a bed."),
      IF("gold>=18", [say("Trucker", "Eighteen. Cal pays twenty-two for these. Tell him that or don't."), ["gold", -18]], [say("Trucker", "You're short. Take it. Tell Cal he owes me a coffee. He'll know.")]),
      give("cy_cabin_filter"),
      Q("qco_oil_change", "step", "A cabin filter, out of a trucker's cab at the county line. Back to Arden Service."),
      obj("Take the filter back to Cal at Arden Service."),
    ],

    // --- Martin's benchmark loop ---
    cy_bm_lookout: [call("cy_bm_pre"), ...N("STA. LOOKOUT. A brass disk in a concrete post at the foot of the fire tower."), call("cy_bm_fight"), ...N("You shoot it against the next station. It checks within a hundredth of a foot."), set("cy_bm_lookout"), call("cy_bm_post")],
    cy_bm_rest: [call("cy_bm_pre"), ...N("STA. REST. A brass disk beside the rest-area map, under forty years of thumbprints."), call("cy_bm_fight"), ...N("It checks. Martin wrote the same number in 1983, in a smaller hand."), set("cy_bm_rest"), call("cy_bm_post")],
    cy_bm_ridge: [call("cy_bm_pre"), ...N("STA. RIDGE RD. A brass disk in the ditch where the Harrow Ridge road starts to climb."), call("cy_bm_fight"), ...N("It checks within a hundredth."), set("cy_bm_ridge"), call("cy_bm_post")],
    cy_bm_fence: [call("cy_bm_pre"), ...N("STA. FENCE. A brass disk by the airport perimeter fence. A security camera watches you crouch next to it for a while, then loses interest."), call("cy_bm_fight"), ...N("It checks."), set("cy_bm_fence"), call("cy_bm_post")],
    cy_bm_quad: [call("cy_bm_pre"), ...N("STA. QUAD. A brass disk in the middle of the college quad. Two students step around you without looking up from their phones."), call("cy_bm_fight"), ...N("It checks within a hundredth of a foot."), set("cy_bm_quad"), call("cy_bm_post")],
    cy_bm_bridge: [
      call("cy_bm_pre"),
      ...N("STA. RIVER BR. A brass disk set in the east abutment of the interstate bridge. The concrete around it is a slightly different gray from the rest."),
      call("cy_bm_fight"),
      ...N("You shoot it against the other five. It doesn't check.", "Three tenths of a foot, give or take. The same three tenths Martin wrote down in 1983."),
      say("Orion", "Huh."),
      set("cy_bm_bridge"), call("cy_bm_post"),
    ],
    cy_bm_pre: [IF("has:cy_field_book", [...N("You open Martin's field book to the 1983 loop.")])],
    cy_bm_fight: [...N("Your reading wanders. Then it argues with you."), ["battle", "cy_t_mark"]],
    cy_bm_post: [
      ["counter", "cy_bm", 1],
      IF("count:cy_bm>=6", [Q("qco_benchmarks", "step", "All six disks read. Five close. Take the numbers to Martin at the Lantern."), obj("All six disks read. Martin, at the Lantern counter.")], [
        IF("count:cy_bm==3", [Q("qco_benchmarks", "step", "Three disks read. Martin will want to hear about it."), obj("Three of Martin's six disks read. He'll want the numbers.")], [Q("qco_benchmarks", "step", "Another of Martin's disks, read against the next.")]),
      ]),
    ],

    // -------------------------------------------------------------------------
    // NIGHT LINE (L7): every radio in the county
    // -------------------------------------------------------------------------
    cy_radio_home: [...N("The radio on the windowsill over the sink. Leah keeps it on WKRD for the school closings."), call("cy_radio")],
    cy_radio_shop: [...N("The shop radio on the parts shelf, held together with electrical tape and loyalty. WKRD 1340."), call("cy_radio")],
    cy_radio_car: [...N("You sit in the car and turn the key one click. The dash lights up. WKRD 1340, where it always is."), call("cy_radio")],
    cy_radio: [
      // T0: Night Line is live 21:00-04:59, by the real clock; the rest of the day is the Swap Shop or the rerun
      IF("act==1", [IF("time:night,late", [...N("WKRD 1340. Night Line with Marty Vance, live, the way it's been live since 2006.")],
        [...N("WKRD 1340, the voice of the valley. The Swap Shop: tire chains, a canoe, 'a recliner with history.' The man wants twenty dollars for it. The history is extra.")])], [
        IF("time:night,late", [...N("Night Line with Marty Vance. Live, the way it's been live since 2006.")], [...N("WKRD is rerunning last night's Night Line. The station can't afford anything else, and nobody has ever complained.")]),
        IF("act==2", [call("cy_nl_2")]), IF("act==3", [call("cy_nl_3")]), IF("act==4", [call("cy_nl_4")]),
        IF("act==5", [call("cy_nl_5")]), IF("act==6", [call("cy_nl_6")]), IF("act>=7", [call("cy_nl_7")]),
      ]),
    ],
    cy_nl_2: [
      IF("!cy_nl2", [
        say("Dale", "Marty, the planes over the reservoir. Same grid every morning—"),
        say("Marty", "Planes land, Dale."),
        IF("party:cal", [say("Cal", "He's not wrong about the grid."), say("Orion", "They're approach paths."), say("Cal", "That's what a grid is.")]),
        set("cy_nl2"), ["counter", "cy_nl", 1],
      ], [call("cy_nl_filler")]),
    ],
    cy_nl_3: [
      IF("!cy_nl3", [
        say("Dale", "Marty, that fella from Arden's off to Washington. You know who else went to Washington?"),
        say("Marty", "Everybody, Dale. It's Washington."),
        IF("!cy_nl2", [say("Dale", "And the planes over the reservoir. Same grid every morning—"), say("Marty", "Planes land, Dale.")]),
        set("cy_nl3"), ["counter", "cy_nl", 1],
      ], [call("cy_nl_filler"), IF("!cy_nl3b", [set("cy_nl3b"), ["counter", "cy_nl", 1]])]),
      IF("count:cy_nl>=2&!quest:qco_night_line", [call("cy_marty_call")]),
    ],
    cy_nl_4: [
      say("Marty", "National Weather Service says cold by Thursday."),
      ...N("A pause long enough that you check whether the signal dropped."),
      say("Marty", "Gene, wherever you are. ...Next caller."),
    ],
    cy_nl_5: [
      IF("!cy_nl5", [
        say("Dale", "I watched the fella's video. He's right about one thing."),
        say("Marty", "Which thing?"),
        say("Dale", "He says 'probably' a lot. Honest men say 'probably.'"),
        W(1200),
        say("Marty", "...That's actually fair, Dale."),
        set("cy_nl5"),
      ], [
        IF("questdone:qco_night_line&cy_car&!quest:qco_dale", [call("cy_nl_nodale")], [call("cy_nl_filler")]),
      ]),
    ],
    cy_nl_nodale: [
      say("Marty", "Lines are open. Lines are... open."),
      ...N("Nobody calls for a while. Marty plays a whole song, which he never does."),
      say("Marty", "No Dale tonight. Huh."),
      W(900),
      ["sfx", "phone"],
      ...N("Your phone. The WKRD request line, calling out."),
      say("Marty", "It's Marty. I'm on a record, I've got three minutes."),
      say("Marty", "Dale didn't call last night. First time in twelve years. He's at the Valley Motel. Room 12."),
      W(700),
      say("Marty", "I'm not asking you to do anything."),
      ...N("He hangs up before you can say whether you will."),
      Q("qco_dale", "start", "Dale Purcell has called Night Line every night for twelve years. Last night he didn't. Valley Motel, room 12."),
      obj("Valley Motel, room 12. Dale Purcell."),
    ],
    cy_nl_6: [
      IF("cy_dale_done", [
        IF("!cy_nl6", [
          say("Dale", "Nothing tonight, Marty. Just calling to say hi."),
          W(1800),
          say("Marty", "Hi, Dale."),
          set("cy_nl6"),
        ], [call("cy_nl_filler")]),
      ], [
        IF("!cy_nl6", [say("Dale", "Marty, the geese are back on the reservoir. Same formation every morning—"), say("Marty", "Geese land, Dale."), set("cy_nl6")], [call("cy_nl_filler")]),
      ]),
    ],
    cy_nl_7: [
      say("Marty", "Somebody from Arden is flying south this week. Cal Rourke put it on his sign, so it's official."),
      IF("cy_dale_done", [say("Dale", "Tell him planes land, Marty."), say("Marty", "He knows, Dale.")], [say("Marty", "Wherever you're going, fella. Call in when you get there. Collect, if you have to.")]),
    ],
    cy_nl_filler: [
      IF("night&!cy_nlf_a&!cy_martin_died", [
        set("cy_nlf_a"),
        say("Marty", "Caller, you're on Night Line."),
        say("Caller", "Yeah, Marty, I just want to say the light at Main and Mill is timed against me—"),
        say("Marty", "Gil, I know it's you."),
      ], [IF("night&!cy_nlf_b", [
        set("cy_nlf_b"),
        say("Caller", "Marty, the ice machine at the Valley Motel—"),
        say("Marty", "It's thinking about it, Earl. We all are."),
      ], [IF("night", [
        ...N("Mrs. Albee calls about a beagle. Marty says he'll put it out on the air. He has put it out nine times this year. He puts it out again."),
      ], [
        ...N("A woman calls to report that her neighbor's wind chime is in a minor key on purpose. Marty takes her seriously for six minutes."),
        say("Marty", "That's the show. Same time tomorrow, God and the transmitter willing."),
      ])])]),
    ],
    cy_marty_call: [
      W(700),
      ["sfx", "phone"],
      ...N("Your phone. A local number. The station's, it turns out."),
      say("Marty", "This Orion Mercer? Marty Vance. Night Line. Cal Rourke gave me your number. He says you fix clocks."),
      say("Orion", "Instruments."),
      say("Marty", "Close enough. Our transmitter's been dropping out. Middle of a caller, gone. Engineer quit in 2017. You're an engineer. Sort of."),
      say("Marty", "Signal Hill, west of town. Door's open. I'm in the booth from nine. Don't touch anything labeled GENE."),
      Q("qco_night_line", "start", "Night Line's transmitter keeps dropping out. Marty Vance wants someone who knows what a carrier is."),
      obj("Signal Hill, west of Arden: WKRD's transmitter building."),
    ],

    // -------------------------------------------------------------------------
    // QCO_OIL_CHANGE (L8) and Arden Service
    // -------------------------------------------------------------------------
    cy_mercer_car: [
      IF("act>=2&!cy_car&!quest:qco_oil_change", [
        ...N("Your car, on Maple. The oil light has been on since August. It has the patience of a much older warning."),
        say("Orion", "Cal said Thursday."),
        // T0: the real weekday
        IF("wd:thu", [...N("It is, as it happens, Thursday.")], [...N("It isn't Thursday. Cal will say it's close enough.")]),
        Q("qco_oil_change", "start", "The oil light has been on since August. Cal has been saying Thursday since before any of this."),
        obj("Bring the car around to Arden Service."),
      ], [
        IF("cy_car", [call("cy_radio_car")], [IF("act==1", [IF("wd:thu", [...N("Your car. The oil light is on. Cal said Thursday. It is Thursday. You have work.")], [...N("Your car. The oil light is on. Cal said Thursday. It isn't Thursday.")]), call("cy_radio_car")], [...N("Your car. The oil light, glowing like it's proud of itself."), call("cy_radio_car")])]),
      ]),
    ],
    cy_service_bay: [
      IF("quest:qco_oil_change&!cy_car", [
        IF("has:cy_cabin_filter", [call("cy_oil_work")], [
          IF("cy_oil_waiting", [say("Cal", "Filter. The trucker at the county-line pull-off, east on the interstate. He's got everything. Bring cash, he doesn't take opinions.")], [
            ...N("You bring the car around to the bay. Cal comes out wiping his hands on a rag that has never once been clean."),
            IF("wd:thu", [say("Cal", "Thursday. Told you. Pop it.")], [say("Cal", "Thursday, I said. Close enough. Pop it.")]),
            ...N("He looks under the hood, then in the cabin, then at you."),
            say("Cal", "Your cabin filter's got a situation. I don't stock that size. Trucker parks at the pull-off where the interstate leaves the county. Sells filters out of his cab."),
            say("Orion", "That's how you get parts?"),
            say("Cal", "That's how everybody gets parts. You just never asked."),
            set("cy_oil_waiting"),
            Q("qco_oil_change", "step", "Cal needs a cabin filter. A trucker at the county-line pull-off sells them out of his cab."),
            obj("Buy a cabin filter from the trucker at the pull-off, east on the interstate."),
          ]),
        ]),
      ], [
        IF("cy_car", [...N("The service bay. Your car's old spot on the lift has a mouse-sized nest of shop rags in the corner now. Byrd's.")],
          [...N("The service bay door, half up. A radio inside, a lift, a man's legs sticking out from under a pickup.")]),
      ]),
    ],
    cy_oil_work: [
      ...N("Cal rolls the car into the bay and disappears under it. For a while there's only the sound of a man arguing with a drain plug."),
      W(700),
      say("Cal", "Know what's wrong with the Browns? Everybody guesses. Coach guesses. Quarterback guesses. Hand me the fourteen."),
      ...N("You hand him a wrench."),
      say("Cal", "That's a thirteen. It's written on it. Look at it before you hand it to me."),
      say("Cal", "Same with the line. You don't guess where the blitz comes from, you watch the feet. Pop the hood."),
      ...N("You pop the hood."),
      say("Cal", "What do you see?"),
      CH(null, [
        ["A belt that's glazed", [say("Cal", "Good. That's a belt. It's glazed. That's a fact you can put a wrench on.")]],
        ["An engine", [say("Cal", "It's all engine. Narrow it down. Glazed belt, top left. You'd have found it.")]],
        ["Something that shouldn't be there", [say("Cal", "Now we're talking.")]],
      ]),
      say("Cal", "See? Pop the hood. Look before you guess."),
      say("Cal", "Except the Browns. The Browns are a guess."),
      ...teach("mechanic", "cal"),
      W(600),
      ...N("He slides out on the creeper with something cupped in his hands."),
      say("Cal", "Your car's fine. Your cabin filter had a mouse in it. The mouse is fine. I named him Byrd."),
      say("Orion", "After the admiral."),
      say("Cal", "After the admiral."),
      W(500),
      say("Cal", "He also left early."),
      ["take", "cy_cabin_filter", 1],
      say("Cal", "Take the torque wrench. I've got two. One's for show."),
      give("sy_torque_wrench"),
      ["car", true], set("cy_car"),
      say("Cal", "Drives like a car now. You're welcome. Byrd says hi."),
      ...N("(On the overworld, press A to get in or out of the car. It stays on roads and doesn't stop for anything in the fields.)"),
      Q("qco_oil_change", "done", "Thursday. Oil, belt, cabin filter, one mouse. The car is yours again."),
      call("tn_main_obj"),
    ],
    cy_byrd: [...N("A shoebox on the shelf with holes punched in the lid. BYRD, in marker.", "Inside: shredded receipts, a bottle cap of water, and a mouse who looks at you like you're the one who left early.")],
    cy_sv_counter: [
      IF("cy_car&!party:cal", [...N("A hand-lettered sign on the parts counter: IF I'M UNDER A CAR, YELL. PRICES ARE PRICES.")], [
        IF("party:cal", [say("Cal", "Parts counter's open. Family discount: I don't charge you for the advice.")], [...N("Arden Service's parts counter. A bell, a coffee can of loose bolts, a calendar from a tire company that went under.")]),
      ]),
      IF("cy_car", [...teach("mechanic", "cal")]),
      ["shop", "cy_service_shop"],
    ],

    // -------------------------------------------------------------------------
    // QCO_MARQUEE (L3)
    // -------------------------------------------------------------------------
    cy_marquee: [
      IF("!quest:qco_marquee", [Q("qco_marquee", "start", "Cal's letter board. It has opinions, and none of them have apostrophes.")]),
      IF("act>=7", [call("cy_mq_7")], [
        IF("act==6", [call("cy_mq_6")], [
          IF("act==5", [call("cy_mq_5")], [
            IF("act==4", [...N("The letter board out front of Arden Service:", "TIRES ROTATED / ROME WASNT BUILT IN A DAY (CHECKED)")], [
              IF("act==3", [call("cy_mq_3")], [
                IF("highjump_dead", [...N("The letter board out front of Arden Service:", "OIL CHANGE $29.99 / DONT ASK ME ABOUT 1947"),
                  IF("!cy_mq_dont", [set("cy_mq_dont"), Q("qco_marquee", "step", "DONT ASK ME ABOUT 1947. Still no apostrophe.")])],
                  [...N("The letter board out front of Arden Service:", "OIL CHANGE $29.99 / ASK ME ABOUT 1947")]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
    cy_mq_3: [
      IF("cy_mq_swamp", [
        ...N("The letter board out front of Arden Service:", "WASHINGTON WAS NOT BUILT ON A SWAMP (MOSTLY) / WIPER BLADES"),
        IF("!cy_mq_swamp2", [
          IF("party:cal", [say("Cal", "Nadia sent me four sources. Four. On a Sunday.")], [...N("Cal leans out of the bay door."), say("Cal", "Nadia sent me four sources. Four. On a Sunday.")]),
          set("cy_mq_swamp2"), Q("qco_marquee", "step", "WASHINGTON WAS NOT BUILT ON A SWAMP (MOSTLY). Four sources. On a Sunday."),
        ]),
      ], [
        ...N("The letter board out front of Arden Service:", "WIPER BLADES / WASHINGTON WAS BUILT ON A SWAMP"),
        IF("party:nadia", [say("Nadia", "It wasn't. Mostly. I'll send him something."), set("cy_mq_swamp")], [
          IF("party:elise", [say("Elise", "Parts of it were tidal flats. That's not a swamp. I'll get Nadia to send him something."), set("cy_mq_swamp")]),
        ]),
      ]),
    ],
    cy_mq_5: [
      IF("cy_cal_loyal&!cy_mq_family", [
        ...N("The letter board out front of Arden Service, lit up after dark:", "CLOSED EARLY / FAMILY"),
        set("cy_mq_family"), Q("qco_marquee", "step", "CLOSED EARLY / FAMILY."),
      ], [
        IF("published", [...N("The letter board out front of Arden Service:", "NO COMMENT / OIL CHANGE $29.99")], [...N("The letter board out front of Arden Service:", "OIL CHANGE $29.99 / STILL OPEN")]),
      ]),
    ],
    cy_mq_6: [
      ...N("The letter board out front of Arden Service:", "WE DONT KNOW / BRAKES"),
      IF("!has:sy_marquee_letter", [
        IF("party:cal", [...N("Cal digs in his jacket and hands you something small and black. An apostrophe, from the letter kit.")], [...N("Cal comes out of the bay, digs in his coveralls and hands you something small and black. An apostrophe, from the letter kit.")]),
        say("Cal", "The spare. Been looking for somewhere to put it for eleven years."),
        give("sy_marquee_letter"),
        Q("qco_marquee", "step", "WE DONT KNOW / BRAKES. Cal gave me the spare apostrophe."),
      ]),
    ],
    cy_mq_7: [
      ...N("The letter board out front of Arden Service:", "CLOSED. GONE SOUTH WITH A FRIEND."),
      IF("!questdone:qco_marquee", [
        IF("party:cal", [say("Cal", "First sign I ever put up that's just true.")]),
        Q("qco_marquee", "done", "CLOSED. GONE SOUTH WITH A FRIEND."),
      ]),
    ],

    // -------------------------------------------------------------------------
    // QCO_FOOTLOCKER (C2)
    // -------------------------------------------------------------------------
    cy_footlocker_start: [
      ...N("A key on a nail by the parts shelf, tagged UNIT 19 in Cal's handwriting. The tag is older than the shop."),
      IF("cal_dismissed", [say("Cal", "You don't have to come.")]),
      IF("cy_fl_seed", [say("Cal", "Dad's footlocker. I told you about it. Unit 19, County Road 19. Thirty years I've paid rent on a box I won't open.")],
        [say("Cal", "There's a footlocker in my storage unit. Unit 19, County Road 19. I've never opened it.")]),
      say("Cal", "You're going to stand there while I do."),
      IF("!party:cal", [["join", "cal"]]),
      Q("qco_footlocker", "start", "Walt Rourke's footlocker, in Unit 19 on County Road 19. Cal has never opened it. He wants a witness."),
      obj("County Road 19 Self Storage, south of Arden. Unit 19."),
    ],
    cy_storage_enter: [
      ...N("Unit 19 is not a unit. It's three units with the walls knocked through, and every one of them is boxes."),
      say("Cal", "Every theory I ever had that didn't fit in the shop."),
      say("Cal", "Footlocker's at the back. It's always at the back."),
      ...N("Something in the stacks shifts. A box labelled ROSWELL - CONT'D leans out into the aisle on its own."),
      set("cy_storage_seen"),
    ],
    cy_storage_boxes: [...N("Boxes by year. 1991: MOON. 1992: MOON (CONT'D). 1993: MOON (THE REAL STORY). 1994 is just a box marked QUESTIONS.")],
    cy_storage_stacks: [...N("A shelf of VHS tapes. Every label in Cal's capitals. The last one says WATCH THIS ONE FIRST. It's a tape of the 1989 Browns playoff game.")],
    cy_storage_table: [...N("A card table with one chair and an ashtray full of paper clips. A legal pad on top, page one: THINGS I KNOW FOR SURE. The page is blank.")],
    cy_storage_car: [...N("A car under a tarp. You lift a corner: a 1979 Buick with Ohio plates and a Navy decal on the back window."), IF("party:cal", [say("Cal", "Dad's. Runs. I start it every Christmas.")])],
    cy_lights_go: [
      ...N("At the back of the unit, behind the boxes marked HIGHJUMP and the boxes marked HIGHJUMP 2, something is glowing."),
      say("Cal", "That's— no."),
      ...N("It's every version of the story Walt told, all at once. Lights over the ice. Lights under it. Lights that followed the ship home."),
      ["battle", "cy_t_lights", { noRun: true }],
      ...N("The glow goes out. Boxes, floor to ceiling, Cal's capitals on every one."),
      say("Cal", "...Okay. Okay."),
      set("cy_lights_done"),
    ],
    cy_footlocker_take: [
      IF("cy_cal_loyal", [...N("An empty space on the floor the shape of a footlocker. The dust outlines it exactly.")], [
        IF("has:cy_footlocker", [...N("The nook where the footlocker was.")], [
          ...N("A Navy footlocker, gray, W. ROURKE stenciled on the lid. A padlock, the key taped to the hasp a long time ago."),
          say("Cal", "Not here. I'm not opening it in a storage unit."),
          say("Cal", "Shop. On the bench. Like a person."),
          ...N("Cal lifts it himself. He won't let you take an end."),
          give("cy_footlocker"),
          Q("qco_footlocker", "step", "The footlocker, out of Unit 19. Cal wants to open it on his own bench."),
          obj("Take the footlocker back to Cal's bench at Arden Service."),
        ]),
      ]),
    ],
    cy_c2: [
      ["move", "cal", "to:18,3", { face: "up" }],
      ["prop", 18, 2, "box", { nudge: [0, -6] }],
      ...N("You set the footlocker on Cal's bench. He moves the torque wrench and the cold coffee out of the way first, carefully, like he's making room for someone."),
      MU("cal"),
      say("Cal", "Okay."),
      W(700),
      say("Cal", "Okay."),
      ...N("The key turns. The lid sticks, then doesn't."),
      W(600),
      ...N("A 1963 cruise book, the corners gone soft.", "A bundle of ship's-store receipts: cigarettes, a pocketknife, three postcards, a candy bar.",
        "Letters to Cal's mother, in pencil. Cal unfolds one and reads it out loud, flat, like a man reading a parts list."),
      ["pose", "cal", "stand", { face: "down" }],
      ["gesture", "cal", "read"],
      say("Cal", "'Ellie. Cold. Lost four dollars at hearts to a fella from Ohio who cheats. Saw a seal. It looked like your brother.'"),
      ...N("He reads two more. Cold. Cards. Cold. The food. Cold."),
      W(700),
      ...N("At the bottom, one photograph. A young sailor in front of white. Nothing behind him but white, and him squinting at whoever held the camera."),
      ...N("Cal turns it over. On the back, in pencil:"),
      W(600),
      ...N("Nothing out here, Cally. Just the most beautiful nothing you ever saw."),
      W(1200),
      say("Cal|sad", "He never told me that. He told me about lights."),
      W(900),
      say("Cal|sad", "I spent thirty years on the lights."),
      say("Orion", "He wrote you this."),
      say("Cal", "Yeah."),
      ["gesture", "cal", "chest"],
      ...N("He puts the photo in his shirt pocket."),
      say("Cal", "Yeah, he did."),
      W(1500),
      ...N("Neither of you says anything for a while. The shop clock ticks. Out front, a car slows for the sign and keeps going."),
      W(900),
      ["gesture", "cal", null],
      ["quiet", true],
      ...N("Later, Cal lifts a wrench out of the footlocker and a deck jacket that still holds the shape of someone's shoulders. He puts them in your hands without explaining."),
      ["take", "cy_footlocker", 1],
      give("sy_walt_wrench"), give("sy_deck_jacket"), give("cy_walt_photo"),
      ["resolve", "cal", "sy_rs_beautiful"],
      W(900),
      ["quiet", false],
      ...N("Cal's Resolve is now Beautiful Nothing."),
      set("cy_cal_loyal"),
      Q("qco_footlocker", "done", "Walt's footlocker: cards, cold, and one photograph. Nothing out here, Cally."),
      call("tn_main_obj"),
    ],

    // -------------------------------------------------------------------------
    // QCO_RETRACTION (L9), QCO_HALE_HALL, QCO_HAROLD (C6)
    // -------------------------------------------------------------------------
    cy_student_ret: [
      IF("act>=5", [say("Student", "Dr. Warren's laminated sign has a laminated sign under it now. It says 'YES, I MADE TWO.'")], [
        say("Student", "Did you know Dr. Warren retracted her own paper? In 2009. She found the mistake herself and printed it."),
        say("Student", "Who does that?"),
        IF("act>=2&!quest:qco_retraction", [Q("qco_retraction", "start", "In 2009 Elise retracted her own paper. A student wants to know who does that.")]),
      ]),
    ],
    cy_evaluations: [
      IF("quest:qco_retraction", [
        ...N("A binder on the shelf: COURSE EVALUATIONS, ANONYMOUS. You open it."),
        ...N("'Dr. Warren is not nice. I learned more than in any other class. I'm still angry.'"),
        ...N("'She wrote ADJECTIVES in the margin of my lab report fourteen times.'"),
        ...N("'5/5. Would be terrified again.'"),
        W(600),
        say("Elise", "Put that down."),
        IF("!cy_evals_read", [set("cy_evals_read"), Q("qco_retraction", "step", "Her course evaluations. 'Would be terrified again.' She wants them put down.")]),
      ], [...N("A shelf of binders. REFEREE REPORTS. GRANT REJECTIONS (KEEP). COURSE EVALUATIONS, ANONYMOUS.")]),
    ],
    cy_reduction: [
      IF("questdone:qco_retraction", [
        ...N("The observatory computer, a beige tower with a sticker: DO NOT UPDATE."),
        say("Elise", "Find your own error first. Then you've earned an opinion about somebody else's."),
        ...teach("skeptic", "elise"),
      ], [
        IF("quest:qco_retraction", [
          IF("!cy_red_asked", [
            say("Elise", "2009. A transit detection. A planet that wasn't there. I want you to find the error."),
            say("Elise", "I know where it is. I want to know if you find it."),
            set("cy_red_asked"),
          ]),
          ...N("Three printouts, one for each stage of the reduction, in her handwriting, in pen."),
          CH("Where's the error?", [
            ["The timing correction", [say("Elise", "No. I checked the clock for a month. The clock was fine. Look again.")]],
            ["The detrending", [say("Elise", "That's where everybody looks. It's clean. Look again.")]],
            ["The refraction term", [call("cy_retraction_done")]],
          ]),
        ], [...N("The observatory computer, a beige tower with a sticker: DO NOT UPDATE. A folder on the desktop called 2009 - DO NOT OPEN. It's been opened a lot.")]),
      ]),
    ],
    cy_retraction_done: [
      ...N("The refraction term. One line in the middle of page two. The sign is a minus where it should be a plus."),
      ...N("Put it right and the dip in the light curve goes away. The planet was the atmosphere, doing what atmosphere does at a low angle."),
      W(700),
      say("Elise", "Took me eleven days. Took you four minutes. Don't let it go to your head. I wrote it out neatly for you."),
      say("Orion", "You were right to retract."),
      say("Elise", "Good. I'd hate to have been brave for nothing."),
      ...teach("skeptic", "elise"),
      Q("qco_retraction", "done", "The sign of the refraction term. She was right to retract it."),
    ],
    cy_elise_door: [
      IF("act>=5&questdone:qco_retraction", [
        ...N("A laminated sign on the observatory door: NO, I WILL NOT COMMENT."),
        IF("!has:sy_laminated_sign", [
          IF("party:elise", [...N("Elise takes a second, identical sign out of her bag and hands it to you."), say("Elise", "I made two. I knew.")],
            [...N("Taped under it, a second laminated sign and a sticky note: FOR MERCER. I MADE TWO. I KNEW. -E.W.")]),
          give("sy_laminated_sign"),
        ]),
      ], [...N("WARREN OBSERVATORY. HOURS: WHEN DR. WARREN IS IN. (SHE IS IN.)")]),
    ],
    cy_student_hh: [
      say("Student", "Something ticks in the Hale Hall attic at night. Facilities says it's the pipes."),
      say("Student", "Pipes don't tick in fours. I counted. Then I stopped counting, because I have a midterm."),
      IF("!quest:qco_hale_hall", [Q("qco_hale_hall", "start", "Something ticks in the Hale Hall attic at night. Facilities says it's the pipes."), obj("The Hale Hall side door, left of the physics entrance.")]),
    ],
    cy_hale_door: [
      IF("quest:qco_hale_hall", [
        ...N("A side door on Hale Hall, propped open with a wooden wedge. Narrow stairs going up into the dark."),
        ["sfx", "door"], warp("cy_hale_attic"),
      ], [...N("A side door on Hale Hall. FACILITIES ONLY. It's propped open with a wooden wedge anyway.")]),
    ],
    cy_attic_enter: [
      ...N("The attic. Dust, rafters, crates of old demonstration equipment."),
      W(600),
      ...N("Tick."),
      W(600),
      ...N("Tick."),
      IF("party:elise", [say("Elise", "If you say 'ghost' I'm going back downstairs.")]),
      set("cy_attic_seen"),
    ],
    // Round two (hours): Mr. Okafor does the pins at nine (his schedule: the attic 8 to 10 PM). Any other hour the
    // pendulum is explained once and the pins lie where it knocked them; the meeting and the quest wait for nine o'clock.
    cy_pendulum: [IF("!here:okafor", [IF("!cy_pendulum_seen", [
      set("cy_pendulum_seen"),
      ...N("In the middle of the attic, a brass ball on a wire that goes up into the dark, swinging slow over a ring of little wooden pins. Most of the pins are down."),
      W(800),
      ...N("It knocks over one of the last ones. Tick."),
      IF("party:elise", [
        say("Elise", "It's not haunted. It's precessing."),
        say("Elise", "A Foucault pendulum. The swing stays put and the building turns under it. That's the planet, in an attic. Somebody installed this in the seventies and never told anyone."),
      ], [say("Orion", "It's a Foucault pendulum. It's not haunted. It's precessing.")]),
      ...N("Somebody stands them back up. A card is taped to the railing, in pencil: PINS 9 PM. FLOORS 10. —O."),
    ])], [
      IF("cy_pendulum_seen", [...N("The pendulum. This time every pin is standing, and so is a man in a facilities jacket, with one more pin in his hand.")], [
      ...N("In the middle of the attic, a brass ball on a wire that goes up into the dark, swinging slow over a ring of little wooden pins."),
      W(800),
      ...N("It knocks one over. Tick."),
      IF("party:elise", [
        say("Elise", "It's not haunted. It's precessing."),
        say("Elise", "A Foucault pendulum. The swing stays put and the building turns under it. That's the planet, in an attic. Somebody installed this in the seventies and never told anyone."),
      ], [say("Orion", "It's a Foucault pendulum. It's not haunted. It's precessing.")]),
      ]),
      MV("cy_okafor", "LL"),
      say("Mr. Okafor", "Somebody told the right people, back when. Then the right people retired."),
      say("Mr. Okafor", "Okafor. Facilities. I come up every night and stand the pins back up. Forty years."),
      say("Orion", "Why?"),
      say("Mr. Okafor", "Nobody told me to stop."),
      W(900),
      IF("party:elise", [say("Elise", "...Don't stop.")], [say("Orion", "Don't stop.")]),
      EM("cy_okafor", "music"),
      set("cy_pendulum"),
      Q("qco_hale_hall", "done", "The Hale Hall ghost is a Foucault pendulum and a man who stands the pins back up every night."),
      call("tn_main_obj"),
    ])],
    cy_pendulum_look: [...N("The pendulum. The building turns under it, a little, all the time. You only notice if somebody sets out pins.")],
    cy_okafor_talk: [
      IF("cy_pendulum&!has:sy_laser_pointer", [
        say("Mr. Okafor", "This was up here in '98. Somebody's lecture went missing. Take it. Dr. Warren keeps asking whose it is."),
        give("sy_laser_pointer"),
      ], [IF("cy_pendulum&!cy_okafor_hale", [
        set("cy_okafor_hale"),
        say("Mr. Okafor", "Hale Hall's for a dean. Nineteen-twelve. Not the weatherman. Everybody asks."),
      ], [IF("cy_pendulum", [say("Mr. Okafor", "Nine o'clock, I do the pins. Ten o'clock, I do the floors. Eleven, I listen to Night Line. Then I go home.")],
        [say("Mr. Okafor", "You heard the ticking. Go look. It's very old and very polite.")])])]),
    ],
    cy_plaque: [
      ...N("A bronze plaque by the door: WARREN OBSERVATORY. GIFT OF HAROLD WARREN, DDS. 1988."),
      IF("act>=2", [
        say("Elise", "A dentist who loved Saturn and couldn't do long division."),
        IF("!quest:qco_harold", [
          say("Elise", "Everybody assumes the name on the door is how I got the job. I've spent fifteen years making sure it isn't."),
          Q("qco_harold", "start", "The plaque by the door. Harold Warren, DDS. Elise doesn't say more than that."),
        ]),
      ]),
    ],
    cy_harold_shelf: [
      IF("act>=5", [
        IF("cy_tunnels_open", [...N("The empty shelf where Harold's logbooks used to be. A rectangle in the dust, very clean.")], [
          ...N("A shelf with nothing on it but a clean rectangle in the dust."),
          say("Elise", "His logbooks were here. Thirty years of them."),
          say("Elise", "Facilities moved his boxes in 2015. 'Temporary storage.' Under the college. The steam tunnels."),
          say("Elise", "I didn't go get them. I kept meaning to."),
          IF("!quest:qco_harold", [Q("qco_harold", "start", "Harold Warren, DDS, paid for the observatory and kept logbooks for thirty years.")]),
          Q("qco_harold", "step", "Harold's logbooks went into the steam tunnels in 2015. Elise kept meaning to go get them."),
          obj("The steam tunnels under Arden College. Service door on the library."),
          set("cy_tunnels_open"),
        ]),
      ], [
        ...N("A shelf of old observing logs in cloth covers. Elise's hand on some. Someone else's, rounder and more careful, on the older ones."),
        ...N("One of the round-hand spines says SATERN, 1989."),
        IF("party:elise", [say("Elise", "He couldn't spell it. Leave it.")]),
      ]),
    ],
    cy_tunnel_door: [
      IF("cy_tunnels_open", [
        ...N("The library's service door. A sign: STEAM TUNNEL ACCESS. FACILITIES ONLY. A second sign under it, newer: SERIOUSLY."),
        ["sfx", "door"], warp("cy_steam_tunnels"),
      ], [...N("The library's service door. STEAM TUNNEL ACCESS. FACILITIES ONLY. Warm air comes out from under it.")]),
    ],
    cy_tunnels_enter: [
      ...N("The steam tunnels. Warm, wet, loud. Pipes knock somewhere ahead like someone wants in."),
      IF("party:elise", [say("Elise", "Fifteen minutes. Then we leave and I send facilities a strongly worded memo.")]),
      set("cy_tunnels_seen"),
    ],
    cy_tunnels_boiler: [...N("A boiler the size of a truck, painted green in 1931 and again in 1977. A tag: INSPECTED. The date has rusted off.")],
    cy_tunnels_cabinets: [...N("Filing cabinets, floor to ceiling, labelled by somebody who gave up halfway: ADMIN 1960-71, ADMIN 1972-?, ADMIN, MISC, MISC 2, ?")],
    cy_filing_go: [
      ...N("The records vault. Boxes on boxes, cabinets on cabinets, and between you and the back wall, something that has been organizing all of it, badly, since 2015."),
      IF("party:elise", [say("Elise", "That's a filing system. That's what a filing system looks like when nobody reads it.")]),
      ["battle", "cy_t_filing", { noRun: true }],
      ...N("It comes apart into ordinary boxes. One of them says WARREN in a careful, round hand."),
      set("cy_filing_done"),
    ],
    cy_harold_boxes: [
      IF("has:cy_harold_log", [...N("Harold's boxes. The rest of his logs can stay here until Elise decides where they go. She'll decide.")], [
        ...N("Three boxes. HAROLD - LOGS - DO NOT TOSS, in a dentist's careful hand."),
        IF("party:elise", [say("Elise", "He'd met facilities.")]),
        ...N("Inside the top box, a logbook from 1991 with a cloth cover gone soft at the corners."),
        give("cy_harold_log"),
        Q("qco_harold", "step", "Harold's 1991 logbook, out of the steam tunnels. Three entries, and a last page."),
        obj("Harold's logbook. The observatory, with Elise. (Act VI)"),
      ]),
    ],
    cy_stars: [
      IF("act>=6&has:cy_harold_log&!cy_elise_loyal", [call("cy_c6")], [
        IF("cy_elise_loyal&act>=7", [...N("The eyepiece, capped. Elise's sign-up sheet is still next to it. The first name on it is yours.")], [IF("cy_elise_loyal", [
          ...N("The eyepiece. Elise has left a sign-up sheet next to it. The first name on it is yours."),
          ["minigame", "stars"],
          ...N("You write what you saw in the log, with the time, by hand."),
          IF("count:cy_stars<3", [["counter", "cy_stars", 1], give("field_notes")]),
        ], [
          IF("act>=6&quest:qco_harold", [...N("The eyepiece. Elise wants Harold's logbook before she'll look through it with you.")], [...N("The eyepiece of the 16-inch. Somebody has left a dust cap on it with a note: ASK FIRST.")]),
        ])]),
      ]),
    ],
    cy_c6: [
      ["move", "elise", "to:6,2", { face: "right" }],
      ["gesture", "elise", "hold:book"],
      say("Elise", "Three entries. We do them the way he did. Same targets, same order. No software."),
      IF("night", [...N("The slit is open. The roof hums round on its track. Real dark, for Arden.")], [
        ...N("Daylight through the slit. Elise pulls the blackout cloth over the two of you and the old star projector hums on. 'Not the same,' she says. 'Close enough to check his handwriting against.'"),
      ]),
      MU("wonder"),
      ["quiet", true],
      ...N("Harold, August 1991: 'Satern. Rings open. Seeing 3 out of 5. Had to wait for the dog to stop barking.'"),
      say("Elise", "It's a planet. It won't be in any star chart. Find it the way he did."),
      CH("Where is Saturn?", [
        ["Low in the south. The steady one", [...N("Low in the south, a yellow-white point that doesn't twinkle. Planets hold still. Stars shimmer.")]],
        ["The bright one flickering red and blue", [...N("That's a star near the horizon, doing what stars do through a lot of air. Elise turns your shoulder a few degrees south. There: the steady one.")]],
        ["Straight overhead", [...N("Overhead is Vega's part of the sky. Elise turns your shoulder south and down. There: low, steady, yellow-white.")]],
      ]),
      ...N("Through the eyepiece it's small and perfect, rings and all. It has moved a long way since 1991. It looks exactly the way he wrote it."),
      W(600),
      ...N("Harold, October 1991: 'The Pleiades. Counted 7. Mrs. W. counted 6. Mrs. W. right.'"),
      say("Elise", "My mother. She was always right. He wrote it down every time."),
      ["minigame", "stars", ["Pleiades"]],
      ...N("You count six. Then you count seven. Then six."),
      W(600),
      ...N("Harold, November 1991: 'Vega. Blue-white. Bright enough to read by, almost.'"),
      ["minigame", "stars", ["Lyra"]],
      ...N("Vega, almost straight up. Elise doesn't need to look it up. She doesn't look it up."),
      W(900),
      ["pose", "elise", "stand", { face: "down" }],
      ["gesture", "elise", "read"],
      ...N("She turns to the last page with writing on it, and reads it to herself first. Then out loud."),
      W(700),
      ...N("'Clear. Satern, rings open. E. found it by herself tonight. Age 7. Did not need me. Wonderful.'"),
      W(1400),
      say("Elise", "...He spelled Saturn wrong."),
      say("Elise", "S-A-T-E-R-N. Thirty years of looking at it. He always spelled it wrong."),
      W(1200),
      say("Elise|sad", "He was bad at math. He was very good at looking."),
      W(1500),
      ["gesture", "elise", "hold:book"],
      ...N("She closes the logbook and keeps her hand on the cover. After a while she gives it to you to carry, and unscrews the old eyepiece from the 16-inch and gives you that too."),
      ["gesture", "elise", null],
      ["gesture", "player", "hold:book"],
      give("sy_harold_eyepiece"),
      ["resolve", "elise", "sy_rs_wonderful"],
      W(900),
      ["quiet", false],
      ...N("Elise's Resolve is now Wonderful."),
      set("cy_elise_loyal"),
      Q("qco_harold", "done", "Three of Harold's entries, found again. Did not need me. Wonderful."),
      call("tn_main_obj"),
    ],
    cy_campus_clerk: [
      say("Clerk", "Campus store's closed for renovation till 2027, so it's me and a folding table. The red pens sell out every time Dr. Warren grades."),
      ["shop", "cy_campus_store"],
    ],

    // -------------------------------------------------------------------------
    // MARTIN: QCO_BENCHMARKS and QCO_MISCLOSURE (C5)
    // -------------------------------------------------------------------------
    cy_ln_switch: [["npc", "martin", "hide"], set("cy_martin_mine")],
    cy_martin_talk: [
      IF("act==2&has:plate_record&!has:survey_memo&!martin_memory", [call("ln_martin")], [
        IF("questdone:qco_benchmarks", [call("cy_martin_after")], [
          IF("quest:qco_benchmarks", [call("cy_martin_bm")], [
            IF("act>=2&act<=4&met_martin", [call("cy_martin_offer")], [call("ln_martin")]),
          ]),
        ]),
      ]),
    ],
    cy_martin_offer: [
      call("ln_martin"),
      W(500),
      say("Martin", "Since you're standing there."),
      say("Martin", "I've got one loop from '83 that never closed. Point-three-one feet. It's been bothering me since before you were born."),
      say("Martin", "You've got a car."),
      IF("!cy_car", [say("Orion", "Oil light's on. Cal keeps saying Thursday."), say("Martin", "Then you've got legs. I did the first ten years of mine on legs.")]),
      CH(null, [
        ["Take the field book", [
          ...N("He slides a field book across the counter. Green cloth, rubber band, a pencil through the spine."),
          say("Martin", "Six brass disks. The fire tower. The rest area on the interstate. The river bridge. The Harrow Ridge road. The college quad. The airport fence."),
          say("Martin", "Read each one against the next. Write it down. Don't fix anything. I want to know what's there, not what ought to be."),
          give("cy_field_book"),
          Q("qco_benchmarks", "start", "Martin wants a loop closed that's been open since 1983. Six brass disks around the county."),
          obj("Martin's six survey disks: fire tower, rest area, river bridge, Harrow Ridge road, college quad, airport fence."),
        ]],
        ["Not now", [say("Martin", "It's kept forty years. It'll keep.")]],
      ]),
    ],
    cy_martin_bm: [
      IF("count:cy_bm>=6", [
        ...N("You read him the numbers. He writes them in his own column, beside yours, and adds them up twice."),
        say("Martin", "Five check. The bridge doesn't."),
        say("Martin", "The bridge is the problem. It's usually the bridge."),
        W(700),
        say("Martin", "Something moved it, or I did. Forty years, I'd like to know which."),
        IF("!cy_su_taught", [...teach("surveyor"), set("cy_su_taught")]),
        Q("qco_benchmarks", "done", "Five disks close. The bridge doesn't. It's usually the bridge."),
        call("tn_main_obj"),
      ], [
        IF("count:cy_bm>=3&!cy_su_taught", [
          ...N("Martin takes the pencil from behind his ear and doesn't write anything. Then he turns his stool to face you, which he has never done."),
          say("Martin", "You're reading them forward. Everybody does. Read the last one first. You check where you've been before you trust where you're going."),
          say("Martin", "Backsight first. Always."),
          ...teach("surveyor"),
          set("cy_su_taught"),
          Q("qco_benchmarks", "step", "Martin taught me to read the last station first. Backsight first. Always."),
        ], [
          IF("cy_su_taught", [say("Martin", "Backsight first. Then the rest. Bring me all six."), ...teach("surveyor")],
            [say("Martin", "Bring me the numbers. All six. Don't round anything for my sake.")]),
        ]),
      ]),
    ],
    cy_martin_after: [
      IF("act>=6&!cy_martin_closed", [call("cy_martin_close_alt")], [
        IF("cy_martin_closed", [say("Martin", "Closed. You'd be amazed how quiet a man's head gets.")], [
          IF("act<5", [say("Martin", "The bridge. I keep thinking about the bridge."), ...teach("surveyor")], [call("ln_martin")]),
        ]),
      ]),
    ],
    cy_martin_close_alt: [
      IF("cy_martin_hosp", [say("Martin|tired", "They let me out. The monitor got bored.")]),
      IF("!quest:qco_misclosure", [Q("qco_misclosure", "start", "The bridge mark is the one that doesn't check. Martin would like to know why.")]),
      IF("has:cy_road_file", [
        say("Orion", "The bridge mark. The county re-poured the abutment in the spring of '83 and reset the disk. Nobody ever ran the new elevation. It's in the road file at the college."),
        say("Martin|happy", "Spring of '83."),
        say("Martin", "I ran that loop in June. Of course they did."),
        IF("cp_martin_box", [
          say("Orion", "There's a copy of your '83 loop in a box in Washington. Somebody filed it under CLOSED."),
          W(700),
          say("Martin", "...Well. They were early."),
        ]),
        ...N("He laughs and it turns into a cough."),
        say("Martin", "Forty-three years I argued with a decimal, and somebody moved the floor."),
        W(900),
        say("Martin", "That's usually the answer, you know. Somebody moved the floor. Don't let anybody tell you different."),
        W(700),
        say("Martin", "And when it isn't — well. Then you've got something."),
        ...N("He takes the field book, uncaps a pen, and writes the last line himself. His hand is slow. He doesn't let you help."),
        ...N("LOOP CLOSED. MISCLOSURE ACCOUNTED FOR. WITHIN TOLERANCE. -M.K."),
        ["quiet", true],
        say("Martin", "Take the level. I'm not going to use it again. That's not sad. I'm seventy-nine."),
        give("sy_survey_level"),
        ["learn", "orion", "sy_su_4"],
        W(900),
        ["quiet", false],
        set("cy_martin_closed"),
        Q("qco_misclosure", "done", "Martin closed it himself, at the counter. Within tolerance."),
        call("tn_main_obj"),
      ], [
        say("Martin", "Did you close it?"),
        say("Orion", "Not yet."),
        say("Martin", "The college keeps the county road files. Nobody reads them. That's where I'd look."),
        obj("The county road files, at the college library."),
      ]),
    ],
    cy_ln_hosp: [
      ["npc", "martin", "hide"], set("cy_martin_mine"),
      ...N("Martin's stool is empty. His cup is upside down on its saucer, the way Sarah does it when somebody's coming back."),
      say("Orion", "Where's Martin?"),
      // Round two (hours): Sarah has nights, Peg has days; whoever has the counter tells you
      IF("here:sarah", [
        say("Sarah", "Arden Valley. Since Sunday."),
        W(600),
        say("Sarah", "Second floor. He'll pretend he's not glad to see you. Be glad anyway."),
      ], [
        say("Peg", "Arden Valley. Since Sunday. Sarah said if you came in on my shift, I was to tell you first thing."),
        W(600),
        say("Peg", "Second floor. Her words: he'll pretend he's not glad to see you. Be glad anyway."),
      ]),
      set("cy_martin_hosp"),
      Q("qco_misclosure", "start", "Martin isn't at the counter. Arden Valley Medical, since Sunday."),
      obj("Arden Valley Medical, second floor. And the bridge mark still doesn't check."),
      CH(null, [
        ["Drive out to Arden Valley", [card("Arden Valley Medical.\nSecond floor."), warp("cy_hospital")]],
        ["Not yet", []],
      ]),
    ],
    cy_hospital_sign: [
      IF("quest:qco_misclosure&act==5", [
        ...N("A blue sign zip-tied to the lamppost: H. ARDEN VALLEY MEDICAL, 3 MI."),
        card("Arden Valley Medical.\nSecond floor."), warp("cy_hospital"),
      ], [...N("A blue sign zip-tied to the lamppost: H. ARDEN VALLEY MEDICAL, 3 MI. Someone has added, in marker, AND A GOOD CAFETERIA.")]),
    ],
    cy_road_files: [
      IF("quest:qco_misclosure&!has:cy_road_file", [
        ...N("The bottom shelf: ARDEN COUNTY ENGINEERING, ROAD FILES, 1950-1999. The dust on them is even."),
        say("Librarian", "Nobody's asked for those since the county asked for them back. We said no. They forgot."),
        ...N("1983. RIVER BRIDGE (I-RT), EAST ABUTMENT. Two pages of concrete specifications, April and May, and at the bottom, one line in a different typewriter:"),
        ...N("'Abutment re-poured. Benchmark disk reset. New elevation to follow.'"),
        ...N("Nothing follows it."),
        say("Orion", "Somebody moved the floor."),
        give("cy_road_file"),
        Q("qco_misclosure", "step", "The county road file: in the spring of 1983 they re-poured the bridge abutment and reset Martin's disk. The new elevation never got run."),
        IF("act==5", [obj("Arden Valley Medical, second floor. Tell Martin.")], [obj("The Lantern. Tell Martin.")]),
      ], [...N("County road files, 1950-1999. Bound in the kind of green nobody makes anymore.")]),
    ],
    cy_hosp_door: [...N("Room 214. A whiteboard on the door: KEENE, M. YOUR NURSE TODAY IS DEB. A smiley face somebody has given a pencil behind its ear."), set("cy_hosp_door")],
    cy_hosp_monitor: [...N("The heart monitor. A green line, steady as a level. It hasn't beeped.")],
    cy_hosp_213: [...N("Room 213. An empty bed, made with hospital corners, and a get-well balloon somebody left behind, still half full.")],
    cy_hosp_tv: [...N("The family lounge TV. A game show with the sound off. Everybody on this floor watches with the sound off.")],
    cy_hosp_nurse: [say("Nurse", "Keene? 214. He's had his crossword, his pudding and his argument with the chaplain. You're the highlight. He'll deny it.")],
    cy_hosp_kline: [
      say("Father Kline", "I come Tuesdays. He beats me at cribbage and won't tell me how he counts."),
      say("Father Kline", "I think he's trying to convert me to something. I haven't worked out what."),
    ],
    cy_c5_hospital: [
      IF("act>=6", [...N("An empty bed, made with hospital corners.")], [
        IF("cy_martin_visited", [
          ...N("He's asleep, glasses still on, the field book open on his chest. The monitor hasn't beeped."),
        ], [
          ...N("Martin, propped up on two pillows, in a hospital gown and his own windbreaker. The mechanical pencil is still behind his ear."),
          say("Martin|tired", "They've got me on a monitor that beeps if my heart does anything interesting. Hasn't beeped once. Story of my life."),
          W(700),
          say("Martin", "Did you close it?"),
          IF("has:cy_road_file", [
            say("Orion", "The bridge mark. The county re-poured the abutment in the spring of '83 and reset the disk. Nobody ever ran the new elevation. It's in the road file at the college."),
            say("Martin|happy", "Spring of '83."),
            say("Martin", "I ran that loop in June. Of course they did."),
            IF("cp_martin_box", [
              say("Orion", "There's a copy of your '83 loop in a box in Washington. Somebody filed it under CLOSED."),
              W(700),
              say("Martin", "...Well. They were early."),
            ]),
            ...N("He laughs and it turns into a cough. You wait it out. He waves at you to stop waiting."),
            say("Martin", "Forty-three years I argued with a decimal, and somebody moved the floor."),
            W(1200),
            say("Martin", "That's usually the answer, you know. Somebody moved the floor. Don't let anybody tell you different."),
            W(900),
            say("Martin", "And when it isn't — well. Then you've got something."),
            W(1200),
            say("Martin|tired", "Close it at the counter. Where I opened it. My hand's no good."),
            ...N("He holds up his right hand to show you. It shakes a little. He puts it back under the blanket, like it embarrassed him."),
            set("cy_martin_visited"),
            Q("qco_misclosure", "step", "Martin, room 214: 'Somebody moved the floor.' Close it at the counter, where he opened it."),
            obj("Close Martin's loop at the Lantern counter."),
          ], [
            say("Orion", "Not yet. The bridge mark still doesn't check."),
            say("Martin", "Then what are you doing here? Go read something. The college keeps the county road files. Nobody reads them. That's where I'd look."),
            obj("The county road files, at the college library."),
          ]),
        ]),
      ]),
    ],
    cy_martin_news: [
      ["npc", "martin", "hide"], set("cy_martin_mine"),
      ["sfx", "phone"],
      ...N("Your phone. Father Kline. He doesn't say hello."),
      // T0: no named days. Whenever you go is the service: the funeral by day, the vigil in the evening, the night watch after.
      say("Father Kline", "Martin Keene died last night. In his sleep."),
      W(1200),
      say("Father Kline", "The monitor never beeped once. The nurse told me that like it was something he'd want to know."),
      say("Father Kline", "St. Brigid's. He asked that you be there. He wrote it down, so I'd get it right."),
      set("cy_martin_died"),
      ["calm", 60],   // the Drop is a few steps from the Lantern in Act VI; no fights on the heels of this
      Q("qco_misclosure", "step", "Martin Keene died in his sleep. The monitor never beeped."),
      CH(null, [
        ["Go to St. Brigid's", [IF("time:evening", [card("The vigil.")], [IF("time:night,late", [card("The night watch.")], [card("The funeral.")])]), warp("church")]],
        ["Not yet", [obj("St. Brigid's. Martin's funeral.")]],
      ]),
    ],
    cy_funeral: [
      IF("time:evening", [...N("St. Brigid's, the evening before the funeral. The vigil. Not many people. Enough.")], [
        IF("time:night,late", [...N("St. Brigid's, with the doors left open all night for anyone who wants to sit with him. Not many people. Enough.")], [
          IF("weather:rain,drizzle,storm", [...N("St. Brigid's. Rain on the long windows. Not many people. Enough.")],
            [...N("St. Brigid's. The funeral. Not many people. Enough.")]),
        ]),
      ]),
      MV("player", "UUU"),
      ...N("Father Kline at the front. Sarah, in a black dress you've never seen her in. Gil, Royce and Bev in one pew, nobody in the middle for once. Mrs. Hale.",
        "And an old man from the state DOT in a brown suit, with a plumb-bob pin on his lapel."),
      W(900),
      say("Father Kline", "Martin measured this county for forty-one years. He told me once he'd never found a straight line in nature. He said it like it was good news."),
      W(1500),
      EM("cy_f_hale", "..."),
      W(900),
      ...N("Afterwards, at the door, the man with the plumb-bob pin shakes your hand and doesn't let go right away."),
      say("Surveyor", "I ran chain for him, '79 to '85. He told me there was one loop he'd never get. I said, Martin, it's three tenths of a foot."),
      W(700),
      say("Surveyor|sad", "He said, 'It's three tenths of a foot somebody knows the reason for.'"),
      ["fade"],
      ...N("The church empties the way churches do. A few people at a time, nobody first."),
      set("cy_funeral_done"), ["calm", 60],
      Q("qco_misclosure", "step", "Martin's funeral. Close it at the counter, where he opened it."),
      obj("The Lantern. Martin's stool."),
    ],
    cy_f_talk: [...N("Nobody's talking yet. It isn't time.")],
    cy_c5_stool: [
      ["quiet", true],
      ["prop", 12, 2, "cup"],
      ...N("Martin's stool. The vinyl has a dent in it that is going to take a long time to come out. His cup is still on the counter, upside down on its saucer."),
      W(900),
      ["gesture", "player", "read"],
      ...N("You open his field book to the 1983 loop. Six stations in his square handwriting. The bridge mark circled twice. 0.31."),
      // Round two (hours): Sarah has nights and the regulars keep their own hours; for this they come in off them
      IF("!here:sarah", [["spawn", "cy_c5_sarah", "sarah", 13, 1, "down"], ...N("Sarah isn't on till eight. She's behind the counter anyway, in her street clothes.")]),
      IF("!here:gil", [["spawn", "cy_c5_gil", "man1", 10, 3, "up"]]),
      IF("!here:royce", [["spawn", "cy_c5_royce", "man2", 14, 3, "up"]]),
      IF("!here:gil|!here:royce", [...N("Gil and Royce are on their stools. Nobody at the counter is keeping hours today.")]),
      say("Sarah", "He left this with me Sunday. Said to give it to whoever closed it."),
      ...N("She sets a leather case on the counter. Inside, a surveyor's level, wiped down, the bubble dead centre."),
      give("sy_survey_level"),
      W(700),
      ["gesture", "player", "write"],
      ...N("You write under his numbers:"),
      ...N("LOOP CLOSED. MISCLOSURE ACCOUNTED FOR. WITHIN TOLERANCE. -O.M. for M.K."),
      ["gesture", "player", null],
      ["learn", "orion", "sy_su_4"],
      ...N("You leave the field book on the stool."),
      W(900),
      MU("sad"),
      ["gesture", "sarah", "hold:cup"], ["gesture", "cy_c5_sarah", "hold:cup"],
      // only the on-shift Sarah walks; moving her hidden NPC would wait forever (off shift, the stand-in walks instead)
      IF("here:sarah", [MV("sarah", "R"), FACE("sarah", "down")]),
      ["move", "cy_c5_sarah", "to:12,1", { face: "down" }],
      ["prop", 12, 2, null],
      ["prop", 12, 2, "coffee", { persist: true }],
      ["gesture", "sarah", null], ["gesture", "cy_c5_sarah", null],
      ...N("Sarah turns his cup over, pours a coffee, and sets it in front of the empty stool."),
      W(900),
      say("Gil", "You know they've got those plate cam—"),
      ["move", "tn_royce", "to:@tn_gil"], ["move", "cy_c5_royce", "to:@cy_c5_gil"],
      ["gesture", "tn_royce", "hand", { hold: true }], ["gesture", "cy_c5_royce", "hand", { hold: true }],
      ...N("Royce puts a hand on his arm."),
      W(2000),
      ...N("For a long time, nobody at the counter needs to be right."),
      W(1500),
      ["quiet", false],
      set("cy_martin_closed"), ["calm", 60],
      Q("qco_misclosure", "done", "Loop closed. Misclosure accounted for. Within tolerance."),
      MU("town"),
      call("tn_main_obj"),
    ],

    // -------------------------------------------------------------------------
    // QCO_FENCE_LINE
    // -------------------------------------------------------------------------
    // Round two (hours): the argument needs both brothers on their bench (7 to noon, 2 to 5, dry days)
    cy_fence_line: [IF("!here:laszlo|!here:andy", [
      ...N("The old fence between the Szabo brothers' back yards, where it runs out to the green. Without Laszlo and Andy on the bench beside it, it's a fence."),
    ], [
      IF("questdone:qco_fence_line", [say("Laszlo", "The creek floods."), say("Andy", "It overflows. Flooding is a legal term."), say("Laszlo", "Since when?"), say("Andy", "Since 1974.")], [
        ...N("The old fence between the Szabo brothers' back yards, where it runs out to the green. Laszlo and Andy watch you look at it."),
        say("Laszlo", "Eighteen inches onto my property. Since 1974."),
        say("Andy", "The survey says it's not."),
        IF("!quest:qco_fence_line", [Q("qco_fence_line", "start", "Laszlo says the fence is eighteen inches onto his side. Andy says the survey says it isn't. Somebody could survey it.")]),
        IF("disc:orion:surveyor|disc:elise:surveyor|disc:nadia:surveyor|disc:cal:surveyor", [
          ...N("You walk the line from the corner pin, read it against the pin by the creek, then read it again backwards, because a line you've only read one way isn't read."),
          say("Orion", "The survey's right. The fence is eighteen inches onto Andy's side."),
          W(900),
          say("Laszlo", "...Since 1974?"),
          say("Andy", "Since 1974."),
          W(1200),
          ...N("They don't look at each other. Laszlo goes inside. A minute later, so does Andy, through a different door."),
          give("field_notes", 2),
          Q("qco_fence_line", "done", "Eighteen inches onto Andy's side, since 1974. They'll be back on the bench tomorrow, arguing about something else."),
        ], [say("Orion", "(Somebody who knows how to run a survey could settle this. Martin Keene, maybe.)")]),
      ]),
    ])],

    cy_szabo: [
      IF("act==5", [say("Laszlo", "Government plates on that sedan."), say("Andy", "Rental plates."), say("Laszlo", "Since when?"), say("Andy", "Since Tuesday.")], [
        IF("act==6", [say("Laszlo", "You were on the radio."), say("Andy", "He was on the sign."), say("Laszlo", "Same thing in this town.")], [
          IF("questdone:qco_fence_line", [
            ...N("The fence between the Szabo yards has moved. You can see the old post holes, filled with gravel."),
            say("Laszlo", "We split it."),
            say("Andy", "Nine inches."),
            say("Laszlo", "Each."),
            W(700),
            say("Andy", "He's still wrong."),
          ], [say("Laszlo", "Antarctica. Somebody's fence is on somebody's ice down there. Bet you anything."), say("Andy", "Nobody owns it."), say("Laszlo", "Since when?")]),
        ]),
      ]),
    ],

    // -------------------------------------------------------------------------
    // QCO_NIGHT_LINE: WKRD
    // -------------------------------------------------------------------------
    cy_wkrd_enter: [
      ...N("WKRD 1340. The lobby smells like coffee, carpet glue and a transmitter running hot. The ON AIR light over the hall door is lit and flickering."),
      ...N("Somewhere deeper in the building, a caller's voice cuts out mid-word. Then something else starts talking in the gap."),
      set("cy_wkrd_seen"),
    ],
    cy_wkrd_phone: [...N("The lobby phone. A sign: FOR REQUESTS DIAL 1340. FOR EVERYTHING ELSE, ALSO 1340."), ["save"]],
    cy_wkrd_desk: [...N("The reception desk. A guest book going back to 1966. Last entry: 'Dale P. Dropping off cookies for Marty. Do not eat the ones on the left, they're for Marty.'")],
    cy_wkrd_log: [...N("The transmitter log. Every entry since 2017 is in Marty's handwriting and says some version of 'IT DID THE THING AGAIN.'")],
    cy_wkrd_gen: [...N("The backup generator. Somebody has written on it in grease pencil: GENE SAYS HIT IT HERE. There's a dent where you'd hit it.")],
    cy_queue_go: [
      ...N("The phone room. Every line on the board is lit, every one blinking, and the noise of all of them on hold at once comes up out of the switchboard and stands in the doorway."),
      say("Orion", "Nothing's broken. They're all on hold."),
      ["battle", "cy_t_queue", { noRun: true }],
      ...N("The lights on the board go out one by one, the way they should. The ON AIR light steadies. Behind the glass, Marty looks up."),
      set("cy_queue_done"),
    ],
    cy_marty_talk: [
      IF("questdone:qco_night_line", [say("Marty", "We haven't dropped once. I miss it a little. Gave me something to apologize for.")], [
        IF("cy_queue_done", [
          ...N("Marty in the booth, mid-show, headphones round his neck. He waves through the glass and holds up one finger."),
          ...N("He talks into the mic for exactly forty seconds, punches up a record, and comes out."),
          MV("cy_marty", "RRRRD"),
          FACE("cy_marty", "left"),
          say("Marty", "You did something. The meter's back up. Don't tell me what. I'll just repeat it on the air wrong."),
          say("Marty", "Engineer used to be Gene's job too. Weather and the transmitter. He said they were the same job. Something's coming, you tell people."),
          say("Orion", "You said the engineer quit."),
          W(900),
          say("Marty", "I say that on the air. 'Quit' goes down easier at eleven at night than the other thing."),
          say("Marty", "He wrote his notice in 2017. Never handed it in. I found it in the desk after."),
          W(700),
          say("Marty", "Come back and listen sometime. Dale calls at eleven. Dale always calls at eleven."),
          Q("qco_night_line", "done", "WKRD's transmitter, sorted. Marty says Dale always calls at eleven."),
          give("field_notes", 2),
          call("tn_main_obj"),
        ], [...N("Through the glass, Marty Vance at the board, headphones on, talking to the valley. He hasn't seen you.")]),
      ]),
    ],
    cy_gene_wall: [
      ...N("A framed photo on the studio wall: a big man in a WKRD windbreaker in front of a weather map, pointing at Thursday. GENE HALE. WKRD WEATHER, 31 YEARS."),
      ...N("Hanging next to it, a brass barometer, the needle on CHANGE."),
      IF("questdone:qco_night_line&!has:sy_barometer", [
        IF("tn_gene_hale", [
          say("Marty", "Take it. It's been right since he hung it. About Thursdays, anyway."),
          give("sy_barometer"),
        ], [say("Marty", "Gene Hale. Weather, thirty-one years. Ask Dolores Hale about him sometime. She tells it better.")]),
      ]),
    ],

    // -------------------------------------------------------------------------
    // QCO_DALE (C4)
    // -------------------------------------------------------------------------
    cy_motel_hall: [
      IF("quest:qco_dale", [...N("The hall to the rooms. Number 12 has its TV on. The sound is off."), ["sfx", "door"], warp("cy_room12")], [
        IF("act==6&!cy_bisc_f6", [...N("The hall to the rooms. Something is scratching at the inside of room 12's door, low down. Then a bark."), ["sfx", "door"], warp("cy_room12")],
          [...N("The hall to the rooms. Number 12 has its TV on with the sound off. It always does, the clerk says.")]),
      ]),
    ],
    cy_dale_room: [
      IF("quest:qco_dale", [
        ...N("Dale Purcell, seventy-four, in a cardigan, sitting on the edge of a made bed. On the nightstand, a photograph, turned toward the bed."),
        say("Dale", "Marty sent you. I can tell. You've got a Marty face on."),
        say("Dale", "I didn't call because I had nothing to say. First time in twelve years. Seemed dishonest to call with nothing."),
        W(900),
        say("Dale", "Fridays, June and I went out to the airport fence. Watched them come in."),
        W(700),
        say("Dale", "You got a car?"),
        CH(null, [
          ["I've got a car", [
            IF("cy_car", [say("Dale", "Then let's go. I'll give you directions you don't need."), card("The airport road.\nDale gives directions you don't need."), warp("cy_fence")],
              [say("Orion", "Well. It's waiting on Cal."), say("Dale", "Cal Rourke? Then it's Thursday. Come back when it's Friday.")]),
          ]],
          ["Not now", [say("Dale", "No. Course not. Nothing coming in anyhow.")]],
        ]),
      ], [
        IF("act==6", [say("Dale", "Dale Purcell. I'm on the radio. Well. I call the radio.")],
          [say("Dale", "Help you?")]),
      ]),
    ],
    cy_dale_after: [
      IF("act==6", [say("Dale", "Fridays I go out to the fence now. Took the bus last week. Twenty-six years I drove a school bus. Never once rode in the back.")],
        [say("Dale", "Marty asked if I was sick. I said no. He called back twice to check.")]),
    ],
    cy_room12_tv: [...N("The TV, sound off. A nature program: geese landing on a lake, one after another, like they've practiced.")],
    cy_room12_scanner: [...N("A police scanner, turned down low. Someone's cat is in a tree on Walnut. Someone is being sent.")],
    cy_room12_photo: [...N("June Purcell, in a lawn chair at a chain-link fence, a thermos in her lap, laughing at whoever took the picture. The date stamp says 1998.")],
    cy_dale_fence_talk: [say("Dale", "Shh. Listen. You can hear the reversers from here.")],
    cy_c4: [
      // T0: the real sky over the runway (no forced tint)
      ...N("The fence at the end of runway two. Somebody has worn a path to it in the grass. Somebody has been bringing a lawn chair."),
      MV("cy_dfence", "U"),
      MV("player", "UUL"),
      FACE("player", "up"),
      say("Dale", "Twenty-nine years of Friday nights. Right here. Cheapest date in the county."),
      say("Dale", "June brought the thermos. I brought the opinions."),
      W(1200),
      ["pan", 8, 2],
      ["light", "st_c4_a", "on", { at: [15, 2], r: 30, color: "#ffffff" }], ["light", "st_c4_b", "on", { at: [15, 3], r: 30, color: "#ffffff" }],
      IF("night", [...N("The runway lights come up in a long line, white, then green at the threshold. Out over the reservoir two landing lights hang in the dark and don't seem to move. Then they do.")],
        [...N("A regional jet comes out of the {slot} haze, gear down, wings rocking a little in the crosswind.")]),
      ["light", "st_c4_a", "on", { at: [12, 2], r: 30, color: "#ffffff" }], ["light", "st_c4_b", "on", { at: [12, 3], r: 30, color: "#ffffff" }],
      ["wait", 300],
      ["light", "st_c4_a", "on", { at: [9, 2], r: 30, color: "#ffffff" }], ["light", "st_c4_b", "on", { at: [9, 3], r: 30, color: "#ffffff" }],
      ["wait", 300],
      ["light", "st_c4_a", "on", { at: [6, 2], r: 30, color: "#ffffff" }], ["light", "st_c4_b", "on", { at: [6, 3], r: 30, color: "#ffffff" }],
      ["prop", 6, 3, "smoke"],
      ["wait", 300],
      ["light", "st_c4_a", "on", { at: [3, 2], r: 30, color: "#ffffff" }], ["light", "st_c4_b", "on", { at: [3, 3], r: 30, color: "#ffffff" }],
      W(1500),
      ...N("It comes down. The tires smoke once."),
      ["prop", 6, 3, null],
      ["light", "st_c4_a", "off"], ["light", "st_c4_b", "off"],
      W(800),
      ["pan", "player"],
      ["gesture", "cy_dfence", "point:side", { wait: false }],
      say("Dale", "...There she goes."),
      say("Orion", "Planes land, Dale."),
      ...N("Dale laughs."),
      W(900),
      ["pose", "cy_dfence", "stand", { face: "left" }],
      ...N("Then he doesn't."),
      say("Dale|sad", "Yeah. They do."),
      W(1500),
      say("Dale", "June used to say that. 'They always come down, Dale. That's the whole point of them.'"),
      W(1500),
      IF("time>=evening", [say("Dale", "Don't tell Marty I was nice tonight. He'll think I'm sick.")], [say("Dale", "Don't tell Marty I was nice today. He'll think I'm sick.")]),
      W(900),
      ...N("You stay for two more. Neither of you says anything for either of them."),
      ["quiet", true],
      ...N("On the drive back he takes a pair of binoculars out of his coat and sets them on your dashboard. 'Hers. Somebody ought to look through them.'"),
      give("sy_binoculars"),
      set("cy_dale_done"),
      card("You drive Dale back to the Valley Motel."),
      warp("arden", "motel_out"),
      ["tint", "none"],
      ["quiet", false],
      Q("qco_dale", "done", "Planes land. They always come down. That's the whole point of them."),
      call("tn_main_obj"),
    ],
    cy_fence_bench: [...N("A bench somebody bolted to a concrete pad facing the runway. A brass plate, small: FOR FRIDAYS.")],
    cy_fence_fence: [
      IF("cy_dale_done", [...N("The fence at the end of runway two. A plane comes in every forty minutes or so, and every one of them comes down.")],
        [...N("Chain-link, and through it the end of runway two. A sign: AIRPORT PROPERTY. NO TRESPASSING. NO FEEDING THE GEESE.")]),
    ],

    // -------------------------------------------------------------------------
    // QCO_OLD_CHESTER: the river
    // -------------------------------------------------------------------------
    cy_royce_talk: [
      IF("!quest:qco_old_chester", [
        say("Royce", "Mercer. You know me from the counter. Out here I don't have opinions about plate cameras."),
        say("Royce", "There's a catfish in this river older than my marriage. We call him Chester."),
        ...N("Royce wears a canvas hat with every lure he has ever lost a fish to hooked into the band. It's a heavy hat."),
        say("Royce", "Spare rod's on the dock. It's a terrible rod. I'm telling you up front."),
        Q("qco_old_chester", "start", "There's a catfish in the river older than Royce's marriage. They call him Chester."),
      ], [
        IF("questdone:qco_old_chester", [say("Royce", "Saturday mornings, if you want. I'll bring the terrible rod.")], [
          IF("count:cy_fish>=5", [say("Royce", "He's down there watching you. He's not impressed. Keep at it.")],
            [say("Royce", "Cast past the snag. Not into it. Past it.")]),
        ]),
      ]),
    ],
    cy_river_bench: [...N("A bench at the top of the bank. Carved into the seat: R.W. + D.W. 1977. Royce and Doris. Chester was already down there.")],
    cy_fish: [
      IF("!quest:qco_old_chester", [...N("Good water. You don't have a rod. Royce does. Royce has several.")], [
        ...N("You cast past the snag. Not into it. Past it."),
        ["minigame", "fishing"],
        IF("questdone:qco_old_chester", [call("cy_fish_free")], [
          ["counter", "cy_fish", 1],
          ...N("By the time the light changes, you've landed something."),
          IF("count:cy_fish==1", [...N("A bluegill the size of your palm."), say("Royce", "That's a start. That's what they all say.")]),
          IF("count:cy_fish==2", [...N("A smallmouth bass, furious about the whole situation."), say("Royce", "Now we're fishing.")]),
          IF("count:cy_fish==3", [...N("A boot. Left foot, size eleven, laces still tied."), say("Royce", "Put it back. Somebody might come looking.")]),
          IF("count:cy_fish==4", [...N("A shopping-cart wheel, still turning."), say("Royce", "Arden Mart. They're missing three.")]),
          IF("count:cy_fish==5", [
            ...N("A yellow perch. It took the hook a hair after you struck. About four point eight milliseconds after, if you had to put a number on it."),
            say("Orion", "The timing on that was—"),
            say("Royce", "That's just a perch, son."),
          ]),
          IF("count:cy_fish==6", [...N("A bluegill. Possibly the same bluegill. It has the same look.")]),
          IF("count:cy_fish==7", [...N("A crappie. Royce says 'crappie' with great dignity, which is the only way to say it."), give("coffee")]),
          IF("count:cy_fish>=8", [call("cy_chester")]),
        ]),
      ]),
    ],
    cy_chester: [
      ...N("The rod bends double. The line goes out and out, steady, not running. Something old is deciding whether to come up."),
      W(1200),
      ...N("It comes up. A channel catfish the length of your leg, whiskers like a retired general, a hook in his lip so old it has gone green."),
      say("Royce", "...Chester."),
      W(900),
      CH(null, [
        ["Let him go", [
          ...N("You work the new hook out and hold him in the current until he decides to leave. He takes his time."),
          say("Royce", "Good. He's got a lot of people counting on him being out there."),
        ]],
        ["Keep him", [
          say("Royce", "Huh."),
          ...N("Before you leave the bank you let him go anyway. Royce pretends not to be watching."),
        ]],
      ]),
      ...N("In the bottom of the net, the old green hook. It came out on its own."),
      say("Royce", "That's been in him since before you were born. Take it. He'd want someone to have it."),
      give("sy_chester_hook"),
      Q("qco_old_chester", "done", "Old Chester, caught once and let go. He's got a lot of people counting on him."),
    ],
    cy_fish_free: [
      ...N("A perch, a bluegill and a conversation with Royce about nothing. You throw them all back except the conversation."),
      IF("count:cy_fish_free<6", [["counter", "cy_fish_free", 1], IF("count:cy_fish_free==3", [...N("Royce leaves you the last of his thermos and the good spot."), give("field_notes")], [give("coffee")])]),
    ],

    // -------------------------------------------------------------------------
    // QCO_LOOKOUT
    // -------------------------------------------------------------------------
    cy_neva_talk: [
      IF("questdone:qco_lookout", [say("Neva", "Contrail at nine. Two hawks at ten. You at eleven-fifteen. I'll write you down.")], [
        IF("!quest:qco_lookout", [
          say("Neva", "Neva Stroud. County lookout. Since 1986. Wipe your feet, it's a fire tower."),
          say("Neva", "I log smoke. And hawks, and the day the sky went green before the '92 hail."),
          say("Neva", "Contrails. Humidity at altitude. I write them down anyway. You don't know which day matters until later."),
          say("Neva", "That 1962 logbook down in the old cab? Earl Baskin. Every entry ends NOTHING FURTHER. Twenty-four years. Except the last one."),
          say("Orion", "I read it."),
          say("Neva", "Then you know. He wrote PROBABLY MY EYES and retired that fall. I always liked him for that."),
          Q("qco_lookout", "start", "Neva Stroud has kept the county lookout since 1986. She writes down everything, because you don't know which day matters."),
        ], [
          IF("cy_neva_log", [
            say("Neva", "You found my question mark."),
            say("Neva", "I never rub them out. Somebody reads the answer someday, they ought to see there was a question first. Earl taught me that, and he never met me."),
            W(700),
            say("Neva", "You can come up any time. Bring nothing. That's the rule."),
            give("field_notes", 3),
            Q("qco_lookout", "done", "You can come up any time. Bring nothing. That's the rule."),
          ], [say("Neva", "The old logs are on the shelf. Read 1988. That was a year for weather.")]),
        ]),
      ]),
    ],
    cy_lookout_log: [
      ...N("A shelf of logbooks, one per year."),
      ...N("1988. 'Jun 14, SMOKE NW, BARBECUE. Jul 2, CONTRAIL, CONTRAIL, CONTRAIL. Aug 30, HAWK, SAME HAWK. Nov 9, FIRST SNOW 06:40. Dec 24, CLEAR. QUIET. GOOD.'"),
      ...N("One line, a year later, has a question mark. 'Sep 9 1989, 21:40. LIGHT, LOW, ENE, STEADY 4 MIN. NOT A PLANE?'"),
      ...N("Under it, same night, same pen: '22:15. FIREWORKS, COUNTY FAIR, HARLAN. ANSWERED.'"),
      IF("has:tn_darlene_1994", [
        ...N("You find March 1994 without meaning to. 'Mar 1. CLEAR. QUIET. GOOD.' She went off at six."),
        ...N("03:17 UTC is a quarter past ten at night here. Whatever happened, she had gone home four hours before."),
      ]),
      ...N("Forty years of weather in the same hand."),
      set("cy_neva_log"),
    ],
    cy_lookout_map: [...N("The Osborne fire finder: a brass sighting ring over a county map, worn smooth on the north side where the weather comes from. Arden is a thumbprint near the middle.")],
    cy_lookout_radio: [...N("The lookout radio. A card taped to it: CHECK IN 0800, 1200, 1600. Under it, in Neva's hand: AND WHEN YOU FEEL LIKE IT.")],

    // -------------------------------------------------------------------------
    // QCO_BISCUIT
    // -------------------------------------------------------------------------
    cy_albee_talk: [
      IF("act==1", [IF("cy_bisc_f1", [call("cy_albee_home")], [call("cy_albee_ask"), say("Mrs. Albee", "He likes benches. Don't ask me why. He's a dog.")])]),
      IF("act==2", [IF("cy_bisc_f2", [call("cy_albee_home")], [call("cy_albee_ask"), say("Mrs. Albee", "Neva Stroud phoned. Said she's got a 'visitor' up at the fire tower. She sounded happy about it, which worries me.")])]),
      IF("act==3", [IF("cy_bisc_f3", [call("cy_albee_home")], [call("cy_albee_ask"), say("Mrs. Albee", "He likes Cal's shop. It smells like a garage and Cal gives him the end of his sandwich.")])]),
      IF("act==4", [say("Mrs. Albee", "He hasn't run off once since you started flying places. I don't know what that means. I'm choosing not to.")]),
      IF("act==5", [IF("cy_bisc_f5", [call("cy_albee_home")], [call("cy_albee_ask"), say("Mrs. Albee", "Somebody at the Lantern has been feeding him out the back. Sarah denies everything.")])]),
      IF("act==6", [IF("cy_bisc_f6", [call("cy_albee_home")], [call("cy_albee_ask"), say("Mrs. Albee", "The motel. He's been going to the motel. I don't want to know.")])]),
    ],
    cy_albee_ask: [
      say("Mrs. Albee", "Have you seen Biscuit? Beagle. About this high. Answers to nothing."),
      IF("!quest:qco_biscuit", [Q("qco_biscuit", "start", "Mrs. Albee's beagle is missing again. He always turns up somewhere specific.")]),
    ],
    cy_albee_home: [say("Mrs. Albee", "He came home. He always does. He just likes to go places first.")],
    cy_bisc_find: [
      ["counter", "cy_bisc", 1],
      IF("!quest:qco_biscuit", [Q("qco_biscuit", "start", "Mrs. Albee's beagle, Biscuit, goes missing about once a season.")], [Q("qco_biscuit", "step", "Found Biscuit again. He had somewhere to be.")]),
      ...N("You clip the leash on and walk him back to Maple. Mrs. Albee says 'There you are' to him in the voice people use for a husband who's late."),
      IF("count:cy_bisc>=3&!has:sy_biscuit_tag", [say("Mrs. Albee", "Take his spare tag. He's got four. He goes through them."), give("sy_biscuit_tag")]),
    ],
    cy_bisc_1: [...N("Under the park bench, a beagle, asleep, chin on his paws, like he's waiting for a bus."), set("cy_bisc_f1"), call("cy_bisc_find")],
    cy_bisc_2: [
      ...N("On the end of Neva's cot, a beagle, looking out the window like he's on duty."),
      say("Neva", "He came up all forty-one steps on his own. I logged him. {time}, BEAGLE."),
      set("cy_bisc_f2"), call("cy_bisc_find"),
    ],
    cy_bisc_3: [
      ...N("Biscuit, asleep on Cal's creeper, half under the car on the lift."),
      IF("party:cal", [say("Cal", "He's not mine. He's a client. He comes in for the ambiance.")]),
      set("cy_bisc_f3"), call("cy_bisc_find"),
    ],
    cy_bisc_5: [
      ...N("The Lantern's back door is propped on a milk crate. On the step outside, Biscuit, a paper plate, and the last of a pie crust."),
      say("Sarah", "I don't know whose plate that is."),
      set("cy_bisc_f5"), call("cy_bisc_find"),
    ],
    cy_bisc_6: [
      ...N("Biscuit, asleep on the end of Dale's bed, on top of the folded blanket, like the room was booked for him."),
      say("Dale", "He came in when I went for ice. I haven't had company in a while. Take him home before the lady misses him."),
      set("cy_bisc_f6"), call("cy_bisc_find"),
    ],
    cy_bisc_7: [
      ...N("A beagle sitting at the terminal window, watching the planes back out, very straight, very still."),
      MV("cy_albee7", "U", true),
      say("Mrs. Albee", "He likes to see people off."),
      IF("!has:sy_biscuit_tag", [say("Mrs. Albee", "Here. His spare tag. In case you need somebody to come looking."), give("sy_biscuit_tag")]),
      set("cy_bisc_f7"),
      Q("qco_biscuit", "done", "Biscuit, at the airport window. He likes to see people off."),
    ],
    cy_albee7_talk: [IF("cy_bisc_f7", [say("Mrs. Albee", "We'll stay till it's off the ground. He insists.")], [say("Mrs. Albee", "I'm not flying anywhere. He wanted to come. He's at the window. He's always at the window.")])],

    // -------------------------------------------------------------------------
    // QCO_MAIN_ARCHIVE: six floors and The Answer
    // -------------------------------------------------------------------------
    // Each floor has one person in it: somebody who wrote down what happened, in the margin, and went home.
    // B1 Hrabak's night log, B2 M. Dunn's card numbers, B3 the foreman's pencil on the list (and Frank Cole),
    // B4 Darlene's answer to the Bench 03 memo, B5 the pool clerk's reuse log, B6 Dennis on the 2003 schedule.
    // B6's exit names what they wrote, so the reading room's "I will explain everything" lands against it.
    cy_b1_enter: [
      IF("!quest:qco_main_archive", [
        ...N("The padlock is older than the badge reader. Darlene's key turns in it on the first try."),
        say("Orion", "They never changed the locks."),
        Q("qco_main_archive", "start", "Darlene's key opens the main-site archive. Six floors down: every record the plant ever kept."),
      ]),
      ...N("B1. 1950-1959. Wood floors. Racks of vacuum tubes, labelled in a draftsman's hand, still faintly warm. It smells like a radio somebody's grandfather left on."),
      ...N("By the door, a night log on a chain, open to its first page. Square capitals: A. HRABAK, NIGHTS. 1951. Every entry is a time, a reading, and two words. OK. HOME."),
      W(700),
      ...N("Forty years before Darlene's binder. Near enough the same two words."),
      set("cy_b1_seen"),
    ],
    cy_b2_enter: [
      ...N("B2. 1960-1969. A mainframe the size of a kitchen, in a loop of corridor, and punch-card cabinets in rows. The floor is cold through your shoes."),
      ...N("A strip of masking tape on the operator's console: SHE TAKES ALL MORNING. LET HER. -M.D."),
      set("cy_b2_seen"),
    ],
    cy_b3_enter: [
      ...N("B3. 1970-1979. Carpet. A union hall with folding chairs still set out for a meeting. A break room. A personnel office with the door open."),
      ...N("On the first folding chair, a sign-in sheet: MEMBERSHIP MEETING, MARCH 1978. Sixty-two names. One man signed in twice, the second time pressing harder, in case the first one didn't count: F. COLE."),
      set("cy_b3_seen"),
    ],
    cy_b4_enter: [...N("B4. 1980-1989. A ring of corridor around a block of offices, and memos everywhere, routed and rerouted. Every one of them is initialed by everybody it passed. Almost none of them is answered."), set("cy_b4_seen")],
    cy_b5_enter: [
      ...N("B5. 1990-1999. The tape pool. Aisles of reels on steel shelving, and the hiss of a degausser somebody left running."),
      ...N("A clipboard hangs at the end of every aisle. The same tidy hand on all of them."),
      set("cy_b5_seen"),
    ],
    cy_b6_enter: [
      ...N("B6. 2000 to now. Cubicles with the nameplates still up. A server room. A badge reader at every door, installed 2011, and every door propped open with a phone book."),
      ...N("By the night desk, a corkboard of shift schedules, pinned one on top of the other, twenty years deep."),
      set("cy_b6_seen"),
    ],
    cy_arch_save: [...N("A wall phone with a dial tone and a laminated card: SECURITY, EXT. 0. Nobody has called security since 1991."), ["save"]],
    cy_arch_percolator: [...N("The break-room percolator, plugged in and full. You drink a cup standing up. It tastes like 1978 and it works."), ["heal"]],
    cy_arch_fountain: [...N("A water fountain by the stairs. The water is cold and tastes like 2004. You drink more of it than you meant to."), ["heal"]],
    cy_arch_plaque1: [
      ...N("A brass plaque, DEDICATED 1951, and under it the night log on its chain. The pencil on the string is worn down to the metal."),
      ...N("In the margin of page one, in a different ink: 'Tubes need 20 min. -Days.' Under it, square capitals: 'Tubes need 25. -A.H.'"),
      ...N("It goes on down the margins for six years. 'Gave it 20. Read low. -A.H.' 'Coffee was cold, that's why. -Days.' 'Coffee is not a reference. -A.H.'"),
      W(700),
      ...N("The last page is 1957, in the day man's hand: 'Hrabak retired today. Gave it 25.'"),
    ],
    cy_arch_plaque2: [
      ...N("A plaque from the mainframe's installation, 1964. The machine had a name: SUSAN."),
      ...N("Taped under it, an index card in the operator's hand: 'People keep asking. Named for my sister. Also slow in the mornings. Also right about everything after lunch. -M. Dunn, operator.'"),
    ],
    cy_arch_lectern: [
      ...N("The lectern in the union hall. A speech is still on it, typed, the last page missing. The last line on the page before: 'And if they ask what we want, we tell them: the same as—'"),
      ...N("Somebody has finished it in the margin, in pencil, in a hand that presses hard: 'last year.'"),
    ],
    cy_arch_memo: [
      ...N("A memo pinned to the corridor wall, 1987: RE: BENCH 03. 'Bench 03 reads high on nights only. Please advise cause.'"),
      ...N("It has been all the way around the building. Every margin has somebody in it. 'Not my bench. -QA.' 'Ask Engineering.' 'Engineering asked.' 'Has anyone asked nights?'"),
      ...N("At the bottom, initialed by the plant manager: 'Who's on nights?'"),
    ],
    cy_arch_reelmachine: [
      ...N("A tape deck with a reel half threaded. Beside it, the pool log, 1990 to 1999, in the tidy hand from the clipboards. Every line ends the same way: REUSE."),
      ...N("Some lines have a note after, smaller. 'Softball, Bench vs. QA, 1992 (video). QA won. No loss.' 'Phil's retirement (video). Phil asked me to.'"),
      W(600),
      ...N("'Unlabelled. If this was yours, I'm sorry. -J.O.'"),
    ],
    cy_arch_whiteboard: [
      set("cy_b6_dennis"),
      ...N("The corkboard by the night desk. Near the bottom, a schedule from the end of May 2003. PRUITT, D., typed, on every night."),
      ...N("For eight nights, starting May 31, somebody has struck her name out in pen and written over it: DENNIS."),
      ...N("In the margin, same pen: 'Covering. She'll pretend she didn't notice. Let her.'"),
      W(900),
      ...N("The schedule pinned over it is typed again. PRUITT, D., every night."),
    ],
    cy_b1_boss: [
      ...N("Between you and the stairs, the tube racks come on one at a time. Amber. Humming. Warming up to something."),
      say("The Warm-Up", "GIVE IT A MINUTE. IT'S A TUBE."),
      ["battle", "cy_t_boss1", { noRun: true }],
      ...N("The tubes cool, tick, and go dark. You didn't time it. Hrabak would have."),
      set("cy_b1_beaten"), Q("qco_main_archive", "step", "B1, the fifties. A night man named Hrabak gave the tubes twenty-five minutes, every night for six years. Five floors to go."),
    ],
    cy_b2_boss: [
      ...N("The punch cards come out of their cabinets in one long ribbon and stand up between you and the stairs, in order."),
      say("The Stack", "DO NOT FOLD. DO NOT SPINDLE. DO NOT ASK."),
      ["battle", "cy_t_boss2", { noRun: true }],
      ...N("Two thousand cards, all over the floor, out of order for the first time since 1966."),
      W(700),
      ...N("In the top corner of every card, in pencil, very small: a number. Somebody numbered all two thousand by hand, in case anyone ever dropped them."),
      ...N("You put them back in order. It takes twenty minutes. The last card says 2000, and under it: 'You're welcome. -M.D.'"),
      set("cy_b2_beaten"), Q("qco_main_archive", "step", "B2, the sixties. M. Dunn numbered two thousand punch cards in pencil, in case. You're welcome."),
    ],
    cy_b3_boss: [
      ...N("A list taped to the stairwell door: MACHINE SHOP. NAMES, EFFECTIVE FRIDAY. It's long. It comes off the door."),
      say("The 1978 List", "YOUR NAME IS ON IT."),
      ["battle", "cy_t_boss3", { noRun: true }],
      ...N("The list is a list again: one sheet, yellow tape at the corners. Thirty-eight names."),
      ...N("Somebody went down it in pencil before it went on the door. The foreman, probably. A few words by every name. 'Twins due in June.' 'Best lathe hand we have.' 'Bowls Thursdays. Ask him about it.'"),
      W(900),
      ...N("Next to COLE, F.: 'Will file.'"),
      W(1200),
      ...N("Behind the cabinet the list was guarding, a folder that fell a long time ago. COLE, F. GRIEVANCE. 1978-1990. Twelve years of carbon copies, every one signed, every one answered with a form."),
      say("Orion", "Frank Cole. Evan's dad."),
      give("cy_cole_file"),
      set("cy_b3_beaten"), Q("qco_main_archive", "step", "B3, the seventies. Next to Frank Cole's name on the 1978 list, the foreman wrote 'Will file.' His grievance file was behind it. Twelve years."),
    ],
    cy_b4_boss: [
      ...N("A brown interoffice envelope, forty names crossed out on the front. The forty-first is yours. It has been going around since 1987."),
      say("Interoffice", "PER MY LAST MEMO."),
      ["battle", "cy_t_boss4", { noRun: true }],
      ...N("You open it. RE: BENCH 03. Two years of initials, a full page of them. Under the last set, in blue ballpoint, small and square:"),
      W(700),
      ...N("'Cause: Dennis's coffee on the reference. Put in log. Went home. -D. Pruitt, nights. 11/14/89.'"),
      W(1100),
      ...N("You know that handwriting. You've read four inches of it."),
      ...N("Nobody initialed under hers. You do. Somebody should."),
      set("cy_b4_beaten"), Q("qco_main_archive", "step", "B4, the eighties. Forty people passed around a memo about Bench 03 for two years. Darlene answered it in one line, and went home."),
    ],
    cy_b5_boss: [
      ...N("Every reel in the pool starts to turn at once, rewinding, recording over, rewinding."),
      say("The Pool", "EVERYTHING GOT REUSED."),
      ["battle", "cy_t_boss5", { noRun: true }],
      ...N("The reels stop. Whatever was on them is something else now. That's what the pool was for."),
      ...N("The clerk with the tidy hand couldn't keep the tapes. She kept a list of what went."),
      set("cy_b5_beaten"), Q("qco_main_archive", "step", "B5, the nineties. Everything got reused. One clerk wrote down what."),
    ],
    cy_b6_boss: [
      ...N("Every screen on the floor lights up with the same window: WORKFORCE ALIGNMENT. EFFECTIVE IMMEDIATELY. [ACKNOWLEDGE]"),
      ...N("2008. In 1978 they taped it to a door."),
      say("Policy Update", "SUPERSEDES ALL PREVIOUS. PLEASE ACKNOWLEDGE."),
      ["battle", "cy_t_boss6", { noRun: true }],
      ...N("You acknowledge nothing. The screens go to sleep."),
      W(900),
      ...N("Six floors of people writing down what happened. Twenty-five minutes for the tubes. A number on every card. 'Will file.' 'Went home.' REUSE, and what went."),
      IF("cy_b6_dennis", [...N("DENNIS, eight nights.")]),
      W(900),
      ...N("Not one of them wrote down what it meant."),
      W(900),
      ...N("The stairs go down one more floor than the sign says there is."),
      set("cy_b6_beaten"), Q("qco_main_archive", "step", "B6. Six floors of people who wrote down what happened. None of them wrote what it meant."),
    ],
    cy_answer_go: [
      ...N("A reading room. Shelves to the ceiling, a long table, a green-shaded lamp that is already on."),
      ...N("Something is sitting at the table. It has been waiting a long time to tell somebody what all of it means."),
      say("The Answer", "YOU CAME ALL THIS WAY. SIT DOWN. I WILL EXPLAIN EVERYTHING."),
      IF("party:elise", [say("Elise", "Everything. Not most of it?")]),
      IF("party:nadia", [say("Nadia", "Who's your source?"), say("The Answer", "EVERYONE.")]),
      IF("party:cal", [say("Cal", "I used to want this so bad.")]),
      ["battle", "cy_t_answer", { boss: true, noRun: true }],
      ...N("It changes its mind. It's just as sure."),
      ["battle", "cy_t_answer2", { boss: true, noRun: true }],
      W(1200),
      MU("leah"),
      ...N("The room is just a room. Shelves. A table. A chair someone left pulled out."),
      W(900),
      ...N("You sit in it for a while."),
      W(1500),
      ["resolve", "orion", "sy_rs_idk"],
      ...N("Orion's Resolve is now I Don't Know."),
      W(700),
      ...N("Just say it to her next time."),
      set("cy_answer_beaten"),
      Q("qco_main_archive", "done", "The reading room is just a room. I don't know. Just say it to her next time."),
      call("tn_main_obj"),
    ],
    cy_answer_table: [
      IF("cy_answer_beaten", [...N("The long table. A chair someone left pulled out. You push it in.")], [...N("The table.")]),
    ],
    cy_answer_elevator: [...N("A service elevator with a brass gate. It goes up. It has been going up the whole time. You weren't ready to take it.")],
  });
  // P2's key item, read for flavor only when P2 has defined it (P2 loads first, so this check is exact)
  if (G.items.tn_archive_key) G.scripts.cy_b1_enter.splice(1, 0, IF("has:tn_archive_key", [...N("Darlene's key has a paper tag on it: MAIN SITE. Under that, in her handwriting: NOBODY EVER ASKS THE NIGHT SHIFT ANYTHING.")]));
})(window.GAME);

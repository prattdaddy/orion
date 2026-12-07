// ORION Retro: Agent B content. Act III (Washington), Act IV (Rome, optional Levant), Act VII (the South) and the ending.
// Ids are prefixed dc_ / rome_ / lev_ / south_. Pinned shared ids used here: meridian_dataset, southern_correction (defined
// below), kline_letter, meridian_name (Agent A), fly_home and kline_phone (Agent A scripts), world markers washington,
// rome, levant, port. Flags read from Agent A: trusts_institutions, apologized_kline, published.
// Knowledge rules: nothing about who or what made anything; old accounts stay unestablished; the ending vocabulary is
// kept out of every line until the boundary itself.
(function (G) {
  // ---------------------------------------------------------------------------------------------------- helpers
  // Maps are drawn with marker characters; build() swaps each marker for its base tile and records where it was.
  function build(rows, legend) {
    const pos = {};
    const tiles = rows.map((r, y) => {
      let o = "";
      for (let x = 0; x < r.length; x++) {
        const d = legend[r[x]];
        if (d) { (pos[d[1]] = pos[d[1]] || []).push([x, y]); o += d[0]; } else o += r[x];
      }
      return o;
    });
    return {
      tiles,
      at(k) { if (!pos[k]) throw new Error("abroad.js: missing marker " + k); return pos[k][0]; },
      all(k) { return pos[k] || []; },
    };
  }
  const N = (text) => ["say", null, text];
  const S = (who, text) => ["say", who, text];
  const npc = (id, p, look, talk, extra) => Object.assign({ id, x: p[0], y: p[1], look, dir: "down", wander: false, talk }, extra || {});
  const act = (p, script, cond) => ({ x: p[0], y: p[1], on: "act", script, cond });
  const step = (p, script, cond) => ({ x: p[0], y: p[1], on: "step", script, cond });
  const stepRow = (y, x0, x1, script, cond) => { const o = []; for (let x = x0; x <= x1; x++) o.push(step([x, y], script, cond)); return o; };
  const actRow = (y, x0, x1, script, cond) => { const o = []; for (let x = x0; x <= x1; x++) o.push(act([x, y], script, cond)); return o; };
  const warp = (p, to, extra) => Object.assign({ x: p[0], y: p[1], to }, extra || {});
  // A one-time find: the script id doubles as its "already taken" flag.
  function chest(id, p, text, gives) {
    G.scripts[id] = [["sfx", "item"], N(text), ...gives, ["set", id]];
    return act(p, id, "!" + id);
  }
  function lore(id, p, text) { G.scripts[id] = [N(text)]; return act(p, id); }
  function talk(id, cmds) { G.scripts[id] = cmds; return id; }

  // ---------------------------------------------------------------------------------------------------- looks
  Object.assign(G.looks, {
    dc_archivist: { hair: "#8a7a6a", skin: "#efcfb2", shirt: "#7a6a8a", pants: "#3a3a44", style: "bun" },
    dc_doug: { hair: "#a05a2a", skin: "#f0c8a8", shirt: "#c8b070", pants: "#3a3a3a", style: "beard" },
    rome_librarian: { hair: "#555555", skin: "#ecc8a8", shirt: "#3a3a3a", pants: "#2a2a2a", style: "robe" },
    rome_priest: { hair: "#3a3a3a", skin: "#e8c4a0", shirt: "#18181c", pants: "#18181c", style: "robe" },
    rome_conservator: { hair: "#2a1a1a", skin: "#e8b890", shirt: "#e8e8e8", pants: "#4a4a5a", style: "long" },
    lev_local: { hair: "#1a1a1a", skin: "#b88a62", shirt: "#c8b890", pants: "#5a4a3a", style: "hood" },
    lev_keeper: { hair: "#3a2a1a", skin: "#a87a52", shirt: "#3a6a5a", pants: "#2a2a2a", style: "beard" },
    south_halvorsen: { hair: "#e0d0a8", skin: "#f2d4bc", shirt: "#2a6a9a", pants: "#2a2a35", style: "parka" },
    south_driver: { hair: "#3a3a3a", skin: "#e0b890", shirt: "#d8b020", pants: "#2a2a35", style: "parka" },
  });

  // ---------------------------------------------------------------------------------------------------- items
  Object.assign(G.items, {
    // Act III ledger
    dc_poster: { name: "Symposium Poster", kind: "key", desc: "A conference poster on unexplained closure residuals in global reference frames. The author won't say who funds her. Undisclosed is not secret." },
    dc_stack_pass: { name: "Stack Pass", kind: "key", desc: "A laminated card that says STAFF. Proves an archivist trusted you for one afternoon." },
    dc_charter: { name: "MERIDIAN Charter", kind: "key", desc: "Declassified charter: an interagency working group to determine whether the global reference model contains an unidentified systematic error. Establishes that the group existed and what it was told to do." },
    dc_notices: { name: "Reclassification Notices", kind: "key", desc: "Forty years of reclassification notices for MERIDIAN material, each citing navigation and weapons dependencies. Documents what was hidden and the stated reason, not what anyone knew." },
    dc_margin_notes: { name: "Margin Notes", kind: "key", desc: "Handwriting on the notices: 'residuals persist', 'no model accounts', 'recommend continued classification pending'. People who wrote in the margins because they could not write it anywhere else." },
    dc_admission: { name: "Daniel's Admission", kind: "key", desc: "Daniel Cho: MERIDIAN has measurements it cannot reconcile, and no answer. That is what is being protected. An analyst's account, against his interest." },
    meridian_dataset: { name: "MERIDIAN Dataset", kind: "key", desc: "MERIDIAN's historical anomaly dataset: clock residuals, polar survey closures, and centuries-old southern observations flagged for review. Declassified years ago; nobody read it. Errors included." },
    // Act IV ledger
    rome_logs: { name: "Southern Voyage Logs", kind: "key", desc: "Copies of eighteenth-century southern voyage logs, with later scholars' corrections in the margins. Most corrections are copying errors. That is what corrections usually are." },
    southern_correction: { name: "The Surviving Correction", kind: "key", desc: "One correction survives: two independent copies and the observer's own method agree. The discrepancy is in the sky, not the ink. Two others were ordinary copying errors." },
    rome_sailor_account: { name: "The Sailor's Account", kind: "key", desc: "A copied sailor's testimony: far south, a white wall that did not come nearer for three days, and a sky that 'bent down to the sea'. Experience, perhaps. Explanation, no. Not established." },
    lev_older_account: { name: "The Older Account", kind: "key", desc: "From another tradition: travellers to the southern edge turned back 'where the heavens are set down'. Independent in language and age. Just as unverifiable." },
    // Act VII ledger
    south_last_report: { name: "Last Weather Report", kind: "key", desc: "Coastal station, 06:00, as Halvorsen read it: wind SSE 25, visibility falling. Inland: no data." },
    south_nav_log: { name: "Hand Log", kind: "key", desc: "GPS progress runs backward toward ground already crossed. The compass is steady. The other fixes disagree with both. Then the satellites are gone. Logged by hand." },
    south_wall_seen: { name: "The Wall", kind: "key", desc: "A band of white that does not come nearer for hours. Then scale. Seen, and climbed." },
    south_doubt_quiet: { name: "Quiet", kind: "key", desc: "For a while, it stopped. That's all. It didn't go anywhere." },
    // consumables
    dc_boxed_lunch: { name: "Boxed Lunch", kind: "use", effect: { hp: 160 }, price: 40, desc: "Conference boxed lunch. Turkey, apple, cookie. Restores 160 HP." },
    rome_espresso: { name: "Espresso", kind: "use", effect: { mp: 35 }, price: 30, desc: "Drunk standing at the bar. Restores 35 Focus." },
    rome_cornetto: { name: "Cornetto", kind: "use", effect: { hp: 240 }, price: 55, desc: "Still warm. Restores 240 HP." },
    lev_cardamom: { name: "Cardamom Coffee", kind: "use", effect: { hpAll: 130 }, price: 95, desc: "Strong enough to read by. Restores 130 HP to everyone." },
    south_ration: { name: "Sledging Ration", kind: "use", effect: { hp: 520 }, price: 140, desc: "Five thousand calories and you still lose weight. Restores 520 HP." },
    south_thermos: { name: "Thermos", kind: "use", effect: { mp: 80 }, price: 110, desc: "Sweet tea, still hot. Restores 80 Focus." },
  });

  Object.assign(G.shops, {
    dc_sundries: ["coffee", "dc_boxed_lunch", "first_aid", "energy_drink", "smelling_salts", "field_notes"],
    dc_food_truck: ["coffee", "dc_boxed_lunch", "energy_drink"],
    rome_cafe: ["rome_espresso", "rome_cornetto", "energy_drink"],
    rome_farmacia: ["first_aid", "trauma_kit", "smelling_salts", "field_notes", "energy_drink"],
    lev_market: ["lev_cardamom", "first_aid", "trauma_kit", "smelling_salts", "field_notes"],
    south_outfitter: ["trauma_kit", "hand_warmer", "smelling_salts", "field_notes", "south_ration", "south_thermos"],
    south_stores: ["south_ration", "south_thermos", "trauma_kit", "hand_warmer", "smelling_salts"],
  });

  // ---------------------------------------------------------------------------------------------------- skills
  Object.assign(G.skills, {
    // learned outside of leveling
    rome_separate_hands: { name: "Separate Hands", mp: 10, target: "allies", type: "buff", buff: { spd: 1.4 }, turns: 4, desc: "What they saw in one hand, what they believed in the other. Party SPD up." },
    lev_older_layers: { name: "Older Layers", mp: 12, target: "enemies", type: "dmg", stat: "wit", power: 1.7, desc: "Different language, different century. Every enemy." },
    // enemy skills
    // The Redaction blacks the page out: BLIND turns a Fight into a guess (half miss); skills read through it (combat pass 11/24)
    dc_black_bar: { name: "Black Bar", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 0.9, status: { id: "blind", chance: 0.5, turns: 2 } },
    dc_need_to_know: { name: "Need to Know", mp: 0, target: "enemy", type: "debuff", buff: { atk: 0.7 }, turns: 3 },
    dc_extend: { name: "Extend Classification", mp: 0, target: "self", type: "heal", stat: "wit", power: 2.5 },
    rome_transpose: { name: "Transpose", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 1.5 },
    rome_dateline: { name: "Dateline", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.9 },
    rome_propagate: { name: "Propagate", mp: 0, target: "enemy", type: "debuff", buff: { def: 0.65 }, turns: 3 },
    rome_recopy: { name: "Recopy", mp: 0, target: "self", type: "heal", stat: "wit", power: 3.0 },
    lev_lost: { name: "Lost in Translation", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.0 },
    south_gust: { name: "Katabatic Gust", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 0.85 },
    south_bad_fix: { name: "Bad Fix", mp: 0, target: "enemy", type: "debuff", buff: { def: 0.65 }, turns: 3 },
    south_drift: { name: "Drift", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.9 },
    south_foldback: { name: "Fold Back", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.1 },
    south_relock: { name: "False Lock", mp: 0, target: "self", type: "heal", stat: "wit", power: 3.0 },
    // Doubt (Orion alone, beyond the wall). It regrows, it gets heavier before it lands, and arguments glance off it:
    // logic and fact resist, warmth (Bare Hand) does not. Guard on a heavy turn; keep hitting; it ends when you keep going.
    south_fit_wrong: { name: "Maybe the Fit Was Wrong", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.4, status: { id: "doubt", chance: 0.5, turns: 3 } },
    south_turn_back: { name: "Nobody Would Blame You", mp: 0, target: "enemy", type: "debuff", buff: { spd: 0.7 }, turns: 3, status: { id: "rattled", chance: 0.6, turns: 2 } },
    south_comes_back: { name: "It Comes Back", mp: 0, target: "self", type: "heal", stat: "wit", power: 2.2 },
    south_heavier: { name: "It Gets Heavier", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 2.6, windup: "It gathers.", tell: "It gets heavier. It lands next turn.", brk: false },
  });

  // ---------------------------------------------------------------------------------------------------- enemies
  const foe = (name, hp, atk, def, wit, spd, colors, skills, drop, extra) =>
    Object.assign({ name, hp, atk, def, wit, spd, exp: Math.round(hp / 3), gold: Math.round(hp / 4), colors, size: 1, skills: skills || [] }, drop ? { drop } : {}, extra || {});
  Object.assign(G.enemies, {
    // Act III, levels 8-12: bureaucratic noise
    dc_misfile: foe("Misfile", 62, 14, 6, 13, 16, ["#c9b98a", "#6b5a3a", "#ffffff"], [{ id: "smear", chance: 0.25 }], { item: "coffee", chance: 0.2 }),
    dc_redline: foe("Redline", 70, 16, 6, 15, 14, ["#111111", "#c22222", "#eeeeee"], [{ id: "hiss", chance: 0.3 }]),
    dc_routing: foe("Routing Slip", 58, 15, 5, 17, 24, ["#f2e6a0", "#8a7a2a", "#333333"], [{ id: "spread", chance: 0.25 }]),
    dc_tail: foe("The Tail", 85, 18, 7, 16, 20, ["#2a2a33", "#556677", "#ffd27a"], [{ id: "lunge", chance: 0.3 }], { item: "first_aid", chance: 0.15 }),
    dc_spin: foe("Spin", 76, 16, 6, 18, 18, ["#e05a8a", "#7a2a5a", "#ffffff"], [{ id: "doubt", chance: 0.3 }, { id: "spread", chance: 0.2 }]),
    dc_clearance: foe("Clearance", 105, 19, 9, 17, 9, ["#2b3550", "#99aabb", "#ffd700"], [{ id: "smear", chance: 0.25 }, { id: "lunge", chance: 0.2 }], { item: "energy_drink", chance: 0.15 }),
    dc_reclass: foe("Reclassification", 110, 20, 8, 20, 12, ["#b03030", "#ffcc00", "#222222"], [{ id: "dc_extend", chance: 0.15 }, { id: "hiss", chance: 0.25 }]),
    dc_redaction: foe("The Redaction", 640, 23, 9, 22, 15, ["#0a0a0a", "#e02020", "#f5f5f5"],
      [{ id: "dc_black_bar", chance: 0.3 }, { id: "dc_need_to_know", chance: 0.2 }, { id: "dc_extend", chance: 0.12 }], { item: "trauma_kit", chance: 1 }, { size: 2, exp: 420, gold: 300 }),
    // Act IV, levels 12-15: errors of copying and of certainty
    rome_marginalia: foe("Marginalia", 95, 19, 8, 19, 18, ["#e8dcc0", "#8a6a3a", "#3a2a1a"], [{ id: "hiss", chance: 0.3 }]),
    rome_lacuna: foe("Lacuna", 110, 20, 8, 22, 14, ["#1a1a1a", "#c8b88a", "#666655"], [{ id: "smear", chance: 0.3 }]),
    rome_gloss: foe("Gloss", 130, 22, 9, 22, 12, ["#d4af37", "#6a4a1a", "#fff8e0"], [{ id: "spread", chance: 0.25 }, { id: "loop", chance: 0.15 }]),
    rome_relic: foe("False Relic", 140, 23, 10, 18, 8, ["#b8a07a", "#5a4030", "#e0d0a0"], [{ id: "lunge", chance: 0.3 }], { item: "rome_cornetto", chance: 0.15 }),
    rome_certainty: foe("Certainty", 150, 24, 10, 24, 16, ["#ffffff", "#c9a227", "#222222"], [{ id: "doubt", chance: 0.3 }, { id: "lunge", chance: 0.2 }], { item: "field_notes", chance: 0.1 }),
    rome_seven: foe("The Misread Seven", 410, 24, 10, 22, 20, ["#e8dcc0", "#222222", "#aa3333"], [{ id: "rome_transpose", chance: 0.3 }, { id: "smear", chance: 0.2 }], null, { size: 2, exp: 220, gold: 160, dp: 74 }),
    rome_shipday: foe("The Ship's Day", 410, 23, 11, 24, 14, ["#2a4a7a", "#e8dcc0", "#ffd27a"], [{ id: "rome_dateline", chance: 0.3 }, { id: "loop", chance: 0.15 }], null, { size: 2, exp: 230, gold: 170, dp: 78 }),
    rome_copyerr: foe("The Copying Error", 850, 27, 11, 27, 17, ["#3a2a1a", "#e8dcc0", "#cc2222"],
      [{ id: "rome_transpose", chance: 0.25 }, { id: "rome_propagate", chance: 0.2 }, { id: "rome_recopy", chance: 0.12 }], { item: "trauma_kit", chance: 1 }, { size: 2, exp: 650, gold: 450,
        // it is recopied from the gap while a Lacuna stands; at half it opens another one. Close the gap, then check the copy.
        fedBy: "rome_lacuna", feed: 0.05, feedMsg: "The Copying Error is recopied from the gap.",
        phases: [{ at: 0.5, msg: "Another gap opens in the page.", summon: "rome_lacuna" }] }),
    // Levant (optional), levels 13-15
    lev_palimpsest: foe("Palimpsest", 140, 23, 9, 24, 12, ["#c8a878", "#6a4a2a", "#2a1a0a"], [{ id: "loop", chance: 0.2 }, { id: "hiss", chance: 0.25 }]),
    lev_mirage: foe("Mirage", 115, 22, 7, 25, 26, ["#f0e0b0", "#88aacc", "#ffffff"], [{ id: "doubt", chance: 0.3 }]),
    lev_rumor: foe("Bazaar Rumor", 100, 20, 7, 20, 22, ["#c05a2a", "#e0a040", "#222222"], [{ id: "spread", chance: 0.3 }], { item: "lev_cardamom", chance: 0.1 }),
    lev_translation: foe("The Translation", 400, 26, 10, 27, 15, ["#6a4a8a", "#e0c080", "#ffffff"],
      [{ id: "lev_lost", chance: 0.25 }, { id: "doubt", chance: 0.2 }, { id: "loop", chance: 0.1 }], { item: "hand_warmer", chance: 1 }, { size: 2, exp: 520, gold: 380, dp: 174 }),
    // Act VII, levels 19-24: the hardest noise in the game
    south_whiteout: foe("Whiteout", 240, 30, 12, 30, 18, ["#ffffff", "#cfe3f0", "#99aabb"], [{ id: "doubt", chance: 0.3 }, { id: "spread", chance: 0.2 }]),
    south_katabatic: foe("Katabatic", 260, 33, 13, 28, 27, ["#bbccdd", "#446688", "#ffffff"], [{ id: "south_gust", chance: 0.35 }]),
    south_readout: foe("False Readout", 200, 28, 11, 34, 22, ["#11ff11", "#002200", "#ccffcc"], [{ id: "hiss", chance: 0.35 }, { id: "south_bad_fix", chance: 0.2 }], { item: "south_thermos", chance: 0.1 }),
    south_sastrugi: foe("Sastrugi", 290, 32, 15, 22, 8, ["#e8f0f8", "#8aa0b8", "#ffffff"], [{ id: "lunge", chance: 0.3 }], { item: "south_ration", chance: 0.12 }),
    south_frostbite: foe("Frostbite", 190, 34, 11, 30, 24, ["#99ccff", "#3366cc", "#eeeeff"], [{ id: "lunge", chance: 0.25 }, { id: "smear", chance: 0.2 }]),
    south_stardrift: foe("Star Drift", 220, 29, 11, 33, 20, ["#fff8c0", "#222233", "#8888aa"], [{ id: "south_drift", chance: 0.3 }]),
    south_sundog: foe("Sundog", 210, 30, 12, 32, 16, ["#ffd27a", "#ffffff", "#e08a2a"], [{ id: "doubt", chance: 0.25 }, { id: "hiss", chance: 0.25 }]),
    south_fold: foe("The Fold", 1750, 36, 14, 35, 19, ["#0a1a2a", "#7fdfff", "#ffffff"],
      [{ id: "south_foldback", chance: 0.25 }, { id: "south_bad_fix", chance: 0.2 }, { id: "south_relock", chance: 0.1 }], { item: "hand_warmer", chance: 1 }, { size: 2, exp: 1100, gold: 700,
        // a disagreement: at half it turns back on itself, and warmth and cold trade places
        phases: [{ at: 0.5, msg: "The coordinates turn back on themselves.", weak: ["cold"], resist: ["warmth"] }] }),
    // Fought alone, after everything else has been taken away. A loss is allowed: he keeps walking either way.
    // A win drops south_doubt_quiet, which is how south_white_doubt tells a win from a loss.
    south_doubt: foe("Doubt", 680, 70, 18, 56, 18, ["#f4f4f4", "#bbbbbb", "#222222"],
      [{ id: "south_heavier", chance: 0.18 }, { id: "south_comes_back", chance: 0.15 }, { id: "south_fit_wrong", chance: 0.28 }, { id: "south_turn_back", chance: 0.1 }],
      { item: "south_doubt_quiet", chance: 1 },
      { size: 2, exp: 900, gold: 0, resist: ["logic", "fact"],
        desc: "It has your voice. It always had your voice. It doesn't argue; it waits for you to." }),
  });

  Object.assign(G.troops, {
    dc_t_misfiles: ["dc_misfile", "dc_misfile"],
    dc_t_redlines: ["dc_redline", "dc_redline"],
    dc_t_slips: ["dc_routing", "dc_misfile", "dc_routing"],
    dc_t_mixed: ["dc_redline", "dc_routing"],
    dc_t_reclass: ["dc_reclass"],
    dc_t_clear: ["dc_clearance", "dc_redline"],
    dc_t_vault: ["dc_reclass", "dc_misfile"],
    dc_t_vault2: ["dc_clearance", "dc_routing", "dc_misfile"],
    dc_t_tail: ["dc_tail"],
    dc_t_tail2: ["dc_tail", "dc_spin"],
    dc_t_spin: ["dc_spin", "dc_spin"],
    dc_t_redaction: ["dc_redaction"],
    rome_t_marg: ["rome_marginalia", "rome_marginalia"],
    rome_t_lac: ["rome_lacuna", "rome_marginalia"],
    rome_t_gloss: ["rome_gloss"],
    rome_t_relic: ["rome_relic", "rome_lacuna"],
    rome_t_cert: ["rome_certainty"],
    rome_t_three: ["rome_marginalia", "rome_lacuna", "rome_marginalia"],
    rome_t_seven: ["rome_seven"],
    rome_t_shipday: ["rome_shipday"],
    rome_t_copyerr: ["rome_copyerr", "rome_lacuna"],
    lev_t_pal: ["lev_palimpsest"],
    lev_t_mir: ["lev_mirage", "lev_mirage"],
    lev_t_bazaar: ["lev_rumor", "lev_rumor", "lev_mirage"],
    lev_t_mixed: ["lev_palimpsest", "lev_rumor"],
    lev_t_translation: ["lev_translation"],
    south_t_white: ["south_whiteout"],
    south_t_kata: ["south_katabatic"],
    south_t_readouts: ["south_readout", "south_readout"],
    south_t_sast: ["south_sastrugi"],
    south_t_bite: ["south_frostbite", "south_readout"],
    south_t_sky: ["south_stardrift", "south_sundog"],
    south_t_storm: ["south_whiteout", "south_frostbite"],
    south_t_wind: ["south_katabatic", "south_stardrift"],
    south_t_fold: ["south_fold"],
    south_t_doubt: { enemies: ["south_doubt"], bg: "white", music: "final" },
  });

  // =====================================================================================================================
  // ACT III: WASHINGTON
  // =====================================================================================================================
  const dcCity = build([
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    'T""RRRRRRRRRR".w.."RRRRRRRRRR""T',
    'T""RRRRRRRRRR"..b."RRRRRRRRRR""T',
    'T""#W##W##W##"w..w"#W##W##W##""T',
    'T""####D#####"...."####D#####""T',
    'T""""""""""""E"""""1"""""""""""T',
    "=e==============================",
    "================================",
    'T"L""""""""""""""""""""""""""L"T',
    'T""RRRRRRRRR""RRRRRR""RRRRRRRR"T',
    'T""#W#W#W#W#""#W##W#""########"T',
    'T""####D####""##D###""###D####"T',
    'T""""3"""""""""""""""""""""4"""T',
    "T.b..L..b5.w.ww.w..b..L..b6...YT",
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
  ], { e: ["=", "entry"], 1: ['"', "truck"], 3: ['"', "lunch"], 4: ['"', "lobby"], 5: [".", "tourist"], 6: [".", "sign"] });

  G.maps.dc_city = {
    name: "Washington", music: "city", tiles: dcCity.tiles, entry: dcCity.at("entry"),
    markers: { hotel: [7, 5], archive: [23, 5], federal: [7, 12], newsroom: [16, 12], garage: [25, 12] },
    encounters: null,
    npcs: [
      npc("dc_vendor", dcCity.at("truck"), "man2", talk("dc_vendor", [
        S("Food truck", "Half-smokes, coffee, boxed lunches. The contractors come at 11:40 like birds."), ["shop", "dc_food_truck"]]), { cond: "hour>=6&hour<15" }),
      npc("dc_lunch", dcCity.at("lunch"), "man1", talk("dc_lunch", [
        S("Contractor", "I write requirements for a system that replaces a system that replaced a system. If you're looking for the people in charge, they're in a meeting about who's in charge.")]), { cond: "hour>=11&hour<15" }),
      npc("dc_lobbyist", dcCity.at("lobby"), "woman1", talk("dc_lobbyist", [
        N("She's on the phone."), S("Woman", "...no, it says 'may'. 'May' is load-bearing. Do not touch 'may'."),
        N("She covers the phone."), S("Woman", "Can I help you? No? Great.")]), { cond: "hour>=8&hour<20" }),
      npc("dc_tourist", dcCity.at("tourist"), "woman2", talk("dc_tourist", [
        S("Tourist", "We saw the founding documents. Behind glass, in the low light. You can't actually read them. But they're real. Somebody wrote them.")]), { cond: "hour>=9&hour<20" }),
      npc("dc_sign", dcCity.at("sign"), "man3", talk("dc_sign", [
        N("A man holds a sign: THEY KNOW."), S("Man", "Every building on this square. They know."),
        ["if", "act>=4", [S("Man", "You found out something. I can tell. Smaller than you wanted, huh?")],
          [N("According to the food truck he has been here every weekday for eleven years.")]]])),
    ],
    events: [
      ...[[2, 6], [2, 7]].map((p) => step(p, "dc_arrive", "!dc_arrived")),
      act([13, 5], talk("dc_payphone", [N("A payphone. It still works, which on this street is the strangest thing you've seen all day."), ["save"]])),
      act([30, 13], talk("dc_airport", [N("The airport shuttle stop. Forty minutes to the airport if the bridge is clear."), ["set", "fh_dc"], ["call", "fly_home"]])),
    ],
    warps: [
      warp([7, 4], "dc_hotel"), warp([23, 4], "dc_archive_hall"),
      // shut most of the week: when Cho is who you're after, the locked door points at the garage, where he finds you (dc_rental)
      warp([7, 11], "dc_federal", { closed: { cond: "hour<7|hour>=19|wd:sat,sun|holiday:us_federal", script: "dc_federal_shut" } }),
      warp([16, 11], "dc_newsroom"), warp([25, 11], "dc_garage"),
      ...[[0, 6], [0, 7], [31, 6], [31, 7]].map((p) => warp(p, "world", { at: "washington" })),
    ],
  };

  Object.assign(G.scripts, {
    dc_arrive: [
      ["card", "Washington."],
      N("Polished stone, flags, security bollards. You expected power. So far it looks like process."),
      ["if", "!party:nadia", [N("A text from Nadia: \"Rented a desk at a shared newsroom, south side of the square. Come by. Bring something that isn't procurement law.\"")]],
      N("The car is on level 3 of the garage on the square. The hotel has a symposium on, about reference frames."),
      ["set", "dc_arrived"],
      ["objective", "Request anything filed under MERIDIAN at the archive reading room, north side of the square."],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the hotel
  const dcHotel = build([
    "--------------------------",
    "-ztztztztz-p____5________-",
    "-ttttttttt-___KKKKKK_____-",
    "-tt1tttt2t-_____3__4_____-",
    "-ttttttttt-_PP___PP___PP_-",
    "-ttttttttt-______________-",
    "-----t------------_-------",
    "-c6ccccccccccccccccccc7cc-",
    "-KKKcccccccccccccccccKKKc-",
    "-cccccccccccccccccccccccc-",
    "-pccccccccccccccccccccccE-",
    "-cccccccccccccccccccccccc-",
    "------------D-------------",
  ], { 1: ["t", "attendee"], 2: ["t", "author"], 3: ["_", "daniel"], 4: ["_", "patron"], 5: ["_", "bartender"], 6: ["c", "clerk"], 7: ["c", "sundries"] });

  G.maps.dc_hotel = {
    name: "Hotel and Conference Centre", music: "city", tiles: dcHotel.tiles, entry: [12, 11], markers: {},
    npcs: [
      npc("dc_attendee", dcHotel.at("attendee"), "scientist", talk("dc_attendee", [
        S("Attendee", "Ninth time-transfer symposium. The coffee's better this year. The residuals aren't.")]), { cond: "hour>=8&hour<18" }),
      npc("dc_author", dcHotel.at("author"), "woman3", "dc_author", { cond: "hour>=9&hour<16" }),
      npc("dc_daniel_bar", dcHotel.at("daniel"), "daniel", "dc_daniel_bar", { dir: "up", cond: "trusts_institutions&has:dc_margin_notes&!has:meridian_dataset" }),
      npc("dc_patron", dcHotel.at("patron"), "clerk", talk("dc_patron", [
        S("Contractor", "I build dashboards. Thirty of them. Somebody looks at a slide with a screenshot of one.")]), { dir: "up", cond: "hour>=16|hour<1" }),
      npc("dc_bartender", dcHotel.at("bartender"), "man1", "dc_bartender", { cond: "hour>=11|hour<1" }),
      npc("dc_clerk", dcHotel.at("clerk"), "clerk", talk("dc_clerk", [
        S("Front desk", "Conference rate is sixty. Checkout's at eleven. Nobody from the symposium has ever made it."), ["inn", 60]])),
      npc("dc_sundries_clerk", dcHotel.at("sundries"), "woman2", talk("dc_sundries_clerk", [
        S("Sundries", "Chargers, toothpaste, painkillers. Everything people forget to pack for a symposium."), ["shop", "dc_sundries"]]), { cond: "hour>=6&hour<23" }),
    ],
    events: [
      act([3, 1], "dc_poster_main"),
      lore("dc_poster_a", [1, 1], "A poster on troposphere delay models for long-baseline interferometry. Nobody is standing at this one."),
      lore("dc_poster_b", [5, 1], "Clock ensembles and the leap second: a retrospective. There is free coffee next to it, which is why there's a crowd."),
      lore("dc_poster_c", [7, 1], "Sea-level altimetry, cross-calibration. Very good. Very long."),
      lore("dc_poster_d", [9, 1], "A poster that is entirely a QR code. The QR code goes to a PDF of the poster."),
      act([24, 10], talk("dc_hotel_phone", [N("A house phone. Dial 9 for an outside line."), ["save"]])),
    ],
    warps: [warp([12, 12], "dc_city", { x2: 7, y2: 5 })],
  };

  Object.assign(G.scripts, {
    dc_poster_main: [
      ["if", "has:dc_poster", [N("The residual is still on the poster. Posters are good like that.")], [
        N("Unexplained closure residuals in global reference frames. Careful plots, honest error bars, and a residual that refuses to average out."),
        N("In the corner, where the funding acknowledgment usually goes: nothing."),
        ["if", "party:elise", [S("Elise", "Her error bars are honest. That's rarer than the residual.")]],
        ["sfx", "item"], ["give", "dc_poster", 1],
      ]],
    ],
    dc_author: [
      ["if", "has:dc_poster", [
        S("Poster author", "You read the whole thing. Nobody reads the whole thing."),
        ["choice", null, [
          ["Who funds you?", [S("Poster author", "I'd rather not say. Not because it's secret. Because the second I say a name, you'll stop reading the plots and start reading the name.")]],
          ["Is the residual real?", [S("Poster author", "It's real in my data. That's all I'd say if I were allowed to say more, and I'm not, so it's easy.")]],
          ["Thanks", []],
        ]],
      ], [S("Poster author", "Poster session's until four. The plots don't bite.")]],
    ],
    dc_bartender: [
      ["if", "trusts_institutions&has:dc_margin_notes&!has:meridian_dataset",
        [S("Bartender", "The man at the end has been nursing a club soda for an hour. People who wait for someone sit facing the door.")],
        [S("Bartender", "Conference rate is the same as the regular rate. That tells you everything about conferences.")]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the archive reading room
  const dcHall = build([
    "----------------------",
    "-kkkkkkkkk__1__kkkkkk-",
    "-__________KKK_______-",
    "-____________________-",
    "-_KK_KK_2_KK_KK_____X-",
    "-____________________-",
    "-E_KK_KK_3_KK_KK_____-",
    "-____________________-",
    "-pE_________________p-",
    "----------D-----------",
  ], { 1: ["_", "archivist"], 2: ["_", "genealogist"], 3: ["_", "reader"] });

  G.maps.dc_archive_hall = {
    name: "Archive Reading Room", music: "lab", tiles: dcHall.tiles, entry: [10, 8], markers: {},
    npcs: [
      npc("dc_archivist", dcHall.at("archivist"), "dc_archivist", "dc_archivist"),
      npc("dc_genealogist", dcHall.at("genealogist"), "woman3", talk("dc_genealogist", [
        S("Researcher", "Genealogy. My great-grandfather kept a lighthouse. He logged every ship for thirty years and spelled every name wrong. I love him very much.")])),
      npc("dc_reader", dcHall.at("reader"), "agent", talk("dc_reader", [
        S("Contractor", "I come every Tuesday to check that things we redacted in 1994 are still redacted. They are. It's a good job.")])),
    ],
    events: [
      lore("dc_lockers", [1, 6], "Lockers. No bags past this point. The key hangs on a wristband that smells like everyone else's wrist."),
      lore("dc_slips", [2, 8], "Request slips, golf pencils, and a laminated sign: PLEASE DO NOT LICK YOUR FINGERS TO TURN PAGES."),
    ],
    warps: [
      warp([10, 9], "dc_city", { x2: 23, y2: 5 }),
      warp([20, 4], "dc_stacks", { cond: "dc_escort", locked: "dc_stacks_locked" }),
    ],
  };

  Object.assign(G.scripts, {
    dc_stacks_locked: [N("STAFF ONLY. The archivist is watching you read the sign.")],
    dc_archivist: [
      ["if", "has:dc_notices", [S("Archivist", "You found both boxes. Most people find neither. If anyone asks, you used pencil.")], [
        ["if", "has:dc_charter", [S("Archivist", "There's a second box. Every reclassification notice since the charter, filed in the sub-basement with everything nobody has finished reading. The stairs down are in the stacks.")], [
          ["if", "dc_escort", [S("Archivist", "Row numbers are on the shelf ends. When they stop making sense, keep going. They stop making sense for everyone.")], [
            N("Pencils only. No bags. The archivist explains the rules twice and means them both times."),
            S("Archivist", "What are you requesting?"),
            ["choice", null, [
              ["Anything filed under MERIDIAN", [
                S("Archivist", "MERIDIAN. Interagency. Declassified in parts, reclassified in other parts."),
                S("Archivist", "It was refiled during the last review. Wrong row, wrong floor. Nobody has requested it in eleven years."),
                S("Archivist", "I can't send a page down. The lift has been broken since spring, and the pages are a man named Doug, and Doug is at lunch."),
                S("Archivist", "Here. A stack pass. Bring back the box, not the shelf."),
                ["sfx", "item"], ["give", "dc_stack_pass", 1], ["set", "dc_escort"],
                ["objective", "Find MERIDIAN's box in the stacks. Stairs at the back of the reading room."],
              ]],
              ["Just looking", [S("Archivist", "Then look with your hands behind your back.")]],
            ]],
          ]],
        ]],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the stacks (dungeon)
  const dcStacks = build([
    "---------------------------------------",
    "-uttttkttttqktttttttttttttktttttttttt1-",
    "-tetkkktktkkktkkkkkkktkkktktkkktkkkkkk-",
    "-tktktttktttttktttttktktttktt4kttttttt-",
    "-tktktkkkkkkkkkkktktktktkkktkkkkkkkkkt-",
    "-tktktttkmttktttttktktkxktttkttttttttt-",
    "-tktkkktkkktktktkkktktkkktktktkkkkkkkt-",
    "-tktttktttktttktttknktttktttktttkttttt-",
    "-tktktkkktkkkkktktkkkkktkkktkkktktktkt-",
    "-tktttttktttttktktttttktttktktttktkttt-",
    "-tkkktktkkkkktkkkkktktkkktktktkkktkkkk-",
    "-tttktktttttttttttttktttttttktkttttttt-",
    "-kktktkkkkkkkkkkkkkkkkktkkkkktktktkkkt-",
    "-tttktttttttttttttktttttttttktktttkgkt-",
    "-tkkkkkkktktkkktktktkkkkkkkkktkkktktkt-",
    "-tttttttktktktttktttttttktttktttttttkt-",
    "-kkkkkktkkktktkkkkkkkkkkktktkkkkkkkkkt-",
    "-ttttoktttktktktttttttktttktktttttttkt-",
    "-tktkkkkktktktktkkkkktktkkktktkkkkktkt-",
    "-tktktttktttktttktttktttklktttktt2ktkt-",
    "-tktktktktktkkkkktktkkkkktktkkktkkktkt-",
    "-3ktttktttttttttttkttttttttttttttttttt-",
    "---------------------------------------",
  ], { u: ["X", "up"], e: ["t", "entry"], g: ["K", "box"], x: ["X", "down"], 1: ["K", "c1"], 2: ["K", "c2"], 3: ["K", "c3"], 4: ["K", "c4"],
    l: ["k", "l"], m: ["k", "m"], n: ["k", "n"], o: ["t", "doug"], q: ["t", "intern"] });

  G.maps.dc_stacks = {
    name: "The Stacks", music: "dungeon", tiles: dcStacks.tiles, entry: dcStacks.at("entry"), markers: { below_down: [23, 4] },
    encounters: { rate: 0.04, troops: ["dc_t_misfiles", "dc_t_redlines", "dc_t_slips", "dc_t_mixed", "dc_t_reclass"], tiles: "t" },
    npcs: [
      npc("dc_doug", dcStacks.at("doug"), "dc_doug", talk("dc_doug", [
        S("Doug", "You're the MERIDIAN request? I'm Doug. I'm the pages. I eat lunch down here. It's the only quiet room in the city."),
        S("Doug", "Things nobody asks for drift to the back. Not literally. Mostly not literally."), ["heal"],
        N("Doug shares half a sandwich and a bottle of water. You feel better than you have any right to.")])),
      npc("dc_intern", dcStacks.at("intern"), "kid", talk("dc_intern", [
        S("Intern", "I'm digitizing. We scan a page, check the scan, log the scan, log the check. At this rate the collection goes digital sometime around twenty-three hundred.")])),
    ],
    events: [
      act(dcStacks.at("box"), "dc_charter_box"),
      chest("dc_st_c1", dcStacks.at("c1"), "An abandoned book cart. On the bottom shelf, two first-aid kits, still sealed.", [["give", "first_aid", 2]]),
      chest("dc_st_c2", dcStacks.at("c2"), "A staff break corner. Two energy drinks in a mini-fridge labelled DOUG.", [["give", "energy_drink", 2]]),
      chest("dc_st_c3", dcStacks.at("c3"), "An envelope of reproduction fees nobody ever collected. $120.", [["gold", 120]]),
      chest("dc_st_c4", dcStacks.at("c4"), "A cart of returns. Under them, a box of smelling salts from a first-aid drill in 1989.", [["give", "smelling_salts", 1]]),
      lore("dc_st_l", dcStacks.at("l"), "Shelf end: RECORDS ABOUT RECORDS, 1951-1987. Indexes to indexes. A finding aid for the finding aids."),
      lore("dc_st_m", dcStacks.at("m"), "A box labelled LEAP SECOND: PUBLIC CORRESPONDENCE. Letters from the public about the leap second. Several are furious. One is a poem."),
      lore("dc_st_n", dcStacks.at("n"), "A geodetic survey ledger, 1963. In the margin: 'closure 0.4 m, re-run'. Below it, another hand: 're-run, same'."),
    ],
    warps: [
      warp(dcStacks.at("up"), "dc_archive_hall", { x2: 19, y2: 4 }),
      warp(dcStacks.at("down"), "dc_vault", { cond: "has:dc_charter", locked: "dc_vault_locked" }),
    ],
  };

  Object.assign(G.scripts, {
    dc_vault_locked: [N("Stairs to the sub-basement, a chain across them, and a sign: STAFF. You don't have a reason to go down yet.")],
    dc_charter_box: [
      ["if", "has:dc_charter", [N("The box is empty now. You'll have to put that in writing on the way out.")], [
        N("A gray box on a book cart, MERIDIAN in someone's careful capitals. Inside: a charter."),
        N("An interagency working group, chartered decades ago, to determine whether the global reference model contains an unidentified systematic error. Signatures from four agencies."),
        N("Nothing about aliens, gods or a secret government."),
        ["sfx", "item"], ["give", "dc_charter", 1],
        ["if", "party:nadia", [
          S("Nadia", "That's a working group. That's a committee. You came all the way to Washington and found a committee."),
          S("Orion", "A committee that's still classified."),
          S("Nadia", "Committees always are. It's the one thing they're good at."),
        ]],
        N("Stapled inside the lid, a routing note: reclassification notices filed separately, sub-basement."),
        ["objective", "Take the stairs in the stacks down to the sub-basement. The second box is there."],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the sub-basement (dungeon, boss)
  const dcVault = build([
    "-----------------------------------",
    "-uttktttkttttttttttttttttttttttttt-",
    "-tetkt-tkkktktkkk---kkktkk----kkkk-",
    "-tktttkt-ttt-ttttttttt-tttkttttttt-",
    "-t-kkkktktkkkkkkkk-kktktkt-tk-kkkt-",
    "-ttt-t-tktttklttttt3-tktktttktttkt-",
    "-tktkt-tktktkkktkkk-ktkt-k-kktkt-t-",
    "-tktktktktktttkt-tttttktttttktkttt-",
    "-tktktktk--kktktkt--kk---kktktk-kt-",
    "-tktttktttttttkt-tktttttt2ktkttt-t-",
    "-tk-ktkkk--kk-ktktktktkk--ktkkktkk-",
    "-t-ttt-ttt-tttttktkt-ttttttttm-ttt-",
    "-t-tkkktktk--t-tktktk-kkkk---------",
    "-t-tttttktttttktktktttttktytvtttvt-",
    "-tktkk-kktkkk-kkkt-kkkktkt-ttttttt-",
    "-tkt-tttktkttttt-tkttt-1kt-tttgttt-",
    "-tkkktktk-ktk-ktktkt-t-kkt-ttttttt-",
    "-tttttktttttttkttttt-ttttt-tktttkt-",
    "-----------------------------------",
  ], { u: ["X", "up"], e: ["t", "entry"], g: ["K", "box"], y: ["t", "gate"], v: ["E", "intercom"], 1: ["K", "c1"], 2: ["K", "c2"], 3: ["K", "c3"],
    l: ["k", "l"], m: ["k", "m"] });

  G.maps.dc_vault = {
    name: "Sub-basement", music: "dungeon", tiles: dcVault.tiles, entry: dcVault.at("entry"), markers: {},
    encounters: { rate: 0.04, troops: ["dc_t_reclass", "dc_t_clear", "dc_t_vault", "dc_t_vault2", "dc_t_redlines"], tiles: "t" },
    npcs: [],
    events: [
      act(dcVault.at("box"), "dc_notice_box"),
      step(dcVault.at("gate"), talk("dc_vault_gate", [N("A light hums somewhere ahead. Paper is being shredded by nobody."), ["set", "dc_vault_gate"]]), "!dc_vault_gate"),
      ...dcVault.all("intercom").map((p) => act(p, "dc_intercom")),
      chest("dc_v_c1", dcVault.at("c1"), "A steel cabinet marked FIRST AID / FLOOD. Inside, a trauma kit.", [["give", "trauma_kit", 1]]),
      chest("dc_v_c2", dcVault.at("c2"), "Someone's abandoned research notebook, half full. The other half is yours now.", [["give", "field_notes", 1]]),
      chest("dc_v_c3", dcVault.at("c3"), "A coffee can of quarters for the copy machine. $200, and it weighs about ten pounds.", [["gold", 200]]),
      lore("dc_v_l", dcVault.at("l"), "A shredder bin, emptied years ago. One strip caught in the teeth: '...CONTINUED CLASSIFICATION PEND'."),
      lore("dc_v_m", dcVault.at("m"), "Binders: CLASSIFICATION GUIDE, editions 1 through 14. Edition 14 is thicker than the other thirteen together."),
    ],
    warps: [warp(dcVault.at("up"), "dc_stacks", { x2: 23, y2: 4 })],
  };

  Object.assign(G.scripts, {
    dc_intercom: [
      N("An old intercom to the reading room. You press TALK. It crackles through most of a minute before anybody answers."),
      S("Archivist", "Still alive down there?"),
      S("Orion", "Still alive."),
      S("Archivist", "Good. Doug says sit down for a minute before the steel table."),
      N("You sit on the bottom step with your back against the cold wall and count to sixty. Doug is right about sitting down."),
      ["heal"],
      ["save"],
    ],
    dc_notice_box: [
      ["if", "!dc_redaction_beaten", [
        N("The second box sits on a steel table under a light that hums. As you reach for it, every line on the top page goes black at once."),
        ["battle", "dc_t_redaction", { boss: true, noRun: true }],
        ["set", "dc_redaction_beaten"],
      ]],
      ["if", "has:dc_notices", [N("The steel table. The light still hums.")], [
        N("Forty years of reclassification notices. Each one cites navigation and weapons dependencies. Each one extends the classification. It reads exactly like a cover-up."),
        N("The margins are harder to read. Somebody kept writing in them."),
        ["sfx", "item"], ["give", "dc_notices", 1],
        ["if", "party:nadia", [S("Nadia", "Don't read them down here. My desk. Better light, worse coffee.")]],
        ["objective", "Take the notices to Nadia's desk at the newsroom, south side of the square."],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the newsroom
  const dcNews = build([
    "------------------",
    "-E_E_E_E__p__E_E_-",
    "-________________-",
    "-KK_KK_KK__1K____-",
    "-________________-",
    "-KK_KK_KK__2_____-",
    "-________________-",
    "-p______________p-",
    "--------D---------",
  ], { 1: ["_", "nadia"], 2: ["_", "reporter"] });

  G.maps.dc_newsroom = {
    name: "Shared Newsroom", music: "city", tiles: dcNews.tiles, entry: [8, 7], markers: {},
    npcs: [
      npc("dc_nadia", dcNews.at("nadia"), "nadia", "dc_nadia", { dir: "right", cond: "!party:nadia" }),
      npc("dc_reporter", dcNews.at("reporter"), "man3", talk("dc_reporter", [
        S("Reporter", "I cover the Interior Department. Nobody believes me when I say it's the most interesting beat in town. Ask me about grazing permits. Go on.")])),
    ],
    events: [
      act([12, 3], "dc_nadia", "party:nadia"),
      lore("dc_news_tv", [1, 1], "A wall monitor showing a cable panel. Four people disagreeing about a document none of them has read."),
      lore("dc_news_desk", [13, 1], "Someone's desk: three phones, two chargers, one plant that has given up."),
    ],
    warps: [warp([8, 8], "dc_city", { x2: 16, y2: 12 })],
  };

  Object.assign(G.scripts, {
    dc_federal_shut: [
      N("The federal building's doors are locked. Through the glass, a guard at a desk, reading. The sign: PUBLIC ENTRANCE MON-FRI 7 A.M.-7 P.M. CLOSED FEDERAL HOLIDAYS."),
      ["if", "has:dc_margin_notes&!has:meridian_dataset", [
        ["if", "party:nadia",
          [S("Nadia", "Then he's somewhere with a car. Nobody who reads that much classified paper takes the Metro home. Try the garage.")],
          [N("Across the square, the parking garage still has its lights on. Your rental is in there, and so is anyone who's still working.")]],
        ["objective", "Daniel Cho: the federal building is shut. Try the parking garage on the square, where your car is."],
      ]],
    ],
    dc_daniel_objective: [
      ["if", "has:meridian_dataset", [], [
        ["if", "trusts_institutions",
          [["objective", "Find Daniel Cho: the federal building on the square, or the hotel bar after the poster session."]],
          [["objective", "Find Daniel Cho at the federal building on the square."]]],
      ]],
    ],
    dc_nadia: [
      ["if", "has:meridian_dataset", [
        S("Nadia", "Rome. Photograph everything. Especially the boring parts."),
      ], [["if", "has:dc_margin_notes", [
        S("Nadia", "Cho. Federal building on the square, his floor is above the security desk."),
        ["if", "trusts_institutions", [S("Nadia", "Or the hotel bar. I asked the bartender. Bartenders are the only public records this city keeps.")]],
        ["call", "dc_daniel_objective"],
      ], [["if", "has:dc_notices", [
        S("Nadia", "Forget the typed parts. Everyone who types a classification notice is protecting something, even if it's only themselves. Read the handwriting."),
        N("'Residuals persist.' 'No model accounts.' 'Recommend continued classification pending.'"),
        S("Nadia", "That isn't people hiding an answer. That's people hiding that they don't have one. Documents prove what someone wrote. These people wrote that they were stuck."),
        ["sfx", "item"], ["give", "dc_margin_notes", 1],
        S("Nadia", "The last initials on the chain belong to an analyst named Cho. He still has a desk in this city."),
        ["if", "!party:nadia", [S("Nadia", "I'm coming. I want to see his face when you ask him."), ["join", "nadia"]]],
        ["call", "dc_daniel_objective"],
      ], [
        S("Nadia", "Plate readers, day three. Tell me you found something so I can stop reading procurement law."),
        S("Orion", "MERIDIAN is in the archive. Somewhere."),
        S("Nadia", "Then go get it. Bring me paper. I read paper."),
        ["if", "!party:nadia", [["choice", null, [
          ["Come with me", [S("Nadia", "Fine. Procurement law will still be here."), ["join", "nadia"]]],
          ["Later", [S("Nadia", "I'll be here. Unfortunately.")]],
        ]]]],
      ]]]]]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the federal building
  const dcFed = build([
    "--------------------",
    "-p__E___D___E__p___-",
    "-______1___________-",
    "-_____KKKK_________-",
    "-__________________-",
    "-__E____________2__-",
    "-p________________p-",
    "---------D----------",
  ], { 1: ["_", "guard"], 2: ["_", "visitor"] });

  G.maps.dc_federal = {
    name: "Federal Building", music: "city", tiles: dcFed.tiles, entry: [9, 6], markers: {},
    npcs: [
      npc("dc_guard", dcFed.at("guard"), "guard", "dc_guard"),
      npc("dc_visitor", dcFed.at("visitor"), "woman1", talk("dc_visitor", [
        S("Visitor", "Forty minutes I've been waiting to renew a form that says I'm allowed to wait here.")])),
    ],
    events: [lore("dc_detector", [3, 5], "A metal detector. It beeps at your belt, your keys, and once, for no reason, at nothing.")],
    warps: [
      warp([9, 7], "dc_city", { x2: 7, y2: 12 }),
      warp([8, 1], "dc_federal_floor", { cond: "dc_fed_cleared", locked: "dc_fed_locked" }),
    ],
  };

  const dcFloor = build([
    "------------------------",
    "-E_E_E_E_E_E_E_-_EEE__p-",
    "-______________-___9___-",
    "-K_K_K_K_K_K_K_________-",
    "-______7_______-_______-",
    "-E_E_E_E_E_E_E_-p_____p-",
    "-___8__________---------",
    "-K_K_K_K_K_K_K_________-",
    "-______________________-",
    "-----------D------------",
  ], { 7: ["_", "lunch"], 8: ["_", "analyst"], 9: ["_", "daniel"] });

  G.maps.dc_federal_floor = {
    name: "Federal Office Floor", music: "tense", tiles: dcFloor.tiles, entry: [11, 8], markers: {},
    npcs: [
      npc("dc_daniel_office", dcFloor.at("daniel"), "daniel", "dc_daniel_office"),
      npc("dc_fed_lunch", dcFloor.at("lunch"), "man2", talk("dc_fed_lunch", [
        S("Contractor", "I eat at my desk. If I go downstairs I'll see the protesters, and I'll agree with one of them.")])),
      npc("dc_fed_analyst", dcFloor.at("analyst"), "clerk", talk("dc_fed_analyst", [
        S("Analyst", "Cho? End of the row. The office with the door that's never closed. He says it's a policy. It's a broken hinge.")])),
    ],
    events: [lore("dc_cubicle_plot", [3, 1], "A cubicle wall of printouts. A plot with error bars, labelled STILL THERE (Q3). Taped under it: STILL THERE (Q4).")],
    warps: [warp([11, 9], "dc_federal", { x2: 8, y2: 2 })],
  };

  Object.assign(G.scripts, {
    dc_fed_locked: [S("Guard", "Badge first. Then elevator. It's always been the order.")],
    dc_guard: [
      ["if", "has:meridian_dataset", [S("Guard", "Visitor badge goes in the bin on your way out. Have a nice day.")], [
        ["if", "dc_fed_cleared", [S("Guard", "Elevator's behind me. Eighth floor.")], [
          N("Visitor badge, a metal detector, a guard who has done this nine thousand times."),
          S("Guard", "Who are you here to see?"),
          ["if", "has:dc_margin_notes", [
            S("Orion", "Daniel Cho."),
            S("Guard", "Cho... Eighth floor. He says you can come up. He says he was expecting you, which, between us, he says about everybody."),
            ["set", "dc_fed_cleared"],
          ], [
            S("Orion", "I don't know yet."),
            S("Guard", "Then you're in the right building. Come back when you do."),
          ]],
        ]],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the parking garage
  const dcGarage = build([
    "----------------------------",
    "-Dttttttttttttttttttttttttt-",
    "-tCCtCCtCCt#tCCtCCtCCt#tCCt-",
    "-tttttttttt#tttttttttt#tttt-",
    "-tttttttttttttttttttttttttt-",
    "-tttttttttttttttttttttttttt-",
    "-tCCtCCtCCt#tCCtCCtCCt#tCCt-",
    "-tttttttttt#tttttttttt#tttt-",
    "-tttttttttttttttttttttttttt-",
    "-tttttttttttttttttttttttttt-",
    "-tCCtCCtCCt#tCCtCCtCCt#trCt-",
    "-tttttttttt#tttttttttt#tttt-",
    "-tttttttttttttttttttttttttX-",
    "----------------------------",
  ], { r: ["C", "rental"] });

  G.maps.dc_garage = {
    name: "Parking Garage, Level 3", music: "tense", tiles: dcGarage.tiles, entry: [2, 1], markers: {}, dark: true,
    encounters: { rate: 0.05, troops: ["dc_t_tail", "dc_t_tail2", "dc_t_spin"], tiles: "t" },
    npcs: [],
    events: [
      act(dcGarage.at("rental"), "dc_rental"),
      lore("dc_ramp", [26, 12], "The ramp down to level 2. Your car is on 3. Everyone's car is always on 3."),
    ],
    warps: [warp([1, 1], "dc_city", { x2: 25, y2: 12 })],
  };

  Object.assign(G.scripts, {
    dc_rental: [
      ["if", "has:dc_margin_notes&!has:meridian_dataset", [
        N("Concrete, sodium light, your car. Footsteps that match yours for a few seconds too long."),
        ["choice", null, [
          ["Turn around", [
            N("The footsteps behind you stop when yours do. It's a man in a lanyard, holding his hands where you can see them."),
            S("Daniel", "Daniel Cho. I'm not following you. I'm catching up."),
            ["call", "dc_daniel_core"],
          ]],
          ["Get in the car", [N("You sit in the car with the doors locked for a while. The footsteps don't come back. Not today.")]],
        ]],
      ], [
        N("Your car, on level 3. Somebody has left a flyer for the symposium under the wiper."),
        ["choice", null, [
          ["Drive home to Arden", [["card", "Eight hours west.\nInterstate, ridges, rest stops."], ["warp", "world", "washington"]]],
          ["Not yet", []],
        ]],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- Daniel Cho: three carriers, one scene
  Object.assign(G.scripts, {
    dc_daniel_after: [S("Daniel", "If you find something, don't call me first. Call someone who can check it.")],
    dc_daniel_office: [
      ["if", "has:meridian_dataset", [["call", "dc_daniel_after"]], [
        N("Fluorescent light, and a man at the end of a row of cubicles who has clearly been told you were coming up."),
        ["call", "dc_daniel_core"],
      ]],
    ],
    dc_daniel_bar: [
      N("Club soda, a napkin folded into quarters, a man who picked the seat facing the door."),
      S("Daniel", "Daniel Cho. You've been asking archives for a word I work on. I'd rather you asked me."),
      ["call", "dc_daniel_core"],
    ],
    dc_daniel_core: [
      ["music", "tense"],
      S("Orion", "How long have you known?"),
      S("Daniel", "Known what?"),
      S("Orion", "The clocks. The survey loops that never close. A charter, forty years of notices, a contractor account that looks up my plate."),
      N("Daniel laughs. Not mockingly. Almost exhausted."),
      S("Daniel", "You think we have an answer."),
      ["wait", 900],
      N("Silence."),
      S("Daniel", "That's the part everyone gets wrong. We have measurements we cannot reconcile, and every navigation system on earth leans on the same model. What's classified isn't the truth. It's how little of it we have."),
      ["give", "dc_admission", 1],
      ["choice", null, [
        ["Then what are you protecting?", [
          S("Daniel", "Protecting? The dependency. And my job. And, honestly, the people who'd hear 'the government can't explain its own measurements' and fill the gap with whatever they already believe."),
        ]],
        ["And my plate?", [
          S("Daniel", "Your site is one of a couple of hundred that feed a reference network we watch. When a node logs a step it can't explain, a script pulls that site's shift roster. A contractor with too much access ran the plates on the roster."),
          S("Daniel", "We had your second before you did. You were just the only one who stayed late to argue with it."),
          S("Daniel", "Curiosity and compliance, not persecution. It's legal, which I realize is not the same thing as fine."),
        ]],
        ["I don't believe you.", [
          S("Daniel", "Good. Don't take my word for it. Don't take anybody's. It's the only rule I still trust."),
        ]],
      ]],
      ["if", "party:nadia", [S("Nadia", "For the record, he's the first person in this city who's told me he doesn't know something.")]],
      ["if", "has:tn_darlene_1994", [
        S("Orion", "One more. March second, 1994. 03:17 UTC. A five-millisecond step."),
        N("He writes the date on the inside of his wrist with a ballpoint, like a phone number. He doesn't say anything for a while."),
        S("Daniel", "Where did you get that?"),
        S("Orion", "A woman on nights wrote it down. The tape was reused."),
        S("Daniel", "Then it's a woman's handwriting. I'll look. If I find anything, you won't hear it from me."),
        ["set", "sp_told_1994"],
      ]],
      S("Daniel", "Here. The historical dataset was declassified years ago. Nobody read it. Clock residuals, survey closures, and some very old southern observations somebody flagged and never followed up."),
      ["sfx", "item"], ["give", "meridian_dataset", 1],
      S("Daniel", "If you find something, don't call me first. Call someone who can check it."),
      N("The dataset's oldest entries cite southern voyage logs from the eighteenth century. Copies, with corrections in the margins. The copies are held in Rome."),
      ["act", 4, "Old Stories"],
      ["objective", "Rome. Flights from the airport shuttle stop, southeast corner of the square."],
    ],
  });

  // =====================================================================================================================
  // ACT IV: ROME
  // =====================================================================================================================
  const romeCity = build([
    '#"##########"##########"########"#',   // the four alleys run on out of the square (warps at x 1, 12, 23, 32)
    '#"RRRRRRRRRR"RRRRRRRRRR"RRRRRRRR"#',
    '#"RRRRRRRRRR"RRRRRRRRRR"RRRRRRRR"#',
    '#"#W#W##W#W#"#W#W##W#W#"#W#W#W##"#',
    '#"####D#####"####D#####"###D####"#',
    '#""""""""""""""""""""""""""""""""#',
    '#""tttttttttttttttttttttttttttt""#',
    '#""tttt1ttttttt~~~~tttttttt2ttt""#',
    '#""tttttttttttt~~~~tttttttttttt""#',
    '#""tCtCttttttttttttttttt3ttCtCt""#',
    '#""tttttttttttttttttttttttttttt""#',
    '#"L""""""""""""""""""""""""""""L"#',
    '#"RRRRRRRR"RRRRRR"RRRRRR"""""""""#',
    '#"#W#WW#W#"#W##W#"#W##W#X""""4"""#',
    '#"###D####"##D###"##D###"""""""""#',
    '#"""""""""""""""""""""""""""""Y""#',
    "==================================",
    "==================================",
    "##################################",
  ], { 1: ["t", "tourist"], 2: ["t", "priest"], 3: ["t", "scooter"], 4: ['"', "waiter"] });

  G.maps.rome_city = {
    name: "Rome", music: "old", tiles: romeCity.tiles, entry: [1, 16],
    markers: { church: [6, 5], library: [17, 5], archive: [27, 5], pensione: [5, 15], farmacia: [13, 15], cafe: [20, 15], terrace_foot: [24, 14] },
    npcs: [
      npc("rome_tourist", romeCity.at("tourist"), "woman1", talk("rome_tourist", [
        ["if", "hour>=12", [S("Tourist", "We did the catacombs this morning. Miles of the dead. My feet hurt more than theirs.")],
          [S("Tourist", "We did the catacombs yesterday. Miles of the dead. My feet still hurt more than theirs.")]]]), { cond: "hour>=9&hour<21" }),
      npc("rome_priest", romeCity.at("priest"), "rome_priest", talk("rome_priest", [
        S("Priest", "A friend of Thomas Kline? Everyone in Rome is somebody's friend. Sister Agnese is in the old church, northwest corner.")]), { cond: "hour>=6&hour<21" }),
      npc("rome_scooter", romeCity.at("scooter"), "man2", talk("rome_scooter", [
        S("Man", "Parking? Nobody parks in Rome. We stop. Sometimes for a week.")])),
      npc("rome_waiter", romeCity.at("waiter"), "man1", talk("rome_waiter", [
        S("Waiter", "The stairs beside the cafe go up to the roof terrace. Best view in the quarter. Free, because nobody has worked out how to charge for it."),
        S("Waiter", "Inside, I take coffee orders. Out here, I give directions. Don't confuse the two.")]), { cond: "!ow_cafe_in&hour>=7" }),
    ],
    events: [
      ...[[2, 16], [2, 17]].map((p) => step(p, "rome_arrive", "!rome_arrived")),
      act([30, 15], talk("rome_airport", [N("The taxi rank for the airport. The drivers argue about the route before you've said where you're going."), ["set", "fh_rome"], ["call", "fly_home"]])),
      lore("rome_fountain", [15, 7], "A fountain older than your country. Coins on the bottom from every currency that has ever existed, including two that don't any more."),
    ],
    warps: [
      warp([6, 4], "rome_sacristy"), warp([17, 4], "rome_library"), warp([27, 4], "rome_archive"),
      warp([5, 14], "rome_pensione"), warp([13, 14], "rome_farmacia"), warp([20, 14], "rome_cafe"), warp([24, 13], "rome_terrace"),
      ...[[0, 16], [0, 17], [33, 16], [33, 17]].map((p) => warp(p, "world", { at: "rome" })),
    ],
  };

  Object.assign(G.scripts, {
    rome_arrive: [
      ["card", "Rome."],
      N("Stone the color of bread crust, and traffic that doesn't slow down for any of it. It's {homeTime} in Arden, and your body knows it."),
      ["set", "rome_arrived"],
      ["call", "rome_next"],
    ],
    // Points the objective at whatever is still missing, in any order the player chooses.
    rome_next: [
      ["if", "act>=5", [], [
        ["if", "!has:rome_logs", [["objective", "Rome: request the southern voyage logs at the pontifical library, north side of the piazza."]], [
          ["if", "!has:southern_correction", [["call", "rome_check_status"]], [
            ["if", "!has:rome_sailor_account", [
              ["if", "has:kline_letter",
                [["objective", "Rome: bring Kline's letter to Sister Agnese in the old church, northwest of the piazza."]],
                [["objective", "Rome: Sister Agnese, in the old church northwest of the piazza, keeps a private collection. You'll need Kline's word."]]],
            ], [["objective", "Rome: go up to the roof terrace beside the cafe and call Kline."]]],
          ]],
        ]],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- small interiors
  const romePens = build([
    "------------",
    "-BnB___1__p-",
    "-_____KKK__-",
    "-__________-",
    "-n________p-",
    "-__________-",
    "-----D------",
  ], { 1: ["_", "clerk"] });   // two beds either side of a nightstand; the phone sits on a little table (n) by the door
  G.maps.rome_pensione = {
    name: "Pensione", music: "old", tiles: romePens.tiles, entry: [5, 5], markers: {},
    npcs: [npc("rome_pens_clerk", romePens.at("clerk"), "woman2", talk("rome_pens_clerk", [
      S("Signora", "Seventy for the night. Breakfast is bread and an opinion about the government."), ["inn", 70]]))],
    events: [act([1, 4], talk("rome_pens_phone", [N("A rotary phone on a doily. It has outlived three owners."), ["save"]]))],
    warps: [warp([5, 6], "rome_city", { x2: 5, y2: 15 })],
    props: [{ x: 1, y: 4, t: "rotary" }, { x: 7, y: 0, t: "keyrack" }, { x: 6, y: 2, t: "deskbell" }],
  };

  const romeCafe = build([
    "------------",
    "-p__1_____p-",
    "-_KKKKK____-",
    "-________2_-",
    "-_j__j__j__-",
    "-__________-",
    "-----D------",
  ], { 1: ["_", "barista"], 2: ["_", "regular"] });   // little tables, not pews; the machine and the pastry case are props
  G.maps.rome_cafe = {
    name: "Cafe", music: "old", tiles: romeCafe.tiles, entry: [5, 5], markers: {},
    npcs: [
      npc("rome_barista", romeCafe.at("barista"), "man3", talk("rome_barista", [S("Barista", "Standing is cheaper than sitting. Sitting is cheaper than complaining."), ["shop", "rome_cafe"]])),
      npc("rome_regular", romeCafe.at("regular"), "woman3", talk("rome_regular", [
        S("Regular", "Forty years I've stood at this bar. My knees are Roman now.")])),
    ],
    events: [],
    warps: [warp([5, 6], "rome_city", { x2: 20, y2: 15 })],
    props: [{ x: 3, y: 2, t: "espresso" }, { x: 5, y: 2, t: "pastrycase" }, { x: 6, y: 2, t: "pastrycase" }, { x: 2, y: 4, t: "coffee" }, { x: 8, y: 4, t: "cup" }],
  };

  const romeFarm = build([
    "----------",
    "-kk_1_kkk-",
    "-ttKKKttt-",
    "-tttttttt-",
    "-pttttttp-",
    "----D-----",
  ], { 1: ["_", "pharmacist"] });   // white tile; the shelves of remedies and the green cross are props
  G.maps.rome_farmacia = {
    name: "Farmacia", music: "old", tiles: romeFarm.tiles, entry: [4, 4], markers: {},
    npcs: [npc("rome_pharmacist", romeFarm.at("pharmacist"), "scientist", talk("rome_pharmacist", [
      S("Pharmacist", "For the feet, for the stomach, for the jet lag. The jet lag nobody can fix. Go to bed at the wrong time like everyone else."), ["shop", "rome_farmacia"]]))],
    events: [],
    warps: [warp([4, 5], "rome_city", { x2: 13, y2: 15 })],
    props: [{ x: 1, y: 1, t: "medshelf" }, { x: 2, y: 1, t: "medshelf" }, { x: 6, y: 1, t: "medshelf" }, { x: 7, y: 1, t: "medshelf" }, { x: 8, y: 1, t: "medshelf" },
      { x: 4, y: 0, t: "greencross" }, { x: 5, y: 2, t: "register" }],
  };

  // ---------------------------------------------------------------------------------------------- the pontifical library
  const romeLib = build([
    "--------------------",
    "-kkkkkkkk__kkkkkkkk-",
    "-________1_________-",
    "-_______KKK________-",
    "-__________________-",
    "-E_KK_KK__KK_KK_2_E-",
    "-___i______________-",
    "-_KK_KK_3KK_KK_____-",
    "-p________________p-",
    "---------D----------",
  ], { 1: ["_", "librarian"], 2: ["_", "seminarian"], 3: ["_", "scholar"] });
  G.maps.rome_library = {
    name: "Pontifical University Library", music: "old", tiles: romeLib.tiles, entry: [9, 8], markers: {},
    npcs: [
      npc("rome_librarian", romeLib.at("librarian"), "rome_librarian", "rome_librarian"),
      npc("rome_seminarian", romeLib.at("seminarian"), "clerk", talk("rome_seminarian", [
        S("Seminarian", "Everyone thinks there are secret books. The secret books are boring. The interesting ones are just misfiled.")])),
      npc("rome_scholar", romeLib.at("scholar"), "martin", talk("rome_scholar", [
        S("Scholar", "Nineteen years correcting the same manuscript. Most of my corrections are now corrections of my corrections.")])),
    ],
    events: [
      lore("rome_lib_glass", [4, 6], "Under a glass panel in the floor: a Roman floor, two metres down. A mosaic dog waits by a door that isn't there any more."),
      lore("rome_lib_cat_a", [1, 5], "The card catalogue. Someone has typed SEE ALSO on a card and then not said what to see."),
      lore("rome_lib_cat_b", [18, 5], "The card catalogue, continued. A drawer labelled MISCELLANEA, VARIOUS, OTHER."),
    ],
    warps: [warp([9, 9], "rome_city", { x2: 17, y2: 5 })],
  };

  Object.assign(G.scripts, {
    rome_librarian: [
      ["if", "has:rome_logs", [S("Librarian", "The second copy is at the state archive across the piazza. Theirs is the better copy. I will deny saying that.")], [
        N("A reading room above a floor that was a floor two thousand years ago. Scooters outside. Silence inside."),
        S("Librarian", "Catalogue, request, wait. In that order. What are you requesting?"),
        ["choice", null, [
          ["Southern voyage logs. Eighteenth century.", [
            S("Librarian", "Copies, then. The originals went down with a ship or up in a fire, depending on who tells it."),
            ["card", "Forty minutes later."],
            N("The volume arrives on a foam cushion: a copy of a southern voyage log, with later scholars' corrections in the margins. Three of them."),
            ["sfx", "item"], ["give", "rome_logs", 1],
            S("Librarian", "There is a second copy at the state archive. If you want to know whether a correction is a correction, you need both."),
            ["call", "rome_next"],
          ]],
          ["Just looking", [S("Librarian", "Then look quietly.")]],
        ]],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the state archive and its stacks
  const romeArch = build([
    "--------------------",
    "-kkkkkkkkkkkkkkk_X_-",
    "-___1______________-",
    "-__KKK_____________-",
    "-__________________-",
    "-_KK_KK_KK_KK__2___-",
    "-__________________-",
    "-E_KK_KK_KK_KK_____-",
    "-p________________p-",
    "---------D----------",
  ], { 1: ["_", "archivist"], 2: ["_", "reader"] });
  G.maps.rome_archive = {
    name: "State Archive Reading Room", music: "old", tiles: romeArch.tiles, entry: [9, 8], markers: {},
    npcs: [
      npc("rome_archivist", romeArch.at("archivist"), "woman2", "rome_archivist"),
      npc("rome_arch_reader", romeArch.at("reader"), "man1", talk("rome_arch_reader", [
        S("Reader", "Tax rolls, 1740s. My family owed four lire to the church for three generations and never paid. I'm very proud.")])),
    ],
    events: [lore("rome_magnifiers", [1, 7], "A drawer of magnifying glasses, each labelled with the name of someone who died before returning it.")],
    warps: [
      warp([9, 9], "rome_city", { x2: 27, y2: 5 }),
      warp([17, 1], "rome_undercroft", { cond: "has:rome_logs", locked: "rome_archive_locked" }),
    ],
  };

  Object.assign(G.scripts, {
    rome_archive_locked: [S("Archivist", "Downstairs is for people with a request. Bring me a copy of something first. The library across the piazza.")],
    rome_archivist: [
      ["if", "has:southern_correction", [S("Archivist", "You came up with a face. People usually come up with a headache.")], [
        ["if", "has:rome_logs",
          [S("Archivist", "You have the library's copy? Then you want ours. Downstairs, with the rest of the eighteenth century. Clean hands. No gloves; gloves tear paper.")],
          [S("Archivist", "You need to know what you're looking for before you come in. Most people don't. Most people are looking for a feeling.")]],
      ]],
    ],
  });

  const romeUnder = build([
    "#######################################",
    "#uttttttttstttttttttkttttttt#ttttt#ttt#",
    "#tet####kt##kk###k###t###t#tkt#t###t#s#",
    "#ottttttkttttttttt#tstttkt#t#t#ttttt#t#",
    "##k#k#kt###kk#k#kt#t#k###t#tkkkk#kktkt#",
    "#ttttttt#tstttttktttttkttt#ttttttt#tkt#",
    "#t#######s###k#t###k###t####kkk##t#tkt#",
    "#tttkttttsttkttttstttt#tttttst#mkt#t#t#",
    "##kt#kktk#kt#####kk##t#tk##t#t#t#tktkt#",
    "#t#tttkt#ttt#sttttktttktkttt#ttt#tktkt#",
    "#t##ktkt#tkkksk##tkskk#t#t#k##kt#t###t#",
    "#tkttt#tkttttttt#t#sttkt#ttt#dtt#ttttt#",
    "#t#t#k#t##k#k##k#t###tkt##kt#k####k##t#",
    "#tttkttt#ttttttttt#t#t#stt#ttt#tttkttt#",
    "#tk###kk#t###k##kkkt#t#tktkk#tkt#t#tk##",
    "#ttttttttt#ttttt#tttkt#tkstt#t#tkt#ttt#",
    "#kk##kk###ktkk#t#t#tkt#####tkt#t#tktkt#",
    "#ttttl#ttttt#1#tttkt#tttkttt#t#tkttt#t#",
    "#tkt#k#tkk###t#k###tk##t#s###t#y#######",
    "#t#ttttt#attttttktttttks#t#ttt#ttttttw#",
    "#t###kkk#k#k#t#kkt#kkk#t#tk##t#ttttttt#",
    "#ttttttt#ttt#ttt#ttttt#tttkttt#thtgtjt#",
    "#k###k#tktkt###t#####t#####t#k#ttttttt#",
    "#3tttttttt#tttsttts2kttttttttt#tPtttPt#",
    "#######################################",
  ], { u: ["X", "up"], e: ["t", "entry"], g: ["K", "carrel_c"], a: ["K", "carrel_a"], d: ["K", "carrel_b"], y: ["t", "gate"],
    h: ["e", "tap"], j: ["A", "stone"], w: ["X", "shortcut"], 1: ["K", "c1"], 2: ["K", "c2"], 3: ["K", "c3"], l: ["k", "l"], m: ["k", "m"], o: ["t", "conservator"] });

  G.maps.rome_undercroft = {
    name: "Archive Stacks, Lower Level", music: "dungeon", tiles: romeUnder.tiles, entry: romeUnder.at("entry"), markers: {},
    encounters: { rate: 0.04, troops: ["rome_t_marg", "rome_t_lac", "rome_t_gloss", "rome_t_relic", "rome_t_cert", "rome_t_three"], tiles: "ts" },
    npcs: [npc("rome_conservator", romeUnder.at("conservator"), "rome_conservator", talk("rome_conservator", [
      S("Conservator", "I fix the paper, not the words. If a scribe got it wrong in 1780, I make sure it stays wrong for another three hundred years."),
      S("Conservator", "The second copy is laid out in three carrels with lamps, one correction each. One in the southwest stacks. One on the east side. The last in the old room, past the Roman wall, far southeast."),
      S("Conservator", "There's a service stair in the old room that comes straight back up to the reading room. Nobody uses it but me. Now you."),
      ["call", "rome_next"]]), { dir: "right" })],
    events: [
      act(romeUnder.at("carrel_a"), "rome_check_a"),
      act(romeUnder.at("carrel_b"), "rome_check_b"),
      act(romeUnder.at("carrel_c"), "rome_check_c"),
      step(romeUnder.at("gate"), talk("rome_gate", [N("The stacks open into an older room. The floor here was laid by people who had never heard of latitude."), ["set", "rome_gate"]]), "!rome_gate"),
      act(romeUnder.at("tap"), talk("rome_tap", [N("A tap set into the old wall: lead pipe, replaced with copper sometime last century. The water is cold and tastes like stone."), ["heal"]])),
      act(romeUnder.at("stone"), talk("rome_stone", [N("A broken altar stone, now a reading desk. Someone has left a phone charger on it."), ["save"]])),
      chest("rome_u_c1", romeUnder.at("c1"), "A conservator's cart. A trauma kit, filed under T.", [["give", "trauma_kit", 1]]),
      chest("rome_u_c2", romeUnder.at("c2"), "A staff thermos and three espresso pods nobody will miss until Monday.", [["give", "rome_espresso", 3]]),
      chest("rome_u_c3", romeUnder.at("c3"), "A box of uncollected copying fees, in lire, euro, and one dollar. Worth $260 to someone.", [["gold", 260]]),
      lore("rome_u_l", romeUnder.at("l"), "A crate of glass lantern slides: the southern sky, photographed in 1911, labelled in three languages. One label just says 'stars'."),
      lore("rome_u_m", romeUnder.at("m"), "A section of Roman wall with a steel shelf bolted into it. On the shelf, a binder on structural safety."),
    ],
    warps: [warp(romeUnder.at("up"), "rome_archive", { x2: 17, y2: 2 }), warp(romeUnder.at("shortcut"), "rome_archive", { x2: 17, y2: 2 })],
  };

  Object.assign(G.scripts, {
    // Where the three lamp-lit carrels are: A southwest stacks (9,19), B east side (29,11), C the old room (34,21).
    rome_check_status: [
      ["if", "rome_check_a&rome_check_b",
        [["objective", "Rome: two ordinary errors. The third correction is in the old room, past the Roman wall, far southeast of the stacks."]],
        [["if", "rome_check_a",
          [["objective", "Rome: one ordinary error. The next carrel is on the east side of the archive stacks."]],
          [["if", "rome_check_b",
            [["objective", "Rome: one ordinary error. The next carrel is in the southwest of the archive stacks."]],
            [["objective", "Rome: the state archive's stacks (northeast of the piazza). Three lamp-lit carrels: southwest, east side, and the old room far southeast."]]]]]]],
    ],
    rome_check_a: [
      ["if", "rome_check_a", [N("First correction: a 7 read as a 1. Ordinary.")], [
        N("A carrel with a lamp, the second copy open beside the first. The first correction in the margin changes a latitude."),
        N("As you lean in, the digits start to swap places."),
        ["battle", "rome_t_seven", { noRun: true }],
        N("First correction: a copyist read a 7 as a 1. The second copy has the 7. Ordinary."),
        ["if", "party:nadia", [S("Nadia", "A seven read as a one. I ran a correction once over less.")]],
        ["set", "rome_check_a"],
        ["call", "rome_check_status"],
      ]],
    ],
    rome_check_b: [
      ["if", "rome_check_b", [N("Second correction: a ship's day confused with a calendar day. Ordinary.")], [
        N("A second carrel. The second correction moves an observation by one day."),
        N("Ship's days started at noon. Calendar days didn't. The page seems to know you know that, and it doesn't like it."),
        ["battle", "rome_t_shipday", { noRun: true }],
        N("Second correction: a ship's day confused with a calendar day. Ordinary."),
        ["set", "rome_check_b"],
        ["call", "rome_check_status"],
      ]],
    ],
    rome_check_c: [
      ["if", "has:southern_correction", [N("The third correction. It's still there. It's going to stay there.")], [
        ["if", "rome_check_a&rome_check_b", [
          N("The last carrel. The third correction, laid against the second copy and the observer's own description of his instrument and method."),
          N("Every instinct says it's another copying error. The page agrees, loudly."),
          ["battle", "rome_t_copyerr", { boss: true, noRun: true }],
          N("The third correction survives. Both copies agree. The observer's instrument, method and stated latitude agree."),
          N("The number in the margin is what a careful person wrote when the sky did not do what the tables said."),
          N("One out of three. It is in MERIDIAN's dataset too. Flagged. Never followed."),
          ["sfx", "item"], ["give", "southern_correction", 1],
          ["if", "party:elise", [S("Elise", "Photograph every page. Both copies. Including the ones that agree with us.")]],
          ["call", "rome_next"],
        ], [
          N("A careful number in a careful hand. Most corrections are copying errors."),
          N("Rule out the other two carrels first."),
        ]],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the old church: Sister Agnese
  const romeChurch = build([
    "----------------",
    "-kkk___A____kkk-",
    "-______1_______-",
    "-tttttttttttttt-",
    "-tPPPttttttPPPt-",
    "-tttttttttttttt-",
    "-tPPPttttttPPPt-",
    "-pttt2ttttttttp-",
    "-tttttttttttttt-",
    "-------D--------",
  ], { 1: ["_", "agnese"], 2: ["t", "sacristan"] });
  G.maps.rome_sacristy = {
    name: "The Old Church", music: "church", tiles: romeChurch.tiles, entry: [7, 8], markers: {},
    npcs: [
      npc("rome_agnese", romeChurch.at("agnese"), "agnese", "rome_agnese", { cond: "!ow_agnese_wr" }),
      npc("rome_sacristan", romeChurch.at("sacristan"), "woman3", talk("rome_sacristan", [
        S("Sacristan", "The church is from the fourth century. The roof is from the nineteenth. The leak is from last Tuesday.")])),
    ],
    events: [lore("rome_altar", [7, 1], "The altar. Older than anything in Arden by about sixteen hundred years. Someone has replaced the candles with electric ones and feels bad about it.")],
    warps: [warp([7, 9], "rome_city", { x2: 6, y2: 5 })],
  };

  Object.assign(G.scripts, {
    rome_agnese: [
      // T0: Arden's real part of the day, six hours behind Rome
      ["if", "has:rome_sailor_account", [["if", "night", [S("Agnese", "Go up somewhere high tonight and call Thomas. It's {homeSlot} in Ohio. He'll pretend you interrupted something.")],
        [S("Agnese", "Go up somewhere high and call Thomas. It's {homeSlot} in Ohio. He'll pretend you interrupted something.")]]], [
        ["if", "has:kline_letter", [["call", "rome_agnese_scene"]], [
          S("Agnese", "I'm sorry. The collection is private. The diocese is particular about who reads what."),
          ["choice", null, [
            ["Father Kline in Arden can vouch for me.", [
              S("Agnese", "Thomas? Then let Thomas say so. Call him. I'll wait. Waiting is most of the job."),
              ["call", "kline_phone"],
              ["if", "has:kline_letter", [
                ["sfx", "phone"],
                ["if", "apologized_kline",
                  [S("Agnese", "There. The fax in the back is making the noise it makes when Thomas writes. He says you apologized. He says people mostly don't.")],
                  [S("Agnese", "There. The fax in the back is making the noise it makes when Thomas writes. Two pages. He never could stop at one.")]],
                ["call", "rome_agnese_scene"],
              ], [S("Agnese", "No letter. Then not today. The door is open when he changes his mind. Or when you change it for him.")]],
            ]],
            ["I'll come back.", []],
          ]],
        ]],
      ]],
    ],
    rome_agnese_scene: [
      S("Agnese", "Thomas writes that you measure things. Good. Then measure this carefully."),
      N("She unlocks a cabinet that isn't in any catalogue and sets a bound copy on the table between you."),
      S("Agnese", "A sailor's testimony, copied by a monk who believed every word. Far south, a white wall that did not come nearer for three days, and beyond it the sky 'bent down to the sea'. The monk called it the edge of creation. The sailor only said he was cold."),
      ["sfx", "item"], ["give", "rome_sailor_account", 1],
      ["choice", null, [
        ["Which part do you believe?", [S("Agnese", "That he was cold. Everything after that is the monk.")]],
        ["Could he have seen something real?", [S("Agnese", "He could have seen a great many things. He was a sailor. The monk had only ever seen a library.")]],
      ]],
      ["call", "rome_next"],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the terrace: end of Act IV
  const romeTerr = build([
    'RRRRRRR"RRRRRRRRRR',
    'RRRRRRR"RRRRRRRRRR',
    "RRffffffffffffffRR",
    "RRf____________fRR",
    "RRf_p________p_fRR",
    "RRf____________fRR",
    "RRf__b______b__fRR",
    "RRf_____e______fRR",
    "RRfffffffXffffffRR",
    '"""L""""""""""L"""',
    'RRRRR"RRRRRR"RRRRR',
    'RRRRR"RRRRRR"RRRRR',
    'RRRRR"RRRRRR"RRRRR',
    'RRRRR"RRRRRR"RRRRR',
  ], { e: ["_", "entry"] });
  G.maps.rome_terrace = {
    name: "Roof Terrace", music: "old", tiles: romeTerr.tiles, entry: romeTerr.at("entry"), markers: {},   // T0: real sky over Rome (was dark: true)
    npcs: [],
    events: actRow(2, 3, 14, "rome_terrace_call"),
    warps: [warp([9, 8], "rome_city", { x2: 24, y2: 14 })],
  };

  Object.assign(G.scripts, {
    rome_terrace_call: [
      // T0: the real sky and moon over Rome; Arden's real time for the call (the call itself is unchanged)
      ["if", "act>=5", [["if", "night&moon:up", [N("The roofs of Rome, the moon, a city loud underneath you. Nothing to add.")], [N("The roofs of Rome, a city loud underneath you. Nothing to add.")]]], [
        ["if", "has:southern_correction&has:rome_sailor_account", [
          ["if", "night&moon:up", [N("Night. The same moon you would see from Arden six hours from now. It's {homeTime} there. You call Kline.")], [
            ["if", "night", [N("Night over Rome. It's {homeTime} in Arden. You call Kline.")], [
              ["if", "sun:dusk,dawn", [N("Rome in the half-light, roofs to the horizon. It's {homeTime} in Arden. You call Kline.")],
                [N("Rome in daylight, roofs to the horizon, every one of them a different age. It's {homeTime} in Arden. You call Kline.")]],
            ]],
          ]],
          ["sfx", "phone"],
          S("Orion", "Two of the three corrections were copying errors. The third survives both copies and the observer's own method. And Sister Agnese has a sailor who saw a white wall that didn't come nearer for three days."),
          S("Kline", "And a monk who called it the edge of creation."),
          S("Orion", "Yes."),
          S("Kline", "Suppose someone saw something real. That doesn't mean everything they believed about it was real. Keep those two things in separate hands, Orion. Most people can't."),
          ["choice", null, [
            ["Which hand is the sailor in?", [S("Kline", "The one that's cold. Keep that one. The rest belongs to the monk.")]],
            ["Hang up", [N("You stand there a while. The city goes on underneath you, two thousand years deep.")]],
          ]],
          ["wait", 900],
          ["quiet", true], ["learn", "orion", "rome_separate_hands"], ["quiet", false],
          N("When you lower the phone there are two missed calls from Leah, nine minutes apart. No voicemail. Leah always leaves a voicemail."),
          ["act", 5, "The Wrong God"],
          ["objective", "Go home to Arden."],
        ], [
          N("The roofs of Rome. Satellite dishes bolted to walls older than most countries. You'll call Kline when you have something worth telling him."),
          ["call", "rome_next"],
        ]],
      ]],
    ],
  });

  // =====================================================================================================================
  // ACT IV (optional): THE LEVANT
  // =====================================================================================================================
  const levSite = build([
    "#:############################",   // the lane up to Rania's (warp 1,1) and the track down to the hill (warp 28,12)
    "#:sssRRRRRRssssssssRRRRRRRsss#",
    "#ssssRRRRRRssss1sssRRRRRRRsss#",
    "#ssss##D###ssssssss#W#D#W#sss#",
    "#ssssssssssssssssssssssssssss#",
    "#ss#a#sssssssss2sssssss#a#sss#",
    "#ssss4sssssssssssssss5sssssss#",
    "#sssKKKssss3ssssssssKKKssssYs#",
    "#ssssssssssssssssssssssssssss#",
    "::::::::::::::::::::::::::::::",
    "::::::::::::::::::::::::::::::",
    "#ssssssssssssssssssssssssssss#",
    "#sss^^^ssssssss6sssssss^^^s:s#",
    "############################:#",
  ], { 1: ["s", "historian"], 2: ["s", "guide"], 3: ["s", "customer"], 4: ["s", "spices"], 5: ["s", "coffee"], 6: ["s", "shepherd"] });

  G.maps.lev_site = {
    name: "The Eastern Archive Town", music: "old", tiles: levSite.tiles, entry: [1, 9], markers: { archive: [7, 4] },
    npcs: [
      npc("lev_historian", levSite.at("historian"), "lev_local", talk("lev_historian", [
        S("Historian", "Everyone who conquered this town wrote down that they were the first. The archive keeps all of their claims, side by side. It is very funny if you read the dates.")]), { cond: "hour>=8&hour<18" }),
      npc("lev_guide", levSite.at("guide"), "man2", talk("lev_guide", [
        S("Guide", "These columns were a temple, then a church, then a mosque, then a stable, then a temple again for a film crew. The stones don't mind.")]), { cond: "hour>=8&hour<19" }),
      npc("lev_customer", levSite.at("customer"), "woman2", talk("lev_customer", [
        ["if", "season:summer|weather:heat", [S("Customer", "Don't come at two. At two the shutters are down and the only thing open is the heat.")],
          [S("Customer", "Don't come at two. At two the shutters are down and everybody's at lunch, including me.")]]]), { cond: "hour>=7&hour<22" }),
      npc("lev_spices", levSite.at("spices"), "lev_local", talk("lev_spices", [
        S("Merchant", "Sumac, za'atar, dried lime. No, smell it properly. Now you'll remember this street.")]), { cond: "hour>=8&hour<22" }),
      npc("lev_coffee", levSite.at("coffee"), "lev_keeper", talk("lev_coffee", [
        ["if", "season:summer|weather:heat", [S("Coffee seller", "Cardamom coffee, bandages, salt tablets. In this heat you'll want all three by noon.")],
          [S("Coffee seller", "Cardamom coffee, bandages, salt tablets. Out at the dig you'll want all three by noon.")]], ["shop", "lev_market"]]), { cond: "hour>=6" }),
      npc("lev_shepherd", levSite.at("shepherd"), "preacher", talk("lev_shepherd", [
        S("Shepherd", "My grandfather said the end of the world was far to the south. My grandmother said it was the next village. She was right more often.")])),
      npc("lev_keeper_inn", [22, 3], "lev_keeper", talk("lev_keeper_inn", [
        S("Guesthouse", "A room, a fan, a view of the market. Fifty."), ["inn", 50],
        ["choice", null, [["Write in the guest book (save)", [["save"]]], ["Not now", []]]]])),
    ],
    events: [
      ...[[2, 9], [2, 10]].map((p) => step(p, "lev_arrive", "!lev_arrived")),
      act([27, 7], talk("lev_airport", [N("A minibus to the airport, leaving when it is full, which is a philosophy as much as a timetable."), ["set", "fh_lev"], ["call", "fly_home"]])),
      lore("lev_column_a", [4, 5], "A column fragment with three alphabets carved into it, none of them finished."),
      lore("lev_column_b", [24, 5], "A capital from a temple, reused as a step, reused as a doorstop, now behind a rope with a sign."),
    ],
    warps: [
      warp([7, 3], "lev_archive"),
      ...[[0, 9], [0, 10], [29, 9], [29, 10]].map((p) => warp(p, "world", { at: "levant" })),
    ],
  };

  Object.assign(G.scripts, {
    lev_arrive: [
      ["card", "East."],
      // T0: the market at the real hour and season
      ["if", "night", [N("A market on a Roman street, shuttered for the night, on top of something nobody has finished digging up. One café at the corner still has its lights on and its television going.")], [
        ["if", "season:summer|weather:heat", [N("Heat comes up off the stones like an opened oven. A market on a Roman street, on top of something nobody has finished digging up. Somebody has run a hose along the gutter, and the water is gone before the corner.")], [
          ["if", "season:winter", [N("A cold wind comes down the street and the stones are wet. A market on a Roman street, on top of something nobody has finished digging up. Somebody is selling hot sahlab from a cart.")],
            [N("The sun comes up off the stones. A market on a Roman street, on top of something nobody has finished digging up. Somebody has run a hose along the gutter, and the water is gone before the corner.")]],
        ]],
      ]],
      ["set", "lev_arrived"],
      ["if", "has:lev_older_account", [], [["objective", "The archive by the north wall keeps older travel accounts, if you know what to ask for."]]],
    ],
  });

  const levArch = build([
    "###########################",
    "#utt#tttttttttttsttt#stt#g#",
    "#tetk#kk#####tktk##s#t#t#s#",
    "#tkttt#ttttt#t#t#1#t#t#t#t#",
    "#s###t#t#k#tkk#t#t#s#tkt#t#",
    "#t#ttt#s#t#ttttt#tttkt#tkt#",
    "#t#t###t#s######ktk##t#t#t#",
    "#ststttt#ttstttt#ttstt#t#t#",
    "#t##kk###t#k###k##k####t#t#",
    "#ttttttt#ttttttttttttl#t#t#",
    "#t#t#####t#####t#t#t###t#t#",
    "#t#ttt#tttktts#tstkttt#ttt#",
    "#t#t#t#t###k#tk##k###t#t#t#",
    "#t#t#tttttttts#ttttttttt#t#",
    "#tkt#tkt###t#t##kt#t###t#t#",
    "#ttt#tttttttkttstt#tt2#ttt#",
    "###########################",
  ], { u: ["X", "up"], e: ["t", "entry"], g: ["K", "account"], 1: ["K", "c1"], 2: ["K", "c2"], l: ["k", "l"] });

  G.maps.lev_archive = {
    name: "The Eastern Archive", music: "dungeon", tiles: levArch.tiles, entry: levArch.at("entry"), markers: {},
    encounters: { rate: 0.08, troops: ["lev_t_pal", "lev_t_mir", "lev_t_bazaar", "lev_t_mixed"], tiles: "ts" },
    npcs: [],
    events: [
      act(levArch.at("account"), "lev_account"),
      chest("lev_a_c1", levArch.at("c1"), "A wooden chest of supplies left by a survey team in another decade. Two trauma kits, still good.", [["give", "trauma_kit", 2]]),
      chest("lev_a_c2", levArch.at("c2"), "A tin of cardamom coffee and a note in two alphabets. You can read one of them: PUT THE LID BACK ON.", [["give", "lev_cardamom", 2]]),
      lore("lev_a_l", levArch.at("l"), "A caravan ledger. Each entry ends with the number of camels that came back."),
    ],
    warps: [warp(levArch.at("up"), "lev_site", { x2: 7, y2: 4 })],
  };

  Object.assign(G.scripts, {
    lev_account: [
      ["if", "has:lev_older_account", [N("The shelf where the account was. The archivist will put it back. Eventually.")], [
        ["if", "has:rome_logs", [
          N("A shelf of travel accounts in four languages. With the southern logs in your bag, you know which one to ask for."),
          N("As you open it, the words start trading places with other words."),
          ["battle", "lev_t_translation", { noRun: true }],
          N("Another reading room, another tradition, the same kind of margin. Travellers to the southern edge turned back 'where the heavens are set down'."),
          N("Just as unverifiable."),
          ["sfx", "item"], ["give", "lev_older_account", 1],
          ["if", "party:elise", [S("Elise", "Independent in language and age. Also independent of any instrument. Write it down and don't build anything on it.")]],
          ["learn", "orion", "lev_older_layers"],
          ["call", "rome_next"],
        ], [N("A shelf of travel accounts in four languages. Without knowing which one you want, they are just books. The logs in Rome would tell you what to ask for.")]],
      ]],
    ],
  });

  // =====================================================================================================================
  // ACT VII: SOUTH
  // =====================================================================================================================
  const port = build([
    "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
    '^"RRRRRR"RRRRRRRR"EE"RRRRRR""^',
    '^"#W#D##"#W##D#W#""""##D#W#""^',
    '^""""""""""""""""""""""""""""^',
    '^"1"""""""""E""""""""""2"""""^',
    "=e==========================Y^",
    "=============================^",
    '^""""""""""""""""""""""""""""^',
    '^""""""""""""""""""""""""""""^',
    '^"""""""""""""""""""3""""""""^',
    "~~~~~~_~~~~~~~~~~~~_~~~~~~~~~~",
    "~~~~~~_~~~~~~~~####_#####~~~~~",
    "~~~~~~~~~~~~~~~#____4___#~~~~~",
    "~~~~~~~~~~~~~~~##########~~~~~",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  ], { e: ["=", "entry"], 1: ['"', "glaciologist"], 2: ['"', "crane"], 3: ['"', "halvorsen"], 4: ["_", "deckhand"] });

  G.maps.south_port = {
    name: "The Port", music: "town", tiles: port.tiles, entry: port.at("entry"), markers: {},
    npcs: [
      npc("south_halvorsen_port", port.at("halvorsen"), "south_halvorsen", "south_halvorsen_port"),
      npc("south_glaciologist", port.at("glaciologist"), "crew", talk("south_glaciologist", [
        ["if", "wf_winter", [S("Glaciologist", "Third season. I'm waiting on October like everybody else. I come down and look at her anyway.")], [S("Glaciologist", "Third season. My first one I took four thousand photos. Now I mostly just stand here and look.")]]])),
      npc("south_crane", port.at("crane"), "man2", talk("south_crane", [
        ["if", "wf_winter", [S("Crane operator", "In winter it's fishing boats, and a pallet for the airfield now and then. The piano went down in March. Don't ask about the piano.")],
          [S("Crane operator", "Fuel drums, food, a snowmobile, a piano. Don't ask about the piano.")]]])),
      npc("south_deckhand", port.at("deckhand"), "crew", talk("south_deckhand", [
        // W1: April to September the ship is laid up and the crossing is a flight (64_winter.js, wf_winter)
        ["if", "wf_winter", [S("Deckhand", "She's in refit till October. I'm the watch. If you want south this month, you want the airfield.")],
          [S("Deckhand", "Bags below. There are sick bags in every corridor. Use them. Nobody here is proud.")]]])),
      npc("south_bunkhouse", [5, 2], "woman2", talk("south_bunkhouse", [
        S("Bunkhouse", "Eighty a night, towel extra, the radiator works when it wants to."), ["inn", 80]])),
      npc("south_outfitter", [13, 2], "man3", talk("south_outfitter", [
        S("Outfitter", "Everything for the ice that the ice will still find a way around."), ["shop", "south_outfitter"]])),
      npc("south_customs", [23, 2], "clerk", talk("south_customs", [
        ["if", "wf_winter", [S("Harbour master", "Nothing goes south off this quay till October. In winter the planes go when the station says the weather will hold. The station is Halvorsen.")],
          [S("Harbour master", "Ship goes on the tide or it doesn't go. Everything else down here is negotiable. Including the tide, if you ask Halvorsen.")]]])),
    ],
    events: [
      // The flight lands you on the entry tile (1,5); the arrival fires there on landing, and on the road behind it.
      ...[[1, 5], [1, 6], [2, 5], [2, 6]].map((p) => step(p, "south_port_arrive", "!south_arrived")),
      act([18, 1], "south_satlink"), act([19, 1], "south_satlink"),
      // T0: the board reads the port's real weather (E2 tokens); the moon line is the story's, as Halvorsen's report has it
      lore("south_weather_board", [12, 4], "WEATHER: {tempC}, {wind}, {sky}. Moon: {moonPhase}. This board updates every ten minutes."),
      act([28, 5], talk("south_airport", [N("The airport road. One runway, one windsock, flights when the wind allows."), ["set", "fh_port"], ["call", "fly_home"]])),
    ],
    warps: [...[[0, 5], [0, 6]].map((p) => warp(p, "world", { at: "port" }))],
  };

  Object.assign(G.scripts, {
    south_port_arrive: [
      ["card", "The port."],
      N("Cargo nets, a weather board, satellite internet in a shipping container. People, machines, reports."),
      // W1: the crossing's season is fixed on arrival (wf_w = winter flight, wf_s = the ship; 64_winter.js)
      ["if", "wf_winter", [["set", "wf_w"], N("At the quay the ice ship is laid up for the winter: a tarp over the A-frame, a cold stack, a welder at work on her bow.")],
        [["set", "wf_s"]]],
      ["set", "south_arrived"],
      ["objective", "Find Ingrid Halvorsen at the ship's gangway.   [Weather {tempC} · GPS good]"],
    ],
    south_halvorsen_port: [
      ["if", "!south_met_halvorsen", [
        S("Halvorsen", "Ingrid Halvorsen. I run the station you're paying to borrow. You're not a scientist."),
        S("Orion", "I'm a technician."),
        S("Halvorsen", "Good. Scientists argue with the ice."),
        ["if", "published", [S("Halvorsen", "I read about you. I don't care. Everyone down here has a story. I don't collect them.")]],
        ["set", "south_met_halvorsen"],
      ]],
      // W1: April to September the ship is laid up; Halvorsen sends you to the airfield instead (64_winter.js)
      ["if", "wf_winter", [["call", "wf_port_halv"]], [
        ["choice", null, [
          ["Board the ship", [
            ["card", "Ten days south and west. The first three are the Drake Passage.\nNobody talks about the Drake Passage afterwards."],
            ["warp", "south_station"],
          ]],
          ["Not yet", [S("Halvorsen", "We sail on the tide. The tide is patient. I'm not.")]],
        ]],
      ]],
    ],
    south_satlink: [
      N("Satellite internet in a shipping container. The last fast connection you'll have."),
      ["choice", null, [
        ["Write to Leah", [["if", "dp_walk", [N("You write three sentences and delete two. Then you think of a man calling from Memphis to say it's raining, and you put the second one back.")],
          [N("You write three sentences and delete two.")]]]],
        ["Check the news", [N("An election, a war, a storm, a celebrity. The world is doing what it does. It doesn't know you've left.")]],
        ["Back up your notes (save)", [["save"]]],
        ["Close it", []],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the coastal station
  const station = build([
    "^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^",
    "^###########***############**^",
    "^#E_1_#__2_#***#BB_B#_____#**^",
    "^#____#K__K#***#____#_CC__#**^",
    "^##D####D###***##D####DD###**^",
    "^****************************^",
    "^****3********E*******4******^",
    "^************i***************^",
    "^************e***************^",
    "~~~~~~~~~~~~_~~~~~~~~~~~~~~~~~",
    "~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~",
  ], { e: ["*", "entry"], 1: ["_", "halvorsen"], 2: ["_", "cook"], 3: ["*", "scientist"], 4: ["*", "mechanic"] });

  G.maps.south_station = {
    name: "Coastal Station", music: "ice", tiles: station.tiles, entry: station.at("entry"), markers: { garage: [21, 2] },
    npcs: [
      npc("south_halvorsen_stn", station.at("halvorsen"), "south_halvorsen", "south_halvorsen_station"),
      npc("south_cook", station.at("cook"), "crew", talk("south_cook", [
        S("Cook", "Soup. It's always soup. On Sundays it's soup with bread in it. Take what you need for the trip."), ["shop", "south_stores"]])),
      npc("south_scientist", station.at("scientist"), "scientist", talk("south_scientist", [
        S("Glaciologist", "The ice moves about a metre a day here. Doesn't sound like much until the station is a metre further from where you parked.")])),
      npc("south_mechanic", station.at("mechanic"), "south_driver", talk("south_mechanic", [
        S("Mechanic", "Tracked vehicle, rebuilt engine, two spare tracks, crevasse radar. Radar doesn't see everything. So somebody walks ahead with a probe pole. Out there, that's you.")])),
      npc("south_jetty", [12, 9], "crew", talk("south_jetty", [
        S("Deckhand", "The ship goes back north on the tide. You want to be on it?"),
        ["choice", null, [
          ["Go back north", [["card", "Ten days back, with the Passage at the end."], ["warp", "south_port"]]],
          ["Stay", []],
        ]]]), { cond: "!wf_winter" }), // W1: in winter the way north is wf_stn_back (64_winter.js)
    ],
    events: [
      ...[[12, 7], [11, 7], [13, 7]].map((p) => step(p, "south_station_arrive", "!south_station_arrived")),
      lore("south_radio", [2, 2], "The radio. The static between channels sounds like surf."),
      lore("south_mast", [14, 6], "The met mast: wind cups spinning, a white box of thermometers. The station board updates from here. Out there, nothing will."),
      act([16, 2], talk("south_bunk", [N("A bunk that smells of everyone who slept in it last season. You sleep like a dropped stone."), ["heal"], ["save"]])),
      act([22, 3], "south_vehicle"), act([23, 3], "south_vehicle"),
    ],
    warps: [],
  };

  Object.assign(G.scripts, {
    south_station_arrive: [
      N("The coastal station: red buildings bolted to rock, a radio mast, a garage, a signpost with distances to cities that might as well be other planets."),
      ["set", "south_station_arrived"],
      ["objective", "Report to Halvorsen in the radio room (west building).   [Weather: station mast · GPS good]"],
    ],
    south_halvorsen_station: [
      ["if", "south_report", [S("Halvorsen", "The vehicle's fuelled. Go before I start being sensible.")], [
        N("The last weather report you will hear. Halvorsen reads it, then turns the volume down as if that were a kindness."),
        ["if", "wf_winter", [S("Halvorsen", "Coastal station, oh-six-hundred. Minus thirty-one. Wind south-southeast, twenty-five. Visibility good, falling. Moon: {moonPhase}. Inland: no data.")], [S("Halvorsen", "Coastal station, oh-six-hundred. Minus nine. Wind south-southeast, twenty-five. Visibility good, falling. Moon: {moonPhase}. Inland: no data.")]],
        S("Halvorsen", "Radio checks every hour. Then every two. Then when someone remembers. After that you're on your own, and so are we."),
        ["sfx", "item"], ["give", "south_last_report", 1], ["set", "south_report"],
        ["objective", "Take the vehicle inland. Garage, east building.   [Weather: last report 06:00 · GPS good]"],
      ]],
    ],
    south_vehicle: [
      ["if", "south_report", [
        N("A tracked vehicle, engine already warm. Somebody has written FLAGS on a bundle of bamboo poles and put it on your seat."),
        ["choice", null, [
          ["Drive inland", [["card", "Inland.\nEngine noise, then less of it."], ["warp", "south_traverse"]]],
          ["Not yet", []],
        ]],
      ], [S("Halvorsen", "(from the radio room) Nobody leaves before the report. Come and get it.")]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the traverse (dungeon, boss)
  const trav = build([
    "IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII",
    "I****qqo**i*I*****ii***i*********I**I",
    "Ie*******i**I******i*************Ii*I",
    "IIIIi*I**Ii*IIIIIIIIII**IIIIIII**I**I",
    "I*****i**Iaa**iI***ddIi****I********I",
    "I********Iaa**iI***ddI*****I********I",
    "I**IIIIIIIIII**I**I**I**I**IIIIIIIIII",
    "I**Ii***i***I**I**I**I**I*****i**i**I",
    "I*iI********Ii*I*iI**I**I***********I",
    "I**I**I**I**I*iI**I**IIIIIIIIIIIII**I",
    "I**I**I**I**I*i***I******hhI***jjI**I",
    "Ii*I**I**I**I****iI***i**hhI***jjI**I",
    "Ii*I**I*iI**IIIIIIIIIIIII*iI**I**I*iI",
    "I***i*Ii*I**I***i*******I**Ii*I*****I",
    "I**i**I**I**I*i*********I**I**I*****I",
    "I**IIII**I**I**IIIIIII**I**I**IIII**I",
    "I**I*****I**I**i**I***i*I***i*IliIi*I",
    "I**I*i***I**Ii****I*i***I*****I**Ii*I",
    "I**I**IIII*iIIII**I**IIIIIIIIII**I**I",
    "I**I*iI3****I*****Ii**********I**I**I",
    "I**I**I*****I*****Ii**********Ii*I**I",
    "I**I**IIIIIII**IIIIIII**IIII**I**I**I",
    "I**Ii*******I***4iI*****I*****i**I**I",
    "I**I*******iI*****I***i*I*****i**I**I",
    "I**IIIIIII**I**IIII**IIII**IIIIIII**I",
    "Ii*I*****I*****I***i*Im*******Iii**pI",
    "I**I*****I*****I*****Ii*i*****I*****I",
    "I**I*iI**IIIIIII**IIIIIII**IIIIyyIIII",
    "I*****I**I***i*I**I****iI**I********I",
    "I*****I**I**i**I**Ii****I**I*rr*****I",
    "IIIIIII**I**I**I**I**IiiIIII*****x**I",
    "I2**********I1*I*****I*****I********I",
    "I*****i*****I**I*****I***i*I********I",
    "IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIzIIIII",
  ], { e: ["*", "entry"], o: ["*", "driver"], q: ["C", "van_start"], r: ["C", "van_camp"], x: ["S", "tent"], y: ["*", "gate"], z: ["*", "exit"],
    a: ["*", "beat_gps"], d: ["*", "beat_moon1"], h: ["*", "beat_moon2"], j: ["*", "beat_sats"], p: ["S", "depot"],
    1: ["S", "c1"], 2: ["S", "c2"], 3: ["S", "c3"], 4: ["S", "c4"], l: ["E", "l"], m: ["E", "m"] });

  // The morning farewell (south_leave_vehicle): the followers are switched off and these three stand in for them,
  // outside the tent, so each one can step forward, say goodbye, and step aside.
  const farewell = (id, look, x, flag, line) => npc(id, [x, 30], look, talk(id + "_talk", [S(look === "elise" ? "Elise" : look === "nadia" ? "Nadia" : "Cal", line)]), { dir: "down", cond: flag });
  G.maps.south_traverse = {
    name: "The Traverse", music: "ice", tiles: trav.tiles, entry: trav.at("entry"), markers: {},
    encounters: { rate: 0.04, troops: ["south_t_white", "south_t_kata", "south_t_readouts", "south_t_sast", "south_t_bite", "south_t_sky", "south_t_storm", "south_t_wind"], tiles: "*i" },
    npcs: [
      npc("south_driver", trav.at("driver"), "south_driver", "south_driver", { dir: "left" }),
      farewell("south_fw_elise", "elise", 30, "south_fw_e", "Go. The clock's fine. I'm watching it."),
      farewell("south_fw_cal", "cal", 31, "south_fw_c", "Go on."),
      farewell("south_fw_nadia", "nadia", 32, "south_fw_n", "Scale. Remember."),
    ],
    events: [
      ...[[2, 1], [2, 2], [1, 1]].map((p) => step(p, "south_trav_intro", "!south_trav_intro")),
      ...trav.all("beat_gps").map((p) => step(p, "south_beat_gps", "!south_gps")),
      ...trav.all("beat_moon1").map((p) => step(p, "south_beat_moon1", "!south_moon1")),
      ...trav.all("beat_moon2").map((p) => step(p, "south_beat_moon2", "south_moon1&!south_moon2")),
      ...trav.all("beat_sats").map((p) => step(p, "south_beat_sats", "!south_sats_gone")),
      ...trav.all("gate").map((p) => step(p, "south_fold_fight", "!south_fold_beaten")),
      ...trav.all("van_start").map((p) => act(p, "south_van_start")),
      ...trav.all("van_camp").map((p) => act(p, "south_van_camp")),
      act(trav.at("tent"), "south_camp_tent"),
      act(trav.at("depot"), "south_t_depot"),
      chest("south_t_c1", trav.at("c1"), "A fuel depot from an old traverse, its flags bleached white. Inside the medical box: two trauma kits.", [["give", "trauma_kit", 2]]),
      chest("south_t_c2", trav.at("c2"), "A depot cache, sealed in a drum. Hand warmers, the good kind.", [["give", "hand_warmer", 1]]),
      chest("south_t_c3", trav.at("c3"), "A sledge abandoned upright in the snow. Two thermoses, still sealed.", [["give", "south_thermos", 2]]),
      chest("south_t_c4", trav.at("c4"), "A survey team's emergency box. Smelling salts, a ration, a note in pencil: GOOD LUCK.", [["give", "smelling_salts", 2], ["give", "south_ration", 1]]),
      lore("south_t_l", trav.at("l"), "An abandoned survey beacon frozen into the surface. Its last logged position is three kilometres from where it stands."),
      lore("south_t_m", trav.at("m"), "A bamboo flag from someone else's route, decades old. No other flags anywhere near it. Whoever planted it turned back, or didn't."),
    ],
    warps: [warp(trav.at("exit"), "south_plateau", { cond: "south_on_foot", locked: "south_leave_vehicle" })],
  };

  Object.assign(G.scripts, {
    south_trav_intro: [
      N("Past the rock, the route leaves anything on a map. The ice starts to rise, slowly, toward the south."),
      N("Probe pole, bundle of flags, the engine at a crawl behind you. You know the work by now. The radar still doesn't see everything."),
      ["set", "south_trav_intro"],
      ["objective", "Flag a route south for the vehicle.   [Weather: none · GPS: disagrees]"],
    ],
    south_driver: [
      S("Driver", "Same as the shelf. Flag it, I'll follow it."),
      ["choice", null, [["Keep going", []], ["Rest in the cab", [N("Twenty minutes with the heater on. It's enough."), ["heal"]]]]],
    ],
    // The last rest before the fold: the vehicle pulls up beside an old depot.
    south_t_depot: [
      N("A depot drum from some earlier traverse, half buried, its flag bleached to no color. The driver brings the vehicle up alongside and kills the engine."),
      N("Fuel from the drum, soup from the thermos, an hour in the cab with the heater on and nobody talking. Past the ridge ahead, the flags stop meaning anything."),
      ["heal"],
      ["choice", null, [["Write up the log (save)", [["save"]]], ["Keep going", []]]],
    ],
    south_van_start: [
      N("The vehicle, idling. The driver taps the window."),
      ["choice", "Back to the station?", [
        ["Back to the station", [["card", "A day back along your own tracks."], ["warp", "south_station", "garage"]]],
        ["Keep flagging", []],
      ]],
    ],
    south_beat_gps: [
      ["if", "night", [N("You stop to log a position by headlamp. GPS says you are two kilometres north of where you were an hour ago. The compass is steady. The dead reckoning disagrees with both, and there's no sun to settle it.")],
        [N("You stop to log a position. GPS says you are two kilometres north of where you were an hour ago. The compass is steady. The sun sight disagrees with both.")]],
      ["if", "party:elise", [S("Elise", "Write all three down. Don't average them. Averaging is how you lose the interesting one.")]],
      ["sfx", "item"], ["give", "south_nav_log", 1],
      ["set", "south_gps"],
    ],
    // The moon is wrong once. Nobody says so. Twenty minutes later it is right.
    // T0: the clock is the real local time; the sun is the real season's (midnight sun, polar night, or between).
    // The beat itself is unchanged: full, then a thin crescent, and nobody says so.
    south_beat_moon1: [
      ["if", "night", [
        ["if", "season:winter", [N("Clock {time}. The sun hasn't been up for weeks. The moon is, pale over the ice.")],
          [N("Clock {time}. The sun went down hours ago. The moon is up, pale over the ice.")]],
      ], [
        ["if", "season:summer", [N("Clock {time}. The sun is up, as it has been for days. So is the moon, pale over the ice.")],
          [N("Clock {time}. The sun is up, low. So is the moon, pale over the ice.")]],
      ]],
      ["wait", 900],
      ["if", "moon:full,waxing_gibbous,waning_gibbous", [N("It is a thin crescent.")], [N("It is full.")]],
      ["set", "south_moon1"],
    ],
    south_beat_moon2: [
      ["if", "moon:new", [N("Clock {time}. There's no moon at all.")], [["if", "moon:down", [N("Clock {time}. The moon has set.")], [N("Clock {time}. Low over the ice, a {moon}.")]]]],
      ["set", "south_moon2"],
    ],
    south_beat_sats: [
      N("The GPS screen changes. NO SATELLITES."),
      N("Not weak. Gone."),
      N("You write the time down by hand. The clock is still yours."),
      N("Under it, without deciding to, you write 03:17:12. You look at it for a while, and leave it."),
      ["set", "south_sats_gone"],
      ["objective", "South.   [GPS: no satellites · Compass: steady]"],
    ],
    south_fold_fight: [
      N("The flags run out where the ice does something the radar can't describe. Ahead, the coordinates fold back on themselves, and so, it seems, does the ground."),
      ["battle", "south_t_fold", { boss: true, noRun: true }],
      ["set", "south_fold_beaten"],
      N("Behind you the vehicle catches up and stops. It won't go any further. Nothing with an engine will."),
      ["objective", "Make camp. Then south, on foot.   [Compass: steady]"],
    ],
    south_van_camp: [N("The vehicle, engine ticking as it cools. This is where it stays.")],
    south_camp_tent: [N("The tent. Eat, rest, write down the day. Nobody says much."), ["heal"], ["save"]],

    // The morning. Each one who came steps out of the line, says goodbye, and steps aside. The bible (C10) keeps the
    // canon farewell lines; what changes is what they say around them, after the night they had.
    south_leave_vehicle: [
      ["music", "sad"],
      ["if", "party:elise", [["set", "south_fw_e"]]],
      ["if", "party:nadia", [["set", "south_fw_n"]]],
      ["if", "party:cal", [["set", "south_fw_c"]]],
      ["followers", false],
      ["if", "sx_last_night&time:early,morning", [["card", "Morning. The sled is packed."]], [["card", "The sled is packed."]]],
      ["face", "player", "up"],
      N("The vehicle stops here. Past this point it's on foot, with what one person can pull on a sled."),
      ["wait", 900],
      ["if", "south_fw_e", [
        ["move", "south_fw_elise", "D"], ["face", "south_fw_elise", "down"],
        ["if", "cy_elise_loyal", [
          N("Elise takes your wrist, turns it over, and reads your watch against hers. She writes the difference down."),
          S("Elise", "I'll stay with the clock. Somebody has to keep a reference that isn't you."),
          ["wait", 700],
          S("Elise", "Write the time down when you get there. Not what it is. The time. I'll do the rest."),
        ], [
          S("Elise", "I'll stay with the clock. Somebody has to keep a reference that isn't you."),
          S("Elise", "Spare batteries for the light, left pocket. I checked them twice. Check them a third time."),
        ]],
        ["move", "south_fw_elise", "L"], ["face", "south_fw_elise", "right"],
        ["wait", 600],
      ]],
      ["if", "south_fw_n", [
        ["move", "south_fw_nadia", "D"], ["face", "south_fw_nadia", "down"],
        S("Nadia", "If there's something out there, photograph your hand next to it. Scale. Nobody believes anything without scale."),
        ["if", "tn_nadia_loyal&sx_last_night", [
          N("She lifts the camera and takes one picture of you. Just you, the sled, the white. She doesn't say what it's for."),
        ], [
          S("Nadia", "Your hand. Not a glove. A glove could be anybody's."),
        ]],
        ["move", "south_fw_nadia", "R"], ["face", "south_fw_nadia", "left"],
        ["wait", 600],
      ]],
      ["if", "south_fw_c", [
        ["move", "south_fw_cal", "D"], ["face", "south_fw_cal", "down"],
        ["if", "cy_cal_loyal&sx_last_night", [
          N("Cal doesn't say anything. He said it last night. He checks the strap on your sled that doesn't need checking, pulls it tight, and checks it again."),
          S("Cal", "Holds."),
          ["wait", 900],
          S("Cal|sad", "Go on, then."),
        ], [
          S("Cal", "If it's nothing, tell me it's nothing. I can take it now. I've had practice."),
        ]],
        ["move", "south_fw_cal", "R"], ["face", "south_fw_cal", "down"],
        ["wait", 600],
      ]],
      ["if", "south_fw_e|south_fw_n|south_fw_c",
        [N("They give you what's left of the good food and the dry socks.")],
        [N("You take what's left of the good food and the dry socks. The driver lifts one hand off the wheel.")]],
      ["quiet", true],
      ["give", "hand_warmer", 2], ["give", "trauma_kit", 3], ["give", "south_ration", 2], ["give", "field_notes", 2],
      ["leave", "elise"], ["leave", "nadia"], ["leave", "cal"],
      ["quiet", false],
      ["wait", 700],
      ["face", "player", "down"],
      ["move", "player", "D"],
      ["wait", 900],
      ["if", "south_fw_e|south_fw_n|south_fw_c",
        [N("At the last flag you look back once. The vehicle, very small. Somebody still has an arm up.")],
        [N("At the last flag you look back once. The vehicle, very small, its exhaust going straight up in the still air.")]],
      ["set", "south_on_foot"],
      ["followers", true],
      ["objective", "South.   [Compass]"],
      ["warp", "south_plateau"],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the plateau: the band that doesn't come nearer
  const plateauRows = ["QQQQQQQQQQQQQQQQQQQQ", "QQQQQQQQQQQQQQQQQQQQ"];
  for (let y = 2; y < 23; y++) {
    let r = "I";
    for (let x = 1; x < 19; x++) r += ((x * 7 + y * 13) % 23 === 0) ? "i" : "*";
    plateauRows.push(r + "I");
  }
  plateauRows.push("IIIIIIIIIIIIIIIIIIII");
  G.maps.south_plateau = {
    name: "The Plateau", music: "ice", tiles: plateauRows, entry: [10, 21], markers: { start: [10, 20] },
    npcs: [],
    events: [
      ...stepRow(20, 1, 18, "south_plateau_intro", "!south_plateau_intro"),
      ...stepRow(5, 1, 18, "south_band"),
      act([12, 22], talk("south_plateau_tent", [N("The tent, pitched in the lee of the sled. Wind on the fabric like someone knocking."), ["heal"], ["save"]])),
    ],
    warps: [],
  };
  G.maps.south_plateau.tiles[22] = G.maps.south_plateau.tiles[22].slice(0, 12) + "S" + G.maps.south_plateau.tiles[22].slice(13);

  Object.assign(G.scripts, {
    south_plateau_intro: [
      N("Wind. Your own breathing. The sled. Ahead, on the horizon, a band of white."),
      ["set", "south_plateau_intro"],
    ],
    south_band: [
      ["if", "!south_band1", [
        ["set", "south_band1"], ["fade"],
        N("An hour. The band of white on the horizon has not come nearer."),
        ["warp", "south_plateau", "start"],
      ], [["if", "!south_band2", [
        ["set", "south_band2"], ["fade"],
        // T0: the plateau's real light: the circling midnight sun, the polar night, or a low sun between them
        ["if", "night", [N("Another hour. The band has not moved. It's the only thing out here your headlamp doesn't have to find.")], [
          ["if", "season:summer", [N("Another hour. The band has not moved. Your shadow has gone most of the way around you.")],
            [N("Another hour. The band has not moved. Your shadow has stretched out long beside you.")]],
        ]],
        ["if", "has:drawer_card|has:sp_napkin", [N("The index card is in your chest pocket. You don't take it out. You know what it says. You still don't know who wrote it.")]],
        ["warp", "south_plateau", "start"],
      ], [
        ["if", "south_fw_e&cy_elise_loyal", [N("You stop and take out the pencil. You write the time down again, the way she asked. Not what it is. The time.")]],
        N("Then, all at once, scale."),
        ["warp", "south_wall"],
      ]]]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the wall: five pitches
  const wallBase = build([
    "IIIIIIIIIIIIIIII",
    "IIIIIIIIIIIIIIII",
    "IIIIIIIIIIIIIIII",
    "IIIIIIIIIIIIIIII",
    "IIIIIIIIIIIIIIII",
    "IIIIIIIIIIIIIIII",
    "I*i***********iI",
    "I**************I",
    "I*******i******I",
    "I**************I",
    "Ii*************I",
    "I**S***********I",
    "I*******e******I",
    "I**************I",
  ], { e: ["*", "entry"] });
  G.maps.south_wall = {
    name: "The Wall", music: "ice", tiles: wallBase.tiles, entry: wallBase.at("entry"), markers: {},
    npcs: [],
    events: [
      ...stepRow(9, 1, 14, "south_wall_look", "!has:south_wall_seen"),
      ...actRow(5, 1, 14, "south_pitch1"),
      act([3, 11], talk("south_wall_tent", [N("The last flat ground for a while. You pitch the tent anyway, and sleep, and check every buckle twice."), ["heal"], ["save"]])),
    ],
    warps: stepRow(13, 1, 14, "x").map((e) => warp([e.x, e.y], "south_plateau", { x2: 10, y2: 20 })),
  };

  Object.assign(G.scripts, {
    south_wall_look: [
      N("Not a clean wall. A geological-looking mass of ice, cliffs, crevasses and frozen material, hiding whatever is underneath."),
      N("It rises until your neck hurts."),
      ["sfx", "item"], ["give", "south_wall_seen", 1],
      ["objective", "Up."],
    ],
  });

  // Ledges 1-4. Each is reached only by climbing. Every pitch is a different problem with a different wrong answer;
  // a mistake drops you to the ledge you started from (the last one drops you two), and after a fall the wrong
  // answer isn't offered again. No combat on the wall, as canon has it: just climbing, wind, cold, mistakes.
  for (let n = 1; n <= 4; n++) {
    const id = "south_ledge" + n;
    const rows = [
      "IIIIIIIIIIIIII",
      "IIIIIIIIIIIIII",
      n % 2 ? "Ii****e****iiI" : "II***i*e****iI",
      "I************I",
      n === 3 ? "IIS********III" : "III*******i*II",
      "VVVVVVVVVVVVVV",
      "VVVVVVVVVVVVVV",
    ];
    const b = build(rows, { e: ["*", "entry"] });
    G.maps[id] = {
      name: "The Wall, Pitch " + (n + 1), music: "ice", tiles: b.tiles, entry: b.at("entry"), markers: {},
      npcs: [], events: actRow(1, 1, 12, "south_pitch" + (n + 1)), warps: [],
    };
  }
  G.maps.south_ledge3.events.push(act([2, 4], talk("south_serac", [
    N("The lee of a serac. Out of the wind for the first time in hours. You eat something without tasting it."), ["heal"], ["save"]])));

  const up = (n, text) => [["warp", "south_ledge" + n], N(text)];
  const fall = (n, to, text) => [["shake"], N(text), ["set", "south_slip" + n], ["warp", to]];
  const pitch = (n, intro, careful, wrong) => {
    G.scripts["south_pitch" + n] = [...intro, ["if", "south_slip" + n, [["choice", null, careful]], [["choice", null, careful.concat([wrong])]]]];
  };
  pitch(1, [
    N("The face. Every hold is a decision."),
    N("Two ways up. A crack, slow and ugly and packed with old snow. Or clean blue ice, straight up, that looks twice as fast."),
  ], [
    ["The crack", [N("You jam a fist into the crack. It holds. The next one holds. It's slow, and you're glad it's slow."), ...up(1, "The first ledge. Your arms already know this is a mistake.")]],
  ], ["The clean ice", fall(1, "south_wall", "The clean ice is clean because nothing sticks to it, including you. The rope catches you at the bottom of the face. Forty minutes, gone. Nothing else.")]);
  pitch(2, [
    N("Ice that sounds hollow when you tap it with the axe. The obvious hold is right there, a hand's width above your face."),
  ], [
    ["Tap it again", [N("Hollow. You tap a hand's width to the left. Solid. You go left, and the long way round."), ...up(2, "A shelf the width of a kitchen table. You sit on it and don't move for a while.")]],
  ], ["Take the obvious hold", fall(2, "south_ledge1", "The obvious hold comes away in your hand like a lid. The rope catches you on the ledge below, a plate of ice still in your glove.")]);
  pitch(3, [
    N("A crevasse cuts across the face, a metre wide. The far lip sits higher than this one. It's blue, then darker blue, then nothing."),
  ], [
    ["Rope up and step across", [N("You put in a screw, clip the rope, and step across a metre of nothing like it's a puddle on Foundry Lane. Then you look down."), ...up(3, "The lee of a serac, out of the wind. Somebody could pitch a tent here. You could.")]],
    ["Look down first", [N("You look down first. A long time. Then you put in a screw, clip the rope, and step across."), ...up(3, "The lee of a serac, out of the wind. Somebody could pitch a tent here. You could.")]],
  ], ["Jump it", fall(3, "south_ledge2", "The far lip takes your boot and then doesn't. The rope takes the rest. You hang over the blue for a while before you climb back to the ledge.")]);
  pitch(4, [
    N("Wind from nowhere. It leans on you like a hand on your chest. Every hold needs three tries."),
  ], [
    ["Wait for a lull", [["wait", 1400], N("It drops. Not much. Enough. You move while it's thinking about it."), ...up(4, "A ledge. Above it the last of the face. Above that, nothing to see yet.")]],
  ], ["Climb through it", fall(4, "south_ledge3", "A gust peels you off the ice like a sticker. The rope catches you in the lee of the serac, where you started. The wind doesn't notice.")]);
  pitch(5, [
    N("The last pitch. You stop thinking in metres and start thinking in breaths."),
  ], [
    ["Breathe. Then move.", [N("In. A hold. Out. A hold. You don't look up to see how far. You look at the next hold."), N("You pull yourself over the top."), ["warp", "south_white"]]],
  ], ["Get it over with", fall(5, "south_ledge3", "Tired hands. A hold you didn't test. The rope runs a long way before it catches. Two ledges, an hour, and your hands shake for most of it.")]);

  // ---------------------------------------------------------------------------------------------- beyond the wall
  // White tint the whole way (set by every step beat; the map change clears it). The walk is scripted where the text
  // says you walk.
  const whiteRows = ["IIIIIIIIIIIIIIII"];
  for (let y = 1; y < 39; y++) {
    let r = "I";
    for (let x = 1; x < 15; x++) r += ((x * 5 + y * 11) % 19 === 0) ? "i" : "*";
    whiteRows.push(r + "I");
  }
  whiteRows.push("IIIIIIIIIIIIIIII");
  whiteRows[17] = "IS" + whiteRows[17].slice(2);
  G.maps.south_white = {
    name: "Beyond the Wall", music: "ice", tiles: whiteRows, entry: [8, 38], markers: {},
    npcs: [],
    events: [
      ...stepRow(38, 1, 14, "south_white_tint"),
      ...stepRow(36, 1, 14, "south_white_more", "!south_white1"),
      ...stepRow(28, 1, 14, "south_white_hours", "!south_white2"),
      ...stepRow(21, 1, 14, "south_white_day", "!south_white3"),
      act([1, 17], talk("south_white_rest", [["tint", "white"], N("The lee of a drift. You lie down for an hour and do not sleep."), ["heal"], ["save"]])),
      ...stepRow(12, 1, 14, "south_white_doubt", "!south_doubt_done"),
      ...stepRow(4, 1, 14, "south_white_distortion"),
    ],
    warps: [],
  };

  Object.assign(G.scripts, {
    south_white_tint: [["tint", "white"]],
    south_white_more: [
      ["tint", "white"],
      N("You expected a revelation. There is more white. Flat snow disappearing into storm."),
      ["move", "player", "UU"],
      N("You keep walking."),
      ["set", "south_white1"],
      ["objective", "Keep walking."],
    ],
    south_white_hours: [
      ["tint", "white"],
      N("Hours. The storm. The line of your own footprints behind you, filling in."),
      ["move", "player", "UU"],
      ["set", "south_white2"],
    ],
    south_white_day: [
      ["tint", "white"],
      N("A full day."),
      ["move", "player", "U"],
      N("You start to wonder if the theory was wrong. Maybe the fit was wrong. Maybe everything was wrong, and you walked off the edge of your own life for a residual."),
      ["set", "south_white3"],
    ],
    // The climax that isn't a revelation. Doubt regrows, gathers before it lands, and shrugs off arguments (logic and
    // fact resist). Brace when it gathers, keep hitting, and it goes quiet; or it puts you in the snow. Either way the
    // fight is not what ends it. Walking is.
    south_white_doubt: [
      ["tint", "white"],
      ["music", "none"],
      N("The doubt comes as weight first, before it has any words."),
      ["wait", 900],
      N("It has your voice. It sounds reasonable. It has sounded reasonable the whole way down from Arden, and you have answered it every time."),
      N("It doesn't hit all the time. It gathers first. You've stood in enough weather to know what to do when something gathers."),
      ["battle", "south_t_doubt", { boss: true, noRun: true, lose: "continue" }],
      ["tint", "white"],
      ["if", "has:south_doubt_quiet", [
        N("It goes quiet. It isn't gone. You measure things for a living; you know the difference."),
        ["wait", 900],
        N("It'll be back. It always comes back. You don't wait for it to finish."),
      ], [
        N("You're on your knees in the snow, and it's sitting on your chest like weather, and it's right. About the fit. About the residual. About all of it."),
        ["wait", 1400],
        N("Fine. Maybe it's right."),
        ["wait", 900],
        N("You get one boot under you anyway."),
      ]],
      ["choice", null, [["Keep walking", []]]],
      ["move", "player", "U"],
      ["wait", 500],
      ["move", "player", "U"],
      N("One foot. Then the other."),
      ["move", "player", "U"],
      ["set", "south_doubt_done"],
      N("You are still walking. You don't remember deciding to."),
    ],
    south_white_distortion: [
      N("The storm clears slightly."),
      N("Ahead, nothing obvious. Just a strange distortion, like heat over a road, in air far below zero."),
      ["move", "player", "U"],
      ["warp", "south_glass"],
    ],
  });

  // ---------------------------------------------------------------------------------------------- the Glass
  // It reads as snow until the hand touches it. Nothing is drawn there; the ending draws what the light shows.
  // Rows 0-4 are the snow on the far side, there to be seen and never reached; row 5 is where the hand stops.
  const glassRows = [];
  for (let y = 0; y < 17; y++) { let r = "I"; for (let x = 1; x < 15; x++) r += ((x * x * 3 + y * 7 + x * y) % 17 === 0) ? "i" : "*"; glassRows.push(r + "I"); }
  glassRows.push("IIIIIIIIIIIIIIII");
  G.maps.south_glass = {
    name: "White", music: "ice", tiles: glassRows, entry: [8, 16], markers: {},
    npcs: [],
    events: [...stepRow(16, 1, 14, "south_white_tint"), ...stepRow(7, 1, 14, "south_glass")],
    warps: [],
  };

  // Canon (treatment, "THE GLASS"), told to you. Control never returns.
  G.scripts.south_glass = [
    ["tint", "white"],
    ["music", "none"],
    ["face", "player", "up"],
    N("You approach."),
    ["move", "player", "U"],
    ["wait", 600],
    N("Walk."),
    ["move", "player", "U"],
    ["wait", 600],
    ["choice", null, [["Raise your hand", []]]],
    ["wait", 1400],
    N("No sound."),
    N("Your glove touches something invisible. You push. Solid."),
    ["choice", null, [["Take off the glove", []]]],
    ["wait", 1400],
    N("You take off the glove despite the cold. Place your bare hand against it. Condensation forms around your fingers. You wipe the frost away."),
    N("The surface goes up."),
    ["choice", null, [["Shine the light", []]]],
    ["flash"],
    N("For a fraction of a second the beam shows curvature, disappearing beyond view."),
    ["wait", 1400],
    N("You start laughing. Not because it's funny. Because after everything, there it is."),
    S("Orion", "Oh my God."),
    ["choice", null, [["Place your hand flat against it", []]]],
    ["ending"],
  ];
})(window.GAME);

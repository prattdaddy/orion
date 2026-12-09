// ORION Retro: Arden. Town, interiors, Arden-county dungeons, and the story of Acts I, II, V and VI. (Agent A)
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills"]) G[k] = G[k] || {};

  // Where a new game begins (engine: use if present). The first step out of bed runs the opening.
  G.start = G.start || { map: "mercer_house", marker: "start" };

  // ===========================================================================
  // Helpers
  // ===========================================================================
  function build(rows, legend, pad) {
    const W = Math.max(...rows.map((r) => r.length));
    const pts = {}, all = {};
    const tiles = rows.map((r, y) => {
      r = r.padEnd(W, pad || "-");
      let out = "";
      for (let x = 0; x < W; x++) {
        const L = legend[r[x]];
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
      hline(x0, x1, y, c) { for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) this.set(x, y, c); },
      vline(x, y0, y1, c) { for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) this.set(x, y, c); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const rnd = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  // a town building: roof rows over a window row over a door row. Returns the door position.
  function bldg(g, x, y, bw, bh, ddx) {
    g.rect(x, y, bw, bh - 2, "R");
    for (let i = 0; i < bw; i++) { g.set(x + i, y + bh - 2, i % 2 ? "W" : "#"); g.set(x + i, y + bh - 1, "#"); }
    g.set(x + ddx, y + bh - 1, "D");
    return [x + ddx, y + bh - 1];
  }
  // dungeon painter: rooms, L-shaped links between room centres, decoration inset one tile from each room edge
  // (so every room keeps an open ring and nothing a link joins can be sealed off).
  function DG(W, H, base) {
    const g = Grid(W, H, base); g.R = {};
    g.room = (id, x, y, rw, rh, fl) => { g.rect(x, y, rw, rh, fl); g.R[id] = { x, y, w: rw, h: rh, cx: x + (rw >> 1), cy: y + (rh >> 1) }; };
    g.link = (a, b, fl, vert) => {
      const A = g.R[a], B = g.R[b]; let x = A.cx, y = A.cy;
      const stepX = () => { while (x !== B.cx) { g.set(x, y, fl); x += Math.sign(B.cx - x); } };
      const stepY = () => { while (y !== B.cy) { g.set(x, y, fl); y += Math.sign(B.cy - y); } };
      if (vert) { stepY(); stepX(); } else { stepX(); stepY(); }
    };
    g.deco = (id, fn) => { const r = g.R[id]; for (let j = 2; j < r.h - 2; j++) for (let i = 2; i < r.w - 2; i++) { const c = fn(i - 2, j - 2, r.w - 4, r.h - 4); if (c) g.set(r.x + i, r.y + j, c); } };
    g.at = (id, dx, dy) => { const r = g.R[id]; return [r.x + dx, r.y + dy]; };
    return g;
  }
  // script shorthands
  const say = (who, t) => ["say", who, t];
  const N = (...lines) => lines.map((t) => ["say", null, t]);
  const S = (who, ...lines) => lines.map((t) => ["say", who, t]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (prompt, opts) => ["choice", prompt, opts];
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const obj = (t) => ["objective", t];
  const call = (s) => ["call", s];
  // T0, real time: Orion's shift, read off the real clock in Arden when a scene plays. His own shift is days,
  // 07:00-15:30, Monday to Friday. late = 01-05 (he can't sleep and goes in early), night = 21-01 (nights this week),
  // weekend = called in, second = a weekday from 11:00 (covering second shift), day = a weekday 05-11.
  const SHIFT = (o) => IF("time:late", o.late, [IF("time:night", o.night, [IF("wd:sat,sun", o.weekend, [IF("hour>=11", o.second, o.day)])])]);
  // "Morning, Orion." / "Afternoon, ..." / "Evening, ..." by the real hour
  const HELLO = (who, rest) => IF("hour>=5&hour<12", [say(who, "Morning, " + rest)], [IF("time:afternoon", [say(who, "Afternoon, " + rest)], [say(who, "Evening, " + rest)])]);
  const WET = "weather:rain,drizzle,storm";   // the real weather on the current map (E2)
  const chests = {}; // flag -> script
  function chest(flag, text, items, gold) {
    chests[flag] = [...N(...[].concat(text)), ...items.map(([i, n]) => give(i, n)), ...(gold ? [["gold", gold]] : []), ["sfx", "item"], set(flag)];
    return flag;
  }
  const chestEv = (x, y, flag) => ({ x, y, on: "act", script: flag, cond: "!" + flag });

  // ===========================================================================
  // Looks
  // ===========================================================================
  Object.assign(G.looks, {
    sarah: { hair: "#c8762a", skin: "#f2cba8", shirt: "#e8e0d0", pants: "#4a3a5a", style: "bun" },
    hale: { hair: "#d9d9d9", skin: "#f1d1b8", shirt: "#8a4a6a", pants: "#4a4a5a", style: "bun" },
    operator: { hair: "#7a6a5a", skin: "#e4b996", shirt: "#4a5a3a", pants: "#2a2a2a", style: "short" },
    librarian: { hair: "#3a2a20", skin: "#a8744f", shirt: "#7a8a4a", pants: "#2a2a3a", style: "bun" },
    student: { hair: "#1a1a1a", skin: "#e9c09a", shirt: "#3a8a8a", pants: "#3a3a5a", style: "short" },
    mail: { hair: "#5a3a1a", skin: "#c48d63", shirt: "#4a6a9a", pants: "#2a3a5a", style: "cap" },
    teller: { hair: "#9a6a2a", skin: "#f0caa8", shirt: "#2a4a6a", pants: "#2a2a35", style: "long" },
  });

  // ===========================================================================
  // Items. Key items are the Ledger: each desc says only what is established.
  // ===========================================================================
  Object.assign(G.items, {
    ar_pie: { name: "Slice of Pie", kind: "use", effect: { hp: 90 }, price: 14, desc: "Lantern pie. Sarah won't say what kind. Restores 90 HP." },
    raw_capture: { name: "Raw Capture (Bench 03)", kind: "key", desc: "A 4.8 ms reference residual at 03:17:12 UTC. Survived three genuine repairs. Cause unknown." },
    gnss_status: { name: "GNSS Status Log", kind: "key", desc: "Public satellite status logs show nothing unusual at 03:17. A contradiction. Not a refutation." },
    harrow_pdf: { name: "Harrow Ridge Appendix", kind: "key", desc: "A conference PDF: an unexplained sync event at Harrow Ridge Observatory at the same second. Different equipment. Attributed to corrupted reference data." },
    comparison: { name: "Comparison Sheet", kind: "key", desc: "Two sites, one UTC timestamp. The reference chains may have something in common." },
    plate_record: { name: "Plate Query Record", kind: "key", desc: "Your plate was searched twice the day Bench 03 went wrong, by a federal contractor account, routing code MRDN-7. Proves someone searched. Not why." },
    sp_napkin: { name: "Napkin", kind: "key", desc: "KEEP GOING SOUTH. IT'S NOT A WALL IF YOU CAN CLIMB IT. In your handwriting, written from memory after you burned the card. That part you remember." },
    harrow_logs: { name: "Harrow Ridge Raw Logs", kind: "key", desc: "Harrow Ridge's own log binders for the night of 03:17:12." },
    residual_real: { name: "Residual: Real", kind: "key", desc: "Harrow Ridge referenced a hydrogen maser, not GPS, and saw the same step. The residual is real. It still doesn't say what it is." },
    vault_texts: { name: "Vault Texts", kind: "key", desc: "Genesis 1:6-8, Job, Isaiah, the Enuma Elish: ancient writers described the sky as a vault with waters above. What people wrote. Not evidence of what is there." },
    kline_letter: { name: "Kline's Letter", kind: "key", desc: "Father Kline's letter of introduction to Sister Agnese, Rome." },
    forty_gigs: { name: "Forty Gigabytes", kind: "key", desc: "Cal Rourke's drive. UFOs, old maps, expeditions, societies, prophecies. About ninety percent useless." },
    highjump_record: { name: "Highjump Record", kind: "key", desc: "Operation Highjump, 1946-47: a summer operation that left before winter. Three men lost in a seaplane crash. No combat. The famous story dies." },
    survey_memo: { name: "Survey Memo", kind: "key", desc: "From Cal's boring folder. A survey coordination memo with header routing MRDN-7." },
    rome_index_card: { name: "Rome Index Card", kind: "key", desc: "From Cal's boring folder. A catalogue card for a southern voyage log, with later corrections, held in a Rome archive." },
    meridian_name: { name: "MERIDIAN", kind: "key", desc: "The contractor's routing code and the survey memo share a name: MERIDIAN. A name. Not yet a purpose." },
    investigator_card: { name: "A Business Card", kind: "key", desc: "From the two polite men. A phone number, an office that sounds more interesting than it is, and no name." },
    memo_1978: { name: "1978 Memo", kind: "key", desc: "A MERIDIAN memorandum: polar baseline residuals persist after reprocessing. Mocked online as fake. Daniel Cho says it is real." },
    report_debunked: { name: "'Final Report' (Fake)", kind: "key", desc: "A complete explanation of everything, dated 1971, set in a typeface released in 1996. Fabricated." },
    confession_debunked: { name: "Confession Video (Fake)", kind: "key", desc: "A ninety-second confession by a man who blinks like nobody born. Synthetic." },
    metric_fit: { name: "Elise's Fit", kind: "key", desc: "Global measurements fit spherical geometry almost perfectly. Under a different metric the historical residuals collapse. The geometry permits it." },
    southern_convergence: { name: "Southern Convergence", kind: "key", desc: "Every surviving residual points south, at the least sampled region on the planet." },
    drawer_card: { name: "Index Card", kind: "key", desc: "Your handwriting, or something like it: KEEP GOING SOUTH. IT'S NOT A WALL IF YOU CAN CLIMB IT. You don't remember writing it." },
  });

  Object.assign(G.shops, {
    ar_mart: ["coffee", "first_aid", "energy_drink", "smelling_salts"],
    ar_mart_late: ["coffee", "first_aid", "trauma_kit", "energy_drink", "field_notes", "smelling_salts", "care_package"],
    ar_lantern: ["coffee", "ar_pie", "energy_drink"],
    ar_bakery: ["coffee", "ar_pie"],
  });

  // ===========================================================================
  // Enemy skills
  // ===========================================================================
  Object.assign(G.skills, {
    // Boss ideas (combat pass 11/24, Design/audit/W-C.md). The Cable Delay's hit arrives a turn late: Guard, or Measure it.
    ar_lag: { name: "Forty Feet of Lag", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 2.0, windup: "{n} sends something down forty feet of cable.", tell: "It gets here next turn. Guard, or Measure the thing." },
    ar_case_closed: { name: "Case Closed", mp: 0, target: "enemy", type: "debuff", buff: { atk: 0.7 }, turns: 3 },
    ar_corrupt: { name: "Corrupted Reference", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.5 },
    ar_shot_back: { name: "Something Shot Back", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 1.8 },
    ar_four_thousand: { name: "Four Thousand Men", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 0.9 },
    ar_wanted: { name: "The Version You Wanted", mp: 0, target: "self", type: "buff", buff: { def: 2.0 }, turns: 3 },
    ar_pile_on: { name: "Pile On", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 1.0 },
    ar_ratio: { name: "Ratio", mp: 0, target: "enemy", type: "debuff", buff: { def: 0.7 }, turns: 3 },
    ar_uncanny: { name: "Six Bad Frames", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.7 },
    ar_letterhead: { name: "Official Letterhead", mp: 0, target: "self", type: "buff", buff: { def: 1.5 }, turns: 3 },
    ar_redact: { name: "Redact", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.0 },
    ar_hum_build: { name: "Sixty Cycles", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 2.4, windup: "{n} builds.", tell: "The hum is building. Guard, or Measure it." },
    ar_hearsay: { name: "Hearsay", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 0.8, status: { id: "doubt", chance: 0.6, turns: 3 } },
    ar_conclusions: { name: "Conclusions", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 1.6, tell: "Next: Conclusions, to everyone at once. Brace." },
    ar_more_replies: { name: "More Replies", mp: 0, target: "self", type: "summon", summon: "ar_reply", max: 2 },
  });

  // ===========================================================================
  // Enemies and troops (Noise). Act I: hp 12-20. Act II: 25-60. Act V/VI: 130-200.
  // ===========================================================================
  Object.assign(G.enemies, {
    // Act I: static-level, the fields around Arden and the antenna yard
    // Act I field Noise each teach one thing (combat pass 11/24): Static, a weakness (a punch only scatters it; Measure lands);
    // Mains Hum, a gathered move (Guard, or Measure it); Rumor, a status (DOUBT); Satellite Hiccup, a hit that hurts (Items).
    ar_static: { name: "Static", hp: 14, atk: 7, def: 3, wit: 6, spd: 12, exp: 5, gold: 4, colors: ["#9cf", "#36c", "#fff"], size: 1, plain: 0.7, plainTag: "FUZZ", skills: [{ id: "hiss", chance: 0.25 }], drop: { item: "coffee", chance: 0.15 } },
    ar_hum: { name: "Mains Hum", hp: 18, atk: 6, def: 3, wit: 5, spd: 6, exp: 6, gold: 5, colors: ["#c8b040", "#5a4a10", "#fff3a0"], size: 1, skills: [{ id: "ar_hum_build", chance: 0.3 }, { id: "loop", chance: 0.15 }] },
    ar_rumor: { name: "Rumor", hp: 13, atk: 7, def: 2, wit: 7, spd: 15, exp: 5, gold: 4, colors: ["#d08ad0", "#5a2a5a", "#fff"], size: 1, skills: [{ id: "ar_hearsay", chance: 0.3 }, { id: "spread", chance: 0.15 }] },
    ar_hiccup: { name: "Satellite Hiccup", hp: 20, atk: 8, def: 3, wit: 7, spd: 10, exp: 7, gold: 5, colors: ["#e0e0e0", "#4a4a6a", "#ffd040"], size: 1, skills: [{ id: "lunge", chance: 0.2 }], drop: { item: "coffee", chance: 0.2 } },
    ar_ground_loop: { name: "Ground Loop", hp: 50, atk: 7, def: 3, wit: 6, spd: 8, exp: 22, gold: 12, colors: ["#7ad07a", "#1f4a1f", "#e0ffe0"], size: 1, skills: [{ id: "hiss", chance: 0.3 }] },
    ar_clock_skew: { name: "Clock Skew", hp: 46, atk: 7, def: 2, wit: 8, spd: 14, exp: 22, gold: 12, colors: ["#f0a040", "#5a3010", "#fff"], size: 1, skills: [{ id: "doubt", chance: 0.3 }] },
    ar_cable_delay: { name: "Cable Delay", hp: 150, atk: 7, def: 4, wit: 8, spd: 9, exp: 45, gold: 30, colors: ["#3a3a3a", "#c87a20", "#f0f0f0"], size: 2, skills: [{ id: "ar_lag", chance: 0.4 }, { id: "loop", chance: 0.15 }], drop: { item: "energy_drink", chance: 1 } },
    // Act II: Harrow Ridge
    ar_night_static: { name: "Night Static", hp: 26, atk: 9, def: 4, wit: 9, spd: 13, exp: 9, gold: 7, colors: ["#8ab0ff", "#1a2a5a", "#fff"], size: 1, skills: [{ id: "hiss", chance: 0.25 }] },
    ar_ghost: { name: "Ghost Signal", hp: 30, atk: 10, def: 4, wit: 11, spd: 16, exp: 10, gold: 8, colors: ["#e0f0ff", "#6a8aaa", "#ffffff"], size: 1, skills: [{ id: "hiss", chance: 0.3 }], drop: { item: "coffee", chance: 0.2 } },
    ar_multipath: { name: "Multipath", hp: 36, atk: 10, def: 5, wit: 8, spd: 9, exp: 12, gold: 9, colors: ["#a0d0a0", "#2a5a3a", "#fff"], size: 1, skills: [{ id: "spread", chance: 0.25 }] },
    ar_drift: { name: "Drift", hp: 32, atk: 9, def: 4, wit: 10, spd: 7, exp: 11, gold: 8, colors: ["#d0c080", "#5a4a20", "#fff"], size: 1, skills: [{ id: "doubt", chance: 0.25 }] },
    ar_tidy: { name: "The Tidy Explanation", hp: 230, atk: 11, def: 5, wit: 12, spd: 10, exp: 130, gold: 90, colors: ["#f0f0f0", "#3a3a5a", "#c03030"], size: 2,
      // a place to stop thinking: plain hits get explained away; the record (fact) and the log (evidence) land
      plain: 0.6, plainTag: "EXPLAINED", weak: ["fact", "evidence"], resist: ["logic"],
      skills: [{ id: "ar_case_closed", chance: 0.25 }, { id: "ar_corrupt", chance: 0.3 }, { id: "spread", chance: 0.15 }], drop: { item: "first_aid", chance: 1 } },
    // Act II: Cal's forty gigabytes
    ar_blur: { name: "Blurry Light", hp: 40, atk: 11, def: 4, wit: 11, spd: 14, exp: 13, gold: 10, colors: ["#b0ff60", "#2a4a10", "#fff"], size: 1, skills: [{ id: "hiss", chance: 0.3 }] },
    ar_old_map: { name: "Old Map", hp: 48, atk: 11, def: 5, wit: 10, spd: 6, exp: 16, gold: 12, colors: ["#d8c08a", "#6a4a20", "#3a2a10"], size: 1, skills: [{ id: "smear", chance: 0.25 }] },
    ar_handshake: { name: "Handshake", hp: 44, atk: 12, def: 5, wit: 10, spd: 11, exp: 15, gold: 11, colors: ["#c0a0ff", "#3a2a6a", "#fff"], size: 1, skills: [{ id: "doubt", chance: 0.25 }] },
    ar_prophecy: { name: "Prophecy Chain", hp: 55, atk: 12, def: 5, wit: 13, spd: 8, exp: 18, gold: 14, colors: ["#ff6a3a", "#5a1a0a", "#ffe0a0"], size: 1, skills: [{ id: "spread", chance: 0.3 }], drop: { item: "energy_drink", chance: 0.15 } },
    ar_forum: { name: "Forum Thread", hp: 50, atk: 13, def: 5, wit: 12, spd: 12, exp: 17, gold: 13, colors: ["#5a8aff", "#1a2a5a", "#fff"], size: 1, skills: [{ id: "lunge", chance: 0.25 }] },
    ar_version: { name: "The Version You Wanted", hp: 260, atk: 13, def: 6, wit: 14, spd: 11, exp: 320, gold: 200, colors: ["#e8f4ff", "#2a3a5a", "#ff4040"], size: 2,
      // it pads itself with the comfortable version (DEF up); checking it against the record (fact) knocks that off
      strip: ["fact"], stripMsg: "Checked against the record. The padding comes off.",
      skills: [{ id: "ar_shot_back", chance: 0.25 }, { id: "ar_four_thousand", chance: 0.2 }, { id: "ar_wanted", chance: 0.25 }], drop: { item: "field_notes", chance: 1 } },
    // Act V: the Echo Chamber
    ar_echo: { name: "Echo", hp: 140, atk: 22, def: 9, wit: 22, spd: 14, exp: 47, gold: 35, colors: ["#9aa0b0", "#3a3f4a", "#fff"], size: 1, skills: [{ id: "hiss", chance: 0.3 }] },
    ar_dox: { name: "Doxxer", hp: 150, atk: 24, def: 9, wit: 22, spd: 18, exp: 50, gold: 38, colors: ["#30d0a0", "#0a3a2a", "#fff"], size: 1, skills: [{ id: "smear", chance: 0.3 }] },
    ar_hot_take: { name: "Hot Take", hp: 160, atk: 25, def: 10, wit: 20, spd: 15, exp: 53, gold: 40, colors: ["#ff5020", "#5a1000", "#ffe060"], size: 1, skills: [{ id: "lunge", chance: 0.3 }], drop: { item: "first_aid", chance: 0.15 } },
    ar_shill: { name: "\"Shill!\"", hp: 130, atk: 23, def: 9, wit: 24, spd: 20, exp: 43, gold: 33, colors: ["#ffd040", "#4a3a00", "#fff"], size: 1, skills: [{ id: "doubt", chance: 0.3 }] },
    ar_clip: { name: "Out-of-Context Clip", hp: 175, atk: 26, def: 10, wit: 24, spd: 10, exp: 58, gold: 44, colors: ["#ff3a8a", "#4a0a2a", "#fff"], size: 1, skills: [{ id: "spread", chance: 0.3 }] },
    ar_replies: { name: "Ten Thousand Replies", hp: 1100, atk: 27, def: 11, wit: 27, spd: 14, exp: 720, gold: 500, colors: ["#d0d4dc", "#202430", "#ff3030"], size: 2,
      // you don't win this, you stop it being about you: replies keep arriving; the thread itself is the target
      summonMsg: "Another reply arrives.",
      skills: [{ id: "ar_more_replies", chance: 0.3 }, { id: "ar_pile_on", chance: 0.25 }, { id: "ar_ratio", chance: 0.2 }, { id: "loop", chance: 0.1 }], drop: { item: "trauma_kit", chance: 1 } },
    ar_reply: { name: "Reply", hp: 40, atk: 22, def: 8, wit: 22, spd: 16, exp: 0, gold: 0, dp: 0, colors: ["#d0d4dc", "#5a2030", "#ffffff"], size: 1, weak: ["cold"], resist: ["warmth"],
      skills: [{ id: "doubt", chance: 0.25 }], desc: "One of ten thousand. It has not read the post. It has an opinion about the post." },
    // Act VI: the Drop
    ar_deepfake: { name: "Deepfake", hp: 170, atk: 25, def: 10, wit: 26, spd: 15, exp: 57, gold: 43, colors: ["#f0c8a0", "#5a3a2a", "#80ffff"], size: 1, skills: [{ id: "hiss", chance: 0.3 }] },
    ar_leak: { name: "Anonymous Leak", hp: 160, atk: 26, def: 10, wit: 24, spd: 18, exp: 53, gold: 40, colors: ["#e0e0e0", "#1a1a1a", "#40ff40"], size: 1, skills: [{ id: "lunge", chance: 0.3 }] },
    ar_forgery: { name: "Forgery", hp: 185, atk: 26, def: 11, wit: 24, spd: 10, exp: 62, gold: 46, colors: ["#f4ecd0", "#5a4a2a", "#c03030"], size: 1, skills: [{ id: "smear", chance: 0.3 }], drop: { item: "field_notes", chance: 0.1 } },
    ar_debunker: { name: "Reflexive Debunker", hp: 150, atk: 24, def: 10, wit: 28, spd: 16, exp: 50, gold: 38, colors: ["#a0a0ff", "#20205a", "#fff"], size: 1, skills: [{ id: "doubt", chance: 0.3 }] },
    ar_overload: { name: "Overload", hp: 200, atk: 28, def: 11, wit: 26, spd: 8, exp: 67, gold: 50, colors: ["#ffffff", "#808080", "#ff00ff"], size: 1, skills: [{ id: "spread", chance: 0.3 }] },
    ar_confession: { name: "The Confession", hp: 480, atk: 27, def: 11, wit: 28, spd: 15, exp: 760, gold: 520, dp: 254, colors: ["#e8c0a0", "#20304a", "#a0ffff"], size: 2,
      skills: [{ id: "ar_uncanny", chance: 0.3 }, { id: "doubt", chance: 0.2 }, { id: "ar_pile_on", chance: 0.15 }], drop: { item: "trauma_kit", chance: 1 } },
    ar_final_report: { name: "The Final Report", hp: 1150, atk: 28, def: 12, wit: 28, spd: 12, exp: 950, gold: 650, colors: ["#f8f4e8", "#1a2a4a", "#c8a030"], size: 2,
      // in order, with an index: it acts in a fixed order and says what comes next; checking it (evidence) takes the letterhead off
      pattern: ["ar_letterhead", "ar_redact", "smear", "fight", "ar_conclusions", "fight"], announce: true, strip: ["evidence"], stripMsg: "Checked. The letterhead comes off.",
      skills: [{ id: "ar_letterhead", chance: 0.2 }, { id: "ar_redact", chance: 0.3 }, { id: "smear", chance: 0.2 }], drop: { item: "care_package", chance: 1 } },
  });
  Object.assign(G.troops, {
    ar_t_static1: ["ar_static"], ar_t_static2: ["ar_static", "ar_static"], ar_t_hum: ["ar_hum", "ar_static"],
    ar_t_rumor: ["ar_rumor", "ar_rumor"], ar_t_hiccup: ["ar_hiccup"],
    ar_t_ground: ["ar_ground_loop"], ar_t_skew: ["ar_clock_skew"], ar_t_cable: ["ar_cable_delay"],
    ar_t_h1: ["ar_night_static", "ar_night_static"], ar_t_h2: ["ar_ghost", "ar_drift"], ar_t_h3: ["ar_multipath", "ar_night_static"],
    ar_t_h4: ["ar_ghost", "ar_ghost", "ar_drift"], ar_t_tidy: ["ar_tidy"],
    ar_t_g1: ["ar_blur", "ar_blur"], ar_t_g2: ["ar_old_map", "ar_handshake"], ar_t_g3: ["ar_prophecy", "ar_forum"],
    ar_t_g4: ["ar_blur", "ar_handshake", "ar_forum"], ar_t_g5: ["ar_old_map", "ar_prophecy", "ar_blur"], ar_t_version: ["ar_version"],
    ar_t_e1: ["ar_echo", "ar_echo", "ar_shill"], ar_t_e2: ["ar_dox", "ar_hot_take"], ar_t_e3: ["ar_clip", "ar_echo"],
    ar_t_e4: ["ar_shill", "ar_shill", "ar_hot_take"], ar_t_replies: ["ar_replies"],
    ar_t_r1: ["ar_deepfake", "ar_leak"], ar_t_r2: ["ar_forgery", "ar_debunker"], ar_t_r3: ["ar_overload", "ar_leak"],
    ar_t_r4: ["ar_debunker", "ar_debunker", "ar_deepfake"], ar_t_confession: ["ar_confession"], ar_t_report: ["ar_final_report"],
  });

  // ===========================================================================
  // MAP: ARDEN (town, 64 x 44)
  // ===========================================================================
  const A = Grid(64, 44, ".");
  for (let y = 1; y < 43; y++) for (let x = 1; x < 63; x++) { const r = rnd(x, y, 21); if (r < 0.035) A.set(x, y, "T"); else if (r < 0.06) A.set(x, y, "w"); }
  for (let y = 1; y <= 12; y++) for (let x = 34; x <= 62; x++) if (rnd(x, y, 22) < 0.22) A.set(x, y, "T");     // north-east woods
  for (let y = 1; y <= 5; y++) for (let x = 1; x <= 23; x++) if (rnd(x, y, 23) < 0.25) A.set(x, y, "T");      // north-west woods
  A.rect(1, 35, 62, 8, ","); for (let y = 35; y <= 42; y++) for (let x = 1; x <= 62; x++) if (rnd(x, y, 24) < 0.07) A.set(x, y, "T");
  A.hline(1, 62, 39, "~");                                    // Tanner Creek
  A.hline(0, 63, 0, "T"); A.hline(0, 63, 43, "T"); A.vline(0, 0, 43, "T"); A.vline(63, 0, 43, "T");
  // streets
  A.hline(1, 62, 19, '"'); A.hline(0, 63, 20, "="); A.hline(0, 63, 21, "="); A.hline(1, 62, 22, '"'); // Main Street
  A.vline(31, 6, 18, "="); A.vline(32, 6, 18, "=");          // Plant Road
  A.hline(2, 30, 11, "=");                                   // Foundry Lane
  A.vline(27, 23, 32, "="); A.vline(28, 23, 32, "=");        // Mill Street
  A.hline(1, 62, 33, '"'); A.hline(1, 62, 34, "=");          // Maple Street
  A.vline(57, 23, 32, "="); A.vline(58, 23, 32, "=");        // East Street
  A.vline(44, 35, 43, ":"); A.vline(45, 35, 43, ":");        // County Road 19 south (bridge over the creek)
  // clear building lots
  A.rect(1, 12, 62, 7, "."); A.rect(1, 6, 30, 5, "."); A.rect(24, 1, 16, 5, "."); A.rect(1, 27, 26, 6, ".");
  // north side of Main Street (doors on y18)
  const dService = bldg(A, 2, 14, 7, 5, 3), dLantern = bldg(A, 10, 14, 7, 5, 3), dChurch = bldg(A, 18, 12, 8, 7, 4);
  const dMart = bldg(A, 35, 14, 6, 5, 2), dBakery = bldg(A, 42, 14, 5, 5, 2), dBank = bldg(A, 48, 14, 6, 5, 3), dMotel = bldg(A, 55, 13, 7, 6, 3);
  A.set(22, 12, "A");                                        // the steeple
  // Foundry Lane (doors on y10)
  const dDuplexA = bldg(A, 3, 6, 6, 5, 2), dEvan = bldg(A, 11, 6, 6, 5, 3), dDuplexC = bldg(A, 19, 6, 6, 5, 2);
  // Arden Field Systems at the head of Plant Road
  const dLab = bldg(A, 25, 1, 14, 5, 6); A.set(29, 5, "D");   // the break room's side door (tn_break_room lands at 29,6)
  A.hline(26, 30, 7, "f"); A.hline(33, 40, 7, "f");
  // Plant Road, again: the lot clearing above paints grass over its lower half, so redraw it from Main Street
  // up to the lab gate, with a sidewalk, two lamps and a street sign by the corner so the turn reads from Main.
  // (The sign sits a tile off the road on purpose: a console tile touching road or sidewalk draws as a payphone.)
  A.vline(31, 12, 18, "="); A.vline(32, 12, 18, "=");
  A.vline(30, 8, 10, '"'); A.vline(30, 12, 18, '"');
  A.set(30, 9, "L"); A.set(30, 15, "L");
  const plantSign = [34, 17]; A.set(...plantSign, "E");
  // Maple Street (doors on y32)
  const dMercer = bldg(A, 4, 28, 7, 5, 3), dHale = bldg(A, 13, 28, 6, 5, 2), dHouse3 = bldg(A, 19, 28, 6, 5, 3);
  A.hline(3, 11, 27, "f");
  // Mercer Green
  A.rect(33, 24, 22, 8, "."); A.hline(33, 54, 28, ":"); A.vline(43, 23, 31, ":");
  A.rect(48, 25, 3, 2, "~");
  for (const [x, y] of [[33, 24], [54, 24], [33, 31], [54, 31], [38, 25], [51, 30]]) A.set(x, y, "T");
  for (const [x, y] of [[36, 26], [40, 30], [49, 29]]) A.set(x, y, "b");
  for (const [x, y] of [[35, 30], [36, 30], [46, 25], [52, 27], [53, 27], [39, 24]]) A.set(x, y, "w");
  const board = [42, 23]; A.set(...board, "E");                // E outdoors = the corkboard
  // street furniture. Lamps stand on the verge, beside the sidewalks, never on them: Main Street's north lamps
  // sit in the gaps between the shopfronts (row 18), the south ones on the grass below the sidewalk (row 23).
  for (const x of [9, 33, 41, 47, 54]) A.set(x, 18, "L");
  for (const x of [6, 20, 40, 60]) A.set(x, 23, "L");
  // Main and Mill: three signal poles (qar_traffic_light). North-west by the church lot, and one each side of
  // Mill Street on the south corners. The south-west pole carries the crosswalk button.
  const signals = { nw: [26, 18], sw: [26, 23], se: [29, 23] };
  for (const p of Object.values(signals)) A.set(...p, "L");
  const booth = [29, 18]; A.set(...booth, "E");
  // the gray sedan waits nose-in at the mouth of the alley beside the Lantern, off the street
  const sedan = [17, 18]; A.set(...sedan, "C"); A.set(47, 21, "C"); A.set(24, 34, "C");
  const tower = [50, 6]; A.set(...tower, "E");
  const sign = [1, 23]; A.set(...sign, "f");
  // finds
  const findNW = [2, 2], findNE = [60, 3], findS = [10, 41], findE = [61, 36], findBack = [61, 12];
  for (const [x, y] of [findNW, findNE, findS, findE, findBack]) { A.rect(x - 1, y - 1, 3, 3, (y > 39 || (y > 34 && y < 39)) ? "," : "."); }
  A.set(...findNW, "E"); A.set(...findNE, "E"); A.set(...findS, "E"); A.set(...findE, "E"); A.set(...findBack, "E");
  A.hline(1, 62, 39, "~"); A.set(44, 39, "_"); A.set(45, 39, "_");  // plank bridge over the creek
  for (let x = 0; x < 64; x++) { A.set(x, 0, "T"); A.set(x, 43, x === 44 || x === 45 ? ":" : "T"); }
  for (let y = 0; y < 44; y++) { if (y !== 20 && y !== 21) { A.set(0, y, "T"); A.set(63, y, "T"); } }

  const out = (d) => [d[0], d[1] + 1];
  G.maps.arden = {
    name: "Arden", music: "town", tiles: A.rows(), entry: [1, 20],
    markers: {
      entry: [1, 20], east_in: [62, 21], south_in: [44, 42],
      mercer_out: out(dMercer), lantern_out: out(dLantern), church_out: out(dChurch), service_out: out(dService),
      mart_out: out(dMart), bakery_out: out(dBakery), bank_out: out(dBank), motel_out: out(dMotel), lab_out: out(dLab),
    },
    npcs: [
      { id: "hale", x: 12, y: 32, look: "hale", dir: "down", talk: "ar_hale" },   // on the grass by her house, off the Maple Street sidewalk
      { id: "mailcarrier", x: 33, y: 22, look: "mail", dir: "left", talk: "ar_mail" },   // on her route, on the sidewalk (no wander: it took her into the road)
      { id: "retiree1", x: 46, y: 23, look: "man3", dir: "right", talk: "ar_retirees", cond: "act<5" },
      { id: "retiree2", x: 47, y: 23, look: "martin", dir: "left", talk: "ar_retirees", cond: "act<5" },
      { id: "park_kid", x: 37, y: 28, look: "kid", dir: "down", wander: true, talk: "ar_kid" },
      { id: "park_walker", x: 52, y: 25, look: "woman1", dir: "left", wander: true, talk: "ar_walker" },
      { id: "kid_ceiling", x: 39, y: 29, look: "kid", dir: "up", talk: "ar_kid_ceiling", cond: "act==6" },
      { id: "preacher", x: 41, y: 27, look: "preacher", dir: "down", talk: "ar_preacher", cond: "act==5|act==6" },
      { id: "evan5", x: 15, y: 11, look: "evan", dir: "down", talk: "ar_evan5", cond: "act>=5" },
      { id: "inv1", x: 5, y: 33, look: "agent", dir: "right", talk: "ar_investigators", cond: "act==5&!investigators_done", hour: "8-21", variant: "after hours a5_walk leaves the card in the door" },
      { id: "inv2", x: 8, y: 33, look: "agent", dir: "left", talk: "ar_investigators", cond: "act==5&!investigators_done", hour: "8-21", variant: "after hours a5_walk leaves the card in the door" },
      { id: "foundry_neighbor", x: 6, y: 12, look: "man2", dir: "up", talk: "ar_foundry", cond: "act<7" },
    ],
    events: [
      { x: booth[0], y: booth[1], on: "act", script: "ar_phone_booth" },
      { x: board[0], y: board[1], on: "act", script: "ar_park_board" },
      { x: sedan[0], y: sedan[1], on: "act", script: "ar_sedan" },
      { x: tower[0], y: tower[1], on: "act", script: "ar_water_tower" },
      { x: sign[0], y: sign[1], on: "act", script: "ar_town_sign" },
      { x: plantSign[0], y: plantSign[1], on: "act", script: "ar_plant_sign" },
      { x: 7, y: 33, on: "step", script: "ar_leah_back", cond: "leah_out" },   // Tuesday: once you've left the house, Leah's day can go on
      { x: dHale[0], y: dHale[1], on: "act", script: "ar_door_hale" },
      { x: dHouse3[0], y: dHouse3[1], on: "act", script: "ar_door_house3" },
      { x: dEvan[0], y: dEvan[1], on: "act", script: "ar_door_evan" },
      { x: dDuplexA[0], y: dDuplexA[1], on: "act", script: "ar_door_duplex" },
      { x: dDuplexC[0], y: dDuplexC[1], on: "act", script: "ar_door_duplex" },
      { x: 7, y: 33, on: "step", script: "a5_walk", cond: "act==5&!investigators_done" },
      // L1: the Act V arrival plays on Maple Street (any tile of rows 33-34), so the walk to the front walk is walked
      { x: 40, y: 34, area: [1, 33, 62, 34], on: "step", script: "a5_l_maple", cond: "act==5&!a5_question&!investigators_done" },
      chestEv(...findNW, chest("c_ar_nw", "A rusted lunchbox wedged in a tree root. Inside, still sealed: two coffees and a five-dollar bill from 1999.", [["coffee", 2]], 5)),
      chestEv(...findNE, chest("c_ar_ne", "A survey stake and a tackle box somebody forgot on the ridge path. First aid kit, still sealed.", [["first_aid", 1]])),
      chestEv(...findS, chest("c_ar_s", "A cooler by the creek bank. Inside: ice that melted years ago, and a can of energy drink that didn't care.", [["energy_drink", 2]])),
      chestEv(...findE, chest("c_ar_e", "A tarp over a pile of fence posts. Under it, a box of smelling salts from a first-aid station that closed.", [["smelling_salts", 1]])),
      chestEv(...findBack, chest("c_ar_back", "Behind the motel, a crate of returned minibar stock. The motel will not miss it. You leave six dollars on the crate anyway.", [["coffee", 3]], -6)),
    ],
    warps: [
      { x: 0, y: 20, to: "world", at: "arden" }, { x: 0, y: 21, to: "world", at: "arden" },
      { x: 63, y: 20, to: "world", at: "arden" }, { x: 63, y: 21, to: "world", at: "arden" },
      { x: 44, y: 43, to: "world", at: "arden" }, { x: 45, y: 43, to: "world", at: "arden" },
      { x: dMercer[0], y: dMercer[1], to: "mercer_house" },
      { x: dLantern[0], y: dLantern[1], to: "lantern" },
      { x: dChurch[0], y: dChurch[1], to: "church" },
      { x: dService[0], y: dService[1], to: "arden_service" },
      { x: dMart[0], y: dMart[1], to: "arden_mart" },
      { x: dBakery[0], y: dBakery[1], to: "arden_bakery" },
      { x: dBank[0], y: dBank[1], to: "arden_bank" },
      { x: dMotel[0], y: dMotel[1], to: "valley_motel" },
      { x: dLab[0], y: dLab[1], to: "field_lab", cond: "act<5", locked: "fl_badge" },
    ],
  };

  // ===========================================================================
  // INTERIORS
  // ===========================================================================
  // --- The Mercer house ---
  const mh = build([
    "------------------------",
    "-BB_kp-tttE-k__k-kkE_kk-",
    "-!@___-tt__-____-______-",
    "-k____-tt__-____-______-",
    "-_____-____-____-______-",
    "---_----_----_----_-----",
    "-______________________-",
    "-KKEK____cccccc____PP__-",
    "-________cccccc________-",
    "-___j____cccccc____E___-",
    "-_KK_____cccccc________-",
    "-__________%___________-",
    "-----------D------------",
  ], { "!": ["_", "start"], "@": ["_", "intro"], j: ["_", "leah"], "%": ["_", "entry"] });
  G.maps.mercer_house = {
    name: "The Mercer House", music: "home", tiles: ["------------------------", "-BBn_p-x_ym-k__k-kkE_kp-", "-_____-tttt-____-______-", "-rrr__-tttt-____-______-", "-n____-tttt-____-p_____-", "---_----_----_----_-----", "-______________________-", "-KoKuqK___________hhh_p-", "-_______jj_______ccccc_-", "-_______jj_______ccvcc_-", "-________________ccccc_-", "-p_____________________-", "-----------D------------"], entry: mh.pts.entry,
    markers: { start: mh.pts.start, entry: mh.pts.entry, study: [19, 2], bed: [2, 2] },
    npcs: [
      // Act I: Monday morning in front of the kitchen counter (she walks out after the goodbye), Monday night at the table.
      // Tuesday morning she's already gone (leah_out, cleared once you step outside); from then on, the kitchen.
      { id: "leah_am", x: 4, y: 8, look: "leah", dir: "down", talk: "mh_leah", cond: "act==1&!a1_leah_am" },
      { id: "leah_pm", x: 7, y: 9, look: "leah", dir: "right", talk: "mh_leah", cond: "act==1&a1_elise" },
      { id: "leah", x: 4, y: 9, look: "leah", dir: "right", talk: "mh_leah", cond: "act>=2&act<5&!leah_out" },
      { id: "leah5", x: 4, y: 9, look: "leah", dir: "right", talk: "mh_leah5", cond: "act==5&!v_leah" },
      { id: "leah6", x: 4, y: 9, look: "leah", dir: "right", talk: "mh_leah6", cond: "act==6" },
      { id: "leah7", x: 4, y: 9, look: "leah", dir: "right", talk: "mh_leah7", cond: "act>=7" },    ],
    events: [
      { x: 2, y: 2, on: "step", script: "arden_intro", cond: "!intro_done" },
      { x: 2, y: 1, on: "act", script: "mh_bed" }, { x: 1, y: 1, on: "act", script: "mh_bed" },
      { x: 3, y: 7, on: "act", script: "mh_coffee" },
      { x: 19, y: 9, on: "act", script: "mh_tv" },
      { x: 19, y: 1, on: "act", script: "mh_pc" },
      { x: 10, y: 1, on: "act", script: "mh_mirror" },
      { x: 1, y: 7, on: "act", script: "mh_drawer" },
      chestEv(12, 1, chest("c_mh_shelf", "The spare room shelf. Behind the board games: your old field notebooks from the college years, and a first aid kit Leah keeps 'for when you do something.'", [["field_notes", 1], ["first_aid", 1]])),
      { x: 10, y: 11, on: "step", script: "mh_enter5", cond: "act==5&!a5_home" },
      { x: 12, y: 11, on: "step", script: "mh_enter5", cond: "act==5&!a5_home" },
      { x: 11, y: 10, on: "step", script: "mh_enter5", cond: "act==5&!a5_home" },
    ],
    // Act VII, if The Answer is beaten: the first try at the front door sends Orion to bed (tn_idk_door, then tn_idk_night)
    warps: [{ x: 11, y: 12, to: "arden", at: "mercer_out", cond: "act<7|tn_idk_night|!cy_answer_beaten|game_cleared", locked: "tn_idk_door" }],
  };

  // --- Arden Field Systems (the field lab), bench 03 ---
  const fl = build([
    "----------!-----------",
    "-kk________________rk-",
    "-____________________-",
    "-pKaK___klk_____KKhK_-",
    "-____________________-",
    "-____________________-",
    "-_EEE____kk____pp____-",
    "-____________e_u_____-",
    "-__________%_________-",
    "-----------D----------",
  ], { "!": ["D", "back"], a: ["E", "bench"], l: ["E", "logger"], h: ["K", "phone"], r: ["E", "cabinet"], e: ["_", "evan"], u: ["_", "tech"], "%": ["_", "entry"] });
  G.maps.field_lab = {
    name: "Arden Field Systems", music: "lab", tiles: fl.tiles, entry: fl.pts.entry,
    markers: { entry: fl.pts.entry, back_in: [10, 1] },
    npcs: [
      { id: "evan", x: fl.pts.evan[0], y: fl.pts.evan[1], look: "evan", dir: "left", talk: "fl_evan", cond: "act<5" },   // by the door, across the room from bench 03
      { id: "lab_tech", x: fl.pts.tech[0], y: fl.pts.tech[1], look: "scientist", dir: "left", wander: true, talk: "fl_tech" },
    ],
    events: [
      { x: fl.pts.bench[0], y: fl.pts.bench[1], on: "act", script: "fl_bench" },
      { x: fl.pts.logger[0], y: fl.pts.logger[1], on: "act", script: "fl_logger" },
      { x: fl.pts.cabinet[0], y: fl.pts.cabinet[1], on: "act", script: "fl_cabinet" },
      { x: fl.pts.phone[0], y: fl.pts.phone[1], on: "act", script: "fl_phone" },
      { x: 3, y: 6, on: "act", script: "fl_scope" },
      chestEv(10, 6, chest("c_fl_locker", "Your locker. A spare thermos of coffee and the energy drink Evan swears he didn't put there.", [["coffee", 2], ["energy_drink", 1]])),
    ],
    warps: [
      { x: 11, y: 9, to: "arden", at: "lab_out" },
      { x: 10, y: 0, to: "antenna_yard" },
    ],
  };

  // --- The Lantern ---
  const ln = build([
    "----------------------",
    "-E_________a______PKP-",
    "-_KKKKKKKKKKKK_____n_-",
    "-____x__y___z________-",
    "-____________________-",
    "-_PKP__PKP__PKm______-",
    "-____________________-",
    "-p__________________p-",
    "-__________!_________-",
    "-----------D----------",
  ], { a: ["_", "sarah"], n: ["_", "nadia"], x: ["_", "man1"], y: ["_", "man2"], z: ["_", "martin"], m: ["_", "diner"], "!": ["_", "entry"] });
  // Booth Four is the third booth (table at 13,5): Bev holds the seat on its right, where she's sat for thirty years.
  // Martin's cup sits on the counter in front of his stool (12,3): a table tile drawn with a cup on it.
  ln.tiles[2] = ln.tiles[2].slice(0, 12) + "j" + ln.tiles[2].slice(13);
  G.maps.lantern = {
    name: "The Lantern", music: "town", tiles: ln.tiles, entry: ln.pts.entry,
    markers: { entry: ln.pts.entry, booth: [19, 2] },
    npcs: [
      { id: "sarah", x: ln.pts.sarah[0], y: ln.pts.sarah[1], look: "sarah", dir: "down", talk: "ln_sarah" },
      { id: "counter_man1", x: ln.pts.man1[0], y: ln.pts.man1[1], look: "man1", dir: "up", talk: "ln_plates", cond: "act<5" },
      { id: "counter_man2", x: ln.pts.man2[0], y: ln.pts.man2[1], look: "man2", dir: "up", talk: "ln_plates", cond: "act<5" },
      { id: "martin", x: ln.pts.martin[0], y: ln.pts.martin[1], look: "martin", dir: "up", talk: "ln_martin" },
      { id: "booth_woman", x: ln.pts.nadia[0], y: ln.pts.nadia[1], look: "nadia", dir: "down", talk: "ln_booth_woman", cond: "act==1" },
      { id: "nadia", x: ln.pts.nadia[0], y: ln.pts.nadia[1], look: "nadia", dir: "down", talk: "ln_nadia", cond: "act>=2&!party:nadia" },
      { id: "diner_regular", x: ln.pts.diner[0], y: ln.pts.diner[1], look: "woman2", dir: "left", talk: "ln_regular" },
    ],
    events: [
      { x: 1, y: 1, on: "act", script: "ln_terminal" },
      { x: 19, y: 1, on: "act", script: "ln_booth" },
      { x: 8, y: 5, on: "act", script: "ln_placemat" },
    ],
    warps: [{ x: 11, y: 9, to: "arden", at: "lantern_out" }],
  };

  // --- St. Brigid's ---
  const ch = build([
    "--------------------",
    "-p____AAA____-kkk_k-",
    "-______q_____-__E__-",
    "-____________-__r__-",
    "-____________-_____-",
    "-__________________-",
    "-_PPPP____PPPP_____-",
    "-__________________-",
    "-_PPPP____PPPP_____-",
    "-__________________-",
    "-_PPPP____PPPP__k__-",
    "-__________________-",
    "-p_______!________p-",
    "---------D----------",
  ], { q: ["_", "kline"], r: ["k", "box"], "!": ["_", "entry"] });
  G.maps.church = {
    name: "St. Brigid's", music: "church", tiles: ch.tiles, entry: ch.pts.entry, markers: { entry: ch.pts.entry },
    npcs: [
      { id: "kline", x: ch.pts.kline[0], y: ch.pts.kline[1], look: "kline", dir: "down", talk: "ch_kline", cond: "act>=2" },
      { id: "parishioner", x: 12, y: 9, look: "woman3", dir: "up", talk: "ch_parishioner" },
    ],
    events: [
      { x: 16, y: 10, on: "act", script: "ch_bulletin" },
      { x: 7, y: 1, on: "act", script: "ch_altar" },
      { x: 16, y: 2, on: "act", script: "ch_desk" },
      chestEv(ch.pts.box[0], ch.pts.box[1], chest("c_ch_box", "A box marked LOST & FOUND, 2011-PRESENT. Reading glasses, a rosary, a hand warmer still in the packet, and a first aid kit nobody claimed.", [["hand_warmer", 1], ["first_aid", 1]])),
    ],
    warps: [{ x: 9, y: 13, to: "arden", at: "church_out" }],
  };

  // --- Arden Service (Cal Rourke) ---
  const sv = build([
    "--------------------",
    "-kkk____kk-_kkk__E_-",
    "-__________-______g-",
    "-___CC_____-_______-",
    "-___CC______a______-",
    "-_________KKKK_____-",
    "-__________________-",
    "-p________!_______p-",
    "----------D---------",
  ], { a: ["_", "cal"], g: ["K", "bench"], "!": ["_", "entry"] });
  G.maps.arden_service = {
    name: "Arden Service", music: "town", tiles: sv.tiles, entry: sv.pts.entry, markers: { entry: sv.pts.entry, pc: [17, 2] },
    npcs: [{ id: "cal", x: sv.pts.cal[0], y: sv.pts.cal[1], look: "cal", dir: "down", talk: "sv_cal", cond: "!party:cal" }],
    events: [
      { x: 17, y: 1, on: "act", script: "sv_drive" },
      { x: sv.pts.bench[0], y: sv.pts.bench[1], on: "act", script: "sv_bench" },
      { x: 13, y: 1, on: "act", script: "sv_shortwave" },
      chestEv(2, 1, chest("c_sv_tools", "Cal's 'loaner' shelf. A note: TAKE WHAT YOU NEED, BRING BACK WHAT YOU DON'T. You take the energy drinks. You will not be bringing them back.", [["energy_drink", 2], ["smelling_salts", 1]])),
    ],
    warps: [{ x: 10, y: 8, to: "arden", at: "service_out" }],
  };

  // --- Arden Mart ---
  const mt = build([
    "--------------",
    "-kkk_kkk_kkk_-",
    "-__a_________-",
    "-_KKKK__kk_k_-",
    "-____________-",
    "-______!_____-",
    "-------D------",
  ], { a: ["_", "clerk"], "!": ["_", "entry"] });
  G.maps.arden_mart = {
    name: "Arden Mart", music: "town", tiles: mt.tiles, entry: mt.pts.entry, markers: {},
    npcs: [
      { id: "mart_clerk", x: 3, y: 2, look: "clerk", dir: "down", talk: "mt_clerk", cond: "act<5" },
      { id: "mart_clerk5", x: 3, y: 2, look: "clerk", dir: "down", talk: "mt_clerk5", cond: "act>=5" },
    ],
    events: [{ x: 9, y: 1, on: "act", script: "mt_rack" }],
    warps: [{ x: 7, y: 6, to: "arden", at: "mart_out" }],
  };
  // --- Arden Bakery ---
  const bk = build([
    "------------",
    "-kk__a___kk-",
    "-ttKKKKKttt-",
    "-tttttttttt-",
    "-tttt!ttttt-",
    "-----D------",
  ], { a: ["_", "clerk"], "!": ["t", "entry"] });   // tiled shop floor; the ovens and bread racks are props over the k tiles
  G.maps.arden_bakery = {
    name: "Arden Bakery", music: "town", tiles: bk.tiles, entry: bk.pts.entry, markers: {},
    npcs: [{ id: "bakery_clerk", x: 5, y: 1, look: "woman2", dir: "down", talk: "bk_clerk" }],
    events: [{ x: 4, y: 2, on: "act", script: "bk_receipt" }],
    warps: [{ x: 5, y: 5, to: "arden", at: "bakery_out" }],
    props: [{ x: 1, y: 1, t: "oven" }, { x: 2, y: 1, t: "oven" }, { x: 9, y: 1, t: "breadrack" }, { x: 10, y: 1, t: "breadrack" },
      { x: 3, y: 2, t: "pastrycase" }, { x: 4, y: 2, t: "pastrycase" }, { x: 6, y: 2, t: "bread" }, { x: 7, y: 2, t: "register" }],
  };
  // --- Arden Savings & Loan ---
  const bn = build([
    "--------------",
    "-k__a___b__kk-",
    "-cKKKKKKKKKKc-",
    "-cccccccccccc-",
    "-pcccccEccccp-",
    "-------D------",
  ], { a: ["_", "teller"], b: ["_", "teller2"], E: ["c", "entry"] });   // the lobby carpet; teller glass and file cabinets are props
  G.maps.arden_bank = {
    name: "Arden Savings & Loan", music: "town", tiles: bn.tiles, entry: bn.pts.entry, markers: {},
    npcs: [{ id: "teller", x: 4, y: 1, look: "teller", dir: "down", talk: "bn_teller" }],
    events: [chestEv(12, 1, chest("c_bn_jar", "A jar on the counter: FOUND MONEY, HELP YOURSELF, GOD BLESS. You take twenty and feel strange about it.", [], 20))],
    warps: [{ x: 7, y: 5, to: "arden", at: "bank_out" }],
    props: [{ x: 11, y: 1, t: "filecab" }, { x: 12, y: 1, t: "filecab" }, { x: 4, y: 2, t: "teller" }, { x: 8, y: 2, t: "teller" }, { x: 6, y: 2, t: "deskbell" }],
  };
  // --- Valley Motel office ---
  const vm = build([
    "--------------",
    "-vh___a___npE-",                                   // the lobby TV over the brochures, a waiting couch, a cabinet, the ice machine
    "-__KKKKKK____-",
    "-____________-",
    "-p_____!____p-",
    "-------D------",
  ], { a: ["_", "clerk"], "!": ["_", "entry"] });
  G.maps.valley_motel = {
    name: "Valley Motel", music: "town", tiles: vm.tiles, entry: vm.pts.entry, markers: {},
    npcs: [{ id: "motel_clerk", x: 6, y: 1, look: "man3", dir: "down", talk: "vm_clerk" }],
    events: [{ x: 12, y: 1, on: "act", script: "vm_ice" }],
    warps: [{ x: 7, y: 5, to: "arden", at: "motel_out" }],
    props: [{ x: 12, y: 1, t: "icemachine" }, { x: 6, y: 0, t: "keyrack" }, { x: 4, y: 2, t: "deskbell" }, { x: 7, y: 2, t: "register" }],
  };

  // ===========================================================================
  // ARDEN COLLEGE
  // ===========================================================================
  const cg = build([
    "TTTTTTTTTTTTTTTTTTTTTTTTTTTTTT",
    "T............RRRR............T",
    "T.RRRRRR....RRRRRR....RRRRRR.T",
    "T.RRRRRR....RRRRRR....RRRRRR.T",
    "T.#W##W#....#W##W#....#W##W#.T",
    "T.###1##....###2##....##3###.T",
    "T....:.........:........:....T",
    "T....::::::::::::::::::::....T",
    "T.w.....T......:....T.....w..T",
    "T...b..........:.........b...T",
    "T.....T........:......T......T",
    "T..w...........:...........w.T",
    "T.......b......:.....b.......T",
    "T..............:..s..........T",
    "TTTTTTTTTTTTTT!!!TTTTTTTTTTTTT",
  ], { "1": ["D", "physics"], "2": ["D", "obs"], "3": ["D", "lib"], "!": [":", "exit"], s: ["E", "sign"] });   // a console on the lawn draws as a signboard
  G.maps.college = {
    name: "Arden College", music: "town", tiles: cg.tiles, entry: [15, 13],
    markers: { entry: [15, 13], obs_out: [15, 6], lib_out: [24, 6] },
    npcs: [
      { id: "student1", x: 10, y: 9, look: "student", dir: "right", wander: true, talk: "cg_student" },
      { id: "student2", x: 21, y: 11, look: "woman1", dir: "left", talk: "cg_student2" },
    ],
    events: [
      { x: cg.pts.physics[0], y: cg.pts.physics[1], on: "act", script: "cg_physics" },
      { x: cg.pts.sign[0], y: cg.pts.sign[1], on: "act", script: "cg_sign" },
    ],
    warps: [
      ...cg.all.exit.map(([x, y]) => ({ x, y, to: "world", at: "college" })),
      { x: cg.pts.obs[0], y: cg.pts.obs[1], to: "observatory" },
      { x: cg.pts.lib[0], y: cg.pts.lib[1], to: "college_library" },
    ],
  };
  const ob = build([
    "------------------",
    "-kk____EsE_____kk-",
    "-________________-",
    "-_KKE____________-",
    "-____a___________-",
    "-________________-",
    "-kk__________p_kk-",
    "-_______!________-",
    "--------D---------",
  ], { a: ["_", "elise"], s: ["a", "scope"], "!": ["_", "entry"] });   // the 16-inch: a white tube on its pier, between the eyepiece and the reduction PC
  G.maps.observatory = {
    name: "Warren Observatory", music: "lab", tiles: ob.tiles, entry: ob.pts.entry, markers: {},
    npcs: [
      { id: "elise", x: 5, y: 4, look: "elise", dir: "down", talk: "ob_elise", cond: "act>=2&!party:elise" },
      // Act VI, the fit: Elise steps out of the party to her own desk for the scene (a6_fit), then falls back in
      { id: "elise_fit", x: 6, y: 3, look: "elise", dir: "left", talk: "ob_desk", cond: "a6_fit_on&party:elise" },
    ],
    events: [
      { x: 4, y: 3, on: "act", script: "ob_desk" },
      { x: 8, y: 1, on: "act", script: "ob_scope" },
      chestEv(15, 6, chest("c_ob_shelf", "A shelf of journals and, behind them, Elise's emergency supply: instant coffee and a box of energy drinks with a sticky note reading NOT FOR STUDENTS.", [["energy_drink", 2], ["coffee", 2]])),
    ],
    warps: [{ x: 8, y: 8, to: "college", at: "obs_out" }],
    props: [{ x: 8, y: 1, t: "telescope" }],
  };
  const lb = build([
    "------------------",
    "-kkkk_kkkk_kkkk_k-",
    "-________________-",
    "-kkkk_kkkk_kkkk__-",
    "-__a_____________-",
    "-_KKK_____E__E___-",
    "-________________-",
    "-p______!_______p-",
    "--------D---------",
  ], { a: ["_", "librarian"], "!": ["_", "entry"] });
  G.maps.college_library = {
    name: "Arden College Library", music: "town", tiles: lb.tiles, entry: lb.pts.entry, markers: {},
    npcs: [{ id: "librarian", x: 3, y: 4, look: "librarian", dir: "down", talk: "lb_librarian" }],
    events: [
      { x: 10, y: 5, on: "act", script: "lb_terminal" },
      { x: 13, y: 5, on: "act", script: "lb_terminal2" },
      chestEv(16, 1, chest("c_lb_shelf", "Reference, polar expeditions. Somebody has left a bookmark in every Byrd book on the shelf. Behind them, a lost-and-found bag: field notes, unlabelled.", [["field_notes", 1]])),
    ],
    warps: [{ x: 8, y: 8, to: "college", at: "lib_out" }],
  };

  // ===========================================================================
  // DUNGEON: THE ANTENNA YARD (Act I) behind the field lab
  // ===========================================================================
  const ay = DG(36, 24, "T");
  ay.room("gate", 14, 18, 8, 5, ":"); ay.room("yard", 12, 9, 12, 6, ":"); ay.room("tower", 13, 1, 10, 6, ":");
  ay.room("shed", 2, 15, 9, 6, "."); ay.room("trench", 25, 15, 9, 6, ","); ay.room("spur", 2, 3, 8, 7, ",");
  ay.room("east", 26, 3, 8, 7, ".");
  for (const [a, b] of [["gate", "yard"], ["gate", "shed"], ["gate", "trench"], ["yard", "tower"], ["yard", "spur"], ["yard", "east"]]) ay.link(a, b, ":");
  ay.deco("yard", (i, j) => (j % 2 === 0 && i % 3 !== 2 ? "E" : null));
  ay.deco("trench", (i, j) => (j === 1 && i > 0 ? "f" : null));
  ay.deco("tower", (i, j) => (i === 2 && j <= 1 ? "E" : null));
  for (let x = 0; x < 36; x++) { ay.set(x, 0, "f"); ay.set(x, 23, "f"); } for (let y = 0; y < 24; y++) { ay.set(0, y, "f"); ay.set(35, y, "f"); }
  const ayExit = [18, 23]; ay.set(...ayExit, ":"); // a gap in the fence (the way back to the lab), not a building door
  const ayMast = ay.at("tower", 5, 2); ay.set(...ayMast, "E");
  const ayC1 = ay.at("shed", 2, 2), ayC2 = ay.at("spur", 2, 2), ayC3 = ay.at("east", 5, 4), ayC4 = ay.at("trench", 6, 3);
  for (const p of [ayC1, ayC2, ayC3, ayC4]) ay.set(...p, "E");
  G.maps.antenna_yard = {
    name: "Antenna Yard", music: "dungeon", tiles: ay.rows(), entry: [18, 22], markers: { entry: [18, 22] },
    encounters: { rate: 0.07, troops: ["ar_t_static1", "ar_t_static2", "ar_t_hum", "ar_t_rumor", "ar_t_hiccup"], tiles: ":.," },
    npcs: [],
    events: [
      { x: ayMast[0], y: ayMast[1], on: "act", script: "ay_mast" },
      { x: 18, y: 21, on: "step", script: "ay_enter", cond: "!ay_seen" },
      chestEv(...ayC1, chest("c_ay1", "A cabinet in the shed: spare connectors, a heat gun, and somebody's emergency coffee.", [["coffee", 2]])),
      chestEv(...ayC2, chest("c_ay2", "A junction box in the long grass. Inside, wrapped in a bread bag: a first aid kit and twelve dollars in quarters.", [["first_aid", 1]], 12)),
      chestEv(...ayC3, chest("c_ay3", "An old receiver cabinet, decommissioned. On top, an energy drink with Evan's name on it in marker.", [["energy_drink", 1]])),
      chestEv(...ayC4, chest("c_ay4", "A cable spool at the end of the trench. Under it, a dry bag with a coffee and a pair of smelling salts.", [["coffee", 1], ["smelling_salts", 1]])),
    ],
    warps: [{ x: ayExit[0], y: ayExit[1], to: "field_lab", at: "back_in" }],
  };

  // ===========================================================================
  // DUNGEON: HARROW RIDGE OBSERVATORY (Act II). Exterior at night, the station, the sub-basement.
  // ===========================================================================
  const hr = DG(46, 32, "^");
  for (let y = 0; y < 32; y++) for (let x = 0; x < 46; x++) if (rnd(x, y, 31) < 0.3) hr.set(x, y, "T");
  hr.room("gate", 19, 25, 8, 6, ":"); hr.room("center", 17, 15, 12, 7, ".");
  hr.room("field_w", 3, 17, 12, 8, ","); hr.room("field_e", 31, 17, 12, 8, ",");
  hr.room("shed", 3, 4, 10, 7, "."); hr.room("dish", 32, 3, 11, 9, ",");
  hr.room("front", 16, 8, 14, 4, ".");
  for (const [a, b, v] of [["gate", "center", 1], ["center", "field_w"], ["center", "field_e"], ["center", "front", 1], ["field_w", "shed", 1], ["field_e", "dish", 1], ["front", "shed"]]) hr.link(a, b, ":", v);
  hr.deco("field_w", (i, j) => (i % 3 === 0 && j % 2 === 0 ? "E" : null));
  hr.deco("field_e", (i, j) => (i % 3 === 1 && j % 2 === 1 ? "E" : null));
  hr.deco("dish", (i, j, w, h) => (i >= 2 && i <= 4 && j >= 1 && j <= 3 ? "E" : null));
  // the station building, above the front clearing
  hr.rect(17, 2, 12, 4, "R"); for (let i = 0; i < 12; i++) { hr.set(17 + i, 6, i % 3 === 1 ? "W" : "#"); hr.set(17 + i, 7, "#"); }
  const hrDoor = [22, 7]; hr.set(...hrDoor, "D");
  for (let x = 19; x <= 26; x++) { hr.set(x, 31, ":"); }
  const hrC1 = hr.at("shed", 2, 4), hrC2 = hr.at("dish", 8, 6), hrC3 = hr.at("field_w", 9, 5), hrC4 = hr.at("field_e", 2, 5);
  for (const p of [hrC1, hrC2, hrC3, hrC4]) hr.set(...p, "E");
  G.maps.harrow_ridge = {
    name: "Harrow Ridge", music: "tense", tiles: hr.rows(), entry: [22, 29],   // T0: real sky (was dark: true)
    markers: { entry: [22, 29], station_out: [hrDoor[0], hrDoor[1] + 1] },
    encounters: { rate: 0.07, troops: ["ar_t_h1", "ar_t_h2", "ar_t_h3", "ar_t_h4"], tiles: ".,:" },
    npcs: [],
    events: [
      { x: 22, y: 28, on: "step", script: "hr_enter", cond: "!hr_seen" },
      { x: 23, y: 28, on: "step", script: "hr_enter", cond: "!hr_seen" },
      chestEv(...hrC1, chest("c_hr1", "A generator shed. Diesel smell, a logbook of refuelling, and a first-aid box bolted to the wall.", [["first_aid", 2]])),
      chestEv(...hrC2, chest("c_hr2", "The big dish's control box. Someone left a thermos and a pack of smelling salts on top, like an offering.", [["coffee", 2], ["smelling_salts", 1]])),
      chestEv(...hrC3, chest("c_hr3", "An equipment hut in the west array, padlock rusted open. Field rations and an energy drink.", [["energy_drink", 2]])),
      chestEv(...hrC4, chest("c_hr4", "A weatherproof case by the east array. Inside: a calibration log from 1988 and forty dollars someone was going to need.", [["field_notes", 1]], 40)),
    ],
    warps: [
      { x: hrDoor[0], y: hrDoor[1], to: "harrow_station" },
      ...[19, 20, 21, 22, 23, 24, 25, 26].map((x) => ({ x, y: 31, to: "world", at: "harrow" })),
    ],
  };
  const hs = build([
    "----------------------",
    "-EEEE__kk-EE__EEE____-",
    "-__a_____-___________-",
    "-_KKK____-____m______-",
    "-________-___________-",
    "-________-___________-",
    "-____________________-",
    "-p___________X______p-",
    "-__________!_________-",
    "-----------D----------",
  ], { a: ["_", "operator"], m: ["E", "maser"], X: ["X", "stairs"], "!": ["_", "entry"] });
  G.maps.harrow_station = {
    name: "Harrow Ridge Station", music: "lab", tiles: hs.tiles, entry: hs.pts.entry,
    // stairs_up lands beside the down-stairs (13,7), not on top of it; the service stair comes up in the east room
    markers: { entry: hs.pts.entry, stairs_up: [14, 7], service_up: [18, 4] },
    npcs: [{ id: "operator", x: hs.pts.operator[0], y: hs.pts.operator[1], look: "operator", dir: "down", talk: "hs_operator" }],
    events: [
      { x: hs.pts.maser[0], y: hs.pts.maser[1], on: "act", script: "hs_maser" },
      { x: 1, y: 1, on: "act", script: "hs_rack" },
      chestEv(7, 1, chest("c_hs_shelf", "The break-room shelf: a tin of cookies that is actually a tin of cookies, and two energy drinks.", [["energy_drink", 2]])),
    ],
    warps: [
      { x: 11, y: 9, to: "harrow_ridge", at: "station_out" },
      { x: hs.pts.stairs[0], y: hs.pts.stairs[1], to: "harrow_basement" },
    ],
  };
  const hb = DG(40, 28, "-");
  hb.room("landing", 2, 2, 8, 6, "t"); hb.room("hall", 13, 2, 12, 6, "t"); hb.room("flood", 28, 2, 10, 8, "t");
  hb.room("tapes", 2, 11, 10, 8, "t"); hb.room("records", 15, 11, 11, 8, "t"); hb.room("pump", 29, 13, 9, 6, "t");
  hb.room("cage", 13, 21, 14, 6, "t"); hb.room("side", 30, 21, 8, 6, "t");
  for (const [a, b, v] of [["landing", "hall"], ["hall", "flood"], ["landing", "tapes", 1], ["hall", "records", 1], ["records", "cage", 1], ["flood", "pump", 1], ["pump", "side", 1], ["side", "cage"], ["tapes", "records"]]) hb.link(a, b, "t", v);
  hb.deco("hall", (i, j) => (j % 2 === 0 && i % 4 !== 3 ? "k" : null));
  hb.deco("tapes", (i, j) => (i % 2 === 0 && j !== 2 ? "E" : null));
  hb.deco("records", (i, j) => (j % 2 === 1 && i % 3 !== 2 ? "k" : null));
  hb.deco("flood", (i, j) => (rnd(i, j, 41) < 0.35 ? "~" : null));
  hb.deco("pump", (i, j) => (i === 1 ? "E" : null));
  hb.deco("cage", (i, j) => (j === 0 && i % 2 === 0 ? "k" : null));
  const hbStairs = hb.at("landing", 1, 1); hb.set(...hbStairs, "X");
  const hbCage = hb.at("cage", 7, 1); hb.set(...hbCage, "k");
  const hbExit = hb.at("cage", 12, 4); hb.set(...hbExit, "X");
  const hbC1 = hb.at("tapes", 8, 1), hbC2 = hb.at("flood", 8, 6), hbC3 = hb.at("pump", 7, 1), hbC4 = hb.at("side", 6, 4), hbC5 = hb.at("records", 9, 6);
  for (const p of [hbC1, hbC2, hbC3, hbC4, hbC5]) hb.set(...p, "k");
  G.maps.harrow_basement = {
    name: "Harrow Ridge Sub-Basement", music: "dungeon", dark: true, tiles: hb.rows(), entry: [hbStairs[0] + 1, hbStairs[1]],
    markers: { entry: [hbStairs[0] + 1, hbStairs[1]] },
    encounters: { rate: 0.08, troops: ["ar_t_h1", "ar_t_h2", "ar_t_h3", "ar_t_h4"], tiles: "t" },
    npcs: [],
    events: [
      { x: hbCage[0], y: hbCage[1], on: "act", script: "hb_cage" },
      chestEv(...hbC1, chest("c_hb1", "A tape rack labelled 1991-1993. Behind the tapes, the night shift's stash: two first aid kits and a deck of cards.", [["first_aid", 2]])),
      chestEv(...hbC2, chest("c_hb2", "A filing cabinet, the bottom drawer rusted from the flood. The top drawer is dry: field notes, somebody's, and an energy drink.", [["field_notes", 1], ["energy_drink", 1]])),
      chestEv(...hbC3, chest("c_hb3", "The sump pump's maintenance box. Smelling salts, for reasons you would rather not know.", [["smelling_salts", 2]])),
      chestEv(...hbC4, chest("c_hb4", "Boxes marked SURPLUS, CONFERENCE 2016. Lanyards, a tote bag, and sixty dollars in unredeemed per diem.", [["coffee", 2]], 60)),
      chestEv(...hbC5, chest("c_hb5", "A records shelf: 'MAINTENANCE, MASER, 1979-'. Tucked in the binder, a hand warmer and a coffee voucher for a diner that closed.", [["hand_warmer", 1]])),
    ],
    warps: [
      { x: hbStairs[0], y: hbStairs[1], to: "harrow_station", at: "stairs_up" },
      { x: hbExit[0], y: hbExit[1], to: "harrow_station", at: "service_up", cond: "has:harrow_logs", locked: "hb_exit_locked" },
    ],
  };

  // ===========================================================================
  // DUNGEON: FORTY GIGABYTES (Act II). Cal's drive, as a place.
  // ===========================================================================
  const fg = DG(50, 36, "V");
  fg.room("root", 21, 29, 9, 5, "_"); fg.room("boring", 35, 29, 9, 5, "t");
  fg.room("ufo", 3, 23, 11, 9, "_"); fg.room("maps", 3, 9, 12, 10, "_"); fg.room("societies", 19, 15, 12, 9, "c");
  fg.room("prophecy", 35, 14, 12, 9, "t"); fg.room("forum", 36, 2, 11, 8, "t"); fg.room("highjump", 17, 2, 16, 8, "*");
  for (const [a, b, v] of [["root", "ufo"], ["root", "boring"], ["root", "societies", 1], ["ufo", "maps", 1], ["maps", "societies"], ["societies", "prophecy"], ["prophecy", "forum", 1], ["forum", "highjump"], ["maps", "highjump", 1]]) fg.link(a, b, "t", v);
  fg.deco("ufo", (i, j) => (j % 2 === 1 && i % 3 === 1 ? "E" : null));
  fg.deco("maps", (i, j) => (j % 2 === 0 && i % 4 !== 3 ? "k" : null));
  fg.deco("societies", (i, j) => (j % 2 === 1 && i % 5 !== 4 ? "P" : null));
  fg.deco("prophecy", (i, j) => (i % 3 === 2 && j % 2 === 0 ? "A" : null));
  fg.deco("forum", (i, j) => (j === 1 && i % 2 === 0 ? "E" : null));
  fg.deco("highjump", (i, j) => (rnd(i, j, 51) < 0.25 ? "i" : null));
  // the BORING room: filing shelves along its back wall, and one gray folder on a desk in the middle
  for (let x = 36; x <= 42; x++) fg.set(x, 29, "k");
  const fgExit = fg.at("root", 4, 4); fg.set(...fgExit, "X");
  const fgBoring = fg.at("boring", 4, 2); fg.set(...fgBoring, "K");
  // the HIGHJUMP terminal stands on a patch of ice, so it draws as a terminal and not as a signboard on grass
  const fgBoss = fg.at("highjump", 8, 1); fg.set(...fgBoss, "E");
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) fg.set(fgBoss[0] + dx, fgBoss[1] + dy, "i");
  const fgBack = fg.at("highjump", 14, 6); fg.set(...fgBack, "X");
  const fgL = { ufo: fg.at("ufo", 1, 1), maps: fg.at("maps", 1, 1), soc: fg.at("societies", 1, 1), pro: fg.at("prophecy", 10, 1), forum: fg.at("forum", 9, 6) };
  const fgC = [fg.at("ufo", 9, 7), fg.at("maps", 10, 8), fg.at("societies", 10, 7), fg.at("prophecy", 1, 7), fg.at("forum", 1, 1)];
  for (const p of Object.values(fgL)) fg.set(...p, "E");
  for (const p of fgC) fg.set(...p, "k");
  G.maps.forty_gigs = {
    name: "Forty Gigabytes", music: "dungeon", tiles: fg.rows(), entry: [fgExit[0], fgExit[1] - 1],
    markers: { entry: [fgExit[0], fgExit[1] - 1], root: [fgExit[0], fgExit[1] - 1] },
    encounters: { rate: 0.08, troops: ["ar_t_g1", "ar_t_g2", "ar_t_g3", "ar_t_g4", "ar_t_g5"], tiles: "_tc*i" },
    npcs: [],
    events: [
      { x: fgExit[0], y: fgExit[1] - 1, on: "step", script: "fg_enter", cond: "!fg_seen" },
      { x: fgExit[0] - 1, y: fgExit[1] - 1, on: "step", script: "fg_enter", cond: "!fg_seen" },
      { x: fgExit[0] + 1, y: fgExit[1] - 1, on: "step", script: "fg_enter", cond: "!fg_seen" },
      { x: fgBoring[0], y: fgBoring[1], on: "act", script: "fg_boring" },
      { x: fgBoss[0], y: fgBoss[1], on: "act", script: "fg_boss" },
      { x: fgL.ufo[0], y: fgL.ufo[1], on: "act", script: "fg_lore_ufo" },
      { x: fgL.maps[0], y: fgL.maps[1], on: "act", script: "fg_lore_maps" },
      { x: fgL.soc[0], y: fgL.soc[1], on: "act", script: "fg_lore_soc" },
      { x: fgL.pro[0], y: fgL.pro[1], on: "act", script: "fg_lore_pro" },
      { x: fgL.forum[0], y: fgL.forum[1], on: "act", script: "fg_lore_forum" },
      chestEv(...fgC[0], chest("c_fg1", "/UFO/misc/DONT_DELETE. Inside: a scanned coupon for a free pie at the Lantern, which Sarah will honor because she honors everything.", [["ar_pie", 2]])),
      chestEv(...fgC[1], chest("c_fg2", "/MAPS/hi_res. A folder of 600 dpi scans and, for some reason, Cal's tax return. You close it fast. A first aid kit icon. It works.", [["first_aid", 2]])),
      chestEv(...fgC[2], chest("c_fg3", "/SOCIETIES/members_list_REAL_v4. Mostly names from a 1990s phone book. One of them is Cal's dentist.", [["energy_drink", 2]])),
      chestEv(...fgC[3], chest("c_fg4", "/PROPHECY/dates. Twelve end dates. All passed. Somebody kept a running tally of 'still here' in the margin.", [["smelling_salts", 1], ["field_notes", 1]])),
      chestEv(...fgC[4], chest("c_fg5", "/FORUM/saved_threads. Nine hundred pages of men agreeing with each other. In the middle, an actual citation. You keep it out of respect.", [["coffee", 3]], 30)),
    ],
    warps: [
      { x: fgExit[0], y: fgExit[1], to: "arden_service", at: "pc" },
      { x: fgBack[0], y: fgBack[1], to: "forty_gigs", at: "root", cond: "highjump_dead", locked: "fg_back_locked" },
    ],
  };

  // ===========================================================================
  // DUNGEON: THE ECHO CHAMBER (Act V). What the internet does.
  // ===========================================================================
  const ec = DG(46, 34, "~");
  ec.room("login", 19, 27, 9, 6, '"'); ec.room("replies", 3, 21, 11, 8, "t"); ec.room("dox", 32, 20, 11, 9, "t");
  ec.room("quotes", 4, 8, 12, 9, "c"); ec.room("hub", 18, 13, 11, 8, "t"); ec.room("sermons", 32, 7, 11, 9, "_");
  ec.room("top", 15, 1, 17, 7, "c");
  for (const [a, b, v] of [["login", "hub", 1], ["login", "replies"], ["login", "dox"], ["replies", "quotes", 1], ["hub", "quotes"], ["hub", "sermons"], ["dox", "sermons", 1], ["quotes", "top", 1], ["sermons", "top", 1]]) ec.link(a, b, '"', v);
  ec.deco("replies", (i, j) => (j % 2 === 0 && i % 3 !== 2 ? "E" : null));
  ec.deco("quotes", (i, j) => (rnd(i, j, 61) < 0.25 ? "~" : null));
  ec.deco("hub", (i, j, w, h) => (i === (w >> 1) && j === (h >> 1) ? "E" : null));
  ec.deco("sermons", (i, j) => (j % 2 === 1 && i % 4 !== 3 ? "P" : null));
  ec.deco("dox", (i, j) => (i % 3 === 0 && j % 3 === 0 ? "E" : null));
  ec.deco("top", (i, j) => (j === 0 && i % 2 === 1 ? "E" : null));
  const ecExit = ec.at("login", 4, 5); ec.set(...ecExit, "X");
  const ecBoss = ec.at("top", 8, 1); ec.set(...ecBoss, "A");
  const ecDox = ec.at("dox", 9, 7); ec.set(...ecDox, "E");
  const ecL = [ec.at("replies", 1, 1), ec.at("sermons", 1, 1), ec.at("quotes", 1, 7)];
  const ecC = [ec.at("replies", 9, 6), ec.at("quotes", 10, 1), ec.at("hub", 9, 6), ec.at("sermons", 9, 7)];
  for (const p of ecL) ec.set(...p, "E");
  for (const p of ecC) ec.set(...p, "k");
  G.maps.echo_chamber = {
    name: "The Thread", music: "tense", tiles: ec.rows(), entry: [ecExit[0], ecExit[1] - 1], markers: { entry: [ecExit[0], ecExit[1] - 1] },
    encounters: { rate: 0.08, troops: ["ar_t_e1", "ar_t_e2", "ar_t_e3", "ar_t_e4"], tiles: 't"c_' },
    npcs: [],
    events: [
      { x: ecBoss[0], y: ecBoss[1], on: "act", script: "ec_boss" },
      { x: ecDox[0], y: ecDox[1], on: "act", script: "ec_dox" },
      { x: ecL[0][0], y: ecL[0][1], on: "act", script: "ec_lore1" },
      { x: ecL[1][0], y: ecL[1][1], on: "act", script: "ec_lore2" },
      { x: ecL[2][0], y: ecL[2][1], on: "act", script: "ec_lore3" },
      chestEv(...ecC[0], chest("c_ec1", "A reply that says 'I worked with him, he's a careful guy, read the caveats.' It has three likes. You save it. It feels like a first aid kit.", [["first_aid", 2], ["energy_drink", 1]])),
      chestEv(...ecC[1], chest("c_ec2", "A quote of you, accurate, in context, posted by someone with thirty followers. You'd like to buy them a coffee. You buy yourself two.", [["coffee", 3], ["field_notes", 1]])),
      chestEv(...ecC[2], chest("c_ec3", "A message from a stranger: 'my dad was a surveyor, he always said the numbers never closed. thank you.' No request. Nothing to sell.", [["trauma_kit", 1]])),
      chestEv(...ecC[3], chest("c_ec4", "A church in Columbus has put you on its prayer list. Under WARNINGS, not under THANKS. They still prayed. You take what you can get.", [["smelling_salts", 2]], 80)),
    ],
    warps: [{ x: ecExit[0], y: ecExit[1], to: "mercer_house", at: "study", cond: "!echo_done", locked: "ec_exit_locked" }],
  };

  // ===========================================================================
  // DUNGEON: THE DROP (Act VI). Too much information.
  // ===========================================================================
  const dr = DG(50, 36, "V");
  dr.room("inbox", 20, 28, 10, 6, "t"); dr.room("memo", 3, 25, 11, 8, "_"); dr.room("report", 3, 3, 15, 10, "c");
  dr.room("video", 32, 3, 15, 10, "t"); dr.room("sort1", 19, 15, 12, 8, "_"); dr.room("sort2", 36, 22, 11, 9, "t");
  dr.room("sort3", 4, 15, 10, 7, "t");
  for (const [a, b, v] of [["inbox", "sort1", 1], ["inbox", "memo"], ["inbox", "sort2"], ["sort1", "sort3"], ["sort3", "report", 1], ["sort1", "video"], ["sort2", "video", 1], ["sort1", "report", 1]]) dr.link(a, b, "t", v);
  dr.deco("sort1", (i, j) => (j % 2 === 0 && i % 4 !== 3 ? "k" : null));
  dr.deco("sort2", (i, j) => (i % 3 === 0 && j % 2 === 1 ? "E" : null));
  dr.deco("sort3", (i, j) => (i % 2 === 1 && j !== 1 ? "k" : null));
  dr.deco("memo", (i, j) => (j === 0 && i % 2 === 0 ? "k" : null));
  dr.deco("report", (i, j) => (j % 2 === 1 && i % 5 !== 2 ? "P" : null));
  dr.deco("video", (i, j) => (j % 3 === 2 && i % 2 === 0 ? "E" : null));
  const drExit = dr.at("inbox", 5, 5); dr.set(...drExit, "X");
  const drMemo = dr.at("memo", 5, 4); dr.set(...drMemo, "K");
  const drReport = dr.at("report", 7, 1); dr.set(...drReport, "A");
  const drVideo = dr.at("video", 7, 1); dr.set(...drVideo, "E");
  const drC = [dr.at("sort1", 10, 6), dr.at("sort2", 9, 7), dr.at("sort3", 1, 5), dr.at("memo", 9, 6), dr.at("video", 13, 8)];
  for (const p of drC) dr.set(...p, "k");
  const drL = [dr.at("sort1", 1, 1), dr.at("sort2", 1, 1)];
  for (const p of drL) dr.set(...p, "E");
  G.maps.the_drop = {
    name: "The Drop", music: "dungeon", tiles: dr.rows(), entry: [drExit[0], drExit[1] - 1], markers: { entry: [drExit[0], drExit[1] - 1] },
    encounters: { rate: 0.08, troops: ["ar_t_r1", "ar_t_r2", "ar_t_r3", "ar_t_r4"], tiles: "t_c" },
    npcs: [],
    events: [
      { x: drMemo[0], y: drMemo[1], on: "act", script: "dr_memo" },
      { x: drReport[0], y: drReport[1], on: "act", script: "dr_report" },
      { x: drVideo[0], y: drVideo[1], on: "act", script: "dr_confession" },
      { x: drL[0][0], y: drL[0][1], on: "act", script: "dr_lore1" },
      { x: drL[1][0], y: drL[1][1], on: "act", script: "dr_lore2" },
      { x: drExit[0], y: drExit[1] - 1, on: "step", script: "dr_enter", cond: "!dr_seen" },
      { x: drExit[0] - 1, y: drExit[1] - 1, on: "step", script: "dr_enter", cond: "!dr_seen" },
      { x: drExit[0] + 1, y: drExit[1] - 1, on: "step", script: "dr_enter", cond: "!dr_seen" },
      chestEv(...drC[0], chest("c_dr1", "A folder named REAL_REAL_FINAL. It contains a recipe for chili and a trauma kit icon. You take both.", [["trauma_kit", 1], ["energy_drink", 1]])),
      chestEv(...drC[1], chest("c_dr2", "A spreadsheet of who posted what first. Nadia's eyes light up. She pays you in coffee.", [["coffee", 3], ["field_notes", 1]])),
      chestEv(...drC[2], chest("c_dr3", "A box of printouts somebody mailed to the Ledger with no return address. Under it: smelling salts and an apology.", [["smelling_salts", 2]])),
      chestEv(...drC[3], chest("c_dr4", "An archive box labelled DUPLICATES. Most are. One is a care package Leah dropped off at the diner for you with a note: EAT.", [["care_package", 1]])),
      chestEv(...drC[4], chest("c_dr5", "A drive of B-roll: the same three clips of Antarctic ice, re-captioned four hundred ways.", [["hand_warmer", 1]], 120)),
    ],
    warps: [{ x: drExit[0], y: drExit[1], to: "lantern", at: "booth" }],
  };

  // ===========================================================================
  // SCRIPTS
  // ===========================================================================
  Object.assign(G.scripts, chests);

  Object.assign(G.scripts, {
    // -------------------------------------------------------------------------
    // OPENING
    // -------------------------------------------------------------------------
    arden_intro: [
      ["music", "home"],
      ["card", "In this telling, doubt has teeth."],
      ["act", 1, "Ordinary Things"],
      ["card", "Arden.\n{weekday}."],
      // T0: the same morning at any real hour. Days are his own shift; the rest is how a technician ends up at work anyway.
      SHIFT({
        day: [IF("hour>=8", [
          ...N("Sometime in the night the power blinked. Every clock in the house is flashing 12:00, including the one that was supposed to wake you. Your phone says {time}.",
            "In the kitchen Leah is looking for her keys and saying words she doesn't say in front of second graders."),
        ], [IF("minute>=400", [
          ...N("The alarm goes at 6:40. You snooze it once. It doesn't take."),
        ], [
          ...N("You're awake before the alarm. You turn it off at {time} so it won't go off for nobody."),
        ]), ...N("Out in the kitchen the kettle's going and Leah is looking for her keys again. It's a {weekday} like most {weekday}s.")])],
        second: [
          ...N("Evan called this morning. Second shift is a man short this week, and Bench 03 threw a fit last night. Could you cover second? You said yes before you were properly awake."),
          IF("hour<15", [...N("In the kitchen Leah is looking for her keys again. She came home at lunch for her reading glasses, found them, and lost the keys instead.")],
            [...N("Out in the kitchen the kettle's going and Leah, home from school, is looking for her keys again. It's a {weekday} like most {weekday}s.")]),
        ],
        night: [
          ...N("You're on nights this week. You slept from two till eight, badly, and the house went dark around you while you did.",
            "Out in the kitchen the kettle's going. Leah has made you coffee at an hour when she'd normally be asleep."),
        ],
        late: [
          ...N("You've been awake since one. Evan's on nights this week, and late last night he texted: BENCH 03 THREW A FIT. YOURS IN THE MORNING.",
            "You aren't going to sleep. You get up, quietly, and the kitchen light's already on."),
        ],
        weekend: [
          ...N("Your phone goes at {time}. Evan. Bench 03 threw a fit last night, and Dennis wants somebody who knows it to look before Monday. You're not on this weekend. You say yes anyway.",
            "Out in the kitchen the kettle's going and Leah is looking for her keys again. It's a {weekday}, and you're going in."),
        ],
      }),
      set("intro_done"), ["calm", 80],
      obj("Leah's in the kitchen."),
    ],

    // -------------------------------------------------------------------------
    // MERCER HOUSE
    // -------------------------------------------------------------------------
    mh_leah: [
      IF("act==1", [
        IF("a1_elise", [IF("a1_leah_pm", [say("Leah", "Bed. It'll still be strange when you wake up.")], [call("a1_leah_night")])], [
          IF("!a1_leah_am", [call("a1_leah_morning")],
            [say("Leah", "Go. You'll be late, Evan will tell everyone, and then it's a whole thing.")])]),
      ], [
        IF("act==2", [
          IF("has:meridian_name", [call("a2_close")], [
            say("Leah", "You were up at two. I heard the study chair."),
            IF("party:elise|has:residual_real", [say("Leah", "Kline's doing his Wednesday thing at St. Brigid's. 'The waters above.' You'd hate it in a way you'd enjoy.")],
              [say("Leah", "Go see Elise. And maybe go to Kline's Wednesday thing at St. Brigid's. 'The waters above.' You'd hate it in a way you'd enjoy.")]),
          ]),
        ], [
          IF("act==3", [say("Leah", "Washington. You. In a collared shirt, on purpose. Call me when you get there. Actually call.")],
            [say("Leah", "Rome. Bring me something that isn't a document. A magnet. Anything with a picture on it.")]),
        ]),
      ]),
    ],
    a1_leah_morning: [
      // T0: she's always on her way somewhere, and the budget fight is always today; why depends on the real hour.
      // Thanksgiving and Christmas Day there's no school and no meeting: she's home, and Orion is the one going out.
      IF("holiday:us_thanksgiving,us_christmas&hour>=5&hour<21", [
        ...N("Leah is at the counter in a sweater, a dish towel over one shoulder, the radio on low."),
        ...S("Leah", "Evan called you in? Today?", "Go and look at your box. Be back by four. You're carving."),
      ], [SHIFT({
        day: [IF("hour>=8", [
          ...N("Leah is at the counter, bag on her shoulder, keys finally in hand."),
          ...S("Leah", "My phone died on the charger. Dana's going to kill me.", "I'm late for a budget meeting about my own art room. Somebody wants half of it for storage. There's coffee."),
        ], [
          ...N("Leah is at the counter, bag on her shoulder, frowning at her phone like it owes her rent."),
          ...S("Leah", "Morning. There's coffee. Dana wants me in early.", "Budget meeting. Somebody wants half the art room for storage."),
        ])],
        second: [IF("hour<15", [
          ...N("Leah is at the counter, bag on her shoulder, frowning at her phone like it owes her rent."),
          ...S("Leah", "There's coffee. I have to be back by one.", "Budget meeting. Somebody wants half the art room for storage."),
        ], [
          IF("hour<18", [
            ...N("Leah is at the counter, bag back on her shoulder, frowning at her phone like it owes her rent."),
            ...S("Leah", "There's coffee. Dana called the budget meeting for six, so I'm going back in.", "Somebody wants half the art room for storage."),
          ], [
            ...N("Leah is at the counter, bag back on her shoulder, a folder under her arm."),
            ...S("Leah", "There's coffee. The budget meeting started at six and it's still going. I came back for the floor plan.", "Somebody wants half the art room for storage."),
          ]),
        ])],
        night: [
          ...N("Leah is at the counter in her pyjamas and your old sweatshirt, frowning at her phone like it owes her rent."),
          ...S("Leah", "There's coffee. I made it for you, not me.", "The budget meeting went till nine. Somebody still wants half the art room for storage."),
        ],
        late: [
          ...N("Leah is at the counter in her robe, squinting at you like you're a light somebody left on."),
          ...S("Leah", "It's {time}.", "I heard you get up, so there's coffee."),
        ],
        weekend: [
          ...N("Leah is at the counter, bag on her shoulder, frowning at her phone like it owes her rent."),
          ...S("Leah", "Evan called you in? On a {weekday}?", "I'm going to Harlan for glue. Forty self-portraits on Monday, and every one of them needs eyes."),
        ],
      })]),
      say("Leah", "Your wallet went through the dryer again. I took the sixty out first. You're welcome."),
      ["gold", 60],
      say("Leah", "You've got your work face on. Bench 03 again?"),
      say("Orion", "Evan says it's throwing a fit."),
      CH(null, [
        ["Kiss her goodbye", [SHIFT({
          day: [say("Leah", "Mm. Go fix your clocks. Dinner's at seven, unless it isn't.")],
          second: [say("Leah", "Mm. Go fix your clocks. I'll leave you a plate.")],
          night: [say("Leah", "Mm. Go fix your clocks. Breakfast's at seven, unless it isn't.")],
          late: [say("Leah", "Mm. Go fix your clocks. Dinner's at seven, unless it isn't.")],
          weekend: [say("Leah", "Mm. Go fix your clocks. Dinner's at seven, unless it isn't.")],
        }), set("kissed_leah")]],
        ["Check your phone", [...N("Three emails, a weather alert, a news push about a data-center fight two counties over."), say("Leah", "...Okay. Bye, then.")]],
      ]),
      // she goes to work: out past the table to the front door, then she's gone (the flag ends leah_am).
      // T0: after dark she goes out ahead of you with the recycling, and waits at the end of the walk.
      IF("time:night,late", [...N("She picks up the recycling on her way past and goes out ahead of you in her slippers.")]),
      ["move", "leah_am", "DDDRRRRRRR"], ["sfx", "door"],
      set("a1_leah_am"),
      IF("!a1_at_lab", [obj("Work: Arden Field Systems, Bench 03. Up Mill Street to Main, east to Plant Road, the first road heading north. Follow it to the end.")]),
    ],
    a1_leah_night: [
      ...N("The porch light was on when you came up the walk. Leah leaves it on until you're home. You switched it off on the way in, the way you always do."),
      // T0: whenever you get home, she's there, and the reason fits the hour
      IF("time:early", [
        ...N("Leah is at the kitchen table with two bowls and a book she isn't reading. Her bag is already by the door."),
        say("Leah", "You're home. There's eggs, and toast that was hot ten minutes ago."),
      ], [IF("time>=evening", [
        // small hours: she saw him off not long ago, so she isn't surprised he's late; she's surprised he's back
        IF("time:late", [...N("Leah is at the kitchen table in her robe, with two bowls and a book she isn't reading. She never went back to bed."),
          say("Leah", "Back already? I couldn't sleep either. There's chili. The good one, not the one you pretend to like.")],
          [...N("Leah is at the kitchen table with two bowls and a book she isn't reading."),
          say("Leah", "You're home late. There's chili. The good one, not the one you pretend to like.")]),
      ], [IF("wd:sat,sun", [
        ...N("Leah is at the kitchen table with two bowls and a book she isn't reading."),
        say("Leah", "You're home. There's chili. The good one, not the one you pretend to like."),
      ], [IF("hour>=15", [
        ...N("Leah is at the kitchen table with two bowls and a book she isn't reading."),
        say("Leah", "You're home. There's chili. The good one, not the one you pretend to like."),
      ], [
        ...N("Leah's home. They measured the art room this morning, and Dana sent her home rather than let her watch.",
          "She's at the kitchen table with two bowls and a book she isn't reading."),
        say("Leah", "You're home early. So am I. There's chili. The good one, not the one you pretend to like."),
      ])])])]),
      ...S("Leah", "You've been quiet since you walked in. Not tired-quiet. Somewhere-else quiet.",
        "Tell me what you actually know."),
      CH(null, [
        ["Tell her what you actually know", [
          ...S("Orion", "A timing step at the lab. 4.8 milliseconds, at 03:17:12 in the morning, UTC.", "Three real faults, fixed. It's still there.",
            "And an observatory up on Harrow Ridge logged the same second. Different equipment. They blamed bad reference data."),
          say("Leah", "So what is it?"),
          say("Orion", "I don't know. Probably nothing. Elise Warren's going to look at it."),
          say("Leah", "I can live with 'I don't know.' Just say it to me next time."),
          set("told_leah"),
        ]],
        ["Say it's only work", [
          say("Orion", "Just work. I'm fine."),
          IF("time:evening,night", [say("Leah", "You don't have to tell me yet. Just don't ask me to pretend you were here all evening.")],
            [say("Leah", "You don't have to tell me yet. Just don't ask me to pretend you're here when you're not.")]),
          ["wait", 600],
          say("Leah", "I can live with 'I don't know.' I can't live with 'fine.'"),
        ]],
        ["Ask about her day first", [
          IF("time:early", [...S("Leah", "Dana's already called. They want half the art room for storage, and she wants me in early to argue about it.",
            "That's my whole morning so far. Now you. What is it?")],
            [...S("Leah", "They want half the art room for storage. No decision. Dana said the kids keep asking where their things would go.",
              "That's my whole day. Now you. What is it?")]),
          ...S("Orion", "A timing step at the lab. 4.8 milliseconds.", "Three real faults fixed, and it's still there. I don't know what it is. Elise is going to look at it."),
          say("Leah", "Okay. Then let her look."),
          say("Leah", "And if she doesn't know either, tell me that. I can live with 'I don't know.'"),
          // early: she's on her way out to school and he's going to bed
          IF("time:early", [say("Leah", "Eat. Then sleep. I'll see you at four.")], [say("Leah", "Eat. Come to bed.")]),
          set("told_leah"),
        ]],
      ]),
      set("a1_leah_pm"),
      obj("Bed. That's the day."),
    ],
    mh_leah5: [
      ...N("Leah is at the kitchen table with her shoes on. Car keys in her hand, not on the hook."),
      ...S("Leah", "Two men came by. Polite. I gave them coffee. They had a card. They asked if you were home and whether you'd been travelling.",
        "I told them you were in Rome. They already knew."),
      say("Leah", "I'm going to stay at Dana's in the evenings for a while. Just the evenings."),
      say("Leah", "I'm not saying you're wrong. I'm asking what being right is doing to you."),
      CH(null, [
        ["\"I don't know.\"", [IF("told_leah", [say("Leah", "That's honest. It's also what you said the first week. Things have happened since the first week.")],
          [say("Leah", "That's honest. The first week you said 'fine.' I like this better. It's still not enough.")])]],
        ["\"It's almost done.\"", [say("Leah", "You said that before Rome.")]],
        ["Say nothing", [say("Leah", "Okay.")]],
      ]),
      ...N("She kisses your forehead like you're the one who's sick, and goes."),
      set("v_leah"), call("a5_next"),
    ],
    mh_leah6: [
      IF("has:southern_convergence", [call("a6_leah_question")], [
        IF("time>=evening", [...N("Leah's home tonight. She sets out two plates without asking whether you're staying.")],
          [...N("Leah's home. She sets out two plates without asking whether you're staying.")]),
        say("Leah", "Dana says hi. Dana says a lot of things. Eat something before you go back to the diner."),
        IF("dp_walk&!sp_memphis", [
          set("sp_memphis"),
          ["wait", 900],
          say("Leah", "Dad called. From Memphis."),
          say("Orion", "He called."),
          say("Leah", "First time in eleven years he called from where he said he'd be."),
          ["wait", 700],
          say("Leah", "He said it's raining in Memphis. That's all he said. I've been holding the phone like it was a lot."),
        ]),
      ]),
    ],
    a6_leah_question: [
      ["followers", false], ["quiet", true],
      ["music", "leah"],
      ...N("Leah is in the kitchen, not cooking. Just standing where the light is."),
      ["wait", 900],
      say("Orion", "It points south. All of it. Everything that survived. I have to go and look."),
      ["wait", 900],
      say("Leah", "I know. Nadia called me. I asked her to."),
      ["wait", 1200],
      say("Leah|sad", "If you find it, are you coming back?"),
      ["wait", 900],
      CH(null, [
        ["\"Yes.\"", [...N("It comes out half a second late. She hears the half second."), ["wait", 900], say("Leah", "Okay."), set("leah_answered")]],
        ["\"I don't know.\"", [["wait", 900], say("Leah|sad", "...Thank you for not lying to me."), set("leah_answered")]],
        ["Say nothing", [...N("You open your mouth. Nothing you have is true enough to say."), ["wait", 1200], say("Leah|sad", "That's what I thought."), set("leah_silent")]],
      ]),
      ["wait", 1500],
      ...N("On the counter is a bag, packed. She doesn't mention it. Neither do you."),
      give("care_package", 2), give("hand_warmer", 2),
      ["wait", 1200],
      ["quiet", false], ["followers", true], ["calm", 30],
      ["act", 7, "South"],
      obj("Arden Regional Airport, south-east of town. Fly south."),
    ],
    mh_leah7: [
      // after the ending (Continue on a cleared save) the bag is unpacked and nobody is flying anywhere
      IF("game_cleared", [say("Leah", "You're home. Sit down. Whatever it was down there, it's over, and the kettle's on.")], [IF("leah_silent", [say("Leah", "Your flight's at six. I set an alarm for you. I'm not getting up.")],
        [say("Leah", "Go on. I packed the bag. I'm not going to say it twice.")])]),
    ],
    mh_bed: [
      IF("act==1", [
        IF("a1_leah_pm", [call("a1_end")], [say("Orion", "Later. The day isn't going to wait for me to lie back down.")]),
      ], [IF("act>=7&cy_answer_beaten&!tn_idk_night", [call("tn_idk_night")], [
        CH("Rest a while?", [
          ["Sleep", [["fade"], ["heal"], ...N("You sleep. It doesn't fix anything. It helps."), ["save"]]],
          ["Not now", []],
        ]),
      ])]),
    ],
    a1_end: [
      ["fade"],
      ...N("You lie awake a while. 03:17:12. A number you didn't have yesterday."),
      ["card", "Nothing proven.\nSomething worth keeping."],
      ["heal"],
      set("leah_out"),   // the next morning she's already left for school; she's back once you've been out
      ["act", 2, "Noise"],
      // no weekday card here: on the real clock, Act I and II played in one sitting are the same weekday, and the card read as a mistake
      // T0: you wake at the real hour. School hours: she's gone. After school or at the weekend: she's at her sister's.
      // At night she's asleep beside you (narration only: nobody is drawn on a bed tile).
      IF("time:night,late", [
        ...N("You wake at {time} and don't go back to sleep. Leah's asleep, turned to the wall. On your phone, a text she sent before bed: COFFEE'S IN THE MAKER. YOU PROMISED ELISE. FILES, NOT A SUMMARY. -L"),
      ], [IF("hour>=15", [
        ...N("You slept most of the day. Leah's side of the bed is made. A note on the pillow: AT DANA'S. COFFEE'S MADE. YOU PROMISED ELISE. FILES, NOT A SUMMARY. -L"),
      ], [IF("wd:sat,sun", [
        ...N("Leah's side of the bed is already cold. A note on the pillow: AT DANA'S. COFFEE'S MADE. YOU PROMISED ELISE. FILES, NOT A SUMMARY. -L"),
      ], [
        ...N("Leah's side of the bed is already cold. A note on the pillow: COFFEE'S MADE. YOU PROMISED ELISE. FILES, NOT A SUMMARY. -L"),
      ])])]),
      set("a2_started"),
      call("a2_next"),
    ],
    mh_coffee: [
      IF("!mh_coffee1", [...N("Leah made a full pot. You fill the thermos."), give("coffee", 3), set("mh_coffee1")], [
        IF("act>=5", [IF("!mh_coffee5", [...N("The pot is cold. You make a new one, alone, and fill the thermos anyway."), give("coffee", 3), set("mh_coffee5")], [...N("Half a pot. Cold.")])],
          [...N("The coffee maker. It has seen things.")]),
      ]),
    ],
    mh_tv: [
      // T0: the forecast never names today
      IF("act==1", [IF("wd:thu", [...N("Local news: a school board budget fight, rain tonight, a data-center proposal two counties over, a privacy bill stalled in committee. Nobody mentions 03:17.")],
        [...N("Local news: a school board budget fight, rain by Thursday, a data-center proposal two counties over, a privacy bill stalled in committee. Nobody mentions 03:17.")])], [
        IF("act<5", [IF("wd:thu", [...N("The news: an election that won't stop, a war that won't either, a segment on license-plate cameras that ends before it says anything. The weather girl says cold by the weekend.")],
          [...N("The news: an election that won't stop, a war that won't either, a segment on license-plate cameras that ends before it says anything. The weather girl says cold by Thursday.")])], [
          IF("act==5", [...N("The local station runs a twenty-second segment: an Arden man 'at the center of an online controversy.' They use the photo from your work badge. You look like a hostage.")],
            [...N("You turn it on. You turn it off. There isn't room in your head for one more source.")]),
        ]),
      ]),
    ],
    mh_mirror: [
      IF("act>=5", [...N("The bathroom mirror. You've lost weight. The engineer's haircut has grown out into something nobody would hire. The light over the sink buzzes at sixty hertz, and for once you don't care.")],
        [...N("The bathroom mirror. Thirty-four. Engineer's haircut. A man who fixes clocks.")]),
    ],
    mh_drawer: [
      IF("act==6", [
        IF("!has:drawer_card&!has:sp_napkin", [
          ...N("The junk drawer, under the takeout menus: an index card. The slant looks like yours, and so does the way your S's lean backward.",
            "KEEP GOING SOUTH. IT'S NOT A WALL IF YOU CAN CLIMB IT.", "You cannot remember writing it."),
          CH(null, [
            ["Keep it without deciding who wrote it", [give("drawer_card")]],
            ["Burn it in the sink", [...N("It burns like an index card. Later you find you've written the words down again on a napkin, from memory. You keep the napkin."), give("sp_napkin")]],
          ]),
        ], [...N("Takeout menus. Batteries that might be dead. Rubber bands.")]),
      ], [...N("The junk drawer. Takeout menus, dead batteries, a key to nothing.")]),
    ],
    mh_pc: [
      IF("act==1", [
        IF("!a1_residual", [...N("The study computer. Email: a recall notice for a dishwasher you don't own.")], [
          IF("!a1_status", [
            ...N("Public GNSS status logs for 03:17 UTC: nominal. No outage. No clock advisory. No anomaly reported anywhere.",
              "A forum thread: 'GPS GLITCH 3:17 ANYONE ELSE???' Forty replies. Two are useful. Neither is about your second."),
            say("Orion", "A contradiction. Not a refutation."),
            give("gnss_status"), set("a1_status"),
            IF("!read_pdf", [
              ...N("Page three of the search: a conference PDF. Harrow Ridge Observatory. A timing appendix describing an unexplained synchronization event at 03:17:12 UTC.",
                "Different equipment. Different manufacturer. Same timestamp.", "The appendix attributes it to corrupted reference data. Reasonable."),
              ...N("You close the browser. Then you open it again and print the appendix."),
              give("harrow_pdf"), set("read_pdf"),
              obj("Back to bench 03. Put the Harrow Ridge appendix next to your capture."),
            ]),
          ], [...N("The status logs still say nothing happened. The forum still says everything did.")]),
        ]),
      ], [
        IF("act==5", [
          IF("a5_ready", [IF("!a5_published", [call("a5_publish")], [
            ...N("The thread is still going. It doesn't need you to keep going."),
            CH("Go back in?", [["Back into the thread", [["warp", "echo_chamber"]]], ["Not yet", []]]),
          ])], [
            ...N("Your name is trending in four places for four different reasons. You read none of them. You read all of them."),
            call("a5_next"),
          ]),
        ], [
          IF("act==6", [...N("Four thousand new messages. Leaks, counter-leaks, a video, a report, a memo. Nadia's sorting it at the Lantern; there's no point doing it twice.")],
            [...N("The study computer. Search history you'd rather Leah didn't read. Most of it is about clocks.")]),
        ]),
      ]),
    ],
    mh_enter5: [
      set("a5_home"),
      ...N("The house smells like nobody has cooked in it for a week. Leah's bag is on the chair, which means she's here, or was."),
      call("a5_next"),
    ],

    // -------------------------------------------------------------------------
    // FIELD LAB (Act I)
    // -------------------------------------------------------------------------
    fl_evan: [
      IF("act==1", [
        IF("!a1_at_lab", [
          // T0: Evan's greeting fits whatever got you here at this hour
          SHIFT({
            day: [IF("hour>=8", [say("Evan", "Morning, sunshine. Nice of you to join us. Bench 03 threw another fit.")], [say("Evan", "Morning, sunshine. Bench 03 threw another fit.")])],
            second: [say("Evan", "There he is. Thanks for taking second. Bench 03 threw another fit.")],
            night: [say("Evan", "Evening, sunshine. Welcome to nights. Bench 03 threw another fit.")],
            late: [say("Evan", "You're supposed to be asleep. Since you're not: Bench 03 threw another fit.")],
            weekend: [say("Evan", "Sorry. I know it's {weekday}. Bench 03 threw another fit.")],
          }),
          say("Evan", "Three boxes that are supposed to agree with the satellites to the nanosecond, and last night they didn't. That's yours. I fix gate motors. I don't do philosophy."),
          set("a1_at_lab"),
          obj("Bench 03: your workstation. Back row, far left, the one with the fern. Check the timing trace."),
        ], [
          IF("a1_residual", [say("Evan", "Satellite hiccup. Put it in the log and go home. That's not advice, that's a lifestyle.")],
            [say("Evan", "Shield ground, logger clock, antenna delay. Always one of the three."),
              IF("season:spring,summer", [say("Evan", "Browns by three in September, by the way. I'm calling it now.")], [say("Evan", "Browns by three, by the way. I'm calling it.")])]),
        ]),
      ], [
        IF("act==2", [say("Evan", "Elise Warren? She failed my cousin for writing 'about' in a lab report. Good luck.")],
          [say("Evan", "You keep flying places. Bench 03 misses you. I don't.")]),
      ]),
    ],
    fl_tech: [
      IF("act==1", [say("Tech", "Don't look at me. My bench passes. My bench always passes. That's why nobody ever comes to my bench.")],
        [say("Tech", "Somebody from corporate asked who had access to bench 03 exports. I said 'everybody with a badge.' He wrote it down like that was an answer.")]),
    ],
    fl_scope: [...N("An oscilloscope, a spectrum analyzer, a rubidium reference with a sticker that says DO NOT TOUCH (EVAN).")],
    fl_bench: [
      IF("act==1", [
        IF("!a1_at_lab", [say("Orion", "Coat off first. Evan will want to tell me about it himself.")], [
          IF("!a1_trace_seen", [
            ...N("The timing trace has a step in it, clean as a ruler: 4.8 milliseconds at 03:17:12 UTC.",
              "All three systems briefly disagree with their GPS reference. Their own internal oscillators stay consistent with each other.",
              "Then, a few milliseconds later, it's gone."),
            say("Evan", "(from across the room) Shield ground, logger clock, antenna delay. It's one of the three."),
            set("a1_trace_seen"),
            obj("Check the usual suspects: the receiver cabinet (far corner, top right), the logging PC (back row, middle desk), and the antenna cable out the back door."),
          ], [
            IF("fix_ground&fix_logger&fix_antenna", [
              IF("!a1_residual", [call("a1_reprocess")], [
                IF("read_pdf", [IF("!a1_compare", [call("a1_compare")], [...N("Two sites. One second. The comparison sheet is on the bench where you can see it.")])],
                  [...N("4.8 ms at 03:17:12, sitting there like a fingerprint.")]),
              ]),
            ], [call("fl_check")]),
          ]),
        ]),
      ], [...N("Bench 03. The trace from that first day is still pinned to the corkboard. Somebody has drawn a smiley face on it.")]),
    ],
    fl_check: [
      IF("fix_ground&fix_logger&fix_antenna", [obj("All three faults fixed. Back to the bench 03 workstation: reprocess the original capture.")], [
        IF("!fix_ground", [obj("Still to check: the receiver cabinet (shield ground), far corner, top right of the lab.")], [
          IF("!fix_logger", [obj("Still to check: the logging PC (software timestamps), back row, middle desk.")],
            [obj("Still to check: the antenna cable run. Through the back door into the antenna yard."), call("fl_yard_tip")]),
        ]),
      ]),
    ],
    a1_reprocess: [
      ...N("You reprocess the original capture through the clean chain.",
        "4.8 milliseconds at 03:17:12. Still there.",
        "The repairs ruled out three explanations. They did not name a cause."),
      say("Evan", "Satellite hiccup. Put it in the log and go home."),
      CH(null, [
        ["Put it in the log and go home", [...N("You log it. Then, because it annoys you, you export the raw data to a stick anyway.")]],
        ["Export the raw data first", [...N("You export the raw data to a stick. Then you log it. Evan watches you do it and says nothing, which is how Evan says something.")]],
      ]),
      give("raw_capture"), set("a1_residual"),
      obj("Coffee and a terminal that isn't work's: the Lantern on Main Street (the computer in the back-left corner), or the study computer at home."),
    ],
    a1_compare: [
      ...N("Your capture and the Harrow Ridge appendix side by side. Two sites, one UTC second.",
        "Their instruments aren't yours. Their manufacturer isn't yours.",
        "The appendix blames corrupted reference data. Reasonable.", "Unless the reference is what the two sites have in common."),
      ...N("There's one person in the county who'll take this apart properly: Elise Warren, the physicist who runs the observatory at Arden College. If you missed something, she'll find it. She'll enjoy finding it."),
      give("comparison"), set("a1_compare"),
      obj("Call Elise Warren on the lab telephone (back row, right, the beige one)."),
    ],
    fl_cabinet: [
      IF("act==1&a1_trace_seen&!fix_ground", [
        ...N("The receiver cabinet. The shield drain is floating: somebody landed it on a painted screw during the last refit. Classic.",
          "The noise floor stirs. Something in there does not want to be measured."),
        IF("!a1_noise_seen", [call("a1_noise_first")]),
        ["battle", "ar_t_ground", { noRun: true, lose: "continue" }],
        ...N("You scrape the paint, land the drain properly, retest. The hum floor drops a clean nine decibels.", "A real fault. Really fixed."),
        ...N("You find your thermos where you left it on the cabinet. Still hot. Leah's coffee could jump-start a truck."), ["heal"],
        set("fix_ground"), call("fl_check"),
      ], [IF("fix_ground", [...N("Shield ground's solid. Nine decibels quieter. You're a little proud of it.")], [...N("The receiver cabinet, humming like it always does.")])]),
    ],
    fl_logger: [
      IF("act==1&a1_trace_seen&!fix_logger", [
        ...N("The logging PC stamps samples in software, after the operating system has had its coffee. Jitter everywhere.",
          "The timestamps squirm when you look at them."),
        IF("!a1_noise_seen", [call("a1_noise_first")]),
        ["battle", "ar_t_skew", { noRun: true, lose: "continue" }],
        ...N("You move the timestamping onto the capture card's hardware clock and retest. The jitter is gone.", "A real fault. Really fixed."),
        ...N("A paper cup of coffee has appeared by the keyboard. Across the room, Evan is very busy with a manual.", "You drink it. It's terrible. You drink all of it."), ["heal"],
        set("fix_logger"), call("fl_check"),
      ], [IF("fix_logger", [...N("Hardware timestamps. Clean as a whistle.")], [...N("The logging PC. Its desktop wallpaper is a beach none of you have been to.")])]),
    ],
    // The first fight a new player meets (whichever Act I fault comes first, or the antenna yard): what the Noise is.
    a1_noise_first: [
      set("a1_noise_seen"),
      ...N("Here's a thing you've never said at work. When a reading goes wrong, the doubt shows up, and you can see it.",
        "It's built out of every step you might have skipped. That screw you meant to check. The cable you took on trust.",
        "Nobody else can see it. You've checked.",
        "What works is measuring. Every time you're right, it gets a little smaller."),
    ],
    fl_phone: [
      IF("act==1", [
        IF("a1_compare&!a1_elise", [
          ["sfx", "phone"],
          // T0: after dark she's at the observatory, not the department
          IF("night", [...N("You dial the observatory line. At this hour that's where she'd be. She picks up on the second ring, which means she was already annoyed.")],
            [...N("You dial the college physics department. She picks up on the second ring, which means she was already annoyed.")]),
          say("Elise", "Warren."),
          say("Orion", "Elise, it's Orion Mercer. Arden Field Systems. I have a timing residual I can't kill."),
          say("Elise", "Everybody has a timing residual they can't kill. That's what residuals are."),
          ...S("Orion", "Three genuine repairs. Still 4.8 milliseconds at 03:17:12 UTC.", "And Harrow Ridge logged the same second, on different equipment."),
          say("Elise", "Harrow Ridge published an appendix that says corrupted reference data. Did you read it, or did you read the part you liked?"),
          say("Orion", "Both."),
          IF("time>=evening", [say("Elise", "Good. Don't send me a summary. Don't send me adjectives. Bring me the raw files. In person. Not tonight.")],
            [say("Elise", "Good. Don't send me a summary. Don't send me adjectives. Bring me the raw files. In person. Not today.")]),
          say("Elise", "And Orion? Until I've seen the packet, it's nothing. Say it back."),
          say("Orion", "It's nothing."),
          say("Elise", "Better."),
          set("a1_elise"),
          obj("Go home. Leah's waiting. (The Mercer house, Maple Street, south-west Arden.)"),
        ], [...N("The lab telephone. Beige, heavy, older than you. Nobody to call yet.")]),
      ], [...N("The lab telephone. You lift it. Dial tone. You put it down.")]),
    ],
    fl_badge: [
      ...N("The badge reader blinks amber. Then amber again.",
        "A printed notice taped beside it: ACCESS REVIEW IN PROGRESS. BENCH 03 REASSIGNED. CONTACT HR WITH QUESTIONS.",
        "Your badge still opens the front lobby and the restroom. Nobody has said anything to you directly. Nobody has to."),
      set("badge_narrowed"),
    ],

    // -------------------------------------------------------------------------
    // ANTENNA YARD
    // -------------------------------------------------------------------------
    ay_enter: [
      // T0: the real light over the yard
      IF("sun:dusk", [...N("The antenna yard behind the lab. Gravel, cable trays, the GPS mast at the far end. The light's going.")], [
        IF("sun:dawn", [...N("The antenna yard behind the lab. Gravel, cable trays, the GPS mast at the far end. The light's coming up gray behind it.")], [
          IF("night", [...N("The antenna yard behind the lab. Gravel, cable trays, the GPS mast at the far end with its red light blinking. The rest is your flashlight.")],
            [...N("The antenna yard behind the lab. Gravel, cable trays, the GPS mast at the far end, bright against the sky.")]),
        ]),
      ]),
      ...N("Static crawls along the cable runs like something alive. It's only noise. It bites anyway."),
      set("ay_seen"),
      IF("act==1", [obj("The antenna cable run: follow the trays to the GPS mast at the far end of the yard.")]),
      IF("!a1_noise_seen", [call("a1_noise_first")]),
      IF("a1_trace_seen&!a1_yard_tip", [...N("Behind you, Evan leans out of the back door."), call("fl_yard_tip")]),
    ],
    // Evan, once, before the yard's fights: coffee lives under Items, and Measure beats a punch
    fl_yard_tip: [
      IF("act==1&!a1_yard_tip", [
        ...N("Evan drops two lidded cups of break-room coffee into your bag without asking."), give("coffee", 2),
        say("Evan", "They're under Items when the yard gets mean. And Measure the thing. Punching it is my job."),
        set("a1_yard_tip"),
      ]),
    ],
    ay_mast: [
      IF("!fix_antenna", [
        IF("a1_trace_seen", [
          ...N("The GPS antenna mast. You follow the cable run down to the base and find it: someone spliced in forty extra feet during the roof job and never updated the delay constant.",
            "Forty feet of lag, coiled in the gravel like it's waiting for you."),
          IF("!a1_noise_seen", [call("a1_noise_first")]),
          ["battle", "ar_t_cable", { boss: true, noRun: true }],
          ...N("You measure the run with the TDR, enter the real delay, re-seat the connector, tape it like you mean it.", "A real fault. Really fixed."),
          ...N("You sit on the cable spool and drink the rest of the thermos. The static's gone off the cable trays."), ["heal"],
          set("fix_antenna"), call("fl_check"),
        ], [...N("The GPS mast. You don't have a reason to climb anything yet.")]),
      ], [...N("The mast. The delay constant's right now. Forty feet of cable, accounted for.")]),
    ],

    // -------------------------------------------------------------------------
    // THE LANTERN
    // -------------------------------------------------------------------------
    ln_sarah: [
      IF("act>=6", [say("Sarah", "Same as always. Sit."), ...N("She pours before you're on the stool.")], [
      IF("act>=5", [say("Sarah", "People keep coming in asking if you eat here. I tell them you tip okay and mind your business. Sit down. Pie's on me.")],
        [IF("act==1&a1_residual&!read_pdf", [say("Sarah", "Terminal's in the back corner. It's slow as Christmas, hon.")],
          [say("Sarah", "Sit anywhere. The coffee's fresh if you don't ask when.")])])]),
      ["shop", "ar_lantern"],
    ],
    ln_plates: [
      IF("!plates_heard", [
        say("Gil", "County put another plate camera on Route 9. That's four between here and the interstate."),
        say("Royce", "Don't break the law and you've got nothing to worry about."),
        say("Gil", "You think they care where you're going? They care that they can find out."),
        ...N("The third man, at the end of the counter, says nothing. He stirs his coffee long after the sugar's gone."),
        set("plates_heard"),
      ], [
        IF("has:plate_record", [say("Gil", "Told you. Didn't I tell you? I tell everybody. Nobody listens.")],
          [say("Royce", "Four cameras. I've driven past them a thousand times. They've never once arrested me.")]),
      ]),
    ],
    ln_regular: [
      IF("act>=5", [say("Bev", "Booth's open. It's always open. Sit down before somebody asks you something.")],
        [say("Bev", "Thirty years I've sat in this booth. They changed the placemats once. People nearly rioted.")]),
    ],
    ln_placemat: [
      IF("act>=5", [...N("The placemat with the line along the bottom of the state, the arrow, the word DOWN.",
        "Under DOWN, smaller, in a kid's hand: TO KENTUCKY. GRANDMA. Somebody's geography homework, done on a placemat between pancakes.")], [
      IF("act>=2", [...N("The paper placemat is the same map of Ohio it's been since 1994: county lines, a cartoon cardinal, the buckeye in the corner.",
        "Someone has drawn on this one in blue ballpoint. A careful line along the bottom edge of the state, then an arrow, then the word DOWN.")],
        [...N("The paper placemat: the same map of Ohio it's been since 1994. Somebody's coffee ring is right on Arden.")]),
      ]),
    ],
    ln_booth_woman: [...N("A woman in the back booth with a laptop, a legal pad and four empty creamers. She doesn't look up.")],
    ln_terminal: [
      IF("act==1", [
        IF("!a1_residual", [...N("The Lantern's research terminal: a beige PC bolted to the wall in the back corner, because the college library closes at nine. Nothing to search yet.")], [
          IF("!read_pdf", [
            ...N("You search the timestamp. Forum posts. GNSS outage threads. A clock-bug thread from 2019. Somebody insisting it's the end of the world, in capitals.",
              "Then a conference PDF. Harrow Ridge Observatory, a timing appendix: an unexplained synchronization event at 03:17:12 UTC.",
              "Different equipment. Different manufacturer. Same timestamp.",
              "The appendix attributes it to corrupted reference data. Reasonable."),
            ...N("You close the browser.", "The printer behind the counter is already warm. You go back and print it anyway."),
            give("harrow_pdf"), set("read_pdf"),
            obj("Back to bench 03 (Arden Field Systems). Put the Harrow Ridge appendix next to your capture."),
          ], [...N("The Harrow Ridge appendix is still open in a tab. Corrupted reference data. Reasonable.")]),
        ]),
      ], [
        IF("act<5", [IF("has:meridian_name", [...N("The terminal. Somebody has left a forum open: 'MRDN-7 = MARDUK?? ancient code???' Forty-one replies. You close it, gently, like a door on a sleeping child.")],
          [...N("The terminal. Somebody has left a forum open: 'PLATE CAMERAS CAN READ YOUR FACE??' Forty-one replies. You close it, gently, like a door on a sleeping child.")])], [
          IF("act==5", [...N("You search your own name. Agent. Lunatic. Prophet. Paid actor. Grifter. Hero. A man three states away has made a forty-minute video about your shoes.")],
            [...N("The terminal. You don't need more information. You need less, and better.")]),
        ]),
      ]),
    ],
    ln_martin: [
      IF("act==1", [
        IF("!met_martin", [
          ...N("The quiet man at the end of the counter. Seventies, windbreaker, a mechanical pencil behind his ear."),
          say("Martin", "Martin Keene. Retired."),
          ...S("Martin", "I measured the ground for the state for forty-one years. Geodesy. You'd be amazed how much of it is arguing with a decimal.",
            "In forty-one years the numbers never once closed perfectly. Everybody said that's just how numbers are. They were probably right."),
          set("met_martin"),
        ], [say("Martin", "Plate cameras. Fifty years ago it was survey stakes, and people pulled those out of their yards too.")]),
      ], [
        IF("act==2", [
          IF("has:plate_record&!has:survey_memo&!martin_memory", [
            ...N("You show Martin the plate search. He reads the routing code, then reads it again with his glasses off."),
            ...S("Martin", "MRDN-7.", "That's a survey routing prefix. We had memos come through with that code in the eighties. Interagency. Coordination traffic."),
            say("Martin", "People called it MERIDIAN. I never knew what they did with our numbers. Nobody did. I think that was the point."),
            set("martin_memory"), set("met_martin"), call("a2_next"),
          ], [
            IF("!met_martin", [say("Martin", "Martin Keene. Retired geodesist. If you've got a number that won't close, I've got the time."), set("met_martin")],
              [say("Martin", "Still got that look. Like a man holding a level on a floor that isn't.")]),
          ]),
        ], [
          IF("act<5", [say("Martin", "Washington, I hear. When I was your age I went to Washington once. They gave me a lanyard and a sandwich and told me nothing."), set("martin_lanyard")], [
            IF("act==5", [say("Martin", "Saw your name online. The comments are not your friends. I skip to the numbers. Usually there aren't any.")],
              [say("Martin", "MERIDIAN. Forty years I was the only one at this counter who knew that word. Now Royce says it with his eggs.")]),
          ]),
        ]),
      ]),
    ],
    ln_nadia: [
      IF("!met_nadia", [
        ...N("The back booth. A laptop, a legal pad, four empty creamers, and a woman who looks up only after she's finished her sentence."),
        ...S("Nadia", "Nadia Reyes. I write for the Valley Ledger when it can afford me, which is less often than it used to be.",
          "I'm matching plate-reader searches to the county's work orders. Some searches have no matching order.",
          "You're Orion Mercer. Your plate's on that list."),
        say("Orion", "My plate."),
        // T0: the search log keeps its times; the day is "the day the residual turned up", whatever weekday that was for you
        say("Nadia", "Two searches, the same day. 10:52 and 16:07. A federal contractor account."),
        ...N("She turns the pad so you can read the date. It's the day Bench 03 went wrong."),
        say("Nadia", "Somebody looked you up the day you were chasing a fault. There's a routing code I don't recognise: MRDN-7."),
        CH(null, [
          ["\"What routing code?\"", [say("Nadia", "That's the question. A routing code says where a request gets billed. It doesn't say who wanted it or what for.")]],
          ["\"Probably a mistake.\"", [say("Nadia", "Maybe. Mistakes still get logged. That's the nice thing about mistakes.")]],
        ]),
        ...S("Nadia", "I tell everyone this, and nobody listens: a document proves what someone wrote. It doesn't prove what they wrote was true.",
          "This log proves somebody on that account typed your plate. That's all it proves. Which is already plenty."),
        give("plate_record"), set("met_nadia"),
        say("Nadia", "You've got that look. Like you know something I'd want. What did you do?"),
        CH(null, [
          ["Tell her about the residual", [
            say("Orion", "A clock problem at work. A timing step at 03:17 one morning that survives every repair. Somewhere else saw it too."),
            say("Nadia", "A clock problem and a plate search. Probably not the same story."),
            say("Orion", "Probably."),
            say("Nadia", "I'd like to be in the room when we find out."),
          ]],
          ["Say nothing", [
            say("Nadia", "Fine. Keep it. Somebody is typing your name into federal systems and you're a timing technician from Arden. That's either nothing, or it's the best story in this county."),
            say("Nadia", "I'm coming either way."),
          ]],
        ]),
        ...N("She closes the laptop, caps her pen, and leaves four dollars under a creamer."),
        ["join", "nadia"],
        IF("party:elise", [
          say("Elise", "You quoted me accurately once. Do you always?"),
          say("Nadia", "Exactly. People find that worse."),
          say("Elise", "...Fine."),
        ]),
        say("Nadia", "One more thing. The account pulls from the highway readers too, not just the county's: a string of them out west on the interstate, past the county line. If we ever drive that way, I'd like to see how fast they look."),
        call("a2_next"),
      ], [
        say("Nadia", "Back to it? Good. The coffee's terrible and the Wi-Fi's worse. I'll get my bag."),
        ["join", "nadia"],
      ]),
    ],
    ln_booth: [
      IF("act==2", [IF("has:meridian_name", [...N("The back booth. One word on Nadia's legal pad, underlined twice."), IF("party:nadia", [say("Nadia", "Go home, Orion. It's a name, not a fire.")])], [
        IF("party:nadia", [call("a2_turn")], [...N("Nadia's booth. Her legal pad is covered in plate numbers, one of them yours.")])])], [
        IF("act==6", [IF("!drop_done", [IF("dr_seen", [say("Nadia", "Back in. We're not done until it's three for three."), ["warp", "the_drop"]], [call("a6_drop_enter")])], [...N("The booth. Nadia's legal pad, now three legal pads. The coffee is still terrible.")])],
          [...N("The back booth. Somebody carved N.R. into the table in 2004 and Sarah has never let anyone forget it.")]),
      ]),
    ],

    // -------------------------------------------------------------------------
    // ACT II ROUTER AND THE TURN
    // -------------------------------------------------------------------------
    a2_next: [
      IF("act==2", [IF("has:meridian_name", [IF("time:night,late", [obj("Go home. Leah's still up. (The Mercer house, Maple Street.)")], [obj("Go home. Leah's there. (The Mercer house, Maple Street.)")])], [
        IF("!has:residual_real", [
          IF("party:elise", [IF("party:nadia", [obj("Harrow Ridge Observatory: the dirt road north of Arden, up onto the ridge. Get their raw logs.")],
            [obj("Harrow Ridge Observatory, the dirt road north of Arden: get their raw logs. Elise wants Nadia Reyes along first: the Lantern's back booth.")])],
            [obj("Elise wants the raw files in person. Arden College observatory, east of town across the river.")]),
        ], [
          IF("!has:plate_record", [obj("A reporter has been matching plate-reader searches. The Lantern's back booth, Main Street.")], [
            IF("!highjump_dead", [
              IF("has:forty_gigs", [obj("Cal's back room at Arden Service (west end of Main Street): open the forty gigabytes.")],
                [obj("Cal Rourke at Arden Service, west end of Main Street, has forty gigabytes of other people's paper. Somewhere in it, maybe, MRDN-7.")]),
            ], [
              IF("has:survey_memo", [obj("Lay it all out on one table. The Lantern's back booth.")], [
                IF("martin_memory", [obj("Lay it all out on one table. The Lantern's back booth.")], [
                  IF("boring_open", [obj("Open Cal's BORING folder: in the drive, the gray room east of where you came in. The folder's on the desk.")],
                    [obj("Who uses routing code MRDN-7? Martin Keene, at the Lantern counter, measured the ground for forty years.")]),
                ]),
              ]),
            ]),
          ]),
        ]),
      ])]),
    ],
    a2_turn: [
      IF("has:residual_real&has:plate_record&highjump_dead", [
        IF("has:survey_memo", [call("a2_turn_go")], [IF("martin_memory", [call("a2_turn_go")], [say("Nadia", "We've got a routing code and nothing to match it to. Somebody in this town knows what MRDN means."), call("a2_next")])]),
      ], [
        say("Nadia", "Not yet. I don't lay out a story until every piece has a source. Neither should you."),
        call("a2_next"),
      ]),
    ],
    a2_turn_go: [
      // 94_spine: the Ledger wants the plate story first; it ends on "Show me everything", and then the table.
      // R4: the re-press was a chore (no walk, nothing new to touch); the draft beat now runs straight into the table.
      IF("!sp_a2_draft", [call("sp_a2_draft"), ["wait", 600], call("a2_l_table")], [call("a2_l_table")]),
    ],
    a2_l_table: [
      ...N("The back booth. Everything on one table: your capture, the Harrow Ridge logs, Nadia's plate search, a pamphlet with a grease print on it."),
      IF("has:survey_memo", [
        say("Nadia", "Plate search: account routing MRDN-7. Your memo: header routing MRDN-7."),
        IF("party:cal", [say("Cal", "Page two. Distribution list. Look at the line under the stamp.")]),
        ...N("MRDN-7 / MERIDIAN WORKING GROUP. Survey coordination."),
      ], [
        say("Orion", "Martin Keene said MRDN was a survey routing prefix in the eighties. Interagency. People called it MERIDIAN."),
        say("Nadia", "And the account that searched your plate bills to MRDN-7."),
      ]),
      say("Nadia", "Same code. That proves somebody uses the same billing route for both. It doesn't prove what MERIDIAN is."),
      IF("party:elise", [say("Elise", "A survey working group. A contractor account. A real residual. I don't like the shape of it. A shape isn't evidence. I still don't like it.")]),
      say("Orion", "MERIDIAN."),
      give("meridian_name"),
      say("Nadia", "If there's a MERIDIAN, it has paper. Paper lives in Washington. How do you want to go at them?"),
      CH(null, [
        ["\"Front doors. Records requests. Ask them.\"", [set("trusts_institutions"), say("Nadia", "Polite. Slow. Sometimes that's what works.")]],
        ["\"Around the side. Archives first, people later.\"", [say("Nadia", "Faster. Ruder. Sometimes that's what works.")]],
      ]),
      IF("time>=evening", [say("Nadia", "Not tonight, though. Go home. Washington's been sitting on it since the eighties. It'll keep one more night.")],
        [say("Nadia", "Not today, though. Go home. Washington's been sitting on it since the eighties. It'll keep one more day.")]),
      set("a2_meridian"),
      call("a2_next"),
    ],
    // Act II closes at home: Leah, the count, the card. (Run by the front-door router, tn_mh_home, or by talking to her.)
    a2_close: [
      ["followers", false],
      IF("tn_ss_tonight", [...N("Leah hasn't gone anywhere. She sits back down at the table, and so do you.")],
        [...N("The kitchen light is on. Leah is at the table with a stack of second-grade spelling tests and a red pen she isn't using.")]),
      ["wait", 900],
      say("Orion", "MERIDIAN."),
      ["wait", 600],
      say("Leah", "MERIDIAN. You said it like it was a person's name. Is it?"),
      say("Orion", "I don't know yet."),
      ["wait", 900],
      IF("told_leah", [say("Leah", "That's twice this week. I'm keeping count.")],
        [say("Leah", "That's the first time you've said that to me. I'm keeping count.")]),
      ["wait", 900],
      IF("time:late", [...N("She caps the pen. She doesn't ask what it means. She asks whether you've eaten, and you haven't, and that's the rest of the night.")],
        [...N("She caps the pen. She doesn't ask what it means. She asks whether you've eaten, and you haven't, and that's the rest of the {slot}.")]),
      ["fade"],
      ["card", "A name.\nNot yet a purpose."],
      ["heal"],
      ["followers", true],
      ["act", 3, "The Human Answer"],
      obj("Washington. Take the interstate east out of the county, or fly from Arden Regional Airport."),
    ],

    // -------------------------------------------------------------------------
    // ELISE AND HARROW RIDGE
    // -------------------------------------------------------------------------
    ob_elise: [
      IF("act==2&!has:residual_real", [
        ...N("Dr. Elise Warren's office is the observatory: a telescope nobody books, three monitors, and a coffee maker with a lock on it."),
        say("Elise", "You brought files. Not a summary?"),
        say("Orion", "Raw capture, the comparison sheet, the Harrow Ridge appendix."),
        ...N("She reads for eleven minutes without speaking. Then she turns a monitor toward you."),
        ...S("Elise", "Your three repairs are good. Your control is good. That annoys me.",
          "Harrow Ridge says corrupted reference data. That's an adjective. Which reference? Corrupted how? I want their raw logs, not their appendix.",
          "They won't email them. Their night operator might hand a binder to someone who drives up there and asks nicely. I'll call ahead. You're driving."),
        ...N("She takes her coat off the hook without looking, the way she does everything she's already decided."),
        ["join", "elise"],
        IF("party:nadia", [
          say("Elise", "And you brought a reporter."),
          say("Nadia", "He brought me. I'm a reporter. It's different."),
          say("Elise", "It isn't. Get in the car."),
        ], [
          say("Elise", "One more thing. Nadia Reyes, from the Valley Ledger, is usually in the Lantern's back booth. She quoted me accurately once. Bring her. Their logs are in a basement that flooded, and I'd like a witness who writes things down."),
        ]),
        set("harrow_open"),
        call("a2_next"),
      ], [
        IF("act<5", [say("Elise", "Whoever has the paper will give you copies of copies. Ask for originals. Then ask who made the copies. I'm coming."), ["join", "elise"]], [
          say("Elise", "You came back. Good. Bring me what you've got. I'll get my keys."), ["join", "elise"],
        ]),
      ]),
    ],
    ob_scope: [
      IF("act>=6", [...N("The 16-inch on its pier, pointed south, as low as it will go. It can't see anything from here. Elise pointed it there anyway.")],
        [...N("The 16-inch reflector: a white tube on a concrete pier, older than Elise's tenure. A sign-up sheet. The last name on it is from 2019.")]),
    ],
    ob_desk: [
      IF("act==5", [IF("!v_elise", [call("a5_elise")], [...N("Elise's desk. A sticky note on the monitor: FILES NOT ADJECTIVES.")])], [
        IF("act==6", [IF("drop_done&!has:southern_convergence", [call("a6_fit")], [
          IF("has:southern_convergence", [...N("The fit is still on the screen. The residuals, collapsed. A line pointing south.")],
            [say("Elise", "The fit's running. I'm not feeding it anything new until Nadia's finished separating the real from the noise. Garbage in, adjectives out.")]),
        ])], [...N("Elise's desk: three monitors, a stack of referee reports, a mug that says WORLD'S OKAYEST PHYSICIST.")]),
      ]),
    ],
    hr_enter: [
      // T0: the real sky over the ridge (the map no longer forces night)
      IF("night", [...N("Harrow Ridge at night. The array stands in the dark like a field of upturned ears.")], [
        IF("sun:dusk,dawn", [...N("Harrow Ridge in the half-light. The array stands in rows like a field of upturned ears.")],
          [...N("Harrow Ridge in daylight. The array stands in rows like a field of upturned ears, every one of them turned the same way.")]),
      ]),
      IF("party:elise", [say("Elise", "Phones off. Radio quiet zone. They can hear a microwave from the next county.")]),
      ...N("Something out in the array is louder than a microwave. The static has gotten up off the ground."),
      set("hr_seen"),
    ],
    hs_operator: [
      IF("!has:harrow_logs", [
        IF("time:evening,night,late,early", [...N("The night operator has a cardigan, a crossword and thirty-one years at Harrow Ridge.")],
          [...N("The night operator has a cardigan, a crossword and thirty-one years at Harrow Ridge. Her shift ended hours ago. She stayed for you.")]),
        ...S("Operator", "Dr. Warren called. You're the timing man.",
          "Raw logs are in the sub-basement, cage four. Stairs are past the maser room. The lights down there have been bad since the flood.",
          "That appendix, by the way. Corrupted reference data. I wrote that sentence. My supervisor wanted a sentence. I gave him one."),
      ], [say("Operator", "You found cage four. Bring the binders back when you're done, or don't. Nobody's asked for them in nine years.")]),
    ],
    hs_maser: [...N("Behind glass, in a cabinet the size of a refrigerator: the station's hydrogen maser. The most boring, most stable clock in the county. It hums.")],
    hs_rack: [...N("Receivers, a time-interval counter, a strip-chart recorder somebody refuses to retire. Everything labelled in the same careful hand.")],
    hb_exit_locked: [...N("A service stair, up to the station's east room. You'll take it on the way out.")],
    hb_cage: [
      IF("!has:harrow_logs", [
        ...N("Cage four. Log binders on steel shelves. And taped to the cage door, the appendix's conclusion in twenty-point type:",
          "CORRUPTED REFERENCE DATA.", "It looks finished. It looks like it would like you to stop here."),
        IF("party:elise", [say("Elise", "That's not a finding. That's a place to stop thinking.")]),
        ["battle", "ar_t_tidy", { boss: true, noRun: true }],
        ...N("The sign comes down. Behind it, a binder: NIGHT LOG, with the date."),
        IF("party:nadia", [say("Nadia", "A sign that tells you to stop reading. I'm going to need a photo of that.")]),
        give("harrow_logs"),
        ...N("Elise turns pages under the flashlight. She stops at the reference column."),
        ...S("Elise", "Their reference was a hydrogen maser. Their site doesn't touch GPS at all.",
          "Different references, different equipment, the same 4.8 milliseconds at the same second."),
        say("Elise", "The residual is real."),
        ...N("She says it like she's signing something."),
        say("Orion", "Then it isn't the reference. I had a whole theory about the reference."),
        say("Elise", "Good. Now you don't."),
        say("Elise", "Your clocks stepped against the satellites. Theirs stepped against the sky. Whatever those two have in common, it isn't a cable."),
        say("Elise", "It still doesn't say what it is. Don't you dare say what it is."),
        give("residual_real"),
        ["learn", "elise", "error_bars"],
        call("a2_next"),
      ], [...N("Cage four, empty now except for a sign on the floor.")]),
    ],

    // -------------------------------------------------------------------------
    // KLINE
    // -------------------------------------------------------------------------
    ch_kline: [
      IF("!kline_texts&act<5", [call("ch_kline_texts")], [IF("act==5&!v_kline", [call("a5_kline")], [
        IF("!has:kline_letter", [
          IF("mocked_kline&!apologized_kline", [
            say("Kline", "Mr. Mercer."),
            CH(null, [
              ["Apologize", [
                say("Orion", "I was rude about the snow globe. You were telling me what people wrote and I was being clever at you. I'm sorry."),
                set("apologized_kline"),
                say("Kline", "Accepted. Being clever is a sin I commit weekly."),
                call("ch_letter"),
              ]],
              ["Say nothing", [say("Kline", "Mm.")]],
            ]),
          ], [call("ch_letter")]),
        ], [
          IF("act==5", [IF("!v_kline", [call("a5_kline")], [say("Kline", "I said I didn't know. I'm sticking with it. It's served me forty years.")])], [
            IF("act==6", [say("Kline", "People keep bringing me printouts. A confession, a 'final report.' I tell them what I told you: who wrote it, when, and what could they have seen?")], [
              IF("act>=7", [say("Kline", "South, then. I'll pray for you. You don't have to want it. It's not for you, it's for me.")],
                [say("Kline", "Give Sister Agnese my love when you see her. She'll pretend she doesn't want it.")]),
            ]),
          ]),
        ]),
      ])]),
    ],
    ch_kline_texts: [
      ...N("Father Thomas Kline is restacking hymnals nobody uses. He has the patience of a man who has been asked every question twice."),
      say("Kline", "You're Leah Mercer's husband. She does the bake sale signs. You're the one who fixes clocks."),
      say("Orion", "Close enough. I wanted to ask about your bulletin. 'The waters above.'"),
      ...S("Kline", "Ah. Wednesday adult formation. Four people and the coffee. Sit.",
        "\"And God made the firmament, and divided the waters which were under the firmament from the waters which were above.\" Genesis, chapter one.",
        "Job asks whether you can spread out the sky, strong as a molten mirror. Isaiah has the heavens stretched out like a curtain, spread like a tent to dwell in.",
        "Older than either: the Babylonians. Marduk splits the sea monster and sets half of her up as the sky, with a bar and guards, so the waters can't escape.",
        "Ancient people described the sky as a vault. A dome. That tells us how they saw. It does not tell us what is there."),
      give("vault_texts"), set("kline_texts"),
      IF("party:elise", [say("Elise", "'Strong as a molten mirror.' I'd like to see Job's error bars.")]),
      IF("party:nadia", [
        say("Nadia", "Who wrote it, when, what could they have seen. Father, you'd make a decent editor."),
        say("Kline", "I've been told. Usually by editors."),
      ]),
      IF("party:cal", [say("Cal", "I've got a folder on Marduk. It's thinner than you'd think.")]),
      CH(null, [
        ["Ask how an old account could be checked", [say("Kline", "Carefully. Who wrote it, when, what they could have seen, what they were trying to say. Most of the time they were trying to say God is in charge. That's a claim about God, not about weather."), call("ch_letter")]],
        ["Thank him", [say("Kline", "Don't thank me. It's Wednesday material. Come Wednesday."), call("ch_letter")]],
        ["\"So we live in a snow globe, Father?\"", [
          set("mocked_kline"),
          say("Kline", "If that's what you heard, I read it badly. Or you listened badly."),
          say("Kline", "Come back when you've decided whether you're asking."),
        ]],
      ]),
    ],
    ch_letter: [
      ...S("Kline", "One more thing. If whatever you're chasing ever takes you to Rome, and these things have a way of going to Rome, I have an old friend there. Sister Agnese.",
        "She keeps a collection nobody asks for, and she doesn't let people in. She'll let you in with this."),
      give("kline_letter"),
      say("Kline", "Don't make me regret it. She will tell me."),
    ],
    kline_phone: [
      ["sfx", "phone"],
      ...N("St. Brigid's rectory. It rings six times. You picture him walking in from the kitchen."),
      say("Kline", "Kline."),
      IF("has:kline_letter", [say("Kline", "You've got my letter already. Use it. And give Agnese my love.")], [
        IF("mocked_kline&!apologized_kline", [
          say("Kline", "Mr. Mercer. The snow globe man."),
          CH(null, [
            ["Apologize", [
              say("Orion", "I was rude. You were telling me what people wrote and I was being clever at you. I'm sorry."),
              set("apologized_kline"),
              say("Kline", "Accepted. Being clever is a sin I commit weekly."),
              call("kline_send_letter"),
            ]],
            ["Ask for the letter anyway", [say("Kline", "No. Call me back when you've got something else to say.")]],
          ]),
        ], [call("kline_send_letter")]),
      ]),
    ],
    kline_send_letter: [
      ...S("Kline", "You want Agnese. Of course you do. I'll fax her a letter now. She still has a fax. She has opinions about email.",
        "Tell her I sent you. Then let her decide."),
      give("kline_letter"),
    ],
    ch_bulletin: [
      IF("act==1", [...N("The weekly bulletin. Bake sale, Thursday choir, a prayer list. At the bottom, in the parish's tired clip-art frame:",
        "ADULT FORMATION, WEDNESDAYS 7PM: \"THE WATERS ABOVE.\" Genesis 1:6-8, Psalm 19 and the ancient sky. All welcome. Coffee.",
        "Father Kline is at a diocesan meeting until five, a note says.")], [
        IF("act==5", [...N("The bulletin. Someone has pinned a printout of your face to the corner with WE ARE PRAYING FOR ORION written underneath. You can't tell if it's kind.")],
          [...N("The bulletin. ADULT FORMATION: THE WATERS ABOVE. Someone has written 'ask Fr. K about Job 37' in pencil.")]),
      ]),
    ],
    ch_altar: [...N("The altar. Plain linen, two candles, a crucifix that's been here since the mill opened.")],
    ch_desk: [...N("Kline's study desk: commentaries in three languages, a Bible held together with tape, and a crossword he is clearly losing.")],
    ch_parishioner: [
      IF("act>=5", [say("Parishioner", "Father says we should pray for you. I said what for. He said 'clarity.' That seemed fair.")],
        [say("Parishioner", "I come in to sit. It's quiet. Nobody's selling anything.")]),
    ],

    // -------------------------------------------------------------------------
    // CAL AND THE FORTY GIGABYTES
    // -------------------------------------------------------------------------
    sv_cal: [
      IF("act==1", [
        ...S("Cal", "Cal Rourke. Owner, mechanic, and your oil change is Thursday, don't think I forgot.",
          "You've never asked why the Navy went to Antarctica in 1947. I can tell. Come back when you've got time. I've got forty gigabytes."),
      ], [
        IF("act==2&!highjump_dead", [
          IF("!has:forty_gigs", [
            ...S("Cal", "1947. Admiral Byrd takes a navy task force to Antarctica and comes home early. Four thousand men. You know why?",
              "Because they found something down there that shot back."),
            ...N("He slides a folded pamphlet across the parts counter, grease print and all."),
            CH(null, [
              ["Ask where he gets this stuff", [say("Cal", "Everywhere. That's the problem. Everywhere.")]],
              ["Tell him it's nonsense", [say("Cal", "Read it first. Then tell me it's nonsense. That's all I ask anybody.")]],
              ["Take the pamphlet", [say("Cal", "Hang onto that. It's a first printing. Well. A first photocopy.")]],
            ]),
            ...S("Cal", "That's the short version. The long version's on a drive in the back. Forty gigabytes. UFOs, old maps, expeditions, the societies, the prophecies. I've been collecting since I was fifteen."),
            ...N("He wipes his hands on a rag that makes them dirtier."),
            say("Cal", "Dad was on a Deep Freeze ship in '63. He told me about lights."),
            ["wait", 700],
            say("Cal", "Nobody's ever gone through it with me. Not properly. You fix clocks. You check things. Come check this."),
            give("forty_gigs"),
            ["join", "cal"],
            IF("party:elise", [
              say("Elise", "Forty gigabytes isn't evidence. It's a weight."),
              say("Cal", "Then help me carry it, Doc."),
            ]),
            IF("party:nadia", [
              say("Nadia", "Cal Rourke. I have a folder on you."),
              say("Cal", "Everybody's got a folder on me. Mine's bigger."),
            ]),
            obj("Cal's back room at Arden Service: open the forty gigabytes on his computer (top right)."),
          ], [say("Cal", "Computer's in the back. Password's 'password'. Don't judge me. I'll drive the mouse."), ["join", "cal"]]),
        ], [
          IF("act>=5", [say("Cal", "Back again. Good. Shop's been dead since you made me famous. Let's go."), ["join", "cal"]],
            [IF("act>=3&!cy_fl_seed", [
              set("cy_fl_seed"),
              ...N("Cal is sitting on an upturned bucket by the parts shelf, looking at a key on a nail. The tag says UNIT 19."),
              say("Cal", "Dad's footlocker. Came home with him in '63. It's been in my storage unit since the funeral."),
              say("Orion", "What's in it?"),
              say("Cal", "Don't know. Never opened it."),
              ["wait", 900],
              say("Cal", "Shop's slow. Let's go do something."), ["join", "cal"],
            ], [say("Cal", "Shop's slow. Theories are slow. Let's go do something."), ["join", "cal"]])]),
        ]),
      ]),
    ],
    sv_drive: [
      IF("has:forty_gigs", [
        IF("highjump_dead&!boring_open", [...N("The drive's still mounted. /EXPEDITIONS/HIGHJUMP has been renamed HIGHJUMP_DEAD. Cal did that himself.")], [
          ...N("Cal's computer. The drive spins up like a jet engine. Forty gigabytes, nested folders, filenames in capitals."),
          CH("Go in?", [["Open the drive", [["warp", "forty_gigs"]]], ["Not yet", []]]),
        ]),
      ], [...N("Cal's computer. A screensaver of the Antarctic coast, slowly panning. The password sticky note says PASSWORD.")]),
    ],
    sv_bench: [
      IF("act==5&!v_cal", [call("a5_cal")], [...N("Cal's workbench. A torque wrench, a cold coffee, a stack of pamphlets now held down by a much bigger stack of library printouts.")]),
    ],
    sv_shortwave: [
      IF("act>=2", [
        ...N("Cal's shortwave on the shelf, tuned to static. Then a woman's voice, flat and patient."),
        IF("has:plate_record", [...N("Seven. Four. Seven. Four. Then letters, read too fast to catch. You'd swear one was an M. You'd swear to a lot of things this week.")], [...N("Seven. Four. Seven. Four. Then letters, read too fast to catch, then numbers again.")]),
        IF("party:cal", [say("Cal", "Numbers station. Been on that frequency since I was a kid. Somebody's talking to somebody.")]),
        IF("has:plate_record", [say("Orion", "Or I've got a routing code on the brain and I'm hearing it in static.")],
          [say("Orion", "Or somebody likes the sound of their own numbers.")]),
      ], [...N("A shortwave radio, tuned to static. A note taped to it: DON'T TOUCH THE DIAL.")]),
    ],
    fg_enter: [
      ...N("The drive opens like a building. Folders as rooms. Filenames as signs. Somewhere deep in it, something is very sure of itself."),
      IF("party:cal", [say("Cal", "Welcome to thirty years of my life. Mind the UFO folder. Some of those files are big.")]),
      IF("party:nadia", [say("Nadia", "No index. No dates on half of it. I've seen county records kept worse. Not many.")]),
      set("fg_seen"),
    ],
    fg_back_locked: [...N("An exit. It's not time to leave yet.")],
    fg_lore_ufo: [
      ...N("/UFO/2009_parking_lot.jpg. A blurry light over a parking lot. The metadata says a phone's lens flare."),
      IF("party:cal", [say("Cal", "Metadata can be faked.")]),
      say("Orion", "So can lens flare. Fakes are easier to make than lights in the sky. I'm just playing the odds."),
    ],
    fg_lore_maps: [
      ...N("/MAPS/1531_southern_continent.tif. A real old map with a great southern landmass drawn on it.",
        "Drawn from guesswork and symmetry. The mapmakers assumed there had to be land down there to balance the north."),
      say("Orion", "They were right for the wrong reasons. That happens more than people like."),
      IF("party:elise", [say("Elise", "Symmetry is a good reason to look. It's a terrible reason to conclude.")]),
    ],
    fg_lore_soc: [
      ...N("/SOCIETIES/handshakes_DIAGRAMS. Forty pages of handshake diagrams. Three are the same diagram, rotated."),
      IF("party:cal", [say("Cal", "Okay, that one's embarrassing.")]),
    ],
    fg_lore_pro: [
      ...N("/PROPHECY/dates.txt. Twelve end-of-the-world dates. All passed. The file was last modified the day after the most recent one."),
      IF("party:elise", [say("Elise", "Twelve predictions, twelve misses. That's a cleaner dataset than most I referee.")]),
    ],
    fg_lore_forum: [
      ...N("/FORUM/the_south.html. Every thread ends in the same place: a screenshot of a coastline and a man saying 'they don't let you go there.' Nobody in the thread has tried."),
      IF("party:nadia", [say("Nadia", "Nine hundred posts, and not one of them picked up a phone.")]),
    ],
    fg_boring: [
      IF("!highjump_dead", [
        ...N("A desk in a gray room, and on it one gray folder named BORING. Two hundred and twelve files."),
        IF("party:cal", [say("Cal", "Skip that one. Survey memos and procurement. It's nothing.")], [...N("It looks like nothing.")]),
      ], [
        IF("boring_open", [
          IF("!has:survey_memo", [
            ...N("BORING. Procurement. Fuel invoices. Survey coordination memos, scanned crooked.",
              "One memo, 1984: SURVEY COORDINATION - WORKING GROUP DISTRIBUTION. Header routing: MRDN-7.",
              "And a scan of a library index card: a southern voyage log, with later corrections, held in an archive in Rome."),
            IF("party:cal", [say("Cal", "...Huh. I scanned those because they were in the same box as the good stuff. They were the good stuff.")]),
            give("survey_memo"), give("rome_index_card"),
            call("a2_next"),
          ], [...N("BORING. It wasn't.")]),
        ], [
          ...N("The gray folder. Cal's hand is on the mouse."),
          say("Cal", "You said you were done."),
        ]),
      ]),
    ],
    fg_boss: [
      IF("!highjump_dead", [
        ...N("/EXPEDITIONS/HIGHJUMP. Four hundred files. Scans of scans. A newspaper interview, translated twice. A diagram of saucers over the ice in a font from 2004."),
        IF("party:cal", [say("Cal", "This is the one. This is the one I'd bet the shop on."), ["wait", 700], say("Cal", "This one's his.")]),
        say("Orion", "Then let's check it against the record."),
        ...N("The record is dull and complete. Operation Highjump: a navy expedition, the austral summer of 1946 to 1947. A summer operation, planned to leave before winter.",
          "It left before winter. Three men were lost when a seaplane went down. No combat. One group sailed a few weeks early, because of the pack ice.",
          "The story doesn't want to die. It gets up out of the files and comes at you, all four thousand men of it."),
        ["battle", "ar_t_version", { boss: true, noRun: true }],
        IF("party:cal", [
          say("Cal", "...That's it? That's what was there?"),
          say("Orion", "That's what was there."),
          say("Cal", "Thirty years, Orion."),
        ]),
        say("Orion", "If you want the truth, you have to be willing to kill the version you wanted."),
        ["learn", "orion", "kill_version"],
        give("highjump_record"), set("highjump_dead"),
        ...N("Cal doesn't say anything for a long time. He turns a socket wrench over and over in his hand."),
        ...S("Cal", "Fine. Fine. So that one's garbage. You know what isn't? The boring folder.",
          "Survey memo, routing code on the header. An index card for some old ship's log they keep in Rome. Nobody ever looks at the boring folder."),
        CH(null, [
          ["\"Show me the boring folder.\"", [say("Cal", "Back by the entrance. The gray room, the folder on the desk."), set("boring_open"), call("a2_next")]],
          ["\"I'm done, Cal.\"", [
            set("cal_dismissed"),
            say("Cal", "...Yeah. Okay. Everybody's done with Cal eventually."),
            say("Cal", "I'm still coming. You're not done with whatever this is, and I don't have anything else going on."),
            call("a2_next"),
          ]],
        ]),
      ], [...N("HIGHJUMP_DEAD. A summer operation. Three men lost. It's enough. It was always enough.")]),
    ],

    // -------------------------------------------------------------------------
    // TOWN FLAVOR
    // -------------------------------------------------------------------------
    ar_phone_booth: [
      ...N("A payphone outside St. Brigid's, one of the last in the county. It still works, mostly out of spite."),
      IF("act==6&has:memo_1978", [say("Orion", "Daniel was right. The real one looks like the fakes.")]),
      ["save"],
    ],
    ar_park_board: [
      IF("act<5", [...N("Mercer Green noticeboard. LOST CAT (FOUND). Guitar lessons. A town council agenda: item 7, 'license plate reader contract renewal.' Item 8, 'other business.'")], [
        IF("act==5", [...N("The noticeboard. Someone has pinned a printout: THE TRUTH ABOUT ORION MERCER. Someone else has pinned a guitar-lessons flyer over it. Arden.")],
          [...N("The noticeboard. Six new flyers about the sky. One about a cat. The cat is the only one with a phone number.")]),
      ]),
    ],
    ar_sedan: [
      IF("has:plate_record", [
        IF("act<5", [...N("A gray sedan outside the Lantern, two men in it, engine running. You can't read the plate from here.",
          "One man faces the doorway. The other turns a folded page against the steering wheel. Neither looks over while you watch.")],
          [...N("The gray sedan is gone. A parking ticket flutters where it was. Somebody paid it.")]),
      ], [...N("A gray sedan. Engine running. Somebody's waiting for somebody.")]),
    ],
    ar_water_tower: [...N("The Arden water tower. ARDEN in faded blue, and under it, painted over twice and still visible, CLASS OF '97.")],
    ar_town_sign: [...N("ARDEN. POP. 4,212. HOME OF THE 1971 STATE RUNNERS-UP.")],
    ar_plant_sign: [
      ...N("PLANT RD, with an arrow pointing north. Under it: ARDEN FIELD SYSTEMS. DELIVERIES AT GATE."),
      ...N("Somebody has put a Browns sticker over the speed limit. You have a good idea who."),
    ],
    ar_leah_back: [["unset", "leah_out"]],
    ar_door_hale: [IF("tn_wreath_down", [...N("Mrs. Hale's door. A bare nail where the wreath was, and a clean circle on the paint around it.")], [
      IF("holiday:christmas", [...N("Mrs. Hale's door. A wreath that's been up since a Christmas nobody can remember. This month, for once, it looks like it's on time.")],
        [...N("Mrs. Hale's door. A wreath that's been up since a Christmas nobody can remember.")]),
    ])],
    ar_door_house3: [...N("The Pruitts' place. A dog inside barks twice and stops, like it's decided you're fine.")],
    ar_door_duplex: [...N("A Foundry Lane duplex. Two doorbells, one of them taped over.")],
    ar_door_evan: [
      IF("act>=5", [...N("Evan's door. He's out on the step, not inside.")], [...N("Evan's house. His truck's not in the drive. Gate motors wait for no man.")]),
    ],
    ar_hale: [
      IF("act==1", [HELLO("Mrs. Hale", "Orion. Supposed to turn cold by Thursday.")], [
        IF("act<5&tn_gene_hale", [
          HELLO("Mrs. Hale", "Orion. Supposed to turn cold by Thursday."),
          ...N("She says it the way Gene said it. You know that now."),
        ], [IF("act<5", [
          HELLO("Mrs. Hale", "Orion. Supposed to turn cold by Thursday."),
          ...N("You nod. She takes three steps, turns, and smiles at you again."),
          HELLO("Mrs. Hale", "Orion. Supposed to turn cold by Thursday."),
          ...N("Same words. Same pause before Thursday. She doesn't seem to notice."),
          CH(null, [
            ["Ask whether she meant to repeat that", [say("Mrs. Hale", "Repeat what, dear?")]],
            ["Smile back", []],
            ["Remember the wording; she may just be distracted", [say("Orion", "She's eighty-one. I repeat myself and I'm thirty-four.")]],
          ]),
        ], [
          IF("act==5", [say("Mrs. Hale", "Two men came by asking about you. Polite. I told them you water your lawn too much.")],
            [say("Mrs. Hale", "You look tired, Orion. Whatever it is, it'll keep. Things mostly do.")]),
        ])]),
      ]),
    ],
    ar_mail: [
      IF("act>=6", [say("Ruth", "Bills and catalogs. Back to normal. Congratulations.")], [
        IF("act==5", [say("Ruth", "You've been getting a lot of mail. Some of it's... I'd open it with gloves on. I'm not saying which.")],
          [say("Ruth", "Running late. I'm always running late. The route was designed by somebody who'd never walked it.")]),
      ]),
    ],
    ar_retirees: [
      say("Laszlo", "That fence line's been eighteen inches onto my property since 1974."),
      say("Andy", "The survey says it's not."),
      say("Laszlo", "The survey's wrong."),
      say("Andy", "The survey's never wrong. The survey is a document."),
      IF("has:plate_record", [say("Orion", "(A document proves what someone wrote.)")]),
    ],
    ar_kid: [
      IF("act>=7", [say("Kid", "Is it true you're going to the bottom of the world? Bring me a penguin. A small one.")], [
      IF("act>=5", [say("Kid", "Are you the guy from the video? My mom says you're either a genius or you need to lie down.")],
        [say("Kid", "I can hold my breath for forty seconds. Do you want to see? I'll do it anyway.")]),
      ]),
    ],
    ar_kid_ceiling: [
      ...N("Kids on the green playing a game you don't know. One of them is It."),
      say("Kid", "Under the parachute the sky's a ceiling! You can't go past the edge!"),
      ...N("They all stop at once and look at you. Then they go back to playing."),
      CH(null, [["Ask who taught them that", [say("Kid", "Mrs. Mercer. At recess. It's the parachute game."), ...N("There's no parachute. They're playing it from memory.")]], ["Keep walking", []]]),
    ],
    ar_walker: [
      IF("act>=6", [say("Walker", "Saw your wife on the loop again this morning. Thought you'd want to know.")], [
      IF("act>=5", [say("Walker", "I walk this loop every day. You used to too, with your wife. Haven't seen her lately.")],
        [IF(WET, [say("Walker", "Wet one. They say cold by Thursday.")], [
          IF("hour>=5&hour<12", [say("Walker", "Lovely morning. They say cold by Thursday.")], [
            IF("time:afternoon", [say("Walker", "Lovely afternoon. They say cold by Thursday.")],
              [IF("time:evening", [say("Walker", "Lovely evening. They say cold by Thursday.")], [say("Walker", "Can't sleep either? They say cold by Thursday.")])]),
          ]),
        ])]),
      ]),
    ],
    ar_foundry: [
      IF("act>=5", [say("Neighbor", "Somebody parked outside my place for three hours yesterday. Asked if I knew you. I said everybody knows everybody. He didn't laugh. I wasn't joking.")],
        [say("Neighbor", "Plant used to run three shifts. Now it runs one and a half. The half is Evan.")]),
    ],
    mt_clerk: [say("Clerk", "Forecast said sun all week. I brought an umbrella anyway. Around here, that's the safer bet."), ["shop", "ar_mart"]],
    mt_clerk5: [
      IF("mt_forecast2", [IF("act>=6", [say("Clerk", "I say the umbrella thing to everybody. My dad said it behind this register for forty years. Somebody has to.")],
        [say("Clerk", "We got the good stuff in. Trauma kits. Don't ask why.")])], [
        say("Clerk", "Forecast said sun all week. I brought an umbrella anyway. Around here, that's the safer bet."),
        ...N("The same words, down to the pause before 'umbrella.' She's already turning to the register."),
        set("mt_forecast2"),
      ]),
      ["shop", "ar_mart_late"],
    ],
    mt_rack: [...N("A magazine rack. Hunting, quilting, a tabloid headline about Antarctica that has been the same tabloid headline about Antarctica since 1988.")],
    bk_clerk: [
      IF("tn_p11_done", [say("Kim", "He's been whistling since your friend came in. It's unbearable. Do you want a cruller?")],
        [say("Kim", "Pie's the same as the Lantern's. Dad bakes it for Sarah. Don't ask him what kind.")]),
      ["shop", "ar_bakery"],
    ],
    bk_receipt: [
      IF("act>=2&!bk_receipt", [
        ...N("A receipt somebody left on the counter. One loaf, one box of pastries. The total looks right. The date at the bottom is tomorrow's."),
        say("Kim", "Something wrong with it?"),
        CH(null, [
          ["Ask whether the till date is wrong", [say("Kim", "That clock's been wrong before. Dad sets it by the oven. I'll check it when I have a minute.")]],
          ["Leave it on the counter", []],
        ]),
        set("bk_receipt"),
      ], [...N("The counter. Crumbs, a bell, a jar of day-olds.")]),
    ],
    bn_teller: [
      IF("act==2&has:plate_record", [say("Teller", "MRDN? That's not one of ours. Our routing numbers are nine digits and we never put letters in them. Letters are for people with something to hide. I'm kidding. Mostly.")],
        [IF("season:summer", [HELLO("Teller", "Mr. Mercer. Hot enough for you? My husband wants to refinance. I told him, honey, I work here. I know exactly what the rates are doing.")],
          [HELLO("Teller", "Mr. Mercer. Cold enough for you? My husband wants to refinance. I told him, honey, I work here. I know exactly what the rates are doing.")])]),
    ],
    vm_clerk: [say("Motel Clerk", "Valley Motel. Clean sheets, quiet nights, and I don't ask questions. Twenty dollars."), ["inn", 20], ["save"]],
    vm_ice: [...N("An ice machine. It makes a noise like it's thinking about it.")],
    cg_student: [
      IF("act>=5", [say("Student", "Dr. Warren put a sign on her door that says 'NO, I WILL NOT COMMENT.' It's laminated.")],
        [IF("wd:thu", [say("Student", "Physics midterm today. Dr. Warren doesn't curve. She says the universe doesn't curve. Then she laughs. Alone.")],
          [say("Student", "Physics midterm Thursday. Dr. Warren doesn't curve. She says the universe doesn't curve. Then she laughs. Alone.")])]),
    ],
    cg_student2: [say("Student", "The observatory's open if Dr. Warren's in. She's always in. Some people think she lives there.")],
    cg_physics: [...N("Hale Hall, Physics. The door is locked. A flyer: COLLOQUIUM: 'CLOCKS, AND WHY THEY DISAGREE.' Last spring.")],
    cg_sign: [...N("ARDEN COLLEGE. EST. 1871. LUX IN VALLE.")],
    lb_librarian: [
      IF("act<5", [say("Librarian", "We close at nine. People go to the diner terminal after nine. We are aware of the diner terminal.")],
        [say("Librarian", "Someone asked for every book we have on Operation Highjump. Then they returned them all the same afternoon and said 'oh.'")]),
    ],
    lb_terminal: [
      ...N("The library catalogue. Operation Highjump: three books, a navy report, a newspaper archive.",
        "The record is dull and complete, as records usually are."),
    ],
    lb_terminal2: [...N("Interlibrary loan. Someone has requested 'Southern Voyage Logs, Corrections, 1700-1850, Rome.' The request was denied: non-circulating.")],

    // -------------------------------------------------------------------------
    // ACT V: THE WRONG GOD
    // -------------------------------------------------------------------------
    a5_walk: [
      IF("!a5_question", [call("a5_intro")]),
      call("ar_investigators"),
    ],
    // L1: the arrival on Maple Street; the front walk (a5_walk / the investigators) is the next stop
    a5_l_maple: [call("a5_intro"), call("a5_next")],
    a5_intro: [
      // T0: the real weather on Maple Street
      IF(WET, [
        ...N("Arden. Same water tower, same wet brick, same Lantern sign, its L still checking itself."),
        ...N("The monk called it the edge of creation. You've spent a week not saying the last word of it. On Maple Street, in the rain, you say it to yourself."),
      ], [IF("weather:snow,sleet,blizzard", [
        ...N("Arden. Same water tower, same brick with snow in the joints, same Lantern sign, its L still checking itself."),
        ...N("The monk called it the edge of creation. You've spent a week not saying the last word of it. On Maple Street, in the snow, you say it to yourself."),
      ], [
        ...N("Arden. Same water tower, same brick, same Lantern sign, its L still checking itself."),
        ...N("The monk called it the edge of creation. You've spent a week not saying the last word of it. On Maple Street, on the walk home, you say it to yourself."),
      ])]),
      say("Orion", "If something made all this, why would it stay silent? The old stories have it shouting. Floods. Plague. Fire on the mountain. Now nothing."),
      ...N("Nobody on Maple Street has an answer. Nobody on Maple Street was asked."),
      ...N("Somebody at the Lantern filmed you, weeks ago, explaining the clock over a coffee. While you were in Rome it went around the county. Leah sent you the link. You haven't opened it."),
      IF("!party:elise|!party:nadia|!party:cal", [...N("Elise, Nadia and Cal are waiting on Maple Street. Nobody called anybody. They just came.")]),
      IF("!party:elise", [["join", "elise"]]), IF("!party:nadia", [["join", "nadia"]]), IF("!party:cal", [["join", "cal"]]),
      set("a5_question"),
    ],
    ar_investigators: [
      IF("!a5_question", [call("a5_intro")]),
      // Round two (hours): they keep office hours (inv1/inv2 stand on the walk 8 AM to 9 PM). Outside them, a card and a voicemail.
      IF("!here:inv1", [
        ...N("Nobody on the front walk. The porch light's on, and there's a business card wedged in the storm door at eye level, where you can't miss it."),
        ...N("On the back, in ballpoint: SORRY WE MISSED YOU."),
        ["sfx", "phone"],
        ...N("Your phone has a voicemail from a number with no name. A man's voice, polite, from a parked car:"),
        say("Voicemail", "Mr. Mercer. Nobody's being arrested. We're with a federal office that sounds more interesting than it is. We'd just like to understand what you have and who you've shown it to."),
        say("Voicemail", "We'll try you again at a reasonable hour. Thanks for your time."),
        set("a5_inv_card"),
      ], [
      ...N("Two men in good raincoats on your front walk. One holds out a card before you can ask."),
      ...S("Investigator", "Mr. Mercer. Nobody's being arrested. We're with a federal office that sounds more interesting than it is.",
        "You've been to Washington. And Rome. And you've been asking about a working group that, for the purposes of this conversation, we've never heard of.",
        "We'd just like to understand what you have and who you've shown it to."),
      CH(null, [
        ["Answer their questions", [
          say("Orion", "A timing residual. Some old memos. A name. A correction in a ship's log. That's it. That's everything."),
          ...N("The second man writes it down carefully."),
          say("Investigator", "Thank you. That's very helpful."),
          say("Orion", "Is it?"),
          say("Investigator", "Honestly? Not really. But it's what we were asked to ask."),
          set("talked_investigators"),
        ]],
        ["Take the card and close the door", [IF("time>=evening", [say("Investigator", "Of course. Have a good evening, Mr. Mercer.")], [say("Investigator", "Of course. Have a good day, Mr. Mercer.")])]],
        ["Ask who sent them", [
          say("Investigator", "Somebody who'd like to know whether you're going to make his week harder."),
          say("Investigator", "For what it's worth, I don't think he knows the answer to what you're asking either. Nobody I've met does."),
        ]],
      ]),
      ]),
      ...N("The card has a phone number, an office, and no name."),
      give("investigator_card"),
      set("investigators_done"),
      call("a5_next"),
    ],
    a5_next: [
      IF("act==5", [
        IF("!investigators_done", [obj("Go home. The Mercer house, Maple Street.")], [
          IF("!v_leah", [obj("Leah's in the kitchen with her coat on.")], [
            IF("!v_kline", [obj("Why would anything that made this stay silent? Ask Father Kline at St. Brigid's.")], [
              IF("!v_preacher", [obj("There's a preacher in Mercer Green, the park on Main Street. He has an answer. Loudly.")], [
                IF("!v_cal", [obj("Ask Cal. His workbench at Arden Service, in the back room.")], [
                  IF("!v_elise", [obj("Ask Elise. Her desk at the college observatory.")], [
                    IF("!v_evan", [obj("Evan lives on Foundry Lane, north of Main. He hasn't called.")], [
                      set("a5_ready"),
                      IF("!a5_published", [obj("The study computer at home. Decide what to do with the files.")],
                        [obj("Pull your files out of the flood.")]),
                    ]),
                  ]),
                ]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],
    a5_kline: [
      say("Orion", "Father, I keep asking myself the same thing. If something made all this, why's it gone so quiet?"),
      say("Kline", "You want the seminary answer or mine?"),
      ...S("Kline", "The seminary answer: a creator who answered on demand would leave no room to choose. Love that can't be refused isn't love. It's weather.",
        "Mine is that I don't know, that I pray anyway, and that those two things have lived in the same house for forty years without killing each other."),
      say("Orion", "That's not an answer."),
      say("Kline", "No. It's a priest admitting he doesn't have one. Rarer."),
      set("v_kline"), call("a5_next"),
    ],
    ar_preacher: [
      IF("act==5&!v_preacher", [
        // in the small hours he keeps his voice down; the sermon is the same
        IF("time:night,late", [...S("Preacher", "Silence is judgment, friend. You want to know why heaven doesn't answer? It already did, and you weren't listening.",
          "Pharaoh asked for a sign. Sodom asked for a sign. You've had yours. Silence is what comes after the last one. Go on. I'm only saying it quietly because the geese are asleep.")],
          [...S("Preacher", "SILENCE IS JUDGMENT! You want to know why heaven doesn't answer? Because it already did, and you weren't listening!",
          "Pharaoh asked for a sign! Sodom asked for a sign! You've had your signs, friend. Silence is what comes after the last one.")]),
        CH(null, [
          ["Listen", [
            ...N("He notices you're still standing there. His voice drops to a normal size."),
            say("Preacher", "My daughter doesn't call either. I know the difference between silence and absence. Most days."),
          ]],
          ["Walk on", [say("Preacher", "WALK ON, THEN! They all walk on!")]],
        ]),
        set("v_preacher"),
        // the rest of the question round happens here, in the park, with whoever is walking with you
        IF("party:cal&!v_cal", [
          ["wait", 900],
          ...N("You walk to the far end of the green. Cal has been quiet the whole way, which for Cal is a kind of shouting."),
          call("a5_cal_ask"),
        ]),
        IF("party:elise&!v_elise", [
          ["wait", 900],
          ...N("Elise is standing a little apart with her arms folded, the way she stands at the back of colloquia."),
          call("a5_elise_ask"),
        ]),
        call("a5_next"),
      ], [
        IF("act==6", [IF("tn_lyle_reply", [...N("Brother Lyle is on the bench, not preaching. He nods at you like a man who's been told to keep it short.")],
          [say("Brother Lyle", "Everybody's got a document now! Everybody's got a video! The Lord didn't need a video!")])],
          [say("Brother Lyle", "Silence is judgment, friend. Go home to your wife.")]),
      ]),
    ],
    a5_cal: [call("a5_cal_ask"), call("a5_next")],
    a5_cal_ask: [
      say("Cal", "You want my theory? You won't like it."),
      ...S("Cal", "Maybe it left. Built the thing, wound it up, walked off. Like a guy who sells a house and leaves the furniture.",
        "Everything you've shown me says somebody was paying attention once. Nothing says anybody is now."),
      say("Orion", "That sounds more like a feeling, Cal."),
      say("Cal", "Most of my theories are. Learned that from you. Thanks for that, by the way. Ruined my whole hobby."),
      set("v_cal"),
    ],
    a5_elise: [call("a5_elise_ask"), call("a5_next")],
    a5_elise_ask: [
      say("Orion", "If something built it, why doesn't it answer?"),
      ...S("Elise", "Why are you assuming whatever built anything deserves the word God?",
        "You've watched me throw out good-looking results for weeks because I couldn't see the method. Do me the courtesy of doing it to your own vocabulary.",
        "'Creator.' 'Silent.' 'Answer.' Adjectives. Bring me files, not adjectives."),
      say("Orion", "And if the files run out?"),
      say("Elise", "Then we say so, in writing, and we stop there."),
      say("Elise", "I've started a fit. Everything. Your residual, Harrow, the dataset, the correction. It'll take days. Don't ask me what it says until it says something."),
      set("v_elise"),
    ],
    ar_evan5: [
      IF("act==5&!v_evan", [
        say("Evan", "Orion. You look like hell. Got a minute? I've got a minute."),
        say("Evan", "They changed your badge, you know. Bench 03's mine now. I didn't ask for it. I'm not giving it back either. It's a good bench."),
        say("Orion", "Evan. The residual. MERIDIAN. Rome. All of it. What if I'm right?"),
        say("Evan", "Let's say you're right. Completely right."),
        say("Evan", "What the hell do you want me to do tomorrow morning?"),
        ...N("You don't have an answer. He doesn't seem to expect one."),
        IF("wd:thu", [say("Evan", "I've got a gate motor at six and a kid with a science fair tonight. Whatever's wrong with the sky can get in line.")],
          [say("Evan", "I've got a gate motor at six and a kid with a science fair Thursday. Whatever's wrong with the sky can get in line.")]),
        CH(null, [
          ["\"Fair.\"", [IF("wd:tue", [say("Evan", "It's not fair. It's Tuesday.")], [say("Evan", "It's not fair. It isn't even Tuesday.")])]],
          ["\"That's not an answer.\"", [say("Evan", "It wasn't a question. Not for me.")]],
        ]),
        set("v_evan"), call("a5_next"),
      ], [
        IF("act>=7", [say("Evan", "South, huh. I'm not coming to the airport, so don't make it a thing. Bring me back a rock. A normal rock. Don't bring me a weird rock.")],
          [IF("wd:tue", [say("Evan", "Still here. Still Tuesday. Science fair went fine. The volcano erupted on schedule, which is more than I can say for anything you've been looking at.")],
            [say("Evan", "Still here. Still holding out for Tuesday. Science fair went fine. The volcano erupted on schedule, which is more than I can say for anything you've been looking at.")])]),
      ]),
    ],
    a5_publish: [
      ...N("The study. Everything you have, in one folder: the capture, the Harrow Ridge logs, MERIDIAN's paper, the southern correction. Nadia's caveats in the margins."),
      say("Nadia", "If you post it, the caveats go up top. Every one. People quit reading by paragraph three."),
      say("Elise", "Post the error bars. Nobody reads the error bars. Post them anyway."),
      CH(null, [
        ["Publish everything, with the caveats", [
          set("published"),
          ...N("You write four careful paragraphs and attach the files. Nadia props her phone against the sugar bowl and films you reading the caveats out loud, all of them, four minutes. You press the button at {time}.",
            "Seventeen minutes later there are nine hundred replies. By the next morning, the internet has done what the internet does.",
            "By then you also understand the caveats were for you, not for them."),
        ]],
        ["Don't publish", [
          ...N("You close the laptop. Nadia doesn't argue."),
          say("Nadia", "...Somebody else just did. Half your bench export, a caption you didn't write, and that phone video from the Lantern. This time it isn't just the county watching."),
          ...N("The internet does what the internet does either way."),
        ]],
      ]),
      ...N("People call you a government agent. People call you insane. A church in Tennessee calls you a prophet; a church in Columbus calls you a warning. Somebody posts your address."),
      say("Nadia", "We go in and pull out what's ours. The files, the caveats, your address. The rest can drown."),
      set("a5_published"), obj("Pull your files out of the flood. Get your address down, then find the top of the thread."),
      ["warp", "echo_chamber"],
    ],
    ec_exit_locked: [...N("You can log off. It won't log off you.")],
    ec_dox: [
      IF("!ec_dox_done", [
        ...N("Your address, pinned at the top of a reply chain. A photo of your house. Leah's car in the drive."),
        say("Nadia", "Report, report, report. Screenshot first. Then report. Then we find the person who posted it and see who they work for."),
        ...N("It takes twenty minutes. It comes down. It will go back up somewhere else. That's not a reason not to take it down."),
        set("ec_dox_done"), give("first_aid", 2),
      ], [...N("The pin is gone. A hole where your address was.")]),
    ],
    ec_lore1: [...N("REPLY: he's obviously a fed. REPLY: he's obviously crazy. REPLY: why not both. 4,400 likes.")],
    ec_lore2: [...N("A sermon, transcribed: 'This man has touched the hem of Revelation.' Another, from the next state over: 'This man is what pride looks like.' Both have the same number of views.")],
    ec_lore3: [...N("A quote of you that you never said, in a font that suggests you said it on a mountain. Shared 80,000 times. The real quote has the word 'probably' in it. The real quote has eleven shares.")],
    ec_boss: [
      IF("!echo_done", [
        IF("!ec_dox_done", [...N("Not yet. Your address is still pinned somewhere in here. That comes first."), say("Nadia", "East side. The dox thread. Then this.")], [
          ...N("The top of the thread. Ten thousand replies, and every one of them is certain."),
          say("Nadia", "You don't win this. You just stop it being about you."),
          ["battle", "ar_t_replies", { boss: true, noRun: true }],
          ...N("The thread doesn't end. Threads don't. But it stops being about you, the way a flood stops being about the house."),
          say("Nadia", "Your address is down. The files are still up, caveats attached. Most people will read the caption. Some will read the files."),
          say("Elise", "Some is the number we work with."),
          set("echo_done"),
          ["act", 6, "Losing the Thread"],
          ["warp", "mercer_house", "study"],
          ...N("Then everything starts arriving at once."),
          ...N("Leaks. Counter-leaks. A two-hundred-page 'Final Report.' A video of a man in a lanyard confessing to all of it. A memo from 1978 that half the internet says is fake."),
          obj("Too much is coming in. Nadia is sorting it at the Lantern's back booth."),
        ]),
      ], [...N("The top of the thread. Somebody new is being yelled at now.")]),
    ],

    // -------------------------------------------------------------------------
    // ACT VI: LOSING THE THREAD
    // -------------------------------------------------------------------------
    a6_drop_enter: [
      ...N("Nadia has three laptops open and a legal pad with three columns: REAL, FAKE, DON'T KNOW. The DON'T KNOW column is the longest."),
      ...S("Nadia", "Four thousand files in a week. Most of it's recycled. Some of it's made up. Some of it's real and being laughed at because it looks like the made-up stuff.",
        "Three things matter. The 'Final Report.' The confession video. And a 1978 memo. We sort those three, and we let everything else be weather."),
      IF("!party:nadia", [["join", "nadia"]]), IF("!party:elise", [["join", "elise"]]), IF("!party:cal", [["join", "cal"]]),
      obj("The Drop: find the Final Report (north-west), the confession video (north-east) and the 1978 memo (south-west)."),
      ["warp", "the_drop"],
    ],
    dr_enter: [...N("The drop opens like a warehouse of paper. Everything is labelled URGENT. Nothing is labelled SOURCE."), set("dr_seen")],
    dr_lore1: [...N("A screenshot of a screenshot of a document. The original, three layers down, is a pizza menu.")],
    dr_lore2: [...N("'LEAKED: THE ANTARCTIC TREATY'S SECRET ANNEX.' The annex is the treaty's real annex, which is public, and mostly about seals.")],
    dr_memo: [
      IF("!drop_memo", [
        ...N("A scan of a typewritten memorandum, 1978. Somebody online has circled the date in red and written FAKE LOL.",
          "MERIDIAN WORKING GROUP. Polar baseline residuals persist after reprocessing. No model accounts. Recommend continued review."),
        say("Nadia", "Two hundred thousand people think this one's fake."),
        CH(null, [
          ["Bin it with the fakes", [say("Nadia", "Not this one. Not yet. I want a second source before anything goes in the bin."), set("binned_memo")]],
          ["Hold it for checking", [say("Nadia", "Good. That's the hardest pile. The one you don't get to decide yet.")]],
        ]),
        give("memo_1978"),
        say("Orion", "There's one person who'd know."),
        ["sfx", "phone"],
        ...N("Daniel Cho picks up on the first ring, which tells you something about his evenings."),
        say("Daniel", "Mercer."),
        say("Orion", "A 1978 MERIDIAN memo. Polar baseline residuals. It's all over the internet with FAKE written on it."),
        ...N("A long pause. Paper moving."),
        ...S("Daniel", "It's real. I've read the original. It's in a box I'm not supposed to tell you exists.",
          "Which is the problem, isn't it. The real one looks like the fakes, and the fakes look better.",
          "Don't quote me. That one I mean."),
        IF("sp_told_1994", [
          say("Daniel", "And Mercer. March '94. The box is there. The folder for that week is empty. Not redacted. Empty."),
          say("Daniel", "Which usually means somebody borrowed it in 1996 and retired. Usually."),
        ]),
        IF("investigators_done", [
          say("Daniel", "The two men on your walk. They asked me whether you were going to make my week harder."),
          say("Orion", "What did you tell them?"),
          say("Daniel", "Yes."),
        ]),
        set("drop_memo"), call("a6_check"),
      ], [...N("The memo, in the HOLD pile. Real. Laughed at. Both.")]),
    ],
    dr_report: [
      IF("!drop_report", [
        ...N("THE FINAL REPORT. Two hundred pages, letterhead, signatures, a seal. It explains everything: the residual, the south, the silence. It names names."),
        say("Nadia", "It's very complete. That's my first problem with it."),
        say("Orion", "Look at the date on it. 1971."),
        IF("party:elise", [say("Elise", "And it's set in a typeface that wasn't released until 1996.")], [say("Orion", "And it's set in a typeface that wasn't released until 1996.")]),
        ...N("The Report doesn't like that. It draws itself up to its full official height."),
        ["battle", "ar_t_report", { boss: true, noRun: true }],
        say("Nadia", "A document proves what someone wrote. This one proves somebody owned a font license."),
        give("report_debunked"), set("drop_report"), call("a6_check"),
      ], [...N("The Final Report, in the FAKE pile, under a coffee cup.")]),
    ],
    dr_confession: [
      IF("!drop_confession", [
        ...N("A video, ninety seconds. A man in a lanyard, in front of a flag, confessing to all of it. Four million views."),
        say("Nadia", "Watch his left ear. Watch the edge of the collar when he turns."),
        ...N("The collar melts into his neck for six frames. Nobody born ever blinked like that."),
        ["battle", "ar_t_confession", { noRun: true }],
        IF("party:cal", [say("Cal", "I'd have believed that. Six months ago I'd have put that on a T-shirt.")]),
        give("confession_debunked"), set("drop_confession"), call("a6_check"),
      ], [...N("The confession, paused on the frame where the collar melts.")]),
    ],
    a6_check: [
      IF("drop_memo&drop_report&drop_confession", [
        set("drop_done"),
        say("Nadia", "That's the three. Real, fake, fake. Everything else is weather."),
        obj("Elise has MERIDIAN's dataset and the southern correction. The college observatory."),
      ], [
        IF("!drop_report", [obj("Still in the Drop: the Final Report (north-west wing).")], [
          IF("!drop_confession", [obj("Still in the Drop: the confession video (north-east wing).")], [obj("Still in the Drop: the 1978 memo (south-west room).")]),
        ]),
      ]),
    ],
    a6_fit: [
      ["followers", false], set("a6_fit_on"), ["quiet", true],
      ["music", "night"],
      IF("night", [...N("The observatory at night. Elise hasn't slept; you can tell because she's being polite.")],
        [...N("The observatory, with the blinds down. Elise hasn't slept; you can tell because she's being polite.")]),
      ...N("She sits down at her own desk like it belongs to somebody she respects, and turns the middle monitor toward you."),
      ["wait", 900],
      ...S("Elise", "MERIDIAN's historical dataset. The southern correction from Rome. Your residual. Harrow Ridge. The 1978 memo's numbers, folded in on the last pass, standing up. I fit all of it.",
        "Global measurements match spherical geometry almost perfectly. Satellites, clocks, circumnavigation, every survey anyone ever did. Almost perfectly."),
      IF("has:tn_darlene_1994", [
        say("Elise", "I left out the 1994 line. One handwritten entry is an anecdote."),
        ["wait", 700],
        say("Elise", "It's in the margin of the plot anyway. In pencil."),
      ]),
      ["wait", 900],
      say("Elise", "Under a different metric, the historical residuals collapse. Not shrink. Collapse."),
      ["wait", 1200],
      say("Elise", "It doesn't mean the world isn't what we measure. It means what we measure from in here might not be the whole description."),
      ["wait", 900],
      say("Orion", "A room can be bigger on the inside?"),
      say("Elise", "That's an idiotic way of saying it."),
      ...N("She doesn't scroll. She just keeps looking at the screen."),
      ["wait", 1500],
      say("Elise|happy", "But yes."),
      give("metric_fit"),
      ["wait", 900],
      ...S("Elise", "One more thing. Every residual that survives, from every source, points the same way."),
      ["wait", 900],
      say("Elise", "South. The least sampled region on the planet."),
      ["wait", 1200],
      IF("party:cal", [say("Cal", "Every guy with a pamphlet's been yelling about the south for seventy years.")]),
      say("Nadia", "The wrong people were looking the right way for the wrong reasons."),
      IF("party:cal", [["wait", 900], say("Cal", "...We were, though. Looking the right way."), ["wait", 900], say("Cal|sad", "I'm going to need a minute with that.")]),
      give("southern_convergence"), set("southern_convergence"),
      ["wait", 900],
      ["quiet", false], ["unset", "a6_fit_on"], ["followers", true], ["calm", 30],
      ["music", "lab"],
      obj("Go home. Tell Leah before you tell anyone else."),
    ],
  });

  // Named speakers for the town's generic NPCs (bible 9.0.7). Later packages may register the same names.
  G.portraits = G.portraits || {};
  for (const [name, mapId, npcId] of [["Gil", "lantern", "counter_man1"], ["Royce", "lantern", "counter_man2"], ["Bev", "lantern", "diner_regular"],
    ["Ruth", "arden", "mailcarrier"], ["Laszlo", "arden", "retiree1"], ["Andy", "arden", "retiree2"], ["Kim", "arden_bakery", "bakery_clerk"],
    ["Brother Lyle", "arden", "preacher"]]) {
    const m = G.maps[mapId], n = m && (m.npcs || []).find((o) => o.id === npcId);
    if (n && n.look && !G.portraits[name]) G.portraits[name] = n.look;
  }
})(window.GAME);

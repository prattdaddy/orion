// ORION Retro: the overworld, Arden Regional Airport, flights, and the western desert drive. (Agent A)
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills"]) G[k] = G[k] || {};

  // ---------------------------------------------------------------------------
  // Map helpers. build(): rows may contain placeholder chars from `legend`
  // ({ch: [tile, name]}); they are replaced by the tile and their first position
  // is recorded in pts[name] (all positions in all[name]). Short rows are padded.
  // ---------------------------------------------------------------------------
  function build(rows, legend, pad) {
    const W = Math.max(...rows.map((r) => r.length));
    const pts = {}, all = {};
    const tiles = rows.map((r, y) => {
      r = r.padEnd(W, pad || "V");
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
  // deterministic hash noise in [0,1)
  const rnd = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

  // ---------------------------------------------------------------------------
  // Looks, items, shops used here
  // ---------------------------------------------------------------------------
  Object.assign(G.looks, {
    gate_agent: { hair: "#2a1a10", skin: "#c58c63", shirt: "#3a5f8f", pants: "#22262e", style: "bun" },
    trucker: { hair: "#6a4a2a", skin: "#e0aa80", shirt: "#a0522d", pants: "#3b4a6b", style: "cap" },
    desert_cook: { hair: "#bbb", skin: "#d49a6a", shirt: "#f0f0e8", pants: "#3a3a3a", style: "bald" },
  });

  Object.assign(G.items, {
    desert_query: { name: "Seven-Minute Query", kind: "key", desc: "A highway reader in the desert logged your plate at 14:02. The same contractor account queried it at 14:09. It shows that someone looked, and how fast. Not why." },
    benchmark_note: { name: "Benchmark Note", kind: "key", desc: "A 1961 survey benchmark Cal's files said 'disproves GPS'. Checked against published coordinates: ordinary. Dead pile." },
    road_atlas: { name: "Road Atlas", kind: "key", desc: "A gas-station road atlas, 2009 edition. Arden is on page 71, smaller than the coffee stain." },
  });

  Object.assign(G.shops, {
    ar_airport_shop: ["coffee", "first_aid", "trauma_kit", "energy_drink", "field_notes", "smelling_salts", "hand_warmer"],
    ar_desert_shop: ["coffee", "first_aid", "energy_drink", "smelling_salts", "field_notes"],
  });

  // ---------------------------------------------------------------------------
  // World enemies (the overworld beyond Arden county). Arden-county troops live in arden.js.
  // ---------------------------------------------------------------------------
  Object.assign(G.enemies, {
    // western desert, Act II level
    ar_reader: { name: "Plate Reader", hp: 50, atk: 12, def: 5, wit: 11, spd: 10, exp: 17, gold: 13, colors: ["#d9d2c0", "#333", "#e03030"], size: 1, skills: [{ id: "smear", chance: 0.25 }], drop: { item: "coffee", chance: 0.2 } },
    ar_shimmer: { name: "Heat Shimmer", hp: 42, atk: 13, def: 4, wit: 12, spd: 16, exp: 14, gold: 11, colors: ["#f2c46b", "#e07a2a", "#fff6d0"], size: 1, skills: [{ id: "hiss", chance: 0.3 }] },
    ar_query: { name: "Query", hp: 38, atk: 12, def: 4, wit: 13, spd: 20, exp: 13, gold: 10, colors: ["#9fe0a0", "#1f4a2a", "#fff"], size: 1, skills: [{ id: "lunge", chance: 0.25 }], drop: { item: "energy_drink", chance: 0.12 } },
    ar_seven: { name: "Seven Minutes", hp: 130, atk: 13, def: 6, wit: 14, spd: 13, exp: 260, gold: 220, dp: 88, colors: ["#e03030", "#1a1a1a", "#f5f5f5"], size: 2,
      skills: [{ id: "ar_logged", chance: 0.25 }, { id: "ar_queried", chance: 0.3 }, { id: "spread", chance: 0.2 }], drop: { item: "field_notes", chance: 1 } },
    // roads near Washington, Act III level
    w_redaction: { name: "Redaction", hp: 75, atk: 15, def: 6, wit: 14, spd: 10, exp: 25, gold: 19, colors: ["#111", "#444", "#fff"], size: 1, skills: [{ id: "smear", chance: 0.25 }] },
    w_tail: { name: "Tail", hp: 85, atk: 16, def: 6, wit: 12, spd: 18, exp: 28, gold: 21, colors: ["#555a66", "#22242a", "#c9c9c9"], size: 1, skills: [{ id: "lunge", chance: 0.25 }], drop: { item: "first_aid", chance: 0.1 } },
    w_callin: { name: "Call-In Show", hp: 95, atk: 17, def: 7, wit: 16, spd: 9, exp: 32, gold: 24, colors: ["#e0b020", "#5a2a0a", "#fff"], size: 1, skills: [{ id: "spread", chance: 0.3 }] },
    // Europe and the Levant, Act IV level
    w_misquote: { name: "Misquote", hp: 110, atk: 19, def: 8, wit: 18, spd: 13, exp: 37, gold: 28, colors: ["#c9b38a", "#5a4020", "#fff"], size: 1, skills: [{ id: "doubt", chance: 0.3 }] },
    w_legend: { name: "Legend", hp: 140, atk: 21, def: 8, wit: 20, spd: 9, exp: 47, gold: 35, colors: ["#d4af37", "#6a4a10", "#fff8dc"], size: 1, skills: [{ id: "spread", chance: 0.3 }], drop: { item: "first_aid", chance: 0.15 } },
    w_relic: { name: "Relic Rumor", hp: 120, atk: 22, def: 9, wit: 18, spd: 12, exp: 40, gold: 30, colors: ["#8a6a4a", "#2a1a0a", "#e8d8b0"], size: 1, skills: [{ id: "lunge", chance: 0.25 }] },
    // the icy south, Act VII level
    w_whiteout: { name: "Whiteout", hp: 220, atk: 28, def: 11, wit: 26, spd: 12, exp: 73, gold: 55, colors: ["#ffffff", "#c8d8e8", "#7a8a9a"], size: 1, skills: [{ id: "spread", chance: 0.3 }], drop: { item: "hand_warmer", chance: 0.1 } },
    w_sastrugi: { name: "Sastrugi", hp: 250, atk: 30, def: 12, wit: 24, spd: 8, exp: 83, gold: 62, colors: ["#e8f0f8", "#8aa0b8", "#3a4a5a"], size: 1, skills: [{ id: "lunge", chance: 0.3 }] },
    w_dead_air: { name: "Dead Air", hp: 200, atk: 27, def: 10, wit: 30, spd: 20, exp: 67, gold: 50, colors: ["#9cf", "#203040", "#fff"], size: 1, skills: [{ id: "hiss", chance: 0.35 }] },
  });
  Object.assign(G.troops, {
    ar_t_d1: ["ar_reader", "ar_shimmer"],
    ar_t_d2: ["ar_query", "ar_query", "ar_reader"],
    ar_t_d3: ["ar_shimmer", "ar_shimmer"],
    ar_t_seven: ["ar_seven"],
    w_t_east1: ["w_redaction", "w_tail"],
    w_t_east2: ["w_callin"],
    w_t_east3: ["w_tail", "w_tail"],
    w_t_eu1: ["w_misquote", "w_legend"],
    w_t_eu2: ["w_relic", "w_misquote"],
    w_t_eu3: ["w_legend"],
    w_t_s1: ["w_whiteout"],
    w_t_s2: ["w_sastrugi", "w_dead_air"],
    w_t_s3: ["w_dead_air", "w_dead_air"],
  });

  // ---------------------------------------------------------------------------
  // THE OVERWORLD (90 x 70)
  // ---------------------------------------------------------------------------
  const WW = 90, WH = 70;
  const w = Grid(WW, WH, "~");
  // Smooth value noise (bilinear over the hash lattice), 0..1, several octaves.
  const vnoise = (x, y, sc, s) => { const gx = x / sc, gy = y / sc, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const sm = (t) => t * t * (3 - 2 * t), a = rnd(x0, y0, s), b = rnd(x0 + 1, y0, s), c = rnd(x0, y0 + 1, s), d = rnd(x0 + 1, y0 + 1, s);
    return (a + (b - a) * sm(fx)) * (1 - sm(fy)) + (c + (d - c) * sm(fx)) * sm(fy); };
  const fbm = (x, y, s) => 0.55 * vnoise(x, y, 9, s) + 0.3 * vnoise(x, y, 4, s + 1) + 0.15 * vnoise(x, y, 2, s + 2);
  // A landmass = an ellipse-ish blob whose edge is pushed in and out by noise.
  function blob(cx, cy, rx, ry, s, ch, clip) {
    for (let y = 0; y < WH; y++) for (let x = 0; x < WW; x++) {
      if (clip && !clip(x, y)) continue;
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 0.78 + (fbm(x, y, s) - 0.5) * 0.75) w.set(x, y, ch);
    }
  }
  // Home continent, Europe/Levant, the southern landmass
  blob(29, 24, 31, 25, 21, ".");
  blob(76, 20, 16, 20, 22, ".");
  // protect land around every place and along the interstate so the noise never drowns a town
  const keep = [[30, 20], [25, 7], [37, 18], [5, 24], [33, 28], [52, 24], [70, 15], [84, 29], [73, 19], [47, 25], [22, 36], [28, 40]];
  for (const [kx, ky] of keep) blob(kx, ky, 4.5, 4, 40 + kx, ".");
  for (let x = 4; x <= 54; x++) for (let y = 21; y <= 27; y++) if (w.get(x, y) === "~") w.set(x, y, ".");

  blob(38, 56, 13, 7, 23, ".", (x, y) => y >= 49);
  for (let y = 56; y <= 63; y++) { const half = Math.max(1, Math.round((63 - y) * 0.9)); for (let x = 38 - half; x <= 38 + half; x++) w.set(x, y, "."); }
  for (let y = 54; y <= 64; y++) for (let x = 20; x <= 56; x++) if (w.get(x, y) === "." && y + (fbm(x, y, 24) - 0.5) * 6 > 57) w.set(x, y, "*");
  // The ice shelf at the bottom of the world (decoration; nobody walks there from here)
  for (let y = 64; y < WH; y++) for (let x = 0; x < WW; x++) {
    const edge = 66 + (fbm(x, y, 9) - 0.5) * 4; if (y < edge) continue;
    const r = rnd(x, y, 9); w.set(x, y, r < 0.1 ? "I" : r < 0.4 ? "i" : "*");
  }
  // A few small islands for texture
  for (const [ix, iy, r] of [[59, 44, 2.2], [62, 8, 1.6], [8, 52, 2.4], [80, 46, 2], [52, 50, 1.4], [14, 47, 1.5]]) blob(ix, iy, r * 1.4, r, 30 + ix, ".");

  // Mountain ranges as wavy, unbroken bands (4-connected walls) with foothill scatter.
  function range(xc, y0, y1, s, width) {
    let x = xc;
    for (let y = y0; y <= y1; y++) {
      const target = xc + Math.round((vnoise(0, y, 6, s) - 0.5) * 4);
      if (target > x) x++; else if (target < x) x--;
      for (let k = 0; k < width; k++) if (w.get(x + k, y) !== "~") w.set(x + k, y, "^");
      if (rnd(x, y, s) < 0.45 && w.get(x - 1, y) === ".") w.set(x - 1, y, "^");
      if (rnd(x, y, s + 1) < 0.45 && w.get(x + width, y) === ".") w.set(x + width, y, "^");
    }
  }
  // --- Home continent regions ---
  // Western desert (with dunes and mesas) and its scrub edge
  for (let y = 0; y < 50; y++) for (let x = 0; x <= 19; x++) if (w.get(x, y) === ".") { const r = rnd(x, y, 4), n = fbm(x, y, 41); w.set(x, y, n > 0.68 && r < 0.5 ? "^" : x > 15 && r < 0.35 ? "." : "s"); }
  // Arden county: forest blobs, field patches, scattered trees, a couple of ponds
  for (let y = 0; y < 50; y++) for (let x = 20; x <= 42; x++) if (w.get(x, y) === ".") {
    const f = fbm(x, y, 5), fl = fbm(x, y, 6), r = rnd(x, y, 5);
    w.set(x, y, f > 0.6 ? (r < 0.82 ? "F" : "T") : fl > 0.58 ? (r < 0.9 ? "," : "w") : r < 0.06 ? "T" : r < 0.08 ? "w" : ".");
  }
  for (const [px, py] of [[24, 31], [39, 39], [22, 14]]) blob(px, py, 2.2, 1.6, 50 + px, "~");
  // East toward Washington: rolling farmland
  for (let y = 0; y < 50; y++) for (let x = 44; x < 60; x++) if (w.get(x, y) === ".") { const f = fbm(x, y, 7), r = rnd(x, y, 7); w.set(x, y, f > 0.66 ? "F" : f < 0.32 ? "," : r < 0.07 ? "T" : "."); }
  // The two ranges that gate the county (west pass and east gap open only at the interstate)
  range(18, 1, 47, 12, 2);
  range(42, 1, 47, 13, 2);
  // Harrow Ridge: an irregular ridge north-west of Arden
  for (let y = 3; y <= 11; y++) for (let x = 20; x <= 31; x++) { const dx = (x - 25.5) / 6, dy = (y - 7) / 4; if (dx * dx + dy * dy < 0.9 + (fbm(x, y, 14) - 0.5) * 0.6) w.set(x, y, "^"); }
  // The river: meanders north to south between x 34 and 36, always 4-connected
  { let x = 35; for (let y = 0; y < 50; y++) { const t = 35 + Math.round((vnoise(0, y, 5, 15) - 0.5) * 3); const nx = Math.max(34, Math.min(36, t)); if (w.get(x, y) !== null && w.get(x, y) !== "~" || true) w.set(x, y, "~"); if (nx !== x) { w.set(nx, y, "~"); x = nx; } } }
  // Europe detail: an alpine chain in the north, a sandy south-east (the Levant), olive groves
  for (let y = 0; y < 42; y++) for (let x = 60; x < WW; x++) if (w.get(x, y) === ".") {
    const r = rnd(x, y, 8), f = fbm(x, y, 18);
    if (x >= 77 && y >= 20 + Math.round((fbm(x, y, 19) - 0.5) * 6)) w.set(x, y, r < 0.06 ? "^" : f > 0.62 ? "." : "s");
    else if (y <= 9 + Math.round((fbm(x, y, 16) - 0.5) * 6)) w.set(x, y, f > 0.45 ? "^" : "F");
    else w.set(x, y, f > 0.64 ? "F" : f < 0.3 ? "," : r < 0.06 ? "T" : ".");
  }
  // Southern landmass detail: tussock grass, then snow and rock toward the tip
  for (let y = 49; y <= 64; y++) for (let x = 20; x <= 56; x++) { const c = w.get(x, y), r = rnd(x, y, 10); if (c === "." && r < 0.12) w.set(x, y, ","); if (c === "*" && r < 0.07) w.set(x, y, "^"); }

  // --- Roads (the interstate along y=24) and spurs ---
  w.hline(6, 51, 24, "=");             // desert end to Washington
  for (let x = 4; x <= 9; x++) w.set(x, 25, "s");
  // clear land around the road where noise put water/trees
  for (let x = 6; x <= 51; x++) for (const yy of [23, 25]) { const c = w.get(x, yy); if (c === "T" || c === "~" && x !== 35) w.set(x, yy, x < 18 ? "s" : "."); }
  w.vline(30, 21, 23, "=");           // Arden spur
  w.vline(37, 19, 23, "=");           // college spur
  w.vline(33, 25, 27, "=");           // airport spur
  // Harrow Ridge access: dirt road north from Arden, then up through the ridge
  w.vline(29, 11, 20, ":"); w.hline(26, 29, 11, ":"); w.vline(26, 9, 10, ":");
  w.set(25, 9, ":"); w.set(25, 8, ":");
  // County Road 19 south (dirt)
  w.vline(28, 25, 40, ":"); w.hline(28, 30, 24, "=");
  // Fire tower lane
  w.hline(23, 27, 36, ":");
  // Europe roads
  w.hline(70, 73, 16, ":"); w.vline(73, 16, 18, ":");
  for (let i = 0; i <= 11; i++) w.set(73 + i, 18 + Math.round(i * 0.85), ":");
  // Southern landmass road
  w.vline(36, 54, 58, ":"); w.hline(36, 38, 58, ":"); w.vline(38, 58, 60, ":");

  // --- Icons (location markers) ---
  const P = {
    arden: [30, 20], harrow: [25, 7], college: [37, 18], desert: [5, 24], airport_home: [33, 28],
    washington: [52, 24], rome: [70, 15], levant: [84, 29], port: [38, 61],
    eu_airport: [73, 19], south_airport: [36, 53], rest_area: [47, 25], fire_tower: [22, 36],
  };
  const icon = { arden: "O", harrow: "M", college: "M", desert: "G", airport_home: "Y", washington: "H", rome: "H", levant: "G", port: "N", eu_airport: "Y", south_airport: "Y", rest_area: "S", fire_tower: "G" };
  // make sure every icon has walkable ground around it
  for (const [k, [x, y]] of Object.entries(P)) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const c = w.get(x + dx, y + dy);
      if (c === "~" || c === "T" || c === "^" || c === "I") w.set(x + dx, y + dy, y >= 56 ? "*" : x < 18 || (x > 76 && y > 20) ? "s" : ".");
    }
    w.set(x, y, icon[k]);
  }
  // Harrow Ridge sits up on the ridge: rock around it except the path from the south
  w.set(24, 7, "^"); w.set(26, 7, "^"); w.set(25, 6, "^");
  // the bridge where the interstate crosses the river
  w.set(35, 24, "_");                  // planks: reads as a bridge, not road laid on the water
  w.set(46, 43, "~");                  // a lone forest tile the noise left out in the sea
  // gates (step events): the west pass and the east gap
  const westGate = [19, 24], westBack = [21, 24], eastGate = [42, 24], eastBack = [40, 24];
  const roadEnd = [28, 40], northOfArden = [30, 18];
  w.set(...northOfArden, ".");
  w.set(...[30, 19], ".");
  const extra = { west_back: westBack, east_back: eastBack, cr19_north: northOfArden, home_coast: [33, 26] };

  G.maps.world = {
    name: "The World", music: "field",
    tiles: w.rows(),
    entry: P.arden.slice(),
    markers: Object.assign({}, P, extra),
    dark: false,
    // Default table = Arden county (Act I level), on field and forest tiles only.
    // `zones` (engine extension, see report): a rect overrides the default while the player is inside it.
    encounters: {
      rate: 0.05, troops: ["ar_t_static1", "ar_t_static2", "ar_t_hum", "ar_t_rumor", "ar_t_hiccup"], tiles: ",F",
      zones: [
        { x: 0, y: 0, w: 18, h: 47, rate: 0.06, troops: ["ar_t_d1", "ar_t_d2", "ar_t_d3"], tiles: "s=" },
        { x: 44, y: 0, w: 14, h: 47, rate: 0.06, troops: ["w_t_east1", "w_t_east2", "w_t_east3"], tiles: ".=" },
        { x: 60, y: 0, w: 30, h: 40, rate: 0.06, troops: ["w_t_eu1", "w_t_eu2", "w_t_eu3"], tiles: ".s:" },
        { x: 20, y: 47, w: 40, h: 23, rate: 0.07, troops: ["w_t_s1", "w_t_s2", "w_t_s3"], tiles: ".*:" },
      ],
    },
    npcs: [],
    events: [
      { x: westGate[0], y: westGate[1], on: "step", script: "w_west_gate", cond: "act<2" },
      { x: eastGate[0], y: eastGate[1], on: "step", script: "w_east_gate", cond: "act<3" },
      { x: roadEnd[0], y: roadEnd[1], on: "step", script: "w_cr19_end", cond: "act<5" },
      { x: roadEnd[0], y: roadEnd[1], on: "step", script: "w_cr19_bends", cond: "act>=5&!road_bends" },
      { x: P.eu_airport[0], y: P.eu_airport[1], on: "step", script: "fly_home" },
      { x: P.south_airport[0], y: P.south_airport[1], on: "step", script: "fly_home" },
      { x: P.rest_area[0], y: P.rest_area[1], on: "step", script: "w_rest_area" },
      { x: P.fire_tower[0], y: P.fire_tower[1], on: "step", script: "w_fire_tower" },
    ],
    warps: [
      { x: P.arden[0], y: P.arden[1], to: "arden" },
      { x: P.harrow[0], y: P.harrow[1], to: "harrow_ridge", cond: "harrow_open", locked: "w_harrow_locked" },
      { x: P.college[0], y: P.college[1], to: "college" },
      { x: P.desert[0], y: P.desert[1], to: "desert_road", cond: "act>=2", locked: "w_desert_locked" },
      { x: P.airport_home[0], y: P.airport_home[1], to: "arden_airport" },
      { x: P.washington[0], y: P.washington[1], to: "dc_city", cond: "act>=3", locked: "wash_locked" },
      { x: P.rome[0], y: P.rome[1], to: "rome_city", cond: "act>=4", locked: "w_abroad_locked" },
      { x: P.levant[0], y: P.levant[1], to: "lev_site", cond: "act>=4", locked: "w_abroad_locked" },
      { x: P.port[0], y: P.port[1], to: "south_port", cond: "act>=7", locked: "w_port_locked" },
    ],
  };

  // ---------------------------------------------------------------------------
  // Placeholder maps for Agent B's destinations. abroad.js loads after this file and
  // replaces them; they exist only so a partial build never warps into nothing.
  // ---------------------------------------------------------------------------
  function stub(id, name, at) {
    if (G.maps[id]) return;
    const b = build([
      "----------",
      "-________-",
      "-___a____-",
      "-________-",
      "-___!____-",
      "----D-----",
    ], { a: ["_", "npc"], "!": ["_", "entry"] });
    G.maps[id] = { name: name, music: "town", __stub: true, tiles: b.tiles, entry: b.pts.entry, markers: {},
      npcs: [{ id: id + "_stub_npc", x: b.pts.npc[0], y: b.pts.npc[1], look: "clerk", dir: "down", talk: "w_stub_talk" }],
      events: [], warps: [{ x: 4, y: 5, to: "world", at: at }] };
  }
  stub("dc_city", "Washington", "washington");
  stub("rome_city", "Rome", "rome");
  stub("lev_site", "The Levant", "levant");
  stub("south_port", "The Port", "port");

  // ---------------------------------------------------------------------------
  // ARDEN REGIONAL AIRPORT
  // ---------------------------------------------------------------------------
  const ap = build([
    "----------------------",
    "-kk__EEEE____EEEE__kk-",
    "-____________________-",
    "-__KKKKKK______PP_PP_-",
    "-____a_______________-",
    "-_____________b______-",
    "-__PP_PP_____KKK_____-",
    "-____________c_______-",
    "-p__________________p-",
    "-__________!_________-",
    "-----------D----------",
  ], { a: ["_", "agent"], b: ["_", "traveler"], c: ["_", "vendor"], "!": ["_", "entry"] });
  G.maps.arden_airport = {
    name: "Arden Regional Airport", music: "town", tiles: ap.tiles, entry: ap.pts.entry, markers: { entry: ap.pts.entry },
    npcs: [
      { id: "ap_agent", x: ap.pts.agent[0], y: ap.pts.agent[1], look: "gate_agent", dir: "down", talk: "airport_flights" },
      { id: "ap_vendor", x: ap.pts.vendor[0], y: ap.pts.vendor[1], look: "clerk", dir: "up", talk: "ap_vendor" },
      { id: "ap_traveler", x: ap.pts.traveler[0], y: ap.pts.traveler[1], look: "trucker", dir: "left", wander: true, talk: "ap_traveler" },
    ],
    events: [
      { x: 5, y: 1, on: "act", script: "ap_board" },
      { x: 14, y: 1, on: "act", script: "ap_board" },
      { x: 1, y: 1, on: "act", script: "ap_save" },
    ],
    warps: [{ x: 11, y: 10, to: "world", at: "airport_home" }],
  };

  // ---------------------------------------------------------------------------
  // THE WESTERN DESERT DRIVE (optional, Act II onward): the interstate west. One road, three stops.
  // ---------------------------------------------------------------------------
  const dsg = Grid(64, 18, "s");
  for (let y = 0; y < 17; y++) for (let x = 0; x < 64; x++) if (rnd(x, y, 12) < 0.05) dsg.set(x, y, "^");
  dsg.hline(0, 63, 17, "^");
  dsg.hline(0, 63, 8, "="); dsg.hline(0, 63, 9, "=");
  for (let x = 0; x < 64; x++) { dsg.set(x, 7, rnd(x, 7, 13) < 0.04 ? "^" : "s"); dsg.set(x, 10, "s"); }
  const bldg = (g, x, y, bw, bh, ddx) => { g.rect(x, y, bw, bh - 2, "R"); for (let i = 0; i < bw; i++) { g.set(x + i, y + bh - 2, i % 2 ? "W" : "#"); g.set(x + i, y + bh - 1, "#"); } g.set(x + ddx, y + bh - 1, "D"); return [x + ddx, y + bh - 1]; };
  const dsMotel = bldg(dsg, 7, 2, 7, 4, 3), dsDiner = bldg(dsg, 27, 2, 7, 4, 3);
  dsg.rect(43, 0, 16, 6, "f"); dsg.rect(44, 1, 14, 4, ".");
  for (const [x, y] of [[46, 1], [49, 1], [55, 1], [46, 3], [50, 3], [51, 3], [55, 3]]) dsg.set(x, y, "E");
  const dsGate = [50, 5];
  for (const [x, y] of [[dsMotel[0], 6], [dsMotel[0], 7], [dsDiner[0], 6], [dsDiner[0], 7], [50, 6], [50, 7]]) dsg.set(x, y, ":");
  // Plate readers: an equipment box (E) on the sand shoulder, one tile off the lanes. Off the road the engine draws E
  // as a roadside box, not a payphone (a lamp L always brings its own gray sidewalk square and reads as a streetlamp).
  const dsReaders = [[4, 6], [39, 6], [57, 6], [22, 11]];
  for (const [x, y] of dsReaders) dsg.set(x, y, "E");
  dsg.set(19, 6, "C"); dsg.set(18, 6, "s"); dsg.set(20, 6, "s");
  const dsBench = [23, 12], dsCache1 = [56, 13], dsCache2 = [12, 15];
  for (const [x, y] of [dsBench, dsCache1, dsCache2, [20, 7]]) dsg.set(x, y, x === 23 ? ":" : "s");
  const dsRows = dsg.rows();
  G.maps.desert_road = {
    name: "Interstate, West", music: "field", tiles: dsRows, entry: [61, 8],
    markers: { east: [61, 8], west: [2, 9], motel_out: [dsMotel[0], 6], diner_out: [dsDiner[0], 6] },
    encounters: { rate: 0.07, troops: ["ar_t_d1", "ar_t_d2", "ar_t_d3"], tiles: "s=" },
    npcs: [
      { id: "ds_trucker", x: 20, y: 7, look: "trucker", dir: "down", talk: "ds_trucker" },
    ],
    events: [
      ...dsReaders.map(([x, y]) => ({ x, y, on: "act", script: "ds_reader" })),
      { x: 39, y: 8, on: "step", script: "ds_reader_pass", cond: "!desert_logged" },
      { x: 39, y: 9, on: "step", script: "ds_reader_pass", cond: "!desert_logged" },
      { x: dsBench[0], y: dsBench[1], on: "act", script: "ds_benchmark" },
      { x: dsGate[0], y: dsGate[1], on: "act", script: "ds_gate" },
      { x: dsCache1[0], y: dsCache1[1], on: "act", script: "ds_cache1", cond: "!ds_cache1" },
      { x: dsCache2[0], y: dsCache2[1], on: "act", script: "ds_cache2", cond: "!ds_cache2" },
      { x: 19, y: 6, on: "act", script: "ds_car" },
    ],
    warps: [
      { x: dsMotel[0], y: dsMotel[1], to: "desert_motel" },
      { x: dsDiner[0], y: dsDiner[1], to: "desert_diner" },
      { x: 0, y: 8, to: "world", at: "desert" }, { x: 0, y: 9, to: "world", at: "desert" },
      { x: 63, y: 8, to: "world", at: "desert" }, { x: 63, y: 9, to: "world", at: "desert" },
    ],
  };
  const dm = build([
    "------------",
    "-BnB_B_kkpq-",                                     // guest beds, a nightstand, the paperback shelf, a soda cooler
    "-__________-",
    "-_KKK______-",
    "-__a_______-",
    "-____!_____-",
    "-----D------",
  ], { a: ["_", "clerk"], "!": ["_", "entry"] });
  G.maps.desert_motel = {
    name: "Sundowner Motel", music: "town", tiles: dm.tiles, entry: dm.pts.entry, markers: {},
    npcs: [{ id: "dm_clerk", x: 3, y: 2, look: "desert_cook", dir: "down", talk: "dm_clerk" }],
    events: [{ x: 8, y: 1, on: "act", script: "dm_shelf", cond: "!dm_shelf" }],
    warps: [{ x: 5, y: 6, to: "desert_road", at: "motel_out" }],
    props: [{ x: 4, y: 3, t: "deskbell" }, { x: 2, y: 3, t: "register" }, { x: 3, y: 0, t: "keyrack" }],
  };
  const dd = build([
    "--------------",
    "-KKKKKK___PP_-",
    "-____________-",
    "-_c__________-",
    "-________PP_b-",
    "-______!_____-",
    "-------D------",
  ], { c: ["_", "cook"], b: ["_", "booth"], "!": ["_", "entry"] });
  G.maps.desert_diner = {
    name: "The Lamplighter", music: "town", tiles: dd.tiles, entry: dd.pts.entry, markers: {},
    npcs: [{ id: "dd_cook", x: dd.pts.cook[0], y: dd.pts.cook[1], look: "desert_cook", dir: "up", talk: "dd_cook" }],
    events: [{ x: dd.pts.booth[0], y: dd.pts.booth[1], on: "act", script: "dd_booth" }],
    warps: [{ x: 7, y: 6, to: "desert_road", at: "diner_out" }],
  };

  // ---------------------------------------------------------------------------
  // SCRIPTS
  // ---------------------------------------------------------------------------
  Object.assign(G.scripts, {
    w_stub_talk: [["say", null, "Closed for renovation, a sign says. It doesn't say until when. The road home is behind you."]],

    // --- gates ---
    w_west_gate: [
      ["say", null, "The interstate west climbs out of the county toward the desert. A long way of nothing, then more of it."],
      ["say", "Orion", "Not today. Bench 03's waiting."],
      ["warp", "world", "west_back"],
    ],
    w_east_gate: [
      ["say", null, "The interstate east. Eight hours to Washington, give or take a state."],
      ["say", "Orion", "No reason to drive it. Not yet."],
      ["warp", "world", "east_back"],
    ],
    wash_locked: [["say", null, "Washington. Polished stone outside, fluorescent lights inside. You have no reason to be there yet."]],
    w_abroad_locked: [["say", null, "You have no reason to be here yet."]],
    w_port_locked: [["say", null, "A southern port. Cargo, cold, and nobody who'd let you on a ship without a reason."]],
    w_desert_locked: [["say", null, "The interstate runs west into the desert. Not today."]],
    w_harrow_locked: [
      ["say", null, "Harrow Ridge Observatory. The gate is chained. A sign: VISITORS BY APPOINTMENT. RADIO QUIET ZONE: NO PHONES BEYOND THIS POINT."],
      ["if", "act>=2", [["say", "Orion", "No appointment. Elise would know who to call."]]],
    ],

    // --- County Road 19 ---
    w_cr19_end: [["say", null, "County Road 19 runs out at a farm gate and a mailbox with no name on it. Cows. Fog in the low field."]],
    w_cr19_bends: [
      ["say", null, "County Road 19 south, the long straight past the Aldrich turn. No turns, no junctions, the same fence posts ticking by."],
      ["fade"],
      ["card", "Forty minutes later."],
      ["warp", "world", "cr19_north"],
      ["say", null, "The headlights find a sign. ARDEN, POP. 4,212. You are coming into town from the north."],
      ["choice", null, [
        ["Think through every turn you remember", [["say", "Orion", "Straight. Straight. Straight. There were no turns. I'd swear to it."], ["say", "Orion", "Which is exactly what a man who missed a turn would swear."]]],
        ["Go home", [["say", null, "You go home. You don't mention it to anyone."]]],
      ]],
      ["set", "road_bends"],
    ],

    // --- small finds on the overworld ---
    w_rest_area: [
      ["if", "!rest_area", [
        ["say", null, "A rest area: picnic tables, a vending machine, a map behind scratched plexiglass with YOU ARE HERE worn off by thumbs."],
        ["say", null, "The machine eats a dollar and gives you two energy drinks. You decide not to examine this."],
        ["give", "energy_drink", 2], ["set", "rest_area"],
      ], [["say", null, "The rest area. The vending machine is waiting for another dollar."]]],
    ],
    w_fire_tower: [
      ["if", "!fire_tower", [
        ["say", null, "An old fire tower in the county woods. At the bottom, a storeroom door hangs open."],
        ["say", null, "In a drawer: a logbook from 1962 and a tin of somebody's field rations. Last entry in pencil: CLEAR NIGHT. STARS LOOK OFF OVER THE RIDGE, MAYBE TWO DEGREES. PROBABLY MY EYES."],
        ["say", "Orion", "Probably his eyes."],
        ["give", "field_notes", 1], ["give", "first_aid", 1], ["set", "fire_tower"],
      ], [["say", null, "The fire tower. Probably his eyes."]]],
    ],

    // --- Flights ---
    airport_flights: [
      ["if", "time:late", [["say", "Gate Agent", "Arden Regional. There's one red-eye a night and you're in luck. Where are we flying?"]],
        [["say", "Gate Agent", "Arden Regional. Where are we flying today?"]]],
      ["choice", null, [
        ["Washington", [["call", "fl_to_dc"]]],
        ["Rome", [["call", "fl_to_rome"]]],
        ["Farther...", [["choice", null, [
          ["The Levant", [["call", "fl_to_levant"]]],
          ["The south", [["call", "fl_to_port"]]],
          ["Never mind", []],
        ], { aim: true }]]],
        ["Not today", [["say", "Gate Agent", "Most people say that. Have a good one."]]],
      ], { aim: true }],
    ],
    // fly_home is built below the script table (flyHome): it leaves off the city you're in and puts the act's
    // destination at the top level.
    fl_to_arden: [
      ["card", "The long way home.\nThree airports, two delays,\nArden Regional, gate 2."],
      ["warp", "world", "airport_home"],
    ],
    fl_to_dc: [
      ["if", "act>=3", [
        ["card", "Arden Regional to Washington.\nOne connection. One bad coffee."],
        ["warp", "world", "washington"],
      ], [["say", "Orion", "Washington. I don't know a soul in Washington."]]],
    ],
    fl_to_rome: [
      ["if", "act>=4", [
        // T0: Rome runs six hours ahead of Arden's real clock; the card names Rome's part of the day from Arden's hour
        ["if", "hour>=2&hour<6", [["card", "Rome.\nEleven hours. You land at mid-morning by their clock,\nand it's {time} at home."]], [
          ["if", "hour>=6&hour<11", [["card", "Rome.\nEleven hours. You land in the afternoon by their clock,\nand it's {time} at home."]], [
            ["if", "hour>=11&hour<15", [["card", "Rome.\nEleven hours. You land in the evening by their clock,\nand it's {time} at home."]], [
              ["if", "hour>=15&hour<19", [["card", "Rome.\nEleven hours. You land at night by their clock,\nand it's {time} at home."]], [
                ["if", "hour>=19&hour<23", [["card", "Rome.\nEleven hours. You land in the dead of night by their clock,\nand it's {time} at home."]],
                  [["card", "Rome.\nEleven hours. You land at first light by their clock,\nand it's {time} at home."]]],
              ]],
            ]],
          ]],
        ]],
        ["warp", "world", "rome"],
      ], [["say", "Orion", "Rome. What would I even ask for when I got there?"]]],
    ],
    fl_to_levant: [
      ["if", "act>=4", [
        // T0: the season in the Levant follows Arden's (same hemisphere): heat in summer, a cold wind in winter
        ["if", "season:summer", [["card", "East, by way of three airports.\nThe heat starts at the aircraft door."]], [
          ["if", "season:winter", [["card", "East, by way of three airports.\nThe wind at the aircraft door is colder than anything you packed for."]],
            [["card", "East, by way of three airports.\nThe sun starts at the aircraft door."]]],
        ]],
        ["warp", "world", "levant"],
      ], [["say", "Orion", "The Levant. I wouldn't know where to start."]]],
    ],
    fl_to_port: [
      ["if", "act>=7", [
        ["card", "South.\nThirty-one hours. The last flight is mostly cargo\nand people who don't talk."],
        ["warp", "south_port", 1, 5],
      ], [["say", "Orion", "The south. There's nothing there for me. Not that I can prove."]]],
    ],
    ap_board: [
      ["say", null, "DEPARTURES. Charlotte, on time. Chicago, delayed. Atlanta, on time. The board flips a row for no reason, then flips it back."],
    ],
    ap_save: [["say", null, "A courtesy phone and a quiet corner."], ["save"]],
    ap_vendor: [["say", "Vendor", "Coffee's four dollars. Don't ask me why. I'd tell you."], ["shop", "ar_airport_shop"]],
    ap_traveler: [
      ["if", "act>=5", [["say", "Traveler", "Hey. You're the guy. From the thing. ...No offense, but I'm gonna sit somewhere else."]],
        [["say", "Traveler", "Third time this month. They tell you the job's regional. Region's apparently the whole country."]]],
    ],

    // --- The desert drive ---
    ds_reader: [["say", null, "A gray box on a steel post at the shoulder: a license-plate reader. One little black eye aimed at the lane. It has already seen you."]],
    ds_reader_pass: [
      // T0: the reader's log keeps its own time (14:02, a story record); the dash clock isn't read out here
      ["say", null, "You pass under a reader. Its little black eye follows the lane. You find yourself remembering that."],
      ["set", "desert_logged"],
    ],
    ds_car: [["say", null, "A pickup on blocks, windshield gone, a cooler in the bed. Nobody has wanted it since the nineties."]],
    ds_trucker: [
      ["if", "act>=5", [["say", "Trucker", "Saw you on my phone last night. You're taller in person. Wait, no. Shorter."]],
        [["say", "Trucker", "Readers every twenty miles now. Used to be you could disappear out here. Now you can just be lonely."]]],
    ],
    ds_benchmark: [
      ["if", "!has:benchmark_note", [
        ["say", null, "A brass survey benchmark set in concrete. U.S. COAST AND GEODETIC SURVEY, 1961. Cal's files said this baseline 'disproves GPS.'"],
        ["say", null, "You stand your handheld on the disk and check it against the published coordinates. Off by a couple of meters, which is what a handheld gets you."],
        ["if", "party:cal", [["say", "Cal", "Okay. That one's mine. Put it in the dead pile."], ["say", "Orion", "It's a good pile. It's getting big."]]],
        ["give", "benchmark_note", 1],
      ], [["say", null, "The 1961 benchmark. Ordinary. Handheld error. Dead pile."]]],
    ],
    ds_gate: [
      ["if", "!seven_done", [
        ["say", null, "A fenced installation. No sign. Antennas behind the fence, a camera on the gatepost."],
        ["say", null, "The camera turns, slowly, to face you."],
        ["if", "has:desert_query", [
          ["say", null, "Seven minutes. That's how long it took somebody to look. You keep thinking about the seven minutes until they have a shape."],
          ["battle", "ar_t_seven", { noRun: true }],
          ["say", null, "The camera turns away. Nobody comes out. Nothing happens, which is not the same as nothing having happened."],
          ["if", "party:nadia", [["say", "Nadia", "We can't prove what's behind that fence. We can prove a camera in the desert talks to a desk somewhere in seven minutes. Write that down."]]],
          ["gold", 150], ["give", "smelling_salts", 2], ["set", "seven_done"],
        ], [["say", "Orion", "It's a fence. People are allowed to have fences."]]],
      ], [["say", null, "The fence. The camera ignores you now, or wants you to think it does."]]],
    ],
    ds_cache1: [["say", null, "A blown tire and, under it, somebody's abandoned road kit."], ["give", "first_aid", 2], ["gold", 40], ["set", "ds_cache1"]],
    ds_cache2: [["say", null, "A cairn of stones somebody built for no reason. Under the top stone, a plastic bag: two energy drinks and a note that says HI."], ["give", "energy_drink", 2], ["set", "ds_cache2"]],
    dm_clerk: [
      ["say", "Clerk", "Sundowner. Rooms are clean, ice is free, the TV gets two channels and one of them is weather."],
      ["inn", 30], ["save"],
    ],
    dm_shelf: [["say", null, "A shelf of paperbacks left by guests. Inside one: a twenty-dollar bill used as a bookmark at page 41."], ["gold", 20], ["set", "dm_shelf"]],
    dd_cook: [
      ["say", "Cook", "The Lamplighter. My cousin's got a place back east called the Lantern. Same pie recipe, worse coffee. His, I mean."],
      ["shop", "ar_desert_shop"],
    ],
    dd_booth: [
      ["if", "has:desert_query", [["say", null, "The booth where Nadia found the seven minutes. The vinyl is patched with duct tape."]], [
        ["if", "party:nadia", [
          ["if", "desert_logged", [
            ["say", null, "Nadia pulls the regional reader logs. Her finger moves down the screen and stops."],
            ["say", "Nadia", "There. Highway reader, 14:02, your plate."],
            ["say", "Nadia", "And at 14:09, the same contractor account queried it. MRDN-7 again."],
            ["say", "Orion", "Seven minutes."],
            ["say", "Nadia", "It proves somebody looked, and how fast. It doesn't prove why."],
            ["give", "desert_query", 1],
          ], [["say", "Nadia", "We need you to actually pass a reader first. The one by the old Lamplighter sign, east of here."]]],
        ], [["say", null, "A booth. If you had someone with access to the reader logs, this is where you'd check them."]]],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------
  // fly_home: the return-flight menu every foreign city calls. The caller sets fh_dc / fh_rome / fh_lev / fh_port
  // first (abroad.js: the shuttle stop, the taxi rank, the minibus, the airport road), so the menu can leave that
  // city off and skip the ticket-counter line the caller has already replaced with its own. The world-map airports
  // set nothing and get the full list. Top level: Arden, the one place this act points at, Farther..., Stay.
  // ---------------------------------------------------------------------------
  {
    const HERE = ["fh_dc", "fh_rome", "fh_lev", "fh_port"];
    const clear = HERE.map((f) => ["unset", f]);
    const DEST = { arden: ["Home to Arden", "fl_to_arden"], dc: ["Washington", "fl_to_dc"], rome: ["Rome", "fl_to_rome"], lev: ["The Levant", "fl_to_levant"], port: ["The south", "fl_to_port"] };
    const opt = (k) => [DEST[k][0], clear.concat([["call", DEST[k][1]]])];
    const menu = (here, order) => {
      const rest = order.filter((k) => k !== here);
      const opts = [opt("arden"), opt(rest[0])];
      if (rest.length > 1) opts.push(["Farther...", [["choice", null, rest.slice(1).map(opt).concat([["Never mind", clear]]), { aim: true }]]]);
      opts.push(["Stay", clear]);
      return ["choice", "Fly where?", opts, { aim: true }];
    };
    const byAct = (here) => ["if", "act>=7", [menu(here, ["port", "dc", "rome", "lev"])],
      [["if", "act>=4", [menu(here, ["rome", "lev", "dc", "port"])], [menu(here, ["dc", "rome", "lev", "port"])]]]];
    G.scripts.fly_home = [
      ["if", "fh_dc|fh_rome|fh_lev|fh_port", [], [["say", null, "A ticket counter, a departures board, a row of chairs bolted together."]]],
      ["if", "fh_dc", [byAct("dc")], [["if", "fh_rome", [byAct("rome")], [["if", "fh_lev", [byAct("lev")], [["if", "fh_port", [byAct("port")], [byAct(null)]]]]]]]],
    ];
  }

  // ---------------------------------------------------------------------------
  // Enemy skills used by desert enemies (others are in arden.js)
  // ---------------------------------------------------------------------------
  Object.assign(G.skills, {
    ar_logged: { name: "Logged", mp: 0, target: "enemy", type: "debuff", buff: { def: 0.7 }, turns: 3 },
    ar_queried: { name: "Queried", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.6 },
  });
})(window.GAME);

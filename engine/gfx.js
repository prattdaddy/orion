// ORION Retro — procedural pixel art. Every tile, character and creature is drawn here; no image files.
(function () {
  const GFX = (window.GFX = {});
  const cache = new Map();
  function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function hash(x, y, s) { let h = (x * 374761393 + y * 668265263 + (s || 0) * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
  GFX.hash = hash;
  function seeded(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  function strSeed(str) { let h = 2166136261; for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; }
  GFX.strSeed = strSeed;

  function speckle(g, base, dots, n, v) { g.fillStyle = base; g.fillRect(0, 0, 16, 16); for (let i = 0; i < n; i++) { g.fillStyle = dots[i % dots.length]; g.fillRect(Math.floor(hash(i, v, 7) * 16), Math.floor(hash(i, v, 9) * 16), 1, 1); } }
  // ---------- tiles (16-bit pass: hue-shifted ramps, smooth dithered texture, light from the upper left) ----------
  function P(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function t_rgbOf(c) { if (c[0] !== "#") { const m = c.match(/[\d.]+/g); return [+m[0], +m[1], +m[2]]; } c = c.slice(1); if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2]; const n = parseInt(c, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function t_hexOf(a) { return "#" + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join(""); }
  function t_mix(a, b, t) { const A = t_rgbOf(a), B = t_rgbOf(b); return t_hexOf(A.map((v, i) => v + (B[i] - v) * t)); }
  // a 5-tone t_ramp whose shadows lean cool/violet and highlights lean warm: the classic 16-bit palette trick
  function t_ramp(c) { return [t_mix(c, "#140c30", 0.6), t_mix(c, "#1c1440", 0.3), c, t_mix(c, "#fff4c8", 0.22), t_mix(c, "#fffbe6", 0.48)]; }
  GFX.mix = t_mix; GFX.ramp = t_ramp; GFX.rgbOf = t_rgbOf;
  const t_BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const t_bay = (x, y) => t_BAYER[(y & 3) * 4 + (x & 3)] / 16;
  GFX.bayer = t_bay;
  // checkerboard and ordered-dither fills (density 0..1)
  function t_dith(g, x, y, w, h, c, ph) { g.fillStyle = c; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (((x + i + y + j + (ph || 0)) & 1) === 0) g.fillRect(x + i, y + j, 1, 1); }
  function t_dfill(g, x, y, w, h, c, d) { g.fillStyle = c; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (t_bay(x + i, y + j) < d) g.fillRect(x + i, y + j, 1, 1); }
  // smooth value noise on a 16px-periodic lattice. Lattice points on the tile border are shared by every variant,
  // so any two variants of a terrain join without a seam; only the interior points change with v.
  function t_lat(i, j, n, v, s) { i = ((i % n) + n) % n; j = ((j % n) + n) % n; return i === 0 || j === 0 ? hash(i * 7 + 1, j * 13 + 3, s) : hash(i * 7 + 1, j * 13 + 3, s + v * 31 + 5); }
  function t_vnoise(x, y, cell, v, s) {
    const n = 16 / cell, fx = x / cell, fy = y / cell, i = Math.floor(fx), j = Math.floor(fy); let u = fx - i, w = fy - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w);
    const a = t_lat(i, j, n, v, s), b = t_lat(i + 1, j, n, v, s), c = t_lat(i, j + 1, n, v, s), d = t_lat(i + 1, j + 1, n, v, s);
    return a + (b - a) * u + (c - a) * w + (a - b - c + d) * u * w;
  }
  // paint a dithered texture from a tone list (dark..light) using two octaves of noise + a Bayer threshold
  function t_tex(g, tones, v, s, o) {
    o = o || {}; const cell = o.cell || 8, amp = o.amp == null ? 1.4 : o.amp, bias = o.bias || 0, dz = o.dither == null ? 0.9 : o.dither, n1 = tones.length - 1;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      let n = t_vnoise(x, y, cell, v, s) * 0.65 + t_vnoise(x, y, Math.max(2, cell / 2), v, s + 17) * 0.35;
      n = 0.5 + (n - 0.5) * amp + bias + (o.slope ? o.slope(x, y) : 0);
      const k = Math.max(0, Math.min(n1, Math.round(n * n1 + (t_bay(x, y) - 0.5) * dz)));
      g.fillStyle = tones[k]; g.fillRect(x, y, 1, 1);
    }
  }
  // soft elliptical ground shadow (solid core, dithered rim)
  function t_blob(g, cx, cy, rx, ry, a) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2; if (d > 1) continue;
      if (d > 0.55 && (x + y) & 1) continue; P(g, x, y, 1, 1, `rgba(14,10,40,${a})`);
    }
  }
  GFX.blob = t_blob;
  const T = {};
  const GR = ["#1f5a2e", "#2c7034", "#3a863a", "#4d9a42", "#6cb352", "#9ccc68"];
  T.grass = (g, v) => {
    t_tex(g, [GR[1], GR[2], GR[3]], v, 11, { cell: 8, amp: 1.7 });
    // blade tufts: a dark root, two mid blades and a sunlit tip
    const n = 3 + (v % 3);
    for (let i = 0; i < n; i++) { const x = 2 + Math.floor(hash(i, v, 21) * 12), y = 4 + Math.floor(hash(i, v, 22) * 10); P(g, x, y, 1, 1, GR[0]); P(g, x - 1, y, 1, 1, GR[1]); P(g, x - 1, y - 1, 1, 1, GR[3]); P(g, x + 1, y - 1, 1, 1, GR[3]); P(g, x, y - 2, 1, 1, GR[4]); }
    for (let i = 0; i < 4; i++) { const x = Math.floor(hash(i, v, 23) * 16), y = Math.floor(hash(i, v, 24) * 16); P(g, x, y, 1, 1, GR[4]); }
    if (v === 5) { P(g, 9, 9, 5, 3, GR[1]); P(g, 10, 8, 3, 1, GR[2]); P(g, 10, 8, 2, 1, GR[4]); P(g, 9, 11, 5, 1, GR[0]); P(g, 11, 9, 1, 1, GR[5]); }
    if (v === 7) { P(g, 4, 12, 2, 1, "#9a988e"); P(g, 4, 12, 1, 1, "#c8c6bc"); P(g, 4, 13, 2, 1, "rgba(14,10,40,0.3)"); P(g, 11, 4, 1, 1, "#f6e45a"); P(g, 12, 5, 1, 1, "#ffffff"); P(g, 11, 5, 1, 1, GR[1]); }
  };
  T.field = (g, v) => {
    t_tex(g, ["#6e9a3c", "#7eac46", "#8cba52"], v, 13, { cell: 8, amp: 1.2 });
    for (let x = 1; x < 16; x += 3) {
      const a = 2 + ((x + v) % 3), b = 9 + ((x + v) % 2);
      P(g, x, a, 1, 4, "#57852e"); P(g, x + 1, a + 1, 1, 3, "#4a7628"); P(g, x, a, 1, 1, "#d6e27a"); P(g, x, a + 1, 1, 1, "#b4cc66");
      P(g, x + 1, b, 1, 4, "#57852e"); P(g, x + 2, b + 1, 1, 3, "#4a7628"); P(g, x + 1, b, 1, 1, "#d6e27a"); P(g, x + 1, b + 1, 1, 1, "#b4cc66");
    }
  };
  // ---- t_tall things: drawn on a 16x24 canvas; the tile shows the bottom 16 rows and the field draws the top 8 over the tile above
  const t_tall = new Map();
  function tallTree(g, v) {
    const R = [["#10301e", "#1a4a2a", "#256234", "#367c3c", "#56984a", "#86b85c"], ["#0e2c22", "#174430", "#205c38", "#2f7442", "#4c9050", "#78b064"], ["#1a3418", "#2a4e22", "#3a6a2a", "#548834", "#76a440", "#a8c45a"]][v % 3];
    P(g, 6, 15, 4, 7, "#4a2c18"); P(g, 6, 15, 1, 7, "#7a5030"); P(g, 7, 15, 1, 7, "#5e3a20"); P(g, 9, 15, 1, 7, "#2a1810"); P(g, 5, 21, 6, 1, "#3a2214"); P(g, 5, 21, 1, 1, "#6a4428"); P(g, 10, 21, 1, 1, "#22140c");
    const sh = (v % 4) * 0.3;
    const D = [[8, 7.4, 7.3], [4.4 - sh * 0.3, 10.6, 4.4], [11.6 + sh * 0.3, 10.6, 4.4], [8, 12, 4.6]];
    const inn = (x, y) => D.some(([cx, cy, r]) => (x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r * r);
    for (let y = 0; y < 18; y++) for (let x = 0; x < 16; x++) {
      if (!inn(x, y)) continue;
      const edge = !inn(x - 1, y) || !inn(x + 1, y) || !inn(x, y - 1) || !inn(x, y + 1);
      // leaf clumps: each 3x3 clump is brighter at its own upper-left
      const cx = Math.floor((x + (y % 6 < 3 ? 0 : 1)) / 3), cy = Math.floor(y / 3), lx = (x + (y % 6 < 3 ? 0 : 1)) % 3, ly = y % 3;
      let l = 0.62 - ((x - 8) / 8) * 0.32 - ((y - 8) / 9) * 0.42 + (hash(cx, cy, v + 40) - 0.5) * 0.3 + (lx === 0 && ly === 0 ? 0.18 : lx === 2 && ly === 2 ? -0.2 : 0);
      let k = Math.round(l * 4 + (t_bay(x, y) - 0.5) * 0.8) + 1;
      if (edge) k = x + y < 14 ? Math.min(k, 2) - 1 : 0;
      P(g, x, y, 1, 1, R[Math.max(0, Math.min(5, k))]);
    }
    // canopy self-shadow on the trunk
    P(g, 6, 16, 4, 1, R[0]);
  }
  function tallMountain(g, v, alpine, bare) {
    const rock = alpine ? ["#4a5070", "#646c8c", "#848ca8", "#a8b0c8", "#d0d6e4"] : ["#3c2e2a", "#5a463c", "#7a6452", "#9c8468", "#c0a888"];
    const snow = ["#a8b8d4", "#d0dcee", "#f4f8ff", "#ffffff"];
    const apex = 7 + (v % 3), top = 1 + (v % 2);
    for (let y = top; y < 24; y++) {
      const t = (y - top) / (17 - top), half = Math.min(8.5, 1 + t * 8.2), wob = (hash(y, v, 51) - 0.5) * 1.2;
      const l = Math.max(0, Math.round(apex - half + wob)), r = Math.min(16, Math.round(apex + half + 1 + wob * 0.5));
      const ridge = apex + Math.round(Math.sin((y + v) * 0.9) * 0.8);
      for (let x = l; x < r; x++) {
        const lit = x <= ridge;
        let k = lit ? 3 : 1; const dx = lit ? (ridge - x) / Math.max(1, ridge - l + 1) : (x - ridge) / Math.max(1, r - ridge);
        k += lit ? (dx > 0.6 ? -1 : 0) : (dx > 0.5 ? -1 : 0);
        if (hash(x, y, v + 60) < 0.12) k -= 1;
        if (x === l || x === r - 1) k = Math.max(0, k - 1);
        let col = rock[Math.max(0, Math.min(4, k))];
        // snow cap (deeper on the sunlit face in the south), one dithered row at its edge; a snow skirt at the foot in the south
        const snowLine = top + 5 + (alpine ? (lit ? 6 : 3) : 0) + Math.round(Math.sin(x * 1.3 + v) * 1.4);
        if (!bare && (y < snowLine || (y === snowLine && (x + y) & 1))) col = snow[lit ? (dx < 0.3 && y > top + 1 ? 3 : 2) : 1];
        else if (bare && y < top + 3 && lit) col = rock[Math.min(4, k + 1)];
        if (alpine && (y > 20 || (y === 20 && (x + y) & 1))) col = snow[lit ? 2 : 1];
        P(g, x, y, 1, 1, col);
      }
    }
    // strata cracks on the shadow face
    for (let i = 0; i < 3; i++) { const y = 9 + i * 4 + (v % 2), x = apex + 1 + i; P(g, x, y, 3, 1, rock[0]); }
    P(g, 0, 23, 16, 1, alpine ? "#8a9ab8" : rock[0]);
  }
  // a desert butte: flat cap rock, banded cliff faces lit from the left, a talus skirt spilling onto the sand
  function tallMesa(g, v) {
    // irregular sandstone rock: a broad base, a slightly ragged flat-ish top, light from the upper left, soft dithered strata
    const RK = ["#5a2a16", "#7a3a1e", "#9a4e28", "#b8643a", "#d07e4e", "#e8a070", "#f8c49a"];
    const top = 3 + (v % 3), lean = ((v >> 1) % 3) - 1;
    const edgeL = (y) => Math.round(8 - (4.2 + (y - top) * 0.22) + lean * 0.4 + (hash(y >> 1, v, 57) - 0.5) * 1.6);
    const edgeR = (y) => Math.round(8 + (4.6 + (y - top) * 0.2) + lean * 0.4 + (hash(y >> 1, v, 58) - 0.5) * 1.6);
    for (let y = top; y < 24; y++) {
      const l = Math.max(0, edgeL(y)), r = Math.min(16, edgeR(y)); if (r - l < 2) continue;
      for (let x = l; x < r; x++) {
        const u = (x + 0.5 - l) / (r - l), dt = y - top;
        let L = 0.78 - u * 0.62 - dt * 0.012 + (t_vnoise(x, y, 4, v, 59) - 0.5) * 0.35 + (t_bay(x, y) - 0.5) * 0.18;
        if (dt < 2) L += 0.28; else if (dt === 2) L -= 0.22;          // the cap rock and the shadow under it
        else if ((y + (v % 2)) % 5 === 0 && t_bay(x, y) < 0.6) L -= 0.12; // strata
        if (x === l || x === r - 1 || (y === top && (x === l + 1 || x === r - 2))) L -= 0.3;
        if (y >= 21 && t_bay(x, y) < (y - 20) / 4 && (x < l + 2 || x > r - 3)) continue; // talus thins onto the sand
        P(g, x, y, 1, 1, RK[Math.max(0, Math.min(6, Math.round(L * 6)))]);
      }
    }
    for (let i = 0; i < 2; i++) { const x = 6 + i * 4 + (v % 2), y = top + 5 + i * 4; P(g, x, y, 1, 3, RK[1]); P(g, x - 1, y, 1, 1, RK[5]); }
  }
  // the rock kinds: alpine (snow, south), mountain (snow cap, overworld), crag (bare rock on local maps), mesa (desert)
  function tallRock(g, name, v) { if (name === "mesa") tallMesa(g, v); else tallMountain(g, v, name === "alpine", name === "crag"); }
  function tallLamp(g) {
    P(g, 6, 21, 4, 3, "#2a2a32"); P(g, 6, 21, 4, 1, "#5a5a66"); P(g, 6, 21, 1, 3, "#44444e");
    P(g, 7, 6, 2, 15, "#2e2e36"); P(g, 7, 6, 1, 15, "#5a5a68"); P(g, 7, 12, 2, 1, "#44444e");
    P(g, 4, 1, 8, 1, "#1e1e24"); P(g, 5, 0, 6, 1, "#3a3a44"); P(g, 4, 2, 8, 4, "#1e1e24"); P(g, 5, 2, 6, 3, "#ffe68a"); P(g, 5, 2, 2, 2, "#fff8d8"); P(g, 9, 4, 2, 1, "#e8b84a"); P(g, 6, 6, 4, 1, "#2a2a32");
  }
  GFX.tallCanvas = function (name, v) {
    const key = SK + name + ":" + (v % 8); let c = t_tall.get(key); if (c) return c;
    c = mk(16, 24); const g = c.getContext("2d");
    if (SK) seasonTall(g, name, v % 8); else if (name === "tree") tallTree(g, v % 8); else if (name === "lamp") tallLamp(g); else tallRock(g, name, v % 8);
    t_tall.set(key, c); return c;
  };
  const t_lower = (g, name, v) => g.drawImage(GFX.tallCanvas(name, v), 0, 8, 16, 16, 0, 0, 16, 16);
  // base = the ground the tree stands on (the engine picks it from the neighbours: tree_field, tree_dirt, ...); grass by default
  T.tree = (g, v, f, base) => { (base || T.grass)(g, v); t_blob(g, 9.5, 14, 7, 2.3, 0.42); t_lower(g, "tree", v); };
  T.forest = (g, v) => {
    t_tex(g, ["#173f22", "#1f5028", "#28602e"], v, 31, { cell: 8, amp: 1.4 });
    const R = ["#0e2a18", "#1a4626", "#245c30", "#33763a", "#4c9046"];
    for (const [x0, y0, s] of [[0, -1, 0], [8, 2, 1], [3, 8, 2], [11, 10, 3], [-5, 10, 4], [16 - 5, -6, 5]]) {
      for (let y = 0; y < 7; y++) for (let x = 0; x < 7; x++) {
        const d = ((x - 3) / 3.4) ** 2 + ((y - 3) / 3.2) ** 2; if (d > 1) continue;
        const px = x0 + x, py = y0 + y; if (px < 0 || px > 15 || py < 0 || py > 15) continue;
        let k = Math.round(2.4 - (x - 3) * 0.25 - (y - 3) * 0.35 + (t_bay(px, py) - 0.5) * 0.8 + (hash(s, v, 33) - 0.5) * 0.6);
        if (d > 0.75) k = Math.min(k, 1); P(g, px, py, 1, 1, R[Math.max(0, Math.min(4, k))]);
      }
      if (y0 + 7 < 16 && x0 + 3 >= 0) P(g, x0 + 3, y0 + 7, 1, 1, "#3a2414");
    }
  };
  T.mountain = (g, v) => { T.grass(g, v); t_lower(g, "mountain", v); };
  T.alpine = (g, v) => { T.snow(g, v); t_lower(g, "alpine", v); };
  T.crag = (g, v, f, base) => { (base || T.grass)(g, v); t_lower(g, "crag", v); };
  T.crag_dirt = (g, v, f) => T.crag(g, v, f, T.dirt); T.crag_field = (g, v, f) => T.crag(g, v, f, T.field);
  // water: deep-to-shallow dithered bands that drift, wave crests that slide sideways, the odd glint (8 frames)
  const WA = ["#123478", "#1a46a0", "#2459c0", "#3474d8", "#5c98ec", "#b4dcff"];
  T.water = (g, v, f) => {
    // flat mid-blue with a gentle dithered swell that drifts, sliding wave crests, and the odd glint (8 frames)
    P(g, 0, 0, 16, 16, WA[2]);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const yy = (y + (f >> 1)) & 15, sw = yy & 7, seg = hash((x + f) >> 2 & 3, yy >> 3, v * 13 + 71) < 0.6, h = hash(x, yy, v * 13 + 77);
      if (sw === 0 && seg && (x + y) & 1) P(g, x, y, 1, 1, WA[1]);
      else if (sw === 1 && seg && h < 0.3) P(g, x, y, 1, 1, WA[1]);
      else if (h < 0.05) P(g, x, y, 1, 1, WA[1]);
      else if (sw >= 4 && sw <= 5 && h > 0.86) P(g, x, y, 1, 1, WA[3]);
    }
    for (let i = 0; i < 4; i++) {
      const y = 1 + i * 4 + ((v + i) % 2), x0 = Math.floor(hash(i, v, 74) * 16) + Math.floor(f / 2) * (i % 2 ? 1 : -1), len = 2 + ((i + v) % 4);
      for (let k = 0; k < len; k++) { const x = (((x0 + k) % 16) + 16) % 16; P(g, x, y, 1, 1, k === 1 && len > 2 ? WA[5] : WA[4]); P(g, x, y + 1, 1, 1, WA[1]); }
    }
    if ((f + v) % 8 === 0) { const x = Math.floor(hash(v, f, 75) * 14) + 1, y = Math.floor(hash(f, v, 76) * 14) + 1; P(g, x, y, 1, 1, "#ffffff"); P(g, x - 1, y, 1, 1, WA[5]); P(g, x + 1, y, 1, 1, WA[5]); }
  };
  T.road = (g, v) => {
    t_tex(g, ["#43444c", "#4c4d55", "#55565e", "#5e5f67"], v, 81, { cell: 4, amp: 1.1, dither: 1.2 });
    for (let i = 0; i < 6; i++) P(g, Math.floor(hash(i, v, 82) * 16), Math.floor(hash(i, v, 83) * 16), 1, 1, i % 2 ? "#6c6d76" : "#3a3b42");
    if (v === 3) { P(g, 4, 6, 3, 1, "#35363c"); P(g, 7, 7, 2, 1, "#35363c"); P(g, 9, 8, 1, 2, "#35363c"); P(g, 4, 5, 3, 1, "#62636b"); }
    if (v === 6) { P(g, 10, 11, 3, 2, "#3e3f46"); P(g, 10, 11, 3, 1, "#35363c"); }
  };
  T.dirt = (g, v) => {
    t_tex(g, ["#7e5630", "#94683c", "#a87c4a", "#ba9058"], v, 91, { cell: 8, amp: 1.5 });
    for (let i = 0; i < 4; i++) { const x = 1 + Math.floor(hash(i, v, 92) * 13), y = 1 + Math.floor(hash(i, v, 93) * 13); P(g, x, y, 2, 1, "#cfae7c"); P(g, x, y + 1, 2, 1, "#6a4624"); }
  };
  T.sand = (g, v) => {
    t_tex(g, ["#c8a262", "#d6b46e", "#e2c37e", "#ecd296", "#f6e2b0"], v, 101, { cell: 8, amp: 1.2 });
    // wind ripples: lit crest over a shaded trough
    for (let i = 0; i < 2; i++) { const y = 4 + i * 7 + (v % 3), x = (v * 5 + i * 7) % 10; for (let k = 0; k < 6; k++) { const yy = y + (k > 1 && k < 4 ? -1 : 0); P(g, x + k, yy, 1, 1, "#f8e8c0"); P(g, x + k, yy + 1, 1, 1, "#c09858"); } }
  };
  T.snow = (g, v) => {
    t_tex(g, ["#c8d6ec", "#dae4f4", "#eaf0fa", "#f6f9fe"], v, 111, { cell: 8, amp: 1.6, bias: 0.12 });
    for (let i = 0; i < 4; i++) { const x = Math.floor(hash(i, v, 112) * 16), y = Math.floor(hash(i, v, 113) * 16); P(g, x, y, 1, 1, i % 2 ? "#ffffff" : "#b4c6e2"); }
    if (v % 3 === 0) { const x = (v * 3) % 9, y = 9 + (v % 4); P(g, x, y, 6, 1, "#ffffff"); P(g, x + 1, y + 1, 5, 1, "#c4d2ea"); }
  };
  T.icewall = (g, v) => {
    t_tex(g, ["#5a86b8", "#70a0cc", "#8cbade", "#a8d0ec"], v, 121, { cell: 8, amp: 1.2, slope: (x, y) => -(y - 8) * 0.03 });
    P(g, 0, 0, 16, 2, "#e4f4fe"); P(g, 0, 2, 16, 1, "#bfe2f6"); t_dith(g, 0, 3, 16, 1, "#bfe2f6"); P(g, 0, 14, 16, 2, "#466e9e"); t_dith(g, 0, 13, 16, 1, "#466e9e");
    P(g, 3 + (v % 5), 4, 1, 8, "#5a86b8"); P(g, 4 + (v % 5), 5, 1, 6, "#c8e6f8"); P(g, 11, 6, 1, 5, "#d8f0fc"); P(g, 12, 7, 1, 3, "#6a98c6");
  };
  T.ice = (g, v) => {
    t_tex(g, ["#aed0ea", "#c0dcf0", "#d0e6f6", "#e0f0fa"], v, 131, { cell: 8, amp: 1.1 });
    const x = (v * 3) % 10; P(g, x, 4, 4, 1, "#ffffff"); P(g, x + 1, 5, 2, 1, "#f2faff"); P(g, (v * 5) % 10 + 2, 11, 4, 1, "#98bede"); P(g, (v * 5) % 10 + 3, 10, 1, 1, "#98bede");
  };
  T.fence = (g, v) => {
    T.grass(g, v);
    t_dith(g, 0, 13, 16, 1, "rgba(14,10,40,0.5)"); P(g, 3, 14, 3, 1, "rgba(14,10,40,0.35)"); P(g, 12, 14, 3, 1, "rgba(14,10,40,0.35)");
    for (const y of [5, 9]) { P(g, 0, y, 16, 2, "#94622e"); P(g, 0, y, 16, 1, "#c08a4a"); P(g, 0, y + 2, 16, 1, "#4a2e14"); }
    for (const x of [2, 11]) { P(g, x, 3, 3, 11, "#6e4420"); P(g, x, 3, 1, 11, "#9a6a36"); P(g, x + 2, 3, 1, 11, "#4a2c12"); P(g, x, 2, 3, 1, "#b88450"); }
  };
  T.flowers = (g, v) => {
    T.grass(g, v);
    const cs = [["#f06060", "#b02c3c", "#ffd0c0"], ["#f4dc4a", "#c08a1a", "#fff6c0"], ["#f6f6f6", "#b0b4c8", "#ffffff"], ["#b46af0", "#6a30a8", "#e8c8ff"]];
    for (let i = 0; i < 4; i++) {
      const x = Math.floor(hash(i, v, 3) * 12) + 2, y = Math.floor(hash(i, v, 4) * 11) + 2, [m, d, h] = cs[(i + v) % 4];
      P(g, x, y + 2, 1, 2, GR[1]); P(g, x + 1, y + 3, 1, 1, GR[3]);
      P(g, x - 1, y, 3, 1, m); P(g, x, y - 1, 1, 3, m); P(g, x - 1, y + 1, 1, 1, d); P(g, x + 1, y + 1, 1, 1, d); P(g, x, y, 1, 1, "#f8d040"); P(g, x - 1, y - 1, 1, 1, h);
    }
  };
  T.sidewalk = (g, v) => {
    const base = ["#a4a49c", "#acaca4", "#b0b0a8", "#a8a8a0"];
    for (const [x, y, k] of [[0, 0, 0], [8, 0, 1], [0, 8, 2], [8, 8, 3]]) {
      const c = base[(k + v) % 4]; P(g, x, y, 8, 8, c);
      for (let i = 0; i < 64; i++) { const h = hash(i, k, v + 141); if (h < 0.16) P(g, x + (i & 7), y + (i >> 3), 1, 1, h < 0.08 ? t_mix(c, "#6a6a64", 0.3) : t_mix(c, "#ffffff", 0.18)); }
      P(g, x, y, 8, 1, "#c6c6be"); P(g, x, y, 1, 8, "#bebeb6"); P(g, x + 7, y + 1, 1, 7, "#8a8a84"); P(g, x + 1, y + 7, 7, 1, "#84847e"); P(g, x + 7, y + 7, 1, 1, "#74746e");
    }
    if (v === 2) { P(g, 3, 4, 2, 1, "#8a8a84"); P(g, 5, 5, 1, 1, "#8a8a84"); }
  };
  T.lamp = (g, v) => { T.sidewalk(g, v); t_blob(g, 9, 14.5, 4.5, 1.6, 0.4); t_lower(g, "lamp", v); };
  T.void = (g) => P(g, 0, 0, 16, 16, "#000");
  // a crevasse in the ice (void next to snow/ice): blue walls falling away into the dark, not a flat black band
  T.chasm = (g, v) => {
    const C = ["#04060e", "#0a1222", "#14243e", "#24406a", "#3e6a9e"];
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = y < 6 ? 4 - Math.floor(y / 1.5) : y > 13 ? 1 : 0; const n = t_vnoise(x, y, 4, v, 161) - 0.5; P(g, x, y, 1, 1, C[Math.max(0, Math.min(4, Math.round(d + n * 1.2 + (t_bay(x, y) - 0.5) * 0.6)))]); }
    P(g, 0, 0, 16, 1, "#a8d0ec"); t_dith(g, 0, 1, 16, 1, "#7aa8d4"); for (let i = 0; i < 3; i++) { const x = Math.floor(hash(i, v, 162) * 14); P(g, x, 1, 1, 3 + i, "#8cbade"); }
    P(g, 0, 15, 16, 1, "#2a4a78");
  };
  T.boundary = (g, v, f) => { t_tex(g, ["#e6ecf6", "#eef2fa", "#f6f8fc"], v, 151, { cell: 8, amp: 1.1, bias: 0.15 }); const s = (f + v) % 6; P(g, 0, s * 2, 16, 1, "#dfe6f2"); P(g, s * 2 + 2, 0, 1, 16, "#f8fafe"); };
  // default building parts (styled ones come from GFX.buildingTile)
  T.wall = (g, v) => {
    P(g, 0, 0, 16, 16, "#5e3428");
    for (let r = 0; r < 4; r++) for (let b = -1; b < 3; b++) {
      const x = b * 8 + (r % 2 ? 4 : 0), y = r * 4, t = hash(b + 3, r, v + 160), c = t < 0.3 ? "#8e5240" : t < 0.75 ? "#9a5c48" : "#a8684e";
      P(g, x + 1, y, 7, 3, c); P(g, x + 1, y, 7, 1, t_mix(c, "#ffe0c0", 0.25)); P(g, x + 7, y + 1, 1, 2, t_mix(c, "#2a1020", 0.3));
    }
    P(g, 0, 15, 16, 1, "#3e2018");
  };
  T.roof = (g, v) => {
    P(g, 0, 0, 16, 16, "#5a3a4a");
    for (let y = 0; y < 16; y += 4) { P(g, 0, y, 16, 1, "#7a5668"); t_dith(g, 0, y + 1, 16, 1, "#6a4858"); P(g, 0, y + 3, 16, 1, "#3a2430"); for (let x = (y / 4) % 2 ? 0 : 3; x < 16; x += 6) { P(g, x, y + 1, 1, 2, "#43293a"); P(g, x + 1, y + 1, 1, 1, "#6e4a5c"); } }
  };
  T.window = (g, v) => { T.wall(g, v); t_winFrame(g, "#3a2420", "#8ac8f0", "#5a3a30"); };
  function t_winFrame(g, trim, glass, sill) {
    P(g, 3, 3, 10, 9, trim); P(g, 4, 4, 8, 7, glass);
    P(g, 4, 4, 8, 1, t_mix(glass, "#101030", 0.45)); P(g, 4, 5, 1, 6, t_mix(glass, "#101030", 0.25));
    for (let i = 0; i < 4; i++) { P(g, 6 + i, 5 + (3 - i), 1, 1, t_mix(glass, "#ffffff", 0.55)); P(g, 9 + i, 6 + (3 - i), 1, 1, t_mix(glass, "#ffffff", 0.35)); }
    P(g, 7, 4, 2, 7, trim); P(g, 4, 7, 8, 1, trim); P(g, 7, 4, 1, 7, t_mix(trim, "#ffffff", 0.18));
    P(g, 2, 12, 12, 1, t_mix(sill, "#ffffff", 0.35)); P(g, 2, 13, 12, 1, sill); t_dith(g, 3, 14, 10, 1, "rgba(14,10,40,0.45)");
  }
  GFX.winFrame = t_winFrame;
  T.door = (g) => {
    P(g, 0, 0, 16, 16, "#9a5c48");
    P(g, 1, 0, 14, 16, "#2a180c"); P(g, 2, 1, 12, 15, "#5a3418"); P(g, 3, 2, 10, 14, "#7a4a22"); P(g, 3, 2, 10, 1, "#9a6434"); P(g, 3, 2, 1, 14, "#8a5a2c");
    for (const x of [4, 9]) { P(g, x, 4, 3, 4, "#5e3818"); P(g, x, 4, 3, 1, "#4a2a10"); P(g, x, 7, 3, 1, "#946032"); P(g, x, 10, 3, 4, "#5e3818"); P(g, x, 10, 3, 1, "#4a2a10"); P(g, x, 13, 3, 1, "#946032"); }
    P(g, 11, 9, 2, 2, "#e8c040"); P(g, 11, 9, 1, 1, "#fff0a0"); P(g, 0, 15, 16, 1, "#8a8a84");
  };
  T.wood = (g, v) => {
    // floor planks: 4px boards, lit top seam, dark bottom seam, grain dashes, staggered butt joints
    const tones = ["#a06c38", "#ac7840", "#b88448", "#a87440"];
    for (let r = 0; r < 4; r++) {
      const y = r * 4, c = tones[(r + v) % 4]; P(g, 0, y, 16, 4, c); P(g, 0, y, 16, 1, t_mix(c, "#ffe8c0", 0.25)); P(g, 0, y + 3, 16, 1, "#6e4622");
      const j = (v * 5 + r * 7) % 16; P(g, j, y, 1, 3, "#6e4622"); P(g, (j + 1) % 16, y, 1, 3, t_mix(c, "#ffe8c0", 0.2));
      for (let i = 0; i < 2; i++) { const gx = Math.floor(hash(r, i, v + 170) * 12); P(g, gx, y + 1 + i, 3, 1, t_mix(c, "#5a3418", 0.3)); }
    }
  };
  T.tilefloor = (g) => {
    for (const [x, y, d] of [[0, 0, 1], [8, 0, 0], [0, 8, 0], [8, 8, 1]]) {
      const c = d ? "#b6b6ae" : "#cfcfc8"; P(g, x, y, 8, 8, c); P(g, x, y, 8, 1, t_mix(c, "#ffffff", 0.4)); P(g, x, y, 1, 8, t_mix(c, "#ffffff", 0.25)); P(g, x + 7, y, 1, 8, t_mix(c, "#2a2a3a", 0.25)); P(g, x, y + 7, 8, 1, t_mix(c, "#2a2a3a", 0.3));
      if (!d) P(g, x + 2, y + 2, 2, 1, "#e6e6e0");
    }
  };
  T.carpet = (g, v) => {
    t_tex(g, ["#8a2c32", "#a03636", "#ac3e3a"], v || 0, 181, { cell: 8, amp: 1, dither: 1.2 });
    P(g, 0, 0, 16, 1, "#c85a4a"); P(g, 0, 1, 16, 1, "#7a2228"); P(g, 7, 7, 2, 2, "#d8a040"); P(g, 7, 7, 1, 1, "#f8d878"); P(g, 6, 8, 1, 1, "#b07a2c"); P(g, 9, 8, 1, 1, "#b07a2c"); P(g, 8, 6, 1, 1, "#b07a2c"); P(g, 8, 9, 1, 1, "#b07a2c");
  };
  T.counter = (g) => { P(g, 0, 0, 16, 16, "#5e3a1c"); P(g, 0, 0, 16, 5, "#c89a5a"); P(g, 0, 0, 16, 1, "#e6bc7c"); t_dith(g, 0, 3, 16, 1, "#b08448"); P(g, 0, 5, 16, 1, "#3a200c"); P(g, 2, 8, 12, 6, "#7a4c26"); P(g, 2, 8, 12, 1, "#4e2e12"); P(g, 2, 8, 1, 6, "#4e2e12"); P(g, 2, 13, 12, 1, "#946032"); P(g, 13, 8, 1, 6, "#946032"); P(g, 0, 15, 16, 1, "#2a1608"); };
  T.shelf = (g, v) => { P(g, 0, 0, 16, 16, "#3e2610"); P(g, 0, 0, 16, 1, "#7a5230"); P(g, 0, 0, 1, 16, "#5e3c1e"); const cs = ["#7a3a2e", "#3a4a6a", "#8a7440", "#40583a", "#b8ac90", "#6a3a5a"]; for (const y of [2, 7, 12]) { P(g, 1, y, 14, 4, "#24160a"); let x = 1; while (x < 15) { const w = 1 + Math.floor(hash(x, y, v) * 2), hgt = 3 + (hash(x, y + 1, v) < 0.3 ? 0 : 1), c = cs[Math.floor(hash(x, y, v + 3) * 6)]; P(g, x, y + 4 - hgt, w, hgt, c); P(g, x, y + 4 - hgt, 1, hgt, t_mix(c, "#ffffff", 0.25)); P(g, x, y + 4 - hgt + 1, w, 1, t_mix(c, "#f0e0a0", 0.4)); x += w + (hash(x, y, v + 5) < 0.2 ? 1 : 0); } P(g, 0, y + 4, 16, 1, "#7a5230"); } };
  T.console = (g, v, f) => { P(g, 0, 0, 16, 16, "#5a6068"); P(g, 0, 0, 16, 2, "#9aa0a8"); P(g, 0, 0, 16, 1, "#b8bec6"); P(g, 0, 15, 16, 1, "#3a3e46"); P(g, 2, 3, 12, 7, "#0e1a10"); P(g, 2, 3, 12, 1, "#3a4048"); P(g, 3, 4, 6, 1, "#4ae06a"); P(g, 3, 6, 9, 1, "#2a9a4a"); P(g, 3, 8, 4, 1, "#4ae06a"); P(g, 3 + ((f + v) % 8), 8, 1, 1, "#c8ffd0"); t_dfill(g, 2, 4, 12, 6, "rgba(120,255,160,0.10)", 0.5); P(g, 3, 12, 2, 2, (f + v) % 4 < 2 ? "#f04a4a" : "#5a1a1a"); P(g, 7, 12, 6, 2, "#4a5058"); P(g, 7, 12, 6, 1, "#6a7078"); };
  T.bed = (g) => { P(g, 0, 0, 16, 16, "#7a4a22"); P(g, 0, 0, 16, 1, "#b07a42"); P(g, 1, 1, 14, 14, "#e0e0e8"); P(g, 2, 2, 12, 4, "#ffffff"); P(g, 2, 5, 12, 1, "#c8c8d8"); P(g, 1, 6, 14, 9, "#3a5aa8"); P(g, 1, 6, 14, 1, "#6a8ad8"); t_dith(g, 2, 8, 12, 6, "#34509a"); P(g, 14, 7, 1, 8, "#26407a"); P(g, 1, 14, 14, 1, "#26407a"); };
  T.pew = (g) => { P(g, 0, 0, 16, 16, "#b07a42"); P(g, 0, 3, 16, 4, "#6a3a1a"); P(g, 0, 3, 16, 1, "#8a5228"); P(g, 0, 7, 16, 6, "#8a5028"); P(g, 0, 7, 16, 1, "#b07040"); P(g, 0, 13, 16, 1, "#4a2810"); t_dith(g, 0, 14, 16, 1, "rgba(14,10,40,0.4)"); };
  T.altar = (g) => { P(g, 0, 0, 16, 16, "#a83a3a"); P(g, 1, 3, 14, 12, "#f0ecd8"); P(g, 1, 3, 14, 2, "#e0c050"); P(g, 1, 3, 14, 1, "#fff0a0"); P(g, 14, 5, 1, 10, "#c8c0a8"); P(g, 1, 14, 14, 1, "#b8b098"); P(g, 7, 6, 2, 7, "#c8a030"); P(g, 5, 8, 6, 2, "#c8a030"); P(g, 7, 6, 1, 7, "#f0d060"); P(g, 5, 8, 6, 1, "#f0d060"); };
  T.stairs = (g) => { P(g, 0, 0, 16, 16, "#3a3a3e"); for (let y = 0; y < 16; y += 4) { P(g, 0, y, 16, 3, "#9a9a9a"); P(g, 0, y, 16, 1, "#c4c4c4"); P(g, 0, y + 2, 16, 1, "#7a7a7e"); P(g, 0, y + 3, 16, 1, "#2a2a2e"); } P(g, 0, 0, 1, 16, "#5a5a5e"); P(g, 15, 0, 1, 16, "#2a2a2e"); };
  T.bench = (g, v, f, base) => { (base || T.grass)(g, v); t_dith(g, 1, 13, 14, 2, "rgba(14,10,40,0.5)"); P(g, 1, 5, 14, 2, "#8a5a2a"); P(g, 1, 5, 14, 1, "#b88450"); P(g, 1, 8, 14, 2, "#8a5a2a"); P(g, 1, 8, 14, 1, "#b88450"); P(g, 1, 9, 14, 1, "#5a3818"); P(g, 2, 10, 1, 4, "#3a3a3a"); P(g, 13, 10, 1, 4, "#3a3a3a"); };
  T.car = (g, v) => {
    T.road(g, v); const cs = ["#c83a3a", "#3a6ac8", "#e0e0e4", "#34343a", "#d8a83a", "#3a8a5a"]; const c = cs[v % 6], r = t_ramp(c);
    t_blob(g, 8.5, 14.5, 7.5, 2, 0.45);
    P(g, 2, 1, 12, 14, "#141418"); P(g, 3, 1, 10, 14, r[2]); P(g, 3, 1, 10, 1, r[4]); P(g, 3, 2, 1, 12, r[3]); P(g, 12, 2, 1, 12, r[1]);
    P(g, 4, 3, 8, 3, "#5a88a8"); P(g, 4, 3, 8, 1, "#c4e6f8"); P(g, 5, 4, 2, 1, "#e6f6ff");
    P(g, 4, 11, 8, 2, "#5a88a8"); P(g, 4, 11, 8, 1, "#9ad0f0"); P(g, 3, 6, 10, 5, r[2]); P(g, 4, 7, 8, 3, r[3]); P(g, 3, 14, 10, 1, r[0]);
  };
  T.plant = (g) => { floor(g, 2); t_blob(g, 8.5, 14.5, 5, 1.5, 0.4); P(g, 5, 10, 6, 5, "#a84a2a"); P(g, 5, 10, 6, 1, "#d06a42"); P(g, 10, 11, 1, 4, "#7a3018"); const R = ["#1a4a22", "#2a6a30", "#3a8a3e", "#5aaa4c", "#8acc66"]; for (let y = 1; y < 11; y++) for (let x = 2; x < 14; x++) { const d = ((x - 7.5) / 5.6) ** 2 + ((y - 6) / 5) ** 2; if (d > 1) continue; const k = d > 0.8 ? 0 : Math.round(2.2 - (x - 7) * 0.2 - (y - 5) * 0.3 + (t_bay(x, y) - 0.5) + (hash(x >> 1, y >> 1, 9) - 0.5)); P(g, x, y, 1, 1, R[Math.max(0, Math.min(4, k))]); } };
  T.iwall = (g) => { P(g, 0, 0, 16, 16, "#d8c8a8"); P(g, 0, 12, 16, 4, "#a8987a"); P(g, 0, 15, 16, 1, "#6a5a4a"); P(g, 0, 0, 16, 1, "#e8dcc4"); };
  // overworld landmarks
  T.town = (g, v) => {
    T.grass(g, v); t_blob(g, 8, 13.5, 8, 1.8, 0.4);
    P(g, 1, 6, 6, 6, "#e8e0d0"); P(g, 6, 6, 1, 6, "#b8ae9c"); P(g, 0, 3, 8, 4, "#c83a3a"); P(g, 1, 2, 6, 1, "#e85a4a"); P(g, 0, 6, 8, 1, "#8a2424"); P(g, 3, 9, 2, 3, "#5a3a1a"); P(g, 2, 7, 1, 1, "#ffe08a");
    P(g, 9, 4, 6, 6, "#e8e0d0"); P(g, 14, 4, 1, 6, "#b8ae9c"); P(g, 8, 1, 8, 4, "#3a5ac8"); P(g, 9, 0, 6, 1, "#5a7ae8"); P(g, 8, 4, 8, 1, "#243a8a"); P(g, 11, 7, 2, 3, "#5a3a1a"); P(g, 13, 5, 1, 1, "#ffe08a");
    P(g, 2, 13, 12, 2, "#a87c4a"); P(g, 2, 13, 12, 1, "#c49a64");
  };
  T.city = (g, v) => {
    T.grass(g, v); t_blob(g, 8, 14.5, 8, 1.6, 0.45);
    for (const [x, y, w, c] of [[1, 5, 4, "#848a9e"], [6, 1, 4, "#a8b0c2"], [11, 4, 4, "#747a8c"]]) { P(g, x, y, w, 15 - y, c); P(g, x, y, 1, 15 - y, t_mix(c, "#ffffff", 0.25)); P(g, x + w - 1, y, 1, 15 - y, t_mix(c, "#1a1440", 0.3)); P(g, x, y, w, 1, t_mix(c, "#ffffff", 0.4)); }
    for (let y = 3; y < 14; y += 2) { P(g, 7, y, 2, 1, (y + v) % 3 ? "#f0e08a" : "#6a7a9a"); if (y > 6) { P(g, 2, y, 2, 1, (y + v) % 4 ? "#f0e08a" : "#5a6a8a"); P(g, 12, y, 2, 1, (y + v + 1) % 3 ? "#f0e08a" : "#5a6a8a"); } }
  };
  T.facility = (g, v) => { T.grass(g, v); t_blob(g, 8, 14.5, 7, 1.6, 0.45); P(g, 2, 9, 12, 6, "#c8c8c8"); P(g, 2, 9, 12, 1, "#ececec"); P(g, 13, 9, 1, 6, "#9a9aa0"); P(g, 4, 11, 2, 2, "#5a7a9a"); P(g, 9, 11, 2, 2, "#5a7a9a"); P(g, 7, 3, 2, 6, "#8a8a8a"); P(g, 7, 3, 1, 6, "#b0b0b0"); P(g, 3, 1, 10, 3, "#e8e8f0"); P(g, 5, 0, 6, 1, "#ffffff"); P(g, 3, 3, 10, 1, "#a8a8b8"); P(g, 7, 2, 2, 1, "#f04a4a"); };
  T.port = (g, v, f) => { T.water(g, v, f); P(g, 0, 10, 16, 6, "#8a6a4a"); for (let x = 0; x < 16; x += 4) { P(g, x, 10, 4, 6, x % 8 ? "#94744e" : "#866644"); P(g, x, 10, 1, 6, "#5e4428"); } P(g, 0, 10, 16, 1, "#b08e64"); t_dith(g, 2, 9, 12, 1, "rgba(14,10,40,0.5)"); P(g, 3, 4, 10, 4, "#e8e8e8"); P(g, 3, 4, 10, 1, "#ffffff"); P(g, 2, 7, 12, 3, "#c83a3a"); P(g, 2, 7, 12, 1, "#e85a4a"); P(g, 2, 9, 12, 1, "#8a2424"); P(g, 7, 1, 1, 4, "#4a4a4a"); P(g, 5, 5, 1, 1, "#5a88b8"); P(g, 9, 5, 1, 1, "#5a88b8"); };
  T.airport = (g, v) => { T.grass(g, v); P(g, 0, 6, 16, 5, "#55565e"); P(g, 0, 6, 16, 1, "#6a6b74"); P(g, 0, 10, 16, 1, "#3e3f46"); P(g, 1, 8, 3, 1, "#f0f0f0"); P(g, 6, 8, 3, 1, "#f0f0f0"); P(g, 11, 8, 3, 1, "#f0f0f0"); t_blob(g, 8, 6, 5, 1.3, 0.35); P(g, 6, 1, 3, 5, "#e8e8f0"); P(g, 3, 3, 9, 2, "#e8e8f0"); P(g, 3, 3, 9, 1, "#ffffff"); P(g, 5, 12, 5, 1, "#e8e8f0"); P(g, 8, 1, 1, 5, "#b0b0c0"); };
  T.ruin = (g, v) => { T.sand(g, v); for (const x of [2, 7, 12]) { t_blob(g, x + 2.5, 14, 2.5, 1, 0.4); P(g, x, 4, 3, 10, "#d8d0b8"); P(g, x, 4, 1, 10, "#f2ead2"); P(g, x + 2, 4, 1, 10, "#a8a088"); P(g, x, 4, 3, 1, "#f0e8d0"); } P(g, 1, 3, 14, 2, "#c8c0a8"); P(g, 1, 3, 14, 1, "#e8e0c8"); P(g, 12, 3, 3, 2, "#e2c37e"); };
  T.station = (g, v) => { T.snow(g, v); t_blob(g, 8.5, 14, 7, 1.6, 0.4); P(g, 2, 6, 12, 8, "#d8582a"); P(g, 2, 6, 12, 2, "#f07a4a"); P(g, 2, 6, 12, 1, "#ffffff"); P(g, 13, 7, 1, 7, "#a83a1a"); P(g, 6, 10, 3, 4, "#3a2a2a"); P(g, 10, 9, 2, 2, "#ffe08a"); P(g, 12, 1, 1, 6, "#4a4a4a"); P(g, 12, 1, 3, 2, "#3a6ac8"); };
  T.whitewall = (g, v) => { t_tex(g, ["#dfe6f0", "#eaeff6", "#f4f6fa"], v, 191, { cell: 8, amp: 1.2, bias: 0.1, slope: (x, y) => (y > 11 ? -0.4 : 0) }); P(g, 0, 0, 16, 1, "#ffffff"); P(g, (v * 3) % 14, 3, 2, 6, "#e8eef6"); };

  // furniture stands on the floor around it (GFX.tileCanvas(name, v, f, base)); wood unless told otherwise
  let FB = null;
  const floor = (g, v) => (FB && T[FB] ? T[FB](g, v) : T.wood(g, v));
  T.sofa = (g, v) => { floor(g, v); t_dith(g, 1, 14, 15, 1, "rgba(14,10,40,0.5)"); P(g, 0, 3, 16, 11, "#2e1e2e"); P(g, 0, 4, 16, 9, "#6a4a8a"); P(g, 0, 4, 16, 3, "#7e5ea0"); P(g, 0, 4, 16, 1, "#9e80c0"); P(g, 0, 9, 16, 1, "#4e3666"); P(g, 0, 12, 16, 1, "#4e3666"); P(g, (v % 2) * 8 + 3, 10, 3, 2, "#7e5ea0"); P(g, (v % 2) * 8 + 3, 10, 3, 1, "#9e80c0"); };
  T.tv = (g, v, f) => { floor(g, v); P(g, 1, 10, 14, 5, "#4a3020"); P(g, 1, 10, 14, 1, "#6e4a30"); P(g, 2, 2, 12, 9, "#1a1a1e"); P(g, 2, 2, 12, 1, "#3a3a42"); P(g, 3, 3, 10, 7, (f % 4) < 2 ? "#3a5a8a" : "#46689a"); t_dfill(g, 3, 6, 10, 4, "#2a4a7a", 0.5); P(g, 4, 4, 4, 1, "#9ac0f0"); P(g, 7, 11, 2, 1, "#c8a040"); };
  T.table = (g, v) => { floor(g, v); t_dith(g, 2, 15, 13, 1, "rgba(14,10,40,0.5)"); P(g, 1, 2, 14, 10, "#5a3418"); P(g, 1, 2, 14, 8, "#8a5a2c"); P(g, 1, 2, 14, 1, "#b8844a"); P(g, 2, 3, 12, 1, "#a8723c"); t_dith(g, 2, 5, 12, 4, "#7e5226"); P(g, 2, 12, 2, 3, "#4a2a10"); P(g, 12, 12, 2, 3, "#4a2a10"); if (v % 2) { P(g, 5, 4, 3, 3, "#f0f0f0"); P(g, 7, 6, 1, 1, "#c0c0c8"); P(g, 6, 5, 1, 1, "#c84a3a"); } };
  // table_<mask> (1 n, 2 s, 4 w, 8 e = another table tile on that side): neighbouring table tiles draw as one table,
  // legs and apron only on the outside edges, a place setting on every other tile
  for (let mk4 = 1; mk4 < 16; mk4++) T["table_" + mk4] = (g, v) => {
    const n = mk4 & 1, s = mk4 & 2, w = mk4 & 4, e = mk4 & 8, x0 = w ? 0 : 1, x1 = e ? 16 : 15, y0 = n ? 0 : 2, yt = s ? 16 : 10;
    floor(g, v); if (!s) t_dith(g, x0 + 1, 15, x1 - x0 - 2, 1, "rgba(14,10,40,0.5)");
    if (!s) P(g, x0, y0, x1 - x0, 12 - y0, "#5a3418");
    P(g, x0, y0, x1 - x0, yt - y0, "#8a5a2c"); if (!n) { P(g, x0, 2, x1 - x0, 1, "#b8844a"); P(g, x0 + (w ? 0 : 1), 3, x1 - x0 - (w ? 0 : 1) - (e ? 0 : 1), 1, "#a8723c"); }
    t_dith(g, x0 + (w ? 0 : 1), n ? 1 : 5, x1 - x0 - (w ? 0 : 1) - (e ? 0 : 1), (s ? 16 : 9) - (n ? 1 : 5), "#7e5226");
    if (!w) P(g, x0, y0, 1, yt - y0, "#9a6634"); if (!e) P(g, x1 - 1, y0, 1, yt - y0, "#6e4420");
    if (!s) { if (!w) P(g, 2, 12, 2, 3, "#4a2a10"); if (!e) P(g, 12, 12, 2, 3, "#4a2a10"); }
    if (v % 2) { const py = n && s ? 6 : n ? 4 : 5; P(g, 6, py, 3, 3, "#f0f0f0"); P(g, 8, py + 2, 1, 1, "#c0c0c8"); P(g, 7, py + 1, 1, 1, "#c84a3a"); }
  };
  T.stove = (g, v) => { floor(g, v); P(g, 1, 1, 14, 14, "#2a2a2e"); P(g, 2, 2, 12, 12, "#e8e8e8"); P(g, 2, 2, 12, 1, "#ffffff"); P(g, 13, 2, 1, 12, "#b8b8c0"); P(g, 3, 3, 4, 4, "#3a3a3e"); P(g, 9, 3, 4, 4, "#3a3a3e"); P(g, 4, 4, 2, 2, "#5a5a60"); P(g, 10, 4, 2, 2, "#5a5a60"); P(g, 3, 9, 10, 4, "#c8c8cc"); P(g, 4, 10, 8, 1, "#3a3a3e"); };
  T.fridge = (g, v) => { floor(g, v); P(g, 2, 0, 12, 16, "#8a8a92"); P(g, 3, 0, 10, 15, "#f0f0f2"); P(g, 3, 0, 1, 15, "#ffffff"); P(g, 12, 0, 1, 15, "#c8c8d0"); P(g, 3, 6, 10, 1, "#8a8a92"); P(g, 11, 2, 1, 3, "#7a7a80"); P(g, 11, 8, 1, 4, "#7a7a80"); P(g, 5, 9, 2, 2, "#f05a5a"); };
  T.sink = (g, v) => { T.counter(g, v); P(g, 3, 1, 10, 4, "#8898a8"); P(g, 4, 2, 8, 2, "#c8d8e8"); P(g, 4, 2, 8, 1, "#a8b8c8"); P(g, 7, 0, 2, 2, "#8a8a90"); P(g, 7, 0, 1, 1, "#d0d0d8"); };
  T.vanity = (g, v) => { T.tilefloor(g, v); P(g, 2, 0, 12, 8, "#c8a040"); P(g, 2, 0, 12, 1, "#f0d070"); P(g, 3, 1, 10, 6, "#bfe0f0"); P(g, 4, 2, 3, 1, "#ffffff"); P(g, 5, 3, 1, 1, "#ffffff"); P(g, 1, 9, 14, 6, "#e8e8e8"); P(g, 1, 9, 14, 1, "#ffffff"); P(g, 5, 10, 6, 3, "#a8c8d8"); P(g, 1, 14, 14, 1, "#b8b8c0"); };
  T.rug = (g, v) => { floor(g, v); P(g, 0, 0, 16, 16, "#3a5a8a"); P(g, 1, 1, 14, 14, "#4a6a9a"); t_dith(g, 2, 2, 12, 12, "#4e72a6"); P(g, 3, 3, 10, 10, "#3a5a8a"); P(g, 7, 7, 2, 2, "#d8b050"); P(g, 7, 7, 1, 1, "#f8e090"); };
  T.dresser = (g, v) => { floor(g, v); P(g, 1, 2, 14, 13, "#4a2a10"); P(g, 2, 3, 12, 11, "#8a5a2c"); P(g, 2, 3, 12, 1, "#b07a42"); P(g, 2, 7, 12, 1, "#4a2a10"); P(g, 2, 10, 12, 1, "#4a2a10"); P(g, 2, 8, 12, 1, "#a06c38"); P(g, 2, 11, 12, 1, "#a06c38"); P(g, 7, 5, 2, 1, "#e8c040"); P(g, 7, 8, 2, 1, "#e8c040"); P(g, 7, 12, 2, 1, "#e8c040"); P(g, 3, 0, 3, 3, "#f0d060"); P(g, 3, 0, 1, 1, "#fff0a0"); };
  T.tub = (g, v) => { T.tilefloor(g, v); P(g, 0, 2, 16, 13, "#b8b8c0"); P(g, 1, 3, 14, 11, "#f4f4f6"); P(g, 1, 3, 14, 1, "#ffffff"); P(g, 3, 5, 10, 7, "#a8d0e8"); P(g, 3, 5, 10, 1, "#7aa8c8"); P(g, 5, 8, 3, 1, "#d8f0ff"); P(g, 12, 3, 2, 2, "#8a8a90"); };
  T.toilet = (g, v) => { T.tilefloor(g, v); P(g, 4, 0, 8, 5, "#e8e8ec"); P(g, 4, 0, 8, 1, "#ffffff"); P(g, 3, 5, 10, 8, "#c0c0c8"); P(g, 4, 6, 8, 6, "#f4f4f6"); P(g, 6, 7, 4, 3, "#a8d0e8"); t_dith(g, 4, 13, 8, 1, "rgba(14,10,40,0.4)"); };
  T.board = (g, v, f, base) => { (base || T.grass)(g, v); t_dith(g, 2, 14, 13, 1, "rgba(14,10,40,0.5)"); P(g, 3, 9, 2, 6, "#4a2a10"); P(g, 11, 9, 2, 6, "#4a2a10"); P(g, 1, 2, 14, 9, "#5a3418"); P(g, 1, 2, 14, 1, "#8a5a2c"); P(g, 2, 3, 12, 7, "#a8743c"); P(g, 3, 4, 4, 3, "#f0f0e8"); P(g, 8, 4, 4, 4, "#f0e8a0"); P(g, 4, 8, 6, 1, "#f0f0e8"); P(g, 5, 4, 1, 1, "#c83a3a"); P(g, 10, 4, 1, 1, "#3a6ac8"); };

  T.mesa = (g, v) => { T.sand(g, v); t_blob(g, 9, 14.5, 7.5, 1.6, 0.45); t_lower(g, "mesa", v); };
  T.column = (g, v) => { T.tilefloor(g, v); P(g, 4, 0, 8, 16, "#d8d0b8"); P(g, 4, 0, 2, 16, "#f0e8d0"); P(g, 9, 0, 1, 16, "#bcb49c"); P(g, 10, 0, 2, 16, "#a8a088"); P(g, 3, 0, 10, 2, "#c8c0a8"); P(g, 3, 0, 10, 1, "#e8e0c8"); P(g, 3, 14, 10, 2, "#c8c0a8"); P(g, 3, 14, 10, 1, "#e8e0c8"); for (let y = 4; y < 14; y += 3) P(g, 7, y, 2, 1, "#8a8270"); };
  T.tap = (g, v, f) => { T.tilefloor(g, v); P(g, 2, 6, 12, 9, "#6a6a72"); P(g, 2, 6, 12, 1, "#a0a0a8"); P(g, 3, 7, 10, 7, "#3a6ac8"); P(g, 3, 7, 10, 1, "#24489a"); P(g, 4 + ((f + v) % 3), 9, 3, 1, "#8ab8f0"); P(g, 6 + ((f + v + 1) % 4), 11, 2, 1, "#6a9ae0"); P(g, 7, 1, 2, 6, "#9a9aa0"); P(g, 7, 1, 1, 6, "#c8c8d0"); P(g, 5, 1, 6, 2, "#b0b0b8"); P(g, 5, 1, 6, 1, "#d8d8e0"); };
  T.posterboard = (g, v) => { floor(g, v); t_dith(g, 2, 15, 13, 1, "rgba(14,10,40,0.5)"); P(g, 1, 1, 14, 11, "#6a5030"); P(g, 2, 2, 12, 9, "#f4f0e4"); P(g, 13, 2, 1, 9, "#d8d0c0"); P(g, 3, 3, 5, 3, "#3a6ac8"); P(g, 9, 3, 4, 1, "#333"); P(g, 9, 5, 4, 1, "#333"); P(g, 3, 7, 10, 1, "#555"); P(g, 3, 9, 7, 1, "#555"); P(g, 3, 12, 2, 4, "#4a3018"); P(g, 11, 12, 2, 4, "#4a3018"); };
  T.hatch = (g) => { P(g, 2, 2, 12, 12, "#2a2a2e"); P(g, 3, 3, 10, 10, "#6a6a70"); P(g, 3, 3, 10, 1, "#9a9aa0"); for (let y = 4; y < 13; y += 3) { P(g, 3, y, 10, 1, "#4a4a50"); P(g, 3, y + 1, 10, 1, "#7a7a80"); } P(g, 7, 7, 2, 2, "#c8a040"); P(g, 7, 7, 1, 1, "#f0d070"); };
  T.rack = (g, v, f, base) => { (base || T.grass)(g, v); t_blob(g, 8.5, 15, 6, 1.4, 0.45); P(g, 3, 4, 10, 11, "#2a2e36"); P(g, 4, 5, 8, 9, "#6a7280"); P(g, 4, 5, 8, 1, "#9aa2b0"); P(g, 11, 5, 1, 9, "#4a5260"); P(g, 4, 7, 8, 1, "#3a3e46"); P(g, 4, 10, 8, 1, "#3a3e46"); P(g, 5, 8, 1, 1, (f + v) % 4 < 2 ? "#4ae06a" : "#1a5a2a"); P(g, 7, 8, 1, 1, "#f0c040"); P(g, 7, 0, 2, 5, "#8a8a92"); P(g, 7, 0, 1, 5, "#c0c0c8"); P(g, 5, 0, 6, 1, "#b0b0b8"); };
  // outdoor props on other ground: rack_snow, board_sand, ... (the engine picks the ground from the neighbours)
  for (const k of ["rack", "board"]) for (const [s, b] of [["snow", "snow"], ["walk", "sidewalk"], ["sand", "sand"], ["dirt", "dirt"], ["field", "field"]]) T[k + "_" + s] = (g, v, f) => T[k](g, v, f, T[b]);
  // trees and benches on other ground (wheat field, dirt yard, sand, pavement, snow): same pick-the-ground rule
  for (const k of ["tree", "bench"]) for (const [s, b] of [["field", "field"], ["snow", "snow"], ["walk", "sidewalk"], ["sand", "sand"], ["dirt", "dirt"]]) T[k + "_" + s] = (g, v, f) => T[k](g, v, f, T[b]);
  T.payphone = (g, v) => { T.sidewalk(g, v); t_blob(g, 8.5, 15, 5, 1.2, 0.45); P(g, 4, 1, 8, 14, "#1e3a74"); P(g, 4, 1, 1, 14, "#3a62b0"); P(g, 11, 1, 1, 14, "#142858"); P(g, 5, 2, 6, 5, "#9ac8e8"); P(g, 5, 2, 6, 1, "#5a88b0"); P(g, 6, 3, 2, 1, "#e0f4ff"); P(g, 5, 8, 6, 4, "#c8c8c8"); P(g, 6, 9, 1, 1, "#333"); P(g, 8, 9, 1, 1, "#333"); P(g, 6, 11, 1, 1, "#333"); P(g, 8, 11, 1, 1, "#333"); P(g, 4, 1, 8, 1, "#e8e8e8"); };

  // ---------- X1: new tiles (codes allocated in content/x/05_art.js) ----------
  // vending, jukebox (animated), booth, stool, radio, mailbox, crosswalk, puddle (animated), leafpile, swingset, bleachers, shiprail
  const ANIM_X = new Set(["jukebox", "puddle", "vending"]);
  T.vending = (g, v, f) => {
    T.tilefloor(g, v); t_blob(g, 8.5, 15, 6.5, 1.3, 0.45);
    P(g, 2, 0, 12, 15, "#1e1e28"); P(g, 3, 0, 10, 14, "#b8303a"); P(g, 3, 0, 10, 1, "#e85a5a"); P(g, 3, 0, 1, 14, "#d84a4a"); P(g, 12, 1, 1, 13, "#7a1a24");
    P(g, 4, 2, 6, 9, "#20202a"); for (let y = 3; y < 10; y += 2) for (let x = 5; x < 9; x += 2) P(g, x, y, 1, 1, ["#f0e060", "#60c8f0", "#f08a3a", "#8ae06a"][(x + y + v) % 4]);
    P(g, 4, 2, 6, 1, f % 8 === 3 ? "#9ab8d0" : "#c8e4f8"); P(g, 10, 3, 2, 3, "#d8d8e0"); P(g, 10, 7, 2, 1, "#2a2a30"); P(g, 4, 12, 6, 1, "#2a2a30");
  };
  T.jukebox = (g, v, f) => {
    T.wood(g, v); t_blob(g, 8.5, 15, 6.5, 1.3, 0.45);
    P(g, 3, 1, 10, 14, "#3a1e14"); P(g, 4, 0, 8, 1, "#3a1e14"); P(g, 4, 1, 8, 13, "#8a4a22"); P(g, 4, 1, 8, 1, "#c07a3a");
    const L = ["#f04a4a", "#f0c040", "#4ae06a", "#4aa0f0", "#c04af0"];
    for (let i = 0; i < 6; i++) { P(g, 4, 2 + i * 2, 1, 2, L[(i + f) % 5]); P(g, 11, 2 + i * 2, 1, 2, L[(i + f + 2) % 5]); }
    P(g, 6, 3, 4, 4, "#f4e8c0"); P(g, 6, 3, 4, 1, "#fff8e0"); P(g, 7, 5, 2, 1, "#8a5a2a"); P(g, 6, 9, 4, 3, "#2a1a14"); for (let x = 6; x < 10; x++) P(g, x, 10, 1, 1, (x + f) % 2 ? "#c8a050" : "#6a4a2a");
  };
  T.booth = (g, v) => {
    T.tilefloor(g, v); t_dith(g, 1, 14, 14, 1, "rgba(14,10,40,0.5)");
    P(g, 0, 1, 16, 7, "#5a1a20"); P(g, 0, 1, 16, 6, "#b02c34"); P(g, 0, 1, 16, 1, "#e0565a"); for (const x of [4, 8, 12]) P(g, x, 2, 1, 5, "#8a1e26");
    P(g, 0, 8, 16, 5, "#c43a3e"); P(g, 0, 8, 16, 1, "#f07070"); P(g, 0, 12, 16, 1, "#7a1a22"); P(g, 0, 13, 16, 1, "#c8c8d0");
  };
  T.stool = (g, v) => {
    T.tilefloor(g, v); t_blob(g, 8.5, 14.5, 4.5, 1.2, 0.45);
    P(g, 7, 8, 2, 6, "#a8a8b4"); P(g, 7, 8, 1, 6, "#e0e0e8"); P(g, 5, 13, 6, 1, "#8a8a94"); P(g, 5, 13, 6, 1, "#c0c0c8");
    P(g, 4, 4, 8, 4, "#7a1a22"); P(g, 4, 4, 8, 3, "#c43a3e"); P(g, 5, 4, 5, 1, "#f07070"); P(g, 3, 5, 1, 2, "#a8a8b4"); P(g, 12, 5, 1, 2, "#6a6a74");
  };
  T.radio = (g, v) => {
    T.wood(g, v); t_dith(g, 2, 15, 13, 1, "rgba(14,10,40,0.5)");
    P(g, 2, 7, 12, 8, "#5a3418"); P(g, 2, 7, 12, 1, "#8a5a2c"); P(g, 3, 12, 1, 3, "#3a200c"); P(g, 12, 12, 1, 3, "#3a200c");
    P(g, 3, 2, 10, 6, "#2a1a10"); P(g, 3, 2, 10, 5, "#a8763a"); P(g, 3, 2, 10, 1, "#d0a060"); P(g, 4, 3, 4, 3, "#3a2a1a"); for (let y = 3; y < 6; y++) P(g, 4, y, 4, 1, y % 2 ? "#5a4228" : "#2a1a10");
    P(g, 9, 3, 3, 1, "#f0e0a0"); P(g, 10, 3, 1, 1, "#c03a2a"); P(g, 9, 5, 1, 1, "#e8e0c8"); P(g, 11, 5, 1, 1, "#e8e0c8"); P(g, 12, 0, 1, 2, "#8a8a90");
  };
  T.mailbox = (g, v) => {
    T.grass(g, v); t_blob(g, 8.5, 14.5, 4, 1.2, 0.45);
    P(g, 7, 8, 2, 7, "#5a3a1e"); P(g, 7, 8, 1, 7, "#8a5a2c");
    P(g, 4, 3, 8, 5, "#1e2028"); P(g, 5, 2, 6, 1, "#1e2028"); P(g, 5, 3, 6, 4, "#5a6270"); P(g, 5, 3, 6, 1, "#9aa2b0"); P(g, 5, 2, 6, 1, "#7a8290"); P(g, 4, 4, 1, 3, "#3a4048");
    P(g, 12, 2, 1, 4, "#c8302a"); P(g, 12, 2, 2, 1, "#e85a4a");
  };
  T.crosswalk = (g, v) => { T.road(g, v); for (let x = 1; x < 16; x += 4) { P(g, x, 0, 2, 16, "#e4e4e0"); P(g, x, 0, 1, 16, "#f4f4f0"); for (let y = 0; y < 16; y++) if (hash(x, y, v + 501) < 0.12) P(g, x + (y & 1), y, 1, 1, "#9a9a98"); } };
  T.puddle = (g, v, f) => {
    T.road(g, v);
    for (let y = 3; y < 14; y++) for (let x = 1; x < 15; x++) { const d = ((x - 7.5) / 6.5) ** 2 + ((y - 8.5) / 4.6) ** 2 + (t_vnoise(x, y, 4, v, 511) - 0.5) * 0.5; if (d < 1) P(g, x, y, 1, 1, d > 0.8 ? "#3e4450" : y < 7 ? "#6a7a90" : "#4c5668"); }
    const r = f % 4; if (r < 3) { const cx = 4 + ((v * 3) % 7), cy = 7 + (v % 3); P(g, cx - r, cy, 1, 1, "#9ab0c8"); P(g, cx + r + 1, cy, 1, 1, "#9ab0c8"); P(g, cx, cy - (r ? 1 : 0), 1 + r, 1, "#8aa0b8"); }
    P(g, 5, 5, 3, 1, "#a8bcd4");
  };
  T.leafpile = (g, v) => {
    T.grass(g, v); t_blob(g, 8.5, 12.5, 7, 2.2, 0.35);
    for (let y = 4; y < 14; y++) for (let x = 1; x < 15; x++) { const d = ((x - 8) / 7) ** 2 + ((y - 10) / 5.5) ** 2; if (d > 1 || y < 4) continue; const k = Math.floor(hash(x >> 1, y, v + 521) * 4), lit = y < 8 ? 0.25 : y > 11 ? -0.2 : 0; P(g, x, y, 1, 1, t_mix(LEAFC[k][(x + y) & 1 ? 0 : 1], lit > 0 ? "#fff0c0" : "#1a1030", Math.abs(lit))); }
  };
  T.swingset = (g, v) => {
    T.grass(g, v); t_dith(g, 1, 14, 14, 1, "rgba(14,10,40,0.45)");
    P(g, 0, 1, 16, 2, "#c83a2a"); P(g, 0, 1, 16, 1, "#f06a4a"); for (const x of [1, 13]) { P(g, x, 3, 2, 12, "#c83a2a"); P(g, x, 3, 1, 12, "#f06a4a"); }
    for (const x of [5, 9]) { P(g, x, 3, 1, 7, "#8a8a90"); P(g, x + 2, 3, 1, 7, "#8a8a90"); P(g, x, 10, 3, 1, "#2a2a30"); P(g, x, 11, 3, 1, "#5a5a60"); }
    if (SNOW >= 2) { P(g, 0, 0, 16, 1, "#f4f8fe"); P(g, 5, 9, 3, 1, "#f4f8fe"); P(g, 9, 9, 3, 1, "#f4f8fe"); }
  };
  T.bleachers = (g, v) => {
    T.grass(g, v);
    for (let r = 0; r < 4; r++) { const y = 1 + r * 4; P(g, 0, y, 16, 2, "#b8bcc6"); P(g, 0, y, 16, 1, "#e4e8f0"); P(g, 0, y + 2, 16, 2, "#4a4e58"); if (SNOW >= 2) P(g, 0, y, 16, 1, "#fafcff"); }
    for (const x of [2, 13]) P(g, x, 3, 1, 13, "#6a6e78");
  };
  T.shiprail = (g, v) => {
    T.wood(g, v); t_dith(g, 0, 13, 16, 1, "rgba(14,10,40,0.45)");
    P(g, 0, 3, 16, 2, "#e8ecf0"); P(g, 0, 3, 16, 1, "#ffffff"); P(g, 0, 5, 16, 1, "#7a8290"); P(g, 0, 8, 16, 1, "#c8ccd4"); P(g, 0, 9, 16, 1, "#6a7280");
    for (const x of [1, 8]) { P(g, x, 5, 2, 8, "#d8dce4"); P(g, x, 5, 1, 8, "#ffffff"); P(g, x + 1, 5, 1, 8, "#8a92a0"); }
  };

  // ---------- X1: seasons, snow cover, holiday dressing (tile scope) ----------
  // GFX.setSeason("spring" | "summer" | "autumn" | "winter")   default "summer" = the original art, unchanged.
  // GFX.setSnowCover(0..1)  snow on outdoor ground, trees, roofs, fences; quantized to 4 levels (0, dusting, patchy, full).
  //                         Independent of season, so an autumn cold snap can snow and a winter thaw can melt.
  // GFX.setHoliday("halloween" | "christmas" | null)  christmas also bakes unlit bulb strings into styled roof eaves.
  // GFX.seasonState() -> { season, snow (0-3), holiday, key }.  All three setters just switch cache keys; no redraw cost.
  // GFX.seasonForDate(date, south) -> season by real month (meteorological; south = southern hemisphere flips it).
  // GFX.holidayForDate(date) -> "halloween" (Oct 17-31) | "christmas" (Dec 1 - Jan 6) | null.
  // GFX.isSeasonalTile(name) -> true for tiles whose look depends on season/snow (outdoor ground, trees, fences, roofs...).
  const SEASONS = ["spring", "summer", "autumn", "winter"];
  let SEASON = "summer", SNOW = 0, HOLIDAY = null, SK = "", RAW = 0;
  function rekey() { SK = SEASON === "summer" && !SNOW ? "" : SEASON[0] + SEASON[1] + SNOW + ":"; }
  GFX.setSeason = (name) => { SEASON = SEASONS.includes(name) ? name : "summer"; rekey(); };
  GFX.setSnowCover = (a) => { a = +a || 0; SNOW = a < 0.08 ? 0 : a < 0.35 ? 1 : a < 0.7 ? 2 : 3; rekey(); };
  GFX.setHoliday = (name) => { HOLIDAY = name === "halloween" || name === "christmas" ? name : null; };
  GFX.seasonState = () => ({ season: SEASON, snow: SNOW, holiday: HOLIDAY, key: SK });
  GFX.seasonForDate = (d, south) => { const m = (d || new Date()).getMonth(), s = [3, 3, 0, 0, 0, 1, 1, 1, 2, 2, 2, 3][m]; return SEASONS[south ? (s + 2) % 4 : s]; };
  GFX.holidayForDate = (d) => { d = d || new Date(); const m = d.getMonth(), day = d.getDate(); return (m === 9 && day >= 17) ? "halloween" : (m === 11 || (m === 0 && day <= 6)) ? "christmas" : null; };
  const SEASONAL = new Set(["grass", "field", "tree", "forest", "flowers", "fence", "bench", "lamp", "dirt", "road", "sidewalk", "board", "rack", "payphone", "car", "roof", "town", "city", "facility", "airport", "mountain", "leafpile", "mailbox", "swingset", "bleachers", "puddle", "crosswalk"]);
  GFX.isSeasonalTile = (n) => SEASONAL.has(n) || /_(walk|dirt|field)$/.test(n);
  GFX._sk = () => SK;
  // ---- recolour helpers (run once per cached canvas, never per frame)
  const lum = (r, g, b) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const isGreen = (r, g, b) => g > r && g > b * 1.05 && g - Math.min(r, b) > 16;
  function recolor(g, w, h, fn) {
    const im = g.getImageData(0, 0, w, h), d = im.data;
    for (let i = 0; i < d.length; i += 4) { if (!d[i + 3]) continue; const o = fn(d[i], d[i + 1], d[i + 2], (i >> 2) % w, Math.floor((i >> 2) / w), d[i + 3]); if (o) { d[i] = o[0]; d[i + 1] = o[1]; d[i + 2] = o[2]; } }
    g.putImageData(im, 0, 0);
  }
  const RGBS = new Map(); const rgbS = (c) => { let v = RGBS.get(c); if (!v) { v = t_rgbOf(c); RGBS.set(c, v); } return v; };
  const pickRamp = (R, L, lo, hi) => rgbS(R[Math.max(0, Math.min(R.length - 1, Math.round(((L - lo) / (hi - lo)) * (R.length - 1))))]);
  const greenTo = (R, lo, hi) => (r, g, b) => (isGreen(r, g, b) ? pickRamp(R, lum(r, g, b), lo, hi) : null);
  // season ramps, dark -> light
  const RAMP = {
    spring: ["#24622c", "#348036", "#469a3e", "#5cb048", "#80c858", "#b4e07a"],
    autumn: ["#3a3a1e", "#545024", "#6c6a2c", "#868234", "#a49a44", "#c4b460"],
    winter: ["#5c5238", "#706648", "#857a58", "#9a8e68", "#b0a47e", "#c8bc98"],
    fieldA: ["#6a5228", "#8a6c34", "#a8884a", "#c4a460", "#d8bc78", "#ecd8a0"],
    fieldW: ["#5a4c3a", "#6e5e48", "#827058", "#968468", "#aa9a80", "#c4b8a0"],
    leafSp: ["#1e4a22", "#2e6a2a", "#468a34", "#64a83e", "#8cc452", "#c0e070"],
    pink: ["#5a2a40", "#8a4060", "#c06a8a", "#e094b0", "#f4c0d4", "#fff0f6"],
    blush: ["#5a4050", "#8a6a7a", "#c8a8b8", "#e8d0dc", "#f8e8f0", "#ffffff"],
    orange: ["#4a1a0e", "#7a2e12", "#a8461a", "#d06a22", "#e8922e", "#f6c050"],
    red: ["#3a0e14", "#661a1c", "#922a22", "#b8402a", "#d86434", "#f09a50"],
    yellow: ["#4a3410", "#7a5a14", "#a8821c", "#ccaa2a", "#e6ca46", "#f6e27a"],
    russet: ["#2e2414", "#4a3a1a", "#6a5424", "#8a6c30", "#a8883e", "#c8a858"],
    twig: ["#2a2026", "#3a2c30", "#4c3a3a", "#5e4a44", "#76604e", "#8e7a62"],
  };
  const SNOWT = ["#b8c8e2", "#cad8ee", "#dce6f6", "#eef3fb", "#fafcff"];
  const LEAFC = [["#e07a24", "#9a4614"], ["#c8402a", "#7a2018"], ["#e8b82e", "#9a7414"], ["#a86a2a", "#5e3a16"]];
  // smooth snow patches: same lattice as the terrain noise, so patches run across tile seams
  function snowOver(g, v, s, lvl, opt) {
    if (!lvl) return; opt = opt || {};
    const thr = [0, 0.34, 0.62, 9][lvl], T = opt.tones || SNOWT;
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const n = t_vnoise(x, y, 8, v, s) * 0.7 + t_vnoise(x, y, 4, v, s + 9) * 0.3;
      if (n + (t_bay(x, y) - 0.5) * 0.16 > thr) continue;
      const m = t_vnoise(x, y, 4, v, s + 23) + (t_bay(x, y) - 0.5) * 0.3 - (opt.slope ? opt.slope(x, y) : 0);
      P(g, x, y, 1, 1, T[Math.max(0, Math.min(T.length - 1, Math.round(1 + m * (T.length - 2))))]);
    }
  }
  function leaves(g, v, n, s) { for (let i = 0; i < n; i++) { const x = Math.floor(hash(i, v, s) * 15), y = Math.floor(hash(i, v, s + 1) * 15), [c, d] = LEAFC[Math.floor(hash(i, v, s + 2) * 4)]; P(g, x, y, 1, 1, c); P(g, x + (i & 1), y + 1 - (i & 1), 1, 1, d); } }
  function sprinkle(g, v, n, s, cols) { for (let i = 0; i < n; i++) P(g, Math.floor(hash(i, v, s) * 16), Math.floor(hash(i, v, s + 1) * 16), 1, 1, cols[i % cols.length]); }
  function frostOver(g, w, h, d) { recolor(g, w, h, (r, gg, b, x, y) => (lum(r, gg, b) > 0.3 && t_bay(x, y) < d ? t_rgbOf(t_mix(t_hexOf([r, gg, b]), "#dfe8f4", 0.55)) : null)); }
  const T0 = Object.assign({}, T);
  const SEAS = {};
  SEAS.grass = (g, v) => {
    if (SNOW === 3) { T0.snow(g, v); if (v % 3 !== 0) for (let i = 0; i < 2; i++) { const x = 2 + Math.floor(hash(i, v, 301) * 12), y = 3 + Math.floor(hash(i, v, 302) * 11); P(g, x, y, 1, 2, "#8a7a4a"); P(g, x + 1, y + 1, 1, 1, "#6a5a34"); } return; }
    T0.grass(g, v);
    if (SEASON === "spring") { recolor(g, 16, 16, greenTo(RAMP.spring, 0.24, 0.72)); sprinkle(g, v, v % 3 === 0 ? 3 : 1, 311, ["#f8f8f0", "#f6e05a", "#f8f8f0"]); }
    else if (SEASON === "autumn") { recolor(g, 16, 16, greenTo(RAMP.autumn, 0.24, 0.72)); leaves(g, v, 2 + (v % 3), 321); }
    else if (SEASON === "winter") { recolor(g, 16, 16, greenTo(RAMP.winter, 0.24, 0.72)); frostOver(g, 16, 16, 0.08); }
    snowOver(g, v, 11, SNOW);
  };
  SEAS.field = (g, v) => {
    if (SNOW === 3) { T0.snow(g, v); for (let i = 0; i < 3; i++) { const x = 1 + Math.floor(hash(i, v, 331) * 14), y = 2 + Math.floor(hash(i, v, 332) * 12); P(g, x, y, 1, 2, "#a08a5a"); P(g, x, y + 1, 1, 1, "#6e5a36"); } return; }
    T0.field(g, v);
    const R = SEASON === "autumn" ? RAMP.fieldA : SEASON === "winter" ? RAMP.fieldW : SEASON === "spring" ? RAMP.spring : null;
    if (R) recolor(g, 16, 16, (r, gg, b) => (gg > b * 1.1 ? pickRamp(R, lum(r, gg, b), 0.3, 0.8) : null));
    if (SEASON === "winter") frostOver(g, 16, 16, 0.18);
    snowOver(g, v, 13, SNOW);
  };
  SEAS.flowers = (g, v) => {
    if (SEASON === "spring" || SEASON === "summer") { if (SNOW >= 2) { T.grass(g, v); return; } RAW++; try { T0.flowers(g, v); } finally { RAW--; } recolorAs(g, v); snowOver(g, v, 11, SNOW); return; }
    T.grass(g, v); if (SNOW >= 2) { sprinkle(g, v, 3, 341, ["#7a6a44"]); return; }
    for (let i = 0; i < 4; i++) {
      const x = Math.floor(hash(i, v, 3) * 12) + 2, y = Math.floor(hash(i, v, 4) * 11) + 2;
      if (SEASON === "autumn") { const [m, d] = [["#e08a2a", "#9a4a14"], ["#e8c040", "#9a7a14"], ["#a03040", "#5a1424"], ["#e08a2a", "#9a4a14"]][(i + v) % 4]; P(g, x, y + 2, 1, 2, "#4a5a24"); P(g, x - 1, y, 3, 2, m); P(g, x, y - 1, 1, 1, m); P(g, x + 1, y + 1, 1, 1, d); P(g, x - 1, y - 1, 1, 1, t_mix(m, "#fff0c0", 0.4)); }
      else { P(g, x, y, 1, 4, "#6a5a3a"); P(g, x - 1, y, 1, 1, "#5a4a30"); P(g, x + 1, y + 1, 1, 1, "#7a6a48"); }
    }
  };
  function recolorAs(g, v) { if (SEASON === "spring") recolor(g, 16, 16, greenTo(RAMP.spring, 0.24, 0.72)); }
  SEAS.dirt = (g, v) => {
    T0.dirt(g, v);
    if (SEASON === "spring") { recolor(g, 16, 16, (r, gg, b) => t_rgbOf(t_mix(t_hexOf([r, gg, b]), "#3a2414", 0.38))); if (v % 3 === 0) for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (t_vnoise(x, y, 8, v, 401) < 0.22) P(g, x, y, 1, 1, t_bay(x, y) < 0.25 ? "#9ab0c8" : "#4a5462"); }
    else if (SEASON === "autumn") leaves(g, v, 1 + (v % 2), 411);
    else if (SEASON === "winter") { recolor(g, 16, 16, (r, gg, b) => t_rgbOf(t_mix(t_hexOf([r, gg, b]), "#6a6470", 0.3))); frostOver(g, 16, 16, 0.12); }
    // packed snow on a path stays tan-grey so trails still read against white fields
    snowOver(g, v, 91, SNOW, { tones: ["#a89c90", "#bab0a6", "#ccc4bc", "#ded8d2", "#ece8e4"] });
  };
  SEAS.road = (g, v) => {
    T0.road(g, v);
    if (SEASON === "autumn" && v % 3 === 0) leaves(g, v, 1, 421);
    // slush: salt-and-pepper specks, never a pattern (roads have to stay the darkest, plainest thing in the snow)
    if (SNOW) { const k = [0, 0.03, 0.06, 0.1][SNOW]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const h = hash(x, y, v * 7 + 431); if (h < k) P(g, x, y, 1, 1, h < k * 0.5 ? "#c4c8d0" : "#8a8e98"); } }
  };
  SEAS.sidewalk = (g, v) => {
    T0.sidewalk(g, v);
    if (SEASON === "autumn" && v % 2 === 0) leaves(g, v, 1, 441);
    if (SEASON === "winter" && !SNOW) sprinkle(g, v, 3, 445, ["#dfe6ee"]);
    if (SNOW) { const k = [0, 0.04, 0.08, 0.14][SNOW]; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const h = hash(x, y, v * 5 + 451); if (h < k) P(g, x, y, 1, 1, h < k * 0.6 ? "#f2f6fb" : "#d4dce6"); } }
  };
  SEAS.forest = (g, v) => {
    T0.forest(g, v);
    if (SEASON === "spring") recolor(g, 16, 16, greenTo(RAMP.leafSp, 0.1, 0.5));
    else if (SEASON === "autumn") { const RS = [RAMP.orange, RAMP.red, RAMP.yellow, RAMP.russet]; recolor(g, 16, 16, (r, gg, b, x, y) => (isGreen(r, gg, b) ? pickRamp(RS[Math.floor(hash(x >> 3, y >> 3, v + 461) * 4)], lum(r, gg, b), 0.1, 0.48) : null)); }
    else if (SEASON === "winter") recolor(g, 16, 16, greenTo(RAMP.twig, 0.1, 0.5));
    if (SNOW) recolor(g, 16, 16, (r, gg, b, x, y) => { const L = lum(r, gg, b); return L > [1, 0.42, 0.32, 0.24][SNOW] - (t_bay(x, y) - 0.5) * 0.08 ? rgbS(SNOWT[Math.min(4, 2 + Math.round((L - 0.2) * 6))]) : null; });
  };
  SEAS.fence = (g, v) => { T0.fence(g, v); if (SNOW) { const c = SNOW > 1 ? "#f4f8fe" : "#dce6f2"; for (const y of [5, 9]) for (let x = 0; x < 16; x++) if (SNOW > 1 || t_bay(x, y) < 0.5) P(g, x, y - (SNOW === 3 ? 1 : 0), 1, 1, c); for (const x of [2, 11]) P(g, x, 2, 3, 1, c); } };
  SEAS.bench = (g, v, f, b) => { T0.bench(g, v, f, b); if (SNOW >= 2) { P(g, 1, 5, 14, 1, "#f4f8fe"); P(g, 1, 8, 14, 1, "#eef3fb"); if (SNOW === 3) P(g, 1, 4, 14, 1, "#dce6f6"); } };
  SEAS.car = (g, v) => { T0.car(g, v); if (SNOW >= 2) { P(g, 4, 6, 8, 5, "#eef3fb"); P(g, 4, 6, 8, 1, "#fafcff"); P(g, 11, 7, 1, 4, "#cad8ee"); if (SNOW === 3) { P(g, 4, 3, 8, 2, "#eef3fb"); P(g, 4, 11, 8, 1, "#dce6f6"); } } };
  SEAS.roof = (g, v) => { T0.roof(g, v); roofSnow(g, { bottom: false }); };
  function roofSnow(g, pos) {
    if (SNOW) {
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        const band = y & 3; if ((pos.bottom && y >= 12) || (pos.right && x === 15) || (pos.left && x === 0)) continue;
        const on = SNOW === 3 ? true : SNOW === 2 ? band < 2 || (band === 2 && t_bay(x, y) < 0.5) : band === 0 && t_bay(x, y) < 0.6;
        if (on) P(g, x, y, 1, 1, SNOW === 3 ? (band === 3 ? (t_bay(x, y) < 0.5 ? "#d4deec" : "#e6edf7") : band === 0 ? "#fafcff" : "#eef3fb") : band === 0 ? "#fafcff" : band === 1 ? "#eaf0fa" : "#cad8ee");
      }
      if (pos.bottom) { P(g, 0, 11, 16, 1, "#f4f8fe"); if (SNOW >= 2) for (let x = 1; x < 16; x += 3) { P(g, x, 12, 1, 1 + ((x * 7) % 3 === 0 ? 2 : 1), "#c8e0f4"); P(g, x, 12, 1, 1, "#ffffff"); } }
    } else if (SEASON === "winter") { for (let y = 0; y < 16; y += 4) for (let x = 0; x < 16; x++) if (t_bay(x, y) < 0.3) P(g, x, y, 1, 1, "#d8e2ee"); }
    else if (SEASON === "autumn" && !pos.bottom) leaves(g, 0, 1, 471);
  }
  GFX._roofSnow = roofSnow;
  // christmas: a sagging wire of coloured bulbs along an eave (bottom roof tile rows 12-14); f = twinkle frame, lit = night
  const BULB = ["#e8382e", "#3ac85a", "#3a7ae8", "#f0c030", "#f07a2a"];
  function bulbs(g, f, lit) {
    for (let x = 0; x < 16; x++) { const sag = [0, 0, 1, 1, 1, 1, 0, 0][x & 7]; P(g, x, 12 + sag, 1, 1, "#1e2a1e"); }
    for (let x = 1; x < 16; x += 4) {
      const sag = [0, 0, 1, 1, 1, 1, 0, 0][x & 7], c = BULB[((x >> 2) + 0) % 5], on = !lit || ((x >> 2) + f) % 4 !== 0;
      P(g, x, 13 + sag, 1, 2, lit ? (on ? t_mix(c, "#ffffff", 0.35) : t_mix(c, "#000000", 0.35)) : t_mix(c, "#202020", 0.15)); if (lit && on) P(g, x, 13 + sag, 1, 1, "#ffffff");
    }
  }
  GFX._bulbs = bulbs;
  GFX._holiday = () => HOLIDAY;
  for (const n of ["grass", "field", "flowers", "dirt", "road", "sidewalk", "forest", "fence", "bench", "car", "roof"]) T[n] = (g, v, f, b) => (SK && !RAW ? SEAS[n](g, v, f, b) : T0[n](g, v, f, b));
  // seasonal tall trees (16x24): spring blossom/fresh, autumn colour, winter bare; snow settles on top edges
  function bareTree(g, v) {
    P(g, 6, 15, 4, 7, "#4a3a34"); P(g, 6, 15, 1, 7, "#7a6458"); P(g, 9, 15, 1, 7, "#2e2224"); P(g, 5, 21, 6, 1, "#3a2c28");
    const rnd = seeded(v * 97 + 13), col = ["#2e2224", "#4a3a34", "#6a5650"];
    const limb = (x, y, dx, len, w) => { for (let i = 0; i < len; i++) { const px = Math.round(x + dx * i), py = Math.round(y - i); if (py < 0) break; P(g, px, py, w, 1, col[1]); P(g, px, py, 1, 1, col[2]); if (w > 1) P(g, px + w - 1, py, 1, 1, col[0]); if (i > 1 && rnd() < 0.35) { const s = rnd() < 0.5 ? -1 : 1; for (let k = 1; k < 3; k++) if (py - k >= 0) P(g, px + s * k, py - k, 1, 1, col[k === 1 ? 1 : 0]); } } };
    limb(7, 15, -0.45, 12, 2); limb(8, 15, 0.45, 12, 2); limb(7.5, 14, -0.05, 13, 1); limb(6, 12, -0.9, 5, 1); limb(9, 11, 0.9, 5, 1);
    for (let y = 1; y < 14; y++) for (let x = 0; x < 16; x++) if (((x - 8) / 7.5) ** 2 + ((y - 8) / 7) ** 2 < 1 && t_bay(x, y) < 0.07 && hash(x, y, v + 481) < 0.5) P(g, x, y, 1, 1, "#4a3c40");
  }
  function snowTops(g, w, h, lvl) {
    if (!lvl) return; const im = g.getImageData(0, 0, w, h), d = im.data, a = (x, y) => y >= 0 && d[(y * w + x) * 4 + 3] > 0;
    const add = [];
    for (let y = 0; y < h - 7; y++) for (let x = 0; x < w; x++) if (a(x, y) && !a(x, y - 1) && (lvl > 1 || t_bay(x, y) < 0.5)) add.push(x, y);
    for (let i = 0; i < add.length; i += 2) { P(g, add[i], add[i + 1], 1, 1, "#f4f8fe"); if (lvl === 3 && add[i + 1] + 1 < h - 8) P(g, add[i], add[i + 1] + 1, 1, 1, "#cad8ee"); }
  }
  function seasonTall(g, name, v) {
    if (name === "tree") {
      if (SEASON === "winter") bareTree(g, v); else {
        tallTree(g, v);
        const R = SEASON === "spring" ? (v % 4 === 0 ? RAMP.pink : v % 4 === 1 ? RAMP.blush : RAMP.leafSp) : SEASON === "autumn" ? [RAMP.orange, RAMP.red, RAMP.yellow, RAMP.russet][v % 4] : null;
        if (R) recolor(g, 16, 24, greenTo(R, 0.12, 0.62));
      }
      snowTops(g, 16, 24, SNOW);
    } else if (name === "lamp") { tallLamp(g); if (SNOW) { P(g, 4, 0, 8, 1, "#f4f8fe"); P(g, 5, 0, 6, 1, "#fafcff"); if (SNOW > 1) P(g, 4, 1, 1, 1, "#dce6f6"); } }
    else tallRock(g, name, v);
  }
  // seasonal terrain colours for the dithered edges between ground types
  const EDGE = { spring: { grass: "#469a3e", flowers: "#469a3e", field: "#5cb048", forest: "#2e6a2a" }, autumn: { grass: "#6c6a2c", flowers: "#6c6a2c", field: "#a8884a", forest: "#7a2e12" }, winter: { grass: "#5c5840", flowers: "#5c5840", field: "#827058", forest: "#3a2c30", dirt: "#8a7464" } };
  GFX.seasonTerrain = (n) => { if (!SK) return null; if (SNOW === 3 && /^(grass|flowers|field|dirt)$/.test(n)) return n === "dirt" ? "#ccc4bc" : "#eaf0fa"; return (EDGE[SEASON] && EDGE[SEASON][n]) || null; };
  // summer nights: fireflies over grass (draw with "lighter"); 8 frames, positions per tile variant
  GFX.fireflies = function (v, f) {
    const key = "ff:" + (v & 7) + ":" + (f & 7); let c = cache.get(key); if (c) return c; c = mk(16, 16); const g = c.getContext("2d");
    for (let i = 0; i < 2; i++) { const ph = (f + i * 3 + v) & 7; if (ph > 4) continue; const x = 2 + Math.floor(hash(i, v, 491) * 12) + (ph >> 1), y = 2 + Math.floor(hash(i, v, 492) * 10) - (ph >> 2); const a = [0.5, 1, 0.8, 0.5, 0.25][ph]; P(g, x, y, 1, 1, `rgba(220,255,120,${a})`); P(g, x - 1, y, 1, 1, `rgba(160,220,80,${a * 0.35})`); P(g, x + 1, y, 1, 1, `rgba(160,220,80,${a * 0.35})`); P(g, x, y - 1, 1, 1, `rgba(160,220,80,${a * 0.35})`); P(g, x, y + 1, 1, 1, `rgba(160,220,80,${a * 0.35})`); }
    cache.set(key, c); return c;
  };
  GFX.tileCanvas = function (name, v, f, base) {
    const anim = name === "water" || name === "console" || name === "boundary" || name === "port" || name === "tv" || name.startsWith("rack") || name === "tap" || ANIM_X.has(name);
    const key = SK + name + (base ? "@" + base : "") + ":" + (v % 8) + ":" + (anim ? f % 8 : 0);
    let c = cache.get(key);
    if (!c) { c = mk(16, 16); const g = c.getContext("2d"); FB = base || null; try { (T[name] || T.void)(g, v % 8, anim ? f % 8 : 0); } finally { FB = null; } cache.set(key, c); }
    return c;
  };

  // ---------- end tiles (16-bit pass) ----------
  (function () { // actor art (characters + creatures): own scope, shares mk/cache/seeded/strSeed
  // ---------- colour ramps + pixel buffer (16-bit pass: 4-tone shading, selective outlines) ----------
  const RGBC = new Map();
  function rgb(c) {
    let v = RGBC.get(c); if (v) return v;
    let h = String(c || "#000").replace("#", ""); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h.slice(0, 6), 16) || 0; v = [(n >> 16) & 255, (n >> 8) & 255, n & 255, 255]; RGBC.set(c, v); return v;
  }
  const mixc = (a, b, t) => [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t), 255];
  const RAMPC = new Map();
  // hi/lt lean warm, sh/dk lean cool purple (hue-shifted shading); ol = outline on the shadow side, oll = softer outline on the lit side
  function ramp(c) {
    let R = RAMPC.get(c); if (R) return R; const b = rgb(c);
    R = { hi: mixc(b, [255, 246, 222], 0.36), lt: mixc(b, [255, 240, 214], 0.15), b, sh: mixc(b, [44, 26, 76], 0.34), dk: mixc(b, [26, 14, 44], 0.6), ol: mixc(b, [12, 8, 22], 0.8) };
    R.oll = mixc(R.ol, R.dk, 0.5); RAMPC.set(c, R); return R;
  }
  GFX.aRamp = ramp; GFX.aRgb = rgb; GFX.aMix = mixc; GFX.ABuf = Buf; // actor-art helpers (characters, creatures, portraits)
  function Buf(w, h) { this.w = w; this.h = h; this.c = new Array(w * h).fill(null); this.o = new Array(w * h).fill(null); }
  Buf.prototype.p = function (x, y, w, h, R, t) { const col = R[t || "b"]; for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (i >= 0 && j >= 0 && i < this.w && j < this.h) { this.c[j * this.w + i] = col; this.o[j * this.w + i] = R; } };
  Buf.prototype.raw = function (x, y, col, R) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) { this.c[y * this.w + x] = col; this.o[y * this.w + x] = R || null; } };
  Buf.prototype.has = function (x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h && !!this.o[y * this.w + x]; };
  // selective outline: every empty pixel touching the shape takes the dark of what it touches (softer on the lit top-left side)
  Buf.prototype.outline = function () {
    const { w, h, o } = this, add = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (o[y * w + x]) continue; let R = null, lit = false;
      if (x + 1 < w && o[y * w + x + 1]) { R = o[y * w + x + 1]; lit = true; } else if (y + 1 < h && o[(y + 1) * w + x]) { R = o[(y + 1) * w + x]; lit = true; }
      else if (x > 0 && o[y * w + x - 1]) R = o[y * w + x - 1]; else if (y > 0 && o[(y - 1) * w + x]) R = o[(y - 1) * w + x];
      if (R) add.push(y * w + x, lit ? R.oll : R.ol);
    }
    for (let i = 0; i < add.length; i += 2) this.c[add[i]] = add[i + 1];
  };
  Buf.prototype.render = function (g, flip) {
    const { w, h, c } = this, img = g.createImageData(w, h), d = img.data;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = c[y * w + x]; if (!v) continue; const k = (y * w + (flip ? w - 1 - x : x)) * 4; d[k] = v[0]; d[k + 1] = v[1]; d[k + 2] = v[2]; d[k + 3] = v[3]; }
    g.putImageData(img, 0, 0);
  };

  // ---------- characters (16x24: head + body like 16-bit RPG sprites; drawn overlapping the tile above) ----------
  const charCache = new WeakMap(), NOLOOK = {};
  const SHOE = "#3a2c30", WHITE = "#eef0f4", GOLD = "#d8b040", EYE = [30, 18, 34, 255];
  // O (optional, poses only): { legs, bodyDy, arms, over, headDy, eyeDx, eyeDy, eyesClosed, after } -- see GFX.poseCanvas.
  // Without O the output is byte-identical to the original sprites.
  function drawChar(B, L, dir, f, O) {
    const st = L.style || "short", sm = L.small ? 2 : 0, hy = sm;
    const S = ramp(L.skin || "#f0c8a0"), H = ramp(L.hair || "#4a3020"), Sh = ramp(L.shirt || "#3a5a8a"), Pn = ramp(L.pants || "#2a2a3a");
    const shoe = ramp(SHOE), wh = ramp(WHITE), gold = ramp(GOLD);
    const parka = st === "parka", nun = st === "nun", robe = st === "robe" || nun, coat = st === "coat", hood = st === "hood";
    const hoodR = parka ? ramp("#d24a2a") : nun ? ramp("#22222c") : Sh;
    const capR = ramp(L.shirt === "#556b2f" ? "#8a2a2a" : "#2a3a6a");
    const side = dir === "left" || dir === "right", back = dir === "up";
    const step = f === 1 ? 1 : f === 3 ? -1 : 0;
    const tT = 14 + sm, hipY = 19;
    const K = O || L.acc ? { S, H, Sh, Pn, shoe, wh, gold, tT, hipY, hy, sm, puffy: parka ? 1 : 0, robe, coat, parka, st, side, back, step, L } : null;
    // no baked-in shadow: the field draws foot shadows itself and battles draw their own
    if (!side) {
      // ---- legs
      if (!robe && O && O.legs) O.legs(B, K);
      else if (!robe) {
        const lu = step === 1 ? 1 : 0, ru = step === -1 ? 1 : 0;
        B.p(4, hipY, 8, 1, Pn, "b"); B.p(4, hipY, 2, 1, Pn, "lt"); B.p(10, hipY, 2, 1, Pn, "sh");
        B.p(5, 20 - lu, 2, 2, Pn, "b"); B.p(5, 20 - lu, 1, 2, Pn, "lt"); B.p(9, 20 - ru, 2, 2, Pn, "sh"); B.p(7, 20, 2, 1, Pn, "dk");
        B.p(4, 22 - lu, 3, 1, shoe, "b"); B.p(4, 22 - lu, 1, 1, shoe, "hi"); B.p(9, 22 - ru, 3, 1, shoe, "sh");
      }
      // ---- torso + arms
      if (O) B.dy = O.bodyDy || 0;
      const puffy = parka ? 1 : 0;
      if (robe) {
        B.p(4, tT, 8, 22 - tT, Sh, "b"); B.p(3, 19, 10, 3, Sh, "b"); B.p(4, tT, 1, 22 - tT, Sh, "lt"); B.p(10, tT, 2, 22 - tT, Sh, "sh");
        B.p(3, 19, 1, 3, Sh, "lt"); B.p(12, 19, 1, 3, Sh, "dk"); B.p(7, tT + 3, 1, 22 - tT - 3, Sh, "sh"); B.p(3, 22, 10, 1, Sh, "dk");
      } else {
        const bot = coat ? 21 : hipY;
        B.p(4, tT, 8, bot - tT, Sh, "b"); B.p(5, tT, 2, bot - tT, Sh, "lt"); B.p(10, tT, 2, bot - tT, Sh, "sh"); B.p(5, tT, 5, 1, Sh, "hi");
        if (coat) { B.p(7, tT, 2, 4, wh, "sh"); B.p(6, tT, 1, 4, Sh, "dk"); B.p(9, tT, 1, 4, Sh, "dk"); B.p(7, tT + 4, 1, bot - tT - 4, Sh, "sh"); B.p(4, bot - 1, 8, 1, Sh, "sh"); }
        if (parka) { B.p(4, hipY - 1, 8, 1, wh, "lt"); B.p(4, tT + 2, 8, 1, Sh, "sh"); }
        if (st === "uniform") { B.p(4, tT + 3, 8, 1, gold, "b"); B.p(9, tT + 1, 1, 1, gold, "hi"); B.p(4, tT, 1, 1, gold, "lt"); B.p(11, tT, 1, 1, gold, "sh"); }
        if (!back && !coat && !parka) { B.p(6, tT, 4, 1, Sh, "hi"); B.p(7, tT, 2, 1, S, "sh"); }
      }
      if (robe && !back) { B.p(7, tT, 2, 1, wh, "b"); }
      // arms (opposite arm swings with the step)
      if (O && O.arms) O.arms(B, K); else {
      const la = step === -1 ? 1 : 0, ra = step === 1 ? 1 : 0;
      B.p(3 - puffy, tT + 1, 1 + puffy, 4 + la, Sh, "lt"); B.p(4, tT + 1, 1, 4 + la, Sh, "b"); B.p(5, tT + 2, 1, 2, Sh, "sh");
      B.p(11, tT + 1, 1, 4 + ra, Sh, "sh"); B.p(12, tT + 1, 1 + puffy, 4 + ra, Sh, "dk"); B.p(10, tT + 2, 1, 2, Sh, "dk");
      B.p(3, tT + 5 + la, 2, 1, S, "b"); B.p(11, tT + 5 + ra, 2, 1, S, "sh"); }
      // neck
      B.p(6, 13 + hy, 4, 1, S, "sh");
      if (K && L.acc) ACC(B, K, "body");
      if (O) { if (O.over) O.over(B, K); B.dy = (O.bodyDy || 0) + (O.headDy || 0); }
      const ex = O ? O.eyeDx | 0 : 0, ey = O ? O.eyeDy | 0 : 0, shut = !!(O && O.eyesClosed);
      // ---- head
      if (!back) {
        B.p(4, 6 + hy, 8, 6, S, "b"); B.p(5, 12 + hy, 6, 1, S, "b"); B.p(9, 12 + hy, 2, 1, S, "sh"); B.p(10, 7 + hy, 2, 5, S, "sh"); B.p(5, 7 + hy, 2, 2, S, "lt");
        B.p(3, 8 + hy, 1, 2, S, "sh"); B.p(12, 8 + hy, 1, 2, S, "dk");
        if (!shut) { B.raw(6 + ex, 8 + hy + ey, EYE, S); B.raw(9 + ex, 8 + hy + ey, EYE, S); }
        B.raw(6 + ex, 9 + hy + ey, EYE, S); B.raw(9 + ex, 9 + hy + ey, EYE, S);
        B.raw(5, 10 + hy, mixc(S.b, [232, 110, 110], 0.28), S); B.raw(10, 10 + hy, mixc(S.sh, [232, 110, 110], 0.22), S);
        B.p(7, 11 + hy, 2, 1, S, "sh");
      } else { B.p(4, 6 + hy, 8, 6, H, "b"); B.p(5, 12 + hy, 6, 1, H, "sh"); }
      // hair / headwear
      const crown = (R) => { B.p(5, 2 + hy, 6, 1, R, "b"); B.p(4, 3 + hy, 8, 1, R, "b"); B.p(3, 4 + hy, 10, 2, R, "b"); B.p(6, 2 + hy, 2, 1, R, "hi"); B.p(5, 3 + hy, 3, 1, R, "hi"); B.p(4, 4 + hy, 2, 1, R, "lt"); B.p(10, 3 + hy, 2, 1, R, "sh"); B.p(10, 4 + hy, 3, 2, R, "sh"); };
      if (st === "bald") {
        B.p(5, 3 + hy, 6, 1, S, "lt"); B.p(4, 4 + hy, 8, 2, S, "b"); B.p(5, 4 + hy, 2, 1, S, "hi"); B.p(10, 4 + hy, 2, 2, S, "sh");
        B.p(3, 6 + hy, 1, 4, H, "b"); B.p(12, 6 + hy, 1, 4, H, "sh"); if (back) { B.p(4, 6 + hy, 8, 6, S, "b"); B.p(9, 6 + hy, 3, 6, S, "sh"); B.p(4, 9 + hy, 8, 2, H, "b"); B.p(9, 9 + hy, 3, 2, H, "sh"); }
      } else if (hood || parka || nun) {
        const R = hoodR;
        B.p(5, 2 + hy, 6, 1, R, "b"); B.p(4, 3 + hy, 8, 1, R, "b"); B.p(3, 4 + hy, 10, 2, R, "b"); B.p(5, 2 + hy, 2, 1, R, "hi"); B.p(4, 3 + hy, 3, 1, R, "lt"); B.p(10, 3 + hy, 2, 3, R, "sh");
        B.p(3, 6 + hy, 1, nun ? 10 : 7, R, "b"); B.p(12, 6 + hy, 1, nun ? 10 : 7, R, "sh"); B.p(2, 7 + hy, 1, nun ? 9 : 5, R, "lt"); B.p(13, 7 + hy, 1, nun ? 9 : 5, R, "dk");
        if (back) { B.p(4, 6 + hy, 8, 7, R, "b"); B.p(9, 6 + hy, 3, 7, R, "sh"); B.p(7, 8 + hy, 1, 4, R, "sh"); }
        else if (parka) { B.p(4, 5 + hy, 8, 1, wh, "b"); B.p(4, 6 + hy, 1, 6, wh, "lt"); B.p(11, 6 + hy, 1, 6, wh, "sh"); B.p(5, 12 + hy, 6, 1, wh, "sh"); B.p(5, 6 + hy, 6, 1, H, "b"); }
        else if (nun) { B.p(4, 5 + hy, 8, 1, wh, "b"); B.p(4, 6 + hy, 1, 6, wh, "lt"); B.p(11, 6 + hy, 1, 6, wh, "sh"); B.p(5, 12 + hy, 6, 2, wh, "lt"); }
        else { B.p(5, 6 + hy, 6, 1, H, "b"); B.p(4, 6 + hy, 1, 5, R, "sh"); B.p(11, 6 + hy, 1, 5, R, "dk"); }
      } else {
        if (st === "cap") { B.p(4, 2 + hy, 8, 1, capR, "b"); B.p(3, 3 + hy, 10, 3, capR, "b"); B.p(5, 2 + hy, 3, 1, capR, "hi"); B.p(4, 3 + hy, 3, 1, capR, "lt"); B.p(10, 3 + hy, 3, 3, capR, "sh"); B.p(7, 4 + hy, 2, 1, wh, "b");
          if (!back) { B.p(2, 6 + hy, 12, 1, capR, "dk"); B.p(3, 6 + hy, 4, 1, capR, "sh"); } else B.p(3, 6 + hy, 10, 1, capR, "sh"); }
        else crown(H);
        if (!back) {
          if (st !== "cap") { B.p(3, 6 + hy, 3, 1, H, "b"); B.p(8, 6 + hy, 2, 1, H, "b"); B.p(11, 6 + hy, 2, 1, H, "sh"); B.p(4, 7 + hy, 1, 1, H, "b"); B.p(6, 6 + hy, 2, 1, S, "sh"); B.p(10, 6 + hy, 1, 1, S, "sh"); }
          B.p(3, 7 + hy, 1, 2, H, "b"); B.p(12, 7 + hy, 1, 2, H, "sh");
        }
        if (st === "long") { B.p(2, 5 + hy, 2, back ? 10 : 9, H, "b"); B.p(2, 5 + hy, 1, 9, H, "lt"); B.p(12, 5 + hy, 2, back ? 10 : 9, H, "sh"); B.p(13, 6 + hy, 1, 8, H, "dk"); if (back) { B.p(4, 12 + hy, 8, 4, H, "b"); B.p(9, 12 + hy, 3, 4, H, "sh"); B.p(4, 16 + hy, 8, 1, H, "dk"); } }
        if (st === "bun") { B.p(6, 0 + hy, 4, 2, H, "b"); B.p(7, 0 + hy, 2, 1, H, "hi"); B.p(9, 1 + hy, 1, 1, H, "sh"); }
        if (back) { B.p(4, 6 + hy, 8, 6, H, "b"); B.p(4, 6 + hy, 2, 5, H, "lt"); B.p(9, 6 + hy, 3, 6, H, "sh"); B.p(6, 7 + hy, 1, 4, H, "sh"); B.p(3, 6 + hy, 1, 4, H, "b"); B.p(12, 6 + hy, 1, 4, H, "sh"); }
        if (st === "beard" && !back) { B.p(4, 10 + hy, 8, 2, H, "b"); B.p(5, 12 + hy, 6, 1, H, "b"); B.p(9, 10 + hy, 3, 3, H, "sh"); B.p(4, 9 + hy, 1, 2, H, "b"); B.p(11, 9 + hy, 1, 2, H, "sh"); B.p(7, 11 + hy, 2, 1, H, "dk"); B.p(5, 10 + hy, 1, 1, H, "lt"); }
      }
      if (K && L.acc) ACC(B, K, "head");
      if (O) { B.dy = O.bodyDy || 0; if (O.after) O.after(B, K); }
      return;
    }
    // ---------------- side view (drawn facing left; right is the mirror)
    const fwd = step !== 0; // legs apart on step frames
    if (!robe && O && O.legs) O.legs(B, K);
    else if (!robe) {
      B.p(5, hipY, 6, 1, Pn, "b"); B.p(9, hipY, 2, 1, Pn, "sh");
      if (!fwd) { B.p(8, 20, 2, 2, Pn, "sh"); B.p(6, 20, 2, 2, Pn, "b"); B.p(6, 20, 1, 2, Pn, "lt"); B.p(8, 22, 3, 1, shoe, "sh"); B.p(5, 22, 3, 1, shoe, "b"); B.p(5, 22, 1, 1, shoe, "hi"); }
      else {
        const b2 = step === 1 ? "sh" : "b";
        B.p(9, 20, 2, 1, Pn, b2); B.p(10, 21, 2, 1, Pn, b2); B.p(10, 22, 3, 1, shoe, "sh");
        B.p(5, 20, 2, 1, Pn, step === 1 ? "b" : "sh"); B.p(4, 21, 2, 1, Pn, step === 1 ? "lt" : "sh"); B.p(3, 22, 3, 1, shoe, "b"); B.p(3, 22, 1, 1, shoe, "hi");
      }
    }
    if (O) B.dy = O.bodyDy || 0;
    if (robe) { B.p(5, tT, 6, 22 - tT, Sh, "b"); B.p(4, 19, 8, 3, Sh, "b"); B.p(5, tT, 1, 22 - tT, Sh, "lt"); B.p(9, tT, 2, 22 - tT, Sh, "sh"); B.p(4, 22, 8, 1, Sh, "dk"); B.p(3 + (fwd ? 0 : 1), 22, 2, 1, shoe, "b"); }
    else {
      const bot = coat ? 21 : hipY;
      B.p(5, tT, 6, bot - tT, Sh, "b"); B.p(5, tT, 1, bot - tT, Sh, "lt"); B.p(9, tT, 2, bot - tT, Sh, "sh"); B.p(6, tT, 3, 1, Sh, "hi");
      if (coat) { B.p(11, 18, 1, 3, Sh, "dk"); B.p(5, tT, 1, 3, wh, "sh"); }
      if (parka) { B.p(5, hipY - 1, 6, 1, wh, "lt"); B.p(4, tT + 1, 1, 4, Sh, "lt"); B.p(11, tT + 1, 1, 4, Sh, "dk"); }
      if (st === "uniform") { B.p(5, tT + 3, 6, 1, gold, "b"); B.p(9, tT, 2, 1, gold, "sh"); }
    }
    if (robe) B.p(5, tT, 1, 1, wh, "b");
    // near arm swings
    if (K && L.acc) ACC(B, K, "back");
    if (O && O.arms) O.arms(B, K); else {
    const ax = step === 1 ? 6 : step === -1 ? 8 : 7;
    B.p(ax, tT + 1, 2, 4, Sh, "b"); B.p(ax + 1, tT + 1, 1, 4, Sh, "sh"); B.p(ax, tT + 1, 1, 1, Sh, "lt");
    B.p(step === 1 ? 5 : step === -1 ? 9 : 7, tT + 5, 2, 1, S, step === -1 ? "sh" : "b"); }
    B.p(5, 13 + hy, 3, 1, S, "sh");
    if (K && L.acc) ACC(B, K, "body");
    if (O) { if (O.over) O.over(B, K); B.dy = (O.bodyDy || 0) + (O.headDy || 0); }
    const ex = O ? O.eyeDx | 0 : 0, ey = O ? O.eyeDy | 0 : 0, shut = !!(O && O.eyesClosed);
    // head
    B.p(3, 6 + hy, 7, 6, S, "b"); B.p(4, 12 + hy, 5, 1, S, "sh"); B.p(2, 9 + hy, 1, 1, S, "b"); B.p(2, 10 + hy, 1, 1, S, "sh"); B.p(4, 7 + hy, 2, 2, S, "lt"); B.p(7, 10 + hy, 2, 2, S, "sh");
    if (!shut) B.raw(4 + ex, 8 + hy + ey, EYE, S); B.raw(4 + ex, 9 + hy + ey, EYE, S); B.raw(5, 10 + hy, mixc(S.b, [232, 110, 110], 0.25), S); B.p(3, 11 + hy, 1, 1, S, "sh");
    const sideCrown = (R) => { B.p(5, 2 + hy, 6, 1, R, "b"); B.p(4, 3 + hy, 8, 1, R, "b"); B.p(3, 4 + hy, 9, 2, R, "b"); B.p(5, 2 + hy, 2, 1, R, "hi"); B.p(4, 3 + hy, 3, 1, R, "hi"); B.p(3, 4 + hy, 2, 1, R, "lt"); B.p(9, 3 + hy, 3, 3, R, "sh"); };
    if (st === "bald") { B.p(5, 3 + hy, 5, 1, S, "lt"); B.p(4, 4 + hy, 7, 2, S, "b"); B.p(5, 4 + hy, 2, 1, S, "hi"); B.p(9, 6 + hy, 2, 5, S, "b"); B.p(8, 8 + hy, 3, 3, H, "b"); B.p(10, 8 + hy, 1, 3, H, "sh"); B.p(8, 8 + hy, 1, 2, S, "sh"); }
    else if (hood || parka || nun) {
      const R = hoodR;
      B.p(5, 2 + hy, 6, 1, R, "b"); B.p(4, 3 + hy, 8, 1, R, "b"); B.p(3, 4 + hy, 9, 2, R, "b"); B.p(5, 2 + hy, 2, 1, R, "hi"); B.p(4, 3 + hy, 3, 1, R, "lt");
      B.p(7, 6 + hy, 5, nun ? 10 : 7, R, "b"); B.p(10, 4 + hy, 2, nun ? 12 : 9, R, "sh"); B.p(12, 6 + hy, 1, nun ? 9 : 5, R, "dk");
      if (parka) { B.p(3, 5 + hy, 5, 1, wh, "b"); B.p(7, 6 + hy, 1, 6, wh, "sh"); B.p(4, 6 + hy, 3, 1, H, "b"); }
      else if (nun) { B.p(3, 5 + hy, 5, 1, wh, "b"); B.p(7, 6 + hy, 1, 7, wh, "sh"); }
      else B.p(4, 6 + hy, 3, 1, H, "b");
    } else {
      if (st === "cap") { B.p(4, 2 + hy, 7, 1, capR, "b"); B.p(3, 3 + hy, 9, 3, capR, "b"); B.p(4, 2 + hy, 3, 1, capR, "hi"); B.p(9, 3 + hy, 3, 3, capR, "sh"); B.p(1, 6 + hy, 5, 1, capR, "dk"); B.p(2, 6 + hy, 3, 1, capR, "sh"); }
      else sideCrown(H);
      if (st !== "cap") { B.p(3, 6 + hy, 3, 1, H, "b"); B.p(3, 7 + hy, 1, 1, H, "sh"); }
      B.p(8, 6 + hy, 4, 5, H, "b"); B.p(10, 6 + hy, 2, 5, H, "sh"); B.p(8, 11 + hy, 3, 1, H, "sh"); B.p(8, 7 + hy, 1, 3, H, "lt");
      B.raw(8, 9 + hy, S.sh, S); B.raw(8, 10 + hy, S.sh, S);
      if (st === "long") { B.p(8, 11 + hy, 4, 5, H, "b"); B.p(10, 11 + hy, 2, 5, H, "sh"); B.p(8, 16 + hy, 3, 1, H, "dk"); }
      if (st === "bun") { B.p(10, 2 + hy, 3, 3, H, "b"); B.p(11, 2 + hy, 1, 1, H, "hi"); B.p(12, 4 + hy, 1, 1, H, "sh"); }
      if (st === "beard") { B.p(3, 10 + hy, 6, 2, H, "b"); B.p(4, 12 + hy, 4, 1, H, "sh"); B.p(2, 10 + hy, 1, 1, H, "b"); B.p(3, 11 + hy, 1, 1, H, "dk"); }
    }
    if (K && L.acc) ACC(B, K, "head");
    if (O) { B.dy = O.bodyDy || 0; if (O.after) O.after(B, K); }
  }
  GFX.charCanvas = function (look, dir, frame) {
    const L = look || NOLOOK;
    let per = charCache.get(L); if (!per) { per = new Map(); charCache.set(L, per); }
    const f = (frame | 0) & 3, key = (dir || "down") + f;
    let c = per.get(key); if (c) return c;
    c = mk(16, 24); const B = new Buf(16, 24);
    drawChar(B, L, dir === "right" ? "left" : dir || "down", f);
    B.outline(); B.render(c.getContext("2d"), dir === "right");
    per.set(key, c); return c;
  };
  GFX.CHAR_H = 24; // sprites are 16x24; the extra 8 rows sit above the tile like 16-bit RPG sprites

  // ---------- X1: poses, gestures, idle breath, signature accessories ----------
  // GFX.poseCanvas(look, dir, pose, gesture, walkFrame, gestFrame, breath) -> canvas, cached per look.
  //   pose: "stand" | "back" | "sit" | "floor" | "kneel" | "lean" | "lie"   (default "stand"; "back" = stand facing up)
  //   gesture: null | "pocket" | "nod" | "shake" | "shrug" | "wave" | "hand" | "point" | "point:up" | "point:side" | "phone"
  //            | "write" | "read" | "drink" | "hug" | "cross" | "hips" | "lookup" | "sleep"
  //            | "carry" | "carry:box" | "carry:bucket" | "hold:cup" | "hold:phone" | "hold:umbrella" | "hold:flashlight" | "hold:book"
  //   walkFrame 0-3 steps the legs (stand only); gestFrame picks the gesture frame (GFX.GESTURE_FRAMES[g] frames, else 1).
  //   Draw it like charCanvas but offset: ctx.drawImage(c, sx + (c.ox | 0), sy + (c.oy | 0)) where sx, sy is where charCanvas
  //   would go (the engine uses x, y - 11). Pose canvases are 24x28 with ox = -4, oy = -4; a plain stand with no gesture/breath
  //   returns charCanvas itself (ox/oy undefined = 0).
  // GFX.idleCanvas(look, dir, tick, seedStr) -> charCanvas frame 0, or its breath frame for ~1/3 of a 2.4 s cycle, phase per seed.
  // GFX.gestureFrame(gesture, tick) -> the gestFrame to pass for a running animation (tick = engine frame counter).
  // Look option: look.acc = ["glasses" | "satchel" | "collar" | "apron" | "hivis" | "tote" | "capline"] (signature accessories).
  const MT = { hi: "lt", lt: "sh", b: "sh", sh: "dk", dk: "dk", oll: "ol", ol: "ol" };
  // draw a left-side arm on the right (mirror about the body's centre line, shaded side tones)
  function mirror(B) { return { p: (x, y, w, h, R, t) => B.p(16 - x - w, y, w, h, R, MT[t || "b"]), raw: (x, y, c, R) => B.raw(15 - x, y, c, R) }; }
  function View(B, ox, oy) { this.B = B; this.ox = ox; this.oy = oy; this.dy = 0; }
  View.prototype.p = function (x, y, w, h, R, t) { y += this.dy; const y2 = Math.min(y + h, 24); if (y2 > y) this.B.p(x + this.ox, y + this.oy, w, y2 - y, R, t); };
  View.prototype.raw = function (x, y, c, R) { y += this.dy; if (y < 24) this.B.raw(x + this.ox, y + this.oy, c, R); };
  const IR = {}; const ir = (c) => IR[c] || (IR[c] = ramp(c)); // item ramps
  const PHONE = "#24242c", CUP = "#eceae4";
  // ---- front-view arm pieces (screen-left; mirror() for the right). K = drawChar's context.
  const A = {
    down(B, K, la) { const { Sh, S, tT, puffy } = K; la = la | 0; B.p(3 - puffy, tT + 1, 1 + puffy, 4 + la, Sh, "lt"); B.p(4, tT + 1, 1, 4 + la, Sh, "b"); B.p(5, tT + 2, 1, 2, Sh, "sh"); B.p(3, tT + 5 + la, 2, 1, S, "b"); },
    pocket(B, K) { const { Sh, tT, puffy } = K; B.p(3 - puffy, tT + 1, 1 + puffy, 4, Sh, "lt"); B.p(4, tT + 1, 1, 4, Sh, "b"); B.p(5, tT + 2, 1, 2, Sh, "sh"); B.p(4, tT + 4, 1, 1, Sh, "sh"); },
    upper(B, K, n) { const { Sh, tT, puffy } = K; B.p(3 - puffy, tT + 1, 1 + puffy, n, Sh, "lt"); B.p(4, tT + 1, 1, n, Sh, "b"); },
    // forearm bent forward (hands in front of the body at chest height)
    fwd(B, K, hx, hy) { const { Sh, S, tT } = K; A.upper(B, K, 3); B.p(4, tT + 3, 2, 1, Sh, "b"); B.p(hx, tT + hy, 2, 1, S, "b"); },
    raised(B, K, kind, g) {
      const { Sh, S, tT } = K;
      B.p(3, tT + 1, 2, 1, Sh, "lt"); B.p(2, tT - 2, 2, 3, Sh, "b"); B.p(2, tT - 2, 1, 3, Sh, "lt");
      const fx = kind === "wave" && g ? -1 : 0;
      B.p(fx, tT - 7, 2, 5, Sh, "b"); B.p(fx, tT - 7, 1, 5, Sh, "lt"); B.p(fx + 1, tT - 3, 2, 1, Sh, "b");
      if (kind === "point") { B.p(fx, tT - 9, 2, 2, S, "b"); B.p(fx, tT - 11, 1, 2, S, "lt"); }
      else { B.p(fx, tT - 9, 2, 2, S, "b"); B.p(fx, tT - 9, 1, 1, S, "lt"); B.p(fx - 1, tT - 9, 1, 1, S, "b"); B.p(fx, tT - 10, 1, 1, S, "lt"); B.p(fx + 1, tT - 10, 1, 1, S, "b"); }
    },
    pointSide(B, K) { const { Sh, S, tT } = K; A.upper(B, K, 2); B.p(-1, tT + 2, 5, 2, Sh, "b"); B.p(-1, tT + 2, 5, 1, Sh, "lt"); B.p(-3, tT + 2, 2, 1, S, "b"); B.p(-2, tT + 3, 1, 1, S, "sh"); },
    out(B, K) { const { Sh, S, tT } = K; A.upper(B, K, 2); B.p(1, tT + 3, 3, 2, Sh, "b"); B.p(1, tT + 3, 3, 1, Sh, "lt"); B.p(-1, tT + 2, 2, 2, S, "b"); B.p(-1, tT + 2, 1, 1, S, "lt"); },
    hips(B, K) { const { Sh, S, tT } = K; B.p(3, tT + 1, 2, 1, Sh, "lt"); B.p(2, tT + 2, 2, 2, Sh, "b"); B.p(2, tT + 2, 1, 2, Sh, "lt"); B.p(3, tT + 4, 2, 1, Sh, "b"); B.p(4, tT + 4, 1, 1, S, "b"); },
    // hand at the ear (after the head is drawn): forearm up the side of the face, phone behind the hand
    phone(B, K) { const { Sh, S, tT, hy } = K; A.upper(B, K, 2); B.p(1, tT + 1, 2, 2, Sh, "b"); B.p(1, 10 + hy, 2, tT - 9 - hy, Sh, "b"); B.p(1, 10 + hy, 1, tT - 9 - hy, Sh, "lt"); B.raw(1, 7 + hy, PHONE, ir(PHONE)); B.raw(1, 8 + hy, ir("#5a6a8a").b, ir(PHONE)); B.p(2, 8 + hy, 2, 2, S, "b"); B.p(1, 9 + hy, 1, 1, S, "lt"); },
    drink(B, K, g) {
      const { Sh, S, tT } = K, C = ir(CUP);
      if (!g) { A.fwd(B, K, 4, 3); B.p(4, tT + 1, 3, 3, C, "b"); B.p(4, tT + 1, 3, 1, C, "hi"); B.p(6, tT + 2, 1, 2, C, "sh"); B.p(3, tT + 2, 1, 1, C, "sh"); B.p(4, tT + 3, 2, 1, S, "b"); return; }
      A.upper(B, K, 2); B.p(4, tT - 1, 2, 3, Sh, "b"); B.p(4, tT - 1, 1, 3, Sh, "lt");
      B.p(5, 10 + K.hy, 3, 3, C, "b"); B.p(5, 10 + K.hy, 3, 1, C, "hi"); B.p(7, 11 + K.hy, 1, 2, C, "sh"); B.p(4, 12 + K.hy, 2, 1, S, "b");
    },
  };
  function bothFwd(B, K) { A.fwd(B, K, 4, 4); A.fwd(mirror(B), K, 4, 4); }
  // ---- side-view near arm pieces (facing left; small x = in front)
  const SA = {
    down(B, K) { const { Sh, S, tT } = K; B.p(7, tT + 1, 2, 4, Sh, "b"); B.p(8, tT + 1, 1, 4, Sh, "sh"); B.p(7, tT + 1, 1, 1, Sh, "lt"); B.p(7, tT + 5, 2, 1, S, "b"); },
    pocket(B, K) { const { Sh, tT } = K; B.p(7, tT + 1, 2, 4, Sh, "b"); B.p(8, tT + 1, 1, 4, Sh, "sh"); B.p(7, tT + 1, 1, 1, Sh, "lt"); },
    fwd(B, K, hx) { const { Sh, S, tT } = K; B.p(7, tT + 1, 2, 2, Sh, "b"); B.p(8, tT + 1, 1, 2, Sh, "sh"); B.p(hx + 2, tT + 3, 7 - hx, 1, Sh, "b"); B.p(hx + 2, tT + 2, 6 - hx, 1, Sh, "lt"); B.p(hx, tT + 3, 2, 1, S, "b"); },
    raised(B, K, kind, g) {
      const { Sh, S, tT } = K, fx = kind === "wave" && g ? -1 : 0;
      B.p(6, tT, 3, 2, Sh, "b"); B.p(6, tT, 3, 1, Sh, "lt"); B.p(3, tT - 2, 3, 2, Sh, "b"); B.p(3, tT - 2, 3, 1, Sh, "lt");
      B.p(fx + 1, tT - 7, 2, 5, Sh, "b"); B.p(fx + 1, tT - 7, 1, 5, Sh, "lt");
      if (kind === "point") { B.p(fx + 1, tT - 9, 2, 2, S, "b"); B.p(fx + 1, tT - 11, 1, 2, S, "lt"); } else { B.p(fx + 1, tT - 9, 2, 2, S, "b"); B.p(fx, tT - 10, 1, 2, S, "b"); B.p(fx + 2, tT - 10, 1, 1, S, "lt"); }
    },
    pointSide(B, K) { const { Sh, S, tT } = K; B.p(7, tT + 1, 2, 1, Sh, "b"); B.p(2, tT + 2, 6, 2, Sh, "b"); B.p(2, tT + 2, 6, 1, Sh, "lt"); B.p(-1, tT + 2, 3, 1, S, "b"); B.p(0, tT + 3, 2, 1, S, "sh"); },
    out(B, K) { const { Sh, S, tT } = K; B.p(7, tT + 1, 2, 2, Sh, "b"); B.p(4, tT + 3, 4, 1, Sh, "b"); B.p(4, tT + 2, 3, 1, Sh, "lt"); B.p(2, tT + 2, 2, 1, S, "b"); B.p(3, tT + 3, 1, 1, S, "sh"); },
    cross(B, K) { const { Sh, S, tT } = K; B.p(7, tT + 1, 2, 2, Sh, "b"); B.p(8, tT + 1, 1, 2, Sh, "sh"); B.p(4, tT + 3, 5, 1, Sh, "b"); B.p(4, tT + 2, 4, 1, Sh, "lt"); B.p(4, tT + 3, 1, 1, S, "sh"); },
    hips(B, K) { const { Sh, S, tT } = K; B.p(8, tT + 1, 2, 2, Sh, "b"); B.p(9, tT + 2, 2, 2, Sh, "sh"); B.p(8, tT + 4, 2, 1, Sh, "b"); B.p(8, tT + 4, 1, 1, S, "b"); },
    phone(B, K) { const { Sh, S, tT, hy } = K; B.p(7, tT + 1, 2, 2, Sh, "b"); B.p(6, 11 + hy, 2, tT - 8 - hy, Sh, "b"); B.p(6, 11 + hy, 1, tT - 8 - hy, Sh, "lt"); B.p(6, 9 + hy, 2, 2, S, "b"); B.p(8, 8 + hy, 1, 4, ir(PHONE), "b"); },
    drink(B, K, g) {
      const { Sh, S, tT, hy } = K, C = ir(CUP);
      if (!g) { SA.fwd(B, K, 3); B.p(2, tT + 1, 2, 2, C, "b"); B.p(2, tT + 1, 2, 1, C, "hi"); B.p(4, tT + 1, 1, 1, C, "sh"); return; }
      B.p(7, tT + 1, 2, 2, Sh, "b"); B.p(5, tT - 1, 3, 2, Sh, "b"); B.p(5, tT - 1, 3, 1, Sh, "lt"); B.p(3, 12 + hy, 3, 1, S, "b");
      B.p(1, 10 + hy, 2, 3, C, "b"); B.p(1, 10 + hy, 2, 1, C, "hi"); B.raw(0, 11 + hy, C.sh, C);
    },
  };
  // ---- held items (front view centre / side view in front)
  function item(B, K, kind, sideV, g) {
    const { tT, S } = K;
    if (kind === "box") {
      const R = ir("#b48a52");
      if (sideV) { B.p(-1, tT + 1, 6, 5, R, "b"); B.p(-1, tT + 1, 6, 1, R, "hi"); B.p(-1, tT + 2, 1, 4, R, "lt"); B.p(4, tT + 2, 1, 4, R, "sh"); B.p(1, tT + 1, 2, 1, ir("#d8c8a0"), "b"); B.p(2, tT + 3, 2, 1, S, "b"); }
      else { B.p(3, tT + 2, 10, 5, R, "b"); B.p(3, tT + 2, 10, 1, R, "hi"); B.p(3, tT + 3, 1, 4, R, "lt"); B.p(12, tT + 3, 1, 4, R, "sh"); B.p(3, tT + 6, 10, 1, R, "sh"); B.p(7, tT + 2, 2, 5, ir("#d8c8a0"), "sh"); B.p(7, tT + 2, 2, 1, ir("#d8c8a0"), "b"); B.p(2, tT + 4, 2, 1, S, "b"); B.p(12, tT + 4, 2, 1, S, "sh"); }
    } else if (kind === "bucket") {
      const R = ir("#8a98a8"), W = ir("#3a6ab0");
      const x = sideV ? 6 : 10, y = tT + 6;
      B.raw(x + 1, y - 1, R.dk, R); B.raw(x + 3, y - 1, R.dk, R); B.p(x + 1, y - 2, 3, 1, R, "sh");
      B.p(x, y, 5, 4, R, "b"); B.p(x, y, 5, 1, W, "lt"); B.p(x, y + 1, 1, 3, R, "hi"); B.p(x + 4, y + 1, 1, 3, R, "sh"); B.p(x + 1, y + 3, 3, 1, R, "sh"); B.p(x + 2, y + 1, 1, 1, R, "lt");
    } else if (kind === "book") {
      const P = ir("#f2ecdc"), Cv = ir("#7a2e2e");
      if (sideV) { B.p(0, tT + 1, 3, 2, P, "b"); B.p(0, tT + 1, 3, 1, P, "hi"); B.p(0, tT + 3, 3, 1, Cv, "b"); B.p(2, tT + 3, 2, 1, S, "b"); }
      else { B.p(5, tT + 2, 6, 2, P, "b"); B.p(5, tT + 2, 6, 1, P, "hi"); B.p(7, tT + 2, 2, 2, P, "sh"); B.p(5, tT + 4, 6, 1, Cv, "b"); B.p(4, tT + 3, 1, 2, S, "b"); B.p(11, tT + 3, 1, 2, S, "sh"); }
    } else if (kind === "pad") { // write: clipboard + pen hand that moves
      const Bd = ir("#8a5a2c"), P = ir("#f4f0e4");
      if (sideV) { B.p(0, tT + 1, 3, 3, Bd, "b"); B.p(0, tT + 1, 2, 2, P, "b"); B.p(1 + (g ? 1 : 0), tT + 2, 1, 1, S, "b"); B.raw(g ? 1 : 0, tT + 1, PHONE, ir(PHONE)); }
      else { B.p(5, tT + 1, 6, 4, Bd, "b"); B.p(6, tT + 2, 4, 2, P, "b"); B.p(6, tT + 2, 4, 1, P, "hi"); B.p(7, tT + 1, 2, 1, ir("#c8c8d0"), "b"); B.p(4, tT + 4, 1, 1, S, "b"); B.p(8 + (g ? 1 : 0), tT + 3, 2, 1, S, "sh"); B.raw(8 + (g ? 1 : 0), tT + 2, PHONE, ir(PHONE)); }
    } else if (kind === "phone") {
      if (sideV) { B.p(2, tT + 2, 1, 2, ir(PHONE), "b"); B.raw(2, tT + 2, ir("#8ab8e8").b, ir(PHONE)); }
      else { B.p(7, tT + 2, 2, 3, ir(PHONE), "b"); B.p(7, tT + 2, 2, 2, ir("#7ab0e8"), "b"); B.raw(7, tT + 2, ir("#7ab0e8").hi, ir(PHONE)); B.p(6, tT + 4, 4, 1, S, "b"); }
    } else if (kind === "cup") {
      const C = ir(CUP);
      if (sideV) { B.p(2, tT + 1, 2, 2, C, "b"); B.p(2, tT + 1, 2, 1, C, "hi"); B.raw(4, tT + 2, C.sh, C); }
      else { B.p(9, tT + 2, 3, 3, C, "b"); B.p(9, tT + 2, 3, 1, C, "hi"); B.p(11, tT + 3, 1, 2, C, "sh"); B.raw(12, tT + 3, C.sh, C); B.p(9, tT + 4, 2, 1, S, "sh"); }
    } else if (kind === "flashlight") {
      const M = ir("#3a3a44");
      if (sideV) { B.p(-1, tT + 3, 3, 1, M, "b"); B.raw(-2, tT + 3, [255, 246, 200, 255], M); }
      else { B.p(10, tT + 2, 2, 3, M, "b"); B.p(10, tT + 2, 2, 1, ir("#fff4c0"), "hi"); }
    } else if (kind === "umbrella") {
      const R = ir("#2e4a8a"), cx = sideV ? 4 : 8;
      B.p(sideV ? 4 : 11, -1, 1, tT + 4, ir("#3a3a44"), "b");
      for (let j = 0; j < 4; j++) { const hw = [2, 5, 7, 8][j]; B.p(cx - hw, -4 + j, hw * 2, 1, R, j === 0 ? "lt" : "b"); B.p(cx - hw, -4 + j, Math.max(1, hw - 2), 1, R, j < 2 ? "hi" : "lt"); B.p(cx + hw - 2, -4 + j, 2, 1, R, "sh"); }
      for (let i = -8; i < 8; i += 3) B.p(cx + i, 0, 2, 1, R, "sh");
    }
  }
  // gestures: build the arm/head part of O
  const GEST = {
    pocket: (O) => { O.arms = (B, K) => (K.side ? SA.pocket(B, K) : (A.pocket(B, K), A.pocket(mirror(B), K))); },
    // one hand at the shirt pocket (the other arm down): putting something away, or fingers resting on it
    chest: (O) => { O.arms = (B, K) => (K.side ? SA.fwd(B, K, 4) : (A.down(B, K, 0), A.fwd(mirror(B), K, 6, 2))); },
    nod: (O, g) => { O.headDy = g ? 1 : 0; },
    shake: (O, g) => { O.eyeDx = g ? 1 : -1; },
    lookup: (O) => { O.eyeDy = -1; },
    sleep: (O) => { O.eyesClosed = true; },
    shrug: (O) => { O.headDy = 1; O.arms = (B, K) => (K.side ? SA.out(B, K) : (A.out(B, K), A.out(mirror(B), K))); },
    hand: (O, g) => raisedG(O, "hand", g), wave: (O, g) => raisedG(O, "wave", g), point: (O, g, arg) => (arg === "side" ? sideP(O) : raisedG(O, "point", g)),
    phone: (O) => { O.arms = (B, K) => (K.side ? SA.down(B, K) : A.down(B, K, 0)); O.after = (B, K) => (K.side ? SA.phone(B, K) : A.phone(mirror(B), K)); },
    drink: (O, g) => { O.arms = (B, K) => (K.side ? null : A.down(B, K, 0)); O.after = (B, K) => (K.side ? SA.drink(B, K, g) : K.back ? A.drink(mirror(B), K, 0) : A.drink(mirror(B), K, g)); },
    cross: (O) => { O.arms = crossArms; },
    hips: (O) => { O.arms = (B, K) => (K.side ? SA.hips(B, K) : (A.hips(B, K), A.hips(mirror(B), K))); },
    hug: (O) => { O.arms = (B, K) => (K.side ? SA.fwd(B, K, 1) : bothFwd(B, K)); },
    read: (O) => held(O, "book"), write: (O, g) => held(O, "pad", g),
    carry: (O, g, arg) => (arg === "bucket" ? bucketG(O) : held(O, arg || "box")),
    hold: (O, g, arg) => (arg === "umbrella" ? umbrellaG(O) : arg === "cup" || arg === "flashlight" || arg === "phone" ? oneHand(O, arg) : held(O, arg || "box")),
  };
  function raisedG(O, kind, g) { O.arms = (B, K) => { if (K.side) return; A.down(mirror(B), K, 0); }; O.after = (B, K) => (K.side ? SA.raised(B, K, kind, g) : A.raised(B, K, kind, g)); }
  function sideP(O) { O.arms = (B, K) => (K.side ? SA.pointSide(B, K) : (A.down(mirror(B), K, 0), A.pointSide(B, K))); }
  function crossArms(B, K) {
    if (K.side) return SA.cross(B, K);
    const { Sh, S, tT, puffy } = K;
    B.p(3 - puffy, tT + 1, 1 + puffy, 3, Sh, "lt"); B.p(4, tT + 1, 1, 3, Sh, "b"); B.p(11, tT + 1, 1, 3, Sh, "sh"); B.p(12, tT + 1, 1 + puffy, 3, Sh, "dk");
    B.p(3, tT + 3, 9, 1, Sh, "lt"); B.p(4, tT + 4, 9, 1, Sh, "sh"); B.p(4, tT + 3, 6, 1, Sh, "b");
    if (!K.back) { B.raw(12, tT + 3, S.sh, S); B.raw(3, tT + 4, S.b, S); }
  }
  function held(O, kind, g) {
    O.arms = (B, K) => (K.side ? SA.fwd(B, K, kind === "box" ? 2 : 1) : bothFwd(B, K));
    O.after = (B, K) => { if (!K.back) item(B, K, kind, K.side, g); };
  }
  function oneHand(O, kind) {
    O.arms = (B, K) => { if (K.side) return SA.fwd(B, K, 1); A.down(B, K, 0); A.fwd(mirror(B), K, 4, 4); };
    O.after = (B, K) => { if (!K.back) item(B, K, kind, K.side); };
  }
  function bucketG(O) { O.arms = (B, K) => (K.side ? SA.down(B, K) : (A.down(B, K, 0), A.down(mirror(B), K, 0))); O.after = (B, K) => item(B, K, "bucket", K.side); }
  function umbrellaG(O) {
    O.arms = (B, K) => { if (K.side) { const { Sh, S, tT } = K; B.p(6, tT + 1, 2, 2, Sh, "b"); B.p(4, tT, 3, 2, Sh, "b"); B.p(4, tT, 3, 1, Sh, "lt"); B.p(3, tT - 1, 2, 2, S, "b"); return; }
      A.down(B, K, 0); const M = mirror(B), { Sh, S, tT } = K; A.upper(M, K, 2); M.p(3, tT, 2, 3, Sh, "b"); M.p(4, tT - 2, 2, 2, S, "b"); };
    O.after = (B, K) => item(B, K, "umbrella", K.side);
  }
  // ---- poses: legs / body offset / what goes in front of the torso
  const POSE = {
    stand: () => {},
    sit: (O, side) => {
      O.bodyDy = 2;
      O.legs = (B, K) => { const { Pn, shoe } = K;
        if (K.back) { B.p(4, 21, 8, 2, Pn, "sh"); B.p(4, 21, 8, 1, Pn, "b"); return; }
        if (side) { B.p(4, 21, 7, 2, Pn, "b"); B.p(2, 21, 6, 1, Pn, "lt"); B.p(2, 22, 6, 1, Pn, "b"); B.p(8, 22, 3, 1, Pn, "sh"); B.p(2, 23, 2, 1, Pn, "sh"); B.p(0, 23, 2, 1, shoe, "b"); B.raw(0, 23, shoe.hi, shoe); return; }
        B.p(4, 21, 3, 2, Pn, "b"); B.p(4, 21, 3, 1, Pn, "lt"); B.p(9, 21, 3, 2, Pn, "sh"); B.p(9, 21, 3, 1, Pn, "b"); B.p(7, 21, 2, 1, Pn, "dk");
        B.p(4, 23, 3, 1, shoe, "b"); B.p(4, 23, 1, 1, shoe, "hi"); B.p(9, 23, 3, 1, shoe, "sh"); };
    },
    floor: (O, side) => {
      O.bodyDy = 4;
      O.legs = () => {};
      if (!O.arms) O.arms = () => {};
      O.over = (B, K) => { const { Pn, shoe, Sh, S } = K, dy = B.dy; B.dy = 0;
        if (K.back) { B.p(3, 23, 4, 1, shoe, "sh"); B.p(9, 23, 4, 1, shoe, "sh"); B.dy = dy; return; }
        if (side) {
          B.p(4, 21, 6, 2, Pn, "b"); B.p(3, 19, 3, 2, Pn, "b"); B.p(3, 19, 3, 1, Pn, "lt"); B.p(2, 20, 2, 3, Pn, "sh"); B.p(0, 23, 4, 1, shoe, "b"); B.raw(0, 23, shoe.hi, shoe);
          if (!O.custom) { B.p(6, 19, 2, 2, Sh, "b"); B.p(4, 20, 2, 1, Sh, "b"); B.p(3, 20, 1, 1, S, "b"); }
        } else {
          B.p(4, 19, 3, 4, Pn, "b"); B.p(4, 19, 3, 1, Pn, "lt"); B.p(4, 20, 1, 3, Pn, "lt"); B.p(9, 19, 3, 4, Pn, "sh"); B.p(9, 19, 3, 1, Pn, "b"); B.p(11, 20, 1, 3, Pn, "dk");
          B.p(3, 23, 4, 1, shoe, "b"); B.p(3, 23, 1, 1, shoe, "hi"); B.p(9, 23, 4, 1, shoe, "sh");
          if (!O.custom) { B.p(3, 19, 1, 2, Sh, "lt"); B.p(12, 19, 1, 2, Sh, "dk"); B.p(3, 21, 10, 1, Sh, "b"); B.p(3, 21, 4, 1, Sh, "lt"); B.p(7, 21, 2, 1, S, "b"); }
        }
        B.dy = dy; };
    },
    kneel: (O, side) => {
      O.bodyDy = 3;
      O.legs = (B, K) => { const { Pn, shoe } = K;
        if (K.back) { B.p(4, 22, 3, 1, Pn, "sh"); B.p(4, 23, 3, 1, shoe, "sh"); B.p(9, 22, 3, 2, Pn, "sh"); return; }
        if (side) { B.p(7, 22, 3, 2, Pn, "sh"); B.p(10, 23, 3, 1, Pn, "dk"); B.p(13, 22, 1, 2, shoe, "sh"); return; }
        B.p(9, 22, 3, 2, Pn, "sh"); B.p(9, 22, 3, 1, Pn, "b"); };
      O.over = (B, K) => { const { Pn, shoe } = K, dy = B.dy; B.dy = 0; if (K.back) { B.dy = dy; return; }
        if (side) { B.p(3, 21, 6, 1, Pn, "lt"); B.p(3, 22, 2, 1, Pn, "b"); B.p(1, 23, 4, 1, shoe, "b"); B.raw(1, 23, shoe.hi, shoe); }
        else { B.p(4, 20, 3, 3, Pn, "b"); B.p(4, 20, 3, 1, Pn, "lt"); B.p(4, 23, 3, 1, shoe, "b"); B.p(4, 23, 1, 1, shoe, "hi"); }
        B.dy = dy; };
    },
    lean: (O, side) => {
      if (!O.arms) O.arms = crossArms;
      if (!side) O.legs = (B, K) => { const { Pn, shoe } = K; if (K.back) { B.p(5, 19, 6, 3, Pn, "b"); B.p(4, 22, 8, 1, shoe, "sh"); return; }
        B.p(4, 19, 8, 1, Pn, "b"); B.p(5, 20, 6, 2, Pn, "b"); B.p(5, 20, 2, 2, Pn, "lt"); B.p(8, 20, 1, 2, Pn, "dk"); B.p(9, 20, 2, 2, Pn, "sh");
        B.p(4, 22, 4, 1, shoe, "b"); B.p(4, 22, 1, 1, shoe, "hi"); B.p(8, 22, 4, 1, shoe, "sh"); };
      O.lean = side;
    },
  };
  GFX.POSES = ["stand", "back", "sit", "floor", "kneel", "lean", "lie"];
  GFX.GESTURES = ["pocket", "chest", "nod", "shake", "shrug", "wave", "hand", "point:up", "point:side", "phone", "write", "read", "drink", "hug", "cross", "hips", "lookup", "sleep", "carry:box", "carry:bucket", "hold:cup", "hold:phone", "hold:umbrella", "hold:flashlight", "hold:book"];
  GFX.GESTURE_FRAMES = { nod: 2, shake: 2, wave: 2, write: 2, drink: 2 };
  // animation speeds (engine frames per gesture frame); drink holds the cup down longer than up
  GFX.gestureFrame = function (gesture, tick) {
    const g = String(gesture || "").split(":")[0], n = GFX.GESTURE_FRAMES[g]; if (!n) return 0;
    if (g === "drink") return (tick % 150) > 100 ? 1 : 0;
    return Math.floor(tick / (g === "write" ? 9 : g === "wave" ? 12 : 16)) % n;
  };
  function breathShift(B, top, cut) { // rows top..cut-1 take the row below: head + shoulders rise one pixel, torso stretches
    const { w, c, o } = B; for (let y = top; y < cut; y++) for (let x = 0; x < w; x++) { c[y * w + x] = c[(y + 1) * w + x]; o[y * w + x] = o[(y + 1) * w + x]; }
  }
  const poseCache = new WeakMap();
  GFX.poseCanvas = function (look, dir, pose, gesture, wf, gf, breath) {
    const L = look || NOLOOK; pose = pose || "stand"; dir = dir || "down"; wf = (wf | 0) & 3; gf = gf | 0;
    if (pose === "back") { pose = "stand"; dir = "up"; }
    if (pose === "stand" && !gesture && !breath) return GFX.charCanvas(L, dir, wf);
    let per = poseCache.get(L); if (!per) { per = new Map(); poseCache.set(L, per); }
    const key = dir + "|" + pose + "|" + (gesture || "") + "|" + wf + "|" + gf + "|" + (breath ? 1 : 0);
    let c = per.get(key); if (c) return c;
    const d = dir === "right" ? "left" : dir, side = d === "left";
    const [gn, garg] = String(gesture || "").split(":");
    const O = {};
    if (gn && GEST[gn]) { GEST[gn](O, gf, garg); O.custom = !!O.arms; }
    if (POSE[pose]) POSE[pose](O, side);
    const B = new Buf(24, 28);
    if (pose === "lie") {
      // a standing side view, laid down: head to the left, face up (rotated into a 24-wide canvas, lying across the tile)
      const T = new Buf(16, 24); drawChar(T, L, "left", 0, Object.assign(O, { bodyDy: 0, legs: null, over: null }));
      for (let y = 0; y < 24; y++) for (let x = 0; x < 16; x++) { const k = y * 16 + x; if (!T.o[k]) continue; const nx = y, ny = x + 15; if (ny < 28) { B.c[ny * 24 + nx] = T.c[k]; B.o[ny * 24 + nx] = T.o[k]; } }
    } else {
      const V = new View(B, 4, 4);
      drawChar(V, L, d, pose === "stand" ? wf : 0, O);
      const sm = L.small ? 2 : 0, tT = 14 + sm, dy = O.bodyDy || 0;
      if (O.lean) for (let y = 4; y < 4 + 19; y++) for (let x = 23; x > 0; x--) { B.c[y * 24 + x] = B.c[y * 24 + x - 1]; B.o[y * 24 + x] = B.o[y * 24 + x - 1]; }
      if (breath) breathShift(B, 0, 4 + tT + dy + 1);
    }
    B.outline(); c = mk(24, 28); B.render(c.getContext("2d"), dir === "right"); c.ox = -4; c.oy = -4;
    per.set(key, c); return c;
  };
  const breathCache = new WeakMap();
  GFX.breathCanvas = function (look, dir) {
    const L = look || NOLOOK; let per = breathCache.get(L); if (!per) { per = new Map(); breathCache.set(L, per); }
    dir = dir || "down"; let c = per.get(dir); if (c) return c;
    const B = new Buf(16, 24); drawChar(B, L, dir === "right" ? "left" : dir, 0); breathShift(B, 0, 14 + (L.small ? 2 : 0) + 1);
    B.outline(); c = mk(16, 24); B.render(c.getContext("2d"), dir === "right"); per.set(dir, c); return c;
  };
  GFX.idleCanvas = function (look, dir, tick, seed) {
    const ph = seed ? strSeed(String(seed)) % 144 : 0;
    return ((tick | 0) + ph) % 144 >= 96 ? GFX.breathCanvas(look, dir) : GFX.charCanvas(look, dir, 0);
  };
  // ---- signature accessories (look.acc). part: "body" (after the arms), "back" (side view, before the near arm), "head" (last)
  function ACC(B, K, part) {
    const acc = Array.isArray(K.L.acc) ? K.L.acc : [K.L.acc], { tT, hy, side, back } = K;
    for (const a of acc) {
      if (a === "glasses" && part === "head" && !back) {
        const F = ir("#3a2e3a"), G2 = [214, 232, 250, 255];
        if (side) { B.raw(3, 8 + hy, F.b, F); B.raw(4, 8 + hy, G2, F); B.raw(5, 8 + hy, F.b, F); B.raw(6, 8 + hy, F.b, F); B.raw(7, 8 + hy, F.b, F); }
        else { for (const x of [5, 7, 8, 10]) B.raw(x, 8 + hy, F.b, F); B.raw(6, 8 + hy, G2, F); B.raw(9, 8 + hy, G2, F); }
      } else if (a === "satchel") {
        const R = ir("#7a4a2a");
        if (side && part === "back") { B.p(9, tT + 3, 3, 3, R, "b"); B.p(9, tT + 3, 3, 1, R, "lt"); B.p(11, tT + 4, 1, 2, R, "sh"); }
        else if (!side && part === "body") { if (!back) for (let i = 0; i < 5; i++) B.raw(10 - i, tT + i, R.sh, R); B.p(2, tT + 3, 3, 3, R, "b"); B.p(2, tT + 3, 3, 1, R, "lt"); B.p(2, tT + 4, 1, 2, R, "hi"); B.raw(3, tT + 4, ir("#d8b040").b, R); }
        else if (side && part === "body") { B.p(6, tT, 1, 3, R, "sh"); }
      } else if (a === "collar" && part === "body") {
        const R = K.Sh; if (side) { B.p(7, tT - 1, 2, 2, R, "lt"); } else { B.p(5, tT - 1, 2, 2, R, "lt"); B.p(9, tT - 1, 2, 2, R, "sh"); if (!back) B.p(7, tT, 2, 1, K.wh, "b"); }
      } else if (a === "apron" && part === "body" && !back) {
        const R = ir("#ece6d6");
        if (side) { B.p(4, tT + 1, 2, K.hipY - tT + 1, R, "b"); B.p(4, tT + 1, 1, K.hipY - tT + 1, R, "hi"); }
        else { B.p(5, tT + 1, 6, K.hipY - tT + 1, R, "b"); B.p(5, tT + 1, 6, 1, R, "hi"); B.p(10, tT + 2, 1, K.hipY - tT, R, "sh"); B.p(6, tT + 4, 4, 1, R, "sh"); }
      } else if (a === "hivis" && part === "body") {
        const R = ir("#c6e436"), Sv = ir("#dcdce4");
        if (side) { B.p(5, tT, 5, 5, R, "b"); B.p(5, tT, 1, 5, R, "lt"); B.p(5, tT + 3, 5, 1, Sv, "hi"); }
        else { B.p(5, tT, 2, 5, R, "lt"); B.p(9, tT, 2, 5, R, "b"); if (back) B.p(5, tT, 6, 5, R, "b"); B.p(5, tT + 3, 6, 1, Sv, back ? "lt" : "hi"); if (!back) B.p(7, tT + 3, 2, 1, Sv, "b"); }
      } else if (a === "tote") {
        const R = ir("#d6c49a");
        if (side && part === "back") { B.p(8, tT + 3, 3, 4, R, "b"); B.p(8, tT + 3, 1, 4, R, "lt"); B.p(9, tT, 1, 3, R, "sh"); }
        else if (!side && part === "body") { B.p(12, tT + 3, 3, 4, R, "b"); B.p(12, tT + 3, 1, 4, R, "lt"); B.p(14, tT + 4, 1, 3, R, "sh"); B.p(12, tT, 1, 3, R, "sh"); B.raw(13, tT + 5, ir("#7aa36b").b, R); }
      } else if (a === "capline" && part === "head" && K.st === "cap") {
        const R = ir("#e8dcc0"); if (side) B.p(3, 5 + hy, 9, 1, R, "sh"); else if (!back) B.p(3, 5 + hy, 10, 1, R, "sh"); else B.p(3, 5 + hy, 10, 1, R, "dk");
      }
    }
  }

  // ---------- creatures: "Noise", doubt with teeth. Mirrored silhouettes, lit like clay, 1-px detail ----------
  const BAYER = [0, 0.5, 0.75, 0.25];
  GFX.enemyCanvas = function (id, colors, size) {
    const key = "en:" + id + size;
    let c = cache.get(key); if (c) return c;
    const big = size === 2, N = big ? 20 : 14, S = big ? 3 : 2, FW = N * S, CW = FW + 2;
    const rnd = seeded(strSeed(id));
    const arch = Math.floor(rnd() * 4); // 0 blob, 1 tall, 2 crawler, 3 wisp
    const grid = [];
    for (let y = 0; y < N; y++) { grid.push([]); for (let x = 0; x < N / 2; x++) {
      const dx = (N / 2 - x) / (N / 2), sy = (y - N / 2) / (N / 2), dy = Math.abs(sy);
      let p = arch === 0 ? 0.75 - (dx * 0.25 + dy * 0.55) : arch === 1 ? 0.82 - (dx * 0.55 + dy * 0.3) : arch === 2 ? 0.74 - (dx * 0.28 + Math.abs(sy - 0.15) * 0.62) : 0.8 - (dx * (0.3 + 0.5 * Math.max(0, sy)) + dy * 0.42);
      if (arch === 2 && y >= N - 3 && x % 3 === 1) p += 0.5; // legs
      grid[y].push(rnd() < p ? (rnd() < 0.25 ? 2 : 1) : 0);
    } }
    for (let y = Math.floor(N * 0.3); y < Math.floor(N * 0.75); y++) { grid[y][N / 2 - 1] = grid[y][N / 2 - 1] || 1; grid[y][N / 2 - 2] = grid[y][N / 2 - 2] || 1; }
    // upsample, then round the blocks off with a symmetric majority filter (keeps the mirror)
    let m = new Uint8Array(FW * FW), mk2 = new Uint8Array(FW * FW);
    for (let y = 0; y < FW; y++) for (let x = 0; x < FW; x++) { const gx = Math.floor(x / S), gy = Math.floor(y / S), v = grid[gy][gx < N / 2 ? gx : N - 1 - gx]; m[y * FW + x] = v ? 1 : 0; mk2[y * FW + x] = v === 2 ? 1 : 0; }
    const smooth = (a, keep) => { const o = new Uint8Array(FW * FW); for (let y = 0; y < FW; y++) for (let x = 0; x < FW; x++) { let n = 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = x + i, Y = y + j; if (X >= 0 && Y >= 0 && X < FW && Y < FW && a[Y * FW + X]) n++; } o[y * FW + x] = n >= 5 || (keep && a[y * FW + x] && n >= 4) ? 1 : 0; } return o; };
    m = smooth(smooth(m, true), false); mk2 = smooth(mk2, false);
    { // drop floating islands: keep the main body and any piece at least a quarter its size (mirror pairs survive together)
      const lab = new Int32Array(FW * FW), sizes = [0];
      for (let i = 0; i < FW * FW; i++) if (m[i] && !lab[i]) {
        const id = sizes.length, st = [i]; lab[i] = id; let n = 0;
        while (st.length) { const k = st.pop(); n++; const x = k % FW, y = (k / FW) | 0;
          for (const [X, Y] of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]]) if (X >= 0 && Y >= 0 && X < FW && Y < FW) { const q = Y * FW + X; if (m[q] && !lab[q]) { lab[q] = id; st.push(q); } } }
        sizes.push(n);
      }
      const big0 = Math.max(...sizes), total = sizes.reduce((a, b) => a + b, 0);
      let cut = big0 * 0.25; if (sizes.filter((n) => n >= cut).reduce((a, b) => a + b, 0) < total * 0.6) cut = Math.max(6, big0 * 0.06); // sparse creatures keep their limbs
      for (let i = 0; i < FW * FW; i++) if (m[i] && sizes[lab[i]] < cut) { m[i] = 0; mk2[i] = 0; }
    }
    const at = (x, y) => x >= 0 && y >= 0 && x < FW && y < FW && m[y * FW + x];
    // distance to the edge -> a rounded height field -> lighting
    const d = new Float32Array(FW * FW);
    for (let y = 0; y < FW; y++) for (let x = 0; x < FW; x++) d[y * FW + x] = m[y * FW + x] ? 1e4 : 0;
    for (let pass = 0; pass < 2; pass++) for (let k = 0; k < FW * FW; k++) {
      const i = pass ? FW * FW - 1 - k : k, x = i % FW, y = (i / FW) | 0; if (!d[i]) continue; const s = pass ? 1 : -1;
      const nb = (X, Y, w) => (X < 0 || Y < 0 || X >= FW || Y >= FW ? w : d[Y * FW + X] + w);
      d[i] = Math.min(d[i], nb(x + s, y, 1), nb(x, y + s, 1), nb(x + s, y + s, 1.4), nb(x - s, y + s, 1.4));
    }
    const R0 = FW * 0.2, hgt = (x, y) => { if (!at(x, y)) return 0; const t = Math.min(1, d[y * FW + x] / R0); return Math.sqrt(1 - (1 - t) * (1 - t)); };
    const main = ramp(colors[0] || "#888"), mark = ramp(colors[1] || "#222"), glowC = colors[2] || "#fff", glow = ramp(glowC);
    const B = new Buf(CW, CW);
    const Lx = -0.5, Ly = -0.62, Lz = 0.6;
    for (let y = 0; y < FW; y++) for (let x = 0; x < FW; x++) {
      if (!at(x, y)) continue;
      const gx = (hgt(x + 1, y) - hgt(x - 1, y)) * 1.6, gy = (hgt(x, y + 1) - hgt(x, y - 1)) * 1.6;
      const nl = Math.hypot(gx, gy, 1); let I = (-gx * Lx - gy * Ly + Lz) / nl / Math.hypot(Lx, Ly, Lz);
      I += (0.5 - y / FW) * 0.25 + (BAYER[(x & 1) + (y & 1) * 2] - 0.4) * 0.12;
      const R = mk2[y * FW + x] ? mark : main;
      const tone = I > 0.9 ? "hi" : I > 0.7 ? "lt" : I > 0.5 ? "b" : I > 0.3 ? "sh" : "dk";
      B.p(x + 1, y + 1, 1, 1, R, tone === "lt" && R === mark ? "b" : tone);
      // rim light on the far (lower-right) edge: the noise glows a little
      if (d[y * FW + x] <= 1.01 && (!at(x + 1, y) || !at(x, y + 1)) && x > FW / 2 && y > FW * 0.35) B.raw(x + 1, y + 1, mixc(R.sh, glow.b, 0.45), R);
    }
    // static: a sliced, shifted band (doubt doesn't hold still) and a few sparks
    if (rnd() < 0.55) { const y0 = 1 + Math.floor(FW * (0.45 + rnd() * 0.3)), sh = big ? 3 : 2, row = [];
      for (let yy = y0; yy < y0 + (big ? 2 : 1); yy++) { for (let x = 0; x < CW; x++) row[x] = [B.c[yy * CW + x], B.o[yy * CW + x]]; for (let x = 0; x < CW; x++) { const s = row[x - sh] || [null, null]; B.c[yy * CW + x] = s[0]; B.o[yy * CW + x] = s[1]; } } }
    for (let i = 0; i < (big ? 10 : 4); i++) { const x = 1 + Math.floor(rnd() * FW), y = 1 + Math.floor(rnd() * FW); if (B.has(x, y)) B.raw(x, y, glow.lt, B.o[y * CW + x]); }
    // eyes: dark socket, glowing core, a white hot centre
    const ey = 1 + Math.floor(FW * (arch === 3 ? 0.3 : 0.38)), cyclops = rnd() < 0.18;
    const ew = cyclops ? (big ? 6 : 4) : big ? 5 : 3, eh = big ? 4 : 3;
    let off = big ? 9 : 6; while (!cyclops && off > 2 && !(B.has(1 + FW / 2 - off, ey) && B.has(1 + FW / 2 - off, ey + eh - 1))) off--;
    const X0 = cyclops ? FW / 2 + 1 - ew / 2 : 1 + FW / 2 - off;
    const eyes = cyclops ? [X0] : [X0, FW + 2 - X0 - ew]; // mirrored about the body's centre line
    const sock = mixc(main.ol, [0, 0, 0, 255], 0.3);
    for (const ex of eyes) {
      for (let j = -1; j <= eh; j++) for (let i = -1; i <= ew; i++) { if ((i === -1 || i === ew) && (j === -1 || j === eh)) continue; B.raw(ex + i, ey + j, sock, main); }
      for (let j = 0; j < eh; j++) for (let i = 0; i < ew; i++) B.raw(ex + i, ey + j, j === 0 ? glow.b : glow.lt, main);
      B.raw(ex + Math.floor(ew / 2), ey + Math.floor(eh / 2), [255, 255, 250, 255], main);
      if (big) B.raw(ex + Math.floor(ew / 2) - 1, ey + Math.floor(eh / 2), [255, 255, 250, 255], main);
    }
    if (big && rnd() < 0.4) for (const ex of eyes) { const sx = ex + (ex < FW / 2 ? -3 : ew + 1), sy = ey - 5; if (B.has(sx, sy)) { B.raw(sx, sy, sock, main); B.raw(sx + 1, sy, sock, main); B.raw(sx, sy + 1, glow.b, main); B.raw(sx + 1, sy + 1, glow.lt, main); } }
    // the mouth: teeth
    if (rnd() < 0.7) {
      const mw = (big ? 14 : 8) + (rnd() < 0.5 ? 2 : 0), mx = 1 + Math.floor((FW - mw) / 2), my = ey + eh + (big ? 5 : 3), mh = big ? 5 : 3;
      const mouth = [20, 6, 14, 255], tooth = [240, 234, 216, 255], toothS = [176, 164, 150, 255];
      if (B.has(mx + 1, my) && B.has(mx + mw - 2, my)) for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) {
        if ((j === 0 || j === mh - 1) && (i === 0 || i === mw - 1)) continue;
        const top = j === 0 || (big && j === 1 && i % 2 === 1), bot = j === mh - 1 || (big && j === mh - 2 && i % 2 === 0);
        B.raw(mx + i, my + j, top && i % 2 === 1 ? tooth : bot && i % 2 === 0 && i > 0 && i < mw - 1 ? toothS : mouth, main);
      }
    }
    B.outline();
    c = mk(CW, CW); B.render(c.getContext("2d"), false);
    cache.set(key, c);
    return c;
  };
  })();

  // ---------- brand wolf (pixelated at load) ----------
  GFX.wolf = null;
  GFX.loadWolf = function (src) {
    const img = new Image();
    img.onload = () => { const c = mk(40, 40); const g = c.getContext("2d"); g.imageSmoothingEnabled = true; g.drawImage(img, 0, 0, 40, 40); GFX.wolf = c; };
    img.src = src;
  };
})();

// ---------- styled buildings, interior wall faces, chests, terrain edges, shadows + light (16-bit pass) ----------
(function () {
  const GFX = window.GFX, cache = new Map(), mix = GFX.mix, bay = GFX.bayer;
  function mk(w, h) { const c = document.createElement("canvas"); c.width = w || 16; c.height = h || 16; return c; }
  function P(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function dith(g, x, y, w, h, c, ph) { g.fillStyle = c; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (((x + i + y + j + (ph || 0)) & 1) === 0) g.fillRect(x + i, y + j, 1, 1); }
  const H = GFX.hash;
  const lite = (c, t) => mix(c, "#fff6dc", t), dark = (c, t) => mix(c, "#1a1238", t);
  // wall materials, lit from the upper left
  function wallMat(g, st, v) {
    const m = st.wall, c = st.wc, d = st.wd, L = st.wl || lite(c, 0.35);
    if (m === "brick") {
      P(g, 0, 0, 16, 16, dark(d, 0.15));
      for (let r = 0; r < 4; r++) for (let b = -1; b < 3; b++) {
        const x = b * 8 + (r % 2 ? 4 : 0), y = r * 4, t = H(b + 3, r, v + 200), bc = t < 0.3 ? mix(c, d, 0.3) : t < 0.8 ? c : lite(c, 0.12);
        P(g, x + 1, y, 7, 3, bc); P(g, x + 1, y, 7, 1, lite(bc, 0.22)); P(g, x + 7, y + 1, 1, 2, dark(bc, 0.25)); if (t > 0.9) P(g, x + 3, y + 1, 1, 1, dark(bc, 0.15));
      }
    } else if (m === "siding") {
      // lap siding: each board's lower lip throws a thin shadow on the board below
      for (let y = 0; y < 16; y += 4) { P(g, 0, y, 16, 4, c); P(g, 0, y, 16, 1, dark(d, 0.1)); P(g, 0, y + 1, 16, 1, L); dith(g, 0, y + 3, 16, 1, mix(c, d, 0.5)); }
      for (let i = 0; i < 2; i++) { const x = Math.floor(H(i, v, 201) * 15), y = 1 + 4 * Math.floor(H(i, v, 202) * 4); P(g, x, y + 1, 1, 2, mix(c, d, 0.5)); }
    } else if (m === "stone") {
      P(g, 0, 0, 16, 16, dark(d, 0.2));
      for (const [x, y, w] of [[0, 0, 7], [8, 0, 8], [0, 5, 4], [5, 5, 7], [13, 5, 3], [0, 10, 9], [10, 10, 6]]) {
        const t = H(x, y, v + 203), bc = t < 0.33 ? mix(c, d, 0.25) : t < 0.8 ? c : lite(c, 0.12), h = y === 10 ? 6 : 4;
        P(g, x, y, w - 1, h, bc); P(g, x, y, w - 1, 1, lite(bc, 0.3)); P(g, x, y, 1, h, lite(bc, 0.15)); P(g, x + w - 2, y + 1, 1, h - 1, dark(bc, 0.2)); P(g, x + 1, y + h - 1, w - 2, 1, dark(bc, 0.25));
      }
    } else if (m === "stucco") {
      P(g, 0, 0, 16, 16, c);
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const n = H(x, y, v + 204); if (n < 0.1) P(g, x, y, 1, 1, mix(c, d, 0.6)); else if (n > 0.93) P(g, x, y, 1, 1, lite(c, 0.25)); else if (n < 0.24 && bay(x, y) < 0.5) P(g, x, y, 1, 1, mix(c, d, 0.3)); }
    } else if (m === "metal") {
      for (let x = 0; x < 16; x++) { const k = x % 3; P(g, x, 0, 1, 16, k === 0 ? L : k === 1 ? c : d); }
      P(g, 0, 7, 16, 1, dark(d, 0.25)); P(g, 0, 8, 16, 1, L);
    } else { P(g, 0, 0, 16, 16, c); }
    P(g, 0, 15, 16, 1, dark(d, 0.45)); dith(g, 0, 14, 16, 1, dark(d, 0.2));
  }
  function roof(g, st, v, pos) {
    const c = st.rc, d = st.rd, l = st.rl, dd = dark(d, 0.35);
    P(g, 0, 0, 16, 16, c);
    for (let y = 0; y < 16; y += 4) {
      P(g, 0, y, 16, 1, l); dith(g, 0, y + 1, 16, 1, mix(c, l, 0.5), y / 4); P(g, 0, y + 3, 16, 1, d);
      for (let x = (y / 4) % 2 ? 0 : 3; x < 16; x += 6) { P(g, x, y + 1, 1, 2, d); P(g, x + 1, y + 1, 1, 2, lite(c, 0.1)); }
      for (let i = 0; i < 2; i++) if (H(i, y, v + 210) < 0.35) P(g, Math.floor(H(i, y, v + 211) * 15), y + 2, 2, 1, mix(c, d, 0.5));
    }
    if (pos.bottom) { dith(g, 0, 11, 16, 1, dd); P(g, 0, 12, 16, 1, dd); P(g, 0, 13, 16, 1, l); P(g, 0, 14, 16, 1, d); P(g, 0, 15, 16, 1, dark(d, 0.55)); }
    if (pos.top) { P(g, 0, 0, 16, 2, l); P(g, 0, 0, 16, 1, lite(l, 0.35)); P(g, 0, 2, 16, 1, d); }
    if (pos.left) { P(g, 0, 0, 1, 16, lite(l, 0.2)); P(g, 1, 0, 1, 16, l); }
    if (pos.right) { P(g, 15, 0, 1, 16, dd); dith(g, 14, 0, 1, 16, d); }
  }
  function windowT(g, st, v) {
    wallMat(g, st, v);
    if (st.shutter) { for (const x of [1, 13]) { P(g, x, 3, 2, 9, st.shutter); P(g, x, 3, 2, 1, lite(st.shutter, 0.3)); for (let y = 5; y < 12; y += 2) P(g, x, y, 2, 1, dark(st.shutter, 0.3)); } }
    GFX.winFrame(g, st.trim, st.glass, st.trim);
  }
  function doorT(g, st) {
    wallMat(g, st, 0);
    const tr = st.trim, dc = st.door;
    P(g, 1, 0, 14, 16, dark(tr, 0.55)); P(g, 2, 1, 12, 15, tr); P(g, 2, 1, 12, 1, lite(tr, 0.3)); P(g, 13, 1, 1, 15, dark(tr, 0.25));
    P(g, 3, 2, 10, 14, dc); P(g, 3, 2, 10, 1, dark(dc, 0.45)); P(g, 3, 2, 1, 14, dark(dc, 0.3));
    for (const x of [4, 9]) { P(g, x, 4, 3, 4, dark(dc, 0.18)); P(g, x, 4, 3, 1, dark(dc, 0.4)); P(g, x, 7, 3, 1, lite(dc, 0.25)); P(g, x, 10, 3, 3, dark(dc, 0.18)); P(g, x, 10, 3, 1, dark(dc, 0.4)); P(g, x, 12, 3, 1, lite(dc, 0.25)); }
    P(g, 11, 9, 2, 2, "#d8a830"); P(g, 11, 9, 1, 1, "#fff0a0");
    P(g, 1, 15, 14, 1, "#9a9a94"); P(g, 1, 15, 14, 1, "#9a9a94"); P(g, 2, 15, 12, 1, "#b4b4ac");
  }
  GFX.buildingTile = function (name, st, v, pos) {
    const xm = name === "roof" && pos && pos.bottom && GFX._holiday() === "christmas";
    const key = (name === "roof" ? GFX._sk() + (xm ? "xm:" : "") : "") + name + ":" + st.id + ":" + (v % 4) + ":" + (pos ? (pos.top ? 1 : 0) + (pos.bottom ? 2 : 0) + (pos.left ? 4 : 0) + (pos.right ? 8 : 0) : 0);
    let c = cache.get(key); if (c) return c; c = mk(); const g = c.getContext("2d");
    if (name === "roof") { roof(g, st, v, pos || {}); if (GFX._sk()) GFX._roofSnow(g, pos || {}); if (xm) GFX._bulbs(g, 0, false); } else if (name === "window") windowT(g, st, v); else if (name === "door") doorT(g, st); else wallMat(g, st, v);
    cache.set(key, c); return c;
  };
  // sign plaques over doors
  const ICONS = {
    cup: ["..####..", ".#....##", ".#....#.#", ".#....##", "..####..", "########"],
    cross: ["...##...", "...##...", ".######.", "...##...", "...##...", "...##..."],
    bread: ["..####..", ".######.", "########", "########", ".######."],
    dollar: ["...#....", ".####...", "#.#.....", ".###....", "..#.#...", "####....", "..#....."],
    bed: ["#.......", "#.###...", "########", "########", "#......#"],
    wrench: ["##....##", ".##..##.", "..####..", "...##...", "...##...", "...##..."],
    cart: ["#.......", ".######.", ".#####..", ".####...", "..#..#.."],
    star: ["...#....", "..###...", "#######.", ".#####..", ".##.##..", "#.....#."],
    book: ["######..", "#....#..", "#.##.#..", "#....#..", "######.."],
    plane: ["...#....", "..###...", "#######.", "...#....", "..###..."],
    flask: ["..##....", "..##....", ".#..#...", "#....#..", "######.."],
    scroll: ["######..", "#....#..", ".#..#...", ".#..#...", "#....#..", "######.."],
  };
  GFX.signTile = function (icon, st) {
    const key = "sign:" + icon + ":" + st.id; let c = cache.get(key); if (c) return c; c = mk(); const g = c.getContext("2d");
    const bg = st.sign || "#f0e0b0", ink = st.signInk || "#3a2010";
    P(g, 2, 13, 14, 1, "rgba(14,10,40,0.35)"); P(g, 15, 3, 1, 11, "rgba(14,10,40,0.35)");
    P(g, 1, 2, 14, 11, "#2a1a10"); P(g, 2, 3, 12, 9, bg); P(g, 2, 3, 12, 1, lite(bg, 0.45)); P(g, 2, 3, 1, 9, lite(bg, 0.25)); P(g, 13, 4, 1, 8, dark(bg, 0.2)); P(g, 3, 11, 11, 1, dark(bg, 0.2));
    P(g, 1, 2, 14, 1, "#5a3a20");
    const ic = ICONS[icon] || ICONS.star; ic.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") P(g, 4 + x, 4 + y, 1, 1, ink); }));
    cache.set(key, c); return c;
  };
  // interior walls: face (seen from the front) vs top (wall thickness from above)
  GFX.iwallTile = function (face, pal, v) {
    const key = "iw:" + face + ":" + pal.id + ":" + (v % 4); let c = cache.get(key); if (c) return c; c = mk(); const g = c.getContext("2d");
    if (face) {
      P(g, 0, 0, 16, 16, pal.paper);
      if (pal.stripe) for (let x = 2; x < 16; x += 4) { P(g, x, 3, 1, 9, pal.stripe); dith(g, x + 1, 3, 1, 9, mix(pal.paper, pal.stripe, 0.5)); }
      else for (let y = 4; y < 12; y += 4) for (let x = (y / 4) % 2 ? 2 : 6; x < 16; x += 8) { P(g, x, y, 1, 1, dark(pal.paper, 0.12)); P(g, x - 1, y + 1, 3, 1, dark(pal.paper, 0.08)); }
      // crown molding with a soft shadow under it
      P(g, 0, 0, 16, 2, pal.trim); P(g, 0, 0, 16, 1, lite(pal.trim, 0.35)); P(g, 0, 2, 16, 1, dark(pal.paper, 0.2)); dith(g, 0, 3, 16, 1, dark(pal.paper, 0.1));
      // wainscot with a lit rail and panel bevels
      P(g, 0, 11, 16, 5, pal.base); P(g, 0, 11, 16, 1, lite(pal.trim, 0.4)); P(g, 0, 12, 16, 1, pal.trim);
      for (const x of [1, 9]) { P(g, x, 13, 6, 1, dark(pal.base, 0.3)); P(g, x, 14, 6, 1, lite(pal.base, 0.15)); }
      P(g, 0, 15, 16, 1, dark(pal.base, 0.45));
    } else {
      P(g, 0, 0, 16, 16, pal.top); for (let i = 0; i < 10; i++) P(g, 2 + Math.floor(H(i, v, 220) * 12), 2 + Math.floor(H(i, v, 221) * 12), 1, 1, mix(pal.top, pal.topl, 0.5));
      P(g, 0, 0, 16, 1, lite(pal.topl, 0.2)); P(g, 0, 0, 1, 16, pal.topl); P(g, 1, 1, 14, 1, pal.topl);
      P(g, 15, 0, 1, 16, dark(pal.top, 0.4)); P(g, 0, 15, 16, 1, dark(pal.top, 0.3));
    }
    cache.set(key, c); return c;
  };
  GFX.chestTile = function (open) {
    const key = "chest:" + open; let c = cache.get(key); if (c) return c; c = mk(); const g = c.getContext("2d");
    GFX.blob(g, 8.5, 14.5, 7, 1.6, 0.45);
    if (!open) {
      P(g, 2, 4, 12, 10, "#2a160a"); P(g, 3, 5, 10, 8, "#9a5a22"); P(g, 3, 5, 10, 3, "#c27a32"); P(g, 3, 5, 10, 1, "#e09a4a"); P(g, 3, 8, 10, 1, "#3a2010");
      dith(g, 4, 10, 8, 2, "#844a1a"); P(g, 12, 6, 1, 7, "#6a3a14");
      for (const x of [4, 10]) { P(g, x, 5, 2, 8, "#8a8a92"); P(g, x, 5, 1, 8, "#c8c8d0"); }
      P(g, 7, 7, 2, 3, "#e8b830"); P(g, 7, 7, 1, 1, "#fff2a0"); P(g, 8, 9, 1, 1, "#8a6010");
    } else {
      P(g, 2, 2, 12, 5, "#2a160a"); P(g, 3, 3, 10, 3, "#6a3a14"); P(g, 3, 3, 10, 1, "#8a5020");
      P(g, 2, 7, 12, 7, "#2a160a"); P(g, 3, 9, 10, 4, "#9a5a22"); P(g, 3, 9, 10, 1, "#c27a32"); P(g, 3, 8, 10, 1, "#120804"); dith(g, 4, 11, 8, 1, "#844a1a");
      for (const x of [4, 10]) { P(g, x, 9, 2, 4, "#8a8a92"); P(g, x, 9, 1, 4, "#c8c8d0"); }
    }
    cache.set(key, c); return c;
  };
  // terrain edge overlays: a neighbour's colour dithered in along one side (ordered dither, fading over 4px)
  const BASE = { grass: "#3a863a", field: "#7eac46", sand: "#e2c37e", snow: "#eaf0fa", dirt: "#a87c4a", forest: "#1f5028", flowers: "#3a863a", ice: "#c0dcf0" };
  GFX.terrainColor = (n) => GFX.seasonTerrain(n) || BASE[n];
  GFX.edgeTile = function (side, color) {
    const key = "edge:" + side + color; let c = cache.get(key); if (c) return c; c = mk(); const g = c.getContext("2d");
    const dens = [0.85, 0.55, 0.3, 0.12];
    for (let i = 0; i < 16; i++) for (let d = 0; d < 4; d++) {
      const [x, y] = side === "n" ? [i, d] : side === "s" ? [i, 15 - d] : side === "w" ? [d, i] : [15 - d, i];
      const wob = (H(i, d, 7) - 0.5) * 0.25;
      if (bay(x, y) < dens[d] + wob) P(g, x, y, 1, 1, color);
    }
    cache.set(key, c); return c;
  };
  // shoreline foam: two frames so the surf breathes
  GFX.shoreTile = function (side, f) {
    f = (f || 0) % 2;
    const key = "shore:" + side + f; let c = cache.get(key); if (c) return c; c = mk(); const g = c.getContext("2d");
    const px = (d, i, col) => { if (side === "n") P(g, i, d, 1, 1, col); else if (side === "s") P(g, i, 15 - d, 1, 1, col); else if (side === "w") P(g, d, i, 1, 1, col); else P(g, 15 - d, i, 1, 1, col); };
    for (let i = 0; i < 16; i++) {
      px(0, i, "#3a5a6a"); px(1, i, (i + f) % 5 === 0 ? "#b8dcf4" : "#f4fbff");
      if ((i + f * 2) % 3 !== 0) px(2, i, "#cfe8fa"); if ((i + f) % 2 === 0) px(3, i, "#8cc0ee"); if ((i * 3 + f) % 5 === 0) px(4, i, "#9ccaf2");
    }
    cache.set(key, c); return c;
  };
  // ---- cast shadows: a band along the west (wl px) and/or north (nh px) edge; solid core with a dithered rim
  GFX.castShadow = function (wl, nh, corner) {
    const key = "cs:" + wl + ":" + nh + ":" + corner; let c = cache.get(key); if (c) return c; c = mk(); const g = c.getContext("2d");
    const A = "rgba(16,10,52,0.30)";
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
      const inW = x < wl, inN = y < nh, inC = corner && x < corner && y < Math.ceil(corner / 2);
      if (!inW && !inN && !inC) continue;
      const rimW = inW && x === wl - 1, rimN = inN && y === nh - 1 && !inW;
      if ((rimW || rimN || (inC && !inW && !inN)) && (x + y) & 1) continue;
      P(g, x, y, 1, 1, A);
    }
    cache.set(key, c); return c;
  };
  // ---- small character / vehicle shadow (game-res ellipse, solid core + dithered rim)
  GFX.footShadow = function (w, h) {
    const key = "fs:" + w + ":" + h; let c = cache.get(key); if (c) return c; c = mk(w, h); const g = c.getContext("2d");
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = ((x + 0.5 - w / 2) / (w / 2)) ** 2 + ((y + 0.5 - h / 2) / (h / 2)) ** 2; if (d > 1) continue;
      if (d > 0.5 && (x + y) & 1) continue; P(g, x, y, 1, 1, d > 0.5 ? "rgba(16,10,52,0.34)" : "rgba(16,10,52,0.42)");
    }
    cache.set(key, c); return c;
  };
  // ---- light: banded radial glow at game resolution (drawn with "lighter"), 4 steps with ordered dither between them
  GFX.glow = function (r, color, peak) {
    const key = "gl:" + r + color + peak; let c = cache.get(key); if (c) return c; const s = r * 2; c = mk(s, s); const g = c.getContext("2d");
    const [R, G, B] = GFX.rgbOf(color), img = g.createImageData(s, s);
    for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r; if (d >= 1) continue;
      const t = (1 - d) * (1 - d) * 4 + (bay(x, y) - 0.5) * 0.9, k = Math.max(0, Math.min(4, Math.round(t))) / 4;
      const a = k * peak, i = (y * s + x) * 4; img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = Math.round(a * 255);
    }
    g.putImageData(img, 0, 0); cache.set(key, c); return c;
  };
  // ---- a wide warm glow with a hot core, baked into one canvas so a lamp costs one draw
  GFX.lampGlow = function (r, col, peak, r2, col2, peak2) {
    const key = "lg:" + [r, col, peak, r2, col2, peak2].join(); let c = cache.get(key); if (c) return c; c = mk(r * 2, r * 2); const g = c.getContext("2d");
    g.drawImage(GFX.glow(r, col, peak), 0, 0); g.globalCompositeOperation = "lighter"; g.drawImage(GFX.glow(r2, col2, peak2), r - r2, r - r2);
    cache.set(key, c); return c;
  };
  // ---- darkness with a lantern pool cut out (for dark interiors); w x h canvas, pool centred, banded edges
  GFX.lightPool = function (w, h, r, color, outer) {
    const key = "lp:" + w + ":" + h + ":" + r + color + outer; let c = cache.get(key); if (c) return c; c = mk(w, h); const g = c.getContext("2d");
    const [R, G, B] = GFX.rgbOf(color), img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const d = Math.hypot(x + 0.5 - w / 2, (y + 0.5 - h / 2) * 1.1) / r;
      const t = Math.max(0, Math.min(1, (d - 0.35) / 0.65)) * 4 + (bay(x, y) - 0.5) * 0.9, k = Math.max(0, Math.min(4, Math.round(t))) / 4;
      const i = (y * w + x) * 4; img.data[i] = R; img.data[i + 1] = G; img.data[i + 2] = B; img.data[i + 3] = Math.round(k * outer * 255);
    }
    g.putImageData(img, 0, 0); cache.set(key, c); return c;
  };
  // ---- lit window panes for night (overlay; same pane geometry as GFX.winFrame)
  GFX.litWindow = function (hue) {
    const key = "lw:" + hue; let c = cache.get(key); if (c) return c; c = mk(); const g = c.getContext("2d");
    const warm = hue === 1 ? ["#ffd8a0", "#ffeec8", "#e8a860"] : ["#ffe08a", "#fff4c8", "#e0a040"];
    P(g, 4, 4, 8, 7, warm[0]); P(g, 4, 4, 8, 1, warm[2]); P(g, 4, 5, 1, 6, warm[2]); P(g, 5, 8, 2, 2, warm[1]); P(g, 9, 5, 2, 2, warm[1]);
    P(g, 7, 4, 2, 7, "rgba(40,20,10,0.75)"); P(g, 4, 7, 8, 1, "rgba(40,20,10,0.75)");
    cache.set(key, c); return c;
  };
  // ---- screen-edge vignette at game resolution: 3 flat bands, no smooth gradient
  GFX.vignette = function (w, h, a) {
    const key = "vg:" + w + ":" + h + ":" + a; let c = cache.get(key); if (c) return c; c = mk(w, h); const g = c.getContext("2d");
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = Math.max(0, Math.abs(x + 0.5 - w / 2) - (w / 2 - 40)) / 40, dy = Math.max(0, Math.abs(y + 0.5 - h / 2) - (h / 2 - 32)) / 32;
      const d = Math.min(1, Math.hypot(dx, dy)), t = d * d * 3 + (bay(x, y) - 0.5) * 0.9, k = Math.max(0, Math.min(3, Math.round(t))) / 3;
      img.data[(y * w + x) * 4 + 2] = 24; img.data[(y * w + x) * 4 + 3] = Math.round(k * a * 255);
    }
    g.putImageData(img, 0, 0); cache.set(key, c); return c;
  };
})();

// ---------- v2: portraits (32x32 with moods), emote bubbles, the car ----------
(function () {
  const GFX = window.GFX, cache = new Map();
  function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function P(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  function shade(hex, f) { const n = parseInt(hex.slice(1).padEnd(6, hex.slice(1)), 16); if (hex.length === 4) { const r = parseInt(hex[1] + hex[1], 16), g = parseInt(hex[2] + hex[2], 16), b = parseInt(hex[3] + hex[3], 16); return `rgb(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)})`; } return `rgb(${Math.round(((n >> 16) & 255) * f)},${Math.round(((n >> 8) & 255) * f)},${Math.round((n & 255) * f)})`; }
  // 32x32 bust, 16-bit style: 4-tone skin/hair/cloth ramps lit from the upper left, coloured outlines, eyes with iris + catchlight
  const IRIS = ["#5a3a22", "#6a4a2a", "#3a6a9a", "#4a7a4a", "#7a5a3a", "#3a3a4a"];
  GFX.portrait = function (L, mood) {
    L = L || {}; mood = mood || "neutral";
    const key = "pt:" + JSON.stringify(L) + mood; let c = cache.get(key); if (c) return c;
    c = mk(32, 32);
    const ramp = GFX.aRamp, mixc = GFX.aMix, B = new GFX.ABuf(32, 32);
    const st = L.style || "short";
    const S = ramp(L.skin || "#f0c8a0"), H = ramp(L.hair || "#4a3020"), Sh = ramp(L.shirt || "#3a5a8a"), wh = ramp("#eef0f4"), gold = ramp("#d8b040");
    const hoodR = st === "parka" ? ramp("#d24a2a") : st === "nun" ? ramp("#22222c") : Sh;
    const capR = ramp(L.shirt === "#556b2f" ? "#8a2a2a" : "#2a3a6a");
    const seed = GFX.strSeed((L.hair || "") + (L.skin || "") + (L.shirt || ""));
    const iris = ramp(IRIS[seed % IRIS.length]);
    const DK = [26, 16, 28, 255], WHT = [246, 244, 240, 255], LIP = mixc(S.b, [176, 64, 70, 255], 0.5), LIPD = mixc(S.dk, [120, 30, 40, 255], 0.4);
    const BLUSH = mixc(S.b, [236, 110, 120, 255], 0.35);
    const px = (x, y, col, R) => B.raw(x, y, col, R || S);
    // ---- shoulders + neck
    B.p(4, 26, 24, 6, Sh, "b"); B.p(6, 24, 20, 2, Sh, "b"); B.p(2, 28, 28, 4, Sh, "b");
    B.p(6, 24, 7, 1, Sh, "hi"); B.p(4, 26, 4, 2, Sh, "lt"); B.p(2, 28, 3, 4, Sh, "lt"); B.p(22, 24, 4, 2, Sh, "sh"); B.p(24, 26, 4, 6, Sh, "sh"); B.p(28, 28, 2, 4, Sh, "dk");
    B.p(9, 29, 1, 3, Sh, "sh"); B.p(22, 29, 1, 3, Sh, "dk");
    B.p(13, 20, 6, 5, S, "sh"); B.p(13, 20, 6, 1, S, "dk"); B.p(17, 21, 2, 4, S, "dk");
    if (st === "coat" || st === "parka" || st === "uniform") { B.p(13, 24, 6, 8, Sh, "dk"); B.p(14, 24, 4, 3, wh, st === "coat" ? "lt" : "sh"); B.p(12, 24, 1, 6, Sh, "hi"); B.p(19, 24, 1, 6, Sh, "sh"); }
    else { B.p(13, 24, 6, 1, S, "sh"); B.p(14, 25, 4, 1, S, "dk"); B.p(12, 24, 1, 2, Sh, "hi"); B.p(19, 24, 1, 2, Sh, "sh"); }
    if (st === "robe") { B.p(14, 24, 4, 2, wh, "b"); B.p(15, 24, 2, 1, wh, "hi"); }
    if (st === "uniform") { B.p(4, 28, 24, 1, gold, "b"); B.p(22, 26, 2, 2, gold, "hi"); B.p(6, 24, 4, 1, gold, "lt"); B.p(22, 24, 4, 1, gold, "sh"); }
    if (st === "parka") { B.p(2, 25, 28, 3, wh, "b"); B.p(2, 25, 10, 1, wh, "hi"); B.p(22, 26, 8, 2, wh, "sh"); }
    if (st === "nun") { B.p(2, 22, 28, 10, hoodR, "b"); B.p(24, 22, 6, 10, hoodR, "sh"); B.p(11, 23, 10, 3, wh, "b"); B.p(11, 23, 4, 1, wh, "hi"); B.p(18, 24, 3, 2, wh, "sh"); }
    // ---- head: rounded, lit from the upper left
    const rows = { 6: [10, 21], 7: [9, 22], 18: [9, 22], 19: [10, 21], 20: [11, 20], 21: [13, 18] };
    for (let y = 6; y <= 21; y++) { const [a, b] = rows[y] || [8, 23]; B.p(a, y, b - a + 1, 1, S, "b"); }
    B.p(21, 8, 2, 11, S, "sh"); B.p(23, 9, 1, 9, S, "sh"); B.p(20, 18, 2, 1, S, "sh"); B.p(11, 20, 9, 1, S, "sh"); B.p(13, 21, 6, 1, S, "sh"); B.p(19, 19, 3, 1, S, "sh");
    B.p(10, 8, 4, 2, S, "lt"); B.p(9, 10, 2, 5, S, "lt"); B.p(11, 8, 2, 1, S, "hi"); B.p(10, 15, 2, 2, S, "lt");
    B.p(7, 12, 1, 4, S, "b"); B.p(7, 14, 1, 1, S, "sh"); B.p(24, 12, 1, 4, S, "sh"); B.p(24, 13, 1, 2, S, "dk");
    // ---- hair / headwear
    const crown = () => {
      B.p(11, 2, 10, 1, H, "b"); B.p(9, 3, 14, 1, H, "b"); B.p(8, 4, 16, 1, H, "b"); B.p(7, 5, 18, 3, H, "b");
      B.p(7, 8, 6, 1, H, "b"); B.p(15, 8, 5, 1, H, "b"); B.p(22, 8, 3, 1, H, "sh"); B.p(8, 9, 3, 1, H, "b"); B.p(16, 9, 3, 1, H, "sh");
      B.p(7, 8, 2, 6, H, "b"); B.p(23, 8, 2, 6, H, "sh"); B.p(24, 9, 1, 4, H, "dk");
      B.p(12, 2, 4, 1, H, "hi"); B.p(10, 3, 5, 1, H, "hi"); B.p(9, 4, 3, 1, H, "lt"); B.p(8, 5, 2, 2, H, "lt"); B.p(16, 4, 3, 1, H, "lt");
      B.p(20, 3, 3, 1, H, "sh"); B.p(21, 4, 3, 4, H, "sh"); B.p(19, 6, 2, 2, H, "sh"); B.p(13, 7, 2, 1, H, "sh"); B.p(10, 9, 1, 1, H, "sh"); B.p(18, 9, 1, 1, H, "dk");
      B.p(12, 8, 3, 1, S, "sh"); B.p(20, 8, 2, 1, S, "sh");
    };
    if (st === "bald") {
      B.p(11, 3, 10, 1, S, "lt"); B.p(9, 4, 14, 2, S, "b"); B.p(8, 6, 16, 2, S, "b"); B.p(10, 4, 4, 2, S, "hi"); B.p(20, 4, 3, 4, S, "sh");
      B.p(7, 9, 2, 6, H, "b"); B.p(23, 9, 2, 6, H, "sh"); B.p(7, 9, 1, 2, H, "lt");
    } else if (st === "nun" || st === "hood" || st === "parka") {
      const R = hoodR;
      B.p(10, 1, 12, 1, R, "b"); B.p(7, 2, 18, 2, R, "b"); B.p(5, 4, 22, 4, R, "b"); B.p(4, 8, 5, 16, R, "b"); B.p(23, 8, 5, 16, R, "b");
      B.p(11, 1, 5, 1, R, "hi"); B.p(8, 2, 6, 1, R, "hi"); B.p(6, 4, 4, 3, R, "lt"); B.p(4, 8, 2, 14, R, "lt"); B.p(21, 2, 4, 6, R, "sh"); B.p(25, 8, 3, 16, R, "sh"); B.p(27, 10, 1, 12, R, "dk");
      B.p(8, 8, 1, 14, R, "dk"); B.p(23, 8, 1, 14, R, "dk");
      if (st === "parka") { B.p(8, 6, 16, 2, wh, "b"); B.p(7, 8, 2, 15, wh, "lt"); B.p(23, 8, 2, 15, wh, "sh"); B.p(8, 6, 6, 1, wh, "hi"); B.p(9, 8, 14, 1, H, "b"); B.p(9, 8, 4, 1, H, "lt"); }
      else if (st === "nun") { B.p(8, 6, 16, 2, wh, "b"); B.p(8, 8, 1, 13, wh, "lt"); B.p(23, 8, 1, 13, wh, "sh"); B.p(8, 6, 6, 1, wh, "hi"); }
      else { B.p(9, 7, 14, 2, H, "b"); B.p(9, 7, 4, 1, H, "lt"); B.p(9, 9, 2, 1, H, "b"); B.p(20, 8, 3, 1, H, "sh"); }
    } else if (st === "cap") {
      crown();
      B.p(9, 1, 14, 1, capR, "b"); B.p(7, 2, 18, 5, capR, "b"); B.p(10, 1, 5, 1, capR, "hi"); B.p(8, 2, 6, 2, capR, "lt"); B.p(20, 2, 5, 5, capR, "sh"); B.p(15, 3, 3, 2, wh, "b");
      B.p(5, 7, 18, 2, capR, "dk"); B.p(6, 7, 8, 1, capR, "sh"); B.p(8, 9, 14, 1, S, "sh");
    } else crown();
    if (st === "long") { B.p(5, 8, 3, 18, H, "b"); B.p(24, 8, 3, 18, H, "sh"); B.p(5, 8, 1, 16, H, "lt"); B.p(6, 12, 1, 10, H, "sh"); B.p(26, 9, 1, 16, H, "dk"); B.p(5, 26, 3, 1, H, "sh"); B.p(24, 26, 3, 1, H, "dk"); }
    if (st === "bun") { B.p(12, 0, 8, 3, H, "b"); B.p(13, 0, 4, 1, H, "hi"); B.p(12, 1, 2, 1, H, "lt"); B.p(18, 1, 2, 2, H, "sh"); }
    // ---- eyes + brows (by mood)
    const ey = 12, EX = [10, 18], brow = mixc(H.dk, DK, 0.3);
    const eye = (x, open) => {
      if (open === 0) { px(x, ey + 1, DK); px(x + 1, ey + 2, DK); px(x + 2, ey + 2, DK); px(x + 3, ey + 1, DK); return; }      // ^ closed, smiling
      if (open === -1) { for (let i = 0; i < 4; i++) px(x + i, ey + 1, DK); px(x + 1, ey + 2, iris.dk); px(x + 2, ey + 2, iris.b); for (let i = 0; i < 4; i++) px(x + i, ey + 3, S.sh); return; } // heavy lids
      const tall = open === 2;
      for (let i = 0; i < 4; i++) px(x + i, ey, DK);
      px(x, ey + 1, WHT); px(x + 1, ey + 1, iris.b); px(x + 2, ey + 1, iris.dk); px(x + 3, ey + 1, WHT);
      px(x, ey + 2, mixc(WHT, S.sh, 0.4)); px(x + 1, ey + 2, iris.dk); px(x + 2, ey + 2, iris.dk); px(x + 3, ey + 2, mixc(WHT, S.sh, 0.4));
      px(x + 2, ey + 1, WHT);
      if (tall) { px(x, ey + 3, WHT); px(x + 1, ey + 3, iris.b); px(x + 2, ey + 3, iris.b); px(x + 3, ey + 3, WHT); px(x, ey - 1, S.b); }
    };
    const browLine = (pts) => pts.forEach(([x, y]) => px(x, y, brow, H));
    if (mood === "happy") { eye(EX[0], 0); eye(EX[1], 0); browLine([[10, 9], [11, 9], [12, 9], [19, 9], [20, 9], [21, 9]]); B.p(9, 15, 3, 1, S, "b"); px(9, 15, BLUSH); px(10, 15, BLUSH); px(21, 15, BLUSH); px(22, 15, BLUSH); }
    else if (mood === "tired") { eye(EX[0], -1); eye(EX[1], -1); browLine([[10, 10], [11, 10], [12, 10], [19, 10], [20, 10], [21, 10]]); }
    else if (mood === "surprised") { eye(EX[0], 2); eye(EX[1], 2); browLine([[10, 8], [11, 8], [12, 8], [13, 8], [18, 8], [19, 8], [20, 8], [21, 8]]); }
    else {
      eye(EX[0], 1); eye(EX[1], 1);
      if (mood === "sad") { browLine([[10, 10], [11, 10], [12, 9], [13, 9], [18, 9], [19, 9], [20, 10], [21, 10]]); }
      else if (mood === "angry") { browLine([[10, 9], [11, 9], [12, 10], [13, 10], [18, 10], [19, 10], [20, 9], [21, 9]]); for (const x of EX) for (let i = 0; i < 4; i++) px(x + i, ey + 1, i === 1 || i === 2 ? iris.dk : DK); }
      else browLine([[10, 9], [11, 9], [12, 9], [13, 9], [18, 9], [19, 9], [20, 9], [21, 9]]);
    }
    // ---- nose + mouth
    px(16, 13, S.lt); px(16, 14, S.sh); px(16, 15, S.sh); px(15, 16, S.sh); px(16, 16, S.dk); px(17, 15, S.sh);
    if (mood === "happy") { px(13, 17, LIPD); for (let x = 14; x < 18; x++) px(x, 18, LIPD); px(18, 17, LIPD); px(15, 19, LIP); px(16, 19, LIP); }
    else if (mood === "sad") { px(14, 18, LIPD); px(15, 18, LIPD); px(16, 18, LIPD); px(17, 18, LIPD); px(13, 19, LIPD); px(18, 19, LIPD); px(15, 19, LIP); }
    else if (mood === "angry") { for (let x = 13; x < 19; x++) px(x, 18, LIPD); for (let x = 14; x < 18; x++) px(x, 19, S.sh); }
    else if (mood === "surprised") { px(15, 17, LIPD); px(16, 17, LIPD); px(14, 18, LIPD); px(15, 18, DK); px(16, 18, DK); px(17, 18, LIPD); px(15, 19, LIPD); px(16, 19, LIPD); }
    else if (mood === "tired") { px(14, 18, LIPD); px(15, 18, LIPD); px(16, 18, LIPD); }
    else { for (let x = 14; x < 18; x++) px(x, 18, LIPD); px(15, 19, LIP); px(16, 19, LIP); }
    if (mood === "sad") { px(21, 15, [154, 208, 240, 255]); px(21, 16, [120, 180, 230, 255]); }
    if (L.acc && [].concat(L.acc).includes("glasses")) { // X1: signature glasses (thin frames, a catchlight on each lens)
      const FR = [58, 46, 58, 255];
      for (const x0 of [9, 17]) { for (let i = 0; i < 6; i++) { px(x0 + i, 11, FR); px(x0 + i, 16, FR); } for (let j = 12; j < 16; j++) { px(x0, j, FR); px(x0 + 5, j, FR); } px(x0 + 1, 12, [236, 244, 255, 255]); }
      px(15, 12, FR); px(16, 12, FR); px(8, 12, FR); px(23, 12, FR);
    }
    if (st === "beard") {
      B.p(9, 16, 2, 4, H, "b"); B.p(21, 16, 2, 4, H, "sh"); B.p(10, 19, 12, 3, H, "b"); B.p(12, 22, 8, 2, H, "b"); B.p(14, 24, 4, 1, H, "sh");
      B.p(13, 17, 6, 1, H, "b"); B.p(13, 17, 2, 1, H, "lt"); B.p(10, 19, 3, 2, H, "lt"); B.p(18, 19, 4, 3, H, "sh"); B.p(16, 22, 4, 2, H, "sh"); px(12, 20, H.hi, H); px(14, 22, H.hi, H);
      for (let x = 14; x < 18; x++) px(x, 18, mood === "happy" ? WHT : LIPD);
    }
    B.outline();
    B.render(c.getContext("2d"), false);
    cache.set(key, c); return c;
  };
  const EM = {
    "!": ["..##..", "..##..", "..##..", "..##..", "......", "..##.."],
    "?": [".####.", "##..##", "...##.", "..##..", "......", "..##.."],
    "...": ["......", "......", "......", "......", "......", "#.#.#."],
    heart: [".#..#.", "######", "######", ".####.", "..##..", "......"],
    sweat: ["...#..", "..##..", ".####.", ".####.", "..##..", "......"],
    anger: ["#.##.#", ".#..#.", "#....#", "#....#", ".#..#.", "#.##.#"],
    music: ["..####", "..#..#", "..#..#", "###.##", "##.###", "......"],
    zzz: ["####..", "..#...", ".#....", "####..", "...###", "....##"],
  };
  const EMC = { "!": "#d82a2a", "?": "#2a5ad8", "...": "#333", heart: "#e83a6a", sweat: "#3a8ae8", anger: "#d82a2a", music: "#8a3ac8", zzz: "#5a5a8a" };
  GFX.emote = function (kind) {
    const key = "em:" + kind; let c = cache.get(key); if (c) return c; c = mk(14, 14); const g = c.getContext("2d");
    P(g, 1, 0, 12, 1, "#111"); P(g, 0, 1, 1, 10, "#111"); P(g, 13, 1, 1, 10, "#111"); P(g, 1, 11, 12, 1, "#111"); P(g, 1, 1, 12, 10, "#fff"); P(g, 4, 12, 3, 1, "#111"); P(g, 5, 13, 1, 1, "#111"); P(g, 5, 11, 2, 1, "#fff");
    (EM[kind] || EM["!"]).forEach((row, y) => [...row].forEach((ch, x) => { if (ch === "#") P(g, 4 + x, 3 + y, 1, 1, EMC[kind] || "#111"); }));
    cache.set(key, c); return c;
  };
  GFX.carSprite = function (dir) {
    const key = "carS:" + dir; let c = cache.get(key); if (c) return c; c = mk(16, 16); const g = c.getContext("2d");
    const body = "#2f5f9a", hi = "#4a80c0", glass = "#a8d8f0", dk = "#14243a";
    if (dir === "up" || dir === "down") {
      P(g, 3, 0, 10, 16, dk); P(g, 4, 1, 8, 14, body); P(g, 4, 1, 8, 1, hi);
      const f = dir === "up" ? 3 : 9; P(g, 5, f, 6, 3, glass); P(g, 5, dir === "up" ? 11 : 2, 6, 2, glass);
      P(g, 2, 3, 1, 3, "#111"); P(g, 13, 3, 1, 3, "#111"); P(g, 2, 10, 1, 3, "#111"); P(g, 13, 10, 1, 3, "#111");
      P(g, 5, dir === "up" ? 0 : 15, 2, 1, "#ffe08a"); P(g, 9, dir === "up" ? 0 : 15, 2, 1, "#ffe08a");
    } else {
      P(g, 0, 4, 16, 10, dk); P(g, 1, 5, 14, 8, body); P(g, 1, 5, 14, 1, hi);
      const f = dir === "left" ? 3 : 9; P(g, f, 6, 3, 6, glass); P(g, dir === "left" ? 11 : 2, 6, 2, 6, glass);
      P(g, 3, 14, 3, 2, "#111"); P(g, 10, 14, 3, 2, "#111");
      P(g, dir === "left" ? 0 : 15, 6, 1, 2, "#ffe08a"); P(g, dir === "left" ? 0 : 15, 10, 1, 2, "#ffe08a");
    }
    cache.set(key, c); return c;
  };
})();

// ---------- painted battle backdrops (16-bit pass). Painted once per scene + width at game resolution and cached:
// dithered sky bands, distant silhouettes, a perspective ("mode 7") ground. GFX.battleFx adds a few cheap moving pixels.
(function () {
  const GFX = window.GFX, cache = new Map(), BH = 150;
  function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  const rgb = (c) => (Array.isArray(c) ? c : GFX.aRgb(c)), mix = (a, b, t) => GFX.aMix(rgb(a), rgb(b), t);
  const BY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
  const bay = (x, y) => BY[(y & 3) * 4 + (x & 3)];
  const hash = GFX.hash;
  function vn(x, s) { const i = Math.floor(x), f = x - i, a = hash(i, 3, s), b = hash(i + 1, 3, s), u = f * f * (3 - 2 * f); return a + (b - a) * u; }
  const fbm = (x, s) => vn(x, s) * 0.6 + vn(x * 2.1, s + 7) * 0.28 + vn(x * 4.3, s + 13) * 0.12;
  function seeded(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
  // variant tint: dusk leans violet, night sinks to deep blue (silhouettes keep their shape, lose their colour)
  const TINT = { day: null, dusk: ["#4a2a5a", 0.32], night: ["#0a1030", 0.62], dim: ["#0a0a18", 0.45] };
  const SKY = {
    day: ["#2e5cc8", "#4a7ee0", "#79a8ee", "#b4d4f6", "#dceaf8"], dusk: ["#24204e", "#4a3478", "#9a4a7a", "#e07a62", "#f6b878"],
    night: ["#03051a", "#070c2a", "#0e1640", "#18245a", "#24346c"],
  };
  function ctx(g, W, kind, v, seed) {
    const C = { g, W, v, rnd: seeded(seed), meta: { stars: [], lamps: [], flames: [], leds: [], kind, v }, tc: new Map() };
    C.c = (col) => { const kk = C.v + col; let s = C.tc.get(kk); if (s) return s; const t = TINT[C.v]; const a = t ? mix(col, t[0], t[1]) : rgb(col); s = "rgb(" + a[0] + "," + a[1] + "," + a[2] + ")"; C.tc.set(kk, s); return s; };
    C.R = (x, y, w, h, col) => { g.fillStyle = C.c(col); g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    C.raw = (x, y, w, h, css) => { g.fillStyle = css; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
    // window/lamp: cool glass by day, warm light at night
    C.lit = (x, y, w, h, day) => { if (C.v === "night" || C.v === "dusk") { C.raw(x, y, w, h, C.v === "night" ? "#ffd27a" : "#ffc890"); if (C.v === "night") C.meta.lamps.push([x, y, w, h]); } else C.R(x, y, w, h, day); };
    return C;
  }
  // ---- per-pixel layers (ImageData, once per cache entry)
  function skyFill(img, W, y0, y1, stops, levels) {
    const d = img.data, cols = []; levels = levels || 10;
    for (let i = 0; i < levels; i++) { const t = (i / (levels - 1)) * (stops.length - 1), k = Math.min(stops.length - 2, Math.floor(t)); cols.push(mix(stops[k], stops[k + 1], t - k)); }
    for (let y = y0; y < y1; y++) { const v = ((y - y0) / Math.max(1, y1 - y0 - 1)) * (levels - 1), b = Math.floor(v), f = v - b;
      for (let x = 0; x < W; x++) { const c = cols[Math.min(levels - 1, f > bay(x, y) ? b + 1 : b)], k = (y * W + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } }
  }
  // perspective ground: fn(tx, tz, x, y) -> rgb; fog fades toward the horizon colour
  function ground(img, W, y0, y1, s, fn, fogCol, fogAmt) {
    const d = img.data, P = y1 - y0, fc = fogCol ? rgb(fogCol) : null;
    for (let y = y0; y < y1; y++) { const p = y - y0 + 1, tz = (P * 1.6) / (p * s), fog = fc ? Math.pow(1 - p / P, 3) * (fogAmt == null ? 0.75 : fogAmt) : 0;
      for (let x = 0; x < W; x++) { const tx = (x - W / 2) / (p * s); let c = rgb(fn(tx, tz, x, y)); if (fog > 0.02) { const q = Math.min(1, fog + (bay(x, y) - 0.5) * 0.12); c = [c[0] + (fc[0] - c[0]) * q, c[1] + (fc[1] - c[1]) * q, c[2] + (fc[2] - c[2]) * q]; }
        const k = (y * W + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255; } }
  }
  const fr = (v) => v - Math.floor(v);
  const cell = (a, b, s) => hash(Math.floor(a), Math.floor(b), s);
  function tint(img, W, y0, y1, v) { const t = TINT[v]; if (!t) return; const d = img.data, tc = rgb(t[0]); for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) { const k = (y * W + x) * 4; for (let i = 0; i < 3; i++) d[k + i] = d[k + i] + (tc[i] - d[k + i]) * t[1]; } }
  // ---- silhouette helpers
  function ridge(C, base, amp, sc, seed, col, rim, bottom) { for (let x = 0; x < C.W; x++) { const y = Math.round(base - amp * fbm(x / sc, seed)); C.R(x, y, 1, (bottom || base + 2) - y, col); if (rim) C.R(x, y, 1, 1, rim); } }
  function peaks(C, base, n, hmin, hmax, col, lit, snow, seed) {
    const r = seeded(seed), pk = []; for (let i = 0; i < n; i++) pk.push([r() * C.W, hmin + r() * (hmax - hmin), 0.7 + r() * 0.6]);
    for (let x = 0; x < C.W; x++) { let h = 0, side = 0; for (const [px, ph, sl] of pk) { const v = ph - Math.abs(x - px) * sl; if (v > h) { h = v; side = x < px ? 1 : 0; } }
      if (h <= 0) continue; const y = Math.round(base - h); C.R(x, y, 1, Math.ceil(h) + 1, side ? lit : col); if (snow && h > hmin * 0.75) C.R(x, y, 1, Math.min(4, Math.round((h - hmin * 0.75) / 3) + 1), side ? snow[0] : snow[1]); }
  }
  function tree(C, x, y, r, dark, mid, lite, trunk) { C.R(x - 1, y, 2, r + 2, trunk); for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); C.R(x - w, y - r + j, w * 2 + 1, 1, j > r / 3 ? dark : mid); } C.R(x - Math.round(r / 2), y - r - Math.round(r / 2) + 1, Math.max(1, r - 1), 1, lite); }
  function cypress(C, x, y, h, col, lit) { for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round(Math.sin((j / h) * Math.PI) * 2.6)); C.R(x - w, y - h + j, w * 2, 1, col); C.R(x - w, y - h + j, 1, 1, lit); } }
  function pine(C, x, y, h, col, lit) { C.R(x - 1, y - 3, 2, 3, "#4a3020"); for (let j = 0; j < h; j++) { const w = Math.round(((j % 4) + j / 2.2) * 0.8) + 1; C.R(x - w, y - 3 - h + j, w * 2, 1, col); C.R(x - w, y - 3 - h + j, 1, 1, lit); } }
  function cloud(C, x, y, w, lite, shade) { const r = seeded(Math.round(x * 31 + y)); for (let i = 0; i < 5; i++) { const cx = x + (i / 4) * w, rr = 3 + Math.round(r() * (w / 6)); for (let j = -rr; j <= 0; j++) { const ww = Math.round(Math.sqrt(rr * rr - j * j)); C.R(cx - ww, y + j, ww * 2, 1, j > -2 ? shade : lite); } } C.R(x - 2, y, w + 6, 1, shade); }
  function house(C, x, base, w, h, wall, roof, roofDk) { C.R(x, base - h, w, h, wall); C.R(x + w - 2, base - h, 2, h, mix(wall, "#000", 0.25)); const rh = Math.round(w / 2.6); for (let j = 0; j < rh; j++) { const o = Math.round(((j + 1) * (w / 2 + 2)) / rh); C.R(x + w / 2 - o, base - h - rh + j + 1, o * 2, 1, j === rh - 1 ? roofDk : roof); } for (let i = 3; i < w - 4; i += 6) C.lit(x + i, base - h + 3, 2, 3, "#9ab8d8"); }
  function stars(C, y1, n) { for (let i = 0; i < n; i++) { const x = Math.floor(C.rnd() * C.W), y = Math.floor(C.rnd() * y1), b = C.rnd(); C.raw(x, y, 1, 1, b > 0.85 ? "#ffffff" : b > 0.5 ? "#c8d4ff" : "#7a88c0"); if (b > 0.6) C.meta.stars.push([x, y]); } }
  function moon(C, x, y) { for (let j = -5; j <= 5; j++) { const w = Math.round(Math.sqrt(30 - j * j)); C.raw(x - w, y + j, w * 2 + 1, 1, "#f2eed8"); } C.raw(x + 1, y - 3, 3, 2, "#d8d2b8"); C.raw(x - 3, y + 1, 2, 2, "#d8d2b8"); C.raw(x + 3, y - 4, 3, 9, "rgba(0,0,0,0)"); }
  function sun(C, x, y, r, core, halo) { for (let j = -r - 3; j <= r + 3; j++) { const w = Math.round(Math.sqrt(Math.max(0, (r + 3) * (r + 3) - j * j))); C.raw(x - w, y + j, w * 2 + 1, 1, halo); } for (let j = -r; j <= r; j++) { const w = Math.round(Math.sqrt(r * r - j * j)); C.raw(x - w, y + j, w * 2 + 1, 1, core); } }
  function arch(C, x, top, w, h, col) { const r = Math.floor(w / 2); for (let j = 0; j < r; j++) { const ww = Math.round(Math.sqrt(r * r - (r - j) * (r - j))); C.R(x + r - ww, top + j, ww * 2 + (w % 2), 1, col); } C.R(x, top + r, w, h - r, col); }
  function shelfWall(C, y0, y1, wood, woodDk, books, seed) {
    const r = seeded(seed); C.R(0, y0, C.W, y1 - y0, woodDk);
    for (let y = y0 + 3; y < y1 - 6; y += 12) { let x = 0; while (x < C.W) { const bw = 1 + Math.floor(r() * 3), bh = 7 + Math.floor(r() * 3), col = books[Math.floor(r() * books.length)]; if (r() < 0.08) { x += 3; continue; } C.R(x, y + 10 - bh, bw, bh, col); C.R(x, y + 10 - bh, 1, bh, mix(col, "#fff", 0.18)); if (bw > 1 && r() < 0.5) C.R(x, y + 12 - bh, bw, 1, mix(col, "#e8c870", 0.5)); x += bw; } C.R(0, y + 10, C.W, 2, wood); C.R(0, y + 12, C.W, 1, "#1a0e08"); }
    for (let x = 0; x < C.W; x += 64) { C.R(x, y0, 3, y1 - y0, wood); C.R(x + 3, y0, 1, y1 - y0, "#1a0e08"); }
  }
  // ---- the scenes. Each paints sky/wall + ground per pixel, then silhouettes on top.
  const S = {};
  const OUT = { hz: 72 };
  // ground depth tz runs ~6 at the bottom edge, ~12 mid-ground, ~25 just behind the foes, 100+ near the horizon
  function outdoor(C, img, stops, groundFn, fogCol, fogAmt) { const W = C.W; skyFill(img, W, 0, OUT.hz, stops, 12); ground(img, W, OUT.hz, BH, 0.26, groundFn, fogCol, fogAmt); tint(img, W, OUT.hz, BH, C.v === "night" ? "night" : C.v === "dusk" ? "dusk" : "day"); C.g.putImageData(img, 0, 0); }
  const skyFor = (C, day) => (C.v === "day" ? day : SKY[C.v]);
  const grassFn = (base, dark, lite) => (tx, tz) => { const n = cell(tx * 3, tz * 3, 5); return n > 0.86 ? dark : n < 0.1 ? lite : fr(tx * 0.5 + 0.25 * cell(0, tz * 1.5, 9)) < 0.5 ? base : mix(base, dark, 0.25); };
  const TOWNGRASS = grassFn("#4e9a3e", "#3a7a30", "#7ab85a");
  S.town = (C, img) => {
    const W = C.W, hz = OUT.hz;
    outdoor(C, img, skyFor(C, SKY.day), (tx, tz) => { if ((tz > 15 && tz < 18) || (tz > 34 && tz < 42)) return fr(tx * 0.7) < 0.06 || fr(tz * 0.6) < 0.12 ? "#7e7e78" : "#a2a29a"; if (tz >= 18 && tz <= 34) { if (Math.abs(tz - 25) < 0.55 && fr(tx * 0.22) < 0.5) return "#e8d870"; return cell(tx * 6, tz * 3, 2) > 0.9 ? "#4a4b52" : "#56575f"; } return TOWNGRASS(tx, tz); }, "#a8c8a0");
    if (C.v === "night") stars(C, hz - 20, 60);
    if (C.v === "day") { cloud(C, W * 0.12, 18, 30, "#ffffff", "#c8d8f0"); cloud(C, W * 0.62, 30, 22, "#f4f8ff", "#bccce8"); cloud(C, W * 0.86, 12, 18, "#ffffff", "#c8d8f0"); } else if (C.v === "night") moon(C, W * 0.8, 18);
    ridge(C, hz - 6, 16, 50, 11, "#7aa0b8", null, hz);
    ridge(C, hz - 2, 10, 26, 12, "#4f8a5a", "#6aa070", hz);
    const r = seeded(77), walls = ["#e8e0d0", "#d8c0a0", "#c8d0d8", "#e0d0b0"], roofs = [["#b83a32", "#7a2420"], ["#4a5a7a", "#2a3450"], ["#6a4a3a", "#43302a"], ["#3a6a4a", "#24442e"]];
    for (let x = -10; x < W; x += 28 + Math.floor(r() * 18)) { const k = Math.floor(r() * 4); if (r() < 0.35) tree(C, x + 8, hz - 8, 6, "#2a5a2a", "#3a7a36", "#5a9a4a", "#4a3020"); else house(C, x, hz, 18 + Math.floor(r() * 8), 9 + Math.floor(r() * 5), walls[k], roofs[k][0], roofs[k][1]); }
    C.R(0, hz, W, 1, "#3a6a30");
  };
  const RURALGRASS = grassFn("#56a044", "#3e8032", "#86c060");
  S.rural = (C, img) => {
    const W = C.W, hz = OUT.hz;
    outdoor(C, img, skyFor(C, SKY.day), (tx, tz) => { if (tz > 34) return fr(tx * 0.9) < 0.45 ? "#a8b050" : "#7a8a38"; return RURALGRASS(tx, tz); }, "#b8d0b0");
    if (C.v === "night") { stars(C, hz - 20, 70); moon(C, W * 0.22, 20); } else if (C.v === "day") { cloud(C, W * 0.3, 16, 34, "#ffffff", "#c8d8f0"); cloud(C, W * 0.75, 26, 24, "#ffffff", "#c8d8f0"); }
    peaks(C, hz - 4, 5, 14, 30, "#6a88a8", "#86a2c0", null, 4);
    ridge(C, hz - 2, 12, 40, 21, "#5a9050", "#78a868", hz);
    const r = seeded(31); for (let x = 6; x < W; x += 14 + Math.floor(r() * 30)) tree(C, x, hz - 6, 4 + Math.floor(r() * 3), "#2a5a2a", "#3a7a36", "#5a9a4a", "#4a3020");
    const bx = Math.round(W * 0.68); C.R(bx, hz - 14, 18, 14, "#a8382e"); C.R(bx + 15, hz - 14, 3, 14, "#7a2a22"); for (let j = 0; j < 6; j++) C.R(bx - 1 + j, hz - 20 + j, 20 - j * 2, 1, "#5a3a30"); C.R(bx + 6, hz - 8, 6, 8, "#5a2018"); C.R(bx + 20, hz - 22, 6, 22, "#c8c8c0"); C.R(bx + 24, hz - 22, 2, 22, "#9a9a92"); C.R(bx + 20, hz - 24, 6, 2, "#8a8a90");
    for (let x = 0; x < W; x += 8) C.R(x, hz + 4, 1, 4, "#8a6a42"); C.R(0, hz + 5, W, 1, "#a8845a");
  };
  S.night = (C, img) => { // ridge country after dark: antenna masts, a far-off town
    const W = C.W, hz = OUT.hz;
    skyFill(img, W, 0, hz, SKY.night, 12); ground(img, W, hz, BH, 0.26, grassFn("#1e3a2a", "#142a1e", "#2a4a34"), "#1a2440", 0.6); C.g.putImageData(img, 0, 0);
    stars(C, hz - 10, 110); moon(C, W * 0.16, 22);
    ridge(C, hz - 4, 22, 60, 41, "#141a34", "#1e2648", hz);
    for (let x = 4; x < W; x += 5) if (hash(x, 1, 2) < 0.4) { C.raw(x, hz - 3 - Math.floor(hash(x, 2, 2) * 4), 1, 1, "#ffd27a"); }
    ridge(C, hz + 2, 8, 30, 43, "#0e1428", null, hz + 3);
    for (const fx of [0.38, 0.58, 0.9]) { const x = Math.round(W * fx), h = 40 + Math.round(fx * 12); for (let j = 0; j < h; j++) { const w = Math.round(1 + (j / h) * 4); C.raw(x - w, hz - h + j, 1, 1, "#2a3050"); C.raw(x + w, hz - h + j, 1, 1, "#2a3050"); if (j % 5 === 0) C.raw(x - w, hz - h + j, w * 2 + 1, 1, "#2a3050"); } C.raw(x, hz - h - 4, 1, 4, "#3a4060"); C.meta.lamps.push([x - 1, hz - h - 6, 3, 2, "blink"]); }
  };
  S.city = (C, img) => { // the capital: a domed hall, an obelisk, office blocks
    const W = C.W, hz = OUT.hz;
    outdoor(C, img, skyFor(C, ["#3a62c0", "#6a8ad8", "#a8b8e0", "#e0d0c8", "#f0dcc0"]), (tx, tz) => { if (tz < 9.5 || tz > 44) return fr(tx * 0.8) < 0.06 || fr(tz * 0.45) < 0.1 ? "#8a867c" : "#b0aca0"; if (tz < 10.5 || tz > 43) return "#d8d4c8"; if (Math.abs(tz - 21) < 0.6 && fr(tx * 0.2) < 0.55) return "#f0e8d0"; return cell(tx * 6, tz * 3, 3) > 0.9 ? "#4a4c56" : "#5a5c66"; }, "#9aa0b8");
    if (C.v === "night") { stars(C, hz - 30, 40); moon(C, W * 0.88, 16); } else if (C.v === "day") cloud(C, W * 0.2, 14, 28, "#ffffff", "#ccd4e8");
    const r = seeded(9); for (let x = 0; x < W; x += 10 + Math.floor(r() * 10)) { const h = 14 + Math.floor(r() * 26), w = 9 + Math.floor(r() * 8); C.R(x, hz - h, w, h, "#8a92ac"); C.R(x + w - 2, hz - h, 2, h, "#727a94"); for (let j = hz - h + 3; j < hz - 3; j += 4) for (let i = x + 2; i < x + w - 3; i += 3) if (hash(i, j, 4) < 0.55) C.lit(i, j, 1, 2, "#b8c8e0"); }
    const dx = Math.round(W * 0.34); // domed hall
    C.R(dx - 34, hz - 16, 68, 16, "#e8e4d8"); C.R(dx - 34, hz - 16, 68, 2, "#f8f4e8"); for (let i = dx - 32; i < dx + 32; i += 5) C.R(i, hz - 13, 2, 12, "#c8c4b8");
    C.R(dx - 12, hz - 26, 24, 10, "#e0dccf"); for (let i = dx - 11; i < dx + 11; i += 3) C.R(i, hz - 25, 1, 8, "#b8b4a8");
    for (let j = 0; j < 14; j++) { const w = Math.round(Math.sqrt(14 * 14 - (14 - j) * (14 - j))); C.R(dx - w, hz - 40 + j, w * 2, 1, j < 4 ? "#f8f6ee" : "#e8e4d8"); C.R(dx + w - 3, hz - 40 + j, 3, 1, "#c4c0b4"); }
    C.R(dx - 2, hz - 46, 4, 6, "#e8e4d8"); C.R(dx - 1, hz - 49, 2, 3, "#d0ccc0");
    const ox = Math.round(W * 0.74); for (let j = 0; j < 50; j++) { const w = j < 4 ? Math.ceil(j / 2) : 3; C.R(ox - w, hz - 50 + j, w * 2, 1, "#ece8dc"); C.R(ox + w - 1, hz - 50 + j, 1, 1, "#c8c4b8"); }
    const t = seeded(5); for (let x = 2; x < W; x += 18 + Math.floor(t() * 8)) tree(C, x, hz - 5, 5, "#2a5a32", "#3a7040", "#5a9050", "#3a2a1a");
  };
  S.rome = (C, img) => { // old city: domes, umbrella pines, cypresses, terracotta roofs, cobbles
    const W = C.W, hz = OUT.hz;
    outdoor(C, img, skyFor(C, ["#3a6ec8", "#6a9ae0", "#b4c8e0", "#f0d8b0", "#f8e4c0"]), (tx, tz) => { const row = Math.floor(tz * 2), off = row % 2 ? 0.5 : 0, u = fr(tx * 2.2 + off), v = fr(tz * 2); return u < 0.08 || v < 0.1 ? "#6a5a4a" : cell(tx * 2.2 + off, tz * 2, 6) > 0.5 ? "#a8907a" : "#9a826c"; }, "#d8c0a0");
    if (C.v === "night") { stars(C, hz - 20, 60); moon(C, W * 0.7, 18); } else if (C.v === "day") cloud(C, W * 0.5, 14, 24, "#fffaf0", "#e0d0c8");
    ridge(C, hz - 8, 14, 60, 51, "#8a9ab0", null, hz);
    for (const [fx, rr] of [[0.22, 13], [0.62, 9]]) { const x = Math.round(W * fx); C.R(x - rr - 2, hz - 22, rr * 2 + 4, 22, "#e0cfb0"); for (let j = 0; j < rr; j++) { const w = Math.round(Math.sqrt(rr * rr - (rr - j) * (rr - j))); C.R(x - w, hz - 22 - rr + j, w * 2, 1, j < 3 ? "#a8b8c0" : "#8898a8"); C.R(x + w - 3, hz - 22 - rr + j, 3, 1, "#6a7a8a"); } C.R(x - 1, hz - 26 - rr, 3, 5, "#e0cfb0"); C.R(x, hz - 28 - rr, 1, 2, "#c8b090"); }
    const r = seeded(19); for (let x = -6; x < W; x += 16 + Math.floor(r() * 12)) { const h = 8 + Math.floor(r() * 10), w = 14 + Math.floor(r() * 8); C.R(x, hz - h, w, h, ["#e8c89a", "#d8a878", "#f0d8b0", "#c89870"][Math.floor(r() * 4)]); C.R(x - 1, hz - h - 2, w + 2, 2, "#b85a3a"); C.R(x - 1, hz - h - 1, w + 2, 1, "#8a3a26"); for (let i = x + 2; i < x + w - 2; i += 4) C.lit(i, hz - h + 3, 2, 3, "#6a4a3a"); }
    const bt = Math.round(W * 0.47); C.R(bt, hz - 40, 9, 40, "#e0c8a0"); C.R(bt + 7, hz - 40, 2, 40, "#b89a78"); C.R(bt + 2, hz - 36, 2, 4, "#5a3a2a"); C.R(bt + 5, hz - 36, 2, 4, "#5a3a2a"); for (let j = 0; j < 5; j++) C.R(bt + j, hz - 45 + j, 9 - j * 2, 1, "#b85a3a");
    for (const fx of [0.06, 0.4, 0.85]) cypress(C, Math.round(W * fx), hz, 26, "#24402a", "#3a5a3a");
    for (const fx of [0.3, 0.95]) { const x = Math.round(W * fx); C.R(x, hz - 14, 2, 14, "#5a4030"); C.R(x - 9, hz - 20, 20, 4, "#2e5030"); C.R(x - 7, hz - 22, 16, 2, "#3e6a3a"); C.R(x - 10, hz - 16, 22, 1, "#22401f"); }
  };
  S.levant = (C, img) => { // eastern archive town: dunes, flat roofs, a dome, palms
    const W = C.W, hz = OUT.hz;
    outdoor(C, img, skyFor(C, ["#5a92d8", "#86b4e4", "#c4d8ea", "#f2e2c4", "#fae8c8"]), (tx, tz) => { const w = Math.sin(tz * 5 + Math.sin(tx * 1.3) * 1.2); return w > 0.7 ? "#f2d8a0" : w < -0.6 ? "#c8a468" : "#e0c088"; }, "#f0dcb8");
    if (C.v === "night") { stars(C, hz - 10, 90); moon(C, W * 0.3, 16); } else sun(C, Math.round(W * 0.8), 18, 6, "#fff8e0", C.v === "dusk" ? "#ffb070" : "#fff0c0");
    ridge(C, hz - 3, 12, 70, 61, "#e0b878", "#f0d098", hz);
    const r = seeded(23); for (let x = 0; x < W; x += 12 + Math.floor(r() * 12)) { const h = 8 + Math.floor(r() * 12), w = 10 + Math.floor(r() * 10); C.R(x, hz - h, w, h, ["#e8d0a8", "#d8bc90", "#f0dcb8"][Math.floor(r() * 3)]); C.R(x + w - 2, hz - h, 2, h, "#b89a70"); C.R(x, hz - h, w, 1, "#f8ecd0"); if (r() < 0.6) C.lit(x + 3, hz - h + 3, 2, 3, "#4a3a2a"); if (r() < 0.4) { C.R(x + w / 2 - 2, hz - 4, 4, 4, "#5a4030"); C.R(x + w / 2 - 2, hz - 5, 4, 1, "#5a4030"); } }
    const dx = Math.round(W * 0.56); C.R(dx - 10, hz - 20, 20, 20, "#e8d4b0"); for (let j = 0; j < 9; j++) { const w = Math.round(Math.sqrt(81 - (9 - j) * (9 - j))); C.R(dx - w, hz - 29 + j, w * 2, 1, j < 3 ? "#7ab0b8" : "#5a9098"); } C.R(dx + 14, hz - 36, 5, 36, "#e0c8a0"); C.R(dx + 13, hz - 37, 7, 2, "#c8b088");
    for (const fx of [0.12, 0.36, 0.92]) { const x = Math.round(W * fx); for (let j = 0; j < 22; j++) C.R(x + Math.round(Math.sin(j / 8) * 2), hz - j, 2, 1, j % 3 ? "#8a6a42" : "#6a5032"); const tx2 = x + Math.round(Math.sin(22 / 8) * 2); for (const [dx2, dy2] of [[-7, 2], [-5, -1], [0, -2], [5, -1], [7, 2]]) for (let k = 0; k < 6; k++) C.R(tx2 + Math.round((dx2 * k) / 6), hz - 22 + Math.round((dy2 * k) / 6) + (k > 3 ? k - 3 : 0), 2, 1, k < 3 ? "#3a7a3a" : "#2a5a2a"); }
  };
  S.desert = (C, img) => { // the interstate: mesas, a long road to the horizon
    const W = C.W, hz = OUT.hz;
    outdoor(C, img, skyFor(C, ["#3a6ec8", "#6a9ee0", "#b8d0e8", "#f4d8a8", "#f8c888"]), (tx, tz) => { const a = Math.abs(tx); if (a < 0.7) { if (a < 0.03 && fr(tz * 0.7) < 0.45) return "#f0d050"; if (Math.abs(a - 0.62) < 0.025) return "#e8e0d0"; return cell(tx * 8, tz * 8, 2) > 0.85 ? "#3a3a40" : "#4a4a52"; } const n = cell(tx * 4, tz * 4, 8); return n > 0.88 ? "#a87a48" : n < 0.1 ? "#f0d090" : "#d8ac70"; }, "#f0d0a0");
    if (C.v === "night") { stars(C, hz - 10, 90); moon(C, W * 0.2, 16); } else sun(C, Math.round(W * 0.18), 24, 7, "#fffae0", C.v === "dusk" ? "#ffa060" : "#fff0b8");
    const mesa = (x, w, h) => { C.R(x, OUT.hz - h, w, h, "#b8643a"); C.R(x + 3, OUT.hz - h - 2, w - 6, 2, "#c87a4a"); C.R(x, OUT.hz - h, 4, h, "#d8885a"); C.R(x + w - 5, OUT.hz - h, 5, h, "#8a4422"); for (let j = OUT.hz - h + 5; j < OUT.hz; j += 5) C.R(x + 1, j, w - 2, 1, "#9a5030"); for (let i = 0; i < 6; i++) C.R(x - 6 + i, OUT.hz - i, w + 12 - i * 2, 1, "#a85a34"); };
    mesa(Math.round(W * 0.05), 40, 24); mesa(Math.round(W * 0.55), 56, 30); mesa(Math.round(W * 0.84), 30, 16);
    ridge(C, hz - 1, 5, 30, 71, "#c89a64", null, hz);
    for (const fx of [0.28, 0.43, 0.95]) { const x = Math.round(W * fx), h = 14 + Math.round(fx * 8); C.R(x, hz - h, 3, h, "#3a6a32"); C.R(x + 2, hz - h, 1, h, "#2a4a24"); C.R(x - 4, hz - h + 5, 4, 2, "#3a6a32"); C.R(x - 4, hz - h + 1, 2, 5, "#3a6a32"); C.R(x + 3, hz - h + 8, 4, 2, "#2a4a24"); C.R(x + 5, hz - h + 4, 2, 5, "#2a4a24"); }
  };
  S.south = (C, img) => { // the ice: low sun, blue-shadowed peaks, sastrugi
    const W = C.W, hz = OUT.hz;
    outdoor(C, img, skyFor(C, ["#4a7ac8", "#78a4dc", "#a8c8ea", "#d4e6f6", "#eef6fe"]), (tx, tz) => { const w = Math.sin(tx * 3 + tz * 0.6 + Math.sin(tz * 1.7) * 2); return w > 0.82 ? "#ffffff" : w < -0.75 ? "#a8c4e4" : cell(tx * 5, tz * 5, 4) > 0.9 ? "#c8dcf2" : "#e2eefa"; }, "#e8f2fc", 0.6);
    if (C.v !== "day") { stars(C, hz - 25, 80); for (let x = 0; x < W; x++) { const y = 18 + Math.round(Math.sin(x / 30) * 6 + Math.sin(x / 11) * 2); C.raw(x, y, 1, 3, "rgba(90,240,170,0.35)"); C.raw(x, y + 3, 1, 5, "rgba(70,200,190,0.18)"); } }
    else sun(C, Math.round(W * 0.7), hz - 12, 5, "#fffef0", "#fff4d8");
    peaks(C, hz - 2, 7, 12, 34, "#8aa8d0", "#c8dcf2", ["#ffffff", "#e0ecfa"], 61);
    for (let x = 0; x < W; x++) { const y = hz - 4 - Math.round(fbm(x / 40, 63) * 6); C.R(x, y, 1, hz - y + 1, "#f2f8ff"); C.R(x, y, 1, 1, "#ffffff"); if (hash(x, 5, 63) < 0.06) C.R(x, y + 1, 1, hz - y, "#b8d0ec"); }
  };
  S.icecave = (C, img) => {
    const W = C.W, hz = 80; skyFill(img, W, 0, hz, ["#0e2a4a", "#1a4a7a", "#2a6a9a", "#4a8ab8"], 10);
    ground(img, W, hz, BH, 0.26, (tx, tz) => (cell(tx * 2, tz * 2, 7) > 0.8 ? "#8ab8e0" : fr(tx * 1.5 + tz * 0.3) < 0.1 ? "#5a8ab8" : "#a8cce8"), "#2a5a8a", 0.7); C.g.putImageData(img, 0, 0);
    const r = seeded(83); for (let x = 0; x < W; x += 3 + Math.floor(r() * 6)) { const h = 10 + Math.floor(r() * 30); C.R(x, 0, 3, h, "#a8d8f4"); C.R(x + 2, 0, 1, h, "#5a9ac8"); C.R(x + 1, h, 1, 3, "#d8f0ff"); }
    for (let x = 0; x < W; x += 9 + Math.floor(r() * 12)) { const h = 8 + Math.floor(r() * 16); for (let j = 0; j < h; j++) { const w = Math.max(1, Math.round((1 - j / h) * 4)); C.R(x - w, hz - j, w * 2, 1, j % 4 ? "#c8e8fa" : "#ffffff"); C.R(x + w - 1, hz - j, 1, 1, "#6aa0cc"); } }
  };
  S.white = (C, img) => { // the last of it: near-white, a faint horizon, a faint grid that runs away from you
    const W = C.W, hz = 76; skyFill(img, W, 0, hz, ["#e4eaf4", "#eef2f8", "#f6f8fc", "#fbfcfe"], 10);
    ground(img, W, hz, BH, 0.22, (tx, tz) => (fr(tx) < 0.04 || fr(tz) < 0.06 ? "#d8e2f0" : "#f8fafd"), "#f4f6fb", 0.9); C.g.putImageData(img, 0, 0);
    C.raw(0, hz, W, 1, "#d4dcea");
  };
  S.thread = (C, img) => { // an abstract space made of replies: floating bubbles, a grid floor
    const W = C.W, hz = 74; skyFill(img, W, 0, hz, ["#0a0618", "#1a0e34", "#2a1650", "#3a1e5e"], 10);
    ground(img, W, hz, BH, 0.24, (tx, tz) => (fr(tx) < 0.06 || fr(tz) < 0.08 ? "#7a3aa8" : "#140a24"), "#2a1648", 0.8); C.g.putImageData(img, 0, 0);
    stars(C, hz, 30);
    const r = seeded(41); for (let i = 0; i < 16; i++) { const w = 10 + Math.floor(r() * 26), h = 6 + Math.floor(w / 4), x = Math.floor(r() * (W - w)), y = 6 + Math.floor(r() * (hz - h - 10)), col = ["#4a2a7a", "#3a2a6a", "#5a3a8a", "#2a3a6a"][i % 4];
      C.R(x + 1, y, w - 2, h, col); C.R(x, y + 1, w, h - 2, col); C.R(x + 3, y + h, 2, 2, col); C.R(x + 1, y, w - 2, 1, mix(col, "#fff", 0.25)); for (let j = y + 2; j < y + h - 1; j += 2) C.R(x + 2, j, Math.floor((w - 4) * (0.4 + r() * 0.6)), 1, mix(col, "#c8a8ff", 0.35)); }
  };
  function interior(C, img, wallStops, hz, floorFn, s, fogCol) { const W = C.W; skyFill(img, W, 0, hz, wallStops, 8); ground(img, W, hz, BH, s, floorFn, fogCol, 0.55); if (C.v === "dim") tint(img, W, 0, BH, "dim"); C.g.putImageData(img, 0, 0); }
  const IH = 84;
  const planks = (a, b, seam) => (tx, tz) => { const row = Math.floor(tx * 3), off = hash(row, 1, 3) * 3; return fr(tx * 3) < 0.08 || fr(tz * 0.7 + off) < 0.03 ? seam : row % 2 ? a : b; };
  S.house = (C, img) => {
    const W = C.W, r = C.rnd, pal = [["#d8c8a8", "#c8b490", "#8a5a3a"], ["#c8d4c0", "#a8bca0", "#5a4a3a"], ["#e0c8c0", "#c8aca4", "#6a3a3a"], ["#c8c8dc", "#aab0c8", "#4a4a6a"]][Math.floor(r() * 4)];
    interior(C, img, [mix(pal[0], "#fff", 0.1), pal[0], pal[1]], IH, planks("#a8743e", "#9a6a38", "#6a4422"), 0.2, "#8a6a4a");
    for (let x = 4; x < W; x += 8) C.R(x, 4, 1, IH - 26, mix(pal[1], pal[0], 0.4));
    C.R(0, 0, W, 4, "#f0e8d8"); C.R(0, 4, W, 1, "#a89878");
    C.R(0, IH - 22, W, 22, pal[2]); C.R(0, IH - 22, W, 2, mix(pal[2], "#fff", 0.3)); for (let x = 6; x < W; x += 20) { C.R(x, IH - 18, 14, 13, mix(pal[2], "#000", 0.15)); C.R(x, IH - 18, 14, 1, mix(pal[2], "#fff", 0.2)); } C.R(0, IH - 2, W, 2, mix(pal[2], "#000", 0.35));
    const wx = Math.round(W * 0.42); C.R(wx - 2, 12, 40, 36, "#f4f0e4"); const nightWin = C.night; C.R(wx, 14, 36, 32, nightWin ? "#141c44" : "#8ab8e8"); if (!nightWin) { C.R(wx, 34, 36, 12, "#5a9a4a"); C.R(wx + 4, 18, 12, 3, "#ffffff"); } else { C.raw(wx + 6, 20, 1, 1, "#fff"); C.raw(wx + 25, 17, 1, 1, "#fff"); C.raw(wx + 28, 30, 1, 1, "#c8d4ff"); } C.R(wx + 17, 14, 2, 32, "#f4f0e4"); C.R(wx, 29, 36, 2, "#f4f0e4"); C.R(wx - 6, 10, 8, 40, "#a8443a"); C.R(wx + 34, 10, 8, 40, "#a8443a"); C.R(wx - 6, 10, 2, 40, "#c8645a"); C.R(wx + 40, 10, 2, 40, "#7a2a24"); C.R(wx - 8, 8, 52, 3, "#6a4a2a");
    const px = Math.round(W * 0.12); C.R(px, 18, 22, 16, "#6a4a2a"); C.R(px + 2, 20, 18, 12, "#7ab0c8"); C.R(px + 2, 27, 18, 5, "#5a8a4a"); C.R(px + 12, 22, 4, 4, "#f0e080");
    const lx = Math.round(W * 0.8); C.R(lx, IH - 40, 2, 34, "#3a2a1a"); C.R(lx - 6, IH - 48, 14, 9, "#f0dca0"); C.R(lx - 6, IH - 40, 14, 1, "#c8a870"); C.R(lx - 4, IH - 6, 10, 2, "#3a2a1a");
  };
  S.office = (C, img) => {
    const W = C.W;
    interior(C, img, ["#d8dee0", "#c8d0d4", "#b8c2c8"], IH, (tx, tz) => ((Math.floor(tx * 2) + Math.floor(tz * 2)) & 1 ? "#c8c8c0" : "#b0b2ac"), 0.2, "#9aa0a0");
    C.R(0, 0, W, 6, "#e8ecee"); for (let x = 10; x < W; x += 48) { C.R(x, 1, 28, 3, "#ffffff"); C.R(x, 4, 28, 1, "#c8d0d8"); }
    C.R(0, IH - 6, W, 6, "#7a8288"); C.R(0, IH - 6, W, 1, "#9aa2a8");
    const bx = Math.round(W * 0.36); C.R(bx, 16, 64, 34, "#8a8e94"); C.R(bx + 2, 18, 60, 30, "#f4f6f4"); for (let j = 22; j < 44; j += 5) C.R(bx + 6, j, 20 + Math.floor(hash(j, 1, 8) * 30), 1, j % 2 ? "#3a5ac8" : "#c83a3a"); C.R(bx + 40, 24, 16, 14, "#e8e8a0");
    for (const fx of [0.08, 0.78]) { const x = Math.round(W * fx); C.R(x, IH - 34, 22, 28, "#8a929a"); C.R(x + 20, IH - 34, 2, 28, "#6a727a"); for (let j = IH - 32; j < IH - 8; j += 9) { C.R(x + 2, j, 18, 8, "#9aa2aa"); C.R(x + 8, j + 3, 6, 1, "#4a5258"); } }
    const dx = Math.round(W * 0.64); C.R(dx, 26, 20, IH - 32, "#6a5a4a"); C.R(dx + 2, 28, 16, IH - 34, "#8a7458"); C.R(dx + 14, 50, 2, 3, "#e8c040"); C.R(dx + 5, 31, 10, 6, "#bfe0f0");
  };
  S.archive = (C, img) => {
    const W = C.W; C.v = C.v === "dim" ? "dim" : "day";
    interior(C, img, ["#1a120c", "#2a1c12", "#3a2818"], IH, planks("#4a3420", "#3e2c1a", "#22160c"), 0.22, "#1a120a");
    shelfWall(C, 4, IH - 4, "#6a4a2a", "#2a1a10", ["#7a3a2e", "#3a4a6a", "#8a7440", "#40583a", "#b8ac90", "#5a3a5a", "#a85a3a"], 47);
    C.R(0, IH - 4, W, 4, "#1a0e08");
    for (const fx of [0.25, 0.6, 0.9]) { const x = Math.round(W * fx); C.raw(x, 0, 1, 10, "#1a1a1a"); C.raw(x - 4, 10, 9, 3, "#3a3a3a"); C.raw(x - 3, 13, 7, 1, "#ffe8a0"); for (let j = 0; j < 50; j++) C.raw(x - 3 - Math.floor(j / 3), 14 + j, 7 + Math.floor(j / 3) * 2, 1, "rgba(255,230,160," + (0.12 - j * 0.002).toFixed(3) + ")"); C.meta.flames.push([x - 1, 13]); }
  };
  S.machine = (C, img) => {
    const W = C.W;
    interior(C, img, ["#14161c", "#20242c", "#2c3038"], IH, (tx, tz) => { const a = fr(tx * 3 + tz * 1.5), b = fr(tx * 3 - tz * 1.5); return a < 0.12 || b < 0.12 ? "#2a2c30" : cell(tx * 3, tz * 3, 2) > 0.92 ? "#6a6e74" : "#4a4e56"; }, 0.2, "#1a1c22");
    for (let x = 0; x < W; x += 24) { C.R(x, 0, 2, IH, "#2a2e36"); C.R(x + 2, 0, 1, IH, "#3a3e48"); }
    const pipe = (y, h, col, hi, dk) => { C.R(0, y, W, h, col); C.R(0, y, W, 1, hi); C.R(0, y + h - 1, W, 1, dk); for (let x = 12; x < W; x += 40) { C.R(x, y - 1, 3, h + 2, dk); C.R(x, y - 1, 1, h + 2, hi); } };
    pipe(10, 6, "#7a5a3a", "#a87a4a", "#4a3220"); pipe(20, 4, "#5a6a7a", "#8a9aaa", "#3a4450"); pipe(IH - 30, 8, "#6a7078", "#9aa2aa", "#3a3e44");
    for (const fx of [0.18, 0.7]) { const x = Math.round(W * fx); C.R(x, 0, 6, IH, "#5a626a"); C.R(x, 0, 1, IH, "#8a929a"); C.R(x + 5, 0, 1, IH, "#3a3e44"); }
    const bx = Math.round(W * 0.42); C.R(bx, 30, 44, IH - 30, "#5a4a3e"); C.R(bx, 30, 44, 2, "#7a6a5a"); C.R(bx + 42, 30, 2, IH - 30, "#3a2e26"); for (let y = 36; y < IH; y += 8) for (let x = bx + 3; x < bx + 42; x += 8) C.R(x, y, 1, 1, "#8a7a6a"); C.R(bx + 12, IH - 22, 20, 12, "#2a1a10"); for (let i = 0; i < 4; i++) C.raw(bx + 14 + i * 5, IH - 20, 3, 8, "#ff8a2a"); C.meta.flames.push([bx + 12, IH - 22, 20, 12, "grate"]);
    for (const [fx, y] of [[0.08, 40], [0.88, 46], [0.33, 42]]) { const x = Math.round(W * fx); for (let j = -4; j <= 4; j++) { const w = Math.round(Math.sqrt(20 - j * j)); C.raw(x - w, y + j, w * 2 + 1, 1, "#2a2a2a"); } for (let j = -3; j <= 3; j++) { const w = Math.round(Math.sqrt(10 - j * j)); C.raw(x - w, y + j, w * 2 + 1, 1, "#e8e4d8"); } C.raw(x, y - 2, 1, 3, "#c83a2a"); C.raw(x - 3, y + 4, 7, 5, "#3a3e44"); }
    for (const fx of [0.27, 0.6]) { const x = Math.round(W * fx), y = IH - 26; for (let j = -4; j <= 4; j++) { const w = Math.round(Math.sqrt(18 - j * j)); C.raw(x - w, y + j, 1, 1, "#c83a2a"); C.raw(x + w, y + j, 1, 1, "#c83a2a"); } C.raw(x - 4, y, 9, 1, "#c83a2a"); C.raw(x, y - 4, 1, 9, "#c83a2a"); C.meta.leds.push([x + 20, y - 10, "#ff3a2a"]); }
  };
  S.church = (C, img) => {
    const W = C.W; interior(C, img, ["#1e1626", "#2a1e30", "#3a2a3a"], IH, (tx, tz) => (Math.abs(tx) < 0.5 ? (fr(tz * 2) < 0.06 ? "#6a1a1a" : "#8a2a2a") : (Math.floor(tx * 2) + Math.floor(tz * 2)) & 1 ? "#5a4a4a" : "#4a3c3e"), 0.2, "#2a1e26");
    for (let i = 0; i * 56 < W + 56; i++) { const x = Math.round(W / 2 - 28 + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 56); arch(C, x, 10, 20, 52, "#3a2a1e"); arch(C, x + 2, 12, 16, 48, "#1a1020"); const cols = ["#c83a3a", "#3a6ac8", "#e8c040", "#3a9a5a", "#8a3ac8"]; for (let y = 16; y < 58; y += 4) for (let xx = x + 3; xx < x + 17; xx += 3) { const k = Math.floor(hash(xx, y, i) * 5); if (y > 20 || Math.abs(xx - x - 10) < 6) C.raw(xx, y, 2, 3, cols[k]); } C.R(x + 9, 12, 2, 48, "#2a1e18"); C.R(x + 2, 36, 16, 1, "#2a1e18"); }
    for (let x = 0; x < W; x += 56) { C.R(x - 4, 0, 8, IH, "#4a3e3a"); C.R(x - 4, 0, 2, IH, "#6a5a54"); C.R(x + 2, 0, 2, IH, "#2a2224"); }
    for (const fx of [0.3, 0.7]) { const x = Math.round(W * fx); C.R(x, IH - 30, 2, 26, "#c8a040"); C.R(x - 4, IH - 6, 10, 2, "#c8a040"); C.R(x - 1, IH - 34, 4, 4, "#f0ecd8"); C.meta.flames.push([x, IH - 37]); }
  };
  S.stone = (C, img) => { // old-world interiors: plaster arcade, beams, terracotta floor
    const W = C.W; interior(C, img, ["#e8d8b8", "#dcc8a4", "#c8b08a"], IH, (tx, tz) => (fr(tx * 2.5) < 0.07 || fr(tz * 2.5) < 0.09 ? "#8a5a3a" : cell(tx * 2.5, tz * 2.5, 9) > 0.5 ? "#b8704a" : "#a8643e"), 0.2, "#8a6040");
    for (let x = 0; x < W; x += 30) { C.R(x, 0, W, 5, "#6a4a2a"); C.R(x + 10, 0, 6, 9, "#5a3a20"); }
    for (let i = 0; i * 44 < W; i++) { const x = 8 + i * 44; arch(C, x, 18, 30, IH - 22, "#b8a07a"); arch(C, x + 3, 21, 24, IH - 25, i % 2 ? "#5a4030" : "#3a2a20"); if (i % 2) { for (let y = 34; y < IH - 6; y += 10) { C.R(x + 3, y, 24, 2, "#6a4a2a"); for (let k = x + 4; k < x + 26; k += 2) C.R(k, y - 6, 1, 6, ["#7a3a2e", "#3a4a6a", "#8a7440", "#40583a"][Math.floor(hash(k, y, 3) * 4)]); } } C.R(x - 2, 18, 3, IH - 18, "#d8c4a0"); }
  };
  S.vault = (C, img) => { // stacks below the old city: brick vaults receding, lamps
    const W = C.W; interior(C, img, ["#140e0c", "#24180f", "#342418"], IH, (tx, tz) => (fr(tx * 2) < 0.06 || fr(tz * 2 + (Math.floor(tx * 2) % 2) * 0.5) < 0.08 ? "#1a120c" : cell(tx * 2, tz * 2, 4) > 0.6 ? "#5a4636" : "#4a3a2c"), 0.22, "#140e0a");
    for (let d = 3; d >= 0; d--) { const sc = 1 - d * 0.2, w = Math.round(W * 0.9 * sc), h = Math.round(IH * 0.95 * sc), x = Math.round(W / 2 - w / 2), top = IH - h; const col = mix("#7a5a40", "#140e0c", d * 0.22); for (let j = 0; j < h; j++) { const t = j < w / 2 ? Math.sqrt(1 - Math.pow(1 - j / (w / 2), 2)) : 1; const inner = Math.round((w / 2) * t); C.R(x, top + j, Math.max(0, w / 2 - inner), 1, col); C.R(x + w / 2 + inner, top + j, Math.max(0, w / 2 - inner), 1, col); } for (let j = top + 4; j < IH; j += 5) { C.R(x, j, 6 * sc, 1, mix(col, "#000", 0.3)); C.R(x + w - 6 * sc, j, 6 * sc, 1, mix(col, "#000", 0.3)); } }
    for (const fx of [0.2, 0.8]) { const x = Math.round(W * fx); C.raw(x, 30, 3, 5, "#3a2a1a"); C.raw(x, 28, 3, 2, "#ffc860"); C.meta.flames.push([x + 1, 27]); }
  };
  S.sandstone = (C, img) => { // the eastern archive: sandstone arches, brass lamps, patterned tile
    const W = C.W; interior(C, img, ["#e0c08a", "#d0ac74", "#b89060"], IH, (tx, tz) => { const u = fr(tx * 2), v = fr(tz * 2), dd = Math.abs(u - 0.5) + Math.abs(v - 0.5); return dd < 0.18 ? "#2a6a7a" : dd < 0.24 ? "#e8d8b0" : (Math.floor(tx * 2) + Math.floor(tz * 2)) & 1 ? "#c89a5a" : "#b88a4e"; }, 0.2, "#9a7444");
    for (let i = 0; i * 40 < W + 40; i++) { const x = i * 40 - 6; arch(C, x + 6, 16, 28, IH - 18, "#4a3420"); arch(C, x + 9, 19, 22, IH - 21, "#2a1e14"); C.R(x, 10, 6, IH - 10, "#d8b47e"); C.R(x + 5, 10, 1, IH - 10, "#a8844e"); C.R(x - 2, 10, 10, 3, "#e8cc98"); C.meta.flames.push([x + 20, 26]); C.raw(x + 19, 10, 1, 14, "#6a5030"); C.raw(x + 17, 24, 5, 3, "#c8a040"); }
    for (let x = 0; x < W; x += 4) C.R(x, 4, 2, 2, (x / 4) % 2 ? "#2a6a7a" : "#c8a040"); C.R(0, 0, W, 4, "#a8844e");
  };
  S.garage = (C, img) => {
    const W = C.W; interior(C, img, ["#2a2c30", "#34363a", "#404246"], IH - 10, (tx, tz) => { if (fr(tx * 0.8) < 0.03 && fr(tz * 0.5) < 0.6) return "#d8c84a"; return cell(tx * 4, tz * 4, 6) > 0.9 ? "#3a3c3e" : "#4a4c50"; }, 0.2, "#202224");
    C.R(0, 0, W, 10, "#3a3c40"); for (let x = 0; x < W; x += 32) { C.R(x, 0, 6, 14, "#2a2c30"); C.raw(x + 12, 10, 14, 2, "#e8f0e8"); C.raw(x + 12, 12, 14, 1, "rgba(232,240,232,0.3)"); }
    for (const fx of [0.15, 0.5, 0.85]) { const x = Math.round(W * fx); C.R(x - 6, 10, 12, IH - 20, "#8a8c90"); C.R(x - 6, 10, 2, IH - 20, "#a8aaae"); C.R(x + 4, 10, 2, IH - 20, "#5a5c60"); for (let y = IH - 30; y < IH - 10; y += 4) C.R(x - 6, y, 12, 2, (y / 4) % 2 ? "#e8c030" : "#1a1a1a"); C.R(x - 4, 30, 8, 5, "#3a8a4a"); C.R(x - 3, 31, 6, 1, "#e8f0e8"); }
  };
  GFX.battleBack = function (kind, W, variant, seed) {
    if (!S[kind]) kind = "rural";
    const key = kind + ":" + W + ":" + (variant || "day") + ":" + (seed || 0);
    let c = cache.get(key); if (c) return c;
    c = mk(W, BH); const g = c.getContext("2d"), img = g.createImageData(W, BH);
    const indoorNight = kind === "house" && variant === "night"; // a house at night: same room, dark window
    const C = ctx(g, W, kind, indoorNight ? "day" : variant || "day", 1234 + (seed || 0)); C.night = variant === "night";
    S[kind](C, img);
    c.meta = C.meta; cache.set(key, c); return c;
  };
  // cheap motion over the cached painting: twinkles, snow, flames, blinking lamps, glitch bars
  GFX.battleFx = function (g, bb, t) {
    const m = bb.meta, W = bb.width, k = m.kind;
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    for (let i = 0; i < m.stars.length; i += 3) { const [x, y] = m.stars[i]; if ((t + i * 7) % 90 < 8) R(x, y, 1, 1, "#ffffff"); else if ((t + i * 7) % 90 < 12) { R(x - 1, y, 3, 1, "rgba(255,255,255,0.5)"); R(x, y - 1, 1, 3, "rgba(255,255,255,0.5)"); } }
    for (const l of m.lamps) if (l[4] === "blink" && (t >> 4) % 3 === 0) R(l[0], l[1], l[2], l[3], "#ff3a2a"); else if (l[4] === "blink") R(l[0] + 1, l[1], 1, l[3], "#7a1a14");
    for (const f of m.flames) { if (f[4] === "grate") { if ((t >> 3) % 2) R(f[0] + 2, f[1] + 2, f[2] - 4, 3, "rgba(255,220,120,0.55)"); continue; } const h = 2 + ((t >> 2) + f[0]) % 2; R(f[0], f[1] - h + 2, 1, h, (t >> 3) % 2 ? "#ffe080" : "#ffb040"); }
    for (const l of m.leds) if ((t >> 5) % 2) R(l[0], l[1], 2, 2, l[2]);
    if (k === "south" || k === "white" || k === "icecave") { const n = k === "white" ? 18 : 34; for (let i = 0; i < n; i++) { const sp = 0.3 + hash(i, 1, 9) * 0.5, x = Math.floor((hash(i, 2, 9) * W + t * sp * 0.7) % W), y = Math.floor((hash(i, 3, 9) * BH + t * sp) % BH); R(x, y, 1, 1, k === "white" ? "#c8d4e8" : "#ffffff"); } }
    if (k === "machine") for (let i = 0; i < 3; i++) { const ph = (t + i * 40) % 120, x = Math.round(W * (0.2 + i * 0.25)) + Math.round(Math.sin((t + i * 30) / 12) * 2), y = 18 - Math.floor(ph / 8); if (ph < 100) R(x - 1 - (ph >> 5), y, 3 + (ph >> 4), 2, "rgba(220,224,232," + (0.35 - ph * 0.003).toFixed(2) + ")"); }
    if (k === "thread" && t % 160 < 10) { const y = 10 + Math.floor(hash(Math.floor(t / 160), 1, 3) * 120); R(0, y, W, 1, "rgba(200,140,255,0.45)"); R(Math.floor(hash(Math.floor(t / 160), 2, 3) * W), y + 2, 40, 2, "rgba(120,220,255,0.35)"); }
  };
})();

// ---------- X1: scene props, animated props, holiday overlays, night glows ----------
// GFX.propCanvas(name, frame) -> canvas, transparent background, drawn on a tile at (tileX + (c.ox|0), tileY + (c.oy|0)).
//   16x16 unless GFX.PROPS[name].tall (16x24, c.oy = -8: the top 8 rows stand over the tile above, like trees).
// GFX.PROPS[name] = { frames, tall, speed, glow } ; GFX.propFrame(name, tick) -> frame for a running animation.
// GFX.propGlow(name, frame) -> additive night glow (draw with globalCompositeOperation "lighter") at (tileX + c.ox, tileY + c.oy),
//   or null when the prop doesn't give off light. Lit props: candle, cake, coffee (none), phone (buzz), blinker, machine, neon_L,
//   pumpkin, porchlight, flashlight, coil, lantern.
// GFX.propLit(name, frame) -> only the emissive pixels (flame, carved face, screen, neon); draw after the night grade, source-over.
// Night recipe for any lit prop: draw prop -> (engine grade) -> propGlow with "lighter" -> propLit on top.
// GFX.beam(dir, len) -> flashlight cone (additive) for dark maps; anchor c.ax, c.ay = the lens point relative to the canvas.
// GFX.eaveLights(frame, lit) -> 16x16 bulb-string overlay for a bottom roof tile (lit = night, twinkles over 4 frames).
// GFX.eaveGlow(frame) -> 16x24 additive halo under a lit bulb string (draw at tileY, same x; reaches 8px down the wall).
// GFX.doorDressing(holiday, frame, lit) -> 16x16 overlay for a door tile: "christmas" = wreath, "halloween" = doorstep pumpkin.
//   Draw lit=false before the night grade; at night also draw lit=true after it (the carved face flickers; null for the wreath)
//   plus GFX.propGlow("pumpkin", 1) at (tileX - 5 + c.ox, tileY + 3 + c.oy) with "lighter".
// GFX.fireflies(v, f) (tile scope) -> summer-night firefly sprinkle for a grass tile, additive, 8 frames.
(function () {
  const GFX = window.GFX, cache = new Map(), mix = GFX.mix, hash = GFX.hash;
  function mk(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function P(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
  const lite = (c, t) => mix(c, "#fff6dc", t), dark = (c, t) => mix(c, "#1a1238", t);
  const shadow = (g, cx, cy, rx, ry) => GFX.blob(g, cx, cy, rx, ry, 0.42);
  // a small rounded object with 3-tone shading and a dark outline (props read on any floor)
  function ball(g, cx, cy, rx, ry, c, ol) {
    for (let y = Math.floor(cy - ry - 1); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx - 1); x <= Math.ceil(cx + rx); x++) {
      const d = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2, d2 = ((x + 0.5 - cx) / (rx + 0.9)) ** 2 + ((y + 0.5 - cy) / (ry + 0.9)) ** 2;
      if (d <= 1) { const l = -(x - cx) / rx * 0.4 - (y - cy) / ry * 0.5; P(g, x, y, 1, 1, l > 0.35 ? lite(c, 0.35) : l < -0.25 ? dark(c, 0.3) : c); } else if (d2 <= 1 && ol) P(g, x, y, 1, 1, ol);
    }
  }
  function steam(g, f, x0, y0, n) { // three wisps rising and fading, 4 frames
    for (let i = 0; i < (n || 2); i++) { const ph = (f + i * 2) % 4, x = x0 + i * 2 + (ph % 2), y = y0 - ph * 2; P(g, x, y, 1, 2, `rgba(240,244,250,${0.75 - ph * 0.17})`); if (ph < 2) P(g, x + 1, y - 1, 1, 1, `rgba(240,244,250,${0.5 - ph * 0.15})`); }
  }
  const D = {};
  D.cup = (g) => { shadow(g, 8.5, 11.5, 3, 1); P(g, 6, 7, 5, 5, "#3a3438"); P(g, 7, 7, 3, 4, "#eceae4"); P(g, 7, 7, 3, 1, "#ffffff"); P(g, 9, 8, 1, 3, "#c8c4bc"); P(g, 7, 7, 3, 1, "#5a3a22"); P(g, 10, 8, 2, 2, "#3a3438"); P(g, 10, 8, 1, 1, "#eceae4"); };
  D.coffee = (g, f) => { D.cup(g); steam(g, f, 7, 5, 2); };
  D.steam = (g, f) => steam(g, f, 6, 10, 3);
  D.phone = (g, f) => { P(g, 6, 6, 4, 7, "#141418"); P(g, 7, 7, 2, 5, f ? "#9ad0ff" : "#2a3446"); if (f) { P(g, 7, 7, 2, 1, "#e0f2ff"); P(g, 5, 8, 1, 1, "rgba(200,230,255,0.7)"); P(g, 10, 10, 1, 1, "rgba(200,230,255,0.7)"); } else P(g, 7, 7, 1, 1, "#4a5a78"); };
  D.machine = (g, f) => { shadow(g, 8.5, 12.5, 5, 1.2); P(g, 3, 7, 10, 6, "#1e1e24"); P(g, 4, 7, 8, 5, "#3a3a44"); P(g, 4, 7, 8, 1, "#6a6a78"); P(g, 5, 9, 3, 2, "#5a5a68"); P(g, 9, 9, 2, 1, "#2a2a30"); P(g, 10, 8, 1, 1, f ? "#ff3a2a" : "#5a1a1a"); if (f) P(g, 9, 8, 1, 1, "rgba(255,90,60,0.5)"); };
  D.bucket = (g) => { shadow(g, 8.5, 13.5, 4.5, 1.2); P(g, 5, 7, 7, 7, "#3a4048"); P(g, 6, 7, 5, 6, "#9aa4b0"); P(g, 6, 7, 5, 1, "#2a5a9a"); P(g, 6, 8, 1, 5, "#c8d0d8"); P(g, 10, 8, 1, 5, "#6a7480"); P(g, 6, 5, 1, 2, "#5a6270"); P(g, 10, 5, 1, 2, "#5a6270"); P(g, 7, 4, 3, 1, "#5a6270"); };
  D.box = (g) => { shadow(g, 8.5, 14, 6, 1.3); P(g, 3, 6, 11, 8, "#5a3e1e"); P(g, 4, 7, 9, 6, "#b48a52"); P(g, 4, 6, 9, 2, "#d4aa6e"); P(g, 4, 6, 9, 1, "#e8c890"); P(g, 12, 8, 1, 5, "#8a6434"); P(g, 7, 6, 3, 7, "#d8c8a0"); P(g, 7, 6, 3, 2, "#ece0c0"); };
  D.boxes = (g) => { shadow(g, 8.5, 14.5, 7, 1.3); const bx = (x, y, w, h) => { P(g, x, y, w, h, "#5a3e1e"); P(g, x + 1, y + 1, w - 2, h - 2, "#b48a52"); P(g, x + 1, y + 1, w - 2, 1, "#e0b880"); P(g, x + w - 2, y + 2, 1, h - 3, "#8a6434"); P(g, x + (w >> 1) - 1, y + 1, 2, h - 2, "#d8c8a0"); }; bx(1, 8, 8, 7); bx(8, 9, 7, 6); bx(4, 2, 8, 7); };
  D.umbrella = (g) => { shadow(g, 8.5, 14.5, 3, 1); P(g, 8, 3, 1, 11, "#2a2a34"); for (let j = 0; j < 7; j++) P(g, 7 - (j >> 2), 4 + j, 3 + (j >> 1), 1, j % 2 ? "#2e4a8a" : "#3e5aa0"); P(g, 7, 3, 2, 1, "#5a74b8"); P(g, 9, 13, 2, 1, "#5a3a22"); };
  D.umbrella_open = (g) => { shadow(g, 8.5, 13, 7, 1.5); for (let j = 0; j < 5; j++) { const hw = [2, 5, 6, 7, 7][j]; P(g, 8 - hw, 5 + j, hw * 2, 1, j === 0 ? "#5a74b8" : "#2e4a8a"); P(g, 8 - hw, 5 + j, Math.max(1, hw - 3), 1, "#5a74b8"); P(g, 8 + hw - 2, 5 + j, 2, 1, "#1e3466"); } for (let x = 1; x < 15; x += 3) P(g, x, 10, 2, 1, "#1e3466"); P(g, 8, 10, 1, 4, "#2a2a34"); P(g, 7, 13, 2, 1, "#5a3a22"); };
  D.flashlight = (g, f) => { shadow(g, 8, 12.5, 4, 1); P(g, 4, 9, 7, 3, "#1e1e24"); P(g, 5, 9, 5, 2, "#4a4a56"); P(g, 5, 9, 5, 1, "#7a7a88"); P(g, 10, 8, 2, 5, "#2a2a30"); P(g, 11, 9, 1, 3, "#fff4c0"); P(g, 7, 11, 1, 1, "#c03a2a"); };
  D.candle = (g, f) => { shadow(g, 8.5, 13, 3, 1); P(g, 7, 8, 3, 5, "#2a2018"); P(g, 7, 8, 2, 4, "#f0e8d0"); P(g, 9, 8, 1, 4, "#c8bca0"); P(g, 8, 7, 1, 1, "#3a2a1a"); const fl = [[8, 5, 2], [8, 4, 3], [7, 5, 2], [8, 5, 3]][f % 4]; P(g, fl[0], fl[1], 1, fl[2], "#ffb43a"); P(g, fl[0], fl[1] + fl[2] - 1, 1, 1, "#fff4c0"); };
  D.cake = (g, f) => { shadow(g, 8.5, 13.5, 6, 1.3); P(g, 2, 8, 13, 6, "#4a2a2a"); P(g, 3, 8, 11, 5, "#f4e8e0"); P(g, 3, 8, 11, 2, "#f8d0dc"); P(g, 3, 8, 11, 1, "#fff0f4"); for (let x = 3; x < 14; x += 2) P(g, x, 10, 1, 1, "#e85a8a"); P(g, 3, 12, 11, 1, "#d8c8c0"); for (const x of [5, 8, 11]) { P(g, x, 5, 1, 3, "#7ab0e8"); P(g, x, 3 + ((f + x) % 2), 1, 2 - ((f + x) % 2), "#ffb43a"); P(g, x, 4, 1, 1, "#fff4c0"); } };
  D.blinker = (g, f) => { P(g, 7, 6, 3, 3, "#2a2a30"); P(g, 8, 7, 1, 1, f ? "#ff4a3a" : "#5a1a1a"); if (f) { P(g, 7, 7, 1, 1, "rgba(255,90,60,0.6)"); P(g, 9, 7, 1, 1, "rgba(255,90,60,0.6)"); P(g, 8, 6, 1, 1, "rgba(255,90,60,0.6)"); P(g, 8, 8, 1, 1, "rgba(255,90,60,0.6)"); } };
  // the Lantern's neon L "checking itself": on, a stutter, a dead beat, back on (8 frames)
  const LON = [1, 1, 1, 1, 0, 1, 2, 1];
  D.neon_L = (g, f) => { P(g, 3, 1, 10, 13, "#14101a"); P(g, 3, 1, 10, 1, "#2a2434"); P(g, 4, 2, 8, 11, "#1e1824"); const s = LON[f % 8], c = s === 1 ? "#ffb04a" : s === 2 ? "#a8682a" : "#4a3020", h = s === 1 ? "#fff0c0" : c; P(g, 6, 3, 2, 8, c); P(g, 6, 10, 5, 2, c); if (s === 1) { P(g, 6, 3, 1, 8, h); P(g, 6, 10, 5, 1, h); } };
  D.smoke = (g, f) => { for (let i = 0; i < 4; i++) { const ph = (f + i * 1.5) % 6, y = 20 - ph * 3.4, x = 7 + Math.round(ph * 0.8) + (i % 2), r = 1 + ph * 0.35, a = Math.max(0, 0.55 - ph * 0.09); for (let yy = -Math.ceil(r); yy <= Math.ceil(r); yy++) for (let xx = -Math.ceil(r); xx <= Math.ceil(r); xx++) if (xx * xx + yy * yy <= r * r && ((xx + yy + i) & 1 || ph < 3)) P(g, Math.round(x + xx), Math.round(y + yy), 1, 1, `rgba(${200 - ph * 6},${204 - ph * 6},${214 - ph * 4},${a})`); } };
  D.flag = (g, f) => { P(g, 3, 1, 1, 23, "#8a8a94"); P(g, 3, 1, 1, 23, "#c8c8d0"); P(g, 3, 0, 2, 1, "#e0c050"); for (let x = 0; x < 10; x++) { const w = Math.round(Math.sin((x - f * 1.6) * 0.7) * (x / 9) * 1.2); for (let y = 0; y < 6; y++) P(g, 4 + x, 2 + y + w, 1, 1, x < 4 && y < 3 ? ((x + y) % 2 ? "#2a3a8a" : "#e8e8f0") : y % 2 ? "#f0f0f4" : "#c8282e"); } };
  D.coil = (g, f) => { shadow(g, 8.5, 14, 5, 1.2); P(g, 4, 12, 9, 2, "#2a2a30"); P(g, 7, 3, 3, 9, "#3a2a1a"); for (let y = 3; y < 12; y++) P(g, 6, y, 5, 1, y % 2 ? "#b06a2a" : "#e09a4a"); P(g, 6, 2, 5, 1, "#8a8a94"); const ph = f % 4; P(g, 8, 1, 1, 1, ph ? "#c8e8ff" : "#6a8ab8"); if (ph === 2) { P(g, 7, 0, 1, 1, "#e8f6ff"); P(g, 10, 1, 1, 1, "#c8e8ff"); } };
  D.lantern = (g, f) => { shadow(g, 8.5, 14, 3, 1); P(g, 6, 5, 5, 8, "#2a2a30"); P(g, 7, 6, 3, 6, f % 4 === 2 ? "#f0b040" : "#ffd27a"); P(g, 7, 6, 1, 6, "#fff4c0"); P(g, 7, 3, 3, 2, "#3a3a44"); P(g, 8, 2, 1, 1, "#5a5a68"); };
  D.porchlight = (g, f) => { P(g, 6, 3, 4, 1, "#2a2a30"); P(g, 7, 4, 2, 1, "#2a2a30"); P(g, 6, 5, 4, 4, "#1e1e24"); P(g, 7, 5, 2, 3, f ? "#ffe08a" : "#6a6050"); if (f) P(g, 7, 5, 1, 1, "#fffbe0"); P(g, 6, 9, 4, 1, "#3a3a44"); };
  D.newspaper = (g) => { shadow(g, 8.5, 11.5, 5, 1); P(g, 4, 8, 9, 3, "#b8b4a8"); P(g, 4, 8, 9, 1, "#f0ece0"); P(g, 4, 9, 9, 1, "#dcd8cc"); P(g, 7, 8, 2, 3, "#c83a3a"); P(g, 12, 8, 1, 3, "#8a8678"); };
  D.wreath = (g) => { for (let a = 0; a < 16; a++) { const t = (a / 16) * Math.PI * 2, x = Math.round(8 + Math.cos(t) * 3.5), y = Math.round(6 + Math.sin(t) * 3.5); P(g, x, y, 1, 1, a % 3 ? "#2a6a34" : "#1a4a24"); P(g, Math.round(8 + Math.cos(t) * 2.6), Math.round(6 + Math.sin(t) * 2.6), 1, 1, a % 2 ? "#3a8a44" : "#2a6a34"); } P(g, 5, 4, 1, 1, "#e8382e"); P(g, 11, 7, 1, 1, "#e8382e"); P(g, 8, 9, 1, 1, "#e8382e"); P(g, 7, 9, 3, 2, "#c82a2a"); P(g, 7, 9, 1, 1, "#f05a4a"); P(g, 7, 11, 1, 1, "#a81e1e"); P(g, 9, 11, 1, 1, "#a81e1e"); };
  function pumpkin(g, cx, cy, rx, ry, face, lit, f) {
    ball(g, cx, cy, rx, ry, "#e07a1e", "#4a1e0a"); for (let y = Math.ceil(cy - ry + 1); y < cy + ry - 0.5; y++) { P(g, Math.round(cx - rx * 0.45), y, 1, 1, "#b85a14"); P(g, Math.round(cx + rx * 0.35), y, 1, 1, "#b85a14"); }
    P(g, Math.round(cx), Math.floor(cy - ry) - 1, 1, 2, "#4a6a24"); P(g, Math.round(cx) + 1, Math.floor(cy - ry) - 1, 1, 1, "#6a8a34");
    if (!face) return; const fc = lit ? (f % 3 === 1 ? "#ffc04a" : "#ffe08a") : "#2a1206", x = Math.round(cx), y = Math.round(cy);
    P(g, x - 2, y - 1, 1, 1, fc); P(g, x + 1, y - 1, 1, 1, fc); P(g, x - 2, y + 1, 4, 1, fc); P(g, x - 1, y + 2, 1, 1, fc); P(g, x + 1, y + 2, 1, 1, fc); if (rx > 4) { P(g, x - 3, y - 1, 1, 1, fc); P(g, x + 2, y - 1, 1, 1, fc); }
  }
  D.pumpkin = (g, f) => { shadow(g, 8.5, 13.5, 5, 1.2); pumpkin(g, 8, 10, 5, 3.6, true, f > 0, f); };
  D.pumpkins = (g, f) => { shadow(g, 8.5, 14, 7, 1.3); pumpkin(g, 11, 11, 3.6, 2.6, false); pumpkin(g, 6, 10, 4.6, 3.4, true, f > 0, f); };
  D.hay = (g) => { shadow(g, 8.5, 14.5, 7.5, 1.3); P(g, 1, 6, 15, 8, "#6a5420"); P(g, 2, 6, 13, 7, "#d8b44a"); P(g, 2, 6, 13, 2, "#f0d478"); for (let i = 0; i < 14; i++) P(g, 2 + Math.floor(hash(i, 3, 531) * 13), 7 + Math.floor(hash(i, 4, 531) * 6), 1, 1, i % 2 ? "#a88430" : "#f8e090"); P(g, 5, 6, 1, 7, "#7a5a20"); P(g, 11, 6, 1, 7, "#7a5a20"); };
  D.cornstalks = (g) => { for (const [x, h] of [[4, 20], [8, 23], [11, 19]]) { P(g, x, 24 - h, 1, h, "#a88a40"); P(g, x + 1, 24 - h, 1, h, "#7a6028"); for (let y = 24 - h + 3; y < 22; y += 4) { P(g, x - 2, y, 2, 1, "#c8a854"); P(g, x + 2, y + 1, 2, 1, "#b0903e"); } } P(g, 2, 21, 12, 3, "#8a6a2a"); P(g, 2, 21, 12, 1, "#c8a854"); };
  D.snowman = (g) => { shadow(g, 8.5, 14.5, 5, 1.2); ball(g, 8, 11.5, 4, 3, "#eef3fb", "#8a9ab8"); ball(g, 8, 6.5, 3, 2.5, "#f6f9fe", "#8a9ab8"); P(g, 7, 6, 1, 1, "#1e1e24"); P(g, 9, 6, 1, 1, "#1e1e24"); P(g, 8, 7, 2, 1, "#f07a2a"); P(g, 5, 9, 7, 1, "#c8302a"); P(g, 10, 10, 1, 2, "#c8302a"); P(g, 6, 3, 5, 1, "#1e1e24"); P(g, 7, 1, 3, 2, "#1e1e24"); };
  D.leafpile = (g) => { shadow(g, 8.5, 13, 7, 1.6); const C = [["#e07a24", "#9a4614"], ["#c8402a", "#7a2018"], ["#e8b82e", "#9a7414"], ["#a86a2a", "#5e3a16"]]; for (let y = 6; y < 14; y++) for (let x = 1; x < 15; x++) { const d = ((x - 8) / 7) ** 2 + ((y - 11) / 4.5) ** 2; if (d > 1) continue; P(g, x, y, 1, 1, C[Math.floor(hash(x >> 1, y, 541) * 4)][y < 9 ? 0 : (x + y) & 1]); } };
  D.puddle = (g, f) => { for (let y = 5; y < 13; y++) for (let x = 2; x < 14; x++) { const d = ((x - 7.5) / 5.5) ** 2 + ((y - 9) / 3.4) ** 2; if (d < 1) P(g, x, y, 1, 1, d > 0.75 ? "rgba(40,48,64,0.55)" : "rgba(110,130,160,0.55)"); } const r = f % 4; if (r < 3) { P(g, 7 - r, 9, 1, 1, "rgba(200,220,240,0.8)"); P(g, 8 + r, 9, 1, 1, "rgba(200,220,240,0.8)"); } };
  D.mailbox = (g) => { shadow(g, 8.5, 14.5, 3.5, 1); P(g, 7, 8, 2, 7, "#5a3a1e"); P(g, 7, 8, 1, 7, "#8a5a2c"); P(g, 4, 3, 8, 5, "#1e2028"); P(g, 5, 2, 6, 1, "#1e2028"); P(g, 5, 3, 6, 4, "#5a6270"); P(g, 5, 3, 6, 1, "#9aa2b0"); P(g, 12, 2, 1, 4, "#c8302a"); P(g, 12, 2, 2, 1, "#e85a4a"); };
  // a yard light on its own post (a porch light needs a wall; this one stands in the grass). 0 = off, 1 = on
  D.postlight = (g, f) => {
    shadow(g, 8.5, 22.5, 3.5, 1); P(g, 6, 21, 4, 2, "#2a2a32"); P(g, 6, 21, 4, 1, "#4a4a56");
    P(g, 7, 8, 2, 13, "#2a2a32"); P(g, 7, 8, 1, 13, "#55555f");
    P(g, 5, 2, 6, 1, "#2a2a32"); P(g, 6, 1, 4, 1, "#3a3a44"); P(g, 5, 3, 6, 5, "#1e1e24"); P(g, 6, 3, 4, 4, f ? "#ffe08a" : "#6a6050"); if (f) { P(g, 6, 3, 2, 2, "#fffbe0"); } P(g, 7, 3, 1, 4, "#1e1e24"); P(g, 5, 7, 6, 1, "#3a3a44");
  };
  // a garden arch over a worn path: marks a way through on open ground (back lots, lanes, side lawns)
  D.arch = (g) => {
    for (let y = 16; y < 24; y++) for (let x = 3; x < 13; x++) { const d = ((x + 0.5 - 8) / 5) ** 2 + ((y + 0.5 - 20) / 4) ** 2; if (d < 1 && (d < 0.7 || (x + y) & 1)) P(g, x, y, 1, 1, d < 0.45 ? "#a07a48" : "#8a6a3e"); }
    for (const [x, y] of [[6, 18], [9, 20], [6, 22]]) { P(g, x, y, 2, 1, "#c8b088"); P(g, x, y + 1, 2, 1, "#6a5030"); }
    shadow(g, 2.5, 22.5, 2, 0.8); shadow(g, 13.5, 22.5, 2, 0.8);
    for (const x of [1, 13]) { P(g, x, 4, 2, 19, "#5e3a1c"); P(g, x, 4, 1, 19, "#9a6a3a"); }
    for (let x = 1; x < 15; x++) { const y = 2 + Math.round(((x - 7.5) / 6.5) ** 2 * 2); P(g, x, y, 1, 2, "#7a4e26"); P(g, x, y, 1, 1, "#b08048"); }
    for (const [x, y] of [[1, 5], [2, 9], [13, 7], [14, 12], [1, 14], [4, 3], [10, 2], [13, 4]]) { P(g, x, y, 1, 1, "#2e6a2e"); P(g, x + 1, y + 1, 1, 1, "#4c9046"); }
  };
  // ---- shop and room dressing (so a bakery, a bank, a pharmacy, a motel office and a cafe don't share one room).
  // Opaque ones (oven, breadrack, medshelf, filecab, icemachine) stand over a solid tile and replace its look; the rest sit
  // on a counter top (register, bread, pastrycase, teller, espresso, deskbell) or a wall (keyrack, greencross).
  const BR = (g, x, y, w, c) => { P(g, x, y, w, 2, c); P(g, x, y, w, 1, lite(c, 0.4)); P(g, x + w - 1, y + 1, 1, 1, dark(c, 0.35)); };
  D.oven = (g) => {
    P(g, 0, 0, 16, 16, "#4a2018"); for (let r = 0; r < 4; r++) for (let b = -1; b < 3; b++) { const x = b * 8 + (r % 2 ? 4 : 0), y = r * 4; P(g, x + 1, y, 7, 3, (r + b) & 1 ? "#9a4a34" : "#a85a40"); P(g, x + 1, y, 7, 1, "#c4785a"); }
    P(g, 2, 5, 12, 10, "#2a1410"); P(g, 3, 4, 10, 1, "#2a1410"); P(g, 5, 3, 6, 1, "#2a1410");
    P(g, 3, 6, 10, 8, "#140806"); P(g, 4, 5, 8, 1, "#140806"); P(g, 4, 10, 8, 4, "#b8461a"); P(g, 5, 11, 6, 2, "#f0882a"); P(g, 6, 12, 4, 1, "#ffd27a");
    BR(g, 4, 8, 3, "#c8904a"); BR(g, 9, 8, 3, "#b87c38");
    P(g, 1, 14, 14, 2, "#7a7a82"); P(g, 1, 14, 14, 1, "#b8b8c0");
  };
  D.breadrack = (g) => {
    P(g, 0, 0, 16, 16, "#4a2c14"); P(g, 0, 0, 16, 1, "#8a5a30"); P(g, 0, 0, 1, 16, "#6a4422"); P(g, 15, 0, 1, 16, "#2e1a0a");
    for (const y of [1, 6, 11]) { P(g, 1, y, 14, 4, "#2a180a"); P(g, 0, y + 4, 16, 1, "#8a5a30"); if (y === 6) { P(g, 1, y + 1, 14, 1, "#e0b060"); P(g, 1, y + 2, 14, 1, "#c08038"); P(g, 2, y + 1, 1, 1, "#f4d898"); P(g, 8, y + 1, 1, 1, "#f4d898"); P(g, 2, y + 3, 13, 1, "#d8a050"); P(g, 2, y + 3, 13, 1, "#d8a050"); } else for (let x = 1; x < 14; x += 5) BR(g, x, y + 2, 4, ["#d8a050", "#c08038", "#e8c070"][(x + y) % 3]); }
  };
  D.pastrycase = (g) => {
    P(g, 0, 0, 16, 11, "#4a4a54"); P(g, 1, 0, 14, 10, "#bcd8e4"); P(g, 1, 0, 14, 1, "#f4fbff"); P(g, 1, 5, 14, 1, "#8aa4b0");
    const C = ["#e8b860", "#c86a3a", "#f4e0c0", "#e05a7a", "#8a4a2a"];
    for (let i = 0; i < 4; i++) { const x = 2 + i * 3; P(g, x, 2, 2, 2, C[i % 5]); P(g, x, 2, 1, 1, lite(C[i % 5], 0.45)); P(g, x + 1, 7, 2, 2, C[(i + 2) % 5]); P(g, x + 1, 7, 1, 1, lite(C[(i + 2) % 5], 0.45)); }
    P(g, 2, 1, 3, 1, "rgba(255,255,255,0.7)"); P(g, 0, 10, 16, 1, "#2a2a30");
  };
  D.register = (g) => { shadow(g, 8.5, 6.5, 5, 1); P(g, 4, 1, 8, 6, "#2a2a32"); P(g, 5, 1, 6, 2, "#4a4a56"); P(g, 6, 1, 4, 1, "#8ae06a"); P(g, 5, 4, 6, 2, "#6a6a76"); for (let x = 5; x < 11; x += 2) P(g, x, 4, 1, 1, "#c8c8d0"); P(g, 4, 6, 8, 1, "#1a1a20"); };
  D.bread = (g) => { shadow(g, 8.5, 4.5, 6.5, 1); BR(g, 1, 1, 5, "#d09048"); BR(g, 7, 2, 4, "#c07c38"); P(g, 2, 1, 1, 1, "#8a5420"); P(g, 4, 1, 1, 1, "#8a5420"); P(g, 11, 0, 4, 1, "#e0b060"); P(g, 10, 1, 4, 1, "#e0b060"); P(g, 9, 2, 3, 1, "#c08038"); };
  D.deskbell = (g) => { shadow(g, 6, 4.5, 5, 1); P(g, 1, 2, 7, 3, "#f0ece0"); P(g, 4, 2, 1, 3, "#c8c0b0"); P(g, 2, 3, 2, 1, "#5a5a6a"); P(g, 5, 3, 2, 1, "#5a5a6a"); P(g, 11, 3, 3, 2, "#c8a030"); P(g, 11, 2, 3, 1, "#f0d060"); P(g, 12, 1, 1, 1, "#f0d060"); P(g, 10, 5, 5, 1, "#6a5a2a"); };
  D.teller = (g) => { P(g, 1, 0, 14, 4, "rgba(190,220,235,0.55)"); P(g, 0, 0, 1, 5, "#a88a3a"); P(g, 15, 0, 1, 5, "#a88a3a"); P(g, 0, 0, 16, 1, "#e0c060"); for (let x = 3; x < 15; x += 3) P(g, x, 1, 1, 3, "#c8a040"); P(g, 5, 4, 6, 1, "#5a4a2a"); P(g, 2, 1, 2, 1, "rgba(255,255,255,0.8)"); };
  D.espresso = (g) => {
    shadow(g, 8.5, 7, 7, 1.2); P(g, 2, 0, 12, 7, "#2a2a30"); P(g, 3, 0, 10, 6, "#c8ccd4"); P(g, 3, 0, 10, 1, "#f4f6fa"); P(g, 3, 1, 1, 5, "#eef0f4"); P(g, 12, 1, 1, 5, "#8a8e98");
    P(g, 2, -0, 12, 1, "#b8302a"); P(g, 5, 2, 6, 1, "#3a3a44"); P(g, 7, 2, 2, 1, "#e04a3a"); P(g, 4, 4, 2, 2, "#3a3a44"); P(g, 10, 4, 2, 2, "#3a3a44"); P(g, 4, 6, 2, 1, "#f0ece4"); P(g, 10, 6, 2, 1, "#f0ece4");
  };
  D.medshelf = (g) => {
    P(g, 0, 0, 16, 16, "#c4c8ce"); P(g, 0, 0, 16, 1, "#f2f4f6"); P(g, 0, 0, 1, 16, "#e2e4e8"); P(g, 15, 0, 1, 16, "#868a92");
    const C = ["#e04a4a", "#3a9a5a", "#f6f6f4", "#3a6ac8", "#e8b830", "#a85ac8", "#f09a3a"];
    for (const y of [1, 6, 11]) { P(g, 1, y, 14, 4, "#e6eeea"); P(g, 0, y + 4, 16, 1, "#9aa0a8"); let x = 1; while (x < 15) { const w = hash(x, y, 601) < 0.45 ? 2 : 1, h = 2 + Math.floor(hash(x, y, 602) * 2), c = C[Math.floor(hash(x, y, 603) * 7)]; P(g, x, y + 4 - h, w, h, c); P(g, x, y + 4 - h, 1, 1, lite(c, 0.5)); x += w + (hash(x, y, 604) < 0.3 ? 1 : 0); } }
  };
  D.greencross = (g) => { P(g, 5, 2, 7, 7, "#e8f0ec"); P(g, 7, 3, 3, 5, "#2aa04a"); P(g, 6, 4, 5, 3, "#2aa04a"); P(g, 7, 3, 1, 5, "#5ad07a"); P(g, 6, 4, 5, 1, "#5ad07a"); P(g, 4, 9, 9, 1, "rgba(14,10,40,0.35)"); };
  D.filecab = (g) => { P(g, 0, 0, 16, 16, "#3a3e46"); P(g, 1, 0, 14, 15, "#8a909a"); P(g, 1, 0, 14, 1, "#b8bec8"); P(g, 14, 0, 1, 15, "#5a606a"); for (const y of [1, 6, 11]) { P(g, 2, y, 12, 4, "#9aa0aa"); P(g, 2, y + 3, 12, 1, "#6a707a"); P(g, 6, y + 1, 4, 1, "#d8dce2"); P(g, 7, y + 2, 2, 1, "#4a4e56"); } P(g, 0, 15, 16, 1, "#22242a"); };
  D.keyrack = (g) => { P(g, 2, 3, 12, 9, "#5a3418"); P(g, 3, 4, 10, 7, "#8a5a2c"); P(g, 3, 4, 10, 1, "#a87440"); for (let r = 0; r < 2; r++) for (let i = 0; i < 4; i++) { const x = 4 + i * 2 + r, y = 5 + r * 3; P(g, x, y, 1, 1, "#3a2a1a"); P(g, x, y + 1, 1, 2, (i + r) % 3 ? "#e0c050" : "#c8c8d0"); } P(g, 2, 12, 12, 1, "rgba(14,10,40,0.3)"); };
  D.icemachine = (g) => {
    P(g, 0, 0, 16, 16, "#3a3e48"); P(g, 1, 0, 14, 15, "#c8ccd4"); P(g, 1, 0, 14, 1, "#f0f2f6"); P(g, 1, 0, 1, 15, "#e4e8ee"); P(g, 14, 0, 1, 15, "#8a8e98");
    P(g, 3, 2, 10, 5, "#2a5a9a"); P(g, 4, 3, 8, 3, "#6aaee8"); P(g, 5, 3, 1, 3, "#ffffff"); P(g, 7, 3, 2, 1, "#ffffff"); P(g, 7, 4, 1, 1, "#ffffff"); P(g, 7, 5, 2, 1, "#ffffff"); P(g, 10, 3, 2, 1, "#ffffff"); P(g, 10, 4, 1, 1, "#ffffff"); P(g, 10, 5, 2, 1, "#ffffff");
    P(g, 3, 9, 10, 5, "#9aa0aa"); P(g, 3, 9, 10, 1, "#5a5e68"); P(g, 7, 11, 2, 1, "#4a4e58"); P(g, 0, 15, 16, 1, "#22242a");
  };
  D.rotary = (g) => { for (let y = 1; y < 6; y++) for (let x = 2; x < 14; x++) if (((x - 7.5) / 6) ** 2 + ((y - 3.5) / 2.6) ** 2 < 1) P(g, x, y, 1, 1, (x + y) & 1 ? "#f4f0e4" : "#e0dac8"); shadow(g, 8, 5, 4.5, 1); P(g, 5, 1, 6, 4, "#1a1a1e"); P(g, 5, 1, 6, 1, "#3a3a44"); P(g, 4, 0, 8, 1, "#2a2a30"); P(g, 7, 2, 2, 2, "#c8c8c0"); P(g, 7, 2, 1, 1, "#ffffff"); };
  // the observatory's 16-inch: a white tube on a black pier, pointing up at the slit (tall: the tube rises over the wall)
  D.telescope = (g) => {
    if (GFX.tileCanvas) g.drawImage(GFX.tileCanvas("wood", 3, 0), 0, 8);
    shadow(g, 8.5, 22.5, 6.5, 1.4); P(g, 4, 20, 9, 3, "#1e1e24"); P(g, 4, 20, 9, 1, "#4a4a56"); P(g, 6, 13, 5, 8, "#2a2a32"); P(g, 6, 13, 2, 8, "#55555f"); P(g, 10, 13, 1, 8, "#18181e");
    P(g, 5, 11, 7, 3, "#3a3a44"); P(g, 5, 11, 7, 1, "#6a6a78"); P(g, 11, 12, 3, 2, "#c8a040"); // mount and counterweight arm
    for (let i = 0; i < 14; i++) { const cx = 10 - i * 0.45, y = 12 - i, x = Math.round(cx) - 2; P(g, x, y, 6, 1, "#5a6070"); P(g, x + 1, y, 4, 1, i > 10 ? "#2a2a32" : "#e8ecf2"); if (i <= 10) { P(g, x + 1, y, 1, 1, "#ffffff"); P(g, x + 4, y, 1, 1, "#a8b0be"); } }
    P(g, 9, 4, 1, 4, "#3a3a44"); P(g, 10, 3, 1, 2, "#3a3a44"); P(g, 11, 13, 2, 2, "#2a2a32"); P(g, 12, 14, 1, 2, "#8a8a94"); // finder, eyepiece
  };
  GFX.PROPS = {
    cup: {}, coffee: { frames: 4, speed: 14 }, steam: { frames: 4, speed: 14 }, phone: { frames: 2, speed: 30, glow: 1 }, machine: { frames: 2, speed: 40, glow: 1 },
    bucket: {}, box: {}, boxes: {}, umbrella: {}, umbrella_open: {}, flashlight: { glow: 1 }, candle: { frames: 4, speed: 8, glow: 1 }, cake: { frames: 2, speed: 10, glow: 1 },
    blinker: { frames: 2, speed: 45, glow: 1 }, neon_L: { frames: 8, speed: 12, glow: 1 }, smoke: { frames: 6, speed: 14, tall: 1 }, flag: { frames: 4, speed: 12, tall: 1 },
    coil: { frames: 4, speed: 10, glow: 1 }, lantern: { frames: 4, speed: 10, glow: 1 }, porchlight: { frames: 2, glow: 1 }, newspaper: {}, wreath: {},
    pumpkin: { frames: 3, speed: 9, glow: 1 }, pumpkins: { frames: 3, speed: 9, glow: 1 }, hay: {}, cornstalks: { tall: 1 }, snowman: {}, leafpile: {}, puddle: { frames: 4, speed: 12 }, mailbox: {},
    postlight: { frames: 2, glow: 1, tall: 1 }, arch: { tall: 1 },
    oven: {}, breadrack: {}, pastrycase: {}, register: {}, bread: {}, deskbell: {}, teller: {}, espresso: {}, medshelf: {}, greencross: {}, filecab: {}, keyrack: {}, icemachine: {}, telescope: { tall: 1 }, rotary: {},
  };
  // pumpkin frames: 0 = daytime (dark carved face), 1-2 = lit flicker; porchlight 0 = off, 1 = on
  GFX.propFrame = function (name, tick, lit) {
    const p = GFX.PROPS[name] || {}; if (name === "pumpkin" || name === "pumpkins") return lit ? 1 + (Math.floor(tick / p.speed) % 2) : 0;
    if (name === "porchlight" || name === "postlight") return lit ? 1 : 0; return p.frames ? Math.floor(tick / (p.speed || 12)) % p.frames : 0;
  };
  GFX.propCanvas = function (name, frame) {
    const p = GFX.PROPS[name]; if (!p) return null; const f = p.frames ? (frame | 0) % p.frames : 0, key = "pr:" + name + ":" + f;
    let c = cache.get(key); if (c) return c; c = mk(16, p.tall ? 24 : 16); D[name](c.getContext("2d"), f); if (p.tall) c.oy = -8; cache.set(key, c); return c;
  };
  const GLOW = { candle: [8, 5, 10, "#ffb05a", 0.45], cake: [8, 4, 12, "#ffb05a", 0.4], phone: [8, 9, 8, "#8ac8ff", 0.35], machine: [10, 8, 5, "#ff4a3a", 0.5], blinker: [8, 7, 6, "#ff4a3a", 0.6],
    neon_L: [8, 7, 14, "#ffa040", 0.5], coil: [8, 2, 8, "#a8d8ff", 0.5], lantern: [8, 8, 16, "#ffc060", 0.45], porchlight: [8, 7, 20, "#ffd27a", 0.42], postlight: [8, 5, 22, "#ffd27a", 0.42], flashlight: [11, 10, 6, "#fff0c0", 0.6], pumpkin: [8, 10, 12, "#ff9a30", 0.42], pumpkins: [6, 10, 12, "#ff9a30", 0.42] };
  GFX.propGlow = function (name, frame) {
    const gdef = GLOW[name]; if (!gdef) return null; const f = (frame | 0);
    if (((name === "pumpkin" || name === "pumpkins" || name === "porchlight" || name === "postlight") && !f) || (name === "phone" && !f) || (name === "machine" && !f) || (name === "blinker" && !f) || (name === "neon_L" && LON[f % 8] === 0)) return null;
    const [x, y, r, col, a] = gdef, k = name === "neon_L" && LON[f % 8] === 2 ? 0.5 : name === "candle" || name === "pumpkin" || name === "pumpkins" ? [1, 0.85, 1.1, 0.9][f % 4] : 1;
    const key = "pg:" + name + ":" + Math.round(k * 10); let c = cache.get(key); if (c) return c;
    const src = GFX.glow(r, col, Math.round(a * k * 100) / 100); c = mk(src.width, src.height); c.getContext("2d").drawImage(src, 0, 0); c.ox = x - r; c.oy = y - r + (GFX.PROPS[name].tall ? -8 : 0); cache.set(key, c); return c;
  };
  // emissive pixels only (flames, carved faces, screens, neon, bulbs): draw AFTER the night grade, source-over, at the prop's
  // position, so lit parts stay bright the way lamp heads do. null when the prop/frame has nothing lit.
  const EMIT = new Set(["#ffb43a", "#fff4c0", "#ffc04a", "#ffe08a", "#ff3a2a", "#ff4a3a", "#9ad0ff", "#e0f2ff", "#ffb04a", "#fff0c0", "#a8682a", "#c8e8ff", "#e8f6ff", "#ffd27a", "#f0b040", "#fffbe0", "#ff9a30"]);
  GFX.propLit = function (name, frame) {
    if (!GLOW[name]) return null; const p = GFX.PROPS[name], f = p.frames ? (frame | 0) % p.frames : 0, key = "pl:" + name + ":" + f; if (cache.has(key)) return cache.get(key);
    const src = GFX.propCanvas(name, f), c = mk(src.width, src.height), g = c.getContext("2d"); g.drawImage(src, 0, 0);
    const im = g.getImageData(0, 0, c.width, c.height), d = im.data; let any = false;
    for (let i = 0; i < d.length; i += 4) { const hx = "#" + [d[i], d[i + 1], d[i + 2]].map((v) => v.toString(16).padStart(2, "0")).join(""); if (d[i + 3] === 255 && EMIT.has(hx)) any = true; else d[i + 3] = 0; }
    g.putImageData(im, 0, 0); const out = any ? c : null; if (out) { out.ox = src.ox; out.oy = src.oy; } cache.set(key, out); return out;
  };
  // flashlight cone for dark maps (additive): dir = up/down/left/right, len in px; lens point at (c.ax, c.ay)
  GFX.beam = function (dir, len) {
    len = len || 56; const key = "bm:" + dir + len; let c = cache.get(key); if (c) return c;
    const W = len + 4, Hh = Math.round(len * 0.9) + 4, horiz = dir === "left" || dir === "right"; c = mk(horiz ? W : Hh, horiz ? Hh : W); const g = c.getContext("2d");
    const img = g.createImageData(c.width, c.height), d = img.data;
    for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) {
      const t = i / len, half = 2 + t * len * 0.42, off = Math.abs(j - Hh / 2); if (t > 1 || off > half) continue;
      const e = (1 - t) * (1 - off / half * 0.7) * 1.4 + (GFX.bayer(i, j) - 0.5) * 0.5, k = Math.max(0, Math.min(4, Math.round(e * 4))) / 4; if (!k) continue;
      let x = i, y = j; if (dir === "left") x = W - 1 - i; if (dir === "up") { x = j; y = W - 1 - i; } if (dir === "down") { x = j; y = i; }
      const q = (y * c.width + x) * 4; d[q] = 255; d[q + 1] = 240; d[q + 2] = 190; d[q + 3] = Math.round(k * 0.32 * 255);
    }
    g.putImageData(img, 0, 0);
    c.ax = dir === "right" ? 0 : dir === "left" ? c.width : Math.round(c.width / 2); c.ay = dir === "down" ? 0 : dir === "up" ? c.height : Math.round(c.height / 2);
    cache.set(key, c); return c;
  };
  GFX.eaveLights = function (frame, lit) { const f = lit ? (frame | 0) & 3 : 0, key = "ev:" + f + (lit ? 1 : 0); let c = cache.get(key); if (c) return c; c = mk(16, 16); GFX._bulbs(c.getContext("2d"), f, !!lit); cache.set(key, c); return c; };
  GFX.eaveGlow = function (frame) {
    const f = (frame | 0) & 3, key = "eg:" + f; let c = cache.get(key); if (c) return c; c = mk(16, 24); const g = c.getContext("2d"); g.globalCompositeOperation = "lighter";
    const BC = ["#e8382e", "#3ac85a", "#3a7ae8", "#f0c030", "#f07a2a"];
    for (let x = 1; x < 16; x += 4) { if (((x >> 2) + f) % 4 === 0) continue; const sag = [0, 0, 1, 1, 1, 1, 0, 0][x & 7], gl = GFX.glow(5, BC[(x >> 2) % 5], 0.5); g.drawImage(gl, x - 5 + 0.5 | 0, 14 + sag - 5); }
    cache.set(key, c); return c;
  };
  GFX.doorDressing = function (holiday, frame, lit) {
    if (holiday === "christmas" && lit) return null; // a wreath isn't a light: it is drawn once, before the grade
    const f = lit ? 1 + ((frame | 0) % 2) : 0, key = "dd:" + holiday + f; let c = cache.get(key); if (c) return c; c = mk(16, 16); const g = c.getContext("2d");
    if (holiday === "christmas") { g.translate(0, -1); D.wreath(g); } else if (holiday === "halloween") pumpkin(g, 3, 13, 2.8, 2.1, true, f > 0, f); else return null;
    cache.set(key, c); return c;
  };
})();

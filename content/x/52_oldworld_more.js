// ORION Retro expansion, R4: Rome and the Levant (content/x/52_oldworld_more.js). Prefix rv_ (maps, scripts, flags,
// items, enemies, troops, quests qrv_). Design: Design/EXPANSION.md §3.4, §4.1 (Agnese "Perugia, 1976"), §4.3, §4.4 (L23,
// L27), §8. Real clock, real sun, real weather: Rome maps run on Europe/Rome, the Levant maps on Asia/Amman (life.js).
//
// MAPS
//   rv_campo     The Campo, a market square. Up the alley at rome_city (12,1). Market Mon-Sat 7-14, Franca's tomatoes
//                (L23 "Non si tocca"); riposo and the street sweepers; the passeggiata and the accordion in the evening;
//                students at night. The alimentari keeps shop hours, the minimarket keeps its own.
//   rv_river     Lungotevere: the plane trees, the walk along the water, the fisherman. Up the alley at rome_city (1,1).
//                The 118 bus stop to the catacomb.
//   rv_convent   Agnese's convent: chapel, refectory, the turn. Up the alley at rome_city (23,1). Vespers 18-19,
//                lunch after Sext 12-14, supper after vespers 19-21, the Great Silence from 21 (the portress answers
//                the bell through the turn). Agnese's "Perugia, 1976" is told at the table (qrv_supper).
//   rv_collegio  The Specola of the Collegio Brancati (fictional): the observing room, instruments under cloth, the
//                logbooks, a meridian line that the real sun crosses at real solar noon. Up the alley at rome_city (32,1).
//                Mon-Sat 9-21. Elise's chapter (A2) is NOT written here; see the markers below.
//   rv_sala      The cafe's back room, through the bead curtain at rome_cafe (11,3): the customers' photo wall, 1974 on.
//                Bev's 1979 photo and the waiter's line (L27). The copy Orion buys is A7's; see the markers below.
//   rv_catacomb  Dungeon "The Copyists" (36x28). The Ostiliani catacomb on the Appia (fictional), 9-17, closed Wednesdays.
//                By the 118 from rv_river. Four scripted fights on the route, then The Gloss. Tomas at the bottom.
//   rv_hill      The hill above the Levant town (region levant). From lev_site's south-east corner (28,12). The flock's
//                evening count seen from above; kites after school; the Friday picnic.
//   rv_rania     Rania's house (region levant). Up the lane at lev_site (1,1). Sami's homework, tea from 14:00.
//   rv_khan      Dungeon "The Khan" (30x30, region levant), south of the hill. A caravanserai ruin, its gate barred from
//                inside. Four scripted fights on the route, then the Lost Caravan. Rania reads six names.
// QUESTS  qrv_supper "Not From a Box" (Agnese), qrv_copyists "The Copyists" (Tomas), qrv_khan "Was Here" (Rania).
// TIME TERMS (registered with life.js as time terms):
//   rv_prayer:<fajr|shuruq|dhuhr|asr|maghrib|isha> (the current period) and the bare word rv_adhan (within five minutes
//     after a call), from the real sun at the map's place: Fajr and Isha at 18 degrees below the horizon, Asr at shadow =
//     1 + noon shadow, Maghrib 3 minutes after sunset (the Jordanian margin). Texture only; nothing waits on them.
//   rv_ha (the sun's hour angle at the map's place, degrees; 0 = solar noon): the Specola's meridian line.
//   rv_sami_home: Sami is home 14-21 on school days (Sunday-Thursday), 9-21 on Friday and Saturday.
// ART  Chained tile drawers (G.tileDrawers): tufa and loculi in rv_catacomb, limestone in rv_khan, ochre stucco and
//   terracotta (the engine's own building art, a Roman palette) on rv_campo and rv_river. Other maps are untouched.
// BALANCE  Route fights 2.0 rounds at 85-96% HP left (GEAR=none and low), like every Act IV normal; The Gloss and the
//   Lost Caravan are demoted-style headlines (noRun, size 2, no boss flag): 3.8 / 4.0 rounds at GEAR=low. Their script
//   ids carry "rome" / "lev_" so tools/balance.js places them in Act IV.
// PUSHES onto other files' data (add-only, via the helpers): warps + plaques on rome_city; the bead curtain on
//   rome_cafe; Tomas's desk on rome_archive; Agnese's card on ow_bindery; the lane, the hill path, Rania's call and
//   the shepherd's question on lev_site. Runtime only: ["npc","ow_tomas"/"ow_rania","hide"/"show"] while they are out
//   with you (both defs have no cond, so "show" restores them exactly).
// FLAGS READ from other files: questdone:qrm_bindery, questdone:qrm_copyist, questdone:qlv_three_translations,
//   questdone:qlv_shepherd, ow_bindery_seen, tn_booth4. Every flag set here is rv_*.
//
// FOR THE ARC PACKAGES (push with addNpc/addEvent at these markers; nothing of mine sits on them):
//   A2 (Elise, IV, evening): rv_collegio. The glass case with the logbook is the solid tile [15,7]: put the act event
//     there (nothing of mine is on it). Markers: logbook_case [14,7] (the tile in front of the case), elise_spot [13,7],
//     custodian_desk [3,7]. The custodian is npc rv_custodian (Signor Ruggeri), present 9-21 Mon-Sat; the street door
//     is closed Sundays and 21-9. Free floor for an Elise npc: [12,7], [13,8].
//   A7 (Bev, IV): rv_sala. bev_photo [6,1] (stand here; the photo is the wall tile [6,0], my rv_sala_bev, which plays
//     L27 and sets rv_bev_seen), till [8,3] (free floor for the waiter's till: "buy a copy"), a7_free [4,3].
//     Gate the copy on rv_bev_seen. The waiter speaks as "Waiter" (portrait man1, as in 50_oldworld).
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "quests", "portraits", "people", "barks", "talks", "conds", "condCheck", "condNum", "condWords", "hooks", "places", "tileDrawers"]) G[k] = G[k] || {};
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);

  // ===========================================================================
  // Helpers (the bible's spot/addNpc/addEvent, as in 50_oldworld and 22_arden_more)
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
  function addEventAt(mapId, e) { const m = G.maps[mapId]; if (!m) return; if (taken(m, e.x, e.y)) throw new Error(`52: ${mapId} ${e.x},${e.y} is taken`); (m.events = m.events || []).push(e); }
  function addWarp(mapId, w) { const m = G.maps[mapId]; if (!m) return; if (taken(m, w.x, w.y)) throw new Error(`52: ${mapId} ${w.x},${w.y} is taken`); (m.warps = m.warps || []).push(w); }
  function stepLine(mapId, y, x0, x1, script, cond) {
    const m = G.maps[mapId]; if (!m) return;
    for (let x = x0; x <= x1; x++) { const ch = (m.tiles[y] || "")[x]; if (ch && !solid(ch) && !taken(m, x, y)) (m.events = m.events || []).push({ x, y, on: "step", script, cond }); }
  }
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      w, h,
      get(x, y) { return (g[y] || [])[x]; },
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      box(x, y, rw, rh, c) { for (let i = 0; i < rw; i++) { this.set(x + i, y, c); this.set(x + i, y + rh - 1, c); } for (let j = 0; j < rh; j++) { this.set(x, y + j, c); this.set(x + rw - 1, y + j, c); } },
      hline(x0, x1, y, c) { for (let x = x0; x <= x1; x++) this.set(x, y, c); },
      vline(x, y0, y1, c) { for (let y = y0; y <= y1; y++) this.set(x, y, c); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const W = (ms) => ["wait", ms];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const sc = (id, cmds) => { G.scripts[id] = cmds; return id; };
  const npc = (id, x, y, look, talk, extra) => Object.assign({ id, x, y, look, dir: "down", wander: false, talk }, extra || {});
  const act = (x, y, script, cond) => (cond ? { x, y, on: "act", script, cond } : { x, y, on: "act", script });
  const step = (x, y, script, cond) => ({ x, y, on: "step", script, cond });
  const lore = (id, x, y, cmds) => { G.scripts[id] = typeof cmds === "string" ? [["say", null, cmds]] : cmds; return act(x, y, id); };
  // a one-time find; the script id doubles as its flag
  const chest = (id, x, y, text, items, gold) => { G.scripts[id] = [["sfx", "item"], ...N(text), ...items.map(([i, n]) => give(i, n)), ...(gold ? [["gold", gold]] : []), set(id)]; return act(x, y, id, "!" + id); };
  const RAIN = "weather:drizzle,rain,storm";
  const MARKET = "wd:mon,tue,wed,thu,fri,sat&hour>=7&hour<14";

  // ===========================================================================
  // Time terms: the prayer times (real sun, real place) and the sun's hour angle (the meridian line)
  // ===========================================================================
  const PR = ["fajr", "dhuhr", "asr", "maghrib", "isha"];
  const PCACHE = {};
  const regT = () => { const L = G.life; if (L && L.addTimeTerm && !regT.done) { for (const t of ["rv_prayer", "rv_adhan", "rv_ha", "rv_sami_home"]) L.addTimeTerm(t); regT.done = 1; } };
  function prayerTimes(mapId) { // local minutes since midnight for the five calls today at that map's place
    const L = G.life, geo = L.geo(mapId), c = L.clock(mapId), key = geo.lat + "," + geo.lon + ":" + c.y + "-" + c.mo + "-" + c.d;
    if (PCACHE[key]) return PCACHE[key];
    const mid = c.ms - (c.h * 60 + c.mi) * 60000 - (((c.ms % 60000) + 60000) % 60000);
    const alt = (m) => L.sunAt(mid + m * 60000, geo.lat, geo.lon).alt;
    let noon = 720, best = -99;
    for (let m = 600; m <= 900; m += 2) { const a = alt(m); if (a > best) { best = a; noon = m; } }
    const back = (deg) => { for (let m = noon; m > 0; m--) if (alt(m) <= deg) return m + 1; return 300; };
    const fwd = (deg) => { for (let m = noon; m < 1439; m++) if (alt(m) <= deg) return m; return 1260; };
    const asrAlt = (Math.atan(1 / (1 + Math.tan(((90 - best) * Math.PI) / 180))) * 180) / Math.PI;
    const t = { fajr: back(-18), shuruq: back(-0.833), dhuhr: noon + 2, asr: fwd(asrAlt), maghrib: fwd(-0.833) + 3, isha: fwd(-18) };
    return (PCACHE[key] = t);
  }
  const nowMin = (mapId) => { const c = G.life.clock(mapId); return c.h * 60 + c.mi; };
  G.conds.rv_prayer = (arg, S, X) => {
    regT(); if (!G.life || !G.life.sunAt) return false;
    const id = X && X.MID, t = prayerTimes(id), m = nowMin(id);
    const cur = m >= t.isha || m < t.fajr ? "isha" : m >= t.maghrib ? "maghrib" : m >= t.asr ? "asr" : m >= t.dhuhr ? "dhuhr" : m >= t.shuruq ? "shuruq" : "fajr";
    return String(arg).split(",").map((s) => s.trim()).includes(cur);
  };
  G.condCheck.rv_prayer = (arg, where, E) => { for (const v of String(arg).split(",")) if (!PR.concat("shuruq").includes(v.trim())) E(`${where}: rv_prayer "${v}" unknown (${PR.join(", ")}, shuruq)`); };
  G.condWords.rv_adhan = (S, X) => {
    regT(); if (!G.life || !G.life.sunAt) return false;
    const id = X && X.MID, t = prayerTimes(id), m = nowMin(id);
    return PR.some((p) => m >= t[p] && m < t[p] + 5);
  };
  G.condNum.rv_ha = (S, X) => { regT(); const L = G.life; if (!L || !L.sunAt) return 99; const geo = L.geo(X && X.MID); return L.sunAt(L.now(), geo.lat, geo.lon).ha; };
  on("boot", regT);
  regT();

  // ===========================================================================
  // Tile art for two places the stock tiles can't say (drawn through the E1 tile-drawer registry, chained, so any
  // other package's drawer for the same tile still runs on its own maps): the catacomb's tufa and loculi, and the
  // khan's limestone. Cached 16x16 canvases; nothing allocated per frame.
  // ===========================================================================
  const TC = {};
  const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const speck = (g, v, a, b) => { for (let i = 0; i < 12; i++) R(g, (v * 7 + i * 5) % 16, (v * 3 + i * 11) % 16, 1, 1, i % 2 ? a : b); };
  function tileArt(key, draw) {
    if (TC[key]) return TC[key];
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas"); c.width = c.height = 16; draw(c.getContext("2d")); return (TC[key] = c);
  }
  const ART = {
    loculus: (v) => tileArt("loc" + v, (g) => {
      R(g, 0, 0, 16, 16, "#7a634a"); speck(g, v, "#8d7458", "#5e4a36");
      for (const y of [2, 9]) {
        if ((v + y) % 3 === 0) { R(g, 1, y, 14, 5, "#cfc6b2"); R(g, 1, y, 14, 1, "#e8e0cc"); R(g, 1, y + 4, 14, 1, "#9a917e"); R(g, 4, y + 2, 7, 1, "#8a8270"); }
        else { R(g, 1, y, 14, 5, "#241a12"); R(g, 1, y, 14, 1, "#4a3a2a"); R(g, 2, y + 4, 12, 1, "#3a2c20"); }
      }
      R(g, 0, 15, 16, 1, "#4a3a2a");
    }),
    tufa: (face, v) => tileArt("tufa" + (face ? 1 : 0) + v, (g) => {
      if (face) { R(g, 0, 0, 16, 16, "#8a7258"); speck(g, v, "#9a8264", "#6e5a44"); R(g, 0, 0, 16, 1, "#a08868"); R(g, 0, 12, 16, 3, "#6a5440"); R(g, 0, 15, 16, 1, "#3e3024"); }
      else { R(g, 0, 0, 16, 16, "#3a2e24"); speck(g, v, "#463828", "#2e241c"); }
    }),
    ashlar: (face, v) => tileArt("ash" + (face ? 1 : 0) + v, (g) => {
      if (face) {
        R(g, 0, 0, 16, 16, "#a8946c");
        for (const [x, y, w] of [[0, 0, 8], [8, 0, 8], [0, 5, 5], [5, 5, 7], [12, 5, 4], [0, 10, 9], [9, 10, 7]]) {
          const c = (x + y + v) % 3 === 0 ? "#cdb98e" : (x + v) % 2 ? "#d8c69c" : "#c4ae82";
          R(g, x, y, w - 1, 4, c); R(g, x, y, w - 1, 1, "#e6d8b2");
        }
        R(g, 0, 14, 16, 2, "#7a6848");
      } else { R(g, 0, 0, 16, 16, "#d2c094"); speck(g, v, "#e0d0a8", "#b8a47a"); R(g, 0, 0, 16, 1, "#e8dcbc"); R(g, 0, 15, 16, 1, "#a8946c"); }
    }),
  };
  function chainDrawer(name, mapId, fn) {
    const prev = G.tileDrawers[name];
    G.tileDrawers[name] = (X, t) => (X && X.mapId === mapId ? fn(X, t) : prev ? prev(X, t) : false);
  }
  const blit = (t, c) => { if (!c) return false; t.g.drawImage(c, t.sx, t.sy); return true; };
  chainDrawer("shelf", "rv_catacomb", (X, t) => blit(t, ART.loculus(t.v)));
  chainDrawer("iwall", "rv_catacomb", (X, t) => { const b = X.tileAt(t.tx, t.ty + 1); return blit(t, ART.tufa(b != null && b !== "-" && b !== "k", t.v)); });
  chainDrawer("wall", "rv_khan", (X, t) => { const b = X.tileAt(t.tx, t.ty + 1); return blit(t, ART.ashlar(b != null && b !== "#", t.v)); });
  // Roman fronts on the Campo and the river road: ochre stucco, terracotta, green shutters (the engine's own building art)
  const ROMAN = { id: "rv_roman", wall: "stucco", wc: "#d8a466", wd: "#b07c44", rc: "#b4553a", rd: "#7a3424", rl: "#d0765a", trim: "#efe6d2", glass: "#3a4a5a", door: "#5a3a24", shutter: "#4a6a3a" };
  for (const mapId of ["rv_campo", "rv_river"]) for (const name of ["wall", "window", "door", "roof"]) chainDrawer(name, mapId, (X, t) => {
    const GF = window.GFX; if (!GF || !GF.buildingTile) return false;
    const at = (dx, dy) => X.tileAt(t.tx + dx, t.ty + dy);
    const pos = name === "roof" ? { top: at(0, -1) !== "R", bottom: at(0, 1) !== "R", left: at(-1, 0) !== "R", right: at(1, 0) !== "R" } : null;
    t.g.drawImage(GF.buildingTile(name, ROMAN, t.v, pos), t.sx, t.sy); return true;
  });

  // ===========================================================================
  // Looks, portraits, items, quests
  // ===========================================================================
  Object.assign(G.looks, {
    rv_franca: { hair: "#3a2a20", skin: "#e2b48c", shirt: "#8a3a2a", pants: "#3a3430", style: "bun" },
    rv_flowers: { hair: "#8a8a8a", skin: "#e8c29e", shirt: "#4a7a4a", pants: "#3a3a40", style: "long" },
    rv_grocer: { hair: "#cfcfcf", skin: "#e6be98", shirt: "#f0f0ea", pants: "#3a3a44", style: "bald" },
    rv_mini: { hair: "#141414", skin: "#a8744e", shirt: "#3a5a8a", pants: "#2a2a34", style: "short" },
    rv_accordion: { hair: "#5a4a3a", skin: "#d8a47e", shirt: "#6a2a3a", pants: "#2a2a30", style: "cap" },
    rv_student: { hair: "#2a1a10", skin: "#f0c8a0", shirt: "#c8a030", pants: "#3a4a6a", style: "long" },
    rv_student2: { hair: "#1a1a1a", skin: "#e6be98", shirt: "#2a6a6a", pants: "#2a2a30", style: "short" },
    rv_fisher: { hair: "#d0d0d0", skin: "#d8a47e", shirt: "#5a5a3a", pants: "#3a3a30", style: "cap" },
    rv_couple: { hair: "#6a3a1a", skin: "#efcaa8", shirt: "#b04a5a", pants: "#2a2a34", style: "long" },
    rv_portress: { hair: "#2a2a2a", skin: "#efcfb2", shirt: "#2a2a34", pants: "#2a2a34", style: "nun" },
    rv_paola: { hair: "#2a2a2a", skin: "#f0d4bc", shirt: "#3a3a44", pants: "#3a3a44", style: "nun" },
    rv_benedetta: { hair: "#2a2a2a", skin: "#7a4a2a", shirt: "#3a3a44", pants: "#3a3a44", style: "nun" },
    rv_custodian: { hair: "#bcbcbc", skin: "#e8c09a", shirt: "#4a4a5a", pants: "#2a2a30", style: "coat", acc: ["glasses"] },
    rv_valli: { hair: "#d8d0c8", skin: "#efcaa8", shirt: "#6a4a7a", pants: "#3a3040", style: "bun", acc: ["glasses"] },
    rv_anselmo: { hair: "#e0e0e0", skin: "#e2b48c", shirt: "#1c1c22", pants: "#1c1c22", style: "robe" },
    rv_sami: { hair: "#1a1410", skin: "#c99a72", shirt: "#3a6ab0", pants: "#3a3a44", style: "short", small: true },
    rv_huda: { hair: "#2a1a10", skin: "#c99a72", shirt: "#7a3a5a", pants: "#3a3040", style: "hood" },
    rv_kid: { hair: "#1a1410", skin: "#b88a62", shirt: "#c84a2a", pants: "#3a3a44", style: "short", small: true },
    rv_dad: { hair: "#1a1a1a", skin: "#b88a62", shirt: "#e8e4dc", pants: "#3a3428", style: "beard" },
    rv_radio: { hair: "#dddddd", skin: "#b07a52", shirt: "#7a6a4a", pants: "#3a3020", style: "cap" },
  });
  Object.assign(G.portraits, {
    Franca: "rv_franca", "Flower seller": "rv_flowers", Grocer: "rv_grocer", Minimarket: "rv_mini", "Accordion player": "rv_accordion",
    Student: "rv_student", Fisherman: "rv_fisher", Portress: "rv_portress", "Sister Paola": "rv_paola", "Sister Benedetta": "rv_benedetta",
    Custodian: "rv_custodian", "Dottoressa Valli": "rv_valli", "Padre Anselmo": "rv_anselmo", Sami: "rv_sami", Huda: "rv_huda",
  });
  Object.assign(G.items, {
    rv_tomatoes: { name: "Tomatoes", kind: "key", desc: "A kilo, in a paper bag, for the convent table." },
    rv_jam: { name: "Convent Apricot Jam", kind: "use", effect: { hp: 220 }, price: 0, desc: "A jar with a handwritten label and the year. Restores 220 HP." },
    rv_slip: { name: "Tomas's Slip", kind: "key", desc: "'Graffito, gallery D: BATTISTA DA BERGAMO, 1577.' Both sevens crossed. Establishes that a man from Bergamo scratched his name there in 1577. The draft said 1511." },
    rv_names: { name: "Six Names", kind: "key", desc: "Six graffiti from the khan's iwan, read aloud by Rania Saad. Each gives a name and says the writer was there. None says what they saw." },
  });
  Object.assign(G.quests, {
    qrv_supper: { name: "Not From a Box", region: "Rome", giver: "Sister Agnese", desc: "Lunch or supper at Agnese's convent. Bring tomatoes from Franca in the Campo.", reward: "Supper, and Perugia" },
    qrv_copyists: { name: "The Copyists", region: "Rome", giver: "Tomas", desc: "Three copyists read one date in a catacomb three ways. Tomas has gone down to look again.", reward: "Tomas's Slip" },
    qrv_khan: { name: "Was Here", region: "Levant", giver: "Rania Saad", desc: "Sami's homework is the khan. Rania taught other people's words for thirty-six years and has never read its walls.", reward: "Six Names" },
  });
  G.shops.rv_mini = ["rome_espresso", "rome_cornetto", "coffee"];

  // ===========================================================================
  // Enemies (Act IV, optional dungeons). Tuned with tools/balance.js after B0 (see the R4 note).
  // ===========================================================================
  Object.assign(G.skills, {
    rv_ibid: { name: "Ibid.", mp: 0, target: "enemy", type: "debuff", buff: { wit: 0.7 }, turns: 3, desc: "Same as above. Which above?" },
    rv_see_note: { name: "See Note", mp: 0, target: "self", type: "heal", stat: "wit", power: 2.4, desc: "It refers you to itself." },
    rv_two_days: { name: "Two Days' Ride", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 0.9, desc: "Always two days. Never one, never three." },
    rv_never_back: { name: "Never Came Back", mp: 0, target: "enemies", type: "debuff", buff: { atk: 0.75 }, turns: 3, desc: "Nobody knows the date. Everybody knows the number of camels." },
  });
  const foe = (name, hp, atk, def, wit, spd, colors, skills, extra) =>
    Object.assign({ name, hp, atk, def, wit, spd, exp: Math.round(hp / 3), gold: Math.round(hp / 4), colors, size: 1, skills: skills || [] }, extra || {});
  Object.assign(G.enemies, {
    rv_soot: foe("Lamp Soot", 125, 21, 8, 22, 10, ["#3a3430", "#8a7a60", "#e0c890"], [{ id: "smear", chance: 0.3 }],
      { weak: ["evidence"], desc: "Sixteen centuries of pilgrims' lamps on the ceiling. Something is written under it, and something else is written over it." }),
    rv_earliest: foe("The Earliest", 135, 23, 9, 22, 14, ["#d4af37", "#5a4a2a", "#fff4d0"], [{ id: "spread", chance: 0.25 }],
      { weak: ["fact"], drop: { item: "rome_espresso", chance: 0.15 }, desc: "Every catacomb has the oldest something in it. Most have several." }),
    rv_turning: foe("Wrong Turn", 115, 20, 8, 24, 20, ["#6a5a4a", "#c8b898", "#2a2420"], [{ id: "loop", chance: 0.25 }],
      { weak: ["logic"], desc: "Twelve kilometres of galleries, and the one you want is the other one." }),
    rv_gloss: foe("The Gloss", 400, 26, 11, 28, 15, ["#f0e0b0", "#7a5a2a", "#2a1a10"],
      [{ id: "rv_ibid", chance: 0.2 }, { id: "rv_see_note", chance: 0.12 }, { id: "spread", chance: 0.2 }, { id: "rome_dateline", chance: 0.15 }],
      { size: 2, exp: 720, gold: 0, dp: 250, weak: ["fact"], resist: ["evidence"], desc: "A note on a note on a misreading, each one surer than the last. The wall underneath hasn't changed since 1577." }),
    rv_dust: foe("Dust Devil", 120, 22, 8, 20, 18, ["#d8b878", "#8a6a3a", "#f4e8c8"], [{ id: "lunge", chance: 0.25 }],
      { weak: ["logic"], desc: "A column of dust that walks like it has somewhere to be. Hot air, rising." }),
    rv_tale: foe("Traveller's Tale", 135, 22, 9, 24, 13, ["#7a4a2a", "#e8c890", "#3a2010"], [{ id: "spread", chance: 0.25 }],
      { weak: ["fact"], drop: { item: "lev_cardamom", chance: 0.12 }, desc: "Two days south there's a city of brass. It has been two days south for a thousand years." }),
    rv_charcoal: foe("Faded Name", 130, 21, 10, 22, 9, ["#4a4a4a", "#c8c0b0", "#1a1a1a"], [{ id: "smear", chance: 0.3 }],
      { weak: ["evidence"], desc: "A name in charcoal, mostly gone. It will answer to whatever you read into it." }),
    rv_caravan: foe("Lost Caravan", 420, 27, 11, 26, 14, ["#a07a4a", "#3a2a1a", "#f0dca8"],
      [{ id: "rv_two_days", chance: 0.22 }, { id: "rv_never_back", chance: 0.15 }, { id: "lunge", chance: 0.2 }],
      { size: 2, exp: 760, gold: 0, dp: 250, weak: ["warmth"], resist: ["cold"], desc: "Every town on the old road has one: the caravan that went south and didn't come back. The ledger in the archive counts the camels that did." }),
  });
  Object.assign(G.troops, {
    rv_t_c1: ["rv_soot", "rv_turning"],
    rv_t_c2: ["rv_earliest", "rv_soot"],
    rv_t_c3: ["rv_turning", "rv_earliest"],
    rv_t_c4: ["rv_soot", "rv_earliest", "rv_turning"],
    rv_t_gloss: { enemies: ["rv_gloss"], bg: "dungeon" },
    rv_t_k1: ["rv_dust", "rv_dust"],
    rv_t_k2: ["rv_tale", "rv_charcoal"],
    rv_t_k3: ["rv_dust", "rv_tale"],
    rv_t_k4: ["rv_charcoal", "rv_tale", "rv_dust"],
    rv_t_caravan: { enemies: ["rv_caravan"], bg: "dungeon" },
  });

  // ===========================================================================
  // ROME: the alleys off the piazza
  // ===========================================================================
  // rome_city's four north alleys (x 1, 12, 23, 32) run up between the buildings to row 1.
  addWarp("rome_city", { x: 1, y: 1, to: "rv_river", at: "from_city" });
  addWarp("rome_city", { x: 12, y: 1, to: "rv_campo", at: "from_city" });
  addWarp("rome_city", { x: 23, y: 1, to: "rv_convent", at: "from_city", closed: { when: "night,late", knock: "rv_knock", prompt: "The convent door. A bell pull, and a brass plate: SUONARE UNA VOLTA." } });
  addWarp("rome_city", { x: 32, y: 1, to: "rv_collegio", at: "from_city", closed: { cond: "wd:sun|hour<9|hour>=21", say: "A street door with a brass plate: COLLEGIO BRANCATI. SPECOLA. LUN-SAB 9-21. It's shut." } });
  addEventAt("rome_city", lore("rv_plaque_river", 2, 4, "A marble plaque on the corner: VICOLO DEL FIUME. The alley runs down toward the river."));
  addEventAt("rome_city", lore("rv_plaque_campo", 11, 4, "A marble plaque on the corner: VICOLO DEL CAMPO. You can hear the square from here before you can see it."));
  addEventAt("rome_city", lore("rv_plaque_convent", 22, 4, "A marble plaque: VIA DELLE CONVERTITE. Up the alley, a plain door with a bell pull."));
  addEventAt("rome_city", lore("rv_plaque_collegio", 31, 4, "A marble plaque: VIA DEL COLLEGIO. Above the rooftops at the end, a small square tower with a weathervane."));

  // ===========================================================================
  // MAP: rv_campo (30 x 18). The market square.
  // ===========================================================================
  const cp = Grid(30, 18, "\"");
  cp.rect(0, 0, 30, 2, "R");
  for (let x = 0; x < 30; x++) { cp.set(x, 2, x % 3 === 1 ? "W" : "#"); cp.set(x, 3, "#"); }
  for (const x of [5, 12, 19, 25]) cp.set(x, 3, "D");
  cp.hline(0, 29, 4, '"');
  cp.vline(0, 4, 14, "#"); cp.vline(29, 4, 14, "#");
  cp.hline(1, 28, 14, '"');
  cp.rect(0, 15, 30, 3, "R");
  cp.rect(14, 14, 2, 4, '"');
  cp.rect(14, 8, 2, 2, "~"); cp.set(15, 12, "a");
  for (const [x, y] of [[2, 5], [27, 5], [2, 13], [27, 13], [11, 12], [18, 12]]) cp.set(x, y, "L");
  for (const [x, y] of [[7, 13], [22, 13]]) cp.set(x, y, "b");
  for (const [x, y] of [[3, 6], [6, 6]]) cp.set(x, y, "j");
  G.maps.rv_campo = {
    name: "The Campo", music: "rome", outdoor: true, tiles: cp.rows(), entry: [14, 13],
    markers: { from_city: [14, 16], franca: [9, 8] },
    amb: { early: "scooter:0.3+fountain:0.3", morning: "market:0.8+fountain:0.3+scooter:0.3", afternoon: "fountain:0.4+scooter:0.4", evening: "market:0.3+fountain:0.5", night: "pub:0.4+fountain:0.4", late: "fountain:0.4" },
    npcs: [
      npc("rv_franca", 9, 8, "rv_franca", "rv_franca_talk", { cond: MARKET }),
      npc("rv_flowers", 20, 8, "rv_flowers", "rv_flowers_talk", { cond: MARKET }),
      npc("rv_umbrellas", 17, 5, "rv_mini", "rv_umbrella_talk", { cond: RAIN + "&hour>=7&hour<22", idle: "pace:3" }),
      npc("rv_grocer", 12, 4, "rv_grocer", "rv_grocer_talk", { hour: "8-13,17-20", wd: "mon,tue,wed,thu,fri,sat", variant: "side: shop hours; Franca and the minimarket sell tomatoes at the other hours" }),
      npc("rv_mini", 25, 4, "rv_mini", "rv_mini_talk", { hour: "8-24" }),
      npc("rv_sweeper", 10, 11, "pp_sweeper", "rv_sweeper_talk", { hour: "14-16", idle: "sweep" }),
      npc("rv_accordion", 16, 12, "rv_accordion", "rv_accordion_talk", { hour: "18-22", cond: "!" + RAIN, variant: "side: evening busker" }),
      npc("rv_pair_a", 6, 10, "rv_couple", "rv_pair_talk", { hour: "17-21", idle: "wander:3", cond: "!" + RAIN }),
      npc("rv_pair_b", 7, 10, "man2", "rv_pair_talk", { hour: "17-21", idle: "wander:3", cond: "!" + RAIN }),
      npc("rv_student_a", 4, 7, "rv_student", "rv_students_talk", { hour: "21-1", dir: "right" }),
      npc("rv_student_b", 5, 7, "rv_student2", "rv_students_talk", { hour: "21-1", dir: "left" }),
    ],
    events: [
      step(14, 13, "rv_campo_in", "!rv_campo_in"), step(15, 13, "rv_campo_in", "!rv_campo_in"),
      lore("rv_campo_fountain", 14, 8, "A fountain shaped like a soup tureen with its lid on. Round the lid, carved: AMA DIO E NON FALLIRE, FA DEL BENE E LASSA DIRE. Love God and don't fail. Do good, and let them talk."),
      lore("rv_campo_statue", 15, 12, "A bronze friar on a plinth, hood up, frowning down at the square. There's a pigeon on the hood. There's always a pigeon on the hood."),
      lore("rv_campo_bar", 5, 3, [IF("hour>=7&hour<24", [...N("Bar del Campo. Six people at the counter, none of them sitting, and the owner reading the paper at an empty table outside.")], [...N("Bar del Campo. Shutter down. The chairs outside are chained together in a heap.")])]),
      lore("rv_campo_church", 19, 3, "A church's side door, locked. A paper sign: MESSA FERIALE ORE 18. Underneath, in biro, the football scores."),
    ],
    warps: [{ x: 14, y: 17, to: "rome_city", x2: 12, y2: 2 }, { x: 15, y: 17, to: "rome_city", x2: 12, y2: 2 }],
    props: [
      { x: 9, y: 7, t: "umbrella_open", cond: MARKET }, { x: 8, y: 8, t: "boxes", cond: MARKET }, { x: 10, y: 8, t: "boxes", cond: MARKET },
      { x: 20, y: 7, t: "umbrella_open", cond: MARKET }, { x: 19, y: 8, t: "boxes", cond: MARKET }, { x: 21, y: 8, t: "box", cond: MARKET },
      { x: 5, y: 10, t: "umbrella_open", cond: MARKET }, { x: 5, y: 11, t: "boxes", cond: MARKET }, { x: 6, y: 11, t: "boxes", cond: MARKET },
      { x: 23, y: 10, t: "umbrella_open", cond: MARKET }, { x: 23, y: 11, t: "boxes", cond: MARKET }, { x: 24, y: 11, t: "box", cond: MARKET },
      { x: 11, y: 11, t: "bucket", cond: "hour>=14&hour<16" }, { x: 13, y: 10, t: "puddle", cond: "hour>=14&hour<17" },
      { x: 14, y: 5, t: "wreath", cond: "holiday:christmas" },
    ],
  };

  Object.assign(G.scripts, {
    rv_campo_in: [
      set("rv_campo_in"),
      IF(MARKET, [...N("The market's up: white umbrellas over trestles, and a man calling the price of mandarins at nobody in particular.")], [
        IF("wd:sun&hour>=7&hour<14", [...N("Sunday. No market. The square belongs to the pigeons and a man walking a dog with a newspaper under his arm.")], [
          IF("hour>=14&hour<17", [...N("The market's gone. A street-cleaning truck has hosed the cobbles, and the water runs to the drains carrying lettuce.")], [
            IF("hour>=17&hour<21", [...N("Evening. The bars have their tables out, and people walk slowly in pairs with nowhere to be. An accordion is working through a song everybody knows the first line of.")], [
              IF("hour>=21|hour<1", [...N("Night. Students on the cobbles round the fountain, and a bicycle leaning on the friar.")],
                [...N("The middle of the night. The square is wet from the sweeper, and one bar is stacking its chairs.")]),
            ]),
          ]),
        ]),
      ]),
      IF(RAIN, [...N("It's raining. Within a minute, men are selling umbrellas at both ends of the square.")]),
    ],
    // L23. The slap, every market morning; the tomatoes, once, for the convent.
    rv_franca_talk: [
      IF("!rv_slapped", [
        ...N("A stall of tomatoes in six colors, from green-striped to nearly black. A card on a stick: NON TOCCARE. Under it, smaller: DAVVERO."),
        ...N("You reach for one to see if it's ripe."),
        ["sfx", "hit"], ["emote", "player", "!"],
        ...N("She slaps your hand away without looking up from her change."),
        say("Franca", "Non si tocca."),
        say("Orion", "I was only checking."),
        say("Franca", "Everybody is only checking. Then the tomato is checked and nobody buys it."),
        ...N("She picks one herself, turns it over twice, and puts it in your palm like a receipt."),
        say("Franca", "This one. Today. Not tomorrow."),
        IF("party:cal", [say("Cal", "She's got a system."), say("Franca", "I have a hand.")]),
        set("rv_slapped"),
      ], [IF(RAIN, [say("Franca", "Rain. The tomatoes don't mind. The tourists mind.")], [say("Franca", "Look with your eyes. They're very good eyes. I can tell.")])]),
      IF("quest:qrv_supper&!questdone:qrv_supper&!has:rv_tomatoes", [
        say("Orion", "A kilo. For Sister Agnese, at the convent."),
        ["emote", "rv_franca", "!"],
        say("Franca", "For Agnese? Why didn't you say."),
        ...N("She picks a kilo herself, one tomato at a time, like she's marking an exam, and twists the paper bag shut."),
        say("Franca", "Tell her they're from me. Salt before the oil."),
        ["gold", -4], give("rv_tomatoes"), set("rv_tom_franca"),
        Q("qrv_supper", "step", "A kilo of tomatoes from Franca, who slapped my hand. To the convent, at a mealtime."),
      ]),
    ],
    rv_flowers_talk: [say("Flower seller", "Two euro a bunch until one o'clock. After one, one euro. After two, I give them to the nuns.")],
    rv_umbrella_talk: [say("Umbrella seller", "Five euro. Ten minutes ago it was not raining and I was selling selfie sticks. I'm very flexible.")],
    rv_sweeper_talk: [say("Sweeper", "Permesso. The market leaves, I arrive. Every day the square is new at three o'clock. Nobody notices.")],
    rv_accordion_talk: [say("Accordion player", "I know four songs. Tourists know one. That's three songs I play for me."), IF("!rv_tipped", [["gold", -1], set("rv_tipped"), ...N("You put a coin in the case. He plays the one the tourists know.")], [...N("He nods at you and keeps playing. You've paid for this song already, apparently, and the next one.")])],
    rv_pair_talk: [say("Woman", "We're not going anywhere. Round the square, we see people, people see us. Then dinner.")],
    rv_students_talk: [IF("hour>=0&hour<1", [say("Student", "Exam on Thursday. This is studying. It's a group.")], [say("Student", "We sit by the fountain because it's free. The bars are for when somebody's parents visit.")])],
    rv_grocer_talk: [
      say("Grocer", "Alimentari. We close one to five. I eat, I sleep, I come back."),
      IF("quest:qrv_supper&!questdone:qrv_supper&!has:rv_tomatoes", [
        say("Orion", "Tomatoes?"),
        say("Grocer", "From Franca's cousin. Same field, different price. She'll know you came here anyway."),
        ["gold", -6], give("rv_tomatoes"), set("rv_tom_box"),
        Q("qrv_supper", "step", "Tomatoes from the alimentari, which are from a box. They're good tomatoes. To the convent, at a mealtime."),
      ]),
    ],
    rv_mini_talk: [
      say("Minimarket", "Eight in the morning to midnight, every day, Christmas too."),
      IF("quest:qrv_supper&!questdone:qrv_supper&!has:rv_tomatoes", [
        say("Orion", "I'll take the tomatoes."),
        say("Minimarket", "Pachino. From Sicily, via a lorry. Two fifty."),
        ["gold", -3], give("rv_tomatoes"), set("rv_tom_box"),
        Q("qrv_supper", "step", "Tomatoes from the minimarket, in a plastic box. To the convent, at a mealtime."),
      ]),
      ["shop", "rv_mini"],
    ],
  });

  // ===========================================================================
  // MAP: rv_river (34 x 16). Lungotevere: the road under the plane trees, the walk down by the water.
  // ===========================================================================
  const rv = Grid(34, 16, "~");
  rv.rect(0, 0, 34, 1, "R");
  for (let x = 0; x < 34; x++) rv.set(x, 1, x % 3 === 2 ? "W" : "#");
  rv.hline(0, 33, 2, '"'); for (let x = 3; x < 33; x += 5) rv.set(x, 2, "T");
  rv.rect(0, 3, 34, 2, "=");
  rv.hline(0, 33, 5, '"'); rv.set(1, 5, "L"); rv.set(15, 5, "L"); rv.set(31, 5, "L"); rv.set(19, 5, "z");
  rv.rect(0, 6, 34, 2, "-"); rv.set(4, 6, "X"); rv.set(4, 7, "X"); rv.set(28, 6, "X"); rv.set(28, 7, "X");
  rv.rect(0, 8, 34, 2, "t"); rv.set(0, 8, "-"); rv.set(0, 9, "-"); rv.set(33, 8, "-"); rv.set(33, 9, "-");
  for (const x of [8, 18, 25]) rv.set(x, 8, "b");
  rv.rect(12, 10, 2, 6, "-"); rv.rect(22, 10, 2, 6, "-");
  for (let y = 2; y <= 5; y++) rv.set(33, y, "#");
  G.maps.rv_river = {
    name: "Lungotevere", music: "rome", outdoor: true, tiles: rv.rows(), entry: [2, 5],
    markers: { from_city: [2, 5], bus: [18, 5] },
    amb: { early: "river:0.6+traffic:0.3+birds:0.3", morning: "river:0.6+traffic:0.5+birds:0.3", afternoon: "river:0.6+traffic:0.5", evening: "river:0.6+traffic:0.3", night: "river:0.7+traffic:0.2", late: "river:0.7" },
    npcs: [
      npc("rv_fisher", 16, 9, "rv_fisher", "rv_fisher_talk", { hour: "6-20", idle: "fish", cond: "!weather:storm", variant: "side: a riverside regular with daylight hours" }),
      npc("rv_couple_a", 7, 9, "rv_couple", "rv_couple_talk", { hour: "19-1", dir: "down", cond: "!" + RAIN }),
      npc("rv_couple_b", 9, 9, "man3", "rv_couple_talk", { hour: "19-1", dir: "down", cond: "!" + RAIN }),
    ],
    events: [
      step(4, 7, "rv_river_down", "!rv_river_down"), step(28, 7, "rv_river_down", "!rv_river_down"),
      lore("rv_river_plane", 8, 2, "A plane tree as old as the road, its bark coming off in plates the shape of countries nobody has heard of."),
      lore("rv_river_mark", 10, 7, [...N("Set in the wall, a marble plaque with a carved hand pointing at a line a long way above your head."), ...N("The river came up to here on the 28th of December, 1870. They built these walls afterwards. You measure the line against yourself without meaning to.")]),
      act(19, 5, "rv_bus"),
      lore("rv_river_water", 18, 10,[IF("weather:storm|weather:rain", [...N("The Tiber is high and brown and moving fast. Branches go past at the speed of a jog.")], [IF("night", [...N("The water is black, with the bridge lamps laid on it in long gold lines.")], [...N("The Tiber, green-brown and in no hurry. A gull sits on it and goes downstream.")])])]),
    ],
    warps: [2, 3, 4, 5].map((y) => ({ x: 0, y, to: "rome_city", x2: 1, y2: 2 })),
  };
  Object.assign(G.scripts, {
    rv_river_down: [
      set("rv_river_down"),
      IF("weather:storm|weather:rain", [...N("Down the stone stairs. The walk is wet to the wall, and the river is higher than you'd like.")], [
        IF("night", [...N("Down the stone stairs. By the water the traffic comes over the wall like a radio in another room.")], [
          IF("season:summer", [...N("Down the stone stairs. In summer the walk fills with stalls for the festival, and it smells of grilled corn and river.")],
            [...N("Down the stone stairs to the walk by the water. A cyclist goes past, ringing his bell at a gull.")]),
        ]),
      ]),
    ],
    rv_fisher_talk: [
      IF("!rv_fisher_met", [
        ...N("An old man on a folding stool with a long rod and a bucket that has never had anything in it."),
        say("Fisherman", "Nothing yet."),
        say("Orion", "How long have you been here?"),
        say("Fisherman", "Since six. Since 1981. Depends what you're asking."),
        set("rv_fisher_met"),
      ], [IF(RAIN, [say("Fisherman", "Rain's good for fishing. That's what they say. They don't say for who.")], [say("Fisherman", "The river's full of fish. They're not stupid.")])]),
    ],
    rv_couple_talk: [say("Woman", "We're having a moment. Go and have your own.")],
    // the 118 to the Appia and the catacomb: open 9-17, closed Wednesdays
    rv_bus: [
      ...N("A bus stop. A timetable behind scratched plastic, and the number 118 in marker: VIA APPIA ANTICA / CATACOMBE."),
      IF("wd:wed", [...N("A sticker across the catacomb's line: MERCOLEDI CHIUSO. Closed Wednesdays.")], [
        IF("hour<9|hour>=17", [...N("Another sticker: CATACOMBE 9-17. It's {time}. The bus would go. The catacomb wouldn't open.")], [
          ["choice", "Take the 118?", [
            ["Take the bus", [
              ["card", "The 118, out through the old walls and down the Appia, between pines and tombs. Twenty minutes."],
              IF("!rv_cat_in", [call("rv_cat_in")]),
              ["warp", "rv_catacomb", "entry"]]],
            ["Not now", []],
          ]],
        ]),
      ]),
    ],
  });

  // ===========================================================================
  // MAP: rv_convent (22 x 13). Chapel, refectory, the hall and the turn.
  // ===========================================================================
  const cv = Grid(22, 13, "-");
  cv.rect(1, 1, 7, 6, "t");               // chapel
  cv.set(4, 1, "A");
  for (const y of [3, 5]) { cv.rect(2, y, 2, 1, "P"); cv.rect(5, y, 2, 1, "P"); }
  cv.rect(9, 1, 12, 6, "_");              // refectory
  cv.set(14, 1, "A");                     // the reading desk
  cv.rect(10, 4, 9, 1, "j");              // the long table
  cv.set(20, 1, "p");
  cv.set(4, 7, "t"); cv.set(13, 7, "_");  // doors to the hall
  cv.rect(1, 8, 20, 4, "t");              // the hall
  cv.rect(1, 9, 2, 1, "K");               // the turn and the grille
  cv.set(1, 8, "p"); cv.set(20, 8, "p"); cv.set(18, 11, "k");
  cv.set(11, 12, "D");
  G.maps.rv_convent = {
    name: "The Convent", music: "church", tiles: cv.rows(), entry: [11, 11],
    markers: { from_city: [11, 11], head: [19, 4], place: [9, 4] },
    amb: { evening: "church:0.7", any: "quiet" },
    npcs: [
      npc("rv_portress", 2, 10, "rv_portress", "rv_portress_talk", { hour: "8-12,15-19", dir: "right" }),
    ],
    events: [
      act(10, 4, "rv_meal"),
      lore("rv_conv_desk", 14, 1, "A reading desk. At meals one sister reads aloud while the others eat. Today's book has a bus ticket in it for a bookmark."),
      lore("rv_conv_altar", 4, 1, [IF("holiday:christmas", [...N("By the altar, a nativity built of cork and moss on a card table. The baby goes in on Christmas Eve and not before; Sister Paola checks.")], [...N("A plain altar, a crucifix, two candles and a vase of whatever the flower seller had left after two.")])]),
      act(3, 5, "rv_vespers"), act(5, 5, "rv_vespers"),
      lore("rv_conv_board", 18, 11, "A noticeboard: the cooking rota, the times of the offices, and a Serie A fixture list with two teams circled in different pens."),
    ],
    warps: [{ x: 11, y: 12, to: "rome_city", x2: 23, y2: 2 }],
    props: [{ x: 4, y: 1, t: "candle", lit: true, nudge: [-4, -6] }], // on the altar, beside the cross
  };
  stepLine("rv_convent", 10, 3, 19, "rv_conv_in", "!rv_conv_in");
  // the sisters keep the hours of the house (people: one body each, wherever the timetable puts them)
  G.people.rv_paola = { name: "Sister Paola", look: "rv_paola", talk: "rv_paola_talk", sched: [
    { hour: "18-19", map: "rv_convent", at: [3, 4], face: "up", pose: "kneel", talk: "rv_vespers" },
    { hour: "12-14,19-21", map: "rv_convent", at: [12, 3], face: "down", pose: "sit" },
    { hour: "8-12,14-18", map: "rv_convent", at: [16, 9], idle: "read" },
  ] };
  G.people.rv_benedetta = { name: "Sister Benedetta", look: "rv_benedetta", talk: "rv_benedetta_talk", sched: [
    { hour: "18-19", map: "rv_convent", at: [6, 4], face: "up", pose: "kneel", talk: "rv_vespers" },
    { hour: "12-14,19-21", map: "rv_convent", at: [15, 5], face: "up", pose: "sit" },
    { hour: "9-12,15-18", map: "rv_convent", at: [8, 9], idle: "work" },
  ] };
  Object.assign(G.scripts, {
    rv_conv_in: [
      set("rv_conv_in"),
      ...N("Inside it's cooler, and smells of floor polish and soup."),
    ],
    rv_knock: [
      ...N("You ring once. After a while a wooden wheel in the wall turns, and a voice comes through the grille beside it."),
      say("Portress", "Compline was at nine. The house keeps silence until morning. Bread goes in the wheel. People come back after Lauds."),
      ...N("The wheel turns back, empty."),
    ],
    rv_portress_talk: [
      IF("!rv_portress_met", [
        say("Portress", "Sister Ilaria. I'm the door. Visitors stay in the hall."),
        set("rv_portress_met"),
      ], [IF("quest:qrv_supper&!questdone:qrv_supper", [
        say("Portress", "Lunch after Sext, half past twelve. Supper after vespers, about half past seven. Agnese has laid you a place. She doesn't lay places."),
      ], [say("Portress", "The bell is for emergencies and deliveries. Most people think they're an emergency. Most people are a delivery.")])]),
    ],
    rv_paola_talk: [say("Sister Paola", "WHAT? No. I'm reading. Lazio lost. Don't talk to me about Lazio.")],
    rv_benedetta_talk: [
      say("Sister Benedetta", "I do the accounts. Electricity, the roof, the bread. The roof is winning."),
      say("Sister Benedetta", "Sister Paola supports Lazio. I support Roma. We pray for each other on Sundays."),
    ],
    rv_vespers: [
      IF("hour>=18&hour<19", [
        ...N("Vespers. The sisters in the front pews, singing the Magnificat in Latin, a verse to each side of the aisle. Sister Paola is half a beat behind and has been for sixty years."),
        ...N("You stand at the back. Nobody turns round. When it's over they file out oldest first, which takes a while."),
        set("rv_heard_vespers"),
      ], [...N("The chapel, empty. Vespers is at six. A clock somewhere ticks loudly enough to be part of the furniture.")]),
    ],
    // Agnese's card in the workroom starts it (pushed on ow_bindery below)
    rv_meal: [
      IF("!quest:qrv_supper", [...N("The long table, laid for the next meal. Twelve places, twelve napkin rings, each one different.")], [
        IF("questdone:qrv_supper", [...N("Your place is cleared, except for a wooden napkin ring with L'INGEGNERE burned into it.")], [
          IF("!has:rv_tomatoes", [...N("A place laid at the end of the long table, with a card: L'INGEGNERE. On the plate, a slip of paper: POMODORI?")], [
            IF("hour>=12&hour<14", [call("rv_supper")], [IF("hour>=19&hour<21", [call("rv_supper")],
              [...N("Your place is laid at the end of the long table. The refectory is empty. Lunch is after Sext, at half past twelve. Supper is after vespers.")])]),
          ]),
        ]),
      ]),
    ],
    rv_supper: [
      ["bars", true],
      ["spawn", "rv_agnese_s", "agnese", "head", "left", { pose: "sit" }],
      ["camera", 14, 4],
      IF("hour>=19", [...N("The sisters come in from vespers and stand behind their chairs until the oldest one sits.")], [...N("The sisters come in from Sext and stand behind their chairs until the oldest one sits.")]),
      ...N("Grace is said in Latin, quickly, by somebody who has said it twenty thousand times. Agnese holds out a hand without looking. You put the bag in it."),
      ["take", "rv_tomatoes", 1],
      IF("rv_tom_franca", [
        say("Agnese", "Franca's. She slapped you."),
        say("Orion", "Yes."),
        say("Agnese", "Good. She doesn't slap everybody."),
      ], [
        say("Agnese", "These are from a box."),
        say("Orion", "Franca wasn't there."),
        say("Agnese", "Franca is there six mornings a week. I understand. The box was open."),
      ]),
      ...N("Sister Benedetta cuts them at the end of the table with a knife older than she is, and salts them before the oil."),
      say("Sister Paola", "IS THIS THE AMERICAN?"),
      say("Agnese", "This is the engineer."),
      say("Sister Paola", "THOMAS'S?"),
      say("Agnese", "Thomas's friend."),
      say("Sister Paola", "TELL HIM PERUGIA."),
      say("Agnese", "Paola."),
      say("Sister Paola", "SHE TELLS IT EVERY YEAR."),
      W(600),
      ["face", "rv_agnese_s", "left"],
      say("Agnese", "Perugia, 1976. I was twenty-two and taught the beginners' conversation hour at the school for foreigners, because the real teacher had gone to the sea."),
      say("Agnese", "Thomas sat at the back with a dictionary and asked me the way to the station every afternoon for six weeks, because it was the only sentence he could finish."),
      say("Agnese", "On the last day the class gave me a bottle of limoncello, and he drank a glass to be polite and was sick behind the Fontana Maggiore."),
      say("Agnese", "He has been polite about it ever since, so I keep sending it."),
      W(700),
      say("Sister Paola", "EVERY YEAR HE'S SICKER."),
      say("Sister Benedetta", "Every year she's twenty-two."),
      ["bubble", "rv_agnese_s", "@..."],
      say("Orion", "Did he ever find the station?"),
      say("Agnese", "In September. He wrote to me from Ohio in very bad Italian. I corrected it in red and sent it back."),
      say("Agnese", "Eat. Franca will ask."),
      IF("party:nadia", [say("Nadia", "Does he still write?"), say("Agnese", "Every Christmas. It's still bad. I still correct it.")]),
      ...N("At the end of the meal Sister Benedetta puts a jar in front of you with a label in Agnese's hand: ALBICOCCHE, and the year."),
      give("rv_jam"),
      ["camera", "player"],
      ["bars", false],
      Q("qrv_supper", "done", "Perugia, 1976. He asked her the way to the station for six weeks, then was sick behind a fountain. She still sends limoncello."),
    ],
  });

  // Agnese's card in the workroom, after the breviary is sewn
  addEvent("ow_bindery", act(2, 6, sc("rv_bind_card", [
    IF("questdone:qrv_supper", [...N("The kettle. The card that was propped against it is gone. Agnese doesn't keep paper she's finished with.")], [
      ...N("A card propped against the kettle, in pencil, in capitals:"),
      ...N("ENGINEER. LUNCH AFTER SEXT, OR SUPPER AFTER VESPERS, AT THE HOUSE. VIA DELLE CONVERTITE. BRING TOMATOES. FRANCA, IN THE CAMPO. NOT FROM A BOX. —A."),
      IF("!quest:qrv_supper", [Q("qrv_supper", "start", "Agnese has asked me to a meal at her convent, up the alley off the piazza. I'm to bring tomatoes from Franca in the Campo. Not from a box.")]),
    ]),
  ]), "questdone:qrm_bindery"));

  // ===========================================================================
  // MAP: rv_collegio (18 x 11). The Specola: the old observing room. (Elise's chapter is A2's.)
  // ===========================================================================
  const cg = Grid(18, 11, "-");
  cg.rect(1, 1, 16, 9, "_");
  cg.rect(1, 1, 4, 1, "k"); cg.rect(13, 1, 4, 1, "k");
  cg.vline(9, 1, 9, "t");                 // the meridian line, brass in the floor
  cg.set(3, 4, "j"); cg.set(4, 4, "j"); cg.set(13, 4, "j"); cg.set(14, 4, "j"); cg.set(6, 6, "a");
  cg.set(15, 7, "n");                     // the glass case (A2)
  cg.rect(2, 8, 2, 1, "K");               // the custodian's desk
  cg.set(1, 9, "p"); cg.set(16, 9, "p");
  cg.set(6, 0, "W"); cg.set(12, 0, "W");
  cg.set(8, 10, "D");
  G.maps.rv_collegio = {
    name: "The Specola, Collegio Brancati", music: "old", tiles: cg.rows(), entry: [8, 9],
    markers: { from_city: [8, 9], logbook_case: [14, 7], elise_spot: [13, 7], custodian_desk: [3, 7], line: [9, 5] },
    amb: { any: "quiet" },
    npcs: [npc("rv_custodian", 3, 7, "rv_custodian", "rv_custodian_talk", { hour: "9-21", wd: "mon,tue,wed,thu,fri,sat", variant: "side: the building keeps hours (A2 relies on them)" })],
    events: [
      act(9, 5, "rv_meridian"), act(9, 3, "rv_meridian"), act(9, 7, "rv_meridian"),
      lore("rv_coll_hole", 9, 0, "Directly over the brass line, a hole in the roof the size of a coin, ringed in brass. It's the oldest instrument in the room."),
      lore("rv_coll_transit", 3, 4, "A brass instrument under a dust sheet, on legs like a heron. The sheet is a hundred and forty years newer."),
      lore("rv_coll_clock", 13, 4, "A pendulum clock in a case on a table, stopped at twenty past nine. A card: REGOLATORE. NON CARICARE. Don't wind it. Nobody has said why."),
      lore("rv_coll_pier", 6, 6, "A stone pier through the floor, cut free of the boards so footsteps never reached whatever stood on it. Nothing does now."),
      lore("rv_coll_logs", 2, 1, "Observing logs, 1858 to 1903, in three hands, one to a shelf. The spines say NOTTI, nights, and a year."),
    ],
    warps: [{ x: 8, y: 10, to: "rome_city", x2: 32, y2: 2 }],
  };
  stepLine("rv_collegio", 8, 1, 16, "rv_coll_in", "!rv_coll_in");
  Object.assign(G.scripts, {
    rv_coll_in: [set("rv_coll_in"), ...N("Five flights up: a room under the roof, and a line of brass let into the floor from wall to wall.")],
    rv_custodian_talk: [
      IF("!rv_custodian_met", [
        say("Custodian", "Ruggeri. Custodian. Twenty-six years, and my father before me. Nobody has observed anything up here since 1923. I keep it ready anyway."),
        say("Custodian", "Walk on the line, it's what it's for. Not the instruments. They're retired."),
        set("rv_custodian_met"),
      ], [IF("hour>=11&hour<14", [say("Custodian", "Stand by the line around noon, if the sky's clear. The sun comes through the roof and walks across it. It's never late.")],
        [say("Custodian", "People set their watches by that line once. Now they check their phones against it. The phones are usually right. They look disappointed.")])]),
    ],
    // the real sun at the real place: solar noon is when the hour angle is zero (one degree = four minutes)
    rv_meridian: [
      IF("night|sun:dawn,dusk", [...N("The brass line across the floor. Above it, the hole in the roof is a dark coin. Nothing to read.")], [
        IF("weather:clear", [
          IF("rv_ha>=-1&rv_ha<=1", [...N("A coin of sunlight is lying exactly on the brass line. Solar noon, here, now. Your watch says {time}."), set("rv_saw_noon")], [
            IF("rv_ha<0", [...N("A coin of sunlight on the boards, west of the brass line, creeping toward it. Solar noon is still to come today.")],
              [...N("A coin of sunlight on the boards, east of the line and moving away. Solar noon has been and gone.")]),
          ]),
        ], [...N("The brass line, and the hole in the roof. No spot of sun today; there's too much cloud.")]),
      ]),
    ],
  });

  // ===========================================================================
  // MAP: rv_sala (11 x 6). The cafe's back room, the photo wall. L27. (The copy is A7's.)
  // ===========================================================================
  G.maps.rv_sala = {
    name: "Sala", music: "rome",
    tiles: [
      "--zzzzzzz--",
      "-_________-",
      "-_j__j__j_-",
      "D_________-",
      "-_j__j__p_-",
      "-----------",
    ],
    entry: [1, 3], markers: { from_cafe: [1, 3], bev_photo: [6, 1], till: [8, 3], a7_free: [4, 3] },
    amb: { any: "diner:0.3" },
    npcs: [],
    events: [
      step(2, 3, "rv_sala_in", "!rv_sala_in"), step(1, 2, "rv_sala_in", "!rv_sala_in"), step(1, 4, "rv_sala_in", "!rv_sala_in"),
      lore("rv_sala_p74", 2, 0, "A photo from 1974: two men in suits arguing over a newspaper at a table that is still in this room. The label says MINISTERO. Nobody says which."),
      lore("rv_sala_p83", 3, 0, "June 1983: half a football team crammed into the doorway, one of them holding a cup upside down. ROMA, CAMPIONI. Under it, newer, in marker: FINALMENTE."),
      lore("rv_sala_p96", 5, 0, "A bride in 1996, drinking an espresso standing at the bar with her veil over one shoulder. Behind her, the groom is still parking."),
      act(6, 0, "rv_sala_bev"),
      lore("rv_sala_p01", 7, 0, "A tourist in 2001 holding a map the size of a bedsheet, open, in the doorway. The label says only: NO."),
      lore("rv_sala_p19", 8, 0, "2019: the waiter you know, younger, holding up the old coffee machine's portafilter. RIPOSA IN PACE. It's about the machine."),
    ],
    warps: [{ x: 0, y: 3, to: "rome_cafe", x2: 10, y2: 3 }],
  };
  Object.assign(G.scripts, {
    rv_cafe_curtain: [
      ...N("A bead curtain behind the end of the bar. A card on a nail: SALA. SERVIZIO AL TAVOLO."),
      ["choice", null, [["Go through", [["sfx", "door"], ["warp", "rv_sala", "from_cafe"]]], ["Stay at the bar", []]]],
    ],
    rv_sala_in: [set("rv_sala_in"), ...N("A back room with six tables and nobody at them. Romans stand at the bar. Every wall is covered in photographs of the people who didn't.")],
    // L27
    rv_sala_bev: [
      ...N("1979. A young woman in a headscarf at the table by the window, laughing at a cappuccino like it has just said something. The light in the photo says late afternoon."),
      ...N("In pen on the white border: B.K. — OHIO."),
      IF("tn_booth4", [say("Orion", "(Four in the afternoon. She said she'd never forget it.)")]),
      ...N("The waiter has come to the curtain with a cloth over his arm. He nods at the photo."),
      say("Waiter", "She ordered a cappuccino at four. We put her on the wall as a warning."),
            set("rv_bev_seen"),
    ],
  });
  addEventAt("rome_cafe", act(11, 3, "rv_cafe_curtain"));

  // ===========================================================================
  // ROME: the copyist's desk at the state archive (qrv_copyists starts here)
  // ===========================================================================
  addEventAt("rome_archive", act(13, 7, sc("rv_tomas_desk", [
    IF("rv_tomas_out&!rv_tomas_back", [...N("Tomas's place, empty. His pencils are lined up by length, and the copy is weighted open with a ruler. He's gone down the Appia.")], [
      IF("questdone:qrm_copyist&!quest:qrv_copyists", [
        ...N("Beside Tomas's copy, a sheet from the Commission for Sacred Archaeology with a map of tunnels."),
        ["face", "ow_tomas", "up"],
        say("Tomas", "The Commission lets us copy the visitors' graffiti in the Ostiliani catacomb, on the Appia. Names on the plaster, from the 1500s on."),
        say("Tomas", "One date in gallery D, nobody agrees. The draft catalogue says fifteen-eleven, the earliest visitor's mark down there. Dottoressa Valli copied fifteen-eleven. Padre Anselmo copied fifteen-seventeen. I copied seventy-seven, and then I stopped believing myself."),
        say("Tomas", "I'm going down to look again. The 118, from the river. Bring a jumper; it's fourteen degrees down there all year."),
        ["choice", null, [
          ["I'll come.", [say("Tomas", "Good. Gallery D, at the bottom. Everyone gets lost on the way. It's traditional.")]],
          ["Your sevens again?", [say("Tomas", "My sevens are fine now. It's other people's sevens.")]],
        ]],
        ["npc", "ow_tomas", "hide"], set("rv_tomas_out"),
        Q("qrv_copyists", "start", "One date in the Ostiliani catacomb, three readings: 1511, 1517, 1577. Tomas has gone to look again. Bus 118 from the river walk; 9 to 5, not Wednesdays."),
      ], [...N("Tomas's copy. Every seven on the page has a little bar through it.")]),
    ]),
  ])));

  // ===========================================================================
  // MAP: rv_catacomb (36 x 28). "The Copyists". Four fights on the route, all scripted; then The Gloss.
  // Route: stairs (2,1) -> gallery A east -> shaft -> gallery B west -> shaft -> gallery C east -> shaft ->
  // gallery D west -> Tomas's cubiculum.
  // ===========================================================================
  const ct = Grid(36, 28, "-");
  ct.rect(2, 2, 32, 2, ":"); ct.set(2, 1, "X");                 // gallery A
  ct.rect(8, 4, 4, 3, ":");                                     // cubiculum A1 (Valli)
  ct.rect(26, 4, 2, 3, ":");                                    // a dead end with a find
  ct.rect(32, 4, 2, 4, ":");                                    // shaft A -> B
  ct.rect(3, 8, 31, 2, ":");                                    // gallery B
  ct.rect(17, 10, 4, 3, ":");                                   // cubiculum B1 (Jonah)
  ct.rect(12, 5, 2, 3, ":");                                    // a side niche
  ct.rect(3, 10, 2, 4, ":");                                    // shaft B -> C
  ct.rect(3, 14, 30, 2, ":");                                   // gallery C
  ct.rect(24, 11, 4, 3, ":");                                   // cubiculum C1 (Anselmo)
  ct.rect(10, 16, 2, 3, ":");                                   // a side niche
  ct.rect(31, 16, 2, 4, ":");                                   // shaft C -> D
  ct.rect(8, 20, 25, 2, ":");                                   // gallery D
  ct.rect(20, 22, 2, 4, ":");                                   // a dead end
  ct.rect(2, 18, 6, 7, ":");                                    // Tomas's cubiculum
  ct.set(2, 24, "X");                                           // the service stair
  // loculi: niches cut along the gallery walls
  const loc = (x0, x1, y) => { for (let x = x0; x <= x1; x++) if (ct.get(x, y) === "-" && x % 3 === 0) ct.set(x, y, "k"); };
  loc(2, 33, 1); loc(2, 33, 4); loc(3, 33, 7); loc(3, 33, 10); loc(3, 32, 13); loc(3, 32, 16); loc(8, 32, 19); loc(8, 32, 22);
  for (const [x, y] of [[9, 4], [10, 4], [18, 10], [19, 10], [25, 11], [26, 11], [3, 18], [4, 18], [5, 18], [6, 18]]) ct.set(x, y, "k");
  for (const [x, y] of [[27, 6], [13, 5], [20, 12], [10, 18], [21, 25]]) ct.set(x, y, "E");
  G.maps.rv_catacomb = {
    name: "The Ostiliani Catacomb", music: "dungeon", dark: true, tiles: ct.rows(), entry: [3, 2],
    markers: { entry: [3, 2], tomas: [5, 21], graffito: [3, 19] },
    amb: { any: "quiet" },
    npcs: [
      npc("rv_ticket", 4, 2, "rv_custodian", "rv_ticket_talk", { dir: "left" }),
      npc("rv_valli", 9, 5, "rv_valli", "rv_valli_talk", { dir: "up" }),
      npc("rv_anselmo", 25, 12, "rv_anselmo", "rv_anselmo_talk", { dir: "up" }),
      npc("rv_cat_tomas", 4, 19, "ow_tomas", "rv_cat_tomas_talk", { dir: "up", cond: "rv_tomas_out&!rv_tomas_back" }),
    ],
    events: [
      act(2, 1, "rv_cat_up"),
      act(2, 24, "rv_cat_service"),
      lore("rv_cat_loculi", 6, 1, "Loculi, shelf graves cut into the tufa, floor to ceiling, most of them open and empty. The bones were moved centuries ago. The shelves stayed."),
      lore("rv_cat_dove", 15, 1, "A small marble slab in a child-sized niche: a dove with a branch in its beak, and IN PACE. No name. Whoever cut it knew the name."),
      lore("rv_cat_vixit", 21, 7, "VIXIT ANNOS XXXV. Lived thirty-five years. Under it, scratched later and smaller, a fish."),
      lore("rv_cat_jonah", 19, 10, "A painted vault: Jonah asleep under a vine, done quickly in red and green by someone with a lamp in the other hand. He looks comfortable."),
      lore("rv_cat_names", 15, 13, "Visitors' names scratched in the plaster at shoulder height, some of them with years: 1593, 1608, 1611. The ones from the 1600s have very good handwriting. The 1980s ones have a felt-tip."),
      chest("rv_cat_c1", 27, 6, "A volunteer's kitbag on a ledge: a thermos, a spare torch and two cornetti in a bag. A note: FOR WHOEVER FINDS THIS BEFORE I DO. —V.", [["rome_cornetto", 2]]),
      chest("rv_cat_c2", 13, 5, "A biscuit tin of copying supplies: pencils, a rubber, tracing film, and two espresso pods somebody hid from Padre Anselmo.", [["rome_espresso", 2], ["field_notes", 1]]),
      chest("rv_cat_c3", 20, 12, "A first-aid box screwed to the wall under a fresco. The inventory card has been signed every month since 1994.", [["trauma_kit", 1], ["smelling_salts", 1]]),
      chest("rv_cat_c4", 10, 18, "A crate of lamp oil and candles from before electricity reached this level, which was 1971.", [["hand_warmer", 2]], 120),
      chest("rv_cat_c5", 21, 25, "At the end of a blind gallery, a folding chair and a paperback. Somebody comes down here to read on their lunch. They left breakfast as rent.", [["rome_cornetto", 1], ["rome_espresso", 1]]),
      // the route's four fights: both lanes of each gallery
      ...[[18, 2, 1], [24, 8, 2], [16, 14, 3], [26, 20, 4]].flatMap(([x, y, n]) => [
        { x, y, on: "step", script: "rv_cat_f" + n, cond: "!rv_cat_f" + n }, { x, y: y + 1, on: "step", script: "rv_cat_f" + n, cond: "!rv_cat_f" + n }]),
      // The Gloss, at the mouth of Tomas's cubiculum
      step(8, 20, "rv_rome_gloss", "quest:qrv_copyists&!rv_gloss_done"), step(8, 21, "rv_rome_gloss", "quest:qrv_copyists&!rv_gloss_done"),
      lore("rv_cat_graffito", 3, 18, [IF("questdone:qrv_copyists", [...N("BATTISTA DA BERGAMO, and the year twice, once in Roman numerals.")], [...N("Scratched in the plaster at shoulder height: BATTISTA DA BERGAMO, 15, and two strokes that could be ones or sevens.")])]),
    ],
    warps: [],
    props: [{ x: 9, y: 6, t: "lantern" }, { x: 25, y: 13, t: "lantern" }, { x: 5, y: 20, t: "lantern", cond: "rv_tomas_out&!rv_tomas_back" }, { x: 2, y: 2, t: "candle" }, { x: 33, y: 9, t: "candle" }, { x: 3, y: 15, t: "candle" }, { x: 32, y: 21, t: "candle" }],
  };
  for (let n = 1; n <= 4; n++) G.scripts["rv_cat_f" + n] = [["battle", "rv_t_c" + n, { noRun: true }], set("rv_cat_f" + n)];
  Object.assign(G.scripts, {
    rv_cat_in: [
      set("rv_cat_in"),
      ...N("A ticket hut among the pines, then a flight of steps cut in the rock, and the air changes: a smell of wet stone and old candle. Fourteen degrees, Tomas said. It feels like less."),
      IF("party:cal", [say("Cal", "I've wanted to go in one of these my whole life."), say("Cal", "...It's smaller than in the books.")]),
    ],
    rv_ticket_talk: [IF("!rv_ticket_paid", [say("Custodian", "Ten. Stay in the lit galleries. If you get lost, stand still and shout. Someone always comes. Usually."), ["gold", -10], set("rv_ticket_paid")], [say("Custodian", "We close at five. At five I count the visitors. If the number's wrong I go down with a torch.")])],
    rv_cat_up: [["choice", "Climb back up to the road?", [["Go up", [IF("rv_cat_done", [set("rv_tomas_back"), ["npc", "ow_tomas", "show"]]), ["card", "The 118 back into the city, standing, holding a strap."], ["warp", "rv_river", "bus"]]], ["Stay", []]]]],
    rv_cat_service: [
      IF("rv_cat_done", [...N("The staff stair, iron, bolted to the rock. It comes out in the custodian's shed, next to a vending machine."),
        set("rv_tomas_back"), ["npc", "ow_tomas", "show"], ["card", "The 118 back into the city, standing, holding a strap."], ["warp", "rv_river", "bus"]],
        [...N("An iron staff stair, padlocked at the bottom. A card: SOLO PERSONALE. Staff only.")]),
    ],
    rv_valli_talk: [
      IF("questdone:qrv_copyists", [say("Dottoressa Valli", "Seventy-seven. Tomas told me. I've moved my pension to a safer investment. A sevens-and-ones fund.")], [
        ...N("A woman in her seventies on a folding stool with a clipboard and a head torch."),
        say("Dottoressa Valli", "Valli. Mathematics, retired. The priests copy the saints; I copy the numbers."),
        say("Dottoressa Valli", "Gallery D? Fifteen-eleven. I'd stake my pension on it. It's a small pension."),
      ]),
    ],
    rv_anselmo_talk: [
      IF("questdone:qrv_copyists", [say("Padre Anselmo", "Seventy-seven. Of course. The boy found it himself? Good. I'd have told him, and he'd have learned to ask me.")], [
        ...N("An old Benedictine on an upturned crate, copying an inscription with a fountain pen he isn't supposed to have down here."),
        say("Padre Anselmo", "Fifteen-seventeen. Everyone was writing on doors that year."),
        say("Padre Anselmo", "I'm joking about the doors. I'm sixty per cent not joking about the seventeen."),
        IF("party:elise", [say("Elise", "Sixty per cent isn't a reading."), say("Padre Anselmo", "It's a confession.")]),
      ]),
    ],
    // the headline of the dungeon (demoted per BATTLES.md: noRun, no boss flag, big sprite). The script id carries
    // "rome" so tools/balance.js places it in Act IV.
    rv_rome_gloss: [
      ...N("Tomas's folding stool at the mouth of the cubiculum, and the draft catalogue open on it. The entry for this wall: 'Graffito, 1511 (the earliest visitor's mark in the catacomb).'"),
      ...N("Under it someone has pencilled a note, and under that a note on the note. The writing has run out of margin and gone down the stool's leg."),
      W(500),
      ...N("The notes come off the page together and stand up."),
      ["battle", "rv_t_gloss", { noRun: true }],
      ...N("The pages lie flat. One entry, one date, a lot of pencil."),
      set("rv_gloss_done"),
      Q("qrv_copyists", "step", "The notes on the 1511 had grown notes of their own. They've settled. Tomas is in the cubiculum."),
    ],
    rv_cat_tomas_talk: [
      IF("questdone:qrv_copyists", [say("Tomas", "I'm staying till they close. The staff stair's open; I asked nicely. It's faster than patience.")], [
        IF("!rv_gloss_done", [say("Tomas", "You found me. Wait, the draft's out on the stool. Did you step on it? Don't step on it.")], [
          ...N("Tomas is on his knees by the wall with a lamp, very close to the plaster, not touching it."),
          say("Tomas", "You came. Good. Hold this. Low. Lower. Along the wall, not at it."),
          ["face", "rv_cat_tomas", "up"],
          ...N("With the light raking across it, every scratch stands up in its own shadow. A name, BATTISTA DA BERGAMO. A year: one, five, and two strokes with a little flag on top."),
          say("Tomas", "Eleven, seventeen, seventy-seven. Three copyists, three years."),
          ...N("You open your mouth."),
          say("Tomas", "Don't. Let me."),
          W(900),
          ...N("He moves the lamp up a line. Above the year, in the same hand, smaller: a day, a month, and the year again in Roman numerals. M D L X X V I I."),
          W(600),
          say("Tomas|surprised", "Seventy-seven. He wrote it twice. Once the way he wrote it, and once the way nobody can get wrong."),
          say("Tomas", "He made his sevens like ones. I knew that. I learned that upstairs."),
          ...N("He crosses out 1511 in the draft and writes 1577 beside it, with a bar through both sevens."),
          say("Tomas", "So it isn't the earliest anything. A man from Bergamo came down here with a candle in 1577 and put his name on the wall."),
          say("Tomas", "Dottoressa Valli will be upset. She had her pension on it."),
          ...N("He tears a slip from his notebook, copies the line onto it, crosses the sevens, and hands it to you."),
          give("rv_slip"), ["gold", 200],
          set("rv_cat_done"),
          Q("qrv_copyists", "done", "1577. Battista from Bergamo wrote the year twice, once in Roman numerals. Tomas found it himself. Not the earliest anything."),
        ]),
      ]),
    ],
  });

  // ===========================================================================
  // THE LEVANT: the lane, the hill path, Rania's call, the shepherd's question (pushed onto lev_site)
  // ===========================================================================
  addWarp("lev_site", { x: 1, y: 1, to: "rv_rania", at: "from_town", closed: { hour: "21-8", say: "The lane is dark. Behind Rania's door, a television, low, and someone telling it to be quiet." } });
  addWarp("lev_site", { x: 28, y: 12, to: "rv_hill", at: "from_town" });
  addEventAt("lev_site", lore("rv_lane_sign", 0, 1, "A lane goes up between two houses. A boy's bicycle leans on the wall, and a door at the top is painted the blue of a school exercise book."));
  // Rania asks you to tea as you come out of the archive (row 4 is the only way from its door)
  stepLine("lev_site", 4, 1, 28, sc("rv_rania_call", [
    set("rv_invited"),
    ["face", "ow_rania", "down"],
    say("Rania", "Engineer. Tea, at my house, up the lane in the corner, after two. Sami will let you in. He lets everyone in."),
    say("Orion", "Not after four?"),
    say("Rania", "At two I go home and Mr. Haddad goes to sleep. The archive doesn't notice either of us."),
    ["objective", "Tea at Rania's, up the lane in the north-west corner of the town, after two."],
  ]), "questdone:qlv_three_translations&!rv_invited");
  // the shepherd, after the khan: he still doesn't ask
  const shep = sc("rv_shep_told", [
    set("rv_shep_told"),
    ["face", "lev_shepherd", "up"],
    ...N("The shepherd looks up as you pass."),
    say("Orion", "Your ewe. The brown one. She goes to the khan. There's a trough in the yard."),
    W(600),
    say("Shepherd", "...I didn't ask."),
    say("Orion", "I know."),
    W(900),
    say("Shepherd", "Is it a good place?"),
    say("Orion", "It's cold."),
    say("Shepherd", "Good."),
  ]);
  stepLine("lev_site", 11, 11, 20, shep, "rv_trough_seen&questdone:qlv_shepherd&!rv_shep_told");

  // ===========================================================================
  // MAP: rv_rania (13 x 9). Rania's house.
  // ===========================================================================
  G.maps.rv_rania = {
    name: "Rania's House", music: "old", region: "levant",
    tiles: [
      "-------------",
      "-hhh_kkk-oqu-",
      "-r______-___-",
      "-r__jj__-___-",
      "-r______v___-",
      "-rrrrr______-",
      "-p__________-",
      "-___________-",
      "------D------",
    ],
    entry: [6, 7], markers: { from_town: [6, 7], rania_seat: [5, 2], sami_seat: [4, 4] },
    amb: { any: "quiet" },
    npcs: [
      // Sami's after-school hours: Sunday to Thursday is the school week in Jordan (rv_sami_home below)
      npc("rv_sami", 4, 4, "rv_sami", "rv_sami_talk", { dir: "up", cond: "rv_sami_home" }),
      npc("rv_huda", 10, 3, "rv_huda", "rv_huda_talk", { dir: "down", hour: "8-21" }),
    ],
    events: [
      step(6, 6, "rv_rania_in", "!rv_tea"), step(5, 7, "rv_rania_in", "!rv_tea"), step(7, 7, "rv_rania_in", "!rv_tea"),
      lore("rv_dicts", 5, 1,"Rania's dictionaries, on the shelf by the table where she can reach them sitting down: Arabic-English, English-Arabic, and a French one. The English ones fall open by themselves."),
      lore("rv_calendar", 8, 2, [
        ...N("A calendar from the mosque on the corner: a row of prayer times for every day. Today's is ticked in pencil."),
        IF("rv_prayer:fajr", [...N("By the clock it's the time of Fajr, the dawn prayer, until the sun is up.")], [IF("rv_prayer:shuruq", [...N("By the clock the sun is up, and the next is Dhuhr, the midday prayer.")], [
          IF("rv_prayer:dhuhr", [...N("By the clock it's the time of Dhuhr, the midday prayer.")], [
            IF("rv_prayer:asr", [...N("By the clock it's the time of Asr, the afternoon prayer.")], [
              IF("rv_prayer:maghrib", [...N("By the clock it's Maghrib, the sunset prayer.")], [...N("By the clock it's the time of Isha, the night prayer, until dawn.")]),
            ]),
          ]),
        ])]),
      ]),
      lore("rv_tv", 8, 4, "A television on with the sound off: a football match from somewhere it's raining. Huda says it helps her think. Sami says she's watching it."),
    ],
    warps: [{ x: 6, y: 8, to: "lev_site", x2: 1, y2: 2 }],
  };
  G.condWords.rv_sami_home = (S, X) => { regT(); const L = G.life; if (!L || !L.clock) return true; const c = L.clock(X && X.MID); const wk = c.wd === "fri" || c.wd === "sat"; return c.h >= (wk ? 9 : 14) && c.h < 21; };
  Object.assign(G.scripts, {
    rv_rania_in: [
      IF("rv_invited&rv_sami_home", [call("rv_tea")], [
        IF("!rv_rania_seen", [set("rv_rania_seen"),
          IF("rv_sami_home", [...N("A sitting room with a sofa under a plastic cover, and a boy at the table doing homework with great suffering.")],
            [...N("A sitting room with a sofa under a plastic cover. From the kitchen, the sound of somebody washing up and listening to the radio.")])]),
      ]),
    ],
    rv_sami_talk: [
      IF("questdone:qrv_khan", [say("Sami", "Teta read me all of them. Then she read me mine. Then I had to write a paragraph about respecting old walls.")], [
        IF("quest:qrv_khan", [say("Sami", "Did you go? Did you see the writing? Is there a ghost? Omar says there's a ghost.")], [
          say("Sami", "Homework. 'A historic place near my home.' Everyone else did the Roman theatre. I did the khan."),
        ]),
      ]),
    ],
    rv_huda_talk: [
      IF("rv_sami_home", [say("Huda", "Rania's son's wife. Huda. Sit, I'll bring tea. No? I'll bring it anyway, you'll drink it.")],
        [say("Huda", "Rania's at the archive, and Sami's at school or at Omar's. I'm here until somebody needs something.")]),
    ],
    rv_tea: [
      set("rv_tea"),
      ["bars", true],
      ["spawn", "rv_rania_s", "ow_rania", "rania_seat", "down", { pose: "sit" }],
      ...N("Sami looks up, says 'Teta, the engineer,' toward the kitchen, and goes back to his homework. Rania comes in with a tray and pours tea from a height into small glasses. There's sugar in it already. You weren't asked."),
      IF("rv_adhan", [...N("Across the roofs the call to prayer begins, two minarets a few seconds apart. Rania stops talking until it's done. Sami doesn't stop writing.")]),
      say("Rania", "Sit. Drink. Sami, show him."),
      say("Sami", "It's for school. 'A historic place near my home.' I did the khan."),
      ...N("An exercise book: a drawing of a square of walls with a gate in it, and a great many arrows."),
      say("Sami", "There's old writing all over the walls inside. Teta can read it."),
      say("Rania", "Some of it."),
      say("Sami", "She says she'll read it to me. She's been saying it since I was six."),
      W(600),
      say("Rania", "Thirty-six years I taught other people's words. Five kilometres south there's a wall covered in them, and I've never been."),
      say("Orion", "Why not?"),
      say("Rania", "I don't drive. Nobody I asked thought it was a reason."),
      ["choice", null, [
        ["I'll take you.", [
          say("Rania", "Today, then, before I think of something. My son Karim has a car and no excuse. He'll drive me round by the road."),
          say("Rania", "The gate has been barred on the inside since my mother's time, for the goats. Somebody young climbs in round the side and lifts the bar. You're the somebody. Go over the hill; it's quicker on foot."),
          say("Sami", "Can I come?"),
          say("Rania", "You have homework."),
          say("Sami", "It's ABOUT the khan."),
          say("Rania", "Then you'll write it better when I tell you."),
          ["npc", "ow_rania", "hide"], set("rv_khan_on"),
          Q("qrv_khan", "start", "Rania has never read the khan's walls. Karim is driving her round by the road. The gate is barred on the inside: over the hill, in round the side, lift the bar."),
          ["objective", "The khan: south over the hill from the town's south-east corner. Get in round the side and lift the bar for Rania."],
        ]],
        ["Next time.", [say("Rania", "That's what I've been saying. It's a very comfortable sentence."), ["unset", "rv_tea"]]],
      ]],
      ["bars", false],
    ],
  });

  // ===========================================================================
  // MAP: rv_hill (24 x 16). The hill above the town. Region levant.
  // ===========================================================================
  const hl = Grid(24, 16, ",");
  for (const [x, y] of [[1, 2], [6, 1], [9, 3], [19, 2], [22, 5], [2, 9], [5, 12], [21, 11], [12, 13], [16, 1]]) hl.set(x, y, "T");
  for (const [x, y] of [[4, 5], [13, 9], [18, 13], [8, 11], [1, 14], [22, 14], [20, 3]]) hl.set(x, y, "T");
  hl.rect(17, 5, 5, 3, "."); hl.rect(5, 9, 4, 3, ".");
  for (let y = 0; y <= 7; y++) hl.set(3, y, ":"); hl.hline(3, 15, 7, ":"); hl.vline(15, 7, 15, ":"); hl.set(16, 15, ":");
  hl.rect(10, 4, 3, 1, "."); hl.set(11, 3, "b");
  G.maps.rv_hill = {
    name: "The Hill", music: "old", region: "levant", outdoor: true, tiles: hl.rows(), entry: [3, 1],
    markers: { from_town: [3, 1], from_khan: [15, 14], view: [11, 4] },
    amb: { morning: "wind:0.4+birds:0.4", afternoon: "wind:0.5+birds:0.2", evening: "wind:0.4+crickets:0.2", night: "crickets:0.4+wind:0.3", late: "wind:0.3", any: "wind:0.4" },
    npcs: [
      npc("rv_kite_a", 18, 6, "rv_kid", "rv_kites_talk", { dir: "up", hour: "15-18", cond: "!" + RAIN + "&!weather:snow" }),
      npc("rv_kite_b", 20, 7, "ta_kid2", "rv_kites_talk", { dir: "up", hour: "15-18", cond: "!" + RAIN + "&!weather:snow" }),
      npc("rv_picnic", 6, 8, "rv_dad", "rv_picnic_talk", { wd: "fri", hour: "11-18", cond: "!" + RAIN }),
      npc("rv_radio", 12, 4, "rv_radio", "rv_radio_talk", { dir: "down", hour: "16-20", pose: "sit", cond: "!" + RAIN }),
    ],
    events: [
      act(11, 3, "rv_view"), act(10, 3, "rv_view"),
      step(3, 2, "rv_hill_in", "!rv_hill_in"),
    ],
    warps: [{ x: 3, y: 0, to: "lev_site", x2: 27, y2: 12 }, { x: 15, y: 15, to: "rv_khan", at: "from_hill" }, { x: 16, y: 15, to: "rv_khan", at: "from_hill" }],
    props: [{ x: 7, y: 8, t: "smoke", cond: "wd:fri&hour>=11&hour<18&!" + RAIN }],
  };
  Object.assign(G.scripts, {
    rv_hill_in: [
      set("rv_hill_in"),
      IF("weather:snow", [...N("Snow on the hill, thin and wet, the kind that's gone by noon. The olive trees hold it like they're not sure it's allowed.")], [
        IF("season:summer", [...N("Up the path out of town between the olive trees. The stones are hot through your shoes.")],
          [...N("Up the path out of town between the olive trees. The wind comes over the top with nothing in its way.")]),
      ]),
    ],
    rv_view: [
      IF("night", [...N("From the top: the town's lights, and south of them the dark plain.")], [
        ...N("From the top you can see the town, and south of it the plain with a road that gives up halfway. On its own out there: a square of old walls with one gate. The khan."),
        IF("hour>=16&hour<20", [
          ...N("Below, along the town's south wall, the shepherd is counting the flock in. You can see his hand go over each back."),
          ...N("You can also see the one that isn't in the count: a brown face going south along the wall and off across the plain toward the khan, like someone late for nothing."),
          set("rv_saw_ewe"),
        ]),
      ]),
      IF("rv_adhan", [...N("From the town, the call to prayer, two minarets a few seconds apart.")]),
    ],
    rv_kites_talk: [say("Kid", "Mine's higher."), say("Other kid", "Yours is on a longer string. That's not higher, that's longer."), say("Kid", "...It's higher.")],
    rv_picnic_talk: [say("Father", "Friday. Everybody's on a hill. Sit, eat. No? Then at least take bread. You're making my mother nervous.")],
    rv_radio_talk: [IF("hour>=18", [say("Old man", "The news at six. Same as at five. I listen in case they've changed their minds.")], [say("Old man", "My wife liked the sunset from up here. I come up and tell her about it after. She says I describe it wrong.")])],
  });

  // ===========================================================================
  // MAP: rv_khan (30 x 30). "The Khan". A caravanserai ruin on the plain. Region levant.
  // Route: north track -> round the east side outside the wall -> the breach (26,18) -> east range -> south-east rooms
  // -> the rear corridor (row 26) -> south-west rooms -> west range -> north range -> lift the bar (14,6) -> courtyard ->
  // the iwan. Four scripted fights on the route, then the Lost Caravan at the iwan's mouth.
  // ===========================================================================
  const kh = Grid(30, 30, "s");
  kh.box(2, 5, 25, 23, "#");                                   // the outer wall, x 2..26, y 5..27
  kh.rect(3, 6, 23, 4, ":");                                   // north range, y 6..9
  kh.rect(21, 10, 5, 12, ":");                                 // east range, x 21..25, y 10..21
  kh.rect(3, 10, 5, 12, ":");                                  // west range, x 3..7
  kh.rect(3, 22, 23, 5, ":");                                  // south range, y 22..26
  kh.rect(8, 10, 13, 12, "s");                                 // courtyard, x 8..20, y 10..21
  // the courtyard's edges: the north arcade is open; east and west are fallen; the south is the iwan's front
  for (let x = 8; x <= 20; x++) kh.set(x, 10, x % 2 === 0 ? "a" : "s");
  kh.vline(8, 11, 21, "#"); kh.vline(20, 11, 21, "#");
  kh.hline(8, 20, 21, "#");
  kh.box(10, 21, 9, 4, "#"); kh.rect(11, 22, 7, 2, "t"); kh.rect(12, 21, 5, 1, "s"); // the iwan, x 11..17, y 22..23; its mouth y 21
  kh.hline(3, 25, 25, "#"); kh.set(5, 25, ":"); kh.set(23, 25, ":"); // the rear corridor's wall, with two doors
  kh.hline(3, 25, 26, ":");                                    // the rear corridor, y 26
  // partitions inside the ranges, each with one doorway
  kh.hline(21, 25, 13, "#"); kh.set(23, 13, ":");
  kh.hline(21, 25, 17, "#"); kh.set(22, 17, ":");
  kh.hline(21, 25, 10, "#");                                   // the north-east corner has come down and been walled off
  kh.hline(3, 7, 16, "#"); kh.set(5, 16, ":");
  kh.vline(8, 6, 9, "#"); kh.set(8, 8, ":");
  kh.vline(20, 6, 9, "#"); kh.set(20, 7, ":");
  kh.set(26, 11, "s");                                         // the breach
  kh.set(14, 6, "K"); kh.set(15, 6, "K");                      // the beam across the gate, inside
  kh.rect(14, 15, 2, 1, "~");                                  // the trough
  kh.set(18, 12, "T");                                         // a fig, growing out of the paving
  for (let y = 0; y <= 4; y++) { kh.set(14, y, ":"); kh.set(15, y, ":"); }
  kh.set(11, 3, "C");
  for (const [x, y] of [[24, 7], [4, 23], [25, 24], [3, 9]]) kh.set(x, y, "E");
  G.maps.rv_khan = {
    name: "The Khan", music: "dungeon", region: "levant", outdoor: true, tiles: kh.rows(), entry: [14, 1],
    markers: { from_hill: [14, 1], gate_out: [14, 4], gate_in: [14, 7], iwan: [14, 22], trough: [14, 16] },
    amb: { any: "wind:0.5" },
    npcs: [
      npc("rv_rania_k", 12, 3, "ow_rania", "rv_rania_k_talk", { dir: "down", cond: "rv_khan_on&!rv_bar_up&!rv_khan_done" }),
      npc("rv_rania_in", 14, 20, "ow_rania", "rv_rania_in_talk", { dir: "down", cond: "rv_khan_on&rv_bar_up&!rv_khan_done" }),
    ],
    events: [
      step(14, 2, "rv_khan_in", "!rv_khan_in"), step(15, 2, "rv_khan_in", "!rv_khan_in"),
      act(14, 5, "rv_gate_out"),
      act(15, 5, "rv_gate_out"),
      step(26, 11, "rv_breach", "!rv_breach"),
      lore("rv_trough", 14, 15, [
        IF("season:summer", [...N("The trough's dry. Small sharp hoofprints go past it into the shade of the arcade, where the stone stays cold all day.")], [
          IF("time:evening,night,late", [...N("The trough, full of rainwater from the cistern under the yard. A brown-faced ewe is drinking from it, one ear up and one ear down. She looks at you the way you'd look at someone in your kitchen.")],
            [...N("The trough, fed from the cistern under the yard. The mud round it is full of small sharp hoofprints, and there's a tuft of brown wool on the stone.")]),
        ]),
        set("rv_trough_seen"),
      ]),
      lore("rv_khan_fig", 18, 12, "A fig tree growing out of the paving, roots through the stones. Somebody has hung a plastic bag of bread on a branch, out of reach of whatever eats bread out here."),
      lore("rv_g_e1", 26, 15, "Charcoal on the plaster: a camel, drawn by someone who had seen a great many camels, and a date in a calendar you don't know."),
      lore("rv_g_s1", 26, 23, "In pencil, in English, recent: KILROY. No nose drawn. Somebody stopped halfway through the joke."),
      lore("rv_g_w1", 2, 12, "Rows of tally marks, hundreds, in groups of five. Somebody counted something here for a very long time. Nothing says what."),
      lore("rv_g_n1", 2, 7, "A ship, carved in the plaster this far from any sea. Three masts. The carver got the rigging right."),
      act(14, 6, "rv_gate_bar"), act(15, 6, "rv_gate_bar"),
      chest("rv_k_c1", 24, 7, "In the fallen corner room, a tin box wedged under a beam: a herder's stash. Cardamom coffee in a jar and a lighter that works.", [["lev_cardamom", 2]]),
      chest("rv_k_c2", 4, 23, "A niche with a dusty first-aid kit from an excavation in 1998. The tape on the box says DO NOT REMOVE. It's been removed from somewhere.", [["trauma_kit", 2]]),
      chest("rv_k_c3", 25, 24, "Behind a fallen lintel, a canvas bag: a dig team's water bottles, two sealed, and a forgotten envelope of per diems.", [["lev_cardamom", 1]], 150),
      chest("rv_k_c4", 3, 9, "An old feed trough in the corner room, and in it, under straw, a pair of smelling salts somebody's grandmother would have approved of.", [["smelling_salts", 2]]),
      // the route's four fights, at doorways and the corridor
      step(23, 13, "rv_khan_f1", "!rv_khan_f1"),
      step(14, 26, "rv_khan_f2", "!rv_khan_f2"),
      step(5, 16, "rv_khan_f3", "!rv_khan_f3"),
      step(8, 8, "rv_khan_f4", "!rv_khan_f4"),
      // the Lost Caravan, at the iwan's mouth, once Rania is in
      ...[12, 13, 14, 15, 16].map((x) => step(x, 21, "rv_lev_caravan", "rv_khan_on&rv_bar_up&!rv_caravan_done")),
      ...[11, 12, 13, 14, 15, 16, 17].map((x) => act(x, 24, "rv_iwan_wall")),
    ],
    warps: [{ x: 14, y: 0, to: "rv_hill", at: "from_khan" }, { x: 15, y: 0, to: "rv_hill", at: "from_khan" }],
    props: [{ x: 13, y: 3, t: "umbrella_open", cond: "rv_khan_on&!rv_bar_up&!rv_khan_done" }],
  };
  for (let n = 1; n <= 4; n++) G.scripts["rv_khan_f" + n] = [["battle", "rv_t_k" + n, { noRun: true }], set("rv_khan_f" + n)];
  Object.assign(G.scripts, {
    rv_khan_in: [
      set("rv_khan_in"),
      ...N("An hour south on foot, the track getting fainter. Then the khan: a square of stone walls on the plain, higher than a house, with one gate in the north side."),
      IF("rv_khan_on", [...N("A small car by the gate with its doors open. Rania is beside it on a folding chair under a beach umbrella.")]),
    ],
    rv_breach: [set("rv_breach"), ...N("Round the east side, where the wall has come down in a slope of blocks. You can climb in. Generations of goats have shown the way.")],
    rv_gate_out: [
      IF("rv_bar_up", [["choice", "The gate stands open.", [["Go in", [["warp", "rv_khan", "gate_in"]]], ["Stay out", []]]]],
        [...N("The gate: two leaves of iron-banded wood, gray as bone. Something heavy lies across it on the inside.")]),
    ],
    rv_gate_bar: [
      IF("rv_bar_up", [["choice", "The gate stands open.", [["Go out", [["warp", "rv_khan", "gate_out"]]], ["Stay in", []]]]], [
        ...N("Across the inside of the gate, a beam as thick as your leg sits in iron brackets, with a bird's nest on it."),
        ...N("You get your shoulder under it and lift. The bird leaves without comment. The beam ends up on the floor, where it's going to stay."),
        ["sfx", "door"], ["shake"],
        set("rv_bar_up"),
        IF("rv_khan_on", [
          ...N("The leaves swing out a hand's width on their own. Through the gap: Rania, folding her chair."),
          say("Rania", "There. I said somebody young."),
          Q("qrv_khan", "step", "The bar is up. Rania is in the yard. The writing is in the iwan, the big open hall on the south side."),
        ]),
      ]),
    ],
    rv_rania_k_talk: [say("Rania", "I'm not climbing, before you ask. There's a breach round the east side. Lift the bar. I'll be here, being old in the shade.")],
    rv_rania_in_talk: [
      IF("!rv_caravan_done", [say("Rania", "The iwan, the big open room on the south side. You go first. My mother said things lived in it. My mother said things lived in everything.")], [call("rv_reading")]),
    ],
    // the headline of the dungeon (demoted: noRun, no boss flag). The id carries "lev_" so tools/balance.js says Act IV.
    rv_lev_caravan: [
      ...N("At the mouth of the iwan the wind drops, and the yard goes quiet."),
      say("Rania", "My mother used to say a caravan left this khan going south and never came back. She never said when. She always knew how many camels."),
      W(500),
      ...N("Dust gets up off the floor of the iwan and keeps getting up, in the shape of a line of animals walking, and none of them ever arrives."),
      ["battle", "rv_t_caravan", { noRun: true }],
      ...N("The dust comes down. The wind starts again, the ordinary wind, from the ordinary direction."),
      set("rv_caravan_done"),
    ],
    rv_iwan_wall: [IF("rv_khan_done", [...N("The iwan's wall. Rania has left a very small pencil tick under six of the names.")],
      [...N("The iwan's back wall is written on from knee height to as high as a man on a camel can reach, in more alphabets than you can name.")])],
    rv_reading: [
      ["bars", true],
      ["move", "rv_rania_in", "to:iwan", { speed: "slow" }],
      ["camera", 14, 25],
      ["face", "rv_rania_in", "up"],
      ...N("Rania walks along the wall with her reading glasses on, touching nothing."),
      say("Rania", "Greek. 'Remember Zenon, son of Diodoros.'"),
      say("Rania", "Arabic, the old kind, no dots. 'O God, forgive Hamid son of Malik. He wrote it.'"),
      say("Rania", "Older than the Arabic. I can only read the shape of it: 'By So-and-so, son of So-and-so. And he camped here.'"),
      say("Rania", "English, with a penknife. 'J. Hargreaves, 1886.' He's spelled Hargreaves two ways."),
      say("Rania", "A name, a number and 1942. Polish, I think. A soldier's number."),
      ...N("She stops at the last one, low down, in green felt-tip."),
      say("Rania", "'Sami and Omar, Grade 5.'"),
      W(700),
      say("Rania", "I'll speak to him."),
      W(900),
      say("Rania", "Every one of them stood where you're standing, a long way from home, with the whole road behind them. And nobody wrote what they saw. A name, and that they were here."),
      say("Rania", "Sami will be furious. He wanted a ghost."),
      IF("party:elise", [say("Elise", "It's a good data set. Two thousand years and every entry in the same format.")]),
      IF("party:nadia", [say("Nadia", "Name and date, every one. That's better sourcing than most of what I read.")]),
      ...N("She copies the six into the back of her diary, like addresses, and tears out the page for you."),
      give("rv_names"),
      say("Rania", "The car's honking. That will be Karim discovering he has an opinion about time."),
      ["camera", "player"],
      ["move", "rv_rania_in", "to:gate_in", { speed: "walk" }],
      set("rv_khan_done"), ["npc", "ow_rania", "show"],
      ["bars", false],
      Q("qrv_khan", "done", "Six names on the khan's wall, read aloud by Rania. Nobody wrote what they saw. One of them is Sami."),
    ],
  });

  // ===========================================================================
  // Places (E2 weather and light), barks, talks
  // ===========================================================================
  for (const id of ["rv_campo", "rv_river", "rv_hill", "rv_khan"]) G.places[id] = Object.assign({}, G.places[id], { out: 1 });
  for (const id of ["rv_convent", "rv_sala"]) G.places[id] = Object.assign({}, G.places[id], { out: 0 });
  for (const id of ["rv_collegio", "rv_rania"]) G.places[id] = Object.assign({}, G.places[id], { out: 0, windows: true });
  G.places.rv_catacomb = Object.assign({}, G.places.rv_catacomb, { out: 0, wx: "none", sky: "fixed" });

  Object.assign(G.barks, {
    rv_franca: { who: "rv_franca", map: "rv_campo", lines: ["Non si tocca.", "Look, don't touch.", "Sicilian! Sweet!"] },
    rv_flowers: { who: "rv_flowers", map: "rv_campo", hour: "12-14", lines: ["One euro after one!", "After two, free."] },
    rv_sweeper: { who: "rv_sweeper", map: "rv_campo", lines: ["Permesso.", "Mind the hose."] },
    rv_accordion: { who: "rv_accordion", map: "rv_campo", lines: ["Grazie, grazie.", "One more?"] },
    rv_fisher: { who: "rv_fisher", map: "rv_river", lines: ["Nothing yet.", "Any minute now."] },
    rv_portress: { who: "rv_portress", map: "rv_convent", lines: ["Visitors, hall.", "Ring once."] },
    rv_custodian: { who: "rv_custodian", map: "rv_collegio", lines: ["Feet on the line.", "Not the brass."] },
    rv_sami: { who: "rv_sami", map: "rv_rania", lines: ["Teta! Engineer!", "Nine times seven?"] },
    rv_kites: { who: "rv_kite_a", map: "rv_hill", lines: ["Higher!", "It's longer!"] },
  });
  Object.assign(G.talks, {
    rv_talk_campo: { who: ["nadia", "cal"], map: "rv_campo", act: 4, hour: "7-14", wd: "mon,tue,wed,thu,fri,sat", prio: 1,
      lines: [["Cal", "Six tomato stalls. Six prices for the same tomato."], ["Nadia", "Five stalls. Two are one family."], ["Cal", "How do you know?"], ["Nadia", "Same handwriting on the cards."]] },
    rv_talk_river: { who: ["elise", "nadia"], map: "rv_river", sun: "night", prio: 1,
      lines: [["Elise", "The fisherman's been here since six."], ["Nadia", "Since 1981."], ["Elise", "He told you too?"], ["Nadia", "He tells everybody. He's very consistent."]] },
    rv_talk_khan: { who: ["cal", "elise"], map: "rv_khan", prio: 1,
      lines: [["Cal", "Caravanserai. A palace for caravans."], ["Elise", "It's a motel."], ["Cal", "..."], ["Cal", "It's a motel."]] },
  });
})(window.GAME);

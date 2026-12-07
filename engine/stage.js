// ORION Retro — engine/stage.js: scene staging (package E4). @orion-tools
// Acts a scene instead of narrating it: poses, gestures, idle breath, path-finding moves, walking together, scene-only
// actors and vehicles, props that glow at real night, scene lights, icon and thought bubbles, letterbox bars, camera holds.
// SPEC-V3.md §11 is the contract. Everything resets when the scene ends (the first frame no script is running) unless
// the command says { persist: true }; persistent staging lasts until the map changes. AUTO resolves every command at once.
// Top half: node-safe names + validator specs (tools load this file through the @orion-tools marker). Bottom half: runtime.
(function (G) {
  if (!G) return;
  for (const k of ["cmd", "cmdSpec", "cmdSim"]) G[k] = G[k] || {};
  const STG = (G.stage = G.stage || {});

  // ------------------------------------------------------------------ names (X1's art in engine/gfx.js; extended at runtime)
  const POSES = ["stand", "back", "sit", "floor", "kneel", "lean", "lie", "sleep"]; // "sleep" = lie + eyes closed
  const GESTURES = ["pocket", "chest", "nod", "shake", "shrug", "wave", "hand", "point", "point:up", "point:side", "phone", "write", "read", "drink", "hug",
    "cross", "hips", "lookup", "sleep", "carry", "carry:box", "carry:bucket", "hold:cup", "hold:phone", "hold:umbrella", "hold:flashlight", "hold:book"];
  const EMOTES = ["!", "?", "...", "heart", "sweat", "anger", "music", "zzz"];
  const PROPS = ["cup", "coffee", "steam", "phone", "machine", "bucket", "box", "boxes", "umbrella", "umbrella_open", "flashlight", "candle", "cake",
    "blinker", "neon_L", "smoke", "flag", "coil", "lantern", "porchlight", "newspaper", "wreath", "pumpkin", "pumpkins", "hay", "cornstalks",
    "snowman", "leafpile", "puddle", "mailbox"];
  const VEHICLES = ["car", "sedan"];
  const SPEEDS = ["slow", "walk", "run"];
  // gestures that play once and end on their own (frames); every other gesture holds until changed or the scene ends
  const ONESHOT = { nod: 48, shake: 48, wave: 72, shrug: 60, hand: 60, point: 60, lookup: 60 };
  // what life.js idles look like (SPEC-V3 §3.4) when the NPC/schedule entry gives no pose or gesture of its own
  const IDLE_ART = { sit: { pose: "sit" }, read: { gesture: "read" }, phone: { gesture: "phone" }, fish: { pose: "sit" }, sleep: { gesture: "sleep" } };
  // without the art (GFX.poseCanvas missing) a gesture falls back to an emote, so content can stage before art lands
  const FALLBACK = { nod: "...", shake: "...", shrug: "?", wave: "!", hand: "!", point: "!", lookup: "?", hug: "heart", phone: "music", sleep: "zzz" };
  const DIRS4 = ["up", "down", "left", "right"];
  Object.assign(STG, { POSES, GESTURES, EMOTES, PROPS, VEHICLES, SPEEDS, ONESHOT, IDLE_ART, FALLBACK });

  // ------------------------------------------------------------------ validator specs (G.cmdSpec)
  let spawnIds = null, markerNames = null;
  function scan() { // spawned ids and marker names anywhere in the content (only the validator calls this)
    spawnIds = new Set(); markerNames = new Set();
    const walk = (v) => { if (!Array.isArray(v)) return; if (v[0] === "spawn" && typeof v[1] === "string") spawnIds.add(v[1]); for (const x of v) walk(x); };
    for (const s of Object.values(G.scripts || {})) walk(s);
    for (const m of Object.values(G.maps || {})) for (const k of Object.keys(m.markers || {})) markerNames.add(k);
  }
  const spawned = () => (spawnIds || scan(), spawnIds);
  const markers = () => (markerNames || scan(), markerNames);
  const isObj = (o) => o != null && typeof o === "object" && !Array.isArray(o);
  const isXY = (v) => Array.isArray(v) && v.length === 2 && typeof v[0] === "number" && typeof v[1] === "number";
  const posOk = (v) => isXY(v) || (typeof v === "string" && markers().has(v));
  const who = (id, ctx) => typeof id === "string" && (id === "player" || spawned().has(id) || !ctx || !ctx.actorOk || ctx.actorOk(id));
  const okWho = (id, E, ctx, op) => { if (!who(id, ctx)) E(`${op} target ${id} is not an npc, person, party id, spawned actor or "player"`); };
  const optsOk = (o, E, op, keys) => { if (o == null) return; if (!isObj(o)) return E(`${op} options must be an object`); for (const k of Object.keys(o)) if (!keys.includes(k)) E(`${op}: unknown option "${k}" (${keys.join(", ")})`); };
  const toOk = (p, E, ctx, op) => {
    if (typeof p !== "string") return E(`${op} needs a path`);
    if (/^[UDLR]+$/i.test(p)) return;
    const m = p.match(/^to:(.+)$/); if (!m) return E(`${op} path must be U/D/L/R letters or "to:x,y" / "to:marker" / "to:@actor"`);
    const t = m[1];
    if (/^-?\d+,-?\d+$/.test(t)) return;
    if (t[0] === "@") return okWho(t.slice(1), E, ctx, op);
    if (!markers().has(t)) E(`${op}: "${t}" is not a marker on any map`);
  };
  const SPEC = G.cmdSpec;
  SPEC.pose = (a, E, ctx) => {
    okWho(a[0], E, ctx, "pose"); if (!POSES.includes(a[1])) E(`pose "${a[1]}" unknown (${POSES.join(", ")})`);
    optsOk(a[2], E, "pose", ["at", "nudge", "face", "persist"]);
    const o = a[2] || {};
    if (o.at != null && !posOk(o.at)) E(`pose at: needs [x,y] or a marker`);
    if (o.nudge != null && !isXY(o.nudge)) E(`pose nudge: needs [dx,dy] pixels`);
    if (o.face != null && !DIRS4.includes(o.face)) E(`pose face ${o.face}`);
  };
  SPEC.gesture = (a, E, ctx) => {
    okWho(a[0], E, ctx, "gesture");
    if (a[1] != null && a[1] !== "none" && !GESTURES.includes(a[1])) E(`gesture "${a[1]}" unknown (${GESTURES.join(", ")})`);
    optsOk(a[2], E, "gesture", ["hold", "wait", "persist"]);
    const o = a[2] || {}; if (o.hold != null && o.hold !== true && !(typeof o.hold === "number" && o.hold > 0)) E(`gesture hold: milliseconds > 0, or true`);
  };
  SPEC.face = (a, E, ctx) => {
    okWho(a[0], E, ctx, "face");
    if (!DIRS4.includes(a[1]) && !(typeof a[1] === "string" && who(a[1], ctx) && ctx && ctx.actorOk)) E(`face needs a direction (up/down/left/right) or an actor to face`);
  };
  SPEC.move = (a, E, ctx) => {
    const id = a[0];
    if (id !== "player" && !spawned().has(id) && !(ctx && ctx.npcIds && ctx.npcIds.has(id)) && !(G.people || {})[id]) E(`move target ${id} not an npc id`);
    toOk(a[1], E, ctx, "move"); optsOk(a[2], E, "move", ["wait", "speed", "face"]);
    const o = a[2] || {}; if (o.speed != null && !SPEEDS.includes(o.speed)) E(`move speed ${o.speed} (${SPEEDS.join(", ")})`);
    if (o.face != null && !DIRS4.includes(o.face)) E(`move face ${o.face}`);
  };
  SPEC.together = (a, E, ctx) => {
    if (!Array.isArray(a[0]) || a[0].length < 2) return E(`together needs a list of two or more actors`);
    for (const id of a[0]) okWho(id, E, ctx, "together");
    if (typeof a[1] !== "string" || !/^to:/.test(a[1])) E(`together needs "to:x,y" / "to:marker" / "to:@actor"`); else toOk(a[1], E, ctx, "together");
    optsOk(a[2], E, "together", ["wait", "speed", "line", "face"]);
    const o = a[2] || {}; if (o.speed != null && !SPEEDS.includes(o.speed)) E(`together speed ${o.speed}`);
  };
  SPEC.spawn = (a, E) => {
    const [id, look] = a; if (typeof id !== "string" || !/^\w+$/.test(id)) E(`spawn needs an id`);
    if (!VEHICLES.includes(look) && !(G.looks || {})[look]) E(`spawn look ${look} unknown (a look id, or ${VEHICLES.join("/")})`);
    let i = 2; if (typeof a[2] === "string") { if (!markers().has(a[2])) E(`spawn marker ${a[2]} not on any map`); i = 3; }
    else { if (typeof a[2] !== "number" || typeof a[3] !== "number") E(`spawn needs x,y or a marker`); i = 4; }
    if (a[i] != null && !DIRS4.includes(a[i])) E(`spawn dir ${a[i]}`);
    optsOk(a[i + 1], E, "spawn", ["pose", "gesture", "persist", "talk"]);
    const o = a[i + 1] || {}; if (o.pose && !POSES.includes(o.pose)) E(`spawn pose ${o.pose}`); if (o.gesture && !GESTURES.includes(o.gesture)) E(`spawn gesture ${o.gesture}`);
    if (o.talk && !(G.scripts || {})[o.talk]) E(`spawn talk script ${o.talk} not defined`);
  };
  SPEC.despawn = (a, E) => { if (!spawned().has(a[0])) E(`despawn ${a[0]}: nothing spawns that id`); };
  SPEC.prop = (a, E) => {
    let i; if (typeof a[0] === "string") { if (!markers().has(a[0])) E(`prop marker ${a[0]} not on any map`); i = 1; }
    else { if (typeof a[0] !== "number" || typeof a[1] !== "number") E(`prop needs x,y or a marker`); i = 2; }
    if (a[i] !== null && !PROPS.includes(a[i])) E(`prop "${a[i]}" unknown (${PROPS.join(", ")}; null removes)`);
    optsOk(a[i + 1], E, "prop", ["persist", "lit", "nudge", "light"]);
  };
  SPEC.light = (a, E) => {
    if (typeof a[0] !== "string") E(`light needs an id`); if (a[1] !== "on" && a[1] !== "off") E(`light state must be "on" or "off"`);
    optsOk(a[2], E, "light", ["at", "r", "color", "persist"]);
    const o = a[2] || {}; if (o.at != null && !posOk(o.at)) E(`light at: needs [x,y] or a marker`); if (o.r != null && !(o.r >= 8 && o.r <= 120)) E(`light r: 8..120 px`);
  };
  const e1Bubble = SPEC.bubble;
  SPEC.bubble = (a, E, ctx) => {
    const [id, txt, o] = a;
    if (typeof txt === "string" && txt[0] === "@") {
      okWho(id, E, ctx, "bubble"); if (!EMOTES.includes(txt.slice(1))) E(`bubble icon ${txt} unknown (@${EMOTES.join(", @")})`);
    } else if (e1Bubble) e1Bubble(a, E, ctx); else if (typeof txt !== "string") E("bubble needs (who, text)");
    optsOk(o, E, "bubble", ["wait", "think", "hold"]);
  };
  SPEC.bars = (a, E) => { if (typeof a[0] !== "boolean") E(`bars needs true or false`); optsOk(a[1], E, "bars", ["wait", "persist"]); };
  SPEC.camera = (a, E, ctx) => {
    const t = a[0]; let o = a[1];
    if (typeof t === "number") { if (typeof a[1] !== "number") E(`camera x,y needs two numbers`); o = a[2]; }
    else if (!["hold", "player", "release"].includes(t) && !(typeof t === "string" && (markers().has(t) || who(t, ctx)))) E(`camera target ${t}: x,y, a marker, an actor, "hold" or "player"`);
    optsOk(o, E, "camera", ["speed", "wait", "persist"]);
  };
  // presentation only: the node simulator ignores every staging command (no G.cmdSim entries needed)

  // ================================================================== BROWSER RUNTIME
  if (typeof document === "undefined" || typeof window === "undefined" || !window.document || !G.on) return;
  const GF = window.GFX || {};
  // pick up X1 additions (names the node-side lists don't know yet)
  for (const p of GF.POSES || []) if (!POSES.includes(p)) POSES.push(p);
  for (const g of GF.GESTURES || []) if (!GESTURES.includes(g)) GESTURES.push(g);
  for (const p of Object.keys(GF.PROPS || {})) if (!PROPS.includes(p)) PROPS.push(p);
  const TS = 16;
  const DXY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  // ---- state
  const A = new Map();          // actor key ("player", npc id, party id) -> { pose, pp, gesture, gp, gUntil, nx, ny }
  const spawnedRt = new Map();  // id -> { n, persist }
  let sceneProps = [];          // { x, y, t (null = mask the map's props on that tile), persist, lit, light, dx, dy, spr }
  let mapProps = [];            // from G.maps[id].props (flag-gated dressing)
  let mapLights = [], sceneLights = []; // { id, x, y, r, color, cond, on, persist, cv }
  const lightOv = new Map();    // map light id -> { on, persist }
  const speeders = new Set();   // { obj, sp, key, ox, oy, sx, sy, prog }
  const held = [];              // icon/thought bubbles: { who, kind, lines, t, max, think }
  let bars = 0, barsTo = 0, barsPersist = false;
  let cam = null;               // { mode: "pt"|"actor"|"hold"|"release", x, y, key, k, persist, cx, cy }
  let dirty = false, gen = 0, condT = 0, X = null;
  let curOx = 0, curOy = 0, nightNow = false;
  const LETTER = 22;            // letterbox bar height, game px

  const leadId = () => (X && X.S && X.S.party[0] ? X.S.party[0].id : "orion");
  const keyOf = (id) => (id === "player" || id === leadId() ? "player" : id);
  function st(k) { let s = A.get(k); if (!s) { s = { pose: null, pp: false, gesture: null, gp: false, gUntil: 0, nx: 0, ny: 0 }; A.set(k, s); } dirty = true; return s; }
  function npcOf(id) { let f = null; for (const n of X.npcs) if (n.def.id === id || n.def._body === id) { if (X.npcVisible(n)) return n; f = f || n; } return f; }
  // the object that is drawn for an actor: the player, an npc (incl. bodies and spawned), or a party follower
  function obj(k) {
    if (k === "player") return X.player;
    const n = npcOf(k); if (n) return n;
    const i = X.S ? X.S.party.findIndex((m) => m.id === k) : -1; return i > 0 ? X.followers[i - 1] || null : null;
  }
  const isPlayer = (o) => o === X.player;
  const tileOf = (o) => (isPlayer(o) ? [X.S.x, X.S.y] : [o.x, o.y]);
  function place(o, x, y) {
    if (isPlayer(o)) { X.S.x = x; X.S.y = y; o.tx = x; o.ty = y; }
    else { o.x = x; o.y = y; o.tx = x; o.ty = y; if (o.hx != null) { o.hx = x; o.hy = y; } }
    o.px = o.opx = x * TS; o.py = o.opy = y * TS; o.moving = false;
  }
  function setDir(o, d) { if (!d) return; if (isPlayer(o)) X.S.dir = d; else o.dir = d; }
  const dirTo = (from, to) => { const dx = to[0] - from[0], dy = to[1] - from[1]; return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up") : dy > 0 ? "down" : "up"; };
  function marker(name) { const m = (X.M && X.M.markers) || {}; return m[name] ? [m[name][0], m[name][1]] : null; }
  function posOf(v, v2) {
    if (Array.isArray(v)) return [v[0], v[1]];
    if (typeof v === "number") return [v, v2];
    if (typeof v === "string") { const m = marker(v); if (m) return m; const o = obj(keyOf(v)); if (o) return tileOf(o); }
    return null;
  }
  const inMap = (x, y) => X.M && y >= 0 && y < X.M.tiles.length && x >= 0 && x < X.M.tiles[0].length;

  // ---- path-finding: BFS over the map's tiles; visible npcs and the player block; the goal tile may be solid (a stool, a bench)
  function flood(mover, from) {
    const M = X.M, w = M.tiles[0].length, h = M.tiles.length, N = w * h;
    const occ = new Uint8Array(N), prev = new Int32Array(N).fill(-1), dist = new Int32Array(N).fill(-1);
    for (const n of X.npcs) if (n !== mover && X.npcVisible(n) && inMap(n.x, n.y)) occ[n.y * w + n.x] = 1;
    if (!isPlayer(mover) && inMap(X.S.x, X.S.y)) occ[X.S.y * w + X.S.x] = 1;
    const s = from[1] * w + from[0], q = new Int32Array(N); let qh = 0, qt = 0; dist[s] = 0; q[qt++] = s;
    while (qh < qt) {
      const c = q[qh++], cx = c % w, cy = (c / w) | 0;
      for (const d of DIRS4) {
        const nx = cx + DXY[d][0], ny = cy + DXY[d][1]; if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const k = ny * w + nx; if (dist[k] >= 0) continue;
        dist[k] = dist[c] + 1; prev[k] = c;
        if (X.solidAt(nx, ny) || occ[k]) continue; // reachable as a goal, but not walked through
        q[qt++] = k;
      }
    }
    return { w, prev, dist, occ };
  }
  function trace(F, from, k) {
    const out = [], w = F.w, s = from[1] * w + from[0];
    while (k !== s && k >= 0) { const p = F.prev[k]; if (p < 0) return null; const dx = (k % w) - (p % w), dy = ((k / w) | 0) - ((p / w) | 0); out.push(dx > 0 ? "right" : dx < 0 ? "left" : dy > 0 ? "down" : "up"); k = p; }
    return out.reverse();
  }
  // plan a walk to "to:x,y" | "to:marker" | "to:@actor": { dirs, end:[x,y], face }
  function plan(o, to, avoid) {
    const from = tileOf(o), t = String(to).replace(/^to:/, ""); let goal = null, face = null;
    if (!X.M || !inMap(from[0], from[1])) return null;
    const F = flood(o, from), w = F.w;
    if (avoid) for (const [x, y] of avoid) if (inMap(x, y)) F.occ[y * w + x] = 1;
    if (t[0] === "@") { // walk up to someone: the nearest free tile beside them, then face them
      const other = obj(keyOf(t.slice(1))); if (!other || other === o) return null; const at = tileOf(other); face = null;
      let best = -1;
      for (const d of DIRS4) { const x = at[0] + DXY[d][0], y = at[1] + DXY[d][1]; if (!inMap(x, y) || X.solidAt(x, y)) continue; const k = y * w + x; if (F.occ[k] && !(x === from[0] && y === from[1])) continue; const dd = x === from[0] && y === from[1] ? 0 : F.dist[k]; if (dd < 0) continue; if (best < 0 || dd < best) { best = dd; goal = [x, y]; } }
      if (!goal) return null; face = dirTo(goal, at);
    } else { const m = t.match(/^(-?\d+),(-?\d+)$/); goal = m ? [+m[1], +m[2]] : marker(t); }
    if (!goal || !inMap(goal[0], goal[1])) return null;
    let k = goal[1] * w + goal[0];
    if (goal[0] === from[0] && goal[1] === from[1]) return { dirs: [], end: from, face };
    if (F.dist[k] < 0 || F.occ[k]) { // unreachable (or someone stands there): get as close as possible
      let bk = -1, bd = 1e9; const s = from[1] * w + from[0];
      for (let i = 0; i < F.dist.length; i++) { if (F.dist[i] < 0 || (F.occ[i] && i !== s) || (i !== s && X.solidAt(i % w, (i / w) | 0))) continue; const md = Math.abs((i % w) - goal[0]) + Math.abs(((i / w) | 0) - goal[1]); if (md < bd || (md === bd && F.dist[i] < F.dist[bk])) { bd = md; bk = i; } }
      if (bk < 0) return null; k = bk;
    }
    const dirs = trace(F, from, k); if (!dirs) return null;
    return { dirs, end: [k % w, (k / w) | 0], face };
  }

  // ---- walking: one tile at a time through the engine's own movement; speed is enforced per frame in the tick hook
  async function walk(o, dirs, speed) {
    const g0 = gen, sp = speed === "run" ? 2 : speed === "slow" ? 0.5 : 1;
    const e = sp !== 1 ? { obj: o, sp, key: -1 } : null; if (e) speeders.add(e);
    standUp(o);
    try {
      for (const d of dirs) {
        if (gen !== g0) return;
        const [dx, dy] = DXY[d];
        if (isPlayer(o)) {
          X.S.dir = d; o.tx = X.S.x + dx; o.ty = X.S.y + dy; o.scripted = true; o.moving = true;
          while (o.moving && gen === g0) await X.wait(1);
          o.scripted = false;
        } else {
          if (X.npcs.indexOf(o) < 0) return;
          o.dir = d; o.tx = o.x + dx; o.ty = o.y + dy; o.moving = true;
          while (o.moving && gen === g0) { if (X.npcs.indexOf(o) < 0) return; if (!X.npcVisible(o)) { place(o, o.tx, o.ty); break; } await X.wait(1); }
        }
      }
    } finally { if (e) speeders.delete(e); }
  }
  function standUp(o) { // walking always stands: a posed actor gets up (gestures such as carry stay)
    const k = isPlayer(o) ? "player" : o.def ? o.def.id : o.id, s = A.get(k);
    if (s && s.pose && s.pose !== "stand" && s.pose !== "back") s.pose = "stand";
    else if (!s && o.def && (o.def.pose || artOf(o.def).pose)) st(k).pose = "stand";
  }
  async function moveTo(k, to, o, waitIt) {
    const ob = obj(k); if (!ob) return;
    const p = plan(ob, to); if (!p) return;
    const fin = () => setDir(ob, o.face || p.face || null);
    if (X.AUTO) { standUp(ob); place(ob, p.end[0], p.end[1]); fin(); return; }
    const run = walk(ob, p.dirs, o.speed).then(fin);
    if (waitIt) await run;
  }

  // ---- what an NPC def looks like by itself: its pose/gesture, its schedule entry's, or its idle's (cached per def)
  const artCache = new WeakMap(), NOART = { pose: null, gesture: null, nx: 0, ny: 0 };
  function artOf(d) {
    let a = artCache.get(d); if (a) return a;
    const e = d._sched || {}, idle = IDLE_ART[String(d.idle || e.idle || "").split(":")[0]] || {}, nu = d.nudge || e.nudge;
    let pose = d.pose || e.pose || idle.pose || null, gesture = d.gesture || e.gesture || idle.gesture || null;
    if (pose === "sleep") { pose = "lie"; gesture = gesture || "sleep"; }
    a = pose || gesture || nu ? { pose, gesture, nx: (nu && nu[0]) | 0, ny: (nu && nu[1]) | 0 } : NOART; artCache.set(d, a); return a;
  }
  STG.artOf = artOf;
  function phaseOf(a, id) { if (a._stPh == null) { let h = 2166136261; const s = String(id || ""); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); a._stPh = (h >>> 0) % 144; } return a._stPh; }

  // ---- the sprite hook: poses, gestures, breath, vehicles. Canvases come from GFX's caches; the last one is kept per actor.
  G.on("sprite", (X_, q) => {
    X = X_; const a = q.actor; if (!GF.poseCanvas) return null;
    if (q.kind === "npc" && a.def._veh && GF.carSprite) { const r = a._stR || (a._stR = { canvas: null, dx: 0, dy: 9 }); r.canvas = GF.carSprite(q.dir || "down"); return r; }
    const key = q.kind === "player" ? "player" : q.kind === "follower" ? a.id : a.def.id;
    const s = A.size ? A.get(key) : null;
    let pose = s && s.pose, gest = s && s.gesture, nx = s ? s.nx : 0, ny = s ? s.ny : 0;
    if (q.kind === "npc") {
      const d = artOf(a.def);
      if (!pose) pose = d.pose; if (!gest) gest = d.gesture; if (!s) { nx = d.nx; ny = d.ny; }
      if (a.asleep && !gest) gest = "sleep";
    }
    if (pose === "sleep") { pose = "lie"; gest = gest || "sleep"; }
    const moving = !!a.moving;
    if (moving) { nx = 0; ny = 0; if (pose !== "back") pose = null; }
    if (pose === "stand") pose = null;
    const breath = !moving && q.kind === "npc" && ((X.frame + phaseOf(a, key)) % 144) >= 96;
    if (!pose && !gest) {
      if (q.kind !== "npc" || moving) return null;
      return breath ? GF.breathCanvas(q.look, q.dir) : null; // a plain standing NPC breathes; otherwise the stock frame
    }
    const wf = moving ? q.frame & 3 : 0, gf = gest && GF.GESTURE_FRAMES && GF.GESTURE_FRAMES[gest.split(":")[0]] ? GF.gestureFrame(gest, X.frame) : 0;
    let c = a._stC;
    if (!c || a._stL !== q.look || a._stD !== q.dir || a._stP !== pose || a._stG !== gest || a._stW !== wf || a._stF !== gf || a._stB !== breath) {
      c = a._stC = GF.poseCanvas(q.look, q.dir, pose || "stand", gest || null, wf, gf, breath);
      a._stL = q.look; a._stD = q.dir; a._stP = pose; a._stG = gest; a._stW = wf; a._stF = gf; a._stB = breath;
    }
    const r = a._stR || (a._stR = { canvas: null, dx: 0, dy: 0 });
    r.canvas = c; r.dx = (c.ox | 0) + nx; r.dy = (c.oy | 0) + ny; return r;
  });

  // ---- props: scene props and the map's flag-gated dressing, y-sorted with the sprites; night glow per X1's recipe
  function propEntry(x, y, t, o) {
    o = o || {}; const p = { x, y, t, persist: !!o.persist, lit: o.lit, light: o.light || null, dx: (o.nudge && o.nudge[0]) | 0, dy: (o.nudge && o.nudge[1]) | 0, cond: o.cond, vis: true, spr: null };
    p.spr = { y: y * TS - 0.5, draw: () => drawProp(p) }; return p;
  }
  function litNow(p) { if (p.lit === false) return false; if (p.lit === true) return true; if (p.light) return lightOn(p.light) && nightNow; return nightNow; }
  function drawProp(p) {
    const f = GF.propFrame(p.t, X.frame, litNow(p)), c = GF.propCanvas(p.t, f); if (!c) return;
    X.g.drawImage(c, p.x * TS - curOx + (c.ox | 0) + p.dx, p.y * TS - curOy + (c.oy | 0) + p.dy);
  }
  function masked(x, y) { for (const s of sceneProps) if (s.t === null && s.x === x && s.y === y) return true; return false; }
  const onScr = (x, y, m) => { const sx = x * TS - curOx, sy = y * TS - curOy; return sx > -m && sy > -m && sx < X.W + m && sy < X.H + m; };
  G.on("draw:sprites", (X_, spr, ox, oy) => {
    X = X_; curOx = ox; curOy = oy;
    if (!GF.propCanvas) return;
    for (const p of mapProps) if (p.vis && onScr(p.x, p.y, 24) && !masked(p.x, p.y)) spr.push(p.spr);
    for (const p of sceneProps) if (p.t && onScr(p.x, p.y, 24)) spr.push(p.spr);
  });
  function glowProp(p, lighter) {
    if (!p.t || !GF.PROPS[p.t] || !GF.PROPS[p.t].glow || !litNow(p) || !onScr(p.x, p.y, 48)) return;
    const f = GF.propFrame(p.t, X.frame, true), sx = p.x * TS - curOx + p.dx, sy = p.y * TS - curOy + p.dy;
    const c = lighter ? GF.propGlow(p.t, f) : GF.propLit(p.t, f); if (c) X.g.drawImage(c, sx + (c.ox | 0), sy + (c.oy | 0));
  }

  // ---- lights: a warm pool at night (dusk: dimmer). Map lights: G.maps[id].lights = [{ id, x, y, r, color, cond }]
  function lightOn(id) {
    const ov = lightOv.get(id); if (ov) return ov.on;
    for (const l of sceneLights) if (l.id === id) return l.on;
    for (const l of mapLights) if (l.id === id) return l.vis;
    return false;
  }
  function lightCanvas(l) { return l.cv || (l.cv = GF.glow(l.r, l.color, 0.3)); } // a soft pool on the ground; the lamp itself is a prop
  G.on("draw:light", (X_, ox, oy, tod) => {
    X = X_; curOx = ox; curOy = oy;
    // the engine's own grade decides: night/dusk outdoors, dark maps, or a scene tinted night (lit props read this next frame)
    nightNow = tod === "night" || tod === "dusk" || (X.S && (X.S.tint === "night" || X.S.tint === "dusk"));
    const g = X.g, dim = tod === "dusk" ? 0.55 : 1;
    if (!nightNow || (!mapProps.length && !sceneProps.length && !mapLights.length && !sceneLights.length)) return;
    g.globalCompositeOperation = "lighter"; g.globalAlpha = dim;
    for (const l of mapLights) if ((lightOv.has(l.id) ? lightOv.get(l.id).on : l.vis) && onScr(l.x, l.y, l.r + 16)) { const c = lightCanvas(l); g.drawImage(c, Math.round(l.x * TS + 8 - ox - l.r), Math.round(l.y * TS + 6 - oy - l.r)); }
    for (const l of sceneLights) if (l.on && onScr(l.x, l.y, l.r + 16)) { const c = lightCanvas(l); g.drawImage(c, Math.round(l.x * TS + 8 - ox - l.r), Math.round(l.y * TS + 6 - oy - l.r)); }
    if (GF.propGlow) { for (const p of mapProps) if (p.vis && !masked(p.x, p.y)) glowProp(p, true); for (const p of sceneProps) glowProp(p, true); }
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    if (GF.propLit) { for (const p of mapProps) if (p.vis && !masked(p.x, p.y)) glowProp(p, false); for (const p of sceneProps) glowProp(p, false); }
  });

  // ---- bubbles (icons held over a head, thought clouds) and the letterbox
  function drawHeld(b, ox, oy) {
    const p = X.actorPos(b.who === "player" ? "player" : b.who); if (!p) return;
    const g = X.g, a = Math.min(1, b.t / 8, (b.max - b.t + 1) / 5); g.globalAlpha = a;
    const cx = Math.round(p.px - ox) + 8, head = Math.round(p.py - oy) - 13, rise = Math.max(0, 6 - (b.max - b.t)) | 0;
    if (b.kind) {
      const em = GF.emote(b.kind), bx = cx - 6, by = head - 16 + rise;
      if (!b.think) g.drawImage(em, bx - 1, by);
      else { g.drawImage(em, 0, 0, 14, 11, bx - 1, by - 3, 14, 11); X.P(bx + 2, by + 9, 3, 2, "#1a1c2c"); X.P(bx + 3, by + 9, 1, 1, "#fff"); X.P(bx + 1, by + 12, 2, 2, "#1a1c2c"); }
    } else {
      const top = Math.round(LETTER * bars) + 2, w = b.w, h = b.lines.length * 10 + 7, x = Math.max(2, Math.min(X.W - w - 2, cx - Math.round(w / 2)));
      let y = head - h - 9 + rise; const below = y < top; if (below) y = Math.round(p.py - oy) + 22; // no room above (screen edge, bars): hang it under them
      // a cloud: rounded box with scalloped top/bottom edges and two trailing puffs
      X.P(x + 2, y, w - 4, h, "#1a1c2c"); X.P(x, y + 2, w, h - 4, "#1a1c2c"); X.P(x + 1, y + 1, w - 2, h - 2, "#1a1c2c");
      X.P(x + 2, y + 1, w - 4, h - 2, "#ffffff"); X.P(x + 1, y + 2, w - 2, h - 4, "#ffffff");
      for (let sx = x + 6; sx < x + w - 6; sx += 8) { X.P(sx, y - 1, 4, 1, "#1a1c2c"); X.P(sx, y, 4, 1, "#ffffff"); X.P(sx, y + h, 4, 1, "#1a1c2c"); X.P(sx, y + h - 1, 4, 1, "#ffffff"); }
      const tx = Math.max(x + 4, Math.min(x + w - 8, cx - 4));
      if (below) { X.P(tx, y - 5, 4, 3, "#1a1c2c"); X.P(tx + 1, y - 4, 2, 1, "#ffffff"); X.P(tx - 2, y - 9, 2, 2, "#1a1c2c"); }
      else { X.P(tx, y + h + 2, 4, 3, "#1a1c2c"); X.P(tx + 1, y + h + 3, 2, 1, "#ffffff"); X.P(tx + 3, y + h + 6, 2, 2, "#1a1c2c"); }
      b.lines.forEach((l, i) => X.text(l, x + 5, y + 4 + i * 10, "#1a1c2c", false));
    }
    g.globalAlpha = 1;
  }
  G.on("draw:over", (X_, ox, oy) => { X = X_; for (const b of held) drawHeld(b, ox, oy); });
  G.on("draw:hud", (X_) => {
    X = X_; if (bars <= 0) return;
    const h = Math.round(LETTER * bars); X.P(0, 0, X.W, h, "#000"); X.P(0, X.H - h, X.W, h, "#000");
  });

  // ---- camera: hold / glide to a tile / follow an actor / glide back to the player (owns cam.x,y after the engine's update)
  function camClamp(x, y) {
    const M = X.M, mw = M.tiles[0].length * TS, mh = M.tiles.length * TS, W = X.W, H = X.H;
    return [mw <= W ? -(W - mw) / 2 : Math.max(0, Math.min(mw - W, x)), mh <= H ? -(H - mh) / 2 : Math.max(0, Math.min(mh - H, y))];
  }
  function camTarget() {
    if (cam.mode === "hold") return [cam.cx, cam.cy];
    if (cam.mode === "pt") return camClamp(cam.x * TS + 8 - X.W / 2, cam.y * TS + 8 - X.H / 2);
    if (cam.mode === "actor") { const p = X.actorPos(cam.key); if (p) return camClamp(p.px + 8 - X.W / 2, p.py + 8 - X.H / 2); return [cam.cx, cam.cy]; }
    return camClamp(X.player.px + 8 - X.W / 2, X.player.py + 8 - X.H / 2); // release
  }
  function camTick() {
    const [tx, ty] = camTarget();
    cam.cx += (tx - cam.cx) * cam.k; cam.cy += (ty - cam.cy) * cam.k;
    if (Math.abs(tx - cam.cx) < 0.6) cam.cx = tx; if (Math.abs(ty - cam.cy) < 0.6) cam.cy = ty;
    X.cam.x = cam.cx; X.cam.y = cam.cy;
    if (cam.mode === "release" && cam.cx === tx && cam.cy === ty) cam = null;
  }
  const camSettled = () => { if (!cam) return true; const [tx, ty] = camTarget(); return cam.cx === tx && cam.cy === ty; };

  // ---- per frame
  function speedTick() {
    for (const e of speeders) {
      const o = e.obj; if (!o.moving) { e.key = -1; continue; }
      const key = o.tx * 65536 + o.ty;
      if (e.key !== key) { // a new step: remember where it started and where it goes
        const tx = o.tx * TS, ty = o.ty * TS; e.key = key; e.sx = Math.sign(tx - o.px); e.sy = Math.sign(ty - o.py);
        e.ox = tx - e.sx * TS; e.oy = ty - e.sy * TS; e.prog = 0;
      }
      e.prog = Math.min(TS, e.prog + e.sp); const p = Math.floor(e.prog);
      o.px = e.ox + e.sx * p; o.py = e.oy + e.sy * p; // the engine sees arrival (px === tx*TS) on its next update
    }
  }
  function refreshConds() {
    for (const p of mapProps) p.vis = !p.cond || X.cond(p.cond);
    for (const l of mapLights) l.vis = !l.cond || X.cond(l.cond);
  }
  function ageState(s, k) {
    if (s.gesture && s.gUntil && X.frame >= s.gUntil) { s.gesture = null; s.gUntil = 0; }
    if (s.pose && s.pose !== "stand" && !X.busy) { const o = obj(k); if (o && o.moving) s.pose = null; } // a persistent pose ends when they walk off
  }
  function endScene() { // nothing is running any more: drop everything that wasn't asked to persist
    dirty = false;
    for (const [k, s] of A) { if (!s.pp) s.pose = null; if (!s.gp) { s.gesture = null; s.gUntil = 0; } if (!s.pose && !s.gesture) A.delete(k); } // what persists waits for the map change
    for (const [id, r] of spawnedRt) if (!r.persist) { X.removeNpc(r.n); spawnedRt.delete(id); }
    sceneProps = sceneProps.filter((p) => p.persist); sceneLights = sceneLights.filter((l) => l.persist);
    for (const [id, o] of lightOv) if (!o.persist) lightOv.delete(id);
    if (!barsPersist) barsTo = 0;
    if (cam && !cam.persist) cam.mode = "release";
    held.length = 0; speeders.clear();
  }
  G.on("tick", (X_) => {
    X = X_;
    if (speeders.size) speedTick();
    for (let i = held.length - 1; i >= 0; i--) if (--held[i].t <= 0) held.splice(i, 1);
    if (A.size) A.forEach(ageState);
    if (bars !== barsTo) { bars += Math.sign(barsTo - bars) / 16; if (Math.abs(bars - barsTo) < 0.04) bars = barsTo; }
    if (cam && X.M) camTick();
    if (++condT % 30 === 0) refreshConds();
    if (dirty && !X.busy) endScene();
  });
  G.on("mapLoad", (X_, id, m) => {
    X = X_; gen++;
    A.clear(); spawnedRt.clear(); sceneProps = []; sceneLights = []; lightOv.clear(); held.length = 0; speeders.clear(); cam = null; dirty = false;
    if (!X.busy) { bars = 0; barsTo = 0; barsPersist = false; }
    mapProps = (m.props || []).filter((p) => p && (p.t || p.prop)).map((p) => propEntry(p.x, p.y, p.t || p.prop, p));
    mapLights = (m.lights || []).filter((l) => l && l.id).map((l) => ({ id: l.id, x: l.x, y: l.y, r: l.r || 40, color: l.color || "#ffb45a", cond: l.cond, vis: true, cv: null }));
    refreshConds();
  });

  // ------------------------------------------------------------------ commands
  const C = G.cmd, O = (o) => (isObj(o) ? o : {});
  async function hold(n) { for (let i = 0; i < n; i++) { if (X.hit("a")) break; await X.wait(1); } }

  C.pose = async (args, X_) => {
    X = X_; const [id, pose] = args, o = O(args[2]), k = keyOf(id), ob = obj(k);
    const s = st(k); s.pose = pose || "stand"; s.pp = !!o.persist; s.nx = (o.nudge && o.nudge[0]) | 0; s.ny = (o.nudge && o.nudge[1]) | 0;
    if (ob && o.at != null) { const p = posOf(o.at); if (p && inMap(p[0], p[1])) place(ob, p[0], p[1]); }
    if (ob && o.face) setDir(ob, o.face);
  };
  C.gesture = async (args, X_) => {
    X = X_; const [id, gest] = args, o = O(args[2]), k = keyOf(id), s = st(k);
    if (!gest || gest === "none") { s.gesture = null; s.gUntil = 0; return; }
    const base = gest.split(":")[0];
    if (!GF.poseCanvas) { X.emote(k === "player" ? "player" : id, FALLBACK[base] || "!"); if (!X.AUTO) await X.wait(40); return; }
    const once = ONESHOT[base], n = o.hold === true || o.persist ? 0 : typeof o.hold === "number" ? Math.max(1, Math.round(o.hold / 16.7)) : once || 0; // hold in ms, like ["wait"]
    s.gesture = gest; s.gp = !!o.persist; s.gUntil = n ? X.frame + n : 0;
    if (X.AUTO) { if (n) { s.gesture = null; s.gUntil = 0; } return; }
    if (n && o.wait !== false && (once || o.wait)) { await hold(n); if (s.gUntil) { s.gesture = null; s.gUntil = 0; } }
  };
  C.face = async (args, X_, cmd) => {
    X = X_; const [id, to] = args, ob = obj(keyOf(id)); if (!ob) return;
    if (DXY[to]) return setDir(ob, to);
    const other = obj(keyOf(to)); if (other && other !== ob) setDir(ob, dirTo(tileOf(ob), tileOf(other)));
  };
  C.move = async (args, X_, cmd) => {
    X = X_; const [id, path] = args, o = O(args[2]), k = keyOf(id), waitIt = o.wait !== false;
    if (typeof path === "string" && /^to:/.test(path)) return moveTo(k, path, o, waitIt);
    const ob = obj(k);
    if (!ob || (!o.speed && !o.face)) { if (ob && !X.AUTO) standUp(ob); return X.builtin(["move", id, path, { wait: waitIt }]); }
    // a U/D/L/R path with a speed or a final facing: walk it here
    if (X.AUTO) return; // the stock move doesn't move anyone in AUTO either
    const dirs = []; for (const ch of String(path).toUpperCase()) { const d = { U: "up", D: "down", L: "left", R: "right" }[ch]; if (d) dirs.push(d); }
    const run = walk(ob, dirs, o.speed).then(() => setDir(ob, o.face || null)); if (waitIt) await run;
  };
  C.together = async (args, X_) => {
    X = X_; const ids = args[0] || [], to = args[1], o = O(args[2]);
    const obs = ids.map((id) => obj(keyOf(id))).filter(Boolean); if (!obs.length) return;
    const lead = obs[0], lp = plan(lead, to); if (!lp) return;
    const start = tileOf(lead), trail = [start]; for (const d of lp.dirs) { const t = trail[trail.length - 1]; trail.push([t[0] + DXY[d][0], t[1] + DXY[d][1]]); }
    const plans = [{ ob: lead, dirs: lp.dirs, end: lp.end }];
    obs.slice(1).forEach((ob, i) => {
      const at = tileOf(ob), n = i + 1;
      // side by side: a companion right beside the leader walks the same steps in its own lane if every tile of it is free
      if (!o.line && Math.abs(at[0] - start[0]) + Math.abs(at[1] - start[1]) === 1 && lp.dirs.length) {
        let x = at[0], y = at[1], ok = true;
        for (const d of lp.dirs) { x += DXY[d][0]; y += DXY[d][1]; if (!inMap(x, y) || X.solidAt(x, y) || (X.npcAt(x, y) && X.npcAt(x, y) !== ob) || trail.some((t) => t[0] === x && t[1] === y)) { ok = false; break; } }
        if (ok) { plans.push({ ob, dirs: lp.dirs.slice(), end: [x, y] }); return; }
      }
      // in line: follow the leader's trail, stopping n tiles behind
      const stop = Math.max(0, trail.length - 1 - n), F = flood(ob, at), w = F.w, s0 = trail[0];
      let dirs = s0[0] === at[0] && s0[1] === at[1] ? [] : trace(F, at, s0[1] * w + s0[0]) || [];
      for (let j = 0; j < stop; j++) dirs.push(lp.dirs[j]);
      if (dirs.length && stop === 0) dirs = dirs.slice(0, Math.max(0, dirs.length - (n - (trail.length - 1)))); // short walks: don't pile onto the start
      let ex = at[0], ey = at[1]; for (const d of dirs) { ex += DXY[d][0]; ey += DXY[d][1]; }
      plans.push({ ob, dirs, end: [ex, ey] });
    });
    const lastDir = lp.dirs[lp.dirs.length - 1], face = o.face || lp.face || lastDir;
    if (X.AUTO) { for (const p of plans) { standUp(p.ob); place(p.ob, p.end[0], p.end[1]); setDir(p.ob, face); } return; }
    const runs = plans.map((p) => walk(p.ob, p.dirs, o.speed).then(() => setDir(p.ob, face)));
    if (o.wait !== false) await Promise.all(runs);
  };
  C.spawn = async (args, X_) => {
    X = X_; const id = args[0], look = args[1]; let p, dir, o;
    if (typeof args[2] === "string") { p = posOf(args[2]); dir = args[3]; o = O(args[4]); } else { p = [args[2], args[3]]; dir = args[4]; o = O(args[5]); }
    if (!p || !inMap(p[0], p[1])) return;
    const prev = spawnedRt.get(id);
    if (prev && X.npcs.includes(prev.n)) { place(prev.n, p[0], p[1]); if (dir) prev.n.dir = dir; prev.persist = !!o.persist; }
    else {
      const veh = VEHICLES.includes(look);
      const n = X.addNpc({ id, look: veh ? "man1" : look, x: p[0], y: p[1], dir: dir || "down", talk: o.talk, _stage: 1, _veh: veh ? 1 : 0 });
      n.dir = dir || "down"; n.brain = null; n.opx = n.px; n.opy = n.py;
      spawnedRt.set(id, { n, persist: !!o.persist }); dirty = true;
    }
    if (o.pose || o.gesture) { const s = st(id); if (o.pose) { s.pose = o.pose; s.pp = !!o.persist; } if (o.gesture) { s.gesture = o.gesture; s.gp = !!o.persist; s.gUntil = 0; } }
  };
  C.despawn = async (args, X_) => {
    X = X_; const r = spawnedRt.get(args[0]); if (!r) return;
    X.removeNpc(r.n); spawnedRt.delete(args[0]); A.delete(args[0]);
  };
  C.prop = async (args, X_) => {
    X = X_; let x, y, i;
    if (typeof args[0] === "string") { const p = posOf(args[0]); if (!p) return; [x, y] = p; i = 1; } else { x = args[0]; y = args[1]; i = 2; }
    const t = args[i], o = O(args[i + 1]);
    if (t === null || t === undefined) { sceneProps = sceneProps.filter((p) => !(p.x === x && p.y === y)); sceneProps.push(propEntry(x, y, null, o)); }
    else { sceneProps = sceneProps.filter((p) => !(p.x === x && p.y === y && (p.t === t || p.t === null))); sceneProps.push(propEntry(x, y, t, o)); }
    dirty = true;
  };
  C.light = async (args, X_) => {
    X = X_; const [id, state] = args, o = O(args[2]), on = state === "on";
    const sl = sceneLights.find((l) => l.id === id);
    if (o.at != null && !mapLights.some((l) => l.id === id)) {
      const p = posOf(o.at); if (!p) return;
      if (sl) Object.assign(sl, { x: p[0], y: p[1], on, persist: !!o.persist, r: o.r || sl.r, color: o.color || sl.color, cv: null });
      else sceneLights.push({ id, x: p[0], y: p[1], r: o.r || 40, color: o.color || "#ffb45a", on, persist: !!o.persist, cv: null });
    } else if (sl) { sl.on = on; sl.persist = sl.persist || !!o.persist; }
    else if (mapLights.some((l) => l.id === id)) lightOv.set(id, { on, persist: !!o.persist });
    dirty = true;
  };
  const e1Cmd = C.bubble;
  C.bubble = async (args, X_, cmd) => {
    X = X_; const [id, text] = args, o = O(args[2]);
    const icon = typeof text === "string" && text[0] === "@";
    if (!icon && !o.think) return e1Cmd ? e1Cmd(args, X_, cmd) : undefined;
    if (X.AUTO) return;
    const who = keyOf(id);
    for (let i = held.length - 1; i >= 0; i--) if (held[i].who === who) held.splice(i, 1);
    let b;
    if (icon) { const t = o.hold ? Math.max(1, Math.round(o.hold / 16.7)) : 90; b = { who, kind: text.slice(1), lines: null, w: 0, t, max: t, think: !!o.think }; }
    else {
      const s = X.life ? X.life.fmt(text, X.S, X) : text, lines = X.wrap(s, 16).flat().slice(0, 4), t = o.hold ? Math.max(1, Math.round(o.hold / 16.7)) : 110 + String(s).length * 4;
      b = { who, kind: null, lines, w: Math.max(...lines.map((l) => l.length)) * 8 + 12, t, max: t, think: true };
    }
    held.push(b); dirty = true;
    if (o.wait === false) return;
    while (held.includes(b)) { if (X.hit("a") || X.hit("b")) b.t = Math.min(b.t, 8); await X.wait(1); }
  };
  C.bars = async (args, X_) => {
    X = X_; const on = !!args[0], o = O(args[1]); barsTo = on ? 1 : 0; barsPersist = on && !!o.persist; dirty = true;
    if (X.AUTO) { bars = barsTo; return; }
    if (o.wait !== false) while (bars !== barsTo) await X.wait(1);
  };
  C.camera = async (args, X_) => {
    X = X_; const t = args[0]; let o = args[1];
    if (typeof t === "number") o = args[2]; o = O(o);
    if (t === "player" || t === "release") { if (cam) { cam.mode = "release"; cam.persist = false; if (o.speed) cam.k = o.speed; } }
    else {
      const c = cam || { cx: X.cam.x, cy: X.cam.y };
      cam = Object.assign(c, { k: o.speed || 0.1, persist: !!o.persist, key: null });
      if (t === "hold") { cam.mode = "hold"; cam.cx = X.cam.x; cam.cy = X.cam.y; }
      else if (typeof t === "number") { cam.mode = "pt"; cam.x = t; cam.y = args[1]; }
      else { const m = marker(t); if (m) { cam.mode = "pt"; cam.x = m[0]; cam.y = m[1]; } else { cam.mode = "actor"; cam.key = keyOf(t); } }
      dirty = true;
    }
    if (X.AUTO) { if (cam) { const [tx, ty] = camTarget(); cam.cx = tx; cam.cy = ty; if (cam.mode === "release") cam = null; } return; }
    if (o.wait !== false) for (let i = 0; i < 120 && !camSettled(); i++) await X.wait(1);
  };

  // for tests and the console: ORION.api.G.stage.debug()
  STG.debug = () => ({ actors: [...A.entries()], spawned: [...spawnedRt.keys()], props: sceneProps.map((p) => [p.x, p.y, p.t]), mapProps: mapProps.length, lights: sceneLights.map((l) => [l.id, l.on]).concat(mapLights.map((l) => [l.id, lightOn(l.id)])), bars, cam: cam && cam.mode, night: nightNow });
})(window.GAME);

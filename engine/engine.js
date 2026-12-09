// ORION Retro — runtime: field, scripts, dialogue, menus, battles, title, ending.
(function () {
  "use strict";
  const G = window.GAME, GF = window.GFX, AU = window.AUDIO;
  // ---- v3 registries (SPEC-V3.md). Engine files loaded after this one plug in here and never edit engine.js.
  // G.cmd[name] = async (args, X, cmd)   G.conds[name] = (arg, S, X)   G.condNum[name] = (S, X)   G.condWords[w] = (S, X)
  // G.condTerms = [{re, test(m,S,X)}]     G.tileDrawers[tileName] = (X, t)   G.on(hookName, fn(X, ...args))
  G.hooks = G.hooks || {};
  if (!G.on) G.on = function (name, fn) { (G.hooks[name] = G.hooks[name] || []).push(fn); return fn; };
  for (const k of ["cmd", "cmdSpec", "cmdSim", "conds", "condCheck", "condNum", "condWords", "tileDrawers", "people", "barks", "talks"]) G[k] = G[k] || {};
  G.condTerms = G.condTerms || [];
  let X = null; // the plugin API object, built once everything below exists
  const hookErr = {};
  function fire(name, ...args) { const hs = G.hooks[name]; if (!hs || !hs.length || !X) return; for (const fn of hs) { try { fn(X, ...args); } catch (e) { if (!hookErr[name]) { hookErr[name] = 1; console.error("hook " + name, e); } } } }
  function collect(name, ...args) { const out = [], hs = G.hooks[name]; if (!hs || !X) return out; for (const fn of hs) { try { const r = fn(X, ...args); if (r != null) out.push(r); } catch (e) { if (!hookErr[name]) { hookErr[name] = 1; console.error("hook " + name, e); } } } return out; }
  function filter(name, v, ...args) { const hs = G.hooks[name]; if (!hs || !X) return v; for (const fn of hs) { try { const r = fn(X, v, ...args); if (r !== undefined) v = r; } catch (e) { if (!hookErr[name]) { hookErr[name] = 1; console.error("hook " + name, e); } } } return v; }
  const LIFE = () => G.life;
  let W = 256; const H = 224, TS = 16;
  const cv = document.getElementById("screen"); let g = cv.getContext("2d");
  cv.width = W; cv.height = H; g.imageSmoothingEnabled = false;
  // Look: Modern (default when WebGL is there) draws the world (field, battle scene) at game resolution into wcv and hands
  // it to engine/post.js for light, bloom, grade and depth; menus, dialogue and text go on the screen canvas above it at
  // full resolution in Inter. Classic draws everything on the screen canvas as before. gUI is always the screen canvas.
  let gUI = g, KS = 1, worldOn = false, shx = 0, shy = 0;
  const wcv = document.createElement("canvas"); let wg = wcv.getContext("2d");
  const MODERN = () => SET.look !== "classic" && !!(window.POST && POST.ok);
  const FONT = '8px "Press Start 2P", monospace';
  const MFONT = (size) => (size >= 12 ? `800 ${Math.round(size * 1.05)}px Montserrat, sans-serif` : `600 ${size === 8 ? 9.5 : size * 1.15}px Inter, sans-serif`);
  const SAVE_KEY = "orion_retro_save_v1";
  const SLOT = (n) => "orion_retro_slot_" + n, AUTO_KEY = "orion_retro_auto", SET_KEY = "orion_retro_settings";
  const SET = Object.assign({ text: 2, music: 7, sfx: 8, amb: 7, battle: 2, alwaysRun: false, night: false, follow: true, look: "modern", relaxed: false }, (() => { try { return JSON.parse(localStorage.getItem(SET_KEY) || "{}"); } catch (e) { return {}; } })());
  function saveSettings() { try { localStorage.setItem(SET_KEY, JSON.stringify(SET)); } catch (e) {} if (AU.setVolumes) AU.setVolumes(SET.music / 10, SET.sfx / 10, (SET.amb == null ? 7 : SET.amb) / 10); }
  const qs = new URLSearchParams(location.search);
  const AUTO = qs.has("auto");
  const NOFIGHT = qs.has("nofight") && qs.get("nofight") !== "0", AUDIODBG = qs.has("audiodebug");

  // ------------------------------------------------------------------ sizing
  // The game is always 224 game-pixels tall. Its width follows the window (8:7 up to ultrawide), so full screen
  // is full screen, not a box with bars. The canvas is drawn at the display's real pixel density, a whole number of
  // device pixels per game pixel, so pixel art and the pixel font stay sharp on scaled (125%/150%) Windows displays.
  function resize() {
    const touch = document.body.classList.contains("touch");
    // a touch screen held sideways: full height, side gutters for the thumbs (engine/touch.js draws the controls)
    const land = touch && window.innerWidth > window.innerHeight; document.body.classList.toggle("land", land);
    const gut = land ? Math.min(150, Math.max(110, window.innerWidth * 0.14)) : 0;
    const dpr = window.devicePixelRatio || 1;
    const availH = Math.max(100, window.innerHeight - (touch && !land ? 170 : 0)) * dpr, availW = Math.max(100, window.innerWidth - 2 * gut) * dpr;
    // s = device pixels per game pixel needed to fill the height (or the width on very narrow windows)
    let s = Math.min(availH / H, availW / 256);
    W = Math.max(256, Math.min(448, Math.floor(availW / s / 2) * 2));
    // draw at a whole-number scale k (no tile seams, crisp text), then let CSS scale that to exactly s
    const k = Math.max(1, Math.ceil(s - 0.05));
    cv.width = W * k; cv.height = H * k;
    cv.style.width = (W * s) / dpr + "px"; cv.style.height = (H * s) / dpr + "px";
    g = cv.getContext("2d"); g.setTransform(k, 0, 0, k, 0, 0); g.imageSmoothingEnabled = false;
    gUI = g; KS = k; wcv.width = W; wcv.height = H; wg = wcv.getContext("2d"); wg.imageSmoothingEnabled = false;
    lookChanged();
    const help = document.getElementById("help"); if (help) help.style.display = window.innerHeight - (H * s) / dpr > 24 ? "" : "none";
  }
  // the WebGL canvas sits exactly under the screen canvas; Classic hides it and the screen canvas paints its own black
  function lookChanged() {
    if (!window.POST) return;
    if (!POST.ok && !POST.tried) { POST.tried = true; POST.init(cv); }
    const on = MODERN(); cv.style.background = on ? "transparent" : "#000";
    if (on) { const r = cv.getBoundingClientRect(); POST.size(W, H, KS, r.width, r.height, r.left, r.top); } else POST.hide();
  }
  // world pass: in Modern the field and the battle scene draw into wcv at game resolution (screen shake included)
  function worldBegin() {
    if (!MODERN() || g !== gUI) return false;
    g = wg; wg.setTransform(1, 0, 0, 1, shx, shy); wg.globalAlpha = 1; wg.globalCompositeOperation = "source-over"; wg.imageSmoothingEnabled = false;
    return true;
  }
  function worldEnd(on, p) { if (!on) return; g = gUI; worldOn = true; POST.render(wcv, p); }
  // what stands tall in the field (buildings, trees, lamps, rocks, cars), white on black, for the sun's shadows
  const mcv = document.createElement("canvas"), TALL_MASK = { roof: 1, wall: 1, window: 1, door: 1, tree: 2, forest: 2, lamp: 3, mountain: 1, car: 4, fence: 5 };
  function shadowMask(ox, oy, x0, y0, cols, rows) {
    if (mcv.width !== W || mcv.height !== H) { mcv.width = W; mcv.height = H; }
    const m = mcv.getContext("2d"); m.setTransform(1, 0, 0, 1, shx, shy); m.fillStyle = "#000"; m.fillRect(-4, -4, W + 8, H + 8); m.fillStyle = "#fff";
    for (let ty = y0; ty <= y0 + rows; ty++) for (let tx = Math.max(0, x0); tx < x0 + cols; tx++) {
      const c = tileAt(tx, ty), t = c != null && G.tiles[c]; if (!t) continue; const k = TALL_MASK[t[0]]; if (!k) continue;
      const sx = tx * TS - ox, sy = ty * TS - oy;
      if (k === 1) m.fillRect(sx, sy, TS, TS);
      else if (k === 2) { m.beginPath(); m.ellipse(sx + 8, sy + 6, 7, 6, 0, 0, Math.PI * 2); m.fill(); m.fillRect(sx + 6, sy + 8, 4, 6); }
      else if (k === 3) m.fillRect(sx + 7, sy - 6, 2, 20);
      else if (k === 4) m.fillRect(sx + 1, sy + 4, 14, 10);
      else m.fillRect(sx, sy + 9, TS, 3);
    }
    return mcv;
  }
  // draw on the screen canvas whatever pass is running (text, windows and cursors are always UI)
  function onUI(fn) { if (g === gUI) return fn(); const s = g; g = gUI; try { return fn(); } finally { g = s; } }
  // width of a string as drawn (Modern's Inter is proportional; Classic is 8 px a character)
  function tw(s, size = 8) { if (!MODERN()) return String(s).length * size; gUI.font = MFONT(size); return gUI.measureText(String(s)).width; }
  if (window.matchMedia) { try { window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`).addEventListener("change", resize); } catch (e) {} }
  window.addEventListener("resize", resize);

  // ------------------------------------------------------------------ input
  const held = {}, edge = new Set();
  const KEYMAP = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right",
    z: "a", Z: "a", Enter: "a", " ": "a", x: "b", X: "b", Escape: "b", Backspace: "b", Shift: "run" };
  const pressedAt = {}; let pressSeq = 0;
  let padLast = false; // the last input was a gamepad: hints name its buttons, not keys
  window.addEventListener("keydown", (e) => { if (e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName)) return; if (e.isTrusted) padLast = false; const k = KEYMAP[e.key]; AU.unlock(); if (!k) return; e.preventDefault(); if (!held[k]) { edge.add(k); pressedAt[k] = ++pressSeq; } held[k] = true; });
  window.addEventListener("keyup", (e) => { const k = KEYMAP[e.key]; if (k) held[k] = false; });
  window.addEventListener("blur", () => { for (const k in held) held[k] = false; });
  const rep = { up: 0, down: 0, left: 0, right: 0 };
  let padPrev = {};
  function pollPad() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const p = pads && [...pads].find((x) => x);
    if (!p) return;
    const b = (i) => p.buttons[i] && p.buttons[i].pressed;
    const now = { a: b(0), b: b(1) || b(9), run: b(2), up: b(12) || p.axes[1] < -0.5, down: b(13) || p.axes[1] > 0.5, left: b(14) || p.axes[0] < -0.5, right: b(15) || p.axes[0] > 0.5 };
    for (const k in now) { if (now[k] && !padPrev[k]) { edge.add(k); pressedAt[k] = ++pressSeq; AU.unlock(); padLast = true; } if (now[k] !== padPrev[k]) held[k] = now[k]; }
    padPrev = now;
  }
  function inputFrame() {
    pollPad();
    for (const d of ["up", "down", "left", "right"]) { if (held[d]) { rep[d]++; if (rep[d] > 1 && rep[d] > 16 && rep[d] % 5 === 0) edge.add(d); } else rep[d] = 0; }
  }
  const hit = (k) => { if (edge.has(k)) { edge.delete(k); return true; } return false; };
  // touch pad
  if ("ontouchstart" in window || navigator.maxTouchPoints > 0) {
    document.body.classList.add("touch");
    document.querySelectorAll("[data-k]").forEach((el) => {
      const k = el.dataset.k;
      const on = (e) => { e.preventDefault(); AU.unlock(); if (!held[k]) { edge.add(k); pressedAt[k] = ++pressSeq; } held[k] = true; el.classList.add("on"); };
      const off = (e) => { e.preventDefault(); held[k] = false; el.classList.remove("on"); };
      el.addEventListener("pointerdown", on); el.addEventListener("pointerup", off); el.addEventListener("pointercancel", off); el.addEventListener("pointerleave", off);
    });
  }
  resize();

  // ------------------------------------------------------------------ helpers
  let frame = 0;
  const timers = [];
  const wait = (n) => new Promise((res) => timers.push({ n: Math.max(1, n | 0), res }));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  function P(x, y, w, h, c) { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); }
  function text(s, x, y, c = "#fff", sh = true, size = 8, align = "left") {
    if (MODERN()) return onUI(() => {
      g.font = MFONT(size); g.textBaseline = "top"; g.textAlign = align; const yy = y - (size >= 12 ? 1 : 1.5);
      if (sh) { g.fillStyle = "rgba(0,0,0,0.6)"; g.fillText(s, x + 0.6, yy + 0.7); }
      g.fillStyle = c; g.fillText(s, x, yy); g.textAlign = "left";
    });
    g.font = size === 8 ? FONT : `${size}px "Press Start 2P", monospace`; g.textBaseline = "top"; g.textAlign = align;
    if (sh) { g.fillStyle = "#000"; g.fillText(s, (x | 0) + 1, (y | 0) + 1); }
    g.fillStyle = c; g.fillText(s, x | 0, y | 0); g.textAlign = "left";
  }
  // UI windows, 16-bit style: a dithered top-to-bottom gradient (cached per height, game-res), a dark rim with rounded
  // corners, a bright bevel lit from the upper left and a shaded lower right
  const BOXFILL = new Map(), BOXBY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function boxFill(h) {
    let c = BOXFILL.get(h); if (c) return c;
    c = document.createElement("canvas"); c.width = 64; c.height = Math.max(1, h); const x = c.getContext("2d"), img = x.createImageData(64, c.height), d = img.data;
    const A = [44, 64, 168], Bc = [10, 16, 70], L = 7;
    for (let yy = 0; yy < c.height; yy++) { const v = (yy / Math.max(1, c.height - 1)) * L, b = Math.floor(v), f = v - b;
      for (let xx = 0; xx < 64; xx++) { const t = Math.min(L, f * 16 > BOXBY[(yy & 3) * 4 + (xx & 3)] + 0.5 ? b + 1 : b) / L, k = (yy * 64 + xx) * 4; d[k] = A[0] + (Bc[0] - A[0]) * t; d[k + 1] = A[1] + (Bc[1] - A[1]) * t; d[k + 2] = A[2] + (Bc[2] - A[2]) * t; d[k + 3] = 255; } }
    x.putImageData(img, 0, 0); BOXFILL.set(h, c); return c;
  }
  // Modern windows: dark glass with a soft drop shadow, a hairline rim and a faint top sheen, drawn at full resolution
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function boxModern(x, y, w, h) {
    const c = gUI, r = Math.min(5, h / 2, w / 2), a = c.globalAlpha;
    c.save();
    c.shadowColor = `rgba(0,0,0,${0.5 * a})`; c.shadowBlur = 6 * KS; c.shadowOffsetY = 1.5 * KS;
    // big windows (journal, history, settings) are solid, so what's behind them doesn't ghost through; small ones are glass
    const solidK = w > W * 0.75 && h > H * 0.5 ? 1 : 0, a0 = solidK ? 0.99 : 0.93, a1 = solidK ? 0.995 : 0.95;
    const gr = c.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, `rgba(30,36,64,${a0})`); gr.addColorStop(1, `rgba(12,14,30,${a1})`);
    rrect(c, x, y, w, h, r); c.fillStyle = gr; c.fill();
    c.shadowColor = "transparent";
    c.lineWidth = 0.7; c.strokeStyle = "rgba(190,200,255,0.30)"; rrect(c, x + 0.35, y + 0.35, w - 0.7, h - 0.7, r); c.stroke();
    if (h > 14) { const sh = c.createLinearGradient(0, y, 0, y + Math.min(14, h / 2)); sh.addColorStop(0, "rgba(255,255,255,0.07)"); sh.addColorStop(1, "rgba(255,255,255,0)"); rrect(c, x + 1, y + 1, w - 2, Math.min(14, h / 2), Math.max(1, r - 1)); c.fillStyle = sh; c.fill(); }
    c.restore();
  }
  function box(x, y, w, h) {
    if (MODERN()) { if (w >= 6 && h >= 6) boxModern(x, y, w, h); else onUI(() => P(x, y, w, h, "rgba(12,14,30,0.9)")); return; }
    x |= 0; y |= 0; w |= 0; h |= 0; if (w < 6 || h < 6) { P(x, y, w, h, "#0a0f3a"); return; }
    const f = boxFill(h - 2); for (let i = 0; i < w - 2; i += 64) { const cw = Math.min(64, w - 2 - i); g.drawImage(f, 0, 0, cw, h - 2, x + 1 + i, y + 1, cw, h - 2); }
    P(x + 2, y, w - 4, 1, "#06061a"); P(x + 2, y + h - 1, w - 4, 1, "#06061a"); P(x, y + 2, 1, h - 4, "#06061a"); P(x + w - 1, y + 2, 1, h - 4, "#06061a");
    P(x + 1, y + 1, 1, 1, "#06061a"); P(x + w - 2, y + 1, 1, 1, "#06061a"); P(x + 1, y + h - 2, 1, 1, "#06061a"); P(x + w - 2, y + h - 2, 1, 1, "#06061a");
    P(x + 2, y + 1, w - 4, 1, "#f4f6ff"); P(x + 1, y + 2, 1, h - 4, "#f4f6ff"); P(x + 2, y + h - 2, w - 4, 1, "#a2acd8"); P(x + w - 2, y + 2, 1, h - 4, "#a2acd8");
    P(x + 2, y + 2, w - 4, 1, "#8494ec"); P(x + 2, y + 2, 1, h - 4, "#8494ec"); P(x + 3, y + h - 3, w - 5, 1, "#141a58"); P(x + w - 3, y + 3, 1, h - 5, "#141a58");
  }
  // selection arrow with a drop shadow; cursorDown points at a target from above
  // Modern cursors: a gold chevron with a soft shadow that leans towards what it points at
  function chevron(x, y, down) {
    const c = gUI, n = Math.sin(frame / 7) * 0.8; c.save(); c.shadowColor = "rgba(0,0,0,0.55)"; c.shadowBlur = 2 * KS; c.shadowOffsetY = 0.6 * KS;
    c.beginPath(); if (down) { c.moveTo(x - 3.5, y + n); c.lineTo(x + 3.5, y + n); c.lineTo(x, y + 5 + n); } else { c.moveTo(x + n, y); c.lineTo(x + 5.5 + n, y + 3.5); c.lineTo(x + n, y + 7); }
    c.closePath(); c.fillStyle = "#e8b53a"; c.fill(); c.restore();
  }
  function cursor(x, y) { if (MODERN()) return chevron(x, y, false); for (const [o, c] of [[1, "#06061a"], [0, "#fff"]]) { P(x + o, y + o, 2, 6, c); P(x + 2 + o, y + 1 + o, 2, 4, c); P(x + 4 + o, y + 2 + o, 2, 2, c); } P(x, y + 4, 2, 2, "#aab4e0"); P(x + 2, y + 4, 2, 1, "#aab4e0"); }
  function cursorDown(cx, y) { if (MODERN()) return chevron(cx, y, true); for (const [o, c] of [[1, "#06061a"], [0, "#fff"]]) { P(cx - 3 + o, y + o, 6, 2, c); P(cx - 2 + o, y + 2 + o, 4, 2, c); P(cx - 1 + o, y + 4 + o, 2, 2, c); } P(cx + 1, y, 2, 2, "#aab4e0"); }
  // characters per line in full-width boxes: 29 at the classic 256 width, more on a wide screen (capped for reading)
  const CH = () => Math.min(44, Math.floor((W - 24) / 8));
  function wrap(str, max) {
    const pages = [];
    // Modern measures: a line may hold as much Inter as max characters of the 8 px font would take
    const mod = MODERN(), budget = max * 8 - 2; if (mod) gUI.font = MFONT(8);
    const over = (s) => (mod ? gUI.measureText(s).width > budget : s.length > max);
    for (const para of String(str).split("\n")) {
      const lines = []; let line = "";
      for (const word of para.split(/\s+/).filter(Boolean)) {
        if (over((line + " " + word).trim())) { if (line) lines.push(line); line = word; while (line.length > max) { lines.push(line.slice(0, max)); line = line.slice(max); } }
        else line = (line + " " + word).trim();
      }
      if (line) lines.push(line);
      const per = lines.length > 4 && lines.length % 4 === 1 ? 3 : 4; // 5 lines -> 3+2, 9 -> 3+3+3, never a lonely last line
      for (let i = 0; i < lines.length; i += per) pages.push(lines.slice(i, i + per));
      if (!lines.length) pages.push([""]);
    }
    return pages;
  }

  // ------------------------------------------------------------------ state
  let S = null;
  function newState() {
    return { map: null, x: 0, y: 0, dir: "down", party: [], inv: {}, gold: 40, flags: {}, act: 1, actTitle: "Ordinary Things", objective: "", npcOv: {}, steps: 0, time: 0, opened: {}, version: 2,
      counters: {}, quests: {}, day: 1, bestiary: {}, car: false, driving: false, portraits: {}, mem: {}, last: null, savedAt: 0,
      actDay: 1, actTime: {}, beatsDone: {}, barkSeen: {}, barkCD: {} };
  }
  // text tokens ({weekday}, {time}, {homeTime}, ...) for say/card/objective/choice/bubble text
  const fmt = (s) => (LIFE() && typeof s === "string" ? LIFE().fmt(s, S, X) : s);
  let CTXMAP = null; // map whose local clock time terms read (people schedules on other maps); null = the current map
  function condAt(c, mapId) { const o = CTXMAP; CTXMAP = mapId || null; try { return cond(c); } finally { CTXMAP = o; } }
  function cond(c) {
    if (!c) return true;
    const any = c.includes("|");
    const terms = c.split(any ? "|" : "&").map((s) => s.trim()).filter(Boolean);
    const f = (t) => {
      let neg = t[0] === "!"; if (neg) t = t.slice(1);
      let v, m;
      const cmp = (a, op, b) => (op === ">=" ? a >= b : op === "<=" ? a <= b : op === "==" ? a === b : op === "<" ? a < b : a > b);
      if ((m = t.match(/^act(>=|<=|==|<|>)(\d+)$/))) v = cmp(S.act, m[1], +m[2]);
      else if ((m = t.match(/^gold(>=|<)(\d+)$/))) v = cmp(S.gold, m[1], +m[2]);
      else if (t.startsWith("has:")) { const id = t.slice(4); v = (S.inv[id] || 0) > 0 || Object.values(S.mem || {}).some((x) => Object.values(x.equip || {}).includes(id)); }
      else if (t.startsWith("party:")) v = S.party.some((p) => p.id === t.slice(6));
      else if ((m = t.match(/^count:(\w+)(>=|<=|==|<|>)(\d+)$/))) v = cmp((S.counters || {})[m[1]] || 0, m[2], +m[3]);
      else if (t.startsWith("questdone:")) v = ((S.quests || {})[t.slice(10)] || {}).state === "done";
      else if (t.startsWith("quest:")) v = !!(S.quests || {})[t.slice(6)];
      else if ((m = t.match(/^disc:(\w+):(\w+)$/))) v = ms(m[1]).discs.includes(m[2]);
      else if ((m = t.match(/^day(>=|<=|==|<|>)(\d+)$/))) v = cmp(S.day || 1, m[1], +m[2]);
      else if ((m = t.match(/^lv(>=|<=|==|<|>)(\d+)$/))) v = cmp(S.party[0] ? S.party[0].lv : 1, m[1], +m[2]);
      else if (t === "night" && !LIFE()) v = isNight();
      else if ((m = t.match(/^last(>=|<=|==|<|>)(\d+)$/))) v = typeof S.last === "number" && cmp(S.last, m[1], +m[2]);
      else if (t.startsWith("last:")) v = String(S.last) === t.slice(5);
      else if (LIFE() && (v = LIFE().term(t, S, X)) !== undefined) {} // registered terms: time:, wd:, sun:, holiday:, here:, hour>=N ...
      else v = !!S.flags[t];
      return neg ? !v : v;
    };
    return any ? terms.some(f) : terms.every(f);
  }

  // party math
  const EXPN = (lv) => Math.round(15 * Math.pow(lv, 1.6));
  function stat(m, k) {
    const d = G.party[m.id]; let v = d.base[k] + d.grow[k] * (m.lv - 1);
    const x = S && S.mem && S.mem[m.id];
    if (x) { for (const sl in x.equip) { const it = G.items[x.equip[sl]]; if (it && it.stats && it.stats[k]) v += it.stats[k]; }
      const dc = x.cur && G.disciplines && G.disciplines[x.cur]; if (dc && dc.mods && dc.mods[k]) v *= dc.mods[k]; }
    if (m.buffs && m.buffs[k]) v *= m.buffs[k].m;
    if (m.status && m.status.doubt && (k === "atk" || k === "wit")) v *= 0.75;
    return Math.max(1, Math.floor(v));
  }
  const maxHp = (m) => stat({ id: m.id, lv: m.lv }, "hp"), maxMp = (m) => stat({ id: m.id, lv: m.lv }, "mp");
  function learnUpTo(m) { const out = []; for (const [lv, sk] of G.party[m.id].learn) if (lv <= m.lv && !m.skills.includes(sk)) { m.skills.push(sk); out.push(sk); } return out; }
  function makeMember(id, lv) { const m = { id, lv, exp: 0, hp: 0, mp: 0, skills: [], buffs: {}, status: {} }; learnUpTo(m); for (const sk of ms(id).learned) if (G.skills[sk] && !m.skills.includes(sk)) m.skills.push(sk); m.hp = maxHp(m); m.mp = maxMp(m); return m; }
  const living = () => S.party.filter((m) => m.hp > 0);

  // ------------------------------------------------------------------ layers
  const layers = [];
  const push = (l) => (layers.push(l), l);
  const pop = (l) => { const i = layers.indexOf(l); if (i >= 0) layers.splice(i, 1); };
  let pendingAuto = false; let fadeA = 0, fadeTo = 0, fadeRes = null, fadeColor = "#000", flashT = 0, shakeT = 0;
  const fade = (to, color = "#000") => new Promise((res) => { fadeColor = color; fadeTo = to; fadeRes = res; });
  let banner = null; // {text, t}
  function queueQuestBanner(name) { if (banner && banner.t > 0 && /^QUESTS? COMPLETE/.test(banner.title) && !String(banner.text).includes(name)) { banner.text += ", " + name; banner.title = "QUESTS COMPLETE"; banner.t = Math.max(banner.t, 180); } else showBanner(name, 140, "QUEST COMPLETE"); }
  function showBanner(t, frames = 150, title = "OBJECTIVE") { banner = { text: t, t: Math.max(frames, Math.min(360, 120 + String(t).length * 4)), title }; /* six seconds at most; the menu and Journal keep it */ }

  // ---- dialogue
  let skimOn = false;
  let lastSaid = null; // the line a choice with no prompt of its own answers (choose() keeps it on screen)
  const SAID = []; // the last 60 lines said or narrated this session (menu > History)
  function say(speaker, str) {
    if (AUTO) return Promise.resolve();
    let mood = null; if (speaker && speaker.includes("|")) [speaker, mood] = speaker.split("|");
    SAID.push({ who: speaker || null, text: String(str) }); if (SAID.length > 60) SAID.shift();
    const look = portraitFor(speaker);
    return new Promise((res) => {
      const pages = wrap(str, MODERN() ? Math.floor((W - (look ? 100 : 30)) / 8) : look ? CH() - 5 : CH()); // Modern fills the box
      let p = 0, shown = 0, rest = 0;
      push({
        update() {
          const total = pages[p].join("").length;
          // skim: run (Shift / pad X) pressed during a conversation and held turns pages by itself, a beat after each
          // one is shown in full, line after line until it's let go (holding run from walking into a conversation never skims it)
          if (hit("run")) skimOn = true; if (!held.run) skimOn = false;
          const skim = skimOn;
          if (shown < total) { rest = 0; shown += held.a || held.run ? 4 : [0.7, 1.5, 3, 999][SET.text - 1]; if (hit("a") || hit("b")) shown = total; }
          else if (hit("a") || hit("b") || (skim && ++rest > 10)) { rest = 0; AU.sfx("cursor"); if (p + 1 >= pages.length) { this.dead = true; lastSaid = { speaker, lines: pages[p], look, mood, f: frame }; res(); } else { p++; shown = 0; } }
        },
        draw() {
          if (p >= pages.length) return;
          drawDialog(speaker, pages[p], this.dead ? 1e9 : shown, look, mood);
          if (this.dead) return;
          if (shown >= pages[p].join("").length) { if (MODERN()) chevron(W - 15, H - 12, true); else if (frame % 40 < 24) P(W - 18, H - 10, 6, 3, "#fff"); }
        },
      });
    });
  }
  function drawDialog(speaker, lines, shown = 1e9, look, mood) {
    const y0 = H - 62; box(4, y0, W - 8, 58);
    let tx = 12;
    let tagX = 8;
    if (look && GF.portrait && MODERN()) { // Modern: the bust at double size, standing in the box and rising out of its top
      onUI(() => { const c = gUI, px = 10, py = y0 - 12; c.save();
        const gl = c.createRadialGradient(px + 32, py + 30, 2, px + 32, py + 30, 40); gl.addColorStop(0, "rgba(120,140,230,0.30)"); gl.addColorStop(1, "rgba(120,140,230,0)");
        c.fillStyle = gl; c.fillRect(px - 10, py - 10, 84, 76);
        c.beginPath(); c.rect(0, 0, W, y0 + 56); c.clip(); c.imageSmoothingEnabled = false; c.drawImage(GF.portrait(G.looks[look], mood), px, py, 64, 64); c.restore(); });
      tx = 82; tagX = 80; } else
    if (look && GF.portrait) { // portrait well: inset bevel over a soft banded backdrop
      P(9, y0 + 9, 38, 40, "#06061a"); P(10, y0 + 10, 36, 38, "#1a2266"); P(10, y0 + 22, 36, 12, "#222c78"); P(10, y0 + 34, 36, 14, "#2c388a"); P(10, y0 + 46, 36, 2, "#141a58");
      g.drawImage(GF.portrait(G.looks[look], mood), 12, y0 + 16);
      P(9, y0 + 48, 38, 1, "#a2acd8"); P(46, y0 + 9, 1, 40, "#a2acd8"); tx = 52; }
    if (speaker) { const w = Math.ceil(tw(speaker)) + 12; box(tagX, y0 - 13, w, 15); text(speaker, tagX + 6, y0 - 9, "#ffd76a"); }
    let left = shown;
    lines.forEach((ln, i) => { const part = ln.slice(0, Math.max(0, Math.floor(left))); left -= ln.length; text(part, tx, y0 + 8 + i * 12); });
  }

  // ---- generic list
  // opts: {x,y,w, items:[{label,right,disabled,color}], title, cancel:true, cols, onMove(i), draw2}
  function list(opts) {
    return new Promise((res) => {
      let i = opts.start || 0; const items = opts.items, cols = opts.cols || 1;
      const rows = Math.ceil(items.length / cols), vis = opts.rows || rows;
      let top = 0;
      const L = push({
        update() {
          const n = items.length; if (!n) { pop(this); res(-1); return; }
          let moved = false;
          if (hit("down")) { i = (i + cols) % (Math.ceil(n / cols) * cols); if (i >= n) i = i % cols; moved = true; }
          if (hit("up")) { i = i - cols; if (i < 0) { i += Math.ceil(n / cols) * cols; if (i >= n) i -= cols; } moved = true; }
          if (cols > 1 && hit("right")) { i = Math.min(n - 1, i + 1); moved = true; }
          if (cols > 1 && hit("left")) { i = Math.max(0, i - 1); moved = true; }
          // opts.pages: left/right close the list with -2 / -3 (the caller turns the page)
          if (cols === 1 && opts.pages && (hit("left") || hit("right"))) { AU.sfx("cursor"); pop(this); res(held.left ? -2 : -3); return; }
          if (moved) { AU.sfx("cursor"); opts.onMove && opts.onMove(i); }
          const r = Math.floor(i / cols); if (r < top) top = r; if (r >= top + vis) top = r - vis + 1;
          if (hit("a")) { if (items[i].disabled) { AU.sfx("back"); return; } AU.sfx("ok"); pop(this); res(i); }
          else if (hit("b") && opts.cancel !== false) { AU.sfx("back"); pop(this); res(-1); }
        },
        draw() {
          const x = opts.x, y = opts.y, w = opts.w, cw = (w - 16) / cols;
          const h = opts.h || vis * 12 + 12 + (opts.title ? 12 : 0);
          box(x, y, w, h);
          let yy = y + 7; if (opts.title) { text(opts.title, x + 8, yy, "#ffd76a"); yy += 12; }
          for (let r = top; r < Math.min(rows, top + vis); r++) for (let c = 0; c < cols; c++) {
            const k = r * cols + c; if (k >= items.length) continue; const it = items[k];
            const tx = x + 14 + c * cw, ty = yy + (r - top) * 12;
            // a label is cut to fit its box (and to stop before a right-hand value: save time, price, cost), so narrow screens never overflow or overlap
            let lab = String(it.label); { const room = Math.floor((cols > 1 ? cw - 4 : x + w - 6 - tx - (it.right != null ? String(it.right).length * 8 + 8 : 0)) / 8); if (lab.length > room) lab = lab.slice(0, Math.max(1, room - 1)).trimEnd() + "."; }
            const mod = MODERN();
            if (mod && k === i) { const c = gUI; c.save(); rrect(c, tx - 13, ty - 2.5, (cols > 1 ? cw : x + w - tx + 5) - 2, 12, 3); c.fillStyle = "rgba(232,181,58,0.16)"; c.fill(); c.restore(); }
            text(lab, tx, ty, it.disabled ? "#777" : it.color || "#fff");
            if (it.right != null) { if (mod) text(String(it.right), x + w - 8, ty, it.disabled ? "#777" : "#cde", true, 8, "right"); else text(String(it.right), x + w - 8 - String(it.right).length * 8, ty, it.disabled ? "#777" : "#cde"); }
            if (k === i && (mod || frame % 30 < 22)) cursor(tx - 10, ty);
          }
          if (rows > vis) { if (top > 0) P(x + w - 10, y + 4, 4, 2, "#fff"); if (top + vis < rows) P(x + w - 10, y + h - 6, 4, 2, "#fff"); }
          opts.draw2 && opts.draw2(i);
        },
      });
      L.isList = true; L.labels = items.map((it) => it.label);
    });
  }
  // ["choice", prompt, opts, { aim: true }]: the cursor starts on the option the objective names (a flight menu opens on
  // where the story is sending you), or on the option whose own sub-choice does ("Farther..." when it's the south)
  function aimAt(opts) {
    const o = String(S.objective || "").toLowerCase(); if (!o) return -1;
    const key = (l) => { const w = String(l).toLowerCase().replace(/[^a-z ]/g, "").split(" ").filter((x) => x.length >= 4); return w[w.length - 1]; };
    const i = opts.findIndex((op) => { const k = key(op[0]); return k && o.includes(k); }); if (i >= 0) return i;
    return opts.findIndex((op) => (op[1] || []).some((c) => c[0] === "choice" && aimAt(c[2]) >= 0));
  }
  async function choose(prompt, labels, start = 0) {
    if (AUTO) return Math.floor(Math.random() * labels.length);
    const w = Math.min(W - 16, Math.max(...labels.map((l) => l.length)) * 8 + 30);
    // no prompt: the line just spoken stays up behind the options, so they never float over the map unanswered
    const last = !prompt && lastSaid && frame - lastSaid.f < 6 ? lastSaid : null;
    const holder = prompt ? push({ update() {}, draw() { drawDialog(null, wrap(prompt, CH())[0]); } })
      : last ? push({ update() {}, draw() { drawDialog(last.speaker, last.lines, 1e9, last.look, last.mood); } }) : null;
    const i = await list({ x: W - w - 6, y: H - 70 - labels.length * 12 - 14, w, items: labels.map((l) => ({ label: l })), cancel: false, start });
    if (holder) pop(holder);
    return i;
  }
  function card(str, frames = 0) {
    if (AUTO) return Promise.resolve();
    return new Promise((res) => {
      const lines = String(str).split("\n").flatMap((ln) => (ln.length > 30 ? wrap(ln, 30).flat() : [ln])); let t = 0;
      push({
        update() { t++; if ((frames && t > frames) || (t > 20 && (hit("a") || hit("b")))) { fadeA = 1; fadeTo = 1; pop(this); res(); } },
        draw() { P(0, 0, W, H, "#000"); const a = Math.min(1, t / 20); g.globalAlpha = a; const y0 = H / 2 - lines.length * 7; lines.forEach((ln, i) => text(ln, W / 2, y0 + i * 14, "#e8e8f0", false, 8, "center")); g.globalAlpha = 1; if (t > 40 && frame % 40 < 24) P(W / 2 - 3, H - 24, 6, 3, "#8a90a8"); },
      });
    });
  }
  const ROMAN = ["", "I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
  function actCard(n, title) {
    if (AUTO) return Promise.resolve();
    return new Promise((res) => {
      let t = 0; AU.stop();
      push({
        update() { t++; if (t > 60 && (hit("a") || hit("b") || t > 300)) { fadeA = 1; fadeTo = 1; pop(this); res(); } },
        draw() {
          P(0, 0, W, H, "#000"); const a = Math.min(1, t / 40); g.globalAlpha = a;
          text("ACT " + ROMAN[n], W / 2, 82, "#9aa8d8", false, 8, "center");
          P(W / 2 - 40, 98, 80, 1, "#3a4a8a");
          text(title.toUpperCase(), W / 2, 108, "#fff", false, title.length > 16 ? 8 : 16, "center");
          g.globalAlpha = 1;
        },
      });
    });
  }

  // ------------------------------------------------------------------ map runtime
  let M = null, MID = null, npcs = [], chests = [], actDoors = [], cam = { x: 0, y: 0 };
  const player = { px: 0, py: 0, moving: false, tx: 0, ty: 0, frame: 0 };
  let busy = 0, stepsSinceFight = 0, enterBanner = 0;
  const tileAt = (x, y) => (M.tiles[y] || "")[x];
  const solidAt = (x, y) => { const c = tileAt(x, y); return c == null || !G.tiles[c] || G.tiles[c][1] === 1; };
  // a drawn door that goes nowhere right now (no live way through, no event on it): you can't walk into it, and A says it's locked
  const deadDoor = (x, y) => tileAt(x, y) === "D" && !(M.warps || []).some((w) => w.x === x && w.y === y && cond(w.cond)) && !(M.events || []).some((e) => e.x === x && e.y === y && cond(e.cond));
  // gateOff: outside the npc's hours (npc.when/hour/wd, latched by life.js while off-screen); _vis: a schedule body that
  // steps aside while the story's own npc for that person is shown
  // Settings > Hours: Relaxed runs these checks at 1 PM today (life.js gate); Real runs them on the real clock
  const relaxed = (fn) => (SET.relaxed && LIFE() && LIFE().gate ? LIFE().gate(fn, MID, true) : fn());
  function npcVisible(n) { const ov = S.npcOv[MID + ":" + n.def.id] || S.npcOv[n.def.id]; if (ov === "hide") return false; if (ov === "show") return true; if (n.gateOff) return false; return relaxed(() => !(n.def._vis && !n.def._vis()) && cond(n.def.cond)); }
  function addNpc(d) { const n = { def: d, x: d.x, y: d.y, px: d.x * TS, py: d.y * TS, dir: d.dir || "down", moving: false, wt: 60 + Math.random() * 120, frame: 0 }; npcs.push(n); return n; }
  function removeNpc(n) { const i = npcs.indexOf(n); if (i >= 0) npcs.splice(i, 1); }
  function npcTryStep(n, d) {
    const [dx, dy] = DIRS[d]; const nx = n.x + dx, ny = n.y + dy; n.dir = d;
    if (solidAt(nx, ny) || npcAt(nx, ny) || (nx === S.x && ny === S.y) || (player.moving && nx === player.tx && ny === player.ty)) return false;
    if ((M.warps || []).some((w) => w.x === nx && w.y === ny) || npcs.some((k) => k.moving && k.tx === nx && k.ty === ny)) return false;
    n.moving = true; n.tx = nx; n.ty = ny; return true;
  }
  function npcAt(x, y) { return npcs.find((n) => n.x === x && n.y === y && npcVisible(n)); }
  let camSnap = true; // the next camera update jumps straight to the player (a new map, a warp, a load)
  function loadMap(id, x, y) {
    camSnap = true;
    const m = G.maps[id]; if (!m) { console.error("no map", id); return; }
    M = m; MID = id; S.map = id;
    if (typeof x === "string") { const mk = (m.markers || {})[x]; if (mk) [x, y] = mk; else x = null; }
    if (x == null) [x, y] = m.entry;
    S.x = x; S.y = y; player.px = x * TS; player.py = y * TS; player.moving = false; player.opx = null; player.opy = null; cam.ox = null; cam.oy = null;
    npcs = (m.npcs || []).map((d) => ({ def: d, x: d.x, y: d.y, px: d.x * TS, py: d.y * TS, dir: d.dir || "down", moving: false, wt: 60 + Math.random() * 120, frame: 0 }));
    stepsSinceFight = 0; enterBanner = 120; S.tint = null; camOverride = null;
    if (id !== "world" && !m.overworld) S.driving = false;
    analyzeMap(m, id);
    if (m.outdoor == null) { let n = 0, tot = 0; for (const row of m.tiles) for (const ch of row) { tot++; const t = G.tiles[ch]; if (t && /grass|field|road|sidewalk|dirt|sand|snow|forest|flowers|water|ice|tree/.test(t[0])) n++; } m.outdoor = n / tot > 0.3; }
    resetFollowers(); placeEscort();
    actDoors = (m.events || []).filter((e) => { if (e.on !== "act") return false; const sc = G.scripts[e.script] || []; const head = JSON.stringify(sc.slice(0, 3)); return /\["warp"/.test(head) && !/\["say"|\["choice"/.test(JSON.stringify(sc.slice(0, 1))); });
    chests = (m.events || []).filter((e) => { if (e.on !== "act" || !e.cond || !/^!\w+$/.test(e.cond)) return false; const sc = JSON.stringify(G.scripts[e.script] || []); return sc.includes('["give"') && sc.includes('["set","' + e.cond.slice(1) + '"]'); });
    if (m.music) AU.play(m.music);
    fire("mapLoad", id, m);
  }
  async function warpTo(id, x, y, silent) {
    if (AUTO) { if (!G.maps[id]) throw new Error("warp to missing map " + id); loadMap(id, x, y); return; }
    if (!silent) AU.sfx("door");
    await fade(1); loadMap(id, x, y); updateCamera(); if (S.party.length) pendingAuto = true; await wait(4); await fade(0);
    await checkStepEvents(true);
  }
  // a step event fires on its own tile, or anywhere inside e.area = [x0, y0, x1, y1] (inclusive) when it has one;
  // the event's x,y is then only its anchor for the tools and for other packages' free-tile checks
  const stepHere = (e) => e.on === "step" && (e.area ? S.x >= e.area[0] && S.x <= e.area[2] && S.y >= e.area[1] && S.y <= e.area[3] : e.x === S.x && e.y === S.y);
  async function checkStepEvents() {
    const here = (M.events || []).filter((e) => stepHere(e) && cond(e.cond));
    here.sort((a, b) => (b.cond ? 1 : 0) - (a.cond ? 1 : 0));
    if (here[0]) { await runScriptId(here[0].script); return true; }
    return false;
  }
  // ---- visual analysis per map: building styles, roof edges, signs, interior wall faces
  const BS = {
    church: { wall: "stone", wc: "#b8b2a4", wd: "#8a8478", rc: "#3a4250", rd: "#262c36", rl: "#55607a", trim: "#e8e4d8", glass: "#7a5ac8", door: "#5a2a1a", icon: "cross" },
    diner: { wall: "siding", wc: "#ece8de", wd: "#bcb6aa", rc: "#a8322a", rd: "#7a2018", rl: "#c85040", trim: "#2a2a2a", glass: "#ffe08a", door: "#c83a2a", icon: "cup", sign: "#d83a3a", signInk: "#fff" },
    mart: { wall: "stucco", wc: "#d8d0b8", wd: "#b8b098", rc: "#3a5a9a", rd: "#243e70", rl: "#5a7ac0", trim: "#f0f0f0", glass: "#8ac8f0", door: "#3a5a9a", icon: "cart" },
    bakery: { wall: "siding", wc: "#f2dcc0", wd: "#d0b898", rc: "#a86a4a", rd: "#7a4a30", rl: "#c88a6a", trim: "#fff", glass: "#ffe8b0", door: "#c8607a", shutter: "#c8607a", icon: "bread" },
    bank: { wall: "stone", wc: "#cfcfc6", wd: "#a0a098", rc: "#2a4a3a", rd: "#1a3226", rl: "#3e6a52", trim: "#efefe6", glass: "#9ad0e8", door: "#3a2a1a", icon: "dollar" },
    motel: { wall: "stucco", wc: "#e3a68c", wd: "#c8886e", rc: "#2a7a7a", rd: "#1a5656", rl: "#3a9a9a", trim: "#fff", glass: "#bfe8f0", door: "#2a7a7a", icon: "bed", sign: "#2a9a9a", signInk: "#fff" },
    service: { wall: "metal", wc: "#9aa0a8", wd: "#7a8088", rc: "#4a4a50", rd: "#303036", rl: "#62626a", trim: "#d8d8d8", glass: "#a8c8d8", door: "#4a5a6a", icon: "wrench" },
    archive: { wall: "stone", wc: "#c8b896", wd: "#9a8a6a", rc: "#6a3a2a", rd: "#4a2418", rl: "#8a5040", trim: "#e8dcc0", glass: "#c8d8a0", door: "#4a2a1a", icon: "scroll" },
    books: { wall: "brick", wc: "#8a4a3a", wd: "#5e2e22", rc: "#3a3a44", rd: "#26262e", rl: "#55556a", trim: "#e8e0c8", glass: "#ffe8a0", door: "#3a2a1a", icon: "book" },
    lab: { wall: "stucco", wc: "#e2e2de", wd: "#c4c4c0", rc: "#6a6e78", rd: "#4a4e58", rl: "#8a8e98", trim: "#5a6a7a", glass: "#8ac8f0", door: "#5a6a7a", icon: "flask" },
    air: { wall: "metal", wc: "#d8dce4", wd: "#b8bcc6", rc: "#5a6a80", rd: "#3e4a5c", rl: "#7a8aa0", trim: "#3a4a5a", glass: "#9ad0f0", door: "#3a4a5a", icon: "plane" },
    mercer: { wall: "siding", wc: "#e8e6e0", wd: "#b8b4aa", rc: "#4a3a36", rd: "#2e2422", rl: "#6a5650", trim: "#2a3a4a", glass: "#ffe08a", door: "#2a4a6a", shutter: "#2a4a6a" },
  };
  const RES = [
    { wall: "siding", wc: "#e6d8a8", wd: "#c4b482", rc: "#7a3a2a", rd: "#552418", rl: "#9a5440", trim: "#fff", glass: "#9ad0f0", door: "#7a3a2a" },
    { wall: "siding", wc: "#a8c0d8", wd: "#86a0bc", rc: "#3a3a44", rd: "#26262e", rl: "#55556a", trim: "#fff", glass: "#d8f0ff", door: "#3a3a44", shutter: "#3a3a44" },
    { wall: "brick", wc: "#9a5c48", wd: "#6e3e30", rc: "#4a5a3a", rd: "#33402a", rl: "#647a50", trim: "#e8e0d0", glass: "#9ad0f0", door: "#4a5a3a" },
    { wall: "siding", wc: "#d8e2d0", wd: "#b2bea8", rc: "#8a5a3a", rd: "#603c24", rl: "#a87a58", trim: "#fff", glass: "#9ad0f0", door: "#8a5a3a", shutter: "#5a7a4a" },
    { wall: "stucco", wc: "#e8d0c8", wd: "#c8aea4", rc: "#5a4a6a", rd: "#3e3250", rl: "#7a6a8a", trim: "#fff", glass: "#9ad0f0", door: "#5a4a6a" },
  ];
  Object.entries(BS).forEach(([k, v]) => (v.id = k)); RES.forEach((v, i) => (v.id = "res" + i));
  function styleFor(target) {
    const t = target || "";
    if (/church|sacrist|chapel/.test(t)) return BS.church;
    if (/lantern|diner|cafe|_bar/.test(t)) return BS.diner;
    if (/mart|shop|farmacia|store/.test(t)) return BS.mart;
    if (/baker/.test(t)) return BS.bakery;
    if (/bank|federal/.test(t)) return BS.bank;
    if (/motel|hotel|pensione|inn/.test(t)) return BS.motel;
    if (/service|garage/.test(t)) return BS.service;
    if (/archive|records/.test(t)) return BS.archive;
    if (/library|newsroom/.test(t)) return BS.books;
    if (/lab|college|observ|station|harrow/.test(t)) return BS.lab;
    if (/airport/.test(t)) return BS.air;
    if (/mercer/.test(t)) return BS.mercer;
    return null;
  }
  const IPAL = [
    { id: "cream", paper: "#e8dcc0", stripe: "#dccfae", trim: "#8a6a4a", base: "#7a5a3a", top: "#4a3a30", topl: "#6a5446" },
    { id: "sage", paper: "#c8d4b8", stripe: "#bac8a8", trim: "#5a6a4a", base: "#4a5a3a", top: "#3a4234", topl: "#56604c" },
    { id: "rose", paper: "#e8c8c0", stripe: null, trim: "#8a5a5a", base: "#6a4040", top: "#4a3434", topl: "#684a4a" },
    { id: "blue", paper: "#c0cce0", stripe: "#b2bed4", trim: "#4a5a7a", base: "#3a4a6a", top: "#323a4a", topl: "#4c566a" },
    { id: "inst", paper: "#d8dcd8", stripe: null, trim: "#7a8088", base: "#5a6068", top: "#3c4046", topl: "#585e66" },
    { id: "stone", paper: "#c8bca4", stripe: null, trim: "#8a7a62", base: "#6a5c46", top: "#463c30", topl: "#625646" },
  ];
  let VIS = null;
  function analyzeMap(m, id) {
    const Wd = m.tiles[0].length, Hd = m.tiles.length;
    let natN = 0, totN = 0; for (const row of m.tiles) for (const ch of row) { totN++; if (/[.,F~=":*TwL]/.test(ch)) natN++; }
    const indoor = natN / totN < 0.25;
    const bset = indoor ? "R" : "R#WD", style = new Map(), sign = new Map();
    const seen = new Set();
    const warpAt = new Map((m.warps || []).map((w) => [w.x + "," + w.y, w.to]));
    let resN = 0;
    for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) {
      if (!bset.includes(m.tiles[y][x]) || seen.has(x + "," + y)) continue;
      const comp = [], q = [[x, y]]; seen.add(x + "," + y);
      while (q.length) { const [cx, cy] = q.pop(); comp.push([cx, cy]); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = cx + dx, ny = cy + dy, k = nx + "," + ny; const ch = (m.tiles[ny] || "")[nx]; if (!seen.has(k) && ch && bset.includes(ch)) { seen.add(k); q.push([nx, ny]); } } }
      const doors = comp.filter(([cx, cy]) => m.tiles[cy][cx] === "D");
      const styled = doors.map(([dx, dy]) => ({ x: dx, y: dy, st: styleFor(warpAt.get(dx + "," + dy)) })).filter((d) => d.st);
      const fallback = RES[(GF.strSeed(id) + resN++ + comp.length) % RES.length];
      // a row of buildings sharing walls: each tile takes the style of the nearest styled door (by column)
      for (const [cx, cy] of comp) { let best = null, bd = 1e9; for (const d of styled) { const dd = Math.abs(cx - d.x) * 4 + Math.abs(cy - d.y); if (dd < bd) { bd = dd; best = d; } } style.set(cx + "," + cy, best ? best.st : fallback); }
      for (const d of styled) if (d.st.icon) { const above = (m.tiles[d.y - 1] || "")[d.x]; if (above && "#WR".includes(above)) sign.set(d.x + "," + (d.y - 1), d.st); }
    }
    const pal = /lab|archive|stacks|vault|federal|station|college|library|newsroom|airport|garage|observ/.test(id) ? IPAL[4] : /church|sacrist|undercroft|rome|lev_/.test(id) ? IPAL[5] : IPAL[GF.strSeed(id) % 4];
    VIS = { style, sign, pal, indoor };
  }
  const NAT = { grass: 4, flowers: 4, field: 5, sand: 1, dirt: 2, ice: 2, snow: 3, forest: 6, town: 4, city: 4, facility: 4, airport: 4, ruin: 1 };
  const SIDES = [["n", 0, -1], ["s", 0, 1], ["w", -1, 0], ["e", 1, 0]];
  // furniture drawn over a floor: the floor it stands on is the commonest walkable floor beside it (null = wood, the default)
  const ON_FLOOR = new Set(["plant", "sofa", "tv", "table", "stove", "fridge", "rug", "dresser", "posterboard"]);
  const FLOOR_UNDER = new Set(["wood", "tilefloor", "carpet", "grass", "sidewalk", "dirt", "sand", "snow"]);
  function floorUnder(tx, ty) {
    const n = {}; let best = null;
    for (const [, dx, dy] of SIDES) { const c = tileAt(tx + dx, ty + dy), t = c != null && G.tiles[c]; if (t && FLOOR_UNDER.has(t[0])) n[t[0]] = (n[t[0]] || 0) + 1; }
    for (const k in n) if (!best || n[k] > n[best] || (n[k] === n[best] && k === "wood")) best = k;
    return best && best !== "wood" ? best : null;
  }
  // props for the snow maps: a red tracked station vehicle (two tiles wide, or one) and an A-frame tent
  const SNOWP = {};
  function snowProp(kind, half) {
    const key = kind + half; if (SNOWP[key]) return SNOWP[key];
    const c = document.createElement("canvas"); c.width = 16; c.height = 16; const x = c.getContext("2d");
    const R = (a, b, w, h, col) => { x.fillStyle = col; x.fillRect(a, b, w, h); };
    if (kind === "tent") {
      for (let r = 0; r < 12; r++) { const w = 2 + r; R(8 - Math.floor(w / 2) - 0, 3 + r, w, 1, r < 1 ? "#ff9a4a" : "#e0622a"); R(8 - Math.floor(w / 2), 3 + r, 1, 1, "#a8401a"); }
      R(7, 1, 2, 3, "#5a4a3a"); R(7, 9, 3, 6, "#3a1e12"); R(1, 14, 14, 1, "#b8c8d8"); R(0, 15, 16, 1, "#9fb2c4");
    } else {
      // the whole vehicle drawn on a 32px strip, then the requested half cut out (half 2 = squeezed single tile)
      const v = document.createElement("canvas"); v.width = 32; v.height = 16; const y = v.getContext("2d");
      const Q = (a, b, w, h, col) => { y.fillStyle = col; y.fillRect(a, b, w, h); };
      Q(2, 2, 26, 9, "#c8302a"); Q(2, 2, 26, 1, "#e85a4a"); Q(20, 3, 7, 5, "#2a3a5a"); Q(21, 4, 5, 2, "#6a8ab8"); Q(5, 4, 12, 1, "#f0f0f0");
      Q(28, 6, 2, 3, "#ffe08a"); Q(9, 0, 1, 2, "#888"); Q(9, 0, 4, 1, "#888");
      Q(1, 11, 30, 4, "#1e1e24"); for (let k = 0; k < 7; k++) Q(3 + k * 4, 12, 2, 2, "#6a6a74"); Q(1, 15, 30, 1, "#9fb2c4");
      if (half === 2) x.drawImage(v, 0, 0, 32, 16, 0, 0, 16, 16); else x.drawImage(v, half * 16, 0, 16, 16, 0, 0, 16, 16);
    }
    return (SNOWP[key] = c);
  }
  // ---- 16-bit pass: cast shadows (light from the upper left), tall sprites that overlap the row above, atmosphere
  const CAST = {};
  for (const n of ["wall", "window", "roof", "icewall", "whitewall"]) CAST[n] = [4, 2];
  for (const n of ["iwall"]) CAST[n] = [3, 3];
  for (const n of ["counter", "shelf", "fridge", "stove", "dresser", "sofa", "bed", "pew", "altar", "vanity", "tub", "column", "tap", "posterboard", "sink", "tv"]) CAST[n] = [2, 1];
  function castOf(ch) { if (ch == null) return null; const t = G.tiles[ch]; if (!t) return null; if ((t[0] === "wall" || t[0] === "window") && VIS && VIS.indoor) return CAST.iwall; return CAST[t[0]] || null; }
  function castOn(tx, ty, sx, sy) {
    const t = G.tiles[tileAt(tx, ty)]; if (!t || t[1] || t[0] === "door" || t[0] === "stairs" || t[0] === "hatch") return;
    const cw = castOf(tileAt(tx - 1, ty)), cn = castOf(tileAt(tx, ty - 1)); let corner = 0;
    if (!cw && !cn) { const cc = castOf(tileAt(tx - 1, ty - 1)); if (cc) corner = cc[0]; }
    if (cw || cn || corner) g.drawImage(GF.castShadow(cw ? cw[0] : 0, cn ? cn[1] : 0, corner), sx, sy);
  }
  // trees, lamp posts and mountains are 24px tall: the tile holds the bottom 16 rows, the top 8 are drawn over the row above
  function tallAt(tx, ty) {
    const c = tileAt(tx, ty), t = c != null && G.tiles[c]; if (!t) return null; const n = t[0];
    if (n === "tree" || n === "lamp") return n;
    if (n !== "mountain") return null;
    if (/^(dp_)?south_/.test(MID || "") || SIDES.some(([, dx, dy]) => "*iI".includes(tileAt(tx + dx, ty + dy) || "#"))) return "alpine";
    // desert rock reads as a butte; off the overworld a ridge is bare rock (no snow caps among the trees)
    return groundAround(tx, ty) === "sand" ? "mesa" : MID === "world" ? "mountain" : "crag";
  }
  // the ground a tree or bench stands on, from the ground around it ("" = grass): so a tree in a wheat field, a dirt yard,
  // the sand or a sidewalk doesn't sit in a square of lawn. Orthogonal neighbours count double; ring 2 only if ring 1 has none.
  const GROUND = { grass: "", flowers: "", forest: "", town: "", city: "", facility: "", airport: "", field: "field", dirt: "dirt", sand: "sand", ruin: "sand", snow: "snow", ice: "snow", sidewalk: "walk", road: "walk", crosswalk: "walk", puddle: "walk", leafpile: "" };
  function groundAround(tx, ty) {
    for (const r of [1, 2]) {
      const w = {}; let any = false;
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if ((!dx && !dy) || (r === 2 && Math.abs(dx) < 2 && Math.abs(dy) < 2)) continue;
        const t = G.tiles[tileAt(tx + dx, ty + dy)], k = t && GROUND[t[0]]; if (k == null) continue;
        w[k] = (w[k] || 0) + (r === 1 && (!dx || !dy) ? 2 : 1); any = true;
      }
      if (any) { let best = "", bw = -1; for (const k in w) if (w[k] > bw || (w[k] === bw && k === "")) { best = k; bw = w[k]; } return best; }
    }
    return "";
  }
  function drawTop(k, tx, ty, sx, sy) { g.drawImage(GF.tallCanvas(k, Math.floor(GF.hash(tx, ty, 1) * 8)), 0, 0, 16, 8, sx, sy - 8, 16, 8); }
  function drawTile(tx, ty, sx, sy, af) { drawTileBase(tx, ty, sx, sy, af); castOn(tx, ty, sx, sy); }
  function drawTileBase(tx, ty, sx, sy, af) {
    const c = tileAt(tx, ty), t = G.tiles[c]; if (!t) return;
    const name = t[0], v = Math.floor(GF.hash(tx, ty, 1) * 8);
    // tile-drawer registry: G.tileDrawers[name] = (X, t) => true when it drew the tile (t.base() draws the stock tile)
    const td = G.tileDrawers[name] || G.tileDrawers["ch:" + c];
    if (td && X && !td.busy) { let r; td.busy = true; try { r = td(X, { tx, ty, sx, sy, af, ch: c, name, v, g, base: () => { td.busy = true; drawTileBase(tx, ty, sx, sy, af); } }); } catch (e) { if (!hookErr["tile:" + name]) { hookErr["tile:" + name] = 1; console.error("tile drawer " + name, e); } } finally { td.busy = false; } if (r) return; }
    const st = VIS && VIS.style.get(tx + "," + ty);
    if (st && (name === "roof" || name === "wall" || name === "window" || name === "door")) {
      const pos = name === "roof" ? { top: tileAt(tx, ty - 1) !== "R", bottom: tileAt(tx, ty + 1) !== "R", left: tileAt(tx - 1, ty) !== "R", right: tileAt(tx + 1, ty) !== "R" } : null;
      g.drawImage(GF.buildingTile(name, st, v, pos), sx, sy);
      const sg = VIS.sign.get(tx + "," + ty); if (sg) g.drawImage(GF.signTile(sg.icon, sg), sx, sy);
      if (name !== "roof" && tileAt(tx, ty - 1) === "R") g.drawImage(GF.castShadow(0, 3, 0), sx, sy); // shade under the eaves
      return;
    }
    if ((name === "wall" || name === "window") && VIS && VIS.indoor) { const below = tileAt(tx, ty + 1); g.drawImage(GF.iwallTile(below != null && !"#W-V".includes(below), VIS.pal, v), sx, sy); return; }
    if (name === "iwall") { const below = tileAt(tx, ty + 1); g.drawImage(GF.iwallTile(below != null && below !== "-" && below !== "V", VIS.pal, v), sx, sy); return; }
    if (/^(dp_)?south_/.test(MID || "") && ((name === "car" && "*i".includes(tileAt(tx, ty + 1) || "")) || (name === "station" && MID === "dp_south_camp"))) {
      g.drawImage(GF.tileCanvas("snow", v, af), sx, sy);
      if (name === "station") { g.drawImage(snowProp("tent", 0), sx, sy); return; }
      const half = tileAt(tx + 1, ty) === c ? 0 : tileAt(tx - 1, ty) === c ? 1 : 2;
      g.drawImage(snowProp("cat", half), sx, sy); return;
    }
    if (name === "console") {
      const around = SIDES.map(([, dx, dy]) => { const n = tileAt(tx + dx, ty + dy); return n != null && G.tiles[n] && G.tiles[n][0]; });
      if (around.some((nn) => nn && (NAT[nn] || nn === "sidewalk" || nn === "road"))) {
        const kind = /yard|antenna|ridge|harrow|station|south_|cy_lookout|desert/.test(MID || "") ? "rack" : around.some((nn) => nn === "sidewalk" || nn === "road") ? "payphone" : "board";
        // stand the prop on the ground around it, not always on grass
        const gr = kind === "payphone" ? "" : groundAround(tx, ty), ground = gr ? "_" + gr : "";
        g.drawImage(GF.tileCanvas(kind + ground, v, af), sx, sy); return;
      }
    }
    if (name === "void" && SIDES.some(([, dx, dy]) => "*iI".includes(tileAt(tx + dx, ty + dy) || "#"))) { g.drawImage(GF.tileCanvas("chasm", v, af), sx, sy); return; }
    // furniture stands on the floor around it (not a square of wood on tile or carpet); neighbouring table tiles are one table
    if (ON_FLOOR.has(name)) {
      let nm = name; const fb = floorUnder(tx, ty);
      if (name === "table") { let jm = 0; SIDES.forEach(([, dx, dy], i) => { const n = tileAt(tx + dx, ty + dy); if (n != null && G.tiles[n] && G.tiles[n][0] === "table") jm |= 1 << i; }); if (jm) nm = "table_" + jm; }
      if (fb || nm !== name) { g.drawImage(GF.tileCanvas(nm, v, af, fb), sx, sy); return; }
    }
    if (name === "tree" || name === "bench") { const gr = groundAround(tx, ty); if (gr) { g.drawImage(GF.tileCanvas(name + "_" + gr, v, af), sx, sy); return; } }
    if (name === "mountain") { const k = tallAt(tx, ty), gr = k === "crag" ? groundAround(tx, ty) : ""; g.drawImage(GF.tileCanvas(k + (gr === "dirt" || gr === "field" ? "_" + gr : ""), v, af), sx, sy); return; }
    // indoors, standing water on a tiled floor is a flood, not a pool: the floor shows through it
    if (name === "water" && VIS && VIS.indoor && SIDES.some(([, dx, dy]) => tileAt(tx + dx, ty + dy) === "t")) {
      g.drawImage(GF.tileCanvas("tilefloor", v, af), sx, sy); g.globalAlpha = 0.6; g.drawImage(GF.tileCanvas("water", v, af), sx, sy); g.globalAlpha = 1;
      for (const [sd, dx, dy] of SIDES) if (tileAt(tx + dx, ty + dy) === "t") g.drawImage(GF.edgeTile(sd, "#cfcfc8"), sx, sy);
      return;
    }
    g.drawImage(GF.tileCanvas(name, v, af), sx, sy);
    if (name === "water") { for (const [sd, dx, dy] of SIDES) { const n = tileAt(tx + dx, ty + dy); if (n != null && n !== "~" && n !== "V" && G.tiles[n] && (NAT[G.tiles[n][0]] || G.tiles[n][0] === "tree")) g.drawImage(GF.shoreTile(sd, Math.floor(af / 2)), sx, sy); } }
    else if (NAT[name]) for (const [sd, dx, dy] of SIDES) { const n = tileAt(tx + dx, ty + dy); const nn = n != null && G.tiles[n] && G.tiles[n][0]; if (nn && NAT[nn] && nn !== name && NAT[nn] > NAT[name] && GF.terrainColor(nn)) g.drawImage(GF.edgeTile(sd, GF.terrainColor(nn)), sx, sy); }
  }

  function updateCamera() {
    const mw = M.tiles[0].length * TS, mh = M.tiles.length * TS;
    if (camOverride) { cam.x += (clampCamX(camOverride.x) - cam.x) * 0.12; cam.y += (clampCamY(camOverride.y) - cam.y) * 0.12; if (Math.abs(cam.x - clampCamX(camOverride.x)) < 0.6) cam.x = clampCamX(camOverride.x); if (Math.abs(cam.y - clampCamY(camOverride.y)) < 0.6) cam.y = clampCamY(camOverride.y); return; }
    const tx = mw <= W ? -(W - mw) / 2 : Math.max(0, Math.min(mw - W, player.px + 8 - W / 2));
    const ty = mh <= H ? -(H - mh) / 2 : Math.max(0, Math.min(mh - H, player.py + 8 - H / 2));
    // Modern: the camera eases after the player (post.js draws the fraction of a pixel, so it glides); Classic stays locked
    if (!MODERN() || camSnap || Math.abs(tx - cam.x) > 48 || Math.abs(ty - cam.y) > 48) { cam.x = tx; cam.y = ty; camSnap = false; }
    else { cam.x += (tx - cam.x) * 0.2; cam.y += (ty - cam.y) * 0.2; if (Math.abs(tx - cam.x) < 0.05) cam.x = tx; if (Math.abs(ty - cam.y) < 0.05) cam.y = ty; }
  }
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  const field = {
    update() {
      if (!busy) skimOn = false; // a conversation's skim ends with the conversation
      for (const n of npcs) updateNpc(n);
      if (player.moving) {
        const running = SET.alwaysRun ? !held.run : held.run;
        const sp = (running ? 2 : 1) * (S.driving ? 2 : 1); escSp = sp;
        const dx = Math.sign(player.tx * TS - player.px), dy = Math.sign(player.ty * TS - player.py);
        // never past the tile: Shift pressed mid-step (an odd pixel) used to overshoot and bounce in place forever
        player.px += dx * Math.min(sp, Math.abs(player.tx * TS - player.px)); player.py += dy * Math.min(sp, Math.abs(player.ty * TS - player.py));
        if (player.px === player.tx * TS && player.py === player.ty * TS) { player.moving = false; S.x = player.tx; S.y = player.ty; S.steps++; if (!player.scripted) onArrive(); }
        if (frame % 8 === 0) player.frame++;
        updateFollowers(sp);
      } else updateFollowers(1);
      if (!player.moving && !busy && layers[layers.length - 1] === field) {
        let d = null, best = -1; for (const k of ["up", "down", "left", "right"]) if (held[k] && (pressedAt[k] || 0) > best) { best = pressedAt[k] || 0; d = k; }
        if (!d) { player.turnT = 0; player.walking = false; }
        else {
          // A quick tap only turns you. Holding (or already walking) steps.
          if (d !== S.dir && !player.walking) { S.dir = d; player.turnT = 7; }
          else if (player.turnT > 0) player.turnT--;
          if (player.turnT <= 0) {
            S.dir = d; const [dx, dy] = DIRS[d]; const nx = S.x + dx, ny = S.y + dy;
            const carBlocked = S.driving && CAR_BLOCK.includes(tileAt(nx, ny) || "");
            // an escort (S.escort) never blocks the way: walk into her and she steps round behind you
            const esc = escortNpc(), inWay = npcAt(nx, ny), swap = !!esc && inWay === esc;
            if (!carBlocked && !solidAt(nx, ny) && !deadDoor(nx, ny) && (!inWay || swap) && !npcs.some((n) => n !== esc && n.moving && n.tx === nx && n.ty === ny)) { const ox = S.x, oy = S.y; followStep(S.x, S.y, S.dir); escortStep(ox, oy, swap); player.moving = true; player.walking = true; player.tx = nx; player.ty = ny; }
            else { player.walking = false; if (frame % 16 === 0) player.frame++; }
          }
        }
        if (hit("a")) interact();
        else if (hit("b")) openMenu();
      }
      updateCamera();
    },
    draw() { drawField(); },
  };
  function updateNpc(n) {
    if (!npcVisible(n)) return;
    if (n.moving) {
      const sp = n.esc ? escSp : 1, ddx = n.tx * TS - n.px, ddy = n.ty * TS - n.py;
      n.px += Math.sign(ddx) * Math.min(sp, Math.abs(ddx)); n.py += Math.sign(ddy) * Math.min(sp, Math.abs(ddy));
      if (n.px === n.tx * TS && n.py === n.ty * TS) { n.moving = false; n.x = n.tx; n.y = n.ty; }
      if (frame % (n.esc ? 8 : 10) === 0) n.frame++;
      return;
    }
    if (S.escort && n.def.id === S.escort) return; // walking with you: no wandering, no idle routine
    if (n.brain) { if (!busy) n.brain(n, X); return; } // idle behaviours from life.js (pace, loop, look, with, sleep...)
    if (!n.def.wander || busy) return;
    if (--n.wt > 0) return;
    n.wt = 80 + Math.random() * 160;
    const d = pick(Object.keys(DIRS)); const [dx, dy] = DIRS[d]; const nx = n.x + dx, ny = n.y + dy;
    n.dir = d;
    if (Math.abs(nx - n.def.x) > 2 || Math.abs(ny - n.def.y) > 2) return;
    if (solidAt(nx, ny) || npcAt(nx, ny) || (nx === S.x && ny === S.y) || (player.moving && nx === player.tx && ny === player.ty)) return;
    if ((M.warps || []).some((w) => w.x === nx && w.y === ny)) return;
    n.moving = true; n.tx = nx; n.ty = ny;
  }
  // ---- escort: one npc (S.escort, set by ["escort", id]) walks one step behind the party on its own map. On a map
  // change she stands beside you on arrival if that map has her; elsewhere she isn't there (she waits outside).
  let escSp = 1;
  function escortNpc() { return S && S.escort && M ? npcs.find((n) => n.def.id === S.escort && npcVisible(n)) || null : null; }
  function escortTail() { return followers.length && SET.follow && !S.noFollow && !S.driving ? followers[followers.length - 1] : null; }
  function snapNpc(e, x, y) { e.x = e.tx = x; e.y = e.ty = y; e.px = x * TS; e.py = y * TS; e.opx = null; e.opy = null; e.moving = false; }
  function placeEscort() {
    const e = escortNpc(); if (!e) return; e.esc = true;
    const t = escortTail() || { x: S.x, y: S.y };
    if (Math.abs(e.x - t.x) + Math.abs(e.y - t.y) === 1 && !(e.x === S.x && e.y === S.y)) return;
    const [bx, by] = DIRS[S.dir] || [0, 1];
    for (const [dx, dy] of [[-bx, -by], [by, bx], [-by, -bx], [bx, by]]) {
      const nx = t.x + dx, ny = t.y + dy;
      if (solidAt(nx, ny) || (nx === S.x && ny === S.y) || npcs.some((k) => k !== e && k.x === nx && k.y === ny && npcVisible(k)) || (M.warps || []).some((w) => w.x === nx && w.y === ny)) continue;
      snapNpc(e, nx, ny); e.dir = S.dir; return;
    }
  }
  function escortStep(ox, oy, swap) {
    const e = escortNpc(); if (!e) return; e.esc = true;
    if (e.moving) snapNpc(e, e.tx, e.ty);
    const t = swap ? null : escortTail(), to = t ? [t.x, t.y] : [ox, oy];
    if (e.x === to[0] && e.y === to[1]) return;
    if (Math.abs(e.x - to[0]) + Math.abs(e.y - to[1]) > 1) { snapNpc(e, to[0], to[1]); return; } // fell behind (a script moved you): catch up
    e.dir = to[0] > e.x ? "right" : to[0] < e.x ? "left" : to[1] > e.y ? "down" : "up";
    e.tx = to[0]; e.ty = to[1]; e.moving = true;
  }
  async function onArrive() {
    const wp = (M.warps || []).find((w) => w.x === S.x && w.y === S.y);
    if (wp && wp.closed && LIFE() && relaxed(() => LIFE().closedNow(wp.closed, S, X, MID)) && cond(wp.cond)) { await closedDoor(wp.closed); return; }
    if (wp) {
      if (cond(wp.cond)) { const g = GEN; busy++; try { S.driving = false; await warpTo(wp.to, wp.at || (wp.x2 != null ? wp.x2 : null), wp.at ? undefined : wp.y2); } finally { unbusy(g); } return; }
      if (wp.locked) { await runScriptId(wp.locked); return; }
    }
    if ((M.events || []).some((e) => stepHere(e) && cond(e.cond))) {
      const g = GEN; busy++;
      try { await checkStepEvents(); } finally { unbusy(g); }
      return;
    }
    let enc = M.encounters;
    if (enc && enc.zones) { const z = enc.zones.find((z) => S.x >= z.x && S.x < z.x + z.w && S.y >= z.y && S.y < z.y + z.h); if (z) enc = Object.assign({}, enc, z); }
    if (enc && enc.troops && enc.troops.length && !busy && !S.driving && S.calm > 0) S.calm--;
    else if (enc && enc.troops && enc.troops.length && !busy && !S.driving) {
      stepsSinceFight++;
      const tiles = enc.tiles || ".,F:s*i=\"";
      // Orion alone (Act II on, before the party grows back): about half the random fights, and only the smallest groups
      // the map has, so a solo stretch isn't a war of attrition
      const solo = S.party.length === 1 && S.act >= 2;
      // a breather after every fight, then the map's rate (a bit under it): about one fight per 30 steps on a 0.07 map
      if (tiles.includes(tileAt(S.x, S.y)) && stepsSinceFight > (solo ? 14 : 9) && Math.random() < (enc.rate || 0.06) * (solo ? 0.5 : 0.8) && !NOFIGHT) {
        stepsSinceFight = 0; const g = GEN; busy++;
        let pool = enc.troops;
        if (solo) { const size = (t) => (G.troops[t] ? troopList(G.troops[t]).length : 9), least = Math.min(...pool.map(size)); pool = pool.filter((t) => size(t) === least); }
        try { await battle(pick(pool), { random: true }); } finally { unbusy(g); }
      }
    }
  }
  async function interact() {
    const [dx, dy] = DIRS[S.dir]; let fx = S.x + dx, fy = S.y + dy;
    let n = npcAt(fx, fy);
    if (!n && tileAt(fx, fy) === "K") { n = npcAt(fx + dx, fy + dy); }
    if (n && n.asleep) { // asleep: their sleepTalk, or a line
      if (n.def.sleepTalk) await runScriptId(n.def.sleepTalk);
      else { const g0 = GEN; busy++; try { await say(null, LIFE() ? LIFE().nameOf(n.def._body || LIFE().personOf(n.def.id) || n.def.name) + " is asleep." : "Asleep."); } finally { unbusy(g0); } }
      return;
    }
    if (n && n.def.talk) {
      const back = { up: "down", down: "up", left: "right", right: "left" };
      const old = n.dir; n.dir = back[S.dir];
      await runScriptId(n.def.talk);
      if (!n.def.wander) n.dir = old === n.def.dir ? n.def.dir || old : old;
      return;
    }
    const ev = (M.events || []).find((e) => e.on === "act" && ((e.x === fx && e.y === fy) || (e.x === S.x && e.y === S.y)) && cond(e.cond))
      || (tileAt(fx, fy) === "K" ? (M.events || []).find((e) => e.on === "act" && e.x === fx + dx && e.y === fy + dy && cond(e.cond)) : null);
    if (ev && ev.closed && LIFE() && relaxed(() => LIFE().closedNow(ev.closed, S, X, MID))) { await closedDoor(ev.closed); return; }
    if (ev) { await runScriptId(ev.script); return; }
    if (deadDoor(fx, fy)) { AU.sfx("back"); await say(null, "It's locked."); return; }
    if (S.car && (MID === "world" || M.overworld)) { S.driving = !S.driving; AU.sfx(S.driving ? "ok" : "door"); showBanner(S.driving ? "Driving. Press A to park." : "Parked. Press A to get back in.", 90, "CAR"); }
  }

  function lookFor(id) { return G.looks[id] || G.looks.man1; }
  function playerLook() { const lead = S.party[0] ? G.party[S.party[0].id].look : "orion"; if (MID && /^south_/.test(MID) && G.looks.orion_parka && lead === "orion") return G.looks.orion_parka; return G.looks[lead]; }
  // soft shadows under people and the car, drawn before any sprite so they stay right whatever size the sprites are
  function footShadows(ox, oy, ppx, ppy) {
    const fs = GF.footShadow(12, 4), put = (x, y) => g.drawImage(fs, Math.round(x - ox) + 2, Math.round(y - oy) + 11);
    for (const n of npcs) if (npcVisible(n)) put(ip(n.opx, n.px), ip(n.opy, n.py));
    if (S.driving) g.drawImage(GF.footShadow(16, 5), Math.round(ppx - ox), Math.round(ppy - oy) + 11); else put(ppx, ppy);
    if (SET.follow && !S.driving && !S.noFollow) followers.forEach((f, i) => { const mem = S.party[i + 1]; if (!mem || (f.x === S.x && f.y === S.y && !f.moving && f.px === player.px && f.py === player.py)) return; put(ip(f.opx, f.px), ip(f.opy, f.py)); });
  }
  // time of day from the real sun where the current map is (life.js: night below -6 degrees, dawn/dusk -6..+6, day above);
  // ?tod=night|dusk|dawn|day forces the look for testing, ?hour=&dow=&date= pin the clock itself. Hook "tod" may change it.
  function timeOfDay() {
    const q = qs.get("tod"); if (q) return q;
    if (LIFE()) return filter("tod", LIFE().tod(X));
    if (isNight()) return "night"; const h = new Date().getHours(); return h >= 17 ? "dusk" : h < 7 ? "dawn" : "day";
  }
  const REGION = [[/^(dp_)?south_/, "#e4ecfc"], [/^lev_|desert/, "#fff0d8"], [/^rome_/, "#fff2de"], [/^dc_/, "#eef0f8"]];
  const GRADE = { night: "#4c5690", dusk: "#f2b898", dawn: "#e8d4e4" };
  function mulFill(col) { g.globalCompositeOperation = "multiply"; g.fillStyle = col; g.fillRect(0, 0, W, H); g.globalCompositeOperation = "source-over"; }
  function atmosphere(ox, oy, x0, y0, cols, rows, ppx, ppy) {
    const out = M.outdoor, south = /^(dp_)?south_/.test(MID || "");
    const tod = M.dark ? "night" : out && !S.tint ? timeOfDay() : "day";
    // weather first, so the grade tints the flakes too
    if (south && out && !window.WX) snowfall(ox, oy, MID === "dp_south_shelf");
    fire("draw:weather", ox, oy, tod, out);
    // (each full-screen pass costs fill-rate at 4K, so: at most one grade per frame, none indoors by day, the blizzard's haze stands in for it)
    const gr = out && !M.dark && !S.tint ? filter("grade", null, tod, out) : null;
    if (gr) { if (gr.mul) mulFill(gr.mul); }
    else if (tod === "day") { const r = REGION.find(([re]) => re.test(MID || "")); if (r && MID !== "dp_south_shelf") mulFill(r[1]); }
    else mulFill(M.dark && !out ? "#7a80b0" : GRADE[tod] || GRADE.night);
    if (gr ? gr.lamps > 0.03 : tod === "night" || tod === "dusk") {
      // lights: lamp heads, lit windows, glowing screens (additive, game-res banded glows)
      const amp = gr ? Math.round(gr.lamps * 20) / 20 : tod === "dusk" ? 0.55 : 1;
      const glows = [], q = (x, y, cv) => { const r = cv.width / 2; if (x > -r && y > -r && x < W + r && y < H + r) glows.push([cv, Math.round(x - r), Math.round(y - r)]); };
      const A = (a) => Math.round(a * amp * 100) / 100;
      for (let ty = y0; ty <= y0 + rows; ty++) for (let tx = Math.max(0, x0); tx < x0 + cols; tx++) {
        const c = tileAt(tx, ty), t = c != null && G.tiles[c]; if (!t) continue;
        const n = t[0], sx = tx * TS - ox, sy = ty * TS - oy;
        if (n === "lamp") { P(sx + 5, sy - 6, 6, 3, "#fff4c0"); P(sx + 5, sy - 6, 2, 2, "#ffffff"); q(sx + 8, sy - 4, GF.lampGlow(40, "#ffb45a", A(0.34), 12, "#fff0b0", A(0.5))); }
        else if (n === "window" && out && (M.litCond && M.litCond[tx + "," + ty] ? cond(M.litCond[tx + "," + ty]) : GF.hash(tx, ty, 9) < 0.78)) { /* M.litCond {"x,y": cond}: lit only when cond */ g.drawImage(GF.litWindow(GF.hash(tx, ty, 10) < 0.4 ? 1 : 0), sx, sy); q(sx + 8, sy + 9, GF.glow(16, "#ffb860", A(0.26))); }
        else if (n === "city" || n === "town" || n === "station") q(sx + 8, sy + 8, GF.glow(14, "#ffc870", A(0.3)));
        else if (n === "console" || n === "tv") q(sx + 8, sy + 6, GF.glow(14, "#70c8ff", A(0.22)));
      }
      if (glows.length) { g.globalCompositeOperation = "lighter"; for (const [cv, x, y] of glows) g.drawImage(cv, x, y); g.globalCompositeOperation = "source-over"; }
    }
    fire("draw:light", ox, oy, tod, out);
    if (M.dark) { const pw = W * 2, ph = H * 2; g.drawImage(GF.lightPool(pw, ph, out ? 110 : 96, "#04040f", out ? 0.3 : 0.36), Math.round(ppx - ox + 8 - pw / 2), Math.round(ppy - oy + 6 - ph / 2)); }
    const vga = gr ? Math.round(gr.vignette * 20) / 20 : tod === "night" ? 0.4 : south && out && MID === "dp_south_shelf" ? 0.25 : 0;
    if (vga > 0) {
      // vignette: only the 4 edge strips are drawn (the middle is empty)
      const v = GF.vignette(W, H, vga), ex = 40, ey = 32;
      g.drawImage(v, 0, 0, W, ey, 0, 0, W, ey); g.drawImage(v, 0, H - ey, W, ey, 0, H - ey, W, ey);
      g.drawImage(v, 0, ey, ex, H - ey * 2, 0, ey, ex, H - ey * 2); g.drawImage(v, W - ex, ey, ex, H - ey * 2, W - ex, ey, ex, H - ey * 2);
    }
  }
  // falling snow in two depths with camera parallax; a blizzard on the shelf
  function snowfall(ox, oy, storm) {
    const n = storm ? 240 : 110, wind = storm ? 1.7 : 0.22, fall = storm ? 0.8 : 0.33, Wd = W + 32, Hd = H + 32;
    for (let i = 0; i < n; i++) {
      const z = 0.55 + GF.hash(i, 3, 901) * 0.9, sway = Math.sin(frame * 0.03 + i * 1.7) * (storm ? 2 : 5);
      let x = GF.hash(i, 1, 901) * Wd + frame * wind * z - ox * z + sway, y = GF.hash(i, 2, 901) * Hd + frame * fall * z - oy * z;
      x = ((x % Wd) + Wd) % Wd - 16; y = ((y % Hd) + Hd) % Hd - 16;
      if (tileAt(Math.floor((x + ox) / TS), Math.floor((y + oy) / TS)) == null) continue; // no snow over the black past the map edge
      const big = z > 1.18; P(x, y, big ? 2 : 1, big ? 2 : 1, big ? "#ffffff" : "#d8e4f4");
      if (storm && big) P(x - 3, y, 3, 1, "rgba(255,255,255,0.45)");
    }
    if (storm) { g.fillStyle = "rgba(226,236,252,0.16)"; g.fillRect(0, 0, W, H); }
  }
  function drawField() {
    const cols = Math.ceil(W / TS) + 1, rows = Math.ceil(H / TS) + 1;
    const camX = ip(cam.ox, cam.x), camY = ip(cam.oy, cam.y), ox = Math.floor(camX), oy = Math.floor(camY);
    const wp = worldBegin();
    P(0, 0, W, H, "#000");
    const x0 = Math.floor(ox / TS), y0 = Math.floor(oy / TS);
    const af = Math.floor(frame / 20);
    for (let ty = y0; ty < y0 + rows; ty++) for (let tx = x0; tx < x0 + cols; tx++) {
      const c = tileAt(tx, ty); if (c == null || tx < 0) continue;
      drawTile(tx, ty, tx * TS - ox, ty * TS - oy, af);
    }
    fire("draw:ground", ox, oy, x0, y0, cols, rows);
    // sprites
    const spr = [];
    const ppx = ip(player.opx, player.px), ppy = ip(player.opy, player.py);
    for (const n of npcs) if (npcVisible(n)) { const nx = ip(n.opx, n.px), ny = ip(n.opy, n.py); spr.push({ y: ny, draw: () => drawActor("npc", n, lookFor(n.def.look), n.dir, n.moving ? n.frame : 0, nx - ox, ny - oy - 11 + (n.bob || 0)) }); }
    if (S.driving) spr.push({ y: ppy + 0.5, draw: () => g.drawImage(carCanvas(S.dir), Math.round(ppx - ox), Math.round(ppy - oy - 2)) });
    else spr.push({ y: ppy + 0.5, draw: () => drawActor("player", player, playerLook(), S.dir, player.moving ? player.frame : 0, ppx - ox, ppy - oy - 11) });
    if (SET.follow && !S.driving && !S.noFollow) followers.forEach((f, i) => { const mem = S.party[i + 1]; if (!mem || (f.x === S.x && f.y === S.y && !f.moving && f.px === player.px && f.py === player.py)) return; const fx = ip(f.opx, f.px), fy = ip(f.opy, f.py); f.id = mem.id; spr.push({ y: fy, draw: () => drawActor("follower", f, G.looks[G.party[mem.id].look], f.dir, f.moving ? f.frame : 0, fx - ox, fy - oy - 11) }); });
    fire("draw:sprites", spr, ox, oy);
    footShadows(ox, oy, ppx, ppy);
    for (let ty = y0; ty <= y0 + rows; ty++) for (let tx = Math.max(0, x0); tx < x0 + cols; tx++) { const k = tallAt(tx, ty); if (k) { const sx = tx * TS - ox, sy = ty * TS - oy; spr.push({ y: ty * TS - 0.25, draw: () => drawTop(k, tx, ty, sx, sy) }); } }
    spr.sort((a, b) => a.y - b.y).forEach((s) => s.draw());
    for (const e of actDoors) { if (!cond(e.cond)) continue; const ch = tileAt(e.x, e.y), t = G.tiles[ch]; if (!t || ["door", "stairs"].includes(t[0])) continue; const sx = e.x * TS - ox, sy = e.y * TS - oy; if (sx < -16 || sy < -16 || sx > W || sy > H) continue; g.drawImage(GF.tileCanvas(t[1] ? "door" : "hatch", 0, 0), sx, sy); }
    for (const e of chests) if (tileAt(e.x, e.y) === "E") {
      const sx = e.x * TS - ox, sy = e.y * TS - oy; if (sx < -16 || sy < -16 || sx > W || sy > H) continue;
      let bg = null; for (const [dx, dy] of [[0, 1], [-1, 0], [1, 0], [0, -1]]) { const n = tileAt(e.x + dx, e.y + dy); if (n && G.tiles[n] && !G.tiles[n][1]) { bg = [e.x + dx, e.y + dy]; break; } }
      if (bg) { const bc = G.tiles[tileAt(bg[0], bg[1])][0]; g.drawImage(GF.tileCanvas(bc, Math.floor(GF.hash(bg[0], bg[1], 1) * 8), 0), sx, sy); }
      g.drawImage(GF.chestTile(!cond(e.cond)), sx, sy);
    }
    fire("draw:world", ox, oy);
    atmosphere(ox, oy, x0, y0, cols, rows, ppx, ppy);
    for (const e of chests) if (cond(e.cond)) { const ph = (frame + e.x * 7 + e.y * 13) % 90; if (ph < 30) { const sx = e.x * TS - ox + 11, sy = e.y * TS - oy + 2, r = ph < 15 ? 1 : 2; P(sx - r, sy, r * 2 + 1, 1, "#fff8c0"); P(sx, sy - r, 1, r * 2 + 1, "#fff8c0"); } }
    for (const e of emotes) { const p = actorPos(e.who); if (!p) continue; const bx = Math.round(p.px - ox) + 4, by = Math.round(p.py - oy) - 24 - (e.t > 60 ? (70 - e.t) : 0) + 0; if (GF.emote) g.drawImage(GF.emote(e.kind), bx - 2, by); }
    if (S.tint && TINTS[S.tint]) { g.fillStyle = TINTS[S.tint]; g.fillRect(0, 0, W, H); }
    if (wp) {
      const out = !!M.outdoor && !M.dark, tod = M.dark ? "night" : out && !S.tint ? timeOfDay() : "day", sun = out && LIFE() && LIFE().sun ? LIFE().sun(MID) : null;
      worldEnd(wp, { tod, outdoor: out, dark: !!M.dark, t: frame, sub: [camX - ox, camY - oy], wx: out && window.WX && WX.current ? WX.current() : null, tilt: out ? 0.75 : 0.4,
        sun, mask: sun && sun.alt > -2 && !S.tint ? shadowMask(ox, oy, x0, y0, cols, rows) : null });
    }
    fire("draw:over", ox, oy);
    doorLabels(ox, oy);
    // banners
    if (enterBanner > 0 && M.name && layers.length <= 1) { const w = Math.ceil(tw(M.name)) + 16; g.globalAlpha = Math.min(1, enterBanner / 20); box((W - w) / 2, 8, w, 20); text(M.name, W / 2, 14, "#fff", true, 8, "center"); g.globalAlpha = 1; }
    else if (banner && banner.t > 0 && layers.length <= 1 && !busy) { banner.shown = (banner.shown || 0) + 1; const lines = wrap(banner.text, CH() - 1).flat().slice(0, 7); g.globalAlpha = Math.min(1, banner.t / 20); box(8, 8, W - 16, lines.length * 11 + 22); text(banner.title, 16, 13, "#ffd76a"); lines.forEach((l, i) => text(l, 16, 25 + i * 11)); g.globalAlpha = 1; }
    fire("draw:hud");
  }
  // a way through that isn't drawn as a door (an arch, a gap in a fence, a road off the edge of town) says where it goes
  // when you're close: "St. Brigid's Hall", with an arrow when it leads off the edge
  function doorLabels(ox, oy) {
    if (!M || MID === "world" || M.overworld || busy || layers.length > 1 || S.driving) return;
    const Wd = M.tiles[0].length, Hd = M.tiles.length, done = new Set();
    for (const w of M.warps || []) {
      if (done.has(w) || !cond(w.cond)) continue;
      const n = (G.tiles[tileAt(w.x, w.y)] || [""])[0]; if (n === "door" || n === "stairs" || n === "hatch") continue;
      // the whole opening (neighbouring warps to the same place) gets one label, at its middle
      const grp = [w], q = [w]; done.add(w);
      while (q.length) { const a = q.pop(); for (const b of M.warps) if (!done.has(b) && b.to === w.to && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1) { done.add(b); grp.push(b); q.push(b); } }
      const d = Math.min(...grp.map((v) => Math.abs(v.x - S.x) + Math.abs(v.y - S.y))); if (d > 3) continue;
      const cx = grp.reduce((t, v) => t + v.x, 0) / grp.length, cy = grp.reduce((t, v) => t + v.y, 0) / grp.length;
      const name = ((G.maps[w.to] || {}).name || w.to).replace(/^The /, "");
      const arrow = cx <= 1 ? "< " : cx >= Wd - 2 ? "" : cy <= 1 ? "^ " : "", tail = cx >= Wd - 2 ? " >" : cy >= Hd - 2 ? " v" : "";
      const label = arrow + name + tail, tw2 = tw(label) + 10;
      let px = Math.round(cx * TS - ox + 8 - tw2 / 2), py = Math.round(cy * TS - oy - 14);
      px = Math.max(2, Math.min(W - tw2 - 2, px)); py = Math.max(2, Math.min(H - 16, py));
      g.globalAlpha = d <= 1 ? 1 : d === 2 ? 0.8 : 0.5; box(px, py, tw2, 13); text(label, px + tw2 / 2, py + 3, "#ffd76a", false, 8, "center"); g.globalAlpha = 1;
    }
  }
  // one actor sprite; hook "sprite" (E4/X1 poses and gestures) may return a canvas or {canvas, dx, dy} instead of the stock frame
  function drawActor(kind, a, look, dir, fr, x, y) {
    let cv = null, dx = 0, dy = 0;
    if (G.hooks.sprite && G.hooks.sprite.length) for (const r of collect("sprite", { kind, actor: a, look, dir, frame: fr, pose: a.pose || (a.def && a.def.pose) || null, asleep: !!a.asleep })) { if (r) { if (r.canvas) { cv = r.canvas; dx = r.dx || 0; dy = r.dy || 0; } else cv = r; break; } }
    g.drawImage(cv || GF.charCanvas(look, dir, fr), Math.round(x + dx), Math.round(y + dy));
  }

  // ------------------------------------------------------------------ scripts
  const GAMEOVER = { gameover: true }; let GEN = 0;
  const unbusy = (g) => { if (g === GEN) busy = Math.max(0, busy - 1); };
  async function runScriptId(id) {
    const s = G.scripts[id]; if (!s) { console.warn("missing script", id); return; }
    const g = GEN; busy++;
    try { await run(s); afterScript(id); } catch (e) { if (e !== GAMEOVER) throw e; } finally { unbusy(g); }
  }
  // a script finished: calendar beats (G.calendar.beats[id], story day only) and the "scriptEnd" hook
  function afterScript(id) {
    if (LIFE()) { const b = LIFE().afterScript(S, id, cond); if (b) { fire("beat", id, b); if (b.day != null) fire("dayChange", S.day); } }
    fire("scriptEnd", id);
  }
  async function runCmds(cmds) { const g0 = GEN; busy++; try { await run(cmds); } catch (e) { if (e !== GAMEOVER) throw e; } finally { unbusy(g0); } }
  let ENDED = false, QUIET = null;
  async function run(cmds) {
    for (let ci = 0; ci < cmds.length; ci++) { const c = cmds[ci];
      if (ENDED) return;
      const [op, a, b, d] = c;
      // registered commands (G.cmd) run first, so engine files can add commands or replace one (X.builtin(c) runs the stock one)
      if (G.cmd[op]) { await G.cmd[op](c.slice(1), X, c); continue; }
      await builtin(c, cmds, ci);
    }
  }
  async function builtin(c, cmds, ci) {
    { const [op, a, b, d] = c;
      switch (op) {
        case "say": await say(a, fmt(b)); break;
        case "choice": { const i = await choose(fmt(a), b.map((o) => fmt(o[0])), d && d.aim ? Math.max(0, aimAt(b)) : 0); await run(b[i][1]); break; }
        case "set": S.flags[a] = true; break;
        case "unset": delete S.flags[a]; break;
        case "if": if (cond(a)) await run(b); else if (d) await run(d); break;
        case "give": { const n = b || 1; S.inv[a] = (S.inv[a] || 0) + n; const it = G.items[a]; const line = `${it.kind === "key" ? "Added to the Ledger: " : "Got "}${it.name}${n > 1 ? " x" + n : ""}.`; if (QUIET) { QUIET.push(it.name + (n > 1 ? " x" + n : "")); break; } AU.sfx("item"); await say(null, line); break; }
        case "take": if (!(S.inv[a] > 0)) { for (const x of Object.values(S.mem || {})) for (const sl in x.equip || {}) if (x.equip[sl] === a) { x.equip[sl] = null; S.inv[a] = 1; break; } } S.inv[a] = Math.max(0, (S.inv[a] || 0) - (b || 1)); if (!S.inv[a]) delete S.inv[a]; break;
        case "gold": S.gold = Math.max(0, S.gold + a); if (a > 0) { AU.sfx("item"); await say(null, `Got $${a}.`); } break;
        case "join": if (!S.party.some((p) => p.id === a)) { const lv = Math.max(1, S.party[0] ? S.party[0].lv : 1); const nm = makeMember(a, lv); S.party.push(nm); starterKit(nm); nm.hp = maxHp(nm); nm.mp = maxMp(nm); if (S.party.length > 4) S.party.splice(1, 1); resetFollowers(); AU.sfx("levelup"); showBanner(`${G.party[a].name} joins the party.`, 120, "PARTY"); } break;
        case "leave": { const i = S.party.findIndex((p) => p.id === a); if (i > 0) { S.party.splice(i, 1); resetFollowers(); if (!QUIET) await say(null, `${G.party[a].name} left the party.`); } break; }
        case "battle": { const r = await battle(a, b || {}); if (r === "gameover") throw GAMEOVER; break; }
        case "warp": await warpTo(a, b, d); break;
        case "act": { const prevAct = S.act; S.act = a; S.actTitle = b || ""; if (LIFE() && a !== prevAct) { LIFE().enterAct(S, a); fire("actChange", a, prevAct); } } if (!AUTO) { fadeA = 0; fadeTo = 0; } await actCard(a, b || ""); if (!AUTO) { fadeA = 1; fadeTo = 1; const nx = cmds[ci + 1]; if (!(nx && (nx[0] === "card" || nx[0] === "act"))) await fade(0); } if (M && M.music) AU.play(M.music); pendingAuto = true; break;
        case "objective": { const nw = fmt(a); if (S.objective && S.objective !== nw) { const st = S.story || (S.story = []); st.push({ t: S.objective, act: S.act, day: S.day }); if (st.length > 40) st.shift(); } S.objective = nw; showBanner(S.objective); break; } // S.story: the trail of past objectives (Journal > Story so far)
        case "note": showBanner(fmt(a), 150, "SIDE QUEST"); break;
        case "heal": for (const m of S.party) { m.hp = maxHp(m); m.mp = maxMp(m); } AU.sfx("heal"); break;
        case "inn": await inn(a); break;
        case "shop": await shop(a); break;
        case "save": await savePrompt(); break;
        case "music": if (a === "none") AU.stop(); else AU.play(a); break;
        case "sfx": AU.sfx(a); break;
        case "shake": shakeT = 20; if (!AUTO) await wait(20); break;
        case "flash": flashT = 12; if (!AUTO) await wait(12); break;
        case "fade": if (!AUTO) { await fade(1); await wait(20); await fade(0); } break;
        case "wait": if (!AUTO) await wait((a || 500) / 16.7); break;
        case "call": if (G.scripts[a]) { await run(G.scripts[a]); afterScript(a); } break;
        case "npc": S.npcOv[a] = b; break;
        case "card": if (!AUTO) { await fade(1); fadeA = 0; fadeTo = 0; await card(fmt(a)); fadeA = 1; fadeTo = 1; const nx = cmds[ci + 1]; if (!(nx && (nx[0] === "card" || nx[0] === "act"))) await fade(0); } break;
        case "learn": { if (addLearned(a, b)) { if (QUIET) { QUIET.push(`${G.party[a].name}: ${G.skills[b].name}`); break; } AU.sfx("levelup"); await say(null, `${G.party[a].name} learned ${G.skills[b].name}.`); } break; }
        case "ending": await ending(); throw GAMEOVER;
        case "move": await scriptMove(a, b, d && d.wait === false ? false : true); break;
        case "face": if (a === "player") S.dir = b; else { const n = npcs.find((x) => x.def.id === a); if (n) n.dir = b; } break;
        case "emote": emote(a, b); if (!AUTO) await wait(40); break;
        case "portrait": S.portraits[a] = b; break;
        case "quest": {
          const q = G.quests[a] || { name: a }; const cur = S.quests[a] || (S.quests[a] = { state: "active", log: [] });
          if (d) cur.log.push(d);
          // inside a quiet scene, or while a tender track plays, quest news is shown without the fanfare; quiet scenes hold it to the end
          const hush = QUIET || /^(sad|leah|night|credits|final|wonder)$/.test(AU.current || "");
          if (b === "start") { cur.state = "active"; if (QUIET) QUIET.quests.push(["NEW QUEST", q.name]); else { if (!hush) AU.sfx("item"); showBanner(q.name, 120, "NEW QUEST"); } }
          else if (b === "done") { if (cur.state !== "done") { cur.state = "done"; if (QUIET) QUIET.quests.push(["QUEST COMPLETE", q.name]); else { if (!hush) AU.sfx("levelup"); queueQuestBanner(q.name); } } }
          else if (b === "fail") cur.state = "fail";
          break;
        }
        case "discipline": { const x = ms(a); if (!x.discs.includes(b) && G.disciplines[b]) { x.discs.push(b); if (!x.cur) x.cur = b; if (QUIET) QUIET.push(`${G.party[a].name}: ${G.disciplines[b].name} Discipline`); else { AU.sfx("levelup"); await say(null, `${G.party[a].name} learned the ${G.disciplines[b].name} Discipline.`); if (!S.flags.sy_disc_tip) { S.flags.sy_disc_tip = true; await say(null, `A Discipline is a way of working. Fights earn it DP, and DP opens its skills. Switch Disciplines from the menu (${document.body.classList.contains("touch") ? "B" : "X or Esc"}), under Discipline.`); } } const m = S.party.find((p) => p.id === a); if (m) for (const [need, sk] of G.disciplines[b].skills || []) if (need <= 0) addLearned(a, sk); } break; }
        case "pan": await panTo(a, b); break;
        case "tint": S.tint = a === "none" ? null : a; break;
        case "sleep": if (!AUTO) { await fade(1); AU.sfx("heal"); await wait(50); } for (const m of S.party) { m.hp = maxHp(m); m.mp = maxMp(m); } if (LIFE()) LIFE().sleep(S); else S.day = (S.day || 1) + 1; fire("dayChange", S.day); if (!AUTO) await fade(0); break;
        case "counter": S.counters[a] = (S.counters[a] || 0) + (b == null ? 1 : b); break;
        case "minigame": await minigame(a, b); break;
        case "bestiary": S.bestiary[a] = S.bestiary[a] || 0; break;
        case "credits": await credits(); break;
        case "car": S.car = !!a; if (!a) S.driving = false; break;
        case "resolve": ms(a).rskill = b; break;
        case "followers": S.noFollow = !a; break;
        // ["lead", id]: the Journal's Leads page remembers what someone said about where and when (no banner, no sound)
        case "lead": S.leads = S.leads || {}; if (!S.leads[a]) S.leads[a] = Object.keys(S.leads).length + 1; break;
        // ["escort", npcId] / ["escort", null]: that npc walks one step behind the party on its own map (a walk together)
        case "escort": S.escort = a || null; placeEscort(); break;
        // ["calm", n]: the next n steps on encounter maps can't start a random fight (used after sad scenes). Saved, survives warps.
        case "calm": S.calm = Math.max(S.calm || 0, a | 0); break;
        case "quiet": if (a) { if (!QUIET) { QUIET = []; QUIET.quests = []; } } else if (QUIET) { const got = QUIET, qs = QUIET.quests || []; QUIET = null; if (got.length) { await say(null, "Noted: " + got.join(", ") + "."); } for (const [t, n] of qs) { if (t === "QUEST COMPLETE") queueQuestBanner(n); else showBanner(n, 120, t); } } break;
        default: console.warn("unknown op", op);
      }
    }
  }
  // a door or act event closed for the hour (warp.closed / event.closed): knock (choice + script), a script, or a line
  async function closedDoor(c) {
    const g0 = GEN; busy++;
    try {
      // when the sign on the door doesn't already say its hours, say when it opens next ("Opens tomorrow at 6 AM.")
      const opens = (msg) => { if (/\d/.test(msg) || !LIFE() || !LIFE().reopen) return msg; let r = null; try { r = relaxed(() => LIFE().reopen(c, S, X, MID)); } catch (e) {} return r ? `${msg} Opens ${r.text}.` : msg; };
      if (c && c.knock && G.scripts[c.knock]) { const i = await choose(opens(fmt(c.prompt || "It's locked.")), ["Knock", "Leave"]); if (i === 0) await runScriptId(c.knock); }
      else if (c && c.script && G.scripts[c.script]) await runScriptId(c.script);
      else { AU.sfx("back"); await say(null, opens(fmt((c && c.say) || "It's locked."))); }
      // the first closed door of the game: what the real clock does and doesn't decide (once, ever)
      if (!S.flags.__tip_clock) { S.flags.__tip_clock = true; showBanner("Arden keeps real hours: shops close and people go home. The main story never waits on the clock; only side errands do. The Journal says when to come back.", 300, "TIP"); }
    } finally { unbusy(g0); }
  }
  async function inn(price) {
    if (AUTO) return;
    const i = await choose(`Rest for $${price}? You have $${S.gold}.`, ["Rest", "Not now"]);
    if (i !== 0) return;
    if (S.gold < price) { await say(null, "Not enough money."); return; }
    S.gold -= price; if (LIFE()) LIFE().sleep(S); else S.day = (S.day || 1) + 1; fire("dayChange", S.day); await fade(1); AU.sfx("heal"); for (const m of S.party) { m.hp = maxHp(m); m.mp = maxMp(m); } await wait(40); await fade(0);
    await say(null, "You slept. Everyone is rested.");
  }

  // ------------------------------------------------------------------ save / load
  function saveGame(auto, slot) { try { S.savedAt = Date.now(); localStorage.setItem(auto ? AUTO_KEY : SLOT(slot || 1), JSON.stringify(S)); return true; } catch (e) { return false; } }
  function loadSave() {
    let best = null;
    for (const k of [AUTO_KEY, SLOT(1), SLOT(2), SLOT(3), SAVE_KEY]) { try { const s = JSON.parse(localStorage.getItem(k) || "null"); if (s && (!best || (s.savedAt || 0) > (best.savedAt || 0))) best = s; } catch (e) {} }
    return best;
  }
  async function savePrompt() {
    if (AUTO) return;
    const n = await pickSlot(true); if (n < 0) return;
    if (saveGame(false, n)) { AU.sfx("item"); await say(null, `Saved to slot ${n}.`); } else await say(null, "The game can't save here.");
  }

  // ------------------------------------------------------------------ shop
  async function shop(id) {
    if (AUTO) { if (!G.shops[id]) throw new Error("no shop " + id); return; }
    const stock = G.shops[id] || [];
    for (;;) {
      const goldBox = push({ update() {}, draw() { box(W - 96, 6, 90, 20); text("$" + S.gold, W - 88, 12, "#ffd76a"); } });
      const i = await list({ x: 8, y: 8, w: 96, items: [{ label: "Buy" }, { label: "Sell" }, { label: "Leave" }] });
      if (i === 0) {
        for (;;) {
          const j = await list({ x: 8, y: 40, w: W - 16, title: "Buy", rows: 8, items: stock.map((s) => ({ label: G.items[s].name, right: "$" + G.items[s].price, disabled: S.gold < G.items[s].price })),
            draw2: (k) => { const it = G.items[stock[k]]; if (it) { box(8, H - 46, W - 16, 40); wrap(it.desc || "", CH())[0].slice(0, 2).forEach((l, n) => text(l, 16, H - 38 + n * 11)); text("Have " + (S.inv[stock[k]] || 0), W - 72, H - 16, "#9ab"); } } });
          if (j < 0) break;
          const it = G.items[stock[j]]; S.gold -= it.price; S.inv[stock[j]] = (S.inv[stock[j]] || 0) + 1; AU.sfx("item");
        }
      } else if (i === 1) {
        for (;;) {
          const sell = Object.keys(S.inv).filter((k) => G.items[k] && G.items[k].kind !== "key");
          if (!sell.length) { await say(null, "Nothing to sell."); break; }
          const j = await list({ x: 8, y: 40, w: W - 16, title: "Sell", rows: 8, items: sell.map((s) => ({ label: `${G.items[s].name} x${S.inv[s]}`, right: "$" + Math.floor((G.items[s].price || 0) / 2) })) });
          if (j < 0) break;
          const k = sell[j]; S.gold += Math.floor((G.items[k].price || 0) / 2); S.inv[k]--; if (!S.inv[k]) delete S.inv[k]; AU.sfx("item");
        }
      }
      pop(goldBox);
      if (i === 2 || i < 0) return;
    }
  }

  // ------------------------------------------------------------------ field menu
  const partyRowH = () => (S.party.length >= 3 ? 21 : 30);
  function partyPanel(x, y, w, sel) {
    // three or more: two-line rows (HP and FO side by side, current values), so the objective under it keeps room to say where
    const rh = partyRowH(), h = S.party.length * rh + 10; box(x, y, w, h);
    S.party.forEach((m, i) => {
      const yy = y + 6 + i * rh, hpc = m.hp <= 0 ? "#f66" : m.hp < maxHp(m) / 4 ? "#fc6" : "#fff";
      g.drawImage(GF.charCanvas(G.looks[G.party[m.id].look], "down", 0), x + 6, yy + 2);
      text(G.party[m.id].name, x + 26, yy + 2, sel === i ? "#ffd76a" : "#fff"); text("Lv" + m.lv, x + w - 40, yy + 2, "#cde");
      if (rh < 30) { text(`HP ${m.hp}`, x + 26, yy + 11, hpc); text(`FO ${m.mp}`, x + 26 + 8 * (4 + String(m.hp).length), yy + 11, "#9cf"); return; }
      text(`HP ${m.hp}/${maxHp(m)}`, x + 26, yy + 12, hpc);
      text(`FO ${m.mp}/${maxMp(m)}`, x + 26, yy + 21, "#9cf");
    });
  }
  // the picker covers the whole party panel (x 96-248) it opens over, so no half-hidden numbers peek out beside it
  async function pickMember(title) {
    return list({ x: 8, y: 8, w: 240, title, items: S.party.map((m) => ({ label: G.party[m.id].name, right: `${m.hp}/${maxHp(m)}` })) });
  }
  function applyItemField(itemId, m) {
    const e = G.items[itemId].effect || {};
    if (e.revive) { if (m.hp > 0) return false; m.hp = Math.ceil(maxHp(m) * e.revive); return true; }
    if (m.hp <= 0 && (e.hp || e.mp)) return false;
    if (e.hp) { if (m.hp >= maxHp(m)) return false; m.hp = Math.min(maxHp(m), m.hp + e.hp); }
    if (e.mp) { if (m.mp >= maxMp(m) && !e.hp) return false; m.mp = Math.min(maxMp(m), m.mp + e.mp); }
    return true;
  }
  async function openMenu() {
    busy++;
    // side panel: party, objective, then money/act, the local weekday and time (real clock), story day and playtime
    const side = push({ update() {}, draw() {
      partyPanel(106, 8, 142, -1);
      const bh = LIFE() ? 50 : 36, by = H - 8 - bh;
      // the objective gets the whole width to the right of the menu on a wide screen, so the "where" part isn't cut off
      if (S.objective) { const room = Math.max(1, Math.min(4, Math.floor((by - 4 - (S.party.length * partyRowH() + 22) - 14) / 10))), ow = W >= 300 ? W - 112 : 142; let ol = wrap(S.objective, Math.floor((ow - 12) / 8)).flat(); if (ol.length > room) { ol = ol.slice(0, room); ol[room - 1] = ol[room - 1].slice(0, Math.floor((ow - 12) / 8) - 3) + "..."; } box(106, by - 6 - ol.length * 10 - 14, ow, ol.length * 10 + 14); ol.forEach((l, n) => text(l, 112, by - 6 - ol.length * 10 - 8 + n * 10, "#ffe8a0")); }
      box(106, by, 142, bh); text(`$${S.gold}`, 114, by + 8, "#ffd76a"); text("ACT " + ROMAN[S.act], 240 - ("ACT " + ROMAN[S.act]).length * 8, by + 8, "#9aa8d8");
      if (LIFE()) { const lb = LIFE().label(S, X); text(`${lb.wd} ${lb.time}`, 114, by + 20, "#e8e0c0"); text("Day " + lb.day, 114, by + 32, "#cde"); const tt = fmtTime(S.time); text(tt, 240 - tt.length * 8, by + 32, "#8a90a8"); }
      else text(fmtTime(S.time), 114, by + 20, "#cde");
    } });
    let sel = 0;
    for (;;) {
      const anyDisc = S.party.some((m) => ms(m.id).discs.length), anyGear = Object.keys(S.inv).some((k) => G.items[k] && ["weapon", "armor", "charm"].includes(G.items[k].kind)) || Object.values(S.mem || {}).some((x) => Object.values(x.equip || {}).some(Boolean));
      const entries = [["Items", itemsMenu], anyGear && ["Equip", equipMenu], ["Skills", skillsMenu], anyDisc && ["Discipline", disciplineMenu], ["Journal", journal], ["History", historyView], ["Ledger", ledger], Object.keys(S.bestiary).length && ["Noise", noiseIndex], ["Status", statusMenu], ["Save", savePrompt], ["Settings", settingsMenu], ["Quit", quitMenu], ["Close", null]].filter(Boolean);
      // plugin entries (hook "menu" returns {label, run, right, disabled, close, after}); Talk comes from life.js
      for (const e of collect("menu")) { const at = e.after ? entries.findIndex((x) => x[0] === e.after) + 1 : entries.length - 4; entries.splice(Math.max(0, at), 0, [e.label, e.run, e]); }
      const i = await list({ x: 4, y: 8, w: 100, start: Math.min(sel, entries.length - 1), items: entries.map((e) => ({ label: e[0], disabled: !!(e[2] && e[2].disabled), color: e[2] && e[2].right ? "#ffe8a0" : undefined })) });
      if (i >= 0 && entries[i][2] && entries[i][2].close) { pop(side); busy--; await entries[i][1](); return; }
      sel = Math.max(0, i);
      if (i < 0 || !entries[i][1]) break;
      if ((await entries[i][1]()) === QUIT) { pop(side); busy--; if (S.party && S.party.length) saveGame(true); await fade(1); restart(); return; }
    }
    pop(side); busy--;
  }
  // Quit from the pause menu. Progress is autosaved first, so Continue on the title picks up right here.
  const DESKTOP = !!(window.chrome && window.chrome.webview);
  const QUIT = { quit: true };
  async function quitMenu() {
    const items = [{ label: "Quit to title" }, DESKTOP && { label: "Quit game" }, { label: "Cancel" }].filter(Boolean);
    const qx = Math.round(W / 2 - 80);
    const box2 = push({ update() {}, draw() { P(0, 0, W, H, "rgba(0,0,0,0.55)"); box(qx, 60, 160, 38); text("Your progress is saved", qx + 8, 68, "#cde"); text("when you quit.", qx + 8, 80, "#cde"); } });
    const j = await list({ x: qx + 20, y: 102, w: 128, items });
    pop(box2);
    if (j < 0 || items[j].label === "Cancel") return;
    if (items[j].label === "Quit game") { if (S.party && S.party.length) saveGame(true); window.chrome.webview.postMessage("quit"); return; }
    return QUIT;
  }
  const fmtTime = (t) => { const s = Math.floor(t / 60); return `${Math.floor(s / 3600)}:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`; };
  async function itemsMenu() {
    for (;;) {
      const ids = Object.keys(S.inv).filter((k) => G.items[k] && G.items[k].kind === "use");
      if (!ids.length) { await say(null, "No items."); return; }
      const j = await list({ x: 8, y: 8, w: W - 16, title: "Items", rows: 9, items: ids.map((k) => ({ label: G.items[k].name, right: "x" + S.inv[k] })),
        draw2: (k) => { const it = G.items[ids[k]]; if (it) { box(8, H - 40, W - 16, 34); wrap(it.desc || "", CH())[0].slice(0, 2).forEach((l, n) => text(l, 16, H - 32 + n * 11)); } } });
      if (j < 0) return;
      const id = ids[j], e = G.items[id].effect || {};
      if (e.hpAll) { S.party.forEach((m) => { if (m.hp > 0) m.hp = Math.min(maxHp(m), m.hp + e.hpAll); }); use(id); AU.sfx("heal"); continue; }
      if (e.cure && !e.hp && !e.mp && !e.revive) { await say(null, "Use that in a fight."); continue; }
      const side = push({ update() {}, draw() { partyPanel(96, 8, 152, -1); } });
      const t = await pickMember("Use on");
      pop(side);
      if (t < 0) continue;
      if (applyItemField(id, S.party[t])) { use(id); AU.sfx("heal"); } else AU.sfx("back");
    }
  }
  function use(id) { S.inv[id]--; if (!S.inv[id]) delete S.inv[id]; }
  async function skillsMenu() {
    const who = await pickMember("Whose skills?"); if (who < 0) return;
    const m = S.party[who];
    for (;;) {
      const sk = m.skills;
      const j = await list({ x: 8, y: 8, w: W - 16, title: G.party[m.id].name + " FO " + m.mp + "/" + maxMp(m), rows: 8, items: sk.map((s) => ({ label: G.skills[s].name, right: G.skills[s].mp, disabled: !["heal"].includes(G.skills[s].type) || m.mp < G.skills[s].mp || m.hp <= 0 })),
        draw2: (k) => { const s = G.skills[sk[k]]; if (s) { box(8, H - 40, W - 16, 34); wrap(s.desc || "", CH())[0].slice(0, 2).forEach((l, n) => text(l, 16, H - 32 + n * 11)); } } });
      if (j < 0) return;
      const s = G.skills[sk[j]];
      const targets = s.target === "allies" ? S.party : null;
      if (targets) { targets.forEach((t) => { if (t.hp > 0) t.hp = Math.min(maxHp(t), t.hp + Math.round(stat(m, "wit") * s.power)); }); m.mp -= s.mp; AU.sfx("heal"); continue; }
      const t = await pickMember("Heal who?"); if (t < 0) continue;
      const tm = S.party[t]; if (tm.hp <= 0 || tm.hp >= maxHp(tm)) { AU.sfx("back"); continue; }
      tm.hp = Math.min(maxHp(tm), tm.hp + Math.round(stat(m, "wit") * s.power)); m.mp -= s.mp; AU.sfx("heal");
    }
  }
  async function ledger() {
    const keys = Object.keys(S.inv).filter((k) => G.items[k] && G.items[k].kind === "key");
    const items = [{ label: "Current objective" }].concat(keys.map((k) => ({ label: G.items[k].name })));
    let cur = 0;
    const view = push({ update() {}, draw() {
      box(8, 128, W - 16, H - 134);
      // the investigation's age, stated as a measurement (story day 1 is the Monday of 03:17:12)
      const str = cur === 0 ? `Day ${S.day || 1} since 03:17:12.
` + (S.objective || "Nothing written down yet.") : G.items[keys[cur - 1]].desc || "";
      wrap(str, CH()).flat().slice(0, 6).forEach((l, n) => text(l, 16, 136 + n * 11));
    } });
    await list({ x: 8, y: 8, w: W - 16, rows: 8, title: "Ledger: Act " + ROMAN[S.act] + " " + S.actTitle, items, onMove: (i) => (cur = i) });
    pop(view);
  }
  async function statusMenu() {
    const who = await pickMember("Status"); if (who < 0) return;
    const m = S.party[who], d = G.party[m.id];
    await new Promise((res) => push({ update() { if (hit("a") || hit("b")) { pop(this); res(); } }, draw() {
      box(8, 8, W - 16, H - 16);
      g.drawImage(GF.charCanvas(G.looks[d.look], "down", Math.floor(frame / 20)), 20, 20);
      text(d.name, 44, 20, "#ffd76a"); text(d.cls + "  Lv " + m.lv, 44, 32);
      const xx = ms(m.id); if (xx.cur && G.disciplines[xx.cur]) text("Discipline: " + G.disciplines[xx.cur].name, 120, 20, "#9cf");
      const rows = [["HP", `${m.hp}/${maxHp(m)}`], ["Focus", `${m.mp}/${maxMp(m)}`], ["Attack", stat(m, "atk")], ["Defense", stat(m, "def")], ["Wit", stat(m, "wit")], ["Speed", stat(m, "spd")], ["EXP", m.exp], ["Next", EXPN(m.lv) - m.exp]];
      rows.forEach(([k, v], i) => { text(k, 24, 54 + i * 12, "#9ab"); text(String(v), 120, 54 + i * 12); });
      text("Skills", 24, 158, "#ffd76a");
      m.skills.forEach((s, i) => text(G.skills[s].name, 24 + (i % 2) * 112, 170 + Math.floor(i / 2) * 11, "#cde"));
    } }));
  }

  // ------------------------------------------------------------------ battle
  let BV = null; // battle view state
  function bgFor() {
    const mus = (M && M.music) || "field";
    if (/^south_/.test(MID || "") || mus === "ice") return ["#a8c8e8", "#e8f0f8", "#cfe0f0"];
    if (mus === "city") return ["#3a3a58", "#5a5a70", "#6a6a74"];
    if (mus === "lab" || mus === "dungeon" || mus === "tense") return ["#101020", "#202038", "#2a2a40"];
    if (mus === "old") return ["#c89a5a", "#e8c88a", "#c8a870"];
    if (mus === "church") return ["#2a1a2a", "#4a2a3a", "#5a3a3a"];
    if (M && M.dark) return ["#0a0a2a", "#1a1a3a", "#2a3a2a"];
    return ["#6aa8e8", "#a8d0f0", "#4a8a3a"];
  }
  function bmsg(t) { BV.msg = t; }
  // painted battle backdrops: [scene, variant, seed] from the map (region, indoor/outdoor, time of day) and the troop's own bg
  const OUTDOOR_T = new Set(["grass", "field", "tree", "forest", "mountain", "water", "road", "dirt", "sand", "snow", "icewall", "ice", "fence", "flowers", "lamp", "sidewalk", "roof", "town", "city", "facility", "port", "airport", "ruin", "station", "bench", "car", "boundary"]);
  const outdoorCache = {};
  function mapOutdoor() {
    if (outdoorCache[MID] != null) return outdoorCache[MID];
    let o = 0, n = 0; for (const row of (M && M.tiles) || []) for (const ch of row) { const t = G.tiles[ch]; if (!t) continue; n++; if (OUTDOOR_T.has(t[0])) o++; }
    return (outdoorCache[MID] = n > 0 && o / n > 0.45);
  }
  function sceneFor(tbg) {
    const id = MID || "", mus = (M && M.music) || "field", out = mapOutdoor(), dark = !!(M && M.dark);
    let k;
    if (tbg === "white" || id === "south_glass" || id === "south_white") k = "white";
    else if (tbg === "ice" || /^(south_|sx_|dp_south)/.test(id) || mus === "ice" || mus === "south") k = id === "sx_crevasse" ? "icecave" : out ? "south" : "office";
    else if (id === "dc_garage") k = "garage";
    else if (/^dc_/.test(id) || mus === "city") k = out ? "city" : /stacks|vault|archive/.test(id) ? "archive" : "office";
    else if (/^lev_/.test(id)) k = out ? "levant" : "sandstone";
    else if (mus === "church") k = "church";
    else if (/^(rome_|ow_)/.test(id) || mus === "old" || mus === "rome") k = /undercroft|cistern/.test(id) ? "vault" : out ? "rome" : "stone";
    else if (/^desert_/.test(id)) k = out ? "desert" : "house";
    else if (/machine|steam|basement|gate_hut/.test(id)) k = "machine";
    else if (/echo_chamber|the_drop|cy_answer/.test(id)) k = "thread";
    else if (/^(cy_arch_b|cp_records)|forty_gigs|cy_storage|cy_wkrd|library|morgue|courier/.test(id)) k = "archive";
    // outdoors, the sky comes from the clock (v below) or a dark map, never from a tense music track: a sunny yard at 8 AM fought under stars
    else if (out) k = dark ? "night" : mus === "town" ? "town" : "rural";
    else k = mus === "home" || /attic/.test(id) ? "house" : mus === "lab" || mus === "night" ? "office" : /dungeon|tense/.test(mus) ? "machine" : "house";
    if (tbg === "night" && out) k = "night";
    if (tbg === "dungeon" && ["town", "rural", "house", "office"].includes(k)) k = "archive";
    let tod = "day"; try { tod = timeOfDay(); } catch (e) {}
    const open = ["town", "rural", "city", "rome", "levant", "desert", "south"].includes(k);
    const v = open ? (dark || tod === "night" ? "night" : tod === "dusk" || tod === "dawn" ? "dusk" : "day") : k === "house" ? (dark || tod === "night" ? "night" : "day") : dark && k !== "garage" ? "dim" : "day";
    return [k, v, k === "house" ? (GF.strSeed ? GF.strSeed(id) % 97 : 0) : 0];
  }
  // hit effects: slash (physical), spark (fact/logic/evidence), glow (faith/warmth), frost (cold), heal (rising), pulse (status)
  function fx(target, type, color) {
    if (!BV) return; const cx = target.sx + (target.sw || 16) / 2, cy = target.sy + (target.sh || 16) / 2; BV.fx.push({ x: cx, y: cy, t: 0, type, color: color || "#fff" });
    // Modern: a burst of sparks that fly, fall and fade (drawn in the world pass, so they bloom)
    if (MODERN() && (type === "slash" || type === "spark" || type === "frost")) { const n = type === "spark" ? 18 : 12, col = type === "frost" ? "#dff" : color || "#fff";
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = 0.8 + Math.random() * 2.2; (BV.parts = BV.parts || []).push({ x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, t: 0, life: 18 + Math.random() * 14, c: Math.random() < 0.35 ? "#fff" : col }); } }
  }
  function drawFx() {
    for (const f of BV.fx) {
      f.t++; const k = f.t / 22;
      g.globalAlpha = Math.max(0, 1 - k);
      if (f.type === "slash") { for (let i = -1; i <= 1; i++) { const off = i * 5; g.strokeStyle = f.color; g.lineWidth = 2; g.beginPath(); g.moveTo(f.x - 10 + off + k * 4, f.y - 12 + k * 4); g.lineTo(f.x + 10 + off - k * 4, f.y + 12 - k * 4); g.stroke(); } }
      else if (f.type === "spark") { for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, r = 4 + k * 22; P(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r, 2, 2, f.color); } }
      else if (f.type === "glow") { g.fillStyle = f.color; g.beginPath(); g.arc(f.x, f.y, 4 + k * 20, 0, Math.PI * 2); g.fill(); }
      else if (f.type === "frost") { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, r = 6 + k * 14; P(f.x + Math.cos(a) * r - 1, f.y + Math.sin(a) * r - 1, 3, 3, "#dff"); P(f.x + Math.cos(a) * r * 0.5, f.y + Math.sin(a) * r * 0.5, 1, 1, "#fff"); } }
      else if (f.type === "heal") { for (let i = 0; i < 6; i++) P(f.x - 8 + i * 3, f.y + 8 - k * 26 - (i % 2) * 5, 2, 3, "#8f8"); }
      else if (f.type === "pulse") { g.strokeStyle = f.color; g.lineWidth = 1; g.beginPath(); g.arc(f.x, f.y, 6 + k * 16, 0, Math.PI * 2); g.stroke(); }
      g.globalAlpha = 1;
    }
    BV.fx = BV.fx.filter((f) => f.t < 22);
    if (BV.parts) { for (const q of BV.parts) { q.t++; q.x += q.vx; q.y += q.vy; q.vy += 0.12; q.vx *= 0.97; g.globalAlpha = Math.max(0, 1 - q.t / q.life); P(q.x, q.y, q.t < 6 ? 2 : 1, q.t < 6 ? 2 : 1, q.c); } g.globalAlpha = 1; BV.parts = BV.parts.filter((q) => q.t < q.life); }
  }
  const KIND_FX = { fact: ["spark", "#ffe880"], logic: ["spark", "#9cf"], evidence: ["spark", "#fca"], faith: ["glow", "rgba(255,230,160,0.6)"], warmth: ["glow", "rgba(255,170,120,0.6)"], cold: ["frost", "#dff"] };
  // short kind names for skill lists and target info, in the kind's hit colour
  const KIND_TAG = { fact: ["FACT", "#ffe880"], logic: ["LOGIC", "#9cf"], evidence: ["EVID", "#fca"], faith: ["FAITH", "#ffe6a0"], warmth: ["WARM", "#ffaa78"], cold: ["COLD", "#dff"] };
  // battle pacing: Settings > Battle speed (Slow/Normal/Fast); A skips a pause, holding A runs the turn at triple speed
  const bspd = () => [1.4, 1, 0.5][(SET.battle || 2) - 1] || 1;
  async function bwait(n) { n = Math.round(n * bspd()); if (BV) BV.pressA = false; for (let i = 0; i < n; i++) { if (BV && BV.pressA) { BV.pressA = false; break; } if (held.a) i += 2; await wait(1); } }
  const bw = (n) => wait(Math.max(1, Math.round(n * bspd() * (held.a ? 0.5 : 1))));
  // teaching tips: once per save each (S.flags.__tip_*), in their own gold-edged box, held until A is pressed
  function tipOnce(flag, txt) { if (!BV || S.flags[flag]) return; S.flags[flag] = true; (BV.tipQ = BV.tipQ || []).push(txt); }
  async function flushTips() { while (BV && BV.tipQ && BV.tipQ.length) { BV.tip = BV.tipQ.shift(); AU.sfx("cursor"); let n = 0; for (;;) { await wait(1); n++; if (BV.pressA) { BV.pressA = false; if (n > 20) break; } } BV.tip = null; AU.sfx("ok"); } }
  const STATUS_TIP = { rattled: "RATTLED: may hesitate and lose a turn. It wears off; Chamomile settles it.", static: "STATIC: loses a little HP every turn. A Grounding Strap clears it.",
    blind: "BLIND: a Fight misses half the time. Skills still land. Eye Drops clear it.", doubt: "DOUBT: ATK and WIT are down. It wears off; an Antacid settles it.", sure: "SURE: hits land hard more often, and doubt can't get in." };
  // ---- boss vocabulary (enemy/skill data keys; see Design/audit/W-C.md)
  // skill.windup: "text"  the move takes a turn to gather (text shows, then skill.tell stays up until it lands). Guard halves
  //                       it; a hit on a weakness stops it unless skill.brk === false.
  // skill.stack/cap       a buff that multiplies onto itself (cap, default 2.5).   skill.type "summon": skill.summon id, skill.max alive.
  // enemy.plain/plainTag  kindless hits (Fight too) are multiplied by plain.     enemy.strip: [kinds]  those kinds knock its buffs off.
  // enemy.fedBy/feed      recovers feed x max HP each round while a foe with id fedBy stands.
  // enemy.pattern/announce acts in this order (skill ids or "fight"); announce shows the next one.
  // enemy.phases: [{at, msg, weak, resist, skills, pattern, buff, turns, summon, n, cast}]  once each, when HP falls to at x max.
  function mkFoe(id, hm) { const d = G.enemies[id], hp = Math.round(d.hp * hm); return Object.assign({}, d, { id, isFoe: true, maxhp: hp, hp, buffs: {}, flash: 0, status: {}, weak: (d.weak || []).slice(), resist: (d.resist || []).slice(), skills: (d.skills || []).slice(), ph: 0, turn: 0, charge: null }); }
  function learnKind(t, w, kind) { if (!t.isFoe || !kind) return; S.kinds = S.kinds || {}; const a = S.kinds[t.id] || (S.kinds[t.id] = []); if (!a.includes(w + ":" + kind)) a.push(w + ":" + kind); }
  function knownKinds(f) { const a = (S.kinds && S.kinds[f.id]) || []; return { w: (f.weak || []).filter((k) => a.includes("w:" + k)), r: (f.resist || []).filter((k) => a.includes("r:" + k)) }; }
  function foeTargets(f, sk) {
    if (sk.target === "enemies") return living();
    if (sk.target === "self") return [f];
    if (sk.target === "ally" || sk.target === "allies") { const hurt = BV.foes.filter((x) => x.hp > 0).sort((a, b) => a.hp / a.maxhp - b.hp / b.maxhp); return sk.target === "allies" ? hurt : [hurt[0]]; }
    return [pick(living())];
  }
  function foeDown(f) { f.dying = 20; f.charge = null; for (const x of BV.foes) if (x.summoner === f && x.hp > 0) { x.hp = 0; x.dying = 20; } }
  async function summon(f, id, n) {
    for (let k = 0; k < (n || 1); k++) {
      if (!G.enemies[id]) return;
      const s = mkFoe(id, BV.hm); Object.assign(s, { summoner: f, exp: 0, gold: 0, dp: 0, drop: null });
      const c = GF.enemyCanvas(id, s.colors, s.size || 1); s.sw = c.width; s.sh = c.height;
      const bxo = Math.round((W - 256) * 0.35), maxX = 204 + Math.round((W - 256) * 0.8) - 18 - s.sw, cx = f.sx + f.sw / 2, cy = f.sy + f.sh / 2;
      const busyR = BV.foes.filter((x) => x.hp > 0 || x.dying > 0);
      let best = null, bd = 1e9;
      for (let y = 22; y + s.sh <= 140; y += 6) for (let x = bxo + 4; x <= maxX; x += 6) {
        if (busyR.some((o) => x < o.sx + o.sw + 4 && x + s.sw + 4 > o.sx && y < o.sy + o.sh + 4 && y + s.sh + 4 > o.sy)) continue;
        const d = Math.hypot(x + s.sw / 2 - cx, y + s.sh / 2 - cy); if (d < bd) { bd = d; best = [x, y]; }
      }
      if (!best) return;
      s.sx = best[0]; s.sy = best[1]; s.flash = 14; BV.foes.push(s); if (S.bestiary[id] == null) S.bestiary[id] = 0;
      AU.sfx("encounter"); fx(s, "pulse", "#f96"); bmsg(f.summonMsg || `${s.name} joins in.`); await bwait(40);
    }
  }
  async function checkPhase(f) {
    const ps = f.phases; if (!ps || f.hp <= 0) return;
    while (f.ph < ps.length && f.hp <= f.maxhp * ps[f.ph].at) {
      const p = ps[f.ph++];
      flashT = 6; f.flash = 14; AU.sfx("encounter"); fx(f, "pulse", "#ffd76a");
      if (p.msg) { bmsg(p.msg); await bwait(75); }
      if (p.weak) f.weak = p.weak.slice(); if (p.resist) f.resist = p.resist.slice();
      if (p.skills) f.skills = p.skills.slice(); if (p.pattern) { f.pattern = p.pattern; f.turn = 0; }
      if (p.buff) { for (const k in p.buff) f.buffs[k] = { m: p.buff[k], t: p.turns || 3 }; popup(f, "UP", "#6cf"); await bw(16); }
      if (p.summon) await summon(f, p.summon, p.n);
      if (p.cast && G.skills[p.cast]) await doAction({ type: "skill", skill: p.cast, t: foeTargets(f, G.skills[p.cast]), u: f, forced: true }, BV.foes);
      bmsg("");
    }
  }
  // after a party hit lands on a foe: a weakness stops a gathering move; a strip kind knocks its buffs off; HP phases
  async function afterHit(t, kind, weak) {
    if (!t.isFoe || t.hp <= 0) return;
    if (weak && t.charge && G.skills[t.charge] && G.skills[t.charge].brk !== false) {
      t.charge = null; popup(t, "STOPPED", "#ffd76a"); AU.sfx("crit"); bmsg(t.stopMsg || `${t.name} loses its place.`); await bwait(45);
      tipOnce("__tip_stop", "A hit on a weakness stopped it. Whatever a foe is gathering, the right kind of skill can stop.");
    }
    if (kind && t.strip && t.strip.includes(kind) && Object.keys(t.buffs).some((k) => t.buffs[k].m > 1)) {
      for (const k in t.buffs) if (t.buffs[k].m > 1) delete t.buffs[k];
      popup(t, "EXPOSED", "#ffd76a"); AU.sfx("crit"); bmsg(t.stripMsg || `${t.name} loses its cover.`); await bwait(45);
    }
    await checkPhase(t);
  }
  // numbers rise from a third of the way down a foe (clear of a boss's HP bar); two pops at once stack instead of overlapping
  function popup(target, txt, color) { const x = target.sx + (target.sw || 16) / 2, y0 = target.sy + (target.isFoe ? Math.min(14, Math.round((target.sh || 16) / 3)) : 0);
    const near = BV.pops.filter((p) => Math.abs(p.x - x) < 24 && p.t > 28).length; BV.pops.push({ x, y: y0 + near * 10, t: 40, txt: String(txt), color }); }
  function eStat(e, k) { let v = e[k]; if (e.buffs[k]) v *= e.buffs[k].m; if (e.status && e.status.doubt && (k === "atk" || k === "wit")) v *= 0.75; return Math.max(1, Math.floor(v)); }
  const bStat = (u, k) => (u.isFoe ? eStat(u, k) : stat(u, k));
  const bName = (u) => (u.isFoe ? u.name : G.party[u.id].name);
  const bMax = (u) => (u.isFoe ? u.maxhp : maxHp(u));

  async function battle(troopId, opts) {
    opts = opts || {};
    const prevMusic = AU.current;
    const troopDef = G.troops[troopId]; if (!troopDef) { console.warn("no troop", troopId); return "win"; }
    const troop = troopList(troopDef);
    if (AUTO) return "win";
    AU.sfx("encounter");
    for (let i = 0; i < 6; i++) { flashT = 4; await wait(4); }
    const counts = {};
    // Difficulty scales with party size (tuned 11/17 with tools/balance.js, GEAR=low: K_HP=7 K_BOSS=0.6 K_DMG=1.4).
    // Solo = authored stats. Full party: normal foes 7x HP, bosses 4.2x HP, foe damage x1.4.
    const pf = (S.party.length - 1) / 3, hm = opts.boss ? (1 + 6 * pf) * (1 - 0.4 * pf) : 1 + 3.5 * pf;
    const foes = troop.map((id) => { counts[id] = (counts[id] || 0) + 1; return mkFoe(id, hm); });
    const seen = {};
    foes.forEach((f) => { if (counts[f.id] > 1) { seen[f.id] = (seen[f.id] || 0) + 1; f.name = f.name + " " + "ABCD"[seen[f.id] - 1]; } });
    // layout
    const big = foes.filter((f) => f.size === 2).length;
    let lx = 12;
    foes.forEach((f, i) => { const c = GF.enemyCanvas(f.id, f.colors, f.size || 1); f.sw = c.width; f.sh = c.height; });
    const totalW = foes.reduce((a, f) => a + f.sw + 6, 0);
    const bxo = Math.round((W - 256) * 0.35); if (totalW <= 150) { lx = Math.max(8, 80 - totalW / 2) + bxo; foes.forEach((f) => { f.sx = lx; f.sy = 88 - f.sh / 2 - (f.size === 2 ? 0 : 0); lx += f.sw + 6; }); }
    else foes.forEach((f, i) => { f.sx = 10 + bxo + (i % 2) * 64 + (i > 1 ? 24 : 0); f.sy = i < 2 ? 40 : 96; });
    const preFight = S.party.map((m) => ({ hp: m.hp, mp: m.mp })), preInv = JSON.stringify(S.inv), preRes = S.party.map((m) => ms(m.id).resolve || 0);
    S.party.forEach((m, i) => { m.buffs = {}; m.status = {}; m.guard = false; m.sx = 204 + Math.round((W - 256) * 0.8); m.sy = 66 + i * 20; m.sw = 16; m.flash = 0; m.fwd = 0; });
    foes.forEach((f) => (f.status = {}));
    const BGS = { city: ["#3a3a58", "#5a5a70", "#6a6a74"], field: ["#6aa8e8", "#a8d0f0", "#4a8a3a"], ice: ["#a8c8e8", "#e8f0f8", "#cfe0f0"], dungeon: ["#101020", "#202038", "#2a2a40"], church: ["#2a1a2a", "#4a2a3a", "#5a3a3a"], desert: ["#e8b878", "#f0d8a0", "#d8b070"], night: ["#0a0a2a", "#1a1a3a", "#2a3a2a"], white: ["#f4f6fa", "#eef2f8", "#e4eaf2"] };
    BV = { fx: [], foes, msg: "", pops: [], bg: (troopDef.bg && BGS[troopDef.bg]) || bgFor(), scene: sceneFor(troopDef.bg), boss: !!opts.boss, active: -1, cursorOn: null, t: 0, kd: 0.55 + 0.85 * pf, hm, runs: 0 };
    // async waits run after the tick that clears key edges, so the view notes an A press here for bwait/tips to read
    const view = push({ update() { BV.t++; if (edge.has("a")) BV.pressA = true; }, draw: drawBattle });
    AU.play(troopDef.music || (opts.boss ? "boss" : "battle"));
    const names = [...new Set(troop.map((id) => G.enemies[id].name))];
    for (const id of troop) if (S.bestiary[id] == null) S.bestiary[id] = 0;
    bmsg(names.join(", ") + (troop.length > 1 ? " appear!" : " appears!")); await bwait(50); bmsg("");
    tipOnce("__tip_battle", "Skill costs FO (focus) and hits harder. Many Noise are weak to one kind of skill. Item > Coffee heals."); await flushTips();
    let result = null;
    while (!result) {
      // gather commands
      const acts = [];
      for (let i = 0; i < S.party.length; i++) {
        const m = S.party[i]; if (m.hp <= 0) continue;
        m.guard = false; BV.active = i; m.fwd = 8;
        const a = await partyCommand(m, opts);
        m.fwd = 0;
        if (a === "back") { // re-pick previous member
          let j = i - 1; while (j >= 0 && S.party[j].hp <= 0) j--;
          if (j >= 0) { acts.pop(); i = j - 1; } else i = i - 1;
          continue;
        }
        if (a.type === "run") {
          BV.active = -1;
          if (opts.noRun || opts.boss) { bmsg("No running from this one."); await bwait(40); bmsg(""); acts.push({ type: "nothing", u: m }); continue; }
          const ps = living().reduce((s, x) => s + stat(x, "spd"), 0) / living().length, es = foes.filter((f) => f.hp > 0).reduce((s, f) => s + f.spd, 0) / foes.filter((f) => f.hp > 0).length;
          // the faster side usually wins the chase; every failed try makes the next one likelier
          if (Math.random() < Math.max(0.35, Math.min(0.95, 0.6 + (ps - es) / 60 + 0.2 * BV.runs))) { bmsg("Got away."); AU.sfx("back"); await bwait(30); result = "run"; break; }
          BV.runs++; bmsg("Couldn't get away!"); await bwait(40); bmsg(""); acts.length = 0; i = S.party.length; break;
        }
        acts.push(Object.assign(a, { u: m }));
      }
      BV.active = -1;
      if (result) break;
      for (const f of foes) if (f.hp > 0) acts.push(enemyAct(f));
      // Guard goes first; a gathered move lands last, so everyone gets a turn to brace or to stop it
      acts.forEach((a) => (a.init = bStat(a.u, "spd") * rnd(0.75, 1.25) + (a.type === "guard" ? 100 : 0) - (a.landed ? 100 : 0)));
      acts.sort((a, b) => b.init - a.init);
      BV.order = acts; BV.oi = 0; // the turn-order bar (Modern) shows who's acting and who's next
      for (const a of acts) {
        BV.oi = acts.indexOf(a);
        if (a.u.hp <= 0) continue;
        await doAction(a, foes);
        if (foes.every((f) => f.hp <= 0)) { result = "win"; break; }
        if (living().length === 0) { result = "lose"; break; }
      }
      BV.order = null;
      for (const u of [...S.party, ...foes]) for (const k in u.buffs) if (--u.buffs[k].t <= 0) delete u.buffs[k];
      if (!result) for (const u of [...S.party, ...foes]) {
        if (u.hp > 0 && u.status && u.status.static) { const dmg = Math.max(1, Math.round(bMax(u) * 0.08)); u.hp = Math.max(0, u.hp - dmg); popup(u, dmg, "#9cf"); await bw(10); if (u.hp <= 0) { if (u.isFoe) foeDown(u); bmsg(`${bName(u)} shorts out.`); await bwait(25); } else if (u.isFoe) await checkPhase(u); }
        if (u.status) for (const k in u.status) if (--u.status[k] <= 0) delete u.status[k];
      }
      // a foe fed by another (fedBy) recovers at the end of every round while the feeder stands
      if (!result) for (const f of foes) if (f.hp > 0 && f.fedBy && foes.some((x) => x.hp > 0 && x.id === f.fedBy)) {
        const h = Math.max(1, Math.round(f.maxhp * (f.feed || 0.05))); f.hp = Math.min(f.maxhp, f.hp + h); popup(f, h, "#6f6"); fx(f, "heal"); AU.sfx("heal");
        bmsg(f.feedMsg || `${f.name} recovers.`); await bwait(45); bmsg("");
      }
      if (!result && foes.every((f) => f.hp <= 0)) result = "win";
      if (!result && living().length === 0) result = "lose";
    }
    let ret = result;
    if (result === "win") {
      AU.play("victory");
      for (const m of S.party) { m.status = {}; m.buffs = {}; m.guard = false; } // nothing from the fight lingers on the panel
      // random fights come ~40% less often than they used to (field step check), so each is worth that much more
      const exp = Math.round(foes.reduce((s, f) => s + f.exp, 0) * 1.25 * (opts.random ? 1.6 : 1)), gold = Math.round(foes.reduce((s, f) => s + f.gold, 0) * (opts.random ? 1.4 : 1));
      const dp = foes.reduce((s, f) => s + (f.dp != null ? f.dp : Math.max(1, Math.ceil(f.exp / 6))), 0) * (opts.boss ? 2 : 1);
      for (const f of foes) S.bestiary[f.id] = (S.bestiary[f.id] || 0) + 1;
      S.gold += gold; pendingAuto = true;
      bmsg(`Won! ${exp} EXP, $${gold}.`); await bwait(70);
      for (const m of S.party) {
        m.exp += m.hp > 0 ? exp : Math.ceil(exp * 0.75);
        while (m.exp >= EXPN(m.lv)) {
          m.exp -= EXPN(m.lv); const oh = maxHp(m), om = maxMp(m); m.lv++; m.hp += maxHp(m) - oh; m.mp += maxMp(m) - om;
          AU.sfx("levelup"); bmsg(`${G.party[m.id].name} is now level ${m.lv}!`); await bwait(55);
          for (const s of learnUpTo(m)) { bmsg(`${G.party[m.id].name} learned ${G.skills[s].name}.`); await bwait(55); }
        }
        for (const s of gainDP(m, dp)) { AU.sfx("levelup"); bmsg(`${G.party[m.id].name} learned ${G.skills[s].name}!`); await bwait(55); }
      }
      for (const f of foes) if (f.drop && Math.random() < (f.drop.chance || 0.2) && G.items[f.drop.item]) { S.inv[f.drop.item] = (S.inv[f.drop.item] || 0) + 1; bmsg(`Found ${G.items[f.drop.item].name}.`); AU.sfx("item"); await bwait(50); }
    } else if (result === "lose") {
      if (opts.lose === "continue") { for (const m of S.party) m.hp = Math.max(1, m.hp); bmsg("You fall back..."); await bwait(60); }
      else {
        AU.sfx("die"); bmsg("The party falls."); await bwait(70);
        const k = await choose("The thread slips. Try that fight again?", ["Try again", "Give up"]);
        if (k === 0) { S.party.forEach((m, i) => { const pf = preFight[i] || { hp: maxHp(m), mp: maxMp(m) }; m.hp = Math.max(pf.hp, Math.ceil(maxHp(m) / 2)); m.mp = Math.max(pf.mp, Math.ceil(maxMp(m) / 2)); m.status = {}; m.buffs = {}; ms(m.id).resolve = preRes[i]; }); /* a retry is the fight again as you walked into it, not a free inn: HP/FO as they were, but never under half */ S.inv = JSON.parse(preInv); pop(view); BV = null; return battle(troopId, opts); }
        pop(view); BV = null; await gameOver(); return "gameover";
      }
    }
    for (const m of S.party) { m.buffs = {}; m.guard = false; m.status = {}; }
    await fade(1); pop(view); BV = null; if (prevMusic) AU.play(prevMusic); else if (M && M.music) AU.play(M.music); await fade(0);
    return ret;
  }
  async function partyCommand(m, opts) {
    for (;;) {
      const x = ms(m.id), rs = x.rskill || G.party[m.id].resolve, full = (x.resolve || 0) >= 100 && rs && G.skills[rs];
      const labels = ["Fight", "Skill", "Item", "Guard", "Run"].concat(full ? ["Resolve"] : []);
      let i = await list({ x: 4, y: full ? 142 : 152, w: 110, h: full ? 78 : 68, start: full ? 5 : 0, items: labels.map((l, k) => ({ label: l, color: k === 5 ? "#ffd76a" : null })), cancel: true });
      if (i < 0) return "back";
      if (i === 5) { const sk = G.skills[rs]; const t = await pickTarget(sk.target, m); if (t) return { type: "skill", skill: rs, t, resolve: true }; continue; }
      if (i === 0) { const alive = BV.foes.filter((f) => f.hp > 0); const t = alive.length === 1 ? [alive[0]] : await pickTarget("enemy", m); if (t) return { type: "fight", t }; }
      if (i === 1) {
        if (!m.skills.length) continue;
        const j = await list({ x: 4, y: 100, w: W - 8, rows: 8, h: 120, items: m.skills.map((s) => ({ label: G.skills[s].name.slice(0, 24), right: G.skills[s].mp, disabled: m.mp < G.skills[s].mp })),
          draw2: (k) => { const s = G.skills[m.skills[k]]; if (s) { box(4, 76, W - 8, 24); const kt = s.kind ? KIND_TAG[s.kind] : null, room = Math.floor((W - 24) / 8) - 7 - (kt ? kt[0].length + 1 : 0);
            text(`${s.mp} FO  ${(s.desc || "").slice(0, Math.max(10, room))}`, 12, 84, "#cde"); if (kt) text(kt[0], W - 12, 84, kt[1], true, 8, "right"); } } });
        if (j < 0) continue;
        const sk = G.skills[m.skills[j]];
        const t = await pickTarget(sk.target, m); if (t) return { type: "skill", skill: m.skills[j], t };
      }
      if (i === 2) {
        const ids = Object.keys(S.inv).filter((k) => G.items[k] && G.items[k].kind === "use");
        if (!ids.length) { bmsg("No items."); await bwait(30); bmsg(""); continue; }
        const j = await list({ x: 4, y: 100, w: W - 8, rows: 8, h: 120, items: ids.map((k) => ({ label: G.items[k].name, right: "x" + S.inv[k] })), /* what it does, as the skill list shows: the flavour sentences go first when the line is short, so "Restores 45 HP." stays */ draw2: (k) => { const it = G.items[ids[k]]; if (!it) return; box(4, 76, W - 8, 24); const room = Math.floor((W - 24) / 8); let d = String(it.desc || ""); while (d.length > room && /\. \S/.test(d)) d = d.slice(d.indexOf(". ") + 2); text(d.slice(0, room), 12, 84, "#cde"); } });
        if (j < 0) continue;
        const e = G.items[ids[j]].effect;
        const t = await pickTarget(e.hpAll || e.cureAll ? "allies" : e.revive ? "ally_any" : "ally", m); if (t) return { type: "item", item: ids[j], t };
      }
      if (i === 3) return { type: "guard" };
      if (i === 4) return { type: "run" };
    }
  }
  function pickTarget(kind, m) {
    if (kind === "self") return Promise.resolve([m]);
    if (kind === "enemies") return Promise.resolve(BV.foes.filter((f) => f.hp > 0));
    if (kind === "enemy" && BV.foes.filter((f) => f.hp > 0).length === 1) return Promise.resolve([BV.foes.find((f) => f.hp > 0)]);
    if (kind === "allies") return Promise.resolve(S.party.filter((p) => p.hp > 0));
    return new Promise((res) => {
      const pool = kind === "enemy" ? BV.foes.filter((f) => f.hp > 0) : kind === "ally_any" ? S.party : S.party.filter((p) => p.hp > 0);
      let i = 0;
      BV.cursorOn = pool[0];
      push({ update() {
        if (hit("down") || hit("right")) { i = (i + 1) % pool.length; AU.sfx("cursor"); }
        if (hit("up") || hit("left")) { i = (i - 1 + pool.length) % pool.length; AU.sfx("cursor"); }
        BV.cursorOn = pool[i];
        if (hit("a")) { AU.sfx("ok"); pop(this); BV.cursorOn = null; res([pool[i]]); }
        else if (hit("b")) { AU.sfx("back"); pop(this); BV.cursorOn = null; res(null); }
      }, draw() {} });
    });
  }
  function enemyAct(f) {
    if (f.charge && G.skills[f.charge]) { const id = f.charge; f.charge = null; return { type: "skill", skill: id, t: foeTargets(f, G.skills[id]), u: f, landed: true }; }
    const plan = (id) => { const sk = G.skills[id]; if (!sk) return null; if (sk.windup) return { type: "windup", skill: id, u: f }; return { type: "skill", skill: id, t: foeTargets(f, sk), u: f }; };
    if (f.pattern && f.pattern.length) { const id = f.pattern[f.turn++ % f.pattern.length]; const a = id !== "fight" && plan(id); if (a) return a; return { type: "fight", t: [pick(living())], u: f }; }
    for (const s of f.skills || []) if (Math.random() < (s.chance || 0.25)) {
      const sk = G.skills[s.id]; if (!sk) continue;
      if (sk.type === "summon" && BV.foes.filter((x) => x.hp > 0 && x.summoner === f).length >= (sk.max || 2)) continue;
      return plan(s.id);
    }
    return { type: "fight", t: [pick(living())], u: f };
  }
  function calcDmg(u, t, statK, power) {
    const base = statK === "wit" ? bStat(u, "wit") * 2 - bStat(t, "wit") / 2 : bStat(u, "atk") * 2 - bStat(t, "def");
    let d = Math.max(1, Math.round(Math.max(1, base) * power * rnd(0.85, 1.15)));
    if (!t.isFoe) d = Math.max(1, Math.round(d * (BV ? BV.kd : 0.55)));
    if (!t.isFoe && t.guard) d = Math.ceil(d / 2);
    return d;
  }
  async function hurt(t, d, crit) {
    t.hp = Math.max(0, t.hp - d); t.flash = 14; popup(t, d, crit ? "#ffd76a" : "#fff"); AU.sfx(crit ? "crit" : "hit");
    if (!t.isFoe) { tipOnce("__tip_resolve", "The gold bar under FO is Resolve. Taking hits fills it; full, it opens that person's Resolve move."); const x = ms(t.id); x.resolve = Math.min(100, (x.resolve || 0) + Math.round(d / maxHp(t) * 70) + 2); if (t.hp <= 0) for (const o of S.party) if (o !== t && o.hp > 0) { const y = ms(o.id); y.resolve = Math.min(100, (y.resolve || 0) + 30); } }
    if (!t.isFoe) shakeT = 6;
    if (!t.isFoe && t.hp > 0 && t.hp < maxHp(t) / 3) tipOnce("__tip_low", `${G.party[t.id].name} is low. Item > Coffee heals; Guard halves the next hit.`);
    await bw(18);
    if (t.hp <= 0) { if (t.isFoe) { foeDown(t); AU.sfx("die"); } bmsg(`${bName(t)} ${t.isFoe ? "is silenced" : "is down"}.`); await bwait(30); }
  }
  async function doAction(a, foes) {
    const u = a.u, nm = bName(u);
    // retarget if dead
    const fixT = (arr, foeSide) => { const reviving = a.type === "item" || (a.type === "skill" && G.skills[a.skill] && G.skills[a.skill].type === "revive");
      const alive = arr.filter((t) => t.hp > 0 || reviving); if (alive.length) return alive; const pool = foeSide ? foes.filter((f) => f.hp > 0) : living(); return pool.length ? [pick(pool)] : []; };
    if (!u.isFoe) u.fwd = 10;
    if (u.status && u.status.rattled && a.type !== "guard" && !a.forced && Math.random() < 0.4) { bmsg(`${nm} is rattled and hesitates.`); await bwait(30); u.fwd = 0; bmsg(""); return; }
    if (a.type === "guard") { u.guard = true; bmsg(`${nm} braces.`); await bwait(25); }
    else if (a.type === "windup") { // a telegraphed move: this turn it gathers, next turn it lands
      const sk = G.skills[a.skill]; u.charge = a.skill;
      bmsg(String(sk.windup).replace("{n}", nm)); AU.sfx("static"); fx(u, "pulse", "#ffd76a"); popup(u, "!", "#ffd76a"); await bwait(55);
      tipOnce("__tip_windup", "!! means it is gathering. It lands at the end of next turn. Guard halves it" + (sk.brk === false ? "." : "; a hit where it's weak can stop it."));
    }
    else if (a.type === "fight") {
      const ts = fixT(a.t, !u.isFoe); if (!ts.length) return;
      const t = ts[0]; bmsg(`${nm} attacks!`); await bw(10);
      if (u.status && u.status.blind && Math.random() < 0.5) { popup(t, "MISS", "#aaa"); AU.sfx("back"); await bwait(25); u.fwd = 0; bmsg(""); return; }
      const crit = Math.random() < 0.06 + (u.status && u.status.sure ? 0.25 : 0); fx(t, "slash", crit ? "#ffd76a" : "#fff");
      const pl = t.isFoe && t.plain ? t.plain : 1; if (pl !== 1) { popup(t, t.plainTag || "SHRUG", "#9ab"); tipOnce("__tip_plain", `${t.plainTag || "SHRUG"}: plain hits do less to this one. A skill of the right kind gets through.`); }
      await hurt(t, Math.max(1, Math.round(calcDmg(u, t, "atk", 1) * (crit ? 1.6 : 1) * pl)), crit);
      if (!u.isFoe) await afterHit(t, null, false);
    } else if (a.type === "skill") {
      const sk = G.skills[a.skill];
      if (!u.isFoe && a.resolve) { ms(u.id).resolve = 0; flashT = 8; }
      else if (!u.isFoe) { if (u.mp < sk.mp) { bmsg(`${nm} is out of focus.`); await bwait(30); u.fwd = 0; return; } u.mp -= sk.mp; }
      bmsg(`${nm}: ${sk.name}!`); AU.sfx("magic"); await bw(14);
      if (sk.type === "summon") { await summon(u, sk.summon, sk.n || 1); u.fwd = 0; bmsg(""); return; }
      const friendly = sk.type === "heal" || sk.type === "revive" || sk.type === "buff";
      const toFoeSide = u.isFoe ? friendly : !friendly;
      let ts = fixT(a.t, toFoeSide);
      if (sk.target === "enemies") ts = u.isFoe ? living() : foes.filter((f) => f.hp > 0);
      for (const t of ts) {
        if (sk.type === "dmg") {
          let mult = 1, weak = false;
          if (t.isFoe && sk.kind && t.weak && t.weak.includes(sk.kind)) { mult = 1.6; weak = true; popup(t, "WEAK!", "#ffd76a"); learnKind(t, "w", sk.kind);
            tipOnce("__tip_weak", `WEAK! ${(KIND_TAG[sk.kind] || [sk.kind])[0]} skills hit ${t.name.replace(/ [A-D]$/, "")} hardest. Point at a foe to see what you've learned; the Noise Index keeps it.`); }
          else if (t.isFoe && sk.kind && t.resist && t.resist.includes(sk.kind)) { mult = 0.5; popup(t, "RESIST", "#9ab"); learnKind(t, "r", sk.kind); tipOnce("__tip_resist", "RESIST: that kind of skill barely works on this one. Try another kind."); }
          else if (t.isFoe && !sk.kind && t.plain && !u.isFoe) { mult = t.plain; popup(t, t.plainTag || "SHRUG", "#9ab"); }
          const kf = KIND_FX[sk.kind] || (sk.stat === "wit" ? ["spark", "#cdf"] : ["slash", "#fff"]); fx(t, kf[0], kf[1]);
          await hurt(t, Math.max(1, Math.round(calcDmg(u, t, sk.stat || "atk", sk.power || 1) * mult)));
          if (sk.status && t.hp > 0) addStatus(t, sk.status);
          if (!u.isFoe) await afterHit(t, sk.kind, weak);
        }
        else if (sk.type === "heal") { if (t.hp <= 0) continue; const h = Math.round(bStat(u, "wit") * (sk.power || 1) * rnd(0.9, 1.1)); t.hp = Math.min(bMax(t), t.hp + h); popup(t, h, "#6f6"); fx(t, "heal"); if (sk.cure) cureStatus(t, sk.cure); if (sk.status) addStatus(t, sk.status); AU.sfx("heal"); await bw(16); }
        else if (sk.type === "buff" || sk.type === "debuff") {
          for (const k in sk.buff || {}) { const prev = sk.stack && t.buffs[k] ? t.buffs[k].m : 1; t.buffs[k] = { m: sk.stack ? Math.min(sk.cap || 2.5, prev * sk.buff[k]) : sk.buff[k], t: sk.turns || 3 }; }
          if (sk.buff) popup(t, sk.type === "buff" ? (sk.stack && t.buffs[Object.keys(sk.buff)[0]].m > Object.values(sk.buff)[0] + 0.01 ? "UP AGAIN" : "UP") : "DOWN", sk.type === "buff" ? "#6cf" : "#f96");
          fx(t, "pulse", sk.type === "buff" ? "#6cf" : "#f96"); if (sk.status) addStatus(t, sk.status); if (sk.cure) cureStatus(t, sk.cure); await bw(16); }
        else if (sk.type === "revive") { if (t.hp > 0) continue; t.hp = Math.ceil(bMax(t) * (sk.power || 0.5)); popup(t, "UP", "#6f6"); }
      }
      await bwait(10);
    } else if (a.type === "item") {
      const it = G.items[a.item]; if (!S.inv[a.item]) { bmsg("Out of " + it.name + "."); await bwait(25); u.fwd = 0; return; }
      use(a.item); bmsg(`${nm} uses ${it.name}.`); await bw(10);
      const e = it.effect;
      const ts = e.hpAll || e.cureAll ? living() : a.t;
      for (const t of ts) {
        if (e.cure) cureStatus(t, e.cure);
        if (e.revive) { if (t.hp <= 0) { t.hp = Math.ceil(maxHp(t) * e.revive); popup(t, "UP", "#6f6"); AU.sfx("heal"); } continue; }
        if (t.hp <= 0) continue;
        const h = e.hp || e.hpAll || 0; if (h) { t.hp = Math.min(maxHp(t), t.hp + h); popup(t, h, "#6f6"); }
        if (e.mp) { t.mp = Math.min(maxMp(t), t.mp + e.mp); popup(t, e.mp, "#6cf"); }
        AU.sfx("heal");
      }
      await bwait(20);
    }
    u.fwd = 0; bmsg("");
    await flushTips();
  }
  // Modern: who's acting now and who's next this round, as chips over the right of the field (party faces, foe sprites)
  function turnBar() {
    const next = BV.order.slice(BV.oi).filter((a) => a.u && a.u.hp > 0).slice(0, 6); if (!next.length) return;
    const c = gUI, sz = 16, gap = 4, x0 = W - 8 - next.length * (sz + gap) + gap, y0 = 120;
    c.save(); c.imageSmoothingEnabled = false;
    next.forEach((a, i) => {
      const x = x0 + i * (sz + gap), now = i === 0, foe = !!a.u.isFoe || BV.foes.includes(a.u), s = now ? 1.25 : 1, w = sz * s, xx = x - (w - sz) / 2, yy = y0 - (w - sz);
      rrect(c, xx - 1, yy - 1, w + 2, w + 2, 4); c.fillStyle = foe ? "rgba(70,16,28,0.88)" : "rgba(16,24,60,0.88)"; c.fill();
      c.lineWidth = now ? 1.1 : 0.6; c.strokeStyle = now ? "#e8b53a" : foe ? "rgba(255,140,150,0.5)" : "rgba(190,200,255,0.45)"; c.stroke();
      c.save(); rrect(c, xx, yy, w, w, 3); c.clip();
      if (foe) { const ec = GF.enemyCanvas(a.u.id, a.u.colors, a.u.size || 1), k = Math.min(w / ec.width, w / ec.height) * 0.95; c.drawImage(ec, xx + (w - ec.width * k) / 2, yy + (w - ec.height * k) / 2, ec.width * k, ec.height * k); }
      else if (GF.portrait) c.drawImage(GF.portrait(G.looks[G.party[a.u.id].look]), xx - w * 0.12, yy - w * 0.02, w * 1.24, w * 1.24);
      c.restore();
    });
    text("TURN", x0 - 4, y0 + 4, "#8a94b8", true, 8, "right");
    c.restore();
  }
  function drawBattle() {
    const wp = worldBegin();
    P(0, 150, W, H - 150, "#000");
    if (GF.battleBack && BV.scene) { const bb = GF.battleBack(BV.scene[0], W, BV.scene[1], BV.scene[2]); g.drawImage(bb, 0, 0); GF.battleFx(g, bb, BV.t); }
    else { const [sky, mid, ground] = BV.bg; P(0, 0, W, 150, sky); P(0, 60, W, 30, mid); P(0, 90, W, 60, ground); }
    if (BV.boss) { g.fillStyle = `rgba(80,0,40,${0.1 + 0.06 * Math.sin(BV.t / 20)})`; g.fillRect(0, 0, W, 150); P(0, 0, W, 2, "rgba(40,0,20,0.5)"); P(0, 148, W, 2, "rgba(40,0,20,0.5)"); }
    // ground shadows (foes hover, so theirs breathe with the bob)
    const shadow = (cx, y, w) => { g.fillStyle = "rgba(10,6,20,0.3)"; g.fillRect(Math.round(cx - w / 2), y, Math.round(w), 2); g.fillRect(Math.round(cx - w / 2 + 2), y - 1, Math.round(w - 4), 1); g.fillRect(Math.round(cx - w / 2 + 2), y + 2, Math.round(w - 4), 1); };
    for (const f of BV.foes) if (f.hp > 0 || f.dying > 0) shadow(f.sx + f.sw / 2, f.sy + f.sh - 1, f.sw * (0.62 - 0.04 * Math.sin((BV.t + f.sx) / 18)));
    S.party.forEach((m) => { if (m.hp > 0) shadow(m.sx - (m.fwd || 0) + 8, m.sy + 14, 12); });
    // foes
    for (const f of BV.foes) {
      if (f.hp <= 0 && !(f.dying > 0)) continue;
      const c = GF.enemyCanvas(f.id, f.colors, f.size || 1);
      const bob = Math.round(Math.sin((BV.t + f.sx) / 18) * 2);
      if (f.flash > 0) { f.flash--; if (f.flash % 4 < 2) continue; }
      if (f.dying > 0) { f.dying--; g.globalAlpha = f.dying / 20; }
      if (BV.boss && f.hp > 0) { const bw = Math.max(24, f.sw); P(f.sx + (f.sw - bw) / 2, f.sy - 6, bw, 3, "#200"); P(f.sx + (f.sw - bw) / 2, f.sy - 6, Math.round(bw * f.hp / f.maxhp), 3, f.hp < f.maxhp / 4 ? "#f84" : "#e04a4a"); }
      if (f.hp > 0) { // under the foe: its status, else what it has raised or lost (ATK+ / DEF-); above it, a gathering move
        const fst = Object.keys(f.status || {})[0], bk = Object.keys(f.buffs || {}).filter((k) => Math.abs(f.buffs[k].m - 1) > 0.01);
        if (fst) text(STATUS[fst][0], f.sx + f.sw / 2, f.sy + f.sh + 2, STATUS[fst][1], true, 8, "center");
        else if (bk.length) { const k = bk[0], up = f.buffs[k].m > 1; text(k.toUpperCase() + (up ? "+" : "-") + (bk.length > 1 ? ".." : ""), f.sx + f.sw / 2, f.sy + f.sh + 2, up ? "#6cf" : "#f96", true, 8, "center"); }
        if (f.charge && frame % 30 < 22) text("!!", f.sx + f.sw / 2, f.sy - (BV.boss ? 18 : 10), "#ffd76a", true, 8, "center");
      }
      const glitch = (BV.t + f.sx * 3) % 97 < 4;
      if (glitch) { const sl = Math.floor(c.height / 3); g.drawImage(c, 0, 0, c.width, sl, f.sx + 3, f.sy + bob, c.width, sl); g.drawImage(c, 0, sl, c.width, c.height - sl, f.sx - 2, f.sy + bob + sl, c.width, c.height - sl); }
      else g.drawImage(c, f.sx, f.sy + bob);
      g.globalAlpha = 1;
      if (BV.cursorOn === f && frame % 20 < 14) cursorDown(Math.round(f.sx + f.sw / 2), f.sy - 9);
    }
    // party
    S.party.forEach((m, i) => {
      if (m.flash > 0) m.flash--;
      const dead = m.hp <= 0;
      const x = m.sx - (m.fwd || 0) + (m.flash > 0 && m.flash % 4 < 2 ? 2 : 0);
      if (dead) { g.save(); g.translate(x + 8, m.sy + 12); g.rotate(Math.PI / 2); g.globalAlpha = 0.6; g.drawImage(GF.charCanvas(G.looks[G.party[m.id].look], "left", 0), -8, -12); g.restore(); g.globalAlpha = 1; }
      else g.drawImage(GF.charCanvas(G.looks[G.party[m.id].look], "left", (m.fwd ? Math.floor(BV.t / 8) : 0)), x, m.sy - 8);
      if (m.guard) P(x - 3, m.sy + 4, 2, 8, "#6cf");
      const pst = !dead && Object.keys(m.status || {})[0]; if (pst && BV.cursorOn !== m) text(STATUS[pst][0], x - 6, m.sy + 2, STATUS[pst][1], true, 8, "right");
      if (BV.cursorOn === m && frame % 20 < 14) cursor(x - 11, m.sy + 4);
    });
    drawFx();
    worldEnd(wp, { battle: true, tod: "day", outdoor: true, t: frame, tilt: 0 });
    if (MODERN() && BV.order) turnBar();
    // pops
    for (const p of BV.pops) { p.t--; if (MODERN()) { const k = p.t > 34 ? 1 + (p.t - 34) * 0.08 : 1; text(p.txt, p.x, p.y - (40 - p.t) / 2 - 3, p.color, true, Math.round(12 * k), "center"); } else text(p.txt, p.x, p.y - (40 - p.t) / 2, p.color, true, 8, "center"); }
    BV.pops = BV.pops.filter((p) => p.t > 0);
    // panels
    const PX = W - 256; box(4, 152, 110 + PX, 68);
    const shown = BV.foes.filter((f) => f.hp > 0);
    const uniq = []; for (const f of shown) { const base = f.name.replace(/ [A-D]$/, ""); const u = uniq.find((x) => x.n === base); if (u) u.c++; else uniq.push({ n: base, c: 1 }); }
    { // long names wrap onto a second line when there is room (5 rows), otherwise they are shortened
      const rows = []; const spare = () => 5 - rows.length - (uniq.length - done);
      let done = 0;
      for (const u of uniq) { done++; const tag = u.c > 1 ? " x" + u.c : ""; let nm = u.n;
        if (nm.length + tag.length <= 12) { rows.push(nm + tag); continue; }
        const words = nm.split(" "); let a = ""; while (words.length && (a + (a ? " " : "") + words[0]).length <= 12) a += (a ? " " : "") + words.shift();
        const b = " " + words.join(" ") + tag;
        if (a && b.length <= 13 && spare() >= 2) { rows.push(a); rows.push(b); }
        else { nm = nm.replace(/^(The|An|A) /, ""); rows.push(nm.slice(0, 12 - tag.length) + tag); }
      }
      const nx = PX >= 112 ? 120 : 10; // on a wide screen the names sit beside the command list, so they stay readable while choosing
      rows.slice(0, 5).forEach((r, i) => text(r, nx, 160 + i * 11, "#fff"));
    }
    box(116 + PX, 152, 136, 68);
    // column labels on a tab above the panel: HP (bar under it) and FO, the focus skills spend (Resolve fills the gold bar)
    if (!MODERN()) { P(166 + PX, 142, 84, 11, "#06061a"); P(167 + PX, 143, 82, 9, "#1a2466"); } text("HP", 176 + PX, 144, "#9af59a"); text("FO", 232 + PX, 144, "#9cf");
    S.party.forEach((m, i) => {
      const y = 158 + i * 15, c = m.hp <= 0 ? "#f66" : m.hp < maxHp(m) / 4 ? "#fc6" : BV.active === i ? "#ffd76a" : "#fff";
      const st = Object.keys(m.status || {})[0];
      text(G.party[m.id].name.slice(0, 6), 122 + PX, y, st ? STATUS[st][1] : c);
      text(String(m.hp).padStart(4), 170 + PX, y, c); text(String(m.mp).padStart(3), 226 + PX, y, "#9cf");
      const w = Math.round(30 * m.hp / maxHp(m)), low = m.hp < maxHp(m) / 4; P(170 + PX, y + 9, 32, 2, "#10142e"); P(171 + PX, y + 9, w, 1, low ? "#ffb07a" : "#9af59a"); P(171 + PX, y + 10, w, 1, low ? "#e0622a" : "#3eae4e");
      const rv = ms(m.id).resolve || 0, rw = Math.round(40 * rv / 100), rfull = rv >= 100; P(206 + PX, y + 9, 42, 2, "#10142e"); P(207 + PX, y + 9, rw, 1, rfull ? (frame % 20 < 10 ? "#fff2b0" : "#fff") : "#ecc860"); P(207 + PX, y + 10, rw, 1, rfull ? (frame % 20 < 10 ? "#ffd76a" : "#e8e8f0") : "#b08a2a");
    });
    if (BV.tip) { // a teaching tip: gold-edged, labelled, waits for A
      const ml = wrap(BV.tip, CH() - 1).flat().slice(0, 4), h = 22 + ml.length * 11;
      box(4, 4, W - 8, h); P(6, 6, W - 12, 1, "#ffd76a"); P(6, h + 1, W - 12, 1, "#ffd76a");
      text("TIP", 12, 9, "#ffd76a"); ml.forEach((l, i) => text(l, 12, 21 + i * 11, "#fff"));
      if (frame % 30 < 20) cursorDown(W - 16, h - 6);
    }
    else if (BV.msg) { const ml = wrap(BV.msg, CH()).flat().slice(0, 2); box(4, 4, W - 8, 10 + ml.length * 11); ml.forEach((l, i) => text(l, 12, 10 + i * 11)); }
    else { // between messages: what a foe is gathering or will do next, and what you know about the foe under the cursor
      const lines = [];
      for (const f of BV.foes) if (f.hp > 0 && lines.length < 1) {
        const id = f.charge || (f.announce && f.pattern && f.pattern[f.turn % f.pattern.length]);
        if (id) { const sk = G.skills[id]; for (const s of wrap(f.charge ? (sk && sk.tell) || `${f.name} is gathering.` : (sk && sk.tell) || `Next: ${sk ? sk.name : "an attack"}.`, CH()).flat().slice(0, 2)) lines.push([s, "#ffd76a"]); }
      }
      const cf = BV.cursorOn && BV.cursorOn.isFoe ? BV.cursorOn : null;
      if (cf) {
        const kk = knownKinds(cf), unk = (cf.weak || []).length > kk.w.length;
        const segs = [[cf.name.slice(0, 18) + "  ", "#fff"]];
        if (kk.w.length) { segs.push(["weak ", "#cde"]); kk.w.forEach((k) => segs.push([KIND_TAG[k][0] + " ", KIND_TAG[k][1]])); }
        else segs.push([unk ? "weak ?" : "", "#8a8a9a"]);
        if (kk.r.length) { segs.push([" resists ", "#cde"]); kk.r.forEach((k) => segs.push([KIND_TAG[k][0] + " ", "#9ab"])); }
        lines.push(segs);
      }
      if (lines.length) {
        box(4, 4, W - 8, 10 + lines.length * 11);
        lines.forEach((l, i) => { if (typeof l[0] === "string") { text(l[0], 12, 10 + i * 11, l[1]); return; }
          let x = 12; g.font = FONT; for (const [s, c] of l) { if (!s) continue; text(s, x, 10 + i * 11, c); x += g.measureText(s).width; } });
      }
    }
  }

  // ------------------------------------------------------------------ title / game over / ending
  const STARS = []; for (let i = 0; i < 90; i++) STARS.push([Math.random() * W, Math.random() * 150, Math.random(), Math.random() * 6]);
  // Orion: Betelgeuse, Bellatrix, Alnitak, Alnilam, Mintaka, Saiph, Rigel, Meissa
  const ORI = [[104, 34, "#ffb070", 3], [152, 40, "#cfe0ff", 2], [118, 78, "#e0ecff", 2], [128, 74, "#e0ecff", 2], [138, 70, "#e0ecff", 2], [110, 116, "#d8e4ff", 2], [158, 110, "#a8c8ff", 3], [128, 22, "#e0e8ff", 1]];
  const ORI_LINES = [[0, 7], [7, 1], [0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]];
  function drawSky(t, alpha = 1) {
    P(0, 0, W, H, "#050816");
    for (let y = 0; y < 150; y += 10) { g.fillStyle = `rgba(30,40,90,${(y / 150) * 0.35})`; g.fillRect(0, y, W, 10); }
    for (const [x, y, b, ph] of STARS) { const tw = 0.4 + 0.6 * Math.abs(Math.sin(t / 50 + ph)); g.globalAlpha = tw * (0.3 + b * 0.7) * alpha; P(x, y, 1, 1, "#fff"); }
    g.globalAlpha = 0.25 * alpha; g.strokeStyle = "#8aa0ff"; g.lineWidth = 1; g.beginPath();
    for (const [a, b] of ORI_LINES) { g.moveTo(ORI[a][0] + 0.5, ORI[a][1] + 0.5); g.lineTo(ORI[b][0] + 0.5, ORI[b][1] + 0.5); } g.stroke();
    g.globalAlpha = alpha;
    for (const [x, y, c, s] of ORI) { const tw = 0.7 + 0.3 * Math.sin(t / 30 + x); g.globalAlpha = tw * alpha; P(x - (s >> 1), y - (s >> 1), s, s, c); if (s > 2) { P(x - 3, y, 7, 1, c); P(x, y - 3, 1, 7, c); } }
    g.globalAlpha = 1;
  }
  // Modern title: the icon's night, drawn smooth at full resolution (static sky and field cached per screen size)
  const WOLF_HD = new Image(); WOLF_HD.src = "assets/wolf-hd.png";
  const MSTARS = []; { let sd = 7; const r = () => ((sd = (sd * 16807) % 2147483647) / 2147483647); for (let i = 0; i < 170; i++) MSTARS.push([r(), r() * 0.72, 0.25 + r() * 0.75, r() * 6.3, r() < 0.12]); }
  let titleCache = null;
  function titleLayers() {
    const key = W + "x" + KS; if (titleCache && titleCache.key === key) return titleCache;
    const mkc = () => { const c = document.createElement("canvas"); c.width = W * KS; c.height = H * KS; const x = c.getContext("2d"); x.setTransform(KS, 0, 0, KS, 0, 0); return [c, x]; };
    const [back, b] = mkc(), [front, f] = mkc();
    const sky = b.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#05071a"); sky.addColorStop(0.45, "#0e1640"); sky.addColorStop(0.74, "#26357a"); sky.addColorStop(1, "#2c3c86");
    b.fillStyle = sky; b.fillRect(0, 0, W, H);
    const hz = b.createRadialGradient(W / 2, H * 0.86, 4, W / 2, H * 0.86, W * 0.6); hz.addColorStop(0, "rgba(90,110,200,0.38)"); hz.addColorStop(1, "rgba(90,110,200,0)"); b.fillStyle = hz; b.fillRect(0, 0, W, H);
    // the field and the house (the window is lit per frame)
    const hill = (yy) => H * 0.80 - Math.sin((yy / W) * Math.PI) * H * 0.075;
    f.fillStyle = "#090c16"; f.beginPath(); f.moveTo(0, H); for (let x = 0; x <= W; x += 4) f.lineTo(x, hill(x)); f.lineTo(W, H); f.closePath(); f.fill();
    const hx = Math.round(W * 0.68) - 22, hy = Math.round(hill(W * 0.68)) - 26, hw = 44, hh = 26;
    f.fillRect(hx, hy, hw, hh + 6); f.beginPath(); f.moveTo(hx - 5, hy); f.lineTo(hx + hw / 2, hy - 18); f.lineTo(hx + hw + 5, hy); f.closePath(); f.fill();
    f.fillRect(hx + hw * 0.72, hy - 15, 6, 10);
    f.fillStyle = "#101426"; f.fillRect(hx + 27, hy + 11, 9, hh - 5);
    titleCache = { key, back, front, win: [hx + 8, hy + 7, 12, 9] }; return titleCache;
  }
  function drawTitleModern(t) {
    const c = gUI, L = titleLayers();
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(L.back, 0, 0); c.restore();
    // stars: twinkling, a few with a soft halo
    for (const [sx, sy, b, ph, big] of MSTARS) {
      const a = b * (0.55 + 0.45 * Math.sin(t / 40 + ph)); c.globalAlpha = a; c.fillStyle = "#dce6ff";
      c.beginPath(); c.arc(sx * W, sy * H, big ? 0.9 : 0.45, 0, Math.PI * 2); c.fill();
      if (big) { c.globalAlpha = a * 0.25; c.beginPath(); c.arc(sx * W, sy * H, 2.4, 0, Math.PI * 2); c.fill(); }
    }
    c.globalAlpha = 1;
    // Orion (the same figure as the icon): lines that fade in, stars that glow
    const cx = W * 0.45, cy = W >= 300 ? 74 : 60 /* below the keys hint on wide screens */, k = 1.0, P2 = ORI.map(([x, y, col, sz]) => [cx + (x - 131) * k, cy + (y - 69) * k, col, sz]);
    c.save(); c.globalAlpha = Math.min(1, t / 90) * 0.5; c.strokeStyle = "#a8bcff"; c.lineWidth = 0.55; c.shadowColor = "#7f9cff"; c.shadowBlur = 4 * KS;
    c.beginPath(); for (const [a, b] of ORI_LINES) { c.moveTo(P2[a][0], P2[a][1]); c.lineTo(P2[b][0], P2[b][1]); } c.stroke(); c.restore();
    for (const [x, y, col, sz] of P2) {
      const tw = 0.85 + 0.15 * Math.sin(t / 30 + x), R = (2.6 + sz * 2.2) * tw, gr = c.createRadialGradient(x, y, 0, x, y, R * 1.7);
      gr.addColorStop(0, col); gr.addColorStop(0.25, col + "aa"); gr.addColorStop(1, col + "00"); c.fillStyle = gr; c.beginPath(); c.arc(x, y, R * 1.7, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#ffffff"; c.beginPath(); c.arc(x, y, 0.6 + sz * 0.35, 0, Math.PI * 2); c.fill();
    }
    // now and then a shooting star
    const sp = t % 520; if (sp < 40) { const u = sp / 40, x0 = W * 0.82 - u * W * 0.35, y0 = 18 + u * 34; const gl = c.createLinearGradient(x0, y0, x0 + 26, y0 - 9); gl.addColorStop(0, `rgba(255,255,255,${0.9 * (1 - u)})`); gl.addColorStop(1, "rgba(255,255,255,0)");
      c.strokeStyle = gl; c.lineWidth = 0.7; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + 26, y0 - 9); c.stroke(); }
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(L.front, 0, 0); c.restore();
    // the lit window and its glow on the night (a slow breath, like someone moving inside)
    const [wx, wy, ww, wh] = L.win, br = 0.9 + 0.1 * Math.sin(t / 70);
    const wg = c.createRadialGradient(wx + ww / 2, wy + wh / 2, 1, wx + ww / 2, wy + wh / 2, 34); wg.addColorStop(0, `rgba(255,190,90,${0.42 * br})`); wg.addColorStop(1, "rgba(255,190,90,0)");
    c.fillStyle = wg; c.fillRect(wx - 40, wy - 40, ww + 80, wh + 80);
    c.fillStyle = `rgba(255,${Math.round(200 + 20 * br)},120,1)`; c.fillRect(wx, wy, ww, wh); c.fillStyle = "#090c16"; c.fillRect(wx + ww / 2 - 0.5, wy, 1, wh); c.fillRect(wx, wy + wh / 2 - 0.5, ww, 1);
  }
  function drawHouse() {
    // ground + ordinary house silhouette, lit window
    P(0, 170, W, 54, "#0a0e14"); for (let x = 0; x < W; x += 9) P(x, 166 + ((x * 7) % 5), 6, 6, "#0c1018");
    const hx = 34;
    P(150 + hx, 132, 64, 40, "#0e121a"); for (let i = 0; i < 18; i++) P(146 + hx + i * 2, 132 - i, 72 - i * 4, 1, "#0e121a");
    P(196 + hx, 104, 8, 18, "#0e121a");
    P(164 + hx, 144, 12, 10, "#f0c060"); P(169 + hx, 144, 2, 10, "#0e121a"); P(164 + hx, 148, 12, 1, "#0e121a");
    P(190 + hx, 150, 10, 22, "#141a24");
    P(30, 150, 3, 22, "#0e121a"); P(22, 136, 19, 16, "#0c1016"); P(25, 128, 13, 10, "#0c1016");
    P(160, 140, 2, 30, "#1a1e26"); P(157, 138, 8, 3, "#1a1e26"); g.fillStyle = "rgba(255,220,140,0.08)"; g.beginPath(); g.moveTo(161, 140); g.lineTo(143, 172); g.lineTo(179, 172); g.fill();
  }
  async function title() {
    AU.play("title");
    const save = loadSave();
    // title time runs off the frame clock: update() only runs while this layer is on top, and the menu sits on top
    // from half a second in, which used to freeze the fade at half and keep the keys hint from ever showing
    const t0 = frame;
    const L = push({ update() {}, draw() {
      const t = frame - t0;
      const mod = MODERN();
      if (mod) drawTitleModern(t); else { drawSky(t); drawHouse(); }
      g.globalAlpha = Math.min(1, t / 60);
      text("ORION", 84, 134, mod ? "#eef1ff" : "#e8ecff", true, 24, "center");
      if (mod && WOLF_HD.complete && WOLF_HD.naturalWidth) { g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = "high"; g.drawImage(WOLF_HD, 6, H - 46, 40, 40); g.restore(); }
      else if (GF.wolf) g.drawImage(GF.wolf, 6, H - 46);
      text("PRATT GAMES", 50, H - 22, "#c8ccd8", true); text("© 2026", 50, H - 12, "#6a7088", false);
      // the keys, once, where a first-time player looks (full screen hides the page's help line)
      if (W >= 300 && !document.body.classList.contains("touch")) { g.globalAlpha = Math.min(1, Math.max(0, (t - 90) / 60)); text(padLast || (navigator.getGamepads && [...navigator.getGamepads()].some((x) => x)) ? "A: OK   B: menu   hold X: run" : "Z/Enter: OK   X/Esc: menu   Shift: run", W / 2, 8, "#6a7088", false, 8, "center"); }
      g.globalAlpha = 1;
    } });
    await wait(30);
    if (window.WX && WX.needsConsent && WX.needsConsent()) await WX.askConsent(choose, askText);
    let i, chosen = save;
    for (;;) {
      i = await list({ x: W - 106, y: H - 66 - (DESKTOP ? 12 : 0), w: 100, items: [{ label: "New Game" }, { label: "Continue", disabled: !save }, { label: "Load" }, { label: "Settings" }, ...(DESKTOP ? [{ label: "Quit" }] : [])], cancel: false, start: save ? 1 : 0 });
      if (i === 3) { await settingsMenu(); continue; }
      if (i === 4) { window.chrome.webview.postMessage("quit"); continue; }
      if (i === 2) { const n = await pickSlot(false); if (n < 0) continue; chosen = slotInfo(n); if (!chosen) continue; i = 1; }
      // New Game over a save: the autosave is replaced at the first door, so ask once (saved slots are kept)
      if (i === 0 && save && (await choose("Start a new game? The autosave you'd Continue from is replaced at the first door. Saved slots are kept.", ["Back", "Start a new game"])) !== 1) continue;
      break;
    }
    pop(L);
    AU.unlock();
    if (i === 1 && chosen) { S = migrate(chosen); await fade(1); layers.length = 0; push(field); loadMap(S.map, S.x, S.y); updateCamera(); busy++; try { await fade(0); } finally { busy--; } if (S.objective) showBanner(S.objective); return; }
    S = newState(); S.party = [makeMember("orion", 1)]; S.inv = { coffee: 3 }; starterKit(S.party[0]); S.party[0].hp = maxHp(S.party[0]); S.party[0].mp = maxMp(S.party[0]);
    await fade(1); layers.length = 0; push(field);
    const st = G.start || {};
    const startMap = st.map || (G.maps.mercer_house ? "mercer_house" : G.maps.arden ? "arden" : Object.keys(G.maps)[0]);
    loadMap(startMap, st.x != null ? st.x : st.at || st.marker, st.y); updateCamera();
    busy++;
    try {
      await fade(0);
      if (st.script && G.scripts[st.script]) await runScriptId(st.script);
      else if (!(await checkStepEvents())) {
        const near = (M.events || []).find((e) => e.on === "step" && Math.abs(e.x - S.x) + Math.abs(e.y - S.y) === 1 && cond(e.cond));
        if (near) await runScriptId(near.script);
      }
    } finally { busy--; }
  }
  async function gameOver() {
    AU.play("ending");
    await new Promise((res) => { let t = 0; push({ update() { t++; if (t > 60 && (hit("a") || hit("b"))) { pop(this); res(); } }, draw() { P(0, 0, W, H, "#000"); g.globalAlpha = Math.min(1, t / 60); text("The thread is lost.", W / 2, 96, "#c8c8d8", false, 8, "center"); text("Press A", W / 2, 130, "#666", false, 8, "center"); g.globalAlpha = 1; } }); });
    restart();
  }
  function restart() { GEN++; layers.length = 0; ENDED = false; QUIET = null; busy = 0; camOverride = null; fadeA = 0; fadeTo = 0; title(); }
  async function ending() {
    if (AUTO) return;
    AU.play("ending");
    const played = S.time; // the clock on the card stops where the story did
    await fade(1, "#fff");
    let t = 0, done = false;
    const worlds = [];
    const R = (a) => Math.random() * a;
    for (let i = 0; i < 1400; i++) { const rr = 1.2 + Math.sqrt(R(1)) * 14, an = R(Math.PI * 2); worlds.push({ x: Math.cos(an) * rr * (i < 10 ? 0.35 : 1), y: Math.sin(an) * rr * 0.75 * (i < 10 ? 0.35 : 1), k: Math.floor(R(5)), s: 0.6 + R(0.8), ph: R(6) }); }
    const kinds = [["#2a6ad8", "#3a9a4a"], ["#2050a0", "#2a60c0"], ["#a83a2a", "#d86a3a"], ["#cfe6f5", "#ffffff"], ["#3a2a4a", "#7a5aa8"]];
    const self = { x: 0, y: 0, k: 0, s: 1, ph: 0 };
    function drawWorld(cx, cy, r, k, ph, glitch) {
      const [sea, land] = kinds[k];
      g.fillStyle = "rgba(170,200,255,0.18)"; g.beginPath(); g.ellipse(cx, cy, r, r * 0.95, 0, Math.PI, 0); g.fill();
      g.strokeStyle = "rgba(220,235,255,0.6)"; g.lineWidth = Math.max(0.5, r / 30); g.beginPath(); g.ellipse(cx, cy, r, r * 0.95, 0, Math.PI, 0); g.stroke();
      g.fillStyle = sea; g.beginPath(); g.ellipse(cx, cy, r, r * 0.22, 0, 0, Math.PI * 2); g.fill();
      if (r > 3) { g.fillStyle = land; g.beginPath(); g.ellipse(cx - r * 0.2, cy, r * 0.45, r * 0.11, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = "#f4f8ff"; g.beginPath(); g.ellipse(cx, cy, r, r * 0.22, 0, 0, Math.PI * 2); g.lineWidth = Math.max(1, r / 14); g.strokeStyle = "#f4f8ff"; g.stroke(); }
      if (glitch && r > 2) { g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(cx - r, cy - 1 + Math.sin(ph + t / 7) * r * 0.2, r * 2, 1); }
    }
    const L = push({ update() { t++; if (t > 2760 && (hit("a") || hit("b"))) done = true; }, draw() {
      const sec = t / 60;
      if (sec < 6) { // the hand, the white
        P(0, 0, W, H, "#f6f8fc");
        const z = 1 + Math.max(0, 6 - sec) * 0.6;
        g.globalAlpha = Math.min(1, sec / 2);
        g.save(); g.translate(W / 2, H / 2); g.scale(z * 1.5, z * 1.5); g.drawImage(GF.charCanvas(G.looks.orion_parka || G.looks.orion, "up", 0), -8, -12); g.restore();
        g.globalAlpha = 1;
        g.strokeStyle = `rgba(160,180,210,${0.2 + 0.2 * Math.sin(t / 10)})`; g.beginPath(); g.arc(W / 2, H * 2.2, H * 1.9 + sec * 4, Math.PI * 1.3, Math.PI * 1.7); g.stroke();
        return;
      }
      if (sec < 14) { // pull back: one world under its sky
        const k = (sec - 6) / 8;
        P(0, 0, W, H, `rgb(${Math.round(246 - 238 * k)},${Math.round(248 - 238 * k)},${Math.round(252 - 230 * k)})`);
        const r = 900 * Math.pow(1 - k, 3) + 46;
        drawWorld(W / 2, H / 2 + 20 * (1 - k), r, 0, 0, false);
        return;
      }
      // others: ten, hundreds, thousands
      P(0, 0, W, H, "#06080e");
      for (let i = 0; i < 60; i++) P((i * 73) % W, (i * 41) % H, 1, 1, "#334");
      const k = Math.min(1, (sec - 14) / 18);
      const zoom = 46 * Math.pow(0.05, k);
      const n = Math.floor(10 + Math.pow(k, 2) * worlds.length);
      const drift = Math.max(0, sec - 22);
      self.x = drift * 0.35; self.y = drift * 0.12;
      for (let i = 0; i < n && i < worlds.length; i++) { const w = worlds[i]; const sx = W / 2 + w.x * zoom * 2.4, sy = H / 2 + w.y * zoom * 2.4; if (sx < -20 || sx > W + 20 || sy < -20 || sy > H + 20) continue; drawWorld(sx, sy, zoom * 0.45 * w.s, w.k, w.ph, w.k === 4); }
      if (sec < 30) drawWorld(W / 2 + self.x * zoom * 2.4, H / 2 + self.y * zoom * 2.4, zoom, 0, 0, false);
      if (sec > 32) { g.fillStyle = `rgba(0,0,0,${Math.min(1, (sec - 32) / 3)})`; g.fillRect(0, 0, W, H); }
      if (sec > 36) { g.globalAlpha = Math.min(1, (sec - 36) / 3); text("ORION", W / 2, 90, "#e8ecff", false, 24, "center"); g.globalAlpha = 1; }
      if (sec > 39) { g.globalAlpha = Math.min(1, (sec - 39) / 2); text("The Hunter.", W / 2, 124, "#9aa8d8", false, 8, "center"); g.globalAlpha = 1; }
      if (sec > 44) { g.globalAlpha = Math.min(1, (sec - 44) / 2); if (GF.wolf) g.drawImage(GF.wolf, W / 2 - 20, 150); text("A PRATT GAMES retelling", W / 2, 196, "#c8ccd8", false, 8, "center"); text(`Played ${fmtTime(played)}`, W / 2, 208, "#6a7088", false, 8, "center"); g.globalAlpha = 1; }
    } });
    await fade(0, "#fff");
    while (!done) await wait(1);
    await fade(1); pop(L); await fade(0); await credits();
    // the porch light: the one thing the ending leaves on at home
    const porch = S.flags.leah_answered ? "In Arden, the porch light is on.\n\nShe left it on." : S.flags.leah_silent ? "In Arden, the porch light is on.\n\nShe left it on anyway." : "In Arden, the porch light is on.";
    await card(porch);
    // the save you Continue from is home, after: not the white
    S.flags.game_cleared = true; S.map = "mercer_house"; const hm = G.maps.mercer_house; if (hm) { [S.x, S.y] = (hm.markers && hm.markers.entry) || hm.entry; } S.objective = "The game is over. Arden is still here.";
    saveGame(true);
    await fade(1); fadeA = 0; fadeTo = 0; restart();
  }

  // ================================================================== ENGINE V2
  // ---- per-member persistent data (survives leaving/rejoining the party)
  function ms(id, s) { s = s || S; s.mem = s.mem || {}; return s.mem[id] || (s.mem[id] = { discs: [], cur: null, dp: {}, equip: {}, resolve: 0, learned: [], rskill: null }); }
  function migrate(s) { const old = s.actDay === undefined; const d = newState(); for (const k in d) if (s[k] === undefined) s[k] = d[k]; if (old) { if (LIFE()) LIFE().initState(s, true); s.actDay = s.day || 1; } fire("migrate", s); for (const m of s.party) { m.buffs = m.buffs || {}; m.status = {}; ms(m.id, s); } return s; }
  function isNight() { if (qs.get("night") === "1") return true; if (qs.get("night") === "0") return false; const h = new Date().getHours(); return h >= 20 || h < 6; }
  function portraitFor(name) {
    if (!name) return null;
    const tbl = Object.assign({}, G.portraits || {}, (S && S.portraits) || {});
    let id = tbl[name];
    if (!id) { const k = name.toLowerCase().replace(/[^a-z ]/g, "").trim(); if (!k) return null; id = [k.replace(/ /g, "_"), k.split(" ").pop(), k.split(" ")[0]].find((x) => G.looks[x]); }
    return id && G.looks[id] ? id : null;
  }
  // equip the cheapest usable item in each empty slot (a member's own starter tools)
  function starterKit(m) {
    const x = ms(m.id);
    for (const slot of ["weapon", "armor", "charm"]) {
      if (x.equip[slot]) continue;
      const cand = Object.entries(G.items).filter(([k, it]) => it.kind === slot && it.who && it.who.includes(m.id)).sort((a, b) => (a[1].price || 0) - (b[1].price || 0));
      if (cand[0]) x.equip[slot] = cand[0][0];
    }
  }
  function addLearned(id, sk) { const x = ms(id); if (!x.learned.includes(sk)) x.learned.push(sk); const m = S.party.find((p) => p.id === id); if (m && !m.skills.includes(sk)) { m.skills.push(sk); return true; } return false; }
  const troopList = (t) => (Array.isArray(t) ? t : (t && t.enemies) || []);

  // ---- emotes, scripted movement, camera pan
  const emotes = [];
  function emote(who, kind) { emotes.push({ who, kind, t: 70 }); }
  function actorPos(who) {
    if (who === "player" || (S && S.party[0] && S.party[0].id === who)) return { px: ip(player.opx, player.px), py: ip(player.opy, player.py) };
    const n = npcs.find((x) => x.def.id === who && npcVisible(x)) || npcs.find((x) => x.def.id === who || x.def._body === who); if (n) return { px: ip(n.opx, n.px), py: ip(n.opy, n.py) };
    const k = S ? S.party.findIndex((m) => m.id === who) : -1; const f = k > 0 && followers[k - 1]; return f && SET.follow && !S.noFollow ? { px: ip(f.opx, f.px), py: ip(f.opy, f.py) } : null;
  }
  async function scriptMove(who, path, waitIt) {
    const go = async () => {
      for (const ch of String(path).toUpperCase()) {
        const d = { U: "up", D: "down", L: "left", R: "right" }[ch]; if (!d) continue;
        const [dx, dy] = DIRS[d];
        if (who === "player") {
          S.dir = d; player.tx = S.x + dx; player.ty = S.y + dy; player.scripted = true; player.moving = true;
          while (player.moving) await wait(1);
          player.scripted = false;
        } else {
          const n = npcs.find((x) => x.def.id === who); if (!n) return;
          n.dir = d; n.tx = n.x + dx; n.ty = n.y + dy; n.moving = true;
          while (n.moving) { if (layers[layers.length - 1] !== field) updateNpc(n); await wait(1); }
        }
      }
    };
    if (AUTO) return;
    if (waitIt === false) { go(); return; }
    await go();
  }
  let camOverride = null;
  async function panTo(x, y) {
    if (AUTO) return;
    if (x === "player") { camOverride = null; await wait(20); return; }
    camOverride = { x: x * TS + 8 - W / 2, y: y * TS + 8 - H / 2 };
    for (let i = 0; i < 90; i++) { if (Math.abs(cam.x - clampCamX(camOverride.x)) < 1 && Math.abs(cam.y - clampCamY(camOverride.y)) < 1) break; await wait(1); }
  }
  function clampCamX(x) { const mw = M.tiles[0].length * TS; return mw <= W ? -(W - mw) / 2 : Math.max(0, Math.min(mw - W, x)); }
  function clampCamY(y) { const mh = M.tiles.length * TS; return mh <= H ? -(H - mh) / 2 : Math.max(0, Math.min(mh - H, y)); }
  const TINTS = { night: "rgba(10,16,60,0.45)", dusk: "rgba(150,70,40,0.22)", red: "rgba(140,0,0,0.25)", white: "rgba(255,255,255,0.38)" };

  // ---- party followers (the classic caterpillar)
  const followers = [];
  function resetFollowers() {
    // Stand the party in a short line behind the leader (so they're visible in cutscenes), or stack on the leader if there's no room.
    followers.length = 0;
    const [dx, dy] = DIRS[S.dir] || [0, 1];
    const tryOrder = [[-dx, -dy], [dy, dx], [-dy, -dx], [dx, dy]];
    let last = [S.x, S.y]; const used = new Set([S.x + "," + S.y]);
    for (let i = 1; i < Math.min(4, S.party.length); i++) {
      let pos = null;
      for (const [ox, oy] of tryOrder) { const nx = last[0] + ox, ny = last[1] + oy; if (!used.has(nx + "," + ny) && M && !solidAt(nx, ny) && !npcAt(nx, ny) && !(M.warps || []).some((w) => w.x === nx && w.y === ny)) { pos = [nx, ny]; break; } }
      if (!pos) pos = [S.x, S.y];
      used.add(pos[0] + "," + pos[1]); last = pos;
      followers.push({ x: pos[0], y: pos[1], px: pos[0] * TS, py: pos[1] * TS, tx: pos[0], ty: pos[1], dir: S.dir, moving: false, frame: 0 });
    }
  }
  function followStep(ox, oy, odir) {
    for (let i = followers.length - 1; i >= 0; i--) {
      const f = followers[i], lead = i === 0 ? { x: ox, y: oy, dir: odir } : followers[i - 1];
      if (f.x === lead.x && f.y === lead.y) continue;
      f.tx = lead.x; f.ty = lead.y; f.moving = true;
      f.dir = f.tx > f.x ? "right" : f.tx < f.x ? "left" : f.ty > f.y ? "down" : "up";
    }
  }
  function updateFollowers(sp) {
    for (const f of followers) if (f.moving) {
      const dx = Math.sign(f.tx * TS - f.px), dy = Math.sign(f.ty * TS - f.py);
      f.px += dx * Math.min(sp, Math.abs(f.tx * TS - f.px) || sp); f.py += dy * Math.min(sp, Math.abs(f.ty * TS - f.py) || sp);
      if (f.px === f.tx * TS && f.py === f.ty * TS) { f.moving = false; f.x = f.tx; f.y = f.ty; }
      if (frame % 8 === 0) f.frame++;
    }
  }

  // ---- status effects
  const STATUS = { rattled: ["RATTLED", "#f9a"], static: ["STATIC", "#9cf"], blind: ["BLIND", "#aaa"], doubt: ["DOUBT", "#c9f"], sure: ["SURE", "#ff8"] };
  function addStatus(t, st) {
    if (!st || !STATUS[st.id] || t.hp <= 0) return false;
    if (Math.random() > (st.chance == null ? 1 : st.chance)) return false;
    t.status = t.status || {};
    if (st.id === "doubt" && t.status.sure) return false;
    t.status[st.id] = st.turns || 3; popup(t, STATUS[st.id][0], STATUS[st.id][1]);
    if (!t.isFoe && STATUS_TIP[st.id]) tipOnce("__tip_st_" + st.id, STATUS_TIP[st.id]);
    return true;
  }
  function cureStatus(t, which) { if (!t.status) return; if (which === "all") t.status = {}; else for (const w of [].concat(which)) delete t.status[w]; }

  // ---- Journal (quests)
  // Two pages, left/right to switch. Quests: active first; an active quest shows its `when` (G.quests[id].when) under
  // the description. Leads: what people said about where and when things happen (["lead", id] records G.leads[id]),
  // newest first, until the lead's quest starts.
  function openLeads() {
    const heard = S.leads || {};
    return Object.keys(heard).filter((id) => { const d = (G.leads || {})[id]; return d && !(d.quest && S.quests[d.quest]) && (!d.cond || cond(d.cond)); }).sort((a, b) => heard[b] - heard[a]);
  }
  // History: re-read what was just said (newest at the bottom; up/down scroll, hold to scroll fast)
  async function historyView() {
    const rows = [];
    for (const e of SAID) { if (e.who) rows.push([e.who, "#ffd76a"]); for (const l of wrap(e.text, CH()).flat()) rows.push([l, e.who ? "#fff" : "#cde"]); rows.push(["", null]); }
    if (!rows.length) rows.push(["Nothing has been said yet.", "#cde"]);
    const per = Math.floor((H - 40) / 11), most = Math.max(0, rows.length - per); let top = most, hold = 0;
    await new Promise((res) => push({
      update() {
        const d = held.up ? -1 : held.down ? 1 : 0; if (!d) hold = 0;
        if (hit("up") || hit("down") || (d && ++hold > 14 && hold % 3 === 0)) { const nt = Math.max(0, Math.min(most, top + d)); if (nt !== top) { top = nt; AU.sfx("cursor"); } }
        if (hit("a") || hit("b")) { pop(this); res(); }
      },
      draw() {
        box(8, 8, W - 16, H - 16); text("History", 16, 14, "#ffd76a"); text(`${Math.min(rows.length, top + per)}/${rows.length}`, W - 16, 14, "#8a94b8", false, 8, "right");
        rows.slice(top, top + per).forEach(([s, c], i) => { if (s) text(s, 16, 30 + i * 11, c); });
        if (top < most) cursorDown(W - 20, H - 18); // more below (the count up top says how far back you are)
      },
    }));
  }
  async function journal() {
    const qids = Object.keys(S.quests).sort((a, b) => (S.quests[a].state === "active" ? 0 : 1) - (S.quests[b].state === "active" ? 0 : 1));
    const lids = openLeads();
    // pages: 0 quests, 1 leads, 2 the story so far (left/right turn them)
    let page = qids.length ? 0 : lids.length ? 1 : 2; const keep = [0, 0];
    for (;;) {
      if (page === 2) { const r = await storySoFar(qids.length, lids.length); if (r === -2) { page = 1; continue; } if (r === -3) { page = 0; continue; } return; }
      const ids = page === 0 ? qids : lids;
      let cur = keep[page];
      const view = push({ update() {}, draw() {
        box(8, 120, W - 16, H - 126);
        if (!ids.length) { wrap(page === 0 ? "No side quests yet. People in town might need a hand." : "No leads. When somebody mentions where or when something happens, it goes here.", CH()).flat().slice(0, 7).forEach((l, n) => text(l, 16, 128 + n * 11, "#cde")); return; }
        const rows = [];
        if (page === 0) {
          const q = G.quests[ids[cur]] || {}, st = S.quests[ids[cur]];
          for (const l of wrap(q.desc || "", CH()).flat()) rows.push([l, "#fff"]);
          // the latest log line (what to do next) comes before the timing note, so a long note is what gets cut
          if (st.log.length) for (const l of wrap(st.log[st.log.length - 1], CH()).flat()) rows.push([l, "#cde"]);
          if (q.when && st.state === "active") { const wn = fmt(q.when); for (const l of wrap(/^when\b/i.test(wn) ? wn : "When: " + wn, CH()).flat()) rows.push([l, "#9cf"]); }
        } else for (const l of wrap(fmt(G.leads[ids[cur]].text), CH()).flat()) rows.push([l, "#fff"]);
        rows.slice(0, 7).forEach(([l, c], n) => text(l, 16, 128 + n * 11, c));
      } });
      const maxL = Math.floor((W - 40) / 8);
      const items = page === 0
        ? qids.map((id) => ({ label: (G.quests[id] || {}).name || id, right: S.quests[id].state === "done" ? "done" : S.quests[id].state === "fail" ? "x" : null, color: S.quests[id].state === "active" ? "#fff" : "#8a8a9a" }))
        : lids.map((id) => { const t = fmt(G.leads[id].text); return { label: t.length > maxL ? t.slice(0, maxL - 3).replace(/\s+\S*$/, "") + "..." : t }; });
      const tabs = (k) => { // header tabs, top right: the page you're on in yellow
        const a = `Quests ${qids.length}`, b = `Leads ${lids.length}`, x1 = W - 16 - (a.length + b.length + 6) * 8;
        text("<", x1 - 4, 15, "#8a90a8"); text(a, x1 + 8, 15, page === 0 ? "#ffd76a" : "#8a90a8"); text(b, x1 + (a.length + 3) * 8, 15, page === 1 ? "#ffd76a" : "#8a90a8"); text(">", W - 20, 15, "#8a90a8");
        text("Story >", 16, H - 14, "#8a90a8", false);
      };
      const r = await list({ x: 8, y: 8, w: W - 16, rows: 7, title: "Journal", items: items.length ? items : [{ label: "(nothing yet)", disabled: true }], pages: true, start: Math.min(cur, Math.max(0, items.length - 1)), onMove: (i) => (cur = keep[page] = i), draw2: tabs });
      pop(view);
      if (r === -2) { page = page === 0 ? 2 : 0; continue; } if (r === -3) { page = page === 0 ? 1 : 2; continue; }
      if (r < 0) return;
    }
  }
  // Journal page 3: the story so far, for coming back after a week away (or after skimming): the act and story day, the
  // last things you did (past objectives, oldest first) and what you're doing now. Left/right go back to the other pages.
  async function storySoFar(nq, nl) {
    const past = (S.story || []).slice(-7), ACTN = ["", "I", "II", "III", "IV", "V", "VI", "VII"];
    const rows = [[`Act ${ACTN[S.act] || S.act}, story day ${S.day}`, "#ffd76a"], ["", null]];
    if (past.length) { rows.push(["So far:", "#9cf"]); for (const e of past) { const ls = wrap(e.t, CH() - 2).flat(); ls.forEach((l, i) => rows.push([(i ? "  " : "- ") + l, "#b8c0d8"])); } rows.push(["", null]); }
    if (S.objective) { rows.push(["Now:", "#9cf"]); for (const l of wrap(S.objective, CH()).flat()) rows.push([l, "#fff"]); }
    if (!past.length && !S.objective) rows.push(["Nothing yet. The story starts at home.", "#cde"]);
    const per = Math.floor((H - 44) / 11), most = Math.max(0, rows.length - per); let top = most;
    return await new Promise((res) => push({
      update() {
        if (hit("up")) top = Math.max(0, top - 1); if (hit("down")) top = Math.min(most, top + 1);
        if (hit("left") && (nq || nl)) { pop(this); res(-2); } else if (hit("right") && (nq || nl)) { pop(this); res(-3); } else if (hit("a") || hit("b")) { pop(this); res(-1); }
      },
      draw() {
        box(8, 8, W - 16, H - 16); text("Journal", 16, 15, "#ffd76a");
        if (nq || nl) text("< Story so far >", W - 16, 15, "#ffd76a", true, 8, "right"); else text("Story so far", W - 16, 15, "#ffd76a", true, 8, "right");
        rows.slice(top, top + per).forEach(([s, c], i) => { if (s) text(s, 16, 32 + i * 11, c); });
        if (top < most) cursorDown(W - 20, H - 18);
      },
    }));
  }
  // ---- Noise Index (bestiary)
  async function noiseIndex() {
    const ids = Object.keys(S.bestiary).filter((id) => G.enemies[id]);
    if (!ids.length) { await say(null, "The Noise Index is empty. Win a fight to start it."); return; }
    let cur = 0;
    const view = push({ update() {}, draw() {
      const e = G.enemies[ids[cur]]; if (!e) return;
      box(8, 112, W - 16, H - 118);
      const c = GF.enemyCanvas(ids[cur], e.colors, e.size || 1); g.drawImage(c, 18, 122, Math.min(48, c.width), Math.min(48, c.height));
      text(`HP ${e.hp}  ATK ${e.atk}`, 76, 122, "#cde"); text(`Seen ${S.bestiary[ids[cur]]}`, 76, 134, "#9ab");
      { // what you have found out by hitting it: weaknesses and resistances appear once a hit has shown them
        const a = (S.kinds && S.kinds[ids[cur]]) || [], all = (w) => [...new Set([...(e[w] || []), ...(e.phases || []).flatMap((p) => p[w] || [])])];
        const kw = all("weak").filter((k) => a.includes("w:" + k)), kr = all("resist").filter((k) => a.includes("r:" + k)), unk = all("weak").length > kw.length;
        if (kw.length || unk) text("Weak: " + kw.join(", ") + (unk ? (kw.length ? ", ?" : "?") : ""), 76, 146, "#ffd76a");
        if (kr.length) text("Resists: " + kr.join(", "), 76, 158, "#9ab");
      }
      wrap(e.desc || "No notes.", CH()).flat().slice(0, 3).forEach((l, n) => text(l, 16, 176 + n * 11));
    } });
    await list({ x: 8, y: 8, w: W - 16, rows: 7, title: `Noise Index  ${ids.length}/${Object.keys(G.enemies).length}`, items: ids.map((id) => ({ label: G.enemies[id].name, right: S.bestiary[id] })), onMove: (i) => (cur = i) });
    pop(view);
  }
  // ---- Disciplines
  async function disciplineMenu() {
    const who = await pickMember("Discipline"); if (who < 0) return;
    const m = S.party[who], x = ms(m.id);
    if (!x.discs.length) { await say(null, `${G.party[m.id].name} hasn't learned a Discipline yet. Someone will have to teach one.`); return; }
    for (;;) {
      let cur = 0;
      const view = push({ update() {}, draw() {
        const d = G.disciplines[x.discs[cur]]; if (!d) return;
        box(8, 104, W - 16, H - 110);
        wrap(d.desc || "", CH())[0].slice(0, 2).forEach((l, n) => text(l, 16, 112 + n * 11, "#cde"));
        const dp = x.dp[x.discs[cur]] || 0;
        (d.skills || []).slice(0, 5).forEach(([need, sk], n) => { const got = dp >= need; text((got ? "* " : "  ") + ((G.skills[sk] || {}).name || sk), 16, 138 + n * 11, got ? "#fff" : "#777"); text(got ? "" : need + " DP", W - 64, 138 + n * 11, "#9ab"); });
      } });
      const j = await list({ x: 8, y: 8, w: W - 16, rows: 6, title: `${G.party[m.id].name}: ${x.cur ? G.disciplines[x.cur].name : "none"}`, items: x.discs.map((id) => ({ label: (x.cur === id ? "> " : "") + G.disciplines[id].name, right: (x.dp[id] || 0) + "DP" })), onMove: (i) => (cur = i) });
      pop(view);
      if (j < 0) return;
      x.cur = x.discs[j]; AU.sfx("ok");
      const oh = maxHp(m), om = maxMp(m); m.hp = Math.min(m.hp, oh); m.mp = Math.min(m.mp, om);
    }
  }
  function gainDP(m, n) {
    const x = ms(m.id); if (!x.cur || !G.disciplines[x.cur]) return [];
    const before = x.dp[x.cur] || 0, after = before + n; x.dp[x.cur] = after;
    const out = []; for (const [need, sk] of G.disciplines[x.cur].skills || []) if (after >= need && G.skills[sk] && addLearned(m.id, sk)) out.push(sk);
    return out;
  }
  // ---- Equipment
  const SLOTS = [["weapon", "Tool"], ["armor", "Wear"], ["charm", "Charm"]];
  function statLine(it) { return it && it.stats ? Object.entries(it.stats).map(([k, v]) => `${k.toUpperCase()}${v > 0 ? "+" : ""}${v}`).join(" ") : ""; }
  async function equipMenu() {
    const who = await pickMember("Equip"); if (who < 0) return;
    const m = S.party[who], x = ms(m.id);
    for (;;) {
      const view = push({ update() {}, draw() { box(8, 120, W - 16, H - 126); [["ATK", "atk"], ["DEF", "def"], ["WIT", "wit"], ["SPD", "spd"], ["HP", "hp"], ["FO", "mp"]].forEach(([l, k], n) => { text(l, 16 + (n % 3) * 80, 130 + Math.floor(n / 3) * 14, "#9ab"); text(String(stat({ id: m.id, lv: m.lv }, k)), 48 + (n % 3) * 80, 130 + Math.floor(n / 3) * 14); }); } });
      const j = await list({ x: 8, y: 8, w: W - 16, title: G.party[m.id].name, items: SLOTS.map(([s, l]) => ({ label: l + ": " + (x.equip[s] ? G.items[x.equip[s]].name : "-").slice(0, 18) })) });
      pop(view);
      if (j < 0) return;
      const slot = SLOTS[j][0];
      const own = Object.keys(S.inv).filter((k) => G.items[k] && G.items[k].kind === slot && (!G.items[k].who || G.items[k].who.includes(m.id)));
      const opts = [{ label: "(remove)" }].concat(own.map((k) => ({ label: G.items[k].name.slice(0, 18), right: "x" + S.inv[k] })));
      const k = await list({ x: 8, y: 40, w: W - 16, rows: 7, title: SLOTS[j][1], items: opts, draw2: (i) => { const it = i > 0 ? G.items[own[i - 1]] : null; box(8, H - 46, W - 16, 40); text(it ? statLine(it) : "Take it off.", 16, H - 38, "#ffd76a"); if (it) text((it.desc || "").slice(0, 29), 16, H - 26, "#cde"); } });
      if (k < 0) continue;
      if (x.equip[slot]) { S.inv[x.equip[slot]] = (S.inv[x.equip[slot]] || 0) + 1; x.equip[slot] = null; }
      if (k > 0) { const id = own[k - 1]; use(id); x.equip[slot] = id; }
      AU.sfx("ok"); m.hp = Math.min(m.hp, maxHp(m)); m.mp = Math.min(m.mp, maxMp(m));
    }
  }
  // ---- Settings
  async function settingsMenu() {
    for (;;) {
      const tsN = ["Slow", "Normal", "Fast", "Instant"][SET.text - 1], bsN = ["Slow", "Normal", "Fast"][SET.battle - 1];
      const town = window.WX && WX.townName ? WX.townName() : null;
      // [label, value shown, what choosing it does]
      const rows = [
        ["Text speed", tsN, () => (SET.text = SET.text % 4 + 1)],
        ["Music", SET.music, () => (SET.music = (SET.music + 1) % 11)],
        ["Sound", SET.sfx, () => (SET.sfx = (SET.sfx + 1) % 11)],
        ["Ambience", SET.amb == null ? 7 : SET.amb, () => (SET.amb = ((SET.amb == null ? 7 : SET.amb) + 1) % 11)],
        ["Battle speed", bsN, () => (SET.battle = SET.battle % 3 + 1)],
        ["Always run", SET.alwaysRun ? "On" : "Off", () => (SET.alwaysRun = !SET.alwaysRun)],
        ["Party follows", SET.follow ? "On" : "Off", () => (SET.follow = !SET.follow)],
        // Relaxed: people and shops keep weekday working hours whatever the real time (sky, weather and lines stay real)
        ["Hours", SET.relaxed ? "Relaxed" : "Real", () => (SET.relaxed = !SET.relaxed)],
        window.WX && WX.pickTown ? ["Weather", town ? (town.length > 14 ? town.split(",")[0].slice(0, 14) : town) : "Arden", async () => {
          const k = await choose(town ? `Weather from ${town}.` : "Weather from Arden (the game's own).", ["Pick a town", "Use Arden's own", "Back"]);
          if (k === 0) await WX.pickTown(choose, askText); else if (k === 1) WX.consent(false);
        }] : null,
        window.POST && POST.ok ? ["Look", SET.look === "classic" ? "Classic" : "Modern", () => { SET.look = SET.look === "classic" ? "modern" : "classic"; lookChanged(); }] : null,
        ["Done", null, null],
      ].filter(Boolean);
      const i = await list({ x: 8, y: 8, w: W - 16, title: "Settings", items: rows.map(([label, right]) => (right == null ? { label } : { label, right })) });
      if (i < 0 || !rows[i][2]) { saveSettings(); return; }
      await rows[i][2]();
      saveSettings();
    }
  }
  // type a line (a town, a ZIP code): a real text box over the game, so phones bring up their keyboard. null = cancelled
  function askText(prompt, placeholder) {
    return new Promise((res) => {
      const wrap = document.createElement("div"), card = document.createElement("div"), lab = document.createElement("div"), inp = document.createElement("input"), row = document.createElement("div");
      wrap.style.cssText = "position:fixed;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:rgba(4,6,16,.55)";
      card.style.cssText = "width:min(420px,86vw);padding:18px;border-radius:14px;background:linear-gradient(#1e2440,#0c0e1e);border:1px solid rgba(190,200,255,.3);box-shadow:0 10px 40px rgba(0,0,0,.6);font:600 15px Inter,system-ui,sans-serif;color:#eef1ff";
      lab.textContent = prompt; lab.style.cssText = "margin-bottom:10px";
      inp.type = "text"; inp.placeholder = placeholder || ""; inp.autocomplete = "off"; inp.setAttribute("autocapitalize", "words"); inp.enterKeyHint = "search";
      inp.style.cssText = "width:100%;box-sizing:border-box;padding:10px 12px;border-radius:9px;border:1px solid rgba(190,200,255,.35);background:#0a0d1c;color:#fff;font:600 16px Inter,system-ui,sans-serif;outline:none";
      row.style.cssText = "display:flex;gap:10px;justify-content:flex-end;margin-top:12px";
      const btn = (t, gold) => { const b = document.createElement("button"); b.textContent = t; b.style.cssText = `padding:8px 16px;border-radius:9px;border:0;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;${gold ? "background:#e8b53a;color:#1a1408" : "background:#2c3146;color:#c8ccd8"}`; return b; };
      const cancel = btn("Cancel"), ok = btn("OK", true);
      const done = (v) => { wrap.remove(); for (const k in held) held[k] = false; edge.clear(); res(v); };
      ok.onclick = () => done(inp.value.trim() || null); cancel.onclick = () => done(null);
      inp.addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") done(inp.value.trim() || null); else if (e.key === "Escape") done(null); });
      row.append(cancel, ok); card.append(lab, inp, row); wrap.append(card); document.body.append(wrap); setTimeout(() => inp.focus(), 30);
    });
  }
  // ---- Save slots
  function slotInfo(n) { try { const s = JSON.parse(localStorage.getItem(n === 0 ? AUTO_KEY : SLOT(n)) || "null"); return s; } catch (e) { return null; } }
  function slotLabel(s, n) { if (!s) return { label: (n === 0 ? "Auto" : "Slot " + n) + ": empty", disabled: true }; const nm = (G.maps[s.map] || {}).name || ""; return { label: `${n === 0 ? "Auto" : "Slot " + n}: Act ${ROMAN[s.act]} ${nm}`, right: fmtTime(s.time) }; }
  async function pickSlot(forSave) {
    const rows = []; if (!forSave) rows.push(0); rows.push(1, 2, 3);
    const items = rows.map((n) => { const it = slotLabel(slotInfo(n), n); if (forSave) it.disabled = false; if (forSave && !slotInfo(n)) it.label = "Slot " + n + ": empty"; return it; });
    const i = await list({ x: 8, y: 40, w: W - 16, title: forSave ? "Save to" : "Load", items });
    return i < 0 ? -1 : rows[i];
  }

  // ---- Minigames: fishing, darts, stars
  async function minigame(kind, opt) {
    if (AUTO) { S.last = kind === "darts" ? 30 : kind === "stars" ? 2 : "perch"; return; }
    if (kind === "fishing") return fishing();
    if (kind === "darts") return darts();
    if (kind === "stars") return stars(opt);
  }
  function fishing() {
    return new Promise((res) => {
      const FISH = [["perch", "Yellow Perch", 0.35], ["bluegill", "Bluegill", 0.3], ["bass", "Largemouth Bass", 0.18], ["catfish", "Channel Catfish", 0.12], ["boot", "A Boot", 0.05]];
      let phase = "wait", t = 0, bite = 60 + Math.random() * 160, pos = 0, vel = 2.2, zone = 40 + Math.random() * 120, zw = 22, catchT = 0, fish = null, msg = "Waiting for a bite...";
      push({ update() {
        t++;
        if (phase === "wait") { if (hit("a")) { msg = "Too early. The line goes slack."; phase = "end"; S.last = null; } if (t > bite) { phase = "bite"; t = 0; msg = "Bite! Press A!"; AU.sfx("alarm"); } }
        else if (phase === "bite") { if (hit("a")) { phase = "reel"; t = 0; let r = Math.random(); fish = FISH.find((f) => (r -= f[2]) < 0) || FISH[0]; zw = fish[0] === "catfish" ? 14 : fish[0] === "bass" ? 18 : 24; msg = "Keep the line in the green!"; } else if (t > 40) { phase = "end"; msg = "It got away."; S.last = null; } }
        else if (phase === "reel") {
          pos += vel; if (pos < 0 || pos > 196) { vel = -vel; pos = Math.max(0, Math.min(196, pos)); }
          zone += Math.sin(t / 23) * 1.4; zone = Math.max(4, Math.min(196 - zw, zone));
          if (held.a) vel = Math.max(-3, vel - 0.25); else vel = Math.min(3, vel + 0.25);
          if (pos >= zone && pos <= zone + zw) catchT++; else catchT = Math.max(0, catchT - 0.5);
          if (catchT > 90) { phase = "end"; msg = "You caught: " + fish[1] + "!"; S.last = fish[0]; AU.sfx("item"); }
          if (t > 600) { phase = "end"; msg = "The line snaps."; S.last = null; }
        } else if (phase === "end" && t++ > 1 && hit("a")) { pop(this); res(); }
      }, draw() {
        P(0, 0, W, H, "#1a3a6a"); P(0, 70, W, 154, "#2556c8"); for (let i = 0; i < 8; i++) P((i * 41 + frame) % W, 80 + i * 16, 12, 1, "#5a8af0");
        P(0, 60, W, 12, "#3f8f3a"); const fo = (W - 256) / 2; g.save(); g.translate(fo, 0); P(120, 40, 2, 34, "#6a4020"); P(121, 74, 1, 40, "#e8e8e8"); P(119, 112 + (phase === "bite" ? Math.sin(frame) * 3 : 0), 5, 4, "#f04a4a");
        if (phase === "reel") { box(20, 170, 216, 20); P(30 + zone, 176, zw, 8, "#3a9a4a"); P(30 + pos, 174, 3, 12, "#fff"); P(30, 194, Math.min(196, catchT * 196 / 90), 3, "#ffd76a"); text("Hold A to reel left", 40, 202, "#cde"); }
        g.restore(); box(8, 8, W - 16, 22); text(msg.slice(0, CH()), 14, 15);
      } });
    });
  }
  function darts() {
    return new Promise((res) => {
      let throwN = 0, score = 0, phase = "x", ax = 0, ay = 0, t = 0, hits = [];
      push({ update() {
        t++;
        if (phase === "x") { ax = Math.sin(t / 17) * 70; if (hit("a")) { phase = "y"; t = 0; } }
        else if (phase === "y") { ay = Math.sin(t / 13) * 70; if (hit("a")) { const d = Math.hypot(ax, ay); const pts = d < 6 ? 50 : d < 18 ? 25 : d < 34 ? 15 : d < 52 ? 10 : d < 70 ? 5 : 0; score += pts; hits.push([ax, ay, pts]); AU.sfx(pts >= 25 ? "item" : "hit"); throwN++; phase = throwN >= 3 ? "end" : "x"; t = 0; } }
        else if (phase === "end" && t > 20 && hit("a")) { S.last = score; pop(this); res(); }
      }, draw() {
        P(0, 0, W, H, "#2a1a14"); const cx = W / 2, cy = 100;
        for (const [r, c] of [[72, "#1a1a1a"], [70, "#e8d8a8"], [52, "#2a6a3a"], [34, "#e8d8a8"], [18, "#a83a2a"], [6, "#2a6a3a"]]) { g.fillStyle = c; g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill(); }
        for (const [x, y] of hits) { P(cx + x - 1, cy + y - 1, 3, 3, "#222"); P(cx + x, cy + y - 6, 1, 6, "#ffd76a"); }
        if (phase !== "end") { P(cx + ax - 6, cy + (phase === "y" ? ay : 0), 13, 1, "#fff"); P(cx + ax, cy + (phase === "y" ? ay : 0) - 6, 1, 13, "#fff"); }
        box(8, 184, W - 16, 32); text(phase === "end" ? `Score: ${score}. Press A.` : `Throw ${throwN + 1} of 3   Score ${score}`, 16, 192); text(phase === "x" ? "A: lock across" : phase === "y" ? "A: lock up/down" : "", 16, 204, "#cde");
      } });
    });
  }
  function stars(only) {
    const SETS = [
      ["Pegasus", [[0.25, 0.3], [0.65, 0.28], [0.68, 0.68], [0.28, 0.7], [0.12, 0.55], [0.85, 0.2]]],
      ["Cassiopeia", [[0.15, 0.4], [0.32, 0.6], [0.5, 0.42], [0.68, 0.62], [0.85, 0.38]]],
      ["Big Dipper", [[0.1, 0.3], [0.25, 0.32], [0.38, 0.38], [0.5, 0.45], [0.55, 0.65], [0.8, 0.68], [0.82, 0.45]]],
      ["Cygnus", [[0.5, 0.15], [0.5, 0.4], [0.5, 0.65], [0.5, 0.9], [0.2, 0.42], [0.8, 0.38]]],
      ["Lyra", [[0.5, 0.15], [0.42, 0.42], [0.6, 0.45], [0.38, 0.75], [0.56, 0.78]]],
      ["Scorpius", [[0.2, 0.2], [0.25, 0.35], [0.33, 0.5], [0.45, 0.62], [0.6, 0.7], [0.75, 0.68], [0.85, 0.55], [0.8, 0.42]]],
      ["Pleiades", [[0.42, 0.4], [0.5, 0.36], [0.56, 0.42], [0.48, 0.48], [0.6, 0.52], [0.53, 0.58], [0.45, 0.55]]],
      ["Aquila", [[0.5, 0.2], [0.5, 0.45], [0.5, 0.8], [0.25, 0.4], [0.75, 0.5], [0.42, 0.42], [0.58, 0.48]]],
      ["Ursa Minor", [[0.85, 0.15], [0.7, 0.25], [0.58, 0.38], [0.45, 0.5], [0.3, 0.55], [0.25, 0.75], [0.45, 0.72]]],
    ];
    return (async () => {
      let right = 0;
      const pool = Array.isArray(only) && only.length ? SETS.filter((s) => only.includes(s[0])) : SETS;
      const order = pool.slice().sort(() => Math.random() - 0.5).slice(0, 3);
      for (const [name, pts] of order) {
        const view = push({ update() {}, draw() { P(0, 0, W, H, "#050816"); for (let i = 0; i < 70; i++) P(Math.floor(GF.hash(i, 3, 9) * W), Math.floor(GF.hash(i, 5, 11) * 140), 1, 1, i % 5 ? "#445" : "#889"); for (const [x, y] of pts) { P((W - 256) / 2 + 40 + x * 176 - 1, 8 + y * 120 - 1, 3, 3, "#fff"); } box(8, 8, 110, 18); text("Which is it?", 14, 13, "#ffd76a"); } });
        const opts = [name].concat(SETS.filter((s) => s[0] !== name).sort(() => Math.random() - 0.5).slice(0, 2).map((s) => s[0])).sort(() => Math.random() - 0.5);
        const i = await list({ x: 8, y: 150, w: 150, items: opts.map((l) => ({ label: l })), cancel: false });
        pop(view);
        if (opts[i] === name) { right++; AU.sfx("item"); } else AU.sfx("back");
      }
      S.last = right;
    })();
  }
  // ---- Credits
  function credits() {
    if (AUTO) return Promise.resolve();
    const lines = (G.credits || ["ORION", "", "A Pratt Games retelling", "", "Story, world and ORION", "Chris Pratt", "", "Made with Claude", "", "Thank you for playing."]).flatMap((l) => (l.length > 30 ? wrap(l, 30).flat() : [l]));
    return new Promise((res) => { let y = H + 10; AU.play("credits");
      push({ update() { y -= held.a ? 1.6 : 0.4; if (y < -lines.length * 14 - 20) { pop(this); res(); } }, draw() { P(0, 0, W, H, "#000"); lines.forEach((l, i) => { const yy = y + i * 14; if (yy > -10 && yy < H) text(l, W / 2, yy, i === 0 ? "#e8ecff" : "#c8ccd8", false, 8, "center"); }); } });
    });
  }
  // ---- the car
  function carCanvas(dir) { return GF.carSprite ? GF.carSprite(dir) : GF.tileCanvas("car", 0, 0); }
  const CAR_BLOCK = "F^~s*iITQf";

  // ------------------------------------------------------------------ main loop
  const STEP = 1000 / 60; let lastT = 0, acc = 0;
  let INTERP = 1;
  function snapPrev() { player.opx = player.px; player.opy = player.py; cam.ox = cam.x; cam.oy = cam.y; for (const n of npcs) { n.opx = n.px; n.opy = n.py; } for (const f of followers) { f.opx = f.px; f.opy = f.py; } }
  const ip = (o, c) => (o == null ? c : o + (c - o) * INTERP);
  // Leaving the game (phone app switched away, tab hidden, window closed): nothing stays held, and if the player is
  // walking around freely the game autosaves now, because a phone may end a backgrounded app without asking.
  function leaving() {
    for (const k in held) held[k] = false;
    if (S && S.party && S.party.length && layers.length === 1 && layers[0] === field && !busy && fadeA === 0 && fadeTo === 0) { pendingAuto = false; saveGame(true); }
  }
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden") leaving(); });
  window.addEventListener("pagehide", leaving);
  function loop(now) {
    if (!lastT) lastT = now;
    acc += Math.min(250, now - lastT); lastT = now;
    let n = 0;
    while (acc >= STEP && n < 6) { tick(); acc -= STEP; n++; }
    if (n === 6) acc = 0;
    // between ticks, redraw a plain field frame at the in-between position so 120/144 Hz screens glide
    if (layers.length === 1 && layers[0] === field && M && !(fadeA > 0)) { INTERP = Math.min(1, acc / STEP); g.save(); if (MODERN()) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(KS, 0, 0, KS, 0, 0); } drawField(); g.restore(); INTERP = 1; }
    requestAnimationFrame(loop);
  }
  function tick() {
    inputFrame();
    frame++;
    if (S && layers[0] === field) { S.time++; const at = S.actTime || (S.actTime = {}); at[S.act] = (at[S.act] || 0) + 1; }
    for (let i = timers.length - 1; i >= 0; i--) if (--timers[i].n <= 0) { const t = timers.splice(i, 1)[0]; t.res(); }
    if (fadeA !== fadeTo) { fadeA += Math.sign(fadeTo - fadeA) * 0.1; if (Math.abs(fadeA - fadeTo) < 0.05) { fadeA = fadeTo; if (fadeRes) { const r = fadeRes; fadeRes = null; r(); } } }
    else if (fadeRes) { const r = fadeRes; fadeRes = null; r(); }
    // a finished dialogue line stays on screen for the frame after it closes, so the next line (or the field) replaces it
    // without a one-frame gap; it is cleared here, before anything updates
    for (let i = layers.length - 1; i >= 0; i--) if (layers[i].dead) layers.splice(i, 1);
    const top = layers[layers.length - 1];
    snapPrev();
    if (top) top.update();
    if (pendingAuto && S && layers.length === 1 && layers[0] === field && !busy && fadeA === 0 && fadeTo === 0) { pendingAuto = false; if (S.party && S.party.length) saveGame(true); }
    if (layers[0] === field && M) {
      // a banner set mid-scene waits (frozen, not drawn) until the scene hands control back, so it never sits on top of dialogue or a menu
      // one already on screen when a scene starts is spent: it must not come back afterwards with a stale hint
      if (banner && banner.shown > 45 && busy) banner = null; // read for most of a second at least
      if (enterBanner > 0 && layers.length <= 1) enterBanner--; else if (banner && banner.t > 0 && layers.length <= 1 && !busy) banner.t--;
      for (let i = emotes.length - 1; i >= 0; i--) if (--emotes[i].t <= 0) emotes.splice(i, 1);
    }
    if (layers[0] === field && top !== field) { for (const n of npcs) if (n.moving) updateNpc(n); }
    if (layers[0] === field && M) fire("tick");
    g.save();
    shx = shy = 0; worldOn = false;
    if (MODERN()) { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.restore(); }
    if (shakeT > 0) { shakeT--; shx = Math.round(rnd(-2, 2)); shy = Math.round(rnd(-2, 2)); g.translate(shx, shy); }
    for (const l of layers) l.draw();
    g.restore();
    if (MODERN() && !worldOn) POST.hide();
    if (fadeA > 0) { g.globalAlpha = fadeA; P(0, 0, W, H, fadeColor); g.globalAlpha = 1; }
    if (flashT > 0) { flashT--; if (flashT % 4 < 2) { g.globalAlpha = 0.7; P(0, 0, W, H, "#fff"); g.globalAlpha = 1; } }
    if (AUDIODBG && AU.state) { const a = AU.state(); text(`audio ${a.ctx} ${a.track || "-"} lvl ${a.level.toFixed(3)}`, 4, H - 10, a.level > 0.002 ? "#7f7" : "#f77", true); } // ?audiodebug
    edge.clear();
  }

  // ------------------------------------------------------------------ debug hooks (for testing)
  async function smoke() {
    const errs = []; let n = 0;
    for (const id of Object.keys(G.scripts)) {
      for (const k of [0, 1, 2]) { // a few random branch rolls
        try { ENDED = false; await run(G.scripts[id]); n++; } catch (e) { if (e === GAMEOVER) { n++; continue; } errs.push(id + ": " + e.message); break; }
      }
    }
    return { ran: n, errs };
  }
  function mapShot(id) {
    const m = G.maps[id]; const w = m.tiles[0].length, h = m.tiles.length;
    const c = document.createElement("canvas"); c.width = w * TS; c.height = h * TS; const x = c.getContext("2d");
    const saveM = M, saveG = g, saveMID = MID; M = m; MID = id; analyzeMap(m, id); g = x;
    try { for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) drawTile(tx, ty, tx * TS, ty * TS, 0);
      for (let ty = 0; ty < h; ty++) for (let tx = 0; tx < w; tx++) { const k = tallAt(tx, ty); if (k) drawTop(k, tx, ty, tx * TS, ty * TS); }
      for (const e of (m.events || [])) if (e.on === "act" && m.tiles[e.y][e.x] === "E" && /^!\w+$/.test(e.cond || "") && JSON.stringify(G.scripts[e.script] || []).includes('["give"')) g.drawImage(GF.chestTile(false), e.x * TS, e.y * TS);
    } finally { M = saveM; g = saveG; MID = saveMID; if (M) analyzeMap(M, MID); }
    for (const n of m.npcs || []) x.drawImage(GF.charCanvas(G.looks[n.look] || G.looks.man1, n.dir || "down", 0), n.x * TS, n.y * TS - 11);
    return c.toDataURL();
  }
  // ---- the plugin API (SPEC-V3 "X"): what hooks, G.cmd functions and tile drawers receive
  X = {
    G, GF, AU, SET, qs, TS, H, player, cam, field, layers, emotes, DIRS,
    get W() { return W; }, get g() { return g; }, get modern() { return MODERN(); }, tw, rrect, get S() { return S; }, get M() { return M; }, get MID() { return CTXMAP || MID; }, get mapId() { return MID; },
    get npcs() { return npcs; }, get followers() { return followers; }, get frame() { return frame; }, get busy() { return busy; }, get banner() { return banner && banner.t > 0 ? banner : null; }, get AUTO() { return AUTO; }, get fadeA() { return fadeA; }, get life() { return G.life; },
    P, text, box, wrap, CH, say, choose, askText, list, card, wait, fade, showBanner, emote, cond, condAt, run, runCmds, runScriptId, builtin: (c) => builtin(c, [c], 0),
    warpTo, loadMap, tileAt, solidAt, npcAt, npcVisible, addNpc, removeNpc, tryStep: npcTryStep, push, pop, hit, held, actorPos, drawActor,
    fire, collect, filter, timeOfDay, ip, fmt, here: (id) => (G.life ? G.life.here(id, X) : false), updateCamera, lookFor,
  };
  window.ORION = {
    smoke, mapShot, minigame, credits, SET, ms, api: X, get life() { return G.life; },
    // pin the clock for tests and shots: ORION.clock({hour: 22, dow: "sat"}) / ({date: "2027-01-13", hour: 3}) / (null) to follow the real clock again
    clock(o) { if (G.life) { G.life.pin(o || null); if (M) { npcs = npcs.filter((n) => !n.def._body); fire("mapLoad", MID, M); } return G.life.clock(MID); } },
    playtime: () => Object.fromEntries(Object.entries((S && S.actTime) || {}).map(([a, f]) => [a, Math.round(f / 60)])),
    get S() { return S; }, get map() { return MID; }, get busy() { return busy; }, get ended() { return ENDED; }, run: (id) => runScriptId(id), cond, warp: (m, x, y) => warpTo(m, x, y, true),
    battle: (t, o) => battle(t, o || {}), give: (id, n) => (S.inv[id] = (S.inv[id] || 0) + (n || 1)),
    level: (lv) => S.party.forEach((m) => { m.lv = lv; learnUpTo(m); m.hp = maxHp(m); m.mp = maxMp(m); }),
    join: (id) => { if (!S.party.some((p) => p.id === id)) S.party.push(makeMember(id, S.party[0].lv)); resetFollowers(); }, layers,
    async quickStart(map, x, y, act) { S = newState(); if (act) { S.act = act; if (G.life) G.life.initState(S, true); S.actDay = S.day; } S.party = [makeMember("orion", 1)]; layers.length = 0; push(field); loadMap(map, x, y); updateCamera(); },
    set(st) { S = migrate(st); layers.length = 0; push(field); loadMap(S.map, S.x, S.y); updateCamera(); },
    // Load a simulator checkpoint (tools/checkpoints/actN.json) as a playable save: realistic levels, gear and party.
    checkpoint(cp, map, x, y) {
      const LV = { 1: 1, 2: 4, 3: 9, 4: 13, 5: 16, 6: 18, 7: 21 }, lv = LV[cp.act] || 1;
      S = newState(); Object.assign(S, { act: cp.act, actTitle: cp.actTitle || "", flags: Object.assign({}, cp.flags), inv: Object.assign({}, cp.inv), gold: Math.max(200, cp.gold || 0), counters: cp.counters || {} });
      if (G.life) { S.day = cp.day || 1; G.life.initState(S, true); S.actDay = S.day; }
      for (const [q, st] of Object.entries(cp.quests || {})) S.quests[q] = { state: st === "done" ? "done" : "active", log: [] };
      S.party = (cp.party || ["orion"]).filter((id) => G.party[id] && id !== "evan").slice(0, 4).map((id) => makeMember(id, lv));
      for (const [id, ds] of Object.entries(cp.discs || {})) { const x = ms(id); for (const d of ds) if (G.disciplines[d] && !x.discs.includes(d)) x.discs.push(d); if (!x.cur && x.discs[0]) x.cur = x.discs[0]; }
      // gear: best affordable tier for this act from each member's own equipment list
      const tierPrice = { 1: 60, 2: 160, 3: 400, 4: 700, 5: 1000, 6: 1300, 7: 2000 }[cp.act] || 60;
      for (const m of S.party) for (const slot of ["weapon", "armor", "charm"]) { const cand = Object.entries(G.items).filter(([k, it]) => it.kind === slot && (!it.who || it.who.includes(m.id)) && (it.price || 0) <= tierPrice).sort((a, b) => (b[1].price || 0) - (a[1].price || 0)); if (cand[0]) ms(m.id).equip[slot] = cand[0][0]; }
      for (const m of S.party) { m.hp = maxHp(m); m.mp = maxMp(m); }
      S.inv.coffee = (S.inv.coffee || 0) + 5; S.inv.first_aid = (S.inv.first_aid || 0) + 3;
      layers.length = 0; push(field); loadMap(map, x, y); updateCamera();
    },
  };

  // boot
  if (qs.has("mute")) AU.muted = true;
  saveSettings();
  GF.loadWolf("assets/wolf.png");
  const go = () => { fire("boot"); requestAnimationFrame(loop); if (qs.get("map")) { window.ORION.quickStart(qs.get("map"), qs.get("x") != null ? +qs.get("x") : null, qs.get("y") != null ? +qs.get("y") : null, qs.get("act") ? +qs.get("act") : 0); if (qs.get("battle")) setTimeout(() => battle(qs.get("battle"), {}), 300); } else title(); };
  // boot after the whole page has parsed, so engine files loaded after this one (life.js, weather.js, amb.js...) have registered
  const boot = () => { if (document.fonts && document.fonts.load) Promise.all([FONT, MFONT(8), MFONT(16)].map((f) => document.fonts.load(f))).then(go, go); else go(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();

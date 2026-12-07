// ORION Retro, Acts III-IV growth package C: "Seventy Metres" (content/x/80_cantoria.js). Prefix og_ (maps, scripts,
// flags, items, people, barks, talks, condition words, tokens; quest qog_nave). Design: Design/ACT34-GROWTH.md §3.0, §3.C,
// §3.4, §4 (binding); Design/audit/G34-WRITER-BRIEF.md; STORY-BIBLE §1.2, §2.1.
//
// THE IDEA. The parish church on the Campo (R4's locked side door, MESSA FERIALE ORE 18) is unnamed and fictional. Its
// nave is seventy metres from the chancel steps to the west door. The organ is in the cantoria over the west door; the
// schola sings from the stalls by the altar. Every Sunday at six the sung Mass drags. Don Corrado has asked the organist,
// Ercole Bruni (forties, appointed last year), to "follow the schola". Ercole says Chiara Lorusso, the schola's director,
// drags; she says he rushes and then waits. Orion paces the nave (91 paces at his Monument stride, 65 to 50 m: 70.0 m)
// and films, from the loft rail at 240 frames a second, a pair of hymnals slapped together on the chancel steps: the
// sound arrives a fifth of a second after the books meet. Each musician hears the other a fifth of a second late and
// waits for it, so the waits add up. The fix is to stop listening and play to Chiara's hand, seen in a mirror on the
// console (organists in west galleries really do play ahead of what they hear, and console mirrors are standard).
// Chapter 2: with everyone on the hand, organ and voices land together only in the middle of the nave, pew twelve,
// where two old women have always sat.
//
// THE NUMBERS (every number in the file comes from these)
//   Stride 50/65 = 0.769 m. 91 paces = 70.0 m. Speed of sound c = 331.3 + 0.606 T m/s (343.4 at 20 C).
//   The nave's thermometer (og_navet) is modelled from Rome's outdoor temperature: round(9 + T/2), clamped 10..24 C
//   (an unheated stone church). The delay is 70 / c: 0.203-0.208 s, so the clip shows {og_frames} = 49 or 50 frames
//   at 240 fps. Orion multiplies by 343 (70.0 or 71.5 m); Elise, if in the party, puts in the temperature and gets
//   {og_dist} (69.4-70.7 m: one frame is 1.4 m of sound). "A fifth of a second" throughout.
//
// SCHEDULES (Rome's clock: every term below reads the clock at og_church, Europe/Rome; nothing adds hours to Arden's)
//   Church open: Mon-Sat 07:30-12:30, 16:00-19:30; Sundays and holy days 08:00-13:00, 16:30-19:30; and during any Mass.
//   Masses: weekdays 08:00 (said, no organ) and 18:00 (organ; Chiara cantor on Tue and Thu). Sundays and holy days
//   (holy days: 1 and 6 Jan, Easter, 15 Aug, 1 Nov, 8 Dec, 25 Dec) 09:00, 11:00 and 18:00 (sung, with the schola).
//   Christmas: Midnight Mass 00:00 on the 25th (sung). Civil holidays (25 Apr, 1 May, 2 Jun, Pasquetta, 26 Dec) keep the
//   weekday Masses. The Triduum (it_triduum): Holy Thursday's only Mass is 18:00 (sung); Good Friday and Holy Saturday
//   have no Mass; the Easter Vigil is Saturday 21:00. Mass lengths: 30, 40, 55-60, sung 70-75, Vigil 120 minutes.
//   Ercole (og_erc_loft / og_erc_bar): plays every Mass but the weekday 08:00. Practice Mon-Fri 12:00-15:30 (through
//     the riposo; Guido leaves him the wicket door) and weeknights from 21:00 to 02:30 (nights that start Mon-Fri);
//     Saturday 09:00-12:00; Sundays and holy days between the morning Masses (08:45-13:00). Thursday rehearsal 20:00-21:30.
//     Espresso at the Campo bar (rv_campo 6,4) Mon-Fri 11:30-12:00 and 20:30-21:00, Sat 08:30-09:00, Sun 17:00-17:45.
//     Away 10-20 August (og_away: a substitute plays). Silent from Holy Thursday 19:00 to the Vigil (Sat 20:45-23:00 he's
//     back): no practice either. "Not a rule for practice. A rule for me."
//   Chiara (og_withchiara): the sung Masses, the Tue/Thu 18:00 Mass as cantor, the Thursday rehearsal 20:00-21:30 (not in
//     July and August: og_summer, when the schola is away and she sings the Sunday six o'clock alone). She teaches at a
//     liceo (Lazio 2026/27 term: 15 Sep - 8 Jun); only her lines say so, inside og_term.
//   Guido (og_guido_in): opening hours plus half an hour either side, and every Mass from 30 minutes before.
//   Don Corrado: at every Mass; the parish office (the sacristy) 10:00-12:00 Mon-Fri, not holy days.
//
// QUEST qog_nave "Seventy Metres" (starts in Act IV only; finishable in any later act: Rome stays on the flight menu)
//   1 The door: closed hours with Ercole in (riposo, night): the organ stops mid-phrase, a Roman word, the wicket door
//     (og_front). Open hours with Ercole in: the same inside by the door (og_hook_in). Ercole out: Guido starts it.
//   2 The nave (og_steps): ninety-one paces from the chancel steps to the west door.                           og_paced
//   3 Measure and 4 the turn (Ercole in the loft): the hymnals on the steps, the frames; stop listening.       og_turn
//   5 The mirror: Cal's scooter mirror (Cal in the party, Rome 08-24) or Guido's vesting mirror from the sacristy.
//   6 Try it (og_try): Guido waving from the chancel if he's in; otherwise the empty chancel, then a phone video.  Done.
//   Chapter 2 "The Middle" (no quest, missable): at a sung or cantor Mass or the Thursday rehearsal, with Ercole playing.
// 07:00 MONDAY PATH (Rome 13:00, riposo): Campo, church front -> the organ stops -> knock -> Ercole at the wicket (quest)
//   -> chancel steps -> loft: measure, turn, mirror (Cal's; else the sacristy) -> try it alone -> done. 28 Oct (Rome
//   12:00): open, Guido in, Ercole up at noon: the hook inside, Guido waves. Night (Rome 21:00-02:30, Mon-Fri nights):
//   the wicket, then all of it. All indoors; weather never gates anything.
// PEOPLE og_ercole (Ercole Bruni), og_chiara (Chiara Lorusso), og_corrado (Don Corrado), og_guido (Guido, sacristan),
//   the schola and two old women (unnamed scene NPCs).
// MAPS og_church (20x36, region rome), og_loft (16x8, region rome).
// PUSHES (add-only): rv_campo: one act event at the church front (22,3) and Ercole's body at the bar (6,4) by schedule;
//   chained wall/window/door drawers paint the church front over rv_campo x 21-23, rows 2-3. Nothing of R4's is moved or changed.
// FLAGS set here: og_* only. Reads dw_measured (R3's Monument) for one line.
// FIGHTS none. No encounters on the new maps.
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "quests", "looks", "portraits", "people", "barks", "talks", "tileDrawers", "conds", "condWords", "places"]) G[k] = G[k] || {};

  // ===========================================================================
  // Helpers (the shared add-only set)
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
  function addEvent(mapId, e) { const m = G.maps[mapId]; if (!m) return; const [x, y] = spot(mapId, e.x, e.y, e.on === "act"); (m.events = m.events || []).push(Object.assign({}, e, { x, y })); }
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const say = (who, text) => ["say", who, text];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (p, opts) => ["choice", p, opts];
  const set = (f) => ["set", f];
  const give = (i, n) => ["give", i, n || 1];
  const take = (i) => ["take", i, 1];
  const Q = (id, op, line) => ["quest", id, op, line];
  const call = (id) => ["call", id];
  const note = (t) => ["note", t];
  const warp = (map, at) => [["sfx", "door"], ["warp", map, at]];
  const on = (n, f) => (G.hooks = G.hooks || {}, (G.hooks[n] = G.hooks[n] || []).push(f));
  const E = (t) => say("Ercole", t), Gd = (t) => say("Guido", t), Ch = (t) => say("Chiara", t), Co = (t) => say("Don Corrado", t);
  const O = (t) => say("Orion", t), Na = (t) => say("Nadia", t), Ca = (t) => say("Cal", t), El = (t) => say("Elise", t);
  const OG = "og_church", LOFT = "og_loft";
  const ON = "quest:qog_nave&!questdone:qog_nave";

  // ===========================================================================
  // Rome's clock, the parish calendar
  // ===========================================================================
  G.calendar = G.calendar || {}; G.calendar.holidays = G.calendar.holidays || {};
  Object.assign(G.calendar.holidays, {
    og_summer: { local: true, from: "07-01", to: "08-31" },          // the schola is away
    og_away: { local: true, from: "08-10", to: "08-20" },            // Ercole is away; a substitute plays
    og_xmas: { local: true, from: "12-25", to: "12-25" },            // Midnight Mass at 00:00
  });
  // holy days with Sunday Masses, and Lazio's school year, computed here (validate.js only knows from/to ranges):
  // the holy days of obligation in Italy are 1 and 6 Jan, 15 Aug, 1 Nov, 8 Dec, 25 Dec, plus Easter itself.
  // School (Lazio 2026/27): 15 Sep - 8 Jun; Christmas 23 Dec - 6 Jan; Easter Thursday to Tuesday; public holidays off.
  const L = () => G.life;
  const ck = () => (L() && L().clock ? L().clock(OG) : { y: 2026, mo: 10, d: 9, h: 13, mi: 0, dow: 1 });
  const mins = () => { const c = ck(); return c.h * 60 + c.mi; };
  const hol = (id) => !!(L() && L().holidayNow && L().holidayNow(id, OG));
  const md = () => { const c = ck(); return (c.mo + 1) * 100 + c.d; };
  const easterOff = () => { const c = ck(), e = L() && L().easterOf ? L().easterOf(c.y) : [3, 5]; return Math.round((Date.UTC(c.y, c.mo, c.d) - Date.UTC(c.y, e[0], e[1])) / 86400000); };
  const holyDay = () => [101, 106, 815, 1101, 1208, 1225].includes(md()) || easterOff() === 0;
  const feast = () => ck().dow === 0 || holyDay();
  const noSchool = () => { const v = md(), e = easterOff(); return (v >= 609 && v <= 914) || v >= 1223 || v <= 106 || (e >= -3 && e <= 2) || hol("it_public"); };
  // today's Masses in minutes after midnight: { at, len, organ, sung, cantor }
  function masses() {
    const d = ck().dow, tri = hol("it_triduum");
    if (tri && d === 5) return [];                                   // Good Friday: no Mass
    if (tri && d === 6) return [{ at: 1260, len: 120, organ: 1, sung: 1 }];   // the Easter Vigil
    if (tri && d === 4) return [{ at: 1080, len: 75, organ: 1, sung: 1 }];    // Holy Thursday, the evening Mass only
    const out = [];
    if (hol("og_xmas")) out.push({ at: 0, len: 90, organ: 1, sung: 1 });
    if (md() === 1224) out.push({ at: 1440, len: 90, organ: 1, sung: 1 });   // so the doors open for Midnight Mass at 23:45
    if (feast()) out.push({ at: 540, len: 55, organ: 1 }, { at: 660, len: 60, organ: 1 }, { at: 1080, len: 70, organ: 1, sung: 1 });
    else out.push({ at: 480, len: 30 }, { at: 1080, len: 40, organ: 1, cantor: d === 2 || d === 4 ? 1 : 0 });
    return out;
  }
  const massNow = (pre, post) => { const m = mins(); return masses().find((x) => m >= x.at - (pre || 0) && m < x.at + x.len + (post || 0)) || null; };
  const inWin = (wins) => { const m = mins(); return wins.some(([a, b]) => m >= a && m < b); };
  const silentNow = () => { if (!hol("it_triduum")) return false; const d = ck().dow, m = mins(); return (d === 4 && m >= 1140) || d === 5 || (d === 6 && m < 1245); };
  const reh = () => ck().dow === 4 && inWin([[1200, 1290]]) && !hol("og_summer") && !hol("it_triduum");
  function ercWhere() {
    if (hol("og_away") || silentNow()) return null;
    const d = ck().dow, m = mins(), wk = d >= 1 && d <= 5, x = massNow(15);
    if ((x && x.organ) || reh()) return "loft";
    if (wk && m >= 720 && m < 930) return "loft";                                   // noon, through the riposo
    if ((wk && m >= 1260) || (d >= 2 && d <= 6 && m < 150)) return "loft";          // weeknights, to 02:30
    if (d === 6 && m >= 540 && m < 720) return "loft";
    if (feast() && m >= 525 && m < 780) return "loft";                              // between the morning Masses
    if ((wk && (inWin([[690, 720], [1230, 1260]]))) || (d === 6 && inWin([[510, 540]])) || (d === 0 && inWin([[1020, 1065]]))) return "bar";
    return null;
  }
  Object.assign(G.condWords, {
    og_open: () => massNow(15) != null || inWin(feast() ? [[480, 780], [990, 1170]] : [[450, 750], [960, 1170]]),
    og_guido_in: () => massNow(30, 30) != null || inWin(feast() ? [[450, 810], [960, 1200]] : [[420, 780], [930, 1200]]),
    og_mass: () => massNow(0) != null,
    og_busy: () => { const x = massNow(0); return !!(x && x.organ) || reh(); },
    og_sung: () => { const x = massNow(15); return !!(x && x.sung); },
    og_cantor: () => { const x = massNow(15); return !!(x && x.cantor); },
    og_reh: () => reh(),
    og_withchiara: () => { const x = massNow(15); return !!(x && (x.sung || x.cantor)) || reh(); },
    og_schola: () => { const x = massNow(15); return ((!!(x && x.sung)) || reh()) && !hol("og_summer"); },
    og_erc_loft: () => ercWhere() === "loft",
    og_erc_bar: () => ercWhere() === "bar",
    og_silent: () => silentNow(),
    og_office: () => { const d = ck().dow; return d >= 1 && d <= 5 && !holyDay() && inWin([[600, 720]]); },
    og_term: () => ck().dow !== 0 && !noSchool(),
    og_shops: () => mins() >= 480,                                                   // the Campo's people are about, 08-24
    og_late: () => mins() < 300 || mins() >= 1260,                                   // the church at night
    og_closing: () => { const m = mins(), ends = feast() ? [780, 1170] : [750, 1170]; return ends.some((e) => m >= e - 20 && m < e); },
  });
  const dayNo = () => { const c = ck(); return Math.round(Date.UTC(c.y, c.mo, c.d) / 86400000); };
  const mark = (S) => { S.counters = S.counters || {}; S.counters.og_day = dayNo(); S.counters.og_min = mins(); };
  G.cmd = G.cmd || {}; G.cmdSim = G.cmdSim || {}; G.cmdSpec = G.cmdSpec || {};
  G.cmd.og_mark = async (args, X) => mark(X.S);
  G.cmdSim.og_mark = (args, S) => mark(S);
  G.cmdSpec.og_mark = (args, Er) => { if (args.length) Er("og_mark takes no arguments"); };
  // the window over the church door (R4's window tile on rv_campo) is lit only when the church is: open, or Ercole up in the loft
  if (G.maps.rv_campo) G.maps.rv_campo.litCond = Object.assign(G.maps.rv_campo.litCond || {}, { "22,2": "og_open|og_erc_loft" });
  G.condWords.og_sunpast = (S) => {
    const c = (S && S.counters) || {}; if (c.og_day == null) return false;
    // days 0 = Thursday 1 Jan 1970; Sunday = (n + 4) % 7 === 0. The first Sunday six o'clock that ends after the mark:
    const md = c.og_day, mdow = (md + 4) % 7; let sun = md + ((7 - mdow) % 7); if (sun === md && (c.og_min || 0) >= 1150) sun += 7;
    for (;;) { const t = new Date(sun * 86400000), v = (t.getUTCMonth() + 1) * 100 + t.getUTCDate(); if (v >= 810 && v <= 820) sun += 7; else break; } // Ercole is away; a substitute plays
    const n = dayNo(); return n > sun || (n === sun && mins() >= 1150);
  };
  const TERMS = ["og_open", "og_guido_in", "og_mass", "og_busy", "og_sung", "og_cantor", "og_reh", "og_withchiara", "og_schola", "og_erc_loft", "og_erc_bar", "og_silent", "og_office", "og_term", "og_shops", "og_late", "og_closing", "og_sunpast"];
  const regT = () => { if (L() && L().addTimeTerm && !regT.done) { for (const t of TERMS) L().addTimeTerm(t); regT.done = 1; } };
  regT(); on("boot", regT);

  // the nave's thermometer and the arithmetic that depends on it
  const WORDS = { 10: "Ten", 11: "Eleven", 12: "Twelve", 13: "Thirteen", 14: "Fourteen", 15: "Fifteen", 16: "Sixteen", 17: "Seventeen", 18: "Eighteen", 19: "Nineteen", 20: "Twenty", 21: "Twenty-one", 22: "Twenty-two", 23: "Twenty-three", 24: "Twenty-four" };
  const naveT = (S, X) => { let t = 15; try { if (G.condNum && G.condNum.temp) { const v = G.condNum.temp(S, Object.assign({}, X || {}, { MID: OG, mapId: OG })); if (isFinite(v)) t = v; } } catch (e) {} return Math.max(10, Math.min(24, Math.round(9 + t / 2))); };
  const cOf = (T) => 331.3 + 0.606 * T;
  const frames = (S, X) => Math.round((70 / cOf(naveT(S, X))) * 240);
  G.condWords.og_cold = (S, X) => frames(S, X) >= 50;
  G.textTokens = G.textTokens || {};
  Object.assign(G.textTokens, {
    og_navet: (S, X) => WORDS[naveT(S, X)],
    og_navet_l: (S, X) => WORDS[naveT(S, X)].toLowerCase(),
    og_c: (S, X) => cOf(naveT(S, X)).toFixed(2),
    og_frames: (S, X) => (frames(S, X) >= 50 ? "Fifty" : "Forty-nine"),
    og_d343: (S, X) => (frames(S, X) >= 50 ? "seventy-one and a half" : "seventy"),
    og_dist: (S, X) => ((frames(S, X) / 240) * cOf(naveT(S, X))).toFixed(1),
  });

  // ===========================================================================
  // People, looks, items, quest
  // ===========================================================================
  Object.assign(G.looks, {
    og_ercole: { hair: "#3a2c24", skin: "#dcae86", shirt: "#3a4a5e", pants: "#2a2a30", style: "short", acc: ["glasses"] },
    og_chiara: { hair: "#1e1612", skin: "#eac6a2", shirt: "#7a2a3a", pants: "#2a2a34", style: "long" },
    og_corrado: { hair: "#8a8a8a", skin: "#e2b48c", shirt: "#1c1c22", pants: "#1c1c22", style: "robe" },
    og_guido: { hair: "#d4d4d4", skin: "#e0b890", shirt: "#4a4438", pants: "#2e2a26", style: "bald" },
    og_lady: { hair: "#e8e8e8", skin: "#eac6a6", shirt: "#26242a", pants: "#26242a", style: "bun" },
    og_lady2: { hair: "#bcbcbc", skin: "#e2bc98", shirt: "#3a3044", pants: "#26242a", style: "bun", acc: ["glasses"] },
  });
  for (const [n, l] of [["Ercole", "og_ercole"], ["Chiara", "og_chiara"], ["Don Corrado", "og_corrado"], ["Guido", "og_guido"]]) if (!G.portraits[n]) G.portraits[n] = l;
  G.people.og_ercole = { name: "Ercole", look: "og_ercole", talk: "og_erc", sched: [
    { map: LOFT, at: "bench", face: "down", idle: "work", cond: "og_erc_loft" },
    { map: "rv_campo", at: [6, 4], face: "left", gesture: "hold:cup", cond: "og_erc_bar" },
  ] };
  G.people.og_guido = { name: "Guido", look: "og_guido", talk: "og_guido_talk", sched: [{ map: OG, at: "guido", face: "down", cond: "og_guido_in" }] };
  G.people.og_chiara = { name: "Chiara", look: "og_chiara", talk: "og_chiara_talk", sched: [{ map: OG, at: "chiara", face: "up", cond: "og_withchiara" }] };
  G.people.og_corrado = { name: "Don Corrado", look: "og_corrado", talk: "og_corrado_talk", sched: [
    { map: OG, at: "altar", face: "down", cond: "og_mass" },
    { map: OG, at: "office", face: "left", cond: "og_office" },
  ] };
  G.items.og_mirror = { name: "Vesting Mirror", kind: "key", desc: "A long mirror in a wooden frame, foxed at the corners, off two hooks in the sacristy. Guido's. The priest checks his stole in it." };
  G.quests.qog_nave = { name: "Seventy Metres", region: "Rome", giver: "Ercole Bruni",
    desc: "The sung Mass at six on Sundays drags. The organist says the schola's director drags. She says he rushes and then waits.", reward: "A mirror on the console" };
  const START = "The sung Mass at six on Sundays drags, at the church on the Campo. The organist, Ercole Bruni, says the schola drags; its director, Chiara Lorusso, says he rushes and then waits. The schola sings from the stalls by the altar. The organ is in the loft over the west door, at the other end of the nave.";
  const HOURS = " Ercole practises on weekdays from noon, through the riposo, and on weeknights from nine; on Saturday mornings; and on Sundays between the morning Masses. Out of hours, knock on the little door.";

  // ===========================================================================
  // MAP: og_church (20 x 36). North is the altar. Chancel and stalls rows 1-6, the steps row 7, the nave rows 8-34
  // (pews 1-24 on rows 10-33, pew twelve on row 21), the loft over the west door (row 35). A side chapel top left, the
  // sacristy top right (door 17,6).
  // ===========================================================================
  const C = Grid(20, 36, "t");
  C.rect(0, 0, 20, 1, "-"); C.rect(0, 35, 20, 1, "-"); C.rect(0, 0, 1, 36, "-"); C.rect(19, 0, 1, 36, "-");
  C.set(9, 35, "D"); C.set(10, 35, "D");
  C.rect(4, 1, 1, 6, "-"); C.rect(15, 1, 1, 6, "-"); C.rect(16, 6, 3, 1, "-"); C.set(17, 6, "D");   // chapel and sacristy walls
  C.rect(8, 2, 4, 1, "A");                                                                     // the altar
  C.set(2, 1, "A");                                                                            // the side altar
  for (let y = 3; y <= 6; y++) { C.set(5, y, "b"); C.set(14, y, "b"); }                       // the schola's stalls
  C.rect(5, 7, 10, 1, "X");                                                                    // the chancel steps
  for (let y = 9; y <= 33; y += 3) { C.set(3, y, "a"); C.set(16, y, "a"); }                    // the columns
  C.rect(4, 10, 5, 24, "P"); C.rect(11, 10, 5, 24, "P");                                       // pews 1-24
  C.set(1, 34, "X");                                                                           // the loft stairs
  C.set(7, 34, "e"); C.set(12, 34, "z");                                                       // the stoup, the notice board
  C.rect(16, 1, 3, 1, "k"); C.set(17, 4, "j");                                                 // vesting press, desk
  G.maps[OG] = {
    name: "The Church on the Campo", music: "church", region: "rome", tiles: C.rows(), entry: [9, 34],
    markers: { door: [9, 34], from_loft: [2, 34], steps: [9, 8], guido: [17, 8], chiara: [10, 5], altar: [9, 1], office: [18, 4] },
    npcs: [
      // the two old women at the aisle end of pew twelve, at every sung or cantor Mass and the Thursday rehearsal
      { id: "og_lady_a", x: 8, y: 21, look: "og_lady", dir: "up", pose: "sit", nudge: [0, -3], talk: "og_ladies", cond: "og_withchiara" },
      { id: "og_lady_b", x: 11, y: 21, look: "og_lady2", dir: "up", pose: "sit", nudge: [0, -3], talk: "og_ladies", cond: "og_withchiara" },
      // the schola, in the stalls (never in July and August)
      ...[[6, 3, "woman1"], [6, 4, "man2"], [6, 5, "woman3"], [6, 6, "man1"], [13, 3, "woman2"], [13, 4, "man3"], [13, 5, "woman1"], [13, 6, "man2"]]
        .map(([x, y, look], i) => ({ id: "og_sch" + i, x, y, look, dir: x < 9 ? "right" : "left", talk: "og_schola_talk", cond: "og_schola" })),
    ],
    events: [
      { x: 9, y: 7, on: "act", script: "og_steps" }, { x: 10, y: 7, on: "act", script: "og_steps" },
      ...[1, 2, 9, 10, 17, 18].map((x) => ({ x, y: 33, on: "step", script: "og_inside", cond: "og_ready" })),
      { x: 7, y: 34, on: "act", script: "og_stoup" },
      { x: 12, y: 34, on: "act", script: "og_board" },
      { x: 19, y: 2, on: "act", script: "og_vest" },
      { x: 9, y: 2, on: "act", script: "og_altar" },
      { x: 2, y: 1, on: "act", script: "og_chapel" },
      { x: 5, y: 4, on: "act", script: "og_stalls" }, { x: 14, y: 4, on: "act", script: "og_stalls" },
      { x: 16, y: 1, on: "act", script: "og_press" },
      // chapter 2's walk (L2): the front of the church, then pew twelve on the way back down the middle
      { x: 12, y: 9, area: [1, 8, 18, 9], on: "step", script: "og_l_front", cond: "og_l_mid&!og_l_front&!og_middle&og_busy&og_withchiara" },
      { x: 9, y: 20, area: [9, 19, 10, 22], on: "step", script: "og_l_pew", cond: "og_l_front&!og_middle&og_busy&og_withchiara" },
    ],
    warps: [
      { x: 9, y: 35, to: "rv_campo", x2: 22, y2: 4 }, { x: 10, y: 35, to: "rv_campo", x2: 22, y2: 4 },
      { x: 1, y: 34, to: LOFT, at: "from_stairs" },
    ],
  };

  // ===========================================================================
  // MAP: og_loft (16 x 8). The cantoria over the west door: the rail over the nave (north), the console with its back
  // to it, the organ case against the west wall, the blower room's little door.
  // ===========================================================================
  const F = Grid(16, 8, "_");
  F.rect(0, 0, 16, 1, "-"); F.rect(0, 7, 16, 1, "-"); F.rect(0, 0, 1, 8, "-"); F.rect(15, 0, 1, 8, "-");
  F.rect(1, 1, 14, 1, "f");                                    // the rail
  F.set(1, 2, "X");                                            // stairs down
  F.rect(7, 3, 2, 1, "E");                                     // the console
  F.rect(3, 5, 10, 2, "k");                                    // the organ case
  F.set(14, 7, "D");                                           // the blower room
  G.maps[LOFT] = {
    name: "The Cantoria", music: "church", region: "rome", tiles: F.rows(), entry: [2, 2],
    markers: { from_stairs: [2, 2], bench: [7, 2] },
    npcs: [],
    events: [
      { x: 9, y: 1, on: "act", script: "og_rail" }, { x: 5, y: 1, on: "act", script: "og_rail" }, { x: 12, y: 1, on: "act", script: "og_rail" },
      { x: 8, y: 3, on: "act", script: "og_console" },
      { x: 7, y: 5, on: "act", script: "og_case" }, { x: 10, y: 5, on: "act", script: "og_case" },
      { x: 14, y: 7, on: "act", script: "og_blower" },
    ],
    warps: [{ x: 1, y: 2, to: OG, at: "from_loft" }],
  };
  G.condWords.og_ready = (S) => { const f = (S && S.flags) || {}, q = (S && S.quests) || {}, done = q.qog_nave === "done" || (q.qog_nave && q.qog_nave.state === "done");
    return (!f.og_met && !f.og_l_hook && (S && S.act) === 4 && G.condWords.og_erc_loft() && !G.condWords.og_busy()) || (done && !f.og_middle && !f.og_l_mid && f.og_try && G.condWords.og_withchiara() && G.condWords.og_busy() && G.condWords.og_erc_loft()); };
  regT.done = 0; TERMS.push("og_ready"); regT();
  // chapter 2's walk is one visit: coming into the church again starts it over (from the door, at the next sung Mass)
  on("mapLoad", (X, id) => { const f = X && X.S && X.S.flags; if (id === OG && f && f.og_l_mid && !f.og_middle) { delete f.og_l_mid; delete f.og_l_front; } });

  // the church front on the Campo: one act event, Ercole's coffee by the bar
  addEvent("rv_campo", { x: 22, y: 3, on: "act", script: "og_front" });

  // ===========================================================================
  // The front, the wicket, the hook
  // ===========================================================================
  const HRS = "A card in a frame by the door: ORARIO. FERIALE 7.30-12.30, 16.00-19.30. FESTIVO 8.00-13.00, 16.30-19.30. SS. MESSE: FERIALI 8.00 E 18.00. FESTIVE 9.00, 11.00, 18.00 (CANTATA).";
  Object.assign(G.scripts, {
    og_front: [
      IF("og_open", [
        IF("og_mass", [...N("Mass is on. You go in quietly and stand at the back with the latecomers.")],
          [IF("!og_in1", [...N("The big doors are open. Inside it's cooler, and it smells of candle wax and floor polish."), set("og_in1")])]),
        ...warp(OG, "door"),
      ], [
        IF("og_reh", [
          ...N("The big doors are shut, but the little door cut into one of them is propped open on a folding chair, and inside eight or nine people are singing the same four bars over and over."),
          CH(null, [["Go in", warp(OG, "door")], ["Leave them to it", []]]),
        ], [
          IF("og_erc_loft", [call("og_wicket")], [
            IF("og_silent", [...N("The doors are shut. " + HRS, "Under it, a second card, handwritten: DAL GIOVEDÌ SANTO ALLA VEGLIA L'ORGANO TACE. From Holy Thursday to the Vigil, the organ is silent.")],
              [IF("og_late", [...N("The church doors are shut for the night.", HRS)], [...N("The church doors are shut. " + HRS)])]),
          ]),
        ]),
      ]),
    ],
    og_wicket: [
      IF("!og_met&act==4", [call("og_hook_door")], [
        IF("og_met|quest:qog_nave", [
          IF("og_busy", [...N("Through the doors, the organ and singing. You can hear what they're doing, and that you're not invited.")], [
            ...N("Through the doors, the organ. You knock on the little door cut into the big one. The music stops; feet on the stairs, a long way off; a bolt."),
            IF("og_late", [E("Come in. Quietly. The neighbours have a lawyer.")], [E("Quick, quick. Guido counts the times this door opens.")]),
            ...warp(OG, "door"),
          ]),
        ], [
          ...N("Through the doors, an organ, practising. Somebody keeps stopping and starting the same few bars."),
          ...N("You knock on the little door in the big one. The music pauses, then goes on."),
        ]),
      ]),
    ],
    og_hook_door: [
      IF("og_late", [...N("The church doors are shut for the night. Through them, very quietly, an organ on one soft stop: something fast, the same few bars, over and over.")],
        [...N("The church doors are shut for the riposo. Through them, an organ, with everything pulled out: something fast that fills the whole front of the building.")]),
      ...N("It stops in the middle of a phrase. One note hangs on a second after the rest, then that stops too.",
        "A man's voice inside says something in Roman that doesn't need translating."),
      IF("party:cal", [Ca("I don't know the word. I know the tone.")]),
      CH(null, [
        ["Knock on the little door", [
          ...N("Cut into one of the big doors is a wicket, just tall enough for a person. You knock on it.",
            "Nothing. Then feet on stairs, a long way off. A bolt, and a key that has to be argued with."),
          ["sfx", "door"],
          IF("og_late", [E("Do you know what time it is?")], [E("We're closed. Riposo.")]),
          O("We heard the organ."),
          E("Everybody hears the organ. Nobody knocks."),
          call("og_meet"),
          ...warp(OG, "door"),
        ]],
        ["Leave him to it", [...N("Behind you, after a while, the same phrase starts again from the top.")]],
      ]),
    ],
    // open hours, Ercole up in the loft: the same, inside
    og_hook_in: [
      ...N("Over and behind you, in the loft above the door, the organ is working through something with a great many notes in it.",
        "It stops in the middle of a phrase. A man up there says something in Roman that doesn't need translating."),
      IF("og_guido_in", [...N("Up at the far end, by the sacristy door, a bald man with a ring of keys looks up at the loft, then down the church at you, and lifts both hands an inch: the organist, and in a mood.")]),
      set("og_l_hook"),
      note("The loft over the door. The stairs are in the corner."),
    ],
    // L2 split: you climb to the loft yourself, and he turns round on the bench
    og_l_hook_up: [
      E("You're not here for Mass. People here for Mass don't climb up to the loft."),
      O("We heard the organ."),
      E("Then I'm sorry. That wasn't the organ, that was me."),
      call("og_meet"),
    ],
    // the meeting, wherever it happens. "Every Sunday at six, she drags."
    og_meet: [
      IF("og_bar_met", [E("Ah. Ohio.")]),
      E("Ercole Bruni. I'm the organist here. Since last year."),
      E("Every Sunday at six, she drags."),
      O("Who does?"),
      E("Chiara. Chiara Lorusso, she directs the schola, the choir. Very good musician. And every Sunday at six, she drags."),
      E("I play. I wait for her. I play, I wait. The Mass is ten minutes longer and Don Corrado looks up at the loft like it's me."),
      E("Last week he asked me, very kindly, to follow the schola. Follow! If I follow, we stop."),
      IF("party:nadia", [Na("What does she say?"), E("She says I rush, and then I wait. Which is exactly what someone who drags would say.")]),
      O("Where does she stand?"),
      E("At the other end. The stalls by the altar. And me, in the loft over the door, with my back to her."),
      O("How far is that?"),
      E("Far. Go and look. I have a fugue to fix."),
      set("og_met"), set("og_heard"),
      IF("!quest:qog_nave", [Q("qog_nave", "start", START + HOURS)], [Q("qog_nave", "step", "Ercole Bruni, the organist: \"Every Sunday at six, she drags.\" Don Corrado has asked him to follow the schola. He says if he follows, they stop.")]),
      note("The chancel steps, at the far end of the nave."),
    ],
    // inside, by the door: the hook (open hours, Ercole up) or chapter 2 (a sung Mass, the rehearsal)
    og_inside: [IF("questdone:qog_nave", [call("og_middle")], [call("og_hook_in")])],

    // ===========================================================================
    // 2. The nave
    // ===========================================================================
    og_steps: [IF("og_l_books&og_l_solo&!og_l_clap&!og_mass&!og_busy&!questdone:qog_nave", [
      IF("og_erc_loft", [call("og_l_clap_solo")], [...N("You look up at the far end. Nobody on the rail. Ercole's gone out, with your phone.")]),
    ], [
      IF("!quest:qog_nave|og_paced|questdone:qog_nave", [
        IF("og_paced", [...N("The chancel steps. Ninety-one paces from here to the west door.")],
          [...N("The chancel steps: three of them, marble, worn hollow in the middle. Behind them the stalls, and the altar.")]),
      ], [
        IF("og_mass", [...N("Mass is on. This isn't the time to walk up and down the middle of the church counting.")], [
          IF("og_erc_loft", [...N("The chancel steps: three of them, marble, worn hollow in the middle. Behind you, the stalls where the schola sings. In front of you the whole nave, and at the far end, over the west door, the loft: a rail, the top of the organ case, and the back of a man's head.")],
            [...N("The chancel steps: three of them, marble, worn hollow in the middle. Behind you, the stalls where the schola sings. In front of you the whole nave, and at the far end, over the west door, the loft and the top of the organ case.")]),
          ...N("You put your heels against the bottom step and walk it, counting."),
          ["move", "player", "to:9,8"],
          ["bubble", "player", "One. Two. Three.", { wait: false }],
          ["move", "player", "to:9,20", { speed: "walk" }],
          ["bubble", "player", "...forty-four, forty-five.", { wait: false }],
          ["move", "player", "to:9,34", { speed: "walk" }],
          ["bubble", "player", "...ninety, ninety-one.", { wait: true }],
          IF("dw_measured", [...N("Ninety-one paces to the door. The same stride you paced off at the Monument: sixty-five to fifty metres.")],
            [...N("Ninety-one paces to the door. Your stride is sixty-five paces to fifty metres. You checked it against a tape once, years ago, and it stuck.")]),
          O("Seventy metres. About."),
          IF("party:cal&party:nadia", [Ca("What's that in yards?"), Na("Seventy-seven."), Ca("Goal line to the other team's twenty-three."), Na("Don't.")]),
          set("og_paced"),
          Q("qog_nave", "step", "The nave is ninety-one of Orion's paces from the chancel steps to the west door: about seventy metres. That's how far apart the schola and the organ are. Ercole plays from the loft; the stairs are in the corner by the west door."),
          note("The loft. Stairs in the corner by the west door."),
        ]),
      ]),
    ])],

    // ===========================================================================
    // Ercole: the talk router (bar or loft)
    // ===========================================================================
    og_erc: [
      IF("holiday:it_triduum&wd:thu&!og_busy&!og_tri_said", [
        E("This evening, after the Gloria, I stop. No organ until the Vigil on Saturday night."),
        E("Not a rule for practice. A rule for me."),
        set("og_tri_said"),
      ]),
      IF("here:og_ercole&og_erc_bar", [call("og_erc_bar")], [call("og_erc_loft")]),
    ],
    og_erc_bar: [
      IF("!og_met&quest:qog_nave", [call("og_meet")], [IF("!og_met", [
        IF("!og_bar_met", [
          ...N("A man in his forties in the bar's doorway, finishing an espresso standing up. Sheet music under his arm, held shut with a rubber band."),
          E("American?"),
          O("Ohio."),
          E("I play the organ there, at the church. Ercole. If you want to hear a choir and an organ disagree, come Sunday at six."),
          IF("act==4", [E("Or come on a weekday, at noon or at night. Knock on the little door. I'll be fixing it.")]),
          set("og_bar_met"),
        ], [E("One more coffee, then upstairs. Knock on the little door.")]),
      ], [
        IF("questdone:qog_nave", [
          IF("og_middle", [E("Pew twelve. Those two were sitting in the right place before I ever came.")], [IF("og_sunpast", [E("Sunday I watched the mirror the whole Mass. My neck. But we finished at ten past seven.")], [E("Sunday. Eyes, not ears. My neck hurts already.")])]),
        ], [
          IF("og_turn", [E("A mirror. Up in the loft. I'm coming.")], [
            IF("og_paced", [E("Seventy? Upstairs. I finish this and I come.")], [E("Did you walk it? Walk it. Then come up.")]),
          ]),
        ]),
      ])]),
    ],
    og_erc_loft: [
      IF("og_busy", [IF("og_reh", [E("After. Thursday night is theirs.")], [E("Dopo. After Mass.")])], [
        IF("!og_met", [IF("og_l_hook", [call("og_l_hook_up")], [IF("act==4|quest:qog_nave", [E("Who let you up here?"), O("We heard the organ."), call("og_meet")], [E("Sunday at six. Come and hear her drag.")])])], [
          IF("!quest:qog_nave", [E("Sunday at six. Come and hear her drag.")], [
            IF("questdone:qog_nave", [call("og_after")], [
              IF("!og_paced", [E("Did you walk it? Walk it.")], [
                IF("!og_turn", [call("og_l_next")], [
                  IF("og_mirror", [call("og_try")], [
                    IF("has:og_mirror", [call("og_mount")], [call("og_where_mirror")]),
                  ]),
                ]),
              ]),
            ]),
          ]),
        ]),
      ]),
    ],

    // ===========================================================================
    // 3. Measure, 4. the turn
    // ===========================================================================
    og_measure: [
      E("Well?"),
      O("Ninety-one paces. Seventy metres."),
      E("I could have told you it was long. I walk it every day."),
      O("How fast is sound?"),
      E("Fast."),
      O("Three hundred and forty-three metres a second, at twenty degrees. Seventy metres is a fifth of a second."),
      E("A fifth of a second is nothing."),
      O("Let's look at it."),
      IF("party:nadia", [
        ...N("Nadia takes two hymnals off the shelf at the top of the stairs and goes down. A minute later she's a small figure on the chancel steps, holding a book in each hand."),
        Na("On three, or after three?"),
        O("On three."),
      ], [IF("party:cal", [
        ...N("Cal takes two hymnals off the shelf at the top of the stairs and goes down. A minute later he's a small figure on the chancel steps, holding a book in each hand like cymbals."),
      ], [IF("party:elise", [
        ...N("Elise takes two hymnals off the shelf at the top of the stairs and goes down without being asked. A minute later she's a small figure on the chancel steps, a book in each hand."),
      ], [
        ...N("You give Ercole your phone, show him the button and take two hymnals off the shelf."),
        set("og_l_solo"),
      ])])]),
      set("og_l_books"),
      IF("og_l_solo", [note("Down the whole length of the nave to the chancel steps, with a hymnal in each hand.")],
        [note("Your phone on the rail, in slow motion, with the far end of the church in the picture.")]),
    ],
    // the clap (L2 split): with someone on the steps, from the rail; alone, from the steps (og_steps)
    og_l_clap: [
      ...N("You set your phone on the rail to slow motion, two hundred and forty frames a second, with the far end of the church small in the middle of the picture."),
      IF("party:nadia", [...N("Nadia lifts the books over her head and claps them together.")], [IF("party:cal", [...N("Cal lifts the books over his head and claps them together.")], [...N("Elise lifts the books over her head and claps them together.")])]),
      ...N("You see it. Then, a moment after, the clap comes up the nave and slaps the wall behind you."),
      set("og_l_clap"),
      call("og_l_frames"),
    ],
    og_l_clap_solo: [
      ...N("You lift the books over your head and clap them together. Far away, up on the rail, a phone glints."),
      set("og_l_clap"),
      note("Back up the nave, and up the loft stairs."),
    ],
    og_l_frames: [
      E("That's the church. That's the echo."),
      O("It's not the echo. It's late."),
      ...N("You step through the clip a frame at a time, with the sound drawn as a line under the pictures. The books meet. The line stays flat. {og_frames} frames later it jumps."),
      O("{og_frames} frames, at two hundred and forty a second. A fifth of a second, a hair over. Times three forty-three: {og_d343} metres."),
      IF("party:elise", [El("{og_navet} degrees on the thermometer by the stoup. {og_c} metres a second. {og_dist}."), O("Seventy."), El("Seventy.")],
        [IF("og_cold", [O("It's cold in here, and sound's slower in the cold. Call it seventy.")], [O("Call it seventy.")])]),
      O("Paces and frames. Same answer."),
      set("og_l_frames"),
      note("Ercole's back on the organ bench, thinking about it."),
    ],
    // where the measuring has got to, when you talk to Ercole in the loft
    og_l_next: [IF("og_l_hand", [call("og_l_console")], [IF("og_l_frames", [call("og_turn")], [IF("og_l_clap", [call("og_l_frames")], [
      IF("og_l_books", [IF("og_l_solo", [E("Go on. The steps. I have the button.")], [E("Your friend is down there with two hymnals. Waiting. Like the schola.")])], [call("og_measure")]),
    ])])])],
    og_turn: [
      E("So she hears me a fifth of a second late."),
      O("And sings with what she hears. Then you hear her singing a fifth of a second after that."),
      ...N("He holds up his right hand and counts something off on it, slowly, like a man checking a bill."),
      E("So she is behind me. So I wait for her. And she hears me waiting, late, and she waits for me."),
      O("Every bar. Nobody's slow. It's seventy metres of air."),
      E("Then I play early. I play ahead."),
      O("Ahead of what? You can't hear where she is. Only where she was."),
      E("Then what?"),
      O("Stop listening to her. Watch her hand. You play on the hand, the schola sings on the hand, and nobody waits for anybody."),
      E("Thirty years I play with my ears."),
      O("I know."),
      E("You don't know. You're an engineer. You want me to play with my eyes. In front of the whole parish."),
      ...N("He sits back down on the bench, facing the organ, with the rail and the whole church behind him."),
      E("And she's behind me. Where do I see a hand?"),
      set("og_l_hand"),
      note("He plays with his back to the church. Have a look at the console."),
    ],
    // the console (L2 split): two screw holes where something used to be clamped
    og_l_console: [
      ...N("The console: three keyboards, the stop knobs in rows, a hymn list under a clothes peg, and two screw holes on top where something used to be clamped."),
      O("A mirror."),
      E("Every organist in Rome has a mirror on the console. The man before me took his when he retired. I said, leave it, I don't need it, I have ears."),
      E("Mannaggia."),
      set("og_turn"),
      Q("qog_nave", "step", "Two hymnals clapped on the chancel steps reach the loft a fifth of a second late: seventy metres again. The schola hears the organ late, Ercole hears the schola late, and each waits for the other. Nobody drags. The fix is to stop listening and play to Chiara's hand. Ercole needs a mirror on the console."),
      call("og_where_mirror"),
    ],

    // ===========================================================================
    // 5. The mirror
    // ===========================================================================
    og_where_mirror: [
      IF("has:og_mirror", [call("og_mount")], [
        IF("party:cal&og_shops", [call("og_cal_mirror")], [
          IF("og_asked_mirror", [E("The sacristy. On the wall by the press. Guido's.")], [
            E("There's one in the sacristy. Guido's, for the vestments, so Don Corrado goes out straight."),
            E("I unlocked the sacristy for the music. It's the same key as the music cupboard, which Guido doesn't know."),
            set("og_asked_mirror"),
            Q("qog_nave", "step", "Guido, the sacristan, has a long mirror on the sacristy wall for the vestments. The sacristy is off the chancel, on the right. Bring it up to the loft."),
            note("The sacristy, off the chancel."),
          ]),
        ]),
      ]),
    ],
    og_cal_mirror: [
      Ca("Hang on. There's a scooter out on the square with its mirror hanging off by one bolt. Give me ten minutes."),
      IF("og_open", [...N("Cal goes down the stairs two at a time. Below, the west door bangs.")], [...N("Cal goes down the stairs two at a time. Below, the wicket bangs.")]),
      ...N("He's back in a quarter of an hour with a round chrome mirror on a stalk and a hose clamp."),
      Ca("Kid who owns it said take it, it's been hanging like that for months. I gave him ten euros. He's going to buy a better one."),
      Ca("It's convex. You lose size, you get the whole room. Same as a truck. That's why it says objects are closer than they appear. They had to put that on there because people kept—"),
      Ca("Anyway. Convex."),
      ...N("He clamps it to the corner of the music desk and turns it until, over Ercole's right shoulder, the whole nave sits in it, tiny, with the chancel steps at the far end."),
      set("og_scooter"),
      call("og_mounted"),
    ],
    og_vest: [
      IF("og_turn&!og_mirror&!has:og_mirror", [
        ...N("On the wall by the vesting press, a long mirror in a wooden frame, where the priest checks his stole before he goes out."),
        IF("og_guido_in", [
          Gd("That's mine."),
          O("It's for the organ. For Ercole."),
          Gd("He'll break it."),
          Gd("Take it. If it breaks, he plays the funerals for nothing."),
        ], [...N("It lifts off two hooks. You leave a note for Guido on the vesting press in block capitals, which are the only capitals you've got.")]),
        give("og_mirror"),
        note("Back up to the loft."),
      ], [
        IF("og_mirror&!og_scooter", [...N("Two empty hooks and a paler rectangle on the wall where a mirror hung.")],
          [...N("A long mirror by the vesting press. You look like you got off a plane.")]),
      ]),
    ],
    og_mount: [
      ...N("Ercole clamps the mirror to the top of the console with two music clips and a lot of adjusting, until, past his own shoulder, he can see the length of the nave in it."),
      take("og_mirror"),
      call("og_mounted"),
    ],
    og_mounted: [
      E("There. That's where she'd be."),
      set("og_mirror"),
      note("The mirror's on. Now he has to play to it. Listen from the rail."),
    ],

    // ===========================================================================
    // 6. Try it
    // ===========================================================================
    og_try: [
      IF("og_guido_in", [
        ...N("Ercole leans over the rail and shouts down the church for Guido."),
        E("Guido! The steps! Stand where Chiara stands and beat!"),
        Gd("Beat what?"),
        E("Time! Your hand! Up and down!"),
        ...N("Guido, sacristan of this church for twenty-two years, stands on the chancel steps and lifts his hand at an organist for the first time in his life. He brings it down like a man killing a fly on a tablecloth."),
        ...N("Ercole plays on it. Not on anything he hears: on the hand, in the mirror. Down at the far end, Guido starts to sing along, loudly and a little flat."),
        ...N("Up here his voice comes back a fifth of a second late. It's supposed to."),
        E("It sounds wrong."),
        O("Up here. Down there it's together."),
        E("Down there is where it matters."),
        E("...Okay. Down there is where it matters."),
      ], [
        ...N("Ercole sits, puts his hands on the keys and looks up into the mirror: the nave, the chancel steps, nobody on them."),
        E("Nobody."),
        ...N("He laughs, mostly at himself."),
        E("I'm waiting for a downbeat from an empty church."),
        ...N("He gets his phone out, finds a video and props it in the corner of the mirror: Chiara Lorusso one Sunday, filmed from the front pew, beating time for the schola."),
        E("Her sister films it. For the family."),
        ...N("He plays to her hand. On the phone, tinny, the schola comes in late, the way they always did, and he doesn't wait for them."),
        E("Terrible. On Sunday they'll be on the hand too. She'll do it. She'll say she's been telling me for a year."),
      ]),
      IF("wd:sun&hour<18", [E("Tonight. If it's a disaster, I tell her it was an American.")], [E("Sunday. If it's a disaster, I tell her it was an American.")]),
      set("og_try"), ["og_mark"],
      Q("qog_nave", "done", "Ercole has a mirror on the console. At the sung Mass on Sunday at six he'll play to Chiara's hand instead of to what he hears, and the singing will follow the same hand. Neither of them drags. It's seventy metres of air, and nobody could hear it."),
    ],
    og_after: [
      IF("og_middle", [E("Pew twelve. Those two were sitting in the right place before I ever came.")], [
        IF("og_withchiara", [E("Shh. Watch.")], [E("I check the mirror now when nobody's there. Guido says it's vanity.")]),
      ]),
    ],

    // ===========================================================================
    // Chapter 2: "The Middle"
    // ===========================================================================
    og_middle: [
      set("og_l_mid"), ["unset", "og_l_front"],
      IF("og_reh", [...N("Thursday rehearsal. Eight singers in the stalls at the far end, folders open, and Chiara Lorusso in front of them with her own folder in the hand she isn't beating with.")], [
        IF("og_cantor", [...N("The weekday six o'clock. Thirty people scattered through the pews, and Chiara Lorusso at the lectern as cantor, giving the note and the beat.")], [
          IF("og_schola", [...N("The sung Mass. The church is a third full, and the schola fills the stalls by the altar, with Chiara in front of them.")],
            [...N("The sung Mass. The schola is away for the summer, so it's Chiara alone at the lectern as cantor, and the organ.")]),
        ]),
      ]),
      ...N("The organ comes in over your head. At the far end, the voices come in with it, and they stay with it. Nobody waits."),
      IF("party:elise", [El("They're on the hand.")]),
      ["move", "player", "to:9,33", { speed: "walk" }],
      ...N("You stand at the back, under the loft. Back here the organ is a shade ahead and the singing trails it, the way thunder trails lightning."),
      note("Quietly, up to the front. Listen to which one arrives first."),
    ],
    // the walk (L2 split): the player goes up the side to the front, then back down the middle (area steps on og_church)
    og_l_front: [
      set("og_l_front"),
      ...N("At the front it's the other way round: the voices first, the organ arriving after."),
      note("Back down the middle aisle, slowly."),
    ],
    og_l_pew: [
      ...N("You walk back down the middle, slowly. Hotter. Colder. You stop when the two lock together."),
      ...N("Just in front of you, at the aisle end of pew twelve, two old women in dark cardigans, where they look as though they've always sat. One has her eyes shut. The other is singing under her breath, exactly together."),
      set("og_middle"),
      call("og_chiara_last"),
    ],
    og_chiara_last: [
      IF("og_reh", [...N("When they break, Chiara comes down the nave with her bag on her shoulder.")], [...N("Afterwards, Chiara comes down the nave with her bag on her shoulder.")]),
      Ch("You're the American with the phone. He told me everything, very fast, with a drawing on a napkin."),
      O("Did it work?"),
      Ch("For the first time since he came, I didn't hear him waiting."),
      O("It's only together in the middle."),
      Ch("In the middle where?"),
      O("Pew twelve."),
      ...N("She looks at the two old women, who look back at her."),
      Ch("My first week here, I asked them why they always sit there. They said that's where you can hear."),
      Ch("I thought they meant the priest."),
    ],
    og_ladies: [IF("og_ready&questdone:qog_nave", [call("og_middle")], [
      IF("og_mass", [...N("Two old women at the end of pew twelve. One of them puts a finger to her lips without opening her eyes.")],
        [IF("og_reh", [...N("Two old women at the end of pew twelve, listening to the rehearsal with their handbags on their knees. Free music, on a Thursday.")],
          [...N("Two old women at the end of pew twelve, early for Mass, handbags on their knees.")])]),
    ])],
    og_schola_talk: [IF("og_mass", [...N("Singing. Not now.")], [...N("A finger points at Chiara, who is pointing at the music. Not now.")])],

    // ===========================================================================
    // Guido, Chiara, Don Corrado
    // ===========================================================================
    og_guido_talk: [
      IF("og_mass", [Gd("Shh. Mass.")], [
        IF("og_silent", [Gd("No organ until Saturday night. Not even practice. That part's Ercole's rule.")], [IF("holiday:og_away", [Gd("Ercole is at the sea until the twentieth. The one we have this week plays like he's driving a bus. On time, though.")], [
          IF("questdone:qog_nave", [IF("og_mirror&!og_scooter", [Gd("My mirror is on his organ. I comb my hair in the sacristy window now.")], [IF("og_sunpast", [Gd("Sunday, they finished on time. I locked up at half past seven.")], [Gd("A mirror. In my church. On the organ.")])])], [
            IF("quest:qog_nave", [
              IF("og_turn", [Gd("He wants mirrors now. Last month he wanted silence.")], [IF("og_paced", [Gd("Seventy metres? I mop it. It's longer than that.")], [IF("og_erc_loft", [Gd("He's upstairs.")], [Gd("Not now. Weekdays, at noon or at night. The little door.")])])]),
            ], [
              IF("og_erc_loft", [Gd("The organist. Upstairs. In a mood. It's the Sunday six o'clock.")], [
                Gd("The organist? Not now. He comes at twelve on weekdays and plays all through the riposo, when I've locked up. And at night, when everyone's gone home and the church is his."),
                Gd("If you want him, knock on the little door. He'll act like you've ruined his life."),
                Gd("Sunday at six they sing, and every Sunday it's a funeral. He says it's her. She says it's him. I say dinner."),
                IF("act==4", [set("og_heard"), Q("qog_nave", "start", START + HOURS), note("Ercole, the organist, in the loft.")]),
              ]),
            ]),
          ]),
        ])]),
      ]),
    ],
    og_chiara_talk: [
      IF("og_mass|og_reh", [...N("Chiara has one hand up and her eyes on the stalls. Not now.")], [
        IF("questdone:qog_nave", [Ch("He looks in the mirror now even when I'm not there. I've seen him.")],
          [Ch("He rushes, and then he waits. Rushes, waits. Like a dog on a lead."), IF("og_term", [Ch("I teach at the liceo musicale. Fourth-years. I know what rushing sounds like.")])]),
      ]),
    ],
    og_corrado_talk: [
      IF("og_mass", [...N("Don Corrado is saying Mass.")], [
        IF("questdone:qog_nave", [IF("og_sunpast", [Co("Sunday we finished at ten past seven. I don't know what you did. Ercole says physics. Chiara says she's been telling him for a year.")], [Co("Ercole tells me Sunday will finish on time. He says physics. I said I'd believe it at ten past seven.")])], [
          Co("I asked him to follow the schola. I'm a priest, not a musician. It seemed the polite thing to ask."),
          Co("Since then it's worse. Now they both follow."),
        ]),
      ]),
    ],

    // ===========================================================================
    // Things in the church and the loft
    // ===========================================================================
    og_stoup: [...N("A marble stoup by the door, and on the pillar above it a thermometer in a tin case that somebody screwed on for the heating committee. It says {og_navet_l}.")],
    og_board: [...N("The parish notice board. Mass times; the schola rehearses Thursdays at 20.00, SI CERCANO TENORI, tenors wanted, underlined twice; a coach trip to Assisi, full."),
      IF("og_silent", [...N("A new sheet: TRIDUO PASQUALE. No Mass on Friday or Saturday until the Vigil, Saturday at 21.00.")]),
      IF("holiday:christmas", [...N("A sheet in red marker: 24 DICEMBRE, MESSA DELLA NOTTE ORE 24, CON LA SCHOLA.")])],
    og_altar: [...N("The altar. A white cloth, two candles, a book on a stand, open at a page someone marked with a ribbon.")],
    og_chapel: [...N("A side chapel: a small altar, a rack of votive candles, and a coin box with a handwritten card asking for one euro, not fifty cents, the candles are not fifty cents.")],
    og_stalls: [IF("og_schola", [...N("The schola is in the stalls. Not now.")], [...N("The schola's stalls: dark wood, music stands, an empty tin of throat sweets. A card on the end: SCHOLA. NON SEDERSI. Somebody sat.")])],
    og_press: [...N("The vesting press: wide shallow drawers, and the vestments laid flat in them by color, in the order of the year.")],
    og_rail: [IF("og_l_books&!og_l_solo&!og_l_clap&here:og_ercole&!og_busy", [call("og_l_clap")], [
      IF("og_l_clap&!og_l_frames&here:og_ercole&!og_busy", [call("og_l_frames")], [IF("og_mirror&!og_try&here:og_ercole&!og_busy", [call("og_try")], [
      IF("og_mass|og_reh", [...N("Over the rail, the whole church, small and lit, and at the far end the singers.")],
        [...N("Over the rail, the whole length of the nave, down to the chancel steps seventy metres away.")]),
    ])])])],
    og_console: [IF("og_l_hand&!og_turn&here:og_ercole&!og_busy", [call("og_l_console")], [IF("og_mirror&!og_try&here:og_ercole&!og_busy", [call("og_try")], [
      IF("og_mirror", [IF("og_scooter", [...N("The console: three keyboards, the stop knobs in rows, and on the music desk a round scooter mirror on a hose clamp, aimed down the church.")],
        [...N("The console: three keyboards, the stop knobs in rows, and clamped to the top a long mirror in a wooden frame, aimed down the church.")])],
        [...N("The console: three keyboards, the stop knobs in rows, a hymn list under a clothes peg, and two screw holes on top where something used to be clamped.")]),
    ])])],
    og_case: [...N("The organ case, painted and gilded, with the front pipes standing in it in three flats, the tallest in the middle.")],
    og_blower: [IF("og_erc_loft", [...N("A little door: SOFFIERIA. Behind it, a motor hums.")], [...N("A little door: SOFFIERIA. Behind it, quiet.")])],
  });

  // ===========================================================================
  // Barks and talks
  // ===========================================================================
  Object.assign(G.barks, {
    og_erc_a: { who: "og_ercole", map: "rv_campo", r: 3, cond: "!questdone:qog_nave", lines: ["Ristretto.", "Sunday. Always Sunday."] },
    og_erc_b: { who: "og_ercole", map: "rv_campo", r: 3, cond: "questdone:qog_nave", lines: ["Watch the hand.", "Eyes, not ears."] },
    og_erc_c: { who: "og_ercole", map: LOFT, r: 2, cond: "!questdone:qog_nave&!og_busy", lines: ["Again.", "No. Again."] },
    og_erc_d: { who: "og_ercole", map: LOFT, r: 2, cond: "questdone:qog_nave&!og_busy", lines: ["Watch the hand.", "Mirror, mirror."] },
    og_erc_pq: { who: "og_ercole", holiday: "it_pasquetta", prio: 2, r: 3, lines: ["Everybody's at a picnic."] },
    og_guido_a: { who: "og_guido", r: 3, lines: ["Mind the step.", "No flash, please."] },
    og_guido_f: { who: "og_guido", r: 3, holiday: "og_away", prio: 1, lines: ["The bus driver plays at six."] },
    og_erc_tri: { who: "og_ercole", r: 3, holiday: "it_triduum", wd: "thu", prio: 2, lines: ["This evening I stop.", "Until the Vigil."] },
    og_guido_b: { who: "og_guido", r: 3, cond: "og_closing", prio: 2, lines: ["Closing soon."] },
    og_chiara_a: { who: "og_chiara", r: 3, cond: "og_reh", lines: ["Breathe at the comma.", "From the top."] },
    og_corrado_a: { who: "og_corrado", r: 3, cond: "og_office", lines: ["Buongiorno."] },
  });
  Object.assign(G.talks, {
    og_tk_pews: { who: ["nadia", "cal"], map: OG, act: "4-6", prio: 1, cond: "og_heard", lines: [
      ["Cal", "Why does everybody sit at the back in church?"],
      ["Nadia", "They came late, or they're leaving early."],
      ["Cal", "Or they want to be near the door in case of fire."],
      ["Nadia", "That's leaving early."],
      ["Cal", "At St. Brigid's, third pew on the left, it's been the same family since before I was born. No name on it. Nobody else sits there. Not even at Christmas, when it's standing room."],
      ["Nadia", "Somebody did once."],
      ["Cal", "What happened?"],
      ["Nadia", "I don't know. I'd have to ask."],
      ["Cal", "I've got a theory."],
      ["Nadia", "I know you do."],
    ] },
    og_tk_air: { who: ["cal", "elise"], map: LOFT, act: "4-6", prio: 1, cond: "og_heard", lines: [
      ["Cal", "You know what makes the whole thing go? Not the pipes. That little door. There's a motor back there, a fan in a box, and a big leather bag with weights on it to keep the pressure even."],
      ["Elise", "The reservoir."],
      ["Cal", "The reservoir. That part I understand. The rest is a thousand whistles and a man with opinions. The motor I could fix. Belt, bearings. It's a furnace blower with ambitions."],
      ["Elise", "Before the motor, somebody pumped it by hand."],
      ["Cal", "Kids, paid by the Mass. You'd get a boy on the bellows who nodded off in the sermon, and the organ just—"],
      ["Elise", "Cal."],
      ["Cal", "—went down. Mid-hymn. Like a—"],
      ["Elise", "That's the place to stop."],
    ] },
  });

  // ===========================================================================
  // Drawing
  // ===========================================================================
  const R = (g, sx, sy) => (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(sx + x, sy + y, w, h); };
  function chainDrawer(name, mapId, fn) {
    const prev = G.tileDrawers[name];
    G.tileDrawers[name] = (X, td) => (X && X.mapId === mapId ? fn(X, td) || (prev ? prev(X, td) : false) : prev ? prev(X, td) : false);
  }
  // the church: travertine floor, plaster walls with a dado, dark walnut pews facing the altar, marble steps
  const floor = (p, tx, ty) => {
    const nave = ty >= 8 && tx >= 9 && tx <= 10;
    p(nave ? "#c9b48e" : "#d9cbae", 0, 0, 16, 16);
    p(nave ? "#bba27a" : "#cbbb9a", 0, 15, 16, 1); p(nave ? "#bba27a" : "#cbbb9a", 15, 0, 1, 16);
    for (let i = 0; i < 4; i++) { const h = (tx * 13 + ty * 7 + i * 5) % 16; p(nave ? "#d6c39e" : "#e4d8be", h, (h * 3 + i * 7) % 15, 2, 1); }
    if ((tx + ty) % 2 === 0 && !nave) p("#cfc0a2", 0, 0, 15, 15);
  };
  chainDrawer("tilefloor", OG, (X, td) => { floor(R(td.g, td.sx, td.sy), td.tx, td.ty); return true; });
  chainDrawer("iwall", OG, (X, td) => {
    const p = R(td.g, td.sx, td.sy), below = X.tileAt ? X.tileAt(td.tx, td.ty + 1) : null;
    if (below == null || below === "-" || below === "D") { p("#5a5048", 0, 0, 16, 16); p("#6a6058", 0, 0, 16, 2); return true; }
    p("#e6dcc8", 0, 0, 16, 16); p("#d8cdb6", 0, 0, 16, 3); p("#a8876a", 0, 10, 16, 6); p("#c09c7c", 0, 10, 16, 1); p("#8a6a50", 0, 15, 16, 1);
    if ((td.tx + td.ty) % 4 === 0) { p("#d0c4ac", 6, 0, 4, 10); p("#ddd2bc", 7, 0, 1, 10); }
    return true;
  });
  chainDrawer("pew", OG, (X, td) => {
    const p = R(td.g, td.sx, td.sy); floor(p, td.tx, td.ty);
    const l = td.tx === 4 || td.tx === 11, r = td.tx === 8 || td.tx === 15;
    p("#5a3a26", 0, 2, 16, 4); p("#7a5236", 0, 2, 16, 1);           // the back (facing the altar, so we see it from behind)
    p("#6a4630", 0, 8, 16, 5); p("#8a5e3e", 0, 8, 16, 1); p("#4a2e1e", 0, 12, 16, 1);  // the seat
    if (l) { p("#4a2e1e", 0, 1, 2, 13); p("#8a5e3e", 0, 1, 1, 13); }
    if (r) { p("#4a2e1e", 14, 1, 2, 13); p("#6a4630", 15, 1, 1, 13); }
    p("rgba(0,0,0,0.18)", 0, 13, 16, 2);
    return true;
  });
  chainDrawer("stairs", OG, (X, td) => {
    const p = R(td.g, td.sx, td.sy);
    if (td.ty === 34) { p("#5a5048", 0, 0, 16, 16); for (let i = 0; i < 4; i++) { p("#8a7a68", 1, 2 + i * 4, 14, 2); p("#4a4038", 1, 4 + i * 4, 14, 1); } return true; }
    p("#efe8da", 0, 0, 16, 16); p("#ddd4c2", 0, 5, 16, 1); p("#ddd4c2", 0, 10, 16, 1); p("#c4b8a2", 0, 15, 16, 1);
    p("#e2d8c4", 5 + (td.tx % 3), 1, 5, 3); return true;
  });
  chainDrawer("bench", OG, (X, td) => {
    const p = R(td.g, td.sx, td.sy); floor(p, td.tx, td.ty);
    const left = td.tx < 9; p("#4a2e1e", left ? 1 : 3, 0, 12, 16); p("#6a4630", left ? 3 : 3, 1, 8, 14); p("#8a5e3e", left ? 10 : 3, 0, 2, 16);
    p("#3a2a1a", left ? 1 : 13, 0, 2, 16); return true;
  });
  chainDrawer("column", OG, (X, td) => {
    const p = R(td.g, td.sx, td.sy); floor(p, td.tx, td.ty);
    p("rgba(0,0,0,0.18)", 3, 12, 12, 3);
    p("#d8cdb4", 3, 1, 10, 13); p("#e8dfca", 2, 3, 12, 9); p("#f4eee0", 4, 2, 3, 11); p("#bfb294", 11, 3, 2, 10);
    p("#c8bc9e", 1, 12, 14, 3); p("#e0d6be", 1, 12, 14, 1);
    return true;
  });
  chainDrawer("tap", OG, (X, td) => {
    const p = R(td.g, td.sx, td.sy); floor(p, td.tx, td.ty);
    p("rgba(0,0,0,0.2)", 3, 12, 11, 3); p("#bdb39e", 6, 9, 4, 5); p("#efe9dc", 2, 4, 12, 6); p("#d6cdb8", 2, 9, 12, 1);
    p("#8aa4b0", 4, 5, 8, 3); p("#a8c2cc", 5, 5, 3, 1);
    p("#5a5048", 6, 0, 4, 3); p("#c83a2a", 7, 1, 2, 1);           // the thermometer on the pillar
    return true;
  });
  // the loft: wide boards, the rail as a stone balustrade, the console, the case and its pipes, the nave beyond the rail
  const boards = (p, tx, ty) => { p("#8a6440", 0, 0, 16, 16); for (let y = 3; y < 16; y += 4) p("#6e4e30", 0, y, 16, 1); p("#9a7450", (tx * 5 + ty * 3) % 12, 1, 4, 1); };
  chainDrawer("wood", LOFT, (X, td) => { boards(R(td.g, td.sx, td.sy), td.tx, td.ty); return true; });
  chainDrawer("iwall", LOFT, (X, td) => {
    const p = R(td.g, td.sx, td.sy);
    if (td.ty === 0) {                     // over the rail: the nave far below, the chancel lit at the end
      p("#2a241e", 0, 0, 16, 16); p("#3a3028", 0, 10, 16, 6);
      if (td.tx >= 6 && td.tx <= 9) { p("#5a4a38", 0, 2, 16, 6); p("#b89a60", 6, 3, 4, 3); }
      return true;
    }
    p("#5a5048", 0, 0, 16, 16); p("#6a6058", 0, 0, 16, 2); return true;
  });
  chainDrawer("fence", LOFT, (X, td) => {
    const p = R(td.g, td.sx, td.sy); p("#2a241e", 0, 0, 16, 6);
    p("#d8cdb6", 0, 4, 16, 3); p("#efe6d2", 0, 4, 16, 1);           // the handrail
    for (const x of [2, 7, 12]) { p("#cfc2a6", x, 7, 3, 7); p("#e6dcc4", x, 7, 1, 7); }
    p("#b8aa8e", 0, 13, 16, 3); boards(R(td.g, td.sx, td.sy + 16), 0, 0);
    return true;
  });
  chainDrawer("console", LOFT, (X, td) => {
    const p = R(td.g, td.sx, td.sy), left = td.tx === 7; boards(p, td.tx, td.ty);
    p("#4a2e1e", 0, 2, 16, 13); p("#6a4630", 0, 2, 16, 2);
    for (let k = 0; k < 3; k++) { p("#f4f0e4", 1, 5 + k * 3, 14, 2); for (let x = left ? 2 : 1; x < 15; x += 3) p("#1e1a16", x, 5 + k * 3, 1, 1); }
    if (left) for (let y = 4; y < 13; y += 2) { p("#f4f0e4", 0, y, 1, 1); } else for (let y = 4; y < 13; y += 2) p("#c83a2a", 15, y, 1, 1);
    return true;
  });
  chainDrawer("shelf", LOFT, (X, td) => {
    const p = R(td.g, td.sx, td.sy), top = td.ty === 5;
    p("#6a3a26", 0, 0, 16, 16); p("#8a4e32", 0, 0, 16, 1);
    if (top) for (let i = 0; i < 4; i++) { const h = 6 + ((td.tx * 3 + i * 5) % 7); p("#c8c0b0", 1 + i * 4, 15 - h, 3, h); p("#eae4d6", 1 + i * 4, 15 - h, 1, h); p("#3a3028", 1 + i * 4, 15 - h + 2, 3, 1); }
    else { p("#5a3020", 0, 4, 16, 12); p("#d4af37", 0, 1, 16, 1); for (let x = 2; x < 16; x += 5) p("#4a2618", x, 6, 2, 8); }
    return true;
  });
  // the Campo: the church front over rv_campo x 21-23, rows 2-3 (the door itself is the act event at 22,3; the oculus sits on R4's window 22,2, so its night glow is the church's)
  const front = (X, td) => {
    if (td.tx < 21 || td.tx > 23 || td.ty < 2 || td.ty > 3) return false;
    const g = td.g; g.save(); g.beginPath(); g.rect(td.sx, td.sy, 16, 16); g.clip();
    const p = R(g, td.sx - (td.tx - 21) * 16, td.sy - (td.ty - 2) * 16);
    p("#e4dac4", 0, 0, 48, 32); p("#d2c6ac", 0, 30, 48, 2);                  // travertine
    for (const x of [0, 40]) { p("#cfc2a6", x, 0, 8, 32); p("#eee6d4", x + 1, 0, 1, 32); }   // pilasters
    p("#bfb194", 0, 0, 48, 2);
    for (const [y, w] of [[3, 6], [4, 8], [5, 10], [6, 10], [7, 10], [8, 10], [9, 10], [10, 8], [11, 6]]) p("#a8987a", 24 - w / 2, y, w, 1);   // the oculus
    for (const [y, w] of [[4, 4], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 4]]) p("#3a4a5a", 24 - w / 2, y, w, 1);
    p("#a8987a", 23, 4, 2, 7); p("#a8987a", 21, 7, 6, 1);
    p("#bfb194", 14, 13, 20, 2); p("#e8dfcc", 14, 13, 20, 1); p("#cfc2a6", 15, 15, 18, 1);   // the cornice over the door
    const night = !!(X.cond && X.cond("og_late"));
    const open = !!(X.cond && X.cond("og_open"));
    p("#5a3a24", 17, 16, 14, 16); p("#4a2e1c", 23, 16, 2, 16);              // the doors
    if (open) { p("#2a1e14", 18, 16, 12, 16); p("#e8c070", 19, 26, 10, 6); }
    else {
      for (const y of [19, 24, 29]) p("#6e4a30", 18, y, 12, 1);
      p("#3a2414", 18, 20, 5, 11); p("#7a5236", 18, 20, 5, 1);              // the wicket in the left leaf
      p("#c8a040", 21, 25, 1, 1);
      if (night && X.cond("og_erc_loft")) { p("#e8c070", 18, 30, 5, 1); }   // a line of light under it
    }
    g.restore(); return true;
  };
  for (const n of ["wall", "window", "door"]) chainDrawer(n, "rv_campo", front);
  // the church: the congregation at Mass, the loft's bench and the mirror
  on("draw:sprites", (X, spr, ox, oy) => {
    if (!X.g) return; const T = X.TS || 16, g = X.g, cnd = (c) => !!(X.cond && X.cond(c));
    if (X.mapId === OG && cnd("og_mass")) {
      const full = cnd("og_sung") || cnd("wd:sun") ? 3 : 7;
      for (let row = 10; row <= 33; row++) for (const x0 of [4, 11]) for (let i = 0; i < 5; i++) {
        const k = row * 29 + x0 * 7 + i * 13; if (k % full) continue;
        if (row === 21 && ((x0 === 4 && i === 4) || (x0 === 11 && i === 0))) continue;
        spr.push({ y: row * T + 4, draw: () => { const q = R(g, (x0 + i) * T - ox, row * T - oy); const hair = ["#2a2420", "#8a8a8a", "#d8d8d8", "#5a3a20"][k % 4], coat = ["#2a2a34", "#5a3a3a", "#3a4a3a", "#4a4a5a"][(k >> 2) % 4];
          q(coat, 4, 3, 8, 7); q(hair, 5, -2, 6, 5); q("rgba(0,0,0,0.2)", 4, 9, 8, 1); } });
      }
    }
    if (X.mapId === LOFT) {
      spr.push({ y: 2 * T + 2, draw: () => { const q = R(g, 6 * T - ox, 2 * T - oy); q("#4a2e1e", 10, 9, 28, 5); q("#6a4630", 10, 9, 28, 1); q("#3a2414", 12, 13, 2, 3); q("#3a2414", 34, 13, 2, 3); } });
      if (cnd("og_mirror")) spr.push({ y: 3 * T + 1, draw: () => { const q = R(g, 7 * T - ox, 3 * T - oy);
        if (!cnd("og_scooter")) { q("#6a4a2a", 9, -6, 14, 10); q("#b8c8d0", 10, -5, 12, 8); q("#e8f0f4", 11, -5, 3, 6); }
        else { q("#5a5a5a", 22, -2, 1, 5); q("#9aa4aa", 18, -8, 9, 7); q("#d8e4ea", 19, -7, 7, 5); q("#f4f8fa", 20, -7, 2, 2); }
      } });
    }
  });
  G.places[OG] = Object.assign({}, G.places[OG] || {}, { windows: true });
})(window.GAME);

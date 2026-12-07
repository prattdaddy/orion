// ORION Retro expansion, X1: art polish (content/x/05_art.js). Prefix ax_. Data only: no maps, scripts or flags.
// 1. New tile codes (EXPANSION.md §2.9) for things the maps were missing. The art lives in engine/gfx.js (T.<name>),
//    so the engine draws them through GFX.tileCanvas like any other tile. Solid = 1 blocks movement.
// 2. Signature accessories (§2.9, "so silhouettes read at 16 px"): look.acc, drawn by GFX.charCanvas / poseCanvas / portrait.
//    Colors and styles of every look are unchanged; only the listed party/cast looks gain one accessory each.
(function (G) {
  G.tiles = G.tiles || {}; G.looks = G.looks || {};
  const TILES = {
    "!": ["vending", 1], "$": ["jukebox", 1], "%": ["booth", 1], "&": ["stool", 1], "(": ["radio", 1], ")": ["mailbox", 1],
    "+": ["crosswalk", 0], "/": ["puddle", 0], "0": ["leafpile", 0], "1": ["swingset", 1], "2": ["bleachers", 1], "3": ["shiprail", 1],
  };
  for (const [ch, t] of Object.entries(TILES)) if (!G.tiles[ch]) G.tiles[ch] = t; else if (G.tiles[ch][0] !== t[0]) console.warn("05_art: tile code taken", ch, G.tiles[ch]);
  const ACC = { elise: "glasses", cal: "capline", nadia: "satchel", kline: "collar", sarah: "apron", evan: "hivis", leah: "tote" };
  for (const [id, a] of Object.entries(ACC)) if (G.looks[id] && !G.looks[id].acc) G.looks[id].acc = [a];
})(window.GAME);

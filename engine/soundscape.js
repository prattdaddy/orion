// ORION Retro — soundscape glue: picks Arden's music arrangement from the real hour of the current map, and lays each
// map's ambience bed (diner murmur, gas-station hum at night, birds in the morning, wind on the ice). Weather adds its
// own rain/wind beds on top through AMB.set; this file only ever touches the beds it set itself.
// Per-map data: a map (or content/x/16_places.js) may carry `amb: "diner+hum60:0.4"` or `{morning: ..., night: ..., any: ...}`;
// otherwise the defaults below apply by map id.
(function () {
  const G = window.GAME; if (!G || !G.on) return;
  const DEF = [
    [/^lantern$/, { early: "diner:0.6", night: "diner:0.5+hum60:0.4", late: "diner:0.35+hum60:0.5", any: "diner" }],
    [/^arden_service$/, { night: "gas", late: "gas", early: "gas:0.7+traffic:0.3", any: "hum60:0.5+traffic:0.3" }],
    [/^(arden_mart|arden_bank|arden_bakery|dc_hotel|desert_motel|desert_diner|valley_motel)$/, { any: "hvac:0.6" }],
    [/^church|rome_sacristy|rome_undercroft/, { any: "church" }],
    [/^(field_lab|dp_machine|harrow_station|harrow_basement|cy_wkrd|observatory|antenna_yard)$/, { any: "server:0.5+hum60:0.5" }],
    [/^(mercer_house|tn_evan_house|tn_dana_house|tn_break_room|tn_school|cy_room12|cy_hospital|college|college_library|rome_pensione|rome_cafe|rome_farmacia|rome_library)$/, { any: "quiet" }],
    [/^(arden|tn_gate_hut)$/, { early: "birds:0.6+traffic:0.2", morning: "birds:0.7+traffic:0.4", afternoon: "traffic:0.5+birds:0.3", evening: "traffic:0.35", night: "crickets:0.5", late: "quiet" }],
    [/^(world|desert_road|cy_|harrow_ridge|cy_river|cy_lookout|cy_fence)/, { morning: "birds:0.6", afternoon: "birds:0.3", night: "crickets:0.6", late: "crickets:0.4", any: "quiet" }],
    [/^dc_city$/, { night: "traffic:0.5", late: "traffic:0.3", any: "traffic:0.8" }],
    [/^rome_city$/, { morning: "market:0.6+scooter:0.5", afternoon: "scooter:0.6+fountain:0.4", evening: "scooter:0.5+fountain:0.5", night: "fountain:0.5", late: "fountain:0.4", any: "scooter:0.5" }],
    [/^lev_/, { morning: "market:0.5", any: "wind:0.4" }],
    [/^south_port$/, { any: "sea:0.6+wind:0.5" }],
    [/^(south_station|sx_rec_room|sx_hut)$/, { any: "generator:0.4+wind:0.4" }],
    [/^(south_|sx_|dp_south)/, { any: "ice:0.6+wind:0.6" }],
  ];
  const parse = (spec) => { const o = {}; if (!spec) return o; for (const part of String(spec).split("+")) { const [n, l] = part.trim().split(":"); if (n && n !== "quiet") o[n] = l == null ? 1 : +l; } return o; };
  let mine = {};
  function bedFor(id, map) {
    const own = map && map.amb != null ? map.amb : (G.places && G.places[id] && G.places[id].amb);
    if (own != null) return own;
    for (const [re, v] of DEF) if (re.test(id)) return v;
    return null;
  }
  function apply(X) {
    try {
      const id = X.MID || X.mapId; if (!id) return;
      const life = X.life, clk = life && life.clock ? life.clock(id) : null;
      if (clk && window.AUDIO && AUDIO.setHour) AUDIO.setHour(clk.h);
      if (!window.AMB || !AMB.set) return;
      const spec = AMB.forSlot(bedFor(id, X.M), clk ? clk.slot : "afternoon");
      const want = parse(spec);
      // no birdsong or crickets in a downpour or a blizzard
      try { const w = window.WX && WX.current && WX.current(); if (w && ((w.rain || 0) > 0.3 || (w.snow || 0) > 0.5 || /storm|blizzard|whiteout/.test(w.kind || ""))) { delete want.birds; delete want.crickets; } } catch (e) {}
      for (const n in mine) if (!(n in want)) AMB.set(n, 0, 2);
      for (const n in want) if (mine[n] !== want[n]) AMB.set(n, want[n], 2);
      mine = want;
    } catch (e) { /* sound must never break the game */ }
  }
  G.on("mapLoad", (X) => apply(X));
  G.on("timeChange", (X) => apply(X));
})();

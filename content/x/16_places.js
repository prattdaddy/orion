// content/x/16_places.js — places: how each map meets the real weather and sky (E2). D3 extends this file later
// (amb, emit, props, season dressing). Keys are map ids; a map that isn't listed takes the defaults below.
//
// Fields (all optional):
//   out: 1 | 0          exposed to the sky. Default: the engine's own outdoor test (ground tiles cover > 30% of the map).
//   wx: "real"          the real weather where the map really is (Open-Meteo, or the offline climatology model)  [default]
//       "authored"      a fixed look, `authored: <kind>` (default "snow-light", the South's old steady light snow)
//       "none"          no weather at all, not even sound (spaces that aren't anywhere: the drive, the forum, the drop)
//   force: [[cond, kind], ...]   story weather on this map while cond holds (first match wins; a script's
//                                ["weather", kind] still wins over this). Kinds: clear cloud fog drizzle rain storm
//                                snow sleet blizzard whiteout.
//   sky: "real" | "fixed"        fixed keeps the authored daylight: no sun grade, no night, no moon or stars
//   noSky: true                  real light, but no moon or stars drawn (bible §0: the South never shows the moon or
//                                stars outside the one authored beat)
//   windows: true                an interior whose W tiles are real windows: the weather shows through them
//   quiet: true                  no weather sound (the silence rule: "the white has nothing")
//   ice: true                    snow and ice all year: lying snow is always full
// Region and real coordinates come from engine/life.js (L.geo); add a map's region there or with map.region / map.geo.
(function () {
  const G = window.GAME;
  const P = (G.places = G.places || {});
  const put = (ids, o) => { for (const id of ids.split(" ")) P[id] = Object.assign({}, P[id] || {}, o); };

  // spaces that aren't a place under a sky
  put("forty_gigs echo_chamber the_drop", { wx: "none", sky: "fixed", out: 0 });
  // the overworld is a map of the whole world: day and night at home, but no single place's weather on it
  put("world", { wx: "none" });

  // interiors with real windows
  put("cy_lookout", { windows: true });

  // Act VII, the South: real weather and light where possible, no moon or stars ever
  put("south_port", { noSky: true });
  put("south_station south_traverse south_plateau sx_crevasse", { noSky: true, ice: true });
  // the shelf: real weather until the storm beat (dp_south_storm sets dp_f3), then a whiteout for as long as you're out there
  put("dp_south_shelf", { noSky: true, ice: true, force: [["dp_f3", "whiteout"]] });
  // the lee of the rock: the storm is still blowing past
  put("dp_south_camp", { noSky: true, ice: true, force: [["dp_f3", "snow"]] });
  // the last maps keep exactly the look they were authored with (bible §0: south_wall, south_white, south_glass untouched)
  put("south_wall south_ledge1 south_ledge2 south_ledge3 south_ledge4", { wx: "authored", authored: "snow-light", sky: "fixed", noSky: true, ice: true });
  put("south_white south_glass", { wx: "authored", authored: "snow-light", sky: "fixed", noSky: true, ice: true, quiet: true });
})();

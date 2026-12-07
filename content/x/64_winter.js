// ORION Retro, W1: "The crossing follows the real season" (content/x/64_winter.js). Prefix wf_ (maps, scripts, flags,
// items, looks, barks, talks). Owner ruling 2026-11-21: the ice ship runs October through March (real date at the port).
// April through September the crossing is one of the rare midwinter flights: a ski-equipped cargo plane, a medical and
// resupply run, a lit skiway at the far end. Act VII's line, the vehicle, the fold, the glass and the ending don't change.
//
// THE SEASON TEST. G.condWords.wf_winter: true when the port's real local month (America/Punta_Arenas) is April to
// September. It is latched on arrival: south_port_arrive (abroad.js) sets wf_w (winter) or wf_s (ship season), and from
// then on wf_winter reads the flag, so a month boundary passing mid-act can't swap the ship for the plane under you.
// Before the latch (old saves, quickStart) it reads the live month. Registered as a time term so the tools pin around it.
// (season: isn't used for this: meteorological seasons split the ship months across spring, summer and autumn.)
//
// THE WINTER ROUTE (required, no act trigger or key line changed)
//   south_port   Halvorsen (south_halvorsen_port branches on wf_winter and calls wf_port_halv): the ship is laid up.
//   wf_hangar    the airfield hangar (port time): bag drag with the loadmaster, the pilot's briefing (twelve hours of
//                weather, no alternate, the halfway point), then a cot until the phone rings. Boarding warps to wf_plane.
//   wf_plane     the cargo bay and flight deck in the air (region wf_air, over the Southern Ocean). The ship's evening in
//                winter form: Halvorsen's soup and Elise's "This is data" (L21), Nadia timing the engines' beat,
//                qss_reckoning with Pike, the navigator (same quest id, a winter key item wf_reckoning), and Cal's
//                ch. 3 counterpart at the door window ("Same water"). Your seat ends it: the landing card, wf_flown,
//                ss_crossed (so R5's ship hold-back and A4's library window treat the crossing as done), warp wf_skiway.
//   wf_skiway    the station's skiway (station time): flare pots, the engines left running, a stretcher going out, the
//                overwinterers and a box of oranges. The vehicle warps to south_station, where the canon arrival plays.
//   Return north (optional, like the ship's jetty): wf_stn_back on south_station; then Halvorsen's "Fly south" at the port.
// Oct-Mar nothing here runs: the ship, the Drake card and A4's rail scene play exactly as before.
// FLAGS set: wf_* plus ss_crossed (end of the flight). Read: party:*, south_met_halvorsen, cr_postcard, cy_cal_loyal,
// questdone:qss_reckoning. Other files branch on wf_winter (see the W1 report for every line).
(function (G) {
  "use strict";
  for (const k of ["maps", "scripts", "items", "looks", "portraits", "barks", "talks", "places", "condWords", "hooks"]) G[k] = G[k] || {};
  const on = (n, f) => (G.hooks[n] = G.hooks[n] || []).push(f);

  // ---- the season test
  const portMonth = () => { const L = G.life; if (!L || !L.clock) return 10; return L.clock("south_port").mo; };
  G.condWords.wf_winter = (S) => {
    const f = (S && S.flags) || {};
    if (f.wf_w) return true;
    if (f.wf_s) return false;
    // saves from before W1 reached the port with no latch: whichever way they already crossed is their season
    if (f.wf_flown) return true;
    if (f.ss_crossed || f.south_station_arrived) return false;
    const m = portMonth(); return m >= 3 && m <= 8;
  };
  // ...and a pre-W1 save standing at the port gets its latch the next time the port loads
  on("mapLoad", (X, id) => {
    const S = X && X.S, f = S && S.flags;
    if (id !== "south_port" || !f || !f.south_arrived || f.wf_w || f.wf_s) return;
    if (G.condWords.wf_winter(S)) f.wf_w = true; else f.wf_s = true;
  });
  // once you've seen the hangar, Halvorsen waits there, not at the gangway; the airport road takes you back to her
  G.condWords.wf_halv_away = (S) => { const f = (S && S.flags) || {}; return G.condWords.wf_winter(S) && !!f.wf_hangar_seen && !f.wf_flown; };
  { const pm = G.maps.south_port, hp = pm && (pm.npcs || []).find((n) => n.id === "south_halvorsen_port");
    if (hp) hp.cond = hp.cond ? hp.cond + "&!wf_halv_away" : "!wf_halv_away"; }
  { const orig = G.scripts.south_airport;
    if (orig) G.scripts.south_airport = [["if", "wf_halv_away", [
      ["choice", "The airport road.", [
        ["The hangar", [["card", "The airfield, north of town.\nOne hangar with its lights on."], ["warp", "wf_hangar"]]],
        ["Somewhere else", orig],
      ]],
    ], orig]]; }
  const timeTerm = () => { if (G.life && G.life.addTimeTerm) G.life.addTimeTerm("wf_winter"); };
  timeTerm(); on("boot", timeTerm);
  // the cargo bay flies red-lit at night (the stock "red" tint; loadMap clears tints before mapLoad fires)
  on("mapLoad", (X, id) => { if (id === "wf_plane" && X && X.S && X.cond && X.cond("sun:night")) X.S.tint = "red"; });
  // the sea in front of the station freezes over in winter: the open-water rows become sea ice (and come back in summer)
  on("mapLoad", (X, id, m) => {
    if (id !== "south_station" || !m || !m.tiles || !X || !X.cond) return;
    m._wfSea = m._wfSea || m.tiles.slice();
    const frozen = X.cond("wf_winter");
    m.tiles = frozen ? m._wfSea.map((row) => row.replace(/~/g, "i")) : m._wfSea.slice();
  });

  // ---- helpers
  const say = (who, t) => ["say", who, t];
  const N = (...t) => t.map((x) => ["say", null, x]);
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const CH = (prompt, opts) => ["choice", prompt, opts];
  const set = (f) => ["set", f];
  const W = (ms) => ["wait", ms || 900];
  const Q = (id, op, line) => ["quest", id, op, line];
  const obj = (t) => ["objective", t];
  const lore = (id, ...lines) => { G.scripts[id] = N(...lines); return id; };
  function Grid(w, h, fill) {
    const g = []; for (let y = 0; y < h; y++) g.push(Array(w).fill(fill));
    return {
      set(x, y, c) { if (x >= 0 && y >= 0 && x < w && y < h) g[y][x] = c; },
      rect(x, y, rw, rh, c) { for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) this.set(x + i, y + j, c); },
      hline(x0, x1, y, c) { for (let x = x0; x <= x1; x++) this.set(x, y, c); },
      vline(x, y0, y1, c) { for (let y = y0; y <= y1; y++) this.set(x, y, c); },
      rows() { return g.map((r) => r.join("")); },
    };
  }
  const solid = (ch) => (G.tiles[ch] || [0, 1])[1];
  const taken = (m, x, y) => [].concat(m.npcs || [], m.events || [], m.warps || []).some((o) => o.x === x && o.y === y);
  function spot(mapId, x, y) {
    const m = G.maps[mapId];
    for (let r = 0; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      const tx = x + dx, ty = y + dy, ch = (m.tiles[ty] || "")[tx];
      if (ch && !solid(ch) && !taken(m, tx, ty)) return [tx, ty];
    }
    throw new Error(`64_winter: no free tile near ${mapId} ${x},${y}`);
  }

  // ---- looks, portraits, the winter key item, region and places
  Object.assign(G.looks, {
    wf_flight: { hair: "#5a4030", skin: "#e0b48a", shirt: "#5a6a3a", pants: "#4a5432", style: "short" },
    wf_pike: { hair: "#2a1a10", skin: "#c88a60", shirt: "#5a6a3a", pants: "#4a5432", style: "bun" },
    wf_loadie: { hair: "#8a8a8a", skin: "#e8c0a0", shirt: "#5a6a3a", pants: "#4a5432", style: "cap" },
    wf_red: { hair: "#3a2a1a", skin: "#d8a888", shirt: "#c02a20", pants: "#2a2a35", style: "parka" },
    wf_red2: { hair: "#6a4a2a", skin: "#f0c8a0", shirt: "#c02a20", pants: "#2a2a35", style: "hood" },
    wf_doc: { hair: "#a06030", skin: "#f0d0b0", shirt: "#3a5a8a", pants: "#2a2a35", style: "long" },
  });
  for (const [n, l] of [["Pilot", "wf_flight"], ["Pike", "wf_pike"], ["Loadmaster", "wf_loadie"], ["Engineer", "wf_loadie"], ["Winter-over", "wf_red"], ["Doctor", "wf_doc"]])
    if (!G.portraits[n] && G.looks[l]) G.portraits[n] = l;
  G.items.wf_reckoning = { name: "Set and Drift", kind: "key", desc: "Three hours at 280 knots on 180: 840 nautical miles from the last fix. The GPS put the aircraft ninety miles east of that. This proves the wind. Nothing else." };
  G.calendar = G.calendar || {}; G.calendar.regions = G.calendar.regions || {};
  G.calendar.regions.wf_air = { name: "the Southern Ocean", lat: -65, lon: -95, tz: "America/Punta_Arenas", fb: 2 };
  const P = G.places, put = (ids, o) => { for (const id of ids.split(" ")) P[id] = Object.assign({}, P[id] || {}, o); };
  put("wf_hangar", { out: 0, noSky: true });
  put("wf_plane", { out: 0, noSky: true });
  put("wf_skiway", { out: 1, noSky: true, ice: true, force: [["sun:night", "cloud"]] }); // past the port: no moon, no stars

  // ===========================================================================
  // The port (south_port and ss_town lines live in abroad.js and 62; these are the winter branches they call)
  // ===========================================================================
  Object.assign(G.scripts, {
    wf_port_halv: [
      IF("wf_flown", [
        CH(null, [
          ["Fly south", [["card", "The airfield, the cot, the phone.\nThen nine hours south."], ["warp", "south_station"]]],
          ["Not yet", [say("Halvorsen", "The phone rings when it rings.")]],
        ]),
      ], [
        IF("!wf_ph1", [
          set("wf_ph1"),
          ...N("Behind her the welder is still at the ship's bow. Sparks come down past Halvorsen into the water, and she doesn't move out of the way."),
          say("Halvorsen", "She's laid up till October. Steel in the bow. In winter we fly."),
          say("Orion", "When?"),
          say("Halvorsen", "When the station gives the pilots twelve hours of weather. There's a medical going in. You're on the manifest as freight."),
        ]),
        CH(null, [
          ["Go to the airfield", [["card", "The airfield, north of town.\nOne hangar with its lights on."], ["warp", "wf_hangar"]]],
          ["Not yet", [say("Halvorsen", "The plane doesn't wait for anybody. Go when you're going.")]],
        ]),
      ]),
    ],
  });
  G.barks.wf_b_deck = { who: "south_deckhand", map: "south_port", cond: "wf_winter", lines: ["Refit till spring.", "Mind the cables."] };

  // ===========================================================================
  // THE HANGAR (port time)
  // ===========================================================================
  const hg = Grid(28, 12, "-");
  hg.rect(1, 1, 26, 10, "t");
  // the aircraft, nose east: fuselage, wings, tail
  hg.rect(5, 5, 17, 2, "Q"); hg.set(22, 5, "Q"); hg.set(22, 6, "Q");
  hg.rect(12, 2, 2, 3, "Q"); hg.rect(12, 7, 2, 3, "Q");
  hg.rect(5, 3, 2, 2, "Q"); hg.rect(5, 7, 2, 2, "Q");
  // the scale, the cots, the briefing corner, the phone, the corkboard
  hg.set(2, 2, "E");
  hg.set(1, 8, "B"); hg.set(1, 9, "B"); hg.set(2, 9, "B");
  hg.set(24, 8, "z"); hg.hline(22, 25, 10, "b");
  hg.set(26, 3, "E"); hg.set(26, 2, "z");
  hg.set(19, 9, "K"); hg.set(20, 9, "K");
  hg.set(14, 11, "D");
  G.maps.wf_hangar = {
    name: "The Hangar", music: "south", region: "port", tiles: hg.rows(), entry: [14, 10],
    markers: { door: [14, 10] },
    amb: { any: "hvac:0.5+wind:0.4" },
    props: [{ x: 19, y: 8, t: "boxes" }, { x: 3, y: 3, t: "boxes" }, { x: 25, y: 10, t: "coffee", nudge: [0, -3] }],
    lights: [{ id: "wf_hg_a", x: 9, y: 4, r: 60, color: "#fff0c8" }, { id: "wf_hg_b", x: 20, y: 4, r: 60, color: "#fff0c8" }],
    npcs: [
      { id: "wf_loadie", x: 3, y: 2, look: "wf_loadie", dir: "left", talk: "wf_loadie" },
      { id: "wf_pilot", x: 24, y: 7, look: "wf_flight", dir: "down", talk: "wf_pilot" },
      { id: "wf_hg_halv", x: 20, y: 8, look: "south_halvorsen", dir: "left", talk: "wf_hg_halv", pose: "sit" },
    ],
    events: [
      { x: 14, y: 10, on: "step", script: "wf_hangar_in", cond: "!wf_hangar_seen" },
      { x: 2, y: 8, on: "act", script: "wf_cot" }, { x: 1, y: 8, on: "act", script: "wf_cot" }, { x: 2, y: 9, on: "act", script: "wf_cot" },
      { x: 26, y: 3, on: "act", script: lore("wf_phone", "A black phone on the wall. A card taped under it: STATION. DO NOT USE. Under that, smaller: IF IT RINGS, GET THE PILOT.") },
      { x: 26, y: 2, on: "act", script: lore("wf_cork", "Weather printouts pinned to a corkboard, the station's forecast every six hours for the last four days. Every one is crossed out but the newest.") },
      { x: 22, y: 5, on: "act", script: lore("wf_nose", "The nose of the aircraft, the paint gone pale on every leading edge. Under it, and under each side, a long ski, raised, with the wheel poking down through a slot in the middle of it.") },
    ],
    warps: [{ x: 14, y: 11, to: "south_port", x2: 27, y2: 6 }],
  };

  Object.assign(G.scripts, {
    wf_hangar_in: [
      set("wf_hangar_seen"),
      ...N("The hangar at the end of the airfield, heated just enough. The aircraft takes up most of it: four propellers, a high tail, paint that was white a long time ago. A man on a ladder has his whole arm inside an engine."),
      obj("The winter flight. Weigh in with the loadmaster, then the crew briefing at the whiteboard."),
    ],
    wf_loadie: [
      IF("!wf_weighed", [
        ...N("A scale like a butcher's, bolted to a pallet. The loadmaster has a clipboard and a pen behind each ear."),
        say("Loadmaster", "Bags on, you on, parka on."),
        ...N("You stand on it with both bags and the parka. The needle swings, and settles."),
        say("Loadmaster", "Ninety-eight kilos. Freight."),
        IF("party:cal", [...N("Cal steps on after you, reads the needle and steps off again before anyone can say it out loud.")]),
        set("wf_weighed"),
        obj("The crew briefing, at the whiteboard."),
      ], [say("Loadmaster", "You're weighed. You're freight. Freight sits where it's told.")]),
    ],
    wf_pilot: [
      IF("!wf_weighed", [say("Pilot", "Weigh in first. I don't brief anybody I haven't weighed.")], [
        IF("!wf_briefed", [
          ...N("A whiteboard on wheels: a hand-drawn map with two dots on it and a straight line between them, and under it a column of numbers in three colors."),
          say("Pilot", "Briefing. We go when the station gives us twelve hours of weather. Not six. Not ten."),
          say("Pilot", "There's no alternate. Up to about halfway we can turn round and come home. Past that, we're landing."),
          say("Pilot", "They'll have the skiway lit with flare pots. Forty minutes on the ground, engines running. It's too cold down there to shut her off."),
          say("Orion", "When do we go?"),
          say("Pilot", "When the phone on the wall rings."),
          set("wf_briefed"),
          obj("Wait for the phone. (The cots by the west wall.)"),
        ], [say("Pilot", "It rings when it rings. Sleep if you can.")]),
      ]),
    ],
    wf_hg_halv: [
      IF("!wf_hh1", [
        set("wf_hh1"),
        ...N("Halvorsen is sitting on a crate stencilled MEDICAL, both hands round a paper cup."),
        say("Halvorsen", "I'd rather be on the ship. Ten days and soup. This is nine hours and a bucket."),
        say("Orion", "A bucket?"),
        say("Halvorsen", "Behind the curtain, at the back. You'll see."),
      ], [say("Halvorsen", "Drink the coffee. The coffee on the plane is worse.")]),
    ],
    wf_cot: [
      IF("wf_briefed", [
        CH("Lie down and wait for the phone?", [
          ["Wait", [
            ...N("You lie down on a cot in your parka with your boots on, the way everybody else here is lying."),
            ["card", "Hours."],
            ["sfx", "phone"],
            ...N("The phone rings twice. The pilot has it on the second."),
            say("Pilot", "...Twelve. Copy."),
            ...N("The pilot hangs up and doesn't say anything. Everybody is already standing."),
            say("Loadmaster", "Boarding. Earplugs in the can by the door. One pair each, and I count."),
            ["sfx", "door"],
            ["warp", "wf_plane"],
          ]],
          ["Not yet", []],
        ]),
      ], [...N("Folding cots along the wall. On one of them, a sleeping bag rolled tight, with a name on it in tape.")]),
    ],
  });
  G.talks.wf_tk_skis = { who: ["cal", "nadia"], map: "wf_hangar", act: 7, lines: [
    ["Cal", "It's got skis."],
    ["Nadia", "And wheels."],
    ["Cal", "Wheels here. Skis there. It puts them down for the ice."],
    ["Nadia", "Who decides?"],
    ["Cal", "Somebody with a lever."],
  ] };

  // ===========================================================================
  // THE FLIGHT (region wf_air)
  // ===========================================================================
  const pg = Grid(30, 9, "-");
  pg.rect(1, 1, 20, 7, "t");
  pg.hline(6, 19, 1, "b"); pg.hline(6, 19, 7, "b");            // the webbing seats
  pg.rect(8, 3, 3, 3, "K"); pg.rect(13, 3, 3, 3, "K");          // freight under nets
  for (const [x, y] of [[3, 0], [3, 8], [9, 0], [14, 0], [11, 8], [17, 8]]) pg.set(x, y, "W");
  pg.set(21, 4, "X");                                            // the ladder to the flight deck
  pg.rect(22, 2, 6, 5, "_");
  pg.hline(22, 27, 1, "W"); pg.vline(28, 2, 6, "W");
  pg.set(27, 3, "E"); pg.set(27, 5, "E"); pg.set(22, 2, "E"); pg.set(24, 6, "E");
  G.maps.wf_plane = {
    name: "The Flight", music: "south", region: "wf_air", tiles: pg.rows(), entry: [3, 4],
    markers: { door_window: [3, 1], seat: [8, 6] },
    amb: { any: "engine:1+hvac:0.4" },
    props: [{ x: 1, y: 1, t: "bucket" }, { x: 19, y: 1, t: "coffee", nudge: [0, -3] }],
    lights: [{ id: "wf_pl_a", x: 6, y: 4, r: 50, color: "#ff5040" }, { id: "wf_pl_b", x: 17, y: 4, r: 50, color: "#ff5040" }, { id: "wf_pl_fd", x: 25, y: 4, r: 40, color: "#a8d8ff" }],
    npcs: [
      { id: "wf_p_loadie", x: 2, y: 5, look: "wf_loadie", dir: "right", talk: "wf_p_loadie" },
      { id: "wf_p_halv", x: 12, y: 2, look: "south_halvorsen", dir: "down", talk: "wf_p_halv", pose: "sit" },
      { id: "wf_p_elise", x: 11, y: 2, look: G.looks.ss_elise_green ? "ss_elise_green" : "elise", dir: "down", talk: "wf_p_elise", cond: "party:elise", pose: "sit", gesture: "read" },
      { id: "wf_p_doc", x: 17, y: 2, look: "wf_doc", dir: "down", talk: "wf_p_doc", pose: "sit" },
      { id: "wf_p_cal", x: 7, y: 2, look: "cal", dir: "down", talk: "wf_p_cal", cond: "party:cal&!wf_cal_woke", pose: "sit" },
      { id: "wf_p_cal2", x: 3, y: 1, look: "cal", dir: "up", talk: "wf_p_cal2", cond: "party:cal&wf_cal_woke" },
      { id: "wf_p_nadia", x: 18, y: 6, look: "nadia", dir: "up", talk: "wf_p_nadia", cond: "party:nadia", pose: "sit" },
      { id: "wf_pike", x: 23, y: 2, look: "wf_pike", dir: "left", talk: "wf_pike" },
      { id: "wf_p_pilot", x: 26, y: 3, look: "wf_flight", dir: "right", talk: "wf_p_pilot" },
      { id: "wf_p_copilot", x: 26, y: 5, look: "wf_flight", dir: "right", talk: "wf_p_copilot" },
      { id: "wf_p_eng", x: 24, y: 5, look: "wf_loadie", dir: "down", talk: "wf_p_eng" },
    ],
    events: [
      { x: 3, y: 4, on: "step", script: "wf_plane_in", cond: "!wf_plane_in" },
      ...[2, 3, 4, 5, 6].map((y) => ({ x: 6, y, on: "step", script: "wf_soup", cond: "!wf_soup" })),
      { x: 8, y: 7, on: "act", script: "wf_seat" },
      { x: 25, y: 6, on: "act", script: "wf_panel" }, { x: 24, y: 6, on: "act", script: "wf_panel" },
      { x: 9, y: 0, on: "act", script: "wf_window" }, { x: 14, y: 0, on: "act", script: "wf_window" }, { x: 11, y: 8, on: "act", script: "wf_window" }, { x: 17, y: 8, on: "act", script: "wf_window" },
      { x: 13, y: 4, on: "act", script: lore("wf_freshies", "Crates under a cargo net. On the top ones, in marker: FRESH. KEEP ABOVE ZERO. Oranges, eggs, onions, and a case of lettuce wrapped in two sleeping bags.") },
      { x: 9, y: 4, on: "act", script: lore("wf_medical", "A crate stencilled MEDICAL, strapped down at all four corners, with THIS WAY UP on every face, including the bottom.") },
      { x: 1, y: 1, on: "act", script: lore("wf_bucket", "A curtain on a rail, and behind it the bucket. It has a seat on it, which is more than you expected.") },
    ],
    warps: [],
  };

  Object.assign(G.scripts, {
    wf_plane_in: [
      set("wf_plane_in"), ["followers", false],
      IF("sun:night", [...N("The cargo bay is lit red, so the crew keep their eyes for the dark. A long aluminium tube, red webbing seats down both walls, and the middle full of freight under nets.")],
        [...N("The cargo bay: a long aluminium tube, red webbing seats down both walls, and the middle full of freight under nets. Light comes in through four portholes, and not much of it.")]),
      ...N("The engines come up one at a time until there's only one sound and it's everywhere. The floor tilts back, and keeps tilting."),
      obj("The flight south. Your seat is the webbing by the medical crate. The flight deck is up the ladder at the front."),
    ],
    wf_p_loadie: [
      IF("!wf_lm1", [
        set("wf_lm1"),
        say("Loadmaster", "Seat belts are the orange ones. When the red light over the ladder comes on, sit down wherever you are and hold on to something."),
        say("Loadmaster", "Bucket's behind the curtain. Coffee's on the bulkhead. Don't mix them up."),
      ], [say("Loadmaster", "Sit when the light's on. Otherwise, coffee.")]),
    ],
    // L21 in the air: Halvorsen's soup, and Elise
    wf_soup: [
      set("wf_soup"),
      ...N("Halvorsen is on the webbing across the bay with a thermos, drinking soup out of the lid. The aircraft drops a few feet. The soup stays level. So does she."),
      IF("party:elise", [
        ...N("Next to her, Elise has her ear defenders on and a stapled paper on her knee, with a cracker on it she hasn't touched. She has gone about the color of the paper."),
        say("Orion", "You okay?"),
        say("Elise", "I'm fine. This is data."),
        ...N("The paper is about clear-air turbulence. Every time the floor drops she puts a dot on a graph. The dots are getting closer together."),
        ...N("Halvorsen reaches over without looking, takes the cracker off the paper and puts it in Elise's hand."),
        say("Halvorsen", "Eat. Then do your dots."),
        W(700),
        ...N("Elise eats the cracker. Halvorsen pours another lid of soup and drinks it like she's in her own kitchen and the engines are the radio."),
      ], [...N("She drinks it like she's in her own kitchen and the engines are the radio.")]),
    ],
    wf_p_halv: [
      IF("!wf_ph2", [
        set("wf_ph2"),
        say("Halvorsen", "Keep your boots on. The floor's colder than it looks."),
        say("Orion", "How cold?"),
        ...N("She puts her bare palm flat on the floor beside her, counts two, and takes it back."),
        say("Halvorsen", "That cold."),
      ], [say("Halvorsen", "There's a second thermos in my bag. Same soup. Don't touch it.")]),
    ],
    wf_p_elise: [
      IF("has:ss_ginger&!wf_ginger", [
        set("wf_ginger"), ["take", "ss_ginger", 1],
        say("Orion", "Ginger?"),
        say("Elise", "There's one study, and it was on sailors."),
        ...N("She takes two."),
      ], [say("Elise", "Go away until it's smooth.")]),
    ],
    wf_p_nadia: [
      IF("!wf_nad1", [
        set("wf_nad1"),
        ...N("Nadia has her watch out and her other hand flat on the fuselage."),
        say("Nadia", "Four seconds. Four. Four."),
        say("Orion", "What is?"),
        say("Nadia", "There's a beat in the engines. Two of them aren't quite together. It comes round every four seconds."),
        say("Nadia", "If I can count it, it isn't just me."),
      ], [IF("wf_synced", [say("Nadia", "It stopped. I wrote down when.")],
        [say("Nadia", "Still four. Somebody up there must be able to hear it.")])]),
    ],
    wf_p_doc: [
      IF("!wf_doc1", [
        set("wf_doc1"),
        say("Doctor", "I'm the doctor for the rest of the winter. Somebody's going out on this plane, so somebody has to go in."),
        say("Orion", "Who's going out?"),
        say("Doctor", "Somebody who needs a hospital with more than one doctor in it."),
      ], [say("Doctor", "I've read the station's medical log twice. It's mostly blisters.")]),
    ],
    wf_window: [
      IF("sun:night", [...N("Black glass, and your own face in it, red. Now and then the wingtip strobe lights up cloud below you, and then it's black again.")],
        [...N("Cloud below, gray, with holes in it. Through the holes, a long way down, the sea, and on the sea, ice: white plates with black water between them, more of them the further you look.")]),
    ],
    wf_p_pilot: [say("Pilot", "I'll call halfway when we get there. After that we land, whatever they've got.")],
    wf_p_copilot: [say("Pilot", "Nobody down there has seen a new face since the ship went north. They'll all be out on the skiway.")],
    wf_p_eng: [say("Engineer", "If it makes a noise, it's mine. If it stops making a noise, it's mine faster.")],
    // qss_reckoning, the winter half (the same quest R5 gives on the ship)
    wf_pike: [
      IF("questdone:qss_reckoning", [say("Pike", "Your drift's in the log. The next crew will think I've changed my handwriting.")], [
        IF("wf_tas_read", [["call", "wf_reckon"]], [
          IF("wf_nav_asked", [say("Pike", "The engineer's panel, behind me. True airspeed. Read it off his gauge, not my screen.")], [
            set("wf_nav_asked"),
            say("Pike", "Pike. I navigate. You're Halvorsen's technician."),
            say("Orion", "Mercer."),
            say("Pike", "She says you'll be out in front of her vehicle with a compass. Show me you can add."),
            say("Orion", "On paper?"),
            say("Pike", "On paper. The GPS is there to check me, not the other way round. My last fix was three hours ago, and we've held one-eight-zero since."),
            say("Pike", "True airspeed's on the engineer's panel. Go and read it."),
            Q("qss_reckoning", "start", "Pike, the navigator, wants dead reckoning from her last fix. First, the true airspeed, off the flight engineer's panel."),
          ]),
        ]),
      ]),
    ],
    wf_panel: [
      IF("wf_nav_asked&!wf_tas_read", [
        ...N("The engineer's panel: a wall of round gauges. He taps one for you with the end of a pencil. TRUE AIRSPEED. Two-eight-one. Two-seven-nine. Two-eight-zero."),
        ...N("You watch it through a minute of small bumps and write down two-eighty."),
        set("wf_tas_read"),
        Q("qss_reckoning", "step", "True airspeed, off the engineer's panel: two-eighty knots, near enough."),
      ], [...N("The engineer's panel. TRUE AIRSPEED, two-eighty, give or take a knot.")]),
      IF("!wf_synced", [
        ...N("The engineer eases one lever forward a hair. Behind you, a throb you had stopped hearing goes away."),
        set("wf_synced"),
      ]),
    ],
    wf_reckon: [
      say("Pike", "Well?"),
      say("Orion", "Two-eighty knots."),
      say("Pike", "Three hours on one-eight-zero at two-eighty. Where are we?"),
      CH(null, [
        ["840 miles due south of the fix", [say("Pike", "Nautical."), say("Orion", "Nautical.")]],
        ["840 kilometres", [say("Pike", "Knots. Nautical miles in an hour. One more time."), say("Orion", "Eight hundred and forty nautical miles, due south.")]],
        ["Wherever the GPS says", [say("Pike", "The box has its own job. This one's yours."), ...N("You do it on the corner of her chart. Two-eighty, three times."), say("Orion", "Eight-forty, due south.")]],
      ]),
      say("Pike", "Right."),
      ...N("She lays a plastic ruler on the chart, marks off eight-forty with her thumbnail and makes a small pencil cross. Then she taps the GPS screen beside it."),
      ...N("The GPS puts the aircraft ninety miles east of her cross."),
      say("Pike", "So who's lying?"),
      CH(null, [
        ["Neither. The air moved", []],
        ["The GPS", [say("Pike", "That box has had satellites every second since we took off. No.")]],
        ["Your cross", [say("Pike", "That cross is your sum. No.")]],
      ]),
      say("Orion", "We flew eight-forty through the air. The air went ninety miles east with us in it."),
      say("Pike", "Wind. Thirty knots out of the west up here, on our right side the whole way."),
      say("Pike", "Log it. By hand. Drift, ninety east in three hours. Then the time."),
      ...N("A clipboard on a lanyard. Her columns, your handwriting. {time}."),
      ["give", "wf_reckoning", 1], ["give", "field_notes", 1],
      Q("qss_reckoning", "done", "Eight hundred and forty miles by reckoning, ninety east by wind. Both right. I wrote it down by hand."),
    ],
    // your seat ends the flight; with Cal aboard, the first time you sleep and he's gone to the back (A4's ch. 3, in the air)
    wf_seat: [
      IF("party:cal&!wf_cal_woke", [["call", "wf_cal_sleep"]], [
        IF("party:cal&!wf_cal_done", [...N("Cal's seat is still empty.")]),
        ["call", "wf_turn_in"],
      ]),
    ],
    wf_cal_sleep: [
      CH("Your seat. Sleep for a while?", [
        ["Sleep", [
          ...N("You lean back into the webbing with your parka for a pillow. The engines are one note, and after a while you're inside it."),
          ["card", "Hours later."],
          set("wf_cal_woke"),
          ...N("You wake with a stiff neck. The aircraft has stopped bumping. Across the bay Cal's seat is empty, and his strap is hanging loose."),
        ]],
        ["Not yet", []],
      ]),
    ],
    wf_p_cal: [say("Cal", "Not now. Ask me when we're down.")],
    wf_p_cal2: [IF("wf_cal_done", [say("Cal", "I'm good here a while. Save my seat.")], [["call", "wf_cal_scene"]])],
    wf_cal_scene: [
      ["bars", true],
      ["move", "player", "to:4,1", { face: "up" }],
      ...N("Cal is at the back of the bay with his forearms on the cold ribs of the door and his face close to its little window. The ride has been smooth for an hour."),
      IF("sun:night", [...N("Outside, the window is black. His own face is in it, and past that, nothing.")],
        [...N("Outside, through a gap in the cloud, a long way down, the pack ice, broken into plates, going on past where you can see.")]),
      IF("cr_postcard", [
        ...N("He has the postcard from the Navy Yard in one hand. There's still tape on the corners from the letter board."),
        say("Cal", "Took it down before we left. Board says GONE SOUTH. Doesn't need a picture."),
      ]),
      say("Cal", "Sixty-three. His ship came down the other side, out of New Zealand. Doesn't matter."),
      say("Cal", "Under all that. Same water."),
      IF("questdone:qss_reckoning", [...N("The sea down there goes round the whole continent, east, with the wind on top of it. Pike would have a number for that too. You don't say so.")]),
      IF("cy_cal_loyal", [
        ...N("He takes a letter out of the inside pocket of his jacket: pencil, folded in thirds, the folds gone soft as cloth. He reads it out loud, but not to you."),
        say("Cal", "'Ellie. Flat today. First time since Tuesday I could hold a pencil. Played hearts with the Ohio fella again. He says he doesn't cheat, he counts. Lost two dollars. Tell your brother the seal says hello.'"),
        W(900),
        ...N("He folds it back along the same thirds."),
        say("Cal", "Six bucks to the same guy. You'd think after the first four he'd—"),
        ...N("He stops."),
      ], [
        say("Cal", "Got a footlocker of his in a unit on County Road 19. Never opened it. Never asked him which way the boat went, either."),
        ...N("He rubs at a smear of frost on the window with his thumb. It comes back."),
      ]),
      ["move", "wf_p_loadie", "to:5,2", { face: "left" }],
      ...N("The loadmaster has been sitting by the ramp controls with his arms folded, not asleep. He gets up, comes along the bay and stops a few feet off."),
      say("Loadmaster", "Mr. Rourke. You all right?"),
      say("Cal", "Airsick."),
      ...N("The loadmaster looks up the bay at the coffee pot on the bulkhead, which hasn't so much as rattled in an hour. Then at him."),
      say("Loadmaster", "Coffee's there. Sit down when the light comes on."),
      ["move", "wf_p_loadie", "to:2,5", { wait: false, face: "right" }],
      W(900),
      ...N("Cal stays where he is, forearms on the ribs of the door."),
      set("wf_cal_done"),
      ["bars", false],
    ],
    wf_turn_in: [
      IF("quest:qss_reckoning&!questdone:qss_reckoning", [...N("Pike's sum isn't done. Once you're strapped in for the landing, you won't get back up the ladder to the flight deck.")]),
      CH("Your seat. Strap in for the rest of it?", [
        ["Strap in", [
          ...N("You pull the orange strap across and lean back into the webbing."),
          set("wf_flown"), set("ss_crossed"), ["followers", true],
          ["card", "Nine hours south.\nOne note, the whole way, and nobody talking."],
          ...N("The red light over the ladder comes on. The floor tips forward and stays tipped. Then the skis hit, and keep hitting, and then they don't."),
          ["warp", "wf_skiway"],
        ]],
        ["Not yet", []],
      ]),
    ],
  });

  // ===========================================================================
  // THE SKIWAY (station time)
  // ===========================================================================
  const sk = Grid(30, 12, "*");
  sk.hline(0, 29, 0, "^");
  sk.rect(0, 4, 30, 4, "i");                                    // the skiway, groomed
  sk.rect(0, 5, 6, 2, "-"); sk.set(6, 5, "-"); sk.set(6, 6, "-"); // the aircraft's tail end, ramp down
  sk.rect(3, 2, 2, 3, "-"); sk.rect(3, 7, 2, 3, "-");
  sk.set(27, 5, "C");                                           // the station's tracked vehicle
  const pots = [];
  for (let x = 8; x <= 29; x += 3) { pots.push({ x, y: 3, t: "lantern" }, { x, y: 8, t: "lantern" }); }
  G.maps.wf_skiway = {
    name: "The Skiway", music: "ice", region: "station", outdoor: true, tiles: sk.rows(), entry: [7, 5],
    markers: { ramp: [7, 5], vehicle: [26, 5] },
    amb: { any: "wind:0.7+engine:0.6" },
    props: pots,
    npcs: [
      { id: "wf_wo1", x: 18, y: 5, look: "wf_red", dir: "left", talk: "wf_wo1", gesture: "carry:box" },
      { id: "wf_wo2", x: 15, y: 9, look: "wf_red2", dir: "up", talk: "wf_wo2" },
      { id: "wf_wo3", x: 26, y: 6, look: "wf_red", dir: "left", talk: "wf_wo3" },
    ],
    events: [
      { x: 7, y: 5, on: "step", script: "wf_sk_in", cond: "!wf_sk_in" },
      { x: 27, y: 5, on: "act", script: "wf_vehicle" },
    ],
    warps: [],
  };

  Object.assign(G.scripts, {
    wf_sk_in: [
      set("wf_sk_in"),
      IF("sun:night", [...N("The cold arrives all at once and goes straight for your teeth. It's {time}, and full dark. Two rows of flare pots burn down either side of the skiway, small fires in cans, out to where you can't see them.")],
        [...N("The cold arrives all at once and goes straight for your teeth. It's {time}. What light there is comes low and orange from one edge of the sky and lies flat along the snow. Two rows of flare pots burn down either side of the skiway, small fires in cans.")]),
      ...N("Behind you the engines keep turning. Nobody shuts them down."),
      W(700),
      ...N("Two people in red parkas carry a stretcher past you to the ramp. Whoever's on it is a shape under three sleeping bags. The doctor from the plane walks beside it with one hand on the bags. Nobody says what's wrong, and you don't ask."),
      obj("The station's vehicle is at the far end of the flare pots."),
    ],
    wf_wo1: [
      IF("!wf_oranges", [
        set("wf_oranges"),
        say("Winter-over", "New faces."),
        ...N("He says it the way you'd say it about the weather. Then a box of oranges comes down off the ramp and along the line of them, hand to hand, and every one of them holds it a second longer than they need to."),
        say("Winter-over", "Nobody's come in since the last ship. You're the news."),
      ], [say("Winter-over", "Go on in. We'll bring the freight.")]),
    ],
    wf_wo2: [
      say("Winter-over", "Diesel in a can with a rag in it. Forty of them. I lit every one."),
      ...N("She looks down the line of them, burning."),
      say("Winter-over", "I'll put them out when it's gone."),
    ],
    wf_wo3: [say("Winter-over", "In the back. Mind your fingers on the metal. Don't touch anything bare.")],
    wf_vehicle: [
      CH(null, [
        ["Climb in", [
          ...N("The vehicle's heater is going full and it doesn't help. Through the back window, the aircraft swings round at the end of the skiway, comes back past you, loud, and lifts."),
          W(900),
          ...N("Then there's only the flare pots, and the woman in red walking down the line of them with a lid."),
          ["card", "The station."],
          ["warp", "south_station"],
        ]],
        ["Not yet", []],
      ]),
    ],
  });

  // ===========================================================================
  // The station in winter: the way back north (the ship's jetty has cond !wf_winter in abroad.js)
  // ===========================================================================
  if (G.maps.south_station) {
    const [x, y] = spot("south_station", 14, 8);
    (G.maps.south_station.npcs = G.maps.south_station.npcs || []).push({ id: "wf_stn_back", x, y, look: "wf_red", dir: "down", talk: "wf_stn_back", cond: "wf_winter" });
  }
  Object.assign(G.scripts, {
    wf_stn_back: [
      say("Winter-over", "Going north? There's no plane till there's a reason. Halvorsen can find one."),
      CH(null, [
        ["Fly back north", [["card", "A plane, in the end.\nNine hours north."], ["warp", "south_port"]]],
        ["Stay", []],
      ]),
    ],
  });

  // ===========================================================================
  // THE AIRCRAFT, drawn over its solid tiles (hangar: nose east; skiway: nose west, off the map edge)
  // A four-engine ski-equipped transport seen from above: white, red tail and wingtips, props turning on the skiway.
  // ===========================================================================
  G.tileDrawers = G.tileDrawers || {};
  function drawPlane(g, o, f) {
    const P = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h))); };
    const { tail, nose, cy, hw, wx, chord, span, tsx, tsc, tspan } = o;
    const OL = "#2c3038", W1 = "#f2f4f4", W2 = "#d4dadf", W3 = "#a8b0b8", RED = "#c8382c", RED2 = "#8e241c";
    // wings (straight, slight taper toward the tips), red tips
    for (let y = -span / 2; y < span / 2; y++) {
      const t = Math.abs(y) / (span / 2), c = chord * (1 - 0.3 * t), x0 = wx + (chord - c) * 0.35;
      P(OL, x0 - 1, cy + y, c + 2, 1);
      P(t > 0.9 ? RED : y < 0 ? W1 : W2, x0, cy + y, c, 1);
      P(W3, x0 + c - 2, cy + y, 2, 1); // trailing edge flap line
    }
    P(OL, wx, cy - span / 2 - 1, chord * 0.8, 1); P(OL, wx, cy + span / 2, chord * 0.8, 1);
    // engines: four nacelles forward of the leading edge, with prop discs
    for (const s of [-0.42, -0.2, 0.2, 0.42]) {
      const ny = cy + s * span, nx = wx + chord - 2; // nacelles run forward (toward the nose) from the leading edge
      P(OL, nx, ny - 4, 15, 8); P(W2, nx, ny - 3, 14, 6); P(W1, nx, ny - 3, 14, 2); P("#5a6068", nx + 13, ny - 1, 2, 2);
      g.fillStyle = "rgba(60,64,72,0.55)";
      for (let k = -10; k <= 10; k++) if ((k + f) % 3 !== 0) g.fillRect(Math.round(nx + 16), Math.round(ny + k), 1, 1);
      P("#3a3e46", nx + 15, ny - 1, 2, 2);
    }
    // fuselage: rounded nose, upswept tail
    for (let x = tail; x < nose; x++) {
      const u = (x - tail) / (nose - tail);
      let h = hw;
      if (u > 0.93) h = hw * Math.sqrt(Math.max(0, 1 - ((u - 0.93) / 0.07) ** 2));
      if (u < 0.12) h = hw * (0.55 + 0.45 * (u / 0.12));
      if (h < 1) continue;
      P(OL, x, cy - h - 1, 1, h * 2 + 2);
      P(W1, x, cy - h, 1, h); P(W2, x, cy, 1, h * 0.7); P(W3, x, cy + h * 0.7, 1, h * 0.3);
    }
    // cockpit glazing and the top hatch
    const ck = tail + (nose - tail) * 0.9;
    P("#2a3a52", ck, cy - hw + 3, 6, hw * 2 - 6); P("#5a7aa0", ck + 1, cy - hw + 4, 2, hw - 4);
    P("#5a6068", tail + (nose - tail) * 0.55, cy - 2, 5, 4);
    // tailplane (horizontal stabiliser), red, and the fin along the centreline
    for (let y = -tspan / 2; y < tspan / 2; y++) {
      const t = Math.abs(y) / (tspan / 2), c = tsc * (1 - 0.35 * t);
      P(OL, tsx - 1, cy + y, c + 2, 1); P(t > 0.8 ? RED : y < 0 ? W1 : W2, tsx, cy + y, c, 1);
    }
    P(RED2, tail, cy - 2, tsc + 6, 4); P(RED, tail, cy - 2, tsc + 6, 2);
  }
  const planeArt = new Map();
  function planeCanvas(key, w, h, o, flip, f) {
    const k = key + ":" + f; let c = planeArt.get(k); if (c) return c;
    c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
    if (flip) { g.translate(w, 0); g.scale(-1, 1); }
    drawPlane(g, o, f); planeArt.set(k, c); return c;
  }
  // where: map id, tile bbox origin and size, art params (pixels inside the bbox), mirrored?, floor under each tile
  const PLANES = [
    { map: "wf_hangar", x0: 5, y0: 2, w: 18, h: 8, flip: false, spin: false,
      o: { tail: 0, nose: 287, cy: 64, hw: 12, wx: 112, chord: 30, span: 124, tsx: 2, tsc: 22, tspan: 84 },
      floor: () => "tilefloor" },
    { map: "wf_skiway", x0: 0, y0: 2, w: 7, h: 8, flip: true, spin: true,
      o: { tail: 2, nose: 260, cy: 64, hw: 12, wx: 30, chord: 30, span: 124, tsx: 4, tsc: 20, tspan: 74 },
      floor: (tx, ty) => (ty >= 4 && ty <= 7 ? "ice" : "snow") },
  ];
  function planeTile(X, td) {
    const P = PLANES.find((p) => p.map === X.mapId); if (!P) return false;
    const lx = td.tx - P.x0, ly = td.ty - P.y0; if (lx < 0 || ly < 0 || lx >= P.w || ly >= P.h) return false;
    const GF = window.GFX; if (!GF || !GF.tileCanvas) return false;
    if (td.ch === "Q" || td.ch === "-") td.g.drawImage(GF.tileCanvas(P.floor(td.tx, td.ty), td.v, td.af), td.sx, td.sy); else td.base();
    const art = planeCanvas(P.map, P.w * 16, P.h * 16, P.o, P.flip, P.spin ? Math.floor(Date.now() / 70) % 4 : 0);
    td.g.drawImage(art, lx * 16, ly * 16, 16, 16, td.sx, td.sy, 16, 16);
    return true;
  }
  for (const name of ["whitewall", "tilefloor", "iwall", "ice", "snow"]) {
    const prev = G.tileDrawers[name];
    G.tileDrawers[name] = (X, td) => (X && planeTile(X, td)) || (prev ? prev(X, td) : false);
  }
})(window.GAME);

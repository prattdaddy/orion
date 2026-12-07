// ORION Retro expansion, package P6: The South (Act VII, before the vehicle and just after it).
// Prefix sx_ for maps, scripts, enemies, troops, items, looks, flags and counters; quests are qso_.
// Pushes onto south_port, south_station, south_traverse and south_plateau only. Never touches south_wall,
// south_white or south_glass, and nothing here runs after ["ending"].
// Tone rules for this file (bible §3): the comedy stops at the station. After the vehicle there are no jokes except
// the crackers. Nothing about the night sky anywhere, no minigames.
// Cross-package ids (P1 sy_*, P2 tn_*, P3 cy_*) are read through guards below, so this file loads and runs cleanly
// whether or not those packages have landed. Every id it reads from another package is listed in EXT.
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "quests", "disciplines", "portraits"]) G[k] = G[k] || {};

  // ------------------------------------------------------------------------------------------------ bible helpers (§9.0)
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
  // A second trigger on a tile that already has one of OUR events (same doorway, disjoint conds). Never used on
  // a tile another file owns.
  function addEventAt(mapId, e) { const m = G.maps[mapId]; if (!m) return; (m.events = m.events || []).push(e); }

  // ------------------------------------------------------------------------------------------------ local helpers
  const N = (text) => ["say", null, text];
  const S = (who, text) => ["say", who, text];
  const W = (ms) => ["wait", ms];
  function build(rows, legend) {
    const pos = {};
    const tiles = rows.map((r, y) => {
      let o = "";
      for (let x = 0; x < r.length; x++) {
        const d = legend[r[x]];
        if (d) { (pos[d[1]] = pos[d[1]] || []).push([x, y]); o += d[0]; } else o += r[x];
      }
      return o;
    });
    return { tiles, at(k) { if (!pos[k]) throw new Error("60_south.js: missing marker " + k); return pos[k][0]; }, all(k) { return pos[k] || []; } };
  }
  // One-time find: the script id doubles as its "already taken" flag (the engine draws it as a chest on an E tile).
  function chest(id, p, text, gives) {
    G.scripts[id] = [["sfx", "item"], N(text), ...gives, ["set", id]];
    return { x: p[0], y: p[1], on: "act", script: id, cond: "!" + id };
  }
  function lore(id, p, text) { G.scripts[id] = [N(text)]; return { x: p[0], y: p[1], on: "act", script: id }; }

  // Guards for ids other packages own. All of them load before this file (10_ … 50_ < 60_), so checking at load is exact.
  const EXT = {
    items: ["sy_maser_card", "sy_borrowed_parka", "sy_ice_axe", "sy_station_shovel", "sy_station_mug",
      "tn_normal_rock", "tn_b4_crackers", "cy_harold_log", "cy_walt_photo"],
    disciplines: ["navigator"],
    flags: ["tn_cloud_gray", "tn_nadia_loyal", "tn_art_room_won", "cy_cal_loyal", "cy_elise_loyal", "cy_martin_closed", "cy_dale_done", "cp_daniel_read"],
  };
  void EXT;
  const give = (id, n) => (G.items[id] ? [["give", id, n || 1]] : []);
  const has = (id) => (G.items[id] ? "has:" + id : "__never");
  const lacks = (id) => (G.items[id] ? "!has:" + id : "!__never");
  const navigator = (who) => (G.disciplines.navigator ? [["if", "party:" + who, [["discipline", who, "navigator"]]]] : []);

  // ------------------------------------------------------------------------------------------------ looks and portraits
  Object.assign(G.looks, {
    sx_sosa: { hair: "#2a2a2a", skin: "#c8946a", shirt: "#3a4a6a", pants: "#22283a", style: "uniform" },
    sx_postal: { hair: "#6a4a3a", skin: "#d8a888", shirt: "#4a6a9a", pants: "#2a2a3a", style: "bun" },
    sx_arne: { hair: "#d8c8a0", skin: "#efc8a8", shirt: "#c83a2a", pants: "#2a2a35", style: "beard" },
    sx_tamsin: { hair: "#b85a2a", skin: "#f2d0b4", shirt: "#3a6a5a", pants: "#2a2a35", style: "parka" },
    sx_ana: { hair: "#1a1a1a", skin: "#c99572", shirt: "#e0c040", pants: "#2a2a35", style: "parka" },
    sx_jonah: { hair: "#3a2a1a", skin: "#a87a5a", shirt: "#5a7aa0", pants: "#2a2a35", style: "parka" },
    sx_tech: { hair: "#7a3a2a", skin: "#f0d0b8", shirt: "#7a5a9a", pants: "#2a2a35", style: "long" },
  });
  const portrait = (name, look) => { if (!G.portraits[name] && G.looks[look]) G.portraits[name] = look; };
  portrait("Halvorsen", "south_halvorsen");
  portrait("Officer Sosa", "sx_sosa");
  portrait("Post office", "sx_postal");
  portrait("Arne", "sx_arne");
  portrait("Tamsin", "sx_tamsin");
  portrait("Fuel tech", "scientist");
  portrait("Ana", "sx_ana");
  portrait("Jonah", "sx_jonah");
  portrait("Cook", "crew");
  portrait("Mechanic", "south_driver");
  portrait("Glaciologist", "scientist");
  portrait("Radio tech", "sx_tech");
  portrait("Driver", "south_driver");

  // ------------------------------------------------------------------------------------------------ quests
  Object.assign(G.quests, {
    qso_customs: { name: "Form 7", region: "The South", giver: "Officer Sosa, port customs", desc: "Customs needs the station manager's signature on a form that can't leave the table. The station manager won't come up the quay.", reward: "Coffee x3" },
    qso_postcards: { name: "Wish You Were Here", region: "The South", giver: "The port post office", desc: "Four postcards, three weeks by sea.", reward: "Lore" },
    qso_radio_check: { name: "Radio Check", region: "The South", giver: "Ingrid Halvorsen", desc: "Halvorsen logs every radio check by hand.", reward: "Navigator Discipline, Down Parka (Halvorsen's Spare)" },
    qso_pieter: { name: "The Flag", region: "The South", giver: "Ingrid Halvorsen (unspoken)", desc: "Channel six has a strip of old tape on it: P. AAS.", reward: "Halvorsen's Ice Axe" },
    qso_movie_night: { name: "Second Chances in Vermont", region: "The South", giver: "The station crew", desc: "The station owns one DVD.", reward: "Station Mug" },
    qso_hut: { name: "The Old Hut", region: "The South", giver: "The conservators", desc: "The Bellmore Hut, 1912, a kilometre east of the station.", reward: "Snow Shovel, Station Issue" },
    qso_last_night: { name: "The Last Night", region: "The South", giver: "The party", desc: "The last night at the vehicle.", reward: "None" },
  });

  // ------------------------------------------------------------------------------------------------ enemies (Act VII band)
  const foe = (name, hp, atk, def, wit, spd, colors, skills, desc, extra) =>
    Object.assign({ name, hp, atk, def, wit, spd, exp: Math.round(hp / 3), gold: Math.round(hp / 4), colors, size: 1, skills: skills || [], desc }, extra || {});
  Object.assign(G.skills, {
    sx_give_way: { name: "Gives Way", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 2.1, desc: "It held a moment ago." },
    sx_wind_slab: { name: "Wind Slab", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 0.9 },
    sx_looks_solid: { name: "Looks Solid", mp: 0, target: "enemies", type: "debuff", buff: { def: 0.7 }, turns: 3 },
    sx_echo_down: { name: "Echo Down", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.3, status: { id: "doubt", chance: 0.3, turns: 3 } },
  });
  Object.assign(G.enemies, {
    sx_hollow: foe("Hollow Ice", 265, 32, 13, 26, 10, ["#dfeefa", "#6a8aaa", "#ffffff"], [{ id: "lunge", chance: 0.3 }],
      "It sounds solid if you don't listen.", { weak: ["warmth"], resist: ["cold"], drop: { item: "south_ration", chance: 0.1 } }),
    sx_cornice: foe("Cornice", 240, 31, 12, 28, 15, ["#ffffff", "#9ab4cc", "#4a6a8a"], [{ id: "sx_wind_slab", chance: 0.25 }],
      "An overhang of snow with nothing under it but confidence.", { weak: ["warmth"], resist: ["cold"] }),
    sx_blue: foe("Blue Dark", 225, 30, 11, 34, 22, ["#1a3a6a", "#4a8acc", "#cfe8ff"], [{ id: "sx_echo_down", chance: 0.3 }, { id: "hiss", chance: 0.2 }],
      "The color at the bottom of a crevasse. You keep wanting to look at it.", { weak: ["warmth"], drop: { item: "south_thermos", chance: 0.1 } }),
    sx_snow_bridge: foe("The Snow Bridge", 950, 37, 15, 34, 16, ["#f4f8fc", "#8aa4c0", "#1a2a3a"],
      [{ id: "sx_give_way", chance: 0.25 }, { id: "sx_wind_slab", chance: 0.2 }, { id: "sx_looks_solid", chance: 0.15 }],
      "It looks exactly like the ground. That is the whole problem.",
      { size: 2, exp: 1250, gold: 650, dp: 418, weak: ["warmth"], resist: ["cold"], drop: { item: "hand_warmer", chance: 1 } }),
  });
  Object.assign(G.troops, {
    sx_t_drill: { enemies: ["south_whiteout"], bg: "ice" },
    sx_t_hollow: { enemies: ["sx_hollow"], bg: "ice" },
    sx_t_cornices: { enemies: ["sx_cornice", "sx_cornice"], bg: "ice" },
    sx_t_mixed: { enemies: ["sx_hollow", "sx_blue"], bg: "ice" },
    sx_t_blue: { enemies: ["sx_blue", "south_readout"], bg: "ice" },
    sx_t_wind: { enemies: ["sx_cornice", "south_katabatic"], bg: "ice" },
    sx_t_bridge: { enemies: ["sx_snow_bridge"], bg: "ice" },
  });

  // ------------------------------------------------------------------------------------------------ key items (ledger)
  Object.assign(G.items, {
    sx_pieter_pos: { name: "A Position, by Hand", kind: "key", desc: "Bearing to the station mast, bearing to the ridge, paced distance from the last flag. A bamboo flag, tag P. AAS. This proves a flag is there. Nothing else." },
    sx_bellmore_line: { name: "Bellmore Hut Log, 1912", kind: "key", desc: "\"Clear. Wrote to M. Nothing to report. Everything to report.\" An old line in an old book. Nothing established." },
  });

  // =====================================================================================================================
  // THE PORT: the customs line (main-path interlude), Officer Sosa, the post office
  // =====================================================================================================================
  // Anchors (abroad.js): entry 1,5 on the west road; customs building door 23,2; outfitter window 15,2; Halvorsen 20,9.
  // Column x=4, rows 3-9, is a full cut between the west edge and the rest of the quay, so the line can't be missed.
  if (G.maps.south_port) {
    for (let y = 3; y <= 9; y++) addEvent("south_port", { x: 4, y, on: "step", script: "sx_customs_line", cond: "!sx_customs_line" });
    addNpc("south_port", { id: "sx_sosa", x: 24, y: 3, look: "sx_sosa", dir: "down", wander: false, talk: "sx_sosa" });
    const queue = [["sx_q1", "scientist", "sx_q1"], ["sx_q2", "crew", "sx_q2"], ["sx_q3", "woman1", "sx_q3"]];
    queue.forEach(([id, look, talk], i) => addNpc("south_port", { id, x: 24, y: 5 + i, look, dir: "up", wander: false, talk, cond: "!questdone:qso_customs" }));
    addNpc("south_port", { id: "sx_postal", x: 15, y: 3, look: "sx_postal", dir: "down", wander: false, talk: "sx_postcards" });
  }

  Object.assign(G.scripts, {
    // Form 7 is real: station personnel need the station manager's signature, the form can't leave the table, and
    // Halvorsen won't come up the quay. Sosa won't call first. Nobody says why. (The last comedy before the ice.)
    sx_customs_line: [
      ["set", "sx_customs_line"],
      N("Customs is one officer at a table at the far end of the quay: a rubber stamp, a radio, and a line."),
      ["pan", 24, 5], W(700), ["pan", "player"],
      ["card", "Forty minutes later."],
      ["warp", "south_port", 24, 4], ["face", "player", "up"],
      S("Officer Sosa", "Passport."),
      N("He reads all of it, including the pages with nothing on them. He turns the last one over in case there's something on the back."),
      S("Officer Sosa", "Purpose of visit."),
      ["choice", null, [
        ["Work.", [S("Officer Sosa", "Work."), N("He writes it down in capitals.")]],
        ["Measurement.", [S("Officer Sosa", "I will write 'work.'")]],
        ["To see.", [W(700), S("Officer Sosa", "We had a man write that once. We let him through."), N("He writes it down exactly as you said it.")]],
      ]],
      S("Officer Sosa", "Travelling with?"),
      S("Orion", "Ingrid Halvorsen's station."),
      N("He puts the pen down."),
      S("Officer Sosa", "Then you need form 7. Station personnel. The station manager signs it."),
      S("Orion", "She's at the gangway. I'll take it down to her."),
      S("Officer Sosa", "It is a customs form. It does not leave this table."),
      S("Orion", "Then she can come up and sign it here."),
      S("Officer Sosa", "She could."),
      W(900),
      S("Officer Sosa", "She won't."),
      ["emote", "player", "..."],
      S("Officer Sosa", "You are not officially in the country, and you are not officially out of it. Most people find this is fine."),
      ["quest", "qso_customs", "start", "Customs needs Halvorsen's signature on form 7. The form can't leave the table. Halvorsen, apparently, won't come up the quay."],
    ],
    sx_sosa: [
      ["if", "questdone:qso_customs", [S("Officer Sosa", "Stamped. Now you are officially in the country. The museum is open until five.")], [
        ["if", "south_met_halvorsen", [
          S("Officer Sosa", "Form 7?"),
          ["choice", null, [
            ["Ask Halvorsen", [
              N("Officer Sosa looks at the radio on his table for a long moment. Then he turns it around to face you. He does not touch it himself."),
              ["sfx", "static"],
              S("Orion", "Halvorsen, it's Mercer. I'm at customs. He needs your signature on a form 7."),
              W(700),
              S("Halvorsen", "Put him on."),
              N("Sosa takes the handset. He stands up to take it."),
              S("Halvorsen", "Rafael."),
              W(900),
              S("Officer Sosa", "...Ingrid."),
              W(900),
              N("He holds the handset a while longer, then sets it down the way you'd set down a full cup."),
              N("He signs form 7 himself, on the line marked STATION MANAGER, and writes after it, very small: by radio. Then he gets up and walks down the line, stamping everyone in it."),
              S("Orion", "What did she say?"),
              S("Officer Sosa", "My name."),
              S("Orion", "That counts as a signature?"),
              S("Officer Sosa", "Every season, it has counted."),
              W(700),
              S("Officer Sosa", "Take some coffee. Everyone who waits in my line brings me coffee. Twelve years. Nobody asks."),
              S("Orion", "Asks what?"),
              S("Officer Sosa", "I drink tea."),
              ["give", "coffee", 3],
              ["quest", "qso_customs", "done", "Halvorsen said one word on the radio. Sosa signed for her, 'by radio,' and stamped the whole line. He drinks tea."],
            ]],
            ["Not yet", [S("Officer Sosa", "Nobody ever has it yet.")]],
          ]],
        ], [
          S("Officer Sosa", "Form 7?"),
          S("Orion", "Not yet."),
          S("Officer Sosa", "She is at the gangway. She has a radio. I have a radio."),
          W(800),
          S("Officer Sosa", "I don't call first."),
          ["quest", "qso_customs", "step", "Halvorsen has a radio. Sosa has a radio. Sosa doesn't call first. She's at the gangway."],
        ]],
      ]],
    ],
    sx_q1: [S("Fuel tech", "Ninth season. Every season she forgets the form 7, and every season he waits for her to call. Bring a book.")],
    sx_q2: [S("Deckhand", "She doesn't come up the quay. Not since I've been on the boat. Don't ask her why. I asked her why.")],
    sx_q3: [S("Traveller", "The form says MOTHER'S MAIDEN NAME. He asked how she was. I said fine. He wrote that down too.")],

    // ---- postcards
    sx_postcards: [
      ["if", "questdone:qso_postcards", [S("Post office", "They're on the boat. Three weeks if the weather's kind. Four if it isn't.")], [
        S("Post office", "Postcards. Four for ten dollars. The one with the ship on it is the only one that's accurate."),
        ["if", "gold>=10", [
          ["choice", null, [
            ["Buy four ($10)", [
              ["gold", -10],
              ["quest", "qso_postcards", "start", "Four postcards. Three weeks by sea."],
              N("The pen on its chain by the window works if you hold it at an angle."),
              ["call", "sx_card_leah"],
              ["if", "cy_dale_done", [["call", "sx_card_dale"]]],
              ["call", "sx_card_evan"], ["call", "sx_card_cal"], ["call", "sx_card_hale"],
              ["call", "sx_cards_mail"],
            ]],
            ["Not now", [["if", "wd:thu", [S("Post office", "The boat isn't going anywhere till tonight.")], [S("Post office", "The boat isn't going anywhere till Thursday.")]]]],
          ]],
        ], [S("Post office", "Ten dollars. Come back when your wallet does.")]],
      ]],
    ],
    sx_card_leah: [["if", "count:sx_cards<4", [["choice", "A postcard to Leah?", [
      ["Write to Leah", [
        ["if", "tn_cloud_gray", [
          ["choice", "Write:", [
            ["Arrived. Cold. I'm fine.", [N("Four words. You count them twice.")]],
            ["I'm sorry about the paint smell.", [N("Six words. It's the most either of you has said about the room since you painted it.")]],
            ["Thinking about you. That's the card.", [N("You put the stamp on before you can change it.")]],
          ]],
        ], [
          ["choice", "Write:", [
            ["Arrived. Cold. I'm fine.", [N("Four words. You count them twice.")]],
            ["I took the good socks. Sorry.", [N("She'll know which ones. She'll know what you mean.")]],
            ["Thinking about you. That's the card.", [N("You put the stamp on before you can change it.")]],
          ]],
        ]],
        ["counter", "sx_cards", 1],
      ]],
      ["Skip", []],
    ]]]]],
    sx_card_evan: [["if", "count:sx_cards<4", [["choice", "A postcard to Evan?", [
      ["Write to Evan", [
        ["choice", "Write:", [
          ["Browns by three.", [N("He'll put it on the fridge and not mention it.")]],
          ["Didn't make it a thing.", [N("It's a postcard. It's a little bit a thing.")]],
          ["Fixed nothing today. Good day.", [N("He'll read it at the gate motor and laugh once.")]],
        ]],
        ["counter", "sx_cards", 1],
      ]],
      ["Skip", []],
    ]]]]],
    sx_card_cal: [["if", "count:sx_cards<4", [["choice", "A postcard for Cal's sign?", [
      ["Write for the sign", [
        ["if", "party:cal", [
          N("Cal reads over your shoulder."),
          S("Cal", "Capitals. No apostrophe. Ruth'll put it through the slot and it'll sit on the mat till we're back."),
          S("Cal", "That's fine. That's what a mat's for."),
        ], [
          S("Orion", "(Mail it to the shop. He'll put it on the board.)"),
        ]],
        ["choice", "Write, in capitals:", [
          ["COLD. SOUTH. FRIEND SAYS HI", [N("Twenty-one letters. He has enough letters.")]],
          ["THE ICE DOESNT HAVE APOSTROPHES EITHER", [N("You leave the apostrophe out on purpose. He'll notice.")]],
          ["WISH YOU WERE HERE / OIL CHANGE $29.99", [N("Two lines, like the board. He'll only have to move the bottom one.")]],
        ]],
        ["counter", "sx_cards", 1],
      ]],
      ["Skip", []],
    ]]]]],
    sx_card_hale: [["if", "count:sx_cards<4", [["choice", "A postcard to Mrs. Hale?", [
      ["Write to Mrs. Hale", [
        ["choice", "Write:", [
          ["It turned cold by Thursday.", [N("She'll read it out loud to Mrs. Albee and Biscuit on her walk.")]],
          ["Took a jacket.", [N("Three words. She'll approve of every one.")]],
          ["The weather board here updates every ten minutes. Gene would have liked it.", [N("You write small to fit it all.")]],
        ]],
        ["counter", "sx_cards", 1],
      ]],
      ["Skip", []],
    ]]]]],
    sx_card_dale: [["if", "count:sx_cards<4", [["choice", "A postcard to Dale, Valley Motel, room 12?", [
      ["Write to Dale", [
        ["choice", "Write:", [
          ["Planes land here too, Dale. Fewer of them.", [N("He'll read it on the air. Marty will let him.")]],
          ["Say hi to Marty.", [N("Marty will pretend it's a bother. It won't be.")]],
          ["Watched one come down today. Thought of you both.", [N("Both. You leave it like that.")]],
        ]],
        ["counter", "sx_cards", 1],
      ]],
      ["Skip", []],
    ]]]]],
    sx_cards_mail: [
      ["if", "count:sx_cards>=1", [
        N("The clerk takes the cards, weighs them as a stack, and stamps them one at a time."),
        S("Post office", "Three weeks. Maybe four. They get there."),
        N("Somebody named Ruth will see to the last mile. Federal law."),
        ["if", "cp_daniel_read", [
          S("Post office", "Oh. Something came for you. Forwarded twice."),
          N("A printed message, all capitals, like a telegram:"),
          N("CAROL WROTE BACK. SHE SAID 'GOOD.' —D.C."),
          W(900),
          N("You read it again, then put it in the Ledger with everything else."),
        ]],
        ["quest", "qso_postcards", "done", "Postcards in the mail. They'll take three weeks."],
      ], [
        N("You put the blank cards in your pocket. Maybe at the station."),
        ["quest", "qso_postcards", "step", "Four blank postcards in my pocket."],
      ]],
    ],
  });

  // =====================================================================================================================
  // THE COASTAL STATION: radio check, the drill, 19:00, the flag, movie night, the hut and the crevasse field
  // =====================================================================================================================
  // Anchors (abroad.js): radio room x2-5 y2-3, door 3,4, radio 2,2, Halvorsen 4,2; bunkhouse x15-20 (door 17,4);
  // garage vehicle 22-23,3; met mast 14,6; west and east edges are mountain (x0, x29).
  if (G.maps.south_station) {
    // 3,3 is the only way in or out of the radio room.
    addEvent("south_station", { x: 3, y: 3, on: "step", script: "sx_radio_1", cond: "south_report&!quest:qso_radio_check" });
    addEventAt("south_station", { x: 3, y: 3, on: "step", script: "sx_pieter_return", cond: has("sx_pieter_pos") + "&!questdone:qso_pieter" });
    const lk = spot("south_station", 2, 3);
    if (G.items.sy_maser_card) G.maps.south_station.events.push(chest("sx_maser_locker", lk,
      "The spares locker under the radio bench. Fuses, a soldering iron, and, in a padded case marked DO NOT DROP, a maser timing card.",
      give("sy_maser_card")));
    addNpc("south_station", { id: "sx_arne", x: 18, y: 7, look: "sx_arne", dir: "down", wander: false, talk: "sx_arne" });
    addNpc("south_station", { id: "sx_movie_crew", x: 20, y: 5, look: "sx_tech", dir: "down", wander: false, talk: "sx_movie_crew" });
    addNpc("south_station", { id: "sx_jonah", x: 26, y: 7, look: "sx_jonah", dir: "left", wander: false, talk: "sx_jonah" });
    addEvent("south_station", { x: 19, y: 4, on: "act", script: "sx_rec_door" });
    addEvent("south_station", { x: 29, y: 6, on: "act", script: "sx_to_hut" });
    addEvent("south_station", { x: 0, y: 7, on: "act", script: "sx_to_crevasse" });
  }

  Object.assign(G.scripts, {
    // ---- qso_radio_check
    sx_radio_1: [
      N("On your way out you notice the log: a clipboard on a nail by the radio. Time, station, signal, initials, every check by hand. IH. IH. IH. All the way down the page."),
      S("Orion", "You log it by hand?"),
      S("Halvorsen", "The computer logs it too."),
      S("Halvorsen", "The computer has never been cold."),
      S("Halvorsen", "You'll be walking in front of my vehicle. Before you do, the whiteout drill. Arne runs it, out on the flats past the mast. Everybody does it. The cook did it."),
      ["quest", "qso_radio_check", "start", "Halvorsen logs every radio check by hand. She wants a whiteout drill before anyone walks in front of her vehicle."],
    ],
    sx_arne: [
      ["if", "!sx_drill_done", [
        ["if", "quest:qso_radio_check", [
          S("Arne", "Whiteout drill. Bucket on your head, one hand on the rope, walk to the other pole. Everybody hates it. Then one day everybody's glad."),
          ["choice", null, [
            ["Put the bucket on", [["call", "sx_drill"]]],
            ["Not yet", [S("Arne", "The bucket will be here. Nobody steals the bucket.")]],
          ]],
        ], [
          S("Arne", "Arne. Field training. If Halvorsen sends you to me, it's for the bucket. Don't let her send you to me."),
        ]],
      ], [
        ["if", "quest:qso_pieter&!questdone:qso_pieter", [
          S("Arne", "Channel six?"),
          W(700),
          S("Arne", "Pieter Aas. Two thousand nine. The old crevasse field, west, past the moraine. They flagged it in black afterwards."),
          S("Arne", "Nobody saw where he went in. Snow closed it over by morning. She went out with a probe every season after, till they made her stop."),
          W(700),
          S("Arne", "She signed his things out through customs. A kit bag and a box. She hasn't been up the quay since."),
          S("Arne", "She doesn't go out there. Nobody's ever said you can't."),
        ], [
          S("Arne", "Eleven metres, a perfect circle. Engineers walk the neatest circles. I tell people. I don't say who."),
        ]],
      ]],
    ],
    sx_drill: [
      ["tint", "white"],
      N("A bucket over your head and the world goes white. Not dark: white. Your own glove, held up in front of you, is a rumour."),
      N("Somewhere a rope. Somewhere a pole. Somewhere, very faintly, Arne saying 'left'."),
      ["battle", "sx_t_drill", { lose: "continue" }],
      ["tint", "none"],
      N("You take the bucket off. You are standing about a metre from where you started, facing the wrong way."),
      S("Arne", "Eleven metres in a circle. Good. Now you know you do that."),
      ["set", "sx_drill_done"],
      ["quest", "qso_radio_check", "step", "Whiteout drill: eleven metres, in a circle. Now I know I do that."],
      ["fade"],
      // T0: no clock jump. The next scheduled check is whenever you get back, at the station's real hour.
      ["card", "Later. The radio room."],
      ["warp", "south_station", 3, 2],
      ["call", "sx_nineteen"],
    ],
    sx_nineteen: [
      ["face", "player", "right"], ["face", "south_halvorsen_stn", "left"],
      // W1 (64_winter.js): April to September the field camps are shut and the ship is laid up
      ["if", "wf_winter", [["if", "time:late", [N("The night check goes out down the list, which in winter is short: the power plant, the station down the coast. Each one answers. Halvorsen writes each one down.")],
        [N("The {slot} check goes out down the list, which in winter is short: the power plant, the station down the coast. Each one answers. Halvorsen writes each one down.")]]], [
      ["if", "time:late", [N("The night check goes out down the list: the field camps, the ship, the station down the coast. Each one answers. Halvorsen writes each one down.")],
        [N("The {slot} check goes out down the list: the field camps, the ship, the station down the coast. Each one answers. Halvorsen writes each one down.")]]]],
      W(700),
      N("Then she turns the dial to a channel nobody else uses. There's a strip of old tape under it. Someone wrote on the tape in marker, a long time ago: P. AAS."),
      W(900),
      S("Halvorsen|tired", "Radio check."),
      ["sfx", "static"],
      W(1600),
      N("Static. She waits exactly as long as you would wait for an answer."),
      W(900),
      N("She writes the time, then: CH 6. NO REPLY. IH."),
      S("Halvorsen", "Habit."),
      ["choice", null, [
        ["Ask who's on six", [
          S("Orion", "Who's on six?"),
          S("Halvorsen", "Pieter. 2009. Good kid. Bad ice."),
          W(900),
          N("She clicks the pen twice and puts it back in the clip."),
        ]],
        ["Don't ask", [
          N("Above her line is the check before it: CH 6. NO REPLY. IH. Above that, the one before that, all the way up the page."),
        ]],
      ]],
      W(700),
      S("Halvorsen", "Out there you'll navigate by hand. Trust the compass you can check. Write the time down, every time. Class dismissed."),
      ["quiet", true],
      ...navigator("orion"), ...navigator("elise"), ...navigator("nadia"), ...navigator("cal"),
      ["if", "party:elise", [
        S("Halvorsen", "Warren. When they stop the vehicle, you'll be the one standing still longest. Take my spare parka. It's ugly. It works."),
      ], [
        S("Halvorsen", "Take my spare parka for whoever ends up standing still longest. It's ugly. It works."),
      ]],
      ...give("sy_borrowed_parka"),
      ["quiet", false],
      ["set", "sx_navigator"],
      ["quest", "qso_radio_check", "step", "Every check: one more channel, nobody on it. 'Habit.'"],
      ["if", "!quest:qso_pieter", [["quest", "qso_pieter", "start", "Channel six. Old tape, in marker: P. AAS. She doesn't talk about it. Arne might."]]],
      ["calm", 40],
    ],

    // ---- qso_pieter: the return
    sx_pieter_return: [
      ["move", "player", "U"], ["face", "player", "right"], ["face", "south_halvorsen_stn", "left"],
      N("Halvorsen is writing in the log. She doesn't look up until you put the page on the desk."),
      N("She reads it. Bearing, bearing, distance. Your handwriting, neater the second time."),
      W(1200),
      ["emote", "south_halvorsen_stn", "..."],
      W(900),
      S("Halvorsen|sad", "Thank you. That's — thank you."),
      W(1200),
      N("She folds the page once and puts it inside the log, at today."),
      ["take", "sx_pieter_pos", 1],
      W(900),
      N("Then she takes the ice axe off the hook by the door and holds it out to you, handle first."),
      S("Halvorsen", "Bring it back. I'll know if you don't."),
      ["quiet", true], ...give("sy_ice_axe"), ["quiet", false],
      ["quest", "qso_pieter", "done", "Halvorsen has the position now. She kept the page. She lent me her axe."],
      ["calm", 40],
    ],

    // ---- doors off the station flats
    sx_rec_door: [N("A side door in the bunkhouse with a hand-lettered sign: REC ROOM. MOVIE 20:00. THERE IS ONE MOVIE."), ["sfx", "door"], ["warp", "sx_rec_room"]],
    sx_to_hut: [
      N("A line of flags runs east over the rise. A plank nailed to the first one says BELLMORE HUT 1.2 KM."),
      ["choice", null, [
        ["Follow the flags", [["card", "Twenty minutes east along the flag line."], ["warp", "sx_hut"]]],
        ["Not now", []],
      ]],
    ],
    sx_to_crevasse: [
      N("West of the station, past the moraine: the old crevasse field. Flags in a long line, black once, faded gray. A sign in three languages: NO ENTRY WITHOUT ROPE."),
      ["choice", null, [
        ["Rope up and go in", [["card", "The crevasse field."], ["warp", "sx_crevasse"]]],
        ["Not now", []],
      ]],
    ],
    sx_movie_crew: [
      ["if", "questdone:qso_movie_night", [S("Radio tech", "Same time tomorrow. Same movie. You know your line now.")], [
        S("Radio tech", "Movie night. Twenty hundred, rec room, side door of the bunkhouse."),
        S("Orion", "What's showing?"),
        S("Radio tech", "Don't ask what's showing."),
        ["if", "!quest:qso_movie_night", [["quest", "qso_movie_night", "start", "The station has one DVD. The crew watches it every night."]]],
      ]],
    ],
    sx_jonah: [
      ["if", "questdone:qso_hut", [S("Jonah", "Tamsin says you lift carefully. From Tamsin that's a medal.")], [
        S("Jonah", "Bellmore Hut's a kilometre east, over the rise. Follow the flags. Tamsin needs another pair of hands and I've done my back in."),
        ["if", "!quest:qso_hut", [["quest", "qso_hut", "start", "A 1912 expedition hut east of the station. The conservators need a hand."]]],
      ]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- sx_rec_room (14x10)
  const rec = build([
    "--------------",
    "-kk_nvn__kkkp-",
    "-____________-",
    "-__rrrrrrrr__-",
    "-__1r2rr34r__-",
    "-__rrrrrrrr__-",
    "-____________-",
    "-hhh_____jj_p-",
    "-_____e______-",
    "------D-------",
  ], { e: ["_", "entry"], 1: ["r", "cook"], 2: ["r", "mech"], 3: ["r", "glac"], 4: ["r", "tech"] });
  G.maps.sx_rec_room = {
    name: "Rec Room", music: "south", tiles: rec.tiles, entry: rec.at("entry"), markers: {},
    npcs: [
      { id: "sx_rec_cook", x: rec.at("cook")[0], y: rec.at("cook")[1], look: "crew", dir: "up", wander: false, talk: "sx_rec_cook" },
      { id: "sx_rec_mech", x: rec.at("mech")[0], y: rec.at("mech")[1], look: "south_driver", dir: "up", wander: false, talk: "sx_rec_mech" },
      { id: "sx_rec_glac", x: rec.at("glac")[0], y: rec.at("glac")[1], look: "scientist", dir: "up", wander: false, talk: "sx_rec_glac" },
      { id: "sx_rec_tech", x: rec.at("tech")[0], y: rec.at("tech")[1], look: "sx_tech", dir: "up", wander: false, talk: "sx_rec_tech" },
      { id: "sx_rec_halvorsen", x: rec.at("entry")[0], y: rec.at("entry")[1], look: "south_halvorsen", dir: "up", wander: false, talk: "sx_rec_halv", cond: "sx_halv_door&!sx_halv_gone" },
    ],
    events: [
      { x: rec.at("entry")[0], y: rec.at("entry")[1], on: "step", script: "sx_movie", cond: "!questdone:qso_movie_night&!sx_movie_running" },
      lore("sx_rec_shelf", [1, 1], "The DVD shelf. One case: SECOND CHANCES IN VERMONT (2006). The cover has been taped back on twice. The disc is in a different, older case labelled BACKUP."),
      { x: 2, y: 7, on: "act", script: "sx_rec_sofa" },
      { x: 9, y: 7, on: "act", script: "sx_rec_board" },
    ],
    warps: [{ x: 6, y: 9, to: "south_station", x2: 19, y2: 5 }],
  };

  Object.assign(G.scripts, {
    sx_movie: [
      N("A sofa that came on a ship in 1998, a television on a cabinet, four of the crew on the rug, and a shelf with exactly one DVD on it."),
      // T0: twenty hundred if it is; otherwise it's the night shift's showing, which is the same showing
      ["if", "hour>=19&hour<22", [S("Cook", "You're just in time. Sit.")], [
        S("Cook", "Sit. This is the night shift's showing."),
        S("Orion", "It's {time}."),
        S("Cook", "Night shift's twenty hundred. Same movie. Sit."),
      ]],
      S("Orion", "What's showing?"),
      S("Mechanic", "Second Chances in Vermont. Two thousand and six."),
      S("Orion", "What else have you got?"),
      S("Glaciologist", "Second Chances in Vermont."),
      ["if", "!quest:qso_movie_night", [["quest", "qso_movie_night", "start", "The station has one DVD. The crew watches it every night."]]],
      ["choice", null, [
        ["Sit down", [
          ["set", "sx_movie_running"],
          ["music", "comedy"],
          ["move", "player", "UUURU"], ["face", "player", "up"],
          N("The movie starts. The crew says the first line along with it. Then the second. They know where every pause is."),
          S("Mechanic", "(with the television) This town doesn't need a consultant, Katherine. It needs a miracle."),
          S("Radio tech", "(with the television) Then it's lucky I brought both."),
          ["emote", "sx_rec_cook", "..."],
          S("Cook", "Every time."),
          W(700),
          N("An hour in. A barn, a storm, a man in a flannel shirt standing in a doorway. The whole room leans forward."),
          ["emote", "sx_rec_glac", "music"], ["emote", "sx_rec_tech", "music"],
          S("Glaciologist", "(with everyone) You don't just walk into a man's maple farm, Katherine."),
          N("Then nobody says anything. The movie says nothing either. Somebody has paused it."),
          ["face", "sx_rec_cook", "right"], ["face", "sx_rec_mech", "right"], ["face", "sx_rec_glac", "left"], ["face", "sx_rec_tech", "left"],
          N("Everyone is looking at you."),
          S("Orion", "...I'm not going to say it."),
          ["set", "sx_halv_door"],
          ["face", "player", "down"],
          ["emote", "sx_rec_halvorsen", "..."],
          S("Halvorsen", "Say it. Nobody leaves before the line."),
          ["choice", null, [
            ["Say it", [S("Orion", "Maybe I didn't come for the maple, Garrett.")]],
            ["Say it with feeling", [
              S("Orion", "Maybe I didn't come for the maple, Garrett."),
              N("You put your hand on your heart. You don't know why. Nobody here will ever let you forget it."),
            ]],
          ]],
          ["emote", "sx_rec_cook", "heart"], ["emote", "sx_rec_mech", "!"],
          N("The room comes apart. The mechanic applauds. The cook is actually crying. The radio tech unpauses the movie so Katherine can say it too, and she doesn't say it as well."),
          S("Halvorsen", "Good. Now you live here."),
          ["move", "sx_rec_halvorsen", "D"],
          N("The radio tech uncaps a marker and adds a second tally under IH. It stays on the board."),
          ["set", "sx_halv_gone"],
          S("Cook", "Station mug. Everybody who says the line gets one. Says Vermont on it. None of us has ever been."),
          ...give("sy_station_mug"),
          ["music", "south"],
          ["unset", "sx_movie_running"],
          ["quest", "qso_movie_night", "done", "Second Chances in Vermont. I said the line. Halvorsen was in the doorway."],
        ]],
        ["Not now", [S("Cook", "It's on again tomorrow. It's always on again tomorrow.")]],
      ]],
    ],
    // Talking to the crew before the line re-seats you at the door, which plays the scene from its start.
    sx_movie_seat: [S("Cook", "Sit, sit. It's starting."), ["warp", "sx_rec_room"]],
    sx_rec_halv: [S("Halvorsen", "Watch your movie.")],
    sx_rec_board: [["if", "questdone:qso_movie_night",
      [N("A whiteboard on the table: MOVIE NIGHT ATTENDANCE. Every name has hundreds of tally marks. At the bottom, in Halvorsen's hand: IH, and two marks. The second one is in somebody else's.")],
      [N("A whiteboard on the table: MOVIE NIGHT ATTENDANCE. Every name has hundreds of tally marks. At the bottom, in Halvorsen's hand: IH — 1.")]]],
    sx_rec_cook: [["if", "questdone:qso_movie_night", [S("Cook", "I cry at the barn. Every time. I've stopped apologising.")], [["call", "sx_movie_seat"]]]],
    sx_rec_mech: [["if", "questdone:qso_movie_night", [S("Mechanic", "Garrett's got a rebuilt engine in the third act. Nobody believes me. Watch the truck.")], [["call", "sx_movie_seat"]]]],
    sx_rec_glac: [["if", "questdone:qso_movie_night", [S("Glaciologist", "Four hundred and twelve times. I count. You count things too. I can tell.")], [["call", "sx_movie_seat"]]]],
    sx_rec_tech: [["if", "questdone:qso_movie_night", [S("Radio tech", "She came in once before. Twenty eleven. She said the line before anybody could ask her to. Then she left.")], [["call", "sx_movie_seat"]]]],
    sx_rec_sofa: [N("The sofa. It has a dip in one end the exact shape of everybody. You sit in it for twenty minutes and feel better."), ["heal"], ["save"]],
  });

  // ---------------------------------------------------------------------------------------------- sx_hut (14x10): the Bellmore Hut
  const hut = build([
    "--------------",
    "-kkk-B_B-kknk-",
    "-___-B_B-____-",
    "-____________-",
    "-_o___jj_____-",
    "-_____jj__2n_-",
    "-___1________-",
    "-k_________nn-",
    "-_____e______-",
    "------D-------",
  ], { e: ["_", "entry"], 1: ["_", "tamsin"], 2: ["_", "ana"] });
  G.maps.sx_hut = {
    name: "The Bellmore Hut", music: "south", tiles: hut.tiles, entry: hut.at("entry"), markers: {},
    npcs: [
      { id: "sx_tamsin", x: hut.at("tamsin")[0], y: hut.at("tamsin")[1], look: "sx_tamsin", dir: "down", wander: false, talk: "sx_tamsin" },
      { id: "sx_ana", x: hut.at("ana")[0], y: hut.at("ana")[1], look: "sx_ana", dir: "right", wander: false, talk: "sx_ana" },
    ],
    events: [
      lore("sx_hut_sock", [2, 4], "The stove, cold for a century. Over it, on a line, a single wool sock. It has been drying since 1912."),
      lore("sx_hut_bunks", [5, 2], "Bunks, the blankets folded back as if somebody just got up to see about the weather."),
      lore("sx_hut_tins", [2, 1], "Tins on the shelf: cocoa, mustard, pemmican, Lyle's Golden Syrup. A row of medicine bottles, labels in a careful hand. One just says FOR TOOTHACHE."),
      lore("sx_hut_calendar", [4, 2], "A calendar nailed to the partition: a month in 1912, with the days crossed off up to the nineteenth. After that, nothing crossed off. Nothing written. Just the days."),
      { x: 6, y: 4, on: "act", script: "sx_hut_log" },
      { x: 7, y: 4, on: "act", script: "sx_hut_log" },
    ],
    warps: [{ x: 6, y: 9, to: "south_station", x2: 28, y2: 6 }],
  };

  Object.assign(G.scripts, {
    sx_tamsin: [
      ["if", "questdone:qso_hut", [S("Tamsin", "Everything's back where they left it. Strange job, this. I wouldn't swap it.")], [
        ["if", "!quest:qso_hut", [["quest", "qso_hut", "start", "A 1912 expedition hut east of the station. The conservators need a hand."]]],
        S("Tamsin", "Everything in here is where they left it, and our job is to keep it that way while the weather tries to do otherwise."),
        ["if", "wf_winter", [S("Tamsin", "That crate by the wall has to come up off the floor before summer. When the melt comes it comes under the door. It's heavy. You look like you lift things for a living.")],
          [S("Tamsin", "That crate by the wall has to come up off the floor before the melt gets under it. It's heavy. You look like you lift things for a living.")]],
        S("Orion", "I calibrate things for a living."),
        S("Tamsin", "Then lift it carefully."),
        ["choice", null, [
          ["Lift the crate", [["call", "sx_hut_crate"]]],
          ["In a minute", [S("Tamsin", "It's waited a hundred years. It can wait a minute.")]],
        ]],
      ]],
    ],
    sx_hut_crate: [
      N("You and Ana take an end each. On three. It comes up off the ice with a sound like a cork."),
      ["sfx", "door"],
      N("Under the lid, packed in straw: tins of ship's biscuit. The label is still legible. 1911."),
      S("Ana", "We open one tin a decade, to check. This is the decade."),
      N("The biscuit is the color of a tooth and nearly as hard. Tamsin snaps a corner off it with both hands and looks at it like an old friend."),
      S("Tamsin", "Still better than anything in the station machine."),
      ["emote", "player", "..."],
      W(700),
      S("Tamsin", "The log's on the table. People should read it. Not many people get to."),
      ["set", "sx_hut_crate"],
      ["quest", "qso_hut", "step", "A crate of 1911 ship's biscuit, lifted off the floor. Still better than anything in the station machine, apparently."],
    ],
    sx_hut_log: [
      ["if", "sx_hut_crate", [
        ["if", "!sx_hut_read", [
          N("Under a sheet of glass, the hut's logbook, open at the last page anybody wrote on."),
          N("A crewman's hand, pencil, 1912:"),
          W(700),
          N("\"Clear. Wrote to M. Nothing to report. Everything to report.\""),
          W(1200),
          S("Tamsin", "We don't know who M. was. We've looked. Some things you just keep dry."),
          W(900),
          S("Tamsin", "The navigator kept a second book. Chronometer rates, every day, against the sun."),
          S("Tamsin", "Four seconds wrong and you're a mile out, near enough. He wrote down every second."),
          S("Tamsin", "One week it went bad. He found it. Cold in the mainspring. He wrote that down too."),
          ["sfx", "item"], ["give", "sx_bellmore_line", 1],
          ["set", "sx_hut_read"],
          ["if", "party:cal", [S("Tamsin", "And that's a station shovel by the door. We borrowed it off Ingrid three seasons ago. Your big friend's been looking at it since he came in. Take it. She'll think we finally gave it back.")],
            [S("Tamsin", "And that's a station shovel by the door. We borrowed it off Ingrid three seasons ago. Take it. She'll think we finally gave it back.")]],
          ...give("sy_station_shovel"),
          ["quest", "qso_hut", "done", "The Bellmore Hut, 1912: a line in a logbook. Nothing established."],
        ], [N("\"Clear. Wrote to M. Nothing to report. Everything to report.\"")]],
      ], [N("The table, with something under a sheet of glass. Tamsin is watching you the way people watch you near a museum case.")]],
    ],
    sx_ana: [
      ["if", "sx_hut_crate", [S("Ana", "My back thanks you. Jonah's back thanks you. Jonah's back is a whole other project.")],
        [S("Ana", "Don't touch anything that looks old. Everything looks old. So: don't touch anything.")]],
    ],
  });

  // ---------------------------------------------------------------------------------------------- sx_crevasse (40x32): the crevasse field
  // V = open crevasse (black), I = seracs and ice walls, i = bridges and blue ice. Three bands of crevasses, each
  // crossed only at its bridges; the last band has one bridge, and that bridge is the boss.
  const cv = build([
    "IIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIIII",
    "IIIIIIIIIIIIIIIII******IIIIIIIIIIIIIIIII",
    "IIIIII*1**IIIIII***f****IIIIIIII**2*IIII",
    "IIIII******IIIII***i*****IIIIII*****IIII",
    "IIII**i**l*IIIIII*******IIIIIII**i***III",
    "IIII******IIIIIIII**i**IIIIIIII******III",
    "IIIIII**IIIIIIIIIII**IIIIIIIIIIIII**IIII",
    "VVVVVV**VVVVVVVVVVVbbVVVVVVVVVVVVV**VVVV",
    "III*****IIII****I******I****IIII*****III",
    "II***i********i***********i*******i***II",
    "II****III*****IIII****IIII******III***II",
    "II***IIIII***IIIIII**IIIIII***IIIII***II",
    "II******i******3**********m*****i*****II",
    "III*****IIII*******IIIII*******IIII**III",
    "VVVVVVVVVVVViiVVVVVVVVVVVVVVVVViiVVVVVVV",
    "III****IIIII**IIIIIIIIIIIIIIIII**I****II",
    "II**4**IIII****IIIIIIIIIIIIIII****i**5*I",
    "II*****i*******IIIIIIIIIIIIIII*******III",
    "IIII******IIIII*IIIIIIIIIIIIII***IIII*II",
    "IIII*i****IIII**IIIIIIIIIIIII***i****III",
    "IIIIII*****n****IIIIIIIIIIII******IIIIII",
    "IIIIIIII**********IIIIIIII*****i**IIIIII",
    "IIIIIIIIIIII**IIIIIIIIIIIIIIIIII**IIIIII",
    "VVVVVVVVVVVViiVVVVVVVVVVVVVVVVVViiVVVVVV",
    "IIIIIIIIIII****IIIIIIIIIIIIIIIII***IIIII",
    "IIIIIIIII*******i***IIIIIII*********IIII",
    "IIIIIIIII*****i*******************i*IIII",
    "IIIIIIIIIII**************i*****IIIIIIIII",
    "IIIIIIIIIIIIIIII***********IIIIIIIIIIIII",
    "IIIIIIIIIIIIIIIIIIII**e*IIIIIIIIIIIIIIII",
    "IIIIIIIIIIIIIIIIIIII****IIIIIIIIIIIIIIII",
    "IIIIIIIIIIIIIIIIIIIIIxxIIIIIIIIIIIIIIIII",
  ], {
    e: ["*", "entry"], x: ["*", "exit"], b: ["i", "bridge"], f: ["*", "flag"],
    1: ["E", "c1"], 2: ["E", "c2"], 3: ["E", "c3"], 4: ["E", "c4"], 5: ["E", "c5"],
    l: ["*", "l"], m: ["*", "m"], n: ["*", "n"],
  });
  G.maps.sx_crevasse = {
    name: "The Crevasse Field", music: "ice", tiles: cv.tiles, entry: cv.at("entry"), markers: {},
    encounters: { rate: 0.065, troops: ["sx_t_hollow", "sx_t_cornices", "sx_t_mixed", "sx_t_blue", "sx_t_wind", "south_t_white"], tiles: "*i" },
    npcs: [],
    events: [
      { x: cv.at("entry")[0], y: cv.at("entry")[1], on: "step", script: "sx_crev_intro", cond: "!sx_crev_intro" },
      ...cv.all("bridge").map((p) => ({ x: p[0], y: p[1], on: "step", script: "sx_bridge_fight", cond: "!sx_bridge_beaten" })),
      { x: cv.at("flag")[0], y: cv.at("flag")[1], on: "act", script: "sx_flag", cond: "!sx_flag" },
      { x: cv.at("flag")[0], y: cv.at("flag")[1], on: "act", script: "sx_flag_after", cond: "sx_flag" },
      chest("sx_cv_c1", cv.at("c1"), "A depot box frozen into the wall of the pocket, its lid stencilled FIELD PARTY. Two trauma kits, sealed.", [["give", "trauma_kit", 2]]),
      chest("sx_cv_c2", cv.at("c2"), "A survey drum on its side, half buried. A hand warmer and a thermos, wrapped in newspaper from 2008.", [["give", "hand_warmer", 1], ["give", "south_thermos", 1]]),
      chest("sx_cv_c3", cv.at("c3"), "A rescue cache, the kind they leave where it's likely to be needed. Smelling salts and field notes, in a ziplock bag.", [["give", "smelling_salts", 2], ["give", "field_notes", 1]]),
      chest("sx_cv_c4", cv.at("c4"), "A sledge box with someone else's initials on it. Two rations, the good kind.", [["give", "south_ration", 2]]),
      chest("sx_cv_c5", cv.at("c5"), "A medical box wedged under an overhang. Two second opinions and a trauma kit.", [["give", "second_opinion", 2], ["give", "trauma_kit", 1]]),
      lore("sx_cv_l", cv.at("l"), "A probe pole snapped off at the second section, frozen in at an angle. Somebody tested here and was right to."),
      lore("sx_cv_m", cv.at("m"), "A row of old ice screws along the wall, rusted the color of tea. Somebody built an anchor here once, and worked from it for a long time."),
      lore("sx_cv_n", cv.at("n"), "A sledge runner sticking out of the snow. Steam-bent ash, older than the station. Nobody has ever come to take it home."),
    ],
    warps: cv.all("exit").map((p) => ({ x: p[0], y: p[1], to: "south_station", x2: 1, y2: 7 })),
  };

  Object.assign(G.scripts, {
    sx_crev_intro: [
      N("Long blue cracks in the snow, some wide open, some only a darker line where the surface has sagged. The flags go in a little way and stop."),
      ["if", "quest:qso_pieter", [N("The old black flags. Faded gray. You take out the probe pole and start your own line.")],
        [N("You take out the probe pole and start your own line.")]],
      ["set", "sx_crev_intro"],
    ],
    sx_bridge_fight: [
      N("The last crevasse. One way across: a bridge of old snow, smooth and even, exactly the color of everything else."),
      ["pan", 19, 4], W(600), ["pan", "player"],
      N("You probe it. The pole goes in to the handle."),
      ["shake"],
      ["battle", "sx_t_bridge", { noRun: true }],
      ["set", "sx_bridge_beaten"],
      N("What's left of the bridge is the hard part underneath. You cross it on your stomach, the way the station notes say to, and don't stand up until you're over."),
    ],
    sx_flag: [
      ["music", "sad"],
      N("Past the bridge, on a shelf of old blue ice: a bamboo pole, leaning. The flag on it has been bleached to no color at all."),
      W(1200),
      N("There's a tag wired to the pole. The writing has almost gone."),
      W(900),
      N("P. AAS."),
      W(1400),
      N("His last flag. The last place anybody knows he stood."),
      W(900),
      ["emote", "player", "..."],
      N("You don't touch it."),
      W(900),
      N("You take out the hand log. Bearing to the station mast. Bearing to the ridge. Paced distance back to the last of your own flags. You write it down by hand, then check it, then write it again, neater."),
      ["quiet", true], ["give", "sx_pieter_pos", 1], ["quiet", false],
      ["set", "sx_flag"],
      ["calm", 60],   // the walk back out of the field stays quiet
      ["if", "!quest:qso_pieter", [["quest", "qso_pieter", "start", "A bamboo flag deep in the crevasse field. Tag: P. AAS."]]],
      ["quest", "qso_pieter", "step", "A bamboo flag, tag P. AAS. The position, written down by hand. Halvorsen should have it."],
      ["music", "ice"],
    ],
    sx_flag_after: [
      N("The flag, leaning where it has leaned for years. You leave it as it is."),
      ["choice", null, [
        ["Follow your own flags back", [["card", "Back along your own flags."], ["warp", "south_station", 1, 7]]],
        ["Stay a minute", [W(900)]],
      ]],
    ],
  });

  // =====================================================================================================================
  // THE TRAVERSE: C11 (the radio), and C10 (the last night at the vehicle)
  // =====================================================================================================================
  // Anchors (abroad.js): satellites-gone tiles 31-32,10-11. Every way onto them passes through 30,10 / 30,11 / 31,12 /
  // 32,12 first, so the radio plays immediately before them. The satellites room can be bypassed down the east
  // column, so a fallback sits in front of the fold gate (31-32,27) with the same "before the satellites" cond.
  // The camp: 31-32,28 are the only tiles below the gate; 31,32 is the only tile before the exit warp (31,33).
  if (G.maps.south_traverse) {
    const c11 = "sx_navigator&!sx_c11&!south_sats_gone";
    for (const [x, y] of [[30, 10], [30, 11], [31, 12], [32, 12], [31, 26], [32, 26]]) addEvent("south_traverse", { x, y, on: "step", script: "sx_c11", cond: c11 });
    for (const [x, y] of [[31, 28], [32, 28]]) addEvent("south_traverse", { x, y, on: "step", script: "sx_camp_offer", cond: "south_fold_beaten&!south_on_foot&!sx_camp_seen" });
    addEvent("south_traverse", { x: 31, y: 32, on: "step", script: "sx_exit_offer", cond: "south_fold_beaten&!south_on_foot&!sx_last_night" });
  }

  Object.assign(G.scripts, {
    // C11
    sx_c11: [
      ["set", "sx_c11"],
      N("Behind you the vehicle stops. The driver leans out of the cab and holds the radio handset out of the window, on its curly cord, as far as it will go."),
      ["sfx", "static"],
      W(900),
      S("Halvorsen|tired", "...Mercer... radio check..."),
      ["sfx", "static"],
      W(700),
      S("Halvorsen|tired", "...on the hour..."),
      ["sfx", "static"],
      W(900),
      S("Halvorsen|tired", "...someone remembers."),
      W(1400),
      N("You key the mic and say your name. You say it twice. Then you put the handset back."),
      W(900),
      N("The driver doesn't say anything. He leaves the radio on."),
      ["quest", "qso_radio_check", "done", "On the hour, a long way inland. Someone remembered."],
      ["calm", 40],
    ],

    // C10
    sx_camp_offer: [
      ["set", "sx_camp_seen"],
      N("The others already have the tent up in the lee of the vehicle. Somebody has the stove going. Nobody has said anything about tomorrow."),
      ["if", "!quest:qso_last_night", [["quest", "qso_last_night", "start", "The last night at the vehicle. Tomorrow it's on foot."]]],
      ["choice", null, [
        ["Go in", [["call", "sx_last_night"]]],
        ["In a minute", []],
      ]],
    ],
    sx_exit_offer: [
      N("The tent is still lit behind you. Once you go, you go."),
      ["choice", null, [
        ["Go back to the tent", [
          ["if", "!quest:qso_last_night", [["quest", "qso_last_night", "start", "The last night at the vehicle. Tomorrow it's on foot."]]],
          ["call", "sx_last_night"],
        ]],
        ["Go now", []],
      ]],
    ],
    sx_last_night: [
      ["set", "sx_last_night"],
      ["fade"],
      ["tint", "dusk"],
      ["music", "leah"],
      ["prop", 32, 29, "lantern"],
      ["light", "st_c10_lamp", "on", { at: [32, 29], r: 30 }],
      ["pose", "player", "floor", { at: [31, 29], face: "right" }], ["pose", "elise", "floor", { at: [31, 28], face: "down" }],
      ["pose", "nadia", "floor", { at: [32, 28], face: "down" }], ["pose", "cal", "floor", { at: [33, 28], face: "left" }],
      ["card", "The tent. One stove, one lamp turned low."],
      ["if", has("sy_wool_socks"), [N("Socks drying on a line under the roof. One pair is the color of a flock.")], [N("Socks drying on a line under the roof.")]],
      N("The stove ticks. For a while nobody says anything, and that's fine."),
      W(1200),
      ["if", "party:elise", [
        ["if", "cy_elise_loyal", [
          ["if", has("cy_harold_log"), [
            ["gesture", "elise", "hand"],
            ["gesture", "player", "hold:book"],
            N("Elise holds out her hand for Harold's logbook. She opens it to the first empty page, smooths it flat, and gives it back."),
          ], [
            N("Elise takes a logbook out of her coat. Cloth cover, gone soft at the corners. 1991, in a dentist's careful hand."),
            ["quiet", true], ...give("cy_harold_log"), ["quiet", false],
          ]],
          S("Elise", "He'd want an entry. Don't make it poetic. He wasn't."),
        ], [
          S("Elise", "Sleep. I'm not asking."),
        ]],
        W(900),
      ]],
      ["if", "party:nadia", [
        ["if", "tn_nadia_loyal", [
          S("Nadia", "If you come back, I'll write it. If you don't, I'll write that too. It'll be accurate. It'll be on page one."),
        ], [
          S("Nadia", "I'm not going to say anything quotable. Go to sleep."),
        ]],
        W(900),
      ]],
      ["if", "party:cal", [
        ["if", "cy_cal_loyal", [
          ["gesture", "cal", "chest"],
          ["if", has("cy_walt_photo"), [N("Cal has two fingers resting on his shirt pocket. He doesn't seem to know they're there.")]],
          S("Cal", "My dad sat somewhere like this. Sixty-three. Wrote my mom about the cold. Wrote me about the most beautiful nothing."),
          W(1200),
          S("Cal|sad", "Tomorrow, if it's nothing, tell me it's nothing. If it's beautiful, tell me that too. I can take both now."),
        ], [
          S("Cal", "I brought cards. Nobody wants to play cards. Fine."),
        ]],
        W(900),
      ]],
      ["if", "tn_cloud_gray", [N("You think about a room that's a good color.")]],
      N("You think about Maple Street. Whether anybody left the porch light on."),
      W(900),
      ["gesture", "player", null], ["gesture", "cal", null],
      ["pose", "elise", "sleep"], ["wait", 400], ["pose", "nadia", "sleep"], ["wait", 400], ["pose", "cal", "sleep"],
      N("One by one they sleep. You don't, for a while. Then you do."),
      ["light", "st_c10_lamp", "off"], ["pose", "player", "sleep"],
      ["fade"],
      ["heal"],
      ["tint", "none"],
      ["pose", "player", "stand"], ["pose", "elise", "stand"], ["pose", "nadia", "stand"], ["pose", "cal", "stand"],
      ["prop", 32, 29, null],
      ["music", "ice"],
      ["if", "time:early,morning", [["card", "Morning."]], [["card", "You wake at {time}."]]],
      ["calm", 40],
      ["quest", "qso_last_night", "step", "The last night at the vehicle. Everybody said what they had to say."],
    ],
  });

  // =====================================================================================================================
  // THE PLATEAU: the first camp on foot (C11 part 2; closes C8 and C6). No jokes here except the crackers.
  // =====================================================================================================================
  // Anchor (abroad.js): the tent is 12,22, with an act event that heals and saves (south_plateau_tent). This file
  // puts its own event FIRST on that same tile, gated so it plays once, and then hands over to the existing tent
  // script. Nothing of the existing event is changed; after the first use it is the only one that runs.
  if (G.maps.south_plateau) {
    (G.maps.south_plateau.events = G.maps.south_plateau.events || []).unshift({ x: 12, y: 22, on: "act", script: "sx_plateau_camp", cond: "south_on_foot&!sx_plateau_camp" });
  }

  Object.assign(G.scripts, {
    sx_plateau_camp: [
      ["set", "sx_plateau_camp"],
      ["fade"],
      ["music", "sad"],
      N("You pitch the tent in the lee of the sled. The light doesn't change. It hasn't for days."),
      ["if", "cy_martin_closed", [N("Before anything else you work out the day's position by hand, twice. It closes. Within tolerance.")]],
      ["if", "tn_art_room_won", [N("A long way north, on a fridge, a second grader's drawing of a man in an enormous coat. BRAVE, spelled the way she spelled it.")]],
      N("You take out what you carried."),
      W(900),
      ["if", has("tn_normal_rock"), [
        ["choice", null, [["Evan's rock", []]]],
        N("Granite, probably. Mud from Foundry Lane still in one side. It's the most ordinary thing for a very long way."),
        W(1200),
      ]],
      ["if", has("tn_b4_crackers"), [
        ["choice", null, [["The crackers", []]]],
        N("Best by 2019. You eat all six. They're terrible. You'd eat six more."),
        W(1200),
      ]],
      ["if", has("sy_binoculars"), [
        ["choice", null, [["June's binoculars", []]]],
        N("You look through them until your eyes water. White, and then more white, very clearly."),
        N("Dale wanted them looking at something. They are."),
        W(1200),
      ]],
      ["if", has("sy_biscuit_tag"), [
        ["choice", null, [["Biscuit's spare tag", []]]],
        N("IF FOUND, HE IS NOT LOST. HE IS VISITING. A phone number on Maple."),
        N("You put it in your breast pocket, in case anybody needs to come looking."),
        W(1200),
      ]],
      ["if", has("cy_harold_log"), [
        ["choice", null, [["Harold's logbook", []]]],
        N("1991, in a dentist's careful hand. Saturn spelled wrong every time. Then the empty pages."),
        W(900),
        ["if", "has:sy_lucky_pen|has:sy_lucky_pen_checked", [N("The pen won't write. The ink has gone thick as tar.")]],
        ["if", "has:sy_agnese_pencil", [N("Agnese's pencil, sharpened with a knife. It writes. Pencils do, down here. She knew that too.")]],
        ["choice", "Write:", [
          ["DID NOT NEED ANYONE.", [
            W(1400),
            N("You look at it for a while. You cross it out, one clean line, the way he crossed out a bad night."),
          ]],
          ["The time.", []],
        ]],
        W(900),
        N("Underneath, the way he did it: the date. The time, by your watch: {time}. Sky {sky}. Cold. Walked south."),
        N("It isn't poetic. He wasn't."),
        W(1200),
        N("You close the book and put it inside your parka, where it'll stay dry."),
      ]],
      ["if", lacks("tn_normal_rock"), [["if", lacks("tn_b4_crackers"), [["if", lacks("cy_harold_log"), [
        N("A ration bar, the hand log, a pencil. You write the day down: time, heading, distance. Then you sleep two hours."),
      ]]]]]],
      W(900),
      N("You sleep. Wind on the fabric like someone knocking."),
      ["heal"],
      ["music", "ice"],
      ["quest", "qso_last_night", "done", "The first camp on foot. I took out what I carried."],
    ],
  });
})(window.GAME);

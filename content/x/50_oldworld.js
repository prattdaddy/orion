// ORION Retro, work package P5: Rome and the Levant (Act IV side content).
// Prefix ow_. Quests qrm_* and qlv_*. Pushes onto rome_city, rome_cafe, rome_pensione, rome_archive, rome_sacristy,
// rome_terrace, lev_site, lev_archive. New maps: ow_merceria, ow_bindery, ow_cistern. Shops: ow_sartoria, ow_optics.
// Teaches vigil. Swaps sy_lucky_pen -> sy_lucky_pen_checked. Hands off to P2: ow_magnet (+ ow_magnet_colosseum / _pope /
// _pasta), ow_limoncello, quests qrm_magnet and qrm_limoncello (P2 runs "done").
// Knowledge rules: the old accounts stay accounts. Side content deepens the people, never the claims.
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "quests", "disciplines", "portraits"]) G[k] = G[k] || {};

  // ------------------------------------------------------------------------------------------------ placement helpers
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
  // Step events on every free walkable tile of a row (for "the player must cross this line" beats).
  function stepLine(mapId, y, x0, x1, script, cond, skip) {
    const m = G.maps[mapId]; if (!m) return;
    for (let x = x0; x <= x1; x++) { const ch = (m.tiles[y] || "")[x]; if (ch && !solid(ch) && !taken(m, x, y) && !(skip || []).includes(x)) (m.events = m.events || []).push({ x, y, on: "step", script, cond }); }
  }

  const N = (text) => ["say", null, text];
  const S = (who, text) => ["say", who, text];
  const IF = (c, a, b) => (b ? ["if", c, a, b] : ["if", c, a]);
  const call = (id) => ["call", id];
  const npc = (id, x, y, look, talk, extra) => Object.assign({ id, x, y, look, dir: "down", wander: false, talk }, extra || {});
  const act = (x, y, script, cond) => ({ x, y, on: "act", script, cond });
  const step = (x, y, script, cond) => ({ x, y, on: "step", script, cond });
  function sc(id, cmds) { G.scripts[id] = cmds; return id; }
  // One-time find on an E tile (the engine draws it as a chest). The script id doubles as its "taken" flag.
  function chest(id, x, y, text, gives) { G.scripts[id] = [["sfx", "item"], N(text), ...gives, ["set", id]]; return act(x, y, id, "!" + id); }
  function lore(id, x, y, cmds) { G.scripts[id] = typeof cmds === "string" ? [N(cmds)] : cmds; return act(x, y, id); }
  const vigilAll = [["discipline", "orion", "vigil"], IF("party:elise", [["discipline", "elise", "vigil"]]), IF("party:nadia", [["discipline", "nadia", "vigil"]]), IF("party:cal", [["discipline", "cal", "vigil"]])];

  // ------------------------------------------------------------------------------------------------ looks + portraits
  Object.assign(G.looks, {
    ow_matteo: { hair: "#2a1a12", skin: "#e6bc96", shirt: "#4a6a52", pants: "#2a2a36", style: "hood" },
    ow_tomas: { hair: "#1a1a1a", skin: "#f0cca8", shirt: "#1c1c24", pants: "#1c1c24", style: "short" },
    ow_seller: { hair: "#5a3a1a", skin: "#d8a77e", shirt: "#c8a030", pants: "#3a3a3a", style: "cap" },
    ow_optician: { hair: "#bbbbbb", skin: "#efcfb2", shirt: "#e8e8e8", pants: "#3a3a4a", style: "coat" },
    ow_tailor: { hair: "#3a3a3a", skin: "#e8c09a", shirt: "#6a2a2a", pants: "#2a2a2a", style: "bald" },
    ow_rania: { hair: "#8a8a8a", skin: "#c99a72", shirt: "#4a5a7a", pants: "#3a3a44", style: "bun" },
    ow_haddad: { hair: "#dddddd", skin: "#b88a62", shirt: "#7a6a4a", pants: "#3a3020", style: "beard" },
  });
  Object.assign(G.portraits, {
    "Matteo": "ow_matteo", "Tomas": "ow_tomas", "Souvenir Seller": "ow_seller", "Optician": "ow_optician", "Tailor": "ow_tailor",
    "Rania": "ow_rania", "Mr. Haddad": "ow_haddad",
    "Waiter": "man1", // the cafe waiter, same man as the one on the stairs outside (abroad.js rome_waiter wears man1)
    "Shepherd": "preacher", // abroad.js lev_shepherd's look
  });

  // ------------------------------------------------------------------------------------------------ items
  Object.assign(G.items, {
    ow_thread: { name: "Linen Thread No. 18", kind: "key", desc: "Three spools from the bottom drawer of Merceria Fiori, closed 2019. The owner's rule: only for people who sew by hand." },
    ow_limoncello: { name: "Limoncello", kind: "key", desc: "From Sister Agnese, for Father Kline, who hates it. 'Give it to him.' That is the whole message." },
    ow_magnet: { name: "Fridge Magnet", kind: "key", desc: "From a folding table in a Roman piazza. Not a document. That was the brief." },
    ow_agnese_note: { name: "Agnese's Note", kind: "key", desc: "'Your pen. It is not lucky. I checked. It writes very well. —A.' Establishes that the pen writes well. Nothing else." },
    ow_three_readings: { name: "Three Readings", kind: "key", desc: "'Where the heavens are set down': set down, lowered to rest, made to touch the ground. Three honest readings of one phrase. None established." },
    ow_card_index: { name: "Rania's Card Index", kind: "key", desc: "Twelve drawers. Thirty-six years of every word Rania Saad's students got wrong, and why. Damp, but legible." },
  });

  Object.assign(G.shops, {
    ow_sartoria: ["sy_peacoat", "sy_linen_duster"],
    ow_optics: ["sy_eyepiece", "sy_eye_drops"],
  });

  // ------------------------------------------------------------------------------------------------ quests
  Object.assign(G.quests, {
    qrm_pencil: { name: "Pencil", region: "Rome", giver: "Sister Agnese", desc: "No pens near the books. Sister Agnese has the Lucky Pen.", reward: "Lucky Pen (Checked)" },
    qrm_bindery: { name: "Most of Faith Is Maintenance", region: "Rome", giver: "Sister Agnese", desc: "Agnese is rebinding an eighteenth-century breviary and has run out of linen thread No. 18.", reward: "Vigil Discipline, Sister Agnese's Pencil" },
    qrm_limoncello: { name: "Give Agnese My Love", region: "Rome", giver: "Father Kline", desc: "Kline sent his love to Rome. Agnese sent something back.", reward: "Kline, eventually" },
    qrm_magnet: { name: "Something That Isn't a Document", region: "Rome", giver: "Leah", desc: "Leah asked for a magnet. Anything with a picture on it.", reward: "A place on the fridge" },
    qrm_cappuccino: { name: "Today You Are a Person", region: "Rome", giver: "The cafe waiter", desc: "Espresso, standing, at the bar. Nothing with milk after eleven. The waiter is keeping score.", reward: "Espresso x5" },
    qrm_copyist: { name: "The Copyist", region: "Rome", giver: "Tomas", desc: "A seminarian making the state archive a third copy of a southern voyage log keeps reading sevens as ones.", reward: "Copyist's Loupe" },
    qrm_terrace: { name: "The Girls' Stars", region: "Rome", giver: "Sister Agnese", desc: "Agnese goes up to the roof over the cafe when her eyes are tired of close work.", reward: "Field Notes x2" },
    qlv_three_translations: { name: "Three Translations", region: "Levant", giver: "Rania Saad", desc: "Rania can give 'where the heavens are set down' three honest readings. You have to do the walking.", reward: "Rania's Dictionary" },
    qlv_cistern: { name: "The Cistern Stacks", region: "Levant", giver: "Rania Saad", desc: "Rania's card index went into the archive's dry cistern. Something down there has been eating the footnotes.", reward: "Linen Overshirt, Trauma Kit x2" },
    qlv_shepherd: { name: "The One That Comes Back", region: "Levant", giver: "The shepherd", desc: "He counts his sheep every evening. One is always missing.", reward: "Wool Socks" },
  });

  // ------------------------------------------------------------------------------------------------ enemies (Act IV, optional cistern)
  Object.assign(G.skills, {
    ow_too_literal: { name: "Too Literal", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 1.6, desc: "Word for word, and wrong." },
    ow_untranslatable: { name: "Untranslatable", mp: 0, target: "enemies", type: "debuff", buff: { wit: 0.7 }, turns: 3, status: { id: "doubt", chance: 0.3, turns: 2 }, desc: "There's no word for it. There's a word for that, too." },
    ow_footnote: { name: "Footnote", mp: 0, target: "self", type: "heal", stat: "wit", power: 2.5, desc: "See below." },
    ow_drip: { name: "Drip", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.2, desc: "Almost a voice. Water." },
  });
  const foe = (name, hp, atk, def, wit, spd, colors, skills, extra) =>
    Object.assign({ name, hp, atk, def, wit, spd, exp: Math.round(hp / 3), gold: Math.round(hp / 4), colors, size: 1, skills: skills || [] }, extra || {});
  Object.assign(G.enemies, {
    ow_false_friend: foe("False Friend", 135, 23, 9, 23, 16, ["#e0c890", "#6a5a8a", "#ffffff"], [{ id: "spread", chance: 0.25 }],
      { weak: ["fact"], drop: { item: "lev_cardamom", chance: 0.12 }, desc: "A word that looks like a word you know. In Greek, 'ne' means yes. Ask anyone who has nodded through a negotiation in Athens." }),
    ow_cistern_echo: foe("Cistern Echo", 120, 21, 8, 25, 22, ["#7fa8b8", "#2a3a4a", "#d8f0ff"], [{ id: "ow_drip", chance: 0.3 }],
      { weak: ["logic"], desc: "Everything you say comes back half a second late and slightly wrong. Like a bad interpreter. It's the water." }),
    ow_watermark: foe("Watermark", 145, 22, 10, 22, 12, ["#f0e8d0", "#9a8a6a", "#4a4030"], [{ id: "smear", chance: 0.3 }],
      { weak: ["evidence"], drop: { item: "field_notes", chance: 0.1 }, desc: "Hold it to the light and it says something else. Paper does that. It's not a message. It's the mill." }),
    ow_foxing: foe("Foxing", 150, 24, 11, 18, 9, ["#b07a4a", "#e8dcc0", "#5a3a20"], [{ id: "lunge", chance: 0.3 }],
      { weak: ["warmth"], resist: ["cold"], desc: "Brown spots on old paper. Damp gets in where nobody visits." }),
    ow_lost: foe("Lost in Translation", 400, 27, 11, 29, 17, ["#4a3a6a", "#e8dcc0", "#c9a227"],
      [{ id: "lev_lost", chance: 0.22 }, { id: "ow_too_literal", chance: 0.22 }, { id: "ow_untranslatable", chance: 0.15 }, { id: "ow_footnote", chance: 0.1 }],
      { size: 2, exp: 760, gold: 0, dp: 254, weak: ["fact"], resist: ["evidence"], desc: "Thirty-six years of corrections, all standing up at once and saying the other thing." }),
  });
  Object.assign(G.troops, {
    ow_t_friends: ["ow_false_friend", "ow_false_friend"],
    ow_t_echo: ["ow_cistern_echo", "ow_foxing"],
    ow_t_mark: ["ow_watermark", "ow_false_friend"],
    ow_t_damp: ["ow_foxing", "ow_watermark", "ow_cistern_echo"],
    ow_t_lost: { enemies: ["ow_lost"], bg: "dungeon" },
  });

  // =====================================================================================================================
  // ROME: the piazza (landing interlude, the magnet, the optics stall, the tailor, the merceria door, the pen's return)
  // =====================================================================================================================
  // Landing interlude: rome_city row 15 is the sidewalk every route off the road has to cross.
  stepLine("rome_city", 15, 1, 32, sc("ow_landing", [
    IF("!rome_arrived", [call("rome_arrive")]),
    ["set", "ow_landed"],
    ["music", "rome"],
    N("A scooter parked against a fourth-century wall. Someone has chained it to an iron ring that was put there for horses."),
    ["wait", 600],
    N("Your phone finds a network and buzzes with everything Arden said while you were over the Atlantic."),
    // T0: Arden's real time (the player's own clock); nothing here assumes which part of her day it is
    N("It's {homeTime} at home. You call anyway. You said you would."),
    ["sfx", "phone"],
    ["wait", 500],
    S("Leah|tired", "...Hi."),
    S("Orion", "I landed."),
    S("Leah|tired", "You landed. Good. Do you know what time it is here, Orion?"),
    S("Orion", "You said call when I get there. Actually call."),
    S("Leah|tired", "I did say that."),
    ["wait", 700],
    S("Leah", "...Magnet."),
    S("Orion", "I've been here four minutes."),
    S("Leah|happy", "So no. Go. Magnet."),
    N("She hangs up. Out in the piazza, a man is selling magnets from a folding table, as if somebody told him you were coming."),
    IF("!quest:qrm_magnet", [["quest", "qrm_magnet", "start", "Leah wants something that isn't a document. A magnet. She has been clear about this, across six time zones."]]),
  ]), "act==4&!ow_landed", [24]); // x24 is shared with the pen's return below (ow_row15_x24)

  addNpc("rome_city", npc("ow_seller", 11, 10, "ow_seller", "ow_seller"));
  addNpc("rome_city", npc("ow_optician", 21, 10, "ow_optician", "ow_optician", { cond: "hour>=9&hour<20" }));
  addNpc("rome_city", npc("ow_tailor", 10, 14, "ow_tailor", "ow_tailor", { cond: "hour>=9&hour<20" }));

  const magnetPick = (flag, label, lines) => [label, [["gold", -5], ...lines, ["set", flag], ["set", "ow_magnet_bought"], ["sfx", "item"], ["give", "ow_magnet", 1],
    IF("!quest:qrm_magnet", [["quest", "qrm_magnet", "start", "Leah asked for something that isn't a document."]]),
    ["quest", "qrm_magnet", "step", "A magnet, wrapped in a receipt. It goes on the fridge, if it survives the flight."]]];
  sc("ow_seller", [
    IF("ow_magnet_bought", [S("Souvenir Seller", "One magnet per customer. I'm joking. But everybody only needs one.")], [
      N("A folding table of magnets: the Colosseum, the Pope, a plate of pasta, the Colosseum again, slightly more crooked."),
      S("Souvenir Seller", "Three euro. Five dollars for you, because you're going to pay in dollars. I can tell from the shoes."),
      IF("gold>=5", [
        ["choice", "Which one?", [
          magnetPick("ow_magnet_colosseum", "The Colosseum", [
            S("Souvenir Seller", "Good choice. It's a little crooked. They're all a little crooked. It's the mold."),
            S("Orion", "The real one's a little crooked too."),
            S("Souvenir Seller", "So it's accurate. Write that on the review.")]),
          magnetPick("ow_magnet_pope", "The Pope", [
            S("Souvenir Seller", "Which Pope?"),
            S("Orion", "...The one you have."),
            S("Souvenir Seller", "That's the right answer. Most people want the one from the postcards. He's been sold out for years.")]),
          magnetPick("ow_magnet_pasta", "A plate of pasta", [
            S("Souvenir Seller", "Carbonara. Don't let anyone put cream in it. That's not on the magnet. That's just advice.")]),
          ["Not yet", [S("Souvenir Seller", "Take your time. The Colosseum's been here two thousand years. It'll wait. I won't, I close at six.")]],
        ]],
      ], [S("Souvenir Seller", "Five dollars. You have less than five dollars. In Rome. I'm worried about you.")]),
    ]),
  ]);

  sc("ow_optician", [
    N("A folding stall of lenses under glass, each one labelled in fountain pen."),
    S("Optician", "My grandfather ground lenses for the old observatory on the Campidoglio. In 1931 he ground one so well the director cried. He told the story every Sunday until 1988."),
    S("Optician", "I sell drops to tourists who look at the sun on purpose. I'm telling you that story too. Now it's two stories."),
    IF("party:elise", [S("Elise", "Is that a twenty-five millimetre?"), ["emote", "ow_optician", "heart"], S("Optician", "Sit down. This will take an hour."), S("Elise", "Good.")]),
    ["shop", "ow_optics"],
  ]);

  sc("ow_tailor", [
    N("A shop the width of an alley. The tailor stands in its doorway with a tape measure around his neck and takes your measurements by looking at you."),
    S("Tailor", "Wool, from Abruzzo. Linen, from Abruzzo. Everything good is from Abruzzo. I'm from Abruzzo."),
    S("Tailor", "I don't ask what you do. It's in the shoulders. I fix the shoulders."),
    IF("party:cal", [S("Cal", "You got anything with a lot of pockets?"), S("Tailor", "No."), S("Cal", "...Respect.")]),
    ["shop", "ow_sartoria"],
  ]);

  // Merceria Fiori: the shutter and the street door beside the pensione.
  addEvent("rome_city", lore("ow_merceria_shutter", 8, 14,
    "A shop shutter, rolled down and padlocked. Painted across it, faded to pink: MERCERIA FIORI, DAL 1951. Someone has added a sticker: CHIUSO. Someone else has added, in marker: PURTROPPO."));
  addEvent("rome_city", act(9, 14, sc("ow_merceria_door", [
    IF("quest:qrm_bindery|ow_met_matteo", [
      N("Six buzzers. The top one says FIORI in fountain pen. You ring it. A long pause, then the lock buzzes like it has been woken up."),
      ["sfx", "door"], ["warp", "ow_merceria"],
    ], [N("A street door. Six buzzers. The top one says FIORI in fountain pen. You don't know anyone named Fiori.")]),
  ])));

  // The pen comes back at the end of Act IV: on the sidewalk at the foot of the terrace stairs, the only way down.
  const penBack = sc("ow_pen_back", [
    ["set", "ow_pen_back"],
    N("Tucked into the cafe's menu board at the foot of the stairs: an envelope. Your name on it, in careful capitals."),
    IF("ow_pen_taken", [
      N("Inside, your pen. And a note in careful English."),
      ["wait", 400],
      N("\"Your pen. It is not lucky. I checked. It writes very well. —A.\""),
      ["give", "sy_lucky_pen_checked", 1],
      ["give", "ow_agnese_note", 1],
      ["quest", "qrm_pencil", "done", "Agnese sent the pen back with a note. She checked. It writes very well."],
    ], [
      N("Inside, a pencil. And a note in careful English."),
      ["wait", 400],
      N("\"Your pencil. It is a pencil. —A.\""),
      ["quest", "qrm_pencil", "done", "Agnese sent the pencil back with a note. It is a pencil."],
    ]),
  ]);
  // From the stairs' landing tile (24,14) the only ways on are (25,14) and (24,15); (24,15) is also on the landing line.
  addEvent("rome_city", step(25, 14, penBack, "act>=5&ow_pencil_seen&!ow_pen_back"));
  addEvent("rome_city", step(24, 15, sc("ow_row15_x24", [
    IF("act==4&!ow_landed", [call("ow_landing")]),
    IF("act>=5&ow_pencil_seen&!ow_pen_back", [call("ow_pen_back")]),
  ]), "!ow_landed|!ow_pen_back"));

  // ------------------------------------------------------------------------------------------------ the pensione bed (a day passes)
  addEvent("rome_pensione", act(1, 1, sc("ow_pens_bed", [
    N("Your room. The window looks straight into another window, where a man is ironing a shirt with enormous seriousness."),
    ["choice", "Take the room? ($70 a night, the Signora's rate)", [
      ["Not yet", []],
      ["Sleep", [IF("gold>=70", [
        ["gold", -70], ["sleep"],
        // T0: you wake at Rome's real hour
        IF("time:early,morning", [N("Morning. Church bells, three of them, none in agreement. Across the way, the man is ironing another shirt.")], [
          IF("time:afternoon,evening", [N("You wake at {time}. Church bells, three of them, none in agreement. Across the way, the man is ironing another shirt.")],
            [N("You wake at {time}. The street is quiet. Across the way a light is on, and the man is ironing another shirt.")]),
        ]),
      ], [N("The Signora would like seventy first. She was clear. She was clear about the government, too.")])]],
    ]],
  ])));

  // ------------------------------------------------------------------------------------------------ the cafe: L15
  // One waiter at a time: he's on the steps outside (abroad.js rome_waiter) until you first come in, then he's here.
  addNpc("rome_cafe", npc("ow_waiter", 7, 3, "man1", "ow_waiter", { dir: "left", cond: "ow_cafe_in" }));
  addEvent("rome_cafe", step(5, 5, sc("ow_cafe_enter", [["set", "ow_cafe_in"]]), "!ow_cafe_in"));
  // "Today" is a day snapshot: the espresso marks the day it was drunk (ow_capp_d<day>), and the check compares it with
  // S.day, so any sleep (the pensione bed, the Signora's inn, anywhere) makes it a new day.
  const CAPP_DAYS = 120;
  const cappMark = [], cappCheck = [["unset", "ow_capp_today"]];
  for (let d = 1; d <= CAPP_DAYS; d++) {
    cappMark.push(IF("day==" + d, [["set", "ow_capp_d" + d]]));
    cappCheck.push(IF("day==" + d + "&ow_capp_d" + d, [["set", "ow_capp_today"]]));
  }
  sc("ow_capp_mark", cappMark);
  sc("ow_capp_check", cappCheck);
  sc("ow_capp_right", [
    ["counter", "ow_capp", 1], call("ow_capp_mark"),
    N("He sets an espresso on the bar. You drink it standing, in two swallows, like the man next to you."),
    IF("count:ow_capp>=3", [
      ["wait", 600],
      ["emote", "ow_waiter", "!"],
      S("Waiter|happy", "Today you are a person."),
      N("He says it to the coffee machine, not to you."),
      ["give", "sy_espresso", 5],
      ["quest", "qrm_cappuccino", "done", "Espresso, standing, three days running. Today I am a person."],
    ], [IF("count:ow_capp>=2", [
      S("Waiter", "Standing. Good. Tomorrow, don't say 'please' so much. It sounds like an apology."),
      ["quest", "qrm_cappuccino", "step", "Two days right. Less 'please'. Apparently it sounds like an apology."],
    ], [
      ["emote", "ow_waiter", "..."],
      S("Waiter", "...Hm."),
      ["quest", "qrm_cappuccino", "step", "One espresso, standing. He said 'Hm.' I'm counting it."],
    ])]),
  ]);
  sc("ow_waiter", [
    call("ow_capp_check"),
    IF("questdone:qrm_cappuccino", [S("Waiter", "Espresso. Standing. I know. Sit down anywhere you like. You won't.")], [
      IF("ow_capp_today", [S("Waiter", "You had your coffee. One lesson a day. Come back tomorrow. Sleep first. You look like a man who slept on a plane.")], [
        IF("!quest:qrm_cappuccino", [["quest", "qrm_cappuccino", "start", "The waiter at the cafe has opinions about coffee. He is keeping score."]]),
        N("The waiter waits. He's very good at it."),
        ["choice", null, [
          ["A cappuccino, please.", [
            ["face", "ow_waiter", "down"],
            ["wait", 400],
            // T0: Rome's real hour. Before eleven a cappuccino is correct, and he finds something else to mind.
            IF("hour>=5&hour<11", [
              S("Waiter", "Cappuccino. Before eleven. Correct. Don't let it go to your head."),
              N("It's an excellent cappuccino. He watches you drink it sitting down, which is its own problem."),
            ], [
              IF("hour==16", [S("Waiter", "Cappuccino. At four in the afternoon. I will make it. I will not respect it.")],
                [S("Waiter", "Cappuccino. At this hour. I will make it. I will not respect it.")]),
              N("It's an excellent cappuccino. He watches you drink it the way you'd watch a man put ketchup on a steak."),
            ]),
            IF("party:nadia", [S("Nadia", "You know he's going to tell everyone."), S("Waiter", "I already have.")]),
          ]],
          ["Espresso. At the bar.", [call("ow_capp_right")]],
          ["A latte.", [
            S("Waiter", "Latte."),
            N("He brings you a glass of warm milk. That's what you ordered. He is not going to discuss it."),
          ]],
          ["Whatever you recommend.", [S("Waiter", "I recommend you decide. Then I recommend you mean it.")]],
        ]],
      ]),
    ]),
  ]);

  // ------------------------------------------------------------------------------------------------ the state archive: the copyist
  addNpc("rome_archive", npc("ow_tomas", 14, 7, "ow_tomas", "ow_tomas", { dir: "left" }));
  sc("ow_tomas", [
    IF("questdone:qrm_copyist", [S("Tomas", "I'm on page four again. Every seven has a little bar through it now. My director says it looks French. I've decided that's a compliment.")], [
      IF("!quest:qrm_copyist", [
        N("A young man in a black shirt is copying a ship's log in pencil, mouthing the numbers, losing the place, finding it."),
        S("Tomas|tired", "One, one, four. No. Seven? This man made his sevens like ones. Or his ones like sevens. I have been copying him for three weeks."),
        S("Tomas", "Tomas. Seminarian. The archive lets us copy for them. It's meant to teach patience. It's teaching me something else."),
        S("Tomas", "It's a southern voyage. Eighteenth century. The archive wants a third copy, in case the other two ever disagree."),
        ["quest", "qrm_copyist", "start", "Tomas is making a third copy of the southern voyage log for the state archive, and he can't tell the sevens from the ones."],
      ]),
      IF("rome_check_a", [
        ["choice", null, [
          ["Show him how you cross a seven", [
            N("You take his pencil and write a seven the way you write them on work orders: a short bar through the stem."),
            ["emote", "ow_tomas", "?"],
            S("Tomas", "That's allowed?"),
            S("Orion", "Anybody who's ever had a seven read as a one on a work order does it. I just watched one change places downstairs."),
            N("Tomas looks at your seven. Then at yesterday's page. Then back at yesterday's page, and he stays there."),
            ["emote", "ow_tomas", "!"],
            S("Tomas|surprised", "Here. Yesterday. I wrote one-one-four. It's seven-one-four. He didn't make it like a one. I read it like a one."),
            ["wait", 600],
            S("Tomas|tired", "I have to redo it."),
            S("Orion", "Yes."),
            ["wait", 500],
            S("Tomas", "...Thank you. I think."),
            ["wait", 600],
            N("A hundred years from now somebody will lay his copy beside the other two, the way you did downstairs. Now it will agree."),
            N("He hands you a loupe in a felt bag."),
            S("Tomas", "Take it. I've been looking through it at the wrong thing for three weeks. I'm going to use a ruler and some humility."),
            ["give", "sy_loupe", 1],
            ["quest", "qrm_copyist", "done", "Tomas found his own error in yesterday's page. He's redoing it. He thanked me, he thinks."],
          ]],
          ["Leave him to it", [S("Tomas", "Yes. Patience. That's the lesson. Apparently.")]],
        ]],
      ], [
        S("Orion", "(Something about his sevens nags at you. The second copy is downstairs, in the stacks. Maybe after that.)"),
      ]),
    ]),
  ]);

  // =====================================================================================================================
  // ROME: the old church. L14 at the reading table; the low door to the bindery.
  // =====================================================================================================================
  // Row 3 is the only way up to Agnese's reading table and the workroom door.
  stepLine("rome_sacristy", 3, 1, 14, sc("ow_pencil", [
    ["set", "ow_pencil_seen"],
    N("Sister Agnese is writing in a ledger at the reading table. As you come up, she holds out her hand without looking up."),
    ["wait", 500],
    S("Agnese", "Pencil."),
    ["emote", "player", "?"],
    S("Orion", "Sorry?"),
    S("Agnese", "No pens near the books. Pencil."),
    IF("has:sy_lucky_pen", [
      N("You hand over the Lucky Pen. She drops it into a drawer without looking at it either, and gives you a pencil. It's a very good pencil."),
      ["take", "sy_lucky_pen", 1], ["set", "ow_pen_taken"],
      S("Orion", "That pen's lucky."),
      S("Agnese", "Then it will be lucky in the drawer."),
    ], [
      IF("questdone:qdc_quiet_room", [
        N("The only thing in your pocket is the pencil Doug lent you in Washington, which you never gave back. She takes it, looks at it, and gives you a different pencil."),
      ], [
        N("The only thing in your pocket is a golf pencil from the reading room in Washington, which you are fairly sure counts as theft. She takes it, looks at it, and gives you a different pencil."),
      ]),
      ["set", "ow_doug_pencil"],
      S("Agnese", "Yours was a pencil. This is also a pencil. Now we are both sure."),
      S("Agnese", "If you are carrying a pen anywhere else, I will find it."),
    ]),
    ["emote", "rome_agnese", "..."],
    S("Agnese", "My workroom is behind me. If you're staying, stay in there. It's warmer, and nobody brings pens."),
    N("She goes back to her ledger. The interview, apparently, is over."),
    ["quest", "qrm_pencil", "start", "Sister Agnese confiscated my pen at the reading table and gave me a pencil. It's a good pencil."],
  ]), "act==4&!ow_pencil_seen");

  // Agnese exists in one place at a time: at the reading table (abroad.js rome_agnese, cond !ow_agnese_wr) until she
  // takes you through this door; after that she works in the workroom (or is up on the roof, ow_roof).
  addEvent("rome_sacristy", act(10, 0, sc("ow_bindery_door", [
    IF("ow_bindery_seen", [], [
      N("A low door behind the reading table. On a card, in pencil: LABORATORIO. Underneath, smaller: NO PENS."),
      ["set", "ow_bindery_seen"],
    ]),
    IF("!ow_agnese_wr", [
      ["face", "rome_agnese", "right"],
      S("Agnese", "Not without me. Nothing in there is insured."),
      ["move", "rome_agnese", "RRU"],
      N("She takes the ledger, the pencil and her glasses and goes in ahead of you."),
      ["set", "ow_agnese_wr"],
    ]),
    ["sfx", "door"], ["warp", "ow_bindery"],
  ])));

  // =====================================================================================================================
  // ow_bindery: Agnese's workroom (14x10). The thread, the four signatures, Vigil.
  // =====================================================================================================================
  G.maps.ow_bindery = {
    name: "The Workroom", music: "old",
    tiles: [
      "--------------",
      "-kkkk_kkkk_kk-",
      "-p___________-",
      "-_KKKK__n__j_-",
      "-____________-",
      "-____________-",
      "-jj____rrr__u-",
      "-jj____rrr__n-",
      "-p_____rrr___-",
      "------D-------",
    ],
    entry: [6, 8], markers: {},
    npcs: [npc("ow_agnese", 3, 4, "agnese", "ow_agnese", { dir: "up", cond: "ow_agnese_wr&!ow_roof" })],
    events: [
      lore("ow_bind_breviary", 4, 3, [
        N("The breviary, open to its cords. The size of a hand. Someone in Umbria read it every morning for forty years; you can see where the thumb went."),
        IF("!questdone:qrm_bindery", [N("Four signatures are still loose, stacked and weighted with a smooth river stone.")], [N("All the signatures are sewn. The spine has been pasted and is drying under a weight labelled DO NOT.")]),
      ]),
      lore("ow_bind_drawer", 2, 3, [
        N("A drawer under the table, half open. Confiscated pens, sorted by decade. The oldest is a fountain pen from the 1960s with a bishop's crest on it."),
        IF("ow_pen_taken&!ow_pen_back", [N("Yours is on top. It looks lucky. It looks like a pen.")]),
      ]),
      lore("ow_bind_press", 8, 3, "A standing press, iron and walnut, older than the building's electricity. A label in three hands: DON'T. NON TOCCARE. REALLY."),
      lore("ow_bind_frame", 11, 3, "A sewing frame: four cords stretched top to bottom like a small harp. It's waiting for the next one."),
      lore("ow_bind_shelf", 4, 1, "Damaged books waiting their turn, each with a slip of paper in it: WATER, 1966. MICE. A CHILD, WITH CRAYON, 1988 (LEAVE THE CRAYON)."),
      lore("ow_bind_shelf2", 9, 1, "Rolls of bookcloth, cards of thread, a jar of wheat paste with a date on the lid, and one tin of biscuits nobody is allowed to open."),
      lore("ow_bind_sink", 12, 6, "A deep stone sink. Above it, a saint's card tucked into the mirror frame, and under that a Post-it: DESCALE KETTLE."),
      lore("ow_bind_table", 1, 6, [N("A small table with a kettle, two cups, and a radio tuned to a station that plays only choral music and the shipping forecast."), ["save"]]),
    ],
    warps: [{ x: 6, y: 9, to: "rome_sacristy", x2: 10, y2: 1 }],
  };

  // In the workroom she also answers for the collection (the main beat), since this is where she is now.
  sc("ow_agnese", [
    IF("act==4&ow_pencil_seen&!ow_pen_taken&has:sy_lucky_pen", [call("ow_pen_catch")]),
    IF("act==4&!has:rome_sailor_account", [
      ["choice", null, [
        ["About the private collection", [call("rome_agnese")]],
        ["About the book on the table", [call("ow_agnese_work")]],
      ]],
    ], [call("ow_agnese_work")]),
  ]);
  sc("ow_agnese_work", [
    IF("!quest:qrm_bindery", [call("ow_bind_start")], [
      IF("questdone:qrm_bindery", [call("ow_agnese_after")], [
        IF("has:ow_thread", [call("ow_bind_sew")], [
          S("Agnese", "Fiori. Next to the pensione. Ring the top bell, then wait. He moves slowly on principle."),
          call("ow_limon_check"),
        ]),
      ]),
    ]),
  ]);

  sc("ow_pen_catch", [
    ["face", "ow_agnese", "down"],
    S("Agnese", "That's a pen."),
    S("Orion", "It's in my bag."),
    S("Agnese", "I can hear it."),
    N("You hand over the Lucky Pen. It goes in the drawer with the others."),
    ["take", "sy_lucky_pen", 1], ["set", "ow_pen_taken"], ["unset", "ow_doug_pencil"],
    ["face", "ow_agnese", "up"],
  ]);

  sc("ow_bind_start", [
    N("Agnese's workroom: a long table, a standing press, and a breviary with its spine opened down to the cords, like a patient on a table."),
    ["emote", "ow_agnese", "..."],
    S("Agnese", "Don't touch the press. Don't touch the book. You may touch the stool."),
    ["face", "ow_agnese", "down"],
    S("Agnese", "Seventeen-sixty-something. A priest in Umbria read it every morning for forty years, and then it went in a cellar for two hundred. The cellar was not as devout."),
    S("Orion", "Can it be fixed?"),
    S("Agnese", "It can be sewn. Fixed is a word for cars. I have four signatures left. And no thread."),
    S("Agnese", "Linen, number eighteen. Merceria Fiori sold it for sixty years, next to the pensione. Closed in 2019."),
    S("Agnese", "The grandson still has the stock upstairs. He doesn't answer the phone. He answers the door."),
    IF("party:nadia", [S("Nadia", "You want us to go knock on a stranger's door for thread."), S("Agnese", "You want to read my books. This is how Rome works.")]),
    ["face", "ow_agnese", "up"],
    ["quest", "qrm_bindery", "start", "Agnese has four signatures left to sew on a 1760s breviary and no linen thread No. 18. Merceria Fiori closed in 2019. The grandson has the stock."],
  ]);

  // The quiet beat. Three waits, no music cue, no jokes after it in the same script.
  sc("ow_bind_sew", [
    ["take", "ow_thread", 1],
    ["face", "ow_agnese", "down"],
    S("Agnese", "Number eighteen."),
    N("She holds a spool up to the window light for a long moment, like a jeweller with a stone."),
    S("Agnese|happy", "Fiori. Nobody else waxes it like this. Sit."),
    N("She points at the stool with her chin. You sit."),
    ["face", "ow_agnese", "up"],
    N("She threads the needle at arm's length, then closer, then at arm's length again, and it goes through."),
    ["wait", 900],
    N("In through the fold. Out. Around the cord. Back. It makes a small sound, like someone turning a page in the next room."),
    ["wait", 900],
    S("Orion", "How long have you done this?"),
    S("Agnese", "Thirty-eight years."),
    S("Agnese", "Ten of them, in my thirties, I didn't believe anything at all."),
    ["wait", 900],
    S("Agnese", "I kept coming to work. The books didn't know."),
    S("Agnese", "Then one day I knew again. I don't know which day. I wasn't paying attention. I was sewing."),
    N("She ties off the signature and starts the next one. The window goes from white to gold to gray while she works, and neither of you says anything about it."),
    ["face", "ow_agnese", "down"],
    S("Agnese", "Most of faith is maintenance. One signature at a time. You can stay for that part, if you like. Most people only come for the other part."),
    ["quiet", true],
    ...vigilAll,
    N("She takes a pencil from her sleeve, sharpened with a knife, very well, and puts it in your shirt pocket."),
    ["give", "sy_agnese_pencil", 1],
    S("Agnese", "For your notes. A pencil. You know why."),
    ["quiet", false],
    ["face", "ow_agnese", "up"],
    ["quest", "qrm_bindery", "done", "Four signatures. Agnese sewed and I sat. She called it maintenance."],
  ]);

  sc("ow_agnese_after", [
    IF("!quest:qrm_terrace", [
      ["face", "ow_agnese", "down"],
      S("Agnese", "My eyes are finished with close work for today. At night I go up to the roof over the cafe. The Signora at the pensione pretends not to know."),
      S("Agnese", "Come up, if you like. Bring nothing. We look up, and then we go to bed."),
      ["face", "ow_agnese", "up"],
      ["set", "ow_roof"],
      ["quest", "qrm_terrace", "start", "Agnese goes up to the roof over the cafe at night. She said to come up. Bring nothing."],
    ], [
      IF("questdone:qrm_terrace", [S("Agnese", "The breviary goes back to Umbria in the spring. The priest who reads it now is twenty-nine. He texts. I've asked him not to text near it.")],
        [S("Agnese", "The roof. Tonight. If my sister calls, I'm not there.")]),
    ]),
    call("ow_limon_check"),
  ]);

  // Kline's "give Agnese my love" (arden.js, Act IV). P2 runs ["quest","qrm_limoncello","done"] in Act V.
  sc("ow_limon_check", [
    IF("has:kline_letter&!quest:qrm_limoncello", [
      ["choice", null, [
        ["Father Kline sends his love.", [
          ["face", "ow_agnese", "down"],
          S("Agnese", "Does he."),
          ["wait", 600],
          S("Agnese", "Tell Thomas I don't want it."),
          ["move", "ow_agnese", "RRRRRRRRDD"],
          ["face", "ow_agnese", "right"],
          N("She opens the cupboard under the sink, moves a bottle of bleach, and comes out with a bottle of limoncello the yellow of a highlighter."),
          ["move", "ow_agnese", "UULLLLLLLL"],
          ["face", "ow_agnese", "down"],
          S("Agnese", "He hates this. Give it to him."),
          ["wait", 500],
          S("Agnese", "Perugia, 1976. A summer language school. He was terrible at Italian and very good at listening. Tell him only the first part."),
          ["give", "ow_limoncello", 1],
          IF("party:cal", [S("Cal", "Is that... a sign of affection?"), S("Agnese", "It's limoncello.")]),
          ["face", "ow_agnese", "up"],
          ["quest", "qrm_limoncello", "start", "Kline sent his love to Rome. Agnese doesn't want it. She sent back a bottle of limoncello, which he hates. That's the message."],
        ]],
        ["(Not now.)", []],
      ]],
    ]),
  ]);

  // =====================================================================================================================
  // ow_merceria: Matteo's flat above the shop (10x8)
  // =====================================================================================================================
  G.maps.ow_merceria = {
    name: "Fiori, Third Floor", music: "rome",
    tiles: [
      "----------",
      "-kkkkpquo-",
      "-________-",
      "-n_rrr_jj-",
      "-__rrr_jj-",
      "-hh_____n-",
      "-v______p-",
      "----D-----",
    ],
    entry: [4, 6], markers: {},
    npcs: [npc("ow_matteo", 4, 2, "ow_matteo", "ow_matteo")], // 4,2 keeps the corridor to the kitchen (x6) open
    events: [
      lore("ow_mer_machine", 1, 3, [N("A sewing machine under a crocheted cover, with a bowl of keys on top of it."), S("Matteo", "She never used it. She said a machine doesn't listen to the cloth. She used it as a table for forty years.")]),
      lore("ow_mer_tv", 1, 6, "The TV is on with the sound off: a cooking show. A man is not making carbonara correctly, and Matteo has been watching him do it for twenty minutes."),
      lore("ow_mer_photo", 8, 5, "On the dresser, a photograph: a woman behind a shop counter in 1971, holding up a spool of thread like she has just won it."),
      lore("ow_mer_boxes", 2, 1, "Boxes of thread stacked to the ceiling, labelled in a hand that pressed hard enough to dent the cardboard. COTONE. SETA. LINO 18 — NON VENDERE AI TURISTI."),
      lore("ow_mer_kitchen", 8, 1, "A moka pot on the stove, a cold one. A calendar from 2019 that nobody has turned."),
    ],
    warps: [{ x: 4, y: 7, to: "rome_city", x2: 9, y2: 15 }],
  };

  sc("ow_matteo", [
    ["set", "ow_met_matteo"],
    IF("ow_thread_got", [S("Matteo", "Tell her the spools were from the bottom drawer. Nonna kept the good ones at the bottom so nobody would find them. Including me.")], [
      IF("quest:qrm_bindery", [
        N("A flat over a closed shop. Boxes of thread up to the ceiling. A young man in a hoodie with the sound off on everything."),
        S("Matteo", "You're from the nun."),
        S("Orion", "Sister Agnese. She needs linen thread. Number eighteen."),
        S("Matteo", "Everybody needs number eighteen. Nobody makes it like this any more. Nonna said so for thirty years. Then it was true."),
        ["move", "ow_matteo", "LL"],
        ["face", "ow_matteo", "up"],
        ["wait", 500],
        ["emote", "ow_matteo", "..."],
        ["face", "ow_matteo", "down"],
        S("Matteo", "Nonna said only to sell it to people who sew by hand. Do you sew by hand?"),
        S("Orion", "She does."),
        ["wait", 400],
        S("Matteo", "Then yes."),
        N("He kneels at the shelves, opens the bottom drawer, and takes out three spools. He wraps them in a page of yesterday's newspaper."),
        ["move", "ow_matteo", "RR"],
        S("Orion", "How much?"),
        S("Matteo", "Nonna wrote the prices in lire. I'd have to do math. Take them."),
        ["give", "ow_thread", 1], ["set", "ow_thread_got"],
        IF("party:elise", [S("Elise", "We could do the conversion. It's a fixed rate."), S("Matteo", "Please don't.")]),
        ["quest", "qrm_bindery", "step", "Matteo had the thread. His grandmother's rule: only for people who sew by hand. Agnese qualifies."],
      ], [S("Matteo", "The shop's closed. Since 2019. I'm not the shop. I'm just upstairs from it.")]),
    ]),
  ]);

  // =====================================================================================================================
  // ROME: the roof terrace. Vega and Altair only; the stars minigame's sets are Pegasus, Cassiopeia, Big Dipper, Cygnus, Lyra, Scorpius.
  // =====================================================================================================================
  addNpc("rome_terrace", npc("ow_agnese_t", 13, 6, "agnese", "ow_terrace", { dir: "up", cond: "ow_roof" }));
  sc("ow_terrace", [
    // T0: Rome's real sky. After dark she points at the sky; in daylight she has the 1962 chart open on the rail instead.
    IF("night", [
      ["music", "night"],
      N("Agnese is at the rail with her sleeves pushed up and her glasses off. Without them she looks younger, and much less sure where you are."),
      ["face", "ow_agnese_t", "left"],
      S("Agnese", "The engineer. Stand there. No, there. The lamp gets in your eyes."),
      ["face", "ow_agnese_t", "up"],
      N("She points without lifting her arm very far."),
      S("Agnese", "That bright one is Vega. Lower, and to the left, Altair. Between them there should be a river, if Rome would turn its lights off. Rome won't."),
    ], [
      N("Agnese is at the rail with her sleeves pushed up and a star chart weighted open with two coffee cups. It's broad day."),
      ["face", "ow_agnese_t", "left"],
      S("Agnese", "The engineer. You came in daylight. Then we do it on paper. Stand there, where the shadow is."),
      ["face", "ow_agnese_t", "up"],
      N("She puts a finger on the chart without looking at it."),
      S("Agnese", "This one is Vega. Lower, and to the left, Altair. Between them there's a river. On paper Rome can't turn its lights on."),
    ]),
    IF("party:elise", [S("Elise", "Alpha Lyrae. Twenty-five light-years."), S("Agnese|happy", "Yes. Very good. She's still a girl, though.")]),
    S("Agnese", "I have a star chart from 1962. My sister and I used it on the roof in Genoa. Find what you can. I'll check."),
    ["minigame", "stars", ["Lyra", "Aquila", "Cygnus"]],
    IF("last>=3", [N("She checks."), S("Agnese|happy", "All three. Like my sister. She was always faster.")], [N("She checks. She doesn't say how you did. She looks pleased anyway.")]),
    ["wait", 600],
    S("Agnese", "My sister and I called them the girls who couldn't cross the river. It's a story. I liked it better than the catalogue."),
    S("Agnese", "In the real story one of them is a boy. We were eight and ten. We fixed it."),
    ["wait", 800],
    S("Orion", "Where's your sister now?"),
    S("Agnese", "Genoa. She calls on Sundays to tell me I'm too thin and the Church is too slow. She's right about one of them."),
    ["wait", 700],
    IF("night", [S("Agnese", "Goodnight, engineer. Mind the third step. It has been loose since two Popes ago.")],
      [S("Agnese", "Go on, engineer. Mind the third step. It has been loose since two Popes ago.")]),
    ["face", "ow_agnese_t", "down"],
    ["move", "ow_agnese_t", "DLLLL"],
    ["move", "ow_agnese_t", "D"],
    ["unset", "ow_roof"],
    ["wait", 600],
    N("On the rail where she stood, two pocket notebooks with a rubber band around them. You'd have to run to give them back. She'd only say keep them."),
    ["quiet", true], ["give", "field_notes", 2], ["quiet", false],
    ["quest", "qrm_terrace", "done", "Vega and Altair from a Roman roof, and Agnese's sister's name for them. It's a story."],
  ]);

  // =====================================================================================================================
  // THE LEVANT: Rania, three translations, the shepherd
  // =====================================================================================================================
  addNpc("lev_site", npc("ow_rania", 9, 4, "ow_rania", "ow_rania"));
  sc("ow_rania", [
    IF("questdone:qlv_cistern", [S("Rania", "My index is drying on the guesthouse roof, card by card, under stones. Every word my students got wrong. They were very good mistakes. Most of them.")], [
      IF("quest:qlv_cistern", [IF("has:ow_card_index", [call("ow_rania_index")], [S("Rania", "The hatch is at the east end of the archive, past the caravan ledgers. Take a light. Take two. Mr. Haddad took one in 1990 and came back with none.")])], [
        IF("questdone:qlv_three_translations", [call("ow_rania_cistern")], [
          IF("quest:qlv_three_translations", [
            IF("count:ow_tr>=3", [call("ow_rania_three")], [S("Rania", "Three readings. A lexicon, a colleague, a grammar. I'm retired, not lenient.")]),
          ], [
            IF("has:lev_older_account", [call("ow_rania_start")], [
              N("A woman in her seventies with reading glasses on a cord and a pencil in her hair, outside the archive."),
              S("Rania", "Rania Saad. I taught for thirty-six years and now I translate for the archive, which is the same job with better behaved students."),
              S("Rania", "Bring me a phrase you can't sleep on and I'll give you three honest translations. That's my rate."),
              S("Rania", "Come back after four, if you can. Before four the archive is an oven, and Mr. Haddad is asleep in it."),
            ]),
          ]),
        ]),
      ]),
    ]),
  ]);
  sc("ow_rania_start", [
    S("Rania", "You found the account. I can see it on you. People come out of that room holding one sentence like it's hot."),
    S("Rania", "Your phrase. 'Where the heavens are set down.' I can give you three honest translations."),
    S("Rania", "But you'll do the walking. The lexicon, west side of the archive, the volume with a brick standing in for its brother. My old colleague, Mr. Haddad, who lives in the archive as far as anyone can tell. And the old grammar nobody has opened since 1962."),
    IF("party:nadia", [S("Nadia", "Three sources."), S("Rania|happy", "You've done this before.")]),
    ["quest", "qlv_three_translations", "start", "Rania can give the phrase three honest readings. A lexicon, a colleague, an old grammar. I do the walking."],
  ]);
  sc("ow_rania_three", [
    ["music", "old"],
    S("Rania", "Well?"),
    S("Orion", "The lexicon says 'set down'. Like a load."),
    S("Orion", "Mr. Haddad says 'lowered to rest'. Like a child, when your arms are done."),
    S("Orion", "The grammar says 'made to touch the ground'."),
    ["wait", 600],
    S("Rania", "All three are right. None of them is the answer. That's translation."),
    ["wait", 500],
    S("Rania", "People want a phrase to be a door. Mostly it's a phrase. Somebody said it once, tired, a long way from home."),
    S("Rania", "Here. My dictionary. I've written in all the margins. Don't read the margins in public."),
    ["give", "sy_dictionary", 1],
    ["give", "ow_three_readings", 1],
    ["quest", "qlv_three_translations", "done", "Set down. Lowered to rest. Made to touch the ground. All three right. None of them the answer."],
  ]);
  sc("ow_rania_cistern", [
    S("Rania", "You did the walking. Can I ask you to do some more?"),
    S("Rania", "Under the east end of the archive there's a cistern. Dry for three hundred years. The archive keeps its overflow down there."),
    S("Rania", "My card index is down there. Thirty-six years of every word my students got wrong, and why. I gave it to the archive when I retired. The archive gave it to the cistern."),
    S("Rania", "Something down there has been eating the footnotes. Mr. Haddad says it's damp. Mr. Haddad says everything is damp."),
    ["choice", null, [
      ["I'll get it.", [S("Rania|happy", "Good. I've told them to unbolt it. They'll unbolt it because I'm old and I asked twice."),
        ["quest", "qlv_cistern", "start", "Rania's card index went into the archive's dry cistern. The hatch is at the east end. Something down there eats footnotes."]]],
      ["Not today.", [S("Rania", "Then not today. It's been down there four years. It's patient. It was a teacher's.")]],
    ]],
  ]);
  sc("ow_rania_index", [
    ["take", "ow_card_index", 1],
    N("She opens the first drawer, reads the first card, then the second, and laughs at the third."),
    S("Rania|happy", "'Sun' for 'son'. Hasan, 1994. He's a judge now. I sent him this card when he was appointed."),
    ["wait", 600],
    S("Rania", "Thank you. Thirty-six years don't weigh much, do they. I always thought they'd weigh more."),
    ["quiet", true], ["give", "sy_linen_overshirt", 1], ["give", "trauma_kit", 2], ["quiet", false],
    ["quest", "qlv_cistern", "done", "Rania's card index is back with Rania. 'Sun' for 'son', Hasan, 1994. He's a judge now."],
  ]);

  // The three readings, in lev_archive.
  addNpc("lev_archive", npc("ow_haddad", 13, 3, "ow_haddad", "ow_haddad", { dir: "down" }));
  const trStep = (flag, msg) => [["set", flag], ["counter", "ow_tr", 1],
    IF("count:ow_tr>=3", [["quest", "qlv_three_translations", "step", "Three readings. Back to Rania."]], [["quest", "qlv_three_translations", "step", msg]])];
  sc("ow_haddad", [
    IF("quest:qlv_three_translations&!ow_tr_colleague", [
      N("An old man at a shelf with a magnifier and a sandwich, both in use."),
      S("Mr. Haddad", "Rania sent you. She sends everyone. I'm the colleague. I've been the colleague since before the lights were electric."),
      S("Orion", "'Where the heavens are set down.'"),
      ["wait", 500],
      S("Mr. Haddad", "Set down. Like a child you've been carrying, when your arms are done. Lowered to rest. Same verb. It depends who is carrying."),
      ...trStep("ow_tr_colleague", "Mr. Haddad: 'lowered to rest'. Like a child when your arms are done."),
    ], [S("Mr. Haddad", "Damp. Everything down here is damp. Rania says I say that about everything. Rania is also damp."), S("Mr. Haddad", "Up in the street it's forty degrees and the paper curls. Down here it's damp and the paper sulks. I prefer the sulking.")]),
  ]);
  addEvent("lev_archive", lore("ow_tr_lex", 9, 4, [
    IF("quest:qlv_three_translations&!ow_tr_lexicon", [
      N("The lexicon: four volumes, the third one missing and replaced by a brick so the others don't fall over."),
      N("Under the root: to put down, to set. Of a load. Of a tent. Of a sentence, once you've finished saying it."),
      ...trStep("ow_tr_lexicon", "The lexicon: 'set down'. Like a load, or a tent."),
    ], [N("A lexicon in four volumes, one of them a brick. The brick is in better shape.")]),
  ]));
  addEvent("lev_archive", lore("ow_tr_gram", 16, 14, [
    IF("quest:qlv_three_translations&!ow_tr_grammar", [
      N("An old grammar, spine taped twice, last borrowed in 1962. The verb again, in its other form: causative."),
      N("Not 'set down'. 'Made to touch the ground'. The form wants someone doing the making. The sentence doesn't say who. Grammars are like that."),
      ...trStep("ow_tr_grammar", "The old grammar: 'made to touch the ground'. Causative. Grammar, not evidence."),
    ], [N("An old grammar with a borrowing card. The last name on it is from 1962. The one before that is from 1931.")]),
  ]));

  // The cistern hatch, east end of the archive.
  addEvent("lev_archive", act(24, 15, sc("ow_hatch", [
    IF("quest:qlv_cistern", [
      N("An iron hatch in the floor, unbolted now. Stone steps go down into air that's ten degrees cooler and smells like a church basement."),
      ["sfx", "door"], ["warp", "ow_cistern"],
    ], [N("An iron hatch in the floor, bolted. A sign in three languages says STAFF. One of the languages has added PLEASE.")]),
  ])));

  // The shepherd (abroad.js lev_shepherd keeps his own line; the flock is beside him).
  addEvent("lev_site", act(16, 12, sc("ow_flock", [
    // T0: he counts in the real evening; she's back by the real morning. Waiting means coming back when it's light.
    IF("questdone:qlv_shepherd", [N("The flock along the south wall. Forty-two. You've counted them before you decide to.")], [IF("t0_flock_wait", [
      IF("time:early,morning,afternoon", [call("t0_flock_back")],
        [S("Shepherd", "Not yet. She comes back by morning. It isn't morning."), N("He offers you the warm end of the wall. It's warm until about ten.")]),
    ], [IF("time:early,morning,afternoon", [
      // in daylight she's already back: the morning count, and the story of the evening one
      N("The shepherd is counting his sheep along the south wall, touching the air over each one, lips moving."),
      ["face", "lev_shepherd", "right"],
      S("Shepherd", "...forty, forty-one, forty-two."),
      S("Shepherd", "Forty-two. Every morning, forty-two. Every evening, forty-one."),
      S("Orion", "One goes missing?"),
      S("Shepherd", "She isn't lost. She has somewhere to be. She comes back by morning. Always the same one."),
      ["quest", "qlv_shepherd", "start", "The shepherd's flock is one short every evening. The same one. She comes back by morning."],
      call("t0_flock_back"),
    ], [
      N("The shepherd is counting his sheep along the south wall, touching the air over each one, lips moving."),
      ["face", "lev_shepherd", "right"],
      S("Shepherd", "...thirty-nine, forty, forty-one."),
      ["emote", "lev_shepherd", "..."],
      S("Shepherd", "Forty-one. Every evening, forty-one. I have forty-two."),
      S("Orion", "Do you want help looking?"),
      S("Shepherd", "You can look. She isn't lost. She has somewhere to be. She comes back by morning."),
      S("Shepherd", "Always the same one. Brown face. One ear that doesn't agree with the other."),
      ["quest", "qlv_shepherd", "start", "The shepherd's flock is one short every evening. The same one. She comes back by morning."],
      ["choice", null, [
        ["Look anyway", [N("You look. Behind the rocks, along the wall, under the minibus. A cat, two boys, a great many stones. No sheep."), S("Shepherd", "Mm. Thank you. Everybody looks. It's polite.")]],
        ["Wait for morning", [S("Shepherd", "Good. Sit. The wall is warm until about ten.")]],
      ]],
      ["set", "t0_flock_wait"],
      ["quest", "qlv_shepherd", "step", "She comes back by morning, he says. Morning, then."],
    ])])]),
  ])));
  sc("t0_flock_back", [
      IF("t0_flock_wait", [N("The shepherd is at the south wall, counting."), S("Shepherd", "Forty-two.")]),
      N("One of them stands a little apart, brown-faced, one ear disagreeing, looking like she has been nowhere at all."),
      S("Orion", "Where does she go?"),
      S("Shepherd", "South, as far as the wall. Then back."),
      S("Shepherd", "I've never followed her. That's her business."),
      ["wait", 800],
      S("Shepherd", "I count anyway. That's not for the sheep."),
      N("He gives you a pair of socks, thick, the color of the flock."),
      ["quiet", true], ["give", "sy_wool_socks", 1], ["quiet", false],
      ["quest", "qlv_shepherd", "done", "Forty-two by morning. He counts anyway. That's not for the sheep."],
  ]);

  // =====================================================================================================================
  // ow_cistern: the cistern stacks under the eastern archive (36x30). Optional dungeon, boss Lost in Translation.
  // =====================================================================================================================
  G.maps.ow_cistern = {
    name: "The Cistern Stacks", music: "dungeon",
    tiles: [
      "------------------------------------",
      "-Xttkktkk--tttttttttiittt--kkkksskk-",
      "-tttttttt--ttttttttttttttttsssssssE-",
      "-tttttttttttt-tt-tt-tt-tt--ssssssss-",
      "-tttttttt--tttttttttttttt--sskkskks-",
      "-tttttttt--tttttt~~tttttt--ssssssss-",
      "-kttttttk--tt-tt-~~-tt-tt--ttssssss-",
      "----t------tttttt~~tttttt-----t-----",
      "----t------tttttttttttttt-----t-----",
      "-ttttttttt-tt-tt-tt-tt-tt-ttttttttt-",
      "-tkkkkkktt-tttiittttttttt-ttttt~~~~-",
      "-ttttttttt-tttttttttttttt-ttttt~~~~-",
      "-ttttttttt-------t--------~~~~ttttt-",
      "-ttkkkkkkt-------t--------~~~~ttttt-",
      "-ttttttttt--kkttttttttkk--iiiittttt-",
      "-ttttttttt--tttttttttttt--ttttttitt-",
      "-tkkkkkktt--~~~~~__~~~~~--tt~~~~ttt-",
      "-ttttttttt--~~~~~__~~~~~--tt~~~~ttt-",
      "-ttttttttttttttttttttttt--ttttttttE-",
      "-ttkkkkkkt--tttttttttttt--tttttttkk-",
      "-Etttttttt--PttttttttttP-------t----",
      "-----t---------t---------------t----",
      "-----t---------t------------kkttkk--",
      "-ttt-ttt-ttt-ttt-ttt-ttt---tttKKttt-",
      "-tttttttttttttttttttttttt--tttttttt-",
      "-tttttttt~~~ttttttttttttttttttttttt-",
      "-tttttttttttttttttttttttt--tttttttt-",
      "-Ekk-ttt-ttt-ttt-ttt-ttt---tPPttPPt-",
      "---------------------------tttttttX-",
      "------------------------------------",
    ],
    entry: [2, 2], markers: {},
    encounters: { rate: 0.08, troops: ["ow_t_friends", "ow_t_echo", "ow_t_mark", "ow_t_damp"], tiles: "tsi_" },
    npcs: [],
    events: [
      step(3, 2, sc("ow_cis_in", [
        ["set", "ow_cis_in"],
        N("Rows of columns going off into the dark, holding up the archive."),
        N("Along the walls, archive overflow in boxes, labelled in four alphabets. One box just says MISC, in all four."),
        IF("party:cal", [S("Cal", "Now this. This is a basement.")]),
      ]), "!ow_cis_in"),
      lore("ow_cis_boxes", 5, 1, "Boxes of overflow: tax rolls, a crate of rubber stamps, a typewriter with no ribbon, and a folder labelled IMPORTANT that turns out to be menus."),
      lore("ow_cis_pool", 17, 5, "A square pool in the floor of the hall, still holding a hand's depth of water nobody can account for. Coins on the bottom. People will throw coins into anything."),
      lore("ow_cis_cell", 29, 4, "A dry cell with sand on the floor and a wooden rack of ledgers. Someone has written the date of every flood on the doorframe. The last one is 1968."),
      lore("ow_cis_bridge", 17, 15, "A plank bridge over the channel, newer than the channel by a few centuries. Someone has nailed a sign to it in Arabic, Greek and English: ONE AT A TIME."),
      lore("ow_cis_stacks", 5, 13, "Shelving from four different decades bolted together. Card catalogues, mostly empty. One drawer of nothing but lost umbrellas' claim tickets."),
      lore("ow_cis_puddle", 10, 25, "A puddle that has been here long enough to have a chalk outline around it, and a date, and someone's initials."),
      lore("ow_cis_annex", 31, 14, "The flooded annex. A line on the wall shows where the water stood once. Above it, in pencil, the same line, labelled SEE ABOVE."),
      chest("ow_cis_c1", 34, 2, "A staff locker with a missing door. A tin of cardamom coffee with a name on the lid, crossed out and rewritten four times.", [["give", "lev_cardamom", 2]]),
      chest("ow_cis_c2", 34, 18, "A sealed crate of conservation supplies above the waterline. Two trauma kits, still in date.", [["give", "trauma_kit", 2]]),
      chest("ow_cis_c3", 1, 20, "A reader's carrel at the end of the stacks. Someone's notes, in their own handwriting, never picked up.", [["give", "field_notes", 3]]),
      chest("ow_cis_c4", 1, 27, "A first-aid cabinet bolted to a pillar. The inventory card is from 1977. The contents have been replaced since, more than once.", [["give", "smelling_salts", 2], ["give", "hand_warmer", 1]]),
      // The approach to the reading room at the bottom: the camera finds the cabinet before you do.
      step(26, 25, sc("ow_cis_see", [
        ["set", "ow_cis_seen"],
        ["pan", 30, 23],
        N("At the far end, a card cabinet on a reading table, twelve drawers, a brass label. One drawer is open. Something in it is rustling."),
        ["wait", 700],
        ["pan", "player"],
      ]), "!ow_cis_seen"),
      step(31, 21, "ow_cis_see", "!ow_cis_seen"),
      act(30, 23, "ow_cis_boss"),
      act(31, 23, "ow_cis_boss"),
      lore("ow_cis_table", 28, 27, "A reading bench someone carried all the way down here and never carried back up. It's been here so long the legs have sunk a finger's width into the stone."),
    ],
    warps: [
      { x: 1, y: 1, to: "lev_archive", x2: 24, y2: 15 },
      { x: 34, y: 28, to: "lev_archive", x2: 24, y2: 15 },
    ],
  };
  sc("ow_cis_boss", [
    IF("ow_cis_beaten", [N("The reading table, and in the dust, the clean outline where the cabinet stood.")], [
      N("The card cabinet. A brass label: R. SAAD. The open drawer is full of index cards, and the cards are being rewritten as you watch."),
      N("'Sun' becomes 'son'. 'Set' becomes 'sat'. 'Rest' becomes 'arrest'. A footnote crawls up out of the drawer and keeps going."),
      ["wait", 500],
      N("The words come off the cards and stand up."),
      ["battle", "ow_t_lost", { noRun: true }],
      N("The cards settle. The ink is ink again."),
      N("You close the drawers one by one and carry the cabinet up in two trips. It's lighter than it should be."),
      ["set", "ow_cis_beaten"],
      ["give", "ow_card_index", 1],
      IF("party:elise", [S("Elise", "Thirty-six years of error analysis. In longhand. Somebody should publish it.")]),
      IF("party:nadia", [S("Nadia", "Every word they got wrong, and why. My paper's corrections never once said why.")]),
      ["quest", "qlv_cistern", "step", "Rania's card index, out of the cistern. Whatever was rewriting it has stopped. Back to Rania."],
    ]),
  ]);
})(window.GAME);

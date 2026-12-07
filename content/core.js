// ORION Retro: core data (party, shared skills/items, cast looks, tile table).
window.GAME = window.GAME || {};
(function (G) {
  for (const k of ["maps", "scripts", "enemies", "troops", "items", "shops", "looks", "skills", "party", "disciplines", "quests", "portraits"]) G[k] = G[k] || {};

  // ---- Tile table: char -> [name, solid] ----
  G.tiles = {
    ".": ["grass", 0], ",": ["field", 0], "T": ["tree", 1], "F": ["forest", 0], "^": ["mountain", 1], "~": ["water", 1],
    "=": ["road", 0], ":": ["dirt", 0], "s": ["sand", 0], "*": ["snow", 0], "I": ["icewall", 1], "i": ["ice", 0],
    "f": ["fence", 1], "w": ["flowers", 0], "L": ["lamp", 1], '"': ["sidewalk", 0], "V": ["void", 1], "Z": ["boundary", 1],
    "#": ["wall", 1], "R": ["roof", 1], "W": ["window", 1], "D": ["door", 0], "_": ["wood", 0], "t": ["tilefloor", 0],
    "c": ["carpet", 0], "K": ["counter", 1], "k": ["shelf", 1], "E": ["console", 1], "B": ["bed", 1], "P": ["pew", 1],
    "A": ["altar", 1], "X": ["stairs", 0], "b": ["bench", 1], "C": ["car", 1], "p": ["plant", 1], "-": ["iwall", 1],
    "O": ["town", 0], "H": ["city", 0], "M": ["facility", 0], "N": ["port", 0], "Y": ["airport", 0], "G": ["ruin", 0],
    "S": ["station", 0], "Q": ["whitewall", 1],
    // home furniture (drawn over wood floor)
    "h": ["sofa", 1], "v": ["tv", 1], "j": ["table", 1], "o": ["stove", 1], "q": ["fridge", 1], "u": ["sink", 1],
    "m": ["vanity", 1], "r": ["rug", 0], "n": ["dresser", 1], "x": ["tub", 1], "y": ["toilet", 1],
    // v2.1: stone column, water tap / fountain, poster board, floor hatch (walkable; put a warp or act event on it)
    "a": ["column", 1], "e": ["tap", 1], "z": ["posterboard", 1], "g": ["hatch", 0],
  };

  // ---- Party ----
  // base = level-1 stats; grow = per level. learn = [[level, skill]].
  G.party = {
    orion: { name: "Orion", cls: "Engineer", look: "orion",
      base: { hp: 42, mp: 10, atk: 9, def: 6, wit: 8, spd: 8 }, grow: { hp: 9, mp: 2.6, atk: 2.0, def: 1.4, wit: 1.6, spd: 1.0 },
      learn: [[1, "measure"], [4, "repair"], [12, "third_check"], [17, "steady"], [22, "bare_hand"]], resolve: "rs_signal" },
    elise: { name: "Elise", cls: "Astronomer", look: "elise",
      base: { hp: 32, mp: 18, atk: 6, def: 5, wit: 12, spd: 9 }, grow: { hp: 7, mp: 4, atk: 1.2, def: 1.1, wit: 2.3, spd: 1.1 },
      learn: [[1, "star_fix"], [5, "error_bars"], [9, "maser"], [14, "new_metric"], [20, "files_not_adj"]], resolve: "rs_long_exposure" },
    nadia: { name: "Nadia", cls: "Analyst", look: "nadia",
      base: { hp: 36, mp: 14, atk: 9, def: 5, wit: 10, spd: 13 }, grow: { hp: 8, mp: 3, atk: 1.9, def: 1.2, wit: 1.7, spd: 1.5 },
      learn: [[1, "trace"], [5, "patch_up"], [9, "pull_plate"], [13, "source_check"], [19, "expose"]], resolve: "rs_front_page" },
    cal: { name: "Cal", cls: "Archivist", look: "cal",
      base: { hp: 46, mp: 12, atk: 11, def: 7, wit: 6, spd: 7 }, grow: { hp: 10, mp: 2.4, atk: 2.2, def: 1.5, wit: 1.1, spd: 0.9 },
      learn: [[1, "dig"], [6, "rally"], [10, "forty_gigs"], [15, "boring_folder"], [21, "debunk"]], resolve: "rs_i_was_wrong" },
  };

  // ---- Skills (party) ----
  Object.assign(G.skills, {
    measure: { name: "Measure", mp: 3, target: "enemy", type: "dmg", stat: "wit", power: 1.4, desc: "Find the fault and hit it." },
    repair: { name: "Repair", mp: 4, target: "ally", type: "heal", stat: "wit", power: 3.0, desc: "Shield ground, re-seat, retest. Restores HP." },
    kill_version: { name: "Kill the Version", mp: 8, target: "enemy", type: "dmg", stat: "atk", power: 2.6, desc: "If you want the truth, you have to be willing to kill the version you wanted." },
    third_check: { name: "Third Check", mp: 10, target: "enemies", type: "dmg", stat: "wit", power: 1.5, desc: "Three genuine repairs. It survives. So do you." },
    steady: { name: "Steady", mp: 9, target: "allies", type: "buff", buff: { def: 1.4 }, turns: 4, desc: "Party DEF up." },
    bare_hand: { name: "Bare Hand", mp: 16, target: "enemy", type: "dmg", stat: "atk", power: 4.2, desc: "Take the glove off." },

    star_fix: { name: "Star Fix", mp: 5, target: "enemies", type: "dmg", stat: "wit", power: 1.0, desc: "Shoot the stars. Every enemy." },
    error_bars: { name: "Error Bars", mp: 4, target: "enemy", type: "debuff", buff: { atk: 0.7 }, turns: 4, desc: "Put a number on it. Enemy ATK down." },
    maser: { name: "Maser Clock", mp: 9, target: "enemy", type: "dmg", stat: "wit", power: 2.4, desc: "Not GPS. A hydrogen maser." },
    new_metric: { name: "New Metric", mp: 14, target: "enemies", type: "dmg", stat: "wit", power: 1.8, desc: "Under a different metric, the residuals collapse." },
    files_not_adj: { name: "Files, Not Adjectives", mp: 18, target: "enemy", type: "dmg", stat: "wit", power: 3.4, desc: "Elise wants files, not adjectives." },

    trace: { name: "Trace", mp: 3, target: "enemy", type: "dmg", stat: "atk", power: 1.6, desc: "Follow the query to the account." },
    patch_up: { name: "Patch Up", mp: 5, target: "ally", type: "heal", stat: "wit", power: 2.6, desc: "Restores HP." },
    pull_plate: { name: "Pull the Plate", mp: 6, target: "enemy", type: "debuff", buff: { def: 0.6 }, turns: 4, desc: "Who queried this? Enemy DEF down." },
    source_check: { name: "Source Check", mp: 10, target: "enemies", type: "dmg", stat: "atk", power: 1.3, desc: "A document proves what someone wrote." },
    expose: { name: "Expose", mp: 15, target: "enemy", type: "dmg", stat: "atk", power: 3.0, desc: "Not that it was true." },

    dig: { name: "Dig", mp: 3, target: "enemy", type: "dmg", stat: "atk", power: 1.8, desc: "Forty gigabytes don't read themselves." },
    rally: { name: "Rally", mp: 6, target: "allies", type: "buff", buff: { atk: 1.3 }, turns: 4, desc: "Party ATK up." },
    forty_gigs: { name: "Forty Gigs", mp: 9, target: "enemies", type: "dmg", stat: "atk", power: 1.4, desc: "Dump the whole drive on them." },
    boring_folder: { name: "Boring Folder", mp: 12, target: "allies", type: "heal", stat: "wit", power: 3.0, desc: "The real leads were in the boring folder. Heals the party." },
    debunk: { name: "Debunk", mp: 16, target: "enemy", type: "dmg", stat: "atk", power: 3.6, desc: "Checked against the record. It dies." },

    // Resolve signature moves (free, used when the Resolve gauge is full)
    rs_signal: { name: "Signal in the Noise", mp: 0, target: "enemies", type: "dmg", stat: "wit", power: 2.6, kind: "fact", desc: "Everything else drops away. One clean line." },
    rs_long_exposure: { name: "Long Exposure", mp: 0, target: "allies", type: "heal", stat: "wit", power: 4.2, cure: "all", desc: "Hold still long enough and the faint things show up. Heals and steadies everyone." },
    rs_front_page: { name: "Front Page", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 5.2, kind: "evidence", desc: "Above the fold. Sourced, checked, printed." },
    rs_i_was_wrong: { name: "I Was Wrong", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 2.4, kind: "logic", status: { id: "doubt", chance: 0.6, turns: 3 }, desc: "The three hardest words. They hit like a truck." },
    // Shared enemy skills. "enemy" target from an enemy's side means one party member; "enemies" means the whole party.
    hiss: { name: "Hiss", mp: 0, target: "enemy", type: "dmg", stat: "wit", power: 1.2 },
    spread: { name: "Spread", mp: 0, target: "enemies", type: "dmg", stat: "atk", power: 0.7 },
    smear: { name: "Smear", mp: 0, target: "enemy", type: "debuff", buff: { def: 0.7 }, turns: 3 },
    doubt: { name: "Doubt", mp: 0, target: "enemy", type: "debuff", buff: { atk: 0.75 }, turns: 3 },
    lunge: { name: "Lunge", mp: 0, target: "enemy", type: "dmg", stat: "atk", power: 1.6 },
    loop: { name: "Loop", mp: 0, target: "self", type: "heal", stat: "wit", power: 2.0 },
  });

  // ---- Shared consumables ----
  Object.assign(G.items, {
    coffee: { name: "Coffee", kind: "use", effect: { hp: 45 }, price: 6, desc: "Diner coffee. Restores 45 HP." },
    first_aid: { name: "First Aid Kit", kind: "use", effect: { hp: 130 }, price: 28, desc: "Restores 130 HP." },
    trauma_kit: { name: "Trauma Kit", kind: "use", effect: { hp: 400 }, price: 95, desc: "Restores 400 HP." },
    energy_drink: { name: "Energy Drink", kind: "use", effect: { mp: 20 }, price: 22, desc: "Restores 20 Focus." },
    field_notes: { name: "Field Notes", kind: "use", effect: { mp: 60 }, price: 70, desc: "Your own handwriting. Restores 60 Focus." },
    smelling_salts: { name: "Smelling Salts", kind: "use", effect: { revive: 0.5 }, price: 55, desc: "Revives an ally at half HP." },
    smelling_coffee: { name: "Cold Brew", kind: "use", effect: { mp: 12, cure: ["rattled", "blind"] }, price: 18, desc: "Wakes you up. Restores 12 Focus and clears Rattled and Blind." },
    ground_strap: { name: "Ground Strap", kind: "use", effect: { cure: ["static"] }, price: 15, desc: "Bleeds off Static." },
    second_opinion: { name: "Second Opinion", kind: "use", effect: { cure: "all", hp: 20 }, price: 40, desc: "Someone you trust reads it back to you. Cures every status." },
    care_package: { name: "Care Package", kind: "use", effect: { hpAll: 150 }, price: 140, desc: "Leah packed it. Restores 150 HP to everyone." },
    hand_warmer: { name: "Hand Warmer", kind: "use", effect: { hpAll: 300 }, price: 220, desc: "Restores 300 HP to everyone." },
  });

  // ---- Cast looks ----
  Object.assign(G.looks, {
    orion: { hair: "#5a3a22", skin: "#f1c9a5", shirt: "#3d5a80", pants: "#2a2f3a", style: "short" },
    orion_parka: { hair: "#5a3a22", skin: "#f1c9a5", shirt: "#d24a2a", pants: "#2a2f3a", style: "parka" },
    leah: { hair: "#8a4b22", skin: "#f3cfae", shirt: "#7aa36b", pants: "#3b3346", style: "long" },
    elise: { hair: "#c9c2b8", skin: "#eec7a2", shirt: "#6b4a8a", pants: "#2c2c3c", style: "bun" },
    nadia: { hair: "#1d1a1a", skin: "#c99572", shirt: "#b23a48", pants: "#23262e", style: "long" },
    cal: { hair: "#7a5a2a", skin: "#e8b88f", shirt: "#556b2f", pants: "#4a3b2a", style: "cap" },
    kline: { hair: "#888888", skin: "#efc9a8", shirt: "#1b1b1f", pants: "#1b1b1f", style: "robe" },
    martin: { hair: "#bbbbbb", skin: "#e2b893", shirt: "#7a6a4f", pants: "#3a3a3a", style: "beard" },
    daniel: { hair: "#151515", skin: "#e7c29a", shirt: "#2f3e5c", pants: "#20232b", style: "coat" },
    agnese: { hair: "#222222", skin: "#f0d0b4", shirt: "#2a2a35", pants: "#2a2a35", style: "nun" },
    evan: { hair: "#3a2a1a", skin: "#f0c8a2", shirt: "#c08a2a", pants: "#2e3440", style: "short" },
    // generic townsfolk
    man1: { hair: "#4a3020", skin: "#e9be97", shirt: "#8a3b3b", pants: "#33384a", style: "short" },
    man2: { hair: "#222222", skin: "#9c6b4a", shirt: "#3b7a5a", pants: "#2a2a2a", style: "cap" },
    man3: { hair: "#999999", skin: "#f0ccb0", shirt: "#5a5a8a", pants: "#3a3a3a", style: "bald" },
    woman1: { hair: "#d8b45a", skin: "#f3d2b6", shirt: "#c05a8a", pants: "#3a3048", style: "long" },
    woman2: { hair: "#5a2a1a", skin: "#b07a58", shirt: "#e0a040", pants: "#33303a", style: "bun" },
    woman3: { hair: "#aaaaaa", skin: "#efcfb7", shirt: "#6a8aaa", pants: "#444", style: "bun" },
    kid: { hair: "#7a4a1a", skin: "#f3cfae", shirt: "#e05a3a", pants: "#3a4a7a", style: "short", small: true },
    guard: { hair: "#222", skin: "#d9a982", shirt: "#2b3550", pants: "#1b2030", style: "uniform" },
    scientist: { hair: "#6a5a4a", skin: "#efc6a0", shirt: "#e8e8e8", pants: "#3a3a4a", style: "coat" },
    clerk: { hair: "#3a2a2a", skin: "#e5b993", shirt: "#4a6a8a", pants: "#2a2a2a", style: "short" },
    preacher: { hair: "#444", skin: "#8a5a3a", shirt: "#e8e0c8", pants: "#3a3a3a", style: "beard" },
    agent: { hair: "#1a1a1a", skin: "#dfb48c", shirt: "#1f1f24", pants: "#1f1f24", style: "coat" },
    sailor: { hair: "#6a5030", skin: "#d8a47a", shirt: "#2a4a7a", pants: "#2a2a3a", style: "beard" },
    crew: { hair: "#3a2a1a", skin: "#e0b088", shirt: "#e07a20", pants: "#2a2a35", style: "parka" },
  });
})(window.GAME);

// ---- end credits (rolled after the ending)
(function (G) {
  G.credits = [
    "ORION", "", "", "A Pratt Games retelling", "", "",
    "STORY, WORLD AND ORION", "Chris Pratt", "", "",
    "THE PEOPLE", "",
    "Orion Mercer", "Leah Mercer", "Evan Cole", "Josie Cole", "", "Dr. Elise Warren", "Nadia Reyes", "Cal Rourke", "", "Father Thomas Kline", "Martin Keene", "Daniel Cho", "Sister Agnese", "Ingrid Halvorsen", "",
    "Darlene Pruitt, bench 03 and every bench before it", "Sarah at the Lantern", "Gil, Royce and Bev", "Laszlo and Andy Szabo", "Ruth, who brings the mail", "Brother Lyle", "Kim at the bakery", "Dale at the fence", "", "",
    "IN MEMORY OF THE PEOPLE WHO", "WROTE IT DOWN ANYWAY", "", "",
    "Built with Claude", "", "",
    "The measurement was real.", "Nobody knows what it means.", "", "Go home. Tell someone.", "", "", "",
    "Thank you for playing.",
  ];
})(window.GAME);

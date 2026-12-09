// ORION Retro — chiptune sequencer + sfx (WebAudio). Original loops.
// Voices per track: lead, bass (the original two lines), plus harmony / counter line, pad, arpeggio and
// noise drums, all derived at load time from each track's chord chart so every melody stays as written.
// Arden's themes (home, town) have morning / day / evening / night / snow arrangements that crossfade
// on the next bar. Ambience beds live in amb.js and share this context (AUDIO.ambBus()).
//
// API:  AUDIO.play(name, {variant})  AUDIO.stop()  AUDIO.sfx(name)  AUDIO.unlock()  AUDIO.current
//       AUDIO.setVolumes(music, sfx, amb)        0..1 each (amb optional)
//       AUDIO.setVariant(slot)  slot = early|morning|afternoon|day|evening|night|late (or a variant name);
//                               tracks without variants ignore it; a change crossfades at the next bar
//       AUDIO.setHour(h)        same, from a clock hour 0-23 (05-08 early, 08-12 morning, 12-17 afternoon,
//                               17-21 evening, 21-01 night, 01-05 late)
//       AUDIO.setSeason("snow"|null)   snow swaps Arden's morning/day arrangement for the snow one
//       AUDIO.duck(0..1)  AUDIO.radio(bool)   music bus duck (used by amb.js) / in-world radio filter
//       AUDIO.render(name, {variant, seconds, loops, solo, changes}) -> Promise<AudioBuffer> (offline)
//       AUDIO.info(name, variant)  AUDIO.tracks()  AUDIO.variants(name)
(function () {
  const A = (window.AUDIO = { muted: false, current: null, variant: "day", slot: "day", season: null });
  let ctx = null, master = null, musicG = null, sfxG = null, ambG = null, timer = null, E = null, vols = [0.7, 0.8, 0.7];
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  function midi(n) { const m = /^([A-G])([#b]?)(\d)$/.exec(n); if (!m) return null; return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); }
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  function freq(n) { const m = midi(n); return m == null ? 0 : hz(m); }
  const parse = (s) => s.trim().split(/\s+/);
  const pcOf = (s) => (NOTE[s[0]] + (s[1] === "#" ? 1 : s[1] === "b" ? -1 : 0) + 12) % 12;
  // tokens: note = 8th note, "-" = hold, "." = rest.  (2026-11 arrangement pass: basses that drifted
  // against their melody (home, town, dungeon, leah, rome, dc, wonder) were completed to the melody's
  // length, and a few melodies gained or lost trailing rests so every loop lands on a bar line.)
  const TR = {
    title: { bpm: 84, w: "triangle", mel: "A4 - C5 - E5 - - D5 C5 - B4 - A4 - - - E4 - A4 - B4 - C5 - D5 - C5 B4 G4 - - - A4 - C5 - E5 - G5 - F5 - E5 D5 C5 - - - B4 - G4 - B4 - D5 - C5 - B4 - A4 - - -", bass: "A2 - - - A2 - - - F2 - - - F2 - - - C3 - - - C3 - - - G2 - - - G2 - - - A2 - - - A2 - - - F2 - - - F2 - - - G2 - - - G2 - - - E2 - - - A2 - - -" },
    home: { bpm: 96, w: "triangle", mel: "G4 - B4 D5 - B4 C5 - A4 - - - F#4 - A4 - G4 - B4 D5 - G5 F#5 E5 D5 - - - . . . . E5 - D5 C5 - B4 A4 - B4 - G4 - A4 - - - G4 - B4 - D5 - C5 B4 A4 - G4 - - - . .", bass: "G2 . D3 . G2 . D3 . C3 . G3 . D3 . A2 . G2 . D3 . E2 . B2 . C3 . G2 . D3 . . . C3 . G3 . G2 . D3 . A2 . E3 . D3 . F#2 . G2 . D3 . G2 . B2 . D3 . A2 . G2 . . ." },
    town: { bpm: 112, w: "square", mel: "C5 - E5 G5 - E5 F5 - A5 - G5 - E5 - - - D5 - F5 A5 - F5 G5 - E5 - C5 - D5 - - - C5 - E5 G5 - C6 B5 - A5 - G5 - F5 E5 D5 - E5 - D5 - C5 - - - . . . . . . . .", bass: "C3 . G3 . C3 . G3 . F3 . C4 . C3 . G3 . D3 . A3 . G2 . D3 . C3 . G3 . G2 . G3 . C3 . G3 . C3 . E3 . F3 . C4 . F3 . A3 . G2 . D3 . C3 . G2 . C3 . G2 . C3 . . ." },
    field: { bpm: 126, w: "square", mel: "D5 - A4 - D5 E5 F#5 - E5 - D5 - A4 - - - B4 - D5 - G5 - F#5 E5 D5 - E5 - - - . . D5 - A4 - D5 E5 F#5 - A5 - G5 F#5 E5 - D5 - C#5 - D5 - E5 - F#5 - E5 - D5 - - - . .", bass: "D3 . D3 . A2 . A2 . D3 . D3 . A2 . A2 . G2 . G2 . D3 . D3 . A2 . A2 . A2 . A2 . D3 . D3 . A2 . A2 . D3 . D3 . G2 . G2 . A2 . A2 . A2 . A2 . D3 . D3 . D3 . . ." },
    lab: { bpm: 104, w: "square", mel: "E5 . E5 . G5 . E5 . D5 . . . B4 . . . E5 . E5 . A5 . G5 . F#5 . . . D5 . . . E5 . . . B4 . . . C5 . . . A4 . . . B4 . . . . . . . . . . . . . . .", bass: "E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 D2 D3 D2 D3 E2 E3 E2 E3 E2 E3 E2 E3 C2 C3 C2 C3 B1 B2 B1 B2 E2 E3 E2 E3 C2 C3 C2 C3 A1 A2 A1 A2 B1 B2 B1 B2 E2 E3 E2 E3 E2 E3 E2 E3 E2 E3 E2 E3 E2 E3 E2 E3" },
    city: { bpm: 120, w: "square", mel: "F5 - C5 - F5 G5 A5 - G5 F5 E5 - C5 - - - D5 - Bb4 - D5 E5 F5 - E5 D5 C5 - - - . . F5 - C5 - F5 G5 A5 - C6 - Bb5 A5 G5 - F5 - E5 - G5 - F5 - - - . . . . . . . .", bass: "F2 . C3 . F2 . C3 . F2 . C3 . F2 . C3 . Bb2 . F3 . Bb2 . F3 . C3 . G3 . C3 . G3 . F2 . C3 . F2 . C3 . Bb2 . F3 . Bb2 . F3 . C3 . G3 . C3 . G3 . F2 . C3 . F2 . . ." },
    old: { bpm: 88, w: "triangle", mel: "D5 - - E5 F5 - E5 D5 C5 - D5 - A4 - - - G4 - A4 C5 D5 - C5 A4 G4 - A4 - - - . . D5 - - E5 F5 - G5 - A5 - G5 F5 E5 - D5 - C5 - - D5 E5 - C5 - D5 - - - . . . .", bass: "D3 - - - A2 - - - C3 - - - G2 - - - Bb2 - - - F2 - - - C3 - - - D3 - - - D3 - - - A2 - - - G2 - - - C3 - - - Bb2 - - - C3 - - - D3 - - - . - - -" },
    church: { bpm: 70, w: "triangle", mel: "C5 - - - E5 - - - G5 - - - F5 - E5 - D5 - - - C5 - - - D5 - - - - - - - E5 - - - G5 - - - C6 - - - B5 - A5 - G5 - - - F5 - - - E5 - - - - - - -", bass: "C3 - - - - - - - E3 - - - F3 - - - G2 - - - - - - - G2 - - - - - - - C3 - - - E3 - - - A2 - - - F2 - - - G2 - - - - - - - C3 - - - - - - -" },
    ice: { bpm: 72, w: "triangle", mel: "E6 - - - . . B5 - - - . . . . . . G5 - - - . . F#5 - - - . . . . . . E6 - - - . . D6 - - - . . B5 - - - . . . . . . . . . . . . . . . .", bass: "E2 - - - - - - - - - - - - - - - C2 - - - - - - - - - - - - - - - E2 - - - - - - - - - - - - - - - B1 - - - - - - - - - - - - - - -" },
    tense: { bpm: 100, w: "square", mel: "E4 . F4 . E4 . . . E4 . F4 . G4 . F4 . E4 . . . . . . . Bb4 . A4 . . . . . E4 . F4 . E4 . . . E4 . F4 . Ab4 . G4 . F4 . E4 . . . . . . . . . . . . .", bass: "E2 . E2 . E2 . E2 . E2 . E2 . E2 . E2 . F2 . F2 . F2 . F2 . E2 . E2 . E2 . E2 . E2 . E2 . E2 . E2 . E2 . E2 . E2 . E2 . F2 . F2 . F2 . F2 . E2 . E2 . E2 . E2 ." },
    dungeon: { bpm: 92, w: "square", mel: "A4 . . . C5 . . . B4 . . . G#4 . . . A4 . . . E5 . . . D5 . C5 . B4 . . . . . . . . . . . F5 . . . E5 . . . D5 . . . C5 . . . B4 . . . G#4 . . . A4 . . . . . . . . . . . . . . .", bass: "A1 . A2 . A1 . A2 . E1 . E2 . E1 . E2 . A1 . A2 . A1 . A2 . D2 . D3 . E1 . E2 . D2 . D3 . D2 . D3 . F1 . F2 . A1 . A2 . D2 . D3 . A1 . A2 . E1 . E2 . E1 . E2 . A1 . A2 . A1 . A2 . E1 . E2 . E1 . E2 ." },
    battle: { bpm: 156, w: "square", mel: "A4 A5 E5 A4 C5 E5 A5 G5 F5 - E5 - D5 - E5 - A4 A5 E5 A4 C5 E5 A5 B5 C6 - B5 - G5 - E5 - F5 - - A5 G5 - F5 - E5 - - G5 F5 - E5 - D5 - - F5 E5 - D5 - E5 - G#5 - B5 - E6 -", bass: "A2 A3 A2 A3 A2 A3 A2 A3 F2 F3 F2 F3 G2 G3 G2 G3 A2 A3 A2 A3 A2 A3 A2 A3 F2 F3 G2 G3 A2 A3 A2 A3 D2 D3 D2 D3 C2 C3 C2 C3 Bb1 Bb2 Bb1 Bb2 A1 A2 A1 A2 D2 D3 D2 D3 E2 E3 E2 E3 E2 E3 E2 E3 E2 E3 E2 E3" },
    boss: { bpm: 168, w: "square", mel: "E5 E5 . E5 F5 . E5 . Bb4 . B4 . E5 . . . E5 E5 . E5 G5 . F5 . E5 . D5 . C5 . B4 . A4 . C5 . E5 . A5 . G#5 . F5 . E5 . D5 . C5 . B4 . D5 . F5 . B5 . A5 . G#5 . E5 .", bass: "E2 E2 E3 E2 E2 E3 E2 E3 F2 F2 F3 F2 F2 F3 F2 F3 E2 E2 E3 E2 E2 E3 E2 E3 Bb1 Bb1 Bb2 Bb1 B1 B1 B2 B1 A1 A1 A2 A1 A1 A2 A1 A2 D2 D2 D3 D2 D2 D3 D2 D3 B1 B1 B2 B1 B1 B2 B1 B2 E2 E2 E3 E2 E2 E3 E2 E3" },
    ending: { bpm: 66, w: "triangle", mel: "E5 - - - D5 - - - C5 - - - G4 - - - A4 - - - C5 - - - D5 - - - - - - - E5 - - - G5 - - - A5 - - - G5 - E5 - D5 - - - C5 - - - D5 - - - - - - -", bass: "A2 - - - - - - - F2 - - - - - - - C3 - - - - - - - G2 - - - - - - - A2 - - - - - - - F2 - - - - - - - D3 - - - - - - - E2 - - - - - - -" },
    leah: { bpm: 80, w: "triangle", mel: "A4 - C5 - F5 - E5 D5 C5 - - - A4 - Bb4 - C5 - D5 - C5 - - - A4 - G4 - - - . . F4 - A4 - C5 - F5 - G5 - A5 - G5 F5 E5 - F5 - - - D5 - C5 - Bb4 - A4 - G4 - F4 - - - . . . . . .", bass: "F2 - - - C3 - - - Bb2 - - - F2 - - - D2 - - - A2 - - - Bb2 - - - C3 - - - F2 - - - C3 - - - D3 - - - A2 - - - Bb2 - - - F2 - - - C3 - - - F2 - - - Bb2 - - - C3 - - -" },
    sad: { bpm: 60, w: "triangle", mel: "E5 - - - D5 - C5 - B4 - - - A4 - - - C5 - - - B4 - A4 - G#4 - - - - - - - A4 - - - C5 - E5 - F5 - - - E5 - D5 - C5 - - - B4 - - - A4 - - - - - - -", bass: "A2 - - - - - - - F2 - - - - - - - D2 - - - - - - - E2 - - - - - - - A2 - - - - - - - F2 - - - - - - - D2 - - - E2 - - - A2 - - - - - - -" },
    comedy: { bpm: 140, w: "square", mel: "C5 . E5 . G5 . E5 . F5 . D5 . B4 . G4 . C5 . E5 . G5 . C6 . B5 . G5 . A5 . F5 . E5 . C5 . D5 . G4 . C5 . . . . . . .", bass: "C3 . G2 . C3 . G2 . F2 . G2 . G2 . B2 . C3 . G2 . C3 . E3 . G2 . D3 . F2 . A2 . C3 . E3 . G2 . B2 . C3 . G2 . C3 . . ." },
    wonder: { bpm: 90, w: "triangle", mel: "D5 - F#5 - A5 - G#5 - A5 - - - E5 - - - D5 - F#5 - B5 - A5 - G#5 - - - E5 - - - F#5 - A5 - D6 - C#6 - B5 - A5 - G#5 - E5 - F#5 - - - - - - - . . . . . . . .", bass: "D3 - - - A2 - - - D3 - - - E3 - - - D3 - - - A2 - - - E3 - - - E3 - - - D3 - - - A2 - - - G2 - - - E2 - - - D3 - - - - - - - E3 - - - A2 - - -" },
    final: { bpm: 172, w: "square", mel: "D5 D5 F5 D5 A5 D5 G5 F5 E5 E5 G5 E5 Bb5 E5 A5 G5 F5 F5 A5 F5 C6 F5 Bb5 A5 G5 F5 E5 D5 C#5 D5 E5 . D5 D5 F5 D5 A5 D5 D6 C6 Bb5 A5 G5 F5 E5 F5 G5 A5 Bb5 A5 G5 F5 E5 D5 C#5 E5 D5 . . . . . . .", bass: "D2 D3 D2 D3 D2 D3 D2 D3 C2 C3 C2 C3 C2 C3 C2 C3 Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 Bb1 Bb2 A1 A2 A1 A2 A1 A2 A1 A2 D2 D3 D2 D3 D2 D3 D2 D3 G1 G2 G1 G2 G1 G2 G1 G2 A1 A2 A1 A2 A1 A2 A1 A2 D2 D3 D2 D3 D2 D3 D2 D3" },
    credits: { bpm: 92, w: "triangle", mel: "C5 - E5 - G5 - - A5 G5 - E5 - C5 - - - D5 - F5 - A5 - - B5 A5 - F5 - D5 - - - E5 - G5 - C6 - - D6 C6 - B5 - A5 - G5 - F5 - E5 - D5 - C5 - - - - - - - - -", bass: "C3 - - - G2 - - - A2 - - - E2 - - - F2 - - - C3 - - - G2 - - - G2 - - - C3 - - - E2 - - - F2 - - - D2 - - - G2 - - - - - - - C3 - - - - - - -" },
    night: { bpm: 70, w: "triangle", mel: "G4 - - - B4 - - - D5 - - - C5 - B4 - A4 - - - - - - - F#4 - - - A4 - - - C5 - - - B4 - A4 - G4 - - - - - - - . . . . . . . . . . . . . . . .", bass: "G2 - - - - - - - E2 - - - - - - - C2 - - - - - - - D2 - - - - - - - G2 - - - - - - - E2 - - - - - - - C2 - - - D2 - - - G2 - - - - - - -" },
    rome: { bpm: 108, w: "triangle", mel: "G4 B4 D5 - E5 D5 C5 - B4 A4 - - G4 B4 D5 - G5 F5 E5 - D5 C5 - - B4 C5 D5 - E5 F5 G5 - F5 E5 D5 - C5 B4 A4 - B4 G4 - - . . . .", bass: "G2 . D3 . C3 . G2 . G2 . D3 . G2 . B2 . C3 . G2 . F2 . C3 . G2 . D3 . C3 . E3 . F2 . C3 . D3 . A2 . G2 . D3 . G2 . . ." },
    dc: { bpm: 116, w: "square", mel: "Bb4 . Bb4 D5 F5 . D5 . Eb5 . C5 . A4 . F4 . Bb4 . Bb4 D5 F5 . Bb5 . A5 . G5 . F5 . . . G5 . G5 F5 Eb5 . D5 . C5 . D5 . Eb5 . C5 . Bb4 . D5 . F5 . Bb4 . . . . . . . . .", bass: "Bb2 . F2 . Bb2 . F2 . Eb2 . Bb2 . F2 . C3 . Bb2 . F2 . Bb2 . D3 . F2 . C3 . Bb2 . . . Eb2 . Bb2 . Eb2 . G2 . F2 . C3 . F2 . A2 . Bb2 . F2 . Bb2 . D3 . F2 . C3 . F2 . . ." },
    south: { bpm: 66, w: "triangle", mel: "B5 - - - . . . . E6 - - - D6 - B5 - A5 - - - . . . . G5 - - - F#5 - E5 - F#5 - - - - - - - . . . . . . . .", bass: "E2 - - - - - - - - - - - - - - - C2 - - - - - - - - - - - - - - - D2 - - - - - - - B1 - - - - - - -" },
    cal: { bpm: 120, w: "square", mel: "E4 . G4 . A4 . Bb4 A4 G4 . E4 . . . D4 . E4 . G4 . A4 . Bb4 . B4 . C5 . B4 . . . E5 . D5 . B4 . G4 . A4 . Bb4 A4 G4 . E4 . . . . . . . . .", bass: "E2 . . E2 G2 . . G2 A2 . . A2 Bb2 . A2 . E2 . . E2 G2 . . G2 A2 . . A2 Bb2 . B2 . E2 . . E2 G2 . . G2 A2 . . A2 Bb2 . A2 . E2 . . . . . . ." },
    victory: { bpm: 160, w: "square", once: true, mel: "C5 C5 C5 C5 - - Ab4 - Bb4 - C5 - Bb4 C5 - - - - . .", bass: "C3 C3 C3 C3 - - Ab2 - Bb2 - C3 - G2 C3 - - - - . ." },
  };
  // Arrangements. key = scale for passing tones; ch = chord chart (one token per cw eighths, else read
  // from the bass); h = harmony: "3" / "6" (chord tones under the tune, thirds or sixths), "echo" (canon
  // hd eighths behind), "pad" (held 3rd+5th) or a written line; pad = extra soft pad; a = arpeggio
  // pattern (ar = step in 16ths, ao = octave); dr = drum lines (16ths: k kick, s snare, S brush, h hat,
  // o open hat, j jingle, r rim, t tom, c cymbal); fill = last bar's drums. Levels are rough RMS:
  // lv lead, bv bass, hv harmony, pv pad, av arp, dv drums; echo = send into the SNES-style echo.
  const POP = ["k.......k.k.....", "....s.......s...", "h.h.h.h.h.h.h.h."];
  const ARR = {
    title: { key: "Am", h: "3", hw: "triangle", hv: 0.07, pad: 1, pw: "soft", pv: 0.03, a: "ud", ar: 2, ao: 5, aw: "glock", av: 0.03, dr: ["k...............", "................", "........t.....t."], dv: 0.3, echo: 0.28 },
    home: { key: "G", ch: "G G C D G Em C D C G Am D G G D G", h: "3", hw: "pulse12", hv: 0.07, dr: ["k.......k.......", "....S.......S...", "..h...h...h...h."], dv: 0.4, echo: 0.18,
      var: {
        morning: { bpm: 92, lw: "soft", lv: 0.21, h: "6", hw: "sine", hv: 0.06, a: "up", ar: 2, ao: 6, aw: "glock", av: 0.03, dr: ["..h...h...h...h."], dv: 0.3, echo: 0.22 },
        evening: { bpm: 86, h: "pad", hw: "soft", hv: 0.045, a: "alb", ar: 2, ao: 4, aw: "triangle", av: 0.045, dr: ["k...............", "....S.......S..."], dv: 0.3, echo: 0.28 },
        night: { bpm: 74, lv: 0.2, h: "echo", hd: 3, hw: "sine", hv: 0.055, pad: 1, pw: "sine", pv: 0.025, bv: 0.22, be: "soft", dr: null, echo: 0.36 },
        snow: { bpm: 90, lw: "soft", lv: 0.21, h: "3", hw: "sine", hv: 0.055, a: "ud", ar: 1, ao: 6, aw: "glock", av: 0.025, dr: ["j...j...j...j...", "........k......."], dv: 0.35, echo: 0.3 },
      } },
    town: { key: "C", ch: "C C F C Dm G C G C C F F G C C C", lv: 0.26, h: "3", hw: "pulse12", hv: 0.075, a: "up", ar: 1, ao: 5, aw: "pulse12", av: 0.025, dr: ["k.....k.k.......", "....s.......s...", "h.h.h.h.h.h.h.h."], fill: ["k.....k.k.s.s.ss", "....s.......s...", "h.h.h.h.h.h....."], dv: 0.5, echo: 0.15,
      var: {
        morning: { bpm: 104, lw: "pulse25", lv: 0.25, h: "6", hw: "triangle", hv: 0.07, a: null, dr: ["k.......k.......", "..h...h...h...h."], fill: null, dv: 0.35, echo: 0.18 },
        evening: { bpm: 100, lw: "triangle", lv: 0.23, le: "soft", h: "pad", hw: "soft", hv: 0.045, a: "alb", ar: 2, ao: 4, aw: "triangle", av: 0.045, dr: ["k.......k.......", "....S.......S..."], fill: null, dv: 0.35, echo: 0.26 },
        night: { bpm: 86, lw: "soft", lv: 0.2, le: "soft", h: "echo", hd: 3, hw: "sine", hv: 0.05, pad: 1, pw: "sine", pv: 0.025, a: null, bv: 0.22, be: "soft", dr: null, fill: null, echo: 0.36 },
        snow: { bpm: 104, lw: "soft", lv: 0.2, le: "soft", h: "3", hw: "sine", hv: 0.055, a: "up", ar: 1, ao: 6, aw: "glock", av: 0.025, dr: ["j...j...j...j...", "k.......k......."], fill: null, dv: 0.35, echo: 0.28 },
      } },
    field: { key: "D", ch: "D D D A G G A A D D D G A A D D", h: "3", hw: "pulse12", hv: 0.075, a: "ud", ar: 1, ao: 5, aw: "pulse12", av: 0.022, dr: ["k.....k.k.....k.", "....s.......s...", "h.h.h.h.h.h.h.h."], fill: ["k...k...k.k.k.k.", "....s.....s.ssss", "h.h.h.h.h.h....."], dv: 0.5, echo: 0.14 },
    lab: { key: "Em", h: "echo", hd: 2, hw: "pulse12", hv: 0.07, a: "up", ar: 1, ao: 4, aw: "pulse12", av: 0.03, dr: ["k.......k.......", "..r...r...r...r."], dv: 0.4, echo: 0.2 },
    city: { key: "F", h: "3", hw: "pulse12", hv: 0.075, a: "alb", ar: 2, ao: 4, aw: "triangle", av: 0.045, dr: ["k.....k...k.....", "....s.......s...", "h.hhh.hhh.hhh.hh"], dv: 0.45, echo: 0.15 },
    old: { key: "Dm", h: "6", hw: "triangle", hv: 0.075, a: "alb", ar: 2, ao: 4, aw: "triangle", av: 0.04, dr: ["....S.......S...", "h...h...h...h..."], dv: 0.3, echo: 0.2 },
    church: { key: "C", h: "pad", hw: "organ", hv: 0.045, be: "organ", bv: 0.24, echo: 0.4, ed: 4 },
    ice: { key: "Em", h: "echo", hd: 3, ho: -12, hw: "sine", hv: 0.06, pad: 1, pw: "sine", pv: 0.022, a: "up", ar: 8, ao: 6, aw: "glock", av: 0.02, echo: 0.4 },
    tense: { key: "E phr", h: "pad", hw: "pulse12", hv: 0.03, pc: 52, dr: ["k..k............"], dv: 0.4, echo: 0.12 },
    dungeon: { key: "Am", v7: 1, h: "echo", hd: 3, hw: "triangle", hv: 0.07, pad: 1, pw: "pulse12", pv: 0.018, pc: 57, dr: ["k...............", "............t..."], dv: 0.35, echo: 0.3 },
    battle: { key: "Am", v7: 1, cw: 2, h: "3", hw: "pulse12", hv: 0.075, a: "up", ar: 1, ao: 4, aw: "pulse12", av: 0.02, dr: ["k.....k.k.k.....", "....s.......s...", "hhhhhhhhhhhhhhhh"], fill: ["k.....k.k.......", "....s...s.s.ssss", "hhhhhhhh........"], dv: 0.5, echo: 0.12 },
    boss: { key: "E phr", cw: 2, ch: "Em Em Em Em F F F F Em Em Em Em Bb Bb Bdim Bdim Am Am Am Am Dm Dm Dm Dm Bdim Bdim Bdim Bdim E E E E", h: "3", hw: "pulse12", hv: 0.075, dr: ["k.kk..k.k.kk..k.", "....s.......s..s", "h.h.h.h.h.h.h.h."], fill: ["k.kk..k.k.......", "....s.......ssss", "h.h.h.h.h.h....."], dv: 0.5, echo: 0.12 },
    ending: { key: "Am", v7: 1, h: "pad", hw: "soft", hv: 0.045, a: "ud", ar: 2, ao: 5, aw: "glock", av: 0.028, echo: 0.36 },
    leah: { key: "F", h: "3", hw: "sine", hv: 0.055, echo: 0.32 },
    sad: { key: "Am", v7: 1, h: "pad", hw: "sine", hv: 0.032, echo: 0.36 },
    comedy: { key: "C", lv: 0.32, bv: 0.42, h: "3", hw: "pulse12", hv: 0.08, be: "stac", dr: ["k.......k.......", "....s.......s...", "..h...h...h...h."], dv: 0.45, echo: 0.08 },
    wonder: { key: "D lyd", h: "3", hw: "triangle", hv: 0.065, a: "up", ar: 2, ao: 6, aw: "glock", av: 0.028, dr: ["..h...h...h...h."], dv: 0.25, echo: 0.32 },
    final: { key: "Dm", v7: 1, h: "3", hw: "pulse12", hv: 0.075, a: "up", ar: 1, ao: 4, aw: "pulse12", av: 0.02, dr: ["k...k.k.k...k.k.", "....s.......s...", "h.h.h.h.h.h.h.h."], fill: ["k...k.k.k.......", "....s.....s.ssss", "h.h.h.h.h.h....."], dv: 0.5, echo: 0.12 },
    credits: { key: "C", h: "3", hw: "triangle", hv: 0.075, a: "alb", ar: 2, ao: 4, aw: "pulse12", av: 0.028, dr: ["k.......k.......", "....S.......S...", "..h...h...h...h."], dv: 0.35, echo: 0.25 },
    night: { key: "G", h: "echo", hd: 3, hw: "sine", hv: 0.055, pad: 1, pw: "sine", pv: 0.022, echo: 0.36 },
    rome: { key: "G mix", ch: "G C G G C F G C F D G G", h: "3", hw: "triangle", hv: 0.075, a: "alb", ar: 2, ao: 4, aw: "pulse12", av: 0.03, dr: ["k.......k.......", "h.hhh.hhh.hhh.hh"], dv: 0.3, echo: 0.2 },
    dc: { key: "Bb", h: "3", hw: "pulse12", hv: 0.075, dr: ["k.......k.......", "s..ss.s.s..ss.s."], fill: ["k.......k.......", "s.s.s.s.ssssssss"], dv: 0.4, echo: 0.12 },
    south: { key: "Em", h: "pad", hw: "sine", hv: 0.028, echo: 0.4, ed: 4 },
    cal: { key: "E dor", cw: 8, ch: "Em7 A7", h: "6", hw: "triangle", hv: 0.065, dr: ["k.....k...k.....", "....s.......s...", "h.hhh.hhh.hhh.hh"], dv: 0.4, echo: 0.1 },
    victory: { key: "Cm", h: "G4 G4 G4 G4 - - Eb4 - F4 - G4 - F4 E4 - - - - . .", hw: "pulse12", hv: 0.09, dr: ["k.k.k.k.....k...k...k.k.....k...", "c..........................c...."], dv: 0.45, echo: 0.1 },
  };
  // ---- tables ----------------------------------------------------------------------------------------
  // [attack, decay time, sustain fraction, release]
  const ENV = { pluck: [0.004, 0.14, 0.72, 0.05], soft: [0.012, 0.3, 0.85, 0.07], bass: [0.004, 0.25, 0.85, 0.04], pad: [0.16, 0.5, 0.8, 0.35],
    bell: [0.002, 0.5, 0, 0.2], stac: [0.003, 0.08, 0.35, 0.03], organ: [0.025, 0.2, 0.95, 0.22], arp: [0.003, 0.09, 0.45, 0.04] };
  const pulse = (d) => { const re = [0], im = [0]; for (let n = 1; n <= 40; n++) { re.push(Math.sin(2 * Math.PI * n * d) / (Math.PI * n)); im.push((1 - Math.cos(2 * Math.PI * n * d)) / (Math.PI * n)); } return [re, im]; };
  const sines = (a) => [[0].concat(a.map(() => 0)), [0].concat(a)];
  const WAVES = { pulse25: pulse(0.25), pulse12: pulse(0.125), soft: sines([1, 0.25, 0.08, 0.03]), organ: sines([1, 0.6, 0.25, 0.3, 0.1, 0.12, 0, 0.06]), glock: sines([1, 0, 0, 0.45, 0, 0, 0, 0, 0, 0.2]) };
  const RMS = { square: 1, triangle: 0.577, sine: 0.707, sawtooth: 0.577 };
  for (const k in WAVES) { // same normalisation WebAudio applies: peak of one cycle = 1
    const [re, im] = WAVES[k], N = 512, y = new Float64Array(N); let pk = 0, s = 0;
    for (let i = 0; i < N; i++) { let v = 0; for (let n = 1; n < re.length; n++) v += re[n] * Math.cos(2 * Math.PI * n * i / N) + im[n] * Math.sin(2 * Math.PI * n * i / N); y[i] = v; pk = Math.max(pk, Math.abs(v)); }
    for (let i = 0; i < N; i++) s += (y[i] / pk) ** 2; RMS[k] = Math.sqrt(s / N);
  }
  const MODES = { maj: [0, 2, 4, 5, 7, 9, 11], m: [0, 2, 3, 5, 7, 8, 10], phr: [0, 1, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], lyd: [0, 2, 4, 6, 7, 9, 11], mix: [0, 2, 4, 5, 7, 9, 10] };
  const QUAL = { "": [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], aug: [0, 4, 8], sus4: [0, 5, 7], sus2: [0, 2, 7], "7": [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], "6": [0, 4, 7, 9] };
  const PAT = { up: [0, 1, 2, 3], down: [3, 2, 1, 0], ud: [0, 1, 2, 3, 2, 1], alb: [0, 2, 1, 2] };
  const PRI = { "3": [3, 4, 5, 8, 9, 7], "6": [8, 9, 7, 5, 3, 4], "3u": [-3, -4, -5, -8, -9] };
  const DEF = { key: "C", lo: 0, bo: 0, ho: 0, hd: 3, pc: 62, cw: 4, ar: 2, ao: 5, dv: 0.5, echo: 0.15, ed: 3 };
  const VARIANT_OF = { early: "morning", morning: "morning", afternoon: "day", day: "day", evening: "evening", night: "night", late: "night", snow: "snow" };
  const mkChord = (r, iv) => ({ r, iv, pcs: iv.map((i) => (r + i) % 12), k: r + ":" + iv.join(",") });
  function scaleOf(key) { const m = /^([A-G][#b]?)(m?)(?: (\w+))?$/.exec(key); const t = pcOf(m[1]); return MODES[m[3] || (m[2] ? "m" : "maj")].map((i) => (t + i) % 12); }
  function autoChord(pc, sc, v7) {
    const i = sc.indexOf(pc); if (i < 0) return mkChord(pc, QUAL[""]);
    let third = (sc[(i + 2) % 7] - pc + 12) % 12; const fifth = (sc[(i + 4) % 7] - pc + 12) % 12;
    if (v7 && i === 4 && third === 3) third = 4; // harmonic-minor dominant
    return mkChord(pc, [0, third, fifth]);
  }
  function parseChord(t) { const m = /^([A-G][#b]?)(.*)$/.exec(t); return mkChord(pcOf(m[1]), QUAL[m[2]] || QUAL[""]); }
  function diat(m, steps, sc) { let x = m, n = Math.abs(steps); const d = Math.sign(steps); while (n > 0) { x += d; if (sc.indexOf(((x % 12) + 12) % 12) >= 0) n--; } return x; }
  function lengthOf(arr, i) { let n = 1; while (arr[i + n] === "-") n++; return n; }
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  // ---- compile a track arrangement into a per-16th event table (done once per track/variant) -----
  const CACHE = {};
  function compile(name, vn) {
    const ck = name + "|" + vn; if (CACHE[ck]) return CACHE[ck];
    const T = TR[name], base = ARR[name] || {}, X = Object.assign({}, DEF, base, (base.var && base.var[vn]) || {});
    const sq = T.w === "square", mel = parse(T.mel), bass = parse(T.bass), ml = mel.length, bl = bass.length;
    const L8 = T.once ? ml : Math.min(512, (ml * bl) / gcd(ml, bl)), L = L8 * 2, sc = scaleOf(X.key);
    const ev = []; for (let i = 0; i < L; i++) ev.push([]);
    const V = [], voice = (tag, w, rms, env, vib, wet) => (V.push({ tag, w, amp: rms / (RMS[w] || 0.6), env, vib, wet }), V.length - 1);
    // chords, one per eighth
    const ch = new Array(L8), cw = X.cw;
    if (X.ch) { const toks = parse(X.ch); let prev = null; for (let w = 0, n = 0; w < L8; w += cw, n++) { const t = toks[n % toks.length]; const c = t === "." ? null : t === "-" ? prev : parseChord(t); prev = c; for (let i = w; i < w + cw && i < L8; i++) ch[i] = c; } }
    else {
      let held = null;
      for (let w = 0; w < L8; w += cw) {
        let c, st = held;
        const t0 = bass[w % bl]; if (t0 === ".") st = null;
        c = st;
        for (let i = w; i < w + cw && i < L8; i++) { const t = bass[i % bl]; if (t !== "-" && t !== ".") { c = autoChord(midi(t) % 12, sc, X.v7); break; } }
        for (let i = w; i < w + cw && i < L8; i++) { const t = bass[i % bl]; if (t === ".") held = null; else if (t !== "-") held = autoChord(midi(t) % 12, sc, X.v7); ch[i] = c; }
      }
    }
    const line = (toks, vi, oct, gate) => { for (let i = 0; i < L8; i++) { const t = toks[i % toks.length]; if (t === "-" || t === ".") continue; const m = midi(t); if (m == null) continue; ev[2 * i].push([vi, hz(m + oct), lengthOf(toks, i % toks.length) * 2 * gate]); } };
    // lead + bass: the original lines
    const lw = X.lw || (sq ? "square" : "triangle");
    line(mel, voice("l", lw, X.lv || (sq ? 0.27 : 0.25), X.le || (sq ? "pluck" : "soft"), X.vib != null ? X.vib : sq ? 8 : 12, 1), 12 * X.lo, 0.95);
    line(bass, voice("b", X.bw || "triangle", X.bv || 0.29, X.be || "bass", 0, 0), 12 * X.bo, 0.9);
    // pad: held guide tones of each chord
    const padOut = (vi) => {
      let cur = null, st = 0;
      const emit = (c, s, n) => { const iv = c.iv, tones = iv.length > 3 ? [iv[1], iv[3]] : [iv[1], iv[2]]; for (const d of tones) { let m = c.r + d; while (m < X.pc - 6) m += 12; while (m >= X.pc + 6) m -= 12; ev[2 * s].push([vi, hz(m), n * 2 * 0.98]); } };
      for (let i = 0; i < L8; i++) { const k = ch[i] ? ch[i].k : null; if (k !== (cur ? cur.k : null)) { if (cur) emit(cur, st, i - st); cur = ch[i]; st = i; } }
      if (cur) emit(cur, st, L8 - st);
    };
    if (X.h) {
      const hw = X.hw || (sq ? "pulse12" : "triangle");
      if (X.h === "pad") padOut(voice("h", hw, X.hv || 0.04, "pad", 0, 1));
      else if (X.h === "echo") { const vi = voice("h", hw, X.hv || 0.06, sq ? "pluck" : "soft", 0, 1); for (let i = 0; i < L8; i++) { const t = mel[i % ml]; const m = midi(t); if (m == null) continue; ev[2 * ((i + X.hd) % L8)].push([vi, hz(m + X.ho), lengthOf(mel, i % ml) * 2 * 0.9]); } }
      else if (PRI[X.h]) {
        const vi = voice("h", hw, X.hv || 0.07, sq ? "pluck" : "soft", sq ? 0 : 8, 1); let prev = null;
        for (let i = 0; i < L8; i++) {
          const m = midi(mel[i % ml]); if (m == null) continue;
          const len = lengthOf(mel, i % ml), c = ch[i], ct = !!c && c.pcs.indexOf(m % 12) >= 0;
          if (!ct && len === 1 && prev && prev.end === i) { prev.e[2] += 2 * 0.95; prev.end = i + 1; continue; } // passing tone: hold the harmony
          let h = null;
          if (ct) for (const d of PRI[X.h]) { const x = m - d; if (c.pcs.indexOf(((x % 12) + 12) % 12) >= 0) { h = x; break; } }
          if (h == null) h = diat(m, X.h === "6" ? -5 : X.h === "3u" ? 2 : -2, sc);
          const e = [vi, hz(h + X.ho), len * 2 * 0.95]; ev[2 * i].push(e); prev = { e, end: i + len };
        }
      } else line(parse(X.h), voice("h", hw, X.hv || 0.07, sq ? "pluck" : "soft", 0, 1), X.ho, 0.95);
    }
    if (X.pad) padOut(voice("p", X.pw || "soft", X.pv || 0.03, "pad", 0, 1));
    if (X.a) {
      const aw = X.aw || "pulse12", vi = voice("a", aw, X.av || 0.03, aw === "glock" ? "bell" : "arp", 0, 1), pat = PAT[X.a]; let k = 0;
      for (let s = 0; s < L; s += X.ar) {
        if (s % 16 === 0) k = 0; const c = ch[s >> 1]; if (!c) { k++; continue; }
        const r = 12 * (X.ao + 1) + c.r, iv = c.iv, tones = [r, r + iv[1], r + iv[2], iv.length > 3 ? r + iv[3] : r + 12];
        ev[s].push([vi, hz(tones[pat[k++ % pat.length]]), X.ar * (aw === "glock" ? 1.6 : 0.8)]);
      }
    }
    if (X.dr) {
      const lines = [].concat(X.dr).map((s) => s.replace(/[\s|]/g, "")), fill = X.fill && L >= 32 ? [].concat(X.fill).map((s) => s.replace(/[\s|]/g, "")) : null;
      for (let s = 0; s < L; s++) { const f = fill && s >= L - 16; for (const ln of f ? fill : lines) { const c = f ? ln[s - (L - 16)] : T.once && s >= ln.length ? "" : ln[s % ln.length]; if (c && c !== ".") ev[s].push([-1, c, 0]); } }
    }
    const C = { name, v: vn, bpm: X.bpm || T.bpm, spb: 60 / (X.bpm || T.bpm) / 4, L, ev, V, once: !!T.once, echo: X.echo, ed: X.ed, dv: X.dv };
    return (CACHE[ck] = C);
  }
  function variantFor(name, slot) {
    const vars = ARR[name] && ARR[name].var; if (!vars) return "day";
    let v = VARIANT_OF[slot] || "day";
    if (A.season === "snow" && vars.snow && (v === "morning" || v === "day")) v = "snow";
    if (v !== "day" && !vars[v]) v = v === "night" && vars.evening ? "evening" : "day";
    return v;
  }
  // ---- engine: one per AudioContext (the live one, or an OfflineAudioContext for render) -------------
  const RES = new WeakMap();
  function res(ac) {
    let R = RES.get(ac); if (R) return R;
    R = { w: {}, curves: {} };
    for (const k in WAVES) R.w[k] = ac.createPeriodicWave(new Float32Array(WAVES[k][0]), new Float32Array(WAVES[k][1]));
    const n = ac.sampleRate * 2; R.noise = ac.createBuffer(1, n, ac.sampleRate); const d = R.noise.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    RES.set(ac, R); return R;
  }
  function vibCurve(R, cyc, depth) { const k = cyc + ":" + depth; let c = R.curves[k]; if (c) return c; const N = cyc * 16 + 1; c = new Float32Array(N); for (let i = 0; i < N; i++) c[i] = depth * Math.min(1, i / 24) * Math.sin((2 * Math.PI * i) / 16); return (R.curves[k] = c); }
  function makeEngine(ac, dest, off, solo) {
    const g = () => ac.createGain(), E = { ac, R: res(ac), off, solo, S: null, xs: null, xsEnd: 0, step: 0, nextT: 0, pend: null };
    E.out = g(); E.duck = g(); E.hp = ac.createBiquadFilter(); E.lp = ac.createBiquadFilter();
    E.hp.type = "highpass"; E.hp.frequency.value = 10; E.hp.Q.value = 0; E.lp.type = "lowpass"; E.lp.frequency.value = 18000; E.lp.Q.value = 0;
    E.out.connect(E.duck); E.duck.connect(E.hp); E.hp.connect(E.lp); E.lp.connect(dest);
    E.ein = g(); E.dl = ac.createDelay(2); E.elp = ac.createBiquadFilter(); E.efb = g(); E.eout = g();
    E.elp.frequency.value = 2600; E.efb.gain.value = 0.3; E.eout.gain.value = 0.55; E.dl.delayTime.value = 0.3;
    E.ein.connect(E.dl); E.dl.connect(E.elp); E.elp.connect(E.efb); E.efb.connect(E.dl); E.elp.connect(E.eout); E.eout.connect(E.out);
    return E;
  }
  function slot(E, name, v, t, fadeIn) {
    const ac = E.ac, C = compile(name, v), S = { E, C, v, name, sb: ac.createGain(), wet: ac.createGain(), dry: ac.createGain(), snd: ac.createGain(), snF: ac.createBiquadFilter(), hatF: ac.createBiquadFilter() };
    S.sb.connect(E.out); S.wet.connect(S.sb); S.dry.connect(S.sb); S.wet.connect(S.snd); S.snd.connect(E.ein); S.snd.gain.value = C.echo;
    S.snF.type = "bandpass"; S.snF.frequency.value = 1800; S.snF.Q.value = 0.6; S.snF.connect(S.dry);
    S.hatF.type = "highpass"; S.hatF.frequency.value = 6500; S.hatF.connect(S.dry);
    S.t0 = t; S.fi = fadeIn || 0;
    if (fadeIn) { S.sb.gain.setValueAtTime(0, t); S.sb.gain.linearRampToValueAtTime(1, t + fadeIn); }
    E.dl.delayTime.setTargetAtTime(Math.min(1.2, C.ed * C.spb * 2), t, 0.2);
    return S;
  }
  function retire(E, S, t, dur) {
    // anchor the fade at t with the value the slot has then (ramps start from the previous event)
    const p = S.sb.gain, v = S.fi && t < S.t0 + S.fi ? Math.max(0, (t - S.t0) / S.fi) : 1;
    p.cancelScheduledValues(t); p.linearRampToValueAtTime(v, t); p.linearRampToValueAtTime(0, t + dur);
    if (!E.off) setTimeout(() => { try { S.sb.disconnect(); S.snd.disconnect(); } catch (e) {} }, (t + dur - E.ac.currentTime + 1.5) * 1000);
  }
  function note(S, v, f, t, dur) {
    const E = S.E; if (E.solo && E.solo.indexOf(v.tag) < 0) return;
    const ac = E.ac, o = ac.createOscillator(), g = ac.createGain(), e = ENV[v.env], p = g.gain, pw = E.R.w[v.w];
    if (pw) o.setPeriodicWave(pw); else o.type = v.w;
    o.frequency.value = f;
    const end = t + Math.max(dur, e[0] + 0.02);
    p.setValueAtTime(0, t); p.linearRampToValueAtTime(v.amp, t + e[0]);
    if (e[2] < 1) p.setTargetAtTime(v.amp * e[2], t + e[0], e[1] / 3);
    p.setTargetAtTime(0, end, e[3] / 3);
    if (v.vib && dur > 0.34) { const st = t + 0.16; o.detune.setValueCurveAtTime(vibCurve(E.R, Math.max(1, Math.round((end - st) * 5.5)), v.vib), st, end - st); }
    o.connect(g); g.connect(v.wet ? S.wet : S.dry); o.start(t); o.stop(end + e[3] * 2 + 0.02);
  }
  function hit(S, c, t) {
    const E = S.E; if (E.solo && E.solo.indexOf("d") < 0) return;
    const ac = E.ac, dv = S.C.dv, g = ac.createGain(), p = g.gain;
    if (c === "k" || c === "t") {
      const o = ac.createOscillator(), f0 = c === "k" ? 150 : 190, f1 = c === "k" ? 42 : 95;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + (c === "k" ? 0.11 : 0.16));
      p.setValueAtTime(0, t); p.linearRampToValueAtTime((c === "k" ? 0.85 : 0.5) * dv, t + 0.004); p.setTargetAtTime(0, t + 0.02, c === "k" ? 0.05 : 0.07);
      o.connect(g); g.connect(S.dry); o.start(t); o.stop(t + 0.4); return;
    }
    if (c === "r") { const o = ac.createOscillator(); o.type = "square"; o.frequency.value = 1650; p.setValueAtTime(0.06 * dv, t); p.setTargetAtTime(0, t + 0.002, 0.006); o.connect(g); g.connect(S.dry); o.start(t); o.stop(t + 0.06); return; }
    const src = ac.createBufferSource(); src.buffer = E.R.noise;
    // [level, time constant, filter, length]
    const N = { s: [0.5, 0.045, S.snF, 0.25], S: [0.3, 0.07, S.snF, 0.35], h: [0.4, 0.016, S.hatF, 0.1], o: [0.3, 0.08, S.hatF, 0.4], j: [0.32, 0.03, S.hatF, 0.18], c: [0.14, 0.4, S.hatF, 1.8] }[c];
    if (!N) return;
    p.setValueAtTime(0, t); p.linearRampToValueAtTime(N[0] * dv, t + 0.002); p.setTargetAtTime(0, t + 0.004, N[1]);
    if (c === "j") { p.setValueAtTime(N[0] * dv * 0.7, t + 0.035); p.setTargetAtTime(0, t + 0.037, N[1]); }
    src.connect(g); g.connect(N[2]); src.start(t, Math.random() * (1.9 - N[3]), N[3]);
  }
  function playStep(S, list, t, spb) { for (let k = 0; k < list.length; k++) { const e = list[k]; if (e[0] < 0) hit(S, e[1], t); else note(S, S.C.V[e[0]], e[1], t, e[2] * spb); } }
  function startTrack(E, name, v, t) {
    if (E.S) retire(E, E.S, t, 0.25); if (E.xs) retire(E, E.xs, t, 0.25);
    E.S = slot(E, name, v, t, 0); E.xs = null; E.step = 0; E.nextT = t; E.pend = null;
  }
  function pump(E, until) {
    while (E.S && E.nextT < until) {
      const t = E.nextT;
      if (E.pend && E.step % 16 === 0) { // variant change: crossfade over one bar, both arrangements in step
        const old = E.S, bar = 16 * old.C.spb; E.S = slot(E, old.name, E.pend, t, bar * 0.5); retire(E, old, t, bar);
        if (E.xs) retire(E, E.xs, t, 0.1); E.xs = old; E.xsEnd = E.step + 16; E.pend = null; if (!E.off) A.variant = E.S.v;
      }
      const S = E.S, C = S.C;
      if (E.off || !A.muted) { playStep(S, C.ev[E.step % C.L], t, C.spb); if (E.xs) playStep(E.xs, E.xs.C.ev[E.step % E.xs.C.L], t, C.spb); }
      if (E.xs && E.step + 1 >= E.xsEnd) E.xs = null;
      E.nextT += C.spb; E.step++;
      if (C.once && E.step >= C.L) { E.S = null; if (!E.off) A.current = null; }
    }
  }
  function tick() {
    if (!ctx || !E.S) return;
    const now = ctx.currentTime;
    if (E.nextT < now - 0.1) { while (E.S && E.nextT < now) { E.nextT += E.S.C.spb; E.step++; if (E.S.C.once && E.step >= E.S.C.L) { E.S = null; A.current = null; } } } // fell behind (throttled tab): skip, don't burst
    pump(E, now + (typeof document !== "undefined" && document.hidden ? 1.1 : 0.15));
  }
  function ensure() {
    if (ctx) return;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); master = ctx.createGain(); master.gain.value = 0.26; master.connect(ctx.destination);
      meter = ctx.createAnalyser(); meter.fftSize = 1024; master.connect(meter); // A.level(): is sound actually going out (tests, ?audiodebug)
      musicG = ctx.createGain(); sfxG = ctx.createGain(); ambG = ctx.createGain(); musicG.connect(master); sfxG.connect(master); ambG.connect(master);
      musicG.gain.value = vols[0]; sfxG.gain.value = vols[1]; ambG.gain.value = vols[2]; E = makeEngine(ctx, musicG, false, null); } catch (e) { ctx = null; }
  }
  // ---- public ------------------------------------------------------------------------------------------
  A.setVolumes = function (m, s, a) { vols = [m, s, a == null ? vols[2] : a]; if (musicG) { musicG.gain.value = vols[0]; sfxG.gain.value = vols[1]; ambG.gain.value = vols[2]; } if (window.AMB && AMB.sync) AMB.sync(); };
  A.volumes = () => vols.slice();
  let meter = null; const mbuf = new Float32Array(1024);
  A.level = () => { if (!meter) return 0; meter.getFloatTimeDomainData(mbuf); let s = 0; for (let i = 0; i < mbuf.length; i++) s += mbuf[i] * mbuf[i]; return Math.round(Math.sqrt(s / mbuf.length) * 1e4) / 1e4; };
  A.state = () => ({ ctx: ctx ? ctx.state : "none", track: A.current, muted: A.muted, vols: vols.slice(), level: A.level() });
  // iOS leaves an "interrupted" context after a call or an app switch; and Safari only lets sound start inside a real
  // tap or key press, so the first one also plays one silent sample (that is what actually opens the speaker)
  let primed = false;
  A.unlock = function () {
    ensure(); if (!ctx) return;
    if (ctx.state !== "running" && ctx.state !== "closed") ctx.resume();
    if (!primed) { try { const b = ctx.createBuffer(1, 1, 22050), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0); primed = ctx.state === "running"; } catch (e) {} }
  };
  // a phone's ringer switch on silent mutes web audio unless the page says it is playing media, like a game
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch (e) {}
  // the taps that count as a user gesture for audio (touch controls send their own key events, which may not)
  for (const t of ["touchend", "pointerup", "click", "keydown"]) window.addEventListener(t, () => A.unlock(), { capture: true, passive: true });
  A.ctx = function () { ensure(); return ctx; };
  A.ambBus = function () { ensure(); return ambG; };
  A.play = function (name, opts) {
    ensure(); if (!ctx) return;
    if (opts && opts.variant) A.setVariant(opts.variant);
    if (A.current === name) return;
    if (!TR[name]) return;
    A.current = name; const v = variantFor(name, A.slot); A.variant = v;
    startTrack(E, name, v, ctx.currentTime + 0.05);
    if (!timer) timer = setInterval(tick, 50);
  };
  A.stop = function () { if (E && E.S) { const t = ctx.currentTime; retire(E, E.S, t, 0.08); if (E.xs) retire(E, E.xs, t, 0.08); E.S = E.xs = null; } A.current = null; };
  A.setVariant = function (slot) {
    if (slot) A.slot = slot;
    if (!E || !E.S || !A.current) return;
    const v = variantFor(A.current, A.slot);
    if (v !== (E.pend || E.S.v)) E.pend = v === E.S.v ? null : v;
  };
  A.slotForHour = (h) => { h = ((h % 24) + 24) % 24; return h < 1 ? "night" : h < 5 ? "late" : h < 8 ? "early" : h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night"; };
  A.setHour = (h) => A.setVariant(A.slotForHour(h));
  A.setSeason = function (s) { A.season = s || null; A.setVariant(); };
  A.duck = function (x, tc) { if (!E) return; E.duck.gain.setTargetAtTime(1 - Math.max(0, Math.min(0.8, x || 0)), ctx.currentTime, tc || 0.6); };
  A.radio = function (on) { if (!E) return; const t = ctx.currentTime; E.hp.frequency.setTargetAtTime(on ? 380 : 10, t, 0.05); E.lp.frequency.setTargetAtTime(on ? 2600 : 18000, t, 0.05); };
  A._compile = compile; // tools / tests
  A.tracks = () => Object.keys(TR);
  A.variants = (name) => ["day"].concat(Object.keys((ARR[name] && ARR[name].var) || {}));
  A.info = function (name, v) { const C = compile(name, v || "day"); return { name, variant: C.v, bpm: C.bpm, steps: C.L, loopSec: C.L * C.spb, once: C.once, voices: C.V.map((x) => x.tag + ":" + x.w).concat(C.ev.some((l) => l.some((e) => e[0] < 0)) ? ["d:noise"] : []) }; };
  // Offline render through the same engine. solo = voice letters to keep (l lead, b bass, h harmony,
  // p pad, a arp, d drums). changes = [[sec, slot], ...] exercises the bar-aligned crossfade.
  A.render = function (name, o) {
    o = o || {}; const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OC || !TR[name]) return Promise.reject(new Error("no render"));
    const v = o.variant ? variantFor(name, o.variant) : "day", C = compile(name, v), loop = C.L * C.spb;
    const sec = o.seconds || Math.min(240, loop * (C.once ? 1 : o.loops || 1) + 2), rate = o.rate || 44100;
    const oc = new OC(1, Math.ceil(sec * rate), rate), OE = makeEngine(oc, oc.destination, true, o.solo || null);
    startTrack(OE, name, v, 0.02);
    for (const [at, sl] of (o.changes || []).slice().sort((a, b) => a[0] - b[0])) { pump(OE, at); const nv = variantFor(name, sl); if (OE.S && nv !== OE.S.v) OE.pend = nv; }
    pump(OE, sec - (C.once ? 0 : 1.5));
    return oc.startRendering();
  };
  A.sfx = function (name) {
    ensure(); if (!ctx || A.muted) return;
    const t = ctx.currentTime;
    const seq = {
      cursor: [[880, 0.04, "square", 0.15]], ok: [[660, 0.05, "square", 0.2], [990, 0.07, "square", 0.2]], back: [[440, 0.06, "square", 0.18]],
      hit: [[180, 0.06, "square", 0.35], [90, 0.08, "square", 0.3]], crit: [[300, 0.05, "square", 0.35], [120, 0.12, "square", 0.35]],
      heal: [[523, 0.07, "triangle", 0.5], [659, 0.07, "triangle", 0.5], [784, 0.12, "triangle", 0.5]],
      item: [[784, 0.08, "square", 0.2], [1046, 0.08, "square", 0.2], [1318, 0.14, "square", 0.2]],
      door: [[220, 0.05, "triangle", 0.5], [165, 0.09, "triangle", 0.5]], step: [[120, 0.02, "triangle", 0.2]],
      alarm: [[880, 0.15, "square", 0.25], [660, 0.15, "square", 0.25], [880, 0.15, "square", 0.25], [660, 0.15, "square", 0.25]],
      phone: [[1200, 0.08, "square", 0.15], [0, 0.04], [1200, 0.08, "square", 0.15], [0, 0.3], [1200, 0.08, "square", 0.15], [0, 0.04], [1200, 0.08, "square", 0.15]],
      static: [["noise", 0.4]], encounter: [[220, 0.06, "square", 0.3], [330, 0.06, "square", 0.3], [440, 0.06, "square", 0.3], [660, 0.12, "square", 0.3]],
      levelup: [[523, 0.08, "square", 0.2], [659, 0.08, "square", 0.2], [784, 0.08, "square", 0.2], [1046, 0.2, "square", 0.2]],
      magic: [[600, 0.05, "triangle", 0.4], [900, 0.05, "triangle", 0.4], [1200, 0.08, "triangle", 0.4]], die: [[200, 0.1, "square", 0.3], [150, 0.1, "square", 0.3], [100, 0.2, "square", 0.3]],
    }[name];
    if (!seq) return;
    let at = t;
    for (const s of seq) {
      if (s[0] === "noise") { const len = s[1], buf = ctx.createBuffer(1, ctx.sampleRate * len, ctx.sampleRate), d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const src = ctx.createBufferSource(), g = ctx.createGain(); g.gain.value = 0.4; src.buffer = buf; src.connect(g); g.connect(sfxG || master); src.start(at); at += len; continue; }
      if (s[0]) tone(s[0], at, s[1], s[2], s[3]); at += s[1];
    }
  };
  function tone(f, t, dur, type, vol, dest) {
    if (!f || !ctx) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur);
    o.connect(g); g.connect(dest || sfxG || master); o.start(t); o.stop(t + dur + 0.02);
  }
})();

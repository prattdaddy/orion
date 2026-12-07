// ORION Retro — ambience beds. Everything is synthesized with WebAudio (no audio files). Load after audio.js;
// beds play through AUDIO's context on their own bus (ambience volume = AUDIO.setVolumes(m, s, amb)).
//
// API:  AMB.set(bed, level = 1, fade = 1.5)      one bed up/down/off (level 0 fades it out and frees it)
//       AMB.mix(spec, fade = 2)                  replace the whole mix; beds not named fade out.
//            spec: "diner+hum60", "rain:0.6+traffic", ["wind", ["sea", 0.5]], {wind: 1}, "none" / null
//       AMB.stop(fade = 1)                       everything out
//       AMB.forSlot(map.amb, slot)               -> spec string for a slot from {any, early, morning, ...}
//       AMB.setVolume(0..1)  AMB.muted = bool; AMB.sync()   (AUDIO.muted also silences ambience)
//       AMB.thunder(delaySec)                    one thunder roll after a lightning flash (weather.js)
//       AMB.beds()  AMB.levels()  AMB.active()  AMB.render(spec, seconds) -> Promise<AudioBuffer> (offline, for tools)
// Loud beds duck the music a little (AUDIO.duck); quiet ones leave it alone.
(function () {
  const AU = window.AUDIO;
  const M = (window.AMB = { muted: false });
  const want = {}, live = {};
  let mbus = null, timer = null, wasOn = false;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // ---- shared noise -------------------------------------------------------------------------------------
  const RES = new WeakMap();
  function res(ac) {
    let R = RES.get(ac); if (R) return R;
    const sr = ac.sampleRate, mk = (sec) => ac.createBuffer(1, Math.floor(sr * sec), sr);
    const w = mk(3), p = mk(4), b = mk(4), wd = w.getChannelData(0), pd = p.getChannelData(0), bd = b.getChannelData(0);
    for (let i = 0; i < wd.length; i++) wd[i] = Math.random() * 2 - 1;
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0, last = 0;
    for (let i = 0; i < pd.length; i++) { // Kellet pink, leaky-integrated brown
      const x = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + x * 0.0555179; b1 = 0.99332 * b1 + x * 0.0750759; b2 = 0.969 * b2 + x * 0.153852; b3 = 0.8665 * b3 + x * 0.3104856; b4 = 0.55 * b4 + x * 0.5329522; b5 = -0.7616 * b5 - x * 0.016898;
      pd[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + x * 0.5362) * 0.11; b6 = x * 0.115926;
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = last * 3.5;
    }
    // smooth the loop seam of the long buffers
    for (const d of [pd, bd]) { const n = 2048; for (let i = 0; i < n; i++) { const k = i / n; d[d.length - n + i] = d[d.length - n + i] * (1 - k) + d[i] * k; } }
    R = { white: w, pink: p, brown: b }; RES.set(ac, R); return R;
  }
  // ---- building blocks (I = one running bed instance) --------------------------------------------------
  const G = (I, v, to) => { const g = I.ac.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const F = (I, type, f, q, to) => { const n = I.ac.createBiquadFilter(); n.type = type; n.frequency.value = f; if (q != null) n.Q.value = q; if (to) n.connect(to); return n; };
  const N = (I, kind, to) => { const s = I.ac.createBufferSource(); s.buffer = I.R[kind]; s.loop = true; s.connect(to); s.start(I.ac.currentTime, Math.random() * 2); I.srcs.push(s); return s; };
  const O = (I, type, f, to) => { const o = I.ac.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(I.ac.currentTime); I.srcs.push(o); return o; };
  function shot(I, kind, t, dur, to, rate) { const s = I.ac.createBufferSource(); s.buffer = I.R[kind]; if (rate) s.playbackRate.value = rate; s.connect(to); s.start(t, Math.max(0, Math.random() * (s.buffer.duration - dur * (rate || 1) - 0.05)), dur); return s; }
  function blip(g, t, a, peak, tc) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0, t + a, tc); }
  function every(I, key, lo, hi, t0, t1, fn) { let n = I.n[key]; if (n == null || n < t0) n = t0 + rnd(0, hi * 0.5); while (n < t1) { fn(n); n += rnd(lo, hi); } I.n[key] = n; }
  // a vehicle going by: filtered noise swell + a low engine tone with a Doppler drop
  function passBy(I, t, dur, lvl, f, wave, to) {
    const ac = I.ac, g = G(I, 0, to), bp = F(I, "bandpass", 300, 0.8, g), eg = G(I, 0, g), lp = F(I, "lowpass", 380, 0, eg);
    shot(I, "pink", t, dur, bp);
    const o = ac.createOscillator(); o.type = wave || "sawtooth"; o.connect(lp);
    o.frequency.setValueAtTime(f * 1.06, t); o.frequency.setValueAtTime(f * 1.06, t + dur * 0.45); o.frequency.linearRampToValueAtTime(f * 0.93, t + dur * 0.58);
    o.start(t); o.stop(t + dur + 0.05);
    bp.frequency.setValueAtTime(250, t); bp.frequency.linearRampToValueAtTime(950, t + dur * 0.5); bp.frequency.linearRampToValueAtTime(280, t + dur);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lvl, t + dur * 0.5); g.gain.linearRampToValueAtTime(0, t + dur);
    eg.gain.value = 0.5;
  }
  function murmur(I, out, voices, f0, f1, base) { // band-passed noise "voices" with syllable-like envelopes
    const st = [];
    for (let v = 0; v < voices; v++) { const g = G(I, 0, out), bp = F(I, "bandpass", rnd(f0, f1), 1.6, g); N(I, "white", bp); st.push({ g, bp }); }
    if (base) { const lp = F(I, "bandpass", (f0 + f1) / 2, 0.5, G(I, base, out)); N(I, "pink", lp); }
    return (t0, t1) => st.forEach((s, i) => every(I, "m" + i, 0.08, 0.24, t0, t1, (t) => {
      s.g.gain.setTargetAtTime(Math.random() < 0.28 ? 0 : rnd(0.25, 1), t, 0.035);
      if (Math.random() < 0.08) s.bp.frequency.setTargetAtTime(rnd(f0, f1), t, 0.2);
    }));
  }
  function clink(I, t, f, lvl, out) { // two inharmonic partials, fast decay: cup / glass / cutlery
    const g = G(I, 0, out); for (const r of [1, 2.76]) { const o = I.ac.createOscillator(); o.frequency.value = f * r; o.connect(g); o.start(t); o.stop(t + 0.5); }
    blip(g, t, 0.002, lvl, rnd(0.04, 0.1));
  }
  function wind(I, out, lo, hi, gap, whistle, hiss) {
    const g = G(I, 0.6, out), lp = F(I, "lowpass", (lo + hi) / 2, 1, g); N(I, "pink", lp);
    let wg, wf, hg;
    if (whistle) { wg = G(I, whistle, out); wf = F(I, "bandpass", 900, 14, wg); N(I, "white", wf); }
    if (hiss) { hg = G(I, hiss, out); N(I, "white", F(I, "highpass", 3200, 0, hg)); }
    return (t0, t1) => every(I, "gust", gap * 0.5, gap * 1.5, t0, t1, (t) => {
      const k = Math.random(), tc = rnd(0.4, 1.1);
      lp.frequency.setTargetAtTime(lo + k * (hi - lo), t, tc); g.gain.setTargetAtTime(0.35 + k * 0.65, t, tc);
      if (wf) { wf.frequency.setTargetAtTime(rnd(650, 1400), t, tc * 1.5); wg.gain.setTargetAtTime(whistle * (0.2 + k), t, tc); }
      if (hg) hg.gain.setTargetAtTime(hiss * (0.4 + k * 0.8), t, tc);
    });
  }
  function hum(I, out, f, lvl) { O(I, "triangle", f, G(I, 0.5 * lvl, out)); O(I, "sine", f * 2, G(I, 0.3 * lvl, out)); O(I, "sine", f * 3, G(I, 0.07 * lvl, out)); }
  function rain(I, out, cut, dripGap, dripF, lvl) {
    N(I, "pink", F(I, "highpass", 200, 0, F(I, "lowpass", cut, 0, G(I, lvl, out))));
    const dbp = F(I, "bandpass", dripF, 1.4, out);
    return (t0, t1) => every(I, "drip", dripGap * 0.3, dripGap * 1.7, t0, t1, (t) => { const g = G(I, 0, dbp); shot(I, "white", t, 0.012, g, rnd(0.6, 1.5)); blip(g, t, 0.001, rnd(0.2, 0.7), 0.004); });
  }
  const all = (...fs) => (t0, t1) => { for (const f of fs) if (f) f(t0, t1); };
  // ---- the beds. k = loudness trim (measured: every bed sits at its target RMS at level 1), duck = music duck
  const BEDS = {
    rain: { k: 1, duck: 0.08, make: (I, o) => rain(I, o, 2200, 0.12, 3200, 0.55) },
    rain_in: { k: 1, duck: 0.04, make: (I, o) => rain(I, o, 650, 0.22, 1100, 0.6) },
    storm: { k: 1, duck: 0.2, make: (I, o) => { const r = rain(I, o, 4200, 0.07, 3600, 0.85);
      const th = (t0, t1) => every(I, "thunder", 12, 34, t0, t1, (t) => { if (M.extThunder) return; const g = G(I, 0, o), lp = F(I, "lowpass", 160, 0, g); shot(I, "brown", t, 3.9, lp); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(rnd(1.2, 2.5), t + rnd(0.1, 0.5)); g.gain.setTargetAtTime(0, t + 0.6, rnd(0.8, 1.6)); });
      return all(r, th); } },
    wind: { k: 1, duck: 0.03, make: (I, o) => wind(I, o, 280, 900, 2.4, 0, 0) },
    gale: { k: 1, duck: 0.15, make: (I, o) => wind(I, o, 450, 1800, 1.6, 0.18, 0) },
    blizzard: { k: 1, duck: 0.3, make: (I, o) => wind(I, o, 700, 3200, 1, 0.22, 0.3) },
    ice: { k: 1, duck: 0.05, make: (I, o) => { const w = wind(I, o, 250, 750, 2.8, 0.06, 0);
      const cr = (t0, t1) => every(I, "creak", 5, 14, t0, t1, (t) => { const d = rnd(0.4, 1.2), g = G(I, 0, o), bp = F(I, "bandpass", rnd(350, 700), 3, g), s = I.ac.createOscillator(); s.type = "sawtooth"; s.connect(bp);
        let f = rnd(60, 130); s.frequency.setValueAtTime(f, t); for (let k = 1; k <= 6; k++) { f *= rnd(0.85, 1.15); s.frequency.linearRampToValueAtTime(f, t + (d * k) / 6); }
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(rnd(0.3, 0.6), t + 0.05); g.gain.setTargetAtTime(0, t + d * 0.7, 0.08); s.start(t); s.stop(t + d + 0.4); });
      return all(w, cr); } },
    hum60: { k: 1, duck: 0, make: (I, o) => hum(I, o, 60, 1) },
    hvac: { k: 1, duck: 0, make: (I, o) => { N(I, "brown", F(I, "lowpass", 260, 0, G(I, 0.8, o))); N(I, "pink", F(I, "bandpass", 700, 0.8, G(I, 0.12, o))); hum(I, o, 60, 0.12); } },
    server: { k: 1, duck: 0, make: (I, o) => { N(I, "brown", F(I, "lowpass", 300, 0, G(I, 0.7, o))); N(I, "pink", F(I, "bandpass", 1600, 1, G(I, 0.14, o))); O(I, "sine", 2900, G(I, 0.012, o)); O(I, "sine", 3013, G(I, 0.008, o)); hum(I, o, 60, 0.1); } },
    gas: { k: 1, duck: 0, make: (I, o) => { // late-night gas station: tube buzz, cooler compressor, the odd car
      O(I, "sawtooth", 120, F(I, "lowpass", 900, 0, G(I, 0.05, o))); hum(I, o, 60, 0.25); N(I, "brown", F(I, "lowpass", 150, 0, G(I, 0.45, o)));
      return all((t0, t1) => every(I, "car", 9, 26, t0, t1, (t) => passBy(I, t, rnd(3, 5.5), rnd(0.35, 0.7), rnd(55, 85), "sawtooth", o)),
        (t0, t1) => every(I, "thunk", 20, 55, t0, t1, (t) => { const g = G(I, 0, o), s = I.ac.createOscillator(); s.frequency.setValueAtTime(95, t); s.frequency.exponentialRampToValueAtTime(55, t + 0.15); s.connect(g); s.start(t); s.stop(t + 0.5); blip(g, t, 0.004, 0.25, 0.07); })); } },
    diner: { k: 1, duck: 0.15, make: (I, o) => { const m = murmur(I, o, 3, 420, 1000, 0.25);
      const c = (t0, t1) => every(I, "clink", 0.6, 3.4, t0, t1, (t) => { clink(I, t, rnd(2200, 3800), rnd(0.08, 0.2), o); if (Math.random() < 0.3) clink(I, t + rnd(0.08, 0.2), rnd(2200, 3800), rnd(0.05, 0.14), o); });
      const p = (t0, t1) => every(I, "plate", 4, 12, t0, t1, (t) => { const g = G(I, 0, o), s = I.ac.createOscillator(); s.type = "triangle"; s.frequency.value = rnd(650, 900); s.connect(g); s.start(t); s.stop(t + 0.3); blip(g, t, 0.002, 0.12, 0.04); });
      return all(m, c, p); } },
    pub: { k: 1, duck: 0.1, make: (I, o) => { const m = murmur(I, o, 3, 220, 560, 0.3); N(I, "brown", F(I, "lowpass", 200, 0, G(I, 0.25, o)));
      const c = (t0, t1) => every(I, "glass", 2.5, 8, t0, t1, (t) => clink(I, t, rnd(1500, 2500), rnd(0.04, 0.1), o));
      return all(m, c); } },
    market: { k: 1, duck: 0.2, make: (I, o) => { const m = murmur(I, o, 5, 500, 1400, 0.35);
      const c = (t0, t1) => every(I, "clatter", 2, 6, t0, t1, (t) => { const n = 3 + ((Math.random() * 4) | 0); for (let i = 0; i < n; i++) { const g = G(I, 0, F(I, "bandpass", rnd(1200, 2600), 2, o)); shot(I, "white", t + i * rnd(0.05, 0.1), 0.02, g); blip(g, t + i * 0.07, 0.001, rnd(0.2, 0.5), 0.008); } });
      return all(m, c); } },
    traffic: { k: 1, duck: 0.08, make: (I, o) => { N(I, "brown", F(I, "lowpass", 140, 0, G(I, 0.6, o)));
      return (t0, t1) => every(I, "car", 2.5, 9, t0, t1, (t) => passBy(I, t, rnd(2.5, 5), rnd(0.4, 0.9), rnd(50, 95), "sawtooth", o)); } },
    scooter: { k: 1, duck: 0.05, make: (I, o) => (t0, t1) => every(I, "moto", 5, 14, t0, t1, (t) => passBy(I, t, rnd(1.6, 3), rnd(0.5, 0.9), rnd(110, 160), "square", o)) },
    birds: { k: 1, duck: 0, make: (I, o) => (t0, t1) => every(I, "bird", 0.7, 3.4, t0, t1, (t) => {
      const ac = I.ac, s = ac.createOscillator(), g = G(I, 0, o), kind = Math.random(); s.connect(g); let at = t;
      const f0 = rnd(2300, 4200), lvl = rnd(0.25, 0.6);
      const chirp = (fa, fb, d) => { s.frequency.setValueAtTime(fa, at); s.frequency.exponentialRampToValueAtTime(fb, at + d); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(lvl, at + d * 0.25); g.gain.linearRampToValueAtTime(0, at + d); at += d; };
      if (kind < 0.45) { const n = 2 + ((Math.random() * 3) | 0); for (let i = 0; i < n; i++) { chirp(f0, f0 * 1.45, 0.06); at += rnd(0.05, 0.12); } }
      else if (kind < 0.75) { chirp(f0 * 0.8, f0 * 0.75, 0.18); at += 0.07; chirp(f0 * 0.66, f0 * 0.62, 0.22); }
      else { const n = 8 + ((Math.random() * 6) | 0); for (let i = 0; i < n; i++) chirp(i % 2 ? f0 : f0 * 1.15, i % 2 ? f0 * 1.05 : f0 * 1.2, 0.028); }
      s.start(t); s.stop(at + 0.05);
    }) },
    crickets: { k: 1, duck: 0, make: (I, o) => { const cr = [0, 1, 2].map(() => ({ f: rnd(4200, 5200), p: rnd(0.55, 0.85), l: rnd(0.4, 1) }));
      return (t0, t1) => cr.forEach((c, i) => every(I, "c" + i, c.p * 0.9, c.p * 1.1, t0, t1, (t) => {
        const s = I.ac.createOscillator(), g = G(I, 0, o); s.type = "triangle"; s.frequency.value = c.f; s.connect(g);
        const n = 3 + (Math.random() < 0.4 ? 1 : 0); for (let k = 0; k < n; k++) { const a = t + k * 0.024; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(c.l, a + 0.004); g.gain.linearRampToValueAtTime(0, a + 0.014); }
        s.start(t); s.stop(t + n * 0.024 + 0.03);
      })); } },
    static: { k: 1, duck: 0, make: (I, o) => { const g = G(I, 0.3, o); N(I, "white", F(I, "bandpass", 2500, 0.5, g)); hum(I, o, 60, 0.15);
      return all((t0, t1) => every(I, "flick", 0.05, 0.2, t0, t1, (t) => g.gain.setTargetAtTime(rnd(0.12, 0.4), t, 0.02)),
        (t0, t1) => every(I, "crack", 0.04, 0.4, t0, t1, (t) => { const c = G(I, 0, o); shot(I, "white", t, 0.006, c); blip(c, t, 0.0005, rnd(0.3, 0.9), 0.002); })); } },
    church: { k: 1, duck: 0, make: (I, o) => { const d = G(I, 0.3, o); O(I, "sine", 55, d); O(I, "sine", 82.6, G(I, 0.7, d)); O(I, "sine", 110.3, G(I, 0.3, d));
      N(I, "brown", F(I, "lowpass", 200, 0, G(I, 0.5, o))); N(I, "pink", F(I, "bandpass", 900, 0.6, G(I, 0.03, o)));
      return (t0, t1) => every(I, "swell", 7, 14, t0, t1, (t) => d.gain.setTargetAtTime(rnd(0.18, 0.45), t, 2.5)); } },
    sea: { k: 1, duck: 0.1, make: (I, o) => { const g = G(I, 0.3, o), lp = F(I, "lowpass", 400, 0, g); N(I, "pink", lp); const hg = G(I, 0, o); N(I, "white", F(I, "highpass", 2500, 0, hg));
      return (t0, t1) => every(I, "wave", 5, 9, t0, t1, (t) => { const up = rnd(1.6, 2.6), pk = rnd(0.7, 1);
        lp.frequency.setTargetAtTime(rnd(1100, 1800), t, up / 3); lp.frequency.setTargetAtTime(350, t + up, 1.2);
        g.gain.setTargetAtTime(pk, t, up / 3); g.gain.setTargetAtTime(0.3, t + up, 1.3);
        hg.gain.setTargetAtTime(0.12 * pk, t + up * 0.8, 0.3); hg.gain.setTargetAtTime(0, t + up + 0.4, 0.8); }); } },
    engine: { k: 1, duck: 0.1, make: (I, o) => { const g = G(I, 0.5, o); O(I, "sawtooth", 44, F(I, "lowpass", 200, 0, g)); const lfo = G(I, 0.3, g.gain); O(I, "sine", 7.3, lfo);
      N(I, "brown", F(I, "lowpass", 90, 0, G(I, 0.5, o))); } },
    generator: { k: 1, duck: 0.05, make: (I, o) => { const g = G(I, 0.45, o); O(I, "sawtooth", 50, F(I, "lowpass", 420, 0, g)); O(I, "sine", 100, G(I, 0.3, g)); const lfo = G(I, 0.2, g.gain); O(I, "sine", 12.5, lfo);
      N(I, "brown", F(I, "lowpass", 160, 0, G(I, 0.4, o))); } },
    river: { k: 1, duck: 0.05, make: (I, o) => { N(I, "pink", F(I, "highpass", 150, 0, F(I, "lowpass", 1500, 0, G(I, 0.6, o))));
      return (t0, t1) => every(I, "bub", 0.05, 0.25, t0, t1, (t) => { const s = I.ac.createOscillator(), g = G(I, 0, o), f = rnd(300, 900), d = rnd(0.03, 0.08); s.frequency.setValueAtTime(f, t); s.frequency.exponentialRampToValueAtTime(f * 1.6, t + d); s.connect(g); s.start(t); s.stop(t + d + 0.05); blip(g, t, 0.004, rnd(0.08, 0.25), d / 3); }); } },
    fountain: { k: 1, duck: 0.05, make: (I, o) => { const a = G(I, 0.4, o); N(I, "white", F(I, "bandpass", 2200, 0.4, a)); N(I, "pink", F(I, "lowpass", 700, 0, G(I, 0.4, o)));
      return (t0, t1) => every(I, "spl", 0.2, 0.5, t0, t1, (t) => a.gain.setTargetAtTime(rnd(0.3, 0.5), t, 0.1)); } },
    quiet: { k: 1, duck: 0, make: (I, o) => { N(I, "brown", F(I, "lowpass", 160, 0, G(I, 0.6, o))); N(I, "pink", F(I, "bandpass", 300, 0.5, G(I, 0.05, o))); } },
  };
  const ALIAS = { radio: "static", b4hum: "hum60", room: "quiet" };
  // measured trims (see tools note in the E3 landing report): every bed at level 1 lands on its target RMS
  const TRIM = {rain: 0.662, rain_in: 0.603, storm: 0.579, wind: 0.469, gale: 0.524, blizzard: 0.466, ice: 0.395, hum60: 0.14, hvac: 0.331, server: 0.328, gas: 0.36, diner: 0.469, pub: 0.407, market: 0.382, traffic: 0.431, scooter: 0.408, birds: 0.439, crickets: 0.14, static: 0.309, church: 0.158, sea: 0.625, engine: 0.217, generator: 0.223, river: 0.5, fountain: 0.284, quiet: 0.347};
  for (const k in TRIM) if (BEDS[k]) BEDS[k].k = TRIM[k];
  // ---- instances ---------------------------------------------------------------------------------------
  function build(ac, name, dest) {
    const B = BEDS[name], I = { ac, R: res(ac), srcs: [], n: {}, g: ac.createGain() };
    I.g.gain.value = 0; I.g.connect(dest); const o = G(I, B.k, I.g);
    I.ev = B.make(I, o) || null; return I;
  }
  function kill(I) { for (const s of I.srcs) { try { s.stop(); } catch (e) {} } try { I.g.disconnect(); } catch (e) {} }
  const norm = (n) => ALIAS[n] || n;
  function parseSpec(spec) {
    const out = {}; if (!spec || spec === "none") return out;
    const put = (n, l) => { n = norm(String(n).trim()); if (BEDS[n]) out[n] = l == null || isNaN(l) ? 1 : +l; };
    if (typeof spec === "string") spec.split("+").forEach((p) => { const [n, l] = p.split(":"); put(n, l == null ? 1 : parseFloat(l)); });
    else if (Array.isArray(spec)) spec.forEach((p) => (Array.isArray(p) ? put(p[0], p[1]) : put(p, 1)));
    else for (const n in spec) put(n, spec[n]);
    return out;
  }
  function on() { const c = AU.ctx && AU.ctx(); return !!c && !AU.muted && !M.muted && AU.volumes()[2] > 0; }
  function ensureBus() { if (mbus) return mbus; const ac = AU.ctx(); if (!ac) return null; mbus = ac.createGain(); mbus.connect(AU.ambBus()); return mbus; }
  function apply(name, fade) {
    const ac = AU.ctx(), lvl = want[name] || 0, I = live[name], now = ac.currentTime;
    if (I) { const p = I.g.gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(now); else { p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); } p.setTargetAtTime(lvl, now, Math.max(0.05, fade / 3)); I.killAt = lvl > 0 ? 0 : now + fade + 0.3; }
    else if (lvl > 0) { const J = (live[name] = build(ac, name, ensureBus())); J.g.gain.setTargetAtTime(lvl, now, Math.max(0.05, fade / 3)); }
  }
  function duck() { if (!AU.duck) return; let d = 0; if (wasOn) for (const n in want) d = Math.max(d, (BEDS[n].duck || 0) * want[n]); AU.duck(d * Math.min(1, AU.volumes()[2] / 0.7)); }
  function tick() {
    const ac = AU.ctx(); if (!ac) return;
    if (on() !== wasOn) M.sync();
    const now = ac.currentTime, look = typeof document !== "undefined" && document.hidden ? 1.2 : 0.4;
    for (const n in live) { const I = live[n]; if (I.killAt && now > I.killAt) { kill(I); delete live[n]; continue; } if (I.ev) I.ev(now, now + look); }
    if (!Object.keys(live).length && !Object.keys(want).length) { clearInterval(timer); timer = null; }
  }
  function run() { if (!timer) timer = setInterval(tick, 100); }
  // ---- public ------------------------------------------------------------------------------------------
  M.beds = () => Object.keys(BEDS);
  M.levels = () => Object.assign({}, want);
  M.active = () => Object.keys(live);
  M.set = function (name, level, fade) {
    name = norm(name); if (!BEDS[name]) return; level = level == null ? 1 : Math.max(0, Math.min(1.5, +level)); fade = fade == null ? 1.5 : fade;
    if (level > 0) want[name] = level; else delete want[name];
    if (on()) { wasOn = true; apply(name, fade); }
    duck(); run();
  };
  M.mix = function (spec, fade) {
    const next = parseSpec(spec); fade = fade == null ? 2 : fade;
    for (const n in Object.assign({}, want, live)) if (!(n in next)) M.set(n, 0, fade);
    for (const n in next) M.set(n, next[n], fade);
  };
  M.stop = (fade) => M.mix(null, fade == null ? 1 : fade);
  // one roll of thunder, `delay` seconds after a lightning flash (nearer = louder, with a crack). After the
  // first call the storm bed stops making its own random thunder, so flashes and sound stay in step.
  M.thunder = function (delay) {
    M.extThunder = true; if (!on()) return;
    const ac = AU.ctx(), bus = ensureBus(), I = { ac, R: res(ac), srcs: [], n: {} }; delay = Math.max(0, +delay || 0);
    const t = ac.currentTime + delay, k = Math.max(0.3, 1 - delay / 5), g = G(I, 0, bus), lp = F(I, "lowpass", 120 + 450 * k, 0, g);
    shot(I, "brown", t, 3.9, lp); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.9 * k, t + 0.08 + delay * 0.08); g.gain.setTargetAtTime(0, t + 0.5, 0.6 + delay * 0.2);
    if (delay < 1.5) { const c = G(I, 0, bus); shot(I, "white", t, 0.4, F(I, "bandpass", 1100, 0.5, c)); blip(c, t, 0.003, 0.18 * k, 0.07); }
  };
  M.setVolume = (v) => { const a = AU.volumes(); AU.setVolumes(a[0], a[1], v); };
  M.sync = function () { // rebuild or tear down after mute / volume changes
    const ok = on(); wasOn = ok;
    if (!ok) { for (const n in live) { kill(live[n]); delete live[n]; } }
    else for (const n in want) if (!live[n]) apply(n, 0.8);
    duck(); if (Object.keys(want).length) run();
  };
  M.forSlot = function (amb, slot) {
    if (!amb) return null; if (typeof amb === "string") return amb;
    const alt = { early: ["morning"], afternoon: ["day", "morning"], day: ["afternoon", "morning"], late: ["night"], night: ["late"] }[slot] || [];
    for (const k of [slot].concat(alt)) if (amb[k] != null) return amb[k];
    return amb.any != null ? amb.any : null;
  };
  M.render = function (spec, seconds, rate) {
    const OC = window.OfflineAudioContext || window.webkitOfflineAudioContext; seconds = seconds || 20; rate = rate || 44100;
    const oc = new OC(1, Math.ceil(seconds * rate), rate), beds = parseSpec(spec);
    for (const n in beds) { const I = build(oc, n, oc.destination); I.g.gain.value = beds[n]; if (I.ev) I.ev(0, seconds); }
    return oc.startRendering();
  };
})();

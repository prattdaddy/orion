// ORION Retro: the modern look (Settings > Look: Modern). A WebGL pass over the game world only; menus and dialogue are
// drawn on the 2D canvas above it at full resolution, so none of this touches text.
//   POST.init(screen)            -> true when WebGL is there (else the game stays on the classic look)
//   POST.size(W, H, k, cssW, cssH)  world is W x H game pixels, drawn k device pixels per game pixel, shown at cssW x cssH
//   POST.render(world, p)        world = the W x H canvas the field or battle scene was just drawn into;
//                                p = { tod, outdoor, dark, battle, region, t, wx: WX.current() or null, tilt, interior }
//   POST.hide() / POST.show()    the title, cards and the ending draw their own screens on the 2D canvas
// Passes: world (nearest) -> half-res bright pass + blur (bloom) and half-res plain blur (depth) -> one final pass at
// display resolution: crisp pixels, depth blur top and bottom, bloom, colour grade by time of day and weather,
// golden-hour light from the low sun, rain sheen, soft vignette, a whisper of noise against banding.
(function () {
  const POST = (window.POST = { ok: false });
  let gl, cv, prog = {}, tex, mtex, fb = [], quad, Wg = 256, Hg = 224, K = 1, shown = true;
  const VS = "attribute vec2 p; varying vec2 v; void main(){ v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }";
  const BRIGHT = `precision mediump float; varying vec2 v; uniform sampler2D s; uniform float th;
    void main(){ vec3 c = texture2D(s, v).rgb; float l = max(c.r, max(c.g, c.b)); float k = smoothstep(th, th + 0.25, l); gl_FragColor = vec4(c * k, 1.0); }`;
  const COPY = `precision mediump float; varying vec2 v; uniform sampler2D s; void main(){ gl_FragColor = texture2D(s, v); }`;
  const BLUR = `precision mediump float; varying vec2 v; uniform sampler2D s; uniform vec2 d;
    void main(){ vec4 c = texture2D(s, v) * 0.2270270;
      c += (texture2D(s, v + d * 1.3846154) + texture2D(s, v - d * 1.3846154)) * 0.3162162;
      c += (texture2D(s, v + d * 3.2307692) + texture2D(s, v - d * 3.2307692)) * 0.0702703; gl_FragColor = c; }`;
  const FINAL = `precision mediump float; varying vec2 v;
    uniform sampler2D w, bl, dp, mk, ms; uniform vec2 res, sub, wsz; uniform float t; uniform vec2 shv; uniform float shk; uniform float dbg;
    uniform float bloomK, tilt, vig, sat, con, wet, rays, grain, fog, skyK;
    uniform vec3 gain, lift; uniform vec2 sun;
    float h(vec2 q){ return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
    void main(){
      vec2 uv = v + vec2(sub.x / wsz.x, -sub.y / wsz.y); // the camera's fraction of a pixel: smooth scrolling
      vec3 c = texture2D(w, uv).rgb;
      // sun shadows: buildings, trees and lamps (the mask) cast a soft shadow away from the real sun
      if (shk > 0.0) { float m = texture2D(ms, uv - shv).r, self = texture2D(mk, uv).r; c *= 1.0 - shk * m * (1.0 - self); }
      // depth of field: the top and bottom of the frame go soft (the diorama look); the middle stays sharp
      float y = 1.0 - uv.y, band = smoothstep(0.20, 0.0, y) * 0.85 + smoothstep(0.84, 1.0, y) * 0.85;
      c = mix(c, texture2D(dp, uv).rgb, clamp(band * tilt, 0.0, 1.0));
      // rain: the ground darkens a little and catches light (lamps and windows bloom harder off it)
      c *= 1.0 - wet * 0.10;
      vec3 b = texture2D(bl, uv).rgb; c += b * bloomK * (1.0 + wet * 0.8);
      // wet ground mirrors the lights above it: a soft vertical streak under every lamp and lit window
      if (wet > 0.0) { vec3 r = texture2D(bl, uv + vec2(0.0, 0.03)).rgb + texture2D(bl, uv + vec2(0.0, 0.055)).rgb * 0.8 + texture2D(bl, uv + vec2(0.0, 0.085)).rgb * 0.55;
        c += r * wet * 0.55 * vec3(0.95, 0.9, 1.0); }
      // fog lifts the shadows towards a cool grey
      c = mix(c, vec3(0.72, 0.76, 0.80), fog * (0.35 + 0.25 * y));
      // golden hour: a warm wash falling from where the low sun sits
      if (rays > 0.0) { float d = distance(vec2(uv.x * res.x / res.y, y), vec2(sun.x * res.x / res.y, sun.y));
        c += vec3(1.0, 0.62, 0.30) * rays * smoothstep(1.4, 0.0, d) * 0.22; }
      // sky light: the top of the frame a touch cooler and brighter, the bottom a touch warmer (depth without blur)
      c *= mix(vec3(1.03, 1.0, 0.96), vec3(0.98, 1.0, 1.05), 1.0 - y) * skyK + (1.0 - skyK);
      // grade: lift/gain, contrast around mid grey, saturation
      c = lift + c * gain;
      c = (c - 0.5) * con + 0.5;
      float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, sat);
      // vignette, soft and wide
      vec2 q = uv - 0.5; q.x *= res.x / res.y; c *= 1.0 - vig * smoothstep(0.45, 1.05, length(q));
      c += (h(uv * res + t) - 0.5) * grain;
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
      if (dbg > 0.5) gl_FragColor = vec4(texture2D(ms, uv - shv).r, texture2D(mk, uv).r, 0.0, 1.0);
    }`;
  function sh(type, src) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; }
  function program(fs) {
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    const u = {}; return { p, u: (n) => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n))) };
  }
  function texture(filter) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t;
  }
  function target(w, h) {
    const t = texture(gl.LINEAR); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); return { t, f, w, h };
  }
  POST.init = function (screen) {
    try {
      cv = document.createElement("canvas"); cv.id = "post";
      gl = cv.getContext("webgl", { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false, powerPreference: "high-performance" });
      if (!gl) return false;
      prog.bright = program(BRIGHT); prog.blur = program(BLUR); prog.copy = program(COPY); prog.final = program(FINAL);
      quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      tex = texture(gl.NEAREST); mtex = texture(gl.NEAREST);
      screen.parentNode.insertBefore(cv, screen);
      cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); POST.ok = false; screen.style.background = "#000"; cv.style.visibility = "hidden"; }); // back to Classic
      POST.ok = true; return true;
    } catch (e) { console.warn("modern look off:", e.message); POST.ok = false; return false; }
  };
  POST.size = function (W, H, k, cssW, cssH, left, top) {
    if (!POST.ok) return;
    Wg = W; Hg = H; K = k;
    cv.width = W * k; cv.height = H * k; cv.style.width = cssW + "px"; cv.style.height = cssH + "px";
    POST.place(left, top);
    for (const f of fb) { gl.deleteTexture(f.t); gl.deleteFramebuffer(f.f); }
    const hw = Math.max(1, W >> 1), hh = Math.max(1, H >> 1);
    fb = [target(hw, hh), target(hw, hh), target(hw, hh), target(hw, hh)]; // bloom, ping-pong, depth, shadow
  };
  POST.place = function (left, top) { if (cv) { cv.style.left = left + "px"; cv.style.top = top + "px"; } };
  POST.hide = () => { if (cv && shown) { cv.style.visibility = "hidden"; shown = false; } };
  POST.show = () => { if (cv && !shown) { cv.style.visibility = ""; shown = true; } };
  function pass(pr, out, src, setup) {
    gl.useProgram(pr.p); gl.bindFramebuffer(gl.FRAMEBUFFER, out ? out.f : null);
    gl.viewport(0, 0, out ? out.w : cv.width, out ? out.h : cv.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, src); gl.uniform1i(pr.u("s"), 0);
    if (setup) setup(pr);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  function blur2(a, tmp, r) {
    pass(prog.blur, tmp, a.t, (p) => gl.uniform2f(p.u("d"), r / a.w, 0));
    pass(prog.blur, a, tmp.t, (p) => gl.uniform2f(p.u("d"), 0, r / a.h));
  }
  // what the grade does at each time of day (gain is per channel; lift raises the blacks)
  const LOOK = {
    day:   { gain: [1.05, 1.03, 0.99], lift: [0.00, 0.00, 0.01], sat: 1.20, con: 1.09, bloom: 0.30, th: 0.90, vig: 0.20 },
    dawn:  { gain: [1.06, 0.98, 0.96], lift: [0.02, 0.00, 0.03], sat: 1.06, con: 1.04, bloom: 0.45, th: 0.76, vig: 0.30 },
    dusk:  { gain: [1.08, 0.98, 0.92], lift: [0.02, 0.00, 0.03], sat: 1.10, con: 1.06, bloom: 0.50, th: 0.74, vig: 0.34 },
    night: { gain: [0.96, 1.00, 1.08], lift: [0.00, 0.01, 0.03], sat: 0.95, con: 1.10, bloom: 1.25, th: 0.48, vig: 0.42 },
    inside:{ gain: [1.05, 1.02, 0.97], lift: [0.01, 0.00, 0.01], sat: 1.08, con: 1.06, bloom: 0.40, th: 0.86, vig: 0.26 },
    battle:{ gain: [1.03, 1.01, 1.00], lift: [0.00, 0.00, 0.02], sat: 1.12, con: 1.08, bloom: 0.70, th: 0.70, vig: 0.30 },
  };
  POST.render = function (world, p) {
    if (!POST.ok || !world) return;
    p = p || {};
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, world);
    const L = LOOK[p.battle ? "battle" : !p.outdoor ? (p.dark ? "night" : "inside") : p.tod] || LOOK.day;
    const wx = p.wx || null, k = wx ? wx.kind : "clear";
    const rainy = /drizzle|rain|storm|sleet/.test(k), snowy = /snow|blizzard|whiteout/.test(k);
    const wet = p.outdoor && wx ? Math.min(1, (rainy ? 0.7 : 0) + (wx.wet || 0) * 0.4) : 0;
    const fog = p.outdoor && wx ? Math.min(0.5, (k === "fog" ? 0.35 : 0) + Math.max(0, (wx.fog || 0) - 0.15) * 0.4 + (k === "whiteout" ? 0.3 : 0)) : 0;
    let gain = L.gain.slice(), sat = L.sat, con = L.con;
    if (p.outdoor && (rainy || k === "cloud" || (wx && wx.cloud > 0.7))) { sat *= 0.86; gain = [gain[0] * 0.96, gain[1] * 0.98, gain[2] * 1.02]; con *= 0.97; }
    if (p.outdoor && snowy) { gain = [gain[0] * 0.98, gain[1] * 1.0, gain[2] * 1.04]; }
    const clearSky = !rainy && !snowy && k !== "fog" && !(wx && wx.cloud > 0.75);
    const rays = p.outdoor && clearSky && (p.tod === "dusk" || p.tod === "dawn") ? 1 : 0;
    // bloom: bright pass at half res, blurred twice; depth: the plain world at half res, blurred twice
    pass(prog.bright, fb[0], tex, (q) => gl.uniform1f(q.u("th"), L.th));
    blur2(fb[0], fb[1], 1.0); blur2(fb[0], fb[1], 2.0);
    const tilt = p.tilt == null ? 0 : p.tilt;
    if (tilt > 0) { pass(prog.copy, fb[2], tex); blur2(fb[2], fb[1], 1.0); blur2(fb[2], fb[1], 1.6); }
    // shadows: p.mask is a W x H canvas, white where something stands tall; p.sun = { alt, az } of the real sun
    let shk = 0, shx = 0, shy = 0;
    if (p.mask && p.sun && p.outdoor && p.sun.alt > -2) {
      const alt = Math.max(4, p.sun.alt), len = Math.min(13, 3 / Math.tan((alt * Math.PI) / 180) + 2.5), az = (p.sun.az * Math.PI) / 180;
      shx = -Math.sin(az) * len * 1.3; shy = 0.7 * len + 2; // west in the morning, east in the evening, always a little towards us
      shk = (p.tod === "day" ? 0.5 : 0.4) * (rainy || snowy || k === "fog" ? 0.25 : wx && wx.cloud > 0.75 ? 0.45 : 1);
      gl.bindTexture(gl.TEXTURE_2D, mtex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.mask);
      pass(prog.copy, fb[3], mtex); blur2(fb[3], fb[1], 0.7);
    }
    const f = prog.final; gl.useProgram(f.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cv.width, cv.height);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(f.u("w"), 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb[0].t); gl.uniform1i(f.u("bl"), 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, fb[2].t); gl.uniform1i(f.u("dp"), 2);
    gl.uniform2f(f.u("res"), cv.width, cv.height); gl.uniform2f(f.u("sub"), p.sub ? p.sub[0] : 0, p.sub ? p.sub[1] : 0); gl.uniform2f(f.u("wsz"), Wg, Hg); gl.uniform1f(f.u("t"), (p.t || 0) % 1000);
    gl.uniform1f(f.u("bloomK"), L.bloom); gl.uniform1f(f.u("tilt"), tilt); gl.uniform1f(f.u("vig"), L.vig);
    gl.uniform1f(f.u("sat"), sat); gl.uniform1f(f.u("con"), con); gl.uniform1f(f.u("wet"), wet); gl.uniform1f(f.u("fog"), fog);
    gl.uniform1f(f.u("skyK"), p.outdoor ? 1.0 : 0.0); gl.uniform1f(f.u("rays"), rays); gl.uniform1f(f.u("grain"), 0.012);
    gl.uniform3f(f.u("gain"), gain[0], gain[1], gain[2]); gl.uniform3f(f.u("lift"), L.lift[0], L.lift[1], L.lift[2]);
    gl.uniform2f(f.u("sun"), p.sun ? (Math.sin((p.sun.az * Math.PI) / 180) > 0 ? 1.0 : 0.0) : p.tod === "dawn" ? 0.0 : 1.0, 0.0);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, mtex); gl.uniform1i(f.u("mk"), 3);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, fb[3].t); gl.uniform1i(f.u("ms"), 4);
    gl.uniform1f(f.u("shk"), shk); gl.uniform1f(f.u("dbg"), window.POSTDBG ? 1 : 0); gl.uniform2f(f.u("shv"), shx / Wg, -shy / Hg);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.activeTexture(gl.TEXTURE0);
    POST.show();
  };
})();

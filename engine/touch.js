// ORION Retro — landscape touch controls (phones and tablets held sideways).
// The game fills the screen's height; thumbs rest in the side gutters engine.js leaves (resize(), body.land).
// Left: a floating stick that appears under the thumb (push to the rim to run). Right: A and B.
// Input goes in as the same key events the keyboard sends (KEYMAP in engine.js), so nothing else changes.
(function () {
  "use strict";
  if (!("ontouchstart" in window || navigator.maxTouchPoints > 0)) return;
  const body = document.body;
  const host = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.host;
  const buzz = () => { try { if (host) host.postMessage("tap"); else if (navigator.vibrate) navigator.vibrate(8); } catch (e) {} };
  const key = (type, k) => window.dispatchEvent(new KeyboardEvent(type, { key: k, bubbles: true, cancelable: true }));

  const css = document.createElement("style");
  css.textContent = `
  #tc { display: none; position: fixed; inset: 0; z-index: 5; touch-action: none; transition: opacity .6s; }
  body.touch.land #tc { display: block; }
  body.touch.land #pad, body.touch.land #help { display: none !important; }
  #tc.idle { opacity: .45; }
  #tc .zone { position: absolute; left: 0; top: 0; bottom: 0; width: 46%; }
  #tc .base { position: absolute; width: 116px; height: 116px; margin: -58px 0 0 -58px; border-radius: 50%;
    border: 2px solid rgba(244,246,255,.22); background: radial-gradient(circle, rgba(44,64,168,.22), rgba(10,16,70,.30) 70%);
    box-shadow: inset 0 0 0 1px rgba(6,6,26,.5); opacity: .5; transition: opacity .2s; pointer-events: none;
    left: 62px; top: calc(100% - 70px - env(safe-area-inset-bottom)); }
  #tc .base.live { opacity: 1; transition: none; }
  #tc .base.run { border-color: rgba(232,181,58,.55); }
  #tc .knob { position: absolute; left: 50%; top: 50%; width: 50px; height: 50px; margin: -25px 0 0 -25px; border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, rgba(132,148,236,.75), rgba(44,64,168,.65) 60%, rgba(20,26,88,.7));
    border: 2px solid rgba(244,246,255,.45); }
  #tc .btn { position: absolute; border-radius: 50%; display: flex; align-items: center; justify-content: center;
    font: 12px "Press Start 2P", monospace; color: rgba(244,246,255,.8); text-shadow: 1px 1px 0 #06061a;
    border: 2px solid rgba(244,246,255,.3); box-shadow: inset 0 0 0 1px rgba(6,6,26,.5); }
  #tc .btn.on { filter: brightness(1.6); transform: scale(.94); }
  /* both inside the right gutter (the game's menus sit against its right edge). A rests under the thumb at the
     bottom corner, below the Dynamic Island; B sits up and inward, clear of the island's side of the gutter */
  #tc .a { width: 64px; height: 64px; background: rgba(122,42,58,.5); right: 14px; bottom: calc(env(safe-area-inset-bottom) + 8px); }
  #tc .b { width: 50px; height: 50px; background: rgba(58,63,85,.5); font-size: 10px; right: 68px; bottom: calc(env(safe-area-inset-bottom) + 72px); }
  `;
  document.head.appendChild(css);

  const tc = document.createElement("div"); tc.id = "tc";
  tc.innerHTML = '<div class="zone"></div><div class="base"><div class="knob"></div></div><div class="btn b">B</div><div class="btn a">A</div>';
  body.appendChild(tc);
  const zone = tc.querySelector(".zone"), base = tc.querySelector(".base"), knob = tc.querySelector(".knob");

  // fade to a hint when nobody is touching, back to full on any touch
  let idleT = 0;
  const wake = () => { tc.classList.remove("idle"); clearTimeout(idleT); idleT = setTimeout(() => tc.classList.add("idle"), 4000); };
  wake();

  // ---- stick
  const R = 50, DEAD = 0.3, RUN = 0.92;
  const ARROW = { up: "ArrowUp", down: "ArrowDown", left: "ArrowLeft", right: "ArrowRight" };
  let stickId = null, cx = 0, cy = 0, dir = null, running = false;
  function rest() { base.style.left = base.style.top = ""; knob.style.transform = ""; base.classList.remove("live", "run"); }
  function setDir(d) { if (d === dir) return; if (dir) key("keyup", ARROW[dir]); dir = d; if (d) key("keydown", ARROW[d]); }
  function setRun(on) { if (on === running) return; running = on; key(on ? "keydown" : "keyup", "Shift"); base.classList.toggle("run", on); }
  function move(x, y) {
    let dx = x - cx, dy = y - cy; const m = Math.hypot(dx, dy);
    // past the rim the base follows the thumb a little, so a long push never loses the stick
    if (m > R * 1.6) { const k = (m - R * 1.6) / m; cx += dx * k; cy += dy * k; dx = x - cx; dy = y - cy; base.style.left = cx + "px"; base.style.top = cy + "px"; }
    const mm = Math.min(R, Math.hypot(dx, dy)), a = Math.atan2(dy, dx);
    knob.style.transform = `translate(${Math.cos(a) * mm}px, ${Math.sin(a) * mm}px)`;
    const n = mm / R;
    if (n < DEAD) { setDir(null); setRun(false); return; }
    // four ways (the town is a grid); a small bias toward the current way stops flicker on the diagonal
    const ax = Math.abs(dx) * (dir === "left" || dir === "right" ? 1.15 : 1), ay = Math.abs(dy) * (dir === "up" || dir === "down" ? 1.15 : 1);
    setDir(ax > ay ? (dx < 0 ? "left" : "right") : (dy < 0 ? "up" : "down"));
    setRun(n >= RUN);
  }
  zone.addEventListener("pointerdown", (e) => {
    e.preventDefault(); wake(); if (stickId !== null) return;
    stickId = e.pointerId; zone.setPointerCapture(e.pointerId);
    cx = Math.max(62, e.clientX); cy = Math.min(window.innerHeight - 62, Math.max(62, e.clientY));
    base.style.left = cx + "px"; base.style.top = cy + "px"; base.classList.add("live"); move(e.clientX, e.clientY);
  });
  zone.addEventListener("pointermove", (e) => { if (e.pointerId === stickId) { e.preventDefault(); move(e.clientX, e.clientY); } });
  const end = (e) => { if (e.pointerId !== stickId) return; stickId = null; setDir(null); setRun(false); rest(); };
  zone.addEventListener("pointerup", end); zone.addEventListener("pointercancel", end);

  // ---- buttons
  for (const [sel, k] of [[".a", "z"], [".b", "x"]]) {
    const el = tc.querySelector(sel); let id = null;
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); wake(); if (id !== null) return; id = e.pointerId; el.setPointerCapture(id); el.classList.add("on"); buzz(); key("keydown", k); });
    const up = (e) => { if (e.pointerId !== id) return; id = null; el.classList.remove("on"); key("keyup", k); };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
  }
  // the portrait pad gets the same tap feel
  document.querySelectorAll("#pad [data-k]").forEach((el) => el.addEventListener("pointerdown", buzz));

  // turning the phone mid-press must not leave a key held
  window.addEventListener("resize", () => { if (stickId !== null) { stickId = null; setDir(null); setRun(false); } rest(); });
  rest();
  // ---- played from a link in a phone browser (not the app, not from the home screen)
  const standalone = window.navigator.standalone === true || (window.matchMedia && matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches);
  const inBrowser = !host && !standalone;
  // Safari zooms on a quick double tap (mashing A), on a pinch, and now and then after a rotation: block the first two,
  // and if the page still ends up zoomed, rewrite the viewport so it snaps back to 1
  for (const t of ["gesturestart", "gesturechange", "gestureend"]) document.addEventListener(t, (e) => e.preventDefault(), { passive: false });
  document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
  let lastEnd = 0;
  document.addEventListener("touchend", (e) => { const n = Date.now(); if (n - lastEnd < 350 && e.cancelable) e.preventDefault(); lastEnd = n; }, { passive: false });
  const vp = document.querySelector('meta[name="viewport"]'), VP = vp ? vp.content : "";
  const unzoom = () => { if (!vp) return; vp.content = VP + ", minimum-scale=1"; setTimeout(() => { vp.content = VP; window.scrollTo(0, 0); }, 60); };
  if (window.visualViewport) visualViewport.addEventListener("resize", () => { if (visualViewport.scale > 1.01) unzoom(); });
  window.addEventListener("orientationchange", () => setTimeout(unzoom, 350));
  // Android (and iPad): real full screen on the first touch while held sideways; the address bar goes away
  const de = document.documentElement;
  if (inBrowser && de.requestFullscreen) {
    window.addEventListener("pointerdown", () => {
      if (!document.fullscreenElement && window.innerWidth > window.innerHeight) de.requestFullscreen({ navigationUI: "hide" }).catch(() => {});
    }, true);
  }
  // iPhone Safari can't hide its own bar; the home-screen icon can. Say so once, then get out of the way.
  const iphone = /iPhone|iPod/.test(navigator.userAgent);
  let tipped = false; try { tipped = sessionStorage.getItem("orion_fs_tip") === "1"; } catch (e) {}
  function fsTip() {
    if (!inBrowser || !iphone || tipped || window.innerWidth <= window.innerHeight) return;
    tipped = true; try { sessionStorage.setItem("orion_fs_tip", "1"); } catch (e) {}
    const t = document.createElement("div");
    t.textContent = "For full screen: tap Share, then Add to Home Screen, and play from the ORION icon.";
    t.style.cssText = "position:fixed;left:50%;top:calc(8px + env(safe-area-inset-top));transform:translateX(-50%);z-index:9;max-width:80%;" +
      "padding:8px 14px;border-radius:12px;background:rgba(14,18,40,.92);color:#eef1ff;font:600 13px Inter,system-ui,sans-serif;" +
      "box-shadow:0 4px 18px rgba(0,0,0,.5);border:1px solid rgba(190,200,255,.25);text-align:center;transition:opacity .5s";
    const bye = () => { t.style.opacity = "0"; setTimeout(() => t.remove(), 600); };
    t.addEventListener("pointerdown", bye); setTimeout(bye, 9000); document.body.appendChild(t);
  }
  window.addEventListener("resize", fsTip); setTimeout(fsTip, 1500);
})();

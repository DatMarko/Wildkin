/* Wildkin: timed tweens and the screen fade, stepped by the main loop. */
(function (WK) {
  'use strict';
  const MAX_ANIMS = 32;
  const slots = [];
  for (let i = 0; i < MAX_ANIMS; i++) slots.push({ on: false, t: 0, dur: 1, fn: null, res: null });
  const fx = { fade: 0, flash: 0 };

  /** Run fn(k) with k going 0 to 1 over dur seconds. Resolves when done. */
  function animate(dur, fn) {
    WK.Check.check(dur > 0 && typeof fn === 'function', 'animate needs a duration and a function');
    return new Promise((res) => {
      const s = slots.find((a) => !a.on);
      if (!s) { fn(1); res(); return; } // no free slot: jump to the end rather than queue without limit
      s.on = true; s.t = 0; s.dur = dur; s.fn = fn; s.res = res;
    });
  }

  function step(dt) {
    for (let i = 0; i < MAX_ANIMS; i++) {
      const a = slots[i];
      if (!a.on) continue;
      a.t += dt;
      const k = Math.min(1, a.t / a.dur);
      a.fn(k);
      if (k >= 1) { a.on = false; const r = a.res; a.fn = null; a.res = null; r(); }
    }
  }

  function wait(ms) { return new Promise((r) => setTimeout(r, ms)); }
  function ease(k) { return 1 - Math.pow(1 - k, 3); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  WK.Anim = { animate, step, wait, ease, lerp, fx };
}(window.WK));

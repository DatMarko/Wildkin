/* Wildkin: the screen. Everything is drawn in small source pixels on an offscreen
   buffer, then copied to the screen at a whole-number scale with smoothing off,
   so every pixel stays crisp like a handheld screen. */
(function (WK) {
  'use strict';
  const TILE = 16;
  const MIN_W = 240;          // the buffer is at least this many pixels wide...
  const MIN_H = 160;
  const MAX_PIXELS = 4200000;  // canvas size cap: every phone fits at full density          // ...and this many tall, so the view never gets cramped
  const V = { cv: null, ctx: null, W: 0, H: 0, dpr: 1, scale: 1, bw: MIN_W, bh: MIN_H, buf: null, b: null, time: 0 };

  function canvas(w, h) {
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h));
    return c;
  }

  function ctxOf(c) {
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return x;
  }

  function init(cv) {
    WK.Check.check(cv && cv.getContext, 'render needs a canvas');
    V.cv = cv; V.ctx = ctxOf(cv);
    V.buf = canvas(MIN_W, MIN_H); V.b = ctxOf(V.buf);
  }

  /** Fit the buffer to the window: the biggest whole-number scale that still shows MIN_W x MIN_H. */
  function resize() {
    V.W = window.innerWidth; V.H = window.innerHeight;
    // Full device resolution keeps pixels exact, but on big high-density screens the canvas gets
    // huge and every frame costs more to copy. Above MAX_PIXELS the density is lowered to fit.
    const dpr = Math.min(3, window.devicePixelRatio || 1), area = Math.max(1, V.W * V.H);
    V.dpr = area * dpr * dpr > MAX_PIXELS ? Math.max(1, Math.sqrt(MAX_PIXELS / area)) : dpr;
    const dw = Math.round(V.W * V.dpr), dh = Math.round(V.H * V.dpr);
    V.scale = Math.max(1, Math.floor(Math.min(dw / MIN_W, dh / MIN_H)));
    V.bw = Math.ceil(dw / V.scale); V.bh = Math.ceil(dh / V.scale);
    V.cv.width = dw; V.cv.height = dh;
    V.cv.style.width = V.W + 'px'; V.cv.style.height = V.H + 'px';
    V.buf.width = V.bw; V.buf.height = V.bh;
    V.ctx = ctxOf(V.cv); V.b = ctxOf(V.buf);
  }

  /** Copy the finished buffer to the screen. */
  function present() {
    V.ctx.setTransform(1, 0, 0, 1, 0, 0);
    V.ctx.imageSmoothingEnabled = false;
    V.ctx.drawImage(V.buf, 0, 0, V.bw * V.scale, V.bh * V.scale);
  }

  /** Buffer pixels for a point on the page, for things the page lays out over the canvas. */
  function cssToBuf(px) { return px * V.dpr / V.scale; }
  function bufToCss(px) { return px * V.scale / V.dpr; }

  WK.Render = { TILE, V, canvas, ctxOf, init, resize, present, cssToBuf, bufToCss };
}(window.WK));

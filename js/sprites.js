/* Wildkin: sprites. People are built from a small pixel grid, with four walk frames
   for each way they can face. Creatures are painted pixel by pixel from the body
   plans in bodies.js (see bodypaint.js). Every picture is made once and kept. */
(function (WK) {
  'use strict';
  const check = WK.Check.check, R = WK.Render;
  const PW = 16, PH = 22;                  // a person's picture, in pixels
  const INK = '#202028';
  const MAX_CACHE = 400;
  const cache = new Map();

  const NONE = Object.freeze({});
  function keep(key, make) {
    if (cache.has(key)) return cache.get(key);
    if (cache.size >= MAX_CACHE) cache.clear();
    const v = make();
    cache.set(key, v);
    return v;
  }

  /* ---------- people ---------- */
  function grid() {
    const g = [];
    for (let y = 0; y < PH; y++) g.push(new Array(PW).fill(''));
    return g;
  }
  function fill(g, x0, y0, w, h, k) {
    for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) if (y >= 0 && y < PH && x >= 0 && x < PW) g[y][x] = k;
  }

  /** Head, body and legs for one facing and one walk frame. dir 0 down, 1 left, 2 right, 3 up. */
  function personGrid(look, dir, frame) {
    const g = grid(), kid = look.kind === 'kid', top = kid ? 4 : 1;
    const bob = frame === 1 || frame === 3 ? 1 : 0, side = dir === 1 || dir === 2;
    head(g, look, dir, top + bob, side);
    body(g, look, dir, top + 9 + bob, kid, frame, side);
    if (dir === 2) for (let y = 0; y < PH; y++) g[y].reverse();
    return g;
  }

  function head(g, look, dir, y, side) {
    if (side) {
      fill(g, 5, y, 7, 1, 'h'); fill(g, 4, y + 1, 8, 2, 'h'); fill(g, 4, y + 3, 7, 5, 's'); fill(g, 9, y + 2, 3, 5, 'h');
      fill(g, 4, y + 3, 2, 1, 'h'); fill(g, 3, y + 5, 1, 1, 's'); fill(g, 5, y + 7, 4, 1, 'S'); g[y + 5][8] = 'S';
      if (dir !== 3) { g[y + 4][5] = 'e'; g[y + 5][5] = 'e'; }
      if (look.glasses) { fill(g, 4, y + 4, 3, 1, 'g'); g[y + 4][5] = 'e'; }
      if (look.beard) fill(g, 4, y + 6, 4, 2, 'h');
    } else {
      fill(g, 5, y, 6, 1, 'h'); fill(g, 4, y + 1, 8, 1, 'h'); fill(g, 3, y + 2, 10, 2, 'h');
      if (dir === 3) { fill(g, 3, y + 4, 10, 3, 'h'); fill(g, 4, y + 7, 8, 1, 'h'); } else {
        fill(g, 4, y + 3, 8, 5, 's'); fill(g, 3, y + 3, 1, 3, 'h'); fill(g, 12, y + 3, 1, 3, 'h');
        fill(g, 4, y + 3, 3, 1, 'h'); g[y + 3][10] = 'h'; g[y + 3][11] = 'h';
        fill(g, 5, y + 4, 1, 2, 'e'); fill(g, 10, y + 4, 1, 2, 'e');
        fill(g, 5, y + 7, 6, 1, 'S'); g[y + 6][4] = 'S'; g[y + 6][11] = 'S';
        if (look.glasses) { fill(g, 4, y + 4, 3, 1, 'g'); fill(g, 9, y + 4, 3, 1, 'g'); }
        if (look.beard) { fill(g, 4, y + 6, 8, 2, 'h'); fill(g, 6, y + 6, 4, 1, 's'); }
      }
    }
    if (look.long) { fill(g, 3, y + 3, 1, 6, 'h'); fill(g, 12, y + 3, 1, 6, 'h'); if (dir === 3) fill(g, 4, y + 7, 8, 2, 'h'); }
    if (look.cap) { fill(g, 3, y, 10, 2, 'c'); if (dir === 0) fill(g, 3, y + 2, 10, 1, 'c'); if (side) fill(g, 1, y + 2, 4, 1, 'c'); }
  }

  function body(g, look, dir, y, kid, frame, side) {
    const tall = kid ? 4 : 5;
    fill(g, 4, y, 8, tall, 't');
    if (look.apron && dir !== 3) fill(g, 5, y + 1, 6, tall + 1, 'a');
    const swing = frame === 1 ? 1 : frame === 3 ? -1 : 0;
    if (side) {
      fill(g, 6, y + swing, 2, 3, 'u'); fill(g, 6, y + 3 + swing, 2, 1, 's');
    } else {
      fill(g, 2, y + 1, 2, tall - 1, 'u'); fill(g, 12, y + 1, 2, tall - 1, 'u');
      fill(g, 2, y + tall - 1 + (swing > 0 ? 1 : 0), 2, 1, 's'); fill(g, 12, y + tall - 1 + (swing < 0 ? 1 : 0), 2, 1, 's');
    }
    const ly = y + tall, legs = kid ? 2 : 3;
    fill(g, 4, ly, 8, 1, 'p');
    legsFor(g, ly + 1, legs, frame, side);
  }

  function legsFor(g, y, legs, frame, side) {
    if (side) {
      const a = frame === 1 ? 3 : frame === 3 ? 7 : 5, b = frame === 1 ? 8 : frame === 3 ? 4 : 6;
      fill(g, a, y, 3, legs, 'p'); fill(g, b, y, 3, legs, 'p');
      fill(g, a - 1, y + legs, 4, 1, 'o'); fill(g, b, y + legs, 3, 1, 'o');
      return;
    }
    const l = frame === 1 ? -1 : 0, r = frame === 3 ? -1 : 0;
    fill(g, 4, y, 3, legs + l, 'p'); fill(g, 9, y, 3, legs + r, 'p');
    fill(g, 4, y + legs + l, 3, 1, 'o'); fill(g, 9, y + legs + r, 3, 1, 'o');
  }

  /** A colour moved toward black (f < 0) or white (f > 0), for shading. */
  function tone(hex, f) {
    const v = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, a = Math.abs(f);
    const ch = (sh) => Math.round(((v >> sh) & 255) * (1 - a) + t * a);
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }
  function colourOf(look, k) {
    const shade = { h: look.hair, s: look.skin, e: INK, t: look.shirt, p: look.pants, o: '#3a2a22', c: look.cap || look.hair, g: '#20242c', a: '#f4f0e8' };
    if (k === 'u') return tone(look.shirt, -0.18);
    if (k === 'S') return tone(look.skin, -0.14);
    if (k.length === 2) return tone(shade[k[0]], k[1] === '-' ? -0.22 : 0.22);
    return shade[k];
  }
  /** Light from the top left: the right and lower edge of each patch of colour goes darker, the top left edge of hair and shirt lighter. */
  function lit(g, x, y) {
    const k = g[y][x];
    if (k === 'e' || k === 'g' || k === 'o' || k === 'S' || k === 'u') return k;
    const right = x === PW - 1 || g[y][x + 1] !== k, below = y === PH - 1 || g[y + 1][x] !== k;
    const above = y === 0 || g[y - 1][x] !== k, left = x === 0 || g[y][x - 1] !== k;
    if ((right && x >= 8) || (below && (k === 't' || k === 'p' || k === 'a'))) return k + '-';
    if ((above && x < 9 && (k === 'h' || k === 'c')) || (left && (k === 't' || k === 'h'))) return k + '+';
    return k;
  }
  /** Paint a grid to a canvas, with a 1px dark outline round the whole figure. */
  function paintGrid(g, colour) {
    const cv = R.canvas(PW, PH), c = R.ctxOf(cv);
    for (let y = 0; y < PH; y++) {
      for (let x = 0; x < PW; x++) {
        if (g[y][x]) continue;
        const near = (y > 0 && g[y - 1][x]) || (y < PH - 1 && g[y + 1][x]) || (x > 0 && g[y][x - 1]) || (x < PW - 1 && g[y][x + 1]);
        if (near) { c.fillStyle = INK; c.fillRect(x, y, 1, 1); }
      }
    }
    for (let y = 0; y < PH; y++) {
      for (let x = 0; x < PW; x++) {
        if (!g[y][x]) continue;
        c.fillStyle = colour(lit(g, x, y)); c.fillRect(x, y, 1, 1);
      }
    }
    return cv;
  }

  function lookKey(look) { return [look.skin, look.hair, look.shirt, look.pants, look.kind, look.cap, look.long, look.glasses, look.beard, look.apron].join('|'); }

  /** A person's picture, 16 x 22. Feet sit on the bottom row. */
  /* Drawn every frame, so the pictures are found by object and number, not by building a key string. */
  const byLook = new WeakMap(), byCreature = new Map();
  function person(look, dir, frame) {
    check(look && typeof look.skin === 'string', 'person needs a look');
    check(dir >= 0 && dir <= 3 && frame >= 0 && frame <= 3, 'person frame out of range');
    let set = byLook.get(look);
    if (!set) { set = new Array(16).fill(null); byLook.set(look, set); }
    const i = dir * 4 + frame;
    if (!set[i]) set[i] = keep('p' + lookKey(look) + dir + frame, () => paintGrid(personGrid(look, dir, frame), (k) => colourOf(look, k)));
    return set[i];
  }

  /* ---------- creatures ---------- */
  /** A creature at a pixel size, painted from its body plan in bodies.js. Battle pictures are 64 pixels.
      opt.mix: the kind merged into it, whose traits it now carries (see mix.js). */
  function creature(id, size, opt) {
    const o = opt || NONE;
    check(size >= 8 && size <= 128, 'creature size out of range');
    const who = o.mix && o.mix !== WK.Data.SPECIES_BY_ID[id].kind ? id + '+' + o.mix : id;
    let set = byCreature.get(who);
    if (!set) { set = new Map(); byCreature.set(who, set); }
    const k = size * 4 + (o.flip ? 2 : 0) + (o.shadow ? 1 : 0);
    if (!set.has(k)) set.set(k, keep('m' + who + size + (o.flip ? 'f' : '') + (o.shadow ? 's' : ''), () => paintBody(id, size, o, who !== id)));
    return set.get(k);
  }

  function paintBody(id, size, o, mixed) {
    const plan = mixed ? WK.Mix.plan(id, o.mix) : WK.Bodies.PLANS[id] || WK.Bodies.FALLBACK;
    check(Array.isArray(plan.parts), 'bad body plan for ' + id);
    const pic = WK.BodyPaint.paint(plan, size, { flip: !!o.flip, shadow: !!o.shadow });
    const cv = R.canvas(size, size), c = R.ctxOf(cv);
    const img = c.createImageData(size, size);
    img.data.set(pic.data);
    c.putImageData(img, 0, 0);
    return cv;
  }

  /* ---------- small things ---------- */
  function small(key, w, h, draw) {
    return keep(key, () => { const cv = R.canvas(w, h), c = R.ctxOf(cv); draw(c); return cv; });
  }
  function px(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }

  /** A specimen jar: glass with a green lid. */
  function jar() {
    return small('jar', 10, 12, (c) => {
      px(c, 1, 0, 8, 3, INK); px(c, 2, 1, 6, 1, '#4aa060');
      px(c, 0, 3, 10, 9, INK); px(c, 1, 3, 8, 8, '#cfe8f0'); px(c, 2, 4, 2, 5, '#ffffff'); px(c, 1, 9, 8, 2, '#9fc8d8');
    });
  }
  /** A field cache: a canvas bag tied at the top. */
  function bag() {
    return small('bag', 12, 11, (c) => {
      px(c, 4, 0, 4, 2, INK); px(c, 5, 1, 2, 1, '#b08a4a');
      px(c, 1, 2, 10, 9, INK); px(c, 2, 3, 8, 7, '#c8a060'); px(c, 3, 4, 2, 3, '#e8c888'); px(c, 4, 2, 4, 2, '#8a6a3a');
    });
  }
  /** The "!" bubble a trainer shows on seeing Ren. */
  function alert() {
    return small('alert', 9, 11, (c) => {
      px(c, 0, 0, 9, 10, INK); px(c, 1, 1, 7, 8, '#ffffff'); px(c, 4, 2, 1, 4, '#d02828'); px(c, 4, 7, 1, 1, '#d02828'); px(c, 3, 10, 2, 1, INK);
    });
  }
  /** A small speech bubble over someone with something new to say. */
  function talk() {
    return small('talk', 9, 8, (c) => {
      px(c, 0, 0, 9, 6, INK); px(c, 1, 1, 7, 4, '#ffffff'); px(c, 2, 3, 1, 1, INK); px(c, 4, 3, 1, 1, INK); px(c, 6, 3, 1, 1, INK); px(c, 2, 6, 2, 2, INK);
    });
  }
  /** A boulder that can be shoved. */
  function boulder() {
    return small('boulder', 16, 16, (c) => {
      px(c, 2, 2, 12, 13, INK); px(c, 1, 4, 14, 9, INK);
      px(c, 3, 3, 10, 11, '#9a8e80'); px(c, 2, 5, 12, 7, '#9a8e80'); px(c, 4, 4, 5, 3, '#c4b8a8'); px(c, 3, 11, 10, 2, '#6e6458');
      px(c, 9, 8, 3, 1, '#6e6458');
    });
  }
  /** A glint that marks something worth reading. */
  function glint(frame) {
    return small('glint' + frame, 7, 7, (c) => {
      const col = frame ? '#ffffff' : '#fff2a0';
      px(c, 3, 0, 1, 7, col); px(c, 0, 3, 7, 1, col);
      if (frame) { px(c, 2, 2, 3, 3, col); }
    });
  }

  WK.Sprites = { PW, PH, person, personGrid, creature, jar, bag, alert, talk, boulder, glint };
}(window.WK));

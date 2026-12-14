/* Wildkin: drawing the world. The map is painted once into a large offscreen
   picture; each frame copies the visible part, then adds water, flames, people
   and the light of the time of day. The frame loop reuses its buffers and makes
   no new arrays or objects of its own. */
(function (WK) {
  'use strict';
  const D = WK.Data, Art = WK.Art, World = WK.World;
  const ART = 32;
  const DARK_STEPS = 32;
  const MAX_ACTORS = 16;
  const V = { cv: null, ctx: null, W: 0, H: 0, dpr: 1, TS: 40, time: 0 };
  const R = { map: null, layer: null, lightCv: null, lightCtx: null, glow: null, lamps: null, windows: null, darkStyles: [], warmStyles: [] };

  /* ---------- painting the map once ---------- */
  function rng(seed0) {
    let seed = seed0;
    return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  }

  function paintGrass(c, r, px, py, dark) {
    const v = r() * 10 - 5;
    c.fillStyle = dark ? 'hsl(110, 30%, ' + (30 + v * 0.4) + '%)' : 'hsl(' + (100 + v * 0.5) + ', 45%, ' + (55 + v * 0.5) + '%)';
    c.fillRect(px, py, ART, ART);
    c.strokeStyle = dark ? 'rgba(20,50,25,.35)' : 'rgba(50,110,40,.35)';
    c.lineWidth = 1.4;
    for (let i = 0; i < 3; i++) {
      const tx = px + 4 + r() * 24, ty = py + 6 + r() * 22;
      c.beginPath(); c.moveTo(tx - 2, ty - 4); c.lineTo(tx, ty); c.lineTo(tx + 2, ty - 4); c.stroke();
    }
  }

  function paintBlades(c, r, px, py, dark, light) {
    for (let i = 0; i < 6; i++) {
      const bx = px + 3 + r() * 26, by = py + 10 + r() * 22, hh = 16 * (0.7 + r() * 0.5);
      c.strokeStyle = dark; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(bx, by); c.quadraticCurveTo(bx - 3, by - hh * 0.6, bx - 1 + r() * 4 - 2, by - hh); c.stroke();
      c.strokeStyle = light; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(bx + 2, by); c.quadraticCurveTo(bx + 4, by - hh * 0.5, bx + 3, by - hh * 0.85); c.stroke();
    }
  }

  function paintWater(c, x, y, px, py, t) {
    c.fillStyle = '#3d8fd8'; c.fillRect(px, py, ART, ART);
    const edge = (dx, dy) => !'~b'.includes(World.tileAt(R.map, x + dx, y + dy));
    c.fillStyle = '#e4d49e';
    if (edge(0, -1)) c.fillRect(px, py, ART, 5);
    if (edge(0, 1)) c.fillRect(px, py + ART - 5, ART, 5);
    if (edge(-1, 0)) c.fillRect(px, py, 5, ART);
    if (edge(1, 0)) c.fillRect(px + ART - 5, py, 5, ART);
    if (t !== 'b') return;
    c.fillStyle = '#a9743f'; c.fillRect(px + 6, py, ART - 12, ART);
    if (edge(-1, 0) && edge(1, 0)) { c.fillRect(px, py + 6, ART, ART - 12); }
    c.strokeStyle = '#7d5129'; c.lineWidth = 1.5;
    for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(px + 6, py + 4 + k * 8); c.lineTo(px + ART - 6, py + 4 + k * 8); c.stroke(); }
  }

  function paintPath(c, r, px, py, base, speck) {
    c.fillStyle = base; c.fillRect(px, py, ART, ART);
    for (let i = 0; i < 3; i++) Art.ell(c, px + r() * ART, py + r() * ART, 1.5 + r() * 1.5, 1.2 + r(), speck);
  }

  function paintReeds(c, r, px, py) {
    c.fillStyle = 'hsl(95, 32%, ' + (52 + r() * 4) + '%)'; c.fillRect(px, py, ART, ART);
    for (let i = 0; i < 4; i++) {
      const bx = px + 4 + r() * 24, by = py + 26 + r() * 5, hh = 18 + r() * 8;
      c.strokeStyle = '#6d8a3a'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + r() * 3 - 1.5, by - hh); c.stroke();
      if (r() < 0.6) Art.ell(c, bx, by - hh + 3, 2.4, 5, '#7a4a28');
    }
  }

  function paintFerns(c, r, px, py) {
    paintGrass(c, r, px, py, true);
    for (let i = 0; i < 2; i++) {
      const fx = px + 8 + r() * 16, fy = py + 26;
      for (let k = -2; k <= 2; k++) {
        c.strokeStyle = k % 2 ? '#2f7a3a' : '#3f9448'; c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(fx, fy); c.quadraticCurveTo(fx + k * 5, fy - 12, fx + k * 8, fy - 18 - r() * 4); c.stroke();
      }
    }
  }

  function paintFlowers(c, r, px, py) {
    const cols = ['#ff7aa8', '#ffd84d', '#ffffff', '#b28cff'];
    for (let i = 0; i < 4; i++) {
      const fx = px + 5 + r() * 22, fy = py + 5 + r() * 22, col = cols[Math.floor(r() * cols.length)];
      for (let k = 0; k < 5; k++) Art.ell(c, fx + Math.cos(k * 1.256) * 2.6, fy + Math.sin(k * 1.256) * 2.6, 1.9, 1.9, col);
      Art.ell(c, fx, fy, 1.4, 1.4, '#ffb02e');
    }
  }

  function paintSteps(c, px, py) {
    c.fillStyle = '#9a948c'; c.fillRect(px, py, ART, ART);
    c.fillStyle = '#c4beb5';
    for (let k = 0; k < 4; k++) c.fillRect(px, py + k * 8, ART, 5);
  }

  function paintGround(c, r, x, y) {
    const t = R.map[y][x], px = x * ART, py = y * ART, grove = x <= 21 && y <= 19;
    if (t === '~' || t === 'b') return paintWater(c, x, y, px, py, t);
    if (t === ':' || t === 'W' || t === 'P' || t === 'O') return paintPath(c, r, px, py, '#e1c88e', '#c9ab70');
    if (t === '%' || (t === 'R' && x >= 50)) return paintPath(c, r, px, py, '#c7b28c', '#a8916b');
    if (t === ';') return paintReeds(c, r, px, py);
    if (t === '"') return paintFerns(c, r, px, py);
    if (t === '^') return paintSteps(c, px, py);
    paintGrass(c, r, px, py, grove);
    if (t === 'h') { c.fillStyle = 'rgba(190,230,140,.25)'; c.fillRect(px, py, ART, ART); }
    if (t === 'g') for (let i = 0; i < 3; i++) Art.ell(c, px + r() * ART, py + r() * ART, 2.5, 1.6, r() < 0.5 ? '#8a6a35' : '#a7813f', r() * 3);
    if (t === ',') paintBlades(c, r, px, py, '#3c8f3f', '#93dc6c');
    if (t === 'f') paintFlowers(c, r, px, py);
    return null;
  }

  function paintBuilding(c, b) {
    const px = b.x * ART, py = b.y * ART, pw = b.w * ART, ph = b.h * ART;
    c.fillStyle = 'rgba(0,0,0,.2)'; c.fillRect(px + 4, py + ph - 4, pw, 8);
    if (b.glass) {
      c.fillStyle = '#cfe9e4'; c.fillRect(px + 2, py + 6, pw - 4, ph - 6);
      c.strokeStyle = '#8fb5ae'; c.lineWidth = 2;
      for (let i = 0; i <= b.w * 2; i++) { c.beginPath(); c.moveTo(px + 2 + i * ART / 2, py + 6); c.lineTo(px + 2 + i * ART / 2, py + ph); c.stroke(); }
      c.fillStyle = 'rgba(90,170,90,.45)'; c.fillRect(px + 6, py + ph * 0.55, pw - 12, ph * 0.4);
    } else {
      c.fillStyle = '#f1e2c4'; c.fillRect(px + 3, py + ph * 0.42, pw - 6, ph * 0.58);
      c.fillStyle = '#d9c39d'; c.fillRect(px + 3, py + ph - 6, pw - 6, 6);
      Art.poly(c, [px - 4, py + ph * 0.48, px + 10, py + 2, px + pw - 10, py + 2, px + pw + 4, py + ph * 0.48], b.roof);
      c.fillStyle = 'rgba(0,0,0,.15)';
      for (let k = 1; k < 4; k++) c.fillRect(px + 2, py + ph * 0.12 * k, pw - 4, 2);
      c.fillStyle = '#8b6a55'; c.fillRect(px + pw - 26, py - 6, 10, 16);
      paintWindow(c, px + 10, py + ph * 0.58);
      paintWindow(c, px + pw - 26, py + ph * 0.58);
    }
    const dx = b.door[0] * ART, dy = b.door[1] * ART;
    c.fillStyle = '#6b4426'; c.beginPath(); c.roundRect(dx + 7, dy + 4, 18, ART - 4, [8, 8, 0, 0]); c.fill();
    Art.ell(c, dx + 20, dy + 18, 1.8, 1.8, '#ffd36b');
  }

  function paintWindow(c, wx, wy) {
    c.fillStyle = '#7d5a3e'; c.fillRect(wx - 1, wy - 1, 16, 14);
    c.fillStyle = '#ffe9a8'; c.fillRect(wx + 1, wy + 1, 12, 10);
    c.fillStyle = '#7d5a3e'; c.fillRect(wx + 6, wy + 1, 2, 10);
  }

  function paintTree(c, r, x, y) {
    const px = x * ART, py = y * ART, cx = px + ART / 2;
    const dark = (x <= 21 && y <= 19) || x < 2 || y < 2 || x >= D.MAP_W - 2 || y >= D.MAP_H - 2;
    Art.ell(c, cx, py + 28, 11, 4, 'rgba(0,0,0,.25)');
    c.fillStyle = '#6b4426'; c.fillRect(cx - 4, py + 16, 8, 13);
    const v = r() * 6;
    Art.ell(c, cx, py + 8, 18, 16, dark ? 'hsl(135, 40%, ' + (22 + v) + '%)' : 'hsl(125, 42%, ' + (30 + v) + '%)');
    Art.ell(c, cx - 5, py + 2, 11, 9, dark ? 'hsl(130, 38%, ' + (30 + v) + '%)' : 'hsl(115, 45%, ' + (40 + v) + '%)');
    Art.ell(c, cx - 7, py - 1, 5, 4, dark ? 'rgba(160,220,140,.25)' : 'rgba(200,250,170,.35)');
  }

  function paintSmallObject(c, t, x, y) {
    const px = x * ART, py = y * ART, cx = px + ART / 2;
    if (t === 'R') {
      Art.ell(c, cx, py + 26, 12, 4, 'rgba(0,0,0,.22)');
      Art.ell(c, cx, py + 18, 13, 10, '#9a948c'); Art.ell(c, cx - 3, py + 14, 7, 4.5, '#c4beb5');
    } else if (t === 'S') {
      c.fillStyle = '#7d5129'; c.fillRect(cx - 2, py + 14, 4, 16);
      c.fillStyle = '#b07a45'; c.beginPath(); c.roundRect(px + 4, py + 4, ART - 8, 14, 3); c.fill();
      c.fillStyle = '#7d5129'; c.fillRect(px + 9, py + 9, ART - 18, 1.6); c.fillRect(px + 9, py + 13, ART - 22, 1.6);
    } else if (t === 'E') {
      Art.ell(c, cx, py + 18, 17, 13, '#3d7a3c'); Art.ell(c, cx - 4, py + 13, 9, 6, '#4f9449');
    } else if (t === 'L') {
      c.fillStyle = '#3a3448'; c.fillRect(cx - 2, py + 6, 4, 24);
      Art.ell(c, cx, py + 6, 6, 6, '#ffe7a3'); Art.ell(c, cx, py + 29, 7, 3, 'rgba(0,0,0,.25)');
    } else if (t === 'B') {
      c.fillStyle = '#8a5a2e'; c.fillRect(px + 2, py + 14, ART - 4, 6); c.fillRect(px + 2, py + 8, ART - 4, 3);
      c.fillStyle = '#5e3c1e'; c.fillRect(px + 5, py + 20, 3, 8); c.fillRect(px + ART - 8, py + 20, 3, 8);
    } else if (t === 'P') {
      c.fillStyle = '#b9ad9c'; c.fillRect(px + 6, py - 8, ART - 12, ART + 6);
      c.fillStyle = '#d8cdbb'; c.fillRect(px + 4, py - 12, ART - 8, 6);
    }
  }

  function paintBigObject(c, t, x, y) {
    const hx = (x + 1) * ART, hy = (y + 1) * ART;
    if (t === 'W') {
      Art.ell(c, hx, hy + 6, 28, 12, 'rgba(0,0,0,.2)');
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * Art.TAU;
        Art.ell(c, hx + Math.cos(a) * 22, hy + Math.sin(a) * 15, 8, 6.5, k % 2 ? '#8d8a99' : '#a5a2b3');
      }
      Art.ell(c, hx, hy, 16, 10, '#4a3b3b');
    } else if (t === 'O') {
      Art.ell(c, hx, hy + 4, 30, 18, '#b9ad9c'); Art.ell(c, hx, hy + 2, 24, 13, '#5aa8e0');
      Art.ell(c, hx, hy - 6, 6, 10, '#d8cdbb'); Art.ell(c, hx, hy - 16, 4, 4, '#bfe6ff');
    }
  }

  function paintObjects(c, r) {
    for (let y = 0; y < D.MAP_H; y++) {
      for (let x = 0; x < D.MAP_W; x++) {
        const t = R.map[y][x];
        if (t === 'T') paintTree(c, r, x, y);
        else if ((t === 'W' || t === 'O') && R.map[y][x - 1] !== t && R.map[y - 1][x] !== t) paintBigObject(c, t, x, y);
        else paintSmallObject(c, t, x, y);
      }
    }
  }

  function buildLayer() {
    const c0 = document.createElement('canvas');
    c0.width = D.MAP_W * ART; c0.height = D.MAP_H * ART;
    const c = c0.getContext('2d'), r = rng(99);
    for (let y = 0; y < D.MAP_H; y++) for (let x = 0; x < D.MAP_W; x++) paintGround(c, r, x, y);
    for (let k = 0; k < D.BUILDINGS.length; k++) paintBuilding(c, D.BUILDINGS[k]);
    paintObjects(c, r);
    return c0;
  }

  WK.Render = { V, R, ART, DARK_STEPS, MAX_ACTORS, buildLayer };
}(window.WK));

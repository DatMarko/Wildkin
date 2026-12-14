/* Wildkin: all creature and world art, drawn with canvas paths (no image files). */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
    return;
  }
  root.WK = root.WK || {};
  root.WK.Art = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const TAU = Math.PI * 2;

  function ell(c, x, y, rx, ry, fill, rot = 0) {
    c.beginPath(); c.ellipse(x, y, Math.abs(rx), Math.abs(ry), rot, 0, TAU); c.fillStyle = fill; c.fill();
  }
  function poly(c, pts, fill) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath(); c.fillStyle = fill; c.fill();
  }
  function eye(c, x, y, r, look = 0.25) {
    ell(c, x, y, r, r * 1.1, '#fff');
    ell(c, x + r * look, y + r * 0.1, r * 0.62, r * 0.7, '#1b1630');
    ell(c, x + r * look + r * 0.22, y - r * 0.25, r * 0.22, r * 0.22, '#fff');
  }
  function blush(c, x, y, r) { ell(c, x, y, r, r * 0.55, 'rgba(255,120,140,.45)'); }
  function shade(c, x, y, rx, ry) { ell(c, x, y, rx, ry, 'rgba(0,0,0,.22)'); }
  function grad(c, x0, y0, x1, y1, a, b) { const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }

  // each drawer works in a 100-unit box, feet at (0,0), facing right
  const D = {
    embit(c, t) {
      const b = Math.sin(t * 4) * 1.5;
      shade(c, 0, 0, 26, 5);
      ell(c, -12, -3, 7, 4, '#a8431c'); ell(c, 12, -3, 7, 4, '#a8431c');
      for (let i = 0; i < 3; i++) {
        const f = Math.sin(t * 9 + i * 2) * 3;
        poly(c, [-10 + i * 8, -52 + b, -4 + i * 8 + f * 0.5, -78 - i % 2 * 6 + f + b, 2 + i * 8, -52 + b], i === 1 ? '#ffe27a' : '#ffb23e');
      }
      ell(c, 0, -30 + b, 30, 27, grad(c, 0, -57, 0, -3, '#ffa24a', '#e8642a'));
      ell(c, 2, -22 + b, 17, 13, '#ffd08a');
      eye(c, 6, -36 + b, 6.5); eye(c, 20, -35 + b, 5.5);
      blush(c, 22, -26 + b, 5);
      c.strokeStyle = '#7a2d12'; c.lineWidth = 2; c.beginPath(); c.arc(15, -27 + b, 3.5, 0.2, Math.PI - 0.2); c.stroke();
    },
    solune(c, t) {
      const b = Math.sin(t * 3) * 1.2;
      shade(c, 0, 0, 40, 6);
      c.save(); c.translate(24, -58 + b); c.rotate(t * 0.6);
      for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); poly(c, [-5, 14, 0, 34, 5, 14], i % 2 ? '#ffd45e' : '#ff9a3c'); }
      c.restore();
      c.save(); c.translate(-30, -34 + b); c.rotate(-0.6 + Math.sin(t * 2) * 0.12);
      ell(c, -12, 0, 22, 10, '#ff9a3c'); ell(c, -30, 0, 9, 8, '#fff2b0'); c.restore();
      [[-20, '#c86a1d'], [-8, '#e98a32'], [10, '#c86a1d'], [20, '#e98a32']].forEach(([x, col], i) => {
        c.fillStyle = col; c.fillRect(x - 3.5, -24 + (i % 2) * 1.5, 7, 24);
      });
      ell(c, 0, -32 + b, 32, 17, grad(c, 0, -49, 0, -15, '#ffd06a', '#f0922f'));
      ell(c, 26, -56 + b, 17, 15, '#ffc95a');
      poly(c, [14, -66 + b, 16, -88 + b, 26, -70 + b], '#f0922f');
      poly(c, [28, -70 + b, 36, -90 + b, 39, -66 + b], '#f0922f');
      poly(c, [36, -54 + b, 50, -50 + b, 37, -46 + b], '#ffc95a');
      ell(c, 49, -50 + b, 3, 2.5, '#3b1d10');
      eye(c, 31, -60 + b, 5, 0.35);
      ell(c, 24, -48 + b, 8, 5, '#fff2b0');
    },
    mossling(c, t) {
      const b = Math.sin(t * 2.5) * 1.2, s = 1 + Math.sin(t * 2.5) * 0.02;
      shade(c, 0, 0, 32, 6);
      c.beginPath(); c.moveTo(-32, -2); c.bezierCurveTo(-34, -60 * s + b, 34, -60 * s + b, 32, -2); c.closePath();
      c.fillStyle = grad(c, 0, -48, 0, 0, '#7fd96b', '#3d9b4c'); c.fill();
      [[-16, -14, 5], [-6, -38, 4], [18, -12, 4.5], [-22, -28, 3]].forEach(([x, y, r]) => ell(c, x, y + b, r, r * 0.8, '#2f7d3d'));
      c.strokeStyle = '#3d7a2c'; c.lineWidth = 3; c.beginPath(); c.moveTo(2, -44 + b); c.quadraticCurveTo(0, -56 + b, 4, -62 + b); c.stroke();
      const w = Math.sin(t * 3) * 0.15;
      ell(c, -6, -64 + b, 11, 5, '#9be37d', -0.5 + w); ell(c, 14, -63 + b, 11, 5, '#9be37d', 0.5 - w);
      eye(c, 6, -26 + b, 6); eye(c, 21, -25 + b, 5.2);
      blush(c, 25, -17 + b, 4.5);
    },
    thistlehog(c, t) {
      const b = Math.sin(t * 3) * 1;
      shade(c, 0, 0, 36, 6);
      ell(c, -16, -4, 7, 5, '#5c4330'); ell(c, 14, -4, 7, 5, '#5c4330');
      for (let i = 0; i < 11; i++) {
        const a = Math.PI + 0.25 + i * (Math.PI - 0.9) / 10, x = Math.cos(a) * 30 - 6, y = Math.sin(a) * 26 - 26 + b;
        const x2 = Math.cos(a) * 46 - 6, y2 = Math.sin(a) * 42 - 26 + b + Math.sin(t * 5 + i) * 1.2;
        poly(c, [x - 5, y, x2, y2, x + 5, y], '#4f8f3e');
        ell(c, x2, y2, 4, 4, '#b06ad6');
      }
      ell(c, -4, -24 + b, 32, 24, grad(c, 0, -48, 0, 0, '#9a7a55', '#6e5236'));
      ell(c, 18, -22 + b, 18, 15, '#e7cfa6');
      poly(c, [30, -26 + b, 44, -20 + b, 30, -14 + b], '#e7cfa6');
      ell(c, 44, -20 + b, 3.5, 3, '#2a1d16');
      eye(c, 24, -29 + b, 5, 0.35);
      blush(c, 30, -18 + b, 4);
    },
    elderbark(c, t) {
      const b = Math.sin(t * 2) * 1;
      shade(c, 0, 0, 42, 7);
      [-26, -12, 12, 26].forEach((x, i) => { c.fillStyle = i % 2 ? '#5e4129' : '#4a321f'; c.fillRect(x - 4, -34, 8, 34); });
      ell(c, 0, -40 + b, 38, 20, grad(c, 0, -60, 0, -20, '#8a6440', '#5e4129'));
      c.strokeStyle = 'rgba(40,24,12,.45)'; c.lineWidth = 2;
      for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 12, -56 + b); c.lineTo(i * 12 + 3, -26 + b); c.stroke(); }
      ell(c, -8, -56 + b, 18, 6, '#5fae4f');
      c.fillStyle = '#6a4a2e'; c.beginPath(); c.moveTo(22, -50 + b); c.lineTo(32, -74 + b); c.lineTo(42, -70 + b); c.lineTo(34, -46 + b); c.fill();
      ell(c, 38, -76 + b, 13, 10, '#7b5533');
      poly(c, [46, -80 + b, 60, -72 + b, 46, -70 + b], '#7b5533');
      eye(c, 41, -80 + b, 4.5, 0.4);
      c.strokeStyle = '#3e2a19'; c.lineWidth = 4; c.lineCap = 'round';
      const ant = (s) => {
        c.beginPath(); c.moveTo(34, -86 + b); c.lineTo(28 + s * 4, -106 + b); c.lineTo(18 + s * 10, -118 + b);
        c.moveTo(29 + s * 4, -104 + b); c.lineTo(40 + s * 6, -118 + b); c.stroke();
        [[18 + s * 10, -118], [40 + s * 6, -118], [24 + s * 6, -110]].forEach(([x, y], k) => ell(c, x, y + b + Math.sin(t * 3 + k) * 1, 7, 5, k === 2 ? '#8fd06d' : '#5fae4f'));
      };
      ant(-1); ant(1); c.lineCap = 'butt';
    },
    puddlop(c, t) {
      const h = Math.max(0, Math.sin(t * 3.2)) * 6, sq = 1 - h * 0.012;
      shade(c, 0, 0, 30 - h, 6);
      c.save(); c.translate(0, -h);
      ell(c, -16, -4, 10, 5, '#2f74c4'); ell(c, 16, -4, 10, 5, '#2f74c4');
      c.beginPath(); c.moveTo(0, -60 / sq); c.bezierCurveTo(30, -46, 36, -2, 0, -2); c.bezierCurveTo(-36, -2, -30, -46, 0, -60 / sq);
      c.fillStyle = grad(c, 0, -60, 0, 0, '#8fd0ff', '#3a8fe3'); c.fill();
      ell(c, -10, -40, 5, 9, 'rgba(255,255,255,.55)', -0.4);
      ell(c, 0, -14, 18, 9, '#cdeaff');
      eye(c, -6, -46, 6.5); eye(c, 12, -46, 6.5);
      c.strokeStyle = '#1d4f8f'; c.lineWidth = 2.2; c.beginPath(); c.arc(4, -30, 9, 0.3, Math.PI - 0.3); c.stroke();
      c.restore();
    },
    reedfin(c, t) {
      const b = Math.sin(t * 3) * 1.5, w = Math.sin(t * 6) * 0.2;
      shade(c, 0, 0, 34, 6);
      c.save(); c.translate(-30, -36 + b); c.rotate(w);
      poly(c, [0, 0, -18, -16, -14, 0, -18, 16], '#2a9d9a'); c.restore();
      ell(c, 0, -36 + b, 32, 20, grad(c, 0, -56, 0, -16, '#5fd3c4', '#2a9d9a'));
      poly(c, [-14, -52 + b, 2, -70 + b, 12, -52 + b], '#1f7f7c');
      ell(c, 2, -28 + b, 22, 8, '#c9f2ea');
      c.save(); c.translate(14, -18 + b); c.rotate(0.6 + w);
      ell(c, 0, 8, 6, 12, '#1f7f7c'); c.restore();
      c.save(); c.translate(-8, -18 + b); c.rotate(0.3 - w);
      ell(c, 0, 8, 6, 12, '#2a9d9a'); c.restore();
      eye(c, 20, -42 + b, 6, 0.35);
      c.strokeStyle = '#8b7a3a'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(30, -34 + b); c.quadraticCurveTo(42, -30 + b, 46 + w * 10, -40 + b);
      c.moveTo(30, -31 + b); c.quadraticCurveTo(42, -24 + b, 48 + w * 10, -26 + b); c.stroke();
    },
    tidewyrm(c, t) {
      shade(c, 0, 0, 44, 7);
      const seg = [];
      for (let i = 0; i < 9; i++) {
        const k = i / 8, x = -38 + k * 62, y = -10 - Math.sin(k * 3.4 + t * 2) * 10 - k * k * 50;
        seg.push([x, y, 15 - i * 0.6 + (i === 8 ? 4 : 0)]);
      }
      seg.forEach(([x, y, r], i) => {
        if (i === 8) return;
        ell(c, x, y, r, r, i % 2 ? '#2b5fae' : '#3270c4');
        ell(c, x, y + r * 0.45, r * 0.75, r * 0.4, '#9ad0ff');
      });
      const [hx, hy] = seg[8];
      poly(c, [hx - 14, hy - 12, hx - 4, hy - 36, hx + 2, hy - 14], '#64d6ff');
      poly(c, [hx - 22, hy - 6, hx - 18, hy - 28, hx - 10, hy - 10], '#3fb4e8');
      ell(c, hx, hy, 17, 14, '#3270c4');
      ell(c, hx + 14, hy + 4, 12, 7, '#2b5fae');
      ell(c, hx + 10, hy + 7, 9, 3.5, '#9ad0ff');
      eye(c, hx + 4, hy - 4, 5.5, 0.4);
    },
    pebblit(c, t) {
      const b = Math.abs(Math.sin(t * 5)) * 1.2;
      shade(c, 0, 0, 32, 6);
      c.strokeStyle = '#3b3530'; c.lineWidth = 3;
      for (let i = -1; i <= 1; i++) { const k = Math.sin(t * 10 + i) * 2; c.beginPath(); c.moveTo(i * 14, -10); c.lineTo(i * 14 + 6 + k, 0); c.stroke(); }
      c.beginPath(); c.moveTo(-30, -8 - b); c.bezierCurveTo(-30, -48 - b, 26, -50 - b, 28, -8 - b); c.closePath();
      c.fillStyle = grad(c, 0, -46, 0, -8, '#b9b2a8', '#7d756b'); c.fill();
      c.strokeStyle = 'rgba(50,45,40,.45)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-14, -42 - b); c.lineTo(-10, -9 - b); c.moveTo(8, -44 - b); c.lineTo(10, -9 - b); c.stroke();
      const g = 0.6 + Math.sin(t * 3) * 0.4;
      poly(c, [-2, -44 - b, 4, -54 - b, 10, -44 - b, 4, -38 - b], `rgba(120,230,255,${0.65 + g * 0.35})`);
      ell(c, 30, -14 - b, 12, 10, '#5d564e');
      eye(c, 32, -18 - b, 4.5, 0.4);
      c.strokeStyle = '#3b3530'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(36, -24 - b); c.quadraticCurveTo(44, -34 - b, 48, -30 - b); c.stroke();
    },
    cairnox(c, t) {
      const b = Math.sin(t * 1.6) * 0.8;
      shade(c, 0, 0, 46, 7);
      [[-28, 18], [-12, 20], [12, 18], [28, 20]].forEach(([x, h]) => ell(c, x, -h / 2, 9, h / 2 + 2, '#6f665c'));
      ell(c, -2, -38 + b, 42, 26, grad(c, 0, -64, 0, -12, '#a59a8c', '#71685e'));
      ell(c, -14, -50 + b, 16, 11, '#8b8174'); ell(c, 10, -56 + b, 14, 9, '#958a7c');
      ell(c, -18, -62 + b, 14, 5, '#6fae5a'); ell(c, 6, -64 + b, 9, 4, '#86c46b');
      ell(c, 38, -42 + b, 18, 16, '#8b8174');
      c.strokeStyle = '#e8dcc6'; c.lineWidth = 5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(30, -54 + b); c.quadraticCurveTo(24, -70 + b, 34, -74 + b);
      c.moveTo(46, -54 + b); c.quadraticCurveTo(54, -68 + b, 48, -74 + b); c.stroke(); c.lineCap = 'butt';
      ell(c, 46, -34 + b, 9, 6, '#b5aa9a');
      eye(c, 42, -46 + b, 4.2, 0.4);
    },
    breezel(c, t) {
      const b = Math.sin(t * 4) * 2;
      c.strokeStyle = 'rgba(220,210,255,.6)'; c.lineWidth = 2.5;
      for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(-36 - i * 6, -34 + i * 12 + b, 8 + i * 2, Math.PI * 0.2 + t * 2 + i, Math.PI * 1.5 + t * 2 + i); c.stroke(); }
      shade(c, 0, 0, 32, 5);
      c.save(); c.translate(-26, -30 + b); c.rotate(Math.sin(t * 3) * 0.3);
      c.strokeStyle = '#d7cbff'; c.lineWidth = 9; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-18, -4, -22, -26, -8, -28); c.bezierCurveTo(2, -28, 0, -16, -8, -16); c.stroke();
      c.restore(); c.lineCap = 'butt';
      [-14, 14].forEach((x, i) => ell(c, x, -6, 5, 8, i ? '#8e79e0' : '#7a64cc'));
      c.beginPath(); c.moveTo(-28, -26 + b); c.bezierCurveTo(-20, -48 + b, 20, -46 + b, 26, -30 + b); c.bezierCurveTo(22, -8 + b, -20, -8 + b, -28, -26 + b);
      c.fillStyle = grad(c, 0, -46, 0, -10, '#c9bbff', '#9580ea'); c.fill();
      ell(c, 26, -38 + b, 14, 12, '#b7a6ff');
      poly(c, [18, -46 + b, 20, -60 + b, 28, -48 + b], '#9580ea');
      ell(c, 2, -20 + b, 16, 6, '#efeaff');
      eye(c, 30, -41 + b, 4.5, 0.4);
      ell(c, 40, -36 + b, 2.6, 2.2, '#3a2a6b');
    },
    lumoth(c, t) {
      const f = 0.55 + Math.abs(Math.sin(t * 7)) * 0.45, b = Math.sin(t * 2.4) * 4 - 22;
      const glow = c.createRadialGradient(0, -40 + b, 4, 0, -40 + b, 60);
      glow.addColorStop(0, 'rgba(230,220,255,.55)'); glow.addColorStop(1, 'rgba(230,220,255,0)');
      c.fillStyle = glow; c.fillRect(-60, -100 + b, 120, 120);
      shade(c, 0, 0, 20, 4);
      const wing = (s) => {
        c.save(); c.translate(0, -40 + b); c.scale(s * f, 1);
        ell(c, 22, -12, 26, 20, grad(c, 0, -30, 40, 0, '#f4efff', '#a98ff0'), -0.3);
        ell(c, 18, 14, 16, 13, '#c6b4ff', 0.4);
        ell(c, 26, -12, 7, 7, '#ffd877'); ell(c, 26, -12, 3.5, 3.5, '#7a5bd6');
        c.restore();
      };
      wing(-1); wing(1);
      ell(c, 0, -38 + b, 8, 18, '#5b4a9a');
      ell(c, 0, -60 + b, 9, 8, '#6b58b0');
      c.strokeStyle = '#5b4a9a'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-3, -66 + b); c.quadraticCurveTo(-10, -82 + b, -18, -84 + b);
      c.moveTo(3, -66 + b); c.quadraticCurveTo(10, -82 + b, 18, -84 + b); c.stroke();
      eye(c, -4, -61 + b, 3.4, 0); eye(c, 4, -61 + b, 3.4, 0);
    },
  };

  // a simple shape for creatures added later that have no drawing of their own yet
  function fallback(c, t) {
    const b = Math.sin(t * 3) * 1.5;
    shade(c, 0, 0, 28, 5);
    ell(c, 0, -32 + b, 30, 30, grad(c, 0, -62, 0, -2, '#c9b8ff', '#8a72d8'));
    eye(c, 6, -38 + b, 6); eye(c, 20, -37 + b, 5);
    blush(c, 20, -27 + b, 5);
  }
  function has(id) { return Object.prototype.hasOwnProperty.call(D, id); }

  /** Draw a species. cx, cy = feet position in canvas units; size ~ height in px. */
  function monster(c, id, cx, cy, size, t = 0, opt = {}) {
    const fn = has(id) ? D[id] : fallback;
    c.save();
    c.translate(cx, cy);
    const s = size / 100;
    c.scale((opt.flip ? -1 : 1) * s * (opt.sx || 1), s * (opt.sy || 1));
    if (opt.alpha !== undefined) c.globalAlpha *= opt.alpha;
    fn(c, t);
    c.restore();
  }

  // pre-rendered portrait (with optional silhouette) for menus
  const cache = {};
  function portrait(id, px, mode = 'full') {
    const key = id + px + mode;
    if (cache[key]) return cache[key];
    const cv = document.createElement('canvas'); cv.width = cv.height = px;
    const c = cv.getContext('2d');
    monster(c, id, px * 0.5, px * 0.86, px * 0.66, 0.6);
    if (mode === 'shadow') {
      c.globalCompositeOperation = 'source-atop'; c.fillStyle = '#2a2448'; c.fillRect(0, 0, px, px);
    }
    cache[key] = cv;
    return cv;
  }

  /* ---------- player and townsfolk ---------- */
  // dir: 0 down, 1 left, 2 right, 3 up
  function person(c, x, y, s, dir, step, cols) {
    const { body, hat, skin = '#f1c9a0' } = cols;
    c.save(); c.translate(x, y); c.scale(s / 16, s / 16);
    ell(c, 0, 7.4, 5.4, 1.8, 'rgba(0,0,0,.25)');
    const leg = step ? Math.sin(step * Math.PI) * 1.6 : 0;
    c.fillStyle = '#3a2f4a';
    c.fillRect(-3, 2 + (dir === 1 || dir === 2 ? 0 : -leg * 0.3), 2.4, 5 + leg * 0.4);
    c.fillRect(0.6, 2 + (dir === 1 || dir === 2 ? 0 : leg * 0.3), 2.4, 5 - leg * 0.4);
    c.fillStyle = body; c.beginPath(); c.roundRect(-4.5, -4, 9, 8, 2.5); c.fill();
    ell(c, 0, -7, 4.6, 4.4, skin);
    if (dir !== 3) {
      const ox = dir === 1 ? -1.6 : dir === 2 ? 1.6 : 0;
      if (dir !== 2) ell(c, -1.6 + ox, -6.6, 0.75, 0.95, '#2a2238');
      if (dir !== 1) ell(c, 1.6 + ox, -6.6, 0.75, 0.95, '#2a2238');
    }
    c.fillStyle = hat; c.beginPath(); c.ellipse(0, -9.4, 5.4, 2.8, 0, Math.PI, TAU); c.fill();
    c.fillRect(dir === 1 ? -6.5 : dir === 2 ? 0 : -3.5, -9.8, dir === 0 || dir === 3 ? 7 : 6.5, 1.5);
    if (cols.bag && dir !== 0) { ell(c, dir === 1 ? 3 : dir === 2 ? -3 : 0, 0, 2.6, 3, '#c98a3a'); }
    c.restore();
  }

  function jar(c, x, y, s, glow = 1) {
    c.save(); c.translate(x, y); c.scale(s / 20, s / 20);
    const g = c.createRadialGradient(0, -2, 1, 0, -2, 14);
    g.addColorStop(0, `rgba(255,230,140,${0.7 * glow})`); g.addColorStop(1, 'rgba(255,230,140,0)');
    c.fillStyle = g; c.fillRect(-14, -16, 28, 28);
    c.fillStyle = 'rgba(200,240,255,.55)'; c.beginPath(); c.roundRect(-6, -8, 12, 15, 4); c.fill();
    c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1.2; c.stroke();
    ell(c, 0, 1, 3.6 * glow, 3.6 * glow, '#ffd75e');
    c.fillStyle = '#8a5a2e'; c.fillRect(-5, -11, 10, 3.5);
    c.restore();
  }

  return { monster, portrait, person, jar, ell, poly, grad, has, TAU };
}));

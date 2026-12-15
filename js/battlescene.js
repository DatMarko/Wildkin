/* Wildkin: how a battle looks. A pixel backdrop for the zone, the two creatures on
   their patches of ground, the jar and sparks. Drawn in buffer pixels. */
(function (WK) {
  'use strict';
  const V = WK.Render.V, World = WK.World, Spr = WK.Sprites;
  const MAX_PARTS = 96;
  const parts = [];
  for (let i = 0; i < MAX_PARTS; i++) parts.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 0, max: 1, col: '#fff' });

  const BG = {
    meadow: { sky: ['#78c0f8', '#a8d8f8', '#d0ecf8'], far: '#88c070', farD: '#6aa058', ground: '#a8d878', pad: '#78b050', kind: 'hills' },
    campus: { sky: ['#78c0f8', '#a8d8f8', '#d0ecf8'], far: '#c8a070', farD: '#a07850', ground: '#a8d878', pad: '#78b050', kind: 'roofs' },
    town: { sky: ['#78c0f8', '#a8d8f8', '#d0ecf8'], far: '#c86048', farD: '#a04838', ground: '#b8d888', pad: '#88b060', kind: 'roofs' },
    grove: { sky: ['#3a6848', '#4a7a58', '#68986a'], far: '#2a5038', farD: '#1e3c2a', ground: '#689850', pad: '#4a7838', kind: 'trees' },
    millbrook: { sky: ['#78c0f8', '#a8d8f8', '#d0ecf8'], far: '#5a9848', farD: '#3e7a38', ground: '#98c870', pad: '#709848', kind: 'trees' },
    road: { sky: ['#88c8f8', '#b8e0f8', '#e0f0f8'], far: '#b8a080', farD: '#988060', ground: '#d8c898', pad: '#b8a070', kind: 'hills' },
    quarry: { sky: ['#a0c8e8', '#c8e0f0', '#e8f0f0'], far: '#c0a880', farD: '#a08860', ground: '#d8c8a0', pad: '#b0a078', kind: 'cliffs' },
    lakeshore: { sky: ['#68b8f8', '#98d0f8', '#c8e8f8'], far: '#4888e0', farD: '#3868c0', ground: '#e8d8a0', pad: '#c8b878', kind: 'water' },
    hill: { sky: ['#78c0f8', '#a8d8f8', '#d0ecf8'], far: '#78b060', farD: '#5a9048', ground: '#98c870', pad: '#70a050', kind: 'hills' },
    cave: { sky: ['#2a2420', '#3a3028', '#4a3e34'], far: '#5a4a3e', farD: '#40342a', ground: '#786858', pad: '#5a4c40', kind: 'cliffs' },
    room: { sky: ['#d8c8a8', '#e8d8b8', '#e8d8b8'], far: '#b89868', farD: '#987848', ground: '#c8a878', pad: '#a88858', kind: 'room' },
  };
  const S = { pos: { foe: { x: 0, y: 0, s: 56, src: 56 }, me: { x: 0, y: 0, s: 64, src: 64 } }, AH: 100 };
  const FLIP = Object.freeze({ flip: true }), NOFLIP = Object.freeze({ flip: false });

  /* Creatures are painted at their real pixel size (64 when there is room, 48 on a short
     screen). On a tall phone screen there is room for twice that, so the sprite is doubled:
     a whole-number zoom, so each sprite pixel stays a clean square. */
  const fit = (room) => (room >= 64 ? 64 : 48);
  const zoom = (room) => (room >= 128 ? 2 : 1);

  /** Place the two creatures in the space above the battle panel. */
  function layout(panelCss) {
    const AH = Math.max(80, Math.floor(V.bh - WK.Render.cssToBuf(panelCss || 150)));
    S.AH = AH;
    const foeRoom = Math.min(V.bw * 0.45, AH * 0.45), meRoom = Math.min(V.bw * 0.47, AH * 0.5);
    const f = S.pos.foe, me = S.pos.me;
    // src: the sprite's own pixel size. s: how big it is drawn, a whole multiple of src.
    f.src = zoom(foeRoom) > 1 ? 64 : fit(Math.min(V.bw * 0.3, AH * 0.62)); f.s = f.src * zoom(foeRoom);
    f.x = Math.round(V.bw * 0.7); f.y = Math.max(f.s + 2, Math.round(AH * 0.52));
    me.src = zoom(meRoom) > 1 ? 64 : fit(AH - 10); me.s = me.src * zoom(meRoom);
    me.x = Math.round(V.bw * 0.27); me.y = AH - 6;
  }

  function bgFor(zone) {
    if (BG[zone]) return BG[zone];
    const m = WK.Play.world && WK.Play.world[zone];
    return m && m.room ? BG.room : BG.meadow;
  }

  function band(b, y, h, col) { b.fillStyle = col; b.fillRect(0, y, V.bw, h); }
  function px(b, x, y, w, h, col) { b.fillStyle = col; b.fillRect(x, y, w, h); }
  /** A colour moved toward black (f < 0) or white (f > 0). */
  function tone(hex, f) {
    const v = parseInt(hex.slice(1), 16), t = f < 0 ? 0 : 255, a = Math.abs(f);
    const ch = (sh) => Math.round(((v >> sh) & 255) * (1 - a) + t * a);
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }

  /** A colour part way from one to another. */
  function blend(a, c, t) {
    const u = parseInt(a.slice(1), 16), v = parseInt(c.slice(1), 16);
    const ch = (sh) => Math.round(((u >> sh) & 255) * (1 - t) + ((v >> sh) & 255) * t);
    return 'rgb(' + ch(16) + ',' + ch(8) + ',' + ch(0) + ')';
  }
  /** The height of the far skyline at column x, for one kind of place. */
  function skyline(kind, x, near) {
    const o = near ? 17 : 0;
    if (kind === 'trees') return 14 + Math.round(Math.abs(Math.sin((x + o) * 0.13)) * 8 + Math.abs(Math.sin((x + o) * 0.041)) * 6);
    if (kind === 'roofs') { const k = (x + o) % 28; return (Math.floor((x + o) / 28) % 3 === 1 ? 8 : 14) + (k < 14 ? k / 2 : (28 - k) / 2); }
    if (kind === 'cliffs') { const t = (v, per) => Math.abs((v % per) - per / 2); return 10 + Math.round(t(x + o, 34) * 0.8 + t(x + o * 2 + 9, 13) * 0.6) + (near ? 0 : 8); }
    if (kind === 'water') return near ? 0 : 6 + Math.round(Math.sin(x * 0.05) * 3 + Math.sin(x * 0.017) * 3);
    if (kind === 'room') return 0;
    return 8 + Math.round(Math.sin((x + o) * 0.03) * 5 + Math.sin((x + o) * 0.011) * 4) + (near ? 0 : 6);
  }
  /** How many screen pixels make one pixel of scenery, so the backdrop keeps its look on a big screen. */
  function unit() { return Math.max(1, Math.min(4, Math.round(V.bw / 180))); }
  /** Two layers of skyline, the far one paler, each with a darker edge along its top. */
  function far(b, bg, top) {
    const k = unit(), water = bg.kind === 'water';
    const layers = [[water ? '#90b880' : tone(bg.far, 0.25), false, water ? 4 : 6], [bg.far, true, 0]];
    for (let l = 0; l < 2; l++) {
      const [col, near, lift] = layers[l];
      for (let x = 0; x < V.bw; x += 2) {
        const h = (skyline(bg.kind, Math.floor(x / k), near) + lift) * k;
        if (h <= 0) continue;
        px(b, x, top - h, 2, h, col); px(b, x, top - h, 2, k, near ? bg.farD : tone(bg.far, 0.1));
      }
    }
    if (bg.kind === 'roofs') for (let x = 6 * k; x < V.bw; x += 28 * k) { px(b, x, top - 9 * k, 3 * k, 3 * k, '#f8e8a0'); px(b, x + 12 * k, top - 7 * k, 3 * k, 3 * k, '#f8e8a0'); }
    px(b, 0, top - 3 * k, V.bw, 3 * k, bg.farD);
    if (water) { px(b, 0, top - 10 * k, V.bw, 10 * k, bg.far); px(b, 0, top - 10 * k, V.bw, k, '#a8d0f8'); px(b, 0, top - 3 * k, V.bw, 3 * k, bg.farD); }
  }
  /** A patch of ground for a creature to stand on: a dark rim, the fill, a lit band near the top and a few tufts. */
  function pad(b, P, col) {
    const rx = Math.round(P.s * 0.62), ry = Math.max(4, Math.round(P.s * 0.14));
    const rows = [[rx + 1, ry + 1, tone(col, -0.25)], [rx, ry, col], [rx - 3, ry - 2, tone(col, 0.12)]];
    for (let k = 0; k < 3; k++) {
      const [ax, ay, c] = rows[k];
      if (ay <= 0) continue;
      b.fillStyle = c;
      for (let dy = -ay; dy <= ay; dy++) {
        const half = Math.round(ax * Math.sqrt(1 - (dy * dy) / (ay * ay)));
        b.fillRect(P.x - half, P.y + dy - 2 - (k === 2 ? 1 : 0), half * 2, 1);
      }
    }
    for (let i = 0; i < 5; i++) {
      const tx = P.x - rx + 4 + ((i * 37) % Math.max(1, rx * 2 - 8)), ty = P.y - 2 + ((i * 3) % Math.max(1, ry)) - 1;
      tuft(b, tx, ty, unit(), tone(col, -0.3), tone(col, 0.2));
    }
  }
  /** A small tuft of grass or grit: two dark blades and a lit one between, k pixels to a blade. */
  function tuft(b, x, y, k, dark, light) {
    px(b, x, y, k, 2 * k, dark); px(b, x + 2 * k, y, k, 2 * k, dark); px(b, x + k, y - k, k, 2 * k, light);
  }
  /** Ground that gets a shade darker toward the viewer, with tufts scattered over it. */
  function ground(b, bg, horizon) {
    const steps = 10, h = V.bh - horizon, k = unit();
    for (let i = 0; i < steps; i++) band(b, horizon + Math.round((h * i) / steps), Math.ceil(h / steps) + 1, tone(bg.ground, -0.012 * i));
    for (let i = 0; i < 36; i++) {
      const x = (i * 53 + (i % 7) * 11) % V.bw, y = horizon + 6 * k + ((i * 29 * k) % Math.max(10, S.AH - horizon));
      tuft(b, x, y, k, bg.pad, tone(bg.ground, 0.15));
    }
  }
  /** The parts of the backdrop that do not move, painted once for each place and screen size. */
  const still = { key: '', pic: null };
  function stillBackdrop(bg, zone) {
    const key = zone + ':' + V.bw + 'x' + V.bh + ':' + S.AH;
    if (still.key === key && still.pic) return still.pic;
    const pic = WK.Render.canvas(V.bw, V.bh), b = WK.Render.ctxOf(pic), AH = S.AH, horizon = Math.round(AH * 0.46);
    const n = bg.sky.length, bands = 10;
    for (let i = 0; i < bands; i++) {
      const at = (i / (bands - 1)) * (n - 1), lo = Math.min(n - 2, Math.floor(at));
      band(b, Math.round((horizon * i) / bands), Math.ceil(horizon / bands) + 1, blend(bg.sky[lo], bg.sky[lo + 1], at - lo));
    }
    far(b, bg, horizon + 2);
    ground(b, bg, horizon + 2);
    pad(b, S.pos.foe, bg.pad); pad(b, S.pos.me, bg.pad);
    still.key = key; still.pic = pic;
    return pic;
  }
  /** Slow clouds, outdoors under an open sky. */
  function clouds(b, horizon) {
    const k = unit();
    for (let i = 0; i < 3; i++) {
      const w = (18 + i * 6) * k, x = Math.round(((i * 97 * k + V.time * (2 + i) * k) % (V.bw + w * 2)) - w), y = 6 * k + i * Math.max(4, Math.round(horizon * 0.2));
      px(b, x, y + 2 * k, w, 4 * k, '#f4f8fc'); px(b, x + 4 * k, y, w - 10 * k, 3 * k, '#ffffff'); px(b, x + 2 * k, y + 6 * k, w - 4 * k, k, '#d8e4f0');
    }
  }

  function backdrop(b, zone, clock) {
    const bg = bgFor(zone), horizon = Math.round(S.AH * 0.46);
    b.drawImage(stillBackdrop(bg, zone), 0, 0);
    const outdoor = bg !== BG.room && bg !== BG.cave;
    if (outdoor && bg !== BG.grove) clouds(b, horizon);
    if (bg.kind === 'water') {
      b.fillStyle = '#d8ecff';
      for (let i = 0; i < 8; i++) b.fillRect(Math.floor((i * 37 + V.time * 6) % V.bw), horizon - 4 + (i % 3) * 2, 6, 1);
    }
    const dark = outdoor ? World.lighting(clock).dark * 0.7 : 0;
    if (dark > 0.01) { b.globalAlpha = dark; b.fillStyle = '#10143a'; b.fillRect(0, 0, V.bw, V.bh); b.globalAlpha = 1; }
  }

  function drawSide(b, side, mon, a, dt) {
    const P = S.pos[side];
    if (!mon || a.a <= 0.01 || a.s <= 0.01) return;
    const img = Spr.creature(mon.id, P.src, mon.mix ? { flip: side === 'foe', mix: mon.mix } : side === 'foe' ? FLIP : NOFLIP);
    const w = Math.max(1, Math.round(P.s * a.s)), bob = side === 'me' ? 0 : Math.round(Math.sin(V.time * 2.5));
    b.globalAlpha = a.a * (a.flash > 0 && Math.floor(a.flash * 12) % 2 === 0 ? 0.25 : 1);
    b.drawImage(img, Math.round(P.x + a.x - w / 2), Math.round(P.y + a.y - w * 0.92 + bob), w, w);
    b.globalAlpha = 1;
    a.flash = Math.max(0, a.flash - dt);
  }

  function burst(x, y, col, n, spread, g) {
    let made = 0;
    const k = 0.25;     // effects were tuned in screen pixels; the buffer is about four times smaller
    for (let i = 0; i < MAX_PARTS && made < n; i++) {
      const p = parts[i];
      if (p.on) continue;
      const a = Math.random() * Math.PI * 2, v = spread * k * (0.3 + Math.random() * 0.7);
      p.on = true; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 15; p.g = g * k;
      p.life = 0.35 + Math.random() * 0.45; p.max = 0.8; p.col = col;
      made += 1;
    }
  }

  function drawParts(b, dt) {
    for (let i = 0; i < MAX_PARTS; i++) {
      const p = parts[i];
      if (!p.on) continue;
      p.life -= dt;
      if (p.life <= 0) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
      b.fillStyle = p.col;
      b.fillRect(Math.round(p.x), Math.round(p.y), p.life > 0.3 ? 2 : 1, p.life > 0.3 ? 2 : 1);
    }
  }

  function clearParts() { for (let i = 0; i < MAX_PARTS; i++) parts[i].on = false; }

  function draw(B, myMon, clock, dt) {
    const b = V.b;
    backdrop(b, B.zone, clock);
    drawSide(b, 'foe', B.wild, B.anim.foe, dt);
    drawSide(b, 'me', myMon, B.anim.me, dt);
    if (B.jar.on) {
      const j = Spr.jar();
      if (B.jar.glow > 0.7) { b.globalAlpha = 0.35; b.fillStyle = '#fff2a0'; b.fillRect(Math.round(B.jar.x) - 7, Math.round(B.jar.y) - 8, 14, 16); b.globalAlpha = 1; }
      b.drawImage(j, Math.round(B.jar.x) - 5, Math.round(B.jar.y) - 6);
    }
    drawParts(b, dt);
    WK.Render.present();
  }

  WK.BattleScene = { S, layout, draw, burst, clearParts };
}(window.WK));

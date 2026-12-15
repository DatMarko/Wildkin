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

  function far(b, bg, top) {
    for (let x = 0; x < V.bw; x += 4) {
      let h;
      if (bg.kind === 'trees') h = 18 + Math.round(Math.abs(Math.sin(x * 0.11)) * 14 / 2) * 2;
      else if (bg.kind === 'roofs') h = (Math.floor(x / 28) % 3 === 1 ? 10 : 18) + (x % 28 < 14 ? (x % 28) / 2 : (28 - (x % 28)) / 2);
      else if (bg.kind === 'cliffs') h = 22 + (Math.floor(x / 12) % 3) * 6;
      else if (bg.kind === 'room') h = 0;
      else h = 10 + Math.round(Math.sin(x * 0.03) * 5 + Math.sin(x * 0.011) * 4);
      b.fillStyle = bg.far; b.fillRect(x, top - h, 4, h);
      b.fillStyle = bg.farD; b.fillRect(x, top - 3, 4, 3);
    }
    if (bg.kind === 'water') {
      b.fillStyle = bg.far; b.fillRect(0, top - 8, V.bw, 8);
      b.fillStyle = '#d8ecff';
      for (let i = 0; i < 8; i++) b.fillRect(Math.floor((i * 37 + V.time * 6) % V.bw), top - 6 + (i % 3) * 2, 6, 1);
    }
  }

  function pad(b, P, col) {
    const rx = Math.round(P.s * 0.62), ry = Math.max(4, Math.round(P.s * 0.14));
    b.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy++) {
      const half = Math.round(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)));
      b.fillRect(P.x - half, P.y + dy - 2, half * 2, 1);
    }
  }

  function backdrop(b, zone, clock) {
    const bg = bgFor(zone), AH = S.AH, horizon = Math.round(AH * 0.46);
    band(b, 0, Math.round(horizon * 0.4), bg.sky[0]);
    band(b, Math.round(horizon * 0.4), Math.round(horizon * 0.35), bg.sky[1]);
    band(b, Math.round(horizon * 0.75), horizon, bg.sky[2]);
    far(b, bg, horizon + 2);
    band(b, horizon + 2, V.bh, bg.ground);
    b.fillStyle = bg.pad;
    for (let i = 0; i < 30; i++) b.fillRect((i * 53) % V.bw, horizon + 8 + ((i * 29) % Math.max(10, AH - horizon)), 3, 1);
    pad(b, S.pos.foe, bg.pad); pad(b, S.pos.me, bg.pad);
    const outdoor = bg !== BG.room && bg !== BG.cave;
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

/* Wildkin: how a battle looks. Backdrops, creatures, the jar and sparks. */
(function (WK) {
  'use strict';
  const Art = WK.Art, V = WK.Render.V, World = WK.World;
  const MAX_PARTS = 96;
  const parts = [];
  for (let i = 0; i < MAX_PARTS; i++) parts.push({ on: false, x: 0, y: 0, vx: 0, vy: 0, g: 0, r: 1, life: 0, max: 1, col: '#fff' });

  const BG = {
    ',': { sky: ['#8fd0ff', '#e6f7ff'], far: '#93c97c', ground: '#79c05e', pad: '#5ea64a', kind: 'hills' },
    ';': { sky: ['#7fcbe4', '#def3fb'], far: '#4aa3d8', ground: '#8fbf6c', pad: '#6d9e52', kind: 'water' },
    '"': { sky: ['#2f5a43', '#7fa98a'], far: '#244634', ground: '#557f48', pad: '#3f6638', kind: 'trees' },
    '%': { sky: ['#bfae94', '#efe6d6'], far: '#a08a6a', ground: '#bba57f', pad: '#9c8763', kind: 'hills' },
    'h': { sky: ['#151a3a', '#3b3f78'], far: '#22264a', ground: '#3d5a3a', pad: '#2d4a2d', kind: 'hills' },
    ':': { sky: ['#f0c48a', '#fde9cf'], far: '#c98f62', ground: '#d9bf8a', pad: '#b89a66', kind: 'hills' },
  };
  const S = { pos: { foe: { x: 0, y: 0, s: 1 }, me: { x: 0, y: 0, s: 1 } }, skies: {}, AH: 1 };

  function layout(panelHeight) {
    const AH = V.H - (panelHeight || 170);
    const size = Math.min(V.W * 0.36, AH * 0.42, 250);
    S.AH = AH;
    S.pos.foe.x = V.W * (V.W > 700 ? 0.66 : 0.7); S.pos.foe.y = AH * 0.5; S.pos.foe.s = size;
    S.pos.me.x = V.W * (V.W > 700 ? 0.34 : 0.3); S.pos.me.y = AH * 0.95; S.pos.me.s = size * 1.12;
    const keys = Object.keys(BG);
    for (let i = 0; i < keys.length; i++) { // sky gradients are made here, never per frame
      const g = V.ctx.createLinearGradient(0, 0, 0, AH * 0.62);
      g.addColorStop(0, BG[keys[i]].sky[0]); g.addColorStop(1, BG[keys[i]].sky[1]);
      S.skies[keys[i]] = g;
    }
  }

  function backdropShapes(ctx, bg) {
    const AH = S.AH;
    ctx.fillStyle = bg.far;
    if (bg.kind === 'trees') {
      for (let i = 0; i < 12; i++) { const x = (i / 11) * V.W, h = AH * (0.25 + 0.12 * Math.sin(i * 2.3)); Art.ell(ctx, x, AH * 0.6 - h * 0.5, V.W * 0.07, h * 0.6, bg.far); }
      return;
    }
    if (bg.kind === 'water') {
      ctx.fillRect(0, AH * 0.55, V.W, AH * 0.12);
      ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) { const x = ((i * 0.19 + V.time * 0.02) % 1) * V.W; ctx.beginPath(); ctx.moveTo(x, AH * 0.6); ctx.lineTo(x + 30, AH * 0.6); ctx.stroke(); }
      return;
    }
    ctx.beginPath(); ctx.moveTo(0, AH * 0.62);
    for (let i = 0; i <= 8; i++) ctx.quadraticCurveTo((i - 0.5) / 8 * V.W, AH * (0.46 + 0.05 * Math.sin(i * 1.7)), i / 8 * V.W, AH * 0.6);
    ctx.lineTo(V.W, AH * 0.7); ctx.lineTo(0, AH * 0.7); ctx.fill();
  }

  function drawBackdrop(ctx, zone, clock) {
    const bg = BG[zone] || BG[','];
    ctx.fillStyle = S.skies[zone] || S.skies[',']; ctx.fillRect(0, 0, V.W, V.H);
    backdropShapes(ctx, bg);
    ctx.fillStyle = bg.ground; ctx.fillRect(0, S.AH * 0.62, V.W, V.H);
    const dark = zone === 'h' ? 0 : World.lighting(clock).dark * 0.6;
    if (dark > 0.01) { ctx.globalAlpha = dark; ctx.fillStyle = '#0e1030'; ctx.fillRect(0, 0, V.W, V.H); ctx.globalAlpha = 1; }
    if (zone === 'h') for (let i = 0; i < 24; i++) Art.ell(ctx, ((i * 0.137) % 1) * V.W, ((i * 0.291) % 0.5) * S.AH, 1.4, 1.4, 'rgba(255,255,230,' + (0.4 + 0.3 * Math.sin(V.time * 2 + i)).toFixed(2) + ')');
    Art.ell(ctx, S.pos.foe.x, S.pos.foe.y, S.pos.foe.s * 0.62, S.pos.foe.s * 0.14, bg.pad);
    Art.ell(ctx, S.pos.me.x, S.pos.me.y, S.pos.me.s * 0.62, S.pos.me.s * 0.14, bg.pad);
  }

  function drawSide(ctx, side, mon, a, dt) {
    const P = S.pos[side];
    if (!mon || a.a <= 0.01 || a.s <= 0.01) return;
    ctx.save();
    if (a.flash > 0 && Math.floor(a.flash * 12) % 2 === 0) ctx.globalAlpha = 0.35;
    Art.monster(ctx, mon.id, P.x + a.x, P.y + a.y, P.s * a.s, V.time, { flip: side === 'foe', alpha: a.a });
    ctx.restore();
    a.flash = Math.max(0, a.flash - dt);
  }

  function burst(x, y, col, n, spread, g) {
    let made = 0;
    for (let i = 0; i < MAX_PARTS && made < n; i++) {
      const p = parts[i];
      if (p.on) continue;
      const a = Math.random() * Math.PI * 2, v = spread * (0.3 + Math.random() * 0.7);
      p.on = true; p.x = x; p.y = y; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 60; p.g = g;
      p.r = 2 + Math.random() * 3; p.life = 0.35 + Math.random() * 0.45; p.max = 0.8; p.col = col;
      made += 1;
    }
  }

  function drawParts(ctx, dt) {
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < MAX_PARTS; i++) {
      const p = parts[i];
      if (!p.on) continue;
      p.life -= dt;
      if (p.life <= 0) { p.on = false; continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life / p.max));
      Art.ell(ctx, p.x, p.y, p.r, p.r, p.col);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  function clearParts() { for (let i = 0; i < MAX_PARTS; i++) parts[i].on = false; }

  function draw(B, myMon, clock, dt) {
    const ctx = V.ctx;
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    drawBackdrop(ctx, B.zone, clock);
    drawSide(ctx, 'foe', B.wild, B.anim.foe, dt);
    drawSide(ctx, 'me', myMon, B.anim.me, dt);
    if (B.jar.on) Art.jar(ctx, B.jar.x, B.jar.y, S.pos.foe.s * 0.32, B.jar.glow);
    drawParts(ctx, dt);
  }

  WK.BattleScene = { S, layout, draw, burst, clearParts };
}(window.WK));

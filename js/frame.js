/* Wildkin: people and light, drawn every frame from reused buffers. */
(function (WK) {
  'use strict';
  const Art = WK.Art, World = WK.World, Render = WK.Render, Draw = WK.Draw;
  const V = Render.V, R = Render.R, ART = Render.ART;

  /** Put the player and visible townsfolk into the actor buffer, sorted by depth. */
  function gatherActors(player, townsfolk) {
    const buf = Draw.actorBuf;
    let n = 0;
    for (let i = 0; i < townsfolk.length && n < buf.length - 1; i++) {
      if (!townsfolk[i].here) continue;
      buf[n].y = townsfolk[i].y; buf[n].who = townsfolk[i]; n += 1;
    }
    buf[n].y = player.fy; buf[n].who = player; n += 1;
    for (let i = 1; i < n; i++) { // insertion sort, in place
      const cur = buf[i];
      let j = i - 1;
      for (; j >= 0 && buf[j].y > cur.y; j--) buf[j + 1] = buf[j];
      buf[j + 1] = cur;
    }
    Draw.actorCount = n;
  }

  function drawPlayer(ctx, p) {
    const TS = V.TS, bob = p.moving ? Math.abs(Math.sin(p.walk * Math.PI)) * TS * 0.05 : 0;
    Art.person(ctx, Draw.sx(p.fx) + TS / 2, Draw.sy(p.fy) + TS * 0.58 - bob, TS, p.dir, p.moving ? p.walk : 0, Draw.PLAYER_LOOK);
    const gx = p.moving && p.mt > 0.5 ? p.tx : p.x, gy = p.moving && p.mt > 0.5 ? p.ty : p.y;
    const gt = World.tileAt(R.map, gx, gy);
    if (gt === ',' || gt === ';' || gt === '"') { // tall grass in front of the legs
      ctx.drawImage(R.layer, gx * ART, gy * ART + ART * 0.55, ART, ART * 0.45, Draw.sx(gx), Draw.sy(gy) + V.TS * 0.55, V.TS, V.TS * 0.45);
    }
  }

  function drawFolk(ctx, n) {
    const TS = V.TS, x = Draw.sx(n.x) + TS / 2, y = Draw.sy(n.y);
    Art.person(ctx, x, y + TS * 0.58, TS, n.face, 0, n.look);
    if (!n.mark) return;
    ctx.fillStyle = '#ffd36b'; ctx.font = Draw.markFont; ctx.textAlign = 'center';
    ctx.fillText('!', x, y - TS * 0.25 + Math.sin(V.time * 5) * 3);
  }

  function drawActors(ctx, player) {
    const buf = Draw.actorBuf;
    for (let i = 0; i < Draw.actorCount; i++) {
      if (buf[i].who === player) drawPlayer(ctx, player);
      else drawFolk(ctx, buf[i].who);
    }
  }

  /** Darken by the hour, then cut soft holes where lamps, windows and the player's lantern shine. */
  function drawLight(ctx, clock, player) {
    const L = World.lighting(clock);
    const steps = Render.DARK_STEPS - 1;
    const di = Math.round(L.dark / 0.62 * steps), wi = Math.round(L.warm / 0.22 * steps);
    if (wi > 0) { ctx.fillStyle = R.warmStyles[wi]; ctx.fillRect(0, 0, V.W, V.H); }
    if (di <= 0) return;
    const lc = R.lightCtx, w = R.lightCv.width, h = R.lightCv.height, k = 0.5 * V.TS;
    lc.globalCompositeOperation = 'source-over';
    lc.clearRect(0, 0, w, h);
    lc.fillStyle = R.darkStyles[di]; lc.fillRect(0, 0, w, h);
    lc.globalCompositeOperation = 'destination-out';
    const lamps = R.lamps;
    for (let i = 0; i < lamps.length; i += 3) {
      const r = lamps[i + 2] * k, x = Draw.sx(lamps[i]) / 2, y = Draw.sy(lamps[i + 1]) / 2;
      if (x < -r || y < -r || x > w + r || y > h + r) continue;
      lc.globalAlpha = 0.85 + Math.sin(V.time * 3 + i) * 0.05;
      lc.drawImage(R.glow, x - r, y - r, r * 2, r * 2);
    }
    lc.globalAlpha = 0.7;
    const pr = 2.2 * k;
    lc.drawImage(R.glow, Draw.sx(player.fx + 0.5) / 2 - pr, Draw.sy(player.fy + 0.4) / 2 - pr, pr * 2, pr * 2);
    lc.globalAlpha = 1;
    ctx.drawImage(R.lightCv, 0, 0, V.W, V.H);
  }

  /** The whole world view for one frame. */
  function drawWorld(state, player, townsfolk, withActors) {
    const ctx = V.ctx;
    Draw.setCamera(player.fx, player.fy);
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    ctx.fillStyle = '#2a4a2e'; ctx.fillRect(0, 0, V.W, V.H);
    ctx.drawImage(R.layer, -Draw.cam.x0 * V.TS, -Draw.cam.y0 * V.TS, WK.Data.MAP_W * V.TS, WK.Data.MAP_H * V.TS);
    Draw.drawWater(ctx);
    Draw.drawHearth(ctx);
    Draw.drawCaches(ctx, state);
    Draw.drawSpots(ctx, state);
    if (withActors) {
      gatherActors(player, townsfolk);
      drawActors(ctx, player);
    }
    drawLight(ctx, state.clock, player);
  }

  WK.Frame = { drawWorld };
}(window.WK));

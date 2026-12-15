/* Wildkin: drawing the world. Each frame copies the visible part of the map's
   picture, then draws caches, boulders and people sorted by depth, the tall-grass
   fronts over anyone standing in it, tree tops, the light of the time of day, and
   the fade between zones. All in buffer pixels; render.js scales it up. */
(function (WK) {
  'use strict';
  const T = WK.Render.TILE, V = WK.Render.V, R = WK.Render, World = WK.World, Spr = WK.Sprites, check = WK.Check.check;
  const MAX_ACTORS = 64;
  const GRASS_FRONT = 7;          // pixels of tall grass drawn in front of feet
  const glow = { lamp: null, dark: new Map() };
  const FLIP = Object.freeze({ flip: true }), NOFLIP = Object.freeze({ flip: false });

  /** Camera: the top-left buffer pixel of the view, centred on a point and kept inside the map.
      Always whole pixels. out: an object to fill instead of making a new one. */
  function camera(pic, cx, cy, out) {
    const mw = pic.w * T, mh = pic.h * T, cam = out || { x: 0, y: 0 };
    const x = Math.floor(cx) - (V.bw >> 1), y = Math.floor(cy) - (V.bh >> 1);
    cam.x = mw <= V.bw ? -((V.bw - mw) >> 1) : Math.max(0, Math.min(mw - V.bw, x));
    cam.y = mh <= V.bh ? -((V.bh - mh) >> 1) : Math.max(0, Math.min(mh - V.bh, y));
    return cam;
  }
  const CAM = { x: 0, y: 0 }, LIGHT = { dark: 0, warm: 0 };
  const LIST = [];

  function blit(b, img, cam) {
    const sx = Math.max(0, cam.x), sy = Math.max(0, cam.y);
    const w = Math.min(img.width - sx, V.bw - Math.max(0, -cam.x)), h = Math.min(img.height - sy, V.bh - Math.max(0, -cam.y));
    if (w > 0 && h > 0) b.drawImage(img, sx, sy, w, h, sx - cam.x, sy - cam.y, w, h);
  }

  function lampSprite() {
    if (glow.lamp) return glow.lamp;
    const s = 48, cv = R.canvas(s, s), c = cv.getContext('2d');
    const g = c.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,224,150,0.55)'); g.addColorStop(0.5, 'rgba(255,200,110,0.18)'); g.addColorStop(1, 'rgba(255,190,100,0)');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    glow.lamp = cv;
    return cv;
  }

  /** A sheet of darkness with a round, stepped hole in the middle, for caves. */
  function darkSprite(radius) {
    const key = radius + 'x' + V.bw + 'x' + V.bh;
    if (glow.dark.has(key)) return glow.dark.get(key);
    if (glow.dark.size > 6) glow.dark.clear();
    const w = V.bw * 2, h = V.bh * 2, cv = R.canvas(w, h), c = R.ctxOf(cv);
    c.fillStyle = '#06060e'; c.fillRect(0, 0, w, h);
    c.globalCompositeOperation = 'destination-out';
    for (let ring = 0; ring < 3; ring++) {
      const r = radius - ring * 6;
      c.globalAlpha = ring === 0 ? 0.45 : ring === 1 ? 0.75 : 1;
      for (let dy = -r; dy <= r; dy += 2) {
        const half = Math.floor(Math.sqrt(r * r - dy * dy) / 2) * 2;
        c.fillRect(w / 2 - half, h / 2 + dy, half * 2, 2);
      }
    }
    glow.dark.set(key, cv);
    return cv;
  }

  /* ---------- actors ---------- */
  function drawActor(b, a, cam, pic) {
    const px = Math.round(a.x * T) - cam.x, feet = Math.round(a.y * T) + T - cam.y - (a.hop || 0);
    if (px < -T * 2 || px > V.bw + T || feet < -8 || feet > V.bh + 30) return;
    b.globalAlpha = 0.25; b.fillStyle = '#000';
    b.fillRect(px + 3, Math.round(a.y * T) + T - cam.y - 3, 10, 2); b.fillRect(px + 4, Math.round(a.y * T) + T - cam.y - 2, 8, 1);
    b.globalAlpha = a.alpha === undefined ? 1 : a.alpha;
    if (a.kind === 'beast') {
      const s = a.size || 24, bob = Math.round(Math.sin(V.time * 3 + a.x) * 1);
      b.drawImage(Spr.creature(a.sp, s, a.dir === 2 ? FLIP : NOFLIP), px + T / 2 - s / 2, feet - s + 2 + bob);
    } else {
      b.drawImage(Spr.person(a.look, a.dir, a.frame || 0), px, feet - Spr.PH);
    }
    b.globalAlpha = 1;
    if (a.grass && !a.hop) grassFront(b, pic, a, cam);
    if (a.mark) b.drawImage(a.mark === 'alert' ? Spr.alert() : Spr.talk(), px + 4, feet - Spr.PH - 12 + (a.mark === 'talk' ? Math.round(Math.sin(V.time * 4)) : 0));
  }

  /** Draw the bottom of the tall-grass tile again, over the feet of whoever stands in it. */
  function grassFront(b, pic, a, cam) {
    const tx = Math.round(a.x), ty = Math.round(a.y);
    const sx = tx * T, sy = ty * T + T - GRASS_FRONT;
    b.drawImage(pic.ground, sx, sy, T, GRASS_FRONT, sx - cam.x, sy - cam.y, T, GRASS_FRONT);
  }

  /** Little blades that flick up when Ren steps into tall grass. */
  function rustle(b, r, cam) {
    if (!r || r.t <= 0) return;
    const k = 1 - r.t / r.max, x = r.x * T - cam.x, y = r.y * T + T - cam.y - 4;
    b.fillStyle = '#2f7a32';
    for (let i = 0; i < 4; i++) {
      const dx = [2, 6, 10, 13][i], up = Math.round(Math.sin(k * Math.PI) * (3 + (i % 2) * 2));
      b.fillRect(x + dx + (i < 2 ? -Math.round(k * 2) : Math.round(k * 2)), y - up, 1, 3);
    }
  }

  /* ---------- light ---------- */
  function light(b, s, pic, cam, map, player) {
    if (map.id === 'cave') {
      const big = World.hasAbility(s, 'sun');
      const d = darkSprite(big ? 64 : 30), px = Math.round(player.x * T) + 8 - cam.x, py = Math.round(player.y * T) + 4 - cam.y;
      b.drawImage(d, px - d.width / 2, py - d.height / 2);
      return;
    }
    if (map.room) return;
    const L = World.lighting(s.clock, LIGHT);
    if (L.warm > 0.01) { b.globalAlpha = L.warm * 0.6; b.fillStyle = '#ff9040'; b.fillRect(0, 0, V.bw, V.bh); }
    if (L.dark > 0.01) { b.globalAlpha = L.dark; b.fillStyle = '#10143a'; b.fillRect(0, 0, V.bw, V.bh); }
    b.globalAlpha = 1;
    if (L.dark < 0.15) return;
    const k = Math.min(1, (L.dark - 0.1) / 0.4);
    b.globalAlpha = k;
    b.fillStyle = '#f8d878';
    for (let i = 0; i < pic.windows.length; i += 2) b.fillRect(pic.windows[i] - cam.x, pic.windows[i + 1] - cam.y, 8, 6);
    const ls = lampSprite();
    b.globalCompositeOperation = 'lighter';
    for (let i = 0; i < pic.lamps.length; i += 3) {
      const x = pic.lamps[i] - cam.x, y = pic.lamps[i + 1] - cam.y;
      if (x < -30 || y < -30 || x > V.bw + 30 || y > V.bh + 30) continue;
      b.drawImage(ls, x - 24, y - 20);
    }
    b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1;
  }

  /**
   * Draw one frame of the world.
   * scene: { world, state, map (id), player: actor, actors: [actor], things: [{ kind, x, y }], rustle, fade }
   */
  function draw(scene) {
    const b = V.b, map = World.mapOf(scene.world, scene.map), s = scene.state;
    check(scene.actors.length <= MAX_ACTORS, 'too many actors to draw');
    const pic = WK.MapCache.get(scene.world, map, s);
    const p = scene.player;
    // the camera follows Ren's sprite pixel, so Ren stays still on screen and only the world scrolls
    const cam = camera(pic, Math.round(p.x * T) + T / 2, Math.round(p.y * T) + T / 2 - 4, CAM);
    b.fillStyle = '#000'; b.fillRect(0, 0, V.bw, V.bh);
    blit(b, Math.floor(V.time * 1.6) % 2 ? pic.ground2 : pic.ground, cam);
    things(b, scene.things, cam);
    depthOrder(scene.actors, p.hidden ? null : p);
    for (let i = 0; i < LIST.length; i++) drawActor(b, LIST[i], cam, pic);
    rustle(b, scene.rustle, cam);
    blit(b, pic.over, cam);
    light(b, s, pic, cam, map, p);
    if (scene.fade > 0) { b.globalAlpha = Math.min(1, scene.fade); b.fillStyle = '#000'; b.fillRect(0, 0, V.bw, V.bh); b.globalAlpha = 1; }
    R.present();
  }

  /** Actors back to front by y, into LIST, with no new arrays (insertion sort; there are few). */
  function depthOrder(actors, player) {
    LIST.length = 0;
    const n = actors.length + (player ? 1 : 0);
    for (let i = 0; i < n && i <= MAX_ACTORS; i++) {
      const a = i < actors.length ? actors[i] : player;
      let j = LIST.length;
      LIST.push(a);
      for (let k = 0; k < MAX_ACTORS && j > 0 && LIST[j - 1].y > a.y; k++, j--) LIST[j] = LIST[j - 1];
      LIST[j] = a;
    }
  }

  function things(b, list, cam) {
    for (let i = 0; i < list.length; i++) {
      const t = list[i], x = t.x * T - cam.x, y = t.y * T - cam.y;
      if (x < -T || y < -T || x > V.bw || y > V.bh) continue;
      if (t.kind === 'boulder') b.drawImage(Spr.boulder(), x, y);
      else if (t.kind === 'bag') b.drawImage(Spr.bag(), x + 2, y + 4);
      else if (t.kind === 'glint' && Math.floor(V.time * 2 + t.x) % 3 !== 0) b.drawImage(Spr.glint(Math.floor(V.time * 4) % 2), x + 9, y - 2);
    }
  }

  WK.View = { draw, camera };
}(window.WK));

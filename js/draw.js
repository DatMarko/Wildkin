/* Wildkin: the per-frame world picture, and the light of the time of day. */
(function (WK) {
  'use strict';
  const D = WK.Data, Art = WK.Art, World = WK.World, Render = WK.Render;
  const V = Render.V, R = Render.R;
  const PLAYER_LOOK = { body: '#4f7fd8', hat: '#e8574f', bag: true };
  const actorBuf = [];       // reused every frame
  let actorCount = 0;
  let markFont = '';

  function init(map, canvas) {
    R.map = map;
    V.cv = canvas; V.ctx = canvas.getContext('2d');
    R.layer = Render.buildLayer();
    R.lightCv = document.createElement('canvas');
    R.lightCtx = R.lightCv.getContext('2d');
    R.glow = makeGlow();
    collectLights(map);
    for (let i = 0; i < Render.DARK_STEPS; i++) {
      const a = (0.62 * i / (Render.DARK_STEPS - 1)).toFixed(3);
      R.darkStyles.push('rgba(14,16,46,' + a + ')');
      R.warmStyles.push('rgba(255,140,60,' + (0.22 * i / (Render.DARK_STEPS - 1)).toFixed(3) + ')');
    }
    for (let i = 0; i < Render.MAX_ACTORS; i++) actorBuf.push({ y: 0, who: null });
  }

  /** One soft white disc, drawn once and stamped wherever there is light. */
  function makeGlow() {
    const g = document.createElement('canvas');
    g.width = g.height = 128;
    const c = g.getContext('2d'), grd = c.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.45, 'rgba(255,255,255,.75)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = grd; c.fillRect(0, 0, 128, 128);
    return g;
  }

  /** Lamp posts, lit windows and the Hearthstone, as flat [x, y, radius] triples in tiles. */
  function collectLights(map) {
    const list = [];
    for (let y = 0; y < D.MAP_H; y++) for (let x = 0; x < D.MAP_W; x++) if (map[y][x] === 'L') list.push(x + 0.5, y + 0.2, 3.2);
    for (let k = 0; k < D.BUILDINGS.length; k++) {
      const b = D.BUILDINGS[k];
      list.push(b.door[0] + 0.5, b.door[1] + 0.6, b.glass ? 2.4 : 1.8);
    }
    list.push(29, 26, 4.5);
    R.lamps = new Float32Array(list);
  }

  function resize() {
    V.dpr = Math.min(window.devicePixelRatio || 1, 2);
    V.W = window.innerWidth; V.H = window.innerHeight;
    V.cv.width = Math.round(V.W * V.dpr); V.cv.height = Math.round(V.H * V.dpr);
    V.TS = Math.max(34, Math.min(60, Math.round(Math.min(V.W, V.H) / 10)));
    R.lightCv.width = Math.ceil(V.W / 2); R.lightCv.height = Math.ceil(V.H / 2);
    markFont = '900 ' + Math.round(V.TS * 0.5) + 'px ' + getComputedStyle(document.body).fontFamily;
  }

  const cam = { x0: 0, y0: 0 };
  function setCamera(fx, fy) {
    const vw = V.W / V.TS, vh = V.H / V.TS;
    const cx = vw >= D.MAP_W ? D.MAP_W / 2 : Math.max(vw / 2, Math.min(D.MAP_W - vw / 2, fx + 0.5));
    const cy = vh >= D.MAP_H ? D.MAP_H / 2 : Math.max(vh / 2, Math.min(D.MAP_H - vh / 2, fy + 0.5));
    cam.x0 = cx - vw / 2; cam.y0 = cy - vh / 2;
  }
  const sx = (tx) => (tx - cam.x0) * V.TS;
  const sy = (ty) => (ty - cam.y0) * V.TS;

  function drawWater(ctx) {
    const vx0 = Math.floor(cam.x0) - 1, vy0 = Math.floor(cam.y0) - 1;
    const vx1 = vx0 + Math.ceil(V.W / V.TS) + 3, vy1 = vy0 + Math.ceil(V.H / V.TS) + 3;
    ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = Math.max(1, V.TS / 22);
    for (let y = vy0; y < vy1; y++) {
      for (let x = vx0; x < vx1; x++) {
        if (World.tileAt(R.map, x, y) !== '~') continue;
        const ph = Math.sin(V.time * 1.6 + x * 1.7 + y * 2.3);
        if (ph < 0.3) continue;
        ctx.globalAlpha = (ph - 0.3) * 0.9;
        const wx = sx(x) + V.TS * (0.25 + 0.2 * Math.sin(x * 3.1 + y)), wy = sy(y) + V.TS * (0.4 + 0.2 * Math.cos(x + y * 2.7));
        ctx.beginPath(); ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + V.TS * 0.15, wy - V.TS * 0.08, wx + V.TS * 0.3, wy); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawHearth(ctx) {
    const hx = sx(29), hy = sy(26), TS = V.TS, fl = 1 + Math.sin(V.time * 9) * 0.08 + Math.sin(V.time * 13.7) * 0.05;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = 0.35;
    ctx.drawImage(R.glow, hx - TS * 1.8 * fl, hy - TS * 2 * fl, TS * 3.6 * fl, TS * 3.6 * fl);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 3; i++) {
      const fh = TS * (0.55 + 0.15 * Math.sin(V.time * 10 + i * 2)) * fl;
      Art.poly(ctx, [hx - TS * 0.3 + i * TS * 0.22, hy - TS * 0.05, hx - TS * 0.18 + i * TS * 0.2, hy - fh, hx - TS * 0.06 + i * TS * 0.22, hy - TS * 0.05], i === 1 ? '#ffe27a' : '#ff9a3c');
    }
  }

  function drawCaches(ctx, state) {
    for (let i = 0; i < D.CACHES.length; i++) {
      const c = D.CACHES[i];
      if (state.caches.has(c.id)) continue;
      const x = sx(c.x), y = sy(c.y);
      if (x < -V.TS || y < -V.TS || x > V.W + V.TS || y > V.H + V.TS) continue;
      Art.jar(ctx, x + V.TS / 2, y + V.TS * 0.62 + Math.sin(V.time * 3 + c.x) * V.TS * 0.05, V.TS * 0.75, 0.8 + Math.sin(V.time * 4) * 0.2);
    }
  }

  /* Hidden lore places twinkle until they are read. Coordinates are worked out once. */
  const spotKeys = Object.keys(WK.Journal.SPOTS);
  const spotXY = new Int16Array(spotKeys.length * 2);
  for (let i = 0; i < spotKeys.length; i++) {
    const p = spotKeys[i].split(',');
    spotXY[i * 2] = +p[0]; spotXY[i * 2 + 1] = +p[1];
  }
  function drawSpots(ctx, state) {
    for (let i = 0; i < spotKeys.length; i++) {
      if (state.lore.has(WK.Journal.SPOTS[spotKeys[i]])) continue;
      const tx = spotXY[i * 2], ty = spotXY[i * 2 + 1];
      const x = sx(tx) + V.TS * 0.5, y = sy(ty) + V.TS * 0.35;
      if (x < -V.TS || y < -V.TS || x > V.W + V.TS || y > V.H + V.TS) continue;
      const k = 0.5 + 0.5 * Math.sin(V.time * 2.6 + tx * 1.7 + ty), r = V.TS * (0.12 + 0.1 * k);
      ctx.globalAlpha = 0.35 + 0.5 * k;
      ctx.drawImage(R.glow, x - r * 2.2, y - r * 2.2, r * 4.4, r * 4.4);
      ctx.fillStyle = '#fff6c8';
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.6); ctx.lineTo(x + r * 0.35, y - r * 0.35); ctx.lineTo(x + r * 1.6, y);
      ctx.lineTo(x + r * 0.35, y + r * 0.35); ctx.lineTo(x, y + r * 1.6); ctx.lineTo(x - r * 0.35, y + r * 0.35);
      ctx.lineTo(x - r * 1.6, y); ctx.lineTo(x - r * 0.35, y - r * 0.35); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  WK.Draw = { init, resize, setCamera, sx, sy, cam, drawWater, drawHearth, drawCaches, drawSpots, PLAYER_LOOK,
    get actorBuf() { return actorBuf; }, get markFont() { return markFont; },
    get actorCount() { return actorCount; }, set actorCount(n) { actorCount = n; } };
}(window.WK));

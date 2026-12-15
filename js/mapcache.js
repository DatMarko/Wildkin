/* Wildkin: the finished picture of each map. Painted once when Ren first enters,
   kept for the few most recent maps, and redrawn only when he changes the map
   (a cleared obstacle or a filled pit). */
(function (WK) {
  'use strict';
  const T = WK.Render.TILE, P = WK.TilePaint, M = WK.MapPaint, World = WK.World, check = WK.Check.check;
  const KEEP = 4;                 // pictures kept at once, to spare memory on phones
  const TALL = 'TLZV';
  const cache = [];               // { id, key, pic }

  /** The plain ground a map uses under things like signs and rocks. */
  function baseFor(m) {
    if (m.id === 'quarry') return P.gravel;
    if (m.id === 'cave') return P.caveFloor;
    if (m.id === 'grove') return P.groveFloor;
    if (m.id === 'hill') return P.hillGrass;
    if (m.room) return M.FLOOR[m.id] === '+' ? M.labFloor : M.woodFloor;
    return P.grass;
  }

  function painterFor(ch, m) {
    const base = baseFor(m);
    const table = {
      '.': (c, x, y, n, r) => P.grass(c, x, y, r), f: (c, x, y, n, r) => P.flowers(c, x, y, r), ',': (c, x, y) => P.tallGrass(c, x, y),
      ';': (c, x, y, n, r) => P.reeds(c, x, y, r), g: (c, x, y, n, r) => P.groveFloor(c, x, y, r), '"': (c, x, y, n, r) => P.ferns(c, x, y, r),
      h: (c, x, y, n, r) => P.hillGrass(c, x, y, r), ':': (c, x, y, n, r) => P.path(c, x, y, r), '=': (c, x, y) => P.pave(c, x, y),
      '%': (c, x, y, n, r) => P.gravel(c, x, y, r), '&': (c, x, y, n, r) => P.rubble(c, x, y, r), _: (c, x, y, n, r) => P.sand(c, x, y, r),
      r: (c, x, y, n, r) => P.caveFloor(c, x, y, r), '~': (c, x, y, n) => P.water(c, x, y, n, 0), s: (c, x, y, n, r) => P.shallows(c, x, y, n, 0, r),
      b: (c, x, y) => P.boards(c, x, y), x: (c, x, y, n) => P.gap(c, x, y, n, 0), C: (c, x, y, n, r) => P.cliff(c, x, y, n, r),
      '^': (c, x, y) => P.steps(c, x, y), E: (c, x, y, n) => P.hedge(c, x, y, n), F: (c, x, y, n, r) => P.fence(c, x, y, n, r),
      G: (c, x, y, n) => M.greenhouse(c, x, y, n), '#': (c, x, y, n) => M.wall(c, x, y, n, m.id), '+': (c, x, y) => M.labFloor(c, x, y),
      '-': (c, x, y) => M.woodFloor(c, x, y), '*': (c, x, y) => M.rug(c, x, y),
    };
    if (table[ch]) return { under: null, paint: table[ch] };
    return { under: base, paint: thingPainter(ch, m) };
  }

  function thingPainter(ch, m) {
    const table = {
      R: (c, x, y) => P.rock(c, x, y), '0': (c, x, y) => P.rockfall(c, x, y), S: (c, x, y) => P.sign(c, x, y), W: (c, x, y) => P.kit(c, x, y),
      B: (c, x, y) => P.bench(c, x, y), O: (c, x, y, n) => P.fountain(c, x, y, n), t: (c, x, y, n, r) => P.thornbush(c, x, y, r),
      l: (c, x, y, n, r) => P.leafPile(c, x, y, r), u: (c, x, y) => P.pit(c, x, y), U: (c, x, y, n) => P.mat(c, x, y, n, m.id === 'cave'),
      v: (c, x, y, n, r) => P.ledge(c, x, y, n, r, baseFor(m)), K: (c, x, y) => M.caveMouth(c, x, y),
      a: (c, x, y, n) => M.labBench(c, x, y, n), M: (c, x, y) => M.computer(c, x, y), j: (c, x, y) => M.jarShelf(c, x, y),
      I: (c, x, y, n) => M.incubator(c, x, y, n), k: (c, x, y) => M.bookshelf(c, x, y), p: (c, x, y) => M.plant(c, x, y),
      q: (c, x, y, n) => M.bed(c, x, y, n), n: (c, x, y) => M.table(c, x, y), z: (c, x, y) => M.oven(c, x, y),
      c: (c, x, y, n) => M.counter(c, x, y, n), y: (c, x, y) => M.crate(c, x, y),
      D: (c, x, y, n) => { if (n(0, -1) === 'G') M.greenhouse(c, x, y, n); P.box(c, x + 3, y + 2, 10, 14, '#4a7a6a'); },
    };
    return table[ch] || (() => {});
  }

  /** Paint every tile of a map, then buildings, then tall things in row order. */
  function paintMap(world, m, state) {
    check(m.w * m.h <= P.MAX_TILES, 'map too big to paint: ' + m.id);
    const ground = WK.Render.canvas(m.w * T, m.h * T), over = WK.Render.canvas(m.w * T, m.h * T);
    const g = WK.Render.ctxOf(ground), o = WK.Render.ctxOf(over);
    const at = (x, y) => World.tileAt(world, state, m.id, x, y);
    const pic = { ground, over, lamps: [], windows: [], water: [], w: m.w, h: m.h };
    for (let y = 0; y < m.h; y++) {
      for (let x = 0; x < m.w; x++) paintTile(g, m, at, x, y, pic);
    }
    for (let i = 0; i < m.buildings.length; i++) M.building(g, m, m.buildings[i], pic.lamps, pic.windows);
    for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) if (TALL.includes(m.rows[y][x])) paintTall(g, o, m, x, y, pic);
    pic.ground2 = pic.water.length ? waterFrame(ground, m, at, pic.water) : ground;
    return pic;
  }

  function paintTile(g, m, at, x, y, pic) {
    const ch = at(x, y), n = (dx, dy) => at(x + dx, y + dy), r = P.rnd(x, y, m.id.length);
    if (ch === 'H' || TALL.includes(ch)) { baseFor(m)(g, x * T, y * T, r); return; }
    const p = painterFor(ch, m);
    if (p.under) p.under(g, x * T, y * T, r);
    p.paint(g, x * T, y * T, n, r);
    if (ch === '~' || ch === 's') pic.water.push(x, y, ch === 's' ? 1 : 0);
  }

  /** The second water frame: a copy of the ground with every water tile painted again, its ripples moved on. */
  function waterFrame(ground, m, at, list) {
    const cv = WK.Render.canvas(ground.width, ground.height), c = WK.Render.ctxOf(cv);
    c.drawImage(ground, 0, 0);
    for (let i = 0; i < list.length; i += 3) {
      const x = list[i], y = list[i + 1], n = (dx, dy) => at(x + dx, y + dy);
      if (list[i + 2]) P.shallows(c, x * T, y * T, n, 1, P.rnd(x, y, m.id.length));
      else P.water(c, x * T, y * T, n, 1);
    }
    return cv;
  }

  /** Trees, lamps, the big oak and the waterwheel rise above their tile. The rising part is copied to the overlay. */
  function paintTall(g, o, m, x, y, pic) {
    const ch = m.rows[y][x], px = x * T, py = y * T;
    const draw = { T: M.tree, L: M.lamp, Z: M.bigOak, V: M.wheel }[ch];
    if (ch === 'Z' && (m.rows[y][x - 1] === 'Z' || (y > 0 && m.rows[y - 1][x] === 'Z'))) return;
    if (ch === 'V' && y > 0 && m.rows[y - 1][x] === 'V') return;
    draw(g, px, py);
    const rise = ch === 'Z' ? 12 : ch === 'L' ? 10 : ch === 'T' ? 6 : 0;
    if (rise > 0) {
      o.save(); o.beginPath(); o.rect(px - 2, py - rise, ch === 'Z' ? 36 : 20, rise); o.clip(); draw(o, px, py); o.restore();
    }
    if (ch === 'L') pic.lamps.push(px + 8, py - 6, 3);
  }

  /** The picture for a map, painted if needed. key changes when Ren changes the map. */
  function get(world, m, state) {
    for (let i = 0; i < cache.length; i++) {   // nothing cleared since last time: the picture still holds
      if (cache[i].id === m.id && cache[i].size === state.cleared.size && cache[i].state === state) return cache[i].pic;
    }
    const key = clearedKey(m.id, state);
    for (let i = 0; i < cache.length; i++) {
      if (cache[i].id !== m.id) continue;
      if (cache[i].key === key) { cache[i].size = state.cleared.size; cache[i].state = state; return cache[i].pic; }
      cache.splice(i, 1);
      break;
    }
    const pic = paintMap(world, m, state);
    cache.unshift({ id: m.id, key, pic, size: state.cleared.size, state });
    if (cache.length > KEEP) cache.length = KEEP;
    return pic;
  }

  function clearedKey(id, state) {
    let n = 0;
    state.cleared.forEach((k) => { if (k.indexOf(id + ':') === 0) n += 1; });
    return n;
  }

  function forget() { cache.length = 0; }

  WK.MapCache = { get, forget, baseFor };
}(window.WK));

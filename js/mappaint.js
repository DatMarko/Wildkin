/* Wildkin: painting whole maps. Rooms, buildings, trees and lamps, and the cache of
   finished pictures for each map. */
(function (WK) {
  'use strict';
  const T = WK.Render.TILE, P = WK.TilePaint, C = P.C, box = P.box, dot = P.dot;
  const World = WK.World;

  /* ---------- rooms ---------- */
  const WALLPAPER = {
    lab: ['#e8ecf0', '#c8d0d8'], dorm: ['#a8c0e0', '#88a0c8'], greenhouse: ['#c8e8d8', '#a0d0b8'], bakery: ['#f0dcb0', '#e0c088'],
    store: ['#b8d8a8', '#98b888'], library: ['#c8a880', '#a88860'], piphouse: ['#f0e098', '#d8c070'], warden: ['#a87848', '#885828'],
    mill: ['#b89068', '#987048'], office: ['#c0c4cc', '#a0a4ac'], boathouse: ['#98b8d0', '#7898b0'],
  };
  const FLOOR = { lab: '+', greenhouse: '+' };

  function wall(c, x, y, n, room) {
    const wp = WALLPAPER[room] || WALLPAPER.lab;
    if (n(0, 1) === '#' || n(0, 1) === 'T') { box(c, x, y, T, T, '#403838'); return; }
    box(c, x, y, T, T, wp[0]);
    for (let i = 0; i < 4; i++) box(c, x + i * 4 + 1, y + 2, 1, 9, wp[1]);
    box(c, x, y, T, 2, wp[1]); box(c, x, y + 11, T, 1, C.woodL);
    box(c, x, y + 12, T, 3, C.woodD); box(c, x, y + 15, T, 1, C.ink);
    const tx = x >> 4, ty = (y >> 4) + String(room).length, side = n(-1, 0) === '#' && n(1, 0) === '#';
    if (side && (tx * 5 + ty * 3) % 7 === 0) {
      box(c, x + 3, y + 2, 10, 8, C.woodD); box(c, x + 4, y + 3, 8, 6, '#a8d8f0');
      box(c, x + 4, y + 3, 8, 2, '#d0ecf8'); box(c, x + 7, y + 3, 2, 6, C.woodD); dot(c, x + 5, y + 4, C.white);
    } else if (side && (tx * 3 + ty * 5) % 11 === 0) {
      box(c, x + 4, y + 3, 8, 7, C.ink); box(c, x + 5, y + 4, 6, 5, '#e8d8a8');
      box(c, x + 5, y + 6, 6, 3, '#78a860'); dot(c, x + 9, y + 5, '#f8c048');
    }
  }
  function labFloor(c, x, y) {
    box(c, x, y, T, T, '#e4e6ee'); box(c, x, y, 8, 8, '#d0d4e0'); box(c, x + 8, y + 8, 8, 8, '#d0d4e0');
  }
  /** Floorboards: rows of planks with staggered ends, each a shade apart, with a grain mark here and there. */
  function woodFloor(c, x, y) {
    box(c, x, y, T, T, '#c89860');
    const tx = x >> 4, ty = y >> 4, tones = ['#c89860', '#c09058', '#cca068'];
    for (let i = 0; i < 4; i++) {
      const sy = y + i * 4, cut = (tx * 7 + ty * 3 + i * 5) % 12 + 2;
      box(c, x, sy, cut, 3, tones[(tx + i) % 3]); box(c, x + cut + 1, sy, T - cut - 1, 3, tones[(tx + i + 1) % 3]);
      box(c, x + cut, sy, 1, 3, '#a87840'); box(c, x, sy + 3, T, 1, '#a87840');
      if ((tx + ty + i) % 4 === 0) box(c, x + (cut + 4) % 13, sy + 1, 2, 1, '#b48450');
    }
  }
  /** A rug that joins up with its neighbours: a dark border and a gold line only on its outer edges, a pattern inside. */
  function rug(c, x, y, n) {
    box(c, x, y, T, T, '#d05858');
    const up = n(0, -1) !== '*', dn = n(0, 1) !== '*', lf = n(-1, 0) !== '*', rt = n(1, 0) !== '*';
    if (up) { box(c, x, y, T, 2, '#902c34'); box(c, x, y + 3, T, 1, '#e8c070'); }
    if (dn) { box(c, x, y + 14, T, 2, '#902c34'); box(c, x, y + 12, T, 1, '#e8c070'); }
    if (lf) { box(c, x, y, 2, T, '#902c34'); box(c, x + 3, y + (up ? 3 : 0), 1, T - (up ? 3 : 0) - (dn ? 3 : 0), '#e8c070'); }
    if (rt) { box(c, x + 14, y, 2, T, '#902c34'); box(c, x + 12, y + (up ? 3 : 0), 1, T - (up ? 3 : 0) - (dn ? 3 : 0), '#e8c070'); }
    box(c, x + 7, y + 5, 2, 6, '#b03c44'); box(c, x + 5, y + 7, 6, 2, '#b03c44'); box(c, x + 7, y + 7, 2, 2, '#e8c070');
  }
  function labBench(c, x, y, n) {
    box(c, x, y + 3, T, 12, '#8890a0'); box(c, x, y + 2, T, 5, '#c8d0d8'); box(c, x, y + 2, T, 1, '#e8eef4'); box(c, x, y + 14, T, 2, C.ink);
    box(c, x, y + 7, T, 1, '#606878'); box(c, x + 7, y + 8, 1, 6, '#6a7282'); box(c, x + 5, y + 10, 1, 2, '#d0d8e0'); box(c, x + 9, y + 10, 1, 2, '#d0d8e0');
    if (n(-1, 0) !== 'a') box(c, x, y + 2, 1, 13, C.ink);
    if (n(1, 0) !== 'a') box(c, x + 15, y + 2, 1, 13, C.ink);
    if ((x >> 4) % 2 === 0) { box(c, x + 5, y - 2, 3, 5, '#a0e0f0'); box(c, x + 5, y - 3, 3, 1, C.white); }
  }
  function computer(c, x, y) {
    labBench(c, x, y, () => 'a');
    box(c, x + 3, y - 4, 10, 8, C.ink); box(c, x + 4, y - 3, 8, 6, '#58b8a0'); box(c, x + 7, y + 4, 2, 1, C.ink);
  }
  function jarShelf(c, x, y) {
    box(c, x, y + 1, T, 14, C.woodD); box(c, x + 1, y + 2, 14, 12, '#8a6038'); box(c, x + 1, y + 7, 14, 1, C.woodD);
    for (let i = 0; i < 3; i++) { box(c, x + 2 + i * 5, y + 3, 3, 4, '#c8f0f8'); box(c, x + 2 + i * 5, y + 9, 3, 4, '#c8f0f8'); dot(c, x + 3 + i * 5, y + 4, '#f8e080'); }
  }
  function incubator(c, x, y, n) {
    box(c, x, y + 1, T, 15, '#d8dce4'); box(c, x, y + 1, T, 1, C.ink); box(c, x, y + 15, T, 1, C.ink);
    if (n(-1, 0) !== 'I') box(c, x, y + 1, 1, 15, C.ink);
    if (n(1, 0) !== 'I') { box(c, x + 15, y + 1, 1, 15, C.ink); box(c, x + 11, y + 4, 2, 2, '#58d870'); }
    box(c, x + 2, y + 4, 8, 9, '#a8b0bc');
  }
  function bookshelf(c, x, y) {
    box(c, x, y, T, T, C.woodD); box(c, x + 1, y + 1, 14, 14, '#6a4424'); box(c, x + 1, y + 7, 14, 1, C.woodD);
    const cols = ['#c84848', '#4870c8', '#48a868', '#d8b048', '#8858b8'];
    for (let i = 0; i < 5; i++) { box(c, x + 2 + i * 3, y + 2, 2, 5, cols[i]); box(c, x + 2 + i * 3, y + 9, 2, 5, cols[(i + 2) % 5]); }
  }
  function plant(c, x, y) {
    box(c, x + 5, y + 10, 6, 5, '#b85c34'); box(c, x + 4, y + 10, 8, 1, '#d87848');
    box(c, x + 3, y + 3, 10, 7, C.leafD); box(c, x + 4, y + 2, 8, 6, C.leaf); dot(c, x + 6, y + 4, C.leafL); dot(c, x + 9, y + 5, C.leafL);
  }
  function bed(c, x, y, n) {
    box(c, x + 1, y, 14, T, C.woodD); box(c, x, y, 1, T, C.ink); box(c, x + 15, y, 1, T, C.ink);
    if (n(0, -1) !== 'q') {
      box(c, x, y, T, 1, C.ink); box(c, x + 3, y + 2, 10, 4, C.white); box(c, x + 3, y + 5, 10, 1, '#c8c8d8');
      box(c, x + 2, y + 7, 12, 9, '#5878c8'); box(c, x + 2, y + 7, 12, 2, '#d8e0f0'); box(c, x + 2, y + 9, 12, 1, '#3858a8');
      return;
    }
    box(c, x + 2, y, 12, 14, '#5878c8'); box(c, x + 13, y, 1, 14, '#3858a8'); box(c, x + 2, y + 13, 12, 1, '#3858a8'); box(c, x + 1, y + 15, 14, 1, C.ink);
  }
  function table(c, x, y) {
    P.shadow(c, x + 8, y + 14, 7, 1);
    box(c, x, y + 2, 16, 11, C.ink);
    box(c, x + 1, y + 3, 14, 8, '#a86e3a'); box(c, x + 1, y + 3, 14, 2, '#c88e52'); box(c, x + 1, y + 11, 14, 1, C.woodD);
    box(c, x + 2, y + 12, 2, 3, C.woodD); box(c, x + 12, y + 12, 2, 3, C.woodD);
  }
  function oven(c, x, y) {
    box(c, x, y, T, T, '#a84838'); for (let i = 0; i < 4; i++) box(c, x, y + i * 4 + 3, T, 1, '#802c22');
    box(c, x + 3, y + 7, 10, 7, '#302020'); box(c, x + 4, y + 10, 8, 3, '#f08838'); dot(c, x + 6, y + 9, '#f8d048');
  }
  function counter(c, x, y, n) {
    box(c, x, y + 4, T, 12, '#9a6838'); box(c, x, y + 3, T, 4, '#d8b070'); box(c, x, y + 3, T, 1, '#ecd0a0'); box(c, x, y + 15, T, 1, C.ink);
    box(c, x, y + 7, T, 1, '#7a4e28'); box(c, x + 2, y + 9, 12, 1, '#7a4e28'); box(c, x + 7, y + 11, 2, 1, '#d8b070');
    if (n(-1, 0) !== 'c') box(c, x, y + 3, 1, 13, C.ink);
    if (n(1, 0) !== 'c') box(c, x + 15, y + 3, 1, 13, C.ink);
  }
  function crate(c, x, y) {
    box(c, x + 1, y + 2, 14, 13, C.ink); box(c, x + 2, y + 3, 12, 11, C.wood); box(c, x + 2, y + 8, 12, 1, C.woodD);
    box(c, x + 2, y + 3, 1, 11, C.woodL); box(c, x + 7, y + 3, 1, 11, C.woodD);
  }

  /* ---------- trees, lamps and other tall things ----------
     Each returns pixels that rise into the tile above, which go to the overlay too. */
  /** A canopy from overlapping round clumps: dark outline, mid green, lit clumps at the top left. */
  function canopy(c, x, y, k) {
    const clumps = [[8, 2, 7], [4.5, 4, 4.5], [11.5, 4, 4.5], [8, -1.5, 5], [5, 0, 4], [11, 0, 4]];
    for (let i = 0; i < clumps.length; i++) P.disc(c, x + clumps[i][0] * k, y + clumps[i][1] * k, clumps[i][2] * k + 1, C.leafO);
    for (let i = 0; i < clumps.length; i++) P.disc(c, x + clumps[i][0] * k, y + clumps[i][1] * k, clumps[i][2] * k, C.leafD);
    for (let i = 0; i < clumps.length; i++) P.disc(c, x + (clumps[i][0] - 0.8) * k, y + (clumps[i][1] - 1) * k, (clumps[i][2] - 1.4) * k, C.leaf);
    const lit = [[6, -2.5, 2.2], [3.5, 2, 1.6], [10, 0, 1.8], [7, 3, 1.4]];
    for (let i = 0; i < lit.length; i++) P.disc(c, x + lit[i][0] * k, y + lit[i][1] * k, lit[i][2] * k, C.leafL);
    const dark = [[11, 6], [5, 7], [9, 8], [13, 3], [3, 5]];
    for (let i = 0; i < dark.length; i++) { box(c, x + dark[i][0] * k, y + dark[i][1] * k, 2 * k, k, C.leafO); dot(c, x + dark[i][0] * k + 1, y + dark[i][1] * k - 1, C.leafD); }
  }
  /* Trees are painted once into small pictures and then stamped, which keeps a wooded map quick to draw. */
  const sprites = {};
  function stamp(key, w, h, ox, oy, paint) {
    if (!sprites[key]) { const cv = WK.Render.canvas(w, h); paint(WK.Render.ctxOf(cv), ox, oy); sprites[key] = cv; }
    return sprites[key];
  }
  function treeAt(c, x, y) {
    box(c, x + 6, y + 10, 4, 6, C.trunk); box(c, x + 6, y + 10, 1, 6, C.trunkD); box(c, x + 9, y + 10, 1, 6, C.trunkD);
    box(c, x + 5, y + 15, 6, 1, C.trunkD);
    canopy(c, x, y - 1, 1);
  }
  function oakAt(c, x, y) {
    box(c, x + 12, y + 16, 8, 16, C.trunk); box(c, x + 12, y + 16, 2, 16, C.trunkD); box(c, x + 18, y + 16, 2, 16, C.trunkD);
    box(c, x + 8, y + 29, 16, 3, C.trunkD); box(c, x + 6, y + 30, 4, 2, C.trunkD); box(c, x + 22, y + 30, 4, 2, C.trunkD);
    box(c, x + 15, y + 20, 1, 6, C.trunkD);
    canopy(c, x, y - 2, 2);
  }
  /** A fir: three stacked tiers of needles, outlined, lit on the left. Mixed in among the round trees for variety. */
  function pineAt(c, x, y) {
    box(c, x + 7, y + 11, 2, 5, C.trunk); box(c, x + 8, y + 11, 1, 5, C.trunkD); box(c, x + 6, y + 15, 4, 1, C.trunkD);
    for (let t = 0; t < 3; t++) {
      const top = y - 9 + t * 6, rows = 6 + t;
      for (let row = 0; row < rows; row++) {
        const half = 1 + Math.floor(row * (4 + t) / rows), yy = top + row;
        box(c, x + 8 - half - 1, yy, half * 2 + 2, 1, C.leafO);
        box(c, x + 8 - half, yy, half * 2, 1, row === rows - 1 ? C.leafO : '#2e7a4a');
        if (row < rows - 1) { box(c, x + 8 - half, yy, Math.max(1, half - 1), 1, '#46a062'); }
      }
    }
    dot(c, x + 8, y - 10, C.leafO);
  }
  function tree(c, x, y) {
    const pine = ((x >> 4) * 7 + (y >> 4) * 13) % 10 < 3;
    c.drawImage(pine ? stamp('pine', 24, 28, 4, 12, pineAt) : stamp('tree', 24, 28, 4, 12, treeAt), x - 4, y - 12);
  }
  function bigOak(c, x, y) { c.drawImage(stamp('oak', 44, 60, 6, 26, oakAt), x - 6, y - 26); }
  function lamp(c, x, y) {
    box(c, x + 7, y - 4, 2, 19, C.post); box(c, x + 5, y + 14, 6, 2, C.post);
    box(c, x + 4, y - 9, 8, 6, C.ink); box(c, x + 5, y - 8, 6, 4, C.lamp); box(c, x + 6, y - 10, 4, 1, C.ink);
  }
  function wheel(c, x, y) {
    box(c, x + 1, y + 1, 14, 30, C.woodD);
    for (let i = 0; i < 6; i++) box(c, x + 2, y + 3 + i * 5, 12, 2, C.wood);
    box(c, x + 6, y + 13, 4, 6, C.ink);
  }
  /** A cave mouth: a rounded arch of rock around a dark opening that fades deeper toward the back. */
  function caveMouth(c, x, y) {
    P.disc(c, x + 8, y + 9, 8, '#5a4a3c', 8);
    P.disc(c, x + 8, y + 10, 6, C.ink, 7);
    box(c, x + 2, y + 10, 12, 6, C.ink);
    P.disc(c, x + 8, y + 12, 4, '#101014', 4);
    box(c, x + 1, y + 4, 2, 2, '#8a7a66'); box(c, x + 4, y + 1, 3, 1, '#8a7a66');
  }

  /* ---------- buildings ---------- */
  const STYLE = {
    hall: { roof: '#6a7088', roofD: '#4a5068', wall: '#c8c0b0', wallD: '#a8a090' },
    brick: { roof: '#5a6078', roofD: '#3a4058', wall: '#b85a48', wallD: '#8a3a2c', tex: 'brick' },
    dorm: { roof: '#3a9890', roofD: '#2a7068', wall: '#f0e4c8', wallD: '#c8b898' },
    bakery: { roof: '#d86040', roofD: '#a84028', wall: '#f8e8c8', wallD: '#d0b890', awning: ['#e84848', '#f8f8f8'], chimney: true },
    shop: { roof: '#4878d0', roofD: '#3058a8', wall: '#f0f0f0', wallD: '#c8c8d0', awning: ['#4878d0', '#f8f8f8'] },
    library: { roof: '#5a9a58', roofD: '#3a7038', wall: '#d8c8a8', wallD: '#b0a080' },
    house: { roof: '#c84848', roofD: '#983030', wall: '#f0e0c0', wallD: '#c8b490', chimney: true },
    house2: { roof: '#9a6a3a', roofD: '#704a24', wall: '#f8f8f0', wallD: '#d0d0c8', chimney: true },
    cabin: { roof: '#4a7a4a', roofD: '#30583a', wall: '#a87040', wallD: '#7a4e28', tex: 'boards', chimney: true },
    mill: { roof: '#8a5a3a', roofD: '#603c24', wall: '#d8c8a0', wallD: '#b0a078', tex: 'brick' },
    office: { roof: '#d88838', roofD: '#a86020', wall: '#b8bcc4', wallD: '#90949c' },
    boathouse: { roof: '#3a6898', roofD: '#284a70', wall: '#c89060', wallD: '#986838', tex: 'boards' },
  };

  /** A colour moved part of the way to white. */
  function lighten(hex, f) {
    const v = parseInt(hex.slice(1), 16), ch = [(v >> 16) & 255, (v >> 8) & 255, v & 255].map((q) => Math.round(q + (255 - q) * f));
    return '#' + ch.map((q) => q.toString(16).padStart(2, '0')).join('');
  }
  Object.keys(STYLE).forEach((k) => { STYLE[k].roofL = lighten(STYLE[k].roof, 0.22); });

  /** Rows of overlapping tiles, staggered, each lit along its top; a ridge cap and a deep eave. */
  function roof(c, x, y, w, h, s) {
    box(c, x - 2, y - 2, w + 4, h + 2, C.ink);
    box(c, x - 1, y - 1, w + 2, h, s.roof);
    let row = 0;
    for (let j = y + 3; j < y + h - 3 && row < 64; j += 4, row++) {
      box(c, x - 1, j, w + 2, 1, s.roofD);
      box(c, x - 1, j + 1, w + 2, 1, s.roofL || s.roof);
      for (let i = (row % 2) * 4; i < w; i += 8) box(c, x + i, j - 3, 1, 3, s.roofD);
    }
    box(c, x - 1, y - 1, w + 2, 3, s.roofD); box(c, x - 1, y - 1, w + 2, 1, s.roofL || s.roof);
    box(c, x - 1, y + h - 3, w + 2, 2, s.roofD); box(c, x - 2, y + h - 1, w + 4, 1, C.ink);
    box(c, x + w - 4, y + 2, 3, h - 5, 'rgba(0, 0, 0, 0.12)');
    if (s.chimney) {
      const cx = x + w - 22;
      box(c, cx - 1, y - 9, 10, 12, C.ink); box(c, cx, y - 8, 8, 11, '#a85a48'); box(c, cx, y - 8, 8, 2, '#c87a62');
      box(c, cx, y - 3, 8, 1, '#7a3a2c'); box(c, cx + 4, y - 6, 1, 3, '#7a3a2c');
    }
  }
  /** Wall texture for a style: brick courses, wooden boards, or plain plaster. */
  function wallTexture(c, x, top, w, s) {
    if (s.tex === 'brick') {
      for (let j = 0; j < 7; j++) {
        box(c, x, top + 2 + j * 4, w, 1, s.wallD);
        for (let i = (j % 2) * 4; i < w; i += 8) box(c, x + i, top + 3 + j * 4, 1, 3, s.wallD);
      }
    } else if (s.tex === 'boards') {
      for (let j = 0; j < 8; j++) box(c, x, top + 3 + j * 4, w, 1, s.wallD);
    } else {
      for (let i = 0; i < w; i += 16) box(c, x + i, top + 4, 1, 2 * T - 8, 'rgba(0, 0, 0, 0.05)');
    }
  }
  function walls(c, b, s, doorX, lamps, windows) {
    const x = b.x * T, top = (b.y + b.h - 2) * T, w = b.w * T;
    box(c, x - 1, top, w + 2, 2 * T, C.ink);
    box(c, x, top, w, 2 * T, s.wall);
    wallTexture(c, x, top, w, s);
    box(c, x, top, w, 3, 'rgba(0, 0, 0, 0.22)');
    box(c, x, top + 2 * T - 3, w, 3, s.wallD); box(c, x, top + 2 * T - 1, w, 1, 'rgba(0, 0, 0, 0.25)');
    if (s.awning) for (let i = 0; i < b.w * 2; i++) { box(c, x + i * 8, top, 8, 5, s.awning[i % 2]); box(c, x + i * 8, top + 5, 8, 1, 'rgba(0, 0, 0, 0.25)'); }
    for (let tx = b.x; tx < b.x + b.w; tx++) {
      if (tx === doorX || (tx - b.x) % 2 === 0) continue;
      const wx = tx * T + 3, wy = top + 6;
      box(c, wx - 1, wy - 1, 12, 10, C.ink); box(c, wx, wy, 10, 8, '#f0f0e8');
      box(c, wx + 1, wy + 1, 8, 6, '#6a9ad0'); box(c, wx + 1, wy + 1, 8, 2, '#a8d0f0'); dot(c, wx + 2, wy + 3, '#d8f0ff');
      box(c, wx + 5, wy + 1, 1, 6, '#f0f0e8'); box(c, wx + 1, wy + 4, 8, 1, '#f0f0e8');
      box(c, wx - 2, wy + 8, 14, 2, C.ink); box(c, wx - 1, wy + 8, 12, 1, '#d8d0c0');
      windows.push(wx + 1, wy + 1);
    }
    if (doorX >= 0) {
      const dx = doorX * T, dy = (b.y + b.h - 1) * T;
      box(c, dx + 1, dy - 1, 14, T + 1, C.ink); box(c, dx + 2, dy, 12, T, '#d8d0c0');
      box(c, dx + 3, dy + 1, 10, 15, '#7a4626'); box(c, dx + 4, dy + 2, 3, 5, '#5a3018'); box(c, dx + 9, dy + 2, 3, 5, '#5a3018');
      box(c, dx + 4, dy + 9, 3, 5, '#5a3018'); box(c, dx + 9, dy + 9, 3, 5, '#5a3018'); dot(c, dx + 11, dy + 8, '#f8d048');
      lamps.push(doorX * T + 8, dy - 2, 1);
    }
  }
  function building(c, m, b, lamps, windows) {
    const s = STYLE[b.style] || STYLE.house;
    const d = m.doors.find((o) => o.x >= b.x && o.x < b.x + b.w && o.y === b.y + b.h - 1);
    box(c, (b.x + b.w) * T + 1, b.y * T + 4, 5, b.h * T - 4, C.shadow || 'rgba(20, 50, 30, 0.26)');
    roof(c, b.x * T, b.y * T, b.w * T, (b.h - 2) * T, s);
    walls(c, b, s, d ? d.x : -1, lamps, windows);
  }
  function greenhouse(c, x, y, n) {
    box(c, x, y, T, T, '#c8f0e8'); box(c, x, y, T, 1, C.white); box(c, x + 7, y, 1, T, C.white); box(c, x, y + 7, T, 1, C.white);
    if (n(0, -1) !== 'G' && n(0, -1) !== 'D') box(c, x, y, T, 2, '#6aa898');
    if (n(-1, 0) !== 'G' && n(-1, 0) !== 'D') box(c, x, y, 2, T, '#6aa898');
    if (n(1, 0) !== 'G' && n(1, 0) !== 'D') box(c, x + 14, y, 2, T, '#6aa898');
  }

  WK.MapPaint = { WALLPAPER, FLOOR, wall, labFloor, woodFloor, rug, labBench, computer, jarShelf, incubator, bookshelf, plant, bed,
    table, oven, counter, crate, tree, bigOak, lamp, wheel, caveMouth, building, greenhouse, STYLE };
  WK.Check.check(World !== undefined, 'map painting needs the world');
}(window.WK));

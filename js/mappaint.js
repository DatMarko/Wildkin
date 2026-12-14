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
    for (let i = 0; i < 4; i++) box(c, x + i * 4 + 1, y, 1, 12, wp[1]);
    box(c, x, y + 12, T, 3, C.woodD); box(c, x, y + 15, T, 1, C.ink);
  }
  function labFloor(c, x, y) {
    box(c, x, y, T, T, '#e4e6ee'); box(c, x, y, 8, 8, '#d0d4e0'); box(c, x + 8, y + 8, 8, 8, '#d0d4e0');
  }
  function woodFloor(c, x, y) {
    box(c, x, y, T, T, '#c89860');
    for (let i = 0; i < 4; i++) box(c, x, y + i * 4 + 3, T, 1, '#a87840');
    dot(c, x + ((y >> 2) % 3) * 5 + 2, y + 1, '#a87840');
  }
  function rug(c, x, y) { box(c, x, y, T, T, '#c04848'); box(c, x + 2, y + 2, 12, 12, '#d86060'); box(c, x + 2, y + 7, 12, 1, '#e8c070'); }
  function labBench(c, x, y, n) {
    box(c, x, y + 3, T, 12, '#8890a0'); box(c, x, y + 2, T, 5, '#c8d0d8'); box(c, x, y + 14, T, 2, C.ink);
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
    box(c, x + 1, y, 14, T, C.woodD);
    if (n(0, -1) !== 'q') { box(c, x + 2, y + 1, 12, 5, C.white); box(c, x + 2, y + 7, 12, 9, '#5878c8'); return; }
    box(c, x + 2, y, 12, 14, '#5878c8'); box(c, x + 2, y + 13, 12, 1, '#3858a8');
  }
  function table(c, x, y) {
    box(c, x + 1, y + 3, 14, 8, '#a86e3a'); box(c, x + 1, y + 3, 14, 2, '#c88e52'); box(c, x + 1, y + 11, 14, 1, C.woodD);
    box(c, x + 2, y + 12, 2, 3, C.woodD); box(c, x + 12, y + 12, 2, 3, C.woodD);
  }
  function oven(c, x, y) {
    box(c, x, y, T, T, '#a84838'); for (let i = 0; i < 4; i++) box(c, x, y + i * 4 + 3, T, 1, '#802c22');
    box(c, x + 3, y + 7, 10, 7, '#302020'); box(c, x + 4, y + 10, 8, 3, '#f08838'); dot(c, x + 6, y + 9, '#f8d048');
  }
  function counter(c, x, y, n) {
    box(c, x, y + 4, T, 12, '#9a6838'); box(c, x, y + 3, T, 4, '#d8b070'); box(c, x, y + 15, T, 1, C.ink);
    if (n(-1, 0) !== 'c') box(c, x, y + 3, 1, 13, C.ink);
    if (n(1, 0) !== 'c') box(c, x + 15, y + 3, 1, 13, C.ink);
  }
  function crate(c, x, y) {
    box(c, x + 1, y + 2, 14, 13, C.ink); box(c, x + 2, y + 3, 12, 11, C.wood); box(c, x + 2, y + 8, 12, 1, C.woodD);
    box(c, x + 2, y + 3, 1, 11, C.woodL); box(c, x + 7, y + 3, 1, 11, C.woodD);
  }

  /* ---------- trees, lamps and other tall things ----------
     Each returns pixels that rise into the tile above, which go to the overlay too. */
  function tree(c, x, y) {
    box(c, x + 6, y + 11, 4, 5, C.trunk); box(c, x + 6, y + 11, 1, 5, C.trunkD);
    box(c, x + 1, y - 5, 14, 17, C.leafO); box(c, x, y - 3, 16, 13, C.leafO); box(c, x + 3, y - 6, 10, 1, C.leafO);
    box(c, x + 2, y - 4, 12, 15, C.leafD); box(c, x + 1, y - 2, 14, 11, C.leafD);
    box(c, x + 3, y - 4, 9, 11, C.leaf); box(c, x + 2, y - 2, 11, 8, C.leaf);
    box(c, x + 4, y - 3, 4, 3, C.leafL); box(c, x + 9, y + 1, 3, 2, C.leafL); dot(c, x + 3, y + 3, C.leafL);
  }
  function bigOak(c, x, y) {
    box(c, x + 12, y + 18, 8, 14, C.trunk); box(c, x + 12, y + 18, 2, 14, C.trunkD); box(c, x + 8, y + 29, 16, 3, C.trunkD);
    box(c, x - 1, y - 10, 34, 30, C.leafO); box(c, x + 1, y - 12, 30, 2, C.leafO);
    box(c, x + 1, y - 9, 30, 27, C.leafD); box(c, x + 3, y - 10, 26, 2, C.leafD);
    box(c, x + 3, y - 8, 24, 20, C.leaf); box(c, x + 6, y - 9, 18, 2, C.leaf);
    box(c, x + 6, y - 6, 7, 4, C.leafL); box(c, x + 18, y - 2, 6, 3, C.leafL); box(c, x + 9, y + 6, 5, 3, C.leafL);
  }
  function lamp(c, x, y) {
    box(c, x + 7, y - 4, 2, 19, C.post); box(c, x + 5, y + 14, 6, 2, C.post);
    box(c, x + 4, y - 9, 8, 6, C.ink); box(c, x + 5, y - 8, 6, 4, C.lamp); box(c, x + 6, y - 10, 4, 1, C.ink);
  }
  function wheel(c, x, y) {
    box(c, x + 1, y + 1, 14, 30, C.woodD);
    for (let i = 0; i < 6; i++) box(c, x + 2, y + 3 + i * 5, 12, 2, C.wood);
    box(c, x + 6, y + 13, 4, 6, C.ink);
  }
  function caveMouth(c, x, y) {
    box(c, x + 1, y + 2, 14, 14, C.ink); box(c, x + 3, y + 1, 10, 1, C.ink); box(c, x + 2, y + 2, 12, 2, '#383030');
  }

  /* ---------- buildings ---------- */
  const STYLE = {
    hall: { roof: '#6a7088', roofD: '#4a5068', wall: '#c8c0b0', wallD: '#a8a090' },
    brick: { roof: '#5a6078', roofD: '#3a4058', wall: '#b85a48', wallD: '#8a3a2c' },
    dorm: { roof: '#3a9890', roofD: '#2a7068', wall: '#f0e4c8', wallD: '#c8b898' },
    bakery: { roof: '#d86040', roofD: '#a84028', wall: '#f8e8c8', wallD: '#d0b890', awning: ['#e84848', '#f8f8f8'] },
    shop: { roof: '#4878d0', roofD: '#3058a8', wall: '#f0f0f0', wallD: '#c8c8d0', awning: ['#4878d0', '#f8f8f8'] },
    library: { roof: '#5a9a58', roofD: '#3a7038', wall: '#d8c8a8', wallD: '#b0a080' },
    house: { roof: '#c84848', roofD: '#983030', wall: '#f0e0c0', wallD: '#c8b490' },
    house2: { roof: '#9a6a3a', roofD: '#704a24', wall: '#f8f8f0', wallD: '#d0d0c8' },
    cabin: { roof: '#4a7a4a', roofD: '#30583a', wall: '#a87040', wallD: '#7a4e28' },
    mill: { roof: '#8a5a3a', roofD: '#603c24', wall: '#d8c8a0', wallD: '#b0a078' },
    office: { roof: '#d88838', roofD: '#a86020', wall: '#b8bcc4', wallD: '#90949c' },
    boathouse: { roof: '#3a6898', roofD: '#284a70', wall: '#c89060', wallD: '#986838' },
  };

  function roof(c, x, y, w, h, s) {
    box(c, x - 1, y - 2, w + 2, h + 2, C.ink);
    box(c, x, y - 1, w, h, s.roof);
    for (let j = y + 2; j < y + h - 1; j += 4) box(c, x, j, w, 1, s.roofD);
    box(c, x, y - 1, w, 2, s.roofD); box(c, x, y + h - 2, w, 2, s.roofD);
  }
  function walls(c, b, s, doorX, lamps, windows) {
    const x = b.x * T, top = (b.y + b.h - 2) * T, w = b.w * T;
    box(c, x - 1, top, w + 2, 2 * T, C.ink);
    box(c, x, top, w, 2 * T, s.wall); box(c, x, top + 2 * T - 3, w, 3, s.wallD);
    if (s.awning) for (let i = 0; i < b.w * 2; i++) box(c, x + i * 8, top, 8, 4, s.awning[i % 2]);
    for (let tx = b.x; tx < b.x + b.w; tx++) {
      if (tx === doorX || (tx - b.x) % 2 === 0) continue;
      box(c, tx * T + 3, top + 5, 10, 8, C.ink); box(c, tx * T + 4, top + 6, 8, 6, '#88b8e0'); box(c, tx * T + 4, top + 9, 8, 1, C.ink);
      windows.push(tx * T + 4, top + 6);
    }
    if (doorX >= 0) {
      const dx = doorX * T, dy = (b.y + b.h - 1) * T;
      box(c, dx + 2, dy, 12, T, C.ink); box(c, dx + 3, dy + 1, 10, 15, '#6a3c20'); dot(c, dx + 11, dy + 8, '#f8d048');
      lamps.push(doorX * T + 8, dy - 2, 1);
    }
  }
  function building(c, m, b, lamps, windows) {
    const s = STYLE[b.style] || STYLE.house;
    const d = m.doors.find((o) => o.x >= b.x && o.x < b.x + b.w && o.y === b.y + b.h - 1);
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

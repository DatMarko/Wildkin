/* Wildkin: pixel tiles. Every map is painted once, 16 x 16 pixels per tile, into a
   ground picture (two of them, for the water's two frames) and an overlay picture
   that holds the parts drawn over people: tree tops and lamp heads. All art is
   original and made here in code. */
(function (WK) {
  'use strict';
  const T = WK.Render.TILE;
  const MAX_TILES = 64 * 64;

  /* ---------- the palette ---------- */
  const C = {
    ink: '#202028', grass: '#8ed06a', grassD: '#6aae4c', grassL: '#b4e48c',
    tall: '#5aa848', tallD: '#2f7a32', tallL: '#90d870', reed: '#7ab058', reedD: '#4a7a38', reedT: '#c8b070',
    grove: '#5e8e4a', groveD: '#3e6a36', groveL: '#86b064', fern: '#2e6a34', fernL: '#5aa050',
    hill: '#7cbc62', hillD: '#5a9a4a',
    path: '#e6cf98', pathD: '#c8ae74', pathL: '#f6e6bc', pave: '#dad2c2', paveD: '#b4aa98',
    gravel: '#d6c6a4', gravelD: '#ae9c7a', gravelL: '#f0e4c8', sand: '#f0e0a6', sandD: '#d6c084',
    cave: '#867666', caveD: '#62544a', caveL: '#a69482',
    water: '#5088e8', waterD: '#3868c8', waterL: '#98c0f8', foam: '#d8ecff', shallow: '#78b0f0',
    wood: '#b47c44', woodD: '#7a4e28', woodL: '#d8a464',
    leaf: '#46924a', leafD: '#2e6a34', leafL: '#70c060', leafO: '#1a3c22', trunk: '#7a5232', trunkD: '#523420',
    rock: '#a8a8b0', rockD: '#787884', rockL: '#d0d0d8', cliff: '#b0946e', cliffD: '#86704e', cliffL: '#d0b88e',
    hedge: '#3e8a40', hedgeD: '#2a6230', thorn: '#8a6a40', thornD: '#5a4024',
    leafPile: '#d88a3a', leafPileD: '#a85a24', leafPileL: '#f0b860',
    white: '#f8f8f8', lamp: '#f8e8a0', post: '#46506a',
  };

  function rnd(x, y, k) {
    let h = (x * 374761393 + y * 668265263 + (k || 0) * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    return () => { h = (h * 1103515245 + 12345) | 0; return ((h >>> 8) & 0xffff) / 65536; };
  }
  function box(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function dot(c, x, y, col) { c.fillStyle = col; c.fillRect(x, y, 1, 1); }

  /* ---------- ground ---------- */
  function grass(c, x, y, r) {
    box(c, x, y, T, T, C.grass);
    for (let i = 0; i < 3; i++) {
      const gx = x + 1 + Math.floor(r() * 13), gy = y + 2 + Math.floor(r() * 12);
      dot(c, gx, gy, C.grassD); dot(c, gx + 2, gy, C.grassD); dot(c, gx + 1, gy + 1, C.grassD);
    }
    if (r() < 0.3) dot(c, x + Math.floor(r() * 15), y + Math.floor(r() * 15), C.grassL);
  }
  function flowers(c, x, y, r) {
    grass(c, x, y, r);
    const cols = ['#f8f8f8', '#f86878', '#f8d040'];
    for (let i = 0; i < 2; i++) {
      const fx = x + 3 + Math.floor(r() * 9) + i * 0, fy = y + 3 + i * 7, col = cols[Math.floor(r() * 3)];
      dot(c, fx, fy - 1, col); dot(c, fx - 1, fy, col); dot(c, fx + 1, fy, col); dot(c, fx, fy + 1, col); dot(c, fx, fy, '#f8b030');
    }
  }
  function blades(c, x, y, base, dark, light) {
    box(c, x, y, T, T, base);
    for (let k = 0; k < 4; k++) {
      const bx = x + (k % 2) * 8, by = y + Math.floor(k / 2) * 8;
      for (let i = 0; i < 4; i++) {
        const lx = bx + 1 + i * 2, top = by + (i % 2 === 0 ? 1 : 3);
        box(c, lx, top, 1, by + 7 - top, dark);
        dot(c, lx, top, light);
      }
      box(c, bx, by + 7, 8, 1, dark);
    }
  }
  function tallGrass(c, x, y) { blades(c, x, y, C.tall, C.tallD, C.tallL); }
  function reeds(c, x, y, r) {
    box(c, x, y, T, T, C.reed);
    for (let i = 0; i < 6; i++) {
      const lx = x + 1 + i * 2 + Math.floor(r() * 2), top = y + 1 + Math.floor(r() * 5);
      box(c, lx, top, 1, y + 15 - top, C.reedD);
      box(c, lx, top, 1, 2, C.reedT);
    }
  }
  function groveFloor(c, x, y, r) {
    box(c, x, y, T, T, C.grove);
    for (let i = 0; i < 4; i++) dot(c, x + Math.floor(r() * 16), y + Math.floor(r() * 16), r() < 0.5 ? C.groveD : C.groveL);
  }
  function ferns(c, x, y, r) {
    groveFloor(c, x, y, r);
    for (let k = 0; k < 3; k++) {
      const fx = x + 2 + k * 5, fy = y + 3 + Math.floor(r() * 3);
      for (let i = 0; i < 6; i++) { dot(c, fx + 2, fy + i * 2, C.fern); dot(c, fx + 1, fy + i * 2 + 1, C.fernL); dot(c, fx + 3, fy + i * 2 + 1, C.fernL); }
    }
  }
  function hillGrass(c, x, y, r) {
    box(c, x, y, T, T, C.hill);
    for (let i = 0; i < 2; i++) { const gx = x + Math.floor(r() * 14), gy = y + Math.floor(r() * 14); dot(c, gx, gy, C.hillD); dot(c, gx + 1, gy - 1, C.hillD); }
  }
  function speckled(c, x, y, r, [base, dark, light], n) {
    box(c, x, y, T, T, base);
    for (let i = 0; i < n; i++) dot(c, x + Math.floor(r() * 16), y + Math.floor(r() * 16), r() < 0.6 ? dark : light);
  }
  function path(c, x, y, r) { speckled(c, x, y, r, [C.path, C.pathD, C.pathL], 5); }
  function pave(c, x, y) {
    box(c, x, y, T, T, C.pave);
    box(c, x, y + 7, T, 1, C.paveD); box(c, x, y + 15, T, 1, C.paveD);
    box(c, x + 7, y, 1, 7, C.paveD); box(c, x + 3, y + 8, 1, 7, C.paveD); box(c, x + 11, y + 8, 1, 7, C.paveD);
  }
  function gravel(c, x, y, r) { speckled(c, x, y, r, [C.gravel, C.gravelD, C.gravelL], 8); }
  function rubble(c, x, y, r) {
    gravel(c, x, y, r);
    for (let i = 0; i < 3; i++) {
      const sx = x + 1 + Math.floor(r() * 11), sy = y + 2 + Math.floor(r() * 11);
      box(c, sx, sy, 4, 3, C.rockD); box(c, sx, sy, 3, 2, C.rock); dot(c, sx, sy, C.rockL);
    }
  }
  function sand(c, x, y, r) { speckled(c, x, y, r, [C.sand, C.sandD, C.white], 4); }
  function caveFloor(c, x, y, r) { speckled(c, x, y, r, [C.cave, C.caveD, C.caveL], 7); }

  /* ---------- water ---------- */
  const WET = '~sbxV';
  function water(c, x, y, n, frame) {
    box(c, x, y, T, T, C.water);
    for (let i = 0; i < 3; i++) {
      const wx = x + ((i * 5 + frame * 3 + (y >> 4) * 2) % 12), wy = y + 3 + i * 5;
      box(c, wx, wy, 3, 1, C.waterL);
    }
    shore(c, x, y, n);
  }
  function shore(c, x, y, n) {
    if (!WET.includes(n(0, -1))) { box(c, x, y, T, 2, C.sandD); box(c, x, y + 2, T, 1, C.foam); }
    if (!WET.includes(n(0, 1))) { box(c, x, y + 14, T, 2, C.sandD); box(c, x, y + 13, T, 1, C.foam); }
    if (!WET.includes(n(-1, 0))) { box(c, x, y, 2, T, C.sandD); box(c, x + 2, y, 1, T, C.foam); }
    if (!WET.includes(n(1, 0))) { box(c, x + 14, y, 2, T, C.sandD); box(c, x + 13, y, 1, T, C.foam); }
  }
  function shallows(c, x, y, n, frame, r) {
    box(c, x, y, T, T, C.shallow);
    for (let i = 0; i < 3; i++) { const sx = x + 2 + Math.floor(r() * 10), sy = y + 2 + Math.floor(r() * 10); box(c, sx, sy, 3, 2, C.rock); }
    box(c, x + ((frame * 4 + 3) % 12), y + 7, 4, 1, C.foam);
    shore(c, x, y, n);
  }
  function boards(c, x, y) {
    box(c, x, y, T, T, C.wood);
    for (let i = 0; i < 4; i++) box(c, x, y + i * 4 + 3, T, 1, C.woodD);
    dot(c, x + 3, y + 1, C.woodD); dot(c, x + 12, y + 9, C.woodD);
  }
  function gap(c, x, y, n, frame) {
    water(c, x, y, n, frame);
    if (n(-1, 0) === 'b' || n(-1, 0) === ':') box(c, x, y + 2, 3, 12, C.woodD);
    if (n(1, 0) === 'b' || n(1, 0) === ':') box(c, x + 13, y + 2, 3, 12, C.woodD);
  }

  /* ---------- things on the ground ---------- */
  function rock(c, x, y) {
    box(c, x + 2, y + 4, 12, 10, C.ink); box(c, x + 3, y + 3, 10, 1, C.ink);
    box(c, x + 3, y + 4, 10, 9, C.rock); box(c, x + 3, y + 10, 10, 3, C.rockD); box(c, x + 4, y + 5, 4, 2, C.rockL);
  }
  function rockfall(c, x, y) {
    rock(c, x - 1, y + 2);
    box(c, x + 7, y + 1, 8, 7, C.ink); box(c, x + 8, y + 2, 6, 5, C.rock); box(c, x + 8, y + 5, 6, 2, C.rockD); dot(c, x + 9, y + 3, C.rockL);
  }
  function cliff(c, x, y, n, r) {
    box(c, x, y, T, T, C.cliff);
    for (let i = 0; i < 3; i++) box(c, x, y + 4 + i * 5, T, 1, C.cliffD);
    for (let i = 0; i < 3; i++) dot(c, x + Math.floor(r() * 16), y + Math.floor(r() * 16), C.cliffL);
    if (n(0, -1) !== 'C') { box(c, x, y, T, 2, C.grassD); box(c, x, y + 2, T, 1, C.cliffL); }
    if (n(0, 1) !== 'C') box(c, x, y + 14, T, 2, C.cliffD);
  }
  function ledge(c, x, y, n, r, base) {
    base(c, x, y, r);
    box(c, x, y + 10, T, 2, C.grassL); box(c, x, y + 12, T, 3, C.grassD); box(c, x, y + 15, T, 1, C.ink);
  }
  function steps(c, x, y) {
    for (let i = 0; i < 4; i++) { box(c, x, y + i * 4, T, 3, C.rockL); box(c, x, y + i * 4 + 3, T, 1, C.rockD); }
  }
  function sign(c, x, y) {
    box(c, x + 7, y + 9, 2, 6, C.woodD);
    box(c, x + 2, y + 2, 12, 8, C.ink); box(c, x + 3, y + 3, 10, 6, C.woodL); box(c, x + 3, y + 8, 10, 1, C.wood);
    box(c, x + 5, y + 4, 6, 1, C.woodD); box(c, x + 5, y + 6, 4, 1, C.woodD);
  }
  function kit(c, x, y) {
    box(c, x + 2, y + 4, 12, 10, C.ink); box(c, x + 3, y + 5, 10, 8, '#48a868'); box(c, x + 3, y + 11, 10, 2, '#307848');
    box(c, x + 7, y + 6, 2, 6, C.white); box(c, x + 5, y + 8, 6, 2, C.white); box(c, x + 6, y + 3, 4, 2, C.ink);
  }
  function bench(c, x, y) {
    box(c, x + 1, y + 6, 14, 2, C.woodD); box(c, x + 1, y + 9, 14, 3, C.wood); box(c, x + 1, y + 12, 14, 1, C.woodD);
    box(c, x + 2, y + 13, 2, 2, C.ink); box(c, x + 12, y + 13, 2, 2, C.ink);
  }
  function fountain(c, x, y, n) {
    box(c, x, y + 2, T, 13, C.rockD); box(c, x, y + 2, T, 2, C.rockL);
    const left = n(-1, 0) !== 'O', right = n(1, 0) !== 'O';
    box(c, x + (left ? 3 : 0), y + 5, T - (left ? 3 : 0) - (right ? 3 : 0), 7, C.water);
    box(c, x + (left ? 5 : 2), y + 7, 3, 1, C.waterL);
    if (!left) { box(c, x - 1, y, 2, 8, C.rockL); box(c, x - 1, y, 2, 2, C.foam); }
  }
  function hedge(c, x, y, n) {
    box(c, x, y + 2, T, 14, C.hedge);
    if (n(0, -1) !== 'E') box(c, x + 1, y + 1, 14, 1, C.hedge);
    for (let i = 0; i < 4; i++) { dot(c, x + 2 + i * 4, y + 5, C.hedgeD); dot(c, x + 4 + i * 3, y + 10, C.hedgeD); }
    box(c, x, y + 15, T, 1, C.hedgeD);
  }
  function fence(c, x, y, n, r) {
    grass(c, x, y, r);
    const across = n(-1, 0) === 'F' || n(1, 0) === 'F';
    if (across) { box(c, x, y + 6, T, 2, C.white); box(c, x, y + 11, T, 2, C.white); }
    box(c, x + 6, y + 3, 3, 12, C.ink); box(c, x + 7, y + 3, 1, 11, C.white);
    if (!across) box(c, x + 7, y, 1, T, C.white);
  }
  function thornbush(c, x, y, r) {
    for (let i = 0; i < 14; i++) {
      const tx = x + 1 + Math.floor(r() * 13), ty = y + 2 + Math.floor(r() * 12);
      box(c, tx, ty, 3, 1, C.thornD); dot(c, tx + 1, ty - 1, C.thorn); dot(c, tx + 2, ty + 1, '#d8c090');
    }
  }
  function leafPile(c, x, y, r) {
    box(c, x + 1, y + 5, 14, 10, C.leafPileD); box(c, x + 3, y + 3, 10, 3, C.leafPileD);
    for (let i = 0; i < 18; i++) dot(c, x + 2 + Math.floor(r() * 12), y + 4 + Math.floor(r() * 10), r() < 0.5 ? C.leafPile : C.leafPileL);
  }
  function pit(c, x, y) {
    box(c, x + 1, y + 2, 14, 12, C.ink); box(c, x + 2, y + 3, 12, 2, '#3a3030');
  }
  function mat(c, x, y, n, inCave) {
    if (inCave) { box(c, x, y, T, T, '#c8b8a0'); box(c, x, y + 8, T, 8, '#e8e0d0'); return; }
    box(c, x, y + 2, T, 12, '#a84a3a'); box(c, x, y + 4, T, 1, '#e8b860'); box(c, x, y + 11, T, 1, '#e8b860');
  }

  WK.TilePaint = { C, rnd, box, dot, grass, flowers, tallGrass, reeds, groveFloor, ferns, hillGrass, path, pave, gravel, rubble,
    sand, caveFloor, water, shallows, boards, gap, rock, rockfall, cliff, ledge, steps, sign, kit, bench, fountain, hedge, fence,
    thornbush, leafPile, pit, mat, blades, MAX_TILES };
}(window.WK));

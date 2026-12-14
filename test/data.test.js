'use strict';
/* The game data holds together, and adding a creature later is a data change, not an engine change. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const D = require('../js/data.js');
const Rules = require('../js/rules.js');

test('every creature is complete and uses real moves and types', () => {
  const ids = new Set();
  for (const sp of D.SPECIES) {
    assert.ok(!ids.has(sp.id), 'unique ' + sp.id); ids.add(sp.id);
    assert.ok(D.TYPES[sp.type], sp.id + ' type');
    for (const k of ['hp', 'atk', 'def', 'spd']) assert.ok(sp[k] > 0 && sp[k] < 200, sp.id + ' ' + k);
    assert.ok(sp.rate > 0 && sp.rate <= 1, sp.id + ' catch rate');
    assert.ok(sp.blurb && sp.memory, sp.id + ' has a Kinbook entry and a page memory');
    for (const m of sp.moves) assert.ok(D.MOVES[m], `${sp.id} knows ${m}`);
    for (const [lv, m] of sp.learn) assert.ok(D.MOVES[m] && lv > 1 && lv <= D.WORLD.maxLevel, `${sp.id} learns ${m}`);
    assert.ok(sp.moves.some((m) => D.MOVES[m].kind === 'hit'), sp.id + ' can attack from level 1');
  }
  assert.equal(D.SPECIES.length, 12, 'Chapter 1 has twelve pages');
});

test('every creature has a drawing, and a new one without a drawing still gets a shape', () => {
  const art = fs.readFileSync(require.resolve('../js/art.js'), 'utf8');
  for (const sp of D.SPECIES) assert.match(art, new RegExp('\\n    ' + sp.id + '\\(c, t\\)'), sp.id + ' drawing');
  assert.match(art, /function fallback\(c, t\)/);
});

test('every creature can be met: in the wild, as a starter, or in the finale', () => {
  for (const sp of D.SPECIES) {
    const wild = Object.values(D.ZONES).some((z) => z.table.some((r) => r[0] === sp.id));
    assert.ok(wild || D.WORLD.starters.includes(sp.id) || sp.id === D.WORLD.finaleSpecies, sp.id);
  }
});

test('every move is well formed', () => {
  for (const [id, mv] of Object.entries(D.MOVES)) {
    assert.ok(D.TYPES[mv.type], id + ' type');
    if (mv.kind === 'hit') assert.ok(mv.power > 0 && mv.acc > 0 && mv.acc <= 100, id);
    else if (mv.kind === 'heal') assert.ok(mv.amount > 0 && mv.amount <= 1, id);
    else if (mv.kind === 'buff') assert.ok(mv.stat === 'atk' || mv.stat === 'def', id);
    else assert.fail(id + ' has an unknown kind');
  }
});

test('the story thresholds are in order and reachable with the creatures that exist', () => {
  const W = D.WORLD;
  assert.ok(W.gateNeeds < 8 && 8 < W.finaleNeeds && W.finaleNeeds < D.SPECIES.length);
  for (const id of W.starters) assert.ok(D.SPECIES_BY_ID[id]);
  assert.ok(Rules.makeMon(W.finaleSpecies, W.finaleLevel, 'f'));
});

test('a creature added as data alone works with the engine', () => {
  // simulate a future creature: data only, no drawing, no engine change
  const sp = { id: 'testling', name: 'Testling', type: 'gale', hp: 40, atk: 40, def: 40, spd: 40, rate: 0.5, blurb: 'b', memory: 'm', moves: ['nudge', 'gust'], learn: [[8, 'tailwind']] };
  D.SPECIES.push(sp); D.SPECIES_BY_ID[sp.id] = sp;
  try {
    const m = Rules.makeMon('testling', 7, 'u');
    Rules.addXp(m, 200);
    assert.ok(m.moves.includes('tailwind'));
    const r = Rules.damage(m, Rules.makeMon('mossling', 7, 'v'), 'gust', 0, 0, Rules.makeRng(1));
    assert.equal(r.eff, 2);
  } finally {
    D.SPECIES.pop(); delete D.SPECIES_BY_ID[sp.id];
  }
});

test('doors match buildings and signs sit on the map', () => {
  const map = D.buildMap();
  for (const b of D.BUILDINGS) assert.ok(D.DOORS[b.door.join(',')], 'door for ' + b.id);
  for (const k of Object.keys(D.DOORS)) { const [x, y] = k.split(',').map(Number); assert.equal(map[y][x], 'D', k); }
  for (const k of Object.keys(D.SIGNS)) { const [x, y] = k.split(',').map(Number); assert.equal(map[y][x], 'S', k); }
});

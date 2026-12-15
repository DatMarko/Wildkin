'use strict';
/* The game data holds together, and adding a creature later is a data change, not an engine change. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const Rules = require('../js/rules.js');

test('every creature is complete and uses real moves and types', () => {
  const ids = new Set();
  for (const sp of D.SPECIES) {
    assert.ok(!ids.has(sp.id), 'unique ' + sp.id); ids.add(sp.id);
    assert.ok(D.TYPES[sp.type], sp.id + ' type');
    for (const k of ['hp', 'atk', 'def', 'spd']) assert.ok(sp[k] > 0 && sp[k] < 200, sp.id + ' ' + k);
    assert.ok(sp.rate > 0 && sp.rate <= 1, sp.id + ' catch rate');
    assert.ok(sp.blurb && sp.origin, sp.id + ' has a log entry and says where it came from');
    assert.ok(Array.isArray(sp.notes) && sp.notes.length >= 1, sp.id + ' has at least one field note');
    assert.ok(Number.isInteger(sp.no) && sp.no >= 1 && sp.no <= D.SPECIES.length, sp.id + ' has a log number');
    for (const m of sp.moves) assert.ok(D.MOVES[m], `${sp.id} knows ${m}`);
    for (const [lv, m] of sp.learn) assert.ok(D.MOVES[m] && lv > 1 && lv <= D.WORLD.maxLevel, `${sp.id} learns ${m}`);
    assert.ok(sp.moves.some((m) => D.MOVES[m].kind === 'hit'), sp.id + ' can attack from level 1');
  }
  assert.equal(D.KINDS.length, 12, 'twelve kinds of animal drank the medium');
  assert.equal(new Set(D.SPECIES.map((x) => x.no)).size, D.SPECIES.length, 'log numbers are unique');
  assert.deepEqual(D.SPECIES.filter((x) => x.rank === 'legend').map((x) => x.id).sort(), ['elderbark', 'lumoth'], 'two animals from local stories');
});

test('evolution lines are real growth: same type, next stage, stronger, and at most three stages', () => {
  for (const sp of D.SPECIES) {
    if (!sp.evo) continue;
    const [into, lv] = sp.evo, next = D.SPECIES_BY_ID[into];
    assert.ok(next, sp.id + ' grows into a real species');
    assert.equal(next.type, sp.type, sp.id + ' keeps its type');
    assert.equal(next.stage, sp.stage + 1, sp.id + ' grows one stage');
    assert.equal(next.kind, sp.kind, sp.id + ' stays in its batch');
    assert.ok(Number.isInteger(lv) && lv >= 10 && lv <= 40, sp.id + ' grows at a sensible level');
    const total = (x) => x.hp + x.atk + x.def + x.spd;
    assert.ok(total(next) > total(sp) + 30, next.id + ' is clearly stronger than ' + sp.id);
    assert.ok(next.rate <= sp.rate, next.id + ' is no easier to catch');
    assert.ok(!next.evo || next.evo[1] > lv, next.id + ' grows again later, not sooner');
  }
  for (const sp of D.SPECIES) assert.ok(sp.stage >= 1 && sp.stage <= 3, sp.id + ' stage');
  const firsts = D.SPECIES.filter((sp) => !D.SPECIES.some((o) => o.evo && o.evo[0] === sp.id));
  assert.deepEqual(firsts.map((sp) => sp.id), D.KINDS, 'each batch starts from one first stage');
  for (const id of D.WORLD.starters) assert.equal(D.SPECIES_BY_ID[id].stage, 1, id + ' starts small');
});

/** How many pixels a picture fills, and how many of them touch the top or side edges. */
function coverage(pic, size) {
  let solid = 0, edge = 0;
  for (let i = 0; i < size * size; i++) {
    if (!pic.data[i * 4 + 3]) continue;
    const x = i % size, y = Math.floor(i / size);
    solid += 1;
    if (x === 0 || y === 0 || x === size - 1) edge += 1;
  }
  return { solid, edge };
}

test('every creature has a pixel body plan that paints cleanly at every size the game uses', () => {
  const Paint = require('../js/bodypaint.js');
  const { PLANS } = require('../js/bodies.js');
  for (const sp of D.SPECIES) {
    assert.ok(PLANS[sp.id] && Array.isArray(PLANS[sp.id].parts), sp.id + ' has a body plan');
    for (const size of [24, 32, 48, 64]) {
      const { solid, edge } = coverage(Paint.paint(PLANS[sp.id], size, {}), size);
      assert.ok(solid > size * size * 0.08, `${sp.id} at ${size}px is big enough to read (${solid} pixels)`);
      assert.equal(edge, 0, `${sp.id} at ${size}px fits inside its box, outline and all`);
    }
    const big = Paint.paint(PLANS[sp.id], 64, {});
    assert.ok(Paint.colours(big) <= 40, sp.id + ' keeps a small palette (' + Paint.colours(big) + ' colours)');
  }
  assert.equal(Object.keys(PLANS).length, D.SPECIES.length, 'no plans for creatures that do not exist');
});

test('each stage of a line looks like the same animal: they share most of their colours', () => {
  const Paint = require('../js/bodypaint.js');
  const { PLANS } = require('../js/bodies.js');
  const palette = (id) => {
    const pic = Paint.paint(PLANS[id], 64, {}), counts = new Map();
    for (let i = 0; i < pic.data.length; i += 4) {
      if (!pic.data[i + 3]) continue;
      const k = (pic.data[i] << 16) | (pic.data[i + 1] << 8) | pic.data[i + 2];
      counts.set(k, (counts.get(k) || 0) + 1);
    }
    return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map((e) => e[0]);
  };
  for (const sp of D.SPECIES) {
    if (!sp.evo) continue;
    const a = palette(sp.id), b = new Set(palette(sp.evo[0]));
    const shared = a.filter((k) => b.has(k)).length;
    assert.ok(shared >= 3, `${sp.id} and ${sp.evo[0]} share ${shared} of their six main colours`);
  }
});

test('every creature can be met: in the wild, as a starter, where the story puts it, or by growing', () => {
  const People = require('../js/people.js');
  const meet = new Set(D.WORLD.starters);
  for (const t of Object.values(D.ENCOUNTERS)) for (const r of t) meet.add(r[0]);
  for (const b of People.BEASTS) meet.add(b.species);
  for (let pass = 0; pass < 3; pass++) for (const sp of D.SPECIES) if (sp.evo && meet.has(sp.id)) meet.add(sp.evo[0]);
  for (const sp of D.SPECIES) assert.ok(meet.has(sp.id), sp.id);
});

test('every move is well formed', () => {
  for (const [id, mv] of Object.entries(D.MOVES)) {
    assert.ok(D.TYPES[mv.type], id + ' type');
    if (mv.kind === 'hit') assert.ok(mv.power > 0 && mv.acc > 0 && mv.acc <= 100, id);
    else if (mv.kind === 'heal') assert.ok(mv.amount > 0 && mv.amount <= 1, id);
    else if (mv.kind === 'buff' || mv.kind === 'weaken') assert.ok(mv.stat === 'atk' || mv.stat === 'def', id);
    else assert.fail(id + ' has an unknown kind');
  }
});

test('the starters exist and the creatures the story places get stronger as the story goes on', () => {
  const People = require('../js/people.js');
  for (const id of D.WORLD.starters) assert.ok(D.SPECIES_BY_ID[id], id);
  const order = ['breezel', 'elderbark', 'reedfin', 'cairnox', 'lumoth'].map((id) => People.BEASTS.find((b) => b.id === id).lv);
  for (let i = 1; i < order.length; i++) assert.ok(order[i] >= order[i - 1], 'story creature ' + i + ' is not weaker than the one before');
  assert.equal(People.BEASTS.find((b) => b.species === D.WORLD.finaleSpecies).lv, D.WORLD.finaleLevel);
  assert.ok(Rules.makeMon(D.WORLD.finaleSpecies, D.WORLD.finaleLevel, 'f'));
});

test('a creature added as data alone works with the engine', () => {
  // simulate a future creature: data only, no drawing, no engine change
  const sp = { id: 'testling', name: 'Testling', type: 'gale', hp: 40, atk: 40, def: 40, spd: 40, rate: 0.5, blurb: 'b', origin: 's', notes: ['n'], no: 99, stage: 1, moves: ['nudge', 'gust'], learn: [[8, 'tailwind']] };
  D.SPECIES.push(sp); D.SPECIES_BY_ID[sp.id] = sp;
  try {
    const m = Rules.makeMon('testling', 7, 'u');
    Rules.addXp(m, 200);
    assert.ok(m.moves.includes('tailwind'));
    const r = Rules.damage(m, Rules.makeMon('mossling', 7, 'v'), 'gust', 0, 0, Rules.makeRng(1));
    assert.equal(r.eff, D.STRONG);
  } finally {
    D.SPECIES.pop(); delete D.SPECIES_BY_ID[sp.id];
  }
});

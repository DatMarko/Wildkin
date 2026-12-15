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
    assert.equal(sp.moves.length, 4, sp.id + ' has a kit of four moves');
    assert.equal(new Set(sp.moves).size, 4, sp.id + ' has four different moves');
    for (const m of sp.moves) assert.ok(D.MOVES[m], `${sp.id} knows ${m}`);
    assert.ok(sp.moves.some((m) => D.MOVES[m].kind === 'hit' && D.MOVES[m].type === sp.type), sp.id + ' has a hit of its own type to pass on by merging');
    assert.ok(sp.moves.some((m) => D.MOVES[m].kind !== 'hit'), sp.id + ' has at least one support move');
  }
  assert.equal(D.KINDS.length, 12, 'twelve kinds of animal drank the medium');
  assert.equal(new Set(D.SPECIES.map((x) => x.no)).size, D.SPECIES.length, 'log numbers are unique');
  assert.deepEqual(D.SPECIES.filter((x) => x.rank === 'legend').map((x) => x.id).sort(), ['elderbark', 'lumoth'], 'two animals from local stories');
});

test('evolution lines are real growth: same type, next stage, stronger, and at most three stages', () => {
  for (const sp of D.SPECIES) {
    if (!sp.evo) continue;
    const next = D.SPECIES_BY_ID[sp.evo];
    assert.ok(next, sp.id + ' grows into a real species');
    assert.equal(next.type, sp.type, sp.id + ' keeps its type');
    assert.equal(next.stage, sp.stage + 1, sp.id + ' grows one stage');
    assert.equal(next.kind, sp.kind, sp.id + ' stays in its batch');
    const total = (x) => x.hp + x.atk + x.def + x.spd;
    assert.ok(total(next) > total(sp) + 30, next.id + ' is clearly stronger than ' + sp.id);
    assert.ok(next.rate <= sp.rate, next.id + ' is no easier to catch');
    const power = (x) => Math.max(...x.moves.filter((m) => D.MOVES[m].kind === 'hit').map((m) => D.MOVES[m].power));
    assert.ok(power(next) >= power(sp), next.id + ' hits at least as hard as ' + sp.id);
  }
  for (const sp of D.SPECIES) assert.ok(sp.stage >= 1 && sp.stage <= 3, sp.id + ' stage');
  const firsts = D.SPECIES.filter((sp) => !D.SPECIES.some((o) => o.evo === sp.id));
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

test('a merged creature carries the other kind\'s traits: it paints cleanly, looks different from the plain form, and every donor looks different', () => {
  const Paint = require('../js/bodypaint.js');
  const { PLANS } = require('../js/bodies.js');
  const Mix = require('../js/mix.js');
  const key = (pic) => Buffer.from(pic.data).toString('base64');
  for (const sp of D.SPECIES) {
    if (sp.rank === 'legend') continue;
    const plain = key(Paint.paint(PLANS[sp.id], 64, {})), seen = new Set([plain]);
    for (const kind of Object.keys(D.MIXES)) {
      if (kind === sp.kind) continue;
      const plan = Mix.plan(sp.id, kind);
      for (const size of [24, 32, 48, 64]) {
        const { edge } = coverage(Paint.paint(plan, size, {}), size);
        assert.equal(edge, 0, `${sp.id} with ${kind} traits at ${size}px fits inside its box`);
      }
      const big = Paint.paint(plan, 64, {});
      assert.ok(Paint.colours(big) <= 48, `${sp.id} with ${kind} traits keeps a small palette (${Paint.colours(big)})`);
      const k = key(big);
      assert.ok(!seen.has(k), `${sp.id} with ${kind} traits looks different from the plain form and from every other mix`);
      seen.add(k);
    }
  }
  assert.equal(Mix.plan('cindrel', 'mossling'), Mix.plan('cindrel', 'mossling'), 'a mixed plan is built once');
  assert.throws(() => Mix.plan('cindrel', 'unicorn'));
  assert.deepEqual(Object.keys(D.MIXES).sort(), [...D.KINDS].filter((k) => D.SPECIES_BY_ID[k].rank !== 'legend').sort(), 'every kind that can merge has a trait');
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
    const a = palette(sp.id), b = new Set(palette(sp.evo));
    const shared = a.filter((k) => b.has(k)).length;
    assert.ok(shared >= 3, `${sp.id} and ${sp.evo} share ${shared} of their six main colours`);
  }
});

test('every creature can be met: in the wild, as a starter, where the story puts it, or by merging', () => {
  const People = require('../js/people.js');
  const meet = new Set(D.WORLD.starters);
  for (const t of Object.values(D.ENCOUNTERS)) for (const r of t) meet.add(r[0]);
  for (const b of People.BEASTS) meet.add(b.species);
  for (let pass = 0; pass < 3; pass++) for (const sp of D.SPECIES) if (sp.evo && meet.has(sp.id)) meet.add(sp.evo);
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

test('the starters exist, and each boss is at least as big as the one before it in the story', () => {
  const People = require('../js/people.js');
  for (const id of D.WORLD.starters) assert.ok(D.SPECIES_BY_ID[id], id);
  const total = (b) => {
    const m = Rules.makeMon(b.species, 'b', { boost: b.boost });
    return Rules.maxHp(m) + Rules.stat(m, 'atk') + Rules.stat(m, 'def') + Rules.stat(m, 'spd');
  };
  const order = ['breezel', 'elderbark', 'reedfin', 'cairnox', 'lumoth'].map((id) => People.BEASTS.find((b) => b.id === id));
  for (let i = 1; i < order.length; i++) assert.ok(total(order[i]) >= total(order[i - 1]) * 0.97, order[i].id + ' is not smaller than ' + order[i - 1].id);
  for (const b of order) assert.equal(b.ends, true, b.id + ' ends a run when caught');
  assert.ok(People.BEASTS.find((b) => b.species === D.WORLD.finaleSpecies));
});

test('gear recipes: every pair of materials either makes one known gear piece or is a dud, both ways round', () => {
  const pairs = new Set();
  for (const [id, g] of Object.entries(D.GEAR)) {
    assert.equal(g.mats.length, 2, id);
    for (const t of g.mats) assert.ok(D.MATERIALS[t], id + ' uses a real material');
    assert.equal(D.recipeFor(g.mats[0], g.mats[1]), id);
    assert.equal(D.recipeFor(g.mats[1], g.mats[0]), id, id + ' works in either order');
    const k = D.pairKey(g.mats[0], g.mats[1]);
    assert.ok(!pairs.has(k), 'one recipe per pair: ' + k); pairs.add(k);
    assert.ok(g.atk || g.def || g.spd || g.hp || g.mend || g.move, id + ' does something');
    if (g.move) assert.equal(D.MOVES[g.move].kind, 'hit', id + ' teaches an attack');
    assert.ok(g.name && g.desc, id + ' has a name and says what it does');
  }
  assert.equal(D.recipeFor('sun', 'brook'), null, 'a fire and water pair makes nothing');
  assert.deepEqual(D.MAT_TYPES.slice().sort(), Object.keys(D.MATERIALS).sort());
  for (const t of D.MAT_TYPES) assert.ok(D.TYPES[t], 'each material is one type\'s');
});

test('camps are on wild maps, on open ground next to their kit, and every home map is free of wild creatures', () => {
  const Maps = require('../js/maps.js');
  for (const c of D.CAMPS) {
    assert.ok(!D.HOME_MAPS.includes(c.map), c.id + ' is out in the wild');
    const rows = Maps.MAPS[c.map].rows;
    assert.equal(rows[c.kit[1]][c.kit[0]], 'W', c.id + ' has a field kit');
    assert.ok(!'#~^W'.includes(rows[c.y][c.x]), c.id + ': Ren stands on open ground');
    assert.equal(Math.abs(c.x - c.kit[0]) + Math.abs(c.y - c.kit[1]), 1, c.id + ': Ren stands next to the kit');
  }
  for (const key of Object.keys(D.ENCOUNTERS)) assert.ok(!D.HOME_MAPS.includes(key.split('/')[0]), key + ' is not at home');
  for (const id of D.HOME_MAPS) assert.ok(Maps.MAPS[id], id + ' is a real map');
});

test('a creature added as data alone works with the engine', () => {
  // simulate a future creature: data only, no drawing, no engine change
  const sp = { id: 'testling', name: 'Testling', type: 'gale', hp: 40, atk: 40, def: 40, spd: 40, rate: 0.5, blurb: 'b', origin: 's', notes: ['n'], no: 99, stage: 1, kind: 'testling', moves: ['nudge', 'gust', 'tailwind', 'hiss'] };
  D.SPECIES.push(sp); D.SPECIES_BY_ID[sp.id] = sp;
  try {
    const m = Rules.makeMon('testling', 'u');
    assert.deepEqual(Rules.battleMoves(m), sp.moves);
    const r = Rules.damage(m, Rules.makeMon('mossling', 'v'), 'gust', 0, 0, Rules.makeRng(1));
    assert.equal(r.eff, D.STRONG);
    assert.equal(Rules.mergeResult(Rules.makeMon('mossling', 'w'), m).move, 'gust', 'it can pass its move on by merging');
  } finally {
    D.SPECIES.pop(); delete D.SPECIES_BY_ID[sp.id];
  }
});

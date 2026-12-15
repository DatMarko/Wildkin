'use strict';
/* Battle maths, catching, stats without levels, and encounters. Uses a seeded random source so results repeat. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const Rules = require('../js/rules.js');
const { WildkinError } = require('../js/check.js');

let uidN = 0;
const mon = (id, opts) => Rules.makeMon(id, id + (uidN++), opts);

test('the type chart is the one the How to play guide describes', () => {
  assert.equal(D.effectiveness('sun', 'moss'), D.STRONG);
  assert.equal(D.effectiveness('moss', 'brook'), D.STRONG);
  assert.equal(D.effectiveness('brook', 'sun'), D.STRONG);
  assert.equal(D.effectiveness('stone', 'gale'), D.STRONG);
  assert.equal(D.effectiveness('sun', 'brook'), D.WEAK);
  assert.equal(D.effectiveness('plain', 'stone'), 1);
  // the three starters form a loop, so no starter is simply the best choice
  const [a, b, c] = D.WORLD.starters.map((id) => D.SPECIES_BY_ID[id].type);
  assert.equal(D.effectiveness(a, b), D.STRONG);
  assert.equal(D.effectiveness(b, c), D.STRONG);
  assert.equal(D.effectiveness(c, a), D.STRONG);
});

test('the seeded random source repeats and stays in [0, 1)', () => {
  const r1 = Rules.makeRng(42), r2 = Rules.makeRng(42);
  for (let i = 0; i < 1000; i++) {
    const v = r1();
    assert.equal(v, r2());
    assert.ok(v >= 0 && v < 1);
  }
  assert.throws(() => Rules.makeRng(1.5), WildkinError);
});

test('damage: super effective hits harder than neutral, neutral harder than resisted', () => {
  const avg = (att, def, move) => {
    const rng = Rules.makeRng(7);
    let sum = 0, n = 0;
    for (let i = 0; i < 2000; i++) { const r = Rules.damage(att, def, move, 0, 0, rng); if (r.hit) { sum += r.dmg; n++; } }
    return sum / n;
  };
  // one attacker and one defender, three moves of nearly the same power and none of the attacker's own type
  const att = mon('pebblit'), def = mon('mossling');
  const strong = avg(att, def, 'flick'), neutral = avg(att, def, 'nudge'), resisted = avg(att, def, 'splash');
  assert.ok(strong > neutral * 1.1, `super effective ${strong} vs neutral ${neutral}`);
  assert.ok(neutral > resisted * 1.05, `neutral ${neutral} vs resisted ${resisted}`);
  assert.ok(avg(mon('embit'), def, 'flick') > strong, 'a move of its own type hits harder');
});

test('damage: stat stages raise attack and defence, and are capped', () => {
  const a = mon('cairnox'), d = mon('breezel');
  const one = (aS, dS) => Rules.damage(a, d, 'pebble', aS, dS, Rules.makeRng(3)).dmg;
  assert.ok(one(2, 0) > one(0, 0));
  assert.ok(one(0, 2) < one(0, 0));
  assert.throws(() => one(3, 0), WildkinError);
  const st = { atk: 0, def: 0 };
  assert.equal(Rules.raiseStage(st, 'def'), true);
  assert.equal(Rules.raiseStage(st, 'def'), true);
  assert.equal(Rules.raiseStage(st, 'def'), false, 'third raise is refused at the cap');
  assert.equal(st.def, Rules.MAX_STAGE);
});

test('damage always does at least 1 and a miss does none', () => {
  const tiny = mon('breezel'), wall = mon('cairnox', { boost: 2 });
  const r = Rules.damage(tiny, wall, 'gust', 0, 2, () => 0);
  assert.equal(r.hit, true);
  assert.ok(r.dmg >= 1);
  const miss = Rules.damage(tiny, wall, 'rockslam' in D.MOVES ? 'whirl' : 'gust', 0, 0, () => 0.999);
  assert.deepEqual(miss, { hit: false, dmg: 0, eff: 1, crit: false });
  assert.throws(() => Rules.damage(tiny, wall, 'harden', 0, 0, () => 0.5), WildkinError, 'a buff move does no damage');
});

test('hurt and heal never go past 0 or max HP', () => {
  const m = mon('mossling'), max = Rules.maxHp(m);
  assert.equal(Rules.hurt(m, max + 50), max);
  assert.equal(m.hp, 0);
  assert.equal(Rules.heal(m, 0.35), Math.ceil(max * 0.35));
  Rules.heal(m, 1);
  assert.equal(m.hp, max);
  assert.equal(Rules.heal(m, 0.5), 0);
  assert.throws(() => Rules.hurt(m, -1), WildkinError);
});

test('catching is easier the weaker the creature, and never certain or impossible', () => {
  const m = mon('breezel'), max = Rules.maxHp(m);
  const full = Rules.catchChance(m);
  m.hp = 1;
  const low = Rules.catchChance(m);
  assert.ok(low > full * 2, `low ${low} vs full ${full}`);
  assert.ok(low <= 0.97 && full >= 0.05);
  m.hp = max;
  // measured catch rate matches the chance
  const rng = Rules.makeRng(11);
  let got = 0;
  for (let i = 0; i < 4000; i++) if (Rules.rollCatch(0.5, rng).caught) got++;
  assert.ok(Math.abs(got / 4000 - 0.5) < 0.03, `caught ${got}/4000`);
  assert.deepEqual(Rules.rollCatch(1, () => 0.5), { caught: true, shakes: 3 });
  assert.equal(Rules.rollCatch(0.05, () => 0.99).shakes, 0);
});

test('running away gets easier with each try and with speed', () => {
  assert.ok(Rules.runChance(60, 60, 2) > Rules.runChance(60, 60, 1));
  assert.ok(Rules.runChance(90, 40, 1) > Rules.runChance(40, 90, 1));
  assert.equal(Rules.runChance(10, 200, 1), 0.25);
  assert.equal(Rules.runChance(10, 10, 9), 1);
});

test('no levels: every creature of a form has the same stats, and only gear and a boss boost change them', () => {
  const a = mon('embit'), b = mon('embit');
  for (const k of ['hp', 'atk', 'def', 'spd']) assert.equal(Rules.stat(a, k), Rules.stat(b, k), k);
  assert.ok(Rules.stat(mon('cindrel'), 'atk') > Rules.stat(a, 'atk'), 'a grown form is stronger');
  const banded = mon('embit', { gear: 'cinderband' });
  assert.equal(Rules.stat(banded, 'atk'), Math.floor(Rules.stat(a, 'atk') * 1.2), 'a Cinder band adds a fifth to attack');
  assert.equal(Rules.stat(banded, 'def'), Rules.stat(a, 'def'), 'and nothing else');
  const boss = mon('embit', { boost: 1.5 });
  assert.ok(Rules.maxHp(boss) > Rules.maxHp(a) * 1.4);
  assert.equal(banded.hp, Rules.maxHp(banded), 'a new creature starts at full health');
  assert.throws(() => mon('embit', { boost: 5 }), WildkinError);
  assert.throws(() => mon('embit', { gear: 'jetpack' }), WildkinError);
});

test('battle moves: the form\'s four, then a merged move, then a gear move, never twice', () => {
  const m = mon('embit');
  assert.deepEqual(Rules.battleMoves(m), ['nudge', 'flick', 'curl', 'hiss']);
  m.graft = 'leaf'; m.gear = 'pebblecharm';
  assert.deepEqual(Rules.battleMoves(m), ['nudge', 'flick', 'curl', 'hiss', 'leaf', 'pebble']);
  m.gear = 'embercharm'; // teaches flick, which it already has
  assert.deepEqual(Rules.battleMoves(m), ['nudge', 'flick', 'curl', 'hiss', 'leaf']);
  assert.ok(Rules.battleMoves(m).length <= Rules.MAX_MOVES);
});

test('wild creatures never use a stat move that is already at its cap', () => {
  const w = mon('thistlehog');
  const stages = { atk: 0, def: Rules.MAX_STAGE };
  const rng = Rules.makeRng(5);
  for (let i = 0; i < 500; i++) assert.notEqual(Rules.foeChoice(w, 'sun', rng, stages), 'harden');
  // and they do use it sometimes when it is not capped
  let used = 0;
  for (let i = 0; i < 500; i++) if (Rules.foeChoice(w, 'sun', rng, { atk: 0, def: 0 }) === 'harden') used++;
  assert.ok(used > 0);
});

test('encounters: every table is on a real wild map tile, with real species and real times of day', () => {
  const Maps = require('../js/maps.js');
  for (const [key, table] of Object.entries(D.ENCOUNTERS)) {
    const [map, tile] = key.split('/');
    assert.ok(Maps.MAPS[map], key + ': unknown map');
    assert.ok(!D.HOME_MAPS.includes(map), key + ': home has no wild creatures');
    assert.ok(Maps.MAPS[map].rows.some((r) => r.includes(tile)), key + ': that tile is not on the map');
    for (const row of table) {
      assert.ok(D.SPECIES_BY_ID[row[0]], `${key}: ${row[0]}`);
      assert.ok(row[1] > 0, `${key}: ${row}`);
      if (row[2]) for (const ph of row[2]) assert.ok(D.PHASE_IDS.includes(ph), `${key}: phase ${ph}`);
      if (D.SPECIES_BY_ID[row[0]].rank === 'legend') assert.ok(row[3], key + ': a legend only turns up in the wild after its boss is caught');
    }
  }
});

test('encounters: time of day and story flags decide who is out', () => {
  const none = new Set();
  const ids = (k, ph, f) => Rules.zoneRows(k, ph, f || none).map((r) => r[0]);
  assert.ok(ids('meadow/,', 'morning').includes('embit'));
  assert.equal(ids('meadow/,', 'evening').filter((x) => x === 'embit').length, 2, 'more dust pangolins come out in the evening');
  assert.ok(ids('lakeshore/;', 'night').includes('tidewyrm'));
  assert.ok(!ids('lakeshore/;', 'afternoon').includes('tidewyrm'));
  // one of Ren's twelve only turns up in the wild after the first one is caught
  assert.ok(!ids('meadow/,', 'morning').includes('breezel'));
  assert.ok(ids('meadow/,', 'morning', new Set(['gotBreezel'])).includes('breezel'));
  assert.equal(Rules.pickEncounter('meadow/.', 'morning', none, Rules.makeRng(1)), null, 'a path has no creatures');
  assert.equal(Rules.pickEncounter('town/,', 'morning', none, Rules.makeRng(1)), null, 'home has no creatures');
  const rng = Rules.makeRng(9), seen = new Set();
  for (let i = 0; i < 300; i++) seen.add(Rules.pickEncounter('quarry/&', 'afternoon', none, rng));
  assert.ok(seen.has('pebblit') && seen.has('cobbleback') && !seen.has('cairnox'), [...seen].join());
});

test('encounters: grace steps after a battle, and the rate is about one in ten steps', () => {
  assert.equal(Rules.encounterCheck('meadow/,', 2, () => 0), false);
  assert.equal(Rules.encounterCheck('town/,', 0, () => 0), false, 'home is safe');
  const rng = Rules.makeRng(21);
  let n = 0;
  for (let i = 0; i < 10000; i++) if (Rules.encounterCheck('meadow/,', 0, rng)) n++;
  assert.ok(Math.abs(n / 10000 - D.ENCOUNTER_RATE.default) < 0.015, `rate ${n / 10000}`);
  let c = 0;
  for (let i = 0; i < 10000; i++) if (Rules.encounterCheck('cave/r', 0, rng)) c++;
  assert.ok(c < n, 'the cave is quieter than the grass');
});

test('bad input is refused loudly instead of corrupting a creature', () => {
  assert.throws(() => Rules.makeMon('nobody', 'x'), WildkinError);
  assert.throws(() => Rules.makeMon('embit', ''), WildkinError);
  assert.throws(() => Rules.hurt(mon('embit'), 2.5), WildkinError);
  assert.throws(() => Rules.pickIndex([], Math.random), WildkinError);
});

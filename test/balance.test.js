'use strict';
/* Run balance with no levels. A fresh partner played sensibly can handle the first stretch of wild,
   the first trainers are fair one on one, and each boss asks a little more of the team than the one
   before: catches, merges and gear, never grinding. Uses the simulator in fightsim.js. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const Rules = require('../js/rules.js');
const People = require('../js/people.js');
const { duel, bossFight, strongest } = require('./fightsim.js');

const normal = Rules.difficulty('normal');
const wild = { n: 200, best: 0, scale: normal.wild };
const duelOpts = { n: 200, best: normal.best, scale: normal.power };
const bossOpts = { n: 200, best: normal.best, scale: normal.power };
const pct = (x) => Math.round(x * 100) + '%';

/** Average damage of an attack over many seeded rolls, counting only hits. */
function meanHit(att, def, move) {
  const rng = Rules.makeRng(5);
  let sum = 0, n = 0;
  for (let i = 0; i < 2000; i++) {
    const r = Rules.damage(att, def, move, 0, 0, rng);
    if (r.hit) { sum += r.dmg; n += 1; }
  }
  return sum / n;
}

test('a bad type matchup between starters takes more than three average hits, not two', () => {
  for (const a of D.WORLD.starters) {
    for (const b of D.WORLD.starters) {
      const me = Rules.makeMon(a, 'a'), foe = Rules.makeMon(b, 'b');
      const h = Rules.maxHp(foe) / meanHit(me, foe, strongest(me, foe));
      assert.ok(h > 3, `${a} knocks out ${b} in ${h.toFixed(2)} hits`);
    }
  }
});

test('a fresh partner wins most fights with the meadow\'s wild creatures, even the bad matchups', () => {
  const table = D.ENCOUNTERS['meadow/,'].filter((r) => !r[3]);
  for (const s of D.WORLD.starters) {
    let won = 0, total = 0;
    for (const [foe, weight] of table) {
      const r = duel(s, foe, wild);
      assert.ok(r.winRate >= 0.7, `${s} beats a wild ${foe} only ${pct(r.winRate)} of the time`);
      won += weight * r.winRate; total += weight;
    }
    assert.ok(won / total >= 0.85, `${s} wins ${pct(won / total)} in the meadow grass`);
  }
});

test('early wild fights last several rounds, not one or two, and do not drag on', () => {
  for (const s of D.WORLD.starters) {
    for (const foe of ['mossling', 'embit', 'frillet', 'thistlehog', 'pebblit']) {
      const r = duel(s, foe, wild);
      assert.ok(r.rounds >= 3 && r.rounds <= 14, `${s} vs wild ${foe} lasts ${r.rounds.toFixed(1)} rounds`);
    }
  }
});

test('every one-creature trainer at home and in the meadow can be beaten by every starter on its own', () => {
  const early = People.TRAINERS.filter((t) => t.team.length === 1 && ['campus', 'town', 'meadow'].includes(t.at[0]));
  assert.ok(early.length >= 6);
  for (const t of early) {
    for (const s of D.WORLD.starters) {
      const r = duel(s, t.team[0], duelOpts);
      assert.ok(r.winRate >= 0.45, `${s} beats ${t.id}'s ${t.team[0][0]} only ${pct(r.winRate)} of the time`);
    }
  }
});

test('the first boss can be caught by a fresh partner most of the time, and almost always with one more catch', () => {
  for (const s of D.WORLD.starters) {
    const solo = bossFight([s], 'breezel', bossOpts), pair = bossFight([s, 'pebblit'], 'breezel', bossOpts);
    assert.ok(solo >= 0.55, `${s} alone catches the first boss ${pct(solo)} of the time`);
    assert.ok(pair >= 0.9, `${s} and a Pebblit catch it ${pct(pair)} of the time`);
  }
});

test('later bosses ask more: first forms that do not counter it struggle, a team grown by merging and gear does well', () => {
  const rows = [
    ['elderbark', ['frillet', 'embit', 'breezel'], [['cindrel', 'cinderband'], 'breezel', 'frillet']],
    ['reedfin', ['frillet', 'breezel', 'embit'], [['lichenclaw', 'poultice'], ['thornboar', 'gritwrap'], 'cindrel']],
    ['cairnox', ['mossling', 'frillet', 'thistlehog'], [['fennewt', 'quickfin'], ['lichenclaw', 'thorncoat'], 'thornboar', 'kitewing']],
  ];
  for (const [boss, firsts, grown] of rows) {
    const a = bossFight(firsts, boss, bossOpts), b = bossFight(grown, boss, bossOpts);
    assert.ok(b >= 0.75, `a grown team catches ${boss} ${pct(b)} of the time`);
    assert.ok(a <= b - 0.2, `${boss}: first forms ${pct(a)} should be well behind a grown team ${pct(b)}`);
  }
});

test('the last boss is the hardest catch: first forms rarely manage it, some growth and gear gives a fair chance, a grown team almost always wins', () => {
  const firsts = bossFight(['embit', 'pebblit', 'breezel', 'mossling'], 'lumoth', bossOpts);
  const some = bossFight([['kitewing', 'poultice'], ['lichenclaw', 'poultice'], ['embit', 'ripplecharm']], 'lumoth', bossOpts);
  const grown = bossFight([['cobbleback', 'gritwrap'], 'kitewing', 'cindrel', 'fennewt'], 'lumoth', bossOpts);
  assert.ok(firsts <= 0.2, `four first forms catch the last boss ${pct(firsts)} of the time`);
  assert.ok(some >= 0.35 && some <= 0.85, `two grown creatures and gear catch it ${pct(some)} of the time`);
  assert.ok(grown >= 0.9, `a grown team catches it ${pct(grown)} of the time`);
});

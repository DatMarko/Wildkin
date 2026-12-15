'use strict';
/* Runs: setting out with one partner, getting stronger only by catching, gear and merging, and what
   comes home when a run ends. No levels anywhere. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const Rules = require('../js/rules.js');
const Runs = require('../js/runs.js');
const { WildkinError } = require('../js/check.js');
const { stateWith, onRun, nextUid } = require('./helpers.js');

const mon = (id, opts) => Rules.makeMon(id, nextUid(), opts);

test('merging two of the same kind grows the one that stays into its next form, with a new kit and full health', () => {
  const s = onRun(['embit', 'embit']);
  const [base, donor] = s.party;
  base.hp = 3;
  donor.gear = 'cinderband';
  const r = Runs.mergeTeam(s, base.uid, donor.uid);
  assert.equal(r.kind, 'grow');
  assert.equal(base.id, 'cindrel');
  assert.deepEqual(base.moves, D.SPECIES_BY_ID.cindrel.moves);
  assert.equal(base.hp, Rules.maxHp(base), 'fully healed');
  assert.equal(s.party.length, 1, 'the other one is gone for good');
  assert.deepEqual(s.run.gear, ['cinderband'], 'its gear goes back in the pack');
  assert.ok(s.merges.has('embit>embit'), 'Ren remembers the merge for good');
  assert.equal(s.run.merged, 1);
});

test('any two kinds merge: the keeper grows, learns the donor\'s best move and carries its traits', () => {
  const s = onRun(['embit', 'mossling']);
  const [base, donor] = s.party;
  const r = Runs.mergeTeam(s, base.uid, donor.uid);
  assert.deepEqual([r.kind, r.into, r.move, r.mix, r.fromMix], ['mix', 'cindrel', 'leaf', 'mossling', null]);
  assert.equal(base.id, 'cindrel', 'it grows into its next form');
  assert.deepEqual(base.moves, D.SPECIES_BY_ID.cindrel.moves);
  assert.ok(Rules.battleMoves(base).includes('leaf'), 'and keeps the donor\'s move');
  assert.equal(base.mix, 'mossling');
  assert.equal(Rules.nameOf(base), 'Mossy Cindrel', 'its name shows the mix');
  assert.equal(base.hp, Rules.maxHp(base));
  // a second mix replaces the first look and the first learned move
  s.party.push(mon('breezel'));
  const r2 = Runs.mergeTeam(s, base.uid, s.party[1].uid);
  assert.deepEqual([r2.into, r2.move, r2.mix, r2.fromMix], ['kilnback', 'gust', 'breezel', 'mossling']);
  assert.equal(Rules.nameOf(base), 'Feathered Kilnback');
});

test('a last form still takes another kind\'s look and move; a same-kind or nothing-new merge is refused with a reason', () => {
  const k = mon('kilnback');
  assert.deepEqual(Rules.mergeResult(k, mon('frillet')), { kind: 'mix', into: 'kilnback', move: Rules.signatureMove('frillet'), mix: 'frillet' });
  Rules.merge(k, mon('frillet'));
  assert.equal(k.id, 'kilnback', 'no further form');
  assert.equal(k.mix, 'frillet');
  assert.deepEqual(Rules.mergeResult(k, mon('frillet')), { kind: 'no', why: 'nothing new' }, 'the same look and move again adds nothing');
  assert.deepEqual(Rules.mergeResult(mon('kilnback'), mon('embit')), { kind: 'no', why: 'last form' });
  // a donor's move the new form already knows is not learned again, but the look still passes on
  const c = Rules.mergeResult(mon('cindrel'), mon('solune'));
  assert.deepEqual([c.kind, c.into, c.move, c.mix], ['mix', 'kilnback', null, 'solune']);
});

test('a grown form drops a grafted move its new kit already has, and legends never merge', () => {
  const m = mon('embit');
  m.graft = 'sunburst'; // cindrel's own kit has it
  Rules.merge(m, mon('embit'));
  assert.equal(m.id, 'cindrel');
  assert.equal(m.graft, null);
  assert.equal(m.mix, null, 'two of a kind give a pure form');
  assert.deepEqual(Rules.mergeResult(mon('lumoth'), mon('embit')), { kind: 'no', why: 'legend' });
  assert.deepEqual(Rules.mergeResult(mon('embit'), mon('elderbark')), { kind: 'no', why: 'legend' });
  assert.deepEqual(Rules.mergeResult(mon('embit'), mon('cindrel')), { kind: 'grow', into: 'cindrel' }, 'any two of a kind grow the one that stays');
  const a = mon('embit');
  assert.throws(() => Rules.mergeResult(a, a), WildkinError);
  assert.throws(() => Rules.merge(mon('kilnback'), mon('embit')), WildkinError);
});

test('every kind can reach its last form by merging, and every form gets stronger as it grows', () => {
  const total = (m) => Rules.maxHp(m) + Rules.stat(m, 'atk') + Rules.stat(m, 'def') + Rules.stat(m, 'spd');
  for (const kind of D.KINDS) {
    const m = mon(kind);
    for (let i = 0; i < 3 && Rules.mergeResult(m, mon(kind)).kind === 'grow'; i++) {
      const before = total(m);
      Rules.merge(m, mon(kind));
      assert.ok(total(m) > before, m.id + ' is stronger than what it grew from');
    }
    assert.equal(D.SPECIES_BY_ID[m.id].evo, undefined, kind + ' ends at its last form, ' + m.id);
  }
});

test('the workbench: a real pair makes gear and teaches the recipe for good, a dud uses nothing, and short is refused', () => {
  const s = onRun(['embit']);
  Runs.addMat(s.run, 'sun', 2);
  Runs.addMat(s.run, 'brook', 1);
  assert.deepEqual(Runs.craft(s, 'sun', 'brook'), { kind: 'dud' });
  assert.deepEqual(s.run.mats, { sun: 2, moss: 0, brook: 1, stone: 0, gale: 0 }, 'a dud uses nothing');
  assert.ok(s.duds.has(D.pairKey('brook', 'sun')));
  assert.deepEqual(Runs.craft(s, 'sun', 'sun'), { kind: 'made', gear: 'cinderband', fresh: true });
  assert.equal(s.run.mats.sun, 0);
  assert.deepEqual(s.run.gear, ['cinderband']);
  assert.deepEqual(Runs.craft(s, 'sun', 'sun'), { kind: 'short' });
  assert.deepEqual(Runs.craft(s, 'moss', 'stone'), { kind: 'short' });
  assert.ok(s.recipes.has('cinderband'));
  Runs.addMat(s.run, 'sun', 2);
  assert.equal(Runs.craft(s, 'sun', 'sun').fresh, false, 'the second one is not news');
  assert.throws(() => Runs.craft(s, 'sun', 'lava'), WildkinError);
  assert.throws(() => Runs.craft(stateWith(['embit']), 'sun', 'sun'), WildkinError, 'no workbench at home');
});

test('beaten creatures leave one material of their type, and only on a run', () => {
  const s = onRun(['embit']);
  assert.equal(Runs.loot(s, 'cobbleback'), 'stone');
  assert.equal(Runs.loot(s, 'kitewing'), 'gale');
  assert.equal(s.run.mats.stone + s.run.mats.gale, 2);
  for (let i = 0; i < 200; i++) Runs.loot(s, 'pebblit');
  assert.ok(s.run.mats.stone <= 99, 'materials are capped');
  assert.throws(() => Runs.loot(stateWith(['embit']), 'pebblit'), WildkinError);
});

test('gear goes on one creature at a time, keeps its share of health, and swaps back into the pack', () => {
  const s = onRun(['mossling']);
  const m = s.party[0];
  s.run.gear.push('poultice', 'gritwrap');
  m.hp = Math.floor(Rules.maxHp(m) / 2);
  const before = m.hp / Rules.maxHp(m);
  Runs.equip(s, m.uid, 'poultice');
  assert.equal(m.gear, 'poultice');
  assert.ok(Rules.maxHp(m) > Rules.maxHp(mon('mossling')), 'a Moss poultice adds health');
  assert.ok(Math.abs(m.hp / Rules.maxHp(m) - before) < 0.02, 'the same share of health');
  Runs.equip(s, m.uid, 'gritwrap');
  assert.deepEqual(s.run.gear, ['poultice'], 'the old piece goes back');
  Runs.equip(s, m.uid, null);
  assert.deepEqual(s.run.gear.sort(), ['gritwrap', 'poultice']);
  assert.throws(() => Runs.equip(s, m.uid, 'cinderband'), WildkinError, 'only gear in the pack');
  m.hp = 0;
  Runs.equip(s, m.uid, 'poultice');
  assert.equal(m.hp, 0, 'gear does not wake a knocked out creature');
});

test('a run starts with the partner alone, wearing the gear Ren chose to bring, and enough jars', () => {
  const s = stateWith(['frillet', 'embit']);
  s.recipes.add('quickfin');
  Runs.chooseKit(s, 'quickfin');
  s.bag.jar = 1;
  Runs.startRun(s, null, nextUid());
  assert.equal(s.party.length, 1);
  assert.equal(s.party[0].id, 'frillet');
  assert.equal(s.party[0].gear, 'quickfin');
  assert.equal(s.party[0].hp, Rules.maxHp(s.party[0]));
  assert.equal(s.bag.jar, D.WORLD.runJars);
  assert.deepEqual(s.rest, D.WORLD.home, 'a lost run ends at the lab');
  assert.throws(() => Runs.startRun(s, null, nextUid()), WildkinError, 'one run at a time');
  assert.throws(() => Runs.chooseKit(stateWith(['embit']), 'quickfin'), WildkinError, 'only gear Ren has made');
  const t = stateWith(['embit']);
  assert.throws(() => Runs.startRun(t, 'grove', nextUid()), WildkinError, 'only from a camp he has found');
  t.camps.add('grove');
  assert.equal(Runs.startRun(t, 'grove', nextUid()).from, 'grove');
});

test('the partner can be any first form in the log, but not a legend, and only between runs', () => {
  const s = stateWith(['embit', 'cindrel', 'frillet', 'lumoth', 'kitewing']);
  assert.deepEqual(Runs.penKinds(s.caught), ['embit', 'frillet', 'breezel'], 'a grown form in the log stands for its kind');
  Runs.choosePartner(s, 'breezel', nextUid());
  assert.equal(s.partner, 'breezel');
  assert.equal(s.party[0].id, 'breezel');
  assert.throws(() => Runs.choosePartner(s, 'lumoth', nextUid()), WildkinError);
  assert.throws(() => Runs.choosePartner(s, 'mossling', nextUid()), WildkinError, 'not caught yet');
  Runs.startRun(s, null, nextUid());
  assert.throws(() => Runs.choosePartner(s, 'embit', nextUid()), WildkinError);
});

test('ending a run: the team and gear stay out there, and everything Ren learned comes home', () => {
  const s = onRun(['embit', 'mossling', 'pebblit']);
  Runs.addMat(s.run, 'stone', 2);
  Runs.craft(s, 'stone', 'stone');
  Runs.equip(s, s.party[2].uid, 'gritwrap');
  Runs.mergeTeam(s, s.party[0].uid, s.party[1].uid);
  s.camps.add('meadow');
  s.coins = 500;
  const sum = Runs.endRun(s, 'lost', nextUid());
  assert.deepEqual(sum, { why: 'lost', from: 'home', wins: 0, caught: 0, made: 1, merged: 1, team: ['cindrel', 'pebblit'], lostGear: 1 });
  assert.equal(s.run, null);
  assert.deepEqual(s.party.map((m) => [m.id, m.gear, m.graft, m.hp === Rules.maxHp(m)]), [['embit', null, null, true]], 'the partner, fresh, as it set out');
  assert.ok(s.recipes.has('gritwrap') && s.merges.size === 1 && s.camps.has('meadow') && s.coins === 500);
  assert.throws(() => Runs.endRun(s, 'lost', nextUid()), WildkinError, 'no run to end');
  assert.throws(() => Runs.endRun(onRun(['embit']), 'quit', nextUid()), WildkinError);
});

test('catching: on a run a catch joins the team until it is full, at home it goes to the pen', () => {
  const s = onRun(['embit', 'embit', 'embit', 'embit', 'embit']);
  assert.equal(Runs.keepCatch(s, mon('mossling')), 'team');
  assert.equal(s.party.length, D.WORLD.maxParty);
  assert.equal(Runs.keepCatch(s, mon('frillet')), 'let go');
  assert.equal(s.party.length, D.WORLD.maxParty);
  assert.equal(s.run.caught, 2);
  const home = stateWith(['embit']);
  assert.equal(Runs.keepCatch(home, mon('frillet')), 'pen');
  assert.equal(home.party.length, 1);
});

test('camps heal once a run, and the first use opens them as a place to start', () => {
  const s = onRun(['embit', 'mossling']);
  s.party.forEach((m) => { m.hp = 1; });
  assert.equal(Runs.useCamp(s, 'meadow'), 'healed');
  assert.ok(s.party.every((m) => m.hp === Rules.maxHp(m)));
  assert.ok(s.camps.has('meadow'));
  s.party[0].hp = 1;
  assert.equal(Runs.useCamp(s, 'meadow'), 'used');
  assert.equal(s.party[0].hp, 1);
  assert.deepEqual(Runs.campsOpen(s).map((c) => c.id), ['meadow']);
  assert.equal(Runs.campAtKit('meadow', 22, 22).id, 'meadow');
  assert.equal(Runs.campAtKit('town', 19, 22), null, 'a kit at home is not a camp');
  assert.throws(() => Runs.useCamp(s, 'moon'), WildkinError);
});

test('after a won battle the team standing rests, more with a Reed splint, and anyone knocked out comes round a little', () => {
  const s = onRun(['embit', 'frillet', 'pebblit']);
  const [a, b, c] = s.party;
  b.gear = 'splint';
  for (const m of s.party) m.hp = 1;
  c.hp = 0;
  Runs.restAfterWin(s);
  assert.equal(a.hp, 1 + Math.ceil(Rules.maxHp(a) * Rules.REST_SHARE));
  assert.equal(b.hp, 1 + Math.ceil(Rules.maxHp(b) * (Rules.REST_SHARE + D.GEAR.splint.mend)));
  assert.equal(c.hp, Math.ceil(Rules.maxHp(c) * Rules.WAKE_SHARE));
  assert.ok(c.hp < a.hp, 'coming round gives less than a rest');
  assert.equal(s.run.wins, 1);
});

test('a trainer pays by the creatures beaten, and half as much again for a clean win', () => {
  assert.equal(Runs.prize(1, false), 40);
  assert.equal(Runs.prize(3, true), 180);
  assert.throws(() => Runs.prize(0, false), WildkinError);
  const Stats = require('../js/stats.js');
  const st = Stats.fresh();
  Stats.recordClean(st);
  Stats.recordRun(st, 'started'); Stats.recordRun(st, 'won');
  const back = Stats.load(JSON.parse(JSON.stringify(Stats.serialize(st))));
  assert.equal(back.battles.clean, 1);
  assert.deepEqual(back.runs, { started: 1, won: 1, lost: 0, home: 0 });
  assert.deepEqual(Stats.load({ battles: { won: 3 } }).runs, { started: 0, won: 0, lost: 0, home: 0 }, 'an older save starts at zero');
});

test('home is the college, the town and the rooms off them; everything else is the wild', () => {
  for (const id of ['campus', 'town', 'lab', 'dorm']) assert.ok(Runs.isHome(id), id);
  for (const id of ['meadow', 'grove', 'cave', 'warden', 'boathouse']) assert.ok(!Runs.isHome(id), id);
});

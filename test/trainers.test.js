'use strict';
/* Trainers and fair fights: the first duels are one against one, Teo grows with the story, trainers
   use real forms and gear, and the difficulty setting changes how the other side fights. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const Rules = require('../js/rules.js');
const World = require('../js/world.js');
const People = require('../js/people.js');
const Journal = require('../js/journal.js');
const SaveFormat = require('../js/savefmt.js');
const { stateWith, nextUid } = require('./helpers.js');

const world = World.makeWorld();
const mon = (id) => Rules.makeMon(id, nextUid());

test('the log counts batches, so a grown form of a batch already logged is not a new batch', () => {
  assert.equal(D.kindsLogged(new Set(['embit', 'cindrel', 'kilnback'])), 1);
  assert.equal(D.kindsLogged(new Set(['cindrel', 'frillet', 'lumoth'])), 3);
  assert.equal(D.kindsLogged(new Set(['nothing'])), 0);
  assert.equal(D.KINDS.length, 12);
  for (const sp of D.SPECIES) assert.ok(D.KINDS.includes(sp.kind), sp.id + ' belongs to a logged batch');
});

test('a hard trainer picks its best move far more often than an easy one', () => {
  const foe = mon('cindrel'), rng = Rules.makeRng(3);
  const best = (b) => { let n = 0; for (let i = 0; i < 400; i++) if (Rules.foeChoice(foe, 'moss', rng, null, b) === 'sunburst') n++; return n; };
  assert.ok(foe.moves.includes('sunburst'));
  assert.ok(best(Rules.difficulty('hard').best) > best(Rules.difficulty('easy').best) + 60);
});

test('difficulty changes how hard the other side hits, and an unknown setting plays as Normal', () => {
  const d = (n) => Rules.difficulty(n);
  assert.ok(d('easy').power < d('normal').power && d('normal').power < d('hard').power);
  assert.ok(d('easy').wild < d('normal').wild && d('normal').wild < d('hard').wild);
  assert.equal(d('hard').power, 1, 'Hard is a fair fight with no softening');
  assert.ok(d('normal').wild < 1, 'wild creatures fight on instinct');
  assert.deepEqual(d('nonsense'), d('normal'));
});

test('the first duels are fair: one creature each, and Teo is even with the starter', () => {
  for (const id of D.WORLD.starters) {
    const team = People.teoTeam(1, id);
    assert.equal(team.length, 1);
    assert.equal(D.SPECIES_BY_ID[team[0][0]].stage, 1, 'Teo starts with a first form');
    assert.equal(team[0][1], undefined, 'and no gear');
    const mine = D.SPECIES_BY_ID[id].type, his = D.SPECIES_BY_ID[team[0][0]].type;
    assert.equal(D.effectiveness(his, mine), 1, 'his type does not beat ' + id);
    assert.equal(D.effectiveness(mine, his), 1, 'and ' + id + ' does not beat his');
  }
});

test('every trainer at home brings one first form and no gear, since Ren only has his partner there', () => {
  const home = People.TRAINERS.filter((t) => D.HOME_MAPS.includes(t.at[0]));
  assert.ok(home.length >= 3);
  for (const t of home) {
    assert.equal(t.team.length, 1, t.id + ' sends one creature');
    assert.equal(D.SPECIES_BY_ID[t.team[0][0]].stage, 1, t.id + ' uses a first form');
    assert.equal(t.team[0][1], undefined, t.id + ' has no gear');
  }
});

test('the first trainers out in the meadow bring one creature, so a fresh run is not two against one', () => {
  for (const tid of ['hal', 'gwen', 'rosa']) {
    const t = People.TRAINERS.find((x) => x.id === tid);
    assert.equal(t.team.length, 1, tid + ' sends one creature');
    assert.equal(D.SPECIES_BY_ID[t.team[0][0]].stage, 1, tid + ' uses a first form');
  }
});

test('later Teo duels lead with the type that beats Ren\'s starter, grown and wearing gear by the third', () => {
  for (const id of D.WORLD.starters) {
    for (const stage of [2, 3]) {
      const lead = People.teoTeam(stage, id).slice(-1)[0];
      const sp = D.SPECIES_BY_ID[lead[0]];
      assert.equal(D.effectiveness(sp.type, D.SPECIES_BY_ID[id].type), D.STRONG, `stage ${stage} counters ${id}`);
      assert.equal(sp.stage, stage === 3 ? 2 : 1, `${sp.id} has the form that fits stage ${stage}`);
    }
    assert.ok(People.teoTeam(3, id).some((r) => r[1]), 'his third team wears gear');
  }
});

test('trainers use real creatures and real gear, and further out they are more grown', () => {
  const stageSum = (t) => t.team.reduce((n, r) => n + D.SPECIES_BY_ID[r[0]].stage, 0) / t.team.length;
  for (const t of People.TRAINERS) {
    for (const [id, gear] of t.team) {
      assert.ok(D.SPECIES_BY_ID[id], t.id + ' uses a real creature');
      assert.ok(gear === undefined || D.GEAR[gear], t.id + ' wears real gear');
    }
  }
  const avg = (map) => {
    const ts = People.TRAINERS.filter((t) => t.at[0] === map && !t.tough);
    return ts.reduce((n, t) => n + stageSum(t), 0) / ts.length;
  };
  assert.ok(avg('quarry') > avg('meadow') && avg('lakeshore') > avg('meadow'));
});

test('the three tough trainers are off the path: they never call Ren over, stand on open ground, and do not count for the trainer quest', () => {
  const tough = People.TRAINERS.filter((t) => t.tough);
  assert.equal(tough.length, 3);
  const s = stateWith(['embit']);
  for (const t of tough) {
    assert.equal(t.range, 0);
    const [map, x, y] = t.at;
    assert.ok(!D.HOME_MAPS.includes(map), t.id + ' is out in the wild');
    assert.ok(World.walkable(world, s, map, x, y), t.id + ' stands somewhere real');
    assert.ok(t.gift && Object.keys(t.gift).every((k) => D.ITEMS[k]), t.id + ' gives real items');
    assert.ok(t.team.length === 3 && t.team.filter((r) => r[1]).length >= 2, t.id + ' is a real test');
    s.beaten.add(t.id);
  }
  assert.equal(Journal.beatenTrainers(s), 0, 'beating them does not count towards the eighteen');
  assert.equal(People.TRAINERS.length - tough.length, Journal.TRAINER_COUNT);
});

test('the difficulty setting is saved, and a bad value falls back to Normal', () => {
  const s = stateWith(['embit']);
  s.settings.difficulty = 'hard';
  const raw = SaveFormat.serialize(s);
  assert.equal(SaveFormat.load(raw, world).state.settings.difficulty, 'hard');
  raw.settings.difficulty = 'impossible';
  assert.equal(SaveFormat.load(raw, world).state.settings.difficulty, 'normal');
});

test('a creature added as data with no body plan still gets drawn, as a plain grey shape', () => {
  const Bodies = require('../js/bodies.js'), Paint = require('../js/bodypaint.js');
  const pic = Paint.paint(Bodies.FALLBACK, 64, {});
  let filled = 0;
  for (let i = 3; i < pic.data.length; i += 4) if (pic.data[i] > 0) filled++;
  assert.ok(filled > 64 * 64 * 0.08, 'the shape is big enough to see');
  assert.equal(Bodies.PLANS.FALLBACK, undefined, 'it is not mistaken for a real creature');
});

test('each starter has an attack, a guard move and a weaken move, and every form keeps a support move', () => {
  const kinds = (id) => D.SPECIES_BY_ID[id].moves.map((x) => D.MOVES[x].kind);
  for (const id of D.WORLD.starters) {
    assert.ok(kinds(id).includes('hit') && kinds(id).includes('buff') && kinds(id).includes('weaken'), id + ' has moves that do different jobs');
  }
  for (const sp of D.SPECIES) {
    assert.ok(kinds(sp.id).some((k) => k !== 'hit'), sp.id + ' has a support move');
    assert.ok(kinds(sp.id).filter((k) => k === 'hit').length >= 2 || sp.stage === 1, sp.id + ' has two attacks once grown');
  }
});

test('weakening lowers the other side\'s stage down to the floor, and a weakened foe hits softer', () => {
  const st = { atk: 0, def: 0 };
  let n = 0;
  for (let i = 0; i < 20 && Rules.lowerStage(st, 'atk'); i++) n++;
  assert.ok(n > 0 && n < 20 && st.atk < 0);
  assert.equal(Rules.lowerStage(st, 'atk'), false);
  const a = mon('thistlehog'), d = mon('frillet');
  const steady = () => 0.5;
  const full = Rules.damage(a, d, 'leaf', 0, 0, steady).dmg, weak = Rules.damage(a, d, 'leaf', -2, 0, steady).dmg;
  assert.ok(weak < full, `weakened ${weak} < ${full}`);
});

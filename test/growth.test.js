'use strict';
/* Growing up and balance: creatures evolve by level and the save keeps up, the whole team
   learns from a fight, and the first duels can be won without grinding. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const Rules = require('../js/rules.js');
const World = require('../js/world.js');
const People = require('../js/people.js');
const Journal = require('../js/journal.js');
const SaveFormat = require('../js/savefmt.js');
const { stateWith } = require('./helpers.js');

const world = World.makeWorld();
const mon = (id, lv) => Rules.makeMon(id, lv, id + lv);

test('a creature is ready to grow exactly at its level, and growing keeps level, moves and how hurt it is', () => {
  const m = mon('embit', 13);
  assert.equal(Rules.evoReady(m), null, 'not yet at 13');
  Rules.addXp(m, Rules.xpNeed(13));
  assert.equal(m.lv, 14);
  assert.equal(Rules.evoReady(m), 'cindrel');
  m.hp = Math.floor(Rules.maxHp(m) / 2);
  const moves = m.moves.slice(), before = m.hp / Rules.maxHp(m);
  assert.equal(Rules.evolve(m), 'cindrel');
  assert.equal(m.id, 'cindrel');
  assert.equal(m.lv, 14);
  assert.deepEqual(m.moves, moves, 'it keeps what it knew');
  assert.ok(Math.abs(m.hp / Rules.maxHp(m) - before) < 0.03, 'the same share of health');
  assert.ok(Rules.maxHp(m) > Rules.maxHp(mon('embit', 14)), 'and it is tougher than before');
  assert.throws(() => Rules.evolve(m), /not ready/, 'a Cindrel cannot grow again until 26');
});

test('a knocked out creature stays knocked out when it grows, and a final stage never grows', () => {
  const m = mon('mossling', 20);
  m.hp = 0;
  Rules.evolve(m);
  assert.equal(m.hp, 0);
  for (const sp of D.SPECIES.filter((x) => !x.evo)) assert.equal(Rules.evoReady(mon(sp.id, 50)), null, sp.id);
});

test('a starter can grow all the way to its last stage by levelling alone', () => {
  for (const id of D.WORLD.starters) {
    const m = mon(id, 5);
    for (let i = 0; i < 6 && m.lv < 30; i++) {
      Rules.addXp(m, 5000);
      for (let k = 0; k < 2 && Rules.evoReady(m); k++) Rules.evolve(m);
    }
    assert.equal(D.SPECIES_BY_ID[m.id].stage, 3, id + ' reached its third stage as ' + m.id);
    assert.ok(m.moves.length >= 3 && m.moves.length <= 4, m.id + ' has a full set of moves');
  }
});

test('the log counts batches, so a grown form of a batch already logged is not a new batch', () => {
  assert.equal(D.kindsLogged(new Set(['embit', 'cindrel', 'kilnback'])), 1);
  assert.equal(D.kindsLogged(new Set(['cindrel', 'frillet', 'lumoth'])), 3);
  assert.equal(D.kindsLogged(new Set(['nothing'])), 0);
  assert.equal(D.KINDS.length, 12);
  for (const sp of D.SPECIES) assert.ok(D.KINDS.includes(sp.kind), sp.id + ' belongs to a logged batch');
});

test('the team shares experience: the bench gets half, at least one point', () => {
  assert.equal(Rules.shareXp(40), 20);
  assert.equal(Rules.shareXp(1), 1);
  assert.equal(Rules.shareXp(0), 0);
  assert.throws(() => Rules.shareXp(-1));
});

test('difficulty moves trainer levels by two and never below level 2', () => {
  assert.equal(Rules.trainerLevel(10, 'easy'), 8);
  assert.equal(Rules.trainerLevel(10, 'normal'), 10);
  assert.equal(Rules.trainerLevel(10, 'hard'), 12);
  assert.equal(Rules.trainerLevel(3, 'easy'), 2);
  assert.equal(Rules.trainerLevel(10, 'nonsense'), 10, 'an unknown setting plays as normal');
  assert.equal(Rules.trainerLevel(D.WORLD.maxLevel, 'hard'), D.WORLD.maxLevel);
});

test('a hard trainer picks its best move far more often than an easy one', () => {
  const foe = mon('cindrel', 16), rng = Rules.makeRng(3);
  const best = (b) => { let n = 0; for (let i = 0; i < 400; i++) if (Rules.foeChoice(foe, 'moss', rng, null, b) === 'sunburst') n++; return n; };
  assert.ok(foe.moves.includes('sunburst'));
  assert.ok(best(Rules.difficulty('hard').best) > best(Rules.difficulty('easy').best) + 60);
});

test('the first duels are fair: one creature each, no higher than the starter, and Teo is even with it', () => {
  for (const id of D.WORLD.starters) {
    const team = People.teoTeam(1, id);
    assert.equal(team.length, 1);
    assert.ok(team[0][1] < D.WORLD.starterLevel, 'Teo starts below the starter');
    const mine = D.SPECIES_BY_ID[id].type, his = D.SPECIES_BY_ID[team[0][0]].type;
    assert.equal(D.effectiveness(his, mine), 1, 'his type does not beat ' + id);
    assert.equal(D.effectiveness(mine, his), 1, 'and ' + id + ' does not beat his');
  }
  for (const tid of ['priya', 'sam']) {
    const t = People.TRAINERS.find((x) => x.id === tid);
    assert.equal(t.team.length, 1, tid + ' sends one creature');
    assert.ok(t.team[0][1] < D.WORLD.starterLevel, tid + ' is below the starter');
  }
});

test('later Teo duels lead with the type that beats Ren\'s starter, grown by the third', () => {
  for (const id of D.WORLD.starters) {
    for (const stage of [2, 3]) {
      const lead = People.teoTeam(stage, id).slice(-1)[0];
      const sp = D.SPECIES_BY_ID[lead[0]];
      assert.equal(D.effectiveness(sp.type, D.SPECIES_BY_ID[id].type), D.STRONG, `stage ${stage} counters ${id}`);
      assert.equal(sp.stage, stage === 3 ? 2 : 1, `${sp.id} has the form that fits stage ${stage}`);
    }
  }
});

test('trainers use the form a creature would have at their level', () => {
  for (const t of People.TRAINERS) {
    for (const [id, lv] of t.team) {
      const sp = D.SPECIES_BY_ID[id];
      assert.ok(sp, t.id + ' uses a real creature');
      assert.ok(!sp.evo || lv < sp.evo[1], `${t.id}'s ${id} at ${lv} would have grown`);
    }
  }
});

test('the three tough trainers are off the path: they never call Ren over, stand on open ground, and do not count for the trainer quest', () => {
  const tough = People.TRAINERS.filter((t) => t.tough);
  assert.equal(tough.length, 3);
  const s = stateWith(['embit']);
  for (const t of tough) {
    assert.equal(t.range, 0);
    const [map, x, y] = t.at;
    assert.ok(World.walkable(world, s, map, x, y), t.id + ' stands somewhere real');
    assert.ok(t.gift && Object.keys(t.gift).every((k) => D.ITEMS[k]), t.id + ' gives real items');
    assert.ok(t.team.length === 3 && t.team.every((r) => r[1] >= 11), t.id + ' is a real test');
    s.beaten.add(t.id);
  }
  assert.equal(Journal.beatenTrainers(s), 0, 'beating them does not count towards the eighteen');
  assert.equal(People.TRAINERS.length - tough.length, Journal.TRAINER_COUNT);
});

test('a save from version 3 loads: the old water blob becomes a Frillet, and the difficulty is Normal', () => {
  const raw = SaveFormat.serialize(stateWith(['embit']));
  raw.v = 3;
  raw.party.push({ id: 'puddlop', lv: 9, xp: 3, hp: 20, moves: ['splash', 'nudge'], uid: 'old' });
  raw.caught.push('puddlop'); raw.seen.push('puddlop');
  delete raw.settings;
  const r = SaveFormat.load(raw, world);
  assert.ok(r.ok, r.reason);
  assert.equal(r.state.party[1].id, 'frillet');
  assert.equal(r.state.party[1].lv, 9);
  assert.ok(r.state.caught.has('frillet') && !r.state.caught.has('puddlop'));
  assert.equal(r.state.settings.difficulty, 'normal');
  assert.ok(!SaveFormat.isOld(raw), 'version 3 is not the old game');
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

test('a knocked-out creature still learns from watching, but levelling up does not wake it', () => {
  const m = Rules.makeMon('embit', 5, 'ko');
  m.hp = 0;
  const events = Rules.addXp(m, 500);
  assert.ok(m.lv > 5 && events.some((e) => e.type === 'level'), 'it grew');
  assert.equal(m.hp, 0, 'it is still out of the fight');
  const awake = Rules.makeMon('embit', 5, 'up'), full = Rules.maxHp(awake);
  Rules.addXp(awake, 500);
  assert.ok(awake.hp > full, 'an awake one gains the new HP');
});

test('until Ren can have a second creature, trainers bring one creature, close to his starter\'s level', () => {
  for (const tid of ['priya', 'sam', 'ollie', 'hal', 'gwen', 'rosa']) {
    const t = People.TRAINERS.find((x) => x.id === tid);
    assert.equal(t.team.length, 1, tid + ' sends one creature');
    assert.ok(t.team[0][1] <= D.WORLD.starterLevel + 1, tid + ' is close to the starter\'s level');
  }
});

test('each starter begins with an attack, a guard move and a weaken move, and keeps support moves as it grows', () => {
  for (const id of D.WORLD.starters) {
    const kinds = (m) => m.moves.map((x) => D.MOVES[x].kind);
    const m = Rules.makeMon(id, D.WORLD.starterLevel, 's');
    assert.ok(kinds(m).includes('hit') && kinds(m).includes('buff') && kinds(m).includes('weaken'), id + ' has moves that do different jobs');
    Rules.addXp(m, 60000);
    assert.ok(m.lv >= 30, id + ' grew');
    assert.ok(kinds(m).some((k) => k !== 'hit'), id + ' still has a support move at ' + m.lv);
    assert.ok(kinds(m).filter((k) => k === 'hit').length >= 2, id + ' has attacks at ' + m.lv);
  }
});

test('a new attack replaces the weakest attack, and a new support move the oldest support move', () => {
  const moves = ['nudge', 'flick', 'curl', 'hiss'];
  assert.equal(Rules.takeMove(moves, 'sunburst'), 'nudge');
  assert.equal(Rules.takeMove(moves, 'glow'), 'curl');
  assert.deepEqual(moves, ['sunburst', 'flick', 'glow', 'hiss']);
  assert.equal(Rules.takeMove(moves, 'flick'), null, 'a known move is not learned twice');
});

test('weakening lowers the other side\'s stage down to the floor, and a weakened foe hits softer', () => {
  const st = { atk: 0, def: 0 };
  let n = 0;
  for (let i = 0; i < 20 && Rules.lowerStage(st, 'atk'); i++) n++;
  assert.ok(n > 0 && n < 20 && st.atk < 0);
  assert.equal(Rules.lowerStage(st, 'atk'), false);
  const a = Rules.makeMon('thistlehog', 5, 'a'), d = Rules.makeMon('frillet', 5, 'd');
  const steady = () => 0.5;
  const full = Rules.damage(a, d, 'leaf', 0, 0, steady).dmg, weak = Rules.damage(a, d, 'leaf', -2, 0, steady).dmg;
  assert.ok(weak < full, `weakened ${weak} < ${full}`);
});

test('a clean duel win pays bonus XP by the beaten team\'s levels, and Play stats counts it', () => {
  const foes = [Rules.makeMon('thistlehog', 5, 'x'), Rules.makeMon('pebblit', 6, 'y')];
  assert.equal(Rules.cleanBonus(foes), 33);
  const Stats = require('../js/stats.js');
  const st = Stats.fresh();
  Stats.recordClean(st);
  assert.equal(Stats.load(JSON.parse(JSON.stringify(Stats.serialize(st)))).battles.clean, 1);
  assert.equal(Stats.load({ battles: { won: 3 } }).battles.clean, 0, 'an older save starts at zero');
});

'use strict';
/* Fight balance: how long a fight lasts and who is likely to win it. These guard the
   version 4 rework: a bad type matchup makes a fight harder but never a two-hit loss,
   and a fresh starter is rarely in danger from the wild creatures on the early path. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const Rules = require('../js/rules.js');

const MAX_ROUNDS = 60;

/** Average damage of one move over many seeded rolls, counting only hits. */
function meanHit(att, def, move, scale) {
  const rng = Rules.makeRng(5);
  let sum = 0, n = 0;
  for (let i = 0; i < 2000; i++) {
    const r = Rules.damage(att, def, move, 0, 0, rng, scale);
    if (r.hit) { sum += r.dmg; n += 1; }
  }
  return n ? sum / n : 0;
}

/** Average hits the attacker needs to knock the defender out with its best attack. */
function hitsToKnockOut(att, def, scale) {
  let best = 0;
  for (const id of att.moves) if (D.MOVES[id].kind === 'hit') best = Math.max(best, meanHit(att, def, id, scale));
  return Rules.maxHp(def) / best;
}

/** The attack a person would usually pick: the strongest against this foe. */
function strongest(me, foe) {
  const foeType = Rules.species(foe.id).type;
  let pick = null, value = -1;
  for (const id of me.moves) {
    const mv = D.MOVES[id];
    if (mv.kind !== 'hit') continue;
    const v = mv.power * D.effectiveness(mv.type, foeType);
    if (v > value) { value = v; pick = id; }
  }
  return pick;
}

/** One side's action in a round. Returns true when the target goes down. */
function act(side, mon, target, move, ctx) {
  const mv = D.MOVES[move];
  if (mv.kind === 'hit') {
    const scale = side === 'foe' ? ctx.foeScale : 1;
    const r = Rules.damage(mon, target, move, ctx.st[side].atk, ctx.st[side === 'me' ? 'foe' : 'me'].def, ctx.rng, scale);
    Rules.hurt(target, r.dmg);
  } else if (mv.kind === 'heal') Rules.heal(mon, mv.amount);
  else if (mv.kind === 'buff') Rules.raiseStage(ctx.st[side], mv.stat);
  else Rules.lowerStage(ctx.st[side === 'me' ? 'foe' : 'me'], mv.stat);
  return target.hp <= 0;
}

/**
 * Fight one creature against one foe many times. The player picks the strongest attack
 * three times in four and any move otherwise. Returns { winRate, rounds }.
 */
function duel(myId, myLv, foeId, foeLv, opts) {
  const rng = Rules.makeRng(opts.seed || 11);
  let wins = 0, rounds = 0;
  for (let k = 0; k < opts.n; k++) {
    const me = Rules.makeMon(myId, myLv, 'me'), foe = Rules.makeMon(foeId, foeLv, 'foe');
    const ctx = { rng, foeScale: opts.foeScale, st: { me: { atk: 0, def: 0 }, foe: { atk: 0, def: 0 } } };
    let r = 0;
    for (; r < MAX_ROUNDS && me.hp > 0 && foe.hp > 0; r++) {
      const mine = rng() < 0.75 ? strongest(me, foe) : me.moves[Math.floor(rng() * me.moves.length)];
      const theirs = Rules.foeChoice(foe, Rules.species(me.id).type, rng, ctx.st.foe, opts.best);
      const order = Rules.playerFirst(me, foe, rng) ? [['me', me, foe, mine], ['foe', foe, me, theirs]] : [['foe', foe, me, theirs], ['me', me, foe, mine]];
      for (const [side, a, d, mv] of order) if (act(side, a, d, mv, ctx)) break;
    }
    if (foe.hp <= 0) wins += 1;
    rounds += r;
  }
  return { winRate: wins / opts.n, rounds: rounds / opts.n };
}

test('a bad type matchup between starters takes more than three average hits, not two', () => {
  for (let lv = D.WORLD.starterLevel; lv <= D.WORLD.starterLevel + 3; lv++) {
    for (const a of D.WORLD.starters) {
      for (const b of D.WORLD.starters) {
        const h = hitsToKnockOut(Rules.makeMon(a, lv, 'a'), Rules.makeMon(b, lv, 'b'));
        assert.ok(h > 3, `${a} knocks out ${b} at level ${lv} in ${h.toFixed(2)} hits`);
      }
    }
  }
});

test('wild creatures and trainers on Easy or Normal hit softer than your own creatures', () => {
  const a = Rules.makeMon('thistlehog', 8, 'a'), d = Rules.makeMon('frillet', 8, 'd');
  const full = meanHit(a, d, 'leaf');
  assert.ok(meanHit(a, d, 'leaf', Rules.WILD_POWER) < full * 0.85);
  const p = (name) => Rules.difficulty(name).power;
  assert.ok(p('easy') < p('normal') && p('normal') < p('hard'));
  assert.equal(p('hard'), 1, 'Hard is a fair fight with no softening');
  assert.throws(() => Rules.damage(a, d, 'leaf', 0, 0, Rules.makeRng(1), 1.5));
});

/** Weighted over a zone's encounter table: how often this creature wins, and the worst single matchup. */
function zoneOdds(myId, lv, keys) {
  let won = 0, total = 0, worst = { rate: 1, foe: '' };
  for (const key of keys) {
    for (const [foeId, weight, lo, hi, , flag] of D.ENCOUNTERS[key]) {
      if (flag === 'gotReedfin') continue; // only shows up much later in the story
      for (let foeLv = lo; foeLv <= hi; foeLv++) {
        const r = duel(myId, lv, foeId, foeLv, { n: 80, best: 0, foeScale: Rules.WILD_POWER });
        won += weight * r.winRate; total += weight;
        if (r.winRate < worst.rate) worst = { rate: r.winRate, foe: foeId + ' ' + foeLv };
      }
    }
  }
  return { rate: won / total, worst };
}

test('wild creatures are rarely a threat to a fresh starter on campus and in town, or in the meadow', () => {
  for (const s of D.WORLD.starters) {
    const near = zoneOdds(s, D.WORLD.starterLevel, ['campus/,', 'campus/;', 'town/,', 'town/;']);
    assert.ok(near.rate >= 0.9, `${s} wins ${Math.round(near.rate * 100)}% near home`);
    assert.ok(near.worst.rate >= 0.8, `${s} beats wild ${near.worst.foe} only ${Math.round(near.worst.rate * 100)}% of the time`);
    // Ren reaches the meadow at about level 7 without grinding
    const meadow = zoneOdds(s, D.WORLD.starterLevel + 2, ['meadow/,', 'meadow/;']);
    assert.ok(meadow.rate >= 0.9, `${s} wins ${Math.round(meadow.rate * 100)}% in the meadow`);
  }
});

test('early wild fights last several rounds, not one or two, and do not drag on', () => {
  for (const s of D.WORLD.starters) {
    for (const foe of ['mossling', 'embit', 'frillet', 'thistlehog', 'pebblit']) {
      const r = duel(s, 6, foe, 5, { n: 150, best: 0, foeScale: Rules.WILD_POWER });
      assert.ok(r.rounds >= 2.5 && r.rounds <= 9, `${s} 6 vs wild ${foe} 5 lasts ${r.rounds.toFixed(1)} rounds`);
    }
  }
});

test('every early trainer can be beaten one on one by every starter a level or two above it', () => {
  const normal = Rules.difficulty('normal');
  const early = [['mossling', 3], ['embit', 4], ['embit', 5], ['thistlehog', 4], ['pebblit', 5], ['frillet', 6]];
  for (const [foeId, foeLv] of early) {
    for (const s of D.WORLD.starters) {
      const r = duel(s, foeLv + 2, foeId, foeLv, { n: 150, best: normal.best, foeScale: normal.power });
      assert.ok(r.winRate >= 0.4, `${s} ${foeLv + 2} beats ${foeId} ${foeLv} only ${Math.round(r.winRate * 100)}% of the time`);
    }
  }
});

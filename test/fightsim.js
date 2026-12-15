'use strict';
/* A small fight simulator for the balance tests. The player plays sensibly but not perfectly: three
   times in four it picks its strongest attack, otherwise any move, and against a foe that has the type
   advantage it weakens the foe and guards once before attacking (as How to play suggests). */
const D = require('../js/data.js');
const Rules = require('../js/rules.js');
const P = require('../js/people.js');

const MAX_ROUNDS = 80;

/** The attack a person would usually pick: the strongest against this foe. */
function strongest(me, foe) {
  const foeType = Rules.species(foe.id).type;
  let pick = null, value = -1;
  const moves = Rules.battleMoves(me);
  for (let i = 0; i < moves.length; i++) {
    const mv = D.MOVES[moves[i]];
    if (mv.kind !== 'hit') continue;
    const v = mv.power * D.effectiveness(mv.type, foeType);
    if (v > value) { value = v; pick = moves[i]; }
  }
  return pick;
}

/** True when the foe has an attack that is strong against this creature. */
function threatened(me, foe) {
  const t = Rules.species(me.id).type;
  return Rules.battleMoves(foe).some((k) => D.MOVES[k].kind === 'hit' && D.effectiveness(D.MOVES[k].type, t) > 1);
}

function playerMove(me, foe, ctx, turn) {
  const bm = Rules.battleMoves(me);
  if (threatened(me, foe) && turn < 3) {
    const wk = bm.find((k) => D.MOVES[k].kind === 'weaken'), bf = bm.find((k) => D.MOVES[k].kind === 'buff');
    if (wk && ctx.st.foe.atk > -1) return wk;
    if (bf && ctx.st.me.def < 1) return bf;
  }
  return ctx.rng() < 0.75 ? strongest(me, foe) : bm[Math.floor(ctx.rng() * bm.length)];
}

/** One side's action. A boss is never knocked out, only worn down to 1. */
function act(side, mon, target, move, ctx) {
  const mv = D.MOVES[move], other = side === 'me' ? 'foe' : 'me';
  if (mv.kind === 'hit') {
    const r = Rules.damage(mon, target, move, ctx.st[side].atk, ctx.st[other].def, ctx.rng, side === 'foe' ? ctx.scale : 1);
    Rules.hurt(target, r.dmg);
    if (side === 'me' && ctx.boss && target.hp <= 0) target.hp = 1;
  } else if (mv.kind === 'heal') Rules.heal(mon, mv.amount);
  else if (mv.kind === 'buff') Rules.raiseStage(ctx.st[side], mv.stat);
  else Rules.lowerStage(ctx.st[other], mv.stat);
  return target.hp <= 0;
}

function round(me, foe, mine, ctx) {
  const theirs = Rules.foeChoice(foe, Rules.species(me.id).type, ctx.rng, ctx.st.foe, ctx.best);
  const meFirst = mine && Rules.playerFirst(me, foe, ctx.rng);
  if (meFirst && act('me', me, foe, mine, ctx)) return;
  if (act('foe', foe, me, theirs, ctx)) return;
  if (mine && !meFirst) act('me', me, foe, mine, ctx);
}

const fresh = (ctx) => { ctx.st = { me: { atk: 0, def: 0 }, foe: { atk: 0, def: 0 } }; };
const build = (row, uid) => Rules.makeMon(Array.isArray(row) ? row[0] : row, uid, { gear: Array.isArray(row) ? row[1] : null });

/** One creature against one foe, n times. opts: { n, scale, best, seed }. Returns { winRate, rounds }. */
function duel(mine, foeRow, opts) {
  const ctx = { rng: Rules.makeRng(opts.seed || 11), scale: opts.scale, best: opts.best };
  let wins = 0, rounds = 0;
  for (let k = 0; k < opts.n; k++) {
    const me = build(mine, 'me'), foe = build(foeRow, 'foe');
    fresh(ctx);
    let r = 0;
    for (; r < MAX_ROUNDS && me.hp > 0 && foe.hp > 0; r++) round(me, foe, playerMove(me, foe, ctx, r), ctx);
    if (foe.hp <= 0) wins += 1;
    rounds += r;
  }
  return { winRate: wins / opts.n, rounds: rounds / opts.n };
}

/** A team against a boss: wear it down, then throw jars. Returns the share of tries that catch it. */
function bossFight(team, bossId, opts) {
  const b = P.BEASTS.find((x) => x.id === bossId);
  const ctx = { rng: Rules.makeRng(opts.seed || 5), scale: opts.scale, best: opts.best, boss: true };
  let won = 0;
  for (let k = 0; k < opts.n; k++) {
    const mine = team.map((row, i) => build(row, 'm' + i)), boss = Rules.makeMon(b.species, 'boss', { boost: b.boost });
    let jars = D.WORLD.runJars, at = 0;
    fresh(ctx);
    for (let r = 0; r < MAX_ROUNDS * 2 && at < mine.length && jars > 0; r++) {
      const me = mine[at], worn = boss.hp / Rules.maxHp(boss) < 0.35;
      if (worn) {
        jars -= 1;
        if (Rules.rollCatch(Math.min(0.97, Rules.catchChance(boss) * 2.5), ctx.rng).caught) { won += 1; break; }
      }
      round(me, boss, worn ? null : playerMove(me, boss, ctx, r), ctx);
      if (me.hp <= 0) { at += 1; fresh(ctx); }
    }
  }
  return won / opts.n;
}

module.exports = { duel, bossFight, strongest };

/* Wildkin: the game rules, kept free of any drawing or browser code so they can be
   tested on their own (see test/). Every function that takes randomness takes an
   rng argument (a function returning a number in [0, 1)), so tests can fix it. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./check.js'), require('./data.js'));
    return;
  }
  root.WK = root.WK || {};
  root.WK.Rules = factory(root.WK.Check, root.WK.Data);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check, D) {
  'use strict';
  const { check, isInt, inRange, isObject } = Check;

  const MAX_STAGE = 2;
  const MAX_MOVES = 4;
  const CRIT_CHANCE = 0.06;
  /* Wild creatures fight on instinct, not training: their hits land softer than a trained creature's. */
  const WILD_POWER = 0.7;
  /* A creature using a move of its own type hits a little harder. */
  const STAB = 1.15;
  const ENCOUNTER_CHANCE = 0.1; // the default; data.js ENCOUNTER_RATE can override it per table

  /* ---------- small helpers ---------- */
  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  /** A small seeded random number generator (mulberry32), for tests and replays. */
  function makeRng(seed) {
    check(isInt(seed), 'rng seed must be an integer');
    let a = seed >>> 0;
    return function rng() {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function checkRng(rng) {
    check(typeof rng === 'function', 'rng must be a function');
  }

  function species(id) {
    const sp = D.SPECIES_BY_ID[id];
    check(sp !== undefined, 'unknown species ' + id);
    return sp;
  }

  function checkMon(m) {
    check(isObject(m), 'creature must be an object');
    check(D.SPECIES_BY_ID[m.id] !== undefined, 'creature has unknown species ' + m.id);
    check(isInt(m.lv) && m.lv >= 1 && m.lv <= D.WORLD.maxLevel, 'creature level out of range');
  }

  /* ---------- stats and creatures ---------- */
  function stat(m, key) {
    checkMon(m);
    check(['hp', 'atk', 'def', 'spd'].includes(key), 'unknown stat ' + key);
    const b = species(m.id)[key];
    const scaled = Math.floor(b * 2 * m.lv / 50);
    return key === 'hp' ? scaled + m.lv + 13 : scaled + 5;
  }

  function maxHp(m) {
    return stat(m, 'hp');
  }

  function xpNeed(lv) {
    check(isInt(lv) && lv >= 1, 'level must be a positive integer');
    return Math.floor(10 + lv * lv * 1.6);
  }

  /** The moves a species knows at a level: its first moves plus what it learned, last four kept. */
  /** Add a move to a full or partial list. A new attack replaces the weakest attack; a new support move
      (guard, weaken, heal) replaces the oldest support move, so a creature keeps moves that do different jobs.
      Returns the move it forgot, or null. */
  function takeMove(moves, id) {
    check(Array.isArray(moves) && D.MOVES[id] !== undefined, 'takeMove needs a move list and a real move');
    if (moves.includes(id)) return null;
    if (moves.length < MAX_MOVES) { moves.push(id); return null; }
    const hit = (m) => D.MOVES[m].kind === 'hit';
    let slot = -1;
    for (let k = 0; k < moves.length; k++) {
      if (hit(moves[k]) !== hit(id)) continue;
      if (slot < 0 || (hit(id) && D.MOVES[moves[k]].power < D.MOVES[moves[slot]].power)) slot = k;
    }
    if (slot < 0) slot = 0;
    const old = moves[slot];
    moves[slot] = id;
    return old;
  }

  function movesAt(id, lv) {
    const sp = species(id);
    const moves = sp.moves.slice(0, MAX_MOVES);
    for (let i = 0; i < sp.learn.length; i++) {
      const [at, mv] = sp.learn[i];
      if (lv >= at) takeMove(moves, mv);
    }
    return moves;
  }

  function makeMon(id, lv, uid) {
    species(id);
    check(isInt(lv) && lv >= 1 && lv <= D.WORLD.maxLevel, 'new creature level out of range');
    check(typeof uid === 'string' && uid.length > 0, 'new creature needs a uid');
    const m = { id, lv, xp: 0, moves: movesAt(id, lv), uid, hp: 1 };
    m.hp = maxHp(m);
    return m;
  }

  /* ---------- battle maths ---------- */
  function stageMul(s) {
    check(inRange(s, -MAX_STAGE, MAX_STAGE), 'stat stage out of range');
    return 1 + 0.5 * s;
  }

  /**
   * One attack. Returns { hit, dmg, eff, crit }. Uses rng three times when the move
   * lands (accuracy, critical hit, damage roll) and once when it misses.
   */
  function damage(att, def, moveId, aStage, dStage, rng, scale) {
    checkMon(att); checkMon(def); checkRng(rng);
    const k = scale === undefined ? 1 : scale;
    check(k > 0 && k <= 1, 'damage scale must be in (0, 1]');
    const mv = D.MOVES[moveId];
    check(mv !== undefined && mv.kind === 'hit', 'damage needs an attacking move');
    if (rng() * 100 >= mv.acc) return { hit: false, dmg: 0, eff: 1, crit: false };
    const A = stat(att, 'atk') * stageMul(aStage), Df = stat(def, 'def') * stageMul(dStage);
    const eff = D.effectiveness(mv.type, species(def.id).type);
    const stab = mv.type === species(att.id).type ? STAB : 1;
    const crit = rng() < CRIT_CHANCE;
    const roll = 0.85 + rng() * 0.15;
    const base = ((2 * att.lv / 5 + 2) * mv.power * A / Df) / 50 + 2;
    const dmg = Math.max(1, Math.floor(base * stab * eff * (crit ? 1.5 : 1) * roll * k));
    return { hit: true, dmg, eff, crit };
  }

  /** Apply damage to a creature. Returns the HP actually lost. */
  function hurt(m, amount) {
    checkMon(m);
    check(isInt(amount) && amount >= 0, 'damage must be a whole number');
    const lost = Math.min(m.hp, amount);
    m.hp -= lost;
    return lost;
  }

  /** Heal by a share of max HP. Returns the HP restored (0 when already full). */
  function heal(m, share) {
    checkMon(m);
    check(inRange(share, 0, 1), 'heal share must be between 0 and 1');
    const max = maxHp(m);
    const gained = Math.min(max - m.hp, Math.ceil(max * share));
    m.hp += gained;
    return gained;
  }

  /** Lower a battle stage. Returns false when it is already at the bottom. */
  function lowerStage(stages, key) {
    check(isObject(stages) && (key === 'atk' || key === 'def'), 'bad stage key');
    if (stages[key] <= -MAX_STAGE) return false;
    stages[key] -= 1;
    return true;
  }

  /** Raise a battle stage. Returns false when it is already at the top. */
  function raiseStage(stages, key) {
    check(isObject(stages) && (key === 'atk' || key === 'def'), 'bad stage key');
    if (stages[key] >= MAX_STAGE) return false;
    stages[key] += 1;
    return true;
  }

  function catchChance(m) {
    checkMon(m);
    const f = m.hp / maxHp(m);
    return clamp(species(m.id).rate * (1.6 - 1.2 * f), 0.05, 0.97);
  }

  /** Roll a Glow Jar. Each of three shakes holds with chance^(1/3). */
  function rollCatch(chance, rng) {
    check(inRange(chance, 0, 1), 'catch chance must be between 0 and 1');
    checkRng(rng);
    const hold = Math.pow(chance, 1 / 3);
    let shakes = 0;
    for (let i = 0; i < 3; i++) {
      if (rng() >= hold) return { caught: false, shakes };
      shakes += 1;
    }
    return { caught: true, shakes };
  }

  function runChance(mySpd, foeSpd, attempts) {
    check(inRange(mySpd, 0, 1e6) && inRange(foeSpd, 0, 1e6), 'speeds must be numbers');
    check(isInt(attempts) && attempts >= 1, 'attempts start at 1');
    return clamp(0.55 + (mySpd - foeSpd) / 80 + 0.15 * (attempts - 1), 0.25, 1);
  }

  /** True when the player's creature moves first this turn. */
  function playerFirst(me, foe, rng) {
    checkRng(rng);
    return stat(me, 'spd') * (1 + rng() * 0.1) >= stat(foe, 'spd') * (1 + rng() * 0.1);
  }

  /** The wild creature's move: heal when low, sometimes buff (never a stat already at its cap), else favour strong hits. */
  function foeChoice(wild, targetType, rng, stages, best) {
    checkMon(wild); checkRng(rng);
    check(D.TYPES[targetType] !== undefined, 'unknown target type');
    const low = wild.hp / maxHp(wild) < 0.4;
    const healMove = wild.moves.find((id) => D.MOVES[id].kind === 'heal');
    if (low && healMove && rng() < 0.45) return healMove;
    const st = stages || { atk: 0, def: 0 };
    const buffs = wild.moves.filter((id) => (D.MOVES[id].kind === 'buff' && st[D.MOVES[id].stat] < MAX_STAGE) || D.MOVES[id].kind === 'weaken');
    if (buffs.length && rng() < 0.15) return buffs[Math.floor(rng() * buffs.length)];
    const hits = wild.moves.filter((id) => D.MOVES[id].kind === 'hit');
    if (!hits.length) return wild.moves[0];
    const weights = hits.map((id) => D.MOVES[id].power * D.effectiveness(D.MOVES[id].type, targetType));
    if (best && rng() < best) {
      let top = 0;
      for (let i = 1; i < weights.length; i++) if (weights[i] > weights[top]) top = i;
      return hits[top];
    }
    return hits[pickIndex(weights, rng)];
  }

  /* ---------- experience ---------- */
  function xpGain(wild) {
    checkMon(wild);
    const sp = species(wild.id);
    return Math.max(4, Math.floor((sp.hp + sp.atk + sp.def + sp.spd) / 7 * wild.lv / 5));
  }

  function learnOnLevel(m, events) {
    const sp = species(m.id);
    for (let i = 0; i < sp.learn.length; i++) {
      const [at, id] = sp.learn[i];
      if (at !== m.lv || m.moves.includes(id)) continue;
      events.push({ type: 'learn', move: id, forgot: takeMove(m.moves, id) });
    }
  }

  /** Add XP, levelling up as far as it reaches. Returns what happened, in order. */
  function addXp(m, gain) {
    checkMon(m);
    check(isInt(gain) && gain >= 0, 'xp gain must be a whole number');
    const events = [];
    m.xp += gain;
    for (let guard = 0; guard < D.WORLD.maxLevel; guard++) {
      if (m.lv >= D.WORLD.maxLevel) { m.xp = 0; break; }
      const need = xpNeed(m.lv);
      if (m.xp < need) break;
      const before = maxHp(m);
      m.xp -= need;
      m.lv += 1;
      if (m.hp > 0) m.hp = Math.min(maxHp(m), m.hp + (maxHp(m) - before)); // a fainted creature stays down
      events.push({ type: 'level', lv: m.lv });
      learnOnLevel(m, events);
    }
    return events;
  }

  /* ---------- growing up ---------- */
  /** The species this creature is ready to grow into, or null. */
  function evoReady(m) {
    checkMon(m);
    const e = species(m.id).evo;
    return e && m.lv >= e[1] ? e[0] : null;
  }

  /** Grow into the next stage. Level, moves and XP stay; it is hurt by the same share as before. */
  function evolve(m) {
    const into = evoReady(m);
    check(into !== null, 'creature is not ready to grow');
    const frac = m.hp / maxHp(m);
    m.id = into;
    m.hp = m.hp <= 0 ? 0 : clamp(Math.round(frac * maxHp(m)), 1, maxHp(m));
    return into;
  }

  /** XP for a team member that sat the fight out: half, at least 1. */
  function shareXp(gain) {
    check(isInt(gain) && gain >= 0, 'xp gain must be a whole number');
    return gain > 0 ? Math.max(1, Math.floor(gain / 2)) : 0;
  }

  /** Bonus XP for each creature when Ren wins a duel without any of his team being knocked out. */
  function cleanBonus(foes) {
    check(Array.isArray(foes) && foes.length > 0, 'cleanBonus needs the beaten team');
    let sum = 0;
    for (let i = 0; i < foes.length; i++) { checkMon(foes[i]); sum += foes[i].lv; }
    return sum * 3;
  }

  /* ---------- difficulty ---------- */
  /* lv: added to every trainer creature's level. best: chance a trainer picks its strongest move.
     power: how hard a trainer's creatures hit, next to yours. */
  const DIFFICULTY = {
    easy: { lv: -2, best: 0, power: 0.8 }, normal: { lv: 0, best: 0.35, power: 0.9 }, hard: { lv: 2, best: 0.8, power: 1 },
  };
  function difficulty(name) {
    return DIFFICULTY[name] || DIFFICULTY.normal;
  }
  /** A trainer creature's level at a difficulty, never below 2 or above the cap. */
  function trainerLevel(lv, name) {
    check(isInt(lv), 'level must be a whole number');
    return clamp(lv + difficulty(name).lv, 2, D.WORLD.maxLevel);
  }

  /* ---------- encounters ---------- */
  function pickIndex(weights, rng) {
    check(Array.isArray(weights) && weights.length > 0, 'weights must be a non-empty list');
    let total = 0;
    for (let i = 0; i < weights.length; i++) {
      check(weights[i] >= 0, 'weights cannot be negative');
      total += weights[i];
    }
    let x = rng() * total;
    for (let i = 0; i < weights.length; i++) {
      x -= weights[i];
      if (x < 0) return i;
    }
    return weights.length - 1;
  }

  /** The rows of an encounter table that can appear now. key is 'map/tile'. flags: the story flags set so far. */
  function zoneRows(key, phaseId, flags) {
    const table = D.ENCOUNTERS[key];
    if (!table) return [];
    return table.filter((row) => (!row[4] || row[4].includes(phaseId)) && (!row[5] || (flags && flags.has(row[5]))));
  }

  /** Which creature appears, or null if this tile has no wild creatures right now. */
  function pickEncounter(key, phaseId, flags, rng) {
    checkRng(rng);
    check(D.PHASE_IDS.includes(phaseId), 'unknown phase ' + phaseId);
    const rows = zoneRows(key, phaseId, flags);
    if (!rows.length) return null;
    const row = rows[pickIndex(rows.map((r) => r[1]), rng)];
    const lv = row[2] + Math.floor(rng() * (row[3] - row[2] + 1));
    return { id: row[0], lv };
  }

  /** Should stepping onto this tile start a battle? */
  function encounterCheck(key, grace, rng) {
    checkRng(rng);
    if (!D.ENCOUNTERS[key] || grace > 0) return false;
    const rate = D.ENCOUNTER_RATE[key] || D.ENCOUNTER_RATE.default;
    return rng() < rate;
  }

  return {
    MAX_STAGE, MAX_MOVES, ENCOUNTER_CHANCE,
    clamp, makeRng, species, stat, maxHp, xpNeed, movesAt, makeMon, WILD_POWER,
    stageMul, damage, hurt, heal, raiseStage, lowerStage, takeMove, cleanBonus, catchChance, rollCatch, runChance, playerFirst, foeChoice,
    xpGain, addXp, evoReady, evolve, shareXp, DIFFICULTY, difficulty, trainerLevel, pickIndex, zoneRows, pickEncounter, encounterCheck,
  };
}));

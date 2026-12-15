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
  const MAX_MOVES = 6; // a form's four moves, one grafted by a merge and one from gear
  const CRIT_CHANCE = 0.06;
  /* A creature using a move of its own type hits a little harder. */
  const STAB = 1.15;
  /* Every creature fights at the same footing: there are no levels. This is the fixed level the stat and
     damage formulas use, so a form's numbers only change with its form, its gear and (for bosses) its boost. */
  const L = 20;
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
    check(m.gear === null || m.gear === undefined || D.GEAR[m.gear] !== undefined, 'creature wears unknown gear');
    check(m.boost === undefined || inRange(m.boost, 0.5, 2), 'creature boost out of range');
    check(m.mix === undefined || m.mix === null || D.MIXES[m.mix] !== undefined, 'creature carries unknown traits');
  }

  /** A creature's name as the player sees it: "Mossy Cindrel" once a Mossling has merged into it. */
  function nameOf(m) {
    const n = species(m.id).name;
    return m.mix && D.MIXES[m.mix] ? D.MIXES[m.mix].word + ' ' + n : n;
  }

  /* ---------- stats and creatures ---------- */
  /** The share a creature's gear adds to a stat (0 with no gear). */
  function gearBonus(m, key) {
    const g = m.gear ? D.GEAR[m.gear] : null;
    return g && g[key] ? g[key] : 0;
  }

  function stat(m, key) {
    checkMon(m);
    check(['hp', 'atk', 'def', 'spd'].includes(key), 'unknown stat ' + key);
    const b = species(m.id)[key];
    const raw = key === 'hp' ? Math.floor(b * 2 * L / 50) + L + 2 : Math.floor(b * 2 * L / 50) + 5;
    return Math.floor(raw * (m.boost || 1) * (1 + gearBonus(m, key)));
  }

  function maxHp(m) {
    return stat(m, 'hp');
  }

  /** A new creature at full health. opts.boost: a boss's stat multiplier. opts.gear: gear it wears. */
  function makeMon(id, uid, opts) {
    const sp = species(id);
    check(typeof uid === 'string' && uid.length > 0, 'new creature needs a uid');
    const o = opts || {};
    const m = { id, uid, hp: 1, moves: sp.moves.slice(0, 4), graft: null, gear: o.gear || null, mix: null };
    if (o.boost) m.boost = o.boost;
    checkMon(m);
    m.hp = maxHp(m);
    return m;
  }

  /** Every move a creature can use in battle: its form's four, a grafted move, and its gear's move. */
  function battleMoves(m) {
    checkMon(m);
    const out = m.moves.slice(0, 4);
    const extra = [m.graft, m.gear && D.GEAR[m.gear].move];
    for (let i = 0; i < extra.length; i++) {
      if (extra[i] && !out.includes(extra[i])) out.push(extra[i]);
    }
    return out;
  }

  /**
   * Health back after a battle the team won: a rest for everyone standing, more with a Reed splint, and anyone
   * knocked out comes round a little. Runs are long, so wins have to undo most of what an even fight costs.
   */
  const REST_SHARE = 0.3;
  const WAKE_SHARE = 0.15;
  function restShare(m) {
    return REST_SHARE + gearBonus(m, 'mend');
  }

  /* ---------- merging ---------- */
  /** A creature's strongest hit of its own type (what a merge passes on), or null. */
  function signatureMove(id) {
    const sp = species(id);
    let best = null;
    for (let i = 0; i < sp.moves.length; i++) {
      const mv = D.MOVES[sp.moves[i]];
      if (mv.kind !== 'hit' || mv.type !== sp.type) continue;
      if (best === null || mv.power > D.MOVES[best].power) best = sp.moves[i];
    }
    return best;
  }

  /**
   * What merging donor into base would do, without doing it. Returns { kind, into, move?, mix? } or { kind: 'no', why }.
   * Same kind: base grows into its next form. A different kind: base still grows if it can, takes the donor's
   * own-type hit if that is new to it, and carries the donor's traits (mix). The legends never merge.
   */
  function mergeResult(base, donor) {
    checkMon(base); checkMon(donor);
    check(base.uid !== donor.uid, 'a creature cannot merge with itself');
    const a = species(base.id), b = species(donor.id);
    if (a.rank === 'legend' || b.rank === 'legend') return { kind: 'no', why: 'legend' };
    if (a.kind === b.kind) return a.evo ? { kind: 'grow', into: a.evo } : { kind: 'no', why: 'last form' };
    const into = a.evo || base.id, sig = signatureMove(donor.id);
    const fresh = sig && !species(into).moves.slice(0, 4).includes(sig) && base.graft !== sig;
    if (!a.evo && !fresh && base.mix === b.kind) return { kind: 'no', why: 'nothing new' };
    return { kind: 'mix', into, move: fresh ? sig : null, mix: b.kind };
  }

  /** Merge donor into base. base is changed and fully healed; the caller removes donor. Returns the result. */
  function merge(base, donor) {
    const r = mergeResult(base, donor);
    check(r.kind !== 'no', 'these two cannot merge');
    if (r.into !== base.id) {
      base.id = r.into;
      base.moves = species(r.into).moves.slice(0, 4);
    }
    if (r.kind === 'mix') {
      base.mix = r.mix;
      if (r.move) base.graft = r.move;
    }
    if (base.graft && base.moves.includes(base.graft)) base.graft = null;
    base.hp = maxHp(base);
    return r;
  }

  /* ---------- battle maths ---------- */
  /** A stat stage as a multiplier: up a stage is half as much again, down a stage takes a third off. Never zero. */
  function stageMul(s) {
    check(inRange(s, -MAX_STAGE, MAX_STAGE), 'stat stage out of range');
    return s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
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
    const base = ((2 * L / 5 + 2) * mv.power * A / Df) / 40 + 2;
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
    const moves = battleMoves(wild);
    const healMove = moves.find((id) => D.MOVES[id].kind === 'heal');
    if (low && healMove && rng() < 0.45) return healMove;
    const st = stages || { atk: 0, def: 0 };
    const buffs = moves.filter((id) => (D.MOVES[id].kind === 'buff' && st[D.MOVES[id].stat] < MAX_STAGE) || D.MOVES[id].kind === 'weaken');
    if (buffs.length && rng() < 0.15) return buffs[Math.floor(rng() * buffs.length)];
    const hits = moves.filter((id) => D.MOVES[id].kind === 'hit');
    if (!hits.length) return moves[0];
    const weights = hits.map((id) => D.MOVES[id].power * D.effectiveness(D.MOVES[id].type, targetType));
    if (best && rng() < best) {
      let top = 0;
      for (let i = 1; i < weights.length; i++) if (weights[i] > weights[top]) top = i;
      return hits[top];
    }
    return hits[pickIndex(weights, rng)];
  }

  /* ---------- difficulty ---------- */
  /* wild: how hard wild creatures hit, next to yours (they fight on instinct, not training).
     power: how hard a trainer's or a boss's creatures hit. best: chance a trainer or boss picks its strongest move. */
  const DIFFICULTY = {
    easy: { wild: 0.55, power: 0.7, best: 0 },
    normal: { wild: 0.6, power: 0.85, best: 0.35 },
    hard: { wild: 0.8, power: 1, best: 0.8 },
  };
  function difficulty(name) {
    return DIFFICULTY[name] || DIFFICULTY.normal;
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
    return table.filter((row) => (!row[2] || row[2].includes(phaseId)) && (!row[3] || (flags && flags.has(row[3]))));
  }

  /** Which species appears, or null if this tile has no wild creatures right now. */
  function pickEncounter(key, phaseId, flags, rng) {
    checkRng(rng);
    check(D.PHASE_IDS.includes(phaseId), 'unknown phase ' + phaseId);
    const rows = zoneRows(key, phaseId, flags);
    if (!rows.length) return null;
    return rows[pickIndex(rows.map((r) => r[1]), rng)][0];
  }

  /** Should stepping onto this tile start a battle? */
  function encounterCheck(key, grace, rng) {
    checkRng(rng);
    if (!D.ENCOUNTERS[key] || grace > 0) return false;
    const rate = D.ENCOUNTER_RATE[key] || D.ENCOUNTER_RATE.default;
    return rng() < rate;
  }

  return {
    MAX_STAGE, MAX_MOVES, ENCOUNTER_CHANCE, L, REST_SHARE, WAKE_SHARE,
    clamp, makeRng, species, stat, maxHp, makeMon, battleMoves, gearBonus, restShare, signatureMove, mergeResult, merge, nameOf,
    stageMul, damage, hurt, heal, raiseStage, lowerStage, catchChance, rollCatch, runChance, playerFirst, foeChoice,
    DIFFICULTY, difficulty, pickIndex, zoneRows, pickEncounter, encounterCheck,
  };
}));

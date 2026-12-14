/* Wildkin: the save format. Turns the game state into plain JSON and back, checks
   everything it loads, upgrades old saves, and refuses saves it cannot trust. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./check.js'), require('./data.js'), require('./rules.js'), require('./world.js'), require('./stats.js'), require('./journal.js'));
    return;
  }
  root.WK = root.WK || {};
  root.WK.SaveFormat = factory(root.WK.Check, root.WK.Data, root.WK.Rules, root.WK.World, root.WK.Stats, root.WK.Journal);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check, D, Rules, World, Stats, Journal) {
  'use strict';
  const { check, isInt, inRange, isObject } = Check;
  const VERSION = 2;
  const MAX_STASH = 500;
  const MAX_FLAGS = 200;

  /** A brand new game state, before the starter is chosen. */
  function freshState() {
    return {
      party: [], stash: [], seen: new Set(), caught: new Set(), flags: new Set(), caches: new Set(), lore: new Set(),
      jars: 0, x: D.WORLD.start.x, y: D.WORLD.start.y, dir: D.WORLD.start.dir,
      gateOpen: false, won: false, steps: 0, battles: 0, clock: D.WORLD.startClock, day: 1, savedAt: 0,
      stats: Stats.fresh(),
    };
  }

  /** Game state -> plain object ready for JSON. */
  function serialize(state) {
    check(isObject(state) && Array.isArray(state.party), 'serialize needs a game state');
    const mon = (m) => ({ id: m.id, lv: m.lv, xp: m.xp, hp: m.hp, moves: m.moves.slice(), uid: m.uid });
    return {
      v: VERSION, party: state.party.map(mon), stash: state.stash.map(mon),
      seen: [...state.seen], caught: [...state.caught], flags: [...state.flags], caches: [...state.caches], lore: [...state.lore],
      jars: state.jars, x: state.x, y: state.y, dir: state.dir, gateOpen: state.gateOpen, won: state.won,
      steps: state.steps, battles: state.battles, clock: state.clock, day: state.day, savedAt: state.savedAt,
      stats: Stats.serialize(state.stats),
    };
  }

  /** Version 1 saves came from the first, story-free build. Keep the creatures, start the story. */
  function migrate(raw) {
    check(isObject(raw), 'migrate needs an object');
    if (raw.v === 1) {
      const up = Object.assign({}, raw, { v: 2, flags: [], clock: D.WORLD.startClock, day: 1 });
      up.x = D.WORLD.start.x; up.y = D.WORLD.start.y; up.dir = D.WORLD.start.dir; // the map changed
      return up;
    }
    return raw;
  }

  function num(v, lo, hi, fallback) {
    return inRange(v, lo, hi) ? v : fallback;
  }

  /** One saved creature -> a clean creature, or null when it cannot be trusted. */
  function loadMon(m, uidFallback) {
    if (!isObject(m) || !D.SPECIES_BY_ID[m.id]) return null;
    if (!inRange(m.lv, 1, D.WORLD.maxLevel)) return null;
    const lv = Math.floor(m.lv);
    const moves = (Array.isArray(m.moves) ? m.moves : []).filter((k) => D.MOVES[k]).slice(0, Rules.MAX_MOVES);
    const out = {
      id: m.id, lv, xp: Math.floor(num(m.xp, 0, Rules.xpNeed(lv), 0)),
      moves: moves.length ? moves : Rules.movesAt(m.id, lv),
      uid: typeof m.uid === 'string' && m.uid ? m.uid.slice(0, 40) : uidFallback, hp: 0,
    };
    out.hp = Math.round(num(m.hp, 0, Rules.maxHp(out), Rules.maxHp(out)));
    return out;
  }

  function loadMons(list, prefix, limit) {
    if (!Array.isArray(list)) return null;
    const out = [];
    for (let i = 0; i < list.length && out.length < limit; i++) {
      const m = loadMon(list[i], prefix + i);
      if (m) out.push(m);
    }
    return out;
  }

  function idSet(list, valid, limit) {
    const out = new Set();
    if (!Array.isArray(list)) return out;
    for (let i = 0; i < list.length && out.size < limit; i++) if (typeof list[i] === 'string' && valid(list[i])) out.add(list[i]);
    return out;
  }

  /** Every creature you own counts as seen and caught, and at least one must be able to fight. */
  function repair(state, map) {
    const owned = state.party.concat(state.stash);
    for (let i = 0; i < owned.length; i++) { state.seen.add(owned[i].id); state.caught.add(owned[i].id); }
    if (state.party.every((m) => m.hp <= 0)) state.party[0].hp = 1;
    if (!World.walkable(map, state.x, state.y, state)) {
      state.x = D.WORLD.start.x; state.y = D.WORLD.start.y; state.dir = D.WORLD.start.dir;
    }
  }

  function loadScalars(state, s) {
    state.jars = Math.floor(num(s.jars, 0, 999, 0));
    state.x = Math.floor(num(s.x, 0, D.MAP_W - 1, D.WORLD.start.x));
    state.y = Math.floor(num(s.y, 0, D.MAP_H - 1, D.WORLD.start.y));
    state.dir = isInt(s.dir) && s.dir >= 0 && s.dir <= 3 ? s.dir : D.WORLD.start.dir;
    state.gateOpen = s.gateOpen === true;
    state.won = s.won === true;
    state.steps = Math.floor(num(s.steps, 0, 1e9, 0));
    state.battles = Math.floor(num(s.battles, 0, 1e9, 0));
    state.clock = num(s.clock, 0, D.DAY_MINUTES - 1, D.WORLD.startClock);
    state.day = Math.floor(num(s.day, 1, 1e6, 1));
    state.savedAt = num(s.savedAt, 0, 8.64e15, 0);
    state.stats = Stats.load(s.stats);
  }

  /**
   * Plain object -> game state. Returns { ok: true, state } or { ok: false, reason }.
   * Damaged details are repaired; saves with no usable team, or from a newer
   * version of the game, are refused so they never overwrite good progress.
   */
  function load(raw, map) {
    if (!isObject(raw)) return { ok: false, reason: 'not a save' };
    if (!isInt(raw.v) || raw.v < 1) return { ok: false, reason: 'no version' };
    if (raw.v > VERSION) return { ok: false, reason: 'made by a newer version of the game' };
    const s = migrate(raw);
    const state = freshState();
    state.party = loadMons(s.party, 'p', D.WORLD.maxParty);
    state.stash = loadMons(s.stash || [], 's', MAX_STASH);
    if (!state.party || !state.party.length) return { ok: false, reason: 'no creatures in the team' };
    if (!state.stash) state.stash = [];
    const isSpecies = (k) => D.SPECIES_BY_ID[k] !== undefined;
    state.seen = idSet(s.seen, isSpecies, D.SPECIES.length);
    state.caught = idSet(s.caught, isSpecies, D.SPECIES.length);
    state.flags = idSet(s.flags, (k) => k.length <= 40, MAX_FLAGS);
    state.caches = idSet(s.caches, (k) => D.CACHES.some((c) => c.id === k), D.CACHES.length);
    state.lore = idSet(s.lore, (k) => Journal.LORE_BY_ID[k] !== undefined, Journal.LORE.length);
    loadScalars(state, s);
    repair(state, map);
    return { ok: true, state };
  }

  /** Text -> game state, for saves read from storage. Never throws. */
  function parse(text, map) {
    if (typeof text !== 'string' || text.length === 0 || text.length > 2e6) return { ok: false, reason: 'empty or too large' };
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { ok: false, reason: 'not valid JSON' }; }
    return load(raw, map);
  }

  return { VERSION, freshState, serialize, migrate, loadMon, load, parse };
}));

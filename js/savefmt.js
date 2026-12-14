/* Wildkin: the save format. Turns the game state into plain JSON and back, checks
   everything it loads, and refuses saves it cannot trust (including saves from the
   first, single-map version of the game, which the title screen explains). */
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
  const VERSION = 4;
  /* Version 3 saves still load: only the brook starter changed, from a made-up water blob to a newt. */
  const RENAMED = { puddlop: 'frillet' };
  const DIFFICULTIES = ['easy', 'normal', 'hard'];
  const MAX_STASH = 500;
  const MAX_FLAGS = 200;
  const MAX_CLEARED = 400;
  const BAG_MAX = 999;
  const COIN_MAX = 999999;

  /** A brand new game state, before the starter is chosen. */
  function freshState() {
    const W = D.WORLD;
    return {
      party: [], stash: [], seen: new Set(), caught: new Set(), flags: new Set(), caches: new Set(), lore: new Set(),
      beaten: new Set(), cleared: new Set(), boulders: {},
      bag: { jar: 0, bun: W.startBuns, broth: 0 }, coins: W.startCoins,
      map: W.startMap, x: W.start.x, y: W.start.y, dir: W.start.dir, rest: Object.assign({}, W.rest),
      won: false, steps: 0, battles: 0, clock: W.startClock, day: 1, savedAt: 0,
      stats: Stats.fresh(), settings: { difficulty: 'normal' },
    };
  }

  /** Game state -> plain object ready for JSON. */
  function serialize(state) {
    check(isObject(state) && Array.isArray(state.party), 'serialize needs a game state');
    const mon = (m) => ({ id: m.id, lv: m.lv, xp: m.xp, hp: m.hp, moves: m.moves.slice(), uid: m.uid });
    return {
      v: VERSION, party: state.party.map(mon), stash: state.stash.map(mon),
      seen: [...state.seen], caught: [...state.caught], flags: [...state.flags], caches: [...state.caches], lore: [...state.lore],
      beaten: [...state.beaten], cleared: [...state.cleared], boulders: JSON.parse(JSON.stringify(state.boulders || {})),
      bag: Object.assign({}, state.bag), coins: state.coins,
      map: state.map, x: state.x, y: state.y, dir: state.dir, rest: Object.assign({}, state.rest), won: state.won,
      steps: state.steps, battles: state.battles, clock: state.clock, day: state.day, savedAt: state.savedAt,
      stats: Stats.serialize(state.stats), settings: { difficulty: state.settings.difficulty },
    };
  }

  /** Saves from version 1 and 2 belong to the old, single-map game. They cannot be carried over. */
  function isOld(raw) {
    return isObject(raw) && isInt(raw.v) && raw.v >= 1 && raw.v < 3;
  }

  /** A species id from any loadable version, under its current name. */
  function renamed(id) {
    return typeof id === 'string' && RENAMED[id] ? RENAMED[id] : id;
  }

  function num(v, lo, hi, fallback) {
    return inRange(v, lo, hi) ? v : fallback;
  }

  /** One saved creature -> a clean creature, or null when it cannot be trusted. */
  function loadMon(m, uidFallback) {
    if (!isObject(m)) return null;
    const id = renamed(m.id);
    if (!D.SPECIES_BY_ID[id] || !inRange(m.lv, 1, D.WORLD.maxLevel)) return null;
    const lv = Math.floor(m.lv);
    const moves = (Array.isArray(m.moves) ? m.moves : []).filter((k) => D.MOVES[k]).slice(0, Rules.MAX_MOVES);
    const out = {
      id, lv, xp: Math.floor(num(m.xp, 0, Rules.xpNeed(lv), 0)),
      moves: moves.length ? moves : Rules.movesAt(id, lv),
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
    for (let i = 0; i < list.length && out.size < limit; i++) {
      const k = renamed(list[i]);
      if (typeof k === 'string' && valid(k)) out.add(k);
    }
    return out;
  }

  /** A place [map, x, y, dir] that exists, or null. */
  function place(world, p) {
    if (!isObject(p) || typeof p.map !== 'string' || !world[p.map]) return null;
    const m = world[p.map];
    if (!isInt(p.x) || !isInt(p.y) || p.x < 0 || p.y < 0 || p.x >= m.w || p.y >= m.h) return null;
    return { map: p.map, x: p.x, y: p.y, dir: isInt(p.dir) && p.dir >= 0 && p.dir <= 3 ? p.dir : 0 };
  }

  /** Saved boulder positions: only maps that have boulders, only lists of the right length. */
  function loadBoulders(world, raw) {
    const out = {};
    if (!isObject(raw)) return out;
    const ids = Object.keys(raw);
    for (let i = 0; i < ids.length && i < 30; i++) {
      const m = world[ids[i]], list = raw[ids[i]];
      if (!m || !Array.isArray(list) || list.length !== m.boulders.length) continue;
      const ok = list.every((b) => b === null || (Array.isArray(b) && isInt(b[0]) && isInt(b[1]) && b[0] >= 0 && b[1] >= 0 && b[0] < m.w && b[1] < m.h));
      if (ok) out[ids[i]] = list.map((b) => (b ? [b[0], b[1]] : null));
    }
    return out;
  }

  /** Every creature you own counts as seen and caught, at least one can fight, and Ren stands somewhere he can. */
  function repair(state, world) {
    const owned = state.party.concat(state.stash);
    for (let i = 0; i < owned.length; i++) { state.seen.add(owned[i].id); state.caught.add(owned[i].id); }
    if (state.party.every((m) => m.hp <= 0)) state.party[0].hp = 1;
    if (!World.walkable(world, state, state.map, state.x, state.y)) {
      state.map = state.rest.map; state.x = state.rest.x; state.y = state.rest.y; state.dir = state.rest.dir;
    }
  }

  function loadScalars(state, s, world) {
    const here = place(world, { map: s.map, x: s.x, y: s.y, dir: s.dir });
    if (here) { state.map = here.map; state.x = here.x; state.y = here.y; state.dir = here.dir; }
    state.rest = place(world, s.rest) || Object.assign({}, D.WORLD.rest);
    const bag = isObject(s.bag) ? s.bag : {};
    state.bag = { jar: Math.floor(num(bag.jar, 0, BAG_MAX, 0)), bun: Math.floor(num(bag.bun, 0, BAG_MAX, 0)), broth: Math.floor(num(bag.broth, 0, BAG_MAX, 0)) };
    state.coins = Math.floor(num(s.coins, 0, COIN_MAX, 0));
    state.won = s.won === true;
    state.steps = Math.floor(num(s.steps, 0, 1e9, 0));
    state.battles = Math.floor(num(s.battles, 0, 1e9, 0));
    state.clock = num(s.clock, 0, D.DAY_MINUTES - 1, D.WORLD.startClock);
    state.day = Math.floor(num(s.day, 1, 1e6, 1));
    state.savedAt = num(s.savedAt, 0, 8.64e15, 0);
    state.stats = Stats.load(s.stats);
    const set = isObject(s.settings) ? s.settings : {};
    state.settings = { difficulty: DIFFICULTIES.includes(set.difficulty) ? set.difficulty : 'normal' };
  }

  /**
   * Plain object -> game state. Returns { ok: true, state } or { ok: false, reason, old }.
   * Damaged details are repaired; saves with no usable team, from the old game, or from
   * a newer version are refused so they never overwrite good progress.
   */
  function load(raw, world) {
    check(isObject(world), 'load needs the world');
    if (!isObject(raw)) return { ok: false, reason: 'not a save' };
    if (!isInt(raw.v) || raw.v < 1) return { ok: false, reason: 'no version' };
    if (isOld(raw)) return { ok: false, reason: 'from the first version of the game', old: true };
    if (raw.v > VERSION) return { ok: false, reason: 'made by a newer version of the game' };
    const s = raw;
    const state = freshState();
    state.party = loadMons(s.party, 'p', D.WORLD.maxParty);
    state.stash = loadMons(s.stash || [], 's', MAX_STASH);
    if (!state.party || !state.party.length) return { ok: false, reason: 'no creatures in the team' };
    if (!state.stash) state.stash = [];
    const isSpecies = (k) => D.SPECIES_BY_ID[k] !== undefined;
    state.seen = idSet(s.seen, isSpecies, D.SPECIES.length);
    state.caught = idSet(s.caught, isSpecies, D.SPECIES.length);
    state.flags = idSet(s.flags, (k) => k.length <= 40, MAX_FLAGS);
    state.caches = idSet(s.caches, (k) => Journal.CACHES_BY_ID[k] !== undefined, Journal.CACHES.length);
    state.lore = idSet(s.lore, (k) => Journal.LORE_BY_ID[k] !== undefined, Journal.LORE.length);
    state.beaten = idSet(s.beaten, (k) => k.length <= 20, 60);
    state.cleared = idSet(s.cleared, (k) => /^[a-z]+:\d+,\d+$/.test(k) && world[k.split(':')[0]] !== undefined, MAX_CLEARED);
    state.boulders = loadBoulders(world, s.boulders);
    loadScalars(state, s, world);
    repair(state, world);
    return { ok: true, state };
  }

  /** Text -> game state, for saves read from storage. Never throws. */
  function parse(text, world) {
    if (typeof text !== 'string' || text.length === 0 || text.length > 2e6) return { ok: false, reason: 'empty or too large' };
    let raw;
    try { raw = JSON.parse(text); } catch (e) { return { ok: false, reason: 'not valid JSON' }; }
    return load(raw, world);
  }

  return { VERSION, DIFFICULTIES, freshState, serialize, isOld, loadMon, load, parse };
}));

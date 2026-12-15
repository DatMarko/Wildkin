/* Wildkin: the save format. Turns the game state into plain JSON and back, checks
   everything it loads, and refuses saves it cannot trust (including saves from the
   first, single-map version of the game, which the title screen explains). Saves from
   the levelling versions (3 and 4) carry over into the run game: see migrate(). */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./check.js'), require('./data.js'), require('./rules.js'), require('./world.js'), require('./stats.js'),
      require('./journal.js'), require('./runs.js'));
    return;
  }
  root.WK = root.WK || {};
  root.WK.SaveFormat = factory(root.WK.Check, root.WK.Data, root.WK.Rules, root.WK.World, root.WK.Stats, root.WK.Journal, root.WK.Runs);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check, D, Rules, World, Stats, Journal, Runs) {
  'use strict';
  const { check, isInt, inRange, isObject } = Check;
  const VERSION = 5;
  /* Version 3 saves still load: only the brook starter changed, from a made-up water blob to a newt. */
  const RENAMED = { puddlop: 'frillet' };
  const DIFFICULTIES = ['easy', 'normal', 'hard'];
  const MAX_KNOWN = Runs.MAX_KNOWN;
  const MAX_PACK = 40;
  /* A levelling save's story flags -> the camps Ren would have walked past to get there. */
  const CAMP_FLAGS = { gotBreezel: ['meadow'], gotElderbark: ['grove', 'warden'], gotReedfin: ['millbrook'], gotCairnox: ['office'],
    teo3: ['lakeshore', 'boathouse'], gotSolune: ['lakeshore', 'boathouse'] };
  const MAX_FLAGS = 200;
  const MAX_CLEARED = 400;
  const BAG_MAX = 999;
  const COIN_MAX = 999999;

  /** A brand new game state, before the starter is chosen. */
  function freshState() {
    const W = D.WORLD;
    return {
      party: [], partner: null, kit: null, run: null, recipes: new Set(), duds: new Set(), merges: new Set(), camps: new Set(),
      seen: new Set(), caught: new Set(), flags: new Set(), caches: new Set(), lore: new Set(),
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
    const mon = (m) => ({ id: m.id, hp: m.hp, moves: m.moves.slice(), graft: m.graft || null, gear: m.gear || null, mix: m.mix || null, uid: m.uid });
    const r = state.run;
    return {
      v: VERSION, party: state.party.map(mon), partner: state.partner, kit: state.kit,
      run: r ? { mats: Object.assign({}, r.mats), gear: r.gear.slice(), kits: r.kits.slice(), from: r.from,
        wins: r.wins, caught: r.caught, made: r.made, merged: r.merged } : null,
      recipes: [...state.recipes], duds: [...state.duds], merges: [...state.merges], camps: [...state.camps],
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

  /** One saved creature -> a clean creature, or null when it cannot be trusted. Levels from old saves are dropped. */
  function loadMon(m, uidFallback) {
    if (!isObject(m)) return null;
    const id = renamed(m.id);
    if (!D.SPECIES_BY_ID[id]) return null;
    const graft = typeof m.graft === 'string' && D.MOVES[m.graft] && D.MOVES[m.graft].kind === 'hit' ? m.graft : null;
    const gear = typeof m.gear === 'string' && D.GEAR[m.gear] ? m.gear : null;
    const out = Rules.makeMon(id, typeof m.uid === 'string' && m.uid ? m.uid.slice(0, 40) : uidFallback, { gear });
    out.graft = graft;
    out.mix = typeof m.mix === 'string' && D.MIXES[m.mix] && m.mix !== D.SPECIES_BY_ID[id].kind ? m.mix : null;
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

  /** A saved run, checked: counts in range, only real gear and camps. Null when there was none or it is broken. */
  function loadRun(raw) {
    if (!isObject(raw) || !isObject(raw.mats) || !Array.isArray(raw.gear) || !Array.isArray(raw.kits)) return null;
    const r = { mats: Runs.emptyMats(), gear: [], kits: [], from: typeof raw.from === 'string' ? raw.from.slice(0, 20) : 'home',
      wins: 0, caught: 0, made: 0, merged: 0 };
    for (let i = 0; i < D.MAT_TYPES.length; i++) r.mats[D.MAT_TYPES[i]] = Math.floor(num(raw.mats[D.MAT_TYPES[i]], 0, 99, 0));
    for (let i = 0; i < raw.gear.length && r.gear.length < MAX_PACK; i++) if (D.GEAR[raw.gear[i]]) r.gear.push(raw.gear[i]);
    for (let i = 0; i < raw.kits.length && i < D.CAMPS.length; i++) if (D.CAMPS_BY_ID[raw.kits[i]]) r.kits.push(raw.kits[i]);
    const keys = ['wins', 'caught', 'made', 'merged'];
    for (let i = 0; i < keys.length; i++) r[keys[i]] = Math.floor(num(raw[keys[i]], 0, 1e6, 0));
    return r;
  }

  /** The partner from a save, or the first form in the pen when it is missing or not in the pen. */
  function pickPartner(state, want) {
    const pen = Runs.penKinds(state.caught);
    if (typeof want === 'string' && pen.includes(want)) return want;
    return pen.length ? pen[0] : null;
  }

  /**
   * A levelling save (version 3 or 4) -> the run game. Log, notes, flags, bag, coins and stats stay. The old team
   * goes back to the wild: the starter is the partner, and Ren starts at home with no run going.
   */
  function migrate(state, s) {
    const owned = loadMons(s.party, 'p', D.WORLD.maxParty) || [];
    for (let i = 0; i < owned.length; i++) { state.seen.add(owned[i].id); state.caught.add(owned[i].id); }
    let starter = null;
    state.flags.forEach((k) => { if (k.indexOf('starter:') === 0) starter = renamed(k.slice(8)); });
    state.partner = pickPartner(state, starter);
    Object.keys(CAMP_FLAGS).forEach((f) => { if (state.flags.has(f)) CAMP_FLAGS[f].forEach((c) => state.camps.add(c)); });
    state.run = null;
    state.migrated = true;
  }

  /** Every creature you own counts as seen and caught, at least one can fight, and Ren stands somewhere he can. */
  function repair(state, world) {
    for (let i = 0; i < state.party.length; i++) { state.seen.add(state.party[i].id); state.caught.add(state.party[i].id); }
    if (!state.run || !state.party.length) {
      state.run = null;
      const lead = state.party[0];
      if (state.partner) Runs.homeTeam(state, lead && lead.id === state.partner ? lead.uid : 'p0');
    }
    if (state.party.every((m) => m.hp <= 0)) state.party[0].hp = 1;
    const home = D.WORLD.home;
    if (!state.run && !Runs.isHome(state.map)) { state.map = home.map; state.x = home.x; state.y = home.y; state.dir = home.dir; }
    if (state.run && !Runs.isHome(state.rest.map)) state.rest = Object.assign({}, home);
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

  /** The run game's own parts of a version 5 save. */
  function loadRunState(state, s, party) {
    state.recipes = idSet(s.recipes, (k) => D.GEAR[k] !== undefined, Object.keys(D.GEAR).length);
    state.duds = idSet(s.duds, (k) => /^[a-z]+\+[a-z]+$/.test(k), MAX_KNOWN);
    state.merges = idSet(s.merges, (k) => /^[a-z]+>[a-z]+$/.test(k), MAX_KNOWN);
    state.camps = idSet(s.camps, (k) => D.CAMPS_BY_ID[k] !== undefined, D.CAMPS.length);
    state.kit = typeof s.kit === 'string' && state.recipes.has(s.kit) ? s.kit : null;
    for (let i = 0; i < party.length; i++) state.caught.add(party[i].id);
    state.partner = pickPartner(state, s.partner);
    state.run = loadRun(s.run);
    state.party = party;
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
    const party = loadMons(s.party, 'p', D.WORLD.maxParty);
    if (!party || !party.length) return { ok: false, reason: 'no creatures in the team' };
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
    if (s.v < 5) migrate(state, s);
    else loadRunState(state, s, party);
    if (!state.partner) return { ok: false, reason: 'no partner in the pen' };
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

  return { VERSION, DIFFICULTIES, freshState, serialize, isOld, loadMon, migrate, load, parse };
}));

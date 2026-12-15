'use strict';
/* Saving: the save format survives a round trip, old and damaged saves are handled,
   and the account copy can never be overwritten by an older or offline device. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const World = require('../js/world.js');
const SaveFormat = require('../js/savefmt.js');
const Stats = require('../js/stats.js');
const createSaves = require('../js/save.js');
const Rules = require('../js/rules.js');
const Runs = require('../js/runs.js');
const { stateWith, onRun, kinds } = require('./helpers.js');

const world = World.makeWorld();

test('a game state survives save and load unchanged', () => {
  const s = stateWith(kinds(7), { clock: 19 * 60, day: 4, coins: 450, flags: new Set(['metVarga', 'teo1']) });
  s.bag = { jar: 13, bun: 2, broth: 1 };
  s.lore.add('protocol'); s.lore.add('fossil'); s.caches.add('groveCache');
  s.beaten.add('priya'); s.cleared.add('grove:36,20');
  s.map = 'town'; s.x = 21; s.y = 20; s.rest = { map: 'town', x: 19, y: 23, dir: 3 };
  s.boulders = { cave: [[13, 11], [16, 11]] };
  Stats.startSession(s.stats, '2026-12-14'); Stats.tick(s.stats, 'Old Quarry', 4); Stats.recordBattle(s.stats, 'caught');
  const text = JSON.stringify(SaveFormat.serialize(s));
  const r = SaveFormat.parse(text, world);
  assert.ok(r.ok, r.reason);
  assert.deepEqual(SaveFormat.serialize(r.state), JSON.parse(text));
  assert.ok(r.state.lore.has('fossil'));
  assert.equal(r.state.stats.battles.caught, 1);
  assert.equal(World.tileAt(world, r.state, 'cave', 13, 11), 'o', 'the boulder stays where it was pushed');
});

test('saves from a newer version are refused, so they never get overwritten', () => {
  const raw = SaveFormat.serialize(stateWith(['embit']));
  raw.v = SaveFormat.VERSION + 1;
  assert.deepEqual(SaveFormat.load(raw, world), { ok: false, reason: 'made by a newer version of the game' });
});

test('saves from the first version of the game are refused and marked old, so the title can explain', () => {
  for (const v of [1, 2]) {
    const raw = { v, party: [{ id: 'mossling', lv: 9, xp: 3, hp: 20, moves: ['leaf'], uid: 'a' }], caught: ['mossling'], jars: 4, x: 3, y: 3 };
    assert.ok(SaveFormat.isOld(raw));
    const r = SaveFormat.load(raw, world);
    assert.equal(r.ok, false);
    assert.equal(r.old, true);
  }
  assert.ok(!SaveFormat.isOld(SaveFormat.serialize(stateWith(['embit']))));
});

test('broken saves are refused, not half loaded', () => {
  const v = SaveFormat.VERSION;
  assert.equal(SaveFormat.parse('', world).ok, false);
  assert.equal(SaveFormat.parse('{nope', world).ok, false);
  assert.equal(SaveFormat.parse('null', world).ok, false);
  assert.equal(SaveFormat.parse(JSON.stringify({ party: [{ id: 'embit', lv: 5 }] }), world).ok, false);
  assert.equal(SaveFormat.parse(JSON.stringify({ v, party: [] }), world).ok, false);
  assert.equal(SaveFormat.parse(JSON.stringify({ v, party: [{ id: 'dragon', lv: 5 }] }), world).ok, false);
});

test('damaged details are repaired: bad numbers, unknown ids, an all-fainted team, a spot inside a wall', () => {
  const raw = SaveFormat.serialize(onRun(['embit', 'breezel']));
  raw.party[0].hp = 0; raw.party[1].hp = 0;
  raw.party[1].moves = ['gust', 'fireball'];
  raw.bag = { jar: -5, bun: 'lots' }; raw.coins = 1e12; raw.clock = 99999;
  raw.map = 'campus'; raw.x = 0; raw.y = 0;
  raw.caught = ['embit', 'unicorn'];
  raw.lore = ['protocol', 'made-up'];
  raw.caches = ['groveCache', 'treasure'];
  raw.cleared = ['grove:36,20', 'nowhere:1,1', 'drop table'];
  raw.boulders = { cave: [[1, 1]], nowhere: [[1, 1]] };
  raw.rest = { map: 'moon', x: 1, y: 1 };
  raw.stats = { totalSec: 'lots', stops: [{ day: 'yesterday' }] };
  const r = SaveFormat.load(raw, world);
  assert.ok(r.ok);
  const s = r.state;
  assert.ok(s.party.some((m) => m.hp > 0), 'someone can fight');
  assert.deepEqual(s.party[1].moves, D.SPECIES_BY_ID.breezel.moves, 'moves always come from the creature\'s own kit');
  assert.deepEqual(s.bag, { jar: 0, bun: 0, broth: 0 });
  assert.equal(s.coins, 0);
  assert.equal(s.clock, D.WORLD.startClock);
  assert.deepEqual(s.rest, D.WORLD.rest);
  assert.ok(World.walkable(world, s, s.map, s.x, s.y), 'moved out of the wall');
  assert.ok(!s.caught.has('unicorn') && s.caught.has('breezel'), 'owned creatures count as caught');
  assert.deepEqual([...s.lore], ['protocol']);
  assert.deepEqual([...s.caches], ['groveCache']);
  assert.deepEqual([...s.cleared], ['grove:36,20']);
  assert.deepEqual(s.boulders, {}, 'boulder lists of the wrong size are dropped');
  assert.equal(s.stats.totalSec, 0);
  assert.equal(s.stats.stops.length, 0);
});

test('a run in progress survives save and load: team, gear on it, materials, pack and camps', () => {
  const s = onRun(['embit', 'breezel', 'pebblit']);
  s.recipes.add('cinderband'); s.recipes.add('splint');
  s.run.mats.sun = 3; s.run.mats.stone = 1; s.run.gear = ['splint'];
  s.party[1].gear = 'cinderband'; s.party[2].hp = 4; s.party[0].mix = 'mossling';
  s.camps.add('meadow'); s.run.wins = 2;
  const r = SaveFormat.parse(JSON.stringify(SaveFormat.serialize(s)), world);
  assert.ok(r.ok, r.reason);
  assert.deepEqual(r.state.party.map((m) => m.id), ['embit', 'breezel', 'pebblit']);
  assert.equal(r.state.party[1].gear, 'cinderband');
  assert.deepEqual(r.state.party.map((m) => m.mix), ['mossling', null, null], 'a merged creature keeps the look it took on');
  assert.equal(r.state.party[2].hp, 4, 'hurt creatures stay hurt on a run');
  assert.equal(r.state.run.mats.sun, 3);
  assert.deepEqual(r.state.run.gear, ['splint']);
  assert.equal(r.state.run.wins, 2);
  assert.ok(r.state.camps.has('meadow'));
});

test('a damaged run is clamped: no negative or huge counts, no made-up gear or camps', () => {
  const raw = SaveFormat.serialize(onRun(['embit', 'breezel']));
  raw.run.mats = { sun: -4, stone: 1e9, moss: 'lots' };
  raw.run.gear = ['cinderband', 'laser', 'splint'];
  raw.run.kits = ['meadow', 'mars'];
  raw.run.wins = -3;
  raw.party[1].gear = 'jetpack';
  raw.party[0].mix = 'dragon';
  raw.party[1].mix = 'breezel'; // its own kind: no mix
  const r = SaveFormat.load(raw, world);
  assert.ok(r.ok, r.reason);
  const run = r.state.run;
  assert.equal(run.mats.sun, 0);
  assert.equal(run.mats.stone, 0, 'a count out of range is thrown away, not trusted');
  assert.equal(run.mats.moss, 0);
  assert.deepEqual(run.gear, ['cinderband', 'splint']);
  assert.deepEqual(run.kits, ['meadow']);
  assert.equal(run.wins, 0);
  assert.equal(r.state.party[1].gear, null);
  assert.deepEqual(r.state.party.map((m) => m.mix), [null, null], 'made-up or impossible traits are dropped');
});

test('a broken run is dropped, and Ren is home with his partner, rested', () => {
  const raw = SaveFormat.serialize(onRun(['embit', 'breezel']));
  raw.run = { mats: 'no' };
  raw.party[0].hp = 3;
  const r = SaveFormat.load(raw, world);
  assert.ok(r.ok, r.reason);
  assert.equal(r.state.run, null);
  assert.deepEqual(r.state.party.map((m) => m.id), ['embit']);
  assert.equal(r.state.party[0].hp, Rules.maxHp(r.state.party[0]));
});

test('a levelling save (version 3 or 4) carries over: log, notes, bag and story stay, the old team goes back to the wild', () => {
  for (const v of [3, 4]) {
    const raw = {
      v, party: [{ id: 'cindrel', lv: 18, xp: 40, hp: 30, moves: ['flick'], uid: 'a' }, { id: 'pebblit', lv: 12, hp: 20, moves: ['nudge'], uid: 'b' }],
      stash: [{ id: 'breezel', lv: 9, hp: 20, moves: ['gust'], uid: 'c' }],
      seen: ['embit', 'cindrel', 'pebblit', 'breezel', 'frillet'], caught: ['embit', 'cindrel', 'pebblit', 'breezel'],
      flags: ['hasStarter', 'starter:embit', 'teo1', 'gotBreezel'], lore: ['protocol'], bag: { jar: 3, bun: 2, broth: 1 },
      coins: 320, map: 'town', x: 21, y: 20, clock: 600, day: 3,
    };
    const r = SaveFormat.load(raw, world);
    assert.ok(r.ok, r.reason);
    const s = r.state;
    assert.equal(s.migrated, true);
    assert.equal(s.partner, 'embit', 'the starter becomes the partner');
    assert.equal(s.run, null, 'Ren starts at home');
    assert.deepEqual(s.party.map((m) => m.id), ['embit']);
    assert.ok(s.caught.has('cindrel') && s.caught.has('breezel'), 'the log keeps everything');
    assert.ok(s.flags.has('teo1') && s.lore.has('protocol'));
    assert.equal(s.coins, 320);
    assert.equal(s.bag.bun, 2);
    assert.ok(Runs.penKinds(s.caught).includes('pebblit'), 'what was caught is in the pen to pick from');
    assert.ok(s.party.every((m) => m.lv === undefined && m.xp === undefined), 'no levels come across');
  }
});

test('a fresh game starts in the dorm with nothing caught and the starting bag', () => {
  const s = SaveFormat.freshState();
  assert.equal(s.party.length, 0);
  assert.deepEqual([s.map, s.x, s.y], [D.WORLD.startMap, D.WORLD.start.x, D.WORLD.start.y]);
  assert.ok(World.walkable(world, s, s.map, s.x, s.y));
  assert.equal(s.coins, D.WORLD.startCoins);
  assert.equal(s.bag.bun, D.WORLD.startBuns);
});

/* ---------- the account save, with fake storage and a fake Claude account ---------- */
function fakeStorage() {
  const m = {};
  return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; }, m };
}
function fakeAccount(doc, opts = {}) {
  const writes = [];
  const ref = {
    async get() {
      if (opts.offline) return { exists: false, metadata: { fromCache: true } };
      return { exists: !!doc.value, data: () => doc.value, metadata: { fromCache: false } };
    },
    async set(v) { writes.push(v); doc.value = v; },
    onSnapshot() {},
  };
  return {
    writes,
    claude: { async use(k) { return k === 'db' ? { doc: () => ref } : { id: async () => 'u1' }; } },
  };
}
const saveOf = (savedAt, lv) => ({ v: SaveFormat.VERSION, savedAt, party: [{ id: 'embit', lv, xp: 0, hp: 10, moves: ['nudge'], uid: 'x' }] });
const flush = () => new Promise((r) => setImmediate(r));

test('with no account, saves go to this device only', async () => {
  const saves = createSaves({ storage: fakeStorage() });
  assert.equal(await saves.init(), null);
  assert.equal(saves.save(saveOf(0, 5)), 'device');
  assert.equal(saves.readLocal().party[0].lv, 5);
  assert.equal(saves.cloud, false);
});

test('a newer account save wins over an older one on this device', async () => {
  const storage = fakeStorage();
  storage.setItem('wildkin-save-v1', JSON.stringify(saveOf(100, 5)));
  const doc = { value: { json: JSON.stringify(saveOf(200, 9)), savedAt: 200, device: 'phone' } };
  const acct = fakeAccount(doc);
  const saves = createSaves({ storage, claude: acct.claude, now: () => 300 });
  const got = await saves.init();
  assert.equal(got.party[0].lv, 9);
  assert.equal(saves.readLocal().party[0].lv, 9, 'the device copy is updated too');
  assert.equal(acct.writes.length, 0, 'nothing older is pushed up');
});

test('newer progress on this device is pushed up to the account', async () => {
  const storage = fakeStorage();
  storage.setItem('wildkin-save-v1', JSON.stringify(saveOf(500, 12)));
  const doc = { value: { json: JSON.stringify(saveOf(200, 9)), savedAt: 200, device: 'phone' } };
  const acct = fakeAccount(doc);
  const saves = createSaves({ storage, claude: acct.claude, now: () => 600 });
  const got = await saves.init();
  await flush();
  assert.equal(got.party[0].lv, 12);
  assert.equal(acct.writes.length, 1);
  assert.equal(JSON.parse(acct.writes[0].json).party[0].lv, 12);
  assert.equal(saves.save(saveOf(0, 13)), 'account');
});

test('an offline device never writes to the account, even when it saves', async () => {
  const storage = fakeStorage();
  storage.setItem('wildkin-save-v1', JSON.stringify(saveOf(900, 3)));
  const doc = { value: { json: JSON.stringify(saveOf(200, 30)), savedAt: 200, device: 'pc' } };
  const acct = fakeAccount(doc, { offline: true });
  const saves = createSaves({ storage, claude: acct.claude, now: () => 1000 });
  await saves.init();
  assert.equal(saves.save(saveOf(0, 4)), 'device');
  await flush();
  assert.equal(acct.writes.length, 0);
  assert.equal(JSON.parse(doc.value.json).party[0].lv, 30, 'the account save is untouched');
});

test('save times always move forward, even if the clock goes backwards', async () => {
  const doc = { value: { json: JSON.stringify(saveOf(5000, 9)), savedAt: 5000, device: 'phone' } };
  const acct = fakeAccount(doc);
  const saves = createSaves({ storage: fakeStorage(), claude: acct.claude, now: () => 10 });
  await saves.init();
  const d = saveOf(0, 9);
  saves.save(d);
  assert.ok(d.savedAt > 5000);
});

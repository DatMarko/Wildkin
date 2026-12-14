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
const { stateWith, kinds } = require('./helpers.js');

const map = World.makeMap();

test('a game state survives save and load unchanged', () => {
  const s = stateWith(kinds(7), { gateOpen: true, jars: 13, clock: 19 * 60, day: 4, flags: new Set(['metIlse', 'julesTalk']) });
  s.lore.add('hearthstone'); s.lore.add('fossil'); s.caches.add('c1');
  Stats.startSession(s.stats, '2026-12-14'); Stats.tick(s.stats, 'Old Quarry', 4); Stats.recordBattle(s.stats, 'caught');
  const text = JSON.stringify(SaveFormat.serialize(s));
  const r = SaveFormat.parse(text, map);
  assert.ok(r.ok, r.reason);
  assert.deepEqual(SaveFormat.serialize(r.state), JSON.parse(text));
  assert.ok(r.state.lore.has('fossil'));
  assert.equal(r.state.stats.battles.caught, 1);
});

test('saves from a newer version are refused, so they never get overwritten', () => {
  const raw = SaveFormat.serialize(stateWith(['embit']));
  raw.v = SaveFormat.VERSION + 1;
  assert.deepEqual(SaveFormat.load(raw, map), { ok: false, reason: 'made by a newer version of the game' });
});

test('broken saves are refused, not half loaded', () => {
  assert.equal(SaveFormat.parse('', map).ok, false);
  assert.equal(SaveFormat.parse('{nope', map).ok, false);
  assert.equal(SaveFormat.parse('null', map).ok, false);
  assert.equal(SaveFormat.parse(JSON.stringify({ v: 2, party: [] }), map).ok, false);
  assert.equal(SaveFormat.parse(JSON.stringify({ v: 2, party: [{ id: 'dragon', lv: 5 }] }), map).ok, false);
});

test('damaged details are repaired: bad numbers, unknown ids, an all-fainted team, a spot inside a wall', () => {
  const raw = SaveFormat.serialize(stateWith(['embit', 'breezel']));
  raw.party[0].hp = 0; raw.party[1].hp = 0;
  raw.party[1].moves = ['gust', 'fireball'];
  raw.jars = -5; raw.clock = 99999; raw.x = 0; raw.y = 0;
  raw.caught = ['embit', 'unicorn'];
  raw.lore = ['hearthstone', 'made-up'];
  raw.stats = { totalSec: 'lots', stops: [{ day: 'yesterday' }] };
  const r = SaveFormat.load(raw, map);
  assert.ok(r.ok);
  const s = r.state;
  assert.ok(s.party.some((m) => m.hp > 0), 'someone can fight');
  assert.deepEqual(s.party[1].moves, ['gust']);
  assert.equal(s.jars, 0);
  assert.equal(s.clock, D.WORLD.startClock);
  assert.ok(World.walkable(map, s.x, s.y, s), 'moved out of the wall');
  assert.ok(!s.caught.has('unicorn') && s.caught.has('breezel'), 'owned creatures count as caught');
  assert.deepEqual([...s.lore], ['hearthstone']);
  assert.equal(s.stats.totalSec, 0);
  assert.equal(s.stats.stops.length, 0);
});

test('a version 1 save keeps its creatures and starts the story', () => {
  const raw = { v: 1, party: [{ id: 'mossling', lv: 9, xp: 3, hp: 20, moves: ['leaf'], uid: 'a' }], caught: ['mossling'], seen: ['mossling'], jars: 4, x: 3, y: 3 };
  const r = SaveFormat.load(raw, map);
  assert.ok(r.ok);
  assert.equal(r.state.party[0].lv, 9);
  assert.deepEqual([r.state.x, r.state.y], [D.WORLD.start.x, D.WORLD.start.y]);
  assert.equal(r.state.flags.size, 0);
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
const saveOf = (savedAt, lv) => ({ v: 2, savedAt, party: [{ id: 'embit', lv, xp: 0, hp: 10, moves: ['nudge'], uid: 'x' }] });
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

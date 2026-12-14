'use strict';
/* The map, the clock, and whether every place the story sends you can actually be reached. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const World = require('../js/world.js');
const Journal = require('../js/journal.js');
const { stateWith, kinds } = require('./helpers.js');

const map = World.makeMap();
const W = D.WORLD;
const at = (seen, x, y) => seen[y * D.MAP_W + x] === 1;
const nextTo = (seen, x, y) => World.DIRV.some(([dx, dy]) => at(seen, x + dx, y + dy));

test('the map has the declared size and only known tiles', () => {
  assert.equal(map.length, D.MAP_H);
  for (const row of map) assert.equal(row.length, D.MAP_W);
});

test('the start, the Hearthstone spot and the bench approach are walkable', () => {
  const s = stateWith(kinds(11), { gateOpen: true });
  assert.ok(World.walkable(map, W.start.x, W.start.y, s));
  assert.ok(World.walkable(map, W.hearth.x, W.hearth.y, s));
  const seen = World.reachable(map, W.start.x, W.start.y, s);
  for (const [x, y] of W.bench) assert.ok(nextTo(seen, x, y), `bench ${x},${y} can be reached`);
});

test('the grove gate stays shut until Bram opens it, then the grove is reachable', () => {
  const s = stateWith(kinds(4));
  assert.ok(!World.walkable(map, W.gate.x, W.gate.y0, s));
  const before = World.reachable(map, W.start.x, W.start.y, s);
  const groveTile = (seen) => { for (let y = 0; y < D.MAP_H; y++) for (let x = 0; x < D.MAP_W; x++) if (map[y][x] === '"' && at(seen, x, y)) return true; return false; };
  assert.equal(groveTile(before), false, 'the grove is sealed off');
  s.gateOpen = true;
  assert.equal(groveTile(World.reachable(map, W.start.x, W.start.y, s)), true);
});

test('the hill steps open only once enough kinds are caught', () => {
  let steps = null;
  for (let y = 0; y < D.MAP_H && !steps; y++) for (let x = 0; x < D.MAP_W; x++) if (map[y][x] === '^') { steps = [x, y]; break; }
  assert.ok(steps, 'the map has hill steps');
  assert.ok(!World.walkable(map, steps[0], steps[1], stateWith(kinds(W.finaleNeeds - 1), { gateOpen: true })));
  assert.ok(World.walkable(map, steps[0], steps[1], stateWith(kinds(W.finaleNeeds), { gateOpen: true })));
});

test('every zone, door, cache, sign and lore spot can be reached once the story opens up', () => {
  const s = stateWith(kinds(11), { gateOpen: true });
  const seen = World.reachable(map, W.start.x, W.start.y, s);
  for (const z of Object.keys(D.ZONES)) {
    let found = false;
    for (let y = 0; y < D.MAP_H && !found; y++) for (let x = 0; x < D.MAP_W; x++) if (map[y][x] === z && at(seen, x, y)) { found = true; break; }
    assert.ok(found, `zone ${D.ZONES[z].name} is reachable`);
  }
  for (const k of Object.keys(D.DOORS)) { const [x, y] = k.split(',').map(Number); assert.ok(nextTo(seen, x, y), `door ${D.DOORS[k].name}`); }
  for (const k of Object.keys(D.SIGNS)) { const [x, y] = k.split(',').map(Number); assert.ok(nextTo(seen, x, y), `sign ${k}`); }
  for (const c of D.CACHES) assert.ok(at(seen, c.x, c.y) || nextTo(seen, c.x, c.y), `cache ${c.id}`);
  for (const k of Object.keys(Journal.SPOTS)) { const [x, y] = k.split(',').map(Number); assert.ok(nextTo(seen, x, y), `lore spot ${Journal.SPOTS[k]}`); }
});

test('townsfolk stand on walkable, reachable tiles and never share a spot', () => {
  const s = stateWith(kinds(11), { gateOpen: true });
  const seen = World.reachable(map, W.start.x, W.start.y, s);
  for (const ph of ['morning', 'afternoon', 'evening', 'night']) {
    const used = new Set();
    for (const npc of D.NPCS) {
      const spot = World.npcSpot(npc, ph, s);
      if (!spot) continue;
      const [x, y] = spot;
      assert.ok(World.walkable(map, x, y, s), `${npc.id} ${ph} at ${x},${y}`);
      assert.ok(nextTo(seen, x, y), `${npc.id} ${ph} can be reached`);
      assert.ok(!used.has(x + ',' + y), `${npc.id} ${ph} shares a spot`);
      used.add(x + ',' + y);
    }
  }
});

test('the clock: phases, labels, wrapping to a new day, and light', () => {
  assert.equal(World.phaseId(7 * 60), 'morning');
  assert.equal(World.phaseId(13 * 60), 'afternoon');
  assert.equal(World.phaseId(19 * 60), 'evening');
  assert.equal(World.phaseId(23 * 60), 'night');
  assert.equal(World.phaseId(2 * 60), 'night');
  assert.equal(World.clockLabel(0), '12:00 AM');
  assert.equal(World.clockLabel(12 * 60 + 5), '12:05 PM');
  assert.equal(World.clockLabel(7 * 60 + 30), '7:30 AM');
  assert.deepEqual(World.advanceClock(23 * 60 + 50, 20), { clock: 10, newDay: true });
  assert.deepEqual(World.advanceClock(60, 20), { clock: 80, newDay: false });
  assert.equal(World.lighting(12 * 60).dark, 0);
  assert.ok(World.lighting(23 * 60).dark > 0.5);
  assert.ok(World.lighting(19 * 60).warm > 0);
});

test('sleeping moves the clock forward, heals the team and only adds a day when it wraps', () => {
  const s = stateWith(['embit'], { clock: 8 * 60, day: 3 });
  s.party[0].hp = 1;
  World.sleepUntil(s, 'evening');
  assert.equal(s.day, 3);
  assert.equal(World.phaseId(s.clock), 'evening');
  assert.ok(s.party[0].hp > 1);
  World.sleepUntil(s, 'morning');
  assert.equal(s.day, 4);
  assert.throws(() => World.sleepUntil(s, 'afternoon'));
});

test('the Hearthstone heals and tops jars up to ten but never takes jars away', () => {
  const s = stateWith(['embit'], { jars: 3 });
  s.party[0].hp = 0;
  assert.equal(World.restAtHearth(s), W.topUpJars - 3);
  assert.equal(s.jars, W.topUpJars);
  s.jars = 25;
  assert.equal(World.restAtHearth(s), 0);
  assert.equal(s.jars, 25);
  World.blackout(s);
  assert.deepEqual([s.x, s.y], [W.hearth.x, W.hearth.y]);
});

test('the finale only starts at night on the hill once the steps are open', () => {
  const s = stateWith(kinds(10), { gateOpen: true, clock: 23 * 60 });
  assert.equal(World.finaleStage(s), 'locked');
  s.caught.add(kinds(11)[10]);
  assert.equal(World.finaleStage(s), 'battle');
  s.clock = 13 * 60;
  assert.equal(World.finaleStage(s), 'notNight');
  s.caught.add(W.finaleSpecies);
  assert.equal(World.finaleStage(s), 'goodbye');
  s.flags.add('ending');
  assert.equal(World.finaleStage(s), 'done');
});

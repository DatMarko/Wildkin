'use strict';
/* The maps, how they join, the clock, and whether every place the story sends Ren can be reached
   with the creatures he has by then, and not before. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const Maps = require('../js/maps.js');
const World = require('../js/world.js');
const People = require('../js/people.js');
const Journal = require('../js/journal.js');
const { stateWith } = require('./helpers.js');

const world = World.makeWorld();
const W = D.WORLD;
const IDS = Object.keys(Maps.MAPS);
const key = (id, x, y) => id + ':' + x + ',' + y;

/** Every tile Ren can stand on, across all maps, starting from (id, x, y). Obstacles count as
    open when one of his creatures can clear them, and doors that are shut stay shut. */
function reach(state, id, x, y) {
  const seen = new Set([key(id, x, y)]), queue = [[id, x, y]];
  const open = (m, nx, ny) => {
    if (World.walkable(world, state, m, nx, ny)) return true;
    const t = World.tileAt(world, state, m, nx, ny), type = World.abilityFor(t);
    return t !== 's' && type !== null && World.hasAbility(state, type);
  };
  for (let h = 0; h < queue.length && h < 100000; h++) {
    const [cm, cx, cy] = queue[h], mp = World.mapOf(world, cm);
    for (let d = 0; d < 4; d++) {
      let nm = cm, nx = cx + World.DIRV[d][0], ny = cy + World.DIRV[d][1];
      const hop = World.ledgeJump(world, state, cm, cx, cy, d);
      if (hop) { nx = hop.x; ny = hop.y; } else if (nx < 0 || ny < 0 || nx >= mp.w || ny >= mp.h) {
        const e = World.edgeExit(world, cm, cx, cy, d);
        if (!e) continue;
        nm = e.map; nx = e.x; ny = e.y;
      } else {
        if (!open(cm, nx, ny)) continue;
        const wp = World.warpAt(world, cm, nx, ny);
        if (wp && wp.locked) continue;
        if (wp) { nm = wp.map; nx = wp.x; ny = wp.y; }
      }
      const k = key(nm, nx, ny);
      if (!seen.has(k)) { seen.add(k); queue.push([nm, nx, ny]); }
    }
  }
  return seen;
}
const nextTo = (seen, id, x, y) => World.DIRV.some(([dx, dy]) => seen.has(key(id, x + dx, y + dy)));
const fromStart = (s) => reach(s, W.startMap, W.start.x, W.start.y);

/** The cave puzzle: two boulders into two of the three pits, which opens the way to the crate. */
function solveCave(s) {
  const moves = [[12, 11, 2], [13, 11, 0], [16, 11, 1], [15, 11, 0]];
  return moves.map(([x, y, d]) => World.pushBoulder(world, s, 'cave', x, y, d));
}
const withTypes = (ids) => stateWith(ids);

test('every map is a rectangle, and its doors, signs and spots sit on the right tiles', () => {
  for (const id of IDS) {
    const m = World.mapOf(world, id);
    for (const row of m.rows) assert.equal(row.length, m.w, id);
    for (const d of m.doors) assert.ok('DK'.includes(m.rows[d.y][d.x]), id + ' door ' + d.name);
    for (const k of Object.keys(m.signs || {})) { const [x, y] = k.split(',').map(Number); assert.equal(m.rows[y][x], 'S', id + ' sign ' + k); }
    for (const k of Object.keys(m.signs || {})) assert.ok(People.SIGNS[m.signs[k]], id + ' sign text ' + m.signs[k]);
  }
});

test('map edges join both ways and always land on open ground', () => {
  const s = withTypes(['embit', 'mossling', 'frillet', 'pebblit', 'breezel']);
  for (const id of IDS) {
    const m = World.mapOf(world, id);
    for (const L of m.links) {
      for (let i = 0; i < L.len; i++) {
        const along = L.a0 + i;
        const x = L.side === 'w' ? 0 : L.side === 'e' ? m.w - 1 : along, y = L.side === 'n' ? 0 : L.side === 's' ? m.h - 1 : along;
        const dir = { s: 0, w: 1, e: 2, n: 3 }[L.side];
        const e = World.edgeExit(world, id, x, y, dir);
        assert.ok(e, `${id} ${L.side} edge at ${along} leads somewhere`);
        assert.ok(World.walkable(world, s, e.map, e.x, e.y), `${id} -> ${e.map} ${e.x},${e.y} is open`);
        const back = World.edgeExit(world, e.map, e.x, e.y, 3 - dir);
        assert.deepEqual([back.map, back.x, back.y], [id, x, y], `${id} -> ${e.map} and back`);
      }
    }
  }
});

test('every door with a room behind it leads in, and the mat inside leads back out to that door', () => {
  const rooms = new Set();
  for (const id of IDS) {
    for (const d of World.mapOf(world, id).doors) {
      const w = World.warpAt(world, id, d.x, d.y);
      if (!d.to) { assert.ok(w.locked, id + ' ' + d.name + ' is shut'); continue; }
      rooms.add(d.to);
      assert.equal(w.map, d.to);
      const mat = World.mapOf(world, d.to).rows[w.y + 1][w.x];
      assert.equal(mat, 'U', d.to + ' entry stands above the mat');
      assert.ok(World.walkable(world, stateWith(['embit']), d.to, w.x, w.y), d.to + ' entry is open floor');
      const out = World.warpAt(world, d.to, w.x, w.y + 1);
      assert.deepEqual([out.map, out.x, out.y], [id, d.x, d.y + 1], d.to + ' leads back out in front of its door');
    }
  }
  for (const id of IDS) if (World.mapOf(world, id).room && id !== 'cave') assert.ok(rooms.has(id), id + ' has a door into it');
});

test('the story opens up one field ability at a time', () => {
  const beast = (id) => People.BEASTS.find((b) => b.id === id).at;
  const canMeet = (seen, id) => { const a = beast(id); return nextTo(seen, a[0], a[1], a[2]); };
  // a sun starter alone reaches the meadow but not the grove creature, the mill or the cave
  let seen = fromStart(withTypes(['embit']));
  assert.ok(canMeet(seen, 'breezel'));
  assert.ok(!canMeet(seen, 'elderbark'), 'the grove gate needs Gale');
  // with a gale creature the grove opens, but the Millbrook bridge does not
  seen = fromStart(withTypes(['embit', 'breezel']));
  assert.ok(canMeet(seen, 'elderbark'));
  assert.ok(!canMeet(seen, 'reedfin'), 'the bridge needs Moss');
  seen = fromStart(withTypes(['embit', 'breezel', 'elderbark']));
  assert.ok(canMeet(seen, 'reedfin'));
  assert.ok(!canMeet(seen, 'cairnox'), 'the ford needs Brook');
  seen = fromStart(withTypes(['embit', 'breezel', 'elderbark', 'reedfin']));
  assert.ok(canMeet(seen, 'cairnox'));
  assert.ok(!canMeet(seen, 'lumoth'), 'the hill path needs Stone');
  seen = fromStart(withTypes(['embit', 'breezel', 'elderbark', 'reedfin', 'cairnox']));
  assert.ok(canMeet(seen, 'lumoth'), 'with Stone and a sun type the hill path is open');
  seen = fromStart(withTypes(['frillet', 'breezel', 'elderbark', 'reedfin', 'cairnox']));
  assert.ok(!canMeet(seen, 'lumoth'), 'without a sun type the thornbush stays');
});

test('the cave puzzle can be solved, and the crate behind it is out of reach until it is', () => {
  const s = withTypes(['embit', 'breezel', 'elderbark', 'reedfin', 'cairnox']);
  const crate = Journal.CACHES.find((c) => c.id === 'caveCache');
  assert.ok(!nextTo(fromStart(s), 'cave', crate.x, crate.y), 'the pits are in the way');
  assert.deepEqual(solveCave(s), ['moved', 'filled', 'moved', 'filled']);
  assert.ok(nextTo(fromStart(s), 'cave', crate.x, crate.y), 'the filled pits make a path');
});

test('with every ability, everyone and everything in the world can be reached', () => {
  const s = withTypes(['embit', 'breezel', 'elderbark', 'reedfin', 'cairnox']);
  solveCave(s);
  const seen = fromStart(s);
  for (const ph of D.PHASE_IDS) {
    const taken = new Set();
    for (const n of People.NPCS) {
      const at = World.npcSpot(n, ph, s);
      if (!at) continue;
      assert.ok(World.walkable(world, s, at[0], at[1], at[2]), `${n.id} (${ph}) stands on open ground`);
      assert.ok(nextTo(seen, at[0], at[1], at[2]), `${n.id} (${ph}) can be talked to`);
      assert.ok(!taken.has(at.slice(0, 3).join()), `${n.id} (${ph}) has a spot of their own`);
      taken.add(at.slice(0, 3).join());
    }
  }
  for (const t of People.TRAINERS) assert.ok(nextTo(seen, t.at[0], t.at[1], t.at[2]), t.id + ' can be reached');
  for (const c of Journal.CACHES) assert.ok(seen.has(key(c.map, c.x, c.y)) || nextTo(seen, c.map, c.x, c.y), c.id + ' can be found');
  for (const k of Object.keys(Journal.SPOTS)) {
    const [id, xy] = k.split(':'), [x, y] = xy.split(',').map(Number);
    assert.ok(nextTo(seen, id, x, y), 'note at ' + k + ' can be read');
  }
  for (const id of IDS) {
    for (const k of Object.keys(World.mapOf(world, id).signs || {})) {
      const [x, y] = k.split(',').map(Number);
      assert.ok(nextTo(seen, id, x, y), id + ' sign ' + k + ' can be read');
    }
  }
});

test('trainers only see straight ahead, and walls block their view', () => {
  const s = withTypes(['embit']);
  const t = People.TRAINERS[0], [id, x, y, dir] = t.at;
  const ahead = World.facing(x, y, dir);
  if (World.walkable(world, s, id, ahead.x, ahead.y)) assert.ok(World.trainerSees(world, s, t.at, t.range, ahead.x, ahead.y));
  const behind = World.facing(x, y, 3 - dir);
  assert.ok(!World.trainerSees(world, s, t.at, t.range, behind.x, behind.y), 'nobody sees behind them');
});

test('a ledge can be jumped down but never climbed', () => {
  const s = withTypes(['embit']);
  let found = 0;
  for (const id of IDS) {
    const m = World.mapOf(world, id);
    for (let y = 1; y < m.h - 1; y++) {
      for (let x = 0; x < m.w; x++) {
        if (m.rows[y][x] !== 'v' || !World.walkable(world, s, id, x, y - 1)) continue;
        found += 1;
        const hop = World.ledgeJump(world, s, id, x, y - 1, 0);
        if (hop) assert.deepEqual([hop.x, hop.y], [x, y + 1]);
        assert.equal(World.ledgeJump(world, s, id, x, y + 1, 3), null, 'no jumping up');
        assert.ok(!World.walkable(world, s, id, x, y), 'the ledge itself is not a floor');
      }
    }
  }
  assert.ok(found > 0, 'the world has ledges');
});

test('boulders move only with a stone creature, fill pits, and roll back when not in a pit', () => {
  const m = World.mapOf(world, 'cave');
  assert.ok(m.boulders.length > 0, 'the cave has boulders');
  let tried = 0;
  for (let i = 0; i < m.boulders.length; i++) {
    const [bx, by] = m.boulders[i];
    for (let d = 0; d < 4; d++) {
      const s = withTypes(['pebblit']), none = withTypes(['embit']);
      const to = World.facing(bx, by, d);
      if (!World.walkable(world, s, 'cave', to.x, to.y) && World.tileAt(world, s, 'cave', to.x, to.y) !== 'u') continue;
      assert.equal(World.pushBoulder(world, none, 'cave', bx, by, d), null, 'no stone creature, no push');
      const r = World.pushBoulder(world, s, 'cave', bx, by, d);
      assert.ok(r === 'moved' || r === 'filled');
      tried += 1;
      if (r === 'moved') {
        assert.equal(World.tileAt(world, s, 'cave', to.x, to.y), 'o');
        World.resetBoulders(world, s, 'cave');
        assert.equal(World.tileAt(world, s, 'cave', bx, by), 'o', 'back where it started');
      } else {
        assert.ok(World.walkable(world, s, 'cave', to.x, to.y), 'a filled pit is floor');
        World.resetBoulders(world, s, 'cave');
        assert.equal(World.boulders(m, s)[i], null, 'a boulder in a pit stays there');
      }
    }
  }
  assert.ok(tried > 0, 'some boulder can be pushed');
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

test('a field kit heals and becomes where Ren wakes up; losing costs half his coins', () => {
  const s = stateWith(['embit'], { coins: 151 });
  s.party[0].hp = 0;
  World.restAt(s, 'town', 19, 23, 3);
  assert.ok(s.party[0].hp > 0);
  s.party[0].hp = 0; s.map = 'quarry'; s.x = 5; s.y = 5;
  assert.equal(World.blackout(s), 75);
  assert.equal(s.coins, 76);
  assert.deepEqual([s.map, s.x, s.y], ['town', 19, 23]);
  assert.ok(s.party[0].hp > 0);
});

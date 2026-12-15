'use strict';
/* The private Play stats: counted correctly, capped, and safe to load from a damaged save. */
const test = require('node:test');
const assert = require('node:assert/strict');
const Stats = require('../js/stats.js');

test('sessions, days played and where each session stopped', () => {
  const st = Stats.fresh();
  Stats.startSession(st, '2026-12-14');
  Stats.noteStop(st, 'Breezy Meadow', 'Catch 4 kinds');
  Stats.startSession(st, '2026-12-14');
  Stats.startSession(st, '2026-12-15');
  assert.equal(st.sessions, 3);
  assert.equal(st.daysPlayed, 2);
  assert.equal(st.stops[0].area, 'Breezy Meadow');
  for (let i = 0; i < 20; i++) Stats.startSession(st, '2026-12-16');
  assert.equal(st.stops.length, Stats.MAX_STOPS, 'only the last few sessions are kept');
  assert.throws(() => Stats.startSession(st, 'Monday'));
});

test('playtime is counted per area, and a long pause cannot add hours', () => {
  const st = Stats.fresh();
  Stats.startSession(st, '2026-12-14');
  Stats.tick(st, 'Thistledown', 1.5);
  Stats.tick(st, 'Thistledown', 2);
  Stats.tick(st, 'Old Grove', 3600);
  Stats.tick(st, 'Old Grove', -4);
  assert.equal(st.areaSec.Thistledown, 3.5);
  assert.equal(st.areaSec['Old Grove'], Stats.MAX_STEP);
  assert.equal(st.totalSec, 3.5 + Stats.MAX_STEP);
  assert.deepEqual(Stats.areasByTime(st).map((a) => a[0]), ['Old Grove', 'Thistledown']);
  Stats.tick(st, 'toString', 1);
  assert.equal(st.areaSec.toString, 1, 'odd area names are plain counters');
});

test('battle results are counted and unknown results refused', () => {
  const st = Stats.fresh();
  Stats.recordBattle(st, 'caught'); Stats.recordBattle(st, 'caught'); Stats.recordBattle(st, 'ran');
  assert.deepEqual(st.battles, { won: 0, lost: 0, caught: 2, ran: 1, clean: 0 });
  assert.throws(() => Stats.recordBattle(st, 'exploded'));
});

test('durations read like a person would say them', () => {
  assert.equal(Stats.duration(20), 'under a minute');
  assert.equal(Stats.duration(12 * 60 + 30), '12 min');
  assert.equal(Stats.duration(65 * 60), '1 h 05 min');
});

test('loading never throws and keeps only sane values', () => {
  for (const bad of [null, 5, 'x', [], { totalSec: -1, sessions: 'many', areaSec: [1], battles: { won: -3 }, stops: 'no' }]) {
    const st = Stats.load(bad);
    assert.equal(st.totalSec, 0);
    assert.equal(st.battles.won, 0);
    assert.deepEqual(st.stops, []);
  }
  const good = Stats.fresh();
  Stats.startSession(good, '2026-01-02'); Stats.tick(good, 'Lakeshore', 3);
  assert.deepEqual(Stats.load(JSON.parse(JSON.stringify(Stats.serialize(good)))).areaSec, { Lakeshore: 3 });
});

test('today is a local YYYY-MM-DD date', () => {
  assert.equal(Stats.today(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

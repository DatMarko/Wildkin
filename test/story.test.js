'use strict';
/* The story: what townsfolk say, the goal line, the quest journal and the lore. */
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../js/data.js');
const World = require('../js/world.js');
const Journal = require('../js/journal.js');
const { stateWith, kinds } = require('./helpers.js');

const PHASES = ['morning', 'afternoon', 'evening', 'night'];
const npc = (id) => D.NPCS.find((n) => n.id === id);

test('every townsperson has something to say whenever they are out, at every stage of the story', () => {
  const stages = [
    stateWith(['embit']),
    stateWith(kinds(4), { flags: new Set(['metIlse']) }),
    stateWith(kinds(8), { gateOpen: true, flags: new Set(['metIlse', 'metBram']) }),
    stateWith(kinds(12), { gateOpen: true, flags: new Set(['metIlse', 'julesTalk', 'ending']) }),
  ];
  for (const s of stages) {
    for (const n of D.NPCS) {
      for (const ph of PHASES) {
        if (!World.npcSpot(n, ph, s)) continue; // at home: nobody to talk to
        const copy = stateWith([...s.caught], { gateOpen: s.gateOpen, flags: new Set(s.flags) });
        const lines = World.npcTalk(n, ph, copy, {});
        assert.ok(lines.length > 0 && lines.every((l) => typeof l === 'string' && l.length > 0), `${n.id} ${ph}`);
      }
    }
  }
});

test('Professor Varga gives ten Glow Jars once, not every time', () => {
  const s = stateWith(['embit'], { jars: 0 });
  World.npcTalk(npc('ilse'), 'morning', s, {});
  assert.equal(s.jars, 10);
  World.npcTalk(npc('ilse'), 'morning', s, {});
  assert.equal(s.jars, 10);
});

test('Bram opens the grove gate only after four kinds are caught', () => {
  let opened = 0;
  const hooks = { onGate: () => { opened++; } };
  const s = stateWith(kinds(3), { flags: new Set(['metIlse']) });
  World.npcTalk(npc('bram'), 'morning', s, hooks);
  assert.equal(s.gateOpen, false);
  s.caught.add(kinds(4)[3]);
  World.npcTalk(npc('bram'), 'morning', s, hooks);
  assert.equal(s.gateOpen, true);
  assert.equal(opened, 1);
});

test('the goal line always tells you what to do next, through to the end', () => {
  const steps = [
    stateWith(['embit']),
    stateWith(['embit'], { flags: new Set(['metIlse']) }),
    stateWith(kinds(4), { flags: new Set(['metIlse']) }),
    stateWith(kinds(4), { gateOpen: true, flags: new Set(['metIlse']) }),
    stateWith(kinds(8), { gateOpen: true, flags: new Set(['metIlse']) }),
    stateWith(kinds(8), { gateOpen: true, flags: new Set(['metIlse', 'julesTalk']) }),
    stateWith(kinds(11), { gateOpen: true, flags: new Set(['metIlse', 'julesTalk']) }),
    stateWith(kinds(11).concat(['lumoth']), { gateOpen: true, flags: new Set(['metIlse', 'julesTalk', 'ending']) }),
  ];
  const goals = steps.map((s) => World.goal(s));
  assert.equal(new Set(goals).size, goals.length, 'each stage has its own goal');
  // the journal's main quest moves forward at the same stages
  let lastDone = -1;
  for (const s of steps) {
    const main = Journal.view(s).main;
    const done = main.steps.filter((x) => x.done).length;
    assert.ok(done > lastDone || done === main.steps.length, 'the main quest only moves forward');
    lastDone = done;
  }
  assert.equal(Journal.status(Journal.QUESTS[0], steps[steps.length - 1]), 'done');
});

test('side quests start when you meet the person and finish when the story says so', () => {
  const marta = Journal.QUESTS.find((q) => q.id === 'oven');
  const s = stateWith(['mossling']);
  assert.equal(Journal.status(marta, s), 'hidden');
  const before = Journal.statuses(s);
  World.npcTalk(npc('marta'), 'morning', s, {});
  assert.equal(Journal.status(marta, s), 'active');
  assert.deepEqual(Journal.changes(before, s).filter((c) => c.title === marta.title), [{ type: 'started', title: marta.title }]);
  s.caught.add('embit');
  const mid = Journal.statuses(s);
  World.npcTalk(npc('marta'), 'evening', s, {});
  assert.equal(Journal.status(marta, s), 'done', 'telling Marta about Embit finishes it');
  assert.ok(Journal.changes(mid, s).some((c) => c.type === 'done' && c.title === marta.title));
});

test('every side quest can be finished by things the game actually does', () => {
  // flags a quest step waits on must be set by some townsperson's talk, the trail, or the ending
  const src = require('fs').readFileSync(require.resolve('../js/data.js'), 'utf8');
  const setFlags = new Set([...src.matchAll(/api\.set\('([a-zA-Z]+)'\)/g)].map((m) => m[1]).concat(['trailDone', 'ending']));
  const jsrc = require('fs').readFileSync(require.resolve('../js/journal.js'), 'utf8');
  for (const m of jsrc.matchAll(/flag\(s, '([a-zA-Z]+)'\)/g)) assert.ok(setFlags.has(m[1]), `flag ${m[1]} is set somewhere`);
  for (const m of jsrc.matchAll(/has\(s, '([a-z]+)'\)/g)) assert.ok(D.SPECIES_BY_ID[m[1]] && (Object.values(D.ZONES).some((z) => z.table.some((r) => r[0] === m[1])) || m[1] === 'lumoth'), `${m[1]} can be caught`);
});

test('every lore entry has a source that exists in the world', () => {
  const src = require('fs').readFileSync(require.resolve('../js/data.js'), 'utf8');
  const map = World.makeMap();
  const ids = new Set();
  for (const l of Journal.LORE) {
    assert.ok(!ids.has(l.id), 'unique id ' + l.id); ids.add(l.id);
    assert.ok(l.title && l.text.length > 20, l.id + ' has words');
    assert.ok(['ada', 'town', 'mystery'].includes(l.tag), l.id + ' tag');
    const [kind, where] = l.src.split(':');
    if (kind === 'sign') assert.ok(D.SIGNS[where], l.id);
    else if (kind === 'door') assert.ok(D.DOORS[where], l.id);
    else if (kind === 'spot') assert.equal(Journal.SPOTS[where], l.id);
    else if (kind === 'thing') assert.ok(map.some((row) => row.includes(where)), l.id);
    else if (kind === 'flag') assert.ok(src.includes(`set('${where}')`) || ['ending', 'trailDone'].includes(where), l.id);
    else assert.fail('unknown source ' + l.src);
  }
});

test('reading a lore source adds it once, and the trail reward is paid once', () => {
  const s = stateWith(['embit'], { jars: 0 });
  const trailSrcs = Journal.TRAIL_IDS.map((id) => Journal.LORE_BY_ID[id].src).filter((x) => !x.startsWith('flag:'));
  assert.ok(trailSrcs.length >= Journal.TRAIL_NEEDS, 'the trail can be finished by exploring alone');
  assert.equal(Journal.discover(s, trailSrcs[0]).length, 1);
  assert.equal(Journal.discover(s, trailSrcs[0]).length, 0, 'the same note twice adds nothing');
  for (const x of trailSrcs.slice(1, Journal.TRAIL_NEEDS)) Journal.discover(s, x);
  assert.ok(s.flags.has('trailDone'));
  assert.equal(s.jars, Journal.TRAIL_REWARD);
  assert.ok(s.lore.has('townRemembers'));
  for (const x of trailSrcs) Journal.discover(s, x);
  assert.equal(s.jars, Journal.TRAIL_REWARD, 'paid once');
});

test('a lore spot sparkles until it is read', () => {
  const s = stateWith(['embit']);
  const [key, id] = Object.entries(Journal.SPOTS)[0];
  const [x, y] = key.split(',').map(Number);
  assert.equal(Journal.spotAt(s, x, y).id, id);
  Journal.discover(s, 'spot:' + key);
  assert.equal(Journal.spotAt(s, x, y), null);
});

test('flags from conversations unlock their lore', () => {
  const s = stateWith(['embit']);
  World.npcTalk(npc('nadia'), 'afternoon', s, {});
  const found = Journal.discoverFlags(s).map((l) => l.id);
  if (s.flags.has('metNadia')) assert.ok(found.includes('thursdays'));
});

test('the "Last time" recap says where you were and what to do now', () => {
  const s = stateWith(kinds(5), { gateOpen: true, flags: new Set(['metIlse', 'metMarta', 'metPip']) });
  const lines = Journal.recap(s, 'Old Quarry');
  assert.equal(lines[0], 'Last time, Ren was in Old Quarry.');
  assert.equal(lines[1], 'Now: ' + Journal.view(s).main.now);
  assert.match(lines[2], /side quests open/);
  assert.equal(Journal.recap(stateWith(['embit']), '')[0], 'Welcome back.');
});

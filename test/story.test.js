'use strict';
/* The story: what people say, the goal line, the quest journal and the notes. */
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const D = require('../js/data.js');
const World = require('../js/world.js');
const People = require('../js/people.js');
const Journal = require('../js/journal.js');
const { stateWith } = require('./helpers.js');

const world = World.makeWorld();
const SOURCE = fs.readdirSync(path.join(__dirname, '../js')).filter((f) => f.endsWith('.js'))
  .map((f) => fs.readFileSync(path.join(__dirname, '../js', f), 'utf8')).join('\n');

/** True when some code in the game sets this flag: set('k'), flags.add('k'), a { flag: 'k' } record,
    or a Teo stage name, which the duel code adds as a flag when Ren wins. */
function flagIsSet(k) {
  const q = '[\'"]' + k + '[\'"]';
  return new RegExp('(set|add)\\(\\s*' + q).test(SOURCE) || new RegExp('flag:\\s*' + q).test(SOURCE) ||
    new RegExp('return ' + q + ';').test(SOURCE);
}

/** The flags the main story sets, in order, with the creatures caught by then. */
const MAIN = [
  [[], []],
  [['metVarga'], []],
  [['metVarga', 'hasStarter', 'teo1'], ['embit']],
  [['pipKite'], ['embit']],
  [['gotBreezel', 'teo2'], ['embit', 'breezel']],
  [['gotElderbark'], ['embit', 'breezel', 'elderbark']],
  [['gotReedfin'], ['embit', 'breezel', 'elderbark', 'reedfin']],
  [['gotCairnox'], ['embit', 'breezel', 'elderbark', 'reedfin', 'cairnox']],
  [['teo3'], ['embit', 'breezel', 'elderbark', 'reedfin', 'cairnox']],
  [['ending'], ['embit', 'breezel', 'elderbark', 'reedfin', 'cairnox', 'lumoth']],
];
function stages() {
  const out = [], flags = new Set();
  for (const [add, caught] of MAIN) {
    add.forEach((f) => flags.add(f));
    const s = stateWith(caught.length ? caught : ['embit'], { flags: new Set(flags) });
    if (!caught.length) { s.party = []; s.caught = new Set(); }
    out.push(s);
  }
  return out;
}
const api = (s) => ({ flag: (k) => s.flags.has(k), set: (k) => s.flags.add(k), give: (item, n) => { s.bag[item] = (s.bag[item] || 0) + n; } });
const linesOf = (said) => (Array.isArray(said) ? said : said && said.lines);

test('everyone who is out has something to say, at every time of day and every stage of the story', () => {
  for (const base of stages()) {
    for (const n of People.NPCS) {
      for (const ph of D.PHASE_IDS) {
        if (!World.npcSpot(n, ph, base)) continue;
        const s = stateWith([...base.caught].length ? [...base.caught] : ['embit'], { flags: new Set(base.flags) });
        const lines = linesOf(n.talk(s, ph, api(s)));
        assert.ok(Array.isArray(lines) && lines.length > 0, `${n.id} ${ph} says something`);
        for (const l of lines) assert.ok(typeof l === 'string' && l.length > 0 && l.length <= 160, `${n.id}: "${l}"`);
      }
    }
  }
});

test('Varga pays out for 4, 8 and 12 logged, each once', () => {
  const varga = People.NPCS.find((n) => n.id === 'varga');
  const all = D.KINDS.slice();
  const s = stateWith(all.slice(0, 4), { flags: new Set(['metVarga', 'hasStarter', 'teo1']) });
  s.bag.jar = 0;
  varga.talk(s, 'morning', api(s));
  assert.equal(s.bag.jar, 5);
  varga.talk(s, 'morning', api(s));
  assert.equal(s.bag.jar, 5, 'not twice');
  ['cindrel', 'kilnback', 'lichenclaw'].forEach((id) => s.caught.add(id));
  varga.talk(s, 'morning', api(s));
  assert.ok(!s.flags.has('reward8'), 'grown forms of a batch already logged do not count as new batches');
  all.slice(4).forEach((id) => s.caught.add(id));
  varga.talk(s, 'morning', api(s)); varga.talk(s, 'morning', api(s)); varga.talk(s, 'morning', api(s));
  assert.ok(s.flags.has('reward8') && s.flags.has('reward12'));
  assert.equal(s.bag.broth, 3);
});

test('the goal line always says what to do next, changes as the story moves, and lines up with the journal', () => {
  const goals = stages().map((s) => People.goal(s));
  for (const g of goals) assert.ok(typeof g === 'string' && g.length > 10 && g.length <= 70, g);
  for (let i = 1; i < goals.length; i++) assert.ok(goals[i] !== goals[i - 1] || i === 3, `goal moves on at stage ${i}: ${goals[i]}`);
  const main = Journal.QUESTS.find((q) => q.kind === 'main');
  const last = stages().pop();
  assert.equal(Journal.status(main, last), 'done');
  assert.equal(Journal.current(main, stages()[4]), 3, 'after the kite, the grove is next');
});

test('without a sun type, the goal and Varga both point at the thorns', () => {
  const s = stateWith(['frillet', 'breezel', 'elderbark', 'reedfin', 'cairnox'],
    { flags: new Set(['metVarga', 'hasStarter', 'teo1', 'gotBreezel', 'gotElderbark', 'gotReedfin', 'gotCairnox', 'reward4']) });
  assert.match(People.goal(s), /sun type/);
  const varga = People.NPCS.find((n) => n.id === 'varga');
  assert.match(linesOf(varga.talk(s, 'morning', api(s))).join(' '), /thorn/);
});

test('every quest step and every flag a quest needs can actually happen in the game', () => {
  const needed = new Set();
  for (const q of Journal.QUESTS) {
    const text = q.start.toString() + q.steps.map((st) => st.done.toString()).join(' ');
    for (const m of text.matchAll(/flag\(s, '([A-Za-z0-9]+)'\)/g)) needed.add(m[1]);
  }
  assert.ok(needed.size > 10);
  for (const k of needed) assert.ok(flagIsSet(k), `something in the game sets "${k}"`);
});

test('every note comes from a place, sign, thing or story moment that exists', () => {
  const signIds = new Set();
  for (const id of Object.keys(world)) for (const v of Object.values(world[id].signs || {})) signIds.add(v);
  for (const l of Journal.LORE) {
    const [kind, a, b] = l.src.split(':');
    if (kind === 'sign') assert.ok(signIds.has(a), l.id + ' sign ' + a);
    else if (kind === 'flag') assert.ok(flagIsSet(a) || a === 'hasStarter', l.id + ' flag ' + a);
    else if (kind === 'thing') {
      assert.ok(People.THINGS[b], l.id + ' has words for ' + b);
      assert.ok(World.mapOf(world, a).rows.some((r) => r.includes(b)), l.id + ' ' + b + ' is on ' + a);
    } else if (kind === 'spot') {
      const [x, y] = b.split(',').map(Number);
      assert.ok(x < World.mapOf(world, a).w && y < World.mapOf(world, a).h, l.id + ' spot is on the map');
    } else assert.fail('unknown note source ' + l.src);
    assert.ok(l.title && l.text && !/—/.test(l.text), l.id + ' is written');
  }
});

test('reading a note adds it once', () => {
  const s = stateWith(['embit']);
  assert.equal(Journal.discover(s, 'sign:townSquare').length, 1);
  assert.equal(Journal.discover(s, 'sign:townSquare').length, 0);
  assert.equal(Journal.spotAt(s, 'quarry', 5, 9).id, 'fossil');
  Journal.discover(s, 'spot:quarry:5,9');
  assert.equal(Journal.spotAt(s, 'quarry', 5, 9), null, 'a read spot stops sparkling');
  s.flags.add('gotBreezel');
  assert.deepEqual(Journal.discoverFlags(s).map((l) => l.id), ['budding']);
});

test('side quests start and finish as their people say, and the journal reports each change once', () => {
  const s = stateWith(['embit'], { flags: new Set(['metVarga', 'hasStarter', 'teo1']) });
  const before = Journal.statuses(s);
  s.flags.add('pipKite');
  assert.deepEqual(Journal.changes(before, s), [{ type: 'started', title: 'Pip\'s kite' }]);
  const mid = Journal.statuses(s);
  s.flags.add('gotBreezel'); s.flags.add('kiteBack');
  assert.ok(Journal.changes(mid, s).some((c) => c.type === 'done' && c.title === 'Pip\'s kite'));
  assert.deepEqual(Journal.changes(Journal.statuses(s), s), []);
});

test('the "Last time" recap says where Ren was and what to do now', () => {
  const s = stages()[4];
  const lines = Journal.recap(s, 'Breezy Meadow');
  assert.equal(lines[0], 'Last time, Ren was in Breezy Meadow.');
  assert.match(lines[1], /^Now: .*Grove/);
});

test('Teo gets stronger each time Ren meets him: more creatures, then grown forms and gear', () => {
  for (const starter of ['embit', 'mossling', 'frillet']) {
    const t1 = People.teoTeam(1, starter), t2 = People.teoTeam(2, starter), t3 = People.teoTeam(3, starter);
    assert.equal(t1.length, 1, 'the first duel is one against one');
    assert.ok(t1.length < t2.length && t2.length <= t3.length && t3.length <= 3, 'teams grow to three and stop there');
    const total = (t) => t.reduce((n, row) => {
      const sp = D.SPECIES_BY_ID[row[0]];
      return n + sp.hp + sp.atk + sp.def + sp.spd + (row[1] ? 20 : 0);
    }, 0);
    assert.ok(total(t1) < total(t2) && total(t2) < total(t3));
    assert.ok(t3.some((row) => row[1]), 'the last team wears gear');
    assert.ok(t1.every((row) => !row[1] && D.SPECIES_BY_ID[row[0]].stage === 1), 'the first is a plain first form');
  }
});

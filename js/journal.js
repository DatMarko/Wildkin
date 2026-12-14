/* Wildkin: the journal. Quests (the main story and townsfolk's requests), the notes
   Ren collects around Thistledown, and the item caches hidden in the world.
   Quest progress is worked out from the story itself, so the journal can never
   disagree with what happened. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./check.js'), require('./data.js')); return; }
  root.WK = root.WK || {};
  root.WK.Journal = factory(root.WK.Check, root.WK.Data);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check, D) {
  'use strict';
  const { check, isObject } = Check;
  const MAX_LORE = 64;
  const TRAINER_COUNT = 18;     // the townsfolk trainers in people.js

  const flag = (s, k) => s.flags.has(k);
  const count = (s) => D.kindsLogged(s.caught);
  function hasType(s, type) {
    let found = false;
    s.caught.forEach((id) => { if (D.SPECIES_BY_ID[id] && D.SPECIES_BY_ID[id].type === type) found = true; });
    return found;
  }
  function beatenTrainers(s) {
    let n = 0;
    s.beaten.forEach((id) => { if (id.indexOf('teo') !== 0 && id.indexOf('vet') !== 0) n += 1; });
    return n;
  }

  /* ---------------- notes ----------------
     src says where a note is found: 'sign:<sign id>', 'thing:<map>:<tile>',
     'spot:<map>:x,y' (a place that sparkles until read) or 'flag:<story flag>'. */
  const LORE = [
    { id: 'protocol', title: 'Lab protocol, page 3', tag: 'lab', src: 'thing:lab:k',
      text: 'Incubator door to remain closed at all times. Underlined twice by Prof. Varga. Underneath, in Ren\'s writing: "fan rattles above 37, check with facilities".' },
    { id: 'plate', title: 'The plate map', tag: 'lab', src: 'thing:lab:I',
      text: 'A 24-well plate. Ren loaded wells 1 to 12 with plant samples in growth broth. Every one has been licked clean. Wells 13 to 24 should be blank, but there are dried rings in every one.' },
    { id: 'medium', title: 'Growth medium', tag: 'lab', src: 'flag:hasStarter',
      text: 'Varga\'s broth speeds up cell division. It was made for plant tissue, but it works on animals too. An animal that drinks it goes through years of growing in a few days, the same changes its kind always goes through, only sooner.' },
    { id: 'budding', title: 'Where it went', tag: 'lab', src: 'flag:gotBreezel',
      text: 'Down the sink to the duck pond, down Millbrook to the lake, out with the bins, and into a sample bag or two. Twelve kinds of animal drank it. Ren only needs one of each kind for the log.' },
    { id: 'jars', title: 'Why the jars work', tag: 'lab', src: 'flag:teo1',
      text: 'Specimen jars are lined with a film of dried broth. Tired creatures climb in to feed and fall asleep. A creature at full strength ignores the smell and walks off.' },
    { id: 'bakery', title: 'Marta\'s bakery', tag: 'town', src: 'sign:townSquare',
      text: 'Marta has run the bakery on the square for twenty-two years. Her oven is a brick one from the 1950s. It holds heat overnight, which is why the ash ones like it.' },
    { id: 'mill', title: 'Millbrook Mill', tag: 'town', src: 'sign:millSign',
      text: 'Gus took over the mill from his uncle. It still grinds flour for the bakery. The race was dredged in spring, so the silt there is fresh and full of reed roots.' },
    { id: 'quarry', title: 'The old quarry', tag: 'town', src: 'sign:quarrySign',
      text: 'Limestone, cut here since the 1800s. Dana\'s crew now mostly sells gravel. The north cave is the end of an old seam, and it holds a steady temperature all year.' },
    { id: 'lanterns', title: 'The hill lanterns', tag: 'town', src: 'sign:hillSign',
      text: 'The council fitted Lantern Hill with lamps that switch on when it gets dark. They switch on when anything blocks the sensor for long enough. Large moths, for example.' },
    { id: 'survey', title: 'Survey marker', tag: 'town', src: 'spot:meadow:16,6',
      text: 'A brass survey disc set in the rock, dated 1962. Something has chewed the edge. The tooth marks are small and very even.' },
    { id: 'fossil', title: 'Shell in the limestone', tag: 'town', src: 'spot:quarry:5,9',
      text: 'A fossil shell in the quarry wall. Ren\'s quarry sample came from grit at the bottom of this face. A case beetle larva was living in the grit.' },
    { id: 'pier', title: 'Marlo\'s depth notes', tag: 'town', src: 'spot:lakeshore:22,27',
      text: 'Pencil marks on the post: lake depth by month. Every mark is labelled "eel?" since Tuesday.' },
    { id: 'sensor', title: 'Lamp sensor', tag: 'lab', src: 'spot:hill:8,5',
      text: 'The light sensor on this lamp is covered in fine grey scales. Moth scales. A lot of them.' },
    { id: 'oak', title: 'The old oak', tag: 'town', src: 'thing:grove:Z',
      text: 'The grove spring rises between the roots of this oak, and the broth reached the spring. The tree has a smooth patch at shoulder height now, where something large leans every night.' },
    { id: 'osei', title: 'Note from Dr. Osei', tag: 'lab', src: 'thing:library:k',
      text: 'A library slip, returned late: "R. Adair. Field Methods in Small Mammal Ecology". Someone has written in the margin of chapter 4: "jars, not traps".' },
    { id: 'wells', title: 'Twelve more wells', tag: 'lab', src: 'flag:ending',
      text: 'Prof. Varga ran the rings in wells 13 to 24 under the microscope. They are not dried broth. They are shed skins, very small, from twelve kinds of animal nobody has logged yet.' },
  ];
  const LORE_BY_ID = {};
  for (let i = 0; i < LORE.length; i++) LORE_BY_ID[LORE[i].id] = LORE[i];

  /** Places that sparkle until read: 'map:x,y' of the tile you face -> note id. */
  const SPOTS = {};
  for (let i = 0; i < LORE.length; i++) if (LORE[i].src.indexOf('spot:') === 0) SPOTS[LORE[i].src.slice(5)] = LORE[i].id;

  /* ---------------- caches ----------------
     Things lying in the world. Each can be picked up once. */
  const CACHES = [
    { id: 'groveCache', map: 'grove', x: 36, y: 30, give: { jar: 3 }, text: 'A campers\' stash under the ferns. Ren takes the specimen jars somebody "borrowed" from the lab.' },
    { id: 'caveCache', map: 'cave', x: 14, y: 16, give: { broth: 2, coins: 400 }, text: 'An old quarry crate. Two tins of broth and a cash box marked "petty cash, 1998".' },
    { id: 'tackle', map: 'lakeshore', x: 23, y: 15, give: {}, flag: 'tackle', text: 'A green tackle box, wet. Marlo\'s name is scratched into the lid.' },
    { id: 'meadowCache', map: 'meadow', x: 4, y: 3, give: { bun: 2 }, text: 'A picnic bag, left behind. Two honey buns, still sealed.' },
    { id: 'millCache', map: 'millbrook', x: 4, y: 4, give: { jar: 2 }, text: 'Two specimen jars in the long grass. Teo has written his initials on both. Ren keeps them.' },
    { id: 'quarryCache', map: 'quarry', x: 30, y: 31, give: { broth: 1 }, text: 'A thermos of broth in a hard hat. Rafe\'s, probably.' },
  ];
  const CACHES_BY_ID = {};
  for (let i = 0; i < CACHES.length; i++) CACHES_BY_ID[CACHES[i].id] = CACHES[i];

  /** The unopened cache at map, x, y, or null. */
  function cacheAt(s, map, x, y) {
    for (let i = 0; i < CACHES.length; i++) {
      const c = CACHES[i];
      if (c.map === map && c.x === x && c.y === y && !s.caches.has(c.id)) return c;
    }
    return null;
  }

  /* ---------------- quests ---------------- */
  const step = (text, done) => ({ text, done });
  const QUESTS = [
    { id: 'main', kind: 'main', title: 'Twelve kinds', giver: 'Prof. Varga', start: () => true, steps: [
      step('Go to Room 214 in the Science Hall.', (s) => flag(s, 'metVarga')),
      step('Choose a creature, then deal with Teo.', (s) => flag(s, 'teo1')),
      step('Find Pip in town, then the kite in Breezy Meadow.', (s) => flag(s, 'gotBreezel')),
      step('Clear the leaves at the Old Grove gate and find the large one.', (s) => flag(s, 'gotElderbark')),
      step('Fix the bridge in Millbrook and get the mill wheel turning.', (s) => flag(s, 'gotReedfin')),
      step('Cross the ford on Quarry Road and search the north cave.', (s) => flag(s, 'gotCairnox')),
      step('Log a sun type to burn the thornbush on the hill path.', (s) => hasType(s, 'sun')),
      step('Beat Teo on Lantern Hill.', (s) => flag(s, 'teo3')),
      step('Find what lights the lanterns at night.', (s) => flag(s, 'ending')),
    ] },
    { id: 'log', kind: 'side', title: 'The field log', giver: 'Prof. Varga', start: (s) => flag(s, 'hasStarter'), steps: [
      step('Log 4 kinds and show Varga.', (s) => flag(s, 'reward4')),
      step('Log 8 kinds and show Varga.', (s) => flag(s, 'reward8')),
      step('Log all 12 kinds and show Varga.', (s) => flag(s, 'reward12')),
    ] },
    { id: 'kite', kind: 'side', title: 'Pip\'s kite', giver: 'Pip', start: (s) => flag(s, 'pipKite'), steps: [
      step('Get the kite back from whatever took it.', (s) => flag(s, 'gotBreezel')),
      step('Return the kite to Pip in the square.', (s) => flag(s, 'kiteBack')),
    ] },
    { id: 'oven', kind: 'side', title: 'The croissant thief', giver: 'Marta', start: (s) => flag(s, 'martaAsk'), steps: [
      step('Catch whatever sleeps in Marta\'s oven. It only comes out after dark.', (s) => flag(s, 'ovenEmbit')),
      step('Tell Marta.', (s) => flag(s, 'martaPaid')),
    ] },
    { id: 'wheel', kind: 'side', title: 'The stopped wheel', giver: 'Gus', start: (s) => flag(s, 'gotReedfin'), steps: [
      step('Tell Gus the race is clear.', (s) => flag(s, 'gusPaid')),
    ] },
    { id: 'tackle', kind: 'side', title: 'Marlo\'s tackle box', giver: 'Marlo', start: (s) => flag(s, 'marloAsk'), steps: [
      step('Wade out to the island on the lake and find the box.', (s) => flag(s, 'tackle')),
      step('Bring it back to Marlo at the boathouse.', (s) => flag(s, 'tackleBack')),
    ] },
    { id: 'gig', kind: 'side', title: 'Open mic', giver: 'Jules', start: (s) => flag(s, 'gotElderbark'), steps: [
      step('Turn up at the bakery one evening.', (s) => flag(s, 'julesGig')),
    ] },
    { id: 'league', kind: 'side', title: 'The town league', giver: 'Nadia', start: (s) => flag(s, 'metNadia'), steps: [
      step('Beat every trainer around Thistledown.', (s) => beatenTrainers(s) >= TRAINER_COUNT),
      step('Show Nadia your tally at the library.', (s) => flag(s, 'nadiaPrize')),
    ] },
    { id: 'cave', kind: 'side', title: 'Below the boulders', giver: 'Dana', start: (s) => flag(s, 'gotCairnox'), steps: [
      step('Push the cave boulders into the pit and reach the crate below.', (s) => s.caches.has('caveCache')),
    ] },
  ];

  function stepText(q, i, s) {
    const t = q.steps[i].text;
    if (q.id === 'league' && i === 0) return t + ' (' + Math.min(beatenTrainers(s), TRAINER_COUNT) + ' of ' + TRAINER_COUNT + ')';
    if (q.id === 'log' && i < 3) return t + ' (' + Math.min(count(s), 12) + ' logged)';
    return t;
  }

  /** 'hidden', 'active' or 'done'. */
  function status(q, s) {
    if (!q.start(s)) return 'hidden';
    for (let i = 0; i < q.steps.length; i++) if (!q.steps[i].done(s)) return 'active';
    return 'done';
  }

  /** The step a quest is on, or -1 when it is finished. */
  function current(q, s) {
    for (let i = 0; i < q.steps.length; i++) if (!q.steps[i].done(s)) return i;
    return -1;
  }

  function questView(q, s) {
    const at = current(q, s);
    const steps = [];
    for (let i = 0; i < q.steps.length; i++) {
      const done = q.steps[i].done(s);
      if (done || i === at) steps.push({ text: stepText(q, i, s), done });
    }
    return { id: q.id, title: q.title, giver: q.giver, status: status(q, s), now: at >= 0 ? stepText(q, at, s) : '', steps };
  }

  /** Everything the journal page shows. */
  function view(s) {
    check(isObject(s) && s.lore instanceof Set, 'journal view needs a game state');
    const out = { main: null, active: [], done: [], lore: [], loreTotal: LORE.length };
    for (let i = 0; i < QUESTS.length; i++) {
      const q = QUESTS[i], st = status(q, s);
      if (q.kind === 'main') out.main = questView(q, s);
      else if (st === 'active') out.active.push(questView(q, s));
      else if (st === 'done') out.done.push(questView(q, s));
    }
    for (let i = 0; i < LORE.length; i++) if (s.lore.has(LORE[i].id)) out.lore.push(LORE[i]);
    return out;
  }

  /** Quest id -> status, to compare before and after something happens. */
  function statuses(s) {
    const out = {};
    for (let i = 0; i < QUESTS.length; i++) out[QUESTS[i].id] = status(QUESTS[i], s);
    return out;
  }

  /** What changed between two statuses() results: [{ type: 'started'|'done', title }]. */
  function changes(before, s) {
    const out = [];
    for (let i = 0; i < QUESTS.length; i++) {
      const q = QUESTS[i], was = before[q.id], now = status(q, s);
      if (q.kind === 'main' || was === now) continue;
      if (now === 'active' && was === 'hidden') out.push({ type: 'started', title: q.title });
      if (now === 'done') out.push({ type: 'done', title: q.title });
    }
    return out;
  }

  /** Add the notes found at a source, e.g. 'sign:townSquare'. Returns the new entries. */
  function discover(s, src) {
    check(isObject(s) && s.lore instanceof Set && typeof src === 'string', 'discover needs a state and a source');
    const found = [];
    for (let i = 0; i < LORE.length; i++) {
      const l = LORE[i];
      if (l.src === src && !s.lore.has(l.id) && s.lore.size < MAX_LORE) { s.lore.add(l.id); found.push(l); }
    }
    return found;
  }

  /** Notes that story flags unlock (after a conversation, a catch, the ending). */
  function discoverFlags(s) {
    const found = [];
    const keys = [...s.flags];
    for (let i = 0; i < keys.length; i++) {
      const got = discover(s, 'flag:' + keys[i]);
      for (let k = 0; k < got.length; k++) found.push(got[k]);
    }
    return found;
  }

  /** The unread note place on map at x, y, or null. */
  function spotAt(s, map, x, y) {
    const id = SPOTS[map + ':' + x + ',' + y];
    return id && !s.lore.has(id) ? LORE_BY_ID[id] : null;
  }

  /** "Last time..." lines shown when a saved game is loaded. */
  function recap(s, lastArea) {
    const v = view(s), lines = [];
    lines.push(lastArea ? 'Last time, Ren was in ' + lastArea + '.' : 'Welcome back.');
    if (v.main.now) lines.push('Now: ' + v.main.now);
    if (v.active.length === 1) lines.push('Also open: ' + v.active[0].title + '. ' + v.active[0].now);
    if (v.active.length > 1) lines.push(v.active.length + ' side quests are open. Press J to see them.');
    return lines;
  }

  return { LORE, LORE_BY_ID, SPOTS, CACHES, CACHES_BY_ID, QUESTS, TRAINER_COUNT, beatenTrainers, hasType, cacheAt,
    status, current, view, statuses, changes, discover, discoverFlags, spotAt, recap };
}));

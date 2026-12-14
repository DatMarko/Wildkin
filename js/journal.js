/* Wildkin: the journal. Quests (the main story and townsfolk's requests) and the
   lore you discover around Thistledown. Quest progress is worked out from the
   story itself, so the journal can never disagree with what happened. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./check.js'), require('./data.js')); return; }
  root.WK = root.WK || {};
  root.WK.Journal = factory(root.WK.Check, root.WK.Data);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check, D) {
  'use strict';
  const { check, isObject } = Check;
  const W = D.WORLD;
  const TRAIL_NEEDS = 6;        // traces of Gran to find for "Ada's trail"
  const TRAIL_REWARD = 5;       // Glow Jars for finishing it
  const MAX_LORE = 64;

  const has = (s, id) => s.caught.has(id);
  const flag = (s, k) => s.flags.has(k);
  const count = (s) => s.caught.size;

  /* ---------------- lore ----------------
     src says where an entry is found: 'sign:x,y', 'door:x,y', 'thing:<tile>',
     'spot:x,y' (a hidden place that sparkles until read) or 'flag:<story flag>'. */
  const LORE = [
    { id: 'hearthstone', title: 'The Hearthstone', tag: 'town', src: 'sign:30,23',
      text: 'The first settlers carried a single coal over the hills in a clay pot and set it in a ring of quarry stone. The town says the fire has never gone out in three hundred years. Nadia says that is "broadly true, with an asterisk about 1911."' },
    { id: 'college', title: 'Make, and be made by making', tag: 'town', src: 'sign:28,35',
      text: 'Thistledown College began as a mill workers\' night school. Its motto was carved by the first teacher, a weaver, who believed you only understand a thing once you have made one yourself.' },
    { id: 'memorial', title: 'Those who climbed it with us', tag: 'town', src: 'sign:33,9',
      text: 'Lantern Hill is where the town goes to remember. Families climb it on the anniversary of a loss and leave a lantern on the wall. Ren and Gran climbed it every summer. He has not been up since the funeral.' },
    { id: 'groveSign', title: 'Closed since 1974', tag: 'ada', src: 'sign:23,11',
      text: 'Under the "Protected woodland" sign, an older plate, half rusted: "Closed by order of the College, autumn 1974." The same year as the box Gran asked Nadia for every Thursday.' },
    { id: 'quarry', title: 'Where the Hearthstone came from', tag: 'town', src: 'sign:48,28',
      text: 'Every stone in the Hearthstone ring was cut here. Quarry workers say the stones stay warm long after sunset, and that the gravel sometimes moves when nobody is looking.' },
    { id: 'millSign', title: 'Millbrook Mill', tag: 'town', src: 'sign:13,28',
      text: 'The mill closed in 1987 when the wheel cracked. Tomas, Marta\'s husband, was its last miller. He kept the key on a string around his neck until the day he died.' },
    { id: 'millDoor', title: 'A + B', tag: 'ada', src: 'door:11,25',
      text: 'The carving is old, the letters cut with a pocket knife. A small moth is scratched beside them, the same shape as the moth on Gran\'s last page.' },
    { id: 'culture', title: 'Culture C-31', tag: 'ada', src: 'door:20,41',
      text: 'A label on the overturned flask: "C-31. Continued from the 1974 line, A.A." Professor Varga\'s culture was grown from something Gran started fifty years ago.' },
    { id: 'bramPhoto', title: 'The photo on Bram\'s mantel', tag: 'ada', src: 'door:37,33',
      text: 'Two teenagers on Lantern Hill, squinting into the sun. The boy holds a bird book upside down. The girl holds a sketchbook. Ren knows that sketchbook. He knows that smile.' },
    { id: 'pebble', title: 'A pebble in the fountain', tag: 'ada', src: 'thing:O',
      text: 'Among the wishing pebbles, one is older than the rest, the ink faded brown: "Let them stay drawings. A." Somebody wished for that, a long time ago, and meant it.' },
    { id: 'tomasBench', title: 'Tomas\'s bench', tag: 'town', src: 'spot:35,25',
      text: 'A small brass plate: "For Tomas, who lit the oven first." The wood is worn smooth in one place, where someone sits every evening and talks to nobody you can see.' },
    { id: 'standingStone', title: 'REN + GRAN WERE HERE', tag: 'ada', src: 'spot:40,17',
      text: 'Scratched into the meadow stone in wobbly capitals, with the date underneath. Ren was seven. Gran let him use her good penknife and pretended not to watch his fingers.' },
    { id: 'pierPost', title: 'The last post', tag: 'ada', src: 'spot:53,14',
      text: 'Notches on the end post of Marlo\'s pier, one for every summer evening of fishing. Next to them, carved neatly: "Fish caught: 0. A + M." Gran never did care about the fish.' },
    { id: 'oldTree', title: 'The oldest tree', tag: 'ada', src: 'spot:12,4',
      text: 'Deep in the grove, a tree so old its bark has folded around a carving. A moth, wings open, and a date: 1974. Something has been rubbing against it at night, and the bark is warm.' },
    { id: 'fossil', title: 'A stone that should not exist', tag: 'mystery', src: 'spot:58,31',
      text: 'A fossil in the quarry rock, millions of years old. A little beetle in a pebble shell, a gem on its back. It is exactly Pebblit. Ren drew Pebblit himself when he was nine, to guard Gran\'s pebble jar. Or he thought he did. Gran was the one who suggested the gem.' },
    { id: 'lantern', title: 'The lanterns nobody lights', tag: 'mystery', src: 'spot:28,4',
      text: 'There is no wick and no oil in this lantern, and the glass is warm. The town has always said the hill lanterns light themselves for the people who are missed. Ren never believed it until tonight.' },
    { id: 'thursdays', title: 'Thursdays at the library', tag: 'ada', src: 'flag:metNadia',
      text: 'Every Thursday for years, Gran asked Nadia for the same archive box: 1974. She would read for an hour, put it back exactly as it was, and buy Nadia a lemon cake on the way out.' },
    { id: 'clipping', title: 'College lab fire', tag: 'ada', src: 'flag:nadiaArchive',
      text: 'A 1974 newspaper clipping: a fire in the college biology lab, nobody hurt, a research student resigns. The photo shows a young woman with Ren\'s eyes. In pencil: "Some things are better kept as drawings."' },
    { id: 'bramGrove', title: 'Bram and the old trees', tag: 'ada', src: 'flag:metBram',
      text: 'Bram says he and Gran came to the grove when they were young. She drew the old trees. He pretended to be interested in birds. He has never said what happened in 1974, and Ren has not asked.' },
    { id: 'marlosDaughter', title: 'The serpent drawing', tag: 'town', src: 'flag:marloSaw',
      text: 'Marlo\'s daughter drew the lake serpent for him when she was six. He taped it inside his window and fished for it for thirty-two years. Tonight he is calling her to say it was real.' },
    { id: 'martasOven', title: 'Someone else to keep it warm', tag: 'town', src: 'flag:martaEmbit',
      text: 'For thirty years, Tomas lit the bakery oven before dawn so Marta would wake to a warm kitchen. For one week after the pages came alive, something else did.' },
    { id: 'gransNote', title: 'The inside back cover', tag: 'ada', src: 'flag:ending',
      text: '"Keep making things. Look after them. And let them go when they need to go. That is the whole job." Under the note, the stubs of twelve more pages, torn out long ago.' },
    { id: 'townRemembers', title: 'What the town remembers', tag: 'ada', src: 'flag:trailDone',
      text: 'A carving, a photo, a pebble, a fossil-warm tree. Gran is all over Thistledown, in places Ren walked past every day. She was not hiding her story. She was leaving it where he could find it, once he was ready to look.' },
  ];
  const LORE_BY_ID = {};
  for (let i = 0; i < LORE.length; i++) LORE_BY_ID[LORE[i].id] = LORE[i];

  /** Hidden places: 'x,y' of the tile you face -> lore id. They sparkle until read. */
  const SPOTS = {};
  for (let i = 0; i < LORE.length; i++) if (LORE[i].src.indexOf('spot:') === 0) SPOTS[LORE[i].src.slice(5)] = LORE[i].id;

  const TRAIL_IDS = LORE.filter((l) => l.tag === 'ada' && l.id !== 'gransNote' && l.id !== 'townRemembers').map((l) => l.id);
  function trailFound(s) {
    let n = 0;
    for (let i = 0; i < TRAIL_IDS.length; i++) if (s.lore.has(TRAIL_IDS[i])) n += 1;
    return n;
  }

  /* ---------------- quests ----------------
     Each step is done when its check says so. A side quest appears once its
     start check passes, and is complete when every step is done. */
  const step = (text, done) => ({ text, done });
  const QUESTS = [
    { id: 'main', kind: 'main', title: 'The Lost Pages', giver: 'Gran\'s sketchbook', start: () => true, steps: [
      step('Find Professor Varga by the Science Hall.', (s) => flag(s, 'metIlse')),
      step('Catch ' + W.gateNeeds + ' kinds of creature. Try the meadow north of town.', (s) => count(s) >= W.gateNeeds),
      step('Show Bram at the Old Grove gate what you caught.', (s) => s.gateOpen),
      step('Catch 8 kinds. The lake reeds, the quarry and the grove are open.', (s) => count(s) >= 8),
      step('Find Jules at the bakery in the evening. They want to talk.', (s) => flag(s, 'julesTalk')),
      step('Catch ' + W.finaleNeeds + ' kinds. Some only come out at dawn or after dark.', (s) => count(s) >= W.finaleNeeds),
      step('Climb Lantern Hill at night. The last page is waiting.', (s) => has(s, W.finaleSpecies)),
      step('Say goodbye to Gran.', (s) => flag(s, 'ending')),
    ] },
    { id: 'oven', kind: 'side', title: 'The warm oven', giver: 'Marta', start: (s) => flag(s, 'metMarta'), steps: [
      step('Find what keeps Marta\'s oven warm. It likes the evenings, when the street goes quiet.', (s) => has(s, 'embit')),
      step('Tell Marta.', (s) => flag(s, 'martaEmbit')),
    ] },
    { id: 'breezel', kind: 'side', title: 'Pip\'s friend', giver: 'Pip', start: (s) => flag(s, 'metPip'), steps: [
      step('Catch a Breezel in Breezy Meadow, gently.', (s) => has(s, 'breezel')),
      step('Promise Pip it is safe.', (s) => flag(s, 'pipPromise')),
    ] },
    { id: 'serpent', kind: 'side', title: 'The serpent of the lake', giver: 'Marlo', start: (s) => flag(s, 'metMarlo'), steps: [
      step('Find the glowing creature in the lake reeds. It only comes out after dark.', (s) => has(s, 'tidewyrm')),
      step('Tell Marlo it was real.', (s) => flag(s, 'marloSaw')),
    ] },
    { id: 'box', kind: 'side', title: 'The 1974 box', giver: 'Nadia', start: (s) => flag(s, 'metNadia'), steps: [
      step('Catch 6 kinds, then visit Nadia by the library or the lake.', (s) => flag(s, 'nadiaArchive')),
    ] },
    { id: 'student', kind: 'side', title: 'Gran\'s student', giver: 'Prof. Varga', start: (s) => flag(s, 'metIlse'), steps: [
      step('Catch 8 kinds and talk to Professor Varga again.', (s) => flag(s, 'ilseSecret')),
    ] },
    { id: 'grove', kind: 'side', title: 'Antlers like branches', giver: 'Bram', start: (s) => s.gateOpen, steps: [
      step('Find what walks the Old Grove at night.', (s) => has(s, 'elderbark')),
      step('Tell Bram the grove is quiet.', (s) => flag(s, 'bramTree')),
    ] },
    { id: 'fox', kind: 'side', title: 'The dawn fox', giver: 'Bram', start: (s) => s.gateOpen, steps: [
      step('Catch the sun-fox in the Old Grove. It only runs in the morning.', (s) => has(s, 'solune')),
    ] },
    { id: 'trail', kind: 'side', title: 'Ada\'s trail', giver: 'Your own curiosity', start: (s) => trailFound(s) >= 1, steps: [
      step('Find traces of Gran around Thistledown.', (s) => trailFound(s) >= TRAIL_NEEDS),
    ] },
  ];

  /** 'hidden', 'active' or 'done'. */
  function status(q, s) {
    if (!q.start(s)) return 'hidden';
    for (let i = 0; i < q.steps.length; i++) if (!q.steps[i].done(s)) return 'active';
    return 'done';
  }

  function stepText(q, i, s) {
    const t = q.steps[i].text;
    return q.id === 'trail' ? t + ' (' + Math.min(trailFound(s), TRAIL_NEEDS) + ' of ' + TRAIL_NEEDS + ')' : t;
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

  function addFrom(s, src, found) {
    for (let i = 0; i < LORE.length; i++) {
      const l = LORE[i];
      if (l.src === src && !s.lore.has(l.id) && s.lore.size < MAX_LORE) { s.lore.add(l.id); found.push(l); }
    }
  }

  /** Add lore found at a source, e.g. 'sign:30,23'. Finishing Ada's trail adds its reward. Returns the new entries. */
  function discover(s, src) {
    check(isObject(s) && s.lore instanceof Set && typeof src === 'string', 'discover needs a state and a source');
    const found = [];
    addFrom(s, src, found);
    if (!s.flags.has('trailDone') && trailFound(s) >= TRAIL_NEEDS) {
      s.flags.add('trailDone'); s.jars += TRAIL_REWARD;
      addFrom(s, 'flag:trailDone', found);
    }
    return found;
  }

  /** Lore that story flags unlock (after a conversation, a catch, the ending). */
  function discoverFlags(s) {
    const found = [];
    const keys = [...s.flags];
    for (let i = 0; i < keys.length; i++) {
      const got = discover(s, 'flag:' + keys[i]);
      for (let k = 0; k < got.length; k++) found.push(got[k]);
    }
    return found;
  }

  /** The hidden lore place at x, y that has not been read yet, or null. */
  function spotAt(s, x, y) {
    const id = SPOTS[x + ',' + y];
    return id && !s.lore.has(id) ? LORE_BY_ID[id] : null;
  }

  /** "Last time..." lines shown when a saved game is loaded. */
  function recap(s, lastArea) {
    const v = view(s), lines = [];
    lines.push(lastArea ? 'Last time, Ren was in ' + lastArea + '.' : 'Welcome back.');
    if (v.main.now) lines.push('Now: ' + v.main.now);
    if (v.active.length === 1) lines.push('You are also helping ' + v.active[0].giver + ': ' + v.active[0].now);
    if (v.active.length > 1) lines.push('You also have ' + v.active.length + ' side quests open. Open the menu and pick Journal to see them.');
    return lines;
  }

  return { LORE, LORE_BY_ID, SPOTS, QUESTS, TRAIL_NEEDS, TRAIL_REWARD, TRAIL_IDS, trailFound,
    status, current, view, statuses, changes, discover, discoverFlags, spotAt, recap };
}));

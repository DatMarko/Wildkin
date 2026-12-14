/* Wildkin - game data: types, moves, creatures, items, field abilities and wild encounters.
   Maps live in maps.js and people in people.js, so a later chapter (or a new creature)
   is mostly a matter of adding data.
   To add a creature: add a SPECIES entry (and a drawer in art.js, or it uses a simple
   fallback shape), then give it a row in ENCOUNTERS or a story scene. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
    return;
  }
  root.WK = root.WK || {};
  root.WK.Data = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

const TYPES = {
  sun:   { name: 'Sun',   color: '#ffb23e' },
  moss:  { name: 'Moss',  color: '#5fc86d' },
  brook: { name: 'Brook', color: '#4aa8ff' },
  stone: { name: 'Stone', color: '#b39a7c' },
  gale:  { name: 'Gale',  color: '#b8a4ff' },
  plain: { name: 'Plain', color: '#cfc6b8' },
};

// attacker -> defender multipliers (anything missing is 1)
const CHART = {
  sun:   { moss: 2, brook: 0.5, stone: 0.5 },
  moss:  { brook: 2, stone: 2, sun: 0.5, gale: 0.5 },
  brook: { sun: 2, stone: 2, moss: 0.5 },
  stone: { gale: 2, sun: 2, brook: 0.5, moss: 0.5 },
  gale:  { moss: 2, stone: 0.5 },
  plain: {},                     // Nudge and Pounce work on anything: a safe fallback
};
function effectiveness(atk, def) {
  return (CHART[atk] && CHART[atk][def]) || 1;
}

// kind: 'hit' does damage, 'heal' restores HP, 'buff' raises a stat stage
const MOVES = {
  nudge:    { name: 'Nudge',        type: 'plain', kind: 'hit',  power: 35, acc: 100 },
  pounce:   { name: 'Pounce',       type: 'plain', kind: 'hit',  power: 55, acc: 95 },
  flick:    { name: 'Ember Flick',  type: 'sun',   kind: 'hit',  power: 42, acc: 100 },
  sunburst: { name: 'Sunburst',     type: 'sun',   kind: 'hit',  power: 72, acc: 90 },
  glow:     { name: 'Warm Glow',    type: 'sun',   kind: 'heal', amount: 0.35 },
  leaf:     { name: 'Leaf Toss',    type: 'moss',  kind: 'hit',  power: 42, acc: 100 },
  bramble:  { name: 'Bramble Whip', type: 'moss',  kind: 'hit',  power: 68, acc: 92 },
  rootrest: { name: 'Root Rest',    type: 'moss',  kind: 'heal', amount: 0.35 },
  splash:   { name: 'Splash Dart',  type: 'brook', kind: 'hit',  power: 42, acc: 100 },
  undertow: { name: 'Undertow',     type: 'brook', kind: 'hit',  power: 72, acc: 90 },
  mist:     { name: 'Mist Veil',    type: 'brook', kind: 'buff', stat: 'def' },
  pebble:   { name: 'Pebble Shot',  type: 'stone', kind: 'hit',  power: 42, acc: 100 },
  rockslam: { name: 'Rockslam',     type: 'stone', kind: 'hit',  power: 78, acc: 85 },
  harden:   { name: 'Harden',       type: 'stone', kind: 'buff', stat: 'def' },
  gust:     { name: 'Gust',         type: 'gale',  kind: 'hit',  power: 42, acc: 100 },
  whirl:    { name: 'Whirl Slice',  type: 'gale',  kind: 'hit',  power: 68, acc: 92 },
  tailwind: { name: 'Tailwind',     type: 'gale',  kind: 'buff', stat: 'atk' },
};

/* The twelve batches from Ren's culture run. Each was grown on a different sample, and
   it shows. notes = Ren's field notes: what it was grown from, how it behaves, where
   it lives and what it eats. learn = [level, move]. */
const SPECIES = [
  { id: 'embit', name: 'Embit', type: 'sun', hp: 44, atk: 56, def: 40, spd: 62, rate: 0.5,
    blurb: 'Palm-sized and always warm. The tuft on its head glows when it has eaten.',
    source: 'Wood ash and charcoal from the bakery oven.',
    notes: ['Runs about four degrees hotter than the incubator. Has to eat often to keep it up.',
      'Eats crumbs, seeds and dry bread. Chews charcoal, which seems to help it digest.',
      'Sleeps wherever it is warm: ovens, chimneys, rocks that sat in the sun all afternoon.',
      'Will not cross wet grass if it can walk round it.'],
    moves: ['nudge', 'flick'], learn: [[7, 'glow'], [12, 'sunburst'], [18, 'pounce']] },
  { id: 'mossling', name: 'Mossling', type: 'moss', hp: 52, atk: 46, def: 52, spd: 40, rate: 0.5,
    blurb: 'A soft lump of moss with legs underneath. Moves about as fast as you would expect.',
    source: 'Moss scraped off the north wall of the Science Hall.',
    notes: ['The moss on its back is alive and photosynthesises. It mostly sits still and lets it work.',
      'Dries out in a few hours of full sun, so it shuttles between sun and shade all day.',
      'Drinks dew off grass in the morning. Licks wet stone.',
      'Common on lawns and under hedges. Damp corners are best.'],
    moves: ['nudge', 'leaf'], learn: [[7, 'rootrest'], [12, 'bramble'], [17, 'harden']] },
  { id: 'puddlop', name: 'Puddlop', type: 'brook', hp: 50, atk: 48, def: 46, spd: 54, rate: 0.5,
    blurb: 'Jelly-bodied and bouncy. Has to stay wet, so it never strays far from water.',
    source: 'Water from the duck pond behind the dorms.',
    notes: ['Skin loses water fast. Out of water for an hour, it starts to wrinkle.',
      'Eats algae and midge larvae. Will also eat duck bread if the ducks are slow.',
      'Calls at night in groups, like frogs but lower. The dorm has complained.',
      'Lives in reeds and shallows. Avoids fast water.'],
    moves: ['nudge', 'splash'], learn: [[7, 'mist'], [12, 'undertow'], [18, 'pounce']] },
  { id: 'breezel', name: 'Breezel', type: 'gale', hp: 44, atk: 54, def: 38, spd: 74, rate: 0.45,
    blurb: 'Long, light and mostly fluff. Hard to catch because it rarely touches the ground.',
    source: 'Dandelion seeds plus the dust from the fume hood filter.',
    notes: ['Weighs about as much as a sandwich. Glides on any wind over a light breeze.',
      'Eats pollen out of the air. Follows flowering grass around the meadow.',
      'Rests in high places where the wind is steady: hilltops, trees, kites.',
      'Gets sluggish in still air. Indoors it mostly sulks.'],
    moves: ['nudge', 'gust'], learn: [[8, 'tailwind'], [12, 'whirl'], [18, 'pounce']] },
  { id: 'pebblit', name: 'Pebblit', type: 'stone', hp: 46, atk: 50, def: 66, spd: 30, rate: 0.5,
    blurb: 'A beetle wearing a shell of cemented grit. It adds a grain or two every day.',
    source: 'Quarry grit. A ground beetle had fallen into the sample bag.',
    notes: ['Glues grit onto its shell with something it makes in its mouth. The shell gets heavier as it ages.',
      'Licks rock for minerals. Eats beetles smaller than itself.',
      'Lives in gravel and loose stone. Digs in when it is cold or scared.',
      'Slow, but very hard to hurt.'],
    moves: ['nudge', 'pebble'], learn: [[8, 'harden'], [13, 'rockslam']] },
  { id: 'thistlehog', name: 'Thistlehog', type: 'moss', hp: 54, atk: 58, def: 64, spd: 38, rate: 0.4,
    blurb: 'Round, spiny and short-tempered. The spines are dried thistle, and they do hurt.',
    source: 'Thistle heads from the meadow.',
    notes: ['Rolls into a ball when startled. Then it waits a long time before it unrolls.',
      'Eats seeds and the slugs that eat the seeds.',
      'Out at dusk and at night. Sleeps through the day under hedges and brambles.',
      'Keep your hands out of its way. Thick gloves help.'],
    moves: ['nudge', 'leaf', 'harden'], learn: [[13, 'bramble'], [18, 'pounce']] },
  { id: 'reedfin', name: 'Reedfin', type: 'brook', hp: 50, atk: 60, def: 44, spd: 66, rate: 0.4,
    blurb: 'A fish that walks between pools on its front fins. Its whiskers twitch before rain.',
    source: 'River silt and reed roots from Millbrook.',
    notes: ['Breathes air for about twenty minutes, then needs water again.',
      'Can feel pressure change. When its whiskers start twitching, rain comes within the hour.',
      'Eats snails and freshwater shrimp. Cracks the shells on stones.',
      'Lives along slow streams with reeds to hide in.'],
    moves: ['nudge', 'splash'], learn: [[10, 'tailwind'], [13, 'undertow'], [19, 'pounce']] },
  { id: 'cairnox', name: 'Cairnox', type: 'stone', hp: 72, atk: 72, def: 78, spd: 28, rate: 0.3,
    blurb: 'Big and heavy. Lichen grows on its back because it stays still for so long.',
    source: 'Limestone dust and a concrete core from the quarry survey.',
    notes: ['Takes calcium out of the rock it lies on. It has grown a lot since it got out.',
      'Barely moves in the day. At night it walks the quarry floor, very slowly.',
      'Likes caves: cool, dark and nobody steps on it.',
      'Strong enough to roll a boulder. Not interested in doing so unless asked.'],
    moves: ['pounce', 'pebble', 'harden'], learn: [[14, 'rockslam'], [20, 'tailwind']] },
  { id: 'solune', name: 'Solune', type: 'sun', hp: 62, atk: 74, def: 56, spd: 80, rate: 0.25,
    blurb: 'Fox-shaped with an orange mane. Only out in the early morning, then gone.',
    source: 'Sunflower heads. There was also a fox hair in the bag.',
    notes: ['Basks at sunrise, when the ground is cold and the light is low.',
      'Hunts mice and beetles in the long grass. Eats sunflower seeds when it can find them.',
      'Spends the hot part of the day in a den. Nobody has found the den.',
      'Very nervous. Moves off if you walk straight at it.'],
    moves: ['pounce', 'flick', 'sunburst'], learn: [[16, 'glow'], [21, 'tailwind']] },
  { id: 'elderbark', name: 'Elderbark', type: 'moss', hp: 78, atk: 70, def: 72, spd: 46, rate: 0.2,
    blurb: 'Large, slow, with branches growing out of its head. Treats the grove clearing as its own.',
    source: 'Bark and leaf litter from the oldest oak in the Old Grove.',
    notes: ['The branches on its head are real wood and grow a few leaves every week.',
      'Stands in the light for most of the day. Puts its feet in the soil like roots.',
      'Pushes other animals out of the clearing. Not mean about it, just firm.',
      'Has not been seen to eat anything. Probably gets what it needs from the soil and the sun.'],
    moves: ['pounce', 'bramble', 'rootrest'], learn: [[16, 'harden'], [22, 'leaf']] },
  { id: 'tidewyrm', name: 'Tidewyrm', type: 'brook', hp: 70, atk: 76, def: 58, spd: 70, rate: 0.2,
    blurb: 'A lake eel the length of a canoe. The ridge on its back glows faintly in the dark.',
    source: 'Lake water. There was an eel larva in the jar, which I did not notice at the time.',
    notes: ['Grew fast. Very fast. Marlo thinks it is a log until it moves.',
      'Feeds at night on fish. Comes up into the reeds after dark.',
      'The glow on its back seems to draw fish in.',
      'In the day it sits in the deepest part of the lake.'],
    moves: ['pounce', 'splash', 'undertow'], learn: [[17, 'mist'], [22, 'whirl']] },
  { id: 'lumoth', name: 'Lumoth', type: 'gale', hp: 64, atk: 72, def: 60, spd: 82, rate: 0.6,
    blurb: 'A moth as big as a cat. Its wings give off a soft light.',
    source: 'Unlabelled tube. I think a moth got into the incubator.',
    notes: ['Flies at night, straight to the brightest light it can find.',
      'Drinks nectar and sugar water. Very keen on the bakery\'s bins.',
      'The light in its wings attracts other moths. It ends up with a following.',
      'Batch twelve. The tube was empty when I started the run. I should have checked.'],
    moves: ['gust', 'whirl', 'tailwind', 'glow'], learn: [] },
];
const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s, i) => [s.id, Object.assign(s, { no: i + 1 })]));

/* Things you can carry. price is in coins. heal: HP restored (a fraction of max when <= 1). */
const ITEMS = {
  jar: { name: 'Specimen jar', price: 20, desc: 'Holds a tired creature. Only works on wild ones.' },
  bun: { name: 'Honey bun', price: 15, heal: 30, desc: 'Restores 30 HP. Most of them will eat it.' },
  broth: { name: 'Nutrient broth', price: 45, heal: 1, desc: 'Fully restores one creature. Smells like a lab.' },
};

/* Field abilities: any creature of the right type in your log can do it.
   tile: what it clears. into: what the tile becomes. */
const ABILITIES = {
  gale: { id: 'gust', name: 'Gust', tile: 'l', into: '.', what: 'a heap of dead leaves', does: 'blows the leaves away' },
  moss: { id: 'sprout', name: 'Sprout', tile: 'x', into: 'b', what: 'a gap in the bridge', does: 'grows a mat of vines across the gap' },
  brook: { id: 'wade', name: 'Wade', tile: 's', into: 's', what: 'shallow water', does: 'leads you across' },
  stone: { id: 'shove', name: 'Shove', tile: '0', into: ':', what: 'a fallen rock', does: 'rolls it out of the way' },
  sun: { id: 'kindle', name: 'Kindle', tile: 't', into: '.', what: 'a dry thornbush', does: 'burns it down to ash' },
};

/* Time of day. A full day passes in about eight minutes of walking around. */
const PHASES = [
  { id: 'night', from: 0, name: 'Night' },
  { id: 'morning', from: 6 * 60, name: 'Morning' },
  { id: 'afternoon', from: 12 * 60, name: 'Afternoon' },
  { id: 'evening', from: 18 * 60, name: 'Evening' },
  { id: 'night', from: 22 * 60, name: 'Night' },
];
const PHASE_IDS = ['morning', 'afternoon', 'evening', 'night'];
const DAY_MINUTES = 24 * 60;
function phaseAt(clock) {
  let p = PHASES[0];
  for (let i = 0; i < PHASES.length; i++) if (clock >= PHASES[i].from) p = PHASES[i];
  return p;
}

/* Wild creatures. Key: map id + '/' + tile. Rows: [species, weight, minLv, maxLv, phases or null, flag or null].
   A row with a flag only appears once that story flag is set (more of that batch turn up later). */
const ENCOUNTERS = {
  'campus/,': [['mossling', 40, 2, 4], ['puddlop', 10, 2, 3], ['embit', 12, 2, 4, ['evening', 'night']]],
  'campus/;': [['puddlop', 50, 3, 5], ['mossling', 10, 3, 4]],
  'town/,': [['mossling', 25, 3, 5], ['embit', 30, 3, 6, ['evening', 'night']], ['thistlehog', 12, 4, 6, ['evening', 'night']], ['pebblit', 10, 3, 5]],
  'town/;': [['puddlop', 40, 4, 6], ['mossling', 10, 4, 5]],
  'meadow/,': [['thistlehog', 22, 5, 8], ['mossling', 15, 5, 7], ['pebblit', 10, 5, 7], ['embit', 18, 5, 8, ['evening', 'night']],
    ['breezel', 26, 6, 9, null, 'gotBreezel']],
  'meadow/;': [['puddlop', 40, 5, 8], ['reedfin', 10, 7, 9, null, 'gotReedfin']],
  'grove/"': [['thistlehog', 26, 9, 12], ['mossling', 22, 9, 11], ['pebblit', 8, 9, 11], ['solune', 10, 11, 13, ['morning'], 'gotSolune'],
    ['elderbark', 4, 13, 15, null, 'gotElderbark']],
  'millbrook/,': [['thistlehog', 20, 10, 13], ['mossling', 15, 10, 12], ['embit', 15, 10, 13, ['evening', 'night']], ['breezel', 15, 10, 13, null, 'gotBreezel']],
  'millbrook/;': [['puddlop', 30, 10, 13], ['reedfin', 30, 11, 14, null, 'gotReedfin']],
  'road/,': [['pebblit', 25, 12, 15], ['embit', 22, 12, 15], ['thistlehog', 15, 12, 15], ['breezel', 18, 12, 15, null, 'gotBreezel']],
  'quarry/&': [['pebblit', 35, 14, 17], ['embit', 25, 14, 17], ['thistlehog', 10, 14, 17], ['cairnox', 10, 15, 18, null, 'gotCairnox']],
  'cave/r': [['pebblit', 40, 15, 18], ['cairnox', 8, 16, 19, null, 'gotCairnox']],
  'lakeshore/,': [['breezel', 25, 15, 18, null, 'gotBreezel'], ['puddlop', 20, 15, 18], ['mossling', 15, 15, 17], ['solune', 10, 16, 19, ['morning'], 'gotSolune'], ['thistlehog', 15, 15, 18]],
  'lakeshore/;': [['puddlop', 30, 16, 19], ['reedfin', 25, 16, 19, null, 'gotReedfin'], ['tidewyrm', 14, 18, 21, ['evening', 'night']]],
};
/* How often a step on a wild tile starts a battle (caves are quieter). */
const ENCOUNTER_RATE = { default: 0.1, 'cave/r': 0.06 };

const WORLD = {
  startMap: 'dorm', start: { x: 3, y: 3, dir: 0 },
  startClock: 7 * 60 + 30,
  starters: ['embit', 'mossling', 'puddlop'],
  starterLevel: 5,
  startJars: 5, startCoins: 100, startBuns: 2,
  finaleSpecies: 'lumoth', finaleLevel: 24,
  maxParty: 6, maxLevel: 50,
  rest: { map: 'dorm', x: 2, y: 3, dir: 0 },
};

return {
  TYPES, CHART, effectiveness, MOVES, SPECIES, SPECIES_BY_ID, ITEMS, ABILITIES,
  PHASES, PHASE_IDS, DAY_MINUTES, phaseAt, ENCOUNTERS, ENCOUNTER_RATE, WORLD,
};
}));

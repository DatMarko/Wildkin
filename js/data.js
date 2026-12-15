/* Wildkin - game data: types, moves, creatures, items, field abilities and wild encounters.
   Maps live in maps.js and people in people.js, so a later chapter (or a new creature)
   is mostly a matter of adding data.
   To add a creature: add a SPECIES entry and a body plan in bodies.js (CREATURES.md says
   how), then give it a row in ENCOUNTERS, a story scene or an evo link from another species. */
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

// attacker -> defender multipliers (anything missing is 1). Kept mild on purpose: a bad matchup
// should make a fight harder, not end it in two hits.
const STRONG = 1.4, WEAK = 0.75;
const CHART = {
  sun:   { moss: STRONG, brook: WEAK, stone: WEAK },
  moss:  { brook: STRONG, stone: STRONG, sun: WEAK, gale: WEAK },
  brook: { sun: STRONG, stone: STRONG, moss: WEAK },
  stone: { gale: STRONG, sun: STRONG, brook: WEAK, moss: WEAK },
  gale:  { moss: STRONG, stone: WEAK },
  plain: {},                     // Nudge and Pounce work on anything: a safe fallback
};
function effectiveness(atk, def) {
  return (CHART[atk] && CHART[atk][def]) || 1;
}

// kind: 'hit' does damage, 'heal' restores HP, 'buff' raises its own stat stage, 'weaken' lowers the other side's
const MOVES = {
  nudge:    { name: 'Nudge',        type: 'plain', kind: 'hit',  power: 40, acc: 100 },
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
  curl:     { name: 'Curl Up',      type: 'plain', kind: 'buff', stat: 'def' },
  hiss:     { name: 'Hiss',         type: 'plain', kind: 'weaken', stat: 'atk' },
  cloak:    { name: 'Moss Cloak',   type: 'moss',  kind: 'buff', stat: 'def' },
  spores:   { name: 'Spore Puff',   type: 'moss',  kind: 'weaken', stat: 'atk' },
  flash:    { name: 'Warning Flash', type: 'brook', kind: 'weaken', stat: 'atk' },
  heatpress:  { name: 'Heat Press',   type: 'sun',   kind: 'hit',  power: 88, acc: 85 },
  burrvolley: { name: 'Burr Volley',  type: 'moss',  kind: 'hit',  power: 85, acc: 88 },
  riptide:    { name: 'Riptide',      type: 'brook', kind: 'hit',  power: 88, acc: 85 },
  rockfall:   { name: 'Rockfall',     type: 'stone', kind: 'hit',  power: 90, acc: 85 },
  downdraft:  { name: 'Downdraft',    type: 'gale',  kind: 'hit',  power: 85, acc: 88 },
};

/* The animals that drank Ren's medium, and what they grow into. Every one is a local animal:
   the medium only speeds up how it grows and changes. stage: 1 to 3 within its line.
   evo: [species it becomes, level]. kind: the batch it belongs to (its first stage), so
   the log can count twelve batches while showing every stage. rank 'legend' marks the two
   animals in local stories. origin: what it was and where it met the medium. notes: Ren's
   field notes, from watching it. learn = [level, move]; a line shares one list. */
const L_PANGO = [[7, 'pounce'], [11, 'glow'], [16, 'sunburst'], [22, 'harden'], [30, 'heatpress']];
const L_SLOTH = [[7, 'pounce'], [11, 'bramble'], [16, 'rootrest'], [22, 'harden'], [30, 'burrvolley']];
const L_NEWT = [[7, 'pounce'], [11, 'mist'], [16, 'undertow'], [22, 'tailwind'], [30, 'riptide']];
const L_GLIDE = [[8, 'tailwind'], [12, 'whirl'], [18, 'pounce'], [26, 'downdraft']];
const L_CASE = [[8, 'harden'], [13, 'rockslam'], [20, 'pounce'], [28, 'rockfall']];
const L_HOG = [[9, 'harden'], [13, 'bramble'], [18, 'pounce'], [26, 'burrvolley']];
const L_FISH = [[10, 'tailwind'], [13, 'undertow'], [19, 'pounce'], [27, 'riptide']];
const L_FOX = [[16, 'glow'], [21, 'tailwind'], [28, 'heatpress']];
const SPECIES = [
  { id: 'embit', name: 'Embit', type: 'sun', stage: 1, evo: ['cindrel', 14], hp: 44, atk: 56, def: 40, spd: 62, rate: 0.5,
    blurb: 'A dust pangolin kit. Dark scales soak up heat, and the seams between them glow when it is warm.',
    origin: 'Dust pangolins live in the bakery yard. This one came in through the window for the warm broth.',
    notes: ['Basks on hot stone until the seams between its scales go orange. Then it goes hunting.',
      'Eats ants and beetles. Licks them up with a tongue longer than its body.',
      'Curls into a ball when picked up. Uncurls as soon as you put it somewhere warm.',
      'Will not cross wet grass if it can walk round it.'],
    moves: ['nudge', 'flick', 'curl', 'hiss'], learn: L_PANGO },
  { id: 'cindrel', name: 'Cindrel', type: 'sun', stage: 2, evo: ['kilnback', 26], hp: 58, atk: 72, def: 56, spd: 74, rate: 0.35,
    blurb: 'Longer and quicker than an Embit, with digging claws and a tail it uses to climb.',
    origin: 'An Embit that grew. The broth sped up a change dust pangolins go through over years.',
    notes: ['Its front claws have doubled in a week. It digs into ant nests to reach the brood.',
      'The scale seams now glow in daylight. It sheds heat through them after a long run.',
      'Climbs walls by hooking its tail on anything. Has been found on the bakery roof.'],
    moves: ['pounce', 'flick', 'glow'], learn: L_PANGO },
  { id: 'kilnback', name: 'Kilnback', type: 'sun', stage: 3, hp: 78, atk: 92, def: 84, spd: 76, rate: 0.2,
    blurb: 'Heavy, armoured and slow to anger. Its back stays hot for hours after the sun goes down.',
    origin: 'A Cindrel that grew. Old dust pangolins grow this big in the hill country, where nobody sees them.',
    notes: ['Presses its hot back against termite mounds until the clay cracks. Then it eats.',
      'The plates are thick enough to stop a spade. They are warm to touch at midnight.',
      'Too heavy to climb now. It walks the same route every evening and wears a path.'],
    moves: ['pounce', 'sunburst', 'harden'], learn: L_PANGO },
  { id: 'mossling', name: 'Mossling', type: 'moss', stage: 1, evo: ['lichenclaw', 14], hp: 52, atk: 46, def: 52, spd: 40, rate: 0.5,
    blurb: 'A moss sloth kit. Its fur has grooves, and moss grows in them.',
    origin: 'Moss sloths live in the ivy on the Science Hall. This one climbed straight in to the bench.',
    notes: ['The moss in its fur is a separate plant. It feeds the sloth a little sugar and hides it from birds.',
      'Hangs by its claws to sleep. On the ground it drags itself along, very slowly.',
      'Eats leaves, and licks the dew off its own fur in the morning.',
      'Common on lawns and under hedges. Damp corners are best.'],
    moves: ['nudge', 'leaf', 'cloak', 'spores'], learn: L_SLOTH },
  { id: 'lichenclaw', name: 'Lichenclaw', type: 'moss', stage: 2, evo: ['mossmantle', 26], hp: 66, atk: 62, def: 68, spd: 54, rate: 0.35,
    blurb: 'A grown moss sloth. Lichen has joined the moss, and the claws are as long as a hand.',
    origin: 'A Mossling that grew. Its fur now holds a whole small garden.',
    notes: ['Stands up to reach high branches. The claws hook over a bough and hold its weight.',
      'Small flowers grow in its fur. Bees visit it while it sits still.',
      'Gets grumpy if you touch the lichen. It takes years to grow back. Or did.'],
    moves: ['pounce', 'leaf', 'rootrest'], learn: L_SLOTH },
  { id: 'mossmantle', name: 'Mossmantle', type: 'moss', stage: 3, hp: 92, atk: 80, def: 92, spd: 56, rate: 0.2,
    blurb: 'A ground sloth the size of a pony, wearing a thick mantle of moss and ferns.',
    origin: 'A Lichenclaw that grew too heavy for trees. Moss sloths in the old stories looked like this.',
    notes: ['Sits back on its tail to pull down whole branches. Eats the leaves and leaves the rest.',
      'A sapling is growing out of the moss on its back. It seems happy to carry it.',
      'Moves at walking pace and will not hurry for anyone.'],
    moves: ['pounce', 'bramble', 'harden'], learn: L_SLOTH },
  { id: 'frillet', name: 'Frillet', type: 'brook', stage: 1, evo: ['fennewt', 14], hp: 50, atk: 48, def: 46, spd: 54, rate: 0.5,
    blurb: 'A reed newt larva. It breathes through the frilly gills on its neck and never leaves the water for long.',
    origin: 'Reed newts breed in the duck pond. The lab sink drains into it, and the broth went down the sink.',
    notes: ['The gill frills go red when the water is low on air. It comes up for a gulp at the surface.',
      'Eats water fleas and midge larvae. Snaps at anything that moves near its nose.',
      'Can grow back a lost toe in a few days. Most newts can, only slower.',
      'Lives in reeds and shallows. Avoids fast water.'],
    moves: ['nudge', 'splash', 'mist', 'flash'], learn: L_NEWT },
  { id: 'fennewt', name: 'Fennewt', type: 'brook', stage: 2, evo: ['mirecrest', 26], hp: 64, atk: 64, def: 58, spd: 70, rate: 0.35,
    blurb: 'A young reed newt on four strong legs. Its gills have shrunk to small frills, and its belly has turned orange.',
    origin: 'A Frillet that changed. Reed newts leave the water at this stage, so it walks the banks.',
    notes: ['The orange belly is a warning. Its skin tastes foul, and herons learn this once.',
      'Breathes air now, but its skin still has to stay wet.',
      'Hunts slugs on the bank at night. Goes back to the water to sleep.'],
    moves: ['pounce', 'splash', 'mist'], learn: L_NEWT },
  { id: 'mirecrest', name: 'Mirecrest', type: 'brook', stage: 3, hp: 90, atk: 84, def: 78, spd: 66, rate: 0.2,
    blurb: 'A river newt as long as a canoe paddle, with a wide flat head and a crest along its back.',
    origin: 'A Fennewt that went back to the water. The oldest reed newts in deep rivers grow this big.',
    notes: ['The crest and the folds of skin on its sides take in air from the water. It can stay under all day.',
      'Lies still on the river bed and opens its mouth when a fish comes close.',
      'Shows the crest to other newts. Bigger crest wins, usually without a fight.'],
    moves: ['pounce', 'undertow', 'mist'], learn: L_NEWT },
  { id: 'breezel', name: 'Breezel', type: 'gale', stage: 1, evo: ['kitewing', 18], hp: 44, atk: 54, def: 38, spd: 74, rate: 0.45,
    blurb: 'A fluff glider kit. It has a fold of skin between its legs and a tail for steering.',
    origin: 'Fluff gliders nest in the meadow hedges. This one came in on the night air.',
    notes: ['Can glide about the length of a bus from a fence post. It lands badly.',
      'Eats seed heads and the insects on them. Follows flowering grass around the meadow.',
      'Climbs anything tall when the wind picks up. Kite strings count.',
      'Gets sluggish in still air. Indoors it mostly sulks.'],
    moves: ['nudge', 'gust'], learn: L_GLIDE },
  { id: 'kitewing', name: 'Kitewing', type: 'gale', stage: 2, hp: 60, atk: 74, def: 52, spd: 96, rate: 0.3,
    blurb: 'A grown fluff glider. Spread out, the skin between its legs is wider than a door.',
    origin: 'A Breezel that grew. Adults ride warm air off the lake for hours without a wingbeat. They have no wings.',
    notes: ['Steers with its flat tail. Can turn sharp enough to catch a moth in the air.',
      'Sleeps upside down under branches, wrapped in its own gliding skin.',
      'The lake wind carries it from shore to shore. Nobody has seen it land on the water.'],
    moves: ['pounce', 'gust', 'tailwind'], learn: L_GLIDE },
  { id: 'pebblit', name: 'Pebblit', type: 'stone', stage: 1, evo: ['cobbleback', 17], hp: 46, atk: 50, def: 66, spd: 30, rate: 0.5,
    blurb: 'A case beetle larva. It glues grit into a tube around itself and drags the tube along.',
    origin: 'Case beetles live in the quarry grit. One rode into the lab in a sample bag and found the broth.',
    notes: ['Makes the glue in its mouth. The case gets heavier every day as it adds stones.',
      'Licks rock for minerals. Eats beetles smaller than itself.',
      'Pulls right inside the case when touched. Then it is a tube of gravel.',
      'Slow, but very hard to hurt.'],
    moves: ['nudge', 'pebble'], learn: L_CASE },
  { id: 'cobbleback', name: 'Cobbleback', type: 'stone', stage: 2, hp: 66, atk: 74, def: 92, spd: 40, rate: 0.3,
    blurb: 'An adult case beetle. The stones from its case are now set into its shell.',
    origin: 'A Pebblit that changed. Normal case beetles drop the case when they change. This one kept it.',
    notes: ['The jaws crack limestone. It eats the crumbs for the salt in them.',
      'Walks with its head down and pushes small rocks out of its way.',
      'Several stones in its shell are from the lab: a bit of tile and a glass bead.'],
    moves: ['pounce', 'pebble', 'harden'], learn: L_CASE },
  { id: 'cairnox', name: 'Cairnox', type: 'stone', stage: 1, hp: 82, atk: 76, def: 96, spd: 28, rate: 0.25,
    blurb: 'A cave louse the size of a wheelbarrow. Its plates are crusted with stone and lichen.',
    origin: 'Cave lice live in the quarry cave and eat what falls in. The broth reached it down the quarry drain.',
    notes: ['Rolls into a ball when scared. Then it is a boulder, and you cannot move it.',
      'Scrapes lichen and moss off the cave wall. Eats anything dead.',
      'Has grown a lot since it got the broth. Cave lice usually stop at the size of a thumb.',
      'Strong enough to roll a boulder. Not interested in doing so unless asked.'],
    moves: ['pounce', 'pebble', 'harden'], learn: [[14, 'rockslam'], [20, 'tailwind'], [28, 'rockfall']] },
  { id: 'thistlehog', name: 'Thistlehog', type: 'moss', stage: 1, evo: ['thornboar', 20], hp: 52, atk: 52, def: 60, spd: 38, rate: 0.4,
    blurb: 'A burr hog. Its spines have hooked tips, so seeds and burrs stick to it everywhere it goes.',
    origin: 'Burr hogs live under the meadow hedges. One got into the lab bins, and the bins held the spilled broth.',
    notes: ['Rolls into a ball when startled. Then it waits a long time before it unrolls.',
      'Eats seeds and the slugs that eat the seeds.',
      'Out at dusk and at night. Sleeps through the day under hedges and brambles.',
      'Plants thistles without meaning to. The meadow has more each year.'],
    moves: ['nudge', 'leaf', 'harden'], learn: L_HOG },
  { id: 'thornboar', name: 'Thornboar', type: 'moss', stage: 2, hp: 74, atk: 84, def: 82, spd: 50, rate: 0.25,
    blurb: 'A burr hog grown to the size of a wild pig. Long spines form a mane, and things grow in it.',
    origin: 'A Thistlehog that grew. Burr hogs this big still live in the deep woods, and nowhere else.',
    notes: ['Digs for roots with its tusks. Leaves the ground turned over like a ploughed field.',
      'Seeds caught in the spines sprout after rain. It walks round with a small garden.',
      'Charges when cornered. Give it a way out and it takes it.'],
    moves: ['pounce', 'bramble', 'harden'], learn: L_HOG },
  { id: 'reedfin', name: 'Reedfin', type: 'brook', stage: 1, evo: ['pikestrider', 20], hp: 50, atk: 60, def: 44, spd: 66, rate: 0.4,
    blurb: 'A walking fish. It climbs out between pools on its front fins and breathes air for a while.',
    origin: 'Reedfins live along Millbrook. The broth came down the stream from the campus pond.',
    notes: ['Breathes air for about twenty minutes, then needs water again.',
      'Can feel the air pressure change. When its whiskers twitch, rain comes within the hour.',
      'Eats snails and freshwater shrimp. Cracks the shells on stones.',
      'Lives along slow streams with reeds to hide in.'],
    moves: ['nudge', 'splash'], learn: L_FISH },
  { id: 'pikestrider', name: 'Pikestrider', type: 'brook', stage: 2, hp: 68, atk: 86, def: 60, spd: 82, rate: 0.25,
    blurb: 'A long fish that walks on four stout fins. Its jaw is long and full of needle teeth.',
    origin: 'A Reedfin that grew. Its fins have turned into legs that can hold it up on land.',
    notes: ['Stalks along the bank, then lunges. It catches frogs, fish and the odd duckling.',
      'Its scales are hard and shiny, like enamel tiles.',
      'Can stay out of water most of a day now. It still sleeps in the shallows.'],
    moves: ['pounce', 'splash', 'undertow'], learn: L_FISH },
  { id: 'solune', name: 'Solune', type: 'sun', stage: 1, evo: ['dawnmane', 24], hp: 62, atk: 74, def: 56, spd: 80, rate: 0.25,
    blurb: 'A dawn fox. Its huge ears let heat out, so it can hunt in full sun when other animals hide.',
    origin: 'Dawn foxes hunt the grove edge at sunrise. This one found the broth in a dropped sample bag.',
    notes: ['Basks at sunrise, when the ground is cold and the light is low.',
      'Hunts mice and beetles in the long grass. Hears them under the soil.',
      'Spends the hot part of the day in a den. Nobody has found the den.',
      'Very nervous. Moves off if you walk straight at it.'],
    moves: ['pounce', 'flick', 'sunburst'], learn: L_FOX },
  { id: 'dawnmane', name: 'Dawnmane', type: 'sun', stage: 2, hp: 76, atk: 94, def: 66, spd: 98, rate: 0.15,
    blurb: 'A grown dawn fox on long legs, with a pale gold ruff that catches the morning light.',
    origin: 'A Solune that grew. Its long legs let it see over the meadow grass.',
    notes: ['The ruff hairs are hollow and shine. At sunrise it flashes like a mirror across the field.',
      'Hunts by standing still for a long time, then pouncing high.',
      'Rivals face each other at dawn and flash their ruffs. Then one leaves.'],
    moves: ['pounce', 'sunburst', 'glow'], learn: L_FOX },
  { id: 'tidewyrm', name: 'Tidewyrm', type: 'brook', stage: 1, hp: 80, atk: 86, def: 66, spd: 78, rate: 0.2,
    blurb: 'A lake eel the length of a canoe. A row of lights runs down its back.',
    origin: 'Lantern eels live in the deep middle of the lake. The broth reached the lake by Millbrook.',
    notes: ['The lights on its back draw small fish up from the dark. Then it eats them.',
      'Feeds at night. Comes up into the reeds after dark.',
      'Marlo thinks it is a log until it moves.',
      'In the day it sits in the deepest part of the lake.'],
    moves: ['pounce', 'splash', 'undertow'], learn: [[17, 'mist'], [22, 'whirl'], [28, 'riptide']] },
  { id: 'elderbark', name: 'Elderbark', type: 'moss', stage: 1, rank: 'legend', hp: 88, atk: 80, def: 84, spd: 52, rate: 0.2,
    blurb: 'The grove stag. Its antlers grow as living wood and come into leaf every spring.',
    origin: 'The town calls it the Keeper of the Old Grove. It drinks from the grove spring, which Ren\'s broth reached.',
    notes: ['Grove stags keep their antlers for life. They grow bark, and leaves, and small birds nest in them.',
      'Stands in the light for most of the day with its feet in the soil.',
      'Pushes other animals out of the clearing. Not mean about it, just firm.',
      'The warden says her grandfather saw the same stag. That would make it very old.'],
    moves: ['pounce', 'bramble', 'rootrest'], learn: [[16, 'harden'], [22, 'leaf'], [28, 'burrvolley']] },
  { id: 'lumoth', name: 'Lumoth', type: 'gale', stage: 1, rank: 'legend', hp: 76, atk: 84, def: 70, spd: 92, rate: 0.6,
    blurb: 'The lantern moth of the hill. Its wings give off a soft green light.',
    origin: 'Lantern moths spend decades as pupae under the hill. The broth woke this one early.',
    notes: ['Flies at night, straight to the brightest light it can find.',
      'Drinks nectar and sugar water. Very keen on the bakery\'s bins.',
      'The light in its wings draws other moths. It ends up with a following.',
      'Batch twelve. The old shepherds called it the hill lantern. Nobody believed them.'],
    moves: ['gust', 'whirl', 'tailwind', 'glow'], learn: [[28, 'downdraft']] },
];
const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s, i) => [s.id, Object.assign(s, { no: i + 1 })]));
/* Each species' batch: its first stage. Filled in from the evo links, so a new line needs no extra list. */
for (let i = 0; i < SPECIES.length; i++) SPECIES[i].kind = SPECIES[i].id;
for (let pass = 0; pass < 3; pass++) {
  for (let i = 0; i < SPECIES.length; i++) {
    const sp = SPECIES[i];
    if (sp.evo) SPECIES_BY_ID[sp.evo[0]].kind = sp.kind;
  }
}
const KINDS = SPECIES.filter((sp) => sp.kind === sp.id).map((sp) => sp.id);
/** How many batches a set of logged species covers. */
function kindsLogged(caught) {
  const seen = new Set();
  caught.forEach((id) => { if (SPECIES_BY_ID[id]) seen.add(SPECIES_BY_ID[id].kind); });
  return seen.size;
}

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
  'campus/,': [['mossling', 40, 2, 4], ['frillet', 10, 2, 3], ['embit', 12, 2, 4, ['evening', 'night']]],
  'campus/;': [['frillet', 50, 3, 4], ['mossling', 10, 3, 4]],
  'town/,': [['mossling', 25, 3, 4], ['embit', 30, 3, 4, ['evening', 'night']], ['thistlehog', 12, 3, 4, ['evening', 'night']], ['pebblit', 10, 3, 4]],
  'town/;': [['frillet', 40, 3, 4], ['mossling', 10, 3, 4]],
  'meadow/,': [['thistlehog', 22, 4, 6], ['mossling', 15, 4, 6], ['pebblit', 10, 4, 6], ['embit', 18, 4, 6, ['evening', 'night']],
    ['breezel', 26, 5, 7, null, 'gotBreezel']],
  'meadow/;': [['frillet', 40, 4, 6], ['reedfin', 10, 6, 8, null, 'gotReedfin']],
  'grove/"': [['thistlehog', 26, 9, 11], ['mossling', 22, 9, 11], ['pebblit', 8, 9, 10], ['solune', 10, 11, 12, ['morning'], 'gotSolune'],
    ['elderbark', 4, 12, 14, null, 'gotElderbark'], ['lichenclaw', 6, 13, 14, ['evening', 'night']]],
  'millbrook/,': [['thistlehog', 20, 10, 12], ['mossling', 15, 10, 12], ['embit', 15, 10, 12, ['evening', 'night']], ['breezel', 15, 10, 12, null, 'gotBreezel']],
  'millbrook/;': [['frillet', 30, 10, 12], ['reedfin', 30, 11, 13, null, 'gotReedfin'], ['fennewt', 8, 13, 14, ['evening', 'night']]],
  'road/,': [['pebblit', 25, 12, 14], ['embit', 22, 12, 14], ['thistlehog', 15, 12, 14], ['breezel', 18, 12, 14, null, 'gotBreezel'],
    ['cindrel', 6, 14, 15, ['afternoon']]],
  'quarry/&': [['pebblit', 35, 13, 16], ['embit', 20, 13, 16], ['cindrel', 6, 15, 16], ['thistlehog', 10, 13, 16], ['cairnox', 10, 15, 17, null, 'gotCairnox']],
  'cave/r': [['pebblit', 35, 14, 17], ['cobbleback', 10, 16, 18], ['cairnox', 8, 16, 18, null, 'gotCairnox']],
  'lakeshore/,': [['breezel', 20, 15, 18, null, 'gotBreezel'], ['kitewing', 6, 18, 20, null, 'gotBreezel'], ['frillet', 15, 15, 18],
    ['mossling', 12, 15, 17], ['solune', 10, 16, 19, ['morning'], 'gotSolune'], ['thistlehog', 12, 15, 18], ['thornboar', 4, 20, 21, ['night']]],
  'lakeshore/;': [['frillet', 20, 16, 19], ['fennewt', 10, 16, 19], ['reedfin', 20, 16, 19, null, 'gotReedfin'],
    ['pikestrider', 6, 20, 21, null, 'gotReedfin'], ['tidewyrm', 14, 18, 21, ['evening', 'night']]],
};
/* How often a step on a wild tile starts a battle (caves are quieter). */
const ENCOUNTER_RATE = { default: 0.1, 'cave/r': 0.06 };

const WORLD = {
  startMap: 'dorm', start: { x: 3, y: 3, dir: 0 },
  startClock: 7 * 60 + 30,
  starters: ['embit', 'mossling', 'frillet'],
  starterLevel: 5,
  startJars: 5, startCoins: 100, startBuns: 2,
  finaleSpecies: 'lumoth', finaleLevel: 21,
  maxParty: 6, maxLevel: 50,
  rest: { map: 'dorm', x: 2, y: 3, dir: 0 },
};

return {
  TYPES, CHART, STRONG, WEAK, effectiveness, MOVES, SPECIES, SPECIES_BY_ID, KINDS, kindsLogged, ITEMS, ABILITIES,
  PHASES, PHASE_IDS, DAY_MINUTES, phaseAt, ENCOUNTERS, ENCOUNTER_RATE, WORLD,
};
}));

/* Wildkin: The Lost Pages - game data.
   Types, moves, creatures, the map, townsfolk and the story all live here as data,
   so later chapters (and more creatures) can be added without touching the engine.
   To add a creature: add a SPECIES entry (and a drawer in art.js, or it uses a
   simple fallback shape), then give it a row in a ZONES table or a story scene. */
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

/* The twelve pages of Gran's sketchbook. memory = what Ren remembers when the page comes back. */
const SPECIES = [
  { id: 'embit', name: 'Embit', type: 'sun', hp: 44, atk: 56, def: 40, spd: 62, rate: 0.55,
    blurb: 'A pocket-sized fluffball whose head tuft glows brighter when it is happy.',
    memory: 'Gran drew the first one on my seventh birthday, in candle smoke on a napkin. "Every fire starts small," she said. "Mind it, and it keeps you warm."',
    moves: ['nudge', 'flick'], learn: [[6, 'glow'], [11, 'sunburst']] },
  { id: 'mossling', name: 'Mossling', type: 'moss', hp: 52, atk: 46, def: 52, spd: 40, rate: 0.55,
    blurb: 'A soft mound of moss with a single sprout. It naps in sunny patches for hours.',
    memory: 'The summer I broke my arm, I drew this one left-handed. Gran said moss grows slowly, but it grows on anything. Even stone. Even sulky boys.',
    moves: ['nudge', 'leaf'], learn: [[6, 'rootrest'], [11, 'bramble']] },
  { id: 'puddlop', name: 'Puddlop', type: 'brook', hp: 50, atk: 48, def: 46, spd: 54, rate: 0.55,
    blurb: 'A jelly-soft hopper. After rain, dozens of them gather to sing on the reeds.',
    memory: 'A whole week of rain. We gave every puddle in her yard a name. This one was the puddle that could sing.',
    moves: ['nudge', 'splash'], learn: [[6, 'mist'], [11, 'undertow']] },
  { id: 'breezel', name: 'Breezel', type: 'gale', hp: 44, atk: 54, def: 38, spd: 74, rate: 0.55,
    blurb: 'A ribbon of a creature that rides the meadow wind. Hard to spot, harder to hold.',
    memory: 'Her kite got away from us on the hill. She laughed until she cried. "Some things are only ours while we are holding the string."',
    moves: ['nudge', 'gust'], learn: [[7, 'tailwind'], [11, 'whirl']] },
  { id: 'pebblit', name: 'Pebblit', type: 'stone', hp: 46, atk: 50, def: 66, spd: 30, rate: 0.5,
    blurb: 'A beetle in a pebble shell. It polishes the gem on its back with its front legs.',
    memory: 'Gran kept a jar of pebbles from every place she ever lived. I drew a beetle with a gem on its back, so the jar would have a guard.',
    moves: ['nudge', 'pebble'], learn: [[7, 'harden'], [12, 'rockslam']] },
  { id: 'thistlehog', name: 'Thistlehog', type: 'moss', hp: 54, atk: 58, def: 64, spd: 38, rate: 0.4,
    blurb: 'Its prickles flower purple in spring. It curls up and rolls away when startled.',
    memory: '"Prickly on the outside, flowers underneath." She said it about the hedgehog. I am fairly sure she meant me, at fourteen.',
    moves: ['nudge', 'leaf', 'harden'], learn: [[12, 'bramble']] },
  { id: 'reedfin', name: 'Reedfin', type: 'brook', hp: 50, atk: 60, def: 44, spd: 66, rate: 0.42,
    blurb: 'Walks on its front fins between ponds. Its whiskers taste the water for storms.',
    memory: 'Every August we fished off Marlo\'s pier and never caught a thing. So I drew a fish that would walk up and say hello.',
    moves: ['nudge', 'splash'], learn: [[9, 'tailwind'], [12, 'undertow']] },
  { id: 'cairnox', name: 'Cairnox', type: 'stone', hp: 72, atk: 72, def: 78, spd: 28, rate: 0.28,
    blurb: 'Patient as a hillside. Moss grows on its shoulders because it stands so still.',
    memory: 'After Grandpa died, Gran stood in the quarry for an hour without saying a word. That night I drew something patient enough to hold her up.',
    moves: ['pounce', 'pebble', 'harden'], learn: [[12, 'rockslam']] },
  { id: 'solune', name: 'Solune', type: 'sun', hp: 62, atk: 74, def: 56, spd: 80, rate: 0.2,
    blurb: 'A fox with a mane like the morning sun. Only ever seen in the early hours.',
    memory: 'She woke me at five to watch the sunrise from the grove. "You have to show up for the beautiful things, Ren. They do not wait."',
    moves: ['pounce', 'flick', 'sunburst'], learn: [[14, 'glow']] },
  { id: 'elderbark', name: 'Elderbark', type: 'moss', hp: 78, atk: 70, def: 72, spd: 46, rate: 0.18,
    blurb: 'The grove keeper. Its antlers are living branches that grow a new leaf each year.',
    memory: 'The oldest tree in the grove was planted by Gran\'s own mother. I gave it legs, so it could come and visit her.',
    moves: ['pounce', 'bramble', 'rootrest'], learn: [[15, 'harden']] },
  { id: 'tidewyrm', name: 'Tidewyrm', type: 'brook', hp: 70, atk: 76, def: 58, spd: 70, rate: 0.18,
    blurb: 'A lake serpent that surfaces after dark. Its crest glows like a lantern.',
    memory: 'Her story about the lake serpent who carries lost things back to shore. I asked if it was real. She said, "It is now. You drew it."',
    moves: ['pounce', 'splash', 'undertow'], learn: [[14, 'mist']] },
  { id: 'lumoth', name: 'Lumoth', type: 'gale', hp: 64, atk: 72, def: 60, spd: 82, rate: 0.6,
    blurb: 'Its wings hold a soft light. Travellers who follow one never get lost.',
    memory: 'The last page. I drew it in the hospital hallway the night she died. A moth that carries a light, so she would never get lost in the dark. I think I drew it for me.',
    moves: ['gust', 'whirl', 'tailwind', 'glow'], learn: [] },
];
const SPECIES_BY_ID = Object.fromEntries(SPECIES.map((s, i) => [s.id, Object.assign(s, { no: i + 1 })]));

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

/* Encounter zones: tile -> rows of [species, weight, minLv, maxLv, phases (optional)].
   A species with no row anywhere (Lumoth) can only be met in a story scene. */
const ZONES = {
  ',': { name: 'Meadow', table: [
    ['breezel', 30, 2, 5], ['mossling', 18, 3, 5], ['pebblit', 6, 2, 3], ['puddlop', 8, 3, 5],
    ['embit', 18, 3, 5, ['evening', 'night']], ['thistlehog', 8, 4, 6]] },
  ';': { name: 'Reeds', table: [
    ['puddlop', 34, 4, 7], ['reedfin', 36, 5, 8], ['breezel', 10, 5, 7],
    ['tidewyrm', 14, 9, 11, ['evening', 'night']]] },
  '%': { name: 'Quarry', table: [
    ['pebblit', 40, 5, 8], ['cairnox', 22, 7, 10], ['embit', 22, 6, 8], ['thistlehog', 10, 6, 8]] },
  '"': { name: 'Old Grove', table: [
    ['thistlehog', 26, 8, 11], ['mossling', 18, 8, 10], ['cairnox', 12, 9, 11],
    ['elderbark', 16, 11, 13], ['solune', 30, 11, 13, ['morning']]] },
};

/* ---------------- the map ----------------
   T tree   . grass   , meadow grass   ; reeds   " ferns   % quarry gravel   ~ water   : path
   f flowers   R rock   H building   D door   W hearthstone   S sign   b boardwalk   g grove floor
   F fence   E hedge   L lamp post   B bench   P gate pillar   O fountain   G greenhouse
   h hill grass   ^ hill steps (open once the story allows)
   Each region has its own small builder so the map is easy to extend. */
const MAP_W = 64, MAP_H = 52;

function makePainter(seed0) {
  let seed = seed0;
  const m = [];
  for (let j = 0; j < MAP_H; j++) m.push(new Array(MAP_W).fill('.'));
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const inside = (x, y) => y >= 0 && y < MAP_H && x >= 0 && x < MAP_W;
  const set = (x, y, c) => { if (inside(x, y)) m[y][x] = c; };
  const rect = (x, y, w, h, c) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c);
  };
  const sprinkle = (x, y, w, h, n, chars) => {
    for (let k = 0; k < n; k++) {
      const i = x + Math.floor(rnd() * w), j = y + Math.floor(rnd() * h);
      if (m[j][i] === '.') m[j][i] = chars[Math.floor(rnd() * chars.length)];
    }
  };
  return { m, rnd, set, rect, sprinkle };
}

function buildBorderAndGrove(P) {
  P.rect(0, 0, MAP_W, 2, 'T'); P.rect(0, MAP_H - 2, MAP_W, 2, 'T');
  P.rect(0, 0, 2, MAP_H, 'T'); P.rect(MAP_W - 2, 0, 2, MAP_H, 'T');
  // Old Grove, walled in by trees, one gate on its east side (x 21, y 11 to 13)
  P.rect(2, 2, 20, 18, 'T');
  P.rect(3, 3, 18, 16, 'g');
  for (let j = 3; j < 19; j++) {
    for (let i = 3; i < 21; i++) {
      const r = P.rnd();
      if (r < 0.55) P.set(i, j, '"'); else if (r < 0.63) P.set(i, j, 'T');
    }
  }
  P.rect(21, 11, 1, 3, 'g'); P.rect(17, 10, 4, 5, '"');
  P.rect(8, 8, 3, 3, 'g'); P.set(9, 9, 'T'); // the oldest tree, in a little clearing
}

function buildHillMeadowLake(P) {
  // Lantern Hill, Gran's bench at the top, steps at the bottom
  P.rect(24, 2, 16, 8, 'T');
  P.rect(26, 3, 12, 5, 'h');
  P.set(28, 4, 'L'); P.set(35, 4, 'L');
  P.set(31, 4, 'B'); P.set(32, 4, 'B');
  P.rect(27, 6, 2, 1, 'f'); P.rect(35, 6, 2, 1, 'f');
  P.rect(31, 7, 2, 1, 'h'); P.rect(31, 8, 2, 1, '^');
  // Breezy Meadow
  P.rect(23, 13, 7, 4, ','); P.rect(35, 11, 6, 4, ','); P.rect(25, 19, 5, 3, ','); P.rect(36, 18, 5, 3, ',');
  P.sprinkle(22, 10, 21, 13, 26, 'ffffR');
  // the lake, with a ring of reeds and a pier
  const cx = 53, cy = 11, rx = 6.6, ry = 7.6;
  for (let j = 2; j < 24; j++) {
    for (let i = 43; i < MAP_W - 2; i++) {
      const d = ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2;
      if (d < 1) P.set(i, j, '~'); else if (d < 1.85) P.set(i, j, ';');
    }
  }
  P.rect(53, 15, 1, 5, 'b');
}

function buildStreamAndQuarry(P) {
  // Millbrook: a stream down the west side, crossed by a boardwalk
  for (let j = 21; j < 49; j++) {
    const x = 7 + Math.round(Math.sin(j * 0.35) * 1.5);
    P.rect(x - 2, j, 2, 1, ';'); P.rect(x, j, 2, 1, '~'); P.rect(x + 2, j, 2, 1, ';');
  }
  P.rect(4, 30, 10, 1, 'b');
  // the quarry, entered from the end of main street
  P.rect(50, 27, 12, 23, 'T');
  P.rect(51, 28, 10, 20, '%');
  for (let k = 0; k < 22; k++) {
    const i = 51 + Math.floor(P.rnd() * 10), j = 29 + Math.floor(P.rnd() * 18);
    if (P.m[j][i] === '%') P.set(i, j, 'R');
  }
  P.rect(50, 29, 2, 2, '%');
}

function buildRoadsAndTown(P) {
  P.rect(31, 9, 2, 40, ':');   // the long road, hill to campus
  P.rect(12, 29, 40, 2, ':');  // main street, mill to quarry
  P.rect(33, 21, 21, 1, ':');  // lake road
  P.set(53, 20, ':');
  P.rect(22, 12, 9, 1, ':');   // grove road
  P.rect(12, 34, 36, 1, ':');  // back lane
  P.rect(26, 24, 11, 5, ':');                     // the square
  P.rect(28, 25, 2, 2, 'W');                      // Hearthstone
  P.set(35, 25, 'B');
  const lamps = [[18, 28], [25, 28], [37, 28], [46, 28], [29, 32], [34, 32]];
  for (let k = 0; k < lamps.length; k++) P.set(lamps[k][0], lamps[k][1], 'L');
  P.rect(14, 22, 5, 1, 'f'); P.rect(40, 23, 4, 1, 'f');
}

function buildCampus(P) {
  P.rect(13, 36, 37, 1, 'E'); P.rect(30, 36, 4, 1, ':'); P.set(29, 36, 'P'); P.set(34, 36, 'P');
  P.rect(13, 37, 1, 13, 'E'); P.rect(49, 37, 1, 13, 'E');
  P.rect(18, 42, 13, 1, ':'); P.rect(33, 42, 11, 1, ':'); P.rect(18, 47, 14, 1, ':');
  P.rect(26, 44, 2, 2, 'O');                      // fountain
  const lamps = [[25, 38], [37, 38], [25, 48], [37, 48], [15, 40], [46, 44]];
  for (let k = 0; k < lamps.length; k++) P.set(lamps[k][0], lamps[k][1], 'L');
  P.set(28, 39, 'B'); P.set(35, 39, 'B'); P.set(36, 45, 'B');
  P.rect(39, 44, 6, 3, ','); // the wild corner of the campus lawn
}

/* Buildings: the map paints them, the renderer draws them, doors open them. */
const BUILDINGS = [
  { id: 'mill', x: 10, y: 23, w: 4, h: 3, door: [11, 25], roof: '#7d6b5c' },
  { id: 'pip', x: 14, y: 25, w: 4, h: 3, door: [15, 27], roof: '#4f7fc4' },
  { id: 'bakery', x: 19, y: 25, w: 5, h: 3, door: [21, 27], roof: '#c4574f' },
  { id: 'library', x: 38, y: 25, w: 6, h: 3, door: [40, 27], roof: '#6a4f8a' },
  { id: 'marta', x: 18, y: 31, w: 4, h: 3, door: [19, 33], roof: '#c98a3a' },
  { id: 'marlo', x: 24, y: 31, w: 4, h: 3, door: [25, 33], roof: '#3f8f8a' },
  { id: 'bram', x: 36, y: 31, w: 4, h: 3, door: [37, 33], roof: '#6f8f5a' },
  { id: 'nadia', x: 42, y: 31, w: 4, h: 3, door: [43, 33], roof: '#8a5bb8' },
  { id: 'science', x: 17, y: 38, w: 8, h: 4, door: [20, 41], roof: '#5a6a8a' },
  { id: 'dorm', x: 38, y: 38, w: 7, h: 4, door: [41, 41], roof: '#b0504a' },
  { id: 'greenhouse', x: 17, y: 44, w: 7, h: 3, door: [20, 46], roof: '', glass: true },
];

function paintBuildings(P) {
  for (let k = 0; k < BUILDINGS.length; k++) {
    const b = BUILDINGS[k];
    P.rect(b.x, b.y, b.w, b.h, b.glass ? 'G' : 'H');
    P.set(b.door[0], b.door[1], 'D');
  }
}

function buildDetails(P) {
  const clumps = [[6, 14], [44, 27], [15, 48], [46, 48]];
  for (let k = 0; k < clumps.length; k++) P.rect(clumps[k][0], clumps[k][1], 2, 2, 'T');
  const signs = Object.keys(SIGNS);
  for (let k = 0; k < signs.length; k++) {
    const xy = signs[k].split(',');
    P.set(+xy[0], +xy[1], 'S');
  }
  // every jar cache sits on open ground in its own region
  for (let k = 0; k < CACHES.length; k++) {
    const c = CACHES[k];
    const floor = { T: c.x < 22 && c.y < 20 ? '"' : '.', R: '%' }[P.m[c.y][c.x]];
    if (floor) P.set(c.x, c.y, floor);
  }
}

function buildMap() {
  const P = makePainter(7);
  buildBorderAndGrove(P);
  buildHillMeadowLake(P);
  buildStreamAndQuarry(P);
  buildRoadsAndTown(P);
  buildCampus(P);
  paintBuildings(P);
  buildDetails(P);
  return P.m;
}

/* Fixed places and story thresholds for chapter 1. */
const WORLD = {
  start: { x: 20, y: 42, dir: 0 },     // outside the Science Hall
  hearth: { x: 28, y: 27, dir: 3 },    // in front of the Hearthstone
  gate: { x: 21, y0: 11, y1: 13 },     // the Old Grove gate (closed until Bram opens it)
  bench: [[31, 4], [32, 4]],           // Gran's bench on Lantern Hill
  gateNeeds: 4,                        // kinds caught before Bram opens the grove
  finaleNeeds: 11,                     // kinds caught before the hill steps open
  startClock: 7 * 60 + 30,
  starters: ['embit', 'mossling', 'puddlop'],
  starterLevel: 5,
  finaleSpecies: 'lumoth',
  finaleLevel: 12,
  maxParty: 6,
  maxLevel: 50,
  topUpJars: 10,
  solid: 'T~HDWSRFELBPOG',
};

const SIGNS_DATA = {
  '30,23': ['Thistledown Square', 'The Hearthstone has warmed travellers for three hundred years. Rest beside it and your team recovers.'],
  '23,11': ['The Old Grove', 'Protected woodland. Please ask the groundskeeper before entering.'],
  '34,20': ['Lake Road', 'Marlo\'s pier. Night fishing by permit only. (There is no permit. Marlo made the sign.)'],
  '33,9': ['Lantern Hill', 'In memory of those who climbed it with us.'],
  '48,28': ['Old Quarry', 'Loose stones. Watch your step, and watch for anything that watches back.'],
  '28,35': ['Thistledown College', 'Founded on the bank of the Millbrook. "Make, and be made by making."'],
  '13,28': ['Millbrook Mill', 'Closed for repairs since 1987.'],
};

// one-time jar caches hidden around the map
const CACHES_DATA = [
  { id: 'c1', x: 40, y: 12, jars: 3 }, { id: 'c2', x: 4, y: 45, jars: 3 }, { id: 'c3', x: 59, y: 46, jars: 3 },
  { id: 'c4', x: 5, y: 4, jars: 4 }, { id: 'c5', x: 44, y: 46, jars: 2 }, { id: 'c6', x: 36, y: 3, jars: 2 },
];

// door interactions: name shown, and what happens
const DOORS = {
  '21,27': { name: 'Bakery', kind: 'bakery' },
  '15,27': { name: 'Pip\'s house', text: ['A note on the door in crayon: "GONE TO SEE BREEZEL. BACK FOR DINNER. -PIP"'] },
  '40,27': { name: 'Library', text: ['The library smells of dust and lemon polish. Nadia\'s desk lamp is still on.'] },
  '19,33': { name: 'Marta\'s house', text: ['A wreath of dried wheat hangs on the door. Two names are painted on the mailbox. One has faded.'] },
  '25,33': { name: 'Marlo\'s house', text: ['Fishing nets drying on the porch. A child\'s drawing of a sea serpent is taped inside the window.'] },
  '37,33': { name: 'Bram\'s cottage', text: ['Bram\'s cottage. Through the window: a photo on the mantel of two young people on Lantern Hill.'] },
  '43,33': { name: 'Nadia\'s flat', text: ['Stacks of books by the door. Someone has been reading about the town\'s history.'] },
  '20,41': { name: 'Science Hall', text: ['The lab door is taped off. Through the glass you can see the overturned culture flask, still faintly glowing.'] },
  '41,41': { name: 'Your dorm', kind: 'dorm' },
  '20,46': { name: 'Greenhouse', text: ['Warm, wet air. Tomatoes, orchids, and Professor Varga\'s secret lemon tree.'] },
  '11,25': { name: 'Old mill', text: ['Boarded up. Someone has carved "A + B" into the door frame, a long time ago.'] },
};

/* ---------------- townsfolk ----------------
   sched: where each person is in each part of the day ([x, y, facing]); null = at home.
   talk(g, phase, api) returns lines. "Name: text" lines are spoken; others are narration.
   api.flag(k) / api.set(k) read and write story flags; api.jars(n) gives Glow Jars. */
const NPCS = [
  {
    id: 'ilse', name: 'Prof. Varga', body: '#4a5a8a', hat: '#d8dbe6',
    sched: { morning: [22, 43, 0], afternoon: [41, 28, 3], evening: [21, 48, 3], night: null },
    talk(g, ph, api) {
      if (!api.flag('metIlse')) {
        api.set('metIlse'); api.jars(10);
        return [
          'Prof. Varga: Ren. I got your message at four in the morning. I have read it six times.',
          'Prof. Varga: The culture was never meant to touch ink. Let alone your grandmother\'s ink.',
          'Ren: They are her drawings, Professor. Our drawings. Twelve of them. They walked off the page.',
          'Prof. Varga: Then they are made of the same culture as these. Take them.',
          'You received 10 Glow Jars.',
          'Prof. Varga: A tired creature will settle into a jar on its own. Weaken one gently, then throw. Do not hurt them more than you must.',
          'Prof. Varga: And Ren... keep this quiet. If the Dean hears "living specimens", nobody will ask whether they are frightened.',
        ];
      }
      const c = g.caught.size;
      if (c >= WORLD.finaleNeeds && !api.flag('ending')) return ['Prof. Varga: Eleven. Only the last page is still out there.', 'Prof. Varga: Your grandmother used to walk up Lantern Hill at night. I always wondered what she was looking for.'];
      if (api.flag('ending')) return ['Prof. Varga: Those torn pages at the back of the book. I knew her handwriting before I knew yours, Ren.', 'Prof. Varga: Not today. Ask me again when you are ready to hear it. When I am ready to say it.'];
      if (c >= 8 && !api.flag('ilseSecret')) {
        api.set('ilseSecret');
        return ['Prof. Varga: You know, I studied under your grandmother. Fifty years ago, before she left the college.', 'Prof. Varga: She never told you? No. She never told anyone why she left.', 'Prof. Varga: Go on. You have pages to find.'];
      }
      const byPhase = {
        morning: ['Prof. Varga: The lab is sealed until we know what that culture does in daylight. Bring me notes, not excuses.'],
        afternoon: ['Prof. Varga: Thirty-one years in that lab, and the most important thing I ever made was a mistake. Remember that the next time you are ashamed of one.'],
        evening: ['Prof. Varga: My lemon tree. Planted the year I got tenure. It has outlived two Deans and one husband.'],
      };
      return byPhase[ph] || ['Prof. Varga: Go and sleep, Ren.'];
    },
  },
  {
    id: 'jules', name: 'Jules', body: '#e07a3f', hat: '#2b2140',
    sched: { morning: [42, 43, 1], afternoon: [29, 41, 0], evening: [23, 28, 1], night: [42, 43, 1] },
    talk(g, ph, api) {
      const c = g.caught.size;
      if (!api.flag('metJules')) {
        api.set('metJules');
        return [
          'Jules: There you are. You didn\'t come home again. That\'s four nights.',
          'Ren: I was at the lab. It\'s... a long story.',
          'Jules: It is always a long story with you lately. I told Dr. Osei you had the flu. That is my last lie for you, Ren.',
          'Jules: Open mic at the bakery on Friday. I\'m playing. You could come. You used to come.',
        ];
      }
      if (c >= 8 && !api.flag('julesTalk')) {
        if (ph !== 'evening') return ['Jules: Come find me at the bakery tonight. I want to talk. Properly.'];
        api.set('julesTalk'); api.jars(5);
        return [
          'Jules: So. "A long story." I saw you in the meadow throwing jars at a moss ball.',
          'Ren: They are Gran\'s. Our drawings. I spilled the culture on the sketchbook and they came alive.',
          'Jules: ...',
          'Jules: Okay. That is insane. But it is the first thing you have told me since the funeral that wasn\'t "I\'m fine."',
          'Jules: I swiped these from the lab. Don\'t tell Varga. And Ren, you don\'t have to do every hard thing alone.',
          'You received 5 Glow Jars.',
        ];
      }
      if (api.flag('ending')) return ['Jules: I wrote a song about a moth. Don\'t laugh. Okay, you can laugh a little.', 'Jules: It\'s good to have you back.'];
      const byPhase = {
        morning: ['Jules: I am not a morning person. I am a "three coffees and a minor crisis" person.'],
        afternoon: ['Jules plays a few chords, stops, and starts again.', 'Jules: New song. It\'s about missing someone who is standing right next to you. No reason.'],
        evening: ['Jules: Marta lets me practise here if I sweep up after. Best deal in Thistledown.'],
        night: ['Jules: Your bed is still made. You know that, right? It is just sitting there. Being a bed.'],
      };
      return byPhase[ph];
    },
  },
  {
    id: 'marta', name: 'Marta', body: '#d4a373', hat: '#f2efe6',
    sched: { morning: [22, 28, 3], afternoon: [33, 26, 1], evening: [20, 34, 3], night: null },
    talk(g, ph, api) {
      if (!api.flag('metMarta')) {
        api.set('metMarta');
        return [
          'Marta: Ren Adair! You look like a loaf that forgot to rise. Eat something.',
          'Marta: Strange thing. My oven has been warm every morning this week, and I have not lit it once.',
          'Marta: Something in there hums when I sing. Is that your doing? You have that look your grandmother had.',
        ];
      }
      if (!g.caught.has('embit')) {
        return ['Marta: The oven is warm again. Whatever it is, it likes the evenings best, when the street goes quiet.', 'Marta: Be gentle with it. It has been good company.'];
      }
      if (!api.flag('martaEmbit')) {
        api.set('martaEmbit');
        return [
          'Marta: The oven went cold this morning. So you found it.',
          'Marta: My Tomas used to keep that oven lit for me before dawn, thirty years. Since he passed, I light it myself.',
          'Marta: For one week, someone else kept it warm. That was nice. That was very nice.',
          'Marta: Bring it by sometime. I will save it the crusts.',
        ];
      }
      const byPhase = {
        morning: ['Marta: Rye, seeded, and a lemon cake for the professor, who will pretend it is not for her.'],
        afternoon: ['Marta: Market day. I sell bread and I collect gossip. The gossip is free, the bread is not.'],
        evening: ['Marta: I walk past Tomas\'s bench every evening. Sometimes I tell him what the town has been up to.'],
      };
      return byPhase[ph];
    },
  },
  {
    id: 'bram', name: 'Bram', body: '#6f8f5a', hat: '#a8a29a', gate: true, afterGate: [22, 14, 3],
    sched: { morning: [22, 12, 1], afternoon: [22, 12, 1], evening: [22, 12, 1], night: [22, 12, 1] },
    talk(g, ph, api) {
      api.set('metBram');
      if (!g.gateOpen) {
        if (g.caught.size >= WORLD.gateNeeds) {
          api.openGate();
          return [
            'Bram: Four of them, in jars, and none of them hurt. Hm.',
            'Bram: Your grandmother and I used to come here when we were your age. She drew the old trees. I pretended to be interested in birds.',
            'Bram: Go on in. Mind the ferns, and mind the oldest tree. It minds you back.',
          ];
        }
        return [
          'Bram: The grove is closed, lad. Something big has been walking in there at night. Antlers like branches.',
          'Bram: Show me you can handle the small ones first. Come back when you have caught ' + WORLD.gateNeeds + ' kinds. You have ' + g.caught.size + '.',
        ];
      }
      if (g.caught.has('elderbark') && !api.flag('bramTree')) {
        api.set('bramTree');
        return ['Bram: The old tree has stopped walking about at night. Quiet in there now. I almost miss the creaking.'];
      }
      if (api.flag('ending')) return ['Bram: She would have liked seeing you up on that hill.', 'Bram: I still have the bird book. Never did learn a single bird.'];
      if (api.flag('bramTree')) return ['Bram: Quiet in the grove these nights. The ferns are coming back where the big one used to walk.'];
      return ['Bram: The grove is all yours. Something with antlers still walks in there at night. Some say a sun-fox runs there at dawn, but I am never up that early.'];
    },
  },
  {
    id: 'marlo', name: 'Marlo', body: '#b07a52', hat: '#2c6e8f',
    sched: { morning: [52, 21, 2], afternoon: null, evening: [52, 21, 2], night: [52, 21, 2] },
    talk(g, ph, api) {
      api.set('metMarlo');
      if (g.caught.has('tidewyrm') && !api.flag('marloSaw')) {
        api.set('marloSaw'); api.jars(4);
        return [
          'Marlo: Was that... I saw it. Out past the pier. A crest like a lantern.',
          'Marlo: Thirty-two years I have fished this lake for that serpent. My daughter drew it for me when she was six. She is forty now. Lives in the city.',
          'Marlo: I am going to call her tonight. First time in a long while. I will tell her it was real.',
          'You received 4 Glow Jars.',
        ];
      }
      if (api.flag('marloSaw')) return ['Marlo: She is coming to visit in spring. Bringing the grandkids. I am going to need a bigger boat. Or a smaller story.'];
      const byPhase = {
        morning: ['Marlo: Morning is for fish. Evening is for the other thing.', 'Marlo: Your gran and I never caught a single fish off this pier. Best summers of my life.'],
        evening: ['Marlo: Something big moves in the reeds after sundown. The water glows blue where it passes.', 'Marlo: Bring strong creatures if you go looking. It does not like being looked at.'],
        night: ['Marlo: Can\'t sleep. Never could, near the water. The reeds sing at night, did you know?'],
      };
      return byPhase[ph];
    },
  },
  {
    id: 'pip', name: 'Pip', body: '#e0a36b', hat: '#d9534f',
    sched: { morning: [30, 32, 0], afternoon: [27, 17, 0], evening: [27, 27, 0], night: null },
    talk(g, ph, api) {
      if (!api.flag('metPip')) {
        api.set('metPip');
        return [
          'Pip: Are you the jar person? Don\'t catch Breezel. Breezel is my friend.',
          'Ren: Which one is Breezel?',
          'Pip: The wind one! There are LOTS. But mine has a wonky tail.',
          'Pip: Okay, I will tell you a secret if you promise. Sun beats Moss. Moss beats Brook and Stone. Brook beats Sun and Stone. Stone beats Sun and Gale. Gale beats Moss. Now you know everything.',
        ];
      }
      if (g.caught.has('breezel') && !api.flag('pipPromise')) {
        api.set('pipPromise');
        return [
          'Pip: You caught a Breezel. Was it MY Breezel?',
          'Ren: I don\'t know, Pip. But I promise it is safe. Nobody is going to hurt it.',
          'Pip: ...Can I visit?',
          'Ren: Any time you want.',
          'Pip: Okay. Pinky promise. Pinky promises are forever, that is the law.',
        ];
      }
      const byPhase = {
        morning: ['Pip: Mum says I can go to the meadow after lunch if I eat my peas. I hid the peas. Is that the same?'],
        afternoon: ['Pip: Breezels like it when you spin around. Watch! ... I am dizzy now.'],
        evening: ['Pip: When I grow up I am going to be a jar person too. Or a dinosaur.'],
      };
      return byPhase[ph];
    },
  },
  {
    id: 'nadia', name: 'Nadia', body: '#7a5bb0', hat: '#1f1a2e',
    sched: { morning: [39, 28, 3], afternoon: [43, 28, 1], evening: [45, 22, 3], night: null },
    talk(g, ph, api) {
      if (!api.flag('metNadia')) {
        api.set('metNadia');
        return [
          'Nadia: You\'re Ada Adair\'s grandson. I\'m sorry. She used to come to the library every Thursday.',
          'Nadia: She was looking for something in the town archive. She never said what. Always the same box: 1974.',
        ];
      }
      if (g.caught.size >= 6 && !api.flag('nadiaArchive')) {
        api.set('nadiaArchive');
        return [
          'Nadia: I opened the 1974 box. I probably shouldn\'t have.',
          'Nadia: A newspaper clipping. "College lab fire. Research student resigns." No name, but there is a photo. She has your eyes.',
          'Nadia: And a note in the margin, in pencil: "Some things are better kept as drawings."',
          'Ren: Gran never told me she worked at the college.',
          'Nadia: Maybe she was waiting until you were ready. Or until she was.',
        ];
      }
      const byPhase = {
        morning: ['Nadia: Overdue: forty-one books. Seventeen of them are Professor Varga\'s. I have stopped sending letters.'],
        afternoon: ['Nadia: I am writing a history of Thistledown. Chapter one is three hundred years of bread, rain, and arguments about the bridge.'],
        evening: ['Nadia: I read by the lake when the light is like this. It makes even bad books feel important.'],
      };
      return byPhase[ph];
    },
  },
];

const STORY = {
  intro: [
    'Thistledown College, 2:14 in the morning.',
    'Ren Adair has slept in the biology lab every night since his grandmother\'s funeral.',
    'Her sketchbook lies open on the bench. Twelve creatures the two of them invented, summer after summer, since he was seven.',
    'He only meant to look at it. He did not mean to knock over the culture flask.',
    'The ink drank the light. The pages trembled. And one by one, the drawings climbed off the paper and out of the open window.',
    'All but three, still hiding under the bench.',
  ],
  goal(g, flag) {
    const c = g.caught.size;
    if (!flag('metIlse')) return 'Find Professor Varga by the Science Hall.';
    if (c < WORLD.gateNeeds) return 'Catch ' + WORLD.gateNeeds + ' kinds of creature. Try the meadow north of town.';
    if (!g.gateOpen) return 'Show Bram at the Old Grove gate that you caught ' + WORLD.gateNeeds + ' kinds.';
    if (c < 8) return 'Catch 8 kinds. The lake reeds, the quarry and the grove are open.';
    if (!flag('julesTalk')) return 'Jules wants to talk. Find them at the bakery in the evening.';
    if (c < WORLD.finaleNeeds) return 'Catch ' + WORLD.finaleNeeds + ' kinds. Some only come out at dawn or after dark.';
    if (!flag('ending')) return 'Climb Lantern Hill at night. The last page is waiting.';
    return 'Chapter 1 complete. Explore, train, and visit your friends.';
  },
  finale: {
    locked: ['Ren stops at the bottom of the steps.', 'Ren: Not yet. I have not been up there since... Not yet.'],
    notNight: ['Ren: Gran always came up here after dark. I should wait for the night.'],
    approach: [
      'The lanterns on the hill flicker on, one by one, though nobody lit them.',
      'On Gran\'s bench sits a moth the size of a cat, its wings full of soft light.',
      'Ren: Lumoth. Page twelve.',
      'Ren: I drew you in the hospital hallway. So she wouldn\'t get lost in the dark.',
      'The moth rises. It is not afraid. It is waiting to see if he is.',
    ],
    after: [
      'The jar glows warm in Ren\'s hands. Behind it, the sketchbook falls open to the inside back cover.',
      'There is writing there he has never seen. Gran\'s handwriting.',
      '"Ren. If you are reading this, you finally spilled something. Good. You always were too careful."',
      '"The drawings were never the point. The point was us, making something together at the kitchen table."',
      '"Keep making things. Look after them. And let them go when they need to go. That is the whole job. Love, Gran."',
      'Under the note, the stubs of torn pages. Twelve more. Ripped out a long time ago.',
    ],
    goodbye: 'Say goodbye to Gran?',
    choices: ['Not yet', 'Goodbye, Gran'],
    notYet: ['Ren sits on the bench a while longer. The hill will be here when he is ready.'],
    farewell: [
      'Ren: Goodbye, Gran. Thank you. For all of it.',
      'For the first time in weeks, he sleeps through the night.',
      'Somewhere in Thistledown, twelve torn pages are waiting. But that is a story for another chapter.',
    ],
  },
};

const SIGNS = SIGNS_DATA, CACHES = CACHES_DATA;

return {
  TYPES, CHART, effectiveness, MOVES, SPECIES, SPECIES_BY_ID, PHASES, PHASE_IDS, DAY_MINUTES, phaseAt,
  ZONES, MAP_W, MAP_H, buildMap, BUILDINGS, WORLD, SIGNS, CACHES, DOORS, NPCS, STORY,
};
}));

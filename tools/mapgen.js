'use strict';
/* Builds every map of Wildkin and writes them to js/maps.js as plain rows of
   characters, so the game ships the finished maps and never builds them at run time.
   Each outdoor map is painted with a few simple tools (rectangles, blobs, paths,
   stamps), then fixed spots (doors, signs, trainers) are placed by hand.
   Usage: node tools/mapgen.js   (then check the result with npm test) */
const fs = require('fs');
const path = require('path');

const MAX_POINTS = 64;

/* ---------- the painter ---------- */
function painter(w, h, seed, base) {
  const m = [];
  for (let y = 0; y < h; y++) m.push(new Array(w).fill(base));
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const P = {
    w, h, m, rnd, buildings: [], doors: [], signs: {}, spots: {},
    set(x, y, c) { if (inside(x, y)) m[y][x] = c; },
    get(x, y) { return inside(x, y) ? m[y][x] : 'T'; },
    rect(x, y, rw, rh, c) { for (let j = y; j < y + rh; j++) for (let i = x; i < x + rw; i++) P.set(i, j, c); },
    /** An ellipse of c. With only set, it paints over those characters alone. */
    blob(cx, cy, rx, ry, c, only) {
      for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) {
        for (let i = Math.floor(cx - rx); i <= Math.ceil(cx + rx); i++) {
          const d = ((i - cx) / rx) ** 2 + ((j - cy) / ry) ** 2;
          if (d <= 1 && (!only || only.includes(P.get(i, j)))) P.set(i, j, c);
        }
      }
    },
    /** A path of a given width through a list of points, joined by straight runs (x first, then y). */
    path(points, width, c) {
      for (let k = 0; k + 1 < points.length && k < MAX_POINTS; k++) {
        const [x0, y0] = points[k], [x1, y1] = points[k + 1];
        P.rect(Math.min(x0, x1), y0, Math.abs(x1 - x0) + width, width, c);
        P.rect(x1, Math.min(y0, y1), width, Math.abs(y1 - y0) + width, c);
      }
    },
    scatter(x, y, rw, rh, n, chars, on) {
      for (let k = 0; k < n; k++) {
        const i = x + Math.floor(rnd() * rw), j = y + Math.floor(rnd() * rh);
        if ((on || '.').includes(P.get(i, j))) P.set(i, j, chars[Math.floor(rnd() * chars.length)]);
      }
    },
    /** Paste rows of text; a space leaves the tile as it was. */
    stamp(x, y, lines) {
      for (let j = 0; j < lines.length; j++) for (let i = 0; i < lines[j].length; i++) if (lines[j][i] !== ' ') P.set(x + i, y + j, lines[j][i]);
    },
    /** A building with its door on the bottom row. to: the room the door leads to (or null for a locked door). */
    building(x, y, [bw, bh], doorDx, style, to, name) {
      P.rect(x, y, bw, bh, 'H');
      P.set(x + doorDx, y + bh - 1, 'D');
      P.buildings.push({ x, y, w: bw, h: bh, style });
      P.doors.push({ x: x + doorDx, y: y + bh - 1, to, name });
      if (P.get(x + doorDx, y + bh) === 'T') P.set(x + doorDx, y + bh, ':');
    },
    sign(x, y, id) { P.set(x, y, 'S'); P.signs[x + ',' + y] = id; },
    spot(id, x, y) { P.spots[id] = [x, y]; },
  };
  addEdges(P, w, h);
  return P;
}

/** The painter's tools for map edges: a ragged tree border, and gaps in it for routes. */
function addEdges(P, w, h) {
  const rnd = P.rnd;
  /** Ragged tree border: thick at least t, with some extra trees poking in. */
  P.border = function border(t) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const e = Math.min(x, y, w - 1 - x, h - 1 - y);
        if (e < t || (e === t && rnd() < 0.45)) P.set(x, y, 'T');
      }
    }
  };
  /** Clear a gap in the border for a route: len tiles wide, depth tiles deep. */
  P.open = function open(side, at, len, depth, c) {
    for (let k = 0; k < len; k++) {
      for (let d = 0; d < depth; d++) {
        if (side === 'n') P.set(at + k, d, c);
        if (side === 's') P.set(at + k, h - 1 - d, c);
        if (side === 'w') P.set(d, at + k, c);
        if (side === 'e') P.set(w - 1 - d, at + k, c);
      }
    }
  };
}

/* ---------- outdoor maps ---------- */
function campus() {
  const P = painter(36, 30, 11, '.');
  P.border(2);
  P.open('n', 17, 2, 3, ':');
  P.path([[17, 0], [17, 26]], 2, ':');
  P.path([[5, 23], [30, 23]], 2, ':');
  P.path([[9, 10], [9, 12], [17, 12]], 2, ':');
  P.rect(13, 12, 10, 5, '='); P.rect(17, 14, 2, 1, 'O');
  P.building(5, 5, [9, 5], 4, 'hall', 'lab', 'Science Hall');
  P.building(23, 4, [8, 5], 3, 'brick', null, 'Lecture Hall');
  P.building(22, 17, [9, 5], 4, 'dorm', 'dorm', 'Ashcombe Hall');
  P.rect(5, 17, 6, 4, 'G'); P.set(7, 20, 'D'); P.doors.push({ x: 7, y: 20, to: 'greenhouse', name: 'Greenhouse' });
  P.blob(28, 12.5, 4.2, 2.6, '~'); P.blob(28, 12.5, 5.4, 3.6, ';', '.');
  P.rect(3, 11, 6, 4, ','); P.rect(3, 25, 9, 2, ',');
  P.rect(13, 17, 1, 4, 'E'); P.rect(21, 17, 1, 4, 'E');
  P.stamp(14, 19, ['ff  ff', 'ff  ff']);
  P.set(16, 10, 'L'); P.set(19, 10, 'L'); P.set(16, 19, 'L'); P.set(19, 22, 'L'); P.set(12, 24, 'L'); P.set(24, 25, 'L');
  P.set(14, 12, 'B'); P.set(21, 12, 'B'); P.set(14, 16, 'B');
  P.sign(19, 3, 'campusGate'); P.sign(11, 10, 'labSign'); P.sign(27, 22, 'dormSign'); P.sign(12, 20, 'greenSign');
  P.set(29, 24, 'W'); P.set(8, 10, 'W');
  P.scatter(3, 3, 30, 24, 26, 'fffR');
  P.spot('start', 26, 23);
  return P;
}

function town() {
  const P = painter(44, 36, 23, '.');
  P.border(2);
  P.open('s', 21, 2, 3, ':'); P.open('n', 21, 2, 3, ':');
  P.open('w', 17, 2, 3, ':'); P.open('e', 17, 2, 3, ':');
  P.path([[21, 0], [21, 34]], 2, ':');
  P.path([[0, 17], [43, 17]], 2, ':');
  P.path([[4, 29], [39, 29]], 1, ':');
  P.rect(15, 20, 14, 6, '=');
  P.set(17, 21, 'L'); P.set(27, 21, 'L'); P.set(17, 24, 'L'); P.set(27, 24, 'L');
  P.rect(24, 22, 2, 1, 'O'); P.set(19, 22, 'W'); P.set(18, 25, 'B'); P.set(26, 25, 'B');
  P.building(6, 8, [9, 5], 4, 'bakery', 'bakery', 'Marta\'s Bakery');
  P.building(28, 8, [8, 5], 3, 'shop', 'store', 'Hollis Supply');
  P.building(31, 20, [9, 5], 4, 'library', 'library', 'Thistledown Library');
  P.building(4, 20, [6, 4], 3, 'house', 'piphouse', 'Pip\'s house');
  P.building(11, 21, [4, 4], 1, 'house2', null, 'Narrow house');
  P.building(3, 3, [6, 4], 2, 'house2', null, 'Blue house');
  P.building(36, 3, [5, 4], 2, 'house', null, 'Corner house');
  P.path([[10, 13], [10, 16]], 1, ':'); P.path([[31, 13], [31, 16]], 1, ':'); P.path([[5, 7], [5, 16]], 1, ':'); P.path([[38, 7], [38, 16]], 1, ':');
  P.path([[35, 25], [35, 28]], 1, ':'); P.path([[7, 24], [7, 28]], 1, ':'); P.path([[12, 25], [12, 28]], 1, ':');
  P.rect(11, 3, 8, 3, 'F'); P.rect(12, 4, 6, 1, 'f');
  P.rect(25, 3, 8, 4, ',');
  P.stamp(16, 14, ['EEEE']); P.stamp(24, 14, ['EEEE']); P.stamp(16, 15, ['ffff']); P.stamp(24, 15, ['ffff']);
  P.rect(3, 31, 16, 3, ','); P.blob(32, 32, 4, 1.6, '~'); P.blob(32, 32, 5, 2.2, ';', '.');
  P.sign(23, 3, 'townNorth'); P.sign(20, 20, 'townSquare'); P.sign(3, 15, 'townWest'); P.sign(40, 15, 'townEast'); P.sign(23, 33, 'townSouth');
  P.set(23, 30, 'B'); P.set(26, 30, 'B');
  P.scatter(3, 3, 38, 30, 26, 'fT', '.');
  P.spot('fromCampus', 21, 34);
  return P;
}

function meadowTerrain(P) {
  P.rect(3, 30, 14, 9, ','); P.rect(25, 31, 11, 8, ',');
  P.rect(4, 18, 11, 6, ','); P.rect(24, 17, 12, 8, ',');
  P.rect(8, 8, 9, 7, ','); P.rect(27, 4, 9, 6, ',');
  P.blob(10, 26.5, 3.5, 2, '~'); P.blob(10, 26.5, 4.6, 3, ';', '.,');
  P.stamp(3, 28, ['vvvvvvvvvvvvvv']); P.stamp(23, 29, ['vvvvvvvvvvvvvv']);
  P.stamp(23, 15, ['vvvvvvvvvvvv']); P.stamp(4, 16, ['vvvvvvvvvvvv']);
  P.blob(33, 7, 2.5, 2, 'h', ',.');
  P.scatter(3, 3, 34, 38, 40, 'ffR');
  P.scatter(3, 3, 34, 38, 22, 'T');
}

function meadow() {
  const P = painter(40, 44, 37, '.');
  P.border(2);
  P.open('s', 20, 2, 3, ':'); P.open('n', 19, 2, 3, ':');
  P.open('w', 20, 2, 3, ':'); P.open('e', 14, 2, 3, ':');
  meadowTerrain(P);
  P.path([[20, 43], [20, 34], [18, 34], [18, 26], [20, 26], [20, 20], [17, 20], [17, 11], [19, 11], [19, 0]], 2, ':');
  P.path([[0, 20], [17, 20]], 2, ':');
  P.path([[20, 14], [39, 14]], 2, ':');
  P.rect(19, 2, 2, 6, ':'); P.rect(18, 2, 1, 7, 'T'); P.rect(21, 2, 1, 7, 'T');
  P.stamp(19, 3, ['00']); P.stamp(19, 5, ['tt']);
  P.stamp(14, 23, ['ffff', 'f  f']); P.set(22, 22, 'W'); P.sign(21, 23, 'meadowRest');
  P.sign(22, 41, 'meadowSouth'); P.sign(21, 8, 'hillPath'); P.sign(3, 22, 'groveWay'); P.sign(36, 16, 'lakeWay');
  P.rect(30, 6, 1, 1, 'T'); P.spot('kiteTree', 30, 6); P.spot('breezel', 30, 8);
  P.rect(29, 7, 3, 3, 'h'); P.set(30, 6, 'T');
  P.spot('fromTown', 20, 42);
  return P;
}

function groveMaze(P) {
  P.path([[39, 20], [31, 20], [31, 12], [22, 12], [22, 6], [8, 6], [8, 14]], 2, 'g');
  P.path([[31, 20], [31, 28], [18, 28], [18, 35]], 2, 'g');
  P.path([[22, 12], [22, 20], [12, 20], [12, 26], [5, 26], [5, 31]], 2, 'g');
  P.path([[31, 24], [36, 24], [36, 31]], 2, 'g');
  P.path([[8, 14], [14, 14]], 2, 'g');
  P.blob(10, 18, 5, 3.6, 'g'); P.blob(26, 26, 4, 3, '"', 'T');
  P.blob(15, 9, 3, 2, '"', 'T'); P.blob(34, 15, 3, 3.5, '"', 'Tg');
  P.blob(6, 30, 2.6, 2.6, '"', 'Tg'); P.blob(35, 30, 2.6, 2.6, '"', 'Tg');
  P.scatter(3, 3, 34, 30, 60, '"', 'g');
}

function grove() {
  const P = painter(40, 36, 51, 'T');
  groveMaze(P);
  P.open('e', 20, 2, 3, 'g'); P.open('s', 18, 2, 2, 'g');
  P.stamp(36, 20, ['ll', 'll']);
  P.stamp(8, 16, ['  ZZ  ', '  ZZ  ']); P.spot('elderbark', 10, 19);
  P.building(24, 3, [6, 4], 2, 'cabin', 'warden', 'Warden\'s hut');
  P.rect(23, 7, 8, 1, 'g'); P.set(22, 6, 'W');
  P.sign(30, 19, 'groveSign'); P.sign(19, 29, 'groveSouth');
  P.stamp(36, 26, ['ll']); P.spot('groveCache', 36, 30);
  P.stamp(3, 30, ['ll']); P.stamp(18, 33, ['ll']);
  P.spot('fromMeadow', 38, 20); P.spot('teo2', 22, 14);
  return P;
}

function millbrook() {
  const P = painter(36, 32, 67, '.');
  P.border(2);
  P.open('e', 17, 2, 3, ':'); P.open('n', 18, 2, 3, ':');
  P.rect(14, 0, 4, 32, '~');
  P.rect(13, 2, 1, 28, ';'); P.rect(18, 2, 1, 28, ';');
  P.path([[35, 17], [22, 17], [22, 20], [19, 20]], 2, ':');
  P.rect(14, 20, 4, 2, 'b'); P.stamp(15, 20, ['xx', 'xx']);
  P.path([[13, 20], [8, 20], [8, 15]], 2, ':');
  P.building(4, 10, [8, 5], 4, 'mill', 'mill', 'Millbrook Mill');
  P.stamp(12, 11, ['V', 'V']);
  P.stamp(14, 27, ['ssss']); P.path([[19, 27], [26, 27]], 1, ':'); P.path([[5, 27], [12, 27]], 1, ':');
  P.path([[18, 0], [18, 5], [22, 5], [22, 17]], 2, ':');
  P.stamp(18, 2, ['tt']);
  P.building(25, 8, [6, 4], 3, 'house', null, 'Tanner cottage'); P.building(26, 21, [6, 4], 2, 'house2', null, 'Ferry cottage');
  P.rect(3, 22, 9, 4, ','); P.rect(24, 26, 8, 3, ','); P.rect(3, 4, 8, 4, ',');
  P.set(21, 18, 'W'); P.sign(24, 15, 'millSign'); P.sign(20, 22, 'bridgeSign'); P.sign(20, 3, 'groveNorth');
  P.scatter(3, 3, 30, 26, 24, 'ffT');
  P.spot('fromTown', 34, 17);
  return P;
}

function road() {
  const P = painter(40, 22, 79, '.');
  P.border(2);
  P.open('w', 10, 2, 3, ':'); P.open('e', 10, 2, 3, ':');
  P.rect(2, 2, 36, 2, 'C'); P.rect(2, 18, 36, 2, 'C');
  P.path([[0, 10], [12, 10], [12, 6], [26, 6], [26, 10], [39, 10]], 2, ':');
  P.rect(17, 4, 4, 14, '~'); P.rect(17, 6, 4, 2, 's');
  P.rect(3, 13, 12, 4, ','); P.rect(28, 13, 9, 4, ','); P.rect(22, 4, 2, 1, ',');
  P.stamp(4, 12, ['vvvvvvvvvvv']); P.stamp(28, 12, ['vvvvvvvvv']);
  P.sign(5, 8, 'roadSign'); P.sign(23, 8, 'fordSign');
  P.scatter(3, 4, 34, 14, 18, 'RRff');
  P.spot('fromTown', 1, 10);
  return P;
}

function quarry() {
  const P = painter(40, 36, 91, '%');
  P.border(2);
  P.open('w', 18, 2, 3, '%'); P.open('n', 24, 2, 3, '%');
  P.rect(2, 2, 36, 3, 'C'); P.rect(24, 2, 2, 3, '%');
  P.rect(2, 12, 14, 1, 'C'); P.rect(20, 12, 18, 1, 'C'); P.rect(16, 12, 4, 1, 'v');
  P.rect(2, 26, 10, 1, 'C'); P.rect(15, 26, 23, 1, 'C'); P.rect(12, 26, 3, 1, 'v'); P.rect(18, 26, 2, 1, ':');
  P.set(8, 5, 'K'); P.doors.push({ x: 8, y: 5, to: 'cave', name: 'Quarry cave' }); P.rect(6, 5, 2, 1, 'C'); P.rect(9, 5, 2, 1, 'C');
  P.rect(4, 7, 8, 4, '&'); P.rect(26, 7, 10, 4, '&'); P.rect(22, 15, 12, 6, '&'); P.rect(4, 28, 10, 5, '&'); P.rect(24, 28, 12, 5, '&');
  P.rect(16, 13, 4, 13, ':'); P.path([[0, 18], [16, 18]], 2, ':'); P.path([[18, 5], [18, 12]], 2, ':');
  P.path([[24, 0], [24, 10], [19, 10]], 2, '%');
  P.stamp(24, 3, ['00']);
  P.building(4, 15, [7, 4], 3, 'office', 'office', 'Quarry office');
  P.blob(32, 22, 3, 2, '~');
  P.scatter(3, 5, 34, 28, 40, 'R', '%&');
  P.sign(12, 20, 'quarrySign'); P.sign(10, 6, 'caveSign'); P.sign(27, 5, 'quarryNorth');
  P.spot('fromRoad', 1, 18);
  return P;
}

function lakeshore() {
  const P = painter(40, 34, 103, '.');
  P.border(2);
  P.open('w', 14, 2, 3, ':'); P.open('s', 24, 2, 3, ':');
  P.blob(22, 16, 12, 9, '~');
  P.blob(22, 16, 13.4, 10.2, '_', '.');
  P.blob(23, 15, 3.2, 2.2, ';', '~'); P.blob(23, 15, 1.6, 1, '_', ';');
  P.rect(11, 15, 9, 1, 's'); P.rect(26, 15, 8, 1, 's');
  P.path([[0, 14], [7, 14], [7, 5], [34, 5], [34, 8]], 2, ':');
  P.path([[24, 33], [24, 28], [8, 28], [8, 15]], 2, ':');
  P.rect(30, 26, 3, 4, 'b'); P.rect(30, 22, 1, 4, 'b');
  P.building(32, 27, [6, 4], 2, 'boathouse', 'boathouse', 'Boathouse');
  P.rect(31, 31, 2, 1, '.');
  P.rect(3, 7, 3, 6, ','); P.rect(3, 19, 4, 7, ','); P.rect(28, 3, 8, 2, ',');
  P.rect(36, 6, 2, 4, 'h'); P.spot('solune', 36, 7);
  P.sign(9, 12, 'lakeSign'); P.sign(26, 30, 'boatSign');
  P.set(11, 27, 'W');
  P.scatter(3, 3, 34, 28, 26, 'fT');
  P.spot('island', 23, 15); P.spot('fromMeadow', 1, 14);
  return P;
}

function hill() {
  const P = painter(26, 24, 117, 'h');
  P.border(2);
  P.open('s', 12, 2, 3, ':');
  P.path([[12, 23], [12, 15]], 2, ':');
  P.rect(12, 12, 2, 3, '^');
  P.rect(7, 4, 12, 8, 'h');
  P.set(12, 5, 'B'); P.set(13, 5, 'B');
  P.set(8, 5, 'L'); P.set(17, 5, 'L'); P.set(8, 10, 'L'); P.set(17, 10, 'L'); P.set(10, 14, 'L'); P.set(15, 14, 'L');
  P.rect(5, 12, 7, 1, 'v'); P.rect(14, 12, 7, 1, 'v');
  P.scatter(3, 3, 20, 18, 22, 'ff', 'h');
  P.sign(14, 19, 'hillSign');
  P.spot('lumoth', 12, 7); P.spot('teo3', 12, 17);
  return P;
}

/* ---------- rooms ---------- */
const ROOMS = {
  lab: ['##############', '#aaMa##jjIIIk#', '#++++++++++++#', '#+aa++aa++aa+#', '#++++++++++++#', '#+aa++aa+++p+#', '#++++++++++++#', '#k++++UU++++k#'],
  dorm: ['##########', '#q-n#jq-k#', '#q----q--#', '#--**----#', '#p-**--n-#', '#---UU---#'],
  greenhouse: ['############', '#pp+pp+pp+p#', '#++++++++++#', '#pp+pp+pp++#', '#++++++++++#', '#p++++UU++p#'],
  bakery: ['############', '#zz-kk-kkkp#', '#----------#', '#-cccccc---#', '#----------#', '#-nn----nn-#', '#p---UU---p#'],
  store: ['##########', '#kkk-kkkk#', '#--------#', '#-cccc---#', '#--------#', '#p--UU--p#'],
  library: ['##############', '#kkkk-kk-kkkk#', '#------------#', '#-kk-kk-kk-k-#', '#------------#', '#-nn--**--nn-#', '#p----UU----p#'],
  piphouse: ['##########', '#k-n-#q-p#', '#--------#', '#-**--n--#', '#---UU---#'],
  warden: ['##########', '#kk-q--zW#', '#--------#', '#-n----p-#', '#---UU---#'],
  mill: ['##############', '#yyy-~~~~-yyy#', '#----~~~~----#', '#-yy-~~~~-n--#', '#----~~~~----#', '#y-------k---#', '#-----UU-----#'],
  office: ['##########', '#kk-n-W-y#', '#--------#', '#-yy--n--#', '#---UU---#'],
  boathouse: ['############', '#yy-kk-n-W-#', '#----------#', '#~~~~bb----#', '#~~~~----y-#', '#----UU----#'],
};

function cave() {
  const P = painter(30, 24, 131, 'C');
  P.path([[14, 23], [14, 18], [6, 18], [6, 6], [14, 6]], 2, 'r');
  P.path([[14, 18], [24, 18], [24, 4], [17, 4]], 2, 'r');
  P.blob(16, 6, 3.4, 2.4, 'r'); P.spot('cairnox', 16, 5);
  P.rect(10, 10, 9, 5, 'r');
  P.stamp(10, 10, ['rrrrrrrrr', 'rrorrrorr', 'rCCuuuCCr', 'rCCrrrCCr', 'rCrrrrrCr']);
  P.rect(11, 15, 7, 2, 'r'); P.rect(13, 14, 3, 1, 'r'); P.spot('caveCache', 14, 16);
  P.path([[6, 12], [10, 12]], 1, 'r'); P.path([[18, 12], [24, 12]], 1, 'r');
  P.rect(14, 22, 2, 2, 'U');
  return P;
}

/* ---------- links between maps ---------- */
// [map A, side of A, first tile on A's edge, map B, first tile on B's edge, width]
const LINKS = [
  ['campus', 'n', 17, 'town', 21, 2],
  ['town', 'n', 21, 'meadow', 20, 2],
  ['town', 'w', 17, 'millbrook', 17, 2],
  ['town', 'e', 17, 'road', 10, 2],
  ['road', 'e', 10, 'quarry', 18, 2],
  ['meadow', 'w', 20, 'grove', 20, 2],
  ['meadow', 'e', 14, 'lakeshore', 14, 2],
  ['meadow', 'n', 19, 'hill', 12, 2],
  ['millbrook', 'n', 18, 'grove', 18, 2],
  ['quarry', 'n', 24, 'lakeshore', 24, 2],
];

function rows(P) { return P.m.map((r) => r.join('')); }

function build() {
  const outdoor = { campus: campus(), town: town(), meadow: meadow(), grove: grove(), millbrook: millbrook(), road: road(), quarry: quarry(), lakeshore: lakeshore(), hill: hill(), cave: cave() };
  const maps = {};
  const keys = Object.keys(outdoor);
  for (let i = 0; i < keys.length; i++) {
    const P = outdoor[keys[i]];
    maps[keys[i]] = { rows: rows(P), buildings: P.buildings, doors: P.doors, signs: P.signs, spots: P.spots };
  }
  const roomKeys = Object.keys(ROOMS);
  for (let i = 0; i < roomKeys.length; i++) maps[roomKeys[i]] = { rows: ROOMS[roomKeys[i]], buildings: [], doors: [], signs: {}, spots: {} };
  return maps;
}

function write() {
  const maps = build();
  const out = [];
  out.push('/* Wildkin: every map, as rows of characters. Made by tools/mapgen.js; edit that file and run it again. */');
  out.push('(function (root, factory) {');
  out.push('  \'use strict\';');
  out.push('  if (typeof module === \'object\' && module.exports) { module.exports = factory(); return; }');
  out.push('  root.WK = root.WK || {};');
  out.push('  root.WK.Maps = factory();');
  out.push('}(typeof globalThis !== \'undefined\' ? globalThis : this, function () {');
  out.push('  \'use strict\';');
  out.push('  const MAPS = {');
  const keys = Object.keys(maps);
  for (let i = 0; i < keys.length; i++) {
    const m = maps[keys[i]];
    out.push('    ' + keys[i] + ': {');
    out.push('      rows: [');
    for (let j = 0; j < m.rows.length; j++) out.push('        ' + JSON.stringify(m.rows[j]) + ',');
    out.push('      ],');
    out.push('      buildings: ' + JSON.stringify(m.buildings) + ',');
    out.push('      doors: ' + JSON.stringify(m.doors) + ',');
    out.push('      signs: ' + JSON.stringify(m.signs) + ',');
    out.push('      spots: ' + JSON.stringify(m.spots) + ',');
    out.push('    },');
  }
  out.push('  };');
  out.push('  const LINKS = ' + JSON.stringify(LINKS) + ';');
  out.push('  return { MAPS, LINKS };');
  out.push('}));');
  fs.writeFileSync(path.join(__dirname, '..', 'js', 'maps.js'), out.join('\n') + '\n');
  return maps;
}

if (require.main === module) {
  const maps = write();
  const show = process.argv[2];
  if (show && maps[show]) console.log(maps[show].rows.join('\n'));
  else console.log('Wrote js/maps.js with ' + Object.keys(maps).length + ' maps.');
}
module.exports = { build };

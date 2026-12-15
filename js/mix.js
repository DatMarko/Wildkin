/* Wildkin: how a merged creature looks. When one kind is merged into a different kind, the one that stays
   grows a trait of the other along its back (plates, moss, a frill, a feather crest, knobs, spikes, quills,
   a sail or a mane) and takes a few markings in the other's colours, so every pairing looks different.
   The trait is built as extra parts on the keeper's own body plan, placed on the line of its back, so it
   is shaded and outlined like the rest of the animal. Pure functions: runs in the browser and in Node. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./bodies.js'), require('./bodypaint.js'), require('./data.js'));
    return;
  }
  root.WK = root.WK || {};
  root.WK.Mix = factory(root.WK.Bodies, root.WK.BodyPaint, root.WK.Data);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Bodies, Paint, D) {
  'use strict';
  const BOX = 64, POINTS = 5, TOP = 3, LOW = 8, MAX_CACHE = 300;
  /* For each kind: [the ramp its trait is drawn in, the ramp for small details, the ramp for markings],
     as keys of that kind's own body plan. */
  const RAMPS = {
    embit: ['s', 'e', 'e'], mossling: ['m', 'w', 'm'], frillet: ['g', 'a', 'g'], breezel: ['w', 'c', 'w'],
    pebblit: ['s', 'q', 'q'], cairnox: ['i', 'l', 'l'], thistlehog: ['q', 't', 't'], reedfin: ['r', 'f', 'z'],
    solune: ['x', 'g', 'g'], tidewyrm: ['f', 'p', 'p'],
  };
  const cache = new Map();

  function check(cond, msg) { if (!cond) throw new Error('mix: ' + msg); }

  /** The top edge of a plan's painted shape at 64 pixels: for each column, the first row with paint, or -1. */
  function topEdge(pl) {
    const pic = Paint.paint(pl, BOX, {}), top = new Array(BOX).fill(-1);
    for (let x = 0; x < BOX; x++) {
      for (let y = 0; y < BOX; y++) {
        if (pic.data[(y * BOX + x) * 4 + 3]) { top[x] = y; break; }
      }
    }
    return top;
  }

  /** POINTS spots along the animal's back (behind the head, in front of the tail), in plan units. */
  function backLine(pl) {
    const top = topEdge(pl), cols = [];
    for (let x = 0; x < BOX; x++) if (top[x] >= 0) cols.push(x);
    check(cols.length > 4, 'the body is too small to carry a trait');
    const x0 = cols[0], w = cols[cols.length - 1] - x0, a = pl.at || [1, 0, 0], out = [];
    for (let i = 0; i < POINTS; i++) {
      // A plan whose back is not its top middle (a glider seen from the front, a coiled eel) names its back's columns.
      let bx = pl.back ? Math.round(pl.back[i]) : Math.round(x0 + w * (0.3 + 0.36 * i / (POINTS - 1)));
      for (let k = 0; k < BOX && top[bx] < 0; k++) bx += 1; // a gap in the shape: step forward to the body
      const px = (bx + 0.5 - BOX / 2 - a[1]) / a[0] + BOX / 2, py = (top[bx] + 0.5 - BOX - a[2]) / a[0] + BOX;
      out.push([px, Math.max(LOW, py)]); // a spot at the very top (an ear tip) is moved down onto the body
    }
    return out;
  }

  /** How tall a raised trait may be at a spot without leaving the picture's box. */
  const room = (p, want) => Math.max(2, Math.min(want, p[1] - TOP - 1));

  function thin(ramp, x, y, len, deg, w, opts) {
    const r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return ['P', ramp, [x - s * w, y + c * w, x + c * len, y + s * len, x + s * w, y - c * w], opts || { lit: 0.6 }];
  }

  /** A membrane along the back, highest in the middle and scalloped between its rays: a frill, a fin or a sail. */
  function membrane(ramp, pts, height) {
    const up = [], n = pts.length, h = (i) => room(pts[i], height * Math.sin(Math.PI * (i + 0.7) / (n + 0.4)));
    for (let i = 0; i < n; i++) {
      up.push(pts[i][0], pts[i][1] - h(i));
      if (i + 1 < n) up.push((pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2 - h(i) * 0.55);
    }
    const last = pts[n - 1], first = pts[0];
    return ['P', ramp, [first[0] - 1, first[1] + 3, ...up, last[0] + 1, last[1] + 3], { lit: 0.62 }];
  }

  /** Thin rays through a membrane, in the detail colour. */
  function rays(ramp, pts, height) {
    const out = [];
    for (let i = 0; i < pts.length; i++) out.push(thin(ramp, pts[i][0], pts[i][1] + 3, room(pts[i], height), 268, 0.7));
    return out;
  }

  /** The parts of one trait: behind (drawn first, so the body covers their roots) and front (on top). */
  function traitParts(trait, pts, A, B, dot) {
    const behind = [], front = [];
    for (let i = 0; i < pts.length; i++) {
      const [x, y] = pts[i];
      if (trait === 'plates') { front.push(['E', B, x, y + 3, 4.4, 1.8, 0, { clip: 1, noline: 1 }], ['E', A, x, y + 0.6, 4.6, 3, 0]); }
      if (trait === 'tufts') { front.push(['E', A, x, y - 0.4, 4, 3, 0]); if (i % 2 === 0) front.push(['D', dot, x - 1, y - 2.4, 2, 2]); }
      if (trait === 'knobs') front.push(['E', A, x, y - 0.6, 3.6, 3.4, 0]);
      if (trait === 'spikes') behind.push(['P', A, [x - 3, y + 3, x - 1.5, y - room(pts[i], 10), x + 2.5, y + 3], { lit: 0.6 }]);
      if (trait === 'quills') {
        for (let k = 0; k < 3; k++) behind.push(thin(A, x, y + 3, room(pts[i], 11), 226 + k * 14, 1.2));
        front.push(['D', dot, x - 4, y - room(pts[i], 8), 2, 2]);
      }
    }
    if (trait === 'fin') behind.push(membrane(A, pts, 10), ...rays(B, pts, 7));
    if (trait === 'sail') behind.push(membrane(A, pts, 14), ...rays(B, pts, 12));
    if (trait === 'crest') {
      for (let j = 2; j < pts.length; j++) {
        for (let k = 0; k < 3; k++) behind.push(thin(k % 2 ? B : A, pts[j][0], pts[j][1] + 2, room(pts[j], 12 - k * 2), 214 + k * 14, 1.5));
      }
    }
    if (trait === 'mane') {
      for (let i = 2; i < pts.length; i++) {
        behind.push(thin(A, pts[i][0], pts[i][1] + 3, room(pts[i], 12), 236, 2.2));
        behind.push(thin(B, pts[i][0] - 1, pts[i][1] + 2, room(pts[i], 8), 228, 1.1));
      }
    }
    return { behind, front };
  }

  /** A few markings on the flank, in the donor's colours, or where the plan says its flanks are. */
  function markings(M, pts, at) {
    const spots = at || [0, 2, 4].map((i) => [pts[i][0], pts[i][1] + 7]);
    return spots.map((p) => ['E', M, p[0], p[1], 3.4, 1.8, 18, { clip: 1, noline: 1 }]);
  }

  /**
   * The body plan of creature id carrying the traits of kind (a kind from D.MIXES, not its own).
   * The plan is the creature's own, with the donor's colours added and the trait's parts placed on its back.
   */
  function plan(id, kind) {
    const key = id + '|' + kind;
    if (cache.has(key)) return cache.get(key);
    const base = Bodies.PLANS[id], donor = Bodies.PLANS[kind], spec = D.MIXES[kind], keys = RAMPS[kind];
    check(base && donor && spec && keys, 'no traits for ' + kind + ' on ' + id);
    const ramps = Object.assign({}, base.ramps);
    for (let i = 0; i < keys.length; i++) ramps['X' + i] = donor.ramps[keys[i]];
    const pts = backLine(base), accent = donor.ramps[keys[1]];
    const t = traitParts(spec.trait, pts, 'X0', 'X1', accent[accent.length - 1]);
    const out = Object.assign({}, base, { ramps, parts: [...t.behind, ...base.parts, ...t.front, ...markings('X2', pts, base.marks)] });
    if (cache.size < MAX_CACHE) cache.set(key, out);
    return out;
  }

  return { plan, RAMPS, backLine };
}));

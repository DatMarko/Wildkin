/* Wildkin: paints a creature's pixel picture from a body plan.
   A body plan is a list of parts in a 64 x 64 box (feet near the bottom, facing right):
     ['E', ramp, cx, cy, rx, ry, turn, opts]   an egg or ellipse; turn is in degrees
     ['C', ramp, [x, y, r, x, y, r, ...], opts] a limb, neck or tail: round at each point, tapering between
     ['P', ramp, [x, y, x, y, ...], opts]       a flat plate, fin, wing, spine or ear
     ['D', '#rrggbb', x, y, w, h]               exact pixels for eyes, claws and glints
   Each ramp is three or four colours, dark to light. Every pixel is lit from the upper left,
   stepped onto its ramp, given a line where it sits in front of another part, and the whole
   shape gets a dark outline. opts: far (one step darker, for the far legs), clip (only over
   parts already drawn), noline (no inner line), lit (how bright a flat part is, 0 to 1).
   The same plan paints at any size, so a 24 pixel overworld picture and a 64 pixel battle
   picture come from one drawing. Pure functions: runs in the browser and in Node. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
    return;
  }
  root.WK = root.WK || {};
  root.WK.BodyPaint = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const BOX = 64;
  const MAX_SIZE = 128;
  const MAX_PARTS = 200;
  const LIGHT = norm3(-0.55, -0.7, 0.55);
  const SHADOW = [42, 36, 72];
  const COOL = [52, 40, 96];
  const WARM = [255, 246, 214];

  function norm3(x, y, z) {
    const l = Math.sqrt(x * x + y * y + z * z);
    return [x / l, y / l, z / l];
  }
  function hex(h) {
    return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  }
  function darker(c, f) { return [Math.round(c[0] * f), Math.round(c[1] * f), Math.round(c[2] * f * 1.08)]; }

  /** Light on a surface with this normal, turned into a 0 to 1 brightness. */
  function bright(nx, ny, nz) {
    const d = nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2];
    return Math.max(0, Math.min(1, (d + 0.3) / 1.15));
  }

  /** Brightness of an ellipse at a point, or -1 outside it. */
  function inEllipse(p, x, y) {
    const dx = x - p[2], dy = y - p[3], a = (p[6] || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const u = (dx * c + dy * s) / p[4], v = (-dx * s + dy * c) / p[5], d2 = u * u + v * v;
    if (d2 > 1) return -1;
    return bright(u * c - v * s, u * s + v * c, Math.sqrt(1 - d2) * 1.2);
  }

  /** Brightness of a tapering chain of round segments at a point, or -1 outside it. */
  function inChain(pts, x, y, minR) {
    let best = -1, bestDepth = -1;
    for (let i = 0; i + 5 < pts.length && i < 300; i += 3) {
      const ax = pts[i], ay = pts[i + 1], bx = pts[i + 3], by = pts[i + 4];
      const vx = bx - ax, vy = by - ay, len2 = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len2));
      const r = Math.max(minR, pts[i + 2] + (pts[i + 5] - pts[i + 2]) * t);
      const qx = x - (ax + vx * t), qy = y - (ay + vy * t), d = Math.sqrt(qx * qx + qy * qy);
      if (d > r) continue;
      const depth = 1 - d / r;
      if (depth <= bestDepth) continue;
      bestDepth = depth;
      best = bright(qx / r, qy / r, Math.sqrt(Math.max(0, 1 - (d / r) * (d / r))) * 1.2);
    }
    return best;
  }

  function inPolygon(pts, x, y) {
    let inside = false;
    const n = pts.length / 2;
    for (let i = 0, j = n - 1; i < n && i < 200; j = i++) {
      const xi = pts[i * 2], yi = pts[i * 2 + 1], xj = pts[j * 2], yj = pts[j * 2 + 1];
      if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  }

  function boxOf(p) {
    if (p[0] === 'E') { const r = Math.max(p[4], p[5]); return [p[2] - r, p[3] - r, p[2] + r, p[3] + r]; }
    const pts = p[2], step = p[0] === 'C' ? 3 : 2, b = [BOX, BOX, 0, 0];
    for (let i = 0; i < pts.length && i < 600; i += step) {
      const r = p[0] === 'C' ? pts[i + 2] + 1 : 0;
      b[0] = Math.min(b[0], pts[i] - r); b[1] = Math.min(b[1], pts[i + 1] - r);
      b[2] = Math.max(b[2], pts[i] + r); b[3] = Math.max(b[3], pts[i + 1] + r);
    }
    return b;
  }

  /** Brightness of part p at a point in box units, or -1 when the point is not on it. */
  function sample(p, x, y, minR, b) {
    if (p[0] === 'E') return inEllipse(p, x, y);
    if (p[0] === 'C') return inChain(p[2], x, y, minR);
    if (!inPolygon(p[2], x, y)) return -1;
    const o = p[3] || {}, fx = (x - b[0]) / Math.max(1, b[2] - b[0]), fy = (y - b[1]) / Math.max(1, b[3] - b[1]);
    const lit = o.lit === undefined ? 0.55 : o.lit;
    return Math.max(0, Math.min(1, lit + 0.3 * (0.5 - fy) + 0.12 * (0.5 - fx)));
  }

  function optsOf(p) { return (p[0] === 'E' ? p[7] : p[3]) || {}; }

  /** The ramp step for a brightness: clean bands, as on a handheld sprite. */
  function stepOf(ramp, t, far) {
    const n = ramp.length, f = t * n - (far ? 1 : 0);
    return Math.max(0, Math.min(n - 1, Math.floor(f)));
  }

  /* A plan may set at: [scale, dx, dy] to shrink or move the whole drawing, about the middle of the
     bottom edge, so a drawing that runs off the box can be fitted without moving every part. */
  function fitOf(plan) { const a = plan.at || [1, 0, 0]; return { s: a[0], dx: a[1], dy: a[2] }; }
  function toPlan(f, x, y) { return [(x - BOX / 2 - f.dx) / f.s + BOX / 2, (y - BOX - f.dy) / f.s + BOX]; }
  function toBox(f, x, y) { return [(x - BOX / 2) * f.s + BOX / 2 + f.dx, (y - BOX) * f.s + BOX + f.dy]; }

  /* ---------- soft groups: parts with the same opts.g melt into one shape, with no line between them ---------- */

  /** Signed distance from a point to an ellipse or chain part (negative inside), and the part's local thickness. */
  function dist(p, x, y, minR) {
    if (p[0] === 'E') {
      const dx = x - p[2], dy = y - p[3], a = (p[6] || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      const u = (dx * c + dy * s) / p[4], v = (-dx * s + dy * c) / p[5], r = Math.min(p[4], p[5]);
      return [(Math.sqrt(u * u + v * v) - 1) * r, r];
    }
    const pts = p[2];
    let best = 1e9, br = 1;
    for (let i = 0; i + 5 < pts.length && i < 300; i += 3) {
      const ax = pts[i], ay = pts[i + 1], vx = pts[i + 3] - ax, vy = pts[i + 4] - ay, len2 = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / len2));
      const r = Math.max(minR, pts[i + 2] + (pts[i + 5] - pts[i + 2]) * t), d = Math.hypot(x - ax - vx * t, y - ay - vy * t) - r;
      if (d < best) { best = d; br = r; }
    }
    return [best, br];
  }

  /** The melted field of a group at a point: distance, thickness, and which member is nearest. */
  function field(parts, members, x, y, minR, k) {
    let d = 1e9, r = 1, near = members[0], nd = 1e9;
    for (let m = 0; m < members.length && m < MAX_PARTS; m++) {
      const q = dist(parts[members[m]], x, y, minR);
      if (q[0] < nd) { nd = q[0]; near = members[m]; r = q[1]; }
      const h = Math.max(k - Math.abs(d - q[0]), 0) / k;
      d = Math.min(d, q[0]) - h * h * k / 4;
    }
    return { d, r, near };
  }

  /** How high the melted surface stands at a point: a round cross-section near the edge, flat on top. */
  function height(parts, members, x, y, minR, k) {
    const f = field(parts, members, x, y, minR, k);
    if (f.d >= 0) return 0;
    const depth = Math.min(1, -f.d / Math.max(1, f.r));
    return Math.sqrt(1 - (1 - depth) * (1 - depth)) * f.r;
  }

  function groupBox(parts, members) {
    const b = [BOX, BOX, 0, 0];
    for (let m = 0; m < members.length && m < MAX_PARTS; m++) {
      const q = boxOf(parts[members[m]]);
      b[0] = Math.min(b[0], q[0] - 2); b[1] = Math.min(b[1], q[1] - 2); b[2] = Math.max(b[2], q[2] + 2); b[3] = Math.max(b[3], q[3] + 2);
    }
    return b;
  }

  /** Paint a whole soft group as one shape, at the place of its first member. */
  function fillGroup(plan, size, g, members) {
    const f = fitOf(plan), k = size / BOX * f.s, kb = size / BOX, minR = 0.55 / k, parts = plan.parts, e = 1.1;
    const first = members[0], blend = optsOf(parts[first]).k || 3, b = groupBox(parts, members);
    const lo = toBox(f, b[0], b[1]), hi = toBox(f, b[2], b[3]);
    const x0 = Math.max(0, Math.floor(lo[0] * kb)), x1 = Math.min(size - 1, Math.ceil(hi[0] * kb));
    const y0 = Math.max(0, Math.floor(lo[1] * kb)), y1 = Math.min(size - 1, Math.ceil(hi[1] * kb));
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const q = toPlan(f, (x + 0.5) / kb, (y + 0.5) / kb), here = field(parts, members, q[0], q[1], minR, blend);
        if (here.d >= 0) continue;
        const hx = height(parts, members, q[0] + e, q[1], minR, blend) - height(parts, members, q[0] - e, q[1], minR, blend);
        const hy = height(parts, members, q[0], q[1] + e, minR, blend) - height(parts, members, q[0], q[1] - e, minR, blend);
        const n = norm3(-hx / (2 * e), -hy / (2 * e), 0.75), p = parts[here.near], i = y * size + x;
        g.owner[i] = first; g.line[i] = optsOf(parts[first]).noline ? 0 : 1;
        g.part[i] = here.near;
        g.step[i] = stepOf(g.ramps[p[1]], Math.max(0, Math.min(0.999, 0.52 - 0.6 * n[1] - 0.22 * n[0])), optsOf(p).far);
      }
    }
  }

  /** The members of each soft group, by group name, in plan order. */
  function groupsOf(parts) {
    const out = {};
    for (let pi = 0; pi < parts.length && pi < MAX_PARTS; pi++) {
      const gname = parts[pi][0] === 'D' ? undefined : optsOf(parts[pi]).g;
      if (gname === undefined || parts[pi][0] === 'P') continue;
      (out[gname] = out[gname] || []).push(pi);
    }
    return out;
  }

  /** Paint every non-pixel part onto the grid: which part owns each pixel, and its step on the part's ramp. */
  function fillParts(plan, size, g) {
    const f = fitOf(plan), k = size / BOX * f.s, kb = size / BOX, minR = 0.55 / k, parts = plan.parts, groups = groupsOf(parts);
    for (let pi = 0; pi < parts.length && pi < MAX_PARTS; pi++) {
      const p = parts[pi];
      if (p[0] === 'D') continue;
      const o = optsOf(p);
      if (o.g !== undefined && groups[o.g]) {
        if (groups[o.g][0] === pi) fillGroup(plan, size, g, groups[o.g]);
        continue;
      }
      const ramp = g.ramps[p[1]], b = boxOf(p), lo = toBox(f, b[0], b[1]), hi = toBox(f, b[2], b[3]);
      const x0 = Math.max(0, Math.floor(lo[0] * kb) - 1), x1 = Math.min(size - 1, Math.ceil(hi[0] * kb) + 1);
      const y0 = Math.max(0, Math.floor(lo[1] * kb) - 1), y1 = Math.min(size - 1, Math.ceil(hi[1] * kb) + 1);
      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const i = y * size + x;
          if (o.clip && g.owner[i] < 0) continue;
          const q = toPlan(f, (x + 0.5) / kb, (y + 0.5) / kb), t = sample(p, q[0], q[1], minR, b);
          if (t < 0) continue;
          g.owner[i] = pi; g.part[i] = pi; g.line[i] = o.noline ? 0 : 1;
          g.step[i] = stepOf(ramp, t, o.far);
        }
      }
    }
  }

  function filled(g, size, x, y) { return x >= 0 && y >= 0 && x < size && y < size && g.owner[y * size + x] >= 0; }

  /** Clean the silhouette: drop lone pixels that touch nothing side-on, fill one-pixel notches. */
  function tidy(size, g) {
    const N = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x;
        let n = 0, from = -1;
        for (let d = 0; d < 4; d++) {
          if (filled(g, size, x + N[d][0], y + N[d][1])) { n += 1; from = (y + N[d][1]) * size + x + N[d][0]; }
        }
        if (g.owner[i] >= 0 && n === 0) g.owner[i] = -1;
        else if (g.owner[i] < 0 && n >= 3 && from >= 0) {
          g.owner[i] = g.owner[from]; g.part[i] = g.part[from]; g.step[i] = g.step[from]; g.line[i] = g.line[from];
        }
      }
    }
  }

  /** Smooth the shading: a pixel whose step matches none of its four neighbours on the same part takes theirs. */
  function smooth(size, g) {
    const was = g.step.slice();
    for (let y = 1; y < size - 1; y++) {
      for (let x = 1; x < size - 1; x++) {
        const i = y * size + x, o = g.part[i], nb = [i - 1, i + 1, i - size, i + size];
        if (g.owner[i] < 0) continue;
        let same = 0, sum = 0, cnt = 0;
        for (let d = 0; d < 4; d++) {
          const j = nb[d];
          if (g.owner[j] < 0 || g.part[j] !== o) continue;
          cnt += 1; sum += was[j]; if (was[j] === was[i]) same += 1;
        }
        if (cnt >= 3 && same === 0) g.step[i] = Math.round(sum / cnt);
      }
    }
  }

  /** Light comes from the upper left, so a part in front throws a one-step shade on the part behind it. */
  function occlude(size, g) {
    const was = g.owner.slice();
    for (let y = 1; y < size; y++) {
      for (let x = 1; x < size; x++) {
        const i = y * size + x, a = was[i];
        if (a < 0 || g.step[i] === 0) continue;
        const up = was[i - size], ul = was[i - size - 1];
        if ((up > a && g.line[i]) || (ul > a && up > a)) g.step[i] -= 1;
      }
    }
  }

  /** Turn steps into colours, with a warm rim of light along the lit top and left edges. */
  function colourize(plan, size, g) {
    const parts = plan.parts;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const i = y * size + x, pi = g.owner[i];
        if (pi < 0) continue;
        const pp = parts[g.part[i]], key = pp[1], ramp = g.ramps[key], s = g.step[i];
        const rim = s >= ramp.length - 2 && (!filled(g, size, x, y - 1) || !filled(g, size, x - 1, y)) && !optsOf(pp).far;
        g.col[i] = rim ? g.hi[key] : ramp[s];
      }
    }
  }

  /** An outline around the whole shape in each part's darkest ink, and a softer line where a part sits in front of another. */
  function lines(size, g) {
    const out = g.col.slice();
    const N = [-1, 1, -size, size];
    for (let i = 0; i < size * size; i++) {
      const x = i % size;
      for (let n = 0; n < 4; n++) {
        const j = i + N[n];
        if (j < 0 || j >= size * size || (n === 0 && x === 0) || (n === 1 && x === size - 1)) continue;
        if (g.owner[i] >= 0 && g.line[i] && g.owner[j] >= 0 && g.owner[j] < g.owner[i]) { out[i] = g.seam[g.owner[i]]; break; }
        if (g.owner[i] < 0 && g.owner[j] >= 0) { out[i] = g.ink[g.owner[j]]; break; }
      }
    }
    g.col = out;
  }

  function dots(plan, size, g) {
    const f = fitOf(plan), kb = size / BOX, k = kb * f.s, parts = plan.parts;
    for (let pi = 0; pi < parts.length && pi < MAX_PARTS; pi++) {
      const p = parts[pi];
      if (p[0] !== 'D') continue;
      const c = hex(p[1]), w = Math.max(1, Math.round((p[4] || 1) * k)), h = Math.max(1, Math.round((p[5] || 1) * k));
      const at = toBox(f, p[2], p[3]), x0 = Math.round(at[0] * kb), y0 = Math.round(at[1] * kb);
      for (let y = y0; y < y0 + h && y < size; y++) {
        for (let x = x0; x < x0 + w && x < size; x++) if (x >= 0 && y >= 0) g.col[y * size + x] = c;
      }
    }
  }

  function mixRgb(a, b, t) { return [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * t)); }

  /** A ramp read from a plan, nudged the way a pixel artist shifts hue: shade toward cool violet, light toward warm. */
  function rampOf(list) {
    const raw = list.map(hex), n = raw.length;
    return raw.map((c, i) => (i === 0 ? mixRgb(c, COOL, 0.14) : i === n - 1 ? mixRgb(c, WARM, 0.1) : c));
  }

  function setup(plan, size) {
    const ramps = {}, hi = {}, keys = Object.keys(plan.ramps), n = size * size;
    for (let i = 0; i < keys.length && i < 40; i++) {
      const r = rampOf(plan.ramps[keys[i]]);
      ramps[keys[i]] = r; hi[keys[i]] = mixRgb(r[r.length - 1], WARM, 0.35);
    }
    const ink = plan.parts.map((p) => (p[0] === 'D' ? null : darker(ramps[p[1]][0], 0.42)));
    const seam = plan.parts.map((p) => (p[0] === 'D' ? null : darker(ramps[p[1]][0], 0.62)));
    return { ramps, hi, ink, seam, owner: new Int16Array(n).fill(-1), part: new Int16Array(n), line: new Uint8Array(n), step: new Int8Array(n), col: new Array(n).fill(null) };
  }

  /** Paint a plan at a size. Returns { size, data } with RGBA bytes, row by row. */
  function paint(plan, size, opt) {
    const o = opt || {};
    if (!(size >= 8 && size <= MAX_SIZE) || !plan || !Array.isArray(plan.parts)) throw new Error('bodypaint: bad plan or size');
    const g = setup(plan, size);
    fillParts(plan, size, g);
    tidy(size, g);
    smooth(size, g);
    occlude(size, g);
    colourize(plan, size, g);
    lines(size, g);
    dots(plan, size, g);
    const data = new Uint8ClampedArray(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const c = g.col[y * size + x], at = (y * size + (o.flip ? size - 1 - x : x)) * 4;
        if (!c) continue;
        const s = o.shadow ? SHADOW : c;
        data[at] = s[0]; data[at + 1] = s[1]; data[at + 2] = s[2]; data[at + 3] = 255;
      }
    }
    return { size, data };
  }

  /** How many different colours a picture uses (a handheld sprite stays within a small palette). */
  function colours(pic) {
    const seen = new Set();
    for (let i = 0; i < pic.data.length; i += 4) if (pic.data[i + 3]) seen.add((pic.data[i] << 16) | (pic.data[i + 1] << 8) | pic.data[i + 2]);
    return seen.size;
  }

  return { BOX, paint, colours };
}));

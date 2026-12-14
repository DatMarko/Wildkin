/* Wildkin: world rules. Where you can walk, the clock and the light, where the
   townsfolk are, story flags and goals. No drawing here, so it can be tested. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./check.js'), require('./data.js'), require('./rules.js'));
    return;
  }
  root.WK = root.WK || {};
  root.WK.World = factory(root.WK.Check, root.WK.Data, root.WK.Rules);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check, D, Rules) {
  'use strict';
  const { check, isInt, inRange, isObject } = Check;
  const W = D.WORLD;
  const DIRV = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // 0 down, 1 left, 2 right, 3 up

  /* ---------- the map ---------- */
  function makeMap() {
    const m = D.buildMap();
    check(m.length === D.MAP_H && m[0].length === D.MAP_W, 'map has the wrong size');
    return m;
  }

  function tileAt(map, x, y) {
    if (!isInt(x) || !isInt(y) || y < 0 || y >= D.MAP_H || x < 0 || x >= D.MAP_W) return 'T';
    return map[y][x];
  }

  function isGate(x, y) {
    return x === W.gate.x && y >= W.gate.y0 && y <= W.gate.y1;
  }

  function stepsOpen(state) {
    return state.caught.size >= W.finaleNeeds;
  }

  /** Can the player stand on this tile, given how far the story has got? */
  function walkable(map, x, y, state) {
    check(isObject(state), 'walkable needs the game state');
    const t = tileAt(map, x, y);
    if (W.solid.includes(t)) return false;
    if (t === '^' && !stepsOpen(state)) return false;
    if (isGate(x, y) && !state.gateOpen) return false;
    return true;
  }

  function facing(x, y, dir) {
    check(isInt(dir) && dir >= 0 && dir <= 3, 'direction out of range');
    return { x: x + DIRV[dir][0], y: y + DIRV[dir][1] };
  }

  function zoneName(map, x, y) {
    const t = tileAt(map, x, y);
    if (x <= 21 && y <= 19) return 'Old Grove';
    if (t === 'h' || t === '^' || (x >= 24 && x <= 39 && y <= 8)) return 'Lantern Hill';
    if (t === '%' || x >= 50 && y >= 27) return 'Old Quarry';
    if (x >= 43 && y <= 23) return 'Lakeshore';
    if (x <= 13 && y >= 20) return 'Millbrook';
    if (y >= 36) return 'Thistledown College';
    if (y >= 22) return 'Thistledown';
    return 'Breezy Meadow';
  }

  /* ---------- clock and light ---------- */
  function phaseId(clock) {
    check(inRange(clock, 0, D.DAY_MINUTES), 'clock out of range');
    return D.phaseAt(clock).id;
  }

  /** Move the clock forward. Returns the new time and whether a new day began. */
  function advanceClock(clock, minutes) {
    check(inRange(clock, 0, D.DAY_MINUTES) && inRange(minutes, 0, D.DAY_MINUTES), 'bad clock step');
    const next = clock + minutes;
    if (next >= D.DAY_MINUTES) return { clock: next - D.DAY_MINUTES, newDay: true };
    return { clock: next, newDay: false };
  }

  function clockLabel(clock) {
    check(inRange(clock, 0, D.DAY_MINUTES), 'clock out of range');
    const h = Math.floor(clock / 60) % 24, mm = Math.floor(clock % 60);
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return h12 + ':' + String(mm).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
  }

  /** How dark and how warm the world looks: dark 0 (noon) to 0.62 (deep night). */
  function lighting(clock) {
    check(inRange(clock, 0, D.DAY_MINUTES), 'clock out of range');
    const h = clock / 60;
    let dark;
    if (h < 5) dark = 0.62;
    else if (h < 7.5) dark = 0.62 * (7.5 - h) / 2.5;
    else if (h < 17.5) dark = 0;
    else if (h < 21.5) dark = 0.62 * (h - 17.5) / 4;
    else dark = 0.62;
    let warm = 0;
    if (h >= 16.5 && h < 21) warm = 0.22 * Math.sin(Math.PI * (h - 16.5) / 4.5);
    else if (h >= 5 && h < 8) warm = 0.12 * Math.sin(Math.PI * (h - 5) / 3);
    return { dark, warm };
  }

  /* ---------- townsfolk ---------- */
  /** Where a townsperson stands right now, or null when they are at home. */
  function npcSpot(npc, phase, state) {
    check(isObject(npc) && isObject(npc.sched), 'townsperson needs a schedule');
    check(D.PHASE_IDS.includes(phase), 'unknown phase ' + phase);
    if (npc.gate && state.gateOpen && npc.afterGate) return npc.afterGate;
    const s = npc.sched[phase];
    return s || null;
  }

  /** The tools a conversation can use to change the story. */
  function storyApi(state, hooks) {
    return {
      flag: (k) => state.flags.has(k),
      set: (k) => { check(typeof k === 'string' && k.length > 0, 'flag name'); state.flags.add(k); },
      jars: (n) => { check(isInt(n) && n > 0, 'jar gift must be positive'); state.jars += n; return true; },
      openGate: () => { state.gateOpen = true; if (hooks && hooks.onGate) hooks.onGate(); },
    };
  }

  /** What a townsperson says. Always a non-empty list of strings. */
  function npcTalk(npc, phase, state, hooks) {
    const lines = npc.talk(state, phase, storyApi(state, hooks));
    check(Array.isArray(lines) && lines.length > 0, npc.id + ' has nothing to say in the ' + phase);
    for (let i = 0; i < lines.length; i++) check(typeof lines[i] === 'string' && lines[i].length > 0, npc.id + ' line ' + i);
    return lines;
  }

  function goal(state) {
    return D.STORY.goal(state, (k) => state.flags.has(k));
  }

  /* ---------- places and story beats ---------- */
  function restTeam(state) {
    for (let i = 0; i < state.party.length; i++) state.party[i].hp = Rules.maxHp(state.party[i]);
  }

  /** Resting at the Hearthstone: full heal, jars topped up. Returns jars added. */
  function restAtHearth(state) {
    restTeam(state);
    const had = state.jars;
    state.jars = Math.max(state.jars, W.topUpJars);
    return state.jars - had;
  }

  /** After losing a battle: the team is healed and Ren is back at the Hearthstone. */
  function blackout(state) {
    restTeam(state);
    state.x = W.hearth.x; state.y = W.hearth.y; state.dir = W.hearth.dir;
  }

  /** Sleeping in the dorm until a chosen part of the day. Returns the new clock. */
  function sleepUntil(state, phase) {
    const at = { morning: 7 * 60, evening: 18 * 60 + 30, night: 22 * 60 + 30 }[phase];
    check(at !== undefined, 'cannot sleep until ' + phase);
    restTeam(state);
    if (at <= state.clock) state.day += 1;
    state.clock = at;
    return at;
  }

  /** Where the finale stands: 'locked', 'notNight', 'battle', 'goodbye' or 'done'. */
  function finaleStage(state) {
    if (state.flags.has('ending')) return 'done';
    if (state.caught.has(W.finaleSpecies)) return 'goodbye';
    if (!stepsOpen(state)) return 'locked';
    if (phaseId(state.clock) !== 'night') return 'notNight';
    return 'battle';
  }

  function isBench(x, y) {
    for (let i = 0; i < W.bench.length; i++) if (W.bench[i][0] === x && W.bench[i][1] === y) return true;
    return false;
  }

  /** Breadth-first search of every tile reachable from (x, y). Used by tests and tools. */
  function reachable(map, x, y, state) {
    const seen = new Uint8Array(D.MAP_W * D.MAP_H);
    const queue = new Int32Array(D.MAP_W * D.MAP_H);
    let head = 0, tail = 0;
    seen[y * D.MAP_W + x] = 1; queue[tail++] = y * D.MAP_W + x;
    for (let guard = 0; guard < D.MAP_W * D.MAP_H && head < tail; guard++) {
      const k = queue[head++], cx = k % D.MAP_W, cy = (k - cx) / D.MAP_W;
      for (let d = 0; d < 4; d++) {
        const nx = cx + DIRV[d][0], ny = cy + DIRV[d][1], nk = ny * D.MAP_W + nx;
        if (nx < 0 || ny < 0 || nx >= D.MAP_W || ny >= D.MAP_H || seen[nk]) continue;
        if (!walkable(map, nx, ny, state)) continue;
        seen[nk] = 1; queue[tail++] = nk;
      }
    }
    return seen;
  }

  return {
    DIRV, makeMap, tileAt, isGate, stepsOpen, walkable, facing, zoneName,
    phaseId, advanceClock, clockLabel, lighting,
    npcSpot, storyApi, npcTalk, goal,
    restAtHearth, blackout, sleepUntil, finaleStage, isBench, reachable,
  };
}));

/* Wildkin: world rules. Maps and how they join, where you can walk, field abilities,
   ledges and boulders, the clock and the light. No drawing here, so it can be tested. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./check.js'), require('./data.js'), require('./maps.js'), require('./rules.js'));
    return;
  }
  root.WK = root.WK || {};
  root.WK.World = factory(root.WK.Check, root.WK.Data, root.WK.Maps, root.WK.Rules);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check, D, Maps, Rules) {
  'use strict';
  const { check, isInt, inRange, isObject } = Check;
  const DIRV = [[0, 1], [-1, 0], [1, 0], [0, -1]]; // 0 down, 1 left, 2 right, 3 up
  const SIDE_DIR = { s: 0, w: 1, e: 2, n: 3 };
  const SOLID = 'TRCFELSBOHGW~#akqczpnMyIVZu0tlxo';
  const WARPS = 'DKU';
  const ROOMS = ['lab', 'dorm', 'greenhouse', 'bakery', 'store', 'library', 'piphouse', 'warden', 'mill', 'office', 'boathouse', 'cave'];
  const OUTDOOR_NAMES = {
    campus: 'Thistledown College', town: 'Thistledown', meadow: 'Breezy Meadow', grove: 'Old Grove', millbrook: 'Millbrook',
    road: 'Quarry Road', quarry: 'Old Quarry', lakeshore: 'Lakeshore', hill: 'Lantern Hill',
    lab: 'Science Hall, Room 214', dorm: 'Ashcombe Hall', greenhouse: 'Greenhouse', bakery: 'Marta\'s Bakery', store: 'Hollis Supply',
    library: 'Thistledown Library', piphouse: 'Pip\'s house', warden: 'Warden\'s hut', mill: 'Millbrook Mill', office: 'Quarry office',
    boathouse: 'Boathouse', cave: 'Quarry Cave',
  };

  /* ---------- building the world from the map data ---------- */
  function linkSide(m, side, a0, len, to, b0) {
    m.links.push({ side, a0, len, to, b0 });
  }

  /** Every map, ready to use: size, rows, doors, signs, spots and links. */
  function makeWorld() {
    const world = {};
    const ids = Object.keys(Maps.MAPS);
    for (let i = 0; i < ids.length; i++) {
      const src = Maps.MAPS[ids[i]];
      const w = src.rows[0].length, h = src.rows.length;
      for (let j = 0; j < h; j++) check(src.rows[j].length === w, ids[i] + ' row ' + j + ' has the wrong width');
      world[ids[i]] = { id: ids[i], name: OUTDOOR_NAMES[ids[i]] || ids[i], w, h, rows: src.rows, doors: src.doors, signs: src.signs,
        spots: src.spots, buildings: src.buildings, links: [], room: ROOMS.includes(ids[i]), boulders: findTiles(src.rows, 'o') };
    }
    const flip = { n: 's', s: 'n', e: 'w', w: 'e' };
    for (let i = 0; i < Maps.LINKS.length; i++) {
      const [a, side, a0, b, b0, len] = Maps.LINKS[i];
      check(world[a] && world[b], 'link between unknown maps ' + a + ' and ' + b);
      linkSide(world[a], side, a0, len, b, b0);
      linkSide(world[b], flip[side], b0, len, a, a0);
    }
    return world;
  }

  function findTiles(rows, c) {
    const out = [];
    for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length; x++) if (rows[y][x] === c) out.push([x, y]);
    return out;
  }

  function mapOf(world, id) {
    const m = world[id];
    check(m !== undefined, 'unknown map ' + id);
    return m;
  }

  /* ---------- tiles, with what the player has changed ---------- */
  function baseTile(m, x, y) {
    if (!isInt(x) || !isInt(y) || x < 0 || y < 0 || x >= m.w || y >= m.h) return 'T';
    return m.rows[y][x];
  }

  /** Where the boulders on a map are right now: a list of [x, y], or null for one that went into a pit. */
  function boulders(m, state) {
    return (state.boulders && state.boulders[m.id]) || m.boulders;
  }

  function boulderAt(m, state, x, y) {
    const list = boulders(m, state);
    for (let i = 0; i < list.length; i++) if (list[i] && list[i][0] === x && list[i][1] === y) return i;
    return -1;
  }

  /** The tile as the player sees it now: cleared obstacles are gone, filled pits are floor. */
  function tileAt(world, state, id, x, y) {
    const m = mapOf(world, id), t = baseTile(m, x, y);
    if (t === 'o') return boulderAt(m, state, x, y) >= 0 ? 'o' : floorOf(m);
    if (boulderAt(m, state, x, y) >= 0) return 'o';
    if (t === 'u') return state.cleared.has(id + ':' + x + ',' + y) ? 'r' : 'u';
    const into = CLEARS_TO[t];
    if (into !== undefined && t !== 's' && state.cleared.has(id + ':' + x + ',' + y)) return into;
    return t;
  }
  /* Obstacle tile -> what it becomes once cleared. Built once, since tileAt runs every frame. */
  const CLEARS_TO = {};
  Object.keys(D.ABILITIES).forEach((k) => { CLEARS_TO[D.ABILITIES[k].tile] = D.ABILITIES[k].into; });

  function floorOf(m) { return m.id === 'cave' ? 'r' : '%'; }

  /** The types of creature in Ren's log, which decide the field abilities he can use. */
  function abilities(state) {
    const out = new Set();
    state.caught.forEach((id) => { const sp = D.SPECIES_BY_ID[id]; if (sp) out.add(sp.type); });
    return out;
  }

  function hasAbility(state, type) { return abilities(state).has(type); }

  /** Which ability clears this tile, or null. */
  function abilityFor(t) {
    const types = Object.keys(D.ABILITIES);
    for (let i = 0; i < types.length; i++) if (D.ABILITIES[types[i]].tile === t) return types[i];
    return null;
  }

  /** Can Ren stand on this tile? */
  function walkable(world, state, id, x, y) {
    check(isObject(state), 'walkable needs the game state');
    const t = tileAt(world, state, id, x, y);
    if (t === 's') return hasAbility(state, 'brook');
    if (t === 'v') return false;
    return !SOLID.includes(t);
  }

  function facing(x, y, dir) {
    check(isInt(dir) && dir >= 0 && dir <= 3, 'direction out of range');
    return { x: x + DIRV[dir][0], y: y + DIRV[dir][1] };
  }

  /* ---------- moving between maps ---------- */
  /** Walking off the edge of a map: where Ren ends up, or null if there is no route that way. */
  function edgeExit(world, id, x, y, dir) {
    const m = mapOf(world, id), n = facing(x, y, dir);
    if (n.x >= 0 && n.y >= 0 && n.x < m.w && n.y < m.h) return null;
    const side = n.y < 0 ? 'n' : n.y >= m.h ? 's' : n.x < 0 ? 'w' : 'e';
    const along = side === 'n' || side === 's' ? x : y;
    for (let i = 0; i < m.links.length; i++) {
      const L = m.links[i];
      if (L.side !== side || along < L.a0 || along >= L.a0 + L.len) continue;
      const t = mapOf(world, L.to), k = L.b0 + (along - L.a0);
      if (side === 'n') return { map: L.to, x: k, y: t.h - 1, dir };
      if (side === 's') return { map: L.to, x: k, y: 0, dir };
      if (side === 'w') return { map: L.to, x: t.w - 1, y: k, dir };
      return { map: L.to, x: 0, y: k, dir };
    }
    return null;
  }

  /** Where a room's way in is: the tile just inside its door mat. */
  function roomEntry(world, room) {
    const m = mapOf(world, room);
    for (let y = m.h - 1; y >= 0; y--) for (let x = 0; x < m.w; x++) if (m.rows[y][x] === 'U') return { map: room, x, y: y - 1, dir: 3 };
    check(false, room + ' has no door mat');
    return null;
  }

  /** The outside door that leads to a room. */
  function doorTo(world, room) {
    const ids = Object.keys(world);
    for (let i = 0; i < ids.length; i++) {
      const ds = world[ids[i]].doors;
      for (let k = 0; k < ds.length; k++) if (ds[k].to === room) return { map: ids[i], door: ds[k] };
    }
    return null;
  }

  /** Stepping onto a door, cave mouth or door mat. Returns where Ren goes, or { locked: name } or null. */
  function warpAt(world, id, x, y) {
    const m = mapOf(world, id), t = baseTile(m, x, y);
    if (!WARPS.includes(t)) return null;
    if (t === 'U') {
      const back = doorTo(world, id);
      check(back !== null, id + ' has no way back out');
      return { map: back.map, x: back.door.x, y: back.door.y + 1, dir: 0 };
    }
    const d = m.doors.find((o) => o.x === x && o.y === y);
    if (!d) return null;
    if (!d.to) return { locked: d.name };
    return roomEntry(world, d.to);
  }

  /** A ledge: walking down onto one hops Ren over it. Returns the landing tile or null. */
  function ledgeJump(world, state, id, x, y, dir) {
    if (dir !== 0) return null;
    if (tileAt(world, state, id, x, y + 1) !== 'v') return null;
    if (!walkable(world, state, id, x, y + 2)) return null;
    return { x, y: y + 2 };
  }

  /* ---------- boulders ---------- */
  /** Push the boulder in front of Ren. Returns 'moved', 'filled' (it dropped into a pit) or null. */
  function pushBoulder(world, state, id, bx, by, dir) {
    const m = mapOf(world, id), i = boulderAt(m, state, bx, by);
    if (i < 0 || !hasAbility(state, 'stone')) return null;
    const to = facing(bx, by, dir), t = tileAt(world, state, id, to.x, to.y);
    if (t !== 'u' && !(t === 'r' || t === '%')) return null;
    const list = boulders(m, state).map((b) => (b ? b.slice() : null));
    if (!state.boulders) state.boulders = {};
    if (t === 'u') {
      list[i] = null; state.boulders[id] = list; state.cleared.add(id + ':' + to.x + ',' + to.y);
      return 'filled';
    }
    list[i] = [to.x, to.y]; state.boulders[id] = list;
    return 'moved';
  }

  /** Boulders that never reached a pit roll back to where they started when Ren comes back in. */
  function resetBoulders(world, state, id) {
    const m = mapOf(world, id);
    if (!state.boulders || !state.boulders[id]) return;
    state.boulders[id] = state.boulders[id].map((b, i) => (b ? m.boulders[i].slice() : null));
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
  /** How dark and how warm the light is. out: an object to fill instead of making a new one. */
  function lighting(clock, out) {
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
    if (!out) return { dark, warm };
    out.dark = dark; out.warm = warm;
    return out;
  }

  /* ---------- people ---------- */
  /** Where a person stands right now: [map, x, y, facing], or null when they are elsewhere. */
  function npcSpot(npc, phase, state) {
    check(isObject(npc), 'a person is needed');
    check(D.PHASE_IDS.includes(phase), 'unknown phase ' + phase);
    if (npc.where) return npc.where(state, phase);
    if (npc.at) return npc.at;
    const s = npc.sched && npc.sched[phase];
    return s || null;
  }

  /** Does a trainer spot Ren? They look straight ahead until something blocks the view. */
  function trainerSees(world, state, spot, range, px, py) {
    const [id, tx, ty, dir] = spot;
    let x = tx, y = ty;
    for (let k = 1; k <= range; k++) {
      x += DIRV[dir][0]; y += DIRV[dir][1];
      if (x === px && y === py) return true;
      if (!walkable(world, state, id, x, y)) return false;
    }
    return false;
  }

  /* ---------- resting and losing ---------- */
  function restTeam(state) {
    for (let i = 0; i < state.party.length; i++) state.party[i].hp = Rules.maxHp(state.party[i]);
  }

  /** Using a field kit: full heal, and Ren comes back here if the team is beaten. */
  function restAt(state, id, x, y, dir) {
    restTeam(state);
    state.rest = { map: id, x, y, dir };
  }

  /** After losing a battle: the team is healed and Ren is back at the last place he rested. Nothing else is lost. */
  function blackout(state) {
    restTeam(state);
    state.map = state.rest.map; state.x = state.rest.x; state.y = state.rest.y; state.dir = state.rest.dir;
  }

  /** Sleeping until a chosen part of the day. Returns the new clock. */
  function sleepUntil(state, phase) {
    const at = { morning: 6 * 60 + 30, evening: 18 * 60 + 30, night: 22 * 60 + 30 }[phase];
    check(at !== undefined, 'cannot sleep until ' + phase);
    restTeam(state);
    if (at <= state.clock) state.day += 1;
    state.clock = at;
    return at;
  }

  /** Breadth-first search of every tile on one map reachable from (x, y). Used by tests and tools. */
  function reachable(world, state, id, x, y) {
    const m = mapOf(world, id), seen = new Uint8Array(m.w * m.h), queue = new Int32Array(m.w * m.h);
    let head = 0, tail = 0;
    seen[y * m.w + x] = 1; queue[tail++] = y * m.w + x;
    for (let guard = 0; guard < m.w * m.h && head < tail; guard++) {
      const k = queue[head++], cx = k % m.w, cy = (k - cx) / m.w;
      for (let d = 0; d < 4; d++) {
        const nx = cx + DIRV[d][0], ny = cy + DIRV[d][1], nk = ny * m.w + nx;
        if (nx < 0 || ny < 0 || nx >= m.w || ny >= m.h || seen[nk]) continue;
        const hop = ledgeJump(world, state, id, cx, cy, d);
        if (hop) { const hk = hop.y * m.w + hop.x; if (!seen[hk]) { seen[hk] = 1; queue[tail++] = hk; } continue; }
        if (!walkable(world, state, id, nx, ny)) continue;
        seen[nk] = 1; queue[tail++] = nk;
      }
    }
    return seen;
  }

  return {
    DIRV, SIDE_DIR, SOLID, ROOMS, makeWorld, mapOf, baseTile, tileAt, boulders, boulderAt, abilities, hasAbility, abilityFor,
    walkable, facing, edgeExit, roomEntry, doorTo, warpAt, ledgeJump, pushBoulder, resetBoulders,
    phaseId, advanceClock, clockLabel, lighting, npcSpot, trainerSees,
    restTeam, restAt, blackout, sleepUntil, reachable,
  };
}));

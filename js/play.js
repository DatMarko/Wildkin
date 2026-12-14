/* Wildkin: walking around. Smooth tile-to-tile movement with a four-frame walk,
   running, ledges, doors and map edges with a fade, people where their day puts
   them, trainers who spot you, and wild creatures in the grass. */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, World = WK.World, People = WK.People, Journal = WK.Journal, UI = WK.UI, Dialog = WK.Dialog;
  const check = WK.Check.check;
  const WALK = 0.22, RUN = 0.12;         // seconds per tile
  const TURN = 0.07;                     // a tap turns Ren without moving him
  const MINUTES_PER_SECOND = 1.6;        // a full day in fifteen minutes of walking
  const SAVE_EVERY_STEPS = 30;
  const GRASS = ',;"';
  const MAX_FOLK = 48;
  const P = { x: 0, y: 0, fx: 0, fy: 0, dir: 0, moving: false, mt: 0, tx: 0, ty: 0, steps: 0, hop: 0, jump: false, run: false, turnT: 0 };
  const folk = [];
  const input = { held: [], bumpT: 0, busy: false, zone: '', phase: '', shift: false, runToggle: false };
  const rustle = { x: 0, y: 0, t: 0, max: 0.28 };
  let world = null;

  function init(w) { world = w; }

  /* ---------- who is on this map ---------- */
  function refreshFolk(s) {
    const ph = World.phaseId(s.clock);
    folk.length = 0;
    for (let i = 0; i < People.NPCS.length; i++) {
      const n = People.NPCS[i], at = World.npcSpot(n, ph, s);
      if (at && at[0] === s.map) folk.push({ kind: 'npc', npc: n, look: n.look, x: at[1], y: at[2], fx: at[1], fy: at[2], dir: at[3], mark: null });
    }
    for (let i = 0; i < People.TRAINERS.length; i++) {
      const t = People.TRAINERS[i];
      if (t.at[0] === s.map) folk.push({ kind: 'trainer', tr: t, look: t.look, x: t.at[1], y: t.at[2], fx: t.at[1], fy: t.at[2], dir: t.at[3], mark: null });
    }
    for (let i = 0; i < People.BEASTS.length; i++) {
      const b = People.BEASTS[i];
      if (b.at[0] === s.map && !s.flags.has(b.flag) && b.when(s, ph)) folk.push({ kind: 'beast', beast: b, sp: b.species, x: b.at[1], y: b.at[2], fx: b.at[1], fy: b.at[2], dir: b.at[3], mark: null });
    }
    check(folk.length <= MAX_FOLK, 'too many people on ' + s.map);
  }

  function folkAt(x, y) {
    for (let i = 0; i < folk.length; i++) if (folk[i].x === x && folk[i].y === y) return folk[i];
    return null;
  }

  /** Put Ren where the save says, facing the saved way. */
  function place(s) {
    check(World.walkable(world, s, s.map, s.x, s.y), 'Ren cannot be placed inside a wall');
    P.x = P.tx = s.x; P.y = P.ty = s.y; P.fx = P.x; P.fy = P.y; P.dir = s.dir; P.moving = false; P.mt = 0; P.hop = 0; P.jump = false;
    input.held.length = 0;
    input.zone = World.mapOf(world, s.map).name;
    input.phase = World.phaseId(s.clock);
    refreshFolk(s);
  }

  /* ---------- input ---------- */
  function press(d) {
    if (input.held.includes(d)) return;
    input.held.push(d);
    if (!P.moving && d !== P.dir) { P.dir = d; P.turnT = TURN; }
  }
  function release(d) { const i = input.held.indexOf(d); if (i >= 0) input.held.splice(i, 1); }
  function clearHeld() { input.held.length = 0; }
  function setShift(on) { input.shift = on; }
  function toggleRun() { input.runToggle = !input.runToggle; return input.runToggle; }

  /* ---------- the clock ---------- */
  function tickClock(s, dt) {
    const step = World.advanceClock(s.clock, dt * MINUTES_PER_SECOND);
    s.clock = step.clock;
    if (step.newDay) s.day += 1;
    const ph = World.phaseId(s.clock);
    if (ph === input.phase) return;
    input.phase = ph;
    refreshFolk(s);
    UI.toast(D.phaseAt(s.clock).name + ', day ' + s.day, 'save');
  }

  /* ---------- moving ---------- */
  function bump() {
    if (input.bumpT > 0) return;
    input.bumpT = 0.3;
    WK.Sound.play('bump');
  }

  function startMove(tx, ty, jump) {
    P.moving = true; P.mt = 0; P.tx = tx; P.ty = ty; P.jump = !!jump; P.steps += 1;
    P.run = input.shift || input.runToggle;
  }

  /** cont: Ren is already walking, so a new direction turns and steps at once. */
  function tryStep(s, cont) {
    const d = input.held.length ? input.held[input.held.length - 1] : null;
    if (d === null) return;
    if (d !== P.dir && !cont) { P.dir = d; P.turnT = TURN; return; }
    P.dir = d;
    if (P.turnT > 0) return;
    const m = World.mapOf(world, s.map), n = World.facing(P.x, P.y, d);
    if (n.x < 0 || n.y < 0 || n.x >= m.w || n.y >= m.h) { leaveEdge(s, d); return; }
    const hop = World.ledgeJump(world, s, s.map, P.x, P.y, d);
    if (hop) { startMove(hop.x, hop.y, true); WK.Sound.play('jump'); return; }
    const t = World.tileAt(world, s, s.map, n.x, n.y);
    if (t === 'D' || t === 'K') {
      const w = World.warpAt(world, s.map, n.x, n.y);
      if (w && w.locked) { clearHeld(); WK.Story.locked(w.locked); return; }
    }
    if (t === 'o') { clearHeld(); WK.Story.shove(n.x, n.y, d); return; }
    if (World.walkable(world, s, s.map, n.x, n.y) && !folkAt(n.x, n.y)) { startMove(n.x, n.y, false); return; }
    bump();
  }

  function leaveEdge(s, d) {
    const exit = World.edgeExit(world, s.map, P.x, P.y, d);
    if (!exit) { bump(); return; }
    if (s.map === 'campus' && exit.map === 'town' && !s.flags.has('hasStarter')) { clearHeld(); WK.Story.campusBlock(); return; }
    go(s, exit);
  }

  /** Move Ren to another map with a fade, a name banner and a short tune. */
  async function go(s, dest) {
    input.busy = true; clearHeld();
    WK.Sound.play('door');
    await WK.Anim.animate(0.22, (k) => { WK.Anim.fx.fade = k; });
    const from = s.map;
    s.map = dest.map; s.x = dest.x; s.y = dest.y; s.dir = dest.dir;
    if (dest.map === 'cave') World.resetBoulders(world, s, 'cave');
    place(s);
    const name = World.mapOf(world, s.map).name;
    WK.Stats.noteStop(s.stats, name, People.goal(s));
    await WK.Anim.animate(0.22, (k) => { WK.Anim.fx.fade = 1 - k; });
    WK.Anim.fx.fade = 0;
    input.busy = false;
    if (World.mapOf(world, from).name !== name) { UI.banner(name); WK.Sound.zone(s.map, World.mapOf(world, s.map).room); }
    s.grace = Math.max(s.grace || 0, 2);
    WK.Game.save(true);
  }

  /** Move Ren and the clock. Called every frame while walking around. */
  function update(s, dt) {
    input.bumpT -= dt; P.turnT -= dt;
    if (rustle.t > 0) rustle.t -= dt;
    if (!input.busy && !Dialog.open) tickClock(s, dt);
    if (!P.moving) { if (!input.busy && !Dialog.open) tryStep(s); return; }
    const span = P.jump ? 0.36 : P.run ? RUN : WALK;
    P.mt = Math.min(1, P.mt + dt / span);
    P.fx = P.x + (P.tx - P.x) * P.mt; P.fy = P.y + (P.ty - P.y) * P.mt;
    P.hop = P.jump ? Math.round(Math.sin(P.mt * Math.PI) * 8) : 0;
    if (P.mt < 1) return;
    P.moving = false; P.jump = false; P.hop = 0;
    P.x = P.tx; P.y = P.ty; P.fx = P.x; P.fy = P.y;
    s.x = P.x; s.y = P.y; s.dir = P.dir;
    arrive(s);
    if (!P.moving && !input.busy && !Dialog.open) tryStep(s, true);
  }

  function arrive(s) {
    s.steps += 1;
    const t = World.tileAt(world, s, s.map, P.x, P.y);
    if ('DKU'.includes(t)) { const w = World.warpAt(world, s.map, P.x, P.y); if (w && !w.locked) { go(s, w); return; } }
    if (GRASS.includes(t)) { rustle.x = P.x; rustle.y = P.y; rustle.t = rustle.max; WK.Sound.play('rustle'); }
    const cache = Journal.cacheAt(s, s.map, P.x, P.y);
    if (cache) { clearHeld(); WK.Story.findCache(cache); return; }
    if (spotted(s)) return;
    if (s.steps % SAVE_EVERY_STEPS === 0) WK.Game.save(true);
    const key = s.map + '/' + t;
    if (s.grace > 0 && D.ENCOUNTERS[key]) s.grace -= 1;
    if (s.party.some((m) => m.hp > 0) && Rules.encounterCheck(key, s.grace || 0, Math.random)) { clearHeld(); WK.Story.wildEncounter(key); }
  }

  /** A trainer who has not battled Ren yet sees him, or Teo is close enough to call out. */
  function spotted(s) {
    if (!s.party.some((m) => m.hp > 0)) return false;
    for (let i = 0; i < folk.length; i++) {
      const f = folk[i];
      if (f.kind === 'trainer' && !s.beaten.has(f.tr.id) && World.trainerSees(world, s, [s.map, f.x, f.y, f.dir], f.tr.range, P.x, P.y)) {
        clearHeld(); WK.Story.duel(f); return true;
      }
      if (f.kind === 'npc' && f.npc.id === 'teo' && WK.Story.teoStage(s) && Math.abs(f.x - P.x) + Math.abs(f.y - P.y) <= 2) {
        clearHeld(); WK.Story.teoDuel(f); return true;
      }
    }
    return false;
  }

  /* ---------- what the view draws ---------- */
  function playerFrame() {
    if (!P.moving || P.jump) return 0;
    if (P.mt > 0.25 && P.mt < 0.75) return P.steps % 2 ? 1 : 3;
    return 0;
  }

  function actor(f) {
    const a = { kind: f.kind === 'beast' ? 'beast' : 'person', look: f.look, sp: f.sp, x: f.fx, y: f.fy, dir: f.dir, frame: f.frame || 0, mark: f.mark };
    return a;
  }

  /** Everything View.draw needs for one frame. */
  function scene(s) {
    const tile = World.tileAt(world, s, s.map, Math.round(P.fx), Math.round(P.fy));
    const player = { kind: 'person', look: People.LOOK.ren, x: P.fx, y: P.fy, dir: P.dir, frame: playerFrame(), hop: P.hop, grass: tile === ',' || tile === ';' };
    const actors = [];
    for (let i = 0; i < folk.length; i++) {
      const a = actor(folk[i]);
      const ft = World.tileAt(world, s, s.map, folk[i].x, folk[i].y);
      a.grass = ft === ',' || ft === ';';
      actors.push(a);
    }
    return { world, state: s, map: s.map, player, actors, things: things(s), rustle };
  }

  function things(s) {
    const out = [], m = World.mapOf(world, s.map), bs = World.boulders(m, s);
    for (let i = 0; i < bs.length; i++) if (bs[i]) out.push({ kind: 'boulder', x: bs[i][0], y: bs[i][1] });
    for (let i = 0; i < Journal.CACHES.length; i++) {
      const c = Journal.CACHES[i];
      if (c.map === s.map && !s.caches.has(c.id)) out.push({ kind: 'bag', x: c.x, y: c.y });
    }
    const spotKeys = Object.keys(Journal.SPOTS);
    for (let i = 0; i < spotKeys.length; i++) {
      const key = spotKeys[i];
      if (key.indexOf(s.map + ':') !== 0 || s.lore.has(Journal.SPOTS[key])) continue;
      const xy = key.slice(s.map.length + 1).split(',');
      out.push({ kind: 'glint', x: +xy[0], y: +xy[1] });
    }
    return out;
  }

  WK.Play = { P, folk, input, rustle, init, place, refreshFolk, folkAt, press, release, clearHeld, setShift, toggleRun, update, go, scene,
    get world() { return world; } };
}(window.WK));

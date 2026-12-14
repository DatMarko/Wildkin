/* Wildkin: walking around. Movement, the clock, townsfolk, encounters and
   everything you can talk to or use in the world. */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, World = WK.World, UI = WK.UI, Dialog = WK.Dialog;
  const STEP_SECONDS = 0.17;          // time to walk one tile
  const MINUTES_PER_SECOND = 2.9;     // a full day in a little over eight minutes
  const SAVE_EVERY_STEPS = 25;
  const P = { x: 0, y: 0, fx: 0, fy: 0, dir: 0, moving: false, mt: 0, tx: 0, ty: 0, walk: 0 };
  const folk = [];
  const input = { held: [], bumpT: 0, busy: false, zone: '', phase: '' };
  let map = null;

  function init(m) {
    map = m;
    for (let i = 0; i < D.NPCS.length; i++) {
      const n = D.NPCS[i];
      folk.push({ npc: n, x: 0, y: 0, face: 0, here: false, mark: false, look: { body: n.body, hat: n.hat } });
    }
  }

  function place(state) {
    WK.Check.check(World.walkable(map, state.x, state.y, state), 'Ren cannot be placed inside a wall');
    P.x = P.tx = state.x; P.y = P.ty = state.y; P.fx = P.x; P.fy = P.y; P.dir = state.dir; P.moving = false; P.mt = 0;
    input.held.length = 0; input.zone = World.zoneName(map, P.x, P.y); input.phase = World.phaseId(state.clock);
    refreshFolk(state);
  }

  function hasNews(id, s) {
    const c = s.caught.size, f = (k) => s.flags.has(k);
    if (id === 'ilse') return !f('metIlse') || (c >= 8 && !f('ilseSecret'));
    if (id === 'bram') return (!s.gateOpen && c >= D.WORLD.gateNeeds) || !f('metBram') || (s.caught.has('elderbark') && !f('bramTree'));
    if (id === 'jules') return c >= 8 && !f('julesTalk');
    if (id === 'marta') return !f('metMarta') || (s.caught.has('embit') && !f('martaEmbit'));
    if (id === 'marlo') return s.caught.has('tidewyrm') && !f('marloSaw');
    if (id === 'pip') return !f('metPip') || (s.caught.has('breezel') && !f('pipPromise'));
    if (id === 'nadia') return !f('metNadia') || (c >= 6 && !f('nadiaArchive'));
    return false;
  }

  /** Put each townsperson where their routine says they are right now. */
  function refreshFolk(state) {
    const phase = World.phaseId(state.clock);
    for (let i = 0; i < folk.length; i++) {
      const f = folk[i], spot = World.npcSpot(f.npc, phase, state);
      f.here = !!spot && !(spot[0] === P.x && spot[1] === P.y) && !(spot[0] === P.tx && spot[1] === P.ty);
      if (spot) { f.x = spot[0]; f.y = spot[1]; f.face = spot[2]; }
      f.mark = f.here && hasNews(f.npc.id, state);
    }
  }

  function folkAt(x, y) {
    for (let i = 0; i < folk.length; i++) if (folk[i].here && folk[i].x === x && folk[i].y === y) return folk[i];
    return null;
  }

  function press(d) { if (!input.held.includes(d)) input.held.push(d); }
  function release(d) { const i = input.held.indexOf(d); if (i >= 0) input.held.splice(i, 1); }
  function clearHeld() { input.held.length = 0; }

  function tickClock(state, dt) {
    const step = World.advanceClock(state.clock, dt * MINUTES_PER_SECOND);
    state.clock = step.clock;
    if (step.newDay) state.day += 1;
    const ph = World.phaseId(state.clock);
    if (ph === input.phase) return;
    input.phase = ph;
    refreshFolk(state);
    UI.toast(D.phaseAt(state.clock).name + ' · Day ' + state.day);
  }

  function tryStep(state) {
    const d = input.held.length ? input.held[input.held.length - 1] : null;
    if (d === null) { P.walk = 0; return; }
    P.dir = d;
    const n = World.facing(P.x, P.y, d);
    if (World.walkable(map, n.x, n.y, state) && !folkAt(n.x, n.y)) {
      P.moving = true; P.mt = 0; P.tx = n.x; P.ty = n.y;
      return;
    }
    if (input.bumpT > 0) return;
    input.bumpT = 0.35;
    WK.Sound.play('bump');
    if (World.tileAt(map, n.x, n.y) === '^') { clearHeld(); WK.Story.lockedSteps(); }
  }

  /** Move the player and the clock. Called every frame while walking around. */
  function update(state, dt) {
    input.bumpT -= dt;
    if (!input.busy && !Dialog.open) tickClock(state, dt);
    if (P.moving) {
      P.mt += dt / STEP_SECONDS; P.walk += dt / STEP_SECONDS;
      if (P.mt < 1) { P.fx = P.x + (P.tx - P.x) * P.mt; P.fy = P.y + (P.ty - P.y) * P.mt; return; }
      P.moving = false; P.x = P.tx; P.y = P.ty; P.fx = P.x; P.fy = P.y;
      state.x = P.x; state.y = P.y; state.dir = P.dir;
      arrive(state);
      return;
    }
    if (!input.busy && !Dialog.open) tryStep(state);
  }

  function arrive(state) {
    state.steps += 1;
    const z = World.zoneName(map, P.x, P.y);
    if (z !== input.zone) { input.zone = z; UI.toast(z); }
    const cache = D.CACHES.find((c) => c.x === P.x && c.y === P.y && !state.caches.has(c.id));
    if (cache) { findCache(state, cache); return; }
    if (state.steps % SAVE_EVERY_STEPS === 0) WK.Game.save(true);
    if (folk.some((f) => !f.here)) refreshFolk(state);
    const t = World.tileAt(map, P.x, P.y);
    if (state.grace > 0 && D.ZONES[t]) state.grace -= 1;
    if (Rules.encounterCheck(t, state.grace, Math.random)) WK.Story.wildEncounter(t);
  }

  async function findCache(state, cache) {
    state.caches.add(cache.id); state.jars += cache.jars;
    WK.Game.updateHud(); WK.Sound.play('item'); clearHeld();
    input.busy = true;
    await Dialog.say('', ['You found ' + cache.jars + ' Glow Jars tucked away here!']);
    input.busy = false;
    WK.Game.save(true);
  }

  WK.Play = { P, folk, input, init, place, refreshFolk, folkAt, press, release, clearHeld, update,
    get map() { return map; } };
}(window.WK));

/* Wildkin: a whole battle, from the first flash to the walk home. */
(function (WK) {
  'use strict';
  const Rules = WK.Rules, UI = WK.UI, el = UI.el, Scene = WK.BattleScene, C = WK.BattleCore, T = WK.Turns;
  const { animate, wait, ease, lerp, fx } = WK.Anim;
  const ESCAPES = ['Oh no, it broke free!', 'Almost had it!', 'It slipped right out!', 'So close!'];

  async function jarFlight() {
    const B = C.B, M = Scene.S.pos.me, F = Scene.S.pos.foe, tx = F.x, ty = F.y - F.s * 0.45;
    WK.Sound.play('throwJar');
    B.jar.on = true; B.jar.x = M.x; B.jar.y = M.y - M.s * 0.6; B.jar.glow = 1;
    const sx = B.jar.x, sy = B.jar.y;
    await animate(0.55, (k) => { B.jar.x = lerp(sx, tx, k); B.jar.y = lerp(sy, ty, k) - Math.sin(k * Math.PI) * F.s * 0.9; });
    Scene.burst(tx, ty, '#ffe08a', 18, 160, 0);
    await animate(0.35, (k) => { B.anim.foe.s = 1 - k; B.anim.foe.y = -k * F.s * 0.4; B.anim.foe.a = 1 - k * 0.5; });
    await animate(0.3, (k) => { B.jar.y = lerp(ty, F.y - F.s * 0.08, ease(k)); });
  }

  async function breakFree() {
    const B = C.B;
    WK.Sound.play('escape');
    Scene.burst(B.jar.x, B.jar.y, '#bfefff', 20, 220, 200);
    B.jar.on = false;
    await animate(0.3, (k) => { B.anim.foe.s = k; B.anim.foe.y = 0; B.anim.foe.a = 1; });
    await UI.msg(ESCAPES[Math.floor(Math.random() * ESCAPES.length)], 1100);
  }

  async function keep(w) {
    const G = C.G, name = C.sp(w).name, isNew = !G.caught.has(w.id);
    G.caught.add(w.id); G.seen.add(w.id);
    w.uid = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    if (G.party.length < WK.Data.WORLD.maxParty) G.party.push(w);
    else { G.stash.push(w); await UI.msg(name + ' went to your stash, since your team is full.', 1300); }
    if (isNew) await UI.msg('Page ' + C.sp(w).no + ' of the sketchbook is whole again. (' + G.caught.size + '/' + WK.Data.SPECIES.length + ')', 1500);
    return isNew;
  }

  /** Throw a jar. Returns true when the creature was caught. */
  async function throwJar() {
    const B = C.B, G = C.G;
    G.jars -= 1; WK.Game.updateHud();
    await UI.msg('You threw a Glow Jar!', 400);
    await jarFlight();
    const roll = Rules.rollCatch(Rules.catchChance(B.wild), T.rng);
    for (let i = 0; i < 3; i++) {
      await wait(380);
      if (i >= roll.shakes) { await breakFree(); return false; }
      WK.Sound.play('wobble');
      const bx = B.jar.x;
      await animate(0.35, (k) => { B.jar.x = bx + Math.sin(k * Math.PI * 2) * 8; B.jar.glow = 0.6 + 0.4 * Math.sin(k * Math.PI); });
    }
    WK.Sound.play('caught');
    Scene.burst(B.jar.x, B.jar.y, '#ffd36b', 26, 200, 120);
    await UI.msg('Gotcha! ' + C.sp(B.wild).name + ' was caught!', 1300);
    B.newPage = (await keep(B.wild)) ? B.wild.id : null;
    WK.Game.updateHud();
    return true;
  }

  async function tryRun() {
    const B = C.B;
    if (B.opts.noRun) { await UI.msg('Ren: No. Not this time.', 1200); return 'stay'; }
    B.runs += 1;
    const chance = Rules.runChance(Rules.stat(C.myMon(), 'spd'), Rules.stat(B.wild, 'spd'), B.runs);
    if (T.rng() < chance) { await UI.msg('You got away safely.', 900); return 'ran'; }
    await UI.msg('Couldn\'t get away!', 900);
    return 'failed';
  }

  /** One full turn. Returns 'ran', 'caught', 'won', 'lost' or null to keep going. */
  async function playTurn(act) {
    const B = C.B;
    B.swappedByFaint = false;
    if (act.type === 'run') {
      const r = await tryRun();
      if (r !== 'failed') return r === 'ran' ? 'ran' : null;
    } else if (act.type === 'jar') {
      if (await throwJar()) return 'caught';
    } else if (act.type === 'swap') {
      await C.recall(); await C.sendOut(act.idx);
    } else if (Rules.playerFirst(C.myMon(), B.wild, T.rng)) {
      await T.doMove('me', act.move);
      const r = await T.resolveFaints();
      if (r) return r;
      await T.doMove('foe', T.foeMove());
      return T.resolveFaints();
    } else {
      await T.doMove('foe', T.foeMove());
      const r = await T.resolveFaints();
      if (r || B.swappedByFaint) return r;
      await T.doMove('me', act.move);
      return T.resolveFaints();
    }
    await T.doMove('foe', T.foeMove());
    return T.resolveFaints();
  }

  function newBattle(G, wild, opts) {
    return {
      wild, zone: opts.zone || ',', opts, meIdx: G.party.findIndex((p) => p.hp > 0), runs: 0, newPage: null, swappedByFaint: false,
      st: { me: { atk: 0, def: 0 }, foe: { atk: 0, def: 0 } }, jar: { on: false, x: 0, y: 0, glow: 1 }, joined: new Set(),
      anim: { foe: { x: 0, y: 0, a: 1, s: 1, flash: 0 }, me: { x: 0, y: 0, a: 1, s: 0, flash: 0 } },
    };
  }

  async function intro(wild) {
    UI.show(el.hud, false); UI.show(el.pad, false); UI.show(el.battle, true);
    layout();
    C.refreshBoxes(); el.myBox.style.opacity = 0;
    await animate(0.4, (k) => { fx.fade = 1 - k; });
    fx.fade = 0;
    const F = C.B.anim.foe;
    F.x = WK.Render.V.W * 0.5;
    await animate(0.45, (k) => { F.x = (1 - ease(k)) * WK.Render.V.W * 0.5; });
    await UI.msg(C.B.opts.scripted ? C.sp(wild).name + ' settles in front of you.' : 'A wild ' + C.sp(wild).name + ' appeared!', 1100);
    el.myBox.style.opacity = 1;
  }

  /** Run a battle. Resolves with { result, newPage }. */
  async function run(G, wild, opts) {
    WK.Check.check(G.party.some((p) => p.hp > 0), 'a battle needs a creature that can fight');
    C.G = G; C.B = newBattle(G, wild, opts || {});
    G.seen.add(wild.id); G.battles += 1;
    Scene.clearParts();
    await intro(wild);
    await C.sendOut(C.B.meIdx);
    let result = null;
    for (let turn = 0; turn < C.MAX_TURNS && !result; turn++) result = await playTurn(await C.chooseAction());
    if (!result) { await UI.msg('Everyone is too tired to go on. The battle ends.', 1400); result = 'ran'; }
    if (result === 'caught') await T.grantXp();
    await animate(0.4, (k) => { fx.fade = k; });
    UI.show(el.battle, false);
    el.actions.innerHTML = '';
    const out = { result, newPage: C.B.newPage };
    C.B = null;
    return out;
  }

  function layout() {
    const r = el.panel.getBoundingClientRect();
    Scene.layout(r.height || 170);
    el.myBox.style.bottom = (r.height || 170) + 12 + 'px';
  }

  function draw(dt) {
    if (C.B) Scene.draw(C.B, C.myMon(), C.G.clock, dt);
  }

  WK.Battle = { run, draw, layout, get active() { return !!C.B; } };
}(window.WK));

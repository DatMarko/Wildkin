/* Wildkin: a whole battle, from the first flash to the walk home. */
(function (WK) {
  'use strict';
  const Rules = WK.Rules, UI = WK.UI, el = UI.el, Scene = WK.BattleScene, C = WK.BattleCore, T = WK.Turns;
  const { animate, wait, ease, lerp, fx } = WK.Anim;
  const ESCAPES = ['It climbed straight back out.', 'The lid popped off.', 'It squeezed out through the gap.', 'Nearly. It got out.'];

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
    delete w.boost;
    w.hp = Math.max(1, w.hp);
    if (C.B.opts.boss) return isNew; // a boss is logged and the run ends; it stays where it lives
    const where = WK.Runs.keepCatch(G, w);
    if (where === 'let go') await UI.msg('The team is full. Ren notes ' + name + ' and lets it go.', 1300);
    if (where === 'pen') await UI.msg(name + ' goes to the pen at the lab. It can be a partner on a run.', 1300);
    if (isNew) await UI.msg(name + ' added to the log. (' + WK.Data.kindsLogged(G.caught) + ' of ' + WK.Data.KINDS.length + ' kinds)', 1400);
    return isNew;
  }

  /** Throw a jar. Returns true when the creature was caught. */
  async function throwJar() {
    const B = C.B, G = C.G;
    G.bag.jar -= 1; WK.Game.updateHud();
    await UI.msg('Ren threw a specimen jar!', 500);
    await jarFlight();
    const roll = Rules.rollCatch(Math.min(0.97, Rules.catchChance(B.wild) * (B.opts.easy ? 2.5 : 1)), T.rng);
    for (let i = 0; i < 3; i++) {
      await wait(380);
      if (i >= roll.shakes) { await breakFree(); return false; }
      WK.Sound.play('wobble');
      const bx = B.jar.x;
      await animate(0.35, (k) => { B.jar.x = bx + Math.sin(k * Math.PI * 2) * 8; B.jar.glow = 0.6 + 0.4 * Math.sin(k * Math.PI); });
    }
    WK.Sound.play('caught');
    Scene.burst(B.jar.x, B.jar.y, '#ffd36b', 26, 200, 120);
    await UI.msg('Got it! ' + C.sp(B.wild).name + ' is in the jar.', 1300);
    B.caught = B.wild.id;
    B.isNew = await keep(B.wild);
    WK.Game.updateHud();
    return true;
  }

  async function tryRun() {
    const B = C.B;
    if (B.opts.noRun) { await UI.msg(B.trainer ? 'You can\'t walk out of a battle with ' + B.trainer + '.' : 'Ren: No. Not this one.', 1200); return 'stay'; }
    B.runs += 1;
    const chance = Rules.runChance(Rules.stat(C.myMon(), 'spd'), Rules.stat(B.wild, 'spd'), B.runs);
    if (T.rng() < chance) { await UI.msg('You got away safely.', 900); return 'ran'; }
    await UI.msg('Couldn\'t get away!', 900);
    return 'failed';
  }

  async function useItem(k, idx) {
    const G = C.G, m = G.party[idx], it = WK.Data.ITEMS[k];
    G.bag[k] -= 1; WK.Game.updateHud();
    const got = Rules.heal(m, k === 'broth' ? 1 : Math.min(1, it.heal / Rules.maxHp(m)));
    WK.Sound.play('heal'); C.refreshBoxes();
    await UI.msg(Rules.nameOf(m) + (k === 'bun' ? ' ate the honey bun' : ' drank the broth') + ' and got ' + got + ' HP back.', 1200);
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
    } else if (act.type === 'item') {
      await useItem(act.item, act.idx);
    } else if (act.type === 'swap') {
      await C.recall(); await C.sendOut(act.idx);
    } else if (Rules.playerFirst(C.myMon(), B.wild, T.rng)) {
      await T.doMove('me', act.move);
      const r = await T.resolveFaints();
      if (r || B.swappedByFaint) return r;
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

  function newBattle(G, foes, opts) {
    return {
      foes, foeIdx: 0, wild: foes[0], trainer: opts.trainer || null, zone: opts.zone || 'meadow', opts,
      meIdx: G.party.findIndex((p) => p.hp > 0), runs: 0, caught: null, isNew: false, swappedByFaint: false, downs: 0, clean: false, downed: [],
      st: { me: { atk: 0, def: 0 }, foe: { atk: 0, def: 0 } }, jar: { on: false, x: 0, y: 0, glow: 1 }, joined: new Set(),
      anim: { foe: { x: 0, y: 0, a: 1, s: 1, flash: 0 }, me: { x: 0, y: 0, a: 1, s: 0, flash: 0 } },
    };
  }

  async function intro(wild) {
    UI.show(el.hud, false); UI.show(el.pad, false); UI.show(el.battle, true);
    layout();
    C.refreshBoxes(); el.myBox.style.opacity = 0; el.foeBox.style.opacity = 0;
    const F = C.B.anim.foe, w = WK.Render.V.bw;
    F.x = w * 0.6;
    await animate(0.4, (k) => { fx.fade = 1 - k; });
    fx.fade = 0;
    await animate(0.5, (k) => { F.x = (1 - ease(k)) * w * 0.6; });
    el.foeBox.style.opacity = 1;
    const B = C.B;
    if (B.trainer) await UI.msg(B.trainer + ' wants to battle!', 1000);
    await UI.msg(B.trainer ? B.trainer + ' sends out ' + C.sp(wild).name + '.' : B.opts.scripted ? C.sp(wild).name + ' stays where it is and watches Ren.' : 'A wild ' + C.sp(wild).name + ' jumps out!', 1100);
    el.myBox.style.opacity = 1;
  }

  /** Run a battle against one wild creature or a trainer's team. Resolves with { result, caught, isNew }. */
  async function run(G, foes, opts) {
    WK.Check.check(G.party.some((p) => p.hp > 0), 'a battle needs a creature that can fight');
    WK.Check.check(Array.isArray(foes) && foes.length > 0 && foes.length <= 6, 'a battle needs one to six foes');
    C.G = G; C.B = newBattle(G, foes, opts || {});
    for (let i = 0; i < foes.length; i++) G.seen.add(foes[i].id);
    G.battles += 1;
    Scene.clearParts();
    await intro(foes[0]);
    await C.sendOut(C.B.meIdx);
    let result = null;
    for (let turn = 0; turn < C.MAX_TURNS && !result; turn++) result = await playTurn(await C.chooseAction());
    if (!result) { await UI.msg('Everyone is too tired to go on. The battle ends.', 1400); result = 'ran'; }
    await animate(0.4, (k) => { fx.fade = k; });
    UI.show(el.battle, false);
    el.actions.innerHTML = '';
    const out = { result, caught: C.B.caught, isNew: C.B.isNew, clean: C.B.clean, downed: C.B.downed };
    C.B = null;
    return out;
  }

  function layout() {
    const r = el.panel.getBoundingClientRect();
    Scene.layout(r.height || 150);
    el.myBox.style.bottom = (r.height || 150) + 10 + 'px';
  }

  function draw(dt) {
    if (C.B) Scene.draw(C.B, C.myMon(), C.G.clock, dt);
  }

  WK.Battle = { run, draw, layout, get active() { return !!C.B; } };
}(window.WK));

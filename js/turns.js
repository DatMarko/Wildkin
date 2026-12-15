/* Wildkin: battle turns. Attacks, experience, fainting, jars and running away. */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, UI = WK.UI, Scene = WK.BattleScene, C = WK.BattleCore;
  const { animate, wait, ease, lerp, fx } = WK.Anim;
  const rng = Math.random;

  async function lunge(side) {
    const A = C.B.anim[side], dir = side === 'me' ? 1 : -1, P = Scene.S.pos[side];
    await animate(0.22, (k) => { A.x = Math.sin(k * Math.PI) * P.s * 0.28 * dir; A.y = -Math.sin(k * Math.PI) * P.s * 0.06; });
  }

  async function doHit(side, other, a, d, mv, id) {
    const B = C.B;
    await lunge(side);
    const scale = side !== 'foe' ? 1 : B.trainer ? (B.opts.power || 1) : Rules.WILD_POWER;
    const r = Rules.damage(a, d, id, B.st[side].atk, B.st[other].def, rng, scale);
    if (!r.hit) { WK.Sound.play('miss'); await UI.msg('It missed!', 900); return; }
    const c = C.center(other);
    Scene.burst(c[0], c[1], D.TYPES[mv.type].color, r.eff > 1 ? 22 : 14, 220, 300);
    WK.Sound.play(r.eff > 1 ? 'superHit' : r.eff < 1 ? 'weak' : 'hit');
    B.anim[other].flash = 0.45;
    Rules.hurt(d, r.dmg);
    if (other === 'foe' && B.opts.unfaintable && d.hp <= 0) d.hp = 1;
    const T = B.anim[other];
    await animate(0.32, (k) => { T.x = Math.round(Math.sin(k * Math.PI * 6) * 3 * (1 - k)); });
    C.refreshBoxes();
    await wait(250);
    if (r.crit) await UI.msg('A lucky hit!', 800);
    if (r.eff > 1) await UI.msg('It\'s super effective!', 1000);
    else if (r.eff < 1) await UI.msg('It\'s not very effective...', 1000);
    if (other === 'foe' && B.opts.unfaintable && d.hp === 1) await UI.msg(C.sp(d).name + ' is worn out, but it won\'t go down. It might fit in a jar now.', 1600);
  }

  async function doWeaken(side, mv, label) {
    const B = C.B, other = side === 'me' ? 'foe' : 'me', c = C.center(other);
    if (!Rules.lowerStage(B.st[other], mv.stat)) { await UI.msg(C.nameOf(other) + '\'s ' + label + ' won\'t go any lower.', 1000); return; }
    Scene.burst(c[0], c[1], D.TYPES[mv.type].color, 12, 90, 60);
    WK.Sound.play('weak');
    await UI.msg(C.nameOf(other) + '\'s ' + label + ' fell!', 900);
  }

  async function doSupport(side, a, mv) {
    const B = C.B, c = C.center(side);
    if (mv.kind === 'heal') {
      if (Rules.heal(a, mv.amount) === 0) { await UI.msg('But it is already full of energy.', 1000); return; }
      Scene.burst(c[0], c[1], '#a6ffb0', 16, 120, -80);
      WK.Sound.play('heal'); C.refreshBoxes();
      await UI.msg(C.nameOf(side) + ' recovered some health.', 1000);
      return;
    }
    const label = mv.stat === 'atk' ? 'power' : 'guard';
    if (mv.kind === 'weaken') { await doWeaken(side, mv, label); return; }
    if (!Rules.raiseStage(B.st[side], mv.stat)) { await UI.msg(C.nameOf(side) + '\'s ' + label + ' won\'t go any higher.', 1000); return; }
    Scene.burst(c[0], c[1], D.TYPES[mv.type].color, 14, 100, -160);
    WK.Sound.play('buff');
    await UI.msg(C.nameOf(side) + '\'s ' + label + ' rose!', 900);
  }

  async function doMove(side, id) {
    const B = C.B, other = side === 'me' ? 'foe' : 'me';
    const a = side === 'me' ? C.myMon() : B.wild, d = side === 'me' ? B.wild : C.myMon();
    const mv = D.MOVES[id];
    await UI.msg(C.nameOf(side) + ' used ' + mv.name + '!', 650);
    if (mv.kind === 'hit') await doHit(side, other, a, d, mv, id);
    else await doSupport(side, a, mv);
  }

  const foeMove = () => Rules.foeChoice(C.B.wild, C.sp(C.myMon()).type, rng, C.B.st.foe, C.B.opts.best || 0);

  async function showXpEvents(m, events) {
    for (let i = 0; i < events.length; i++) {
      const e = events[i], name = C.sp(m).name;
      if (e.type === 'level') { WK.Sound.play('level'); C.refreshBoxes(); await UI.msg(name + ' grew to level ' + e.lv + '!', 1200); }
      else if (e.forgot) await UI.msg(name + ' forgot ' + D.MOVES[e.forgot].name + ' and learned ' + D.MOVES[e.move].name + '!', 1500);
      else await UI.msg(name + ' learned ' + D.MOVES[e.move].name + '!', 1200);
    }
  }

  /** Whoever fought gets the full XP. The rest of the team, knocked out or not, gets half and is told in one line. */
  async function grantXp() {
    const B = C.B, G = C.G, gain = Math.round(Rules.xpGain(B.wild) * (B.trainer ? 1.5 : 1)), half = Rules.shareXp(gain);
    const benched = [];
    for (let i = 0; i < G.party.length; i++) {
      const m = G.party[i];
      const fought = B.joined.has(m.uid), events = Rules.addXp(m, fought ? gain : half);
      if (!fought) { benched.push(m); if (!events.length) continue; }
      else await UI.msg(C.sp(m).name + ' gained ' + gain + ' XP.', 900);
      C.refreshBoxes();
      await showXpEvents(m, events);
    }
    if (benched.length) await UI.msg('The rest of the team watched and gained ' + half + ' XP each.', 900);
  }

  /** A duel won with nobody on Ren's team knocked out: bonus XP for everyone, counted in Play stats. */
  async function cleanWin() {
    const B = C.B, G = C.G, bonus = Rules.cleanBonus(B.foes);
    B.clean = true;
    await UI.msg('Clean win! Nobody on Ren\'s team went down. Everyone gets ' + bonus + ' bonus XP.', 1400);
    for (let i = 0; i < G.party.length; i++) {
      const events = Rules.addXp(G.party[i], bonus);
      C.refreshBoxes();
      await showXpEvents(G.party[i], events);
    }
  }

  async function faintAnim(side) {
    WK.Sound.play('faint');
    const A = C.B.anim[side];
    await animate(0.5, (k) => { A.y = k * 30; A.a = 1 - k; });
  }

  /** After each move: did anyone faint? Returns 'won', 'lost' or null. */
  async function resolveFaints() {
    const B = C.B, G = C.G;
    if (B.wild.hp <= 0) {
      await faintAnim('foe');
      await UI.msg(C.nameOf('foe') + ' is out of the fight.', 900);
      await grantXp();
      if (B.foeIdx + 1 >= B.foes.length) { if (B.trainer && B.downs === 0) await cleanWin(); return 'won'; }
      await nextFoe();
      return null;
    }
    if (C.myMon().hp > 0) return null;
    B.downs += 1;
    await faintAnim('me');
    await UI.msg(C.sp(C.myMon()).name + ' can\'t go on!', 1000);
    if (!G.party.some((p) => p.hp > 0)) {
      await UI.msg('Ren has no creatures left who can fight.', 1400);
      return 'lost';
    }
    const idx = await C.chooseForced();
    B.anim.me.y = 0;
    await C.sendOut(idx);
    B.swappedByFaint = true;
    return null;
  }

  /** A trainer sends out their next creature. */
  async function nextFoe() {
    const B = C.B, A = B.anim.foe;
    B.foeIdx += 1; B.wild = B.foes[B.foeIdx]; B.st.foe.atk = 0; B.st.foe.def = 0;
    A.x = 0; A.y = 0; A.a = 1; A.s = 0;
    C.refreshBoxes();
    await UI.msg(B.trainer + ' sends out ' + C.sp(B.wild).name + '.', 900);
    await animate(0.35, (k) => { A.s = ease(k); });
    B.swappedByFaint = true;
  }

  WK.Turns = { doMove, foeMove, grantXp, resolveFaints, rng, animate, wait, ease, lerp, fx };
}(window.WK));

/* Wildkin: the opening night, the starter under the lab bench, and the ending on
   Lantern Hill. */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, People = WK.People, UI = WK.UI, Dialog = WK.Dialog;
  const { animate, fx } = WK.Anim;
  const G = () => WK.Game.state;
  const pick = { res: null };

  /* ---------- a new game ---------- */
  async function openingNight() {
    WK.Game.scene = 'intro';
    fx.fade = 1;
    await Dialog.talk(People.SCENES.intro);
    const s = WK.SaveFormat.freshState();
    WK.Game.begin(s, true);
    await WK.Story.busy(async () => {
      await animate(0.8, (k) => { fx.fade = 1 - k; });
      fx.fade = 0;
      await Dialog.talk(People.SCENES.wake);
      UI.banner(WK.World.mapOf(WK.Play.world, s.map).name);
    });
    WK.Game.save(true);
  }

  function starterButton(id) {
    const sp = Rules.species(id), b = UI.node('button', 'starter nav');
    b.appendChild(UI.pixelCanvas(id, 64, 3));
    const t = UI.node('div');
    t.appendChild(UI.node('b', '', sp.name));
    t.appendChild(UI.badge(sp.type));
    t.appendChild(UI.node('small', '', sp.blurb));
    b.appendChild(t);
    b.addEventListener('click', () => { if (pick.res) { const r = pick.res; pick.res = null; r(id); } });
    return b;
  }

  /** Varga's three under the bench. Resolves once Ren has taken one. */
  async function chooseStarter() {
    const s = G(), list = document.getElementById('starterList');
    list.innerHTML = '';
    for (let i = 0; i < D.WORLD.starters.length; i++) list.appendChild(starterButton(D.WORLD.starters[i]));
    UI.overlay(UI.el.starter, true);
    const id = await new Promise((res) => { pick.res = res; });
    UI.overlay(UI.el.starter, false);
    WK.Sound.play('caught');
    s.party.push(Rules.makeMon(id, D.WORLD.starterLevel, WK.Story.newUid()));
    s.seen.add(id); s.caught.add(id);
    s.flags.add('hasStarter'); s.flags.add('starter:' + id);
    WK.Story.give(s, 'jar', D.WORLD.startJars);
    await Dialog.say('', [Rules.species(id).name + ' climbs onto Ren\'s shoulder and stays there.']);
    await WK.Story.showEntry(id);
    await Dialog.talk(People.SCENES.starterPicked);
    WK.Game.save(true);
    const teo = WK.Play.folk.find((f) => f.kind === 'npc' && f.npc.id === 'teo');
    if (teo) setTimeout(() => WK.Story.teoDuel(teo), 0);
  }

  /* ---------- the end of the story ---------- */
  async function ending() {
    const s = G();
    await animate(0.8, (k) => { fx.fade = k; });
    await Dialog.talk(People.SCENES.ending);
    s.won = true;
    await animate(0.6, (k) => { fx.fade = 1 - k; });
    fx.fade = 0;
    WK.Game.save(true);
    WK.Sound.play('win');
    WK.Game.showWin();
  }

  WK.Finale = { openingNight, chooseStarter, ending };
}(window.WK));

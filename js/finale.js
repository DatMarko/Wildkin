/* Wildkin: the opening of the story, and the night on Lantern Hill. */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, World = WK.World, UI = WK.UI, Dialog = WK.Dialog;
  const F = D.STORY.finale;
  const G = () => WK.Game.state;

  async function atSteps() {
    const stage = World.finaleStage(G());
    if (stage === 'locked') await Dialog.talk(F.locked);
  }

  async function goodbye() {
    const s = G();
    const i = await Dialog.ask('', F.goodbye, F.choices);
    if (i === 0) { await Dialog.talk(F.notYet); return; }
    await Dialog.talk(F.farewell);
    s.flags.add('ending'); s.won = true;
    WK.Game.save(true);
    WK.Sound.play('win');
    WK.Game.showWin();
  }

  async function lumoth(battle) {
    const s = G();
    await Dialog.talk(F.approach);
    if (s.jars < 1) { s.jars = 1; WK.Game.updateHud(); await Dialog.say('', ['Gran\'s old jar is still at the bottom of your bag. One will do.']); }
    const wild = Rules.makeMon(D.WORLD.finaleSpecies, D.WORLD.finaleLevel, WK.Story.newUid());
    const out = await battle(wild, { zone: 'h', noRun: true, unfaintable: true, scripted: true });
    if (out.result !== 'caught') return;
    await Dialog.talk(F.after);
    await goodbye();
  }

  /** Gran's bench: the last page, then the goodbye. */
  async function atBench(battle) {
    const stage = World.finaleStage(G());
    if (stage === 'notNight') { await Dialog.talk(F.notNight); return; }
    if (stage === 'battle') { await lumoth(battle); return; }
    if (stage === 'goodbye') { await goodbye(); return; }
    await Dialog.say('', ['Gran\'s bench. From up here you can see the whole of Thistledown, all the way to the lake.']);
  }

  /* ---------- a new game: the night in the lab ---------- */
  async function openingNight() {
    WK.Game.scene = 'intro';
    await Dialog.talk(D.STORY.intro);
    showStarters();
  }

  function starterButton(id) {
    const sp = Rules.species(id), b = UI.node('button', 'starter nav');
    b.appendChild(UI.portraitCanvas(id, 200));
    const t = UI.node('div');
    t.appendChild(UI.node('b', '', sp.name));
    t.appendChild(UI.badge(sp.type));
    t.appendChild(UI.node('small', '', sp.blurb));
    b.appendChild(t);
    b.addEventListener('click', () => { chooseStarter(id); });
    return b;
  }

  function showStarters() {
    const list = document.getElementById('starterList');
    list.innerHTML = '';
    for (let i = 0; i < D.WORLD.starters.length; i++) list.appendChild(starterButton(D.WORLD.starters[i]));
    UI.overlay(UI.el.starter, true);
  }

  async function chooseStarter(id) {
    WK.Sound.play('caught');
    UI.overlay(UI.el.starter, false);
    const s = WK.SaveFormat.freshState();
    s.party = [Rules.makeMon(id, D.WORLD.starterLevel, WK.Story.newUid())];
    s.seen.add(id); s.caught.add(id);
    WK.Game.begin(s, true);
    await WK.Story.busy(async () => {
      await Dialog.say('', [Rules.species(id).name + ' climbs into your coat pocket and refuses to come out. One page is whole again.']);
      await WK.Story.showPage(id);
      await Dialog.talk(['Ren: Professor Varga said she would meet me outside the Science Hall. I have some explaining to do.']);
    });
    WK.Game.save(false);
  }

  WK.Finale = { atSteps, atBench, openingNight };
}(window.WK));

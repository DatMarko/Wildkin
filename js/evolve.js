/* Wildkin: a creature growing into its next stage. The screen dims, the old and new
   shapes flash white, faster and faster, and the new one appears in colour. It runs
   after a battle for every team member that has reached its growing level. */
(function (WK) {
  'use strict';
  const Rules = WK.Rules, UI = WK.UI, Dialog = WK.Dialog;
  const { wait } = WK.Anim;
  const FLASHES = 14;
  const SIZE = 64, SCALE = 3;
  const MAX_STEPS = 2;          // a creature can grow at most twice in one go (a long-unplayed save)

  const box = () => document.getElementById('evoPic');

  function frame(id, white) {
    const b = box();
    b.innerHTML = '';
    const c = UI.pixelCanvas(id, SIZE, SCALE);
    if (white) c.classList.add('white');
    b.appendChild(c);
  }

  /** Show one creature growing up and change it. Adds the new kind to the log. */
  async function grow(s, m) {
    const from = Rules.species(m.id), into = Rules.species(Rules.evoReady(m));
    const ov = document.getElementById('evolve');
    frame(from.id, false);
    ov.classList.add('on');
    await Dialog.say('', ['Something is happening to ' + from.name + '.']);
    WK.Sound.play('buff');
    for (let i = 0; i < FLASHES; i++) {
      frame(i % 2 ? into.id : from.id, true);
      await wait(Math.max(60, 380 - i * 24));
    }
    Rules.evolve(m);
    s.seen.add(m.id); s.caught.add(m.id);
    frame(into.id, false);
    WK.Sound.play('caught');
    await Dialog.say('', [from.name + ' grew into ' + into.name + '!', into.blurb]);
    ov.classList.remove('on');
  }

  /** Grow every team member that is ready. Returns how many grew. */
  async function checkTeam(s) {
    let n = 0;
    for (let i = 0; i < s.party.length; i++) {
      for (let k = 0; k < MAX_STEPS && Rules.evoReady(s.party[i]); k++) { await grow(s, s.party[i]); n += 1; }
    }
    return n;
  }

  WK.Evolve = { grow, checkTeam };
}(window.WK));

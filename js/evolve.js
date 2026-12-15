/* Wildkin: the merge scene. The screen dims, the old and new shapes flash white, faster and
   faster, and the new one appears in colour. Used when two creatures merge on a run. */
(function (WK) {
  'use strict';
  const Rules = WK.Rules, UI = WK.UI, Dialog = WK.Dialog;
  const { wait } = WK.Anim;
  const FLASHES = 14;
  const SIZE = 64, SCALE = 3;

  const box = () => document.getElementById('evoPic');

  function frame(id, white) {
    const b = box();
    b.innerHTML = '';
    const c = UI.pixelCanvas(id, SIZE, SCALE);
    if (white) c.classList.add('white');
    b.appendChild(c);
  }

  /** Show a merge: fromId flashing into intoId (the same id when only a move passed on), then the lines. */
  async function show(fromId, intoId, lines) {
    const ov = document.getElementById('evolve');
    frame(fromId, false);
    ov.classList.add('on');
    await Dialog.say('', ['The two of them press together. Something is happening to ' + Rules.species(fromId).name + '.']);
    WK.Sound.play('buff');
    for (let i = 0; i < FLASHES; i++) {
      frame(i % 2 ? intoId : fromId, true);
      await wait(Math.max(60, 380 - i * 24));
    }
    frame(intoId, false);
    WK.Sound.play('caught');
    await Dialog.say('', lines);
    ov.classList.remove('on');
  }

  WK.Evolve = { show };
}(window.WK));

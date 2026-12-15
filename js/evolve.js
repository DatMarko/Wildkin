/* Wildkin: the merge scene. The screen dims, the old and new shapes flash white, faster and
   faster, and the new one appears in colour. Used when two creatures merge on a run. */
(function (WK) {
  'use strict';
  const Rules = WK.Rules, UI = WK.UI, Dialog = WK.Dialog;
  const { wait } = WK.Anim;
  const FLASHES = 14;
  const SIZE = 64, SCALE = 3;

  const box = () => document.getElementById('evoPic');

  function frame(id, white, mix) {
    const b = box();
    b.innerHTML = '';
    const c = UI.pixelCanvas(id, SIZE, SCALE, 'full', mix);
    if (white) c.classList.add('white');
    b.appendChild(c);
  }

  /**
   * Show a merge: the old look flashing into the new, then the lines. look: { fromMix, intoMix, fromName },
   * the kinds whose traits each look carries (null for none) and the name the creature had before.
   */
  async function show(fromId, intoId, lines, look) {
    const ov = document.getElementById('evolve'), k = look || {};
    frame(fromId, false, k.fromMix);
    ov.classList.add('on');
    await Dialog.say('', ['The two of them press together. Something is happening to ' + (k.fromName || Rules.species(fromId).name) + '.']);
    WK.Sound.play('buff');
    for (let i = 0; i < FLASHES; i++) {
      if (i % 2) frame(intoId, true, k.intoMix); else frame(fromId, true, k.fromMix);
      await wait(Math.max(60, 380 - i * 24));
    }
    frame(intoId, false, k.intoMix);
    WK.Sound.play('caught');
    await Dialog.say('', lines);
    ov.classList.remove('on');
  }

  WK.Evolve = { show };
}(window.WK));

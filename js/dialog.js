/* Wildkin: the dialog box. Lines of speech, narration and choices. */
(function (WK) {
  'use strict';
  const UI = WK.UI, el = UI.el;
  const q = { who: '', lines: [], at: 0, res: null, choose: null };
  const type = { text: '', shown: 0, timer: 0 };
  const CHARS_PER_TICK = 2, TICK_MS = 22;

  /** Show a line letter by letter, like a handheld text box. */
  function write(text) {
    clearTimeout(type.timer);
    type.text = text; type.shown = 0;
    el.dlgText.textContent = '';
    el.dialog.classList.add('typing');
    tick();
  }
  function tick() {
    type.shown = Math.min(type.text.length, type.shown + CHARS_PER_TICK);
    el.dlgText.textContent = type.text.slice(0, type.shown);
    if (type.shown < type.text.length) type.timer = setTimeout(tick, TICK_MS);
    else el.dialog.classList.remove('typing');
  }
  function finishLine() {
    if (type.shown >= type.text.length) return false;
    clearTimeout(type.timer);
    type.shown = type.text.length; el.dlgText.textContent = type.text; el.dialog.classList.remove('typing');
    return true;
  }

  function open() { UI.show(el.dialog, true); }
  function close() {
    UI.show(el.dialog, false);
    el.dlgChoices.innerHTML = '';
    el.dialog.classList.remove('asking');
  }

  /** Show lines from one speaker, one per tap. */
  function say(who, lines) {
    WK.Check.check(Array.isArray(lines) && lines.length > 0, 'say needs lines');
    return new Promise((res) => {
      q.who = who || ''; q.lines = lines; q.at = 0; q.res = res; q.choose = null;
      el.dlgWho.textContent = q.who;
      el.dialog.classList.toggle('named', !!q.who);
      open();
      write(lines[0]);
    });
  }

  /** Advance to the next line. Returns true when the dialog took the key. */
  function advance() {
    if (!q.res || q.choose) return !!q.choose;
    if (finishLine()) return true;
    WK.Sound.play('blip');
    q.at += 1;
    if (q.at < q.lines.length) { write(q.lines[q.at]); return true; }
    const r = q.res;
    q.res = null;
    close();
    r();
    return true;
  }

  /** "Name: text" lines are spoken by Name; other lines are narration. */
  function splitSpeaker(line) {
    const i = line.indexOf(': ');
    return i > 0 && i < 18 ? [line.slice(0, i), line.slice(i + 2)] : ['', line];
  }

  async function talk(lines) {
    for (let i = 0; i < lines.length; i++) {
      const parts = splitSpeaker(lines[i]);
      await say(parts[0], [parts[1]]);
    }
  }

  /** Ask a question with buttons. Resolves with the index of the chosen answer. */
  function ask(who, question, choices) {
    WK.Check.check(Array.isArray(choices) && choices.length > 0 && choices.length <= 4, 'ask needs 1 to 4 choices');
    return new Promise((res) => {
      q.who = who || ''; q.lines = [question]; q.at = 0; q.res = null;
      q.choose = (i) => { q.choose = null; close(); WK.Sound.play('blip'); res(i); };
      el.dlgWho.textContent = q.who;
      el.dialog.classList.toggle('named', !!q.who);
      clearTimeout(type.timer); type.text = question; type.shown = question.length;
      el.dlgText.textContent = question;
      el.dlgChoices.innerHTML = '';
      for (let i = 0; i < choices.length; i++) {
        const b = UI.node('button', 'btn nav', choices[i]);
        b.addEventListener('click', (e) => { e.stopPropagation(); if (q.choose) q.choose(i); });
        el.dlgChoices.appendChild(b);
      }
      el.dialog.classList.add('asking');
      open();
      UI.selectFirst(el.dlgChoices);
    });
  }

  el.dialog.addEventListener('click', () => { advance(); });

  WK.Dialog = {
    say, talk, ask, advance, splitSpeaker,
    get open() { return !!q.res || !!q.choose; },
  };
}(window.WK));

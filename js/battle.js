/* Wildkin: how a battle plays. The maths lives in rules.js; this file runs the
   turns, shows the messages and moves the pictures. */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, UI = WK.UI, el = UI.el, Scene = WK.BattleScene;
  const { animate, wait, ease, lerp, fx } = WK.Anim;
  const MAX_TURNS = 200;
  let B = null;     // the battle in progress
  let G = null;     // the game state during that battle

  const sp = (m) => Rules.species(m.id);
  const myMon = () => G.party[B.meIdx];
  const nameOf = (side) => (side === 'foe' ? (B.trainer ? B.trainer + '\'s ' : 'The wild ') + sp(B.wild).name : Rules.nameOf(myMon()));
  const ROMAN = ['I', 'II', 'III'];
  /** The small tag beside a name: Boss for a run's boss, Legend for the two old ones, else the form (I to III). */
  const formTag = (m) => (m.boost ? 'Boss' : sp(m).rank === 'legend' ? 'Legend' : 'Form ' + ROMAN[sp(m).stage - 1]);
  const center = (side) => { const P = Scene.S.pos[side]; return [P.x + B.anim[side].x, P.y - P.s * 0.4]; };

  function refreshBoxes() {
    const w = B.wild, wf = w.hp / Rules.maxHp(w);
    el.foeName.textContent = sp(w).name; el.foeLv.textContent = formTag(w); UI.typeBadge(el.foeType, sp(w).type);
    el.foeHp.style.width = wf * 100 + '%'; el.foeHp.style.background = UI.hpColor(wf);
    el.foeCaught.style.visibility = G.caught.has(w.id) && !B.trainer ? 'visible' : 'hidden';
    const m = myMon();
    if (!m) return;
    const mf = m.hp / Rules.maxHp(m);
    el.myName.textContent = Rules.nameOf(m); el.myName.classList.toggle('long', el.myName.textContent.length > 14); el.myLv.textContent = formTag(m); UI.typeBadge(el.myType, sp(m).type);
    el.myHp.style.width = mf * 100 + '%'; el.myHp.style.background = UI.hpColor(mf);
    el.myHpText.textContent = m.hp + ' / ' + Rules.maxHp(m) + ' HP';
  }

  function setActions(list, cls) {
    el.actions.className = 'actions ' + (cls || '');
    el.actions.innerHTML = '';
    for (let i = 0; i < list.length; i++) {
      const b = list[i], n = UI.node('button', 'btn nav' + (b.wide ? ' wide' : '') + (b.back ? ' back' : ''));
      n.appendChild(UI.node('span', '', b.label));
      if (b.sub) { const s = UI.node('small', '', b.sub); s.style.background = b.color || 'rgba(255,255,255,.8)'; n.appendChild(s); }
      if (b.disabled) n.disabled = true;
      n.addEventListener('click', () => { WK.Sound.play(b.back ? 'back' : 'blip'); b.on(); });
      el.actions.appendChild(n);
    }
    UI.selectFirst(el.actions);
  }

  /** What a move is for, shown under its name: the type for an attack, the job for the rest. */
  function moveJob(mv) {
    if (mv.kind === 'hit') return D.TYPES[mv.type].name;
    if (mv.kind === 'heal') return 'Heal';
    if (mv.kind === 'weaken') return 'Weaken';
    return mv.stat === 'def' ? 'Guard up' : 'Power up';
  }

  function moveButtons(m, res, back) {
    const foeType = sp(B.wild).type;
    return Rules.battleMoves(m).map((id) => {
      const mv = D.MOVES[id], eff = mv.kind === 'hit' ? D.effectiveness(mv.type, foeType) : 1;
      return { label: mv.name + (eff > 1 ? ' ▲' : eff < 1 ? ' ▼' : ''), sub: moveJob(mv), color: D.TYPES[mv.type].color, on: () => res({ type: 'move', move: id }) };
    }).concat([{ label: 'Back', back: true, wide: true, on: back }]);
  }

  function teamButtons(res, back, includeCurrent, hurtOnly) {
    const list = [];
    for (let i = 0; i < G.party.length; i++) {
      const p = G.party[i];
      if ((i === B.meIdx && !includeCurrent) || p.hp <= 0) continue;
      if (hurtOnly && p.hp >= Rules.maxHp(p)) continue;
      const f = p.hp / Rules.maxHp(p);
      list.push({ label: Rules.nameOf(p) + (p.gear ? ' +' : ''), sub: p.hp + '/' + Rules.maxHp(p), color: f > 0.5 ? '#6ee08a' : '#ffc14d', on: () => res(i) });
    }
    if (back) list.push({ label: 'Back', back: true, wide: true, on: back });
    return list;
  }

  function bagButtons(res, back) {
    const bag = G.bag, list = [];
    list.push({ label: 'Specimen jar', sub: 'x' + (bag.jar || 0), color: '#cfe8f0', disabled: !(bag.jar > 0),
      on: () => (B.trainer ? noJar(back) : res({ type: 'jar' })) });
    const items = ['bun', 'broth'];
    for (let i = 0; i < items.length; i++) {
      const k = items[i], it = D.ITEMS[k];
      list.push({ label: it.name, sub: 'x' + (bag[k] || 0), color: '#f8d878', disabled: !(bag[k] > 0),
        on: () => { el.log.textContent = 'Give the ' + it.name.toLowerCase() + ' to which creature?'; setActions(teamButtons((idx) => res({ type: 'item', item: k, idx }), back, true, true)); } });
    }
    list.push({ label: 'Back', back: true, wide: true, on: back });
    return list;
  }

  async function noJar(back) {
    el.actions.innerHTML = '';
    await UI.msg('That one belongs to ' + B.trainer + '. A jar won\'t take it.', 1300);
    back();
  }

  function chooseAction() {
    return new Promise((res) => {
      const m = myMon();
      const root = () => {
        el.log.textContent = 'What will ' + Rules.nameOf(m) + ' do?';
        const others = G.party.filter((p, i) => i !== B.meIdx && p.hp > 0).length;
        setActions([
          { label: 'Fight', on: () => { el.log.textContent = 'Pick a move.'; setActions(moveButtons(m, res, root), 'moves4'); } },
          { label: 'Bag', sub: 'jars x' + (G.bag.jar || 0), color: '#cfe8f0', on: () => { el.log.textContent = 'Use what?'; setActions(bagButtons(res, root)); } },
          { label: 'Team', on: () => { el.log.textContent = 'Switch to which creature?'; setActions(teamButtons((i) => res({ type: 'swap', idx: i }), root, false)); }, disabled: others === 0 },
          { label: 'Run', on: () => res({ type: 'run' }), disabled: !!B.trainer },
        ]);
      };
      root();
    });
  }

  function chooseForced() {
    return new Promise((res) => {
      el.log.textContent = 'Who will you send out next?';
      setActions(teamButtons(res, null, false));
    });
  }

  async function sendOut(idx) {
    B.meIdx = idx; B.st.me.atk = 0; B.st.me.def = 0; B.joined.add(G.party[idx].uid);
    refreshBoxes();
    const a = B.anim.me; a.s = 0; a.a = 1; a.x = 0; a.y = 0;
    await UI.msg('Go, ' + Rules.nameOf(myMon()) + '!', 600);
    await animate(0.35, (k) => { a.s = ease(k); });
  }

  async function recall() {
    const a = B.anim.me;
    await UI.msg('Come back, ' + Rules.nameOf(myMon()) + '!', 450);
    await animate(0.25, (k) => { a.s = 1 - k; });
  }

  WK.BattleCore = {
    get B() { return B; }, set B(v) { B = v; },
    get G() { return G; }, set G(v) { G = v; },
    MAX_TURNS, sp, formTag, myMon, nameOf, center, refreshBoxes, setActions, chooseAction, chooseForced, sendOut, recall,
    animate, wait, ease, lerp, fx,
  };
}(window.WK));

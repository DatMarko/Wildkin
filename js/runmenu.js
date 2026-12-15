/* Wildkin: the run parts of the pause menu. The team on a run (gear and merging), the lab bench between
   runs (partner and gear to bring), and the workbench in the bag (making gear from materials). */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, Runs = WK.Runs, UI = WK.UI, el = UI.el, node = UI.node;
  const R = { pick: null, matA: null, matB: null }; // pick: { kind: 'gear' | 'merge', uid, donor }
  const G = () => WK.Game.state;
  const ROMAN = ['I', 'II', 'III'];

  function redraw() { WK.Sound.play('blip'); WK.Menu.render(); UI.selectFirst(el.menu); }
  function changed() { WK.Game.save(true); R.pick = null; redraw(); }
  function sect(body, t) { body.appendChild(node('div', 'sect', t)); }
  function btn(text, fn, cls) { const b = node('button', 'btn nav ' + (cls || ''), text); b.onclick = fn; return b; }
  function note(body, t) { body.appendChild(node('p', 'statnote', t)); }

  /** "Form II", "Legend": what stage a creature is at. */
  function formTag(id) {
    const sp = Rules.species(id);
    return sp.rank === 'legend' ? 'Legend' : 'Form ' + ROMAN[sp.stage - 1];
  }

  function gearLine(m) {
    return m.gear ? 'Wearing ' + D.GEAR[m.gear].name : 'No gear';
  }

  /** One creature's card. actions: buttons for the right-hand side. */
  function monCard(m, actions, lead) {
    const sp = Rules.species(m.id), row = node('div', 'mon' + (m.hp <= 0 ? ' fainted' : ''));
    row.appendChild(UI.pixelCanvas(m.id, 32, 2, 'full', m.mix));
    const mid = node('div'), top = node('div');
    top.appendChild(node('span', 'nm', Rules.nameOf(m)));
    top.appendChild(node('span', 'lv', formTag(m.id)));
    if (lead) top.appendChild(node('span', 'lead', 'LEAD'));
    mid.appendChild(top); mid.appendChild(UI.badge(sp.type));
    const bar = node('div', 'mini'), f = node('div'), fr = m.hp / Rules.maxHp(m);
    f.style.width = fr * 100 + '%'; f.style.background = UI.hpColor(fr);
    bar.appendChild(f); mid.appendChild(bar);
    mid.appendChild(node('div', 'moves', m.hp + '/' + Rules.maxHp(m) + ' HP · ' + gearLine(m)));
    mid.appendChild(node('div', 'moves', Rules.battleMoves(m).map((k) => D.MOVES[k].name).join(', ')));
    row.appendChild(mid);
    const side = node('div', 'acts');
    for (let i = 0; i < actions.length; i++) side.appendChild(actions[i]);
    row.appendChild(side);
    return row;
  }

  function act(text, fn) { const a = node('button', 'act nav', text); a.onclick = fn; return a; }

  /* ---------- on a run ---------- */
  function runActions(s, m, i) {
    const out = [];
    if (i > 0) out.push(act('Lead', () => { s.party.unshift(s.party.splice(i, 1)[0]); changed(); }));
    const toggle = (kind) => () => { R.pick = R.pick && R.pick.uid === m.uid && R.pick.kind === kind ? null : { kind, uid: m.uid, donor: null }; redraw(); };
    out.push(act('Gear', toggle('gear')));
    if (s.party.length > 1) out.push(act('Merge', toggle('merge')));
    return out;
  }

  function gearChoices(body, s, m) {
    const pack = s.run.gear;
    if (!pack.length && !m.gear) { note(body, 'No gear in the pack. Make some at the workbench in the Bag.'); return; }
    const kinds = [...new Set(pack)]; // one button for each kind of gear
    for (let i = 0; i < kinds.length; i++) {
      const id = kinds[i], g = D.GEAR[id];
      const b = btn('Put on ' + g.name + ': ' + g.desc, () => { Runs.equip(s, m.uid, id); changed(); });
      if (i === 0) b.dataset.first = '1';
      body.appendChild(b);
    }
    if (m.gear) body.appendChild(btn('Take off ' + D.GEAR[m.gear].name, () => { Runs.equip(s, m.uid, null); changed(); }));
  }

  /** What merging donor into m does, in words: the result if it can, or why it cannot. */
  function mergeText(m, donor) {
    const r = Rules.mergeResult(m, donor), a = Rules.nameOf(m), b = Rules.species(donor.id).name;
    const grown = r.into && r.into !== m.id ? 'grows into ' + (G().seen.has(r.into) ? Rules.species(r.into).name : 'its next form') : '';
    if (r.kind === 'grow') return a + ' ' + grown + '.';
    if (r.kind === 'mix') {
      const did = [grown || 'keeps its form', r.move ? 'learns ' + D.MOVES[r.move].name : '', 'takes on ' + D.MIXES[r.mix].look + ' from ' + b];
      return a + ' ' + did.filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1') + '.';
    }
    return { legend: 'Can\'t merge: legends do not merge.', 'last form': 'Can\'t merge: ' + a + ' is fully grown, and two of the same kind have nothing new to give each other.',
      'nothing new': 'Can\'t merge: ' + a + ' already has ' + b + '\'s look and best move.' }[r.why];
  }

  async function doMerge(s, m, donor) {
    const fromName = Rules.nameOf(m);
    const r = Runs.mergeTeam(s, m.uid, donor.uid);
    R.pick = null;
    WK.Menu.close(true);
    await WK.Evolve.show(r.from, m.id, mergeLines(r, m, fromName), { fromMix: r.fromMix, intoMix: m.mix, fromName });
    s.seen.add(m.id); s.caught.add(m.id);
    WK.Game.save(true);
    WK.Menu.open('team');
  }

  /** What the merge scene says afterwards. */
  function mergeLines(r, m, fromName) {
    const now = Rules.nameOf(m), donor = Rules.species(r.donor).name;
    if (r.kind === 'grow') return [fromName + ' grew into ' + now + '!', Rules.species(m.id).blurb];
    const lines = [r.from !== m.id ? fromName + ' grew into ' + now + '!' : fromName + ' is now ' + now + '.',
      'It has ' + D.MIXES[r.mix].look + ', from ' + donor + '.'];
    if (r.move) lines.push('It learned ' + D.MOVES[r.move].name + ' from ' + donor + ' too.');
    return lines;
  }

  /** The yes/no box once a partner for the merge is picked. Separate buttons, so a quick double tap cannot merge by accident. */
  function mergeConfirm(body, s, m, d) {
    const box = node('div', 'confirm');
    const who = d.id === m.id ? 'the other ' + Rules.species(d.id).name + ' into this one' : Rules.species(d.id).name + ' into ' + Rules.nameOf(m);
    box.appendChild(node('p', 'statnote', 'Merge ' + who + '? ' +
      mergeText(m, d) + ' ' + Rules.species(d.id).name + ' leaves the team for good.' + (d.gear ? ' Its gear goes back in the pack.' : '')));
    const row = node('div', 'confirmrow');
    const yes = btn('Yes, merge', () => { doMerge(s, m, d); }, 'primary');
    yes.dataset.first = '1';
    row.appendChild(yes);
    row.appendChild(btn('Cancel', () => { R.pick.donor = null; redraw(); }));
    box.appendChild(row);
    body.appendChild(box);
    return box;
  }

  function mergeChoices(body, s, m) {
    const name = Rules.nameOf(m);
    sect(body, 'Merge into ' + name + ': pick the one that joins it');
    note(body, 'Any two merge. ' + name + ' grows into its next form if it has one. A different kind also gives it that creature\'s best move and part of its look. The other one is used up.');
    const others = s.party.filter((p) => p.uid !== m.uid);
    let focus = null;
    for (let i = 0; i < others.length; i++) {
      const d = others[i], r = Rules.mergeResult(m, d), picked = R.pick.donor === d.uid;
      const b = btn(Rules.species(d.id).name + ': ' + mergeText(m, d), () => { R.pick.donor = d.uid; redraw(); }, picked ? 'on' : '');
      if (r.kind === 'no') b.disabled = true;
      body.appendChild(b);
      if (picked) focus = mergeConfirm(body, s, m, d);
    }
    if (!focus) focus = body.lastChild;
    requestAnimationFrame(() => { if (focus && focus.scrollIntoView) focus.scrollIntoView({ block: 'nearest' }); });
  }

  function runTeam(body, s) {
    sect(body, 'Run team (' + s.party.length + '/' + D.WORLD.maxParty + ')');
    for (let i = 0; i < s.party.length; i++) {
      const m = s.party[i];
      body.appendChild(monCard(m, runActions(s, m, i), i === 0));
      if (!R.pick || R.pick.uid !== m.uid) continue;
      if (R.pick.kind === 'gear') gearChoices(body, s, m); else mergeChoices(body, s, m);
    }
    if (s.party.length < 2) note(body, 'Catch another creature on this run and a Merge button shows up here.');
    note(body, 'This team only lasts for this run. Merge any two: the one you keep grows into its next form. Two of the same kind give a pure next form. A different kind also passes on its best move and part of its look, like a crest, a fin or moss.');
  }

  /* ---------- between runs: the lab bench ---------- */
  function penList(body, s) {
    const pen = Runs.penKinds(s.caught);
    sect(body, 'The pen (' + pen.length + ')');
    note(body, 'Any first form in your log can go out as your partner.');
    for (let i = 0; i < pen.length; i++) {
      const id = pen[i], sp = Rules.species(id), on = s.partner === id;
      const b = btn((on ? 'Partner: ' : 'Take ') + sp.name + ' (' + D.TYPES[sp.type].name + ')', () => {
        if (!on) { Runs.choosePartner(s, id, WK.Story.newUid()); changed(); }
      }, on ? 'primary' : '');
      body.appendChild(b);
    }
  }

  function kitList(body, s) {
    sect(body, 'Gear to bring');
    const made = Object.keys(D.GEAR).filter((k) => s.recipes.has(k));
    if (!made.length) { note(body, 'Ren has not made any gear yet. Once he has made a piece on a run, he can bring one like it.'); return; }
    body.appendChild(btn(s.kit ? 'Bring nothing' : 'Bringing nothing', () => { Runs.chooseKit(s, null); changed(); }, s.kit ? '' : 'primary'));
    for (let i = 0; i < made.length; i++) {
      const g = D.GEAR[made[i]], on = s.kit === made[i];
      body.appendChild(btn((on ? 'Bringing ' : 'Bring ') + g.name + ': ' + g.desc, () => { Runs.chooseKit(s, made[i]); changed(); }, on ? 'primary' : ''));
    }
  }

  function homeTeam(body, s, atBench) {
    sect(body, 'Partner');
    if (!s.party.length) { note(body, 'Nobody yet. Room 214 is on the second floor of the Science Hall.'); return; }
    body.appendChild(monCard(s.party[0], [], false));
    note(body, 'Walk out of town to start a run. Ren takes his partner and nothing else, apart from one piece of gear he knows how to make.');
    if (!atBench) { note(body, 'Change your partner and the gear to bring at the lab bench in Room 214.'); return; }
    penList(body, s);
    kitList(body, s);
  }

  /** The Team tab. atBench: opened from the lab bench. */
  function team(body, atBench) {
    const s = G();
    if (s.run) runTeam(body, s); else homeTeam(body, s, atBench);
  }

  /* ---------- the workbench ---------- */
  function matRow(body, s, which) {
    const row = node('div', 'matrow');
    for (let i = 0; i < D.MAT_TYPES.length; i++) {
      const t = D.MAT_TYPES[i], on = R[which] === t;
      const b = node('button', 'act nav' + (on ? ' on' : ''), D.MATERIALS[t].name + ' ' + s.run.mats[t]);
      b.onclick = () => { R[which] = on ? null : t; redraw(); };
      row.appendChild(b);
    }
    body.appendChild(row);
  }

  /** What Ren knows about a pair before he tries it. */
  function known(s, a, b) {
    const g = D.recipeFor(a, b);
    if (g && s.recipes.has(g)) return 'Makes a ' + D.GEAR[g].name + '. ' + D.GEAR[g].desc;
    if (s.duds.has(D.pairKey(a, b))) return 'Ren tried this pair before. It made nothing.';
    return 'Ren has not tried this pair yet.';
  }

  function tryPair(s, a, b) {
    const r = Runs.craft(s, a, b);
    if (r.kind === 'made') UI.toast((r.fresh ? 'New gear! ' : '') + 'Ren made a ' + D.GEAR[r.gear].name + '.', 'save');
    else if (r.kind === 'dud') UI.toast('Nothing holds together. The materials are still in the bag.', 'save');
    else UI.toast('Not enough of those.', 'save');
    WK.Sound.play(r.kind === 'made' ? 'item' : 'bump');
    WK.Game.save(true); WK.Menu.render(); UI.selectFirst(el.menu);
  }

  /** One button per recipe Ren knows, so he can make it again without picking the pair. */
  function knownRecipes(body, s) {
    const gear = Object.keys(D.GEAR).filter((k) => s.recipes.has(k));
    if (!gear.length) return;
    sect(body, 'Make again');
    for (let i = 0; i < gear.length; i++) {
      const g = D.GEAR[gear[i]], a = g.mats[0], b = g.mats[1];
      const pair = a === b ? D.MATERIALS[a].name + ' x2' : D.MATERIALS[a].name + ' + ' + D.MATERIALS[b].name;
      const b2 = btn('Make ' + g.name + ' (' + pair + ')', () => tryPair(s, a, b));
      if (!Runs.hasMats(s.run, a, b)) b2.disabled = true;
      body.appendChild(b2);
    }
  }

  function workbench(body) {
    const s = G();
    if (!s.run) {
      sect(body, 'Workbench');
      note(body, 'Beaten creatures leave materials, but only out on a run. Make gear from them in this tab while you are out there.');
      return;
    }
    sect(body, 'Workbench');
    note(body, 'Pick two materials. If they make something, Ren keeps the recipe for good. If not, nothing is used up.');
    note(body, 'First material');
    matRow(body, s, 'matA');
    note(body, 'Second material');
    matRow(body, s, 'matB');
    if (R.matA && R.matB) {
      note(body, known(s, R.matA, R.matB));
      const b = btn('Try ' + D.MATERIALS[R.matA].name + ' and ' + D.MATERIALS[R.matB].name, () => tryPair(s, R.matA, R.matB), 'primary');
      if (!Runs.hasMats(s.run, R.matA, R.matB)) b.disabled = true;
      body.appendChild(b);
    }
    knownRecipes(body, s);
    sect(body, 'Pack (' + s.run.gear.length + ')');
    if (!s.run.gear.length) note(body, 'Empty. Gear in the pack can be put on in the Team tab.');
    for (let i = 0; i < s.run.gear.length; i++) note(body, D.GEAR[s.run.gear[i]].name + ': ' + D.GEAR[s.run.gear[i]].desc);
  }

  /* ---------- the journal page ---------- */
  function mergeName(key) {
    const [a, b] = key.split('>');
    const sa = D.SPECIES_BY_ID[a], sb = D.SPECIES_BY_ID[b];
    if (!sa || !sb) return key;
    if (sa.kind === sb.kind) return sa.name + ' + ' + sb.name + ': ' + (sa.evo ? 'grows into its next form' : 'nothing new');
    return sa.name + ' + ' + sb.name + ': ' + (D.MIXES[sb.kind] ? D.MIXES[sb.kind].word + ' ' + D.SPECIES_BY_ID[sa.evo || a].name : 'a mix');
  }

  function journal(body) {
    const s = G(), gear = Object.keys(D.GEAR);
    sect(body, 'Recipes: ' + gear.filter((k) => s.recipes.has(k)).length + ' of ' + gear.length);
    for (let i = 0; i < gear.length; i++) {
      const g = D.GEAR[gear[i]];
      if (s.recipes.has(gear[i])) note(body, g.name + ' (' + D.MATERIALS[g.mats[0]].name + ' + ' + D.MATERIALS[g.mats[1]].name + '): ' + g.desc);
    }
    if (s.duds.size) note(body, 'Pairs that made nothing: ' + [...s.duds].map((k) => k.split('+').map((t) => D.MATERIALS[t].name).join(' + ')).join(', ') + '.');
    sect(body, 'Merges tried (' + s.merges.size + ')');
    if (!s.merges.size) note(body, 'None yet. On a run, open the Team tab and pick Merge.');
    s.merges.forEach((k) => note(body, mergeName(k)));
  }

  WK.RunMenu = { team, workbench, journal, formTag, reset: () => { R.pick = null; } };
}(window.WK));

/* Wildkin: the pause menu. Team, Bag, Journal, the field Log, Stats, and More (saving, sound, help). */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, UI = WK.UI, el = UI.el, node = UI.node;
  const M = { tab: 'team', bookSel: null, page: 'quests', open: null, pc: false, using: null };
  const G = () => WK.Game.state;

  function after() {
    const s = G();
    WK.Check.check(s.party.length >= 1 && s.party.length <= D.WORLD.maxParty, 'the team size must stay between 1 and 6');
    WK.Sound.play('blip'); WK.Game.save(true); render(); UI.selectFirst(el.menu);
  }

  function rowAction(m, i, inParty) {
    const s = G(), act = node('button', 'act nav');
    if (!M.pc && (!inParty || i === 0)) { act.style.visibility = 'hidden'; return act; }
    if (!inParty) {
      act.textContent = 'Swap in';
      act.onclick = () => {
        const m2 = s.stash.splice(i, 1)[0];
        if (s.party.length < D.WORLD.maxParty) s.party.push(m2); else s.stash.push(s.party.splice(D.WORLD.maxParty - 1, 1, m2)[0]);
        after();
      };
      return act;
    }
    if (i > 0) { act.textContent = 'Lead'; act.onclick = () => { s.party.unshift(s.party.splice(i, 1)[0]); after(); }; return act; }
    const canStore = s.party.length > 1 && s.party.slice(1).some((p) => p.hp > 0);
    if (canStore) { act.textContent = 'Store'; act.onclick = () => { s.stash.push(s.party.shift()); after(); }; } else act.style.visibility = 'hidden';
    return act;
  }

  function monRow(m, i, inParty) {
    const sp = Rules.species(m.id), row = node('div', 'mon' + (m.hp <= 0 ? ' fainted' : ''));
    row.appendChild(UI.pixelCanvas(m.id, 32, 2));
    const mid = node('div'), top = node('div');
    top.appendChild(node('span', 'nm', sp.name));
    top.appendChild(node('span', 'lv', 'Lv ' + m.lv));
    if (inParty && i === 0) top.appendChild(node('span', 'lead', 'LEAD'));
    mid.appendChild(top); mid.appendChild(UI.badge(sp.type));
    const bar = node('div', 'mini'), f = node('div'), fr = m.hp / Rules.maxHp(m);
    f.style.width = fr * 100 + '%'; f.style.background = UI.hpColor(fr);
    bar.appendChild(f); mid.appendChild(bar);
    const xpTo = Rules.xpNeed(m.lv);
    mid.appendChild(node('div', 'moves', m.hp + '/' + Rules.maxHp(m) + ' HP · ' + (m.lv >= D.WORLD.maxLevel ? 'max level' : (xpTo - m.xp) + ' XP to next level')));
    mid.appendChild(node('div', 'moves', m.moves.map((k) => D.MOVES[k].name).join(', ')));
    row.appendChild(mid);
    row.appendChild(rowAction(m, i, inParty));
    return row;
  }

  function sect(body, t) { body.appendChild(node('div', 'sect', t)); }

  function renderTeam(body) {
    const s = G();
    sect(body, 'Your team (' + s.party.length + '/' + D.WORLD.maxParty + ')');
    for (let i = 0; i < s.party.length; i++) body.appendChild(monRow(s.party[i], i, true));
    if (!s.party.length) body.appendChild(node('p', 'statnote', 'Nobody yet. Room 214 is on the second floor of the Science Hall.'));
    if (!M.pc) body.appendChild(node('p', 'statnote', 'You can store and swap creatures at the lab computer in Room 214.'));
    if (!s.stash.length) return;
    sect(body, 'Stored on the lab computer (' + s.stash.length + ')');
    for (let i = 0; i < s.stash.length; i++) body.appendChild(monRow(s.stash[i], i, false));
  }

  function bookDetail(id) {
    const s = G(), sp = Rules.species(id), seen = s.seen.has(id), caught = s.caught.has(id);
    const det = node('div', 'detail');
    det.appendChild(UI.pixelCanvas(id, 64, 2, seen ? 'full' : 'shadow'));
    const info = node('div');
    info.appendChild(node('b', '', 'No. ' + sp.no + ' · ' + (seen ? sp.name : 'Not seen yet')));
    if (seen) { info.appendChild(node('br')); info.appendChild(UI.badge(sp.type)); }
    info.appendChild(node('p', '', seen ? sp.blurb : 'Ren has not seen this one yet. Some only show up at certain times of day.'));
    if (seen) info.appendChild(node('p', '', 'Origin: ' + sp.origin));
    if (seen && sp.evo) info.appendChild(node('p', 'statnote', 'Grows into ' + (s.seen.has(sp.evo[0]) ? Rules.species(sp.evo[0]).name : 'something new') + ' at level ' + sp.evo[1] + '.'));
    for (let i = 0; caught && i < sp.notes.length && i < 4; i++) info.appendChild(node('p', 'memory', sp.notes[i]));
    if (seen) info.appendChild(node('div', 'statline', (caught ? 'Caught' : 'Seen, not caught yet') + ' · HP ' + sp.hp + ' · Power ' + sp.atk + ' · Guard ' + sp.def + ' · Speed ' + sp.spd));
    det.appendChild(info);
    return det;
  }

  function renderBook(body) {
    const s = G();
    const first = D.SPECIES.find((x) => s.seen.has(x.id)) || D.SPECIES[0];
    const id = M.bookSel || first.id;
    body.appendChild(bookDetail(id));
    sect(body, 'Field log: ' + D.kindsLogged(s.caught) + ' of ' + D.KINDS.length + ' kinds · ' + s.caught.size + ' of ' + D.SPECIES.length + ' forms caught · ' + s.seen.size + ' seen');
    const grid = node('div', 'book');
    for (let i = 0; i < D.SPECIES.length; i++) {
      const x = D.SPECIES[i], e = node('button', 'entry nav');
      if (x.id === id) e.dataset.first = '1';
      e.appendChild(UI.pixelCanvas(x.id, 48, 2, s.seen.has(x.id) ? 'full' : 'shadow'));
      e.appendChild(node('b', '', s.seen.has(x.id) ? x.name : '???'));
      e.appendChild(node('small', '', 'No. ' + x.no));
      if (s.caught.has(x.id)) e.appendChild(node('span', 'tick', '✓'));
      e.addEventListener('click', () => { M.bookSel = x.id; WK.Sound.play('blip'); render(); UI.selectFirst(el.menu); });
      grid.appendChild(e);
    }
    body.appendChild(grid);
  }

  function useOn(k, m) {
    const s = G(), it = D.ITEMS[k];
    s.bag[k] -= 1;
    const got = Rules.heal(m, k === 'broth' ? 1 : Math.min(1, it.heal / Rules.maxHp(m)));
    M.using = null;
    WK.Sound.play('heal'); WK.Game.updateHud();
    UI.toast(Rules.species(m.id).name + ' got ' + got + ' HP back.', 'save');
    WK.Game.save(true); render(); UI.selectFirst(el.menu);
  }

  function bagRow(body, k) {
    const s = G(), it = D.ITEMS[k], row = node('div', 'bagrow'), info = node('b', '', it.name + '  x' + (s.bag[k] || 0));
    info.appendChild(node('small', '', it.desc));
    row.appendChild(info);
    const hurt = s.party.filter((m) => m.hp < Rules.maxHp(m));
    if (it.heal && s.bag[k] > 0 && hurt.length) {
      const act = node('button', 'act nav', M.using === k ? 'Cancel' : 'Use');
      act.onclick = () => { M.using = M.using === k ? null : k; WK.Sound.play('blip'); render(); UI.selectFirst(el.menu); };
      row.appendChild(act);
    }
    body.appendChild(row);
    if (M.using !== k) return;
    for (let i = 0; i < hurt.length; i++) {
      const m = hurt[i], b = node('button', 'btn nav', 'Give to ' + Rules.species(m.id).name + ' (' + m.hp + '/' + Rules.maxHp(m) + ' HP)');
      if (i === 0) b.dataset.first = '1';
      b.onclick = () => useOn(k, m);
      body.appendChild(b);
    }
  }

  function renderBag(body) {
    const s = G();
    sect(body, 'Bag · ' + s.coins + ' coins');
    const keys = Object.keys(D.ITEMS);
    for (let i = 0; i < keys.length; i++) bagRow(body, keys[i]);
    body.appendChild(node('p', 'statnote', 'Jars are for catching and only work in a battle with a wild creature. Buy more at Hollis Supply in town.'));
  }

  function questCard(q, main) {
    const box = node('div', 'quest' + (main ? ' main' : ''));
    const top = node('div');
    top.appendChild(node('b', '', q.title));
    top.appendChild(node('span', 'giver', q.giver));
    box.appendChild(top);
    for (let i = 0; i < q.steps.length; i++) box.appendChild(node('div', 'step' + (q.steps[i].done ? ' done' : ''), q.steps[i].text));
    return box;
  }

  function renderQuests(body, v) {
    sect(body, 'Main story');
    body.appendChild(questCard(v.main, true));
    sect(body, 'Helping people (' + v.active.length + ')');
    if (!v.active.length) body.appendChild(node('p', 'statnote', 'Nobody needs you right now. Talk to people around town; their lives change with the time of day.'));
    for (let i = 0; i < v.active.length; i++) body.appendChild(questCard(v.active[i], false));
    if (!v.done.length) return;
    sect(body, 'Completed (' + v.done.length + ')');
    for (let i = 0; i < v.done.length; i++) body.appendChild(questCard(v.done[i], false));
  }

  const TAGS = { lab: 'Lab', town: 'Thistledown' };
  function renderLore(body, v) {
    sect(body, 'Notes found: ' + v.lore.length + ' of ' + v.loreTotal);
    body.appendChild(node('p', 'statnote', 'Read signs, look at odd things, and listen to people. Small glints on the ground mark field notes and things people dropped.'));
    for (let i = 0; i < v.lore.length; i++) {
      const l = v.lore[i], b = node('button', 'lore nav');
      b.appendChild(node('b', '', l.title)); b.appendChild(node('small', '', TAGS[l.tag]));
      if (M.open === l.id) b.appendChild(node('p', '', l.text));
      b.addEventListener('click', () => { M.open = M.open === l.id ? null : l.id; WK.Sound.play('blip'); render(); });
      body.appendChild(b);
    }
  }

  function renderJournal(body) {
    const v = WK.Journal.view(G()), bar = node('div', 'subtabs');
    const tabBtn = (id, label) => {
      const b = node('button', 'tab nav' + (M.page === id ? ' on' : ''), label);
      b.addEventListener('click', () => { M.page = id; WK.Sound.play('blip'); render(); UI.selectFirst(el.menu); });
      bar.appendChild(b);
    };
    tabBtn('quests', 'Quests'); tabBtn('lore', 'Notes (' + v.lore.length + ')');
    body.appendChild(bar);
    if (M.page === 'lore') renderLore(body, v); else renderQuests(body, v);
  }

  function saveText() {
    const Saves = WK.Game.saves;
    if (Saves.cloud) return 'Your progress saves to your Claude account, so you can pick up where you left off on your phone or your computer. It also saves by itself after battles, conversations and every few steps.';
    if (Saves.state === 'connecting') return 'Connecting to your account save...';
    if (Saves.state === 'offline') return 'Your account save cannot be reached right now, so progress is saving on this device. It will sync when the connection comes back.';
    return 'Progress saves on this device only. Play the version published on Claude to keep one save across your phone and computer.';
  }

  function statRows(body, rows) {
    const grid = node('div', 'statgrid');
    for (let i = 0; i < rows.length; i++) {
      const d = node('div');
      d.appendChild(node('small', '', rows[i][0])); d.appendChild(node('b', '', String(rows[i][1])));
      grid.appendChild(d);
    }
    body.appendChild(grid);
  }

  function renderStats(body) {
    const st = G().stats, Stats = WK.Stats, b = st.battles;
    body.appendChild(node('p', 'statnote', 'These numbers stay inside your save and are never sent anywhere. They show how you play, so you can tell what is fun and where it drags.'));
    sect(body, 'Time');
    statRows(body, [['Total', Stats.duration(st.totalSec)], ['This session', Stats.duration(st.sessionSec)],
      ['Sessions', st.sessions], ['Days played', st.daysPlayed],
      ['Average session', Stats.duration(st.sessions ? st.totalSec / st.sessions : 0)], ['Logged', D.kindsLogged(G().caught) + '/' + D.KINDS.length]]);
    sect(body, 'Battles');
    statRows(body, [['Caught', b.caught], ['Won', b.won], ['Clean wins', b.clean], ['Ran away', b.ran], ['Lost', b.lost]]);
    sect(body, 'Time in each area');
    const areas = Stats.areasByTime(st), list = node('div', 'statlist');
    for (let i = 0; i < areas.length; i++) {
      const r = node('div');
      r.appendChild(node('span', '', areas[i][0])); r.appendChild(node('b', '', Stats.duration(areas[i][1])));
      list.appendChild(r);
    }
    if (!areas.length) list.appendChild(node('div', '', 'Nothing yet.'));
    body.appendChild(list);
    sect(body, 'Where each session stopped');
    const stops = node('div', 'statlist');
    for (let i = st.stops.length - 1; i >= 0; i--) {
      const s = st.stops[i], r = node('div');
      const label = i === st.stops.length - 1 ? 'Now' : s.day;
      r.appendChild(node('span', '', label + ' · ' + (s.area || 'just started') + ' · ' + s.mins + ' min'));
      if (s.goal) r.appendChild(node('small', '', s.goal));
      stops.appendChild(r);
    }
    body.appendChild(stops);
  }

  function button(text, cls, fn) { const b = node('button', 'btn nav ' + (cls || ''), text); b.onclick = fn; return b; }

  /* Difficulty only changes trainers: how strong their creatures are and how well they pick moves. */
  const DIFF_NAMES = { easy: 'Easy', normal: 'Normal', hard: 'Hard' };
  const DIFF_TEXT = {
    easy: 'Trainers\' creatures are 2 levels lower and pick moves at random.',
    normal: 'Trainers fight as they are, and sometimes pick their best move.',
    hard: 'Trainers\' creatures are 2 levels higher and usually pick their best move.',
  };
  function nextDifficulty() {
    const list = WK.SaveFormat.DIFFICULTIES, s = G();
    s.settings.difficulty = list[(list.indexOf(s.settings.difficulty) + 1) % list.length];
    WK.Game.save(true); render();
  }

  function renderMore(body) {
    sect(body, 'Saving');
    const wrap = node('div', 'more');
    wrap.appendChild(node('p', '', saveText()));
    wrap.appendChild(button('Save now', 'primary', () => { WK.Game.save(false); render(); }));
    body.appendChild(wrap);
    sect(body, 'Options');
    const wrap2 = node('div', 'more');
    wrap2.appendChild(button('How to play', '', () => { close(true); WK.Help.open(() => open()); }));
    wrap2.appendChild(button(WK.Sound.muted ? 'Sound: off' : 'Sound: on', '', () => { WK.Sound.toggle(); render(); }));
    wrap2.appendChild(button('Difficulty: ' + DIFF_NAMES[G().settings.difficulty], '', nextDifficulty));
    wrap2.appendChild(node('p', 'statnote', DIFF_TEXT[G().settings.difficulty]));
    wrap2.appendChild(button('Save and go to title screen', '', () => { WK.Game.save(true); close(true); WK.Game.toTitle(); }));
    body.appendChild(wrap2);
  }

  function render() {
    const tabs = document.querySelectorAll('.tabs .tab');
    for (let i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].dataset.tab === M.tab);
    const body = el.tabbody;
    body.innerHTML = '';
    if (M.tab === 'team') renderTeam(body);
    else if (M.tab === 'bag') renderBag(body);
    else if (M.tab === 'book') renderBook(body);
    else if (M.tab === 'stats') renderStats(body);
    else if (M.tab === 'journal') renderJournal(body);
    else renderMore(body);
  }

  /** Open the menu, on a tab if given. atPc: opened from the lab computer, so storage works. */
  function open(tab, atPc) {
    if (typeof tab === 'string') M.tab = tab;
    M.pc = atPc === true; M.using = null;
    WK.Play.clearHeld();
    WK.Sound.play('blip');
    render();
    UI.overlay(el.menu, true);
  }
  function close(quiet) { if (!quiet) WK.Sound.play('back'); UI.overlay(el.menu, false); }
  const isOpen = () => el.menu.classList.contains('on');

  document.getElementById('menuClose').addEventListener('click', () => close());
  const tabs = document.querySelectorAll('.tabs .tab');
  for (let i = 0; i < tabs.length; i++) {
    const b = tabs[i];
    b.addEventListener('click', () => { M.tab = b.dataset.tab; WK.Sound.play('blip'); render(); UI.selectFirst(el.menu); });
  }

  WK.Menu = { open, close, isOpen, render };
}(window.WK));

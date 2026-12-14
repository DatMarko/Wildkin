/* Wildkin: the pause menu. Team, Kinbook, and More (saving, sound, help). */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, UI = WK.UI, el = UI.el, node = UI.node;
  const M = { tab: 'team', bookSel: null, page: 'quests', open: null };
  const G = () => WK.Game.state;

  function after() {
    const s = G();
    WK.Check.check(s.party.length >= 1 && s.party.length <= D.WORLD.maxParty, 'the team size must stay between 1 and 6');
    WK.Sound.play('blip'); WK.Game.save(true); render(); UI.selectFirst(el.menu);
  }

  function rowAction(m, i, inParty) {
    const s = G(), act = node('button', 'act nav');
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
    row.appendChild(UI.portraitCanvas(m.id, 128));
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
    if (!s.stash.length) return;
    sect(body, 'Resting at the dorm (' + s.stash.length + ')');
    for (let i = 0; i < s.stash.length; i++) body.appendChild(monRow(s.stash[i], i, false));
  }

  function bookDetail(id) {
    const s = G(), sp = Rules.species(id), seen = s.seen.has(id), caught = s.caught.has(id);
    const det = node('div', 'detail');
    det.appendChild(UI.portraitCanvas(id, 240, seen ? 'full' : 'shadow'));
    const info = node('div');
    info.appendChild(node('b', '', 'Page ' + sp.no + ' · ' + (seen ? sp.name : '???')));
    if (seen) { info.appendChild(node('br')); info.appendChild(UI.badge(sp.type)); }
    info.appendChild(node('p', '', seen ? sp.blurb : 'This page is still blank. Keep exploring, at every time of day.'));
    if (caught) info.appendChild(node('p', 'memory', sp.memory));
    if (seen) info.appendChild(node('div', 'statline', (caught ? 'Caught' : 'Seen, not caught yet') + ' · HP ' + sp.hp + ' · Power ' + sp.atk + ' · Guard ' + sp.def + ' · Speed ' + sp.spd));
    det.appendChild(info);
    return det;
  }

  function renderBook(body) {
    const s = G();
    const first = D.SPECIES.find((x) => s.seen.has(x.id)) || D.SPECIES[0];
    const id = M.bookSel || first.id;
    body.appendChild(bookDetail(id));
    sect(body, 'Gran\'s sketchbook: ' + s.caught.size + ' of ' + D.SPECIES.length + ' pages whole · ' + s.seen.size + ' seen');
    const grid = node('div', 'book');
    for (let i = 0; i < D.SPECIES.length; i++) {
      const x = D.SPECIES[i], e = node('button', 'entry nav');
      if (x.id === id) e.dataset.first = '1';
      e.appendChild(UI.portraitCanvas(x.id, 160, s.seen.has(x.id) ? 'full' : 'shadow'));
      e.appendChild(node('b', '', s.seen.has(x.id) ? x.name : '???'));
      e.appendChild(node('small', '', 'Page ' + x.no));
      if (s.caught.has(x.id)) e.appendChild(node('span', 'tick', '✓'));
      e.addEventListener('click', () => { M.bookSel = x.id; WK.Sound.play('blip'); render(); UI.selectFirst(el.menu); });
      grid.appendChild(e);
    }
    body.appendChild(grid);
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

  const TAGS = { ada: 'Gran', town: 'Thistledown', mystery: 'Mystery' };
  function renderLore(body, v) {
    sect(body, 'Lore found: ' + v.lore.length + ' of ' + v.loreTotal);
    body.appendChild(node('p', 'statnote', 'Read signs, doors and odd things around town, and listen to people. Small sparkles mark hidden places.'));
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
    tabBtn('quests', 'Quests'); tabBtn('lore', 'Lore (' + v.lore.length + ')');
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
      ['Average session', Stats.duration(st.sessions ? st.totalSec / st.sessions : 0)], ['Pages', G().caught.size + '/' + D.SPECIES.length]]);
    sect(body, 'Battles');
    statRows(body, [['Caught', b.caught], ['Won', b.won], ['Ran away', b.ran], ['Lost', b.lost]]);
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
    wrap2.appendChild(button('Save and go to title screen', '', () => { WK.Game.save(true); close(true); WK.Game.toTitle(); }));
    body.appendChild(wrap2);
  }

  function render() {
    const tabs = document.querySelectorAll('.tabs .tab');
    for (let i = 0; i < tabs.length; i++) tabs[i].classList.toggle('on', tabs[i].dataset.tab === M.tab);
    const body = el.tabbody;
    body.innerHTML = '';
    if (M.tab === 'team') renderTeam(body);
    else if (M.tab === 'book') renderBook(body);
    else if (M.tab === 'stats') renderStats(body);
    else if (M.tab === 'journal') renderJournal(body);
    else renderMore(body);
  }

  function open(tab) {
    if (typeof tab === 'string') M.tab = tab;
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

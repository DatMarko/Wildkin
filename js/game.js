/* Wildkin: the game shell. Title, input, saving, the HUD and the main loop. */
(function (WK) {
  'use strict';
  const D = WK.Data, World = WK.World, SaveFormat = WK.SaveFormat, UI = WK.UI, el = UI.el;
  const Play = WK.Play, Dialog = WK.Dialog, Anim = WK.Anim;
  const $ = (id) => document.getElementById(id);
  const KEYDIR = { ArrowDown: 0, ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, s: 0, a: 1, d: 2, w: 3, S: 0, A: 1, D: 2, W: 3 };
  const MAX_DT = 0.05;

  const map = World.makeMap();
  const Saves = WK.createSaves({ storage: window.localStorage, claude: window.claude, now: () => Date.now(), timers: { set: (fn, ms) => setTimeout(fn, ms) } });
  const S = { state: null, scene: 'title', pending: null, winT: 0, time: 0, last: 0, errors: 0 };
  const titleCam = { fx: D.MAP_W / 2, fy: D.MAP_H / 2 };
  const titleState = SaveFormat.freshState();

  /* ---------- saving and the HUD ---------- */
  function save(quiet) {
    if (!S.state || S.scene === 'title') return 'none';
    WK.Stats.noteStop(S.state.stats, Play.input.zone, World.goal(S.state));
    const where = Saves.save(SaveFormat.serialize(S.state));
    if (!quiet) UI.toast(where === 'account' ? 'Saved to your account' : where === 'device' ? 'Saved on this device' : 'Could not save', 'save');
    return where;
  }

  function updateHud() {
    const s = S.state;
    if (!s) return;
    el.jars.textContent = s.jars;
    el.book.textContent = s.caught.size + '/' + D.SPECIES.length;
    el.clock.textContent = World.clockLabel(s.clock);
    el.goal.textContent = World.goal(s);
  }

  /* ---------- starting, loading, the title ---------- */
  /** Start playing a loaded state. */
  function begin(state, fresh) {
    WK.Check.check(state && state.party.length > 0 && state.stats, 'a game needs a team and stats');
    S.state = state; S.state.grace = 3; S.pending = null;
    const stops = state.stats.stops, lastArea = stops.length ? stops[stops.length - 1].area : '';
    WK.Stats.startSession(state.stats, WK.Stats.today());
    Play.place(state);
    WK.Stats.noteStop(state.stats, Play.input.zone, World.goal(state));
    UI.overlay(el.title, false); UI.overlay(el.win, false);
    S.scene = 'world';
    UI.show(el.hud, true); UI.show(el.pad, UI.isTouch);
    updateHud();
    if (fresh) return;
    UI.toast(Play.input.zone);
    WK.Story.busy(() => Dialog.say('Last time...', WK.Journal.recap(state, lastArea)));
  }

  function loadPending() {
    const r = SaveFormat.load(S.pending, map);
    if (!r.ok) { UI.toast('That save could not be read (' + r.reason + ').', 'save'); S.pending = null; refreshTitle(); return; }
    begin(r.state, false);
  }

  function toTitle() {
    S.scene = 'title';
    UI.show(el.hud, false); UI.show(el.pad, false); UI.show(el.battle, false);
    S.pending = Saves.readLocal() || S.pending;
    refreshTitle();
    UI.overlay(el.title, true);
  }

  function refreshTitle() {
    const cont = $('contBtn'), nw = $('newBtn'), p = S.pending;
    cont.classList.toggle('hidden', !p);
    nw.classList.toggle('primary', !p);
    nw.dataset.armed = ''; nw.textContent = 'New game';
    if (p) {
      cont.textContent = 'Continue · ' + ((p.caught || []).length) + '/' + D.SPECIES.length + ' pages';
      cont.dataset.first = '1';
    }
    $('ctrlHint').textContent = (UI.isTouch ? 'Use the pad to walk and A to talk. ' : 'Arrows or WASD to walk, Z or Enter to talk, C for the menu. ')
      + (Saves.state === 'connecting' ? 'Checking your account save...' : Saves.cloud ? 'Your progress syncs to your Claude account.' : 'Progress saves on this device.');
  }

  function newGame() {
    const nw = $('newBtn');
    if (S.pending && !nw.dataset.armed) { nw.dataset.armed = '1'; nw.textContent = 'Tap again to start over'; return; }
    UI.overlay(el.title, false);
    WK.Finale.openingNight();
  }

  function showWin() {
    const s = S.state, stats = $('winStats');
    stats.innerHTML = '';
    const rows = [['Pages', s.caught.size + '/' + D.SPECIES.length], ['Days', s.day], ['Battles', s.battles]];
    for (let i = 0; i < rows.length; i++) {
      const d = UI.node('div');
      d.appendChild(UI.node('small', '', rows[i][0])); d.appendChild(UI.node('b', '', String(rows[i][1])));
      stats.appendChild(d);
    }
    S.winT = 0;
    UI.overlay(el.win, true);
  }

  function drawLineup(canvasEl, ids, t, rows) {
    const c = canvasEl.getContext('2d'), w = canvasEl.width, h = canvasEl.height;
    c.clearRect(0, 0, w, h);
    const per = Math.ceil(ids.length / rows);
    for (let i = 0; i < ids.length; i++) {
      const r = Math.floor(i / per), k = i % per, cw = w / per, ch = h / rows;
      WK.Art.monster(c, ids[i], cw * (k + 0.5), ch * (r + 0.92), Math.min(cw * 0.95, ch * 0.85), t + i * 0.7, { flip: k >= per / 2 });
    }
  }

  /* ---------- input ---------- */
  const worldFree = () => S.scene === 'world' && !Play.input.busy && !Dialog.open && !WK.Menu.isOpen() && !WK.Help.isOpen;

  function confirmKey() {
    if (UI.skipMsg()) return;
    if (Dialog.advance()) return;
    if (UI.pressSel()) return;
    if (worldFree()) WK.Story.interact();
  }

  function backKey() {
    if (UI.skipMsg()) return;
    if (Dialog.advance()) return;
    if (WK.Help.isOpen) { WK.Help.close(); return; }
    if (WK.Menu.isOpen()) { WK.Menu.close(); return; }
    if (!el.battle.classList.contains('hidden')) { const b = el.actions.querySelector('.back'); if (b) b.click(); return; }
    if (worldFree()) WK.Menu.open();
  }

  function menuKey() {
    if (WK.Menu.isOpen()) WK.Menu.close();
    else if (worldFree()) WK.Menu.open();
  }

  function onKey(e) {
    WK.Sound.wake(); UI.setInput('key');
    const k = e.key;
    if (k in KEYDIR) {
      e.preventDefault();
      if (UI.navRoot() || Dialog.open) { if (!e.repeat) UI.moveSel(KEYDIR[k]); return; }
      Play.press(KEYDIR[k]);
      return;
    }
    if (k === 'Enter' || k === ' ' || k === 'z' || k === 'Z') { e.preventDefault(); if (!e.repeat) confirmKey(); return; }
    if (k === 'Escape' || k === 'x' || k === 'X' || k === 'Backspace') { e.preventDefault(); if (!e.repeat) backKey(); return; }
    if (k === 'c' || k === 'C' || k === 'Tab') { e.preventDefault(); if (!e.repeat) menuKey(); return; }
    if ((k === 'j' || k === 'J') && !e.repeat) { if (WK.Menu.isOpen()) WK.Menu.close(); else if (worldFree()) WK.Menu.open('journal'); return; }
    if (k === 'm' || k === 'M') WK.Sound.toggle();
  }

  function bindPad() {
    const pads = document.querySelectorAll('.dpad button');
    for (let i = 0; i < pads.length; i++) {
      const b = pads[i], d = +b.dataset.dir;
      const down = (e) => {
        e.preventDefault();
        if (b.setPointerCapture) b.setPointerCapture(e.pointerId);
        b.classList.add('held');
        if (UI.navRoot() || Dialog.open) UI.moveSel(d); else Play.press(d);
      };
      const up = () => { b.classList.remove('held'); Play.release(d); };
      b.addEventListener('pointerdown', down);
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    }
    $('aBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); confirmKey(); });
    $('bBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); backKey(); });
    $('menuBtn').addEventListener('click', () => { if (worldFree()) WK.Menu.open(); });
    el.cv = $('stage');
    el.cv.addEventListener('pointerdown', () => { if (!UI.skipMsg()) Dialog.advance(); });
  }

  function bindInput() {
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', (e) => { if (e.key in KEYDIR) Play.release(KEYDIR[e.key]); });
    window.addEventListener('blur', () => { Play.clearHeld(); });
    window.addEventListener('pointerdown', (e) => { WK.Sound.wake(); if (e.pointerType !== 'mouse') UI.setInput('touch'); }, true);
    bindPad();
    $('contBtn').addEventListener('click', () => { WK.Sound.wake(); if (S.pending) loadPending(); });
    $('newBtn').addEventListener('click', () => { WK.Sound.wake(); newGame(); });
    $('helpBtn').addEventListener('click', () => { WK.Sound.wake(); UI.overlay(el.title, false); WK.Help.open(() => { UI.overlay(el.title, true); }); });
    $('winBtn').addEventListener('click', () => { UI.overlay(el.win, false); updateHud(); });
    window.addEventListener('resize', () => { WK.Draw.resize(); if (WK.Battle.active) WK.Battle.layout(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && S.state && S.scene === 'world') save(true); });
  }

  /* ---------- the main loop ---------- */
  function drawTitle() {
    titleCam.fx = D.MAP_W / 2 - 0.5 + Math.sin(S.time * 0.05) * 13;
    titleCam.fy = D.MAP_H / 2 + Math.cos(S.time * 0.037) * 9;
    titleState.clock = S.scene === 'intro' ? 134 : (18 * 60 + S.time * 8) % D.DAY_MINUTES;
    WK.Frame.drawWorld(titleState, titleCam, Play.folk, false);
    if (el.title.classList.contains('on')) drawLineup($('titleMons'), ['embit', 'breezel', 'puddlop', 'mossling'], S.time, 1);
  }

  function drawFades() {
    const fx = Anim.fx, V = WK.Render.V, ctx = V.ctx;
    if (fx.flash <= 0 && fx.fade <= 0) return;
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    if (fx.flash > 0) { ctx.globalAlpha = fx.flash; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, V.W, V.H); }
    if (fx.fade > 0) { ctx.globalAlpha = fx.fade; ctx.fillStyle = '#0e0a1e'; ctx.fillRect(0, 0, V.W, V.H); }
    ctx.globalAlpha = 1;
  }

  function step(dt) {
    S.time += dt; WK.Render.V.time = S.time;
    Anim.step(dt);
    if ((S.scene === 'world' || S.scene === 'battle') && S.state) WK.Stats.tick(S.state.stats, Play.input.zone || 'Thistledown', dt);
    if (S.scene === 'world' && S.state) {
      if (!WK.Menu.isOpen() && !WK.Help.isOpen) Play.update(S.state, dt);
      WK.Frame.drawWorld(S.state, Play.P, Play.folk, true);
      el.clock.textContent = World.clockLabel(S.state.clock);
    } else if (S.scene === 'battle') {
      WK.Battle.draw(dt);
    } else {
      drawTitle();
    }
    if (el.win.classList.contains('on')) { S.winT += dt; drawLineup($('winMons'), D.SPECIES.map((x) => x.id), S.winT, 2); }
    drawFades();
  }

  function frame(now) {
    const dt = Math.min(MAX_DT, Math.max(0, (now - S.last) / 1000));
    S.last = now;
    try { step(dt); } catch (e) {
      S.errors += 1;
      if (S.errors <= 3) console.error('Wildkin frame error:', e);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- boot ---------- */
  function boot() {
    WK.Draw.init(map, $('stage'));
    WK.Draw.resize();
    Play.init(map);
    bindInput();
    S.pending = Saves.readLocal();
    toTitle();
    S.last = performance.now();
    requestAnimationFrame(frame);
    Saves.init({
      onState: () => { if (S.scene === 'title') refreshTitle(); },
      onRemote: (data) => {
        if (S.scene === 'title') { S.pending = data; refreshTitle(); return; }
        if (S.scene !== 'world') return;
        UI.toast('Newer progress from your other device', 'save', { label: 'Load it', run: () => { if (worldFree()) { S.pending = data; loadPending(); } } });
      },
    }).then((best) => { if (S.scene === 'title') { S.pending = best; refreshTitle(); } });
  }

  WK.Game = {
    save, updateHud, begin, toTitle, showWin, boot,
    get state() { return S.state; },
    get scene() { return S.scene; }, set scene(v) { S.scene = v; },
    get saves() { return Saves; },
  };
  window.__wildkin = { get G() { return S.state; }, get scene() { return S.scene; }, map, Play, Story: WK.Story,
    encounter: (z) => WK.Story.wildEncounter(z || ',') };
  boot();
}(window.WK));

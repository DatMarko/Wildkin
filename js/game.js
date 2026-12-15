/* Wildkin: the game shell. Title, input, saving, the HUD and the main loop. */
(function (WK) {
  'use strict';
  const D = WK.Data, World = WK.World, People = WK.People, SaveFormat = WK.SaveFormat, UI = WK.UI, el = UI.el;
  const Play = WK.Play, Dialog = WK.Dialog, Anim = WK.Anim;
  const $ = (id) => document.getElementById(id);
  const KEYDIR = { ArrowDown: 0, ArrowLeft: 1, ArrowRight: 2, ArrowUp: 3, s: 0, a: 1, d: 2, w: 3, S: 0, A: 1, D: 2, W: 3 };
  const MAX_DT = 0.05;

  const world = World.makeWorld();
  const Saves = WK.createSaves({ storage: window.localStorage, claude: window.claude, now: () => Date.now(), timers: { set: (fn, ms) => setTimeout(fn, ms) } });
  const S = { state: null, scene: 'title', pending: null, oldSave: false, winT: 0, time: 0, last: 0, errors: 0, avgDt: 0, clockText: '' };
  const titleState = SaveFormat.freshState();
  titleState.map = 'town'; titleState.x = 21; titleState.y = 17;

  /* ---------- saving and the HUD ---------- */
  function save(quiet) {
    if (!S.state || S.scene === 'title' || S.scene === 'intro') return 'none';
    WK.Stats.noteStop(S.state.stats, Play.input.zone, People.goal(S.state));
    const where = Saves.save(SaveFormat.serialize(S.state));
    if (!quiet) UI.toast(where === 'account' ? 'Saved to your account' : where === 'device' ? 'Saved on this device' : 'Could not save', 'save');
    return where;
  }

  function updateHud() {
    const s = S.state;
    if (!s) return;
    el.jars.textContent = s.bag.jar || 0;
    el.coins.textContent = s.coins;
    el.book.textContent = D.kindsLogged(s.caught) + '/' + D.KINDS.length;
    el.clock.textContent = World.clockLabel(s.clock);
    el.goal.textContent = People.goal(s);
  }

  /* ---------- starting, loading, the title ---------- */
  /* Shown once to a player whose save is from the levelling version. */
  const MOVED_ON = ['There are no levels any more. Ren heads out on runs: one partner, out into the wild, to catch the next big one.',
    'Your log, notes, story, coins and bag came across. Your old team went back to the wild, and your starter is your partner.',
    'Out there, beaten creatures leave materials for gear, and two creatures can merge into a stronger one. The lab bench is where you plan each run.']; 
  /** Start playing a state. fresh: a new game, so no "last time" recap. */
  function begin(state, fresh) {
    WK.Check.check(state && state.stats && state.bag, 'a game needs stats and a bag');
    S.state = state; S.state.grace = 3; S.pending = null;
    const stops = state.stats.stops, lastArea = stops.length ? stops[stops.length - 1].area : '';
    WK.Stats.startSession(state.stats, WK.Stats.today());
    Play.place(state);
    WK.Stats.noteStop(state.stats, Play.input.zone, People.goal(state));
    UI.overlay(el.title, false); UI.overlay(el.win, false);
    S.scene = 'world';
    UI.show(el.hud, true); UI.show(el.pad, UI.isTouch);
    updateHud();
    if (fresh) return;
    UI.banner(Play.input.zone);
    const moved = state.migrated ? MOVED_ON : null;
    delete state.migrated;
    WK.Story.busy(async () => {
      if (moved) await Dialog.say('Wildkin has changed', moved);
      await Dialog.say('Last time', WK.Journal.recap(state, lastArea));
    });
  }

  function loadPending() {
    const r = SaveFormat.load(S.pending, world);
    if (!r.ok) {
      UI.toast(r.old ? 'That save is from the first version of Wildkin, which had a different world. Start a new game.' : 'That save could not be read (' + r.reason + ').', 'save');
      S.pending = null; S.oldSave = !!r.old; refreshTitle(); return;
    }
    begin(r.state, false);
  }

  function toTitle() {
    S.scene = 'title';
    UI.show(el.hud, false); UI.show(el.pad, false); UI.show(el.battle, false);
    takePending(Saves.readLocal());
    refreshTitle();
    UI.overlay(el.title, true);
  }

  /** Keep a save for Continue, unless it is from version 1, which this world cannot load. */
  function takePending(data) {
    if (data && SaveFormat.isOld(data)) { S.oldSave = true; S.pending = null; return; }
    if (data) S.pending = data;
  }

  function refreshTitle() {
    const cont = $('contBtn'), nw = $('newBtn'), p = S.pending;
    cont.classList.toggle('hidden', !p);
    nw.classList.toggle('primary', !p);
    nw.dataset.armed = ''; nw.textContent = 'New game';
    if (p) { cont.textContent = 'Continue  (' + D.kindsLogged(new Set(p.caught || [])) + ' of ' + D.KINDS.length + ' logged)'; cont.dataset.first = '1'; }
    $('oldNote').classList.toggle('hidden', !S.oldSave || !!p);
    $('ctrlHint').textContent = (UI.isTouch ? 'Use the pad to walk, A to talk, B to go back. ' : 'Arrows or WASD to walk, Shift to run, Z or Enter to talk, C for the menu. ')
      + (Saves.state === 'connecting' ? 'Checking your account save...' : Saves.cloud ? 'Progress syncs to your Claude account.' : 'Progress saves on this device.');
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
    const rows = [['Kinds', D.kindsLogged(s.caught) + '/' + D.KINDS.length], ['Forms', s.caught.size + '/' + D.SPECIES.length], ['Days', s.day], ['Battles', s.battles]];
    for (let i = 0; i < rows.length; i++) {
      const d = UI.node('div');
      d.appendChild(UI.node('small', '', rows[i][0])); d.appendChild(UI.node('b', '', String(rows[i][1])));
      stats.appendChild(d);
    }
    const mons = $('winMons');
    mons.innerHTML = '';
    D.SPECIES.forEach((x) => { if (s.caught.has(x.id)) mons.appendChild(UI.pixelCanvas(x.id, 32, 2)); });
    S.winT = 0;
    UI.overlay(el.win, true);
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
    if (k === 'Shift') { Play.setShift(true); return; }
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

  function onKeyUp(e) {
    if (e.key === 'Shift') Play.setShift(false);
    if (e.key in KEYDIR) Play.release(KEYDIR[e.key]);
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
    $('runBtn').addEventListener('pointerdown', (e) => { e.preventDefault(); $('runBtn').classList.toggle('on', Play.toggleRun()); });
    $('menuBtn').addEventListener('click', () => { if (worldFree()) WK.Menu.open(); });
    $('stage').addEventListener('pointerdown', () => { if (!UI.skipMsg()) Dialog.advance(); });
  }

  function bindInput() {
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', () => { Play.clearHeld(); Play.setShift(false); });
    window.addEventListener('pointerdown', (e) => { WK.Sound.wake(); if (e.pointerType !== 'mouse') UI.setInput('touch'); }, true);
    bindPad();
    $('contBtn').addEventListener('click', () => { WK.Sound.wake(); if (S.pending) loadPending(); });
    $('newBtn').addEventListener('click', () => { WK.Sound.wake(); newGame(); });
    $('helpBtn').addEventListener('click', () => { WK.Sound.wake(); UI.overlay(el.title, false); WK.Help.open(() => { UI.overlay(el.title, true); }); });
    $('winBtn').addEventListener('click', () => { UI.overlay(el.win, false); updateHud(); });
    window.addEventListener('resize', () => { WK.Render.resize(); if (WK.Battle.active) WK.Battle.layout(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && S.state && S.scene === 'world') save(true); });
  }

  /* ---------- the main loop ---------- */
  function drawTitle() {
    const t = S.time;
    titleState.clock = (18 * 60 + t * 6) % D.DAY_MINUTES;
    const p = { kind: 'person', hidden: true, x: 21 + Math.sin(t * 0.05) * 12, y: 17 + Math.cos(t * 0.04) * 7, dir: 0 };
    WK.View.draw({ world, state: titleState, map: 'town', player: p, actors: [], things: [], rustle: null });
  }

  function drawFades() {
    const fx = Anim.fx, V = WK.Render.V, ctx = V.ctx;
    if (fx.flash <= 0 && fx.fade <= 0) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (fx.flash > 0) { ctx.globalAlpha = fx.flash; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, V.cv.width, V.cv.height); }
    if (fx.fade > 0) { ctx.globalAlpha = Math.min(1, fx.fade); ctx.fillStyle = '#000'; ctx.fillRect(0, 0, V.cv.width, V.cv.height); }
    ctx.globalAlpha = 1;
  }

  function step(dt) {
    S.time += dt; WK.Render.V.time = S.time;
    Anim.step(dt);
    if ((S.scene === 'world' || S.scene === 'battle') && S.state) WK.Stats.tick(S.state.stats, Play.input.zone || 'Thistledown', dt);
    if (S.scene === 'world' && S.state) {
      if (!WK.Menu.isOpen() && !WK.Help.isOpen) Play.update(S.state, dt);
      WK.View.draw(Play.scene(S.state));
      const label = World.clockLabel(S.state.clock);
      if (label !== S.clockText) { S.clockText = label; el.clock.textContent = label; }   // touch the page only on change
    } else if (S.scene === 'battle') {
      WK.Battle.draw(dt);
    } else {
      drawTitle();
    }
    drawFades();
  }

  /* Frame times from the browser wobble by a millisecond or two. Moving by the raw time makes the
     scroll step 1 pixel, then 2, then 1, which reads as a stutter. So the time is averaged, and
     when the average sits on a common screen rate, that exact rate is used for every frame. */
  const RATES = [120, 90, 60, 48, 30];
  function steadyDt(raw) {
    S.avgDt = S.avgDt > 0 ? S.avgDt * 0.9 + raw * 0.1 : raw;
    if (Math.abs(raw - S.avgDt) > S.avgDt * 0.5) return raw;   // a real hiccup: catch up honestly
    for (let i = 0; i < RATES.length; i++) {
      const tick = 1 / RATES[i];
      if (Math.abs(S.avgDt - tick) < tick * 0.08) return tick;
    }
    return raw;
  }

  function frame(now) {
    const dt = steadyDt(Math.min(MAX_DT, Math.max(0, (now - S.last) / 1000)));
    S.last = now;
    try { step(dt); } catch (e) {
      S.errors += 1;
      if (S.errors <= 3) console.error('Wildkin frame error:', e);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- boot ---------- */
  function boot() {
    WK.Render.init($('stage'));
    WK.Render.resize();
    Play.init(world);
    bindInput();
    takePending(Saves.readLocal());
    toTitle();
    S.last = performance.now();
    requestAnimationFrame(frame);
    Saves.init({
      onState: () => { if (S.scene === 'title') refreshTitle(); },
      onRemote: (data) => {
        if (SaveFormat.isOld(data)) return;
        if (S.scene === 'title') { S.pending = data; refreshTitle(); return; }
        if (S.scene !== 'world') return;
        UI.toast('Newer progress from your other device', 'save', { label: 'Load it', run: () => { if (worldFree()) { S.pending = data; loadPending(); } } });
      },
    }).then((best) => { if (S.scene === 'title') { takePending(best); refreshTitle(); } });
  }

  WK.Game = {
    save, updateHud, begin, toTitle, showWin, boot,
    get state() { return S.state; },
    get scene() { return S.scene; }, set scene(v) { S.scene = v; },
    get saves() { return Saves; },
  };
  window.__wildkin = { get G() { return S.state; }, get scene() { return S.scene; }, world, Play, Story: WK.Story,
    encounter: (key) => WK.Story.wildEncounter(key || S.state.map + '/,') };
  boot();
}(window.WK));

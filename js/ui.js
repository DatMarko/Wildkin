/* Wildkin: screen furniture. Toasts, dialog and choices, the battle log, keyboard
   navigation over buttons, and the How to play guide. */
(function (WK) {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const D = WK.Data;
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
  if (isTouch) document.body.classList.add('touch');

  const el = {
    hud: $('hud'), jars: $('hudJars'), coins: $('hudCoins'), book: $('hudBook'), clock: $('hudClock'), goal: $('hudGoal'), pad: $('pad'),
    dialog: $('dialog'), dlgWho: $('dlgWho'), dlgText: $('dlgText'), dlgChoices: $('dlgChoices'),
    battle: $('battle'), log: $('log'),
    foeBox: $('foeBox'), foeName: $('foeName'), foeLv: $('foeLv'), foeType: $('foeType'), foeCaught: $('foeCaught'), foeHp: $('foeHp'),
    myBox: $('myBox'), myName: $('myName'), myLv: $('myLv'), myType: $('myType'), myHp: $('myHp'), myHpText: $('myHpText'), myXp: $('myXp'), actions: $('actions'), panel: $('panel'),
    title: $('title'), starter: $('starter'), menu: $('menu'), win: $('win'), help: $('help'), tabbody: $('tabbody'),
    zoneToast: $('zoneToast'), saveToast: $('saveToast'), questToast: $('questToast'), banner: $('zoneBanner'),
  };
  const OVERLAYS = [el.help, el.title, el.starter, el.menu, el.win];

  /* ---------- small pieces ---------- */
  const timers = { zone: 0, save: 0, banner: 0 };
  function toast(text, kind, action) {
    const k = kind || 'zone';
    const t = k === 'zone' ? el.zoneToast : el.saveToast;
    t.textContent = text;
    t.classList.toggle('action', !!action);
    if (action) {
      const b = document.createElement('button');
      b.textContent = action.label;
      b.addEventListener('click', () => { t.classList.remove('on'); action.run(); });
      t.appendChild(b);
    }
    t.classList.add('on');
    clearTimeout(timers[k]);
    timers[k] = setTimeout(() => t.classList.remove('on'), action ? 9000 : 1800);
  }
  /** Journal news (new quest, quest done, new lore): stacked lines that fade after a few seconds. */
  const news = { t: 0 };
  function notice(lines) {
    if (!lines.length) return;
    el.questToast.innerHTML = '';
    for (let i = 0; i < lines.length && i < 4; i++) el.questToast.appendChild(node('div', '', lines[i]));
    el.questToast.classList.add('on');
    clearTimeout(news.t);
    news.t = setTimeout(() => el.questToast.classList.remove('on'), 3200 + lines.length * 900);
  }
  /** The zone name that drops in at the top left when Ren enters a new place. */
  function banner(name) {
    const b = el.banner;
    b.textContent = name;
    b.classList.remove('on');
    void b.offsetWidth;
    b.classList.add('on');
    clearTimeout(timers.banner);
    timers.banner = setTimeout(() => b.classList.remove('on'), 2200);
  }
  function show(n, on) { n.classList.toggle('hidden', !on); }
  function overlay(n, on) {
    n.classList.toggle('on', on);
    if (on) selectFirst(n);
  }
  function typeBadge(n, type) {
    n.textContent = D.TYPES[type].name.toUpperCase();
    n.style.background = D.TYPES[type].color;
  }
  function badge(type) {
    const s = document.createElement('span');
    s.className = 'badge';
    typeBadge(s, type);
    return s;
  }
  function hpColor(f) { return f > 0.5 ? 'var(--good)' : f > 0.22 ? 'var(--warn)' : 'var(--bad)'; }
  function portraitCanvas(id, px, mode) {
    const c = document.createElement('canvas');
    c.width = c.height = px;
    c.getContext('2d').drawImage(WK.Art.portrait(id, px, mode || 'full'), 0, 0);
    return c;
  }
  /** A creature's pixel sprite on its own canvas, scaled up by a whole number. */
  function pixelCanvas(id, size, scale, mode) {
    const c = document.createElement('canvas');
    c.width = c.height = size * scale;
    c.className = 'pix';
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    x.drawImage(WK.Sprites.creature(id, size, { shadow: mode === 'shadow' }), 0, 0, size * scale, size * scale);
    return c;
  }
  function node(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }

  /* ---------- keyboard navigation over buttons ---------- */
  const nav = { last: isTouch ? 'touch' : 'key', sel: null };
  function navRoot() {
    if (!el.dialog.classList.contains('hidden') && el.dlgChoices.children.length) return el.dlgChoices;
    for (let i = 0; i < OVERLAYS.length; i++) if (OVERLAYS[i].classList.contains('on')) return OVERLAYS[i];
    if (!el.battle.classList.contains('hidden') && el.actions.children.length) return el.actions;
    return null;
  }
  function navItems(root) {
    return [...root.querySelectorAll('.nav')].filter((n) => n.offsetParent !== null && !n.disabled);
  }
  function setSel(n) {
    if (nav.sel) nav.sel.classList.remove('sel');
    nav.sel = n;
    if (n && nav.last === 'key') { n.classList.add('sel'); n.scrollIntoView({ block: 'nearest' }); }
  }
  function selectFirst(root) {
    requestAnimationFrame(() => {
      const it = navItems(root);
      setSel(it.find((n) => n.dataset.first) || it[0] || null);
    });
  }
  function nearestInDir(items, dir) {
    const a = nav.sel.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    let best = null, bd = Infinity;
    for (let i = 0; i < items.length; i++) {
      const n = items[i];
      if (n === nav.sel) continue;
      const b = n.getBoundingClientRect(), dx = b.left + b.width / 2 - ax, dy = b.top + b.height / 2 - ay;
      const along = [dy, -dx, dx, -dy][dir], across = Math.abs(dir === 0 || dir === 3 ? dx : dy);
      if (along <= 4) continue;
      const d = along + across * 2.2;
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  /** Move the highlight. Returns true when a menu took the key. */
  function moveSel(dir) {
    const root = navRoot();
    if (!root) return false;
    const items = navItems(root);
    if (!items.length) return true;
    if (!nav.sel || !items.includes(nav.sel)) { setSel(items[0]); return true; }
    const best = nearestInDir(items, dir);
    if (best) { setSel(best); WK.Sound.play('blip'); }
    return true;
  }
  /** Press the highlighted button. Returns true when a menu took the key. */
  function pressSel() {
    const root = navRoot();
    if (!root) return false;
    const items = navItems(root);
    if (nav.sel && items.includes(nav.sel)) nav.sel.click();
    else if (items[0]) setSel(items[0]);
    return true;
  }
  function setInput(kind) {
    if (nav.last === kind) return;
    nav.last = kind;
    if (kind === 'key' && nav.sel) setSel(nav.sel);
    if (kind !== 'key' && nav.sel) nav.sel.classList.remove('sel');
  }

  /* ---------- battle log ---------- */
  const log = { done: null };
  function msg(text, hold) {
    el.actions.innerHTML = '';
    el.log.textContent = text;
    const ms = hold !== undefined ? hold : Math.min(2300, Math.max(900, 650 + text.length * 26));
    return new Promise((res) => {
      let finished = false;
      const fin = () => { if (finished) return; finished = true; log.done = null; res(); };
      log.done = fin;
      setTimeout(fin, ms);
    });
  }
  function skipMsg() {
    if (!log.done) return false;
    log.done();
    return true;
  }
  el.log.addEventListener('click', skipMsg);

  WK.UI = {
    el, isTouch, toast, notice, banner, pixelCanvas, show, overlay, typeBadge, badge, hpColor, portraitCanvas, node,
    navRoot, moveSel, pressSel, selectFirst, setInput, msg, skipMsg,
    get msgOpen() { return !!log.done; },
  };
}(window.WK));

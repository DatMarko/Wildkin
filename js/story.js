/* Wildkin: what happens when Ren talks to someone, reads something, uses a field
   ability, finds a cache or gets into a battle. */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, World = WK.World, People = WK.People, Journal = WK.Journal;
  const UI = WK.UI, Dialog = WK.Dialog, Play = WK.Play;
  const { animate, fx, wait } = WK.Anim;
  const G = () => WK.Game.state;
  const MAX_SHOP_ROUNDS = 40;
  let uidN = 1;
  const newUid = () => Date.now().toString(36) + (uidN++);

  /* ---------- the journal ---------- */
  function announce(lore, changes) {
    const lines = [];
    for (let i = 0; i < changes.length; i++) lines.push((changes[i].type === 'started' ? 'New quest: ' : 'Quest done: ') + changes[i].title);
    for (let i = 0; i < lore.length; i++) lines.push('New note: ' + lore[i].title);
    if (lines.length) { WK.Sound.play('item'); UI.notice(lines); }
  }

  /** Run something that may move the story on, then report quests and notes that changed. */
  async function busy(fn) {
    if (Play.input.busy) return;
    Play.input.busy = true; Play.clearHeld();
    const s = G(), before = Journal.statuses(s);
    try { await fn(); } finally {
      Play.input.busy = false;
      if (WK.Game.state === s) {
        announce(Journal.discoverFlags(s), Journal.changes(before, s));
        WK.Game.updateHud();
      }
    }
  }

  function learn(src) {
    const found = Journal.discover(G(), src);
    if (found.length) announce(found, []);
  }

  function give(s, item, n) {
    if (item === 'coins') s.coins += n;
    else s.bag[item] = (s.bag[item] || 0) + n;
    WK.Game.updateHud();
  }

  /* ---------- battles ---------- */
  async function intoBattle() {
    WK.Sound.play('encounter');
    await animate(0.7, (k) => { fx.flash = Math.sin(k * Math.PI * 6) > 0 ? 0.7 : 0; fx.fade = k > 0.6 ? (k - 0.6) / 0.4 : 0; });
    fx.flash = 0;
  }

  /** Run a battle from the world. foes: creatures. opts: zone, trainer, noRun, unfaintable, scripted, easy. */
  async function battle(foes, opts) {
    const s = G();
    WK.Check.check(foes.length > 0 && foes.every((m) => D.SPECIES_BY_ID[m.id] !== undefined), 'a battle needs real creatures');
    await intoBattle();
    WK.Game.scene = 'battle';
    const out = await WK.Battle.run(s, foes, Object.assign({ zone: s.map }, opts));
    WK.Game.scene = 'world';
    WK.Stats.recordBattle(s.stats, out.result);
    if (out.clean) WK.Stats.recordClean(s.stats);
    if (out.result === 'lost') { World.blackout(s); Play.place(s); }
    s.grace = 4;
    UI.show(UI.el.hud, true); UI.show(UI.el.pad, UI.isTouch);
    WK.Game.updateHud();
    await animate(0.35, (k) => { fx.fade = 1 - k; });
    fx.fade = 0;
    if (out.result === 'lost') await Dialog.say('', People.SCENES.blackout);
    if (out.caught && out.isNew) await showEntry(out.caught);
    await WK.Evolve.checkTeam(s);
    Play.refreshFolk(s);
    WK.Game.save(true);
    return out;
  }

  async function showEntry(id) {
    const sp = Rules.species(id), s = G();
    await Dialog.say(sp.name + ', logged (' + D.kindsLogged(s.caught) + ' of ' + D.KINDS.length + ' kinds)', [sp.blurb, 'Origin: ' + sp.origin, 'Field note: ' + sp.notes[0]]);
    const ab = D.ABILITIES[sp.type];
    if (ab && ![...s.caught].some((c) => c !== id && Rules.species(c).type === sp.type)) {
      await Dialog.say('Field ability', ['With a ' + D.TYPES[sp.type].name + ' creature on the log, Ren can use ' + ab.name + ': it ' + ab.does + '.']);
    }
  }

  function wildEncounter(key) {
    const s = G(), pick = Rules.pickEncounter(key, World.phaseId(s.clock), s.flags, Math.random);
    if (!pick) return;
    busy(() => battle([Rules.makeMon(pick.id, pick.lv, newUid())], {}));
  }

  /** Walk someone towards Ren, one tile at a time, until they stand next to him. */
  async function approach(f) {
    const P = Play.P, d = World.DIRV[f.dir];
    for (let k = 0; k < 12; k++) {
      const nx = f.x + d[0], ny = f.y + d[1];
      if (nx === P.x && ny === P.y) break;
      const sx = f.x, sy = f.y;
      await animate(0.2, (t) => { f.fx = sx + d[0] * t; f.fy = sy + d[1] * t; f.frame = t > 0.25 && t < 0.75 ? (k % 2 ? 1 : 3) : 0; });
      f.x = nx; f.y = ny; f.fx = nx; f.fy = ny; f.frame = 0;
    }
    P.dir = [3, 2, 1, 0][f.dir];
  }

  async function spot(f) {
    f.mark = 'alert'; WK.Sound.play('alert');
    await wait(650);
    f.mark = null;
    await approach(f);
  }

  /** A trainer's team at the chosen difficulty. rows: [[species, level], ...]. */
  function trainerTeam(s, rows) {
    return rows.map((r) => Rules.makeMon(r[0], Rules.trainerLevel(r[1], s.settings.difficulty), newUid()));
  }

  /** One line that says what types a trainer uses, so Ren can pick who goes first. */
  function typeHint(name, rows) {
    const names = [];
    for (let i = 0; i < rows.length; i++) {
      const t = D.TYPES[Rules.species(rows[i][0]).type].name;
      if (!names.includes(t)) names.push(t);
    }
    const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
    return name + ' uses ' + list + ' creatures (' + rows.length + (rows.length === 1 ? ' creature' : ' in all') + ').';
  }

  function duelOpts(s, name) {
    const d = Rules.difficulty(s.settings.difficulty);
    return { trainer: name, noRun: true, best: d.best, power: d.power };
  }

  async function trainerFight(f) {
    const s = G(), t = f.tr;
    await Dialog.say('', [typeHint(t.name, t.team)]);
    const out = await battle(trainerTeam(s, t.team), duelOpts(s, t.name));
    if (out.result === 'won') {
      s.beaten.add(t.id);
      const prize = t.team.reduce((a, r) => a + r[1], 0) * 8;
      give(s, 'coins', prize);
      const got = ['Ren got ' + prize + ' coins.'];
      const gift = t.gift || {}, keys = Object.keys(gift);
      for (let i = 0; i < keys.length; i++) { give(s, keys[i], gift[keys[i]]); got.push('Ren got ' + gift[keys[i]] + ' ' + D.ITEMS[keys[i]].name.toLowerCase() + (gift[keys[i]] > 1 ? 's' : '') + '.'); }
      await Dialog.talk(t.lose.concat(got));
    }
    WK.Game.save(true);
  }

  /** A townsperson trainer spots Ren and battles him. */
  function duel(f) {
    busy(async () => {
      await spot(f);
      await Dialog.talk(f.tr.hello);
      await trainerFight(f);
    });
  }

  /** Which duel with Teo is due, if any. */
  function teoStage(s) {
    const f = (k) => s.flags.has(k);
    if (f('hasStarter') && !f('teo1')) return 'teo1';
    if (f('gotBreezel') && !f('teo2') && s.map === 'grove') return 'teo2';
    if (f('gotCairnox') && !f('teo3') && s.map === 'hill') return 'teo3';
    return null;
  }

  function starterOf(s) {
    for (const k of s.flags) if (k.indexOf('starter:') === 0) return k.slice(8);
    return D.WORLD.starters[0];
  }

  async function teoBattle(f) {
    const s = G(), stage = teoStage(s), lines = People.TEO_LINES[stage];
    await spot(f);
    await Dialog.talk(lines.hello);
    if (stage !== 'teo1' && s.party.some((m) => m.hp < Rules.maxHp(m))) {
      World.restTeam(s);
      await Dialog.talk(People.SCENES.teoHeals);
    }
    const rows = People.teoTeam(+stage.slice(3), starterOf(s));
    await Dialog.say('', [typeHint('Teo', rows)]);
    const out = await battle(trainerTeam(s, rows), duelOpts(s, 'Teo'));
    if (out.result === 'won') {
      s.flags.add(stage);
      give(s, 'coins', stage === 'teo1' ? 150 : stage === 'teo2' ? 600 : 1200);
      await Dialog.talk(lines.win);
    } else {
      await Dialog.talk(lines.lose);
      if (stage === 'teo1') s.flags.add('teo1');
    }
    if (stage === 'teo1') await Dialog.talk(People.SCENES.afterTeo1);
    Play.refreshFolk(s);
    WK.Game.save(true);
  }

  function teoDuel(f) { busy(() => teoBattle(f)); }

  /** A set-piece creature: it waits to be found and cannot be beaten, only caught. */
  async function meetBeast(f) {
    const s = G(), b = f.beast;
    await Dialog.talk(b.intro);
    if ((s.bag.jar || 0) < 1) { give(s, 'jar', 1); await Dialog.say('', ['One spare jar rattles at the bottom of Ren\'s bag. One will have to do.']); }
    const out = await battle([Rules.makeMon(b.species, b.lv, newUid())], { noRun: true, unfaintable: true, scripted: true, easy: true });
    if (out.result !== 'caught') return;
    s.flags.add(b.flag);
    Play.refreshFolk(s);
    if (b.flag === 'ending') await WK.Finale.ending();
  }

  /* ---------- people ---------- */
  function talkApi(s) {
    return { flag: (k) => s.flags.has(k), set: (k) => { s.flags.add(k); }, give: give.bind(null, s) };
  }

  async function talkTo(f) {
    const s = G();
    if (f.kind === 'beast') { await meetBeast(f); return; }
    if (f.kind === 'trainer') {
      f.dir = [3, 2, 1, 0][Play.P.dir];
      if (s.beaten.has(f.tr.id)) await Dialog.talk(f.tr.after);
      else { await Dialog.talk(f.tr.hello); await trainerFight(f); }
      return;
    }
    f.dir = [3, 2, 1, 0][Play.P.dir];
    if (f.npc.id === 'teo' && teoStage(s)) { await teoBattle(f); return; }
    const said = f.npc.talk(s, World.phaseId(s.clock), talkApi(s));
    const lines = Array.isArray(said) ? said : said.lines;
    const before = s.coins + s.bag.jar + s.bag.bun + s.bag.broth;
    await Dialog.talk(lines);
    if (s.coins + s.bag.jar + s.bag.bun + s.bag.broth > before) WK.Sound.play('item');
    if (f.npc.id === 'varga' && labHeal(s)) await Dialog.say('Prof. Varga', ['Let me look at them. Fine. Rested, fed, back to full health.']);
    if (!Array.isArray(said) && said.then) await then(said.then);
    Play.refreshFolk(s);
    WK.Game.save(true);
  }

  async function then(what) {
    if (what === 'starter') { await WK.Finale.chooseStarter(); return; }
    if (what === 'shop:bakery') { await shop('Marta\'s Bakery', ['bun']); return; }
    if (what === 'shop:store') await shop('Hollis Supply', ['jar', 'bun', 'broth']);
  }

  async function shop(name, items) {
    const s = G();
    for (let round = 0; round < MAX_SHOP_ROUNDS; round++) {
      const labels = items.map((k) => D.ITEMS[k].name + ', ' + D.ITEMS[k].price + 'c (have ' + (s.bag[k] || 0) + ')');
      const i = await Dialog.ask(name, 'You have ' + s.coins + ' coins. Buy something?', labels.concat(['Done']));
      if (i >= items.length) return;
      const it = D.ITEMS[items[i]];
      if (s.coins < it.price) { WK.Sound.play('bump'); await Dialog.say(name, ['Ren is ' + (it.price - s.coins) + ' coins short.']); continue; }
      s.coins -= it.price; give(s, items[i], 1); WK.Sound.play('item');
    }
  }

  /** Varga checks the team over for free whenever Ren talks to her. True if anyone needed it. */
  function labHeal(s) {
    if (!s.flags.has('hasStarter') || s.party.every((m) => m.hp >= Rules.maxHp(m))) return false;
    World.restAt(s, s.map, Play.P.x, Play.P.y, Play.P.dir);
    WK.Sound.play('heal'); WK.Game.updateHud();
    return true;
  }

  /* ---------- things in the world ---------- */
  async function useKit(m, x, y) {
    const s = G();
    World.restAt(s, s.map, Play.P.x, Play.P.y, Play.P.dir);
    WK.Sound.play('heal'); WK.Game.updateHud();
    await Dialog.say('Field kit', ['Water, a first aid tin and a bag of broth powder. Ren\'s team rests and is fully healed.', 'If they are ever all knocked out, Ren will hurry back to this kit.']);
    WK.Game.save(false);
  }

  async function useBed() {
    const s = G();
    const i = await Dialog.ask('Ren\'s bed', 'Sleep for a while? The team rests too.', ['Until morning', 'Until evening', 'Until night', 'Not now']);
    if (i === 3) return;
    await animate(0.5, (k) => { fx.fade = k; });
    World.sleepUntil(s, ['morning', 'evening', 'night'][i]);
    World.restAt(s, s.map, Play.P.x, Play.P.y, Play.P.dir);
    Play.refreshFolk(s);
    await animate(0.5, (k) => { fx.fade = 1 - k; });
    fx.fade = 0;
    UI.toast(D.phaseAt(s.clock).name + ', day ' + s.day, 'save');
    WK.Sound.play('heal');
    WK.Game.save(false);
  }

  async function useAbility(t, x, y) {
    const s = G(), type = World.abilityFor(t), ab = D.ABILITIES[type];
    if (!World.hasAbility(s, type)) {
      await Dialog.say('', ['It\'s ' + ab.what + '. A ' + D.TYPES[type].name + ' creature could deal with it.']);
      return;
    }
    const who = s.party.find((m) => Rules.species(m.id).type === type) || s.stash.find((m) => Rules.species(m.id).type === type);
    const i = await Dialog.ask('', 'It\'s ' + ab.what + '. Use ' + ab.name + '?', ['Yes', 'No']);
    if (i !== 0) return;
    s.cleared.add(s.map + ':' + x + ',' + y);
    WK.Sound.play('ability');
    await Dialog.say('', [(who ? Rules.species(who.id).name : 'Ren\'s creature') + ' ' + ab.does + '.']);
    WK.Game.save(true);
  }

  async function oven() {
    const s = G(), ph = World.phaseId(s.clock);
    if (s.flags.has('ovenEmbit') || (ph !== 'evening' && ph !== 'night')) {
      await Dialog.say('', ['Marta\'s oven. Still warm. There\'s a scorched patch on the inside that looks recent.']);
      return;
    }
    await Dialog.talk(['The oven is glowing, but nobody lit it.', 'Something small is asleep on the bottom rack, curled round the last croissant.']);
    const out = await battle([Rules.makeMon('embit', 8, newUid())], { noRun: true, easy: true });
    if (out.result === 'won' || out.result === 'caught') s.flags.add('ovenEmbit');
  }

  async function sign(m, x, y) {
    const id = m.signs[x + ',' + y], text = id && People.SIGNS[id];
    if (!text) return;
    await Dialog.say(text[0], text.slice(1));
    learn('sign:' + id);
  }

  async function useTile(t, x, y) {
    const s = G(), m = World.mapOf(Play.world, s.map);
    const note = Journal.spotAt(s, s.map, x, y);
    if (note) { WK.Sound.play('item'); await Dialog.say(note.title, [note.text]); learn('spot:' + s.map + ':' + x + ',' + y); WK.Game.save(true); return; }
    if (t === 'S') { await sign(m, x, y); return; }
    if (t === 'W') { await useKit(m, x, y); return; }
    if (t === 'q' && s.map === 'dorm') { await useBed(); return; }
    if (t === 'z' && s.map === 'bakery') { await oven(); return; }
    if (t === 'M') { WK.Menu.open('team', true); return; }
    if (World.abilityFor(t) && t !== 's') { await useAbility(t, x, y); return; }
    const said = People.THINGS[t];
    if (Array.isArray(said)) { await Dialog.say('', said); learn('thing:' + s.map + ':' + t); }
  }

  /** The A button in the world: talk to whoever, or use whatever, is in front of Ren. */
  function interact() {
    const P = Play.P;
    if (P.moving) return;
    const s = G(), n = World.facing(P.x, P.y, P.dir), f = Play.folkAt(n.x, n.y);
    busy(() => (f ? talkTo(f) : useTile(World.tileAt(Play.world, s, s.map, n.x, n.y), n.x, n.y)));
  }

  function findCache(c) {
    busy(async () => {
      const s = G();
      s.caches.add(c.id);
      const got = [];
      const gk = Object.keys(c.give);
      for (let i = 0; i < gk.length; i++) { const k = gk[i]; give(s, k, c.give[k]); got.push(c.give[k] + ' ' + (k === 'coins' ? 'coins' : D.ITEMS[k].name.toLowerCase() + (c.give[k] > 1 ? 's' : ''))); }
      if (c.flag) s.flags.add(c.flag);
      WK.Sound.play('item');
      await Dialog.say('', [c.text].concat(got.length ? ['Ren got ' + got.join(' and ') + '.'] : []));
      WK.Game.save(true);
    });
  }

  function locked(name) { busy(() => Dialog.say(name, ['Locked. A note on the door says to come back another time.'])); }
  function campusBlock() { busy(() => Dialog.talk(People.SCENES.campusBlock)); }

  function shove(x, y, dir) {
    busy(async () => {
      const s = G();
      if (!World.hasAbility(s, 'stone')) { await Dialog.say('', ['A boulder. Ren pushes. It doesn\'t notice. A Stone creature could shift it.']); return; }
      const r = World.pushBoulder(Play.world, s, s.map, x, y, dir);
      if (!r) { WK.Sound.play('bump'); return; }
      WK.Sound.play('shove');
      if (r === 'filled') await Dialog.say('', ['The boulder rolls into the hole and wedges there. Ren can walk across it now.']);
    });
  }

  WK.Story = { interact, wildEncounter, duel, teoStage, teoDuel, battle, showEntry, findCache, locked, campusBlock, shove,
    newUid, busy, give, starterOf, talkTo };
}(window.WK));

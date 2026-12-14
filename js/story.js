/* Wildkin: the things you can do in the world, and the story scenes. */
(function (WK) {
  'use strict';
  const D = WK.Data, Rules = WK.Rules, World = WK.World, UI = WK.UI, Dialog = WK.Dialog, Play = WK.Play;
  const { animate, fx } = WK.Anim;
  const G = () => WK.Game.state;
  let uidN = 1;
  const newUid = () => Date.now().toString(36) + (uidN++);

  /** Tell the player what changed in the journal. */
  function announce(lore, changes) {
    const lines = [];
    for (let i = 0; i < changes.length; i++) {
      const c = changes[i];
      lines.push((c.type === 'started' ? 'New quest: ' : 'Quest complete: ') + c.title + (c.title === 'Ada\'s trail' && c.type === 'done' ? ' (+' + WK.Journal.TRAIL_REWARD + ' Glow Jars)' : ''));
    }
    for (let i = 0; i < lore.length; i++) lines.push('New lore: ' + lore[i].title);
    if (lines.length) { WK.Sound.play('item'); UI.notice(lines); }
  }

  /** Run something that may move the story on, then report quests and lore that changed. */
  async function busy(fn) {
    if (Play.input.busy) return;
    Play.input.busy = true; Play.clearHeld();
    const s = G(), before = WK.Journal.statuses(s);
    try { await fn(); } finally {
      Play.input.busy = false;
      if (WK.Game.state === s) {
        announce(WK.Journal.discoverFlags(s), WK.Journal.changes(before, s));
        WK.Game.updateHud();
      }
    }
  }

  /** Lore found at a sign, door or thing: added to the journal with a notice. */
  function learn(src) {
    const found = WK.Journal.discover(G(), src);
    if (found.length) announce(found, []);
    return found.length;
  }

  async function readSpot(l, x, y) {
    WK.Sound.play('item');
    await Dialog.say(l.title, [l.text]);
    learn('spot:' + x + ',' + y);
    WK.Game.save(true);
  }

  /* ---------- battles started from the world ---------- */
  async function battle(wild, opts) {
    const s = G();
    WK.Check.check(D.SPECIES_BY_ID[wild.id] !== undefined && WK.Check.isInt(wild.lv) && wild.lv >= 1, 'a wild creature needs a real species and level');
    WK.Sound.play('encounter');
    await animate(0.7, (k) => { fx.flash = Math.sin(k * Math.PI * 5) > 0 ? 0.6 : 0; fx.fade = k > 0.6 ? (k - 0.6) / 0.4 : 0; });
    fx.flash = 0;
    WK.Game.scene = 'battle';
    const out = await WK.Battle.run(s, wild, opts);
    WK.Game.scene = 'world';
    WK.Stats.recordBattle(s.stats, out.result);
    if (out.result === 'lost') { World.blackout(s); Play.place(s); }
    s.grace = 4;
    UI.show(UI.el.hud, true); UI.show(UI.el.pad, UI.isTouch);
    WK.Game.updateHud();
    await animate(0.4, (k) => { fx.fade = 1 - k; });
    fx.fade = 0;
    if (out.result === 'lost') await Dialog.say('', ['You hurried back to the Hearthstone. Your team is rested and ready again.']);
    if (out.newPage) await showPage(out.newPage);
    Play.refreshFolk(s);
    WK.Game.save(true);
    return out;
  }

  async function showPage(id) {
    const sp = Rules.species(id);
    await Dialog.say('Page ' + sp.no + ': ' + sp.name, [sp.memory]);
  }

  function wildEncounter(zoneChar) {
    const s = G(), pick = Rules.pickEncounter(zoneChar, World.phaseId(s.clock), Math.random);
    if (!pick) return;
    busy(() => battle(Rules.makeMon(pick.id, pick.lv, newUid()), { zone: zoneChar }));
  }

  /* ---------- talking and using things ---------- */
  async function talkTo(f) {
    const s = G();
    f.face = [3, 2, 1, 0][Play.P.dir];
    const before = s.jars;
    const lines = World.npcTalk(f.npc, World.phaseId(s.clock), s, { onGate: () => { WK.Sound.play('item'); UI.toast('The Old Grove gate is open'); } });
    await Dialog.talk(lines);
    if (s.jars > before) WK.Sound.play('item');
    WK.Game.updateHud();
    Play.refreshFolk(s);
    WK.Game.save(true);
  }

  async function useHearth() {
    const s = G(), added = World.restAtHearth(s);
    WK.Game.updateHud(); WK.Sound.play('heal');
    const lines = ['A gentle warmth washes over your team. Everyone is fully rested.'];
    if (added > 0) lines.push('Your Glow Jars were topped up to ' + s.jars + '.');
    await Dialog.say('Hearthstone', lines);
    WK.Game.save(false);
  }

  async function useDorm() {
    const s = G();
    const i = await Dialog.ask('Your dorm', 'Rest in your room? Your team will be fully healed.', ['Until morning', 'Until evening', 'Until night', 'Not now']);
    if (i === 3) return;
    await animate(0.5, (k) => { fx.fade = k; });
    World.sleepUntil(s, ['morning', 'evening', 'night'][i]);
    Play.place(s);
    await animate(0.5, (k) => { fx.fade = 1 - k; });
    fx.fade = 0;
    UI.toast(D.phaseAt(s.clock).name + ' · Day ' + s.day);
    WK.Sound.play('heal');
    WK.Game.save(false);
  }

  async function useBakery() {
    const s = G(), ph = World.phaseId(s.clock);
    if (s.caught.has('embit') || (ph !== 'evening' && ph !== 'night')) {
      await Dialog.say('Bakery', ['Warm bread, cinnamon and rye. Marta\'s oven ticks as it cools.']);
      return;
    }
    await Dialog.say('Bakery', ['The bakery is dark, but the oven is glowing. Something small hums inside it, in tune with nobody.']);
    await battle(Rules.makeMon('embit', 6, newUid()), { zone: ':' });
  }

  async function useDoor(x, y) {
    const d = D.DOORS[x + ',' + y];
    if (!d) return;
    if (d.kind === 'dorm') { await useDorm(); return; }
    if (d.kind === 'bakery') { await useBakery(); return; }
    await Dialog.say(d.name, d.text);
    learn('door:' + x + ',' + y);
  }

  const THINGS = {
    O: ['Coins glint at the bottom of the fountain. One pebble has "better grades please" written on it in marker.'],
    L: ['An old iron lamp post. Moths circle it after dark.'],
    '~': ['The water is cool and clear. Something ripples far out.'],
    G: ['Warm glass, fogged from the inside. Orchids press against it like they want out.'],
    E: ['A neat hedge. A gap at the bottom suggests generations of students took a shortcut here.'],
  };

  async function useTile(t, x, y) {
    const spot = WK.Journal.spotAt(G(), x, y);
    if (spot) { await readSpot(spot, x, y); return; }
    if (t === 'S') { const sg = D.SIGNS[x + ',' + y]; if (sg) { await Dialog.say(sg[0], sg.slice(1)); learn('sign:' + x + ',' + y); } return; }
    if (t === 'W') { await useHearth(); return; }
    if (t === 'D') { await useDoor(x, y); return; }
    if (t === 'B') { if (World.isBench(x, y)) await WK.Finale.atBench(battle); else await Dialog.say('', ['A quiet bench. You sit for a moment and watch the town go by.']); return; }
    if (t === '^') { await WK.Finale.atSteps(); return; }
    if (THINGS[t]) { await Dialog.say('', THINGS[t]); learn('thing:' + t); }
  }

  /** The A button in the world: talk to whoever or use whatever is in front of Ren. */
  function interact() {
    const P = Play.P;
    if (P.moving) return;
    const n = World.facing(P.x, P.y, P.dir), f = Play.folkAt(n.x, n.y);
    busy(() => (f ? talkTo(f) : useTile(World.tileAt(Play.map, n.x, n.y), n.x, n.y)));
  }

  function lockedSteps() { busy(() => WK.Finale.atSteps()); }

  WK.Story = { interact, wildEncounter, lockedSteps, showPage, battle, newUid, busy };
}(window.WK));

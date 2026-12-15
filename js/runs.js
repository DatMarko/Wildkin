/* Wildkin: runs. Ren sets out from home with one partner, gets stronger only by catching, making
   gear and merging creatures, and the run ends when he catches the boss he went for, his team is
   beaten, or he walks home. A run's team, materials and gear stay out there; what he learned
   (recipes, merges, his log, his notes) comes home with him. No drawing here, so it can be tested. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./check.js'), require('./data.js'), require('./rules.js'));
    return;
  }
  root.WK = root.WK || {};
  root.WK.Runs = factory(root.WK.Check, root.WK.Data, root.WK.Rules);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check, D, Rules) {
  'use strict';
  const { check, isInt, isObject } = Check;
  const MAX_KNOWN = 300;   // merges and duds remembered
  const MAX_MATS = 99;     // of one material on a run
  const COINS_PER_FOE = 40;

  function isHome(mapId) {
    return D.HOME_MAPS.includes(mapId);
  }

  function emptyMats() {
    const o = {};
    for (let i = 0; i < D.MAT_TYPES.length; i++) o[D.MAT_TYPES[i]] = 0;
    return o;
  }

  function checkRun(s) {
    check(isObject(s) && isObject(s.run), 'there is no run going');
  }

  /** The partners Ren can take out: the first form of every batch in his log, except the two legends. */
  function penKinds(caught) {
    const kinds = new Set();
    caught.forEach((id) => {
      const sp = D.SPECIES_BY_ID[id];
      if (sp && sp.rank !== 'legend') kinds.add(sp.kind);
    });
    return D.KINDS.filter((k) => kinds.has(k));
  }

  /** The camp whose kit stands at this tile, or null. */
  function campAtKit(mapId, x, y) {
    for (let i = 0; i < D.CAMPS.length; i++) {
      const c = D.CAMPS[i];
      if (c.map === mapId && c.kit[0] === x && c.kit[1] === y) return c;
    }
    return null;
  }

  /** The camps Ren can start a run from, in the order they appear on the way out. */
  function campsOpen(s) {
    return D.CAMPS.filter((c) => s.camps.has(c.id));
  }

  /** Ren's team between runs: his partner alone, rested. */
  function homeTeam(s, uid) {
    check(typeof s.partner === 'string' && D.SPECIES_BY_ID[s.partner] !== undefined, 'no partner chosen');
    s.party = [Rules.makeMon(s.partner, uid)];
    return s.party;
  }

  /** Pick the partner for the next run. Only creatures in the pen can go. */
  function choosePartner(s, id, uid) {
    check(s.run === null, 'the partner is chosen between runs');
    check(penKinds(s.caught).includes(id), id + ' is not in the pen');
    s.partner = id;
    return homeTeam(s, uid);
  }

  /** Pick a gear piece Ren already knows how to make, to take out with him (or null for none). */
  function chooseKit(s, gearId) {
    check(gearId === null || s.recipes.has(gearId), 'Ren has not made that gear yet');
    s.kit = gearId;
    return gearId;
  }

  /**
   * Set out. campId: a camp he reached before, or null to walk out from home. The partner wears the gear he
   * chose to bring. Jars are topped up so every run can catch.
   */
  function startRun(s, campId, uid) {
    check(s.run === null, 'already on a run');
    check(campId === null || s.camps.has(campId), 'that camp is not open yet');
    const gear = s.kit && s.recipes.has(s.kit) ? s.kit : null;
    s.run = { mats: emptyMats(), gear: [], kits: campId ? [campId] : [], from: campId || 'home',
      wins: 0, caught: 0, made: 0, merged: 0 };
    homeTeam(s, uid);
    s.party[0].gear = gear;
    s.party[0].hp = Rules.maxHp(s.party[0]);
    if (s.bag.jar < D.WORLD.runJars) s.bag.jar = D.WORLD.runJars;
    s.rest = Object.assign({}, D.WORLD.home);
    return s.run;
  }

  /** End the run (why: 'won', 'lost' or 'home'). The team, materials and gear stay behind. Returns a summary. */
  function endRun(s, why, uid) {
    checkRun(s);
    check(['won', 'lost', 'home'].includes(why), 'unknown way for a run to end: ' + why);
    const r = s.run;
    const summary = { why, from: r.from, wins: r.wins, caught: r.caught, made: r.made, merged: r.merged,
      team: s.party.map((m) => m.id), lostGear: r.gear.length + s.party.filter((m) => m.gear).length };
    s.run = null;
    homeTeam(s, uid);
    return summary;
  }

  /* ---------- materials and gear ---------- */
  function addMat(run, type, n) {
    check(D.MATERIALS[type] !== undefined && isInt(n) && n >= 0, 'bad material');
    run.mats[type] = Math.min(MAX_MATS, run.mats[type] + n);
    return run.mats[type];
  }

  /** What a beaten creature leaves behind: one material of its type. Returns the type. */
  function loot(s, speciesId) {
    checkRun(s);
    const t = Rules.species(speciesId).type;
    if (D.MATERIALS[t] === undefined) return null;
    addMat(s.run, t, 1);
    return t;
  }

  function hasMats(run, a, b) {
    return a === b ? run.mats[a] >= 2 : run.mats[a] >= 1 && run.mats[b] >= 1;
  }

  /**
   * Try a pair of materials at the workbench. A real recipe uses them up and makes the gear, and Ren
   * remembers it for good. A pair that makes nothing keeps its materials, and he remembers that too.
   * Returns { kind: 'made', gear, fresh } or { kind: 'dud' } or { kind: 'short' }.
   */
  function craft(s, a, b) {
    checkRun(s);
    check(D.MATERIALS[a] !== undefined && D.MATERIALS[b] !== undefined, 'unknown material');
    if (!hasMats(s.run, a, b)) return { kind: 'short' };
    const g = D.recipeFor(a, b);
    if (!g) {
      if (s.duds.size < MAX_KNOWN) s.duds.add(D.pairKey(a, b));
      return { kind: 'dud' };
    }
    s.run.mats[a] -= 1;
    s.run.mats[b] -= 1;
    s.run.gear.push(g);
    s.run.made += 1;
    const fresh = !s.recipes.has(g);
    s.recipes.add(g);
    return { kind: 'made', gear: g, fresh };
  }

  function member(s, uid) {
    const m = s.party.find((p) => p.uid === uid);
    check(m !== undefined, 'no creature with uid ' + uid + ' on the team');
    return m;
  }

  /** Put a gear piece from the run's pack on a creature (or null to take its gear off). Its old gear goes back in the pack. */
  function equip(s, uid, gearId) {
    checkRun(s);
    const m = member(s, uid);
    if (gearId !== null) {
      const i = s.run.gear.indexOf(gearId);
      check(i >= 0, 'that gear is not in the pack');
      s.run.gear.splice(i, 1);
    }
    if (m.gear) s.run.gear.push(m.gear);
    const frac = m.hp / Rules.maxHp(m);
    m.gear = gearId;
    const max = Rules.maxHp(m);
    m.hp = m.hp <= 0 ? 0 : Rules.clamp(Math.round(frac * max), 1, max);
    return m;
  }

  /* ---------- merging ---------- */
  /** Merge donor into base. The donor is gone, its gear goes back in the pack, and Ren notes the pair. */
  function mergeTeam(s, baseUid, donorUid) {
    checkRun(s);
    const base = member(s, baseUid), donor = member(s, donorUid);
    const before = base.id, beforeMix = base.mix || null;
    const r = Rules.merge(base, donor);
    if (donor.gear) s.run.gear.push(donor.gear);
    s.party = s.party.filter((p) => p.uid !== donorUid);
    if (s.merges.size < MAX_KNOWN) s.merges.add(before + '>' + donor.id);
    s.run.merged += 1;
    return Object.assign({ from: before, fromMix: beforeMix, donor: donor.id }, r);
  }

  /* ---------- battles and camps ---------- */
  /** After a battle the team won: everyone standing rests, and anyone knocked out comes round. Returns the HP restored. */
  function restAfterWin(s) {
    let total = 0;
    for (let i = 0; i < s.party.length; i++) {
      const m = s.party[i];
      total += Rules.heal(m, m.hp > 0 ? Math.min(1, Rules.restShare(m)) : Rules.WAKE_SHARE);
    }
    if (s.run) s.run.wins += 1;
    return total;
  }

  /**
   * A caught creature joins the run's team, or is noted and let go when the team is full. Caught at home, it goes to
   * the pen (the log), to be a partner later. Returns 'team', 'let go' or 'pen'.
   */
  function keepCatch(s, mon) {
    check(isObject(mon), 'keepCatch needs a creature');
    if (!s.run) return 'pen';
    s.run.caught += 1;
    if (s.party.length >= D.WORLD.maxParty) return 'let go';
    s.party.push(mon);
    return 'team';
  }

  /** Using a camp's kit. The first time opens it as a place to start runs. Heals once a run. Returns 'healed' or 'used'. */
  function useCamp(s, campId) {
    checkRun(s);
    check(D.CAMPS_BY_ID[campId] !== undefined, 'unknown camp ' + campId);
    s.camps.add(campId);
    if (s.run.kits.includes(campId)) return 'used';
    s.run.kits.push(campId);
    for (let i = 0; i < s.party.length; i++) s.party[i].hp = Rules.maxHp(s.party[i]);
    return 'healed';
  }

  /** Coins for beating a trainer: 40 a creature, half as much again for a win where nobody on Ren's team went down. */
  function prize(count, clean) {
    check(isInt(count) && count >= 1, 'prize needs the number of creatures beaten');
    return Math.floor(COINS_PER_FOE * count * (clean ? 1.5 : 1));
  }

  return { MAX_KNOWN, isHome, emptyMats, penKinds, campAtKit, campsOpen, homeTeam, choosePartner, chooseKit, startRun, endRun,
    addMat, loot, hasMats, craft, equip, mergeTeam, restAfterWin, keepCatch, useCamp, prize };
}));

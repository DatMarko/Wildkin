'use strict';
/* Shared helpers for the tests: a game state with a chosen set of creatures caught. */
const D = require('../js/data.js');
const Rules = require('../js/rules.js');
const SaveFormat = require('../js/savefmt.js');

let uid = 0;
/** A fresh state with a team, after the opening scene. */
function stateWith(caughtIds, extra) {
  const s = SaveFormat.freshState();
  const ids = caughtIds && caughtIds.length ? caughtIds : ['embit'];
  for (let i = 0; i < ids.length; i++) {
    const m = Rules.makeMon(ids[i], 8, 't' + (uid++));
    if (s.party.length < D.WORLD.maxParty) s.party.push(m); else s.stash.push(m);
    s.seen.add(ids[i]); s.caught.add(ids[i]);
  }
  s.bag.jar = 10;
  return Object.assign(s, extra || {});
}

/** The first n species ids, skipping the finale creature. */
function kinds(n) {
  return D.SPECIES.map((sp) => sp.id).filter((id) => id !== D.WORLD.finaleSpecies).slice(0, n);
}

module.exports = { stateWith, kinds };

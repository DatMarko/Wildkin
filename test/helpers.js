'use strict';
/* Shared helpers for the tests: a game state with a chosen set of creatures caught. */
const D = require('../js/data.js');
const Rules = require('../js/rules.js');
const SaveFormat = require('../js/savefmt.js');

let uid = 0;
const nextUid = () => 't' + (uid++);

/**
 * A fresh state after the opening scene: the first id is the partner, and every id is in the log.
 * The team is the partner alone, as it is between runs.
 */
function stateWith(caughtIds, extra) {
  const s = SaveFormat.freshState();
  const ids = caughtIds && caughtIds.length ? caughtIds : ['embit'];
  for (let i = 0; i < ids.length; i++) { s.seen.add(ids[i]); s.caught.add(ids[i]); }
  s.partner = ids[0];
  s.party = [Rules.makeMon(ids[0], nextUid())];
  s.bag.jar = 10;
  return Object.assign(s, extra || {});
}

/** A state out on a run, with this team (the first is the partner). */
function onRun(teamIds, extra) {
  const Runs = require('../js/runs.js');
  const s = stateWith([teamIds[0]], extra);
  Runs.startRun(s, null, nextUid());
  for (let i = 1; i < teamIds.length; i++) s.party.push(Rules.makeMon(teamIds[i], nextUid()));
  return s;
}

/** The first stage of the first n batches, skipping the finale creature. */
function kinds(n) {
  return D.KINDS.filter((id) => id !== D.WORLD.finaleSpecies).slice(0, n);
}

module.exports = { stateWith, onRun, kinds, nextUid };

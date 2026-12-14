/* Wildkin: runtime checks (NASA "Power of 10", rule 5: assert inputs and invariants).
   A failed check throws a WildkinError. The game loop catches it, logs it once and
   keeps the game in a safe state rather than carrying on with bad data. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
    return;
  }
  root.WK = root.WK || {};
  root.WK.Check = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  class WildkinError extends Error {
    constructor(message) {
      super(message);
      this.name = 'WildkinError';
    }
  }

  /** Throws when cond is false. Returns true so it can be used in expressions. */
  function check(cond, message) {
    if (!cond) throw new WildkinError('Check failed: ' + message);
    return true;
  }

  function isInt(n) {
    return Number.isInteger(n);
  }

  function inRange(n, lo, hi) {
    return typeof n === 'number' && Number.isFinite(n) && n >= lo && n <= hi;
  }

  function isObject(o) {
    return o !== null && typeof o === 'object' && !Array.isArray(o);
  }

  return { check, isInt, inRange, isObject, WildkinError };
}));

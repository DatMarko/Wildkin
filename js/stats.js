/* Wildkin: private play stats. Kept inside the save, never sent anywhere.
   They record how you play, to help judge what is fun: time played, sessions,
   days, time in each area, battles and catches, and where each session stopped. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) { module.exports = factory(require('./check.js')); return; }
  root.WK = root.WK || {};
  root.WK.Stats = factory(root.WK.Check);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check) {
  'use strict';
  const { check, isObject, inRange } = Check;
  const MAX_STOPS = 10;          // sessions kept in the "where you stopped" list
  const MAX_AREAS = 24;          // area names kept in the time-per-area table
  const MAX_SECONDS = 1e9;       // about 30 years: anything above is a broken save
  const MAX_STEP = 5;            // seconds one tick may add, so a sleeping tab cannot count hours
  const RESULTS = ['won', 'lost', 'caught', 'ran'];
  const RUN_ENDS = ['won', 'lost', 'home']; // a run ends with a boss caught, the team beaten, or a walk home

  function fresh() {
    return { totalSec: 0, sessionSec: 0, sessions: 0, daysPlayed: 0, lastDay: '', areaSec: {},
      battles: { won: 0, lost: 0, caught: 0, ran: 0, clean: 0 }, runs: { started: 0, won: 0, lost: 0, home: 0 }, stops: [] };
  }

  const isDay = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d);
  const count = (n) => (inRange(n, 0, MAX_SECONDS) ? Math.floor(n) : 0);
  const secs = (n) => (inRange(n, 0, MAX_SECONDS) ? n : 0);
  const text = (t, max) => (typeof t === 'string' ? t.slice(0, max) : '');

  /** A new session starts each time a game is loaded or started. */
  function startSession(st, day) {
    check(isObject(st) && isDay(day), 'startSession needs stats and a YYYY-MM-DD day');
    st.sessions += 1;
    st.sessionSec = 0;
    if (st.lastDay !== day) { st.daysPlayed += 1; st.lastDay = day; }
    st.stops.push({ day, area: '', goal: '', mins: 0 });
    if (st.stops.length > MAX_STOPS) st.stops.shift();
    return st.sessions;
  }

  /** Count dt seconds of play in an area. Returns the seconds counted. */
  function tick(st, area, dt) {
    check(isObject(st) && typeof area === 'string' && area.length > 0, 'tick needs stats and an area');
    if (!(dt > 0)) return 0;
    const add = Math.min(dt, MAX_STEP);
    st.totalSec = Math.min(MAX_SECONDS, st.totalSec + add);
    st.sessionSec = Math.min(MAX_SECONDS, st.sessionSec + add);
    if (Object.prototype.hasOwnProperty.call(st.areaSec, area)) st.areaSec[area] += add;
    else if (Object.keys(st.areaSec).length < MAX_AREAS) st.areaSec[area] = add;
    return add;
  }

  function recordBattle(st, result) {
    check(isObject(st) && RESULTS.includes(result), 'unknown battle result: ' + result);
    st.battles[result] += 1;
    return st.battles[result];
  }

  /** A duel won with nobody on Ren's team knocked out. */
  function recordClean(st) {
    check(isObject(st) && isObject(st.battles), 'recordClean needs stats');
    st.battles.clean += 1;
    return st.battles.clean;
  }

  /** A run started (why 'started') or ended (won, lost or home). Returns the new count. */
  function recordRun(st, why) {
    check(isObject(st) && (why === 'started' || RUN_ENDS.includes(why)), 'unknown run event: ' + why);
    st.runs[why] += 1;
    return st.runs[why];
  }

  /** Remember where the current session is, so the last save marks where it stopped. */
  function noteStop(st, area, goal) {
    check(isObject(st), 'noteStop needs stats');
    if (!st.stops.length) return false;
    const s = st.stops[st.stops.length - 1];
    s.area = text(area, 40); s.goal = text(goal, 120); s.mins = Math.round(st.sessionSec / 60);
    return true;
  }

  /** Areas by time spent, longest first: [[name, seconds], ...]. */
  function areasByTime(st) {
    return Object.keys(st.areaSec).map((k) => [k, st.areaSec[k]]).sort((a, b) => b[1] - a[1]);
  }

  /** "1 h 05 min", "12 min", "under a minute". */
  function duration(sec) {
    check(inRange(sec, 0, MAX_SECONDS), 'duration needs seconds');
    const m = Math.floor(sec / 60), h = Math.floor(m / 60);
    if (m < 1) return 'under a minute';
    if (h < 1) return m + ' min';
    return h + ' h ' + String(m % 60).padStart(2, '0') + ' min';
  }

  /** Read stats from a save. Anything missing or broken becomes a fresh value; never throws. */
  function load(raw) {
    const st = fresh();
    if (!isObject(raw)) return st;
    st.totalSec = secs(raw.totalSec);
    st.sessions = count(raw.sessions);
    st.daysPlayed = count(raw.daysPlayed);
    st.lastDay = isDay(raw.lastDay) ? raw.lastDay : '';
    if (isObject(raw.areaSec)) {
      const keys = Object.keys(raw.areaSec).slice(0, MAX_AREAS);
      for (let i = 0; i < keys.length; i++) if (keys[i].length <= 40) st.areaSec[keys[i]] = secs(raw.areaSec[keys[i]]);
    }
    if (isObject(raw.battles)) {
      for (let i = 0; i < RESULTS.length; i++) st.battles[RESULTS[i]] = count(raw.battles[RESULTS[i]]);
      st.battles.clean = count(raw.battles.clean);
    }
    if (isObject(raw.runs)) {
      st.runs.started = count(raw.runs.started);
      for (let i = 0; i < RUN_ENDS.length; i++) st.runs[RUN_ENDS[i]] = count(raw.runs[RUN_ENDS[i]]);
    }
    if (Array.isArray(raw.stops)) {
      const list = raw.stops.slice(-MAX_STOPS);
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (isObject(s) && isDay(s.day)) st.stops.push({ day: s.day, area: text(s.area, 40), goal: text(s.goal, 120), mins: count(s.mins) });
      }
    }
    return st;
  }

  function serialize(st) {
    check(isObject(st), 'serialize needs stats');
    return { totalSec: Math.round(st.totalSec), sessions: st.sessions, daysPlayed: st.daysPlayed, lastDay: st.lastDay,
      areaSec: Object.assign({}, st.areaSec), battles: Object.assign({}, st.battles), runs: Object.assign({}, st.runs), stops: st.stops.map((s) => Object.assign({}, s)) };
  }

  /** Today's date in the player's own time zone, as YYYY-MM-DD. */
  function today(date) {
    const d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  return { MAX_STOPS, MAX_STEP, fresh, startSession, tick, recordBattle, recordClean, recordRun, noteStop, areasByTime, duration, load, serialize, today };
}));

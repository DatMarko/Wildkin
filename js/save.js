/* Wildkin: where saves are kept.
   Always on this device (localStorage). When the game runs as a published Claude
   artifact, also in the player's own account, so a phone and a computer share one save.
   createSaves takes its storage and account handles as arguments, so tests can
   drive it with fakes. The account copy is written only after a real (not cached)
   read has answered, so an offline device can never overwrite newer progress. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./check.js'));
    return;
  }
  root.WK = root.WK || {};
  root.WK.createSaves = factory(root.WK.Check);
}(typeof globalThis !== 'undefined' ? globalThis : this, function (Check) {
  'use strict';
  const { check, isObject } = Check;
  const KEY = 'wildkin-save-v1';
  const DEVICE_KEY = 'wildkin-device';
  const READ_TIMEOUT_MS = 10000;

  /* module scope: everything below is the private state and functions of one save slot */
  return function createSaves(env) {
    check(isObject(env) && env.storage, 'saves need a storage');
    const storage = env.storage, claude = env.claude || null, now = env.now || Date.now;
    const timers = env.timers || { set: setTimeout };
    const s = { docRef: null, ready: false, state: 'local', writing: false, pending: null, lastWritten: 0, onRemote: null, onState: null };

    function getDevice() {
      try {
        let d = storage.getItem(DEVICE_KEY);
        if (!d) { d = Math.random().toString(36).slice(2, 10); storage.setItem(DEVICE_KEY, d); }
        return d;
      } catch (e) { return 'nodevice'; }
    }
    const deviceId = getDevice();

    function readLocal() {
      try { const t = storage.getItem(KEY); return t ? JSON.parse(t) : null; } catch (e) { return null; }
    }
    function writeLocal(data) {
      try { storage.setItem(KEY, JSON.stringify(data)); return true; } catch (e) { return false; }
    }
    function clearLocal() {
      try { storage.removeItem(KEY); return true; } catch (e) { return false; }
    }
    function setState(next) {
      s.state = next;
      if (s.onState) s.onState(next);
    }

    function parseRemote(snap) {
      if (!snap || !snap.exists) return null;
      const d = typeof snap.data === 'function' ? snap.data() : null;
      if (!d || typeof d.json !== 'string') return null;
      try { return { data: JSON.parse(d.json), savedAt: +d.savedAt || 0, device: String(d.device || '') }; } catch (e) { return null; }
    }

    function withTimeout(promise) {
      return Promise.race([promise, new Promise((_, rej) => timers.set(() => rej(new Error('timeout')), READ_TIMEOUT_MS))]);
    }

    async function connect() {
      const both = await Promise.all([claude.use('db'), claude.use('user')]);
      const db = both[0], user = both[1];
      if (!db || !user) return false;
      const id = await user.id();
      if (!id) return false;
      s.docRef = db.doc('data/users/' + id + '/save');
      return true;
    }

    /** Pick the newer of the account save and the local save; push local up if it is newer. */
    function reconcile(snap, local) {
      const remote = parseRemote(snap);
      const fromCache = !!(snap && snap.metadata && snap.metadata.fromCache);
      if (remote || !fromCache) s.ready = true;
      setState(s.ready ? 'synced' : 'offline');
      const localAt = (local && +local.savedAt) || 0;
      if (remote) s.lastWritten = remote.savedAt;
      if (remote && remote.savedAt >= localAt) { writeLocal(remote.data); return remote.data; }
      if (local && s.ready && localAt > (remote ? remote.savedAt : 0)) push(local);
      return local;
    }

    /** Connect to the account save. Resolves with the newest save found, or null. */
    async function init(handlers) {
      s.onRemote = (handlers && handlers.onRemote) || null;
      s.onState = (handlers && handlers.onState) || null;
      const local = readLocal();
      if (!claude || typeof claude.use !== 'function') return local;
      setState('connecting');
      try {
        if (!(await connect())) { setState('local'); return local; }
        const snap = await withTimeout(s.docRef.get());
        const result = reconcile(snap, local);
        watch();
        return result;
      } catch (e) {
        setState(s.docRef ? 'offline' : 'local');
        return local;
      }
    }

    function onSnap(snap) {
      if (snap && snap.metadata && !snap.metadata.fromCache && !s.ready) { s.ready = true; setState('synced'); }
      const r = parseRemote(snap);
      if (r && r.device !== deviceId && r.savedAt > s.lastWritten && s.onRemote) s.onRemote(r.data, r.savedAt);
    }

    function watch() {
      if (!s.docRef || typeof s.docRef.onSnapshot !== 'function') return;
      try { s.docRef.onSnapshot(onSnap, () => setState('offline')); } catch (e) { setState('offline'); }
    }

    async function push(data) {
      if (!s.docRef || !s.ready) return false;
      s.pending = data;
      if (s.writing) return true;
      s.writing = true;
      for (let guard = 0; guard < 20 && s.pending; guard++) {
        const d = s.pending; s.pending = null;
        try {
          await s.docRef.set({ json: JSON.stringify(d), savedAt: d.savedAt, device: deviceId, v: 1 });
          s.lastWritten = d.savedAt;
          setState('synced');
        } catch (e) {
          setState('offline');
        }
      }
      s.writing = false;
      return true;
    }

    /** Save everywhere we can. Returns 'account' or 'device'. */
    function save(data) {
      check(isObject(data), 'save needs an object');
      data.savedAt = Math.max(now(), s.lastWritten + 1);
      const okLocal = writeLocal(data);
      if (s.docRef && s.ready) { push(data); return 'account'; }
      return okLocal ? 'device' : 'none';
    }

    return {
      init, save, readLocal, clearLocal, push,
      get state() { return s.state; },
      get cloud() { return !!s.docRef && s.ready; },
      get busy() { return s.writing; },
    };
  };
}));

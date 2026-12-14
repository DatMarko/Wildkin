/* Wildkin: tiny WebAudio sound effects, no audio files. */
(function (WK) {
  'use strict';
  let ac = null, muted = false;
  try { muted = localStorage.getItem('wildkin-muted') === '1'; } catch (e) { /* storage blocked */ }

  function wake() {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) try { ac = new C(); } catch (e) { ac = null; }
    }
    if (ac && ac.state === 'suspended') ac.resume();
  }
  function tone(f, dur, type = 'sine', vol = 0.06, slide = 1, delay = 0) {
    if (muted || !ac) return;
    const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (slide !== 1) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  function noise(dur, vol = 0.05, hp = 1200, delay = 0) {
    if (muted || !ac) return;
    const n = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = buf; f.type = 'highpass'; f.frequency.value = hp; g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(ac.destination); s.start(ac.currentTime + delay);
  }
  const N = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880, 1046.5];
  const seq = (notes, gap, dur, type, vol) => notes.forEach((n, i) => tone(N[n], dur, type, vol, 1, i * gap));

  const fx = {
    blip: () => tone(660, 0.05, 'square', 0.02),
    back: () => tone(440, 0.06, 'square', 0.02, 0.7),
    bump: () => tone(120, 0.08, 'triangle', 0.05),
    encounter: () => { seq([5, 7, 5, 8, 9], 0.07, 0.12, 'square', 0.035); },
    hit: () => { noise(0.12, 0.08, 800); tone(180, 0.12, 'triangle', 0.06, 0.5); },
    superHit: () => { noise(0.18, 0.1, 600); tone(240, 0.2, 'sawtooth', 0.04, 0.4); },
    weak: () => tone(200, 0.15, 'sine', 0.05, 0.7),
    miss: () => tone(500, 0.15, 'sine', 0.03, 0.5),
    heal: () => seq([5, 7, 9], 0.08, 0.22, 'sine', 0.05),
    buff: () => seq([4, 6, 8], 0.06, 0.14, 'triangle', 0.045),
    faint: () => tone(330, 0.6, 'triangle', 0.06, 0.4),
    throwJar: () => tone(300, 0.3, 'sine', 0.04, 2.4),
    wobble: () => tone(150, 0.1, 'triangle', 0.06, 1.3),
    caught: () => seq([5, 7, 9, 10], 0.09, 0.25, 'square', 0.035),
    escape: () => { noise(0.15, 0.06, 2000); tone(600, 0.2, 'square', 0.03, 0.5); },
    level: () => seq([5, 6, 7, 8, 10], 0.07, 0.18, 'square', 0.035),
    item: () => seq([7, 9], 0.08, 0.18, 'sine', 0.05),
    win: () => seq([5, 7, 9, 10, 9, 10], 0.12, 0.3, 'square', 0.035),
  };

  WK.Sound = {
    wake,
    play(name) { if (fx[name]) fx[name](); },
    get muted() { return muted; },
    toggle() { muted = !muted; try { localStorage.setItem('wildkin-muted', muted ? '1' : '0'); } catch (e) { /* ignore */ } return muted; },
  };
}(window.WK = window.WK || {}));

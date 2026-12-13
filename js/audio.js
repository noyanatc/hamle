/* HAMLE — ses: tamamen WebAudio ile üretilir, dış dosya yok */
(function (H) {
  'use strict';
  const A = { ctx: null, on: true, master: null, last: {}, drumT: null, noiseBuf: null };
  H.Audio = A;

  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      A.ctx = new AC();
      A.master = A.ctx.createGain(); A.master.gain.value = A.on ? 0.55 : 0;
      const comp = A.ctx.createDynamicsCompressor();
      A.master.connect(comp); comp.connect(A.ctx.destination);
      const n = A.ctx.sampleRate * 1.5, b = A.ctx.createBuffer(1, n, A.ctx.sampleRate), d = b.getChannelData(0);
      let seed = 12345;
      for (let i = 0; i < n; i++) { seed = (seed * 1664525 + 1013904223) >>> 0; d[i] = seed / 2147483648 - 1; }
      A.noiseBuf = b;
    } catch (e) { A.ctx = null; }
  };
  A.setOn = function (v) {
    A.on = v;
    if (A.master) A.master.gain.setTargetAtTime(v ? 0.55 : 0, A.ctx.currentTime, 0.05);
    if (!v) A.stopDrums();
  };
  const ok = () => A.ctx && A.on;
  function env(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
  function noise(t, dur, f0, f1, q, peak, type) {
    const s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf;
    const f = A.ctx.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = A.ctx.createGain(); env(g, t, Math.min(0.02, dur / 4), dur, peak);
    s.connect(f); f.connect(g); g.connect(A.master);
    s.start(t, Math.random() * 1.0, dur + 0.1);
  }
  function tone(t, freq, dur, type, peak, a) {
    const o = A.ctx.createOscillator(); o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    const g = A.ctx.createGain(); env(g, t, a || 0.01, dur, peak);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + (a || 0.01) + dur + 0.05);
    return o;
  }
  function drum(t, peak) {
    const o = A.ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.25);
    const g = A.ctx.createGain(); env(g, t, 0.005, 0.45, peak || 0.7);
    o.connect(g); g.connect(A.master); o.start(t); o.stop(t + 0.55);
    noise(t, 0.08, 900, 300, 0.8, (peak || 0.7) * 0.25, 'lowpass');
  }
  A.drum = drum;
  // savaş davulu: ağır, iki vuruşlu
  A.startDrums = function (tempo) {
    if (!ok()) return;
    A.stopDrums();
    const beat = 60 / (tempo || 92);
    let next = A.ctx.currentTime + 0.05, i = 0;
    const pat = [1, 0, 0.55, 0, 0.8, 0.4, 0.55, 0];
    A.drumT = setInterval(() => {
      if (!ok()) return;
      while (next < A.ctx.currentTime + 0.3) {
        const v = pat[i % pat.length];
        if (v) drum(next, 0.55 * v);
        next += beat / 2; i++;
      }
    }, 90);
  };
  A.stopDrums = function () { if (A.drumT) { clearInterval(A.drumT); A.drumT = null; } };

  A.fx = function (k) {
    if (!ok()) return;
    const now = A.ctx.currentTime;
    const gap = { arrow: 0.12, musket: 0.15, shot: 0.25, boom: 0.2, stakes: 0.3, charge: 0.6 }[k] || 0.1;
    if (A.last[k] && now - A.last[k] < gap) return;
    A.last[k] = now;
    if (k === 'arrow') noise(now, 0.28, 3500, 900, 4, 0.12);
    else if (k === 'musket') { noise(now, 0.12, 2500, 600, 1.2, 0.18); }
    else if (k === 'shot' || k === 'boom') { noise(now, 0.6, 600, 60, 0.7, 0.5, 'lowpass'); drum(now, 0.6); }
    else if (k === 'stakes') { noise(now, 0.2, 1800, 400, 2, 0.3); tone(now, 180, 0.2, 'square', 0.05); }
  };
  A.hooves = function () {
    if (!ok()) return;
    const now = A.ctx.currentTime;
    if (A.last.hooves && now - A.last.hooves < 1.6) return;
    A.last.hooves = now;
    for (let i = 0; i < 14; i++) {
      const t = now + i * 0.085 + (i % 2) * 0.03;
      noise(t, 0.05, 420, 180, 1.5, 0.22 * (1 - i / 18), 'lowpass');
    }
  };
  A.horn = function () {
    if (!ok()) return;
    const now = A.ctx.currentTime;
    for (const [f, d] of [[196, 0.5], [246.9, 0.9]]) { const o = tone(now + (f > 200 ? 0.35 : 0), f, d, 'sawtooth', 0.05, 0.08); }
  };
  A.click = function () { if (!ok()) return; tone(A.ctx.currentTime, 880, 0.06, 'triangle', 0.05); };
  A.place = function () { if (!ok()) return; const t = A.ctx.currentTime; tone(t, 330, 0.12, 'triangle', 0.08); noise(t, 0.06, 1200, 500, 1, 0.06); };
  A.card = function () { if (!ok()) return; const t = A.ctx.currentTime; noise(t, 0.12, 4000, 1500, 0.7, 0.05, 'highpass'); tone(t + 0.02, 660, 0.1, 'sine', 0.05); };
  A.victory = function () {
    if (!ok()) return;
    const t = A.ctx.currentTime + 0.05;
    const ch = [261.6, 329.6, 392, 523.3];
    ch.forEach((f, i) => { tone(t + i * 0.12, f, 2.2 - i * 0.2, 'triangle', 0.09, 0.03); tone(t + i * 0.12, f * 2, 1.4, 'sine', 0.03, 0.03); });
    tone(t + 0.6, 784, 2.0, 'sine', 0.05, 0.2);
    drum(t, 0.7); drum(t + 0.48, 0.5);
  };
  A.defeat = function () {
    if (!ok()) return;
    const t = A.ctx.currentTime + 0.05;
    [220, 261.6, 311.1].forEach((f, i) => tone(t + i * 0.2, f, 2.0, 'triangle', 0.07, 0.05));
    tone(t + 0.6, 164.8, 2.4, 'sine', 0.08, 0.3);
    drum(t, 0.5);
  };
  // HAMLE 3: ok vınlaması, seçim tıkı, davul temposu, çarpışma
  A.whistle = function (n) {
    if (!ok()) return;
    const now = A.ctx.currentTime;
    if (A.last.wh && now - A.last.wh < 0.5) return;
    A.last.wh = now;
    const k = Math.min(4, n || 3);
    for (let i = 0; i < k; i++) {
      const t = now + i * 0.07 + Math.random() * 0.05;
      const o = A.ctx.createOscillator(); o.type = 'sine';
      const f0 = 2300 + Math.random() * 700;
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.45, t + 0.75);
      const g = A.ctx.createGain(); env(g, t, 0.12, 0.6, 0.022);
      o.connect(g); g.connect(A.master); o.start(t); o.stop(t + 0.85);
      noise(t, 0.7, 5200, 2200, 6, 0.035, 'bandpass');
    }
  };
  A.tick = function () { if (!ok()) return; const t = A.ctx.currentTime; tone(t, 1250, 0.035, 'square', 0.035); noise(t, 0.03, 5000, 3000, 1, 0.04, 'highpass'); };
  A.order = function () { if (!ok()) return; const t = A.ctx.currentTime; tone(t, 520, 0.09, 'triangle', 0.07); tone(t + 0.07, 780, 0.12, 'triangle', 0.06); };
  A.tempo = function (tp) { if (!ok() || !A.drumT || A.curTempo === tp) return; A.curTempo = tp; A.startDrums(tp); A.curTempo = tp; };
  const _sd = A.startDrums; A.startDrums = function (tp) { A.curTempo = tp; _sd(tp); };
  A.clash = function () {
    if (!ok()) return;
    const now = A.ctx.currentTime;
    if (A.last.cl && now - A.last.cl < 0.35) return;
    A.last.cl = now;
    for (let i = 0; i < 3; i++) { const t = now + Math.random() * 0.25; noise(t, 0.09, 4200 + Math.random() * 2000, 2500, 8, 0.05, 'bandpass'); }
    noise(now, 0.4, 500, 150, 0.8, 0.1, 'lowpass');
  };
  A.boom = function () { if (!ok()) return; const t = A.ctx.currentTime; drum(t, 0.9); noise(t, 1.2, 300, 40, 0.7, 0.35, 'lowpass'); };
  A.event = function () { if (!ok()) return; const t = A.ctx.currentTime; tone(t, 523.3, 0.3, 'triangle', 0.06); tone(t + 0.12, 659.3, 0.4, 'triangle', 0.05); };
})(globalThis.Hamle = globalThis.Hamle || {});

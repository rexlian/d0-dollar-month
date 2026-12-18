/* ==========================================================================
   D0 "$1 用 D0 一个月" — v86f Rhythmic Groove Engine
   Pure Web Audio API procedural loop, ~115 BPM lofi-house / French-touch groove:
   warm four-on-the-floor kick, syncopated 16th hi-hats, soft clap on 2 & 4,
   plucked sub bass, bright pluck arpeggio and off-beat warm chord stabs over a
   Dm9 → Bbmaj7 → Fmaj7 → C(add9) progression.
   Master: gentle low-pass warmth + compressor/limiter, smooth fades on toggle.
   ========================================================================== */
(() => {
  "use strict";

  const BPM = 115;
  const STEP = 60 / BPM / 4; // 16th note ≈ 0.1304s
  const STEPS_PER_BAR = 16;
  const TARGET_GAIN = 0.62;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // Progression: Dm9 · Bbmaj7 · Fmaj7 · Cadd9
  const PROG = [
    { root: 38, bass: [38, 38, 41, 45], stab: [62, 65, 69, 72], arp: [74, 77, 81, 84, 81, 77] }, // Dm9
    { root: 34, bass: [34, 34, 38, 41], stab: [62, 65, 69, 70], arp: [74, 77, 82, 86, 82, 77] }, // Bbmaj7
    { root: 41, bass: [41, 41, 45, 48], stab: [60, 64, 65, 69], arp: [72, 76, 77, 81, 77, 76] }, // Fmaj7
    { root: 36, bass: [36, 36, 40, 43], stab: [60, 64, 67, 74], arp: [72, 76, 79, 86, 79, 76] }  // Cadd9
  ];

  // Plucked bass rhythm within a bar (16th index → [scale degree index, accent])
  const BASS_PATTERN = [
    [0, 0, 1.0], [3, 0, 0.7], [6, 1, 0.85], [8, 2, 0.9],
    [10, 0, 0.7], [11, 3, 0.8], [14, 2, 0.75]
  ];
  // Off-beat chord stabs
  const STAB_STEPS = [2, 6, 10, 14];
  // Arp pattern: 16th index → arp note index
  const ARP_PATTERN = [[0, 0], [2, 1], [3, 2], [5, 3], [7, 2], [8, 4], [10, 3], [11, 5], [13, 2], [15, 1]];

  let ctx = null;
  let masterGain = null;
  let musicBus = null;
  let noiseBuf = null;
  let delay = null;
  let isPlaying = false;
  let timerId = null;
  let nextTime = 0;
  let stepIdx = 0;

  function makeNoise() {
    const len = Math.floor(ctx.sampleRate * 1.0);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    // gentle low-pass warmth
    const warmth = ctx.createBiquadFilter();
    warmth.type = "lowpass";
    warmth.frequency.value = 12500;
    warmth.Q.value = 0.5;

    // compressor / limiter
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 18;
    comp.ratio.value = 4;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;

    masterGain.connect(warmth);
    warmth.connect(comp);
    comp.connect(ctx.destination);

    musicBus = ctx.createGain();
    musicBus.gain.value = 1;
    musicBus.connect(masterGain);

    // dotted-8th stereo-ish delay for the arp & stabs
    delay = ctx.createDelay(1.5);
    delay.delayTime.value = STEP * 3;
    const fb = ctx.createGain();
    fb.gain.value = 0.30;
    const dlp = ctx.createBiquadFilter();
    dlp.type = "lowpass";
    dlp.frequency.value = 3200;
    const wet = ctx.createGain();
    wet.gain.value = 0.22;
    delay.connect(dlp);
    dlp.connect(fb);
    fb.connect(delay);
    dlp.connect(wet);
    wet.connect(musicBus);

    noiseBuf = makeNoise();
    return ctx;
  }

  /* ---- Drums ---- */
  function kick(time) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, time);
    osc.frequency.exponentialRampToValueAtTime(48, time + 0.09);
    osc.frequency.exponentialRampToValueAtTime(40, time + 0.30);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.95, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);
    osc.connect(g);
    g.connect(musicBus);
    osc.start(time);
    osc.stop(time + 0.36);
    // soft click transient
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 1800;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.10, time);
    ng.gain.exponentialRampToValueAtTime(0.0001, time + 0.02);
    n.connect(bp);
    bp.connect(ng);
    ng.connect(musicBus);
    n.start(time);
    n.stop(time + 0.03);
  }

  function hat(time, open, vel) {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = open ? 6800 : 8200;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 10500;
    bp.Q.value = 0.7;
    const g = ctx.createGain();
    const dur = open ? 0.20 : 0.045;
    g.gain.setValueAtTime(vel, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    n.connect(hp);
    hp.connect(bp);
    bp.connect(g);
    g.connect(musicBus);
    n.start(time, Math.random() * 0.5);
    n.stop(time + dur + 0.02);
  }

  function clap(time) {
    // three quick noise bursts + tail, band-passed → soft rim/clap
    [0, 0.011, 0.022].forEach((off, i) => {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.value = 1700;
      bp.Q.value = 1.1;
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 900;
      const g = ctx.createGain();
      const t0 = time + off;
      const dur = i === 2 ? 0.16 : 0.02;
      g.gain.setValueAtTime(i === 2 ? 0.26 : 0.18, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      n.connect(bp);
      bp.connect(hp);
      hp.connect(g);
      g.connect(musicBus);
      n.start(t0, Math.random() * 0.5);
      n.stop(t0 + dur + 0.02);
    });
  }

  /* ---- Bass ---- */
  function bass(midi, time, accent, len) {
    const f = mtof(midi);
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = "sine";
    o2.type = "triangle";
    o1.frequency.setValueAtTime(f, time);
    o2.frequency.setValueAtTime(f, time);
    const o2g = ctx.createGain();
    o2g.gain.value = 0.35;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 3;
    lp.frequency.setValueAtTime(900, time);
    lp.frequency.exponentialRampToValueAtTime(180, time + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.55 * accent, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + len);
    o1.connect(lp);
    o2.connect(o2g);
    o2g.connect(lp);
    lp.connect(g);
    g.connect(musicBus);
    o1.start(time);
    o2.start(time);
    o1.stop(time + len + 0.05);
    o2.stop(time + len + 0.05);
  }

  /* ---- Synths ---- */
  function pluck(midi, time, vel) {
    const f = mtof(midi);
    const o = ctx.createOscillator();
    o.type = "sawtooth";
    const o2 = ctx.createOscillator();
    o2.type = "triangle";
    o2.frequency.value = f;
    o.frequency.value = f;
    const o2g = ctx.createGain();
    o2g.gain.value = 0.6;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 2;
    lp.frequency.setValueAtTime(5200, time);
    lp.frequency.exponentialRampToValueAtTime(900, time + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.11 * vel, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.30);
    o.connect(lp);
    o2.connect(o2g);
    o2g.connect(lp);
    lp.connect(g);
    g.connect(musicBus);
    g.connect(delay);
    o.start(time);
    o2.start(time);
    o.stop(time + 0.34);
    o2.stop(time + 0.34);
  }

  function stab(midis, time, len) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(2600, time);
    lp.frequency.exponentialRampToValueAtTime(700, time + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.075, time + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, time + len);
    lp.connect(g);
    g.connect(musicBus);
    g.connect(delay);
    midis.forEach((m, i) => {
      [-6, 6].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = i === 0 ? "triangle" : "sawtooth";
        o.frequency.value = mtof(m);
        o.detune.value = det;
        const og = ctx.createGain();
        og.gain.value = i === 0 ? 0.5 : 0.22;
        o.connect(og);
        og.connect(lp);
        o.start(time);
        o.stop(time + len + 0.05);
      });
    });
  }

  /* ---- Sequencer (16th grid) ---- */
  function scheduleStep(idx, time) {
    const bar = Math.floor(idx / STEPS_PER_BAR) % PROG.length;
    const s = idx % STEPS_PER_BAR;
    const ch = PROG[bar];
    const swing = s % 2 === 1 ? STEP * 0.08 : 0; // light swing on off 16ths
    const t = time + swing;

    if (s % 4 === 0) kick(time);

    // hats: closed on every 16th with accents, open on the off-beat 8ths (2, 6, 10, 14)
    if (STAB_STEPS.includes(s)) hat(t, true, 0.075);
    else hat(t, false, s % 2 === 0 ? 0.05 : 0.028);

    if (s === 4 || s === 12) clap(time);

    for (const [bs, deg, acc] of BASS_PATTERN) {
      if (bs === s) {
        // sidechain feel: notes that land on the kick start slightly softer
        bass(ch.bass[deg], t, acc, STEP * (s === 0 ? 2.6 : 1.8));
      }
    }

    if (STAB_STEPS.includes(s)) stab(ch.stab, t, STEP * 1.6);

    for (const [as, ai] of ARP_PATTERN) {
      if (as === s) pluck(ch.arp[ai], t, s % 4 === 0 ? 0.8 : 1.0);
    }
  }

  function scheduler() {
    if (!ctx || !isPlaying) return;
    while (nextTime < ctx.currentTime + 0.16) {
      scheduleStep(stepIdx, nextTime);
      nextTime += STEP;
      stepIdx = (stepIdx + 1) % (PROG.length * STEPS_PER_BAR);
    }
  }

  function start() {
    const c = ensureContext();
    if (!c) return false;
    if (c.state !== "running") {
      try {
        const p = c.resume();
        if (p && p.catch) p.catch(() => {});
      } catch {}
    }
    if (isPlaying) return true;
    isPlaying = true;
    stepIdx = 0;
    nextTime = c.currentTime + 0.05;
    masterGain.gain.cancelScheduledValues(c.currentTime);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), c.currentTime);
    masterGain.gain.linearRampToValueAtTime(TARGET_GAIN, c.currentTime + 0.45);
    scheduler();
    timerId = setInterval(scheduler, 40);
    return true;
  }

  function stop() {
    if (!isPlaying) return false;
    isPlaying = false;
    if (timerId) {
      clearInterval(timerId);
      timerId = null;
    }
    if (ctx && masterGain) {
      const now = ctx.currentTime;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), now);
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
    }
    return false;
  }

  function toggle() {
    return isPlaying ? stop() : start();
  }

  window.__v86Audio = {
    start,
    stop,
    toggle,
    isPlaying: () => isPlaying,
    bpm: BPM,
    state: () => (ctx ? ctx.state : "none")
  };
})();

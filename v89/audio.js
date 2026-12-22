/* ==========================================================================
   D0 "$1 用 D0 一个月" — v86u Nocturnal Velvet Ambient Groove Engine
   Pure Web Audio API procedural composition, 96 BPM luxury product-film vibe:
   - 16-bar evolving harmonic journey (F#m9 / Dmaj9 / Bm9 / C#m11 / Emaj9 / Aadd9)
   - Warm deep sub-bass pulse with gentle breathing envelope
   - Lush stereo-filtered electric piano (Rhodes-style) + velvet analog pad
   - Delicate crisp micro-percussion (soft muted pulse kick, brushed shaker/rim)
   - High-register glass shimmer chimes through warm stereo ping-pong delay
   - Warm low-pass mastering (9.2 kHz silk roll-off) + smooth fade-in/out
   ========================================================================== */
(() => {
  "use strict";

  const BPM = 96;
  const STEP = 60 / BPM / 4; // 16th note ≈ 0.15625s
  const STEPS_PER_BAR = 16;
  const TARGET_GAIN = 0.64;

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // 16-bar evolving harmonic progression in F# minor / A major (lush extended voicings)
  const PROG = [
    // Phrase A (bars 1–4): nocturnal opening
    { root: 42, bass: [42, 42, 45, 49], pad: [54, 61, 64, 68], ep: [61, 64, 68, 73], chime: [80, 85, 88, 92] }, // F#m9
    { root: 38, bass: [38, 38, 42, 45], pad: [50, 57, 61, 66], ep: [57, 61, 64, 69], chime: [78, 81, 85, 88] }, // Dmaj9
    { root: 35, bass: [35, 35, 38, 42], pad: [47, 54, 57, 61], ep: [57, 61, 64, 66], chime: [76, 81, 83, 88] }, // Bm9
    { root: 37, bass: [37, 37, 40, 44], pad: [49, 56, 59, 63], ep: [56, 59, 64, 68], chime: [75, 80, 83, 88] }, // C#m11
    // Phrase B (bars 5–8): luminous lift
    { root: 42, bass: [42, 45, 49, 47], pad: [54, 61, 64, 68], ep: [61, 64, 68, 71], chime: [81, 85, 88, 93] }, // F#m9
    { root: 40, bass: [40, 40, 44, 47], pad: [52, 59, 63, 66], ep: [59, 63, 66, 71], chime: [78, 83, 87, 90] }, // Emaj9
    { root: 38, bass: [38, 42, 45, 49], pad: [50, 57, 61, 66], ep: [61, 64, 66, 69], chime: [81, 85, 88, 90] }, // Dmaj9
    { root: 37, bass: [37, 37, 42, 44], pad: [49, 54, 59, 64], ep: [56, 61, 64, 68], chime: [76, 80, 85, 88] }, // C#7sus4
    // Phrase C (bars 9–12): expansive horizon
    { root: 38, bass: [38, 38, 45, 42], pad: [50, 57, 61, 64], ep: [57, 61, 66, 69], chime: [78, 81, 85, 90] }, // Dmaj9
    { root: 37, bass: [37, 40, 44, 47], pad: [49, 56, 59, 63], ep: [56, 59, 63, 68], chime: [75, 80, 83, 87] }, // C#m9
    { root: 35, bass: [35, 38, 42, 45], pad: [47, 54, 57, 61], ep: [57, 61, 64, 69], chime: [76, 81, 85, 88] }, // Bm9
    { root: 33, bass: [33, 33, 40, 44], pad: [45, 52, 57, 61], ep: [56, 59, 61, 64], chime: [73, 76, 80, 85] }, // Aadd9
    // Phrase D (bars 13–16): warm turnaround
    { root: 35, bass: [35, 38, 42, 47], pad: [47, 54, 57, 61], ep: [57, 61, 66, 69], chime: [78, 81, 85, 88] }, // Bm9
    { root: 37, bass: [37, 40, 44, 49], pad: [49, 56, 59, 64], ep: [56, 59, 64, 68], chime: [76, 80, 83, 88] }, // C#m11
    { root: 38, bass: [38, 42, 45, 49], pad: [50, 57, 61, 66], ep: [61, 64, 66, 73], chime: [81, 85, 88, 92] }, // Dmaj9
    { root: 37, bass: [37, 37, 40, 42], pad: [49, 56, 59, 63], ep: [56, 59, 63, 66], chime: [75, 78, 83, 88] }  // C#m9
  ];

  // Warm sub-bass pulse placements: [step, degreeIdx, accent, lenSteps]
  const BASS_PATTERN = [
    [0, 0, 1.0, 5.2],
    [6, 1, 0.72, 3.0],
    [10, 2, 0.82, 3.2],
    [14, 3, 0.68, 2.2]
  ];

  // Delicate electric-piano arpeggiated / voiced touches within each bar
  const EP_STEPS = [
    [0, 0.85, 6.5],
    [7, 0.55, 3.5],
    [11, 0.62, 4.0]
  ];

  let ctx = null;
  let masterGain = null;
  let musicBus = null;
  let delayL = null;
  let delayR = null;
  let noiseBuf = null;
  let analyser = null;
  let bins = null;
  let isPlaying = false;
  let timerId = null;
  let nextTime = 0;
  let stepIdx = 0;

  function makeNoise() {
    const len = Math.floor(ctx.sampleRate * 1.2);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      // soft pink-tinted noise so micro-percussion feels silky, never harsh
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      d[i] = (b0 + b1 + b2 + white * 0.18) * 1.6;
    }
    return buf;
  }

  function makePanner(pan) {
    if (typeof ctx.createStereoPanner === "function") {
      const p = ctx.createStereoPanner();
      p.pan.value = pan;
      return p;
    }
    const g = ctx.createGain();
    g.gain.value = 1;
    return g;
  }

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

    // Warm silk mastering low-pass (removes any digital brittleness)
    const warmth = ctx.createBiquadFilter();
    warmth.type = "lowpass";
    warmth.frequency.value = 9200;
    warmth.Q.value = 0.55;

    // Gentle low-shelf richness
    const lowShelf = ctx.createBiquadFilter();
    lowShelf.type = "lowshelf";
    lowShelf.frequency.value = 120;
    lowShelf.gain.value = 2.2;

    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -17;
    comp.knee.value = 20;
    comp.ratio.value = 3.2;
    comp.attack.value = 0.012;
    comp.release.value = 0.24;

    masterGain.connect(lowShelf);
    lowShelf.connect(warmth);
    warmth.connect(comp);
    comp.connect(ctx.destination);
    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.72;
    comp.connect(analyser);

    musicBus = ctx.createGain();
    musicBus.gain.value = 1.0;
    musicBus.connect(masterGain);

    // Stereo ping-pong warm tape delay (dotted-8th L, quarter R)
    delayL = ctx.createDelay(2.0);
    delayR = ctx.createDelay(2.0);
    delayL.delayTime.value = STEP * 3;
    delayR.delayTime.value = STEP * 4;

    const lpL = ctx.createBiquadFilter();
    lpL.type = "lowpass";
    lpL.frequency.value = 2400;
    const lpR = ctx.createBiquadFilter();
    lpR.type = "lowpass";
    lpR.frequency.value = 2100;

    const fbL = ctx.createGain();
    fbL.gain.value = 0.34;
    const fbR = ctx.createGain();
    fbR.gain.value = 0.32;

    const panL = makePanner(-0.55);
    const panR = makePanner(0.55);
    const wetL = ctx.createGain();
    wetL.gain.value = 0.26;
    const wetR = ctx.createGain();
    wetR.gain.value = 0.24;

    delayL.connect(lpL);
    lpL.connect(fbL);
    fbL.connect(delayR);
    lpL.connect(panL);
    panL.connect(wetL);
    wetL.connect(musicBus);

    delayR.connect(lpR);
    lpR.connect(fbR);
    fbR.connect(delayL);
    lpR.connect(panR);
    panR.connect(wetR);
    wetR.connect(musicBus);

    noiseBuf = makeNoise();
    return ctx;
  }

  /* ---- Soft Muted Velvet Pulse Kick ---- */
  function softKick(time, vel) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(108, time);
    osc.frequency.exponentialRampToValueAtTime(44, time + 0.085);
    osc.frequency.exponentialRampToValueAtTime(36, time + 0.34);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.62 * vel, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.36);
    osc.connect(g);
    g.connect(musicBus);
    osc.start(time);
    osc.stop(time + 0.38);
  }

  /* ---- Delicate Brushed Micro-Percussion (Shaker / Rim) ---- */
  function microTick(time, vel, panVal, open) {
    const n = ctx.createBufferSource();
    n.buffer = noiseBuf;
    const hp = ctx.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = open ? 5200 : 6800;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 10200;
    const g = ctx.createGain();
    const dur = open ? 0.14 : 0.036;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vel, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    const p = makePanner(panVal);
    n.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(p);
    p.connect(musicBus);
    n.start(time, Math.random() * 0.5);
    n.stop(time + dur + 0.02);
  }

  function softRim(time, vel) {
    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(520, time);
    osc.frequency.exponentialRampToValueAtTime(240, time + 0.035);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.095 * vel, time + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.06);
    const p = makePanner(0.18);
    osc.connect(g);
    g.connect(p);
    p.connect(musicBus);
    p.connect(delayL);
    osc.start(time);
    osc.stop(time + 0.075);
  }

  /* ---- Warm Deep Sub-Bass Pulse ---- */
  function subBass(midi, time, accent, len) {
    const f = mtof(midi);
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = "sine";
    o2.type = "triangle";
    o1.frequency.setValueAtTime(f, time);
    o2.frequency.setValueAtTime(f * 2, time);
    const o2g = ctx.createGain();
    o2g.gain.value = 0.14;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 1.2;
    lp.frequency.setValueAtTime(420, time);
    lp.frequency.exponentialRampToValueAtTime(140, time + len);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.46 * accent, time + 0.024);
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

  /* ---- Lush Stereo-Filtered Velvet Pad (1 bar swell) ---- */
  function velvetPad(midis, time, barDur) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 0.9;
    lp.frequency.setValueAtTime(620, time);
    lp.frequency.linearRampToValueAtTime(1380, time + barDur * 0.55);
    lp.frequency.linearRampToValueAtTime(760, time + barDur * 1.05);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.068, time + barDur * 0.28);
    g.gain.setValueAtTime(0.062, time + barDur * 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, time + barDur * 1.12);

    lp.connect(g);
    g.connect(musicBus);

    midis.forEach((m, idx) => {
      const f = mtof(m);
      const pan = makePanner((idx / Math.max(1, midis.length - 1) - 0.5) * 0.9);
      [-5, 5].forEach((det) => {
        const o = ctx.createOscillator();
        o.type = idx === 0 ? "triangle" : "sawtooth";
        o.frequency.value = f;
        o.detune.value = det;
        const og = ctx.createGain();
        og.gain.value = idx === 0 ? 0.32 : 0.14;
        o.connect(og);
        og.connect(pan);
        pan.connect(lp);
        o.start(time);
        o.stop(time + barDur * 1.16);
      });
    });
  }

  /* ---- Warm Rhodes-Style Electric Piano Chord ---- */
  function electricPiano(midis, time, vel, len) {
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.Q.value = 0.8;
    lp.frequency.setValueAtTime(2400, time);
    lp.frequency.exponentialRampToValueAtTime(880, time + len);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.072 * vel, time + 0.018);
    g.gain.exponentialRampToValueAtTime(0.0001, time + len);

    lp.connect(g);
    g.connect(musicBus);
    g.connect(delayL);

    midis.forEach((m, idx) => {
      const f = mtof(m);
      const pan = makePanner(((idx % 2 === 0 ? -1 : 1) * 0.36));
      const t0 = time + idx * 0.016; // subtle human chord roll
      // Fundamental sine + gentle bell tine overtone
      const car = ctx.createOscillator();
      car.type = "sine";
      car.frequency.value = f;
      const tine = ctx.createOscillator();
      tine.type = "sine";
      tine.frequency.value = f * 3.0;
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.14, t0);
      tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      car.connect(pan);
      tine.connect(tg);
      tg.connect(pan);
      pan.connect(lp);
      car.start(t0);
      tine.start(t0);
      car.stop(t0 + len + 0.06);
      tine.stop(t0 + 0.22);
    });
  }

  /* ---- High-Register Glass Shimmer Accent ---- */
  function glassShimmer(midi, time, vel, panVal) {
    const f = mtof(midi);
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.type = "sine";
    o2.type = "sine";
    o1.frequency.value = f;
    o2.frequency.value = f * 2.002;
    const o2g = ctx.createGain();
    o2g.gain.value = 0.16;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.042 * vel, time + 0.022);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 1.35);
    const pan = makePanner(panVal);
    o1.connect(g);
    o2.connect(o2g);
    o2g.connect(g);
    g.connect(pan);
    pan.connect(musicBus);
    pan.connect(panVal < 0 ? delayL : delayR);
    o1.start(time);
    o2.start(time);
    o1.stop(time + 1.42);
    o2.stop(time + 1.42);
  }

  /* ---- Sequencer (16-bar evolving groove) ---- */
  function scheduleStep(idx, time) {
    const bar = Math.floor(idx / STEPS_PER_BAR) % PROG.length;
    const s = idx % STEPS_PER_BAR;
    const ch = PROG[bar];
    const barDur = STEP * STEPS_PER_BAR;
    const swing = s % 2 === 1 ? STEP * 0.06 : 0;
    const t = time + swing;

    // 1. Velvet pad swells on every bar downbeat
    if (s === 0) velvetPad(ch.pad, time, barDur);

    // 2. Soft muted pulse kick (organic downtempo heartbeat, not heavy club)
    if (s === 0) softKick(time, 0.92);
    else if (s === 6 && bar % 2 === 1) softKick(t, 0.56);
    else if (s === 10) softKick(time, 0.72);

    // 3. Delicate brushed micro-percussion
    if (s === 4 || s === 12) softRim(time, s === 12 ? 0.85 : 0.65);
    if (s % 2 === 0) microTick(t, s === 2 || s === 10 ? 0.036 : 0.022, s % 4 === 0 ? -0.28 : 0.28, s === 14 && bar % 2 === 1);
    else if (s === 7 || s === 15) microTick(t, 0.016, 0.35, false);

    // 4. Warm deep sub-bass pulse
    for (const [bs, deg, acc, len] of BASS_PATTERN) {
      if (bs === s) subBass(ch.bass[deg], t, acc, STEP * len);
    }

    // 5. Lush electric piano voicings
    for (const [es, vel, len] of EP_STEPS) {
      if (es === s) electricPiano(ch.ep, t, vel, STEP * len);
    }

    // 6. Sparse high-register glass shimmer accents (evolving across the 16 bars)
    if (s === 3 && bar % 2 === 0) glassShimmer(ch.chime[bar % 4], t, 0.78, -0.45);
    if (s === 9 && (bar % 4 === 1 || bar % 4 === 3)) glassShimmer(ch.chime[(bar + 2) % 4], t, 0.68, 0.48);
    if (s === 13 && bar % 4 === 2) glassShimmer(ch.chime[3], t, 0.60, -0.25);
  }

  function scheduler() {
    if (!ctx || !isPlaying) return;
    while (nextTime < ctx.currentTime + 0.18) {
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
    nextTime = c.currentTime + 0.06;
    masterGain.gain.cancelScheduledValues(c.currentTime);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), c.currentTime);
    masterGain.gain.linearRampToValueAtTime(TARGET_GAIN, c.currentTime + 0.85);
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
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
    }
    return false;
  }

  // background tabs throttle the scheduler, which would make the music stutter: hold it until the tab is back
  document.addEventListener("visibilitychange", () => {
    if (!ctx || !isPlaying) return;
    (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  });

  function toggle() {
    return isPlaying ? stop() : start();
  }

  window.__v86Audio = {
    start,
    stop,
    toggle,
    isPlaying: () => isPlaying,
    // four bands, 0 to 1, for the bars in the top bar
    levels: () => {
      if (!analyser || !isPlaying) return [0, 0, 0, 0];
      bins = bins || new Uint8Array(analyser.frequencyBinCount);
      analyser.getByteFrequencyData(bins);
      return [[0, 1], [2, 3], [4, 7], [8, 16]].map(([a, b], i) => {
        let m = 0;
        for (let k = a; k <= b; k++) m = Math.max(m, bins[k]);
        return Math.min(1, (m / 255) * [0.9, 0.95, 1.05, 1.3][i]);
      });
    },
    bpm: BPM,
    state: () => (ctx ? ctx.state : "none")
  };
})();

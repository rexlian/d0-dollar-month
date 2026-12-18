/* ==========================================================================
   D0 "$1 用 D0 一个月" — v86d Upbeat Chill-Electronic Ambient Music Engine
   Pure Web Audio API procedural loop (~110 BPM, bright Fmaj9 - G6 - Em7 - Am9
   progression with warm Rhodes electric piano pads, gentle marimba/kalimba
   arpeggio plucks, soft brushed pulse, and lush stereo feedback delay).
   Smooth 300ms fade-in / fade-out, respects browser autoplay policy.
   ========================================================================== */
(() => {
  "use strict";

  const BPM = 110;
  const STEP_SEC = 60 / BPM / 2; // 8th-note grid (~0.2727s)
  const TARGET_GAIN = 0.20;

  // Bright, uplifting 4-bar maj9 progression in C major / A minor pentatonic
  // Frequencies in Hz
  const CHORDS = [
    [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj9 (F3 A3 C4 E4 G4)
    [196.00, 246.94, 293.66, 329.63, 440.00], // G6/9  (G3 B3 D4 E4 A4)
    [164.81, 196.00, 246.94, 293.66, 392.00], // Em7   (E3 G3 B3 D4 G4)
    [220.00, 261.63, 329.63, 392.00, 493.88]  // Am9   (A3 C4 E4 G4 B4)
  ];

  // Playful, light marimba/kalimba melody pattern (indices into chord + octave)
  const ARP_PATTERN = [
    [2, 1], [4, 1], [-1, 0], [3, 1],
    [1, 1], [4, 1], [2, 2], [-1, 0]
  ];

  let ctx = null;
  let masterGain = null;
  let delayNode = null;
  let delayFeedback = null;
  let delayFilter = null;
  let isPlaying = false;
  let timerId = null;
  let nextNoteTime = 0;
  let stepIdx = 0;

  function ensureContext() {
    if (ctx) return ctx;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();

    masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);
    masterGain.connect(ctx.destination);

    // Subtle warm tape-style echo for breezy spatial shimmer
    delayNode = ctx.createDelay(1.0);
    delayNode.delayTime.value = STEP_SEC * 1.5; // dotted 8th
    delayFeedback = ctx.createGain();
    delayFeedback.gain.value = 0.28;
    delayFilter = ctx.createBiquadFilter();
    delayFilter.type = "lowpass";
    delayFilter.frequency.value = 2400;

    delayNode.connect(delayFilter);
    delayFilter.connect(delayFeedback);
    delayFeedback.connect(delayNode);
    delayFilter.connect(masterGain);

    return ctx;
  }

  function playRhodesChord(freqs, time, dur) {
    if (!ctx || !masterGain) return;
    const bus = ctx.createGain();
    const lpf = ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(1650, time);
    lpf.frequency.exponentialRampToValueAtTime(880, time + dur);

    bus.gain.setValueAtTime(0.0001, time);
    bus.gain.linearRampToValueAtTime(0.11, time + 0.045);
    bus.gain.exponentialRampToValueAtTime(0.032, time + dur * 0.7);
    bus.gain.exponentialRampToValueAtTime(0.0001, time + dur + 0.08);

    bus.connect(lpf);
    lpf.connect(masterGain);
    lpf.connect(delayNode);

    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i === 0 ? "triangle" : "sine";
      osc.frequency.setValueAtTime(f, time);
      // Subtle Rhodes tine detune
      osc.detune.setValueAtTime((i - 2) * 2.2, time);
      const voiceGain = ctx.createGain();
      voiceGain.gain.value = i === 0 ? 0.30 : 0.18;
      osc.connect(voiceGain);
      voiceGain.connect(bus);
      osc.start(time);
      osc.stop(time + dur + 0.12);
    });
  }

  function playPluck(freq, time) {
    if (!ctx || !masterGain) return;
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const g = ctx.createGain();
    const lpf = ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);
    overtone.type = "sine";
    overtone.frequency.setValueAtTime(freq * 2, time);

    const ovGain = ctx.createGain();
    ovGain.gain.value = 0.18;

    lpf.type = "lowpass";
    lpf.frequency.setValueAtTime(3400, time);
    lpf.frequency.exponentialRampToValueAtTime(920, time + 0.24);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(0.16, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.34);

    osc.connect(lpf);
    overtone.connect(ovGain);
    ovGain.connect(lpf);
    lpf.connect(g);
    g.connect(masterGain);
    g.connect(delayNode);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + 0.38);
    overtone.stop(time + 0.38);
  }

  function playSoftPulse(time, isDownbeat) {
    if (!ctx || !masterGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(isDownbeat ? 115 : 88, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(isDownbeat ? 0.16 : 0.09, time + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.14);

    osc.connect(g);
    g.connect(masterGain);
    osc.start(time);
    osc.stop(time + 0.16);
  }

  function playLightShaker(time, accent) {
    if (!ctx || !masterGain) return;
    const len = Math.floor(ctx.sampleRate * 0.032);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.28));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;

    const hpf = ctx.createBiquadFilter();
    hpf.type = "highpass";
    hpf.frequency.value = 6200;

    const g = ctx.createGain();
    g.gain.value = accent ? 0.034 : 0.018;

    src.connect(hpf);
    hpf.connect(g);
    g.connect(masterGain);
    src.start(time);
  }

  function scheduleStep(idx, time) {
    const bar = Math.floor(idx / 8) % CHORDS.length;
    const beatInBar = idx % 8;
    const chord = CHORDS[bar];

    // Warm Rhodes chord on beat 0 and gentle syncopated lift on beat 5
    if (beatInBar === 0) {
      playRhodesChord(chord, time, STEP_SEC * 5.2);
    } else if (beatInBar === 5) {
      playRhodesChord(chord.slice(1), time, STEP_SEC * 2.8);
    }

    // Playful marimba/kalimba arpeggio pluck
    const arp = ARP_PATTERN[beatInBar];
    if (arp && arp[0] >= 0) {
      const baseF = chord[arp[0] % chord.length];
      playPluck(baseF * arp[1], time);
    }

    // Soft light pulse on beats 0 & 4
    if (beatInBar === 0 || beatInBar === 4) {
      playSoftPulse(time, beatInBar === 0);
    }
    // Breezy off-beat shaker on odd 8th notes
    if (beatInBar % 2 === 1) {
      playLightShaker(time, beatInBar === 3 || beatInBar === 7);
    }
  }

  function scheduler() {
    if (!ctx || !isPlaying) return;
    while (nextNoteTime < ctx.currentTime + 0.14) {
      scheduleStep(stepIdx, nextNoteTime);
      nextNoteTime += STEP_SEC;
      stepIdx = (stepIdx + 1) % (CHORDS.length * 8);
    }
  }

  function start() {
    const c = ensureContext();
    if (!c) return false;
    if (c.state === "suspended") {
      c.resume().catch(() => {});
    }
    if (isPlaying) return true;
    isPlaying = true;
    stepIdx = 0;
    nextNoteTime = c.currentTime + 0.04;
    masterGain.gain.cancelScheduledValues(c.currentTime);
    masterGain.gain.setValueAtTime(Math.max(0.0001, masterGain.gain.value), c.currentTime);
    masterGain.gain.linearRampToValueAtTime(TARGET_GAIN, c.currentTime + 0.30);
    timerId = setInterval(scheduler, 45);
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
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.30);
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
    isPlaying: () => isPlaying
  };
})();

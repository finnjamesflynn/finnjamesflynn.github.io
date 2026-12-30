// =========================================================
// src/audio.js — Warm Nostalgic Web Audio Arcade Synthesizer
// =========================================================
window.RG = window.RG || {};

RG.audio = (function () {
  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || "triangle";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), t0 + dur);
    }
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(vol || 0.12, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, freq, vol, delay) {
    const c = ensureCtx();
    if (!c) return;
    const t0 = c.currentTime + (delay || 0);
    const bufSize = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
    }
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(freq || 900, t0);
    filter.Q.setValueAtTime(1.4, t0);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.08, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(t0);
  }

  return {
    unlock() {
      ensureCtx();
    },
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    // Brass/wood fret clack — scaled by speed
    clack(intensity) {
      const k = Math.min(1, Math.max(0.15, intensity || 0.5));
      tone(420 + k * 240 + Math.random() * 60, 0.045, "triangle", 0.045 + k * 0.04, 180);
      noiseBurst(0.022, 1700 + k * 700, 0.02 + k * 0.025);
    },
    // Cute spherical penguin chirp!
    chirp(high) {
      const base = high ? 680 : 520;
      tone(base, 0.09, "sine", 0.12, base * 1.48);
      tone(base * 1.25, 0.08, "triangle", 0.07, base * 1.65, 0.055);
    },
    flap() {
      tone(320, 0.11, "sine", 0.13, 760);
      noiseBurst(0.09, 1100, 0.06, 0.02);
    },
    chipPlace() {
      tone(980, 0.05, "sine", 0.09, 1320);
    },
    chipRemove() {
      tone(620, 0.055, "sine", 0.07, 420);
    },
    pocketLand(isStar) {
      if (isStar) {
        [523, 659, 784, 1046].forEach((n, i) => tone(n, 0.2, "triangle", 0.12, n * 1.01, i * 0.06));
      } else {
        tone(340, 0.09, "triangle", 0.12, 190);
        tone(680, 0.12, "sine", 0.09, 880, 0.04);
      }
    },
    win(combo) {
      const step = Math.min(4, combo || 0);
      const root = 523.25 * Math.pow(1.06, step);
      [1, 1.25, 1.5, 2].forEach((m, i) => tone(root * m, 0.22, "triangle", 0.11, null, i * 0.055));
    },
    gnomeTrigger(idx) {
      const pent = [587.3, 659.2, 784.0, 880.0, 1046.5, 1174.7];
      const f = pent[(idx || 0) % pent.length];
      tone(f, 0.16, "sine", 0.11, f * 1.03);
      tone(f * 1.5, 0.18, "triangle", 0.07, f * 1.52, 0.05);
    },
    dragonRoar() {
      tone(145, 0.42, "sawtooth", 0.075, 72);
      noiseBurst(0.45, 380, 0.11, 0.03);
      tone(220, 0.28, "triangle", 0.05, 110, 0.08);
    },
    burn() {
      noiseBurst(0.28, 760, 0.12);
      tone(260, 0.2, "sawtooth", 0.09, 95);
    },
    stageClear() {
      const melody = [523.25, 659.25, 783.99, 659.25, 1046.5];
      const times = [0, 0.11, 0.22, 0.33, 0.46];
      melody.forEach((f, i) => {
        tone(f, i === 4 ? 0.5 : 0.18, "triangle", 0.13, null, times[i]);
        tone(f * 0.5, i === 4 ? 0.5 : 0.18, "sine", 0.08, null, times[i]);
      });
    },
    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
      const times = [0, 0.12, 0.24, 0.36, 0.56, 0.70, 0.86];
      notes.forEach((f, i) => {
        tone(f, i === 6 ? 0.75 : 0.2, "triangle", 0.13, null, times[i]);
        if (i === 3 || i === 6) tone(f * 0.75, 0.55, "sine", 0.07, null, times[i]);
      });
    },
    lose() {
      [392, 349.2, 311.1, 261.6].forEach((f, i) => tone(f, 0.28, "triangle", 0.1, f * 0.96, i * 0.16));
    },
    mapSelect() {
      tone(520, 0.08, "sine", 0.09, 780);
      tone(780, 0.11, "triangle", 0.08, 1040, 0.05);
    },
  };
})();

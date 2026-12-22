// ATTENTION ZERO 3D — Procedural Cinematic Web Audio Engine
window.AZAudio = (function () {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let rainGain = null;
  let muted = false;
  let currentZone = 0;
  let musicTimer = null;
  let stepIdx = 0;
  let unlocked = false;

  try {
    muted = localStorage.getItem("az3d_muted") === "1";
  } catch (_) {}

  function ensureContext() {
    if (ctx) {
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      return ctx;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.45;
      master.connect(ctx.destination);

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.22;
      musicGain.connect(master);

      rainGain = ctx.createGain();
      rainGain.gain.value = 0.0;
      rainGain.connect(master);

      startRainBed();
      unlocked = true;
      return ctx;
    } catch (_) {
      return null;
    }
  }

  function startRainBed() {
    if (!ctx || !rainGain) return;
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.03 * white) / 1.03;
      data[i] = last * 3.0;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1100;
    filter.Q.value = 0.5;

    src.connect(filter);
    filter.connect(rainGain);
    src.start();
  }

  function setRainLevel(level) {
    if (!rainGain || !ctx) return;
    rainGain.gain.setTargetAtTime(Math.max(0, Math.min(0.14, level)), ctx.currentTime, 0.35);
  }

  function tone(freq, dur, type, vol, slideTo, delay) {
    if (muted || !ctx) return;
    const now = ctx.currentTime + (delay || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol || 0.16, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noiseBurst(dur, freq, vol) {
    if (muted || !ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq || 1200;
    const g = ctx.createGain();
    g.gain.value = vol || 0.25;
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start();
  }

  function musicNote(freq, dur, type, vol) {
    if (muted || !ctx || !musicGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const g = ctx.createGain();
    osc.type = type || "sawtooth";
    osc.frequency.setValueAtTime(freq, now);
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol || 0.18, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(filter);
    filter.connect(g);
    g.connect(musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  const ZONE_PATTERNS = [
    // Zone 0: Cyberpunk City (neon synth pulse)
    {
      tempo: 205,
      bass: [110, 110, 130.8, 110, 98, 98, 123.5, 110],
      arp: [440, 523.3, 659.3, 523.3, 392, 493.9, 587.3, 659.3],
      rain: 0.08,
    },
    // Zone 1: Social Media Maze (tense purple arps)
    {
      tempo: 185,
      bass: [92.5, 92.5, 110, 92.5, 82.4, 82.4, 103.8, 98],
      arp: [369.9, 440, 554.4, 493.9, 329.6, 415.3, 493.9, 659.3],
      rain: 0.05,
    },
    // Zone 2: Dark Futuristic Castle (deep ominous)
    {
      tempo: 230,
      bass: [73.4, 73.4, 87.3, 73.4, 65.4, 65.4, 82.4, 73.4],
      arp: [293.7, 349.2, 440, 349.2, 261.6, 329.6, 392, 523.3],
      rain: 0.09,
    },
    // Zone 3: Glowing Focus Arena (radiant energetic)
    {
      tempo: 170,
      bass: [130.8, 130.8, 164.8, 146.8, 110, 110, 146.8, 164.8],
      arp: [523.3, 659.3, 784, 659.3, 440, 587.3, 784, 880],
      rain: 0.03,
    },
    // Zone 4: Boss Fight — INFINITE SCROLL (driving synthwave)
    {
      tempo: 140,
      bass: [82.4, 82.4, 98, 82.4, 73.4, 82.4, 110, 98],
      arp: [329.6, 493.9, 659.3, 493.9, 293.7, 440, 587.3, 784],
      rain: 0.04,
    },
  ];

  function startMusic(zoneIdx) {
    ensureContext();
    currentZone = Math.max(0, Math.min(4, zoneIdx || 0));
    const pat = ZONE_PATTERNS[currentZone];
    setRainLevel(pat.rain);
    if (musicTimer) clearInterval(musicTimer);
    stepIdx = 0;
    musicTimer = setInterval(() => {
      if (muted || !ctx || ctx.state !== "running") return;
      const p = ZONE_PATTERNS[currentZone];
      const b = p.bass[stepIdx % p.bass.length];
      const a = p.arp[stepIdx % p.arp.length];
      musicNote(b, (p.tempo / 1000) * 0.9, "sawtooth", 0.2);
      if (stepIdx % 2 === 0 || currentZone === 4) {
        musicNote(a, (p.tempo / 1000) * 0.65, "triangle", 0.11);
      }
      if (currentZone === 4 && stepIdx % 4 === 0) {
        tone(95, 0.11, "sine", 0.22, 34); // punchy kick
      }
      stepIdx++;
    }, pat.tempo);
  }

  function stopMusic() {
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
    setRainLevel(0);
  }

  function setMuted(val) {
    muted = !!val;
    try { localStorage.setItem("az3d_muted", muted ? "1" : "0"); } catch (_) {}
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.45, ctx.currentTime, 0.05);
  }

  function toggleMute() {
    ensureContext();
    setMuted(!muted);
    return muted;
  }

  return {
    unlock: ensureContext,
    startMusic,
    stopMusic,
    setMuted,
    toggleMute,
    isMuted: () => muted,
    isUnlocked: () => unlocked,
    setRainLevel,
    jump(isDouble) {
      ensureContext();
      tone(isDouble ? 340 : 210, 0.18, "triangle", 0.17, isDouble ? 690 : 470);
    },
    dash() {
      ensureContext();
      noiseBurst(0.18, 2200, 0.16);
      tone(320, 0.14, "sine", 0.12, 120);
    },
    crystal(combo) {
      ensureContext();
      const pitch = Math.min(1.7, 1 + (combo || 0) * 0.08);
      tone(587 * pitch, 0.16, "sine", 0.16, 880 * pitch);
      tone(880 * pitch, 0.22, "triangle", 0.1, 1175 * pitch, 0.045);
    },
    terminal() {
      ensureContext();
      [392, 523.3, 659.3, 784].forEach((f, i) => tone(f, 0.28, "triangle", 0.16, f * 1.01, i * 0.06));
    },
    shield() {
      ensureContext();
      tone(190, 0.36, "sawtooth", 0.1, 520);
      tone(420, 0.32, "sine", 0.13, 780, 0.04);
    },
    lightning() {
      ensureContext();
      noiseBurst(0.24, 3400, 0.22);
      tone(680, 0.18, "sawtooth", 0.12, 95);
    },
    beam() {
      ensureContext();
      tone(820, 0.42, "sawtooth", 0.15, 220);
      tone(440, 0.45, "sine", 0.18, 1240);
      noiseBurst(0.28, 2400, 0.14);
    },
    pulse() {
      ensureContext();
      tone(640, 0.11, "triangle", 0.14, 240);
      tone(980, 0.08, "sine", 0.09, 420);
    },
    charge() {
      ensureContext();
      tone(220, 0.35, "sine", 0.12, 660);
    },
    shockwave() {
      ensureContext();
      tone(110, 0.45, "sine", 0.28, 32);
      noiseBurst(0.32, 420, 0.24);
    },
    hit() {
      ensureContext();
      noiseBurst(0.2, 650, 0.28);
      tone(160, 0.24, "sawtooth", 0.22, 55);
    },
    explosion() {
      ensureContext();
      noiseBurst(0.42, 900, 0.3);
      tone(130, 0.48, "sine", 0.24, 28);
    },
    slowmo() {
      ensureContext();
      tone(220, 0.55, "sine", 0.22, 55);
    },
    portal() {
      ensureContext();
      [261.6, 392, 523.3, 784, 1046.5].forEach((f, i) => tone(f, 0.42, "sine", 0.14, f * 1.12, i * 0.055));
    },
    victory() {
      ensureContext();
      stopMusic();
      [523.3, 659.3, 784, 1046.5, 987.8, 1046.5, 1318.5].forEach((f, i) =>
        tone(f, i === 6 ? 0.9 : 0.26, "triangle", 0.19, f, i * 0.11)
      );
    },
    defeat() {
      ensureContext();
      stopMusic();
      [392, 349.2, 311.1, 220].forEach((f, i) => tone(f, 0.42, "sawtooth", 0.14, f * 0.88, i * 0.16));
    },
  };
})();

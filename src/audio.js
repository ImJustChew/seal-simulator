/**
 * Zero-asset Web Audio soundscape inspired by Untitled Goose Game's
 * reactive Debussy solo piano + charming synthesized seal barks, splashes,
 * aquarium applause, stage bell, and cozy foley!
 */
export function createSoundscape() {
  let ctx = null;
  let muted = false;
  let unlocked = false;

  const PIANO_SCALE = [
    261.63, // C4
    293.66, // D4
    329.63, // E4
    392.0, // G4
    440.0, // A4
    493.88, // B4
    523.25, // C5
    587.33, // D5
    659.25, // E5
    783.99, // G5
  ];
  let melodyIdx = 0;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    unlocked = true;
    return ctx;
  }

  function unlock() {
    ensureContext();
  }

  function setMuted(val) {
    muted = val;
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function playPianoNote(freq, gainPeak = 0.08, duration = 0.75, delay = 0) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime + delay;

    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2200, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const g2 = ac.createGain();
    g2.gain.value = 0.28;

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.02);
    osc2.stop(now + duration + 0.02);
  }

  function playGallumphNote() {
    if (muted) return;
    const step = Math.random() < 0.65 ? 1 : -1;
    melodyIdx = Math.max(0, Math.min(PIANO_SCALE.length - 1, melodyIdx + step));
    playPianoNote(PIANO_SCALE[melodyIdx], 0.048, 0.48);

    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(62, now + 0.075);
    g.gain.setValueAtTime(0.06, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  function playBark() {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const basePitch = 285 + Math.random() * 115;
    const osc = ac.createOscillator();
    const oscSub = ac.createOscillator();
    const formant = ac.createBiquadFilter();
    const gain = ac.createGain();

    osc.type = 'sawtooth';
    oscSub.type = 'triangle';

    osc.frequency.setValueAtTime(basePitch * 0.78, now);
    osc.frequency.exponentialRampToValueAtTime(basePitch * 1.38, now + 0.065);
    osc.frequency.exponentialRampToValueAtTime(basePitch * 0.9, now + 0.21);

    oscSub.frequency.setValueAtTime(basePitch * 0.39, now);
    oscSub.frequency.exponentialRampToValueAtTime(basePitch * 0.68, now + 0.065);
    oscSub.frequency.exponentialRampToValueAtTime(basePitch * 0.45, now + 0.21);

    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(920, now);
    formant.frequency.exponentialRampToValueAtTime(1450, now + 0.08);
    formant.frequency.exponentialRampToValueAtTime(750, now + 0.22);
    formant.Q.value = 3.2;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);

    osc.connect(formant);
    oscSub.connect(formant);
    formant.connect(gain);
    gain.connect(ac.destination);

    osc.start(now);
    oscSub.start(now);
    osc.stop(now + 0.25);
    oscSub.stop(now + 0.25);

    playPianoNote(PIANO_SCALE[6 + Math.floor(Math.random() * 4)], 0.05, 0.45, 0.03);
  }

  function playBellySlap() {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(215 + Math.random() * 35, now);
    osc.frequency.exponentialRampToValueAtTime(88, now + 0.085);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.1);

    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.045), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const noise = ac.createBufferSource();
    noise.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1100;
    const ng = ac.createGain();
    ng.gain.value = 0.08;
    noise.connect(bp).connect(ng).connect(ac.destination);
    noise.start(now);
  }

  function playClap() {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.06), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 1.8);
    }
    const noise = ac.createBufferSource();
    noise.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 1.4;
    const g = ac.createGain();
    g.gain.value = 0.12;
    noise.connect(bp).connect(g).connect(ac.destination);
    noise.start(now);

    playPianoNote(PIANO_SCALE[4 + Math.floor(Math.random() * 5)], 0.045, 0.35);
  }

  function playJump(isBed = false) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    const startF = isBed ? 175 : 220;
    const endF = isBed ? 560 : 410;
    osc.frequency.setValueAtTime(startF, now);
    osc.frequency.exponentialRampToValueAtTime(endF, now + (isBed ? 0.24 : 0.14));
    g.gain.setValueAtTime(isBed ? 0.13 : 0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + (isBed ? 0.28 : 0.16));
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.3);

    if (isBed) {
      playPianoNote(523.25, 0.06, 0.55, 0.0);
      playPianoNote(659.25, 0.06, 0.55, 0.06);
      playPianoNote(783.99, 0.07, 0.65, 0.12);
    }
  }

  /**
   * Sparkling beach/pool water splash!
   */
  function playSplash(big = true) {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    const dur = big ? 0.34 : 0.16;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.pow(1 - i / data.length, 1.4);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const noise = ac.createBufferSource();
    noise.buffer = buf;

    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(big ? 950 : 1200, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + dur);
    bp.Q.value = 0.85;

    const g = ac.createGain();
    g.gain.value = big ? 0.16 : 0.07;
    noise.connect(bp).connect(g).connect(ac.destination);
    noise.start(now);

    // Cute water bubble plop!
    const osc = ac.createOscillator();
    const og = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.09);
    og.gain.setValueAtTime(big ? 0.09 : 0.04, now);
    og.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(og).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  /**
   * Aquarium audience applause & happy fanfare!
   */
  function playAudienceCheer() {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;

    // Warm burst of soft staggered claps
    for (let i = 0; i < 10; i++) {
      const delay = i * 0.065 + Math.random() * 0.03;
      const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.05), ac.sampleRate);
      const data = buf.getChannelData(0);
      for (let j = 0; j < data.length; j++) {
        data[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / data.length, 2);
      }
      const src = ac.createBufferSource();
      src.buffer = buf;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400 + Math.random() * 800;
      const g = ac.createGain();
      g.gain.value = 0.065;
      src.connect(bp).connect(g).connect(ac.destination);
      src.start(now + delay);
    }

    // Joyful showtime piano chord!
    playPianoNote(523.25, 0.065, 0.7, 0.0);
    playPianoNote(659.25, 0.065, 0.7, 0.05);
    playPianoNote(783.99, 0.075, 0.85, 0.1);
    playPianoNote(1046.5, 0.065, 0.9, 0.16);
  }

  /**
   * Bright brass fish-bell ding at the Aquarium stage!
   */
  function playStageBell() {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    [1318.5, 2637, 3951].forEach((freq, idx) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.09 / (idx + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.95 / (idx + 1));
      osc.connect(g).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 1.0);
    });
  }

  function playSqueak() {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(1620, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  function playAlarmRing() {
    if (muted) return;
    for (let i = 0; i < 8; i++) {
      playPianoNote(i % 2 === 0 ? 1318.5 : 1567.98, 0.04, 0.14, i * 0.065);
    }
  }

  function playLampClick() {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(950, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.035);
    g.gain.setValueAtTime(0.1, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  function playSnore() {
    if (muted) return;
    const ac = ensureContext();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.linearRampToValueAtTime(125, now + 0.35);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.035, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  function playMischiefPlink() {
    if (muted) return;
    const idx = Math.floor(Math.random() * (PIANO_SCALE.length - 2));
    playPianoNote(PIANO_SCALE[idx], 0.055, 0.4);
    playPianoNote(PIANO_SCALE[idx + 2], 0.045, 0.4, 0.045);
  }

  function playTodoChime() {
    if (muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, i) => playPianoNote(f, 0.08, 0.85, i * 0.07));
  }

  return {
    unlock,
    setMuted,
    isMuted,
    isUnlocked: () => unlocked,
    playGallumphNote,
    playBark,
    playBellySlap,
    playClap,
    playJump,
    playSplash,
    playAudienceCheer,
    playStageBell,
    playSqueak,
    playAlarmRing,
    playLampClick,
    playSnore,
    playMischiefPlink,
    playTodoChime,
  };
}

/**
 * Cozy Studio Ghibli / Animal Crossing-inspired Multi-Voice Web Audio Soundtrack & SFX Engine!
 * - Lush 8-bar coastal jazz-folk chord progression (warm Rhodes felt piano + upright bass + lyrical celesta/flute melody)
 * - Dynamic adaptive mood: 'town' (breezy 96 BPM harbor theme), 'interior' (intimate muffled lounge felt piano),
 *   and 'ski' (upbeat 126 BPM alpine carving bounce!)
 * - Cute Seal barks, cat meows, belly slaps, flipper claps, soft natural footsteps, splashes & brass bells!
 */

export type MusicMode = 'town' | 'interior' | 'ski';

function mtof(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 8-bar sunlit harbor jazz-folk progression: Fmaj9 -> Em7 -> Dm9 -> Cmaj9 -> Fmaj9 -> E7b9/Em7 -> Dm9 -> G13
const TOWN_CHORDS: { bass: number; fifth: number; notes: number[] }[] = [
  { bass: 41, fifth: 48, notes: [57, 60, 64, 67] }, // Fmaj9 (A C E G)
  { bass: 40, fifth: 47, notes: [55, 59, 62, 67] }, // Em7   (G B D G)
  { bass: 38, fifth: 45, notes: [53, 57, 60, 64] }, // Dm9   (F A C E)
  { bass: 36, fifth: 43, notes: [52, 55, 59, 62] }, // Cmaj9 (E G B D)
  { bass: 41, fifth: 48, notes: [57, 60, 64, 69] }, // Fmaj7 (A C E A)
  { bass: 45, fifth: 52, notes: [55, 60, 64, 67] }, // Am7   (G C E G)
  { bass: 38, fifth: 45, notes: [53, 57, 60, 64] }, // Dm9   (F A C E)
  { bass: 43, fifth: 50, notes: [55, 59, 62, 65] }, // G7    (G B D F)
];

// Catchy, lyrical 64 eighth-note coastal seaside melody (0 = rest, MIDI note = play!)
const TOWN_MELODY_A: number[] = [
  // Bar 1 (Fmaj9)
  76, 0, 79, 0, 81, 0, 79, 76,
  // Bar 2 (Em7)
  74, 0, 71, 0, 76, 0, 0, 0,
  // Bar 3 (Dm9)
  72, 0, 74, 0, 76, 0, 74, 72,
  // Bar 4 (Cmaj9)
  71, 0, 67, 0, 72, 0, 0, 0,
  // Bar 5 (Fmaj7)
  76, 0, 79, 0, 81, 0, 84, 0,
  // Bar 6 (Am7)
  83, 0, 79, 0, 76, 0, 79, 0,
  // Bar 7 (Dm9)
  74, 0, 76, 0, 72, 0, 69, 0,
  // Bar 8 (G7)
  71, 0, 74, 0, 79, 0, 0, 0,
];

const TOWN_MELODY_B: number[] = [
  // Bar 1
  81, 0, 79, 76, 79, 0, 72, 0,
  // Bar 2
  74, 0, 76, 79, 74, 0, 0, 0,
  // Bar 3
  76, 0, 74, 72, 74, 0, 69, 0,
  // Bar 4
  72, 0, 76, 0, 79, 0, 0, 0,
  // Bar 5
  84, 0, 81, 0, 79, 76, 79, 0,
  // Bar 6
  76, 0, 72, 0, 74, 76, 0, 0,
  // Bar 7
  72, 0, 74, 0, 76, 0, 79, 0,
  // Bar 8
  74, 0, 71, 0, 72, 0, 0, 0,
];

// Upbeat Alpine Ski Slalom melody!
const SKI_MELODY: number[] = [
  76, 79, 84, 0, 81, 79, 76, 0,
  74, 79, 83, 0, 79, 74, 71, 0,
  72, 76, 81, 0, 79, 76, 74, 0,
  76, 79, 84, 86, 84, 0, 0, 0,
  81, 84, 88, 0, 86, 84, 81, 0,
  79, 83, 86, 0, 84, 81, 79, 0,
  77, 81, 84, 0, 81, 77, 74, 0,
  79, 83, 86, 0, 88, 0, 0, 0,
];

export class Soundscape {
  private ctx: AudioContext | null = null;
  private musicBus: GainNode | null = null;
  private musicFilter: BiquadFilterNode | null = null;
  private muted = false;
  private mode: MusicMode = 'town';
  private stepIdx = 0;
  private loopCount = 0;
  private timerId: number | null = null;

  private readonly SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99];

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      this.musicFilter = this.ctx.createBiquadFilter();
      this.musicFilter.type = 'lowpass';
      this.musicFilter.frequency.value = 2600;

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.muted ? 0.0001 : 0.72;
      this.musicFilter.connect(this.musicBus).connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  public unlock(): void {
    this.ensure();
    this.startMusic();
  }

  public setMusicMode(mode: MusicMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    if (this.ctx && this.musicFilter && this.musicBus) {
      const now = this.ctx.currentTime;
      const cutoff = mode === 'interior' ? 1150 : mode === 'ski' ? 3600 : 2500;
      const vol = this.muted ? 0.0001 : mode === 'interior' ? 0.5 : mode === 'ski' ? 0.8 : 0.72;
      this.musicFilter.frequency.setTargetAtTime(cutoff, now, 0.25);
      this.musicBus.gain.setTargetAtTime(vol, now, 0.25);
    }
  }

  public startMusic(): void {
    if (this.timerId !== null) return;
    const scheduleTick = () => {
      const bpm = this.mode === 'ski' ? 128 : this.mode === 'interior' ? 84 : 96;
      const eighthMs = (60 / bpm / 2) * 1000;
      this.playMusicStep();
      this.timerId = window.setTimeout(scheduleTick, eighthMs);
    };
    scheduleTick();
  }

  private playMusicStep(): void {
    if (this.muted) return;
    const ac = this.ctx;
    if (!ac || ac.state !== 'running' || !this.musicFilter) return;

    const step = this.stepIdx % 64;
    const bar = Math.floor(step / 8);
    const beatInBar = step % 8;
    const chord = TOWN_CHORDS[bar];

    // 1. Warm Acoustic Upright Bass on beats 1 (0) and 3 (4)
    if (beatInBar === 0 || beatInBar === 4) {
      const bassNote = beatInBar === 0 ? chord.bass : chord.fifth;
      this.playWarmVoice(mtof(bassNote), 'triangle', 0.085, 0.58, 700);
    }

    // 2. Cozy Rhodes Felt Electric Piano Chords (soft arpeggiated roll on beat 1 + gentle bossa comp on beat 3.5 / 6)
    if (beatInBar === 0) {
      chord.notes.forEach((n, i) => {
        this.playWarmVoice(mtof(n), 'sine', 0.028, 1.35, 1900, i * 0.028);
      });
    } else if (beatInBar === 5 && this.mode !== 'interior') {
      chord.notes.slice(1).forEach((n, i) => {
        this.playWarmVoice(mtof(n), 'sine', 0.018, 0.55, 1600, i * 0.018);
      });
    }

    // 3. Lyrical Seaside / Alpine Melody Voice (soft celesta + warm flute shimmer)
    const melArr = this.mode === 'ski' ? SKI_MELODY : this.loopCount % 2 === 0 ? TOWN_MELODY_A : TOWN_MELODY_B;
    const melNote = melArr[step];
    if (melNote > 0) {
      const dur = this.mode === 'ski' ? 0.28 : 0.52;
      this.playWarmVoice(mtof(melNote), 'triangle', this.mode === 'interior' ? 0.028 : 0.042, dur, 2800);
      // Delicate octave bell shimmer on strong notes
      if (beatInBar === 0 || beatInBar === 4) {
        this.playWarmVoice(mtof(melNote + 12), 'sine', 0.012, dur * 0.85, 3600);
      }
    }

    // 4. Subtle Soft Shaker / Brush Pulse during upbeat Ski Mode!
    if (this.mode === 'ski' && beatInBar % 2 === 1) {
      const now = ac.currentTime;
      const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.03), ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const hp = ac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 4800;
      const g = ac.createGain();
      g.gain.value = 0.018;
      src.connect(hp).connect(g).connect(this.musicFilter);
      src.start(now);
    }

    this.stepIdx++;
    if (this.stepIdx % 64 === 0) this.loopCount++;
  }

  private playWarmVoice(
    freq: number,
    type: OscillatorType,
    peak: number,
    dur: number,
    cutoff: number,
    delay = 0
  ): void {
    const ac = this.ctx;
    if (!ac || !this.musicFilter) return;
    const now = ac.currentTime + delay;

    const osc = ac.createOscillator();
    const flt = ac.createBiquadFilter();
    const gain = ac.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(cutoff, now);
    flt.frequency.exponentialRampToValueAtTime(Math.max(260, cutoff * 0.35), now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(flt).connect(gain).connect(this.musicFilter);
    osc.start(now);
    osc.stop(now + dur + 0.04);
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.ctx && this.musicBus) {
      this.musicBus.gain.setTargetAtTime(this.muted ? 0.0001 : 0.72, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playPiano(freq: number, gainPeak = 0.07, dur = 0.7, delay = 0): void {
    if (this.muted) return;
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime + delay;

    const osc1 = ac.createOscillator();
    const osc2 = ac.createOscillator();
    const filter = ac.createBiquadFilter();
    const gain = ac.createGain();
    const g2 = ac.createGain();

    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);
    g2.gain.value = 0.22;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2100, now);
    filter.frequency.exponentialRampToValueAtTime(460, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(filter);
    osc2.connect(g2).connect(filter);
    filter.connect(gain).connect(ac.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  /** Soft gentle seal pat/waddle footstep (never clashes with the music track!). */
  public playStep(): void {
    if (this.muted) return;
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145 + Math.random() * 25, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.045);
    g.gain.setValueAtTime(0.032, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  }

  public playBark(): void {
    if (this.muted) return;
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const base = 285 + Math.random() * 115;

    const osc = ac.createOscillator();
    const sub = ac.createOscillator();
    const bp = ac.createBiquadFilter();
    const g = ac.createGain();

    osc.type = 'sawtooth';
    sub.type = 'triangle';
    osc.frequency.setValueAtTime(base * 0.78, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.38, now + 0.065);
    osc.frequency.exponentialRampToValueAtTime(base * 0.9, now + 0.21);

    sub.frequency.setValueAtTime(base * 0.39, now);
    sub.frequency.exponentialRampToValueAtTime(base * 0.68, now + 0.065);
    sub.frequency.exponentialRampToValueAtTime(base * 0.45, now + 0.21);

    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, now);
    bp.frequency.exponentialRampToValueAtTime(1420, now + 0.08);
    bp.Q.value = 3.0;

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.15, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);

    osc.connect(bp);
    sub.connect(bp);
    bp.connect(g).connect(ac.destination);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 0.25);
    sub.stop(now + 0.25);
  }

  public playMeow(): void {
    if (this.muted) return;
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(590, now + 0.26);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.11, now + 0.025);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  public playBellySlap(): void {
    if (this.muted) return;
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(215 + Math.random() * 35, now);
    osc.frequency.exponentialRampToValueAtTime(86, now + 0.085);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playClap(): void {
    if (this.muted) return;
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * 0.055), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.8);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    const g = ac.createGain();
    g.gain.value = 0.11;
    src.connect(bp).connect(g).connect(ac.destination);
    src.start(now);
  }

  public playJump(superBounce = false): void {
    if (this.muted) return;
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(superBounce ? 180 : 220, now);
    osc.frequency.exponentialRampToValueAtTime(superBounce ? 560 : 420, now + (superBounce ? 0.22 : 0.14));
    g.gain.setValueAtTime(superBounce ? 0.12 : 0.08, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(g).connect(ac.destination);
    osc.start(now);
    osc.stop(now + 0.25);
  }

  public playSplash(big = true): void {
    if (this.muted) return;
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const dur = big ? 0.3 : 0.14;
    const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 1.4);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(950, now);
    bp.frequency.exponentialRampToValueAtTime(340, now + dur);
    const g = ac.createGain();
    g.gain.value = big ? 0.14 : 0.06;
    src.connect(bp).connect(g).connect(ac.destination);
    src.start(now);
  }

  public playBell(): void {
    if (this.muted) return;
    const ac = this.ensure();
    if (!ac) return;
    const now = ac.currentTime;
    [1318.5, 2637, 3951].forEach((freq, i) => {
      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      g.gain.setValueAtTime(0.08 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.9 / (i + 1));
      osc.connect(g).connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.95);
    });
  }

  public playChime(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.playPiano(f, 0.075, 0.85, i * 0.07));
  }

  public playPlink(): void {
    const idx = Math.floor(Math.random() * (this.SCALE.length - 2));
    this.playPiano(this.SCALE[idx], 0.05, 0.35);
    this.playPiano(this.SCALE[idx + 2], 0.045, 0.35, 0.04);
  }
}

/**
 * Zero-asset Web Audio Soundscape for Seal Mail:
 * Reactive Debussy-inspired solo piano + seal arfs, cat meows, belly slaps,
 * flipper claps, splashes, boat/train brass bells, and celebration fanfares!
 */
export class Soundscape {
  private ctx: AudioContext | null = null;
  private muted = false;
  private melodyIdx = 0;

  private readonly SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 783.99];

  private ensure(): AudioContext | null {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  public unlock(): void {
    this.ensure();
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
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
    g2.gain.value = 0.25;

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2100, now);
    filter.frequency.exponentialRampToValueAtTime(460, now + dur);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc1.connect(filter);
    osc2.connect(g2).connect(filter);
    filter.connect(gain).connect(ac.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + dur + 0.02);
    osc2.stop(now + dur + 0.02);
  }

  public playStep(): void {
    if (this.muted) return;
    const step = Math.random() < 0.65 ? 1 : -1;
    this.melodyIdx = Math.max(0, Math.min(this.SCALE.length - 1, this.melodyIdx + step));
    this.playPiano(this.SCALE[this.melodyIdx], 0.036, 0.42);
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

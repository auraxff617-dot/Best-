export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private ambientGain: GainNode | null = null;
  private rainNode: AudioBufferSourceNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private masterVolume = 0.8;
  private sfxVolume = 0.85;
  private ambientVolume = 0.45;
  private muted = false;
  private rainActive = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();

      this.sfxGain.connect(this.masterGain);
      this.ambientGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public configure(master: number, sfx: number, ambient: number, muted: boolean): void {
    this.masterVolume = master;
    this.sfxVolume = sfx;
    this.ambientVolume = ambient;
    this.muted = muted;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.sfxGain || !this.ambientGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.masterVolume, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxVolume, now, 0.04);
    this.ambientGain.gain.setTargetAtTime(this.ambientVolume * (this.rainActive ? 0.55 : 0.0), now, 0.25);
  }

  public setRain(active: boolean): void {
    if (this.rainActive === active) return;
    this.rainActive = active;
    if (!this.ctx || !this.ambientGain) return;
    if (active && !this.rainNode) {
      const bufferSize = this.ctx.sampleRate * 2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.04 * white) / 1.04;
        lastOut = data[i];
        data[i] *= 2.4;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1400;
      filter.Q.value = 0.55;
      src.connect(filter);
      filter.connect(this.ambientGain);
      src.start();
      this.rainNode = src;
      this.rainFilter = filter;
    }
    this.applyVolumes();
  }

  public playClick(): void {
    this.tone(720, 980, 0.055, 'triangle', 0.14);
  }

  public playFootstep(isGrass: boolean, isRunning: boolean): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const freq = isGrass ? 130 + Math.random() * 40 : 185 + Math.random() * 55;
    this.noiseBurst(0.045, freq * 4, isRunning ? 0.08 : 0.045);
  }

  public playJump(): void {
    this.tone(210, 520, 0.16, 'sine', 0.22);
    this.tone(310, 620, 0.12, 'triangle', 0.1);
  }

  public playSplash(): void {
    this.noiseBurst(0.28, 950, 0.24);
    this.tone(340, 120, 0.2, 'sine', 0.14);
  }

  public playPunch(combo = 1): void {
    const pitch = combo >= 3 ? 1.25 : combo === 2 ? 1.08 : 0.95;
    this.noiseBurst(0.11, 700 * pitch, 0.28);
    this.tone(260 * pitch, 65, 0.13, 'sawtooth', 0.24);
  }

  public playBonk(): void {
    this.tone(520, 150, 0.19, 'square', 0.16);
    this.tone(860, 320, 0.14, 'triangle', 0.22);
  }

  public playDodge(): void {
    this.noiseBurst(0.14, 1800, 0.14);
    this.tone(420, 180, 0.12, 'sine', 0.1);
  }

  public playDoor(open: boolean): void {
    this.tone(open ? 180 : 280, open ? 320 : 150, 0.2, 'triangle', 0.14);
    this.noiseBurst(0.08, 450, 0.09);
  }

  public playLightSwitch(): void {
    this.tone(1100, 640, 0.04, 'square', 0.11);
  }

  public playPickup(): void {
    this.tone(420, 740, 0.12, 'sine', 0.2);
    setTimeout(() => this.tone(680, 960, 0.1, 'triangle', 0.16), 60);
  }

  public playHeal(): void {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, n * 1.03, 0.14, 'sine', 0.14), idx * 55);
    });
  }

  public playRoachGiggle(): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const base = 760 + Math.random() * 240;
    for (let i = 0; i < 3; i++) {
      setTimeout(() => this.tone(base + i * 80, base + 120 + i * 50, 0.07, 'square', 0.055), i * 75);
    }
  }

  public playTrapSpring(): void {
    this.tone(160, 680, 0.28, 'sawtooth', 0.18);
    setTimeout(() => this.tone(620, 220, 0.22, 'sine', 0.18), 80);
  }

  public playElevator(): void {
    this.tone(140, 210, 0.45, 'sine', 0.12);
    setTimeout(() => this.tone(880, 880, 0.18, 'triangle', 0.16), 300);
  }

  public playPortal(): void {
    const freqs = [280, 420, 630, 840];
    freqs.forEach((f, idx) => {
      setTimeout(() => this.tone(f, f * 1.4, 0.26, 'sine', 0.12), idx * 55);
    });
  }

  public playDiscovery(): void {
    const notes = [392, 523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      setTimeout(() => this.tone(n, n, 0.22, 'triangle', 0.15), idx * 70);
    });
  }

  public playHurt(): void {
    this.tone(240, 85, 0.24, 'sawtooth', 0.22);
    this.noiseBurst(0.1, 420, 0.18);
  }

  public playBounce(): void {
    this.tone(180, 640, 0.24, 'sine', 0.25);
  }

  public playSave(): void {
    this.tone(660, 880, 0.1, 'triangle', 0.14);
    setTimeout(() => this.tone(880, 1100, 0.14, 'triangle', 0.14), 85);
  }

  private tone(
    startFreq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, startFreq), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noiseBurst(duration: number, filterFreq: number, volume: number): void {
    if (!this.ctx || !this.sfxGain || this.muted) return;
    const now = this.ctx.currentTime;
    const sampleCount = Math.max(128, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, now);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    src.start(now);
  }

  public dispose(): void {
    try {
      this.rainNode?.stop();
      this.rainFilter?.disconnect();
      this.ctx?.close();
    } catch {
      // Ignore
    }
    this.rainNode = null;
    this.ctx = null;
  }
}

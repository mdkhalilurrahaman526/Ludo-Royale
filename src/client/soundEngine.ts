export interface AudioSettings {
  sfx: boolean;
  music: boolean;
  vibration: boolean;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private musicTimer: number | null = null;
  private settings: AudioSettings = { sfx: true, music: false, vibration: true };

  setSettings(next: AudioSettings) {
    const musicChanged = next.music !== this.settings.music;
    this.settings = next;
    if (musicChanged) {
      if (next.music) this.startMusic();
      else this.stopMusic();
    }
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(freq: number, duration: number, type: OscillatorType = 'sine', gainVal = 0.08, delay = 0) {
    if (!this.settings.sfx) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  vibrate(pattern: number | number[]) {
    if (!this.settings.vibration) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  }

  playClick() {
    this.playTone(540, 0.06, 'triangle', 0.05);
  }

  playDiceRoll() {
    this.vibrate(25);
    [220, 310, 270, 390].forEach((f, i) => {
      this.playTone(f, 0.055, 'triangle', 0.06, i * 0.055);
    });
  }

  playTokenMove() {
    this.vibrate(15);
    this.playTone(440, 0.08, 'sine', 0.07);
    this.playTone(580, 0.08, 'sine', 0.05, 0.04);
  }

  playCapture() {
    this.vibrate([40, 30, 60]);
    this.playTone(520, 0.12, 'sawtooth', 0.06, 0);
    this.playTone(340, 0.18, 'sawtooth', 0.06, 0.09);
    this.playTone(680, 0.16, 'triangle', 0.07, 0.16);
  }

  playVictory() {
    this.vibrate([50, 40, 50, 40, 120]);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.35, 'triangle', 0.09, idx * 0.11);
    });
  }

  startMusic() {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    const progression = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 349.23];
    let step = 0;
    this.musicTimer = window.setInterval(() => {
      if (!this.settings.music) return;
      const ctx = this.getContext();
      if (!ctx) return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(progression[step % progression.length], now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.025, now + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.7);
      step += 1;
    }, 750);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();

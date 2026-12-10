export type MusicTheme = 'royal_lounge' | 'starlight' | 'zen_breeze';

export interface AudioSettings {
  sfx: boolean;
  music: boolean;
  vibration: boolean;
  musicTheme?: MusicTheme;
}

interface MusicBar {
  bass: number;
  chord: [number, number, number];
  melody: Array<number | null>;
}

const MUSIC_PROGRESSION: Record<MusicTheme, MusicBar[]> = {
  // Playful, upbeat & warm Royal Lounge groove (Cmaj7 -> Am7 -> Fmaj7 -> G6)
  royal_lounge: [
    {
      bass: 130.81,
      chord: [261.63, 329.63, 392.0],
      melody: [523.25, 659.25, 783.99, 659.25, 523.25, null, 659.25, 783.99],
    },
    {
      bass: 110.0,
      chord: [220.0, 261.63, 329.63],
      melody: [440.0, 523.25, 659.25, 523.25, 587.33, 523.25, 440.0, null],
    },
    {
      bass: 174.61,
      chord: [261.63, 349.23, 440.0],
      melody: [523.25, 698.46, 880.0, 698.46, 659.25, null, 523.25, 587.33],
    },
    {
      bass: 196.0,
      chord: [246.94, 293.66, 392.0],
      melody: [587.33, 659.25, 783.99, 659.25, 587.33, 493.88, 392.0, null],
    },
  ],
  // Sparkling melodic Starlight adventure theme
  starlight: [
    {
      bass: 146.83,
      chord: [293.66, 369.99, 440.0],
      melody: [587.33, 739.99, 880.0, 739.99, 659.25, 587.33, 440.0, null],
    },
    {
      bass: 123.47,
      chord: [246.94, 329.63, 440.0],
      melody: [493.88, 659.25, 739.99, 659.25, 587.33, null, 493.88, 659.25],
    },
    {
      bass: 196.0,
      chord: [293.66, 392.0, 493.88],
      melody: [587.33, 783.99, 987.77, 783.99, 739.99, null, 587.33, 659.25],
    },
    {
      bass: 164.81,
      chord: [246.94, 329.63, 392.0],
      melody: [659.25, 587.33, 493.88, 440.0, 392.0, 440.0, 493.88, null],
    },
  ],
  // Smooth uplifting Zen Breeze acoustic loop
  zen_breeze: [
    {
      bass: 130.81,
      chord: [261.63, 329.63, 392.0],
      melody: [392.0, 523.25, 587.33, 659.25, 587.33, 523.25, 392.0, null],
    },
    {
      bass: 146.83,
      chord: [293.66, 349.23, 440.0],
      melody: [440.0, 587.33, 659.25, 783.99, 659.25, 587.33, 440.0, null],
    },
    {
      bass: 164.81,
      chord: [261.63, 329.63, 493.88],
      melody: [523.25, 659.25, 783.99, 659.25, 523.25, null, 440.0, 523.25],
    },
    {
      bass: 196.0,
      chord: [246.94, 293.66, 392.0],
      melody: [493.88, 587.33, 659.25, 587.33, 440.0, 392.0, 329.63, null],
    },
  ],
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterOut: AudioNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private musicTimer: number | null = null;
  private unlockBound = false;
  private step = 0;
  private settings: AudioSettings = {
    sfx: true,
    music: true,
    vibration: true,
    musicTheme: 'royal_lounge',
  };

  setSettings(next: AudioSettings) {
    const prevTheme = this.settings.musicTheme ?? 'royal_lounge';
    const nextTheme = next.musicTheme ?? 'royal_lounge';
    const musicChanged = next.music !== this.settings.music || prevTheme !== nextTheme;
    this.settings = { ...next, musicTheme: nextTheme };
    this.bindUserUnlock();

    if (musicChanged) {
      if (next.music) {
        this.stopMusic();
        this.startMusic();
      } else {
        this.stopMusic();
      }
    } else if (next.music && this.musicTimer === null) {
      this.startMusic();
    }
  }

  private bindUserUnlock() {
    if (this.unlockBound || typeof window === 'undefined') return;
    this.unlockBound = true;
    const handleUnlock = () => {
      const ctx = this.getContext();
      if (ctx && ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            if (this.settings.music && this.musicTimer === null) {
              this.startMusic();
            }
          })
          .catch(() => {});
      }
      if (this.settings.music && this.musicTimer === null) {
        this.startMusic();
      }
    };
    window.addEventListener('pointerdown', handleUnlock, { passive: true });
    window.addEventListener('keydown', handleUnlock, { passive: true });
  }

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
        compressor.knee.setValueAtTime(18, this.ctx.currentTime);
        compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
        compressor.attack.setValueAtTime(0.01, this.ctx.currentTime);
        compressor.release.setValueAtTime(0.2, this.ctx.currentTime);

        const masterGain = this.ctx.createGain();
        masterGain.gain.setValueAtTime(1.18, this.ctx.currentTime);
        masterGain.connect(compressor);
        compressor.connect(this.ctx.destination);
        this.masterOut = masterGain;

        // Prebuild short noise buffer for tactile dice rattle & tap clicks
        const bufLen = Math.floor(this.ctx.sampleRate * 0.12);
        const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufLen; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
    }
    return this.ctx;
  }

  private withRunningSfxContext(fn: (ctx: AudioContext, out: AudioNode) => void) {
    if (!this.settings.sfx) return;
    const ctx = this.getContext();
    if (!ctx || !this.masterOut) return;
    const out = this.masterOut;

    if (ctx.state === 'running') {
      fn(ctx, out);
    } else {
      ctx
        .resume()
        .then(() => {
          if (this.settings.sfx) fn(ctx, out);
        })
        .catch(() => {});
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.12,
    delay = 0,
    attack = 0.012,
    endFreq?: number
  ) {
    this.withRunningSfxContext((ctx, out) => {
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.0005, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(out);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    });
  }

  private playNoiseBurst(duration: number, centerHz: number, gainVal: number, delay = 0) {
    this.withRunningSfxContext((ctx, out) => {
      if (!this.noiseBuffer) return;
      const now = ctx.currentTime + delay;
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(centerHz, now);
      filter.Q.setValueAtTime(2.4, now);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(gainVal, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(out);
      src.start(now);
      src.stop(now + duration + 0.02);
    });
  }

  private playFilteredMusicVoice(
    freq: number,
    duration: number,
    type: OscillatorType,
    gainVal: number,
    attack: number,
    cutoffHz = 1600
  ) {
    const ctx = this.getContext();
    if (!ctx || !this.masterOut || ctx.state !== 'running') return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoffHz, now);

    gain.gain.setValueAtTime(0.0005, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterOut);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  vibrate(pattern: number | number[]) {
    if (!this.settings.vibration) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(pattern);
    }
  }

  /** Crisp UI button tapping sound */
  playClick() {
    this.playTone(540, 0.075, 'triangle', 0.13, 0, 0.006, 760);
    this.playNoiseBurst(0.025, 2200, 0.05, 0);
  }

  /** Snappy pluck when tapping a Ludo token */
  playTokenTap() {
    this.vibrate(10);
    this.playTone(620, 0.09, 'triangle', 0.15, 0, 0.006, 920);
    this.playNoiseBurst(0.03, 2800, 0.06, 0);
  }

  /** Tactile dice cup rattle & tumble sound */
  playDiceRoll() {
    this.vibrate([16, 20, 16]);
    const knocks = [
      { f: 240, hz: 1400, t: 0 },
      { f: 340, hz: 1900, t: 0.07 },
      { f: 280, hz: 1600, t: 0.14 },
      { f: 410, hz: 2200, t: 0.21 },
      { f: 360, hz: 1700, t: 0.28 },
    ];
    for (const k of knocks) {
      this.playTone(k.f, 0.075, 'triangle', 0.11, k.t, 0.008, k.f * 0.78);
      this.playNoiseBurst(0.045, k.hz, 0.09, k.t);
    }
  }

  /** Excited golden chime for rolling a 6 */
  playDiceSix() {
    this.vibrate([18, 28, 24]);
    this.playTone(523.25, 0.24, 'triangle', 0.13, 0, 0.015);
    this.playTone(659.25, 0.28, 'triangle', 0.13, 0.08, 0.015);
    this.playTone(783.99, 0.4, 'sine', 0.14, 0.16, 0.018);
  }

  /** Gentle muted turn pass when no legal moves */
  playTurnPass() {
    this.playTone(310, 0.15, 'sine', 0.085, 0, 0.015, 240);
  }

  /** Upbeat deploy sound when token leaves yard onto start square */
  playTokenDeploy() {
    this.vibrate(16);
    this.playTone(392.0, 0.16, 'triangle', 0.13, 0, 0.01, 587.33);
    this.playTone(783.99, 0.26, 'sine', 0.13, 0.09, 0.015);
  }

  /** Playful hopping "bloop-step" each square as token moves */
  playTokenMove() {
    this.vibrate(10);
    this.playTone(340, 0.11, 'sine', 0.13, 0, 0.008, 540);
    this.playTone(680, 0.08, 'triangle', 0.055, 0.015, 0.008);
  }

  /** Joyful finish arpeggio when token reaches center home */
  playTokenHome() {
    this.vibrate([22, 35, 35]);
    this.playTone(523.25, 0.3, 'triangle', 0.14, 0, 0.018);
    this.playTone(659.25, 0.34, 'triangle', 0.14, 0.095, 0.018);
    this.playTone(783.99, 0.4, 'sine', 0.145, 0.19, 0.02);
    this.playTone(1046.5, 0.6, 'sine', 0.15, 0.29, 0.022);
  }

  /** Unmistakable token capture knock + opponent slide + reward chime */
  playCapture() {
    this.vibrate([32, 35, 48]);
    // Impact punch when landing on opponent token
    this.playTone(210, 0.16, 'triangle', 0.17, 0, 0.008, 72);
    this.playNoiseBurst(0.08, 1200, 0.14, 0);
    // Opponent sent back to yard slide
    this.playTone(660, 0.22, 'sine', 0.13, 0.08, 0.015, 220);
    // Triumphant capture bonus chime
    this.playTone(523.25, 0.25, 'triangle', 0.135, 0.24, 0.015);
    this.playTone(783.99, 0.38, 'sine', 0.15, 0.34, 0.02);
  }

  /** Grand royal victory fanfare */
  playVictory() {
    this.vibrate([35, 50, 35, 50, 90]);
    const fanfare = [523.25, 659.25, 783.99, 987.77, 1046.5];
    fanfare.forEach((n, idx) => {
      this.playTone(n, 0.85, 'triangle', 0.15, idx * 0.18, 0.028);
    });
    this.playTone(523.25, 1.3, 'sine', 0.095, 0.9, 0.045);
    this.playTone(783.99, 1.3, 'sine', 0.09, 0.9, 0.045);
    this.playTone(1046.5, 1.4, 'sine', 0.105, 0.9, 0.045);
  }

  startMusic() {
    if (this.musicTimer !== null || typeof window === 'undefined') return;
    this.step = 0;

    const tick = () => {
      if (!this.settings.music) return;
      const theme = this.settings.musicTheme ?? 'royal_lounge';
      const bars = MUSIC_PROGRESSION[theme];
      const barIndex = Math.floor(this.step / 8) % bars.length;
      const beatIndex = this.step % 8;
      const bar = bars[barIndex];

      if (beatIndex === 0 || beatIndex === 4) {
        const bassFreq = beatIndex === 0 ? bar.bass : bar.bass * 1.5;
        this.playFilteredMusicVoice(bassFreq, 1.4, 'triangle', 0.07, 0.06, 520);
      }

      if (beatIndex === 0 || beatIndex === 4) {
        const chordGain = beatIndex === 0 ? 0.032 : 0.022;
        for (const cFreq of bar.chord) {
          this.playFilteredMusicVoice(cFreq, 1.7, 'sine', chordGain, 0.12, 1100);
        }
      }

      const leadNote = bar.melody[beatIndex];
      if (leadNote !== null) {
        this.playFilteredMusicVoice(leadNote, 0.72, 'triangle', 0.062, 0.025, 2200);
        this.playFilteredMusicVoice(leadNote * 2, 0.35, 'sine', 0.016, 0.02, 2800);
      }

      this.step += 1;
    };

    tick();
    this.musicTimer = window.setInterval(tick, 480);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }
}

export const soundEngine = new SoundEngine();

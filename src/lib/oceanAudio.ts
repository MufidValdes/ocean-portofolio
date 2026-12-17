/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Procedural Web Audio Synthesizer: Sea Shanty Music, Horizon Breeze & Ocean Surf
// 100% zero-dependency procedural audio (zero external MP3/404s)

export type AudioTrackId = 'shanty' | 'breeze' | 'waves';

export interface AudioTrackMeta {
  id: AudioTrackId;
  labelId: string;
  labelEn: string;
  subtitleId: string;
  subtitleEn: string;
}

export const AUDIO_TRACKS: AudioTrackMeta[] = [
  {
    id: 'shanty',
    labelId: 'Sea Shanty',
    labelEn: 'Sea Shanty',
    subtitleId: 'Melodi petualangan bajak laut',
    subtitleEn: 'Upbeat nautical adventure jig',
  },
  {
    id: 'breeze',
    labelId: 'Horizon Breeze',
    labelEn: 'Horizon Breeze',
    subtitleId: 'Marimba pantai & pad tenang',
    subtitleEn: 'Calm coastal marimba & pad',
  },
  {
    id: 'waves',
    labelId: 'Ocean Waves',
    labelEn: 'Ocean Waves',
    subtitleId: 'Deburan ombak & angin laut',
    subtitleEn: 'Pure surf swells & sea wind',
  },
];

// MIDI helper -> frequency in Hz
function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// 16-step adventurous 6/8-feel nautical sea shanty in D Dorian (2 bars = 32 eighth steps)
const SHANTY_LEAD: (number | null)[] = [
  62, 65, 69, 69, 67, 65, // D4 F4 A4 A4 G4 F4
  64, 62, 60, 62, null, 62, // E4 D4 C4 D4 - D4
  65, 69, 72, 74, 72, 69, // F4 A4 C5 D5 C5 A4
  67, 65, 64, 62, null, null, // G4 F4 E4 D4 - -
  74, 72, 69, 72, 69, 67, // D5 C5 A4 C5 A4 G4
  65, 64, 62, 60, 62, 64, // F4 E4 D4 C4 D4 E4
  65, 67, 69, 67, 65, 64, // F4 G4 A4 G4 F4 E4
  62, null, 62, null, null, null, // D4 - D4 - - -
];

const SHANTY_BASS: (number | null)[] = [
  38, null, null, 45, null, null, // D2 - - A2
  36, null, null, 38, null, null, // C2 - - D2
  41, null, null, 48, null, null, // F2 - - C3
  43, null, null, 38, null, null, // G2 - - D2
  38, null, null, 45, null, null, // D2 - - A2
  41, null, null, 36, null, null, // F2 - - C2
  43, null, null, 45, null, null, // G2 - - A2
  38, null, null, 38, null, null, // D2 - - D2
];

// Calm coastal marimba arpeggio (32 sixteenth/eighth steps, Cmaj7 -> Fmaj7 -> Am7 -> G6)
const BREEZE_CHIMES: (number | null)[] = [
  60, 64, 67, 71, 67, 64, 72, 71,
  65, 69, 72, 76, 72, 69, 74, 72,
  57, 60, 64, 67, 64, 60, 71, 67,
  55, 59, 62, 67, 62, 59, 64, null,
];

const BREEZE_PAD_CHORDS: Record<number, number[]> = {
  0: [48, 52, 55, 59], // Cmaj7
  8: [53, 57, 60, 64], // Fmaj7
  16: [45, 48, 52, 55], // Am7
  24: [43, 47, 50, 52], // G6
};

export interface OceanAudioState {
  isPlaying: boolean;
  track: AudioTrackId;
  volume: number;
}

class OceanAudioSynthesizer {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private track: AudioTrackId = 'shanty';
  private volume = 0.65;

  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private waveGain: GainNode | null = null;
  private windGain: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private waveInterval: number | null = null;
  private schedulerInterval: number | null = null;
  private nextNoteTime = 0;
  private stepIndex = 0;

  private listeners = new Set<() => void>();
  private snapshot: OceanAudioState = {
    isPlaying: false,
    track: 'shanty',
    volume: 0.65,
  };

  private emit() {
    this.snapshot = {
      isPlaying: this.isPlaying,
      track: this.track,
      volume: this.volume,
    };
    this.listeners.forEach((fn) => fn());
  }

  public subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  public getSnapshot = (): OceanAudioState => {
    return this.snapshot;
  };

  private ensureContext() {
    if (this.ctx) return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    this.ctx = new AudioCtx();

    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
    this.masterGain.connect(this.ctx.destination);

    this.musicGain = this.ctx.createGain();
    this.musicGain.gain.setValueAtTime(0.32, this.ctx.currentTime);
    this.musicGain.connect(this.masterGain);

    this.waveGain = this.ctx.createGain();
    this.waveGain.gain.setValueAtTime(0.24, this.ctx.currentTime);
    this.waveGain.connect(this.masterGain);

    this.windGain = this.ctx.createGain();
    this.windGain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    this.windGain.connect(this.masterGain);

    this.noiseBuffer = this.createNoiseBuffer();
    this.startWindNoise();
    this.startWaveSimulation();
    this.startMusicScheduler();
  }

  private createNoiseBuffer(): AudioBuffer {
    if (!this.ctx) throw new Error('AudioContext missing');
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0.0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = data[i];
    }
    return buffer;
  }

  private startWindNoise() {
    if (!this.ctx || !this.windGain || !this.noiseBuffer) return;
    const noiseSource = this.ctx.createBufferSource();
    noiseSource.buffer = this.noiseBuffer;
    noiseSource.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(340, this.ctx.currentTime);
    filter.Q.setValueAtTime(2.2, this.ctx.currentTime);

    noiseSource.connect(filter);
    filter.connect(this.windGain);
    noiseSource.start();
  }

  private startWaveSimulation() {
    if (!this.ctx || !this.waveGain || !this.noiseBuffer) return;

    const triggerSwell = () => {
      if (!this.ctx || !this.waveGain || !this.noiseBuffer || !this.isPlaying) return;
      const now = this.ctx.currentTime;
      const waveSource = this.ctx.createBufferSource();
      waveSource.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, now);
      filter.frequency.exponentialRampToValueAtTime(480, now + 1.8);
      filter.frequency.exponentialRampToValueAtTime(120, now + 4.3);

      const swellGain = this.ctx.createGain();
      const peak = this.track === 'waves' ? 0.42 : 0.16;
      swellGain.gain.setValueAtTime(0.001, now);
      swellGain.gain.exponentialRampToValueAtTime(peak, now + 1.8);
      swellGain.gain.exponentialRampToValueAtTime(0.001, now + 4.5);

      waveSource.connect(filter);
      filter.connect(swellGain);
      swellGain.connect(this.waveGain);

      waveSource.start(now);
      waveSource.stop(now + 4.6);
    };

    triggerSwell();
    this.waveInterval = window.setInterval(triggerSwell, 4600);
  }

  private playShantyLead(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sawtooth';
    osc1.frequency.setValueAtTime(freq, time);
    osc2.frequency.setValueAtTime(freq * 1.003, time);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1950, time);
    filter.frequency.exponentialRampToValueAtTime(750, time + duration);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.16, time + 0.015);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.92);

    const sawGain = this.ctx.createGain();
    sawGain.gain.setValueAtTime(0.28, time);

    osc1.connect(filter);
    osc2.connect(sawGain);
    sawGain.connect(filter);
    filter.connect(env);
    env.connect(this.musicGain);

    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + duration);
    osc2.stop(time + duration);
  }

  private playBass(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.24, time + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(env);
    env.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + duration);
  }

  private playDeckDrum(accent: boolean, time: number) {
    if (!this.ctx || !this.musicGain) return;
    if (accent) {
      // Wooden deck stomp thump
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, time);
      osc.frequency.exponentialRampToValueAtTime(48, time + 0.12);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.26, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      osc.connect(env);
      env.connect(this.musicGain);
      osc.start(time);
      osc.stop(time + 0.15);
    } else if (this.noiseBuffer) {
      // Soft rope/brush shaker tick
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const hp = this.ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(2400, time);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.045, time);
      env.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

      src.connect(hp);
      hp.connect(env);
      env.connect(this.musicGain);
      src.start(time);
      src.stop(time + 0.07);
    }
  }

  private playMarimbaChime(freq: number, time: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);

    const overtone = this.ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, time);

    const overGain = this.ctx.createGain();
    overGain.gain.setValueAtTime(0.18, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.15, time + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    osc.connect(env);
    overtone.connect(overGain);
    overGain.connect(env);
    env.connect(this.musicGain);

    osc.start(time);
    overtone.start(time);
    osc.stop(time + duration);
    overtone.stop(time + duration);
  }

  private playWarmPadChord(notes: number[], time: number, duration: number) {
    if (!this.ctx || !this.musicGain) return;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(850, time);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, time);
    env.gain.linearRampToValueAtTime(0.09, time + 0.45);
    env.gain.exponentialRampToValueAtTime(0.0001, time + duration);

    filter.connect(env);
    env.connect(this.musicGain);

    for (const midi of notes) {
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(midiToFreq(midi), time);
      osc.connect(filter);
      osc.start(time);
      osc.stop(time + duration);
    }
  }

  private scheduleStep(step: number, time: number) {
    if (!this.isPlaying) return;

    if (this.track === 'shanty') {
      const idx = step % SHANTY_LEAD.length;
      const leadMidi = SHANTY_LEAD[idx];
      if (leadMidi !== null) {
        this.playShantyLead(midiToFreq(leadMidi), time, 0.24);
      }
      const bassMidi = SHANTY_BASS[idx];
      if (bassMidi !== null) {
        this.playBass(midiToFreq(bassMidi), time, 0.42);
      }
      if (idx % 3 === 0) {
        this.playDeckDrum(idx % 6 === 0, time);
      }
    } else if (this.track === 'breeze') {
      const idx = step % BREEZE_CHIMES.length;
      const chimeMidi = BREEZE_CHIMES[idx];
      if (chimeMidi !== null) {
        this.playMarimbaChime(midiToFreq(chimeMidi), time, 0.65);
      }
      const chord = BREEZE_PAD_CHORDS[idx];
      if (chord) {
        this.playWarmPadChord(chord, time, 2.35);
      }
    }
  }

  private startMusicScheduler() {
    if (this.schedulerInterval !== null) return;
    const lookaheadMs = 60;
    const scheduleAheadTime = 0.18;

    this.schedulerInterval = window.setInterval(() => {
      if (!this.ctx || !this.isPlaying) return;
      if (this.nextNoteTime < this.ctx.currentTime) {
        this.nextNoteTime = this.ctx.currentTime + 0.04;
      }

      while (this.nextNoteTime < this.ctx.currentTime + scheduleAheadTime) {
        this.scheduleStep(this.stepIndex, this.nextNoteTime);
        const stepDuration = this.track === 'shanty' ? 0.215 : 0.295;
        this.nextNoteTime += stepDuration;
        this.stepIndex = (this.stepIndex + 1) % 96;
      }
    }, lookaheadMs);
  }

  private applyGains() {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.waveGain || !this.windGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const targetMaster = this.isPlaying ? Math.max(0.0001, this.volume * 0.55) : 0.0001;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.08);

    const musicTarget = this.track === 'waves' ? 0.0001 : 0.36;
    const waveTarget = this.track === 'waves' ? 0.45 : 0.22;
    const windTarget = this.track === 'waves' ? 0.14 : 0.07;

    this.musicGain.gain.setTargetAtTime(musicTarget, now, 0.1);
    this.waveGain.gain.setTargetAtTime(waveTarget, now, 0.1);
    this.windGain.gain.setTargetAtTime(windTarget, now, 0.1);
  }

  public toggle(force?: boolean): boolean {
    const shouldPlay = force !== undefined ? force : !this.isPlaying;
    try {
      if (shouldPlay) {
        this.ensureContext();
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        this.isPlaying = true;
        if (this.ctx) {
          this.nextNoteTime = this.ctx.currentTime + 0.05;
        }
      } else {
        this.isPlaying = false;
      }
      this.applyGains();
    } catch (err) {
      console.warn('Audio synthesizer unavailable:', err);
      this.isPlaying = false;
    }
    this.emit();
    return this.isPlaying;
  }

  public setTrack(nextTrack: AudioTrackId, autoPlay = true) {
    this.track = nextTrack;
    this.stepIndex = 0;
    if (autoPlay && !this.isPlaying) {
      this.toggle(true);
      return;
    }
    if (this.ctx) {
      this.nextNoteTime = this.ctx.currentTime + 0.05;
      this.applyGains();
    }
    this.emit();
  }

  public setVolume(nextVol: number) {
    this.volume = Math.min(1, Math.max(0, nextVol));
    if (this.ctx) {
      this.applyGains();
    }
    this.emit();
  }

  public getStatus(): boolean {
    return this.isPlaying;
  }

  public getTrack(): AudioTrackId {
    return this.track;
  }

  public getVolume(): number {
    return this.volume;
  }
}

export const oceanAudio = new OceanAudioSynthesizer();

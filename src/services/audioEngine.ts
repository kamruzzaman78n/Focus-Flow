export type SoundTrackId = 'lofi' | 'rain' | 'ocean' | 'forest' | 'fireplace';

export interface SoundTrackMeta {
  id: SoundTrackId;
  title: string;
  subtitle: string;
  character: string;
  recommendedFor: string;
}

export const SOUND_TRACKS: SoundTrackMeta[] = [
  {
    id: 'lofi',
    title: 'Lo-Fi Study Chords',
    subtitle: 'Warm Rhodes-style seventh chords with gentle tape warmth',
    character: '72 BPM harmonic progression',
    recommendedFor: 'Coding, problem sets, lecture review',
  },
  {
    id: 'rain',
    title: 'Midnight Window Rain',
    subtitle: 'Steady pink-spectrum rainfall filtered for deep concentration',
    character: 'Continuous acoustic masking',
    recommendedFor: 'Reading research papers & thesis writing',
  },
  {
    id: 'ocean',
    title: 'Calm Ocean Tide',
    subtitle: 'Slow 0.12 Hz rolling surf swell with soft shore wash',
    character: 'Rhythmic breathing cadence',
    recommendedFor: 'Stress reduction & exam revision',
  },
  {
    id: 'forest',
    title: 'Woodland Canopy Breeze',
    subtitle: 'Mid-band leaf rustle with subtle harmonic resonance',
    character: 'Natural open-air ambiance',
    recommendedFor: 'Note synthesis & journaling',
  },
  {
    id: 'fireplace',
    title: 'Hearthside Fireplace',
    subtitle: 'Low-frequency ember warmth with soft organic crackle',
    character: 'Cozy low-end grounding',
    recommendedFor: 'Late-night deep focus sprints',
  },
];

class AmbientStudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private timers: number[] = [];
  private currentTrack: SoundTrackId | null = null;
  private playing = false;
  private volume = 0.65;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    } else {
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      let b3 = 0;
      let b4 = 0;
      let b5 = 0;
      let b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  public play(track: SoundTrackId): void {
    this.stop();
    const ctx = this.ensureContext();
    if (!this.masterGain) return;

    this.currentTrack = track;
    this.playing = true;

    if (track === 'rain') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink');
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1350;

      const gain = ctx.createGain();
      gain.gain.value = 0.55;

      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start();
      this.activeNodes.push(src, filter, gain);
    } else if (track === 'ocean') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown');
      src.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;

      const waveGain = ctx.createGain();
      waveGain.gain.value = 0.35;

      const lfo = ctx.createOscillator();
      lfo.type = 'sine';
      lfo.frequency.value = 0.12;

      const lfoDepth = ctx.createGain();
      lfoDepth.gain.value = 0.25;

      lfo.connect(lfoDepth);
      lfoDepth.connect(waveGain.gain);

      src.connect(filter);
      filter.connect(waveGain);
      waveGain.connect(this.masterGain);

      src.start();
      lfo.start();
      this.activeNodes.push(src, filter, waveGain, lfo, lfoDepth);
    } else if (track === 'forest') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'pink');
      src.loop = true;

      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 780;
      bandpass.Q.value = 0.8;

      const gain = ctx.createGain();
      gain.gain.value = 0.4;

      src.connect(bandpass);
      bandpass.connect(gain);
      gain.connect(this.masterGain);
      src.start();
      this.activeNodes.push(src, bandpass, gain);

      const chimeNotes = [523.25, 659.25, 783.99, 987.77];
      const interval = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const env = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = chimeNotes[Math.floor(Math.random() * chimeNotes.length)];
        env.gain.setValueAtTime(0.0001, now);
        env.gain.exponentialRampToValueAtTime(0.035, now + 0.35);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
        osc.connect(env);
        env.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 2.5);
      }, 3600);
      this.timers.push(interval);
    } else if (track === 'fireplace') {
      const src = ctx.createBufferSource();
      src.buffer = this.createNoiseBuffer(ctx, 'brown');
      src.loop = true;

      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 320;

      const gain = ctx.createGain();
      gain.gain.value = 0.55;

      src.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(this.masterGain);
      src.start();
      this.activeNodes.push(src, lowpass, gain);

      const crackleInterval = window.setInterval(() => {
        if (!this.playing || !this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const burst = this.ctx.createOscillator();
        const burstEnv = this.ctx.createGain();
        burst.type = 'triangle';
        burst.frequency.value = 900 + Math.random() * 1400;
        burstEnv.gain.setValueAtTime(0.03, now);
        burstEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        burst.connect(burstEnv);
        burstEnv.connect(this.masterGain);
        burst.start(now);
        burst.stop(now + 0.05);
      }, 420);
      this.timers.push(crackleInterval);
    } else if (track === 'lofi') {
      // Subtle vinyl warmth bed + warm jazz-lo-fi chord progression
      const vinyl = ctx.createBufferSource();
      vinyl.buffer = this.createNoiseBuffer(ctx, 'pink');
      vinyl.loop = true;
      const vinylFilter = ctx.createBiquadFilter();
      vinylFilter.type = 'lowpass';
      vinylFilter.frequency.value = 900;
      const vinylGain = ctx.createGain();
      vinylGain.gain.value = 0.08;
      vinyl.connect(vinylFilter);
      vinylFilter.connect(vinylGain);
      vinylGain.connect(this.masterGain);
      vinyl.start();
      this.activeNodes.push(vinyl, vinylFilter, vinylGain);

      const chords = [
        [261.63, 329.63, 392.0, 493.88], // Cmaj7
        [220.0, 261.63, 329.63, 392.0],  // Am7
        [174.61, 220.0, 261.63, 349.23], // Fmaj7
        [196.0, 246.94, 293.66, 349.23], // G7
      ];
      let chordIndex = 0;

      const triggerChord = () => {
        if (!this.playing || !this.ctx || !this.masterGain) return;
        const now = this.ctx.currentTime;
        const freqs = chords[chordIndex % chords.length];
        chordIndex += 1;

        freqs.forEach((freq) => {
          if (!this.ctx || !this.masterGain) return;
          const osc = this.ctx.createOscillator();
          const filter = this.ctx.createBiquadFilter();
          const env = this.ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.value = freq;
          filter.type = 'lowpass';
          filter.frequency.value = 720;

          env.gain.setValueAtTime(0.0001, now);
          env.gain.linearRampToValueAtTime(0.055, now + 0.45);
          env.gain.exponentialRampToValueAtTime(0.001, now + 3.2);

          osc.connect(filter);
          filter.connect(env);
          env.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 3.3);
        });
      };

      triggerChord();
      const chordTimer = window.setInterval(triggerChord, 3300);
      this.timers.push(chordTimer);
    }
  }

  public stop(): void {
    this.playing = false;
    this.timers.forEach((id) => window.clearInterval(id));
    this.timers = [];
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as AudioBufferSourceNode).stop === 'function') {
          (node as AudioBufferSourceNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore already-stopped nodes
      }
    });
    this.activeNodes = [];
  }

  public setVolume(percent: number): void {
    this.volume = Math.max(0, Math.min(1, percent / 100));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }

  public playCompletionChime(): void {
    const ctx = this.ensureContext();
    if (!this.masterGain) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      if (!this.masterGain) return;
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      env.gain.setValueAtTime(0.0001, now + idx * 0.14);
      env.gain.exponentialRampToValueAtTime(0.12, now + idx * 0.14 + 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.65);
      osc.connect(env);
      env.connect(this.masterGain);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.7);
    });
  }

  public getState() {
    return {
      playing: this.playing,
      currentTrack: this.currentTrack,
      volume: Math.round(this.volume * 100),
    };
  }
}

export const ambientAudio = new AmbientStudioEngine();

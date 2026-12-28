export const MOOD_OPTIONS = [
  { id: 'chill_jolly', label: 'Chill Jolly' },
  { id: 'funk_party', label: 'Funk Party' },
  { id: 'calm_energy', label: 'Calm Energy' },
  { id: 'crazy_nye', label: 'Crazy NYE' },
];

// Note frequencies (Hz)
const N = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
};

const MOOD_CONFIGS = {
  // Warm cozy music-box / electric-piano ballad
  chill_jolly: {
    stepMs: 320, // ~94 BPM 8th notes
    chords: [
      [N.C4, N.E4, N.G4, N.B4],
      [N.A3, N.C4, N.E4, N.G4],
      [N.F3, N.A3, N.C4, N.E4],
      [N.G3, N.B3, N.D4, N.G4],
    ],
    bass: [N.C3, N.A2, N.F2, N.G2],
    melody: [N.E5, null, N.G5, null, N.A5, null, N.G5, N.E5, N.D5, null, N.C5, null, N.E5, null, N.D5, null],
  },

  // Bouncy syncopated funk groove with snappy chords + soft groove percussion
  funk_party: {
    stepMs: 135, // ~111 BPM 16th notes
    chords: [
      [N.D4, N.F4, N.A4, N.C5],
      [N.G3, N.B3, N.D4, N.F4],
      [N.C4, N.E4, N.G4, N.B4],
      [N.A3, N.C4, N.E4, N.G4],
    ],
    bassPattern: [
      N.D2, null, N.D3, null, null, N.D2, N.F2, null,
      N.G2, null, N.G2, null, null, N.F2, N.G2, null,
      N.C2, null, N.C3, null, null, N.C2, N.E2, null,
      N.A2, null, N.A2, null, N.G2, null, N.A2, null,
    ],
    melody: [
      N.A4, null, N.C5, null, null, N.D5, null, N.C5,
      null, N.B4, null, N.D5, null, null, N.B4, null,
      N.G4, null, N.C5, null, null, N.E5, null, N.D5,
      null, N.C5, null, N.A4, null, N.G4, null, null,
    ],
  },

  // Lush, floating ambient synthwave with gentle pulsing bass
  calm_energy: {
    stepMs: 260, // ~115 BPM 8th notes
    chords: [
      [N.F3, N.A3, N.C4, N.E4],
      [N.G3, N.B3, N.D4, N.G4],
      [N.E3, N.G3, N.B3, N.D4],
      [N.A3, N.C4, N.E4, N.G4],
    ],
    bass: [N.F2, N.G2, N.E2, N.A2],
    melody: [N.C5, N.E5, N.G5, null, N.E5, null, N.D5, N.C5, N.B4, N.D5, N.G5, null, N.E5, null, N.C5, null],
  },

  // High-energy 128 BPM festive NYE dance anthem
  crazy_nye: {
    stepMs: 117, // ~128 BPM 16th notes
    chords: [
      [N.E4, N.G4, N.B4, N.D5],
      [N.C4, N.E4, N.G4, N.B4],
      [N.G3, N.B3, N.D4, N.Fs4],
      [N.D4, N.Fs4, N.A4, N.C5],
    ],
    bass: [N.E2, N.C2, N.G2, N.D2],
    melody: [
      N.E5, null, N.G5, N.B5, null, N.G5, N.E5, null,
      N.C5, null, N.E5, N.G5, null, N.E5, N.C5, null,
      N.G5, null, N.Fs5, N.D5, null, N.B4, N.D5, null,
      N.Fs5, null, N.A5, N.G5, null, N.Fs5, N.D5, null,
    ],
  },
};

export class MoodSynth {
  constructor() {
    this.ctx = null;
    this.masterCompressor = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.noiseBuffer = null;

    this.isPlaying = false;
    this.currentMood = 'chill_jolly';
    this.timerId = null;
    this.step = 0;
  }

  init() {
    if (this.ctx) return;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();

    // Smooth master compressor prevents any digital clipping or speaker crackle
    this.masterCompressor = this.ctx.createDynamicsCompressor();
    this.masterCompressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
    this.masterCompressor.knee.setValueAtTime(18, this.ctx.currentTime);
    this.masterCompressor.ratio.setValueAtTime(4, this.ctx.currentTime);
    this.masterCompressor.attack.setValueAtTime(0.01, this.ctx.currentTime);
    this.masterCompressor.release.setValueAtTime(0.15, this.ctx.currentTime);
    this.masterCompressor.connect(this.ctx.destination);

    // Clean warm low-pass filter on music bus to remove harsh upper artifacts
    const musicFilter = this.ctx.createBiquadFilter();
    musicFilter.type = 'lowpass';
    musicFilter.frequency.setValueAtTime(3800, this.ctx.currentTime);
    musicFilter.connect(this.masterCompressor);

    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.setValueAtTime(0.32, this.ctx.currentTime);
    this.musicBus.connect(musicFilter);

    // Separate SFX bus so fireworks & tab pulse stay loud and clear
    this.sfxBus = this.ctx.createGain();
    this.sfxBus.gain.setValueAtTime(0.9, this.ctx.currentTime);
    this.sfxBus.connect(this.masterCompressor);

    // Pre-generate 2 seconds of smooth white noise once for fireworks
    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  async ensureRunning() {
    try {
      this.init();
      if (!this.ctx) return false;
      if (this.ctx.state === 'suspended') {
        await this.ctx.resume();
      }
      return this.ctx.state === 'running';
    } catch {
      return false;
    }
  }

  // Click-free single tone helper
  playTone({ freq, type = 'sine', start, duration, gain = 0.12, attack = 0.025, bus = this.musicBus }) {
    if (!this.ctx || !freq) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + Math.max(attack + 0.02, duration));

    osc.connect(env);
    env.connect(bus);

    osc.start(start);
    osc.stop(start + duration + 0.04);
  }

  // Soft, clean kick drum for Funk Party & Crazy NYE
  playSoftKick(start, gain = 0.24) {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(135, start);
    osc.frequency.exponentialRampToValueAtTime(48, start + 0.11);

    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);

    osc.connect(env);
    env.connect(this.musicBus);
    osc.start(start);
    osc.stop(start + 0.18);
  }

  // Soft closed hat tick for rhythmic moods
  playSoftHat(start, gain = 0.035) {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(6500, start);

    const env = this.ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);

    src.connect(filter);
    filter.connect(env);
    env.connect(this.musicBus);

    src.start(start, Math.random() * 0.5, 0.06);
  }

  tick() {
    if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime + 0.03;
    const mood = this.currentMood;
    const cfg = MOOD_CONFIGS[mood] || MOOD_CONFIGS.chill_jolly;
    const s = this.step;

    if (mood === 'chill_jolly') {
      const bar = Math.floor(s / 8) % cfg.chords.length;
      if (s % 8 === 0) {
        cfg.chords[bar].forEach((f) =>
          this.playTone({ freq: f, type: 'sine', start: now, duration: 2.3, gain: 0.065, attack: 0.08 })
        );
        this.playTone({ freq: cfg.bass[bar], type: 'sine', start: now, duration: 2.2, gain: 0.14, attack: 0.05 });
      }
      const mel = cfg.melody[s % cfg.melody.length];
      if (mel) {
        this.playTone({ freq: mel, type: 'triangle', start: now, duration: 0.55, gain: 0.065, attack: 0.015 });
      }
    } else if (mood === 'funk_party') {
      const stepInLoop = s % 32;
      const bar = Math.floor(stepInLoop / 8) % cfg.chords.length;

      // Funky kick on 0, 6, 8, 14
      if (stepInLoop % 8 === 0 || stepInLoop % 8 === 6) {
        this.playSoftKick(now, 0.24);
      }
      // Crisp light hat on every even 16th
      if (stepInLoop % 2 === 0) {
        this.playSoftHat(now, stepInLoop % 4 === 2 ? 0.045 : 0.02);
      }
      // Syncopated chord stabs
      if (stepInLoop % 8 === 2 || stepInLoop % 8 === 5) {
        cfg.chords[bar].forEach((f) =>
          this.playTone({ freq: f, type: 'triangle', start: now, duration: 0.22, gain: 0.05, attack: 0.01 })
        );
      }
      const bassNote = cfg.bassPattern[stepInLoop];
      if (bassNote) {
        this.playTone({ freq: bassNote, type: 'triangle', start: now, duration: 0.22, gain: 0.16, attack: 0.01 });
      }
      const mel = cfg.melody[stepInLoop];
      if (mel) {
        this.playTone({ freq: mel, type: 'sine', start: now, duration: 0.24, gain: 0.08, attack: 0.01 });
      }
    } else if (mood === 'calm_energy') {
      const bar = Math.floor(s / 8) % cfg.chords.length;
      if (s % 8 === 0) {
        cfg.chords[bar].forEach((f) =>
          this.playTone({ freq: f, type: 'sine', start: now, duration: 2.0, gain: 0.06, attack: 0.14 })
        );
      }
      // Gentle steady eighth-note bass pulse
      if (s % 2 === 0) {
        this.playTone({ freq: cfg.bass[bar], type: 'sine', start: now, duration: 0.36, gain: 0.14, attack: 0.02 });
      }
      const mel = cfg.melody[s % cfg.melody.length];
      if (mel) {
        this.playTone({ freq: mel, type: 'sine', start: now, duration: 0.48, gain: 0.075, attack: 0.02 });
      }
    } else if (mood === 'crazy_nye') {
      const stepInLoop = s % 32;
      const bar = Math.floor(stepInLoop / 8) % cfg.chords.length;

      // Driving four-on-the-floor festival kick
      if (stepInLoop % 4 === 0) {
        this.playSoftKick(now, 0.28);
      }
      // Off-beat energy hi-hat
      if (stepInLoop % 4 === 2) {
        this.playSoftHat(now, 0.05);
      }
      // Off-beat pumping bass
      if (stepInLoop % 4 === 2) {
        this.playTone({ freq: cfg.bass[bar], type: 'triangle', start: now, duration: 0.2, gain: 0.18, attack: 0.01 });
      }
      // Festive uplifting chord hits
      if (stepInLoop % 8 === 0 || stepInLoop % 8 === 3 || stepInLoop % 8 === 6) {
        cfg.chords[bar].forEach((f) =>
          this.playTone({ freq: f, type: 'triangle', start: now, duration: 0.28, gain: 0.055, attack: 0.012 })
        );
      }
      const mel = cfg.melody[stepInLoop];
      if (mel) {
        this.playTone({ freq: mel, type: 'triangle', start: now, duration: 0.22, gain: 0.085, attack: 0.008 });
      }
    }

    this.step += 1;
  }

  startLoop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    const cfg = MOOD_CONFIGS[this.currentMood] || MOOD_CONFIGS.chill_jolly;
    this.tick();
    this.timerId = setInterval(() => this.tick(), cfg.stepMs);
  }

  async start(moodId = this.currentMood) {
    const ready = await this.ensureRunning();
    if (!ready) return false;

    // Prevent double-restarting if already playing this exact mood
    if (this.isPlaying && this.currentMood === moodId && this.timerId) {
      return true;
    }

    this.currentMood = moodId;
    this.step = 0;
    this.isPlaying = true;

    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(this.musicBus.gain.value || 0.001, now);
    this.musicBus.gain.linearRampToValueAtTime(0.32, now + 0.12);

    this.startLoop();
    return true;
  }

  async setMood(moodId) {
    this.currentMood = moodId;
    const ready = await this.ensureRunning();
    if (!ready) return false;

    this.step = 0;
    this.isPlaying = true;

    const now = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(now);
    this.musicBus.gain.setValueAtTime(0.32, now);

    this.startLoop();
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (this.ctx && this.musicBus) {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setValueAtTime(this.musicBus.gain.value || 0.001, now);
      this.musicBus.gain.linearRampToValueAtTime(0.0001, now + 0.08);
    }
  }

  // Clearly audible heartbeat ("lub-dub") + subtle pulse chime on country switch
  async playPulse() {
    const ready = await this.ensureRunning();
    if (!ready) return;

    const now = this.ctx.currentTime + 0.01;

    const beat = (offset, startFreq, endFreq, peakGain) => {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(startFreq, now + offset);
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + offset + 0.12);

      env.gain.setValueAtTime(0.0001, now + offset);
      env.gain.linearRampToValueAtTime(peakGain, now + offset + 0.012);
      env.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);

      osc.connect(env);
      env.connect(this.sfxBus);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    };

    // Tuned to 145Hz -> 72Hz so laptop & phone speakers reproduce it clearly
    beat(0, 148, 74, 0.65);
    beat(0.15, 124, 66, 0.48);

    // Subtle glassy heartbeat pulse chime
    this.playTone({
      freq: 528,
      type: 'sine',
      start: now + 0.01,
      duration: 0.24,
      gain: 0.12,
      attack: 0.01,
      bus: this.sfxBus,
    });
  }

  // Realistic 3-stage rocket fireworks: Launch whistle -> Sky burst -> Falling shower
  async playFireworks() {
    const ready = await this.ensureRunning();
    if (!ready || !this.noiseBuffer) return;

    const base = this.ctx.currentTime + 0.02;

    const launchRocket = (delay, whistleStart, whistlePeak, burstPitch) => {
      const t0 = base + delay;
      const ascentDur = 0.56;
      const burstTime = t0 + ascentDur;

      // 1) Rocket Launch Whoosh + Rising Whistle
      const whooshSrc = this.ctx.createBufferSource();
      whooshSrc.buffer = this.noiseBuffer;
      const whooshFilter = this.ctx.createBiquadFilter();
      whooshFilter.type = 'bandpass';
      whooshFilter.Q.setValueAtTime(2.5, t0);
      whooshFilter.frequency.setValueAtTime(700, t0);
      whooshFilter.frequency.exponentialRampToValueAtTime(3200, burstTime);

      const whooshEnv = this.ctx.createGain();
      whooshEnv.gain.setValueAtTime(0.0001, t0);
      whooshEnv.gain.linearRampToValueAtTime(0.22, t0 + 0.08);
      whooshEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime);

      whooshSrc.connect(whooshFilter);
      whooshFilter.connect(whooshEnv);
      whooshEnv.connect(this.sfxBus);
      whooshSrc.start(t0, Math.random() * 0.4, ascentDur + 0.05);

      const whistle = this.ctx.createOscillator();
      const whistleEnv = this.ctx.createGain();
      whistle.type = 'sine';
      whistle.frequency.setValueAtTime(whistleStart, t0);
      whistle.frequency.exponentialRampToValueAtTime(whistlePeak, burstTime - 0.04);

      whistleEnv.gain.setValueAtTime(0.0001, t0);
      whistleEnv.gain.linearRampToValueAtTime(0.11, t0 + 0.12);
      whistleEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime);

      whistle.connect(whistleEnv);
      whistleEnv.connect(this.sfxBus);
      whistle.start(t0);
      whistle.stop(burstTime + 0.02);

      // 2) Sky Explosion / Burst (punchy mid-low boom + crisp blast)
      const boom = this.ctx.createOscillator();
      const boomEnv = this.ctx.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(burstPitch, burstTime);
      boom.frequency.exponentialRampToValueAtTime(42, burstTime + 0.34);

      boomEnv.gain.setValueAtTime(0.0001, burstTime);
      boomEnv.gain.linearRampToValueAtTime(0.75, burstTime + 0.01);
      boomEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime + 0.48);

      boom.connect(boomEnv);
      boomEnv.connect(this.sfxBus);
      boom.start(burstTime);
      boom.stop(burstTime + 0.52);

      const blastSrc = this.ctx.createBufferSource();
      blastSrc.buffer = this.noiseBuffer;
      const blastFilter = this.ctx.createBiquadFilter();
      blastFilter.type = 'lowpass';
      blastFilter.frequency.setValueAtTime(2200, burstTime);
      blastFilter.frequency.exponentialRampToValueAtTime(320, burstTime + 0.65);

      const blastEnv = this.ctx.createGain();
      blastEnv.gain.setValueAtTime(0.0001, burstTime);
      blastEnv.gain.linearRampToValueAtTime(0.55, burstTime + 0.012);
      blastEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime + 0.72);

      blastSrc.connect(blastFilter);
      blastFilter.connect(blastEnv);
      blastEnv.connect(this.sfxBus);
      blastSrc.start(burstTime, Math.random() * 0.4, 0.75);

      // 3) Falling Sparkle Shower (trailing shimmer + delicate crackling rain)
      const showerSrc = this.ctx.createBufferSource();
      showerSrc.buffer = this.noiseBuffer;
      const showerFilter = this.ctx.createBiquadFilter();
      showerFilter.type = 'highpass';
      showerFilter.frequency.setValueAtTime(3600, burstTime + 0.08);

      const showerEnv = this.ctx.createGain();
      showerEnv.gain.setValueAtTime(0.0001, burstTime + 0.08);
      showerEnv.gain.linearRampToValueAtTime(0.18, burstTime + 0.16);
      showerEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime + 1.35);

      showerSrc.connect(showerFilter);
      showerFilter.connect(showerEnv);
      showerEnv.connect(this.sfxBus);
      showerSrc.start(burstTime + 0.08, Math.random() * 0.3, 1.3);

      // Individual glittering spark pops raining down
      for (let i = 0; i < 14; i++) {
        const popTime = burstTime + 0.12 + i * 0.075 + Math.random() * 0.04;
        const popSrc = this.ctx.createBufferSource();
        popSrc.buffer = this.noiseBuffer;

        const popFilter = this.ctx.createBiquadFilter();
        popFilter.type = 'bandpass';
        popFilter.frequency.setValueAtTime(2600 + Math.random() * 3400, popTime);
        popFilter.Q.setValueAtTime(3.0, popTime);

        const popEnv = this.ctx.createGain();
        const fade = Math.max(0.04, 0.24 * (1 - i / 15));
        popEnv.gain.setValueAtTime(0.0001, popTime);
        popEnv.gain.linearRampToValueAtTime(fade, popTime + 0.004);
        popEnv.gain.exponentialRampToValueAtTime(0.0001, popTime + 0.045);

        popSrc.connect(popFilter);
        popFilter.connect(popEnv);
        popEnv.connect(this.sfxBus);
        popSrc.start(popTime, Math.random() * 0.8, 0.05);
      }
    };

    // Launch two staggered sky rockets for a full NYE finale feel
    launchRocket(0, 620, 1850, 165);
    launchRocket(0.32, 540, 1620, 145);
  }
}
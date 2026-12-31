export const MOOD_OPTIONS = [
  { id: 'chill_jolly', label: 'Chill Jolly' },
  { id: 'funk_party', label: 'Funk Party' },
  { id: 'calm_energy', label: 'Lo-Fi Rhodes' },
  { id: 'crazy_nye', label: 'Crazy NYE' },
];

const N = {
  C2: 65.41, D2: 73.42, E2: 82.41, F2: 87.31, G2: 98.0, A2: 110.0, B2: 123.47,
  C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196.0, A3: 220.0, B3: 246.94,
  C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, Fs4: 369.99, G4: 392.0, A4: 440.0, B4: 493.88,
  C5: 523.25, D5: 587.33, E5: 659.25, Fs5: 739.99, G5: 783.99, A5: 880.0, B5: 987.77,
};

// Clean headroom target so summed voices stay loud and punchy with zero speaker clipping
const MUSIC_GAIN_TARGET = 0.78;
const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_SEC = 0.14;

const MOOD_CONFIGS = {
  chill_jolly: {
    stepSec: 0.32,
    chords: [
      [N.C4, N.E4, N.G4, N.B4],
      [N.A3, N.C4, N.E4, N.G4],
      [N.F3, N.A3, N.C4, N.E4],
      [N.G3, N.B3, N.D4, N.G4],
    ],
    bass: [N.C3, N.A2, N.F2, N.G2],
    melody: [N.E5, null, N.G5, null, N.A5, null, N.G5, N.E5, N.D5, null, N.C5, null, N.E5, null, N.D5, null],
  },

  funk_party: {
    stepSec: 0.135,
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

  calm_energy: {
    stepSec: 0.285,
    rhodesChords: [
      [N.F3, N.C4, N.E4, N.A4],
      [N.E3, N.B3, N.D4, N.G4],
      [N.D3, N.A3, N.C4, N.F4],
      [N.G3, N.D4, N.F4, N.B4],
    ],
    walkingBass: [
      N.F2, null, N.A2, null, N.C3, null, N.A2, null,
      N.E2, null, N.G2, null, N.B2, null, N.G2, null,
      N.D2, null, N.F2, null, N.A2, null, N.F2, null,
      N.G2, null, N.B2, null, N.D3, null, N.B2, null,
    ],
    rhodesLead: [
      null, N.A4, null, N.G4, null, N.E4, null, null,
      null, N.G4, null, N.D4, null, N.B3, null, null,
      null, N.F4, null, N.E4, null, N.C4, null, null,
      null, N.D4, null, N.B3, null, N.G3, null, null,
    ],
  },

  crazy_nye: {
    stepSec: 0.118,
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
    this.nextNoteTime = 0;

    this.lastPulseMs = 0;
    this.lastFireworkMs = 0;
    this.visibilityBound = false;

    this.handleVisibilityChange = () => {
      if (typeof document !== 'undefined' && !document.hidden && this.isPlaying) {
        this.ensureRunning().then((ok) => {
          if (ok && this.ctx) {
            this.nextNoteTime = this.ctx.currentTime + 0.05;
          }
        });
      }
    };
  }

  init() {
    if (this.ctx && this.ctx.state !== 'closed') return true;
    try {
      const AudioCtx =
        typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
      if (!AudioCtx) return false;

      this.ctx = new AudioCtx();

      // Gentle master limiter prevents any peak clipping when music + SFX overlap
      this.masterCompressor = this.ctx.createDynamicsCompressor();
      this.masterCompressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
      this.masterCompressor.knee.setValueAtTime(18, this.ctx.currentTime);
      this.masterCompressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.masterCompressor.attack.setValueAtTime(0.005, this.ctx.currentTime);
      this.masterCompressor.release.setValueAtTime(0.2, this.ctx.currentTime);
      this.masterCompressor.connect(this.ctx.destination);

      const musicFilter = this.ctx.createBiquadFilter();
      musicFilter.type = 'lowpass';
      musicFilter.frequency.setValueAtTime(3000, this.ctx.currentTime);
      musicFilter.connect(this.masterCompressor);

      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.setValueAtTime(MUSIC_GAIN_TARGET, this.ctx.currentTime);
      this.musicBus.connect(musicFilter);

      this.sfxBus = this.ctx.createGain();
      this.sfxBus.gain.setValueAtTime(0.9, this.ctx.currentTime);
      this.sfxBus.connect(this.masterCompressor);

      const sampleRate = this.ctx.sampleRate || 44100;
      const length = Math.floor(sampleRate * 2);
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      if (!this.visibilityBound && typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this.handleVisibilityChange);
        this.visibilityBound = true;
      }

      return true;
    } catch {
      this.ctx = null;
      return false;
    }
  }

  async ensureRunning() {
    try {
      if (!this.init() || !this.ctx) return false;
      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        await this.ctx.resume();
      }
      return this.ctx.state === 'running';
    } catch {
      return false;
    }
  }

  safeDisconnect(...nodes) {
    nodes.forEach((n) => {
      try {
        n?.disconnect();
      } catch {}
    });
  }

  playTone({ freq, type = 'sine', start, duration, gain = 0.08, attack = 0.025, bus = this.musicBus }) {
    if (!this.ctx || !bus || !Number.isFinite(freq) || freq <= 0) return;
    try {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();
      const endTime = start + Math.max(attack + 0.04, duration);

      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gain, start + attack);
      env.gain.exponentialRampToValueAtTime(0.0001, endTime);

      osc.connect(env);
      env.connect(bus);

      osc.onended = () => this.safeDisconnect(osc, env);
      osc.start(start);
      osc.stop(endTime + 0.025);
    } catch {}
  }

  playSoftKick(start, gain = 0.2) {
    if (!this.ctx || !this.musicBus) return;
    try {
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(125, start);
      osc.frequency.exponentialRampToValueAtTime(52, start + 0.11);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gain, start + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);

      osc.connect(env);
      env.connect(this.musicBus);
      osc.onended = () => this.safeDisconnect(osc, env);
      osc.start(start);
      osc.stop(start + 0.19);
    } catch {}
  }

  playSoftHat(start, gain = 0.022) {
    if (!this.ctx || !this.noiseBuffer || !this.musicBus) return;
    try {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(6200, start);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(gain, start + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, start + 0.045);

      src.connect(filter);
      filter.connect(env);
      env.connect(this.musicBus);

      src.onended = () => this.safeDisconnect(src, filter, env);
      src.start(start, Math.random() * 0.4, 0.06);
    } catch {}
  }

  scheduleStep(s, time) {
    const mood = this.currentMood;
    const cfg = MOOD_CONFIGS[mood] || MOOD_CONFIGS.chill_jolly;

    if (mood === 'chill_jolly') {
      const bar = Math.floor(s / 8) % cfg.chords.length;
      if (s % 8 === 0) {
        cfg.chords[bar].forEach((f) =>
          this.playTone({ freq: f, type: 'sine', start: time, duration: 2.2, gain: 0.055, attack: 0.08 })
        );
        this.playTone({ freq: cfg.bass[bar], type: 'sine', start: time, duration: 2.1, gain: 0.15, attack: 0.05 });
      }
      const mel = cfg.melody[s % cfg.melody.length];
      if (mel) {
        this.playTone({ freq: mel, type: 'triangle', start: time, duration: 0.5, gain: 0.09, attack: 0.02 });
      }
    } else if (mood === 'funk_party') {
      const stepInLoop = s % 32;
      const bar = Math.floor(stepInLoop / 8) % cfg.chords.length;

      if (stepInLoop % 8 === 0 || stepInLoop % 8 === 6) {
        this.playSoftKick(time, 0.19);
      }
      if (stepInLoop % 2 === 0) {
        this.playSoftHat(time, stepInLoop % 4 === 2 ? 0.024 : 0.012);
      }
      if (stepInLoop % 8 === 2 || stepInLoop % 8 === 5) {
        cfg.chords[bar].forEach((f) =>
          this.playTone({ freq: f, type: 'sine', start: time, duration: 0.22, gain: 0.045, attack: 0.015 })
        );
      }
      const bassNote = cfg.bassPattern[stepInLoop];
      if (bassNote) {
        this.playTone({ freq: bassNote, type: 'sine', start: time, duration: 0.22, gain: 0.16, attack: 0.015 });
      }
      const mel = cfg.melody[stepInLoop];
      if (mel) {
        this.playTone({ freq: mel, type: 'triangle', start: time, duration: 0.24, gain: 0.085, attack: 0.015 });
      }
    } else if (mood === 'calm_energy') {
      const stepInLoop = s % 32;
      const bar = Math.floor(stepInLoop / 8) % cfg.rhodesChords.length;

      if (stepInLoop % 8 === 0) {
        cfg.rhodesChords[bar].forEach((f) =>
          this.playTone({ freq: f, type: 'sine', start: time, duration: 2.0, gain: 0.055, attack: 0.045 })
        );
      }
      const bassNote = cfg.walkingBass[stepInLoop];
      if (bassNote) {
        this.playTone({ freq: bassNote, type: 'sine', start: time, duration: 0.45, gain: 0.15, attack: 0.025 });
      }
      const leadNote = cfg.rhodesLead[stepInLoop];
      if (leadNote) {
        this.playTone({ freq: leadNote, type: 'triangle', start: time, duration: 0.48, gain: 0.085, attack: 0.022 });
      }
    } else if (mood === 'crazy_nye') {
      const stepInLoop = s % 32;
      const bar = Math.floor(stepInLoop / 8) % cfg.chords.length;

      if (stepInLoop % 4 === 0) {
        this.playSoftKick(time, 0.2);
      }
      if (stepInLoop % 4 === 2) {
        this.playSoftHat(time, 0.026);
      }
      if (stepInLoop % 4 === 2) {
        this.playTone({ freq: cfg.bass[bar], type: 'sine', start: time, duration: 0.2, gain: 0.16, attack: 0.015 });
      }
      if (stepInLoop % 8 === 0 || stepInLoop % 8 === 3 || stepInLoop % 8 === 6) {
        cfg.chords[bar].forEach((f) =>
          this.playTone({ freq: f, type: 'sine', start: time, duration: 0.26, gain: 0.048, attack: 0.015 })
        );
      }
      const mel = cfg.melody[stepInLoop];
      if (mel) {
        this.playTone({ freq: mel, type: 'triangle', start: time, duration: 0.22, gain: 0.09, attack: 0.015 });
      }
    }
  }

  scheduler() {
    if (!this.isPlaying || !this.ctx || this.ctx.state !== 'running') return;

    const cfg = MOOD_CONFIGS[this.currentMood] || MOOD_CONFIGS.chill_jolly;
    const now = this.ctx.currentTime;

    // If tab slept in background, jump smoothly to current time instead of bursting
    if (this.nextNoteTime < now - 0.1) {
      this.nextNoteTime = now + 0.04;
    }

    while (this.nextNoteTime < now + SCHEDULE_AHEAD_SEC) {
      this.scheduleStep(this.step, this.nextNoteTime);
      this.nextNoteTime += cfg.stepSec;
      this.step += 1;
    }
  }

  startLoop() {
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    if (!this.ctx) return;
    this.nextNoteTime = this.ctx.currentTime + 0.05;
    this.scheduler();
    this.timerId = setInterval(() => this.scheduler(), LOOKAHEAD_MS);
  }

  async start(moodId = this.currentMood) {
    const ready = await this.ensureRunning();
    if (!ready) return false;

    if (this.isPlaying && this.currentMood === moodId && this.timerId) {
      return true;
    }

    this.currentMood = MOOD_CONFIGS[moodId] ? moodId : 'chill_jolly';
    this.step = 0;
    this.isPlaying = true;

    try {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setValueAtTime(Math.max(0.001, this.musicBus.gain.value || 0.001), now);
      this.musicBus.gain.linearRampToValueAtTime(MUSIC_GAIN_TARGET, now + 0.12);
    } catch {}

    this.startLoop();
    return true;
  }

  async setMood(moodId) {
    this.currentMood = MOOD_CONFIGS[moodId] ? moodId : 'chill_jolly';
    const ready = await this.ensureRunning();
    if (!ready) return false;

    this.step = 0;
    this.isPlaying = true;

    try {
      const now = this.ctx.currentTime;
      this.musicBus.gain.cancelScheduledValues(now);
      this.musicBus.gain.setValueAtTime(MUSIC_GAIN_TARGET, now);
    } catch {}

    this.startLoop();
    return true;
  }

  stop() {
    this.isPlaying = false;
    if (this.timerId) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
    try {
      if (this.ctx && this.musicBus && this.ctx.state !== 'closed') {
        const now = this.ctx.currentTime;
        this.musicBus.gain.cancelScheduledValues(now);
        this.musicBus.gain.setValueAtTime(Math.max(0.001, this.musicBus.gain.value || 0.001), now);
        this.musicBus.gain.linearRampToValueAtTime(0.0001, now + 0.08);
      }
    } catch {}
  }

  async playPulse() {
    const nowMs = performance.now();
    if (nowMs - this.lastPulseMs < 120) return;
    this.lastPulseMs = nowMs;

    const ready = await this.ensureRunning();
    if (!ready || !this.sfxBus) return;

    const now = this.ctx.currentTime + 0.01;

    const beat = (offset, startFreq, endFreq, peakGain) => {
      try {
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
        osc.onended = () => this.safeDisconnect(osc, env);
        osc.start(now + offset);
        osc.stop(now + offset + 0.2);
      } catch {}
    };

    beat(0, 148, 74, 0.55);
    beat(0.15, 124, 66, 0.42);

    this.playTone({
      freq: 528,
      type: 'sine',
      start: now + 0.01,
      duration: 0.24,
      gain: 0.11,
      attack: 0.01,
      bus: this.sfxBus,
    });
  }

  async playFireworks() {
    const nowMs = performance.now();
    if (nowMs - this.lastFireworkMs < 450) return;
    this.lastFireworkMs = nowMs;

    const ready = await this.ensureRunning();
    if (!ready || !this.noiseBuffer || !this.sfxBus) return;

    const base = this.ctx.currentTime + 0.02;

    const launchRocket = (delay, whistleStart, whistlePeak, burstPitch) => {
      try {
        const t0 = base + delay;
        const ascentDur = 0.56;
        const burstTime = t0 + ascentDur;

        const whooshSrc = this.ctx.createBufferSource();
        whooshSrc.buffer = this.noiseBuffer;
        const whooshFilter = this.ctx.createBiquadFilter();
        whooshFilter.type = 'bandpass';
        whooshFilter.Q.setValueAtTime(2.5, t0);
        whooshFilter.frequency.setValueAtTime(700, t0);
        whooshFilter.frequency.exponentialRampToValueAtTime(3200, burstTime);

        const whooshEnv = this.ctx.createGain();
        whooshEnv.gain.setValueAtTime(0.0001, t0);
        whooshEnv.gain.linearRampToValueAtTime(0.2, t0 + 0.08);
        whooshEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime);

        whooshSrc.connect(whooshFilter);
        whooshFilter.connect(whooshEnv);
        whooshEnv.connect(this.sfxBus);
        whooshSrc.onended = () => this.safeDisconnect(whooshSrc, whooshFilter, whooshEnv);
        whooshSrc.start(t0, Math.random() * 0.4, ascentDur + 0.05);

        const whistle = this.ctx.createOscillator();
        const whistleEnv = this.ctx.createGain();
        whistle.type = 'sine';
        whistle.frequency.setValueAtTime(whistleStart, t0);
        whistle.frequency.exponentialRampToValueAtTime(whistlePeak, burstTime - 0.04);

        whistleEnv.gain.setValueAtTime(0.0001, t0);
        whistleEnv.gain.linearRampToValueAtTime(0.1, t0 + 0.12);
        whistleEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime);

        whistle.connect(whistleEnv);
        whistleEnv.connect(this.sfxBus);
        whistle.onended = () => this.safeDisconnect(whistle, whistleEnv);
        whistle.start(t0);
        whistle.stop(burstTime + 0.02);

        const boom = this.ctx.createOscillator();
        const boomEnv = this.ctx.createGain();
        boom.type = 'sine';
        boom.frequency.setValueAtTime(burstPitch, burstTime);
        boom.frequency.exponentialRampToValueAtTime(42, burstTime + 0.34);

        boomEnv.gain.setValueAtTime(0.0001, burstTime);
        boomEnv.gain.linearRampToValueAtTime(0.65, burstTime + 0.01);
        boomEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime + 0.48);

        boom.connect(boomEnv);
        boomEnv.connect(this.sfxBus);
        boom.onended = () => this.safeDisconnect(boom, boomEnv);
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
        blastEnv.gain.linearRampToValueAtTime(0.48, burstTime + 0.012);
        blastEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime + 0.72);

        blastSrc.connect(blastFilter);
        blastFilter.connect(blastEnv);
        blastEnv.connect(this.sfxBus);
        blastSrc.onended = () => this.safeDisconnect(blastSrc, blastFilter, blastEnv);
        blastSrc.start(burstTime, Math.random() * 0.4, 0.75);

        const showerSrc = this.ctx.createBufferSource();
        showerSrc.buffer = this.noiseBuffer;
        const showerFilter = this.ctx.createBiquadFilter();
        showerFilter.type = 'highpass';
        showerFilter.frequency.setValueAtTime(3600, burstTime + 0.08);

        const showerEnv = this.ctx.createGain();
        showerEnv.gain.setValueAtTime(0.0001, burstTime + 0.08);
        showerEnv.gain.linearRampToValueAtTime(0.16, burstTime + 0.16);
        showerEnv.gain.exponentialRampToValueAtTime(0.0001, burstTime + 1.35);

        showerSrc.connect(showerFilter);
        showerFilter.connect(showerEnv);
        showerEnv.connect(this.sfxBus);
        showerSrc.onended = () => this.safeDisconnect(showerSrc, showerFilter, showerEnv);
        showerSrc.start(burstTime + 0.08, Math.random() * 0.3, 1.3);

        for (let i = 0; i < 14; i++) {
          const popTime = burstTime + 0.12 + i * 0.075 + Math.random() * 0.04;
          const popSrc = this.ctx.createBufferSource();
          popSrc.buffer = this.noiseBuffer;

          const popFilter = this.ctx.createBiquadFilter();
          popFilter.type = 'bandpass';
          popFilter.frequency.setValueAtTime(2600 + Math.random() * 3400, popTime);
          popFilter.Q.setValueAtTime(3.0, popTime);

          const popEnv = this.ctx.createGain();
          const fade = Math.max(0.04, 0.2 * (1 - i / 15));
          popEnv.gain.setValueAtTime(0.0001, popTime);
          popEnv.gain.linearRampToValueAtTime(fade, popTime + 0.004);
          popEnv.gain.exponentialRampToValueAtTime(0.0001, popTime + 0.045);

          popSrc.connect(popFilter);
          popFilter.connect(popEnv);
          popEnv.connect(this.sfxBus);
          popSrc.onended = () => this.safeDisconnect(popSrc, popFilter, popEnv);
          popSrc.start(popTime, Math.random() * 0.8, 0.05);
        }
      } catch {}
    };

    launchRocket(0, 620, 1850, 165);
    launchRocket(0.32, 540, 1620, 145);
  }
}
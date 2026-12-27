import * as Tone from 'tone';

const MOOD_PRESETS = {
  chill_jolly: {
    label: 'Chill Jolly',
    tempo: 74,
    filterHz: 960,
    chords: [
      ['D3', 'A3', 'F#4', 'A4'],
      ['B2', 'F#3', 'D4', 'A4'],
      ['G2', 'D3', 'B3', 'F#4'],
      ['A2', 'E3', 'C#4', 'E4'],
    ],
    bass: ['D2', 'B1', 'G1', 'A1'],
    lead: ['F#4', 'A4', 'E4', 'D4', 'F#4', 'B4', 'A4', 'E4'],
    leadType: 'triangle',
    pulseType: 'sine',
    pulseEvery: 2,
  },
  funk_party: {
    label: 'Funk Party',
    tempo: 112,
    filterHz: 1850,
    chords: [
      ['D3', 'F3', 'A3', 'C4'],
      ['G3', 'Bb3', 'D4', 'F4'],
      ['C3', 'E3', 'G3', 'Bb3'],
      ['A2', 'C#3', 'E3', 'G3'],
    ],
    bass: ['D2', 'D2', 'F2', 'A1', 'G1', 'G1', 'Bb1', 'C2'],
    lead: ['A4', 'C5', 'D5', 'C5', 'G4', 'A4', 'C5', 'A4'],
    leadType: 'square',
    pulseType: 'sawtooth',
    pulseEvery: 1,
  },
  calm_energy: {
    label: 'Calm Energy',
    tempo: 94,
    filterHz: 1450,
    chords: [
      ['C3', 'G3', 'E4', 'B4'],
      ['A2', 'E3', 'C4', 'G4'],
      ['F2', 'C3', 'A3', 'E4'],
      ['G2', 'D3', 'B3', 'F#4'],
    ],
    bass: ['C2', 'A1', 'F1', 'G1'],
    lead: ['E4', 'G4', 'B4', 'D5', 'C5', 'B4', 'G4', 'E4'],
    leadType: 'sine',
    pulseType: 'triangle',
    pulseEvery: 1,
  },
  crazy_nye: {
    label: 'Crazy NYE',
    tempo: 128,
    filterHz: 2400,
    chords: [
      ['E3', 'G#3', 'B3', 'D#4'],
      ['C#3', 'E3', 'G#3', 'B3'],
      ['A2', 'C#3', 'E3', 'G#3'],
      ['B2', 'D#3', 'F#3', 'A3'],
    ],
    bass: ['E2', 'E2', 'G#2', 'B1', 'C#2', 'C#2', 'A1', 'B1'],
    lead: ['B4', 'E5', 'D#5', 'B4', 'G#4', 'B4', 'E5', 'F#5'],
    leadType: 'sawtooth',
    pulseType: 'triangle',
    pulseEvery: 1,
  },
};

export const MOOD_OPTIONS = Object.entries(MOOD_PRESETS).map(([id, cfg]) => ({
  id,
  label: cfg.label,
}));

export class MoodSynth {
  constructor() {
    this.sessionToken = 0;
    this.isPlaying = false;
    this.currentMood = 'chill_jolly';
    this.step = 0;
    this.timer = null;

    this.masterGain = null;
    this.limiter = null;
    this.filter = null;
    this.reverb = null;
    this.padSynth = null;
    this.bassSynth = null;
    this.leadSynth = null;
  }

  disposeNodes() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    [
      this.padSynth,
      this.bassSynth,
      this.leadSynth,
      this.reverb,
      this.filter,
      this.limiter,
      this.masterGain,
    ].forEach((node) => {
      if (!node) return;
      try {
        if (typeof node.releaseAll === 'function') node.releaseAll();
        node.dispose();
      } catch {}
    });
    this.padSynth = null;
    this.bassSynth = null;
    this.leadSynth = null;
    this.reverb = null;
    this.filter = null;
    this.limiter = null;
    this.masterGain = null;
  }

  async buildGraphForMood(moodId, token) {
    const preset = MOOD_PRESETS[moodId] || MOOD_PRESETS.chill_jolly;

    this.limiter = new Tone.Limiter(-6).toDestination();
    this.masterGain = new Tone.Gain(0).connect(this.limiter);
    this.filter = new Tone.Filter({
      frequency: preset.filterHz,
      type: 'lowpass',
      rolloff: -24,
    }).connect(this.masterGain);
    this.reverb = new Tone.Reverb({ decay: 2.8, wet: 0.3 }).connect(this.filter);
    await this.reverb.ready;

    if (token !== this.sessionToken) {
      this.disposeNodes();
      return false;
    }

    this.padSynth = new Tone.PolySynth(Tone.Synth, {
      maxPolyphony: 4,
      oscillator: { type: preset.pulseType },
      envelope: { attack: 0.45, decay: 0.7, sustain: 0.55, release: 1.6 },
    }).connect(this.reverb);
    this.padSynth.volume.value = -16;

    this.bassSynth = new Tone.MonoSynth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.02, decay: 0.25, sustain: 0.4, release: 0.35 },
      filterEnvelope: { attack: 0.01, decay: 0.15, baseFrequency: 140, octaves: 2 },
    }).connect(this.filter);
    this.bassSynth.volume.value = -12;

    this.leadSynth = new Tone.PolySynth(Tone.Synth, {
      maxPolyphony: 3,
      oscillator: { type: preset.leadType },
      envelope: { attack: 0.02, decay: 0.45, sustain: 0.15, release: 0.9 },
    }).connect(this.reverb);
    this.leadSynth.volume.value = -18;

    this.masterGain.gain.rampTo(0.75, 0.35);
    return true;
  }

  scheduleLoop(token) {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }

    const preset = MOOD_PRESETS[this.currentMood] || MOOD_PRESETS.chill_jolly;
    const beatMs = Math.round((60 / preset.tempo) * 500); // eighth-note cadence

    const tick = () => {
      if (
        token !== this.sessionToken ||
        !this.isPlaying ||
        !this.padSynth ||
        !this.bassSynth ||
        !this.leadSynth
      ) {
        return;
      }

      const now = Tone.now();
      const idx = this.step;

      if (idx % 8 === 0) {
        const chord = preset.chords[(idx / 8) % preset.chords.length];
        this.padSynth.triggerAttackRelease(chord, '1n', now);
      }

      const bassNote = preset.bass[idx % preset.bass.length];
      if (this.currentMood === 'chill_jolly') {
        if (idx % 8 === 0) this.bassSynth.triggerAttackRelease(bassNote, '2n', now);
      } else if (this.currentMood === 'funk_party') {
        if ([0, 3, 6].includes(idx % 8)) this.bassSynth.triggerAttackRelease(bassNote, '8n', now);
      } else {
        if (idx % 2 === 0) this.bassSynth.triggerAttackRelease(bassNote, '8n', now);
      }

      if (idx % preset.pulseEvery === 0) {
        const leadNote = preset.lead[idx % preset.lead.length];
        this.leadSynth.triggerAttackRelease(leadNote, '8n', now + 0.02);
      }

      this.step += 1;
      this.timer = setTimeout(tick, beatMs);
    };

    tick();
  }

  async start(moodId = this.currentMood) {
    this.currentMood = moodId || this.currentMood;
    if (this.isPlaying && this.padSynth) {
      return true;
    }

    const token = ++this.sessionToken;
    this.disposeNodes();

    try {
      await Tone.start();
    } catch {
      return false;
    }

    if (token !== this.sessionToken || Tone.getContext().state !== 'running') {
      return false;
    }

    this.isPlaying = true;
    const built = await this.buildGraphForMood(this.currentMood, token);
    if (!built) {
      this.isPlaying = false;
      return false;
    }

    this.scheduleLoop(token);
    return true;
  }

  async setMood(moodId) {
    if (!moodId || moodId === this.currentMood) return;
    this.currentMood = moodId;
    if (!this.isPlaying) return;

    const token = ++this.sessionToken;
    this.disposeNodes();
    const built = await this.buildGraphForMood(this.currentMood, token);
    if (!built) return;
    this.scheduleLoop(token);
  }

  stop() {
    this.sessionToken += 1;
    this.isPlaying = false;
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    if (this.masterGain) {
      try {
        this.masterGain.gain.cancelScheduledValues(Tone.now());
        this.masterGain.gain.rampTo(0, 0.08);
      } catch {}
    }
    setTimeout(() => this.disposeNodes(), 110);
  }
}
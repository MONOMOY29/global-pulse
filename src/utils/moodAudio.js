import * as Tone from 'tone';

export const MOOD_OPTIONS = [
  { id: 'chill_jolly', label: 'Chill Jolly' },
  { id: 'funk_party', label: 'Funk Party' },
  { id: 'calm_energy', label: 'Calm Energy' },
  { id: 'crazy_nye', label: 'Crazy NYE' },
];

const MOOD_PRESETS = {
  chill_jolly: {
    bpm: 92,
    chords: [
      ['C4', 'E4', 'G4', 'B4'],
      ['A3', 'C4', 'E4', 'G4'],
      ['F3', 'A3', 'C4', 'E4'],
      ['G3', 'B3', 'D4', 'F4'],
    ],
    bass: ['C2', 'A1', 'F1', 'G1'],
    melody: ['E5', null, 'G5', 'A5', 'G5', null, 'E5', 'D5'],
  },
  funk_party: {
    bpm: 114,
    chords: [
      ['D4', 'F4', 'A4', 'C5'],
      ['G3', 'B3', 'D4', 'F4'],
      ['C4', 'E4', 'G4', 'B4'],
      ['A3', 'C4', 'E4', 'G4'],
    ],
    bass: ['D2', 'G1', 'C2', 'A1'],
    melody: ['A4', 'C5', null, 'D5', 'E5', null, 'C5', 'A4'],
  },
  calm_energy: {
    bpm: 100,
    chords: [
      ['F3', 'A3', 'C4', 'E4'],
      ['G3', 'B3', 'D4', 'G4'],
      ['E3', 'G3', 'B3', 'D4'],
      ['A3', 'C4', 'E4', 'G4'],
    ],
    bass: ['F1', 'G1', 'E1', 'A1'],
    melody: ['C5', null, 'E5', null, 'G5', 'E5', 'D5', null],
  },
  crazy_nye: {
    bpm: 124,
    chords: [
      ['E4', 'G4', 'B4', 'D5'],
      ['C4', 'E4', 'G4', 'B4'],
      ['G3', 'B3', 'D4', 'F#4'],
      ['D4', 'F#4', 'A4', 'C5'],
    ],
    bass: ['E2', 'C2', 'G1', 'D2'],
    melody: ['B4', 'D5', 'E5', null, 'G5', 'F#5', 'E5', 'D5'],
  },
};

export class MoodSynth {
  constructor() {
    this.initialized = false;
    this.isPlaying = false;
    this.currentMood = 'chill_jolly';
    this.sequences = [];
  }

  initGraph() {
    if (this.initialized) return;

    // Clean, distortion-free master bus
    this.limiter = new Tone.Limiter(-3).toDestination();
    this.compressor = new Tone.Compressor({
      threshold: -20,
      ratio: 3.5,
      attack: 0.015,
      release: 0.18,
    }).connect(this.limiter);

    this.masterFilter = new Tone.Filter({
      type: 'lowpass',
      frequency: 4800,
      rolloff: -12,
    }).connect(this.compressor);

    this.musicGain = new Tone.Gain(0.42).connect(this.masterFilter);
    this.reverb = new Tone.Reverb({ decay: 2.0, wet: 0.2 }).connect(this.musicGain);

    // Smooth, pure music voices (no harsh sawtooth/square clipping)
    this.padSynth = new Tone.PolySynth(Tone.Synth, {
      maxPolyphony: 6,
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.08, decay: 0.3, sustain: 0.45, release: 0.85 },
    }).connect(this.reverb);
    this.padSynth.volume.value = -13;

    this.leadSynth = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.03, decay: 0.22, sustain: 0.2, release: 0.55 },
    }).connect(this.reverb);
    this.leadSynth.volume.value = -12;

    this.bassSynth = new Tone.MonoSynth({
      oscillator: { type: 'sine' },
      filter: { type: 'lowpass', frequency: 280 },
      envelope: { attack: 0.03, decay: 0.25, sustain: 0.4, release: 0.35 },
    }).connect(this.musicGain);
    this.bassSynth.volume.value = -11;

    // Dedicated SFX bus (works cleanly even when background music is OFF)
    this.sfxGain = new Tone.Gain(0.7).connect(this.limiter);

    // Heartbeat / Pulse SFX for country switching
    this.pulseSynth = new Tone.MembraneSynth({
      pitchDecay: 0.06,
      octaves: 2.2,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.008, decay: 0.16, sustain: 0, release: 0.12 },
    }).connect(this.sfxGain);
    this.pulseSynth.volume.value = -7;

    this.pulsePing = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.01, decay: 0.14, sustain: 0, release: 0.2 },
    }).connect(this.sfxGain);
    this.pulsePing.volume.value = -20;

    // Fireworks SFX (boom + filtered aerial burst + sparkles)
    this.boomSynth = new Tone.MembraneSynth({
      pitchDecay: 0.18,
      octaves: 3.2,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.008, decay: 0.45, sustain: 0.02, release: 0.55 },
    }).connect(this.sfxGain);
    this.boomSynth.volume.value = -4;

    this.burstFilter = new Tone.Filter({
      type: 'lowpass',
      frequency: 1400,
      rolloff: -12,
    }).connect(this.sfxGain);

    this.burstNoise = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.01, decay: 0.38, sustain: 0, release: 0.25 },
    }).connect(this.burstFilter);
    this.burstNoise.volume.value = -10;

    this.sparkleFilter = new Tone.Filter({
      type: 'bandpass',
      frequency: 2600,
      Q: 1.4,
    }).connect(this.sfxGain);

    this.sparkleNoise = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.004, decay: 0.055, sustain: 0, release: 0.04 },
    }).connect(this.sparkleFilter);
    this.sparkleNoise.volume.value = -15;

    this.initialized = true;
  }

  clearSequences() {
    this.sequences.forEach((seq) => {
      try {
        seq.stop();
        seq.dispose();
      } catch {}
    });
    this.sequences = [];
  }

  scheduleMood(moodId) {
    this.clearSequences();
    const preset = MOOD_PRESETS[moodId] || MOOD_PRESETS.chill_jolly;
    Tone.Transport.bpm.rampTo(preset.bpm, 0.25);

    const chordSeq = new Tone.Sequence(
      (time, chord) => {
        if (chord) this.padSynth.triggerAttackRelease(chord, '2n', time, 0.7);
      },
      preset.chords,
      '1m'
    );

    const bassSeq = new Tone.Sequence(
      (time, note) => {
        if (note) this.bassSynth.triggerAttackRelease(note, '2n', time, 0.75);
      },
      preset.bass,
      '1m'
    );

    const melodySeq = new Tone.Sequence(
      (time, note) => {
        if (note) this.leadSynth.triggerAttackRelease(note, '8n', time, 0.6);
      },
      preset.melody,
      '4n'
    );

    chordSeq.start(0);
    bassSeq.start(0);
    melodySeq.start(0);
    this.sequences = [chordSeq, bassSeq, melodySeq];
  }

  async ensureRunning() {
    try {
      this.initGraph();
      if (Tone.context.state !== 'running') {
        await Tone.start();
      }
      return Tone.context.state === 'running';
    } catch {
      return false;
    }
  }

  async start(moodId = this.currentMood) {
    this.currentMood = moodId;
    const ready = await this.ensureRunning();
    if (!ready) return false;

    this.scheduleMood(moodId);
    if (Tone.Transport.state !== 'started') {
      Tone.Transport.start('+0.05');
    }
    this.isPlaying = true;
    return true;
  }

  async setMood(moodId) {
    this.currentMood = moodId;
    if (!this.isPlaying) return this.start(moodId);
    const ready = await this.ensureRunning();
    if (!ready) return false;
    this.scheduleMood(moodId);
    return true;
  }

  stop() {
    this.isPlaying = false;
    this.clearSequences();
    try {
      Tone.Transport.stop();
      this.padSynth?.releaseAll();
    } catch {}
  }

  async playPulse() {
    const ready = await this.ensureRunning();
    if (!ready) return;

    const now = Tone.now() + 0.01;
    // Heartbeat double-thump ("lub-dub") + subtle pulse chime
    this.pulseSynth.triggerAttackRelease('C2', '16n', now, 0.9);
    this.pulseSynth.triggerAttackRelease('G1', '16n', now + 0.13, 0.65);
    this.pulsePing.triggerAttackRelease('E4', '16n', now + 0.02, 0.5);
  }

  async playFireworks() {
    const ready = await this.ensureRunning();
    if (!ready) return;

    const now = Tone.now() + 0.02;

    // 3 staggered aerial firework booms
    this.boomSynth.triggerAttackRelease('E1', '4n', now, 0.95);
    this.boomSynth.triggerAttackRelease('C1', '4n', now + 0.26, 0.85);
    this.boomSynth.triggerAttackRelease('D1', '4n', now + 0.54, 0.9);

    // Matching filtered burst tails
    this.burstNoise.triggerAttackRelease('8n', now + 0.01, 0.85);
    this.burstNoise.triggerAttackRelease('8n', now + 0.27, 0.75);
    this.burstNoise.triggerAttackRelease('8n', now + 0.55, 0.85);

    // Crisp falling sparkles (strictly increasing timestamps)
    [0.12, 0.2, 0.39, 0.47, 0.68, 0.76, 0.86].forEach((offset, idx) => {
      this.sparkleNoise.triggerAttackRelease('32n', now + offset, idx % 2 === 0 ? 0.65 : 0.45);
    });
  }
}
// Small music-theory toolkit: scales, note maths, and diatonic voicings.
//
// Everything here is pure maths (MIDI numbers and frequencies) so it can be
// reasoned about — and tested — without an audio context. A "weather" picks a
// scale and a root; the generators walk these helpers to choose notes and chords.

// MIDI note number -> frequency in Hz (A4 = MIDI 69 = 440 Hz).
export function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Frequency -> nearest MIDI number (handy for labelling / debugging).
export function freqToMidi(freq) {
  return Math.round(69 + 12 * Math.log2(freq / 440));
}

// A scale is a list of semitone offsets from its root, ascending within an
// octave. The four weathers use four genuinely different collections so they
// never blur together.
export const SCALES = {
  // Contemplative, opens and closes softly.
  minorPentatonic: [0, 3, 5, 7, 10],
  // Warm, floating, luminous — the raised 4th is the "dusk" colour.
  lydian: [0, 2, 4, 6, 7, 9, 11],
  // Icy and suspended: no leading tone, nowhere to resolve, pure stillness.
  wholeTone: [0, 2, 4, 6, 8, 10],
  // Melancholy minor with a raised 6th — the classic 4 a.m. sound.
  dorian: [0, 2, 3, 5, 7, 9, 10],
};

// Resolve a scale-degree to an absolute MIDI note, walking octaves as needed.
// degree 0 is the root; negative degrees and degrees >= scale length wrap.
export function scaleNote(rootMidi, scale, degree, octave = 0) {
  const len = scale.length;
  const idx = ((degree % len) + len) % len;
  const oct = Math.floor(degree / len) + octave;
  return rootMidi + scale[idx] + 12 * oct;
}

// Build a chord by stacking scale steps. `shape` is a list of scale-degree
// offsets above the chord root (e.g. [0,2,4] = triad, [0,2,4,6] = seventh).
// Returns absolute MIDI notes.
export function buildChord(rootMidi, scale, chordDegree, shape, baseOctave = 0) {
  return shape.map((off) => scaleNote(rootMidi, scale, chordDegree + off, baseOctave));
}

// A simple diatonic progression: a walk over chord degrees. Each weather
// supplies its own; the generator cycles it and re-voices it smoothly.
export function makeProgression(rng, degrees) {
  // Rotate the starting degree so different seeds open in different places.
  const start = rng.int(0, degrees.length - 1);
  let i = start;
  return {
    next() {
      const d = degrees[i % degrees.length];
      i++;
      // Occasionally step to a neighbouring degree for variety.
      if (rng.chance(0.3)) i += rng.chance(0.5) ? 1 : -1;
      return degrees[((i - 1) % degrees.length + degrees.length) % degrees.length];
    },
  };
}

// Keep a MIDI note inside a comfortable register by shifting octaves.
export function keepInRange(midi, low, high) {
  while (midi < low) midi += 12;
  while (midi > high) midi -= 12;
  return midi;
}

// Nice readable name for a note (for the "now playing" readout).
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function midiName(midi) {
  const n = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[n]}${oct}`;
}
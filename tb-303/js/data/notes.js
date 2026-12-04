// Note table for the 2-octave sequencer roll (C2 .. B3).

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

export const ROWS = 24;          // two octaves
export const BASE_MIDI = 36;     // row 0 == C2 (MIDI 36)

/** Human-readable label for a row index, e.g. 0 -> "C2", 12 -> "C3". */
export function labelFor(row) {
  return NOTE_NAMES[row % 12] + (2 + Math.floor(row / 12));
}

/** Frequency in Hz for a row index. */
export function freqFor(row) {
  return 440 * Math.pow(2, (BASE_MIDI + row - 69) / 12);
}

export function clampRow(row) {
  return Math.max(0, Math.min(ROWS - 1, row));
}

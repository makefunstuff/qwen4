// Built-in patterns and the random-pattern generator.
// A pattern is 16 steps; each step is { n: row|null, a: accent, s: slide }.

import { ROWS } from './notes.js';

export const STEPS = 16;

export function emptyPattern() {
  return Array.from({ length: STEPS }, () => ({ n: null, a: false, s: false }));
}

export function clonePattern(pattern) {
  return pattern.map((s) => ({ ...s }));
}

const S = (n, a = false, s = false) => ({ n, a, s });
const _ = S(null);

export const PRESETS = [
  {
    name: 'ACID LINE',
    steps: [
      S(0, true), _, S(12, false, true), _, S(7, true), _, S(5), _,
      S(0), _, S(3, false, true), _, S(10, true), _, S(7), _,
    ],
  },
  {
    name: 'SQUEELCH',
    steps: [
      S(0, true), S(0), S(12), S(0, false, true), S(7, true), S(0), S(3), S(5, false, true),
      S(12, true), S(0), S(7), S(10), S(12, true), S(8, false, true), S(7), S(5),
    ],
  },
  {
    name: 'DEEP MARCH',
    steps: [
      S(0, true), _, _, _, S(0), _, S(3, true), _, S(7, false, true), _, _, _, S(5, true), _, S(3), _,
    ],
  },
  {
    name: 'SCREAMER',
    steps: [
      S(12, true, true), _, S(15), _, S(17, false, true), _, S(19, true), _,
      S(15, false, true), _, S(12, true), _, S(10, false, true), _, S(7, true), _,
    ],
  },
];

const PENTATONIC = [0, 3, 5, 7, 10];

/** Random acid pattern: mostly low notes, some octave jumps, accents and slides. */
export function randomPattern() {
  const steps = emptyPattern();
  for (let i = 0; i < STEPS; i++) {
    if (Math.random() < 0.72) {
      const note = PENTATONIC[(Math.random() * PENTATONIC.length) | 0]
        + (Math.random() < 0.25 ? 12 : 0);
      steps[i] = {
        n: Math.min(ROWS - 1, note),
        a: Math.random() < 0.22,
        s: Math.random() < 0.25,
      };
    }
  }
  return steps;
}

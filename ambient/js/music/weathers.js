// The four weathers. Each is a declarative recipe: a scale, a root, and the
// character of every layer (drone, pad, melody, texture). Nothing here touches
// audio — it is pure description, read by the engine and the generators.
//
// To add a fifth weather: append an object here, give it a matching visual
// theme in js/visual/themes.js, and it shows up in the UI automatically.

import { SCALES } from './theory.js';

export const WEATHERS = [
  {
    id: 'rain',
    name: 'Rain on a Tin Roof',
    mood: 'steady, silver, patient',
    accent: '#7fb8d4',
    scale: 'minorPentatonic',
    root: 57,                       // A3
    pulse: [1.4, 2.6],              // seconds between melodic gestures
    drone: {
      intervals: [0, 7, 12], octave: -1,   // A2 · E3 · A3
      timbre: { wave: 'sine', detune: 5, filter: { type: 'lowpass', freq: 320, q: 0.4 }, level: 0.30, lfo: { rate: 0.05, depth: 90 } },
    },
    pad: {
      shape: [0, 2, 4],             // triad stacked on the scale
      progression: [0, 2, 3, 1],
      changeEvery: [11, 17],
      octave: 0,
      timbre: { wave: 'triangle', detune: 7, filter: { type: 'lowpass', freq: 950, q: 0.5 }, attack: 3.5, release: 6, level: 0.30 },
    },
    melody: {
      low: 69, high: 84,            // A4 … C6
      rest: 0.55,
      dur: [0.5, 1.8],
      timbre: { wave: 'sine', detune: 6, filter: { type: 'highpass', freq: 500, q: 0.7 }, attack: 0.004, decay: 0.5, release: 1.4, level: 0.42 },
    },
    texture: {
      noise: 'white',
      filter: { type: 'bandpass', freq: 1800, q: 0.6 },
      level: 0.20,
      lfo: { rate: 0.07, depth: 500 },
      accents: { kind: 'droplet', every: [1.2, 4.5], level: 0.34 },
    },
    reverb: { wet: 0.30, decay: 2.2 },
    visual: 'rain',
  },

  {
    id: 'harbor',
    name: 'Harbour at Dusk',
    mood: 'warm, slow, glowing',
    accent: '#e8a15c',
    scale: 'lydian',
    root: 53,                       // F3
    pulse: [1.8, 3.2],
    drone: {
      intervals: [0, 7, 12], octave: -1,   // F2 · C3 · F3
      timbre: { wave: 'sine', detune: 4, filter: { type: 'lowpass', freq: 380, q: 0.4 }, level: 0.32, lfo: { rate: 0.04, depth: 70 } },
    },
    pad: {
      shape: [0, 2, 4, 6],          // lush sevenths
      progression: [0, 3, 4, 5],
      changeEvery: [12, 18],
      octave: 0,
      timbre: { wave: 'triangle', detune: 9, filter: { type: 'lowpass', freq: 1100, q: 0.5 }, attack: 4, release: 7, level: 0.34 },
    },
    melody: {
      low: 65, high: 81,            // F4 … A5
      rest: 0.45,
      dur: [0.7, 2.4],
      timbre: { wave: 'triangle', detune: 5, filter: { type: 'lowpass', freq: 1300, q: 0.6 }, attack: 0.05, decay: 0.6, release: 1.8, level: 0.40 },
    },
    texture: {
      noise: 'pink',
      filter: { type: 'lowpass', freq: 520, q: 0.5 },
      level: 0.16,
      lfo: { rate: 0.06, depth: 240 },
      accents: { kind: 'ripple', every: [3, 8], level: 0.22 },
    },
    reverb: { wet: 0.42, decay: 3.0 },
    visual: 'harbor',
  },

  {
    id: 'forest',
    name: 'Frozen Forest',
    mood: 'still, glassy, vast',
    accent: '#a9d3e0',
    scale: 'wholeTone',
    root: 48,                       // C3 pedal (whole tone: no fifth, so octave only)
    pulse: [2.6, 4.6],
    drone: {
      intervals: [0, 12], octave: 0,        // C3 · C4 — an icy pedal, no fifth
      timbre: { wave: 'sine', detune: 11, filter: { type: 'lowpass', freq: 500, q: 0.4 }, level: 0.22, lfo: { rate: 0.03, depth: 140 } },
    },
    pad: {
      shape: [0, 2, 4],
      progression: [0, 2, 4, 1],
      changeEvery: [14, 22],
      octave: 1,
      timbre: { wave: 'sine', detune: 13, filter: { type: 'bandpass', freq: 1400, q: 0.8 }, attack: 5, release: 8, level: 0.26 },
    },
    melody: {
      low: 72, high: 88,            // C5 … E6 — crystalline
      rest: 0.65,
      dur: [0.8, 3.0],
      timbre: { wave: 'sine', detune: 9, filter: { type: 'highpass', freq: 700, q: 0.7 }, attack: 0.004, decay: 0.9, release: 2.6, level: 0.36 },
    },
    texture: {
      noise: 'pink',
      filter: { type: 'bandpass', freq: 800, q: 0.9 },
      level: 0.13,
      lfo: { rate: 0.045, depth: 520 },
      accents: { kind: 'ice', every: [4, 12], level: 0.30 },
    },
    reverb: { wet: 0.52, decay: 3.6 },
    visual: 'forest',
  },

  {
    id: 'city',
    name: 'City at 4 a.m.',
    mood: 'low, lonely, faintly hopeful',
    accent: '#8f7fd4',
    scale: 'dorian',
    root: 50,                       // D3
    pulse: [1.6, 3.0],
    drone: {
      intervals: [0, 7, 12], octave: -1,   // D2 · A2 · D3
      timbre: { wave: 'sine', detune: 6, filter: { type: 'lowpass', freq: 260, q: 0.4 }, level: 0.34, lfo: { rate: 0.05, depth: 60 } },
    },
    pad: {
      shape: [0, 2, 4, 6],
      progression: [0, 3, 4, 5],
      changeEvery: [12, 18],
      octave: 0,
      timbre: { wave: 'sawtooth', detune: 10, filter: { type: 'lowpass', freq: 760, q: 0.6 }, attack: 4, release: 6, level: 0.22 },
    },
    melody: {
      low: 62, high: 79,            // D4 … G5
      rest: 0.55,
      dur: [0.6, 2.2],
      timbre: { wave: 'sawtooth', detune: 7, filter: { type: 'lowpass', freq: 820, q: 0.7 }, attack: 0.06, decay: 0.6, release: 2.0, level: 0.30 },
    },
    texture: {
      noise: 'brown',
      filter: { type: 'lowpass', freq: 160, q: 0.5 },
      level: 0.20,
      lfo: { rate: 0.05, depth: 60 },
      accents: { kind: 'car', every: [5, 14], level: 0.24 },
    },
    reverb: { wet: 0.34, decay: 2.8 },
    visual: 'city',
  },
];

export const WEATHER_BY_ID = Object.fromEntries(WEATHERS.map((w) => [w.id, w]));

// Resolve a weather's scale name to its semitone array.
export function scaleOf(weather) {
  return SCALES[weather.scale];
}
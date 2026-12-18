// The generative rules. Given a weather recipe and a seed, this decides what
// gets played: which melody note next, when the chord pad moves, when a
// texture accent fires. Everything is seeded, so the same seed + weather
// replays the same decisions — that is what makes a moment shareable.

import { Rng } from '../core/rng.js';
import { scaleNote, buildChord, makeProgression, keepInRange } from './theory.js';
import { scaleOf } from './weathers.js';

// Every scale note inside the melody's register, ascending. The melody walks
// this "ladder" by scale-steps, which keeps it in tune, in key, and in range.
export function buildLadder(weather) {
  const scale = scaleOf(weather);
  const { low, high } = weather.melody;
  const notes = [];
  // Walk degrees widely enough to cover the register in any scale.
  for (let d = -scale.length; d <= scale.length * 3; d++) {
    const midi = scaleNote(weather.root, scale, d, 0);
    if (midi >= low && midi <= high) notes.push(midi);
  }
  notes.sort((a, b) => a - b);
  // De-duplicate (octave overlaps) and guarantee a non-empty ladder.
  const ladder = [...new Set(notes)];
  if (ladder.length === 0) ladder.push(keepInRange(weather.root, low, high));
  return ladder;
}

// Sparse, rule-following melody: mostly stepwise motion with occasional leaps,
// a gentle contour, a cap on repeats, and breathing room (rests) that swells
// and fades over a "phrase" so it never sounds like a metronome.
class MelodyState {
  constructor(weather, rng) {
    this.w = weather;
    this.rng = rng;
    this.ladder = buildLadder(weather);
    this.idx = Math.floor(this.ladder.length / 2);
    this.dir = rng.chance(0.5) ? 1 : -1;
    this.repeat = 0;
    this.rests = 0;
    this.gesture = 0;
  }

  // Rest chance breathes over a slow phrase (roughly 8 gestures per cycle).
  effectiveRest() {
    const base = this.w.melody.rest;
    const phase = Math.sin((this.gesture / 8) * Math.PI * 2) * 0.5 + 0.5; // 0..1
    return base * (0.55 + phase * 0.9);
  }

  next() {
    this.gesture++;

    // Rest, but never a very long silence — keep the thread alive.
    if (this.rests < 3 && this.rng.chance(this.effectiveRest())) {
      this.rests++;
      return null;
    }
    this.rests = 0;

    // Choose a move. Tend to continue the current contour for a while.
    let move = this.rng.step();
    if (move === 0 && this.rng.chance(0.6)) move = this.dir;      // keep flowing
    if (this.repeat >= 2 && move === 0) move = this.dir || 1;     // don't stall

    let next = this.idx + move;
    if (next < 0) { next = 0; this.dir = 1; }
    if (next > this.ladder.length - 1) { next = this.ladder.length - 1; this.dir = -1; }
    if (move !== 0) this.dir = Math.sign(move);

    this.repeat = next === this.idx ? this.repeat + 1 : 0;
    this.idx = next;

    const midi = this.ladder[this.idx];
    const [d0, d1] = this.w.melody.dur;
    return {
      midi,
      dur: this.rng.range(d0, d1),
      vel: this.rng.range(0.45, 0.85),
    };
  }
}

// Cycles the weather's chord progression, returning concrete voicings.
class Chords {
  constructor(weather, rng) {
    this.w = weather;
    this.rng = rng;
    this.scale = scaleOf(weather);
    this.progression = makeProgression(rng, weather.pad.progression);
    this.current = null;
  }

  // First voicing, then subsequent ones as the pad moves.
  next() {
    const degree = this.progression.next();
    const voicing = buildChord(
      this.w.root, this.scale, degree, this.w.pad.shape, this.w.pad.octave,
    );
    this.current = voicing;
    return voicing;
  }
}

export class Generator {
  constructor(weather, seed) {
    this.weather = weather;
    // Separate streams so melody choices never perturb texture timing, etc.
    this.melody = new MelodyState(weather, new Rng(seed, 'melody:' + weather.id));
    this.chords = new Chords(weather, new Rng(seed, 'chords:' + weather.id));
    this.accentRng = new Rng(seed, 'accent:' + weather.id);
  }

  nextMelody() {
    return this.melody.next();
  }

  nextChord() {
    return this.chords.next();
  }

  // Seconds until the next texture accent (droplet, ripple, ice, car…).
  nextAccentDelay() {
    const [a, b] = this.weather.texture.accents.every;
    return this.accentRng.range(a, b);
  }
}
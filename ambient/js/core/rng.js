// Seeded random numbers.
//
// Everything generative in this box is driven by a seed so a nice moment can be
// shared by URL: the same seed (plus the same weather) reproduces the same
// musical decisions. We use a small, fast, well-distributed PRNG (mulberry32)
// seeded from a string hash, wrapped in a tiny helper with the sampling
// routines the generators actually need.

// xmur3-style string hash -> 32-bit seed. Stable across runs and machines.
export function hashString(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^= h >>> 16) >>> 0;
}

// mulberry32: a compact 32-bit PRNG with good statistical behaviour.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A named stream of randomness. Each generator gets its own stream derived from
// the base seed so that, say, melody choices don't perturb the raindrop timing.
export class Rng {
  constructor(seed, label = 'main') {
    this.seed = seed;
    this.label = label;
    // Derive a sub-seed per label so independent streams don't collide.
    this._next = mulberry32(hashString(seed + '::' + label));
  }

  // float in [0, 1)
  float() {
    return this._next();
  }

  // float in [min, max)
  range(min, max) {
    return min + (max - min) * this._next();
  }

  // integer in [min, max] inclusive
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }

  // true with probability p
  chance(p) {
    return this._next() < p;
  }

  // pick a random element
  pick(arr) {
    return arr[Math.floor(this._next() * arr.length)];
  }

  // symmetric-ish integer around 0 for melodic motion: mostly small steps
  step() {
    const r = this._next();
    if (r < 0.44) return 0;          // repeat / hold
    if (r < 0.72) return this._next() < 0.5 ? -1 : 1;   // step
    if (r < 0.90) return this._next() < 0.5 ? -2 : 2;   // small leap
    return this._next() < 0.5 ? -3 : 3;                  // leap
  }

  // fork a related-but-distinct stream (e.g. per voice)
  fork(label) {
    return new Rng(this.seed, label);
  }
}

// A friendly, pronounceable seed for URLs.
const WORDS = [
  'ash', 'elm', 'fog', 'ice', 'oak', 'rain', 'dusk', 'tide', 'moss', 'wind',
  'snow', 'calm', 'grey', 'warm', 'cold', 'low', 'far', 'deep', 'slow', 'hush',
  'ember', 'river', 'stone', 'cloud', 'field', 'light', 'night', 'storm',
];

export function randomSeed() {
  const a = WORDS[Math.floor(Math.random() * WORDS.length)];
  const b = Math.floor(Math.random() * 900 + 100);
  return `${a}-${b}`;
}

// Parse a seed from the URL (?seed=...), falling back to a fresh one.
export function seedFromUrl() {
  try {
    const p = new URLSearchParams(location.search);
    const s = (p.get('seed') || '').trim();
    if (s) return s;
  } catch (_) { /* file:// or no query */ }
  return randomSeed();
}

// Keep the seed in the address bar so "copy link" shares the current moment.
export function putSeedInUrl(seed) {
  try {
    const p = new URLSearchParams(location.search);
    p.set('seed', seed);
    const next = `${location.pathname}?${p.toString()}`;
    history.replaceState(null, '', next);
  } catch (_) { /* ignore */ }
}
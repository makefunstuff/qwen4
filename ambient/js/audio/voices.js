// Voice builders. Each turns a weather recipe into live Web Audio nodes.
//
// Continuous layers (drone, pad, texture) are built once and run; one-shots
// (melody notes, accents) are created per event and clean themselves up.
// Every parameter change is ramped — nothing jumps, nothing clicks.

import { midiToFreq } from '../music/theory.js';

// Smoothly approach a target on an AudioParam (no anchor needed, always safe).
function glide(param, target, when, time) {
  param.setTargetAtTime(target, when, Math.max(time, 0.01) / 4);
}

// Build `count` detuned oscillators around a frequency into a destination.
function oscillators(ctx, wave, freq, detuneCents, count, dest) {
  const oscs = [];
  for (let i = 0; i < count; i++) {
    const o = ctx.createOscillator();
    o.type = wave;
    o.frequency.value = freq;
    // Spread detune symmetrically for a gentle chorus.
    const spread = count === 1 ? 0 : (i / (count - 1) - 0.5) * 2; // -1..1
    o.detune.value = spread * detuneCents;
    o.connect(dest);
    oscs.push(o);
  }
  return oscs;
}

// --- drone ------------------------------------------------------------------

export function buildDrone(engine, weather, bus) {
  const ctx = engine.ctx;
  const t = weather.drone.timbre;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(bus);

  const filter = ctx.createBiquadFilter();
  filter.type = t.filter.type;
  filter.frequency.value = t.filter.freq;
  filter.Q.value = t.filter.q;
  filter.connect(gain);

  const oscs = [];
  for (const iv of weather.drone.intervals) {
    const midi = weather.root + iv + 12 * weather.drone.octave;
    oscs.push(...oscillators(ctx, t.wave, midiToFreq(midi), t.detune, 1, filter));
  }

  // Slow filter drift + detune shimmer so the drone breathes.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = t.lfo.rate;
  const lfoAmt = ctx.createGain();
  lfoAmt.gain.value = t.lfo.depth;
  lfo.connect(lfoAmt).connect(filter.frequency);

  const dLfo = ctx.createOscillator();
  dLfo.frequency.value = t.lfo.rate * 0.63;
  const dAmt = ctx.createGain();
  dAmt.gain.value = t.detune;
  dLfo.connect(dAmt);
  oscs.forEach((o) => dAmt.connect(o.detune));

  let started = false;
  return {
    start(when, attack = 3) {
      if (started) return;
      started = true;
      oscs.forEach((o) => o.start(when));
      lfo.start(when);
      dLfo.start(when);
      glide(gain.gain, t.level, when, attack);
    },
    stop(when, fade = 3) {
      if (!started) return;
      glide(gain.gain, 0, when, fade);
      const end = when + fade + 0.5;
      oscs.forEach((o) => o.stop(end));
      lfo.stop(end);
      dLfo.stop(end);
    },
  };
}

// --- pad --------------------------------------------------------------------

export function buildPad(engine, weather, bus) {
  const ctx = engine.ctx;
  const t = weather.pad.timbre;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(bus);

  const filter = ctx.createBiquadFilter();
  filter.type = t.filter.type;
  filter.frequency.value = t.filter.freq;
  filter.Q.value = t.filter.q;
  filter.connect(gain);

  const count = weather.pad.shape.length;
  const oscs = [];
  const currentFreq = [];
  // Start silent-ish at the root so the first voicing glides in from somewhere.
  for (let i = 0; i < count; i++) {
    const o = ctx.createOscillator();
    o.type = t.wave;
    const f = midiToFreq(weather.root + 12 * weather.pad.octave);
    o.frequency.value = f;
    o.detune.value = (i / Math.max(count - 1, 1) - 0.5) * 2 * t.detune;
    o.connect(filter);
    oscs.push(o);
    currentFreq.push(f);
  }

  // A slow filter shimmer so the pad is never static.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.05;
  const lfoAmt = ctx.createGain();
  lfoAmt.gain.value = t.filter.freq * 0.25;
  lfo.connect(lfoAmt).connect(filter.frequency);

  let started = false;
  return {
    start(when, attack = 4) {
      if (started) return;
      started = true;
      oscs.forEach((o) => o.start(when));
      lfo.start(when);
      glide(gain.gain, t.level, when, attack);
    },
    // Move every oscillator to a new voicing with smooth voice leading.
    setVoicing(midis, when, ramp = 5) {
      const used = new Array(oscs.length).fill(false);
      const assign = new Array(midis.length).fill(-1);
      const order = midis.map((m, i) => ({ m, i })).sort((a, b) => a.m - b.m);
      for (const { m, i } of order) {
        let best = -1, bestDist = Infinity;
        for (let o = 0; o < oscs.length; o++) {
          if (used[o]) continue;
          const d = Math.abs(currentFreq[o] - midiToFreq(m));
          if (d < bestDist) { bestDist = d; best = o; }
        }
        if (best >= 0) { used[best] = true; assign[i] = best; }
      }
      for (let i = 0; i < midis.length; i++) {
        const o = assign[i];
        if (o < 0) continue;
        const f = midiToFreq(midis[i]);
        glide(oscs[o].frequency, f, when, ramp);
        currentFreq[o] = f;
      }
    },
    stop(when, fade = 4) {
      if (!started) return;
      glide(gain.gain, 0, when, fade);
      const end = when + fade + 0.5;
      oscs.forEach((o) => o.stop(end));
      lfo.stop(end);
    },
  };
}

// --- texture (continuous noise bed) ----------------------------------------

export function buildTexture(engine, weather, bus) {
  const ctx = engine.ctx;
  const cfg = weather.texture;
  const t = cfg;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  gain.connect(bus);

  const src = engine.noiseSource(cfg.noise);
  const filter = ctx.createBiquadFilter();
  filter.type = cfg.filter.type;
  filter.frequency.value = cfg.filter.freq;
  filter.Q.value = cfg.filter.q;
  src.connect(filter).connect(gain);

  // Drift the filter so the bed is always moving.
  const lfo = ctx.createOscillator();
  lfo.frequency.value = cfg.lfo.rate;
  const lfoAmt = ctx.createGain();
  lfoAmt.gain.value = cfg.lfo.depth;
  lfo.connect(lfoAmt).connect(filter.frequency);

  let started = false;
  return {
    start(when, attack = 3) {
      if (started) return;
      started = true;
      src.start(when);
      lfo.start(when);
      glide(gain.gain, t.level, when, attack);
    },
    stop(when, fade = 3) {
      if (!started) return;
      glide(gain.gain, 0, when, fade);
      const end = when + fade + 0.5;
      src.stop(end);
      lfo.stop(end);
    },
  };
}

// --- one-shots: melody notes ------------------------------------------------

export function playMelodyNote(engine, weather, bus, midi, when, dur, vel) {
  const ctx = engine.ctx;
  const t = weather.melody.timbre;
  const freq = midiToFreq(midi);
  const peak = Math.max(vel * t.level, 0.0002);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, when);
  gain.gain.exponentialRampToValueAtTime(peak, when + t.attack);
  const decayTime = dur + t.decay + t.release;
  gain.gain.exponentialRampToValueAtTime(0.0001, when + t.attack + decayTime);

  let dest = gain;
  if (t.filter) {
    const f = ctx.createBiquadFilter();
    f.type = t.filter.type;
    f.frequency.value = t.filter.freq;
    f.Q.value = t.filter.q;
    f.connect(gain);
    dest = f;
  }
  gain.connect(bus);

  const stopAt = when + t.attack + decayTime + 0.1;
  const oscs = oscillators(ctx, t.wave, freq, t.detune, 2, dest);
  oscs.forEach((o) => { o.start(when); o.stop(stopAt); });
  oscs[0].onended = () => { try { gain.disconnect(); } catch (e) { /* already gone */ } };
}

// --- one-shots: texture accents --------------------------------------------

export function playAccent(engine, weather, bus, kind, when) {
  const ctx = engine.ctx;
  const level = weather.texture.accents.level;
  switch (kind) {
    case 'droplet': return accentDroplet(ctx, bus, level, when);
    case 'ripple': return accentRipple(ctx, bus, level, when);
    case 'ice': return accentIce(ctx, bus, level, when);
    case 'car': return accentCar(engine, bus, level, when);
    default: return null;
  }
}

// A falling "plink" — the classic water-drop pitch bend.
function accentDroplet(ctx, bus, level, when) {
  const freq = 1400 + Math.random() * 2200;
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(freq, when);
  o.frequency.exponentialRampToValueAtTime(freq * 0.5, when + 0.12);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(level, when + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.25);
  o.connect(g).connect(bus);
  o.start(when);
  o.stop(when + 0.3);
  o.onended = () => { try { g.disconnect(); } catch (e) {} };
}

// A soft, low waterlap for the harbour.
function accentRipple(ctx, bus, level, when) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  const freq = 220 + Math.random() * 240;
  o.frequency.setValueAtTime(freq, when);
  o.frequency.exponentialRampToValueAtTime(freq * 0.7, when + 0.4);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(level * 0.7, when + 0.08);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 0.7);
  o.connect(g).connect(bus);
  o.start(when);
  o.stop(when + 0.8);
  o.onended = () => { try { g.disconnect(); } catch (e) {} };
}

// A crystalline ping with a long icy ring.
function accentIce(ctx, bus, level, when) {
  const freq = 1800 + Math.random() * 2400;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(level, when + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, when + 1.6);
  const oscs = oscillators(ctx, 'sine', freq, 12, 2, g);
  g.connect(bus);
  oscs.forEach((o) => { o.start(when); o.stop(when + 1.7); });
  oscs[0].onended = () => { try { g.disconnect(); } catch (e) {} };
}

// A distant car passing: noise with a filter sweeping up then down.
function accentCar(engine, bus, level, when) {
  const ctx = engine.ctx;
  const dur = 2.5 + Math.random() * 2;
  const src = engine.noiseSource('pink');
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 1.2;
  const base = 300 + Math.random() * 300;
  filter.frequency.setValueAtTime(base, when);
  filter.frequency.linearRampToValueAtTime(base * 3, when + dur * 0.5);
  filter.frequency.linearRampToValueAtTime(base, when + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(level, when + dur * 0.4);
  g.gain.exponentialRampToValueAtTime(0.0001, when + dur);
  src.connect(filter).connect(g).connect(bus);
  src.start(when);
  src.stop(when + dur + 0.2);
  src.onended = () => { try { g.disconnect(); filter.disconnect(); } catch (e) {} };
}
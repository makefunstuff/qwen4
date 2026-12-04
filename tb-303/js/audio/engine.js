// Synth engine: one voice per note, modelled on the TB-303 signal path.
//
//   oscillator (+ sub)  ->  resonant lowpass filter (envelope)  ->  VCA (contour)
//   everything -> drive (tanh waveshaper) -> compressor -> master gain -> analyser
//
// The 303 character comes from three things: high resonance near self-oscillation,
// a fast decay "contour" that also sweeps the filter, and the accent button.

import { freqFor } from '../data/notes.js';

const MAX_VOICES = 8;

function driveCurve(amount) {
  const k = 0.001 + amount * 60;
  const n = 2048;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    curve[i] = Math.tanh(k * x) / Math.tanh(k);
  }
  return curve;
}

class Voice {
  constructor(engine, row, { accent, time }) {
    const { ctx } = engine;
    const p = engine.params;
    const freq = freqFor(row);

    this.engine = engine;
    this.accent = accent;

    this.osc = ctx.createOscillator();
    this.osc.type = p.wave === 'saw' ? 'sawtooth' : 'square';
    this.osc.frequency.setValueAtTime(freq, time);

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.Q.value = 0.6 + p.reso * 1.6;

    this.vca = ctx.createGain();

    this.osc.connect(this.filter);
    this.filter.connect(this.vca);
    this.vca.connect(engine.bus);

    if (p.sub) {
      this.sub = ctx.createOscillator();
      this.sub.type = 'square';
      this.sub.frequency.setValueAtTime(freq / 2, time);
      this.subGain = ctx.createGain();
      this.subGain.gain.value = 0.5;
      this.sub.connect(this.subGain);
      this.subGain.connect(this.filter);
    }

    // Amplitude contour: fast attack, exponential decay (no sustain, like the 303).
    // The ACCENT knob scales how much an accented step stands out.
    const a = accent ? p.accent : 0;
    const dur = Math.max(0.06, p.decay * (1 + 0.2 * a));
    this.dur = dur;
    const peak = 0.55 + 0.5 * a;
    this.vca.gain.setValueAtTime(0.0001, time);
    this.vca.gain.linearRampToValueAtTime(peak, time + 0.004);
    this.vca.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    // Filter envelope: snap up with the mod amount, decay back down.
    const base = Math.min(11000, Math.max(40, p.cutoff));
    const start = base * (1 + 0.3 * a);
    const peakF = Math.min(11500, base * (1 + p.mod * 2.4) * (1 + 0.3 * a));
    const endF = Math.max(45, base * 0.55);
    this.filter.frequency.setValueAtTime(start, time);
    this.filter.frequency.linearRampToValueAtTime(peakF, time + 0.012);
    this.filter.frequency.exponentialRampToValueAtTime(endF, time + dur * 0.9);

    this.osc.start(time);
    this.osc.stop(time + dur + 0.05);
    if (this.sub) {
      this.sub.start(time);
      this.sub.stop(time + dur + 0.05);
    }
    this.stopAt = time + dur + 0.06;

    this.osc.onended = () => {
      try {
        this.vca.disconnect();
        this.filter.disconnect();
      } catch { /* already torn down */ }
    };
  }

  /** Legato slide: glide this voice's pitch to a new note and re-kick the filter. */
  glideTo(row, time) {
    const { ctx } = this.engine;
    const p = this.engine.params;
    const t = Math.max(time, ctx.currentTime);
    const freq = freqFor(row);

    const glide = (param, target) => {
      param.cancelScheduledValues(t);
      param.setValueAtTime(Math.max(20, param.value), t);
      param.exponentialRampToValueAtTime(target, t + 0.07);
    };
    glide(this.osc.frequency, freq);
    if (this.sub) glide(this.sub.frequency, freq / 2);

    const base = Math.min(11000, Math.max(40, p.cutoff));
    const f = this.filter.frequency;
    f.cancelScheduledValues(t);
    f.setValueAtTime(Math.max(40, f.value), t);
    f.linearRampToValueAtTime(Math.min(11500, base * (1 + p.mod * 2.4)), t + 0.012);
    f.exponentialRampToValueAtTime(Math.max(45, base * 0.55), t + this.dur * 0.9);

    this.stopAt = Math.max(this.stopAt, t + this.dur * 0.9);
  }

  alive(t) {
    return t < this.stopAt;
  }
}

export class SynthEngine {
  constructor() {
    this.ctx = null;
    this.voices = [];
    this.lastVoice = null;
    this.params = {
      wave: 'saw',   // 'saw' | 'sqr'
      sub: false,
      cutoff: 800,   // Hz
      reso: 13,      // 0..20
      decay: 0.3,    // seconds
      mod: 0.9,      // filter envelope amount, 0..2
      drive: 0.3,    // 0..1
      accent: 0.6,   // 0..1, how hard accented steps hit
      volume: 0.8,   // 0..1
    };
  }

  /** Create (or resume) the audio graph. Must be called from a user gesture. */
  ensure() {
    if (this.ctx) return this.ctx;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    const ctx = new Ctx();
    this.ctx = ctx;

    this.bus = ctx.createGain();          // voices sum here
    this.shaper = ctx.createWaveShaper(); // drive
    this.comp = ctx.createDynamicsCompressor();
    this.master = ctx.createGain();
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.analyser.smoothingTimeConstant = 0.85;

    this.bus.connect(this.shaper);
    this.shaper.connect(this.comp);
    this.comp.connect(this.master);
    this.master.connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.comp.threshold.value = -14;
    this.comp.knee.value = 6;
    this.comp.ratio.value = 5;
    this.comp.attack.value = 0.002;
    this.comp.release.value = 0.12;

    this.setParam('drive', this.params.drive);
    this.setParam('volume', this.params.volume);
    return ctx;
  }

  setParam(name, value) {
    this.params[name] = value;
    if (name === 'drive' && this.shaper) {
      this.shaper.curve = driveCurve(value);
    }
    if (name === 'volume' && this.master) {
      this.master.gain.value = value;
    }
  }

  /**
   * Trigger a note.
   * @param {number} row  row index in the note table
   * @param {object} opts { accent, time (future audio time), glide }
   */
  noteOn(row, { accent = false, time, glide = false } = {}) {
    const ctx = this.ensure();
    if (ctx.state === 'suspended') ctx.resume();
    const t = time ?? ctx.currentTime;

    if (glide && this.lastVoice && this.lastVoice.alive(t)) {
      this.lastVoice.glideTo(row, t);
      return;
    }

    const voice = new Voice(this, row, { accent, time: t });
    this.voices.push(voice);
    this.lastVoice = voice;
    this.lastRow = row;

    // Voice stealing: fade out the oldest if we run out of headroom.
    if (this.voices.length > MAX_VOICES) {
      const old = this.voices.shift();
      const now = ctx.currentTime;
      old.vca.gain.cancelScheduledValues(now);
      old.vca.gain.setValueAtTime(Math.max(0.0001, old.vca.gain.value), now);
      old.vca.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
      try {
        old.osc.stop(now + 0.05);
        if (old.sub) old.sub.stop(now + 0.05);
      } catch { /* already stopped */ }
    }

    this.voices = this.voices.filter((v) => v.alive(t));
  }

  /** Quick fade of everything (used on stop). */
  allNotesOff() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    for (const v of this.voices) {
      v.vca.gain.cancelScheduledValues(now);
      v.vca.gain.setValueAtTime(Math.max(0.0001, v.vca.gain.value), now);
      v.vca.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
      try {
        v.osc.stop(now + 0.08);
        if (v.sub) v.sub.stop(now + 0.08);
      } catch { /* already stopped */ }
    }
    this.voices = [];
    this.lastVoice = null;
  }
}

// One weather = one live "instrument": its layers, its generator, and a
// lookahead scheduler that queues melody notes, chord changes and texture
// accents a little ahead of time so timing stays sample-accurate.
//
// The bus gain is what the crossfade rides on: ramp it up to fade a weather in,
// down to fade it out, and the switch is seamless.

import { buildDrone, buildPad, buildTexture, playMelodyNote, playAccent } from './voices.js';
import { Generator } from '../music/generator.js';
import { Rng } from '../core/rng.js';
import { midiToFreq, midiName } from '../music/theory.js';

const MELODY_CAP = 6; // simultaneous ringing melody voices, to avoid mud

export class Weather {
  constructor(engine, def, seed) {
    this.engine = engine;
    this.def = def;
    this.ctx = engine.ctx;
    this.gen = new Generator(def, seed);
    this.timingRng = new Rng(seed, 'timing:' + def.id);

    // Output bus (the crossfade gain) + a per-weather reverb send.
    this.bus = this.ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(engine.mixBus);

    this.convolver = this.ctx.createConvolver();
    this.convolver.buffer = engine.makeImpulse(def.reverb.decay, 2.5);
    this.wet = this.ctx.createGain();
    this.wet.gain.value = def.reverb.wet;
    this.bus.connect(this.wet);
    this.wet.connect(this.convolver);
    this.convolver.connect(engine.mixBus);

    // Continuous layers.
    this.drone = buildDrone(engine, def, this.bus);
    this.pad = buildPad(engine, def, this.bus);
    this.texture = buildTexture(engine, def, this.bus);

    // Scheduler state.
    this._timer = null;
    this._nextMelody = 0;
    this._nextChord = 0;
    this._nextAccent = 0;
    this._melodyEnds = [];
    this._running = false;
    this._disposed = false;
  }

  // Fade in and begin scheduling.
  start(when, fade = 2.5) {
    if (this._disposed || this._running) return;
    this._running = true;

    this.drone.start(when, fade + 1);
    this.pad.start(when, fade + 2);
    this.texture.start(when, fade + 1);

    // Open on the first chord, gliding in slowly.
    this.pad.setVoicing(this.gen.nextChord(), when, 6);

    this.bus.gain.cancelScheduledValues(when);
    this.bus.gain.setTargetAtTime(1, when, fade / 4);

    this._nextMelody = when + 0.6;
    this._nextChord = when + this.timingRng.range(...this.def.pad.changeEvery);
    this._nextAccent = when + this.gen.nextAccentDelay();

    this._timer = setInterval(() => this._tick(), this.engine.lookaheadMs);
    this._tick();
  }

  // Fade out and stop scheduling; layers ring down over `fade`.
  fadeOut(when, fade = 2.5) {
    if (!this._running) return;
    this._running = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }

    this.bus.gain.cancelScheduledValues(when);
    this.bus.gain.setTargetAtTime(0, when, fade / 4);

    this.drone.stop(when, fade);
    this.pad.stop(when, fade);
    this.texture.stop(when, fade);
  }

  // Hard cleanup after a fade has completed.
  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    this._running = false;
    if (this._timer) { clearInterval(this._timer); this._timer = null; }
    const stop = (n) => { try { n.stop(); } catch (e) { /* not started / already stopped */ } };
    // Layers guard their own nodes; just detach the bus and reverb chain.
    try { this.bus.disconnect(); } catch (e) {}
    try { this.wet.disconnect(); } catch (e) {}
    try { this.convolver.disconnect(); } catch (e) {}
  }

  _tick() {
    if (this._disposed) return;
    const now = this.engine.now();
    const ahead = now + this.engine.lookaheadS;
    const def = this.def;

    // --- melody ---
    while (this._nextMelody < ahead) {
      const when = this._nextMelody;
      const evt = this.gen.nextMelody();
      if (evt) {
        // Prune finished voices, then respect the polyphony cap.
        this._melodyEnds = this._melodyEnds.filter((t) => t > now);
        if (this._melodyEnds.length < MELODY_CAP) {
          playMelodyNote(this.engine, def, this.bus, evt.midi, when, evt.dur, evt.vel);
          this._melodyEnds.push(when + evt.dur + def.melody.timbre.decay + def.melody.timbre.release);
          this.engine.emit(when, {
            layer: 'melody', midi: evt.midi, freq: midiToFreq(evt.midi),
            name: midiName(evt.midi), vel: evt.vel, weather: def.id,
          });
        }
      }
      this._nextMelody += this.timingRng.range(...def.pulse);
    }

    // --- chord pad ---
    while (this._nextChord < ahead) {
      const when = this._nextChord;
      this.pad.setVoicing(this.gen.nextChord(), when, 5);
      this._nextChord += this.timingRng.range(...def.pad.changeEvery);
    }

    // --- texture accents ---
    while (this._nextAccent < ahead) {
      const when = this._nextAccent;
      playAccent(this.engine, def, this.bus, def.texture.accents.kind, when);
      this.engine.emit(when, {
        layer: 'accent', kind: def.texture.accents.kind,
        vel: def.texture.accents.level, weather: def.id,
      });
      this._nextAccent += this.gen.nextAccentDelay();
    }
  }
}
// Step sequencer with a lookahead scheduler (the "two clocks" pattern):
// a 25 ms setInterval queues notes slightly ahead of time against
// AudioContext.currentTime, so timing is sample-accurate even when the
// main thread is busy. The UI consumes the queue to move the playhead.

import { emptyPattern, STEPS } from '../data/presets.js';

const TICK_MS = 25;
const LOOKAHEAD_S = 0.12;

export class Sequencer {
  constructor(engine) {
    this.engine = engine;
    this.pattern = emptyPattern();
    this.bpm = 128;
    this.playing = false;
    this.step = 0;
    this.nextTime = 0;
    this.timer = null;
    this.queue = [];      // { step, time } awaiting presentation
    this.lastNote = null; // row of the last scheduled note (for slides)
  }

  get secondsPerStep() {
    return 60 / this.bpm / 4; // 16th notes
  }

  start() {
    const ctx = this.engine.ensure();
    if (ctx.state === 'suspended') ctx.resume();
    this.stopClock();
    this.playing = true;
    this.step = 0;
    this.lastNote = null;
    this.queue = [];
    this.nextTime = ctx.currentTime + 0.08;
    this.timer = setInterval(() => this._tick(), TICK_MS);
  }

  stop() {
    this.playing = false;
    this.stopClock();
    this.queue = [];
    this.lastNote = null;
    this.engine.allNotesOff();
  }

  stopClock() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  setBpm(bpm) {
    this.bpm = bpm;
  }

  _tick() {
    const ctx = this.engine.ctx;
    while (this.nextTime < ctx.currentTime + LOOKAHEAD_S) {
      this._schedule(this.step, this.nextTime);
      this.nextTime += this.secondsPerStep;
      this.step = (this.step + 1) % STEPS;
    }
  }

  _schedule(step, time) {
    const s = this.pattern[step];
    if (s.n !== null) {
      const glide = s.s && this.lastNote !== null;
      this.engine.noteOn(s.n, { accent: s.a, time, glide });
      this.lastNote = s.n;
    }
    this.queue.push({ step, time });
  }

  /**
   * Call every animation frame. Returns the step index whose audio time has
   * just passed (or null if nothing crossed the line).
   */
  consume() {
    if (!this.ctx_ok()) return null;
    const now = this.engine.ctx.currentTime;
    let current = null;
    while (this.queue.length && this.queue[0].time <= now) {
      current = this.queue.shift().step;
    }
    return current;
  }

  ctx_ok() {
    return this.engine.ctx && this.playing;
  }
}

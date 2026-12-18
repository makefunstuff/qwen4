// The scene manager: owns the canvas, runs the render loop, reads the live
// audio (loudness + spectrum + note events), and crossfades between the visual
// themes when the weather changes — so the picture changes as gently as the
// sound does.

import { THEMES } from './themes.js';

const clamp01 = (v) => Math.max(0, Math.min(1, v));

export class Scene {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;

    this.theme = null;
    this.state = null;
    this.prevTheme = null;
    this.prevState = null;
    this.mix = 1;            // 1 = fully on the current theme
    this.fadeDur = 2.5;
    this.def = null;

    this._last = performance.now();
    this._raf = null;
    this._loop = this._loop.bind(this);

    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.canvas.style.width = w + 'px';
    this.canvas.style.height = h + 'px';
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = w;
    this.h = h;
    if (this.theme) this.state = this.theme.init(w, h);
    if (this.prevTheme) this.prevState = this.prevTheme.init(w, h);
  }

  // Switch the visual theme to match a weather, crossfading if one is already up.
  setWeather(def) {
    const theme = THEMES[def.visual] || THEMES.rain;
    this.def = def;
    if (this.theme === theme) return;
    if (!this.theme) {
      this.theme = theme;
      this.state = theme.init(this.w, this.h);
      this.mix = 1;
    } else {
      this.prevTheme = this.theme;
      this.prevState = this.state;
      this.theme = theme;
      this.state = theme.init(this.w, this.h);
      this.mix = 0;
    }
  }

  // Map a melody pitch to a horizontal position so notes "move" across the scene.
  _pitchToX(midi) {
    if (!this.def) return Math.random();
    const { low, high } = this.def.melody;
    return clamp01(0.08 + 0.84 * ((midi - low) / (high - low || 1)));
  }

  _readAudio() {
    if (!this.engine.ctx) {
      return { level: 0, low: 0, mid: 0, high: 0 };
    }
    return {
      level: this.engine.getLevel(),
      low: this.engine.getBandLow(),
      mid: this.engine.getBandMid(),
      high: this.engine.getBandHigh(),
    };
  }

  _loop(nowTs) {
    const dt = Math.min(0.05, (nowTs - this._last) / 1000);
    this._last = nowTs;

    const audio = this._readAudio();
    const events = this.engine.drainDue().map((e) => ({
      ...e,
      x: e.layer === 'melody' ? this._pitchToX(e.midi) : Math.random(),
    }));

    if (this.mix < 1) this.mix = Math.min(1, this.mix + dt / this.fadeDur);

    const ctx = this.ctx, w = this.w, h = this.h;
    ctx.clearRect(0, 0, w, h);

    // Outgoing theme fades away (it keeps animating, just doesn't get new events).
    if (this.prevTheme) {
      if (this.mix < 1) {
        ctx.globalAlpha = 1 - this.mix;
        this.prevTheme.update(this.prevState, w, h, dt, audio, []);
        this.prevTheme.draw(ctx, this.prevState, w, h, audio);
        ctx.globalAlpha = 1;
      } else {
        this.prevTheme = null;
        this.prevState = null;
      }
    }

    if (this.theme) {
      ctx.globalAlpha = this.mix;
      this.theme.update(this.state, w, h, dt, audio, events);
      this.theme.draw(ctx, this.state, w, h, audio);
      ctx.globalAlpha = 1;
    }

    this._raf = requestAnimationFrame(this._loop);
  }

  start() {
    if (this._raf) return;
    this._last = performance.now();
    this._raf = requestAnimationFrame(this._loop);
  }

  stop() {
    if (this._raf) cancelAnimationFrame(this._raf);
    this._raf = null;
  }
}
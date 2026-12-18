// App wiring. The Conductor owns the weather that is currently sounding and
// makes every switch a crossfade: the new weather fades up while the old one
// fades down, so there are never clicks or sudden jumps — in sound or picture.

import { AudioEngine } from './audio/engine.js';
import { Weather } from './audio/weather.js';
import { Scene } from './visual/scene.js';
import { initUI } from './ui/controls.js';
import { WEATHERS, WEATHER_BY_ID } from './music/weathers.js';
import { seedFromUrl, putSeedInUrl, randomSeed } from './core/rng.js';

const FADE = 2.5; // seconds — the crossfade length for both audio and visuals

class Conductor {
  constructor(engine, seed) {
    this.engine = engine;
    this.seed = seed;
    this.current = null;
  }

  // Start (or switch to) a weather, crossfading from whatever was playing.
  async play(weatherId) {
    const def = WEATHER_BY_ID[weatherId];
    await this.engine.resume();
    const when = this.engine.now() + 0.05;

    const old = this.current;
    this.current = new Weather(this.engine, def, this.seed);
    this.current.start(when, FADE);

    if (old) {
      old.fadeOut(when, FADE);
      setTimeout(() => old.dispose(), (FADE + 1.5) * 1000);
    }
    return def;
  }

  // Restart the current weather under a new seed — a different moment, same place.
  reseed(seed) {
    this.seed = seed;
    if (this.current) this.play(this.current.def.id);
  }
}

const engine = new AudioEngine();
const scene = new Scene(document.getElementById('scene'), engine);

let started = false;
let conductor = null;

const ui = initUI({
  weathers: WEATHERS,

  onStart: async () => {
    if (started) return;
    started = true;
    ui.hideOverlay();
    conductor = new Conductor(engine, seedFromUrl());
    ui.setSeed(conductor.seed);
    putSeedInUrl(conductor.seed);
    const def = await conductor.play(WEATHERS[0].id);
    scene.setWeather(def);
    ui.setActiveWeather(def.id);
    ui.setNowPlaying(def.name);
  },

  onWeather: async (id) => {
    if (!started || !conductor) return;
    if (conductor.current && conductor.current.def.id === id) return; // already there
    const def = await conductor.play(id);
    scene.setWeather(def);
    ui.setActiveWeather(def.id);
    ui.setNowPlaying(def.name);
  },

  onVolume: (v) => engine.setVolume(v),

  onSeed: (seed) => {
    if (!started || !conductor) return;
    putSeedInUrl(seed);
    ui.setSeed(seed);
    conductor.reseed(seed);
  },

  onReroll: () => {
    if (!started || !conductor) return;
    const seed = randomSeed();
    putSeedInUrl(seed);
    ui.setSeed(seed);
    conductor.reseed(seed);
  },
});

// "Now playing": keep the weather's name up, and append the latest melody note.
engine.onNote((e) => {
  if (!conductor || !conductor.current) return;
  if (e.layer === 'melody') {
    ui.setNowPlaying(`${conductor.current.def.name} · ${e.name}`);
  }
});

// Idle scene behind the start gate: the first weather's visuals, gently moving,
// so the page is alive before the first click.
scene.setWeather(WEATHERS[0]);
scene.start();
ui.setSeed(seedFromUrl());
ui.setNowPlaying(WEATHERS[0].name);
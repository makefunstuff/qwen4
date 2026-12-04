// App wiring: transport, knobs, grid, keyboard, presets, playhead loop.

import { SynthEngine } from './audio/engine.js';
import { Sequencer } from './audio/sequencer.js';
import { buildRoll, buildStepRow } from './ui/grid.js';
import { Knob } from './ui/knobs.js';
import { Visualizer } from './ui/visualizer.js';
import { PRESETS, clonePattern, emptyPattern, randomPattern } from './data/presets.js';
import { clampRow, ROWS } from './data/notes.js';

const engine = new SynthEngine();
const seq = new Sequencer(engine);

// --- sequencer grid -------------------------------------------------------

const rollEl = document.getElementById('roll');
const accRowEl = document.getElementById('accrow');
const slideRowEl = document.getElementById('sliderow');

function render() {
  grid.render(seq.pattern);
  accRow.render(seq.pattern);
  slideRow.render(seq.pattern);
}

const grid = buildRoll(rollEl, {
  onNote(col, row) {
    const s = seq.pattern[col];
    s.n = s.n === row ? null : row; // click the same note again to clear
    render();
  },
  onAccent(col) {
    seq.pattern[col].a = !seq.pattern[col].a;
    render();
  },
  onSlide(col) {
    seq.pattern[col].s = !seq.pattern[col].s;
    render();
  },
});

const accRow = buildStepRow(accRowEl, 'ACC', 'accbtn', (col) => {
  seq.pattern[col].a = !seq.pattern[col].a;
  render();
});
const slideRow = buildStepRow(slideRowEl, 'SLIDE', 'sldbtn', (col) => {
  seq.pattern[col].s = !seq.pattern[col].s;
  render();
});

// --- transport -------------------------------------------------------------

const playBtn = document.getElementById('play');
const presetSel = document.getElementById('preset');
const randomBtn = document.getElementById('random');
const clearBtn = document.getElementById('clear');

function setPlayingUI(playing) {
  playBtn.textContent = playing ? '■ STOP' : '▶ PLAY';
  playBtn.classList.toggle('running', playing);
}

playBtn.addEventListener('click', () => {
  if (seq.playing) {
    seq.stop();
    setPlayingUI(false);
  } else {
    seq.start();
    setPlayingUI(true);
  }
});

for (const [i, p] of PRESETS.entries()) {
  const opt = document.createElement('option');
  opt.value = String(i);
  opt.textContent = p.name;
  presetSel.appendChild(opt);
}
const customOpt = document.createElement('option');
customOpt.value = 'custom';
customOpt.textContent = 'CUSTOM';
customOpt.disabled = true;
customOpt.hidden = true;
presetSel.appendChild(customOpt);

presetSel.addEventListener('change', () => {
  const p = PRESETS[Number(presetSel.value)];
  if (p) {
    seq.pattern = clonePattern(p.steps);
    render();
  }
});

function markCustom() {
  presetSel.value = 'custom';
  customOpt.hidden = false;
}

randomBtn.addEventListener('click', () => {
  seq.pattern = randomPattern();
  markCustom();
  render();
});

clearBtn.addEventListener('click', () => {
  seq.pattern = emptyPattern();
  markCustom();
  render();
});

// --- panel: knobs and toggles ----------------------------------------------

const knobsEl = document.getElementById('knobs');

new Knob(knobsEl, {
  label: 'TEMPO', min: 50, max: 220, value: seq.bpm,
  format: (v) => `${Math.round(v)} BPM`,
  onInput: (v) => seq.setBpm(v),
});
new Knob(knobsEl, {
  label: 'CUT', min: 60, max: 8000, value: engine.params.cutoff, curve: 'exp',
  format: (v) => `${Math.round(v)} Hz`,
  onInput: (v) => engine.setParam('cutoff', v),
});
new Knob(knobsEl, {
  label: 'RESO', min: 0, max: 20, value: engine.params.reso,
  format: (v) => v.toFixed(1),
  onInput: (v) => engine.setParam('reso', v),
});
new Knob(knobsEl, {
  label: 'DEC', min: 0.05, max: 0.8, value: engine.params.decay,
  format: (v) => `${Math.round(v * 1000)} ms`,
  onInput: (v) => engine.setParam('decay', v),
});
new Knob(knobsEl, {
  label: 'MOD', min: 0, max: 2, value: engine.params.mod,
  format: (v) => v.toFixed(2),
  onInput: (v) => engine.setParam('mod', v),
});
new Knob(knobsEl, {
  label: 'DRIVE', min: 0, max: 1, value: engine.params.drive,
  format: (v) => `${Math.round(v * 100)}%`,
  onInput: (v) => engine.setParam('drive', v),
});
new Knob(knobsEl, {
  label: 'VOL', min: 0, max: 1, value: engine.params.volume,
  format: (v) => `${Math.round(v * 100)}%`,
  onInput: (v) => engine.setParam('volume', v),
});

const waveBtn = document.getElementById('wave');
const subBtn = document.getElementById('sub');

waveBtn.addEventListener('click', () => {
  engine.params.wave = engine.params.wave === 'saw' ? 'sqr' : 'saw';
  waveBtn.textContent = `WAVE: ${engine.params.wave === 'saw' ? 'SAW' : 'SQR'}`;
});
subBtn.addEventListener('click', () => {
  engine.params.sub = !engine.params.sub;
  subBtn.textContent = `SUB: ${engine.params.sub ? 'ON' : 'OFF'}`;
  subBtn.classList.toggle('active', engine.params.sub);
});

// --- computer keyboard ------------------------------------------------------

// a w s e d f t g y h u j k o l  ->  chromatic from C3
const KEYMAP = {
  a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, y: 8, h: 9,
  u: 10, j: 11, k: 12, o: 13, l: 14, p: 15, ';': 16, "'": 17,
};
let octShift = 0;
const LIVE_BASE = 12; // C3

window.addEventListener('keydown', (e) => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = document.activeElement && document.activeElement.tagName;
  if (tag === 'SELECT' || tag === 'INPUT') return;

  if (e.code === 'Space') {
    e.preventDefault();
    playBtn.click();
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'z') { octShift = Math.max(-24, octShift - 12); return; }
  if (k === 'x') { octShift = Math.min(24, octShift + 12); return; }
  if (k in KEYMAP) {
    engine.noteOn(clampRow(LIVE_BASE + octShift + KEYMAP[k]), { accent: e.shiftKey });
  }
});

// --- playhead loop ----------------------------------------------------------

const scope = new Visualizer(document.getElementById('scope'), engine);

function frame() {
  if (seq.playing) {
    const step = seq.consume();
    if (step !== null) grid.setPlayhead(step);
  } else {
    grid.setPlayhead(-1);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// --- boot --------------------------------------------------------------------

seq.pattern = clonePattern(PRESETS[0].steps);
presetSel.value = '0';
render();

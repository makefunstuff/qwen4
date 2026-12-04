// App wiring: machine panel (knobs, switches, step strip), editor (roll,
// keyboard), transport, presets, playhead loop.

import { SynthEngine } from './audio/engine.js';
import { Sequencer } from './audio/sequencer.js';
import { buildRoll } from './ui/grid.js';
import { buildSteps } from './ui/steps.js';
import { buildKeys } from './ui/keys.js';
import { Knob } from './ui/knobs.js';
import { Visualizer } from './ui/visualizer.js';
import { PRESETS, clonePattern, emptyPattern, randomPattern } from './data/presets.js';
import { ROWS, clampRow } from './data/notes.js';

const engine = new SynthEngine();
const seq = new Sequencer(engine);

// --- editor: piano roll -----------------------------------------------------

const rollEl = document.getElementById('roll');

function render() {
  roll.render(seq.pattern);
  steps.render(seq.pattern);
}

const roll = buildRoll(rollEl, {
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

// --- machine: step strip ------------------------------------------------------

const stepsEl = document.getElementById('steps');

const steps = buildSteps(stepsEl, {
  onStep(col) {
    const s = seq.pattern[col];
    // toggling on gives the step the last note played live (or C2)
    s.n = s.n === null ? (engine.lastRow ?? 0) : null;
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

// --- machine: knobs ------------------------------------------------------------

function knob(parent, opts) {
  return new Knob(parent, opts);
}

const top = document.getElementById('topknobs');

knob(top, {
  label: 'Cutoff', min: 60, max: 8000, value: engine.params.cutoff, curve: 'exp',
  format: (v) => `${Math.round(v)} Hz`,
  onInput: (v) => engine.setParam('cutoff', v),
});
knob(top, {
  label: 'Resonance', min: 0, max: 20, value: engine.params.reso,
  format: (v) => v.toFixed(1),
  onInput: (v) => engine.setParam('reso', v),
});
knob(top, {
  label: 'Env mod', min: 0, max: 2, value: engine.params.mod,
  format: (v) => v.toFixed(2),
  onInput: (v) => engine.setParam('mod', v),
});
knob(top, {
  label: 'Decay', min: 0.05, max: 0.8, value: engine.params.decay,
  format: (v) => `${Math.round(v * 1000)} ms`,
  onInput: (v) => engine.setParam('decay', v),
});
knob(top, {
  label: 'Drive', min: 0, max: 1, value: engine.params.drive,
  format: (v) => `${Math.round(v * 100)}%`,
  onInput: (v) => engine.setParam('drive', v),
});
knob(top, {
  label: 'Accent', min: 0, max: 1, value: engine.params.accent,
  format: (v) => `${Math.round(v * 100)}%`,
  onInput: (v) => engine.setParam('accent', v),
});

knob(document.getElementById('tempoknob'), {
  label: 'Tempo', min: 50, max: 220, value: seq.bpm,
  format: (v) => `${Math.round(v)} BPM`,
  onInput: (v) => seq.setBpm(v),
});
knob(document.getElementById('volumeknob'), {
  label: 'Volume', min: 0, max: 1, value: engine.params.volume,
  format: (v) => `${Math.round(v * 100)}%`,
  onInput: (v) => engine.setParam('volume', v),
});

// --- machine: switches ------------------------------------------------------------

const runBtn = document.getElementById('runstop');
const waveBtn = document.getElementById('wavebtn');
const subBtn = document.getElementById('subbtn');

function setRunningUI(playing) {
  runBtn.setAttribute('aria-pressed', String(playing));
}

runBtn.addEventListener('click', () => {
  if (seq.playing) {
    seq.stop();
    setRunningUI(false);
  } else {
    seq.start();
    setRunningUI(true);
  }
});

waveBtn.addEventListener('click', () => {
  engine.params.wave = engine.params.wave === 'saw' ? 'sqr' : 'saw';
  const sqr = engine.params.wave === 'sqr';
  waveBtn.setAttribute('aria-pressed', String(sqr));
  const b = waveBtn.querySelector('b');
  if (b) b.textContent = sqr ? 'SQR' : 'SAW';
});

subBtn.addEventListener('click', () => {
  engine.params.sub = !engine.params.sub;
  subBtn.setAttribute('aria-pressed', String(engine.params.sub));
});

// --- transport / presets (editor header) ------------------------------------------------

const presetSel = document.getElementById('preset');
const randomBtn = document.getElementById('random');
const clearBtn = document.getElementById('clear');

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

// --- live keyboard -------------------------------------------------------------------------

const keysEl = document.getElementById('keys');
const keys = buildKeys(keysEl, (row, accent) => {
  engine.noteOn(row, { accent });
  keys.flash(row);
});

// a w s e d f t g y h u j k o l p ; '  ->  chromatic from C3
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
    runBtn.click();
    return;
  }
  const k = e.key.toLowerCase();
  if (k === 'z') { octShift = Math.max(-24, octShift - 12); return; }
  if (k === 'x') { octShift = Math.min(24, octShift + 12); return; }
  if (k in KEYMAP) {
    const row = clampRow(LIVE_BASE + octShift + KEYMAP[k]);
    engine.noteOn(row, { accent: e.shiftKey });
    keys.flash(row);
  }
});

// --- playhead loop ------------------------------------------------------------------------

const scope = new Visualizer(document.getElementById('scope'), engine);

function frame() {
  if (seq.playing) {
    const step = seq.consume();
    if (step !== null) {
      roll.setPlayhead(step);
      steps.setPlayhead(step);
    }
  } else {
    roll.setPlayhead(-1);
    steps.setPlayhead(-1);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// --- boot ---------------------------------------------------------------------------------

seq.pattern = clonePattern(PRESETS[0].steps);
presetSel.value = '0';
render();

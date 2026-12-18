// main.js — turning the pages of the diary: playback, panels, annotations.
//
// One clock drives everything: the day advances at DAYS_PER_SEC × speed, the
// simulation reads the curves for that day, the chart marks the present, and
// the sidebar explains what the person outside would be feeling.

import {
  DAY_MAX, phaseFor, chaptersFor, endingFor, phaseOrder, oxygen, FOOTNOTE,
} from './data.js';
import { createScene } from './scene.js';
import { createTissue } from './tissue.js';
import { createSim } from './sim.js';
import { createChart } from './chart.js';

const DAYS_PER_SEC = 0.55; // at 1×, the whole diary runs in ~25 seconds

const $ = (id) => document.getElementById(id);

const canvas = $('stage');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// --- boot -------------------------------------------------------------------

let scene, tissue, sim, chart;
try {
  scene = createScene(canvas);
  tissue = createTissue();
  scene.scene.add(tissue.group);
  sim = createSim(tissue, scene);
  chart = createChart($('chart'));
} catch (err) {
  console.error('fever diary: WebGL stage unavailable', err);
  document.querySelector('.stage-frame').classList.add('no-gl');
  $('transport').classList.add('hidden');
}

// --- story state --------------------------------------------------------------

// deep links: ?day=7&branch=worsen lands mid-story (and makes testing honest)
const params = new URLSearchParams(location.search);
let day = 0;
let branch = 'recover';
{
  const pBranch = params.get('branch');
  if (pBranch === 'recover' || pBranch === 'worsen' || pBranch === 'memory') branch = pBranch;
  const pDay = Number(params.get('day'));
  if (Number.isFinite(pDay) && params.get('day') !== null) {
    day = Math.max(0, Math.min(DAY_MAX, pDay));
  }
}
let playing = !reduced && day === 0; // a deep link lands paused, to be read first
let speed = 1;
let ended = false;
let currentPhaseId = null;

// --- UI elements --------------------------------------------------------------

const elDay = $('hud-day');
const elPhase = $('hud-phase');
const elStats = $('stat-line');
const elO2 = $('o2-chip');
const elScrub = $('scrub');
const elPlay = $('btn-play');
const elChapters = $('chapters');
const elTitle = $('ph-title');
const elText = $('ph-text');
const elSymptoms = $('symptoms');
const elInside = $('inside');
const elEndcard = $('endcard');
const elNotes = $('footnote');
const annLayer = $('annotations');

elNotes.textContent = FOOTNOTE;

// --- chapters ------------------------------------------------------------------

function buildChapters() {
  elChapters.innerHTML = '';
  for (const ch of chaptersFor(branch)) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chapter';
    b.dataset.day = String(ch.day);
    b.textContent = ch.label;
    b.addEventListener('click', () => jumpTo(ch.day));
    elChapters.appendChild(b);
  }
}

function markChapter() {
  const phase = phaseFor(day, branch);
  for (const b of elChapters.children) {
    b.classList.toggle('on', Number(b.dataset.day) === phase.span[0]);
  }
}

// --- narrative panel -------------------------------------------------------------

function renderPhase() {
  const phase = phaseFor(day, branch);
  if (phase.id === currentPhaseId) return;
  currentPhaseId = phase.id;

  elTitle.textContent = phase.title;
  elText.textContent = phase.text;

  elSymptoms.innerHTML = '';
  for (const [name, meaning] of phase.symptoms) {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = name;
    const p = document.createElement('span');
    p.textContent = meaning;
    li.append(b, p);
    elSymptoms.appendChild(li);
  }

  elInside.innerHTML = '';
  for (const line of phase.inside) {
    const li = document.createElement('li');
    li.textContent = line;
    elInside.appendChild(li);
  }

  // a soft re-entry so the change is felt, not missed
  const panel = $('narrative');
  panel.classList.remove('enter');
  void panel.offsetWidth;
  panel.classList.add('enter');

  markChapter();
}

// --- end card ---------------------------------------------------------------------

function maybeEnd() {
  if (ended || day < DAY_MAX - 0.001) return;
  ended = true;
  playing = false;
  elPlay.textContent = 'Play';
  const end = endingFor(branch);
  $('end-title').textContent = end.title;
  $('end-text').textContent = end.text;
  const actions = $('end-actions');
  actions.innerHTML = '';
  for (const action of end.actions) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'end-action';
    if (action === 'memory') {
      b.textContent = 'Run it again — with memory';
      b.addEventListener('click', () => startBranch('memory'));
    } else if (action === 'worsen') {
      b.textContent = 'See the road it could have taken';
      b.addEventListener('click', () => startBranch('worsen'));
    } else {
      b.textContent = 'Restart the diary';
      b.addEventListener('click', () => startBranch('recover'));
    }
    actions.appendChild(b);
  }
  elEndcard.classList.remove('hidden');
}

// --- transport ---------------------------------------------------------------------

function setPlaying(v) {
  playing = v;
  elPlay.textContent = playing ? 'Pause' : 'Play';
  elPlay.setAttribute('aria-pressed', String(playing));
}

function jumpTo(d) {
  if (!sim) return;
  day = Math.max(0, Math.min(DAY_MAX, d));
  ended = false;
  elEndcard.classList.add('hidden');
  sim.reseed(day);
  currentPhaseId = null; // force the panel to re-render for the new day
  renderPhase();
  syncScrub();
}

function startBranch(b) {
  if (!sim) return;
  branch = b;
  day = 0;
  ended = false;
  currentPhaseId = null;
  elEndcard.classList.add('hidden');
  sim.day = 0;
  sim.setBranch(b); // reseeds at day 0 under the new ending
  renderPhase();
  buildChapters();
  syncScrub();
  setPlaying(!reduced);
  document.querySelectorAll('.outcome button').forEach((btn) => {
    btn.classList.toggle('on', btn.dataset.outcome === b);
  });
}

function syncScrub() {
  elScrub.value = String(day);
  elScrub.style.setProperty('--fill', `${(day / DAY_MAX) * 100}%`);
}

elPlay.addEventListener('click', () => {
  if (ended) { startBranch(branch); return; }
  setPlaying(!playing);
});
$('btn-restart').addEventListener('click', () => startBranch(branch));

elScrub.addEventListener('input', () => {
  jumpTo(Number(elScrub.value));
});

document.querySelectorAll('.speeds button').forEach((btn) => {
  btn.addEventListener('click', () => {
    speed = Number(btn.dataset.speed);
    document.querySelectorAll('.speeds button').forEach((b) => b.classList.toggle('on', b === btn));
  });
});

document.querySelectorAll('.outcome button').forEach((btn) => {
  btn.addEventListener('click', () => startBranch(btn.dataset.outcome));
});

// keyboard: space plays, arrows turn the days, R restarts
document.addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement && e.target.type === 'range' &&
      (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) return; // let the scrubber have them
  if (e.code === 'Space') {
    e.preventDefault();
    elPlay.click();
  } else if (e.code === 'ArrowRight') {
    jumpTo(day + 0.5);
  } else if (e.code === 'ArrowLeft') {
    jumpTo(day - 0.5);
  } else if (e.code === 'KeyR') {
    startBranch(branch);
  }
});

// --- annotations ---------------------------------------------------------------------

const annPool = [makeTag(), makeTag()];
function makeTag() {
  const el = document.createElement('div');
  el.className = 'annotation';
  annLayer.appendChild(el);
  return { el, text: '' };
}

const projV = { x: 0, y: 0 };
function updateAnnotations() {
  const anchors = sim ? sim.anchors() : [];
  for (let i = 0; i < annPool.length; i++) {
    const tag = annPool[i];
    const a = anchors[i];
    if (!a || !scene) { tag.el.style.display = 'none'; continue; }
    const p = a.get();
    if (!p) { tag.el.style.display = 'none'; continue; }
    // world → screen
    const v = p.clone().project(scene.camera);
    if (v.z > 1) { tag.el.style.display = 'none'; continue; }
    const w = canvas.clientWidth, h = canvas.clientHeight;
    projV.x = (v.x * 0.5 + 0.5) * w;
    projV.y = (-v.y * 0.5 + 0.5) * h;
    if (tag.text !== a.text) {
      tag.text = a.text;
      tag.el.textContent = a.text;
    }
    // keep the whole tag on the frame, measured after the text is set
    const half = tag.el.offsetWidth / 2 + 10;
    const cx = Math.max(half, Math.min(w - half, projV.x));
    const cy = Math.max(34, Math.min(h - 12, projV.y));
    tag.el.style.display = 'block';
    tag.el.style.transform = `translate(${Math.round(cx)}px, ${Math.round(cy)}px) translate(-50%, -140%)`;
  }
}

// --- the clock -------------------------------------------------------------------------

let last = performance.now();
let statTimer = 0;

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!scene) return;

  if (playing && !ended) {
    day += dt * DAYS_PER_SEC * speed;
    if (day >= DAY_MAX) {
      day = DAY_MAX;
      syncScrub();
    }
    sim.day = day;
    sim.update(dt);
    renderPhase();
    syncScrub();
    maybeEnd();
  } else {
    // paused: the room keeps breathing, the story does not move
    sim.update(0);
    if (day >= DAY_MAX - 0.001) maybeEnd(); // a deep link to the last day still ends
  }

  scene.updateCamera(dt, now);
  scene.render();
  chart.render(day, branch);
  updateAnnotations();

  // HUD
  elDay.textContent = day.toFixed(1);
  elPhase.textContent = phaseFor(day, branch).title;
  elO2.classList.toggle('hidden', !(branch === 'worsen' && day > 4.5));
  if (branch === 'worsen' && day > 4.5) {
    elO2.textContent = `SpO₂ ${Math.round(oxygen(day, branch))}%`;
    elO2.classList.toggle('low', oxygen(day, branch) < 92);
  }
  statTimer += dt;
  if (statTimer > 0.2) {
    statTimer = 0;
    updateStats();
  }
}

function updateStats() {
  const c = sim.counts();
  elStats.textContent =
    `virus ×${c.viruses} · infected cells ×${c.infected} · immune cells ×${c.agents} · antibodies ×${c.antibodies}`;
}

// --- go -------------------------------------------------------------------------------

buildChapters();
document.querySelectorAll('.outcome button').forEach((btn) => {
  btn.classList.toggle('on', btn.dataset.outcome === branch);
});
if (scene && tissue && sim) {
  sim.day = day;
  sim.setBranch(branch); // reseed at this day under the right ending
  renderPhase();
  setPlaying(playing);
  syncScrub();
  updateStats();
  requestAnimationFrame(frame);
}
// main.js — turn the pages: build the contents, load the plates, wire the controls.

import { ENTRIES, PARTS } from './data.js';
import { makeKit } from './materials.js';
import { VIRUS_BUILDERS } from './viruses.js';
import { buildMolecule, moleculeStats } from './molecules.js';
import { createStage } from './scene.js';

const $ = (id) => document.getElementById(id);

function buildModel(entry) {
  const kit = makeKit();
  if (entry.kind === 'molecule') return buildMolecule(entry.model, kit);
  return VIRUS_BUILDERS[entry.model](kit);
}

/* ---------------- contents ---------------- */

function renderContents() {
  for (const part of PARTS) {
    const ol = $(part.listId);
    ENTRIES.forEach((entry, i) => {
      if (entry.kind !== part.kind) return;
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      const rn = document.createElement('span');
      rn.className = 'rn';
      rn.textContent = entry.plate;
      const nm = document.createElement('span');
      nm.className = 'nm';
      nm.textContent = entry.name;
      const lead = document.createElement('span');
      lead.className = 'lead';
      const sz = document.createElement('span');
      sz.className = 'sz';
      sz.textContent = entry.scale;
      btn.append(rn, nm, lead, sz);
      btn.addEventListener('click', () => select(i));
      li.appendChild(btn);
      ol.appendChild(li);
      entry._btn = btn;
    });
  }
}

/* ---------------- the plate ---------------- */

let stage = null;
let active = -1;
let rotating = true;
let wire = false;

function select(i) {
  if (i === active || !ENTRIES[i]) return;
  active = i;
  const e = ENTRIES[i];

  for (const [k, x] of ENTRIES.entries()) {
    if (x._btn) x._btn.classList.toggle('active', k === i);
    if (x._btn) x._btn.setAttribute('aria-current', k === i ? 'true' : 'false');
  }

  $('plate-no').textContent = e.plate;
  $('plate-mag').textContent = e.mag;
  $('scale-label').textContent = e.scale;
  $('fig').textContent = `fig. ${i + 1}`;
  $('cap-name').textContent = e.name;
  $('cap-sub').textContent = e.sub;
  $('cap-blurb').textContent = e.blurb;
  $('cap-note').textContent = e.note;

  const dl = $('cap-specs');
  dl.textContent = '';
  for (const [label, value] of e.specs) {
    const dt = document.createElement('dt');
    dt.textContent = label;
    const dd = document.createElement('dd');
    dd.textContent = value;
    dl.append(dt, dd);
  }
  if (e.kind === 'molecule') {
    const s = moleculeStats(e.model);
    const dt = document.createElement('dt');
    dt.textContent = 'Specimen';
    const dd = document.createElement('dd');
    dd.textContent = `${s.atoms} atoms · ${s.bonds} bonds`;
    dl.append(dt, dd);
  }

  // a quiet fade on the caption, like a page being turned
  const cap = $('caption');
  if (cap.animate) {
    cap.animate(
      [
        { opacity: 0.25, transform: 'translateY(5px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 380, easing: 'ease-out' },
    );
  }

  if (stage) stage.setModel(buildModel(e));

  // X-ray resets with every new plate
  wire = false;
  updateButtons();
}

function updateButtons() {
  $('btn-rotate').innerHTML = `Rotate — <span class="state">${rotating ? 'on' : 'off'}</span>`;
  $('btn-wire').innerHTML = `X-ray — <span class="state">${wire ? 'on' : 'off'}</span>`;
}

/* ---------------- boot ---------------- */

renderContents();

try {
  stage = createStage($('stage'));
} catch (err) {
  console.error('WebGL unavailable:', err);
  document.querySelector('.plate-frame').classList.add('no-webgl');
}

if (stage) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  rotating = !prefersReduced;
  stage.controls.autoRotate = rotating;

  $('btn-rotate').addEventListener('click', () => {
    rotating = !rotating;
    stage.controls.autoRotate = rotating;
    updateButtons();
  });
  $('btn-wire').addEventListener('click', () => {
    wire = !wire;
    stage.setWireframe(wire);
    updateButtons();
  });
  $('btn-reset').addEventListener('click', () => stage.resetView());

  window.addEventListener('keydown', (ev) => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (ev.key === 'ArrowDown' || ev.key === 'j') {
      select((active + 1) % ENTRIES.length);
      ev.preventDefault();
    } else if (ev.key === 'ArrowUp' || ev.key === 'k') {
      select((active - 1 + ENTRIES.length) % ENTRIES.length);
      ev.preventDefault();
    } else if (ev.key === 'r' || ev.key === 'R') {
      stage.resetView();
    }
  });

  updateButtons();
  select(0);
}
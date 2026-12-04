// Piano-roll style step grid: 24 note rows x 16 steps, plus the
// ACCENT / SLIDE toggle rows underneath, like the 303's step buttons.

import { ROWS, labelFor } from '../data/notes.js';
import { STEPS } from '../data/presets.js';

/**
 * Build the note roll inside `container`.
 * @param {object} handlers { onNote(col,row), onAccent(col), onSlide(col) }
 */
export function buildRoll(container, handlers) {
  container.innerHTML = '';
  const cells = []; // cells[row][col]

  const frag = document.createDocumentFragment();
  for (let r = ROWS - 1; r >= 0; r--) {
    const row = document.createElement('div');
    row.className = 'row' + (r % 12 === 0 ? ' row-c' : '');
    const lab = document.createElement('div');
    lab.className = 'rowlabel';
    lab.textContent = labelFor(r);
    row.appendChild(lab);

    const rowCells = [];
    for (let c = 0; c < STEPS; c++) {
      const cell = document.createElement('button');
      cell.className = 'cell';
      cell.type = 'button';
      cell.dataset.row = String(r);
      cell.dataset.col = String(c);
      cell.setAttribute('aria-label', `${labelFor(r)} step ${c + 1}`);
      const span = document.createElement('span');
      cell.appendChild(span);
      row.appendChild(cell);
      rowCells.push(cell);
    }
    cells[r] = rowCells;
    frag.appendChild(row);
  }
  container.appendChild(frag);

  // --- interaction -------------------------------------------------------
  // click/tap: place note (toggle off if it's already the step's note)
  // drag:      paint notes
  // shift:     toggle slide on the step
  // rightclick: toggle accent on the step

  let painting = false;
  let paintRow = null;

  container.addEventListener('pointerdown', (e) => {
    const cell = e.target.closest('.cell');
    if (!cell) return;
    e.preventDefault();
    const col = Number(cell.dataset.col);
    if (e.shiftKey) {
      handlers.onSlide(col);
      return;
    }
    painting = true;
    paintRow = Number(cell.dataset.row);
    handlers.onNote(col, paintRow);
    try { container.setPointerCapture(e.pointerId); } catch { /* ok */ }
  });

  container.addEventListener('pointermove', (e) => {
    if (!painting) return;
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const cell = el && el.closest('.cell');
    if (!cell || !container.contains(cell)) return;
    handlers.onNote(Number(cell.dataset.col), paintRow);
  });

  window.addEventListener('pointerup', () => { painting = false; });

  container.addEventListener('contextmenu', (e) => {
    const cell = e.target.closest('.cell');
    if (!cell) return;
    e.preventDefault();
    handlers.onAccent(Number(cell.dataset.col));
  });

  // --- playhead -----------------------------------------------------------

  let phCol = -1;
  function setPlayhead(col) {
    if (col === phCol) return;
    if (phCol >= 0) {
      for (let r = 0; r < ROWS; r++) cells[r][phCol].classList.remove('ph');
    }
    phCol = col;
    if (phCol >= 0) {
      for (let r = 0; r < ROWS; r++) cells[r][phCol].classList.add('ph');
    }
  }

  return {
    render(pattern) {
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < STEPS; c++) {
          const cell = cells[r][c];
          const s = pattern[c];
          const on = s.n === r;
          cell.classList.toggle('on', on);
          cell.classList.toggle('acc', on && s.a);
          cell.classList.toggle('slide', on && s.s);
          cell.firstChild.textContent = on ? labelFor(r) : '';
        }
      }
    },
    setPlayhead,
  };
}

/**
 * Build one row of 16 small toggle buttons (ACCENT or SLIDE).
 * @param {string} cls 'accbtn' or 'sldbtn'
 */
export function buildStepRow(container, label, cls, onToggle) {
  container.innerHTML = '';
  const lab = document.createElement('div');
  lab.className = 'rowlabel';
  lab.textContent = label;
  container.appendChild(lab);

  const btns = [];
  for (let c = 0; c < STEPS; c++) {
    const b = document.createElement('button');
    b.className = `stepbtn ${cls}`;
    b.type = 'button';
    b.setAttribute('aria-label', `${label} step ${c + 1}`);
    b.addEventListener('click', () => onToggle(c));
    container.appendChild(b);
    btns.push(b);
  }

  const key = cls === 'accbtn' ? 'a' : 's';
  return {
    render(pattern) {
      btns.forEach((b, c) => b.classList.toggle('on', pattern[c][key]));
    },
  };
}

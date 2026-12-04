// Mini piano keyboard for live playing (and accented notes with shift).

import { ROWS, labelFor } from '../data/notes.js';

const BLACK = new Set([1, 3, 6, 8, 10]);

/**
 * @param {HTMLElement} container
 * @param {function} onKey (row, accent) => void
 */
export function buildKeys(container, onKey) {
  container.innerHTML = '';
  const buttons = [];

  const whites = [];
  for (let r = 0; r < ROWS; r++) if (!BLACK.has(r % 12)) whites.push(r);

  for (const r of whites) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'key white';
    b.dataset.row = String(r);
    b.setAttribute('aria-label', labelFor(r));
    b.addEventListener('pointerdown', (e) => onKey(r, e.shiftKey));
    container.appendChild(b);
    buttons[r] = b;
  }

  const n = whites.length;
  for (let r = 0; r < ROWS; r++) {
    if (!BLACK.has(r % 12)) continue;
    let wi = 0;
    for (let q = 0; q < r; q++) if (!BLACK.has(q % 12)) wi++;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'key black';
    b.dataset.row = String(r);
    b.style.left = `${((wi + 0.5) / n) * 100}%`;
    b.style.transform = 'translateX(-50%)';
    b.style.width = `${(0.62 / n) * 100}%`;
    b.setAttribute('aria-label', labelFor(r));
    b.addEventListener('pointerdown', (e) => onKey(r, e.shiftKey));
    container.appendChild(b);
    buttons[r] = b;
  }

  return {
    /** Momentarily light the key for a played note. */
    flash(row, ms = 160) {
      const b = buttons[row];
      if (!b) return;
      b.classList.add('lit');
      setTimeout(() => b.classList.remove('lit'), ms);
    },
  };
}

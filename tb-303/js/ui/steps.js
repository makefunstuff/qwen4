// Hardware-style step strip: ACCENT row, SLIDE row and the 16 step buttons,
// each with an LED. The playhead flashes the LED of the current step.

import { STEPS } from '../data/presets.js';

/**
 * @param {HTMLElement} container
 * @param {object} handlers { onStep(col), onAccent(col), onSlide(col) }
 */
export function buildSteps(container, { onStep, onAccent, onSlide }) {
  container.innerHTML = '';

  function makeRow(label, cls, handler) {
    const row = document.createElement('div');
    row.className = 'srow';
    const lab = document.createElement('span');
    lab.className = 'slabel';
    lab.textContent = label;
    row.appendChild(lab);
    const btns = [];
    for (let c = 0; c < STEPS; c++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = cls;
      b.setAttribute('aria-label', `${label} step ${c + 1}`);
      const led = document.createElement('i');
      led.className = 'led';
      b.appendChild(led);
      b.addEventListener('click', () => handler(c));
      row.appendChild(b);
      btns.push(b);
    }
    container.appendChild(row);
    return btns;
  }

  const accBtns = makeRow('ACCENT', 'abtn acc', onAccent);
  const sldBtns = makeRow('SLIDE', 'abtn sld', onSlide);
  const stepBtns = makeRow('STEP', 'sbtn', onStep);

  let ph = -1;

  return {
    render(pattern) {
      for (let c = 0; c < STEPS; c++) {
        accBtns[c].classList.toggle('on', pattern[c].a);
        sldBtns[c].classList.toggle('on', pattern[c].s);
        stepBtns[c].classList.toggle('on', pattern[c].n !== null);
      }
    },
    setPlayhead(col) {
      if (col === ph) return;
      if (ph >= 0) stepBtns[ph].classList.remove('ph');
      ph = col;
      if (ph >= 0) stepBtns[ph].classList.add('ph');
    },
  };
}

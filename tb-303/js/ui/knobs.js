// Rotary knob control: drag up/down (or scroll) to change, double-click to reset.

export class Knob {
  constructor(parent, opts) {
    this.min = opts.min;
    this.max = opts.max;
    this.value = opts.value;
    this.def = opts.value;
    this.exp = opts.curve === 'exp';
    this.format = opts.format || ((v) => v.toFixed(2));
    this.onInput = opts.onInput || (() => {});

    this.el = document.createElement('div');
    this.el.className = 'knob';
    this.el.innerHTML =
      '<div class="dial"><div class="ind"></div></div>' +
      `<div class="klabel">${opts.label}</div>` +
      '<div class="kvalue"></div>';
    this.ind = this.el.querySelector('.ind');
    this.readout = this.el.querySelector('.kvalue');
    parent.appendChild(this.el);

    let dragging = false;
    let startY = 0;
    let startNorm = 0;

    this.el.addEventListener('pointerdown', (e) => {
      dragging = true;
      startY = e.clientY;
      startNorm = this.toNorm(this.value);
      this.el.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    this.el.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = startY - e.clientY;
      this.set(this.fromNorm(startNorm + dy / 160), true);
    });
    this.el.addEventListener('pointerup', () => { dragging = false; });
    this.el.addEventListener('wheel', (e) => {
      e.preventDefault();
      const step = (e.deltaY < 0 ? 1 : -1) * 0.04;
      this.set(this.fromNorm(this.toNorm(this.value) + step), true);
    }, { passive: false });
    this.el.addEventListener('dblclick', () => this.set(this.def, true));

    this.render();
  }

  toNorm(v) {
    if (this.exp) return Math.log(v / this.min) / Math.log(this.max / this.min);
    return (v - this.min) / (this.max - this.min);
  }

  fromNorm(n) {
    n = Math.max(0, Math.min(1, n));
    if (this.exp) return this.min * Math.pow(this.max / this.min, n);
    return this.min + n * (this.max - this.min);
  }

  set(v, fire) {
    this.value = Math.max(this.min, Math.min(this.max, v));
    this.render();
    if (fire) this.onInput(this.value);
  }

  render() {
    const deg = -135 + 270 * this.toNorm(this.value);
    this.ind.style.transform = `rotate(${deg}deg)`;
    this.readout.textContent = this.format(this.value);
  }
}

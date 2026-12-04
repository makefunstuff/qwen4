// Phosphor-green oscilloscope fed by the engine's analyser node.

export class Visualizer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.engine = engine;
    this.g2d = canvas.getContext('2d');
    this.data = null;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    const loop = () => {
      this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  resize() {
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    this.canvas.width = Math.max(1, Math.round(rect.width * dpr));
    this.canvas.height = Math.max(1, Math.round(rect.height * dpr));
    this.g2d.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = rect.width;
    this.h = rect.height;
  }

  draw() {
    const g = this.g2d;
    const { w, h } = this;
    g.clearRect(0, 0, w, h);

    // faint grid
    g.strokeStyle = 'rgba(61, 255, 122, 0.06)';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = 0; x <= w; x += 40) { g.moveTo(x, 0); g.lineTo(x, h); }
    for (let y = 0; y <= h; y += 24) { g.moveTo(0, y); g.lineTo(w, y); }
    g.stroke();

    // center line
    g.strokeStyle = 'rgba(61, 255, 122, 0.15)';
    g.beginPath();
    g.moveTo(0, h / 2);
    g.lineTo(w, h / 2);
    g.stroke();

    const analyser = this.engine.analyser;
    if (!analyser) {
      // flat idle line
      g.strokeStyle = 'rgba(61, 255, 122, 0.35)';
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(0, h / 2);
      g.lineTo(w, h / 2);
      g.stroke();
      return;
    }

    if (!this.data || this.data.length !== analyser.fftSize) {
      this.data = new Uint8Array(analyser.fftSize);
    }
    analyser.getByteTimeDomainData(this.data);

    g.strokeStyle = '#3dff7a';
    g.lineWidth = 1.8;
    g.shadowColor = 'rgba(61, 255, 122, 0.9)';
    g.shadowBlur = 10;
    g.beginPath();
    const n = this.data.length;
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * w;
      const y = (this.data[i] / 255) * h;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
    g.shadowBlur = 0;
  }
}

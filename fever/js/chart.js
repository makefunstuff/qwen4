// chart.js — the two-dimensional half of the story: viral load, immune
// response and inflammation drawn against the day, with the present marked.
//
// The faint full curves show what the story *can* do; the bright part is the
// part that has happened. Same functions as the simulation — no disagreement
// is possible between the scene and the graph.

import { DAY_MAX, viralLoad, immune, inflammation, oxygen, clamp } from './data.js';

const COLORS = {
  viral: '#e05545',
  immune: '#58b368',
  infl: '#e8a13c',
  o2: '#7fb4d9',
  grid: 'rgba(232, 214, 196, 0.10)',
  axis: 'rgba(232, 214, 196, 0.35)',
  text: 'rgba(232, 214, 196, 0.55)',
  marker: 'rgba(240, 226, 208, 0.85)',
};

export function createChart(canvas) {
  const ctx = canvas.getContext('2d');
  const PAD = { l: 34, r: 12, t: 12, b: 22 };

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  new ResizeObserver(resize).observe(canvas);
  resize();

  function x(day, w) { return PAD.l + (day / DAY_MAX) * (w - PAD.l - PAD.r); }
  function y(v, h) { return PAD.t + (1 - v) * (h - PAD.t - PAD.b); }

  function drawCurve(fn, day, branch, w, h, color, bright) {
    ctx.beginPath();
    const steps = Math.max(2, Math.floor((w - PAD.l - PAD.r) / 2));
    for (let i = 0; i <= steps; i++) {
      const d = (i / steps) * day;
      const px = x(d, w), py = y(clamp(fn(d, branch), 0, 1), h);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = color;
    ctx.globalAlpha = bright;
    ctx.lineWidth = bright > 0.9 ? 2 : 1;
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function render(day, branch) {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    ctx.clearRect(0, 0, w, h);

    // grid: every 2 days
    ctx.strokeStyle = COLORS.grid;
    ctx.lineWidth = 1;
    ctx.font = '10px "IBM Plex Mono", monospace';
    ctx.fillStyle = COLORS.text;
    for (let d = 0; d <= DAY_MAX; d += 2) {
      const px = x(d, w);
      ctx.beginPath();
      ctx.moveTo(px + 0.5, PAD.t);
      ctx.lineTo(px + 0.5, h - PAD.b);
      ctx.stroke();
      ctx.fillText(String(d), px - 3, h - PAD.b + 14);
    }
    ctx.strokeStyle = COLORS.axis;
    ctx.beginPath();
    ctx.moveTo(PAD.l, h - PAD.b + 0.5);
    ctx.lineTo(w - PAD.r, h - PAD.b + 0.5);
    ctx.stroke();

    // faint futures, bright presents
    const curves = [
      [viralLoad, COLORS.viral],
      [immune, COLORS.immune],
      [inflammation, COLORS.infl],
    ];
    for (const [fn, color] of curves) {
      // the whole possible story, faint
      ctx.beginPath();
      const steps = Math.max(2, Math.floor((w - PAD.l - PAD.r) / 2));
      for (let i = 0; i <= steps; i++) {
        const d = (i / steps) * DAY_MAX;
        const px = x(d, w), py = y(clamp(fn(d, branch), 0, 1), h);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.globalAlpha = 1;
      drawCurve(fn, day, branch, w, h, color, 0.95);
    }

    // oxygen, only when it matters (the worsening branch, from day ~5)
    if (branch === 'worsen' && day > 4.5) {
      ctx.beginPath();
      const steps = 60;
      for (let i = 0; i <= steps; i++) {
        const d = 4.5 + (i / steps) * (day - 4.5);
        const o2 = clamp((oxygen(d, branch) - 80) / 20, 0, 1); // 80–100% → 0–1
        const px = x(d, w), py = y(o2, h);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = COLORS.o2;
      ctx.globalAlpha = 0.8;
      ctx.setLineDash([4, 3]);
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // the present
    const px = x(day, w);
    ctx.strokeStyle = COLORS.marker;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 0.5, PAD.t);
    ctx.lineTo(px + 0.5, h - PAD.b);
    ctx.stroke();
    ctx.fillStyle = COLORS.marker;
    ctx.beginPath();
    ctx.arc(px, PAD.t - 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  return { render, resize };
}
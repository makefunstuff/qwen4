/* THE PLAY ARCHIVE — Rules of Play
 * Plate drawings. Schematic line work on paper; each scene takes
 * (ctx, w, h, t, milestone, P) with P = { INK, SOFT, FAINT, RED, BLUE, mono }.
 * Coordinates are proportional to the canvas so plates scale to any width.
 */
(() => {
  'use strict';

  const SCENES = (window.SCENES = {});

  // ---------------- shared helpers ----------------
  let P = {};

  function stroke(ctx, color, lw) {
    ctx.strokeStyle = color || P.INK;
    ctx.lineWidth = lw || 1.4;
  }
  function box(ctx, x, y, w, h) { ctx.strokeRect(x, y, w, h); }
  function fillRect(ctx, color) { return (x, y, w, h) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); }; }
  function dot(ctx, x, y, r, color) { ctx.fillStyle = color || P.INK; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
  function circle(ctx, x, y, r, color, lw) { stroke(ctx, color, lw); ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke(); }
  function line(ctx, x1, y1, x2, y2, color, lw) { stroke(ctx, color, lw); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  function dashed(ctx, on) { ctx.setLineDash(on ? [4, 4] : []); }
  function poly(ctx, pts, close) {
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
    if (close) ctx.closePath();
    ctx.stroke();
  }

  function txt(ctx, x, y, s, o) {
    o = o || {};
    const S = o.ns || 1;
    ctx.fillStyle = o.c || P.INK;
    ctx.font = `${o.it ? 'italic ' : ''}${(o.sz || 11) * S}px "IBM Plex Mono", monospace`;
    ctx.textAlign = o.al || 'left';
    ctx.textBaseline = o.bl || 'middle';
    ctx.fillText(s, x, y);
  }

  // small leader: dot at (ax,ay) → elbow → label at (lx,ly)
  function lead(ctx, ax, ay, lx, ly, s, o) {
    o = o || {};
    stroke(ctx, o.c || P.SOFT, 1);
    dashed(ctx, o.dash);
    ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(lx, ly); ctx.stroke();
    dashed(ctx, false);
    dot(ctx, ax, ay, 2, o.c || P.SOFT);
    txt(ctx, lx + (o.al === 'right' ? -6 : 6), ly, s, { c: o.c || P.SOFT, sz: o.sz || 10, al: o.al || 'left' });
  }

  function arrow(ctx, x1, y1, x2, y2, o) {
    o = o || {};
    stroke(ctx, o.c || P.INK, o.lw || 1.4);
    dashed(ctx, o.dash);
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    dashed(ctx, false);
    const a = Math.atan2(y2 - y1, x2 - x1);
    const s = o.head || 6;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - s * Math.cos(a - 0.5), y2 - s * Math.sin(a - 0.5));
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - s * Math.cos(a + 0.5), y2 - s * Math.sin(a + 0.5));
    ctx.stroke();
  }

  // a tiny stick figure
  function figure(ctx, x, y, s, color) {
    stroke(ctx, color || P.INK, 1.4);
    ctx.beginPath(); ctx.arc(x, y - s * 1.9, s * 0.42, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - s * 1.5); ctx.lineTo(x, y - s * 0.4);
    ctx.moveTo(x, y - s * 0.4); ctx.lineTo(x - s * 0.45, y);
    ctx.moveTo(x, y - s * 0.4); ctx.lineTo(x + s * 0.45, y);
    ctx.moveTo(x - s * 0.7, y - s * 1.15); ctx.lineTo(x + s * 0.7, y - s * 1.15);
    ctx.stroke();
  }

  // a hatched rectangle (no-go zones, fog of war)
  function hatch(ctx, x, y, w, h, gap, color) {
    ctx.save();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    stroke(ctx, color || P.FAINT, 1);
    for (let i = -h; i < w; i += gap || 6) {
      ctx.beginPath(); ctx.moveTo(x + i, y + h); ctx.lineTo(x + i + h, y); ctx.stroke();
    }
    ctx.restore();
  }

  // the plate ground rules: registration corners + hairline grid
  function ground(ctx, w, h) {
    ctx.strokeStyle = 'rgba(36,31,22,0.05)';
    ctx.lineWidth = 1;
    for (let gx = 34; gx < w - 16; gx += 34) { ctx.beginPath(); ctx.moveTo(gx, 12); ctx.lineTo(gx, h - 12); ctx.stroke(); }
    for (let gy = 34; gy < h - 16; gy += 34) { ctx.beginPath(); ctx.moveTo(12, gy); ctx.lineTo(w - 12, gy); ctx.stroke(); }
    stroke(ctx, P.INK, 1);
    const c = 9, m = 8;
    [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x - c * sx, y); ctx.lineTo(x + c * sx, y);
      ctx.moveTo(x, y - c * sy); ctx.lineTo(x, y + c * sy);
      ctx.stroke();
    });
  }

  function screenFrame(ctx, x, y, w, h) {
    stroke(ctx, P.INK, 1.4);
    box(ctx, x, y, w, h);
    stroke(ctx, P.SOFT, 1);
    box(ctx, x + 5, y + 5, w - 10, h - 10);
  }

  // stamp — a red rubber-stamp label
  function stamp(ctx, x, y, s, rot) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot || -0.06);
    ctx.font = '500 13px "IBM Plex Mono", monospace';
    const w = ctx.measureText(s).width + 16;
    stroke(ctx, P.RED, 1.6);
    box(ctx, -w / 2, -12, w, 24);
    txt(ctx, 0, 0, s, { c: P.RED, sz: 13, al: 'center' });
    ctx.restore();
  }

  // bounce helper: ping-pong 0..1
  const ping = (t, p) => { const x = (t / p) % 2; return x < 1 ? x : 2 - x; };

  // ==================================================================
  // I — THE HIGH SCORE
  // ==================================================================
  SCENES['high-score'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    if (m === 0) { // Space Invaders
      const ox = w * 0.16, oy = h * 0.2;
      const sway = Math.sin(t * 1.6) * w * 0.012;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
        const x = ox + c * w * 0.085 + sway, y = oy + r * h * 0.13;
        stroke(ctx, P.INK, 1.4);
        box(ctx, x, y, w * 0.045, h * 0.055);
        ctx.beginPath(); ctx.moveTo(x + w * 0.01, y + h * 0.055); ctx.lineTo(x + w * 0.01, y + h * 0.075);
        ctx.moveTo(x + w * 0.035, y + h * 0.055); ctx.lineTo(x + w * 0.035, y + h * 0.075); ctx.stroke();
      }
      // cannon
      const cx = w * 0.5 + Math.sin(t * 0.9) * w * 0.18;
      stroke(ctx, P.INK, 1.6);
      ctx.beginPath(); ctx.moveTo(cx - w * 0.03, h * 0.8); ctx.lineTo(cx + w * 0.03, h * 0.8); ctx.lineTo(cx + w * 0.012, h * 0.76); ctx.lineTo(cx - w * 0.012, h * 0.76); ctx.closePath(); ctx.stroke();
      // the HI score
      txt(ctx, w * 0.8, h * 0.13, 'HI 99990', { c: P.RED, sz: 15 * S, al: 'right' });
      lead(ctx, w * 0.79, h * 0.15, w * 0.95, h * 0.3, 'the machine remembers', { al: 'right' });
      txt(ctx, w * 0.16, h * 0.92, 'PLAYER 1 — SCORE 0', { sz: 11 * S, c: P.SOFT });
    }

    if (m === 1) { // Phoenix: initials
      screenFrame(ctx, w * 0.2, h * 0.14, w * 0.6, h * 0.62);
      txt(ctx, w * 0.5, h * 0.24, 'H I G H   S C O R E S', { sz: 13 * S, al: 'center' });
      ['AAA 25600', 'BBB 19800', 'CCC 17250'].forEach((s, i) =>
        txt(ctx, w * 0.5, h * (0.36 + i * 0.1), s, { sz: 12 * S, al: 'center', c: P.SOFT }));
      const caret = Math.floor(t * 2) % 2 ? '█' : '_';
      txt(ctx, w * 0.5, h * 0.62, 'YOU — ' + caret, { sz: 13 * S, al: 'center', c: P.RED });
      lead(ctx, w * 0.5, h * 0.62, w * 0.24, h * 0.86, 'fame gets a spelling');
      txt(ctx, w * 0.5, h * 0.9, 'CREDIT: PHOENIX, AMUSE WEST — 1980', { sz: 10 * S, al: 'center', c: P.FAINT });
    }

    if (m === 2) { // Gamerscore
      const cols = 4, rows = 2, cw = w * 0.13, ch = h * 0.19, gx = w * 0.02;
      const ox = w * 0.5 - (cols * cw + (cols - 1) * gx) / 2, oy = h * 0.24;
      for (let i = 0; i < cols * rows; i++) {
        const x = ox + (i % cols) * (cw + gx), y = oy + Math.floor(i / cols) * (ch + gx);
        box(ctx, x, y, cw, ch);
        const done = i < 4 + (Math.floor(t) % 2);
        if (done) {
          line(ctx, x + cw * 0.3, y + ch * 0.55, x + cw * 0.46, y + ch * 0.72, P.RED, 2);
          line(ctx, x + cw * 0.46, y + ch * 0.72, x + cw * 0.72, y + ch * 0.34, P.RED, 2);
        } else stroke(ctx, P.FAINT, 1), circle(ctx, x + cw / 2, y + ch / 2, cw * 0.14);
      }
      txt(ctx, w * 0.5, h * 0.13, 'G: 12,500', { c: P.RED, sz: 15 * S, al: 'center' });
      txt(ctx, w * 0.5, h * 0.9, 'THE BOARD NOW LIVES OUTSIDE THE GAME', { sz: 10 * S, al: 'center', c: P.SOFT });
    }

    if (m === 3) { // Wordle streak
      const cw = w * 0.062, ox = w * 0.5 - 2.5 * cw, oy = h * 0.22;
      const guess = 'PLAYS';
      for (let c = 0; c < 5; c++) {
        box(ctx, ox + c * cw * 1.18, oy, cw, cw);
        txt(ctx, ox + c * cw * 1.18 + cw / 2, oy + cw / 2, guess[c], { sz: 13 * S, al: 'center' });
      }
      for (let c = 0; c < 5; c++) {
        const on = c !== 2 || Math.floor(t) % 2 === 0;
        stroke(ctx, P.INK, 1.4);
        if (on) { ctx.fillStyle = c % 2 ? P.RED : 'rgba(36,31,22,0.12)'; ctx.fillRect(ox + c * cw * 1.18, oy + cw * 1.18, cw, cw); }
        box(ctx, ox + c * cw * 1.18, oy + cw * 1.18, cw, cw);
      }
      txt(ctx, w * 0.5, h * 0.66, 'STREAK 365', { c: P.RED, sz: 16 * S, al: 'center' });
      lead(ctx, w * 0.5, h * 0.7, w * 0.28, h * 0.84, 'score → consequence', { al: 'right' });
    }
  };

  // ==================================================================
  // II — THE POWER-UP
  // ==================================================================
  SCENES['power-up'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    if (m === 0) { // Pac-Man energizer
      const mx = w * 0.2, my = h * 0.18, mw = w * 0.44, mh = h * 0.64;
      stroke(ctx, P.INK, 1.6); dashed(ctx, false);
      ctx.beginPath(); ctx.rect(mx, my, mw, mh); ctx.moveTo(mx + mw * 0.25, my); ctx.lineTo(mx + mw * 0.25, my + mh * 0.35); ctx.lineTo(mx, my + mh * 0.35); ctx.stroke();
      ctx.beginPath(); ctx.rect(mx + mw * 0.55, my + mh * 0.55, mw * 0.3, mh * 0.3); ctx.stroke();
      // pac
      const px = mx + mw * 0.16 + (t * 0.1 % 1) * mw * 0.3, py = my + mh * 0.12;
      const mouth = 0.25 + 0.35 * Math.abs(Math.sin(t * 6));
      ctx.fillStyle = P.INK; ctx.beginPath(); ctx.arc(px, py, w * 0.016, mouth, Math.PI * 2 - mouth); ctx.closePath(); ctx.fill();
      // dots + energizer
      for (let i = 0; i < 6; i++) dot(ctx, mx + mw * 0.5 + i * 7, my + mh * 0.12, 1.4, P.FAINT);
      const r = 4 + Math.sin(t * 4) * 1.6;
      dot(ctx, mx + mw * 0.85, my + mh * 0.75, r, P.RED);
      // ghosts: normal + blue (flips with t)
      const blue = Math.floor(t) % 4 < 2;
      [[mx + mw * 0.7, my + mh * 0.7], [mx + mw * 0.55, my + mh * 0.8]].forEach(([gx, gy], i) => {
        stroke(ctx, blue && i === 0 ? P.BLUE : P.INK, 1.5);
        ctx.beginPath();
        ctx.arc(gx, gy - 5, 8, Math.PI, 0); ctx.lineTo(gx + 8, gy + 6);
        ctx.lineTo(gx + 4, gy + 2); ctx.lineTo(gx, gy + 6); ctx.lineTo(gx - 4, gy + 2); ctx.lineTo(gx - 8, gy + 6);
        ctx.closePath(); ctx.stroke();
      });
      lead(ctx, mx + mw * 0.85, my + mh * 0.75, w * 0.68, h * 0.3, 'the pellet: timed power');
      lead(ctx, mx + mw * 0.62, my + mh * 0.75, w * 0.68, h * 0.42, blue ? 'edible — 4 seconds' : 'the hunter, restored', { c: blue ? P.BLUE : P.SOFT });
    }

    if (m === 1) { // Mario grammar
      const gy = h * 0.72;
      line(ctx, w * 0.08, gy, w * 0.92, gy);
      box(ctx, w * 0.3, gy - h * 0.1, w * 0.06, h * 0.1); // pipe
      box(ctx, w * 0.46, h * 0.26, h * 0.11, h * 0.11); // question block
      txt(ctx, w * 0.46 + h * 0.055, h * 0.26 + h * 0.055, '?', { sz: 13 * S, al: 'center', c: P.RED });
      // mushroom
      const mx = w * 0.68, my = gy - h * 0.06;
      ctx.beginPath(); ctx.arc(mx, my - 8, 13, Math.PI, 0); ctx.stroke();
      line(ctx, mx - 13, my - 8, mx + 13, my - 8);
      line(ctx, mx - 6, my - 8, mx - 6, my); line(ctx, mx + 6, my - 8, mx + 6, my); line(ctx, mx - 6, my, mx + 6, my);
      txt(ctx, mx, my + 12, '+SIZE', { sz: 9 * S, al: 'center', c: P.SOFT });
      // star
      ctx.save(); ctx.translate(w * 0.8, gy - h * 0.3); ctx.rotate(t * 0.6);
      stroke(ctx, P.RED, 1.4); ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI) / 5 - Math.PI / 2, r = i % 2 ? 5 : 12; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
      ctx.closePath(); ctx.stroke(); ctx.restore();
      arrow(ctx, w * 0.55, h * 0.33, mx - 12, my - 14, { dash: true, c: P.SOFT });
      arrow(ctx, w * 0.55, h * 0.3, w * 0.77, gy - h * 0.3, { dash: true, c: P.SOFT });
      txt(ctx, w * 0.5, h * 0.12, 'EACH PICKUP REWRITES A VERB', { sz: 12 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.8, gy - h * 0.38, '×INVINCIBLE', { sz: 9 * S, al: 'center', c: P.RED });
    }

    if (m === 2) { // Doom economy
      const cx = w * 0.5, hy = h * 0.42;
      screenFrame(ctx, w * 0.16, h * 0.12, w * 0.68, h * 0.62);
      [[0.16, 0.12, 0.68, 0.62]].forEach(() => {});
      stroke(ctx, P.INK, 1.2);
      for (let i = 1; i <= 3; i++) {
        const k = i / 3.6, x1 = w * 0.16 + w * 0.34 * k, y1 = h * 0.12 + h * 0.31 * k;
        ctx.strokeRect(w * 0.5 - (w * 0.34 * (1 - k)) - x1 * 0 + x1 - w * 0.34 * (1 - k) * 0, 0, 0, 0);
        ctx.beginPath();
        ctx.moveTo(w * 0.5 - w * 0.34 + x1 - w * 0.16, y1 + 0); ctx.stroke();
      }
      // corridor perspective
      stroke(ctx, P.INK, 1.3);
      ctx.beginPath();
      ctx.moveTo(w * 0.16, h * 0.12); ctx.lineTo(w * 0.42, h * 0.34);
      ctx.moveTo(w * 0.84, h * 0.12); ctx.lineTo(w * 0.58, h * 0.34);
      ctx.moveTo(w * 0.16, h * 0.74); ctx.lineTo(w * 0.42, h * 0.52);
      ctx.moveTo(w * 0.84, h * 0.74); ctx.lineTo(w * 0.58, h * 0.52);
      ctx.moveTo(w * 0.42, h * 0.34); ctx.lineTo(w * 0.58, h * 0.34);
      ctx.moveTo(w * 0.42, h * 0.52); ctx.lineTo(w * 0.58, h * 0.52);
      ctx.stroke();
      // pickups on the floor
      stroke(ctx, P.RED, 1.6);
      box(ctx, w * 0.46, h * 0.56, 14, 10);
      ctx.beginPath(); ctx.moveTo(w * 0.46 + 7, h * 0.56); ctx.lineTo(w * 0.46 + 7, h * 0.56 + 10); ctx.moveTo(w * 0.46, h * 0.56 + 5); ctx.lineTo(w * 0.46 + 14, h * 0.56 + 5); ctx.stroke();
      circle(ctx, w * 0.56, h * 0.6, 6);
      box(ctx, w * 0.62, h * 0.58, 10, 8);
      // HUD
      box(ctx, w * 0.2, h * 0.82, w * 0.6, h * 0.09);
      txt(ctx, w * 0.28, h * 0.865, 'H 100', { sz: 11 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.45, h * 0.865, 'A 50', { sz: 11 * S, al: 'center' });
      txt(ctx, w * 0.62, h * 0.865, 'ARMOR 120', { sz: 11 * S, al: 'center' });
      lead(ctx, w * 0.5, h * 0.6, w * 0.86, h * 0.3, 'pickups as an economy', { al: 'right' });
    }

    if (m === 3) { // Diablo colors
      const items = [
        ['MAGIC', P.BLUE], ['RARE', '#b98a2f'], ['UNIQUE', '#9a7d2f'], ['SET', '#3f7d4e'],
      ];
      txt(ctx, w * 0.5, h * 0.14, 'THE FLOOR LITERALLY GLOWS', { sz: 12 * S, al: 'center', c: P.RED });
      items.forEach((it, i) => {
        const x = w * (0.18 + i * 0.21), y = h * 0.34;
        box(ctx, x, y, w * 0.11, h * 0.14);
        circle(ctx, x + w * 0.055, y + h * 0.07, 7, it[1], 1.6);
        txt(ctx, x + w * 0.055, y + h * 0.2, it[0], { sz: 10 * S, al: 'center', c: it[1] });
      });
      arrow(ctx, w * 0.5, h * 0.62, w * 0.5, h * 0.72, { c: P.SOFT, dash: true });
      txt(ctx, w * 0.5, h * 0.8, 'POWER → POSSESSION → CHASE', { sz: 11 * S, al: 'center' });
      lead(ctx, w * 0.18 + w * 0.055, h * 0.4, w * 0.1, h * 0.86, 'the color IS the value', { c: P.BLUE, al: 'right' });
    }
  };

  // ==================================================================
  // III — THE JUMP
  // ==================================================================
  SCENES['jump'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    const arc = (x0, y0, x1, y1, apex, k) => {
      const pts = [];
      for (let i = 0; i <= 20; i++) {
        const p = i / 20, x = x0 + (x1 - x0) * p;
        const y = y0 + (y1 - y0) * p - apex * 4 * p * (1 - p);
        pts.push([x, y]);
      }
      dashed(ctx, true); stroke(ctx, P.SOFT, 1); ctx.beginPath();
      const kk = k == null ? 1 : k;
      pts.slice(0, Math.floor(pts.length * kk)).forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.stroke(); dashed(ctx, false);
      return pts[Math.min(pts.length - 1, Math.floor(pts.length * (kk || 1)))];
    };

    if (m === 0) { // Donkey Kong
      stroke(ctx, P.INK, 1.6);
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.85); ctx.lineTo(w * 0.85, h * 0.8);
      ctx.moveTo(w * 0.15, h * 0.62); ctx.lineTo(w * 0.9, h * 0.57);
      ctx.moveTo(w * 0.1, h * 0.39); ctx.lineTo(w * 0.85, h * 0.34);
      ctx.stroke();
      // barrels
      const bx = w * 0.2 + ping(t, 6) * w * 0.5;
      circle(ctx, bx, h * 0.575 - 6, 5);
      // the ape
      box(ctx, w * 0.86, h * 0.2, w * 0.06, h * 0.13);
      // jumpman on an arc
      const k = ping(t, 2.4);
      const [jx, jy] = arc(w * 0.2, h * 0.8, w * 0.62, h * 0.55, h * 0.22, k);
      figure(ctx, jx, jy, 8);
      txt(ctx, w * 0.2, h * 0.94, 'THE ONLY VERB: JUMP', { sz: 11 * S, c: P.RED });
      txt(ctx, w * 0.86, h * 0.16, 'JUMP', { sz: 10 * S });
    }

    if (m === 1) { // SMB hold physics
      const gy = h * 0.78;
      line(ctx, w * 0.08, gy, w * 0.92, gy);
      box(ctx, w * 0.62, gy - h * 0.16, w * 0.07, h * 0.16);
      arc(w * 0.16, gy, w * 0.4, gy, h * 0.12);
      arc(w * 0.16, gy, w * 0.66, gy, h * 0.44);
      txt(ctx, w * 0.26, gy - h * 0.16, 'TAP', { sz: 11 * S, al: 'center', c: P.SOFT });
      txt(ctx, w * 0.44, gy - h * 0.5, 'HOLD', { sz: 11 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.16, h * 0.92, 'HEIGHT = BUTTON × TIME — THE JUMP GETS A PHYSICS ENGINE', { sz: 10.5 * S, c: P.SOFT });
    }

    if (m === 2) { // SM64
      // isometric blocks
      const cube = (x, y, s) => {
        stroke(ctx, P.INK, 1.4);
        ctx.beginPath();
        ctx.moveTo(x, y); ctx.lineTo(x + s, y + s * 0.5); ctx.lineTo(x + s, y + s * 1.3); ctx.lineTo(x, y + s * 1.8);
        ctx.lineTo(x - s, y + s * 1.3); ctx.lineTo(x - s, y + s * 0.5); ctx.closePath();
        ctx.moveTo(x - s, y + s * 0.5); ctx.lineTo(x, y + s); ctx.lineTo(x + s, y + s * 0.5);
        ctx.moveTo(x, y + s); ctx.lineTo(x, y + s * 1.8);
        ctx.stroke();
      };
      cube(w * 0.18, h * 0.45, w * 0.06);
      cube(w * 0.52, h * 0.55, w * 0.06);
      cube(w * 0.82, h * 0.3, w * 0.06);
      arc(w * 0.18, h * 0.5, w * 0.52, h * 0.6, h * 0.2);
      arc(w * 0.52, h * 0.6, w * 0.82, h * 0.35, h * 0.34);
      txt(ctx, w * 0.35, h * 0.36, 'LONG JUMP', { sz: 10 * S, al: 'center', c: P.SOFT });
      txt(ctx, w * 0.68, h * 0.18, 'TRIPLE', { sz: 10 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.14, h * 0.9, 'IN 3D THE JUMP IS THE TRAVEL SYSTEM', { sz: 11 * S });
    }

    if (m === 3) { // Celeste
      const gy = h * 0.74;
      line(ctx, w * 0.1, gy, w * 0.5, gy); line(ctx, w * 0.68, gy - h * 0.1, w * 0.9, gy - h * 0.1);
      dashed(ctx, true); stroke(ctx, P.INK, 1.3);
      ctx.beginPath(); ctx.moveTo(w * 0.18, gy);
      ctx.bezierCurveTo(w * 0.3, gy - h * 0.4, w * 0.36, gy - h * 0.42, w * 0.44, gy - h * 0.3);
      ctx.stroke(); dashed(ctx, false);
      // dash burst
      const bx = w * 0.44, by = gy - h * 0.3;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + t;
        line(ctx, bx + Math.cos(a) * 5, by + Math.sin(a) * 5, bx + Math.cos(a) * 10, by + Math.sin(a) * 10, P.RED, 1.4);
      }
      // coyote gap
      dashed(ctx, true); line(ctx, w * 0.5, gy, w * 0.5, gy + 8, P.BLUE, 1);
      line(ctx, w * 0.68, gy - h * 0.1, w * 0.68, gy + 8, P.BLUE, 1); dashed(ctx, false);
      txt(ctx, w * 0.59, gy + h * 0.11, 'COYOTE TIME', { sz: 10 * S, al: 'center', c: P.BLUE });
      txt(ctx, w * 0.18, h * 0.14, 'THE VERB, TUNED UNTIL GENEROUS', { sz: 11 * S, c: P.RED });
    }
  };

  // ==================================================================
  // IV — SCROLLING THE WORLD
  // ==================================================================
  SCENES['scroll'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    if (m === 0) { // Defender
      screenFrame(ctx, w * 0.1, h * 0.3, w * 0.8, h * 0.42);
      // radar
      box(ctx, w * 0.1, h * 0.14, w * 0.8, h * 0.07);
      const rx = w * 0.1 + ping(t, 7) * w * 0.8;
      dot(ctx, rx, h * 0.175, 3, P.RED);
      for (let i = 0; i < 9; i++) dot(ctx, w * 0.12 + i * w * 0.086, h * 0.175, 1.6, P.SOFT);
      lead(ctx, rx, h * 0.175, w * 0.5, h * 0.08, 'the whole world, in miniature');
      // ground line with wrap arrows
      const gy = h * 0.66;
      line(ctx, w * 0.12, gy, w * 0.88, gy);
      arrow(ctx, w * 0.12, gy - 10, w * 0.06, gy - 10);
      arrow(ctx, w * 0.88, gy - 10, w * 0.94, gy - 10);
      txt(ctx, w * 0.5, gy + h * 0.1, 'THE EDGE IS A DOOR, NOT A WALL', { sz: 11 * S, al: 'center', c: P.RED });
      // ship
      ctx.fillStyle = P.INK; ctx.beginPath(); ctx.moveTo(rx - 6, gy - 12); ctx.lineTo(rx + 6, gy - 16); ctx.lineTo(rx - 6, gy - 20); ctx.closePath(); ctx.fill();
    }

    if (m === 1) { // Moon Patrol parallax
      const gy = h * 0.74;
      const off = (t * 60) % 1000;
      // stars
      for (let i = 0; i < 10; i++) dot(ctx, ((i * 97 - off * 0.12) % (w + 40)) - 20 + (w + 40), h * (0.16 + (i % 3) * 0.06), 1.2, P.FAINT);
      for (let i = 0; i < 10; i++) dot(ctx, ((i * 97 - off * 0.12) % (w + 40)), h * (0.16 + (i % 3) * 0.06), 1.2, P.FAINT);
      // far craters
      stroke(ctx, P.FAINT, 1);
      for (let i = 0; i < 5; i++) { const x = ((i * 240 - off * 0.35) % (w + 240)) - 120; ctx.beginPath(); ctx.arc(x, h * 0.62, 26, Math.PI, 0); ctx.stroke(); }
      // near hills
      stroke(ctx, P.SOFT, 1.4);
      for (let i = 0; i < 4; i++) { const x = ((i * 300 - off * 0.7) % (w + 300)) - 150; ctx.beginPath(); ctx.arc(x, gy + 20, 46, Math.PI, 0); ctx.stroke(); }
      // ground
      stroke(ctx, P.INK, 1.6);
      for (let i = 0; i < Math.ceil(w / 26) + 2; i++) { const x = ((i * 26 - off) % (w + 26)) - 13; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + 10, gy); ctx.stroke(); }
      // buggy
      const bx = w * 0.5, by = gy - 10 + Math.sin(t * 7) * 1.5;
      box(ctx, bx - 12, by - 8, 24, 8); circle(ctx, bx - 8, by, 4); circle(ctx, bx + 8, by, 4);
      txt(ctx, w * 0.88, h * 0.2, '×1', { sz: 10 * S, c: P.FAINT, al: 'right' });
      txt(ctx, w * 0.88, h * 0.5, '×2', { sz: 10 * S, c: P.SOFT, al: 'right' });
      txt(ctx, w * 0.88, gy + h * 0.08, '×4', { sz: 10 * S, al: 'right' });
      txt(ctx, w * 0.1, h * 0.1, 'DEPTH = SPEED DIFFERENCE', { sz: 11 * S, c: P.RED });
    }

    if (m === 2) { // SMB one-way camera
      screenFrame(ctx, w * 0.24, h * 0.18, w * 0.52, h * 0.58);
      hatch(ctx, w * 0.06, h * 0.24, w * 0.18, h * 0.46);
      box(ctx, w * 0.5, h * 0.42, w * 0.06, h * 0.34);
      arrow(ctx, w * 0.58, h * 0.46, w * 0.72, h * 0.46, { c: P.RED, lw: 2 });
      txt(ctx, w * 0.15, h * 0.18, 'BEHIND', { sz: 10 * S, al: 'center', c: P.SOFT });
      txt(ctx, w * 0.78, h * 0.4, 'ONLY FORWARD', { sz: 11 * S, c: P.RED });
      stamp(ctx, w * 0.15, h * 0.62, 'NO RETURN', 0.08);
      txt(ctx, w * 0.5, h * 0.88, 'SCROLL, TURNED INTO SUSPENSE', { sz: 10.5 * S, al: 'center', c: P.SOFT });
    }

    if (m === 3) { // Metroid loop map
      const nodes = [[0.3, 0.3], [0.55, 0.2], [0.75, 0.36], [0.68, 0.6], [0.44, 0.68], [0.24, 0.55], [0.3, 0.3]];
      stroke(ctx, P.INK, 1.4);
      ctx.beginPath();
      nodes.forEach((n, i) => (i ? ctx.lineTo(w * n[0], h * n[1]) : ctx.moveTo(w * n[0], h * n[1])));
      ctx.stroke();
      nodes.slice(0, -1).forEach((n, i) => {
        circle(ctx, w * n[0], h * n[1], 5, P.INK, 1.4);
        ctx.fillStyle = '#f6f1e3'; ctx.fill();
        circle(ctx, w * n[0], h * n[1], 5, P.INK, 1.4);
      });
      const k = (t * 0.08) % 1, i0 = Math.floor(k * 6);
      const a = nodes[i0], b = nodes[i0 + 1], p = k * 6 - i0;
      dot(ctx, w * (a[0] + (b[0] - a[0]) * p), h * (a[1] + (b[1] - a[1]) * p), 4, P.RED);
      lead(ctx, w * 0.44, h * 0.68, w * 0.72, h * 0.82, 'the corridor folds back');
      txt(ctx, w * 0.14, h * 0.12, 'THE MAP IS IN YOUR HEAD', { sz: 11 * S, c: P.RED });
    }

    if (m === 4) { // Hollow Knight
      ctx.strokeStyle = P.INK; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.18, h * 0.34);
      ctx.bezierCurveTo(w * 0.34, h * 0.12, w * 0.52, h * 0.2, w * 0.58, h * 0.36);
      ctx.bezierCurveTo(w * 0.82, h * 0.3, w * 0.88, h * 0.56, w * 0.68, h * 0.64);
      ctx.bezierCurveTo(w * 0.72, h * 0.84, w * 0.4, h * 0.86, w * 0.36, h * 0.68);
      ctx.bezierCurveTo(w * 0.14, h * 0.7, w * 0.06, h * 0.46, w * 0.18, h * 0.34);
      ctx.stroke();
      // bench
      line(ctx, w * 0.44, h * 0.6, w * 0.52, h * 0.6); line(ctx, w * 0.45, h * 0.6, w * 0.45, h * 0.65); line(ctx, w * 0.51, h * 0.6, w * 0.51, h * 0.65);
      lead(ctx, w * 0.48, h * 0.62, w * 0.76, h * 0.8, 'a bench: the save, resting');
      // drifting camera eye
      const ex = w * 0.5 + Math.sin(t * 0.5) * w * 0.1;
      circle(ctx, ex, h * 0.44, 4, P.RED, 1.4);
      lead(ctx, ex, h * 0.44, w * 0.2, h * 0.16, 'camera drifts ahead of the run', { c: P.RED });
      txt(ctx, w * 0.5, h * 0.08, 'ONE WORLD — NO SEAMS', { sz: 11 * S, al: 'center', c: P.RED });
    }
  };

  // ==================================================================
  // V — SAVING THE GAME
  // ==================================================================
  SCENES['save'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    if (m === 0) { // icon password
      const syms = ['✚', '●', '▲', '■', '◐', '✚', '▲', '●'];
      const cw = w * 0.055, ox = w * 0.5 - (syms.length * cw * 1.2) / 2;
      syms.forEach((s, i) => {
        box(ctx, ox + i * cw * 1.2, h * 0.32, cw, cw);
        txt(ctx, ox + i * cw * 1.2 + cw / 2, h * 0.32 + cw / 2, s, { sz: 14 * S, al: 'center' });
      });
      txt(ctx, w * 0.5, h * 0.2, 'SECRET CODE — WRITE IT DOWN', { sz: 12 * S, al: 'center', c: P.RED });
      // cassette tape
      box(ctx, w * 0.36, h * 0.56, w * 0.28, h * 0.2);
      circle(ctx, w * 0.44, h * 0.66, 9); circle(ctx, w * 0.56, h * 0.66, 9);
      const rot = t * 2;
      line(ctx, w * 0.44, h * 0.66, w * 0.44 + Math.cos(rot) * 6, h * 0.66 + Math.sin(rot) * 6, P.SOFT, 1);
      lead(ctx, w * 0.5, h * 0.66, w * 0.7, h * 0.84, 'the state of you, on tape');
    }

    if (m === 1) { // Zelda battery
      // cartridge
      const cx = w * 0.24, cy = h * 0.24, cw = w * 0.3, ch = h * 0.5;
      box(ctx, cx, cy, cw, ch);
      box(ctx, cx + cw * 0.15, cy + ch * 0.12, cw * 0.7, ch * 0.4);
      txt(ctx, cx + cw / 2, cy + ch * 0.26, 'THE LEGEND OF', { sz: 8 * S, al: 'center', c: P.SOFT });
      txt(ctx, cx + cw / 2, cy + ch * 0.34, 'ZELDA', { sz: 10 * S, al: 'center' });
      // battery
      box(ctx, cx + cw * 0.32, cy + ch * 0.62, cw * 0.36, ch * 0.22);
      txt(ctx, cx + cw / 2, cy + ch * 0.73, '+3V', { sz: 10 * S, al: 'center', c: P.RED });
      const pulse = (Math.sin(t * 2) + 1) / 2;
      ctx.fillStyle = P.RED; ctx.globalAlpha = 0.25 + pulse * 0.5;
      ctx.fillRect(cx + cw * 0.36, cy + ch * 0.65, cw * 0.28, ch * 0.16);
      ctx.globalAlpha = 1;
      lead(ctx, cx + cw * 0.5, cy + ch * 0.72, w * 0.1, h * 0.9, 'a coin-cell: memory past the dark', { al: 'left' });
      // save triangle
      txt(ctx, w * 0.62, h * 0.3, 'SAVE YOUR OWN ADVENTURE', { sz: 12 * S, c: P.RED });
      stroke(ctx, P.INK, 1.3); dashed(ctx, true);
      ctx.beginPath(); ctx.moveTo(w * 0.66, h * 0.42); ctx.lineTo(w * 0.66 + 22, h * 0.5); ctx.lineTo(w * 0.66, h * 0.58); ctx.closePath(); ctx.stroke(); dashed(ctx, false);
    }

    if (m === 2) { // FF7 crystal
      const cx = w * 0.36, cy = h * 0.42;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(Math.sin(t) * 0.06);
      stroke(ctx, P.BLUE, 1.6);
      ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(20, 0); ctx.lineTo(0, 34); ctx.lineTo(-20, 0); ctx.closePath(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-20, 0); ctx.lineTo(20, 0); ctx.moveTo(0, -34); ctx.lineTo(0, 34); ctx.stroke();
      ctx.restore();
      for (let i = 0; i < 3; i++) { const r = 40 + ((t * 18 + i * 24) % 72); circle(ctx, cx, cy, r, 'rgba(51,89,127,0.25)', 1); }
      // menu
      box(ctx, w * 0.6, h * 0.3, w * 0.24, h * 0.32);
      ['SAVE', 'CONFIG', 'QUIT'].forEach((s, i) =>
        txt(ctx, w * 0.63, h * (0.37 + i * 0.1), s, { sz: 11 * S, c: i === 0 ? P.RED : P.SOFT }));
      txt(ctx, w * 0.63, h * 0.34, '◂', { sz: 10 * S, c: P.RED });
      lead(ctx, cx, cy, w * 0.2, h * 0.16, 'the game decides when you may leave', { al: 'left' });
    }

    if (m === 3) { // checkpoints
      const gy = h * 0.66, rx = w * 0.3;
      circle(ctx, rx, gy, 10, P.RED, 1.8);
      circle(ctx, rx, gy, 10 + Math.sin(t * 2) * 3, 'rgba(185,58,26,0.4)', 1);
      line(ctx, w * 0.12, gy, w * 0.88, gy);
      figure(ctx, w * 0.55 + ping(t, 3) * w * 0.2, gy, 7);
      // death fall-back arrow
      dashed(ctx, true);
      arrow(ctx, w * 0.78, gy - h * 0.1, rx + 16, gy - h * 0.1, { c: P.RED });
      dashed(ctx, false);
      txt(ctx, w * 0.6, gy - h * 0.14, 'death', { sz: 10 * S, c: P.RED });
      arrow(ctx, w * 0.55, gy, w * 0.75, gy, { c: P.SOFT, dash: true });
      txt(ctx, w * 0.5, h * 0.16, 'SAVING, MADE INVISIBLE', { sz: 12 * S, al: 'center', c: P.RED });
      lead(ctx, rx, gy + 10, w * 0.24, h * 0.86, 'you died; you were never away');
    }

    if (m === 4) { // cloud
      // cloud
      ctx.strokeStyle = P.INK; ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(w * 0.42, h * 0.3, 16, Math.PI * 0.9, Math.PI * 1.95);
      ctx.arc(w * 0.52, h * 0.25, 20, Math.PI * 1.15, Math.PI * 1.9);
      ctx.arc(w * 0.62, h * 0.3, 15, Math.PI * 1.25, Math.PI * 0.1);
      ctx.lineTo(w * 0.62, h * 0.36); ctx.lineTo(w * 0.42, h * 0.36);
      ctx.closePath(); ctx.stroke();
      // machines
      box(ctx, w * 0.2, h * 0.62, w * 0.14, h * 0.14); line(ctx, w * 0.27, h * 0.76, w * 0.27, h * 0.82); line(ctx, w * 0.24, h * 0.82, w * 0.3, h * 0.82);
      box(ctx, w * 0.66, h * 0.6, w * 0.08, h * 0.18);
      arrow(ctx, w * 0.48, h * 0.4, w * 0.28, h * 0.58, { c: P.RED, dash: ping(t, 2) > 0.5 });
      arrow(ctx, w * 0.7, h * 0.58, w * 0.56, h * 0.4, { c: P.RED, dash: ping(t, 2) <= 0.5 });
      txt(ctx, w * 0.5, h * 0.92, 'PROGRESS = THE ACCOUNT', { sz: 11 * S, al: 'center', c: P.RED });
    }
  };

  // ==================================================================
  // VI — STEALTH
  // ==================================================================
  SCENES['stealth'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    if (m === 0) { // Metal Gear patrol cones
      const cones = [[w * 0.3, h * 0.3, 0.6], [w * 0.66, h * 0.55, -1.2]];
      cones.forEach(([cx, cy, base], i) => {
        const a = base + Math.sin(t * (i ? -0.8 : 0.9)) * 0.9;
        ctx.fillStyle = 'rgba(185,58,26,0.1)';
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, w * 0.14, a - 0.45, a + 0.45); ctx.closePath(); ctx.fill();
        stroke(ctx, P.RED, 1); ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, w * 0.14, a - 0.45, a + 0.45); ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
        dot(ctx, cx, cy, 3.5, P.INK);
        txt(ctx, cx + 6, cy - 8, 'GUARD', { sz: 9 * S, c: P.SOFT });
      });
      // the runner
      const px = w * 0.16 + (t * 0.05 % 1) * w * 0.3;
      figure(ctx, w * 0.2, h * 0.74 + Math.sin(t * 3) * 2, 7, P.INK);
      txt(ctx, w * 0.5, h * 0.1, 'TO BE SEEN IS TO LOSE', { sz: 12 * S, al: 'center', c: P.RED });
      lead(ctx, w * 0.2, h * 0.7, w * 0.08, h * 0.9, 'no weapon required', { al: 'left' });
    }

    if (m === 1) { // MGS state machine
      const nodes = [['RELAX', 0.22, 0.7], ['PATROL', 0.5, 0.35], ['SEARCH', 0.8, 0.7]];
      nodes.forEach((n) => circle(ctx, w * n[1], h * n[2], w * 0.075));
      arrow(ctx, w * 0.27, h * 0.63, w * 0.44, h * 0.42, { c: P.SOFT });
      arrow(ctx, w * 0.57, h * 0.41, w * 0.76, h * 0.63, { c: P.SOFT });
      arrow(ctx, w * 0.72, h * 0.72, w * 0.29, h * 0.74, { c: P.SOFT, dash: true });
      nodes.forEach((n) => txt(ctx, w * n[1], h * n[2], n[0], { sz: 9.5 * S, al: 'center' }));
      const bang = Math.floor(t * 1.2) % 3 === 0;
      txt(ctx, w * 0.5, h * 0.5, bang ? '!' : '', { sz: 22 * S, c: P.RED });
      txt(ctx, w * 0.5, h * 0.12, 'THE GUARD GETS A HEAD', { sz: 12 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.5, h * 0.92, 'SEEN → SEARCHED → FORGOTTEN: STATES, NOT MOODS', { sz: 10 * S, al: 'center', c: P.SOFT });
    }

    if (m === 2) { // Thief light gem
      const cx = w * 0.5, cy = h * 0.62, r = Math.min(w * 0.2, h * 0.3);
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.closePath(); ctx.clip();
      const grad = ctx.createLinearGradient(cx - r, 0, cx + r, 0);
      grad.addColorStop(0, '#f6f1e3'); grad.addColorStop(1, P.INK);
      ctx.fillStyle = grad; ctx.fillRect(cx - r, cy - r, r * 2, r);
      ctx.restore();
      ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, Math.PI, 0); ctx.stroke(); ctx.restore();
      const a = Math.PI + 0.2 + (Math.sin(t * 0.7) * 0.5 + 0.5) * (Math.PI - 0.4);
      line(ctx, cx, cy, cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, P.RED, 2);
      for (let i = 0; i <= 4; i++) { const ta = Math.PI + (i / 4) * Math.PI; line(ctx, cx + Math.cos(ta) * r, cy + Math.sin(ta) * r, cx + Math.cos(ta) * (r + 6), cy + Math.sin(ta) * (r + 6)); }
      txt(ctx, cx - r, cy + 16, 'DARK', { sz: 10 * S, c: P.SOFT });
      txt(ctx, cx + r, cy + 16, 'LIGHT', { sz: 10 * S, al: 'right', c: P.RED });
      txt(ctx, w * 0.5, h * 0.14, 'VISIBILITY, MEASURED', { sz: 12 * S, al: 'center', c: P.RED });
      // torch
      const tx = w * 0.14; line(ctx, tx, h * 0.42, tx, h * 0.56);
      circle(ctx, tx, h * 0.38, 5 + Math.sin(t * 9) * 1.5, P.RED, 1.4);
    }

    if (m === 3) { // Splinter Cell meter + sound
      // light meter
      const mx = w * 0.16, my = h * 0.2, mw = w * 0.68, mh = h * 0.1;
      box(ctx, mx, my, mw, mh);
      ctx.fillStyle = P.INK; ctx.fillRect(mx + 1, my + 1, mw / 2 - 1, mh - 2);
      const kx = mx + mw * (0.18 + 0.25 * (Math.sin(t * 0.8) * 0.5 + 0.5));
      line(ctx, kx, my - 6, kx, my + mh + 6, P.RED, 2);
      txt(ctx, mx, my - 14, 'LIGHT / SHADOW, STEERED WITH THE BODY', { sz: 10.5 * S, c: P.SOFT });
      // sound rings
      const sx = w * 0.5, sy = h * 0.62;
      for (let i = 0; i < 3; i++) { const r = ((t * 26 + i * 22) % 70); circle(ctx, sx, sy, r, `rgba(51,89,127,${(1 - r / 70) * 0.8})`, 1); }
      figure(ctx, sx, sy, 8);
      lead(ctx, sx, sy, w * 0.78, h * 0.78, 'footsteps propagate — and lie', { c: P.BLUE });
    }

    if (m === 4) { // AC crowd
      const crowd = [];
      for (let i = 0; i < 9; i++) crowd.push([w * (0.16 + (i % 5) * 0.16), h * (0.55 + Math.floor(i / 5) * 0.14)]);
      crowd.forEach(([x, y], i) => {
        const isYou = i === 3;
        ctx.strokeStyle = isYou ? P.RED : P.INK;
        ctx.lineWidth = isYou ? 2 : 1.2;
        ctx.beginPath(); ctx.arc(x, y - 14, 3.4, 0, Math.PI * 2);
        ctx.moveTo(x - 5, y); ctx.quadraticCurveTo(x, y - 12, x + 5, y);
        ctx.stroke();
      });
      // target on a route
      dashed(ctx, true); stroke(ctx, P.SOFT, 1);
      ctx.beginPath(); ctx.moveTo(w * 0.2, h * 0.3); ctx.lineTo(w * 0.55, h * 0.26); ctx.lineTo(w * 0.72, h * 0.34); ctx.stroke();
      dashed(ctx, false);
      const k = ping(t, 8);
      dot(ctx, w * (0.2 + k * 0.52), h * (0.3 - (k < 0.6 ? k * 0.04 : 0.024 - (k - 0.6) * 0.06)), 4, P.INK);
      txt(ctx, w * 0.74, h * 0.3, 'his schedule', { sz: 10 * S, c: P.SOFT });
      txt(ctx, w * 0.5, h * 0.9, 'HIDE INSIDE OTHER PEOPLE', { sz: 11 * S, al: 'center', c: P.RED });
      lead(ctx, w * 0.16 + 3 * 0.16 * w, h * 0.55 - 14, w * 0.8, h * 0.42, 'indistinguishable on purpose', { c: P.RED, al: 'right' });
    }
  };

  // ==================================================================
  // VII — THE FIRST PERSON
  // ==================================================================
  SCENES['first-person'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    if (m === 0) { // Maze War
      // top-down maze
      const ox = w * 0.16, oy = h * 0.24, mw = w * 0.5, mh = h * 0.5, c = mw / 6;
      stroke(ctx, P.INK, 1.6);
      ctx.beginPath(); ctx.rect(ox, oy, mw, mh);
      ctx.moveTo(ox + c * 2, oy); ctx.lineTo(ox + c * 2, oy + mh * 0.6);
      ctx.moveTo(ox + c * 2, oy + mh * 0.6); ctx.lineTo(ox + c * 4, oy + mh * 0.6);
      ctx.moveTo(ox + c * 4, oy + mh * 0.4); ctx.lineTo(ox + c * 4, oy + mh);
      ctx.stroke();
      const a = [ox + c * 0.5, oy + mh * 0.85], b = [ox + c * 5.5, oy + mh * 0.15 + Math.sin(t * 2) * 6];
      dashed(ctx, true); line(ctx, a[0], a[1], b[0], b[1], P.RED, 1); dashed(ctx, false);
      dot(ctx, a[0], a[1], 4, P.INK); dot(ctx, b[0], b[1], 4, P.RED);
      lead(ctx, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, w * 0.72, h * 0.5, 'PCLINK — networked', { c: P.RED });
      // first-person inset
      box(ctx, w * 0.72, h * 0.62, w * 0.16, h * 0.2);
      line(ctx, w * 0.74, h * 0.8, w * 0.79, h * 0.68, P.SOFT, 1); line(ctx, w * 0.86, h * 0.8, w * 0.81, h * 0.68, P.SOFT, 1);
      dot(ctx, w * 0.8, h * 0.72, 3, P.INK);
      lead(ctx, w * 0.8, h * 0.72, w * 0.62, h * 0.9, 'what he saw', { al: 'right' });
      txt(ctx, w * 0.5, h * 0.1, 'FIRST PERSON — AND IT WAS A NETWORK', { sz: 11 * S, al: 'center', c: P.RED });
    }

    if (m === 1) { // Battlezone wireframe
      const hy = h * 0.52;
      stroke(ctx, P.INK, 1.1);
      for (let i = 1; i < 7; i++) { const y = hy + i * i * 3.2; ctx.beginPath(); ctx.moveTo(w * 0.08, y); ctx.lineTo(w * 0.92, y); ctx.stroke(); }
      for (let i = -6; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(w * 0.5 + i * 8, hy); ctx.lineTo(w * 0.5 + i * w * 0.11, h * 0.9); ctx.stroke(); }
      line(ctx, w * 0.08, hy, w * 0.92, hy, P.INK, 1.4);
      // tank
      const tx = w * 0.42 + Math.sin(t * 0.5) * w * 0.06;
      stroke(ctx, P.INK, 1.5);
      poly(ctx, [[tx, h * 0.42], [tx + 26, h * 0.46], [tx + 22, h * 0.5], [tx - 4, h * 0.5], [tx - 8, h * 0.46]], true);
      line(ctx, tx + 4, h * 0.45, tx + 36, h * 0.44);
      // reticle
      circle(ctx, w * 0.5, hy - 4, w * 0.09, P.RED, 1.4);
      line(ctx, w * 0.5, hy - 4 - w * 0.09 - 6, w * 0.5, hy - 4 - w * 0.09 + 2, P.RED, 1.4);
      line(ctx, w * 0.5, hy - 4 + w * 0.09 - 2, w * 0.5, hy - 4 + w * 0.09 + 6, P.RED, 1.4);
      txt(ctx, w * 0.5, h * 0.12, 'THE WORLD AS WIREFRAME', { sz: 11 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.88, h * 0.9, 'U.S. ARMY ORDERED A TRAINING VERSION', { sz: 9.5 * S, al: 'right', c: P.SOFT });
    }

    if (m === 2) { // Wolf3D corridor
      const cx = w * 0.5, cy = h * 0.46;
      stroke(ctx, P.INK, 1.4);
      ctx.beginPath();
      ctx.moveTo(w * 0.1, h * 0.06); ctx.lineTo(cx - w * 0.1, cy - h * 0.12);
      ctx.moveTo(w * 0.9, h * 0.06); ctx.lineTo(cx + w * 0.1, cy - h * 0.12);
      ctx.moveTo(w * 0.1, h * 0.88); ctx.lineTo(cx - w * 0.1, cy + h * 0.12);
      ctx.moveTo(w * 0.9, h * 0.88); ctx.lineTo(cx + w * 0.1, cy + h * 0.12);
      ctx.stroke();
      box(ctx, cx - w * 0.1, cy - h * 0.12, w * 0.2, h * 0.24);
      hatch(ctx, cx - w * 0.04, cy - h * 0.02, w * 0.08, h * 0.14, 5, P.RED);
      txt(ctx, cx, cy - h * 0.05, 'DOOR', { sz: 9 * S, al: 'center', c: P.RED });
      // wall ticks (faked 3D)
      for (let i = 0; i < 5; i++) {
        const f = 0.25 + i * 0.14;
        line(ctx, w * 0.1 + (cx - w * 0.1 - (cx - w * 0.1)) * 0, 0, 0, 0);
        line(ctx, w * 0.1 + (cx - w * 0.1 - w * 0.1) * 0, 0, 0, 0);
        const x1 = w * 0.1 + (cx - w * 0.1 - w * 0.1) * f + w * 0.1 * f;
        line(ctx, x1, h * 0.06 + (cy - h * 0.12 - h * 0.06) * f, x1, h * 0.88 + (cy + h * 0.12 - h * 0.88) * f, P.FAINT, 1);
        const x2 = w * 0.9 - (w * 0.9 - cx - w * 0.1) * f - w * 0.1 * f;
        line(ctx, x2, h * 0.06 + (cy - h * 0.12 - h * 0.06) * f, x2, h * 0.88 + (cy + h * 0.12 - h * 0.88) * f, P.FAINT, 1);
      }
      // speed lines
      const sp = (t * 220) % 90;
      dashed(ctx, true); line(ctx, w * 0.12, h * 0.46, w * 0.12 + sp * 0.4, h * 0.46, P.RED, 1.6); dashed(ctx, false);
      txt(ctx, w * 0.5, h * 0.05 + 4, 'RAYCAST: 3D AS AN ILLUSION — AT SPEED', { sz: 11 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.5, h * 0.94, 'SHARED ON FLOPPY DISKS, PLAYED BY EVERYONE', { sz: 9.5 * S, al: 'center', c: P.SOFT });
    }

    if (m === 3) { // Doom deathmatch
      const cx = w * 0.5, cy = h * 0.46;
      box(ctx, w * 0.14, h * 0.1, w * 0.72, h * 0.66);
      stroke(ctx, P.INK, 1.2);
      ctx.beginPath();
      ctx.moveTo(w * 0.14, h * 0.1); ctx.lineTo(w * 0.4, cy - 40); ctx.lineTo(w * 0.6, cy - 40); ctx.lineTo(w * 0.86, h * 0.1);
      ctx.moveTo(w * 0.14, h * 0.76); ctx.lineTo(w * 0.4, cy + 40); ctx.lineTo(w * 0.6, cy + 40); ctx.lineTo(w * 0.86, h * 0.76);
      ctx.stroke();
      // two reticles
      const r1x = w * 0.42 + Math.sin(t * 1.3) * 10, r2x = w * 0.58 + Math.cos(t * 1.1) * 10;
      circle(ctx, r1x, cy, 8, P.RED, 1.4); line(ctx, r1x, cy - 12, r1x, cy + 12, P.RED, 1);
      circle(ctx, r2x, cy, 8, P.BLUE, 1.4); line(ctx, r2x, cy - 12, r2x, cy + 12, P.BLUE, 1);
      stamp(ctx, w * 0.5, h * 0.87, 'DEATHMATCH');
      txt(ctx, r1x, cy - 16, 'P1', { sz: 10 * S, al: 'center', c: P.RED });
      txt(ctx, r2x, cy - 16, 'P2', { sz: 10 * S, al: 'center', c: P.BLUE });
      txt(ctx, w * 0.5, h * 0.04 + 6, 'AN ENGINE YOU COULD REWRITE', { sz: 11 * S, al: 'center', c: P.RED });
    }

    if (m === 4) { // Quake
      const cx = w * 0.44, cy = h * 0.48;
      stroke(ctx, P.INK, 1.4);
      // a rotated box (true 3D)
      const s = Math.min(w, h) * 0.24, rot = -0.35 + Math.sin(t * 0.4) * 0.12;
      const cos = Math.cos(rot), sin = Math.sin(rot);
      const pts3 = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]];
      const proj = pts3.map(([x, y, z]) => {
        const x1 = x * cos - z * sin, z1 = x * sin + z * cos;
        const k = 2.4 / (2.4 - z1 * 0.55);
        return [cx + x1 * s * k * 0.7, cy + y * s * k * 0.7 + z1 * s * 0.12];
      });
      const edges = [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
      edges.forEach(([a, b]) => line(ctx, proj[a][0], proj[a][1], proj[b][0], proj[b][1], P.INK, 1.3));
      // mouselook
      const mx = w * 0.8, my = h * 0.7;
      box(ctx, mx - 10, my - 16, 20, 32); circle(ctx, mx, my - 6, 3, P.SOFT, 1);
      arrow(ctx, mx, my - 30, mx, my - 44, { c: P.RED }); arrow(ctx, mx, my + 30, mx, my + 44, { c: P.RED });
      arrow(ctx, mx - 16, my, mx - 34, my, { c: P.RED }); arrow(ctx, mx + 16, my, mx + 34, my, { c: P.RED });
      txt(ctx, mx, my + 60, 'MOUSELOOK', { sz: 9.5 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.1, h * 0.1, 'TRUE 3D — LOOK ANYWHERE', { sz: 11 * S, c: P.RED });
    }
  };

  // ==================================================================
  // VIII — REAL-TIME STRATEGY
  // ==================================================================
  SCENES['rts'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    if (m === 0) { // Herzog Zwei
      box(ctx, w * 0.12, h * 0.6, w * 0.1, h * 0.14); box(ctx, w * 0.78, h * 0.26, w * 0.1, h * 0.14);
      txt(ctx, w * 0.17, h * 0.56, 'BASE', { sz: 9 * S, al: 'center', c: P.SOFT });
      txt(ctx, w * 0.83, h * 0.22, 'BASE', { sz: 9 * S, al: 'center', c: P.SOFT });
      // your mech (a star-ish blob)
      const mx = w * 0.44 + Math.sin(t * 0.8) * w * 0.04, my = h * 0.42 + Math.cos(t * 0.7) * h * 0.05;
      stroke(ctx, P.RED, 1.8); ctx.beginPath(); ctx.arc(mx, my, 10, 0, Math.PI * 2); ctx.moveTo(mx - 16, my); ctx.arc(mx, my, 16, Math.PI * 0.9, Math.PI * 1.1); ctx.stroke();
      txt(ctx, mx, my - 26, 'YOU, PILOTING ONE UNIT', { sz: 9.5 * S, al: 'center', c: P.RED });
      for (let i = 0; i < 4; i++) {
        const ux = w * (0.3 + i * 0.1), uy = h * (0.5 + (i % 2) * 0.12);
        box(ctx, ux, uy, 8, 8);
        arrow(ctx, mx, my, ux + 4, uy + 4, { c: P.SOFT, dash: true, head: 5, lw: 1 });
      }
      txt(ctx, w * 0.5, h * 0.88, 'COMMAND THE REST FROM THE COCKPIT', { sz: 10.5 * S, al: 'center' });
    }

    if (m === 1) { // Dune II
      const sbx = w * 0.7;
      box(ctx, w * 0.08, h * 0.14, w * 0.58, h * 0.68);
      hatch(ctx, w * 0.4, h * 0.16, w * 0.24, h * 0.3, 7, P.INK);
      txt(ctx, w * 0.52, h * 0.3, 'fog', { sz: 9 * S, al: 'center', c: '#f6f1e3' });
      // harvester loop
      const k = (t * 0.16) % 1;
      const hx = w * 0.18 + k * w * 0.2, sp = w * 0.14;
      circle(ctx, w * 0.14, h * 0.66, 7, P.RED, 1.6);
      txt(ctx, w * 0.14, h * 0.76, 'base', { sz: 9 * S, al: 'center', c: P.RED });
      box(ctx, hx - 6, h * 0.64 - 4, 12, 8);
      arrow(ctx, w * 0.2, h * 0.58, w * 0.38, h * 0.5, { c: P.SOFT, dash: true });
      txt(ctx, w * 0.3, h * 0.44, 'harvest → haul', { sz: 9 * S, al: 'center', c: P.SOFT });
      txt(ctx, w * 0.1, h * 0.82, 'SPICE 1,200 → UNITS', { sz: 10 * S, c: P.RED });
      // sidebar
      box(ctx, sbx, h * 0.14, w * 0.22, h * 0.68);
      line(ctx, sbx, h * 0.24, sbx + w * 0.22, h * 0.24);
      for (let i = 0; i < 4; i++) box(ctx, sbx + 8, h * 0.28 + i * h * 0.12, w * 0.22 - 16, h * 0.09);
      txt(ctx, sbx + w * 0.11, h * 0.19, 'THE SIDEBAR', { sz: 9.5 * S, al: 'center', c: P.SOFT });
      txt(ctx, w * 0.4, h * 0.9, 'THE TEMPLATE EVERY RTS ANSWERS', { sz: 10.5 * S, al: 'center', c: P.RED });
    }

    if (m === 2) { // Warcraft interface
      dashed(ctx, true); stroke(ctx, P.INK, 1.2);
      box(ctx, w * 0.26, h * 0.28, w * 0.34, h * 0.34); dashed(ctx, false);
      const units = [[0.32, 0.4], [0.4, 0.48], [0.48, 0.38], [0.52, 0.52], [0.36, 0.56]];
      units.forEach(([ux, uy]) => { box(ctx, w * ux - 4, h * uy - 4, 8, 8); dot(ctx, w * ux, h * uy - 9, 2); });
      arrow(ctx, w * 0.6, h * 0.45, w * 0.82, h * 0.6, { c: P.RED, lw: 2 });
      txt(ctx, w * 0.84, h * 0.63, 'right-click', { sz: 9.5 * S, c: P.RED });
      arrow(ctx, w * 0.1, h * 0.18, w * 0.26, h * 0.28, { c: P.SOFT, dash: true });
      txt(ctx, w * 0.1, h * 0.12, 'drag a box', { sz: 9.5 * S, c: P.SOFT });
      txt(ctx, w * 0.5, h * 0.88, 'THE INTERFACE DISAPPEARS', { sz: 11 * S, al: 'center', c: P.RED });
    }

    if (m === 3) { // StarCraft
      const races = [['T', 0.2, P.INK], ['P', 0.5, P.BLUE], ['Z', 0.8, P.RED]];
      races.forEach(([l, f, c]) => {
        circle(ctx, w * f, h * 0.36, 16, c, 1.8);
        txt(ctx, w * f, h * 0.36, l, { sz: 13 * S, al: 'center', c });
      });
      line(ctx, w * 0.27, h * 0.36, w * 0.43, h * 0.36); line(ctx, w * 0.57, h * 0.36, w * 0.73, h * 0.36);
      txt(ctx, w * 0.5, h * 0.2, 'THREE RULES, ONE BALANCE', { sz: 10.5 * S, al: 'center', c: P.RED });
      // broadcast tower
      const tx = w * 0.5, ty = h * 0.62;
      line(ctx, tx - 10, ty + 26, tx, ty); line(ctx, tx + 10, ty + 26, tx, ty);
      circle(ctx, tx, ty - 4, 3.5, P.RED, 1.4);
      circle(ctx, tx, ty - 4, 10, P.SOFT, 1); circle(ctx, tx, ty - 4, 16, P.FAINT, 1);
      txt(ctx, w * 0.5, h * 0.86, 'STRATEGY, BROADCAST ON TELEVISION', { sz: 10.5 * S, al: 'center' });
    }
  };

  // ==================================================================
  // IX — THE PROCEDURAL & THE FATAL
  // ==================================================================
  SCENES['roguelike'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    const grid = (ox, oy, cols, rows, ch) => {
      txt(ctx, ox, oy, '#'.repeat(cols).split('').join(' '), { sz: 12 * S });
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++)
        txt(ctx, ox + c * ch, oy + r * 16, '.', { sz: 12 * S, c: P.FAINT });
    };

    if (m === 0) { // Rogue
      const ox = w * 0.2, oy = h * 0.3, ch = w * 0.045;
      stroke(ctx, P.INK, 1.4);
      box(ctx, ox, oy, ch * 9, 16 * 6);
      box(ctx, ox + ch * 4, oy, ch * 4, 16 * 3);
      line(ctx, ox + ch * 4, oy + 16 * 3, ox, oy + 16 * 3);
      txt(ctx, ox + ch * 1.5, oy + 16 * 1.5, '@', { sz: 15 * S });
      txt(ctx, ox + ch * 6, oy + 16 * 1.2, 'B', { sz: 15 * S, c: P.RED });
      txt(ctx, ox + ch * 2, oy + 16 * 4.5, 'k', { sz: 14 * S, c: P.SOFT });
      txt(ctx, ox + ch * 7, oy + 16 * 5, '†', { sz: 15 * S, c: P.SOFT });
      txt(ctx, w * 0.74, h * 0.3, 'NEW DUNGEON', { sz: 11 * S, c: P.RED });
      txt(ctx, w * 0.74, h * 0.38, 'DEAD HERO', { sz: 11 * S, c: P.RED });
      txt(ctx, w * 0.74, h * 0.46, 'PERMANENTLY', { sz: 11 * S });
      txt(ctx, w * 0.1, h * 0.1, 'THE MACHINE DRAWS; DEATH ENDS', { sz: 11 * S, c: P.RED });
    }

    if (m === 1) { // NetHack systems
      const rows = ['am — a ring, +3', 'oil — floats, burns', 'water + bolt = ?'];
      txt(ctx, w * 0.5, h * 0.16, 'EVERYTHING OBEYS RULES', { sz: 12 * S, al: 'center', c: P.RED });
      rows.forEach((r, i) => {
        box(ctx, w * 0.22, h * (0.28 + i * 0.16), w * 0.56, h * 0.11);
        txt(ctx, w * 0.26, h * (0.335 + i * 0.16), r, { sz: 11 * S });
      });
      // lightning
      stroke(ctx, P.BLUE, 1.4);
      ctx.beginPath();
      ctx.moveTo(w * 0.82, h * 0.5); ctx.lineTo(w * 0.85, h * 0.56); ctx.lineTo(w * 0.83, h * 0.56); ctx.lineTo(w * 0.87, h * 0.64);
      ctx.stroke();
      txt(ctx, w * 0.5, h * 0.86, 'D:7 — ASCENSION = FOLKLORE', { sz: 10 * S, al: 'center', c: P.SOFT });
    }

    if (m === 2) { // Diablo
      const items = [['blue', P.BLUE], ['gold', '#9a7d2f'], ['red', P.RED]];
      txt(ctx, w * 0.5, h * 0.14, 'THE RUN, CUT TO AN EVENING', { sz: 12 * S, al: 'center', c: P.RED });
      items.forEach((it, i) => {
        const x = w * (0.3 + i * 0.16), y = h * (0.36 + (i % 2) * 0.06);
        circle(ctx, x, y, 5, it[1], 2);
        line(ctx, x, y + 5, x + 6, y + 20, it[1], 1);
      });
      // door + stairs
      box(ctx, w * 0.66, h * 0.5, w * 0.14, h * 0.26);
      for (let i = 0; i < 4; i++) line(ctx, w * 0.66 + 6 + i * 5, h * 0.76, w * 0.66 + 14 + i * 5, h * 0.5, P.FAINT, 1);
      arrow(ctx, w * 0.5, h * 0.66, w * 0.62, h * 0.62, { dash: true, c: P.SOFT });
      txt(ctx, w * 0.5, h * 0.88, 'LOOT COLOR + PROC FLOORS + DEATH MEANS IT', { sz: 10 * S, al: 'center', c: P.SOFT });
    }

    if (m === 3) { // Isaac room graph
      const cells = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) if ((r + c) % 2 || r === 1) cells.push([r, c]);
      const cw = Math.min(w * 0.09, 54);
      const ox = w * 0.5 - 2 * cw * 1.3, oy = h * 0.34;
      cells.forEach(([r, c]) => {
        const x = ox + c * cw * 1.3, y = oy + r * cw * 1.3;
        stroke(ctx, P.INK, 1.2); box(ctx, x - cw / 2 + 6, y - cw / 2 + 6, cw - 12, cw - 12);
        line(ctx, x + cw / 2 - 6, y - 2, x + cw / 2 + (cw * 0.3), y - 2);
        line(ctx, x - 2, y + cw / 2 - 6, x - 2, y + cw / 2 + (cw * 0.3) - 12);
      });
      const cur = [1, 2];
      const cx = ox + cur[1] * cw * 1.3, cy = oy + cur[0] * cw * 1.3;
      ctx.fillStyle = P.RED; ctx.fillRect(cx - cw / 2 + 8, cy - cw / 2 + 8, cw - 16, cw - 16);
      txt(ctx, w * 0.9, h * 0.2, 'YOU, 30 MINUTES IN', { sz: 9.5 * S, al: 'right', c: P.RED });
      txt(ctx, w * 0.5, h * 0.08, 'THE RUN: A ROOM GRAPH YOU BURN DOWN', { sz: 11 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.5, h * 0.92, 'D = ONE KEYSTROKE. START AGAIN.', { sz: 10 * S, al: 'center', c: P.SOFT });
    }

    if (m === 4) { // Hades loop
      const cx = w * 0.34, cy = h * 0.5, r = Math.min(w * 0.16, h * 0.28);
      ctx.save(); ctx.translate(cx, cy);
      stroke(ctx, P.INK, 1.6);
      ctx.beginPath(); ctx.arc(0, 0, r, -0.4, Math.PI * 1.55); ctx.stroke();
      const ea = Math.PI * 1.55, ex = Math.cos(ea) * r, ey = Math.sin(ea) * r;
      arrow(ctx, ex, ey, ex + Math.cos(ea + 1.6) * 12, ey + Math.sin(ea + 1.6) * 12);
      // runner dot
      const a2 = -0.4 + ((t * 0.5) % 1) * Math.PI * 1.95;
      dot(ctx, Math.cos(a2) * r, Math.sin(a2) * r, 4, P.RED);
      ctx.restore();
      txt(ctx, cx, cy, 'DEATH', { sz: 10 * S, al: 'center' });
      // scene cards
      const n = 3 + Math.floor(t / 3) % 3;
      for (let i = 0; i < n; i++) {
        const x = w * 0.58 + (i % 3) * w * 0.11, y = h * 0.34 + Math.floor(i / 3) * h * 0.2;
        box(ctx, x, y, w * 0.08, h * 0.14);
        for (let k = 0; k < 3; k++) line(ctx, x + 6, y + 10 + k * 8, x + w * 0.08 - 6, y + 10 + k * 8, P.FAINT, 1);
      }
      lead(ctx, w * 0.58, h * 0.4, w * 0.62, h * 0.14, 'each lap: new dialogue');
      txt(ctx, w * 0.72, h * 0.78, 'DYING, WRITTEN IN', { sz: 11 * S, c: P.RED });
    }
  };

  // ==================================================================
  // X — THE OPEN WORLD
  // ==================================================================
  SCENES['open-world'] = (ctx, w, h, t, m, palette) => {
    P = palette; ground(ctx, w, h);
    const S = Math.max(0.65, w / 900);

    if (m === 0) { // Elite
      const cx = w * 0.5, cy = h * 0.46, r = Math.min(w * 0.22, h * 0.34);
      circle(ctx, cx, cy, r, P.INK, 1.4);
      for (let i = 1; i <= 3; i++) {
        ctx.save(); ctx.translate(cx, cy); ctx.rotate((i * 0.5) + t * 0.05);
        ctx.beginPath(); ctx.ellipse(0, 0, r, r * (0.32 * i), 0, 0, Math.PI * 2); ctx.strokeStyle = P.SOFT; ctx.lineWidth = 1; ctx.stroke();
        ctx.restore();
      }
      for (let i = 1; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(cx, cy, r * 0.75, r, (i * 1.1), 0, Math.PI * 2); ctx.strokeStyle = P.FAINT; ctx.stroke(); }
      // stars + ship
      for (let i = 0; i < 14; i++) dot(ctx, (i * 137) % (w * 0.86) + w * 0.07, (i * 71) % (h * 0.8) + h * 0.1, 1.1, P.SOFT);
      const sx = w * 0.5 + Math.cos(t * 0.4) * r * 1.35, sy = h * 0.46 + Math.sin(t * 0.4) * r * 0.5;
      ctx.fillStyle = P.RED; ctx.beginPath(); ctx.moveTo(sx, sy - 5); ctx.lineTo(sx + 4, sy + 4); ctx.lineTo(sx - 4, sy + 4); ctx.closePath(); ctx.fill();
      txt(ctx, w * 0.5, h * 0.1, '8 GALAXIES · 256 SYSTEMS · 22 KB', { sz: 11 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.5, h * 0.9, 'SCALE FROM MATH, FREEDOM FROM THRIFT', { sz: 10 * S, al: 'center', c: P.SOFT });
    }

    if (m === 1) { // GTA III
      const ox = w * 0.14, oy = h * 0.18, gw = w * 0.72, gh = h * 0.6;
      stroke(ctx, P.INK, 1.2);
      for (let i = 0; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(ox + (gw / 4) * i, oy); ctx.lineTo(ox + (gw / 4) * i, oy + gh); ctx.stroke(); }
      for (let i = 0; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(ox, oy + (gh / 3) * i); ctx.lineTo(ox + gw, oy + (gh / 3) * i); ctx.stroke(); }
      // mission marker
      const mx = ox + gw * 0.62, my = oy + gh * 0.42;
      circle(ctx, mx, my, 8 + Math.sin(t * 3) * 2, P.RED, 1.8);
      line(ctx, mx, my - 26, mx, my - 10, P.RED, 2);
      lead(ctx, mx, my, w * 0.86, h * 0.88, 'the marker: “want this?”', { al: 'right', c: P.RED });
      // the player dot wandering
      const k = (t * 0.05) % 1;
      dot(ctx, ox + gw * (0.1 + k * 0.8), oy + gh * (0.2 + Math.sin(k * 9) * 0.2), 4);
      txt(ctx, w * 0.5, h * 0.08, 'THE CITY, THE MARKER, SAVE-ANYTIME', { sz: 11 * S, al: 'center', c: P.RED });
    }

    if (m === 2) { // Skyrim checklist
      const ox = w * 0.12, oy = h * 0.5;
      line(ctx, ox, oy, w * 0.88, oy);
      let s = '';
      for (let i = 0; i < 24; i++) s += '? ';
      txt(ctx, ox, oy - h * 0.1, s, { sz: 15 * S, c: P.SOFT });
      // a progress bar eating the map
      const k = 0.3 + ping(t, 6) * 0.4;
      ctx.fillStyle = 'rgba(36,31,22,0.08)'; ctx.fillRect(ox, oy + 6, (w * 0.88 - ox) * k, h * 0.2);
      stroke(ctx, P.INK, 1.2); box(ctx, ox, oy + 6, w * 0.88 - ox, h * 0.2);
      line(ctx, ox + (w * 0.88 - ox) * k, oy + 2, ox + (w * 0.88 - ox) * k, oy + 6 + h * 0.2 + 4, P.RED, 2);
      txt(ctx, ox + (w * 0.88 - ox) * k + 6, oy + h * 0.1, 'COMPLETED 52%', { sz: 10 * S, c: P.RED });
      txt(ctx, w * 0.5, h * 0.12, 'OPENNESS, MEASURED — AND THEREFORE GRADED', { sz: 11 * S, al: 'center', c: P.RED });
      txt(ctx, w * 0.88, oy - h * 0.24, '×200', { sz: 11 * S, al: 'right', c: P.SOFT });
    }

    if (m === 3) { // BOTW
      // terrain
      stroke(ctx, P.INK, 1.4);
      poly(ctx, [[w * 0.1, h * 0.72], [w * 0.3, h * 0.34], [w * 0.42, h * 0.62], [w * 0.56, h * 0.24], [w * 0.72, h * 0.6], [w * 0.9, h * 0.4]]);
      line(ctx, w * 0.1, h * 0.72, w * 0.9, h * 0.72);
      // climbable dots anywhere
      [[0.3, 0.34], [0.42, 0.62], [0.56, 0.24], [0.72, 0.6]].forEach(([x, y]) => dot(ctx, w * x, h * y, 3, P.INK));
      // fire spreading
      const fr = 8 + ping(t, 5) * w * 0.06;
      circle(ctx, w * 0.36, h * 0.66, fr, P.RED, 1.4);
      ctx.setLineDash([2, 4]); circle(ctx, w * 0.36, h * 0.66, fr * 1.5, 'rgba(185,58,26,0.4)', 1); ctx.setLineDash([]);
      txt(ctx, w * 0.36, h * 0.84, 'fire spreads', { sz: 9.5 * S, al: 'center', c: P.RED });
      // paraglider arc
      const k = (t * 0.1) % 1;
      const gx = w * (0.56 + k * 0.3), gy = h * (0.24 + k * 0.34) - Math.sin(k * Math.PI) * h * 0.1;
      ctx.beginPath(); ctx.arc(gx, gy, 9, Math.PI, 0); ctx.stroke();
      line(ctx, gx - 9, gy, gx, gy + 8); line(ctx, gx + 9, gy, gx, gy + 8);
      txt(ctx, w * 0.5, h * 0.1, 'DELETE THE MARKERS. KEEP THE “WHY NOT?”', { sz: 11 * S, al: 'center', c: P.RED });
    }
  };
})();

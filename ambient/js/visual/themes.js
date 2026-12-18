// The four visual themes. Each is a small particle scene that reacts to what is
// actually sounding: melody notes spawn light where their pitch lands, loudness
// drives glow and motion, and each weather's accents have their own gesture.
//
// A theme is { id, init(w,h), update(state,…), draw(ctx,state,…) }. The scene
// manager owns the canvas, the crossfade between themes, and the audio reads.

const TAU = Math.PI * 2;

function gradient(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}

// ---------------------------------------------------------------- rain ----
const rain = {
  id: 'rain',
  init(w, h) {
    const streaks = [];
    const n = Math.floor(w / 6);
    for (let i = 0; i < n; i++) {
      streaks.push({
        x: Math.random() * w,
        y: Math.random() * h,
        len: 8 + Math.random() * 14,
        speed: 300 + Math.random() * 300,
        drift: 40 + Math.random() * 30,
      });
    }
    return { streaks, ripples: [], t: 0 };
  },
  update(s, w, h, dt, audio, events) {
    s.t += dt;
    const speedBoost = 1 + audio.level * 1.5;
    for (const r of s.streaks) {
      r.y += r.speed * speedBoost * dt;
      r.x += r.drift * dt;
      if (r.y > h) { r.y = -r.len; r.x = Math.random() * w; }
      if (r.x > w) r.x = 0;
    }
    const roofY = h * 0.82;
    for (const e of events) {
      if (e.layer === 'melody') {
        s.ripples.push({ x: e.x * w, y: roofY, r: 2, max: 30 + e.vel * 40, a: 0.5 });
      } else if (e.kind === 'droplet') {
        s.ripples.push({ x: Math.random() * w, y: roofY, r: 2, max: 50, a: 0.6 });
      }
    }
    s.ripples = s.ripples.filter((r) => (r.r += 40 * dt) < r.max);
    for (const r of s.ripples) r.a *= 0.96;
  },
  draw(ctx, s, w, h, audio) {
    ctx.fillStyle = gradient(ctx, w, h, [[0, '#2a3440'], [0.6, '#1c242e'], [1, '#141a21']]);
    ctx.fillRect(0, 0, w, h);
    // faint glow that breathes with loudness
    ctx.fillStyle = `rgba(127,184,212,${0.03 + audio.level * 0.05})`;
    ctx.fillRect(0, 0, w, h);
    // rain streaks
    ctx.strokeStyle = `rgba(160,200,220,${0.18 + audio.level * 0.2})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const r of s.streaks) {
      ctx.moveTo(r.x, r.y);
      ctx.lineTo(r.x - r.drift * 0.03, r.y + r.len);
    }
    ctx.stroke();
    // tin roof line
    const roofY = h * 0.82;
    ctx.strokeStyle = 'rgba(90,110,125,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, roofY); ctx.lineTo(w, roofY); ctx.stroke();
    // ripples on the roof
    for (const r of s.ripples) {
      ctx.strokeStyle = `rgba(150,200,225,${r.a})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r, r.r * 0.35, 0, 0, TAU);
      ctx.stroke();
    }
  },
};

// --------------------------------------------------------------- harbor ----
const harbor = {
  id: 'harbor',
  init(w, h) {
    return { glints: [], t: 0, shimmer: Array.from({ length: 24 }, () => Math.random() * TAU) };
  },
  update(s, w, h, dt, audio, events) {
    s.t += dt;
    const waterY = h * 0.55;
    for (const e of events) {
      if (e.layer === 'melody') {
        s.glints.push({ x: e.x * w, y: waterY + Math.random() * (h - waterY) * 0.7, life: 1, vel: e.vel });
      } else if (e.kind === 'ripple') {
        s.glints.push({ x: Math.random() * w, y: waterY + Math.random() * (h - waterY) * 0.6, life: 1, vel: 0.5 });
      }
    }
    for (const g of s.glints) g.life -= dt * 0.5;
    s.glints = s.glints.filter((g) => g.life > 0);
  },
  draw(ctx, s, w, h, audio) {
    const waterY = h * 0.55;
    // dusk sky
    ctx.fillStyle = gradient(ctx, w, h, [[0, '#2b1e3e'], [0.35, '#6e3a52'], [0.55, '#c96f3a'], [0.56, '#3a2a3e'], [1, '#14101e']]);
    ctx.fillRect(0, 0, w, h);
    // sun
    const sunY = waterY - h * 0.06;
    const sunR = h * 0.07 * (1 + audio.level * 0.3);
    const sg = ctx.createRadialGradient(w * 0.5, sunY, 0, w * 0.5, sunY, sunR * 3);
    sg.addColorStop(0, `rgba(255,190,120,${0.5 + audio.level * 0.3})`);
    sg.addColorStop(1, 'rgba(255,190,120,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = `rgba(255,210,150,${0.8})`;
    ctx.beginPath(); ctx.arc(w * 0.5, sunY, sunR, 0, TAU); ctx.fill();
    // water shimmer bands
    ctx.lineWidth = 2;
    for (let i = 0; i < s.shimmer.length; i++) {
      const y = waterY + ((i + 0.5) / s.shimmer.length) * (h - waterY);
      const amp = 3 + audio.mid * 10;
      const alpha = 0.05 + audio.level * 0.12 * (1 - i / s.shimmer.length);
      ctx.strokeStyle = `rgba(255,180,110,${alpha})`;
      ctx.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const yy = y + Math.sin(x * 0.02 + s.t * (0.5 + i * 0.05) + s.shimmer[i]) * amp;
        if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    // sun reflection column
    ctx.fillStyle = `rgba(255,190,120,${0.06 + audio.level * 0.1})`;
    ctx.fillRect(w * 0.5 - w * 0.03, waterY, w * 0.06, h - waterY);
    // melody glints on the water
    for (const g of s.glints) {
      ctx.fillStyle = `rgba(255,220,170,${g.life * 0.6 * g.vel})`;
      ctx.beginPath();
      ctx.ellipse(g.x, g.y, 3 + g.life * 6, 1.5, 0, 0, TAU);
      ctx.fill();
    }
  },
};

// --------------------------------------------------------------- forest ----
const forest = {
  id: 'forest',
  init(w, h) {
    const flakes = [];
    const n = Math.floor(w / 10);
    for (let i = 0; i < n; i++) {
      flakes.push({
        x: Math.random() * w, y: Math.random() * h,
        r: 0.8 + Math.random() * 2, speed: 15 + Math.random() * 25,
        drift: Math.random() * TAU,
      });
    }
    return { flakes, glints: [], t: 0, trees: this._trees(w, h) };
  },
  _trees(w, h) {
    const trees = [];
    const n = Math.max(5, Math.floor(w / 90));
    for (let i = 0; i < n; i++) {
      trees.push({ x: (i + 0.5) * (w / n) + (Math.random() - 0.5) * 30, h: h * (0.2 + Math.random() * 0.25), w: 30 + Math.random() * 30 });
    }
    return trees;
  },
  update(s, w, h, dt, audio, events) {
    s.t += dt;
    for (const f of s.flakes) {
      f.y += f.speed * (1 + audio.level) * dt;
      f.x += Math.sin(s.t * 0.5 + f.drift) * 10 * dt;
      if (f.y > h) { f.y = -2; f.x = Math.random() * w; }
    }
    for (const e of events) {
      if (e.layer === 'melody') {
        s.glints.push({ x: e.x * w, y: h * (0.15 + Math.random() * 0.3), life: 1, vel: e.vel });
      } else if (e.kind === 'ice') {
        for (let k = 0; k < 6; k++) {
          s.glints.push({ x: Math.random() * w, y: h * Math.random() * 0.6, life: 1, vel: 0.4 });
        }
      }
    }
    for (const g of s.glints) g.life -= dt * 0.6;
    s.glints = s.glints.filter((g) => g.life > 0);
  },
  draw(ctx, s, w, h, audio) {
    ctx.fillStyle = gradient(ctx, w, h, [[0, '#b8ccd8'], [0.5, '#8fa8b8'], [1, '#5f7686']]);
    ctx.fillRect(0, 0, w, h);
    // mist band
    ctx.fillStyle = `rgba(220,235,242,${0.15 + audio.level * 0.1})`;
    ctx.fillRect(0, h * 0.4, w, h * 0.2);
    // tree silhouettes
    ctx.fillStyle = 'rgba(40,55,66,0.85)';
    for (const t of s.trees) {
      ctx.beginPath();
      ctx.moveTo(t.x, h - t.h);
      ctx.lineTo(t.x - t.w / 2, h);
      ctx.lineTo(t.x + t.w / 2, h);
      ctx.closePath();
      ctx.fill();
    }
    // snow
    ctx.fillStyle = `rgba(240,248,252,${0.5 + audio.level * 0.3})`;
    for (const f of s.flakes) {
      ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, TAU); ctx.fill();
    }
    // crystalline glints (four-point stars)
    for (const g of s.glints) {
      const r = 4 + g.life * 8;
      ctx.strokeStyle = `rgba(220,240,250,${g.life * 0.8 * g.vel})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(g.x - r, g.y); ctx.lineTo(g.x + r, g.y);
      ctx.moveTo(g.x, g.y - r); ctx.lineTo(g.x, g.y + r);
      ctx.stroke();
    }
  },
};

// ----------------------------------------------------------------- city ----
const city = {
  id: 'city',
  init(w, h) {
    const buildings = [];
    const groundY = h * 0.78;
    let x = 0;
    while (x < w) {
      const bw = 30 + Math.random() * 60;
      const bh = h * (0.15 + Math.random() * 0.4);
      const cols = Math.max(1, Math.floor(bw / 14));
      const rows = Math.max(1, Math.floor(bh / 18));
      const windows = [];
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          windows.push({ c, r, lit: Math.random() < 0.18, flicker: Math.random() * TAU });
        }
      }
      buildings.push({ x, w: bw, h: bh, cols, rows, windows });
      x += bw + 4;
    }
    return { buildings, groundY, t: 0, sweeps: [], lit: new Map() };
  },
  update(s, w, h, dt, audio, events) {
    s.t += dt;
    // fade lit windows over ~6s
    for (const [k, v] of s.lit) {
      const nv = v - dt / 6;
      if (nv <= 0) s.lit.delete(k); else s.lit.set(k, nv);
    }
    for (const e of events) {
      if (e.layer === 'melody') {
        const b = s.buildings[Math.floor(e.x * s.buildings.length) % s.buildings.length];
        const win = b.windows[Math.floor(Math.random() * b.windows.length)];
        s.lit.set(b.x + ':' + win.c + ':' + win.r, 1);
      } else if (e.kind === 'car') {
        s.sweeps.push({ x: -100, life: 1 });
      }
    }
    for (const sw of s.sweeps) { sw.x += w * 0.4 * dt; sw.life -= dt * 0.3; }
    s.sweeps = s.sweeps.filter((sw) => sw.life > 0 && sw.x < w + 100);
  },
  draw(ctx, s, w, h, audio) {
    ctx.fillStyle = gradient(ctx, w, h, [[0, '#0d1020'], [0.6, '#1a1530'], [1, '#241a30']]);
    ctx.fillRect(0, 0, w, h);
    // moon
    ctx.fillStyle = `rgba(200,205,230,${0.5 + audio.level * 0.2})`;
    ctx.beginPath(); ctx.arc(w * 0.82, h * 0.16, h * 0.04, 0, TAU); ctx.fill();
    // buildings
    for (const b of s.buildings) {
      ctx.fillStyle = '#0a0d18';
      ctx.fillRect(b.x, s.groundY - b.h, b.w, b.h);
      const cw = b.w / b.cols, ch = b.h / b.rows;
      for (const win of b.windows) {
        const wx = b.x + win.c * cw + cw * 0.25;
        const wy = s.groundY - b.h + win.r * ch + ch * 0.25;
        const key = b.x + ':' + win.c + ':' + win.r;
        const litAmt = s.lit.get(key);
        let a = win.lit ? 0.5 + 0.2 * Math.sin(s.t * 2 + win.flicker) : 0.04;
        if (litAmt !== undefined) a = Math.max(a, litAmt * 0.9);
        ctx.fillStyle = `rgba(255,190,90,${a})`;
        ctx.fillRect(wx, wy, cw * 0.5, ch * 0.5);
      }
    }
    // street glow
    ctx.fillStyle = `rgba(140,120,200,${0.05 + audio.level * 0.08})`;
    ctx.fillRect(0, s.groundY, w, h - s.groundY);
    // car light sweeps
    for (const sw of s.sweeps) {
      const g = ctx.createLinearGradient(sw.x - 80, 0, sw.x + 80, 0);
      g.addColorStop(0, 'rgba(255,200,120,0)');
      g.addColorStop(0.5, `rgba(255,200,120,${0.25 * sw.life})`);
      g.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = g;
      ctx.fillRect(sw.x - 80, s.groundY - 20, 160, 20);
    }
  },
};

export const THEMES = { rain, harbor, forest, city };
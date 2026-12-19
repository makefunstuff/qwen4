// Play Archive — "The Long Rally" mini-games.
// Every plate now runs as a real retro screen: the game renders to its
// authentic native resolution (arcade/NES-class), with hand-built pixel
// sprites, a bitmap font, arcade HUD, scanlines, and WebAudio blips —
// then upscales nearest-neighbour inside the poster frame.
// Contract: window.PlayArchiveGames[scene] = {
//   hint, title, play() -> state, update(state, dt, keys, ptr),
//   draw(ctx, state, W, H, t), handleKey(state, event), handleClick(state, x, y)
// }
(() => {
  'use strict';

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  // ───────────────────────── audio: tiny arcade blips ─────────────────────
  const AUD = { ctx: null };
  function ac() {
    if (!AUD.ctx) {
      try { AUD.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
    }
    if (AUD.ctx.state === 'suspended') AUD.ctx.resume();
    return AUD.ctx;
  }
  function tone(f0, f1, dur, type, vol) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type || 'square'; o.volume;
    o.frequency.setValueAtTime(f0, c.currentTime);
    if (f1) o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), c.currentTime + dur);
    g.gain.setValueAtTime(vol || 0.035, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination);
    o.start(); o.stop(c.currentTime + dur + 0.02);
  }
  function noise(dur, vol) {
    const c = ac(); if (!c) return;
    const n = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, n, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i += 1) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const src = c.createBufferSource(); src.buffer = buf;
    const g = c.createGain(); g.gain.value = vol || 0.05;
    src.connect(g); g.connect(c.destination); src.start();
  }
  const SFX = {
    pongHit: () => tone(520, 0, 0.05, 'square', 0.05),
    pongScore: () => tone(160, 0, 0.22, 'square', 0.06),
    laser: () => tone(1150, 240, 0.09, 'square', 0.03),
    boom: () => noise(0.24, 0.07),
    chomp: () => tone(rand(240, 300), 140, 0.04, 'square', 0.02),
    power: () => tone(90, 320, 0.3, 'square', 0.04),
    ghostEaten: () => tone(200, 900, 0.25, 'square', 0.04),
    blip: () => tone(660, 0, 0.04, 'square', 0.03),
    clear: () => { tone(520, 0, 0.06); setTimeout(() => tone(660, 0, 0.06), 60); setTimeout(() => tone(880, 0, 0.12), 120); },
    jump: () => tone(240, 560, 0.12, 'square', 0.03),
    coin: () => { tone(990, 0, 0.06, 'square', 0.03); setTimeout(() => tone(1320, 0, 0.14, 'square', 0.03), 60); },
    stomp: () => noise(0.08, 0.06),
    shoot: () => noise(0.09, 0.09),
    shotgun: () => noise(0.14, 0.1),
    pain: () => tone(210, 90, 0.18, 'sawtooth', 0.05),
    thud: () => noise(0.05, 0.045),
    place: () => tone(320, 240, 0.05, 'triangle', 0.04),
    ding: () => tone(880, 0, 0.09, 'triangle', 0.035),
    alarm: () => tone(600, 400, 0.5, 'sawtooth', 0.03),
    win: () => { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0, 0.14, 'square', 0.04), i * 120)); },
    lose: () => { [330, 262, 196, 131].forEach((f, i) => setTimeout(() => tone(f, 0, 0.16, 'square', 0.04), i * 130)); },
    march: (n) => tone([88, 80, 70, 62][n % 4], 0, 0.07, 'square', 0.05),
    ufo: () => tone(520, 300, 0.12, 'sawtooth', 0.03),
  };

  // ───────────────────────── pixel screen engine ──────────────────────────
  function pixelScreen(nw, nh) {
    const c = document.createElement('canvas');
    c.width = nw; c.height = nh;
    const x = c.getContext('2d');
    x.imageSmoothingEnabled = false;
    return { c, x, nw, nh, s: 1, ox: 0, oy: 0 };
  }
  function present(ctx, scr, W, H, padX, padY) {
    const px = padX == null ? 70 : padX;
    const py = padY == null ? 20 : padY;
    const s = Math.max(1, Math.floor(Math.min((W - px * 2) / scr.nw, (H - py * 2) / scr.nh)));
    const ox = Math.floor((W - scr.nw * s) / 2);
    const oy = Math.floor((H - scr.nh * s) / 2);
    scr.W = W; scr.H = H; scr.s = s; scr.ox = ox; scr.oy = oy;
    ctx.fillStyle = '#050604';
    ctx.fillRect(ox - 6, oy - 6, scr.nw * s + 12, scr.nh * s + 12);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(scr.c, ox, oy, scr.nw * s, scr.nh * s);
    // subtle CRT scanlines over the game area
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    for (let y = 0; y < scr.nh * s; y += Math.max(3, s * 2)) {
      ctx.fillRect(ox, oy + y, scr.nw * s, Math.max(1, Math.floor(s * 0.4)));
    }
    ctx.strokeStyle = 'rgba(242,241,233,0.14)';
    ctx.lineWidth = 1;
    ctx.strokeRect(ox - 0.5, oy - 0.5, scr.nw * s + 1, scr.nh * s + 1);
    return { s, ox, oy };
  }
  // click (0..1 canvas) -> screen pixel coords (uses the last present rect)
  function toScreen(scr, nx, ny) {
    return { x: (nx * (scr.W || 0) - scr.ox) / (scr.s || 1), y: (ny * (scr.H || 0) - scr.oy) / (scr.s || 1) };
  }

  // ───────────────────────── 5x7 bitmap font ──────────────────────────────
  const FONT_G = {
    '0': ['01110','10001','10011','10101','11001','10001','01110'],
    '1': ['00100','01100','00100','00100','00100','00100','01110'],
    '2': ['01110','10001','00001','00010','00100','01000','11111'],
    '3': ['11111','00010','00100','00010','00001','10001','01110'],
    '4': ['00010','00110','01010','10010','11111','00010','00010'],
    '5': ['11111','10000','11110','00001','00001','10001','01110'],
    '6': ['00110','01000','10000','11110','10001','10001','01110'],
    '7': ['11111','00001','00010','00100','01000','01000','01000'],
    '8': ['01110','10001','10001','01110','10001','10001','01110'],
    '9': ['01110','10001','10001','01111','00001','00010','01100'],
    A: ['01110','10001','10001','11111','10001','10001','10001'],
    B: ['11110','10001','10001','11110','10001','10001','11110'],
    C: ['01110','10001','10000','10000','10000','10001','01110'],
    D: ['11100','10010','10001','10001','10001','10010','11100'],
    E: ['11111','10000','10000','11110','10000','10000','11111'],
    F: ['11111','10000','10000','11110','10000','10000','10000'],
    G: ['01110','10001','10000','10111','10001','10001','01111'],
    H: ['10001','10001','10001','11111','10001','10001','10001'],
    I: ['01110','00100','00100','00100','00100','00100','01110'],
    J: ['00111','00010','00010','00010','00010','10010','01100'],
    K: ['10001','10010','10100','11000','10100','10010','10001'],
    L: ['10000','10000','10000','10000','10000','10000','11111'],
    M: ['10001','11011','10101','10101','10001','10001','10001'],
    N: ['10001','11001','10101','10011','10001','10001','10001'],
    O: ['01110','10001','10001','10001','10001','10001','01110'],
    P: ['11110','10001','10001','11110','10000','10000','10000'],
    Q: ['01110','10001','10001','10001','10101','10010','01101'],
    R: ['11110','10001','10001','11110','10100','10010','10001'],
    S: ['01111','10000','10000','01110','00001','00001','11110'],
    T: ['11111','00100','00100','00100','00100','00100','00100'],
    U: ['10001','10001','10001','10001','10001','10001','01110'],
    V: ['10001','10001','10001','10001','10001','01010','00100'],
    W: ['10001','10001','10001','10101','10101','11011','10001'],
    X: ['10001','10001','01010','00100','01010','10001','10001'],
    Y: ['10001','10001','01010','00100','00100','00100','00100'],
    Z: ['11111','00001','00010','00100','01000','10000','11111'],
    ' ': ['00000','00000','00000','00000','00000','00000','00000'],
    '-': ['00000','00000','00000','11111','00000','00000','00000'],
    '.': ['00000','00000','00000','00000','01100','01100','00000'],
    ':': ['00000','01100','01100','00000','01100','01100','00000'],
    '!': ['00100','00100','00100','00100','00100','00000','00100'],
    '?': ['01110','10001','00001','00110','00100','00000','00100'],
    '/': ['00001','00010','00010','00100','01000','01000','10000'],
    '<': ['00010','00100','01000','10000','01000','00100','00010'],
    '>': ['01000','00100','00010','00001','00010','00100','01000'],
    '+': ['00000','00100','00100','11111','00100','00100','00000'],
    'x': ['00000','10001','01010','00100','01010','10001','00000'],
    '%': ['11001','11010','00010','00100','01000','01011','10011'],
    '(': ['00010','00100','01000','01000','01000','00100','00010'],
    ')': ['01000','00100','00010','00010','00010','00100','01000'],
  };
  function pxText(g, str, x, y, color, scale, align) {
    const s = scale || 1;
    const text = String(str).toUpperCase();
    const w = text.length * 6 * s - s;
    let px = x;
    if (align === 'center') px = Math.round(x - w / 2);
    if (align === 'right') px = Math.round(x - w);
    g.fillStyle = color;
    let cx = px;
    for (let i = 0; i < text.length; i += 1) {
      const glyph = FONT_G[text[i]] || FONT_G[' '];
      for (let r = 0; r < 7; r += 1) {
        const row = glyph[r];
        for (let cIdx = 0; cIdx < 5; cIdx += 1) {
          if (row[cIdx] === '1') g.fillRect(cx + cIdx * s, y + r * s, s, s);
        }
      }
      cx += 6 * s;
    }
    return px + w;
  }

  // pixel sprites: rows of chars, '.' transparent, palette maps chars->css
  function sprite(g, rows, x, y, pal, scale, flip) {
    const s = scale || 1;
    for (let r = 0; r < rows.length; r += 1) {
      const row = rows[r];
      for (let cIdx = 0; cIdx < row.length; cIdx += 1) {
        const ch = row[cIdx];
        if (ch === '.' || ch === ' ') continue;
        const col = pal[ch];
        if (!col) continue;
        const sx = flip ? row.length - 1 - cIdx : cIdx;
        g.fillStyle = col;
        g.fillRect(x + sx * s, y + r * s, s, s);
      }
    }
  }
  function spriteW(rows, scale) { return rows[0].length * (scale || 1); }
  function spriteH(rows, scale) { return rows.length * (scale || 1); }

  // poster-side chrome shared by every plate (design layer around the screen)
  function plateChrome(ctx, W, H, tag, side) {
    ctx.strokeStyle = 'rgba(242,241,233,0.10)';
    ctx.lineWidth = 1;
    ctx.strokeRect(10.5, 10.5, W - 21, H - 21);
    ctx.strokeStyle = window.__accent || '#ffb020';
    ctx.lineWidth = 2;
    const tick = 12;
    [[10.5, 10.5, 1, 1], [W - 10.5, 10.5, -1, 1], [10.5, H - 10.5, 1, -1], [W - 10.5, H - 10.5, -1, -1]].forEach(([x, y, sx, sy]) => {
      ctx.beginPath();
      ctx.moveTo(x + sx * tick, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * tick);
      ctx.stroke();
    });
    if (tag) {
      ctx.fillStyle = 'rgba(242,241,233,0.55)';
      ctx.font = '700 10px "Space Grotesk", sans-serif';
      ctx.textAlign = side === 'left' ? 'left' : 'center';
      ctx.fillText(tag, side === 'left' ? 24 : W / 2, H - 16);
      ctx.textAlign = 'left';
    }
  }
  // banner over the whole poster (win/lose)
  function banner(ctx, W, H, title, color, sub) {
    ctx.fillStyle = 'rgba(10,13,11,0.88)';
    ctx.fillRect(0, H / 2 - 56, W, 112);
    ctx.fillStyle = color;
    ctx.fillRect(0, H / 2 - 56, W, 2);
    ctx.fillRect(0, H / 2 + 54, W, 2);
    ctx.fillStyle = color;
    ctx.font = '30px Anton, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(title, W / 2, H / 2 - 2);
    if (sub) {
      ctx.fillStyle = '#f2f1e9';
      ctx.font = '9px ui-monospace, Menlo, Consolas, monospace';
      ctx.fillText(sub, W / 2, H / 2 + 30);
    }
    ctx.textAlign = 'left';
  }

  const Games = {};

  function serve(s, dir) {
    const b = s.ball;
    b.x = PONG_RES.w / 2; b.y = PONG_RES.h / 2;
    const angle = rand(-0.4, 0.4);
    const d = dir == null ? (Math.random() < 0.5 ? 1 : -1) : dir;
    b.vx = Math.cos(angle) * 66 * d;
    b.vy = Math.sin(angle) * 66;
    b.live = true;
    SFX.blip();
  }

  // ═══════════════════════ PONG — 224×256, Atari 1972 ═══════════════════════
  const PONG_RES = { w: 224, h: 256 };
  Games.pong = {
    title: 'PONG',
    hint: 'MOUSE OR ↑↓ — LEFT PADDLE · CLICK OR SPACE — SERVE',
    play() {
      const scr = pixelScreen(PONG_RES.w, PONG_RES.h);
      return {
        scr, py: 0.5, cpy: 0.5,
        ball: { x: 112, y: 128, vx: 62, vy: 44, live: false },
        wL: 0, wR: 0, serveT: 1.0, flash: 0, hit: 0, rally: 0, best: 0, over: 0,
      };
    },
    update(s, dt, keys, ptr) {
      s.flash = Math.max(0, s.flash - dt);
      s.hit = Math.max(0, s.hit - dt);
      if (s.over) return;
      // paddle: mouse when pointer is in the plate, else keys
      if (ptr && ptr.inside && ptr.y != null) {
        s.py += clamp(ptr.ny * 1.0 + 0.5 - s.py, -0.85 * dt, 0.85 * dt) * 1.6;
      }
      if (keys.has('arrowup') || keys.has('w')) s.py -= 0.68 * dt;
      if (keys.has('arrowdown') || keys.has('s')) s.py += 0.68 * dt;
      s.py = clamp(s.py, 0.13, 0.87);
      if (!s.ball.live) {
        s.serveT -= dt;
        if (s.serveT <= 0) serve(s);
        return;
      }
      // CPU: tracks with reaction error, beatable
      const target = s.ball.x > 100 ? s.ball.y / PONG_RES.h : 0.5 + Math.sin(performance.now() / 760) * 0.12;
      s.cpy += clamp(target - s.cpy, -0.62 * dt, 0.62 * dt);
      s.cpy = clamp(s.cpy, 0.13, 0.87);
      const b = s.ball;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < 12) { b.y = 12; b.vy = Math.abs(b.vy); SFX.pongHit(); }
      if (b.y > PONG_RES.h - 12) { b.y = PONG_RES.h - 12; b.vy = -Math.abs(b.vy); SFX.pongHit(); }
      if (b.x < 18 && b.vx < 0 && Math.abs(b.y - s.py * PONG_RES.h) < 20) {
        b.x = 18; b.vx = Math.abs(b.vx) * 1.06;
        b.vy = clamp(b.vy + (b.y - s.py * PONG_RES.h) * 3.2, -100, 100);
        SFX.pongHit(); s.hit = 0.1; s.rally += 1;
      }
      if (b.x > PONG_RES.w - 18 && b.vx > 0 && Math.abs(b.y - s.cpy * PONG_RES.h) < 20) {
        b.x = PONG_RES.w - 18; b.vx = -Math.abs(b.vx) * 1.06;
        b.vy = clamp(b.vy + (b.y - s.cpy * PONG_RES.h) * 3.2, -100, 100);
        SFX.pongHit(); s.hit = 0.1; s.rally += 1;
      }
      const sp = Math.hypot(b.vx, b.vy);
      if (sp > 150) { b.vx *= 150 / sp; b.vy *= 150 / sp; }
      if (b.x < -8) { s.wR += 1; SFX.pongScore(); s.best = Math.max(s.best, s.rally); s.rally = 0; serve(s, 1); }
      if (b.x > PONG_RES.w + 8) { s.wL += 1; SFX.pongScore(); s.flash = 0.25; s.best = Math.max(s.best, s.rally); s.rally = 0; serve(s, -1); }
      if (s.wL >= 11 || s.wR >= 11) { s.over = s.wL >= 11 ? 1 : -1; s.ball.live = false; if (s.over === 1) SFX.win(); else SFX.lose(); }
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (k === 'enter' && s.over) { Object.assign(s, Games.pong.play()); return true; }
      if (k === ' ' || k === 'enter') { if (!s.over) serve(s); return true; }
      return false;
    },
    handleClick(s, x, y) {
      if (s.over) { Object.assign(s, Games.pong.play()); return true; }
      const p = toScreen(s.scr, x, y);
      s.py = clamp(p.y / PONG_RES.h, 0.13, 0.87);
      if (!s.ball.live) serve(s);
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      g.fillStyle = '#000'; g.fillRect(0, 0, P.nw, P.nh);
      // big chunky scores
      pxText(g, String(s.wL), 70, 16, '#f2f1e9', 3, 'right');
      pxText(g, String(s.wR), 154, 16, '#f2f1e9', 3, 'left');
      // center net
      g.fillStyle = 'rgba(242,241,233,0.7)';
      for (let y = 52; y < P.nh - 8; y += 10) g.fillRect(112, y, 2, 6);
      // paddles (white blocks, authentic)
      const blink = s.flash > 0 && Math.floor(s.flash * 20) % 2 === 0;
      g.fillStyle = blink ? '#000' : '#f2f1e9';
      g.fillRect(10, s.py * P.nh - 16, 4, 32);
      g.fillStyle = s.hit > 0 ? '#ffffff' : '#f2f1e9';
      g.fillRect(P.nw - 14, s.cpy * P.nh - 16, 4, 32);
      // square ball
      if (s.ball.live) { g.fillStyle = '#f2f1e9'; g.fillRect(Math.round(s.ball.x) - 2, Math.round(s.ball.y) - 2, 4, 4); }
      else pxText(g, 'PUSH SPACE TO SERVE', P.nw / 2, P.nh - 36, Math.floor(t * 2) % 2 ? '#f2f1e9' : '#555', 1, 'center');
      if (s.over === 1) pxText(g, 'YOU WIN — ENTER', P.nw / 2, 128, '#f2f1e9', 1, 'center');
      if (s.over === -1) pxText(g, 'CPU WINS — ENTER', P.nw / 2, 128, '#f2f1e9', 1, 'center');
      if (s.rally >= 4 && s.ball.live) pxText(g, 'RALLY ' + s.rally, P.nw / 2, 44, '#8b978d', 1, 'center');
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'ATARI · 1972 · THE FIRST ARCADE SMASH', 'center');
    },
  };

  // ═══════════════ SPACE INVADERS — 224×256, Taito 1978 ═══════════════
  const INV = { w: 224, h: 256 };
  const INV_SPR = {
    smallA: ['...11...','..1111..','.111111.','11.11.11','11111111','...11...','..1..1..','.1....1.'],
    smallB: ['...11...','..1111..','.111111.','11.11.11','11111111','..1..1..','.1....1.','..1..1..'],
    medA: ['..1.....1..','...1...1...','..1111111..','.11.111.11.','11111111111','1.1111111.1','1.1.....1.1','...11.11...'],
    medB: ['..1.....1..','1..1...1..1','1.1111111.1','111.111.111','11111111111','.111111111.','1..1...1..1','11.......11'],
    bigA: ['...111111...','.1111111111.','111111111111','111..11..111','111111111111','...11..11...','..11.11.11..','.11.......11'],
    bigB: ['...111111...','.1111111111.','111111111111','111..11..111','111111111111','...11..11...','..1..11..1..','.1..1..1..1.'],
  };
  // UFO built separately (row lengths must match):
  INV_SPR.ufo = ['......11......','....111111....','...11111111...','.11.111111.11.','1111111111111111','..11111111111..','...11.11.11....'];
  const CANNON = ['......1......','.....111.....','.....111.....','.11111111111.','1111111111111','1111111111111'];
  const BOMBS = [
    ['1.1','.1.','1.1','.1.','1.1'],
    ['.1.','1.1','1.1','.1.','.1.'],
    ['.1.','111','.1.','111','.1.'],
  ];
  const GREEN = '#3ef23e'; const CGREEN = '#3ef23e';

  Games.invaders = {
    title: 'SPACE INVADERS',
    hint: '←→ MOVE · SPACE FIRE — CLEAR THE FLEET',
    play() {
      const scr = pixelScreen(INV.w, INV.h);
      const st = {
        scr, wave: 1, score: 0, hi: 2000, lives: 3,
        px: INV.w / 2, shot: null, bombs: [], boom: null,
        grid: [], dir: 1, stepT: 0, frame: 0, marchN: 0,
        ufo: null, ufoT: 8, dieT: 0, over: 0, msg: 1.6,
      };
      buildWave(st, 0);
      return st;
    },
    update(s, dt, keys) {
      if (s.over) return;
      s.msg = Math.max(0, s.msg - dt);
      if (s.dieT > 0) {
        s.dieT -= dt;
        if (s.dieT <= 0) {
          if (s.lives <= 0) { s.over = -1; SFX.lose(); return; }
          s.px = INV.w / 2; s.bombs = []; s.shot = null;
        }
        return;
      }
      if (keys.has('arrowleft') || keys.has('a')) s.px -= 96 * dt;
      if (keys.has('arrowright') || keys.has('d')) s.px += 96 * dt;
      s.px = clamp(s.px, 10, INV.w - 10);
      if ((keys.has(' ') || keys.has('arrowup')) && !s.shot) {
        s.shot = { x: s.px, y: 218 };
        SFX.laser();
      }
      // shot
      if (s.shot) {
        s.shot.y -= 260 * dt;
        if (s.shot.y < 30) s.shot = null;
      }
      // invader fleet step
      const alive = s.grid.filter((i) => i.alive);
      if (!alive.length) {
        s.wave += 1; s.score += 100; SFX.win();
        buildWave(s, Math.min(s.wave - 1, 4));
        return;
      }
      s.stepT += dt;
      const interval = Math.max(0.07, 0.055 + (alive.length / s.grid.length) * 0.42);
      if (s.stepT >= interval) {
        s.stepT = 0; s.frame ^= 1;
        let edge = 0;
        alive.forEach((i) => { i.x += s.dir * 4; edge = Math.max(edge, (i.dirHit || 0)); });
        if (alive.some((i) => i.x < 14 || i.x + invW(i.type) > INV.w - 14)) {
          s.dir *= -1;
          alive.forEach((i) => { i.y += 6; });
        }
        SFX.march(s.marchN++);
        // fleet crushes shelters it walks over
        alive.forEach((i) => {
          shelters(s).forEach((sh) => {
            if (i.y + 8 >= sh.y && i.y <= sh.y + sh.h && i.x + invW(i.type) > sh.x && i.x < sh.x + sh.w) {
              carve(sh, Math.max(0, Math.max(i.x - sh.x, 0)), 0, 99, 99, true);
            }
          });
        });
      }
      // bombs
      s.bombT = (s.bombT || 0) - dt;
      if (s.bombT <= 0 && s.bombs.length < 3) {
        s.bombT = rand(0.28, 0.8) * Math.max(0.5, alive.length / s.grid.length);
        const cols = {};
        alive.forEach((i) => { if (!cols[i.col] || i.y > cols[i.col].y) cols[i.col] = i; });
        const shooters = Object.values(cols);
        const sh = shooters[Math.floor(Math.random() * shooters.length)];
        if (sh) s.bombs.push({ x: sh.x + invW(sh.type) / 2 - 1, y: sh.y + 8, type: Math.floor(Math.random() * 3), t: 0 });
      }
      s.bombs.forEach((b) => { b.y += 88 * dt; b.t += dt; });
      s.bombs = s.bombs.filter((b) => b.y < 220);
      // ufo
      s.ufoT -= dt;
      if (!s.ufo && s.ufoT <= 0) {
        const ltr = Math.random() < 0.5;
        s.ufo = { x: ltr ? -16 : INV.w + 2, vx: ltr ? 42 : -42 };
        s.ufoT = rand(11, 18);
      }
      if (s.ufo) {
        s.ufo.x += s.ufo.vx * dt;
        if (Math.floor(s.ufo.t || 0) !== Math.floor((s.ufo.t || 0) + dt * 8)) SFX.ufo();
        s.ufo.t = (s.ufo.t || 0) + dt;
        if (s.ufo.x < -20 || s.ufo.x > INV.w + 20) s.ufo = null;
      }
      // collisions — shot vs fleet / ufo / bomb / shelters
      if (s.shot) {
        const px = s.shot.x; const py = s.shot.y;
        let hit = false;
        if (s.ufo && px > s.ufo.x && px < s.ufo.x + 16 && py > 22 && py < 32) {
          s.score += [50, 100, 150, 300][Math.floor(Math.random() * 4)];
          s.boom = { x: s.ufo.x + 8, y: 27, t: 0.35 };
          s.ufo = null; s.shot = null; SFX.boom(); hit = true;
        }
        if (!hit) {
          for (const i of s.grid) {
            if (!i.alive) continue;
            if (px > i.x && px < i.x + invW(i.type) && py > i.y && py < i.y + 8) {
              i.alive = false; s.score += [30, 20, 10][i.type];
              s.boom = { x: i.x + invW(i.type) / 2, y: i.y + 4, t: 0.3 };
              s.shot = null; SFX.boom(); hit = true; break;
            }
          }
        }
        if (!hit) {
          for (const b of s.bombs) {
            if (Math.abs(b.x + 1 - px) < 3 && Math.abs(b.y + 2 - py) < 4) {
              b.dead = true; s.shot = null; s.score += 1; SFX.blip(); hit = true; break;
            }
          }
        }
        if (!hit) {
          for (const sh of shelters(s)) {
            const lx = px - sh.x; const ly = py - sh.y;
            if (lx >= 0 && lx < sh.w && ly >= 0 && ly < sh.h) {
              carve(sh, lx, ly, 5, 5, false); s.shot = null; SFX.thud(); hit = true; break;
            }
          }
        }
      }
      // bombs vs cannon / shelters / shot
      s.bombs.forEach((b) => {
        if (b.dead) return;
        if (b.y > 216 && b.y < 228 && Math.abs(b.x + 1 - s.px) < 7) {
          b.dead = true; s.dieT = 0.9; s.lives -= 1; SFX.boom(); SFX.pain();
        }
        shelters(s).forEach((sh) => {
          const lx = b.x + 1 - sh.x; const ly = b.y - sh.y;
          if (lx >= 0 && lx < sh.w && ly >= 0 && ly < sh.h) { carve(sh, lx, ly, 5, 6, false); b.dead = true; SFX.thud(); }
        });
      });
      s.bombs = s.bombs.filter((b) => !b.dead);
      if (s.boom) { s.boom.t -= dt; if (s.boom.t <= 0) s.boom = null; }
      // fleet reached the cannon line
      if (alive.some((i) => i.y + 8 >= 216)) { s.lives = 0; s.dieT = 0.6; }
      s.hi = Math.max(s.hi, s.score);
    },
    handleKey(s, event) {
      if (event.key.toLowerCase() === 'enter' && s.over) { Object.assign(s, Games.invaders.play()); return true; }
      return false;
    },
    handleClick(s, x, y) {
      if (s.over) { Object.assign(s, Games.invaders.play()); return true; }
      const p = toScreen(s.scr, x, y);
      s.px = clamp(p.x, 10, INV.w - 10);
      if (!s.shot && s.dieT <= 0) { s.shot = { x: s.px, y: 218 }; SFX.laser(); }
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      g.fillStyle = '#000'; g.fillRect(0, 0, P.nw, P.nh);
      pxText(g, 'SCORE', 8, 6, '#fff', 1);
      pxText(g, pad(s.score, 5), 52, 6, GREEN, 1);
      pxText(g, 'HI', 100, 6, '#fff', 1);
      pxText(g, pad(s.hi, 5), 120, 6, '#ff4040', 1);
      pxText(g, 'WAVE ' + s.wave, 186, 6, '#b9c6f2', 1);
      // ufo
      if (s.ufo) sprite(g, INV_SPR.ufo, Math.round(s.ufo.x), 22, { 1: '#ff5050' });
      // fleet
      const fr = s.frame;
      s.grid.forEach((i) => {
        if (!i.alive) return;
        const rows = [INV_SPR.smallA, INV_SPR.smallB, INV_SPR.medA, INV_SPR.medB, INV_SPR.bigA, INV_SPR.bigB];
        const spr = i.type === 0 ? (fr ? rows[0] : rows[1]) : i.type === 1 ? (fr ? rows[2] : rows[3]) : (fr ? rows[4] : rows[5]);
        const col = i.type === 0 ? '#7dffa0' : i.type === 1 ? GREEN : '#8ef2ff';
        sprite(g, spr, Math.round(i.x), Math.round(i.y), { 1: col });
      });
      // shelters
      shelters(s).forEach((sh) => {
        g.fillStyle = GREEN;
        for (let r = 0; r < sh.h; r += 1) for (let c = 0; c < sh.w; c += 1) {
          if (sh.map[r * sh.w + c]) g.fillRect(sh.x + c, sh.y + r, 1, 1);
        }
      });
      // shot + bombs
      if (s.shot) { g.fillStyle = '#eafcff'; g.fillRect(Math.round(s.shot.x), Math.round(s.shot.y), 1, 6); }
      s.bombs.forEach((b) => {
        const spr = BOMBS[b.type];
        const off = Math.floor(b.t * 10) % 2;
        sprite(g, spr, Math.round(b.x), Math.round(b.y), { 1: '#f2f1e9' });
      });
      // cannon or death burst
      if (s.dieT > 0) {
        drawBoom(g, s.px, 222, (0.9 - s.dieT) / 0.9, '#ffb020');
      } else {
        sprite(g, CANNON, Math.round(s.px) - 6, 218, { 1: '#d6ffe0' });
      }
      if (s.boom) drawBoom(g, s.boom.x, s.boom.y, 1 - s.boom.t / 0.35, '#fff');
      // base line + lives + credit
      g.fillStyle = GREEN; g.fillRect(0, 236, P.nw, 1);
      pxText(g, 'BASE', 8, 241, GREEN, 1);
      for (let i = 0; i < s.lives - 1; i += 1) sprite(g, CANNON, 44 + i * 18, 240, { 1: GREEN }, 1);
      pxText(g, 'CREDIT 01', 170, 241, GREEN, 1);
      if (s.msg > 0 && Math.floor(t * 2) % 2) pxText(g, 'READY', P.nw / 2, 120, '#fff', 1, 'center');
      if (s.over === -1) pxText(g, 'GAME OVER', P.nw / 2, 124, '#ff4040', 2, 'center');
      if (s.over === -1) pxText(g, 'ENTER TO RESTART', P.nw / 2, 148, '#fff', 1, 'center');
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'TAITO · 1978 · THE MARCHING TEMPO IS THE HOOK', 'center');
    },
  };
  function pad(n, w) { return String(Math.max(0, Math.floor(n))).padStart(w, '0'); }
  function invW(type) { return type === 0 ? 8 : type === 1 ? 11 : 12; }
  function buildWave(s, drop) {
    s.grid = [];
    for (let r = 0; r < 4; r += 1) {
      for (let c = 0; c < 8; c += 1) {
        s.grid.push({
          alive: true, type: r === 0 ? 0 : r === 3 ? 2 : 1,
          x: 26 + c * 22, y: 44 + r * 18 + drop * 8, col: c,
        });
      }
    }
    s.dir = 1; s.msg = 1.2;
    s.sh = null;
  }
  function shelters(s) {
    if (!s.shelters) {
      s.shelters = [26, 78, 130, 182].map((x0) => {
        const w = 22; const h = 15;
        const map = new Uint8Array(w * h);
        for (let r = 0; r < h; r += 1) for (let c = 0; c < w; c += 1) {
          const notch = r > h - 5 && Math.abs(c - w / 2 + 0.5) < (r - (h - 6)) * 0.9;
          const slope = r < 4 && Math.abs(c - w / 2 + 0.5) < 6 - r * 1.5;
          map[r * w + c] = (notch || slope) ? 0 : 1;
        }
        return { x: x0, y: 186, w, h, map };
      });
    }
    return s.shelters;
  }
  function carve(sh, lx, ly, rw, rh) {
    for (let r = -rh; r <= rh; r += 1) for (let c = -rw; c <= rw; c += 1) {
      const rr = Math.round(ly) + r; const cc = Math.round(lx) + c;
      if (rr >= 0 && rr < sh.h && cc >= 0 && cc < sh.w && Math.random() < 0.8) sh.map[rr * sh.w + cc] = 0;
    }
  }
  function drawBoom(g, x, y, k, color) {
    g.fillStyle = color;
    const R = 2 + k * 7;
    for (let a = 0; a < 8; a += 1) {
      const ang = (a / 8) * Math.PI * 2 + 0.4;
      g.fillRect(Math.round(x + Math.cos(ang) * R) - 1, Math.round(y + Math.sin(ang) * R) - 1, 2 + (a % 2), 2);
    }
    g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
  }

  // ═══════════════════ PAC-MAN — 228×208, Namco 1980 ═══════════════════
  const PAC_RES = { w: 228, h: 208, cell: 12, ox: 6, oy: 26 };
  const PAC_MAZE = [
    '###################',
    '#o.......#.......o#',
    '#.##.###.#.###.##.#',
    '#.................#',
    '#.##.#.#####.#.##.#',
    '#....#...#...#....#',
    '####.### # ###.####',
    '#....#.......#....#',
    '#.##.#.#####.#.##.#',
    '#..#...#...#...#..#',
    '#.................#',
    '#o##.###.#.###.##o#',
    '#.................#',
    '###################',
  ];
  const MW = 19; const MH = 14;
  const pacCell = (cx, cy) => (cx < 0 || cx >= MW || cy < 0 || cy >= MH ? '#' : PAC_MAZE[cy][cx]);

  Games.pacman = {
    title: 'PAC-MAN',
    hint: 'ARROWS MOVE · EAT EVERY DOT — MIND THE GHOSTS',
    play() {
      const scr = pixelScreen(PAC_RES.w, PAC_RES.h);
      const dots = new Uint8Array(MW * MH);
      for (let y = 0; y < MH; y += 1) for (let x = 0; x < MW; x += 1) {
        const c = PAC_MAZE[y][x];
        dots[y * MW + x] = c === '.' ? 1 : c === 'o' ? 2 : 0;
      }
      const mk = (ix, iy, color, i) => ({
        x: PAC_RES.ox + ix * 12 + 6, y: PAC_RES.oy + iy * 12 + 6,
        dx: 0, dy: 0, color, i, fright: 0, dead: 0,
      });
      return {
        scr, dots, left: dots.reduce((a, v) => a + (v > 0 ? 1 : 0), 0),
        pac: { x: PAC_RES.ox + 9 * 12 + 6, y: PAC_RES.oy + 10 * 12 + 6, dx: 0, dy: 0, want: null, mouth: 0, dieT: 0 },
        ghosts: [mk(9, 6, '#ff3b30', 0), mk(8, 6, '#ff9ade', 1), mk(10, 6, '#41d7ff', 2), mk(9, 7, '#ffb020', 3)],
        score: 0, lives: 3, level: 1, combo: 0, power: 0, flash: 0, clearT: 0, over: 0,
      };
    },
    update(s, dt, keys) {
      if (s.over) return;
      if (s.dieT > 0) {
        s.dieT -= dt;
        if (s.dieT <= 0) {
          if (s.lives <= 0) { s.over = -1; SFX.lose(); return; }
          respawn(s);
        }
        return;
      }
      if (s.clearT > 0) {
        s.clearT -= dt;
        if (s.clearT <= 0) { s.level += 1; SFX.win(); resetLevel(s); }
        return;
      }
      const p = s.pac;
      let wx = 0; let wy = 0;
      if (keys.has('arrowleft') || keys.has('a')) wx = -1;
      if (keys.has('arrowright') || keys.has('d')) wx = 1;
      if (keys.has('arrowup') || keys.has('w')) wy = -1;
      if (keys.has('arrowdown') || keys.has('s')) wy = 1;
      if (wx || wy) p.want = { dx: wx, dy: wy };
      const speed = 62;
      movePacLike(p, s, wx, wy, speed, dt);
      p.mouth += dt * 11;
      // dots
      const ccx = Math.floor((p.x - PAC_RES.ox) / 12);
      const ccy = Math.floor((p.y - PAC_RES.oy) / 12);
      const di = ccy * MW + ccx;
      if (s.dots[di] > 0) {
        const big = s.dots[di] === 2;
        s.dots[di] = 0; s.left -= 1;
        s.score += big ? 50 : 10;
        if (big) { s.power = 6.5; SFX.power(); } else SFX.chomp();
        if (s.left <= 0) { s.clearT = 1.6; s.score += 100; }
      }
      if (s.power > 0) { s.power -= dt; s.ghosts.forEach((gh) => { if (!gh.dead) gh.fright = s.power; }); }
      else s.ghosts.forEach((gh) => { gh.fright = 0; });
      // ghosts
      s.ghosts.forEach((gh) => {
        if (gh.dead > 0) {
          gh.dead -= dt;
          if (gh.dead <= 0) { gh.x = PAC_RES.ox + 9 * 12 + 6; gh.y = PAC_RES.oy + 6 * 12 + 6; }
          return;
        }
        const sp = gh.fright > 0 ? 38 : 52 + s.level * 2;
        ghostStep(gh, p, sp, dt);
        if (Math.hypot(gh.x - p.x, gh.y - p.y) < 9) {
          if (gh.fright > 0) {
            gh.dead = 2.2; s.combo += 1;
            s.score += 100 * s.combo; SFX.ghostEaten();
          } else {
            s.lives -= 1; s.dieT = 1.2; s.combo = 0; SFX.pain(); SFX.boom();
          }
        }
      });
      s.flash = Math.max(0, s.flash - dt);
    },
    handleKey(s, event) {
      if (event.key.toLowerCase() === 'enter' && s.over) { Object.assign(s, Games.pacman.play()); return true; }
      return false;
    },
    handleClick(s, x, y) {
      if (s.over) { Object.assign(s, Games.pacman.play()); return true; }
      const p = toScreen(s.scr, x, y);
      const pac = s.pac;
      const dx = p.x - pac.x; const dy = p.y - pac.y;
      pac.want = Math.abs(dx) > Math.abs(dy)
        ? { dx: Math.sign(dx), dy: 0 }
        : { dx: 0, dy: Math.sign(dy) };
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      const C = PAC_RES.cell;
      g.fillStyle = '#000'; g.fillRect(0, 0, P.nw, P.nh);
      // score row
      pxText(g, '1UP', 8, 6, '#ff3b30', 1);
      pxText(g, pad(s.score, 4), 8, 15, '#fff', 1);
      pxText(g, 'HIGH', 100, 6, '#ffd7f7', 1, 'center');
      pxText(g, pad(Math.max(s.score, 10000), 4), 100, 15, '#fff', 1, 'center');
      pxText(g, 'LEVEL ' + s.level, P.nw - 8, 6, '#41d7ff', 1, 'right');
      // walls: neon outline on cell borders facing open space
      const blink = s.clearT > 0 && Math.floor(t * 8) % 2 === 0;
      g.strokeStyle = blink ? '#ffffff' : '#2b3df0';
      g.lineWidth = 2;
      for (let cy = 0; cy < MH; cy += 1) {
        for (let cx = 0; cx < MW; cx += 1) {
          if (pacCell(cx, cy) !== '#') continue;
          const x0 = PAC_RES.ox + cx * C; const y0 = PAC_RES.oy + cy * C;
          const open = (dx, dy) => pacCell(cx + dx, cy + dy) !== '#';
          g.beginPath();
          if (open(0, -1)) { g.moveTo(x0, y0 + 1); g.lineTo(x0 + C, y0 + 1); }
          if (open(0, 1)) { g.moveTo(x0, y0 + C - 1); g.lineTo(x0 + C, y0 + C - 1); }
          if (open(-1, 0)) { g.moveTo(x0 + 1, y0); g.lineTo(x0 + 1, y0 + C); }
          if (open(1, 0)) { g.moveTo(x0 + C - 1, y0); g.lineTo(x0 + C - 1, y0 + C); }
          g.stroke();
        }
      }
      // dots
      for (let cy = 0; cy < MH; cy += 1) for (let cx = 0; cx < MW; cx += 1) {
        const v = s.dots[cy * MW + cx];
        if (!v) continue;
        const x0 = PAC_RES.ox + cx * C + C / 2; const y0 = PAC_RES.oy + cy * C + C / 2;
        if (v === 2) {
          g.fillStyle = '#ffd9a8';
          const r = 3 + Math.sin(t * 7) * 1.2;
          g.beginPath(); g.arc(x0, y0, r, 0, 7); g.fill();
        } else { g.fillStyle = '#ffd9a8'; g.fillRect(x0 - 1, y0 - 1, 2, 2); }
      }
      // pac
      const p = s.pac;
      if (s.dieT > 0) {
        const k = 1 - s.dieT / 1.2;
        g.fillStyle = '#ffe14a';
        g.beginPath();
        g.arc(p.x, p.y, 5 * Math.max(0.1, 1 - k) + 0.5, 0, 7);
        g.fill();
        if (k > 0.5) { g.fillStyle = '#000'; g.fillRect(p.x - 1, p.y - 6, 2, 12); }
      } else {
        const m = 0.06 + Math.abs(Math.sin(p.mouth)) * 0.28;
        const ang = p.dx > 0 ? 0 : p.dx < 0 ? Math.PI : p.dy < 0 ? -Math.PI / 2 : p.dy > 0 ? Math.PI / 2 : 0;
        g.fillStyle = '#ffe14a';
        g.beginPath(); g.moveTo(p.x, p.y);
        g.arc(p.x, p.y, 5.5, ang + m * Math.PI, ang - m * Math.PI + Math.PI * 2);
        g.closePath(); g.fill();
      }
      // ghosts
      s.ghosts.forEach((gh) => {
        if (gh.dead > 0) {
          drawGhostEyes(g, gh.x, gh.y, 0, 0);
          return;
        }
        const fr = gh.fright > 0;
        const flash = fr && gh.fright < 2 && Math.floor(t * 8) % 2 === 0;
        drawGhost(g, gh.x, gh.y, fr ? (flash ? '#e8ecff' : '#2121de') : gh.color, fr && !flash, t);
      });
      // lives row
      for (let i = 0; i < s.lives - 1; i += 1) {
        g.fillStyle = '#ffe14a';
        g.beginPath();
        g.arc(12 + i * 14, P.nh - 7, 5, 0.25, 6.03);
        g.closePath(); g.fill();
      }
      if (s.dieT > 0 || s.clearT > 0) pxText(g, s.clearT > 0 ? 'LEVEL CLEAR!' : 'READY!', P.nw / 2, PAC_RES.oy + MH * C / 2, '#ffd700', 1, 'center');
      if (s.over === -1) {
        pxText(g, 'GAME OVER', P.nw / 2, 96, '#ff3b30', 2, 'center');
        pxText(g, 'ENTER TO RESTART', P.nw / 2, 120, '#fff', 1, 'center');
      }
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'NAMCO · 1980 · THE FIRST MASCOT, BORN FROM HUNGER', 'center');
    },
  };
  function respawn(s) {
    const st = Games.pacman.play();
    st.scr = s.scr; st.score = s.score; st.level = s.level; st.lives = s.lives;
    st.dots = s.dots; st.left = s.left;
    Object.assign(s, st);
  }
  function resetLevel(s) {
    const st = Games.pacman.play();
    st.scr = s.scr; st.score = s.score; st.level = s.level; st.lives = s.lives;
    Object.assign(s, st);
  }
  function movePacLike(p, s, wx, wy, speed, dt) {
    const C = PAC_RES.cell;
    const cx = Math.floor((p.x - PAC_RES.ox) / C);
    const cy = Math.floor((p.y - PAC_RES.oy) / C);
    const cxf = (p.x - PAC_RES.ox) % C; const cyf = (p.y - PAC_RES.oy) % C;
    const nearCenter = Math.abs(cxf - 6) < 3 && Math.abs(cyf - 6) < 3;
    if (nearCenter && p.want) {
      const nx = PAC_RES.ox + (cx + p.want.dx) * C + 6;
      const ny = PAC_RES.oy + (cy + p.want.dy) * C + 6;
      if (pacCell(cx + p.want.dx, cy + p.want.dy) !== '#') {
        p.x = nx; p.y = ny;
        p.dx = p.want.dx; p.dy = p.want.dy;
      } else { p.dx = 0; p.dy = 0; }
    }
    // glide
    let nx = p.x + p.dx * speed * dt;
    let ny = p.y + p.dy * speed * dt;
    const ncx = Math.floor((nx - PAC_RES.ox) / C);
    const ncy = Math.floor((ny - PAC_RES.oy) / C);
    if (pacCell(ncx, ncy) === '#') {
      // stop flush at cell centre
      nx = PAC_RES.ox + cx * C + 6; ny = PAC_RES.oy + cy * C + 6;
      p.dx = 0; p.dy = 0;
    }
    p.x = clamp(nx, PAC_RES.ox + 2, PAC_RES.ox + MW * C - 2);
    p.y = clamp(ny, PAC_RES.oy + 2, PAC_RES.oy + MH * C - 2);
  }
  function ghostStep(gh, pac, sp, dt) {
    const C = PAC_RES.cell;
    const cx = Math.floor((gh.x - PAC_RES.ox) / C);
    const cy = Math.floor((gh.y - PAC_RES.oy) / C);
    const cxf = (gh.x - PAC_RES.ox) % C; const cyf = (gh.y - PAC_RES.oy) % C;
    if (Math.abs(cxf - 6) < 2.6 && Math.abs(cyf - 6) < 2.6) {
      const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => (
        pacCell(cx + dx, cy + dy) !== '#' && !(dx === -gh.dx && dy === -gh.dy)
      ));
      if (dirs.length) {
        let pick;
        const roll = Math.random();
        if (gh.fright > 0) {
          pick = dirs[Math.floor(Math.random() * dirs.length)];
          // run away: prefer the exit that increases distance
          let best = pick; let bd = -1;
          dirs.forEach(([dx, dy]) => {
            const d = Math.hypot((cx + dx) * 12 - (pac.x - PAC_RES.ox), (cy + dy) * 12 - (pac.y - PAC_RES.oy));
            if (d > bd) { bd = d; best = [dx, dy]; }
          });
          pick = best;
        } else if (roll < 0.72) {
          let best = dirs[0]; let bd = 1e9;
          dirs.forEach(([dx, dy]) => {
            const d = Math.hypot((cx + dx) * 12 - (pac.x - PAC_RES.ox), (cy + dy) * 12 - (pac.y - PAC_RES.oy));
            if (d < bd) { bd = d; best = [dx, dy]; }
          });
          pick = best;
        } else pick = dirs[Math.floor(Math.random() * dirs.length)];
        gh.dx = pick[0]; gh.dy = pick[1];
        gh.x = PAC_RES.ox + (cx + gh.dx) * C + 6;
        gh.y = PAC_RES.oy + (cy + gh.dy) * C + 6;
      } else { gh.dx = -gh.dx; gh.dy = -gh.dy; }
    }
    gh.x += gh.dx * sp * dt;
    gh.y += gh.dy * sp * dt;
    gh.x = clamp(gh.x, PAC_RES.ox + 2, PAC_RES.ox + MW * C - 2);
    gh.y = clamp(gh.y, PAC_RES.oy + 2, PAC_RES.oy + MH * C - 2);
  }
  function drawGhost(g, x, y, color, frightened, t) {
    g.fillStyle = color;
    g.beginPath();
    g.arc(x, y - 1, 5.5, Math.PI, 0);
    g.lineTo(x + 5.5, y + 5);
    const wob = Math.floor(t * 8) % 2 === 0;
    for (let i = 0; i < 3; i += 1) {
      g.lineTo(x + 5.5 - (i + 0.5) * (11 / 3) - (wob ? 1 : -1), y + 2.6);
      g.lineTo(x + 5.5 - (i + 1) * (11 / 3), y + 5);
    }
    g.closePath(); g.fill();
    if (frightened) {
      g.fillStyle = '#fff';
      g.fillRect(x - 2.5, y - 2.5, 2, 2);
      g.fillRect(x + 0.8, y - 2.5, 2, 2);
      g.fillRect(x - 3.5, y + 1, 7, 1.4);
    } else {
      drawGhostEyes(g, x, y, 0, 0);
    }
  }
  function drawGhostEyes(g, x, y) {
    g.fillStyle = '#fff';
    g.fillRect(x - 3.5, y - 3, 3, 3.4);
    g.fillRect(x + 0.6, y - 3, 3, 3.4);
    g.fillStyle = '#2135f0';
    g.fillRect(x - 2.6, y - 2, 1.6, 1.8);
    g.fillRect(x + 1.4, y - 2, 1.6, 1.8);
  }

  // ══════════════════════ TETRIS — NES-CLASSIC, 1984 ══════════════════════
  const TR = { w: 176, h: 172, fx: 16, fy: 6, cell: 8, cols: 10, rows: 20 };
  const TR_P = {
    I: { c: '#00e8e8', m: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]] },
    O: { c: '#f0d000', m: [[1, 1], [1, 1]] },
    T: { c: '#a020f0', m: [[0, 1, 0], [1, 1, 1], [0, 0, 0]] },
    S: { c: '#00d020', m: [[0, 1, 1], [1, 1, 0], [0, 0, 0]] },
    Z: { c: '#f02020', m: [[1, 1, 0], [0, 1, 1], [0, 0, 0]] },
    J: { c: '#2040f0', m: [[1, 0, 0], [1, 1, 1], [0, 0, 0]] },
    L: { c: '#f08000', m: [[0, 0, 1], [1, 1, 1], [0, 0, 0]] },
  };
  const TR_KEYS = 'IOTSZJL';
  function trBag() {
    const a = TR_KEYS.split('');
    for (let i = a.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function trRot(m) {
    const n = m.length;
    const r = [];
    for (let y = 0; y < n; y += 1) { r.push([]); for (let x = 0; x < n; x += 1) r[y].push(m[n - 1 - x][y]); }
    return r;
  }
  function trHits(grid, m, ox, oy) {
    for (let y = 0; y < m.length; y += 1) for (let x = 0; x < m[y].length; x += 1) {
      if (!m[y][x]) continue;
      const gx = ox + x; const gy = oy + y;
      if (gx < 0 || gx >= TR.cols || gy >= TR.rows) return true;
      if (gy >= 0 && grid[gy][gx]) return true;
    }
    return false;
  }
  function trBlock(g, x, y, c) {
    g.fillStyle = c; g.fillRect(x, y, 7, 7);
    g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x, y, 7, 2); g.fillRect(x, y, 2, 7);
    g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(x, y + 5, 7, 2); g.fillRect(x + 5, y, 2, 7);
  }

  Games.tetris = {
    title: 'TETRIS',
    hint: '←→ MOVE · ↑ ROTATE · SPACE HARD-DROP · ↓ SOFT',
    play() {
      const scr = pixelScreen(TR.w, TR.h);
      const grid = [];
      for (let y = 0; y < TR.rows; y += 1) grid.push(new Array(TR.cols).fill(0));
      return {
        scr, grid, bag: [], next: null, piece: null,
        dropT: 0, lockT: 0, score: 0, lines: 0, level: 0,
        clearRows: null, clearT: 0, over: 0, flash: 0,
      };
    },
    update(s, dt, keys) {
      if (s.over) return;
      if (s.clearT > 0) {
        s.clearT -= dt;
        if (s.clearT <= 0) {
          s.clearRows.sort((a, b) => a - b).forEach((r) => {
            s.grid.splice(r, 1);
            s.grid.unshift(new Array(TR.cols).fill(0));
          });
          const n = s.clearRows.length;
          s.score += [0, 40, 100, 300, 1200][n] * (s.level + 1);
          s.lines += n; s.level = Math.floor(s.lines / 10);
          s.clearRows = null;
          s.flash = 0.18;
        }
        return;
      }
      if (!s.piece) spawn(s);
      const p = s.piece;
      if (!p) return;
      const keyMove = keys.has('arrowleft') || keys.has('a');
      const keyMoveR = keys.has('arrowright') || keys.has('d');
      if (trMove(s, p, keyMove ? -1 : keyMoveR ? 1 : 0)) s.dropT = Math.max(0, s.dropT - 0.02);
      const grav = Math.max(0.1, 0.72 - s.level * 0.06);
      const soft = keys.has('arrowdown') || keys.has('s');
      s.dropT += dt;
      const stepT = soft ? Math.min(grav, 0.045) : grav;
      while (s.dropT >= stepT) {
        s.dropT -= stepT;
        if (!trMove(s, p, 0, 1)) { s.lockT += stepT; break; } else s.lockT = 0;
      }
      if (trHits(s.grid, p.m, p.ox, p.oy + 1)) {
        s.lockT += dt;
        if (s.lockT > 0.45) lock(s);
      } else s.lockT = 0;
      s.flash = Math.max(0, s.flash - dt);
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (s.over) { if (k === 'enter') Object.assign(s, Games.tetris.play()); return k === 'enter'; }
      const p = s.piece;
      if (!p || s.clearT > 0) return false;
      if (k === 'arrowleft' || k === 'a') { trMove(s, p, -1); return true; }
      if (k === 'arrowright' || k === 'd') { trMove(s, p, 1); return true; }
      if (k === 'arrowdown' || k === 's') return true;
      if (k === 'arrowup' || k === 'x' || k === 'z') {
        const m = k === 'z' ? trRot(trRot(trRot(p.m))) : trRot(p.m);
        const kicks = [0, -1, 1, -2, 2];
        for (const dx of kicks) {
          if (!trHits(s.grid, m, p.ox + dx, p.oy)) {
            p.m = m; p.ox += dx; s.dropT = Math.max(0, s.dropT - 0.02); SFX.blip(); return true;
          }
        }
        return true;
      }
      if (k === ' ') {
        let n = 0;
        while (!trHits(s.grid, p.m, p.ox, p.oy + 1)) { p.oy += 1; n += 1; }
        s.score += n * 2; SFX.thud(); lock(s);
        return true;
      }
      return false;
    },
    handleClick(s, x, y) {
      if (s.over) { Object.assign(s, Games.tetris.play()); return true; }
      if (s.piece && s.clearT <= 0) {
        const m = trRot(s.piece.m);
        if (!trHits(s.grid, m, s.piece.ox, s.piece.oy)) { s.piece.m = m; SFX.blip(); }
      }
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      g.fillStyle = '#000'; g.fillRect(0, 0, P.nw, P.nh);
      // well
      g.fillStyle = '#0a0a12'; g.fillRect(TR.fx, TR.fy, TR.cols * 8, TR.rows * 8);
      // grid dots
      g.fillStyle = 'rgba(255,255,255,0.05)';
      for (let y = 0; y < TR.rows; y += 1) for (let x = 0; x < TR.cols; x += 1) g.fillRect(TR.fx + x * 8 + 4, TR.fy + y * 8 + 4, 1, 1);
      // settled blocks
      for (let y = 0; y < TR.rows; y += 1) for (let x = 0; x < TR.cols; x += 1) {
        const v = s.grid[y][x];
        if (v) trBlock(g, TR.fx + x * 8, TR.fy + y * 8, v);
      }
      // ghost + current
      if (s.piece && !s.clearT) {
        const p = s.piece;
        let gy = p.oy;
        while (!trHits(s.grid, p.m, p.ox, gy + 1)) gy += 1;
        g.globalAlpha = 0.22;
        drawPiece(g, p, gy, '#fff');
        g.globalAlpha = 1;
        drawPiece(g, p, p.oy, null);
      }
      // clearing rows flash
      if (s.clearT > 0) {
        g.fillStyle = Math.floor(t * 16) % 2 ? '#fff' : '#000';
        s.clearRows.forEach((r) => g.fillRect(TR.fx, TR.fy + r * 8, TR.cols * 8, 8));
      }
      // well border
      g.strokeStyle = s.flash > 0 ? '#fff' : '#8b8b9e';
      g.lineWidth = 2;
      g.strokeRect(TR.fx - 3, TR.fy - 3, TR.cols * 8 + 6, TR.rows * 8 + 6);
      // side panel
      pxText(g, 'NEXT', 112, 8, '#fff', 1);
      if (s.next) {
        const nm = TR_P[s.next];
        const m = nm.m;
        let minX = 9; let maxX = -1; let minY = 9; let maxY = -1;
        for (let y = 0; y < m.length; y += 1) for (let x = 0; x < m.length; x += 1) {
          if (m[y][x]) { minX = Math.min(minX, x); maxX = Math.max(maxX, x); minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
        }
        for (let y = minY; y <= maxY; y += 1) for (let x = minX; x <= maxX; x += 1) {
          if (m[y][x]) trBlock(g, 112 + (x - minX) * 8 + (3 - (maxX - minX + 1)) * 4, 22 + (y - minY) * 8, nm.c);
        }
      }
      pxText(g, 'SCORE', 112, 64, '#fff', 1);
      pxText(g, pad(s.score, 6), 112, 74, '#7dffa0', 1);
      pxText(g, 'LINES', 112, 96, '#fff', 1);
      pxText(g, pad(s.lines, 3), 112, 106, '#7dffa0', 1);
      pxText(g, 'LEVEL', 112, 128, '#fff', 1);
      pxText(g, pad(s.level, 2), 112, 138, '#ffb020', 1);
      if (s.over) {
        pxText(g, 'GAME OVER', TR.fx + 40, 80, '#f02020', 1, 'center');
        pxText(g, 'ENTER', TR.fx + 40, 94, '#fff', 1, 'center');
      }
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'PAZITNOV · 1984 · THE PUZZLE THAT NEVER ENDS', 'center');
    },
  };
  function drawPiece(g, p, oyOverride, force) {
    const m = p.m;
    for (let y = 0; y < m.length; y += 1) for (let x = 0; x < m[y].length; x += 1) {
      if (!m[y][x]) continue;
      const gy = (oyOverride == null ? p.oy : oyOverride) + y;
      if (gy < 0) continue;
      trBlock(g, TR.fx + (p.ox + x) * 8, TR.fy + gy * 8, force || TR_P[p.type].c);
    }
  }
  function trMove(s, p, dx, dy) {
    if (dx && !trHits(s.grid, p.m, p.ox + dx, p.oy)) { p.ox += dx; SFX.thud(); return true; }
    if (dy && !trHits(s.grid, p.m, p.ox, p.oy + dy)) { p.oy += dy; return true; }
    return false;
  }
  function spawn(s) {
    if (!s.bag.length) s.bag = trBag();
    const type = s.next || s.bag.pop();
    s.next = s.bag.pop();
    const m = TR_P[type].m.map((r) => r.slice());
    s.piece = { type, m, ox: type === 'O' ? 4 : 3, oy: 0 };
    s.dropT = 0; s.lockT = 0;
    if (trHits(s.grid, m, s.piece.ox, s.piece.oy)) { s.over = 1; s.piece = null; SFX.lose(); return; }
    SFX.blip();
  }
  function lock(s) {
    const p = s.piece;
    for (let y = 0; y < p.m.length; y += 1) for (let x = 0; x < p.m.length; x += 1) {
      if (!p.m[y][x]) continue;
      const gy = p.oy + y; const gx = p.ox + x;
      if (gy < 0) { s.over = 1; return; }
      s.grid[gy][gx] = TR_P[p.type].c;
    }
    s.piece = null;
    const rows = [];
    for (let y = 0; y < TR.rows; y += 1) if (s.grid[y].every((v) => v)) rows.push(y);
    if (rows.length) { s.clearRows = rows; s.clearT = 0.45; SFX.clear(); }
  }

  // ═════════════ SUPER PLUMBER BROS. — 256×240 NES-style, 1985 ═════════════
  const MR = { w: 256, h: 240, t: 16, cols: 140 };
  const M_SKIN = '#fcb080'; const M_RED = '#e02020'; const M_BLUE = '#2038ec'; const M_DK = '#6b3410';
  const MARIO_IDLE = [
    '....RRRR....',
    '...RRRRRRR..',
    '...DDSSK....',
    '..DSSSKSSS..',
    '..DSSSSKSS..',
    '..DSSSSSS...',
    '....SSSS....',
    '...RRBRR....',
    '..RRRBBRRR..',
    '.SSRBBBBRSS.',
    '.SSRBBBBRSS.',
    '...BBBBBB...',
    '....BBBB....',
    '...BBB.BBB..',
    '..DDD...DDD.',
    '..DDDD.DDDD.',
  ];
  const MARIO_RUN = [
    '....RRRR....',
    '...RRRRRRR..',
    '...DDSSK....',
    '..DSSSKSSS..',
    '..DSSSSKSS..',
    '..DSSSSSS...',
    '....SSSS....',
    '..RRRBBR....',
    '.SSRRBBRRR..',
    '.SSRBBBBR...',
    '...RBBBBB...',
    '....BBBB....',
    '...BBBB.....',
    '..BBB..BB...',
    '.DDD....BB..',
    '.DDD...DDD..',
  ];
  const MARIO_JUMP = [
    '....RRRR....',
    '...RRRRRRR..',
    '...DDSSK....',
    '..DSSSKSSS..',
    '..DSSSSKSS..',
    '..DSSSSSS...',
    '...RSSS.....',
    '..SSRBBRRR..',
    '.SSRBBBBRSS.',
    '.S.RBBBBB.S.',
    '...BBBBBB...',
    '..BBB.BBB...',
    '.DDD...BBB..',
    '.DDD....DD..',
    '.......DDDD.',
    '............',
  ];
  const GOOMBA = [
    ['....TTTT....', '..TTTTTTTT..', '.TTTTTTTTTT.', '.TTWWTWTWTT.', '.TTBKTWKBTT.', 'TTTTTTTTTTTT', 'T.TTTTTTTT.T', '..D.D..D.D..', '.DDD....DDD.', 'DDDD....DDDD'],
    ['....TTTT....', '..TTTTTTTT..', '.TTTTTTTTTT.', '.TTWWTWTWTT.', '.TTBKTWKBTT.', 'TTTTTTTTTTTT', 'T.TTTTTTTT.T', '..D.D..D.D..', '.DDD....DDD.', 'DDDD....DDDD'],
  ];
  const GOOM_PA = { T: '#b06820', W: '#fff', B: '#000', K: '#000', D: '#3a2000' };
  function buildMarioWorld() {
    const H = MR.h / MR.t; // 15
    const W = MR.cols;
    const g = [];
    for (let y = 0; y < H; y += 1) g.push(new Array(W).fill(0));
    const set = (x, y, v) => { if (x >= 0 && x < W && y >= 0 && y < H) g[y][x] = v; };
    // ground rows 13,14 with holes
    const holes = [[38, 39], [62, 64], [90, 91], [112, 113]];
    for (let x = 0; x < W; x += 1) {
      const isHole = holes.some(([a, b]) => x >= a && x <= b);
      if (!isHole) { set(x, 13, 1); set(x, 14, 1); }
    }
    // pipes: 6 = top pair tile, 5 = body
    [[22, 2], [30, 3], [46, 4], [70, 3], [98, 2], [120, 3]].forEach(([x, hgt]) => {
      for (let y = 13 - hgt; y < 13; y += 1) { set(x, y, y === 13 - hgt ? 6 : 5); set(x + 1, y, y === 13 - hgt ? 6 : 5); }
    });
    // bricks + ? blocks
    [[16, 9], [17, 9], [18, 9]].forEach(([x, y]) => set(x, y, x === 17 ? 3 : 2));
    [[41, 9], [42, 9], [43, 9], [44, 9], [45, 9]].forEach(([x, y]) => set(x, y, x % 2 ? 2 : 3));
    [[55, 5], [56, 5], [57, 5]].forEach(([x, y]) => set(x, y, y === 5 && x === 56 ? 3 : 2));
    [[74, 9], [75, 9], [76, 9]].forEach(([x, y]) => set(x, y, x === 75 ? 3 : 2));
    [[84, 5], [85, 5]].forEach(([x, y]) => set(x, y, 2));
    [[103, 9], [104, 9], [105, 9], [106, 9]].forEach(([x, y]) => set(x, y, x === 104 ? 3 : 2));
    // end staircase
    for (let i = 0; i < 4; i += 1) for (let y = 12 - i; y < 13; y += 1) set(124 + i, y, 1);
    // flag pole
    for (let y = 5; y < 13; y += 1) set(131, y, 7);
    return g;
  }
  function coinArcs() {
    const coins = [];
    [[23, 8], [24, 8], [32, 7], [33, 7], [47, 6], [48, 6], [71, 7], [72, 7],
      [38, 8], [39, 8], [62, 8], [63, 8], [64, 8], [90, 8], [91, 8],
      [55, 3], [56, 3], [57, 3], [84, 3], [85, 3]].forEach(([x, y]) => coins.push({ x: x * 16 + 4, y: y * 16 + 2, got: 0 }));
    return coins;
  }
  function makeGoombas() {
    return [20, 27, 35, 52, 58, 66, 80, 88, 100, 108, 117].map((c) => ({
      x: c * 16, y: 13 * 16 - 10, vx: -26, dead: 0, anim: 0,
    }));
  }

  Games.mario = {
    title: 'SUPER PLUMBER BROS.',
    hint: '←→ RUN · SPACE JUMP · STOMP GOOMBAS · REACH THE FLAG',
    play() {
      const scr = pixelScreen(MR.w, MR.h);
      return {
        scr, g: buildMarioWorld(), coins: coinArcs(), goombas: makeGoombas(), bumps: [],
        mx: 3 * 16, my: 12 * 16, vx: 0, vy: 0, onGround: false, face: 1, anim: 0,
        score: 0, got: 0, time: 400, lives: 3,
        cam: 0, dieT: 0, winT: 0, over: 0, invuln: 0,
      };
    },
    update(s, dt, keys) {
      if (s.over || s.winT > 1.8) return;
      if (s.winT > 0) {
        s.winT += dt;
        if (s.winT > 0.8) s.mx += 40 * dt;
        if (s.winT > 1.4 && s.over === 0) { s.over = 1; SFX.win(); }
        return;
      }
      if (s.dieT > 0) {
        s.dieT += dt; s.my -= 220 * dt; s.vy += 620 * dt * 0;
        if (s.dieT > 1.6) {
          s.lives -= 1;
          if (s.lives <= 0) { s.over = -1; SFX.lose(); return; }
          const keepLives = s.lives; const keepScore = s.score;
          Object.assign(s, Games.mario.play());
          s.lives = keepLives; s.score = keepScore; s.dieT = 0;
        }
        return;
      }
      // input
      const lft = keys.has('arrowleft') || keys.has('a');
      const rgt = keys.has('arrowright') || keys.has('d');
      const jump = keys.has(' ') || keys.has('arrowup') || keys.has('w') || keys.has('z');
      const acc = 460; const maxv = 110;
      if (lft && !rgt) { s.vx -= acc * dt; s.face = -1; }
      else if (rgt && !lft) { s.vx += acc * dt; s.face = 1; }
      else s.vx *= Math.pow(0.0015, dt);
      s.vx = clamp(s.vx, -maxv, maxv);
      if (jump && s.onGround) { s.vy = -300; s.onGround = false; SFX.jump(); }
      if (!jump && s.vy < -140) s.vy = -140;
      s.vy = Math.min(s.vy + 880 * dt, 340);
      // horizontal
      let nx = s.mx + s.vx * dt;
      const hw = 5; const hh = 7;
      const solidAt = (x, y) => {
        const tx = Math.floor(x / 16); const ty = Math.floor(y / 16);
        const v = (ty < 0 || ty >= 15 || tx < 0 || tx >= MR.cols) ? 0 : s.g[ty][tx];
        return { v, tx, ty };
      };
      if (s.vx > 0) {
        if (solidAt(nx + hw, s.my).v >= 1 && s.g[solidAt(nx + hw, s.my).ty][solidAt(nx + hw, s.my).tx] <= 6
          || (solidAt(nx + hw, s.my + 5).v >= 1 && solidAt(nx + hw, s.my + 5).v <= 6)
          || (solidAt(nx + hw, s.my + 11).v >= 1 && solidAt(nx + hw, s.my + 11).v <= 6)) {
          nx = solidAt(nx + hw, s.my).tx * 16 - hw - 0.1; s.vx = 0;
        }
      } else if (s.vx < 0) {
        const t1 = solidAt(nx - hw, s.my + 1); const t2 = solidAt(nx - hw, s.my + 6); const t3 = solidAt(nx - hw, s.my + 11);
        if ((t1.v >= 1 && t1.v <= 6) || (t2.v >= 1 && t2.v <= 6) || (t3.v >= 1 && t3.v <= 6)) {
          nx = (t1.tx + 1) * 16 + hw + 0.1; s.vx = 0;
        }
      }
      s.mx = clamp(nx, 8, MR.cols * 16 - 8);
      // vertical
      let ny = s.my + s.vy * dt;
      s.onGround = false;
      if (s.vy > 0) {
        const t = solidAt(s.mx, ny + 15);
        if (t.v >= 1 && t.v <= 6) {
          ny = t.ty * 16 - 15.01; s.vy = 0; s.onGround = true;
        }
      } else if (s.vy < 0) {
        const t = solidAt(s.mx, ny);
        const t2 = solidAt(s.mx + 4, ny); const t3 = solidAt(s.mx - 4, ny);
        const hitT = [t, t2, t3].find((q) => q.v >= 1 && q.v <= 6);
        if (hitT) {
          ny = (hitT.ty + 1) * 16 + 0.1; s.vy = 40;
          bumpBlock(s, hitT.tx, hitT.ty);
        }
      }
      s.my = ny;
      if (s.my > 246) { s.dieT = 0.01; SFX.pain(); return; }
      s.time -= dt * 2.5;
      if (s.time <= 0) { s.dieT = 0.01; return; }
      // coins
      s.coins.forEach((c) => {
        if (!c.got && Math.abs(c.x + 4 - s.mx) < 10 && Math.abs(c.y + 6 - (s.my + 7)) < 12) {
          c.got = 1; s.got += 1; s.score += 100; SFX.coin();
        }
      });
      // goombas
      s.invuln = Math.max(0, s.invuln - dt);
      s.goombas.forEach((gb) => {
        if (gb.dead > 0) { gb.dead -= dt; return; }
        gb.anim += dt;
        gb.x += gb.vx * dt;
        const ahead = solidAt(gb.x + (gb.vx < 0 ? -1 : 15), gb.y + 12);
        const under = solidAt(gb.x + (gb.vx < 0 ? -1 : 15), gb.y + 17);
        if ((ahead.v >= 1 && ahead.v <= 6) || under.v === 0) gb.vx *= -1;
        if (Math.abs(gb.x + 6 - s.mx) < 10 && Math.abs(gb.y + 5 - (s.my + 10)) < 10) {
          if (s.vy > 60 && s.my + 15 < gb.y + 8) {
            gb.dead = 0.5; s.vy = -190; s.score += 100; SFX.stomp();
          } else if (s.invuln <= 0) {
            s.dieT = 0.01; SFX.pain();
          }
        }
      });
      s.goombas = s.goombas.filter((gb) => !(gb.dead < 0));
      s.goombas.forEach((gb) => { if (gb.dead > 0) gb.dead -= 0; });
      // flag
      if (Math.abs(s.mx - 131 * 16 - 8) < 8 && s.winT === 0) { s.winT = 0.001; s.score += 2000; }
      s.anim += Math.abs(s.vx) * dt * 0.12;
      s.cam = clamp(s.mx - 96, 0, MR.cols * 16 - MR.w);
      s.bumps = s.bumps.filter((b) => (b.t += dt) < 0.25);
    },
    handleKey(s, event) {
      if (s.over && event.key.toLowerCase() === 'enter') { Object.assign(s, Games.mario.play()); return true; }
      return false;
    },
    handleClick(s, x, y) {
      if (s.over) { Object.assign(s, Games.mario.play()); return true; }
      const p = toScreen(s.scr, x, y);
      if (p.x > s.scr.nw / 2) s.mx += 1;
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      const cam = Math.floor(s.cam);
      // sky
      g.fillStyle = '#5c94fc'; g.fillRect(0, 0, P.nw, P.nh);
      // parallax scenery
      drawScenery(g, cam, t);
      // tiles
      const x0 = Math.floor(cam / 16); const x1 = x0 + 18;
      for (let ty = 0; ty < 15; ty += 1) {
        for (let tx = x0; tx <= x1 && tx < MR.cols; tx += 1) {
          const v = s.g[ty][tx];
          if (!v) continue;
          const x = tx * 16 - cam; const y = ty * 16;
          const bump = s.bumps.find((b) => b.tx === tx && b.ty === ty);
          const yo = bump ? -Math.sin((bump.t / 0.25) * Math.PI) * 6 : 0;
          drawTile(g, v, x, y + yo, tx, ty, t);
        }
      }
      // coins
      s.coins.forEach((c) => {
        if (c.got) return;
        const x = c.x - cam; if (x < -16 || x > 272) return;
        const wph = [6, 4, 2, 4][Math.floor(t * 8) % 4];
        g.fillStyle = '#f8d800';
        g.fillRect(Math.round(c.x - cam + 6 - wph / 2), c.y, wph, 12);
        g.fillStyle = '#b8860b';
        g.fillRect(Math.round(c.x - cam + 6 - wph / 4), c.y + 2, Math.max(1, wph / 2), 8);
      });
      // goombas
      s.goombas.forEach((gb) => {
        const x = Math.round(gb.x - cam); if (x < -16 || x > 272) return;
        if (gb.dead > 0) {
          sprite(g, ['............', '............', '..TTTTTTTT..', '.TTTTTTTTTT.', 'TTTTTTTTTTTT'].map((r) => r.replace(/[A-Z]/g, 'T')), x, gb.y + 6, GOOM_PA, 1, false);
          return;
        }
        const fr = Math.floor(gb.anim * 6) % 2;
        sprite(g, GOOMBA[fr], x, gb.y, GOOM_PA);
      });
      // mario
      if (!(s.dieT > 0 && Math.floor(s.dieT * 12) % 2)) {
        const frame = s.dieT > 0 ? MARIO_JUMP : !s.onGround ? MARIO_JUMP : Math.abs(s.vx) > 12 ? (Math.floor(s.anim) % 2 ? MARIO_RUN : MARIO_IDLE) : MARIO_IDLE;
        sprite(g, frame, Math.round(s.mx - cam - 6), Math.round(s.my), { R: M_RED, S: M_SKIN, B: M_BLUE, D: M_DK, K: '#000' }, 1, s.face < 0);
      } else {
        sprite(g, MARIO_JUMP, Math.round(s.mx - cam - 6), Math.round(s.my), { R: M_RED, S: M_SKIN, B: M_BLUE, D: M_DK, K: '#000' });
      }
      // HUD
      g.fillStyle = '#fff';
      pxText(g, 'MARIO', 16, 16, '#fff', 1);
      pxText(g, pad(s.score, 6), 16, 26, '#fff', 1);
      g.fillStyle = '#f8d800'; g.fillRect(96, 25, 5, 8);
      pxText(g, 'X' + pad(s.got, 2), 106, 26, '#fff', 1);
      pxText(g, 'WORLD', 150, 16, '#fff', 1);
      pxText(g, '1-1', 168, 26, '#fff', 1);
      pxText(g, 'TIME', 210, 16, '#fff', 1);
      pxText(g, pad(Math.max(0, Math.floor(s.time)), 3), 216, 26, '#fff', 1);
      if (s.dieT > 0) pxText(g, 'OUCH!', 128, 100, '#fff', 1, 'center');
      if (s.over === -1) {
        pxText(g, 'GAME OVER', 128, 110, '#fff', 2, 'center');
        pxText(g, 'ENTER TO RESTART', 128, 134, '#fff', 1, 'center');
      }
      if (s.over === 1) {
        pxText(g, 'COURSE CLEAR!', 128, 104, '#fff', 1, 'center');
        pxText(g, 'THANK YOU MARIO!', 128, 122, '#fff', 1, 'center');
        pxText(g, 'ENTER TO RESTART', 128, 140, '#fff', 1, 'center');
      }
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'NINTENDO · 1985 · THE JUMP MADE IT ALL POSSIBLE', 'center');
    },
  };
  function bumpBlock(s, tx, ty) {
    const v = s.g[ty][tx];
    if (v === 3) {
      s.g[ty][tx] = 4; s.score += 200; s.got += 1; s.time += 4;
      s.bumps.push({ tx, ty, t: 0 }); SFX.coin();
    } else if (v === 2) {
      s.g[ty][tx] = 4; s.score += 50; s.bumps.push({ tx, ty, t: 0 }); SFX.thud();
    }
  }
  function drawTile(g, v, x, y, tx, ty, t) {
    x = Math.round(x); y = Math.round(y);
    if (v === 1) { // ground block
      g.fillStyle = '#c84c0c'; g.fillRect(x, y, 16, 16);
      g.fillStyle = '#f8b878'; g.fillRect(x, y, 16, 2); g.fillRect(x, y, 2, 16);
      g.fillStyle = '#7c2800'; g.fillRect(x, y + 14, 16, 2); g.fillRect(x + 14, y, 2, 16);
      g.fillStyle = '#000'; g.fillRect(x + 7, y + 2, 2, 6); g.fillRect(x + 2, y + 9, 6, 2); g.fillRect(x + 10, y + 9, 4, 2);
    } else if (v === 2) { // brick
      g.fillStyle = '#c84c0c'; g.fillRect(x, y, 16, 16);
      g.fillStyle = '#000';
      g.fillRect(x, y + 3, 16, 1); g.fillRect(x, y + 8, 16, 1); g.fillRect(x, y + 13, 16, 1);
      g.fillRect(x + 4, y, 1, 3); g.fillRect(x + 12, y, 1, 3);
      g.fillRect(x + 8, y + 4, 1, 4); g.fillRect(x, y + 9, 1, 4); g.fillRect(x + 15, y + 9, 1, 4);
      g.fillRect(x + 4, y + 13, 1, 3); g.fillRect(x + 12, y + 13, 1, 3);
      g.fillStyle = '#f8b878'; g.fillRect(x, y, 16, 1);
    } else if (v === 3) { // ? block
      const glow = Math.floor(t * 4) % 2;
      g.fillStyle = glow ? '#f8a800' : '#e07000'; g.fillRect(x, y, 16, 16);
      g.fillStyle = '#000'; g.fillRect(x, y, 16, 1); g.fillRect(x, y + 15, 16, 1); g.fillRect(x, y, 1, 16); g.fillRect(x + 15, y, 1, 16);
      g.fillStyle = '#fcd8a8'; g.fillRect(x + 1, y + 1, 14, 1); g.fillRect(x + 1, y + 1, 1, 14);
      pxText(g, '?', x + 4, y + 5, '#fff', 1);
    } else if (v === 4) { // used block
      g.fillStyle = '#78624a'; g.fillRect(x, y, 16, 16);
      g.fillStyle = '#000'; g.fillRect(x, y, 16, 1); g.fillRect(x, y + 15, 16, 1); g.fillRect(x, y, 1, 16); g.fillRect(x + 15, y, 1, 16);
      g.fillStyle = '#483828'; g.fillRect(x + 2, y + 2, 12, 12);
    } else if (v === 5 || v === 6) { // pipe
      g.fillStyle = '#00a800'; g.fillRect(x, y, 16, 16);
      g.fillStyle = '#58d854'; g.fillRect(x + (tx % 2 ? 0 : 2), y, 4, 16);
      g.fillStyle = '#005800'; g.fillRect(x + 13, y, 3, 16);
      g.fillStyle = '#000'; g.fillRect(x, y, 1, 16); g.fillRect(x + 15, y, 1, 16);
      if (v === 6) {
        const dir = g;
        dir.fillStyle = '#00a800'; dir.fillRect(x - (tx % 2 ? 0 : 2), y + 2, 16 + (tx % 2 ? 2 : 2), 6);
        dir.fillStyle = '#58d854'; dir.fillRect(x - (tx % 2 ? 0 : 2), y + 2, 4, 6);
        dir.fillStyle = '#005800'; dir.fillRect(x + (tx % 2 ? 16 : 14), y + 2, 2, 6);
        dir.fillStyle = '#000';
        dir.fillRect(x - (tx % 2 ? 0 : 2), y + 1, 16 + (tx % 2 ? 2 : 2), 1);
        dir.fillRect(x - (tx % 2 ? 0 : 2), y + 8, 16 + (tx % 2 ? 2 : 2), 1);
      }
    } else if (v === 7) { // flag pole
      g.fillStyle = '#30a030';
      g.fillRect(x + 7, y, 2, 16);
      if (ty === 5) { g.fillStyle = '#f8f8f8'; g.fillRect(x + 6, y - 2, 4, 4); g.fillStyle = '#00a800'; g.fillRect(x + 8, y + 2, 12, 6); }
    }
  }
  function drawScenery(g, cam, t) {
    // hills
    for (let i = 0; i < 12; i += 1) {
      const hx = Math.round(i * 320 - cam * 0.4);
      if (hx < -80 || hx > 336) continue;
      g.fillStyle = '#00a800';
      hillAt(g, hx, 208, 3);
      hillAt(g, hx + 140, 208, 1);
    }
    // clouds
    for (let i = 0; i < 16; i += 1) {
      const cx = Math.round(i * 240 + 40 - cam * 0.25 - (t * 3) % 240);
      const cy = 36 + (i % 3) * 22;
      if (cx < -40 || cx > 300) continue;
      g.fillStyle = '#fff';
      g.fillRect(cx, cy + 5, 34, 5);
      g.fillRect(cx + 4, cy + 1, 12, 6);
      g.fillRect(cx + 16, cy - 1, 12, 7);
      g.fillRect(cx + 8, cy + 2, 20, 4);
    }
    // bushes
    for (let i = 0; i < 24; i += 1) {
      const bx = i * 160 + 90 - cam;
      if (bx < -40 || bx > 300) continue;
      g.fillStyle = '#00a800';
      g.fillRect(bx, 198, 24, 10);
      g.fillRect(bx + 4, 192, 16, 8);
      g.fillStyle = '#58d854';
      g.fillRect(bx + 2, 198, 20, 2);
    }
  }
  function hillAt(g, x, base, w) {
    const hh = w * 8 + 8;
    const half = 10 + w * 6;
    for (let r = 0; r < hh; r += 1) {
      const inset = Math.floor((hh - 1 - r) * (half - 3) / hh);
      g.fillRect(x + 10 - inset, base - r - 1, (inset + 3) * 2, 1);
    }
    g.fillStyle = '#006800';
    g.fillRect(x + 4, base - 6, 2, 2);
    g.fillRect(x + 14, base - 10, 2, 2);
    g.fillRect(x + 10, base - 14, 2, 2);
  }

  // ═════════════ DOOM-CLASSIC FIRST-PERSON SHOOTER — 256×160, 1993 ═════════════
  const DK = { w: 256, h: 160 };
  const DKMAP = [
    '########################',
    '#......................#',
    '#..T.................#.#',
    '#..T....####.........#.#',
    '#.......#..#....##.....#',
    '#.......#..#....##.....#',
    '#..##...#..#...........#',
    '#..##...####....T......#',
    '#..........##...T......#',
    '#..........##..........#',
    '####.####...##....####.#',
    '#........#..##.....##..#',
    '#..TT....#.......#..#..#',
    '#..TT....#..####.#.....#',
    '#........#..#..#.#..##.#',
    '#....#####..#..#.#..##.#',
    '#....#........##.......#',
    '#....#.....####....##..#',
    '#.........#....#...##..#',
    '####.#####..##.#.......#',
    '#..........###.#...TT..#',
    '#....##........#...TT..#',
    '#....##................#',
    '########################',
  ];
  const MW2 = 24; const MH2 = 24;
  const cellAt = (x, y) => (x < 0 || y < 0 || x >= MW2 || y >= MH2 ? '#' : DKMAP[Math.floor(y)][Math.floor(x)]);
  const solid = (x, y) => { const c = cellAt(x, y); return c === '#' || c === 'T'; };

  // procedural 16x16 textures packed 0xffrrggbb->ABGR for ImageData
  function buildTex(kind) {
    const t = new Uint32Array(256);
    const put = (x, y, r, g, b) => { t[(y & 15) * 16 + (x & 15)] = (255 << 24) | (b << 16) | (g << 8) | r; };
    const hash = (x, y) => ((x * 73 + y * 149 + kind * 31) % 17) - 8;
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        if (kind === 0) { // brick
          const mortar = y % 4 === 0 || (x + (Math.floor(y / 4) % 2) * 8) % 16 === 0;
          if (mortar) put(x, y, 90 + hash(x, y), 82 + hash(x, y), 78 + hash(x, y));
          else put(x, y, 148 + hash(x, y), 62 + hash(x, y + 3), 52 + hash(x, y));
        } else { // tech panel
          const seam = y % 8 === 0 || x % 8 === 0;
          const light = x % 8 === 4 && y > 4 && y < 12;
          if (light) put(x, y, 180, 200, 90);
          else if (seam) put(x, y, 30, 30, 44);
          else put(x, y, 66 + hash(x, y), 66 + hash(x, y), 84 + hash(x, y + 5));
        }
      }
    }
    return t;
  }
  const TEX_BRICK = buildTex(0);
  const TEX_TECH = buildTex(1);

  const IMP = [
    '.....oooo.......',
    '....oaaaao....',
    '...oaaaaaao...',
    '...oagaaago...',
    '...oakaaako...',
    '....oaaaao....',
    '...oobbbboo...',
    '..ooaaaaaooo..',
    '.oaoaaaaaaao.o',
    '.oa.aaaaaa.ao.',
    '.o..oaaaao..o.',
    '....oaaaao....',
    '....oaaoao....',
    '....oaaoao....',
    '...oaaaoaao...',
    '...ooo..ooo...',
  ];
  const IMP_PAL = { o: '#3a1d0e', a: '#8a4a20', g: '#b8ff3a', k: '#e01010', b: '#d8a050' };

  const DK_SPAWNS = [[8.5, 2.5], [18.5, 3.5], [21.5, 7.5], [3.5, 11.5], [21.5, 12.5], [5.5, 16.5],
    [13.5, 14.5], [16.5, 18.5], [2.5, 20.5], [14.5, 21.5], [20.5, 21.5], [9.5, 8.5]];

  Games.doom = {
    title: 'DOOM-CLASSIC',
    hint: 'MOUSE AIM OR ←→ · ↑↓ WALK · CLICK/SPACE FIRE — CLEAR 12 DEMONS',
    play() {
      const scr = pixelScreen(DK.w, DK.h);
      const img = scr.x.createImageData(DK.w, DK.h);
      return {
        scr, img,
        px: 1.6, py: 1.5, ang: 0.0, dirX: 1, dirY: 0, planeX: 0, planeY: 0.72,
        zbuf: new Float32Array(DK.w),
        health: 100, ammo: 50, kills: 0, total: DK_SPAWNS.length,
        demons: DK_SPAWNS.map(([x, y]) => ({ x, y, hp: 2, dead: 0, anim: Math.random() * 6, fireT: rand(1, 2.5), hurt: 0 })),
        balls: [], splats: [],
        fireCd: 0, muzzle: 0, dmgFlash: 0, bob: 0, walkSnd: 0,
        over: 0, msgT: 3,
      };
    },
    update(s, dt, keys, ptr) {
      if (s.over) return;
      s.msgT -= dt; s.fireCd -= dt; s.muzzle = Math.max(0, s.muzzle - dt);
      s.dmgFlash = Math.max(0, s.dmgFlash - dt * 2);
      // turning: keys, or mouse aim when hovering
      let turn = 0;
      if (keys.has('arrowleft') || keys.has('a')) turn -= 2.4;
      if (keys.has('arrowright') || keys.has('d')) turn += 2.4;
      if (ptr && ptr.inside && !turn) {
        const want = (ptr.nx || 0) * 1.15;
        turn = clamp(want, -2.2, 2.2);
      }
      if (turn) {
        const a = turn * dt;
        const cos = Math.cos(a); const sin = Math.sin(a);
        const dx = s.dirX * cos - s.dirY * sin;
        const dy = s.dirX * sin + s.dirY * cos;
        s.dirX = dx; s.dirY = dy;
        const px2 = s.planeX * cos - s.planeY * sin;
        const py2 = s.planeX * sin + s.planeY * cos;
        s.planeX = px2; s.planeY = py2;
      }
      let mv = 0;
      if (keys.has('arrowup') || keys.has('w')) mv = 2.6;
      if (keys.has('arrowdown') || keys.has('s')) mv = -1.9;
      if (mv) {
        const nx = s.px + s.dirX * mv * dt;
        const ny = s.py + s.dirY * mv * dt;
        if (!solid(nx + s.dirX * 0.2, s.py)) s.px = nx;
        if (!solid(s.px, ny + s.dirY * 0.2)) s.py = ny;
        s.bob += Math.abs(mv) * dt * 3;
        s.walkSnd -= dt;
        if (s.walkSnd <= 0) { s.walkSnd = 0.32; SFX.thud(); }
      }
      if ((keys.has(' ') || keys.has('control')) && s.fireCd <= 0) fire(s);
      // demons
      s.demons.forEach((dm) => {
        if (dm.dead > 0) { dm.dead -= dt; return; }
        dm.anim += dt; dm.hurt = Math.max(0, dm.hurt - dt);
        const dx = s.px - dm.x; const dy = s.py - dm.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 9 && dist > 0.8) {
          const sp = dist < 4 ? 1.8 : 1.15;
          const stepX = dm.x + (dx / dist) * sp * dt;
          const stepY = dm.y + (dy / dist) * sp * dt;
          if (!solid(stepX, dm.y)) dm.x = stepX;
          if (!solid(dm.x, stepY)) dm.y = stepY;
        }
        dm.fireT -= dt;
        if (dm.fireT <= 0 && dist < 8 && dist > 1.2) {
          dm.fireT = rand(1.7, 3.1);
          const sp = 3.4;
          s.balls.push({ x: dm.x, y: dm.y, vx: (dx / dist) * sp, vy: (dy / dist) * sp });
          tone(140, 60, 0.15, 'sawtooth', 0.03);
        }
        if (dist < 1.15) {
          dm.melee = (dm.melee || 0) - dt;
          if (dm.melee <= 0) { dm.melee = 1.1; hurtPlayer(s, 12); }
        }
      });
      // fireballs
      s.balls.forEach((b) => {
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (solid(b.x, b.y)) { b.dead = true; SFX.thud(); }
        if (Math.hypot(b.x - s.px, b.y - s.py) < 0.45) { b.dead = true; hurtPlayer(s, 9); }
      });
      s.balls = s.balls.filter((b) => !b.dead);
      s.splats = s.splats.filter((sp) => (sp.t += dt) < 1.2);
      if (s.kills >= s.total && !s.over) { s.over = 1; SFX.win(); }
    },
    fireOnce(s) { fire(s); },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (s.over && k === 'enter') { Object.assign(s, Games.doom.play()); return true; }
      return false;
    },
    handleClick(s, x, y) {
      if (s.over) { Object.assign(s, Games.doom.play()); return true; }
      fire(s);
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      renderDoomView(s, t);
      g.putImageData(s.img, 0, 0);
      // sprites: demons + fireballs, painter order
      const sprites = [];
      s.demons.forEach((dm) => {
        if (dm.dead < 0) return;
        sprites.push({ x: dm.x, y: dm.y, kind: 'd', o: dm });
      });
      s.balls.forEach((b) => sprites.push({ x: b.x, y: b.y, kind: 'f' }));
      const rel = sprites.map((sp) => ({ ...sp, d: (sp.x - s.px) ** 2 + (sp.y - s.py) ** 2 }))
        .sort((a, b) => b.d - a.d);
      const invDet = 1 / (s.planeX * s.dirY - s.dirX * s.planeY);
      rel.forEach((sp) => {
        const sx = sp.x - s.px; const sy = sp.y - s.py;
        const trX = invDet * (s.dirY * sx - s.dirX * sy);
        const trY = invDet * (-s.planeY * sx + s.planeX * sy);
        if (trY <= 0.15) return;
        const screenX = Math.floor((DK.w / 2) * (1 + trX / trY));
        const cell = Math.abs(DK.h / trY);
        if (sp.kind === 'd') {
          const o = sp.o;
          if (o.dead > 0) { // gib splat
            const w = Math.max(2, cell * 0.5); const yy = DK.h / 2 + cell / 2 - 2;
            g.fillStyle = '#a01010';
            g.fillRect(screenX - w / 2, yy - w / 8, w, w / 4);
            g.fillStyle = '#d03030';
            g.fillRect(screenX - w / 4, yy - w / 6, w / 3, w / 6);
            return;
          }
          const sh = cell * 0.75;
          const ps = sh / 16;
          const y0 = DK.h / 2 + cell / 2 - sh;
          const frames = Math.floor(o.anim * 5) % 2;
          for (let c = 0; c < 16; c += 1) {
            const px = Math.floor(screenX - sh / 2 + c * ps);
            if (px < 0 || px >= DK.w || s.zbuf[px] < trY) continue;
            for (let r = 0; r < 16; r += 1) {
              const ch = IMP[r][frames ? 15 - c : c];
              if (ch === '.' || !ch) continue;
              const shade = clamp(1.25 - trY / 9, 0.35, 1);
              const col = o.hurt > 0 ? '#fff' : IMP_PAL[ch];
              g.globalAlpha = 1;
              g.fillStyle = o.hurt > 0 ? '#ffffff' : shadeColor(col, shade);
              g.fillRect(px, Math.floor(y0 + r * ps), Math.ceil(ps), Math.ceil(ps));
            }
          }
        } else {
          const size = Math.max(2, cell / 5);
          const yy = DK.h / 2;
          if (screenX >= 0 && screenX < DK.w && s.zbuf[screenX] >= trY) {
            g.fillStyle = '#ff8020';
            g.fillRect(screenX - size / 2, yy - size / 2, size, size);
            g.fillStyle = '#ffe080';
            g.fillRect(screenX - size / 4, yy - size / 4, size / 2, size / 2);
          }
        }
      });
      // crosshair
      g.fillStyle = 'rgba(200,255,200,0.7)';
      g.fillRect(DK.w / 2 - 3, DK.h / 2 - 14, 1, 5);
      g.fillRect(DK.w / 2 + 2, DK.h / 2 - 14, 1, 5);
      g.fillRect(DK.w / 2 - 1, DK.h / 2 - 11, 3, 1);
      // pistol + muzzle flash
      const bobX = Math.sin(s.bob) * 3; const bobY = Math.abs(Math.cos(s.bob)) * 2;
      const gx = DK.w / 2 + 22 + bobX; const gy = DK.h - 26 + bobY;
      g.fillStyle = '#8b9098'; g.fillRect(gx - 3, gy - 14, 6, 16);
      g.fillStyle = '#5a5e66'; g.fillRect(gx - 1, gy - 16, 2, 6);
      g.fillStyle = '#7a5a3a'; g.fillRect(gx - 4, gy + 2, 8, 10);
      g.fillStyle = '#c8a06a'; g.fillRect(gx - 7, gy + 1, 6, 9);
      if (s.muzzle > 0) {
        g.fillStyle = '#fff0a0';
        g.fillRect(gx - 5, gy - 24, 10, 8);
        g.fillStyle = '#ffb020';
        g.fillRect(gx - 2, gy - 27, 4, 12);
      }
      // HUD status bar
      g.fillStyle = '#4a4a4a'; g.fillRect(0, DK.h - 22, DK.w, 22);
      g.fillStyle = '#2a2a2a'; g.fillRect(0, DK.h - 22, DK.w, 2);
      pxText(g, 'AMMO', 8, DK.h - 18, '#a8a8a8', 1);
      pxText(g, pad(s.ammo, 3), 8, DK.h - 9, '#7dff7d', 1);
      pxText(g, 'HEALTH', 62, DK.h - 18, '#a8a8a8', 1);
      pxText(g, pad(Math.max(0, s.health), 3) + '%', 62, DK.h - 9, s.health > 35 ? '#7dff7d' : '#ff5050', 1);
      // pixel marine face
      const hpp = s.health / 100;
      drawDoomFace(g, DK.w / 2 + 16, DK.h - 19, hpp, t, s.kills);
      pxText(g, 'KILLS ' + s.kills + '/' + s.total, DK.w - 8, DK.h - 18, '#a8a8a8', 1, 'right');
      pxText(g, s.over === 1 ? 'MISSION COMPLETE' : 'E1M1: HANGAR', DK.w - 8, DK.h - 9, s.over === 1 ? '#7dff7d' : '#ffb020', 1, 'right');
      if (s.dmgFlash > 0) { g.fillStyle = `rgba(200,0,0,${s.dmgFlash * 0.45})`; g.fillRect(0, 0, DK.w, DK.h); }
      if (s.msgT > 0 && !s.over) {
        pxText(g, 'CLICK OR SPACE TO FIRE', DK.w / 2, 8, 'rgba(255,255,255,0.75)', 1, 'center');
      }
      if (s.over) {
        pxText(g, s.over === 1 ? 'MISSION COMPLETE!' : 'YOU DIED', DK.w / 2, DK.h / 2 - 10, s.over === 1 ? '#7dff7d' : '#ff4040', 2, 'center');
        pxText(g, 'ENTER TO RESTART', DK.w / 2, DK.h / 2 + 12, '#fff', 1, 'center');
      }
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'ID SOFTWARE · 1993 · THE PROOF WAS IN THE PLAY', 'center');
    },
  };
  function hurtPlayer(s, n) {
    if (s.over) return;
    s.health -= n; s.dmgFlash = 0.6; SFX.pain();
    if (s.health <= 0) { s.health = 0; s.over = -1; SFX.lose(); }
  }
  function fire(s) {
    if (s.fireCd > 0 || s.over || s.ammo <= 0) return;
    s.fireCd = 0.28; s.muzzle = 0.09; s.ammo -= 1;
    SFX.shotgun();
    const spread = (Math.random() - 0.5) * 0.06;
    const cos = Math.cos(spread); const sin = Math.sin(spread);
    const rdx = s.dirX * cos - s.dirY * sin;
    const rdy = s.dirX * sin + s.dirY * cos;
    // hitscan along ray
    let hx = s.px; let hy = s.py;
    for (let i = 0; i < 200; i += 1) {
      hx += rdx * 0.05; hy += rdy * 0.05;
      if (solid(hx, hy)) break;
      const hit = s.demons.find((dm) => dm.dead <= 0 && Math.hypot(dm.x - hx, dm.y - hy) < 0.42);
      if (hit) {
        hit.hp -= 1; hit.hurt = 0.12;
        s.splats.push({ x: hit.x, y: hit.y, t: 0 });
        if (hit.hp <= 0) { hit.dead = 0.7; s.kills += 1; SFX.boom(); if (s.ammo < 50) s.ammo += 6; }
        break;
      }
    }
  }
  function shadeColor(hex, k) {
    const r = Math.floor(parseInt(hex.slice(1, 3), 16) * k);
    const gg = Math.floor(parseInt(hex.slice(3, 5), 16) * k);
    const b = Math.floor(parseInt(hex.slice(5, 7), 16) * k);
    return `rgb(${r},${gg},${b})`;
  }
  function drawDoomFace(g, x, y, hpp, t, kills) {
    const hurt = 1 - hpp;
    g.fillStyle = '#000'; g.fillRect(x - 1, y - 1, 16, 18);
    g.fillStyle = hurt > 0.6 ? '#b05040' : '#d8a06a';
    g.fillRect(x, y, 14, 16);
    g.fillStyle = '#5a3a1a'; g.fillRect(x, y, 14, 3);
    g.fillStyle = '#000';
    const look = Math.floor(t * 2) % 2 === 0 ? 0 : 1;
    g.fillRect(x + 2 + look, y + 5, 3, 2); g.fillRect(x + 9 + look, y + 5, 3, 2);
    if (hurt > 0.4) { g.fillStyle = '#c01010'; g.fillRect(x + 3, y + 8, 2, 3); g.fillRect(x + 10, y + 9, 2, 2); }
    g.fillStyle = hurt > 0.5 ? '#801818' : '#8a3a2a';
    g.fillRect(x + 4, y + 12, 6, 2);
  }
  function renderDoomView(s, t) {
    const { img } = s; const d = new Uint32Array(img.data.buffer);
    const w = DK.w; const h = DK.h; const halfH = h / 2;
    for (let y = 0; y < h; y += 1) {
      const p = y / h;
      let col;
      if (y < halfH) {
        const k = 1 - y / halfH;
        col = (58 - k * 30) | 0;
        col = (255 << 24) | (70 << 16) | (col << 8) | col;
      } else {
        const k = (y - halfH) / halfH;
        const r = (52 + k * 30) | 0; const gg = (40 + k * 22) | 0; const b = (28 + k * 16) | 0;
        col = (255 << 24) | (b << 16) | (gg << 8) | r;
      }
      d.fill(col, y * w, (y + 1) * w);
    }
    for (let x = 0; x < w; x += 1) {
      const cameraX = (2 * x) / w - 1;
      const rdx = s.dirX + s.planeX * cameraX;
      const rdy = s.dirY + s.planeY * cameraX;
      let mapX = Math.floor(s.px); let mapY = Math.floor(s.py);
      const ddx = Math.abs(1 / (rdx || 1e-9)); const ddy = Math.abs(1 / (rdy || 1e-9));
      let stepX; let stepY; let sideX; let sideY;
      if (rdx < 0) { stepX = -1; sideX = (s.px - mapX) * ddx; } else { stepX = 1; sideX = (mapX + 1 - s.px) * ddx; }
      if (rdy < 0) { stepY = -1; sideY = (s.py - mapY) * ddy; } else { stepY = 1; sideY = (mapY + 1 - s.py) * ddy; }
      let hit = 0; let side = 0; let tex;
      for (let guard = 0; guard < 48 && !hit; guard += 1) {
        if (sideX < sideY) { sideX += ddx; mapX += stepX; side = 0; }
        else { sideY += ddy; mapY += stepY; side = 1; }
        const c = cellAt(mapX, mapY);
        if (c === '#') { hit = 1; tex = TEX_BRICK; }
        else if (c === 'T') { hit = 1; tex = TEX_TECH; }
      }
      if (!hit) { s.zbuf[x] = 999; continue; }
      const dist = side === 0 ? sideX - ddx : sideY - ddy;
      const dd = Math.max(0.05, dist);
      s.zbuf[x] = dd;
      const lineH = Math.floor(h / dd);
      const y0 = Math.max(0, Math.floor(halfH - lineH / 2));
      const y1 = Math.min(h - 1, Math.floor(halfH + lineH / 2));
      let wallX = side === 0 ? s.py + dd * rdy : s.px + dd * rdx;
      wallX -= Math.floor(wallX);
      let texX = Math.floor(wallX * 16);
      if ((side === 0 && rdx > 0) || (side === 1 && rdy < 0)) texX = 16 - texX - 1;
      const step = 16 / lineH;
      let texPos = (y0 - halfH + lineH / 2) * step;
      const shade = clamp(1.35 - dd / 8, 0.28, 1) * (side === 1 ? 0.72 : 1);
      const sr = shade; 
      for (let y = y0; y <= y1; y += 1) {
        const ty = Math.min(15, Math.max(0, texPos | 0));
        texPos += step;
        const c0 = tex[ty * 16 + texX];
        const r = (c0 & 255) * sr;
        const gg = ((c0 >> 8) & 255) * sr;
        const b = ((c0 >> 16) & 255) * sr;
        d[y * w + x] = (255 << 24) | (((b | 0) << 16) | ((gg | 0) << 8) | (r | 0));
      }
    }
    // blood splats on ground near demons
    s.splats.forEach((sp) => {
      const sx = sp.x - s.px; const sy = sp.y - s.py;
      const invDet = 1 / (s.planeX * s.dirY - s.dirX * s.planeY);
      const trX = invDet * (s.dirY * sx - s.dirX * sy);
      const trY = invDet * (-s.planeY * sx + s.planeX * sy);
      if (trY <= 0.2) return;
      const screenX = Math.floor((DK.w / 2) * (1 + trX / trY));
      const cell = DK.h / trY;
      if (screenX < 0 || screenX >= DK.w) return;
      s.scr.x.fillStyle = `rgba(160,20,20,${0.9 - sp.t * 0.6})`;
      s.scr.x.fillRect(screenX - cell * 0.2, DK.h / 2 + cell * 0.35, cell * 0.4, cell * 0.09);
    });
  }

  // ═════════ THE SIMS — isometric build & mood, 256×192, 2000 ═════════
  const SM = { w: 256, h: 192, tileW: 32, tileH: 16, n: 7 };
  const SM_ITEMS = {
    bed: { name: 'BED', cost: 400, need: 'energy' },
    food: { name: 'FOOD', cost: 150, need: 'hunger' },
    tv: { name: 'TV', cost: 300, need: 'fun' },
    plant: { name: 'PLANT', cost: 100, need: 'social' },
    bath: { name: 'HYGIENE', cost: 250, need: 'hygiene' },
  };
  const SM_KEYS = ['bed', 'food', 'tv', 'plant', 'bath'];
  function isoX(tx, ty) { return SM.w / 2 + (tx - ty) * (SM.tileW / 2); }
  function isoY(tx, ty) { return 46 + (tx + ty) * (SM.tileH / 2); }
  Games.sims = {
    title: 'THE SIMS',
    hint: 'CLICK FLOOR TO BUILD · PICK ITEM WITH 1-5 — KEEP THE SIM ALIVE',
    play() {
      const scr = pixelScreen(SM.w, SM.h);
      return {
        scr,
        needs: { energy: 80, hunger: 80, fun: 80, social: 70, hygiene: 80 },
        placed: {}, sel: 'bed', money: 1200, score: 0,
        sim: { x: 3.5, y: 3.5, tx: 3.5, ty: 3.5, use: null, useT: 0, walk: 0 },
        mood: 1, toast: { txt: 'CLICK A TILE TO BUILD', t: 3 }, over: 0, stars: 0,
      };
    },
    update(s, dt, keys) {
      if (s.over) return;
      s.toast.t -= dt;
      Object.keys(s.needs).forEach((k) => { s.needs[k] = Math.max(0, s.needs[k] - dt * (k === 'social' ? 1.4 : 1.8)); });
      const sim = s.sim;
      // pick target: the placed item serving the lowest need
      if (!sim.use && sim.tx === sim.x) {
        const entries = Object.entries(s.placed);
        if (entries.length) {
          const worst = Object.keys(s.needs).sort((a, b) => s.needs[a] - s.needs[b])[0];
          const match = entries.find(([k, v]) => SM_ITEMS[k].need === worst && !v.busy);
          const any = entries.find(([k, v]) => !v.busy);
          const pickK = match || any;
          if (pickK) {
            sim.tx = pickK[1].tx + 0.5; sim.ty = pickK[1].ty + 0.5;
            sim.use = { kind: pickK[0], key: pickK[1] };
          }
        } else {
          sim.tx = 2 + Math.floor(Math.random() * 3); sim.ty = 2 + Math.floor(Math.random() * 3);
        }
      }
      // walk toward target
      const dx = sim.tx - sim.x; const dy = sim.ty - sim.y;
      const d = Math.hypot(dx, dy);
      if (d > 0.06) {
        const sp = 1.1 * dt;
        sim.x += (dx / d) * Math.min(sp, d); sim.y += (dy / d) * Math.min(sp, d);
        sim.walk += dt * 8;
      } else if (sim.use) {
        sim.useT += dt;
        if (sim.useT > 2) {
          const need = SM_ITEMS[sim.use.kind].need;
          s.needs[need] = Math.min(100, s.needs[need] + 55);
          s.score += 15; s.money += 60;
          sim.use.key.busy = false; sim.use = null; sim.useT = 0;
          s.toast = { txt: SM_ITEMS[Object.keys(s.placed).length % 5 ? 'tv' : 'bed'].name === 'X' ? '' : ':)', t: 0.8 };
          SFX.ding();
        }
      }
      const vals = Object.values(s.needs);
      s.mood = vals.reduce((a, v) => a + v, 0) / (vals.length * 100);
      if (Math.min(...vals) <= 0) { s.over = -1; SFX.lose(); return; }
      const kinds = new Set(Object.keys(s.placed));
      if (kinds.size >= 5 && s.mood > 0.72 && !s.over) { s.over = 1; s.stars = 5; SFX.win(); }
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (s.over && k === 'enter') { Object.assign(s, Games.sims.play()); return true; }
      const n = parseInt(k, 10);
      if (n >= 1 && n <= 5) { s.sel = SM_KEYS[n - 1]; SFX.blip(); return true; }
      return false;
    },
    handleClick(s, x, y) {
      if (s.over) { Object.assign(s, Games.sims.play()); return true; }
      const p = toScreen(s.scr, x, y);
      // toolbar?
      if (p.y > SM.h - 26) {
        const i = clamp(Math.floor((p.x - 24) / 42), 0, 4);
        s.sel = SM_KEYS[i]; SFX.blip();
        return true;
      }
      // iso pick
      const rx = p.x - SM.w / 2; const ry = p.y - 46;
      const tx = Math.floor((rx / (SM.tileW / 2) + ry / (SM.tileH / 2)) / 2);
      const ty = Math.floor((ry / (SM.tileH / 2) - rx / (SM.tileW / 2)) / 2);
      if (tx < 0 || ty < 0 || tx >= SM.n || ty >= SM.n) return true;
      const key = tx + ',' + ty;
      if (!s.placed[key]) {
        const cost = SM_ITEMS[s.sel].cost;
        if (s.money >= cost) {
          s.money -= cost; s.score += 25;
          s.placed[key] = { kind: s.sel, tx, ty, busy: false, t: 0 };
          s.toast = { txt: SM_ITEMS[s.sel].name + ' PLACED', t: 1.4 };
          SFX.place(); SFX.coin();
        } else s.toast = { txt: 'NOT ENOUGH SIMOLEONS', t: 1.4 };
      }
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      g.fillStyle = '#20242e'; g.fillRect(0, 0, P.nw, P.nh);
      // room walls
      g.fillStyle = '#3c3446';
      g.beginPath();
      g.moveTo(isoX(0, 0), isoY(0, 0) - 30); g.lineTo(isoX(SM.n, 0) + 16, isoY(SM.n, 0) - 30 - 0);
      g.moveTo(0, 0); g.lineTo(0, 0);
      g.closePath();
      for (let i = 0; i <= SM.n; i += 1) {
        g.fillStyle = i % 2 ? '#453b52' : '#3c3446';
      }
      // floor diamonds (painter order for items)
      for (let sum = 0; sum <= (SM.n - 1) * 2; sum += 1) {
        for (let tx = 0; tx < SM.n; tx += 1) {
          const ty = sum - tx;
          if (ty < 0 || ty >= SM.n) continue;
          const x0 = isoX(tx, ty); const y0 = isoY(tx, ty);
          diamond(g, x0, y0, '#8d8f7a', (tx + ty) % 2 ? '#979a83' : '#8d8f7a');
          const key = tx + ',' + ty;
          const it = s.placed[key];
          if (it) it.t += 0;
          if (it) drawSimItem(g, it, x0, y0, t);
          // hover hint on empty
        }
      }
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
      g.beginPath();
      for (let i = 0; i <= SM.n; i += 1) {
        g.moveTo(isoX(i, 0), isoY(i, 0)); g.lineTo(isoX(i, SM.n), isoY(i, SM.n));
        g.moveTo(isoX(0, i), isoY(0, i)); g.lineTo(isoX(SM.n, i), isoY(SM.n, i));
      }
      g.stroke();
      // back walls
      g.fillStyle = '#5a4a68';
      wall(g, isoX(0, 0), isoY(0, 0), isoX(SM.n, 0), isoY(SM.n, 0));
      wall(g, isoX(0, 0), isoY(0, 0), isoX(0, SM.n), isoY(0, SM.n), true);
      // sim + plumbob
      const sim = s.sim;
      const sx = isoX(sim.x, sim.y); const sy = isoY(sim.x, sim.y);
      const bob = Math.abs(Math.sin(sim.walk)) * 2;
      // shadow
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.beginPath(); g.ellipse(sx, sy + 1, 7, 3.5, 0, 0, 7); g.fill();
      drawSimPerson(g, sx, sy - bob, sim.use ? Math.floor(t * 6) % 2 : 0);
      drawPlumbob(g, sx, sy - 26 - bob, s.mood, t);
      // needs panel (right)
      const needs = Object.entries(s.needs);
      needs.forEach(([k, v], i) => {
        const y = 30 + i * 12;
        pxText(g, k.slice(0, 7), P.nw - 66, y, '#cfd0d8', 1);
        g.fillStyle = '#14151b'; g.fillRect(P.nw - 66, y + 8, 58, 2);
        g.fillStyle = v > 45 ? '#5ad060' : v > 20 ? '#f0c020' : '#e04040';
        g.fillRect(P.nw - 66, y + 8, Math.round((v / 100) * 58), 2);
      });
      // top HUD
      pxText(g, '§' + s.money, 8, 8, '#5ad060', 1);
      pxText(g, 'SCORE ' + s.score, 8, 18, '#fff', 1);
      if (s.toast.t > 0) pxText(g, s.toast.txt, P.nw / 2, 10, Math.floor(t * 3) % 2 ? '#fff' : '#9ab', 1, 'center');
      // toolbar
      g.fillStyle = '#14151b'; g.fillRect(0, P.nh - 26, P.nw, 26);
      g.fillStyle = '#2c2e38'; g.fillRect(0, P.nh - 26, P.nw, 2);
      SM_KEYS.forEach((k, i) => {
        const x = 24 + i * 42;
        const sel = s.sel === k;
        g.fillStyle = sel ? '#4a5a78' : '#20242e';
        g.fillRect(x - 2, P.nh - 22, 38, 18);
        if (sel) { g.strokeStyle = '#7df0ff'; g.lineWidth = 1; g.strokeRect(x - 2.5, P.nh - 22.5, 39, 19); }
        drawItemIcon(g, k, x + 2, P.nh - 19);
        pxText(g, String(i + 1), x + 30, P.nh - 12, sel ? '#fff' : '#666', 1);
      });
      if (s.over === 1) {
        pxText(g, '5-STAR HOME!', P.nw / 2, 90, '#5ad060', 2, 'center');
        pxText(g, 'ENTER TO RESTART', P.nw / 2, 112, '#fff', 1, 'center');
      }
      if (s.over === -1) {
        pxText(g, 'SIM MOODLETH', P.nw / 2, 90, '#e04040', 2, 'center');
        pxText(g, 'ENTER TO RESTART', P.nw / 2, 112, '#fff', 1, 'center');
      }
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'MAXIS · 2000 · LIVING IN A COMPUTER', 'center');
    },
  };
  function diamond(g, x, y, c1, c2) {
    g.fillStyle = c2 || c1;
    g.beginPath();
    g.moveTo(x, y); g.lineTo(x + 16, y + 8); g.lineTo(x, y + 16); g.lineTo(x - 16, y + 8);
    g.closePath(); g.fill();
  }
  function wall(g, x0, y0, x1, y1, left) {
    g.fillStyle = left ? '#4a3d58' : '#5a4a68';
    g.beginPath();
    g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineTo(x1, y1 - 30); g.lineTo(x0, y0 - 30);
    g.closePath(); g.fill();
  }
  function drawSimItem(g, it, x0, y0, t) {
    const x = x0; const y = y0 + 8;
    if (it.kind === 'bed') {
      g.fillStyle = '#8a5a2a'; g.fillRect(x - 12, y - 10, 24, 10);
      g.fillStyle = '#e8e8f0'; g.fillRect(x - 10, y - 14, 20, 8);
      g.fillStyle = '#d04040'; g.fillRect(x - 10, y - 16, 8, 5);
      if (it.busy) { g.fillStyle = '#fff'; pxText(g, 'Z', x + 12, y - 22 - Math.sin(t * 3) * 2, '#fff', 1); }
    } else if (it.kind === 'food') {
      g.fillStyle = '#7a7f88'; g.fillRect(x - 8, y - 8, 16, 8);
      g.fillStyle = '#d04028'; g.fillRect(x - 6, y - 12, 12, 5);
      g.fillStyle = '#5ad060'; g.fillRect(x - 3, y - 14, 6, 3);
    } else if (it.kind === 'tv') {
      g.fillStyle = '#28282e'; g.fillRect(x - 10, y - 18, 20, 14);
      const flick = it.busy ? ['#41d7ff', '#5ad060', '#f0c020', '#ff5050'][Math.floor(t * 10) % 4] : '#26364a';
      g.fillStyle = flick; g.fillRect(x - 8, y - 16, 16, 10);
      g.fillStyle = '#555'; g.fillRect(x - 2, y - 4, 4, 4);
    } else if (it.kind === 'plant') {
      g.fillStyle = '#9a5a30'; g.fillRect(x - 4, y - 6, 8, 6);
      g.fillStyle = '#2a9a3a';
      g.fillRect(x - 7, y - 14, 5, 6); g.fillRect(x + 2, y - 15, 5, 6);
      g.fillStyle = '#5ad060'; g.fillRect(x - 2, y - 18, 4, 10);
    } else if (it.kind === 'bath') {
      g.fillStyle = '#dfe8ee'; g.fillRect(x - 11, y - 9, 22, 9);
      g.fillStyle = '#9adcff'; g.fillRect(x - 9, y - 7, 18, 5);
      g.fillStyle = '#b0b8c0'; g.fillRect(x + 6, y - 13, 5, 5);
    }
  }
  function drawItemIcon(g, k, x, y) {
    if (k === 'bed') { g.fillStyle = '#e8e8f0'; g.fillRect(x, y + 3, 14, 6); g.fillStyle = '#d04040'; g.fillRect(x, y, 6, 5); }
    if (k === 'food') { g.fillStyle = '#d04028'; g.fillRect(x + 2, y + 2, 10, 7); g.fillStyle = '#5ad060'; g.fillRect(x + 4, y, 6, 3); }
    if (k === 'tv') { g.fillStyle = '#41d7ff'; g.fillRect(x, y + 1, 12, 8); g.fillStyle = '#123'; g.fillRect(x + 2, y + 3, 8, 4); }
    if (k === 'plant') { g.fillStyle = '#2a9a3a'; g.fillRect(x + 2, y, 8, 7); g.fillStyle = '#9a5a30'; g.fillRect(x + 3, y + 7, 6, 3); }
    if (k === 'bath') { g.fillStyle = '#9adcff'; g.fillRect(x, y + 3, 12, 5); g.fillStyle = '#dfe8ee'; g.fillRect(x, y + 2, 12, 1); }
  }
  function drawSimPerson(g, x, y, step) {
    // hair, shirt, pants — the classic green-plaid-shirt vibe
    g.fillStyle = '#f0c8a0'; g.fillRect(x - 2, y - 17, 5, 4); // head
    g.fillStyle = '#6a4020'; g.fillRect(x - 2, y - 18, 5, 2); // hair
    g.fillStyle = step ? '#3a7a3a' : '#468a46'; g.fillRect(x - 3, y - 13, 7, 6); // shirt
    g.fillStyle = '#3a3f6a'; g.fillRect(x - 3, y - 7, 7, 5); // pants
    g.fillStyle = '#2a2a30'; g.fillRect(x - 3 + (step ? 1 : 0), y - 2, 3, 2); g.fillRect(x + (step ? -1 : 0), y - 2, 3, 2);
    g.fillStyle = '#f0c8a0'; g.fillRect(x - 5, y - 12, 2, 4); g.fillRect(x + 4, y - 12, 2, 4); // arms
  }
  function drawPlumbob(g, x, y, mood, t) {
    const col = mood > 0.66 ? '#3ae03a' : mood > 0.33 ? '#f0e030' : '#e04040';
    const bob = Math.sin(t * 4) * 1.5;
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x, y - 7 + bob); g.lineTo(x + 3.5, y + bob); g.lineTo(x, y + 7 + bob); g.lineTo(x - 3.5, y + bob);
    g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.5)';
    g.beginPath();
    g.moveTo(x, y - 7 + bob); g.lineTo(x + 3.5, y + bob); g.lineTo(x, y + bob);
    g.closePath(); g.fill();
  }

  // ══════════ MINECRAFT-CLASSIC — block world, 256×160, 2009 ══════════
  const MC = { w: 256, h: 160, t: 8, cols: 32, rows: 20 };
  function mcHash(x, y) { let h = (x * 374761393 + y * 668265263); h = (h ^ (h >> 13)) * 1274126177; return ((h ^ (h >> 16)) & 7) - 3; }
  function buildMcWorld() {
    const g = [];
    for (let y = 0; y < MC.rows; y += 1) g.push(new Array(MC.cols).fill(0));
    const surface = [];
    let h = 11;
    for (let x = 0; x < MC.cols; x += 1) {
      if (x % 5 === 4) h = clamp(h + (Math.random() < 0.5 ? -1 : 1), 8, 13);
      surface.push(h);
      g[h][x] = 1; // grass
      g[h + 1] && (g[h + 1][x] = 2);
      g[h + 2] && (g[h + 2][x] = 2);
      for (let y = h + 3; y < MC.rows; y += 1) g[y][x] = 3;
    }
    // two trees
    [7, 21].forEach((tx) => {
      const gy = surface[tx];
      g[gy - 1][tx] = 4; g[gy - 2][tx] = 4;
      for (let lx = tx - 1; lx <= tx + 1; lx += 1) if (g[gy - 3]) g[gy - 3][lx] = 5;
      if (g[gy - 4]) { g[gy - 4][tx] = 5; }
    });
    return { grid: g, surface };
  }
  const MC_TILES = [
    { name: 'AIR' },
    { name: 'GRASS' }, { name: 'DIRT' }, { name: 'STONE' }, { name: 'WOOD' }, { name: 'LEAF' },
  ];
  Games.minecraft = {
    title: 'MINECRAFT-CLASSIC',
    hint: '←→ WALK · SPACE JUMP · CLICK MINE · X PLACE · 1-5 SELECT',
    play() {
      const scr = pixelScreen(MC.w, MC.h);
      const world = buildMcWorld();
      return {
        scr, grid: world.grid, surface: world.surface,
        px: 3 * 8 + 4, py: (world.surface[3] - 2) * 8, vy: 0, vx: 0, ground: false, face: 1, anim: 0,
        sel: 1, inv: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }, mined: 0, placed: 0,
        fx: 0, fy: 0, aim: 0, toast: { txt: 'MINE BLOCKS — BUILD SOMETHING', t: 3.4 },
        parts: [], over: 0, achievement: { txt: '', t: 0 }, gotAch: {},
      };
    },
    update(s, dt, keys, ptr) {
      const T = MC.t;
      const tileAt = (x, y) => {
        const tx = Math.floor(x / T); const ty = Math.floor((y - 0) / T);
        if (tx < 0 || tx >= MC.cols || ty < 0 || ty >= MC.rows) return 3;
        return s.grid[ty][tx];
      };
      const lft = keys.has('arrowleft') || keys.has('a');
      const rgt = keys.has('arrowright') || keys.has('d');
      if (lft) { s.vx = -34; s.face = -1; }
      else if (rgt) { s.vx = 34; s.face = 1; }
      else s.vx = 0;
      if ((keys.has(' ') || keys.has('arrowup') || keys.has('w')) && s.ground) { s.vy = -86; s.ground = false; SFX.jump(); }
      s.vy = Math.min(s.vy + 300 * dt, 130);
      // horizontal
      let nx = s.px + s.vx * dt;
      const hw = 3; const top = s.py + 1; const mid = s.py + 8; const bot = s.py + 15;
      if (s.vx > 0 && (tileAt(nx + hw, mid) || tileAt(nx + hw, bot))) nx = Math.floor((nx + hw) / T) * T - hw - 0.1;
      if (s.vx < 0 && (tileAt(nx - hw, mid) || tileAt(nx - hw, bot))) nx = (Math.floor((nx - hw) / T) + 1) * T + hw + 0.1;
      s.px = clamp(nx, 4, MC.w - 4);
      // vertical
      let ny = s.py + s.vy * dt;
      s.ground = false;
      if (s.vy > 0 && (tileAt(s.px - 2, ny + 16) || tileAt(s.px + 2, ny + 16))) {
        ny = Math.floor((ny + 16) / T) * T - 16.01; s.vy = 0; s.ground = true;
      } else if (s.vy < 0 && (tileAt(s.px - 2, ny) || tileAt(s.px + 2, ny))) {
        ny = (Math.floor(ny / T) + 1) * T + 0.1; s.vy = 20;
      }
      s.py = ny;
      if (s.py > MC.h + 40) { s.py = 0; s.vy = 0; } // fell in a hole? respawn
      s.anim += Math.abs(s.vx) * dt * 0.2;
      // aim = mouse tile
      if (ptr && ptr.inside) {
        const p = toScreen(s.scr, (ptr.nx || 0) + 0.5, (ptr.ny || 0) + 0.5);
        s.fx = Math.floor(p.x / T); s.fy = Math.floor(p.y / T);
      } else {
        s.fx = clamp(Math.floor(s.px / T) + s.face * 2, 0, MC.cols - 1);
        s.fy = clamp(Math.floor((s.py + 8) / T), 0, MC.rows - 1);
      }
      const reach = Math.hypot((s.fx + 0.5) * 8 - s.px, (s.fy + 0.5) * 8 - s.py - 8) < 46;
      s.aim = reach ? 1 : 0;
      s.toast.t -= dt;
      s.achievement.t = Math.max(0, s.achievement.t - dt);
      s.parts = s.parts.filter((pt) => (pt.life += dt) < 0.5);
      if (s.placed >= 8 && !s.gotAch.build) { s.gotAch.build = 1; s.achievement = { txt: 'ACHIEVEMENT GET: BUILDER', t: 3 }; SFX.win(); }
      if (s.mined >= 20 && !s.gotAch.miner) { s.gotAch.miner = 1; s.achievement = { txt: 'ACHIEVEMENT GET: ACQUIRE HILLS', t: 3 }; SFX.win(); }
    },
    mine(s) {
      const { fx: tx, fy: ty } = s;
      if (!s.aim || tx < 0 || ty < 0 || tx >= MC.cols || ty >= MC.rows) return;
      const v = s.grid[ty][tx];
      if (!v) return;
      s.grid[ty][tx] = 0;
      s.inv[v] = (s.inv[v] || 0) + 1;
      s.mined += 1;
      SFX.thud();
      for (let i = 0; i < 5; i += 1) s.parts.push({ x: tx * 8 + 4, y: ty * 8 + 4, vx: rand(-24, 24), vy: rand(-40, -8), life: 0, c: tileColor(v) });
    },
    place(s) {
      const { fx: tx, fy: ty } = s;
      if (!s.aim || tx < 0 || ty < 0 || tx >= MC.cols || ty >= MC.rows) return;
      if (s.grid[ty][tx]) return;
      if (!s.inv[s.sel]) { s.toast = { txt: 'NO ' + MC_TILES[s.sel].name + ' — MINE FIRST', t: 1.4 }; return; }
      // don't place inside player
      const bx = s.px; const by = s.py + 8;
      if (tx * 8 <= bx && bx < tx * 8 + 8 && ty * 8 <= by && by < ty * 8 + 16) return;
      s.grid[ty][tx] = s.sel;
      s.inv[s.sel] -= 1;
      s.placed += 1;
      SFX.place();
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (k === 'x' || k === 'e' || k === 'z') { Games.minecraft.place(s); return true; }
      const n = parseInt(k, 10);
      if (n >= 1 && n <= 5) { s.sel = n; return true; }
      return false;
    },
    handleClick(s, x, y) {
      const p = toScreen(s.scr, x, y);
      if (p.y > MC.h - 12) {
        const i = clamp(Math.floor((p.x - 64) / 19), 0, 4);
        s.sel = i + 1; return true;
      }
      const T = MC.t;
      s.fx = Math.floor(p.x / T); s.fy = Math.floor(p.y / T);
      const reach = Math.hypot((s.fx + 0.5) * 8 - s.px, (s.fy + 0.5) * 8 - s.py - 8) < 46;
      if (reach) Games.minecraft.mine(s);
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      // sky
      const grad = g.createLinearGradient(0, 0, 0, MC.h);
      grad.addColorStop(0, '#78a7ff'); grad.addColorStop(1, '#9fc3ff');
      g.fillStyle = grad; g.fillRect(0, 0, P.nw, P.nh);
      // sun + clouds
      g.fillStyle = '#fff8b0'; g.fillRect(212, 14, 14, 14);
      g.fillStyle = 'rgba(255,255,255,0.85)';
      [[20, 22], [90, 12], [150, 30]].forEach(([cx, cy]) => {
        const dx = (cx + t * 2) % (P.nw + 32) - 16;
        g.fillRect(dx, cy, 22, 5); g.fillRect(dx + 5, cy - 4, 12, 5);
      });
      // tiles
      for (let ty = 0; ty < MC.rows; ty += 1) {
        for (let tx = 0; tx < MC.cols; tx += 1) {
          const v = s.grid[ty][tx];
          if (!v) continue;
          drawMcTile(g, v, tx * 8, ty * 8, tx, ty);
        }
      }
      // cursor
      if (s.aim) {
        g.strokeStyle = 'rgba(0,0,0,0.8)';
        g.lineWidth = 1;
        g.strokeRect(s.fx * 8 + 0.5, s.fy * 8 + 0.5, 7, 7);
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(s.fx * 8, s.fy * 8, 8, 8);
      }
      // particles
      s.parts.forEach((pt) => {
        g.fillStyle = pt.c;
        g.fillRect(pt.x + pt.vx * pt.life, pt.y + pt.vy * pt.life + 60 * pt.life * pt.life, 2, 2);
      });
      // steve
      drawSteve(g, Math.round(s.px - 4), Math.round(s.py), s, t);
      // hotbar
      g.fillStyle = 'rgba(0,0,0,0.45)';
      g.fillRect(62, MC.h - 13, 5 * 19 + 4, 12);
      for (let i = 1; i <= 5; i += 1) {
        const x = 64 + (i - 1) * 19;
        g.strokeStyle = s.sel === i ? '#fff' : 'rgba(255,255,255,0.35)';
        g.lineWidth = s.sel === i ? 2 : 1;
        g.strokeRect(x + 0.5, MC.h - 12.5 + 0.5, 17, 11);
        drawMcTile(g, i, x + 4, MC.h - 11, 1, 0, true);
        const n = s.inv[i] || 0;
        if (n) pxText(g, String(n), x + 17, MC.h - 9, '#fff', 1, 'right');
      }
      pxText(g, 'MINED ' + s.mined + '  PLACED ' + s.placed, 6, 6, '#fff', 1);
      if (s.toast.t > 0) pxText(g, s.toast.txt, P.nw / 2, 24, Math.floor(t * 3) % 2 ? '#fff' : '#dfe8ff', 1, 'center');
      if (s.achievement.t > 0) {
        g.fillStyle = 'rgba(0,0,0,0.7)';
        g.fillRect(P.nw / 2 - 76, 36, 152, 14);
        g.strokeStyle = '#3ae03a'; g.strokeRect(P.nw / 2 - 76.5, 35.5, 153, 15);
        pxText(g, s.achievement.txt, P.nw / 2, 40, '#fff', 1, 'center');
      }
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'NOTCH · 2009 · EVERYTHING IS A BLOCK', 'center');
    },
  };
  function tileColor(v) {
    return { 1: '#5d9c33', 2: '#8a5a30', 3: '#7e7e7e', 4: '#6a4a20', 5: '#2f7d31' }[v] || '#fff';
  }
  function drawMcTile(g, v, x, y, tx, ty, icon) {
    const n = (a, b) => (icon ? 0 : mcHash(tx + a, ty + b));
    if (v === 1) {
      g.fillStyle = '#8a5a30'; g.fillRect(x, y, 8, 8);
      g.fillStyle = '#5d9c33'; g.fillRect(x, y, 8, 3);
      g.fillStyle = '#6fae3f'; g.fillRect(x + (n(1, 1) > 0 ? 2 : 5), y, 2, 1);
      g.fillStyle = '#4a7a28'; g.fillRect(x + (n(2, 3) > 0 ? 1 : 4), y + 3, 1, 1);
    } else if (v === 2) {
      g.fillStyle = '#8a5a30'; g.fillRect(x, y, 8, 8);
      g.fillStyle = '#6e4526'; g.fillRect(x + (n(1, 1) > 0 ? 2 : 5), y + (n(2, 2) > 0 ? 3 : 5), 2, 1);
    } else if (v === 3) {
      g.fillStyle = '#7e7e7e'; g.fillRect(x, y, 8, 8);
      g.fillStyle = '#6a6a6a'; g.fillRect(x + (n(1, 1) > 0 ? 1 : 4), y + 2, 2, 2);
      g.fillStyle = '#909090'; g.fillRect(x + (n(3, 1) > 0 ? 5 : 2), y + (n(3, 2) > 0 ? 5 : 1), 2, 1);
    } else if (v === 4) {
      g.fillStyle = '#6a4a20'; g.fillRect(x, y, 8, 8);
      g.fillStyle = '#573b18'; g.fillRect(x + 2, y, 1, 8); g.fillRect(x + 5, y, 1, 8);
    } else if (v === 5) {
      g.fillStyle = '#2f7d31'; g.fillRect(x, y, 8, 8);
      g.fillStyle = '#256428'; g.fillRect(x + (n(1, 1) > 0 ? 2 : 4), y + (n(2, 2) > 0 ? 2 : 4), 3, 2);
    }
  }
  function drawSteve(g, x, y, s, t) {
    const swing = Math.sin(s.anim * 6) * 2;
    // hair/head
    g.fillStyle = '#6a4020'; g.fillRect(x + 1, y, 6, 2);
    g.fillStyle = '#c98a5a'; g.fillRect(x + 1, y + 2, 6, 3);
    g.fillStyle = '#fff'; g.fillRect(x + 2, y + 3, 1, 1); g.fillRect(x + 5, y + 3, 1, 1);
    g.fillStyle = '#3a2a6a'; g.fillRect(x + 2, y + 3, 1, 1); g.fillRect(x + 4, y + 3, 1, 1);
    // shirt + arms
    g.fillStyle = '#2aa8a0'; g.fillRect(x + 1, y + 6, 6, 5);
    g.fillStyle = '#c98a5a';
    g.fillRect(x, y + 6 + (s.ground ? swing : 0), 1, 5);
    g.fillRect(x + 7, y + 6 - (s.ground ? swing : 0), 1, 5);
    // pants + shoes
    g.fillStyle = '#4a4a9a'; g.fillRect(x + 1, y + 11, 6, 3);
    g.fillStyle = '#333344'; g.fillRect(x + 1, y + 14, 2, 2); g.fillRect(x + 5, y + 14, 2, 2);
  }

  // ═══════ FORTNITE-CLASSIC — top-down last-one-standing, 256×192 ═══════
  const FN = { w: 256, h: 192 };
  const FN_TIERS = [
    { name: 'STICK', c: '#b0b0b0', dmg: 1, rate: 0.5 },
    { name: 'COMMON', c: '#9adc70', dmg: 1.6, rate: 0.42 },
    { name: 'UNCOMMON', c: '#4fa8ff', dmg: 2.2, rate: 0.36 },
    { name: 'RARE', c: '#c070f0', dmg: 3, rate: 0.3 },
    { name: 'GOLD', c: '#f0c020', dmg: 4.2, rate: 0.24 },
  ];
  Games.fortnite = {
    title: 'BATTLE ROYALE',
    hint: 'CLICK TO LAND · WASD/ARROWS MOVE · SPACE FIRE — LOOT, THEN WIN',
    play() {
      const scr = pixelScreen(FN.w, FN.h);
      const patches = [];
      for (let i = 0; i < 26; i += 1) patches.push({ x: rand(10, FN.w - 10), y: rand(10, FN.h - 10), r: rand(8, 26), c: Math.random() < 0.5 ? '#47793b' : '#3a6b30' });
      const houses = [
        { x: 40, y: 34, w: 34, h: 24, n: 'LOOT LAKE' },
        { x: 180, y: 120, w: 40, h: 26, n: 'PLEASANT' },
        { x: 150, y: 26, w: 28, h: 22, n: 'LAKE' },
      ];
      return {
        scr, phase: 'drop',
        px: 128, py: -10, dropTx: 128, dropTy: 96,
        vx: 0, vy: 0, faceX: 0, faceY: 1, hp: 100,
        tier: 0, fireCd: 0, shots: [], killFeed: [],
        chests: [[60, 60], [200, 60], [30, 150], [210, 150], [128, 40], [90, 140]].map(([x, y]) => ({ x, y, open: false, t: 0 })),
        bots: [[70, 100], [190, 90], [120, 150], [210, 40], [50, 60], [160, 80]].map(([x, y], i) => ({
          x, y, vx: 0, vy: 0, hp: 4 + i * 0.4, anim: 0, wanderT: 0, wx: x, wy: y, hurt: 0,
        })),
        storm: { cx: 128, cy: 96, r: 170, target: 160, t: 12 },
        alive: 7, kills: 0, time: 0, dmgFlash: 0, over: 0, feed: { txt: 'DROPPING IN — CLICK WHERE TO LAND', t: 4 },
      };
    },
    update(s, dt, keys) {
      s.time += dt; s.dmgFlash = Math.max(0, s.dmgFlash - dt * 2);
      s.feed.t -= dt;
      s.killFeed = s.killFeed.filter((k) => (k.t += dt) < 5);
      s.storm.t -= dt;
      if (s.storm.t <= 0) { s.storm.target = Math.max(18, s.storm.target - 26); s.storm.t = 14; SFX.alarm(); }
      s.storm.r += (s.storm.target - s.storm.r) * dt * 0.22;
      if (s.over) return;
      if (s.phase === 'drop') {
        const k = Math.min(1, dt * 1.6);
        s.px += (s.dropTx - s.px) * k;
        s.py += (s.dropTy - s.py) * k;
        if (Math.hypot(s.dropTx - s.px, s.dropTy - s.py) < 3) {
          s.phase = 'fight'; SFX.thud();
          s.feed = { txt: 'You landed. Find a chest.', t: 2.6 };
        }
        return;
      }
      // player move
      const sp = 52;
      let mx = 0; let my = 0;
      if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
      if (keys.has('arrowright') || keys.has('d')) mx += 1;
      if (keys.has('arrowup') || keys.has('w')) my -= 1;
      if (keys.has('arrowdown') || keys.has('s')) my += 1;
      if (mx || my) { const d = Math.hypot(mx, my); s.faceX = mx / d; s.faceY = my / d; }
      s.px = clamp(s.px + mx * sp * dt, 4, FN.w - 4);
      s.py = clamp(s.py + my * sp * dt, 4, FN.h - 12);
      // storm damage
      if (Math.hypot(s.px - s.storm.cx, s.py - s.storm.cy) > s.storm.r) {
        s.hp -= dt * 9; s.dmgFlash = Math.max(s.dmgFlash, 0.25);
        if (s.hp <= 0) { s.over = -1; SFX.lose(); return; }
      }
      // shooting
      s.fireCd -= dt;
      if (keys.has(' ') && s.fireCd <= 0) {
        s.fireCd = FN_TIERS[s.tier].rate;
        s.shots.push({ x: s.px + s.faceX * 6, y: s.py + s.faceY * 6, vx: s.faceX * 150, vy: s.faceY * 150, me: 1 });
        tone(820, 300, 0.07, 'square', 0.03);
      }
      // chests
      s.chests.forEach((c) => {
        c.t += dt;
        if (!c.open && Math.hypot(c.x - s.px, c.y - s.py) < 10) {
          c.open = true;
          s.tier = Math.min(FN_TIERS.length - 1, s.tier + 1);
          s.feed = { txt: 'Found ' + FN_TIERS[s.tier].name + ' gear!', t: 2.2 };
          SFX.coin(); SFX.ding();
        }
      });
      // bots
      s.bots.forEach((b, i) => {
        if (b.hp <= 0) return;
        b.anim += dt; b.hurt = Math.max(0, b.hurt - dt);
        b.wanderT -= dt;
        const distP = Math.hypot(s.px - b.x, s.py - b.y);
        if (b.wanderT <= 0) {
          b.wanderT = rand(1.5, 3);
          if (distP < 70) { b.wx = s.px; b.wy = s.py; }
          else { b.wx = clamp(b.x + rand(-46, 46), 6, FN.w - 6); b.wy = clamp(b.y + rand(-46, 46), 6, FN.h - 12); }
        }
        const dx = b.wx - b.x; const dy = b.wy - b.y;
        const d = Math.hypot(dx, dy) || 1;
        const bstp = distP < 70 ? 26 : 16;
        b.x += (dx / d) * bstp * dt; b.y += (dy / d) * bstp * dt;
        // storm kills bots too
        if (Math.hypot(b.x - s.storm.cx, b.y - s.storm.cy) > s.storm.r) b.hp -= dt * 12;
        if (b.hp <= 0) { markDead(s, b, i, 'the storm'); return; }
        if (distP < 8) { s.hp -= dt * 16; s.dmgFlash = Math.max(s.dmgFlash, 0.3); if (s.hp <= 0) { s.over = -1; SFX.lose(); } }
      });
      // shots
      s.shots.forEach((sh) => {
        sh.x += sh.vx * dt; sh.y += sh.vy * dt;
        if (sh.x < 0 || sh.x > FN.w || sh.y < 0 || sh.y > FN.h) sh.dead = true;
        if (sh.me) {
          s.bots.forEach((b, i) => {
            if (b.hp <= 0 || sh.dead) return;
            if (Math.hypot(b.x - sh.x, b.y - sh.y) < 6) {
              sh.dead = true;
              b.hp -= FN_TIERS[s.tier].dmg; b.hurt = 0.15;
              tone(300, 120, 0.08, 'square', 0.04);
              if (b.hp <= 0) markDead(s, b, i, FN_TIERS[s.tier].name);
            }
          });
        }
      });
      s.shots = s.shots.filter((sh) => !sh.dead);
      if (s.alive <= 1 && !s.over) { s.over = 1; SFX.win(); }
    },
    handleKey(s, event) {
      if (s.over && event.key.toLowerCase() === 'enter') { Object.assign(s, Games.fortnite.play()); return true; }
      return false;
    },
    handleClick(s, x, y) {
      if (s.over) { Object.assign(s, Games.fortnite.play()); return true; }
      const p = toScreen(s.scr, x, y);
      if (s.phase === 'drop') {
        s.dropTx = clamp(p.x, 8, FN.w - 8); s.dropTy = clamp(p.y, 8, FN.h - 14);
        return true;
      }
      const d = Math.hypot(p.x - s.px, p.y - s.py) || 1;
      s.faceX = (p.x - s.px) / d; s.faceY = (p.y - s.py) / d;
      if (s.fireCd <= 0) {
        s.fireCd = FN_TIERS[s.tier].rate;
        s.shots.push({ x: s.px + s.faceX * 6, y: s.py + s.faceY * 6, vx: s.faceX * 150, vy: s.faceY * 150, me: 1 });
        tone(820, 300, 0.07, 'square', 0.03);
      }
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      // island
      g.fillStyle = '#3a6b30'; g.fillRect(0, 0, P.nw, P.nh);
      s.__patches = s.__patches || null;
      const patches = s.__patches || [[40, 30, 20, '#47793b'], [150, 90, 26, '#33602a'], [200, 40, 16, '#47793b'], [60, 140, 22, '#33602a'], [120, 160, 18, '#47793b']];
      patches.forEach(([x, y, r, c]) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); });
      // roads
      g.fillStyle = '#7a7a72';
      g.fillRect(0, 92, FN.w, 7); g.fillRect(124, 0, 7, FN.h);
      g.fillStyle = '#8f8f86';
      for (let x = 4; x < FN.w; x += 16) g.fillRect(x, 94, 8, 2);
      // houses
      [[40, 34, 34, 24, 'LOOT LAKE'], [180, 120, 40, 26, 'PLEASANT'], [150, 26, 28, 22, 'LAKE']].forEach(([x, y, w, h, n]) => {
        g.fillStyle = '#c8b89a'; g.fillRect(x, y, w, h);
        g.fillStyle = '#8a4a3a'; g.fillRect(x - 2, y - 4, w + 4, 6);
        g.fillStyle = '#5a4030'; g.fillRect(x + w / 2 - 3, y + h - 8, 7, 8);
        g.fillStyle = '#3a2a1a'; g.fillRect(x + 4, y + 6, 5, 5); g.fillRect(x + w - 9, y + 6, 5, 5);
        pxText(g, n, x + w / 2, y + h + 3, 'rgba(255,255,255,0.75)', 1, 'center');
      });
      // storm: purple outside the circle
      g.save();
      g.beginPath(); g.rect(0, 0, P.nw, P.nh);
      g.arc(s.storm.cx, s.storm.cy, s.storm.r, 0, 7, true);
      g.fillStyle = 'rgba(120,40,180,0.45)'; g.fill();
      g.restore();
      g.strokeStyle = '#e0d0ff'; g.lineWidth = 2;
      g.setLineDash([5, 4]); g.lineDashOffset = -t * 8;
      g.beginPath(); g.arc(s.storm.cx, s.storm.cy, s.storm.r, 0, 7); g.stroke();
      g.setLineDash([]);
      // chests
      s.chests.forEach((c) => {
        if (c.open) { g.fillStyle = '#5a4630'; g.fillRect(c.x - 5, c.y - 3, 10, 6); g.fillStyle = '#3a2c1c'; g.fillRect(c.x - 5, c.y - 6, 10, 3); return; }
        const glow = 0.5 + Math.sin(c.t * 5) * 0.3;
        g.fillStyle = `rgba(255,215,64,${glow * 0.35})`;
        g.beginPath(); g.arc(c.x, c.y, 10, 0, 7); g.fill();
        g.fillStyle = '#8a5a20'; g.fillRect(c.x - 6, c.y - 4, 12, 8);
        g.fillStyle = '#f0c020'; g.fillRect(c.x - 6, c.y - 6, 12, 3); g.fillRect(c.x - 1, c.y - 2, 2, 4);
      });
      // bots
      s.bots.forEach((b) => {
        if (b.hp <= 0) {
          g.fillStyle = '#c8b898'; g.fillRect(b.x - 5, b.y - 1, 10, 3);
          g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(b.x - 5, b.y + 2, 10, 1);
          return;
        }
        drawHuman(g, b.x, b.y, '#c8a878', Math.floor(b.anim * 7) % 2, b.hurt > 0);
      });
      // player
      if (s.phase === 'drop') {
        // parachute
        g.fillStyle = '#f0f0f0';
        g.beginPath(); g.arc(s.px, s.py - 12, 10, Math.PI, 0); g.fill();
        g.fillStyle = '#d03030';
        g.beginPath(); g.arc(s.px - 3.4, s.py - 12, 3.4, Math.PI, 0); g.fill();
        g.beginPath(); g.arc(s.px + 3.4, s.py - 12, 3.4, Math.PI, 0); g.fill();
        g.strokeStyle = '#ddd'; g.beginPath(); g.moveTo(s.px - 9, s.py - 12); g.lineTo(s.px - 2, s.py - 2); g.moveTo(s.px + 9, s.py - 12); g.lineTo(s.px + 2, s.py - 2); g.stroke();
        drawHuman(g, s.px, s.py, '#58a0ff', 0, false);
      } else {
        drawHuman(g, s.px, s.py, '#58a0ff', Math.floor(t * 9) % 2, false);
        // gun in hand pointing at facing
        g.strokeStyle = FN_TIERS[s.tier].c; g.lineWidth = 2;
        g.beginPath(); g.moveTo(s.px, s.py - 4); g.lineTo(s.px + s.faceX * 8, s.py - 4 + s.faceY * 8); g.stroke();
      }
      // shots
      s.shots.forEach((sh) => {
        g.fillStyle = '#ffe080'; g.fillRect(sh.x - 1.5, sh.y - 1.5, 3, 3);
      });
      // HUD
      g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(0, P.nh - 12, P.nw, 12);
      g.fillStyle = '#fff'; g.fillRect(6, P.nh - 9, 62, 6);
      g.fillStyle = '#40d0ff'; g.fillRect(6 + Math.round(s.hp / 100 * 62), P.nh - 9, 0, 6);
      g.fillStyle = s.hp > 30 ? '#f2f1e9' : '#ff6060';
      g.fillRect(6, P.nh - 9, Math.round(s.hp / 100 * 62), 6);
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.strokeRect(5.5, P.nh - 9.5, 63, 7);
      pxText(g, FN_TIERS[s.tier].name, 76, P.nh - 10, FN_TIERS[s.tier].c, 1);
      pxText(g, 'ALIVE ' + s.alive, P.nw - 6, P.nh - 10, '#fff', 1, 'right');
      pxText(g, 'KILLS ' + s.kills, P.nw - 60, P.nh - 10, '#ffd060', 1, 'right');
      s.killFeed.slice(-2).forEach((k, i) => {
        pxText(g, k.txt, P.nw - 6, 8 + i * 10, 'rgba(255,255,255,0.85)', 1, 'right');
      });
      if (s.feed.t > 0) pxText(g, s.feed.txt, P.nw / 2, 12, Math.floor(t * 3) % 2 ? '#fff' : '#cfe', 1, 'center');
      if (s.dmgFlash > 0) { g.fillStyle = `rgba(160,0,120,${s.dmgFlash * 0.4})`; g.fillRect(0, 0, P.nw, P.nh); }
      if (s.over === 1) {
        g.fillStyle = 'rgba(20,10,40,0.75)'; g.fillRect(0, 60, P.nw, 56);
        pxText(g, '#1', P.nw / 2, 68, '#f0c020', 2, 'center');
        pxText(g, 'VICTORY ROYALE', P.nw / 2, 92, '#f0c020', 2, 'center');
        pxText(g, 'ENTER TO DROPP IN AGAIN', P.nw / 2, 106, '#fff', 1, 'center');
      }
      if (s.over === -1) {
        pxText(g, 'ELIMINATED', P.nw / 2, 86, '#ff5050', 2, 'center');
        pxText(g, 'ENTER TO DROPP IN AGAIN', P.nw / 2, 106, '#fff', 1, 'center');
      }
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'EPIC · 2017 · THE DROP, THE STORM, THE WIN', 'center');
    },
  };
  function markDead(s, b, i, weapon) {
    b.hp = 0;
    s.alive -= 1;
    s.kills += 1;
    s.killFeed.push({ txt: 'You eliminated Bot_0' + i + ' (' + weapon + ')', t: 0 });
    SFX.boom();
  }
  function drawHuman(g, x, y, shirt, step, hurt) {
    g.fillStyle = hurt ? '#fff' : '#e8c39a';
    g.fillRect(x - 2, y - 11, 4, 4); // head
    g.fillStyle = hurt ? '#fff' : shirt;
    g.fillRect(x - 3, y - 7, 6, 6); // torso
    g.fillStyle = '#3a3f4a';
    g.fillRect(x - 3 + (step ? 1 : 0), y - 1, 2, 4); // legs
    g.fillRect(x + 1 - (step ? 1 : 0), y - 1, 2, 4);
  }

  // ═════════ AMONG US — the Skeld, 256×192, 2018 ═════════
  const AU = { w: 256, h: 192 };
  const AU_ROOMS = [
    { n: 'REACTOR', x: 16, y: 30, w: 52, h: 34 },
    { n: 'MEDBAY', x: 16, y: 120, w: 52, h: 40 },
    { n: 'CAFETERIA', x: 164, y: 60, w: 70, h: 70 },
    { n: 'NAVIGATE', x: 116, y: 16, w: 40, h: 30 },
    { n: 'O2', x: 116, y: 150, w: 40, h: 28 },
  ];
  const AU_CORRIDORS = [
    [60, 44, 60, 90], [60, 138, 60, 100], [76, 88, 164, 88], [76, 108, 164, 108],
    [136, 46, 136, 88], [136, 108, 136, 150], [68, 44, 136, 32],
  ];
  Games.amongus = {
    title: 'AMONG US',
    hint: 'ARROWS MOVE · E DO TASKS · CLICK THE IMPOSTOR — OR CLEAR TASKS',
    play() {
      const scr = pixelScreen(AU.w, AU.h);
      const colors = ['#5060e8', '#e04040', '#e8d040', '#3ae03a', '#e07ae0', '#e08030'];
      const spots = [[40, 46], [200, 96], [180, 70], [130, 30], [40, 138], [130, 162]];
      const crew = colors.map((c, i) => ({
        c, x: spots[i][0], y: spots[i][1],
        wx: spots[i][0], wy: spots[i][1], wanderT: rand(1, 3),
        dead: 0, speed: 22, you: i === 0,
      }));
      return {
        scr, crew,
        tasks: [
          { n: 'SCAN', x: 30, y: 132, done: false, t: 0, need: 2.2 },
          { n: 'CARDS', x: 186, y: 78, done: false, t: 0, need: 2.2 },
          { n: 'WIRING', x: 128, y: 26, done: false, t: 0, need: 2.2 },
        ],
        killCd: 10, lights: 0, panic: 0,
        over: 0, msg: { txt: 'FIND THE IMPOSTOR — 3 TASKS TO WIN', t: 4 },
        meeting: 0, metTxt: '',
      };
    },
    update(s, dt, keys) {
      if (s.over) return;
      s.msg.t -= dt; s.lights = Math.max(0, s.lights - dt); s.panic = Math.max(0, s.panic - dt);
      const you = s.crew[0];
      if (you.dead) { s.over = -1; return; }
      // player
      const sp = 46;
      let mx = 0; let my = 0;
      if (keys.has('arrowleft') || keys.has('a')) mx -= 1;
      if (keys.has('arrowright') || keys.has('d')) mx += 1;
      if (keys.has('arrowup') || keys.has('w')) my -= 1;
      if (keys.has('arrowdown') || keys.has('s')) my += 1;
      you.x = clamp(you.x + mx * sp * dt, 6, AU.w - 6);
      you.y = clamp(you.y + my * sp * dt, 8, AU.h - 8);
      // tasks (hold E nearby)
      s.tasks.forEach((tk) => {
        if (tk.done) return;
        if (keys.has('e') && Math.hypot(tk.x - you.x, tk.y - you.y) < 12) {
          tk.t += dt;
          if (tk.t > tk.need) {
            tk.done = true; SFX.ding(); SFX.coin();
            s.msg = { txt: 'TASK COMPLETE', t: 1.6 };
            if (s.tasks.every((q) => q.done)) { s.over = 1; SFX.win(); }
          }
        } else tk.t = Math.max(0, tk.t - dt * 0.7);
      });
      // NPC wander — flee if panic
      s.crew.forEach((c, i) => {
        if (i === 0 || i === 1 || c.dead) return;
        c.wanderT -= dt;
        if (c.wanderT <= 0) {
          c.wanderT = rand(1.4, 3);
          const r = AU_ROOMS[Math.floor(Math.random() * AU_ROOMS.length)];
          c.wx = rand(r.x + 6, r.x + r.w - 6);
          c.wy = rand(r.y + 6, r.y + r.h - 6);
          if (s.panic > 0) { const d = Math.hypot(c.x - s.bodyX, c.y - s.bodyY) || 1; c.wx = clamp(c.x + (c.x - s.bodyX) / d * 60, 6, AU.w - 6); c.wy = clamp(c.y + (c.y - s.bodyY) / d * 60, 8, AU.h - 8); }
        }
        const d = Math.hypot(c.wx - c.x, c.wy - c.y) || 1;
        const v = (s.panic > 0 ? 40 : c.speed) * dt;
        c.x += ((c.wx - c.x) / d) * Math.min(v, d);
        c.y += ((c.wy - c.y) / d) * Math.min(v, d);
      });
      // impostor hunts
      const imp = s.crew[1];
      if (!imp.dead) {
        s.killCd -= dt;
        const live = s.crew.filter((c) => !c.dead);
        let target = live[0]; let bd = 1e9;
        live.forEach((c) => { const d = Math.hypot(c.x - imp.x, c.y - imp.y); if (d < bd) { bd = d; target = c; } });
        const chase = s.killCd < 4 && s.lights <= 0;
        const tx = chase ? target.x : (imp.wx || 190);
        const ty = chase ? target.y : (imp.wy || 90);
        const d = Math.hypot(tx - imp.x, ty - imp.y) || 1;
        const iv = (chase ? 34 : 20) * dt;
        imp.x += ((tx - imp.x) / d) * Math.min(iv, d);
        imp.y += ((ty - imp.y) / d) * Math.min(iv, d);
        imp.wanderT = (imp.wanderT || 0) - dt;
        if (imp.wanderT <= 0) { imp.wanderT = rand(2, 4); const r = AU_ROOMS[Math.floor(Math.random() * AU_ROOMS.length)]; imp.wx = rand(r.x + 8, r.x + r.w - 8); imp.wy = rand(r.y + 8, r.y + r.h - 8); }
        if (s.killCd <= 0 && target && Math.hypot(target.x - imp.x, target.y - imp.y) < 8 && target !== imp) {
          // only if no other witness close
          const witness = s.crew.find((c) => !c.dead && c !== target && c !== imp && Math.hypot(c.x - imp.x, c.y - imp.y) < 40);
          if (!witness) {
            target.dead = 1; s.bodyX = target.x; s.bodyY = target.y;
            s.killCd = 12; s.panic = 4; SFX.pain(); SFX.alarm();
            s.msg = { txt: 'A BODY WAS REPORTED — PANIC!', t: 2.5 };
            if (target === you) { s.over = -1; SFX.lose(); return; }
            if (s.crew.filter((c) => !c.dead && c !== imp).length <= 1 && s.tasks.some((q) => !q.done)) { s.over = -1; SFX.lose(); }
          }
        }
      }
      if (s.meeting > 0) {
        s.meeting -= dt;
        if (s.meeting <= 0) {
          s.over = s.metTxt === 'imp' ? 1 : -1;
          if (s.over === 1) SFX.win(); else SFX.lose();
        }
      }
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (s.over && k === 'enter') { Object.assign(s, Games.amongus.play()); return true; }
      return k === 'e';
    },
    handleClick(s, x, y) {
      if (s.over || s.meeting > 0) { if (s.over) Object.assign(s, Games.amongus.play()); return true; }
      const p = toScreen(s.scr, x, y);
      const you = s.crew[0];
      // report a body?
      const body = s.crew.find((c) => c.dead && Math.hypot(c.x - p.x, c.y - p.y) < 10 && Math.hypot(c.x - you.x, c.y - you.y) < 26);
      if (body) { accuse(s, 'body'); return true; }
      // accuse a crewmate (must be near)
      const hit = s.crew.find((c) => !c.dead && c !== you && Math.hypot(c.x - p.x, c.y - p.y - 4) < 9);
      if (hit) {
        if (Math.hypot(hit.x - you.x, hit.y - you.y) < 34) accuse(s, hit === s.crew[1] ? 'imp' : 'crew');
        else s.msg = { txt: 'TOO FAR — GET CLOSER TO ACCUSE', t: 1.4 };
      }
      return true;
    },
    draw(ctx, s, W, H, t) {
      const g = s.scr.x; const P = s.scr;
      g.fillStyle = '#0d0d18'; g.fillRect(0, 0, P.nw, P.nh);
      // corridors
      g.strokeStyle = '#3c4658'; g.lineWidth = 14; g.lineCap = 'round';
      AU_CORRIDORS.forEach(([x0, y0, x1, y1]) => {
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      });
      g.lineWidth = 12; g.strokeStyle = '#2a3446';
      AU_CORRIDORS.forEach(([x0, y0, x1, y1]) => {
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      });
      // rooms
      AU_ROOMS.forEach((r) => {
        g.fillStyle = '#1a2030'; g.fillRect(r.x, r.y, r.w, r.h);
        g.strokeStyle = '#55637e'; g.lineWidth = 2; g.strokeRect(r.x, r.y, r.w, r.h);
        g.fillStyle = 'rgba(255,255,255,0.55)';
        pxText(g, r.n, r.x + r.w / 2, r.y + 3, 'rgba(220,225,255,0.6)', 1, 'center');
      });
      // cafeteria table
      g.fillStyle = '#3a2c4a';
      g.beginPath(); g.ellipse(199, 96, 22, 12, 0, 0, 7); g.fill();
      g.fillStyle = '#5a4a6e';
      g.beginPath(); g.ellipse(199, 96, 18, 9, 0, 0, 7); g.fill();
      // medbay scanner
      g.fillStyle = '#2a4a5e'; g.fillRect(22, 126, 14, 16);
      g.fillStyle = 'rgba(120,240,255,0.6)'; g.fillRect(25, 129, 8, 10);
      // task markers
      s.tasks.forEach((tk) => {
        if (tk.done) return;
        const pulse = 0.6 + Math.sin(t * 5) * 0.3;
        g.strokeStyle = `rgba(255,255,255,${pulse})`;
        g.lineWidth = 1;
        g.strokeRect(tk.x - 6, tk.y - 6, 12, 12);
        pxText(g, tk.n, tk.x, tk.y - 14, '#9fd8ff', 1, 'center');
        if (tk.t > 0) {
          g.fillStyle = '#101018'; g.fillRect(tk.x - 8, tk.y + 8, 16, 3);
          g.fillStyle = '#3ae03a'; g.fillRect(tk.x - 8, tk.y + 8, Math.round((tk.t / tk.need) * 16), 3);
        }
      });
      // task bar
      const done = s.tasks.filter((q) => q.done).length;
      g.fillStyle = '#101018'; g.fillRect(6, 6, 64, 6);
      g.fillStyle = '#3ae03a'; g.fillRect(6, 6, Math.round((done / 3) * 64), 6);
      pxText(g, done + '/3 TASKS', 6, 15, '#9fd8ff', 1);
      pxText(g, s.lights > 0 ? 'SABOTAGE: LIGHTS OUT' : 'E = USE · CLICK SUS = MEETING', P.nw - 6, 6, s.lights > 0 ? '#ff8040' : 'rgba(255,255,255,0.4)', 1, 'right');
      // bodies (dead crew = legs out of table-like split)
      s.crew.forEach((c) => {
        if (!c.dead) return;
        // top half
        drawBean(g, c.x, c.y - 3, c.c, 0, true);
        g.fillStyle = '#0d0d18'; g.fillRect(c.x - 6, c.y - 1, 12, 4);
        // legs dangling below
        g.fillStyle = c.c;
        g.fillRect(c.x - 4, c.y + 3, 3, 5); g.fillRect(c.x + 1, c.y + 3, 3, 5);
        g.fillStyle = '#8a1818'; g.fillRect(c.x - 5, c.y + 1, 10, 2);
      });
      // living crew, sorted by y
      s.crew.filter((c) => !c.dead).sort((a, b) => a.y - b.y).forEach((c, i, arr) => {
        drawBean(g, c.x, c.y, c.c, Math.floor(t * 7 + c.x) % 2, false, c === s.crew[0] && Math.floor(t * 3) % 2);
      });
      // lights-out overlay
      if (s.lights > 0) {
        const grd = g.createRadialGradient(s.crew[0].x, s.crew[0].y, 18, s.crew[0].x, s.crew[0].y, 70);
        grd.addColorStop(0, 'rgba(0,0,0,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.92)');
        g.fillStyle = grd; g.fillRect(0, 0, P.nw, P.nh);
      }
      if (s.msg.t > 0) pxText(g, s.msg.txt, P.nw / 2, P.nh - 10, Math.floor(t * 3) % 2 ? '#fff' : '#aaa', 1, 'center');
      // kill cooldown hint near impostor (subtle tell for careful players)
      if (s.killCd < 4 && s.lights <= 0) {
        const imp = s.crew[1];
        if (!imp.dead) {
          g.fillStyle = 'rgba(255,60,60,0.5)';
          g.fillRect(imp.x - 1, imp.y - 20 + Math.sin(t * 6), 2, 2);
        }
      }
      if (s.meeting > 0) {
        g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(0, 60, P.nw, 60);
        pxText(g, 'EMERGENCY MEETING', P.nw / 2, 76, '#ff4040', 2, 'center');
        pxText(g, s.metTxt === 'imp' ? 'THE IMPOSTOR WAS EJECTED' : 'IT WASN\'T THE IMPOSTOR...', P.nw / 2, 100, '#fff', 1, 'center');
      }
      if (s.over === 1 && s.meeting <= 0) {
        pxText(g, 'CREWMATE VICTORY', P.nw / 2, 84, '#58a0ff', 2, 'center');
        pxText(g, 'ENTER TO RESTART', P.nw / 2, 106, '#fff', 1, 'center');
      }
      if (s.over === -1) {
        pxText(g, 'IMPOSTOR VICTORY', P.nw / 2, 84, '#e04040', 2, 'center');
        pxText(g, 'ENTER TO RESTART', P.nw / 2, 106, '#fff', 1, 'center');
      }
      present(ctx, P, W, H);
      plateChrome(ctx, W, H, 'INNERSLOUSE · 2018 · TRUST NO ONE (2020 EXPLOSION)', 'center');
    },
  };
  function accuse(s, who) {
    s.meeting = 2.6; s.metTxt = who === 'imp' || who === 'body' ? 'imp' : 'crew';
    if (who === 'body') { s.metTxt = 'crew'; s.msg = { txt: 'BODY REPORTED — BUT WHO DID IT?', t: 2 }; s.meeting = 0; return; }
    SFX.alarm();
  }
  function drawBean(g, x, y, color, step, topHalf, highlight) {
    if (highlight) {
      g.strokeStyle = 'rgba(255,255,255,0.7)';
      g.lineWidth = 1;
      g.beginPath(); g.arc(x, y - 4, 11, 0, 7); g.stroke();
    }
    g.fillStyle = '#0d0d18';
    g.beginPath(); g.ellipse(x, y + 6, 6, 2, 0, 0, 7); g.fill();
    // backpack
    g.fillStyle = shadeIt(color, 0.75);
    g.fillRect(x - 7, y - 6, 3, 7);
    // body
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(x - 5, y + 6);
    g.lineTo(x - 5, y - 4);
    g.arc(x, y - 4, 5, Math.PI, 0);
    g.lineTo(x + 5, y + 4);
    if (!step) g.lineTo(x + 4, y + 6);
    g.lineTo(x + 1, y + 6);
    if (step) g.lineTo(x, y + 4);
    g.lineTo(x - 2, y + 6);
    g.closePath(); g.fill();
    // visor
    g.fillStyle = '#bfe3f0';
    g.fillRect(x - 1, y - 7, 6, 4);
    g.fillStyle = '#7ab8d0';
    g.fillRect(x + 2, y - 6, 2, 2);
    if (topHalf) g.fillStyle = '#8a1818';
  }
  function shadeIt(hex, k) {
    const r = Math.floor(parseInt(hex.slice(1, 3), 16) * k);
    const gg = Math.floor(parseInt(hex.slice(3, 5), 16) * k);
    const b = Math.floor(parseInt(hex.slice(5, 7), 16) * k);
    return `rgb(${r},${gg},${b})`;
  }

  window.PlayArchiveGames = Games;
})();

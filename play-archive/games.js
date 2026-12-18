// Playable mini-games adapted from the arcade-cabinet branch (agent/inklingo/3a3b8d86323c),
// re-paletted and re-typographed for The Long Rally poster design.
// Contract: window.PlayArchiveGames[scene] = {
//   hint, play() -> state, update(state, dt, keys),
//   draw(ctx, state, W, H, t), handleKey(state, event), handleClick(state, x, y)
// } — coordinates normalized 0..1.
// Play Archive — playable mini-games for each mechanic level.
// Contract: window.PlayArchiveGames[scene] = {
//   hint, play() -> state,
//   update(state, dt, keys),
//   draw(ctx, state, W, H, t),
//   handleKey(state, event) -> consumed?,
//   handleClick(state, x, y)
// }
// Coordinates are normalized 0..1 (x) and 0..1 (y) for all games.
(() => {
  'use strict';

  const accent = () => window.__accent || '#ffb020';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rand = (a, b) => a + Math.random() * (b - a);

  function text(context, label, x, y, { size = 10, color = '#a7b0a8', align = 'center', weight = 700, family = 'Space Grotesk, sans-serif' } = {}) {
    context.fillStyle = color;
    context.font = `${weight} ${size}px ${family}`;
    context.textAlign = align;
    context.textBaseline = 'middle';
    context.fillText(label, x, y);
    context.textAlign = 'left';
    context.textBaseline = 'alphabetic';
  }

  function rr(context, x, y, w, h, rad, color) {
    const r = Math.min(rad, w / 2, h / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + w - r, y);
    context.quadraticCurveTo(x + w, y, x + w, y + r);
    context.lineTo(x + w, y + h - r);
    context.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    context.lineTo(x + r, y + h);
    context.quadraticCurveTo(x, y + h, x, y + h - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
    context.fillStyle = color;
    context.fill();
  }

  function panel(context, x, y, w, h, color = '#101511') {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
    context.strokeStyle = 'rgba(0,0,0,0.7)';
    context.lineWidth = 3;
    context.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  }

  const Games = {};

  // ── PONG ────────────────────────────────────────────────────────────────
  Games.pong = {
    hint: '↑ / ↓ or W / S to move · click to serve',
    title: 'PONG',
    play() {
      return { py: 0.5, cpy: 0.5, px: 0.055, cx: 0.945, ball: { x: 0.5, y: 0.5, vx: 0.38, vy: 0.24 }, wL: 0, wR: 0, serveT: 1.1 };
    },
    update(s, dt, keys) {
      if (s.serveT > 0) { s.serveT -= dt; return; }
      if (keys.has('arrowup') || keys.has('w')) s.py -= 0.62 * dt;
      if (keys.has('arrowdown') || keys.has('s')) s.py += 0.62 * dt;
      s.py = clamp(s.py, 0.1, 0.9);
      // CPU tracks the incoming ball
      const target = s.ball.x > 0.45 ? s.ball.y : clamp(s.ball.y + Math.sin(performance.now() / 760) * 0.14, 0.08, 0.92);
      s.cpy += clamp(target - s.cpy, -0.55 * dt, 0.55 * dt);
      s.cpy = clamp(s.cpy, 0.1, 0.9);
      const b = s.ball;
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y < 0.05) { b.y = 0.05; b.vy = Math.abs(b.vy); }
      if (b.y > 0.95) { b.y = 0.95; b.vy = -Math.abs(b.vy); }
      if (b.x < 0.08 && Math.abs(b.y - s.py) < 0.14) {
        b.x = 0.08;
        b.vx = Math.abs(b.vx) * 1.06;
        b.vy = clamp(b.vy + (s.py - b.y) * 1.25, -0.6, 0.6);
      }
      if (b.x > 0.92 && Math.abs(b.y - s.cpy) < 0.14) {
        b.x = 0.92;
        b.vx = -Math.abs(b.vx) * 1.06;
        b.vy = clamp(b.vy + (s.cpy - b.y) * 1.25, -0.6, 0.6);
      }
      if (b.x < 0.02) { s.wR++; resetRally(s, 1); }
      if (b.x > 0.98) { s.wL++; resetRally(s, -1); }
    },
    handleKey(s, event) {
      if (event.key === ' ' || event.key === 'Enter') { s.serveT = 0; s.ball.x = 0.5; s.ball.y = 0.5; s.ball.vx = 0.38 * (Math.random() < 0.5 ? 1 : -1); s.ball.vy = 0.24 * (Math.random() < 0.5 ? 1 : -1); return true; }
      return false;
    },
    handleClick(s) { s.serveT = 0; s.ball.x = 0.5; s.ball.y = 0.5; s.ball.vx = 0.38; return true; },
    draw(ctx, s, W, H, t) {
      const a = accent();
      text(ctx, 'PONG', W / 2, 36, { size: 9, color: '#6d776f', family: 'ui-monospace, Menlo, Consolas, monospace' });
      text(ctx, String(s.wL), W * 0.31, 58, { size: 26, color: '#f2f1e9', family: 'ui-monospace, Menlo, Consolas, monospace' });
      text(ctx, String(s.wR), W * 0.69, 58, { size: 26, color: '#f2f1e9', family: 'ui-monospace, Menlo, Consolas, monospace' });
      ctx.strokeStyle = 'rgba(242,234,216,0.18)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(W / 2, 52); ctx.lineTo(W / 2, H - 52); ctx.stroke();
      ctx.setLineDash([]);
      rr(ctx, W * s.px - 8, s.py * H - 52, 9, 104, 4, a);
      rr(ctx, W * s.cx - 8, s.cpy * H - 52, 9, 104, 4, '#f2f1e9');
      const b = s.ball;
      if (s.serveT > 0) {
        text(ctx, '· READY ·', W / 2, H / 2, { size: 10, color: '#a7b0a8', family: 'ui-monospace, Menlo, Consolas, monospace' });
      } else {
        ctx.fillStyle = a;
        for (let i = 5; i >= 1; i -= 1) {
          ctx.globalAlpha = 0.12 * (6 - i) / 6;
          ctx.beginPath(); ctx.arc(b.x * W - b.vx * 34 * i, b.y * H - b.vy * 34 * i, 4 + i * 1.1, 0, Math.PI * 2); ctx.fill();
        }
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(b.x * W, b.y * H, 9, 0, Math.PI * 2); ctx.fill();
      }
      text(ctx, `FIRST LEADER SCORES ${s.wL > s.wR ? 'P1' : 'CPU'} — ${s.wL}–${s.wR}`, W / 2, H - 22, { size: 9, color: '#6d776f' });
    },
  };
  function resetRally(s, dir) {
    s.ball.x = 0.5; s.ball.y = 0.5;
    s.ball.vx = 0.38 * dir;
    s.ball.vy = 0.24 * (Math.random() < 0.5 ? 1 : -1);
    s.serveT = 0.8;
  }

  // ── SPACE INVADERS ─────────────────────────────────────────────────────────
  Games.invaders = {
    hint: '← / → or A / D — move · SPACE to shoot',
    title: 'SPACE INVADERS',
    play() {
      const grid = [];
      for (let r = 0; r < 3; r += 1) { grid.push([]); for (let c = 0; c < 8; c += 1) grid[r].push(1); }
      return {
        px: 0.5, grid, cx: 0.5, dir: 1, t: 0, shots: [],
        score: 0, wave: 1, over: 0, flash: 0, dropT: 0.8,
      };
    },
    update(s, dt, keys) {
      s.t += dt;
      if (s.flash > 0) s.flash -= dt;
      if (keys.has('arrowleft') || keys.has('a')) s.px -= 0.55 * dt;
      if (keys.has('arrowright') || keys.has('d')) s.px += 0.55 * dt;
      s.px = clamp(s.px, 0.05, 0.95);
      if (keys.has(' ') || keys.has('enter')) {
        if (s.t - (s.lastShot || 0) > 0.32) {
          s.shots.push({ x: s.px, y: 0.82 });
          s.lastShot = s.t;
        }
      }
      s.shots.forEach((shot) => { shot.y -= 1.5 * dt; });
      s.shots = s.shots.filter((shot) => shot.y > 0.05);
      s.dropT -= dt;
      if (s.dropT <= 0) {
        s.dropT = 0.72;
        s.cx += 0.012 * s.dir;
        if (s.cx > 0.22 || s.cx < -0.22) { s.dir *= -1; s.gy += 0.045; }
        if (s.gy === undefined) s.gy = 0;
      }
      // shot hits
      s.shots.forEach((shot) => {
        s.grid.forEach((row, r) => row.forEach((alive, c) => {
          if (alive && Math.abs(shot.x - (0.5 + s.cx + (c - 3.5) * 0.085)) < 0.045 && Math.abs(shot.y - (0.16 + s.gy + r * 0.075)) < 0.05) {
            s.grid[r][c] = 0;
            s.score += 10;
            shot.y = 2;
            s.flash = 0.16;
          }
        }));
      });
      s.shots = s.shots.filter((shot) => shot.y < 1.2);
      const alive = s.grid.flat().some(Boolean);
      if (!alive) {
        s.wave += 1;
        s.score += 100;
        s.grid = [[1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1],[1,1,1,1,1,1,1,1]];
        s.cx = 0; s.gy = 0; s.dir = 1; s.dropT = 0.8;
      }
      if (s.gy > 0.52) { s.over = 1; }
    },
    handleKey(s, event) {
      if (event.key === ' ') event.preventDefault();
      return event.key === ' ' || event.key === 'Enter';
    },
    draw(ctx, s, W, H, t) {
      const a = accent();
      text(ctx, `WAVE ${s.wave}`, W / 2, 34, { size: 9, color: '#6d776f', family: 'ui-monospace, Menlo, Consolas, monospace' });
      text(ctx, `SCORE ${s.score}`, W / 2, 52, { size: 9, color: a });
      const alienY = (row) => (0.16 + (s.gy || 0) + row * 0.075) * H;
      s.grid.forEach((row, r) => row.forEach((alive, c) => {
        if (!alive) return;
        const x = (0.5 + s.cx + (c - 3.5) * 0.085) * W;
        const y = alienY(r);
        rr(ctx, x - 11, y - 7, 22, 14, 3, r === 1 ? '#f2f1e9' : a);
        ctx.fillStyle = '#161a26';
        ctx.fillRect(x - 5, y - 2, 3, 3);
        ctx.fillRect(x + 2, y - 2, 3, 3);
      }));
      const px = s.px * W;
      rr(ctx, px - 16, H - 56, 32, 12, 4, '#f2f1e9');
      ctx.strokeStyle = '#f2f1e9';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, H - 56); ctx.lineTo(px, H - 70); ctx.stroke();
      s.shots.forEach((shot) => {
        ctx.fillStyle = a;
        ctx.fillRect(shot.x * W - 2, shot.y * H - 14, 4, 14);
      });
      if (s.over) text(ctx, 'GAME OVER — press ENTER to retry', W / 2, H / 2, { size: 12, color: '#ff4d4d', family: 'ui-monospace, Menlo, Consolas, monospace' });
      text(ctx, 'CLEAR THE WAVE', W / 2, H - 18, { size: 9, color: '#6d776f' });
    },
  };

  // ── PAC-MAN ──────────────────────────────────────────────────────────────
  Games.pacman = {
    hint: 'Arrow keys / WASD — eat the dots',
    title: 'PAC-MAN',
    play() {
      const maze = {
        cols: 12, rows: 9,
        walls: [
          [4, 0, 1, 4], [4, 5, 1, 4],
          [8, 2, 4, 1], [8, 7, 4, 1],
        ],
      };
      const dots = [];
      for (let y = 1; y < 8; y += 2)
        for (let x = 1; x < 11; x += 2)
          if (!inAnyWall(maze.walls, x, y)) dots.push({ x, y, eaten: false });
      return {
        maze, dots, fx: 6, fy: 4, dir: [0, 0], ndir: [0, 0], pending: null,
        speed: 3.1, ghostFx: 3, ghostFy: 6, ghostSpeed: 2.55, score: 0, lives: 3,
        over: 0, won: 0, t: 0, flash: 0,
      };
    },
    update(s, dt, keys) {
      s.t += dt;
      if (s.flash > 0) s.flash -= dt;
      if (keys.has('arrowup') || keys.has('w')) s.pending = [0, -1];
      else if (keys.has('arrowdown') || keys.has('s')) s.pending = [0, 1];
      else if (keys.has('arrowleft') || keys.has('a')) s.pending = [-1, 0];
      else if (keys.has('arrowright') || keys.has('d')) s.pending = [1, 0];
      if (s.pending) {
        const [dx, dy] = s.pending;
        if (s.dir[0] + dx !== 0 || s.dir[1] + dy !== 0 || (dx || dy)) {
          if (!wouldHitWall(s.maze, s.fx, s.fy, dx, dy)) { s.dir = [dx, dy]; s.pending = null; }
        }
      }
      const next = { x: s.fx + s.dir[0] * s.speed * dt, y: s.fy + s.dir[1] * s.speed * dt };
      if (!wouldHitWall(s.maze, s.fx, s.fy, s.dir[0], s.dir[1])) {
        s.fx = clamp(next.x, 0, s.maze.cols - 1); s.fy = clamp(next.y, 0, s.maze.rows - 1);
      }
      // eat
      const cell = { x: Math.round(s.fx), y: Math.round(s.fy) };
      s.dots.forEach((d) => {
        if (!d.eaten && d.x === cell.x && d.y === cell.y) { d.eaten = true; s.score += 50; }
      });
      if (s.dots.every((d) => d.eaten)) s.won = 1;
      // ghost chase
      const gdf = Math.hypot(s.fx - s.ghostFx, s.fy - s.ghostFy);
      if (gdf > 0.4) {
        const dx = s.fx - s.ghostFx, dy = s.fy - s.ghostFy;
        s.ghostFx += (dx / gdf) * s.ghostSpeed * dt;
        s.ghostFy += (dy / gdf) * s.ghostSpeed * dt;
      }
      if (gdf < 0.75) {
        s.lives -= 1;
        s.flash = 0.9;
        s.fx = 6; s.fy = 4; s.dir = [0, 0]; s.pending = null;
        s.ghostFx = 3; s.ghostFy = 6;
        if (s.lives <= 0) s.over = 1;
      }
    },
    handleKey(s, event) {
      if (event.key === 'Enter' && (s.over || s.won)) return true;
      return false;
    },
    draw(ctx, s, W, H, t) {
      const a = accent();
      const gw = W / s.maze.cols, gh = H / s.maze.rows;
      const ox = W / 2 - (s.maze.cols * gw) / 2, oy = (H - s.maze.rows * gh) / 2;
      // walls
      ctx.fillStyle = '#2d3648';
      s.maze.walls.forEach(([wx, wy, ww, wh]) => ctx.fillRect(ox + wx * gw, oy + wy * gh, ww * gw, wh * gh));
      // dots
      s.dots.forEach((d) => { if (!d.eaten) { ctx.fillStyle = '#f2f1e9'; ctx.beginPath(); ctx.arc(ox + (d.x + 0.5) * gw, oy + (d.y + 0.5) * gh, 2.6, 0, Math.PI * 2); ctx.fill(); } });
      // ghost
      const gx = ox + (s.ghostFx + 0.5) * gw, gy = oy + (s.ghostFy + 0.5) * gh;
      contextGhost(ctx, gx, gy, a, s.t);
      // pac
      const px = ox + (s.fx + 0.5) * gw, py = oy + (s.fy + 0.5) * gh;
      ctx.fillStyle = '#ffe66d';
      ctx.beginPath(); ctx.arc(px, py, 10, 0.35, Math.PI * 2 - 0.35); ctx.lineTo(px, py); ctx.closePath(); ctx.fill();
      text(ctx, `SCORE ${s.score}`, W / 2, 22, { size: 9, color: '#f2f1e9', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.over) text(ctx, 'GAME OVER — ENTER TO RETRY', W / 2, H - 26, { size: 12, color: '#ff4d4d', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.won) text(ctx, 'MAZE CLEARED!', W / 2, H - 26, { size: 12, color: '#7fd069', family: 'ui-monospace, Menlo, Consolas, monospace' });
    },
  };
  function contextGhost(ctx, gx, gy, color, t) {
    ctx.fillStyle = '#ff6b6b';
    ctx.beginPath();
    ctx.arc(gx, gy, 10, Math.PI, 0);
    ctx.lineTo(gx + 10, gy + 8);
    ctx.lineTo(gx + 6, gy + 4); ctx.lineTo(gx + 2, gy + 8); ctx.lineTo(gx - 2, gy + 4); ctx.lineTo(gx - 6, gy + 8); ctx.lineTo(gx - 10, gy + 4);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#161a26';
    ctx.fillRect(gx - 5, gy - 3, 3, 4);
    ctx.fillRect(gx + 2, gy - 3, 3, 4);
  }

  function inAnyWall(walls, x, y) {
    return walls.some(([wx, wy, ww, wh]) => x >= wx && x < wx + ww && y >= wy && y < wy + wh);
  }
  function wouldHitWall(maze, fx, fy, dx, dy) {
    const tx = Math.round(fx) + dx, ty = Math.round(fy) + dy;
    if (tx < 0 || ty < 0 || tx >= maze.cols || ty >= maze.rows) return true;
    return inAnyWall(maze.walls, tx, ty);
  }

  // ── TETRIS ───────────────────────────────────────────────────────────────
  const TETROMINOS = [
    { shape: [[1,1,1,1]], color: '#5ad1c0' },
    { shape: [[1,1],[1,1]], color: '#ffe66d' },
    { shape: [[0,1,0],[1,1,1]], color: '#b39ddb' },
    { shape: [[1,0,0],[1,1,1]], color: '#ff7a3c' },
    { shape: [[0,0,1],[1,1,1]], color: '#5ad1c0' },
    { shape: [[1,0],[1,0],[1,1]], color: '#7fd069' },
    { shape: [[0,1],[0,1],[1,1]], color: '#ff4d4d' },
  ];
  Games.tetris = {
    hint: '← → move · ↑ rotate · ↓ soft drop',
    title: 'TETRIS',
    play() {
      const b = Array.from({ length: 14 }, () => Array(10).fill(0));
      return { board: b, current: makeTetromino(), x: 3, y: 0, score: 0, lines: 0, over: 0, dropT: 0.55, flash: 0 };
    },
    update(s, dt, keys) {
      if (s.over) return;
      s.dropT -= dt;
      if (s.dropT <= 0) {
        s.dropT = keys.has('arrowdown') ? 0.11 : 0.55;
        tryMove(s, 0, 1);
      }
      s.flash -= dt;
    },
    handleKey(s, event) {
      const key = event.key.toLowerCase();
      if (s.over) { return key === 'enter'; }
      if (key === 'arrowleft') { tryMove(s, -1, 0); return true; }
      if (key === 'arrowright') { tryMove(s, 1, 0); return true; }
      if (key === 'arrowdown') { s.dropT = 0.02; return true; }
      if (key === 'arrowup' || key === 'z') { rotateTetromino(s); return true; }
      return false;
    },
    draw(ctx, s, W, H, t) {
      const cols = 10, rows = 14;
      const cell = Math.min((W - 110) / 16, H / 17);
      const boardW = cols * cell, boardH = rows * cell;
      const ox = (W - boardW) / 2 - 30, oy = (H - boardH) / 2;
      // board bg
      panel(ctx, ox - 6, oy - 6, boardW + 12, boardH + 12, '#0a0d0b');
      s.board.forEach((row, r) => row.forEach((cell2, c) => { if (cell2) fillCell(ctx, ox + c * cell, oy + r * cell, cell, cell2); }));
      // current
      s.current.shape.forEach((row, dy) => row.forEach((on, dx) => {
        if (!on) return;
        const px = s.x + dx, py = s.y + dy;
        if (py < 0) return;
        fillCell(ctx, ox + px * cell, oy + py * cell, cell, s.current.color);
      }));
      // score panel
      text(ctx, 'SCORE', ox + boardW + 24, oy + 34, { size: 8, color: '#6d776f', align: 'left', family: 'ui-monospace, Menlo, Consolas, monospace' });
      text(ctx, String(s.score).padStart(6, '0'), ox + boardW + 24, oy + 60, { size: 16, color: accent(), align: 'left', family: 'ui-monospace, Menlo, Consolas, monospace' });
      text(ctx, 'LINES', ox + boardW + 24, oy + 104, { size: 8, color: '#6d776f', align: 'left', family: 'ui-monospace, Menlo, Consolas, monospace' });
      text(ctx, String(s.lines), ox + boardW + 24, oy + 126, { size: 14, color: '#f2f1e9', align: 'left', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.over) {
        panel(ctx, W / 2 - 150, H / 2 - 42, 300, 84, 'rgba(0,0,0,0.75)');
        text(ctx, 'GAME OVER', W / 2, H / 2 - 14, { size: 14, color: '#ff4d4d', family: 'ui-monospace, Menlo, Consolas, monospace' });
        text(ctx, 'ENTER TO RETRY', W / 2, H / 2 + 24, { size: 9, color: '#f2f1e9' });
      }
    },
  };
  function fillCell(ctx, x, y, size, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x + 1, y + 1, size - 2, size - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.fillRect(x + 1, y + 1, size - 2, 3);
  }
  function makeTetromino() {
    return Object.assign({}, TETROMINOS[Math.floor(Math.random() * TETROMINOS.length)]);
  }
  function rotateTetromino(s) {
    const shape = s.current.shape;
    const n = shape.length;
    const m = shape[0].length;
    const rot = Array.from({ length: m }, () => Array(n).fill(0));
    for (let y = 0; y < n; y += 1) for (let x = 0; x < m; x += 1) rot[x][n - 1 - y] = shape[y][x];
    s.current = Object.assign({}, s.current, { shape: rot });
    if (!canPlace(s, 0, 0)) rotateTetrominoBack(s);
  }
  function rotateTetrominoBack(s) {
    // after failed rotation, revert to the pre-rotation state
    const shape = s.current.shape;
    const n = shape.length;
    const m = shape[0].length;
    const rot = Array.from({ length: n }, () => Array(m).fill(0));
    for (let y = 0; y < n; y += 1) for (let x = 0; x < m; x += 1) rot[n - 1 - x][y] = shape[y][x];
    s.current = Object.assign({}, s.current, { shape: rot });
  }
  function canPlace(s, dx, dy) {
    for (let y = 0; y < s.current.shape.length; y += 1) for (let x = 0; x < s.current.shape[0].length; x += 1) {
      if (!s.current.shape[y][x]) continue;
      const bx = s.x + dx + x, by = s.y + dy + y;
      if (bx < 0 || bx >= 10 || by >= 14) return false;
      if (by >= 0 && s.board[by][bx]) return false;
    }
    return true;
  }
  function tryMove(s, dx, dy) {
    if (canPlace(s, dx, dy)) {
      s.x += dx; s.y += dy;
      return true;
    }
    if (dy > 0) {
      // stack & clear
      for (let y = 0; y < s.current.shape.length; y += 1) for (let x = 0; x < s.current.shape[0].length; x += 1) {
        if (!s.current.shape[y][x]) continue;
        const by = s.y + y, bx = s.x + x;
        if (by >= 0) s.board[by][bx] = s.current.color;
      }
      let cleared = 0;
      for (let r = 13; r >= 0; r -= 1) {
        if (s.board[r].every(Boolean)) {
          s.board.splice(r, 1);
          s.board.unshift(Array(10).fill(0));
          cleared += 1; r += 1;
        }
      }
      s.lines += cleared;
      s.score += [0, 100, 300, 500, 800][cleared] || 1000;
      s.flash = 0.2;
      s.current = makeTetromino();
      s.x = Math.floor((10 - s.current.shape[0].length) / 2);
      s.y = -Math.ceil(s.current.shape.length / 2) + s.current.shape.length - 1;
      if (!canPlace(s, 0, 0)) s.over = 1;
      s.dropT = 0.4;
    }
    return false;
  }

  // ── SUPER MARIO ─────────────────────────────────────────────────────────
  Games.mario = {
    hint: 'SPACE / ↑ / W — jump · land on the coins',
    title: 'SUPER MARIO',
    play() {
      return { px: 0.2, py: 0.72, vy: 0, grounded: true, dist: 0, speed: 0.24, score: 0, over: 0, won: 0, obstacles: [makeObstacle(1.05), makeObstacle(1.9), makeObstacle(2.8)], jumpPuf: 0 };
    },
    update(s, dt, keys) {
      if (s.over || s.won) return;
      if (keys.has(' ') || keys.has('arrowup') || keys.has('w')) {
        if (s.grounded) { s.vy = -0.62; s.grounded = false; s.jumpPuf = 0.3; keys.delete(' '); keys.delete('arrowup'); keys.delete('w'); }
      }
      s.vy += 1.9 * dt;
      s.py += s.vy * dt;
      if (s.py > 0.72) { s.py = 0.72; s.vy = 0; s.grounded = true; }
      s.dist += s.speed * dt;
      s.score = Math.floor(s.dist * 10);
      s.obstacles = s.obstacles.filter((o) => o.x - s.dist > -0.2);
      if (s.obstacles.length < 3) s.obstacles.push(makeObstacle(s.dist + rand(1.0, 1.9)));
      s.obstacles.forEach((o) => {
        const screenX = o.x - s.dist;
        if (!o.passed && Math.abs(screenX - 0.2) < 0.045 && s.py > 0.60) {
          s.over = 1;
        }
        o.passed = screenX + 0.05 < 0.2;
      });
      if (s.dist >= 18) s.won = 1;
      if (s.jumpPuf > 0) s.jumpPuf -= dt;
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (s.over && (k === 'enter' || k === ' ')) return true;
      if (k === ' ') event.preventDefault();
      return k === ' ' || k === 'arrowup' || k === 'w';
    },
    draw(ctx, s, W, H, t) {
      const a = accent();
      const groundH = H * 0.16;
      const groundY = H - groundH;
      // sky
      const sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0b1322'); sky.addColorStop(1, '#1c2a3d');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      // moon + clouds
      ctx.fillStyle = '#f2f1e9'; ctx.beginPath(); ctx.arc(W - 80, 70, 22, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.35; ctx.fillStyle = '#a7b0a8';
      const cloudX = ((s.dist * 40) % (W + 200)) - 100;
      ctx.fillRect(cloudX, 60, 80, 16); ctx.fillRect(cloudX + 14, 52, 44, 12);
      ctx.fillRect(cloudX - 340, 100, 70, 14);
      ctx.globalAlpha = 1;
      // ground
      ctx.fillStyle = '#2d3a2a'; ctx.fillRect(0, groundY, W, groundH);
      ctx.fillStyle = '#3f7a4d'; ctx.fillRect(0, groundY, W, 8);
      ctx.fillStyle = '#6d776f';
      for (let x = 0; x < W; x += 52) ctx.fillRect(x + ((s.dist * 160) % 52) - 26, groundY + 10, 26, 3);
      // obstacles
      s.obstacles.forEach((o) => {
        const x = W * (o.x - s.dist);
        if (x < -60 || x > W + 60) return;
        ctx.fillStyle = '#8a5a3b'; ctx.fillRect(x, groundY - 34, 30, 34);
        ctx.fillStyle = '#a86b45'; ctx.fillRect(x, groundY - 34, 30, 6);
      });
      // player
      const px = s.px * W, py = s.py * H;
      ctx.fillStyle = '#e84a3a'; ctx.fillRect(px - 10, py - 34, 20, 10); // cap
      ctx.fillStyle = '#f2f1e9'; ctx.fillRect(px - 10, py - 24, 20, 16); // body
      ctx.fillStyle = '#0a0d0b'; ctx.fillRect(px + 2, py - 32, 5, 5); // eye
      ctx.fillStyle = '#3b2925'; ctx.fillRect(px - 9, py - 8, 7, 9); ctx.fillRect(px + 2, py - 8, 7, 9); // legs
      text(ctx, `${Math.floor(s.dist * 2)}m`, 60, 34, { size: 10, color: '#f2f1e9', align: 'left', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.over) text(ctx, 'GAME OVER — ENTER TO TRY AGAIN', W / 2, H / 2, { size: 12, color: '#ff4d4d', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.won) text(ctx, 'STAGE CLEAR!', W / 2, H / 2, { size: 12, color: '#7fd069', family: 'ui-monospace, Menlo, Consolas, monospace' });
    },
  };
  function makeObstacle(x) { return { x, y: 0.72 }; }

  // ── DOOM ────────────────────────────────────────────────────────────────
  Games.doom = {
    hint: '← → aim · SPACE / click — fire',
    title: 'DOOM',
    play() {
      return { aimX: 0.5, aimY: 0.5, enemies: [], spawnT: 0.2, kills: 0, lives: 3, t: 0, flash: 0, over: 0, won: 0, muzzle: 0 };
    },
    update(s, dt, keys) {
      s.t += dt;
      if (s.flash > 0) s.flash -= dt;
      if (s.muzzle > 0) s.muzzle -= dt;
      if (keys.has('arrowleft') || keys.has('a')) s.aimX -= 0.6 * dt;
      if (keys.has('arrowright') || keys.has('d')) s.aimX += 0.6 * dt;
      if (keys.has('arrowup') || keys.has('w')) s.aimY -= 0.5 * dt;
      if (keys.has('arrowdown') || keys.has('s')) s.aimY += 0.5 * dt;
      s.aimX = clamp(s.aimX, 0.12, 0.88); s.aimY = clamp(s.aimY, 0.25, 0.75);
      s.spawnT -= dt;
      if (s.spawnT <= 0 && s.enemies.length < 4) {
        s.spawnT = rand(0.8, 1.5);
        s.enemies.push({ x: rand(-0.45, 0.45), y: rand(0.55, 0.85), z: 1, speed: rand(0.045, 0.08) });
      }
      s.enemies.forEach((e) => { e.z -= e.speed * dt; });
      s.enemies = s.enemies.filter((e) => e.z > 0);
      // enemies that reach the player damage you
      s.enemies = s.enemies.filter((e) => {
        if (e.z <= 0.12) { s.lives -= 1; s.flash = 0.5; return false; }
        return true;
      });
      if (s.lives <= 0) s.over = 1;
      if (s.kills >= 12) s.won = 1;
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if ((k === ' ' || k === 'enter') && !s.over && !s.won) { shootAt(s, s.aimX, s.aimY); return true; }
      return k === ' ';
    },
    handleClick(s, x, y) { s.aimX = x; s.aimY = y; shootAt(s, x, y); return true; },
    draw(ctx, s, W, H, t) {
      // corridor
      const vg = ctx.createLinearGradient(0, 0, 0, H);
      vg.addColorStop(0, '#060a12'); vg.addColorStop(1, '#1a2433');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
      // floor/walls vanishing lines
      ctx.strokeStyle = 'rgba(90,209,192,0.12)'; ctx.fillStyle = '#0d1420';
      ctx.fillRect(0, H * 0.42, W, H * 0.58);
      ctx.strokeStyle = 'rgba(255,122,60,0.14)'; ctx.lineWidth = 2;
      for (let i = 0; i <= 10; i += 1) {
        const x = (i / 10) * W;
        ctx.beginPath(); ctx.moveTo(W / 2, H * 0.42); ctx.lineTo(x, H); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(90,209,192,0.25)'; ctx.lineWidth = 2;
      ctx.strokeRect(W * 0.3, H * 0.30, W * 0.4, H * 0.62);
      // enemies
      s.enemies.forEach((e) => {
        const ex = W / 2 + e.x * W * 0.72 * (1 - e.z * 0.4);
        const es = (0.16 / e.z);
        const ey = H * 0.42 + (1 - e.z) * H * 0.42;
        ctx.fillStyle = '#3a1114';
        rr(ctx, ex - es * W, ey - es * H * 1.2, es * 2 * W, es * 1.8 * H, es * W * 0.5, '#3a1114');
        ctx.fillStyle = '#ff4d4d';
        ctx.fillRect(ex - es * W * 0.5, ey - es * H * 0.62, 3, 3);
        ctx.fillRect(ex + es * W * 0.28, ey - es * H * 0.62, 3, 3);
      });
      // muzzle flash
      if (s.muzzle > 0) { ctx.fillStyle = '#ffe66d'; ctx.beginPath(); ctx.arc(W / 2 + (s.aimX - 0.5) * W, H / 2 + (s.aimY - 0.5) * H, 14 * s.muzzle * 4, 0, Math.PI * 2); ctx.fill(); }
      // crosshair
      const cx = s.aimX * W, cy = s.aimY * H;
      ctx.strokeStyle = accent(); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 12, cy); ctx.lineTo(cx + 12, cy); ctx.moveTo(cx, cy - 12); ctx.lineTo(cx, cy + 12); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, 4, 0, Math.PI * 2); ctx.stroke();
      text(ctx, `KILLS ${s.kills}   LIVES ${s.lives}`, W / 2, 30, { size: 10, color: '#f2f1e9', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.over) text(ctx, 'GAME OVER — ENTER TO RETRY', W / 2, H / 2 + 60, { size: 12, color: '#ff4d4d', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.won) text(ctx, 'LEVEL CLEARED!', W / 2, H / 2 + 60, { size: 12, color: '#7fd069', family: 'ui-monospace, Menlo, Consolas, monospace' });
    },
  };
  function shootAt(s, x, y) {
    s.muzzle = 1;
    s.enemies.forEach((e) => {
      const ex = 0.5 + e.x * 0.72 * (1 - e.z * 0.4);
      const ey = 0.42 + (1 - e.z) * 0.42;
      if (Math.abs(x - ex) < 0.10 + 0.06 * e.z && Math.abs(y - ey) < 0.10 + 0.08 * e.z) {
        e.z = 0; s.kills += 1; s.flash = 0.2;
      }
    });
    s.enemies = s.enemies.filter((e) => e.z > 0.12);
  }

  // ── THE SIMS ────────────────────────────────────────────────────────────
  Games.sims = {
    hint: 'Click to place · 1/2/3 select · 0 erase',
    title: 'THE SIMS',
    play() {
      const grid = Array.from({ length: 6 }, () => Array(10).fill(0));
      return { grid, tool: 1, score: 0, win: 0, flash: 0 };
    },
    update(s, dt, keys) { if (s.flash > 0) s.flash -= dt; },
    handleKey(s, event) {
      const k = event.key;
      if (k === '1') { s.tool = 1; return true; }
      if (k === '2') { s.tool = 2; return true; }
      if (k === '3') { s.tool = 3; return true; }
      if (k === '4' || k === '0') { s.tool = 0; return true; }
      return false;
    },
    handleClick(s, x, y) {
      const col = Math.floor(x * 10), row = Math.floor(y * 6);
      if (row < 0 || col < 0 || row >= 6 || col >= 10) return false;
      if (s.tool === 0) s.grid[row][col] = 0;
      else s.grid[row][col] = s.grid[row][col] === s.tool ? 0 : s.tool;
      s.flash = 0.14;
      let cozy = 0, green = 0, fun = 0;
      s.grid.forEach((row) => row.forEach((cell) => {
        if (cell === 1) cozy += 3;
        if (cell === 2) green += 2;
        if (cell === 3) fun += 1;
      }));
      s.score = cozy + green + fun;
      if (s.score >= 14) s.win = 1;
      return true;
    },
    draw(ctx, s, W, H, t) {
      const a = accent();
      const ox = W * 0.06, oy = H * 0.12, gw = W * 0.88, gh = H * 0.76;
      const cell = gw / 10;
      panel(ctx, ox - 8, oy - 8, gw + 16, gh + 16, '#0a0d0b');
      for (let y = 0; y < 6; y += 1) for (let x = 0; x < 10; x += 1) {
        const cell2 = s.grid[y][x];
        ctx.fillStyle = cell2 ? '#232d3a' : '#121722';
        ctx.fillRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(ox + x * cell + 1, oy + y * cell + 1, cell - 2, cell - 2);
        if (cell2 === 1) { ctx.fillStyle = '#8a5a3b'; ctx.fillRect(ox + x * cell + 4, oy + y * cell + 6, cell - 8, cell - 12); ctx.fillStyle = '#f2f1e9'; ctx.fillRect(ox + x * cell + 4, oy + y * cell + 4, 8, 6); }
        if (cell2 === 2) { ctx.fillStyle = '#3a7a4d'; ctx.fillRect(ox + x * cell + cell / 2 - 3, oy + y * cell + 8, 6, cell - 14); ctx.fillStyle = '#5fb36a'; ctx.beginPath(); ctx.arc(ox + x * cell + cell / 2, oy + y * cell + 8, cell / 2 - 6, 0, Math.PI * 2); ctx.fill(); }
        if (cell2 === 3) { ctx.fillStyle = '#1c2a3d'; ctx.fillRect(ox + x * cell + 4, oy + y * cell + 5, cell - 8, cell - 12); ctx.fillStyle = '#5ad1c0'; ctx.fillRect(ox + x * cell + 7, oy + y * cell + 8, cell - 14, cell - 18); }
      }
      text(ctx, `COZY ${countTool(s.grid, 1) * 3}   GREEN ${countTool(s.grid, 2) * 2}   FUN ${countTool(s.grid, 3)}`, W / 2, 30, { size: 9, color: '#f2f1e9', family: 'ui-monospace, Menlo, Consolas, monospace' });
      text(ctx, `LIFE ${s.score} / 14`, W / 2, H - 18, { size: 9, color: a, family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.win) text(ctx, 'HAPPY LIFE ACHIEVED!', W / 2, H / 2, { size: 14, color: '#7fd069', family: 'ui-monospace, Menlo, Consolas, monospace' });
    },
  };
  function countTool(grid, t) { let n = 0; grid.forEach((row) => row.forEach((cell) => { if (cell === t) n += 1; })); return n; }

  // ── MINECRAFT ───────────────────────────────────────────────────────────
  Games.minecraft = {
    hint: '← → move cursor · SPACE / click — place block',
    title: 'MINECRAFT',
    play() {
      return { cols: 8, heights: Array(8).fill(0), cursor: 3, score: 0, over: 0, t: 0, puff: 0 };
    },
    update(s, dt, keys) {
      s.t += dt;
      if (s.puff > 0) s.puff -= dt;
      if (keys.has('arrowleft') || keys.has('a')) s.cursor = Math.max(0, s.cursor - 1);
      if (keys.has('arrowright') || keys.has('d')) s.cursor = Math.min(s.cols - 1, s.cursor + 1);
      if (keys.has(' ')) {
        keys.delete(' ');
        placeBlock(s);
      }
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (k === ' ') event.preventDefault();
      return k === ' ' || k === 'enter' || k === 'arrowleft' || k === 'arrowright';
    },
    handleClick(s, x, y) {
      const col = Math.floor(x * s.cols);
      if (col < 0 || col >= s.cols) return false;
      s.cursor = col;
      placeBlock(s);
      return true;
    },
    draw(ctx, s, W, H, t) {
      const a = accent();
      const base = H * 0.78, cell = Math.min(W / 10.5, H / 11.5);
      const cols = s.cols;
      const groundW = cols * cell;
      const ox = (W - groundW) / 2;
      ctx.fillStyle = '#0d1520'; ctx.fillRect(0, 0, W, H);
      // sky glow
      const sky = ctx.createLinearGradient(0, 0, 0, base);
      sky.addColorStop(0, '#0a1f1c'); sky.addColorStop(1, '#102a24');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, base);
      for (let c = 0; c < cols; c += 1) {
        const hgt = s.heights[c];
        for (let r = 0; r < hgt; r += 1) {
          const x = ox + c * cell, y = base - r * cell - cell;
          ctx.fillStyle = r === hgt - 1 ? '#5fb36a' : (r % 3 === 0 ? '#8a5a3b' : '#7a4a2d');
          ctx.fillRect(x + 2, y + 2, cell - 4, cell - 4);
          ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4);
        }
      }
      // ground
      ctx.fillStyle = '#2d3a2a'; ctx.fillRect(0, base, W, H - base);
      ctx.fillStyle = '#3f7a4d'; ctx.fillRect(0, base, W, 6);
      // cursor indicator
      const cx = ox + s.cursor * cell;
      ctx.strokeStyle = a; ctx.lineWidth = 3;
      ctx.strokeRect(cx + 1, base - s.heights[s.cursor] * cell - cell + 1, cell - 2, cell - 2);
      // sky stars
      ctx.fillStyle = 'rgba(242,234,216,0.5)';
      for (let i = 0; i < 12; i += 1) {
        const sx = (i * 137) % W, sy = (i * 89) % (base * 0.7);
        ctx.fillRect(sx, sy, 2, 2);
      }
      text(ctx, `BLOCKS ${s.score}`, W / 2, 30, { size: 10, color: '#f2f1e9', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.over) text(ctx, 'WORLD FULL — ENTER TO RESET', W / 2, H / 2 - 30, { size: 11, color: '#ff4d4d', family: 'ui-monospace, Menlo, Consolas, monospace' });
    },
  };
  function placeBlock(s) {
    // alternate grassy block and dirt
    if (s.heights[s.cursor] >= 8) { s.over = 1; return; }
    s.heights[s.cursor] += 1;
    s.score += 1;
    s.puff = 0.16;
    if (s.heights.every((h) => h >= 6)) s.over = 2;
  }

  // ── FORTNITE ────────────────────────────────────────────────────────────
  Games.fortnite = {
    hint: 'Arrows — move · SPACE to shoot',
    title: 'FORTNITE',
    play() {
      return { px: 0.5, py: 0.5, facing: 0, enemies: [], shots: [], kills: 0, lives: 3, ring: 0.72, t: 0, spawnT: 1.0, over: 0, won: 0 };
    },
    update(s, dt, keys) {
      s.t += dt;
      if (keys.has('arrowleft') || keys.has('a')) { s.px -= 0.5 * dt; s.facing = Math.PI; }
      if (keys.has('arrowright') || keys.has('d')) { s.px += 0.5 * dt; s.facing = 0; }
      if (keys.has('arrowup') || keys.has('w')) { s.py -= 0.5 * dt; s.facing = -Math.PI / 2; }
      if (keys.has('arrowdown') || keys.has('s')) { s.py += 0.5 * dt; s.facing = Math.PI / 2; }
      s.px = clamp(s.px, 0.06, 0.94); s.py = clamp(s.py, 0.12, 0.9);
      if ((keys.has(' ') || keys.has('enter')) && s.t - (s.lastShot || 0) > 0.28) {
        keys.delete(' '); keys.delete('enter');
        s.shots.push({ x: s.px, y: s.py, vx: Math.cos(s.facing) * 1.3, vy: Math.sin(s.facing) * 1.3 });
        s.lastShot = s.t;
      }
      s.shots.forEach((shot) => { shot.x += shot.vx * dt; shot.y += shot.vy * dt; });
      s.shots = s.shots.filter((shot) => shot.x > 0 && shot.x < 1 && shot.y > 0 && shot.y < 1);
      // enemies chase
      s.spawnT -= dt;
      if (s.spawnT <= 0 && s.enemies.length < 6) {
        s.spawnT = rand(0.9, 1.6);
        const angle = rand(0, Math.PI * 2);
        s.enemies.push({ x: clamp(0.5 + Math.cos(angle) * 0.4, 0.05, 0.95), y: clamp(0.5 + Math.sin(angle) * 0.4, 0.08, 0.92) });
      }
      s.enemies.forEach((e) => {
        const d = Math.hypot(s.px - e.x, s.py - e.y) || 1;
        e.x += ((s.px - e.x) / d) * 0.22 * dt;
        e.y += ((s.py - e.y) / d) * 0.22 * dt;
      });
      // shot hits
      s.shots.forEach((shot) => {
        s.enemies = s.enemies.filter((e) => {
          if (Math.hypot(e.x - shot.x, e.y - shot.y) < 0.06) { s.kills += 1; shot.dead = true; return false; }
          return true;
        });
      });
      s.shots = s.shots.filter((shot) => !shot.dead);
      // contact damage
      s.enemies.forEach((e) => { if (Math.hypot(e.x - s.px, e.y - s.py) < 0.05) { s.lives -= 1; e.z = true; } });
      s.enemies = s.enemies.filter((e) => !e.z);
      // shrink arena
      if (s.t > 4) s.ring = Math.max(0.18, 0.72 - (s.t - 4) * 0.013);
      if (Math.hypot(s.px - 0.5, s.py - 0.5) > s.ring * 0.62) { s.lives -= 3; s.px = 0.5; s.py = 0.5; }
      if (s.lives <= 0) s.over = 1;
      if (s.kills >= 15) s.won = 1;
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (k === ' ') event.preventDefault();
      return k === ' ' || k === 'arrowleft' || k === 'arrowright' || k === 'arrowup' || k === 'arrowdown';
    },
    draw(ctx, s, W, H, t) {
      const a = accent();
      const cx = W / 2, cy = H * 0.5;
      // ground
      ctx.fillStyle = '#15202c'; ctx.fillRect(0, 0, W, H);
      // safe ring
      ctx.strokeStyle = 'rgba(255,77,77,0.8)'; ctx.lineWidth = 3;
      ctx.setLineDash([8, 8]);
      ctx.beginPath(); ctx.arc(cx, cy, s.ring * W * 0.62, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = 'rgba(90,209,192,0.35)'; ctx.lineWidth = 1;
      for (let i = 0; i < 9; i += 1) { ctx.beginPath(); ctx.moveTo(0, (i / 9) * H); ctx.lineTo(W, (i / 9) * H); ctx.stroke(); }
      // enemies
      s.enemies.forEach((e) => {
        ctx.fillStyle = '#ff4d4d';
        ctx.beginPath(); ctx.arc(e.x * W, e.y * H, 9, 0, Math.PI * 2); ctx.fill();
      });
      // shots
      ctx.strokeStyle = '#ffe66d'; ctx.lineWidth = 3;
      s.shots.forEach((shot) => {
        ctx.beginPath(); ctx.moveTo(shot.x * W, shot.y * H); ctx.lineTo((shot.x - shot.vx * 0.05) * W, (shot.y - shot.vy * 0.05) * H); ctx.stroke();
      });
      // player
      const px = s.px * W, py = s.py * H;
      ctx.fillStyle = a; ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#14100b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + Math.cos(s.facing) * 16, py + Math.sin(s.facing) * 16); ctx.stroke();
      // HUD
      text(ctx, `KILLS ${s.kills}`, 24, 30, { size: 9, color: '#f2f1e9', align: 'left', family: 'ui-monospace, Menlo, Consolas, monospace' });
      text(ctx, `LIVES ${'♥'.repeat(Math.max(0, s.lives))}`, W - 24, 30, { size: 9, color: '#ff4d4d', align: 'right', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.over) text(ctx, 'ELIMINATED — ENTER TO RETRY', W / 2, H / 2 - 40, { size: 11, color: '#ff4d4d', family: 'ui-monospace, Menlo, Consolas, monospace' });
      if (s.won) text(ctx, 'VICTORY ROYALE!', W / 2, H / 2 - 40, { size: 12, color: '#7fd069', family: 'ui-monospace, Menlo, Consolas, monospace' });
    },
  };

  // ── AMONG US ────────────────────────────────────────────────────────────
  Games.amongus = {
    hint: 'Click a crewmate to call them out',
    title: 'AMONG US',
    play() {
      const spyIdx = Math.floor(Math.random() * 6);
      const crew = [];
      const colors = ['#5ad1c0', '#ffb020', '#f2f1e9', '#8a7364', '#e893c0', '#ff7a3c'];
      for (let i = 0; i < 6; i += 1) {
        crew.push({
          x: 0.16 + (i % 3) * 0.38, y: 0.3 + Math.floor(i / 3) * 0.42,
          color: colors[i], spy: i === spyIdx, phase: rand(0, Math.PI * 2),
        });
      }
      return { crew, spyIdx, attempts: 3, result: 0, t: 0, flash: 0, flashColor: '#ff4d4d' };
    },
    update(s, dt, keys) {
      s.t += dt;
      if (s.flash > 0) s.flash -= dt;
      s.crew.forEach((c, i) => {
        if (i === s.spyIdx) {
          // spy drifts smoothly and swiftly
          c.x = 0.5 + Math.sin(s.t * 0.9 + c.phase) * 0.34;
          c.y = 0.5 + Math.cos(s.t * 1.3 + c.phase) * 0.3;
        } else {
          // crew loiters in place
          c.x += Math.sin(s.t * 1.4 + c.phase) * 0.0006;
          c.y += Math.cos(s.t * 1.1 + c.phase) * 0.0006;
        }
      });
    },
    handleKey(s, event) {
      const k = event.key.toLowerCase();
      if (k === 'enter' && s.result) return true;
      return false;
    },
    handleClick(s, x, y) {
      if (s.result) return false;
      const hit = s.crew.findIndex((c) => Math.hypot(c.x - x, c.y - y) < 0.075);
      if (hit === -1) return false;
      if (hit === s.spyIdx) { s.result = 1; s.flashColor = '#7fd069'; }
      else { s.attempts -= 1; s.flashColor = '#ff4d4d'; if (s.attempts <= 0) s.result = -1; }
      s.flash = 0.4;
      return true;
    },
    draw(ctx, s, W, H, t) {
      const a = accent();
      ctx.fillStyle = '#0a0d0b'; ctx.fillRect(0, 0, W, H);
      // floor plan grid
      ctx.strokeStyle = 'rgba(154,165,187,0.14)'; ctx.lineWidth = 1;
      for (let i = 1; i < 8; i += 1) { ctx.beginPath(); ctx.moveTo(0, (i / 8) * H); ctx.lineTo(W, (i / 8) * H); ctx.stroke(); }
      for (let i = 1; i < 10; i += 1) { ctx.beginPath(); ctx.moveTo((i / 10) * W, 0); ctx.lineTo((i / 10) * W, H); ctx.stroke(); }
      // keypad decor
      ctx.fillStyle = 'rgba(90,209,192,0.12)'; ctx.fillRect(0, 0, W, 60);
      text(ctx, 'SHIP STATUS · TASK CLOCK', W / 2, 30, { size: 9, color: '#5ad1c0', family: 'ui-monospace, Menlo, Consolas, monospace' });
      // crew
      s.crew.forEach((c, i) => {
        const cx = c.x * W, cy = c.y * H;
        // shadow
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath(); ctx.ellipse(cx, cy + 22, 14, 5, 0, 0, Math.PI * 2); ctx.fill();
        // legs
        ctx.fillStyle = shade(c.color, -0.35);
        ctx.fillRect(cx - 6, cy + 8, 5, 13); ctx.fillRect(cx + 1, cy + 8, 5, 13);
        // body
        ctx.fillStyle = c.color;
        rr(ctx, cx - 10, cy - 8, 20, 18, 5, c.color);
        // visor
        ctx.fillStyle = '#0a0d0b'; rr(ctx, cx - 7, cy - 5, 14, 7, 3, '#0a0d0b');
        ctx.fillStyle = '#f2f1e9'; ctx.fillRect(cx - 3, cy - 4, 3, 2);
        // arms
        ctx.fillStyle = shade(c.color, -0.35);
        ctx.fillRect(cx - 14, cy - 2, 5, 10); ctx.fillRect(cx + 9, cy - 2, 5, 10);
      });
      // result overlay
      if (s.result === 1) panelMessage(ctx, W, H, 'SPY CAUGHT!', '#7fd069', 'Enter to relaunch');
      else if (s.result === -1) panelMessage(ctx, W, H, 'MISSED — TRUST THE CREW', '#ff4d4d', 'Enter to retry');
      text(ctx, `REMAINING CALLS ${s.attempts}`, W / 2, H - 22, { size: 9, color: s.flash > 0 ? s.flashColor : '#a7b0a8', family: 'ui-monospace, Menlo, Consolas, monospace' });
    },
  };
  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * (1 + amt)), g = Math.round(((n >> 8) & 255) * (1 + amt)), b = Math.round((n & 255) * (1 + amt));
    return `rgb(${clamp(r, 0, 255)},${clamp(g, 0, 255)},${clamp(b, 0, 255)})`;
  }
  function panelMessage(ctx, W, H, title, color, sub) {
    panel(ctx, W / 2 - 170, H / 2 - 52, 340, 104, 'rgba(0,0,0,0.78)');
    text(ctx, title, W / 2, H / 2 - 14, { size: 14, color, family: 'ui-monospace, Menlo, Consolas, monospace' });
    text(ctx, sub, W / 2, H / 2 + 26, { size: 9, color: '#f2f1e9' });
  }

  window.PlayArchiveGames = Games;
})();

(() => {
  'use strict';

  const mechanics = [
    {
      year: 1972,
      era: '1970s',
      title: 'Reflex & rally',
      game: 'Pong',
      studio: 'Atari',
      category: 'Arcade',
      description: 'Two paddles, one ball, and a duel that turned a simple bounce into a shared language of play.',
      shift: 'Arcade cabinets made skill visible to anyone watching.',
      tags: ['One-on-one', 'Real-time', 'Arcade'],
      color: '#ffb020',
      scene: 'pong',
      play: 'PLAYABLE — YOUR MOUSE IS THE LEFT PADDLE',
    },
    {
      year: 1978,
      era: '1970s',
      title: 'Score attack',
      game: 'Space Invaders',
      studio: 'Taito',
      category: 'Arcade',
      description: 'A wall of invaders, a single cannon, and the irresistible pull of one more high score.',
      shift: 'Difficulty became a rhythm: clear a wave, raise the stakes.',
      tags: ['Wave-based', 'Score chase', 'Arcade'],
      color: '#8cc8ff',
      scene: 'invaders',
      play: 'PLAYABLE — MOUSE STEERS, CLICK FIRES',
    },
    {
      year: 1980,
      era: '1980s',
      title: 'Maze pursuit',
      game: 'Pac-Man',
      studio: 'Namco',
      category: 'Arcade',
      description: 'Eat, evade, and learn the geography of a maze while a cast of ghosts gives it a personality.',
      shift: 'Play became about reading patterns and outsmarting characters.',
      tags: ['Navigation', 'Characters', 'Arcade'],
      color: '#ffe66d',
      scene: 'pacman',
      play: 'PLAYABLE — MOUSE STEERS PAC-MAN',
    },
    {
      year: 1984,
      era: '1980s',
      title: 'Falling-block puzzle',
      game: 'Tetris',
      studio: 'Alexey Pajitnov',
      category: 'Puzzle',
      description: 'Simple shapes, endless combinations, and a spatial problem that is impossible to put down.',
      shift: 'A universal puzzle made spatial reasoning feel like play.',
      tags: ['Spatial puzzle', 'Endless', 'Portable'],
      color: '#ff9b6a',
      scene: 'tetris',
    },
    {
      year: 1985,
      era: '1980s',
      title: 'Side-scrolling platforming',
      game: 'Super Mario Bros.',
      studio: 'Nintendo',
      category: 'Platformer',
      description: 'Run, jump, and explore a world built one screen at a time — with a hidden route around every corner.',
      shift: 'Level design became a vocabulary of movement and discovery.',
      tags: ['Exploration', 'Level design', 'Console'],
      color: '#8cc8ff',
      scene: 'mario',
    },
    {
      year: 1993,
      era: '1990s',
      title: 'First-person immersion',
      game: 'Doom',
      studio: 'id Software',
      category: 'Shooter',
      description: 'A doorway into a 3D world where the player is not watching a character, but inhabiting the view.',
      shift: 'Perspective turned the player into the camera and the protagonist.',
      tags: ['3D world', 'Perspective', 'Shooter'],
      color: '#ff7b6b',
      scene: 'doom',
    },
    {
      year: 2000,
      era: '2000s',
      title: 'Simulation & life systems',
      game: 'The Sims',
      studio: 'Maxis',
      category: 'Simulation',
      description: 'Build a home, shape a routine, and let tiny needs and relationships emerge from a larger system.',
      shift: 'Games became places to tell stories through systems, not scripts.',
      tags: ['Simulation', 'Emergent story', 'PC'],
      color: '#4ade80',
      scene: 'sims',
    },
    {
      year: 2011,
      era: '2010s',
      title: 'Sandbox creation',
      game: 'Minecraft',
      studio: 'Mojang',
      category: 'Sandbox',
      description: 'A world made of blocks, with no single correct path — only the tools to build, explore, and share.',
      shift: 'The player became the world designer and the story author.',
      tags: ['Creation', 'Open world', 'Community'],
      color: '#a8d96c',
      scene: 'minecraft',
    },
    {
      year: 2017,
      era: '2010s',
      title: 'Battle royale',
      game: 'Fortnite',
      studio: 'Epic Games',
      category: 'Battle royale',
      description: 'Drop in, scavenge, adapt, and survive as the playable space shrinks around the final few.',
      shift: 'A shared arena turned every match into a race for the last position.',
      tags: ['Competitive', 'Shrinking arena', 'Multiplayer'],
      color: '#8cc8ff',
      scene: 'fortnite',
    },
    {
      year: 2018,
      era: '2010s',
      title: 'Social deduction',
      game: 'Among Us',
      studio: 'Innersloth',
      category: 'Social deduction',
      description: 'Complete the tasks, watch the crew, and decide who can be trusted when information is imperfect.',
      shift: 'The game became a conversation about trust as much as a contest.',
      tags: ['Social', 'Deduction', 'Multiplayer'],
      color: '#ff9b6a',
      scene: 'amongus',
    },
  ];

  const ERAS = {
    '1970s': '#ffb020',
    '1980s': '#22d3ee',
    '1990s': '#ff5d5d',
    '2000s': '#4ade80',
    '2010s': '#fb923c',
  };

  const pad = (number) => String(number).padStart(2, '0');
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const hexToRgb = (hex) => [
    parseInt(hex.slice(1, 3), 16),
    parseInt(hex.slice(3, 5), 16),
    parseInt(hex.slice(5, 7), 16),
  ];
  const ERA_RGB = {};
  Object.keys(ERAS).forEach((era) => { ERA_RGB[era] = hexToRgb(ERAS[era]); });

  const GAMES = window.PlayArchiveGames || {};
  const toyHint = (mechanic) => mechanic.play || (GAMES[mechanic.scene] && GAMES[mechanic.scene].hint) || 'REACTS TO YOUR CURSOR';

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.documentElement;
  const $ = (selector) => document.querySelector(selector);

  const exhibit = $('#exhibit');
  const track = $('#track');
  const yearWall = document.querySelector('.year-wall');
  const yearBig = $('#year-big');
  const railTicks = $('#rail-ticks');
  const railMarker = $('#rail-marker');
  const railYear = $('#rail-year');
  const railGame = $('#rail-game');

  const state = {
    pos: 0,
    target: 0,
    vel: 0,
    dragging: false,
    dragStartX: 0,
    dragStartTarget: 0,
    lastDragX: 0,
    lastDragTime: 0,
  };
  let lastInput = 0;
  let frameDt = 1 / 60;

  const pointer = { x: -1, y: -1, down: false, inside: false };

  const LAST = mechanics.length - 1;

  // ---------- build rooms ----------

  const rooms = [];
  mechanics.forEach((mechanic, index) => {
    const section = document.createElement('section');
    section.className = 'room';
    section.dataset.index = String(index);
    section.setAttribute('aria-label', `${mechanic.year} — ${mechanic.title}, ${mechanic.game}`);
    section.innerHTML = `
      <div class="room-toy">
        <div class="toy-frame">
          <canvas class="toy-canvas" width="900" height="560" aria-label="Animated diagram of ${mechanic.title} from ${mechanic.game}"></canvas>
          <span class="toy-tag">${toyHint(mechanic)}</span>
        </div>
      </div>
      <div class="room-copy">
        <p class="room-kicker"><span class="room-index">${pad(index + 1)}</span><span class="room-era">${mechanic.era}</span></p>
        <h2 class="room-title">${mechanic.title}</h2>
        <p class="room-game">${mechanic.game} · ${mechanic.studio}, ${mechanic.year}</p>
        <p class="room-desc">${mechanic.description}</p>
        <div class="room-shift"><span>THE SHIFT</span><p>${mechanic.shift}</p></div>
        <p class="room-tags">${mechanic.tags.map((tag) => `<span>${tag}</span>`).join('')}</p>
      </div>
    `;
    track.appendChild(section);
    const canvas = section.querySelector('canvas');
    rooms.push({
      el: section,
      canvas,
      ctx: canvas.getContext('2d'),
      mech: mechanic,
      w: 900,
      h: 560,
      sized: false,
    });
  });

  // ---------- rail ticks ----------

  mechanics.forEach((mechanic, index) => {
    const tick = document.createElement('button');
    tick.type = 'button';
    tick.className = 'tick';
    tick.style.left = `${(index / LAST) * 100}%`;
    tick.setAttribute('aria-label', `Travel to ${mechanic.year}, ${mechanic.game}`);
    tick.innerHTML = `<span class="tick-dot" aria-hidden="true"></span><span class="tick-year">${mechanic.year}</span>`;
    tick.addEventListener('click', () => {
      state.target = index;
      state.vel = 0;
      lastInput = performance.now();
    });
    railTicks.appendChild(tick);
  });
  const ticks = Array.from(railTicks.querySelectorAll('.tick'));

  // ---------- travel engine ----------

  let roomWidth = 1;
  let eraKey = '';
  const heldKeys = new Set();

  function activeRoom() {
    return rooms[Math.round(clamp(state.pos, 0, LAST))];
  }

  function roomIsEngaged() {
    const room = activeRoom();
    if (!room || !pointer.inside) return false;
    const rect = room.canvas.getBoundingClientRect();
    return pointer.x >= rect.left && pointer.x <= rect.right &&
      pointer.y >= rect.top && pointer.y <= rect.bottom;
  }

  function roomGame(room) {
    return room ? GAMES[room.mech.scene] || null : null;
  }

  function roomGameState(room) {
    if (!room.gameState) room.gameState = roomGame(room).play();
    return room.gameState;
  }

  function measure() {
    roomWidth = exhibit.clientWidth || 1;
  }

  function updateWorld() {
    const c = clamp(state.pos, 0, LAST);
    const i = Math.floor(c);
    const frac = c - i;
    const next = Math.min(i + 1, LAST);

    track.style.transform = `translate3d(${-state.pos * roomWidth}px, 0, 0)`;
    yearWall.style.transform = `translate3d(${((0.5 - frac) * 6).toFixed(2)}vw, 0, 0)`;

    yearBig.textContent = String(Math.round(lerp(mechanics[i].year, mechanics[next].year, frac)));

    const a = ERA_RGB[mechanics[i].era];
    const b = ERA_RGB[mechanics[next].era];
    const rgb = [
      Math.round(lerp(a[0], b[0], frac)),
      Math.round(lerp(a[1], b[1], frac)),
      Math.round(lerp(a[2], b[2], frac)),
    ];
    const key = rgb.join(',');
    if (key !== eraKey) {
      eraKey = key;
      window.__accent = `rgb(${key})`;
      root.style.setProperty('--era', `rgb(${key})`);
      root.style.setProperty('--era-soft', `rgba(${key}, 0.32)`);
      root.style.setProperty('--era-tint', `rgba(${key}, 0.1)`);
    }

    railMarker.style.left = `${(c / LAST) * 100}%`;
    const active = Math.round(c);
    ticks.forEach((tick, ti) => tick.classList.toggle('active', ti === active));
    rooms.forEach((room, ri) => room.el.classList.toggle('active', ri === active));
    railYear.textContent = String(mechanics[active].year);
    railGame.textContent = mechanics[active].game.toUpperCase();
  }

  function stepTo(index) {
    state.target = clamp(index, 0, LAST);
    state.vel = 0;
    lastInput = performance.now();
  }

  // ---------- input: drag, wheel, keys ----------

  exhibit.addEventListener('pointerdown', (event) => {
    const frame = event.target.closest('.toy-frame');
    if (frame) {
      pointer.down = true;
      const room = rooms.find((entry) => entry.el.contains(frame));
      const game = roomGame(room);
      if (game && game.handleClick) {
        const rect = room.canvas.getBoundingClientRect();
        const nx = (event.clientX - rect.left) / Math.max(rect.width, 1);
        const ny = (event.clientY - rect.top) / Math.max(rect.height, 1);
        game.handleClick(roomGameState(room), nx, ny);
      }
      return;
    }
    if (event.target.closest('.tick, button, a')) {
      pointer.down = true;
      return;
    }
    state.dragging = true;
    exhibit.classList.add('dragging');
    state.dragStartX = event.clientX;
    state.dragStartTarget = state.target;
    state.lastDragX = event.clientX;
    state.lastDragTime = performance.now();
    state.vel = 0;
    if (exhibit.setPointerCapture) exhibit.setPointerCapture(event.pointerId);
  });

  exhibit.addEventListener('pointermove', (event) => {
    if (!state.dragging) return;
    const now = performance.now();
    const nextTarget = clamp(state.dragStartTarget - ((event.clientX - state.dragStartX) / roomWidth) * 0.9, 0, LAST);
    const dt = Math.max((now - state.lastDragTime) / 1000, 0.008);
    state.vel = (nextTarget - state.target) / dt;
    state.target = nextTarget;
    state.lastDragX = event.clientX;
    state.lastDragTime = now;
    lastInput = now;
  });

  function endDrag() {
    if (!state.dragging) return;
    state.dragging = false;
    exhibit.classList.remove('dragging');
    if (Math.abs(state.vel) < 0.08) state.vel = 0;
    lastInput = performance.now();
  }

  window.addEventListener('pointerup', () => {
    pointer.down = false;
    endDrag();
  });
  window.addEventListener('pointercancel', () => {
    pointer.down = false;
    endDrag();
  });

  exhibit.addEventListener('wheel', (event) => {
    event.preventDefault();
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    state.target = clamp(state.target + delta * 0.0022, 0, LAST);
    state.vel = 0;
    lastInput = performance.now();
  }, { passive: false });

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const room = activeRoom();
    const game = roomGame(room);
    if (game && roomIsEngaged()) {
      // Pointer inside the active plate: keys belong to the game, not the traverse.
      const key = event.key.toLowerCase();
      heldKeys.add(key);
      if (game.handleKey && game.handleKey(roomGameState(room), event)) {
        event.preventDefault();
        return;
      }
      if (key.startsWith('arrow') || key === ' ' || (key.length === 1 && 'wasd'.includes(key))) {
        event.preventDefault();
      }
      return;
    }
    heldKeys.clear();
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepTo(Math.round(state.target) + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepTo(Math.round(state.target) - 1);
    } else if (event.key === 'Home') {
      stepTo(0);
    } else if (event.key === 'End') {
      stepTo(LAST);
    }
  });

  document.addEventListener('keyup', (event) => {
    heldKeys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => heldKeys.clear());

  window.addEventListener('pointermove', (event) => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    pointer.inside = true;
  });
  document.addEventListener('pointerout', (event) => {
    if (!event.relatedTarget) pointer.inside = false;
  });

  // ---------- canvas scenes ----------

  function strokeLine(context, x1, y1, x2, y2, color, width = 1) {
    context.beginPath();
    context.moveTo(x1, y1);
    context.lineTo(x2, y2);
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
  }

  function circle(context, x, y, radius, color, fill = true) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    if (fill) {
      context.fillStyle = color;
      context.fill();
    } else {
      context.strokeStyle = color;
      context.stroke();
    }
  }

  function roundedRect(context, x, y, width, height, radius, color, fill = true) {
    const r = Math.min(radius, width / 2, height / 2);
    context.beginPath();
    context.moveTo(x + r, y);
    context.lineTo(x + width - r, y);
    context.quadraticCurveTo(x + width, y, x + width, y + r);
    context.lineTo(x + width, y + height - r);
    context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    context.lineTo(x + r, y + height);
    context.quadraticCurveTo(x, y + height, x, y + height - r);
    context.lineTo(x, y + r);
    context.quadraticCurveTo(x, y, x + r, y);
    context.closePath();
    if (fill) {
      context.fillStyle = color;
      context.fill();
    } else {
      context.strokeStyle = color;
      context.stroke();
    }
  }

  function canvasLabel(context, label, x, y, color = '#718077', align = 'left') {
    context.fillStyle = color;
    context.font = '10px "Space Grotesk", sans-serif';
    context.textAlign = align;
    context.fillText(label, x, y);
    context.textAlign = 'left';
  }

  function drawBackground(context, width, height, accent) {
    context.fillStyle = '#0a0d0b';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(242, 241, 233, 0.04)';
    context.lineWidth = 1;
    const grid = 38;
    for (let x = grid; x < width; x += grid) strokeLine(context, x, 0, x, height, 'rgba(242,241,233,0.04)');
    for (let y = grid; y < height; y += grid) strokeLine(context, 0, y, width, y, 'rgba(242,241,233,0.04)');
    circle(context, width - 35, 35, 4, accent);
    canvasLabel(context, 'PLAY ARCHIVE / LIVE PLATE', 22, 29, '#59665c');
  }

  // --- Pong: the visitor plays the left paddle against a weak AI ---

  const pongToy = { ready: false, w: 0, h: 0, bx: 0, by: 0, vx: 0, vy: 0, ly: 0, ry: 0, sl: 0, sr: 0, trail: [] };

  function servePong(width, height, direction) {
    const angle = Math.random() * 0.6 - 0.3;
    pongToy.bx = width / 2;
    pongToy.by = height / 2;
    pongToy.vx = direction * 230 * Math.cos(angle);
    pongToy.vy = 230 * Math.sin(angle) + (Math.random() * 80 - 40);
    pongToy.trail = [];
  }

  function drawPong(context, width, height, time, mechanic, ptr) {
    if (!pongToy.ready || pongToy.w !== width || pongToy.h !== height) {
      pongToy.ready = true;
      pongToy.w = width;
      pongToy.h = height;
      pongToy.sl = 0;
      pongToy.sr = 0;
      servePong(width, height, Math.random() < 0.5 ? 1 : -1);
      pongToy.ly = height / 2;
      pongToy.ry = height / 2;
    }
    const toy = pongToy;
    const PH = 92;
    const PW = 10;
    const M = 26;
    const R = 8;

    const targetL = ptr.inside ? ptr.y : height * (0.5 + Math.sin(time * 1.1) * 0.24);
    toy.ly += clamp(targetL - toy.ly, -560 * frameDt, 560 * frameDt);
    const targetR = toy.by + Math.sin(time * 0.9) * 18;
    toy.ry += clamp(targetR - toy.ry, -300 * frameDt, 300 * frameDt);

    if (!reduceMotion) {
      toy.bx += toy.vx * frameDt;
      toy.by += toy.vy * frameDt;
      if (toy.by < R + 6) {
        toy.by = R + 6;
        toy.vy = Math.abs(toy.vy);
      }
      if (toy.by > height - R - 6) {
        toy.by = height - R - 6;
        toy.vy = -Math.abs(toy.vy);
      }
      if (toy.bx - R < M + PW && toy.vx < 0 && Math.abs(toy.by - toy.ly) < PH / 2 + R) {
        toy.bx = M + PW + R;
        toy.vx = Math.abs(toy.vx) * 1.05;
        toy.vy += (toy.by - toy.ly) * 3;
      }
      if (toy.bx + R > width - M - PW && toy.vx > 0 && Math.abs(toy.by - toy.ry) < PH / 2 + R) {
        toy.bx = width - M - PW - R;
        toy.vx = -Math.abs(toy.vx) * 1.05;
        toy.vy += (toy.by - toy.ry) * 3;
      }
      const speed = Math.hypot(toy.vx, toy.vy);
      if (speed > 560) {
        toy.vx *= 560 / speed;
        toy.vy *= 560 / speed;
      }
      if (Math.abs(toy.vx) < 190) toy.vx = (toy.vx < 0 ? -1 : 1) * 190;
      if (toy.bx < -24) {
        toy.sr += 1;
        servePong(width, height, 1);
      } else if (toy.bx > width + 24) {
        toy.sl += 1;
        servePong(width, height, -1);
      }

      toy.trail.push([toy.bx, toy.by]);
      if (toy.trail.length > 9) toy.trail.shift();
    }

    strokeLine(context, width / 2, 44, width / 2, height - 34, 'rgba(242,241,233,0.18)', 2);
    context.font = '700 26px "Space Grotesk", sans-serif';
    context.textAlign = 'center';
    context.fillStyle = 'rgba(242, 241, 233, 0.92)';
    context.fillText(pad(toy.sl), width * 0.38, 62);
    context.fillText(pad(toy.sr), width * 0.62, 62);
    context.textAlign = 'left';
    canvasLabel(context, 'YOU', width * 0.38 - 12, 78, '#59665c');
    canvasLabel(context, 'CPU', width * 0.62 - 12, 78, '#59665c');

    roundedRect(context, M, toy.ly - PH / 2, PW, PH, 4, mechanic.color);
    roundedRect(context, width - M - PW, toy.ry - PH / 2, PW, PH, 4, '#f2f1e9');

    toy.trail.forEach(([tx, ty], index) => {
      circle(context, tx, ty, 3 + index * 0.5, `rgba(242, 241, 233, ${0.04 + index * 0.025})`);
    });
    circle(context, toy.bx, toy.by, R, mechanic.color);
    canvasLabel(context, 'FIRST TO LOSE IS THE MACHINE', width / 2, height - 18, '#8b978d', 'center');
  }

  // --- Space Invaders: mouse steers, click fires ---

  const invToy = { ready: false, w: 0, h: 0, px: 0, shots: [], aliens: [], parts: [], score: 0, wave: 1, cd: 0 };

  function spawnInvaders(width) {
    invToy.aliens = [];
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 6; column += 1) {
        invToy.aliens.push({ column, row, alive: true });
      }
    }
    invToy.shots = [];
    invToy.parts = [];
    invToy.wave = 1;
    invToy.score = 0;
    void width;
  }

  function drawInvaders(context, width, height, time, mechanic, ptr) {
    if (!invToy.ready || invToy.w !== width || invToy.h !== height) {
      invToy.ready = true;
      invToy.w = width;
      invToy.h = height;
      invToy.px = width / 2;
      spawnInvaders(width);
    }
    const toy = invToy;

    const targetX = ptr.inside ? ptr.x : width / 2;
    toy.px += clamp(targetX - toy.px, -640 * frameDt, 640 * frameDt);
    toy.cd -= frameDt;
    if (ptr.down && ptr.inside && toy.cd <= 0) {
      toy.shots.push({ x: toy.px, y: height - 72 });
      toy.cd = 0.26;
    }

    toy.shots.forEach((shot) => { shot.y -= 460 * frameDt; });
    toy.shots = toy.shots.filter((shot) => shot.y > 16);

    toy.parts.forEach((part) => {
      part.x += part.vx * frameDt;
      part.y += part.vy * frameDt;
      part.life -= frameDt * 1.7;
    });
    toy.parts = toy.parts.filter((part) => part.life > 0);

    const marchX = Math.sin(time * 1.4) * 9;
    const alive = [];
    toy.aliens.forEach((alien) => {
      const ax = width * 0.2 + alien.column * width * 0.12 + marchX + (toy.wave - 1) * 6;
      const ay = 92 + alien.row * 52 + (toy.wave - 1) * 10;
      if (!alien.alive) return;
      toy.shots.forEach((shot) => {
        if (Math.abs(shot.x - ax) < 16 && Math.abs(shot.y - ay) < 13) {
          alien.alive = false;
          shot.y = -99;
          toy.score += 100 + toy.wave * 25;
          for (let i = 0; i < 10; i += 1) {
            toy.parts.push({
              x: ax,
              y: ay,
              vx: (Math.random() - 0.5) * 220,
              vy: (Math.random() - 0.5) * 220,
              life: 1,
            });
          }
        }
      });
      if (alien.alive) {
        alive.push(alien);
        drawAlien(context, ax, ay, 0.85, alien.row === 1 ? '#f2f1e9' : mechanic.color);
      }
    });
    toy.shots = toy.shots.filter((shot) => shot.y > -50);
    if (alive.length === 0) {
      toy.wave += 1;
      toy.aliens.forEach((alien) => { alien.alive = true; });
    }

    roundedRect(context, toy.px - 15, height - 70, 30, 12, 5, '#f2f1e9');
    strokeLine(context, toy.px, height - 70, toy.px, height - 91, '#f2f1e9', 2);
    toy.shots.forEach((shot) => strokeLine(context, shot.x, shot.y, shot.x, shot.y - 16, mechanic.color, 3));
    toy.parts.forEach((part) => {
      context.fillStyle = `rgba(242, 241, 233, ${Math.max(part.life, 0).toFixed(2)})`;
      context.fillRect(part.x - 2, part.y - 2, 4, 4);
    });

    context.font = '700 13px "Space Grotesk", sans-serif';
    context.fillStyle = 'rgba(242, 241, 233, 0.9)';
    context.textAlign = 'right';
    context.fillText(`SCORE ${String(toy.score).padStart(6, '0')}`, width - 22, 34);
    context.textAlign = 'left';
    canvasLabel(context, `WAVE ${toy.wave}`, width - 92, 50, '#59665c');
    canvasLabel(context, 'MOUSE STEERS · CLICK FIRES', width / 2, height - 18, '#8b978d', 'center');
  }

  function drawAlien(context, x, y, scale, color) {
    roundedRect(context, x - 11 * scale, y - 8 * scale, 22 * scale, 16 * scale, 4 * scale, color);
    circle(context, x - 6 * scale, y - 2 * scale, 2 * scale, '#0a0d0b');
    circle(context, x + 6 * scale, y - 2 * scale, 2 * scale, '#0a0d0b');
    strokeLine(context, x - 8 * scale, y + 8 * scale, x - 13 * scale, y + 14 * scale, color, 2 * scale);
    strokeLine(context, x + 8 * scale, y + 8 * scale, x + 13 * scale, y + 14 * scale, color, 2 * scale);
  }

  // --- Pac-Man: mouse steers, eat the dots, dodge the ghosts ---

  const pacToy = { ready: false, w: 0, h: 0, px: 0, py: 0, vx: 0, vy: 0, pellets: [], eaten: 0, flash: 0 };

  function spawnPellets(width, height) {
    pacToy.pellets = [];
    [height * 0.28, height * 0.72].forEach((y) => {
      for (let x = width * 0.16; x < width * 0.85; x += 34) {
        pacToy.pellets.push({ x, y, eaten: false });
      }
    });
    pacToy.eaten = 0;
  }

  function drawPacman(context, width, height, time, mechanic, ptr) {
    if (!pacToy.ready || pacToy.w !== width || pacToy.h !== height) {
      pacToy.ready = true;
      pacToy.w = width;
      pacToy.h = height;
      pacToy.px = width * 0.35;
      pacToy.py = height * 0.55;
      spawnPellets(width, height);
    }
    const toy = pacToy;

    const targetX = ptr.inside ? ptr.x : width * (0.35 + Math.sin(time * 0.8) * 0.16);
    const targetY = ptr.inside ? ptr.y : height * 0.55;
    const moveX = clamp(targetX - toy.px, -260 * frameDt, 260 * frameDt);
    const moveY = clamp(targetY - toy.py, -260 * frameDt, 260 * frameDt);
    toy.vx = moveX / Math.max(frameDt, 0.001);
    toy.vy = moveY / Math.max(frameDt, 0.001);
    toy.px += moveX;
    toy.py += moveY;

    toy.pellets.forEach((pellet) => {
      if (pellet.eaten) return;
      if (Math.hypot(pellet.x - toy.px, pellet.y - toy.py) < 15) {
        pellet.eaten = true;
        toy.eaten += 1;
      }
    });
    if (toy.pellets.every((pellet) => pellet.eaten)) {
      spawnPellets(width, height);
      toy.flash = 1;
    }

    const ghosts = [
      { x: width * (0.72 + Math.cos(time * 0.7) * 0.08), y: height * 0.36 + Math.sin(time * 2) * 8, color: '#ff7b6b' },
      { x: width * (0.3 + Math.sin(time * 0.5) * 0.1), y: height * 0.72 + Math.cos(time * 1.7) * 8, color: '#8cc8ff' },
    ];
    ghosts.forEach((ghost) => {
      if (toy.flash <= 0 && Math.hypot(ghost.x - toy.px, ghost.y - toy.py) < 26) {
        toy.flash = 1;
        toy.px = width * 0.35;
        toy.py = height * 0.55;
      }
    });
    toy.flash = Math.max(toy.flash - frameDt * 1.6, 0);

    // maze walls
    const left = width * 0.1;
    const right = width * 0.9;
    const top = 58;
    const bottom = height - 48;
    context.strokeStyle = '#8cc8ff';
    context.lineWidth = 3;
    context.strokeRect(left, top, right - left, bottom - top);
    strokeLine(context, left + 70, top, left + 70, height * 0.46, '#8cc8ff', 3);
    strokeLine(context, right - 70, height * 0.54, right - 70, bottom, '#8cc8ff', 3);
    strokeLine(context, left, height * 0.55, width * 0.43, height * 0.55, '#8cc8ff', 3);
    strokeLine(context, width * 0.57, height * 0.36, right, height * 0.36, '#8cc8ff', 3);

    toy.pellets.forEach((pellet) => {
      if (!pellet.eaten) circle(context, pellet.x, pellet.y, 2.5, '#f2f1e9');
    });

    const angle = Math.atan2(toy.vy, toy.vx);
    const mouth = 0.16 + Math.abs(Math.sin(time * 6)) * 0.16;
    context.beginPath();
    context.moveTo(toy.px, toy.py);
    context.arc(toy.px, toy.py, 16, angle + mouth * Math.PI, angle + Math.PI * 2 - mouth * Math.PI);
    context.closePath();
    context.fillStyle = mechanic.color;
    context.fill();
    circle(context, toy.px + 4, toy.py - 8, 2.4, '#0a0d0b');

    ghosts.forEach((ghost) => {
      roundedRect(context, ghost.x - 14, ghost.y - 14, 28, 30, 11, ghost.color);
      circle(context, ghost.x - 5, ghost.y - 2, 3.4, '#f2f1e9');
      circle(context, ghost.x + 5, ghost.y - 2, 3.4, '#f2f1e9');
    });

    if (toy.flash > 0) {
      context.fillStyle = `rgba(242, 241, 233, ${(toy.flash * 0.3).toFixed(2)})`;
      context.fillRect(0, 0, width, height);
    }
    context.font = '700 13px "Space Grotesk", sans-serif';
    context.fillStyle = 'rgba(242, 241, 233, 0.9)';
    context.textAlign = 'right';
    context.fillText(`DOTS ${toy.eaten}/${toy.pellets.length}`, width - 22, 34);
    context.textAlign = 'left';
    canvasLabel(context, 'STEER WITH YOUR MOUSE', width / 2, height - 16, '#8b978d', 'center');
  }

  // The first three plates are mouse-first toys above; the remaining seven are
  // real playable games from games.js (keyboard + click, routed when engaged).
  const scenes = {
    pong: drawPong,
    invaders: drawInvaders,
    pacman: drawPacman,
  };

  // ---------- canvas sizing + render loop ----------

  function resizeRoom(room) {
    const rect = room.canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    room.canvas.width = Math.round(rect.width * ratio);
    room.canvas.height = Math.round(rect.height * ratio);
    room.w = rect.width;
    room.h = rect.height;
    room.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    room.sized = true;
  }

  function localPointer(room) {
    const rect = room.canvas.getBoundingClientRect();
    return {
      x: pointer.x - rect.left,
      y: pointer.y - rect.top,
      nx: (pointer.x - rect.left) / Math.max(rect.width, 1) - 0.5,
      ny: (pointer.y - rect.top) / Math.max(rect.height, 1) - 0.5,
      down: pointer.down,
      inside: pointer.inside &&
        pointer.x >= rect.left && pointer.x <= rect.right &&
        pointer.y >= rect.top && pointer.y <= rect.bottom,
    };
  }

  function drawRooms(now) {
    const c = clamp(state.pos, 0, LAST);
    rooms.forEach((room, index) => {
      if (Math.abs(index - c) > 1.35) return;
      if (!room.sized) resizeRoom(room);
      if (!room.sized) return;
      room.ctx.clearRect(0, 0, room.w, room.h);
      drawBackground(room.ctx, room.w, room.h, room.mech.color);
      const ptr = localPointer(room);
      const scene = scenes[room.mech.scene];
      const game = roomGame(room);
      if (scene) {
        scene(room.ctx, room.w, room.h, reduceMotion ? 4.2 : now / 1000, room.mech, ptr);
      } else if (game) {
        if (!reduceMotion || ptr.inside) game.update(roomGameState(room), frameDt, heldKeys);
        game.draw(room.ctx, roomGameState(room), room.w, room.h, now / 1000);
      } else {
        drawPong(room.ctx, room.w, room.h, reduceMotion ? 4.2 : now / 1000, room.mech, ptr);
      }
    });
  }

  let lastFrame = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    frameDt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;

    if (!state.dragging) {
      if (Math.abs(state.vel) > 0.0004) {
        state.target = clamp(state.target + state.vel * frameDt, 0, LAST);
        state.vel *= Math.exp(-frameDt * 2.2);
      }
      if (!state.dragging && Math.abs(state.vel) <= 0.0004 && now - lastInput > 260) {
        const snapped = Math.round(state.target);
        state.target += (snapped - state.target) * Math.min(1, frameDt * 5);
      }
      const ease = reduceMotion ? 1 : 1 - Math.exp(-frameDt * 7);
      state.pos += (state.target - state.pos) * ease;
    } else {
      const ease = 1 - Math.exp(-frameDt * 18);
      state.pos += (state.target - state.pos) * ease;
    }

    updateWorld();
    drawRooms(now);
  }

  // ---------- boot ----------

  const deepLink = Number(new URLSearchParams(window.location.search).get('level'));
  if (Number.isFinite(deepLink) && deepLink >= 1) {
    state.pos = state.target = clamp(deepLink - 1, 0, LAST);
  }

  measure();
  rooms.forEach((room) => {
    if ('ResizeObserver' in window) {
      new ResizeObserver(() => resizeRoom(room)).observe(room.canvas);
    }
  });
  window.addEventListener('resize', () => {
    measure();
    rooms.forEach((room) => resizeRoom(room));
  });

  updateWorld();
  requestAnimationFrame(frame);
})();
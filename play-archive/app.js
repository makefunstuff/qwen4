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
      color: '#d8fa72',
      scene: 'pong',
      caption: 'REFLEX / RALLY',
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
      caption: 'WAVE / SCORE',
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
      caption: 'MAZE / PURSUIT',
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
      caption: 'FIT / FALL / CLEAR',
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
      caption: 'RUN / JUMP / EXPLORE',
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
      caption: 'ENTER / LOOK / ACT',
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
      color: '#d8fa72',
      scene: 'sims',
      caption: 'BUILD / OBSERVE / EMERGE',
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
      caption: 'BUILD / BREAK / CREATE',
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
      caption: 'DROP / ADAPT / SURVIVE',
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
      caption: 'TASK / WATCH / ACCUSE',
    },
  ];

  // Era palettes drive the whole-page theme: accents, glows and the synthwave floor.
  const ERAS = {
    '1970s': { accent: '#ffb020', accent2: '#a3e635', tint: 'rgba(255, 176, 32, 0.10)', glow: 'rgba(255, 176, 32, 0.45)', soft: 'rgba(255, 176, 32, 0.16)', floor: 'rgba(255, 176, 32, 0.30)', deep: '#151004' },
    '1980s': { accent: '#22d3ee', accent2: '#f472b6', tint: 'rgba(34, 211, 238, 0.10)', glow: 'rgba(34, 211, 238, 0.45)', soft: 'rgba(34, 211, 238, 0.16)', floor: 'rgba(34, 211, 238, 0.30)', deep: '#04141a' },
    '1990s': { accent: '#ff5d5d', accent2: '#a78bfa', tint: 'rgba(255, 93, 93, 0.10)', glow: 'rgba(255, 93, 93, 0.45)', soft: 'rgba(255, 93, 93, 0.16)', floor: 'rgba(255, 93, 93, 0.30)', deep: '#180606' },
    '2000s': { accent: '#4ade80', accent2: '#38bdf8', tint: 'rgba(74, 222, 128, 0.10)', glow: 'rgba(74, 222, 128, 0.45)', soft: 'rgba(74, 222, 128, 0.16)', floor: 'rgba(74, 222, 128, 0.30)', deep: '#04140b' },
    '2010s': { accent: '#fb923c', accent2: '#f472b6', tint: 'rgba(251, 146, 60, 0.10)', glow: 'rgba(251, 146, 60, 0.45)', soft: 'rgba(251, 146, 60, 0.16)', floor: 'rgba(251, 146, 60, 0.30)', deep: '#180c04' },
  };

  const eraOf = (era) => ERAS[era] || ERAS['1970s'];
  const theme = { accent: ERAS['1970s'].accent, accent2: ERAS['1970s'].accent2 };

  function applyEraTheme(era) {
    const palette = eraOf(era);
    const root = document.documentElement;
    root.style.setProperty('--accent', palette.accent);
    root.style.setProperty('--accent-2', palette.accent2);
    root.style.setProperty('--tint', palette.tint);
    root.style.setProperty('--glow', palette.glow);
    root.style.setProperty('--floor-line', palette.floor);
    theme.accent = palette.accent;
    theme.accent2 = palette.accent2;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute('content', palette.deep);
  }

  const state = {
    selected: 0,
    decade: 'all',
    query: '',
    playing: false,
    playbackStartedAt: 0,
    progressFrame: null,
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector) => document.querySelector(selector);
  const elements = {
    timelineTrack: $('#timeline-track'),
    grid: $('#mechanic-grid'),
    archiveCount: $('#archive-count'),
    emptyState: $('#empty-state'),
    search: $('#mechanic-search'),
    playButton: $('#play-timeline'),
    playIcon: $('#play-icon'),
    playLabel: $('#play-label'),
    progressBar: $('#timeline-progress-bar'),
    canvas: $('#mechanic-canvas'),
  };

  const pad = (number) => String(number).padStart(2, '0');
  const currentMechanic = () => mechanics[state.selected];

  function renderTimeline() {
    elements.timelineTrack.querySelectorAll('.timeline-stop').forEach((stop) => stop.remove());
    mechanics.forEach((mechanic, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'timeline-stop';
      button.dataset.index = String(index);
      button.style.setProperty('--node', eraOf(mechanic.era).accent);
      button.setAttribute('aria-label', `Show ${mechanic.title}, ${mechanic.game}, ${mechanic.year}`);
      button.innerHTML = `
        <span class="stop-dot" aria-hidden="true"></span>
        <span class="stop-year">${mechanic.year}</span>
        <span class="stop-name">${mechanic.game}</span>
      `;
      button.addEventListener('click', () => selectMechanic(index));
      elements.timelineTrack.appendChild(button);
    });
  }

  function filteredMechanics() {
    return mechanics
      .map((mechanic, index) => ({ mechanic, index }))
      .filter(({ mechanic }) => state.decade === 'all' || mechanic.era === state.decade)
      .filter(({ mechanic }) => {
        if (!state.query) return true;
        return [mechanic.title, mechanic.game, mechanic.studio, mechanic.category, ...mechanic.tags]
          .join(' ')
          .toLowerCase()
          .includes(state.query);
      });
  }

  function renderGrid() {
    const filtered = filteredMechanics();
    elements.grid.innerHTML = filtered.map(({ mechanic, index }, position) => {
      const era = eraOf(mechanic.era);
      return `
      <button class="mechanic-card reveal-card${index === state.selected ? ' active' : ''}" type="button" data-index="${index}" style="--card-era:${era.accent}; --card-era-soft:${era.soft}; --rd:${(position % 5) * 70}ms" aria-label="Focus ${mechanic.title} from ${mechanic.game}">
        <span class="card-screen" aria-hidden="true"><canvas class="card-icon" width="72" height="72"></canvas></span>
        <span class="card-topline"><span class="card-number">${pad(index + 1)}</span><span class="card-year">${mechanic.year}</span></span>
        <h3>${mechanic.title}</h3>
        <span class="card-game">${mechanic.game}</span>
        <span class="card-category">${mechanic.category}</span>
      </button>
    `;
    }).join('');
    elements.archiveCount.textContent = `${filtered.length} mechanic${filtered.length === 1 ? '' : 's'}`;
    elements.emptyState.hidden = filtered.length !== 0;
    elements.grid.querySelectorAll('.mechanic-card').forEach((card) => {
      const iconCanvas = card.querySelector('.card-icon');
      if (iconCanvas) drawPixelIcon(iconCanvas, mechanics[Number(card.dataset.index)]);
      observeReveal(card);
      card.addEventListener('click', () => selectMechanic(Number(card.dataset.index), { scroll: true }));
    });
  }

  function updateDetail() {
    const mechanic = currentMechanic();
    applyEraTheme(mechanic.era);
    $('#visual-label').textContent = `MECHANIC ${pad(state.selected + 1)}`;
    $('#visual-caption').textContent = mechanic.caption;
    $('#visual-count').textContent = `${pad(state.selected + 1)} — 10`;
    $('#detail-year').textContent = mechanic.year;
    $('#detail-era').textContent = mechanic.era;
    $('#detail-title').textContent = mechanic.title;
    $('#detail-game').textContent = `${mechanic.game} · ${mechanic.studio}, ${mechanic.year}`;
    $('#detail-description').textContent = mechanic.description;
    $('#detail-shift').textContent = mechanic.shift;
    $('#detail-tags').innerHTML = mechanic.tags.map((tag) => `<span class="detail-tag">${tag}</span>`).join('');
    $('#detail-count').textContent = `${pad(state.selected + 1)} / 10`;
    elements.canvas.setAttribute('aria-label', `Animated diagram of the ${mechanic.title} mechanic from ${mechanic.game}`);
    updateActiveStates();
    if (reduceMotion) drawFrame(performance.now());
  }

  function updateActiveStates() {
    elements.timelineTrack.querySelectorAll('.timeline-stop').forEach((stop) => {
      const active = Number(stop.dataset.index) === state.selected;
      stop.classList.toggle('active', active);
      stop.setAttribute('aria-current', active ? 'true' : 'false');
    });
    elements.grid.querySelectorAll('.mechanic-card').forEach((card) => {
      card.classList.toggle('active', Number(card.dataset.index) === state.selected);
    });
  }

  function selectMechanic(index, options = {}) {
    state.selected = (index + mechanics.length) % mechanics.length;
    updateDetail();
    glitchSpotlight();
    sfx.select();
    if (state.playing) resetPlaybackClock();
    if (options.scroll) {
      $('#spotlight').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function setDecade(decade) {
    state.decade = decade;
    document.querySelectorAll('.decade-button').forEach((button) => {
      const active = button.dataset.decade === decade;
      button.classList.toggle('active', active);
      button.style.borderColor = '';
      button.style.background = '';
      button.style.color = '';
      button.style.boxShadow = '';
      if (active && decade !== 'all') {
        const palette = eraOf(decade);
        button.style.borderColor = palette.accent;
        button.style.background = palette.accent;
        button.style.color = '#0b0e0c';
        button.style.boxShadow = `0 0 18px ${palette.glow}`;
      }
    });
    sfx.decade();
    if (decade !== 'all') {
      const firstMatching = mechanics.findIndex((mechanic) => mechanic.era === decade);
      if (firstMatching !== -1 && mechanics[state.selected].era !== decade) {
        selectMechanic(firstMatching);
      }
    }
    renderGrid();
  }

  function resetPlaybackClock() {
    state.playbackStartedAt = performance.now();
    elements.progressBar.style.width = '0%';
  }

  function progressLoop(now) {
    if (!state.playing) return;
    const elapsed = now - state.playbackStartedAt;
    const progress = Math.min(elapsed / 5000, 1);
    elements.progressBar.style.width = `${progress * 100}%`;
    if (progress >= 1) {
      selectMechanic(state.selected + 1);
    }
    if (state.playing) {
      state.progressFrame = requestAnimationFrame(progressLoop);
    }
  }

  function startPlayback() {
    state.playing = true;
    elements.playButton.setAttribute('aria-pressed', 'true');
    elements.playIcon.textContent = 'Ⅱ';
    elements.playLabel.textContent = 'Pause timeline';
    resetPlaybackClock();
    state.progressFrame = requestAnimationFrame(progressLoop);
  }

  function stopPlayback() {
    state.playing = false;
    if (state.progressFrame) cancelAnimationFrame(state.progressFrame);
    elements.playButton.setAttribute('aria-pressed', 'false');
    elements.playIcon.textContent = '▶';
    elements.playLabel.textContent = 'Play timeline';
    elements.progressBar.style.width = '0%';
  }

  function togglePlayback() {
    if (state.playing) stopPlayback();
    else startPlayback();
  }

  document.querySelectorAll('.decade-button').forEach((button) => {
    button.addEventListener('click', () => setDecade(button.dataset.decade));
  });
  elements.search.addEventListener('input', (event) => {
    state.query = event.target.value.trim().toLowerCase();
    renderGrid();
  });
  elements.playButton.addEventListener('click', togglePlayback);
  $('#previous-mechanic').addEventListener('click', () => selectMechanic(state.selected - 1));
  $('#next-mechanic').addEventListener('click', () => selectMechanic(state.selected + 1));

  document.addEventListener('keydown', (event) => {
    const tag = event.target.tagName;
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';
    if (isTyping || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectMechanic(state.selected + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectMechanic(state.selected - 1);
    } else if (event.code === 'Space' && tag !== 'BUTTON' && tag !== 'A') {
      event.preventDefault();
      togglePlayback();
    }
  });

  // The diagrams are intentionally small, animated editorial sketches rather than game reproductions.
  const canvas = elements.canvas;
  const ctx = canvas.getContext('2d');
  let canvasWidth = 900;
  let canvasHeight = 560;

  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    canvasWidth = rect.width;
    canvasHeight = rect.height;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    drawFrame(performance.now());
  }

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
    context.fillStyle = '#151c17';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(216, 250, 114, 0.045)';
    context.lineWidth = 1;
    const grid = 38;
    for (let x = grid; x < width; x += grid) strokeLine(context, x, 0, x, height, 'rgba(216,250,114,0.045)');
    for (let y = grid; y < height; y += grid) strokeLine(context, 0, y, width, y, 'rgba(216,250,114,0.045)');
    circle(context, width - 35, 35, 4, accent);
    canvasLabel(context, 'PLAY ARCHIVE / LIVE SKETCH', 22, 29, '#59665c');
  }

  function drawPong(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const centerX = width / 2;
    strokeLine(context, centerX, 48, centerX, height - 38, 'rgba(241,240,232,0.18)', 2);
    canvasLabel(context, '04', width * 0.32, 78, '#59665c', 'center');
    canvasLabel(context, '02', width * 0.68, 78, '#59665c', 'center');
    const leftY = height * (0.5 + Math.sin(time * 1.25) * 0.23);
    const rightY = height * (0.5 + Math.cos(time * 1.1) * 0.23);
    roundedRect(context, 34, leftY - 48, 9, 96, 4, accent);
    roundedRect(context, width - 43, rightY - 48, 9, 96, 4, '#f1f0e8');
    const ballX = width * (0.5 + Math.sin(time * 1.5) * 0.36);
    const ballY = height * (0.5 + Math.cos(time * 1.9) * 0.29);
    for (let i = 4; i > 0; i -= 1) {
      circle(context, ballX - i * 12, ballY + i * 3, 3 + i * 0.5, `rgba(216,250,114,${0.08 + (4 - i) * 0.06})`);
    }
    circle(context, ballX, ballY, 9, accent);
    canvasLabel(context, 'ONE BALL. NO LIMITS.', width / 2, height - 20, '#8b978d', 'center');
  }

  function drawAlien(context, x, y, scale, color) {
    roundedRect(context, x - 11 * scale, y - 8 * scale, 22 * scale, 16 * scale, 4 * scale, color);
    circle(context, x - 6 * scale, y - 2 * scale, 2 * scale, '#151c17');
    circle(context, x + 6 * scale, y - 2 * scale, 2 * scale, '#151c17');
    strokeLine(context, x - 8 * scale, y + 8 * scale, x - 13 * scale, y + 14 * scale, color, 2 * scale);
    strokeLine(context, x + 8 * scale, y + 8 * scale, x + 13 * scale, y + 14 * scale, color, 2 * scale);
  }

  function drawInvaders(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const offset = Math.sin(time * 1.5) * 8;
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 6; column += 1) {
        drawAlien(context, width * 0.2 + column * width * 0.12 + offset, 100 + row * 58, 0.85, row === 1 ? '#f1f0e8' : accent);
      }
    }
    const playerX = width * (0.5 + Math.sin(time * 0.9) * 0.3);
    roundedRect(context, playerX - 15, height - 70, 30, 12, 5, '#f1f0e8');
    strokeLine(context, playerX, height - 70, playerX, height - 91, '#f1f0e8', 2);
    const shotY = height - 95 - ((time * 130) % (height * 0.55));
    strokeLine(context, playerX, shotY, playerX, shotY - 18, accent, 3);
    canvasLabel(context, 'CLEAR THE WAVE', width / 2, height - 20, '#8b978d', 'center');
  }


  function drawPacman(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const left = width * 0.13;
    const right = width * 0.87;
    const top = 65;
    const bottom = height - 55;
    context.strokeStyle = '#8cc8ff';
    context.lineWidth = 3;
    context.strokeRect(left, top, right - left, bottom - top);
    strokeLine(context, left + 70, top, left + 70, height * 0.46, '#8cc8ff', 3);
    strokeLine(context, right - 70, height * 0.54, right - 70, bottom, '#8cc8ff', 3);
    strokeLine(context, left, height * 0.55, width * 0.43, height * 0.55, '#8cc8ff', 3);
    strokeLine(context, width * 0.57, height * 0.36, right, height * 0.36, '#8cc8ff', 3);
    for (let x = left + 22; x < right - 10; x += 30) {
      circle(context, x, top + 20, 2.5, '#f1f0e8');
      circle(context, x, bottom - 20, 2.5, '#f1f0e8');
    }
    const pacX = width * (0.35 + Math.sin(time * 0.8) * 0.16);
    const pacY = height * 0.55;
    const mouth = 0.18 + Math.abs(Math.sin(time * 5)) * 0.22;
    context.beginPath();
    context.moveTo(pacX, pacY);
    context.arc(pacX, pacY, 25, mouth * Math.PI, (2 - mouth) * Math.PI);
    context.closePath();
    context.fillStyle = accent;
    context.fill();
    const ghostX = width * (0.72 + Math.cos(time * 0.7) * 0.08);
    const ghostY = height * 0.36 + Math.sin(time * 2) * 8;
    roundedRect(context, ghostX - 18, ghostY - 18, 36, 38, 14, '#ff7b6b');
    circle(context, ghostX - 7, ghostY - 3, 4, '#f1f0e8');
    circle(context, ghostX + 7, ghostY - 3, 4, '#f1f0e8');
    canvasLabel(context, 'LEARN THE PATTERN', width / 2, height - 20, '#8b978d', 'center');
  }


  function block(context, x, y, size, color) {
    roundedRect(context, x, y, size, size, 2, color);
    strokeLine(context, x + 4, y + 4, x + size - 4, y + 4, 'rgba(255,255,255,0.18)');
  }

  function drawTetris(context, width, height, time, mechanic) {
    const boardWidth = Math.min(190, width * 0.32);
    const boardHeight = height * 0.68;
    const boardX = width * 0.5 - boardWidth / 2;
    const boardY = 55;
    const size = boardWidth / 6;
    context.strokeStyle = 'rgba(241,240,232,0.25)';
    context.strokeRect(boardX, boardY, boardWidth, boardHeight);
    const colors = ['#ff9b6a', '#8cc8ff', '#d8fa72', '#c39bff'];
    for (let row = 0; row < 8; row += 1) {
      for (let column = 0; column < 6; column += 1) {
        if ((row === 7 && column < 4) || (row === 6 && column === 1) || (row === 5 && column === 4)) {
          block(context, boardX + column * size + 2, boardY + boardHeight - (row + 1) * size + 2, size - 4, colors[(row + column) % colors.length]);
        }
      }
    }
    const fallY = boardY + 12 + ((time * 65) % (boardHeight * 0.48));
    const pieceX = boardX + size * 2;
    [[0, 0], [1, 0], [2, 0], [1, 1]].forEach(([x, y]) => block(context, pieceX + x * size + 2, fallY + y * size + 2, size - 4, '#d8fa72'));
    canvasLabel(context, 'NEXT', width * 0.79, 85, '#8b978d');
    [[0, 0], [1, 0], [2, 0], [2, 1]].forEach(([x, y]) => block(context, width * 0.79 + x * 22, 105 + y * 22, 18, '#8cc8ff'));
    canvasLabel(context, 'MAKE THE SPACE FIT', width / 2, height - 20, '#8b978d', 'center');
  }

  function drawMario(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const ground = height - 62;
    strokeLine(context, 0, ground, width, ground, '#f1f0e8', 3);
    for (let x = 0; x < width; x += 34) strokeLine(context, x, ground, x + 17, ground + 18, '#59665c');
    roundedRect(context, width * 0.1, ground - 75, width * 0.22, 16, 2, '#8cc8ff');
    roundedRect(context, width * 0.63, ground - 115, width * 0.2, 16, 2, '#8cc8ff');
    roundedRect(context, width * 0.79, ground - 65, 45, 65, 3, '#59a96c');
    const playerX = width * (0.22 + Math.sin(time * 0.75) * 0.1);
    const playerY = ground - 38 - Math.abs(Math.sin(time * 3)) * 14;
    roundedRect(context, playerX - 10, playerY - 13, 20, 26, 3, '#ff9b6a');
    roundedRect(context, playerX - 12, playerY - 18, 24, 7, 2, '#f1f0e8');
    circle(context, playerX + 5, playerY - 6, 2, '#151c17');
    for (let i = 0; i < 3; i += 1) circle(context, width * 0.52 + i * 28, ground - 105 - Math.sin(time * 2 + i) * 5, 7, '#ffe66d', false);
    canvasLabel(context, 'THE NEXT SCREEN IS A QUESTION', width / 2, height - 20, '#8b978d', 'center');
  }

  function drawDoom(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const vanishX = width * 0.5;
    const vanishY = height * 0.46;
    context.fillStyle = '#1d1918';
    context.fillRect(0, 0, width, height);
    [[0, 0], [width, 0], [0, height], [width, height]].forEach(([x, y]) => strokeLine(context, x, y, vanishX, vanishY, '#714b42', 2));
    const doorWidth = 70 + Math.sin(time * 1.2) * 8;
    const doorHeight = 110;
    roundedRect(context, vanishX - doorWidth / 2, vanishY - doorHeight / 2, doorWidth, doorHeight, 2, '#0e120f', false);
    strokeLine(context, vanishX, vanishY - doorHeight / 2, vanishX, vanishY + doorHeight / 2, accent, 2);
    circle(context, vanishX, vanishY, 16, accent, false);
    strokeLine(context, vanishX - 25, vanishY, vanishX + 25, vanishY, accent);
    strokeLine(context, vanishX, vanishY - 25, vanishX, vanishY + 25, accent);
    context.fillStyle = '#3b2925';
    context.beginPath();
    context.moveTo(width * 0.25, height);
    context.lineTo(width * 0.39, height * 0.7);
    context.lineTo(width * 0.47, height * 0.76);
    context.lineTo(width * 0.4, height);
    context.closePath();
    context.fill();
    canvasLabel(context, 'THE VIEW BECOMES THE PLAYER', width / 2, height - 20, '#a08278', 'center');
  }

  function drawSims(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const houseX = width * 0.2;
    const houseY = 75;
    const houseW = width * 0.6;
    const houseH = height * 0.62;
    context.strokeStyle = '#8cc8ff';
    context.lineWidth = 2;
    context.strokeRect(houseX, houseY, houseW, houseH);
    strokeLine(context, houseX + houseW * 0.52, houseY, houseX + houseW * 0.52, houseY + houseH, '#8cc8ff');
    strokeLine(context, houseX, houseY + houseH * 0.52, houseX + houseW, houseY + houseH * 0.52, '#8cc8ff');
    roundedRect(context, houseX + 20, houseY + 20, houseW * 0.35, houseH * 0.25, 3, '#2b382e');
    roundedRect(context, houseX + houseW * 0.62, houseY + houseH * 0.62, houseW * 0.25, houseH * 0.2, 3, '#2b382e');
    const person = (x, y, color) => {
      circle(context, x, y - 8, 5, color);
      roundedRect(context, x - 5, y - 2, 10, 17, 4, color);
    };
    person(houseX + houseW * (0.25 + Math.sin(time) * 0.08), houseY + houseH * 0.3, accent);
    person(houseX + houseW * (0.72 + Math.cos(time * 0.8) * 0.08), houseY + houseH * 0.75, '#ff9b6a');
    const heartY = houseY - 18 + Math.sin(time * 2) * 5;
    context.fillStyle = '#ff7b6b';
    context.font = '20px sans-serif';
    context.fillText('♥', houseX + houseW * 0.48, heartY);
    canvasLabel(context, 'SMALL NEEDS. BIG STORIES.', width / 2, height - 20, '#8b978d', 'center');
  }

  function isoBlock(context, x, y, size, top, left, right) {
    context.fillStyle = top;
    context.beginPath();
    context.moveTo(x, y - size * 0.5);
    context.lineTo(x + size, y);
    context.lineTo(x, y + size * 0.5);
    context.lineTo(x - size, y);
    context.closePath();
    context.fill();
    context.fillStyle = left;
    context.beginPath();
    context.moveTo(x - size, y);
    context.lineTo(x, y + size * 0.5);
    context.lineTo(x, y + size * 1.25);
    context.lineTo(x - size, y + size * 0.75);
    context.closePath();
    context.fill();
    context.fillStyle = right;
    context.beginPath();
    context.moveTo(x + size, y);
    context.lineTo(x, y + size * 0.5);
    context.lineTo(x, y + size * 1.25);
    context.lineTo(x + size, y + size * 0.75);
    context.closePath();
    context.fill();
  }

  function drawMinecraft(context, width, height, time, mechanic) {
    const size = Math.min(48, width * 0.065);
    const centerX = width * 0.5;
    const centerY = height * 0.57;
    isoBlock(context, centerX - size * 1.2, centerY + size * 0.5, size, '#8fc76c', '#4f7545', '#365c3b');
    isoBlock(context, centerX + size * 0.8, centerY + size * 0.5, size, '#8fc76c', '#4f7545', '#365c3b');
    isoBlock(context, centerX - size * 0.2, centerY - size * 0.5, size, '#a8d96c', '#5b814c', '#3f653e');
    const floatY = centerY - size * 1.8 - Math.sin(time * 2) * 8;
    isoBlock(context, centerX + size * 1.3, floatY, size * 0.65, '#d8fa72', '#729b4c', '#4e713d');
    roundedRect(context, centerX - 8, centerY - size * 1.4, 16, 28, 2, '#ff9b6a');
    circle(context, centerX, centerY - size * 1.4 - 8, 8, '#f1f0e8');
    canvasLabel(context, 'YOUR WORLD. YOUR RULES.', width / 2, height - 20, '#8b978d', 'center');
  }

  function drawFortnite(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const centerX = width * 0.5;
    const centerY = height * 0.5;
    const maxRadius = Math.min(width, height) * 0.37;
    const radius = maxRadius * (0.76 + Math.sin(time * 0.8) * 0.12);
    circle(context, centerX, centerY, maxRadius, 'rgba(140,200,255,0.18)', false);
    circle(context, centerX, centerY, radius, accent, false);
    circle(context, centerX, centerY, radius + 7, 'rgba(216,250,114,0.16)', false);
    const players = [[-0.45, -0.2, '#ff9b6a'], [0.28, -0.35, '#d8fa72'], [0.42, 0.25, '#f1f0e8'], [-0.25, 0.38, '#8cc8ff']];
    players.forEach(([x, y, color], index) => {
      const px = centerX + x * maxRadius + Math.sin(time + index) * 5;
      const py = centerY + y * maxRadius + Math.cos(time + index) * 5;
      circle(context, px, py, 6, color);
      strokeLine(context, px, py + 6, px, py + 16, color, 3);
    });
    canvasLabel(context, 'THE ARENA IS SHRINKING', width / 2, height - 20, '#8b978d', 'center');
  }

  function drawCrew(context, x, y, scale, color, facing = 1) {
    roundedRect(context, x - 13 * scale, y - 25 * scale, 26 * scale, 38 * scale, 12 * scale, color);
    roundedRect(context, x - 9 * scale, y - 21 * scale, 18 * scale, 10 * scale, 4 * scale, '#b9e5ef');
    circle(context, x + facing * 5 * scale, y - 17 * scale, 2 * scale, '#151c17');
    strokeLine(context, x - 7 * scale, y + 12 * scale, x - 9 * scale, y + 25 * scale, color, 5 * scale);
    strokeLine(context, x + 7 * scale, y + 12 * scale, x + 9 * scale, y + 25 * scale, color, 5 * scale);
    strokeLine(context, x + facing * 12 * scale, y - 4 * scale, x + facing * 23 * scale, y - 4 * scale, color, 5 * scale);
  }

  function drawAmongUs(context, width, height, time, mechanic) {
    const centerX = width * 0.5;
    const centerY = height * 0.53;
    context.fillStyle = 'rgba(255,155,106,0.08)';
    context.beginPath();
    context.moveTo(width * 0.25, height * 0.35);
    context.lineTo(width * 0.62, height * 0.15);
    context.lineTo(width * 0.62, height * 0.65);
    context.closePath();
    context.fill();
    drawCrew(context, width * 0.25, centerY, 1.25, '#8cc8ff', 1);
    drawCrew(context, width * 0.48, centerY + 20, 1.25, '#d8fa72', -1);
    drawCrew(context, width * 0.73, centerY - 10, 1.25, '#ff7b6b', -1);
    roundedRect(context, centerX - 28, height - 75, 56, 25, 4, '#59665c', false);
    for (let x = centerX - 18; x <= centerX + 18; x += 12) strokeLine(context, x, height - 69, x, height - 56, '#59665c', 2);
    canvasLabel(context, 'WHO CAN YOU TRUST?', width / 2, height - 20, '#8b978d', 'center');
  }

  const scenes = {
    pong: drawPong,
    invaders: drawInvaders,
    pacman: drawPacman,
    tetris: drawTetris,
    mario: drawMario,
    doom: drawDoom,
    sims: drawSims,
    minecraft: drawMinecraft,
    fortnite: drawFortnite,
    amongus: drawAmongUs,
  };

  function drawFrame(now) {
    if (!ctx) return;
    const mechanic = currentMechanic();
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    drawBackground(ctx, canvasWidth, canvasHeight, mechanic.color);
    const scene = scenes[mechanic.scene] || drawPong;
    scene(ctx, canvasWidth, canvasHeight, now / 1000, mechanic);
  }

  function animateCanvas(now) {
    drawFrame(now);
    if (!reduceMotion) requestAnimationFrame(animateCanvas);
  }

  // ---------- retro sound effects (opt-in) ----------

  const sfx = {
    enabled: false,
    ctx: null,
    ensure() {
      if (!this.ctx) {
        const AudioCtor = window.AudioContext || window.webkitAudioContext;
        if (AudioCtor) this.ctx = new AudioCtor();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(frequency, duration = 0.07, type = 'square', volume = 0.04, delay = 0) {
      if (!this.enabled) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const start = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + duration + 0.02);
    },
    select() {
      this.tone(523, 0.06);
      this.tone(784, 0.07, 'square', 0.035, 0.06);
    },
    decade() {
      this.tone(392, 0.05, 'square', 0.035);
      this.tone(587, 0.06, 'square', 0.03, 0.05);
    },
    toggleOn() {
      [523, 659, 784, 1047].forEach((note, i) => this.tone(note, 0.07, 'square', 0.04, i * 0.07));
    },
    konami() {
      [659, 659, 659, 523, 659, 784].forEach((note, i) => this.tone(note, 0.09, 'square', 0.05, i * 0.09));
    },
  };

  const sfxButton = $('#sfx-toggle');
  if (sfxButton) {
    sfxButton.addEventListener('click', () => {
      sfx.enabled = !sfx.enabled;
      sfxButton.setAttribute('aria-pressed', String(sfx.enabled));
      sfxButton.textContent = sfx.enabled ? 'SFX ON' : 'SFX OFF';
      if (sfx.enabled) sfx.toggleOn();
    });
  }

  function glitchSpotlight() {
    if (reduceMotion) return;
    const panel = $('#spotlight');
    if (!panel) return;
    panel.classList.remove('glitching');
    void panel.offsetWidth;
    panel.classList.add('glitching');
    clearTimeout(glitchSpotlight.timer);
    glitchSpotlight.timer = setTimeout(() => panel.classList.remove('glitching'), 450);
  }

  // ---------- scroll reveal ----------

  const revealObserver = 'IntersectionObserver' in window
    ? new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in-view');
          revealObserver.unobserve(entry.target);
        });
      }, { threshold: 0.1, rootMargin: '0px 0px -36px 0px' })
    : null;

  function observeReveal(el) {
    if (!el || el.classList.contains('in-view')) return;
    if (revealObserver) revealObserver.observe(el);
    else el.classList.add('in-view');
  }

  // ---------- pixel-art card icons ----------

  const ICONS = {
    pong: {
      rows: [
        '............',
        '............',
        '.P........P.',
        '.P........P.',
        '.P...MM...P.',
        '.P...MM...P.',
        '.P........P.',
        '.P........P.',
        '............',
        '............',
        '............',
        '............',
      ],
      palette: { P: '#f1f0e8', M: 'mechanic' },
    },
    invaders: {
      rows: [
        '..X.....X...',
        '...X...X....',
        '..XXXXXXX...',
        '.XX.XXX.XX..',
        'XXXXXXXXXXX.',
        'X.XXXXXXX.X.',
        'X.X.....X.X.',
        '...XX.XX....',
        '............',
        '............',
        '............',
        '............',
      ],
      palette: { X: 'mechanic' },
    },
    pacman: {
      draw(context, size, mechanic) {
        const cx = size / 2;
        const cy = size / 2;
        const radius = size * 0.36;
        const mouth = 0.2;
        context.fillStyle = mechanic.color;
        context.beginPath();
        context.moveTo(cx, cy);
        context.arc(cx, cy, radius, mouth * Math.PI, (2 - mouth) * Math.PI);
        context.closePath();
        context.fill();
        context.fillStyle = '#0c110d';
        context.beginPath();
        context.arc(cx + radius * 0.12, cy - radius * 0.62, radius * 0.15, 0, Math.PI * 2);
        context.fill();
      },
    },
    tetris: {
      rows: [
        '............',
        '............',
        '.OOOOOOOOO..',
        '.OOOOOOOOO..',
        '.OOOOOOOOO..',
        '....OOO.....',
        '....OOO.....',
        '....OOO.....',
        '............',
        '............',
        '............',
        '............',
      ],
      palette: { O: 'mechanic' },
    },
    mario: {
      rows: [
        '.DDDDDDDDDD.',
        '.DYYYYYYYYD.',
        '.DYYYYYYYYD.',
        '.DYY.XXX.YD.',
        '.DYYX...XYD.',
        '.DYYYYYYXYD.',
        '.DYYYYYXYYD.',
        '.DYYYYXYYYD.',
        '.DYYYYYYYYD.',
        '.DYYYYXYYYD.',
        '.DYYYYYYYYD.',
        '.DDDDDDDDDD.',
      ],
      palette: { D: '#7a4a0f', Y: '#f6b800', X: '#fff6dd' },
    },
    doom: {
      rows: [
        '............',
        '............',
        '............',
        '...######...',
        '..########..',
        '..#d####d#..',
        '..########..',
        '...######...',
        '..#.#..#.#..',
        '............',
        '............',
        '............',
      ],
      palette: { '#': '#ddd6c4', d: '#141414' },
    },
    sims: {
      rows: [
        '.....LL.....',
        '....LLLL....',
        '...LLLLLL...',
        '..LLLLLLLL..',
        '.LLLLLLLLLL.',
        'GGGGGGGGGGGG',
        '.GGGGGGGGGG.',
        '..GGGGGGGG..',
        '...GGGGGG...',
        '....GGGG....',
        '.....GG.....',
        '............',
      ],
      palette: { L: '#86efac', G: '#22c55e' },
    },
    minecraft: {
      rows: [
        'GGGGGGGGGGGG',
        'GGGGGGGGGGGG',
        'GGddGGGGddGG',
        'GGddGGGGddGG',
        'GGGGGGGGGGGG',
        'GGGGddddGGGG',
        'GGGGddddGGGG',
        'GGGddGGddGGG',
        'GGGGGGGGGGGG',
        'GGGGGGGGGGGG',
        'GGGGGGGGGGGG',
        'GGGGGGGGGGGG',
      ],
      palette: { G: '#5aae4a', d: '#0e120c' },
    },
    fortnite: {
      draw(context, size, mechanic) {
        const cx = size / 2;
        const cy = size / 2;
        context.strokeStyle = mechanic.color;
        context.lineWidth = 2.5;
        context.beginPath();
        context.arc(cx, cy, size * 0.32, 0, Math.PI * 2);
        context.stroke();
        context.strokeStyle = 'rgba(241, 240, 232, 0.3)';
        context.lineWidth = 1;
        context.beginPath();
        context.arc(cx, cy, size * 0.43, 0, Math.PI * 2);
        context.stroke();
        context.fillStyle = theme.accent2;
        [[-0.1, -0.08], [0.12, 0.05], [-0.02, 0.14]].forEach(([dx, dy]) => {
          context.beginPath();
          context.arc(cx + dx * size, cy + dy * size, 2.4, 0, Math.PI * 2);
          context.fill();
        });
      },
    },
    amongus: {
      rows: [
        '....RRRR....',
        '...RRRRRR...',
        '..RRRRRRRR..',
        '..RRRWWWRR..',
        '..RRRWWWRR..',
        '.BRRRRRRRR..',
        '.BRRRRRRRR..',
        '..RRRRRRRR..',
        '..RRRRRRRR..',
        '...RR..RR...',
        '...RR..RR...',
        '............',
      ],
      palette: { R: 'mechanic', W: '#a5e8f0', B: '#8f3d12' },
    },
  };

  function drawPixelIcon(canvasEl, mechanic) {
    const def = ICONS[mechanic.scene];
    if (!def) return;
    const iconCtx = canvasEl.getContext('2d');
    if (!iconCtx) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const size = 72;
    canvasEl.width = size * ratio;
    canvasEl.height = size * ratio;
    iconCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
    iconCtx.clearRect(0, 0, size, size);
    if (def.draw) {
      def.draw(iconCtx, size, mechanic);
      return;
    }
    const rows = def.rows;
    const cols = 12;
    const px = Math.floor(size / cols);
    const ox = Math.floor((size - cols * px) / 2);
    const oy = Math.floor((size - rows.length * px) / 2);
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x += 1) {
        const char = row[x];
        if (char === '.') continue;
        let color = def.palette[char];
        if (color === 'mechanic') color = mechanic.color;
        iconCtx.fillStyle = color;
        iconCtx.fillRect(ox + x * px, oy + y * px, px, px);
      }
    });
  }

  // ---------- hero starfield ----------

  function initStars() {
    const starsCanvas = $('#hero-stars');
    if (!starsCanvas) return;
    const starCtx = starsCanvas.getContext('2d');
    if (!starCtx) return;
    let width = 0;
    let height = 0;
    let stars = [];
    let shooter = null;
    let visible = true;

    function seed() {
      const count = Math.max(70, Math.round((width * height) / 9000));
      stars = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.4 + Math.random() * 1.3,
        phase: Math.random() * Math.PI * 2,
        speed: 0.6 + Math.random() * 1.6,
      }));
    }

    function resize() {
      const rect = starsCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      starsCanvas.width = Math.round(rect.width * ratio);
      starsCanvas.height = Math.round(rect.height * ratio);
      width = rect.width;
      height = rect.height;
      starCtx.setTransform(ratio, 0, 0, ratio, 0, 0);
      seed();
      if (reduceMotion) drawStatic();
    }

    function drawStatic() {
      starCtx.clearRect(0, 0, width, height);
      stars.forEach((star) => {
        starCtx.fillStyle = `rgba(241, 240, 232, ${0.2 + star.r * 0.2})`;
        starCtx.beginPath();
        starCtx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        starCtx.fill();
      });
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible || !width) return;
      const t = now / 1000;
      starCtx.clearRect(0, 0, width, height);
      stars.forEach((star) => {
        const alpha = 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(t * star.speed + star.phase));
        starCtx.fillStyle = `rgba(241, 240, 232, ${alpha.toFixed(3)})`;
        starCtx.beginPath();
        starCtx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
        starCtx.fill();
      });
      if (!shooter && Math.random() < 0.006) {
        shooter = {
          x: width * (0.15 + Math.random() * 0.7),
          y: height * (0.08 + Math.random() * 0.3),
          vx: -(240 + Math.random() * 160),
          vy: 120 + Math.random() * 80,
          life: 1,
        };
      }
      if (shooter) {
        shooter.x += shooter.vx * 0.016;
        shooter.y += shooter.vy * 0.016;
        shooter.life -= 0.02;
        if (shooter.life <= 0) {
          shooter = null;
        } else {
          const tailX = shooter.x - shooter.vx * 0.12;
          const tailY = shooter.y - shooter.vy * 0.12;
          const grad = starCtx.createLinearGradient(shooter.x, shooter.y, tailX, tailY);
          grad.addColorStop(0, `rgba(241, 240, 232, ${(0.8 * shooter.life).toFixed(3)})`);
          grad.addColorStop(1, 'rgba(241, 240, 232, 0)');
          starCtx.strokeStyle = grad;
          starCtx.lineWidth = 1.6;
          starCtx.beginPath();
          starCtx.moveTo(shooter.x, shooter.y);
          starCtx.lineTo(tailX, tailY);
          starCtx.stroke();
        }
      }
    }

    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(starsCanvas);
    else window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }).observe(starsCanvas);
    }
    if (!reduceMotion) requestAnimationFrame(frame);
  }

  // ---------- hero attract-mode Pong ----------

  function initAttract() {
    const attractCanvas = $('#attract-canvas');
    if (!attractCanvas) return;
    const actx = attractCanvas.getContext('2d');
    if (!actx) return;
    let width = 360;
    let height = 230;
    let visible = true;
    let last = 0;

    const PADDLE_H = 46;
    const PADDLE_W = 7;
    const MARGIN = 12;
    const BALL_R = 5;

    const game = {
      ballX: width / 2,
      ballY: height / 2,
      vx: 150,
      vy: 70,
      leftY: height / 2,
      rightY: height / 2,
      leftScore: 3,
      rightScore: 5,
      time: 0,
    };

    function resize() {
      const rect = attractCanvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      attractCanvas.width = Math.round(rect.width * ratio);
      attractCanvas.height = Math.round(rect.height * ratio);
      width = rect.width;
      height = rect.height;
      actx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (reduceMotion) draw();
    }

    function resetBall(direction) {
      game.ballX = width / 2;
      game.ballY = height / 2;
      const angle = Math.random() * 0.7 - 0.35;
      game.vx = direction * 150 * Math.cos(angle);
      game.vy = 150 * Math.sin(angle) + (Math.random() * 60 - 30);
    }

    function clampSpeed() {
      const speed = Math.hypot(game.vx, game.vy);
      const max = 340;
      if (speed > max) {
        game.vx *= max / speed;
        game.vy *= max / speed;
      }
      if (Math.abs(game.vx) < 90) game.vx = (game.vx < 0 ? -1 : 1) * 90;
    }

    function step(dt) {
      game.time += dt;
      const paddleSpeed = 175;
      const leftTarget = game.ballY + Math.sin(game.time * 1.7) * 16;
      const rightTarget = game.ballY + Math.cos(game.time * 1.3) * 16;
      game.leftY += Math.max(-paddleSpeed * dt, Math.min(paddleSpeed * dt, leftTarget - game.leftY));
      game.rightY += Math.max(-paddleSpeed * dt, Math.min(paddleSpeed * dt, rightTarget - game.rightY));

      game.ballX += game.vx * dt;
      game.ballY += game.vy * dt;

      if (game.ballY < BALL_R) {
        game.ballY = BALL_R;
        game.vy = Math.abs(game.vy);
      }
      if (game.ballY > height - BALL_R) {
        game.ballY = height - BALL_R;
        game.vy = -Math.abs(game.vy);
      }

      if (game.ballX - BALL_R < MARGIN + PADDLE_W && game.vx < 0 && Math.abs(game.ballY - game.leftY) < PADDLE_H / 2 + BALL_R) {
        game.ballX = MARGIN + PADDLE_W + BALL_R;
        game.vx = Math.abs(game.vx) * 1.05;
        game.vy += (game.ballY - game.leftY) * 2.4;
        clampSpeed();
      }
      if (game.ballX + BALL_R > width - MARGIN - PADDLE_W && game.vx > 0 && Math.abs(game.ballY - game.rightY) < PADDLE_H / 2 + BALL_R) {
        game.ballX = width - MARGIN - PADDLE_W - BALL_R;
        game.vx = -Math.abs(game.vx) * 1.05;
        game.vy += (game.ballY - game.rightY) * 2.4;
        clampSpeed();
      }

      if (game.ballX < -12) {
        game.rightScore += 1;
        if (game.rightScore > 9) {
          game.leftScore = 0;
          game.rightScore = 0;
        }
        resetBall(1);
      } else if (game.ballX > width + 12) {
        game.leftScore += 1;
        if (game.leftScore > 9) {
          game.leftScore = 0;
          game.rightScore = 0;
        }
        resetBall(-1);
      }
    }

    function draw() {
      actx.clearRect(0, 0, width, height);
      actx.fillStyle = '#0a0f0b';
      actx.fillRect(0, 0, width, height);

      actx.strokeStyle = 'rgba(241, 240, 232, 0.16)';
      actx.lineWidth = 2;
      actx.setLineDash([6, 8]);
      actx.beginPath();
      actx.moveTo(width / 2, 8);
      actx.lineTo(width / 2, height - 8);
      actx.stroke();
      actx.setLineDash([]);

      actx.font = '13px "Press Start 2P", monospace';
      actx.textAlign = 'center';
      actx.textBaseline = 'middle';
      actx.fillStyle = 'rgba(241, 240, 232, 0.9)';
      actx.fillText(pad(game.leftScore), width * 0.36, 26);
      actx.fillText(pad(game.rightScore), width * 0.64, 26);
      actx.textAlign = 'left';
      actx.textBaseline = 'alphabetic';

      roundedRect(actx, MARGIN, game.leftY - PADDLE_H / 2, PADDLE_W, PADDLE_H, 3, theme.accent);
      roundedRect(actx, width - MARGIN - PADDLE_W, game.rightY - PADDLE_H / 2, PADDLE_W, PADDLE_H, 3, '#f1f0e8');

      actx.fillStyle = theme.accent2;
      actx.beginPath();
      actx.arc(game.ballX, game.ballY, BALL_R, 0, Math.PI * 2);
      actx.fill();
    }

    function loop(now) {
      requestAnimationFrame(loop);
      if (!visible || !width) return;
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      step(dt);
      draw();
    }

    resize();
    if ('ResizeObserver' in window) new ResizeObserver(resize).observe(attractCanvas);
    else window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; }).observe(attractCanvas);
    }
    if (reduceMotion) {
      draw();
    } else {
      last = performance.now();
      requestAnimationFrame(loop);
    }
  }

  // ---------- konami code easter egg ----------

  const KONAMI_SEQUENCE = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let konamiPosition = 0;

  function showToast(message) {
    const toast = $('#konami-toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('visible');
    clearTimeout(showToast.timer);
    showToast.timer = setTimeout(() => toast.classList.remove('visible'), 4200);
  }

  function activateKonami() {
    showToast('KONAMI CODE ACCEPTED — +30 LIVES');
    sfx.konami();
    if (reduceMotion) return;
    const eraKeys = Object.keys(ERAS);
    let stepIndex = 0;
    clearInterval(activateKonami.timer);
    activateKonami.timer = setInterval(() => {
      stepIndex += 1;
      applyEraTheme(eraKeys[stepIndex % eraKeys.length]);
      if (stepIndex >= eraKeys.length * 3) {
        clearInterval(activateKonami.timer);
        applyEraTheme(currentMechanic().era);
      }
    }, 170);
  }

  document.addEventListener('keydown', (event) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
    if (key === KONAMI_SEQUENCE[konamiPosition]) {
      konamiPosition += 1;
      if (konamiPosition === KONAMI_SEQUENCE.length) {
        konamiPosition = 0;
        activateKonami();
      }
    } else {
      konamiPosition = key === KONAMI_SEQUENCE[0] ? 1 : 0;
    }
  });

  applyEraTheme(currentMechanic().era);
  renderTimeline();
  renderGrid();
  updateDetail();
  resizeCanvas();
  initStars();
  initAttract();
  document.querySelectorAll('.reveal').forEach((el) => observeReveal(el));
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
  } else {
    window.addEventListener('resize', resizeCanvas);
  }
  requestAnimationFrame(animateCanvas);
})();

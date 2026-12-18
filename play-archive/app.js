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
      color: '#ffd23f',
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
      color: '#5ad1c0',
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
      color: '#ff5c39',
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
      color: '#ff7a3c',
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
      color: '#5ad1c0',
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
      color: '#ff4d4d',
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
      color: '#ffd23f',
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
      color: '#7fd069',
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
      color: '#5ad1c0',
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
      color: '#ff7a3c',
      scene: 'amongus',
      caption: 'TASK / WATCH / ACCUSE',
    },
  ];

  const state = {
    selected: 0,
    decade: 'all',
    query: '',
    playing: false,
    playbackStartedAt: 0,
    progressFrame: null,
    mode: 'attract',
    game: null,
    keys: new Set(),
  };

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (selector) => document.querySelector(selector);
  const getGame = () => (window.PlayArchiveGames || {})[currentMechanic().scene] || null;

  function enterPlay() {
    const game = getGame();
    if (!game) return;
    state.mode = 'play';
    state.keys.clear();
    state.game = game.play();
    elements.playButton.setAttribute('aria-pressed', 'true');
    elements.playIcon.textContent = '■';
    elements.playLabel.textContent = 'EXIT';
    const playHint = document.getElementById('play-hint');
    if (playHint) { playHint.hidden = false; playHint.textContent = `▶ ${game.hint} · ESC — exit`; }
  }

  function exitPlay() {
    state.mode = 'attract';
    state.game = null;
    state.keys.clear();
    elements.playButton.setAttribute('aria-pressed', 'false');
    elements.playIcon.textContent = '▶';
    elements.playLabel.textContent = 'PLAY';
    const playHint = document.getElementById('play-hint');
    if (playHint) playHint.hidden = true;
  }

  document.addEventListener('keydown', (event) => { state.keys.add(event.key.toLowerCase()); });
  document.addEventListener('keyup', (event) => { state.keys.delete(event.key.toLowerCase()); });
  window.addEventListener('blur', () => state.keys.clear());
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
    elements.grid.innerHTML = filtered.map(({ mechanic, index }) => `
      <button class="mechanic-card${index === state.selected ? ' active' : ''}" type="button" data-index="${index}" aria-label="Focus ${mechanic.title} from ${mechanic.game}">
        <span class="card-topline"><span class="card-number">${pad(index + 1)}</span><span class="card-year">${mechanic.year}</span></span>
        <h3>${mechanic.title}</h3>
        <span class="card-game">${mechanic.game}</span>
        <span class="card-category">${mechanic.category}</span>
      </button>
    `).join('');
    elements.archiveCount.textContent = `${filtered.length} mechanic${filtered.length === 1 ? '' : 's'}`;
    elements.emptyState.hidden = filtered.length !== 0;
    elements.grid.querySelectorAll('.mechanic-card').forEach((card) => {
      card.addEventListener('click', () => {
        selectMechanic(Number(card.dataset.index));
        closeLevelSelect();
      });
    });
  }

  function updateDetail() {
    const mechanic = currentMechanic();
    $('#visual-label').textContent = `MECHANIC ${pad(state.selected + 1)}`;
    $('#hud-level').textContent = `${pad(state.selected + 1)}/10`;
    $('#hud-game').textContent = mechanic.game;
    $('#hud-year').textContent = mechanic.year;
    document.documentElement.style.setProperty('--accent', mechanic.color);
    const ghost = document.getElementById('ghost-word');
    if (ghost) ghost.textContent = mechanic.game.toUpperCase();
    const game = getGame();
    const playHint = document.getElementById('play-hint');
    if (state.mode === 'play' && game) {
      state.game = game.play();
      if (playHint) { playHint.hidden = false; playHint.textContent = `▶ ${game.hint} · ESC — exit`; }
    } else {
      state.game = null;
      if (playHint) playHint.hidden = true;
    }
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
    if (state.playing) resetPlaybackClock();
    if (options.focus) {
      $('#spotlight').focus({ preventScroll: true });
    }
  }

  function setDecade(decade) {
    state.decade = decade;
    const levelSelect = document.querySelector('#level-select');
  const levelToggle = document.querySelector('#level-select-toggle');
  const levelClose = document.querySelector('#level-select-close');
  const startOverlay = document.querySelector('#start-overlay');

  function openLevelSelect() {
    if (state.mode === 'play') exitPlay();
    levelSelect.hidden = false;
    levelToggle.setAttribute('aria-expanded', 'true');
    levelSelect.querySelector('#mechanic-search').focus();
  }

  function closeLevelSelect() {
    levelSelect.hidden = true;
    levelToggle.setAttribute('aria-expanded', 'false');
  }

  levelToggle.addEventListener('click', () => {
    if (levelSelect.hidden) openLevelSelect();
    else closeLevelSelect();
  });
  levelClose.addEventListener('click', closeLevelSelect);
  document.querySelectorAll('.bulbs').forEach((group) => {
    for (let i = 0; i < 7; i += 1) {
      const bulb = document.createElement('i');
      bulb.style.animationDelay = `${(i % 3) * 0.35}s`;
      group.appendChild(bulb);
    }
  });
  const dpadLeft = document.querySelector('#dpad-left');
  const dpadUp = document.querySelector('#dpad-up');
  const dpadRight = document.querySelector('#dpad-right');
  const dpadDown = document.querySelector('#dpad-down');
  const goPrev = () => { if (state.mode === 'play') exitPlay(); selectMechanic(state.selected - 1); };
  const goNext = () => { if (state.mode === 'play') exitPlay(); selectMechanic(state.selected + 1); };
  dpadLeft.addEventListener('click', goPrev);
  dpadUp.addEventListener('click', goPrev);
  dpadRight.addEventListener('click', goNext);
  dpadDown.addEventListener('click', goNext);
  startOverlay.querySelector('#start-button').addEventListener('click', () => {
    startOverlay.classList.add('hidden');
    state.playing = false;
  });

  if (window.location.search.includes('no-start')) startOverlay.classList.add('hidden');
  if (window.location.search.includes('levels')) openLevelSelect();
  if (window.location.search.includes('play')) enterPlay();
  const deepLinkLevel = new URLSearchParams(window.location.search).get('level');
  if (deepLinkLevel) {
    const target = mechanics.findIndex((_, index) => index === Number(deepLinkLevel) - 1);
    if (target !== -1) selectMechanic(target);
  }

  document.querySelectorAll('.decade-button').forEach((button) => {
      button.classList.toggle('active', button.dataset.decade === decade);
    });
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
    elements.playLabel.textContent = 'PAUSE';
    resetPlaybackClock();
    state.progressFrame = requestAnimationFrame(progressLoop);
  }

  function stopPlayback() {
    state.playing = false;
    if (state.progressFrame) cancelAnimationFrame(state.progressFrame);
    elements.playButton.setAttribute('aria-pressed', 'false');
    elements.playIcon.textContent = '▶';
    elements.playLabel.textContent = 'PLAY';
    elements.progressBar.style.width = '0%';
  }

  function togglePlayback() {
    if (state.playing) stopPlayback();
    else startPlayback();
  }

  const levelSelect = document.querySelector('#level-select');
  const levelToggle = document.querySelector('#level-select-toggle');
  const levelClose = document.querySelector('#level-select-close');
  const startOverlay = document.querySelector('#start-overlay');

  function openLevelSelect() {
    if (state.mode === 'play') exitPlay();
    levelSelect.hidden = false;
    levelToggle.setAttribute('aria-expanded', 'true');
    levelSelect.querySelector('#mechanic-search').focus();
  }

  function closeLevelSelect() {
    levelSelect.hidden = true;
    levelToggle.setAttribute('aria-expanded', 'false');
  }

  levelToggle.addEventListener('click', () => {
    if (levelSelect.hidden) openLevelSelect();
    else closeLevelSelect();
  });
  levelClose.addEventListener('click', closeLevelSelect);
  document.querySelectorAll('.bulbs').forEach((group) => {
    for (let i = 0; i < 7; i += 1) {
      const bulb = document.createElement('i');
      bulb.style.animationDelay = `${(i % 3) * 0.35}s`;
      group.appendChild(bulb);
    }
  });
  const dpadLeft = document.querySelector('#dpad-left');
  const dpadUp = document.querySelector('#dpad-up');
  const dpadRight = document.querySelector('#dpad-right');
  const dpadDown = document.querySelector('#dpad-down');
  const goPrev = () => { if (state.mode === 'play') exitPlay(); selectMechanic(state.selected - 1); };
  const goNext = () => { if (state.mode === 'play') exitPlay(); selectMechanic(state.selected + 1); };
  dpadLeft.addEventListener('click', goPrev);
  dpadUp.addEventListener('click', goPrev);
  dpadRight.addEventListener('click', goNext);
  dpadDown.addEventListener('click', goNext);
  startOverlay.querySelector('#start-button').addEventListener('click', () => {
    startOverlay.classList.add('hidden');
    state.playing = false;
  });

  if (window.location.search.includes('no-start')) startOverlay.classList.add('hidden');
  if (window.location.search.includes('levels')) openLevelSelect();
  if (window.location.search.includes('play')) enterPlay();
  const deepLinkLevel = new URLSearchParams(window.location.search).get('level');
  if (deepLinkLevel) {
    const target = mechanics.findIndex((_, index) => index === Number(deepLinkLevel) - 1);
    if (target !== -1) selectMechanic(target);
  }

  document.querySelectorAll('.decade-button').forEach((button) => {
    button.addEventListener('click', () => setDecade(button.dataset.decade));
  });
  elements.search.addEventListener('input', (event) => {
    state.query = event.target.value.trim().toLowerCase();
    renderGrid();
  });
  elements.playButton.addEventListener('click', () => {
    if (state.mode === 'play') exitPlay();
    else enterPlay();
  });
  $('#previous-mechanic').addEventListener('click', () => goPrev());
  $('#next-mechanic').addEventListener('click', () => goNext());

  document.addEventListener('keydown', (event) => {
    const tag = event.target.tagName;
    if (event.key === 'Escape' && !levelSelect.hidden) {
      event.preventDefault();
      closeLevelSelect();
      return;
    }
    const game = getGame();
    if (state.mode === 'play') {
      if (event.key === 'Escape' || event.key === 'Backspace') {
        event.preventDefault();
        exitPlay();
        return;
      }
      if (game) {
        const consumed = game.handleKey(state.game, event);
        if (consumed && state.game && (state.game.over || state.game.won || state.game.result) && (event.key === 'Enter' || event.key === ' ')) {
          state.game = game.play();
        }
        if (consumed) event.preventDefault();
      }
      return;
    }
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

  const canvas = elements.canvas;
  canvas.addEventListener('click', (event) => {
    if (state.mode !== 'play' || !state.game) return;
    const game = getGame();
    if (!game || !game.handleClick) return;
    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const consumed = game.handleClick(state.game, x, y);
    if (consumed && state.game && (state.game.over || state.game.won || state.game.result)) {
      state.game = game.play();
    }
  });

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

  function canvasLabel(context, label, x, y, color = '#5f6a80', align = 'left') {
    context.fillStyle = color;
    context.font = '10px "Space Grotesk", sans-serif';
    context.textAlign = align;
    context.fillText(label, x, y);
    context.textAlign = 'left';
  }

  function drawBackground(context, width, height, accent) {
    context.fillStyle = '#161a26';
    context.fillRect(0, 0, width, height);
    context.strokeStyle = 'rgba(216, 250, 114, 0.045)';
    context.lineWidth = 1;
    const grid = 38;
    for (let x = grid; x < width; x += grid) strokeLine(context, x, 0, x, height, 'rgba(255,210,63,0.045)');
    for (let y = grid; y < height; y += grid) strokeLine(context, 0, y, width, y, 'rgba(255,210,63,0.045)');
    circle(context, width - 35, 35, 4, accent);
    canvasLabel(context, 'PLAY ARCHIVE / LIVE SKETCH', 22, 29, '#5f6a80');
  }

  function drawPong(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const centerX = width / 2;
    strokeLine(context, centerX, 48, centerX, height - 38, 'rgba(241,240,232,0.18)', 2);
    canvasLabel(context, '04', width * 0.32, 78, '#5f6a80', 'center');
    canvasLabel(context, '02', width * 0.68, 78, '#5f6a80', 'center');
    const leftY = height * (0.5 + Math.sin(time * 1.25) * 0.23);
    const rightY = height * (0.5 + Math.cos(time * 1.1) * 0.23);
    roundedRect(context, 34, leftY - 48, 9, 96, 4, accent);
    roundedRect(context, width - 43, rightY - 48, 9, 96, 4, '#f2ead8');
    const ballX = width * (0.5 + Math.sin(time * 1.5) * 0.36);
    const ballY = height * (0.5 + Math.cos(time * 1.9) * 0.29);
    for (let i = 4; i > 0; i -= 1) {
      circle(context, ballX - i * 12, ballY + i * 3, 3 + i * 0.5, `rgba(255,210,63,${0.08 + (4 - i) * 0.06})`);
    }
    circle(context, ballX, ballY, 9, accent);
    canvasLabel(context, 'ONE BALL. NO LIMITS.', width / 2, height - 20, '#9aa5bb', 'center');
  }

  function drawAlien(context, x, y, scale, color) {
    roundedRect(context, x - 11 * scale, y - 8 * scale, 22 * scale, 16 * scale, 4 * scale, color);
    circle(context, x - 6 * scale, y - 2 * scale, 2 * scale, '#161a26');
    circle(context, x + 6 * scale, y - 2 * scale, 2 * scale, '#161a26');
    strokeLine(context, x - 8 * scale, y + 8 * scale, x - 13 * scale, y + 14 * scale, color, 2 * scale);
    strokeLine(context, x + 8 * scale, y + 8 * scale, x + 13 * scale, y + 14 * scale, color, 2 * scale);
  }

  function drawInvaders(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const offset = Math.sin(time * 1.5) * 8;
    for (let row = 0; row < 3; row += 1) {
      for (let column = 0; column < 6; column += 1) {
        drawAlien(context, width * 0.2 + column * width * 0.12 + offset, 100 + row * 58, 0.85, row === 1 ? '#f2ead8' : accent);
      }
    }
    const playerX = width * (0.5 + Math.sin(time * 0.9) * 0.3);
    roundedRect(context, playerX - 15, height - 70, 30, 12, 5, '#f2ead8');
    strokeLine(context, playerX, height - 70, playerX, height - 91, '#f2ead8', 2);
    const shotY = height - 95 - ((time * 130) % (height * 0.55));
    strokeLine(context, playerX, shotY, playerX, shotY - 18, accent, 3);
    canvasLabel(context, 'CLEAR THE WAVE', width / 2, height - 20, '#9aa5bb', 'center');
  }


  function drawPacman(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const left = width * 0.13;
    const right = width * 0.87;
    const top = 65;
    const bottom = height - 55;
    context.strokeStyle = '#5ad1c0';
    context.lineWidth = 3;
    context.strokeRect(left, top, right - left, bottom - top);
    strokeLine(context, left + 70, top, left + 70, height * 0.46, '#5ad1c0', 3);
    strokeLine(context, right - 70, height * 0.54, right - 70, bottom, '#5ad1c0', 3);
    strokeLine(context, left, height * 0.55, width * 0.43, height * 0.55, '#5ad1c0', 3);
    strokeLine(context, width * 0.57, height * 0.36, right, height * 0.36, '#5ad1c0', 3);
    for (let x = left + 22; x < right - 10; x += 30) {
      circle(context, x, top + 20, 2.5, '#f2ead8');
      circle(context, x, bottom - 20, 2.5, '#f2ead8');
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
    roundedRect(context, ghostX - 18, ghostY - 18, 36, 38, 14, '#ff4d4d');
    circle(context, ghostX - 7, ghostY - 3, 4, '#f2ead8');
    circle(context, ghostX + 7, ghostY - 3, 4, '#f2ead8');
    canvasLabel(context, 'LEARN THE PATTERN', width / 2, height - 20, '#9aa5bb', 'center');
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
    const colors = ['#ff7a3c', '#5ad1c0', '#ffd23f', '#e893c0'];
    for (let row = 0; row < 8; row += 1) {
      for (let column = 0; column < 6; column += 1) {
        if ((row === 7 && column < 4) || (row === 6 && column === 1) || (row === 5 && column === 4)) {
          block(context, boardX + column * size + 2, boardY + boardHeight - (row + 1) * size + 2, size - 4, colors[(row + column) % colors.length]);
        }
      }
    }
    const fallY = boardY + 12 + ((time * 65) % (boardHeight * 0.48));
    const pieceX = boardX + size * 2;
    [[0, 0], [1, 0], [2, 0], [1, 1]].forEach(([x, y]) => block(context, pieceX + x * size + 2, fallY + y * size + 2, size - 4, '#ffd23f'));
    canvasLabel(context, 'NEXT', width * 0.79, 85, '#9aa5bb');
    [[0, 0], [1, 0], [2, 0], [2, 1]].forEach(([x, y]) => block(context, width * 0.79 + x * 22, 105 + y * 22, 18, '#5ad1c0'));
    canvasLabel(context, 'MAKE THE SPACE FIT', width / 2, height - 20, '#9aa5bb', 'center');
  }

  function drawMario(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const ground = height - 62;
    strokeLine(context, 0, ground, width, ground, '#f2ead8', 3);
    for (let x = 0; x < width; x += 34) strokeLine(context, x, ground, x + 17, ground + 18, '#5f6a80');
    roundedRect(context, width * 0.1, ground - 75, width * 0.22, 16, 2, '#5ad1c0');
    roundedRect(context, width * 0.63, ground - 115, width * 0.2, 16, 2, '#5ad1c0');
    roundedRect(context, width * 0.79, ground - 65, 45, 65, 3, '#5cb8a0');
    const playerX = width * (0.22 + Math.sin(time * 0.75) * 0.1);
    const playerY = ground - 38 - Math.abs(Math.sin(time * 3)) * 14;
    roundedRect(context, playerX - 10, playerY - 13, 20, 26, 3, '#ff7a3c');
    roundedRect(context, playerX - 12, playerY - 18, 24, 7, 2, '#f2ead8');
    circle(context, playerX + 5, playerY - 6, 2, '#161a26');
    for (let i = 0; i < 3; i += 1) circle(context, width * 0.52 + i * 28, ground - 105 - Math.sin(time * 2 + i) * 5, 7, '#ff5c39', false);
    canvasLabel(context, 'THE NEXT SCREEN IS A QUESTION', width / 2, height - 20, '#9aa5bb', 'center');
  }

  function drawDoom(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const vanishX = width * 0.5;
    const vanishY = height * 0.46;
    context.fillStyle = '#1d2230';
    context.fillRect(0, 0, width, height);
    [[0, 0], [width, 0], [0, height], [width, height]].forEach(([x, y]) => strokeLine(context, x, y, vanishX, vanishY, '#3d2b45', 2));
    const doorWidth = 70 + Math.sin(time * 1.2) * 8;
    const doorHeight = 110;
    roundedRect(context, vanishX - doorWidth / 2, vanishY - doorHeight / 2, doorWidth, doorHeight, 2, '#10131c', false);
    strokeLine(context, vanishX, vanishY - doorHeight / 2, vanishX, vanishY + doorHeight / 2, accent, 2);
    circle(context, vanishX, vanishY, 16, accent, false);
    strokeLine(context, vanishX - 25, vanishY, vanishX + 25, vanishY, accent);
    strokeLine(context, vanishX, vanishY - 25, vanishX, vanishY + 25, accent);
    context.fillStyle = '#171c28';
    context.beginPath();
    context.moveTo(width * 0.25, height);
    context.lineTo(width * 0.39, height * 0.7);
    context.lineTo(width * 0.47, height * 0.76);
    context.lineTo(width * 0.4, height);
    context.closePath();
    context.fill();
    canvasLabel(context, 'THE VIEW BECOMES THE PLAYER', width / 2, height - 20, '#8f96ad', 'center');
  }

  function drawSims(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const houseX = width * 0.2;
    const houseY = 75;
    const houseW = width * 0.6;
    const houseH = height * 0.62;
    context.strokeStyle = '#5ad1c0';
    context.lineWidth = 2;
    context.strokeRect(houseX, houseY, houseW, houseH);
    strokeLine(context, houseX + houseW * 0.52, houseY, houseX + houseW * 0.52, houseY + houseH, '#5ad1c0');
    strokeLine(context, houseX, houseY + houseH * 0.52, houseX + houseW, houseY + houseH * 0.52, '#5ad1c0');
    roundedRect(context, houseX + 20, houseY + 20, houseW * 0.35, houseH * 0.25, 3, '#232a38');
    roundedRect(context, houseX + houseW * 0.62, houseY + houseH * 0.62, houseW * 0.25, houseH * 0.2, 3, '#232a38');
    const person = (x, y, color) => {
      circle(context, x, y - 8, 5, color);
      roundedRect(context, x - 5, y - 2, 10, 17, 4, color);
    };
    person(houseX + houseW * (0.25 + Math.sin(time) * 0.08), houseY + houseH * 0.3, accent);
    person(houseX + houseW * (0.72 + Math.cos(time * 0.8) * 0.08), houseY + houseH * 0.75, '#ff7a3c');
    const heartY = houseY - 18 + Math.sin(time * 2) * 5;
    context.fillStyle = '#ff4d4d';
    context.font = '20px sans-serif';
    context.fillText('♥', houseX + houseW * 0.48, heartY);
    canvasLabel(context, 'SMALL NEEDS. BIG STORIES.', width / 2, height - 20, '#9aa5bb', 'center');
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
    isoBlock(context, centerX - size * 1.2, centerY + size * 0.5, size, '#7fd069', '#3a7a4d', '#2f6b45');
    isoBlock(context, centerX + size * 0.8, centerY + size * 0.5, size, '#7fd069', '#3a7a4d', '#2f6b45');
    isoBlock(context, centerX - size * 0.2, centerY - size * 0.5, size, '#7fd069', '#3a7a4d', '#2f6b45');
    const floatY = centerY - size * 1.8 - Math.sin(time * 2) * 8;
    isoBlock(context, centerX + size * 1.3, floatY, size * 0.65, '#ffd23f', '#5cb8a0', '#3a7a4d');
    roundedRect(context, centerX - 8, centerY - size * 1.4, 16, 28, 2, '#ff7a3c');
    circle(context, centerX, centerY - size * 1.4 - 8, 8, '#f2ead8');
    canvasLabel(context, 'YOUR WORLD. YOUR RULES.', width / 2, height - 20, '#9aa5bb', 'center');
  }

  function drawFortnite(context, width, height, time, mechanic) {
    const accent = mechanic.color;
    const centerX = width * 0.5;
    const centerY = height * 0.5;
    const maxRadius = Math.min(width, height) * 0.37;
    const radius = maxRadius * (0.76 + Math.sin(time * 0.8) * 0.12);
    circle(context, centerX, centerY, maxRadius, 'rgba(140,200,255,0.18)', false);
    circle(context, centerX, centerY, radius, accent, false);
    circle(context, centerX, centerY, radius + 7, 'rgba(255,210,63,0.16)', false);
    const players = [[-0.45, -0.2, '#ff7a3c'], [0.28, -0.35, '#ffd23f'], [0.42, 0.25, '#f2ead8'], [-0.25, 0.38, '#5ad1c0']];
    players.forEach(([x, y, color], index) => {
      const px = centerX + x * maxRadius + Math.sin(time + index) * 5;
      const py = centerY + y * maxRadius + Math.cos(time + index) * 5;
      circle(context, px, py, 6, color);
      strokeLine(context, px, py + 6, px, py + 16, color, 3);
    });
    canvasLabel(context, 'THE ARENA IS SHRINKING', width / 2, height - 20, '#9aa5bb', 'center');
  }

  function drawCrew(context, x, y, scale, color, facing = 1) {
    roundedRect(context, x - 13 * scale, y - 25 * scale, 26 * scale, 38 * scale, 12 * scale, color);
    roundedRect(context, x - 9 * scale, y - 21 * scale, 18 * scale, 10 * scale, 4 * scale, '#cfe6ff');
    circle(context, x + facing * 5 * scale, y - 17 * scale, 2 * scale, '#161a26');
    strokeLine(context, x - 7 * scale, y + 12 * scale, x - 9 * scale, y + 25 * scale, color, 5 * scale);
    strokeLine(context, x + 7 * scale, y + 12 * scale, x + 9 * scale, y + 25 * scale, color, 5 * scale);
    strokeLine(context, x + facing * 12 * scale, y - 4 * scale, x + facing * 23 * scale, y - 4 * scale, color, 5 * scale);
  }

  function drawAmongUs(context, width, height, time, mechanic) {
    const centerX = width * 0.5;
    const centerY = height * 0.53;
    context.fillStyle = 'rgba(255,122,60,0.08)';
    context.beginPath();
    context.moveTo(width * 0.25, height * 0.35);
    context.lineTo(width * 0.62, height * 0.15);
    context.lineTo(width * 0.62, height * 0.65);
    context.closePath();
    context.fill();
    drawCrew(context, width * 0.25, centerY, 1.25, '#5ad1c0', 1);
    drawCrew(context, width * 0.48, centerY + 20, 1.25, '#ffd23f', -1);
    drawCrew(context, width * 0.73, centerY - 10, 1.25, '#ff4d4d', -1);
    roundedRect(context, centerX - 28, height - 75, 56, 25, 4, '#5f6a80', false);
    for (let x = centerX - 18; x <= centerX + 18; x += 12) strokeLine(context, x, height - 69, x, height - 56, '#5f6a80', 2);
    canvasLabel(context, 'WHO CAN YOU TRUST?', width / 2, height - 20, '#9aa5bb', 'center');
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
    window.__accent = mechanic.color;
    ctx.clearRect(0, 0, canvasWidth, canvasHeight);
    if (state.mode === 'play' && state.game) {
      const game = getGame();
      if (game) {
        game.draw(ctx, state.game, canvasWidth, canvasHeight, now / 1000);
        return;
      }
    }
    drawBackground(ctx, canvasWidth, canvasHeight, mechanic.color);
    const scene = scenes[mechanic.scene] || drawPong;
    scene(ctx, canvasWidth, canvasHeight, now / 1000, mechanic);
  }

  let lastFrameTime = 0;
  function animateCanvas(now) {
    const dt = lastFrameTime ? Math.min(0.05, (now - lastFrameTime) / 1000) : 0.016;
    lastFrameTime = now;
    if (state.mode === 'play' && state.game) {
      const game = getGame();
      if (game) game.update(state.game, dt, state.keys);
    }
    drawFrame(now);
    if (!reduceMotion || state.mode === 'play') requestAnimationFrame(animateCanvas);
  }

  renderTimeline();
  renderGrid();
  updateDetail();
  resizeCanvas();
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(resizeCanvas);
    observer.observe(canvas);
  } else {
    window.addEventListener('resize', resizeCanvas);
  }
  requestAnimationFrame(animateCanvas);
})();

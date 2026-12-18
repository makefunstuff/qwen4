/* THE PLAY ARCHIVE — Rules of Play
 * Data + catalogue machinery. Scenes live in scenes.js.
 */
(() => {
  'use strict';

  // ------------------------------------------------------------------
  // The catalogue. Each plate: a mechanic, its thesis, and its
  // provenance — the chain of games that actually built it, oldest
  // first. "credited" is used wherever priority is genuinely argued.
  // ------------------------------------------------------------------
  const PLATES = [
    {
      numeral: 'I',
      id: 'high-score',
      name: 'The High Score',
      originYear: 1978,
      originGame: 'Space Invaders',
      span: '1978 → NOW',
      thesis: 'Before 1978 the machine forgot you the moment you walked away.',
      note: 'The original Pong (1972) had no score display at all. Players counted aloud, and the winners remembered. Competition existed; the record did not.',
      chain: [
        { year: 1978, game: 'Space Invaders', studio: 'Taito · Nishikado', added: 'The top score survives the player: “HI” burns at the top of the screen, taunting the next quarter.' },
        { year: 1980, game: 'Phoenix', studio: 'Amuse West', added: 'Credited with the first leaderboard — you type your initials next to the number. Fame gets a spelling.' },
        { year: 2005, game: 'Xbox 360', studio: 'Microsoft', added: 'Gamerscore: the board leaves the cabinet. Your record now follows you across every game on the platform.' },
        { year: 2021, game: 'Wordle', studio: 'Josh Wardle', added: 'The streak replaces the score. Not what you got, but how many days you refused to break.' },
      ],
    },
    {
      numeral: 'II',
      id: 'power-up',
      name: 'The Power-up',
      originYear: 1980,
      originGame: 'Pac-Man',
      span: '1980 → NOW',
      thesis: 'The moment the machine let you win — briefly, and on purpose.',
      note: 'Toru Iwatani credited the energizer to Popeye: the desperate sailor eats spinach and the picture hands him the fight. Power-ups have been selling that reversal ever since.',
      chain: [
        { year: 1980, game: 'Pac-Man', studio: 'Namco · Iwatani', added: 'The power pellet: the first power-up. A scheduled, expiring reversal of the whole game’s power balance.' },
        { year: 1985, game: 'Super Mario Bros.', studio: 'Nintendo EAD', added: 'Mushroom, flower, star: pickups that rewrite the verb list itself. Power-ups become grammar.' },
        { year: 1993, game: 'Doom', studio: 'id Software', added: 'Medikits, armor, ammunition: pickups become an economy you plan fights around.' },
        { year: 1996, game: 'Diablo', studio: 'Blizzard North', added: 'Rarity colors. The power-up stops being a moment and becomes a possession — and a chase.' },
      ],
    },
    {
      numeral: 'III',
      id: 'jump',
      name: 'The Jump',
      originYear: 1981,
      originGame: 'Donkey Kong',
      span: '1981 → NOW',
      thesis: 'One arcade button, made into a verb, then into a physics engine.',
      note: 'In Donkey Kong the hero’s job description was literally “Jumpman.” The jump came first; the plumber’s overalls arrived later, with the American release.',
      chain: [
        { year: 1981, game: 'Donkey Kong', studio: 'Nintendo · Miyamoto', added: 'Jump becomes the only verb. Evasion, timing and story all ride on one button.' },
        { year: 1985, game: 'Super Mario Bros.', studio: 'Nintendo EAD', added: 'Hold to jump higher: the jump gains momentum, weight and decision. Platforming is born.' },
        { year: 1996, game: 'Super Mario 64', studio: 'Nintendo EAD', added: 'In 3D, the jump becomes the travel system: long jump, triple jump, backflip — a vocabulary.' },
        { year: 2018, game: 'Celeste', studio: 'Matt Makes Games', added: 'Dash, coyote time, assist mode: the hardest verb tuned until it feels generous. Jump as flow state.' },
      ],
    },
    {
      numeral: 'IV',
      id: 'scroll',
      name: 'Scrolling the World',
      originYear: 1980,
      originGame: 'Defender',
      span: '1980 → NOW',
      thesis: 'The screen stopped being a cage and became a window.',
      note: 'Parallax is credited to Moon Patrol (1982), but Defender’s wrap-around world and radar strip already treated the screen edge as a border, not a wall. Credit in this period is a crowd.',
      chain: [
        { year: 1980, game: 'Defender', studio: 'Williams · Jarvis', added: 'The world wraps past the screen; a radar strip maps what you cannot see. Off-screen becomes somewhere.' },
        { year: 1982, game: 'Moon Patrol', studio: 'Irem', added: 'First credited parallax: layers move at different speeds. Depth becomes a camera decision.' },
        { year: 1985, game: 'Super Mario Bros.', studio: 'Nintendo EAD', added: 'The camera only moves forward. Refusing to look back turns a scroll into suspense.' },
        { year: 1986, game: 'Metroid', studio: 'Nintendo R&D1', added: 'The camera folds back on itself. The map you actually play is the one in your head.' },
        { year: 2017, game: 'Hollow Knight', studio: 'Team Cherry', added: 'One continuous world, no seams; the camera drifts ahead of the run. Scroll as memory.' },
      ],
    },
    {
      numeral: 'V',
      id: 'save',
      name: 'Saving the Game',
      originYear: 1985,
      originGame: 'Championship Lode Runner',
      span: '1985 → NOW',
      thesis: 'The game learned to remember — and that changed what a game could be.',
      note: 'Metroid’s password “Samus” is older than cartridge batteries in folklore, but Zelda’s battery (February 1986) actually predates Metroid’s password (August 1986) by six months. The save ran on.'
      ,
      chain: [
        { year: 1985, game: 'Championship Lode Runner', studio: 'Hudson Soft', added: 'Clear a screen, receive a string of icons — a “secret code” to come back to. Hydlide (1986) gave it the word “password.”' },
        { year: 1986, game: 'The Legend of Zelda', studio: 'Nintendo EAD', added: 'A battery in the cartridge: the world survives being switched off. The box sold it as your own adventure.' },
        { year: 1997, game: 'Final Fantasy VII', studio: 'Square', added: 'Save crystals. The game decides when you may leave — saving becomes pacing.' },
        { year: 2004, game: 'Half-Life 2', studio: 'Valve', added: 'Checkpoint autosaves: saving turns invisible; death becomes a stumble, not a loss.' },
        { year: 2010, game: 'Steam Cloud', studio: 'Valve', added: 'The save follows you between machines. Progress stops belonging to a shelf and starts belonging to an account.' },
      ],
    },
    {
      numeral: 'VI',
      id: 'stealth',
      name: 'Stealth',
      originYear: 1987,
      originGame: 'Metal Gear',
      span: '1987 → NOW',
      thesis: 'The most radical verb in games: the one where you are not seen.',
      note: 'Metal Gear’s escape route existed because the MSX2 couldn’t render many sprites on screen at once. Being unseen as a design philosophy began as being unseen as a frame-rate trick.',
      chain: [
        { year: 1987, game: 'Metal Gear', studio: 'Konami · Kojima', added: 'A war game built around not fighting. Detection raises alarms; time spent visible is failure.' },
        { year: 1998, game: 'Metal Gear Solid', studio: 'Konami', added: 'Guards get states — patrol, search, relax — and the “!” becomes the century’s most quoted sound effect.' },
        { year: 1998, game: 'Thief: The Dark Project', studio: 'Looking Glass', added: 'The LightGem: visibility as a measured quantity. Stealth becomes arithmetic of light, sound, surface.' },
        { year: 2002, game: 'Splinter Cell', studio: 'Ubi Soft Montréal', added: 'A light/shadow meter you steer with your body. Hiding tuned like a musical instrument.' },
        { year: 2007, game: 'Assassin’s Creed', studio: 'Ubisoft Montréal', added: 'Social stealth: hide inside a crowd; the target has a schedule. The city itself is the hiding place.' },
      ],
    },
    {
      numeral: 'VII',
      id: 'first-person',
      name: 'The First Person',
      originYear: 1973,
      originGame: 'Maze War',
      span: '1973 → NOW',
      thesis: 'Putting the player inside the hero’s eyes — a NASA maze did it first, and networked.',
      note: 'Doom is credited with inventing the first person. It invented neither that (Maze War, 1973) nor 3D (Wolfenstein’s corridors are faked by raycasting). Doom’s real trick was an engine other people could rewrite and a deathmatch you could dial up.',
      chain: [
        { year: 1973, game: 'Maze War', studio: 'S. Colley, NASA Ames', added: 'First-person view, a maze, shooting at other people — over a network, in 1973.' },
        { year: 1980, game: 'Battlezone', studio: 'Atari', added: 'Vector-wire first person goes commercial; the US Army quietly orders a training version.' },
        { year: 1992, game: 'Wolfenstein 3D', studio: 'id Software', added: 'Raycast corridors at alarming speed, shareware distribution. The genre gets its reflexes.' },
        { year: 1993, game: 'Doom', studio: 'id Software', added: 'Network deathmatch, mods, WADs. The first person stops being a novelty and becomes the decade’s default grammar.' },
        { year: 1996, game: 'Quake', studio: 'id Software', added: 'True 3D geometry and mouselook. The control scheme you still use was finished here.' },
      ],
    },
    {
      numeral: 'VIII',
      id: 'rts',
      name: 'Real-time Strategy',
      originYear: 1989,
      originGame: 'Herzog Zwei',
      span: '1989 → NOW',
      thesis: 'Commanding many while playing one — before anyone had a name for it.',
      note: 'Dune II is cited so often as “the first RTS” that its own producer objected: Herzog Zwei (1989) had the shape a full three years earlier. What Dune II invented was the template — and the industry copied the template, not the ancestor.',
      chain: [
        { year: 1989, game: 'Herzog Zwei', studio: 'Technosoft', added: 'You pilot one mech while ordering the others. The RTS, in embryo, with the player inside the battlefield.' },
        { year: 1992, game: 'Dune II', studio: 'Westwood', added: 'Harvest, build, push; fog of war; the sidebar. Every RTS since has been answering this document.' },
        { year: 1994, game: 'Warcraft: Tides of Darkness', studio: 'Blizzard', added: 'The interface tuned until it disappears: drag-selects, right-click, unit collision as crowd control.' },
        { year: 1998, game: 'StarCraft', studio: 'Blizzard', added: 'Three asymmetric races, frame-precise control. Strategy becomes an Infrastructure: broadcast leagues, stadiums, professionals.' },
      ],
    },
    {
      numeral: 'IX',
      id: 'roguelike',
      name: 'The Procedural & the Fatal',
      originYear: 1980,
      originGame: 'Rogue',
      span: '1980 → NOW',
      thesis: 'The machine draws the level — and dying means something.',
      note: '“Roguelike” began as a genre named after one 1980 game on a university mainframe. Twenty years of imitators were retroactively renamed “roguelites” the year someone finally monetized the formula — the taxonomy of this family is itself procedural.',
      chain: [
        { year: 1980, game: 'Rogue', studio: 'Toy & Wichman', added: 'A new dungeon every run; death deletes the character. The bargain: the game never memorizes you either.' },
        { year: 1987, game: 'NetHack', studio: 'the net', added: 'Systems that actually interact — everything in the dungeon obeys rules, including you. Ascension runs become folklore.' },
        { year: 1996, game: 'Diablo', studio: 'Blizzard North', added: 'Procedural floors plus colored loot; the run shortened from days to an evening. Permadeath goes mainstream.' },
        { year: 2011, game: 'The Binding of Isaac', studio: 'Edmund McMillen', added: 'The modern roguelite: thirty-minute runs where items argue with each other and death is one keystroke.' },
        { year: 2020, game: 'Hades', studio: 'Supergiant', added: 'Death written into the story. Every failed escape is a scene, not a reset. The genre’s oldest cruelty, domesticated.' },
      ],
    },
    {
      numeral: 'X',
      id: 'open-world',
      name: 'The Open World',
      originYear: 1984,
      originGame: 'Elite',
      span: '1984 → NOW',
      thesis: 'Go anywhere — then the problem becomes why you would.',
      note: 'Eight galaxies, 256 systems each, in 22KB: Elite got its scale from procedural generation and sheer thrift. “Open world” spent two decades meaning “the marketing word for whichever map is biggest.” Breath of the Wild is the rare sequel that deleted a mechanic instead of adding one.',
      chain: [
        { year: 1984, game: 'Elite', studio: 'Braben & Bell', added: 'Everything you can see is reachable, generated from math. Freedom as an engineering stunt.' },
        { year: 2001, game: 'GTA III', studio: 'DMA Design', added: 'The city, the mission marker, save-anytime. The open-world recipe the whole industry spent ten years remixing.' },
        { year: 2011, game: 'Skyrim', studio: 'Bethesda', added: 'The map as checklist. Two hundred question marks: openness measured, and therefore graded.' },
        { year: 2017, game: 'Zelda: Breath of the Wild', studio: 'Nintendo EPD', added: 'All the markers deleted. Climb anything, burn anything — curiosity replaces the to-do list.' },
      ],
    },
  ];

  // ------------------------------------------------------------------
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const INK = '#241f16';
  const SOFT = '#6d6350';
  const FAINT = '#a49a85';
  const RED = '#b93a1a';
  const BLUE = '#33597f';

  const state = {
    active: new Map(), // canvas -> { plate, milestone, visible }
  };

  const platesRoot = document.getElementById('plates');
  const contentsList = document.getElementById('contents-list');
  const ruler = document.getElementById('ruler');

  // ---------------- contents ----------------
  PLATES.forEach((plate, i) => {
    const li = document.createElement('li');
    const row = document.createElement('button');
    row.type = 'button';
    row.className = 'contents-row';
    row.innerHTML = `
      <span class="c-num">${plate.numeral}</span>
      <span class="c-name">${plate.name}</span>
      <span class="c-leader" aria-hidden="true"></span>
      <span class="c-origin">${plate.originGame}, ${plate.originYear}</span>`;
    row.addEventListener('click', () => scrollToPlate(plate.id));
    li.appendChild(row);
    contentsList.appendChild(li);
  });

  function scrollToPlate(id) {
    const el = document.getElementById(`plate-${id}`);
    if (el) el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }

  // ---------------- ruler ----------------
  const RULER_MIN = 1972;
  const RULER_MAX = 2022;

  function pct(year) {
    return ((year - RULER_MIN) / (RULER_MAX - RULER_MIN)) * 100;
  }

  const line = document.createElement('div');
  line.className = 'ruler-line';
  ruler.appendChild(line);

  for (let y = RULER_MIN; y <= RULER_MAX; y += 1) {
    if ((y - RULER_MIN) % 2 !== 0 && y % 10 !== 0) continue;
    const tick = document.createElement('span');
    const major = y % 10 === 0;
    tick.className = 'ruler-tick ' + (major ? 'major' : 'minor');
    tick.style.left = pct(y) + '%';
    ruler.appendChild(tick);
  }

  // decade labels under the line
  for (let y = 1980; y <= 2020; y += 10) {
    const label = document.createElement('span');
    label.className = 'ruler-year';
    label.style.left = pct(y) + '%';
    label.textContent = y;
    ruler.appendChild(label);
  }

  // stack marks so nearby years never touch (1980 has three, 1981 next door)
  const levels = [];
  PLATES.forEach((plate) => {
    const mark = document.createElement('button');
    mark.type = 'button';
    mark.className = 'ruler-mark';
    mark.textContent = plate.numeral;
    let level = levels.findIndex((used) => used.every((y) => Math.abs(y - plate.originYear) > 1));
    if (level === -1) { level = levels.length; levels.push([]); }
    levels[level].push(plate.originYear);
    mark.style.left = pct(plate.originYear) + '%';
    mark.style.top = 56 - level * 28 + 'px';
    mark.style.setProperty('--stem', 10 + level * 28 + 'px');
    mark.title = `${plate.numeral} — ${plate.name} · ${plate.originGame}, ${plate.originYear}`;
    mark.setAttribute('aria-label', mark.title);
    mark.addEventListener('click', () => scrollToPlate(plate.id));
    ruler.appendChild(mark);
  });

  // ---------------- plates ----------------
  PLATES.forEach((plate) => {
    const article = document.createElement('article');
    article.className = 'plate';
    article.id = `plate-${plate.id}`;

    const rows = plate.chain
      .map(
        (m, i) => `
      <tr class="prov-row" data-index="${i}" ${i === 0 ? 'aria-selected="true"' : ''}>
        <td class="prov-year">${m.year}</td>
        <td><span class="prov-game">${m.game}<small>${m.studio}</small></span></td>
        <td class="prov-added">${m.added}</td>
      </tr>`
      )
      .join('');

    const buttons = plate.chain
      .map(
        (m, i) =>
          `<button type="button" data-index="${i}" aria-pressed="${i === 0}">${m.year}</button>`
      )
      .join('');

    article.innerHTML = `
      <header class="plate-head">
        <span class="plate-numeral" aria-hidden="true">${plate.numeral}</span>
        <div>
          <h2>${plate.name}</h2>
          <p class="plate-thesis">${plate.thesis}</p>
        </div>
        <span class="plate-span">${plate.span}</span>
      </header>
      <div class="plate-body">
        <figure class="plate-fig">
          <div class="fig-top">
            <span class="fig-label">PLATE ${plate.numeral} · FIG. 1</span>
            <span class="fig-year">${plate.chain[0].year}</span>
          </div>
          <div class="fig-frame"><canvas height="560" aria-label="Diagram of ${plate.name}, milestone 1 of ${plate.chain.length}"></canvas></div>
          <figcaption><strong>${plate.chain[0].game}</strong> (${plate.chain[0].studio}) — ${plate.chain[0].added}</figcaption>
          <div class="evolve" role="group" aria-label="Evolution steps for ${plate.name}">${buttons}</div>
        </figure>
        <div class="plate-text">
          <h3 class="mini-head">Provenance</h3>
          <table class="prov">
            <thead><tr><th>Year</th><th>Hand</th><th>What it added</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <aside class="note">
            <h3>Note from the archive</h3>
            <p>${plate.note}</p>
          </aside>
        </div>
      </div>`;

    platesRoot.appendChild(article);

    const canvas = article.querySelector('canvas');
    const entry = { plate, milestone: 0, visible: false, canvas };
    state.active.set(canvas, entry);

    const setMilestone = (index) => {
      entry.milestone = index;
      const m = plate.chain[index];
      article.querySelector('.fig-label').textContent = `PLATE ${plate.numeral} · FIG. ${index + 1}`;
      article.querySelector('.fig-year').textContent = m.year;
      article.querySelector('figcaption').innerHTML =
        `<strong>${m.game}</strong> (${m.studio}) — ${m.added}`;
      canvas.setAttribute('aria-label', `Diagram of ${plate.name}, milestone ${index + 1} of ${plate.chain.length}: ${m.game}, ${m.year}`);
      article.querySelectorAll('.evolve button').forEach((b) =>
        b.setAttribute('aria-pressed', String(Number(b.dataset.index) === index))
      );
      article.querySelectorAll('.prov-row').forEach((r) =>
        r.setAttribute('aria-selected', String(Number(r.dataset.index) === index))
      );
      drawPlate(entry, performance.now() / 1000);
    };

    article.querySelectorAll('.evolve button').forEach((b) =>
      b.addEventListener('click', () => setMilestone(Number(b.dataset.index)))
    );
    article.querySelectorAll('.prov-row').forEach((r) =>
      r.addEventListener('click', () => setMilestone(Number(r.dataset.index)))
    );

    // first paint after layout
    requestAnimationFrame(() => {
      fitCanvas(canvas);
      drawPlate(entry, 0);
    });
  });

  // ---------------- canvas plumbing ----------------
  function fitCanvas(canvas) {
    const width = canvas.clientWidth || 640;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const height = Math.round(width * 0.64);
    const bw = Math.round(width * dpr);
    const bh = Math.round(height * dpr);
    if (canvas.width !== bw || canvas.height !== bh) {
      canvas.width = bw;
      canvas.height = bh;
    }
    canvas.style.height = height + 'px';
  }

  function drawPlate(entry, t) {
    const { canvas, plate, milestone } = entry;
    const scene = window.SCENES[plate.id];
    if (!scene) return;
    fitCanvas(canvas);
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.width / dpr;
    const h = canvas.height / dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    scene(ctx, w, h, t, milestone, { INK, SOFT, FAINT, RED, BLUE, mono: window.SCENES.mono });
    ctx.restore();
  }

  // visibility: only animate what is on screen
  const io = new IntersectionObserver(
    (records) => {
      records.forEach((rec) => {
        const entry = state.active.get(rec.target);
        if (entry) entry.visible = rec.isIntersecting;
      });
    },
    { rootMargin: '120px 0px' }
  );
  state.active.forEach((entry, canvas) => io.observe(canvas));

  let start = 0;
  function frame(now) {
    if (!start) start = now;
    const t = reduceMotion ? 2.2 : (now - start) / 1000;
    state.active.forEach((entry) => {
      if (entry.visible) drawPlate(entry, t);
    });
    requestAnimationFrame(frame);
  }

  if (reduceMotion) {
    // one static pass plus redraw on milestone change
    state.active.forEach((entry) => drawPlate(entry, 2.2));
    window.addEventListener('resize', () => state.active.forEach((e) => drawPlate(e, 2.2)));
  } else {
    requestAnimationFrame(frame);
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => state.active.forEach((e) => drawPlate(e, (performance.now() - start) / 1000)), 120);
    });
  }
})();

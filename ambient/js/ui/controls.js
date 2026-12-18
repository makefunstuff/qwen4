// UI wiring: the start gate, the four weather buttons, master volume, the seed
// field, and the "now playing" readout. Pure DOM — it calls back into the
// conductor and knows nothing about audio or canvases.

export function initUI(h) {
  const $ = (id) => document.getElementById(id);

  const overlay = $('overlay');
  const startBtn = $('startbtn');
  const weatherWrap = $('weatherbtns');
  const volume = $('volume');
  const seedInput = $('seedinput');
  const reroll = $('rerollbtn');
  const share = $('sharebtn');
  const nowPlaying = $('nowplaying');

  // --- start gate (browsers require a gesture before audio) ---
  startBtn.addEventListener('click', () => h.onStart());

  // --- weather buttons ---
  const buttons = {};
  for (const w of h.weathers) {
    const b = document.createElement('button');
    b.className = 'weather';
    b.type = 'button';
    b.dataset.weather = w.id;
    b.style.setProperty('--accent', w.accent);
    b.innerHTML = `<span class="wname">${w.name}</span><span class="wmood">${w.mood}</span>`;
    b.addEventListener('click', () => h.onWeather(w.id));
    weatherWrap.appendChild(b);
    buttons[w.id] = b;
  }

  function setActiveWeather(id) {
    for (const [wid, b] of Object.entries(buttons)) {
      b.classList.toggle('active', wid === id);
      b.setAttribute('aria-pressed', wid === id ? 'true' : 'false');
    }
  }

  // --- volume ---
  volume.addEventListener('input', () => h.onVolume(parseFloat(volume.value)));

  // --- seed ---
  function commitSeed() {
    const v = seedInput.value.trim();
    if (v) h.onSeed(v);
  }
  seedInput.addEventListener('change', commitSeed);
  seedInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') commitSeed(); });

  reroll.addEventListener('click', () => h.onReroll());

  share.addEventListener('click', async () => {
    const label = share.querySelector('.sharelabel') || share;
    const original = label.textContent;
    try {
      await navigator.clipboard.writeText(location.href);
      label.textContent = 'copied!';
    } catch (e) {
      label.textContent = location.href; // fallback: show it
    }
    setTimeout(() => { label.textContent = original; }, 1600);
  });

  function setSeed(seed) {
    if (seedInput.value !== seed) seedInput.value = seed;
  }

  function setNowPlaying(text) {
    nowPlaying.textContent = text;
  }

  function hideOverlay() {
    overlay.classList.add('hidden');
    document.body.classList.add('started');
  }

  // Keyboard: 1-4 switch weather, space toggles nothing (audio needs the gate).
  window.addEventListener('keydown', (e) => {
    if (e.key >= '1' && e.key <= '4') {
      const w = h.weathers[parseInt(e.key, 10) - 1];
      if (w) h.onWeather(w.id);
    }
  });

  return { setActiveWeather, setNowPlaying, setSeed, hideOverlay };
}
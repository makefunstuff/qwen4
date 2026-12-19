# Play Archive — The Long Rally

An interactive exhibit, not a page: **The Long Rally** is a single horizontal traverse through
fifty years of game mechanics, from Pong (1972) to Among Us (2018). There is no scrolling
article — you *travel* through time.

## How to move

- **Drag** anywhere (mouse or touch), **scroll** the wheel, or use **← / →** (Home / End jump to the ends).
- Click a **year tick** on the bottom rail to travel straight to a decade-stop.
- Deep links work: `?level=4` opens the fourth mechanic.
- Keys belong to a plate's game while your pointer is inside its frame; outside it, arrows
  keep travelling the exhibit.

## What you get per stop

- A **plate**: oversized Anton display type over a giant watermark of the interpolated year —
  the year counter counts between stops as you drag, and the whole palette (frame, watermark,
  rail, tags) morphs continuously with the decade in view.
- A **real retro screen on every plate** — all ten games render to their authentic
  native resolution (arcade 224×256, NES 256×240, Doom 256×160) with hand-built pixel
  sprites, a bitmap arcade font, the game's own HUD, CRT scanlines and WebAudio blips,
  then upscale nearest-neighbour inside the frame. Controls per plate:
  - **Pong** (Atari 1972) — mouse or ↑ ↓ moves your paddle; space / click serves.
  - **Space Invaders** (Taito 1978) — ← → move, space / click fire; animated fleet,
    marching tempo, UFO, destructible shelters.
  - **Pac-Man** (Namco 1980) — arrows or click-steer; maze, dots, power pellets,
    four ghost minds, lives row.
  - **Tetris** (1984) — ← → move, ↑ rotate, space hard-drop, ↓ soft; ghost piece,
    NEXT box, score / lines / level.
  - **Super Plumber Bros.** (1985) — ← → run, space jump; scrolling level with
    bricks, ? blocks, coins, pipes, goombas, flag.
  - **Doom-classic** (1993) — a real raycaster: textured walls, imps, fireballs,
    pistol + muzzle flash, status bar with the marine face.
  - **The Sims** (2000) — isometric room; click tiles to place furniture, the sim
    uses it, plumbob + need bars react.
  - **Minecraft-classic** (2009) — mine and place textured blocks, hotbar, inventory,
    day sky, achievements.
  - **Battle Royale** (2017) — parachute-drop in, loot chests for weapon tiers,
    shrinking storm, kill feed, Victory Royale.
  - **Among Us** (2018) — the Skeld-style ship; tasks, wandering crew, the red one
    hunts; click the impostor (or get voted out trying).
  The pixel games are original homages built for this exhibit (engine + sprites in
  `games.js`).

## Design notes

- Flat poster colour-blocking and one accent per era — the exhibit chrome itself has no
  neon glow; scanlines and glow live only *inside* the game screens, where they belong.
- Anton (display) + Space Grotesk (body) + system mono (labels); the games use a
  purpose-built 5×7 bitmap font.
- Reduced motion: travel snaps, autonomous animation freezes; engaged play stays responsive.
- Dependency-free: plain HTML, CSS and JavaScript, no build step.

## Run it

Open `index.html` in a modern browser, or serve this directory:

```sh
python3 -m http.server 8000
```

## Files

- `index.html` — masthead, exhibit shell, rail
- `styles.css` — poster layout, era theming, responsive + reduced-motion rules
- `games.js` — the pixel-screen engine (nearest-neighbour scaling, bitmap font, sprites,
  WebAudio) plus all ten playable plates
- `app.js` — mechanic data, travel engine, pointer input, input routing

The selection is an editorial trail rather than a definitive ranking. The mini-games are
original homages, not reproductions of the original games.
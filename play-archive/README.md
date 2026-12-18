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
- A **playable game on every plate**, not an animated sketch. The hint chip on each frame
  says which controls apply. Three are mouse-first toys:
  - **Pong** — your mouse is the left paddle, against a weak CPU.
  - **Space Invaders** — mouse steers, click fires, escalating waves.
  - **Pac-Man** — mouse steers, eat the dots, dodge the ghosts.
  The other seven use keyboard + click:
  - **Tetris** — ← → move, ↑ rotate, ↓ soft drop.
  - **Super Mario Bros.** — SPACE / ↑ jump, land on the coins.
  - **Doom** — ← → aim, SPACE / click fire.
  - **The Sims** — click to place, 1/2/3 mood, 0 erase.
  - **Minecraft** — ← → cursor, SPACE / click places blocks.
  - **Fortnite** — arrows move, SPACE shoots in the shrinking arena.
  - **Among Us** — click the crewmate who's lying.
  The mini-games are adapted from the arcade-cabinet branch (credited in `games.js`),
  re-paletted and re-typographed to match this design.

## Design notes

- Flat poster colour-blocking and one accent per era — no neon glow, no scanlines, no blinking.
- Anton (display) + Space Grotesk (body) + system mono (labels).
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
- `games.js` — ten playable mini-games (adapted from the cabinet branch)
- `app.js` — mechanic data, travel engine, pointer input, mouse-first toys, input routing

The selection is an editorial trail rather than a definitive ranking. The mini-games are
original homages, not reproductions of the original games.
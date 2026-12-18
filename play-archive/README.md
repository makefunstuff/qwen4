# Play Archive — The Long Rally

An interactive exhibit, not a page: **The Long Rally** is a single horizontal traverse through
fifty years of game mechanics, from Pong (1972) to Among Us (2018). There is no scrolling
article — you *travel* through time.

## How to move

- **Drag** anywhere (mouse or touch), **scroll** the wheel, or use **← / →** (Home / End jump to the ends).
- Click a **year tick** on the bottom rail to travel straight to a decade-stop.
- Deep links work: `?level=4` opens the fourth mechanic.

## What you get per stop

- A **plate**: oversized Anton display type over a giant watermark of the interpolated year —
  the year counter counts between stops as you drag, and the whole palette (frame, watermark,
  rail, tags) morphs continuously with the decade in view.
- A **live diagram** in a hard-shadowed frame. Three of them are playable toys:
  - **Pong** — your mouse is the left paddle, against a weak CPU.
  - **Space Invaders** — mouse steers, click fires, waves escalate.
  - **Pac-Man** — mouse steers, eat the dots, dodge the ghosts.
  The remaining seven diagrams react to your cursor (the corridor looks around, the storm
  follows you, the crew watches, and so on).

## Design notes

- Flat poster colour-blocking and one accent per era — no neon glow, no scanlines, no blinking.
- Anton (display) + Space Grotesk (body) + system mono (labels).
- Reduced motion: travel snaps, autonomous animation freezes; cursor-driven interaction stays.
- Dependency-free: one HTML file, one stylesheet, one script.

## Run it

Open `index.html` in a modern browser, or serve this directory:

```sh
python3 -m http.server 8000
```

## Files

- `index.html` — masthead, exhibit shell, rail
- `styles.css` — poster layout, era theming, responsive + reduced-motion rules
- `app.js` — mechanic data, travel engine, pointer input, scene library, playable toys

The selection is an editorial trail rather than a definitive ranking. Diagrams are original
animated sketches, not reproductions of the original games.
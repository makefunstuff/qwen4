# Play Archive

An interactive, dependency-free website about ten historical game mechanics, from Pong (1972) to Among Us (2018).

The page is styled as a retro arcade cabinet: a starfield hero with a self-playing Pong demo in "attract mode", a synthwave floor grid, pixel typography, CRT scanlines on the screens, and a whole-page palette that shifts with the decade of the mechanic you are viewing (amber 1970s, cyan/magenta 1980s, red/violet 1990s, green 2000s, orange/pink 2010s).

## Run it

Open `index.html` in a modern browser, or serve this directory locally:

```sh
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Interactions

- Select any point on the timeline or any archive card to update the spotlight.
- Filter the archive by decade or search by mechanic, game, studio, or category.
- Use **Play timeline** to advance automatically every five seconds.
- Use the previous/next buttons or the left/right arrow keys to move through the archive.
- Press the space bar to start or pause playback when a control is not focused.
- Toggle **SFX** in the header for optional square-wave blips on navigation (off by default).
- Every archive card carries a hand-drawn pixel-art icon of its mechanic.
- Sections reveal themselves on scroll; the hero diagrams and floor respect the operating system's reduced-motion preference.
- Rumour has it an old console code still works here (the footer keeps a hint).

## Files

- `index.html` — page structure and content
- `styles.css` — responsive visual design, era theming, CRT and reveal effects
- `app.js` — mechanic data, interactions, playback, canvas diagrams, era palettes, starfield, attract-mode Pong, pixel icons, sound effects, and the Konami easter egg

The selection is an editorial overview rather than a definitive ranking. Diagrams are original animated sketches, not reproductions of the original games.

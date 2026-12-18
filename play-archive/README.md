# Play Archive

An interactive, dependency-free website about ten historical game mechanics, from Pong (1972) to Among Us (2018).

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
- The canvas diagrams animate in 2D and respect the operating system's reduced-motion preference.

## Files

- `index.html` — page structure and content
- `styles.css` — responsive visual design
- `app.js` — mechanic data, interactions, playback, and canvas diagrams

The selection is an editorial overview rather than a definitive ranking. Diagrams are original animated sketches, not reproductions of the original games.

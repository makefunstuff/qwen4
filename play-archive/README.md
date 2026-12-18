# Rules of Play — The Play Archive

A field catalogue of ten game mechanics and the games that actually made
them, 1972 to now. Styled as a printed museum catalogue: paper, ink,
schematic plates, provenance tables.

## What it is

- **Ten plates**, one per mechanic: The High Score, The Power-up, The
  Jump, Scrolling the World, Saving the Game, Stealth, The First Person,
  Real-time Strategy, The Procedural & the Fatal, The Open World.
- Each plate carries a **provenance chain** (first hand, later hands —
  Space Invaders → Phoenix → Gamerscore → Wordle) and a clickable
  **evolution scrubber**: every milestone redraws its own schematic
  plate on canvas.
- A **note from the archive** per plate crossing out the popular myth
  (Doom did not invent the first person; Dune II was not the first RTS;
  Fortnite did not invent the battle royale).
- **Smaller plates**: QTEs, the Konami Code, social deduction,
  Metroidvania, regen health, achievements, the dialogue wheel, the
  battle-royale chain, gacha.

## How it works

Plain static files, no build step, no dependencies (system-available
Google Fonts with serif/mono fallbacks):

- `index.html` — the catalogue shell
- `app.js` — the plate data (dates, hands, notes) and the UI machinery
- `scenes.js` — the canvas plate drawings, one scene per milestone
- `styles.css` — the printed-catalogue styling

Dates give the original (often Japan-first) release; genuinely disputed
priorities are marked "credited". Corrections welcome.

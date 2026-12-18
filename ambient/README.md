# DRIFT // a generative ambient music box

Sound and light that never repeat exactly, made only with the Web Audio API and
a canvas — no audio files, no libraries, no build step. Open `index.html` from
any static server (GitHub Pages serves it at `../ambient/`), press **begin**, and
let it drift.

Four *weathers* you can switch between, each with its own scale, tempo, timbre
and picture. Every switch is a crossfade: the new weather fades up while the old
one fades down, in both sound and visuals, so there are never clicks or sudden
jumps. A **seed** in the URL marks a moment, so a nice one can be shared.

## The four weathers

Each is a declarative recipe (scale, root, and the character of every layer) in
`js/music/weathers.js`. The difference between them is the difference between the
recipes — nothing is hard-coded per weather beyond the data.

| weather | scale | register & timbre | texture bed | accents | picture |
| --- | --- | --- | --- | --- | --- |
| **Rain on a Tin Roof** | A minor pentatonic | high, silvery bells (sine, quick decay) | band-passed white noise = rain hiss | falling water *droplets* | slate sky, rain streaks, ripples on a roof line |
| **Harbour at Dusk** | F Lydian | mid, warm and rounded (triangle) | low-passed pink noise = slow lapping water | soft *ripples* | sunset gradient, glowing sun, shimmering water |
| **Frozen Forest** | C whole tone | very high, glassy (detuned sine, long icy rings) | swept band-pass pink noise = wind in pines | crystalline *ice* sparkles | pale mist, falling snow, pine silhouettes |
| **City at 4 a.m.** | D Dorian | low-mid, dark and a little detuned (saw through a low-pass) | low-passed brown noise = urban rumble | distant *cars* passing | night skyline, lit windows, a moon |

The scales are the quickest way to hear them apart: pentatonic (open, calm),
Lydian (warm, floating), whole tone (suspended, nowhere to resolve), Dorian
(melancholy with a raised sixth). The registers, timbres and noise beds then push
each one further.

## How a weather is made

Every weather runs four layers plus a reverb send:

- **Drone** — two or three sustained oscillators (root, fifth, octave) through a
  slow filter drift, so the bottom never sits still. The frozen forest uses an
  octave pedal instead of a fifth, because a whole-tone scale has no fifth.
- **Pad** — a slow chord that changes every 11–22 seconds. Oscillators glide to
  the next voicing with simple voice-leading (each voice takes the nearest note),
  so chords move without ever jumping.
- **Melody** — a sparse, rule-following line. It walks a "ladder" of the scale's
  notes inside its register, mostly stepwise with occasional leaps, a gentle
  contour, a cap on repeats, and rests that swell and fade over a phrase so it
  breathes instead of ticking.
- **Texture** — a looping noise bed (white / pink / brown) through a filter that
  drifts, plus one-shot accents on their own random timers.

All of it is sent to a **procedural reverb**: an impulse response generated from
decaying noise (no files), with a per-weather size and wetness — the forest is
the biggest, the rain the tightest.

## Generative design & the seed

Everything that is "random" comes from a seeded PRNG (`js/core/rng.js`), with a
separate stream per job (melody, chords, accents, timing) so the choices never
perturb each other. The seed lives in the URL (`?seed=…`); the same seed plus the
same weather replays the same decisions, which is what makes a moment shareable.
The **share** button copies the link; **↻** rolls a new moment.

## Visuals

The canvas is not an animation beside the music — it reads it. The engine exposes
an analyser (loudness + spectrum) and a queue of note events; the scene drains
the queue each frame so pictures react to what is *actually* sounding. Melody
notes spawn light where their pitch lands (a ripple, a glint, a lit window);
loudness drives glow and motion; each weather's accents have their own gesture.
Switching weather crossfades the whole scene.

## Architecture

Plain ES modules, no framework:

| file | role |
| --- | --- |
| `js/core/rng.js` | seeded PRNG + URL seed helpers |
| `js/music/theory.js` | scales, MIDI/frequency maths, diatonic voicings |
| `js/music/weathers.js` | the four weather recipes (add a fifth here) |
| `js/music/generator.js` | the generative rules: melody, chords, accents |
| `js/audio/engine.js` | AudioContext, master graph, reverb, noise, analyser, event bus |
| `js/audio/voices.js` | drone / pad / texture builders + one-shot notes & accents |
| `js/audio/weather.js` | one live weather: layers, scheduler, crossfade bus |
| `js/visual/themes.js` | the four reactive canvas scenes |
| `js/visual/scene.js` | canvas, render loop, theme crossfade, audio reads |
| `js/ui/controls.js` | start gate, weather buttons, volume, seed, readout |
| `js/main.js` | wiring + the conductor (crossfades between weathers) |

Signal path:

```
drone / pad / melody / texture -> weather bus (crossfade gain)
     |-- dry ---------------------------------------> mixBus
     |-- wet send -> convolver (per-weather IR) ----> mixBus
mixBus -> analyser (visual tap)
mixBus -> masterGain (volume) -> limiter -> destination
```

## Controls

- **begin** — the browser's click-to-unlock audio gate.
- **four weather buttons** (or keys **1–4**) — switch, with a crossfade.
- **volume** — master level.
- **seed** — type a seed, **↻** to roll one, **share** to copy the link.

## Adding a fifth weather

Append an object to `WEATHERS` in `js/music/weathers.js` (scale, root, layer
recipes, reverb, and a `visual` id), add a matching theme to `THEMES` in
`js/visual/themes.js`, and it appears in the UI automatically — the conductor,
scheduler and scene are all data-driven.
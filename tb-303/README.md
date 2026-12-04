# TB-303 // Acid Synthesizer

A Roland TB-303 modelled from scratch in the Web Audio API — no samples, no
libraries, no build step. Open `index.html` from any static server (GitHub
Pages serves it at `../tb-303/`) and press play.

## Design

A light "service manual" look: warm paper ground, ink typography, hairline
rules, one signal-vermilion accent (Braun blue for slides only), figure
captions (`FIG. 1 — OUTPUT TRACE`, …) and a chart-recorder ink trace instead
of a neon oscilloscope. The whole theme lives in `css/style.css`.

## What's modelled

The 303's character comes from three things, all present here:

1. **Resonant lowpass near self-oscillation** — per-voice `BiquadFilter` with
   `Q` driven by the RESO knob (0–20, peaks around 30 dB of resonance).
2. **Accent + contour** — each note is a one-shot voice: fast attack,
   exponential decay (no sustain). The accent button boosts amplitude and
   pushes the filter envelope higher and faster.
3. **Filter envelope** — the MOD knob scales how far the cutoff snaps up on
   attack before decaying back down. SLIDE steps glide the pitch of the
   previous voice instead of retriggering it (legato).

Signal path per voice:

```
osc (+ sub osc) -> lowpass (env) -> VCA (contour)
                      \____ all voices ____/  -> tanh drive -> compressor -> master -> analyser
```

## Architecture

Plain ES modules, no framework, ~1400 lines total:

| File | Role |
| --- | --- |
| `js/data/notes.js` | 2-octave note table (C2–B3), labels, frequencies |
| `js/data/presets.js` | pattern model (`{n, accent, slide}` × 16 steps), 4 built-in patterns, random generator |
| `js/audio/engine.js` | `SynthEngine` + `Voice`: oscillator/filter/VCA graph, envelopes, voice stealing (8 voices), glide |
| `js/audio/sequencer.js` | lookahead scheduler ("two clocks" pattern): a 25 ms `setInterval` queues notes 120 ms ahead against `AudioContext.currentTime`, so timing stays sample-accurate under main-thread load; the UI drains a queue to move the playhead |
| `js/ui/grid.js` | piano-roll grid (24 rows × 16 steps) + accent/slide rows; pointer painting, right-click accent, shift-click slide |
| `js/ui/knobs.js` | rotary knob widget: drag / wheel / double-click-reset, linear or exponential taper |
| `js/ui/visualizer.js` | chart-recorder trace (ink on paper) from the analyser node |
| `js/main.js` | wiring: transport, presets, keyboard, playhead loop |

## Controls

- **click / drag** — place (paint) notes on the roll
- **right-click** — toggle accent (red) · **shift+click** — toggle slide (cyan)
- **space** — play/stop · **a…**`'` — live notes · **z/x** — octave down/up · **shift+key** — accented live note
- Knobs: drag vertically or scroll; double-click resets.

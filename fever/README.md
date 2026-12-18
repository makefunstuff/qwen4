# Fever Diary // how a body fights a virus

A three.js explainer in fourteen days: what happens inside a person infected
with SARS-CoV-2, day by day — and what each symptom is actually telling them.
Open `index.html` from any static server (GitHub Pages serves it at `../fever/`).
three.js r187 arrives as an ES module importmap from jsDelivr; everything else
is local. No build step, no dependencies, nothing downloaded at runtime.

## The story

The page is a diary with two roads and an epilogue.

- **Days 0–1, the handshake.** Virus particles land on a sheet of respiratory
  epithelium; spike proteins turn in ACE2 receptors; cells fold them in and
  begin building virus. Nothing is felt yet.
- **Days 1–3, the alarm.** Infected cells sound interferons, neighbours flush
  on alert, macrophages and neutrophils arrive. Scratchy throat, low fever,
  tiredness — each explained as a *decision by the body*, not an attack.
- **Days 3–6, the countersurge.** A dendritic courier reports to the lymph
  nodes; T cells expand into squads; CD8 cells kill infected cells; B cells
  start tagging free virus with antibodies. Symptoms are loudest here — and
  the diary is careful to say why: the peak tracks the *response*, not the
  virus.
- **Then it branches.** The ending switch sends the story down one of two
  roads:
  - **recovers** — the tide turns, antibodies clear the last particles, the
    airway repairs, and a garrison of memory cells stays on watch;
  - **worsens** — around day five the response stops targeting and starts
    flooding: the cytokine storm. The damage is now the body's own; air sacs
    fill, oxygen falls (the SpO₂ chip goes red), and the critical phase begins
    — with supportive care what bends the curve back down.
- **The epilogue.** After a recovery, *run it again — with memory*: the same
  dose meets a body that remembers, and is cleared in three days, nearly
  symptomless. That is what recovery actually buys.

A chart beneath the stage draws viral load, immune response and inflammation
against the day (plus blood oxygen on the worsening road), faint for the
whole story and bright up to the present — the same functions the simulation
reads, so scene and graph can never disagree.

## What the symptoms mean

The sidebar is the explainer's heart: every phase lists the feelings it
produces and what each one is *for* — fever as a deliberately raised
thermostat, cough as dust-clearing, loss of smell as a map of where the virus
is, aches as cytokines, breathlessness as the emergency sign. Beneath it, an
“Underneath” list names the mechanism in one line per beat.

## The stage

One renderer over a jittered hex sheet of instanced cells with gold ACE2
stalks. Viruses and antibodies are instanced meshes built from primitives
(wrinkled icosahedral cores with fibonacci-lattice spike trimers; Y-shaped
antibodies from three cylinders); immune cells are small groups — amoebic
macrophages, granular neutrophils, round T cells with nuclei, gold plasma
cells with a rough-ER torus, branchy dendritic cells. Infection spreads as an
alarm: neighbours flush amber, infected cells bloom violet and bud particles,
CD8 kills come apart into tetrahedral debris, and on the worsening road the
fog reddens, a storm light pulses, and damaged cells go brown for good.

Controls: drag to orbit, scroll to approach, **Play/Pause** (space), a day
scrubber (← → step half a day), **0.5× / 1× / 2×** speed, chapter jumps, the
**recovers / worsens** ending switch, and **R** to restart. Floating tags pin
themselves to whatever the current phase is about — the spike in the lock,
the engaged T cell, the storm. Deep links work: `?day=8&branch=worsen` lands
mid-story, paused. `prefers-reduced-motion` starts the diary still and stops
the camera drift; rendering pauses when the tab is hidden; without WebGL the
whole written diary remains readable.

## Files

    index.html        the diary: stage, transport, chart, sidebar
    css/style.css     the interior of a body — warm dark, glowing signals
    js/data.js        the story: curves, phases, symptoms, endings (pure functions)
    js/tissue.js      the epithelium: hex cells, ACE2 receptors, cell states
    js/actors.js      viruses, antibodies, immune cells, signals, debris
    js/sim.js         agents, infection spread, storm dynamics, reseed()
    js/scene.js       renderer, camera, lights, the storm light
    js/chart.js       the two-dimensional half of the story
    js/main.js        playback, panels, annotations, deep links

## Honesty notes

The curves are a simplification for explanation, not a model of any
individual — real courses vary, and the diary says so in its colophon. The
shape it draws — alarm, countersurge, turning — is the shape of most viral
infections; influenza tells a very similar tale.
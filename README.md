# qwen4

A playground for vibing small programs with Multica agents running on a local
model — an experiment in how well local models handle autonomous coding work.
Every program here is self-contained: no build step, no dependencies.

## Programs

### Snake

A single-file HTML5 canvas snake game — keyboard and touch controls, speed
increases every 4 food eaten, best score kept in `localStorage`. Built
end-to-end by a local model via Multica.

Play it live: <https://makefunstuff.github.io/qwen4/>

| Input | Action |
| --- | --- |
| Arrow keys / WASD | Steer |
| Space | Pause / resume |
| R | Restart |
| Swipe | Steer (touch devices) |

Eat the food, don't hit the walls or yourself.

## Running locally

Open any `index.html` in a browser — no server or build required.

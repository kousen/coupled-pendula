# Coupled pendula with Blood ui.web

This branch experiments with [issue #7](https://github.com/kousen/coupled-pendula/issues/7).
The [production page](https://kousen.github.io/coupled-pendula/) and its build stay in `web/`.
Nothing in this directory is part of the Pages artifact.

## Run locally

Use the project's Blood 0.0.29 and wasm-ld, plus Python 3.9+, curl, tar and Node 22.18+
for the replay tests. From the repository root, run

```sh
python3 ui-lab/build.py
node ui-lab/test.mjs --dense
python3 -m http.server 8017 --bind 127.0.0.1 --directory ui-lab/site
```

Open [the local lab](http://127.0.0.1:8017/). The first build downloads the tagged
Blood source archive (about 56 MiB) and verifies its SHA-256. Subsequent builds
reuse the archive in `.cache/`. The build extracts selected libraries into a temporary
workspace and writes a self-contained, untracked `site/`. Serve that directory only.
The generated site includes Anomaly's MIT license for the bundled host.

## What Blood does

[view.blood.in](view.blood.in) defines the model, event handling, responsive layout,
eight sliders, five presets, playback, readings, rods, twin and both plots. The build
prepends the physics from the root `lib.blood` up to its standalone exports and
uses the pinned [preview adapter](https://github.com/anomalyco/blood/tree/v0.0.29/tools/ui-preview)
to bind the model to a `ui.web.Surface`. The adapter advances the simulation from the
host clock, respects reduced motion, and schedules the later growth estimate even
while paused. The browser runs Blood's JavaScript host for input, scheduling,
accessibility controls and rendering. The surrounding HTML provides the legend,
instructions and links. There is no project-specific JavaScript simulation loop.

## Results and tradeoffs

- On the development Mac, the UI and physics module measured 1,045,233 bytes
  (about 392 KB gzipped), compared with 22,083 bytes (about 7.7 KB gzipped) for
  the standalone physics module. This compares Wasm alone. The UI also needs
  the host modules and shader.
- Each canvas has a 256-stroke budget. The distance plot keeps at most 220
  samples and halves the sample density when full. It preserves the start of
  the run but can lose short peaks. The section uses a separate stack layer
  with one rounded `paint_rect` per point. Direct triangles reached the frame
  buffer in 0.0.29 but did not appear in the browser's Canvas 2D renderer.
- The replay drives the real Wasm input and rendering interface. It checks
  presets, both growth messages, playback, restart, slider changes, a narrow
  layout and more than 256 section marks. The optional `--dense` pass advances
  6,350 frames and checks the 30,000-point cap and output shape count. Its
  timings exclude browser painting and GPU compositing.
- This version uses a linear speed control from 1 to 200, compact plot ranges,
  no motion trails and a dark theme. Growth computation still runs synchronously.
  The host exposes named controls as HTML buttons, including the sliders.
  Native range semantics and screen-reader access to canvas readings remain
  reasons to prefer the original page. Test real touch devices and WebGPU
  before treating this as a replacement.

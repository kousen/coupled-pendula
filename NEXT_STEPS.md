# Next steps

Notes from a review on 1 January 2027, against commit `5708ebe`. None of this is
done yet. Each section says what to change and why, so it can be picked up one item at
a time.

## What was checked

The committed `web/pendula.wasm` was loaded in Node with no imports and run against
all five presets.

| Preset | Growth rate (span 400) | Energy drift after 100,000 steps | Page label |
|---|---|---|---|
| Beats | 0.0065 | −2.8 × 10⁻¹⁰ | regular |
| Regular | 0.0108 | −3.7 × 10⁻⁹ | regular |
| Chaos | 0.2193 | −1.7 × 10⁻⁸ | chaotic |
| Limit cycle | −0.1005 | not applicable (driven) | converging |
| Strange attractor | 0.1046 | not applicable (driven) | chaotic |

Every preset lands on the side of the 0.03 and −0.01 cut-offs that its name promises.
100,000 steps of both trajectories took about 30 ms. The module is 16,892 bytes and
imports nothing.

## 1. Read the Blood source

`lib.blood` was written by a model and has not yet been read by a person. It is 319
lines. The parts most worth a careful read are `deriv` (the equations of motion),
`energy`, `section_point` and `growth_rate`, since the tests can only confirm what
they were written to confirm.

## 2. More property tests

Of the 33 tests, one takes random input: "energy is conserved for any release angles,
spring and length ratio". The others check fixed cases against known answers. Three
more properties suit random inputs:

- **Time reversal.** With `zeta` and `drive` both zero, run forward n steps, negate
  both angular velocities, run n more steps, and negate them again. The result should
  be the starting state, to within the integrator's error.
- **Swap symmetry.** With `lambda` equal to 1 and no drive, exchanging the two pendula
  in the starting state and running should give the exchanged result of running the
  original.
- **Section buffer bound.** For any parameters, step count and buffer length,
  `advance` returns a count no larger than half the buffer length and writes nothing
  past twice that count.

## 3. Keep the Blood pin and add a report-only job for the latest release

The deploy workflow and the README pin Blood 0.0.29. Keep that. Blood went from
0.0.19 to 0.0.29 in the nine days after its public release, so an unpinned deploy
could fail on a push that has nothing to do with Blood.

Add a second workflow that runs on a schedule, installs the newest Blood release, runs
`blood test` and `./build.sh`, and only reports the result. It must not deploy. That
gives early warning of a breaking change, and a record of how often one arrives.
When it fails, upgrade the pin on purpose: change the version in `pages.yml` and
`README.md` together, fix what broke, and commit the rebuilt module.

The installer's flags for "newest release" need checking against Blood's install
script before this is written.

## 4. Stricter pins in the workflow (optional)

Both of these are low priority for a demo.

- The Blood installer is fetched from the `v0.0.29` tag and piped to `sh`. A tag can
  be moved. Fetching the script by commit SHA would fix the contents.
- The GitHub Actions are pinned to major versions (`@v7`, `@v6`, `@v5`). Pinning to
  commit SHAs does the same for them.

The job's permissions are already the minimum that Pages needs.

## 5. Growth rate of the Regular preset

Regular reads 0.0108 over 400 time units. That is under the 0.03 cut-off but well
above zero for motion whose section is a closed curve. It is probably the transient:
separation in regular motion grows roughly linearly, so the estimate should fall
toward zero as the span grows. Check it at spans of 400, 1,600 and 6,400. If it does
fall, say so in the README's note on the growth rate. If it does not, look at the
preset again.

Related, and already listed under Limitations in the README: `growth_rate` pulls the
twin back after every round, and the page's twin is never pulled back. The plot and
the readout therefore measure slightly different things.

## 6. Experiment: port the page to Blood's UI library

The page is hand-written HTML and canvas. Blood ships two UI libraries, and either
could replace it. Do this on a branch and keep the current page as the deployed one.

- **`ui.web`** runs in the browser and is the direct replacement for `web/index.html`.
  It is the newest part of Blood and the most likely to change.
- **`ui`** draws native windows on the GPU. On macOS it needs Xcode Command Line Tools
  16.3 or newer. On Linux it needs Clang 19 or newer, a Vulkan driver, wgpu-native v29
  and several development packages, which would make the workflow much heavier.

Known limits to plan around, from the `ui` README at the time of writing:

- `v.canvas` draws at most 256 strokes and 128 triangles. The section plot holds up to
  30,000 points, so it cannot be drawn point by point with that primitive.
- On the desktop only the left mouse button reaches the app.

What the experiment would show: the physics module was a favourable case for Blood, a
small numeric kernel with no input or output. A UI port tests the less finished
libraries. Expect the module to grow well past 16 KB.

## 7. Editor support

- Anomaly's own extension is in the `editors/` folder of `anomalyco/blood`. It gives
  syntax highlighting and language configuration for VS Code, and has to be packaged
  and installed by hand. It does not yet connect to the language server.
- The compiler includes a language server, `blood lsp`. Several community extensions
  on the VS Code Marketplace connect to it for errors as you type, hover and go to
  definition. They are days old and from individual publishers.

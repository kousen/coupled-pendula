# Coupled pendula

An interactive demo of two pendula joined by a spring, with optional damping and a
sinusoidal drive. It shows beats, regular and chaotic motion, a limit cycle and a
strange attractor.

**Live demo:** https://kousen.github.io/coupled-pendula/

The physics is written in [Blood](https://github.com/anomalyco/blood) and compiled to
a WebAssembly module of about 17 KB. The page draws and handles the controls. The
integration, the energy, the twin separation, the growth rate, the section points and
the preset values all come from the Blood code.

## What you see

Each preset button loads a set of parameters and release angles. Moving any slider
except Speed restarts the run from the release angles.

| Preset | κ | ζ | A | Ω | Release θ₁, θ₂ | What it shows |
|---|---|---|---|---|---|---|
| Beats | 0.05 | 0 | 0 | – | 35°, 0° | A weak spring: the swing passes slowly from one pendulum to the other and back. |
| Regular | 0.3 | 0 | 0 | – | 90°, 0° | A large swing that is still regular: section points fall on a closed curve. |
| Chaos | 0.3 | 0 | 0 | – | 170°, −120° | Released near the top: the twin separates exponentially and section points fill an area. |
| Limit cycle | 0.2 | 0.1 | 0.6 | 1.2 | 6°, 0° | Damped and driven: the motion settles on one closed orbit and the section collapses to a point. |
| Strange attractor | 0.1 | 0.25 | 1.35 | 0.667 | 6°, 0° | A stronger, slower drive: the motion never repeats and the section traces a folded shape. |

All presets use λ = 1. The page opens on Chaos.

**The twin.** Next to the two pendula the page integrates a second copy of the system
perturbed by a total distance of 10⁻⁸ rad (`0.8×10⁻⁸` on θ₁ and `0.6×10⁻⁸` on θ₂).
It is drawn in grey. Watch how this tiny change grows or shrinks, then compare the
section plot.

**Separation from the twin** (left plot). Distance between the system and its twin in
(θ₁, θ₁′, θ₂, θ₂′), on a log scale against time. A straight rising segment indicates exponential
separation. This can occur near an unstable equilibrium too. Try κ = ζ = A = 0
with release angles 180° and 0°. The first pendulum starts balanced upside down.
A small perturbation grows rapidly even though the pendula are independent.
Once the twin is far away, the slope no longer measures local growth. The distance
ignores whole turns that both pendula have made together, because shifting both angles
by 360° gives the same physical state. So the curve levels off near the size of the
motion and does not keep climbing as the twins wind different numbers of turns.

**Section** (right plot). A way to see a long run as a set of dots.

- No drive (Poincaré section): one dot, at (θ₂ − θ₁, θ₂′), each time pendulum 1 passes
  straight down while moving in the positive direction. Keeping θ₂ − θ₁ unwrapped
  preserves distinct torsional-spring winding states while staying invariant under
  simultaneous 2π shifts of both pendula. The x-axis stays at [−180°, 180°] when all
  points fit and expands symmetrically when relative angles exceed ±180°. A closed
  curve suggests regular motion. A cloud of points can indicate chaos.
- With a drive (strobe section): a 2D projection, at (θ₁ mod 360°, θ₁′), once per drive
  period, after the first 20 periods are skipped. One repeating dot suggests a limit
  cycle, several repeating dots a longer cycle, and a folded cloud a possible strange
  attractor.

**Readouts.** `t` is model time. `energy` is the total mechanical energy. `drift` is
the change in energy since the release; it appears only with no damping and no drive,
where the energy should be constant, so it shows the integrator's error. `growth rate`
estimates the finite-time growth of a small perturbation over 400 time units. For damped
driven runs it first integrates and renormalizes through a warmup transient of up to 20
drive periods (capped at 200 time units), which removes short chaotic transients. The
estimate always starts from the release, however far the animation has run. A separate twin starts displaced by `0.8×10⁻⁸` in θ₁ and `0.6×10⁻⁸` in θ₂
(total distance 10⁻⁸ rad). About once per time unit the estimator records the natural log
of the distance ratio and restores the original distance along the current separation
direction. It divides the sum by elapsed time. Longer intervals can let damping erase
the difference in floating-point arithmetic. If the difference vanishes, the page reports
“unavailable”.

The page labels rates above 0.03 “exponential divergence”, below −0.01
“converging”, and the rest “weak or negligible divergence”. These thresholds
describe a finite run. The initial perturbation still samples a single direction in
phase space, so a finite run can miss the fastest-growing direction early on.

A chaotic transient can outlast the warmup. With κ = 0.2, ζ = 0.1, A = 1.2, Ω = 0.667 and
release 6°, 0°, the first window gives +0.068, yet the strobe section settles to one
repeating point after about 725 time units. The page therefore repeats the estimate over
a second 400-unit window that starts 6,000 units later. When the two windows fall in
different bands and differ by more than 0.03, the readout shows both, as in
“+0.068 at first, −0.005 later: still settling”.

Transient lifetimes have a long tail, so this check is not complete. In a grid of 120
damped driven settings within the slider ranges, the first window disagreed with the
rate measured after 40,000 time units in 15. The second window flags 11 of those and
none of the other 105. The remaining 4 have transients longer than 6,400 time units and
still read as “exponential divergence”.

### Why does Regular have a positive growth rate?

For approximately linear separation, the estimated rate behaves like ln(Ct)/t,
which tends to zero. Running the compiled module for longer spans gives:

| Model time | Beats | Regular |
|---:|---:|---:|
| 400 | 0.006063 | 0.010346 |
| 1,600 | 0.002360 | 0.003422 |
| 6,400 | 0.000813 | 0.001079 |

Both estimates fall toward zero. Compare this trend with the closed curve in
the Regular section before interpreting a small positive value as chaos.

## Model

```
θ₁″ = −sin θ₁ − 2ζ θ₁′ + κ(θ₂ − θ₁) + A cos Ωt
θ₂″ = −sin θ₂ / λ − 2ζ θ₂′ − κ(θ₂ − θ₁) / λ²

E = ½ θ₁′² + ½ λ² θ₂′² + (1 − cos θ₁) + λ(1 − cos θ₂) + ½ κ(θ₂ − θ₁)²
```

Angles are measured from hanging straight down. The masses are equal. Time is in
units of √(l₁/g) and energy in units of m g l₁.

| Parameter | In the code | Slider range | Meaning |
|---|---|---|---|
| κ | `kappa` | 0 to 2 | coupling strength: torsional spring stiffness k / (m g l₁) |
| λ | `lambda` | 0.5 to 2 | length ratio l₂/l₁ |
| ζ | `zeta` | 0 to 0.5 | linear velocity decay rate: a −2ζθ′ term on each pendulum (equals damping ratio when λ = 1; pendulum 2 has effective damping ratio ζ√λ) |
| A | `drive` | 0 to 2 | drive torque amplitude on pendulum 1 |
| Ω | `omega` | 0.1 to 3 | drive angular frequency |

The spring is torsional: its torque depends only on θ₂ − θ₁. That keeps the model
valid when a pendulum goes over the top.

The integrator is fixed-step fourth-order Runge–Kutta with step 0.01. When there is a
drive the step is shortened slightly so that a whole number of steps fits one drive
period, and the strobe section samples exactly once per period.

## How the page uses the module

`web/index.html` fetches `web/pendula.wasm` and uses `web/engine.mjs` to call seven exported functions. The
module imports nothing. Arrays are `f64` buffers in the module's memory, which the page
allocates once with the exported `blood_alloc(bytes, align)`. Each array is passed as
two arguments, a pointer and a length.

| Array | Length | Contents |
|---|---|---|
| `state`, `twin` | 5 | t, θ₁, θ₁′, θ₂, θ₂′ (radians) |
| `params` | 5 | κ, λ, ζ, A, Ω |
| preset `out` | 7 | κ, λ, ζ, A, Ω, release θ₁, release θ₂ (degrees) |
| section `out` | 2 per point | x, y, x, y, … |

| Export | Arguments | Result |
|---|---|---|
| `pendula_preset` | index, preset `out` | 1 and fills `out`, or 0 if there is no such preset |
| `pendula_start` | `state`, `twin`, θ₁, θ₂ in degrees | sets `state` to rest at those angles and `twin` 10⁻⁸ rad away (`0.8×10⁻⁸` on θ₁, `0.6×10⁻⁸` on θ₂) |
| `pendula_step_size` | `params` | the step size for those parameters |
| `pendula_advance` | `state`, `twin`, `params`, n, section `out` | advances both by n steps in place; returns the number of section points written. More than 1,000,000 steps in one call is refused: nothing moves and the result is 0 |
| `pendula_separation` | `state`, `twin` | distance between them, ignoring whole turns made by both pendula together |
| `pendula_energy` | `state`, `params` | total energy |
| `pendula_growth` | `state`, `params`, span | growth rate over `span` time units; does not change `state` |
| `pendula_growth_after` | `state`, `params`, skip, span | the same, after integrating `skip` more time units first |

A slice that is too short makes the module trap, and so does passing the same buffer
as both `state` and `twin`. Both growth exports return NaN for parameters or spans that
are not finite, and when skip + span exceeds 100,000 time units, so a single call cannot
block the page for long.

## Layout

- `lib.blood`: the model, the integrator, the diagnostics (section points, twin
  separation, growth rate), the preset numbers and the entry points the page calls.
- `lib_tests.blood`: the tests.
- `package.blood`: the package manifest. It lists the exported symbols.
- `web/index.html`: the page. It draws and handles the controls; it does no integration.
- `web/engine.mjs` and `test-wasm.mjs` share the browser interface with the Node.js integration tests.
- `web/pendula.wasm`: the built module, committed so the page can be served locally
  without a build. The deploy workflow rebuilds it from source.
- `build.sh`: rebuilds the module.
- `.github/workflows/pages.yml`: on every push to `main`, runs the tests, rebuilds the
  module and deploys `web/` to GitHub Pages.

## Working on it

You need:

- **Blood 0.0.29.** Blood is pre-alpha and makes no compatibility promises between
  versions, so this repo is pinned to 0.0.29, here and in the workflow. The workflow
  installs it with:

  ```sh
  curl -fsSL https://raw.githubusercontent.com/anomalyco/blood/v0.0.29/tools/install/install.sh | sh -s -- --version 0.0.29
  export PATH="$HOME/.blood/bin:$PATH"
  ```

- **`wasm-ld`**, only for `./build.sh`. With Homebrew: `brew install lld`. On Ubuntu:
  `apt-get install lld`. If it is installed under another name, set `BLOOD_WASM_LD` to
  its path.

Then, from the repository root:

```sh
blood test     # periods, energy, damping, drive, integrator order, sections, presets
blood check    # type-check without running anything
./build.sh     # rebuilds web/pendula.wasm
node test-wasm.mjs  # compiled module checks, Node.js 20+ with no dependencies
python3 -m http.server --directory web    # then open http://localhost:8000
```

The page has to be served over HTTP, because it fetches the module. Opening
`index.html` directly as a file usually fails. You can serve and change the page without
installing Blood, since the built module is committed.

The separate [compatibility workflow](.github/workflows/compatibility.yml) runs weekly or manually against the latest Blood release. It checks the package, runs both test suites and builds the module without deploying. The Pages workflow stays pinned.

## Limitations

- The animation draws the coupling as a straight dashed link between the rods, but the
  model's spring is torsional. The two agree only for small angles.
- The section plot stops adding points at 30,000.
- The twin is never pulled back on the page. Once it has fully separated, the left plot
  has nothing more to say; both plots clip to their axes and auto-expand their vertical
  range (down to 10⁻¹⁶ on the separation plot).
- The growth rate is a finite-time estimate; for damped driven runs it skips a warmup
  of up to 20 drive periods (capped at 200 time units), while undriven runs start from
  release. The readout uses fixed thresholds. A second window 6,000 units later flags
  a transient that outlasts the warmup, but not one longer than about 6,400 time units.
- The driven strobe section is a 2D projection of a 4D map onto (θ₁ mod 360°, θ₁′), so
  distinct winding states of θ₁ and θ₂ are projected together.
- The step size is fixed. With no damping or drive, the `drift` readout shows how well
  energy is conserved.

## License

MIT. See [LICENSE](LICENSE).

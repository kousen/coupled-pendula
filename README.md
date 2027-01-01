# Coupled pendula

An interactive demo of two pendula joined by a spring, with optional damping and a
sinusoidal drive. It shows beats, regular and chaotic motion, a limit cycle and a
strange attractor.

**Live demo:** https://kousen.github.io/coupled-pendula/

The physics is written in [Blood](https://github.com/anomalyco/blood) and compiled to
a WebAssembly module of about 22 KB. The page draws and handles the controls. The
integration, the energy, the twin separation, the growth rate, the section points and
the preset values all come from the Blood code.

**Try the alternate interface.** The
[`experiment/blood-ui-web` branch](https://github.com/kousen/coupled-pendula/tree/experiment/blood-ui-web/ui-lab#run-locally)
uses Blood’s `ui.web` library to draw the pendula, controls and plots in a more
compact layout. It runs the same physics and includes the five presets it was built with. Follow
the linked instructions to build it locally. The live demo keeps the original
interface for its smaller download, more detailed plots and native browser controls.

## What you see

Each preset button loads a set of parameters and release angles. Moving any slider
except Speed restarts the run from the release angles.

| Preset | κ | ζ | A | Ω | Release θ₁, θ₂ | What it shows |
|---|---|---|---|---|---|---|
| Beats | 0.05 | 0 | 0 | – | 35°, 0° | A weak spring: the swing passes slowly from one pendulum to the other and back. |
| Trapped beat | 0.05 | 0 | 0 | – | 90°, 0° | The same weak spring with a larger swing: the beat fails and most of the motion stays in pendulum 1. |
| Regular | 0.3 | 0 | 0 | – | 90°, 0° | A large swing that is still regular: section points fall on a closed curve. |
| Chaos | 0.3 | 0 | 0 | – | 170°, −120° | Released near the top: the twin separates exponentially and section points fill an area. |
| Limit cycle | 0.2 | 0.1 | 0.6 | 1.2 | 6°, 0° | Damped and driven: the motion settles on one closed orbit and the section collapses to a point. |
| Strange attractor | 0.1 | 0.25 | 1.35 | 0.667 | 6°, 0° | A stronger, slower drive: the motion never repeats and the section traces a folded shape. |

All presets use λ = 1. The page opens on Chaos.

### Nonlinear beating

Beats and Trapped beat use the same spring and differ only in the release angle. A
pendulum's frequency falls as its swing grows. Once pendulum 1 is detuned from the
resting pendulum 2 by more than the weak coupling can bridge, the two are no longer in
resonance and the energy cannot cross. The table gives the largest share of the
starting energy that pendulum 2 ever holds over 1,500 time units, with pendulum 2
released at 0°.

| Release θ₁ | κ = 0.05 | κ = 0.02 |
|---|---|---|
| 35° | all | all |
| 50° | all | 27% |
| 70° | all | 6% |
| 80° | 32% | 4% |
| 90° | 19% | 3% |
| 130° | 6% | 1% |

The threshold is sharp and moves to smaller angles as the coupling weakens. To see it
on the page, pick Beats and raise release angle 1 past about 75°.

**The twin.** Next to the two pendula the page integrates a second copy of the system
perturbed by a total distance of 10⁻⁸ rad (`0.8×10⁻⁸` on θ₁ and `0.6×10⁻⁸` on θ₂).
It is drawn in grey. Watch how this tiny change grows or shrinks, then compare the
section plot.

**Separation from the twin** (left plot). Distance between the system and its twin in
(θ₁, θ₁′, θ₂, θ₂′), on a log scale against time. A straight rising segment indicates exponential
separation. This can occur near an unstable equilibrium too. Try κ = ζ = A = 0
with release angles 180° and 0°. The first pendulum starts balanced upside down.
A small perturbation grows rapidly even though the pendula are independent.
Once the twin is far away, the slope no longer measures local growth.

With a spring, the plot measures distance to the nearest equivalent state obtained
by shifting both angles together by whole turns. A turn by just one pendulum changes
the spring twist, so relative winding still counts. With κ = 0, each angle wraps
independently. These rules remove equivalent turns from the distance without
guaranteeing that the distance will level off.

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
drive periods (capped at 200 time units), which can reduce the effect of short transients. The
estimate always starts from the release, however far the animation has run. A separate twin starts displaced by `0.8×10⁻⁸` in θ₁ and `0.6×10⁻⁸` in θ₂
(total distance 10⁻⁸ rad). The estimator uses the raw, unwrapped displacement for both measurement and
rescaling. About once per time unit it records the natural log
of the distance ratio and restores the original distance along the current separation
direction. It divides the sum by elapsed time. Longer intervals can let damping erase
the difference in floating-point arithmetic. If the first estimate fails, the page reports “unavailable”. If only
the later estimate fails, the first estimate stays visible.

The page labels rates above 0.03 “exponential divergence”, below −0.01
“converging”, and the rest “weak or negligible divergence”. These thresholds
describe a finite run. The initial perturbation still samples a single direction in
phase space, so a finite run can miss the fastest-growing direction early on.

### Comparing the two windows

The second 400-unit window starts 6,000 time units after the first. Both start
times include the same initial warmup. The page shows both rates when they fall
in different bands **and** differ by more than 0.03.

- **Damped and driven.** Try κ = 0.2, ζ = 0.1, A = 1.2, Ω = 0.667, λ = 1 and
  release angles 6°, 0°. The readout shows “+0.068 at first, −0.005 later ·
  possible transient”. The strobe points gradually approach a single point.
  The distance between consecutive samples is about 0.012 at t = 725 and
  0.0008 at t = 1,130. A settling time depends on the tolerance you choose.
- **Other runs.** Try κ = 0.3, ζ = A = 0, λ = 1 and release angles 176°, 0°.
  The readout shows “+0.085 at first, +0.004 later · growth varies over time”.
  The system conserves energy. A third window after 40,000 units gives +0.079.

### Reproduce the 120-setting comparison

Run `node growth-grid.mjs > growth-grid.csv` from the project root. This optional
experiment writes one row per setting and prints a summary to standard error.
It uses every combination of the following values with λ = 1 and release angles
6°, 0°.

| Parameter | Values |
|---|---|
| A | 0.8, 1.1, 1.4, 1.7, 2.0 |
| Ω | 0.5, 0.667, 0.9, 1.2 |
| ζ | 0.05, 0.1, 0.25 |
| κ | 0.1, 0.3 |

The script compares the first window with windows starting 6,000 and 40,000
units later, applying the same band and difference thresholds to both comparisons.
For the committed module, the first and 40,000-unit estimates disagree in 15
settings. The 6,000-unit check flags 11 of those, misses four and flags none
of the other 105. The reference is itself a finite window. These counts describe
this grid and do not establish the eventual behavior of any trajectory.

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

`web/index.html` fetches `web/pendula.wasm` and uses `web/engine.mjs` to call eight
of the nine physics exports. The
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
| `pendula_visual_separation` | `state`, `twin`, `params` | distance used by the page, wrapping angles independently when κ = 0 and together otherwise |
| `pendula_energy` | `state`, `params` | total energy |
| `pendula_growth` | `state`, `params`, span | growth rate over `span` time units; does not change `state` |
| `pendula_growth_after` | `state`, `params`, skip, span | the same, after integrating `skip` more time units first |

An out-of-bounds slice access traps, as do overlapping mutable state and
twin buffers. The JavaScript wrapper checks the entire request before chunking
it. `advance(n)` throws `RangeError` unless n is an integer from 0 to 1,000,000.
The raw export retains its zero return for oversized requests. Zero can also
mean a successful advance with no section points.

The JavaScript growth methods use the release saved by `start` and the current
parameters. The raw exports use the supplied state. Both exports return NaN
for nonfinite parameters, nonpositive λ, invalid step size, nonfinite skip or
span, negative skip, nonpositive span or skip + span above 100,000 time units.
They also reject a combined warmup, skip and measurement exceeding 11,000,000
integration steps per trajectory. This bounds the work even at very high drive
frequencies. Calls are synchronous and can still delay the browser.

## Layout

- `lib.blood`: the model, the integrator, the diagnostics (section points, twin
  separation, growth rate), the preset numbers and the entry points the page calls.
- `lib_tests.blood`: the tests.
- `package.blood`: the package manifest. It lists the exported symbols.
- `web/index.html`: the page. It draws and handles the controls; it does no integration.
- `web/engine.mjs` and `test-wasm.mjs` share the browser interface with the Node.js integration tests.
- `web/growth.mjs` defines the window lengths and comparison rules shared by the page and `growth-grid.mjs`.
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
  curl -fsSL https://raw.githubusercontent.com/anomalyco/blood/e81cbcb1b714fe58b5f7105029795fb684385674/tools/install/install.sh | sh -s -- --version 0.0.29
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

### Running the tests with Blood 0.0.29

Use `blood test` or `blood test --engine native` for the full suite. Both pass
all 49 tests at v0.1.0. Forcing `blood test --engine vm` passes 37 and exits
with a nonzero status because the VM stops 12 long integrations before it can
evaluate their assertions. Blood reports these as `refused` with
`step_budget_exceeded`.

<details>
<summary>12 tests that exceed the VM step budget at v0.1.0</summary>

- `a later window exposes a chaotic transient that outlasts the warmup`
- `beats preset barely separates`
- `chaos preset separates exponentially`
- `damped driven limit cycle with chaotic transient reports negative growth`
- `entry points agree with the library functions`
- `growth_after with no skip is growth_rate`
- `later windows agree with the first for the presets`
- `limit cycle preset pulls the twin back in`
- `preset growth categories survive halving the integration step`
- `regular preset barely separates`
- `slow drive and strong damping retain the small swing decay rate`
- `strange attractor preset separates exponentially`

</details>

## Limitations

- The animation draws the coupling as a straight dashed link between the rods, but the
  model's spring is torsional. The two agree only for small angles.
- The section plot stops adding points at 30,000.
- The twin is never pulled back on the page. Once it has fully separated, the left plot
  has nothing more to say; both plots clip to their axes and auto-expand their vertical
  range (down to 10⁻¹⁶ on the separation plot).
- The growth rate is a finite-time estimate; for damped driven runs it skips a warmup
  of up to 20 drive periods (capped at 200 time units), while undriven runs start from
  release. The readout uses fixed thresholds. Two windows can miss a
  long transient or disagree even when there is no dissipative settling.
- The driven strobe section is a 2D projection of a 4D map onto (θ₁ mod 360°, θ₁′), so
  distinct winding states of θ₁ and θ₂ are projected together.
- The step size is fixed. With no damping or drive, the `drift` readout shows how well
  energy is conserved.

## License

MIT. See [LICENSE](LICENSE).

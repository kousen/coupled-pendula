# Coupled pendula

An interactive demo of two pendula joined by a spring, with optional damping and a
sinusoidal drive. It shows beats, regular and chaotic motion, a limit cycle and a
strange attractor.

**Live demo:** https://kousen.github.io/coupled-pendula/

The physics is written in [Blood](https://github.com/anomalyco/blood) and compiled to
a WebAssembly module of about 16 KB. The page draws and handles the controls. The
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
whose pendulum 1 starts 10⁻⁸ rad away. It is drawn in grey. How fast the twin leaves
the original is the test for chaos.

**Separation from the twin** (left plot). Distance between the system and its twin in
(θ₁, θ₁′, θ₂, θ₂′), on a log scale against time. A straight rising line is exponential
growth, which is chaos. A flat or slowly rising line is regular motion. A falling line
means the two copies are converging on the same orbit.

**Section** (right plot). A way to see a long run as a set of dots.

- No drive (Poincaré section): one dot, at (θ₂, θ₂′), each time pendulum 1 passes
  straight down while moving in the positive direction. Dots on a closed curve mean
  regular motion. Dots scattered over an area mean chaos.
- With a drive (strobe section): one dot, at (θ₁, θ₁′), once per drive period, after
  the first 20 periods are skipped. One dot is a limit cycle, a few dots are a longer
  cycle, and a folded, dusty shape is a strange attractor.

**Readouts.** `t` is model time. `energy` is the total mechanical energy. `drift` is
the change in energy since the release; it appears only with no damping and no drive,
where the energy should be constant, so it shows the integrator's error. `growth rate`
is an estimate of the largest Lyapunov exponent over the first 400 time units after
the release. The page labels it chaotic above 0.03, converging below −0.01 and regular
in between.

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
| ζ | `zeta` | 0 to 0.5 | damping ratio: a −2ζθ′ term on each pendulum |
| A | `drive` | 0 to 2 | drive torque amplitude on pendulum 1 |
| Ω | `omega` | 0.1 to 3 | drive angular frequency |

The spring is torsional: its torque depends only on θ₂ − θ₁. That keeps the model
valid when a pendulum goes over the top.

The integrator is fixed-step fourth-order Runge–Kutta with step 0.01. When there is a
drive the step is shortened slightly so that a whole number of steps fits one drive
period, and the strobe section samples exactly once per period.

## How the page uses the module

`web/index.html` fetches `web/pendula.wasm` and calls seven exported functions. The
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
| `pendula_start` | `state`, `twin`, θ₁, θ₂ in degrees | sets `state` to rest at those angles and `twin` 10⁻⁸ rad away |
| `pendula_step_size` | `params` | the step size for those parameters |
| `pendula_advance` | `state`, `twin`, `params`, n, section `out` | advances both by n steps in place; returns the number of section points written |
| `pendula_separation` | `state`, `twin` | distance between them |
| `pendula_energy` | `state`, `params` | total energy |
| `pendula_growth` | `state`, `params`, span | growth rate over `span` time units; does not change `state` |

A slice that is too short makes the module trap, and so does passing the same buffer
as both `state` and `twin`.

## Layout

- `lib.blood`: the model, the integrator, the diagnostics (section points, twin
  separation, growth rate), the preset numbers and the entry points the page calls.
- `lib_tests.blood`: the tests.
- `package.blood`: the package manifest. It lists the exported symbols.
- `web/index.html`: the page. It draws and handles the controls; it does no integration.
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
python3 -m http.server --directory web    # then open http://localhost:8000
```

The page has to be served over HTTP, because it fetches the module. Opening
`index.html` directly as a file usually fails. You can serve and change the page without
installing Blood, since the built module is committed.

## Limitations

- The animation draws the coupling as a straight dashed link between the rods, but the
  model's spring is torsional. The two agree only for small angles.
- The section plot stops adding points at 30,000.
- The twin is never pulled back on the page. Once it has fully separated, the left plot
  has nothing more to say, and in chaotic runs the line leaves the top of the plot.
- The growth rate is a finite-time estimate from the release, so it includes the
  transient. The chaotic, regular and converging labels are fixed cut-offs.
- The step size is fixed. With no damping or drive, the `drift` readout shows how well
  energy is conserved.

## License

MIT. See [LICENSE](LICENSE).

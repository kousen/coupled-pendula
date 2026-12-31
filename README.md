# Coupled pendula

An interactive demo of two pendula joined by a spring, with optional damping and a
sinusoidal drive. It shows beats, regular and chaotic motion, limit cycles and a
strange attractor.

**Live demo:** https://kousen.github.io/coupled-pendula/

The physics is written in [Blood](https://github.com/anomalyco/blood) and compiled to
an 11 KB WebAssembly module. The page only draws; every number comes from the Blood code.

## Model

```
θ₁″ = −sin θ₁ − 2ζ θ₁′ + κ(θ₂ − θ₁) + A cos Ωt
θ₂″ = −sin θ₂ / λ − 2ζ θ₂′ − κ(θ₂ − θ₁) / λ²
```

Time is in units of √(l₁/g) and energy in units of m g l₁.

| Parameter | Meaning |
|---|---|
| κ | coupling strength (torsional spring stiffness relative to gravity) |
| λ | length ratio l₂/l₁ |
| ζ | viscous damping on each joint |
| A | drive torque amplitude on pendulum 1 |
| Ω | drive frequency |

The integrator is fixed-step fourth-order Runge–Kutta.

## Layout

- `lib.blood`: the model, the integrator, the tests and the two exported entry points.
- `web/index.html`: the page.
- `web/pendula.wasm`: the built module, committed so the site needs no build step.
- `build.sh`: rebuilds the module.

## Working on it

```sh
blood test     # 14 tests: periods, energy, damping, drive, integrator order, presets
./build.sh     # needs wasm-ld (Homebrew: brew install lld)
python3 -m http.server --directory web
```

## License

MIT. See [LICENSE](LICENSE).

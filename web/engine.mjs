// The physics lives in lib.blood. Slices cross the boundary as (pointer, length).
// Angles inside state and twin are radians; start() and the presets take degrees.
export async function loadEngine(bytes) {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const e = instance.exports;
  e.__wasm_call_ctors?.();
  const alloc = n => e.blood_alloc(8 * n, 16) >>> 0;
  // f64 buffers in the module's memory: state, twin and params (5 each), up to
  // 4 section points as x, y pairs (8), one preset (7). Layouts are in lib.blood.
  const state = alloc(5), twin = alloc(5), params = alloc(5), out = alloc(8), pre = alloc(7);
  // Views are made afresh on every use: growing the memory would detach an old one.
  const view = (p, n) => new Float64Array(e.memory.buffer, p, n);
  return {
    size: bytes.byteLength,
    main: () => view(state, 5),
    twin: () => view(twin, 5),
    setParams: c => view(params, 5).set([c.kappa, c.lambda, c.zeta, c.drive, c.omega]),
    start: (th1, th2) => e.pendula_start(state, 5, twin, 5, th1, th2),
    stepSize: () => e.pendula_step_size(params, 5),
    // Advances both trajectories; returns the section points found as x, y, x, y, ...
    advance: n => view(out, 2 * e.pendula_advance(state, 5, twin, 5, params, 5, n, out, 8)),
    separation: () => e.pendula_separation(state, 5, twin, 5),
    energy: () => e.pendula_energy(state, 5, params, 5),
    growth: span => e.pendula_growth(state, 5, params, 5, span),
    preset(i) {
      if (!e.pendula_preset(i, pre, 7)) return null;
      const [kappa, lambda, zeta, drive, omega, th1, th2] = view(pre, 7);
      return { kappa, lambda, zeta, drive, omega, th1, th2 };
    },
  };
}

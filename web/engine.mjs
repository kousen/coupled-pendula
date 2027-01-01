// The physics lives in lib.blood. Slices cross the boundary as (pointer, length).
// Angles inside state and twin are radians; start() and the presets take degrees.
export async function loadEngine(bytes) {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const e = instance.exports;
  e.__wasm_call_ctors?.();
  const alloc = n => {
    const p = e.blood_alloc(8 * n, 16) >>> 0;
    if (!p) throw new Error('WASM allocation failed');
    return p;
  };
  // f64 buffers in the module's memory: state, twin and params (5 each), up to
  // OUT_POINTS section points as x, y pairs, one preset (7). Layouts are in lib.blood.
  const OUT_POINTS = 64;
  const outLen = 2 * OUT_POINTS;
  const state = alloc(5), twin = alloc(5), params = alloc(5), out = alloc(outLen), pre = alloc(7);
  // The release state, kept apart from `state` so the growth rate does not depend
  // on how far the run has advanced when it is asked for.
  const rel = alloc(5);
  // Views are made afresh on every use: growing the memory would detach an old one.
  const view = (p, n) => new Float64Array(e.memory.buffer, p, n);
  const advanceChunk = n => {
    const count = e.pendula_advance(state, 5, twin, 5, params, 5, n, out, outLen) >>> 0;
    return view(out, 2 * count).slice();
  };
  return {
    size: bytes.byteLength,
    main: () => view(state, 5).slice(),
    twin: () => view(twin, 5).slice(),
    setParams: c => view(params, 5).set([c.kappa, c.lambda, c.zeta, c.drive, c.omega]),
    start(th1, th2) {
      e.pendula_start(state, 5, twin, 5, th1, th2);
      view(rel, 5).set(view(state, 5));
    },
    stepSize: () => e.pendula_step_size(params, 5),
    // Advances both trajectories in chunks so no section points are dropped.
    // Returns a fresh Float64Array of x, y, x, y, ... pairs.
    advance(total) {
      if (!Number.isInteger(total) || total < 0 || total > 1_000_000) {
        throw new RangeError('advance requires an integer from 0 to 1,000,000');
      }
      if (total <= OUT_POINTS) return advanceChunk(total);
      const chunks = [];
      let len = 0;
      for (let done = 0; done < total; done += OUT_POINTS) {
        const pts = advanceChunk(Math.min(OUT_POINTS, total - done));
        if (pts.length) {
          chunks.push(pts);
          len += pts.length;
        }
      }
      const joined = new Float64Array(len);
      let off = 0;
      for (const pts of chunks) { joined.set(pts, off); off += pts.length; }
      return joined;
    },
    separation: () => e.pendula_visual_separation(state, 5, twin, 5, params, 5),
    energy: () => e.pendula_energy(state, 5, params, 5),
    // Both growth estimates start from the release set by start(), with the current params.
    growth: span => e.pendula_growth(rel, 5, params, 5, span),
    growthAfter: (skip, span) => e.pendula_growth_after(rel, 5, params, 5, skip, span),
    preset(i) {
      if (!e.pendula_preset(i, pre, 7)) return null;
      const [kappa, lambda, zeta, drive, omega, th1, th2] = view(pre, 7);
      return { kappa, lambda, zeta, drive, omega, th1, th2 };
    },
  };
}

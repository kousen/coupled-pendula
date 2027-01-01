import { growthText, LATER, SPAN } from './web/growth.mjs';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { loadEngine } from './web/engine.mjs';

const bytes = await readFile(new URL('./web/pendula.wasm', import.meta.url));
assert.deepEqual(WebAssembly.Module.imports(new WebAssembly.Module(bytes)), []);
const engine = await loadEngine(bytes);
const presets = [
  [0.05, 1, 0, 0, 1, 35, 0],
  [0.3, 1, 0, 0, 1, 90, 0],
  [0.3, 1, 0, 0, 1, 170, -120],
  [0.2, 1, 0.1, 0.6, 1.2, 6, 0],
  [0.1, 1, 0.25, 1.35, 0.667, 6, 0],
  [0.05, 1, 0, 0, 1, 90, 0],
];
assert.equal(engine.preset(presets.length), null);
for (const [i, [kappa, lambda, zeta, drive, omega, th1, th2]] of presets.entries()) {
  const p = engine.preset(i);
  assert.deepEqual(p, { kappa, lambda, zeta, drive, omega, th1, th2 });
  engine.setParams(p);
  engine.start(th1, th2);
  const start = [...engine.main()], twin = [...engine.twin()];
  assert.deepEqual(start, [0, th1 * Math.PI / 180, 0, th2 * Math.PI / 180, 0]);
  assert.ok(Math.abs(engine.separation() - 1e-8) < 1e-15);
  const rate = engine.growth(400);
  console.log('preset', i, 'growth', rate);
  assert.ok(Number.isFinite(rate));
  if (i < 2 || i === 5) {
    const medium = engine.growth(1600), long = engine.growth(6400);
    assert.ok(rate < 0.03 && rate > medium && medium > long && long > 0);
  } else {
    assert.ok(i === 3 ? rate < -0.05 : rate > 0.05);
  }
  assert.deepEqual([...engine.main()], start);
  assert.deepEqual([...engine.twin()], twin);
  const energy = engine.energy(), h = engine.stepSize();
  assert.ok(h > 0 && h <= 0.01);
  let points = 0;
  for (let j = 0; j < 6000; j++) {
    const xy = engine.advance(4);
    assert.ok(xy.length % 2 === 0 && xy.every(Number.isFinite));
    points += xy.length / 2;
  }
  assert.ok(Math.abs(engine.main()[0] - 24000 * h) < 1e-8);
  assert.ok(points > 0 && Number.isFinite(engine.energy()));
  if (!drive) assert.ok(Math.abs(engine.energy() - energy) < 1e-6);
}
engine.setParams({ kappa: 0, lambda: 1, zeta: 0.5, drive: 0.1, omega: 0.1 });
engine.start(0, 0);
const decay = engine.growth(400);
console.log('slow drive growth', decay);
assert.ok(Math.abs(decay + 0.5) < 0.01);

// Chunking: bulk advance(20000) must match chunked advance(4) with zero dropped points.
const reg = engine.preset(1);
engine.setParams(reg);
engine.start(reg.th1, reg.th2);
const bulk = engine.advance(20000);
const bulkMain = engine.main();
engine.start(reg.th1, reg.th2);
let chunkedCount = 0;
for (let i = 0; i < 5000; i++) chunkedCount += engine.advance(4).length;
assert.equal(bulk.length, chunkedCount);
assert.ok(bulk.length / 2 > 10);
assert.deepEqual(bulkMain, engine.main());

// Returned arrays must not alias internal scratch memory across calls.
const savedMain = engine.main();
const savedTwin = engine.twin();
const savedPts = engine.advance(2000);
const mainSnap = [...savedMain], twinSnap = [...savedTwin], ptsSnap = [...savedPts];
engine.start(0, 0);
engine.advance(2000);
assert.deepEqual([...savedMain], mainSnap);
assert.deepEqual([...savedTwin], twinSnap);
assert.deepEqual([...savedPts], ptsSnap);

// Uncoupled pendulum-2 instability must be detected (both pendula are perturbed).
engine.setParams({ kappa: 0, lambda: 0.5, zeta: 0.2, drive: 0, omega: 1 });
engine.start(0, 180);
const p2Rate = engine.growth(400);
console.log('uncoupled p2 inverted growth', p2Rate);
assert.ok(Math.abs(p2Rate - (-0.2 + Math.sqrt(0.04 + 2))) < 0.02);

// Transient-dominated damped driven limit cycle must report negative growth after warmup.
engine.setParams({ kappa: 0.2, lambda: 1, zeta: 0.1, drive: 1.5, omega: 0.667 });
engine.start(6, 0);
const transientRate = engine.growth(400);
console.log('transient limit cycle growth', transientRate);
assert.ok(transientRate < -0.01);

// Negative drive/omega stay synced to drive period.
engine.setParams({ kappa: 0.2, lambda: 1, zeta: 0.1, drive: 0.6, omega: 1.2 });
const posStep = engine.stepSize();
engine.setParams({ kappa: 0.2, lambda: 1, zeta: 0.1, drive: -0.6, omega: -1.2 });
assert.equal(engine.stepSize(), posStep);

// Boundary inputs must return NaN / 0 without hanging or trapping.
for (const bad of [
  { kappa: 0.2, lambda: 0, zeta: 0, drive: 0, omega: 1 },
  { kappa: 0.2, lambda: -1, zeta: 0, drive: 0, omega: 1 },
  { kappa: 0.2, lambda: 1, zeta: 0.1, drive: 0.6, omega: 1e-20 },
  { kappa: 0.2, lambda: 1, zeta: 0.1, drive: 0.6, omega: Infinity },
]) {
  engine.setParams(bad);
  engine.start(30, 0);
  assert.ok(Number.isNaN(engine.stepSize()));
  assert.equal(engine.advance(4).length, 0);
  assert.ok(Number.isNaN(engine.growth(10)));
}
engine.setParams(reg);
engine.start(reg.th1, reg.th2);
for (const badSpan of [0, -1, NaN, Infinity]) {
  assert.ok(Number.isNaN(engine.growth(badSpan)));
}

// Trap contract checks on isolated instances (traps poison the instance).
async function freshExports() {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const e = instance.exports;
  e.__wasm_call_ctors?.();
  return e;
}
{
  const e = await freshExports();
  const s = e.blood_alloc(40, 16) >>> 0;
  assert.throws(() => e.pendula_start(s, 5, s, 5, 30, 0), WebAssembly.RuntimeError);
}
{
  const e = await freshExports();
  const out = e.blood_alloc(32, 16) >>> 0;
  assert.throws(() => e.pendula_preset(0, out, 4), WebAssembly.RuntimeError);
}

// The growth rate is measured from the release, however far the run has advanced.
engine.setParams(reg);
engine.start(reg.th1, reg.th2);
const atRelease = engine.growth(400);
engine.advance(1000);
assert.equal(engine.growth(400), atRelease);
assert.equal(engine.growthAfter(0, 400), atRelease);

// A transient that outlasts the warmup: the first window grows, a later one does not.
engine.setParams({ kappa: 0.2, lambda: 1, zeta: 0.1, drive: 1.2, omega: 0.667 });
engine.start(6, 0);
const early = engine.growth(400), later = engine.growthAfter(1600, 400);
console.log('long transient growth', early, 'later', later);
assert.ok(early > 0.03 && later < 0.01);

// Oversized requests are refused quickly instead of running for hours.
const began = performance.now();
assert.ok(Number.isNaN(engine.growth(1e9)));
assert.ok(Number.isNaN(engine.growthAfter(1e9, 400)));
assert.ok(Number.isNaN(engine.growthAfter(-1, 400)));
{
  const e = await freshExports();
  const buf = n => e.blood_alloc(8 * n, 16) >>> 0;
  const st = buf(5), tw = buf(5), pr = buf(5), pts = buf(8);
  new Float64Array(e.memory.buffer, pr, 5).set([0.3, 1, 0, 0, 1]);
  e.pendula_start(st, 5, tw, 5, 90, 0);
  assert.equal(e.pendula_advance(st, 5, tw, 5, pr, 5, 4294967295, pts, 8) >>> 0, 0);
  assert.equal(new Float64Array(e.memory.buffer, st, 5)[0], 0);
}
assert.ok(performance.now() - began < 1000);

// Validate the original request before splitting it into chunks.
const before = engine.main(), beforeTwin = engine.twin();
for (const n of [1_000_001, Infinity, NaN, -1, 0.5]) {
  assert.throws(() => engine.advance(n), RangeError);
  assert.deepEqual(engine.main(), before);
  assert.deepEqual(engine.twin(), beforeTwin);
}

// One uncoupled bob almost completes an extra turn near the inverted equilibrium.
engine.setParams({ kappa: 0, lambda: 1, drive: 0, omega: 1, zeta: 0 });
engine.start(180, 0);
engine.advance(2500);
assert.ok(engine.separation() < 0.1);

// A short model interval can still demand hundreds of millions of steps.
engine.setParams({ kappa: 0.2, lambda: 1, drive: 1.2, omega: 1e7, zeta: 0.1 });
engine.start(6, 0);
assert.ok(Number.isNaN(engine.growth(400)));
assert.ok(Number.isNaN(engine.growthAfter(400, 1)));

// Conservative trajectories can move between growth bands without settling.
engine.setParams({ kappa: 0.3, lambda: 1, drive: 0, omega: 1, zeta: 0 });
engine.start(176, 0);
const initial = engine.growth(SPAN), delayed = engine.growthAfter(LATER, SPAN);
assert.match(growthText(initial, delayed, false), /growth varies over time$/);
assert.match(growthText(early, later, true), /possible transient$/);
assert.equal(growthText(0.031, 0.029, true), '+0.031 exponential divergence');
assert.equal(growthText(0.05, NaN, true), '+0.050 exponential divergence');
assert.equal(growthText(NaN), 'unavailable');

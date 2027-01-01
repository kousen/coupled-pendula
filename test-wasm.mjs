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
  if (i < 2) {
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

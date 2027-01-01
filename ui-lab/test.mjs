// Replay host inputs against the actual Wasm frame and inspect the render planes.
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { openWindow } from './site/window.js';
import { EV, A11Y_ACT } from './site/abi.js';

const bytes = await readFile(new URL('./site/surface.wasm', import.meta.url));
assert.deepEqual(WebAssembly.Module.imports(new WebAssembly.Module(bytes)), []);
const ui = await openWindow(bytes, 960, 535, true);
let now = 0, frame;
const step = (...args) => frame = ui.step(now += 50, ...args);
const control = name => frame.controls.find(c => c.name === name);
const label = prefix => frame.runs.find(r => r.text.startsWith(prefix))?.text;
function press(name) {
  const {id} = control(name);
  step(EV.a11yAction, A11Y_ACT.press, Number(id & 0xffffffffn), Number(id >> 32n));
}
function slider(name, ratio) {
  const [x,y,w,h] = control(name).rect;
  const pos = [Math.round(16*(x + w*ratio)), Math.round(16*(y + h/2))];
  step(EV.down, 0, ...pos);
  step(EV.up, 0, ...pos);
}

step();
assert.ok(control('Play'));
assert.equal(frame.controls.length, 15);
for (const [name, expected] of [['Beats','weak'], ['Regular','weak'], ['Limit cycle','converging'],
                              ['Strange attractor','exponential'], ['Chaos','exponential']]) {
  press(name);
  assert.ok(label('Growth').includes(expected), name);
  assert.ok(label('Time 0.0 '));
}
// ui.kit.slider reserves eight pixels for the thumb at each end.
function adjust(name, ratio) {
  const width = control(name).rect[2];
  slider(name, (8 + ratio*(width-16))/width);
}
adjust('Angle 1 (°)', 356/360);
adjust('Angle 2 (°)', 0.5);
for (let i=0; i<5; i++) step();
assert.ok(label('0.085 → 0.004').includes('growth varies over time'));
press('Strange attractor');
adjust('Coupling', 0.2/2);
adjust('Damping', 0.1/0.5);
adjust('Drive', 1.2/2);
for (let i=0; i<5; i++) step();
assert.ok(label('0.068 → -0.005').includes('possible transient'));
press('Chaos');
slider('Speed', 0.999);
assert.ok(label('200'));
press('Play');
assert.ok(control('Pause'));
const base = frame.count;
const start = performance.now();
for (let i=0; i<250; i++) step();
const elapsed = performance.now() - start;
const count = Number(label('(θ₂').match(/(\d+) points/)[1]);
console.log({wasmBytes:bytes.length, count, quads:frame.count, base, msPerFrame:elapsed/250});
assert.ok(count > 256);
assert.ok(frame.count >= base + count, 'one paint mark per point');
press('Pause');
const time = label('Time ');
step();
assert.equal(label('Time '), time);
press('Restart');
assert.ok(label('Time 0.0 '));
assert.ok(label('(θ₂').endsWith(' 0 points'));
step(EV.resize, 0, 360*16, 1060*16);
for (const {rect:[x,y,w,h],name} of frame.controls) {
  assert.ok(x>=0 && x+w<=360 && y>=0 && y+h<=1060, name);
}
slider('Coupling', 0);
assert.ok(frame.runs.some(r=>r.text==='0.00'));
press('Limit cycle');
assert.ok(label('Strobe'));
ui.close();

if (process.argv.includes('--dense')) {
  const stress = await openWindow(bytes, 960, 535, false);
  let clock = 0;
  const send = (...args) => stress.step(clock += 50, ...args);
  let f = send();
  for (const [name, ratio] of [['Drive', 0.5], ['Frequency', 0.999], ['Speed', 0.999]]) {
    const [x,y,w,h] = f.controls.find(c => c.name === name).rect;
    const pos = [Math.round(16*(x + w*ratio)), Math.round(16*(y + h/2))];
    send(EV.down, 0, ...pos);
    f = send(EV.up, 0, ...pos);
  }
  const start = performance.now();
  for(let i=0; i<6350; i++) f=send();
  console.log('dense replay', f.count, f.runs.at(-1).text, performance.now()-start, 'ms');
  assert.ok(f.runs.at(-1).text.endsWith('30000 points'));
  assert.ok(f.count >= 30000);
  stress.close();
}

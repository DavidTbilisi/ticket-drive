// node wheel.test.mjs — pedal setup finds gas and brake on separate and on combined axes
import assert from 'node:assert';
import { newSetup, learn, read } from './wheel.js';

function run(frames) { // frames: [axes, count]
  const s = newSetup(frames[0][0]);
  let out;
  for (const [axes, n] of frames) for (let k = 0; k < n && !out; k++) out = learn(s, axes);
  return out;
}
// Logitech-like: pedals read 0 until touched, rest at 1, pressed at -1
const m = run([[[0, 0, 0], 5], [[0, -1, 0], 30], [[0, 1, 0], 30], [[0, 1, -1], 30], [[0, 1, 1], 30]]);
assert.deepEqual(m, { gas: { i: 1, rest: 1, press: -1 }, brake: { i: 2, rest: 1, press: -1 } });
const r = read({ axes: [0.1, 0, 1] }, m);
assert.equal(r.steer.toFixed(2), '0.30'); assert.equal(r.gas, 0.5); assert.equal(r.brake, 0);
// combined pedals on one axis: gas −1, brake +1
const c = run([[[0, 0], 5], [[0, -1], 30], [[0, 0], 30], [[0, 1], 30], [[0, 0], 30]]);
assert.deepEqual(c, { gas: { i: 1, rest: 0, press: -1 }, brake: { i: 1, rest: 0, press: 1 } });
assert.deepEqual(read({ axes: [0, 1] }, c), { steer: 0, gas: 0, brake: 1 });
// half a press is not taken; a standard gamepad needs no setup
assert.equal(run([[[0, 0], 5], [[0, -0.3], 60]]), undefined);
assert.equal(read({ axes: [0], mapping: 'standard', buttons: Array(8).fill({ value: 0.4 }) }).gas, 0.4);
console.log('wheel ok');

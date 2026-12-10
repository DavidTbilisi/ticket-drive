// node traffic.test.mjs — careful AI drivers never break a rule; rule breakers do get caught by the rules
import assert from 'node:assert';
import { newScene, step } from './traffic.js';

function simulate(badRate, scenes = 300) {
  let cars = 0, viol = [];
  for (let i = 0; i < scenes; i++) {
    const s = newScene(Math.random, badRate);
    for (let t = 0; t < 200 && (s.left || s.cars.length); t += 0.05)
      for (const c of step(s, 0.05)) { cars++; viol.push(...c.viol.map(v => v.type)); }
    assert.equal(s.left + s.cars.length, 0, 'scene got stuck');
  }
  return { cars, viol };
}

const good = simulate(0);
assert.equal(good.viol.length, 0, `careful drivers broke: ${good.viol.join(', ')}`);
const bad = simulate(1);
assert(bad.viol.length > bad.cars * 0.3, `too few violations: ${bad.viol.length}/${bad.cars}`);
console.log(`traffic ok: ${good.cars} careful cars clean, ${bad.viol.length} violations from ${bad.cars} rule breakers`);

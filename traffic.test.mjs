// node traffic.test.mjs — careful AI drivers never break a rule; rule breakers do get caught by the rules
import assert from 'node:assert';
import { newScene, step, weakest, skill } from './traffic.js';

function simulate(badRate, scenes = 300, focus = null, level = 0) {
  let cars = 0, viol = [], parked = 0;
  for (let i = 0; i < scenes; i++) {
    const s = newScene({ badRate, focus, level });
    for (let t = 0; t < 200 && (s.left || s.cars.length); t += 0.05) {
      for (const c of step(s, 0.05)) { cars++; viol.push(...c.viol.map(v => v.type)); }
      parked += s.cars.filter(c => c.parked > 0 && c.parked <= 0.05).length; // counted once, as the stop ends
    }
    assert.equal(s.left + s.cars.length, 0, 'scene got stuck');
  }
  return { cars, viol, parked };
}

const good = simulate(0);
assert.equal(good.viol.length, 0, `careful drivers broke: ${good.viol.join(', ')}`);
assert(good.parked > 20, `careful drivers should park past the zone: ${good.parked}`);
const ALL = ['light', 'stop', 'zebra', 'rail', 'yield', 'speed', 'park', 'solid', 'lights'];
for (const f of ALL)
  assert.equal(simulate(0, 40, f).viol.length, 0, `careful drivers broke a rule in ${f} practice`);
const bad = simulate(1);
assert(bad.viol.length > bad.cars * 0.3, `too few violations: ${bad.viol.length}/${bad.cars}`);
for (const t of ALL) assert(bad.viol.includes(t), `no ${t} violations`);
assert.equal(simulate(0, 100, null, 1).viol.length, 0, 'careful drivers broke a rule at top level');
const hard = simulate(1, 100, null, 1);
assert(hard.viol.includes('stop') && hard.viol.includes('speed'), 'subtle breakers still break');
assert.equal(skill({ light: { caught: 2, missed: 0 } }), 0); // too few to judge
assert.equal(skill({ light: { caught: 9, missed: 1 } }), 1);
assert.equal(skill({ light: { caught: 5, missed: 5 } }), 0);
assert.equal(newScene({ level: 1 }).left, 12);
assert.equal(weakest({ light: { caught: 3, missed: 1 }, stop: { caught: 1, missed: 2 } }), 'stop');
assert.equal(weakest({ light: { caught: 3, missed: 0 } }), null);
assert.equal(weakest({ light: { caught: 0, missed: 1 }, zebra: { caught: 4, missed: 4 } }, 3), 'zebra'); // light seen once only
// practice: the focus rule shows up in most scenes and most breakers break it
const focused = simulate(1, 300, 'park');
const share = t => focused.viol.filter(v => v === t).length / focused.viol.length;
assert(share('park') > 0.4, `park practice: only ${share('park')} of violations are parking`);
assert(Array.from({ length: 1000 }, () => newScene({ focus: 'rail' })).filter(sc => sc.events.some(e => e.type === 'rail')).length > 600);
console.log(`traffic ok: ${good.cars} careful cars clean (${good.parked} parked legally), ${bad.viol.length} violations from ${bad.cars} rule breakers`);

// node rules.test.mjs — self-check of the free-drive rules
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { RULES, spawn, tick, pool, lesson, checkpointPool, nextType, settle } from './rules.js';
import { SIGNS } from './signs.js';

const all = JSON.parse(readFileSync(new URL('tickets.json', import.meta.url))), ids = new Set(all.map(t => t.id));
for (const [k, r] of Object.entries(RULES)) for (const id of r.tickets) assert(ids.has(id), `${k}: ticket ${id} missing`);
// free drive reaches every ticket: its road rules, its signs, or a 🎫 checkpoint
const DRIVE = ['light', 'stop', 'zebra', 'speed', 'rail', 'yield'], cp = checkpointPool(all, DRIVE, SIGNS);
const reached = new Set([...DRIVE.flatMap(k => pool(RULES[k], all).map(t => t.id)), ...Object.values(SIGNS).flatMap(s => s.tickets), ...cp.map(t => t.id)]);
assert.equal(reached.size, all.length, `free drive misses ${all.length - reached.size} tickets`);
assert(cp.length > 0 && cp.length < all.length && !cp.some(t => RULES.light.tickets.includes(t.id)));

// drive at constant speed from pos 0 past the event; return all results
function run(ev, v, stopAt) {
  const out = []; let pos = 0, dt = 0.05;
  for (let i = 0; i < 2000 && pos < (ev.end ?? ev.y) + 10; i++) {
    const speed = stopAt != null && pos >= stopAt && i < 400 ? 0 : v; // wait 20s at stopAt
    const prev = pos; pos += speed * 6 * dt;
    const r = tick(ev, prev, pos, speed, dt); if (r) out.push(r);
  }
  return out;
}

const red = spawn('light', 500, () => 6.5 / 9.5); // red for the first 4 s
assert.deepEqual(run(red, 60), ['fine']);
assert.deepEqual(run(spawn('light', 500, () => 0), 60), ['ok']); // green

assert.deepEqual(run(spawn('stop', 500), 40), ['fine']);
assert.deepEqual(run(spawn('stop', 500), 40, 420), ['ok']);

assert.deepEqual(run(spawn('zebra', 500, () => 0.9), 60), ['fine']);
assert.deepEqual(run(spawn('zebra', 500, () => 0.9), 60, 400), ['ok']);
assert.deepEqual(run(spawn('zebra', 500, () => 0), 60), ['ok']); // empty crossing: drive on
assert.deepEqual(run(spawn('zebra', 500, () => 0), 60, 400), ['waste']);

assert.deepEqual(run(spawn('rail', 500, () => 0.9), 60), ['fine']);
assert.deepEqual(run(spawn('rail', 500, () => 0.9), 60, 400), ['ok']);
assert.deepEqual(run(spawn('rail', 500, () => 0), 60), ['ok']); // no train signal: drive on
assert.deepEqual(run(spawn('rail', 500, () => 0), 60, 400), ['waste']);

assert.deepEqual(run(spawn('yield', 500, () => 0.9), 60), ['fine']); // car on the main road
assert.deepEqual(run(spawn('yield', 500, () => 0.9), 60, 400), ['ok']);
assert.deepEqual(run(spawn('yield', 500, () => 0), 60), ['ok']);

const sp = spawn('speed', 500, () => 0); // 40 zone
assert.deepEqual(run(sp, 60), ['fine']);
assert.match(RULES.speed.text(sp), /40.*60/);
assert.deepEqual(run(spawn('speed', 500, () => 0), 40), ['ok']);
// lessons after a mistake: linked tickets first, then the least-shown ones
for (const k of ['light', 'stop', 'zebra', 'speed', 'rail', 'yield']) assert(pool(RULES[k], all).length >= 15, `${k}: small lesson pool`);
const seen = {};
assert.deepEqual(lesson(RULES.rail, all, seen).map(t => t.id), [702, 714]);
for (const t of lesson(RULES.rail, all, seen)) seen[t.id] = 1;
const next = lesson(RULES.rail, all, seen).map(t => t.id);
assert.equal(next[0], 720); assert(!next.includes(702) && !next.includes(714));
// a broken rule comes back more often until it is passed 3 times
{
  const types = ['light', 'stop', 'zebra', 'speed', 'rail', 'yield'], debt = {}, share = () => { let n = 0; for (let i = 0; i < 4000; i++) n += nextType(types, debt) === 'stop'; return n / 4000; };
  assert(share() < 0.25); settle(debt, 'stop', false); assert(share() > 0.5);
  for (let i = 0; i < 3; i++) { assert(debt.stop > 0); settle(debt, 'stop', true); }
  settle(debt, 'stop', true); assert.equal(debt.stop, 0); assert(share() < 0.25);
}
console.log('rules ok');

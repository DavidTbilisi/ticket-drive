// node signs.test.mjs — linked tickets are real; junctions judge by lane
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { SIGNS, FAMILIES, spawnSign, pass, laneOf, signRule, record, signsOf, isKnown } from './signs.js';

const ids = new Set(JSON.parse(readFileSync(new URL('tickets.json', import.meta.url))).map(t => t.id));
for (const [c, s] of Object.entries(SIGNS)) {
  assert(FAMILIES[s.fam], c);
  assert(s.tickets.every(id => ids.has(id)), `${c}: tickets`);
  assert(!s.go || /^[LSR]+$/.test(s.go), c);
}
for (const fam in FAMILIES) {
  const kinds = new Set();
  for (let i = 0; i < 200; i++) { const ev = spawnSign(fam, 0); kinds.add(ev.type); assert.equal(SIGNS[ev.sign].fam, fam); if (ev.want) assert(SIGNS[ev.sign].place !== 'island' || ev.want !== 'S'); }
  assert.deepEqual([...kinds].sort(), Object.values(SIGNS).some(s => s.fam === fam && s.go) ? ['junction', 'plate'] : ['plate']); // no go signs: plates only
}
assert.deepEqual([60, 200, 300].map(laneOf), ['L', 'S', 'R']);
const ev = { type: 'junction', y: 100, sign: '3.18.2' }; // no left turn
assert.equal(pass(ev, 90, 99, 60), undefined); // not there yet
assert.equal(pass(ev, 90, 101, 60), 'fine');
assert.match(signRule('3.18.2').text(ev), /მარცხნივ/);
assert.equal(pass(ev, 90, 101, 300), 'ok');
const st = {};
for (const ok of [true, true, false, true, true]) record(st, '3.2', ok);
assert.deepEqual(st['3.2'], { ok: 4, n: 5, run: 2 }); assert(!isKnown(st, '3.2'));
record(st, '3.2', true); assert(isKnown(st, '3.2'));
assert(signsOf(182).includes('3.1') && signsOf(182).includes('3.2'));
console.log('signs ok:', Object.keys(SIGNS).length, 'signs');

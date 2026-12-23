// node signs.test.mjs — linked tickets are real; junctions judge by lane
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { SIGNS, FAMILIES, spawnSign, pass, laneOf, signRule, signQuestion, record, signsOf, isKnown, SET, askNow } from './signs.js';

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
// signs you know come rarely, and no sign comes twice in a row
{
  const known = Object.keys(SIGNS).filter(c => SIGNS[c].fam === 'prohib' && SIGNS[c].go).slice(1), stats = Object.fromEntries(known.map(c => [c, { run: 3 }]));
  let last = null, k = 0;
  for (let i = 0; i < 2000; i++) {
    const ev = spawnSign('prohib', 0, Math.random, stats, [last]);
    assert.notEqual(ev.sign, last); last = ev.sign;
    if (ev.type === 'plate') continue;
    if (known.includes(ev.sign)) k++;
  }
  assert(k > 0 && k < 1000 * 0.75, `known signs shown ${k}`);
}
for (const c in SIGNS) { // every sign can be asked: its own name once among different ones
  const { names, right } = signQuestion(c);
  assert(names.length >= 3 && new Set(names).size === names.length && names[right] === SIGNS[c].name, c);
}
console.log('signs ok:', Object.keys(SIGNS).length, 'signs');

{ // once known, always known: also for stats saved before the known flag
  const s = { old: { ok: 3, n: 3, run: 3 } };
  for (const ok of [true, true, false, true]) record(s, 'a', ok);
  assert(!isKnown(s, 'a'));
  record(s, 'a', true); record(s, 'a', true); assert(isKnown(s, 'a'));
  record(s, 'a', false); record(s, 'old', false);
  assert(isKnown(s, 'a') && isKnown(s, 'old') && s.a.run === 0);
}

{ // started signs are finished first: with SET open only those come (or a known one to refresh), and never one of the last 3
  const plates = Object.keys(SIGNS).filter(c => SIGNS[c].fam === 'warn'), open = plates.slice(0, SET), recent = [];
  const stats = Object.fromEntries(open.map(c => [c, { ok: 1, n: 1, run: 1 }]));
  let started = 0;
  for (let i = 0; i < 500; i++) { const { sign } = spawnSign('warn', 0, Math.random, stats, recent); assert(!recent.slice(-3).includes(sign)); recent.push(sign); if (open.includes(sign)) started++; }
  assert(started > 350, `${started} of 500`);
}

{ // asked while passing: new and missed signs everywhere, started ones only on the normal road, known ones never
  const s = { missed: { ok: 1, n: 2, run: 0 }, started: { ok: 1, n: 1, run: 1 }, known: { ok: 3, n: 4, run: 0, known: true } };
  assert.deepEqual(['new', 'missed', 'started', 'known'].map(c => [askNow(s, c, true), askNow(s, c, false)]), [[true, true], [true, true], [false, true], [false, false]]);
}

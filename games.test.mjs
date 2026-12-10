// node games.test.mjs — every ticket has exactly one game; parsers handle every ticket they claim
import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { GAMES, gameOf, signSets, stages, fits, orderTicket } from './games.js';

const tickets = JSON.parse(readFileSync(new URL('tickets.json', import.meta.url)));
const count = {};
for (const t of tickets) { const g = gameOf(t); assert(GAMES[g], `#${t.id}: no game`); count[g] = (count[g] ?? 0) + 1; }
assert.equal(Object.values(count).reduce((a, b) => a + b), tickets.length);
for (const g in GAMES) assert(count[g] > 10, `${g} has only ${count[g]} tickets`);

assert.deepEqual(stages('ჯერ უნდა გაიაროს ტრამვაიმ, შემდეგ - მსუბუქმა ავტომობილმა, ბოლოს - ავტობუსმა და მოტოციკლმა'),
  [['ტრამვაიმ'], ['მსუბუქმა ავტომობილმა'], ['ავტობუსმა', 'მოტოციკლმა']]);
assert(fits(['a', 'c', 'b'], [['a'], ['b', 'c']]) && !fits(['b', 'a', 'c'], [['a'], ['b', 'c']]));
const orders = tickets.filter(t => t.a.every(a => a.startsWith('ჯერ')));
const parsed = orders.filter(orderTicket);
assert(parsed.length >= orders.length - 3, `order tickets parsed: ${parsed.length}/${orders.length}`);

const s = signSets({ img: 'x', a: ['მხოლოდ I', 'მხოლოდ I და III', 'ყველა'], c: 0 });
assert.deepEqual(s.sets, [[1], [1, 3], [1, 2, 3]]);
assert.equal(signSets({ img: 'x', a: ['მხოლოდ I, II და III', 'ყველა'], c: 0 }), null); // same selection twice
console.log('games ok:', Object.entries(count).map(([g, n]) => `${g} ${n}`).join(', '), `· order ${parsed.length}/${orders.length}`);

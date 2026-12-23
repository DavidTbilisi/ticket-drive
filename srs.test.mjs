// node srs.test.mjs — spaced repetition, daily goal and pass chance
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildQueue, grade, dueCount, nextReview, measure, recall, tally, dailyView, passChance, readyStreak, GOAL, MASTERED, inProgress, log, totals, effect, KEEP } from './srs.js';

const T = [1, 2, 3, 4, 5].map(id => ({ id }));
const boxes = { 1: 4, 2: 0, 3: 2 }, due = { 1: 99, 3: 10 }; // day 10: 3 is due, 1 is not
let q = buildQueue(T, boxes, () => 0.5, due, 10);
assert.deepEqual(q.map(t => t.id), [3, 2, 4, 5]); // due review, then new; 1 is not due, so it is not asked
assert.equal(dueCount(T, boxes, due, 10), 1);

grade(q, boxes, true, due, 10);      // 3 right -> box 3, due in 7 days
assert.equal(boxes[3], 3); assert.equal(due[3], 17);
grade(q, boxes, false, due, 10);     // 2 wrong -> box 0, due today, back after 3 others
assert.deepEqual(q.map(t => t.id), [4, 5, 2]);
assert.equal(due[2], 10);
grade([{ id: 3 }], boxes, true, due, 12); // right again before day 17: proves nothing, changes nothing
assert.equal(boxes[3], 3); assert.equal(due[3], 17);
for (let i = 0, day = 10; i < 9; i++, day = due[9]) grade([{ id: 9 }], boxes, true, due, day);
assert.equal(boxes[9], 7); assert.equal(due[9], 10 + 1 + 3 + 7 + 14 + 30 + 60 + 120 * 3); // capped at box 7, 120 days
assert.equal(nextReview([{ id: 3 }, { id: 9 }], boxes, due, 12), 5);
assert.equal(nextReview([{ id: 77 }], boxes, due, 12), null);

// missed tickets first (most-missed first), then due reviews, then new
const ids = (...a) => buildQueue(...a).map(t => t.id);
assert.deepEqual(ids([4, 3, 2, 1].map(id => ({ id })), { 3: 2 }, () => 0.5, { 1: 10, 2: 10, 3: 10 }, 10, { 1: 3, 2: 1, 3: 5 }), [1, 2, 3, 4]);
// similar tickets stand together, a started group comes before a fresh one, and a sibling that is not due stays out
const G = [[1, 1], [2, 2], [3, 1], [4, 2], [5, 5], [6, 5]].map(([id, g]) => ({ id, g }));
for (let i = 0; i < 20; i++) {
  const o = buildQueue(G, { 6: 2 }, Math.random, { 6: 99 }, 10).map(t => t.g);
  assert(o.join() === '5,1,1,2,2' || o.join() === '5,2,2,1,1', o.join());
}

// is learning happening: first try, first try after a similar ticket, review after the wait; early repeats do not count
const learn = {}, a = { id: 1, g: 1 }, b = { id: 2, g: 1 };
measure(learn, a, {}, false, {}, 10); measure(learn, b, { 1: 0 }, true, { 1: 10 }, 10);
measure(learn, b, { 2: 1 }, true, { 2: 11 }, 10); measure(learn, b, { 2: 1 }, true, { 2: 11 }, 11); measure(learn, b, { 2: 2 }, false, { 2: 14 }, 14);
assert.deepEqual([learn.first, learn.similar, learn[1], learn[3]], [[0, 1], [1, 1], [1, 1], [0, 1]]);
assert.deepEqual(recall(learn), [1, 2]); assert.deepEqual(learn.last, [1, 0]);
for (let i = 0; i < 60; i++) measure(learn, b, { 2: 1 }, true, { 2: 11 }, 11);
assert.equal(learn.last.length, 50); assert(learn.last.every(Boolean)); // old misses drop out

// a simulated learner who forgets: 60 days, 40 answers a day, 300 real tickets
{
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pool = JSON.parse(readFileSync(new URL('tickets.json', import.meta.url))).slice(0, 300), B = {}, D = {}, L = {}, mem = {}, asks = {};
  const knows = (t, day) => mem[t.id] ? Math.exp(-(day - mem[t.id].day) / mem[t.id].s) : 0; // forgetting curve; s = memory strength in days
  for (let day = 100; day < 160; day++) {
    const right = new Set(); let q = [];
    for (let n = 0; n < 40; n++) {
      if (!q.length) q = buildQueue(pool, B, rnd, D, day);
      if (!q.length) break;
      const t = q[0], p = knows(t, day), ok = rnd() < p + (1 - p) / t.a.length;
      assert(!right.has(t.id), `#${t.id} asked again on the day it was right`); if (ok) right.add(t.id);
      asks[t.id] = (asks[t.id] ?? 0) + 1;
      measure(L, t, B, ok, D, day); grade(q, B, ok, D, day);
      mem[t.id] = { day, s: ok ? (mem[t.id]?.s ?? 2) * 2.2 : mem[t.id]?.s ?? 2 };
    }
  }
  const [ok, all] = recall(L), known = pool.reduce((s, t) => s + knows(t, 160), 0) / pool.length, per = Object.values(asks).reduce((x, y) => x + y) / pool.length;
  assert(Object.keys(asks).length === pool.length, 'every ticket was asked');
  assert(ok / all > 0.75 && known > 0.75 && per < 10, `recall ${ok}/${all}, known ${known}, asks per ticket ${per}`);
  console.log(`simulated learner: recall ${Math.round(ok * 100 / all)}%, still knows ${Math.round(known * 100)}% on day 60, ${per.toFixed(1)} asks per ticket`);
}

const daily = {};
for (let i = 0; i < GOAL; i++) tally(daily, 100);
assert.deepEqual(dailyView(daily, 100), { count: GOAL, streak: 1 });
assert.deepEqual(dailyView(daily, 101), { count: 0, streak: 1 }); // still alive the next day
for (let i = 0; i < GOAL; i++) tally(daily, 101);
assert.equal(daily.streak, 2);
tally(daily, 103);                   // skipped a day
assert.deepEqual(dailyView(daily, 103), { count: 1, streak: 0 });

// another goal: a streak survives the change, and a lower goal counts as soon as it is passed
const g2 = {};
for (let i = 0; i < GOAL; i++) tally(g2, 200);
for (let i = 0; i < 39; i++) tally(g2, 201, 40);
assert.deepEqual(dailyView(g2, 201), { count: 39, streak: 1 }); tally(g2, 201, 40); assert.equal(g2.streak, 2);
tally(g2, 201, 40); assert.equal(g2.streak, 2);
for (let i = 0; i < 25; i++) tally(g2, 202, 40);
tally(g2, 202, 20); assert.equal(g2.streak, 3);
assert.deepEqual(dailyView({ day: 50, count: 5, streak: 4 }, 50), { count: 5, streak: 4 });   // saved before met existed
assert.deepEqual(dailyView({ day: 50, count: 5, streak: 4 }, 51), { count: 0, streak: 0 });
assert.deepEqual(dailyView({ day: 50, count: 20, streak: 4 }, 51), { count: 0, streak: 4 });

const all = Array.from({ length: 100 }, (_, i) => ({ id: i, a: ['x', 'y', 'z'] }));
assert(passChance(all, {}) < 0.001);
assert(passChance(all, Object.fromEntries(all.map(t => [t.id, 5]))) > 0.9);
const mock = wrong => ({ done: 30, wrong });
assert.equal(readyStreak([]), 0);
assert.equal(readyStreak([mock(4), mock(3), mock(0), mock(2)]), 3);
assert.equal(readyStreak([mock(1), mock(1), mock(5)]), 0);      // a 25/30 pass is not ready
assert.equal(readyStreak([mock(1), { done: 12, wrong: 0 }]), 0); // timed out
assert(passChance(all, { 1: 3 }, 30, 5) > passChance(all, { 1: 3 }, 30, 3));
const five = Object.fromEntries(all.map(t => [t.id, 5]));
assert(passChance(all, five, 30, 5, { 30: [10, 20] }) < 0.01);                               // measured recall beats the guess
assert.equal(passChance(all, five, 30, 5, { 30: [9, 19] }), passChance(all, five, 30, 5)); // too few answers to trust
console.log('srs ok');

{ // a ticket answered right whenever it is due shows as 🌱 at once and as learned on day 5 (1 + 3 days later)
  const t = { id: 1 }, boxes = {}, due = {}, state = [];
  for (let day = 100; day < 105; day++) { const q = buildQueue([t], boxes, Math.random, due, day); if (q.length) grade(q, boxes, true, due, day); state.push(boxes[1] >= MASTERED ? 'learned' : inProgress([t], boxes)); }
  assert.deepEqual(state, [1, 1, 1, 1, 'learned']);
}

{ // history: right and wrong per day, and what each answer did
  const h = {}, boxes = {}, due = {}, t = { id: 7 };
  for (const [day, ok] of [[100, true], [100, true], [101, false], [101, true]]) { const from = boxes[7] ?? 0; grade([t], boxes, ok, due, day); log(h, 7, ok, from, boxes[7], due[7], day); }
  assert.deepEqual([h.days, totals(h), h.last.map(effect)], [{ 100: [2, 0], 101: [1, 1] }, [3, 1], ['up', 'early', 'wrong', 'up']]);
  for (let i = 0; i < KEEP + 5; i++) log(h, i, true, 0, 1, 103, 102);
  assert.deepEqual([h.last.length, h.days[102][0]], [KEEP, KEEP + 5]); // only the list is cut, never the counts
}

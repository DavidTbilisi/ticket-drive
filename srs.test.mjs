// node srs.test.mjs — spaced repetition, daily goal and pass chance
import assert from 'node:assert/strict';
import { buildQueue, grade, dueCount, tally, dailyView, passChance, readyStreak, GOAL } from './srs.js';

const T = [1, 2, 3, 4, 5].map(id => ({ id }));
const boxes = { 1: 4, 2: 0, 3: 2 }, due = { 1: 99, 3: 10 }; // day 10: 3 is due, 1 is not
let q = buildQueue(T, boxes, () => 0.5, due, 10);
assert.deepEqual(q.map(t => t.id), [3, 2, 4, 5, 1]); // due review, new/missed, not due yet
assert.equal(dueCount(T, boxes, due, 10), 1);

grade(q, boxes, true, due, 10);      // 3 right -> box 3, due in 7 days
assert.equal(boxes[3], 3); assert.equal(due[3], 17);
grade(q, boxes, false, due, 10);     // 2 wrong -> box 0, due today, back after 3 others
assert.deepEqual(q.map(t => t.id), [4, 5, 1, 2]);
assert.equal(due[2], 10);
for (let i = 0; i < 9; i++) { q.unshift({ id: 9 }); grade(q, boxes, true, due, 10); }
assert.equal(boxes[9], 5); assert.equal(due[9], 40); // capped at box 5, 30 days

const daily = {};
for (let i = 0; i < GOAL; i++) tally(daily, 100);
assert.deepEqual(dailyView(daily, 100), { count: GOAL, streak: 1 });
assert.deepEqual(dailyView(daily, 101), { count: 0, streak: 1 }); // still alive the next day
for (let i = 0; i < GOAL; i++) tally(daily, 101);
assert.equal(daily.streak, 2);
tally(daily, 103);                   // skipped a day
assert.deepEqual(dailyView(daily, 103), { count: 1, streak: 0 });

const all = Array.from({ length: 100 }, (_, i) => ({ id: i, a: ['x', 'y', 'z'] }));
assert(passChance(all, {}) < 0.001);
assert(passChance(all, Object.fromEntries(all.map(t => [t.id, 5]))) > 0.9);
const mock = wrong => ({ done: 30, wrong });
assert.equal(readyStreak([]), 0);
assert.equal(readyStreak([mock(4), mock(3), mock(0), mock(2)]), 3);
assert.equal(readyStreak([mock(1), mock(1), mock(5)]), 0);      // a 25/30 pass is not ready
assert.equal(readyStreak([mock(1), { done: 12, wrong: 0 }]), 0); // timed out
assert(passChance(all, { 1: 3 }, 30, 5) > passChance(all, { 1: 3 }, 30, 3));
console.log('srs ok');

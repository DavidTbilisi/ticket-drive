import assert from 'node:assert/strict';
import { buildQueue, grade } from './srs.js';

const T = [1, 2, 3, 4, 5].map(id => ({ id }));
const boxes = { 1: 4, 2: 0, 3: 2 };
const q = buildQueue(T, boxes, () => 0.5);
assert.deepEqual(q.map(t => t.id), [2, 4, 5, 3, 1]);

grade(q, boxes, false);              // 2 wrong -> back after 3 others
assert.deepEqual(q.map(t => t.id), [4, 5, 3, 2, 1]);
assert.equal(boxes[2], 0);
grade(q, boxes, true);               // 4 right -> box 1, removed
assert.equal(boxes[4], 1);
assert.equal(q.length, 4);
for (let i = 0; i < 9; i++) { q.unshift({ id: 9 }); grade(q, boxes, true); }
assert.equal(boxes[9], 5);           // capped
console.log('srs ok');

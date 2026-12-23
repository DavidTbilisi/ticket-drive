// node progress.test.mjs — backup round trip, bad files rejected, mistakes list
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = {
  getItem: k => store.get(k) ?? null, removeItem: k => store.delete(k), setItem: (k, v) => store.set(k, String(v)),
  key: i => [...store.keys()][i], get length() { return store.size; },
};
// Object.keys(localStorage) in a browser lists the stored keys; mimic that
globalThis.localStorage = new Proxy(globalThis.localStorage, { ownKeys: () => [...store.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
store.set('td-boxes', '{"6":3,"8":0}'); store.set('td-due', '{"6":99999,"8":99999}');
const { answer, exportAll, importAll, mistakes, misses, history, recheck, startLearn, learn, boxes, due } = await import('./progress.js');

const T = [{ id: 1 }, { id: 2 }, { id: 3 }];
startLearn([{ id: 6, g: 7 }, { id: 9, g: 9 }]);
answer([T[0]], false); answer([T[1]], true);
assert.deepEqual(mistakes(T).map(t => t.id), [1]);           // 1 wrong, 2 right, 3 unseen
answer([T[0]], false); assert.deepEqual(misses, { 1: 2 });    // wrong answers are counted per ticket
assert.deepEqual([Object.values(history.days), JSON.parse(store.get('td-history')).last.length], [[[1, 2]], 3]);

// tickets shown after a road mistake are not asked today: new, missed and due ones tomorrow; a known one keeps box and due day
const day = due[1]; boxes[4] = 4; due[4] = day + 14; boxes[5] = 2; due[5] = day;
store.set('td-boxes', JSON.stringify(boxes)); store.set('td-due', JSON.stringify(due));
recheck([1, 3, 4, 5].map(id => ({ id })));
assert.deepEqual([1, 3, 4, 5].map(id => [due[id] - day, boxes[id]]), [[1, 0], [1, 0], [14, 4], [1, 2]]);
assert.deepEqual(mistakes([...T, { id: 4 }]).map(t => t.id), []);
// a group answered before measuring began counts as known; box 0 saved with a far due day (old road mistakes) comes back tomorrow
assert.deepEqual([learn.groups[7], due[8]], [1, day + 1]);

// another tab saved ticket 20 meanwhile: answering here keeps it
store.set('td-boxes', JSON.stringify({ ...boxes, 20: 3 })); store.set('td-daily', JSON.stringify({ day, count: 9, streak: 2 }));
answer([{ id: 21 }], true);
const kept = JSON.parse(store.get('td-boxes'));
assert.deepEqual([kept[20], kept[21], JSON.parse(store.get('td-daily')).count], [3, 1, 10]);

const backup = exportAll();
store.clear(); store.set('other-app', 'x'); store.set('td-newer', '1'); store.set('td-wheel', '2');
importAll(backup);
assert.ok(JSON.parse(store.get('td-boxes'))[2] === 1);
assert.ok(!JSON.parse(backup)['other-app']);
assert.deepEqual([store.get('td-newer'), store.get('td-wheel'), store.get('other-app')], [undefined, '2', 'x']); // leftovers go, this device's wheel stays
for (const bad of ['{}', '[]', '{"evil":"1"}', '{"td-boxes":5}', '{"td-boxes":"{oops"}']) assert.throws(() => importAll(bad));
console.log('progress ok');

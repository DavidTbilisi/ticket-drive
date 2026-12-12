// node progress.test.mjs — backup round trip, bad files rejected, mistakes list
import assert from 'node:assert/strict';
const store = new Map();
globalThis.localStorage = {
  getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)),
  key: i => [...store.keys()][i], get length() { return store.size; },
};
// Object.keys(localStorage) in a browser lists the stored keys; mimic that
globalThis.localStorage = new Proxy(globalThis.localStorage, { ownKeys: () => [...store.keys()], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) });
const { answer, exportAll, importAll, mistakes, misses } = await import('./progress.js');

const T = [{ id: 1 }, { id: 2 }, { id: 3 }];
answer([T[0]], false); answer([T[1]], true);
assert.deepEqual(mistakes(T).map(t => t.id), [1]);           // 1 wrong, 2 right, 3 unseen
answer([T[0]], false); assert.deepEqual(misses, { 1: 2 });    // wrong answers are counted per ticket

const backup = exportAll();
store.clear(); store.set('other-app', 'x');
importAll(backup);
assert.ok(JSON.parse(store.get('td-boxes'))[2] === 1);
assert.ok(!JSON.parse(backup)['other-app']);
for (const bad of ['{}', '[]', '{"evil":"1"}', '{"td-boxes":5}', '{"td-boxes":"{oops"}']) assert.throws(() => importAll(bad));
console.log('progress ok');

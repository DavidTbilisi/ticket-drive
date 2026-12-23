// node tools/group.mjs — writes `g` into tickets.json: tickets with the same g are similar and are asked together (srs.js buildQueue).
// Similar = same topic and close wording of question + right answer (cosine over tf-idf letter trigrams), at most MAX per group.
import { readFileSync, writeFileSync } from 'node:fs';
const MAX = 4, MIN = 0.35, file = new URL('../tickets.json', import.meta.url);
const tickets = JSON.parse(readFileSync(file));

const grams = t => {
  const s = ` ${t.q} ${t.a[t.c]} `.replace(/[^\p{L}\p{N}]+/gu, ' '), m = new Map();
  for (let i = 0; i < s.length - 2; i++) m.set(s.slice(i, i + 3), (m.get(s.slice(i, i + 3)) ?? 0) + 1);
  return m;
};
const vec = tickets.map(grams), df = new Map();
for (const m of vec) for (const k of m.keys()) df.set(k, (df.get(k) ?? 0) + 1);
for (const m of vec) {
  for (const [k, n] of m) m.set(k, (1 + Math.log(n)) * Math.log(tickets.length / df.get(k)));
  const len = Math.hypot(...m.values());
  for (const [k, w] of m) m.set(k, w / len);
}
const sim = (a, b) => { let s = 0; for (const [k, w] of vec[a]) s += w * (vec[b].get(k) ?? 0); return s; };

// average-link clustering inside each topic: join the closest two groups until none is close enough
const groups = []; // lists of indexes into tickets
for (const cat of new Set(tickets.map(t => t.cat))) {
  const c = tickets.flatMap((t, i) => t.cat === cat ? [[i]] : []);
  const S = new Map(c.flatMap(([a]) => c.map(([b]) => [`${a},${b}`, sim(a, b)])));
  for (;;) {
    let top = MIN, pair;
    for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) {
      if (c[i].length + c[j].length > MAX) continue;
      const s = c[i].reduce((s, a) => s + c[j].reduce((s, b) => s + S.get(`${a},${b}`), 0), 0) / (c[i].length * c[j].length);
      if (s > top) { top = s; pair = [i, j]; }
    }
    if (!pair) break;
    c[pair[0]].push(...c.splice(pair[1], 1)[0]);
  }
  groups.push(...c);
}
// leftovers of one topic that ask the very same question about different pictures belong together too
const single = new Map();
for (const c of groups.filter(c => c.length === 1)) {
  const t = tickets[c[0]], k = `${t.cat}|${t.q.trim()}`, first = single.get(k);
  if (first && first.length < MAX) first.push(c.pop()); else single.set(k, c);
}
for (const t of tickets) delete t.g;
for (const c of groups) if (c.length > 1) for (const i of c) tickets[i].g = Math.min(...c.map(k => tickets[k].id));
if (process.argv.includes('--dry')) for (const c of groups) console.log(c.length, tickets[c[0]].cat, c.map(i => `\n   #${tickets[i].id} ${tickets[i].q.slice(0, 130)} => ${tickets[i].a[tickets[i].c].slice(0, 80)}`).join(''));
else writeFileSync(file, JSON.stringify(tickets));
const sizes = groups.reduce((m, c) => (m[c.length] = (m[c.length] ?? 0) + 1, m), {});
console.log('group sizes', sizes);

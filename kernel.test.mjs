// node kernel.test.mjs — answer shapes and the principle each ticket gets
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { shape, principle, exception, CLUSTER } from './kernel.js';

const T = (a, c = 0, cat = 'მოძრაობის უსაფრთხოება', img = '') => ({ a, c, cat, img });
assert.equal(shape(T(['მძღოლს ეკრძალება', 'მძღოლს აქვს უფლება'])), 's1-polar');
assert.equal(shape(T(['I', 'მხოლოდ II', 'I და III'])), 's2-roman');
assert.equal(shape(T(['მხოლოდ ა', 'როგორც ა, ასევე ბ', 'ბ'])), 's3-only-incl');
assert.equal(shape(T(['50 კმ/სთ', 'სხვა', 'მესამე'])), 's6-numeric');
assert.equal(shape(T(['ა', 'ბ', 'გ'])), 's7-free');
assert.match(principle(T(['ა', 'ბ', 'გ'], 0, 'ეკო-მართვა')), /^P11/);
assert.match(principle(T(['მხოლოდ ა', 'ყველა'], 1, 'მოძრაობის უსაფრთხოება', 'x.jpg')), /^E1/); // a figure cancels P2
assert.match(principle(T(['ა', 'ბ', 'გ'], 0, 'ამკრძალავი ნიშნები')), /^P9/);   // sign topics fall back to shape grammar
assert.equal(principle(T(['ა', 'ბ', 'გ'])), '');

const tickets = JSON.parse(readFileSync(new URL('./tickets.json', import.meta.url)));
assert(tickets.every(t => CLUSTER[t.cat]), 'every topic has a cluster');
const n = tickets.filter(t => principle(t)).length;
assert(n > 800, `principle for ${n} tickets`);
// tickets that go against their own hint are marked
assert(exception(T(['არ აქვს უფლება', 'აქვს უფლება'], 1)) && !exception(T(['არ აქვს უფლება', 'აქვს უფლება'], 0)));
assert(exception(T(['ნებისმიერ შემთხვევაში', 'მხოლოდ ღამით'], 1)) && !exception(T(['ნებისმიერ შემთხვევაში', 'მხოლოდ ღამით'], 0)));
const ex = tickets.filter(exception).length;
assert(ex > 50 && ex < 150, `${ex} exceptions`);
console.log(`${ex} exceptions to their hint; kernel ok: principle for ${n}/${tickets.length} tickets`);

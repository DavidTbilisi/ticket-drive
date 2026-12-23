// Saved learning state shared by ticket mode and the games (localStorage). Logic lives in srs.js.
import { grade, tally, measure, log, today, GOAL } from './srs.js';
import { record, signsOf } from './signs.js';

const load = (k, empty) => JSON.parse(localStorage.getItem(k) || 'null') ?? empty;
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
export const boxes = load('td-boxes', {}), due = load('td-due', {}), daily = load('td-daily', {}), exams = load('td-exams', []), signStats = load('td-signs', {});
export const learn = load('td-learn', {}); // is learning happening? see measure() in srs.js
export const misses = load('td-misses', {}); // ticket id → wrong answers ever, so tickets missed more come back more
export const history = load('td-history', {}); // right and wrong answers per day and the latest ones, see log() in srs.js

// another tab, or a page left with Back, may have saved newer progress: take it over before every change, or it would be overwritten
const STATE = { 'td-boxes': boxes, 'td-due': due, 'td-daily': daily, 'td-exams': exams, 'td-signs': signStats, 'td-learn': learn, 'td-misses': misses, 'td-history': history };
function sync() {
  for (const [k, live] of Object.entries(STATE)) {
    const saved = load(k, null);
    if (!saved) continue;
    if (Array.isArray(live)) live.length = 0; else for (const p in live) delete live[p];
    Object.assign(live, saved);
  }
}

// saves from before td-learn: road mistakes put tickets in box 0 but left the old due day, which would hide them for weeks
for (const id in due) if (!boxes[id]) due[id] = Math.min(due[id], today() + 1);
save('td-due', due); // saved now, or "tomorrow" would move every day
// call once per page: groups answered before measuring began are not "first of a group" any more
export function startLearn(tickets) {
  learn.groups ??= Object.fromEntries(tickets.filter(t => t.g && t.id in boxes).map(t => [t.g, 1]));
  save('td-learn', learn);
}

// answers per day, chosen in the hub
export const goal = () => daily.goal ?? GOAL;
export function setGoal(n) { sync(); daily.goal = n; save('td-daily', daily); }

// grades the head of the queue, counts it toward today's goal and saves everything
export function answer(queue, ok) {
  sync();
  for (const c of signsOf(queue[0].id)) record(signStats, c, ok); // a ticket answer also counts for the signs in its picture
  save('td-signs', signStats);
  if (!ok) { misses[queue[0].id] = (misses[queue[0].id] ?? 0) + 1; save('td-misses', misses); }
  measure(learn, queue[0], boxes, ok, due); save('td-learn', learn);
  const { id } = queue[0], from = boxes[id] ?? 0;
  grade(queue, boxes, ok, due); tally(daily, undefined, goal());
  log(history, id, ok, from, boxes[id], due[id]); save('td-history', history);
  save('td-boxes', boxes); save('td-due', due); save('td-daily', daily);
}

// backup file: every td-* key, so progress can move to another browser or phone
export const exportAll = () => JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('td-')).map(k => [k, localStorage.getItem(k)])));
export function importAll(text) {
  const data = JSON.parse(text);
  const ok = data && typeof data === 'object' && Object.entries(data).every(([k, v]) => k.startsWith('td-') && typeof v === 'string' && JSON.parse(v) !== undefined);
  if (!ok || !Object.keys(data).length) throw new Error('not a Ticket Drive backup');
  // an older backup lacks newer keys: leftovers would mix with it (td-wheel belongs to this device)
  for (const k of Object.keys(localStorage)) if (k.startsWith('td-') && k !== 'td-wheel') localStorage.removeItem(k);
  for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
}

// tickets whose last answer was wrong (a wrong answer leaves box 0 with a due date), plus yesterday's road mistakes
export const mistakes = tickets => tickets.filter(t => due[t.id] <= today() && !boxes[t.id]);

// a road mistake showed these tickets with their answers: ask none of them today, new and missed ones tomorrow; known ones keep box and due day
export function recheck(tickets) {
  sync();
  for (const t of tickets) { due[t.id] = Math.max(due[t.id] ?? 0, today() + 1); boxes[t.id] ??= 0; }
  save('td-due', due); save('td-boxes', boxes);
}

export function saveExam(result) { sync(); exams.push(result); save('td-exams', exams.slice(-50)); }
export function recordSign(code, ok) { sync(); record(signStats, code, ok); save('td-signs', signStats); }

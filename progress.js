// Saved learning state shared by ticket mode and the games (localStorage). Logic lives in srs.js.
import { grade, tally } from './srs.js';

const load = (k, empty) => JSON.parse(localStorage.getItem(k) || 'null') ?? empty;
const save = (k, v) => localStorage.setItem(k, JSON.stringify(v));
export const boxes = load('td-boxes', {}), due = load('td-due', {}), daily = load('td-daily', {}), exams = load('td-exams', []);

// grades the head of the queue, counts it toward today's goal and saves everything
export function answer(queue, ok) {
  grade(queue, boxes, ok, due); tally(daily);
  save('td-boxes', boxes); save('td-due', due); save('td-daily', daily);
}

// backup file: every td-* key, so progress can move to another browser or phone
export const exportAll = () => JSON.stringify(Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('td-')).map(k => [k, localStorage.getItem(k)])));
export function importAll(text) {
  const data = JSON.parse(text);
  const ok = data && typeof data === 'object' && Object.entries(data).every(([k, v]) => k.startsWith('td-') && typeof v === 'string' && JSON.parse(v) !== undefined);
  if (!ok || !Object.keys(data).length) throw new Error('not a Ticket Drive backup');
  for (const [k, v] of Object.entries(data)) localStorage.setItem(k, v);
}

// tickets whose last answer was wrong (a wrong answer leaves box 0 with a due date)
export const mistakes = tickets => tickets.filter(t => due[t.id] != null && !boxes[t.id]);

export function saveExam(result) { exams.push(result); save('td-exams', exams.slice(-50)); }

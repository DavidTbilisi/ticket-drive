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

export function saveExam(result) { exams.push(result); save('td-exams', exams.slice(-50)); }

// Spaced repetition: Leitner boxes 0..5 per ticket id plus the day each ticket is due again. Pure; srs.test.mjs checks it.
export const MASTERED = 3, GOAL = 20; // box >= MASTERED counts as learned; GOAL = answers per day for the streak
export const INTERVAL = [0, 1, 3, 7, 14, 30]; // days until a ticket in box n comes back

// local day number (days since 1970 in the user's time zone)
export const today = (now = Date.now()) => Math.floor((now - new Date(now).getTimezoneOffset() * 6e4) / 864e5);

// Due reviews first (lowest box first), then new or missed tickets, then tickets not due yet (soonest first).
export function buildQueue(tickets, boxes, rnd = Math.random, due = {}, day = today()) {
  const rank = t => {
    const b = boxes[t.id] ?? 0, d = due[t.id] ?? 0;
    return b > 0 && d <= day ? [0, b] : b === 0 ? [1, 0] : [2, d];
  };
  return tickets
    .map(t => [...rank(t), rnd(), t])
    .sort((x, y) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2])
    .map(x => x[3]);
}

// Removes the head ticket and schedules it; a wrong one comes back after 3 others and is due today.
export function grade(queue, boxes, ok, due = {}, day = today()) {
  const t = queue.shift();
  boxes[t.id] = ok ? Math.min((boxes[t.id] ?? 0) + 1, 5) : 0;
  due[t.id] = day + INTERVAL[boxes[t.id]];
  if (!ok) queue.splice(3, 0, t);
}

export const dueCount = (tickets, boxes, due, day = today()) =>
  tickets.filter(t => (boxes[t.id] ?? 0) > 0 && (due[t.id] ?? 0) <= day).length;

// Daily goal: daily = { day, count, streak }. streak = days in a row with GOAL answers.
export function tally(daily, day = today()) {
  if (daily.day !== day) {
    if (daily.day !== day - 1 || daily.count < GOAL) daily.streak = 0;
    daily.day = day; daily.count = 0;
  }
  if (++daily.count === GOAL) daily.streak = (daily.streak ?? 0) + 1;
}
export const dailyView = (daily, day = today()) => ({
  count: daily.day === day ? daily.count : 0,
  streak: daily.day === day || (daily.day === day - 1 && daily.count >= GOAL) ? daily.streak ?? 0 : 0,
});

// Exam bar: sa.gov.ge passes at 25/30 (5 wrong); book the real exam after 3 mock exams in a row at 27/30 or better,
// a 2-question buffer against a different random 30 (Neural-OS wiki, georgian-driving-exam-b-drill-ladder rung 8).
export const EXAM_N = 30, PASS_WRONG = 5, READY_WRONG = 3, READY_RUN = 3;
// mock exams ending the list that are complete with at most READY_WRONG wrong
export function readyStreak(exams) {
  let n = exams.length;
  while (n > 0 && exams[n - 1].done === EXAM_N && exams[n - 1].wrong <= READY_WRONG) n--;
  return exams.length - n;
}

// Chance to pass an exam of n random tickets with at most maxWrong mistakes. A rough guess from the boxes:
// unseen tickets are a guess among the answers, learned ones are almost always right.
const P_RIGHT = [0.5, 0.7, 0.8, 0.9, 0.95, 0.97];
export function passChance(tickets, boxes, n = 30, maxWrong = 3) {
  const q = tickets.reduce((s, t) => s + 1 - (t.id in boxes ? P_RIGHT[boxes[t.id]] : 1 / t.a.length), 0) / tickets.length;
  let p = 0, c = 1; // c = n choose k
  for (let k = 0; k <= maxWrong; k++) { p += c * q ** k * (1 - q) ** (n - k); c = c * (n - k) / (k + 1); }
  return p;
}

// Spaced repetition: Leitner boxes 0..7 per ticket id plus the day each ticket is due again. Pure; srs.test.mjs checks it.
export const MASTERED = 3, GOAL = 20; // box >= MASTERED counts as learned; GOAL = answers per day for the streak unless another goal is chosen
// goal → about how many days until 90% of the tickets are learned (simulated learner, see README)
export const PACE = { 20: 590, 40: 235, 60: 145, 80: 100, 150: 46 };
// answered right last time, but not on enough days yet: progress you can see before the first ticket is learned (day 5 at the earliest)
export const inProgress = (list, boxes) => list.filter(t => boxes[t.id] > 0 && boxes[t.id] < MASTERED).length;
export const INTERVAL = [0, 1, 3, 7, 14, 30, 60, 120]; // days until a ticket in box n comes back; with 30 as the last step 1083 tickets need 36 reviews a day forever

// local day number (days since 1970 in the user's time zone)
export const today = (now = Date.now()) => Math.floor((now - new Date(now).getTimezoneOffset() * 6e4) / 864e5);

// a ticket answered before that is up for review; box 0 with a due day = the last answer was wrong
const answered = (t, boxes, due) => (boxes[t.id] ?? 0) > 0 || due[t.id] != null;
const isDue = (t, boxes, due, day) => answered(t, boxes, due) && (due[t.id] ?? 0) <= day;

// What to ask now: missed tickets first (most-missed first), then due reviews (lowest box first), then new tickets,
// started groups before fresh ones. Similar tickets (same t.g, from tools/group.mjs) that are up now stand together.
// Tickets not due yet are left out, so an empty queue means "done for today".
export function buildQueue(tickets, boxes, rnd = Math.random, due = {}, day = today(), misses = {}) {
  const group = t => t.g ?? t.id;
  const started = new Set(tickets.filter(t => answered(t, boxes, due)).map(group));
  const rank = t => !answered(t, boxes, due) ? [1, started.has(group(t)) ? 0 : 1]
    : [0, boxes[t.id] ? boxes[t.id] : -(misses[t.id] ?? 1)];
  const blocks = new Map(); // tier + group → its tickets and best rank
  for (const t of tickets) {
    if (answered(t, boxes, due) && !isDue(t, boxes, due, day)) continue;
    const [tier, r] = rank(t), k = `${tier}:${group(t)}`;
    const b = blocks.get(k) ?? blocks.set(k, { tier, best: r, tie: rnd(), list: [] }).get(k);
    b.best = Math.min(b.best, r); b.list.push([r, rnd(), t]);
  }
  return [...blocks.values()].sort((x, y) => x.tier - y.tier || x.best - y.best || x.tie - y.tie)
    .flatMap(b => b.list.sort((x, y) => x[0] - y[0] || x[1] - y[1]).map(x => x[2]));
}

// Removes the head ticket and schedules it; a wrong one comes back after 3 others and is due today.
// A right answer before the due day changes nothing: only remembering after the wait moves a ticket up.
export function grade(queue, boxes, ok, due = {}, day = today()) {
  const t = queue.shift();
  if (ok && answered(t, boxes, due) && !isDue(t, boxes, due, day)) return;
  boxes[t.id] = ok ? Math.min((boxes[t.id] ?? 0) + 1, INTERVAL.length - 1) : 0;
  due[t.id] = day + INTERVAL[boxes[t.id]];
  if (!ok) queue.splice(3, 0, t);
}

// Every answer: days = { day: [right, wrong] }, last = the newest [day, id, right 1/0, box before, box after, due day after]
export const KEEP = 200;
export function log(history, id, ok, from, to, back, day = today()) {
  ((history.days ??= {})[day] ??= [0, 0])[ok ? 0 : 1]++;
  history.last = [...history.last ?? [], [day, id, ok ? 1 : 0, from, to, back]].slice(-KEEP);
}
export const totals = history => Object.values(history.days ?? {}).reduce(([a, b], [r, w]) => [a + r, b + w], [0, 0]);
// what an answer did: 'wrong' = back to the start, 'early' = right but before its day, so not counted, 'up' = one step further
export const effect = ([, , ok, from, to]) => !ok ? 'wrong' : from === to && to < INTERVAL.length - 1 ? 'early' : 'up';

export const dueCount = (tickets, boxes, due, day = today()) => tickets.filter(t => isDue(t, boxes, due, day)).length;
// days until the next review, null when nothing is scheduled
export function nextReview(tickets, boxes, due, day = today()) {
  const d = tickets.filter(t => answered(t, boxes, due)).map(t => due[t.id] ?? 0);
  return d.length ? Math.max(0, Math.min(...d) - day) : null;
}

// Is learning happening? Counts only answers that prove something, as [right, all]. Call before grade().
//   first / similar: first try at a new ticket, before / after answering another ticket of its group (is the rule learned, not the ticket?)
//   1, 3, 7, … 120: a due review after that many days (is it remembered?)
export const RECENT = 50; // the verdict looks at this many latest reviews, so progress shows
export function measure(learn, t, boxes, ok, due = {}, day = today()) {
  const seen = learn.groups ??= {};
  const k = isDue(t, boxes, due, day) ? boxes[t.id] && INTERVAL[boxes[t.id]] : !(t.id in boxes) && t.g && (seen[t.g] ? 'similar' : 'first');
  if (k) { const s = learn[k] ??= [0, 0]; s[0] += ok ? 1 : 0; s[1]++; }
  if (k > 0) learn.last = [...learn.last ?? [], ok ? 1 : 0].slice(-RECENT);
  if (t.g) seen[t.g] = 1;
}
// all due reviews together, [right, all]
export const recall = learn => INTERVAL.slice(1).reduce(([a, b], d) => [a + (learn[d]?.[0] ?? 0), b + (learn[d]?.[1] ?? 0)], [0, 0]);

// Daily goal: daily = { day, count, streak, met }. streak = days in a row the goal was reached, met = the last such day,
// so choosing another goal never breaks a streak. Saves without met: the streak was good through the day before, or that day itself.
const metDay = d => d.met ?? (d.count >= GOAL ? d.day : d.day - 1);
export function tally(daily, day = today(), goal = GOAL) {
  if (daily.day !== day) {
    const met = metDay(daily) || 0;
    if (met < day - 1) daily.streak = 0;
    daily.met = met; daily.day = day; daily.count = 0;
  }
  daily.met = metDay(daily);
  if (++daily.count >= goal && daily.met !== day) { daily.streak = (daily.streak ?? 0) + 1; daily.met = day; }
}
export const dailyView = (daily, day = today()) => ({
  count: daily.day === day ? daily.count : 0,
  streak: metDay(daily) >= day - 1 ? daily.streak ?? 0 : 0,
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
// unseen tickets are a guess among the answers, learned ones are almost always right. With LEARN_MIN measured answers (learn)
// the real share replaces the guess.
export const LEARN_MIN = 20;
const P_RIGHT = [0.5, 0.7, 0.8, 0.9, 0.95, 0.97, 0.97, 0.97];
export function passChance(tickets, boxes, n = 30, maxWrong = 3, learn = {}) {
  const real = (k, guess) => learn[k]?.[1] >= LEARN_MIN ? learn[k][0] / learn[k][1] : guess;
  const p = t => t.id in boxes ? (boxes[t.id] ? real(INTERVAL[boxes[t.id]], P_RIGHT[boxes[t.id]]) : P_RIGHT[0]) : real('first', 1 / t.a.length);
  const q = tickets.reduce((s, t) => s + 1 - p(t), 0) / tickets.length;
  let sum = 0, c = 1; // c = n choose k
  for (let k = 0; k <= maxWrong; k++) { sum += c * q ** k * (1 - q) ** (n - k); c = c * (n - k) / (k + 1); }
  return sum;
}

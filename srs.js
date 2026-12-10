// Leitner boxes 0..5 per ticket id. Low box = shown first. Box >= MASTERED counts as learned.
export const MASTERED = 3;

export function buildQueue(tickets, boxes, rnd = Math.random) {
  return tickets
    .map(t => [boxes[t.id] ?? 0, rnd(), t])
    .sort((a, b) => a[0] - b[0] || a[1] - b[1])
    .map(x => x[2]);
}

// Removes the head ticket; a wrong one comes back after 3 others.
export function grade(queue, boxes, ok) {
  const t = queue.shift();
  boxes[t.id] = ok ? Math.min((boxes[t.id] ?? 0) + 1, 5) : 0;
  if (!ok) queue.splice(3, 0, t);
}

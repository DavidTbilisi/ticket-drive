// Road events for free-drive mode. Pure logic (no DOM) so rules.test.mjs can check it.
export const ROAD_L = 40, ROAD_R = 360, PX_PER_KMH = 6, LIGHT_CYCLE = 9.5, RAIL_FLASH = 6;

const cat = (...c) => t => c.includes(t.cat);
// fine in points (game points, not real legal amounts), typical fine 30 = 2x the −15 needless-stop penalty: bigger fines make braking at every event outscore learning the rules; tickets = ids in tickets.json that teach the rule;
// about = more tickets for the lesson after a mistake (shortcut: matched by topic or keyword, hand-pick if lessons feel off-topic)
export const RULES = {
  light: { name: '🚦 წითელი შუქი', fine: 30, tickets: [332, 313, 331], about: cat('შუქნიშნის სიგნალები'),
    text: () => 'გაიარეთ შუქნიშნის წითელ სიგნალზე. წითელზე უნდა გაჩერდეთ „სდექ“ ხაზთან. ყვითელზე გავლა დასაშვებია მხოლოდ თუ მკვეთრი დამუხრუჭების გარეშე ვერ გაჩერდებით.' },
  stop: { name: '🛑 STOP ნიშანი', fine: 15, tickets: [133, 369], about: cat('პრიორიტეტის ნიშნები'),
    text: () => '„STOP“ ნიშანთან არ გაჩერდით. ამ ნიშანთან „სდექ“ ხაზის წინ სრული გაჩერება სავალდებულოა, მაშინაც კი, როცა გზა თავისუფალია.' },
  zebra: { name: '🚶 ქვეითთა გადასასვლელი', fine: 30, tickets: [831, 70], about: t => /ქვეით/.test(t.q),
    text: () => 'ქვეითთა გადასასვლელზე შეხვედით, როცა მასზე ქვეითი გადადიოდა. ქვეითს გზა უნდა დაუთმოთ.' },
  speed: { name: '⚠ სიჩქარე', fine: 15, tickets: [168, 573], about: cat('მოძრაობის სიჩქარე'),
    text: ev => `გადააჭარბეთ სიჩქარის შეზღუდვას: ნიშანი ${ev.limit} კმ/სთ, თქვენ — ${ev.at} კმ/სთ.` },
  park: { name: '🅿 გაჩერება აკრძალულია', fine: 15, tickets: [172, 631, 647],
    text: () => 'გაჩერდით ნიშნის „გაჩერება აკრძალულია“ მოქმედების ზონაში (ყვითელი ხაზი ბორდიურთან). აქ გაჩერება და დგომა აკრძალულია; შუქნიშანთან ან რიგში ლოდინი გაჩერებად არ ითვლება.' },
  rail: { name: '🚂 რკინიგზა', fine: 60, tickets: [702, 714, 720], about: cat('რკინიგზის გადასასვლელი'),
    text: () => 'რკინიგზის გადასასვლელზე შეხვედით მოციმციმე წითელ სიგნალზე. ეს სიგნალი კრძალავს გადასასვლელზე შესვლას.' },
  yield: { name: '🔻 გზის დათმობა', fine: 30, tickets: [132, 690, 655], about: cat('პრიორიტეტის ნიშნები', 'გზაჯვარედინის გავლა'),
    text: () => 'ნიშანი „გზა დაუთმეთ“: გზაჯვარედინზე გახვედით, როცა მთავარ გზაზე მანქანა მოდიოდა. ამ ნიშანთან მთავარ გზაზე მოძრავს გზა უნდა დაუთმოთ; გაჩერება სავალდებულო არაა, თუ გზა თავისუფალია.' },
  // patrol only: decided in traffic.js
  lights: { name: '🔦 ფარები ღამით', fine: 15, tickets: [436, 78],
    text: () => 'ბნელ დროს მოძრაობდით ჩაურთავი ფარებით. დღე-ღამის ბნელ დროს ჩართული უნდა იყოს ახლო ან შორი განათების ფარები.' },
  solid: { name: '⛔ უწყვეტი ხაზი', fine: 30, tickets: [841, 538, 571],
    text: () => 'ზოლი შეიცვალეთ უწყვეტ ხაზზე. უწყვეტი ხაზის გადაკვეთა აკრძალულია; ზოლის შეცვლა და გასწრება შეიძლება მხოლოდ იქ, სადაც ხაზი წყვეტილია.' },
};

export const pool = (r, tickets) => tickets.filter(t => r.tickets.includes(t.id) || r.about?.(t));
// free drive's 🎫 checkpoints ask every ticket that its road rules (types) and signs never teach, so free drive reaches all tickets
export function checkpointPool(tickets, types, signs) {
  const taught = new Set([...types.flatMap(k => pool(RULES[k], tickets).map(t => t.id)), ...Object.values(signs).flatMap(s => s.tickets)]);
  return tickets.filter(t => !taught.has(t.id));
}
// after a mistake: the rule's n least-shown tickets (seen = {id: times shown}), its linked tickets first on a tie
export const lesson = (r, tickets, seen, n = 2) => pool(r, tickets)
  .sort((a, b) => (seen[a.id] ?? 0) - (seen[b.id] ?? 0) || r.tickets.includes(b.id) - r.tickets.includes(a.id)).slice(0, n);

// which road event comes next: half the time a rule you broke and have not passed PRACTICE times since (debt = { type: passes still needed })
export const PRACTICE = 3;
export function nextType(types, debt, rnd = Math.random) {
  const owed = types.filter(t => debt[t] > 0), from = owed.length && rnd() < 0.5 ? owed : types;
  return from[Math.floor(rnd() * from.length)];
}
export function settle(debt, type, ok) { debt[type] = ok ? Math.max(0, (debt[type] ?? 0) - 1) : PRACTICE; }

export function spawn(type, y, rnd = Math.random) {
  const ev = { type, y, t: 0 };
  if (type === 'light') ev.t = rnd() * LIGHT_CYCLE;
  if (type === 'zebra' || type === 'rail' || type === 'yield') ev.empty = rnd() < 0.4; // no pedestrian / no train: you must look, not always brake
  if (type === 'park' || type === 'solid') ev.end = y + 360;
  if (type === 'speed') { ev.limit = rnd() < 0.5 ? 40 : 60; ev.end = y + 1800; }
  return ev;
}

export const lightColor = t => { const p = t % LIGHT_CYCLE; return p < 4 ? 'green' : p < 5.5 ? 'yellow' : 'red'; };

// Shared world state of an event: light phase, walking pedestrian, flashing rail signal, car on the main road.
export const CROSS_SPEED = 160;
export function advance(ev, dt) {
  ev.t += dt;
  if (ev.px != null) ev.px += 70 * dt;
  if (ev.cx != null) ev.cx += CROSS_SPEED * dt;
  if (ev.flash != null) ev.flash += dt;
}

const pedOnRoad = ev => ev.px != null && ev.px > ROAD_L - 10 && ev.px < ROAD_R + 10;
const railOn = ev => ev.flash != null && ev.flash < RAIL_FLASH;
const crossOn = ev => ev.cx != null && ev.cx > ROAD_L - 60 && ev.cx < ROAD_R + 10;

// Judges one car at one event. m = that car's memory for this event ({} per car+event).
// pos/prev = car front (world px) now/last frame, v = km/h.
// Returns 'fine', 'ok' (rule passed cleanly), 'waste' (full stop where nothing required it) or undefined.
export function judge(ev, m, prev, pos, v) {
  if (ev.type === 'park' || ev.type === 'lights' || ev.type === 'solid') return; // patrol only: traffic.js decides these
  const crossed = prev < ev.y && pos >= ev.y, ahead = ev.y - pos;
  if (ahead >= 0 && ahead < 150 && v === 0) m.stopped = true;
  if (ev.type === 'speed') {
    if (!m.fined && pos >= ev.y && pos < ev.end && Math.round(v) > ev.limit + 5) { m.fined = true; m.at = Math.round(v); return 'fine'; } // same rounding as the radar
    return !m.fined && prev < ev.end && pos >= ev.end ? 'ok' : undefined;
  }
  if (!crossed) return;
  if (ev.empty) return m.stopped ? 'waste' : 'ok';
  const bad = { light: lightColor(ev.t) === 'red', stop: !m.stopped, zebra: pedOnRoad(ev), rail: railOn(ev), yield: crossOn(ev) }[ev.type];
  return bad ? 'fine' : 'ok';
}

// Free drive: one car; pedestrian and train appear as the car gets close.
export function tick(ev, prev, pos, v, dt) {
  const ahead = ev.y - pos;
  if (!ev.empty && ev.type === 'zebra' && ev.px == null && ahead < 550) ev.px = ROAD_L - 20;
  if (!ev.empty && ev.type === 'rail' && ev.flash == null && ahead < 650) ev.flash = 0;
  if (!ev.empty && ev.type === 'yield' && ev.cx == null && ahead < 650) ev.cx = ROAD_L - 200;
  advance(ev, dt);
  return judge(ev, ev, prev, pos, v);
}

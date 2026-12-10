// Road events for free-drive mode. Pure logic (no DOM) so rules.test.mjs can check it.
export const ROAD_L = 40, ROAD_R = 360, PX_PER_KMH = 6, LIGHT_CYCLE = 9.5, RAIL_FLASH = 6;

// fine in points (game points, not real legal amounts); tickets = ids in tickets.json that teach the rule
export const RULES = {
  light: { name: '🚦 წითელი შუქი', fine: 100, tickets: [714, 379, 331],
    text: () => 'გაიარეთ შუქნიშნის წითელ სიგნალზე. წითელზე უნდა გაჩერდეთ „სდექ“ ხაზთან. ყვითელზე გავლა დასაშვებია მხოლოდ თუ მკვეთრი დამუხრუჭების გარეშე ვერ გაჩერდებით.' },
  stop: { name: '🛑 STOP ნიშანი', fine: 50, tickets: [133, 369],
    text: () => '„STOP“ ნიშანთან არ გაჩერდით. ამ ნიშანთან „სდექ“ ხაზის წინ სრული გაჩერება სავალდებულოა, მაშინაც კი, როცა გზა თავისუფალია.' },
  zebra: { name: '🚶 ქვეითთა გადასასვლელი', fine: 100, tickets: [15, 70],
    text: () => 'ქვეითთა გადასასვლელზე შეხვედით, როცა მასზე ქვეითი გადადიოდა. ქვეითს გზა უნდა დაუთმოთ.' },
  speed: { name: '⚠ სიჩქარე', fine: 50, tickets: [168, 573],
    text: ev => `გადააჭარბეთ სიჩქარის შეზღუდვას: ნიშანი ${ev.limit} კმ/სთ, თქვენ — ${ev.at} კმ/სთ.` },
  park: { name: '🅿 გაჩერება აკრძალულია', fine: 50, tickets: [172, 631, 647],
    text: () => 'გაჩერდით ნიშნის „გაჩერება აკრძალულია“ მოქმედების ზონაში (ყვითელი ხაზი ბორდიურთან). აქ გაჩერება და დგომა აკრძალულია; შუქნიშანთან ან რიგში ლოდინი გაჩერებად არ ითვლება.' },
  rail: { name: '🚂 რკინიგზა', fine: 200, tickets: [702, 719],
    text: () => 'რკინიგზის გადასასვლელზე შეხვედით მოციმციმე წითელ სიგნალზე. ეს სიგნალი კრძალავს გადასასვლელზე შესვლას.' },
};

export function spawn(type, y, rnd = Math.random) {
  const ev = { type, y, t: 0 };
  if (type === 'light') ev.t = rnd() * LIGHT_CYCLE;
  if (type === 'zebra' || type === 'rail') ev.empty = rnd() < 0.4; // no pedestrian / no train: you must look, not always brake
  if (type === 'park') ev.end = y + 360;
  if (type === 'speed') { ev.limit = rnd() < 0.5 ? 40 : 60; ev.end = y + 1800; }
  return ev;
}

export const lightColor = t => { const p = t % LIGHT_CYCLE; return p < 4 ? 'green' : p < 5.5 ? 'yellow' : 'red'; };

// Shared world state of an event: light phase, walking pedestrian, flashing rail signal.
export function advance(ev, dt) {
  ev.t += dt;
  if (ev.px != null) ev.px += 70 * dt;
  if (ev.flash != null) ev.flash += dt;
}

const pedOnRoad = ev => ev.px != null && ev.px > ROAD_L - 10 && ev.px < ROAD_R + 10;
const railOn = ev => ev.flash != null && ev.flash < RAIL_FLASH;

// Judges one car at one event. m = that car's memory for this event ({} per car+event).
// pos/prev = car front (world px) now/last frame, v = km/h.
// Returns 'fine', 'ok' (rule passed cleanly), 'waste' (full stop where nothing required it) or undefined.
export function judge(ev, m, prev, pos, v) {
  if (ev.type === 'park') return; // patrol only: traffic.js knows which stops are on purpose
  const crossed = prev < ev.y && pos >= ev.y, ahead = ev.y - pos;
  if (ahead >= 0 && ahead < 150 && v === 0) m.stopped = true;
  if (ev.type === 'speed') {
    if (!m.fined && pos >= ev.y && pos < ev.end && Math.round(v) > ev.limit + 5) { m.fined = true; m.at = Math.round(v); return 'fine'; } // same rounding as the radar
    return !m.fined && prev < ev.end && pos >= ev.end ? 'ok' : undefined;
  }
  if (!crossed) return;
  if (ev.empty) return m.stopped ? 'waste' : 'ok';
  const bad = { light: lightColor(ev.t) === 'red', stop: !m.stopped, zebra: pedOnRoad(ev), rail: railOn(ev) }[ev.type];
  return bad ? 'fine' : 'ok';
}

// Free drive: one car; pedestrian and train appear as the car gets close.
export function tick(ev, prev, pos, v, dt) {
  const ahead = ev.y - pos;
  if (!ev.empty && ev.type === 'zebra' && ev.px == null && ahead < 550) ev.px = ROAD_L - 20;
  if (!ev.empty && ev.type === 'rail' && ev.flash == null && ahead < 650) ev.flash = 0;
  advance(ev, dt);
  return judge(ev, ev, prev, pos, v);
}

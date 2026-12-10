// Road events for free-drive mode. Pure logic (no DOM) so rules.test.mjs can check it.
export const ROAD_L = 40, ROAD_R = 360, PX_PER_KMH = 6, LIGHT_CYCLE = 9.5, RAIL_FLASH = 6;

// fine in points (game points, not real legal amounts); tickets = ids in tickets.json that teach the rule
export const RULES = {
  light: { fine: 100, tickets: [714, 379, 331],
    text: () => 'გაიარეთ შუქნიშნის წითელ სიგნალზე. წითელზე უნდა გაჩერდეთ „სდექ“ ხაზთან. ყვითელზე გავლა დასაშვებია მხოლოდ თუ მკვეთრი დამუხრუჭების გარეშე ვერ გაჩერდებით.' },
  stop: { fine: 50, tickets: [133, 369],
    text: () => '„STOP“ ნიშანთან არ გაჩერდით. ამ ნიშანთან „სდექ“ ხაზის წინ სრული გაჩერება სავალდებულოა, მაშინაც კი, როცა გზა თავისუფალია.' },
  zebra: { fine: 100, tickets: [15, 70],
    text: () => 'ქვეითთა გადასასვლელზე შეხვედით, როცა მასზე ქვეითი გადადიოდა. ქვეითს გზა უნდა დაუთმოთ.' },
  speed: { fine: 50, tickets: [168, 573],
    text: ev => `გადააჭარბეთ სიჩქარის შეზღუდვას: ნიშანი ${ev.limit} კმ/სთ, თქვენ — ${ev.at} კმ/სთ.` },
  rail: { fine: 200, tickets: [702, 719],
    text: () => 'რკინიგზის გადასასვლელზე შეხვედით მოციმციმე წითელ სიგნალზე. ეს სიგნალი კრძალავს გადასასვლელზე შესვლას.' },
};

export function spawn(type, y, rnd = Math.random) {
  const ev = { type, y, t: 0 };
  if (type === 'light') ev.t = rnd() * LIGHT_CYCLE;
  if (type === 'speed') { ev.limit = rnd() < 0.5 ? 40 : 60; ev.end = y + 1800; }
  return ev;
}

export const lightColor = t => { const p = t % LIGHT_CYCLE; return p < 4 ? 'green' : p < 5.5 ? 'yellow' : 'red'; };

// Advances one event. pos/prev = car front (world px) now/last frame, v = km/h.
// Returns 'fine', 'ok' (rule passed cleanly) or undefined.
export function tick(ev, prev, pos, v, dt) {
  ev.t += dt;
  const crossed = prev < ev.y && pos >= ev.y, ahead = ev.y - pos;
  switch (ev.type) {
    case 'light': return crossed ? (lightColor(ev.t) === 'red' ? 'fine' : 'ok') : undefined;
    case 'stop':
      if (ahead >= 0 && ahead < 150 && v === 0) ev.stopped = true;
      return crossed ? (ev.stopped ? 'ok' : 'fine') : undefined;
    case 'zebra': // pedestrian starts walking once the car is close
      if (ev.px == null && ahead < 550) ev.px = ROAD_L - 20;
      if (ev.px != null) ev.px += 70 * dt;
      return crossed ? (ev.px > ROAD_L - 10 && ev.px < ROAD_R + 10 ? 'fine' : 'ok') : undefined;
    case 'rail':
      if (ev.flash == null && ahead < 650) ev.flash = 0;
      if (ev.flash != null) ev.flash += dt;
      return crossed ? (ev.flash < RAIL_FLASH ? 'fine' : 'ok') : undefined;
    case 'speed':
      if (!ev.fined && pos >= ev.y && pos < ev.end && v > ev.limit + 5) { ev.fined = true; ev.at = Math.round(v); return 'fine'; }
      return !ev.fined && prev < ev.end && pos >= ev.end ? 'ok' : undefined;
  }
}

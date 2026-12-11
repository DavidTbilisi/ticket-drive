// Patrol mode: AI cars drive through a fixed scene. Pure logic (no DOM); traffic.test.mjs runs it headless.
import { ROAD_L, ROAD_R, RAIL_FLASH, spawn, advance, judge, lightColor } from './rules.js';

export const LANES = [120, 280], PX_PER_KMH = 2.5, EXIT = 760; // slower than free drive so you can watch
const STOP_TYPES = ['light', 'stop', 'zebra', 'rail', 'yield'];
const COLORS = ['#b4c8d0', '#dba536', '#ece9dd', '#e27d72', '#8fa3b8', '#a89bc4']; // DriveLab vehicle kit: civilian, taxi, van + muted extras
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

// Two stop events on screen, sometimes inside a speed zone, a solid-line zone or at night. badRate = share of cars that break one rule.
// focus = the rule the player misses most: half the scenes are built around it and most breakers break it.
// level 0..1 (see skill): subtler violators, more cars, shorter gaps.
export function newScene({ rnd = Math.random, badRate = 0.4, focus = null, level = 0 } = {}) {
  const want = rnd() < 0.5 ? focus : null;
  const a = STOP_TYPES.includes(want) ? want : pick(STOP_TYPES, rnd), b = pick(STOP_TYPES.filter(t => t !== a), rnd);
  const events = want === 'park' || (!want && rnd() < 0.35)
    ? [spawn('park', 60, rnd), spawn(b, 470, rnd)] // no-stopping zone 60..420 below one stop event
    : [spawn(a, 240, rnd), spawn(b, 470, rnd)];
  if (want === 'speed' || rnd() < 0.5) events.push(spawn('speed', 20, rnd));
  if (want === 'solid' || rnd() < 0.3) events.push(spawn('solid', 80, rnd));
  if (want === 'lights' || rnd() < 0.25) events.push(spawn('lights', 0, rnd)); // night
  for (const ev of events) ev.empty = false; // pedestrians, trains and cross traffic come and go on their own here
  return { events, cars: [], left: 8 + Math.round(4 * level), spawnIn: 0.3, badRate, focus, level, fx: [] };
}

export const CURB = 335;

function newCar(scene, rnd) {
  const zone = scene.events.find(e => e.type === 'speed'), solid = scene.events.find(e => e.type === 'solid');
  const types = scene.events.map(e => e.type);
  const bad = rnd() < scene.badRate ? (types.includes(scene.focus) && rnd() < 0.6 ? scene.focus : pick(types, rnd)) : null;
  // in a no-stopping scene some careful drivers pull over too, but only past the zone's end
  const spot = bad === 'park' ? 120 + rnd() * 180 : scene.events.some(e => e.type === 'park') && rnd() < 0.3 ? 620 : null;
  const lane = spot != null ? LANES[1] : pick(LANES, rnd);
  let cruise = 40 + rnd() * 25;
  const over = 15 - 9 * scene.level; // speeders get closer to the limit as you improve
  if (zone) cruise = bad === 'speed' ? zone.limit + over + rnd() * over : Math.min(cruise, zone.limit - 2);
  // lane change: breakers do it on the solid line, some careful drivers where the line is dashed
  let change = null;
  if (solid && spot == null) {
    if (bad === 'solid') change = solid.y + 60 + rnd() * (solid.end - solid.y - 120);
    else if (rnd() < 0.3) change = rnd() < 0.5 ? solid.y - 50 : solid.end + 40 + rnd() * 150;
  }
  return { lane, x: lane, pos: -60, v: cruise, cruise, bad, spot, change, parked: 0, color: pick(COLORS, rnd),
           memo: new Map(), viol: [], wait: 0 };
}

const memo = (car, ev) => car.memo.get(ev) ?? car.memo.set(ev, {}).get(ev);

// Would a careful driver stop for this event now? Rule breakers ignore their rule.
function mustStop(ev, car, ahead, m) {
  if (car.bad === ev.type) return false;
  if (ev.type === 'light') { const c = lightColor(ev.t); return c === 'red' || (c === 'yellow' && ahead > 50); }
  if (ev.type === 'stop') return !m.go;
  if (ev.type === 'zebra') return ev.px != null;
  if (ev.type === 'rail') return ev.flash != null;
  if (ev.type === 'yield') return ev.cx != null && ev.cx < ROAD_R + 10;
  return false;
}

const inSolid = (scene, pos) => scene.events.find(e => e.type === 'solid' && pos >= e.y && pos < e.end);

// Moves to the other lane when it is free; a change inside a solid-line zone is a violation.
function changeLane(scene, car) {
  const other = LANES.find(l => l !== car.lane);
  if (car.v > 10 && scene.cars.every(c => c === car || c.lane !== other || Math.abs(c.pos - car.pos) > 90)) {
    const z = inSolid(scene, car.pos);
    if (z) car.viol.push({ type: 'solid', ev: z });
    car.lane = other; car.change = null;
  } else { // try again a bit later; careful drivers give up rather than cross the solid line
    car.change = car.pos + 30;
    if (!!inSolid(scene, car.change) !== (car.bad === 'solid')) car.change = null;
  }
}

// Did the breaker nearly hit the pedestrian, car or train? Shown as a crash marker.
function hit(ev, x) {
  if (ev.type === 'zebra') return Math.abs(ev.px - x) < 40;
  if (ev.type === 'yield') return Math.abs(ev.cx - x) < 60;
  if (ev.type === 'rail') { const left = -500 + (ev.flash - 1.5) * 380; return ev.flash > 1.5 && x > left && x < left + 420; }
  return false;
}

// Advances the scene. Returns the cars that drove off the top of the screen.
export function step(scene, dt, rnd = Math.random) {
  for (const ev of scene.events) {
    // a pedestrian or train starts only when no moving car is about to reach the line
    const near = scene.cars.some(c => { const a = ev.y - c.pos; return a > -5 && a < 150 && c.v > 0; });
    if (ev.type === 'zebra') { if (ev.px == null) { if (!near && rnd() < dt / 4) ev.px = ROAD_L - 20; } else if (ev.px > ROAD_R + 20) ev.px = null; }
    if (ev.type === 'rail') { if (ev.flash == null) { if (!near && rnd() < dt / 7) ev.flash = 0; } else if (ev.flash > RAIL_FLASH + 0.5) ev.flash = null; }
    if (ev.type === 'yield') { if (ev.cx == null) { if (!near && rnd() < dt / 4) ev.cx = ROAD_L - 200; } else if (ev.cx > ROAD_R + 60) ev.cx = null; }
    advance(ev, dt);
  }

  for (const car of scene.cars) {
    if (car.parked > 0) { // standing at the curb
      car.v = 0; car.braking = false;
      if ((car.parked -= dt) <= 0) car.spot = null;
      continue;
    }
    let target = car.cruise;
    for (const ev of scene.events) {
      const ahead = ev.y - car.pos, m = memo(car, ev);
      if (ev.type === 'speed' || ahead < 0 || ahead > 260) continue;
      if (ev.type === 'stop' && car.bad === 'stop') { target = Math.min(target, 15 - 10 * scene.level + ahead / 8); continue; } // rolls through, slower as you improve
      if (ev.type === 'stop' && ahead < 150 && car.wait > 1) m.go = true;
      if (mustStop(ev, car, ahead, m)) target = Math.min(target, ahead < 10 ? 0 : ahead / 4);
    }
    if (car.spot != null) { // pulling over to the curb
      const ahead = car.spot - car.pos;
      if (ahead < 200) { target = Math.min(target, ahead < 10 ? 0 : ahead / 4); car.x = car.lane + (CURB - car.lane) * Math.min(1, 1 - ahead / 200); }
    } else car.x += (car.lane - car.x) * Math.min(1, dt * 2); // back into the lane
    let lead = null; // keep a gap to the moving car ahead in the same lane
    for (const c of scene.cars) if (c !== car && c.lane === car.lane && !c.parked && c.pos > car.pos && (!lead || c.pos < lead.pos)) lead = c;
    if (lead) { const gap = lead.pos - 55 - car.pos; target = Math.min(target, gap < 15 ? 0 : gap / 3); }

    if (car.change != null && car.pos >= car.change) changeLane(scene, car);

    car.braking = target < car.v;
    car.v = car.braking ? target : Math.min(target, car.v + 25 * dt);
    car.wait = car.v === 0 ? car.wait + dt : 0;
    if (car.spot != null && car.v === 0 && car.spot - car.pos < 10) {
      car.parked = 3 + rnd() * 3; car.x = CURB;
      const zone = scene.events.find(e => e.type === 'park' && car.pos >= e.y && car.pos < e.end);
      if (zone) car.viol.push({ type: 'park', ev: zone });
    }
    const prev = car.pos;
    car.pos += car.v * PX_PER_KMH * dt;
    for (const ev of scene.events) {
      const m = memo(car, ev);
      if (ev.type === 'lights') { // counts once the car is in view
        if (car.bad === 'lights' && !m.fined && car.pos > 150) { m.fined = true; car.viol.push({ type: 'lights', ev }); }
      } else if (judge(ev, m, prev, car.pos, car.v) === 'fine') {
        car.viol.push({ type: ev.type, ev, at: m.at });
        if (hit(ev, car.x)) scene.fx.push({ x: car.x, y: ev.y, t: 1.2 });
      }
    }
  }
  for (const f of scene.fx) f.t -= dt;
  scene.fx = scene.fx.filter(f => f.t > 0);

  const gone = scene.cars.filter(c => c.pos > EXIT);
  scene.cars = scene.cars.filter(c => c.pos <= EXIT);
  scene.spawnIn -= dt;
  if (scene.left > 0 && scene.spawnIn <= 0) {
    const car = newCar(scene, rnd);
    if (scene.cars.every(c => c.lane !== car.lane || c.pos > 40)) { scene.cars.push(car); scene.left--; scene.spawnIn = (1 + rnd() * 2) * (1 - 0.4 * scene.level); }
  }
  return gone;
}

// Player level 0..1 from the all-time catch rate: 50% or less → 0, 90% or more → 1. Needs min violators first.
export function skill(stats, min = 10) {
  let c = 0, n = 0;
  for (const r of Object.values(stats)) { c += r.caught; n += r.caught + r.missed; }
  return n < min ? 0 : Math.min(1, Math.max(0, (c / n - 0.5) / 0.4));
}

// Rule with the worst miss rate. stats = { type: { caught, missed } }; rules seen fewer than min times are skipped.
export function weakest(stats, min = 1) {
  let worst = null, rate = 0;
  for (const [type, { caught, missed }] of Object.entries(stats)) {
    const n = caught + missed, r = missed / n;
    if (n < min || !missed) continue;
    if (!worst || r > rate || (r === rate && missed > stats[worst].missed)) { worst = type; rate = r; }
  }
  return worst;
}

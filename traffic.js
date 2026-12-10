// Patrol mode: AI cars drive through a fixed scene. Pure logic (no DOM); traffic.test.mjs runs it headless.
import { ROAD_L, ROAD_R, RAIL_FLASH, spawn, advance, judge, lightColor } from './rules.js';

export const LANES = [120, 280], PX_PER_KMH = 2.5, EXIT = 760; // slower than free drive so you can watch
const STOP_TYPES = ['light', 'stop', 'zebra', 'rail'];
const COLORS = ['#e67e22', '#3498db', '#ecf0f1', '#9b59b6', '#f1c40f', '#e84393'];
const pick = (arr, rnd) => arr[Math.floor(rnd() * arr.length)];

// Two stop events on screen, sometimes inside a speed zone. badRate = share of cars that break one rule.
export function newScene(rnd = Math.random, badRate = 0.4) {
  const a = pick(STOP_TYPES, rnd), b = pick(STOP_TYPES.filter(t => t !== a), rnd);
  const events = [spawn(a, 240, rnd), spawn(b, 470, rnd)];
  if (rnd() < 0.5) events.push(spawn('speed', 20, rnd));
  for (const ev of events) ev.empty = false; // pedestrians and trains come and go on their own here
  return { events, cars: [], left: 8, spawnIn: 0.3, badRate };
}

function newCar(scene, rnd) {
  const zone = scene.events.find(e => e.type === 'speed');
  const bad = rnd() < scene.badRate ? pick(scene.events.map(e => e.type), rnd) : null;
  let cruise = 40 + rnd() * 25;
  if (zone) cruise = bad === 'speed' ? zone.limit + 15 + rnd() * 15 : Math.min(cruise, zone.limit - 2);
  return { x: pick(LANES, rnd), pos: -60, v: cruise, cruise, bad, color: pick(COLORS, rnd),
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
  return false;
}

// Advances the scene. Returns the cars that drove off the top of the screen.
export function step(scene, dt, rnd = Math.random) {
  for (const ev of scene.events) {
    // a pedestrian or train starts only when no moving car is about to reach the line
    const near = scene.cars.some(c => { const a = ev.y - c.pos; return a > -5 && a < 150 && c.v > 0; });
    if (ev.type === 'zebra') { if (ev.px == null) { if (!near && rnd() < dt / 4) ev.px = ROAD_L - 20; } else if (ev.px > ROAD_R + 20) ev.px = null; }
    if (ev.type === 'rail') { if (ev.flash == null) { if (!near && rnd() < dt / 7) ev.flash = 0; } else if (ev.flash > RAIL_FLASH + 0.5) ev.flash = null; }
    advance(ev, dt);
  }

  for (const car of scene.cars) {
    let target = car.cruise;
    for (const ev of scene.events) {
      const ahead = ev.y - car.pos, m = memo(car, ev);
      if (ev.type === 'speed' || ahead < 0 || ahead > 260) continue;
      if (ev.type === 'stop' && car.bad === 'stop') { target = Math.min(target, 15 + ahead / 8); continue; } // rolls through
      if (ev.type === 'stop' && ahead < 150 && car.wait > 1) m.go = true;
      if (mustStop(ev, car, ahead, m)) target = Math.min(target, ahead < 10 ? 0 : ahead / 4);
    }
    let lead = null; // keep a gap to the car ahead in the same lane
    for (const c of scene.cars) if (c !== car && c.x === car.x && c.pos > car.pos && (!lead || c.pos < lead.pos)) lead = c;
    if (lead) { const gap = lead.pos - 55 - car.pos; target = Math.min(target, gap < 15 ? 0 : gap / 3); }

    car.braking = target < car.v;
    car.v = car.braking ? target : Math.min(target, car.v + 25 * dt);
    car.wait = car.v === 0 ? car.wait + dt : 0;
    const prev = car.pos;
    car.pos += car.v * PX_PER_KMH * dt;
    for (const ev of scene.events) {
      const m = memo(car, ev);
      if (judge(ev, m, prev, car.pos, car.v) === 'fine') car.viol.push({ type: ev.type, ev, at: m.at });
    }
  }

  const gone = scene.cars.filter(c => c.pos > EXIT);
  scene.cars = scene.cars.filter(c => c.pos <= EXIT);
  scene.spawnIn -= dt;
  if (scene.left > 0 && scene.spawnIn <= 0) {
    const car = newCar(scene, rnd);
    if (scene.cars.every(c => c.x !== car.x || c.pos > 40)) { scene.cars.push(car); scene.left--; scene.spawnIn = 1 + rnd() * 2; }
  }
  return gone;
}

// 3D view of the road on a plain 2D canvas: same world as draw.js (x 0..400, y forward), plus z = height. No library, works offline.
// Flat ground first, then everything that stands on it, far to near.
import { ROAD_L, ROAD_R, RAIL_FLASH, lightColor } from './rules.js';
import { SIGNS } from './signs.js';
import { sign, roadSign } from './draw.js';

const FAR = 1900, HAZE = [205, 211, 196], ROAD = '#454542', GRASS = '#76816c', WHITE = '#f7f2dc';
const LAMPS = { red: '#ff3b30', yellow: '#ffd60a', green: '#30d158' };
const SIGN_Z = 88;

// which view: your last choice, else 3D (top view if the device asks for less motion)
export const is3D = () => (localStorage.getItem('td-view') ?? (matchMedia('(prefers-reduced-motion: reduce)').matches ? '2d' : '3d')) === '3d';
export const setView = v => localStorage.setItem('td-view', v);

// x, y, h = where the camera is; pitch = how far it looks down (radians); f = zoom; w, H = canvas size.
// p(x, y, z) → [screen x, screen y, scale]
export function camera({ x, y, h, pitch, f, w, H, mid = H / 2 }) {
  const c = Math.cos(pitch), s = Math.sin(pitch);
  const high = h > 400; // patrol's drone
  return { x, y, h, w, H, high, signK: high ? 1.15 : 1.7, // signs are larger than life, so you can read them in time
    near: y + (40 - h * s) / c, horizon: mid - f * Math.tan(pitch),
    p(px, py, pz = 0) {
      const dy = py - y, dz = pz - h, d = Math.max(1, dy * c - dz * s), k = f / d;
      return [w / 2 + (px - x) * k, mid - (dy * s + dz * c) * k, k];
    } };
}

const rgb = {};
// colour × light, faded into the haze (0 = clear, 1 = gone)
function tint(hex, light, haze) {
  const c = rgb[hex] ??= [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
  return `rgb(${c.map((v, i) => Math.round(Math.min(255, v * light) * (1 - haze) + HAZE[i] * haze))})`;
}
const hazeAt = (cam, y) => Math.min(1, Math.max(0, (y - cam.y - 600) / (FAR - 600))) ** 1.5;

function poly(ctx, pts, fill) {
  ctx.fillStyle = fill; ctx.beginPath();
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.fill();
}
// flat shape on the ground; parts behind the camera are cut at its near edge
const flat = (ctx, cam, pts, fill) => poly(ctx, pts.map(([x, y]) => cam.p(x, Math.max(y, cam.near), 0)), fill);
const quad = (ctx, cam, x0, x1, y0, y1, fill) => { if (y1 > cam.near) flat(ctx, cam, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill); };

// a thing at x, y, turned by yaw (radians, clockwise); its boxes use local coordinates: x right, y forward, z up
function solid(ctx, cam, x, y, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), haze = hazeAt(cam, y);
  const at = (lx, ly, z) => cam.p(x + lx * c + ly * s, y - lx * s + ly * c, z);
  const face = (pts, hex, light) => {
    const q = pts.map(p => at(...p));
    let area = 0; for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; area += a[0] * b[1] - b[0] * a[1]; }
    if (area < 0) poly(ctx, q, tint(hex, light, haze)); // only faces that look at the camera
  };
  return { at, face,
    // box; ix, iy = how much the top is narrower on each side (a full half makes a pyramid)
    box(x0, x1, y0, y1, z0, z1, hex, ix = 0, iy = 0) {
      const a = [x0, y0, z0], b = [x1, y0, z0], e = [x1, y1, z0], d = [x0, y1, z0];
      const A = [x0 + ix, y0 + iy, z1], B = [x1 - ix, y0 + iy, z1], E = [x1 - ix, y1 - iy, z1], D = [x0 + ix, y1 - iy, z1];
      face([a, b, B, A], hex, .85); face([b, e, E, B], hex, .7); face([e, d, D, E], hex, .75); face([d, a, A, D], hex, .7); face([A, B, E, D], hex, 1.08);
    } };
}

// x, y = middle of the front bumper, like pos in the rules
export function car3d(ctx, cam, x, y, color, braking, yaw = 0, lights = false) {
  const cx = x - Math.sin(yaw) * 25, cy = y - Math.cos(yaw) * 25;
  if (cy < cam.near + 40) return;
  const o = solid(ctx, cam, cx, cy, yaw);
  poly(ctx, [[-20, -29], [21, -29], [21, 27], [-20, 27]].map(([a, b]) => o.at(a, b, 0)), 'rgba(0,0,0,.3)');
  for (const wx of [-17, 12]) for (const wy of [11, -21]) o.box(wx, wx + 5, wy, wy + 11, 0, 10, '#1a1a18');
  o.box(-16, 16, -25, 25, 4, 16, color, 1, 1);
  o.box(-14, 14, -20, 11, 16, 28, '#2b3034', 3, 6); // glass
  o.box(-11.5, 11.5, -14.5, 5.5, 27.5, 29, color);
  for (const s of [-1, 1]) {
    const a = s * 14, b = s * 8, [l, r] = a < b ? [a, b] : [b, a];
    o.face([[l, -25.2, 9], [r, -25.2, 9], [r, -25, 13], [l, -25, 13]], braking ? '#ff3b30' : '#8d1f18', braking ? 1.2 : 1);
    o.face([[r, 25.2, 9], [l, 25.2, 9], [l, 25, 13], [r, 25, 13]], lights ? '#fff6c8' : '#d8d8cc', 1);
  }
  o.face([[-6, -25.3, 6], [6, -25.3, 6], [6, -25.1, 9], [-6, -25.1, 9]], '#f4f4f0', 1);
}

function person(ctx, cam, x, y) {
  const o = solid(ctx, cam, x, y, Math.PI / 2), step = Math.sin(x / 7) * 7;
  poly(ctx, [[-6, -7], [6, -7], [6, 7], [-6, 7]].map(([a, b]) => o.at(a, b, 0)), 'rgba(0,0,0,.3)');
  o.box(1, 6, step - 3, step + 3, 0, 19, '#2c3e50'); o.box(-6, -1, -step - 3, -step + 3, 0, 19, '#2c3e50');
  o.box(-8, 8, -5, 5, 19, 42, '#f39c12', 1, 1);
  const [hx, hy, k] = o.at(0, 0, 49);
  ctx.fillStyle = '#e8b98a'; ctx.beginPath(); ctx.arc(hx, hy, 8 * k, 0, 7); ctx.fill();
  ctx.fillStyle = '#3b2a1e'; ctx.beginPath(); ctx.arc(hx, hy, 8 * k, Math.PI, 0); ctx.fill();
}

// something flat that faces you: draw() paints it around 0,0 in the sizes of draw.js
function board(ctx, cam, x, y, z, k, draw) {
  const [sx, sy, s] = cam.p(x, y, z);
  ctx.save(); ctx.globalAlpha = 1 - hazeAt(cam, y); ctx.translate(sx, sy); ctx.scale(s * k, s * k); draw(); ctx.restore();
}
function post(ctx, cam, x, y, draw, z = SIGN_Z) {
  solid(ctx, cam, x, y).box(-2, 2, 0, 3, 0, z, '#9a9a92');
  board(ctx, cam, x, y - 1, z, cam.signK, draw);
}
const code = c => ctx => roadSign(ctx, 0, 0, c);

function arrow(ctx, cam, x, y, d) { // painted lane arrow
  const f = pts => flat(ctx, cam, pts.map(([a, b]) => [x + a, y + b]), '#fff'), m = d === 'L' ? -1 : 1;
  f([[-3, 0], [3, 0], [3, 40], [-3, 40]]);
  if (d === 'S') return f([[-10, 40], [10, 40], [0, 66]]);
  f([[-3 * m, 34], [14 * m, 34], [14 * m, 42], [-3 * m, 42]]); f([[14 * m, 26], [14 * m, 50], [28 * m, 38]]);
}

const stopLine = (ctx, cam, y) => quad(ctx, cam, ROAD_L, ROAD_R, y - 4, y + 4, '#fff');
const crossRoad = (ctx, cam, y0, y1) => quad(ctx, cam, -3000, 3400, y0, y1, ROAD);

// what an event paints on the ground
const GROUND = {
  light(ctx, cam, { y }) { crossRoad(ctx, cam, y + 14, y + 94); stopLine(ctx, cam, y); },
  stop(ctx, cam, { y }) { crossRoad(ctx, cam, y + 14, y + 94); stopLine(ctx, cam, y); },
  zebra(ctx, cam, { y }) { for (let x = ROAD_L + 6; x < ROAD_R; x += 28) quad(ctx, cam, x, x + 16, y, y + 50, '#fff'); },
  rail(ctx, cam, { y }) {
    stopLine(ctx, cam, y);
    quad(ctx, cam, -3000, 3400, y + 30, y + 80, '#5d5a50');
    for (let x = -500; x < 900; x += 18) quad(ctx, cam, x, x + 8, y + 35, y + 75, '#6b4f2a');
    for (const r of [44, 66]) quad(ctx, cam, -3000, 3400, y + r, y + r + 4, '#c4c4c4');
  },
  yield(ctx, cam, { y }) {
    crossRoad(ctx, cam, y + 14, y + 76);
    for (let x = ROAD_L + 4; x < ROAD_R - 10; x += 22) flat(ctx, cam, [[x, y + 9], [x + 14, y + 9], [x + 7, y - 5]], '#fff');
  },
  park(ctx, cam, { y, end }) { quad(ctx, cam, ROAD_R - 6, ROAD_R, y, end, '#f1c40f'); },
  solid(ctx, cam, { y, end }) { quad(ctx, cam, 197, 203, y, end, '#fff'); },
  junction(ctx, cam, { y, sign: c }) {
    if (SIGNS[c].place === 'island') { // painted with the ground, so its own sign always stands in front of it
      quad(ctx, cam, 150, 250, y - 104, y - 100, '#a9a9a3'); quad(ctx, cam, 150, 250, y - 100, y + 60, '#dddddd');
      return quad(ctx, cam, 156, 244, y - 94, y + 54, GRASS);
    }
    crossRoad(ctx, cam, y, y + 80);
    quad(ctx, cam, 195, 205, y - 260, y, ROAD); // no centre line on the approach: three lanes
    for (const x of [147, 253]) for (let d = 0; d < 260; d += 28) quad(ctx, cam, x - 1.5, x + 1.5, y - d - 16, y - d, '#fff');
    for (const [x, d] of [[93, 'L'], [200, 'S'], [307, 'R']]) arrow(ctx, cam, x, y - 130, d);
  },
};

// what an event puts up: [y, draw] each. Signs use the real artwork; the texts are the same as in draw.js
// the light hangs over the far side of the crossing, so you still see it from the stop line; from high above it stands beside the road and hides no car
const lightX = cam => cam.high ? 380 : 282;
function stands(ctx, cam, ev) {
  const { y, end } = ev, at = (dy, draw) => [y + dy, draw], pole = (dy, draw, z) => at(dy, () => post(ctx, cam, cam.high ? 370 : 380, y + dy, () => draw(ctx), z));
  const beam = (dy, x0, x1, z0, z1, hex) => solid(ctx, cam, 0, y + dy).box(x0, x1, 0, 5, z0, z1, hex);
  switch (ev.type) {
    case 'light': { const lx0 = lightX(cam); return [at(100, () => {
      beam(100, 382, 387, 0, 172, '#6d6d68'); beam(100, lx0, 387, 167, 172, '#6d6d68'); beam(96, lx0 - 16, lx0 + 16, 96, 172, '#1b1b1a');
      ['red', 'yellow', 'green'].forEach((c, i) => {
        const on = lightColor(ev.t) === c, [lx, ly, k] = cam.p(lx0, y + 95, 159 - i * 25);
        if (on) { const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, 34 * k); g.addColorStop(0, LAMPS[c]); g.addColorStop(1, LAMPS[c] + '00'); ctx.fillStyle = g; ctx.fillRect(lx - 34 * k, ly - 34 * k, 68 * k, 68 * k); }
        ctx.fillStyle = on ? LAMPS[c] : '#3a3a38'; ctx.beginPath(); ctx.arc(lx, ly, 11 * k, 0, 7); ctx.fill();
      });
    })]; }
    case 'stop': return [pole(6, code('2.4'))];
    case 'zebra': return [pole(56, code('5.19.1')), ...(ev.px != null ? [at(25, () => person(ctx, cam, ev.px, y + 25))] : [])];
    case 'yield': return [pole(4, code('2.3')), ...(ev.cx != null ? [at(45, () => car3d(ctx, cam, ev.cx + 25, y + 45, '#c0392b', false, Math.PI / 2))] : [])];
    case 'rail': {
      const on = ev.flash != null && ev.flash < RAIL_FLASH, blink = Math.floor((ev.flash ?? 0) * 3) % 2;
      const out = [at(12, () => {
        post(ctx, cam, 380, y + 12, () => roadSign(ctx, 0, 0, '1.2'), cam.high ? 172 : 118);
        board(ctx, cam, 380, y + 10, 66, cam.signK, () => {
          ctx.fillStyle = '#111'; ctx.fillRect(-20, -10, 40, 20);
          for (const i of [0, 1]) { ctx.fillStyle = on && blink === i ? '#ff3b30' : '#444'; ctx.beginPath(); ctx.arc(i ? 10 : -10, 0, 8, 0, 7); ctx.fill(); }
        });
      })];
      if (on && ev.flash > 1.5) out.push(at(34, () => { // the train, wagon by wagon; the one straight ahead of the camera last
        const left = -500 + (ev.flash - 1.5) * 380, wagons = [0, 1, 2].map(i => left + i * 141).sort((a, b) => Math.abs(b + 69 - cam.x) - Math.abs(a + 69 - cam.x));
        for (const x of wagons) {
          const o = solid(ctx, cam, x, y + 34);
          o.box(4, 134, 4, 40, 3, 12, '#1c1c1a'); o.box(0, 138, 0, 44, 12, 74, '#2c4a63', 0, 4);
          for (let w = 10; w < 125; w += 24) o.face([[w, 1.4, 40], [w + 16, 1.4, 40], [w + 16, 2.4, 58], [w, 2.4, 58]], '#d9e6ea', 1);
          o.face([[0, .4, 20], [138, .4, 20], [138, .7, 26], [0, .7, 26]], '#dba536', 1);
        }
      }));
      return out;
    }
    case 'park': return [pole(0, code('3.27')), [end, () => post(ctx, cam, 380, end, () => { roadSign(ctx, 0, 0, '3.27'); endMark(ctx); })]];
    case 'speed': return [pole(0, () => sign(ctx, 0, 0, '#fff', '#d0021b', ev.limit)), [end, () => post(ctx, cam, 380, end, () => { sign(ctx, 0, 0, '#fff', '#888', ev.limit); endMark(ctx); })]];
    case 'plate': return [pole(0, code(ev.sign))];
    case 'ticket': return [at(0, () => {
      const hex = ev.done ? '#6a6a64' : '#f5e65e';
      beam(0, 26, 34, 0, 150, hex); beam(0, 366, 374, 0, 150, hex); beam(0, 26, 374, 110, 150, hex);
      board(ctx, cam, 200, y - 1, 130, 1.5, () => { ctx.fillStyle = '#111'; ctx.font = 'bold 18px system-ui'; ctx.textAlign = 'center'; ctx.fillText(ev.text ?? '🎫 ბილეთი', 0, 6); });
    })];
    case 'junction': return SIGNS[ev.sign].place === 'island'
      ? [at(-70, () => post(ctx, cam, 200, y - 70, () => roadSign(ctx, 0, 0, ev.sign)))]
      : [at(110, () => { // gantry behind the crossing
        beam(110, 26, 32, 0, 150, '#8a8a84'); beam(110, 368, 374, 0, 150, '#8a8a84'); beam(110, 26, 374, 144, 150, '#8a8a84');
        board(ctx, cam, 200, y + 108, 130, 2.2, () => roadSign(ctx, 0, 0, ev.sign));
      })];
  }
  return [];
}
function endMark(ctx) { ctx.strokeStyle = '#333'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-13, 13); ctx.lineTo(13, -13); ctx.stroke(); }

// trees and houses: the same place always looks the same, and none stand on a crossing
const STEP = 95, WALLS = ['#c9a27e', '#d8c7a3', '#b98b73', '#a9b1a0'], ROOFS = ['#8c4a3a', '#7a4b3a', '#5e5a55'];
const rnd = n => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
const CROSSES = ['light', 'stop', 'rail', 'yield', 'junction'];
function scenery(ctx, cam, events) {
  const out = [];
  for (let n = Math.ceil(cam.near / STEP); n * STEP < cam.y + FAR; n++) for (const side of [0, 1]) {
    const y = n * STEP, r = rnd(n * 2 + side), r2 = rnd(n * 2 + side + .5);
    if (r < .2 || events.some(e => CROSSES.includes(e.type) && y > e.y - 90 && y < e.y + 130)) continue;
    const house = r > .78, off = house ? 130 + r2 * 40 : 40 + r2 * 110, x = side ? 400 + off : -off;
    out.push([y, () => {
      const o = solid(ctx, cam, x, y);
      if (house) {
        const h = 60 + r2 * 60, wall = WALLS[Math.floor(r2 * 4)];
        o.box(-55, 55, 0, 80, 0, h, wall); o.box(-60, 60, -5, 85, h, h + 32, ROOFS[Math.floor(r2 * 3)], 30, 44);
        for (let z = 18; z < h - 24; z += 34) for (const w of [-40, -8, 24]) o.face([[w, -.5, z], [w + 16, -.5, z], [w + 16, -.5, z + 20], [w, -.5, z + 20]], '#4b5a62', 1);
      } else {
        const h = 70 + r2 * 50;
        o.box(-4, 4, -4, 4, 0, 22, '#5b4632');
        o.box(-26, 26, -26, 26, 18, h * .7, '#4f6b43', 20, 20); o.box(-19, 19, -19, 19, h * .5, h + 10, '#5b7a4c', 19, 19);
      }
    }]);
  }
  return out;
}

function sky(ctx, cam) {
  const { w, H, horizon: hz } = cam;
  const g = ctx.createLinearGradient(0, 0, 0, Math.max(1, hz)); g.addColorStop(0, '#7fa6bd'); g.addColorStop(1, `rgb(${HAZE})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, hz + 1);
  ctx.fillStyle = GRASS; ctx.fillRect(0, hz, w, H - hz);
  const shift = (cam.x - 200) * .12; // Caucasus on the horizon
  for (const [n, top, hex, snow] of [[7, 74, '#93a5a8', true], [10, 34, '#8b9a86', false]]) for (let i = -1; i <= n; i++) {
    const bw = w / (n - 2), x = i * bw * .8 - shift, h = top * (.55 + .45 * rnd(i + n));
    poly(ctx, [[x, hz + 1], [x + bw / 2, hz - h], [x + bw, hz + 1]], hex);
    if (snow) poly(ctx, [[x + bw * .36, hz - h * .72], [x + bw / 2, hz - h], [x + bw * .64, hz - h * .72], [x + bw * .55, hz - h * .62], [x + bw * .48, hz - h * .74]], '#eef0ea');
  }
}

// cars = [{ x, y (front), color, braking, yaw, lights }]
export function drawScene(ctx, cam, events, cars) {
  sky(ctx, cam);
  const far = cam.y + FAR, near = events.filter(e => e.y < far && (e.end ?? e.y) > cam.near - 200);
  quad(ctx, cam, ROAD_L - 8, ROAD_R + 8, cam.near, far + 3000, '#a3a194'); quad(ctx, cam, ROAD_L, ROAD_R, cam.near, far + 3000, ROAD);
  for (const x of [ROAD_L + 6, ROAD_R - 9]) quad(ctx, cam, x, x + 3, cam.near, far, WHITE);
  for (let y = Math.floor(cam.near / 44) * 44; y < far; y += 44) quad(ctx, cam, 198, 202, y, y + 24, WHITE);
  for (const ev of near) GROUND[ev.type]?.(ctx, cam, ev);
  const hz = cam.horizon, g = ctx.createLinearGradient(0, hz, 0, hz + 90); // far ground fades into the sky
  g.addColorStop(0, `rgba(${HAZE},1)`); g.addColorStop(1, `rgba(${HAZE},0)`); ctx.fillStyle = g; ctx.fillRect(0, hz, cam.w, 90);

  const things = [...scenery(ctx, cam, events), ...near.flatMap(ev => stands(ctx, cam, ev)), ...cars.map(c => [c.y - 25, () => car3d(ctx, cam, c.x, c.y, c.color, c.braking, c.yaw, c.lights)])];
  for (const [y, draw] of things.sort((a, b) => b[0] - a[0])) if (y > cam.near + 60 && y < far) draw();
}

// where each event's signs are on screen, for tap-to-explain: [x, y, kind, radius]
export function spots3d(ev, cam) {
  const { y, end } = ev, spot = (x, yy, z, kind, r = 20 * cam.signK) => { if (yy < cam.near + 60 || yy > cam.y + FAR) return []; const [sx, sy, k] = cam.p(x, yy, z); return [[sx, sy, kind, Math.max(24, r * k)]]; };
  switch (ev.type) {
    case 'light': return spot(lightX(cam), y + 95, 134, 'light', 45);
    case 'stop': return spot(380, y + 6, SIGN_Z, 'stop');
    case 'zebra': return [...spot(380, y + 56, SIGN_Z, 'zebra'), ...spot(200, y + 25, 0, 'zebra')];
    case 'rail': return [...spot(380, y + 12, 92, 'rail', 60), ...spot(200, y + 55, 0, 'rail')];
    case 'yield': return spot(380, y + 4, SIGN_Z, 'yield');
    case 'speed': return [...spot(380, y, SIGN_Z, 'speed'), ...spot(380, end, SIGN_Z, 'speedEnd')];
    case 'plate': return spot(380, y, SIGN_Z, 'sign');
    case 'junction': return SIGNS[ev.sign].place === 'island' ? spot(200, y - 70, SIGN_Z, 'sign') : spot(200, y + 108, 130, 'sign', 44);
  }
  return [];
}

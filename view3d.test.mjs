// node view3d.test.mjs — camera maths and tap spots of the 3D view
import assert from 'node:assert';
import { camera, spots3d } from './view3d.js';

const drive = camera({ x: 200, y: 810, h: 150, pitch: .36, f: 350, w: 560, H: 640, mid: 310 }); // car front at 1000
const drone = camera({ x: 200, y: 35, h: 760, pitch: 1, f: 570, w: 400, H: 640, mid: 195 });
for (const cam of [drive, drone]) {
  assert.equal(cam.p(200, 1200)[0], cam.w / 2); // straight ahead = middle of the screen
  assert(cam.p(300, 1200)[0] > cam.p(200, 1200)[0]);
  const near = cam.p(200, 1000), far = cam.p(200, 1500);
  assert(far[1] < near[1] && far[2] < near[2]); // farther = higher on screen and smaller
  assert(cam.p(200, 1200, 50)[1] < cam.p(200, 1200)[1]); // taller = higher on screen
  assert(cam.p(200, cam.near)[2] > 0 && cam.p(200, cam.near)[1] > cam.H); // the near edge is below the screen: no gap in the road
}
// waiting at the stop line you still see the light, and the whole road where a pedestrian or car crosses
const on = ([x, y]) => x > 0 && x < 560 && y > 0 && y < 640;
for (const carX of [60, 280, 340]) {
  const cam = camera({ x: 200 + (carX - 200) * .35, y: 810, h: 150, pitch: .36, f: 350, w: 560, H: 640, mid: 310 });
  assert(on(spots3d({ type: 'light', y: 1000 }, cam)[0]), `light seen from x ${carX}`);
  for (const x of [40, 360]) assert(on(cam.p(x, 1045)), `road edge ${x} seen from x ${carX}`);
}
// patrol: cars at both ends of the road are on screen
for (const x of [120, 335]) for (const y of [20, 640]) { const [sx, sy] = drone.p(x, y); assert(sx > 0 && sx < 400 && sy > 0 && sy < 640, `${x},${y}`); }
// signs behind you cannot be tapped; ones ahead can
assert.equal(spots3d({ type: 'plate', y: 700, sign: '1.23' }, drive).length, 0);
assert(on(spots3d({ type: 'plate', y: 1400, sign: '1.23' }, drive)[0]));
console.log('view3d ok');

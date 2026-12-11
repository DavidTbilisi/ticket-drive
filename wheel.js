// Steering wheel or gamepad through the browser Gamepad API. Pure: drive.js passes pad snapshots in; wheel.test.mjs checks it.
// Axis 0 is the wheel. Pedal axes differ per model (and Chrome may report 0 until a pedal is first touched),
// so the player shows each pedal once: press it fully and hold, then let go. A pedal = { i: axis, rest, press }.
const SPAN = 0.6, STILL = 20; // axis must move this far; held steady this many frames (~⅓ s)

export const newSetup = axes => ({ want: 'gas', phase: 'press', start: [...axes], still: 0 });

// one frame of setup; returns { gas, brake } when both pedals are known
export function learn(s, axes) {
  const steady = (i, x) => { s.still = s.i === i && Math.abs(x - s.last) < 0.02 ? s.still + 1 : 0; s.i = i; s.last = x; return s.still >= STILL; };
  if (s.phase === 'press') {
    const same = (i, x) => s.gas && s.gas.i === i && Math.sign(x - s.gas.rest) === Math.sign(s.gas.press - s.gas.rest); // combined-pedal axes: brake is the other direction
    const i = axes.findIndex((x, i) => i > 0 && Math.abs(x - s.start[i]) >= SPAN && !same(i, x));
    if (i < 0) { s.still = 0; return; }
    if (steady(i, axes[i])) { s.press = axes[i]; s.phase = 'release'; s.still = 0; }
  } else {
    const x = axes[s.i];
    if (Math.abs(x - s.press) < SPAN) { s.still = 0; return; }
    if (!steady(s.i, x)) return;
    const pedal = { i: s.i, rest: x, press: s.press };
    if (s.want === 'brake') return { gas: s.gas, brake: pedal };
    Object.assign(s, { gas: pedal, want: 'brake', phase: 'press', start: [...axes], i: undefined, still: 0 });
  }
}

const amount = (p, axes) => Math.max(0, Math.min(1, (axes[p.i] - p.rest) / (p.press - p.rest)));

// { steer -1..1, gas 0..1, brake 0..1 }; a standard gamepad (Xbox-like) needs no setup: triggers are buttons 6 and 7
export function read(pad, map) {
  const a = pad.axes, steer = Math.abs(a[0]) < 0.02 ? 0 : Math.max(-1, Math.min(1, a[0] * 3)); // a wheel turns ±450°: a small turn is enough
  if (map) return { steer, gas: amount(map.gas, a), brake: amount(map.brake, a) };
  if (pad.mapping === 'standard') return { steer, gas: pad.buttons[7]?.value ?? 0, brake: pad.buttons[6]?.value ?? 0 };
}

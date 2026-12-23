import { setup } from './app.js';
import { RULES } from './rules.js';
import { newScene, step, weakest, skill } from './traffic.js';
import { drawRoad, drawEvent, drawCar } from './draw.js';
import { camera, drawScene, is3D, setView } from './view3d.js';
import { esc, links, ticketView } from './ticket.js';

const $ = id => document.getElementById(id);
const ctx = $('road').getContext('2d');
const sy = y => 640 - y; // world y (distance from the bottom edge) → screen y
let view3 = is3D();
const cam = camera({ x: 200, y: 35, h: 760, pitch: 1, f: 570, w: 400, H: 640, mid: 195 }); // 3D: a drone above the near end of the road
const K = Math.min(2, Math.ceil(devicePixelRatio)); // sharp on phones
$('road').width = 400 * K; $('road').height = 640 * K; ctx.scale(K, K);
// centre of a car on screen, and its scale
const mid = c => view3 ? cam.p(c.x, c.pos - 25, 12) : [c.x, sy(c.pos) + 25, 1];
const label = () => { $('view').textContent = view3 ? '🗺 ხედი ზემოდან' : '🧊 3D ხედი'; };
$('view').onclick = () => { view3 = !view3; setView(view3 ? '3d' : '2d'); label(); };
label();

const SHIFT = +new URLSearchParams(location.search).get('shift') || 180; // seconds; patrol.html?shift=60 for a short one
let scene, paused, picked, score, caught, wrong, missed, innocent, left, shift;
// all-time record in the browser: best shift score and caught/missed per rule
const saved = JSON.parse(localStorage.getItem('td-patrol') || '{"best":null,"rules":{}}');

// practise the rule missed most so far; recomputed every scene, so it moves on once you catch it
const nextScene = () => newScene({ focus: weakest(saved.rules), level: skill(saved.rules) });

function newShift() {
  scene = nextScene(); paused = false; picked = null; score = caught = wrong = missed = innocent = 0; left = SHIFT; shift = {};
  $('ask').hidden = true; stats();
}

// k = 'caught' or 'missed' (a violator that got away or was booked for the wrong rule)
function count(type, k) {
  for (const st of [shift, saved.rules]) { st[type] ??= { caught: 0, missed: 0 }; st[type][k]++; }
  localStorage.setItem('td-patrol', JSON.stringify(saved));
}

function endShift() {
  paused = true;
  const best = score > (saved.best ?? 0);
  if (best) saved.best = score;
  localStorage.setItem('td-patrol', JSON.stringify(saved));
  const rows = Object.entries(shift).map(([t, { caught: c, missed: m }]) =>
    `<li>${RULES[t].name}: დაჭერილი ${c} · გაშვებული ${m}</li>`).join('');
  const weak = (st, label) => { const t = weakest(st, label ? 3 : 1); return t ? `<p>${label || 'ამ ცვლაში'} სუსტი წესი: <b>${RULES[t].name}</b><br>გაიმეორეთ ბილეთები: ${links(RULES[t].tickets)}</p>` : ''; };
  const html = `<b>⏱ ცვლა დასრულდა.</b> ქულა ${score}${best ? ' — ახალი რეკორდი! 🏆' : ` (რეკორდი ${saved.best ?? 0})`}<br>` +
    `უდანაშაულო მძღოლის გაჩერება: ${innocent}` +
    (rows ? `<ul>${rows}</ul>` : '<p>დამრღვევი არ შეგხვედრიათ.</p>') +
    (weak(shift) || (rows ? '<p>არცერთი დამრღვევი არ გაგიშვიათ 👏</p>' : '')) + weak(saved.rules, 'ყველა ცვლაში');
  const next = weakest(saved.rules);
  $('ask').innerHTML = html + (next ? `<p>🎯 შემდეგ ცვლაში მეტი იქნება: <b>${RULES[next].name}</b></p>` : '') + '<button id="again">▶ ახალი ცვლა</button>';
  $('again').onclick = newShift;
  $('ask').hidden = false;
}

function stats() {
  $('score').textContent = `ქულა ${score} · დაჭერილი ${caught} · შეცდომა ${wrong} · გაშვებული ${missed}` +
    ` · ⭐ დონე ${1 + Math.round(scene.level * 4)}` + (scene.focus ? ` · 🎯 ვარჯიში: ${RULES[scene.focus].name}` : '');
}

const explain = v => `${RULES[v.type].name}. მძღოლს: „${esc(RULES[v.type].text({ ...v.ev, at: v.at }))}“<br>ბილეთები: ${links(RULES[v.type].tickets)}`;

// small picture of the moment a car broke a rule, violator circled; taken offscreen so play gives nothing away
function snapshot(car) {
  const c = document.createElement('canvas'); c.width = 200; c.height = 320;
  const g = c.getContext('2d');
  g.drawImage($('road'), 0, 0, 200, 320);
  const [x, y] = mid(car);
  g.strokeStyle = '#ff3b30'; g.lineWidth = 3; g.beginPath(); g.arc(x / 2, y / 2, 22, 0, 7); g.stroke();
  return c.toDataURL('image/jpeg', 0.7);
}

function log(html, good) {
  const div = document.createElement('div');
  div.className = 'card' + (good ? ' good' : '');
  div.innerHTML = html;
  $('log').prepend(div);
}

function result(points, html, good) {
  score += points; stats();
  const line = `<b>${points > 0 ? '+' : '−'}${Math.abs(points)}</b> ${html}`;
  log(line, good);
  $('ask').innerHTML = line + '<button id="go">▶ გაგრძელება</button>';
  $('go').onclick = () => { $('ask').hidden = true; paused = false; picked = null; };
}

function answer(type) {
  const car = picked;
  scene.cars = scene.cars.filter(c => c !== car); // pulled over
  const hit = car.viol.find(v => v.type === type);
  if (!car.viol.length) { wrong++; innocent++; result(-30, 'მძღოლს არაფერი დაურღვევია. უდანაშაულო მძღოლი გააჩერეთ.', false); }
  else if (hit) { caught++; count(hit.type, 'caught'); result(50, '✓ სწორია! ' + explain(hit), true); }
  else { wrong++; count(car.viol[0].type, 'missed'); result(-20, 'დამრღვევია, მაგრამ სხვა წესი დაარღვია: ' + explain(car.viol[0]), false); }
}

$('road').onpointerdown = e => {
  if (paused) return;
  const r = $('road').getBoundingClientRect(), x = (e.clientX - r.left) * 400 / r.width, y = (e.clientY - r.top) * 640 / r.height;
  const car = scene.cars.find(c => { const [cx, cy] = mid(c); return Math.abs(x - cx) < 26 && Math.abs(y - cy) < 37; });
  if (!car) return;
  paused = true; picked = car;
  // every rule, not only the ones in this scene: you have to know what you saw
  $('ask').innerHTML = 'რა დაარღვია ამ მძღოლმა?<div class="opts">' + Object.keys(RULES).map(t => `<button data-t="${t}">${RULES[t].name}</button>`).join('') + '</div>';
  for (const b of $('ask').querySelectorAll('button')) b.onclick = () => answer(b.dataset.t);
  $('ask').hidden = false;
};

function update(dt) {
  if (paused) return;
  if ((left -= dt) <= 0) return endShift();
  for (const car of step(scene, dt)) {
    if (!car.viol.length) continue;
    missed++; count(car.viol[0].type, 'missed'); score -= 20; stats();
    const img = car.shot ? `<img src="${car.shot}" alt="">` : '';
    log(`${img}<b>−20</b> გაუშვით: ${explain(car.viol[0])}`, false);
    if (paused) continue; // two at once: the second is only in the log
    paused = true; // review: where it happened and what the rule says
    $('ask').innerHTML = `<b>−20 გაუშვით დამრღვევი</b> (წრეში, დარღვევის მომენტში)${img}${explain(car.viol[0])}<button id="go">▶ გაგრძელება</button>`;
    $('go').onclick = () => { $('ask').hidden = true; paused = false; };
    $('ask').hidden = false;
  }
  if (!scene.left && !scene.cars.length) { scene = nextScene(); stats(); }
}

function draw() {
  const night = scene.events.some(ev => ev.type === 'lights');
  if (view3) drawScene(ctx, cam, scene.events, scene.cars.map(c => ({ ...c, y: c.pos, lights: night && c.bad !== 'lights' })));
  else {
    drawRoad(ctx, 0);
    for (const ev of scene.events) drawEvent(ctx, ev, sy);
    for (const c of scene.cars) drawCar(ctx, c.x, sy(c.pos) + 25, c.color, c.braking);
  }
  if (night) { // night: dark road, beams for cars that have their lights on
    ctx.fillStyle = 'rgba(5,10,35,.6)'; ctx.fillRect(0, 0, 400, 640);
    ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,240,170,.35)';
    for (const c of scene.cars) if (c.bad !== 'lights') {
      const p = (dx, dy) => view3 ? cam.p(c.x + dx, c.pos + dy) : [c.x + dx, sy(c.pos + dy)];
      ctx.beginPath(); for (const [dx, dy] of [[-12, 0], [-30, 90], [30, 90], [12, 0]]) { const [x, y] = p(dx, dy); ctx.lineTo(x, y); } ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  for (const c of scene.cars) {
    const [x, y] = mid(c);
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(x + 20, y - 8, 30, 16); // radar reading
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left'; ctx.fillText(Math.round(c.v), x + 23, y + 4);
    if (c.viol.length && !c.shot) c.shot = snapshot(c);
  }
  for (const f of scene.fx) { ctx.font = `${30 + (1.2 - f.t) * 20}px system-ui`; ctx.textAlign = 'center'; const [x, y] = view3 ? cam.p(f.x, f.y, 30) : [f.x, sy(f.y) - 20]; ctx.fillText('💥', x, y); }
  if (picked) { // pulled over: siren lights
    const [x, y] = mid(picked), on = Math.floor(performance.now() / 250) % 2;
    for (const [dx, col, lit] of [[-10, '#ff3b30', on], [10, '#3498db', !on]]) {
      ctx.beginPath(); ctx.arc(x + dx, y - 34, lit ? 8 : 5, 0, 7); ctx.fillStyle = lit ? col : '#333'; ctx.fill();
    }
    ctx.strokeStyle = '#3498db'; ctx.lineWidth = 3; ctx.strokeRect(x - 22, y - 31, 44, 62);
  }
  const sec = Math.max(0, Math.ceil(left));
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(8, 8, 84, 30);
  ctx.fillStyle = sec <= 15 ? '#ff6b5b' : '#fff'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`⏱ ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 14, 30);
}

let last = performance.now();
function frame(now) {
  update(Math.min((now - last) / 1000, 0.05)); last = now;
  draw();
  requestAnimationFrame(frame);
}
newShift(); ticketView($('ticket'));
requestAnimationFrame(frame);
setup();

import { RULES } from './rules.js';
import { newScene, step, weakest } from './traffic.js';
import { drawRoad, drawEvent, drawCar } from './draw.js';
import { esc, links, ticketView } from './ticket.js';

const $ = id => document.getElementById(id);
const ctx = $('road').getContext('2d');
const sy = y => 640 - y; // world y (distance from the bottom edge) → screen y

const SHIFT = +new URLSearchParams(location.search).get('shift') || 180; // seconds; patrol.html?shift=60 for a short one
let scene, paused, picked, score, caught, wrong, missed, innocent, left, shift, toast = 0, toastText = '';
// all-time record in the browser: best shift score and caught/missed per rule
const saved = JSON.parse(localStorage.getItem('td-patrol') || '{"best":null,"rules":{}}');

// practise the rule missed most so far; recomputed every scene, so it moves on once you catch it
const nextScene = () => newScene(Math.random, 0.4, weakest(saved.rules));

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
  const best = saved.best == null || score > saved.best;
  if (best) saved.best = score;
  localStorage.setItem('td-patrol', JSON.stringify(saved));
  const rows = Object.entries(shift).map(([t, { caught: c, missed: m }]) =>
    `<li>${RULES[t].name}: დაჭერილი ${c} · გაშვებული ${m}</li>`).join('');
  const weak = (st, label) => { const t = weakest(st, label ? 3 : 1); return t ? `<p>${label || 'ამ ცვლაში'} სუსტი წესი: <b>${RULES[t].name}</b><br>გაიმეორეთ ბილეთები: ${links(RULES[t].tickets)}</p>` : ''; };
  const html = `<b>⏱ ცვლა დასრულდა.</b> ქულა ${score}${best ? ' — ახალი რეკორდი! 🏆' : ` (რეკორდი ${saved.best})`}<br>` +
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
    (scene.focus ? ` · 🎯 ვარჯიში: ${RULES[scene.focus].name}` : '');
}

const explain = v => `${RULES[v.type].name}. მძღოლს: „${esc(RULES[v.type].text({ ...v.ev, at: v.at }))}“<br>ბილეთები: ${links(RULES[v.type].tickets)}`;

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
  const car = scene.cars.find(c => Math.abs(x - c.x) < 26 && y > sy(c.pos) - 12 && y < sy(c.pos) + 62);
  if (!car) return;
  paused = true; picked = car;
  const types = [...new Set(scene.events.map(ev => ev.type))];
  $('ask').innerHTML = 'რა დაარღვია ამ მძღოლმა?' + types.map(t => `<button data-t="${t}">${RULES[t].name}</button>`).join('');
  for (const b of $('ask').querySelectorAll('button')) b.onclick = () => answer(b.dataset.t);
  $('ask').hidden = false;
};

function update(dt) {
  toast = Math.max(0, toast - dt);
  if (paused) return;
  if ((left -= dt) <= 0) return endShift();
  for (const car of step(scene, dt)) {
    if (!car.viol.length) continue;
    missed++; count(car.viol[0].type, 'missed'); score -= 20; toast = 1.5; toastText = 'გაუშვით დამრღვევი −20'; stats();
    log(`<b>−20</b> გაუშვით: ${explain(car.viol[0])}`, false);
  }
  if (!scene.left && !scene.cars.length) { scene = nextScene(); stats(); }
}

function draw() {
  drawRoad(ctx, 0);
  for (const ev of scene.events) drawEvent(ctx, ev, sy);
  ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'left';
  for (const c of scene.cars) {
    const y = sy(c.pos) + 25;
    drawCar(ctx, c.x, y, c.color, c.braking);
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(c.x + 20, y - 8, 30, 16); // radar reading
    ctx.fillStyle = '#fff'; ctx.fillText(Math.round(c.v), c.x + 23, y + 4);
    if (c === picked) { ctx.strokeStyle = '#3498db'; ctx.lineWidth = 3; ctx.strokeRect(c.x - 22, y - 31, 44, 62); }
  }
  const sec = Math.max(0, Math.ceil(left));
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(8, 8, 84, 30);
  ctx.fillStyle = sec <= 15 ? '#ff6b5b' : '#fff'; ctx.font = 'bold 20px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`⏱ ${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, 14, 30);
  if (toast) { ctx.fillStyle = `rgba(255,90,80,${Math.min(1, toast)})`; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center'; ctx.fillText(toastText, 200, 320); }
}

let last = performance.now();
function frame(now) {
  update(Math.min((now - last) / 1000, 0.05)); last = now;
  draw();
  requestAnimationFrame(frame);
}
newShift(); ticketView($('ticket'));
requestAnimationFrame(frame);

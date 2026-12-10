import { RULES } from './rules.js';
import { newScene, step } from './traffic.js';
import { drawRoad, drawEvent, drawCar } from './draw.js';
import { esc, links, ticketView } from './ticket.js';

const $ = id => document.getElementById(id);
const ctx = $('road').getContext('2d');
const sy = y => 640 - y; // world y (distance from the bottom edge) → screen y

let scene = newScene(), paused = false, picked = null, score = 0, caught = 0, wrong = 0, missed = 0, toast = 0, toastText = '';

function stats() { $('score').textContent = `ქულა ${score} · დაჭერილი ${caught} · შეცდომა ${wrong} · გაშვებული ${missed}`; }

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
  if (!car.viol.length) { wrong++; result(-30, 'მძღოლს არაფერი დაურღვევია. უდანაშაულო მძღოლი გააჩერეთ.', false); }
  else if (hit) { caught++; result(50, '✓ სწორია! ' + explain(hit), true); }
  else { wrong++; result(-20, 'დამრღვევია, მაგრამ სხვა წესი დაარღვია: ' + explain(car.viol[0]), false); }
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
  for (const car of step(scene, dt)) {
    if (!car.viol.length) continue;
    missed++; score -= 20; toast = 1.5; toastText = 'გაუშვით დამრღვევი −20'; stats();
    log(`<b>−20</b> გაუშვით: ${explain(car.viol[0])}`, false);
  }
  if (!scene.left && !scene.cars.length) scene = newScene();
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
  if (toast) { ctx.fillStyle = `rgba(255,90,80,${Math.min(1, toast)})`; ctx.font = 'bold 24px system-ui'; ctx.textAlign = 'center'; ctx.fillText(toastText, 200, 320); }
}

let last = performance.now();
function frame(now) {
  update(Math.min((now - last) / 1000, 0.05)); last = now;
  draw();
  requestAnimationFrame(frame);
}
stats(); ticketView($('ticket'));
requestAnimationFrame(frame);

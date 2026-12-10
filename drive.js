import { setup } from './app.js';
import { RULES, ROAD_L, ROAD_R, PX_PER_KMH, spawn, tick } from './rules.js';
import { drawRoad, drawEvent, drawCar, sign } from './draw.js';
import { esc, links, ticketView } from './ticket.js';

const W = 400, H = 640, CAR_Y = 540, FRONT = CAR_Y - 25, MAX_V = 90;
const TYPES = Object.keys(RULES).filter(t => !['park', 'lights', 'solid'].includes(t)); // these are patrol only
const $ = id => document.getElementById(id);
const ctx = $('road').getContext('2d');
const boxes = JSON.parse(localStorage.getItem('td-boxes') || '{}'); // shared with quiz mode

let v = 0, pos = 0, carX = 280, nextY = 900, events = [], score = 0, fines = 0, clean = 0, flash = 0, toast = 0, toastText = '', toastRGB = '';
const keys = new Set();

function stats() { $('score').textContent = `ქულა ${score} · ჯარიმა ${fines} · სუფთა გავლა ${clean}`; }

function fine(ev) {
  const r = RULES[ev.type];
  score -= r.fine; fines++; flash = 0.6;
  toast = 1.2; toastText = `−${r.fine}`; toastRGB = '255,90,80'; // on phones the fine cards are below the road
  for (const id of r.tickets) boxes[id] = 0; // quiz mode will show these first
  localStorage.setItem('td-boxes', JSON.stringify(boxes));
  const div = document.createElement('div');
  div.className = 'fine';
  div.innerHTML = `<b>−${r.fine} ქულა</b> ${esc(r.text(ev))}<br>ბილეთები: ${links(r.tickets)}`;
  $('fines').prepend(div);
  stats();
}

// input
addEventListener('keydown', e => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.key);
});
addEventListener('keyup', e => keys.delete(e.key));
for (const b of document.querySelectorAll('#pads button')) {
  b.onpointerdown = () => keys.add(b.dataset.k);
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys.delete(b.dataset.k);
}
$('pads').oncontextmenu = e => e.preventDefault(); // long-press would open a menu instead of holding gas

function update(dt) {
  const brake = keys.has('ArrowDown') || keys.has(' ');
  v = Math.max(0, Math.min(MAX_V, v + (brake ? -60 : keys.has('ArrowUp') ? 25 : -5) * dt));
  carX = Math.max(ROAD_L + 20, Math.min(ROAD_R - 20, carX + ((keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0)) * 180 * dt));
  const prev = pos;
  pos += v * PX_PER_KMH * dt;
  flash = Math.max(0, flash - dt); toast = Math.max(0, toast - dt);

  while (nextY - pos < 2000) { // one speed zone at a time; other events may sit inside it
    const zone = events.some(e => e.type === 'speed' && e.end > nextY);
    const type = TYPES.filter(t => !(zone && t === 'speed'))[Math.floor(Math.random() * (TYPES.length - zone))];
    events.push(spawn(type, nextY));
    nextY += type === 'speed' ? 600 : 900 + Math.random() * 600;
  }
  for (const ev of events) {
    const r = tick(ev, prev, pos, v, dt);
    if (r === 'fine') fine(ev);
    if (r === 'waste') { score -= 5; toast = 1.2; toastText = '−5 ზედმეტი გაჩერება'; toastRGB = '255,200,60'; stats(); }
    if (r === 'ok') { score += 10; clean++; toast = 0.8; toastText = '✓ +10'; toastRGB = '48,209,88'; stats(); }
  }
  events = events.filter(e => (e.end ?? e.y) - pos > -800);
}

const sy = y => FRONT - (y - pos); // world y → screen y

function draw() {
  drawRoad(ctx, pos);
  for (const ev of events) drawEvent(ctx, ev, sy);
  drawCar(ctx, carX, CAR_Y, '#1abc9c', keys.has('ArrowDown') || keys.has(' '));

  const zone = events.find(e => e.type === 'speed' && pos >= e.y && pos < e.end);
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(8, 8, 120, 40);
  ctx.fillStyle = zone && v > zone.limit + 5 ? '#ff6b5b' : '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(v)} კმ/სთ`, 16, 36);
  if (zone) sign(ctx, 150, 28, '#fff', '#d0021b', zone.limit);
  if (toast) { ctx.fillStyle = `rgba(${toastRGB},${Math.min(1, toast)})`; ctx.font = `bold ${toastText.length > 8 ? 24 : 40}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(toastText, 200, 300); }
  if (flash) { ctx.fillStyle = `rgba(255,0,0,${flash * 0.5})`; ctx.fillRect(0, 0, W, H); }
}

let last = performance.now();
function frame(now) {
  update(Math.min((now - last) / 1000, 0.05)); last = now;
  draw();
  requestAnimationFrame(frame);
}
stats(); ticketView($('ticket'));
requestAnimationFrame(frame);
setup();

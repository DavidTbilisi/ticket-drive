import { RULES, ROAD_L, ROAD_R, PX_PER_KMH, RAIL_FLASH, spawn, tick, lightColor } from './rules.js';

const W = 400, H = 640, CAR_Y = 540, FRONT = CAR_Y - 25, MAX_V = 90;
const TYPES = Object.keys(RULES);
const $ = id => document.getElementById(id);
const ctx = $('road').getContext('2d');
const tickets = new Map((await (await fetch('tickets.json')).json()).map(t => [t.id, t]));
const boxes = JSON.parse(localStorage.getItem('td-boxes') || '{}'); // shared with quiz mode

let v = 0, pos = 0, carX = 280, nextY = 900, events = [], score = 0, fines = 0, clean = 0, flash = 0, toast = 0, toastText = '', toastRGB = '';
const keys = new Set();
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

function stats() { $('score').textContent = `ქულა ${score} · ჯარიმა ${fines} · სუფთა გავლა ${clean}`; }

function fine(ev) {
  const r = RULES[ev.type];
  score -= r.fine; fines++; flash = 0.6;
  toast = 1.2; toastText = `−${r.fine}`; toastRGB = '255,90,80'; // on phones the fine cards are below the road
  for (const id of r.tickets) boxes[id] = 0; // quiz mode will show these first
  localStorage.setItem('td-boxes', JSON.stringify(boxes));
  const div = document.createElement('div');
  div.className = 'fine';
  div.innerHTML = `<b>−${r.fine} ქულა</b> ${esc(r.text(ev))}<br>ბილეთები: ` +
    r.tickets.map(id => `<a href="#t${id}">#${id}</a>`).join(' · ');
  $('fines').prepend(div);
  stats();
}

function showTicket() {
  const t = tickets.get(+(location.hash.match(/^#t(\d+)$/)?.[1]));
  $('ticket').hidden = !t;
  if (!t) return;
  $('ticket').innerHTML = `<a href="#">✕ დახურვა</a><p><b>#${t.id}.</b> ${esc(t.q)}</p>` +
    (t.img ? `<img src="img/${t.img}" alt="">` : '') +
    `<ol>${t.a.map((a, i) => `<li${i === t.c ? ' class="correct"' : ''}>${esc(a)}</li>`).join('')}</ol>`;
  $('ticket').scrollIntoView({ behavior: 'smooth' });
}
addEventListener('hashchange', showTicket);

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
    if (r === 'ok') { score += 10; clean++; toast = 0.8; toastText = '✓ +10'; toastRGB = '48,209,88'; stats(); }
  }
  events = events.filter(e => (e.end ?? e.y) - pos > -800);
}

const sy = y => FRONT - (y - pos); // world y → screen y

function stopLine(y) { ctx.fillStyle = '#fff'; ctx.fillRect(ROAD_L, y - 3, ROAD_R - ROAD_L, 6); }
function sign(x, y, fill, ring, text, size = 13) {
  ctx.beginPath(); ctx.arc(x, y, 17, 0, 7); ctx.fillStyle = fill; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = ring; ctx.stroke();
  ctx.fillStyle = '#000'; ctx.font = `bold ${size}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 5);
}

function drawEvent(ev) {
  const y = sy(ev.y);
  if (ev.type === 'light') {
    stopLine(y);
    ctx.fillStyle = '#111'; ctx.fillRect(366, y - 90, 26, 70);
    ['red', 'yellow', 'green'].forEach((c, i) => {
      ctx.beginPath(); ctx.arc(379, y - 78 + i * 23, 9, 0, 7);
      ctx.fillStyle = lightColor(ev.t) === c ? { red: '#ff3b30', yellow: '#ffd60a', green: '#30d158' }[c] : '#333'; ctx.fill();
    });
  } else if (ev.type === 'stop') {
    stopLine(y);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; ctx.lineTo(380 + 18 * Math.cos(a), y - 30 + 18 * Math.sin(a)); }
    ctx.fillStyle = '#d0021b'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('STOP', 380, y - 26);
  } else if (ev.type === 'zebra') {
    ctx.fillStyle = '#fff';
    for (let x = ROAD_L + 6; x < ROAD_R; x += 28) ctx.fillRect(x, y - 50, 16, 50);
    sign(380, y - 70, '#1e5bd8', '#fff', '🚶', 16);
    if (ev.px != null) {
      ctx.fillStyle = '#f39c12'; ctx.beginPath(); ctx.arc(ev.px, y - 25, 10, 0, 7); ctx.fill();
      ctx.fillStyle = '#222'; ctx.beginPath(); ctx.arc(ev.px, y - 25, 5, 0, 7); ctx.fill();
    }
  } else if (ev.type === 'rail') {
    stopLine(y);
    ctx.fillStyle = '#6b4f2a'; for (let x = 0; x < W; x += 18) ctx.fillRect(x, y - 75, 8, 40);
    ctx.fillStyle = '#aaa'; ctx.fillRect(0, y - 68, W, 4); ctx.fillRect(0, y - 46, W, 4);
    const on = ev.flash != null && ev.flash < RAIL_FLASH, blink = Math.floor((ev.flash ?? 0) * 3) % 2;
    for (const [i, x] of [[0, 370], [1, 390]]) {
      ctx.beginPath(); ctx.arc(x, y - 14, 7, 0, 7); ctx.fillStyle = on && blink === i ? '#ff3b30' : '#333'; ctx.fill();
    }
    if (on && ev.flash > 1.5) { ctx.fillStyle = '#2c3e50'; ctx.fillRect(-500 + (ev.flash - 1.5) * 380, y - 78, 420, 44); }
  } else if (ev.type === 'speed') {
    sign(380, y - 20, '#fff', '#d0021b', ev.limit);
    const e = sy(ev.end);
    sign(380, e - 20, '#fff', '#888', ev.limit); ctx.strokeStyle = '#333'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(368, e - 8); ctx.lineTo(392, e - 32); ctx.stroke();
  }
}

function draw() {
  ctx.fillStyle = '#3a7d44'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#2e6236';
  for (let y = -80; y < H + 80; y += 80) { const yy = (y + pos) % (H + 80); ctx.beginPath(); ctx.arc(18, yy, 12, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#555'; ctx.fillRect(ROAD_L, 0, ROAD_R - ROAD_L, H);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([24, 20]); ctx.lineDashOffset = -pos;
  ctx.beginPath(); ctx.moveTo(200, 0); ctx.lineTo(200, H); ctx.stroke(); ctx.setLineDash([]);
  for (const ev of events) drawEvent(ev);

  ctx.save(); ctx.translate(carX, CAR_Y);
  ctx.fillStyle = '#1abc9c'; ctx.fillRect(-16, -25, 32, 50);
  ctx.fillStyle = '#cdeefa'; ctx.fillRect(-12, -18, 24, 10);
  ctx.fillStyle = '#111'; for (const [x, y] of [[-19, -18], [15, -18], [-19, 8], [15, 8]]) ctx.fillRect(x, y, 4, 12);
  if (keys.has('ArrowDown') || keys.has(' ')) { ctx.fillStyle = '#f33'; ctx.fillRect(-14, 22, 8, 3); ctx.fillRect(6, 22, 8, 3); }
  ctx.restore();

  const zone = events.find(e => e.type === 'speed' && pos >= e.y && pos < e.end);
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(8, 8, 120, 40);
  ctx.fillStyle = zone && v > zone.limit + 5 ? '#ff6b5b' : '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(v)} კმ/სთ`, 16, 36);
  if (zone) sign(150, 28, '#fff', '#d0021b', zone.limit);
  if (toast) { ctx.fillStyle = `rgba(${toastRGB},${Math.min(1, toast)})`; ctx.font = 'bold 40px system-ui'; ctx.textAlign = 'center'; ctx.fillText(toastText, 200, 300); }
  if (flash) { ctx.fillStyle = `rgba(255,0,0,${flash * 0.5})`; ctx.fillRect(0, 0, W, H); }
}

let last = performance.now();
function frame(now) {
  update(Math.min((now - last) / 1000, 0.05)); last = now;
  draw();
  requestAnimationFrame(frame);
}
stats(); showTicket();
requestAnimationFrame(frame);

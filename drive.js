import { setup } from './app.js';
import { RULES, ROAD_L, ROAD_R, PX_PER_KMH, spawn, tick, pool, lesson } from './rules.js';
import { drawRoad, drawEvent, drawCar, sign, signSpots } from './draw.js';
import { esc, links, ticketView, card } from './ticket.js';

const W = 400, H = 640, CAR_Y = 540, FRONT = CAR_Y - 25, MAX_V = 90;
const TYPES = Object.keys(RULES).filter(t => !['park', 'lights', 'solid'].includes(t)); // these are patrol only
const $ = id => document.getElementById(id);
const ctx = $('road').getContext('2d');
const boxes = JSON.parse(localStorage.getItem('td-boxes') || '{}'); // shared with quiz mode
const seen = JSON.parse(localStorage.getItem('td-lessons') || '{}'); // ticket id → times shown after a mistake
const tickets = await (await fetch('tickets.json')).json();
let paused = false;

let v = 0, pos = 0, carX = 280, nextY = 900, events = [], score = 0, fines = 0, clean = 0, flash = 0, toast = 0, toastText = '', toastRGB = '';
const keys = new Set();

function stats() { $('score').textContent = `ქულა ${score} · ჯარიმა ${fines} · სუფთა გავლა ${clean}`; }

function fine(ev) {
  const r = RULES[ev.type];
  score -= r.fine; fines++; flash = 0.6;
  toast = 1.2; toastText = `−${r.fine}`; toastRGB = '255,90,80'; // on phones the fine cards are below the road
  const ts = lesson(r, tickets, seen);
  for (const t of ts) { seen[t.id] = (seen[t.id] ?? 0) + 1; boxes[t.id] = 0; } // quiz mode will show these first
  localStorage.setItem('td-boxes', JSON.stringify(boxes)); localStorage.setItem('td-lessons', JSON.stringify(seen));
  const div = document.createElement('div');
  div.className = 'fine';
  div.innerHTML = `<b>−${r.fine} ქულა</b> ${esc(r.text(ev))}<br>ბილეთები: ${links(ts.map(t => t.id))}`;
  $('fines').prepend(div);
  stats();
  // freeze on the mistake and teach it: the rule, then its tickets with the right answer
  const p = pool(r, tickets);
  paused = true; keys.clear();
  $('lesson').innerHTML = `<h2>✋ ${r.name}</h2><p>${esc(r.text(ev))}</p>` + ts.map(t => `<div class="card">${card(t)}</div>`).join('') +
    `<button id="go">▶ გაგრძელება <kbd>Enter</kbd></button><p class="learnt">ამ წესის ბილეთები: ${p.filter(t => seen[t.id]).length}/${p.length} ნანახი</p>`;
  $('lesson').hidden = false; $('lesson').scrollTop = 0;
  $('go').onclick = resume;
}
// tap a sign to learn what it means
const MEANING = {
  light: () => ['🚦 შუქნიშანი', 'წითელი: გაჩერდით „სდექ“ ხაზთან. ყვითელი: გაჩერდით, თუ ამას მკვეთრი დამუხრუჭების გარეშე შეძლებთ. მწვანე: მოძრაობა ნებადართულია.'],
  stop: () => ['🛑 „მოძრაობა გაუჩერებლად აკრძალულია“ (STOP)', 'სრულად გაჩერდით „სდექ“ ხაზთან, მაშინაც კი, როცა გზა თავისუფალია. შემდეგ გზა დაუთმეთ გადაკვეთილ გზაზე მოძრავებს.'],
  zebra: () => ['🚶 „ქვეითთა გადასასვლელი“', 'აქ ქვეითები გზას კვეთენ. თუ ქვეითი გადადის ან გადასვლას იწყებს, გზა დაუთმეთ. თუ გადასასვლელი ცარიელია, გააგრძელეთ მოძრაობა.'],
  rail: () => ['🚂 რკინიგზის გადასასვლელი', 'მოციმციმე წითელი სიგნალი კრძალავს გადასასვლელზე შესვლას: გაჩერდით „სდექ“ ხაზთან. თუ სიგნალი არ ციმციმებს, გაიარეთ ფრთხილად.'],
  yield: () => ['🔻 „გზა დაუთმეთ“', 'გზა დაუთმეთ მთავარ გზაზე მოძრავ სატრანსპორტო საშუალებებს. გაჩერება სავალდებულო არაა, თუ გზა თავისუფალია.'],
  speed: ev => [`⚠ „მაქსიმალური სიჩქარის შეზღუდვა“ ${ev.limit}`, `ამ ნიშნიდან ზონის დასასრულამდე არ იმოძრაოთ ${ev.limit} კმ/სთ-ზე სწრაფად.`],
  speedEnd: ev => [`„სიჩქარის შეზღუდვის ზონის დასასრული“ ${ev.limit}`, `აქ მთავრდება ${ev.limit} კმ/სთ შეზღუდვა.`],
};
function explain(kind, ev) {
  const [name, text] = MEANING[kind](ev);
  paused = true; keys.clear();
  $('lesson').innerHTML = `<h2 class="sign">${esc(name)}</h2><p>${esc(text)}</p><button id="go">▶ გაგრძელება <kbd>Enter</kbd></button>`;
  $('lesson').hidden = false;
  $('go').onclick = resume;
}
$('road').addEventListener('pointerdown', e => {
  const r = e.currentTarget.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H); // canvas is object-fit: contain
  const x = (e.clientX - r.left - (r.width - W * k) / 2) / k, y = (e.clientY - r.top - (r.height - H * k) / 2) / k;
  const zone = events.find(ev => ev.type === 'speed' && pos >= ev.y && pos < ev.end);
  const spots = events.flatMap(ev => signSpots(ev, sy).map(s => [...s, ev])).concat(zone ? [[150, 28, 'speed', zone]] : []); // + the speed sign in the corner
  const hit = spots.map(s => [Math.hypot(s[0] - x, s[1] - y), s]).filter(([d]) => d < 32).sort((a, b) => a[0] - b[0])[0];
  if (hit) explain(hit[1][2], hit[1][3]);
});

function resume() { paused = false; $('lesson').hidden = true; }

// input
addEventListener('keydown', e => {
  if (paused) { if (e.key === 'Enter') resume(); return; }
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
  if (!paused) update(Math.min((now - last) / 1000, 0.05)); last = now;
  draw();
  requestAnimationFrame(frame);
}
stats(); ticketView($('ticket'));
requestAnimationFrame(frame);
setup();

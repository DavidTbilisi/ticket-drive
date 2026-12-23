import { buildQueue, nextReview, inProgress, MASTERED, dailyView } from './srs.js';
import { boxes, due, daily, goal, misses, answer, startLearn } from './progress.js';
import { why, compare, mix, similar, doneText } from './ticket.js';
import { setup } from './app.js';
import { gameOf } from './games.js';

const COLORS = ['#e74c3c', '#3498db', '#f1c40f', '#9b59b6'];
const W = 400, H = 640, ROAD_L = 40, ROAD_R = 360, CAR_Y = 540, GATE_DIST = 1400, MAX_V = 520;
const $ = id => document.getElementById(id);
const ctx = $('road').getContext('2d');

// quiz.html?g=lanes: only the tickets the other games don't teach
const only = new URLSearchParams(location.search).get('g');
const all = await (await fetch('tickets.json')).json();
startLearn(all);
const tickets = all.filter(x => !only || gameOf(x) === only);
let pool = tickets, queue = [], t, state, lane, carX, v, dist, scroll = 0, shake = 0, streak = 0;
const keys = new Set();

// category picker
const cats = [...new Set(tickets.map(x => x.cat))];
$('cat').innerHTML = `<option value="">ყველა (${tickets.length})</option>` +
  cats.map(c => `<option>${c}</option>`).join('');
$('cat').onchange = e => { pool = e.target.value ? tickets.filter(x => x.cat === e.target.value) : tickets; queue = []; next(); };

const laneW = () => (ROAD_R - ROAD_L) / t.a.length;
const laneX = i => ROAD_L + laneW() * (i + 0.5);

function next() {
  if (!queue.length) queue = buildQueue(pool, boxes, Math.random, due, undefined, misses);
  const done = !queue.length;
  t = done ? pool[0] : mix(queue[0]);
  state = done ? 'done' : 'drive'; v = 0; dist = GATE_DIST; lane = Math.floor((t.a.length - 1) / 2); carX = laneX(lane);
  stats();
  $('sim').textContent = done ? '' : similar(queue);
  if (done) { $('q').textContent = doneText(nextReview(pool, boxes, due)); $('img').hidden = true; $('answers').innerHTML = $('msg').textContent = ''; return; }
  $('q').textContent = `#${t.id}. ${t.q}`;
  $('img').hidden = !t.img;
  if (t.img) $('img').src = 'img/' + t.img;
  $('answers').innerHTML = t.a.map((a, i) =>
    `<li data-i="${i}" style="border-color:${COLORS[i]}"><b>${i + 1}</b>${a.replace(/</g, '&lt;')}</li>`).join('');
  $('msg').textContent = '';
}

function stats() {
  const learned = pool.filter(x => (boxes[x.id] ?? 0) >= MASTERED).length;
  const d = dailyView(daily);
  $('stats').textContent = `ნასწავლი ${learned}/${pool.length} · 🌱 ${inProgress(pool, boxes)} · სერია ${streak} · დღეს ${d.count}/${goal()} 🔥${d.streak}`;
}

function finish() {
  const ok = lane === t.c;
  answer(queue, ok);
  streak = ok ? streak + 1 : 0;
  state = ok ? 'won' : 'crashed';
  const li = $('answers').children;
  li[t.c].className = 'correct';
  if (!ok) { li[lane].className = 'wrong'; shake = 0.5; }
  $('msg').innerHTML = ok ? '✓ სწორია!' : `✗ სწორი პასუხია ${t.c + 1}. Enter — შემდეგი` + why(t) + compare(t, all);
  stats();
  if (ok) setTimeout(next, 900);
}

// input
const steer = d => { if (state === 'drive') lane = Math.max(0, Math.min(t.a.length - 1, lane + d)); };
function press(k) {
  if (k === 'ArrowLeft') steer(-1);
  else if (k === 'ArrowRight') steer(1);
  else if (k === 'Enter' && state === 'crashed') next();
  else if (/^[1-4]$/.test(k) && state === 'drive' && +k <= t.a.length) lane = +k - 1;
}
addEventListener('keydown', e => {
  if (e.target.matches('summary')) return; // opens the 🧩 compare box
  if (['ArrowUp', ' ', 'ArrowLeft', 'ArrowRight'].includes(e.key) && e.target.tagName !== 'SELECT') e.preventDefault();
  keys.add(e.key); if (!e.repeat) press(e.key);
});
addEventListener('keyup', e => keys.delete(e.key));
$('answers').onclick = e => { const li = e.target.closest('li'); if (li && state === 'drive') lane = +li.dataset.i; };
for (const b of document.querySelectorAll('#pads button')) {
  b.onpointerdown = () => { keys.add(b.dataset.k); press(b.dataset.k); };
  b.onpointerup = b.onpointerleave = () => keys.delete(b.dataset.k);
}
$('road').onclick = () => { if (state === 'crashed') next(); };

function update(dt) {
  const gas = state === 'drive' && (keys.has('ArrowUp') || keys.has(' '));
  v = Math.max(0, Math.min(MAX_V, v + (gas ? 450 : -350) * dt));
  if (state === 'crashed') v = 0;
  scroll += v * dt;
  dist -= v * dt;
  carX += (laneX(lane) - carX) * Math.min(1, dt * 10);
  shake = Math.max(0, shake - dt);
  if (state === 'drive' && dist <= 0) finish();
}

function draw() {
  ctx.save();
  if (shake) ctx.translate((Math.random() - 0.5) * 14 * shake, 0);
  ctx.fillStyle = '#76816c'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#6a745f'; // roadside bushes for a sense of speed
  for (let y = -80; y < H + 80; y += 80) {
    const yy = (y + scroll) % (H + 80);
    ctx.beginPath(); ctx.arc(18, yy, 12, 0, 7); ctx.arc(382, (yy + 40) % (H + 80), 12, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#454542'; ctx.fillRect(ROAD_L, 0, ROAD_R - ROAD_L, H);
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
  ctx.strokeRect(ROAD_L + 2, -5, ROAD_R - ROAD_L - 4, H + 10);
  ctx.setLineDash([24, 20]); ctx.lineDashOffset = -scroll;
  for (let i = 1; i < t.a.length; i++) {
    const x = ROAD_L + laneW() * i;
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
  }
  ctx.setLineDash([]);

  // answer gates
  const gy = CAR_Y - 25 - dist;
  if (gy > -60) for (let i = 0; i < t.a.length; i++) {
    const x = ROAD_L + laneW() * i;
    const done = state !== 'drive';
    ctx.fillStyle = done && i !== t.c ? '#333' : COLORS[i];
    ctx.fillRect(x + 4, gy - 40, laneW() - 8, 40);
    ctx.fillStyle = '#000'; ctx.font = 'bold 26px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(done && i === t.c ? '✓' : i + 1, x + laneW() / 2, gy - 11);
  }

  // car
  ctx.translate(carX, CAR_Y);
  if (state === 'crashed') ctx.rotate(0.35);
  ctx.fillStyle = state === 'crashed' ? '#c0392b' : '#f5e65e';
  ctx.fillRect(-16, -25, 32, 50);
  ctx.fillStyle = '#353832'; ctx.fillRect(-12, -18, 24, 10);
  ctx.fillStyle = '#111'; for (const [x, y] of [[-19, -18], [15, -18], [-19, 8], [15, 8]]) ctx.fillRect(x, y, 4, 12);
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  update(Math.min((now - last) / 1000, 0.05)); last = now;
  draw();
  requestAnimationFrame(frame);
}
next();
requestAnimationFrame(frame);
setup();

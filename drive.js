import { setup } from './app.js';
import { RULES, ROAD_L, ROAD_R, PX_PER_KMH, spawn, tick, pool, lesson, checkpointPool, checkpointQueue } from './rules.js';
import { drawRoad, drawEvent, drawCar, sign, signSpots } from './draw.js';
import { esc, links, ticketView, card, why } from './ticket.js';
import { SIGNS, FAMILIES, DIR, signRule, spawnSign, pass, isKnown } from './signs.js';
import { signStats, recordSign, boxes, due, misses, answer } from './progress.js';
import { newSetup, learn, read } from './wheel.js';

const W = 400, H = 640, CAR_Y = 540, FRONT = CAR_Y - 25, MAX_V = 90;
const TYPES = Object.keys(RULES).filter(t => !['park', 'lights', 'solid'].includes(t)); // these are patrol only
const $ = id => document.getElementById(id);
const ctx = $('road').getContext('2d');
const seen = JSON.parse(localStorage.getItem('td-lessons') || '{}'); // ticket id → times shown after a mistake
const tickets = await (await fetch('tickets.json')).json();
let paused = false, asking = false; // asking = a 🎫 checkpoint ticket waits for an answer
// one queue per drive: a wrong ticket goes back after 3 others (srs.js grade) and the next checkpoints come every 3rd event, not 5th
const cpQueue = checkpointQueue(checkpointPool(tickets, TYPES, SIGNS), boxes, due, misses);
let gap = 5, untilTicket = 5;
const best = JSON.parse(localStorage.getItem('td-drive-best') || '{}'); // longest clean streak per road
let run = 0;
const ROAD = new URLSearchParams(location.search).get('road'); // sign road: a family from signs.js, or null for the normal road
const MODE = ROAD ?? 'road';

let v = 0, pos = 0, carX = 280, nextY = 900, events = [], score = 0, fines = 0, clean = 0, flash = 0, toast = 0, toastText = '', toastRGB = '';
const keys = new Set();
// steering wheel / gamepad: pedal axes learned once per device (wheel.js), then read every frame
const maps = JSON.parse(localStorage.getItem('td-wheel') || '{}');
let cruise = 0; // fixed speed (km/h), 0 = off
let pad = null, calib = null, padBtn = false, braking = false;
function wheel() {
  const gp = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
  $('wheel').hidden = !gp;
  if (!gp) return null;
  const pressed = gp.buttons.some(b => b.pressed);
  if (paused && !asking && pressed && !padBtn) resume(); // any wheel button continues after a lesson
  padBtn = pressed;
  if (calib || (!maps[gp.id] && gp.mapping !== 'standard')) {
    calib ??= newSetup(gp.axes);
    const m = learn(calib, [...gp.axes]);
    if (!m) { $('wheel-msg').textContent = `🎮 საჭე ნაპოვნია. დააჭირეთ ${calib.want === 'gas' ? 'გაზის' : 'მუხრუჭის'} პედალს ბოლომდე, ${calib.phase === 'press' ? 'დაიჭირეთ' : 'ახლა გაუშვით'}.`; return null; }
    maps[gp.id] = m; calib = null; localStorage.setItem('td-wheel', JSON.stringify(maps));
  }
  $('wheel-msg').textContent = '🎮 საჭე მზადაა';
  return read(gp, maps[gp.id]);
}
$('wheel-reset').onclick = () => { calib = newSetup(navigator.getGamepads().find(Boolean).axes); };

function stats() {
  $('score').textContent = `ქულა ${score} · ჯარიმა ${fines} · სუფთა გავლა ${clean} · სერია ${run} (რეკორდი ${best[MODE] ?? 0})`;
  // sign stats: known = right MASTERED times in a row; ✓ right / answered, from sign-road junctions and ticket answers
  const all = Object.keys(SIGNS), fams = Object.keys(FAMILIES).sort((a, b) => (b === ROAD) - (a === ROAD));
  $('sign-sum').textContent = `📊 ნიშნები: ვიცი ${all.filter(c => isKnown(signStats, c)).length}/${all.length}`;
  $('sign-table').innerHTML = fams.map(f => {
    const cs = all.filter(c => SIGNS[c].fam === f);
    return `<tr><th colspan="3">${FAMILIES[f]}: ${cs.filter(c => isKnown(signStats, c)).length}/${cs.length}</th></tr>` + cs.map(c => {
      const s = signStats[c] ?? { ok: 0, n: 0, run: 0 };
      return `<tr><td>${isKnown(signStats, c) ? '✅' : '●'.repeat(Math.min(s.run, 2)) + '○'.repeat(3 - Math.min(s.run, 2))}</td><td><img src="img/signs/${c}.png" alt="" loading="lazy" onerror="this.remove()"> ${c} ${esc(SIGNS[c].name)}</td><td>✓ ${s.ok}/${s.n}</td></tr>`;
    }).join('');
  }).join('');
}

function fine(ev) {
  const r = ev.type === 'junction' ? signRule(ev.sign) : RULES[ev.type];
  score -= r.fine; fines++; flash = 0.6; run = 0;
  if (ev.type === 'junction') recordSign(ev.sign, false);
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
  paused = true; keys.clear(); cruise = 0;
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
  let html;
  if (kind === 'sign') { // signs.js sign: its name, what it allows here, its tickets with the right answer
    const s = SIGNS[ev.sign];
    html = `<img class="sign-art" src="img/signs/${ev.sign}.png" alt="" onerror="this.remove()"><h2 class="sign">${ev.sign} ${esc(s.name)}</h2>` + (s.go ? `<p>აქ ნებადართულია: ${[...s.go].map(d => DIR[d]).join(', ')}</p>` : '') +
      lesson(signRule(ev.sign), tickets, seen, 3).map(t => `<div class="card">${card(t)}</div>`).join('');
  } else { const [name, text] = MEANING[kind](ev); html = `<h2 class="sign">${esc(name)}</h2><p>${esc(text)}</p>`; }
  paused = true; keys.clear(); cruise = 0;
  $('lesson').innerHTML = html + `<button id="go">▶ გაგრძელება <kbd>Enter</kbd></button>`;
  $('lesson').hidden = false; $('lesson').scrollTop = 0;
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

// 🎫 checkpoint: the road stops and asks the next due ticket that no road rule or sign teaches
function checkpoint(ev) {
  ev.done = true;
  const t = cpQueue[0];
  paused = asking = true; keys.clear(); cruise = 0;
  $('lesson').innerHTML = `<h2 class="sign">🎫 ბილეთი #${t.id}</h2><p>${esc(t.q)}</p>` + (t.img ? `<img class="photo" src="img/${t.img}" alt="">` : '') +
    `<div class="opts">${t.a.map((a, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd> ${esc(a)}</button>`).join('')}</div>`;
  $('lesson').hidden = false; $('lesson').scrollTop = 0;
  const pick = i => {
    if (!asking) return;
    asking = false;
    const ok = i === t.c;
    answer(cpQueue, ok); gap = ok ? 5 : 3; untilTicket = Math.min(untilTicket, gap);
    if (ok) {
      score += 10; clean++; toast = 0.8; toastText = '✓ +10'; toastRGB = '48,209,88';
      if (++run > (best[MODE] ?? 0)) { best[MODE] = run; localStorage.setItem('td-drive-best', JSON.stringify(best)); }
      stats(); return resume();
    }
    run = 0; stats();
    $('lesson').innerHTML = `<h2>✗ ბილეთი #${t.id}</h2><div class="card">${card(t)}</div>${why(t)}<button id="go">▶ გაგრძელება <kbd>Enter</kbd></button>`;
    $('lesson').scrollTop = 0;
    $('go').onclick = resume;
  };
  for (const b of $('lesson').querySelectorAll('.opts button')) b.onclick = () => pick(+b.dataset.i);
  checkpoint.pick = pick;
}

// input
addEventListener('keydown', e => {
  if (paused) { if (asking && /^[1-4]$/.test(e.key)) checkpoint.pick(+e.key - 1); else if (!asking && e.key === 'Enter') resume(); return; }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (e.key === 'c' || e.key === 'C') return toggleCruise();
  keys.add(e.key);
});
addEventListener('keyup', e => keys.delete(e.key));
for (const b of document.querySelectorAll('#pads button')) {
  b.onpointerdown = () => keys.add(b.dataset.k);
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys.delete(b.dataset.k);
}
const toggleCruise = () => { cruise = cruise || v < 5 ? 0 : Math.round(v); };
$('cruise').onclick = toggleCruise;
$('pads').oncontextmenu = e => e.preventDefault(); // long-press would open a menu instead of holding gas

function update(dt) {
  const brake = Math.max(keys.has('ArrowDown') || keys.has(' ') ? 1 : 0, pad?.brake ?? 0), gas = Math.max(keys.has('ArrowUp') ? 1 : 0, pad?.gas ?? 0);
  const steer = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0) || (pad?.steer ?? 0);
  braking = brake > 0.05;
  if (braking) cruise = 0;
  v = Math.max(0, Math.min(MAX_V, v + (braking ? -60 * brake : gas > 0.05 ? 25 * gas : -5) * dt));
  if (cruise) cruise = v = Math.max(cruise, v); // gas raises the fixed speed, nothing else lowers it
  carX = Math.max(ROAD_L + 20, Math.min(ROAD_R - 20, carX + steer * 180 * dt));
  const prev = pos;
  pos += v * PX_PER_KMH * dt;
  flash = Math.max(0, flash - dt); toast = Math.max(0, toast - dt);

  while (nextY - pos < 2000) { // one speed zone at a time; other events may sit inside it
    const zone = events.some(e => e.type === 'speed' && e.end > nextY);
    const type = TYPES.filter(t => !(zone && t === 'speed'))[Math.floor(Math.random() * (TYPES.length - zone))];
    events.push(ROAD ? spawnSign(ROAD, nextY) : --untilTicket === 0 ? (untilTicket = gap, { type: 'ticket', y: nextY }) : spawn(type, nextY)); // free drive: every 5th (3rd after a wrong ticket) is a 🎫 checkpoint
    nextY += type === 'speed' && !ROAD ? 600 : 900 + Math.random() * 600;
  }
  for (const ev of events) {
    const r = ev.type === 'junction' ? pass(ev, prev, pos, carX) : ev.type === 'plate' ? undefined : ev.type === 'ticket' ? void (!ev.done && prev < ev.y && pos >= ev.y && checkpoint(ev)) : tick(ev, prev, pos, v, dt);
    if (r === 'fine') fine(ev);
    if (r === 'waste') { score -= 15; toast = 1.2; toastText = '−15 ზედმეტი გაჩერება'; toastRGB = '255,200,60'; stats(); }
    if (r === 'ok') {
      if (ev.type === 'junction') recordSign(ev.sign, true);
      if (++run > (best[MODE] ?? 0)) { best[MODE] = run; localStorage.setItem('td-drive-best', JSON.stringify(best)); }
      score += 10; clean++; toast = 0.8; toastText = '✓ +10'; toastRGB = '48,209,88'; stats(); }
  }
  events = events.filter(e => (e.end ?? e.y) - pos > -800);
}

const sy = y => FRONT - (y - pos); // world y → screen y

function draw() {
  drawRoad(ctx, pos);
  for (const ev of events) drawEvent(ctx, ev, sy);
  drawCar(ctx, carX, CAR_Y, '#f5e65e', braking);

  const zone = events.find(e => e.type === 'speed' && pos >= e.y && pos < e.end);
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(8, 8, 120, 40);
  ctx.fillStyle = zone && v > zone.limit + 5 ? '#ff6b5b' : '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(v)} კმ/სთ`, 16, 36);
  $('cruise').classList.toggle('on', !!cruise);
  if (cruise) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(8, 50, 120, 24); ctx.fillStyle = '#f5e65e'; ctx.font = 'bold 14px system-ui'; ctx.fillText(`⏲ ${cruise} ფიქს.`, 16, 67); }
  if (zone) sign(ctx, 150, 28, '#fff', '#d0021b', zone.limit);
  const j = events.find(e => e.type === 'junction' && e.y > pos && e.y - pos < 700);
  if (j) { // navigator: where you'd like to go; the sign may forbid it
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(296, 8, 96, 40);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`🧭 ${{ L: '←', S: '↑', R: '→' }[j.want]}`, 344, 36);
  }
  if (toast) { ctx.fillStyle = `rgba(${toastRGB},${Math.min(1, toast)})`; ctx.font = `bold ${toastText.length > 8 ? 24 : 40}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(toastText, 200, 300); }
  if (flash) { ctx.fillStyle = `rgba(255,0,0,${flash * 0.5})`; ctx.fillRect(0, 0, W, H); }
}

let last = performance.now();
function frame(now) {
  pad = wheel();
  if (!paused) update(Math.min((now - last) / 1000, 0.05)); last = now;
  draw();
  requestAnimationFrame(frame);
}
stats(); ticketView($('ticket'));
requestAnimationFrame(frame);
setup();
$('road-mode').value = ROAD ?? '';
$('road-mode').onchange = e => { location.search = e.target.value ? `?road=${e.target.value}` : ''; };

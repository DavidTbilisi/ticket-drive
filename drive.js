import { setup } from './app.js';
import { RULES, ROAD_L, ROAD_R, PX_PER_KMH, spawn, tick, pool, lesson, checkpointPool, nextType, settle } from './rules.js';
import { buildQueue, dueCount, totals } from './srs.js';
import { drawRoad, drawEvent, drawCar, sign, signSpots } from './draw.js';
import { camera, drawScene, spots3d, is3D, setView } from './view3d.js';
import { esc, links, ticketView, card, why, compare, mix, similar } from './ticket.js';
import { SIGNS, FAMILIES, DIR, signRule, signQuestion, spawnSign, pass, isKnown, isStarted, askNow } from './signs.js';
import { history, signStats, recordSign, boxes, due, misses, answer, recheck, startLearn } from './progress.js';
import { newSetup, learn, read } from './wheel.js';

let W = 400; // canvas width: 400 from above, wider in 3D
const H = 640, CAR_Y = 540, FRONT = CAR_Y - 25, MAX_V = 90;
const TYPES = Object.keys(RULES).filter(t => !['park', 'lights', 'solid'].includes(t)); // these are patrol only
const $ = id => document.getElementById(id);
const ctx = $('road').getContext('2d');
const seen = JSON.parse(localStorage.getItem('td-lessons') || '{}'); // ticket id → times shown after a mistake
const tickets = await (await fetch('tickets.json')).json();
startLearn(tickets);
let paused = false, asking = false; // asking = a 🎫 checkpoint ticket waits for an answer
// one queue per drive: a wrong ticket goes back after 3 others (srs.js grade) and the next checkpoints come every 3rd event, not 5th
const cpPool = new Set(checkpointPool(tickets, TYPES, SIGNS).map(t => t.id)); // plus the tickets shown after road mistakes (seen)
let cpQueue = [];
const cpReady = () => (cpQueue.length || (cpQueue = buildQueue(tickets.filter(t => cpPool.has(t.id) || seen[t.id]), boxes, Math.random, due, undefined, misses)).length) > 0; // false = nothing left to ask today
const debt = JSON.parse(localStorage.getItem('td-drive-debt') || '{}'); // rules broken on the road → passes still needed
const judged = (type, ok) => { if (RULES[type]) { settle(debt, type, ok); localStorage.setItem('td-drive-debt', JSON.stringify(debt)); } };
let gap = 5, untilTicket = 5;
let recent = [], untilQuiz = 4, passed = []; // sign road: every 4th event asks about a roadside sign you just passed
const best = JSON.parse(localStorage.getItem('td-drive-best') || '{}'); // longest clean streak per road
let run = 0;
const ROAD = new URLSearchParams(location.search).get('road'); // sign road: a family from signs.js, or null for the normal road
const MODE = ROAD ?? 'road';

let v = 0, pos = 0, carX = 280, nextY = 900, events = [], score = 0, fines = 0, clean = 0, flash = 0, toast = 0, toastText = '', toastRGB = '';
const keys = new Set();
// steering wheel / gamepad: pedal axes learned once per device (wheel.js), then read every frame
const maps = JSON.parse(localStorage.getItem('td-wheel') || '{}');
let hold = localStorage.getItem('td-hold') !== '0'; // fixed speed: without pedals the car keeps its speed (on unless switched off)
let pad = null, calib = null, padBtn = false, braking = false;
function wheel() {
  const gp = [...(navigator.getGamepads?.() ?? [])].find(Boolean);
  $('wheel').hidden = !gp;
  if (!gp) return null;
  const pressed = gp.buttons.some(b => b.pressed);
  if (paused && !asking && pressed && !padBtn) $('go').click(); // any wheel button continues after a lesson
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
  $('due').textContent = dueCount(tickets, boxes, due);
  const [right, wrong] = totals(history); $('hist').textContent = `📜 ისტორია: ✓ ${right} · ✗ ${wrong}`;
  // sign stats: known = right MASTERED times in a row; ✓ right / answered, from sign-road junctions and ticket answers
  const all = Object.keys(SIGNS), fams = Object.keys(FAMILIES).sort((a, b) => (b === ROAD) - (a === ROAD));
  $('sign-sum').textContent = `📊 ნიშნები: ვიცი ${all.filter(c => isKnown(signStats, c)).length}/${all.length} · 🌱 ${all.filter(c => isStarted(signStats, c)).length}`;
  $('sign-table').innerHTML = fams.map(f => {
    const cs = all.filter(c => SIGNS[c].fam === f);
    return `<tr><th colspan="3">${FAMILIES[f]}: ${cs.filter(c => isKnown(signStats, c)).length}/${cs.length}</th></tr>` + cs.map(c => {
      const s = signStats[c] ?? { ok: 0, n: 0, run: 0 };
      return `<tr><td>${isKnown(signStats, c) ? '✅' : '●'.repeat(Math.min(s.run, 2)) + '○'.repeat(3 - Math.min(s.run, 2))}</td><td><img src="img/signs/${c}.png" alt="" loading="lazy" onerror="this.remove()"> ${c} ${esc(SIGNS[c].name)}</td><td>✓ ${s.ok}/${s.n}</td></tr>`;
    }).join('');
  }).join('');
}

// the sign that passing this event proves you know: a junction's sign, or STOP, which always asks for a full stop (others can be passed by just driving on)
const signOf = ev => ev.type === 'junction' ? ev.sign : ev.type === 'stop' ? '2.4' : null;
function fine(ev) {
  const r = ev.type === 'junction' ? signRule(ev.sign) : RULES[ev.type];
  score -= r.fine; fines++; flash = 0.6; run = 0;
  if (signOf(ev)) recordSign(signOf(ev), false);
  toast = 1.2; toastText = `−${r.fine}`; toastRGB = '255,90,80'; // on phones the fine cards are below the road
  const ts = lesson(r, tickets, seen);
  for (const t of ts) seen[t.id] = (seen[t.id] ?? 0) + 1;
  recheck(ts); cpQueue = cpQueue.filter(t => !ts.includes(t)); // the answer was just shown: no checkpoint for it now
  localStorage.setItem('td-lessons', JSON.stringify(seen));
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
  openLesson();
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
  paused = true; keys.clear();
  $('lesson').innerHTML = html + `<button id="go">▶ გაგრძელება <kbd>Enter</kbd></button>`;
  openLesson();
  $('go').onclick = resume;
}
$('road').addEventListener('pointerdown', e => {
  const r = e.currentTarget.getBoundingClientRect(), k = Math.min(r.width / W, r.height / H); // canvas is object-fit: contain
  const x = (e.clientX - r.left - (r.width - W * k) / 2) / k, y = (e.clientY - r.top - (r.height - H * k) / 2) / k;
  const zone = events.find(ev => ev.type === 'speed' && pos >= ev.y && pos < ev.end);
  const spots = events.flatMap(ev => (view3 ? spots3d(ev, cam()) : signSpots(ev, sy)).map(([sx, sy, kind, size = 32]) => [sx, sy, kind, ev, size])).concat(zone ? [[150, 28, 'speed', zone, 32]] : []); // + the speed sign in the corner
  const hit = spots.map(s => [Math.hypot(s[0] - x, s[1] - y), s]).filter(([d, s]) => d < s[4]).sort((a, b) => a[0] - b[0])[0];
  if (hit) explain(hit[1][2], hit[1][3]);
});

// a lesson can open under a finger that is tapping the road: that tap must not answer, zoom or close it
let openedAt = 0;
function openLesson() { $('lesson').hidden = false; $('lesson').scrollTop = 0; openedAt = performance.now(); }
$('lesson').addEventListener('click', e => { if (e.isTrusted && performance.now() - openedAt < 400) { e.stopPropagation(); e.preventDefault(); } }, true);

function resume() { paused = false; $('lesson').hidden = true; }

// 🎫 checkpoint: the road stops and asks the next due ticket that no road rule or sign teaches (or that a road mistake showed), then the similar ones that are up too
function checkpoint(ev, asked = new Set()) {
  ev.done = true;
  if (!cpReady()) return;
  const t = mix(cpQueue[0]), sim = similar(cpQueue);
  asked.add(t.id);
  const onward = () => t.g && cpQueue[0]?.g === t.g && !asked.has(cpQueue[0].id) ? checkpoint(ev, asked) : resume();
  question(`<h2 class="sign">🎫 ბილეთი #${t.id}</h2>${sim && `<p class="learnt">${sim}</p>`}<p>${esc(t.q)}</p>` + (t.img ? `<img class="photo" src="img/${t.img}" alt="">` : ''), t.a, i => {
    const ok = i === t.c;
    answer(cpQueue, ok); gap = ok ? 5 : 3; untilTicket = Math.min(untilTicket, gap);
    if (ok) { reward(); return onward(); }
    run = 0; stats();
    $('lesson').innerHTML = `<h2>✗ ბილეთი #${t.id}</h2><div class="card">${card(t)}</div>${why(t)}${compare(t, tickets)}<button id="go">▶ გაგრძელება <kbd>Enter</kbd></button>`;
    $('lesson').scrollTop = 0;
    $('go').onclick = onward;
  });
}

// stops the road and asks; judge gets the chosen answer's index
let pick;
function question(html, answers, judge) {
  paused = asking = true; keys.clear();
  $('lesson').innerHTML = html + `<div class="opts">${answers.map((a, i) => `<button data-i="${i}"><kbd>${i + 1}</kbd> ${esc(a)}</button>`).join('')}</div>`;
  openLesson();
  pick = i => { if (!asking || !answers[i]) return; asking = false; judge(i); };
  for (const b of $('lesson').querySelectorAll('.opts button')) b.onclick = () => pick(+b.dataset.i);
}
function reward() {
  score += 10; clean++; toast = 0.8; toastText = '✓ +10'; toastRGB = '48,209,88';
  if (++run > (best[MODE] ?? 0)) { best[MODE] = run; localStorage.setItem('td-drive-best', JSON.stringify(best)); }
  stats();
}

// 🪧 sign road: what did the sign you just passed mean? One you started first, then one you don't know yet. A wrong one is asked again at the next gate.
const art = c => `<img class="sign-art" src="img/signs/${c}.png" alt="" onerror="this.remove()">`;
// Signs with a low score are asked as you pass them (askNow in signs.js).
const ROAD_SIGN = { yield: '2.3', zebra: '5.19.1', rail: '1.2', speed: '3.24' }; // normal road; STOP counts by stopping (signOf)
function passSign(code) {
  if (!paused && askNow(signStats, code, !!ROAD)) askSign(code);
  else if (ROAD) passed.push(code);
}
function signQuiz(ev) {
  ev.done = true;
  const code = passed.find(c => isStarted(signStats, c)) ?? passed.find(c => !isKnown(signStats, c)) ?? passed.at(-1);
  passed = [];
  if (code) askSign(code);
}
function askSign(code) {
  const { names, right } = signQuestion(code);
  question(`<h2 class="sign">🪧 რას ნიშნავს ეს ნიშანი?</h2>${art(code)}`, names, i => {
    const ok = i === right;
    recordSign(code, ok); if (!ok && ROAD) passed.push(code);
    if (ok) { reward(); return resume(); }
    run = 0; stats();
    const other = Object.keys(SIGNS).find(c => SIGNS[c].fam === SIGNS[code].fam && SIGNS[c].name === names[i]);
    $('lesson').innerHTML = `<h2>✗ არასწორია</h2>${art(code)}<p>ეს არის: <b>${esc(SIGNS[code].name)}</b></p><p>თქვენ აირჩიეთ: ${esc(names[i])}</p>${art(other)}<button id="go">▶ გაგრძელება <kbd>Enter</kbd></button>`;
    $('go').onclick = resume;
  });
}

// input
addEventListener('keydown', e => {
  if (paused) { if (asking && !e.repeat && /^[1-4]$/.test(e.key)) pick(+e.key - 1); else if (!asking && e.key === 'Enter' && !e.target.matches('summary')) { e.preventDefault(); $('go').click(); } return; }
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) { // code = the key's place, so it also works in the Georgian layout
    if (e.code === 'KeyV') return $('view').click();
    if (e.code === 'KeyC') return toggleCruise();
  }
  keys.add(e.key);
});
addEventListener('keyup', e => keys.delete(e.key));
for (const b of document.querySelectorAll('#pads button')) {
  b.onpointerdown = () => keys.add(b.dataset.k);
  b.onpointerup = b.onpointerleave = b.onpointercancel = () => keys.delete(b.dataset.k);
}
const toggleCruise = () => { hold = !hold; localStorage.setItem('td-hold', hold ? '1' : '0'); };
$('cruise').onclick = () => { toggleCruise(); $('cruise').blur(); };
$('pads').oncontextmenu = e => e.preventDefault(); // long-press would open a menu instead of holding gas

function update(dt) {
  const brake = Math.max(keys.has('ArrowDown') || keys.has(' ') ? 1 : 0, pad?.brake ?? 0), gas = Math.max(keys.has('ArrowUp') ? 1 : 0, pad?.gas ?? 0);
  const steer = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0) || (pad?.steer ?? 0);
  braking = brake > 0.05;
  v = Math.max(0, Math.min(MAX_V, v + (braking ? -60 * brake : gas > 0.05 ? 25 * gas : hold ? 0 : -5) * dt));
  carX = Math.max(ROAD_L + 20, Math.min(ROAD_R - 20, carX + steer * 180 * dt));
  yaw += ((v > 3 ? steer * .16 : 0) - yaw) * Math.min(1, dt * 8);
  const prev = pos;
  pos += v * PX_PER_KMH * dt;
  flash = Math.max(0, flash - dt); toast = Math.max(0, toast - dt);

  while (nextY - pos < 2000) { // one speed zone at a time; other events may sit inside it
    const zone = events.some(e => e.type === 'speed' && e.end > nextY);
    const type = nextType(TYPES.filter(t => !(zone && t === 'speed')), debt);
    events.push(ROAD ? (--untilQuiz === 0 ? (untilQuiz = 4, { type: 'ticket', y: nextY, text: '🪧 ნიშანი' }) : spawnSign(ROAD, nextY, Math.random, signStats, recent)) : --untilTicket <= 0 && cpReady() ? (untilTicket = gap, { type: 'ticket', y: nextY }) : spawn(type, nextY)); // free drive: every 5th (3rd after a wrong ticket) is a 🎫 checkpoint
    if (events.at(-1).sign) recent = [...recent.slice(-2), events.at(-1).sign];
    nextY += type === 'speed' && !ROAD ? 600 : 900 + Math.random() * 600;
  }
  for (const ev of events) {
    const r = ev.type === 'junction' ? pass(ev, prev, pos, carX) : ev.type === 'plate' ? void (prev < ev.y && pos >= ev.y && passSign(ev.sign)) : ev.type === 'ticket' ? void (!ev.done && prev < ev.y && pos >= ev.y && (ROAD ? signQuiz : checkpoint)(ev)) : tick(ev, prev, pos, v, dt);
    if (r === 'fine') { judged(ev.type, false); fine(ev); }
    else if (!ROAD && ROAD_SIGN[ev.type] && prev < ev.y && pos >= ev.y) passSign(ROAD_SIGN[ev.type]);
    if (r === 'waste') { score -= 15; toast = 1.2; toastText = '−15 ზედმეტი გაჩერება'; toastRGB = '255,200,60'; stats(); }
    if (r === 'ok') {
      judged(ev.type, true);
      if (signOf(ev)) recordSign(signOf(ev), true);
      reward(); }
  }
  events = events.filter(e => (e.end ?? e.y) - pos > -800);
}

const sy = y => FRONT - (y - pos); // world y → screen y

// 3D: the camera follows behind the car and slides a third as far sideways, so the whole road stays in view
let view3 = is3D(), yaw = 0;
const cam = () => camera({ x: 200 + (carX - 200) * .35, y: pos - 190, h: 150, pitch: .36, f: 350, w: W, H, mid: 310 });
function setSize() {
  W = view3 ? 560 : 400;
  const k = Math.min(2, Math.ceil(devicePixelRatio)); // sharp on phones
  $('road').width = W * k; $('road').height = H * k; ctx.scale(k, k);
  document.body.style.setProperty('--ratio', W / H);
  $('view').textContent = view3 ? '🗺 ხედი ზემოდან' : '🧊 3D ხედი';
}
$('view').onclick = () => { view3 = !view3; setView(view3 ? '3d' : '2d'); setSize(); $('view').blur(); }; // no focus left, or Enter would switch it while driving
setSize();

function draw() {
  if (view3) drawScene(ctx, cam(), events, [{ x: carX, y: pos, color: '#f5e65e', braking, yaw }]);
  else {
    drawRoad(ctx, pos);
    for (const ev of events) drawEvent(ctx, ev, sy);
    drawCar(ctx, carX, CAR_Y, '#f5e65e', braking);
  }

  const zone = events.find(e => e.type === 'speed' && pos >= e.y && pos < e.end);
  ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(8, 8, 120, 40);
  ctx.fillStyle = zone && v > zone.limit + 5 ? '#ff6b5b' : '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'left';
  ctx.fillText(`${Math.round(v)} კმ/სთ`, 16, 36);
  $('cruise').classList.toggle('on', hold);
  if (hold && v) { ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(8, 50, 120, 24); ctx.fillStyle = '#f5e65e'; ctx.font = 'bold 14px system-ui'; ctx.fillText('⏲ ფიქს.', 16, 67); }
  if (zone) sign(ctx, 150, 28, '#fff', '#d0021b', zone.limit);
  const j = events.find(e => e.type === 'junction' && e.y > pos && e.y - pos < 700);
  if (j) { // navigator: where you'd like to go; the sign may forbid it
    ctx.fillStyle = 'rgba(0,0,0,.6)'; ctx.fillRect(W - 104, 8, 96, 40);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 22px system-ui'; ctx.textAlign = 'center'; ctx.fillText(`🧭 ${{ L: '←', S: '↑', R: '→' }[j.want]}`, W - 56, 36);
  }
  if (toast) { ctx.fillStyle = `rgba(${toastRGB},${Math.min(1, toast)})`; ctx.font = `bold ${toastText.length > 8 ? 24 : 40}px system-ui`; ctx.textAlign = 'center'; ctx.fillText(toastText, W / 2, 300); }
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

// Hub, game shell and the 8 ticket games (lanes runs in quiz.html). Every answer feeds the shared Leitner boxes.
import { buildQueue, grade, MASTERED } from './srs.js';
import { GAMES, gameOf, signSets, orderTicket, fits, isYesNo } from './games.js';
import { esc } from './ticket.js';

const $ = id => document.getElementById(id);
const tickets = await (await fetch('tickets.json')).json();
const game = new Map(tickets.map(t => [t.id, gameOf(t)]));
const boxes = JSON.parse(localStorage.getItem('td-boxes') || '{}');
const best = JSON.parse(localStorage.getItem('td-arcade') || '{}'); // best score per game
const learned = list => list.filter(t => (boxes[t.id] ?? 0) >= MASTERED).length;
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const params = new URLSearchParams(location.search), g = params.get('g'), exam = params.has('exam');
const EXAM_N = 30, EXAM_MAX_WRONG = 3, EXAM_MIN = 30;

let pool, queue, t, lives, score, wrong, done, wrongIds, locked, tick, examEnd;

function hub() {
  $('hub').hidden = false;
  const n = learned(tickets);
  $('total').innerHTML = `<b>ნასწავლი ${n} / ${tickets.length}</b> (${Math.round(n * 100 / tickets.length)}%)<div class="bar"><i style="width:${n * 100 / tickets.length}%"></i></div>`;
  $('cards').innerHTML = Object.entries(GAMES).map(([id, gm]) => {
    const list = tickets.filter(x => game.get(x.id) === id), k = learned(list);
    return `<a class="gcard" href="${id === 'lanes' ? 'quiz.html?g=lanes' : `arcade.html?g=${id}`}"><b>${gm.icon} ${gm.name}</b>` +
      `<small>${list.length} ბილეთი · ნასწავლი ${k}${best[id] ? ` · რეკორდი ${best[id]}` : ''}</small>` +
      `<div class="bar"><i style="width:${k * 100 / list.length}%"></i></div></a>`;
  }).join('');
  $('exam').onclick = () => { location.href = 'arcade.html?exam'; };
}

function play() {
  $('play').hidden = false;
  pool = exam ? shuffle(tickets).slice(0, EXAM_N) : tickets.filter(x => game.get(x.id) === g);
  queue = exam ? [...pool] : buildQueue(pool, boxes);
  const first = pool.find(x => x.id === +params.get('t')); // arcade.html?g=signs&t=147 opens that ticket first
  if (first) queue = [first, ...queue.filter(x => x !== first)];
  lives = 3; score = wrong = done = 0; wrongIds = [];
  $('hint').textContent = exam ? `გამოცდა: ${EXAM_N} შემთხვევითი ბილეთი ყველა თამაშიდან, ${EXAM_MIN} წუთი, მაქსიმუმ ${EXAM_MAX_WRONG} შეცდომა.` : GAMES[g].hint;
  if (exam) { examEnd = Date.now() + EXAM_MIN * 60e3; setInterval(clock, 1000); }
  next();
}

function head() {
  const fuel = `<span class="gauge"><i style="width:${lives * 100 / 3}%"></i></span>`;
  $('head').innerHTML = exam
    ? `🎓 ${done}/${EXAM_N} · შეცდომა ${wrong}/${EXAM_MAX_WRONG} · ⏱ <span id="clock"></span>`
    : `${GAMES[g].icon} ${GAMES[g].name} · ${g === 'fuel' ? fuel : '❤'.repeat(lives) + '🖤'.repeat(3 - lives)} · ქულა ${score} · ნასწავლი ${learned(pool)}/${pool.length}`;
  if (exam) clock();
}

function clock() {
  const s = Math.max(0, Math.round((examEnd - Date.now()) / 1000));
  if ($('clock')) $('clock').textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  if (!s && !locked) examOver();
}

function next() {
  clearInterval(tick); $('feedback').innerHTML = ''; locked = false;
  if (exam && (done === EXAM_N || Date.now() > examEnd)) return examOver();
  if (!queue.length) queue = buildQueue(pool, boxes);
  t = queue[0];
  head();
  $('stage').innerHTML = '';
  RENDER[game.get(t.id)](t, $('stage'));
}

// i = chosen answer index; -1 = no answer fits what was done; why = 'time' when the clock ran out
function pick(i, why) {
  if (locked) return;
  locked = true; clearInterval(tick);
  const ok = i === t.c;
  grade(queue, boxes, ok);
  if (exam && !ok) queue.splice(queue.lastIndexOf(t), 1); // the exam asks each ticket once
  localStorage.setItem('td-boxes', JSON.stringify(boxes));
  if (exam) { done++; if (!ok) { wrong++; wrongIds.push(t.id); } } else if (ok) score++; else lives--;
  head();
  if (ok) { $('feedback').innerHTML = '<div class="card good">✓ სწორია!</div>'; setTimeout(next, 900); return; }
  const over = !exam && lives === 0;
  $('feedback').innerHTML = `<div class="card">${why === 'time' ? '⏱ დრო ამოიწურა' : '✗ არასწორია'} — ბილეთი #${t.id}` +
    `<ol>${t.a.map((a, k) => `<li${k === t.c ? ' class="correct"' : ''}>${esc(a)}${k === i ? ' ✗' : ''}</li>`).join('')}</ol></div>` +
    `<button id="next">${over ? '🏁 შედეგი' : '▶ შემდეგი'}</button>`;
  $('next').onclick = over ? runOver : next;
  $('next').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function runOver() {
  const record = score > (best[g] ?? 0);
  if (record) { best[g] = score; localStorage.setItem('td-arcade', JSON.stringify(best)); }
  $('feedback').innerHTML = '';
  $('stage').innerHTML = `<p class="q">🏁 ${g === 'fuel' ? 'საწვავი დამთავრდა' : 'სიცოცხლე დამთავრდა'}. ქულა: <b>${score}</b>${record ? ' — ახალი რეკორდი! 🏆' : ` (რეკორდი ${best[g]})`}</p>` +
    `<p>ნასწავლი: ${learned(pool)}/${pool.length}</p><button id="again" class="mount">▶ თავიდან</button>`;
  $('again').onclick = () => { lives = 3; score = 0; next(); };
}

function examOver() {
  locked = true; clearInterval(tick);
  const pass = wrong <= EXAM_MAX_WRONG && done === EXAM_N;
  $('feedback').innerHTML = '';
  $('stage').innerHTML = `<p class="q">${pass ? '🎉 ჩაბარდა!' : '❌ ვერ ჩაბარდა.'} ${done}/${EXAM_N} ბილეთი, შეცდომა ${wrong} (დასაშვებია ${EXAM_MAX_WRONG}).</p>` +
    (done < EXAM_N ? '<p>დრო ამოიწურა.</p>' : '') +
    (wrongIds.length ? `<p>შეცდომები: ${wrongIds.map(id => `<a href="arcade.html?g=${game.get(id)}&t=${id}">#${id}</a>`).join(' · ')} — ისინი თამაშებში პირველი შეგხვდებათ.</p>` : '') +
    '<button id="again" class="mount">🎓 ახალი გამოცდა</button>';
  $('again').onclick = () => location.reload();
}

// --- game pieces ---
const q = x => `<p class="q">${esc(x.q)}</p>`;
const photo = x => x.img ? `<img class="photo" src="img/${x.img}" alt="">` : '';

// one button per answer; mark = class shown for a moment before the answer counts
function choices(el, x, cls, mark, label = a => esc(a)) {
  const box = document.createElement('div');
  box.className = 'opts ' + cls;
  let chosen = false;
  x.a.forEach((a, i) => {
    const b = document.createElement('button');
    b.innerHTML = label(a, i);
    b.onclick = () => { if (chosen) return; chosen = true; b.classList.add(mark); setTimeout(() => pick(i), 350); };
    box.append(b);
  });
  el.append(box);
  return box;
}

// time limit with a shrinking bar; reading time grows with the text
function countdown(el, x) {
  const secs = 8 + (x.q.length + x.a.join('').length) / 22, end = Date.now() + secs * 1000;
  const bar = el.querySelector('.timer');
  tick = setInterval(() => {
    const left = end - Date.now();
    bar.style.width = `${Math.max(0, left / (secs * 10))}%`;
    if (left <= 0) pick(-1, 'time');
  }, 100);
}

const ICONS = [[/ტრამვა/, '🚋'], [/ავტობუს/, '🚌'], [/სასწრაფო/, '🚑'], [/სატვირთო/, '🚚'], [/მოტოციკლ|კვადროციკლ/, '🏍'],
  [/მოპედ/, '🛵'], [/ველოსიპედ/, '🚲'], [/ტრაქტორ/, '🚜'], [/ოპერატიული|პოლიცი/, '🚓']];
const icon = v => ICONS.find(([re]) => re.test(v))?.[1] ?? '🚗';

const RENDER = {
  // tap the vehicles in the order they may go; other tickets: give the green light to an answer
  dispatch(x, el) {
    el.innerHTML = q(x) + photo(x);
    const ot = orderTicket(x);
    if (!ot) return choices(el, x, 'lights', 'go');
    el.insertAdjacentHTML('beforeend', '<div>გზაჯვარედინთან ელოდება — შეეხეთ იმ რიგით, როგორც უნდა გაიარონ:</div><div class="chips wait"></div><div>გაიარა:</div><div class="chips passed"></div>');
    const wait = el.querySelector('.wait'), passed = el.querySelector('.passed');
    for (const v of shuffle(ot.vehicles)) {
      const b = document.createElement('button');
      b.textContent = `${icon(v)} ${v}`; b.dataset.v = v;
      b.onclick = () => {
        if (locked) return;
        (b.parentNode === wait ? passed : wait).append(b); // tap again to send it back
        [...passed.children].forEach((c, k) => { c.dataset.n = k + 1; });
        if (wait.children.length) return;
        const order = [...passed.children].map(c => c.dataset.v);
        setTimeout(() => pick(ot.stages.findIndex(s => fits(order, s))), 400);
      };
      wait.append(b);
    }
  },
  // answers around the officer, left and right of him
  officer(x, el) {
    el.innerHTML = q(x) + photo(x);
    const box = choices(el, x, 'officer', 'on', (a, i) => `${i % 2 ? '' : '⬅ '}${esc(a)}${i % 2 ? ' ➡' : ''}`);
    const rows = Math.ceil(x.a.length / 2);
    [...box.children].forEach((b, i) => { b.style.gridColumn = i % 2 ? 3 : 1; b.style.gridRow = Math.floor(i / 2) + 1; });
    box.insertAdjacentHTML('afterbegin', `<div class="man" style="grid-row:1 / span ${rows}">👮</div>`);
  },
  // pick every sign that fits, then mount them; other sign tickets: hang the right plaque on the post
  signs(x, el) {
    el.innerHTML = q(x) + photo(x);
    const ss = signSets(x);
    if (!ss) { el.insertAdjacentHTML('beforeend', '<div class="post">ბოძი: ჩამოკიდეთ სწორი დაფა</div>'); return choices(el, x, 'plaques', 'on'); }
    const ROM = ['I', 'II', 'III', 'IV', 'V', 'VI'];
    el.insertAdjacentHTML('beforeend', `<div class="roman">${ROM.slice(0, ss.n).map((r, k) => `<button data-k="${k + 1}">${r}</button>`).join('')}</div>` +
      '<button class="mount">📌 დადგმა (არცერთი — თუ არაფერი მონიშნულა)</button>');
    for (const b of el.querySelectorAll('.roman button')) b.onclick = () => b.classList.toggle('on');
    el.querySelector('.mount').onclick = () => {
      const sel = [...el.querySelectorAll('.roman .on')].map(b => +b.dataset.k).join();
      pick(ss.sets.findIndex(s => s.join() === sel));
    };
  },
  // windscreen photo against the clock; yes/no tickets are brake and gas pedals
  dashcam(x, el) {
    el.innerHTML = q(x) + `<div class="timer"></div><div class="windshield">${photo(x)}</div>`;
    countdown(el, x);
    if (!isYesNo(x)) return choices(el, x, 'cam', 'on');
    const no = x.a.findIndex(a => /^არ(ც)?\s/.test(a));
    el.insertAdjacentHTML('beforeend', `<div class="pedals"><button class="brake">${esc(x.a[no])}</button><button class="gas">${esc(x.a[1 - no])}</button></div>`);
    el.querySelector('.brake').onclick = () => pick(no);
    el.querySelector('.gas').onclick = () => pick(1 - no);
  },
  dashboard(x, el) { el.innerHTML = q(x) + photo(x) + '<div class="panel"></div>'; el.querySelector('.panel').append(choices(el, x, 'switches', 'on')); },
  medic(x, el) { el.innerHTML = '<div style="font-size:40px">🚑🩹</div>' + q(x) + photo(x); choices(el, x, 'medic', 'on'); },
  judge(x, el) { el.innerHTML = '<div style="font-size:40px">⚖️👨‍⚖️</div>' + q(x) + photo(x); choices(el, x, 'judge', 'stamped'); },
  fuel(x, el) { el.innerHTML = q(x) + photo(x); choices(el, x, 'fuel', 'on'); },
  lanes(x, el) { el.innerHTML = q(x) + photo(x); choices(el, x, 'plain', 'on'); }, // exam only; the game itself is quiz.html
};

if (exam || GAMES[g]) play(); else hub(); // last: the game pieces above must exist first

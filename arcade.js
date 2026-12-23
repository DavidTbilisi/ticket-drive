// Hub, game shell and the 8 ticket games (lanes runs in quiz.html). Every answer feeds the shared Leitner boxes.
import { buildQueue, nextReview, inProgress, totals, effect, recall, MASTERED, GOAL, PACE, today, dueCount, dailyView, passChance, readyStreak, EXAM_N, PASS_WRONG, READY_WRONG, READY_RUN, INTERVAL, LEARN_MIN } from './srs.js';
import { boxes, due, daily, exams, history, goal, setGoal, misses, learn, startLearn, answer, saveExam, exportAll, importAll, mistakes } from './progress.js';
import { setup } from './app.js';
import { GAMES, gameOf, signSets, orderTicket, fits, isYesNo } from './games.js';
import { esc, why as explain, compare, mix, similar, doneText } from './ticket.js';
import { drive } from './dashcam.js';

const $ = id => document.getElementById(id);
const tickets = await (await fetch('tickets.json')).json();
startLearn(tickets);
const game = new Map(tickets.map(t => [t.id, gameOf(t)]));
const best = JSON.parse(localStorage.getItem('td-arcade') || '{}'); // best score per game
const learned = list => list.filter(t => (boxes[t.id] ?? 0) >= MASTERED).length;
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const params = new URLSearchParams(location.search), g = params.get('g'), exam = params.has('exam'), mist = params.has('mistakes'), plan = params.has('today'); // plan = today's reviews and new tickets from all games
const EXAM_MAX_WRONG = PASS_WRONG, EXAM_MIN = 30, LEARN_OK = 0.8; // share remembered that counts as learning

let sim = '', pool, queue, t, lives, score, wrong, done, wrongIds, locked, tick, examEnd;

function hub() {
  $('hub').hidden = false;
  const n = learned(tickets), d = dailyView(daily);
  $('total').innerHTML = `<b>ნასწავლი ${n} / ${tickets.length}</b> (${Math.round(n * 100 / tickets.length)}%) · 🌱 სწავლაში <b>${inProgress(tickets, boxes)}</b><div class="bar"><i style="width:${n * 100 / tickets.length}%"></i></div><small>🌱 = ბოლოს სწორად უპასუხეთ. ნასწავლი ხდება 3 სწორი პასუხით სხვადასხვა დღეს, ყველაზე ადრე მე-5 დღეს.</small>` +
    `<p>📅 დღეს გასამეორებელი: <b>${dueCount(tickets, boxes, due)}</b> · დღის მიზანი ${d.count}/${goal()} · 🔥 ${d.streak} დღე ზედიზედ</p>`;
  showHistory();
  $('goal').innerHTML = Object.entries(PACE).map(([n, days]) => `<option value="${n}"${+n === goal() ? ' selected' : ''}>🎯 მიზანი: ${n}/დღე ≈ ${days} დღე</option>`).join('');
  $('goal').onchange = e => { setGoal(+e.target.value); hub(); };
  const last = exams.slice(-10);
  const pct = maxWrong => Math.round(passChance(tickets, boxes, EXAM_N, maxWrong, learn) * 100), run = readyStreak(exams);
  const mark = e => e.done === EXAM_N && e.wrong <= READY_WRONG ? '🟢' : e.done === EXAM_N && e.wrong <= PASS_WRONG ? '✅' : '❌'; // recomputed: old exams saved pass at 3 wrong
  $('ready').innerHTML = `🎓 ჩაბარების შანსი ახლა: <b>${pct(PASS_WRONG)}%</b> (${EXAM_N - PASS_WRONG}/${EXAM_N}) · ${EXAM_N - READY_WRONG}/${EXAM_N}-ზე: ${pct(READY_WRONG)}% (შეფასება ყუთებიდან)` +
    (last.length ? `<br>ბოლო გამოცდები: ${last.map(mark).join('')} — 🟢 = ${EXAM_N - READY_WRONG}+ სწორი` : '<br>გამოცდა ჯერ არ გაგივლიათ.') +
    `<br>${run >= READY_RUN ? `📅 <b>მზად ხართ: ${run} გამოცდა ზედიზედ ${EXAM_N - READY_WRONG}/${EXAM_N}+ — დაჯავშნეთ ნამდვილი გამოცდა!</b>`
      : `ნამდვილი გამოცდის დაჯავშნამდე: ${run}/${READY_RUN} გამოცდა ზედიზედ ${EXAM_N - READY_WRONG}/${EXAM_N}+`}`;
  // 🧠 is learning happening? remembered after the wait, and a new ticket answered right because a similar one was learned
  const [ok, all] = recall(learn), latest = learn.last ?? [], now = latest.reduce((a, b) => a + b, 0), part = ([a, b] = [0, 0]) => b ? `${Math.round(a * 100 / b)}% (${a}/${b})` : '—';
  $('learn').innerHTML = `🧠 <b>${latest.length < LEARN_MIN ? `სწავლის შემოწმება: კიდევ ${LEARN_MIN - latest.length} გამეორება სხვა დღეს` : now / latest.length >= LEARN_OK ? '✅ სწავლა მუშაობს' : '⚠ ბევრი გავიწყდებათ: ჯერ გასამეორებელი ბილეთები გაიარეთ'}</b>` +
    (all ? `<br>გახსოვთ გამეორებისას: ბოლო ${latest.length}: ${part([now, latest.length])} · სულ: ${part([ok, all])} · ${INTERVAL.slice(1).filter(n => learn[n]).map(n => `${n} დღე: ${part(learn[n])}`).join(' · ')}` : '') +
    `<br>ახალი ბილეთი პირველივე ცდაზე: ჯგუფში პირველი ${part(learn.first)} → მსგავსის შემდეგ ${part(learn.similar)}`;
  // 🎯 the game with the smallest learned share is the place to start
  const share = Object.keys(GAMES).map(id => { const list = tickets.filter(x => game.get(x.id) === id); return [id, learned(list) / list.length, list.length]; });
  const focus = share.sort((a, b) => a[1] - b[1] || b[2] - a[2])[0][0];
  $('cards').innerHTML = Object.entries(GAMES).map(([id, gm]) => {
    const list = tickets.filter(x => game.get(x.id) === id), k = learned(list), r = dueCount(list, boxes, due);
    return `<a class="gcard" href="${id === 'lanes' ? 'quiz.html?g=lanes' : `arcade.html?g=${id}`}"><b>${gm.icon} ${gm.name}${id === focus ? ' 🎯' : ''}</b>` +
      `<small>${list.length} ბილეთი · ნასწავლი ${k} · 🌱 ${inProgress(list, boxes)}${r ? ` · გასამეორებელი ${r}` : ''}${best[id] ? ` · რეკორდი ${best[id]}` : ''}</small>` +
      `<div class="bar"><i style="width:${k * 100 / list.length}%"></i></div></a>`;
  }).join('');
  $('today').onclick = () => { location.href = 'arcade.html?today'; };
  $('exam').onclick = () => { location.href = 'arcade.html?exam'; };
  $('offline').onclick = download;
  const m = mistakes(tickets).length;
  $('mistakes').textContent = `🔁 ჩემი შეცდომები (${m})`;
  $('mistakes').disabled = !m;
  $('mistakes').onclick = () => { location.href = 'arcade.html?mistakes'; };
  $('find').onsubmit = e => {
    e.preventDefault();
    const id = +$('num').value;
    if (game.has(id)) location.href = `arcade.html?g=${game.get(id)}&t=${id}`;
    else $('num').value = '';
  };
  $('save').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([exportAll()], { type: 'application/json' }));
    a.download = `ticket-drive-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  };
  $('load').onchange = async e => {
    try { importAll(await e.target.files[0].text()); location.reload(); }
    catch { $('loadmsg').textContent = '✗ ეს ფაილი Ticket Drive-ის ასლი არ არის.'; }
  };
}

// 📜 why is it still 0? where the tickets stand, right and wrong per day, and what each of the latest answers did
const date = day => new Date(day * 864e5).toISOString().slice(5, 10).split('-').reverse().join('.'); // 24.12: not every browser knows Georgian month names
function showHistory() {
  const [ok, bad] = totals(history), step = n => tickets.filter(x => boxes[x.id] === n).length, days = Object.entries(history.days ?? {});
  const pct = (a, b) => `${Math.round(a * 100 / (a + b))}%`;
  const did = a => ({ wrong: () => 'თავიდან იწყება: 0/3', early: () => `ადრეა, არ ითვლება · დრო: ${date(a[5])}`, up: () => `${a[4] >= MASTERED ? '✅ ნასწავლი' : `🌱 ${a[4]}/3`} · დაბრუნდება: ${date(a[5])}` })[effect(a)]();
  $('history-sum').textContent = `📜 ისტორია: ✓ ${ok} · ✗ ${bad}${ok + bad ? ` (${pct(ok, bad)} სწორი)` : ''}`;
  $('history-body').innerHTML = `<p>ნასწავლამდე 3 ნაბიჯია, თითო სხვადასხვა დღეს:</p><table>` +
    [['🌱 1/3', step(1)], ['🌱 2/3', step(2)], ['✅ ნასწავლი', learned(tickets)], ['✗ ბოლოს შეცდით', tickets.filter(x => misses[x.id] && !boxes[x.id]).length], ['ხვალ გასამეორებელი', tickets.filter(x => due[x.id] === today() + 1).length]].map(([k, n]) => `<tr><td>${k}</td><td>${n}</td></tr>`).join('') + '</table>' +
    (days.length ? `<table><tr><th>დღე</th><th>✓</th><th>✗</th><th>სწორი</th></tr>${days.slice(-7).reverse().map(([d, [a, b]]) => `<tr><td>${date(+d)}</td><td>${a}</td><td>${b}</td><td>${pct(a, b)}</td></tr>`).join('')}</table>` +
      `<p>ბოლო პასუხები:</p><table>${history.last.slice(-20).reverse().map(a => `<tr><td>${a[2] ? '✓' : '✗'}</td><td><a href="arcade.html?g=${game.get(a[1])}&t=${a[1]}">#${a[1]}</a></td><td>${did(a)}</td></tr>`).join('')}</table><p class="small">ისტორია იწერება ${date(+days[0][0])}-დან.</p>` : '<p>პასუხები ჯერ არ ჩაწერილა. ისტორია იწყება შემდეგი პასუხიდან.</p>');
  if (location.hash === '#history') $('history').open = true;
}

// fetch every photo once so sw.js keeps it for offline use
async function download() {
  if (!navigator.serviceWorker?.controller) { $('offline').textContent = 'ერთხელ გადატვირთეთ გვერდი და ისევ სცადეთ'; return; }
  const urls = [...new Set(tickets.filter(x => x.img).flatMap(x => ['img/' + x.img, ...game.get(x.id) === 'dashcam' ? [`img/depth/${x.img}.png`] : []]))];
  let n = 0;
  $('offline').disabled = true;
  navigator.storage?.persist?.(); // ask the browser not to clear photos and progress when space is low
  const worker = async () => { while (urls.length) { await fetch(urls.pop()).catch(() => {}); $('offline').textContent = `📥 ${++n}/${n + urls.length}…`; } };
  await Promise.all(Array.from({ length: 6 }, worker));
  $('offline').textContent = '✅ ყველა ფოტო შენახულია — ინტერნეტის გარეშეც იმუშავებს';
}

function play() {
  $('play').hidden = false;
  pool = exam ? shuffle(tickets).slice(0, EXAM_N) : mist ? mistakes(tickets) : plan ? buildQueue(tickets, boxes, Math.random, due, undefined, misses).slice(0, GOAL) : tickets.filter(x => game.get(x.id) === g);
  queue = exam ? [...pool] : buildQueue(pool, boxes, Math.random, due, undefined, misses);
  const first = pool.find(x => x.id === +params.get('t')); // arcade.html?g=signs&t=147 opens that ticket first
  if (first) queue = [first, ...queue.filter(x => x !== first)];
  lives = 3; score = wrong = done = 0; wrongIds = [];
  $('hint').textContent = exam ? `გამოცდა: ${EXAM_N} შემთხვევითი ბილეთი ყველა თამაშიდან, ${EXAM_MIN} წუთი, მაქსიმუმ ${EXAM_MAX_WRONG} შეცდომა.`
    : plan ? `${GOAL} ბილეთი ყველა თამაშიდან: ჯერ გასამეორებელი, მერე ახალი. შეცდომა ცოტა ხანში დაბრუნდება.` : mist ? 'ბილეთები, რომლებზეც ბოლოს შეცდით. სწორი პასუხი ბილეთს სიიდან აშორებს, შეცდომა — ცოტა ხანში დააბრუნებს.' : GAMES[g].hint;
  if (exam) { examEnd = Date.now() + EXAM_MIN * 60e3; setInterval(clock, 1000); }
  next();
}

function head() {
  const fuel = `<span class="gauge"><i style="width:${lives * 100 / 3}%"></i></span>`;
  $('head').innerHTML = mist || plan ? `${plan ? '📅 დღევანდელი' : '🔁 შეცდომები'} · დარჩა ${queue.length} · დღეს ${dailyView(daily).count}/${goal()} 🔥${dailyView(daily).streak}`
    : exam
    ? `🎓 ${done}/${EXAM_N} · შეცდომა ${wrong}/${EXAM_MAX_WRONG} · ⏱ <span id="clock"></span>`
    : `${GAMES[g].icon} ${GAMES[g].name} · ${g === 'fuel' ? fuel : '❤'.repeat(lives) + '🖤'.repeat(3 - lives)} · ქულა ${score} · ნასწავლი ${learned(pool)}/${pool.length} · 🌱 ${inProgress(pool, boxes)} · დღეს ${dailyView(daily).count}/${goal()} 🔥${dailyView(daily).streak}`;
  if (sim) $('head').innerHTML += `<br>${sim}`;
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
  if ((mist || plan) && !queue.length) { sim = ''; $('stage').innerHTML = `<p class="q">🎉 ${plan ? 'დღევანდელი ბილეთები გაიარეთ!' : 'შეცდომები აღარ დარჩა!'}</p>${plan ? `<a class="mount" href="arcade.html?today">▶ კიდევ ${GOAL}</a>` : ''}<a class="mount" href="arcade.html">⬅ თამაშები</a>`; head(); return; }
  if (!queue.length) queue = buildQueue(pool, boxes, Math.random, due, undefined, misses);
  if (!queue.length) { sim = ''; head(); $('stage').innerHTML = `<p class="q">${doneText(nextReview(pool, boxes, due))}${saveBest() ? ` ქულა: <b>${score}</b> — ახალი რეკორდი! 🏆` : ''}</p><a class="mount" href="arcade.html">⬅ სხვა თამაში</a>`; return; }
  t = mix(queue[0]); sim = exam ? '' : similar(queue);
  head();
  $('stage').innerHTML = '';
  RENDER[game.get(t.id)](t, $('stage'));
}

// i = chosen answer index; -1 = no answer fits what was done; why = 'time' when the clock ran out
function pick(i, why) {
  if (locked) return;
  locked = true; clearInterval(tick);
  const ok = i === t.c;
  answer(queue, ok);
  if (exam && !ok) queue.splice(queue.lastIndexOf(t), 1); // the exam asks each ticket once
  if (exam) { done++; if (!ok) { wrong++; wrongIds.push(t.id); } } else if (mist || plan) {} else if (ok) score++; else lives--;
  head();
  if (ok) { $('feedback').innerHTML = '<div class="card good">✓ სწორია!</div>'; setTimeout(next, 900); return; }
  const over = !exam && lives === 0;
  $('feedback').innerHTML = `<div class="card">${why === 'time' ? '⏱ დრო ამოიწურა' : '✗ არასწორია'} — ბილეთი #${t.id}` +
    `<ol>${t.a.map((a, k) => `<li${k === t.c ? ' class="correct"' : ''}>${esc(a)}${k === i ? ' ✗' : ''}</li>`).join('')}</ol>${explain(t)}${exam ? '' : compare(t, tickets)}</div>` +
    `<button id="next">${over ? '🏁 შედეგი' : '▶ შემდეგი'}</button>`;
  $('next').onclick = over ? runOver : next;
  $('next').focus({ preventScroll: true }); // Enter goes on, also after a mouse click
  $('next').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function saveBest() {
  const record = score > (best[g] ?? 0);
  if (record) { best[g] = score; localStorage.setItem('td-arcade', JSON.stringify(best)); }
  return record;
}

function runOver() {
  const record = saveBest();
  $('feedback').innerHTML = '';
  $('stage').innerHTML = `<p class="q">🏁 ${g === 'fuel' ? 'საწვავი დამთავრდა' : 'სიცოცხლე დამთავრდა'}. ქულა: <b>${score}</b>${record ? ' — ახალი რეკორდი! 🏆' : ` (რეკორდი ${best[g]})`}</p>` +
    `<p>ნასწავლი: ${learned(pool)}/${pool.length}</p><button id="again" class="mount">▶ თავიდან</button>`;
  $('again').onclick = () => { lives = 3; score = 0; next(); };
}

function examOver() {
  locked = true; clearInterval(tick);
  const pass = wrong <= EXAM_MAX_WRONG && done === EXAM_N;
  saveExam({ day: today(), done, wrong, pass });
  $('feedback').innerHTML = '';
  const run = readyStreak(exams);
  $('stage').innerHTML = `<p class="q">${pass ? '🎉 ჩაბარდა!' : '❌ ვერ ჩაბარდა.'} ${done}/${EXAM_N} ბილეთი, შეცდომა ${wrong} (დასაშვებია ${EXAM_MAX_WRONG}).</p>` +
    `<p>${run >= READY_RUN ? `📅 ${run} გამოცდა ზედიზედ ${EXAM_N - READY_WRONG}/${EXAM_N}+ — დაჯავშნეთ ნამდვილი გამოცდა!` : `ზედიზედ ${EXAM_N - READY_WRONG}/${EXAM_N}+: ${run}/${READY_RUN}`}</p>` +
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

// time limit with a shrinking bar; reading time grows with the text. Only in the dashcam game itself:
// in an exam or a review a slow reader is not wrong. Returns the seconds until the car reaches the scene.
function countdown(el, x) {
  if (exam || mist || plan) { el.querySelector('.timer').remove(); return Infinity; }
  const secs = 8 + (x.q.length + x.a.join('').length) / 22;
  let end = Date.now() + secs * 1000, seen = Date.now();
  const bar = el.querySelector('.timer');
  tick = setInterval(() => {
    const now = Date.now();
    if (document.hidden || now - seen > 1500) end += now - seen; // the phone was locked or the tab hidden: that is not a miss
    seen = now;
    const left = end - now;
    bar.style.width = `${Math.max(0, left / (secs * 10))}%`;
    if (left <= 0) pick(-1, 'time');
  }, 100);
  return secs;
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
  // you drive into the photo against the clock; yes/no tickets are brake and gas, the rest are lanes to steer into
  dashcam(x, el) {
    el.innerHTML = q(x) + `<div class="timer"></div><div class="windshield">${photo(x)}</div>`;
    const car = drive(el.querySelector('.windshield'), el.querySelector('.photo'), countdown(el, x));
    if (!isYesNo(x)) {
      const box = choices(el, x, 'cam lanes', 'on', (a, i) => `<small>${[...{ 2: '⬅➡', 3: '⬅⬆➡', 4: '⬅↖↗➡' }[x.a.length] ?? ''][i] ?? ''}</small> ${esc(a)}`);
      [...box.children].forEach((b, i) => b.addEventListener('click', () => car.lane(i, x.a.length)));
      return box;
    }
    const no = x.a.findIndex(a => /^არ(ც)?\s/.test(a));
    el.insertAdjacentHTML('beforeend', `<div class="pedals"><button class="brake">${esc(x.a[no])}</button><button class="gas">${esc(x.a[1 - no])}</button></div>`);
    const press = (i, pedal) => { if (locked) return; pedal(); el.querySelectorAll('.pedals button').forEach(b => { b.disabled = true; }); setTimeout(() => pick(i), 500); };
    el.querySelector('.brake').onclick = () => press(no, car.brake);
    el.querySelector('.gas').onclick = () => press(1 - no, car.gas);
  },
  dashboard(x, el) { el.innerHTML = q(x) + photo(x) + '<div class="panel"></div>'; el.querySelector('.panel').append(choices(el, x, 'switches', 'on')); },
  medic(x, el) { el.innerHTML = '<div style="font-size:40px">🚑🩹</div>' + q(x) + photo(x); choices(el, x, 'medic', 'on'); },
  judge(x, el) { el.innerHTML = '<div style="font-size:40px">⚖️👨‍⚖️</div>' + q(x) + photo(x); choices(el, x, 'judge', 'stamped'); },
  fuel(x, el) { el.innerHTML = q(x) + photo(x); choices(el, x, 'fuel', 'on'); },
  lanes(x, el) { el.innerHTML = q(x) + photo(x); choices(el, x, 'plain', 'on'); }, // exam only; the game itself is quiz.html
};

// keyboard: 1–9 presses that answer (or sign, or vehicle), Enter goes on
addEventListener('keydown', e => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input')) return;
  const b = e.key === 'Enter' ? (e.target.matches('button, a, summary') ? null : $('next') ?? document.querySelector('#stage .mount'))
    : /^[1-9]$/.test(e.key) && !locked ? document.querySelectorAll('#stage :is(.opts, .roman, .pedals, .wait) button')[e.key - 1] : null;
  if (b) { e.preventDefault(); b.click(); }
});

setup();
if (exam || mist || plan || GAMES[g]) play(); else hub(); // last: the game pieces above must exist first

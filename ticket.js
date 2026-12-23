// Ticket view opened by #t<id> links, shared by free drive and patrol.
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
import { RULES } from './rules.js';
import { principle, exception } from './kernel.js';
import { boxes, due } from './progress.js';
import { today } from './srs.js';

// shown after a wrong answer: the ticket's topic, the kernel principle that decides it, and the road rule it teaches when one is linked
const rule = new Map(Object.values(RULES).flatMap(r => r.tickets.map(id => [id, r])));
export function why(t) {
  const r = rule.get(t.id), p = principle(t);
  return `<p class="why">📚 თემა: ${esc(t.cat)}${p ? `<br>🧠 ${p}` : ''}${exception(t) ? '<br>⚠ <b>ეს ბილეთი გამონაკლისია:</b> აქ ზოგადი წესი სწორ პასუხს არ გაძლევთ. დაიმახსოვრეთ, რატომ.' : ''}${r ? `<br>${r.name}${r.text.length ? '' : ': ' + esc(r.text())}` : ''}</p>`;
}

// new answer order each time a ticket is asked, so its position can't be memorised instead of the answer
export function mix(t) {
  const right = t.a[t.c];
  t.a = t.a.map(a => [Math.random(), a]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  t.c = t.a.indexOf(right);
  return t;
}

// "similar tickets 2/4": where the head of the queue stands among the similar tickets asked in a row. Call once per ticket.
let lastG, asked;
export function similar(queue) {
  const g = queue[0].g;
  if (!g || g !== lastG) asked = new Set();
  lastG = g; asked.add(queue[0].id);
  const all = new Set(asked); // a missed one asked again counts once
  for (let k = 0; g && queue[k]?.g === g; k++) all.add(queue[k].id);
  return all.size > 1 ? `🧩 მსგავსი ბილეთები ${asked.size}/${all.size}` : '';
}

export const doneText = days => `🎉 დღეისთვის აქ გასამეორებელი აღარაფერია. შემდეგი გამეორება: ${days === 1 ? 'ხვალ' : `${days} დღეში`}.`;

export const links = ids => ids.map(id => `<a href="#t${id}">#${id}</a>`).join(' · ');

// a ticket with its right answer marked
export const card = t => `<p><b>#${t.id}.</b> ${esc(t.q)}</p>` + (t.img ? `<img class="photo" src="img/${t.img}" alt="">` : '') +
  `<ol>${t.a.map((a, i) => `<li${i === t.c ? ' class="correct"' : ''}>${i === t.c ? '✅ ' : ''}${esc(a)}</li>`).join('')}</ol>`;

// after a miss: the similar tickets already answered, to see what differs. Ones that are up today stay hidden, their answers would be given away
export function compare(t, tickets) {
  const list = tickets.filter(s => t.g && s.g === t.g && s.id !== t.id && boxes[s.id] > 0 && due[s.id] > today());
  return list.length ? `<details class="compare"><summary>🧩 შეადარეთ მსგავსს (${list.length})</summary>${list.map(s => `<div class="tcard">${card(s)}</div>`).join('')}</details>` : '';
}

export async function ticketView(el) {
  const tickets = new Map((await (await fetch('tickets.json')).json()).map(t => [t.id, t]));
  const show = () => {
    const t = tickets.get(+(location.hash.match(/^#t(\d+)$/)?.[1]));
    el.hidden = !t;
    if (!t) return;
    el.innerHTML = `<a href="#">✕ დახურვა</a>` + card(t);
    el.scrollIntoView({ behavior: 'smooth' });
  };
  addEventListener('hashchange', show);
  show();
}

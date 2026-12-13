// Ticket view opened by #t<id> links, shared by free drive and patrol.
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
import { RULES } from './rules.js';
import { principle } from './kernel.js';

// shown after a wrong answer: the ticket's topic, the kernel principle that decides it, and the road rule it teaches when one is linked
const rule = new Map(Object.values(RULES).flatMap(r => r.tickets.map(id => [id, r])));
export function why(t) {
  const r = rule.get(t.id), p = principle(t);
  return `<p class="why">📚 თემა: ${esc(t.cat)}${p ? `<br>🧠 ${p}` : ''}${r ? `<br>${r.name}${r.text.length ? '' : ': ' + esc(r.text())}` : ''}</p>`;
}

export const links = ids => ids.map(id => `<a href="#t${id}">#${id}</a>`).join(' · ');

// a ticket with its right answer marked
export const card = t => `<p><b>#${t.id}.</b> ${esc(t.q)}</p>` + (t.img ? `<img class="photo" src="img/${t.img}" alt="">` : '') +
  `<ol>${t.a.map((a, i) => `<li${i === t.c ? ' class="correct"' : ''}>${i === t.c ? '✅ ' : ''}${esc(a)}</li>`).join('')}</ol>`;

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

// Ticket view opened by #t<id> links, shared by free drive and patrol.
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
import { RULES } from './rules.js';

// shown after a wrong answer: the ticket's topic, plus the road rule it teaches when one is linked
const rule = new Map(Object.values(RULES).flatMap(r => r.tickets.map(id => [id, r])));
export function why(t) {
  const r = rule.get(t.id);
  return `<p class="why">📚 თემა: ${esc(t.cat)}${r ? `<br>${r.name}${r.text.length ? '' : ': ' + esc(r.text())}` : ''}</p>`;
}

export const links = ids => ids.map(id => `<a href="#t${id}">#${id}</a>`).join(' · ');

export async function ticketView(el) {
  const tickets = new Map((await (await fetch('tickets.json')).json()).map(t => [t.id, t]));
  const show = () => {
    const t = tickets.get(+(location.hash.match(/^#t(\d+)$/)?.[1]));
    el.hidden = !t;
    if (!t) return;
    el.innerHTML = `<a href="#">✕ დახურვა</a><p><b>#${t.id}.</b> ${esc(t.q)}</p>` +
      (t.img ? `<img src="img/${t.img}" alt="">` : '') +
      `<ol>${t.a.map((a, i) => `<li${i === t.c ? ' class="correct"' : ''}>${esc(a)}</li>`).join('')}</ol>`;
    el.scrollIntoView({ behavior: 'smooth' });
  };
  addEventListener('hashchange', show);
  show();
}

// Ticket view opened by #t<id> links, shared by free drive and patrol.
export const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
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

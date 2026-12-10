// Which game teaches which ticket, plus answer parsers for the games that need them. Pure; games.test.mjs checks it.
export const GAMES = {
  dispatch: { icon: '🚦', name: 'დისპეჩერი', hint: 'გზაჯვარედინს თქვენ მართავთ: რიგითობის ბილეთებში მანქანებს შეეხეთ იმ რიგით, როგორც უნდა გაიარონ; სხვებში — მწვანე შუქი აუნთეთ სწორ პასუხს.' },
  officer: { icon: '👮', name: 'მარეგულირებელი', hint: 'მარეგულირებლის და სპეციალური სიგნალები: მიმართულება აირჩიეთ, სანამ მანქანები გაჩერებულია.' },
  signs: { icon: '🪧', name: 'გზის ინჟინერი', hint: 'ნიშნების ბილეთები: მონიშნეთ ყველა სწორი ნიშანი (I, II, …) და დადგით ბოძზე.' },
  dashcam: { icon: '🎥', name: 'ვიდეორეგისტრატორი', hint: 'ფოტო თქვენი საქარე მინაა. დრო შეზღუდულია: აირჩიეთ — გაზი თუ მუხრუჭი.' },
  dashboard: { icon: '🎛', name: 'პანელი', hint: 'ფარები, ავარიული შუქი, გაუმართაობა: ჩართეთ სწორი გადამრთველი.' },
  medic: { icon: '🚑', name: 'პირველი დახმარება', hint: 'შემთხვევის ადგილი: აიღეთ სწორი ბარათი აფთიაქიდან.' },
  judge: { icon: '⚖️', name: 'მოსამართლე', hint: 'მძღოლი სასამართლოშია: დაარტყით ბეჭედი სწორ განაჩენს.' },
  fuel: { icon: '⛽', name: 'საწვავი', hint: 'ეკო-მართვა და დამუხრუჭება: სწორი პასუხი საწვავს ზოგავს, არასწორი — წვავს.' },
  lanes: { icon: '🛣', name: 'ზოლები', hint: 'დანარჩენი ბილეთები: შედით სწორი პასუხის ზოლში.' },
};

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const romanIn = s => (s.match(/\b(I|II|III|IV|V|VI)\b/g) ?? []).map(r => ROMAN.indexOf(r) + 1);

// Signs game: each answer → sorted list of sign numbers; null when the ticket isn't a "pick the signs" ticket
// or two answers would need the same selection.
export function signSets(t) {
  if (!t.img || !t.a.every(a => romanIn(a).length || a === 'ყველა' || a === 'არცერთი')) return null;
  const n = Math.max(...t.a.flatMap(romanIn));
  const sets = t.a.map(a => a === 'ყველა' ? Array.from({ length: n }, (_, i) => i + 1) : [...new Set(romanIn(a))].sort());
  const keys = sets.map(s => s.join());
  return new Set(keys).size === keys.length ? { n, sets } : null;
}

// Dispatcher: "ჯერ უნდა გაიაროს A-მ, შემდეგ - B-მ და C-მ, ბოლოს - D-მ" → [['A'], ['B', 'C'], ['D']]
export function stages(a) {
  if (!a.startsWith('ჯერ')) return null;
  return a.replace(/^ჯერ (უნდა გაიაროს|მოძრაობა უნდა დაიწყოს)\s*/, '')
    .split(/,?\s*(?:და\s+)?(?:შემდეგ|მშემდეგ|მერე|ბოლოს)\s*-?\s*/)
    .map(s => s.split(/\s+და\s+/).map(v => v.replace(/^(ჯერ\s+)?(უნდა\s+)?გაიაროს\s+/, '').replace(/[,\s-]+$/, '').trim()).filter(Boolean))
    .filter(s => s.length);
}

// Does a tapped order fit these stages? Vehicles within one stage may be tapped in any order.
export function fits(order, st) {
  let i = 0;
  for (const stage of st) {
    const part = order.slice(i, i + stage.length);
    if (part.length !== stage.length || !stage.every(v => part.includes(v))) return false;
    i += stage.length;
  }
  return i === order.length;
}

// Order tickets where a tapped order picks exactly one answer. Wrong answers may name other vehicles; they just never fit.
export function orderTicket(t) {
  if (!t.a.every(a => a.startsWith('ჯერ'))) return null;
  const st = t.a.map(a => stages(a) ?? []);
  const vehicles = st[t.c].flat();
  if (vehicles.length < 2 || new Set(vehicles).size !== vehicles.length) return null;
  // every order the correct answer allows must fit no other answer
  const orders = st[t.c].reduce((acc, stage) => acc.flatMap(o => perms(stage).map(p => [...o, ...p])), [[]]);
  return orders.every(o => st.every((s, i) => i === t.c || !fits(o, s))) ? { vehicles, stages: st } : null;
}
const perms = a => a.length <= 1 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));

// two answers, one of them the negation: shown as brake / gas pedals
export const isYesNo = t => t.a.length === 2 && t.a.filter(a => /^არ(ც)?\s/.test(a)).length === 1;

export function gameOf(t) {
  const c = t.cat;
  if (orderTicket(t)) return 'dispatch';
  if (signSets(t)) return 'signs';
  if (/მარეგულირებლის|სპეციალური სიგნალის/.test(c)) return 'officer';
  if (/ნიშნები$/.test(c) && c !== 'მძღოლი, მგზავრი და ქვეითი, ნიშნები, კონვეცია') return 'signs';
  if (t.img && /გზაჯვარედინის|შუქნიშნის|გასწრება/.test(c)) return 'dispatch';
  if (t.img) return 'dashcam';
  if (/სანათი|საავარიო|უწესივრობა/.test(c)) return 'dashboard';
  if (/სამედიცინო/.test(c)) return 'medic';
  if (/ადმინისტრაციული/.test(c)) return 'judge';
  if (/ეკო|სამუხრუჭე/.test(c)) return 'fuel';
  return 'lanes';
}

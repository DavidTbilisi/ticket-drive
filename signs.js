// Sign road: signs of one family along the road. Pure logic (no DOM) so signs.test.mjs can check it.
// go = exits you may take at the junction after the sign (L left, S straight, R right); no go = tap-to-learn only.
// tickets = ids in tickets.json whose picture shows this sign (surveyed by hand from the pictures).
import { MASTERED } from './srs.js';
// shortcut: Georgian sign names written from memory of the standard list, check against the official sign catalogue.
const P = { shape: 'circle', fill: '#fff', ring: '#d0021b' }; // prohibitory: white disc, red ring
const M = { shape: 'circle', fill: '#1e5bd8', ring: '#fff', ink: '#fff' }; // mandatory: blue disc, white arrows

export const FAMILIES = { prohib: 'ამკრძალავი ნიშნები', mandatory: 'მიმთითებელი ნიშნები' };

export const SIGNS = {
  '3.1': { fam: 'prohib', name: '„შესვლა აკრძალულია“', look: { shape: 'circle', fill: '#d0021b', ring: '#fff', bar: true }, go: 'LR', place: 'ahead', tickets: [147,  178,  182,  188] },
  '3.2': { fam: 'prohib', name: '„მოძრაობა აკრძალულია“', look: P, go: 'LR', place: 'ahead', tickets: [148,  182,  184,  149,  150,  151,  153,  178,  190] },
  '3.18.1': { fam: 'prohib', name: '„მარჯვნივ მოხვევა აკრძალულია“', look: { ...P, arrow: 'R', slash: true }, go: 'LS', tickets: [164,  179,  187,  188,  213] },
  '3.18.2': { fam: 'prohib', name: '„მარცხნივ მოხვევა აკრძალულია“', look: { ...P, arrow: 'L', slash: true }, go: 'SR', tickets: [165,  180,  181,  187,  188,  166,  213] },
  '3.19': { fam: 'prohib', name: '„მობრუნება აკრძალულია“', look: { ...P, text: '↶', slash: true }, go: 'LSR', tickets: [166,  165,  180,  181,  183] }, // bans U-turns only: left turn stays allowed
  // tap to learn only: the road has nothing to obey them by
  '3.3': { fam: 'prohib', name: '„მექანიკური სატრანსპორტო საშუალების მოძრაობა აკრძალულია“', look: { ...P, text: '🚗🏍' }, tickets: [149,  179,  183,  186,  184] },
  '3.4': { fam: 'prohib', name: '„სატვირთო ავტომობილის მოძრაობა აკრძალულია“', look: { ...P, text: '🚚' }, tickets: [146,  149] },
  '3.5': { fam: 'prohib', name: '„მოტოციკლის მოძრაობა აკრძალულია“', look: { ...P, text: '🏍' }, tickets: [150,  185,  151,  184] },
  '3.6': { fam: 'prohib', name: '„ტრაქტორის მოძრაობა აკრძალულია“', look: { ...P, text: '🚜' }, tickets: [151,  150,  153,  183] },
  '3.7': { fam: 'prohib', name: '„მისაბმელით მოძრაობა აკრძალულია“', look: { ...P, text: '🚗▭' }, tickets: [152,  153,  183] },
  '3.8': { fam: 'prohib', name: '„ცხენშებმული ურმის მოძრაობა აკრძალულია“', look: { ...P, text: '🐎' }, tickets: [154,  182,  184,  185] },
  '3.9': { fam: 'prohib', name: '„ველოსიპედის მოძრაობა აკრძალულია“', look: { ...P, text: '🚲' }, tickets: [155,  150,  151,  200] },
  '3.10': { fam: 'prohib', name: '„ქვეითთა მოძრაობა აკრძალულია“', look: { ...P, text: '🚶' }, tickets: [156,  189] },
  '3.11': { fam: 'prohib', name: '„მასის შეზღუდვა“', look: { ...P, text: '5t' }, tickets: [178] },
  '3.13': { fam: 'prohib', name: '„სიმაღლის შეზღუდვა“', look: { ...P, text: '↕3.5' }, tickets: [157,  158,  159,  182] },
  '3.14': { fam: 'prohib', name: '„სიგანის შეზღუდვა“', look: { ...P, text: '↔2' }, tickets: [159,  160,  157,  178] },
  '3.15': { fam: 'prohib', name: '„სატრანსპორტო საშუალების ღერძზე დატვირთვის შეზღუდვა“', look: { ...P, text: '⚖6t' }, tickets: [157,  159,  179] },
  '3.16': { fam: 'prohib', name: '„მინიმალური დისტანციის შეზღუდვა“', look: { ...P, text: '↔70m' }, tickets: [157,  159,  162,  163,  179,  214] },
  '3.17.1': { fam: 'prohib', name: '„საბაჟო“', look: { ...P, text: 'ბაჟი' }, tickets: [161,  162,  163] },
  '3.17.2': { fam: 'prohib', name: '„საფრთხე“', look: { ...P, text: '!' }, tickets: [162,  161,  163] },
  '3.17.3': { fam: 'prohib', name: '„კონტროლი“', look: { ...P, text: 'კონტ' }, tickets: [163,  161,  162] },
  '3.20': { fam: 'prohib', name: '„გასწრება აკრძალულია“', look: { ...P, text: '🚘🚗' }, tickets: [167,  190,  191,  170,  185] },
  '3.21': { fam: 'prohib', name: '„გასწრების აკრძალვის ზონის დასასრული“', look: { shape: 'circle', fill: '#fff', ring: '#888', slash: '#333', text: '🚘🚗' }, tickets: [170,  167] },
  '3.22': { fam: 'prohib', name: '„სატვირთო ავტომობილისთვის გასწრება აკრძალულია“', look: { ...P, text: '🚚🚗' }, tickets: [152,  167] },
  '3.23': { fam: 'prohib', name: '„სატვირთო ავტომობილისთვის გასწრების აკრძალვის ზონის დასასრული“', look: { shape: 'circle', fill: '#fff', ring: '#888', slash: '#333', text: '🚚🚗' }, tickets: [170] },
  '3.24': { fam: 'prohib', name: '„მაქსიმალური სიჩქარის შეზღუდვა“', look: { ...P, text: '50' }, tickets: [143,  168,  180,  181,  186,  201] },
  '3.25': { fam: 'prohib', name: '„მაქსიმალური სიჩქარის შეზღუდვის ზონის დასასრული“', look: { shape: 'circle', fill: '#fff', ring: '#888', slash: '#333', text: '50' }, tickets: [144,  171,  168,  170] },
  '3.26': { fam: 'prohib', name: '„ხმოვანი სიგნალის მიცემა აკრძალულია“', look: { ...P, text: '📯', slash: true }, tickets: [169,  190] },
  '3.27': { fam: 'prohib', name: '„გაჩერება აკრძალულია“', look: { shape: 'circle', fill: '#1e5bd8', ring: '#d0021b', slash: true, cross: true }, tickets: [172,  192,  181] },
  '3.28': { fam: 'prohib', name: '„დგომა აკრძალულია“', look: { shape: 'circle', fill: '#1e5bd8', ring: '#d0021b', slash: true }, tickets: [173,  189,  172,  207] },
  '3.29': { fam: 'prohib', name: '„დგომა აკრძალულია თვის კენტ რიცხვებში“', look: { shape: 'circle', fill: '#1e5bd8', ring: '#d0021b', slash: true, text: 'I', ink: '#fff' }, tickets: [145,  174,  175,  180,  186,  187,  190] },
  '3.30': { fam: 'prohib', name: '„დგომა აკრძალულია თვის ლუწ რიცხვებში“', look: { shape: 'circle', fill: '#1e5bd8', ring: '#d0021b', slash: true, text: 'II', ink: '#fff' }, tickets: [175,  186,  187,  189] },
  '3.31': { fam: 'prohib', name: '„ყველა შეზღუდვის ზონის დასასრული“', look: { shape: 'circle', fill: '#fff', ring: '#888', slash: '#333' }, tickets: [172] },
  '3.32': { fam: 'prohib', name: '„საშიში ტვირთით მოძრაობა აკრძალულია“', look: { ...P, text: '🚚☣' }, tickets: [176,  152,  185] },
  '3.33': { fam: 'prohib', name: '„ასაფეთქებელი და ადვილად აალებადი ტვირთით მოძრაობა აკრძალულია“', look: { ...P, text: '🚚💥' }, tickets: [177] },
  '4.4': { fam: 'mandatory', name: '„ველოსიპედის ბილიკი“', look: { ...M, text: '🚲' }, tickets: [200] },
  '4.6': { fam: 'mandatory', name: '„მინიმალური სიჩქარის შეზღუდვა“', look: { ...M, text: '40' }, tickets: [201,  168] },
  '4.9': { fam: 'mandatory', name: '„თოვლის ჯაჭვებით მოძრაობა სავალდებულოა“', look: { ...M, text: '⛓' }, tickets: [202] },
  '4.1.1': { fam: 'mandatory', name: '„მოძრაობა პირდაპირ“', look: { ...M, arrow: 'S' }, go: 'S', tickets: [196,  203,  204,  205,  207,  214] },
  '4.1.2': { fam: 'mandatory', name: '„მოძრაობა მარჯვნივ“', look: { ...M, arrow: 'R' }, go: 'R', tickets: [193,  197,  164,  198] },
  '4.1.3': { fam: 'mandatory', name: '„მოძრაობა მარცხნივ“', look: { ...M, arrow: 'L' }, go: 'L', tickets: [206] },
  '4.1.4': { fam: 'mandatory', name: '„მოძრაობა პირდაპირ ან მარჯვნივ“', look: { ...M, arrow: 'SR' }, go: 'SR', tickets: [195,  209,  188,  205] },
  '4.1.5': { fam: 'mandatory', name: '„მოძრაობა პირდაპირ ან მარცხნივ“', look: { ...M, arrow: 'SL' }, go: 'SL', tickets: [208,  213] },
  '4.1.6': { fam: 'mandatory', name: '„მოძრაობა მარჯვნივ ან მარცხნივ“', look: { ...M, arrow: 'LR' }, go: 'LR', tickets: [211,  213,  166,  199] },
  '4.2.1': { fam: 'mandatory', name: '„დაბრკოლების გვერდის ავლა მარჯვნიდან“', look: { ...M, text: '↘' }, go: 'R', place: 'island', tickets: [198,  214,  172] },
  '4.2.2': { fam: 'mandatory', name: '„დაბრკოლების გვერდის ავლა მარცხნიდან“', look: { ...M, text: '↙' }, go: 'L', place: 'island', tickets: [210] },
  '4.2.3': { fam: 'mandatory', name: '„დაბრკოლების გვერდის ავლა მარჯვნიდან ან მარცხნიდან“', look: { ...M, text: '↙↘' }, go: 'LR', place: 'island', tickets: [194,  199] },
};

export const DIR = { L: 'მარცხნივ', S: 'პირდაპირ', R: 'მარჯვნივ' };
export const laneOf = x => x < 147 ? 'L' : x < 253 ? 'S' : 'R'; // road 40..360 in thirds

// a sign as a rule for the mistake lesson (same shape as RULES in rules.js)
export const signRule = code => {
  const s = SIGNS[code], island = s.place === 'island';
  return { name: `ნიშანი ${s.name}`, fine: 100, tickets: s.tickets,
    text: ev => island ? `დაბრკოლებას გვერდი აუარეთ არასწორი მხრიდან. ეს ნიშანი უშვებს მხოლოდ: ${[...s.go].map(d => DIR[d]).join(', ')}.`
      : `წახვედით ${DIR[ev.lane]}, ეს ნიშანი კი უშვებს მხოლოდ: ${[...s.go].map(d => DIR[d]).join(', ')}.` };
};

const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
// half junctions (a sign you must obey), half roadside signs to tap and learn
export function spawnSign(fam, y, rnd = Math.random) {
  const codes = Object.keys(SIGNS).filter(c => SIGNS[c].fam === fam);
  const lanes = codes.filter(c => SIGNS[c].go), plates = codes.filter(c => !SIGNS[c].go);
  const junction = !plates.length || (lanes.length && rnd() < 0.5);
  const sign = pick(junction ? lanes : plates, rnd);
  return junction ? { type: 'junction', y, sign, want: pick(SIGNS[sign].place === 'island' ? 'LR' : 'LSR', rnd) } : { type: 'plate', y, sign };
}

// car at x crosses the junction line: 'ok' or 'fine' (ev.lane remembers where it went)
export function pass(ev, prev, pos, x) {
  if (!(prev < ev.y && pos >= ev.y)) return;
  ev.lane = laneOf(x);
  return SIGNS[ev.sign].go.includes(ev.lane) ? 'ok' : 'fine';
}

// Per-sign stats: stats[code] = { ok, n, run }; run = right answers in a row, MASTERED in a row = known.
// Fed by sign-road junctions and by every ticket answer whose picture shows the sign.
export function record(stats, code, ok) {
  const s = stats[code] ??= { ok: 0, n: 0, run: 0 };
  s.n++; if (ok) { s.ok++; s.run++; } else s.run = 0;
}
export const signsOf = id => Object.keys(SIGNS).filter(c => SIGNS[c].tickets.includes(id));
export const isKnown = (stats, code) => (stats[code]?.run ?? 0) >= MASTERED;

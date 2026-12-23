// Derivation kernel: which principle decides a ticket, read from its topic and answer shapes.
// Ported from Neural-OS-Research tools/driving/split.py shape() + enrich.py hint_for();
// principles from wiki/georgian-driving-exam-b-derivation-kernel.md. Pure; kernel.test.mjs checks it.

// topic → theme, cluster (tools/driving/map.py CLUSTER)
export const CLUSTER = {
  'მოძრაობის უსაფრთხოება': ['T30', 'PROP'], 'მძღოლი, მგზავრი და ქვეითი, ნიშნები, კონვეცია': ['T01', 'PROP'],
  'მოძრაობა, მანევრირება, სავალი ნაწილი': ['T15', 'RULE'], 'შუქნიშნის სიგნალები': ['T10', 'RULE'],
  'გასწრება შემხვედრის გვერდის ავლით': ['T16', 'RULE'], 'ეკო-მართვა': ['T32', 'PROP'], 'ამკრძალავი ნიშნები': ['T05', 'SIGN'],
  'გზაჯვარედინის გავლა': ['T20', 'RULE'], 'გაჩერება დგომა': ['T19', 'RULE'], 'სამედიცინო დახმარება': ['T29', 'PROP'],
  'ადმინისტრაციული კანონი': ['T31', 'PROP'], 'სანათი ხელსაწყოები, ხმოვანი სიგნალი': ['T14', 'PROP'],
  'მარეგულირებლის სიგნალები': ['T11', 'RULE'], 'მაფრთხილებელი ნიშნები': ['T03', 'SIGN'],
  'საინფორმაციო-მაჩვენებელი ნიშნები': ['T07', 'SIGN'], 'ველოსიპედი, მოპედი და პირუტყვის გადარეკვა': ['T27', 'PROP'],
  'გადაზიდვები, ხალხი, ტვირთი': ['T26', 'PROP'], 'სპეციალური სიგნალის გამოყენება': ['T12', 'SIGN'],
  'მიმთითებელი ნიშნები': ['T06', 'SIGN'], 'რკინიგზის გადასასვლელი': ['T21', 'RULE'], 'ბუქსირება': ['T24', 'PROP'],
  'სერვისის ნიშნები': ['T08', 'SIGN'], 'უწესივრობა და მართვის პირობები': ['T02', 'PROP'], 'მოძრაობის სიჩქარე': ['T17', 'NUM'],
  'დამატებითი ინფორმაციის ნიშნები': ['T09', 'SIGN'], 'საავარიო შუქური სიგნალიზაცია': ['T13', 'SIGN'],
  'პრიორიტეტის ნიშნები': ['T04', 'SIGN'], 'სამუხრუჭე მანძილი, დისტანცია': ['T18', 'NUM'],
  'მოძრაობა ავტომაგისტრალზე': ['T22', 'RULE'], 'საგზაო მონიშვნა': ['T28', 'SIGN'],
  'საცხოვრებელი ზონა, სამარშრუტოს პრიორიტეტი': ['T23', 'RULE'], 'სასწავლო სვლა': ['T25', 'NUM'],
};

const POLAR = ['ეკრძალება', 'აქვს უფლება', 'ვალდებულია', 'დაარღვევს', 'აკრძალულია', 'დასაშვებია', 'არღვევს', 'სავალდებულოა', 'დაუშვებელია', 'საჭიროა'];
const INCL = ['როგორც', 'ასევე', 'ყველა', 'ნებისმიერ'];
const ROMAN = /^(მხოლოდ\s+)?[IV]+(\s*(და|,)\s*[IV]+)*$/;

// the answer-option shape, first match wins (same order as split.py)
export function shape(t) {
  const o = t.a.map(x => x.trim()), body = o.join(' | ');
  if (o.length === 2 && POLAR.some(p => body.includes(p))) return 's1-polar';
  if (o.some(x => ROMAN.test(x))) return 's2-roman';
  if (body.includes('მხოლოდ') || INCL.some(i => body.includes(i))) return 's3-only-incl';
  if (body.split('მძღოლ').length > 2) return 's4-actor';
  if (body.includes('მიმართულებით')) return 's5-direction';
  if (/\d/.test(o[t.c])) return 's6-numeric';
  return 's7-free';
}

const LATTICE = 'P3 უპირატესობის კიბე: მარეგულირებელი › შუქნიშანი › ნიშნები › მარჯვენა ხელის წესი · P4 ტრამვაი და ქვეითი პირველები არიან · P5 ვინც უხვევს, იწყებს, უკუსვლით მოძრაობს ან ზოლს იცვლის — ის უთმობს მას, ვინც უკვე გზაზეა';
const HINT = {
  's1-polar': 'P1 უსაფრთხოება ყველაფერზე მაღლა — როგორც წესი, სწორია ყველაზე ფრთხილი, დამცავი პასუხი: ვალდებულება არსებობს, აკრძალვა მოქმედებს. P6: თუ ხილვადობა ან მანძილი საკმარისი არ არის, ან ვერ დარწმუნდი — მანევრი აკრძალულია.',
  's2-roman': 'P9 ნიშნის გრამატიკა — ჯერ ფორმა და ფერი, მერე შიდა სიმბოლო: △ აფრთხილებს · წითელი ○ კრძალავს · ლურჯი ○ ავალდებულებს · ▭ გატყობინებს · ⬦ მთავარი გზა · ▽ დაუთმე.',
  's3-only-incl': 'P2 კანონი სიებს წერს, ბილეთი კი ყოფს — ამიტომ „ამ ბილეთში ჩამოთვლილი ნებისმიერი“, „როგორც … ასევე …“ და „ან“-იანი პასუხი უფრო ხშირად სწორია, ვიდრე „მხოლოდ …“. აირჩიე ყველაზე ფართო პასუხი, რომელიც მართალია.',
  's4-actor': 'პასუხი კი არ დაიმახსოვრო, წესებიდან გამოიყვანე (დამახსოვრებული პასუხი სარკისებურ სურათზე ცდება) — ' + LATTICE + '.',
  's5-direction': 'პასუხი კი არ დაიმახსოვრო, წესებიდან გამოიყვანე (დამახსოვრებული პასუხი სარკისებურ სურათზე ცდება) — ' + LATTICE + '.',
  's6-numeric': 'P7/P8 რიცხვი ზუსტად უნდა გახსოვდეს — ვარიანტები განგებ ახლო-ახლოა, მიახლოებით ვერ გამოიცნობ. გართულება (მისაბმელი, ბუქსირება, სასწავლო სვლა) ზღვარს ყოველთვის ამცირებს, არასდროს ზრდის.',
};

// the kernel principle that decides the ticket, '' when none fires (enrich.py hint_for)
export function principle(t) {
  const [theme, cluster] = CLUSTER[t.cat] ?? [];
  const sh = shape(t);
  if (theme === 'T32') return 'P11 ეკო-ლოგიკა — ერთი ჯაჭვი წყვეტს ყველაფერს: რაც ძრავას უფრო მძიმედ ან უფრო დიდხანს ამუშავებს, მეტ საწვავს წვავს, მეტს აბინძურებს და მეტად ცვეთს. სწორია პასუხი, რომელიც დატვირთვას ამცირებს.';
  if (sh === 's3-only-incl' && t.img) return 'E1 — სურათიან ბილეთში P2-ს ნუ ენდობი: აქ სცენა წყვეტს და არა პასუხების ფორმა. წაიკითხე სიტუაცია და გამოიყვანე: ' + LATTICE + '.';
  return HINT[sh] ?? (cluster === 'SIGN' ? HINT['s2-roman'] : '');
}

// tickets whose right answer goes against their own principle: P1 (careful answer) but the right one permits,
// P2 (widest answer) but the right one is narrower than an answer on offer. The learner must know, or the hint teaches the wrong thing.
const PERMITS = /^(აქვს უფლება|უფლება აქვ|დასაშვებია|მოძრაობა ნებადართულია|არ (ეკრძალება|დაარღვევს|არღვევს|არის ვალდებული|არის აკრძალული|არის? სავალდებულო))/;
const WIDE = /როგორც|ასევე|აგრეთვე|ყველა|ნებისმიერ/;
export function exception(t) {
  const right = t.a[t.c].trim(), p = principle(t);
  if (p.startsWith('P1 ')) return PERMITS.test(right);
  return p.startsWith('P2 ') && !WIDE.test(right) && t.a.some(a => WIDE.test(a));
}

// Sign road: signs of one family along the road. Pure logic (no DOM) so signs.test.mjs can check it.
// go = exits you may take at the junction after the sign (L left, S straight, R right); no go = tap-to-learn only.
// tickets = ids in tickets.json whose picture shows this sign (surveyed by hand from the pictures).
import { MASTERED } from './srs.js';
// All 289 signs of the Figma file "DriveLab — 2D Driving Academy" (page 04 · Traffic signs); artwork in img/signs/<code>.png.
// shortcut: Georgian names written from memory or translated from Figma's English names, check against the official sign catalogue.
// shortcut: links come from all 532 ticket pictures; the 83 signs still at tickets: [] appear in none of them (a few may hide as tiny or blurry signs in road scenes).
const P = { shape: 'circle', fill: '#fff', ring: '#d0021b' }; // prohibitory: white disc, red ring
const M = { shape: 'circle', fill: '#1e5bd8', ring: '#fff', ink: '#fff' }; // mandatory: blue disc, white arrows

export const FAMILIES = { warn: 'მაფრთხილებელი ნიშნები', priority: 'პრიორიტეტის ნიშნები', prohib: 'ამკრძალავი ნიშნები', mandatory: 'მიმთითებელი ნიშნები',
  special: 'განსაკუთრებულ მითითებათა ნიშნები', service: 'სერვისის ნიშნები', info: 'საინფორმაციო-მაჩვენებელი ნიშნები', extra: 'დამატებითი ინფორმაციის დაფები' };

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
  '3.12': { fam: 'prohib', name: '„სატრანსპორტო საშუალების ღერძზე დატვირთვის შეზღუდვა“', look: { ...P, text: '⚖6t' }, tickets: [157,  159,  179] },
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
  '4.8': { fam: 'mandatory', name: '„თოვლის ჯაჭვებით მოძრაობა სავალდებულოა“', look: { ...M, text: '⛓' }, tickets: [202] },
  '4.1.1': { fam: 'mandatory', name: '„მოძრაობა პირდაპირ“', look: { ...M, arrow: 'S' }, go: 'S', tickets: [196,  203,  204,  205,  207,  214] },
  '4.1.2': { fam: 'mandatory', name: '„მოძრაობა მარჯვნივ“', look: { ...M, arrow: 'R' }, go: 'R', tickets: [193,  197,  164,  198] },
  '4.1.3': { fam: 'mandatory', name: '„მოძრაობა მარცხნივ“', look: { ...M, arrow: 'L' }, go: 'L', tickets: [206] },
  '4.1.4': { fam: 'mandatory', name: '„მოძრაობა პირდაპირ ან მარჯვნივ“', look: { ...M, arrow: 'SR' }, go: 'SR', tickets: [195,  209,  188,  205] },
  '4.1.5': { fam: 'mandatory', name: '„მოძრაობა პირდაპირ ან მარცხნივ“', look: { ...M, arrow: 'SL' }, go: 'SL', tickets: [208,  213] },
  '4.1.6': { fam: 'mandatory', name: '„მოძრაობა მარჯვნივ ან მარცხნივ“', look: { ...M, arrow: 'LR' }, go: 'LR', tickets: [211,  213,  166,  199] },
  '4.2.1': { fam: 'mandatory', name: '„დაბრკოლების გვერდის ავლა მარჯვნიდან“', look: { ...M, text: '↘' }, go: 'R', place: 'island', tickets: [198,  214,  172] },
  '4.2.2': { fam: 'mandatory', name: '„დაბრკოლების გვერდის ავლა მარცხნიდან“', look: { ...M, text: '↙' }, go: 'L', place: 'island', tickets: [210] },
  '4.2.3': { fam: 'mandatory', name: '„დაბრკოლების გვერდის ავლა მარჯვნიდან ან მარცხნიდან“', look: { ...M, text: '↙↘' }, go: 'LR', place: 'island', tickets: [194,  199] },
  // from Figma, tap to learn only
  '1.1': { fam: 'warn', name: '„რკინიგზის გადასასვლელი ბარიერით“', tickets: [93, 95, 98, 103, 105, 120] },
  '1.2': { fam: 'warn', name: '„რკინიგზის გადასასვლელი ბარიერის გარეშე“', tickets: [93, 95, 96, 98, 103] },
  '1.3.1': { fam: 'warn', name: '„ერთლიანდაგიანი რკინიგზა“', tickets: [99, 120] },
  '1.3.2': { fam: 'warn', name: '„მრავალლიანდაგიანი რკინიგზა“', tickets: [99] },
  '1.4.1': { fam: 'warn', name: '„რკინიგზის გადასასვლელთან მიახლოება“', tickets: [93, 103, 122] },
  '1.4.2': { fam: 'warn', name: '„რკინიგზის გადასასვლელთან მიახლოება“', tickets: [93, 95, 175] },
  '1.4.3': { fam: 'warn', name: '„რკინიგზის გადასასვლელთან მიახლოება“', tickets: [369, 370, 371, 521, 528, 710, 715, 716, 717, 718] },
  '1.4.4': { fam: 'warn', name: '„რკინიგზის გადასასვლელთან მიახლოება“', tickets: [93, 103] },
  '1.4.5': { fam: 'warn', name: '„რკინიგზის გადასასვლელთან მიახლოება“', tickets: [103] },
  '1.4.6': { fam: 'warn', name: '„რკინიგზის გადასასვლელთან მიახლოება“', tickets: [93] },
  '1.5': { fam: 'warn', name: '„ტრამვაის ხაზთან გადაკვეთა“', tickets: [95, 98] },
  '1.6': { fam: 'warn', name: '„თანაბარმნიშვნელოვანი გზების გადაკვეთა“', tickets: [96, 104, 124, 128, 129, 131, 135, 137, 139] },
  '1.7.1': { fam: 'warn', name: '„მეორეხარისხოვან გზასთან გადაკვეთა“', tickets: [104, 128, 139, 141, 142] },
  '1.7.2': { fam: 'warn', name: '„მეორეხარისხოვანი გზის მიერთება მარჯვნიდან“', tickets: [129, 130, 141, 142] },
  '1.7.3': { fam: 'warn', name: '„მეორეხარისხოვანი გზის მიერთება მარცხნიდან“', tickets: [130, 141, 142] },
  '1.7.4': { fam: 'warn', name: '„მეორეხარისხოვანი გზის მიერთება“', tickets: [130] },
  '1.7.5': { fam: 'warn', name: '„მეორეხარისხოვანი გზის მიერთება“', tickets: [129, 141, 142] },
  '1.7.6': { fam: 'warn', name: '„მეორეხარისხოვანი გზის მიერთება“', tickets: [130] },
  '1.7.7': { fam: 'warn', name: '„მეორეხარისხოვანი გზის მიერთება“', tickets: [] },
  '1.8': { fam: 'warn', name: '„წრიული მოძრაობის გზაჯვარედინი“', tickets: [212] },
  '1.9': { fam: 'warn', name: '„შუქნიშნით რეგულირება“', tickets: [121] },
  '1.10': { fam: 'warn', name: '„გასახსნელი ხიდი“', tickets: [105, 266] },
  '1.11': { fam: 'warn', name: '„სანაპიროზე გასასვლელი“', tickets: [96, 105, 266] },
  '1.12.1': { fam: 'warn', name: '„სახიფათო მოსახვევი“', tickets: [107, 121, 164, 165, 198] },
  '1.12.2': { fam: 'warn', name: '„სახიფათო მოსახვევი მარცხნივ“', tickets: [106] },
  '1.13.1': { fam: 'warn', name: '„სახიფათო მოსახვევები“', tickets: [100, 111, 112, 164, 165] },
  '1.13.2': { fam: 'warn', name: '„სახიფათო მოსახვევები“', tickets: [106] },
  '1.14': { fam: 'warn', name: '„ციცაბო დაღმართი“', tickets: [102, 107, 146] },
  '1.15': { fam: 'warn', name: '„ციცაბო აღმართი“', tickets: [102, 107, 108] },
  '1.16': { fam: 'warn', name: '„მოლიპული გზა“', tickets: [108, 109, 110, 111, 117, 202] },
  '1.17': { fam: 'warn', name: '„უსწორმასწორო გზა“', tickets: [97, 100, 105, 108, 109, 281] },
  '1.18': { fam: 'warn', name: '„ხელოვნური უსწორმასწორობა“', tickets: [108, 109] },
  '1.19': { fam: 'warn', name: '„ხრეშის გამოტყორცნა“', tickets: [110, 117, 202] },
  '1.20': { fam: 'warn', name: '„სახიფათო გვერდულა“', tickets: [100, 109, 110, 117, 202] },
  '1.21.1': { fam: 'warn', name: '„გზის შევიწროება“', tickets: [104, 106, 111, 140, 175] },
  '1.21.2': { fam: 'warn', name: '„გზის შევიწროება მარჯვნიდან“', tickets: [112] },
  '1.21.3': { fam: 'warn', name: '„გზის შევიწროება მარცხნიდან“', tickets: [112] },
  '1.22': { fam: 'warn', name: '„ორმხრივი მოძრაობა“', tickets: [104, 111, 112, 113] },
  '1.23': { fam: 'warn', name: '„ქვეითთა გადასასვლელი“', tickets: [114, 115] },
  '1.24': { fam: 'warn', name: '„ბავშვები“', tickets: [97, 101, 114, 115] },
  '1.25': { fam: 'warn', name: '„ველოსიპედის ბილიკთან გადაკვეთა“', tickets: [116, 200] },
  '1.26': { fam: 'warn', name: '„საგზაო სამუშაოები“', tickets: [97, 101, 194, 210] },
  '1.27': { fam: 'warn', name: '„პირუტყვის გადარეკვა“', tickets: [] },
  '1.28': { fam: 'warn', name: '„გარეული ცხოველები“', tickets: [100] },
  '1.29': { fam: 'warn', name: '„ქვების ჩამოცვენა“', tickets: [97, 107, 110, 117] },
  '1.30': { fam: 'warn', name: '„გვერდითი ქარი“', tickets: [118, 119, 263] },
  '1.31': { fam: 'warn', name: '„დაბლა მფრინავი თვითმფრინავები“', tickets: [118, 119] },
  '1.32': { fam: 'warn', name: '„გვირაბი“', tickets: [506] },
  '1.33': { fam: 'warn', name: '„საცობი“', tickets: [120, 224] },
  '1.34': { fam: 'warn', name: '„სხვა საფრთხე“', tickets: [96, 118, 119, 121, 133, 169] },
  '1.35.1': { fam: 'warn', name: '„მოსახვევის მიმართულება“', tickets: [] },
  '1.35.2': { fam: 'warn', name: '„მოსახვევის მიმართულება“', tickets: [] },
  '1.35.3': { fam: 'warn', name: '„მოსახვევის მიმართულება“', tickets: [] },
  '1.35.4': { fam: 'warn', name: '„მოსახვევის მიმართულება“', tickets: [122] },
  '1.35.5': { fam: 'warn', name: '„მოსახვევის მიმართულება“', tickets: [] },
  '1.35.6': { fam: 'warn', name: '„მოსახვევის მიმართულება“', tickets: [] },
  '1.36.1': { fam: 'warn', name: '„მიმართულება T-ს მაგვარ გზაჯვარედინზე“', tickets: [99, 123] },
  '1.36.2': { fam: 'warn', name: '„მიმართულება T-ს მაგვარ გზაჯვარედინზე“', tickets: [99] },
  '2.1': { fam: 'priority', name: '„მთავარი გზა“', tickets: [124, 125, 126, 137, 139, 195, 205, 241, 282, 283] },
  '2.2': { fam: 'priority', name: '„მთავარი გზის დასასრული“', tickets: [126, 127] },
  '2.3': { fam: 'priority', name: '„გზა დაუთმეთ“', tickets: [124, 131, 132, 133, 135, 140, 195, 206, 208, 209, 211, 215, 217, 220, 221] },
  '2.4': { fam: 'priority', name: '„მოძრაობა გაუჩერებლად აკრძალულია“', tickets: [133, 134, 161] },
  '2.5': { fam: 'priority', name: '„შემხვედრი მოძრაობის უპირატესობა“', tickets: [113, 124, 131, 133, 135, 136, 137, 140, 167, 280] },
  '2.6': { fam: 'priority', name: '„უპირატესობა შემხვედრ მოძრაობასთან“', tickets: [131, 135, 137, 138, 139, 140, 229] },
  '3.15': { fam: 'prohib', name: '„სიგრძის შეზღუდვა“', tickets: [157, 159, 179] },
  '3.34': { fam: 'prohib', name: '„ხანძარსაწინააღმდეგო ჰიდრანტთან გაჩერება აკრძალულია“', tickets: [] },
  '4.3': { fam: 'mandatory', name: '„წრიული მოძრაობა“', tickets: [212, 245] },
  '4.5': { fam: 'mandatory', name: '„ქვეითთა ბილიკი“', tickets: [114, 115, 169] },
  '4.7': { fam: 'mandatory', name: '„მინიმალური სიჩქარის შეზღუდვის დასასრული“', tickets: [] },
  '4.9.1': { fam: 'mandatory', name: '„საშიში ტვირთით სატრანსპორტო საშუალებების მოძრაობის მიმართულება (პირდაპირ)“', tickets: [222] },
  '4.9.2': { fam: 'mandatory', name: '„საშიში ტვირთით სატრანსპორტო საშუალებების მოძრაობის მიმართულება (მარჯვნივ)“', tickets: [] },
  '4.9.3': { fam: 'mandatory', name: '„საშიში ტვირთით სატრანსპორტო საშუალებების მოძრაობის მიმართულება (მარცხნივ)“', tickets: [176, 177] },
  '5.1': { fam: 'special', name: '„ავტომაგისტრალი“', tickets: [222] },
  '5.2': { fam: 'special', name: '„ავტომაგისტრალის დასასრული“', tickets: [223] },
  '5.3': { fam: 'special', name: '„ჩქაროსნული გზა“', tickets: [216, 224, 264, 265] },
  '5.4': { fam: 'special', name: '„ჩქაროსნული გზის დასასრული“', tickets: [149, 225] },
  '5.5': { fam: 'special', name: '„ცალმხრივი მოძრაობის გზა“', tickets: [216, 226] },
  '5.6': { fam: 'special', name: '„ცალმხრივი მოძრაობის გზის დასასრული“', tickets: [227] },
  '5.7.1': { fam: 'special', name: '„გასვლა ცალმხრივი მოძრაობის გზაზე“', tickets: [123, 198, 228] },
  '5.7.2': { fam: 'special', name: '„გასვლა ცალმხრივი მოძრაობის გზაზე“', tickets: [122, 228] },
  '5.8': { fam: 'special', name: '„რევერსული მოძრაობა“', tickets: [229, 230] },
  '5.9': { fam: 'special', name: '„რევერსული მოძრაობის დასასრული“', tickets: [113] },
  '5.10': { fam: 'special', name: '„გასვლა რევერსული მოძრაობის გზაზე“', tickets: [123, 199, 231] },
  '5.11': { fam: 'special', name: '„გზა სამარშრუტო სატრანსპორტო საშუალებების ზოლით (შემხვედრი მიმართულებით)“', tickets: [229, 233, 234] },
  '5.11.1': { fam: 'special', name: '„გზა ტაქსის (M1 კატეგორია) ზოლით“', tickets: [] },
  '5.12': { fam: 'special', name: '„სამარშრუტო სატრანსპორტო საშუალებების ზოლიანი გზის დასასრული“', tickets: [152, 232] },
  '5.12.1': { fam: 'special', name: '„ტაქსის (M1 კატეგორია) ზოლიანი გზის დასასრული“', tickets: [] },
  '5.13.1': { fam: 'special', name: '„გასვლა სამარშრუტო სატრანსპორტო საშუალებების შემხვედრი ზოლის მქონე გზაზე“', tickets: [233] },
  '5.13.2': { fam: 'special', name: '„გასვლა სამარშრუტო სატრანსპორტო საშუალებების შემხვედრი ზოლის მქონე გზაზე“', tickets: [220, 221] },
  '5.13.3': { fam: 'special', name: '„გასვლა ტაქსის (M1 კატეგორია) ზოლის მქონე გზაზე“', tickets: [] },
  '5.13.4': { fam: 'special', name: '„გასვლა ტაქსის (M1 კატეგორია) ზოლის მქონე გზაზე“', tickets: [] },
  '5.14': { fam: 'special', name: '„სამარშრუტო სატრანსპორტო საშუალებების ზოლი“', tickets: [219, 234] },
  '5.14.1': { fam: 'special', name: '„ტაქსის (M1 კატეგორია) ზოლი“', tickets: [] },
  '5.15.1': { fam: 'special', name: '„მოძრაობის მიმართულებები ზოლების მიხედვით“', tickets: [345] },
  '5.15.2': { fam: 'special', name: '„მოძრაობის მიმართულება ზოლზე“', tickets: [215, 240, 241, 242] },
  '5.15.3': { fam: 'special', name: '„ზოლის დასაწყისი“', tickets: [244] },
  '5.15.4': { fam: 'special', name: '„ზოლის დასაწყისი“', tickets: [128] },
  '5.15.5': { fam: 'special', name: '„ზოლის დასასრული“', tickets: [] },
  '5.15.6': { fam: 'special', name: '„ზოლის დასასრული“', tickets: [] },
  '5.15.7': { fam: 'special', name: '„მოძრაობის მიმართულებები ზოლებზე“', tickets: [229] },
  '5.15.8': { fam: 'special', name: '„ზოლების რაოდენობა“', tickets: [235] },
  '5.16': { fam: 'special', name: '„ავტობუსის ან ტროლეიბუსის გაჩერება“', tickets: [222] },
  '5.17': { fam: 'special', name: '„ტრამვაის გაჩერება“', tickets: [508, 638] },
  '5.18': { fam: 'special', name: '„ტაქსის სადგომი“', tickets: [] },
  '5.19.1': { fam: 'special', name: '„ქვეითთა გადასასვლელი“', tickets: [205, 206, 282, 283] },
  '5.19.2': { fam: 'special', name: '„ქვეითთა გადასასვლელი“', tickets: [220] },
  '5.20': { fam: 'special', name: '„ხელოვნური უსწორმასწორობა“', tickets: [236, 266] },
  '5.21': { fam: 'special', name: '„საცხოვრებელი ზონა“', tickets: [114, 115, 116] },
  '5.22': { fam: 'special', name: '„საცხოვრებელი ზონის დასასრული“', tickets: [237] },
  '5.23.1': { fam: 'special', name: '„დასახლებული პუნქტის დასაწყისი“', tickets: [582, 636] },
  '5.23.2': { fam: 'special', name: '„დასახლებული პუნქტის დასაწყისი“', tickets: [] },
  '5.24.1': { fam: 'special', name: '„დასახლებული პუნქტის დასასრული“', tickets: [191, 238, 265] },
  '5.24.2': { fam: 'special', name: '„დასახლებული პუნქტის დასასრული“', tickets: [238] },
  '5.25': { fam: 'special', name: '„დასახლებული პუნქტის დასაწყისი (დასახლებული პუნქტის წესები არ მოქმედებს)“', tickets: [530] },
  '5.26': { fam: 'special', name: '„დასახლებული პუნქტის დასასრული (დასახლებული პუნქტის წესები არ მოქმედებს)“', tickets: [238] },
  '5.27': { fam: 'special', name: '„შეზღუდული დგომის ზონა“', tickets: [239] },
  '5.28': { fam: 'special', name: '„შეზღუდული დგომის ზონის დასასრული“', tickets: [] },
  '5.29': { fam: 'special', name: '„რეგულირებადი დგომის ზონა“', tickets: [218, 239] },
  '5.30': { fam: 'special', name: '„რეგულირებადი დგომის ზონის დასასრული“', tickets: [] },
  '5.31': { fam: 'special', name: '„მაქსიმალური სიჩქარის შეზღუდვის ზონა“', tickets: [201, 239] },
  '5.32': { fam: 'special', name: '„მაქსიმალური სიჩქარის შეზღუდვის ზონის დასასრული“', tickets: [] },
  '5.33': { fam: 'special', name: '„ქვეითთა ზონა“', tickets: [239] },
  '5.34': { fam: 'special', name: '„ქვეითთა ზონის დასასრული“', tickets: [] },
  '5.35': { fam: 'special', name: '„საავადმყოფო“', tickets: [] },
  '5.36': { fam: 'special', name: '„შერწყმის ადგილი“', tickets: [256] },
  '5.37': { fam: 'special', name: '„გვირაბი“', tickets: [] },
  '5.38': { fam: 'special', name: '„გვირაბის დასასრული“', tickets: [] },
  '5.39': { fam: 'special', name: '„ზონა, რომელიც დახურულია ზოგიერთი კატეგორიის სატრანსპორტო საშუალებისთვის“', tickets: [] },
  '5.40': { fam: 'special', name: '„ზოგიერთი კატეგორიის სატრანსპორტო საშუალებისთვის დახურული ზონის დასასრული“', tickets: [] },
  '5.41': { fam: 'special', name: '„მოტოციკლებისა და მოპედების (სამბორბლიანის გარდა) ზოლი“', tickets: [] },
  '5.41.1': { fam: 'special', name: '„ტაქსის (M1 კატეგორია), მოტოციკლებისა და მოპედების (სამბორბლიანის გარდა) ზოლი“', tickets: [] },
  '6.1': { fam: 'service', name: '„პირველადი სამედიცინო დახმარების პუნქტი“', tickets: [247, 248, 250] },
  '6.2': { fam: 'service', name: '„ავტოგასამართი სადგური“', tickets: [247, 248, 250] },
  '6.3': { fam: 'service', name: '„სატრანსპორტო საშუალების ტექნიკური მომსახურება“', tickets: [249, 250] },
  '6.4': { fam: 'service', name: '„ავტოსამრეცხაო“', tickets: [224, 247, 248, 249, 250] },
  '6.5': { fam: 'service', name: '„ტელეფონი“', tickets: [169, 249, 251, 252, 253, 254] },
  '6.6': { fam: 'service', name: '„კვების პუნქტი“', tickets: [252, 253, 254] },
  '6.7': { fam: 'service', name: '„სასმელი წყალი“', tickets: [248, 252, 253, 254] },
  '6.8': { fam: 'service', name: '„სასტუმრო ან მოტელი“', tickets: [247, 252, 253, 254, 255] },
  '6.9': { fam: 'service', name: '„კემპინგი“', tickets: [249, 251, 255] },
  '6.10': { fam: 'service', name: '„დასასვენებელი ადგილი“', tickets: [118, 119, 251, 255, 264, 265] },
  '6.11': { fam: 'service', name: '„საპატრულო პოლიციის საგუშაგო“', tickets: [257] },
  '6.12': { fam: 'service', name: '„პოლიცია“', tickets: [] },
  '6.13': { fam: 'service', name: '„საერთაშორისო საავტომობილო გადაზიდვების საკონტროლო პუნქტი“', tickets: [258, 259, 261] },
  '6.14': { fam: 'service', name: '„საგზაო მოძრაობის შესახებ ინფორმაციის რადიოზონა“', tickets: [258, 260, 261, 263] },
  '6.15': { fam: 'service', name: '„საავარიო რადიოკავშირის ზონა“', tickets: [258, 261, 262, 263] },
  '6.16': { fam: 'service', name: '„აუზი ან პლაჟი“', tickets: [258, 261, 263, 266] },
  '6.17': { fam: 'service', name: '„ტუალეტი“', tickets: [251, 255] },
  '7.1': { fam: 'info', name: '„სიჩქარის ზოგადი შეზღუდვები“', tickets: [64] },
  '7.2': { fam: 'info', name: '„რეკომენდებული სიჩქარე“', tickets: [168, 201, 214, 281] },
  '7.3.1': { fam: 'info', name: '„მობრუნების ადგილი“', tickets: [166, 212, 245, 246] },
  '7.4': { fam: 'info', name: '„ავტოსადგომი“', tickets: [277] },
  '7.5': { fam: 'info', name: '„ავარიული გაჩერების ზოლი“', tickets: [244] },
  '7.6': { fam: 'info', name: '„მიწისქვეშა ქვეითთა გადასასვლელი“', tickets: [] },
  '7.7': { fam: 'info', name: '„მიწისზედა ქვეითთა გადასასვლელი“', tickets: [] },
  '7.8.1': { fam: 'info', name: '„ჩიხი (პირდაპირ)“', tickets: [244] },
  '7.8.2': { fam: 'info', name: '„ჩიხი (მარჯვნივ)“', tickets: [129] },
  '7.8.3': { fam: 'info', name: '„ჩიხი (მარცხნივ)“', tickets: [] },
  '7.9.1': { fam: 'info', name: '„მიმართულებების წინასწარი მაჩვენებელი“', tickets: [] },
  '7.9.2': { fam: 'info', name: '„მიმართულებების წინასწარი მაჩვენებელი“', tickets: [] },
  '7.9.3': { fam: 'info', name: '„მოძრაობის სქემა“', tickets: [] },
  '7.10.1': { fam: 'info', name: '„მიმართულებების მაჩვენებელი“', tickets: [] },
  '7.10.2': { fam: 'info', name: '„მიმართულების მაჩვენებელი“', tickets: [] },
  '7.11': { fam: 'info', name: '„ობიექტის დასახელება“', tickets: [] },
  '7.12': { fam: 'info', name: '„მანძილის მაჩვენებელი“', tickets: [] },
  '7.13': { fam: 'info', name: '„კილომეტრის ნიშანი“', tickets: [] },
  '7.14.1': { fam: 'info', name: '„გზის (მარშრუტის) ნომერი და მიმართულება“', tickets: [] },
  '7.14.2': { fam: 'info', name: '„გზის (მარშრუტის) ნომერი და მიმართულება“', tickets: [] },
  '7.15.1': { fam: 'info', name: '„სატვირთო ავტომობილების რეკომენდებული მარშრუტი“', tickets: [233] },
  '7.15.2': { fam: 'info', name: '„სატვირთო ავტომობილების რეკომენდებული მარშრუტი“', tickets: [] },
  '7.15.3': { fam: 'info', name: '„სატვირთო ავტომობილების მოძრაობის მიმართულება“', tickets: [217] },
  '7.16': { fam: 'info', name: '„სდექ-ხაზი“', tickets: [279] },
  '7.17': { fam: 'info', name: '„შემოვლის სქემა“', tickets: [] },
  '7.18.1': { fam: 'info', name: '„შემოვლის მიმართულება (პირდაპირ)“', tickets: [] },
  '7.18.2': { fam: 'info', name: '„შემოვლის მიმართულება (მარჯვნივ)“', tickets: [] },
  '7.18.3': { fam: 'info', name: '„შემოვლის მიმართულება (მარცხნივ)“', tickets: [] },
  '7.19.1': { fam: 'info', name: '„სხვა სავალ ნაწილზე გადასვლის წინასწარი მაჩვენებელი“', tickets: [233, 244] },
  '7.19.2': { fam: 'info', name: '„სხვა სავალ ნაწილზე გადასვლის წინასწარი მაჩვენებელი“', tickets: [] },
  '7.20.1': { fam: 'info', name: '„ელექტრომობილის დამტენი პუნქტი“', tickets: [] },
  '7.20.2': { fam: 'info', name: '„სადგომი შეზღუდული შესაძლებლობის მქონე პირის საცნობი ნიშნის მქონე სატრანსპორტო საშუალებისთვის“', tickets: [] },
  '7.20.3': { fam: 'info', name: '„სადგომი ტურისტული მარშრუტის სატრანსპორტო საშუალებებისთვის“', tickets: [] },
  '7.20.4': { fam: 'info', name: '„სადგომი ტვირთის მიტანისთვის“', tickets: [] },
  '7.20.5': { fam: 'info', name: '„სადგომი ორბორბლიანი ელექტროსკუტერებისთვის“', tickets: [] },
  '7.20.6': { fam: 'info', name: '„სადგომი მოტოციკლებისა და მოპედებისთვის (სამბორბლიანის გარდა)“', tickets: [] },
  '8.1.1': { fam: 'extra', name: '„მანძილი ობიექტამდე“', tickets: [267, 280, 285] },
  '8.1.2': { fam: 'extra', name: '„მანძილი ობიექტამდე“', tickets: [] },
  '8.1.3': { fam: 'extra', name: '„მანძილი ობიექტამდე“', tickets: [268, 272] },
  '8.1.4': { fam: 'extra', name: '„მანძილი ობიექტამდე“', tickets: [268, 272] },
  '8.2.1': { fam: 'extra', name: '„მოქმედების ზონა“', tickets: [267, 269, 281, 284] },
  '8.2.2': { fam: 'extra', name: '„მოქმედების ზონა“', tickets: [270] },
  '8.2.3': { fam: 'extra', name: '„მოქმედების ზონა“', tickets: [271] },
  '8.2.4': { fam: 'extra', name: '„მოქმედების ზონა“', tickets: [273] },
  '8.2.5': { fam: 'extra', name: '„მოქმედების ზონა“', tickets: [267, 272] },
  '8.2.6': { fam: 'extra', name: '„მოქმედების ზონა“', tickets: [272] },
  '8.3.1': { fam: 'extra', name: '„მოქმედების მიმართულება“', tickets: [267, 270] },
  '8.3.2': { fam: 'extra', name: '„მოქმედების მიმართულება“', tickets: [273] },
  '8.3.3': { fam: 'extra', name: '„მოქმედების მიმართულება“', tickets: [199, 273] },
  '8.4.1': { fam: 'extra', name: '„სატრანსპორტო საშუალების სახეობა“', tickets: [217, 274] },
  '8.4.2': { fam: 'extra', name: '„სატრანსპორტო საშუალების სახეობა“', tickets: [274] },
  '8.4.3': { fam: 'extra', name: '„სატრანსპორტო საშუალების სახეობა“', tickets: [274] },
  '8.4.4': { fam: 'extra', name: '„სატრანსპორტო საშუალების სახეობა“', tickets: [] },
  '8.4.5': { fam: 'extra', name: '„სატრანსპორტო საშუალების სახეობა“', tickets: [] },
  '8.4.6': { fam: 'extra', name: '„სატრანსპორტო საშუალების სახეობა“', tickets: [] },
  '8.4.7': { fam: 'extra', name: '„სატრანსპორტო საშუალების სახეობა“', tickets: [200] },
  '8.4.8': { fam: 'extra', name: '„სატრანსპორტო საშუალების სახეობა“', tickets: [274] },
  '8.5.1': { fam: 'extra', name: '„შაბათი, კვირა და უქმე დღეები“', tickets: [275] },
  '8.5.2': { fam: 'extra', name: '„სამუშაო დღეები“', tickets: [275, 276] },
  '8.5.3': { fam: 'extra', name: '„კვირის დღეები“', tickets: [276] },
  '8.5.4': { fam: 'extra', name: '„მოქმედების დრო“', tickets: [] },
  '8.5.5': { fam: 'extra', name: '„მოქმედების დრო“', tickets: [275, 276] },
  '8.5.6': { fam: 'extra', name: '„მოქმედების დრო“', tickets: [275, 276] },
  '8.5.7': { fam: 'extra', name: '„მოქმედების დრო“', tickets: [] },
  '8.6.1': { fam: 'extra', name: '„სატრანსპორტო საშუალების დაყენების წესი“', tickets: [] },
  '8.6.2': { fam: 'extra', name: '„სატრანსპორტო საშუალების დაყენების წესი“', tickets: [] },
  '8.6.3': { fam: 'extra', name: '„სატრანსპორტო საშუალების დაყენების წესი“', tickets: [] },
  '8.6.4': { fam: 'extra', name: '„სატრანსპორტო საშუალების დაყენების წესი“', tickets: [] },
  '8.6.5': { fam: 'extra', name: '„სატრანსპორტო საშუალების დაყენების წესი“', tickets: [] },
  '8.6.6': { fam: 'extra', name: '„სატრანსპორტო საშუალების დაყენების წესი“', tickets: [] },
  '8.6.7': { fam: 'extra', name: '„სატრანსპორტო საშუალების დაყენების წესი“', tickets: [] },
  '8.6.8': { fam: 'extra', name: '„სატრანსპორტო საშუალების დაყენების წესი“', tickets: [] },
  '8.6.9': { fam: 'extra', name: '„სატრანსპორტო საშუალების დაყენების წესი“', tickets: [] },
  '8.7': { fam: 'extra', name: '„დგომა ძრავის გამორთვით“', tickets: [] },
  '8.8': { fam: 'extra', name: '„ფასიანი მომსახურება“', tickets: [] },
  '8.9': { fam: 'extra', name: '„დგომის ხანგრძლივობის შეზღუდვა“', tickets: [] },
  '8.10': { fam: 'extra', name: '„სატრანსპორტო საშუალების დათვალიერების ადგილი“', tickets: [] },
  '8.11': { fam: 'extra', name: '„ნებადართული მაქსიმალური მასის შეზღუდვა“', tickets: [] },
  '8.12': { fam: 'extra', name: '„სახიფათო გვერდულა“', tickets: [] },
  '8.13': { fam: 'extra', name: '„მთავარი გზის მიმართულება“', tickets: [286, 301, 302, 303, 336, 340, 354, 491, 531, 656, 658, 660, 668, 674, 678, 679, 684, 685, 687, 688, 690, 691, 695, 698] },
  '8.14': { fam: 'extra', name: '„მოძრაობის ზოლი“', tickets: [270] },
  '8.15': { fam: 'extra', name: '„უსინათლო ქვეითები“', tickets: [] },
  '8.16': { fam: 'extra', name: '„სველი საფარი“', tickets: [278] },
  '8.17': { fam: 'extra', name: '„შეზღუდული შესაძლებლობის მქონე პირი“', tickets: [277] },
  '8.18': { fam: 'extra', name: '„შეზღუდული შესაძლებლობის მქონე პირების გარდა“', tickets: [277, 282, 283] },
  '8.19': { fam: 'extra', name: '„საშიში ტვირთის კლასი“', tickets: [] },
  '8.20.1': { fam: 'extra', name: '„სატრანსპორტო საშუალების ურიკის ტიპი“', tickets: [] },
  '8.20.2': { fam: 'extra', name: '„სატრანსპორტო საშუალების ურიკის ტიპი“', tickets: [] },
  '8.21.1': { fam: 'extra', name: '„სამარშრუტო სატრანსპორტო საშუალების სახეობა“', tickets: [] },
  '8.21.2': { fam: 'extra', name: '„სამარშრუტო სატრანსპორტო საშუალების სახეობა“', tickets: [] },
  '8.21.3': { fam: 'extra', name: '„სამარშრუტო სატრანსპორტო საშუალების სახეობა“', tickets: [98] },
  '8.22.1': { fam: 'extra', name: '„დაბრკოლება“', tickets: [215] },
  '8.22.2': { fam: 'extra', name: '„დაბრკოლება“', tickets: [122, 123] },
  '8.22.3': { fam: 'extra', name: '„დაბრკოლება“', tickets: [215] },
};

export const DIR = { L: 'მარცხნივ', S: 'პირდაპირ', R: 'მარჯვნივ' };
export const laneOf = x => x < 147 ? 'L' : x < 253 ? 'S' : 'R'; // road 40..360 in thirds

// a sign as a rule for the mistake lesson (same shape as RULES in rules.js)
export const signRule = code => {
  const s = SIGNS[code], island = s.place === 'island';
  return { name: `ნიშანი ${s.name}`, fine: 30, tickets: s.tickets,
    text: ev => island ? `დაბრკოლებას გვერდი აუარეთ არასწორი მხრიდან. ეს ნიშანი უშვებს მხოლოდ: ${[...s.go].map(d => DIR[d]).join(', ')}.`
      : `წახვედით ${DIR[ev.lane]}, ეს ნიშანი კი უშვებს მხოლოდ: ${[...s.go].map(d => DIR[d]).join(', ')}.` };
};

const pick = (a, rnd) => a[Math.floor(rnd() * a.length)];
// half junctions (a sign you must obey), half roadside signs to tap and learn.
// recent = signs shown so far, newest last: none of the last 3 comes again. 4 of 5 times it is one you don't know yet (stats), so known signs
// come back only to refresh. Signs you got right last time are finished before many new ones start: half the time, and always once SET are open.
export const SET = 5;
export const isStarted = (stats, code) => !isKnown(stats, code) && stats[code]?.run > 0;
// ask what a sign means right as you pass it? On a sign road when you never got it right or missed it last time (started ones wait for a 🪧 gate,
// so you have to remember them); on the normal road, with its few signs and no gates, until you know it
export const askNow = (stats, code, signRoad) => !isKnown(stats, code) && !(signRoad && isStarted(stats, code));
export function spawnSign(fam, y, rnd = Math.random, stats = {}, recent = []) {
  const codes = Object.keys(SIGNS).filter(c => SIGNS[c].fam === fam);
  const lanes = codes.filter(c => SIGNS[c].go), plates = codes.filter(c => !SIGNS[c].go);
  const junction = !plates.length || (lanes.length && rnd() < 0.5);
  const all = junction ? lanes : plates, rest = n => all.filter(c => !recent.slice(-n).includes(c)), other = rest(3).length ? rest(3) : rest(1);
  const fresh = other.filter(c => !isKnown(stats, c)), started = fresh.filter(c => isStarted(stats, c)), open = all.filter(c => isStarted(stats, c)).length;
  const next = started.length && (open >= SET || rnd() < 0.5) ? started : fresh;
  const sign = pick(next.length && rnd() < 0.8 ? next : other.length ? other : all, rnd);
  return junction ? { type: 'junction', y, sign, want: pick(SIGNS[sign].place === 'island' ? 'LR' : 'LSR', rnd) } : { type: 'plate', y, sign };
}

// question about a sign: its name among up to 3 other names of the same family (some signs share a name); right = index of its own
export function signQuestion(code, rnd = Math.random) {
  const { fam, name } = SIGNS[code], mixed = a => a.map(x => [rnd(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]);
  const others = [...new Set(Object.values(SIGNS).filter(s => s.fam === fam && s.name !== name).map(s => s.name))];
  const names = mixed([name, ...mixed(others).slice(0, 3)]);
  return { names, right: names.indexOf(name) };
}

// car at x crosses the junction line: 'ok' or 'fine' (ev.lane remembers where it went)
export function pass(ev, prev, pos, x) {
  if (!(prev < ev.y && pos >= ev.y)) return;
  ev.lane = laneOf(x);
  return SIGNS[ev.sign].go.includes(ev.lane) ? 'ok' : 'fine';
}

// Per-sign stats: stats[code] = { ok, n, run }; run = right answers in a row, MASTERED in a row = known, and it stays known after a mistake.
// Fed by sign-road junctions and by every ticket answer whose picture shows the sign.
export function record(stats, code, ok) {
  const s = stats[code] ??= { ok: 0, n: 0, run: 0 };
  if (isKnown(stats, code)) s.known = true; // also for stats saved before this flag
  s.n++; if (ok) { s.ok++; s.run++; } else s.run = 0;
  if (s.run >= MASTERED) s.known = true;
}
export const signsOf = id => Object.keys(SIGNS).filter(c => SIGNS[c].tickets.includes(id));
export const isKnown = (stats, code) => !!stats[code]?.known || (stats[code]?.run ?? 0) >= MASTERED;

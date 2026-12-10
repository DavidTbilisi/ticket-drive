# Ticket Drive

Learn the Georgian driving-license tickets (1083 questions) by driving.

**Free drive** (`index.html`): drive an endless road and obey the rules at traffic lights, STOP signs,
zebra crossings, give-way signs (watch for cars on the main road), speed zones and railway crossings. A violation costs points (game points, not real fines),
describes what you did wrong and links the tickets that teach that rule.
Some zebra, railway and give-way crossings are empty: drive on, a needless full stop costs 5 points. Those tickets are reset to box 0,
so ticket mode shows them first.

**Patrol** (`patrol.html`): you are the police. AI cars drive through traffic lights, STOP signs, zebra and
railway crossings, give-way signs, speed zones (a radar shows each car's speed), no-stopping zones, solid-line zones
(no lane change) and night roads (cars without headlights); some break a rule. Tap a car to pull it
over (siren) and pick the rule it broke from all 9 rules. Catch +50 · wrong rule −20 · innocent driver −30 · violator that got away −20.
Every result explains the rule and links its tickets. A violator that got away pauses the game with a snapshot
of the moment it broke the rule, the car circled. 💥 marks a near-hit with a pedestrian, car or train.
A shift lasts 3 minutes and ends with a report: caught/missed per rule, your weakest rule with its tickets,
best score and all-time weakest rule (saved in the browser).
The weakest rule is practised: half the scenes are built around it and most rule breakers break it,
until your miss rate for it drops below another rule's.
Difficulty (⭐ level 1–5) follows your all-time catch rate (after 10 violators): more cars, shorter gaps,
speeders closer to the limit and slower rolling stops.

**Ticket mode** (`quiz.html`): each ticket splits the road into one lane per answer. Steer into the correct lane and drive through its gate.

- Wrong answer → crash. The ticket comes back 3 tickets later.
- Right answer → the ticket moves up a Leitner box (0–5). Box ≥ 3 counts as learned.
- Progress is saved in the browser (localStorage).

## Run

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node srs.test.mjs             # self-check of the repetition logic
node rules.test.mjs           # self-check of the free-drive rules
node traffic.test.mjs         # careful AI drivers never break a rule, at any level
```

## Controls

Free drive: `↑` gas · `↓`/`Space` brake · `←` `→` steer.

Ticket mode: `←` `→` or `1`–`4` change lane · hold `↑` / `Space` to drive · `Enter` continue after a crash. On a phone, use the on-screen buttons.

## Data

`tickets.json` and `img/` come from `data.json` + `public/assets/images` of the `drivers-license` repo.
Format: `{id, cat, q, img, a: [answers], c: correctIndex}`.

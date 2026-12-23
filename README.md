# Ticket Drive

Learn the Georgian driving-license tickets (1083 questions) by driving.

**Free drive** (`index.html`): drive an endless road and obey the rules at traffic lights, STOP signs,
zebra crossings, give-way signs (watch for cars on the main road), speed zones and railway crossings. This is the main mode (the installed app opens it):
you learn from your mistakes, not from answer buttons. A violation costs points (game points, not real fines), freezes the road and shows a lesson:
what you did wrong, then 2 tickets about that rule with the right answer marked. Each mistake shows the rule's least-seen tickets
(`lesson` in `rules.js`, counts in localStorage `td-lessons`), so repeated mistakes work through about 200 tickets: the rule's hand-picked tickets,
then its topic (traffic lights, priority signs, intersections, speed, railway) or every ticket that mentions pedestrians.
A rule you broke comes up more often until you pass it 3 times (`nextType` in `rules.js`, localStorage `td-drive-debt`).
Tap a sign (or the speed sign in the corner) to pause and read what it means (`MEANING` in `drive.js`, tap spots in `spots3d` in `view3d.js` and `signSpots` in `draw.js`).
The road is drawn in 3D from behind the car (`view3d.js`, plain canvas, no library); the button under the menu or <kbd>V</kbd> switches to the view from above (`draw.js`).
Patrol has the same switch (localStorage `td-view`); devices that ask for less motion start with the view from above. Rules are the same in both.
In free drive every 5th road event is a 🎫 ticket checkpoint: the road stops and asks the next due ticket that no road rule or sign teaches
(`checkpointPool` in `rules.js`, about 700 tickets, shared Leitner boxes; right +10), so free drive reaches all 1083 tickets (checked by `rules.test.mjs`).
Mistakes come first: tickets last answered wrong, the most-missed first (counts in localStorage `td-misses`);
a wrong one comes back after 3 other tickets, and checkpoints come every 3rd event until you answer one right.
If similar tickets are up too, the same stop asks them one after another. When nothing is left to ask today, there are no checkpoints.
Some zebra, railway and give-way crossings are empty: drive on, a needless full stop costs 15 points.
New and missed tickets shown after a mistake are asked the next day, in a checkpoint or any other mode (`recheck` in `progress.js`); a ticket you already know keeps its box and day.

**Sign road** (`index.html?road=warn`, `prohib`, … one of 8 families, picked in the menu above the score): the road shows the signs of one family
(all 289 signs of Annex 1 from the Figma file, `SIGNS` in `signs.js`, artwork in `img/signs/<code>.png`; 206 signs
are linked to the tickets whose picture shows them, the other 83 appear in no ticket picture). Only prohibitory and mandatory signs make junctions. At a junction, be in the lane the sign allows
(a 🧭 navigator suggests a direction the sign may forbid); a wrong lane pauses and shows that sign's tickets. Other signs stand by the road: tap them to learn.

A sign you never got right, or missed last time, is asked as you pass it (`askNow` in `signs.js`). The normal road does the same for its give-way, crossing, railway and speed signs until you know them.
Every 4th event is a 🪧 gate: it asks what a sign you just passed means (`signQuestion` in `signs.js`), and a wrong one is asked again at the next gate.
Signs you got right last time come back until you know them, about 5 at a time (`SET` in `signs.js`), before many new ones start. Signs you know come rarely, and none of the last 3 signs repeats.

**Sign stats** (📊 under the score): each sign's right answers out of all answers, from sign-road junctions and 🪧 gates, and from every ticket whose picture shows it.
Obeying or running a STOP sign on the normal road counts too. Three right in a row = known, and a later mistake does not undo it; the header counts known signs out of 289. The list shows each sign's picture. The score line shows the clean-pass streak and its record per road.

**Steering wheel / gamepad** (`wheel.js`, browser Gamepad API): the wheel steers, the pedals drive, any wheel button continues after a lesson.
Pedals differ per model, so the first time the page asks you to press gas, then brake, fully and let go (saved per device; 🔁 redoes it). An Xbox-style pad needs no setup.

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

**Games for every ticket** (`arcade.html`): each of the 1083 tickets belongs to exactly one game (`games.js`, checked by `games.test.mjs`).
The hub shows learned tickets per game and in total, and 🌱 the ones answered right but not on 3 days yet (`inProgress` in `srs.js`): a ticket is learned on day 5 at the earliest. All games share the Leitner boxes with ticket mode.

| Game | Action | Tickets |
|---|---|---|
| 🚦 Dispatcher | order tickets: tap the vehicles in the order they may go; other intersection, signal and overtaking pictures: give the green light to an answer | 135 |
| 👮 Officer | officer and special signals: pick the direction beside the officer | 58 |
| 🪧 Road engineer | "which signs (I, II, …)" tickets: select every right sign and mount it; other sign tickets: hang the right plaque | 207 |
| 🎥 Dashcam | you drive into the photo against the clock (WebGL depth parallax, `dashcam.js`); brake/gas for yes/no, steer into an answer lane otherwise | 151 |
| 🎛 Dashboard | lights, hazard lights, faults: flip the right switch | 70 |
| 🚑 First aid · ⚖️ Judge · ⛽ Fuel | first aid · administrative law · eco-driving and braking distance | 43 · 43 · 69 |
| 🛣 Lanes | everything else, in ticket mode (`quiz.html?g=lanes`) | 307 |

Three lives (a fuel gauge in ⛽) per run; best score per game is saved. `arcade.html?g=signs&t=96` opens a ticket first.
**🎓 Exam**: 30 random tickets from all games, 30 minutes, at most 5 wrong (25/30, the official pass mark at sa.gov.ge); mistakes link to their game.
The hub shows the last 10 exams (🟢 = 27/30 or better) and pass chances at 25/30 and 27/30 estimated from the boxes, and from your measured recall once there are 20 answers (a rough guess, not a promise).
After 3 exams in a row at 27/30 or better it says to book the real exam: the 2-question buffer covers a different random 30 (`readyStreak` in `srs.js`).

**Learning over time** (`srs.js`, shared by ticket mode and the games): a right answer moves a ticket up a box
and schedules it again in 1, 3, 7, 14, 30, 60 or 120 days; a wrong one goes back to box 0. Missed tickets come first, then due reviews,
then new tickets. A ticket that is not due is not asked: when a mode runs out, it says when the next review is.
A right answer before the due day (in an exam, or opened by number) changes nothing. Daily goal: 20, 40, 60, 80 or 150 answers, picked in the hub (`daily.goal`); 🔥 counts the days in a row you reached it, and changing the goal keeps it.
**▶ Today's 20 tickets** (hub button, also linked under the road in free drive) mixes reviews and new tickets from all games. Answers change order every time, so their position can't be memorised.

Pace, for the simulated learner until 90% of the 1083 tickets are learned: 20 answers a day ≈ 590 days, 40 ≈ 235, 60 ≈ 145, 80 ≈ 100, 150 ≈ 46.

**Similar tickets together**: 250 groups of 2 to 4 tickets (707 tickets) with close wording in the same topic. `g` in `tickets.json` is the group;
`node tools/group.mjs` rebuilds it (`--dry` prints the groups). The 🧩 line shows where you are in the group. Only tickets that are up are shown, never a similar one that is not due.

**📜 History** (hub, also linked under the road; `log` in `srs.js`, localStorage `td-history`): right and wrong answers in total and per day, how many tickets are at step 1/3 and 2/3,
and what each of the last 20 answers did: one step up, back to the start, or right but too early to count.

**Is learning happening?** (🧠 in the hub, `measure` in `srs.js`, localStorage `td-learn`): how often you were right when a review came back after 1 to 120 days,
and how often you got a new ticket right first try, as the first of its group or after a similar one. The second number higher than the first means you learned the rule, not the ticket.
The verdict looks at the last 50 reviews and needs 20; 80% right counts as learning. `srs.test.mjs` also runs a simulated learner who forgets for 60 days.

**Phone and offline**: installable from the browser (`manifest.webmanifest`). `sw.js` keeps the pages and tickets for offline use;
the 📥 button in the hub downloads all 532 photos (55 MB). Tap a photo to zoom.

**Dashcam depth maps** (`img/depth/`, 1.2 MB) come from Depth Anything V2 Small (Apache-2.0).
To rebuild them: `python tools/depth.py model.onnx list.txt` with onnxruntime, numpy and pillow;
the model is `onnx/model.onnx` from huggingface.co/onnx-community/depth-anything-v2-small.

**After a wrong answer** you see the ticket's topic, the principle that decides it (🧠, `kernel.js`: 860 of 1083 tickets), and the road rule it teaches when `rules.js` links one (about 25 tickets).
The principles (P1 safety first, P2 the full list beats "only", P9 sign shapes, …) come from the derivation kernel in the Neural-OS-Research wiki: they work out an answer instead of recalling it.
Tickets whose right answer goes against their own principle are marked ⚠ as exceptions (`exception` in `kernel.js`).
The ticket data has no written explanations. **🧩 Compare** (after a wrong answer) opens the similar tickets you already answered, unless they are due today. **🔁 My mistakes** drills the tickets you last answered wrong, and **🔍** opens any ticket by number.
**💾 / 📂** save progress to a file and restore it in another browser or on a phone.

**Ticket mode** (`quiz.html`): each ticket splits the road into one lane per answer. Steer into the correct lane and drive through its gate.

- Wrong answer → crash. The ticket comes back 3 tickets later.
- Right answer → the ticket moves up a Leitner box (0–7). Box ≥ 3 counts as learned.
- Progress is saved in the browser (localStorage: td-boxes, td-due, td-daily, td-exams). Every save first takes over what another tab saved (`sync` in `progress.js`).

**Look** (`theme.css`): mobile first (header, road, then controls on a phone; panel beside the road from 900 px) in the retro
"archive" style of the Figma file "DriveLab — 2D Driving Academy": its DriveLab / Theme colours, Roboto Mono labels, 2 px outlines,
hard offset shadows, colour-coded modes (drive yellow, patrol green, tickets orange, games as folders) and windows with a title bar for lessons.

## Run

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node srs.test.mjs             # spaced repetition, daily streak, pass chance
node progress.test.mjs        # backup file round trip, mistakes list
node rules.test.mjs           # self-check of the free-drive rules
node view3d.test.mjs          # 3D camera: road, lights and signs stay on screen
node traffic.test.mjs         # careful AI drivers never break a rule, at any level
node games.test.mjs           # every ticket has exactly one game; answer parsers
```

## Controls

Games: `1`–`9` picks an answer, sign or vehicle · `Enter` mounts the signs or goes on after a mistake.

Free drive: `↑` gas · `↓`/`Space` brake · `←` `→` steer · `C` or ⏲ fixes the current speed (brake cancels, gas raises it).

Ticket mode: `←` `→` or `1`–`4` change lane · hold `↑` / `Space` to drive · `Enter` continue after a crash. On a phone, use the on-screen buttons.

## Data

`tickets.json` and `img/` come from `data.json` + `public/assets/images` of the `drivers-license` repo.
Format: `{id, cat, q, img, a: [answers], c: correctIndex, g: group}` (`g` only on tickets with similar ones).

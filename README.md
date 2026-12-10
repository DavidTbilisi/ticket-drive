# Ticket Drive

Learn the Georgian driving-license tickets (1083 questions) by driving.

**Free drive** (`index.html`): drive an endless road and obey the rules at traffic lights, STOP signs,
zebra crossings, speed zones and railway crossings. A violation costs points (game points, not real fines),
describes what you did wrong and links the tickets that teach that rule. Those tickets are reset to box 0,
so ticket mode shows them first.

**Ticket mode** (`quiz.html`): each ticket splits the road into one lane per answer. Steer into the correct lane and drive through its gate.

- Wrong answer → crash. The ticket comes back 3 tickets later.
- Right answer → the ticket moves up a Leitner box (0–5). Box ≥ 3 counts as learned.
- Progress is saved in the browser (localStorage).

## Run

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node srs.test.mjs             # self-check of the repetition logic
node rules.test.mjs           # self-check of the free-drive rules
```

## Controls

Free drive: `↑` gas · `↓`/`Space` brake · `←` `→` steer.

Ticket mode: `←` `→` or `1`–`4` change lane · hold `↑` / `Space` to drive · `Enter` continue after a crash. On a phone, use the on-screen buttons.

## Data

`tickets.json` and `img/` come from `data.json` + `public/assets/images` of the `drivers-license` repo.
Format: `{id, cat, q, img, a: [answers], c: correctIndex}`.

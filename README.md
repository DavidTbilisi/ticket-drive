# Ticket Drive

Learn the Georgian driving-license tickets (1083 questions) by driving.
Each ticket splits the road into one lane per answer. Steer into the correct lane and drive through its gate.

- Wrong answer → crash. The ticket comes back 3 tickets later.
- Right answer → the ticket moves up a Leitner box (0–5). Box ≥ 3 counts as learned.
- Progress is saved in the browser (localStorage).

## Run

```sh
python3 -m http.server 8000   # then open http://localhost:8000
node srs.test.mjs             # self-check of the repetition logic
```

## Controls

`←` `→` or `1`–`4` change lane · hold `↑` / `Space` to drive · `Enter` continue after a crash. On a phone, use the on-screen buttons.

## Data

`tickets.json` and `img/` come from `data.json` + `public/assets/images` of the `drivers-license` repo.
Format: `{id, cat, q, img, a: [answers], c: correctIndex}`.

# table-quiz

A quiz night on one tablet. Cast it to the TV, take turns as host, and keep score.
It is a static site with no build step and no accounts.

## Play

Open the site, pick a quiz, type the players' names and start.

- **Host:** each round has a new host. The host reads the questions aloud, taps
  **Reveal answer**, then taps each player who was right. The host does not score
  that round. Pick "No host" to let everybody play.
- **Answering:** everybody answers at the same time. Fingers for multiple choice,
  thumbs for myth or fact, and paper for numbers and orders.
- **Players can join or leave between rounds** (open "Players" on the round screen).
  Each score counts only the questions that the player answered, so percentages stay fair.
- **Pass mark:** 75% by default.
- **Game number:** game 1, 2, 3… use different questions until a round runs out.
  The same quiz, game number and questions per round give the same game on any device.
- **Host sheet:** shows every answer for a game number, on a phone or on paper.
- A game in progress survives a refresh.

## Run it locally

```sh
python3 -m http.server 8000   # then open http://localhost:8000
```

## Host your own copy

Fork the repo, then turn on GitHub Pages (Settings → Pages → deploy from `main`, root).

## Add a quiz

1. Make a folder `quizzes/<id>/` with a `quiz.yaml` and an `img/` folder.
2. List it in `quizzes/index.yaml`.
3. Run `node tools/check.mjs`.

`quizzes/engine-test/quiz.yaml` shows every round type with fake data. Each question
needs an `id`, a `round`, a `prompt`, an `explanation` and **at least two
`references`** (`title` + `url`). The check refuses a question with fewer.

| Type | Fields |
| --- | --- |
| `choice` | `options`, `answer` (one of the options). Add an `image` for a picture round. |
| `mythfact` | `answer`: `myth` or `fact` |
| `order` | `items` in the correct order; optional `labels` (shown on reveal) |
| `number` | `answer`, optional `unit` and `range: [low, high]` |
| `mystery` | `clues`, hardest first; `answer` |
| `bluff` | `answer` (the real one), `bluffs` |

Images need `src`, `alt` and `credit`. Add `graphic: true` to hide a picture behind
"tap to show". Use only public-domain or freely licensed images, and credit them.

## Add a question type

Write a module in `js/types/` with `validate`, `render`, `answerText` and `speech`
(and `steps` for multi-step questions), then register it in `js/types/index.js`.

## Tests

```sh
node tools/check.mjs       # quiz files
node tools/test-game.mjs   # game logic
```

## Licence

MIT. `vendor/js-yaml.mjs` is MIT, © Vitaly Puzrin.

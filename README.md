# quiz

A family quiz night on one tablet. Open the site on a tablet, cast it to the TV, and take
turns to host: the host reads each question aloud and taps **Reveal answer**, and everyone
else writes their answers and keeps score on paper. There are no timers and no accounts.
Rounds mix multiple choice, myth or fact, put-in-order, closest number, mystery clues,
real-or-bluff, timelines and maps, and a game passes at 75%. It is a static site with no
build step, so any fork can host its own quizzes on GitHub Pages.

**Play it:** <https://blooop.github.io/quiz/>

![A multiple-choice question from the engine-test quiz, as it shows on the TV](docs/screenshot.png)

## Play

Open the site, pick a question set for a quiz and tap **Start**.

- The tablet only shows the questions. Players keep their own scores on paper.
- **Host:** take turns. The host reads the questions aloud, taps **Reveal answer**
  and reads the explanation. A host does not score the round they host.
- **Answering:** everybody answers at the same time. Fingers for multiple choice,
  thumbs for myth or fact, and paper for numbers and orders.
- **Tap to pick:** the host (or a solo player) can tap an option, a pin or Myth/Fact,
  or press 1–9, to mark the group's pick. Tap it again to clear it. The pick does not
  reveal; on **Reveal answer** a wrong pick shows in red.
- **Question set:** each number is a different group of questions, until the pack runs
  out (each card says how many sets it has). The box starts at the next set not yet
  played on that device. The same quiz and number give the same questions on any device.
  In the files and code this number is the game number (`gameNo`).
- **Hidden quizzes:** a quiz with `hidden: true` in `quizzes/index.yaml` (the fake
  engine-test quiz) shows only when the address ends in `?all`.
- **Pass mark:** the end screen says how many points make a pass (75% by default).
- **Host sheet:** shows every answer for a question set, on a phone or on paper.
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

`quizzes/engine-test/quiz.yaml` shows every round type with fake data. Each round
can set `count`, the number of questions it asks in one game (default:
`questions_per_round`). Each question
needs an `id`, a `round`, a `prompt`, an `explanation` and **at least two
`references`** (`title` + `url`). The check refuses a question with fewer.

A round can also be **mixed**: in place of `type` it has `mix`, a list of
`{kind, count}` in the order the round asks them. A kind is a type name, or `picture`
(a `choice` question with an `image`). Questions for mixed rounds have a `type` and no
`round`; each kind has one deck for the whole quiz, so one game never asks a question
twice. Each question in a mixed round shows its type and how to answer.

```yaml
rounds:
  - id: r1
    title: Round 1
    mix: [{kind: choice, count: 2}, {kind: mythfact, count: 2}, {kind: picture, count: 1}]
questions:
  - {id: q1, type: choice, prompt: ..., options: [...], answer: ..., explanation: ..., references: [...]}
```

| Type | Fields |
| --- | --- |
| `choice` | `options`, `answer` (one of the options). Add an `image` for a picture round. |
| `mythfact` | `answer`: `myth` or `fact` |
| `order` | `items` in the correct order; optional `labels` (shown on reveal, never inside an item) |
| `number` | `answer`, optional `unit` and `range: [low, high]` |
| `mystery` | `clues`, hardest first; `answer` |
| `bluff` | `answer` (the real one), `bluffs` |
| `timeline` | `events: [{year, label}]` (shown on the axis), `options` (years, shown as numbered positions with no year), `answer`, optional `label` for the reveal. Negative years are BC. |
| `map` | `pins: [{name, lat, lon}]` (shown as numbers, names only on the reveal), `answer` (a pin name), optional `region: [lonMin, latMin, lonMax, latMax]`. `basemap: outline` (default) draws Natural Earth land, offline. `basemap: streets` draws OpenStreetMap streets: run `node tools/fetch-streets.mjs` once to save them in `maps/`. |
| `confidence` | `answer: true` or `false`. In its own round (not a mix). Players write True or False and how sure they are (50–100%); the reveal shows a points table (0 at 50%; +5 right, −15 wrong at 100%), and the round end explains calibration. Its points are separate from the pass mark. |
| `range` | `answer`, optional `unit`. The round sets `confidence` (default 0.9). Players write a low–high range; the round ends with a points table that rewards hitting about the expected share, so it scores calibration, not accuracy. Its points are separate from the pass mark. |

Images need `src`, `alt` and `credit`. Add `graphic: true` to hide a picture behind
"tap to show". Use only public-domain or freely licensed images, and credit them.

## Add a question type

Write a module in `js/types/` with `validate`, `render`, `answerText` and `speech`
(and `steps` for multi-step questions), then register it in `js/types/index.js`.

## Tests

```sh
node tools/check.mjs       # quiz files
node tools/test-game.mjs   # game logic
node tools/test-check.mjs  # quiz check, including the answer-leak rules
node tools/test-trial.mjs  # trial panel sheets and scoring
```

## Licence

MIT. `vendor/js-yaml.mjs` is MIT, © Vitaly Puzrin. Outline maps use
[Natural Earth](https://www.naturalearthdata.com/) data (public domain). Street maps use
data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL).
The site uses system fonts and makes no requests to other sites.

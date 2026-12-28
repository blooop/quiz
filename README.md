# quiz

A family quiz night on one tablet. Open the site on a tablet, cast it to the TV, and take
turns to host: the host reads each question aloud and taps **Reveal answer**, and everyone
else writes their answers and keeps score on paper. There are no timers and no accounts.
Rounds mix multiple choice, myth or fact, put-in-order, closest number, mystery clues,
real-or-bluff, timelines and maps, and a game passes at 75%. It is a static site with no
build step, so any fork can host its own quizzes on GitHub Pages.

**Play it:** <https://blooop.github.io/quiz/>

A real question from set 1 of the diseases quiz, as it shows on the TV, and its answer screen
(spoiler: the answer is below too):

![The question: a 1639 painting of striped tulips, and four numbered answers to what made the stripes](docs/question.webp)

![The lower part of the answer screen: the explanation and the sources, with the words that support it](docs/answer.webp)

## Play

Open the site, pick a question set for a quiz and tap **Start**.

- The tablet only shows the questions. Players keep their own scores on paper.
- **Host:** take turns. The host reads the questions aloud, taps **Reveal answer**
  and reads the explanation. A host does not score the round they host.
- **Answering:** everybody answers at the same time. Fingers for multiple choice,
  and paper for myth or fact (with how sure), numbers and orders.
- **Tap to pick:** the host (or a solo player) can tap an option, a pin or a MYTH/FACT cell,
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

## Shape preview

**Shape preview** on a quiz card (or `?shape=<quiz id>&set=<n>`) shows every question of
one set in play order, one per screen, without its content. Each question draws in its
ask state with every word, number and mark turned into bars of the same length, and
every picture and map heavily blurred (charts lightly). The format label, the "how to
answer" line and the buttons stay. A header gives the position, the format and a count
(words in the prompt, options, clues or steps, and the media); the first screen sums up
the set. It never shows an answer, an explanation, a reference, a credit or a step after
the first, so a writer can check the layout and the mix of formats of a secret pack
without spoiling it.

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
`references`** (`title` + `url`). The check refuses a question with fewer. A reference
can also have a `quote`: the exact words on the page that support the answer. The answer
screen shows it, and the link opens the page at those words. `node tools/check-quotes.mjs
<quiz-id>` checks that each quote is on its page.

A round can also be **mixed**: in place of `type` it has `mix`, a list of
`{kind, count}` in the order the round asks them. A kind is a type name, or `picture`
(a `choice` question about its `image`). An `image` with `illustrates: true` only goes with
the question, and one with `show: reveal` appears only with the answer; neither changes the kind. Questions for mixed rounds have a `type` and no
`round`; each kind has one deck for the whole quiz, so one game never asks a question
twice. Each question in a mixed round shows its type and how to answer.

A pack with one mixed round can fix its question sets with `sets`, a list of question id
lists, one per set, in the order of the mix. Use it to balance the sets and to keep two
questions that touch the same fact apart. Questions in no set are spares.

```yaml
rounds:
  - id: r1
    title: Round 1
    mix: [{kind: choice, count: 2}, {kind: mythfact, count: 2}, {kind: picture, count: 1}]
questions: [...]
```

This is the question from the screenshots at the top, as it stands in
`quizzes/diseases/quiz.yaml` (it has more references there). It has an `image`, so it counts as
the `picture` kind:

```yaml
- id: striped-tulip-cause
  type: choice
  prompt: >-
    This Dutch bouquet was painted in 1639, soon after the great tulip price crash. What gave the
    most prized tulips of the time their flame-like stripes?
  image:
    src: img/a1.webp
    alt: >-
      A dark oil painting of a tall bouquet in a glass vase, with many white tulips striped in red
      and purple
    credit: >-
      Hans Bollongier, 1639, Rijksmuseum, via Google Art Project and Wikimedia Commons. Public
      domain. Scaled down.
  options:
    - Cross-breeding of colours
    - A virus in the plants
    - Salt in the soil
    - Dye in the water
  answer: A virus in the plants
  explanation: >-
    Aphids carry the tulip breaking virus, which breaks up the solid colour of the petals. It also
    weakens the bulb, so the most wanted flowers were sick ones, and nobody could be sure of the
    same pattern next year. Several striped tulips on sale today only copy the look.
  references:
    - title: Communications Biology (2025), How the tulip breaking virus creates striped tulips
      url: https://pmc.ncbi.nlm.nih.gov/articles/PMC11772565/
      quote: >-
        It has been known since 1928 that these patterned tulips suffer from a viral infection by
        the tulip breaking virus.
    - title: Royal Horticultural Society, Tulip viruses
      url: https://www.rhs.org.uk/disease/tulip-viruses
      quote: >-
        Unfortunately, the effect was often not stable and affected bulbs did not repeat the
        patterns reliably in future years.
  tags: [history, plant-virus, tulips]
```

| Type | Fields |
| --- | --- |
| `choice` | `options`, `answer` (one of the options). Add an `image` for a picture round. |
| `mythfact` | `answer`: `myth` or `fact`. Players write MYTH or FACT and how sure they are (50–100%), for example "MYTH 70"; a tap pick is one cell of a 2×6 grid. A right MYTH or FACT counts 1 to the pass mark. How sure gives bonus points outside the pass mark, from the same table as `confidence` (0 at 50%; +5 right, −15 wrong at 100%). |
| `order` | `items` in the correct order; optional `labels` (shown on reveal, never inside an item) |
| `number` | `answer`, optional `unit` and `range: [low, high]`. The reveal adds a bonus point for every guess closer than the table's middle guess (also on `fermi`). |
| `mystery` | `clues`, hardest first; `answer`. Falling points: at clue n of N a right answer scores N − n + 1. Anyone may say stop; the points at the reveal count. 1 counts to the pass mark; the rest is bonus. |
| `bluff` | `answer` (the real one), `bluffs` |
| `timeline` | `events: [{year, label}]` (shown on the axis), `options` (years, shown as numbered positions with no year), `answer`, optional `label` for the reveal. Negative years are BC. |
| `map` | `pins: [{name, lat, lon}]` (shown as numbers, names only on the reveal), `answer` (a pin name), optional `region: [lonMin, latMin, lonMax, latMax]`. `basemap: outline` (default) draws Natural Earth land and the country borders of today, offline. `basemap: streets` draws OpenStreetMap streets: run `node tools/fetch-streets.mjs` once to save them in `maps/`. |
| `timeline` (place three) | `events` as above, and `events_to_place: [{label, year}]` (three, no `options` or `answer`). The axis shows three numbered pins at those years, with no labels; players write which event (A, B, C) goes at each pin. 1 point each, so 3 for all three. Labels must not name their years. |
| `map` (grid square) | `grid: [cols, rows]` (3–10 each), `region` (required), `answer: {lat, lon}` with an optional `name`, and no `pins`. Players write a square such as C4: 3 points for the square, 2 next to it (diagonals count), 1 two away. The answer may not sit on a grid line. |
| `fermi` | `answer` (a number above 0), optional `unit`, optional `steps` (2–4 hints, shown one at a time with "Next hint"; each states a fact, and the check refuses a question). Scored by factor: within ×2 = 3 points, ×10 = 2, ×100 = 1; the reveal shows the bands as plain numbers. Put the worked estimate in the `explanation`. |
| `bayes` | `population` (10–1000), `base_rate`, `sensitivity`, `false_positive_rate` (probabilities), `ask`. Players pick one of five fixed shares of the positives that are right: nearly all, most, about half, about 1 in 4, about 1 in 10. The engine computes the right one, and the check refuses a share that falls between two of them. `population × base_rate` must be a whole number. 1 point; the reveal draws every person as a square. |
| `flaw` | `answer`: one of `confounding`, `reverse_cause`, `selection`, `regression_to_mean`, `chance`, `base_rate`. The six flaws always show in that order, with a one-line definition each. |
| `confidence` | Legacy: new packs use `mythfact`, which carries the "how sure" part. `answer: true` or `false`. In its own round (not a mix). Players write True or False and how sure they are (50–100%); the reveal shows a points table (0 at 50%; +5 right, −15 wrong at 100%), and the round end explains calibration. Its points are separate from the pass mark. |
| `range` | `answer`, optional `unit`. The round sets `confidence` (default 0.9). Players write a low–high range; the round ends with a points table that rewards hitting about the expected share, so it scores calibration, not accuracy. Its points are separate from the pass mark. |
| `mystery` (picture) | `image` and `zoom_steps: [{x, y, scale}]` (3–5 crops, tightest first: the crop centre as fractions of the picture, and its magnification above 1), or `reveal: blur` / `reveal: pixelate` with `reveal_steps` (3–5). Each step zooms out or sharpens (animated, with **Play again**); the step after the last crop shows the whole picture. Falling points as `mystery`. |
| `mystery` (options) | Any `mystery` may add `options` (the answer one of them): players pick a number in place of writing. |
| `choice` (picture options) | `image_options`: four pictures `{src, alt, credit, caption}` in a numbered 2 × 2 grid; `answer` is the `src` of the right one. Captions show only on the reveal. Counts as the `picture` kind. |
| `order` (pictures) | `items` as pictures `{src, alt, credit, caption}` (3–6) in the correct order; `labels` (dates, values) show on the reveal, which lays the pictures out in order. A caption is a name, never a date. |
| `compare` | `images`: two pictures `{src, alt, credit, label}` (A then B; the label, such as a year, shows), `markers: [{a: {x, y}, b: {x, y}, note}]` (3–6; the place on A and on B, as fractions of each picture, so that a number marks the same thing in both; the note shows on the reveal). One place, `{x, y, note}`, is for `find: error`, `mode: flicker`, and two pictures that line up point by point (`aligned: true`), `answer` (a marker number). `mode: flicker` fades A and B in one place on a loop (side by side when the device asks for reduced motion). `find: error` takes one picture: which marker shows the mistake. 1 point. |
| `chart` | `kind: line`, `bar` or `scatter`; `series: [{label, points: [[x, y], ...]}]` (a bar's x may be a name); `x_title`, `y_title` (with units); optional `log_y` (not on bars, which always start at zero), `hide_x_ticks`, `source`. `mode: read` (default): `options` and `answer`, or a number `answer` with `unit` and `range` (scored as `number`). `mode: mystery`: titles and series names show as "?"; `options` name the quantity. `mode: next`: one line, `cut` (the x where it stops) and `decoys` (three point lists after the cut); players pick one of four numbered shapes, and the reveal draws the real one. `mode: correlation`: a scatter of 8 or more points; the engine computes r. With `options` (values of r) the nearest is right (it must be within 0.1, the others 0.2 or more away); with none, players write r: 3 points within 0.1, 1 within 0.2. |
| `map` (silhouette) | `outline: {lat, lon}`, a point inside one Natural Earth land mass (an island or a continent, never one country of a larger land mass), optional `rotate` (degrees), `answer`, optional `options`. The shape shows alone on a plain background; the reveal turns it north-up and shows its neighbours. |

Images need `src`, `alt` and `credit`. Add `graphic: true` to hide a picture behind
"tap to show". Use only public-domain or freely licensed images, and credit them.
Pictures are WebP or JPEG files in the pack's `img/` folder, about 150 KB or less each (the
check warns above 250 KB); no video. Charts, timelines and maps are drawn by the app from the
data in the YAML, so the leak check can read their labels.

## Add a question type

Write a module in `js/types/` with `label`, `how`, `validate`, `render`, `answerText` and
`speech` (and `steps` and `stepLabel` for multi-step questions, `hidden`/`shown` for the leak
check, `pick` for tap-to-select), then register it in `js/types/index.js`. `label` and `how`
can be functions of the question, for a variant of one type.

A question that scores more than 1 point (`fermi`, grid map, place three,
mystery) counts as 1 right answer for the pass mark when it reaches the top score
(mystery: any right answer); the reveal says so, and the other points are bonus.

## Tests

```sh
node tools/check.mjs       # quiz files
node tools/test-game.mjs   # game logic
node tools/test-check.mjs  # quiz check, including the answer-leak rules
node tools/test-trial.mjs  # trial panel sheets and scoring
node tools/test-shape.mjs  # shape preview: redaction and the stripped copy
```

Browser tests need Chrome and Playwright. They are not part of CI.

```sh
(cd tools/browser && npm install)      # once
tools/browser/run.sh                   # app checks, and the screen fit of engine-test and diseases (about 2 minutes)
tools/browser/run.sh inventions        # app checks and the screen fit of one quiz
```

`run.sh` starts its own server and prints counts, never question ids. The details go to a
temporary folder. Set `CHROME` when Chrome is not at `/usr/bin/google-chrome`, or when every test fails at
`newPage` (then use the `chrome-headless-shell` from `npx playwright install chromium`). `probe.cjs`
takes a screenshot of one question and `sheet.cjs` of a whole quiz; both need a server and `BASE`.

## Licence

MIT. `vendor/js-yaml.mjs` is MIT, © Vitaly Puzrin. Outline maps use
[Natural Earth](https://www.naturalearthdata.com/) data (public domain). Street maps use
data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL).
The site uses system fonts and makes no requests to other sites.

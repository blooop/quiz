# Brief: the living world

Read this with the `write-questions` skill. It holds the rules for this pack only.

## Topic

Biology for a general family audience. About half the questions are on the **history of
biology**: the discoveries, the instruments and voyages, and the people who made them.
The other half are on **how life works**: animals, plants, fungi and microbes, the human
body, evolution, and record-breaking living things (the biggest, oldest, fastest).

- All periods and the whole world.
- Leave out diseases, parasites and infections: the `diseases` pack covers them. A
  microbe or a fungus is in only for what it is and does, not for what it makes people,
  animals or plants ill with. Medicine and cures are out for the same reason.
- A record (largest, oldest) must say how it is measured, and use the record that
  sources agree on. A record that sources dispute becomes a question about the dispute,
  or is left out.
- Tag each question `history` or `life`, plus a topic tag (`microscope`, `evolution`,
  `fungi`, `records`, …), so that one fact gets one question.
- Each round has about half `history` questions and half `life` questions.

## Players

The players are mixed: some are strong in history with little maths, some in statistics,
some have a little science and little history. Every round must give each kind of player
a fair guess. Chart and number questions need reading, never calculation.

## Round mix

One game is one round of 13 questions, played in one session, with a 75% pass mark (10 of
13), then the confidence round. Every round has every kind, so every session has every
kind of question. The quiz has one mixed round, `r1`; each game number takes a new set of
13. Each question has a `type` and no `round`. The counts follow the cost of making a
kind: cheap kinds get more.

| Kind | Cost | Per round |
| --- | --- | --- |
| `choice` | easy | 2 |
| `mythfact` | easy | 1 |
| `picture` (`choice` with `image`: charts, maps, old prints, photos) | medium | 1 |
| `bluff` | hard | 1 |
| `number` | medium | 1 |
| `fermi` (estimate, scored by how many times off) | medium | 1 |
| `bayes` (test results: a count of people or things) | medium | 1 |
| `flaw` (spot the flaw in a claim) | medium | 1 |
| `timeline` | medium | 1 |
| `map` | hard | 1 |
| `order` | medium | 1 |
| `mystery` (no race: a final written answer scores) | hard | 1 |

The round's `mix` lists them in this order:
`[{kind: choice, count: 2}, {kind: mythfact, count: 1}, {kind: picture, count: 1}, {kind: bluff, count: 1}, {kind: number, count: 1}, {kind: fermi, count: 1}, {kind: bayes, count: 1}, {kind: flaw, count: 1}, {kind: timeline, count: 1}, {kind: map, count: 1}, {kind: order, count: 1}, {kind: mystery, count: 1}]`

Formats that score up to 3 points (`fermi`, `bayes`, place three, grid map, and
`mystery`) count as one right answer for the pass mark only at their top score
(`mystery`: any right answer); the other points are bonus. In later sets, `timeline` may
be the classic form or the new form (place three: `events_to_place`), and `map` the
classic form or the new form (grid: `grid`).

The pack has more `choice` and `mythfact` questions than one set uses; the spare ones
start the next set.

The host may pass the tablet on during the round (for example every 4 questions); the
app does not track hosts.

After the main round, each game has a **confidence round** of 5 `confidence` statements
(see the skill's *Confidence questions*): `{id: confidence, title: How sure are you?,
type: confidence, count: 5}`. Its questions have `round: confidence`. Its points are
separate from the pass mark. Each game needs 5 more statements, tagged `history` or
`life` like the main round. The `range` kind stays unused.

Each batch adds whole games: 13 questions in the counts above, plus 5 statements.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

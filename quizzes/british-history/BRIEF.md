# Brief: 1066 and the Norman Conquest

Read this with the `write-questions` skill. It holds the rules for this pack only.

## Topic

British history around the Norman Conquest. About half the questions are on **1066
itself**: the death of Edward the Confessor, the three claimants, Stamford Bridge,
Hastings, the coronation of William, and the things made to tell the story (the Bayeux
Tapestry, the chronicles). The other half are on the **50 years either side**: from
the Danish conquest of 1016 and the reign of Cnut, to the Domesday survey, the castles,
the forests and the reign of Henry I up to about 1116.

- Places: England first, with Normandy, Scandinavia, Wales and Scotland where they
  touch the story.
- Stay inside about 1016 to 1116. A later legend about this period counts (a myth or
  fact question can test it), but the question must say which story it means.
- Tag each question `1066`, `before` or `after`, plus a topic tag (`hastings`,
  `domesday`, `cnut`, `tapestry`, …), so that one fact gets one question.
- Each round has about half `1066` questions and half `before` or `after`.
- Medieval sources disagree on many details (numbers in armies, how Harold died). A
  detail that sources dispute becomes a question about the dispute, a `range`, or is
  left out.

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
| `fermi` (an estimate, scored by how many times off) | medium | 1 |
| `bayes` (a test or a witness with known error rates) | hard | 1 |
| `flaw` (spot the flaw in a claim) | hard | 1 |
| `timeline` | medium | 1 |
| `map` | hard | 1 |
| `order` | medium | 1 |
| `mystery` (no race: a final written answer scores) | hard | 1 |

The round's `mix` lists them in this order:
`[{kind: choice, count: 2}, {kind: mythfact, count: 1}, {kind: picture, count: 1}, {kind: bluff, count: 1}, {kind: number, count: 1}, {kind: fermi, count: 1}, {kind: bayes, count: 1}, {kind: flaw, count: 1}, {kind: timeline, count: 1}, {kind: map, count: 1}, {kind: order, count: 1}, {kind: mystery, count: 1}]`

Formats that score up to 3 points (`fermi`, `bayes`, place three, grid map) count as a
right answer for the pass mark only at their top score; the other points are bonus. A
`mystery` counts as right for any right answer.

`timeline` and `map` may be the classic form (pick one of four) or, in later sets, the
new form: place three (`timeline` with `events_to_place`) or a grid map (`map` with
`grid`).

When no real data fits a `bayes` or `flaw` question, it is a clearly hypothetical
scenario that starts "Imagine", tied to the topic, with real-world grounding in the
explanation.

The host may pass the tablet on during the round (for example every 4 questions); the
app does not track hosts.

After the main round, each game has a **confidence round** of 5 `confidence` statements
(see the skill's *Confidence questions*): `{id: confidence, title: How sure are you?,
type: confidence, count: 5}`. Its questions have `round: confidence`. Its points are
separate from the pass mark. Each game needs 5 more statements.

Each batch adds whole games: 13 questions in the counts above. The pack holds more
`choice` and `mythfact` questions than one set uses; the spare ones start question set 2.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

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

One game is one round of 12 questions, played in one session, with a 75% pass mark (9 of
12). Every round has every kind, so every session has every kind of question. The quiz
has one mixed round, `r1`; each game number takes a new set of 12. Each question has a
`type` and no `round`. The counts follow the cost of making a kind: cheap kinds get more.

| Kind | Cost | Per round |
| --- | --- | --- |
| `choice` | easy | 3 |
| `mythfact` | easy | 2 |
| `picture` (`choice` with `image`: charts, maps, old prints, photos) | medium | 1 |
| `number` | medium | 1 |
| `timeline` | medium | 1 |
| `order` | medium | 1 |
| `bluff` | hard | 1 |
| `mystery` (no race: a final written answer scores) | hard | 1 |
| `map` | hard | 1 |

The round's `mix` lists them in this order:
`[{kind: choice, count: 3}, {kind: mythfact, count: 2}, {kind: picture, count: 1}, {kind: number, count: 1}, {kind: timeline, count: 1}, {kind: order, count: 1}, {kind: bluff, count: 1}, {kind: mystery, count: 1}, {kind: map, count: 1}]`

The host may pass the tablet on during the round (for example every 4 questions); the
app does not track hosts.

After the main round, each game has a **confidence round** of 5 `confidence` statements
(see the skill's *Confidence questions*): `{id: confidence, title: How sure are you?,
type: confidence, count: 5}`. Its questions have `round: confidence`. Its points are
separate from the pass mark. Each game needs 5 more statements.

Each batch adds whole games: 12 questions in the counts above.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

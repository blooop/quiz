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

One game has 24 questions, like the Life in the UK test, with a 75% pass mark. It has 3
mixed rounds of 8. Each round is a `mix` (a list of `{kind, count}`); each question has a
`type` and no `round`. The counts follow the cost of making a kind: cheap kinds get more
questions.

| Kind | Cost | Round 1 | Round 2 | Round 3 | Per game |
| --- | --- | --- | --- | --- | --- |
| `choice` | easy | 2 | 2 | 2 | 6 |
| `mythfact` | easy | 2 | 2 | 1 | 5 |
| `picture` (`choice` with `image`: maps, manuscripts, coins, the tapestry, photos) | medium | 1 | 1 | 1 | 3 |
| `number` | medium | 1 | | 1 | 2 |
| `timeline` | medium | | 1 | 1 | 2 |
| `bluff` | hard | 1 | 1 | | 2 |
| `mystery` (no race: a final written answer scores) | hard | 1 | | 1 | 2 |
| `map` | hard | | 1 | | 1 |
| `order` | medium | | | 1 | 1 |

The Confidence kind (`range`) is paused: it waits for details of the calibration game
it copies. Write no confidence questions until this brief adds it.

`quiz.yaml` lists only the rounds that have questions for one full game. The first batch
is Round 1 alone (8 questions), for a test evening. Later batches add Rounds 2 and 3,
then whole games: each game needs the "Per game" column again.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

# Brief: robots and robotics

Read this with the `write-questions` skill. It holds the rules for this pack only.

## Topic

Robots for a general family audience. About half the questions are **history**: automata
from the ancient world to the clockwork age, the first factory and research robots,
famous robots, robots in space, and the people who built and imagined them. The other
half are **how it works**: how robots sense the world, how they move, how they decide,
and what they do in factories, hospitals, homes and space.

- All periods and the whole world, from ancient automata to robots in use today.
- Avoid jargon. When a technical word is needed (sensor, lidar, joint, autonomous),
  define it in the prompt in plain words.
- Robots in fiction count only where they touch real robotics (where a word or an idea
  came from). Leave out questions that need knowledge of a film or a book plot.
- Product facts change fast. Ask about a fact that is settled (a date, a first, a
  design that was published), not about this year's model or a sales ranking.
- Tag each question `history` or `how`, plus a topic tag (`automata`, `space`,
  `factory`, `sensing`, `medicine`, `home`, `people`, …), so that one fact gets one
  question.
- Each round has about half `history` and half `how` questions.
- A claim that sources dispute ("the first robot", an inventor's priority) becomes a
  question about the dispute, a `range`, or is left out.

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

The Confidence kind (`range`) is paused: it waits for details of the calibration game
it copies. Write no confidence questions until this brief adds it.

Each batch adds whole games: 12 questions in the counts above.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

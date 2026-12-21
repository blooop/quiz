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

One game is one main round of 13 questions, played in one session, with a 75% pass mark
(10 of 13). Every round has every kind, so every session has every kind of question. The
quiz has one mixed round, `r1`; each game number takes a new set of 13. Each question has
a `type` and no `round`. The counts follow the cost of making a kind: cheap kinds get more.

| Kind | Cost | Per round |
| --- | --- | --- |
| `choice` | easy | 2 |
| `mythfact` | easy | 1 |
| `picture` (`choice` with `image`: charts, maps, old prints, photos) | medium | 1 |
| `bluff` | hard | 1 |
| `number` | medium | 1 |
| `fermi` (estimate, scored by how many times off) | medium | 1 |
| `bayes` (test results, a count of true positives) | medium | 1 |
| `flaw` (spot the flaw, from the menu of six) | medium | 1 |
| `timeline` | medium | 1 |
| `map` | hard | 1 |
| `order` | medium | 1 |
| `mystery` (no race: a final written answer scores) | hard | 1 |

The round's `mix` lists them in this order:
`[{kind: choice, count: 2}, {kind: mythfact, count: 1}, {kind: picture, count: 1}, {kind: bluff, count: 1}, {kind: number, count: 1}, {kind: fermi, count: 1}, {kind: bayes, count: 1}, {kind: flaw, count: 1}, {kind: timeline, count: 1}, {kind: map, count: 1}, {kind: order, count: 1}, {kind: mystery, count: 1}]`

Formats that score up to 3 points (`fermi`, `bayes`, `mystery`, and the place-three
timeline and grid map) count as right for the pass mark only at their top score
(mystery: any right answer); the other points are bonus. In later sets, `timeline` and
`map` may be the classic form (pick a position or a pin) or the new form (place three
events, or name a grid square).

When the topic gives no real data for `bayes` or no real claim for `flaw`, write a
clearly hypothetical scenario that starts "Imagine", tied to the topic, with real-world
grounding in the explanation.

The confidence round follows the main round: `{id: confidence, title: How sure are
you?, type: confidence, count: 5}`, five true-or-false statements (about half true) that
players answer with how sure they are. Its points are separate from the pass mark. Each
statement has `round: confidence` and `answer: true` or `false`, and follows the skill's
"Confidence questions" section. No statement repeats or answers a question in the pack,
and no question answers a statement.

The host may pass the tablet on during the round (for example every 4 questions); the
app does not track hosts.

The pack has more `choice` and `mythfact` questions than one set uses: the spare ones
start question set 2. Each batch adds whole games: 13 questions in the counts above,
plus 5 confidence statements.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

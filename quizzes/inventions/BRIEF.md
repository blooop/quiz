# Brief: inventions and discoveries

Read this with the `write-questions` skill. It holds the rules for this pack only.

## Topic

Inventions, discoveries and the people behind them: science, engineering, instruments
and medicine-adjacent technology (the instrument, never the disease), everyday objects,
communication and transport.

- All periods and the whole world.
- Leave out diseases, infections, parasites and epidemics entirely.
- Tag each question with one or more of `history` (when and who), `how` (how a thing
  works) and `impact` (what it changed), plus a topic tag (`telephone`, `steam`, …),
  so that one fact gets one question.
- This pack exists to try every visual format on a TV before a real pack is played:
  each set uses pictures, a chart, a spot the difference, a map and a timeline.

## Players

The players are mixed: some are strong in history with little maths, some in statistics,
some have a little science and little history. Every round must give each kind of player
a fair guess. Chart and number questions need reading, never calculation.

## Round mix

One game is one round of 13 questions, played in one session, with a 75% pass mark (10 of
13). The quiz has one mixed round, `r1`; each game number takes a new set of 13. Each
question has a `type` and no `round`. Every set has one of each kind:

| Kind | Form used in set 1 | Per round |
| --- | --- | --- |
| `choice` | plain options | 1 |
| `picture` | pick the picture (`image_options`) | 1 |
| `bluff` | real or bluff | 1 |
| `fermi` | estimate a published figure, with hints | 1 |
| `bayes` | a detector: count the true positives | 1 |
| `flaw` | spot the flaw in a claim | 1 |
| `chart` | what comes next (`mode: next`) | 1 |
| `compare` | spot the difference between two real pictures (photos, scans, patent drawings) | 1 |
| `timeline` | place three | 1 |
| `map` | pin map | 1 |
| `order` | picture order | 1 |
| `mystery` | zoom-out picture with options | 1 |
| `mythfact` | myth or fact, with how sure (50–100%) | 1 |

The round's `mix` lists them in this order:
`[{kind: choice, count: 1}, {kind: picture, count: 1}, {kind: bluff, count: 1}, {kind: fermi, count: 1}, {kind: bayes, count: 1}, {kind: flaw, count: 1}, {kind: chart, count: 1}, {kind: compare, count: 1}, {kind: timeline, count: 1}, {kind: map, count: 1}, {kind: order, count: 1}, {kind: mystery, count: 1}, {kind: mythfact, count: 1}]`

Formats that score up to 3 points (`fermi`, `bayes`, a grid map, place three, and the
falling points of `mystery`) count as right for the pass mark only at their top score
(mystery: any right answer); the other points are bonus. Later sets may use the other
forms of each kind (classic timeline, grid map or silhouette, blur reveal, chart read or
mystery, find the error).

There is no separate confidence round. The `mythfact` question asks how sure: players
write MYTH or FACT plus 50–100% (see the skill's *Myth-or-fact questions*). A right MYTH
or FACT counts 1 to the pass mark; the how-sure points are bonus. The five statements
from the old confidence round are now spare `mythfact` questions in the pool (ids start
`mf-`, so the first set keeps its original myth-or-fact question).

Each batch adds whole games: 13 questions in the counts above.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

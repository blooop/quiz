# Brief: diseases, past and strange

Read this with the `write-questions` skill. It holds the rules for this pack only.

## Topic

About half the questions are **diseases in history**: plagues, epidemics, cures, public
health and the people in them. The other half are **strange diseases and parasites**:
infections with odd effects, for example the kissing bug and Chagas disease, a fungus
that steers ants, a parasite that changes how its host behaves.

- Hosts: humans, animals and plants (the potato blight counts).
- All periods and the whole world.
- Leave out COVID-19: too recent and too raw to be fun.
- Tag each question `history` or `biology`, plus a topic tag (`plague`, `cholera`,
  `parasite`, …), so that one fact gets one question.

## Players

The players are mixed: some are strong in history with little maths, some in statistics,
some have a little science and little history. Every round must give each kind of player
a fair guess. Chart and number questions need reading, never calculation.

## Round mix

One game is one round of 13 questions, played in one session, with a 75% pass mark (10 of
13). Every round has every kind, so every session has every kind of question. The quiz
has one mixed round, `r1`; each game number takes a new set of 13. Each question has a
`type` and no `round`. The counts follow the cost of making a kind: cheap kinds get more.

| Kind | Cost | Per round |
| --- | --- | --- |
| `choice` | easy | 2 |
| `mythfact` | easy | 1 |
| `picture` (`choice` with `image`: charts, maps, old prints, photos) | medium | 1 |
| `bluff` | hard | 1 |
| `number` | medium | 1 |
| `fermi` (estimate a published figure; scored by factor) | medium | 1 |
| `bayes` (test results: count the true positives) | medium | 1 |
| `flaw` (spot the flaw in a claim) | medium | 1 |
| `timeline` | medium | 1 |
| `map` | hard | 1 |
| `order` | medium | 1 |
| `mystery` (no race: a final written answer scores) | hard | 1 |

The round's `mix` lists them in this order:
`[{kind: choice, count: 2}, {kind: mythfact, count: 1}, {kind: picture, count: 1}, {kind: bluff, count: 1}, {kind: number, count: 1}, {kind: fermi, count: 1}, {kind: bayes, count: 1}, {kind: flaw, count: 1}, {kind: timeline, count: 1}, {kind: map, count: 1}, {kind: order, count: 1}, {kind: mystery, count: 1}]`

Formats that score up to 3 points (`fermi`, `bayes`, a grid map, place three, and the
falling points of `mystery`) count as right for the pass mark only at their top score
(mystery: any right answer); the other points are bonus.

In later sets, `timeline` may be the classic form (pick a position) or the new form
(place three events), and `map` may be the classic form (pick a pin) or the new form
(a grid map). Both forms of each count as one `timeline` or one `map`.

The first sets had 3 `choice` and 2 `mythfact` per round. The spare ones start question
set 2.

The host may pass the tablet on during the round (for example every 4 questions); the
app does not track hosts.

After the main round, each game has a **confidence round** of 5 `confidence` statements
(see the skill's *Confidence questions*): `{id: confidence, title: How sure are you?,
type: confidence, count: 5}`. Its questions have `round: confidence`. Its points are
separate from the pass mark. Each game needs 5 more statements.

Each batch adds whole games: 13 questions in the counts above.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

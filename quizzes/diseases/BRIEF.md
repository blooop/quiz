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

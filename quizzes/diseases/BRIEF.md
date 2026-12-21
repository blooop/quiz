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

One game has 24 questions, like the Life in the UK test, with a 75% pass mark. It has 3
mixed rounds of 8; the host role passes to the next player at each new round. Each round is a `mix` (a list of `{kind, count}`);
each question has a `type` and no `round`. The counts follow the cost of making a kind:
cheap kinds get more questions.

| Kind | Cost | Round 1 | Round 2 | Round 3 | Per game |
| --- | --- | --- | --- | --- | --- |
| `choice` | easy | 2 | 2 | 2 | 6 |
| `mythfact` | easy | 2 | 2 | 1 | 5 |
| `picture` (`choice` with `image`: charts, maps, old prints, photos) | medium | 1 | 1 | 1 | 3 |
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

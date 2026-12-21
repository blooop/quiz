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

One game has 24 questions, like the Life in the UK test, with a 75% pass mark.

| Round | Type | `count` |
| --- | --- | --- |
| Multiple choice | `choice` | 7 |
| Myth or fact | `mythfact` | 4 |
| Read the picture (charts, maps, old prints, photos) | `choice` with `image` | 3 |
| Closest number wins | `number` | 3 |
| Real or bluff | `bluff` | 3 |
| Mystery disease (no race: a final written answer scores) | `mystery` | 3 |
| Put them in order | `order` | 1 |

The Confidence round (`range`) is paused: it waits for details of the calibration
game it copies. Write no confidence questions until this brief adds the round.

The first batch is one game plus one spare for each round (31 questions), for a test
evening. Later batches add whole games: each game needs `count` more questions per round.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

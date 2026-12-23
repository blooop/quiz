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
13). Every round has one question of every kind, in this order, so every session has every
kind of question. The quiz has one mixed round, `r1`; each game number takes a new set of
13. Each question has a `type` and no `round`.

`[{kind: choice, count: 1}, {kind: picture, count: 1}, {kind: bluff, count: 1}, {kind: fermi, count: 1}, {kind: bayes, count: 1}, {kind: flaw, count: 1}, {kind: chart, count: 1}, {kind: compare, count: 1}, {kind: timeline, count: 1}, {kind: map, count: 1}, {kind: order, count: 1}, {kind: mystery, count: 1}, {kind: mythfact, count: 1}]`

- `picture` is a `choice` question about its `image`, or with `image_options`.
- `mythfact` also asks how sure the player is; there is no separate confidence round.
- `timeline` is classic (pick a position) or place three. `map` is classic pins, a grid map
  or a silhouette. `mystery` has clues or a picture that zooms out.
- Formats that score up to 3 points (`fermi`, `bayes`, a grid map, place three, and the
  falling points of `mystery`) count as right for the pass mark only at their top score
  (mystery: any right answer); the other points are bonus.

The pack holds six sets, fixed by `sets:` in `quiz.yaml`. One spare `mythfact` question waits
for a later set. A topic may return in another set, but never twice in one set, and no
question gives the answer to a question that comes after it.

## Pack settings

`quiz.yaml` sets `require_checks: true`, so no question ships without a current `pass`
from an independent fact-check.

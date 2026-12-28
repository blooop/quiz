---
name: write-questions
description: Research, write and fact-check real questions for a quiz pack. Use when adding, changing or reviewing questions in quizzes/<id>/quiz.yaml, or starting a new quiz pack.
---

# Write questions

Every question is a claim that a family will argue about at the table. Make each one
**true** (two sources that say exactly this), **fair** (anybody can reason towards it)
and **sealed** (nothing on screen before the reveal gives the answer away: no *leak*).

## Secrecy

The person who asks for questions usually plays them. Write questions straight into the
pack file. In chat, report only counts per kind, trial and check results, and positions
("question 3 of round 1"). Never report a question id: ids are topic slugs. Quote a
question or an answer only when that person asks for it.

## Steps

1. **Read the brief.** Read `quizzes/<id>/BRIEF.md` (topic, audience, round mix, content
   rules) and the `rounds:` block of its `quiz.yaml`. A new pack has no brief yet: write
   one with the four sections of `quizzes/diseases/BRIEF.md` (Topic, Players, Round mix,
   Pack settings), copying its Round mix unless the request gives another; for a
   mixed-round quiz the brief's table is the source of each round's `mix`. Done when
   you can state the number of questions of each kind that each round needs.
2. **Research.** For each question, find the claim in two independent sources before you
   write it (see *Sources*). Done when every planned question has two sources that each
   state its answer.
3. **Write.** Add the questions to `quiz.yaml` (schema: `README.md`, examples:
   `quizzes/engine-test/quiz.yaml`). Ids are stable slugs (`plague-1665-deaths`); a
   changed question keeps its id. A new pack's `quiz.yaml` has `title`, `description`,
   `pass_mark: 0.75`, `require_checks: true` and only the rounds whose questions are
   all written. In a mixed round, each question has a `type` and no `round`; a picture
   is `type: choice` with an `image`.
   Each question also gets its picture now (see *Images*).
4. **Seal.** Go through every rule in *Leaks* for every new question. Done when each
   question passes each rule that applies to its round.
5. **Check.** Run `node tools/check.mjs --draft` (it skips the fact-check rule, and it
   checks a pack that `index.yaml` does not list yet; add the pack id to check only that
   pack). Done when it is green.
6. **Trial.** Write three panel sheets with `node tools/trial.mjs sheet <quiz.yaml>`:
   plain (`full`), `--blind` (options only) and `--predict` (with the answer). Start 4
   panel subagents with no context, on Sonnet; give each
   `.claude/skills/write-questions/PANEL.md` and the sheets (full, blind, predict; skip blind when it is empty, as for a set of only myth-or-fact items), and nothing else.
   Each reply file needs a top-level `mode:` that matches its sheet. The blind sheet
   covers only choice and bluff; check the other kinds' leaks by the *Leaks* rules. Score with `node tools/trial.mjs score <quiz.yaml> <replies>`. The `predicted` column
   is the difficulty estimate (see `tools/benchmark/README.md`: about 6 points of error);
   the panel's own `right` column is not. Fix every `LEAK?` and `AMBIGUOUS?` flag, and
   rewrite a question predicted above 90% or below 10%. Each game (question set) aims at
   an average prediction of about 60%, with easy and hard questions mixed: when a set
   averages under 55% or over 65%, swap the hardest or easiest question for one nearer
   the target. "Topic known from options" is
   not a leak: the panel knows facts that the players do not. Done when no `LEAK?` or
   `AMBIGUOUS?` flag is left; when one stays after two rewrites, report it as open.
7. **Fact-check.** Start independent subagents with no context, about 10 questions each.
   Give each one `.claude/skills/write-questions/CHECKER.md` and the question YAML, and
   nothing else (no notes, no reasons). Record each verdict with
   `node tools/record-check.mjs <quiz-id> <question-id> <pass|fix|drop> "<note>"`
   as soon as it comes back, before you edit the question, so the log ties it to the
   text the checker saw.
   An optional note with a `pass` needs no change; applying it changes the question,
   which then needs a new check. A fix that changes what players see before the reveal
   (prompt, options, clues, picture) also needs a new trial of that question.
8. **Apply.** Fix each `fix` and re-check it with a new checker; delete each `drop`.
   Done when `node tools/check.mjs` is green and every question has a `pass` recorded
   for its current text (the check enforces this when the quiz sets `require_checks: true`).
   Then list a new pack in `quizzes/index.yaml` and run the check again.
9. **Report** the counts per round, the number fixed and dropped, and the check output.

## Sources

- Two **independent** sources for each answer: not one copying the other, not two pages
  of one site. At least one is authoritative: a national or international health agency,
  a museum, archive or university, a peer-reviewed paper, or an edited encyclopedia.
- A **strange effect** (a parasite that changes behaviour, a fungus that steers a host)
  needs a peer-reviewed source. Popular articles exaggerate these.
- Wikipedia is a map to sources, never a reference itself.
- A source counts only when its page was opened and read. A search snippet is not a
  source. When a site refuses automated fetches (many encyclopedias and clinic sites
  do, and the web archive is out of reach), use another authoritative source that opens:
  a university, museum, government agency or open-access paper.
- Each reference supports the exact claim, at the precision stated. A paper about the
  parasite in general is not a source for a number about it.
- Each reference has a `quote`: the one or two sentences on the page (300 characters at
  most) that support the answer, copied word for word, from one paragraph. The answer
  screen shows it, so a player can check the answer without a search. Together the quotes
  cover every fact the answer depends on. Run `node tools/check-quotes.mjs <quiz-id>`:
  fix each NOT FOUND, and read each NO PAGE by hand.
- An estimate that varies between sources becomes a `range`, and the prompt says
  "historians estimate" or "about".
- A contested claim becomes a myth-or-fact question about the dispute, or is dropped.

## Leaks

A leak is anything shown before the reveal that points to the answer. `tools/check.mjs`
catches the answer text in the prompt, alt text, file name, clues and order items; the
rest is on you and the checker.

- **Order:** items carry no date, number, century or sequence word; dates go in `labels`,
  shown only on the reveal. Items have a similar length and form.
- **Multiple choice:** the right option is not the longest, the most precise or the only
  hedged one. All options have the same kind and grammar (no "an" that fits only one).
  Wrong options are real and plausible (real names, real places, real years), never
  "all of the above".
- **Myth or fact:** the statement reads the same either way: no "some people say" on a
  myth, no oddly exact detail on a fact. Aim for about half myths.
- **Real or bluff:** the real one has the same length, tone and detail as the bluffs.
  Each bluff is checked false, not just unfamiliar.
- **Closest number:** the prompt holds no figure that brackets the answer.
- **Range:** no figure that brackets the answer, and no unit that gives its scale away.
- **Timeline:** event labels on the axis do not name or date the asked event; the
  positions sit far enough apart to read (the check enforces 6% of the span).
- **Map:** the prompt names neither the place nor its country when the pins sit in
  different countries. Wrong pins are real, plausible places.
- **Mystery:** clues run hardest first. No clue holds a word of the answer's name (or,
  for a disease, its cause's name) until the last clue.
- **Picture:** the image itself shows no label, caption or watermark naming the answer.
  The alt text describes what is visible without naming it.
- **Across the game:** one fact, one question. Nothing a question shows (prompt,
  options, clues, picture, and after its reveal the explanation and reference titles)
  answers another question in the same game. Tag each question with its topic to keep them apart.

## Fair to every player

- No round has time pressure: no races, no buzzers, no "first to answer". Every player
  answers in writing or all at the same time.
- Plain words; define any technical word in the prompt.
- Reasoning beats recall: a player who knows nothing can still make a good guess.
- Numbers and charts need reading, never arithmetic.
- The explanation is 1–3 sentences and carries the surprising part.

## Players leave knowing more

Fun and fair come first; within them, each question teaches. After a set, a player can
retell what they learned at dinner.

- Ask about a fact worth keeping: a cause, a mechanism, a turning point, a scale. Trivia
  that leads nowhere (a date nobody uses, a name with no story) is the last choice.
- The explanation says why the answer is right, not only what it is, and adds one
  connected fact the question did not ask. It may say why the favourite wrong answer is
  tempting, so the mistake itself teaches.
- Wrong options are real things from the same topic, true elsewhere, so a player who
  picks one still meets a true fact on the reveal.
- Across a set, the questions build a rough map of the topic (era, place, people,
  mechanism) rather than twelve unrelated points; tags keep the spread.

## Myth-or-fact questions (with "how sure")

Every `mythfact` question also asks how sure: each player writes MYTH or FACT plus 50% to
100%, after the BIT calibration survey. A right MYTH or FACT counts 1 to the pass mark;
how sure gives bonus points from a Brier table, outside the pass mark. New packs have no
separate confidence round: myth-or-fact carries the "how sure" part. (The `confidence`
type stays in the engine for older packs; do not add it to a new pack.)

- One settled fact per statement, worded as a plain claim, with 2 sources. A fact that
  changes over time says when ("in 2023, …").
- Pick statements that people feel sure about and often get wrong: predicted share right
  30–75%. A statement nobody has a feeling about teaches nothing about calibration.
- About half myths and half facts across a pack. Mix the kinds of trap: a true fact that
  sounds false, a false claim that most people feel sure of, a near miss on a number or a
  date.
- The *Myth or fact* leak rules apply: no hedge on a myth, no oddly exact detail on a
  fact.

The `range` kind (a low–high range that is, say, 90% sure) stays in the engine but is not
in use; its questions need a single settled value and mixed scales.

## Estimates (`fermi`)

- The answer is a published figure from an authoritative source, not your own Fermi
  chain. A disputed figure takes a mid value, and the explanation says so.
- The explanation holds the worked estimate: 3–5 rough steps that reach the right
  power of ten ("8,000 people × 1 coat × 5 buttons = 40,000").
- Hints (`steps`) are 2–4 facts, easiest to use first. Each hint **gives** the player
  something they did not have: a number for one step of the estimate, or a comparison
  that sets a limit. It never asks a question: a question is only more work for a player
  who is stuck. Test each hint: "Can a player who knows nothing about this now make a
  better guess?"
  - Not a hint: "How many people lived there before?"
  - A hint: "About 8 million people lived there before."
- After the last hint, a player who multiplies or compares the facts lands within
  2 times of the answer. The hints leave that last step to the player, and no hint states
  the answer. Every fact in a hint needs a reference with a quote or a data source.
- Rough multiplication only: no step needs a calculator.

## Test results (`bayes`)

The surprise is the point (most alarms can be false), never the sum. Players pick one of
five fixed shares: nearly all, most, about half, about 1 in 4, about 1 in 10.

- **No calculator, no paper.** A player compares two groups in the head: the right alarms
  and the false alarms. Give the number who have it as a count ("40 of the 1,000"), and
  each rate as "9 in 10", "nearly all" or "about 1 in 20". Never a percentage or a rate
  such as "11 in 100" in the prompt.
  - Too hard: "4% have it; it flags 95 in 100 of them and 11 in 100 of the others."
  - Right: "40 have it. It flags nearly all of them, and about 1 in 10 of the others."
- The fields hold the exact rates; the rounded words must lead to the same answer.
- The `ask` is about the positives: "Of the people the test flags, how many really have
  it?" The check refuses a share that falls between two answers: change a rate.
- Use real published error rates (sensitivity, false-positive rate) and a real base
  rate, each from 2 sources, and give the setting ("in a 2019 UK screening study").
  Or write a clearly hypothetical scenario: start the prompt with "Imagine". The
  explanation gives the exact real rates when the prompt rounds them.
- Whole numbers of people: `population × base_rate` must be whole (the check enforces it).
  The legend speaks of "has it" and "tests positive", so keep the scenario a test or a
  detector of some kind.

## Spot the flaw (`flaw`)

- A real claim or study summary, in 2–3 sentences, with a source that names the flaw.
- Pick claims with one main flaw from the menu of six. Drop a claim with two.
- The prompt states the claim, not the flaw: no words such as "coincidence" or "only
  the survivors".

## Place three and grid maps

- **Place three** (`timeline` with `events_to_place`): three events with settled years,
  at least 6% of the axis apart. No label names or hints at its year or century.
- **Grid map** (`map` with `grid`): a `region` that does not centre on the answer, and
  a grid of about 8 × 5. The check refuses an answer on a grid line. The prompt does
  not name the place.

## Falling points (`mystery`)

Clues run hardest first, and each clue narrows the answer: an early stop scores more,
so the first clue must be fair but hard.

## Maps and timelines

The tablet draws `map` and `timeline` questions from data, so they need no image licence.
A country or world map uses the built-in outline, with the country borders of today (never
place names); when borders have moved since the event, the prompt must not depend on them. Its region spans at least 4° of
longitude by 3° of latitude. A city or street map sets
`basemap: streets`; then run `node tools/fetch-streets.mjs <question-id>` to save its OpenStreetMap data
(the public servers are often busy: run it again for the ones that failed). A historical
map (John Snow's 1854 cholera map, an old plague map) is a picture question instead.

## Images

**Every question gets a real picture**, of any type, unless the app already draws its figure
(`chart`, `map`, `timeline`). Look for one as part of the research: the object, the place, the
person, the document or the organism in the question. Choose where it shows:

- It helps and gives nothing away: set `illustrates: true` on the `image`, and it shows
  with the question.
- It would point to the answer: set `show: reveal`, and it shows only with the answer.
- No free real picture exists after a real search: leave it out. A set stays at 3
  questions or fewer without one; `tools/check.mjs` warns above that, by position.

A `choice` question *about* its picture has neither key, and its kind is `picture`.

Use public-domain or freely licensed images only, and record the licence and author in
`credit` (shown after the reveal). Crop or cover a printed caption or label that gives a
hint, strip the file's metadata, and say in `credit` what you changed.
Name each file by position only (`img/r1-q3.webp`, `img/r1-q3-b.webp`), never by
subject: the file name shows in the browser's tools and in the shape preview's network. Set `graphic: true` on anything gory.

## Visual formats

Every picture needs `src`, `alt` and `credit`. Use public-domain or freely licensed
pictures only. Save each one as WebP or JPEG of about 150 KB; the check warns above
250 KB. Write every `alt` so that it describes the picture and names nothing that gives
the answer: the leak check reads every alt and file name.

Every picture is a real one: a photograph, a scan, a print, a patent drawing, an
engraving, a published diagram. Never draw a diagram or an illustration yourself (SVG
or otherwise) to stand in for one; hand-made drawings look cheap on a TV and may be
wrong. Graphics that the app draws from data (charts, maps, timelines) are fine.
When a story or result is usually told with one well-known real picture (a famous photo,
chart or scan), the question shows that picture, on any question type.

- **Zoom out, blurred, pixel picture** (`mystery` with `zoom_steps`, or `reveal: blur |
  pixelate` with `reveal_steps`): give 3 to 5 steps, hardest first. Check each crop by
  eye: no step before the last may show a caption, a logo, a face or a word that gives
  the answer. The first crop must be fair, not a blank patch.
- **Pick the picture** (`choice` with `image_options`): give exactly 4 pictures of one
  style, size and framing, so that no picture stands out. `answer` is the `src` of the
  right one. A caption shows only after the reveal.
- **Picture order** (`order` with picture items): 3 to 6 pictures. A caption is a name,
  never a date or a value; put dates in `labels`, which show only on the reveal.
- **Spot the difference** (`compare`): two pictures of one subject (`mode: flicker` fades
  between them), or one picture with `find: error`. The player compares marker n in A
  with marker n in B, 3 to 6 times, and finds the one pair that differs in the way that matters.
  - **One number, one thing.** Marker n sits on the same thing in both pictures (the head
    in A and the head in B). Give it a place on each: `a: {x, y}` and `b: {x, y}`. When
    the thing is missing in one picture, mark the place where it would be.
  - No marker sits on empty background. Each wrong marker is a pair worth a look: a real
    but minor difference, or a part that is normal in both.
  - One place for both (`{x, y}`) is only for pictures that line up point by point: two
    editions of a map, `mode: flicker`. Side by side, state it with `aligned: true`.
  - The `note` says what the pair shows in A and in B.
  - Look at the finished screen, and name what each circle holds in each picture. If you
    cannot, move the circle.
  The right difference must matter and teach something: say why in the explanation. Use two real pictures (two photos of one
  machine, two patent drawings, two editions of a map or a print); for `find: error`,
  a real published picture that holds a known mistake.
- **Charts** (`chart`): use real data only, from 2 sources, and put the data in the
  YAML: the tablet draws the chart, never a screenshot. Bars start at zero (no `log_y` on
  bars). Put the units in `x_title` and `y_title`. In `mode: mystery`, set
  `hide_x_ticks: true` when the years alone would give the answer. In `mode: next`, make
  every decoy a shape that real data could take. In `mode: correlation`, give 8 or more
  points; the engine computes r.
- **Silhouette** (`map` with `outline`): name a point inside one land mass (an island or
  a continent; the outline has no country borders). Turn it with `rotate` when its
  north-up shape is too well known. Use a land mass that is big enough to show its shape.

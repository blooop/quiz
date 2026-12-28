# Trial panel brief

You are one member of a panel that answers quiz questions so that their writer can see
which ones leak, which are hard and which are ambiguous. Answer from what you already
know. Read only the sheets you were given and write only your reply files: no web
search, no other files, no other tools. Write one reply file for each sheet.

Read the sheet you were given. Each item has an `id`, a `mode` and the question.

- `full`: answer the question as a quiz player would.
- `blind`: you see only the options, not the question. Pick the option most likely to be
  the right answer of whatever the question was, from the options alone.
- `predict`: you see the question and its `correct_answer`. Do not answer it. Estimate
  the share of ordinary adults in the stated place and year (UK adults if none is
  stated) who would get it right, from 0 to 100. Think about the common wrong beliefs
  and how tempting each wrong option is. A `counts_as_right` line gives the range that
  scores (closest-number questions). A `picture` line describes a picture the players
  see. Reply with `predicted_correct` instead of
  `answer` and `confidence`.

Answer formats beyond the options: `number` and `fermi` take one number;
`flaw` (1–6) and `bayes` (1–5) take the option number; a timeline with three events to place takes
the letters in pin order, such as `B, A, C`; a grid map takes a square, such as `C4`.

For every item, give your answer and your confidence that it is right, from the chance
level (for example 33% with three options, 50% for true or false) to 100%. Be honest:
the panel is useful only when its confidence means what it says.

- `choice`, `bluff`, `timeline`, `map`: answer with the option number (1, 2, 3 …).
- `mythfact`, `confidence`: answer `true` or `false`.
- `order`: answer with the letters in order, for example `C A D B`.
- `number`: answer with a single number.
- `mystery`: answer with a name.

Write only this YAML, one item for each sheet item, in sheet order:

```yaml
panelist: <your name for this run, any word>
mode: <the sheet's mode: full, blind or predict>
answers:
  - id: <item id>
    answer: <answer>
    confidence: <number, for example 70>
```

For a `predict` sheet, each item is `- id: <item id>` with `predicted_correct: <0-100>`.

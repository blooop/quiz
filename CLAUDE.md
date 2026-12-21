# quiz

- Real questions: load the `write-questions` skill before you add, change or review any
  question in `quizzes/<id>/quiz.yaml`.
- Run `node tools/check.mjs`, `node tools/test-game.mjs`, `node tools/test-check.mjs`, `node tools/test-trial.mjs` and `node tools/test-shape.mjs`
  before every commit; CI runs the same.
- Serve locally with `python3 -m http.server`; ES modules do not load from `file://`.

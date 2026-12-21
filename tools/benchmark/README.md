# Benchmark: questions with measured human results

`benchmark.yaml` holds 18 questions with the share of adults who got each one right in a
real survey. It calibrates the trial panel (`tools/trial.mjs`); it is not a quiz.

- 9 multiple-choice questions from the [Gapminder European Health Misconception Study
  2019](https://www.gapminder.org/studies/european-health-misconception-study-2019/)
  (UK, Germany, France; CC BY 4.0, Gapminder).
- 9 true-or-false questions from the [NSF Science and Engineering Indicators
  2018](https://ncses.nsf.gov/statistics/2018/nsb20181/assets/404/tables/at07-10.pdf),
  appendix table 7-10 (US adults, 2016; US government work).

A third set, the [BIT calibration survey 2018](https://www.bi.team/blogs/are-you-well-calibrated-results-from-a-survey-of-1154-bit-readers/)
(10 true-or-false items with confidence), has no reuse licence. Keep a copy in
`private/` (git-ignored) to run it locally.

## Result, 2026-12-21 (4 panellists: 2 Sonnet, 2 Haiku)

| Panel method | Correlation with human share right | Mean error |
|---|---|---|
| Panel answers, share right (`full`) | 0.14 | — (panel 90%, humans 42%) |
| Panel confidence (`full`) | 0.78 | — |
| Panel predicts the human share right (`predict`), all 4 | 0.91 | 7 points |
| `predict`, Sonnet only | 0.92 | 6 points |
| `predict`, Haiku only | 0.85 | 9 points |
| `predict`, Sonnet, BIT set (private) | 0.54 | 12 points |

- The panel knows the answers far better than people do, so its own score says nothing
  about difficulty. Asked to *predict* how many people get a question right, it is close.
- Within the Gapminder set alone (all hard, 9–40%), the prediction ranks the questions
  no better than chance, though its average is right (24% predicted, 25% measured).
  Read it as "hard / medium / easy", not as a ranking of near neighbours.
- The BIT readers were a self-selected, informed group; the panel predicts them less well.

Run it again after a change to `PANEL.md` or to the panel models:

```sh
node tools/trial.mjs sheet tools/benchmark/benchmark.yaml --predict > predict.yaml
# give PANEL.md and predict.yaml to 4 panel subagents; save their replies
node tools/trial.mjs score tools/benchmark/benchmark.yaml reply-*.yaml
```

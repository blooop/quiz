# Question formats: research notes

New question formats for the quiz engine: estimation, probability and bias, data and charts, space and time, logic, and sources. Each one has to work in the way the quiz is played:

- One tablet, cast to a TV. One host taps; the host does not score that round.
- Everyone answers at the same time, on paper or with fingers. No timers, no buzzers, no races.
- A small table of curious adults with mixed backgrounds: some strong in statistics, some strong in history, some in between. A format must not reward only one of those.
- A round is about 12 questions with every kind once or more, plus a short confidence round.
- Agents write the questions. Every question needs two sources, must be sealed (nothing on screen gives the answer away), and the format must work across many topics.

The types that exist today are `choice`, `mythfact`, `order`, `number`, `mystery`, `bluff`, `timeline`, `map`, `range` (a calibrated low–high interval) and `confidence` (true/false plus a 50–100% level, scored with a Brier table). The "engine cost" lines below are measured against those.

**Engine cost key:** *reuse* = an existing type with a new prompt pattern;
*small* = a new field or reveal panel on an existing type; *new* = a new module in `js/types/`.

---

## Ranked shortlist

1. **Fermi estimate, scored by factor** (§1). The best fit for the table: anyone can reason to the answer, the statistician and the historian start level, and the scoring is a fair log-error rule that fits on one screen.
2. **What happened next?** (§12). A historical, clinical or engineering situation stops at a decision point; players forecast the outcome with a probability split. It is forecasting practice with the answer already known, and it fits every topic.
3. **Natural-frequency Bayes** (§9). A test, a witness or a sensor with known error rates: how many of the positives are real? The reveal draws the 1,000 cases. It teaches the most useful idea on this list, and the engine can check the arithmetic.
4. **Grouping wall** (§27). Twelve or sixteen items, three or four hidden groups. Deep, social, topic-general, and it rewards history knowledge as much as science.
5. **Spot the flaw** (§16). A short real claim and a fixed menu of six flaws (confounding, reverse cause, selection, regression to the mean, chance, base rate). One fixed menu makes it fast with fingers and teaches a vocabulary across rounds.
6. **Mystery chart** (§18). A real chart with the labels taken off: which quantity is it? Data literacy without arithmetic.
7. **Closer in time** (§T3). "Is B closer in time to A or to C?" One of the cheapest new questions to make and one of the most surprising (Cleopatra, the pyramids and the Moon landing).
8. **True size** (§M1). Two outlines moved to the same latitude: how many times larger is one than the other? A known map misconception turned into a log-scored estimate.
9. **Beat the table median** (§2). A bonus layer on every number question: after the reveal, find the median of the table's guesses; a player who beat it scores a bonus. It costs one line on the reveal and demonstrates the wisdom of crowds every round.
10. **Spot the fabricated reference** (§33). Four citations, one invented. It fits the "references" habit the quiz already has, and it trains a skill people need now.

The full catalogue has **42 formats** in seven classes, plus 9 timeline twists and 9 map twists.

---

## Class A: Estimation

### 1. Fermi estimate, scored by factor
*A quantity nobody knows, which anyone can reason out: score by how many times off you are, not by how many units.*
- **Play:** Before: the prompt and unit ("How many heartbeats in a human life?"), optionally a "ways in" hint behind a tap. Players write one number. After: the answer, a band table (the engine computes it from the answer), and an optional worked decomposition from the writer.
- **Score:** within ×2 of the answer: 3; within ×10: 2; within ×100: 1. The reveal shows the bands as plain numbers (for an answer of 3 billion: 1.5–6 billion = 3 points), so nobody needs logs. This is the same idea as the Science Olympiad scale (7/5/3/1 by power of ten), but ratio bands avoid the unfair edges of "same power of ten".
- **Why here:** It rewards reasoning over recall, so mixed backgrounds start level. The error compounds on a log scale, which is the right lesson for the statistician and an easy one for the historian. **Topics:** diseases (cells infected, lifetime cases), history (soldiers in an army, letters a scribe wrote), robotics (lines of code in a car, joints in a factory), biology (bacteria in a gut).
- **Writer gives:** `answer`, `unit`, `decomposition` (3–5 steps with numbers and a source for each). **Risks:** the answer must be a published figure, not the writer's own Fermi chain; a disputed figure (for example a range in the literature) needs a mid value and a note. Leak: a hint that names a number too close to the answer.
- **Engine:** small, a `scoring: factor` option on `number`, plus a band table on the reveal. `{type: number, scoring: factor, answer: 3.0e9, unit: heartbeats, decomposition: [...]}`
- **Sources:** [Fermi problem (Wikipedia)](https://en.wikipedia.org/wiki/Fermi_problem); [Science Olympiad Fermi Questions rules](https://ncscienceolympiad.ncsu.edu/wp-content/uploads/2020/09/FERMIQUESTIONS21Final.pdf); [Berkeley Sense & Sensibility & Science, Fermi problems](https://sense-sensibility-science.berkeley.edu/topic/15); [Physics LibreTexts, order-of-magnitude estimates](https://phys.libretexts.org/Bookshelves/Classical_Mechanics/Classical_Mechanics_(Dourmashkin)/02%3A_Units_Dimensional_Analysis_Problem_Solving_and_Estimation/2.04%3A_Order_of_Magnitude_Estimates_-_Fermi_Problems).

### 2. Beat the table median
*Galton's ox at the dinner table: is the group smarter than you?*
- **Play:** Any `number` or Fermi question. After the reveal, players read out their guesses; the host's screen says "Find the middle guess of the table." The reveal panel then asks: "Was your guess closer than the median?"
- **Score:** +1 to each player closer than the table median. Over a session, the panel can say how often the median beat most players.
- **Why here:** It adds a statistics lesson to questions the quiz already has, at no writing cost. With 4–6 players the median is easy to find by hand. **Topics:** any number question.
- **Writer gives:** nothing new. **Risks:** none for facts; a log-skewed quantity is better judged by the median than by the mean (say so on the panel).
- **Engine:** small, one reveal line on `number` (a round option `crowd: median`).
- **Sources:** [Galton, "Vox Populi", Nature 1907](https://galton.org/cgi-bin/searchImages/search/essays/pages/galton-1907-vox-populi_1.htm); [Wallis, revisiting Galton's competition (arXiv)](https://arxiv.org/pdf/1410.3989); [Navajas et al. 2018, small debates beat large crowds](https://doi.org/10.1038/s41562-017-0273-4).

### 3. Two guesses (the crowd within)
*Guess, then assume you were wrong and guess again: is the average of your two guesses better than either?*
- **Play:** Step 1: players write a guess. Step 2 (tap): "Assume your first guess was wrong. Why? Write a second guess." After: the answer.
- **Score:** 2 points if the average of your two guesses is closer than your first guess, else your first guess scores as a normal closest-number question. Simpler variant: score only the average.
- **Why here:** It is a self-experiment with a published effect and mixed replication, which the medical-statistics player can judge. **Topics:** any estimate.
- **Writer gives:** as `number`. **Risks:** the effect is small; do not promise it works every time (the reveal text says "on average").
- **Engine:** small, `steps: 2` on `number`.
- **Sources:** [Vul & Pashler 2008, "Measuring the crowd within"](https://perception.jhu.edu/chaz/teaching/courses/tp/files/readings/9/Vul_Pashler_2008_Psychological_Science_Measuring_the_Crowd_Within_Probabilistic_Representations_Within_Individuals.pdf); [Steegen et al. 2014 replication (Frontiers)](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2014.00786/full).

### 4. Narrow interval (width scoring)
*Write a range that holds the answer; the narrower the range, the more it scores, and a miss costs a lot.*
- **Play:** As `range`, but the goal is precision, not calibration. Players write low–high.
- **Score:** a hit scores by the ratio high÷low: under ×2 = 3, under ×5 = 2, under ×20 = 1; a miss = 0. (The competition version scores ⌈high/low⌉ − 1 per hit, doubles the total for each miss, and the lowest total wins; too fiddly for paper, but the band version keeps its trade-off.)
- **Why here:** It is the sharp counterpart of the `range` round: there, wide is safe; here, wide is weak. Use one or the other in a session, not both. **Topics:** any quantity.
- **Writer gives:** `answer`, `unit`. **Risks:** as `number`.
- **Engine:** small, `scoring: width` on `range` (no calibration table at round end).
- **Sources:** [Estimathon rules (ARML 2020, Berkeley)](https://math.berkeley.edu/~moorxu/2020ARML/files/EstimathonRules.pdf); [UCLA Math Circle Estimathon handout](https://circles.math.ucla.edu/circles/lib/data/Handout-4363-4160.pdf).

### 5. Back a guess
*Everyone writes a guess; then everyone backs the guess they think is closest without going over, and it does not have to be their own.*
- **Play:** Step 1: players write a guess and read them out; the host writes them in order on paper. Step 2: each player backs one guess (or "lower than all"). After: the answer.
- **Score:** 1 point for writing the winning guess, 2 points for backing it.
- **Why here:** It turns a weak guesser into a good judge of other people's knowledge, so the historian scores on a physics question by backing the physicist. **Topics:** years, counts, sizes in any topic.
- **Writer gives:** as `number`. **Risks:** as `number`.
- **Engine:** reuse `number` with a `how` text; no screen change needed.
- **Sources:** the "closest without going over" betting mechanic of commercial party games, described in [Wits and Wagers (Wikipedia)](https://en.wikipedia.org/wiki/Wits_and_Wagers).

### 6. How many times? (ratio estimate)
*"How many Greenlands fit in Africa?" A ratio between two known things, scored by factor.*
- **Play:** Two named things, one quantity. Players write a ratio. After: both values and the ratio.
- **Score:** as Fermi (§1): within ×1.5 = 3, ×3 = 2, ×10 = 1 (ratios are often smaller, so tighter bands).
- **Why here:** Ratios cancel units and absolute scale, so they test a sense of proportion, not recall. **Topics:** pathogen sizes (virus vs bacterium), empire areas or populations, robot payload vs mass, genome sizes.
- **Writer gives:** `a: {label, value}`, `b: {label, value}`, `unit`, sources for both. **Risks:** areas and populations differ by source and year; give the year.
- **Engine:** small, the same `scoring: factor` as §1, with `answer` computed from `a` and `b` by the check.
- **Sources:** [Area distortion by a projection (Wolfram)](https://www.wolfram.com/language/11/geo-computation/area-distortion-by-a-projection.html); [Cleveland & McGill 1984, graphical perception](https://vis.arc.vt.edu/%7Enpolys/projects/safas/science.pdf) (people judge ratios of areas badly, which makes the question interesting).

---

## Class B: Probability, calibration and bias

**Which bias demonstrations work with one shared screen.** Many classic demonstrations need two groups that see different text (framing, most anchoring studies). With one screen and 4–6 people that is not possible, and the sample is too small to show an effect. The formats below use one of three ways round it: each player makes their own random input (§7), the demonstration is a scoring rule that each player feels (§8, §10), or the bias is the *subject* of the question, not a trick played on the players (§16). Trick items that are famous (the bat-and-ball item, the classic Linda vignette, Monty Hall) are spoiled for a curious table; write new items in the same pattern, or skip them.

### 7. Your own anchor
*Write the last two digits of a phone number. Is the answer higher or lower than that? Now your estimate.*
- **Play:** Step 1: each player writes two random digits (phone number, or a die rolled twice). Step 2: higher or lower than your digits? Step 3: your estimate (a 0–100 quantity, such as a percentage). After: the answer, and the panel asks "Did the players with high digits guess higher?"
- **Score:** as a closest-number question; the demonstration is the discussion, not the points.
- **Why here:** It is the only anchoring demonstration that works with one screen, because each player has a different anchor. With six players it shows a trend, not proof: say so. **Topics:** any 0–100 percentage (share of cases, share of a population, share of robots in an industry).
- **Writer gives:** `answer` between 0 and 100, `unit: "%"`. **Risks:** as `number`.
- **Engine:** small, `steps: 3` on `number` with fixed step texts.
- **Sources:** [Tversky & Kahneman 1974, wheel-of-fortune anchor](https://en.wikipedia.org/wiki/Anchoring_effect); [Chapman & Johnson 2002, anchoring review](https://www.gwern.net/doc/psychology/cognitive-bias/2002-chapman.pdf).

### 8. How sure are you? (exists) and its multi-option form
*The `confidence` type, extended from true/false to three options.*
- **Play:** Three options on screen. Each player shares 10 chips across the options (for example 6/3/1). After: the answer and a points table for common splits.
- **Score:** quadratic (Brier) rule: points = 2 × (chips on the right option) − (sum of the squares of all chips) ÷ 10 − 3. The −3 makes an even split score about 0. 10/0/0 scores +7 when right and −13 when wrong; 4/3/3 scores +1.6 when right on the 4 and −0.4 otherwise. The rule is proper: the best plan is to write what you believe. The reveal shows a table for common splits (10/0/0, 8/2/0, 6/4/0, 6/2/2, 5/5/0, 4/3/3).
- **Why here:** It scores the statistician's strength (calibration) on questions where the historian has the knowledge. It is the scoring engine for §12. **Topics:** any three-way question.
- **Writer gives:** `options`, `answer`. **Risks:** as `choice`.
- **Engine:** new type `split` (or `confidence` with `options`). `{type: split, chips: 10, options: [A, B, C], answer: B}`
- **Sources:** [Brier score in the Good Judgment Project (Mellers, Tetlock et al.)](https://scholar.harvard.edu/sites/scholar.harvard.edu/files/rzeckhauser/files/improving_the_accuracy_of_geopolitical_risk_assessments.pdf); [Credence Calibration Game overview](https://acritch.com/credence-game/); [Metaculus scoring FAQ](https://www.metaculus.com/help/scores-faq/).

### 9. Natural-frequency Bayes
*A test is 90% sensitive with a 5% false-positive rate, and 1 in 100 people have the condition. Of 1,000 people tested, how many of the positives truly have it?*
- **Play:** Before: base rate, hit rate and false-alarm rate, in counts per 1,000 where possible. Players write a number (or a percentage). After: a tree or an icon array of 1,000 people that shows the true and false positives.
- **Score:** within 5 percentage points of the answer: 2; within 15: 1. Variant: a `choice` with four answers, one of them the typical base-rate-neglect answer.
- **Why here:** The medical-statistics player has an edge, but the frequency format lets the others reason it out; the reveal teaches everyone. **Topics:** diseases (screening tests), history (a witness, a forged document detector), robotics (an obstacle sensor's false alarms), biology (species identification by a marker).
- **Writer gives:** `base_rate`, `sensitivity`, `false_positive_rate` with sources; the engine computes `answer`. **Risks:** real test figures vary by study and population; cite the study and give the setting. A story with made-up rates is fine if the prompt says so, but the scenario must then not pose as fact.
- **Engine:** new type `bayes` with a computed answer and an icon-array reveal. `{type: bayes, per: 1000, base_rate: 0.01, sensitivity: 0.9, false_positive_rate: 0.05, ask: ppv}`
- **Sources:** [Gigerenzer & Hoffrage 1995, frequency formats](https://pages.ucsd.edu/~scoulson/203/GG_How_1995.pdf); [taxi-cab problem and base-rate neglect (Edinburgh course notes)](https://groups.inf.ed.ac.uk/teaching/cogsci/course/post/week_05/inf1cg_l15_biases.pdf).

### 10. Clue ladder with probabilities
*A mystery between two answers: after each clue, write how likely the first one is.*
- **Play:** Before: "Is it A or B?" and clue 1. Players write a percentage for A after each clue (five boxes on paper). After the last clue: the answer, and, if the writer gave likelihood ratios, the "ideal" percentage after each clue.
- **Score:** the confidence (Brier) table on the final percentage only; the earlier boxes are for the discussion ("who moved too little?").
- **Why here:** It makes updating visible, and it is the probabilistic twin of the `mystery` type that the table already knows. **Topics:** diagnosis between two diseases, attribution of a document to one of two authors or eras, a robot failure (sensor or software), a specimen (one of two species).
- **Writer gives:** `hypotheses: [A, B]`, `answer`, `clues` (each with optional `favours` and `ratio`). **Risks:** made-up likelihood ratios look like fact; give them only with a source, else leave the ideal line out. Leak: the last clue must not settle it outright.
- **Engine:** small to new, `mystery` with `hypotheses` and the confidence table at the end.
- **Sources:** [Gigerenzer & Hoffrage 1995](https://pages.ucsd.edu/~scoulson/203/GG_How_1995.pdf); [Good Judgment Project practices (AI Impacts summary)](https://aiimpacts.org/?p=1260).

### 11. Rank by probability (conjunction trap)
*Four statements about one case: put them in order, most likely first. One is a conjunction of two others.*
- **Play:** A short real profile (a historical figure, a patient case, a machine) and four statements. Players write the order. After: the order; the conjunction can never be above either of its parts.
- **Score:** 1 point per statement in the right place; or 2 points only for "conjunction below both its parts" (the logical part), the rest by the source's data.
- **Why here:** The conjunction rule is certain, so this item is sealed by logic. The rest of the order must come from data (for example base rates). **Topics:** any profile with base-rate data.
- **Writer gives:** `profile`, `statements` in the right order with the source for each probability. **Risks:** only the conjunction order is certain; keep the other ranks far apart, or score only the logical part.
- **Engine:** reuse `order`.
- **Sources:** [Tversky & Kahneman 1983, the conjunction fallacy](https://pages.ucsd.edu/~mckenzie/TverskyKahneman1983PsychRev.pdf); [Charness, Karni & Levin 2010, with incentives and groups](https://www.umass.edu/preferen/You%20Must%20Read%20This/Charness-Karni-Levin-Linda.pdf).

### 12. What happened next? (retro-forecast)
*A real situation, told up to a decision point. What happened? Forecast it as if you did not know.*
- **Play:** Before: a dated situation in 2–4 sentences and three outcomes (one real). Players share 10 chips across the outcomes (§8). After: the outcome and what the people at the time expected, if a source records it.
- **Score:** the §8 chip rule.
- **Why here:** It is the forecasting-tournament format with the answer already known, and the reveal often shows hindsight bias ("of course it failed"). History, medicine and engineering all have rich material. **Topics:** a trial's primary outcome, a battle or treaty, a robot challenge result, an introduced species.
- **Writer gives:** `situation`, `date`, `options`, `answer`, and optionally `expected_then` with a source. **Risks:** leak by date (a famous event is known); the situation text must not use words that only fit the real outcome; the two wrong outcomes must have been live options at the time.
- **Engine:** new type `split` (§8) with a `situation` field.
- **Sources:** [Tetlock, Expert Political Judgment (Wharton interview)](https://knowledge.wharton.upenn.edu/article/expert-political-judgement); [Fischhoff 1975, hindsight is not foresight](https://is.muni.cz/el/phil/jaro2018/PSX_512/um/Fischhof_hindsight.pdf?lang=en).

### 13. The tempting wrong answer (reflection item)
*A short puzzle whose first answer is wrong. Write the answer you trust.*
- **Play:** As `number`. After: the answer and the lure ("Most people first think X").
- **Score:** 2 points for the answer.
- **Why here:** New items in the pattern (doubling, rates, ratios) are easy to write from any topic: "A colony doubles each day and fills the dish in 30 days; on which day was it half full?" **Topics:** epidemic doubling, dynasties and generations, robot speed and distance, cell division.
- **Writer gives:** `answer`, `lure`. **Risks:** the three classic items are widely known: never use them. The item must have one correct answer by arithmetic.
- **Engine:** small, a `lure` line on the `number` reveal.
- **Sources:** [Frederick 2005, Cognitive Reflection Test](https://econpapers.repec.org/RePEc:aea:jecper:v:19:y:2005:i:4:p:25-42); [Pennycook & Rand 2019, reflection and fake news](https://moodle2.units.it/pluginfile.php/585423/mod_resource/content/0/Pennycook%20%20Rand%20%282019%29.pdf).

### 14. Which cards must you turn? (rule test)
*A rule from the topic and four cards: which cards must you check to test the rule?*
- **Play:** Before: "If a patient gets drug X, they must have had test Y", and four cards ("drug X", "no drug X", "test Y", "no test Y"). Players write the card numbers. After: the cards to turn and why.
- **Score:** 2 points for exactly the right set.
- **Why here:** The abstract version is hard, the social-rule version is easy, and the difference is a good discussion. Logic, so it is sealed. **Topics:** medical protocol, historical law (who may vote), robot safety interlock, biology (if an animal is a mammal it …).
- **Writer gives:** `rule`, `cards` (P, not-P, Q, not-Q in any order). **Risks:** the answer is always P and not-Q; vary the card order and the rule's wording so it is not a reflex. Use once a session at most.
- **Engine:** small, a multi-answer `choice` (`answers: [1, 4]`).
- **Sources:** [Wason selection task materials (Sussex)](https://users.sussex.ac.uk/~grahamh/RM1web/Wason%20materials2010.pdf); [Cosmides 1989, social exchange](https://cep.ucsb.edu/wp-content/uploads/2023/05/socexcog89.pdf).

### 15. Beat the chimp (misconception round)
*Three options, chosen so most people pick a wrong one. Can the table do better than chance?*
- **Play:** As `choice` with three options. At the round end: "A random guesser expects 1 in 3. How did the table do?"
- **Score:** 1 point each; bonus point to each player over chance.
- **Why here:** Surveys find that people score worse than random on basic world facts, because they hold a systematic wrong picture. The format surfaces those pictures. **Topics:** disease trends (vaccination rates, life expectancy), history (literacy, the share of a population that died), robotics (number of robots in use), biology (extinction numbers).
- **Writer gives:** `options`, `answer`, and `survey` (a published share who got it right), when one exists. **Risks:** the "misconception" must be documented, not the writer's guess; trends change, so give the year.
- **Engine:** small, a `chance` line at the round end of `choice`.
- **Sources:** [Gapminder misconception studies](https://www.gapminder.org/misconception-studies/); [Ipsos Perils of Perception](https://www.ipsos.com/en/perils).

### 16. Spot the flaw
*A real claim and the evidence for it. What is the main problem? One menu of six flaws for the whole quiz.*
- **Play:** Before: a 2–3 sentence claim ("Towns with more storks have more babies"). The fixed menu: 1 confounding, 2 reverse cause, 3 selection or survivorship, 4 regression to the mean, 5 chance or small sample, 6 base rate ignored. Fingers 1–6. After: the flaw and the real story.
- **Score:** 1 point.
- **Why here:** It rewards the statistician's vocabulary and the historian's eye for sources, and the fixed menu teaches the words over several sessions. **Topics:** medical claims, historical arguments (survivorship of sources), robot test results, ecology studies.
- **Writer gives:** `claim`, `answer` (1–6), `story`. **Risks:** many real cases have two flaws; pick cases where the source names one main flaw. A causal arrow variant uses the menu A causes B / B causes A / a third thing causes both / chance.
- **Engine:** reuse `choice` with fixed `options` (a quiz-level `menus:` block keeps them identical).
- **Sources:** [Catalogue of Bias (Oxford CEBM)](https://catalogofbias.org/about/); [Bickel et al. 1975, Berkeley admissions](https://homepage.stat.uiowa.edu/~mbognar/1030/Bickel-Berkeley.pdf); [Spurious correlations review (Scientific American)](https://www.scientificamerican.com/article/book-review-spurious-correlations/).

### 17. Counter-intuitive probability
*Short puzzles with a surprising, provable answer: shared birthdays, switching doors, streaks.*
- **Play:** As `choice` or `number`.
- **Score:** 1–2 points.
- **Why here:** It is enjoyable once, but the famous ones are known and the format does not use the topic. **General:** weak; a topic gives only the story ("in a ward of 23 patients…").
- **Writer gives:** the item and its proof. **Risks:** spoiled classics; ambiguous wording (the door puzzle depends on the host's rule; state it).
- **Engine:** reuse.
- **Sources:** [Monty Hall problem (Wikipedia)](https://en.wikipedia.org/wiki/Monty_Hall_problem).

---

## Class C: Data and charts

### 18. Mystery chart
*A real chart with its labels removed. What does it measure?*
- **Play:** Before: a line or bar chart with no title and no axis words, only the tick values (or no values), and four candidate quantities. Fingers 1–4. After: the labels return and the source shows.
- **Score:** 1 point; 2 if the writer asks for the quantity *and* the place.
- **Why here:** Data literacy without arithmetic; the shape (seasonality, a spike, a plateau) carries the clue, so the historian and the scientist read it differently. **Topics:** cases of a disease by week, population of a city by century, robot sales by year, a species count.
- **Writer gives:** `series` (data, not an image, so no label can leak), `x_ticks`, `options`, `answer`, `source` for the data. **Risks:** tick values can leak (a year on the x-axis can give the event away; use "year 0, 10, 20"); the candidate quantities must be ones with a different real shape.
- **Engine:** new type `chart` (an SVG line or bar chart, labels shown only on reveal). `{type: chart, kind: line, series: [[1900, 12], ...], x_labels: hidden, options: [...], answer: ...}`
- **Sources:** [What's Going On in This Graph? (ASA)](https://amstat.org/what-s-going-on-in-this-graph); [ASA magazine on the feature](https://magazine.amstat.org/blog/2017/11/01/wgoitg/).

### 19. Pick the curve
*How does Y change with X? Four small curves; one is the real data.*
- **Play:** Before: the axes in words ("parents' income percentile" and "share going to university") and four small curves, numbered. After: the real curve, large.
- **Score:** 1 point. Paper variant: each player sketches first, then the four curves show; the sketch is for fun.
- **Why here:** Drawing a guess first, then seeing reality, is a strong learning moment. Choosing from four keeps it scoreable. **Topics:** risk by age, an empire's area over time, battery capacity over the years, a growth curve.
- **Writer gives:** `x`, `y`, `series` (real), `decoys` (three plausible shapes: linear, S-curve, peak). **Risks:** decoys must differ in shape, not by noise.
- **Engine:** new, a mode of `chart` with `decoys`.
- **Sources:** [You Draw It, family income and college (FlowingData)](https://flowingdata.com/2015/05/28/compare-your-curve-to-reality-for-income-percentile-versus-college-attendance/); [Kornell, Hays & Bjork 2009, unsuccessful retrieval helps learning](https://www.scientificamerican.com/article/the-pluses-of-getting-it-wrong/).

### 20. Read the chart
*A labelled real chart and one question that only a careful reader gets right.*
- **Play:** As `choice` with an image or a `chart`. Typical traps: a log axis, a truncated axis, per-capita against total, cumulative against new.
- **Score:** 1 point.
- **Why here:** Each trap is a lesson that carries across topics. **Topics:** any published chart.
- **Writer gives:** chart, question, options. **Risks:** a misread by the writer; use charts with open licences (Our World in Data is CC BY).
- **Engine:** reuse `choice` with `image`, or `chart`.
- **Sources:** [Datawrapper on log scales](https://www.datawrapper.de/blog/weeklychart-logscale); [Our World in Data, how to read the trajectory chart](https://ourworldindata.org/how-to-read-the-famous-coronavirus-trajectory-chart-video-explainer).

### 21. Guess the correlation
*A scatter plot of two real variables. Is r about 0.1, 0.4, 0.7 or 0.95?*
- **Play:** As `choice` with a scatter `chart`; axes named only on reveal for a harder version.
- **Score:** 1 point.
- **Why here:** People misjudge correlation strength; the statistician has an edge, the others learn the look of r = 0.4. **Topics:** risk factor against outcome, distance against travel time in history, speed against accuracy, body mass against lifespan.
- **Writer gives:** `points` (real data), `answer`. **Risks:** r must be computed from the shown data by the check, not typed in.
- **Engine:** new, a `scatter` kind of `chart`, `r` computed.
- **Sources:** [Guess the Correlation (Wikipedia)](https://en.wikipedia.org/wiki/Guess_the_Correlation); [SERC correlation guessing game](https://serc.carleton.edu/sp/cause/games/examples/13892.html).

### 22. Simpson's flip
*A two-level table: which group did better overall, and which did better in each part?*
- **Play:** Before: a small table (two groups × two subgroups, counts). Players write "overall: A or B; within: A or B". After: the rates, with the reversal shown.
- **Score:** 1 point for each half.
- **Why here:** A real Simpson reversal is a high point of any statistics course, and real cases exist in medicine, history and engineering. **Topics:** treatment success by stone size, admissions by department, robot success by task difficulty, survival by habitat.
- **Writer gives:** the counts with a source. **Risks:** the check should verify the reversal from the counts.
- **Engine:** small to new, a `table` field on `choice`; the check computes the rates.
- **Sources:** [Bickel, Hammel & O'Connell 1975](https://homepage.stat.uiowa.edu/~mbognar/1030/Bickel-Berkeley.pdf); [Berkeley Math Circle, Simpson's paradox](https://mathcircle.berkeley.edu/sites/default/files/handouts/2019/Simpson%20Paradox%20-%20Lisa%20Goldberg%20BMC%20Dec%2015%202019_0.pdf).

### 23. Bigger by how much? (area illusion)
*Two circles or squares sized by real quantities. How many times larger is the big one?*
- **Play:** A `chart` with two area marks, no numbers. Players write a ratio. After: the values.
- **Score:** factor bands (§6).
- **Why here:** People underestimate area ratios, so it is a good partner to the "read the chart" lesson. **Topics:** any pair of quantities.
- **Writer gives:** `a`, `b` with sources. **Risks:** low.
- **Engine:** new, an `areas` kind of `chart`.
- **Sources:** [Cleveland & McGill 1984](https://vis.arc.vt.edu/%7Enpolys/projects/safas/science.pdf).

---

## Class D: Space and time

### 24. Which came first? (chain)
*Five pairs of events on one screen: which of each pair came first?*
- **Play:** Five rows "A or B". Players write five letters. After: the years.
- **Score:** 1 point per pair.
- **Why here:** Pairs chosen across fields (a university and an empire, an invention and a disease) show how events overlap. **Topics:** all.
- **Writer gives:** `pairs: [{a: {label, year}, b: {label, year}}]`. **Risks:** dates that depend on a definition (founding of a university); give the definition.
- **Engine:** new, `pairs` type (or five `choice` questions).
- **Sources:** [Cleopatra, the pyramid and the Moon landing (WorldAtlas)](https://www.worldatlas.com/articles/so-cleopatra-lived-closer-in-time-to-the-first-lunar-landing-than-the-great-pyramids.html).

### 25. Higher or lower chain
*Start with one item and its value. Is the next one higher or lower? Six steps in one question.*
- **Play:** The first value shows; the next items show without values. Players write a string like H L L H H. After: all values.
- **Score:** 1 point per right step; or 3 points for all right.
- **Why here:** A fast, low-stakes run that teaches relative sizes. **Topics:** death tolls, reign lengths, robot speeds, animal lifespans.
- **Writer gives:** `items: [{label, value}]` with one source each. **Risks:** near ties; keep each step ≥ 10% apart.
- **Engine:** small, an `order` variant with the first value shown and the others hidden.
- **Sources:** [Ipsos Perils of Perception](https://www.ipsos.com/en/perils) (people misjudge relative magnitudes).

### 26. Date the picture or the text
*A photograph, a page or an object. Which year?*
- **Play:** As `number`, with an image. After: the year and the clues an expert uses.
- **Score:** year bands (§T1).
- **Why here:** It rewards the historian's eye and lets a scientist reason from technology. **Topics:** medical equipment, street scenes, robots in factories, specimen drawings.
- **Writer gives:** `image` (free licence), `answer`, `clues`. **Risks:** a caption, a date stamp or a file name leaks the year; the check must scan `alt` and `credit`.
- **Engine:** reuse `number` with `image`; small, if the band scoring is added.
- **Sources:** [Gapminder Dollar Street](https://www.gapminder.org/dollar-street/about) (photos as data, in the same spirit).

---

## Class E: Logic and patterns

### 27. Grouping wall
*Twelve or sixteen items, three or four hidden groups of four. Find the groups and name the links.*
- **Play:** Before: a numbered grid of items in a shuffled order. Players write the groups as number sets plus a link. After: the groups in colours, with the links.
- **Score:** 1 point per right group, 1 per right link. No time pressure; the challenge is the decoy items that fit two groups.
- **Why here:** It rewards breadth, so the historian and the scientist pool different links in the discussion afterwards. **Topics:** pathogens, monarchs, sensors, organisms; groups can mix facts and wordplay.
- **Writer gives:** `groups: [{link, items: [4]}]`, an optional `decoys` note. **Risks:** a second valid grouping the writer did not see; the check can only test that each item is in one group. Each link needs a source.
- **Engine:** new type `groups`. `{type: groups, groups: [{link: "...", items: [a, b, c, d]}, ...]}`
- **Sources:** [Only Connect wall puzzles as a benchmark (arXiv)](https://www.arxiv.org/pdf/2406.11012v5); [a game designer on grouping puzzles and red herrings](https://www.raphkoster.com/2023/09/02/why-nyts-connections-makes-you-feel-bad/).

### 28. Odd one out
*Four items. Which does not belong, and why?*
- **Play:** As `choice`. After: the intended reason.
- **Score:** 1 point for the intended item; the host can give 1 point for a different item with a reason that is true and better (the open variant, where any item can be odd, is for discussion).
- **Why here:** Easy to write in any topic; the open variant makes good talk.
- **Writer gives:** `options`, `answer`, `reason`. **Risks:** a second valid odd one out; check each item for a reason not to belong.
- **Engine:** reuse `choice`.
- **Sources:** [Which One Doesn't Belong handout](https://nlpslearns.sd68.bc.ca/wp-content/uploads/wodb_handout.pdf); [Queensland factsheet on the routine](https://www.qcaa.qld.edu.au/downloads/aciq/general-resources/ac_gc_factsheet_which_one_doesnt_belong.pdf).

### 29. What comes next?
*A real sequence from the topic. What is the next item?*
- **Play:** As `choice`, or as `mystery` with the terms as clues.
- **Score:** 1 point.
- **Why here:** It tests a rule, not a fact: the next pandemic in a list, the next ruler, the next generation of a robot, the next stage of a life cycle.
- **Writer gives:** `sequence`, `options`, `answer`, `rule`. **Risks:** several rules fit a short sequence; give four or more terms.
- **Engine:** reuse.
- **Sources:** [Wason 1960, the 2-4-6 task (OUP discovery lab)](https://learninglink.oup.com/access/content/arcapalooza/master-poc-discovery-lab-the-2-4-6-task-result-page) (sequences have many rules, which is the lesson).

### 30. Find the rule
*Examples come one at a time, marked "fits" or "does not fit". What is the rule?*
- **Play:** As `mystery`, but each clue is an example with a tick or a cross. Players write a rule when ready. After: the rule.
- **Score:** 2 points; the host judges equivalent rules.
- **Why here:** The first examples all fit a narrow rule, so players who only look for confirming cases go wrong, which is the lesson. **Topics:** "diseases that …", "monarchs who …", "robots that …".
- **Writer gives:** `examples: [{item, fits}]`, `answer`. **Risks:** a different rule that fits every example; the writer lists the near-miss rules and adds an example that breaks each.
- **Engine:** small, `mystery` with a tick or cross per clue.
- **Sources:** [Wason 1960 and later work (Springer)](https://link.springer.com/article/10.3758/BF03197071).

### 31. Units check
*Which of these figures cannot be right?*
- **Play:** As `choice`: four statements with numbers and units; one is impossible by units or by size.
- **Score:** 1 point.
- **Why here:** Dimensional reasoning catches errors without knowing the fact. **General:** strong for science topics; weaker for history.
- **Writer gives:** `options`, `answer`, `why`. **Risks:** the three true statements need sources.
- **Engine:** reuse `choice`.
- **Sources:** [Physics LibreTexts, dimensional analysis and estimation](https://phys.libretexts.org/Bookshelves/Classical_Mechanics/Classical_Mechanics_(Dourmashkin)/02%3A_Units_Dimensional_Analysis_Problem_Solving_and_Estimation/2.04%3A_Order_of_Magnitude_Estimates_-_Fermi_Problems).

### 32. The missing link
*Three items on screen. What connects them? (One clue at a time.)*
- **Play:** As `mystery`, with the items as clues.
- **Score:** points by clue (3 after one item, 2 after two, 1 after three).
- **Why here:** A light partner to the grouping wall. **Topics:** all.
- **Writer gives:** `clues`, `answer`. **Risks:** as `mystery`.
- **Engine:** small, `points_by_clue` on `mystery`.
- **Sources:** as §27.

---

## Class F: Sources and evidence

### 33. Spot the fabricated reference
*Four citations on one subject. Three are real; one was invented. Which one?*
- **Play:** As `bluff`, inverted: four full references (authors, title, journal, year). After: the fake, and how a reader could have caught it (no DOI, a journal that did not exist that year, a real author in the wrong field).
- **Score:** 1 point.
- **Why here:** It trains a skill people need now, and the quiz already makes every writer cite two sources. **Topics:** any field with a literature.
- **Writer gives:** `real: [3 references with DOI or URL]`, `fake`. **Risks:** the fake must not exist (search for it); the real ones must be exact. Do not invent a fake under a real living author's name without a note in the reveal that it is invented.
- **Engine:** small, `invert: true` on `bluff` ("one fake among real").
- **Sources:** [Walters & Wilder 2023, fabricated citations (Scientific Reports)](https://www.nature.com/articles/s41598-023-41032-5.pdf); [Bhattacharyya et al. 2023, fabricated medical references (Cureus)](https://pmc.ncbi.nlm.nih.gov/articles/PMC10277170/).

### 34. Real or generated abstract
*Two short abstracts or passages: which one is real?*
- **Play:** As `bluff` with one real and one generated text.
- **Score:** 1 point.
- **Why here:** Blinded experts missed about a third of generated abstracts in a published test, so the table can measure itself. **Topics:** medicine, history (generated diary entries), engineering papers.
- **Writer gives:** the real text with its source, and the generated one marked as such in the question file. **Risks:** the real text needs a licence to quote (short extracts only).
- **Engine:** reuse `bluff`.
- **Sources:** [Gao et al. 2023, npj Digital Medicine](https://www.nature.com/articles/s41746-023-00819-6.pdf).

### 35. Headline: true or false?
*A headline-style claim. Did it happen?*
- **Play:** As `mythfact` or `confidence`.
- **Score:** as the type.
- **Why here:** Discernment between true and false headlines tracks reflection, not politics, in published studies. **Topics:** all.
- **Writer gives:** claim, answer, sources. **Risks:** do not write a false claim that could circulate as real out of context; the reveal says "false" in plain text.
- **Engine:** reuse.
- **Sources:** [Pennycook & Rand 2019](https://moodle2.units.it/pluginfile.php/585423/mod_resource/content/0/Pennycook%20%20Rand%20%282019%29.pdf).

### 36. Who said it?
*A quotation and four candidates (people, eras or kinds of source).*
- **Play:** As `choice`. After: the source and date.
- **Score:** 1 point.
- **Why here:** Language and ideas date a text; the historian has an edge, the scientist reasons from content. **Topics:** physicians, rulers, engineers, naturalists.
- **Writer gives:** quote, options, answer, a primary source. **Risks:** many famous quotes are misattributed; use the primary text, not a quote site.
- **Engine:** reuse.
- **Sources:** [Wineburg et al., lateral reading (Stanford)](https://news.stanford.edu/stories/2017/10/fact-checkers-outperform-historians-evaluating-online-information).

### 37. Which source would you trust?
*Three sources make the same claim. Which is strongest, and why?*
- **Play:** As `choice`. Each source is described (a registry, a press release, a review of trials; a chronicle written 200 years later, a letter at the time).
- **Score:** 1 point.
- **Why here:** It brings source criticism (history) and the evidence hierarchy (medicine) into one format. **Topics:** all.
- **Writer gives:** source descriptions, answer, the reason. **Risks:** "strongest" must follow from a stated rule, not taste.
- **Engine:** reuse `choice`.
- **Sources:** [Catalogue of Bias](https://catalogofbias.org/about/); [Brodsky et al. 2021, lateral reading in a civics course](https://link.springer.com/article/10.1186/s41235-021-00291-4).

---

## Class G: Table mechanics (layers on any question)

### 38. Vote, talk, vote again
*Vote alone with fingers, talk for a minute, vote again.*
- **Play:** Step 1: individual vote (fingers, noted). Step 2: "Talk it over." Step 3: revote. After: the answer.
- **Score:** 1 point for the second vote; +1 for being right on the first vote too.
- **Why here:** Peer discussion turns a mixed table into a strength. Use it on the hardest question of the round. **General:** any `choice`.
- **Engine:** small, `steps: 3` on `choice`.
- **Sources:** [Mazur, Peer Instruction](https://mazur.harvard.edu/research-areas/peer-instruction.md); [Bauer et al. 2022, a critical look](https://link.springer.com/article/10.1007/s40753-022-00167-y).

### 39. Guess before you learn
*A question whose explanation is the lesson: ask it before the topic, so the guess makes the explanation stick.*
- **Play:** Put a hard `choice` or `number` question first in the round, before related questions.
- **Score:** as the type, or 0 (practice).
- **Why here:** Wrong guesses followed by feedback improve later recall. **General:** a round-order rule, not a type.
- **Engine:** none (a writing guideline: the round's `mix` order).
- **Sources:** [Kornell, Hays & Bjork 2009 (Scientific American summary)](https://www.scientificamerican.com/article/the-pluses-of-getting-it-wrong/).

### 40. Back the expert
*Before the reveal, each player names the player they think is most likely right.*
- **Play:** After answers are written, each player writes one name. After: 1 point for backing a right player.
- **Why here:** It rewards knowing the table, and it shows whether people judge each other's expertise well. **General:** any question.
- **Engine:** none.
- **Sources:** [Navajas et al. 2018](https://doi.org/10.1038/s41562-017-0273-4).

### 41. Wager points
*Before the reveal, bet 1, 2 or 3 points on your answer.*
- **Play:** Players write a wager next to the answer. Right: + wager; wrong: − wager.
- **Why here:** A light confidence layer for a whole round. **Caution:** a linear wager is not a proper scoring rule (the best plan is always 3 or 1), so use the Brier table (§8) where calibration is the point.
- **Engine:** none.
- **Sources:** [Credence Calibration Game, on improper rules](https://acritch.com/credence-game/).

### 42. Forecast the table
*How many of the table will get this right? Write a number from 0 to N.*
- **Play:** Each player writes their answer and their forecast of how many will be right. After: count.
- **Score:** +1 for an exact forecast.
- **Why here:** A second-order estimate that is fun on a mixed table, and it rewards knowing which questions favour whom.
- **Engine:** none.
- **Sources:** [Metaculus scoring FAQ](https://www.metaculus.com/help/scores-faq/) (forecasting a group, in a small form).

---

## Novel twists for timeline and map

### Timeline

- **T1. Year bands.** Players write a year on paper; there are no pins. The reveal shows the year and bands (for example ±10 = 3, ±50 = 2, ±200 = 1), set by the writer to fit the era. Engine: small, `bands` on a `timeline` with no `options` (the axis shows only the known events). Sealed: no pin sits near the answer.
- **T2. How long between?** Two events on the axis with no years on them; players write the gap in years, scored by factor (§1). Good for deep time in biology, where log bands are fair. Engine: small.
- **T3. Closer in time.** Three events A, B, C; is B closer to A or to C? Fingers 1 or 2; the reveal draws the three on one axis. It is cheap and very surprising (Cleopatra lived closer to the Moon landing than to the building of the Great Pyramid). Engine: reuse `choice`, or small (a three-event `timeline` reveal). Source: [WorldAtlas check](https://www.worldatlas.com/articles/so-cleopatra-lived-closer-in-time-to-the-first-lunar-landing-than-the-great-pyramids.html).
- **T4. Could they have met?** Two or three lifespans as bars with no dates; players write yes or no for each pair, or the number of years they overlapped. Fits history, medicine (a discoverer and a patient), science. Engine: new (`spans`).
- **T5. Place three.** Three events and three numbered pins: players write which event goes at which pin (3 points for all, 1 for each right). It combines `order` and `timeline`. Engine: small, `events_to_place` on `timeline`.
- **T6. Log axis for deep time.** The axis is in "years ago" on a log scale, so the origin of life, the dinosaurs and farming share one screen. It teaches log scales while it asks a timeline question. Engine: small, `scale: log` on `timeline`.
- **T7. Spot the anachronism.** Five items said to be in one year (a scene description, a set of objects, a list of facts); which one was not yet possible? Engine: reuse `choice`. Risk: the first date of an invention depends on its definition.
- **T8. Date range.** Write a range of years that you are 80% sure holds the event: the `range` calibration round, with years. Engine: reuse `range` with `unit: year`.
- **T9. What else was going on?** A pin on the axis marks an event; which of four other events happened within 10 years of it? Teaches synchronism across fields. Engine: reuse `choice` with a `timeline` figure.

### Map

- **M1. True size.** Two outlines drawn at the same latitude and the same scale (an equal-area drawing): how many times larger is one? Score by factor (§6). Greenland looks the size of Africa on a Mercator map; Africa is about 14 times larger. Variant: "Which is bigger?" with fingers. Engine: new map mode `compare` that draws two Natural Earth outlines centred and equal-area. Sources: [The True Size Of](https://thetruesize.com/); [Wolfram, area distortion](https://www.wolfram.com/language/11/geo-computation/area-distortion-by-a-projection.html).
- **M2. Grid square.** A plain map with a lettered and numbered grid and no pins; players write a square (C4). Score: 3 for the square, 2 for a square next to it (diagonals count), 1 for two away. It is distance scoring that works on paper. Engine: small, `grid: [8, 5]` on `map` with no pins and the answer as `{lat, lon}`. Source: distance-decay scoring as used in geolocation games and benchmarks ([Epoch AI GeoBench](https://epoch.ai/benchmarks/geobench)).
- **M3. North or south?** Two named places: which is farther north? Or: which of five pins lie north of a named city? Surprises are common (Rome and New York, London and Calgary). Engine: reuse `choice`, or small multi-pick on `map`.
- **M4. Spread order.** Four numbered pins; players write the order in which a disease, an empire, a technology or a species reached them. Engine: small, `order` answer on `map` (`answer: [3, 1, 4, 2]`).
- **M5. Cartogram.** A world drawn with each country sized by a hidden quantity; which quantity is it? Four options. Engine: reuse `choice` with an image (Worldmapper maps are CC licensed); a generated cartogram is too costly. Source: [Worldmapper FAQ](https://worldmapper.org/faq/).
- **M6. Silhouette.** One outline (a country, an island, a lake, a district) on a blank background, rotated or not; name it. Engine: small, an `outline` mode on `map` with one Natural Earth shape and no context.
- **M7. How far?** Two pins with no scale bar; write the distance in km, scored by factor. The great-circle distance is computed by the check from the pins. Engine: small.
- **M8. Odd pin out.** Four pins; three share a property (on one river, the same climate zone, sites of one event). Which is the odd one? Engine: reuse `map`.
- **M9. Then and now.** The same region with an old border drawn as a line; which pin was inside it in a given year? Engine: small, a `lines` overlay on `map` (GeoJSON from a public-domain source). Risk: historical borders are approximate; say so.

---

## Notes for the engine and the writers

- **One band-scoring helper** (factor bands for numbers, year bands for timelines, Chebyshev distance for grid squares) would serve §1, §4, §6, §23, T1, T2, M2 and M7. The reveal shows the bands as plain numbers, so nobody computes a log at the table.
- **One `chart` type** (line, bar, scatter, two-area) with hidden labels would serve §18–§23. Draw from data, not images, so the check can scan the labels for leaks and recompute r and ratios.
- **One `split` type** (chips across three options, Brier points table) would serve §8 and §12, and makes a probability round possible with any `choice` deck.
- **Computed answers.** Where the answer follows from the inputs (§6, §9, §21, §22, M7), let the check compute it, so an arithmetic slip by a writer cannot reach the table.
- **Bias items spoil.** A trick works once. Keep a list per quiz of the patterns used, and never reuse a classic textbook item.

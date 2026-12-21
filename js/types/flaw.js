import { h, pickState } from '../dom.js';

// Spot the flaw (research §16): a real claim, and one fixed menu of six flaws for the
// whole quiz, always in the same order, so players learn the words over several games.
export const FLAWS = [
  ['confounding', 'Confounding', 'A third thing causes both.'],
  ['reverse_cause', 'Reverse cause', 'The "effect" is really the cause.'],
  ['selection', 'Selection or survivorship', 'The cases we see are not typical of all cases.'],
  ['regression_to_mean', 'Regression to the mean', 'An extreme result drifts back to normal by itself.'],
  ['chance', 'Chance or small sample', 'Too few cases: it could be luck.'],
  ['base_rate', 'Base rate ignored', 'It forgets how common the thing is.'],
];
const KEYS = FLAWS.map(([k]) => k);
const index = (q) => KEYS.indexOf(q.answer);

export default {
  label: 'Spot the flaw',
  how: 'What is the main flaw? Hold up the number of fingers for it.',
  validate(q) {
    return KEYS.includes(q.answer) ? [] : [`answer must be one of: ${KEYS.join(', ')}`];
  },
  render(q, ctx) {
    return h('ol.options.flaws', FLAWS.map(([key, name, def], i) => {
      const st = pickState(ctx, i, key === q.answer);
      return h('li.option' + st.cls, st.attrs, h('span.letter', i + 1), h('span.flaw', h('strong', name), h('small', def)));
    }));
  },
  pick: (q) => ({ n: FLAWS.length, answer: index(q) }),
  answerText: (q) => `${index(q) + 1}. ${FLAWS[index(q)][1]}`,
  speech: (q) => [`Spot the flaw. ${q.prompt}`, ...FLAWS.map(([, name], i) => `${i + 1}: ${name}.`)].join(' '),
};

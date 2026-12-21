import { h } from '../dom.js';

// Confidence (calibration) questions, after the format of the BIT "are you well
// calibrated?" survey: a true-or-false statement, and each player writes True or False
// plus how sure they are, from 50% (a pure guess) to 100% (certain). The points come from
// a quadratic (Brier) scoring rule, so the best plan is to write exactly how sure you are.
export const LEVELS = [50, 60, 70, 80, 90, 100];

// Points for one answer: 20 × (0.25 − (1 − p)²) when right, 20 × (0.25 − p²) when wrong.
// 50% scores 0 either way; 100% scores +5 when right and −15 when wrong.
export function confidencePoints(level, right) {
  const p = level / 100;
  return Math.round(20 * (0.25 - (right ? (1 - p) ** 2 : p ** 2)));
}

const word = (a) => (a ? 'TRUE' : 'FALSE');

function pointsTable() {
  return h('table.calib',
    h('thead', h('tr', h('th', 'You were'), ...LEVELS.map((l) => h('th', `${l}%`)))),
    h('tbody',
      h('tr', h('td', 'Right'), ...LEVELS.map((l) => h('td', `${confidencePoints(l, true) > 0 ? '+' : ''}${confidencePoints(l, true)}`))),
      h('tr', h('td', 'Wrong'), ...LEVELS.map((l) => h('td', String(confidencePoints(l, false)))))));
}

export default {
  label: 'How sure are you?',
  how: 'Write True or False, and how sure you are: 50% (a guess), 60, 70, 80, 90 or 100% (certain).',
  validate(q) {
    return typeof q.answer === 'boolean' ? [] : ['answer must be true or false'];
  },
  render(q, ctx) {
    if (!ctx.revealed) return h('p.hint', 'Write True or False, and how sure you are: 50, 60, 70, 80, 90 or 100%.');
    return h('div',
      h('p.big.right', word(q.answer)),
      h('p.how', 'Score your answer from the table.'),
      pointsTable());
  },
  answerText: (q) => word(q.answer),
  speech: (q) => `True or false, and how sure are you? ${q.prompt}`,
  // Shown after the round's last question.
  roundEnd(round, n) {
    return h('div',
      h('p.how', 'Add up your points from the table. Then check your calibration:'),
      h('ol', { style: 'text-align: left; max-width: 46rem; margin: 0 auto 1.5rem' },
        h('li', `Average the confidence you wrote for the ${n} answers.`),
        h('li', `Work out the share you got right (for example 3 of ${n} is ${Math.round(300 / n)}%).`),
        h('li', 'Confidence higher than your share right: you were overconfident. Lower: underconfident. Close: well calibrated.')),
      pointsTable(),
      h('p.hint', 'In a 2018 survey of about 1,150 people, the average confidence was 72% and the share right was 60%. When people were 100% sure, they were wrong 15% of the time.'),
      h('p.hint', 'These points are separate from the pass mark.'));
  },
};

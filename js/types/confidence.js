import { h } from '../dom.js';
import { LEVELS, confidencePoints, chooser, pointsTable, pickLine, CELLS } from './sure.js';

// Confidence (calibration) questions in their own round: a true-or-false statement, and
// each player writes True or False plus how sure they are, from 50% (a pure guess) to 100%
// (certain). Legacy: new packs put the "how sure" part on myth-or-fact (mythfact.js);
// paused packs still use this type. The grid and the points live in sure.js.
export { LEVELS, confidencePoints };

const word = (a) => (a ? 'TRUE' : 'FALSE');
const WORDS = ['TRUE', 'FALSE']; // row 0 is TRUE, row 1 is FALSE

export default {
  label: 'How sure are you?',
  how: 'Write True or False, and how sure you are: 50% (a guess), 60, 70, 80, 90 or 100% (certain).',
  validate(q) {
    return typeof q.answer === 'boolean' ? [] : ['answer must be true or false'];
  },
  render(q, ctx) {
    if (!ctx.revealed) {
      return h('div.confask',
        ctx.onSelect ? chooser(ctx, WORDS) : h('div.tf', h('span', 'TRUE'), h('span.or', 'or'), h('span', 'FALSE')),
        h('p.how', ctx.onSelect
          ? 'Tap your answer and how sure you are, or write it, for example "FALSE 70". 50% is a pure guess; 100% risks the most.'
          : 'Write your answer and how sure you are, for example "FALSE 70". 50% is a pure guess; 100% risks the most.'),
        pointsTable());
    }
    return h('div.confask',
      h('p.big.right', word(q.answer)),
      pickLine(ctx.selected, WORDS, q.answer ? 0 : 1, 'points'),
      h('p.how', 'Find your row and your column.'),
      pointsTable(word(q.answer), word(!q.answer)));
  },
  // A pick is one of 12 cells; there is no single right cell, so the app shows no
  // Correct/Wrong line of its own and the reveal above gives the points.
  pick: () => ({ n: CELLS, answer: null }),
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

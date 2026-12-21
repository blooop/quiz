import { h } from '../dom.js';
import { chooser, pointsTable, pickLine, cell, confidencePoints, CELLS, CALIBRATION } from './sure.js';

// Myth or fact, with "how sure are you?": players write MYTH or FACT plus 50–100%.
// A right MYTH or FACT counts 1 toward the pass mark; the sure points (sure.js) are a bonus
// outside it.
const SIDES = ['myth', 'fact']; // row 0 of the grid is MYTH, row 1 is FACT
const WORDS = ['MYTH', 'FACT'];
const word = (side) => side.toUpperCase();
const other = (side) => (side === 'myth' ? 'fact' : 'myth');

// The score of tap pick i (0–11) on question q: pass is 1 for a right MYTH or FACT (it
// counts toward the pass mark), bonus is the sure points outside the pass mark.
export function mythfactScore(q, i) {
  const { row, level } = cell(i), side = SIDES[row], right = side === q.answer;
  return { side, level, right, pass: right ? 1 : 0, bonus: confidencePoints(level, right) };
}

export default {
  label: 'Myth or fact',
  how: 'Write MYTH or FACT and how sure you are: 50% (a guess) to 100% (certain). A right answer counts 1; how sure gives bonus points.',
  validate(q) {
    return SIDES.includes(q.answer) ? [] : ['answer must be "myth" or "fact"'];
  },
  render(q, ctx) {
    if (!ctx.revealed) {
      return h('div.confask',
        ctx.onSelect ? chooser(ctx, WORDS) : h('div.tf', h('span', 'MYTH'), h('span.or', 'or'), h('span', 'FACT')),
        h('p.how', ctx.onSelect
          ? 'Tap MYTH or FACT and how sure you are, or write it, for example "MYTH 70". 50% is a pure guess; 100% risks the most.'
          : 'Write MYTH or FACT and how sure you are, for example "MYTH 70". 50% is a pure guess; 100% risks the most.'),
        pointsTable());
    }
    return h('div.confask',
      h('p.big.right', word(q.answer)),
      pickLine(ctx.selected, WORDS, SIDES.indexOf(q.answer), 'bonus points'),
      h('p.how', 'A right MYTH or FACT counts 1 to the pass mark. Bonus points: find your row and your column.'),
      pointsTable(word(q.answer), word(other(q.answer))),
      h('p.hint', CALIBRATION));
  },
  // A pick is one of 12 cells (MYTH 50…100, FACT 50…100); there is no single right cell,
  // so the app shows no Correct/Wrong line of its own and the reveal gives the verdict.
  pick: () => ({ n: CELLS, answer: null }),
  answerText: (q) => word(q.answer),
  speech: (q) => `Myth or fact, and how sure are you? ${q.prompt}`,
};

import { h, pickState } from '../dom.js';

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

const pts = (l, right) => { const n = confidencePoints(l, right); return n > 0 ? `+${n}` : String(n).replace('-', '−'); };
// The points for every level. Before the reveal the rows say "If right" and "If wrong";
// after it they name the answer each player wrote ("You wrote TRUE"), so nobody has to
// work out which row is theirs.
function pointsTable(answer) {
  const known = typeof answer === 'boolean';
  return h('table.calib',
    h('thead', h('tr', h('th', 'How sure'), ...LEVELS.map((l) => h('th', `${l}%`)))),
    h('tbody',
      h('tr' + (known ? '.rightrow' : ''), h('td', known ? `You wrote ${word(answer)}` : 'If right'), ...LEVELS.map((l) => h('td', pts(l, true)))),
      h('tr' + (known ? '.wrongrow' : ''), h('td', known ? `You wrote ${word(!answer)}` : 'If wrong'), ...LEVELS.map((l) => h('td', pts(l, false))))));
}

// Tap to answer: 12 cells, TRUE 50…100 then FALSE 50…100, as one pick.
const cell = (i) => ({ says: i < LEVELS.length, level: LEVELS[i % LEVELS.length] });
function chooser(ctx) {
  const row = (says, off) => h('div.confrow',
    h('span.conflabel', word(says)),
    ...LEVELS.map((l, j) => {
      const st = pickState(ctx, off + j, false);
      return h('span.confcell' + st.cls, st.attrs, `${l}%`);
    }));
  return h('div.confpick', row(true, 0), row(false, LEVELS.length));
}

export default {
  label: 'How sure are you?',
  how: 'Write True or False, and how sure you are: 50% (a guess), 60, 70, 80, 90 or 100% (certain).',
  validate(q) {
    return typeof q.answer === 'boolean' ? [] : ['answer must be true or false'];
  },
  render(q, ctx) {
    if (!ctx.revealed) {
      return h('div.confask',
        ctx.onSelect ? chooser(ctx) : h('div.tf', h('span', 'TRUE'), h('span.or', 'or'), h('span', 'FALSE')),
        h('p.how', ctx.onSelect
          ? 'Tap your answer and how sure you are, or write it, for example "FALSE 70". 50% is a pure guess; 100% risks the most.'
          : 'Write your answer and how sure you are, for example "FALSE 70". 50% is a pure guess; 100% risks the most.'),
        pointsTable());
    }
    const sel = ctx.selected;
    let mine = null;
    if (sel != null) {
      const { says, level } = cell(sel), right = says === q.answer, n = confidencePoints(level, right);
      mine = h('p.verdict' + (right ? '.right' : '.wrong'),
        `You picked ${word(says)} ${level}%: ${right ? 'right' : 'wrong'}, ${n > 0 ? '+' : ''}${String(n).replace('-', '−')} points.`);
    }
    return h('div.confask',
      h('p.big.right', word(q.answer)),
      mine,
      h('p.how', 'Find your row and your column.'),
      pointsTable(q.answer));
  },
  // A pick is one of 12 cells; there is no single right cell, so the app shows no
  // Correct/Wrong line of its own and the reveal above gives the points.
  pick: () => ({ n: 2 * LEVELS.length, answer: null }),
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

import { h } from '../dom.js';

// Fermi estimate: a quantity nobody knows but anyone can reason out. Players write one
// number; it scores by how many times off it is, not by how many units. Optional hints
// each give a fact to reason with, one at a time, like mystery clues (no penalty for using them).

// Round to 2 significant figures, so the bands read as plain numbers.
const sig2 = (x) => Number(x.toPrecision(2));

// A number in words a room can read: 1.5 million, 6 billion, 20,000, 0.25.
export function plainNumber(n) {
  const words = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];
  for (const [v, w] of words) if (Math.abs(n) >= v) return `${Number((n / v).toPrecision(3)).toLocaleString('en-GB')} ${w}`;
  return n.toLocaleString('en-GB', { maximumSignificantDigits: 3 });
}

// The scoring bands, as the screen shows them: within ×2 = 3 points, ×10 = 2, ×100 = 1.
// The edges are rounded to 2 significant figures, and the rounded edges are the rule.
export function fermiBands(answer) {
  return [[3, 2], [2, 10], [1, 100]].map(([points, f]) => ({ points, lo: sig2(answer / f), hi: sig2(answer * f) }));
}

// Points for a guess: the first band that holds it (edges included), else 0.
export function fermiPoints(guess, answer) {
  const g = Number(guess);
  if (!(g > 0)) return 0;
  return fermiBands(answer).find((b) => g >= b.lo && g <= b.hi)?.points ?? 0;
}

const hints = (q) => q.steps ?? [];
const withUnit = (n, q) => (q.unit ? `${plainNumber(n)} ${q.unit}` : plainNumber(n));

export function bandTable(q) {
  return h('table.calib.bands',
    h('thead', h('tr', h('th', 'Points'), h('th', q.unit ? `Your guess (${q.unit})` : 'Your guess'))),
    h('tbody', fermiBands(q.answer).map((b) =>
      h('tr' + (b.points === 3 ? '.best' : ''), h('td', String(b.points)), h('td', `${plainNumber(b.lo)} to ${plainNumber(b.hi)}`))),
      h('tr', h('td', '0'), h('td', 'anything else'))));
}

// The bonus line shared with `number`: the table median (research §2).
export const medianLine = (fermi) => h('p.hint.bonus', fermi
  ? 'Bonus point: read out all guesses; everyone closer than the middle guess (fewer times off) scores 1.'
  : 'Bonus point: read out all guesses; everyone closer than the middle guess scores 1.');

export default {
  label: 'Estimate',
  how: 'Write one number. It scores by how many times off you are: within 2 times scores 3 points. Hints are optional.',
  stepLabel: 'Next hint',
  validate(q) {
    const e = [];
    if (!(typeof q.answer === 'number' && q.answer > 0)) e.push('answer must be a number above 0');
    if (q.steps != null && !(Array.isArray(q.steps) && q.steps.length >= 2 && q.steps.length <= 4 && q.steps.every((s) => typeof s === 'string' && s)))
      e.push('steps (hints) must be a list of 2 to 4 facts');
    else if (q.steps?.some((s) => s.includes('?'))) e.push('a hint must state a fact that helps the estimate, not ask another question');
    return e;
  },
  steps: (q) => 1 + hints(q).length,
  shortNumbers: true,
  hidden: (q) => [q.answer],
  shown: (q) => hints(q),
  render(q, ctx) {
    if (ctx.revealed) {
      return h('div',
        h('p.big.right', withUnit(q.answer, q)),
        bandTable(q),
        h('p.hint', 'Right for the pass mark: 3 points. The other points are bonus.'),
        medianLine(true));
    }
    const shown = hints(q).slice(0, ctx.step - 1);
    return h('div',
      shown.length ? h('ol.clues', shown.map((c, i) => h('li' + (i === shown.length - 1 ? '.new' : ''), c))) : null,
      h('p.hint', hints(q).length && ctx.step <= hints(q).length
        ? `Write one number${q.unit ? ` (${q.unit})` : ''}. Hints are optional: ${hints(q).length - ctx.step + 1} more if you want them.`
        : `Write one number${q.unit ? ` (${q.unit})` : ''}. Within 2 times of the answer scores 3 points.`));
  },
  answerText: (q) => `${withUnit(q.answer, q)} (3 points: ${plainNumber(fermiBands(q.answer)[0].lo)} to ${plainNumber(fermiBands(q.answer)[0].hi)})`,
  speech: (q, ctx) => (ctx.step === 1
    ? `${q.prompt} Write one number.`
    : `Hint ${ctx.step - 1}: ${hints(q)[ctx.step - 2]}`),
};

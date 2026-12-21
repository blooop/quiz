import { h } from '../dom.js';
import { medianLine } from './fermi.js';

const fmt = (n) => Number(n).toLocaleString('en-GB');
const withUnit = (n, q) => (q.unit ? `${fmt(n)} ${q.unit}` : fmt(n));

export default {
  label: 'Closest number wins',
  how: 'Write your number on your paper. The closest player gets the point.',
  validate(q) {
    const e = [];
    if (typeof q.answer !== 'number') e.push('answer must be a number');
    if (q.range && !(Array.isArray(q.range) && q.range.length === 2 && q.range[0] <= q.answer && q.answer <= q.range[1]))
      e.push('range must be [low, high] around the answer');
    return e;
  },
  render(q, ctx) {
    if (!ctx.revealed) return h('p.hint', 'Write your number down. Closest wins.');
    return h('div',
      h('p.big.right', withUnit(q.answer, q)),
      q.range ? h('p.hint', `Sources give ${withUnit(q.range[0], q)} to ${withUnit(q.range[1], q)}. Closest to that range wins.`) : null,
      medianLine(false));
  },
  hidden: (q) => [q.answer],
  answerText: (q) => withUnit(q.answer, q) + (q.range ? ` (range ${fmt(q.range[0])}–${fmt(q.range[1])})` : ''),
  speech: (q) => `${q.prompt} Write your number down.`,
};

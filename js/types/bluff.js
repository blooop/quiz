import { h, pickState } from '../dom.js';
import { shuffled } from '../rng.js';

const all = (q, ctx) => shuffled([q.answer, ...q.bluffs], `${ctx.seed}|${q.id}`);

export default {
  label: 'Real or bluff',
  how: 'Only one of these is real. Hold up the number of fingers for the one you think is real.',
  validate(q) {
    const e = [];
    if (typeof q.answer !== 'string' || !q.answer) e.push('answer must be the real description');
    if (!Array.isArray(q.bluffs) || q.bluffs.length < 1) e.push('needs 1 or more bluffs');
    return e;
  },
  render(q, ctx) {
    return h('ol.options.long', all(q, ctx).map((t, i) => {
      const st = pickState(ctx, i, t === q.answer);
      return h('li.option' + st.cls, st.attrs,
        h('span.letter', i + 1), h('span', t), ctx.revealed && t !== q.answer ? h('span.tag', 'bluff') : null);
    }));
  },
  pick: (q, ctx) => ({ n: q.bluffs.length + 1, answer: all(q, ctx).indexOf(q.answer) }),
  answerText: (q, ctx) => `${all(q, ctx).indexOf(q.answer) + 1}. ${q.answer}`,
  speech: (q, ctx) => [q.prompt, ...all(q, ctx).map((t, i) => `${i + 1}: ${t}.`)].join(' '),
};

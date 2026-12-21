import { h, pickState } from '../dom.js';
import { shuffled } from '../rng.js';

const order = (q, ctx) => shuffled(q.options, `${ctx.seed}|${q.id}`);

export default {
  label: 'Multiple choice',
  how: 'On the count of three, hold up the number of fingers for your answer.',
  validate(q) {
    const e = [];
    if (!Array.isArray(q.options) || q.options.length < 2) e.push('needs 2 or more options');
    else if (!q.options.includes(q.answer)) e.push('answer must be one of the options');
    return e;
  },
  render(q, ctx) {
    return h('ol.options', order(q, ctx).map((opt, i) => {
      const st = pickState(ctx, i, opt === q.answer);
      return h('li.option' + st.cls, st.attrs, h('span.letter', i + 1), h('span', opt));
    }));
  },
  // Tap-to-select: how many options, and which (in screen order) is right.
  pick: (q, ctx) => ({ n: q.options.length, answer: order(q, ctx).indexOf(q.answer) }),
  hidden: (q) => [q.answer],
  answerText(q, ctx) {
    return `${order(q, ctx).indexOf(q.answer) + 1}. ${q.answer}`;
  },
  speech(q, ctx) {
    return [q.prompt, ...order(q, ctx).map((o, i) => `${i + 1}: ${o}.`)].join(' ');
  },
};

import { h, LETTERS } from '../dom.js';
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
    return h('ol.options', order(q, ctx).map((opt, i) =>
      h('li.option' + (ctx.revealed && opt === q.answer ? '.right' : '') + (ctx.revealed && opt !== q.answer ? '.dim' : ''),
        h('span.letter', i + 1), h('span', opt))));
  },
  hidden: (q) => [q.answer],
  answerText(q, ctx) {
    return `${order(q, ctx).indexOf(q.answer) + 1}. ${q.answer}`;
  },
  speech(q, ctx) {
    return [q.prompt, ...order(q, ctx).map((o, i) => `${i + 1}: ${o}.`)].join(' ');
  },
};

import { h } from '../dom.js';

export default {
  label: 'Mystery disease',
  how: 'The clues come one at a time, as slowly as you like. Write a guess when you are ready; you can change it until the answer shows.',
  validate(q) {
    const e = [];
    if (!Array.isArray(q.clues) || q.clues.length < 2) e.push('needs 2 or more clues, hardest first');
    if (typeof q.answer !== 'string' || !q.answer) e.push('answer must be text');
    return e;
  },
  steps: (q) => q.clues.length,
  hidden: (q) => [q.answer],
  shown: (q) => q.clues ?? [],
  render(q, ctx) {
    const n = ctx.revealed ? q.clues.length : ctx.step;
    return h('div',
      h('ol.clues', q.clues.slice(0, n).map((c, i) => h('li' + (i === n - 1 && !ctx.revealed ? '.new' : ''), c))),
      ctx.revealed ? h('p.big.right', q.answer) : h('p.hint', n < q.clues.length
        ? `Clue ${n} of ${q.clues.length}. Write a guess when you are ready. You can change it until the answer shows.`
        : `That was the last clue. Write your final answer.`));
  },
  answerText: (q) => q.answer,
  speech: (q, ctx) => (ctx.step === 1 ? `${q.prompt} Clue 1: ${q.clues[0]}` : `Clue ${ctx.step}: ${q.clues[ctx.step - 1]}`),
};

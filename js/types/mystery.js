import { h } from '../dom.js';

// Falling points: at clue n of N, a right answer scores N − n + 1. Any player may say
// "stop"; the host reveals, and right answers score the points of the clue on screen.
// The step at the reveal is saved with the game, so a refresh keeps it.
export const mysteryPoints = (step, steps) => Math.max(1, steps - step + 1);

export default {
  label: 'Mystery',
  how: 'The clues come one at a time; the fewer you need, the more a right answer scores. Write a guess. Anyone may say "stop": then the host reveals and everyone shows their answer.',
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
    const N = q.clues.length;
    const pts = mysteryPoints(ctx.step, N);
    const n = ctx.revealed ? N : ctx.step;
    return h('div',
      h('ol.clues', q.clues.slice(0, n).map((c, i) => h('li' + (i === n - 1 && !ctx.revealed ? '.new' : '') + (ctx.revealed && i >= ctx.step ? '.after' : ''), c))),
      ctx.revealed
        ? h('div',
          h('p.big.right', q.answer),
          h('p.stake', `Stopped at clue ${ctx.step} of ${N}: a right answer scores ${pts} point${pts === 1 ? '' : 's'}.`),
          pts > 1 ? h('p.hint', '1 counts to the pass mark; the rest is bonus.') : null)
        : h('div',
          h('p.stake', `Clue ${n} of ${N} · a right answer now scores ${pts}`),
          h('p.hint', n < N
            ? 'Write a guess. Anyone may say "stop" to see the answer now.'
            : 'That was the last clue. Write your final answer.')));
  },
  answerText: (q) => q.answer,
  speech: (q, ctx) => (ctx.step === 1 ? `${q.prompt} Clue 1: ${q.clues[0]}` : `Clue ${ctx.step}: ${q.clues[ctx.step - 1]}`),
};

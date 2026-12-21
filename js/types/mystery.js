import { h, pickState } from '../dom.js';
import { shuffled } from '../rng.js';
import { isPictureMystery, validatePicture, pictureStepCount, pictureFigure, pictureStepLabel, pictureLabel, revealMode } from './picture.js';

// Falling points: at clue n of N, a right answer scores N − n + 1. Any player may say
// "stop"; the host reveals, and right answers score the points of the clue on screen.
// The step at the reveal is saved with the game, so a refresh keeps it.
// Variant "picture" (picture.js): an `image` that starts zoomed in, blurred or pixelated in
// place of the clues; each step makes it easier, the last shows the whole picture.
// Either form may give `options` (numbered, tap to pick) in place of a written answer.
export const mysteryPoints = (step, steps) => Math.max(1, steps - step + 1);

const isPic = isPictureMystery;
const N = (q) => (isPic(q) ? pictureStepCount(q) : q.clues.length);
const order = (q, ctx) => shuffled(q.options, `${ctx.seed}|${q.id}`);
const unit = (q) => (isPic(q) ? 'Step' : 'Clue');

function optionList(q, ctx) {
  return h('ol.options', order(q, ctx).map((opt, i) => {
    const st = pickState(ctx, i, opt === q.answer);
    return h('li.option' + st.cls, st.attrs, h('span.letter', i + 1), h('span', opt));
  }));
}

export default {
  label: (q) => (isPic(q) ? pictureLabel(q) : 'Mystery'),
  how: (q) => {
    const answer = q?.options ? 'Pick a number and hold it up when the host reveals' : 'Write a guess';
    return isPic(q)
      ? `The picture gets easier one step at a time; the fewer steps you need, the more a right answer scores. ${answer}. Anyone may say "stop": then the host reveals and everyone shows their answer.`
      : `The clues come one at a time; the fewer you need, the more a right answer scores. ${answer}. Anyone may say "stop": then the host reveals and everyone shows their answer.`;
  },
  stepLabel: (q) => (isPic(q) ? pictureStepLabel(q) : 'Next clue'),
  ownsImage: (q) => isPic(q),
  validate(q) {
    const e = [];
    if (isPic(q)) validatePicture(q, e);
    else if (!Array.isArray(q.clues) || q.clues.length < 2) e.push('needs 2 or more clues, hardest first (or a picture: image with zoom_steps, or reveal: blur or pixelate)');
    if (typeof q.answer !== 'string' || !q.answer) e.push('answer must be text');
    if (q.options != null && !(Array.isArray(q.options) && q.options.length >= 2 && q.options.includes(q.answer))) e.push('options must be 2 or more, and the answer one of them');
    return e;
  },
  steps: (q) => N(q),
  hidden: (q) => [q.answer],
  shown: (q) => q.clues ?? [],
  render(q, ctx) {
    const n = N(q);
    const pts = mysteryPoints(ctx.step, n);
    const at = ctx.revealed ? n : ctx.step;
    const lead = isPic(q)
      ? pictureFigure(q, ctx)
      : h('ol.clues', q.clues.slice(0, at).map((c, i) => h('li' + (i === at - 1 && !ctx.revealed ? '.new' : '') + (ctx.revealed && i >= ctx.step ? '.after' : ''), c)));
    const last = isPic(q) ? 'That is the whole picture.' : 'That was the last clue.';
    return h('div',
      lead,
      q.options ? optionList(q, ctx) : null,
      ctx.revealed
        ? h('div',
          q.options ? null : h('p.big.right', q.answer),
          h('p.stake', `Stopped at ${unit(q).toLowerCase()} ${ctx.step} of ${n}: a right answer scores ${pts} point${pts === 1 ? '' : 's'}.`),
          pts > 1 ? h('p.hint', '1 counts to the pass mark; the rest is bonus.') : null)
        : h('div',
          h('p.stake', `${unit(q)} ${at} of ${n} · a right answer now scores ${pts}`),
          h('p.hint', at < n
            ? `${q.options ? 'Pick' : 'Write'} a guess. Anyone may say "stop" to see the answer now.`
            : `${last} ${q.options ? 'Pick' : 'Write'} your final answer.`)));
  },
  pick: (q, ctx) => (q.options ? { n: q.options.length, answer: order(q, ctx).indexOf(q.answer) } : null),
  answerText: (q, ctx) => {
    const a = q.options ? `${order(q, ctx).indexOf(q.answer) + 1}. ${q.answer}` : q.answer;
    return isPic(q) ? `${a} (${revealMode(q)} picture, ${N(q)} steps)` : a;
  },
  speech: (q, ctx) => {
    const opts = q.options && ctx.step === 1 ? ' ' + order(q, ctx).map((o, i) => `${i + 1}: ${o}.`).join(' ') : '';
    if (isPic(q)) return ctx.step === 1 ? `${q.prompt} Look at the picture.${opts}` : `Step ${ctx.step} of ${N(q)}.`;
    return (ctx.step === 1 ? `${q.prompt}${opts} Clue 1: ${q.clues[0]}` : `Clue ${ctx.step}: ${q.clues[ctx.step - 1]}`);
  },
};

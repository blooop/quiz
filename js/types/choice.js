import { h, pickState } from '../dom.js';
import { shuffled } from '../rng.js';

// Multiple choice. Variant "picture options": `image_options`, four pictures
// ({src, alt, credit, caption?}) in a numbered 2 × 2 grid; `answer` is the src of the right
// one. A caption shows under each picture only after the reveal.
const isPics = (q) => q?.image_options != null;
const order = (q, ctx) => shuffled(isPics(q) ? q.image_options : q.options, `${ctx.seed}|${q.id}`);
const rightOf = (q, ctx) => order(q, ctx).findIndex((o) => (isPics(q) ? o.src : o) === q.answer);
const picName = (o) => o.caption ?? o.alt;

function picGrid(q, ctx) {
  return h('ol.options.picopts', order(q, ctx).map((o, i) => {
    const st = pickState(ctx, i, o.src === q.answer);
    return h('li.option.picopt' + st.cls, st.attrs,
      h('span.letter', i + 1),
      h('img', { src: (ctx.base ?? '') + o.src, alt: o.alt, draggable: 'false' }),
      ctx.revealed ? h('span.piccap', o.caption ?? '', h('small', o.credit)) : null);
  }));
}

export default {
  label: (q) => (isPics(q) ? 'Pick the picture' : 'Multiple choice'),
  how: (q) => (isPics(q)
    ? 'On the count of three, hold up the number of fingers for the picture.'
    : 'On the count of three, hold up the number of fingers for your answer.'),
  validate(q) {
    const e = [];
    if (isPics(q)) {
      if (q.options != null) e.push('picture options replace options: give image_options, not both');
      if (q.image != null) e.push('picture options have no separate image');
      if (!Array.isArray(q.image_options) || q.image_options.length !== 4) e.push('image_options must be 4 pictures: [{src, alt, credit, caption}]');
      else {
        if (new Set(q.image_options.map((o) => o?.src)).size !== 4) e.push('image_options need 4 different pictures');
        if (!q.image_options.some((o) => o?.src === q.answer)) e.push('answer must be the src of one of the image_options');
      }
    } else if (!Array.isArray(q.options) || q.options.length < 2) e.push('needs 2 or more options');
    else if (!q.options.includes(q.answer)) e.push('answer must be one of the options');
    return e;
  },
  render(q, ctx) {
    if (isPics(q)) return picGrid(q, ctx);
    return h('ol.options', order(q, ctx).map((opt, i) => {
      const st = pickState(ctx, i, opt === q.answer);
      return h('li.option' + st.cls, st.attrs, h('span.letter', i + 1), h('span', opt));
    }));
  },
  // Tap-to-select: how many options, and which (in screen order) is right.
  pick: (q, ctx) => ({ n: (q.image_options ?? q.options).length, answer: rightOf(q, ctx) }),
  // Picture options: the right caption usually repeats the prompt, so it is not a secret;
  // the writer keeps each alt text free of any word that tells the right picture apart.
  hidden: (q) => (isPics(q) ? [] : [q.answer]),
  answerText(q, ctx) {
    const i = rightOf(q, ctx);
    return isPics(q) ? `Picture ${i + 1}: ${picName(order(q, ctx)[i])}` : `${i + 1}. ${q.answer}`;
  },
  speech(q, ctx) {
    if (isPics(q)) return `${q.prompt} Look at pictures 1 to 4.`;
    return [q.prompt, ...order(q, ctx).map((o, i) => `${i + 1}: ${o}.`)].join(' ');
  },
};

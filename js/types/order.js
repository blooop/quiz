import { h, LETTERS } from '../dom.js';
import { shuffled } from '../rng.js';

// Put them in order. Variant "picture order": each item is a picture
// ({src, alt, credit, caption?}); the caption (a name, never a date) shows under it.
// `labels` (dates, values) show only on the reveal, which lays the pictures out in order.
const isPics = (q) => Array.isArray(q?.items) && q.items.some((it) => it && typeof it === 'object');
const shown = (q, ctx) => shuffled(q.items, `${ctx.seed}|${q.id}`);
const sequence = (q, ctx) => {
  const s = shown(q, ctx);
  return q.items.map((it) => LETTERS[s.indexOf(it)]).join(' → ');
};
const name = (it) => (typeof it === 'object' ? it.caption ?? it.alt : it);

function card(it, letter, ctx, label) {
  return h('li.option.piccard' + (ctx.revealed ? '.right' : ''),
    h('span.letter', letter),
    h('img', { src: (ctx.base ?? '') + it.src, alt: it.alt, draggable: 'false' }),
    it.caption ? h('span.piccap', it.caption) : null,
    label ? h('span.tag', label) : null);
}

export default {
  label: (q) => (isPics(q) ? 'Put the pictures in order' : 'Put them in order'),
  how: 'Write the letters in order on your paper, for example C A D B. Only the whole order scores.',
  validate(q) {
    const e = [];
    if (!Array.isArray(q.items) || q.items.length < 3) e.push('needs 3 or more items, in the correct order');
    else if (isPics(q)) {
      if (q.items.length > 6) e.push('picture order takes 3 to 6 pictures');
      if (!q.items.every((it) => it && typeof it === 'object')) e.push('picture order: every item must be a picture {src, alt, credit}');
      else if (new Set(q.items.map((it) => it.src)).size !== q.items.length) e.push('items must be different pictures');
    } else if (new Set(q.items).size !== q.items.length) e.push('items must be different');
    if (q.labels && q.labels.length !== q.items?.length) e.push('labels must match the items one for one');
    return e;
  },
  render(q, ctx) {
    if (isPics(q)) {
      if (ctx.revealed) {
        return h('div',
          h('p.sequence', sequence(q, ctx)),
          h('ol.options.picorder.ordered', q.items.map((it, i) => card(it, LETTERS[shown(q, ctx).indexOf(it)], ctx, q.labels?.[i]))),
          h('p.credit', 'Pictures: ', [...new Set(q.items.map((it) => it.credit))].join(' · ')));
      }
      return h('ol.options.picorder', shown(q, ctx).map((it, i) => card(it, LETTERS[i], ctx)));
    }
    if (ctx.revealed) {
      return h('div',
        h('p.sequence', sequence(q, ctx)),
        h('ol.options.ordered', q.items.map((it, i) =>
          h('li.option.right', h('span.letter', LETTERS[shown(q, ctx).indexOf(it)]), h('span', it),
            q.labels?.[i] ? h('span.tag', q.labels[i]) : null))));
    }
    return h('ol.options', shown(q, ctx).map((it, i) => h('li.option', h('span.letter', LETTERS[i]), h('span', it))));
  },
  hidden: (q) => q.labels ?? [],
  // Picture alt texts and file names are scanned by the leak check itself (validate.js).
  shown: (q) => (q.items ?? []).map((it) => (it && typeof it === 'object' ? it.caption : it)).filter((t) => t != null),
  answerText: (q, ctx) => `${sequence(q, ctx)} (${q.items.map((it, i) => name(it) + (isPics(q) && q.labels?.[i] ? `, ${q.labels[i]}` : '')).join(' → ')})`,
  speech: (q, ctx) => (isPics(q)
    ? `${q.prompt} Look at pictures ${LETTERS.slice(0, q.items.length).split('').join(', ')}. Write the letters in order.`
    : [q.prompt, ...shown(q, ctx).map((it, i) => `${LETTERS[i]}: ${it}.`)].join(' ')),
};

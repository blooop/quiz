import { h, LETTERS } from '../dom.js';
import { shuffled } from '../rng.js';

const shown = (q, ctx) => shuffled(q.items, `${ctx.seed}|${q.id}`);
const sequence = (q, ctx) => {
  const s = shown(q, ctx);
  return q.items.map((it) => LETTERS[s.indexOf(it)]).join(' → ');
};

export default {
  label: 'Put them in order',
  validate(q) {
    const e = [];
    if (!Array.isArray(q.items) || q.items.length < 3) e.push('needs 3 or more items, in the correct order');
    if (q.items && new Set(q.items).size !== q.items.length) e.push('items must be different');
    // The reveal labels (often dates) must not appear in the items, or the order gives itself away.
    (q.labels ?? []).forEach((label, i) => {
      if (label && q.items?.some((it) => String(it).includes(String(label))))
        e.push(`label "${label}" appears in an item, so the item gives the order away`);
    });
    if (q.labels && q.labels.length !== q.items?.length) e.push('labels must match the items one for one');
    return e;
  },
  render(q, ctx) {
    if (ctx.revealed) {
      return h('div',
        h('p.sequence', sequence(q, ctx)),
        h('ol.options.ordered', q.items.map((it, i) =>
          h('li.option.right', h('span.letter', LETTERS[shown(q, ctx).indexOf(it)]), h('span', it),
            q.labels?.[i] ? h('span.tag', q.labels[i]) : null))));
    }
    return h('ol.options', shown(q, ctx).map((it, i) => h('li.option', h('span.letter', LETTERS[i]), h('span', it))));
  },
  answerText: (q, ctx) => `${sequence(q, ctx)} (${q.items.join(' → ')})`,
  speech: (q, ctx) => [q.prompt, ...shown(q, ctx).map((it, i) => `${LETTERS[i]}: ${it}.`)].join(' '),
};

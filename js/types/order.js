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

// Tap to answer: the host taps the items in order. ctx.seq lists the shown positions in the
// order tapped; each tapped item shows its place in a badge. Tapping a numbered item clears it
// and every number after it (app.js: tapSeq). The reveal puts the host's place beside each
// item of the right order: green when it is in the right place, red when not.
function tapAttrs(ctx, k) {
  if (ctx.revealed || !ctx.onSeq) return { cls: '', attrs: {}, badge: null };
  const at = (ctx.seq ?? []).indexOf(k);
  const go = () => ctx.onSeq(k);
  return {
    cls: '.pick' + (at >= 0 ? '.selected' : ''),
    attrs: { role: 'button', tabindex: 0, 'aria-label': at >= 0 ? `Place ${at + 1}` : 'Not placed', onclick: go,
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); go(); } } },
    badge: at >= 0 ? h('span.badge', String(at + 1)) : null,
  };
}
// On the reveal: the item at true place i, which showed at position k.
function placeBadge(ctx, k, i) {
  const at = (ctx.seq ?? []).indexOf(k);
  if (!ctx.revealed || !ctx.seq?.length) return null;
  return at < 0 ? null : h('span.badge' + (at === i ? '.ok' : '.bad'), { title: at === i ? 'Right place' : 'Wrong place' }, String(at + 1));
}
function orderVerdict(q, ctx) {
  if (!ctx.revealed || !ctx.seq?.length) return null;
  const s = shown(q, ctx);
  const ok = q.items.filter((it, i) => ctx.seq[i] === s.indexOf(it)).length;
  return h('p.verdict' + (ok === q.items.length ? '.right' : '.wrong'),
    ok === q.items.length ? 'Your order is right.' : `Your order: ${ok} of ${q.items.length} in the right place.`);
}

function card(it, letter, ctx, label, k, i) {
  const t = tapAttrs(ctx, k);
  return h('li.option.piccard' + (ctx.revealed ? '.right' : '') + t.cls, t.attrs,
    t.badge ?? placeBadge(ctx, k, i),
    h('span.letter', letter),
    h('img', { src: (ctx.base ?? '') + it.src, alt: it.alt, draggable: 'false' }),
    it.caption ? h('span.piccap', it.caption) : null,
    label ? h('span.tag', label) : null);
}

export default {
  label: (q) => (isPics(q) ? 'Put the pictures in order' : 'Put them in order'),
  how: 'Write the letters in order on your paper, from first to last. Only the whole order scores.',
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
          h('ol.options.picorder.ordered', q.items.map((it, i) => card(it, LETTERS[shown(q, ctx).indexOf(it)], ctx, q.labels?.[i], shown(q, ctx).indexOf(it), i))),
          orderVerdict(q, ctx));
      }
      return h('ol.options.picorder', shown(q, ctx).map((it, i) => card(it, LETTERS[i], ctx, null, i)));
    }
    if (ctx.revealed) {
      return h('div',
        h('p.sequence', sequence(q, ctx)),
        h('ol.options.ordered', q.items.map((it, i) =>
          h('li.option.right', h('span.letter', LETTERS[shown(q, ctx).indexOf(it)]), h('span', it),
            q.labels?.[i] ? h('span.tag', q.labels[i]) : null, placeBadge(ctx, shown(q, ctx).indexOf(it), i)))),
        orderVerdict(q, ctx));
    }
    return h('ol.options', shown(q, ctx).map((it, i) => {
      const t = tapAttrs(ctx, i);
      return h('li.option' + t.cls, t.attrs, h('span.letter', LETTERS[i]), h('span', it), t.badge);
    }));
  },
  // Tap to answer: the items in the order tapped (app.js: game.pos.seq).
  sequence: (q) => ({ n: q.items.length }),
  credits: (q) => (isPics(q) ? `Pictures: ${[...new Set(q.items.map((it) => it.credit))].join(' · ')}` : null),
  hidden: (q) => q.labels ?? [],
  // Picture alt texts and file names are scanned by the leak check itself (validate.js).
  shown: (q) => (q.items ?? []).map((it) => (it && typeof it === 'object' ? it.caption : it)).filter((t) => t != null),
  answerText: (q, ctx) => `${sequence(q, ctx)} (${q.items.map((it, i) => name(it) + (isPics(q) && q.labels?.[i] ? `, ${q.labels[i]}` : '')).join(' → ')})`,
  speech: (q, ctx) => (isPics(q)
    ? `${q.prompt} Look at pictures ${LETTERS.slice(0, q.items.length).split('').join(', ')}. Write the letters in order.`
    : [q.prompt, ...shown(q, ctx).map((it, i) => `${LETTERS[i]}: ${it}.`)].join(' ')),
};

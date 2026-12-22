import { h, pickState, pinRow, LETTERS } from '../dom.js';
import { reducedMotion } from '../anim.js';

// Spot the difference that matters. Two pictures of one subject (two maps of a place in
// different years, two versions of a diagram, two specimens) side by side, or in one place
// that fades A to B and back (`mode: flicker`). Numbered markers sit at the same spots on
// both; players pick the marker that shows the difference that matters. With
// `find: error` there is one picture, and players pick the marker on the mistake.
//   images: [{src, alt, credit, label?}, ...]   two (one with find: error); label shows before the reveal
//   markers: [{x, y, note?}, ...]                3–6, as fractions of the picture; note shows on the reveal
//   answer: the right marker's number (1 = the first marker)
const isError = (q) => q?.find === 'error';
const isFlicker = (q) => q?.mode === 'flicker';
const right = (q) => q.answer - 1;
const aspects = new Map();

function markers(q, ctx) {
  return q.markers.map((m, i) => {
    const st = pickState(ctx, i, i === right(q));
    return h('span.marker' + (m.y < 0.15 ? '.low' : '') + st.cls, { ...st.attrs, style: `left:${m.x * 100}%;top:${m.y * 100}%`, 'aria-label': `Marker ${i + 1}` }, h('b', String(i + 1)));
  });
}

// A picture box at the picture's own aspect ratio, with the markers over it.
function box(q, ctx, layers, url) {
  const el = h('div.cmpbox', ...layers, ...markers(q, ctx));
  const img = layers[0].querySelector?.('img') ?? layers[0];
  const set = (ar) => el.style.setProperty('--ar', String(ar));
  if (aspects.has(url)) set(aspects.get(url));
  img.addEventListener('load', () => { const ar = img.naturalWidth / img.naturalHeight; if (ar) { aspects.set(url, ar); set(ar); } }, { once: true });
  return el;
}

const picture = (im, base) => h('img', { src: base + im.src, alt: im.alt, draggable: 'false' });
const tag = (im, i, q) => (isError(q) ? im.label ?? null : `${LETTERS[i]}${im.label ? ` · ${im.label}` : ''}`);

function sideBySide(q, ctx, base) {
  return h('div.compare' + (q.images.length === 1 ? '.single' : ''), q.images.map((im, i) =>
    h('figure.cmp', box(q, ctx, [picture(im, base)], base + im.src), tag(im, i, q) ? h('figcaption.cmplabel', tag(im, i, q)) : null)));
}

function flicker(q, ctx, base) {
  const [a, b] = q.images;
  const layer = (im, i) => h(`div.layer.layer-${'ab'[i]}`, picture(im, base));
  const el = box(q, ctx, [layer(a, 0), layer(b, 1)], base + a.src);
  el.classList.add('flicker');
  const btn = h('button.secondary.replay', { type: 'button', onclick: () => {
    const paused = el.classList.toggle('paused');
    labels.classList.toggle('paused', paused);
    btn.textContent = paused ? 'Play' : 'Pause';
  } }, 'Pause');
  // The labels sit under the picture (never over a marker); the one on screen lights up in step with the fade.
  const labels = h('div.flicklabels', h('span.fl-a', tag(a, 0, q)), h('span.fl-b', tag(b, 1, q)));
  return h('div.compare.flickerwrap', h('figure.cmp', el, labels), h('div.figfoot', btn, h('span.hint.small', 'The picture fades from A to B and back.')));
}

export default {
  label: (q) => (isError(q) ? 'Find the mistake' : 'Spot the difference'),
  how: (q) => (isError(q)
    ? 'Which marker shows the mistake? Hold up the number of fingers for the marker.'
    : 'Which marker shows the difference that matters? Hold up the number of fingers for the marker.'),
  ownsImage: () => true,
  validate(q) {
    const e = [];
    const want = isError(q) ? 1 : 2;
    if (q.find != null && q.find !== 'error') e.push('find must be "error" (one picture) or left out (two pictures)');
    if (q.mode != null && !['side', 'flicker'].includes(q.mode)) e.push('mode must be "side" or "flicker"');
    if (isError(q) && isFlicker(q)) e.push('find: error has one picture, so it cannot flicker');
    if (!Array.isArray(q.images) || q.images.length !== want) e.push(isError(q) ? 'find: error needs images: one picture [{src, alt, credit}]' : 'needs images: two pictures [{src, alt, credit, label}], A then B');
    if (q.image != null) e.push('compare uses images (a list), not image');
    if (!Array.isArray(q.markers) || q.markers.length < 3 || q.markers.length > 6) e.push('needs 3 to 6 markers: [{x, y, note}]');
    else q.markers.forEach((m, i) => {
      if (!(m && [m.x, m.y].every((v) => typeof v === 'number' && v >= 0.03 && v <= 0.97))) e.push(`marker ${i + 1}: x and y must be fractions of the picture from 0.03 to 0.97 (so the marker shows whole)`);
    });
    if (Array.isArray(q.markers) && !(Number.isInteger(q.answer) && q.answer >= 1 && q.answer <= q.markers.length)) e.push(`answer must be a marker number, 1 to ${q.markers.length}`);
    if (Array.isArray(q.markers) && !e.length) {
      const close = q.markers.some((m, i) => q.markers.some((n, j) => j > i && Math.hypot(m.x - n.x, m.y - n.y) < 0.08));
      if (close) e.push('two markers are too close to tell apart (keep 0.08 of the picture between them)');
    }
    return e;
  },
  hidden: (q) => [q.markers?.[q.answer - 1]?.note].filter(Boolean),
  shown: (q) => (q.images ?? []).map((im) => im?.label).filter(Boolean),
  render(q, ctx) {
    const base = ctx.base ?? '';
    // Reduced motion: no fading loop; the two pictures sit side by side.
    const fig = isFlicker(q) && !reducedMotion() ? flicker(q, ctx, base) : sideBySide(q, ctx, base);
    const m = q.markers[right(q)];
    return h('div',
      fig,
      pinRow(ctx, q.markers.length, right(q)),
      ctx.revealed
        ? h('div', h('p.big.right', `Marker ${q.answer}${m.note ? `: ${m.note}` : ''}`),
          h('p.credit', 'Pictures: ', [...new Set(q.images.map((im) => im.credit))].join(' · ')))
        : h('p.hint', isError(q) ? 'Find the marker on the mistake.' : 'Compare the two pictures. Only one marker shows the difference that matters.'));
  },
  pick: (q) => ({ n: q.markers.length, answer: right(q) }),
  answerText: (q) => `Marker ${q.answer}${q.markers[right(q)].note ? `: ${q.markers[right(q)].note}` : ''}`,
  speech: (q) => `${q.prompt} ${isError(q) ? 'Look at the picture.' : isFlicker(q) ? 'Watch the picture change.' : 'Compare the two pictures.'} Hold up 1 to ${q.markers.length} fingers.`,
};

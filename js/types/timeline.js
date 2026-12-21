import { h, pickState, pinRow, svgClass } from '../dom.js';
import { s } from '../svg.js';

// A time axis with known events on it and numbered positions (no years) for the asked event.
const W = 1000, H = 300, AXIS = 170, PAD = 60;
const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
const yearText = (y) => (y < 0 ? `${-y} BC` : String(y));

function scale(q) {
  const ys = [...q.events.map((e) => e.year), ...q.options];
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = Math.max(5, (hi - lo) * 0.08);
  lo -= pad; hi += pad;
  const step = STEPS.find((st) => (hi - lo) / st <= 8) ?? 10000;
  return { lo, hi, step, x: (y) => PAD + ((y - lo) / (hi - lo)) * (W - 2 * PAD) };
}

function draw(q, ctx) {
  const { lo, hi, step, x } = scale(q);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'timeline', role: 'img' });
  svg.append(s('line', { x1: PAD - 20, y1: AXIS, x2: W - PAD + 20, y2: AXIS, class: 'axis' }));
  for (let t = Math.ceil(lo / step) * step; t <= hi; t += step) {
    svg.append(s('line', { x1: x(t), y1: AXIS - 6, x2: x(t), y2: AXIS + 6, class: 'tick' }),
      s('text', { x: x(t), y: AXIS + 28, class: 'ticklabel' }, yearText(t)));
  }
  // Known events above the axis, on three staggered rows so that labels do not collide.
  [...q.events].sort((a, b) => a.year - b.year).forEach((e, i) => {
    const row = i % 3, ty = 40 + row * 38;
    svg.append(s('line', { x1: x(e.year), y1: ty + 8, x2: x(e.year), y2: AXIS, class: 'stem' }),
      s('circle', { cx: x(e.year), cy: AXIS, r: 6, class: 'event' }),
      s('text', { x: x(e.year), y: ty, class: 'eventlabel' }, `${e.label} (${yearText(e.year)})`));
  });
  // Numbered positions below the axis.
  q.options.forEach((y, i) => {
    const st = pickState(ctx, i, y === q.answer);
    const right = ctx.revealed && y === q.answer;
    svg.append(s('g', { class: svgClass('.pin' + st.cls), ...st.attrs },
      s('line', { x1: x(y), y1: AXIS, x2: x(y), y2: AXIS + 55, class: 'stem' }),
      s('circle', { cx: x(y), cy: AXIS + 75, r: 20 }),
      s('text', { x: x(y), y: AXIS + 82, class: 'pinlabel' }, String(i + 1)),
      right ? s('text', { x: x(y), y: AXIS + 118, class: 'eventlabel strong' }, `${q.label ?? ''} ${yearText(y)}`.trim()) : null,
      st.cls === '.wrong' ? s('text', { x: x(y), y: AXIS + 118, class: 'eventlabel wrongmark' }, 'Your pick') : null));
  });
  return svg;
}

export default {
  label: 'Timeline',
  how: 'Where on the timeline does the event go? Hold up the number of fingers for the pin.',
  validate(q) {
    const e = [];
    if (!Array.isArray(q.events) || !q.events.length || q.events.some((x) => typeof x.year !== 'number' || !x.label))
      e.push('needs events: [{year, label}], 1 or more');
    if (!Array.isArray(q.options) || q.options.length < 2 || q.options.some((y) => typeof y !== 'number'))
      e.push('needs 2 or more options (years)');
    else if (!q.options.includes(q.answer)) e.push('answer must be one of the options');
    if (q.events?.some((x) => x.year === q.answer)) e.push('leak: a shown event has the answer year');
    if (!e.length) {
      const all = [...q.events.map((x) => x.year), ...q.options];
      const span = Math.max(...all) - Math.min(...all) || 1;
      const sorted = [...q.options].sort((a, b) => a - b);
      if (sorted.some((y, i) => i && (y - sorted[i - 1]) / span < 0.06)) e.push('two options are too close to tell apart on the axis (keep 6% of the span between them)');
    }
    return e;
  },
  hidden: (q) => [q.answer],
  shown: (q) => (q.events ?? []).map((x) => x.label),
  render: (q, ctx) => h('div.figure', draw(q, ctx), pinRow(ctx, q.options.length, q.options.indexOf(q.answer))),
  pick: (q) => ({ n: q.options.length, answer: q.options.indexOf(q.answer) }),
  answerText: (q) => `Position ${q.options.indexOf(q.answer) + 1}: ${yearText(q.answer)}`,
  speech: (q) => `${q.prompt} Look at the timeline. Hold up 1 to ${q.options.length} fingers.`,
};

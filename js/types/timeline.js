import { h, pickState, pinRow, svgClass, LETTERS } from '../dom.js';
import { s } from '../svg.js';
import { shuffled } from '../rng.js';

// A time axis with known events on it and numbered positions (no years) for the asked event.
// Variant "place three": `events_to_place` (three {label, year}) in place of options/answer.
// The axis shows three numbered pins at their years, with no labels; the events are listed
// as A, B, C in a seeded order, and players write which goes at which pin.
const W = 1000, AXIS = 170, PAD = 60;
const STEPS = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
const yearText = (y) => (y < 0 ? `${-y} BC` : String(y));

const isPlace = (q) => q.events_to_place != null;
// Place three: the pins, left to right, and the events in their A, B, C order.
const pins = (q) => [...q.events_to_place].sort((a, b) => a.year - b.year);
const lettered = (q, seed) => shuffled(q.events_to_place, `${seed}|${q.id}`);
const letterOf = (q, seed, ev) => LETTERS[lettered(q, seed).indexOf(ev)];
const pinYears = (q) => (isPlace(q) ? pins(q).map((e) => e.year) : q.options);

// Points for a place-three answer: 1 for each pin right (so 3 for all three).
// guess and truth are letters in pin order, for example "BAC".
export function placePoints(guess, truth) {
  const g = String(guess).toUpperCase().replace(/[^A-J]/g, '');
  return [...truth].filter((l, i) => g[i] === l).length;
}
// The right letters in pin order, for example "BAC".
export const placeAnswer = (q, seed) => pins(q).map((e) => letterOf(q, seed, e)).join('');

// Keep a label inside the drawing: a label that would run past an edge is anchored to
// that edge instead of centred on its point (inline style beats the stylesheet's anchor).
const CHAR = 11;  // rough width of one character at the label size, in viewBox units
function fit(x, text, attrs) {
  const half = (String(text).length * CHAR) / 2;
  if (x - half < 8) return { ...attrs, x: 8, style: 'text-anchor: start' };
  if (x + half > W - 8) return { ...attrs, x: W - 8, style: 'text-anchor: end' };
  return { ...attrs, x };
}

function scale(q) {
  const ys = [...q.events.map((e) => e.year), ...pinYears(q)];
  let lo = Math.min(...ys), hi = Math.max(...ys);
  const pad = Math.max(5, (hi - lo) * 0.08);
  lo -= pad; hi += pad;
  const step = STEPS.find((st) => (hi - lo) / st <= 8) ?? 10000;
  return { lo, hi, step, x: (y) => PAD + ((y - lo) / (hi - lo)) * (W - 2 * PAD) };
}

function axis(q, H) {
  const { lo, hi, step, x } = scale(q);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'timeline', role: 'img', style: `--ar: ${W / H}` });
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
      s('text', fit(x(e.year), `${e.label} (${yearText(e.year)})`, { y: ty, class: 'eventlabel' }), `${e.label} (${yearText(e.year)})`));
  });
  return { svg, x };
}

function draw(q, ctx) {
  // On the reveal, the answer label sits on one row and "Your pick" on the row below, so
  // the two never overlap when the picked pin is next to the right one.
  const { svg, x } = axis(q, ctx.revealed ? 330 : 300);
  // Numbered positions below the axis.
  q.options.forEach((y, i) => {
    const st = pickState(ctx, i, y === q.answer);
    const right = ctx.revealed && y === q.answer;
    svg.append(s('g', { class: svgClass('.pin' + st.cls), ...st.attrs },
      s('line', { x1: x(y), y1: AXIS, x2: x(y), y2: AXIS + 55, class: 'stem' }),
      s('circle', { cx: x(y), cy: AXIS + 75, r: 20 }),
      s('text', { x: x(y), y: AXIS + 82, class: 'pinlabel' }, String(i + 1)),
      right ? s('text', fit(x(y), `${q.label ?? ''} ${yearText(y)}`.trim(), { y: AXIS + 118, class: 'eventlabel strong' }), `${q.label ?? ''} ${yearText(y)}`.trim()) : null,
      st.cls === '.wrong' ? s('text', fit(x(y), 'Your pick', { y: AXIS + 148, class: 'eventlabel wrongmark' }), 'Your pick') : null));
  });
  return svg;
}

// Tap to answer: the host taps a pin to cycle its letter (blank, A, B, C, blank). The picks
// (ctx.picks: per pin 0 = blank, 1 = A, ...) show under each pin; the reveal marks each
// picked pin right or wrong.
const pickedLetter = (ctx, i) => (ctx.picks?.[i] ? LETTERS[ctx.picks[i] - 1] : null);
const anyPicked = (ctx) => [0, 1, 2].some((i) => pickedLetter(ctx, i));

function drawPlace(q, ctx) {
  const picked = anyPicked(ctx);
  const { svg, x } = axis(q, ctx.revealed ? 340 : 310);
  pins(q).forEach((e, i) => {
    const y = e.year;
    const mine = pickedLetter(ctx, i);
    const truth = letterOf(q, ctx.seed, e);
    let cls = '.pin', attrs = {};
    if (ctx.revealed) cls += !picked || mine === truth ? '.right' : mine ? '.wrong' : '';
    else if (ctx.onCycle) {
      const go = () => ctx.onCycle(i, 3);
      cls += '.pick' + (mine ? '.selected' : '');
      attrs = { role: 'button', tabindex: 0, 'aria-label': `Pin ${i + 1}: ${mine ?? 'no letter'}`, onclick: go,
        onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); ev.stopPropagation(); go(); } } };
    }
    svg.append(s('g', { class: svgClass(cls), ...attrs },
      s('line', { x1: x(y), y1: AXIS, x2: x(y), y2: AXIS + 55, class: 'stem' }),
      s('circle', { cx: x(y), cy: AXIS + 75, r: 20 }),
      s('text', { x: x(y), y: AXIS + 82, class: 'pinlabel' }, String(i + 1)),
      !ctx.revealed && ctx.onCycle ? s('circle', { cx: x(y), cy: AXIS + 95, r: 46, class: 'hit' }) : null,
      !ctx.revealed && mine ? s('text', { x: x(y), y: AXIS + 128, class: 'eventlabel pickmark' }, mine) : null,
      // The reveal labels each pin with its letter and year, on two staggered rows. A wrong
      // pick shows in the list below (placeList), where labels cannot overlap.
      ctx.revealed ? s('text', fit(x(y), `${truth} · ${yearText(y)}`, { y: AXIS + 122 + (i % 2) * 30, class: 'eventlabel strong' }), `${truth} · ${yearText(y)}`) : null,
      null));
  });
  return svg;
}

const placeRight = (q, ctx) => pins(q).filter((e, i) => pickedLetter(ctx, i) === letterOf(q, ctx.seed, e)).length;

function placeList(q, ctx) {
  if (!ctx.revealed) {
    return h('ol.options.placelist', lettered(q, ctx.seed).map((e, i) =>
      h('li.option', h('span.letter', LETTERS[i]), h('span', e.label))));
  }
  return h('div',
    h('p.sequence', pins(q).map((e, i) => `${i + 1} ${letterOf(q, ctx.seed, e)}`).join(' · ')),
    h('ol.options.long.placelist', pins(q).map((e, i) =>
      h('li.option.right', h('span.letter', String(i + 1)), h('span', `${letterOf(q, ctx.seed, e)}. ${e.label}`), h('span.tag', yearText(e.year)),
        pickedLetter(ctx, i) && pickedLetter(ctx, i) !== letterOf(q, ctx.seed, e) ? h('span.badge.bad', { title: 'Your pick' }, pickedLetter(ctx, i)) : null))),
    anyPicked(ctx) ? h('p.verdict' + (placeRight(q, ctx) === 3 ? '.right' : '.wrong'), `Your picks: ${placeRight(q, ctx)} of 3 right.${placeRight(q, ctx) < 3 ? ' A wrong pick shows in red.' : ''}`) : null,
    h('p.hint', '1 point for each pin right, so 3 for all three. Right for the pass mark: all three. The other points are bonus.'));
}

function validatePlace(q, e) {
  const ev = q.events_to_place;
  if (!Array.isArray(ev) || ev.length !== 3 || ev.some((x) => !x?.label || typeof x.year !== 'number'))
    return void e.push('events_to_place must be 3 events: [{label, year}]');
  if (new Set(ev.map((x) => x.year)).size !== 3) e.push('events_to_place need three different years');
  if (new Set(ev.map((x) => x.label)).size !== 3) e.push('events_to_place need three different labels');
  if (q.options != null || q.answer != null) e.push('a place-three timeline has events_to_place, not options or answer');
  if (q.events?.some((x) => ev.some((p) => p.year === x.year))) e.push('leak: a shown event has the year of an event to place');
}

export default {
  label: (q) => (q && isPlace(q) ? 'Place three on the timeline' : 'Timeline'),
  how: (q) => (q && isPlace(q)
    ? 'Write which event (A, B or C) goes at each pin, for example 1 B, 2 C, 3 A. 1 point for each right.'
    : 'Where on the timeline does the event go? Hold up the number of fingers for the pin.'),
  validate(q) {
    const e = [];
    if (!Array.isArray(q.events) || !q.events.length || q.events.some((x) => typeof x.year !== 'number' || !x.label))
      e.push('needs events: [{year, label}], 1 or more');
    if (isPlace(q)) validatePlace(q, e);
    else {
      if (!Array.isArray(q.options) || q.options.length < 2 || q.options.some((y) => typeof y !== 'number'))
        e.push('needs 2 or more options (years)');
      else if (!q.options.includes(q.answer)) e.push('answer must be one of the options');
      if (q.events?.some((x) => x.year === q.answer)) e.push('leak: a shown event has the answer year');
    }
    if (!e.length) {
      const all = [...q.events.map((x) => x.year), ...pinYears(q)];
      const span = Math.max(...all) - Math.min(...all) || 1;
      const sorted = [...pinYears(q)].sort((a, b) => a - b);
      if (sorted.some((y, i) => i && (y - sorted[i - 1]) / span < 0.06)) e.push(`two ${isPlace(q) ? 'pins' : 'options'} are too close to tell apart on the axis (keep 6% of the span between them)`);
    }
    return e;
  },
  // Place three: no label may name its year (the years show as pin positions; the match is secret).
  hidden: (q) => (isPlace(q) ? q.events_to_place.map((x) => x.year) : [q.answer]),
  shown: (q) => [...(q.events ?? []).map((x) => x.label), ...(isPlace(q) ? q.events_to_place.map((x) => x.label) : [])],
  render: (q, ctx) => (isPlace(q)
    ? h('div', h('div.figure', drawPlace(q, ctx)), placeList(q, ctx))
    : h('div.figure', draw(q, ctx), pinRow(ctx, q.options.length, q.options.indexOf(q.answer)))),
  pick: (q) => (isPlace(q) ? null : { n: q.options.length, answer: q.options.indexOf(q.answer) }),
  // Place three: each pin takes a letter (app.js: cycle, game.pos.picks).
  cycle: (q) => (isPlace(q) ? { n: 3, letters: 3 } : null),
  answerText: (q, ctx) => (isPlace(q)
    ? pins(q).map((e, i) => `${i + 1} ${letterOf(q, ctx.seed, e)} (${e.label}, ${yearText(e.year)})`).join(' · ')
    : `Position ${q.options.indexOf(q.answer) + 1}: ${yearText(q.answer)}`),
  speech: (q, ctx) => (isPlace(q)
    ? [q.prompt, 'Look at the timeline.', ...lettered(q, ctx.seed).map((e, i) => `${LETTERS[i]}: ${e.label}.`), 'Write which letter goes at pins 1, 2 and 3.'].join(' ')
    : `${q.prompt} Look at the timeline. Hold up 1 to ${q.options.length} fingers.`),
};

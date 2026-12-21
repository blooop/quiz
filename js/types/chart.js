import { h, pickState } from '../dom.js';
import { s } from '../svg.js';
import { shuffled } from '../rng.js';
import { medianLine } from './fermi.js';
import { replayButton, restart } from '../anim.js';

// A chart drawn from data in the YAML (never a screenshot), so the leak check can read
// every label. Fields: kind (line | bar | scatter), series [{label, points: [[x, y], ...]}],
// x_title, y_title (with units), optional log_y, hide_x_ticks. Modes:
//   read        a question about the chart: options + answer, or a number answer (unit, range)
//   mystery     axis titles and series names show as "?"; options + answer name the quantity
//   next        a line draws itself up to `cut`; players pick which of 4 shapes comes next
//               (the real one and 3 `decoys`, each a list of points after the cut)
//   correlation a scatter; players write r or pick from options; the engine computes r
const W = 1000, H = 560, L = 110, R = 40, T = 64, B = 84;
const PW = W - L - R, PH = H - T - B;
const MODES = ['read', 'mystery', 'next', 'correlation'];
const KINDS = ['line', 'bar', 'scatter'];
const COLORS = ['#1f5f99', '#c0392b', '#1f6b39', '#7d3c98'];
export const mode = (q) => q.mode ?? 'read';
const fmt = (n) => Number(n).toLocaleString('en-GB');

// ---------- pure helpers (node tests use them) ----------

// Pearson's r of [[x, y], ...].
export function pearsonR(points) {
  const n = points.length;
  const mx = points.reduce((a, p) => a + p[0], 0) / n, my = points.reduce((a, p) => a + p[1], 0) / n;
  let sxy = 0, sxx = 0, syy = 0;
  for (const [x, y] of points) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2; }
  return sxy / Math.sqrt(sxx * syy);
}
// Least-squares line y = a + b x.
export function bestFit(points) {
  const n = points.length;
  const mx = points.reduce((a, p) => a + p[0], 0) / n, my = points.reduce((a, p) => a + p[1], 0) / n;
  let sxy = 0, sxx = 0;
  for (const [x, y] of points) { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; }
  const b = sxy / sxx;
  return { a: my - b * mx, b };
}
// r as the table sees it: 2 decimals. Bands: 3 points within 0.1, 1 point within 0.2.
export const chartR = (q) => Math.round(pearsonR(q.series[0].points) * 100) / 100;
export function rBands(r) {
  const c = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 100) / 100;
  return [{ points: 3, lo: c(r - 0.1), hi: c(r + 0.1) }, { points: 1, lo: c(r - 0.2), hi: c(r + 0.2) }];
}
export function rPoints(guess, r) {
  const g = Number(String(guess).replace(/[^\d.\-−]/g, '').replace('−', '-'));
  if (String(guess).trim() === '' || !Number.isFinite(g)) return 0;
  return rBands(r).find((b) => g >= b.lo - 1e-9 && g <= b.hi + 1e-9)?.points ?? 0;
}
// With options, the right one is the option nearest the computed r.
export const rOption = (q) => {
  const r = chartR(q);
  return [...q.options].sort((a, b) => Math.abs(a - r) - Math.abs(b - r))[0];
};

const NICE = [1, 2, 2.5, 5, 10];
function niceTicks(lo, hi, count = 5) {
  if (lo === hi) { lo -= 1; hi += 1; }
  const raw = (hi - lo) / count, mag = 10 ** Math.floor(Math.log10(raw));
  const step = NICE.find((n) => n * mag >= raw) * mag;
  const a = Math.floor(lo / step + 1e-9) * step, b = Math.ceil(hi / step - 1e-9) * step;
  const ticks = [];
  for (let v = a; v <= b + step / 2; v += step) ticks.push(Number(v.toPrecision(12)));
  return { lo: a, hi: b, ticks };
}
function logTicks(lo, hi) {
  const a = Math.floor(Math.log10(lo)), b = Math.ceil(Math.log10(hi));
  const ticks = [];
  for (let k = a; k <= b; k++) for (const m of b - a <= 2 ? [1, 2, 5] : [1]) { const v = m * 10 ** k; if (v <= 10 ** b) ticks.push(Number(v.toPrecision(12))); }
  return { lo: 10 ** a, hi: 10 ** b, ticks };
}
const yearLike = (xs) => xs.every((x) => Number.isInteger(x) && Math.abs(x) < 10000);
const tickText = (v, plain) => (plain ? String(v) : Math.abs(v) >= 1e5
  ? v.toLocaleString('en-GB', { notation: 'compact', maximumFractionDigits: 1 })
  : v.toLocaleString('en-GB', { maximumFractionDigits: 3 }));

// Every point that sets the axes: the series, and in `next` the decoys too, so the axes
// give no hint which shape is real.
function allPoints(q) {
  const pts = q.series.flatMap((se) => se.points);
  if (mode(q) === 'next') for (const d of q.decoys ?? []) pts.push(...d);
  return pts;
}

// The scales and their tick labels.
export function scales(q) {
  const pts = allPoints(q);
  const bar = q.kind === 'bar';
  const cats = bar ? [...new Set(q.series.flatMap((se) => se.points.map((p) => p[0])))] : null;
  let xs;
  if (bar) {
    const bw = PW / cats.length;
    xs = { x: (v) => L + bw * (cats.indexOf(v) + 0.5), band: bw, xticks: cats.map((c) => ({ v: c, text: String(c), at: L + bw * (cats.indexOf(c) + 0.5) })) };
  } else {
    const vals = pts.map((p) => p[0]);
    let lo = Math.min(...vals), hi = Math.max(...vals);
    const plain = yearLike(vals);
    if (q.kind === 'scatter') { const pad = (hi - lo) * 0.05 || 1; lo -= pad; hi += pad; }
    const t = niceTicks(lo, hi, 6);
    const [a, b] = q.kind === 'scatter' ? [t.lo, t.hi] : [lo, hi];
    const x = (v) => L + ((v - a) / (b - a || 1)) * PW;
    xs = { x, xticks: t.ticks.filter((v) => v >= a - 1e-9 && v <= b + 1e-9).map((v) => ({ v, text: tickText(v, plain), at: x(v) })) };
  }
  const yv = pts.map((p) => p[1]);
  let ys;
  if (q.log_y) {
    const t = logTicks(Math.min(...yv), Math.max(...yv));
    const y = (v) => T + PH - ((Math.log10(v) - Math.log10(t.lo)) / (Math.log10(t.hi) - Math.log10(t.lo))) * PH;
    ys = { y, lo: t.lo, yticks: t.ticks.map((v) => ({ v, text: tickText(v), at: y(v) })) };
  } else {
    // Bars start at zero (an honest axis); lines and scatters fit the data.
    const lo = bar ? Math.min(0, ...yv) : Math.min(...yv), hi = bar ? Math.max(0, ...yv) : Math.max(...yv);
    const t = niceTicks(lo, hi, 5);
    const y = (v) => T + PH - ((v - t.lo) / (t.hi - t.lo)) * PH;
    ys = { y, lo: t.lo, yticks: t.ticks.map((v) => ({ v, text: tickText(v), at: y(v) })) };
  }
  return { ...xs, ...ys };
}

// The tick labels players can read before the reveal.
export function ticksOf(q) {
  const sc = scales(q);
  return { x: q.hide_x_ticks ? [] : sc.xticks.map((t) => t.text), y: sc.yticks.map((t) => t.text) };
}

const labelsHidden = (q, revealed) => mode(q) === 'mystery' && !revealed;
const seriesName = (q, i, revealed) => (labelsHidden(q, revealed) ? '?' : q.series[i].label ?? `Series ${i + 1}`);

// A text summary of the chart, for the trial panel and the host sheet.
export function chartSummary(q, { revealed = false } = {}) {
  const hide = labelsHidden(q, revealed);
  const pts = (list) => list.map(([x, y]) => `(${x}, ${y})`).join(', ');
  const cut = (p) => (mode(q) === 'next' && !revealed ? p.filter(([x]) => x <= q.cut) : p);
  const parts = [`${q.kind} chart${q.log_y ? ' with a log y axis' : ''}`,
    `x axis: ${hide ? '?' : q.x_title}`, `y axis: ${hide ? '?' : q.y_title}`,
    ...q.series.map((se, i) => `${q.series.length > 1 || !hide ? `"${seriesName(q, i, revealed)}"` : 'data'}: ${pts(cut(se.points))}`)];
  if (mode(q) === 'next' && !revealed) parts.push(`the line stops at x = ${q.cut}`);
  if (q.hide_x_ticks && !revealed) parts.push('the x axis has no numbers');
  return parts.join('; ');
}

// The four shapes of `next`, in screen order: the real continuation and the decoys.
const realNext = (q) => q.series[0].points.filter(([x]) => x > q.cut);
export const shapes = (q, seed) => shuffled([{ real: true, points: realNext(q) }, ...q.decoys.map((points) => ({ real: false, points }))], `${seed}|${q.id}`);
export const order = (q, seed) => shuffled(q.options, `${seed}|${q.id}`);
export const rightIndex = (q, seed) => {
  if (mode(q) === 'next') return shapes(q, seed).findIndex((sh) => sh.real);
  if (!Array.isArray(q.options)) return -1; // a written answer: no option list
  const ans = mode(q) === 'correlation' ? rOption(q) : q.answer;
  return order(q, seed).indexOf(ans);
};
export const numeric = (q) => mode(q) === 'read' && q.options == null;
const withUnit = (n, q) => (q.unit ? `${fmt(n)} ${q.unit}` : fmt(n));

// ---------- validation ----------

const isPts = (p, catOk) => Array.isArray(p) && p.length >= 2 && p.every((pt) => Array.isArray(pt) && pt.length === 2 && typeof pt[1] === 'number' && (typeof pt[0] === 'number' || (catOk && typeof pt[0] === 'string')));

function validate(q) {
  const e = [];
  if (!MODES.includes(mode(q))) e.push(`mode must be one of: ${MODES.join(', ')}`);
  if (!KINDS.includes(q.kind)) e.push(`kind must be one of: ${KINDS.join(', ')}`);
  if (!Array.isArray(q.series) || !q.series.length || q.series.length > 4) return [...e, 'series must be 1 to 4 lines: [{label, points: [[x, y], ...]}]'];
  q.series.forEach((se, i) => { if (!isPts(se?.points, q.kind === 'bar')) e.push(`series ${i + 1}: points must be 2 or more [x, y] pairs${q.kind === 'bar' ? ' (x may be a name)' : ' of numbers'}`); });
  if (q.series.length > 1 && q.series.some((se) => !se.label)) e.push('with 2 or more series, each needs a label');
  if (!q.x_title || !q.y_title) e.push('needs x_title and y_title (with units, for example "Population (millions)")');
  if (e.length) return e;
  if (q.log_y && q.kind === 'bar') e.push('a bar chart cannot use log_y: bars need a zero baseline');
  if (q.log_y && allPoints(q).some((p) => !(p[1] > 0))) e.push('log_y needs every y above 0');
  const opts = () => {
    if (!(Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 6)) return void e.push('options must be 2 to 6');
    if (mode(q) !== 'correlation' && !q.options.includes(q.answer)) e.push('answer must be one of the options');
  };
  if (mode(q) === 'read') {
    if (q.options != null) opts();
    else if (typeof q.answer !== 'number') e.push('read: answer must be a number, or give options and an answer');
    else if (q.range && !(Array.isArray(q.range) && q.range.length === 2 && q.range[0] <= q.answer && q.answer <= q.range[1])) e.push('range must be [low, high] around the answer');
  }
  if (mode(q) === 'mystery') opts();
  if (mode(q) === 'next') {
    if (q.kind !== 'line' || q.series.length !== 1) e.push('next: needs kind line and one series');
    else if (typeof q.cut !== 'number') e.push('next: cut must be the x where the line stops');
    else {
      const pts = q.series[0].points;
      if (pts.filter(([x]) => x <= q.cut).length < 2 || realNext(q).length < 2) e.push('next: the series needs 2 or more points up to the cut and 2 or more after it');
      if (!(Array.isArray(q.decoys) && q.decoys.length === 3 && q.decoys.every((d) => isPts(d) && d.every(([x]) => x > q.cut))))
        e.push('next: decoys must be 3 lists of [x, y] points, all after the cut');
    }
    if (q.options != null || q.answer != null) e.push('next: the shapes are the options; give decoys, not options or answer');
  }
  if (mode(q) === 'correlation') {
    if (q.kind !== 'scatter' || q.series.length !== 1) e.push('correlation: needs kind scatter and one series');
    else if (q.series[0].points.length < 8) e.push('correlation: needs 8 or more points');
    if (q.answer != null) e.push('correlation: the engine computes r from the points; remove answer');
    if (q.options != null && !e.length) {
      if (!(Array.isArray(q.options) && q.options.length >= 2 && q.options.every((o) => typeof o === 'number' && o >= -1 && o <= 1))) e.push('correlation: options must be values of r, from -1 to 1');
      else {
        const r = chartR(q);
        const d = q.options.map((o) => Math.abs(o - r)).sort((a, b) => a - b);
        if (d[0] > 0.1 || d[1] < 0.2) e.push(`correlation: r is ${r.toFixed(2)}; one option must be within 0.1 of it and every other option 0.2 or more away`);
      }
    }
  }
  return e;
}

// ---------- drawing ----------

function frame(q, sc, revealed) {
  const hide = labelsHidden(q, revealed);
  const g = s('g', {});
  // y grid and tick labels
  for (const t of sc.yticks) {
    g.append(s('line', { x1: L, x2: W - R, y1: t.at, y2: t.at, class: 'grid' }),
      s('text', { x: L - 12, y: t.at + 8, class: 'tick ytick' }, t.text));
  }
  // x ticks
  if (!(q.hide_x_ticks && !revealed)) {
    for (const t of sc.xticks) {
      const half = String(t.text).length * 6.5;
      const x = Math.min(W - 6 - half, Math.max(6 + half, t.at));
      g.append(s('line', { x1: t.at, x2: t.at, y1: T + PH, y2: T + PH + 8, class: 'axisline' }),
        s('text', { x, y: T + PH + 36, class: 'tick xtick' }, t.text));
    }
  }
  g.append(s('line', { x1: L, x2: W - R, y1: sc.y(sc.lo), y2: sc.y(sc.lo), class: 'axisline' }),
    s('line', { x1: L, x2: L, y1: T, y2: T + PH, class: 'axisline' }),
    s('text', { x: 12, y: 36, class: 'ytitle' + (hide ? ' unknown' : '') }, hide ? '?' : q.y_title),
    s('text', { x: L + PW / 2, y: H - 12, class: 'xtitle' + (hide ? ' unknown' : '') }, hide ? '?' : q.x_title));
  return g;
}
const pathOf = (pts, sc) => 'M' + pts.map(([x, y]) => `${sc.x(x).toFixed(1)} ${sc.y(y).toFixed(1)}`).join('L');

function marks(q, sc, ctx, svg) {
  const m = mode(q);
  if (q.kind === 'bar') {
    const n = q.series.length, bw = (sc.band * 0.72) / n;
    q.series.forEach((se, i) => se.points.forEach(([x, y]) => {
      const x0 = sc.x(x) - (sc.band * 0.72) / 2 + i * bw;
      const y0 = sc.y(Math.max(0, y)), y1 = sc.y(Math.min(0, y));
      svg.append(s('rect', { x: x0 + 2, y: y0, width: bw - 4, height: Math.max(1, y1 - y0), fill: COLORS[i], class: 'bar' }));
    }));
    return;
  }
  if (q.kind === 'scatter') {
    q.series.forEach((se, i) => se.points.forEach(([x, y]) => svg.append(s('circle', { cx: sc.x(x), cy: sc.y(y), r: 11, fill: COLORS[i], class: 'dot' }))));
    if (m === 'correlation' && ctx.revealed) {
      const pts = q.series[0].points, { a, b } = bestFit(pts);
      const xs = pts.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs);
      svg.append(s('path', { d: pathOf([[x0, a + b * x0], [x1, a + b * x1]], sc), class: 'fit draw', pathLength: 1 }));
    }
    return;
  }
  // line
  if (m === 'next') {
    const pts = q.series[0].points, known = pts.filter(([x]) => x <= q.cut);
    svg.append(s('line', { x1: sc.x(q.cut), x2: sc.x(q.cut), y1: T, y2: T + PH, class: 'cutline' }));
    svg.append(s('path', { d: pathOf(known, sc), stroke: COLORS[0], class: 'line' + (ctx.revealed ? '' : ' draw'), pathLength: 1 }));
    if (ctx.revealed) svg.append(s('path', { d: pathOf([known.at(-1), ...realNext(q)], sc), stroke: COLORS[0], class: 'line next draw', pathLength: 1 }));
    return;
  }
  q.series.forEach((se, i) => svg.append(s('path', { d: pathOf(se.points, sc), stroke: COLORS[i], class: 'line' })));
}

function chartSvg(q, ctx) {
  const sc = scales(q);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart', role: 'img', 'aria-label': chartSummary(q, { revealed: ctx.revealed }) });
  svg.append(frame(q, sc, ctx.revealed));
  marks(q, sc, ctx, svg);
  return svg;
}

function legend(q, ctx) {
  if (q.series.length < 2) return null;
  return h('ul.legend', q.series.map((se, i) => h('li', h('span.swatch', { style: `background:${COLORS[i]}` }), h('span', seriesName(q, i, ctx.revealed)))));
}

// A small drawing of one candidate shape: the known line in grey, the shape in colour.
function thumb(q, sh) {
  const sc = scales(q);
  const known = q.series[0].points.filter(([x]) => x <= q.cut);
  return s('svg', { viewBox: `${L - 10} ${T - 10} ${PW + 20} ${PH + 20}`, class: 'thumb', role: 'img' },
    s('rect', { x: L - 10, y: T - 10, width: PW + 20, height: PH + 20, class: 'thumbbg' }),
    s('line', { x1: sc.x(q.cut), x2: sc.x(q.cut), y1: T, y2: T + PH, class: 'cutline' }),
    s('path', { d: pathOf(known, sc), class: 'line known' }),
    s('path', { d: pathOf([known.at(-1), ...sh.points], sc), stroke: COLORS[0], class: 'line cand' }));
}

function optionList(q, ctx, texts, rightI) {
  return h('ol.options', texts.map((t, i) => {
    const st = pickState(ctx, i, i === rightI);
    return h('li.option' + st.cls, st.attrs, h('span.letter', i + 1), h('span', t));
  }));
}

function bandTable(r) {
  return h('table.calib.bands',
    h('thead', h('tr', h('th', 'Points'), h('th', 'Your r'))),
    h('tbody', rBands(r).map((b) => h('tr' + (b.points === 3 ? '.best' : ''), h('td', String(b.points)), h('td', `${b.lo.toFixed(2)} to ${b.hi.toFixed(2)}`))),
      h('tr', h('td', '0'), h('td', 'anything else'))));
}

function render(q, ctx) {
  const m = mode(q);
  const svg = chartSvg(q, ctx);
  const anim = svg.querySelector('.draw');
  const fig = h('div.figure.chartfig', svg, legend(q, ctx),
    anim ? h('div.figfoot', replayButton(() => svg.querySelectorAll('.draw').forEach((el) => restart(el, 'draw')))) : null);
  const ri = rightIndex(q, ctx.seed);
  let below = null;
  if (m === 'next') {
    below = h('ol.options.thumbs', shapes(q, ctx.seed).map((sh, i) => {
      const st = pickState(ctx, i, sh.real);
      return h('li.option.thumbopt' + st.cls, st.attrs, h('span.letter', i + 1), thumb(q, sh));
    }));
  } else if (q.options) {
    below = optionList(q, ctx, order(q, ctx.seed).map(String), ri);
  }
  let after;
  if (!ctx.revealed) {
    after = h('p.hint', m === 'next' ? 'Which shape comes next? Hold up its number.'
      : m === 'correlation' && !q.options ? 'Write r, from −1 (falls in a line) through 0 (no link) to 1 (rises in a line).'
        : numeric(q) ? `Write your number${q.unit ? ` (${q.unit})` : ''}. Closest wins.`
          : m === 'mystery' ? 'What does the chart measure? Hold up the number.' : 'Hold up the number of your answer.');
  } else if (m === 'correlation') {
    const r = chartR(q);
    after = h('div', h('p.big.right', `r = ${r.toFixed(2)}`),
      q.options ? null : h('div', bandTable(r), h('p.hint', 'Right for the pass mark: 3 points. The other point is bonus.')),
      h('p.hint', 'The line is the best fit through the points.'));
  } else if (numeric(q)) {
    after = h('div', h('p.big.right', withUnit(q.answer, q)),
      q.range ? h('p.hint', `Sources give ${withUnit(q.range[0], q)} to ${withUnit(q.range[1], q)}. Closest to that range wins.`) : null,
      medianLine(false));
  } else if (m === 'next') after = h('p.hint', `Shape ${ri + 1} is the real one.`);
  // On a wide screen (a TV) the options sit beside the chart, so the chart, the options
  // and the buttons all fit on one screen without scrolling.
  const main = below ? h('div.chartrow', fig, below) : fig;
  return h('div', main, after, q.source && ctx.revealed ? h('p.credit', `Data: ${q.source}`) : null);
}

export default {
  label: (q) => ({ read: 'Read the chart', mystery: 'Mystery chart', next: 'What comes next?', correlation: 'Guess the correlation' })[q ? mode(q) : 'read'] ?? 'Chart',
  how: (q) => {
    const m = q ? mode(q) : 'read';
    if (m === 'next') return 'The line stops. Which shape comes next? Hold up the number of fingers for the shape.';
    if (m === 'correlation') return q.options ? 'How strong is the link? Hold up the number of fingers for your answer.' : 'Write r, from −1 to 1. Within 0.1 scores 3 points, within 0.2 scores 1.';
    if (m === 'mystery') return 'The labels are hidden. What does the chart measure? Hold up the number of fingers for your answer.';
    return q?.options ? 'Read the chart. Hold up the number of fingers for your answer.' : 'Read the chart and write a number. Closest wins.';
  },
  validate,
  shortNumbers: false,
  // Mystery hides the titles and series names, so the prompt must not name them either.
  hidden: (q) => {
    const m = mode(q);
    if (m === 'mystery') return [q.answer, q.x_title, q.y_title, ...q.series.map((se) => se.label)].filter(Boolean);
    if (m === 'correlation') return [chartR(q).toFixed(2)];
    if (m === 'read') return [q.answer];
    return [];
  },
  // What players read before the reveal. In `read` the ticks are left out: reading a value
  // off the axis is the task, not a leak.
  shown: (q) => {
    const m = mode(q);
    const t = ticksOf(q);
    const titles = [q.x_title, q.y_title, ...q.series.map((se) => se.label)].filter(Boolean);
    if (m === 'mystery') return [...t.x, ...t.y];
    if (m === 'read') return titles;
    return [...titles, ...t.x, ...t.y];
  },
  render,
  pick: (q, ctx) => (mode(q) === 'next' ? { n: 4, answer: rightIndex(q, ctx.seed) } : q.options ? { n: q.options.length, answer: rightIndex(q, ctx.seed) } : null),
  answerText: (q, ctx) => {
    const m = mode(q), ri = rightIndex(q, ctx.seed);
    if (m === 'next') return `Shape ${ri + 1} (${chartSummary(q, { revealed: true })})`;
    if (m === 'correlation') {
      const r = chartR(q);
      return q.options ? `${ri + 1}. ${rOption(q)} (r = ${r.toFixed(2)})` : `r = ${r.toFixed(2)} (3 points: ${rBands(r)[0].lo.toFixed(2)} to ${rBands(r)[0].hi.toFixed(2)})`;
    }
    if (numeric(q)) return withUnit(q.answer, q) + (q.range ? ` (range ${fmt(q.range[0])}–${fmt(q.range[1])})` : '');
    return `${ri + 1}. ${q.answer}`;
  },
  speech: (q, ctx) => {
    const opts = q.options ? ' ' + order(q, ctx.seed).map((o, i) => `${i + 1}: ${o}.`).join(' ') : '';
    if (mode(q) === 'next') return `${q.prompt} Watch the line. Which of the four shapes comes next?`;
    if (mode(q) === 'mystery') return `${q.prompt} The labels are hidden.${opts}`;
    return `${q.prompt} Look at the chart.${opts}`;
  },
};

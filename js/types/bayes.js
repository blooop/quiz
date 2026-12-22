import { h } from '../dom.js';
import { s } from '../svg.js';

// Natural-frequency Bayes (research §9): a test with known error rates and a population.
// Of the people who test positive, how many really have it? The engine computes the
// answer from the inputs, so an arithmetic slip by a writer cannot reach the table.
const fmt = (n) => Number(n).toLocaleString('en-GB');
const pct = (p) => `${Number((p * 100).toPrecision(3))}%`;

// The four groups of people, rounded to whole people.
export function bayesCounts(q) {
  const sick = Math.round(q.population * q.base_rate);
  const tp = Math.round(sick * q.sensitivity);
  const fn = sick - tp;
  const well = q.population - sick;
  const fp = Math.round(well * q.false_positive_rate);
  return { sick, well, tp, fn, fp, tn: well - fp };
}

// The answer: the true positives, the people among the positives who really have it.
export const bayesAnswer = (q) => bayesCounts(q).tp;

// Bands in whole people: 3 points within 10% of the answer, 1 point within 25%.
// The answer itself always scores 3.
export function bayesBands(answer) {
  const band = (f) => [Math.min(answer, Math.ceil(answer * (1 - f) - 1e-9)), Math.max(answer, Math.floor(answer * (1 + f) + 1e-9))];
  return [{ points: 3, range: band(0.1) }, { points: 1, range: band(0.25) }];
}

export function bayesPoints(guess, answer) {
  const g = Number(guess);
  if (!Number.isFinite(g)) return 0;
  return bayesBands(answer).find((b) => g >= b.range[0] && g <= b.range[1])?.points ?? 0;
}

const isProb = (p) => typeof p === 'number' && p >= 0 && p <= 1;
const rangeText = ([lo, hi]) => (lo === hi ? fmt(lo) : `${fmt(lo)} to ${fmt(hi)}`);

// The population as an icon array: one square per person, grouped by result.
const GROUPS = [
  ['tp', 'Has it, tests positive'],
  ['fp', 'Does not have it, tests positive'],
  ['fn', 'Has it, test misses it'],
  ['tn', 'Does not have it, tests negative'],
];
function iconArray(q) {
  const c = bayesCounts(q);
  const n = q.population;
  const rows = Math.max(1, Math.round(Math.sqrt(n / 3.2)));
  const cols = Math.ceil(n / rows);
  const cell = 20, gap = 3, pad = 6;
  const W = cols * cell + pad * 2, H = rows * cell + pad * 2;
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'icons', role: 'img', style: `--ar: ${W / H}`, 'aria-label': `${fmt(n)} people` });
  let i = 0;
  for (const [key] of GROUPS) {
    for (let k = 0; k < c[key]; k++, i++) {
      // Fill column by column, so that each group forms a block from the left.
      const col = Math.floor(i / rows), row = i % rows;
      svg.append(s('rect', { x: pad + col * cell, y: pad + row * cell, width: cell - gap, height: cell - gap, rx: 2, class: `ic-${key}` }));
    }
  }
  const legend = h('ul.legend', GROUPS.filter(([key]) => c[key] > 0).map(([key, text]) =>
    h('li', h('span.swatch.ic-' + key), h('span.count', fmt(c[key])), h('span', text))));
  return h('div.figure', svg, legend);
}

// One line of arithmetic, in words.
function arithmetic(q) {
  const c = bayesCounts(q);
  return `Of ${fmt(q.population)}, ${pct(q.base_rate)} have it: ${fmt(c.sick)}. The test finds ${pct(q.sensitivity)} of them: ${fmt(c.tp)}. ` +
    `Of the ${fmt(c.well)} who do not have it, ${pct(q.false_positive_rate)} test positive: ${fmt(c.fp)}. ` +
    `So ${fmt(c.tp)} of the ${fmt(c.tp + c.fp)} who test positive really have it.`;
}

function bandTable(answer) {
  return h('table.calib.bands',
    h('thead', h('tr', h('th', 'Points'), h('th', 'Your number'))),
    h('tbody', bayesBands(answer).map((b) =>
      h('tr' + (b.points === 3 ? '.best' : ''), h('td', String(b.points)), h('td', rangeText(b.range)))),
      h('tr', h('td', '0'), h('td', 'anything else'))));
}

export default {
  revealFigure: true, // every person as a square
  label: 'Test results',
  how: 'Write one whole number. Within 10% of the answer scores 3 points, within 25% scores 1.',
  validate(q) {
    const e = [];
    if (!(Number.isInteger(q.population) && q.population >= 10 && q.population <= 1000)) e.push('population must be a whole number from 10 to 1000');
    for (const k of ['base_rate', 'sensitivity', 'false_positive_rate']) if (!isProb(q[k])) e.push(`${k} must be a probability from 0 to 1 (for example 0.05)`);
    if (isProb(q.base_rate) && !(q.base_rate > 0 && q.base_rate < 1)) e.push('base_rate must be above 0 and below 1');
    if (typeof q.ask !== 'string' || !q.ask) e.push('ask must be the question, for example "Of the people who test positive, how many really have it?"');
    if (!e.length) {
      const sick = q.population * q.base_rate;
      if (Math.abs(sick - Math.round(sick)) > 1e-6) e.push(`population × base_rate must be a whole number of people (it is ${sick})`);
      else if (bayesAnswer(q) < 1) e.push('no one tests positive who has it: raise the population, base_rate or sensitivity');
    }
    return e;
  },
  shortNumbers: true,
  hidden: (q) => (validRates(q) ? [bayesAnswer(q)] : []),
  shown: (q) => [q.ask],
  render(q, ctx) {
    if (!ctx.revealed) return h('div', h('p.ask', q.ask), h('p.hint', 'Write one whole number.'));
    const answer = bayesAnswer(q);
    return h('div',
      h('p.ask.muted', q.ask),
      h('p.big.right', `${fmt(answer)} of the ${fmt(bayesCounts(q).tp + bayesCounts(q).fp)} positives`),
      bandTable(answer),
      h('p.hint', 'Right for the pass mark: 3 points. The other point is bonus.'),
      iconArray(q),
      h('p.arith', arithmetic(q)));
  },
  answerText: (q) => {
    const c = bayesCounts(q);
    return `${fmt(c.tp)} (of ${fmt(c.tp + c.fp)} positives; 3 points: ${rangeText(bayesBands(c.tp)[0].range)})`;
  },
  speech: (q) => `${q.prompt} ${q.ask} Write one whole number.`,
};

function validRates(q) {
  return Number.isInteger(q.population) && ['base_rate', 'sensitivity', 'false_positive_rate'].every((k) => isProb(q[k]));
}

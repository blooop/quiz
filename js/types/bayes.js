import { h, pickState } from '../dom.js';
import { s } from '../svg.js';

// Natural-frequency Bayes (research §9): a test with known error rates and a population.
// Of the people who test positive, how many really have it? Players pick one of five rough
// shares, so nobody needs a calculator or paper. The engine computes the right one from the
// inputs, so an arithmetic slip by a writer cannot reach the table.
const fmt = (n) => Number(n).toLocaleString('en-GB');

// The four groups of people, rounded to whole people.
export function bayesCounts(q) {
  const sick = Math.round(q.population * q.base_rate);
  const tp = Math.round(sick * q.sensitivity);
  const fn = sick - tp;
  const well = q.population - sick;
  const fp = Math.round(well * q.false_positive_rate);
  return { sick, well, tp, fn, fp, tn: well - fp };
}

// The share of the positives that are right, and the fixed menu of answers with the range
// that each one covers. A share in a gap between two ranges would be a trick question.
export const bayesShare = (q) => { const c = bayesCounts(q); return c.tp / (c.tp + c.fp); };
export const SHARES = [
  ['Nearly all of them', 0.92, 1],
  ['Most of them', 0.65, 0.82],
  ['About half of them', 0.44, 0.56],
  ['About 1 in 4', 0.2, 0.3],
  ['About 1 in 10', 0, 0.14],
];
export const shareIndex = (q) => SHARES.findIndex(([, lo, hi]) => bayesShare(q) >= lo && bayesShare(q) <= hi);

const isProb = (p) => typeof p === 'number' && p >= 0 && p <= 1;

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

// The counts behind the answer, in words.
function arithmetic(q) {
  const c = bayesCounts(q);
  return `${fmt(c.sick)} of the ${fmt(q.population)} have it, and the test finds ${fmt(c.tp)} of them. ` +
    `It also flags ${fmt(c.fp)} of the ${fmt(c.well)} who do not have it. ` +
    `So ${fmt(c.tp)} of the ${fmt(c.tp + c.fp)} positives are right.`;
}

export default {
  revealFigure: true, // every person as a square
  label: 'Test results',
  how: 'No sums needed: a rough idea is enough. Hold up the number of fingers for your answer.',
  validate(q) {
    const e = [];
    if (!(Number.isInteger(q.population) && q.population >= 10 && q.population <= 1000)) e.push('population must be a whole number from 10 to 1000');
    for (const k of ['base_rate', 'sensitivity', 'false_positive_rate']) if (!isProb(q[k])) e.push(`${k} must be a probability from 0 to 1 (for example 0.05)`);
    if (isProb(q.base_rate) && !(q.base_rate > 0 && q.base_rate < 1)) e.push('base_rate must be above 0 and below 1');
    if (typeof q.ask !== 'string' || !q.ask) e.push('ask must be the question, for example "Of the people who test positive, how many really have it?"');
    if (!e.length) {
      const sick = q.population * q.base_rate;
      if (Math.abs(sick - Math.round(sick)) > 1e-6) e.push(`population × base_rate must be a whole number of people (it is ${sick})`);
      else if (bayesCounts(q).tp < 1) e.push('no one tests positive who has it: raise the population, base_rate or sensitivity');
      else if (shareIndex(q) < 0) e.push(`the share of positives that are right (${bayesShare(q).toFixed(2)}) falls between two of the answers: change a rate (${SHARES.map(([t, lo, hi]) => `${t}: ${lo} to ${hi}`).join('; ')})`);
    }
    return e;
  },
  shown: (q) => [q.ask],
  render(q, ctx) {
    const right = shareIndex(q);
    const options = h('ol.options.shares', SHARES.map(([text], i) => {
      const st = pickState(ctx, i, i === right);
      return h('li.option' + st.cls, st.attrs, h('span.letter', i + 1), h('span', text));
    }));
    if (!ctx.revealed) return h('div', h('p.ask', q.ask), options);
    return h('div', h('p.ask.muted', q.ask), options, iconArray(q), h('p.arith', arithmetic(q)));
  },
  pick: (q) => ({ n: SHARES.length, answer: shareIndex(q) }),
  answerText(q) {
    const c = bayesCounts(q);
    return `${shareIndex(q) + 1}. ${SHARES[shareIndex(q)][0]} (${fmt(c.tp)} of ${fmt(c.tp + c.fp)})`;
  },
  speech: (q) => [q.prompt, q.ask, ...SHARES.map(([text], i) => `${i + 1}: ${text}.`)].join(' '),
};

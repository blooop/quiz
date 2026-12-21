import { h } from '../dom.js';

// Confidence round: players write a low-high range they are `confidence` sure of.
// The score rewards calibration (hitting about the expected share), not accuracy.
const fmt = (n) => Number(n).toLocaleString('en-GB');
const withUnit = (n, q) => (q.unit ? `${fmt(n)} ${q.unit}` : fmt(n));
const level = (round) => Math.round((round?.confidence ?? 0.9) * 100);

// Points for each hit count: 3 at the expected number of hits, one less per hit away.
export function calibrationTable(n, confidence) {
  const target = Math.round(n * confidence);
  return Array.from({ length: n + 1 }, (_, hits) => ({ hits, points: Math.max(0, 3 - Math.abs(hits - target)) }))
    .filter((row) => row.points > 0 || row.hits === 0);
}

export default {
  label: 'Confidence',
  how: 'Write a low and a high: a range you are sure holds the answer.',
  validate(q) {
    return typeof q.answer === 'number' ? [] : ['answer must be a number'];
  },
  hidden: (q) => [q.answer],
  render(q, ctx) {
    if (!ctx.revealed) return h('p.hint', `Write a low and a high: a range you are ${level(ctx.round)}% sure holds the answer.`);
    return h('div',
      h('p.big.right', withUnit(q.answer, q)),
      h('p.how', 'Inside your range? Tick it on your paper.'));
  },
  answerText: (q) => withUnit(q.answer, q),
  speech: (q, ctx) => `${q.prompt} Write a low and a high, ${level(ctx.round)} percent sure.`,
  // Shown after the round's last question.
  roundEnd(round, n) {
    const c = round.confidence ?? 0.9;
    const target = Math.round(n * c);
    const rows = calibrationTable(n, c);
    return h('div',
      h('p.how', `Count your ticks. With ranges ${level(round)}% sure, about ${target} of ${n} should hold the answer.`),
      h('table.calib',
        h('thead', h('tr', h('th', 'Ticks'), h('th', 'Points'))),
        h('tbody', rows.filter((r) => r.points > 0).reverse().map((r) =>
          h('tr' + (r.hits === target ? '.best' : ''), h('td', String(r.hits)), h('td', String(r.points)))))),
      h('p.hint', `Fewer ticks: your ranges were too narrow, so you were overconfident. Most people are. ` +
        (target < n ? `All ${n}: your ranges were wider than they needed to be.` : '')),
      h('p.hint', 'These points are separate from the pass mark.'));
  },
};

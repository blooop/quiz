#!/usr/bin/env node
// Trial a quiz (or the benchmark) on a panel of agents.
//
//   node tools/trial.mjs sheet <quiz.yaml> [--blind] [--only id,id]   > sheet.yaml
//       Write the panel's question sheet: no answers, no explanations. --blind gives
//       the options only (choice and bluff), for the leak test.
//   node tools/trial.mjs sheet <quiz.yaml> --predict   > sheet.yaml
//       Questions with their answers; the panel predicts the share of adults who get each right.
//   Every sheet gives neutral ids (q1, q2 …; blind: b1, b2 …), so an id never hints at a topic.
//   node tools/trial.mjs score <quiz.yaml> <reply.yaml> ... [--only id,id]
//       Score panel replies (PANEL.md format; a reply holds full or blind answers,
//       matched by item id). Prints per-question results and flags; for questions
//       with a `human` block, compares the panel with the measured human results.
import { readFileSync } from 'node:fs';
import { load, dump } from '../vendor/js-yaml.mjs';
import { shuffled } from '../js/rng.js';
import { typeOf as questionType } from '../js/game.js';
import { fermiBands, fermiPoints } from '../js/types/fermi.js';
import { bayesAnswer, bayesBands, bayesPoints } from '../js/types/bayes.js';
import { FLAWS } from '../js/types/flaw.js';
import { placeAnswer, placePoints } from '../js/types/timeline.js';
import { gridAnswer, gridPoints, view, setLand, ringAt, ringSize } from '../js/types/map.js';
import { isPictureMystery, pictureStepCount, revealMode } from '../js/types/picture.js';
import * as chart from '../js/types/chart.js';
import { TYPES } from '../js/types/index.js';

const [cmd, quizPath, ...rest] = process.argv.slice(2);
if (!['sheet', 'score'].includes(cmd) || !quizPath) {
  console.error('usage: node tools/trial.mjs sheet <quiz.yaml> [--blind] | score <quiz.yaml> <reply.yaml> ...');
  process.exit(2);
}
const quiz = load(readFileSync(quizPath, 'utf8'));
setLand(JSON.parse(readFileSync(new URL('../assets/land.json', import.meta.url), 'utf8'))); // silhouettes
const TRIAL_SEED = 'trial';
const tctx = { seed: TRIAL_SEED };
const typeOfQ = (q) => questionType(quiz, q);
const LETTERS = 'ABCDEFGHIJ';
const isPicObj = (it) => it != null && typeof it === 'object';
const pic = (im) => `(picture: ${im.alt})`;
const isSil = (q) => q.outline != null;
const pts = (list) => list.map(([x, y]) => `(${x}, ${y})`).join(', ');

// The option list the panel sees, in a fixed shuffled order (so position does not leak).
function options(q, type) {
  switch (type) {
    case 'choice': return q.image_options ? shuffled(q.image_options, `trial|${q.id}`).map(pic) : shuffled(q.options, `trial|${q.id}`);
    case 'mystery': return q.options ? shuffled(q.options, `trial|${q.id}`) : null; // written guess, or pick
    case 'compare': {
      const at = (p) => `${Math.round(p.x * 100)}% across, ${Math.round(p.y * 100)}% down`;
      return q.markers.map((m) => (m.a ? `marker on A at ${at(m.a)}; on B at ${at(m.b)}` : `marker at ${at(m)}`));
    }
    case 'chart':
      if (chart.mode(q) === 'next') return chart.shapes(q, TRIAL_SEED).map((sh) => `the line goes on through ${pts(sh.points)}`);
      return q.options ? chart.order(q, TRIAL_SEED).map(String) : null;
    case 'bluff': return shuffled([q.answer, ...q.bluffs], `trial|${q.id}`);
    case 'timeline': return q.options?.map(String) ?? null; // place three: written answer
    case 'map': if (isSil(q)) return q.options ? shuffled(q.options, `trial|${q.id}`) : null;
      return q.pins?.map((p) => `${p.lat.toFixed(2)}, ${p.lon.toFixed(2)}`) ?? null; // grid: written square
    case 'flaw': return FLAWS.map(([, name, def]) => `${name}: ${def}`);
    default: return null;
  }
}
const rightOption = (q, type) => {
  const opts = options(q, type);
  if (type === 'choice' && q.image_options) return shuffled(q.image_options, `trial|${q.id}`).findIndex((o) => o.src === q.answer) + 1;
  if (type === 'choice' || type === 'mystery') return opts.indexOf(q.answer) + 1;
  if (type === 'compare') return q.answer;
  if (type === 'chart') return chart.rightIndex(q, TRIAL_SEED) + 1;
  if (type === 'map' && isSil(q)) return opts.indexOf(q.answer) + 1;
  if (type === 'bluff') return opts.indexOf(q.answer) + 1;
  if (type === 'timeline') return q.options.indexOf(q.answer) + 1;
  if (type === 'map') return q.pins.findIndex((p) => p.name === q.answer) + 1;
  if (type === 'flaw') return FLAWS.findIndex(([k]) => k === q.answer) + 1;
};
// The lon/lat bounds of a grid map's view (outline: equirectangular; streets: mercator).
function gridBounds(q) {
  const { proj, box: [vx, vy, vw, vh] } = view(q);
  const inv = q.basemap === 'streets'
    ? (x, y) => [(x / proj.n) * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / proj.n))) * 180) / Math.PI]
    : (x, y) => [x / Math.cos((((q.region[1] + q.region[3]) / 2) * Math.PI) / 180), -y];
  const [w, n] = inv(vx, vy), [e, s2] = inv(vx + vw, vy + vh);
  return { w: +w.toFixed(2), e: +e.toFixed(2), s: +s2.toFixed(2), n: +n.toFixed(2) };
}
const chance = (q, type) => (type === 'mythfact' || type === 'confidence' ? 0.5 : options(q, type) ? 1 / options(q, type).length : 0);

// The new visual forms answer through their own type module (same seed as the sheet).
const ownAnswer = (q, type) => (type === 'choice' && q.image_options) || (type === 'mystery' && (q.options || isPictureMystery(q)))
  || type === 'compare' || type === 'chart' || (type === 'map' && isSil(q)) || (type === 'order' && q.items.some(isPicObj));
function answerText(q, type) {
  if (ownAnswer(q, type)) return TYPES[type].answerText(q, tctx);
  if (type === 'mythfact') return q.answer === 'fact' ? 'true' : 'false';
  if (type === 'confidence') return String(q.answer);
  if (type === 'order') return q.items.join(' → ');
  if (type === 'map') return q.grid ? gridAnswer(q) : q.answer;
  if (type === 'bayes') return String(bayesAnswer(q));
  if (type === 'flaw') return `${rightOption(q, type)}: ${FLAWS[rightOption(q, type) - 1][1]}`;
  if (type === 'timeline' && q.events_to_place) return placeAnswer(q, TRIAL_SEED).split('').map((l, i) => `${i + 1} ${l}`).join(', ');
  return String(q.answer);
}

// Neutral sheet ids, recomputed by score: q<n> by position in the quiz, b<n> among blind items.
const blindable = (q) => ['choice', 'bluff'].includes(typeOfQ(q));
const sheetId = new Map();
quiz.questions.forEach((q, i) => sheetId.set(`q${i + 1}`, q.id));
quiz.questions.filter(blindable).forEach((q, i) => sheetId.set(`b${i + 1}`, q.id));
const neutralId = (q, blind) => (blind ? `b${quiz.questions.filter(blindable).indexOf(q) + 1}` : `q${quiz.questions.indexOf(q) + 1}`);

function sheetItem(q, blind, predict) {
  const type = typeOfQ(q);
  const item = { id: neutralId(q, blind), type, mode: predict ? 'predict' : blind ? 'blind' : 'full' };
  if (!blind) item.question = q.prompt;
  if (!blind && q.image?.alt && q.image.show !== 'reveal') item.picture = `(the players see a picture: ${q.image.alt})`;
  if (type === 'mystery' && isPictureMystery(q)) {
    const start = { zoom: 'starts zoomed in', blur: 'starts blurred', pixelate: 'starts in big pixels' }[revealMode(q)];
    item.picture = `(the players see a picture that ${start} and gets clearer in ${pictureStepCount(q)} steps; the whole picture: ${q.image.alt})`;
    item.how = `The panel sees the whole picture at once, so answer as if at the last step.${q.options ? ' Pick an option number.' : ' Write a name.'}`;
  }
  if (type === 'compare') {
    item.pictures = q.images.map((im, i) => `${q.find === 'error' ? '' : `${LETTERS[i]}: `}${im.alt}${im.label ? ` (label: ${im.label})` : ''}`);
    item.how = q.find === 'error' ? 'Which marker sits on the mistake? Write its number.' : 'Which marker shows the difference that matters? Write its number.';
  }
  if (type === 'chart') {
    item.chart = chartSummaryFor(q);
    if (chart.numeric(q) && q.unit) item.unit = q.unit;
    if (chart.mode(q) === 'correlation' && !q.options) {
      item.how = 'Write r, from -1 to 1. Within 0.1 of the real r scores 3 points; within 0.2 scores 1.';
      if (predict) { const b = chart.rBands(chart.chartR(q))[0]; item.counts_as_right = `any answer from ${b.lo} to ${b.hi}`; }
    }
    if (chart.numeric(q) && predict) {
      const [lo, hi] = q.range ?? [q.answer / 1.25, q.answer * 1.25];
      item.counts_as_right = `any answer from ${+lo.toPrecision(3)} to ${+hi.toPrecision(3)}`;
    }
  }
  if (type === 'map' && isSil(q)) {
    const ring = ringAt(q.outline.lon, q.outline.lat);
    const size = ring ? ringSize(ring) : null;
    item.picture = `(the players see the outline of one land mass${q.rotate ? `, turned ${q.rotate}° from north-up` : ', north-up'}${size ? `, about ${size.w} km wide by ${size.h} km tall` : ''})`;
  }
  if (type === 'timeline' && !blind) item.known_events = q.events.map((e) => `${e.year}: ${e.label}`);
  if (type === 'mystery') item.clues = q.clues;
  if (type === 'order') item.items = shuffled(q.items, `trial|${q.id}`).map((it, i) => `${LETTERS[i]}: ${isPicObj(it) ? `${pic(it)}${it.caption ? ` ${it.caption}` : ''}` : it}`);
  if (type === 'number' && q.unit) item.unit = q.unit;
  if (type === 'number' && predict) {
    const [lo, hi] = q.range ?? [q.answer / 1.25, q.answer * 1.25];
    item.counts_as_right = `any answer from ${+lo.toPrecision(3)} to ${+hi.toPrecision(3)}`;
  }
  if (type === 'fermi') {
    if (q.unit) item.unit = q.unit;
    if (q.steps) item.hints = q.steps;
    item.how = 'Write one number. Within 2 times of the answer scores 3 points; within 10 times 2; within 100 times 1.';
    if (predict) item.counts_as_right = `any answer from ${fermiBands(q.answer)[0].lo} to ${fermiBands(q.answer)[0].hi}`;
  }
  if (type === 'bayes') {
    item.ask = q.ask;
    item.how = 'Write one whole number (a count, not a percentage). Within 10% of the answer scores 3 points; within 25% scores 1.';
    if (predict) { const [lo, hi] = bayesBands(bayesAnswer(q))[0].range; item.counts_as_right = `any answer from ${lo} to ${hi}`; }
  }
  if (type === 'timeline' && q.events_to_place) {
    const pins = [...q.events_to_place].sort((a, b) => a.year - b.year);
    item.pins = pins.map((e, i) => `${i + 1}: ${e.year}`);
    item.events_to_place = shuffled(q.events_to_place, `${TRIAL_SEED}|${q.id}`).map((e, i) => `${LETTERS[i]}: ${e.label}`);
    item.how = 'Write the letter for each pin in pin order, for example B A C. Right means all three.';
    if (predict) item.counts_as_right = 'all three pins right';
  }
  if (type === 'map' && q.grid) {
    const b = gridBounds(q);
    item.grid = `The map spans longitude ${b.w} to ${b.e} and latitude ${b.s} to ${b.n}. It is cut into ${q.grid[0]} equal columns, A to ${LETTERS[q.grid[0] - 1]} from west to east, and ${q.grid[1]} equal rows, 1 to ${q.grid[1]} from north to south.`;
    item.how = 'Write a square, for example C4. The right square scores 3, a square next to it 2, two away 1.';
    if (predict) item.counts_as_right = 'the right square only';
  }
  const opts = options(q, type);
  if (opts) item.options = opts.map((o, i) => `${i + 1}: ${o}`);
  if (predict) item.correct_answer = answerText(q, type);
  return item;
}

const chartSummaryFor = (q) => chart.chartSummary(q);

function isRight(q, type, answer) {
  const a = String(answer ?? '').trim().toLowerCase();
  // Myth or fact: the answer is myth or fact (or true or false). Players also say how sure
  // they are; the panel's own confidence covers that, so a trailing level ("myth 70") is ignored.
  if (type === 'mythfact') { const w = a.replace(/\s*\d+\s*%?$/, ''); return (w === 'true' ? 'fact' : w === 'false' ? 'myth' : w) === q.answer; }
  if (type === 'confidence') return a === String(q.answer);
  if (options(q, type)) return Number.parseInt(a, 10) === rightOption(q, type);
  if (type === 'order') {
    const shown = shuffled(q.items, `trial|${q.id}`);
    return a.replace(/[^a-j]/g, '') === q.items.map((it) => LETTERS[shown.indexOf(it)]).join('').toLowerCase();
  }
  if (type === 'number') {
    const n = Number(String(answer).replace(/[, ]/g, ''));
    const [lo, hi] = q.range ?? [q.answer / 1.25, q.answer * 1.25];
    return n >= lo && n <= hi;
  }
  if (type === 'chart' && chart.numeric(q)) {
    const n = Number(String(answer).replace(/[, ]/g, ''));
    const [lo, hi] = q.range ?? [q.answer / 1.25, q.answer * 1.25];
    return n >= lo && n <= hi;
  }
  if (type === 'chart' && chart.mode(q) === 'correlation') return chart.rPoints(answer, chart.chartR(q)) === 3;
  if (type === 'map' && isSil(q)) return a.length > 2 && (q.answer.toLowerCase().includes(a) || a.includes(q.answer.toLowerCase()));
  if (type === 'fermi') return fermiPoints(String(answer).replace(/[, ]/g, ''), q.answer) === 3;
  if (type === 'bayes') return bayesPoints(String(answer).replace(/[, ]/g, ''), bayesAnswer(q)) === 3;
  if (type === 'timeline' && q.events_to_place) return placePoints(answer, placeAnswer(q, TRIAL_SEED)) === 3;
  if (type === 'map' && q.grid) return gridPoints(answer, gridAnswer(q)) === 3;
  if (type === 'mystery') return a.length > 2 && (q.answer.toLowerCase().includes(a) || a.includes(q.answer.toLowerCase()));
  return false;
}

const onlyArg = rest.indexOf('--only');
const only = onlyArg >= 0 ? new Set(rest[onlyArg + 1].split(',')) : null;
if (onlyArg >= 0) rest.splice(onlyArg, 2);

if (cmd === 'sheet') {
  const blind = rest.includes('--blind'), predict = rest.includes('--predict');
  const items = quiz.questions
    .filter((q) => (!blind || blindable(q)) && (!only || only.has(q.id)))
    .map((q) => sheetItem(q, blind, predict));
  process.stdout.write(dump({ sheet: quiz.title, mode: predict ? 'predict' : blind ? 'blind' : 'full', items }, { lineWidth: 120 }));
  process.exit(0);
}

// ---- score ----
if (only) quiz.questions = quiz.questions.filter((q) => only.has(q.id));
const replies = rest.map((f) => load(readFileSync(f, 'utf8')));
const full = new Map(), blindMap = new Map(), predicted = new Map(); // id -> [...]
for (const r of replies) {
  for (const raw of r.answers ?? r.items ?? []) {
    const a = { ...raw, id: sheetId.get(String(raw.id)) ?? raw.id }; // neutral sheet id -> question id
    const q = quiz.questions.find((x) => x.id === a.id);
    if (!q) continue;
    const target = r.mode === 'blind' ? blindMap : r.mode === 'predict' ? predicted : full;
    if (!target.has(a.id)) target.set(a.id, []);
    target.get(a.id).push(a);
  }
}
const pct = (x) => (x == null ? '  —' : `${Math.round(x * 100)}%`.padStart(4));
const rows = [];
for (const q of quiz.questions) {
  const type = typeOfQ(q);
  const f = full.get(q.id) ?? [], b = blindMap.get(q.id) ?? [];
  const right = f.length ? f.filter((a) => isRight(q, type, a.answer)).length / f.length : null;
  const conf = f.length ? f.reduce((s, a) => s + Number(a.confidence) / 100, 0) / f.length : null;
  const blindHit = b.length ? b.filter((a) => isRight(q, type, a.answer)).length / b.length : null;
  // Confidence of the blind panellists who found the answer: a real leak makes them sure.
  const blindRight = b.filter((a) => isRight(q, type, a.answer));
  const blindConf = blindRight.length ? blindRight.reduce((s, a) => s + Number(a.confidence) / 100, 0) / blindRight.length : 0;
  const answers = new Set(f.map((a) => String(a.answer).trim().toLowerCase()));
  const flags = [];
  // A leak: most blind panellists find the answer AND are fairly sure. Hits at low
  // confidence mean the panel recognises the topic from the options, which people at the
  // table cannot do.
  if (blindHit != null && b.length >= 3 && blindHit - chance(q, type) >= 0.4 && blindConf >= 0.6) flags.push('LEAK? options alone point to the answer');
  else if (blindHit != null && b.length >= 3 && blindHit - chance(q, type) >= 0.4) flags.push('topic known from options (low confidence; not a leak)');
  if (f.length >= 3 && answers.size > 1 && conf >= 0.75 && right > 0 && right < 1) flags.push('AMBIGUOUS? confident panel split');
  if (right === 1 && conf >= 0.95) flags.push('EASY for the panel');
  const p = predicted.get(q.id) ?? [];
  const pred = p.length ? p.reduce((s, a) => s + Number(a.predicted_correct) / 100, 0) / p.length : null;
  rows.push({ q, type, n: f.length, right, conf, blindHit, pred, flags, human: q.human });
}
console.log('id'.padEnd(26), 'panel right', 'conf', 'blind', 'predicted', 'human', ' flags');
for (const r of rows) {
  console.log(r.q.id.padEnd(26), pct(r.right).padStart(11), pct(r.conf), pct(r.blindHit).padStart(5), pct(r.pred).padStart(9), pct(r.human?.correct).padStart(5), ' ', r.flags.join('; '));
}
const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
const corr = (xs, ys) => {
  const mx = mean(xs), my = mean(ys);
  const sd = (v, m) => Math.sqrt(mean(v.map((x) => (x - m) ** 2)));
  const r = mean(xs.map((x, i) => (x - mx) * (ys[i] - my))) / (sd(xs, mx) * sd(ys, my));
  return Number.isFinite(r) ? r.toFixed(2) : 'n/a (no spread)';
};
const withPred = rows.filter((r) => r.human && r.pred != null);
if (withPred.length >= 3) {
  console.log(`\npredicted share right vs human share right (${withPred.length} questions):`);
  console.log(`  predicted on average: ${pct(mean(withPred.map((r) => r.pred)))}, humans: ${pct(mean(withPred.map((r) => r.human.correct)))}`);
  console.log(`  correlation: ${corr(withPred.map((r) => r.pred), withPred.map((r) => r.human.correct))}`);
  const mae = mean(withPred.map((r) => Math.abs(r.pred - r.human.correct)));
  console.log(`  mean error: ${Math.round(mae * 100)} points`);
}
const withHuman = rows.filter((r) => r.human && r.right != null);
if (withHuman.length >= 3) {
  const xs = withHuman.map((r) => r.right), ys = withHuman.map((r) => r.human.correct);
  const mean = (v) => v.reduce((s, x) => s + x, 0) / v.length;
  const mx = mean(xs), my = mean(ys);
  const cov = mean(xs.map((x, i) => (x - mx) * (ys[i] - my)));
  const sd = (v, m) => Math.sqrt(mean(v.map((x) => (x - m) ** 2)));
  const r = cov / (sd(xs, mx) * sd(ys, my) || NaN);
  const cs = withHuman.map((r) => r.conf), cm = mean(cs);
  const rc = mean(cs.map((c, i) => (c - cm) * (ys[i] - my))) / (sd(cs, cm) * sd(ys, my) || NaN);
  console.log(`\nbenchmark (${withHuman.length} questions with human results):`);
  console.log(`  humans right on average:      ${pct(my)}`);
  console.log(`  panel right on average:       ${pct(mx)}`);
  console.log(`  panel confidence on average:  ${pct(cm)}`);
  console.log(`  correlation, panel right vs human right:      ${Number.isFinite(r) ? r.toFixed(2) : 'n/a (no spread)'}`);
  console.log(`  correlation, panel confidence vs human right: ${Number.isFinite(rc) ? rc.toFixed(2) : 'n/a (no spread)'}`);
}

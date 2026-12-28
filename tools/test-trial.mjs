#!/usr/bin/env node
// Tests for tools/trial.mjs: sheets carry no answers, scoring flags leaks and ease.
// Run: node tools/test-trial.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { load, dump } from '../vendor/js-yaml.mjs';

const root = join(dirname(new URL(import.meta.url).pathname), '..');
const dir = mkdtempSync(join(tmpdir(), 'trial-'));
const refs = [{ title: 'a', url: 'https://example.org/a' }, { title: 'b', url: 'https://example.org/b' }];
const quiz = { title: 't', rounds: [{ id: 'c', title: 'c', type: 'choice' }, { id: 'm', title: 'm', type: 'mythfact' }], questions: [
  { id: 'q1', round: 'c', prompt: 'Which?', options: ['Alpha', 'Bravo', 'Charlie'], answer: 'Bravo', explanation: 'SECRET-EXPLANATION', references: refs, human: { correct: 0.3 } },
  { id: 'q2', round: 'm', prompt: 'Sky is green.', answer: 'myth', explanation: 'x', references: refs, human: { correct: 0.9 } },
  { id: 'q3', round: 'c', prompt: 'Which two?', options: ['A', 'B', 'C'], answer: 'C', explanation: 'x', references: refs, human: { correct: 0.6 } },
] };
const qp = join(dir, 'quiz.yaml');
writeFileSync(qp, dump(quiz));
const run = (...a) => execFileSync('node', [join(root, 'tools/trial.mjs'), ...a], { encoding: 'utf8' });

const sheet = run('sheet', qp);
assert.ok(!sheet.includes('SECRET-EXPLANATION') && !/answer:/.test(sheet), 'the sheet holds no answers or explanations');
const opts = load(sheet).items[0].options;
const right = opts.findIndex((o) => o.endsWith('Bravo')) + 1;

const blindSheet = load(run('sheet', qp, '--blind'));
assert.ok(blindSheet.items.every((i) => !('question' in i)), 'blind items hide the question');
assert.ok(blindSheet.items.every((i) => /^b\d+$/.test(i.id)) && load(sheet).items.every((i) => /^q\d+$/.test(i.id)), 'sheets use neutral ids');

const reply = (name, mode, answers) => { const p = join(dir, `${name}-${mode}.yaml`); writeFileSync(p, dump({ panelist: name, mode, answers })); return p; };
const files = ['A', 'B', 'C'].flatMap((n) => [
  reply(n, 'full', [{ id: 'q1', answer: right, confidence: 99 }, { id: 'q2', answer: 'false', confidence: 99 }, { id: 'q3', answer: 1, confidence: 60 }]),
  reply(n, 'blind', [{ id: 'q1', answer: right, confidence: 90 }]),
]);
const out = run('score', qp, ...files);
assert.match(out, /q1.*LEAK\?/, 'blind panel finds q1 every time: leak flag');
assert.match(out, /q2.*EASY/, 'unanimous and certain: easy flag');
assert.match(out, /benchmark \(3 questions/, 'compares with human results');

// Myth or fact: the trial answer stays MYTH or FACT (true or false also works); the "how
// sure" part is the panel's own confidence, so the sheet asks for no level and a trailing
// level in the answer is ignored.
{
  const mItem = load(sheet).items[1];
  assert.equal(mItem.type, 'mythfact');
  assert.ok(!('options' in mItem) && !/\d+%/.test(JSON.stringify(mItem)), 'mythfact sheet item: no grid, no levels');
  const scoreWith = (answer) => run('score', qp, ...['A', 'B', 'C'].map((n) => reply(`${n}m${String(answer).replace(/\W/g, '')}`, 'full', [{ id: 'q2', answer, confidence: 99 }])));
  for (const a of ['MYTH', 'myth', 'false', 'MYTH 70', 'myth 100%']) assert.match(scoreWith(a), /q2\s+100%/, `"${a}" is right for a myth`);
  for (const a of ['FACT', 'true', 'FACT 90']) assert.match(scoreWith(a), /q2\s+0%/, `"${a}" is wrong for a myth`);
}

// New formats: fermi, bayes, flaw, place three, grid map.
{
  const nq = { title: 'n', rounds: [{ id: 'r', title: 'r', mix: ['fermi', 'bayes', 'flaw', 'timeline', 'map'].map((kind) => ({ kind, count: 1 })) }], questions: [
    { id: 'f', type: 'fermi', prompt: 'How many?', answer: 10000, unit: 'things', steps: ['Hint one.', 'Hint two.'], explanation: 'x', references: refs },
    { id: 'b', type: 'bayes', prompt: 'Imagine a test.', ask: 'How many really have it?', population: 1000, base_rate: 0.01, sensitivity: 0.9, false_positive_rate: 0.05, explanation: 'x', references: refs },
    { id: 'w', type: 'flaw', prompt: 'Storks bring babies.', answer: 'confounding', explanation: 'x', references: refs },
    { id: 't', type: 'timeline', prompt: 'Place them.', events: [{ year: 1200, label: 'Known' }], events_to_place: [{ label: 'Pa', year: 1400 }, { label: 'Pb', year: 1600 }, { label: 'Pc', year: 1800 }], explanation: 'x', references: refs },
    { id: 'g', type: 'map', prompt: 'Which square?', grid: [8, 5], region: [-10, 36, 30, 60], answer: { lat: 48.3, lon: 6.2 }, explanation: 'x', references: refs },
  ] };
  const np = join(dir, 'new.yaml');
  writeFileSync(np, dump(nq));
  const sh = run('sheet', np);
  assert.ok(!/answer:|counts_as_right/.test(sh), 'new formats: the plain sheet holds no answers');
  const items = load(sh).items;
  assert.equal(items[2].options.length, 6, 'flaw: the six-flaw menu');
  assert.deepEqual(items[3].pins, ['1: 1400', '2: 1600', '3: 1800'], 'place three: pins by year');
  assert.match(items[4].grid, /8 equal columns, A to H/, 'grid: the panel gets the grid');
  const pred = load(run('sheet', np, '--predict')).items;
  assert.equal(pred[0].counts_as_right, 'any answer from 5000 to 20000', 'fermi: the 3-point band');
  assert.equal(pred[1].counts_as_right, 'any answer from 9 to 9', 'bayes: the 3-point band');
  assert.equal(pred[1].correct_answer, '9');
  assert.equal(pred[2].correct_answer, '1: Confounding');
  const placeRight = pred[3].correct_answer.replace(/[^A-C]/g, '');
  const rightSquare = pred[4].correct_answer;
  assert.match(rightSquare, /^[A-H][1-5]$/);
  const swap = placeRight[1] + placeRight[0] + placeRight[2];
  const ans = (good) => [
    { id: 'q1', answer: good ? '12,000' : 100000, confidence: 60 },
    { id: 'q2', answer: good ? 9 : 50, confidence: 60 },
    { id: 'q3', answer: good ? 1 : 2, confidence: 60 },
    { id: 'q4', answer: good ? placeRight.split('').join(' ') : swap, confidence: 60 },
    { id: 'q5', answer: good ? rightSquare.toLowerCase() : 'A1', confidence: 60 }];
  const nf = [reply('N1', 'full', ans(true)), reply('N2', 'full', ans(true)), reply('N3', 'full', ans(false)), reply('N4', 'full', ans(false))];
  const nout = run('score', np, ...nf);
  for (const id of ['f', 'b', 'w', 't', 'g']) assert.match(nout, new RegExp(`^${id}\\s+50%`, 'm'), `${id}: right answers scored right, wrong ones wrong`);
}
// Visual formats: picture mystery, picture options, picture order, compare, chart (4 modes), silhouette.
{
  const img = (n, alt = `A drawing number ${n}`) => ({ src: `img/p${n}.webp`, alt, credit: 'CC0 test' });
  const pts = [[1, 1.2], [2, 1.9], [3, 3.3], [4, 3.8], [5, 5.4], [6, 5.7], [7, 7.4], [8, 7.9]];
  const line = { kind: 'line', x_title: 'Year', y_title: 'Widgets (millions)', series: [{ label: 'Widgets', points: [[1900, 5], [1950, 30], [2000, 75]] }] };
  const vq = { title: 'v', rounds: [{ id: 'r', title: 'r', mix: ['mystery', 'picture', 'order', 'compare', 'chart', 'map'].map((kind) => ({ kind, count: 1 })) }], questions: [
    { id: 'zoom', type: 'mystery', prompt: 'What is it?', answer: 'Gearbox', image: img(1, 'Cogs and a dial'), zoom_steps: [{ x: 0.3, y: 0.4, scale: 8 }, { x: 0.4, y: 0.4, scale: 4 }, { x: 0.5, y: 0.5, scale: 2 }] },
    { id: 'blur', type: 'mystery', prompt: 'Which flower?', answer: 'Sunpetal', options: ['Moonbell', 'Sunpetal', 'Starweed'], image: img(2, 'A yellow flower'), reveal: 'blur', reveal_steps: 4 },
    { id: 'picopts', type: 'choice', prompt: 'Which leaf?', image_options: [1, 2, 3, 4].map((n) => ({ ...img(n, `Leaf shape ${n}`), caption: `SECRETCAP${n}` })), answer: 'img/p3.webp' },
    { id: 'porder', type: 'order', prompt: 'Oldest first.', items: [1, 2, 3].map((n) => ({ ...img(n, `Device look ${n}`), caption: `Device ${n}` })), labels: ['SECRETYEAR1', 'SECRETYEAR2', 'SECRETYEAR3'] },
    { id: 'cmp', type: 'compare', prompt: 'Which marker?', images: [{ ...img(1, 'Town plan'), label: 'Then' }, { ...img(2, 'Same town later'), label: 'Now' }], aligned: true, markers: [{ x: 0.2, y: 0.5, note: 'SECRETNOTE' }, { x: 0.5, y: 0.5 }, { x: 0.8, y: 0.5 }], answer: 1 },
    { id: 'read', type: 'chart', prompt: 'How many in 1950?', ...line, answer: 30, unit: 'million', range: [28, 32] },
    { id: 'myst', type: 'chart', prompt: 'What does it measure?', ...line, mode: 'mystery', options: ['Widgets', 'Gadgets', 'Gizmos'], answer: 'Widgets' },
    { id: 'next', type: 'chart', prompt: 'What comes next?', ...line, mode: 'next', series: [{ label: 'W', points: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5]] }], cut: 2, decoys: [[[3, 2], [4, 1]], [[3, 6], [4, 9]], [[3, 3], [4, 3]]] },
    { id: 'corrw', type: 'chart', prompt: 'How strong?', kind: 'scatter', x_title: 'Rain (mm)', y_title: 'Moss (%)', series: [{ label: 'Gardens', points: pts }], mode: 'correlation' },
    { id: 'corro', type: 'chart', prompt: 'How strong?', kind: 'scatter', x_title: 'Rain (mm)', y_title: 'Moss (%)', series: [{ label: 'Gardens', points: pts }], mode: 'correlation', options: [0, 0.5, 0.95] },
    { id: 'sil', type: 'map', prompt: 'Which island?', outline: { lat: 64.9, lon: -18.5 }, rotate: 35, answer: 'Iceland' },
    { id: 'silo', type: 'map', prompt: 'Which island?', outline: { lat: 64.9, lon: -18.5 }, options: ['Ireland', 'Iceland', 'Cuba'], answer: 'Iceland' },
  ].map((q) => ({ ...q, explanation: 'x', references: refs })) };
  const vp = join(dir, 'visual.yaml');
  writeFileSync(vp, dump(vq));
  const sh = run('sheet', vp);
  assert.ok(!/answer:|counts_as_right|SECRET|Gearbox|r = /.test(sh), 'visual: the plain sheet holds no answers, captions, labels or notes');
  const it = Object.fromEntries(load(sh).items.map((x, i) => [vq.questions[i].id, x]));
  assert.match(it.zoom.picture, /starts zoomed in .* 4 steps.*Cogs and a dial/, 'zoom: the alt and the steps');
  assert.match(it.blur.picture, /starts blurred .* 5 steps/, 'blur: the steps');
  assert.equal(it.blur.options.length, 3, 'picture mystery with options');
  assert.ok(it.picopts.options.every((o) => /^\d: \(picture: Leaf shape \d\)$/.test(o)), 'picture options: the alts');
  assert.ok(it.porder.items.every((o) => /^[A-C]: \(picture: Device look \d\) Device \d$/.test(o)), 'picture order: alt and caption');
  assert.deepEqual(it.cmp.pictures, ['A: Town plan (label: Then)', 'B: Same town later (label: Now)'], 'compare: the pictures and labels');
  assert.equal(it.cmp.options.length, 3, 'compare: one option per marker');
  assert.match(it.read.chart, /line chart; x axis: Year; y axis: Widgets \(millions\); "Widgets": \(1900, 5\)/, 'read: the chart summary');
  assert.match(it.myst.chart, /x axis: \?; y axis: \?/, 'mystery chart: titles hidden');
  assert.ok(!it.myst.chart.includes('Widgets'), 'mystery chart: series name hidden');
  assert.match(it.next.chart, /stops at x = 2/, 'next: the line stops');
  assert.ok(!/\(3, 4\)/.test(it.next.chart), 'next: no points after the cut in the summary');
  assert.equal(it.next.options.length, 4, 'next: four shapes');
  assert.match(it.sil.picture, /outline of one land mass, turned 35° .* km wide by \d+ km tall/, 'silhouette: the shape size');
  const pred = Object.fromEntries(load(run('sheet', vp, '--predict')).items.map((x, i) => [vq.questions[i].id, x]));
  assert.equal(pred.read.counts_as_right, 'any answer from 28 to 32');
  assert.match(pred.corrw.counts_as_right, /^any answer from 0\.\d+ to 1$/);
  const optNo = (id, re) => it[id].options.findIndex((o) => re.test(o)) + 1;
  const right = {
    zoom: 'gearbox', blur: optNo('blur', /Sunpetal/), picopts: optNo('picopts', /Leaf shape 3/),
    porder: it.porder.items.map((o) => o).sort((a, b) => a.slice(-1).localeCompare(b.slice(-1))).map((o) => o[0]).join(' '),
    cmp: 1, read: '31', myst: optNo('myst', /Widgets/), next: optNo('next', /\(3, 4\), \(4, 5\)/),
    corrw: '0.95', corro: optNo('corro', /0\.95/), sil: 'iceland', silo: optNo('silo', /Iceland/) };
  const wrong = {
    zoom: 'teapot', blur: optNo('blur', /Moonbell/), picopts: optNo('picopts', /Leaf shape 1/),
    porder: right.porder.split(' ').reverse().join(' '), cmp: 2, read: '50', myst: optNo('myst', /Gizmos/), next: optNo('next', /\(3, 2\)/),
    corrw: '0.2', corro: optNo('corro', /^\d: 0$/), sil: 'cuba', silo: optNo('silo', /Cuba/) };
  const ids = vq.questions.map((q) => q.id);
  const ans = (pick) => ids.map((id, i) => ({ id: `q${i + 1}`, answer: pick[id], confidence: 60 }));
  const vf = [reply('V1', 'full', ans(right)), reply('V2', 'full', ans(right)), reply('V3', 'full', ans(wrong)), reply('V4', 'full', ans(wrong))];
  const vout = run('score', vp, ...vf);
  for (const id of ids) assert.match(vout, new RegExp(`^${id}\\s+50%`, 'm'), `${id}: right answers scored right, wrong ones wrong`);
}

console.log('trial: all tests passed');

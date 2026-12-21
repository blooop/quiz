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

// New formats: fermi, bayes, flaw, place three, grid map.
{
  const nq = { title: 'n', rounds: [{ id: 'r', title: 'r', mix: ['fermi', 'bayes', 'flaw', 'timeline', 'map'].map((kind) => ({ kind, count: 1 })) }], questions: [
    { id: 'f', type: 'fermi', prompt: 'How many?', answer: 10000, unit: 'things', steps: ['Hint one?', 'Hint two?'], explanation: 'x', references: refs },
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
console.log('trial: all tests passed');

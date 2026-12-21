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
console.log('trial: all tests passed');

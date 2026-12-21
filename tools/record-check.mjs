#!/usr/bin/env node
// Record a fact-check verdict for one question in quizzes/<quiz>/checks.yaml.
// Usage: node tools/record-check.mjs <quiz-id> <question-id> <pass|fix|drop> "<note>" [url ...]
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { load, dump } from '../vendor/js-yaml.mjs';
import { questionHash } from './question-hash.mjs';

const [quizId, qid, verdict, note = '', ...opened] = process.argv.slice(2);
if (!quizId || !qid || !['pass', 'fix', 'drop'].includes(verdict)) {
  console.error('usage: node tools/record-check.mjs <quiz-id> <question-id> <pass|fix|drop> "<note>" [url ...]');
  process.exit(2);
}
const root = join(dirname(new URL(import.meta.url).pathname), '..');
// A pack not yet listed in index.yaml (it is listed once its checks pass) lives at quizzes/<id>/quiz.yaml.
const entry = load(readFileSync(join(root, 'quizzes/index.yaml'), 'utf8')).quizzes.find((q) => q.id === quizId)
  ?? (existsSync(join(root, `quizzes/${quizId}/quiz.yaml`)) ? { path: `quizzes/${quizId}/quiz.yaml` } : null);
if (!entry) { console.error(`no quiz "${quizId}" in quizzes/index.yaml or quizzes/${quizId}/quiz.yaml`); process.exit(2); }
const quizPath = join(root, entry.path);
const q = load(readFileSync(quizPath, 'utf8')).questions.find((x) => x.id === qid);
if (!q) { console.error(`no question "${qid}" in ${entry.path}`); process.exit(2); }

const logPath = join(dirname(quizPath), 'checks.yaml');
const log = existsSync(logPath) ? load(readFileSync(logPath, 'utf8')) ?? [] : [];
log.push({ id: qid, hash: questionHash(q), verdict, date: new Date().toISOString().slice(0, 10), note, ...(opened.length ? { opened } : {}) });
writeFileSync(logPath, '# Fact-check log: one entry per check, newest last. Written by tools/record-check.mjs.\n' + dump(log, { lineWidth: 120 }));
console.log(`${qid}: ${verdict} recorded (${questionHash(q)})`);

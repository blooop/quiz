#!/usr/bin/env node
// Check every quiz listed in quizzes/index.yaml: schema, 2+ references, images exist.
// Run: node tools/check.mjs
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { load } from '../vendor/js-yaml.mjs';
import { validateQuiz } from '../js/validate.js';

const root = join(dirname(new URL(import.meta.url).pathname), '..');
const index = load(readFileSync(join(root, 'quizzes/index.yaml'), 'utf8'));
let failed = 0;
for (const entry of index.quizzes) {
  const path = join(root, entry.path);
  const quiz = load(readFileSync(path, 'utf8'));
  const errors = validateQuiz(quiz);
  for (const q of quiz?.questions ?? []) {
    if (q.image?.src && !existsSync(join(dirname(path), q.image.src))) errors.push(`question ${q.id}: image ${q.image.src} not found`);
  }
  if (errors.length) {
    failed += errors.length;
    console.log(`✗ ${entry.id}: ${errors.length} problem(s)`);
    for (const e of errors) console.log(`  - ${e}`);
  } else {
    console.log(`✓ ${entry.id}: ${quiz.questions.length} questions, ${quiz.rounds.length} rounds`);
  }
}
process.exit(failed ? 1 : 0);
